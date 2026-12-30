import { NextRequest, NextResponse } from "next/server";
import { assertSameOrigin } from "@/lib/admin-auth";
import {
  createProductRecord,
  getAuthenticatedAdmin,
  getCatalogData,
} from "@/lib/db";
import type { ProductItem } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const admin = await getAuthenticatedAdmin(request);
  if (!admin) {
    return NextResponse.json(
      { error: "Unauthorized", errorAr: "يرجى تسجيل الدخول برقم الإدارة" },
      { status: 401 }
    );
  }
  const catalog = await getCatalogData({
    includeInactive: true,
    adminTokenHash: admin.tokenHash,
  });
  return NextResponse.json(catalog);
}

export async function POST(request: NextRequest) {
  if (!assertSameOrigin(request)) {
    return NextResponse.json({ error: "Forbidden origin" }, { status: 403 });
  }
  const admin = await getAuthenticatedAdmin(request);
  if (!admin) {
    return NextResponse.json(
      { error: "Unauthorized", errorAr: "يرجى تسجيل الدخول برقم الإدارة" },
      { status: 401 }
    );
  }

  try {
    const body = await request.json();
    const nameEn = String(body.nameEn ?? "").trim();
    const nameAr = String(body.nameAr ?? "").trim();
    const toppingEn = String(body.toppingEn ?? "").trim();
    const toppingAr = String(body.toppingAr ?? "").trim();
    const image = String(body.image ?? "").trim();

    if (!nameEn || !nameAr) {
      return NextResponse.json(
        {
          error: "Both English and Arabic product names are required",
          errorAr: "اسم المنتج بالعربي والإنجليزي مطلوب",
        },
        { status: 400 }
      );
    }

    if (
      image &&
      !image.startsWith("/images/") &&
      !image.startsWith("/api/static-images/")
    ) {
      return NextResponse.json(
        {
          error: "Product photo must be a local static image path",
          errorAr: "صورة المنتج يجب أن تكون من الصور الثابتة المحلية فقط",
        },
        { status: 400 }
      );
    }

    const category =
      body.category === "classic" || body.category === "bar"
        ? (body.category as ProductItem["category"])
        : "sauce";

    const created = await createProductRecord(
      {
        category,
        nameEn,
        nameAr,
        toppingEn: toppingEn || nameEn,
        toppingAr: toppingAr || nameAr,
        toppingPrice: Number(body.toppingPrice) || 0,
        smallPrice: Number(body.smallPrice) || 170,
        mediumPrice: Number(body.mediumPrice) || 230,
        descriptionEn: String(body.descriptionEn ?? ""),
        descriptionAr: String(body.descriptionAr ?? ""),
        badgeEn: body.badgeEn ? String(body.badgeEn) : undefined,
        badgeAr: body.badgeAr ? String(body.badgeAr) : undefined,
        image,
        underToppingLayerImage: body.underToppingLayerImage
          ? String(body.underToppingLayerImage)
          : undefined,
        toppingLayerImage: body.toppingLayerImage
          ? String(body.toppingLayerImage)
          : undefined,
        layerAccent: body.layerAccent ? String(body.layerAccent) : "#632713",
        defaultView:
          image && body.defaultView === "photo" ? "photo" : "layers",
        isActive: body.isActive !== false,
        isOutOfStock: Boolean(body.isOutOfStock),
        sortOrder:
          body.sortOrder !== undefined ? Number(body.sortOrder) : undefined,
      },
      admin
    );

    return NextResponse.json({ product: created }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      {
        error: err instanceof Error ? err.message : "Failed to create product",
        errorAr: "حدث خطأ أثناء إضافة المنتج",
      },
      { status: 400 }
    );
  }
}
