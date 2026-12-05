import { NextRequest, NextResponse } from "next/server";
import { getOrCreateGuestToken, setGuestTokenCookie, verifyCsrfOrigin } from "@/lib/auth";
import { checkRateLimitAsync } from "@/lib/security/rate-limit";
import { createRateLimitResponse } from "@/lib/security/rate-limit-response";
import { ClientMarketingEventSchema } from "@/lib/security/validators";
import { dispatchCapiEvent, extractAttributionFromRequest } from "@/lib/marketing/capi";
import { store } from "@/lib/store";

export async function POST(request: NextRequest) {
  const rl = await checkRateLimitAsync(request, "marketingEvent");
  if (!rl.success) return createRateLimitResponse(rl);

  if (!verifyCsrfOrigin(request)) {
    return NextResponse.json(
      { success: false, error: "Forbidden request origin." },
      { status: 403 }
    );
  }

  try {
    const body = await request.json().catch(() => ({}));
    const parsed = ClientMarketingEventSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: parsed.error.issues[0]?.message || "Invalid marketing event payload" },
        { status: 400 }
      );
    }

    const { guestToken } = getOrCreateGuestToken(request);
    const customer = await store.getCustomerDetails(guestToken);
    const attribution = extractAttributionFromRequest(request, {
      ...parsed.data.attribution,
      eventSourceUrl: parsed.data.eventSourceUrl || parsed.data.attribution?.eventSourceUrl,
    });

    const signal = await dispatchCapiEvent({
      eventName: parsed.data.eventName,
      eventId: parsed.data.eventId,
      actionSource: "website",
      eventSourceUrl: attribution.eventSourceUrl,
      guestToken,
      customerPhone: customer?.phoneVerified ? customer.phone : undefined,
      customerName: customer?.name !== "Guest" ? customer?.name : undefined,
      customerEmail: customer?.email || undefined,
      attribution,
      value: parsed.data.value,
      currency: parsed.data.currency || "INR",
      contentIds: parsed.data.contentIds,
      contentName: parsed.data.contentName,
      contentCategory: parsed.data.contentCategory,
      contentType: "product",
    });

    const response = NextResponse.json({
      success: true,
      signalId: signal.id,
      status: signal.status,
    });
    setGuestTokenCookie(response, guestToken);
    return response;
  } catch (error: any) {
    console.error("Marketing event dispatch error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to record marketing event." },
      { status: 500 }
    );
  }
}
