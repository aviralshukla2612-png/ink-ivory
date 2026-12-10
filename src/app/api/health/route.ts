import { NextRequest, NextResponse } from 'next/server';
import { store } from '@/lib/store';
import { getAdminSession } from '@/lib/auth';
import { checkRateLimitAsync } from '@/lib/security/rate-limit';
import { createRateLimitResponse } from '@/lib/security/rate-limit-response';
import { validateEnvironment } from '@/lib/security/env-validator';
import { pingPostgres } from '@/lib/db/postgres-persistence';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const rl = await checkRateLimitAsync(request, 'publicApi');
  if (!rl.success) return createRateLimitResponse(rl);

  const startTime = Date.now();
  let dbStatus = 'healthy';
  let dbLatencyMs = 0;

  try {
    const dbCheckStart = Date.now();
    if (typeof (store as any).init === 'function') {
      await (store as any).init();
    }
    // Perform a lightweight probe on the store
    if (typeof (store as any).getCoupons === 'function') {
      await (store as any).getCoupons();
    } else if (typeof (store as any).getTemplates === 'function') {
      await (store as any).getTemplates();
    }
    dbLatencyMs = Date.now() - dbCheckStart;
  } catch (error: any) {
    dbStatus = 'degraded';
    console.error('[HealthCheck] Database probe failed:', error?.message || error);
  }

  const memoryUsage = process.memoryUsage();
  const envReport = validateEnvironment();
  const isAdmin = Boolean(getAdminSession(request));
  const pgHealth = isAdmin ? await pingPostgres() : null;

  const healthPayload = isAdmin
    ? {
      status: dbStatus === 'healthy' ? 'ok' : 'degraded',
      service: 'you-are-mine-api',
      environment: process.env.NODE_ENV || 'development',
      configReady: envReport.warnings.length === 0,
      configDetails: {
        hasDatabaseUrl: envReport.hasDatabaseUrl,
        hasRazorpayKeys: envReport.hasRazorpayKeys,
        isRazorpayTestMode: envReport.isRazorpayTestMode,
        hasAdminSecret: envReport.hasAdminSecret,
        warningCount: envReport.warnings.length,
        warnings: envReport.warnings,
      },
      timestamp: new Date().toISOString(),
      uptimeSeconds: Math.floor(process.uptime()),
      latencyMs: Date.now() - startTime,
      components: {
        database: {
          status: dbStatus,
          backend: store.getPersistenceMode(),
          latencyMs: dbLatencyMs,
          ...(pgHealth?.configured ? { postgres: { ok: pgHealth.ok, latencyMs: pgHealth.latencyMs } } : {}),
        },
        memory: {
          rssMb: Math.round(memoryUsage.rss / 1024 / 1024),
          heapUsedMb: Math.round(memoryUsage.heapUsed / 1024 / 1024),
        },
      },
    }
    : {
      status: dbStatus === 'healthy' ? 'ok' : 'degraded',
      service: 'you-are-mine-api',
      timestamp: new Date().toISOString(),
    };

  const statusCode = dbStatus === 'healthy' ? 200 : 503;
  return NextResponse.json(healthPayload, { status: statusCode });
}
