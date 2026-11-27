import { NextRequest, NextResponse } from "next/server";
import { HARNESS_LIMITS } from "@/lib/harness/limits";

function maskSecret(secret?: string): string {
  if (!secret || secret.trim().length === 0) return "No configurada";
  if (secret.length <= 8) return "••••••••";
  return `${secret.slice(0, 4)}...${secret.slice(-4)}`;
}

export async function GET() {
  try {
    const isMockEnv = process.env.MOCK_AGENT === "true" || process.env.NEXT_PUBLIC_FORCE_MOCK === "true";
    const geminiKey = process.env.GEMINI_API_KEY;
    const braveKey = process.env.BRAVE_SEARCH_API_KEY;
    const searchProvider = process.env.MCP_SEARCH_PROVIDER || (braveKey ? "brave" : "duckduckgo");

    // 1. Diagnóstico de Gemini
    let geminiStatus: "CONNECTED" | "NOT_CONFIGURED" | "MOCK_MODE" = "NOT_CONFIGURED";
    let geminiMessage = "Clave GEMINI_API_KEY ausente en servidor. Configure la variable en .env";

    if (isMockEnv) {
      geminiStatus = "MOCK_MODE";
      geminiMessage = "Modo simulado activo determinista (cero costo de API)";
    } else if (geminiKey && geminiKey.trim().length > 0) {
      geminiStatus = "CONNECTED";
      geminiMessage = "Clave API de Gemini detectada en servidor";
    }

    // 2. Diagnóstico de Brave Search MCP
    let braveStatus: "CONNECTED" | "DEGRADED" | "NOT_CONFIGURED" | "MOCK_MODE" = "NOT_CONFIGURED";
    let braveMessage = "Clave BRAVE_SEARCH_API_KEY ausente. El sistema usará DuckDuckGo como respaldo";

    if (isMockEnv) {
      braveStatus = "MOCK_MODE";
      braveMessage = "Modo simulado activo determinista";
    } else if (braveKey && braveKey.trim().length > 0) {
      braveStatus = "CONNECTED";
      braveMessage = "Servicio Brave Search MCP activo y configurado";
    } else {
      braveStatus = "DEGRADED";
      braveMessage = "No configurado. Modo degradado: DuckDuckGo actuará como proveedor alternativo";
    }

    // 3. Diagnóstico de DuckDuckGo MCP
    const duckduckgoStatus = isMockEnv ? "MOCK_MODE" : "CONNECTED";
    const duckduckgoMessage = isMockEnv
      ? "Modo simulado activo determinista"
      : searchProvider === "duckduckgo" || !braveKey
      ? "Proveedor de búsqueda principal / activo (sin necesidad de API Key)"
      : "Proveedor alternativo opcional en espera";

    // 4. Diagnóstico de Fetch / Web Reader MCP
    const fetchReaderStatus = isMockEnv ? "MOCK_MODE" : "CONNECTED";
    const fetchReaderMessage = isMockEnv
      ? "Modo simulado activo determinista"
      : "Lector y extractor activo con defensa SSRF (RFC 1918) y poda a 1,500 palabras";

    const missingCredentials: string[] = [];
    if (!geminiKey) missingCredentials.push("GEMINI_API_KEY");
    if (!braveKey) missingCredentials.push("BRAVE_SEARCH_API_KEY (opcional, DuckDuckGo disponible)");

    return NextResponse.json({
      timestamp: new Date().toISOString(),
      isMockForced: isMockEnv,
      gemini: {
        name: "Google Gemini API",
        type: "LLM / Razonamiento y Planificación",
        model: process.env.GEMINI_MODEL || "gemini-2.5-flash",
        configured: Boolean(geminiKey && geminiKey.trim().length > 0),
        status: geminiStatus,
        message: geminiMessage,
        keyMasked: maskSecret(geminiKey),
      },
      brave: {
        name: "Brave Search MCP",
        type: "Búsqueda Web MCP Principal",
        configured: Boolean(braveKey && braveKey.trim().length > 0),
        status: braveStatus,
        message: braveMessage,
        keyMasked: maskSecret(braveKey),
        isPreferred: searchProvider === "brave",
      },
      duckduckgo: {
        name: "DuckDuckGo MCP",
        type: "Búsqueda Web MCP Alternativa",
        configured: true,
        status: duckduckgoStatus,
        message: duckduckgoMessage,
        isFallback: true,
      },
      fetchReader: {
        name: "Fetch / Web Reader MCP",
        type: "Lector Seguro de Páginas Web",
        configured: true,
        status: fetchReaderStatus,
        message: fetchReaderMessage,
        ssrfProtection: true,
        maxWords: 1500,
      },
      harnessLimits: {
        maxSteps: HARNESS_LIMITS.MAX_STEPS,
        defaultSteps: HARNESS_LIMITS.DEFAULT_STEPS,
        maxToolCalls: HARNESS_LIMITS.MAX_TOOL_CALLS,
        maxTokens: HARNESS_LIMITS.MAX_TOKENS,
        globalTimeoutSeconds: HARNESS_LIMITS.GLOBAL_TIMEOUT_SECONDS,
        toolTimeoutSeconds: HARNESS_LIMITS.TOOL_TIMEOUT_SECONDS,
        maxRetries: HARNESS_LIMITS.MAX_RETRIES,
        minGroundednessScore: 0.90,
        maxWordsPerSource: 1500,
      },
      missingCredentials,
    });
  } catch (error) {
    console.error("Error al obtener diagnóstico del arnés:", error);
    return NextResponse.json({ error: "Error interno al obtener diagnóstico" }, { status: 500 });
  }
}
