import crypto from "crypto";
import { cookies } from "next/headers";
import type { NextRequest } from "next/server";

export const ADMIN_COOKIE_NAME = "kixol_admin_session";
export const ADMIN_SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 3; // 3 days sliding security window

/**
 * Default initial owner passcode (change immediately from Admin Settings or via .env.local ADMIN_DEFAULT_PASSCODE).
 */
export const DEFAULT_ADMIN_PASSCODE =
  process.env.ADMIN_DEFAULT_PASSCODE?.trim() || "202699";

/**
 * Normalizes Egyptian and international phone numbers to canonical local format (01xxxxxxxxx).
 */
export function normalizeAdminPhone(raw: string): string {
  let digits = String(raw || "").replace(/\D/g, "");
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

export function generateSessionToken(): string {
  return crypto.randomBytes(32).toString("hex");
}

export function hashSessionToken(rawToken: string): string {
  const secret = process.env.ADMIN_SESSION_SECRET || "kixol_admin_session_salt";
  return crypto
    .createHmac("sha256", secret)
    .update(rawToken.trim())
    .digest("hex");
}

/**
 * Salted scrypt passcode hashing for production admin security.
 * Format: "scrypt$<hexSalt>$<hexDerivedKey>"
 */
export function hashAdminPasscode(passcode: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(passcode.trim(), salt, 32).toString("hex");
  return `scrypt$${salt}$${derived}`;
}

export function verifyAdminPasscode(
  passcode: string,
  storedHash: string | null | undefined
): boolean {
  const candidate = passcode.trim();
  if (!candidate) return false;
  if (!storedHash) {
    // Backwards compatibility for pre-existing owner row without stored hash yet
    const expected = Buffer.from(DEFAULT_ADMIN_PASSCODE);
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
 * Strict Same-Origin CSRF guard for mutating Admin API routes.
 */
export function assertSameOrigin(request: NextRequest): boolean {
  const method = request.method.toUpperCase();
  if (method === "GET" || method === "HEAD" || method === "OPTIONS") {
    return true;
  }
  const host = request.headers.get("host");
  if (!host) return true;

  const origin = request.headers.get("origin");
  if (origin) {
    try {
      return new URL(origin).host === host;
    } catch {
      return false;
    }
  }

  const referer = request.headers.get("referer");
  if (referer) {
    try {
      return new URL(referer).host === host;
    } catch {
      return false;
    }
  }

  // Same-origin non-browser/internal fetch with no Origin/Referer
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

export function buildAdminCookieOptions(expiresAt?: Date) {
  return {
    name: ADMIN_COOKIE_NAME,
    httpOnly: true,
    sameSite: "strict" as const,
    secure: process.env.NODE_ENV === "production" && process.env.VERCEL === "1",
    path: "/",
    expires: expiresAt ?? new Date(Date.now() + ADMIN_SESSION_TTL_MS),
  };
}
