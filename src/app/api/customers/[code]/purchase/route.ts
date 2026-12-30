import { NextRequest, NextResponse } from "next/server";
import { assertSameOrigin } from "@/lib/admin-auth";
import { getAuthenticatedAdmin, logCustomerPurchaseAdmin } from "@/lib/db";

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

  let itemSummary = "Kixol Layer Cake";
  let note = "";
  let quantity = 1;

  try {
    const body = await request.json();
    if (body.itemSummary) itemSummary = String(body.itemSummary).trim();
    if (body.note) note = String(body.note).trim();
    if (
      body.quantity &&
      Number(body.quantity) >= 1 &&
      Number(body.quantity) <= 10
    ) {
      quantity = Math.floor(Number(body.quantity));
    }
  } catch {
    // Allow empty body for quick 1-tap scan logging
  }

  const result = await logCustomerPurchaseAdmin(
    decodeURIComponent(code),
    { itemSummary, note, quantity },
    admin
  );

  if (result.status === 404) {
    return NextResponse.json(
      { error: "Customer not found", errorAr: "لم يتم العثور على العميل" },
      { status: 404 }
    );
  }

  return NextResponse.json({
    customer: result.customer,
    unlockedFreeReward: result.newlyUnlockedFree > 0,
    newlyUnlockedFreeCount: result.newlyUnlockedFree,
    message:
      result.newlyUnlockedFree > 0
        ? "Purchase logged! Customer just unlocked a FREE Kixol Layer Cake!"
        : "Purchase logged successfully!",
    messageAr:
      result.newlyUnlockedFree > 0
        ? "تم تسجيل الشراء! مبروك العميل كمل ٩ مرات واستحق كيك مجاني!"
        : "تم تسجيل عملية الشراء وإضافة ختم جديد بنجاح!",
  });
}
