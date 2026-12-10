import { NextRequest } from "next/server";

export type TrustedProxyType = "cloudflare" | "vercel" | "nginx" | "reverse-proxy" | "none";

function safeSecretEqual(a: string, b: string): boolean {
  if (!a || !b || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

/**
 * You Are Mine — Trusted Proxy & Client IP Extraction Engine
 *
 * Implements strict trusted-proxy boundaries:
 * - Never auto-trusts spoofable client headers (cf-ray, cf-connecting-ip, x-vercel-id).
 * - Requires explicit TRUSTED_PROXY_TYPE configuration (or Vercel platform env).
 * - In reverse-proxy/nginx mode, prefers X-Real-IP (set by Nginx $remote_addr) or
 *   reads from the rightmost untrusted X-Forwarded-For hop to prevent leftmost-IP spoofing.
 * - Enforces validation of IPv4 and IPv6 syntax.
 */
export function getClientIp(request: NextRequest): string {
  const rawProxyType = (process.env.TRUSTED_PROXY_TYPE || "").trim().toLowerCase();
  const configuredProxyType: TrustedProxyType =
    rawProxyType === "cloudflare" ||
    rawProxyType === "vercel" ||
    rawProxyType === "nginx" ||
    rawProxyType === "reverse-proxy" ||
    rawProxyType === "none"
      ? rawProxyType
      : process.env.VERCEL === "1"
      ? "vercel"
      : "none";

  // 1. Explicit Cloudflare Mode: only trust cf-connecting-ip when explicitly configured
  // and origin firewall restricts direct traffic to Cloudflare edge IPs.
  if (configuredProxyType === "cloudflare") {
    const trustedSecret = process.env.TRUSTED_PROXY_SECRET?.trim();
    const incomingSecret = request.headers.get("x-proxy-secret")?.trim() || "";
    if (!trustedSecret || safeSecretEqual(incomingSecret, trustedSecret)) {
      const cfIp = request.headers.get("cf-connecting-ip");
      if (cfIp && isValidIp(cfIp)) {
        return cfIp.trim();
      }
    }
  }

  // 2. Explicit Vercel Mode (or server-side VERCEL=1 runtime): trust x-vercel-ip / x-real-ip.
  if (configuredProxyType === "vercel") {
    const vercelIp = request.headers.get("x-vercel-ip") || request.headers.get("x-real-ip");
    if (vercelIp && isValidIp(vercelIp)) {
      return vercelIp.trim();
    }
  }

  // 3. Explicit Trusted Reverse Proxy / Nginx Mode
  if (configuredProxyType === "nginx" || configuredProxyType === "reverse-proxy") {
    const trustedSecret = process.env.TRUSTED_PROXY_SECRET?.trim();
    const incomingSecret = request.headers.get("x-proxy-secret")?.trim() || "";

    if (!trustedSecret || safeSecretEqual(incomingSecret, trustedSecret)) {
      // Prefer X-Real-IP (overwritten by Nginx via `proxy_set_header X-Real-IP $remote_addr`)
      const realIp = request.headers.get("x-real-ip");
      if (realIp && isValidIp(realIp)) {
        return realIp.trim();
      }

      // When falling back to X-Forwarded-For, count trusted proxy hops from the RIGHT
      // because Nginx appends `$remote_addr` to the end, whereas clients can spoof leftmost entries.
      const xForwardedFor = request.headers.get("x-forwarded-for");
      if (xForwardedFor) {
        const ips = xForwardedFor
          .split(",")
          .map((ip) => ip.trim())
          .filter((ip) => isValidIp(ip));
        if (ips.length > 0) {
          const parsedHops = parseInt(process.env.TRUSTED_PROXY_HOPS || "1", 10);
          const trustedHops = Number.isFinite(parsedHops) && parsedHops >= 1 ? parsedHops : 1;
          const idx = Math.max(0, ips.length - trustedHops);
          if (ips[idx]) return ips[idx];
        }
      }
    }
  }

  // 4. Development / test flag only (never enabled in production)
  if (process.env.NODE_ENV !== "production" && process.env.ALLOW_UNTRUSTED_FORWARDED_IP === "true") {
    const xForwardedFor = request.headers.get("x-forwarded-for");
    if (xForwardedFor) {
      const ips = xForwardedFor.split(",").map((ip) => ip.trim());
      if (ips[0] && isValidIp(ips[0])) return ips[0];
    }
  }

  // 5. Default Secure Stance:
  // Never trust unconfigured client-supplied proxy headers.
  return "127.0.0.1";
}

/**
 * Validates whether a string is a syntactically valid IPv4 or IPv6 address.
 */
export function isValidIp(ip: string): boolean {
  if (!ip || typeof ip !== "string") return false;
  const trimmed = ip.trim();
  if (trimmed.length > 64) return false;

  // Strip IPv4-mapped IPv6 prefix (e.g. ::ffff:203.0.113.10)
  const normalized = trimmed.toLowerCase().startsWith("::ffff:")
    ? trimmed.slice(7)
    : trimmed;

  // IPv4 regex (0.0.0.0 to 255.255.255.255)
  const ipv4Regex =
    /^(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)$/;

  if (ipv4Regex.test(normalized)) return true;

  // IPv6 check (supports full and compressed forms like 2001:db8::1, ::1, ::)
  const ipv6Regex =
    /^(?:(?:[0-9a-fA-F]{1,4}:){7}[0-9a-fA-F]{1,4}|(?:[0-9a-fA-F]{1,4}:){1,7}:|(?:[0-9a-fA-F]{1,4}:){1,6}:[0-9a-fA-F]{1,4}|(?:[0-9a-fA-F]{1,4}:){1,5}(?::[0-9a-fA-F]{1,4}){1,2}|(?:[0-9a-fA-F]{1,4}:){1,4}(?::[0-9a-fA-F]{1,4}){1,3}|(?:[0-9a-fA-F]{1,4}:){1,3}(?::[0-9a-fA-F]{1,4}){1,4}|(?:[0-9a-fA-F]{1,4}:){1,2}(?::[0-9a-fA-F]{1,4}){1,5}|[0-9a-fA-F]{1,4}:(?::[0-9a-fA-F]{1,4}){1,6}|:(?:(?::[0-9a-fA-F]{1,4}){1,7}|:))$/;

  return ipv6Regex.test(trimmed);
}

/**
 * Standardized, collision-resistant rate-limit cache key generator.
 */
export function buildRateLimitKey(params: {
  category: string;
  ip: string;
  identifier?: string;
  resourceId?: string;
  globalScope?: boolean;
}): string {
  const parts = ["rl", params.category, params.globalScope ? "global" : params.ip];
  if (params.identifier) parts.push(params.identifier);
  if (params.resourceId) parts.push(params.resourceId);
  return parts.join(":");
}
