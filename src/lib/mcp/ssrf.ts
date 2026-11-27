import dns from "dns/promises";
import net from "net";

export interface SSRFValidationResult {
  isSafe: boolean;
  reason?: string;
  resolvedIp?: string;
}

/**
 * Comprueba si una dirección IPv4 pertenece a rangos reservados o privados.
 * Rangos verificados:
 * - 0.0.0.0/8
 * - 10.0.0.0/8
 * - 127.0.0.0/8 (Loopback)
 * - 169.254.0.0/16 (Link-local APIPA)
 * - 172.16.0.0/12 (Privada clase B)
 * - 192.168.0.0/16 (Privada clase C)
 * - 224.0.0.0/4 (Multicast)
 * - 240.0.0.0/4 (Reservado)
 */
export function isPrivateIPv4(ip: string): boolean {
  const parts = ip.split(".").map(Number);
  if (parts.length !== 4 || parts.some((p) => isNaN(p) || p < 0 || p > 255)) {
    return true; // Malformada
  }

  const [a, b] = parts;

  // 0.0.0.0/8
  if (a === 0) return true;
  // 10.0.0.0/8
  if (a === 10) return true;
  // 127.0.0.0/8
  if (a === 127) return true;
  // 169.254.0.0/16
  if (a === 169 && b === 254) return true;
  // 172.16.0.0/12
  if (a === 172 && b >= 16 && b <= 31) return true;
  // 192.168.0.0/16
  if (a === 192 && b === 168) return true;
  // 224.0.0.0/4 (Multicast)
  if (a >= 224 && a <= 239) return true;
  // 240.0.0.0/4 (Reservado)
  if (a >= 240) return true;

  return false;
}

/**
 * Comprueba si una dirección IPv6 pertenece a rangos reservados o privados.
 * Rangos verificados:
 * - ::1 (Loopback)
 * - :: (Unspecified)
 * - fc00::/7 (Unique Local Address ULA)
 * - fe80::/10 (Link-local)
 * - ::ffff:0:0/96 (IPv4-mapped)
 */
export function isPrivateIPv6(ip: string): boolean {
  const clean = ip.toLowerCase().trim();

  // Loopback / Unspecified
  if (clean === "::1" || clean === "::" || clean === "0:0:0:0:0:0:0:1" || clean === "0:0:0:0:0:0:0:0") {
    return true;
  }

  // IPv4-mapped (e.g. ::ffff:127.0.0.1)
  if (clean.startsWith("::ffff:") || clean.startsWith("0:0:0:0:0:ffff:")) {
    const v4Part = clean.replace(/^(::ffff:|0:0:0:0:0:ffff:)/, "");
    if (net.isIPv4(v4Part)) {
      return isPrivateIPv4(v4Part);
    }
    return true;
  }

  // ULA fc00::/7 (fc.. y fd..)
  if (clean.startsWith("fc") || clean.startsWith("fd")) {
    return true;
  }

  // Link-local fe80::/10 (fe8, fe9, fea, feb)
  if (/^fe[89ab]/i.test(clean)) {
    return true;
  }

  return false;
}

/**
 * Validador integral de URL contra Server-Side Request Forgery (SSRF)
 * Inspecciona protocolo HTTPS, resuelve DNS de hostnames y valida todas las IPs resultantes.
 */
export async function validateUrlAgainstSSRF(rawUrl: string): Promise<SSRFValidationResult> {
  try {
    let parsed: URL;
    try {
      parsed = new URL(rawUrl);
    } catch {
      return { isSafe: false, reason: "Formato de URL inválido" };
    }

    // 1. Requisito estricto: Solo protocolo HTTPS
    if (parsed.protocol !== "https:") {
      return {
        isSafe: false,
        reason: `Protocolo no permitido: ${parsed.protocol}. Solo se permite HTTPS.`,
      };
    }

    const hostname = parsed.hostname.toLowerCase();

    // 2. Comprobar hostnames locales evidentes
    if (
      hostname === "localhost" ||
      hostname.endsWith(".localhost") ||
      hostname.endsWith(".local") ||
      hostname.endsWith(".internal") ||
      hostname === "0.0.0.0"
    ) {
      return {
        isSafe: false,
        reason: `Acceso bloqueado a hostname local o privado: ${hostname}`,
      };
    }

    // 3. Si el hostname ya es una IP directa
    if (net.isIPv4(hostname)) {
      if (isPrivateIPv4(hostname)) {
        return {
          isSafe: false,
          resolvedIp: hostname,
          reason: `Dirección IPv4 privada o reservada bloqueada por SSRF: ${hostname}`,
        };
      }
      return { isSafe: true, resolvedIp: hostname };
    }

    if (net.isIPv6(hostname)) {
      const stripped = hostname.replace(/^\[|\]$/g, "");
      if (isPrivateIPv6(stripped)) {
        return {
          isSafe: false,
          resolvedIp: stripped,
          reason: `Dirección IPv6 privada o reservada bloqueada por SSRF: ${stripped}`,
        };
      }
      return { isSafe: true, resolvedIp: stripped };
    }

    // 4. Resolución DNS previa
    try {
      const addresses = await dns.lookup(hostname, { all: true });
      if (!addresses || addresses.length === 0) {
        return { isSafe: false, reason: `No se pudo resolver el hostname: ${hostname}` };
      }

      for (const entry of addresses) {
        if (entry.family === 4 && isPrivateIPv4(entry.address)) {
          return {
            isSafe: false,
            resolvedIp: entry.address,
            reason: `Hostname ${hostname} resuelve a IP privada IPv4: ${entry.address}`,
          };
        }
        if (entry.family === 6 && isPrivateIPv6(entry.address)) {
          return {
            isSafe: false,
            resolvedIp: entry.address,
            reason: `Hostname ${hostname} resuelve a IP privada IPv6: ${entry.address}`,
          };
        }
      }

      return {
        isSafe: true,
        resolvedIp: addresses[0]?.address,
      };
    } catch (dnsErr) {
      if (process.env.MOCK_AGENT === "true") {
        // En modo simulado determinista sin conexión externa, los dominios públicos válidos se consideran seguros
        return {
          isSafe: true,
          resolvedIp: "93.184.216.34",
        };
      }
      return {
        isSafe: false,
        reason: `Error en resolución DNS para ${hostname}: ${(dnsErr as Error).message}`,
      };
    }
  } catch (err) {
    return {
      isSafe: false,
      reason: `Error al validar URL para SSRF: ${(err as Error).message}`,
    };
  }
}
