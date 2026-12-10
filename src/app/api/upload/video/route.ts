import { NextRequest, NextResponse } from "next/server";
import { getAdminSession, getOrCreateGuestToken, verifyCsrfOrigin } from "@/lib/auth";
import { checkRateLimitAsync } from "@/lib/security/rate-limit";
import { createRateLimitResponse } from "@/lib/security/rate-limit-response";
import { validateVideoMagicBytes, sanitizeFileName } from "@/lib/security/file-guard";
import { logSecurityEvent } from "@/lib/security/logger";
import { saveUploadedMedia } from "@/lib/upload/persist-media";
import { store } from "@/lib/store";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  const rl = await checkRateLimitAsync(req, "mediaUpload");
  if (!rl.success) return createRateLimitResponse(rl);

  if (!verifyCsrfOrigin(req)) {
    logSecurityEvent({ event: "UPLOAD_CSRF_REJECTED", level: "WARN" });
    return NextResponse.json(
      { success: false, error: "Forbidden request origin." },
      { status: 403 }
    );
  }

  const adminSession = getAdminSession(req);
  const guestSession = adminSession ? null : getOrCreateGuestToken(req);
  if (!adminSession && (!guestSession || guestSession.isNew)) {
    return NextResponse.json(
      { success: false, error: "Active guest or admin session required to upload video." },
      { status: 401 }
    );
  }

  try {
    const formData = await req.formData();
    const file = formData.get("file") as File | null;

    if (!file) {
      return NextResponse.json(
        { success: false, error: "No video file provided." },
        { status: 400 }
      );
    }

    // Dynamic Admin-Configured Video Size Validation (clamped safely 5–100 MB, default 40 MB)
    const settings = await store.getPlatformSettings();
    const configuredBytes = Number(settings.maxVideoUploadBytes) || 40 * 1024 * 1024;
    const MAX_SIZE = Math.min(100 * 1024 * 1024, Math.max(5 * 1024 * 1024, configuredBytes));
    const maxMB = Math.round(MAX_SIZE / (1024 * 1024));
    if (file.size > MAX_SIZE) {
      return NextResponse.json(
        { success: false, error: `Video file too large. Maximum size allowed is ${maxMB} MB.` },
        { status: 400 }
      );
    }

    const safeName = sanitizeFileName(file.name || "couple_video.mp4");
    const validExtensions = [".mp4", ".webm", ".mov", ".m4v"];
    const lowerName = safeName.toLowerCase();
    const hasValidExt = validExtensions.some((ext) => lowerName.endsWith(ext));

    if (!hasValidExt) {
      return NextResponse.json(
        { success: false, error: "Unsupported video format. Allowed formats: MP4, WEBM, MOV, M4V." },
        { status: 400 }
      );
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);
    const magicCheck = validateVideoMagicBytes(buffer);

    if (!magicCheck.valid) {
      logSecurityEvent({
        event: "MALICIOUS_UPLOAD_BLOCKED",
        level: "WARN",
        details: { fileName: file.name, size: file.size, reason: magicCheck.error },
      });
      return NextResponse.json(
        { success: false, error: magicCheck.error || "File signature does not match valid video data." },
        { status: 400 }
      );
    }

    const timestamp = Date.now();
    const fileName = `vid_${timestamp}_${safeName}`;
    const saved = await saveUploadedMedia({
      folder: "videos",
      fileName,
      buffer,
      mimeType: magicCheck.detectedType || "video/mp4",
    });

    logSecurityEvent({
      event: "VIDEO_UPLOADED_SUCCESS",
      level: "INFO",
      details: { fileName, size: file.size, storage: saved.storage },
    });

    return NextResponse.json({
      success: true,
      url: saved.url,
      title: safeName.replace(/\.[^/.]+$/, ""),
      size: file.size,
      mimeType: magicCheck.detectedType || "video/mp4",
      originalName: safeName,
    });
  } catch (error: any) {
    console.error("Video upload error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to process video file." },
      { status: 500 }
    );
  }
}
