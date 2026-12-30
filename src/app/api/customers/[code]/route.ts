import { NextRequest, NextResponse } from "next/server";
import { assertSameOrigin } from "@/lib/admin-auth";
import {
  deleteCustomerRecord,
  getAuthenticatedAdmin,
  lookupCustomerRecord,
} from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ code: string }> }
) {
  const { code } = await context.params;
  const admin = await getAuthenticatedAdmin(request);
  const customer = await lookupCustomerRecord(
    decodeURIComponent(code),
    admin?.tokenHash
  );

  if (!customer) {
    return NextResponse.json(
      { error: "Customer not found", errorAr: "العميل غير موجود" },
      { status: 404 }
    );
  }

  return NextResponse.json({ customer });
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ code: string }> }
) {
  if (!assertSameOrigin(request)) {
    return NextResponse.json({ error: "Forbidden origin" }, { status: 403 });
  }
  const admin = await getAuthenticatedAdmin(request);
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { code } = await context.params;
  const deleted = await deleteCustomerRecord(decodeURIComponent(code), admin);
  if (!deleted) {
    return NextResponse.json({ error: "Customer not found" }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}
