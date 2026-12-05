import { NextRequest, NextResponse } from "next/server";
import { checkRateLimitAsync } from "@/lib/security/rate-limit";
import { createRateLimitResponse } from "@/lib/security/rate-limit-response";
import { getPublicMarketingConfig } from "@/lib/marketing/config";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const rl = await checkRateLimitAsync(request, "publicApi");
  if (!rl.success) return createRateLimitResponse(rl);

  const config = getPublicMarketingConfig();
  return NextResponse.json(
    {
      success: true,
      config,
    },
    {
      headers: {
        "Cache-Control": "no-store, max-age=0",
      },
    }
  );
}
