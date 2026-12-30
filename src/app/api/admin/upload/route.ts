import { NextRequest, NextResponse } from "next/server";
import { promises as fs } from "fs";
import path from "path";
import crypto from "crypto";
import { assertSameOrigin } from "@/lib/admin-auth";
import { getAuthenticatedAdmin } from "@/lib/db";

export const dynamic = "force-dynamic";

const MAX_SIZE_BYTES = 8 * 1024 * 1024; // 8MB

function detectImageExt(buf: Buffer, fallbackName: string): string | null {
  // Check magic bytes for PNG, JPEG, WEBP, GIF
  if (
    buf.length >= 8 &&
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47
  ) {
    return ".png";
  }
  if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return ".jpg";
  }
  if (
    buf.length >= 12 &&
    buf.subarray(0, 4).toString("ascii") === "RIFF" &&
    buf.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return ".webp";
  }
  if (buf.length >= 6 && buf.subarray(0, 3).toString("ascii") === "GIF") {
    return ".gif";
  }
  const ext = path.extname(fallbackName).toLowerCase();
  if ([".png", ".jpg", ".jpeg", ".webp", ".gif"].includes(ext)) {
    return ext === ".jpeg" ? ".jpg" : ext;
  }
  return null;
}

/**
 * Local static photo uploader — writes strictly into local `public/images/<folder>/`.
 * ZERO photos are uploaded to Supabase Storage.
 */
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
    const formData = await request.formData();
    const file = formData.get("file");
    const folderRaw = String(formData.get("folder") ?? "products");
    const folder: "products" | "layers" =
      folderRaw === "layers" ? "layers" : "products";

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "Please attach an image file", errorAr: "يرجى اختيار ملف صورة" },
        { status: 400 }
      );
    }

    if (file.size === 0 || file.size > MAX_SIZE_BYTES) {
      return NextResponse.json(
        {
          error: "Image must be under 8 MB",
          errorAr: "حجم الصورة يجب ألا يتعدى 8 ميجابايت",
        },
        { status: 400 }
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const ext = detectImageExt(buffer, file.name);
    if (!ext) {
      return NextResponse.json(
        {
          error: "Only PNG, JPG, WEBP, or GIF images are supported",
          errorAr: "الصيغ المدعومة فقط: PNG, JPG, WEBP, GIF",
        },
        { status: 400 }
      );
    }

    const baseName = path
      .basename(file.name, path.extname(file.name))
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 36);

    const filename = `${baseName || "kixol-item"}-${Date.now().toString(36)}-${crypto
      .randomBytes(2)
      .toString("hex")}${ext}`;

    const targetDir = path.join(process.cwd(), "public", "images", folder);
    await fs.mkdir(targetDir, { recursive: true });
    await fs.writeFile(path.join(targetDir, filename), buffer);

    return NextResponse.json(
      {
        url: `/api/static-images/${folder}/${filename}`,
        staticPath: `/images/${folder}/${filename}`,
        filename,
        folder,
        sizeBytes: buffer.length,
        modifiedAt: new Date().toISOString(),
      },
      { status: 201 }
    );
  } catch (err) {
    return NextResponse.json(
      {
        error: err instanceof Error ? err.message : "Upload failed",
        errorAr: "فشل حفظ الصورة محلياً",
      },
      { status: 500 }
    );
  }
}
