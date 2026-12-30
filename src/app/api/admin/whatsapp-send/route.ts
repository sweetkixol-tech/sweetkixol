import { NextRequest, NextResponse } from "next/server";
import { assertSameOrigin, toWhatsappEgyptDigits } from "@/lib/admin-auth";
import { getAuthenticatedAdmin, recordAdminAuditEvent } from "@/lib/db";

export const dynamic = "force-dynamic";

/**
 * Optional WhatsApp Business Cloud API bulk sender.
 * Works automatically if WHATSAPP_CLOUD_TOKEN and WHATSAPP_PHONE_NUMBER_ID are set in .env.local.
 * Otherwise the Admin Dashboard uses the instant zero-cost WhatsApp Web/App broadcast queue.
 */
export async function POST(request: NextRequest) {
  if (!assertSameOrigin(request)) {
    return NextResponse.json({ error: "Forbidden origin" }, { status: 403 });
  }

  const admin = await getAuthenticatedAdmin(request);
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const token = process.env.WHATSAPP_CLOUD_TOKEN;
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;

  if (!token || !phoneNumberId) {
    return NextResponse.json(
      {
        cloudApiConfigured: false,
        error: "WhatsApp Cloud API keys not set — use the built-in 1-click WhatsApp queue.",
        errorAr:
          "مفاتيح WhatsApp Cloud API غير مفعلة — استخدم الإرسال الفوري المجاني عبر واتساب ويب/التطبيق.",
      },
      { status: 400 }
    );
  }

  try {
    const body = await request.json();
    const recipients = Array.isArray(body.recipients)
      ? (body.recipients as { phone: string; message: string; name?: string }[])
      : [];

    if (recipients.length === 0) {
      return NextResponse.json(
        { error: "No recipients selected", errorAr: "اختر عميل واحد على الأقل" },
        { status: 400 }
      );
    }

    let sent = 0;
    let failed = 0;

    for (const r of recipients.slice(0, 100)) {
      const to = toWhatsappEgyptDigits(r.phone);
      if (to.length < 10) {
        failed += 1;
        continue;
      }
      try {
        const res = await fetch(
          `https://graph.facebook.com/v21.0/${phoneNumberId}/messages`,
          {
            method: "POST",
            headers: {
              Authorization: `Bearer ${token}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              messaging_product: "whatsapp",
              to,
              type: "text",
              text: { body: String(r.message || "").slice(0, 4096) },
            }),
          }
        );
        if (res.ok) sent += 1;
        else failed += 1;
      } catch {
        failed += 1;
      }
    }

    await recordAdminAuditEvent(
      admin,
      "whatsapp_broadcast",
      `Sent ${sent} WhatsApp messages (${failed} failed)`
    );

    return NextResponse.json({
      ok: true,
      sent,
      failed,
      message: `Sent ${sent} WhatsApp message(s)${failed > 0 ? ` (${failed} failed)` : ""}`,
      messageAr: `تم إرسال ${sent} رسالة واتساب بنجاح${failed > 0 ? ` (فشل ${failed})` : ""}`,
    });
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
}
