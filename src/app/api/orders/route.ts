import { NextRequest, NextResponse } from "next/server";
import { store } from "@/lib/store";
import { getOrCreateGuestToken, setGuestTokenCookie } from "@/lib/auth";
import { checkRateLimitAsync } from "@/lib/security/rate-limit";
import { createRateLimitResponse } from "@/lib/security/rate-limit-response";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const rl = await checkRateLimitAsync(request, "publicApi");
  if (!rl.success) return createRateLimitResponse(rl);

  try {
    const { guestToken } = getOrCreateGuestToken(request);
    const { searchParams } = new URL(request.url);
    const filter = (searchParams.get("filter") || "all").toUpperCase();

    // Filter strictly to this customer's guestToken across all orders before formatting
    const ownedRawOrders = await store.listCustomerOrders(guestToken);
    const allTemplates = await store.getAllTemplates();
    const templateMap = new Map(allTemplates.map((t) => [t.id, t]));

    const ownedOrders = ownedRawOrders.map((o) => {
      const tpl = templateMap.get(o.templateId || String(o.notes?.templateId || ""));
      return {
        ...o,
        status: String(o.status),
        templateTitle: o.notes?.templateTitle || tpl?.title || "Bespoke Invitation",
        amountRupees: Math.round((o.amount || 0) / 100),
        formattedDate: new Date(o.createdAt).toLocaleDateString("en-IN", {
          month: "short",
          day: "numeric",
          year: "numeric",
        }),
      };
    });
    let customerOrders = [...ownedOrders];

    if (filter && filter !== "ALL") {
      customerOrders = customerOrders.filter((o) => {
        if (filter === "PAID") return o.status === "PAID";
        if (filter === "PENDING") return o.status === "CREATED" || o.status === "PENDING" || o.status === "ATTEMPTED";
        if (filter === "REFUNDED") return o.status === "REFUNDED";
        return true;
      });
    }

    const formatted = customerOrders.map((o) => {
      const tpl = templateMap.get(o.templateId);
      return {
        id: o.id,
        orderId: o.orderId,
        templateTitle: o.templateTitle || tpl?.title || "Bespoke Invitation",
        amountRupees: o.amountRupees || Math.round((o.amount || 0) / 100),
        status: o.status,
        statusDisplay: o.status === "PAID" ? "Paid" : o.status === "REFUNDED" ? "Refunded" : "Pending",
        createdAt: o.createdAt,
        formattedDate: o.formattedDate || new Date(o.createdAt).toLocaleDateString("en-IN", {
          month: "short",
          day: "numeric",
          year: "numeric",
        }),
      };
    });

    const response = NextResponse.json({
      success: true,
      orders: formatted,
      counts: {
        all: ownedOrders.length,
        paid: ownedOrders.filter((o) => o.status === "PAID").length,
        pending: ownedOrders.filter((o) => o.status === "CREATED" || o.status === "PENDING").length,
        refunded: ownedOrders.filter((o) => o.status === "REFUNDED").length,
      },
    });

    setGuestTokenCookie(response, guestToken);
    return response;
  } catch (error: any) {
    console.error("GET /api/orders error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to fetch orders" },
      { status: 500 }
    );
  }
}
