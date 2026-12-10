import { NextRequest, NextResponse } from "next/server";
import { store } from "@/lib/store";
import { requirePermission, getAdminActor } from "@/lib/security/rbac";
import { verifyCsrfOrigin } from "@/lib/auth";
import { checkRateLimitAsync } from "@/lib/security/rate-limit";
import { createRateLimitResponse } from "@/lib/security/rate-limit-response";
import { logAdminAudit } from "@/lib/security/audit";
import { CreateMediaAssetSchema } from "@/lib/security/validators";

export async function GET(request: NextRequest) {
  const rl = await checkRateLimitAsync(request, "adminApi");
  if (!rl.success) return createRateLimitResponse(rl);

  const auth = requirePermission(request, "MEDIA_MANAGE");
  if (!auth.authorized) {
    return NextResponse.json(
      { success: false, error: { code: "UNAUTHORIZED", message: auth.error } },
      { status: auth.status }
    );
  }

  if (!verifyCsrfOrigin(request)) {
    return NextResponse.json(
      { success: false, error: { code: "CSRF_ERROR", message: "Cross-origin request rejected." } },
      { status: 403 }
    );
  }

  const { searchParams } = new URL(request.url);
  const page = parseInt(searchParams.get("page") || "1", 10);
  const limit = parseInt(searchParams.get("limit") || "20", 10);
  const search = searchParams.get("search") || undefined;
  const type = searchParams.get("type") || undefined;

  const result = await store.listMedia({ page, limit, search, type });

  return NextResponse.json({
    success: true,
    data: result.items,
    meta: {
      page: result.page,
      limit: result.limit,
      total: result.total,
      totalPages: result.totalPages,
    },
  });
}

export async function POST(request: NextRequest) {
  const rl = await checkRateLimitAsync(request, "adminApi");
  if (!rl.success) return createRateLimitResponse(rl);

  const auth = requirePermission(request, "MEDIA_MANAGE");
  if (!auth.authorized) {
    return NextResponse.json(
      { success: false, error: { code: "UNAUTHORIZED", message: auth.error } },
      { status: auth.status }
    );
  }

  if (!verifyCsrfOrigin(request)) {
    return NextResponse.json(
      { success: false, error: { code: "CSRF_ERROR", message: "Cross-origin request rejected." } },
      { status: 403 }
    );
  }

  try {
    const body = await request.json();
    const parsed = CreateMediaAssetSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "VALIDATION_FAILED",
            message: parsed.error.issues[0]?.message || "Invalid media asset payload.",
          },
        },
        { status: 400 }
      );
    }

    const assetId = `med_${Date.now()}`;
    const actor = auth.actor || getAdminActor(request)!;

    await logAdminAudit({
      actor,
      action: "MEDIA_ASSET_REGISTERED",
      resourceType: "MEDIA",
      resourceId: assetId,
      metadata: {
        name: parsed.data.name,
        type: parsed.data.type,
        url: parsed.data.url,
      },
      request,
    });

    return NextResponse.json({
      success: true,
      data: {
        id: assetId,
        name: parsed.data.name,
        url: parsed.data.url,
        type: parsed.data.type,
        createdAt: new Date().toISOString(),
      },
    });
  } catch {
    return NextResponse.json(
      { success: false, error: { code: "ERROR", message: "Failed to add media asset." } },
      { status: 500 }
    );
  }
}
