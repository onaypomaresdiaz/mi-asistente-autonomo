import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getAgentRuntime } from "@/lib/harness/runtime";
import { evaluatePlan } from "@/lib/harness/evals";

export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params;

    const investigation = await prisma.investigation.findUnique({
      where: { id },
      include: {
        planTasks: { orderBy: { stepOrder: "asc" } },
      },
    });

    if (!investigation) {
      return NextResponse.json({ error: "Investigación no encontrada" }, { status: 404 });
    }

    // Si ya tiene tareas generadas, las retornamos directamente
    if (investigation.planTasks.length > 0) {
      return NextResponse.json({
        tasks: investigation.planTasks,
        status: investigation.status,
        message: "Plan ya existente",
      });
    }

    // Validar estado válido para generar plan
    if (!["PLANNING"].includes(investigation.status)) {
      return NextResponse.json(
        { error: `No se puede generar un plan para una investigación en estado ${investigation.status}` },
        { status: 400 }
      );
    }

    // Resolver runtime (Mock o Live)
    const runtime = getAgentRuntime(investigation.isMock);
    const { tasks: generatedTasks, tokensUsed } = await runtime.generatePlan(
      investigation.objective,
      investigation.maxSteps
    );

    // Ejecutar evaluaciones de calidad (Capacidad 2 de Harness Engineering)
    const evalResult = evaluatePlan(investigation.objective, generatedTasks, investigation.maxSteps);

    // Guardar las tareas del plan en SQLite de forma atómica e idempotente
    const createdTasks = await prisma.$transaction(async (tx) => {
      // Comprobar idempotencia dentro de la transacción
      const existing = await tx.planTask.findMany({
        where: { investigationId: id },
        orderBy: { stepOrder: "asc" },
      });

      if (existing.length > 0) {
        return existing;
      }

      // Crear tareas
      const tasksPromises = generatedTasks.map((task) =>
        tx.planTask.create({
          data: {
            investigationId: id,
            stepOrder: task.stepOrder,
            title: task.title,
            description: task.description,
            status: "PENDING",
          },
        })
      );
      const inserted = await Promise.all(tasksPromises);

      // Determinar siguiente estado según si requiere aprobación previa
      const nextStatus = investigation.requirePlanApproval ? "WAITING_APPROVAL" : "EXECUTING";

      await tx.investigation.update({
        where: { id },
        data: {
          status: nextStatus,
          totalTokensUsed: {
            increment: tokensUsed,
          },
        },
      });

      return inserted;
    });

    return NextResponse.json(
      {
        tasks: createdTasks,
        status: investigation.requirePlanApproval ? "WAITING_APPROVAL" : "EXECUTING",
        evals: evalResult,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Error al generar plan de investigación:", error);
    return NextResponse.json(
      { error: "Error interno al generar el plan de investigación" },
      { status: 500 }
    );
  }
}
