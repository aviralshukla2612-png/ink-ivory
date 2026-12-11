/**
 * You Are Mine — Edge & Node Compatible Template Render Token Engine
 *
 * Prevents unpaid paywall bypass via direct `/template-*` or `/embed/*` URL query
 * parameters while keeping:
 *  - Public default demos (no personalization query params) working freely
 *  - Paid `/invite/[slug]` pages working seamlessly via server-signed `pub` tokens
 *  - Live Studio previews working seamlessly inside `/customize/*` iframes and via
 *    session-bound `studio` tokens that cannot be shared with other users' browsers.
 *
 * Uses Web Crypto API (`crypto.subtle`) so signing & verification are identical
 * in both Next.js Edge Middleware and Node.js Server Components / API routes.
 */

export const TEMPLATE_RENDER_TOKEN_PARAM = "_rt";

export type RenderTokenKind = "pub" | "studio";

// Query parameters strictly allowed on unauthenticated public demo / layout routes.
// Any parameter outside this set is treated as invitation personalization or publication state
// and requires either a valid server-signed `_rt` token or a same-origin Studio/Admin iframe.
const SAFE_DEMO_LAYOUT_PARAMS = new Set([
  "mode",
  "demo",
  "view",
  "auto",
  "studio",
  "skipOpening",
  "route",
  TEMPLATE_RENDER_TOKEN_PARAM,
]);

// Parameters ignored when computing the canonical personalization digest so legitimate
// layout/viewport overrides (e.g. phone/laptop switcher inside /embed) don't break valid tokens.
const DIGEST_IGNORED_PARAMS = new Set([
  TEMPLATE_RENDER_TOKEN_PARAM,
  "view",
  "auto",
  "skipOpening",
  "mode",
  "demo",
  "studio",
  "route",
]);

const TEMPLATE_RENDER_PATH_RE =
  /^\/(?:embed\/[^/]+|template-(?:0[1-9]|1[0-9])(?:\.html)?|template-01\/index\.html|valentine(?:\.html)?|birthday(?:\.html)?|date-planner(?:\.html)?)$/i;

const textEncoder = new TextEncoder();

export function isTemplateRenderPath(pathname: string): boolean {
  const normalized = pathname.replace(/\/+$/, "") || "/";
  return TEMPLATE_RENDER_PATH_RE.test(normalized);
}

export function normalizeTemplatePathname(pathname: string): string {
  return (pathname.trim().replace(/\/+$/, "") || "/").toLowerCase();
}

export function hasPersonalizationParams(searchParams: URLSearchParams): boolean {
  for (const key of searchParams.keys()) {
    if (!SAFE_DEMO_LAYOUT_PARAMS.has(key)) {
      return true;
    }
  }
  return false;
}

export function stripPersonalizationParams(url: URL): URL {
  const clean = new URL(url.toString());
  const keysToDelete: string[] = [];
  for (const key of clean.searchParams.keys()) {
    if (!SAFE_DEMO_LAYOUT_PARAMS.has(key) || key === TEMPLATE_RENDER_TOKEN_PARAM) {
      keysToDelete.push(key);
    }
  }
  for (const key of keysToDelete) {
    clean.searchParams.delete(key);
  }
  if (!clean.searchParams.has("mode") && clean.searchParams.get("studio") !== "1") {
    clean.searchParams.set("mode", "demo");
  }
  return clean;
}

function getRenderTokenSigningSecret(): string | null {
  const sessionSecret = process.env.SESSION_SECRET?.trim();
  if (sessionSecret && !sessionSecret.includes("fallback") && !sessionSecret.includes("replace")) {
    return `yam_rt_v1:${sessionSecret}`;
  }
  const adminSecret = process.env.ADMIN_SECRET_KEY?.trim();
  if (adminSecret && !adminSecret.includes("replace")) {
    return `yam_rt_v1:${adminSecret}`;
  }
  if (process.env.NODE_ENV !== "production") {
    // Deterministic dev-only fallback so Edge Middleware and Node Server Components
    // share the same signing key during local development when .env.local omits secrets.
    return "yam_rt_v1:local_dev_render_token_secret_do_not_use_in_prod";
  }
  return null;
}

function bytesToHex(bytes: Uint8Array): string {
  let out = "";
  for (let i = 0; i < bytes.length; i++) {
    out += bytes[i].toString(16).padStart(2, "0");
  }
  return out;
}

function constantTimeHexEqual(a: string, b: string): boolean {
  if (!a || !b || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

async function sha256Hex(input: string): Promise<string> {
  const digest = await globalThis.crypto.subtle.digest("SHA-256", textEncoder.encode(input));
  return bytesToHex(new Uint8Array(digest));
}

async function hmacSha256Hex(secret: string, message: string): Promise<string> {
  const key = await globalThis.crypto.subtle.importKey(
    "raw",
    textEncoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sig = await globalThis.crypto.subtle.sign("HMAC", key, textEncoder.encode(message));
  return bytesToHex(new Uint8Array(sig));
}

export async function computeRenderParamsDigest(
  pathname: string,
  searchParams: URLSearchParams
): Promise<string> {
  const normPath = normalizeTemplatePathname(pathname);
  const entries: Array<[string, string]> = [];
  searchParams.forEach((value, key) => {
    if (!DIGEST_IGNORED_PARAMS.has(key)) {
      entries.push([key, value]);
    }
  });
  entries.sort(([k1, v1], [k2, v2]) => (k1 === k2 ? (v1 < v2 ? -1 : v1 > v2 ? 1 : 0) : k1 < k2 ? -1 : 1));
  const canonical = `${normPath}|${entries.map(([k, v]) => `${k}=${v}`).join("&")}`;
  return (await sha256Hex(canonical)).slice(0, 24);
}

export async function hashRenderSessionBinding(cookieValue: string): Promise<string> {
  return (await sha256Hex(`session_bind:${cookieValue.trim()}`)).slice(0, 16);
}

/**
 * Edge-safe verification of the HttpOnly admin session cookie signature and expiry.
 * Allows authenticated administrators to preview templates directly from the Admin Builder.
 */
export async function verifyAdminSessionCookieInEdge(
  sessionCookie: string | null | undefined
): Promise<boolean> {
  const token = String(sessionCookie || "").trim();
  if (!token) return false;
  const parts = token.split(".");

  // V2 format: v2.<sessionId>.<role>.<userId>.<emailB64>.<issuedAt>.<expiresAt>.<sig>
  if (parts.length === 8 && parts[0] === "v2") {
    const [, sessionId, role, userId, emailB64, issuedAtStr, expiresAtStr, sig] = parts;
    const expiresAt = Number(expiresAtStr);
    if (!Number.isFinite(expiresAt) || Date.now() > expiresAt) return false;

    const dedicated = process.env.ADMIN_SESSION_SECRET?.trim();
    const adminKey = process.env.ADMIN_SECRET_KEY?.trim();
    let signingSecret = "";
    if (dedicated && !dedicated.includes("replace") && dedicated.length >= 24) {
      signingSecret = dedicated;
    } else if (adminKey && !adminKey.includes("replace")) {
      signingSecret = await hmacSha256Hex(adminKey, "yam_admin_session_signing_key_v2");
    } else {
      return false;
    }

    const payload = `v2.${sessionId}.${role}.${userId}.${emailB64}.${issuedAtStr}.${expiresAtStr}`;
    const expectedSig = (await hmacSha256Hex(signingSecret, payload)).slice(0, 32);
    return constantTimeHexEqual(sig, expectedSig);
  }

  return false;
}

/**
 * Signs a tamper-proof render token for a template URL.
 * - `kind: "pub"` is issued exclusively by server-side `/invite/[slug]` for paid active publications.
 * - `kind: "studio"` is bound to the creator's HttpOnly guest/admin session cookie,
 *   so preview links work in the creator's browser but cannot be shared as free invitations.
 */
export async function signTemplateRenderToken(params: {
  pathname: string;
  searchParams: URLSearchParams;
  kind: RenderTokenKind;
  bindingHash?: string;
  ttlMs?: number;
}): Promise<string | null> {
  const secret = getRenderTokenSigningSecret();
  if (!secret) return null;

  const ttlMs = params.ttlMs ?? (params.kind === "pub" ? 30 * 60 * 1000 : 15 * 60 * 1000);
  const exp = Date.now() + ttlMs;
  const digest = await computeRenderParamsDigest(params.pathname, params.searchParams);
  const binding = params.kind === "studio" ? params.bindingHash || "-" : "-";

  const payload = `rt1.${params.kind}.${exp}.${digest}.${binding}`;
  const sig = (await hmacSha256Hex(secret, payload)).slice(0, 32);
  return `${payload}.${sig}`;
}

export async function verifyTemplateRenderToken(params: {
  token: string | null | undefined;
  pathname: string;
  searchParams: URLSearchParams;
  guestCookieValue?: string | null;
  adminCookieValue?: string | null;
}): Promise<{ valid: boolean; kind?: RenderTokenKind }> {
  const token = String(params.token || "").trim();
  if (!token) return { valid: false };

  const secret = getRenderTokenSigningSecret();
  if (!secret) return { valid: false };

  const parts = token.split(".");
  if (parts.length !== 6 || parts[0] !== "rt1") return { valid: false };

  const [, kindRaw, expStr, digest, binding, sig] = parts;
  if (kindRaw !== "pub" && kindRaw !== "studio") return { valid: false };

  const exp = Number(expStr);
  if (!Number.isFinite(exp) || Date.now() > exp) return { valid: false };

  const payload = `rt1.${kindRaw}.${expStr}.${digest}.${binding}`;
  const expectedSig = (await hmacSha256Hex(secret, payload)).slice(0, 32);
  if (!constantTimeHexEqual(sig, expectedSig)) return { valid: false };

  const expectedDigest = await computeRenderParamsDigest(params.pathname, params.searchParams);
  if (!constantTimeHexEqual(digest, expectedDigest)) return { valid: false };

  if (kindRaw === "studio") {
    // Studio previews must never spoof published=true
    if (params.searchParams.get("published") === "true") {
      return { valid: false };
    }
    let sessionMatched = false;
    if (params.guestCookieValue) {
      const expectedGuestBinding = await hashRenderSessionBinding(params.guestCookieValue);
      if (constantTimeHexEqual(binding, expectedGuestBinding)) {
        sessionMatched = true;
      }
    }
    if (!sessionMatched && params.adminCookieValue) {
      const expectedAdminBinding = await hashRenderSessionBinding(params.adminCookieValue);
      if (constantTimeHexEqual(binding, expectedAdminBinding)) {
        sessionMatched = true;
      }
    }
    if (!sessionMatched) {
      return { valid: false };
    }
  }

  return { valid: true, kind: kindRaw };
}
