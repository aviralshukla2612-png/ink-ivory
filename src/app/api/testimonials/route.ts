import { NextRequest, NextResponse } from 'next/server';
import {
  listPublicTestimonials,
  createTestimonial,
} from '@/lib/testimonials-store';
import { checkRateLimitAsync } from '@/lib/security/rate-limit';
import { createRateLimitResponse } from '@/lib/security/rate-limit-response';

export async function GET() {
  try {
    const data = listPublicTestimonials();
    return NextResponse.json({ success: true, data });
  } catch {
    return NextResponse.json(
      { success: false, error: 'Failed to load testimonials.' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  const rl = await checkRateLimitAsync(request, 'publicForm');
  if (!rl.success) return createRateLimitResponse(rl);

  try {
    const body = await request.json();
    const name = String(body?.name || '').trim();
    const role = String(body?.role || '').trim();
    const quote = String(body?.quote || '').trim();
    const rating = Number(body?.rating) || 5;
    const image = String(body?.image || '').trim();
    const href = String(body?.href || '').trim();

    if (name.length < 2 || quote.length < 8) {
      return NextResponse.json(
        {
          success: false,
          error: 'Please enter your name and at least a short review.',
        },
        { status: 400 }
      );
    }

    const created = createTestimonial({
      name,
      role: role || 'Verified Couple',
      quote,
      rating,
      image: image.startsWith('/') ? image : '/images/templates/sheesh-mahal-card.webp',
      href: href.startsWith('/') ? href : '/templates',
      approved: true,
    });

    return NextResponse.json({ success: true, data: created }, { status: 201 });
  } catch {
    return NextResponse.json(
      { success: false, error: 'Invalid review submission.' },
      { status: 400 }
    );
  }
}
