import { NextRequest, NextResponse } from 'next/server';
import {
  listAllTestimonials,
  createTestimonial,
  updateTestimonial,
  deleteTestimonial,
} from '@/lib/testimonials-store';
import { requirePermission } from '@/lib/security/rbac';
import { verifyCsrfOrigin } from '@/lib/auth';
import { checkRateLimitAsync } from '@/lib/security/rate-limit';
import { createRateLimitResponse } from '@/lib/security/rate-limit-response';

export async function GET(request: NextRequest) {
  const rl = await checkRateLimitAsync(request, 'adminApi');
  if (!rl.success) return createRateLimitResponse(rl);

  const auth = requirePermission(request, 'TEMPLATES_MANAGE');
  if (!auth.authorized) {
    return NextResponse.json(
      { success: false, error: auth.error },
      { status: auth.status }
    );
  }

  return NextResponse.json({ success: true, data: listAllTestimonials() });
}

export async function POST(request: NextRequest) {
  const rl = await checkRateLimitAsync(request, 'adminApi');
  if (!rl.success) return createRateLimitResponse(rl);

  const auth = requirePermission(request, 'TEMPLATES_MANAGE');
  if (!auth.authorized) {
    return NextResponse.json(
      { success: false, error: auth.error },
      { status: auth.status }
    );
  }
  if (!verifyCsrfOrigin(request)) {
    return NextResponse.json({ success: false, error: 'Invalid origin' }, { status: 403 });
  }

  const body = await request.json();
  if (!body?.name || !body?.quote) {
    return NextResponse.json(
      { success: false, error: 'Name and quote are required.' },
      { status: 400 }
    );
  }

  const created = createTestimonial({
    name: String(body.name),
    role: String(body.role || 'Verified Couple'),
    quote: String(body.quote),
    rating: Number(body.rating) || 5,
    image: String(body.image || '/images/templates/sheesh-mahal-card.webp'),
    href: String(body.href || '/templates'),
    approved: body.approved !== undefined ? Boolean(body.approved) : true,
  });

  return NextResponse.json({ success: true, data: created }, { status: 201 });
}

export async function PATCH(request: NextRequest) {
  const rl = await checkRateLimitAsync(request, 'adminApi');
  if (!rl.success) return createRateLimitResponse(rl);

  const auth = requirePermission(request, 'TEMPLATES_MANAGE');
  if (!auth.authorized) {
    return NextResponse.json(
      { success: false, error: auth.error },
      { status: auth.status }
    );
  }
  if (!verifyCsrfOrigin(request)) {
    return NextResponse.json({ success: false, error: 'Invalid origin' }, { status: 403 });
  }

  const body = await request.json();
  if (!body?.id) {
    return NextResponse.json({ success: false, error: 'Missing testimonial id.' }, { status: 400 });
  }

  const updated = updateTestimonial(String(body.id), body);
  if (!updated) {
    return NextResponse.json({ success: false, error: 'Testimonial not found.' }, { status: 404 });
  }

  return NextResponse.json({ success: true, data: updated });
}

export async function DELETE(request: NextRequest) {
  const rl = await checkRateLimitAsync(request, 'adminApi');
  if (!rl.success) return createRateLimitResponse(rl);

  const auth = requirePermission(request, 'TEMPLATES_MANAGE');
  if (!auth.authorized) {
    return NextResponse.json(
      { success: false, error: auth.error },
      { status: auth.status }
    );
  }
  if (!verifyCsrfOrigin(request)) {
    return NextResponse.json({ success: false, error: 'Invalid origin' }, { status: 403 });
  }

  const id = new URL(request.url).searchParams.get('id');
  if (!id) {
    return NextResponse.json({ success: false, error: 'Missing id.' }, { status: 400 });
  }

  const ok = deleteTestimonial(id);
  if (!ok) {
    return NextResponse.json({ success: false, error: 'Testimonial not found.' }, { status: 404 });
  }

  return NextResponse.json({ success: true });
}
