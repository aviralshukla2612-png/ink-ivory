import { NextRequest, NextResponse } from "next/server";
import { readFile, stat } from "fs/promises";
import path from "path";
import { getTempUploadRoot } from "@/lib/upload/persist-media";

export const runtime = "nodejs";

const MIME_MAP: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
  ".mp3": "audio/mpeg",
  ".wav": "audio/wav",
  ".aac": "audio/aac",
  ".m4a": "audio/mp4",
  ".ogg": "audio/ogg",
};

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ path: string[] }> }
) {
  try {
    const { path: pathSegments } = await params;
    if (!pathSegments || pathSegments.length === 0) {
      return new NextResponse("File Not Found", { status: 404 });
    }

    // Prevent path traversal and check public uploads first, then temp uploads fallback
    const safeSegments = pathSegments.map((s) => s.replace(/\.\./g, ""));
    const primaryPath = path.join(process.cwd(), "public", "uploads", ...safeSegments);
    const fallbackPath = path.join(getTempUploadRoot(), ...safeSegments);

    const primaryStat = await stat(primaryPath).catch(() => null);
    const resolvedPath =
      primaryStat && primaryStat.isFile()
        ? primaryPath
        : await stat(fallbackPath)
            .then((st) => (st.isFile() ? fallbackPath : null))
            .catch(() => null);

    if (!resolvedPath) {
      return new NextResponse("File Not Found", { status: 404 });
    }

    const ext = path.extname(resolvedPath).toLowerCase();
    const contentType = MIME_MAP[ext] || "application/octet-stream";

    const buffer = await readFile(resolvedPath);

    return new NextResponse(buffer, {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Content-Length": String(buffer.length),
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  } catch (err) {
    console.error("Error serving uploaded file:", err);
    return new NextResponse("Internal Server Error", { status: 500 });
  }
}
