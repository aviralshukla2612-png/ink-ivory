import { NextRequest, NextResponse } from "next/server";
import { store } from "@/lib/store";
import { requirePermissionFresh, getAdminActor } from "@/lib/security/rbac";
import { verifyCsrfOrigin } from "@/lib/auth";
import { checkRateLimitAsync } from "@/lib/security/rate-limit";
import { createRateLimitResponse } from "@/lib/security/rate-limit-response";
import { logAdminAudit } from "@/lib/security/audit";
import { RefundPaymentSchema } from "@/lib/security/validators";
import { PaymentDeduplicationService } from "@/lib/payments/provider-adapter";
import { createRazorpayRefund, hasConfiguredRazorpayKeys, RazorpayGatewayError } from "@/lib/razorpay";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const rl = await checkRateLimitAsync(request, "adminApi");
  if (!rl.success) return createRateLimitResponse(rl);

  const auth = await requirePermissionFresh(request, "REFUNDS_MANAGE");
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

  const { id } = await params;

  try {
    const body = await request.json();
    const parsed = RefundPaymentSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: { code: "VALIDATION_FAILED", message: parsed.error.issues[0]?.message } },
        { status: 400 }
      );
    }

    const actor = auth.actor || getAdminActor(request)!;
    const { payment, order, gatewayRefund } = await PaymentDeduplicationService.withOrderLock(
      `refund_${id}`,
      async () => {
        const existing = await store.getPaymentById(id);
        if (!existing) {
          throw new Error(`Payment "${id}" not found.`);
        }
        if (existing.status === "REFUNDED") {
          throw new Error(`Payment "${id}" is already refunded.`);
        }

        let gatewayResult: { id: string; status: string; amount: number } | null = null;
        const isLiveRazorpayPayment =
          /^pay_/i.test(existing.paymentId) &&
          !existing.paymentId.startsWith("pay_mock_") &&
          !existing.paymentId.startsWith("pay_local_");

        if (!parsed.data.localOnly && isLiveRazorpayPayment && hasConfiguredRazorpayKeys()) {
          gatewayResult = await createRazorpayRefund({
            paymentId: existing.paymentId,
            amountPaise: existing.amount,
            reason: parsed.data.reason,
            notes: {
              orderId: existing.orderId,
              refundedBy: actor.email || actor.userId,
            },
          });
        }

        const refunded = await store.refundPayment(
          id,
          parsed.data.reason,
          actor.userId,
          gatewayResult
            ? {
                gatewayRefundId: gatewayResult.id,
                gatewayRefundStatus: gatewayResult.status,
              }
            : {
                gatewayRefundStatus: parsed.data.localOnly ? "LOCAL_ONLY" : "NOT_APPLICABLE",
              }
        );

        return { ...refunded, gatewayRefund: gatewayResult };
      }
    );

    await logAdminAudit({
      actor,
      action: "PAYMENT_REFUNDED",
      resourceType: "PAYMENT",
      resourceId: payment.paymentId,
      metadata: {
        orderId: order.orderId,
        amount: payment.amount,
        reason: parsed.data.reason,
        localOnly: parsed.data.localOnly,
        gatewayRefundId: gatewayRefund?.id || null,
        gatewayRefundStatus: payment.gatewayRefundStatus || null,
      },
      request,
    });

    return NextResponse.json({
      success: true,
      message: gatewayRefund
        ? `Payment ${payment.paymentId} refunded via Razorpay (${gatewayRefund.id}) and updated locally.`
        : `Payment ${payment.paymentId} has been marked refunded.`,
      data: { payment, order, gatewayRefund },
    });
  } catch (error: any) {
    const status = error instanceof RazorpayGatewayError ? error.httpStatus : 400;
    return NextResponse.json(
      { success: false, error: { code: "REFUND_FAILED", message: error.message || "Failed to process refund." } },
      { status }
    );
  }
}
