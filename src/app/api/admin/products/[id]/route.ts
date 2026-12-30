import { NextRequest, NextResponse } from "next/server";
import { assertSameOrigin } from "@/lib/admin-auth";
import {
  deleteProductRecord,
  getAuthenticatedAdmin,
  updateProductRecord,
} from "@/lib/db";

export const dynamic = "force-dynamic";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!assertSameOrigin(request)) {
    return NextResponse.json({ error: "Forbidden origin" }, { status: 403 });
  }
  const admin = await getAuthenticatedAdmin(request);
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  try {
    const body = await request.json();
    if (
      body.image !== undefined &&
      String(body.image).trim() !== "" &&
      !String(body.image).startsWith("/images/") &&
      !String(body.image).startsWith("/api/static-images/")
    ) {
      return NextResponse.json(
        {
          error: "Product photo must be a local static path",
          errorAr: "صورة المنتج يجب أن تكون من الصور الثابتة المحلية فقط",
        },
        { status: 400 }
      );
    }

    const updated = await updateProductRecord(id, body, admin);
    if (!updated) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }
    return NextResponse.json({ product: updated });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to update product" },
      { status: 400 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!assertSameOrigin(request)) {
    return NextResponse.json({ error: "Forbidden origin" }, { status: 403 });
  }
  const admin = await getAuthenticatedAdmin(request);
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  try {
    const deleted = await deleteProductRecord(id, admin);
    if (!deleted) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to delete product" },
      { status: 400 }
    );
  }
}
