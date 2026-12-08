import { NextRequest, NextResponse } from "next/server";
import { store } from "@/lib/store";
import { verifyCsrfOrigin } from "@/lib/auth";
import { checkRateLimitAsync } from "@/lib/security/rate-limit";
import { createRateLimitResponse } from "@/lib/security/rate-limit-response";
import { CreateSupportTicketSchema } from "@/lib/security/validators";

export async function POST(request: NextRequest) {
  const rl = await checkRateLimitAsync(request, "userApi");
  if (!rl.success) return createRateLimitResponse(rl);

  if (!verifyCsrfOrigin(request)) {
    return NextResponse.json(
      { success: false, error: "Forbidden request origin." },
      { status: 403 }
    );
  }

  try {
    const body = await request.json().catch(() => ({}));
    const parsed = CreateSupportTicketSchema.safeParse({
      customerEmail: body.email || body.customerEmail,
      subject: body.subject,
      message: body.name ? `[From: ${String(body.name).trim()}]\n${body.message || ""}` : body.message,
      priority: "MEDIUM",
    });

    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: parsed.error.issues[0]?.message || "Please complete all fields." },
        { status: 400 }
      );
    }

    const ticket = await store.createSupportTicket({
      customerEmail: parsed.data.customerEmail,
      subject: parsed.data.subject,
      message: parsed.data.message,
      priority: parsed.data.priority,
    });

    return NextResponse.json({
      success: true,
      ticketId: ticket.id,
      message: "Your inquiry has been received by our concierge team.",
    });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || "Failed to submit inquiry." },
      { status: 500 }
    );
  }
}
