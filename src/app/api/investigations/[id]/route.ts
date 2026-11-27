import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params;
    const investigation = await prisma.investigation.findUnique({
      where: { id },
      include: {
        planTasks: { orderBy: { stepOrder: "asc" } },
        toolExecutions: { orderBy: { createdAt: "asc" } },
        sourceReferences: { orderBy: { consultedAt: "asc" } },
        report: { include: { evalResult: true } },
      },
    });

    if (!investigation) {
      return NextResponse.json({ error: "Investigación no encontrada" }, { status: 404 });
    }

    return NextResponse.json(investigation);
  } catch (error) {
    console.error("Error al obtener detalle de investigación:", error);
    return NextResponse.json({ error: "Error interno del servidor" }, { status: 500 });
  }
}
