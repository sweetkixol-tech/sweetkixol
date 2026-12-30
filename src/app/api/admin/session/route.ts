import { NextRequest, NextResponse } from "next/server";
import {
  getAuthenticatedAdmin,
  getSupabaseConnectionStatus,
} from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const [admin, supabaseStatus] = await Promise.all([
    getAuthenticatedAdmin(request),
    getSupabaseConnectionStatus(),
  ]);

  if (!admin) {
    return NextResponse.json({
      authenticated: false,
      admin: null,
      supabaseStatus,
    });
  }

  return NextResponse.json({
    authenticated: true,
    admin: {
      adminId: admin.adminId,
      phone: admin.phone,
      name: admin.name,
      role: admin.role,
      storageMode: admin.storageMode,
    },
    supabaseStatus,
  });
}
