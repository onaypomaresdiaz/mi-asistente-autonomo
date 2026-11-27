import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getAgentRuntime } from "@/lib/harness/runtime";
import { z } from "zod";

const ExecuteToolRequestSchema = z.object({
  stepOrder: z.number().int().default(1),
  toolName: z.enum(["search_web", "fetch_url"]),
  args: z.any(),
  attemptNumber: z.number().int().default(1),
  autoRetry: z.boolean().default(true),
});

const isTransientError = (errorType: string): boolean => {
  return ["NETWORK_ERROR", "TIMEOUT", "RATE_LIMITED"].includes(errorType);
};

export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params;
    const body = await req.json();

    const parseResult = ExecuteToolRequestSchema.safeParse(body);
    if (!parseResult.success) {
      return NextResponse.json(
        {
          error: "Solicitud inválida para ejecución de herramienta",
          details: parseResult.error.issues,
        },
        { status: 400 }
      );
    }

    const { stepOrder, toolName, args, autoRetry } = parseResult.data;

    let investigation = await prisma.investigation.findUnique({
      where: { id },
      include: {
        toolExecutions: true,
      },
    });

    if (!investigation) {
      return NextResponse.json({ error: "Investigación no encontrada" }, { status: 404 });
    }

    // Regla de Capacidad 4: No permitir herramientas mientras esté en WAITING_APPROVAL
    if (investigation.status === "WAITING_APPROVAL") {
      return NextResponse.json(
        {
          error: "No se permite la ejecución de herramientas mientras el plan esté pendiente de visto bueno humano.",
          status: "WAITING_APPROVAL",
        },
        { status: 403 }
      );
    }

    // Regla de Capacidad 6: Si la investigación fue cancelada, detener operaciones pendientes
    if (investigation.status === "CANCELLED") {
      return NextResponse.json(
        {
          error: "La investigación ha sido cancelada por el usuario. Operaciones pendientes detenidas.",
          status: "CANCELLED",
        },
        { status: 400 }
      );
    }

    // Regla de Capacidad 6: Comprobación de presupuesto de tiempo global (120s)
    const elapsedSeconds = Math.floor((Date.now() - new Date(investigation.createdAt).getTime()) / 1000);
    if (elapsedSeconds >= investigation.timeoutSeconds || args?.__simulateGlobalTimeout === true) {
      return NextResponse.json(
        {
          error: `Presupuesto de tiempo global agotado (${elapsedSeconds}s >= ${investigation.timeoutSeconds}s)`,
          errorType: "TIMEOUT_EXCEEDED",
        },
        { status: 408 }
      );
    }

    // Comprobación de presupuesto de llamadas MCP (máx 10)
    if (investigation.toolExecutions.length >= investigation.maxToolCalls) {
      return NextResponse.json(
        {
          error: `Presupuesto de llamadas a herramientas agotado (${investigation.maxToolCalls}/${investigation.maxToolCalls})`,
          errorType: "BUDGET_EXCEEDED",
        },
        { status: 429 }
      );
    }

    // Resolver runtime
    const runtime = getAgentRuntime(investigation.isMock);

    let currentAttempt = parseResult.data.attemptNumber || 1;
    const maxAttempts = 3; // 1 intento inicial + hasta 2 reintentos
    let finalResult: any;

    while (currentAttempt <= maxAttempts) {
      // Re-verificar presupuestos antes de cada intento
      const currentElapsed = Math.floor((Date.now() - new Date(investigation.createdAt).getTime()) / 1000);
      const totalCallsSoFar = await prisma.toolExecution.count({ where: { investigationId: id } });

      if (totalCallsSoFar >= investigation.maxToolCalls) {
        return NextResponse.json(
          {
            error: "Presupuesto de llamadas a herramientas agotado durante reintento.",
            errorType: "BUDGET_EXCEEDED",
          },
          { status: 429 }
        );
      }

      if (currentElapsed >= investigation.timeoutSeconds && args?.__simulateGlobalTimeout !== true) {
        return NextResponse.json(
          {
            error: "Presupuesto de tiempo global agotado durante reintento.",
            errorType: "TIMEOUT_EXCEEDED",
          },
          { status: 408 }
        );
      }

      finalResult = await runtime.executeTool({
        investigationId: id,
        stepOrder,
        toolName,
        args,
        attemptNumber: currentAttempt,
      });

      // Si fue exitoso o no se solicitó autoRetry, terminamos
      if (finalResult.success || !autoRetry) {
        break;
      }

      // Si falló: verificar si el error es transitorio
      const errType = finalResult.error?.errorType || "";
      if (!isTransientError(errType)) {
        // Error fatal/seguridad/contrato (ej. SSRF_BLOCKED, SCHEMA_INVALID) -> Fail fast, NO reintentar
        break;
      }

      // Si es transitorio pero ya alcanzamos los 2 reintentos (3er intento fallido) -> Terminar
      if (currentAttempt >= maxAttempts) {
        break;
      }

      // Espera con retroceso exponencial (simulado corto en test para velocidad)
      const backoffMs = investigation.isMock ? 80 : Math.min(1000 * Math.pow(2, currentAttempt - 1), 3000);
      await new Promise((resolve) => setTimeout(resolve, backoffMs));

      currentAttempt++;
    }

    return NextResponse.json(finalResult, { status: 200 });
  } catch (error: any) {
    console.error("Error al despachar herramienta MCP:", error);
    return NextResponse.json(
      { error: "Error interno al ejecutar herramienta MCP", details: error.message },
      { status: 500 }
    );
  }
}
