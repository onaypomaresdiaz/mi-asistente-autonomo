import { SearchInputSchema } from "./contracts";

/**
 * Genera consultas de búsqueda web concisas, enfocadas y relevantes para cada tarea,
 * respetando estrictamente el límite de 200 caracteres de SearchInputSchema.
 * Funciona óptimamente incluso con objetivos de investigación extensos (hasta 500 caracteres).
 */
export function buildConciseSearchQuery(
  objective: string,
  taskTitle: string,
  taskDescription?: string
): string {
  // 1. Limpieza de caracteres de formato markdown, saltos de línea y normalización de espacios
  const cleanObj = (objective || "")
    .replace(/[#*`_\[\]()]/g, "")
    .replace(/[\r\n\t]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  const cleanTitle = (taskTitle || "")
    .replace(/[#*`_\[\]()]/g, "")
    .replace(/[\r\n\t]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  // 2. Si la unión simple es concisa (<= 160 caracteres), usarla directamente
  const simpleCandidate = `${cleanTitle} ${cleanObj}`.trim();
  if (simpleCandidate.length >= 2 && simpleCandidate.length <= 160) {
    const parsed = SearchInputSchema.safeParse({ query: simpleCandidate });
    if (parsed.success) {
      return parsed.data.query;
    }
  }

  // 3. Si el objetivo es extenso, priorizar el título de la tarea (acción específica del paso)
  // y extraer palabras clave significativas del objetivo para dar contexto temático
  // Garantizamos un margen de seguridad estricto (máximo 175 caracteres, holgadamente inferior a 200)
  const titleSlice = cleanTitle.slice(0, 85).trim();
  const maxObjLength = 175 - titleSlice.length - 1;

  if (maxObjLength > 15 && cleanObj.length > 0) {
    const words = cleanObj.split(" ");
    let objSnippet = "";
    for (const w of words) {
      if ((objSnippet + " " + w).trim().length <= maxObjLength) {
        objSnippet = (objSnippet + " " + w).trim();
      } else {
        break;
      }
    }

    const candidate = `${titleSlice} ${objSnippet}`.trim();
    if (candidate.length >= 2 && candidate.length <= 180) {
      const parsed = SearchInputSchema.safeParse({ query: candidate });
      if (parsed.success) {
        return parsed.data.query;
      }
    }
  }

  // 4. Fallback seguro: título de la tarea acotado o palabras clave del objetivo (máximo 175 caracteres)
  let fallback = cleanTitle.slice(0, 175).trim() || cleanObj.slice(0, 175).trim() || "investigacion academica";
  if (fallback.length < 2) {
    fallback = "investigacion academica";
  }

  // Garantizar cumplimiento estricto del esquema Zod
  const validated = SearchInputSchema.safeParse({ query: fallback });
  if (validated.success) {
    return validated.data.query;
  }

  return fallback.slice(0, 150).trim();
}
