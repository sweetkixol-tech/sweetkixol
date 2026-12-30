import { NextRequest, NextResponse } from "next/server";
import { buildAdminCookieOptions } from "@/lib/admin-auth";
import { logoutAdmin } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  await logoutAdmin(request);
  const response = NextResponse.json({ ok: true });
  response.cookies.set({
    ...buildAdminCookieOptions(new Date(0), request),
    value: "",
  });
  return response;
}
