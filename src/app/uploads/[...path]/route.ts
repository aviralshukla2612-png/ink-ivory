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

    // Strict path traversal & hidden-dotfile containment check
    const rawSegments = pathSegments.map((s) => decodeURIComponent(String(s || "")));
    const hasUnsafeSegment = rawSegments.some(
      (s) =>
        !s ||
        s === "." ||
        s === ".." ||
        s.startsWith(".") ||
        s.includes("\0") ||
        s.includes("/") ||
        s.includes("\\")
    );
    if (hasUnsafeSegment) {
      return new NextResponse("Invalid File Path", { status: 400 });
    }

    const primaryRoot = path.resolve(process.cwd(), "public", "uploads");
    const fallbackRoot = path.resolve(getTempUploadRoot());
    const primaryPath = path.resolve(primaryRoot, ...rawSegments);
    const fallbackPath = path.resolve(fallbackRoot, ...rawSegments);

    const isInsidePrimary = primaryPath.startsWith(primaryRoot + path.sep);
    const isInsideFallback = fallbackPath.startsWith(fallbackRoot + path.sep);
    if (!isInsidePrimary && !isInsideFallback) {
      return new NextResponse("Forbidden File Path", { status: 403 });
    }

    const primaryStat = isInsidePrimary ? await stat(primaryPath).catch(() => null) : null;
    const resolvedPath =
      primaryStat && primaryStat.isFile()
        ? primaryPath
        : isInsideFallback
          ? await stat(fallbackPath)
              .then((st) => (st.isFile() ? fallbackPath : null))
              .catch(() => null)
          : null;

    if (!resolvedPath) {
      return new NextResponse("File Not Found", { status: 404 });
    }

    const ext = path.extname(resolvedPath).toLowerCase();
    const contentType = MIME_MAP[ext] || "application/octet-stream";

    const buffer = await readFile(resolvedPath);

    const responseHeaders: Record<string, string> = {
      "Content-Type": contentType,
      "Content-Length": String(buffer.length),
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'; sandbox",
    };
    if (ext === ".svg" || !MIME_MAP[ext]) {
      responseHeaders["Content-Disposition"] = "attachment";
    }

    return new NextResponse(buffer, {
      status: 200,
      headers: responseHeaders,
    });
  } catch (err) {
    console.error("Error serving uploaded file:", err);
    return new NextResponse("Internal Server Error", { status: 500 });
  }
}
