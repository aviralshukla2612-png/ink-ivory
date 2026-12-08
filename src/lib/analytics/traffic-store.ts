import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import {
  buildDailyVisitorHash,
  classifyDevice,
  classifyTrafficSource,
  getIstDateKey,
  isLikelyBot,
  normalizeTrackedPath,
  parseNginxAccessLog,
  shiftIstDateKey,
} from './nginx-log-parser';
import type {
  DailyTrafficBucket,
  DailyTrafficSeriesPoint,
  DeviceCategory,
  LogImportHistoryEntry,
  RouteCategory,
  TrafficAnalyticsStoreData,
  TrafficAnalyticsSummary,
  TrafficSourceKey,
} from './traffic-types';

const STORE_PATH = path.join(process.cwd(), 'data', 'traffic-analytics.json');
const ONLINE_WINDOW_MS = 5 * 60 * 1000;
const HASH_RETENTION_DAYS = 45;
const MAX_DAILY_PATHS = 150;
const MAX_IMPORT_HISTORY = 30;

function emptySourcesMap(): Record<TrafficSourceKey, number> {
  return {
    Direct: 0,
    Google: 0,
    'Instagram / Meta': 0,
    WhatsApp: 0,
    'Android App': 0,
    Referral: 0,
  };
}

function emptyDevicesMap(): Record<DeviceCategory, number> {
  return { mobile: 0, desktop: 0, tablet: 0 };
}

function emptyRouteTypesMap(): Record<RouteCategory, number> {
  return { storefront: 0, invitation: 0 };
}

function createEmptyBucket(date: string): DailyTrafficBucket {
  return {
    date,
    livePageViews: 0,
    liveUniqueCount: 0,
    liveVisitorHashes: [],
    liveVisitorSources: {},
    importedPageViews: 0,
    importedUniqueCount: 0,
    importedVisitorHashes: [],
    importedVisitorSources: {},
    importedHitHashes: [],
    paths: {},
    importedPaths: {},
    sources: emptySourcesMap(),
    importedSources: emptySourcesMap(),
    devices: emptyDevicesMap(),
    importedDevices: emptyDevicesMap(),
    routeTypes: emptyRouteTypesMap(),
    importedRouteTypes: emptyRouteTypesMap(),
    hasImportedData: false,
    lastUpdatedAt: new Date().toISOString(),
  };
}

function createDefaultStoreData(): TrafficAnalyticsStoreData {
  return {
    version: 1,
    trackerStartedAt: new Date().toISOString(),
    daily: {},
    liveSessions: {},
    importHistory: [],
  };
}

function trimTopPaths(paths: Record<string, number>, maxEntries: number): Record<string, number> {
  const entries = Object.entries(paths);
  if (entries.length <= maxEntries) return paths;
  entries.sort((a, b) => b[1] - a[1]);
  return Object.fromEntries(entries.slice(0, maxEntries));
}

function formatShortIstLabel(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(Date.UTC(y, (m || 1) - 1, d || 1, 12, 0, 0));
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    timeZone: 'Asia/Kolkata',
  }).format(dt);
}

class TrafficAnalyticsStore {
  private data: TrafficAnalyticsStoreData | null = null;
  private lastLoadedMtimeMs = 0;

  private loadIfNeeded(): void {
    try {
      const dir = path.dirname(STORE_PATH);
      if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

      if (fs.existsSync(STORE_PATH)) {
        const stat = fs.statSync(STORE_PATH);
        if (!this.data || stat.mtimeMs > this.lastLoadedMtimeMs) {
          const raw = fs.readFileSync(STORE_PATH, 'utf-8');
          const parsed = JSON.parse(raw) as Partial<TrafficAnalyticsStoreData>;
          this.data = {
            version: parsed.version || 1,
            trackerStartedAt: parsed.trackerStartedAt || new Date().toISOString(),
            daily: parsed.daily || {},
            liveSessions: parsed.liveSessions || {},
            importHistory: Array.isArray(parsed.importHistory) ? parsed.importHistory : [],
          };
          this.lastLoadedMtimeMs = stat.mtimeMs;
        }
      } else if (!this.data) {
        this.data = createDefaultStoreData();
        this.save();
      }
    } catch (err) {
      console.error('[TrafficStore] Failed to load traffic store, using memory fallback:', err);
      if (!this.data) {
        this.data = createDefaultStoreData();
      }
    }
  }

  private save(): void {
    if (!this.data) return;
    try {
      const dir = path.dirname(STORE_PATH);
      if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
      const tmpPath = `${STORE_PATH}.${process.pid}.${Date.now()}.tmp`;
      fs.writeFileSync(tmpPath, JSON.stringify(this.data, null, 2), 'utf-8');
      fs.renameSync(tmpPath, STORE_PATH);
      if (fs.existsSync(STORE_PATH)) {
        this.lastLoadedMtimeMs = fs.statSync(STORE_PATH).mtimeMs;
      }
    } catch (err) {
      console.error('[TrafficStore] Failed to save traffic store:', err);
    }
  }

  private getOrCreateBucket(dateKey: string): DailyTrafficBucket {
    const daily = this.data!.daily;
    if (!daily[dateKey]) {
      daily[dateKey] = createEmptyBucket(dateKey);
    }
    const bucket = daily[dateKey];
    if (!bucket.paths) bucket.paths = {};
    if (!bucket.importedPaths) bucket.importedPaths = {};
    if (!bucket.sources) bucket.sources = emptySourcesMap();
    if (!bucket.importedSources) bucket.importedSources = emptySourcesMap();
    if (!bucket.devices) bucket.devices = emptyDevicesMap();
    if (!bucket.importedDevices) bucket.importedDevices = emptyDevicesMap();
    if (!bucket.routeTypes) bucket.routeTypes = emptyRouteTypesMap();
    if (!bucket.importedRouteTypes) bucket.importedRouteTypes = emptyRouteTypesMap();
    if (!bucket.liveVisitorHashes) bucket.liveVisitorHashes = [];
    if (!bucket.liveVisitorSources) bucket.liveVisitorSources = {};
    if (!bucket.importedVisitorHashes) bucket.importedVisitorHashes = [];
    if (!bucket.importedVisitorSources) bucket.importedVisitorSources = {};
    if (!bucket.importedHitHashes) bucket.importedHitHashes = [];
    return bucket;
  }

  private pruneExpiredState(nowMs: number, todayKey: string): boolean {
    let dirty = false;
    const cutoffMs = nowMs - ONLINE_WINDOW_MS;
    const liveSessions = this.data!.liveSessions || {};
    for (const [key, session] of Object.entries(liveSessions)) {
      if (!session || session.lastSeenMs < cutoffMs) {
        delete liveSessions[key];
        dirty = true;
      }
    }

    const hashCutoffKey = shiftIstDateKey(todayKey, -HASH_RETENTION_DAYS);
    for (const bucket of Object.values(this.data!.daily)) {
      if (bucket.date < hashCutoffKey) {
        if (bucket.liveVisitorHashes?.length) {
          bucket.liveUniqueCount = Math.max(bucket.liveUniqueCount || 0, bucket.liveVisitorHashes.length);
          bucket.liveVisitorHashes = [];
          bucket.liveVisitorSources = {};
          dirty = true;
        }
        if (bucket.importedVisitorHashes?.length) {
          bucket.importedUniqueCount = Math.max(
            bucket.importedUniqueCount || 0,
            bucket.importedVisitorHashes.length
          );
          bucket.importedVisitorHashes = [];
          bucket.importedVisitorSources = {};
          dirty = true;
        }
        if (bucket.importedHitHashes?.length) {
          bucket.importedHitHashes = [];
          dirty = true;
        }
      }
    }

    return dirty;
  }

  recordLiveVisit(params: {
    rawPath: string;
    guestToken: string;
    ip?: string | null;
    userAgent?: string | null;
    referrer?: string | null;
    utmSource?: string | null;
  }): { recorded: boolean; dateKey: string; onlineNow: number } {
    this.loadIfNeeded();
    const now = new Date();
    const nowMs = now.getTime();
    const dateKey = getIstDateKey(now);

    if (isLikelyBot(params.userAgent)) {
      return { recorded: false, dateKey, onlineNow: Object.keys(this.data!.liveSessions).length };
    }

    const normalized = normalizeTrackedPath(params.rawPath);
    if (!normalized) {
      return { recorded: false, dateKey, onlineNow: Object.keys(this.data!.liveSessions).length };
    }

    this.pruneExpiredState(nowMs, dateKey);

    const bucket = this.getOrCreateBucket(dateKey);
    const identity = params.guestToken || `${params.ip || 'anon'}|${params.userAgent || ''}`;
    const visitorHash = buildDailyVisitorHash(identity, dateKey);
    const classifiedSource = classifyTrafficSource({
      referrer: params.referrer,
      utmSource: params.utmSource,
      userAgent: params.userAgent,
      rawPathWithQuery: params.rawPath,
    });
    const device = classifyDevice(params.userAgent);

    const existingSessionSource = this.data!.liveSessions[visitorHash]?.source;
    const existingDailySource = bucket.liveVisitorSources![visitorHash];
    const priorKnownSource = existingDailySource || existingSessionSource;

    // Sticky attribution: keep a visitor's original campaign/referrer source across internal pageviews
    const effectiveSource: TrafficSourceKey =
      classifiedSource !== 'Direct'
        ? classifiedSource
        : priorKnownSource && priorKnownSource !== 'Direct'
          ? priorKnownSource
          : 'Direct';

    bucket.livePageViews = (bucket.livePageViews || 0) + 1;
    const isNewDailyVisitor = !bucket.liveVisitorHashes.includes(visitorHash);
    if (isNewDailyVisitor) {
      bucket.liveVisitorHashes.push(visitorHash);
      bucket.liveUniqueCount = Math.max(bucket.liveUniqueCount || 0, bucket.liveVisitorHashes.length);
      bucket.sources[effectiveSource] = (bucket.sources[effectiveSource] || 0) + 1;
      bucket.devices[device] = (bucket.devices[device] || 0) + 1;
      bucket.liveVisitorSources![visitorHash] = effectiveSource;
    } else if (
      existingDailySource === 'Direct' &&
      effectiveSource !== 'Direct'
    ) {
      // Upgrade visitor's same-day Direct attribution when a campaign click arrives later in the session
      bucket.sources.Direct = Math.max(0, (bucket.sources.Direct || 0) - 1);
      bucket.sources[effectiveSource] = (bucket.sources[effectiveSource] || 0) + 1;
      bucket.liveVisitorSources![visitorHash] = effectiveSource;
    }

    bucket.paths[normalized.path] = (bucket.paths[normalized.path] || 0) + 1;
    if (Object.keys(bucket.paths).length > MAX_DAILY_PATHS + 30) {
      bucket.paths = trimTopPaths(bucket.paths, MAX_DAILY_PATHS);
    }

    bucket.routeTypes[normalized.routeType] = (bucket.routeTypes[normalized.routeType] || 0) + 1;
    bucket.lastUpdatedAt = now.toISOString();

    this.data!.liveSessions[visitorHash] = {
      visitorHash,
      lastSeenMs: nowMs,
      path: normalized.path,
      source: effectiveSource,
      device,
    };

    this.save();

    return {
      recorded: true,
      dateKey,
      onlineNow: Object.keys(this.data!.liveSessions).length,
    };
  }

  importNginxLogs(params: {
    rawText: string;
    sourceName?: string;
    mode?: 'merge' | 'replace_imported';
    skipAfterLiveStart?: boolean;
  }): LogImportHistoryEntry {
    this.loadIfNeeded();
    const mode = params.mode || 'merge';
    const skipAfterLiveStart = params.skipAfterLiveStart ?? true;

    if (mode === 'replace_imported') {
      this.resetImportedBucketsInternal();
    }

    const parsed = parseNginxAccessLog(params.rawText);
    const trackerStartMs = Date.parse(this.data!.trackerStartedAt || '') || Date.now();
    const hasLiveTraffic = Object.values(this.data!.daily || {}).some((b) => (b.livePageViews || 0) > 0);
    let acceptedHits = 0;
    let skippedDuplicates = 0;

    // Cache per-day sets in memory for fast O(1) deduplication across large log files.
    const dayVisitorSets = new Map<string, Set<string>>();
    const dayHitSets = new Map<string, Set<string>>();

    for (const hit of parsed.hits) {
      if (skipAfterLiveStart && hasLiveTraffic && hit.timestampMs >= trackerStartMs) {
        skippedDuplicates++;
        continue;
      }
      const bucket = this.getOrCreateBucket(hit.dateKey);

      let hitSet = dayHitSets.get(hit.dateKey);
      if (!hitSet) {
        hitSet = new Set(bucket.importedHitHashes || []);
        dayHitSets.set(hit.dateKey, hitSet);
      }
      if (hitSet.has(hit.hitHash)) {
        skippedDuplicates++;
        continue;
      }
      hitSet.add(hit.hitHash);

      let visitorSet = dayVisitorSets.get(hit.dateKey);
      if (!visitorSet) {
        visitorSet = new Set(bucket.importedVisitorHashes || []);
        dayVisitorSets.set(hit.dateKey, visitorSet);
      }

      const isNewImportedVisitor = !visitorSet.has(hit.visitorHash);
      const prevImportedSource = bucket.importedVisitorSources![hit.visitorHash];
      if (isNewImportedVisitor) {
        visitorSet.add(hit.visitorHash);
        bucket.importedSources![hit.source] = (bucket.importedSources![hit.source] || 0) + 1;
        bucket.importedDevices![hit.device] = (bucket.importedDevices![hit.device] || 0) + 1;
        bucket.importedVisitorSources![hit.visitorHash] = hit.source;
      } else if (prevImportedSource === 'Direct' && hit.source !== 'Direct') {
        bucket.importedSources!.Direct = Math.max(0, (bucket.importedSources!.Direct || 0) - 1);
        bucket.importedSources![hit.source] = (bucket.importedSources![hit.source] || 0) + 1;
        bucket.importedVisitorSources![hit.visitorHash] = hit.source;
      }

      bucket.importedPageViews = (bucket.importedPageViews || 0) + 1;
      bucket.importedPaths![hit.path] = (bucket.importedPaths![hit.path] || 0) + 1;
      bucket.importedRouteTypes![hit.routeType] = (bucket.importedRouteTypes![hit.routeType] || 0) + 1;
      bucket.hasImportedData = true;
      bucket.lastUpdatedAt = new Date().toISOString();
      acceptedHits++;
    }

    for (const [dateKey, visitorSet] of dayVisitorSets.entries()) {
      const bucket = this.getOrCreateBucket(dateKey);
      bucket.importedVisitorHashes = Array.from(visitorSet);
      bucket.importedUniqueCount = Math.max(
        bucket.importedUniqueCount || 0,
        bucket.importedVisitorHashes.length
      );
      const hitSet = dayHitSets.get(dateKey);
      if (hitSet) {
        bucket.importedHitHashes = Array.from(hitSet);
      }
      bucket.importedPaths = trimTopPaths(bucket.importedPaths || {}, MAX_DAILY_PATHS);
    }

    const entry: LogImportHistoryEntry = {
      id: 'imp_' + crypto.randomUUID().replace(/-/g, '').slice(0, 10),
      importedAt: new Date().toISOString(),
      sourceName: (params.sourceName || 'vps-nginx-access.log').slice(0, 120),
      linesScanned: parsed.linesScanned,
      acceptedHits,
      skippedBots: parsed.skippedBots,
      skippedAssets: parsed.skippedAssets,
      skippedDuplicates,
      dateFrom: parsed.dateFrom,
      dateTo: parsed.dateTo,
    };

    this.data!.importHistory.unshift(entry);
    this.data!.importHistory = this.data!.importHistory.slice(0, MAX_IMPORT_HISTORY);

    const nowMs = Date.now();
    this.pruneExpiredState(nowMs, getIstDateKey(new Date(nowMs)));
    this.save();

    return entry;
  }

  private resetImportedBucketsInternal(): void {
    for (const [dateKey, bucket] of Object.entries(this.data!.daily)) {
      bucket.importedPageViews = 0;
      bucket.importedUniqueCount = 0;
      bucket.importedVisitorHashes = [];
      bucket.importedVisitorSources = {};
      bucket.importedHitHashes = [];
      bucket.importedPaths = {};
      bucket.importedSources = emptySourcesMap();
      bucket.importedDevices = emptyDevicesMap();
      bucket.importedRouteTypes = emptyRouteTypesMap();
      bucket.hasImportedData = false;

      if ((bucket.livePageViews || 0) === 0 && (bucket.liveUniqueCount || 0) === 0) {
        delete this.data!.daily[dateKey];
      }
    }
    this.data!.importHistory = [];
  }

  clearImportedData(): void {
    this.loadIfNeeded();
    this.resetImportedBucketsInternal();
    this.save();
  }

  private getBucketTotals(bucket?: DailyTrafficBucket) {
    if (!bucket) {
      return {
        uniqueVisitors: 0,
        pageViews: 0,
        storefrontViews: 0,
        invitationViews: 0,
        hasImportedData: false,
        hasLiveData: false,
      };
    }

    const liveUniques = Math.max(
      bucket.liveUniqueCount || 0,
      bucket.liveVisitorHashes?.length || 0
    );
    const importedUniques = Math.max(
      bucket.importedUniqueCount || 0,
      bucket.importedVisitorHashes?.length || 0
    );
    const uniqueVisitors = liveUniques + importedUniques;
    const pageViews = (bucket.livePageViews || 0) + (bucket.importedPageViews || 0);
    const storefrontViews =
      (bucket.routeTypes?.storefront || 0) + (bucket.importedRouteTypes?.storefront || 0);
    const invitationViews =
      (bucket.routeTypes?.invitation || 0) + (bucket.importedRouteTypes?.invitation || 0);

    return {
      uniqueVisitors,
      pageViews,
      storefrontViews,
      invitationViews,
      hasImportedData: Boolean(bucket.hasImportedData || (bucket.importedPageViews || 0) > 0),
      hasLiveData: (bucket.livePageViews || 0) > 0,
    };
  }

  getSummary(): TrafficAnalyticsSummary {
    this.loadIfNeeded();
    const nowMs = Date.now();
    const todayDate = getIstDateKey(new Date(nowMs));
    const yesterdayDate = shiftIstDateKey(todayDate, -1);

    if (this.pruneExpiredState(nowMs, todayDate)) {
      this.save();
    }

    const daily = this.data!.daily || {};
    const todayTotals = this.getBucketTotals(daily[todayDate]);
    const yesterdayTotals = this.getBucketTotals(daily[yesterdayDate]);

    const dailySeries30d: DailyTrafficSeriesPoint[] = [];
    for (let offset = -29; offset <= 0; offset++) {
      const key = shiftIstDateKey(todayDate, offset);
      const t = this.getBucketTotals(daily[key]);
      dailySeries30d.push({
        date: key,
        label: formatShortIstLabel(key),
        uniqueVisitors: t.uniqueVisitors,
        pageViews: t.pageViews,
        storefrontViews: t.storefrontViews,
        invitationViews: t.invitationViews,
        hasImportedData: t.hasImportedData,
        hasLiveData: t.hasLiveData,
      });
    }

    const last7Points = dailySeries30d.slice(-7);
    const last7Days = {
      uniqueVisitors: last7Points.reduce((s, p) => s + p.uniqueVisitors, 0),
      pageViews: last7Points.reduce((s, p) => s + p.pageViews, 0),
    };
    const last30Days = {
      uniqueVisitors: dailySeries30d.reduce((s, p) => s + p.uniqueVisitors, 0),
      pageViews: dailySeries30d.reduce((s, p) => s + p.pageViews, 0),
    };

    const allBuckets = Object.values(daily);
    const pathTotals = new Map<string, number>();
    const sourceTotals = emptySourcesMap();
    const deviceTotals = emptyDevicesMap();
    let allUnique = 0;
    let allPageViews = 0;
    let allStorefront = 0;
    let allInvitation = 0;
    let importedDaysCount = 0;

    for (const bucket of allBuckets) {
      const t = this.getBucketTotals(bucket);
      allUnique += t.uniqueVisitors;
      allPageViews += t.pageViews;
      allStorefront += t.storefrontViews;
      allInvitation += t.invitationViews;
      if (t.hasImportedData) importedDaysCount++;

      for (const [p, count] of Object.entries(bucket.paths || {})) {
        pathTotals.set(p, (pathTotals.get(p) || 0) + count);
      }
      for (const [p, count] of Object.entries(bucket.importedPaths || {})) {
        pathTotals.set(p, (pathTotals.get(p) || 0) + count);
      }

      for (const key of Object.keys(sourceTotals) as TrafficSourceKey[]) {
        sourceTotals[key] += (bucket.sources?.[key] || 0) + (bucket.importedSources?.[key] || 0);
      }

      for (const key of Object.keys(deviceTotals) as DeviceCategory[]) {
        deviceTotals[key] += (bucket.devices?.[key] || 0) + (bucket.importedDevices?.[key] || 0);
      }
    }

    const topPages = Array.from(pathTotals.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 12)
      .map(([p, views]) => ({
        path: p,
        views,
        routeType: (p.toLowerCase().startsWith('/invite') ? 'invitation' : 'storefront') as RouteCategory,
      }));

    const totalSourcesCount = Object.values(sourceTotals).reduce((a, b) => a + b, 0) || 1;
    const sources = (Object.entries(sourceTotals) as Array<[TrafficSourceKey, number]>)
      .map(([source, count]) => ({
        source,
        count,
        percent: Math.round((count / totalSourcesCount) * 1000) / 10,
      }))
      .sort((a, b) => b.count - a.count);

    const totalDevicesCount = Object.values(deviceTotals).reduce((a, b) => a + b, 0) || 1;
    const devices = (Object.entries(deviceTotals) as Array<[DeviceCategory, number]>)
      .map(([device, count]) => ({
        device,
        count,
        percent: Math.round((count / totalDevicesCount) * 1000) / 10,
      }))
      .sort((a, b) => b.count - a.count);

    return {
      trackerStartedAt: this.data!.trackerStartedAt,
      onlineNow: Object.keys(this.data!.liveSessions || {}).length,
      todayDate,
      today: {
        uniqueVisitors: todayTotals.uniqueVisitors,
        pageViews: todayTotals.pageViews,
        storefrontViews: todayTotals.storefrontViews,
        invitationViews: todayTotals.invitationViews,
      },
      yesterday: {
        uniqueVisitors: yesterdayTotals.uniqueVisitors,
        pageViews: yesterdayTotals.pageViews,
      },
      last7Days,
      last30Days,
      allTime: {
        uniqueVisitors: allUnique,
        pageViews: allPageViews,
        storefrontViews: allStorefront,
        invitationViews: allInvitation,
        importedDaysCount,
        totalDaysTracked: allBuckets.length,
      },
      dailySeries30d,
      topPages,
      sources,
      devices,
      importHistory: [...(this.data!.importHistory || [])],
    };
  }
}

export const trafficStore = new TrafficAnalyticsStore();
