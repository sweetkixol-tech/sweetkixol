import { NextRequest, NextResponse } from "next/server";
import { assertSameOrigin } from "@/lib/admin-auth";
import { getAuthenticatedAdmin, redeemCustomerRewardAdmin } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ code: string }> }
) {
  if (!assertSameOrigin(request)) {
    return NextResponse.json({ error: "Forbidden origin" }, { status: 403 });
  }
  const admin = await getAuthenticatedAdmin(request);
  if (!admin) {
    return NextResponse.json(
      {
        error: "Unauthorized: Admin phone login required",
        errorAr: "يرجى تسجيل الدخول برقم الإدارة أولاً",
      },
      { status: 401 }
    );
  }

  const { code } = await context.params;

  let action: "free_cake" | "birthday_50" = "free_cake";
  let note = "";

  try {
    const body = await request.json();
    if (body.action === "birthday_50") action = "birthday_50";
    if (body.note) note = String(body.note).trim();
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const result = await redeemCustomerRewardAdmin(
    decodeURIComponent(code),
    { action, note },
    admin
  );

  if (result.status === 404) {
    return NextResponse.json(
      { error: "Customer not found", errorAr: "العميل غير موجود" },
      { status: 404 }
    );
  }
  if (result.status === 400) {
    return NextResponse.json(
      { error: result.error, errorAr: result.errorAr },
      { status: 400 }
    );
  }

  return NextResponse.json({
    customer: result.customer,
    message: result.message,
    messageAr: result.messageAr,
  });
}
