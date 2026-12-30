import { NextRequest, NextResponse } from "next/server";
import { assertSameOrigin } from "@/lib/admin-auth";
import {
  addAdminPhoneUser,
  getAuthenticatedAdmin,
  listAdminPhoneUsers,
} from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const admin = await getAuthenticatedAdmin(request);
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const admins = await listAdminPhoneUsers(admin);
  return NextResponse.json({ admins });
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
    const phone = String(body.phone ?? "").trim();
    const name = String(body.name ?? "").trim();
    const passcode = body.passcode ? String(body.passcode).trim() : undefined;
    const role =
      body.role === "owner" || body.role === "cashier" ? body.role : "manager";

    const created = await addAdminPhoneUser(
      { phone, name, role, passcode },
      admin
    );
    return NextResponse.json({ admin: created }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      {
        error: err instanceof Error ? err.message : "Failed to add admin phone",
        errorAr: "تعذر إضافة رقم الإدارة (تأكد أنه غير مكرر وصحيح)",
      },
      { status: 400 }
    );
  }
}
