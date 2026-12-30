import { NextRequest, NextResponse } from "next/server";
import { store } from "@/lib/store";
import { requirePermission } from "@/lib/security/rbac";
import { checkRateLimitAsync } from "@/lib/security/rate-limit";
import { createRateLimitResponse } from "@/lib/security/rate-limit-response";

export async function GET(request: NextRequest) {
  const rl = await checkRateLimitAsync(request, "adminApi");
  if (!rl.success) return createRateLimitResponse(rl);

  const auth = requirePermission(request, "FINANCIALS_VIEW");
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
  const status = searchParams.get("status") || undefined;

  const result = await store.listOrders({ page, limit, search, status });
  const allTemplates = await store.getAllTemplates();
  const templateMap = new Map(allTemplates.map((t) => [t.id, t]));
  const allPubs = await store.listPublications();
  const pubByDraft = new Map(allPubs.map((p) => [p.draftId, p]));
  const pubByOrder = new Map(allPubs.filter((p) => p.orderId).map((p) => [p.orderId as string, p]));
  const allDrafts = await store.listDrafts({});
  const draftById = new Map(allDrafts.map((d) => [d.id, d]));
  const allInvitations: any[] = (store as any).data?.invitations || [];
  const invById = new Map(allInvitations.map((inv) => [inv.id, inv]));

  const items = result.items.map((o) => {
    const tpl = templateMap.get(o.templateId);
    const pub = (o.draftId ? pubByDraft.get(o.draftId) : undefined) || pubByOrder.get(o.orderId || o.id);
    const inv = pub?.invitationId ? invById.get(pub.invitationId) : undefined;
    const draft = o.draftId ? draftById.get(o.draftId) : undefined;
    const phone = o.customerPhone && o.customerPhone !== '—' ? o.customerPhone : '—';
    const platform = o.platform || 'Website';
    const customData = pub?.snapshotData?.fields || draft?.fields || null;

    return {
      ...o,
      orderId: o.orderId || o.id,
      thumbnail: tpl?.previewImage || '/images/templates/udaipur-palace-wedding-card.webp',
      occasionBadge: (tpl?.occasion || 'Wedding').toUpperCase().includes('WEDDING') ? '👑 WEDDING' : '💍 CELEBRATION',
      customerPhone: phone,
      customerPlatform: platform,
      paymentId: o.paymentId || '—',
      amountRupees: o.amountRupees || Math.round((o.amount || 0) / 100),
      statusDisplay: o.status === 'PAID' ? 'Paid' : o.status === 'REFUNDED' ? 'Refunded' : 'Pending',
      inviteSlug: inv?.slug || (pub as any)?.publicSlug || (pub as any)?.slug || null,
      customData,
    };
  });

  const paidCount = result.items.filter((o) => o.status === 'PAID').length;
  const pendingCount = result.items.filter((o) => o.status === 'PENDING').length;
  const refundedCount = result.items.filter((o) => o.status === 'REFUNDED').length;
  const totalRevenue = result.items
    .filter((o) => o.status === 'PAID')
    .reduce((sum, o) => sum + (o.amount || 0), 0) / 100;

  return NextResponse.json({
    success: true,
    data: items,
    stats: {
      totalOrders: result.total,
      paidOrders: paidCount,
      pendingOrders: pendingCount,
      refundedOrders: refundedCount,
      totalRevenue: `₹${totalRevenue.toLocaleString('en-IN')}`,
    },
    meta: {
      page: result.page,
      limit: result.limit,
      total: result.total,
      totalPages: result.totalPages,
    },
  });
}
