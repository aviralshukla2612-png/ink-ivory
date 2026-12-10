import { NextRequest, NextResponse } from "next/server";
import { store } from "@/lib/store";
import {
  getAdminSession,
  getOrCreateGuestToken,
  OTP_VERIFIED_COOKIE_NAME,
  setGuestTokenCookie,
  verifyCsrfOrigin,
  verifyOtpVerificationToken,
  verifyOwnership,
} from "@/lib/auth";
import { calculateQuote } from "@/lib/pricing";
import { getPaymentProvider, PaymentProviderId } from "@/lib/payments/provider-adapter";
import { checkRateLimitAsync } from "@/lib/security/rate-limit";
import { createRateLimitResponse } from "@/lib/security/rate-limit-response";
import { CreatePaymentOrderSchema } from "@/lib/security/validators";
import { logSecurityEvent } from "@/lib/security/logger";
import { dispatchCapiEvent, extractAttributionFromRequest } from "@/lib/marketing/capi";

export async function POST(request: NextRequest) {
  // 1. Distributed Rate Limiting & CSRF Origin Check (fail closed in production)
  const rl = await checkRateLimitAsync(request, "createOrder");
  if (!rl.success) return createRateLimitResponse(rl);

  if (!verifyCsrfOrigin(request)) {
    return NextResponse.json({ success: false, error: "Forbidden request origin." }, { status: 403 });
  }

  try {
    // Enforce Platform Settings: Maintenance Mode pauses public publishing/checkout while keeping admin operational
    const settings = await store.getPlatformSettings();
    if (settings.maintenanceMode && !getAdminSession(request)) {
      return NextResponse.json(
        {
          success: false,
          error: "Publishing and checkout are temporarily paused for scheduled maintenance. Please try again shortly.",
        },
        { status: 503 }
      );
    }

    const { guestToken } = getOrCreateGuestToken(request);
    const body = await request.json();

    // 2. Input Validation
    const parsed = CreatePaymentOrderSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: parsed.error.issues[0]?.message || "Invalid order payload" },
        { status: 400 }
      );
    }

    const { draftId, couponCode, otpVerificationToken, provider: validatedProvider } = parsed.data;
    const providerId: PaymentProviderId = validatedProvider;

    // 2.1 Mandatory DLT OTP Verification Proof (blocks both unverified numbers and omitted phone bypasses)
    const suppliedDigits = String(parsed.data.customerPhone || "").replace(/\D/g, "").slice(-10);
    const existingCustomer = await store.getCustomerDetails(guestToken);
    const serverPhoneDigits = existingCustomer?.phone?.replace(/\D/g, "").slice(-10) || "";
    const serverHasVerifiedPhone = Boolean(existingCustomer?.phoneVerified && /^[6-9]\d{9}$/.test(serverPhoneDigits));

    if (suppliedDigits) {
      if (suppliedDigits.length !== 10 || !/^[6-9]\d{9}$/.test(suppliedDigits)) {
        return NextResponse.json(
          { success: false, error: "Invalid 10-digit Indian mobile number supplied." },
          { status: 400 }
        );
      }
      const cookieOtpToken = request.cookies.get(OTP_VERIFIED_COOKIE_NAME)?.value;
      const proofValid =
        Boolean(verifyOtpVerificationToken(otpVerificationToken, suppliedDigits, guestToken)) ||
        Boolean(verifyOtpVerificationToken(cookieOtpToken, suppliedDigits, guestToken));
      const serverPhoneMatches = Boolean(serverHasVerifiedPhone && serverPhoneDigits === suppliedDigits);

      if (!proofValid && !serverPhoneMatches) {
        logSecurityEvent({
          event: "UNVERIFIED_PHONE_ORDER_ATTEMPT",
          level: "WARN",
          guestToken,
          details: { draftId, phoneTail: suppliedDigits.slice(-4) },
        });
        return NextResponse.json(
          { success: false, error: "Mobile number verification via DLT SMS OTP is required before creating an order." },
          { status: 403 }
        );
      }
    } else if (!serverHasVerifiedPhone) {
      logSecurityEvent({
        event: "MISSING_VERIFIED_PHONE_ORDER_ATTEMPT",
        level: "WARN",
        guestToken,
        details: { draftId },
      });
      return NextResponse.json(
        { success: false, error: "Verified 10-digit mobile number is required before creating an order." },
        { status: 403 }
      );
    }

    // 3. Draft Retrieval & Ownership Check (IDOR Prevention)
    const draft = await store.getDraft(draftId);
    if (!draft) {
      return NextResponse.json({ success: false, error: "Draft not found" }, { status: 404 });
    }

    if (!verifyOwnership(draft, guestToken)) {
      logSecurityEvent({
        event: "UNAUTHORIZED_DRAFT_ORDER_CREATION_ATTEMPT",
        level: "CRITICAL",
        guestToken,
        details: { draftId, draftOwnerToken: draft.guestToken },
      });
      return NextResponse.json(
        { success: false, error: "Unauthorized access: You do not own this draft" },
        { status: 403 }
      );
    }

    if (draft.status === "PUBLISHED") {
      return NextResponse.json(
        { success: false, error: "This draft has already been published." },
        { status: 400 }
      );
    }

    // 4. Server-Side Price Calculation (Tamper-Proof)
    // NEVER trust a client-supplied amount. Authoritative amount is calculated here.
    const quote = await calculateQuote(draft.templateId, couponCode);
    const authoritativePaise = quote.finalAmountPaise;

    // Enforce minimum gateway payable floor (prevents ₹0 free-order bypass via misconfigured 100% coupons)
    if (!Number.isFinite(authoritativePaise) || authoritativePaise < 100) {
      logSecurityEvent({
        event: "PAYMENT_ZERO_AMOUNT_BLOCKED",
        level: "WARN",
        guestToken,
        details: {
          draftId: draft.id,
          templateId: draft.templateId,
          couponCode: quote.couponCode || "NONE",
          authoritativePaise,
        },
      });
      return NextResponse.json(
        {
          success: false,
          error: "Order total is below the minimum payable gateway amount (₹1). Please adjust your coupon or contact support.",
        },
        { status: 400 }
      );
    }

    // Detect and log if client attempted price tampering
    if (parsed.data.amount !== undefined) {
      const clientSentPaise = Math.round(parsed.data.amount * 100);
      if (clientSentPaise !== authoritativePaise && parsed.data.amount !== authoritativePaise) {
        logSecurityEvent({
          event: "PAYMENT_PRICE_MANIPULATION_ATTEMPT_OVERRIDDEN",
          level: "WARN",
          guestToken,
          details: {
            draftId: draft.id,
            clientSentAmount: parsed.data.amount,
            authoritativePaise,
          },
        });
      }
    }

    // 5. Create Order via Payment Provider Abstraction
    const provider = getPaymentProvider(providerId);
    const createdOrder = await provider.createOrder({
      draftId: draft.id,
      templateId: draft.templateId,
      amountPaise: authoritativePaise,
      currency: quote.currency,
      receipt: `rcpt_${draft.id}_${Date.now()}`,
      customerPhone: parsed.data.customerPhone,
      customerName: parsed.data.customerName || draft.fields?.names,
      notes: {
        draftId: draft.id,
        templateId: draft.templateId,
        couponCode: quote.couponCode || "NONE",
        discountPaise: quote.discountPaise,
        baseAmountPaise: quote.baseAmountPaise,
        finalAmountPaise: authoritativePaise,
        provider: provider.id,
      },
    });

    // 6. Snapshot marketing attribution + record Order in Store
    const platformSource = request.headers.get("x-platform") === "mobile-expo" ? "mobile-expo" : "website";
    const marketingAttribution = extractAttributionFromRequest(request, parsed.data.marketingAttribution);

    await store.createPaymentOrder({
      orderId: createdOrder.providerOrderId,
      draftId: draft.id,
      guestToken,
      amount: authoritativePaise,
      currency: quote.currency,
      customerPhone: parsed.data.customerPhone,
      customerName: parsed.data.customerName || draft.fields?.names,
      notes: {
        customerPhone: parsed.data.customerPhone,
        customerName: parsed.data.customerName || draft.fields?.names,
        couponCode: quote.couponCode,
        discountPaise: quote.discountPaise,
        baseAmountPaise: quote.baseAmountPaise,
        finalAmountPaise: authoritativePaise,
        provider: provider.id,
        templateTitle: quote.templateTitle,
        platform: platformSource,
        marketingAttribution,
        createdAt: new Date().toISOString(),
      },
    });

    if (platformSource === "website") {
      try {
        await dispatchCapiEvent({
          eventName: "InitiateCheckout",
          eventId:
            parsed.data.marketingAttribution?.checkoutEventId ||
            `yam_ic_${createdOrder.providerOrderId}`,
          actionSource: "website",
          eventSourceUrl: marketingAttribution.eventSourceUrl,
          orderId: createdOrder.providerOrderId,
          draftId: draft.id,
          guestToken,
          customerPhone: parsed.data.customerPhone,
          customerName: parsed.data.customerName || draft.fields?.names,
          attribution: marketingAttribution,
          value: Math.round(authoritativePaise) / 100,
          currency: quote.currency,
          contentIds: [draft.templateId],
          contentName: quote.templateTitle,
          contentType: "product",
        });
      } catch (capiErr) {
        console.warn("[Marketing CAPI] InitiateCheckout notice:", capiErr);
      }
    }

    // 7. Update Draft Status to PAYMENT_PENDING
    await store.saveDraft({
      id: draft.id,
      guestToken: draft.guestToken,
      templateId: draft.templateId,
      fields: draft.fields,
      design: draft.design,
      status: "PAYMENT_PENDING",
    });

    logSecurityEvent({
      event: "PAYMENT_ORDER_CREATED",
      level: "INFO",
      guestToken,
      details: {
        orderId: createdOrder.providerOrderId,
        amountPaise: authoritativePaise,
        draftId: draft.id,
        provider: provider.id,
      },
    });

    const response = NextResponse.json({
      success: true,
      orderId: createdOrder.providerOrderId,
      amount: createdOrder.amount,
      currency: createdOrder.currency,
      keyId: createdOrder.providerData?.keyId || process.env.RAZORPAY_KEY_ID || "",
      draftId: draft.id,
      isLiveRazorpayOrder: createdOrder.isLiveOrder,
      provider: provider.id,
      quote,
    });
    setGuestTokenCookie(response, guestToken);
    return response;
  } catch (error: any) {
    console.error("Create order error:", error);
    const status = typeof error?.httpStatus === "number" ? error.httpStatus : 500;
    return NextResponse.json({ success: false, error: error.message || "Internal server error" }, { status });
  }
}
