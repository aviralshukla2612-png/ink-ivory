import { NextRequest, NextResponse } from "next/server";
import { getAdminSession, getOrCreateGuestToken, verifyCsrfOrigin } from "@/lib/auth";
import { checkRateLimitAsync } from "@/lib/security/rate-limit";
import { createRateLimitResponse } from "@/lib/security/rate-limit-response";
import { validateAudioMagicBytes, sanitizeFileName } from "@/lib/security/file-guard";
import { logSecurityEvent } from "@/lib/security/logger";
import { saveUploadedMedia } from "@/lib/upload/persist-media";
import { store } from "@/lib/store";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  // 1. Rate Limiting & Origin/Session Verification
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
      { success: false, error: "Active guest or admin session required to upload audio." },
      { status: 401 }
    );
  }

  try {
    const formData = await req.formData();
    const file = formData.get("file") as File | null;

    if (!file) {
      return NextResponse.json(
        { success: false, error: "No audio file provided" },
        { status: 400 }
      );
    }

    // 2. Dynamic Admin-Configured Size Validation (clamped safely 1–100 MB)
    const settings = await store.getPlatformSettings();
    const configuredBytes = Number(settings.maxAudioUploadBytes) || 25 * 1024 * 1024;
    const MAX_SIZE = Math.min(100 * 1024 * 1024, Math.max(1024 * 1024, configuredBytes));
    const maxMB = Math.round(MAX_SIZE / (1024 * 1024));
    if (file.size > MAX_SIZE) {
      return NextResponse.json(
        { success: false, error: `Audio file too large. Maximum size allowed is ${maxMB} MB.` },
        { status: 400 }
      );
    }

    // 3. Extension Validation
    const safeName = sanitizeFileName(file.name);
    const validExtensions = [".mp3", ".wav", ".aac", ".m4a", ".ogg"];
    const lowerName = safeName.toLowerCase();
    const hasValidExt = validExtensions.some((ext) => lowerName.endsWith(ext));

    if (!hasValidExt) {
      return NextResponse.json(
        { success: false, error: "Unsupported file extension. Allowed formats: MP3, WAV, AAC, M4A, OGG." },
        { status: 400 }
      );
    }

    // 4. Magic Byte (File Signature) Inspection
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);
    const magicCheck = validateAudioMagicBytes(buffer);

    if (!magicCheck.valid) {
      logSecurityEvent({
        event: "MALICIOUS_UPLOAD_BLOCKED",
        level: "WARN",
        details: { fileName: file.name, size: file.size, reason: magicCheck.error },
      });
      return NextResponse.json(
        { success: false, error: magicCheck.error || "File signature does not match authentic audio data." },
        { status: 400 }
      );
    }

    // 5. Persist (public/uploads -> temp fallback on read-only hosts)
    const timestamp = Date.now();
    const fileName = `song_${timestamp}_${safeName}`;
    const saved = await saveUploadedMedia({
      folder: "audio",
      fileName,
      buffer,
      mimeType: magicCheck.detectedType || "audio/mpeg",
    });

    const cleanTitle = safeName.replace(/\.[^/.]+$/, "");

    logSecurityEvent({
      event: "AUDIO_UPLOADED_SUCCESS",
      level: "INFO",
      details: { fileName, size: file.size, storage: saved.storage },
    });

    return NextResponse.json({
      success: true,
      url: saved.url,
      title: cleanTitle,
      size: file.size,
      originalName: safeName,
    });
  } catch (error: any) {
    console.error("Audio upload error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to process audio file" },
      { status: 500 }
    );
  }
}
