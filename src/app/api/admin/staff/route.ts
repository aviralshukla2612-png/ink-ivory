import { NextRequest, NextResponse } from "next/server";
import { store } from "@/lib/store";
import { requirePermission, getAdminActor } from "@/lib/security/rbac";
import { verifyCsrfOrigin, hashPassword } from "@/lib/auth";
import { checkRateLimitAsync } from "@/lib/security/rate-limit";
import { createRateLimitResponse } from "@/lib/security/rate-limit-response";
import { logAdminAudit } from "@/lib/security/audit";
import { CreateStaffSchema } from "@/lib/security/validators";

export async function GET(request: NextRequest) {
  const rl = await checkRateLimitAsync(request, "adminApi");
  if (!rl.success) return createRateLimitResponse(rl);

  const auth = requirePermission(request, "STAFF_MANAGE");
  if (!auth.authorized) {
    return NextResponse.json(
      { success: false, error: { code: "UNAUTHORIZED", message: auth.error } },
      { status: auth.status }
    );
  }

  const staff = await store.listStaff();
  const safeStaff = staff.map(({ passwordHash: _ph, ...rest }) => rest);

  return NextResponse.json({
    success: true,
    data: safeStaff,
  });
}

export async function POST(request: NextRequest) {
  const rl = await checkRateLimitAsync(request, "adminApi");
  if (!rl.success) return createRateLimitResponse(rl);

  const auth = requirePermission(request, "STAFF_MANAGE");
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
    const parsed = CreateStaffSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: { code: "VALIDATION_FAILED", message: parsed.error.issues[0]?.message } },
        { status: 400 }
      );
    }

    const newStaff = await store.createStaff({
      email: parsed.data.email,
      name: parsed.data.name,
      role: parsed.data.role,
      passwordHash: parsed.data.password ? hashPassword(parsed.data.password) : undefined,
    });
    const { passwordHash: _ph, ...safeStaff } = newStaff;
    const actor = auth.actor || getAdminActor(request)!;

    await logAdminAudit({
      actor,
      action: "STAFF_CREATED",
      resourceType: "STAFF",
      resourceId: newStaff.id,
      metadata: { email: newStaff.email, role: newStaff.role },
      request,
    });

    return NextResponse.json({
      success: true,
      message: `Staff member ${safeStaff.name} created.`,
      data: safeStaff,
    }, { status: 201 });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: { code: "CREATION_FAILED", message: error.message || "Failed to create staff member." } },
      { status: 400 }
    );
  }
}
