import { NextRequest, NextResponse } from "next/server";
import { store } from "@/lib/store";
import { getAdminSession, getOrCreateGuestToken, setGuestTokenCookie, verifyCsrfOrigin, verifyOwnership } from "@/lib/auth";
import { checkRateLimitAsync } from "@/lib/security/rate-limit";
import { createRateLimitResponse } from "@/lib/security/rate-limit-response";
import { CreateDraftSchema } from "@/lib/security/validators";

export async function GET(request: NextRequest) {
  // Rate limiting check
  const rl = await checkRateLimitAsync(request, "draftOperations");
  if (!rl.success) return createRateLimitResponse(rl);

  try {
    const { guestToken } = getOrCreateGuestToken(request);
    const drafts = await store.listDrafts({ guestToken });
    const response = NextResponse.json({ success: true, drafts });
    setGuestTokenCookie(response, guestToken);
    return response;
  } catch (error: any) {
    return NextResponse.json({ success: false, error: "Internal server error" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  // Rate limiting check (autosave allowance) & CSRF check
  const rl = await checkRateLimitAsync(request, "draftAutosave");
  if (!rl.success) return createRateLimitResponse(rl);

  if (!verifyCsrfOrigin(request)) {
    return NextResponse.json(
      { success: false, error: "Forbidden request origin." },
      { status: 403 }
    );
  }

  try {
    const { guestToken } = getOrCreateGuestToken(request);
    const body = await request.json();

    // Input schema validation with Zod
    const parsed = CreateDraftSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: parsed.error.issues[0]?.message || "Invalid draft payload" },
        { status: 400 }
      );
    }

    const validData = parsed.data;
    const settings = await store.getPlatformSettings();
    const isAdmin = Boolean(getAdminSession(request));

    // Enforce Platform Settings: Allow New Customer Registrations (public draft creation)
    const existingDraft = validData.id ? await store.getDraft(validData.id) : null;
    if (!existingDraft && settings.allowNewRegistrations === false && !isAdmin) {
      return NextResponse.json(
        {
          success: false,
          error: "New invitation drafts and customer registrations are temporarily paused by the administrator.",
        },
        { status: 403 }
      );
    }

    // IDOR Prevention: if an existing draft ID is provided, caller MUST own it via server-verified guestToken
    // Never trust client-supplied body.userId for ownership checks.
    if (validData.id) {
      const existing = existingDraft;
      if (existing && !verifyOwnership(existing, guestToken)) {
        return NextResponse.json(
          { success: false, error: "Unauthorized access: You do not own this draft" },
          { status: 403 }
        );
      }
      if (existing && existing.status === "PUBLISHED") {
        const response = NextResponse.json({ success: true, draft: existing, guestToken });
        setGuestTokenCookie(response, guestToken);
        return response;
      }
    }

    const draft = await store.saveDraft({
      id: validData.id,
      guestToken: existingDraft ? existingDraft.guestToken : guestToken,
      userId: existingDraft ? existingDraft.userId : undefined,
      templateId: validData.templateId,
      title: validData.title,
      fields: validData.fields,
      design: validData.design,
      customAudioUrl: validData.customAudioUrl || undefined,
      customAudioTitle: validData.customAudioTitle || undefined,
      status: validData.status,
    });

    const response = NextResponse.json({ success: true, draft, guestToken });
    setGuestTokenCookie(response, guestToken);
    return response;
  } catch (error: any) {
    return NextResponse.json({ success: false, error: "Internal server error" }, { status: 500 });
  }
}
