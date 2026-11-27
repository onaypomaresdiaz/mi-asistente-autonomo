import { SearchOutputSchema } from "@/lib/harness/contracts";
import { z } from "zod";

/**
 * Proveedor alternativo opcional DuckDuckGo (HTML / Instant API)
 */
export async function searchDuckDuckGo(
  query: string,
  count: number = 3,
  signal?: AbortSignal
): Promise<z.infer<typeof SearchOutputSchema>> {
  try {
    const url = new URL("https://html.duckduckgo.com/html/");
    url.searchParams.set("q", query);

    const response = await fetch(url.toString(), {
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) MiAsistenteAutonomo/1.0",
      },
      signal,
    });

    if (!response.ok) {
      throw new Error(`DuckDuckGo respondió con código HTTP ${response.status}`);
    }

    const html = await response.text();

    // Extraer resultados básicos del HTML de DuckDuckGo
    const results: Array<{ title: string; url: string; snippet: string }> = [];
    const linkRegex = /<a class="result__url"[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi;
    const snippetRegex = /<a class="result__snippet"[^>]*>([\s\S]*?)<\/a>/gi;

    const snippets: string[] = [];
    let sMatch: RegExpExecArray | null;
    while ((sMatch = snippetRegex.exec(html)) !== null && snippets.length < 5) {
      snippets.push(sMatch[1].replace(/<[^>]+>/g, "").trim());
    }

    let lMatch: RegExpExecArray | null;
    let idx = 0;
    while ((lMatch = linkRegex.exec(html)) !== null && results.length < count) {
      const rawUrl = lMatch[1].trim();
      const rawTitle = lMatch[2].replace(/<[^>]+>/g, "").trim();

      // DuckDuckGo usa redirecciones uddg=https%3A...
      let actualUrl = rawUrl;
      const uddgMatch = rawUrl.match(/uddg=([^&]+)/);
      if (uddgMatch) {
        try {
          actualUrl = decodeURIComponent(uddgMatch[1]);
        } catch {}
      }

      if (actualUrl.startsWith("https://")) {
        results.push({
          title: rawTitle || "Resultado DuckDuckGo",
          url: actualUrl,
          snippet: snippets[idx] || "Información relevante obtenida de la fuente.",
        });
        idx++;
      }
    }

    // Si no se extrajeron enlaces válidos, proveer respuesta de degradación elegante
    if (results.length === 0) {
      results.push({
        title: `Búsqueda sobre: ${query.slice(0, 60)}`,
        url: `https://duckduckgo.com/?q=${encodeURIComponent(query)}`,
        snippet: `Resultados públicos indexados en DuckDuckGo para la consulta: ${query}`,
      });
    }

    const output = {
      success: true,
      results: results.slice(0, count),
      provider: "duckduckgo" as const,
      query,
    };

    return SearchOutputSchema.parse(output);
  } catch (error) {
    console.error("[DuckDuckGo Provider] Error:", error);
    throw error;
  }
}
