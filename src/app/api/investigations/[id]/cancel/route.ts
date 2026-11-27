import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { evaluateReport } from "@/lib/harness/evals";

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
        sourceReferences: { orderBy: { consultedAt: "asc" } },
        toolExecutions: { orderBy: { createdAt: "asc" } },
        report: true,
      },
    });

    if (!investigation) {
      return NextResponse.json({ error: "Investigación no encontrada" }, { status: 404 });
    }

    // Actualizar estado de la investigación a CANCELLED
    await prisma.investigation.update({
      where: { id },
      data: {
        status: "CANCELLED",
      },
    });

    // Compilar informe parcial preservando fuentes recopiladas hasta el momento
    const sourcesCount = investigation.sourceReferences.length;
    const sourcesList =
      sourcesCount > 0
        ? investigation.sourceReferences
            .map((s) => `- [${s.title}](${s.url}): ${s.snippet.slice(0, 160)}...`)
            .join("\n")
        : "- No se registraron fuentes externas antes de la cancelación.";

    const completedTasksCount = investigation.planTasks.filter((t) => t.status === "COMPLETED").length;

    const partialMarkdown = `# [INFORME PARCIAL — INVESTIGACIÓN INTERRUMPIDA]: ${investigation.objective}

> **AVISO DE HARNESS ENGINEERING**: Esta investigación fue cancelada o interrumpida por el usuario antes de su conclusión normal. Se preservan íntegramente las ${sourcesCount} fuentes consultadas y las trazas acumuladas en SQLite.

## 1. Objetivo de la investigación
${investigation.objective}

## 2. Resumen Ejecutivo (Parcial)
Investigación detenida prematuramente bajo control del usuario. Se completaron ${completedTasksCount} de ${investigation.planTasks.length} pasos planificados y se conservaron ${sourcesCount} fuentes externas verificadas.

## 3. Hallazgos Preliminares
A partir de las fuentes recopiladas antes de la interrupción:
1. **Evidencias Obtenidas**: Se registraron ${sourcesCount} referencias fácticas validadas bajo contratos Zod y protección perimetral SSRF.
2. **Presupuestos Conservados**: La cancelación en caliente impidió el consumo adicional de llamadas MCP y tokens remanentes.

## 4. Fuentes Consultadas
${sourcesList}
`;

    // Persistir Report con isPartial = true
    const report = await prisma.report.upsert({
      where: { investigationId: id },
      create: {
        investigationId: id,
        contentMarkdown: partialMarkdown,
        executiveSummary: `Investigación interrumpida por el usuario. Se conservan ${sourcesCount} fuentes consultadas.`,
        isPartial: true,
      },
      update: {
        contentMarkdown: partialMarkdown,
        executiveSummary: `Investigación interrumpida por el usuario. Se conservan ${sourcesCount} fuentes consultadas.`,
        isPartial: true,
        generatedAt: new Date(),
      },
    });

    // Evaluar parcialmente para no quebrar evals
    const evalAssessment = evaluateReport(
      investigation.objective,
      partialMarkdown,
      investigation.sourceReferences
    );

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

    return NextResponse.json({
      status: "CANCELLED",
      report: {
        ...report,
        evalResult: evalRecord,
      },
      message: "Investigación cancelada exitosamente. Se preservaron fuentes e informe parcial.",
    });
  } catch (error: any) {
    console.error("Error al cancelar investigación:", error);
    return NextResponse.json({ error: "Error interno al cancelar investigación" }, { status: 500 });
  }
}
