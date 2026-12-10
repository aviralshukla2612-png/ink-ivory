import { NextRequest, NextResponse } from "next/server";
import { store } from "@/lib/store";
import { requirePermission, getAdminActor } from "@/lib/security/rbac";
import { verifyCsrfOrigin } from "@/lib/auth";
import { checkRateLimitAsync } from "@/lib/security/rate-limit";
import { createRateLimitResponse } from "@/lib/security/rate-limit-response";
import { logAdminAudit } from "@/lib/security/audit";
import { AddCustomerNoteSchema, UpdateCustomerSchema } from "@/lib/security/validators";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const rl = await checkRateLimitAsync(request, "adminApi");
  if (!rl.success) return createRateLimitResponse(rl);

  const auth = requirePermission(request, "CUSTOMERS_VIEW");
  if (!auth.authorized) {
    return NextResponse.json(
      { success: false, error: { code: "UNAUTHORIZED", message: auth.error } },
      { status: auth.status }
    );
  }

  const { id } = await params;
  const customer = await store.getCustomerDetails(id);

  if (!customer) {
    return NextResponse.json(
      { success: false, error: { code: "NOT_FOUND", message: `Customer "${id}" not found.` } },
      { status: 404 }
    );
  }

  return NextResponse.json({
    success: true,
    data: customer,
  });
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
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

  const { id } = await params;

  try {
    const body = await request.json();
    const actor = auth.actor || getAdminActor(request)!;

    if (body?.action === "add_note") {
      const parsedNote = AddCustomerNoteSchema.safeParse(body);
      if (!parsedNote.success) {
        return NextResponse.json(
          { success: false, error: { code: "VALIDATION_FAILED", message: parsedNote.error.issues[0]?.message || "Invalid note." } },
          { status: 400 }
        );
      }

      const verifiedAuthor = actor.email || actor.userId || "Admin";
      const note = await store.addCustomerNote(id, {
        text: parsedNote.data.text,
        author: verifiedAuthor,
      });

      await logAdminAudit({
        actor,
        action: "CUSTOMER_NOTE_ADDED",
        resourceType: "CUSTOMER",
        resourceId: id,
        metadata: { author: verifiedAuthor, textLength: parsedNote.data.text.length },
        request,
      });

      return NextResponse.json({ success: true, data: note });
    }

    const parsedUpdate = UpdateCustomerSchema.safeParse(body);
    if (!parsedUpdate.success) {
      return NextResponse.json(
        { success: false, error: { code: "VALIDATION_FAILED", message: parsedUpdate.error.issues[0]?.message || "Invalid customer update payload." } },
        { status: 400 }
      );
    }

    const updated = await store.updateCustomer(id, {
      phone: parsedUpdate.data.phone,
      phoneVerified: parsedUpdate.data.phoneVerified,
      email: parsedUpdate.data.email === "" ? undefined : parsedUpdate.data.email,
      isActive: parsedUpdate.data.isActive,
      platform: parsedUpdate.data.platform,
      profileImageUrl: parsedUpdate.data.profileImageUrl,
      profileImageUpdatedAt: parsedUpdate.data.profileImageUpdatedAt,
    });

    await logAdminAudit({
      actor,
      action: "CUSTOMER_UPDATED",
      resourceType: "CUSTOMER",
      resourceId: id,
      metadata: { updatedFields: Object.keys(parsedUpdate.data) },
      request,
    });

    return NextResponse.json({
      success: true,
      data: updated,
    });
  } catch {
    return NextResponse.json(
      { success: false, error: { code: "UPDATE_FAILED", message: "Failed to update customer record." } },
      { status: 500 }
    );
  }
}
