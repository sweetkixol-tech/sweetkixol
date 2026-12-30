import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function POST() {
  return NextResponse.json(
    {
      error: "Deprecated endpoint. Use /api/admin/login with phone + security passcode.",
      errorAr: "تم إيقاف هذا المسار — استخدم بوابة الإدارة المحمية /admin.",
    },
    { status: 410 }
  );
}
