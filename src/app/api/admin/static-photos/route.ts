import { NextRequest, NextResponse } from "next/server";
import { promises as fs } from "fs";
import path from "path";
import { getAuthenticatedAdmin } from "@/lib/db";
import type { StaticPhotoAsset } from "@/lib/types";

export const dynamic = "force-dynamic";

const IMAGE_EXTS = new Set([".jpg", ".jpeg", ".png", ".webp", ".gif"]);

async function listFolder(folder: "products" | "layers"): Promise<StaticPhotoAsset[]> {
  const dir = path.join(process.cwd(), "public", "images", folder);
  try {
    await fs.mkdir(dir, { recursive: true });
    const entries = await fs.readdir(dir, { withFileTypes: true });
    const assets: StaticPhotoAsset[] = [];

    for (const entry of entries) {
      if (!entry.isFile()) continue;
      const ext = path.extname(entry.name).toLowerCase();
      if (!IMAGE_EXTS.has(ext)) continue;
      // Hide deprecated ganache photo from gallery
      if (entry.name.toLowerCase().includes("ganache")) continue;

      const stat = await fs.stat(path.join(dir, entry.name));
      assets.push({
        url: `/api/static-images/${folder}/${entry.name}`,
        filename: entry.name,
        folder,
        sizeBytes: stat.size,
        modifiedAt: stat.mtime.toISOString(),
      });
    }

    return assets.sort(
      (a, b) =>
        new Date(b.modifiedAt).getTime() - new Date(a.modifiedAt).getTime()
    );
  } catch {
    return [];
  }
}

export async function GET(request: NextRequest) {
  const admin = await getAuthenticatedAdmin(request);
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const [products, layers] = await Promise.all([
    listFolder("products"),
    listFolder("layers"),
  ]);

  return NextResponse.json({ products, layers });
}
