import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { checkRateLimitAsync } from "@/lib/security/rate-limit";
import { createRateLimitResponse } from "@/lib/security/rate-limit-response";
import { getAdminSession, getOrCreateGuestToken, verifyCsrfOrigin, verifyOwnership } from "@/lib/auth";
import { store } from "@/lib/store";
import { sanitizeFileName } from "@/lib/security/file-guard";
import { logSecurityEvent } from "@/lib/security/logger";

const ALLOWED_FORMATS_BY_TYPE: Record<"image" | "video", string> = {
  image: "jpg,jpeg,png,webp",
  video: "mp3,wav,aac,m4a,ogg,mp4,webm,mov,m4v",
};

export async function POST(request: NextRequest) {
  // 1. Distributed Rate Limiting & CSRF Origin Check
  const rl = await checkRateLimitAsync(request, "mediaUpload");
  if (!rl.success) return createRateLimitResponse(rl);

  if (!verifyCsrfOrigin(request)) {
    logSecurityEvent({ event: "CLOUDINARY_SIGN_CSRF_REJECTED", level: "WARN" });
    return NextResponse.json(
      { success: false, error: "Forbidden request origin." },
      { status: 403 }
    );
  }

  const CLOUDINARY_API_KEY = (process.env.CLOUDINARY_API_KEY || "").trim();
  const CLOUDINARY_API_SECRET = (process.env.CLOUDINARY_API_SECRET || "").trim();
  const CLOUDINARY_CLOUD_NAME = (process.env.CLOUDINARY_CLOUD_NAME || "").trim();

  if (!CLOUDINARY_API_KEY || !CLOUDINARY_API_SECRET || !CLOUDINARY_CLOUD_NAME) {
    return NextResponse.json(
      { success: false, error: "Cloudinary direct upload is not configured on this server." },
      { status: 503 }
    );
  }

  try {
    // 2. Require an active guest or admin session
    const adminSession = getAdminSession(request);
    const guestSession = adminSession ? null : getOrCreateGuestToken(request);
    if (!adminSession && (!guestSession || guestSession.isNew)) {
      return NextResponse.json(
        { success: false, error: "Active guest or admin session required to sign uploads." },
        { status: 401 }
      );
    }
    const guestToken = guestSession?.guestToken || adminSession?.userId || "admin";

    const body = await request.json().catch(() => ({}));
    const { draftId, fileName, resourceType = "image" } = body;

    // 3. Strictly disallow 'raw' and 'auto' to prevent arbitrary HTML/JS/executable hosting
    if (resourceType !== "image" && resourceType !== "video") {
      return NextResponse.json(
        { success: false, error: "Invalid Cloudinary resourceType. Only 'image' and 'video' are permitted." },
        { status: 400 }
      );
    }

    // 4. Draft Existence & Ownership Verification
    let safeDraftSegment = "guest";
    if (draftId) {
      if (typeof draftId !== "string" || draftId.length > 100) {
        return NextResponse.json({ success: false, error: "Invalid draftId." }, { status: 400 });
      }
      const draft = await store.getDraft(draftId);
      if (!draft) {
        return NextResponse.json({ success: false, error: "Draft not found." }, { status: 404 });
      }
      if (!adminSession && !verifyOwnership(draft, guestToken)) {
        return NextResponse.json(
          { success: false, error: "Unauthorized: You do not own this draft." },
          { status: 403 }
        );
      }
      safeDraftSegment = sanitizeFileName(draft.id);
    } else if (!adminSession) {
      // Scope non-draft guest uploads to an opaque hash of the verified guestToken
      const guestHash = crypto.createHash("sha256").update(guestToken).digest("hex").slice(0, 16);
      safeDraftSegment = `session_${guestHash}`;
    }

    // 5. Allowed Extensions Whitelist (matching resourceType)
    const allowedFormats = ALLOWED_FORMATS_BY_TYPE[resourceType as "image" | "video"];
    const allowedExtList = allowedFormats.split(",").map((f) => `.${f}`);
    const cleanName = sanitizeFileName(fileName || "asset");
    const hasValidExt = allowedExtList.some((ext) => cleanName.toLowerCase().endsWith(ext));

    if (fileName && !hasValidExt) {
      return NextResponse.json(
        { success: false, error: `Unsupported media format for ${resourceType}. Allowed: ${allowedFormats.toUpperCase()}.` },
        { status: 400 }
      );
    }

    // 6. Generate Cryptographically Bound Cloudinary Upload Parameters
    // Bind allowed_formats directly inside the signed payload so Cloudinary rejects spoofed file types!
    const timestamp = Math.round(Date.now() / 1000);
    const folder = `ink-ivory/drafts/${safeDraftSegment}`;
    const tags = `ink_ivory,${resourceType}`;

    // Cloudinary signature calculation: SHA1 of alphabetically sorted parameters + api_secret
    const serializedParams = `allowed_formats=${allowedFormats}&folder=${folder}&tags=${tags}&timestamp=${timestamp}${CLOUDINARY_API_SECRET}`;
    const signature = crypto.createHash("sha1").update(serializedParams).digest("hex");

    logSecurityEvent({
      event: "CLOUDINARY_SIGNATURE_GENERATED",
      level: "INFO",
      guestToken,
      details: { draftId: draftId || undefined, resourceType, folder, allowedFormats },
    });

    // 7. Return Signed Payload (Client must send allowed_formats alongside signature)
    return NextResponse.json({
      success: true,
      signature,
      timestamp,
      apiKey: CLOUDINARY_API_KEY,
      cloudName: CLOUDINARY_CLOUD_NAME,
      folder,
      tags,
      allowedFormats,
      uploadUrl: `https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/${resourceType}/upload`,
    });
  } catch (error: any) {
    console.error("Cloudinary sign error:", error);
    return NextResponse.json(
      { success: false, error: "Internal server error generating upload signature." },
      { status: 500 }
    );
  }
}
