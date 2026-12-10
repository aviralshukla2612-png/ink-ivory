import { NextRequest, NextResponse } from "next/server";
import { writeFile, mkdir, unlink } from "fs/promises";
import path from "path";
import crypto from "crypto";
import { store } from "@/lib/store";
import { getOrCreateGuestToken, setGuestTokenCookie, verifyCsrfOrigin } from "@/lib/auth";
import { checkRateLimitAsync } from "@/lib/security/rate-limit";
import { createRateLimitResponse } from "@/lib/security/rate-limit-response";
import { validateImageMagicBytes, sanitizeFileName } from "@/lib/security/file-guard";
import { logSecurityEvent } from "@/lib/security/logger";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  // 1. Distributed Rate Limiting & CSRF Check
  const rl = await checkRateLimitAsync(req, "mediaUpload");
  if (!rl.success) return createRateLimitResponse(rl);

  if (!verifyCsrfOrigin(req)) {
    return NextResponse.json({ success: false, error: "Forbidden request origin." }, { status: 403 });
  }

  try {
    // Enforce authenticated guest/customer session ownership (IDOR prevention)
    const { guestToken, isNew } = getOrCreateGuestToken(req);
    if (isNew) {
      return NextResponse.json(
        { success: false, error: "Authentication session required before uploading profile image." },
        { status: 401 }
      );
    }

    const formData = await req.formData();
    const file = formData.get("file") as File | null;
    const customerId = guestToken;

    if (!file) {
      return NextResponse.json(
        { success: false, error: "No profile image file provided" },
        { status: 400 }
      );
    }

    // 2. Size Validation (max 5 MB for profile avatar)
    const MAX_SIZE = 5 * 1024 * 1024;
    if (file.size > MAX_SIZE) {
      return NextResponse.json(
        { success: false, error: "Profile image too large. Maximum size allowed is 5 MB." },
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
        {
          success: false,
          error: "Unsupported file extension. Allowed profile formats: JPG, JPEG, PNG, WEBP.",
        },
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
        guestToken,
        details: { fileName: file.name, size: file.size, reason: magicCheck.error },
      });
      return NextResponse.json(
        {
          success: false,
          error: magicCheck.error || "File signature does not match authentic image data.",
        },
        { status: 400 }
      );
    }

    // 5. Safe Storage Write
    const uploadDir = path.join(process.cwd(), "public", "uploads", "profiles");
    await mkdir(uploadDir, { recursive: true });

    const timestamp = Date.now();
    const cleanExt = path.extname(safeName) || ".webp";
    const fileName = `avatar_${timestamp}_${crypto.randomBytes(6).toString("hex")}${cleanExt}`;
    const filePath = path.join(uploadDir, fileName);

    await writeFile(filePath, buffer);

    const publicUrl = `/uploads/profiles/${fileName}`;
    const updatedAt = new Date().toISOString();

    // 6. Persist strictly to authenticated owner's customer record
    await store.updateCustomer(customerId, {
      profileImageUrl: publicUrl,
      profileImageUpdatedAt: updatedAt,
    });

    logSecurityEvent({
      event: "IMAGE_UPLOADED_SUCCESS",
      level: "INFO",
      guestToken,
      details: { customerId, fileName, size: file.size },
    });

    const response = NextResponse.json({
      success: true,
      profileImageUrl: publicUrl,
      profileImageUpdatedAt: updatedAt,
      fileName,
    });
    setGuestTokenCookie(response, guestToken);
    return response;
  } catch (error: any) {
    console.error("Profile image upload error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to process profile image upload" },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  const rl = await checkRateLimitAsync(req, "userApi");
  if (!rl.success) return createRateLimitResponse(rl);

  if (!verifyCsrfOrigin(req)) {
    return NextResponse.json({ success: false, error: "Forbidden request origin." }, { status: 403 });
  }

  try {
    const { guestToken, isNew } = getOrCreateGuestToken(req);
    if (isNew) {
      return NextResponse.json(
        { success: false, error: "Authentication session required." },
        { status: 401 }
      );
    }

    const existingProfile = await store.getCustomerDetails(guestToken).catch(() => null);
    const oldAvatarUrl = existingProfile?.profileImageUrl || "";
    if (oldAvatarUrl.startsWith("/uploads/profiles/")) {
      const safeBase = path.basename(oldAvatarUrl);
      const profilesDir = path.resolve(process.cwd(), "public", "uploads", "profiles");
      const candidatePath = path.resolve(profilesDir, safeBase);
      if (candidatePath.startsWith(profilesDir + path.sep)) {
        await unlink(candidatePath).catch(() => {});
      }
    }

    const updatedAt = new Date().toISOString();
    await store.updateCustomer(guestToken, {
      profileImageUrl: "",
      profileImageUpdatedAt: updatedAt,
    });

    const response = NextResponse.json({
      success: true,
      message: "Profile image removed successfully.",
      profileImageUrl: null,
      profileImageUpdatedAt: updatedAt,
    });
    setGuestTokenCookie(response, guestToken);
    return response;
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err.message || "Failed to remove profile image." },
      { status: 500 }
    );
  }
}
