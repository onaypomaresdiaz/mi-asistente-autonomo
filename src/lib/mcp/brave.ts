import { SearchOutputSchema, type SearchInputSchema } from "@/lib/harness/contracts";
import { z } from "zod";

export async function searchBrave(
  query: string,
  count: number = 3,
  signal?: AbortSignal
): Promise<z.infer<typeof SearchOutputSchema>> {
  const apiKey = process.env.BRAVE_SEARCH_API_KEY;

  if (!apiKey) {
    throw new Error("BRAVE_SEARCH_API_KEY no configurada en las variables de entorno");
  }

  const url = new URL("https://api.search.brave.com/res/v1/web/search");
  url.searchParams.set("q", query);
  url.searchParams.set("count", Math.min(count, 5).toString());

  const response = await fetch(url.toString(), {
    headers: {
      Accept: "application/json",
      "X-Subscription-Token": apiKey,
    },
    signal,
  });

  if (!response.ok) {
    const errorText = await response.text().catch(() => "");
    throw new Error(`Brave Search API respondió con código ${response.status}: ${errorText}`);
  }

  const json = await response.json();
  const webResults = json.web?.results || [];

  const results = webResults.map((item: any) => ({
    title: item.title || "Sin título",
    url: item.url && item.url.startsWith("https://") ? item.url : `https://${item.url || "example.com"}`,
    snippet: item.description || item.snippet || "Sin resumen disponible",
  }));

  const output = {
    success: true,
    results,
    provider: "brave" as const,
    query,
  };

  // Validar con Zod
  return SearchOutputSchema.parse(output);
}
