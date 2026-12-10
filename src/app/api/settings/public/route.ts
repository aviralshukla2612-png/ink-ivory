import { NextRequest, NextResponse } from "next/server";
import { store } from "@/lib/store";
import { checkRateLimitAsync } from "@/lib/security/rate-limit";
import { createRateLimitResponse } from "@/lib/security/rate-limit-response";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const rl = await checkRateLimitAsync(request, "publicApi");
  if (!rl.success) return createRateLimitResponse(rl);

  try {
    const s = await store.getPlatformSettings();
    return NextResponse.json(
      {
        success: true,
        data: {
          platformName: s.platformName || "You Are Mine",
          supportEmail: s.supportEmail || "concierge@youaremine.online",
          supportPhone: s.supportPhone || "+91 (0) 11 4982 9200",
          defaultCurrency: s.defaultCurrency || "INR",
          maintenanceMode: Boolean(s.maintenanceMode),
          allowNewRegistrations: s.allowNewRegistrations !== false,
          maxAudioUploadBytes: s.maxAudioUploadBytes || 25 * 1024 * 1024,
          maxImageUploadBytes: s.maxImageUploadBytes || 10 * 1024 * 1024,
          maxVideoUploadBytes: s.maxVideoUploadBytes || 40 * 1024 * 1024,
          updatedAt: s.updatedAt,
        },
      },
      {
        headers: {
          "Cache-Control": "no-store, max-age=0",
        },
      }
    );
  } catch {
    return NextResponse.json(
      {
        success: true,
        data: {
          platformName: "You Are Mine",
          supportEmail: "concierge@youaremine.online",
          supportPhone: "+91 (0) 11 4982 9200",
          defaultCurrency: "INR",
          maintenanceMode: false,
          allowNewRegistrations: true,
          maxAudioUploadBytes: 25 * 1024 * 1024,
          maxImageUploadBytes: 10 * 1024 * 1024,
          maxVideoUploadBytes: 40 * 1024 * 1024,
        },
      },
      { headers: { "Cache-Control": "no-store, max-age=0" } }
    );
  }
}
