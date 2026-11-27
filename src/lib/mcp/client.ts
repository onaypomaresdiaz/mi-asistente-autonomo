import { prisma } from "@/lib/db";
import {
  SearchInputSchema,
  SearchOutputSchema,
  FetchInputSchema,
  FetchOutputSchema,
  type MCPErrorType,
  type MCPToolError,
} from "@/lib/harness/contracts";
import { searchBrave } from "./brave";
import { searchDuckDuckGo } from "./duckduckgo";
import { safeFetchUrl } from "./fetch-reader";
import { ZodError } from "zod";
import { sanitizeSensitiveData } from "@/lib/harness/sanitizer";

export interface ToolExecutionResponse {
  success: boolean;
  data?: any;
  error?: MCPToolError;
  durationMs: number;
}

export interface DispatchToolOptions {
  investigationId: string;
  stepOrder: number;
  toolName: "search_web" | "fetch_url";
  args: any;
  attemptNumber?: number;
}

/**
 * Despachador de herramientas MCP gobernado por el arnés (Harness Engineering)
 */
export async function dispatchMCPTool(options: DispatchToolOptions): Promise<ToolExecutionResponse> {
  const { investigationId, stepOrder, toolName, args, attemptNumber = 1 } = options;
  const startTime = Date.now();

  let executionStatus: "SUCCESS" | "RETRY" | "FAILED" = "SUCCESS";
  let outputPayload: string = "";
  let errorMessage: string | null = null;
  let finalResult: ToolExecutionResponse;

  try {
    // 1. Herramienta search_web
    if (toolName === "search_web") {
      // Validación estricta de contrato Zod en entrada (Escenario 1)
      const inputParsed = SearchInputSchema.safeParse(args);
      if (!inputParsed.success) {
        const message = `Argumentos de búsqueda inválidos: ${inputParsed.error.issues.map((i) => i.message).join(", ")}`;
        const err: MCPToolError = {
          success: false,
          errorType: "SCHEMA_INVALID",
          message,
          toolName,
          attemptNumber,
        };
        executionStatus = "FAILED";
        errorMessage = message;
        outputPayload = JSON.stringify(err);

        await recordToolExecution({
          investigationId,
          stepOrder,
          toolName,
          inputPayload: JSON.stringify(args),
          outputPayload,
          status: executionStatus,
          attemptNumber,
          durationMs: Date.now() - startTime,
          errorMessage,
        });

        return { success: false, error: err, durationMs: Date.now() - startTime };
      }

      const { query, count } = inputParsed.data;
      const provider = process.env.MCP_SEARCH_PROVIDER || (process.env.BRAVE_SEARCH_API_KEY ? "brave" : "duckduckgo");

      let rawOutput: any;
      try {
        if (provider === "brave" && process.env.BRAVE_SEARCH_API_KEY) {
          rawOutput = await searchBrave(query, count);
        } else {
          rawOutput = await searchDuckDuckGo(query, count);
        }
      } catch (provErr: any) {
        // Degradar elegantemente a DuckDuckGo si Brave falla
        if (provider === "brave") {
          console.warn("[MCP Dispatcher] Falló Brave Search, conmutando a DuckDuckGo:", provErr.message);
          rawOutput = await searchDuckDuckGo(query, count);
        } else {
          throw provErr;
        }
      }

      // Validación estricta de contrato Zod en salida antes de inyectar al contexto (Escenario 1 y 2)
      try {
        const validatedOutput = SearchOutputSchema.parse(rawOutput);
        outputPayload = JSON.stringify(validatedOutput);

        // Guardar referencias encontradas en SQLite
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

        finalResult = {
          success: true,
          data: validatedOutput,
          durationMs: Date.now() - startTime,
        };
      } catch (schemaErr) {
        // Escenario 2: Detección y manejo de contrato MCP inválido
        const err: MCPToolError = {
          success: false,
          errorType: "SCHEMA_INVALID",
          message: "La respuesta del proveedor de búsqueda violó el contrato SearchOutputSchema de Zod",
          toolName,
          attemptNumber,
        };
        executionStatus = "FAILED";
        errorMessage = err.message;
        outputPayload = JSON.stringify(err);
        finalResult = { success: false, error: err, durationMs: Date.now() - startTime };
      }
    }
    // 2. Herramienta fetch_url
    else if (toolName === "fetch_url") {
      // Validación estricta de entrada con Zod
      const inputParsed = FetchInputSchema.safeParse(args);
      if (!inputParsed.success) {
        const message = `URL de lectura inválida: ${inputParsed.error.issues.map((i) => i.message).join(", ")}`;
        const err: MCPToolError = {
          success: false,
          errorType: "SCHEMA_INVALID",
          message,
          toolName,
          attemptNumber,
        };
        executionStatus = "FAILED";
        errorMessage = message;
        outputPayload = JSON.stringify(err);
        finalResult = { success: false, error: err, durationMs: Date.now() - startTime };
      } else {
        const fetchRes = await safeFetchUrl(inputParsed.data.url, 20000);

        if (!fetchRes.success && fetchRes.error) {
          executionStatus = "FAILED";
          errorMessage = fetchRes.error.message;
          outputPayload = JSON.stringify(fetchRes.error);
          finalResult = { success: false, error: fetchRes.error, durationMs: Date.now() - startTime };
        } else if (fetchRes.data) {
          outputPayload = JSON.stringify(fetchRes.data);

          // Actualizar o insertar referencia
          await prisma.sourceReference.create({
            data: {
              investigationId,
              title: `Fuente extraída: ${inputParsed.data.url.slice(0, 50)}`,
              url: inputParsed.data.url,
              snippet: fetchRes.data.content.slice(0, 300),
            },
          }).catch(() => {});

          finalResult = {
            success: true,
            data: fetchRes.data,
            durationMs: Date.now() - startTime,
          };
        } else {
          throw new Error("Estado inconsistente en safeFetchUrl");
        }
      }
    } else {
      throw new Error(`Herramienta MCP no soportada: ${toolName}`);
    }
  } catch (err: any) {
    executionStatus = "FAILED";
    errorMessage = err.message || "Error no controlado durante ejecución de herramienta MCP";
    const toolError: MCPToolError = {
      success: false,
      errorType: err instanceof ZodError ? "SCHEMA_INVALID" : "PROVIDER_DOWN",
      message: errorMessage || "Error desconocido",
      toolName,
      attemptNumber,
    };
    outputPayload = JSON.stringify(toolError);
    finalResult = {
      success: false,
      error: toolError,
      durationMs: Date.now() - startTime,
    };
  }

  // Persistir en SQLite (tabla ToolExecution) para observabilidad completa con sanitización de credenciales
  await recordToolExecution({
    investigationId,
    stepOrder,
    toolName,
    inputPayload: sanitizeSensitiveData(JSON.stringify(args)),
    outputPayload: sanitizeSensitiveData(outputPayload),
    status: executionStatus,
    attemptNumber,
    durationMs: Date.now() - startTime,
    errorMessage: errorMessage ? sanitizeSensitiveData(errorMessage) : null,
  });

  return finalResult;
}

interface RecordExecutionParams {
  investigationId: string;
  stepOrder: number;
  toolName: string;
  inputPayload: string;
  outputPayload: string;
  status: string;
  attemptNumber: number;
  durationMs: number;
  errorMessage: string | null;
}

async function recordToolExecution(params: RecordExecutionParams) {
  try {
    await prisma.toolExecution.create({
      data: {
        investigationId: params.investigationId,
        stepOrder: params.stepOrder,
        toolName: params.toolName,
        inputPayload: params.inputPayload,
        outputPayload: params.outputPayload,
        status: params.status,
        attemptNumber: params.attemptNumber,
        durationMs: params.durationMs,
        errorMessage: params.errorMessage,
      },
    });
  } catch (dbErr) {
    console.error("[recordToolExecution] Error al guardar en base de datos:", dbErr);
  }
}
