/**
 * Sanitizador de credenciales y datos sensibles para observabilidad y trazabilidad (Harness Engineering - Capacidad 3)
 * Enmascara claves de API, tokens Bearer, contraseñas y secretos tanto en inputs como en outputs.
 */

export function sanitizeSensitiveData(input: string | any): string {
  if (input === null || input === undefined) return "";
  let text = typeof input === "string" ? input : JSON.stringify(input, null, 2);

  return text
    // Claves de Google Gemini / Google Cloud (AIza...)
    .replace(/\b(AIza[0-9A-Za-z-_]{35})\b/g, "AIza***********************************")
    // Claves de OpenAI o similares (sk-...)
    .replace(/\b(sk-[0-9A-Za-z]{20,})\b/g, "sk-********************")
    // Claves de Brave Search (brave-...)
    .replace(/\b(brave-[0-9A-Za-z-_]{10,})\b/g, "brave-**********")
    // Tokens Bearer en encabezados o texto
    .replace(/Bearer\s+[A-Za-z0-9\-._~+/]+=*/gi, "Bearer [REDACTED_TOKEN]")
    // Pares clave-valor en JSON que contengan tokens, passwords, secrets, api_keys
    .replace(
      /"(api[_-]?key|password|token|secret|authorization|auth|credential)"\s*:\s*"[^"]+"/gi,
      '"$1": "[REDACTED]"'
    )
    // Parámetros de consulta en URLs (ej. ?apiKey=xxx o &token=yyy)
    .replace(
      /([?&](?:api_?key|key|token|secret|auth)=)([^&\s"']+)/gi,
      "$1[REDACTED]"
    );
}
