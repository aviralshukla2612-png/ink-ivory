import { NextRequest, NextResponse } from "next/server";
import { store } from "@/lib/store";
import { requirePermission, requirePermissionFresh, getAdminActor } from "@/lib/security/rbac";
import { verifyCsrfOrigin } from "@/lib/auth";
import { checkRateLimitAsync } from "@/lib/security/rate-limit";
import { createRateLimitResponse } from "@/lib/security/rate-limit-response";
import { logAdminAudit } from "@/lib/security/audit";
import { CreateCouponSchema } from "@/lib/security/validators";

export async function GET(request: NextRequest) {
  const rl = await checkRateLimitAsync(request, "adminApi");
  if (!rl.success) return createRateLimitResponse(rl);

  const auth = requirePermission(request, "COUPONS_MANAGE");
  if (!auth.authorized) {
    return NextResponse.json(
      { success: false, error: { code: "UNAUTHORIZED", message: auth.error } },
      { status: auth.status }
    );
  }

  const coupons = (await store.listCoupons()) || [];
  const allOrders = ((store as any).data?.orders || []) as Array<any>;
  const nowMs = Date.now();

  // Compute real discount totals and live usage from paid orders
  const discountPaiseByCode = new Map<string, number>();
  let totalDiscountGivenPaise = 0;
  for (const order of allOrders) {
    if (order?.status !== "PAID" && order?.status !== "COMPLETED") continue;
    const discPaise = Number(order?.notes?.discountPaise || 0);
    const code = typeof order?.notes?.couponCode === "string" ? order.notes.couponCode.trim().toUpperCase() : "";
    if (discPaise > 0) {
      totalDiscountGivenPaise += discPaise;
      if (code && code !== "NONE") {
        discountPaiseByCode.set(code, (discountPaiseByCode.get(code) || 0) + discPaise);
      }
    }
  }

  const enrichedCoupons = coupons.map((c) => {
    const isExpired = Boolean(c.expiresAt && nowMs > new Date(c.expiresAt).getTime());
    const limitReached = Boolean(c.usageLimit && (c.usageCount || 0) >= c.usageLimit);
    return {
      ...c,
      isExpired,
      limitReached,
      effectivelyActive: Boolean(c.isActive && !isExpired && !limitReached),
      totalDiscountGivenPaise: discountPaiseByCode.get(c.code.toUpperCase()) || 0,
    };
  });

  const activeCount = enrichedCoupons.filter((c) => c.effectivelyActive).length;
  const inactiveCount = enrichedCoupons.length - activeCount;
  const totalUses = enrichedCoupons.reduce((sum, c) => sum + (c.usageCount || 0), 0);
  const totalDiscountRupees = Math.round(totalDiscountGivenPaise / 100);

  return NextResponse.json({
    success: true,
    data: enrichedCoupons,
    stats: {
      totalCoupons: enrichedCoupons.length,
      activeCoupons: activeCount,
      inactiveCoupons: inactiveCount,
      totalUses: totalUses.toLocaleString("en-IN"),
      totalDiscountGiven: `₹${totalDiscountRupees.toLocaleString("en-IN")}`,
    },
    meta: {
      page: 1,
      limit: 10,
      total: enrichedCoupons.length,
      totalPages: Math.max(1, Math.ceil(enrichedCoupons.length / 10)),
    },
  });
}

export async function POST(request: NextRequest) {
  const rl = await checkRateLimitAsync(request, "adminApi");
  if (!rl.success) return createRateLimitResponse(rl);

  const auth = await requirePermissionFresh(request, "COUPONS_MANAGE");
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
    const parsed = CreateCouponSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: { code: "VALIDATION_FAILED", message: parsed.error.issues[0]?.message } },
        { status: 400 }
      );
    }

    const coupon = await store.createCoupon(parsed.data);
    const actor = auth.actor || getAdminActor(request)!;

    await logAdminAudit({
      actor,
      action: "COUPON_CREATE",
      resourceType: "COUPON",
      resourceId: coupon.id,
      metadata: { code: coupon.code, discountValue: coupon.discountValue, type: coupon.discountType },
    });

    return NextResponse.json({ success: true, data: coupon });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: { code: "CREATE_FAILED", message: err.message || "Failed to create coupon." } },
      { status: 500 }
    );
  }
}
