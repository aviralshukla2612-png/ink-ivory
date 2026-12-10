import { NextRequest, NextResponse } from "next/server";
import { store } from "@/lib/store";
import { requirePermissionFresh, getAdminActor } from "@/lib/security/rbac";
import { verifyCsrfOrigin, hashPassword, revokeAllAdminSessionsForUser } from "@/lib/auth";
import { checkRateLimitAsync } from "@/lib/security/rate-limit";
import { createRateLimitResponse } from "@/lib/security/rate-limit-response";
import { logAdminAudit } from "@/lib/security/audit";
import { UpdateStaffSchema } from "@/lib/security/validators";
import { sanitizeStaffRecord, verifyAdminStepUp } from "@/lib/security/admin-stepup";

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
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

    const actor = auth.actor || getAdminActor(request)!;
    const staffList = await store.listStaff();
    const targetStaff = staffList.find(
      (s) => s.id === id || s.email?.toLowerCase() === id.toLowerCase()
    );
    if (!targetStaff) {
      return NextResponse.json(
        { success: false, error: { code: "NOT_FOUND", message: `Staff member "${id}" not found.` } },
        { status: 404 }
      );
    }

    const { password, currentPassword, totpCode, ...restUpdates } = parsed.data;
    const isSelf = targetStaff.id === actor.userId;
    const isTargetAdmin = targetStaff.role === "ADMIN" || targetStaff.role === "SUPER_ADMIN";

    // Block self-deactivation
    if (isSelf && restUpdates.isActive === false) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "FORBIDDEN_SELF_DEACTIVATE",
            message: "You cannot deactivate your own administrative account.",
          },
        },
        { status: 400 }
      );
    }

    // Block deactivating or demoting the last active ADMIN account
    const isDeactivatingAdmin = isTargetAdmin && restUpdates.isActive === false;
    const isDemotingAdmin = isTargetAdmin && restUpdates.role !== undefined && restUpdates.role !== "ADMIN";
    if (isDeactivatingAdmin || isDemotingAdmin) {
      const activeAdmins = staffList.filter(
        (s) => (s.role === "ADMIN" || s.role === "SUPER_ADMIN") && s.isActive !== false
      );
      if (activeAdmins.length <= 1 && activeAdmins.some((a) => a.id === targetStaff.id)) {
        return NextResponse.json(
          {
            success: false,
            error: {
              code: "LAST_ADMIN_PROTECTED",
              message: isDeactivatingAdmin
                ? "Cannot deactivate the last active ADMIN account."
                : "Cannot demote the last active ADMIN account.",
            },
          },
          { status: 400 }
        );
      }
    }

    // Require step-up re-authentication (current password + 2FA if active) whenever:
    // - modifying any ADMIN account's email/password, OR
    // - modifying your own email/password via /api/admin/staff/[id], OR
    // - promoting a staff member to ADMIN
    const isEmailChanging = Boolean(
      restUpdates.email && restUpdates.email.trim().toLowerCase() !== (targetStaff.email || "").toLowerCase()
    );
    const isPromotingToAdmin = !isTargetAdmin && restUpdates.role === "ADMIN";
    const requiresStepUp =
      isPromotingToAdmin ||
      ((isTargetAdmin || isSelf) && (Boolean(password) || isEmailChanging));

    if (requiresStepUp) {
      const rlStepUp = await checkRateLimitAsync(request, "adminAuth", {
        identifier: `staff_edit_${actor.userId}`,
        globalScope: true,
      });
      if (!rlStepUp.success) return createRateLimitResponse(rlStepUp);

      const stepUp = await verifyAdminStepUp({
        actor,
        currentPassword,
        totpCode,
      });
      if (!stepUp.ok) {
        return NextResponse.json(
          {
            success: false,
            requiresTotp: Boolean(stepUp.requiresTotp),
            error: {
              code: stepUp.code || "STEP_UP_REQUIRED",
              message:
                stepUp.message ||
                "Enter your current admin password to modify administrator credentials or promote an Admin.",
            },
          },
          { status: stepUp.status || 401 }
        );
      }
    }

    const dbUpdates: Record<string, any> = { ...restUpdates };
    if (password) {
      dbUpdates.passwordHash = hashPassword(password);
    }

    const updated = await store.updateStaff(targetStaff.id, dbUpdates);

    // Immediately invalidate all active sessions for this staff member whenever
    // their role, active status, login email, or password changes
    if (
      dbUpdates.role !== undefined ||
      dbUpdates.isActive === false ||
      dbUpdates.passwordHash ||
      isEmailChanging
    ) {
      revokeAllAdminSessionsForUser(targetStaff.id);
    }

    const safeUpdated = sanitizeStaffRecord(updated);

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
