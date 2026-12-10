import { NextRequest, NextResponse } from "next/server";
import { store } from "@/lib/store";
import { getPaymentProvider, PaymentDeduplicationService } from "@/lib/payments/provider-adapter";
import { PublicationActivationService } from "@/lib/payments/publication-service";
import { checkRateLimitAsync } from "@/lib/security/rate-limit";
import { createRateLimitResponse } from "@/lib/security/rate-limit-response";
import { logSecurityEvent } from "@/lib/security/logger";
import { sendPurchaseCapiOnce } from "@/lib/marketing/capi";

export async function POST(request: NextRequest) {
  // 1. Distributed Rate Limiting Check
  const rl = await checkRateLimitAsync(request, "paymentWebhook");
  if (!rl.success) return createRateLimitResponse(rl);

  try {
    const rawBody = await request.text();
    const signature = request.headers.get("x-razorpay-signature");

    if (!signature) {
      logSecurityEvent({
        event: "WEBHOOK_MISSING_SIGNATURE",
        level: "WARN",
      });
      return NextResponse.json({ success: false, error: "Missing webhook signature" }, { status: 400 });
    }

    const provider = getPaymentProvider("razorpay");

    // 2. Parse & Cryptographically Validate Event
    let event;
    try {
      event = await provider.parseWebhookEvent(rawBody, signature);
    } catch (sigErr: any) {
      logSecurityEvent({
        event: "WEBHOOK_INVALID_SIGNATURE",
        level: "CRITICAL",
        details: { signatureProvided: "[REDACTED]" },
      });
      return NextResponse.json({ success: false, error: "Invalid webhook signature" }, { status: 400 });
    }

    // 3. Persistent Deduplication Check: Ignore already handled webhook events (survives restarts)
    if (PaymentDeduplicationService.isEventProcessed(event.eventId)) {
      logSecurityEvent({
        event: "WEBHOOK_DUPLICATE_EVENT_DROPPED",
        level: "INFO",
        details: { eventId: event.eventId, eventType: event.eventType },
      });
      return NextResponse.json({ status: "ok", duplicate: true, message: "Duplicate webhook event acknowledged." });
    }

    // 4. Concurrency Guard on Order / Payment
    const lockKey = event.orderId || event.paymentId;
    if (lockKey && event.isHandled) {
      await PaymentDeduplicationService.withOrderLock(lockKey, async () => {
        const order = event.orderId ? await store.getPaymentOrder(event.orderId) : null;

        if (event.status === "CAPTURED" && event.orderId) {
          if (order && order.status !== "PAID") {
            // 4.0 Verify captured amount and currency strictly match the authoritative order
            const expectedCurrency = (order.currency || "INR").toUpperCase();
            const capturedCurrency = (event.currency || expectedCurrency).toUpperCase();
            const capturedAmount = typeof event.amountPaise === "number" ? event.amountPaise : order.amount;

            if (capturedAmount < order.amount || capturedCurrency !== expectedCurrency) {
              logSecurityEvent({
                event: "WEBHOOK_AMOUNT_OR_CURRENCY_MISMATCH",
                level: "CRITICAL",
                details: {
                  eventId: event.eventId,
                  orderId: event.orderId,
                  expectedAmountPaise: order.amount,
                  capturedAmountPaise: capturedAmount,
                  expectedCurrency,
                  capturedCurrency,
                },
              });
              return;
            }

            // 4.1 Record Captured Payment
            await store.recordPayment({
              paymentId: event.paymentId || `pay_${Date.now()}`,
              orderId: event.orderId,
              amount: capturedAmount,
              currency: capturedCurrency,
              status: "CAPTURED",
              method: event.rawEntity?.payload?.payment?.entity?.method,
              rawResponse: event.rawEntity,
            });

            // 4.2 Shared Publication Activation Service
            try {
              const activation = await PublicationActivationService.activate({
                orderId: event.orderId,
                paymentId: event.paymentId,
                actor: "WEBHOOK",
              });

              // 4.3 Fallback Purchase CAPI Signal (only fires if /api/payments/verify didn't already send)
              const customer = await store.getCustomerDetails(order.guestToken);
              const isMobileOrder = order.notes?.platform === "mobile-expo";
              await sendPurchaseCapiOnce({
                orderId: event.orderId,
                draftId: order.draftId,
                guestToken: order.guestToken,
                actionSource: isMobileOrder ? "system_generated" : "website",
                eventSourceUrl: order.notes?.marketingAttribution?.eventSourceUrl,
                customerPhone: order.customerPhone || customer?.phone,
                customerName: order.customerName || customer?.name,
                customerEmail: customer?.email || undefined,
                attribution: order.notes?.marketingAttribution,
                value: Math.round(event.amountPaise || order.amount) / 100,
                currency: event.currency || order.currency || "INR",
                contentIds: [activation.publication.templateId].filter(Boolean),
                contentName:
                  order.notes?.templateTitle || activation.publication.snapshotData?.templateTitle,
                contentType: "product",
              });
            } catch (pubErr: any) {
              console.warn(`[Webhook] Publication activation notice for order ${event.orderId}:`, pubErr.message);
              // Safe recovery worker will pick this up automatically
            }
          }
        } else if (event.status === "FAILED" && event.orderId) {
          if (order && order.status !== "PAID") {
            await store.recordPayment({
              paymentId: event.paymentId || `pay_fail_${Date.now()}`,
              orderId: event.orderId,
              amount: event.amountPaise || order.amount,
              currency: event.currency || order.currency,
              status: "FAILED",
              rawResponse: event.rawEntity,
            });
          }
        } else if (event.status === "REFUNDED") {
          // Sync refunds initiated directly from Razorpay Dashboard (refund.processed / refund.created)
          const refundLookupId = event.paymentId || event.orderId;
          if (refundLookupId) {
            const existingPayment = await store.getPaymentById(refundLookupId);
            if (existingPayment && existingPayment.status !== "REFUNDED") {
              const refundEntity = event.rawEntity?.payload?.refund?.entity;
              const gatewayRefundId = typeof refundEntity?.id === "string" ? refundEntity.id : event.eventId;
              const gatewayReason =
                typeof refundEntity?.notes?.reason === "string" && refundEntity.notes.reason.trim()
                  ? refundEntity.notes.reason.trim()
                  : `Synced from Razorpay webhook (${event.eventType})`;

              await store.refundPayment(existingPayment.paymentId, gatewayReason, "RAZORPAY_WEBHOOK", {
                gatewayRefundId,
                gatewayRefundStatus: refundEntity?.status || event.eventType,
              });

              logSecurityEvent({
                event: "WEBHOOK_REFUND_SYNCED",
                level: "INFO",
                details: {
                  eventId: event.eventId,
                  paymentId: existingPayment.paymentId,
                  orderId: existingPayment.orderId,
                  gatewayRefundId,
                },
              });
            }
          }
        }
      });
    }

    // 5. Mark Event ID As Processed (Persisted in store)
    await PaymentDeduplicationService.markEventProcessed(event);

    // 6. Security Audit Log
    await store.logAudit({
      action: `WEBHOOK_${event.eventType.toUpperCase()}`,
      entityType: "WebhookEvent",
      entityId: event.eventId,
      metadata: { eventType: event.eventType, orderId: event.orderId, status: event.status },
    });

    return NextResponse.json({ status: "ok", eventId: event.eventId });
  } catch (error: any) {
    console.error("Webhook processing error:", error);
    return NextResponse.json({ success: false, error: "Internal server error" }, { status: 500 });
  }
}
