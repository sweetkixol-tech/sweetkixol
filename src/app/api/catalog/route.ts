import { NextResponse } from "next/server";
import { getCatalogData } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  const data = await getCatalogData({ includeInactive: false });
  return NextResponse.json(data);
}
