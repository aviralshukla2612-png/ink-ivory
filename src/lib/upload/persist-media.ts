import crypto from "crypto";
import { mkdir, writeFile } from "fs/promises";
import os from "os";
import path from "path";

export function getTempUploadRoot(): string {
  return path.join(os.tmpdir(), "ink-ivory-uploads");
}

function hasRealCloudinaryConfig(): {
  cloudName: string;
  apiKey: string;
  apiSecret: string;
} | null {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME || "";
  const apiKey = process.env.CLOUDINARY_API_KEY || "";
  const apiSecret = process.env.CLOUDINARY_API_SECRET || "";
  if (
    !cloudName ||
    !apiKey ||
    !apiSecret ||
    apiSecret.includes("mock") ||
    cloudName === "ink-and-ivory"
  ) {
    return null;
  }
  return { cloudName, apiKey, apiSecret };
}

async function uploadToCloudinary(
  buffer: Buffer,
  fileName: string,
  mimeType: string,
  resourceType: "image" | "video"
): Promise<string | null> {
  const cfg = hasRealCloudinaryConfig();
  if (!cfg) return null;

  const timestamp = Math.round(Date.now() / 1000);
  const folder = "ink-ivory/uploads";
  const serializedParams = `folder=${folder}&timestamp=${timestamp}${cfg.apiSecret}`;
  const signature = crypto.createHash("sha1").update(serializedParams).digest("hex");

  const form = new FormData();
  const blob = new Blob([new Uint8Array(buffer)], { type: mimeType });
  form.append("file", blob, fileName);
  form.append("api_key", cfg.apiKey);
  form.append("timestamp", String(timestamp));
  form.append("folder", folder);
  form.append("signature", signature);

  const res = await fetch(
    `https://api.cloudinary.com/v1_1/${cfg.cloudName}/${resourceType}/upload`,
    { method: "POST", body: form }
  );
  if (!res.ok) return null;
  const data = (await res.json().catch(() => null)) as { secure_url?: string } | null;
  return data?.secure_url || null;
}

export async function optimizeUploadedImage(
  buffer: Buffer,
  detectedType?: string
): Promise<{ buffer: Buffer; mimeType: string; extOverride?: string }> {
  const fallbackMime = detectedType || "image/jpeg";
  if (buffer.length <= 450 * 1024) {
    return { buffer, mimeType: fallbackMime };
  }

  try {
    const sharp = (await import("sharp")).default;
    const base = sharp(buffer, { failOn: "none", limitInputPixels: 25_000_000 })
      .rotate()
      .resize({ width: 1600, height: 1600, fit: "inside", withoutEnlargement: true });

    if (fallbackMime === "image/png") {
      const optimized = await base.webp({ quality: 84, alphaQuality: 90 }).toBuffer();
      return { buffer: optimized, mimeType: "image/webp", extOverride: ".webp" };
    }
    if (fallbackMime === "image/webp") {
      const optimized = await base.webp({ quality: 82 }).toBuffer();
      return { buffer: optimized, mimeType: "image/webp", extOverride: ".webp" };
    }
    const optimized = await base.jpeg({ quality: 82, mozjpeg: true }).toBuffer();
    return { buffer: optimized, mimeType: "image/jpeg", extOverride: ".jpg" };
  } catch {
    return { buffer, mimeType: fallbackMime };
  }
}

async function createCompactInlineImageUrl(buffer: Buffer, mimeType: string): Promise<string | null> {
  try {
    const sharp = (await import("sharp")).default;
    const compact = await sharp(buffer, { failOn: "none" })
      .rotate()
      .resize({ width: 1200, height: 1200, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 76, alphaQuality: 85 })
      .toBuffer();
    return `data:image/webp;base64,${compact.toString("base64")}`;
  } catch {
    if (buffer.length <= 450 * 1024) {
      return `data:${mimeType};base64,${buffer.toString("base64")}`;
    }
    return null;
  }
}

export async function saveUploadedMedia(params: {
  folder: "images" | "audio" | "videos";
  fileName: string;
  buffer: Buffer;
  mimeType: string;
}): Promise<{ url: string; storage: "cloudinary" | "public" | "tmp" | "inline" }> {
  const { folder, fileName, buffer, mimeType } = params;

  try {
    const cdnUrl = await uploadToCloudinary(
      buffer,
      fileName,
      mimeType,
      folder === "audio" || folder === "videos" ? "video" : "image"
    );
    if (cdnUrl) {
      return { url: cdnUrl, storage: "cloudinary" };
    }
  } catch {
    // Fall through to local/temp disk storage
  }

  const publicDir = path.join(process.cwd(), "public", "uploads", folder);
  try {
    await mkdir(publicDir, { recursive: true });
    await writeFile(path.join(publicDir, fileName), buffer);
    return { url: `/uploads/${folder}/${fileName}`, storage: "public" };
  } catch {
    // Read-only or non-persistent root (e.g. serverless containers)
  }

  if (folder === "images") {
    const inlineUrl = await createCompactInlineImageUrl(buffer, mimeType);
    if (inlineUrl) {
      return { url: inlineUrl, storage: "inline" };
    }
  }

  const tmpDir = path.join(getTempUploadRoot(), folder);
  await mkdir(tmpDir, { recursive: true });
  await writeFile(path.join(tmpDir, fileName), buffer);
  return { url: `/uploads/${folder}/${fileName}`, storage: "tmp" };
}
