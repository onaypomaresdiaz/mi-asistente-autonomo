import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getAgentRuntime } from "@/lib/harness/runtime";
import { evaluateReport } from "@/lib/harness/evals";
import { buildConciseSearchQuery } from "@/lib/harness/query-builder";
import { SearchInputSchema } from "@/lib/harness/contracts";

// Bloqueo en memoria para evitar ejecuciones duplicadas concurrentes sobre una misma investigación
const activeExecutions = new Set<string>();

export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const { id } = params;

  if (activeExecutions.has(id)) {
    return NextResponse.json(
      {
        success: true,
        message: "El ciclo autónomo ya se encuentra en ejecución activa para esta investigación.",
        alreadyRunning: true,
      },
      { status: 200 }
    );
  }

  activeExecutions.add(id);

  try {
    let investigation = await prisma.investigation.findUnique({
      where: { id },
      include: {
        planTasks: { orderBy: { stepOrder: "asc" } },
        toolExecutions: true,
        sourceReferences: true,
      },
    });

    if (!investigation) {
      return NextResponse.json({ error: "Investigación no encontrada" }, { status: 404 });
    }

    // Regla de Capacidad 4: Si ya está completada, retornar de forma idempotente
    if (investigation.status === "COMPLETED") {
      const existingReport = await prisma.report.findFirst({
        where: { investigationId: id },
        include: { evalResult: true },
      });
      return NextResponse.json({
        success: true,
        status: "COMPLETED",
        message: "La investigación ya ha sido completada.",
        report: existingReport,
      });
    }

    // Regla de Capacidad 4: No ejecutar si fue cancelada previamente
    if (investigation.status === "CANCELLED") {
      return NextResponse.json(
        {
          error: "La investigación ha sido cancelada por el usuario. No se puede ejecutar el ciclo autónomo.",
          status: "CANCELLED",
        },
        { status: 400 }
      );
    }

    // Regla de Capacidad 4: Si requiere visto bueno y está en WAITING_APPROVAL, no avanzar sin visto bueno
    if (investigation.status === "WAITING_APPROVAL") {
      return NextResponse.json(
        {
          error: "El plan está pendiente de visto bueno humano. No se puede iniciar la ejecución autónoma.",
          status: "WAITING_APPROVAL",
        },
        { status: 403 }
      );
    }

    // Si aún no está en EXECUTING (por ejemplo, recién aprobada), actualizar a EXECUTING
    if (investigation.status !== "EXECUTING") {
      investigation = await prisma.investigation.update({
        where: { id },
        data: { status: "EXECUTING" },
        include: {
          planTasks: { orderBy: { stepOrder: "asc" } },
          toolExecutions: true,
          sourceReferences: true,
        },
      });
    }

    // Resolver runtime (MockAgentRuntime o LiveGeminiRuntime)
    const runtime = getAgentRuntime(investigation.isMock);

    // Medición del tiempo de ejecución autónoma (diferenciado del tiempo de espera de aprobación humana)
    const executionStartTime = Date.now();
    let budgetExceeded = false;

    // 1. Ejecutar secuencialmente cada tarea pendiente del plan
    for (const task of investigation.planTasks) {
      if (task.status === "COMPLETED") {
        continue;
      }

      // Comprobar si la investigación fue cancelada durante el bucle
      const currentInv = await prisma.investigation.findUnique({ where: { id } });
      if (currentInv?.status === "CANCELLED") {
        break;
      }

      // Comprobar presupuestos globales del arnés (tiempo autónomo y llamadas MCP)
      const autonomousElapsed = Math.floor((Date.now() - executionStartTime) / 1000);
      const callsCount = await prisma.toolExecution.count({ where: { investigationId: id } });

      if (autonomousElapsed >= investigation.timeoutSeconds || callsCount >= investigation.maxToolCalls) {
        console.warn(
          `[Orquestador Autónomo] Presupuesto alcanzado (Tiempo autónomo: ${autonomousElapsed}s / ${investigation.timeoutSeconds}s, Llamadas: ${callsCount} / ${investigation.maxToolCalls})`
        );
        budgetExceeded = true;
        break;
      }

      // Marcar tarea en progreso
      await prisma.planTask.update({
        where: { id: task.id },
        data: { status: "IN_PROGRESS" },
      });

      // Herramienta 1: Búsqueda Web con generación concisa y relevante (Requisitos 1 y 2)
      const conciseQuery = buildConciseSearchQuery(investigation.objective, task.title, task.description);
      const queryValidation = SearchInputSchema.safeParse({ query: conciseQuery, count: 3 });

      if (!queryValidation.success) {
        console.error(
          `[Orquestador Autónomo] Consulta inválida rechazada antes de invocar la herramienta: "${conciseQuery}"`,
          queryValidation.error
        );
        // Marcar tarea como fallida y no invocar la herramienta con contrato inválido
        await prisma.planTask.update({
          where: { id: task.id },
          data: { status: "FAILED" },
        });
        continue;
      }

      const searchRes = await runtime.executeTool({
        investigationId: id,
        stepOrder: task.stepOrder,
        toolName: "search_web",
        args: { query: queryValidation.data.query, count: 3 },
      });

      let researchSucceeded = searchRes.success;

      // Herramienta 2: Lectura profunda de las fuentes más relevantes con poda y defensa SSRF
      if (searchRes.success && searchRes.data?.results && Array.isArray(searchRes.data.results)) {
        const topResults = searchRes.data.results.slice(0, 2);
        for (const item of topResults) {
          const freshCalls = await prisma.toolExecution.count({ where: { investigationId: id } });
          if (freshCalls >= investigation.maxToolCalls) {
            budgetExceeded = true;
            break;
          }

          const freshInvCheck = await prisma.investigation.findUnique({ where: { id } });
          if (freshInvCheck?.status === "CANCELLED") break;

          if (item.url && item.url.startsWith("https://")) {
            await runtime.executeTool({
              investigationId: id,
              stepOrder: task.stepOrder,
              toolName: "fetch_url",
              args: { url: item.url },
            });
          }
        }
      }

      // Requisito 3: No marcar como COMPLETED las tareas cuyas operaciones de investigación hayan fallado
      await prisma.planTask.update({
        where: { id: task.id },
        data: { status: researchSucceeded ? "COMPLETED" : "FAILED" },
      });
    }

    // 2. Verificar estado tras el bucle (cancelación o presupuesto)
    const postLoopInv = await prisma.investigation.findUnique({ where: { id } });
    const isCancelled = postLoopInv?.status === "CANCELLED";

    // 3. Sintetizar Informe Final / Parcial
    const allSources = await prisma.sourceReference.findMany({
      where: { investigationId: id },
    });
    const completedTasks = await prisma.planTask.findMany({
      where: { investigationId: id, status: "COMPLETED" },
    });
    const totalTasksCount = investigation.planTasks.length;

    // Requisito 4: Evitar presentar como investigación exitosa un informe sin fuentes externas
    const hasExternalSources = allSources.length > 0;
    const allTasksCompleted = totalTasksCount > 0 && completedTasks.length === totalTasksCount;

    let finalStatus: "COMPLETED" | "CANCELLED" | "FAILED" = "COMPLETED";
    if (isCancelled) {
      finalStatus = "CANCELLED";
    } else if (!hasExternalSources || completedTasks.length === 0) {
      // Si no se obtuvieron fuentes externas o ninguna tarea completó con éxito sus operaciones, es FAILED
      finalStatus = "FAILED";
    }

    const isPartial = isCancelled || budgetExceeded || finalStatus === "FAILED" || !allTasksCompleted;

    const synthesis = await runtime.synthesizeReport(
      investigation.objective,
      completedTasks,
      allSources,
      { failEvals: false }
    );

    // Persistir informe en SQLite
    const report = await prisma.report.create({
      data: {
        investigationId: id,
        contentMarkdown: synthesis.contentMarkdown,
        executiveSummary: synthesis.executiveSummary,
        isPartial,
      },
    });

    // 4. Ejecutar Evaluaciones de Calidad de IA (Capacidad 2: Evals)
    const evals = evaluateReport(investigation.objective, synthesis.contentMarkdown, allSources);

    await prisma.evalResult.create({
      data: {
        reportId: report.id,
        structuralScore: evals.structuralScore,
        semanticScore: evals.semanticScore,
        groundednessScore: evals.groundednessScore,
        evalDetails: JSON.stringify(evals.evalDetails),
      },
    });

    // 5. Actualizar estado final de la investigación
    const updatedInvestigation = await prisma.investigation.update({
      where: { id },
      data: {
        status: finalStatus,
        totalTokensUsed: {
          increment: synthesis.tokensUsed || 400,
        },
      },
      include: {
        planTasks: { orderBy: { stepOrder: "asc" } },
        toolExecutions: true,
        sourceReferences: true,
        report: { include: { evalResult: true } },
      },
    });

    return NextResponse.json({
      success: true,
      status: finalStatus,
      isPartial,
      investigation: updatedInvestigation,
      evals,
    });
  } catch (error: any) {
    console.error("[Orquestador Autónomo] Error durante la ejecución autónoma:", error);
    return NextResponse.json(
      {
        error: "Error interno en el orquestador de ejecución autónoma",
        details: error.message || String(error),
      },
      { status: 500 }
    );
  } finally {
    activeExecutions.delete(id);
  }
}
