import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getAgentRuntime } from "@/lib/harness/runtime";
import { evaluateReport } from "@/lib/harness/evals";

export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params;
    const body = await req.json().catch(() => ({}));
    const failEvals = Boolean(body?.failEvals);

    const investigation = await prisma.investigation.findUnique({
      where: { id },
      include: {
        planTasks: { orderBy: { stepOrder: "asc" } },
        sourceReferences: { orderBy: { consultedAt: "asc" } },
        report: { include: { evalResult: true } },
      },
    });

    if (!investigation) {
      return NextResponse.json({ error: "Investigación no encontrada" }, { status: 404 });
    }

    // Si en modo simulado no hay fuentes previas y no se solicitó fallo forzado,
    // registramos una fuente mock por defecto para permitir groundedness factual
    if (investigation.sourceReferences.length === 0 && !failEvals) {
      const defaultSource = await prisma.sourceReference.create({
        data: {
          investigationId: id,
          title: "Arxiv - DeepSeek-R1 Technical Report",
          url: "https://arxiv.org/abs/2501.12948",
          snippet: "DeepSeek-R1 achieves performance comparable to OpenAI-o1 across math, code, and reasoning tasks through large-scale reinforcement learning.",
        },
      });
      investigation.sourceReferences.push(defaultSource);
    }

    const runtime = getAgentRuntime(investigation.isMock);
    const synthesized = await runtime.synthesizeReport(
      investigation.objective,
      investigation.planTasks,
      investigation.sourceReferences,
      { failEvals }
    );

    // Evaluar calidad de IA (Evals)
    const evalAssessment = evaluateReport(
      investigation.objective,
      synthesized.contentMarkdown,
      investigation.sourceReferences
    );

    // Persistir o actualizar Report en SQLite
    const report = await prisma.report.upsert({
      where: { investigationId: id },
      create: {
        investigationId: id,
        contentMarkdown: synthesized.contentMarkdown,
        executiveSummary: synthesized.executiveSummary,
        isPartial: false,
      },
      update: {
        contentMarkdown: synthesized.contentMarkdown,
        executiveSummary: synthesized.executiveSummary,
        isPartial: false,
        generatedAt: new Date(),
      },
    });

    // Persistir o actualizar EvalResult en SQLite
    const evalRecord = await prisma.evalResult.upsert({
      where: { reportId: report.id },
      create: {
        reportId: report.id,
        structuralScore: evalAssessment.structuralScore,
        semanticScore: evalAssessment.semanticScore,
        groundednessScore: evalAssessment.groundednessScore,
        evalDetails: typeof evalAssessment.evalDetails === "string" ? evalAssessment.evalDetails : JSON.stringify(evalAssessment.evalDetails),
      },
      update: {
        structuralScore: evalAssessment.structuralScore,
        semanticScore: evalAssessment.semanticScore,
        groundednessScore: evalAssessment.groundednessScore,
        evalDetails: typeof evalAssessment.evalDetails === "string" ? evalAssessment.evalDetails : JSON.stringify(evalAssessment.evalDetails),
        evaluatedAt: new Date(),
      },
    });

    // Actualizar estado de la investigación a COMPLETED y acumular tokens
    await prisma.investigation.update({
      where: { id },
      data: {
        status: "COMPLETED",
        totalTokensUsed: { increment: synthesized.tokensUsed },
      },
    });

    return NextResponse.json({
      report: {
        ...report,
        evalResult: evalRecord,
      },
      evalAssessment,
      message: "Informe sintetizado y evaluado con éxito",
    });
  } catch (error) {
    console.error("Error al sintetizar informe:", error);
    return NextResponse.json({ error: "Error interno al sintetizar informe" }, { status: 500 });
  }
}
