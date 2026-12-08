import { NextRequest, NextResponse } from "next/server";
import { getAdminSession, getOrCreateGuestToken, verifyCsrfOrigin } from "@/lib/auth";
import { checkRateLimitAsync } from "@/lib/security/rate-limit";
import { createRateLimitResponse } from "@/lib/security/rate-limit-response";
import { validateImageMagicBytes, sanitizeFileName } from "@/lib/security/file-guard";
import { logSecurityEvent } from "@/lib/security/logger";
import { optimizeUploadedImage, saveUploadedMedia } from "@/lib/upload/persist-media";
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
      { success: false, error: "Active guest or admin session required to upload media." },
      { status: 401 }
    );
  }

  try {
    const formData = await req.formData();
    const file = formData.get("file") as File | null;

    if (!file) {
      return NextResponse.json(
        { success: false, error: "No image file provided" },
        { status: 400 }
      );
    }

    // 2. Dynamic Admin-Configured Size Validation (clamped safely 1–50 MB)
    const settings = await store.getPlatformSettings();
    const configuredBytes = Number(settings.maxImageUploadBytes) || 10 * 1024 * 1024;
    const MAX_SIZE = Math.min(50 * 1024 * 1024, Math.max(1024 * 1024, configuredBytes));
    const maxMB = Math.round(MAX_SIZE / (1024 * 1024));
    if (file.size > MAX_SIZE) {
      return NextResponse.json(
        { success: false, error: `Image file too large. Maximum size allowed is ${maxMB} MB.` },
        { status: 400 }
      );
    }

    // 3. Extension Validation
    const safeName = sanitizeFileName(file.name);
    const validExtensions = [".jpg", ".jpeg", ".png", ".webp"];
    const lowerName = safeName.toLowerCase();
    const hasValidExt = validExtensions.some((ext) => lowerName.endsWith(ext));

    if (!hasValidExt) {
      return NextResponse.json(
        { success: false, error: "Unsupported file extension. Allowed formats: JPG, JPEG, PNG, WEBP." },
        { status: 400 }
      );
    }

    // 4. Magic Byte (File Signature) Inspection
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);
    const magicCheck = validateImageMagicBytes(buffer);

    if (!magicCheck.valid) {
      logSecurityEvent({
        event: "MALICIOUS_UPLOAD_BLOCKED",
        level: "WARN",
        details: { fileName: file.name, size: file.size, reason: magicCheck.error },
      });
      return NextResponse.json(
        { success: false, error: magicCheck.error || "File signature does not match authentic image data." },
        { status: 400 }
      );
    }

    // 5. Optimize & Persist (public/uploads -> inline WebP or temp fallback on read-only hosts)
    const optimized = await optimizeUploadedImage(buffer, magicCheck.detectedType);
    const timestamp = Date.now();
    const baseName = optimized.extOverride
      ? safeName.replace(/\.[^/.]+$/, "") + optimized.extOverride
      : safeName;
    const fileName = `photo_${timestamp}_${baseName}`;

    const saved = await saveUploadedMedia({
      folder: "images",
      fileName,
      buffer: optimized.buffer,
      mimeType: optimized.mimeType,
    });

    logSecurityEvent({
      event: "IMAGE_UPLOADED_SUCCESS",
      level: "INFO",
      details: { fileName, size: optimized.buffer.length, storage: saved.storage },
    });

    return NextResponse.json({
      success: true,
      url: saved.url,
      fileName,
      size: optimized.buffer.length,
    });
  } catch (error: any) {
    console.error("Image upload error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to process image file" },
      { status: 500 }
    );
  }
}
