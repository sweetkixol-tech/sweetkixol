import { NextRequest, NextResponse } from "next/server";
import { promises as fs } from "fs";
import path from "path";

export const dynamic = "force-dynamic";

const ALLOWED_FOLDERS = new Set(["products", "layers"]);
const SAFE_FILENAME = /^[a-zA-Z0-9._-]+$/;

const MIME_BY_EXT: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".gif": "image/gif",
};

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ folder: string; filename: string }> }
) {
  const { folder, filename } = await context.params;

  if (
    !ALLOWED_FOLDERS.has(folder) ||
    !SAFE_FILENAME.test(filename) ||
    filename.includes("..")
  ) {
    return NextResponse.json({ error: "Invalid image path" }, { status: 400 });
  }

  const ext = path.extname(filename).toLowerCase();
  const contentType = MIME_BY_EXT[ext];
  if (!contentType) {
    return NextResponse.json({ error: "Unsupported format" }, { status: 400 });
  }

  const targetDir = path.resolve(process.cwd(), "public", "images", folder);
  const fullPath = path.resolve(targetDir, filename);
  if (!fullPath.startsWith(targetDir + path.sep)) {
    return NextResponse.json({ error: "Forbidden path" }, { status: 403 });
  }

  try {
    const buffer = await fs.readFile(fullPath);
    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  } catch {
    return NextResponse.json({ error: "Image not found" }, { status: 404 });
  }
}
