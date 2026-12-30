import { NextRequest, NextResponse } from "next/server";
import { assertSameOrigin } from "@/lib/admin-auth";
import {
  createExtraRecord,
  getAuthenticatedAdmin,
  getCatalogData,
} from "@/lib/db";
import type { ExtraAddon } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const admin = await getAuthenticatedAdmin(request);
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const catalog = await getCatalogData({
    includeInactive: true,
    adminTokenHash: admin.tokenHash,
  });
  return NextResponse.json({ extraToppings: catalog.extraToppings });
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
    const nameEn = String(body.nameEn ?? "").trim();
    const nameAr = String(body.nameAr ?? "").trim();
    if (!nameEn || !nameAr) {
      return NextResponse.json(
        { error: "Both English and Arabic names are required" },
        { status: 400 }
      );
    }

    const category: ExtraAddon["category"] =
      body.category === "bar" || body.category === "special"
        ? body.category
        : "sauce";

    const extra = await createExtraRecord(
      {
        nameEn,
        nameAr,
        descriptionEn: String(body.descriptionEn ?? ""),
        descriptionAr: String(body.descriptionAr ?? ""),
        price: Number(body.price) || 20,
        category,
        isActive: body.isActive !== false,
      },
      admin
    );

    return NextResponse.json({ extra }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to create extra" },
      { status: 400 }
    );
  }
}
