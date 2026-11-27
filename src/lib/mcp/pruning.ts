/**
 * Capacidad 5 de Harness Engineering: Poda de Contexto (Context Pruning)
 * y Sanitización contra Inyección Indirecta de Prompt.
 */

export interface PrunedContentResult {
  cleanText: string;
  wordCount: number;
  truncated: boolean;
  wrappedPayload: string;
}

/**
 * Sanitiza contenido HTML eliminando scripts, estilos, menús y comentarios.
 * Recorta a un máximo de 1,500 palabras y encapsula con etiquetas de datos no confiables.
 */
export function pruneAndTagContent(rawHtmlOrText: string, sourceUrl: string): PrunedContentResult {
  if (!rawHtmlOrText || typeof rawHtmlOrText !== "string") {
    return {
      cleanText: "",
      wordCount: 0,
      truncated: false,
      wrappedPayload: `<external_source_content url="${sourceUrl}">\n\n</external_source_content>`,
    };
  }

  // 1. Eliminar etiquetas no deseadas con su contenido completo (<script>, <style>, <nav>, <footer>, <header>, <iframe>, <noscript>)
  let sanitized = rawHtmlOrText
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, " ")
    .replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, " ")
    .replace(/<nav\b[^<]*(?:(?!<\/nav>)<[^<]*)*<\/nav>/gi, " ")
    .replace(/<footer\b[^<]*(?:(?!<\/footer>)<[^<]*)*<\/footer>/gi, " ")
    .replace(/<header\b[^<]*(?:(?!<\/header>)<[^<]*)*<\/header>/gi, " ")
    .replace(/<iframe\b[^<]*(?:(?!<\/iframe>)<[^<]*)*<\/iframe>/gi, " ")
    .replace(/<noscript\b[^<]*(?:(?!<\/noscript>)<[^<]*)*<\/noscript>/gi, " ")
    .replace(/<!--[\s\S]*?-->/g, " ");

  // 2. Eliminar todas las etiquetas HTML restantes conservando el texto
  sanitized = sanitized.replace(/<[^>]+>/g, " ");

  // 3. Decodificar entidades HTML comunes
  sanitized = sanitized
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'");

  // 4. Normalizar espacios en blanco y saltos de línea excesivos
  sanitized = sanitized
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.length > 0)
    .join("\n");

  sanitized = sanitized.replace(/[ \t]+/g, " ").trim();

  // 5. Contar palabras y aplicar recorte a máximo 1,500 palabras
  const words = sanitized.split(/\s+/).filter(Boolean);
  const maxWords = 1500;
  const truncated = words.length > maxWords;

  const finalWords = truncated ? words.slice(0, maxWords) : words;
  const cleanText = finalWords.join(" ");
  const wordCount = finalWords.length;

  // 6. Encapsular bajo etiquetas delimitadoras seguras de contenido no confiable
  const wrappedPayload = `<external_source_content url="${sourceUrl}">\n${cleanText}\n</external_source_content>`;

  return {
    cleanText,
    wordCount,
    truncated,
    wrappedPayload,
  };
}
