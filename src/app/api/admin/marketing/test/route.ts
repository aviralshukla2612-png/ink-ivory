import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requirePermission, getAdminActor } from "@/lib/security/rbac";
import { verifyCsrfOrigin } from "@/lib/auth";
import { checkRateLimitAsync } from "@/lib/security/rate-limit";
import { createRateLimitResponse } from "@/lib/security/rate-limit-response";
import { logAdminAudit } from "@/lib/security/audit";
import { dispatchCapiEvent, extractAttributionFromRequest } from "@/lib/marketing/capi";

const TestCapiSchema = z.object({
  eventName: z.enum(["Purchase", "InitiateCheckout", "ViewContent", "PageView"]).default("Purchase"),
  testEventCode: z.string().trim().max(50).optional(),
  testPhone: z.string().trim().max(20).optional(),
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
    const parsed = TestCapiSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: { code: "VALIDATION_FAILED", message: parsed.error.issues[0]?.message } },
        { status: 400 }
      );
    }

    const actor = auth.actor || getAdminActor(request)!;
    const eventId = `yam_test_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const attribution = extractAttributionFromRequest(request);

    const signal = await dispatchCapiEvent({
      eventName: parsed.data.eventName,
      eventId,
      actionSource: "website",
      eventSourceUrl: attribution.eventSourceUrl || "https://youaremine.online/checkout",
      guestToken: `gst_admin_test_${actor.userId}`,
      customerPhone: parsed.data.testPhone || "9876543210",
      customerName: "Test Buyer",
      attribution,
      value: 299,
      currency: "INR",
      contentIds: ["tpl-wedding-navy-01"],
      contentName: "Aarav & Riya — The Royal Navy Wedding (Test Signal)",
      contentType: "product",
      overrideTestEventCode: parsed.data.testEventCode || undefined,
      forceTestEvent: true,
    });

    await logAdminAudit({
      actor,
      action: "META_CAPI_TEST_SIGNAL",
      resourceType: "MARKETING",
      resourceId: signal.id,
      metadata: {
        eventName: signal.eventName,
        status: signal.status,
        httpStatus: signal.httpStatus,
        fbtraceId: signal.fbtraceId,
      },
      request,
    });

    const { retryPayload: _rp, ...safeSignal } = signal;
    return NextResponse.json({
      success: signal.status === "SENT",
      signal: safeSignal,
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: { code: "TEST_FAILED", message: error?.message || "Test CAPI dispatch failed." } },
      { status: 500 }
    );
  }
}
