import { NextRequest, NextResponse } from 'next/server';
import {
  ADMIN_COOKIE_NAME,
  getOrCreateGuestToken,
  setGuestTokenCookie,
  verifyAdminSessionToken,
  verifyCsrfOrigin,
} from '@/lib/auth';
import { checkRateLimitAsync } from '@/lib/security/rate-limit';
import { createRateLimitResponse } from '@/lib/security/rate-limit-response';
import { SiteVisitRecordSchema } from '@/lib/security/validators';
import { trafficStore } from '@/lib/analytics/traffic-store';

export async function POST(request: NextRequest) {
  const rl = await checkRateLimitAsync(request, 'siteVisit');
  if (!rl.success) return createRateLimitResponse(rl);

  if (!verifyCsrfOrigin(request)) {
    return NextResponse.json(
      { success: false, error: 'Forbidden request origin.' },
      { status: 403 }
    );
  }

  try {
    // Exclude logged-in admin testing sessions so internal browsing never inflates Direct / Desktop traffic
    const adminCookie = request.cookies.get(ADMIN_COOKIE_NAME)?.value;
    if (adminCookie && verifyAdminSessionToken(adminCookie)) {
      return NextResponse.json({
        success: true,
        recorded: false,
        ignored: 'admin_session',
      });
    }

    const body = await request.json().catch(() => ({}));
    const parsed = SiteVisitRecordSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: parsed.error.issues[0]?.message || 'Invalid visit payload' },
        { status: 400 }
      );
    }

    const { guestToken } = getOrCreateGuestToken(request);
    const xff = request.headers.get('x-forwarded-for');
    const ip =
      (xff ? xff.split(',')[0]?.trim() : '') ||
      request.headers.get('x-real-ip')?.trim() ||
      null;
    const userAgent = request.headers.get('user-agent');
    const referrer = parsed.data.referrer || request.headers.get('referer');
    const fbcCookie = request.cookies.get('_fbc')?.value || '';
    const utmSource =
      parsed.data.utmSource || (fbcCookie.startsWith('fb.') ? 'facebook' : undefined);

    const result = trafficStore.recordLiveVisit({
      rawPath: parsed.data.path,
      guestToken,
      ip,
      userAgent,
      referrer,
      utmSource,
    });

    const response = NextResponse.json({
      success: true,
      recorded: result.recorded,
    });
    setGuestTokenCookie(response, guestToken);
    return response;
  } catch (error) {
    console.error('[SiteVisits API] Record error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to record site visit' },
      { status: 500 }
    );
  }
}
