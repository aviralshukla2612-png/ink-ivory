import zlib from 'zlib';
import { promisify } from 'util';
import { NextRequest, NextResponse } from 'next/server';
import { verifyCsrfOrigin } from '@/lib/auth';
import { checkRateLimitAsync } from '@/lib/security/rate-limit';
import { createRateLimitResponse } from '@/lib/security/rate-limit-response';
import { requirePermission } from '@/lib/security/rbac';
import { logAdminAudit } from '@/lib/security/audit';
import { AdminImportNginxLogsSchema } from '@/lib/security/validators';
import { trafficStore } from '@/lib/analytics/traffic-store';
import type { LogImportHistoryEntry } from '@/lib/analytics/traffic-types';

const MAX_UPLOAD_BYTES = 50 * 1024 * 1024; // 50 MB upload cap (use .gz for larger logs)
const MAX_DECOMPRESSED_BYTES = 180 * 1024 * 1024; // Guard against zip bombs

const gunzipAsync = promisify(zlib.gunzip);

async function decodeUploadedBuffer(buf: Buffer, filename: string): Promise<string> {
  const isGzip =
    filename.toLowerCase().endsWith('.gz') ||
    (buf.length >= 2 && buf[0] === 0x1f && buf[1] === 0x8b);
  if (isGzip) {
    const out = await gunzipAsync(buf, { maxOutputLength: MAX_DECOMPRESSED_BYTES });
    return out.toString('utf-8');
  }
  return buf.toString('utf-8');
}

export async function GET(request: NextRequest) {
  const rl = await checkRateLimitAsync(request, 'adminApi');
  if (!rl.success) return createRateLimitResponse(rl);

  const auth = requirePermission(request, 'ANALYTICS_VIEW');
  if (!auth.authorized) {
    return NextResponse.json(
      { success: false, error: auth.error },
      { status: auth.status }
    );
  }

  return NextResponse.json({
    success: true,
    analytics: trafficStore.getSummary(),
  });
}

export async function POST(request: NextRequest) {
  const rl = await checkRateLimitAsync(request, 'adminApi');
  if (!rl.success) return createRateLimitResponse(rl);

  const auth = requirePermission(request, 'SETTINGS_MANAGE');
  if (!auth.authorized) {
    return NextResponse.json(
      { success: false, error: auth.error },
      { status: auth.status }
    );
  }

  if (!verifyCsrfOrigin(request)) {
    return NextResponse.json(
      { success: false, error: 'Cross-site request blocked (CSRF protection).' },
      { status: 403 }
    );
  }

  try {
    const contentType = request.headers.get('content-type') || '';
    const imports: LogImportHistoryEntry[] = [];

    if (contentType.includes('multipart/form-data')) {
      const formData = await request.formData();
      const modeRaw = String(formData.get('mode') || 'merge');
      const mode: 'merge' | 'replace_imported' =
        modeRaw === 'replace_imported' ? 'replace_imported' : 'merge';
      const skipAfterLiveStart = String(formData.get('skipAfterLiveStart') ?? 'true') !== 'false';

      const files = formData
        .getAll('files')
        .filter((item): item is File => typeof item === 'object' && item !== null && 'arrayBuffer' in item);
      const textFallback = String(formData.get('logText') || '').trim();

      if (files.length === 0 && !textFallback) {
        return NextResponse.json(
          { success: false, error: 'Please select at least one Nginx log file or paste log lines.' },
          { status: 400 }
        );
      }

      let isFirstFile = true;
      for (const file of files) {
        const ab = await file.arrayBuffer();
        if (ab.byteLength > MAX_UPLOAD_BYTES) {
          return NextResponse.json(
            { success: false, error: `${file.name} exceeds the 25 MB upload limit.` },
            { status: 400 }
          );
        }
        const rawText = await decodeUploadedBuffer(Buffer.from(ab), file.name);
        const entry = trafficStore.importNginxLogs({
          rawText,
          sourceName: file.name,
          mode: isFirstFile ? mode : 'merge',
          skipAfterLiveStart,
        });
        imports.push(entry);
        isFirstFile = false;
      }

      if (textFallback) {
        const entry = trafficStore.importNginxLogs({
          rawText: textFallback,
          sourceName: 'pasted-nginx.log',
          mode: isFirstFile ? mode : 'merge',
          skipAfterLiveStart,
        });
        imports.push(entry);
      }
    } else {
      const body = await request.json().catch(() => ({}));
      const parsed = AdminImportNginxLogsSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json(
          { success: false, error: parsed.error.issues[0]?.message || 'Invalid import payload' },
          { status: 400 }
        );
      }

      const entry = trafficStore.importNginxLogs({
        rawText: parsed.data.logText,
        sourceName: parsed.data.sourceName || 'pasted-nginx.log',
        mode: parsed.data.mode,
        skipAfterLiveStart: parsed.data.skipAfterLiveStart,
      });
      imports.push(entry);
    }

    const totalAccepted = imports.reduce((s, item) => s + item.acceptedHits, 0);
    const totalScanned = imports.reduce((s, item) => s + item.linesScanned, 0);

    await logAdminAudit({
      actor: auth.actor!,
      action: 'NGINX_TRAFFIC_LOGS_IMPORTED',
      resourceType: 'TRAFFIC_ANALYTICS',
      resourceId: imports.map((i) => i.id).join(','),
      metadata: {
        filesCount: imports.length,
        totalScanned,
        totalAccepted,
      },
      request,
    });

    return NextResponse.json({
      success: true,
      imports,
      analytics: trafficStore.getSummary(),
    });
  } catch (error: any) {
    console.error('[AdminAnalyticsImport] Error:', error);
    return NextResponse.json(
      { success: false, error: error?.message || 'Failed to parse Nginx logs.' },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  const rl = await checkRateLimitAsync(request, 'adminApi');
  if (!rl.success) return createRateLimitResponse(rl);

  const auth = requirePermission(request, 'SETTINGS_MANAGE');
  if (!auth.authorized) {
    return NextResponse.json(
      { success: false, error: auth.error },
      { status: auth.status }
    );
  }

  if (!verifyCsrfOrigin(request)) {
    return NextResponse.json(
      { success: false, error: 'Cross-site request blocked (CSRF protection).' },
      { status: 403 }
    );
  }

  trafficStore.clearImportedData();

  await logAdminAudit({
    actor: auth.actor!,
    action: 'NGINX_TRAFFIC_LOGS_CLEARED',
    resourceType: 'TRAFFIC_ANALYTICS',
    resourceId: 'imported_history',
    request,
  });

  return NextResponse.json({
    success: true,
    analytics: trafficStore.getSummary(),
  });
}
