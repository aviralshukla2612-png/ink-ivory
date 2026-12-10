import { NextRequest, NextResponse } from "next/server";
import { store } from "@/lib/store";
import { requirePermission, getAdminActor } from "@/lib/security/rbac";
import { verifyCsrfOrigin } from "@/lib/auth";
import { checkRateLimitAsync } from "@/lib/security/rate-limit";
import { createRateLimitResponse } from "@/lib/security/rate-limit-response";
import { logAdminAudit } from "@/lib/security/audit";
import { CreateCustomerSchema } from "@/lib/security/validators";

export async function GET(request: NextRequest) {
  const rl = await checkRateLimitAsync(request, "adminApi");
  if (!rl.success) return createRateLimitResponse(rl);

  const auth = requirePermission(request, "CUSTOMERS_VIEW");
  if (!auth.authorized) {
    return NextResponse.json(
      { success: false, error: { code: "UNAUTHORIZED", message: auth.error } },
      { status: auth.status }
    );
  }

  const { searchParams } = new URL(request.url);
  const page = parseInt(searchParams.get("page") || "1", 10);
  const limit = parseInt(searchParams.get("limit") || "10", 10);
  const search = searchParams.get("search") || undefined;
  const type = (searchParams.get("type") as any) || undefined;
  const status = (searchParams.get("status") as any) || undefined;
  const platform = (searchParams.get("platform") as any) || undefined;
  const verified = (searchParams.get("verified") as any) || undefined;
  const sortBy = (searchParams.get("sortBy") as any) || "lastActive";
  const sortOrder = (searchParams.get("sortOrder") as "asc" | "desc") || "desc";

  const result = await store.listCustomers({
    page,
    limit,
    search,
    type,
    status,
    platform,
    verified,
    sortBy,
    sortOrder,
  });

  return NextResponse.json({
    success: true,
    data: result.items,
    meta: {
      page: result.page,
      limit: result.limit,
      total: result.total,
      totalPages: result.totalPages,
    },
    stats: result.stats,
  });
}

export async function POST(request: NextRequest) {
  const rl = await checkRateLimitAsync(request, "adminApi");
  if (!rl.success) return createRateLimitResponse(rl);

  const auth = requirePermission(request, "CUSTOMERS_MANAGE");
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
    const parsed = CreateCustomerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: { code: "VALIDATION_FAILED", message: parsed.error.issues[0]?.message || "Invalid customer payload." } },
        { status: 400 }
      );
    }

    const newCustomer = await store.createCustomer({
      phone: parsed.data.phone,
      email: parsed.data.email || undefined,
      platform: parsed.data.platform,
      phoneVerified: parsed.data.phoneVerified,
      profileImageUrl: parsed.data.profileImageUrl || undefined,
    });

    const actor = auth.actor || getAdminActor(request)!;
    await logAdminAudit({
      actor,
      action: "CUSTOMER_CREATED",
      resourceType: "CUSTOMER",
      resourceId: newCustomer.id,
      metadata: {
        phone: parsed.data.phone,
        platform: parsed.data.platform,
      },
      request,
    });

    return NextResponse.json({
      success: true,
      data: newCustomer,
    });
  } catch {
    return NextResponse.json(
      { success: false, error: { code: "INTERNAL_ERROR", message: "Failed to create customer record." } },
      { status: 500 }
    );
  }
}
