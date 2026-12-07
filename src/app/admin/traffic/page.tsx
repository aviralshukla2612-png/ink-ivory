'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Activity, AlertCircle, RefreshCw } from 'lucide-react';
import { WebsiteTrafficAnalyticsPanel } from '@/components/admin/WebsiteTrafficAnalyticsPanel';
import type { TrafficAnalyticsSummary } from '@/lib/analytics/traffic-types';

export default function AdminTrafficPage() {
  const [analytics, setAnalytics] = useState<TrafficAnalyticsSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [lastUpdatedAt, setLastUpdatedAt] = useState<string>('');

  const fetchTraffic = useCallback(async (isBackground = false) => {
    if (isBackground) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    setError('');

    try {
      const res = await fetch('/api/admin/analytics/import', {
        credentials: 'include',
        cache: 'no-store',
      });
      const data = await res.json();
      if (!res.ok || !data?.success) {
        setError(data?.error || 'Unable to load website traffic analytics.');
        return;
      }
      setAnalytics(data.analytics || null);
      setLastUpdatedAt(new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
    } catch (err: any) {
      setError(err?.message || 'Network error while loading website traffic.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchTraffic(false);
    const interval = setInterval(() => fetchTraffic(true), 30000);
    return () => clearInterval(interval);
  }, [fetchTraffic]);

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Top Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-2 border-b border-[#EAD8C8]">
        <div>
          <div className="flex items-center gap-2 mb-1.5 flex-wrap">
            <span className="text-[11px] font-mono tracking-wider uppercase px-2.5 py-0.5 rounded-full bg-[#FAF5EE] text-[#8C6D3B] border border-[#EAD8C8] font-semibold inline-flex items-center gap-1.5">
              <Activity className="w-3 h-3 text-emerald-600" />
              FIRST-PARTY ANALYTICS • SITE VISITS &amp; VPS NGINX LOGS
            </span>
            {lastUpdatedAt && (
              <span className="text-[11px] font-mono text-[#705E55]">
                Synced {lastUpdatedAt}
              </span>
            )}
          </div>
          <h1 className="text-2xl lg:text-3xl font-serif font-bold text-[#1F1916] tracking-tight">
            Website Traffic &amp; Visitors
          </h1>
          <p className="text-xs text-[#705E55] mt-1">
            Real-time storefront &amp; invitation page visits combined with imported VPS Nginx access logs (auto-refreshes every 30s).
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => fetchTraffic(true)}
            disabled={loading || refreshing}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white border border-[#EAD8C8] hover:border-[#8C6D3B] text-xs font-semibold text-[#1F1916] transition shadow-2xs disabled:opacity-50 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin text-[#7D1935]' : ''}`} />
            <span>{refreshing ? 'Refreshing...' : 'Refresh Data'}</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-xs text-red-700 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {loading && !analytics ? (
        <div className="bg-white/95 rounded-2xl border border-[#EAD8C8] p-12 flex flex-col items-center justify-center gap-3">
          <div className="w-8 h-8 rounded-full border-2 border-[#7D1935] border-t-transparent animate-spin" />
          <p className="text-xs text-[#705E55] font-medium">Loading daily website traffic...</p>
        </div>
      ) : (
        <WebsiteTrafficAnalyticsPanel
          analytics={analytics}
          onAnalyticsUpdated={(next) => setAnalytics(next)}
        />
      )}
    </div>
  );
}
