export type TrafficSourceKey =
  | 'Direct'
  | 'Google'
  | 'Instagram / Meta'
  | 'WhatsApp'
  | 'Android App'
  | 'Referral';

export type DeviceCategory = 'mobile' | 'desktop' | 'tablet';
export type RouteCategory = 'storefront' | 'invitation';

export interface DailyTrafficBucket {
  date: string; // YYYY-MM-DD in Asia/Kolkata (IST)
  livePageViews: number;
  liveUniqueCount: number;
  liveVisitorHashes: string[];
  /** Tracks each daily live visitor's attributed source so multi-page visits don't inflate Direct */
  liveVisitorSources?: Record<string, TrafficSourceKey>;
  importedPageViews: number;
  importedUniqueCount: number;
  importedVisitorHashes: string[];
  /** Tracks each daily imported visitor's attributed source for accurate visitor-level attribution */
  importedVisitorSources?: Record<string, TrafficSourceKey>;
  /** Deduplication hashes of imported Nginx hits for overlapping log uploads */
  importedHitHashes?: string[];
  paths: Record<string, number>;
  importedPaths?: Record<string, number>;
  sources: Record<TrafficSourceKey, number>;
  importedSources?: Record<TrafficSourceKey, number>;
  devices: Record<DeviceCategory, number>;
  importedDevices?: Record<DeviceCategory, number>;
  routeTypes: Record<RouteCategory, number>;
  importedRouteTypes?: Record<RouteCategory, number>;
  hasImportedData?: boolean;
  lastUpdatedAt: string;
}

export interface LiveSessionEntry {
  visitorHash: string;
  lastSeenMs: number;
  path: string;
  source: TrafficSourceKey;
  device: DeviceCategory;
}

export interface LogImportHistoryEntry {
  id: string;
  importedAt: string;
  sourceName: string;
  linesScanned: number;
  acceptedHits: number;
  skippedBots: number;
  skippedAssets: number;
  skippedDuplicates: number;
  dateFrom: string | null;
  dateTo: string | null;
}

export interface TrafficAnalyticsStoreData {
  version: number;
  trackerStartedAt: string;
  daily: Record<string, DailyTrafficBucket>;
  liveSessions: Record<string, LiveSessionEntry>;
  importHistory: LogImportHistoryEntry[];
}

export interface DailyTrafficSeriesPoint {
  date: string;
  label: string;
  uniqueVisitors: number;
  pageViews: number;
  storefrontViews: number;
  invitationViews: number;
  hasImportedData: boolean;
  hasLiveData: boolean;
}

export interface TrafficAnalyticsSummary {
  trackerStartedAt: string;
  onlineNow: number;
  todayDate: string;
  today: {
    uniqueVisitors: number;
    pageViews: number;
    storefrontViews: number;
    invitationViews: number;
  };
  yesterday: {
    uniqueVisitors: number;
    pageViews: number;
  };
  last7Days: {
    uniqueVisitors: number;
    pageViews: number;
  };
  last30Days: {
    uniqueVisitors: number;
    pageViews: number;
  };
  allTime: {
    uniqueVisitors: number;
    pageViews: number;
    storefrontViews: number;
    invitationViews: number;
    importedDaysCount: number;
    totalDaysTracked: number;
  };
  dailySeries30d: DailyTrafficSeriesPoint[];
  topPages: Array<{ path: string; views: number; routeType: RouteCategory }>;
  sources: Array<{ source: TrafficSourceKey; count: number; percent: number }>;
  devices: Array<{ device: DeviceCategory; count: number; percent: number }>;
  importHistory: LogImportHistoryEntry[];
}
