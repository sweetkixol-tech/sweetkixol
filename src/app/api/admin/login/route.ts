import { NextRequest, NextResponse } from "next/server";
import {
  assertSameOrigin,
  buildAdminCookieOptions,
  getClientIp,
  normalizeAdminPhone,
} from "@/lib/admin-auth";
import {
  clearLoginRateLimit,
  checkLoginRateLimit,
  recordFailedLoginAttempt,
} from "@/lib/rate-limit";
import {
  getSupabaseConnectionStatus,
  loginAdminWithPhoneAndPasscode,
} from "@/lib/db";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  if (!assertSameOrigin(request)) {
    return NextResponse.json(
      { error: "Cross-origin request blocked", errorAr: "طلب غير مصرح به" },
      { status: 403 }
    );
  }

  try {
    const body = await request.json();
    const phone = String(body.phone ?? "").trim();
    const passcode = String(body.passcode ?? "").trim();
    const cleanPhone = normalizeAdminPhone(phone);
    const clientIp = getClientIp(request);

    const rateKeys = [`ip:${clientIp}`];
    if (cleanPhone.length >= 6) {
      rateKeys.push(`phone:${cleanPhone}`);
    }

    const rate = checkLoginRateLimit(rateKeys);
    if (!rate.allowed) {
      const mins = Math.max(1, Math.ceil(rate.retryAfterSeconds / 60));
      return NextResponse.json(
        {
          error: `Too many failed attempts. Locked for ${mins} minute(s).`,
          errorAr: `تم حظر تسجيل الدخول مؤقتاً لمدة ${mins} دقيقة بسبب محاولات خاطئة متكررة.`,
          retryAfterSeconds: rate.retryAfterSeconds,
        },
        {
          status: 429,
          headers: { "Retry-After": String(rate.retryAfterSeconds) },
        }
      );
    }

    const result = await loginAdminWithPhoneAndPasscode(
      phone,
      passcode,
      clientIp
    );

    if (!result.ok || !result.token || !result.admin) {
      const recorded = recordFailedLoginAttempt(rateKeys);
      return NextResponse.json(
        {
          error: recorded.locked
            ? "Too many failed attempts. Login locked for 15 minutes."
            : result.error || "Invalid phone number or security passcode",
          errorAr: recorded.locked
            ? "تم قفل الدخول لمدة ١٥ دقيقة بسبب محاولات خاطئة متكررة."
            : result.errorAr || "رقم التليفون أو رمز الأمان غير صحيح",
          remainingAttempts: recorded.remainingAttempts,
        },
        { status: recorded.locked ? 429 : 401 }
      );
    }

    clearLoginRateLimit(rateKeys);

    const supabaseStatus = await getSupabaseConnectionStatus();
    const response = NextResponse.json({
      ok: true,
      admin: result.admin,
      supabaseStatus,
    });

    response.cookies.set({
      ...buildAdminCookieOptions(result.expiresAt),
      value: result.token,
    });

    return response;
  } catch {
    return NextResponse.json(
      { error: "Invalid request payload", errorAr: "بيانات غير صالحة" },
      { status: 400 }
    );
  }
}
