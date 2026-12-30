import crypto from "crypto";
import { cookies } from "next/headers";
import type { NextRequest } from "next/server";

export const ADMIN_COOKIE_NAME = "kixol_admin_session";
export const ADMIN_SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 3; // 3 days sliding security window

/**
 * Default initial owner passcode (change immediately from Admin Settings or via env ADMIN_DEFAULT_PASSCODE).
 */
export const DEFAULT_ADMIN_PASSCODE =
  process.env.ADMIN_DEFAULT_PASSCODE?.trim() || "202699";

/**
 * Converts Arabic-Indic (٠-٩) and Persian (۰-۹) digits to standard ASCII 0-9.
 */
export function normalizeAsciiDigits(raw: string): string {
  return String(raw || "")
    .replace(/[\u0660-\u0669]/g, (ch) => String(ch.charCodeAt(0) - 0x0660))
    .replace(/[\u06F0-\u06F9]/g, (ch) => String(ch.charCodeAt(0) - 0x06f0));
}

/**
 * Normalizes Egyptian and international phone numbers to canonical local format (01xxxxxxxxx).
 */
export function normalizeAdminPhone(raw: string): string {
  let digits = normalizeAsciiDigits(raw).replace(/\D/g, "");
  if (digits.startsWith("0020") && digits.length === 14) {
    digits = "0" + digits.slice(4);
  } else if (digits.startsWith("20") && digits.length === 12) {
    digits = "0" + digits.slice(2);
  } else if (digits.length === 10 && digits.startsWith("1")) {
    digits = "0" + digits;
  }
  return digits;
}

/**
 * Converts a local Egyptian phone number to WhatsApp international digits (e.g. 01140951093 -> 201140951093).
 */
export function toWhatsappEgyptDigits(raw: string): string {
  const local = normalizeAdminPhone(raw);
  if (local.startsWith("01") && local.length === 11) {
    return "2" + local;
  }
  return local;
}

function getSessionSecret(): string {
  return (
    process.env.ADMIN_SESSION_SECRET?.trim() ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim() ||
    "kixol_admin_session_salt"
  );
}

export function generateSessionToken(): string {
  return crypto.randomBytes(32).toString("hex");
}

export function hashSessionToken(rawToken: string): string {
  return crypto
    .createHmac("sha256", getSessionSecret())
    .update(rawToken.trim())
    .digest("hex");
}

export interface StatelessFallbackPayload {
  adminId: string;
  phone: string;
  name: string;
  role: "owner" | "manager" | "cashier";
  exp: number;
  iat: number;
  jti: string;
}

/**
 * Cryptographically signed HMAC-SHA256 session token used in serverless/local fallback mode
 * so Admin sessions remain valid seamlessly across ephemeral Vercel containers before Supabase SQL runs.
 */
export function signFallbackSessionToken(
  user: {
    adminId: string;
    phone: string;
    name: string;
    role: "owner" | "manager" | "cashier";
  },
  expiresAt: Date
): string {
  const payload: StatelessFallbackPayload = {
    adminId: user.adminId,
    phone: user.phone,
    name: user.name,
    role: user.role,
    exp: expiresAt.getTime(),
    iat: Date.now(),
    jti: crypto.randomBytes(12).toString("hex"),
  };
  const encoded = Buffer.from(JSON.stringify(payload), "utf-8").toString(
    "base64url"
  );
  const sig = crypto
    .createHmac("sha256", getSessionSecret())
    .update(`kxs1.${encoded}`)
    .digest("base64url");
  return `kxs1.${encoded}.${sig}`;
}

export function verifyFallbackSessionToken(
  rawToken: string
): StatelessFallbackPayload | null {
  const parts = rawToken.trim().split(".");
  if (parts.length !== 3 || parts[0] !== "kxs1") return null;
  const [, encoded, providedSig] = parts;
  if (!encoded || !providedSig) return null;

  const expectedSig = crypto
    .createHmac("sha256", getSessionSecret())
    .update(`kxs1.${encoded}`)
    .digest("base64url");

  const a = Buffer.from(providedSig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return null;
  }

  try {
    const parsed = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf-8")
    ) as StatelessFallbackPayload;
    if (
      !parsed ||
      typeof parsed.adminId !== "string" ||
      typeof parsed.phone !== "string" ||
      typeof parsed.exp !== "number" ||
      parsed.exp <= Date.now()
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

/**
 * Salted scrypt passcode hashing for production admin security.
 * Format: "scrypt$<hexSalt>$<hexDerivedKey>"
 */
export function hashAdminPasscode(passcode: string): string {
  const normalized = normalizeAsciiDigits(passcode).trim();
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(normalized, salt, 32).toString("hex");
  return `scrypt$${salt}$${derived}`;
}

export function verifyAdminPasscode(
  passcode: string,
  storedHash: string | null | undefined
): boolean {
  const candidate = normalizeAsciiDigits(passcode).trim();
  if (!candidate) return false;
  if (!storedHash) {
    const expected = Buffer.from(normalizeAsciiDigits(DEFAULT_ADMIN_PASSCODE));
    const actual = Buffer.from(candidate);
    return (
      expected.length === actual.length &&
      crypto.timingSafeEqual(expected, actual)
    );
  }

  const parts = storedHash.split("$");
  if (parts.length !== 3 || parts[0] !== "scrypt") {
    return false;
  }
  const [, salt, hexKey] = parts;
  const derived = crypto.scryptSync(candidate, salt, 32);
  const expected = Buffer.from(hexKey, "hex");
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

export function getClientIp(request: NextRequest): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  const realIp = request.headers.get("x-real-ip");
  if (realIp) return realIp.trim();
  return "local";
}

/**
 * Strict Same-Origin CSRF guard for mutating Admin API routes (supports Vercel/proxy x-forwarded-host).
 */
export function assertSameOrigin(request: NextRequest): boolean {
  const method = request.method.toUpperCase();
  if (method === "GET" || method === "HEAD" || method === "OPTIONS") {
    return true;
  }

  const allowedHosts = new Set<string>();
  const host = request.headers.get("host");
  const forwardedHost = request.headers.get("x-forwarded-host");
  if (host) allowedHosts.add(host.toLowerCase());
  if (forwardedHost) {
    forwardedHost
      .split(",")
      .map((h) => h.trim().toLowerCase())
      .filter(Boolean)
      .forEach((h) => allowedHosts.add(h));
  }
  if (allowedHosts.size === 0) return true;

  const origin = request.headers.get("origin");
  if (origin) {
    try {
      return allowedHosts.has(new URL(origin).host.toLowerCase());
    } catch {
      return false;
    }
  }

  const referer = request.headers.get("referer");
  if (referer) {
    try {
      return allowedHosts.has(new URL(referer).host.toLowerCase());
    } catch {
      return false;
    }
  }

  return true;
}

export async function readAdminTokenFromRequest(
  request?: NextRequest
): Promise<string | null> {
  if (request) {
    const fromReq = request.cookies.get(ADMIN_COOKIE_NAME)?.value;
    if (fromReq) return fromReq;

    const rawCookieHeader = request.headers.get("cookie") || "";
    const match = rawCookieHeader.match(
      new RegExp(`(?:^|;\\s*)${ADMIN_COOKIE_NAME}=([^;]+)`)
    );
    if (match?.[1]) return decodeURIComponent(match[1]);
  }
  try {
    const cookieStore = await cookies();
    return cookieStore.get(ADMIN_COOKIE_NAME)?.value ?? null;
  } catch {
    return null;
  }
}

export function isHttpsRequest(request?: NextRequest): boolean {
  if (request) {
    const forwardedProto = request.headers
      .get("x-forwarded-proto")
      ?.split(",")[0]
      ?.trim()
      .toLowerCase();
    if (forwardedProto) return forwardedProto === "https";
    if (request.nextUrl?.protocol) {
      return request.nextUrl.protocol === "https:";
    }
  }
  return process.env.VERCEL === "1";
}

export function buildAdminCookieOptions(
  expiresAt?: Date,
  request?: NextRequest
) {
  return {
    name: ADMIN_COOKIE_NAME,
    httpOnly: true,
    sameSite: "strict" as const,
    secure: isHttpsRequest(request),
    path: "/",
    expires: expiresAt ?? new Date(Date.now() + ADMIN_SESSION_TTL_MS),
  };
}
