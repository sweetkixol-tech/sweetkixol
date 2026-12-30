import { NextRequest, NextResponse } from "next/server";
import { promises as fs } from "fs";
import path from "path";
import { getAuthenticatedAdmin } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const admin = await getAuthenticatedAdmin(request);
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const sqlPath = path.join(
      process.cwd(),
      "supabase",
      "migrations",
      "20261230_kixol_schema.sql"
    );
    const sql = await fs.readFile(sqlPath, "utf-8");
    return NextResponse.json({ sql });
  } catch {
    return NextResponse.json({ error: "Migration file not found" }, { status: 404 });
  }
}
