import { NextRequest, NextResponse } from "next/server";
import { getPublicTemplates } from "@/lib/templates/public-templates";
import { checkRateLimitAsync } from "@/lib/security/rate-limit";
import { createRateLimitResponse } from "@/lib/security/rate-limit-response";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const rl = await checkRateLimitAsync(request, "publicApi");
  if (!rl.success) return createRateLimitResponse(rl);

  try {
    const templates = await getPublicTemplates();
    return NextResponse.json(
      {
        success: true,
        data: templates,
      },
      {
        headers: {
          "Cache-Control": "no-store, no-cache, must-revalidate",
        },
      }
    );
  } catch (err: any) {
    console.error("GET /api/templates error:", err);
    return NextResponse.json(
      { success: false, error: "Failed to fetch templates" },
      { status: 500 }
    );
  }
}
