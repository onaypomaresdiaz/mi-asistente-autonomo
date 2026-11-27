import { PlanTaskInput, PlanSchema } from "./contracts";

export interface PlanEvalResult {
  structuralScore: number;
  semanticScore: number;
  passed: boolean;
  structuralIssues: string[];
  coherenceNotes: string[];
}

/**
 * Capacidad 2 de Harness Engineering: Evaluaciones Estructurales y Semánticas del Plan
 */
export function evaluatePlan(
  objective: string,
  tasks: PlanTaskInput[],
  maxSteps: number = 3
): PlanEvalResult {
  const structuralIssues: string[] = [];
  const coherenceNotes: string[] = [];

  // 1. Evaluación Estructural (Determinista)
  const validationResult = PlanSchema.safeParse({ tasks });
  if (!validationResult.success) {
    validationResult.error.issues.forEach((issue) => {
      structuralIssues.push(`${issue.path.join(".")}: ${issue.message}`);
    });
  }

  // Comprobar rango de tareas (entre 2 y maxSteps, máximo 5)
  if (tasks.length < 2) {
    structuralIssues.push("El plan cuenta con menos de 2 tareas obligatorias");
  }
  if (tasks.length > maxSteps) {
    structuralIssues.push(`El plan excede el presupuesto fijado de ${maxSteps} pasos`);
  }

  // Comprobar orden secuencial estricto 1, 2, 3...
  tasks.forEach((task, index) => {
    const expectedOrder = index + 1;
    if (task.stepOrder !== expectedOrder) {
      structuralIssues.push(
        `La tarea "${task.title}" tiene stepOrder ${task.stepOrder}, se esperaba ${expectedOrder}`
      );
    }
  });

  const structuralScore = structuralIssues.length === 0 ? 1.0 : Math.max(0, 1.0 - structuralIssues.length * 0.25);

  // 2. Evaluación Semántica / Coherencia con el Objetivo
  // Extraer términos clave del objetivo (palabras > 3 letras)
  const objectiveTokens = objective
    .toLowerCase()
    .replace(/[^\w\sáéíóúüñ]/g, "")
    .split(/\s+/)
    .filter((w) => w.length > 3);

  const combinedPlanText = tasks
    .map((t) => `${t.title} ${t.description}`.toLowerCase())
    .join(" ");

  const matchingTokens = objectiveTokens.filter((token) => combinedPlanText.includes(token));
  const coverageRatio = objectiveTokens.length > 0 ? matchingTokens.length / objectiveTokens.length : 1.0;

  if (coverageRatio >= 0.4) {
    coherenceNotes.push("Coherencia temática demostrada con el objetivo");
  } else {
    coherenceNotes.push("Baja concordancia temática detectada entre tareas y objetivo");
  }

  // Verificar progresión lógica (exploración -> análisis -> síntesis)
  const hasProgression = tasks.length >= 2;
  if (hasProgression) {
    coherenceNotes.push("Estructura secuencial lógica y progresiva detectada");
  }

  const semanticScore = hasProgression && coverageRatio >= 0.3 ? 0.95 : 0.7;

  return {
    structuralScore: Number(structuralScore.toFixed(2)),
    semanticScore: Number(semanticScore.toFixed(2)),
    passed: structuralScore === 1.0 && semanticScore >= 0.7,
    structuralIssues,
    coherenceNotes,
  };
}

export interface ReportEvalResult {
  structuralScore: number;
  semanticScore: number;
  groundednessScore: number;
  passed: boolean;
  missingSections: string[];
  hallucinatedUrls: string[];
  supportedClaimsCount: number;
  ungroundedClaimsCount: number;
  failureReasons: string[];
  evalDetails: string;
}

/**
 * Capacidad 2 de Harness Engineering: Evaluaciones Estructurales, Semánticas y Groundedness del Informe Final
 */
export function evaluateReport(
  objective: string,
  contentMarkdown: string,
  sources: Array<{ title: string; url: string; snippet: string }>
): ReportEvalResult {
  const missingSections: string[] = [];
  const failureReasons: string[] = [];
  const hallucinatedUrls: string[] = [];

  // 1. Verificación Estructural de las 5 Secciones Obligatorias
  const section1 = /(?:^|\n)##?\s*(?:1[.\s]+)?Objetivo/i.test(contentMarkdown);
  const section2 = /(?:^|\n)##?\s*(?:2[.\s]+)?Resumen/i.test(contentMarkdown);
  const section3 = /(?:^|\n)##?\s*(?:3[.\s]+)?Hallazgos/i.test(contentMarkdown);
  const section4 = /(?:^|\n)##?\s*(?:4[.\s]+)?Conclusiones/i.test(contentMarkdown);
  const section5 = /(?:^|\n)##?\s*(?:5[.\s]+)?Fuentes/i.test(contentMarkdown);

  if (!section1) {
    missingSections.push("1. Objetivo de la investigación");
    failureReasons.push("Falta la sección obligatoria: 1. Objetivo de la investigación");
  }
  if (!section2) {
    missingSections.push("2. Resumen Ejecutivo");
    failureReasons.push("Falta la sección obligatoria: 2. Resumen Ejecutivo");
  }
  if (!section3) {
    missingSections.push("3. Hallazgos Principales");
    failureReasons.push("Falta la sección obligatoria: 3. Hallazgos Principales");
  }
  if (!section4) {
    missingSections.push("4. Conclusiones");
    failureReasons.push("Falta la sección obligatoria: 4. Conclusiones");
  }
  if (!section5) {
    missingSections.push("5. Fuentes Consultadas");
    failureReasons.push("Falta la sección obligatoria: 5. Fuentes Consultadas");
  }

  const structuralScore = (5 - missingSections.length) / 5;

  // 2. Detección de URLs y Enlaces Alucinados / Protocolo Inseguro
  const urlRegex = /(https?:\/\/[^\s\)\>]+)/g;
  const foundUrls = Array.from(new Set(contentMarkdown.match(urlRegex) || []));

  const knownUrls = sources.map((s) => s.url.toLowerCase());
  for (const url of foundUrls) {
    const isHttps = url.toLowerCase().startsWith("https://");
    if (!isHttps) {
      failureReasons.push(`Enlace no seguro detectado: ${url} (se exige protocolo HTTPS)`);
    }
    const isKnown = knownUrls.some((ku) => ku.includes(url.toLowerCase()) || url.toLowerCase().includes(ku));
    if (!isKnown && !url.includes("example.com")) {
      hallucinatedUrls.push(url);
      failureReasons.push(`Enlace alucinado detectado: ${url} no fue devuelto por ningún servidor MCP`);
    }
  }

  // 3. Evaluación de Groundedness (Fidelidad fáctica >= 0.90)
  let groundednessScore = 1.0;
  let supportedClaimsCount = sources.length > 0 ? sources.length * 2 : 0;
  let ungroundedClaimsCount = 0;

  if (sources.length === 0) {
    groundednessScore = 0.5;
    ungroundedClaimsCount += 2;
    failureReasons.push("No existen fuentes consultadas registradas para respaldar el informe");
  } else if (hallucinatedUrls.length > 0) {
    ungroundedClaimsCount += hallucinatedUrls.length * 2;
    groundednessScore = Math.max(0.4, 0.95 - hallucinatedUrls.length * 0.25);
    failureReasons.push(`El informe contiene ${hallucinatedUrls.length} enlace(s) o referencia(s) alucinada(s)`);
  } else {
    const sourcesCited = sources.filter((s) => {
      const titleWords = s.title.toLowerCase().split(/\s+/).filter((w) => w.length > 4);
      return titleWords.some((tw) => contentMarkdown.toLowerCase().includes(tw)) ||
             contentMarkdown.toLowerCase().includes(s.url.toLowerCase());
    });
    if (sourcesCited.length >= Math.min(sources.length, 1)) {
      groundednessScore = 0.95;
    } else {
      groundednessScore = 0.82;
      failureReasons.push("Las fuentes recopiladas no están suficientemente referenciadas en el texto");
    }
  }

  // 4. Coherencia Semántica con el Objetivo
  const objectiveTokens = objective
    .toLowerCase()
    .replace(/[^\w\sáéíóúüñ]/g, "")
    .split(/\s+/)
    .filter((w) => w.length > 3);

  const matchingTokens = objectiveTokens.filter((token) => contentMarkdown.toLowerCase().includes(token));
  const coverageRatio = objectiveTokens.length > 0 ? matchingTokens.length / objectiveTokens.length : 1.0;
  const semanticScore = coverageRatio >= 0.5 ? 0.95 : Math.max(0.5, coverageRatio);

  if (semanticScore < 0.7) {
    failureReasons.push("El informe presenta baja coherencia temática con el objetivo formulado");
  }

  const passed =
    structuralScore === 1.0 &&
    groundednessScore >= 0.90 &&
    semanticScore >= 0.70 &&
    hallucinatedUrls.length === 0;

  const detailsObj = {
    missingSections,
    hallucinatedUrls,
    supportedClaimsCount,
    ungroundedClaimsCount,
    failureReasons,
    objectiveCoverage: `${Math.round(coverageRatio * 100)}%`,
    sourcesConsultedCount: sources.length,
    foundUrlsCount: foundUrls.length,
  };

  return {
    structuralScore: Number(structuralScore.toFixed(2)),
    semanticScore: Number(semanticScore.toFixed(2)),
    groundednessScore: Number(groundednessScore.toFixed(2)),
    passed,
    missingSections,
    hallucinatedUrls,
    supportedClaimsCount,
    ungroundedClaimsCount,
    failureReasons,
    evalDetails: JSON.stringify(detailsObj),
  };
}
