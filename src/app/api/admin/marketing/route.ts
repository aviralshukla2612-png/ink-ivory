import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { store } from "@/lib/store";
import { requirePermission, getAdminActor } from "@/lib/security/rbac";
import { verifyCsrfOrigin } from "@/lib/auth";
import { checkRateLimitAsync } from "@/lib/security/rate-limit";
import { createRateLimitResponse } from "@/lib/security/rate-limit-response";
import { logAdminAudit } from "@/lib/security/audit";
import { UpdateMarketingConfigSchema } from "@/lib/security/validators";
import { getServerMarketingConfig } from "@/lib/marketing/config";

function buildSanitizedConfigResponse() {
  const cfg = getServerMarketingConfig();
  const storedSecret = store.getMarketingCapiSecretSync();
  const envSecret = (process.env.META_CAPI_ACCESS_TOKEN || "").trim();

  return {
    metaPixelId: cfg.pixelId,
    metaPixelEnabled: cfg.pixelEnabled,
    metaCapiEnabled: cfg.capiEnabled,
    metaCapiIncludeMobileOrders: cfg.capiIncludeMobileOrders,
    metaTestEventCode: cfg.testEventCode,
    metaDomainVerification: cfg.metaDomainVerification,
    googleSiteVerification: cfg.googleSiteVerification,
    ga4MeasurementId: cfg.ga4MeasurementId,
    metaCatalogEnabled: cfg.catalogEnabled,
    hasCapiAccessToken: Boolean(cfg.capiAccessToken),
    capiTokenSource: storedSecret ? "admin_store" : envSecret ? "env" : "none",
    capiTokenLast4: cfg.capiAccessToken ? cfg.capiAccessToken.slice(-4) : "",
    catalogFeedPath: "/api/catalog/meta.xml",
    sitemapPath: "/sitemap.xml",
    robotsPath: "/robots.txt",
  };
}

function buildSignalStats(signals: Awaited<ReturnType<typeof store.listCapiSignals>>) {
  const total = signals.length;
  const sent = signals.filter((s) => s.status === "SENT").length;
  const failed = signals.filter((s) => s.status === "FAILED").length;
  const skipped = signals.filter((s) => s.status === "SKIPPED_UNCONFIGURED").length;
  const attempted = sent + failed;
  const successRate = attempted > 0 ? Math.round((sent / attempted) * 100) : 100;
  const avgLatencyMs =
    sent > 0
      ? Math.round(
          signals.filter((s) => s.status === "SENT").reduce((acc, s) => acc + (s.latencyMs || 0), 0) /
            sent
        )
      : 0;
  const lastSignal = signals[0] || null;

  return {
    total,
    sent,
    failed,
    skipped,
    successRate,
    avgLatencyMs,
    lastSignalAt: lastSignal?.createdAt || null,
    lastSignalStatus: lastSignal?.status || null,
  };
}

export async function GET(request: NextRequest) {
  const rl = await checkRateLimitAsync(request, "adminApi");
  if (!rl.success) return createRateLimitResponse(rl);

  const auth = requirePermission(request, "SETTINGS_MANAGE");
  if (!auth.authorized) {
    return NextResponse.json(
      { success: false, error: { code: "UNAUTHORIZED", message: auth.error } },
      { status: auth.status }
    );
  }

  const signals = await store.listCapiSignals(200);
  const safeSignals = signals.map(({ retryPayload: _rp, ...rest }) => rest);

  return NextResponse.json({
    success: true,
    data: {
      config: buildSanitizedConfigResponse(),
      stats: buildSignalStats(signals),
      signals: safeSignals,
    },
  });
}

export async function PUT(request: NextRequest) {
  const rl = await checkRateLimitAsync(request, "adminApi");
  if (!rl.success) return createRateLimitResponse(rl);

  const auth = requirePermission(request, "SETTINGS_MANAGE");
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
    const body = await request.json().catch(() => ({}));
    const parsed = UpdateMarketingConfigSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: { code: "VALIDATION_FAILED", message: parsed.error.issues[0]?.message } },
        { status: 400 }
      );
    }

    const {
      metaCapiAccessToken,
      clearMetaCapiAccessToken,
      ...publicUpdates
    } = parsed.data;

    await store.updateMarketingConfig({
      updates: publicUpdates,
      metaCapiAccessToken,
      clearMetaCapiAccessToken,
    });

    try {
      revalidatePath("/", "layout");
    } catch {
      // safe in unit contexts without incremental cache
    }

    const actor = auth.actor || getAdminActor(request)!;
    await logAdminAudit({
      actor,
      action: "MARKETING_CONFIG_UPDATED",
      resourceType: "SETTINGS",
      resourceId: "marketing_meta_seo",
      metadata: {
        ...publicUpdates,
        updatedToken: Boolean(metaCapiAccessToken?.trim()),
        clearedToken: Boolean(clearMetaCapiAccessToken),
      },
      request,
    });

    const signals = await store.listCapiSignals(200);
    const safeSignals = signals.map(({ retryPayload: _rp, ...rest }) => rest);

    return NextResponse.json({
      success: true,
      message: "Meta Pixel, CAPI & SEO configuration saved successfully.",
      data: {
        config: buildSanitizedConfigResponse(),
        stats: buildSignalStats(signals),
        signals: safeSignals,
      },
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: { code: "UPDATE_FAILED", message: error?.message || "Failed to save marketing config." } },
      { status: 400 }
    );
  }
}
