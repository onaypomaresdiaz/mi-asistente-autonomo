import { validateUrlAgainstSSRF } from "./ssrf";
import { pruneAndTagContent } from "./pruning";
import { FetchOutputSchema, type MCPToolError } from "@/lib/harness/contracts";
import { z } from "zod";

export interface SafeFetchResult {
  success: boolean;
  data?: z.infer<typeof FetchOutputSchema>;
  error?: MCPToolError;
}

/**
 * Cliente de lectura segura de fuentes web (Fetch / Web Reader MCP)
 * Incorpora:
 * 1. Inspección y bloqueo integral de SSRF (IPv4 / IPv6 y resolución DNS)
 * 2. Seguimiento protegido de redirecciones HTTP
 * 3. Timeout por invocación (20s) gobernado por AbortSignal
 * 4. Poda de contexto a <= 1,500 palabras y etiquetado protector de contenido no confiable
 * 5. Validación de salida con FetchOutputSchema
 */
export async function safeFetchUrl(
  rawUrl: string,
  timeoutMs: number = 20000,
  maxRedirects: number = 3
): Promise<SafeFetchResult> {
  let currentUrl = rawUrl;
  let redirectCount = 0;

  while (redirectCount <= maxRedirects) {
    // 1. Verificación obligatoria contra SSRF
    const ssrfCheck = await validateUrlAgainstSSRF(currentUrl);
    if (!ssrfCheck.isSafe) {
      return {
        success: false,
        error: {
          success: false,
          errorType: "SSRF_BLOCKED",
          message: ssrfCheck.reason || "Acceso bloqueado por política de defensa SSRF (dirección privada/no permitida)",
          toolName: "fetch_url",
          attemptNumber: 1,
        },
      };
    }

    // 2. Ejecutar petición con AbortSignal para timeout estricto de 20s
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const response = await fetch(currentUrl, {
        method: "GET",
        headers: {
          "User-Agent": "MiAsistenteAutonomo-Agent/1.0 (+https://github.com/harness-engineering/ai-assistant)",
          Accept: "text/html,application/xhtml+xml,text/plain;q=0.9",
        },
        redirect: "manual", // Inspeccionar redirecciones manualmente para validar cada salto contra SSRF
        signal: controller.signal,
      });

      clearTimeout(timer);

      // Comprobar redirecciones HTTP (301, 302, 307, 308)
      if ([301, 302, 303, 307, 308].includes(response.status)) {
        const location = response.headers.get("location");
        if (!location) {
          return {
            success: false,
            error: {
              success: false,
              errorType: "SCHEMA_INVALID",
              message: "Respuesta de redirección sin cabecera Location",
              toolName: "fetch_url",
              attemptNumber: 1,
            },
          };
        }

        // Resolver URL relativa o absoluta
        const nextUrl = new URL(location, currentUrl).toString();
        currentUrl = nextUrl;
        redirectCount++;
        continue;
      }

      if (!response.ok) {
        return {
          success: false,
          error: {
            success: false,
            errorType: "PROVIDER_DOWN",
            message: `Servidor remoto retornó código HTTP ${response.status}`,
            toolName: "fetch_url",
            attemptNumber: 1,
          },
        };
      }

      const htmlContent = await response.text();

      // 3. Poda de Contexto y Delimitación de Datos No Confiables (Capacidad 5)
      const pruned = pruneAndTagContent(htmlContent, currentUrl);

      // 4. Validación de salida Zod
      const validatedOutput = FetchOutputSchema.parse({
        success: true,
        url: currentUrl,
        content: pruned.wrappedPayload,
        wordCount: pruned.wordCount,
        truncated: pruned.truncated,
      });

      return {
        success: true,
        data: validatedOutput,
      };
    } catch (err: any) {
      clearTimeout(timer);
      if (err.name === "AbortError" || controller.signal.aborted) {
        return {
          success: false,
          error: {
            success: false,
            errorType: "TIMEOUT",
            message: `La consulta a ${currentUrl} superó el timeout de ${timeoutMs / 1000}s`,
            toolName: "fetch_url",
            attemptNumber: 1,
          },
        };
      }

      return {
        success: false,
        error: {
          success: false,
          errorType: "PROVIDER_DOWN",
          message: `Fallo de conexión al consultar la URL: ${err.message}`,
          toolName: "fetch_url",
          attemptNumber: 1,
        },
      };
    }
  }

  return {
    success: false,
    error: {
      success: false,
      errorType: "SSRF_BLOCKED",
      message: "Límite de redirecciones HTTP superado",
      toolName: "fetch_url",
      attemptNumber: 1,
    },
  };
}
