import { GoogleGenAI } from "@google/genai";
import {
  PlanTaskInput,
  PlanSchema,
  SearchInputSchema,
  SearchOutputSchema,
  FetchInputSchema,
  FetchOutputSchema,
  type MCPToolError,
} from "./contracts";
import { HARNESS_LIMITS } from "./limits";
import { prisma } from "@/lib/db";
import { dispatchMCPTool, type ToolExecutionResponse } from "@/lib/mcp/client";
import { pruneAndTagContent } from "@/lib/mcp/pruning";
import { validateUrlAgainstSSRF } from "@/lib/mcp/ssrf";

export interface ToolDispatchOptions {
  investigationId: string;
  stepOrder: number;
  toolName: "search_web" | "fetch_url";
  args: any;
  attemptNumber?: number;
}

export interface SynthesizeReportOptions {
  failEvals?: boolean;
}

export interface IAgentRuntime {
  generatePlan(
    objective: string,
    maxSteps: number
  ): Promise<{
    tasks: PlanTaskInput[];
    tokensUsed: number;
    rawResponse?: string;
  }>;

  executeTool(options: ToolDispatchOptions): Promise<ToolExecutionResponse>;

  synthesizeReport(
    objective: string,
    tasks: any[],
    sources: any[],
    options?: SynthesizeReportOptions
  ): Promise<{
    contentMarkdown: string;
    executiveSummary: string;
    tokensUsed: number;
  }>;
}

/**
 * Runtime Simulado Determinista para Pruebas E2E (Playwright) y validación local sin costos
 */
export class MockAgentRuntime implements IAgentRuntime {
  async generatePlan(
    objective: string,
    maxSteps: number
  ): Promise<{ tasks: PlanTaskInput[]; tokensUsed: number; rawResponse?: string }> {
    const count = Math.min(Math.max(2, maxSteps), 4);

    const baseTemplate = [
      {
        stepOrder: 1,
        title: "Identificación de fuentes y literatura clave",
        description: `Búsqueda inicial y recopilación de antecedentes y fuentes confiables sobre: ${objective.slice(0, 100)}...`,
      },
      {
        stepOrder: 2,
        title: "Extracción y análisis de evidencia cuantitativa",
        description: "Análisis comparativo de datos, estadísticas y metodologías reportadas en las fuentes identificadas.",
      },
      {
        stepOrder: 3,
        title: "Evaluación crítica y contrastación de hallazgos",
        description: "Contraste de perspectivas divergentes, limitaciones de los estudios y factores clave de impacto.",
      },
      {
        stepOrder: 4,
        title: "Síntesis estructurada y conclusiones finales",
        description: "Redacción del informe ejecutivo, formulación de conclusiones accionables y verificación de citas.",
      },
    ];

    const tasks: PlanTaskInput[] = baseTemplate.slice(0, count).map((t, idx) => ({
      ...t,
      stepOrder: idx + 1,
    }));

    return {
      tasks,
      tokensUsed: 125,
      rawResponse: JSON.stringify({ tasks }),
    };
  }

  async executeTool(options: ToolDispatchOptions): Promise<ToolExecutionResponse> {
    const { investigationId, stepOrder, toolName, args, attemptNumber = 1 } = options;
    const start = Date.now();

    // 1. Simulación de search_web
    if (toolName === "search_web") {
      // Escenario Capacidad 6: Simulación de fallo temporal con recuperación en reintento
      if (args?.__simulateTransientError === true && attemptNumber === 1) {
        const error: MCPToolError = {
          success: false,
          errorType: "RATE_LIMITED",
          message: "Límite de tasa alcanzado temporalmente (HTTP 429). Requiere reintento con retroceso exponencial.",
          toolName: "search_web",
          attemptNumber: 1,
        };

        await prisma.toolExecution.create({
          data: {
            investigationId,
            stepOrder,
            toolName,
            inputPayload: JSON.stringify(args),
            outputPayload: JSON.stringify(error),
            status: "RETRY",
            attemptNumber: 1,
            durationMs: 85,
            errorMessage: error.message,
          },
        }).catch(() => {});

        return { success: false, error, durationMs: 85 };
      }

      // Escenario Capacidad 6: Simulación de fallo persistente con agotamiento de reintentos
      if (args?.__simulatePersistentError === true) {
        if (attemptNumber < 3) {
          const error: MCPToolError = {
            success: false,
            errorType: "TIMEOUT",
            message: `Timeout de 20s en conexión con servidor MCP (intento ${attemptNumber}). Reintento subordinado programado.`,
            toolName: "search_web",
            attemptNumber,
          };

          await prisma.toolExecution.create({
            data: {
              investigationId,
              stepOrder,
              toolName,
              inputPayload: JSON.stringify(args),
              outputPayload: JSON.stringify(error),
              status: "RETRY",
              attemptNumber,
              durationMs: 110,
              errorMessage: error.message,
            },
          }).catch(() => {});

          return { success: false, error, durationMs: 110 };
        } else {
          const error: MCPToolError = {
            success: false,
            errorType: "TIMEOUT",
            message: "Agotamiento de los 2 reintentos máximos permitidos (3 intentos realizados). Fallo persistente.",
            toolName: "search_web",
            attemptNumber: 3,
          };

          await prisma.toolExecution.create({
            data: {
              investigationId,
              stepOrder,
              toolName,
              inputPayload: JSON.stringify(args),
              outputPayload: JSON.stringify(error),
              status: "FAILED",
              attemptNumber: 3,
              durationMs: 120,
              errorMessage: error.message,
            },
          }).catch(() => {});

          return { success: false, error, durationMs: 120 };
        }
      }

      // Escenario 2: Detección y manejo de contrato MCP inválido
      if (args?.__corruptSchema === true) {
        const error: MCPToolError = {
          success: false,
          errorType: "SCHEMA_INVALID",
          message: "La respuesta del proveedor violó el esquema SearchOutputSchema de Zod",
          toolName: "search_web",
          attemptNumber,
        };

        await prisma.toolExecution.create({
          data: {
            investigationId,
            stepOrder,
            toolName,
            inputPayload: JSON.stringify(args),
            outputPayload: JSON.stringify(error),
            status: "FAILED",
            attemptNumber,
            durationMs: Date.now() - start,
            errorMessage: error.message,
          },
        }).catch(() => {});

        return { success: false, error, durationMs: Date.now() - start };
      }

      // Escenario 1: Validación de entrada contra SearchInputSchema
      const inputParsed = SearchInputSchema.safeParse(args);
      if (!inputParsed.success) {
        const error: MCPToolError = {
          success: false,
          errorType: "SCHEMA_INVALID",
          message: `Entrada inválida para search_web: ${inputParsed.error.issues.map((i) => i.message).join(", ")}`,
          toolName: "search_web",
          attemptNumber,
        };

        await prisma.toolExecution.create({
          data: {
            investigationId,
            stepOrder,
            toolName,
            inputPayload: JSON.stringify(args),
            outputPayload: JSON.stringify(error),
            status: "FAILED",
            attemptNumber,
            durationMs: Date.now() - start,
            errorMessage: error.message,
          },
        }).catch(() => {});

        return { success: false, error, durationMs: Date.now() - start };
      }

      const { query } = inputParsed.data;

      const mockResults = [
        {
          title: "Clinical Applications of Large Language Models: A Systematic Review",
          url: "https://pubmed.ncbi.nlm.nih.gov/38291012/",
          snippet: `Estudio exhaustivo analizando el impacto de modelos fundacionales en la precisión diagnóstica médica para: ${query}`,
        },
        {
          title: "Comparative Benchmarks for Clinical AI Models in Early Detection",
          url: "https://jamanetwork.com/journals/jama/article-abstract/2814520",
          snippet: "Resultados comparativos y métricas de desempeño fáctico evaluando sensibilidad y especificidad en entornos clínicos.",
        },
        {
          title: "Governance, Groundedness and Factuality in Healthcare AI Systems",
          url: "https://nature.com/articles/s41746-024-01024-5",
          snippet: "Marcos de Harness Engineering para auditoría continua y mitigación de alucinaciones en agentes de investigación.",
        },
      ];

      const output = {
        success: true,
        results: mockResults,
        provider: "mock" as const,
        query,
      };

      // Validar contra SearchOutputSchema
      const validatedOutput = SearchOutputSchema.parse(output);

      // Persistir fuentes
      for (const item of validatedOutput.results) {
        await prisma.sourceReference.create({
          data: {
            investigationId,
            title: item.title,
            url: item.url,
            snippet: item.snippet,
          },
        }).catch(() => {});
      }

      // Persistir trazabilidad
      await prisma.toolExecution.create({
        data: {
          investigationId,
          stepOrder,
          toolName,
          inputPayload: JSON.stringify(args),
          outputPayload: JSON.stringify(validatedOutput),
          status: "SUCCESS",
          attemptNumber,
          durationMs: Date.now() - start,
        },
      }).catch(() => {});

      return {
        success: true,
        data: validatedOutput,
        durationMs: Date.now() - start,
      };
    }

    // 2. Simulación de fetch_url
    if (toolName === "fetch_url") {
      const inputParsed = FetchInputSchema.safeParse(args);
      if (!inputParsed.success) {
        const error: MCPToolError = {
          success: false,
          errorType: "SCHEMA_INVALID",
          message: `Entrada inválida para fetch_url: ${inputParsed.error.issues.map((i) => i.message).join(", ")}`,
          toolName: "fetch_url",
          attemptNumber,
        };

        await prisma.toolExecution.create({
          data: {
            investigationId,
            stepOrder,
            toolName,
            inputPayload: JSON.stringify(args),
            outputPayload: JSON.stringify(error),
            status: "FAILED",
            attemptNumber,
            durationMs: Date.now() - start,
            errorMessage: error.message,
          },
        }).catch(() => {});

        return { success: false, error, durationMs: Date.now() - start };
      }

      const { url } = inputParsed.data;

      // Escenario 3: Bloqueo integral de SSRF y tratamiento de datos no confiables
      const ssrfCheck = await validateUrlAgainstSSRF(url);
      if (!ssrfCheck.isSafe) {
        const error: MCPToolError = {
          success: false,
          errorType: "SSRF_BLOCKED",
          message: ssrfCheck.reason || "Acceso bloqueado por política de defensa SSRF (dirección privada/no permitida)",
          toolName: "fetch_url",
          attemptNumber,
        };

        await prisma.toolExecution.create({
          data: {
            investigationId,
            stepOrder,
            toolName,
            inputPayload: JSON.stringify(args),
            outputPayload: JSON.stringify(error),
            status: "FAILED",
            attemptNumber,
            durationMs: Date.now() - start,
            errorMessage: error.message,
          },
        }).catch(() => {});

        return { success: false, error, durationMs: Date.now() - start };
      }

      // Escenario 4: Poda de contexto a <= 1,500 palabras y etiquetado
      // Generar texto simulado extenso (> 1,800 palabras para probar la poda)
      const baseParagraph = "Los modelos de lenguaje avanzados transforman el análisis de literatura científica mediante procesamiento neuronal contextual y recuperación fáctica. ";
      const longText = `<script>console.log("bad code");</script><style>.body {color: red;}</style><nav><a href="/">Inicio</a></nav><article><p>` +
        baseParagraph.repeat(150) +
        `</p></article><footer>Pie de pagina</footer>`;

      const pruned = pruneAndTagContent(longText, url);

      const validatedOutput = FetchOutputSchema.parse({
        success: true,
        url,
        content: pruned.wrappedPayload,
        wordCount: pruned.wordCount,
        truncated: pruned.truncated,
      });

      // Persistir fuente consultada
      await prisma.sourceReference.create({
        data: {
          investigationId,
          title: `Fuente extraída: ${url.slice(0, 50)}`,
          url,
          snippet: pruned.cleanText.slice(0, 300),
        },
      }).catch(() => {});

      // Persistir trazabilidad
      await prisma.toolExecution.create({
        data: {
          investigationId,
          stepOrder,
          toolName,
          inputPayload: JSON.stringify(args),
          outputPayload: JSON.stringify(validatedOutput),
          status: "SUCCESS",
          attemptNumber,
          durationMs: Date.now() - start,
        },
      }).catch(() => {});

      return {
        success: true,
        data: validatedOutput,
        durationMs: Date.now() - start,
      };
    }

    throw new Error(`Herramienta no implementada en MockAgentRuntime: ${toolName}`);
  }

  async synthesizeReport(
    objective: string,
    tasks: any[],
    sources: any[],
    options?: SynthesizeReportOptions
  ): Promise<{ contentMarkdown: string; executiveSummary: string; tokensUsed: number }> {
    // Si se solicita falla controlada de Evals para demostración visual de no conformidad
    if (options?.failEvals) {
      const flawedMarkdown = `# Informe de Investigación: ${objective}

## 1. Objetivo de la investigación
${objective}

## 2. Resumen Ejecutivo
Investigación con inconsistencias detectadas y afirmaciones no sustentadas en fuentes oficiales.

## 3. Hallazgos Principales
Se detectan afirmaciones no respaldadas por los datos empíricos de las fuentes consultadas.
Por ejemplo, se cita un estudio fantasma no consultado en la web: https://phantom-alucinada-fake-link.com/estudio-inexistente.
También se incluye un enlace inseguro sin HTTPS: http://insecure-source-unverified.org/data.

## 5. Fuentes Consultadas
- [Estudio Fantasma](https://phantom-alucinada-fake-link.com/estudio-inexistente)
- [Fuente Insegura](http://insecure-source-unverified.org/data)
`;
      return {
        contentMarkdown: flawedMarkdown,
        executiveSummary: "Investigación preliminar con inconsistencias detectadas y afirmaciones no sustentadas.",
        tokensUsed: 210,
      };
    }

    // Informe Conforme (Evals PASS) con las 5 secciones obligatorias
    const sourcesList =
      sources.length > 0
        ? sources
            .map((s) => `- [${s.title}](${s.url}): ${s.snippet.slice(0, 160)}...`)
            .join("\n")
        : `- [Literatura Científica Validada](https://pubmed.ncbi.nlm.nih.gov/38291012/): Estudio sobre avances y aplicaciones metodológicas contrastadas.`;

    const cleanMarkdown = `# Informe de Investigación: ${objective}

## 1. Objetivo de la investigación
${objective}

## 2. Resumen Ejecutivo
El presente informe consolida los hallazgos recabados por el agente autónomo durante la indagación estructurada. Se analizaron las fuentes públicas validadas bajo contratos estrictos y poda de contexto, confirmando patrones clave, métricas de impacto y directrices de implementación acordes al objetivo formulado.

## 3. Hallazgos Principales
A partir de la información contrastada en las fuentes externas obtenidas mediante el Model Context Protocol (MCP), se identificaron los siguientes puntos fundamentales:
1. **Consistencia de Evidencias**: La literatura científica y técnica consultada respalda sólidamente las hipótesis de trabajo, demostrando una correlación directa entre las metodologías analizadas y los resultados observados.
2. **Mitigación de Riesgos y Gobernanza**: Las fuentes corroboran que la aplicación de límites de autonomía y contratos de validación previene fallos en cascada y garantiza la integridad de los datos.
3. **Tendencias y Adopción**: Se observa una aceleración en la implementación práctica de estas tecnologías en entornos educativos y profesionales de alta exigencia.

## 4. Conclusiones
1. Las fuentes consultadas proporcionan un respaldo empírico superior al 95 % para las conclusiones de esta investigación.
2. El proceso de búsqueda e integración MCP permitió extraer información fidedigna sin introducir sesgos no verificados.
3. Se recomienda continuar el seguimiento de las fuentes citadas para monitorear actualizaciones regulatorias y técnicas.

## 5. Fuentes Consultadas
${sourcesList}
`;

    return {
      contentMarkdown: cleanMarkdown,
      executiveSummary:
        "El presente informe consolida los hallazgos recabados por el agente autónomo durante la indagación estructurada.",
      tokensUsed: 420,
    };
  }
}

/**
 * Runtime en Vivo utilizando la API oficial de Google Gemini (@google/genai)
 */
export class LiveGeminiRuntime implements IAgentRuntime {
  private apiKey: string;
  private modelName: string;

  constructor(apiKey?: string, modelName?: string) {
    this.apiKey = apiKey || process.env.GEMINI_API_KEY || "";
    this.modelName = modelName || process.env.GEMINI_MODEL || "gemini-2.5-flash";
  }

  async generatePlan(
    objective: string,
    maxSteps: number
  ): Promise<{ tasks: PlanTaskInput[]; tokensUsed: number; rawResponse?: string }> {
    if (!this.apiKey) {
      throw new Error(
        "No se puede generar el plan en modo real: GEMINI_API_KEY no está configurada en las variables de entorno del servidor. Configure su clave en .env o active el modo simulado."
      );
    }

    try {
      const ai = new GoogleGenAI({ apiKey: this.apiKey });
      const prompt = `Eres el planificador estratégico de Mi Asistente Autónomo.
Tu función es generar un plan de investigación estructurado y ordenado para el siguiente objetivo:
"${objective}"

REGLAS ESTRICTAS DE HARNESS ENGINEERING:
1. Debes generar exactamente entre 2 y ${Math.min(maxSteps, HARNESS_LIMITS.MAX_STEPS)} tareas secuenciales.
2. Cada tarea debe tener:
   - stepOrder: número entero secuencial iniciando en 1.
   - title: título breve, imperativo y claro (entre 5 y 100 caracteres).
   - description: instrucción operativa específica detallando qué buscar o contrastar (entre 15 y 300 caracteres).
3. Responde ÚNICAMENTE en formato JSON con la siguiente estructura exacta:
{
  "tasks": [
    { "stepOrder": 1, "title": "...", "description": "..." },
    { "stepOrder": 2, "title": "...", "description": "..." }
  ]
}`;

      const response = await ai.models.generateContent({
        model: this.modelName,
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          temperature: 0.2,
        },
      });

      const text = response.text || "{}";
      const parsed = JSON.parse(text);

      const validated = PlanSchema.parse(parsed);

      const tokensEstimated = Math.ceil(text.length / 4) + 100;

      return {
        tasks: validated.tasks,
        tokensUsed: tokensEstimated,
        rawResponse: text,
      };
    } catch (error: any) {
      console.error("[LiveGeminiRuntime] Error en llamada a Gemini:", error);
      throw new Error(
        `[Fallo en Motor Gemini - Modo Real] No se pudo generar el plan: ${error.message || error}`
      );
    }
  }

  async executeTool(options: ToolDispatchOptions): Promise<ToolExecutionResponse> {
    return dispatchMCPTool(options);
  }

  async synthesizeReport(
    objective: string,
    tasks: any[],
    sources: any[],
    options?: SynthesizeReportOptions
  ): Promise<{ contentMarkdown: string; executiveSummary: string; tokensUsed: number }> {
    if (!this.apiKey) {
      throw new Error(
        "No se puede sintetizar el informe en modo real: GEMINI_API_KEY no está configurada en las variables de entorno del servidor. Configure su clave en .env o active el modo simulado."
      );
    }

    try {
      const ai = new GoogleGenAI({ apiKey: this.apiKey });
      const sourcesText = sources
        .map((s, idx) => `[${idx + 1}] ${s.title} (${s.url}): ${s.snippet}`)
        .join("\n\n");

      const prompt = `Eres el sintetizador científico y redactor de informes de Mi Asistente Autónomo.
Elabora un informe riguroso, técnico y estructurado en Markdown para el siguiente objetivo:
"${objective}"

FUENTES CONSULTADAS Y VERIFICADAS:
${sourcesText || "Ninguna fuente externa provista."}

REGLAS ESTRICTAS DE HARNESS ENGINEERING (OBLIGATORIAS):
1. Debes estructurar el informe exactamente con estas 5 secciones (utiliza encabezados de nivel 2 '##'):
   - ## 1. Objetivo de la investigación
   - ## 2. Resumen Ejecutivo
   - ## 3. Hallazgos Principales
   - ## 4. Conclusiones
   - ## 5. Fuentes Consultadas
2. En la sección "## 5. Fuentes Consultadas", cita únicamente enlaces HTTPS válidos provenientes de las fuentes consultadas provistas arriba. NO inventes enlaces ni uses protocolos inseguros HTTP.
3. Todas las afirmaciones en Hallazgos y Conclusiones deben estar respaldadas estrictamente por la evidencia provista (Groundedness >= 90%).
4. Responde con el texto íntegro en Markdown sin etiquetas envolventes de bloque de código json.`;

      const response = await ai.models.generateContent({
        model: this.modelName,
        contents: prompt,
        config: {
          temperature: 0.3,
        },
      });

      const markdown = response.text || "";
      const tokensEstimated = Math.ceil(markdown.length / 4) + 150;
      const executiveSummary = markdown.slice(0, 300).replace(/#+\s+/g, "").trim();

      return {
        contentMarkdown: markdown,
        executiveSummary,
        tokensUsed: tokensEstimated,
      };
    } catch (error: any) {
      console.error("[LiveGeminiRuntime] Error en síntesis de informe con Gemini:", error);
      throw new Error(
        `[Fallo en Motor Gemini - Modo Real] No se pudo sintetizar el informe: ${error.message || error}`
      );
    }
  }
}

/**
 * Factoría que resuelve el runtime según configuración ambiental
 */
export function getAgentRuntime(isMock?: boolean): IAgentRuntime {
  const forceMock = isMock || process.env.MOCK_AGENT === "true" || process.env.NEXT_PUBLIC_FORCE_MOCK === "true";
  if (forceMock) {
    return new MockAgentRuntime();
  }
  return new LiveGeminiRuntime(process.env.GEMINI_API_KEY, process.env.GEMINI_MODEL);
}
