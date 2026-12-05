import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requirePermission, getAdminActor } from "@/lib/security/rbac";
import { verifyCsrfOrigin } from "@/lib/auth";
import { checkRateLimitAsync } from "@/lib/security/rate-limit";
import { createRateLimitResponse } from "@/lib/security/rate-limit-response";
import { logAdminAudit } from "@/lib/security/audit";
import { retryCapiSignal } from "@/lib/marketing/capi";

const RetrySignalSchema = z.object({
  signalId: z.string().min(4).max(100),
});

export async function POST(request: NextRequest) {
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
    const parsed = RetrySignalSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: { code: "VALIDATION_FAILED", message: parsed.error.issues[0]?.message } },
        { status: 400 }
      );
    }

    const updated = await retryCapiSignal(parsed.data.signalId);
    if (!updated) {
      return NextResponse.json(
        { success: false, error: { code: "NOT_FOUND", message: "Signal record not found or missing retry payload." } },
        { status: 404 }
      );
    }

    const actor = auth.actor || getAdminActor(request)!;
    await logAdminAudit({
      actor,
      action: "META_CAPI_SIGNAL_RETRIED",
      resourceType: "MARKETING",
      resourceId: updated.id,
      metadata: {
        eventName: updated.eventName,
        status: updated.status,
        retryCount: updated.retryCount,
        fbtraceId: updated.fbtraceId,
      },
      request,
    });

    const { retryPayload: _rp, ...safeSignal } = updated;
    return NextResponse.json({
      success: updated.status === "SENT",
      signal: safeSignal,
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: { code: "RETRY_FAILED", message: error?.message || "Failed to retry signal." } },
      { status: 500 }
    );
  }
}
