import { NextRequest, NextResponse } from "next/server";
import { store } from "@/lib/store";
import { requirePermission, getAdminActor } from "@/lib/security/rbac";
import { verifyCsrfOrigin, hashPassword, revokeAllAdminSessionsForUser } from "@/lib/auth";
import { checkRateLimitAsync } from "@/lib/security/rate-limit";
import { createRateLimitResponse } from "@/lib/security/rate-limit-response";
import { logAdminAudit } from "@/lib/security/audit";
import { UpdateStaffSchema } from "@/lib/security/validators";

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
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

  const { id } = await params;

  try {
    const body = await request.json();
    const parsed = UpdateStaffSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: { code: "VALIDATION_FAILED", message: parsed.error.issues[0]?.message } },
        { status: 400 }
      );
    }

    const { password, ...restUpdates } = parsed.data;
    const dbUpdates: Record<string, any> = { ...restUpdates };
    if (password) {
      dbUpdates.passwordHash = hashPassword(password);
    }

    const updated = await store.updateStaff(id, dbUpdates);

    // Immediately invalidate all active sessions for this staff member whenever
    // their role, active status, or password changes
    if (dbUpdates.role !== undefined || dbUpdates.isActive === false || dbUpdates.passwordHash) {
      revokeAllAdminSessionsForUser(id);
    }

    const { passwordHash: _ph, ...safeUpdated } = updated;
    const actor = auth.actor || getAdminActor(request)!;

    await logAdminAudit({
      actor,
      action: "STAFF_UPDATED",
      resourceType: "STAFF",
      resourceId: safeUpdated.id,
      metadata: {
        updates: {
          ...restUpdates,
          ...(password ? { passwordChanged: true } : {}),
        },
      },
      request,
    });

    return NextResponse.json({
      success: true,
      message: `Staff member ${safeUpdated.name} updated.`,
      data: safeUpdated,
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: { code: "UPDATE_FAILED", message: error.message || "Failed to update staff member." } },
      { status: 400 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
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

  const { id } = await params;

  try {
    const actor = auth.actor || getAdminActor(request)!;

    // Prevent self-deletion and last active ADMIN lockout
    if (id === actor.userId) {
      return NextResponse.json(
        { success: false, error: { code: "FORBIDDEN_SELF_DELETE", message: "You cannot delete your own administrative account." } },
        { status: 400 }
      );
    }

    const staffList = await store.listStaff();
    const targetStaff = staffList.find((s) => s.id === id);
    if (!targetStaff) {
      return NextResponse.json(
        { success: false, error: { code: "NOT_FOUND", message: `Staff member "${id}" not found.` } },
        { status: 404 }
      );
    }

    const activeAdmins = staffList.filter(
      (s) => (s.role === "ADMIN" || s.role === "SUPER_ADMIN") && s.isActive !== false
    );
    if ((targetStaff.role === "ADMIN" || targetStaff.role === "SUPER_ADMIN") && activeAdmins.length <= 1) {
      return NextResponse.json(
        { success: false, error: { code: "LAST_ADMIN_PROTECTED", message: "Cannot delete the last active ADMIN account." } },
        { status: 400 }
      );
    }

    const deleted = await store.deleteStaff(id);
    if (!deleted) {
      return NextResponse.json(
        { success: false, error: { code: "NOT_FOUND", message: `Staff member "${id}" not found.` } },
        { status: 404 }
      );
    }

    revokeAllAdminSessionsForUser(id);

    await logAdminAudit({
      actor,
      action: "STAFF_DELETED",
      resourceType: "STAFF",
      resourceId: id,
      request,
    });

    return NextResponse.json({
      success: true,
      message: `Staff member ${id} removed.`,
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: { code: "DELETE_FAILED", message: error.message || "Failed to delete staff member." } },
      { status: 400 }
    );
  }
}
