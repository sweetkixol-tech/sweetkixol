import { NextRequest, NextResponse } from "next/server";
import { assertSameOrigin } from "@/lib/admin-auth";
import {
  changeAdminPasscode,
  getAdminAuditLogs,
  getAuthenticatedAdmin,
  revokeAllAdminSessions,
} from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const admin = await getAuthenticatedAdmin(request);
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const security = await getAdminAuditLogs(admin);
  const cloudApiConfigured = Boolean(
    process.env.WHATSAPP_CLOUD_TOKEN && process.env.WHATSAPP_PHONE_NUMBER_ID
  );

  return NextResponse.json({
    ...security,
    cloudApiConfigured,
  });
}

export async function POST(request: NextRequest) {
  if (!assertSameOrigin(request)) {
    return NextResponse.json({ error: "Forbidden origin" }, { status: 403 });
  }

  const admin = await getAuthenticatedAdmin(request);
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const action = String(body.action ?? "");

    if (action === "change_passcode") {
      const currentPasscode = String(body.currentPasscode ?? "").trim();
      const newPasscode = String(body.newPasscode ?? "").trim();

      if (newPasscode.length < 4 || newPasscode.length > 20) {
        return NextResponse.json(
          {
            error: "New security passcode must be 4–20 characters",
            errorAr: "رمز الأمان الجديد يجب أن يكون بين ٤ و٢٠ حرف أو رقم",
          },
          { status: 400 }
        );
      }

      const result = await changeAdminPasscode(
        currentPasscode,
        newPasscode,
        admin
      );
      if (!result.ok) {
        return NextResponse.json(
          {
            error: result.error || "Current passcode is incorrect",
            errorAr: result.errorAr || "رمز الأمان الحالي غير صحيح",
          },
          { status: 400 }
        );
      }

      return NextResponse.json({
        ok: true,
        message: "Admin security passcode updated!",
        messageAr: "تم تحديث رمز أمان الإدارة بنجاح!",
      });
    }

    if (action === "revoke_all_sessions") {
      const keepCurrent = body.keepCurrent !== false;
      const revokedCount = await revokeAllAdminSessions(admin, keepCurrent);
      return NextResponse.json({
        ok: true,
        revokedCount,
        message: keepCurrent
          ? "Logged out all other devices!"
          : "All admin sessions revoked!",
        messageAr: keepCurrent
          ? "تم تسجيل خروج كل الأجهزة الأخرى بنجاح!"
          : "تم إنهاء جميع جلسات الإدارة بنجاح!",
      });
    }

    return NextResponse.json({ error: "Unknown action" }, { status: 400 });
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
}
