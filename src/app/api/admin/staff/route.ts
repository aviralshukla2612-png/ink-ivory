import { NextRequest, NextResponse } from "next/server";
import { store } from "@/lib/store";
import { requirePermission, requirePermissionFresh, getAdminActor } from "@/lib/security/rbac";
import { verifyCsrfOrigin, hashPassword } from "@/lib/auth";
import { checkRateLimitAsync } from "@/lib/security/rate-limit";
import { createRateLimitResponse } from "@/lib/security/rate-limit-response";
import { logAdminAudit } from "@/lib/security/audit";
import { CreateStaffSchema } from "@/lib/security/validators";
import { sanitizeStaffRecord, verifyAdminStepUp } from "@/lib/security/admin-stepup";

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
  const safeStaff = staff.map((s) => sanitizeStaffRecord(s));

  return NextResponse.json({
    success: true,
    data: safeStaff,
  });
}

export async function POST(request: NextRequest) {
  const rl = await checkRateLimitAsync(request, "adminApi");
  if (!rl.success) return createRateLimitResponse(rl);

  const auth = await requirePermissionFresh(request, "STAFF_MANAGE");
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

    const actor = auth.actor || getAdminActor(request)!;

    // Creating a new full ADMIN account requires step-up re-authentication (current password + 2FA if active)
    if (parsed.data.role === "ADMIN") {
      const rlStepUp = await checkRateLimitAsync(request, "adminAuth", {
        identifier: `staff_admin_${actor.userId}`,
        globalScope: true,
      });
      if (!rlStepUp.success) return createRateLimitResponse(rlStepUp);

      const stepUp = await verifyAdminStepUp({
        actor,
        currentPassword: parsed.data.currentPassword,
        totpCode: parsed.data.totpCode,
      });
      if (!stepUp.ok) {
        return NextResponse.json(
          {
            success: false,
            requiresTotp: Boolean(stepUp.requiresTotp),
            error: {
              code: stepUp.code || "STEP_UP_REQUIRED",
              message: stepUp.message || "Enter your current password to create a Full Administrator account.",
            },
          },
          { status: stepUp.status || 401 }
        );
      }
    }

    const newStaff = await store.createStaff({
      email: parsed.data.email,
      name: parsed.data.name,
      role: parsed.data.role,
      passwordHash: hashPassword(parsed.data.password),
    });
    const safeStaff = sanitizeStaffRecord(newStaff);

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
