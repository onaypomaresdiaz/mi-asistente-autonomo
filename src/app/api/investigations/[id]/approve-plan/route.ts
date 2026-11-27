import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { ApprovePlanSchema } from "@/lib/harness/contracts";

export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params;
    const body = await req.json();

    const parseResult = ApprovePlanSchema.safeParse(body);
    if (!parseResult.success) {
      return NextResponse.json(
        {
          error: "Validación de contrato fallida",
          details: parseResult.error.issues,
        },
        { status: 400 }
      );
    }

    const { approved } = parseResult.data;

    const investigation = await prisma.investigation.findUnique({
      where: { id },
    });

    if (!investigation) {
      return NextResponse.json({ error: "Investigación no encontrada" }, { status: 404 });
    }

    if (investigation.status !== "WAITING_APPROVAL") {
      return NextResponse.json(
        {
          error: `Solo se puede aprobar o rechazar un plan en estado WAITING_APPROVAL. Estado actual: ${investigation.status}`,
        },
        { status: 400 }
      );
    }

    const newStatus = approved ? "EXECUTING" : "CANCELLED";

    const updated = await prisma.investigation.update({
      where: { id },
      data: {
        status: newStatus,
      },
      include: {
        planTasks: { orderBy: { stepOrder: "asc" } },
      },
    });

    return NextResponse.json({
      success: true,
      status: newStatus,
      message: approved
        ? "Plan aprobado por el usuario. Transicionando a ejecución."
        : "Plan rechazado por el usuario. Investigación cancelada.",
      investigation: updated,
    });
  } catch (error) {
    console.error("Error al procesar visto bueno del plan:", error);
    return NextResponse.json(
      { error: "Error interno al procesar visto bueno del plan" },
      { status: 500 }
    );
  }
}
