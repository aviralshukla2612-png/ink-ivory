import { NextRequest, NextResponse } from "next/server";
import { store } from "@/lib/store";
import { checkRateLimitAsync } from "@/lib/security/rate-limit";
import { createRateLimitResponse } from "@/lib/security/rate-limit-response";
import { logAdminAudit } from "@/lib/security/audit";
import { requirePermissionFresh } from "@/lib/security/rbac";
import { verifyCsrfOrigin } from "@/lib/auth";

export async function POST(request: NextRequest) {
  const rl = await checkRateLimitAsync(request, "adminApi");
  if (!rl.success) return createRateLimitResponse(rl);

  const auth = await requirePermissionFresh(request, "SETTINGS_MANAGE");
  if (!auth.authorized || !auth.actor) {
    return NextResponse.json(
      { success: false, error: auth.error || "Forbidden: Administrative SETTINGS_MANAGE permission required." },
      { status: auth.status }
    );
  }

  if (!verifyCsrfOrigin(request)) {
    return NextResponse.json(
      { success: false, error: "Cross-origin request rejected (CSRF protection)." },
      { status: 403 }
    );
  }

  try {
    const actor = auth.actor;
    const result = await store.clearAllDummyData();

    await logAdminAudit({
      actor,
      action: "PURGE_DUMMY_DATA",
      resourceType: "STORE",
      resourceId: "all_dummy_data",
      metadata: { clearedCounts: result.clearedCounts },
      request,
    });

    return NextResponse.json({
      success: true,
      message: "All dummy data successfully cleared.",
      cleared: result.clearedCounts,
    });
  } catch {
    return NextResponse.json(
      { success: false, error: "Failed to purge dummy data." },
      { status: 500 }
    );
  }
}
