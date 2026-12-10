import { NextRequest, NextResponse } from "next/server";
import { store } from "@/lib/store";
import { getOrCreateGuestToken, verifyCsrfOrigin, verifyOwnership } from "@/lib/auth";
import { getPaymentProvider, PaymentProviderId, PaymentDeduplicationService } from "@/lib/payments/provider-adapter";
import { PublicationActivationService } from "@/lib/payments/publication-service";
import { checkRateLimitAsync } from "@/lib/security/rate-limit";
import { createRateLimitResponse } from "@/lib/security/rate-limit-response";
import { VerifyPaymentSchema } from "@/lib/security/validators";
import { logSecurityEvent } from "@/lib/security/logger";
import { extractAttributionFromRequest, sendPurchaseCapiOnce } from "@/lib/marketing/capi";

export async function POST(request: NextRequest) {
  // 1. Distributed Rate Limiting & CSRF Origin Check
  const rl = await checkRateLimitAsync(request, "verifyPayment");
  if (!rl.success) return createRateLimitResponse(rl);

  if (!verifyCsrfOrigin(request)) {
    return NextResponse.json({ success: false, error: "Forbidden request origin." }, { status: 403 });
  }

  try {
    const { guestToken } = getOrCreateGuestToken(request);
    const body = await request.json();

    const normalizedBody = {
      orderId: body.orderId || body.razorpay_order_id,
      paymentId: body.paymentId || body.razorpay_payment_id || body.razorpayPaymentId,
      provider: body.provider,
      signature: body.signature || body.razorpay_signature || body.razorpaySignature,
      draftId: body.draftId,
      requestedSlug: body.requestedSlug,
      customerPhone: body.customerPhone,
      customerName: body.customerName,
      marketingAttribution: body.marketingAttribution,
    };

    // 2. Schema Validation
    const parsed = VerifyPaymentSchema.safeParse(normalizedBody);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: parsed.error.issues[0]?.message || "Invalid payment payload" },
        { status: 400 }
      );
    }

    const { orderId, paymentId, signature, draftId, requestedSlug, provider: validatedProvider } = parsed.data;
    const providerId: PaymentProviderId = validatedProvider;

    // 3. Concurrency Lock: Prevent simultaneous verification & webhook race condition
    return await PaymentDeduplicationService.withOrderLock(orderId, async () => {
      // 4. Fetch Order & Prevent Replay / Cross-Provider Tampering
      const order = await store.getPaymentOrder(orderId);
      if (!order) {
        return NextResponse.json({ success: false, error: "Payment order not found" }, { status: 404 });
      }

      if (order.status === "REFUNDED" || order.status === "CANCELLED") {
        logSecurityEvent({
          event: "PAYMENT_VERIFY_TERMINAL_ORDER_REJECTED",
          level: "WARN",
          guestToken,
          details: { orderId, orderStatus: order.status },
        });
        return NextResponse.json(
          { success: false, error: `Cannot verify payment for order with status ${order.status}.` },
          { status: 409 }
        );
      }

      const orderProvider =
        typeof order.notes?.provider === "string" ? order.notes.provider.trim().toLowerCase() : "";
      if (orderProvider && orderProvider !== providerId) {
        logSecurityEvent({
          event: "PAYMENT_PROVIDER_MISMATCH_ATTEMPT",
          level: "CRITICAL",
          guestToken,
          details: { orderId, expectedProvider: orderProvider, suppliedProvider: providerId },
        });
        return NextResponse.json(
          { success: false, error: "Security violation: Payment provider does not match order." },
          { status: 403 }
        );
      }

      if (order.draftId !== draftId) {
        logSecurityEvent({
          event: "PAYMENT_DRAFT_MISMATCH_ATTEMPT",
          level: "CRITICAL",
          guestToken,
          details: { orderDraftId: order.draftId, suppliedDraftId: draftId },
        });
        return NextResponse.json(
          { success: false, error: "Security violation: Order does not match draft." },
          { status: 403 }
        );
      }

      // 5. Ownership Verification
      const draft = await store.getDraft(draftId);
      if (!draft) {
        return NextResponse.json({ success: false, error: "Draft not found" }, { status: 404 });
      }

      if (!verifyOwnership(draft, guestToken)) {
        logSecurityEvent({
          event: "UNAUTHORIZED_PAYMENT_VERIFICATION_ATTEMPT",
          level: "CRITICAL",
          guestToken,
          details: { draftId: draft.id, orderId },
        });
        return NextResponse.json(
          { success: false, error: "Unauthorized: You do not own this draft." },
          { status: 403 }
        );
      }

      // 6. Cryptographic Provider Verification
      const provider = getPaymentProvider(providerId);
      const verification = await provider.verifyPayment({
        orderId,
        paymentId,
        signature,
        expectedAmountPaise: order.amount,
        expectedCurrency: order.currency,
        rawPayload: body,
      });

      if (!verification.success || !verification.signatureValid) {
        logSecurityEvent({
          event: "PAYMENT_SIGNATURE_VERIFICATION_FAILED",
          level: "CRITICAL",
          guestToken,
          details: { orderId, paymentId, provider: provider.id },
        });
        return NextResponse.json(
          { success: false, error: verification.error || "Invalid payment signature. Verification rejected." },
          { status: 400 }
        );
      }

      // 7. Record Payment as CAPTURED
      await store.recordPayment({
        paymentId,
        orderId,
        amount: order.amount,
        currency: order.currency,
        status: "CAPTURED",
        signature,
      });

      // 8. Shared Publication Activation Service (canonical server base URL — never trust raw Host header)
      const configuredBaseUrl = (
        process.env.NEXT_PUBLIC_APP_URL ||
        process.env.APP_URL ||
        (process.env.NODE_ENV === "production" ? "https://youaremine.online" : "http://localhost:3000")
      )
        .trim()
        .replace(/\/+$/, "");
      const baseUrl = configuredBaseUrl;

      const activation = await PublicationActivationService.activate({
        orderId,
        paymentId,
        requestedSlug,
        actor: "CLIENT_VERIFY",
        baseUrl,
      });

      // 9. Authoritative Server-Side Meta CAPI Purchase Signal (deduped across browser & webhook)
      try {
        const isMobileOrder =
          order.notes?.platform === "mobile-expo" ||
          request.headers.get("x-platform") === "mobile-expo";
        const customer = await store.getCustomerDetails(order.guestToken);
        const attribution = extractAttributionFromRequest(request, {
          ...(order.notes?.marketingAttribution || {}),
          ...(parsed.data.marketingAttribution || {}),
        });

        await sendPurchaseCapiOnce({
          orderId,
          draftId: draft.id,
          guestToken: order.guestToken,
          actionSource: isMobileOrder ? "system_generated" : "website",
          eventSourceUrl: attribution.eventSourceUrl,
          customerPhone: parsed.data.customerPhone || order.customerPhone || customer?.phone,
          customerName: parsed.data.customerName || order.customerName || customer?.name,
          customerEmail: customer?.email || undefined,
          attribution,
          value: Math.round(order.amount) / 100,
          currency: order.currency || "INR",
          contentIds: [draft.templateId],
          contentName: order.notes?.templateTitle || activation.publication.snapshotData?.templateTitle,
          contentType: "product",
        });
      } catch (capiErr) {
        console.warn("[Marketing CAPI] Purchase dispatch notice:", capiErr);
      }

      return NextResponse.json({
        success: true,
        message: activation.isIdempotent
          ? "Payment already verified. Returning existing publication."
          : "Payment verified and invitation published!",
        slug: activation.slug,
        invitationUrl: activation.invitationUrl,
        publicationId: activation.publication.id,
        draftId: draft.id,
        isIdempotent: activation.isIdempotent,
      });
    });
  } catch (error: any) {
    console.error("Verify payment error:", error);
    return NextResponse.json({ success: false, error: error.message || "Internal server error" }, { status: 500 });
  }
}
