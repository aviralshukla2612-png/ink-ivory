import { NextRequest, NextResponse } from "next/server";
import { stat } from "fs/promises";
import { createReadStream } from "fs";
import { Readable } from "stream";
import path from "path";
import { getTempUploadRoot } from "@/lib/upload/persist-media";
import { checkRateLimitAsync } from "@/lib/security/rate-limit";
import { createRateLimitResponse } from "@/lib/security/rate-limit-response";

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
  ".mp4": "video/mp4",
  ".webm": "video/webm",
  ".mov": "video/quicktime",
  ".m4v": "video/mp4",
};

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ path: string[] }> }
) {
  const rl = await checkRateLimitAsync(req, "publicInvitation");
  if (!rl.success) return createRateLimitResponse(rl);

  try {
    const { path: pathSegments } = await params;
    if (!pathSegments || pathSegments.length === 0) {
      return new NextResponse("File Not Found", { status: 404 });
    }

    // Strict path traversal & hidden-dotfile containment check
    let rawSegments: string[];
    try {
      rawSegments = pathSegments.map((s) => decodeURIComponent(String(s || "")));
    } catch {
      return new NextResponse("Invalid File Path", { status: 400 });
    }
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
    const fallbackStat =
      !primaryStat && isInsideFallback ? await stat(fallbackPath).catch(() => null) : null;

    const resolvedPath =
      primaryStat && primaryStat.isFile()
        ? primaryPath
        : fallbackStat && fallbackStat.isFile()
          ? fallbackPath
          : null;
    const resolvedStat =
      primaryStat && primaryStat.isFile()
        ? primaryStat
        : fallbackStat && fallbackStat.isFile()
          ? fallbackStat
          : null;

    if (!resolvedPath || !resolvedStat) {
      return new NextResponse("File Not Found", { status: 404 });
    }

    const ext = path.extname(resolvedPath).toLowerCase();
    const contentType = MIME_MAP[ext] || "application/octet-stream";
    const totalLength = resolvedStat.size;
    const isStreamable = contentType.startsWith("video/") || contentType.startsWith("audio/");

    const baseHeaders: Record<string, string> = {
      "Content-Type": contentType,
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
      "Accept-Ranges": "bytes",
    };
    if (!isStreamable) {
      baseHeaders["Content-Security-Policy"] = "default-src 'none'; sandbox";
    }
    if (ext === ".svg" || !MIME_MAP[ext]) {
      baseHeaders["Content-Disposition"] = "attachment";
    }

    // Stream byte ranges directly from disk without buffering large videos into heap memory (OOM DoS prevention)
    const rangeHeader = req.headers.get("range");
    if (isStreamable && rangeHeader && totalLength > 0) {
      const m = rangeHeader.match(/^bytes=(\d*)-(\d*)$/);
      if (m) {
        const start = m[1] ? parseInt(m[1], 10) : 0;
        const end = m[2] ? Math.min(parseInt(m[2], 10), totalLength - 1) : totalLength - 1;
        if (
          !Number.isFinite(start) ||
          !Number.isFinite(end) ||
          start < 0 ||
          start >= totalLength ||
          end < start
        ) {
          return new NextResponse("Range Not Satisfiable", {
            status: 416,
            headers: { "Content-Range": `bytes */${totalLength}` },
          });
        }

        const chunkLength = end - start + 1;
        const stream = Readable.toWeb(createReadStream(resolvedPath, { start, end })) as ReadableStream;
        return new NextResponse(stream, {
          status: 206,
          headers: {
            ...baseHeaders,
            "Content-Range": `bytes ${start}-${end}/${totalLength}`,
            "Content-Length": String(chunkLength),
          },
        });
      }
    }

    const fullStream = Readable.toWeb(createReadStream(resolvedPath)) as ReadableStream;
    return new NextResponse(fullStream, {
      status: 200,
      headers: {
        ...baseHeaders,
        "Content-Length": String(totalLength),
      },
    });
  } catch (err) {
    console.error("Error serving uploaded file:", err);
    return new NextResponse("Internal Server Error", { status: 500 });
  }
}
