'use client';

import React, { useMemo, useRef, useState } from 'react';
import {
  Activity,
  BarChart3,
  CheckCircle2,
  Copy,
  Eye,
  FileUp,
  Globe,
  Monitor,
  Smartphone,
  Sparkles,
  Tablet,
  Trash2,
  Upload,
  Users,
  X,
} from 'lucide-react';
import type {
  LogImportHistoryEntry,
  TrafficAnalyticsSummary,
} from '@/lib/analytics/traffic-types';

interface Props {
  analytics: TrafficAnalyticsSummary | null;
  onAnalyticsUpdated: (next: TrafficAnalyticsSummary) => void;
}

const VPS_LOG_COMMAND =
  `sudo zcat -f /var/log/nginx/access.log* | grep -E '"GET /([^ ]*) HTTP/[0-9.]+" (200|304) ' | grep -viE '"GET /(_next|api|images|assets|uploads|audio|music|fonts|admin)/|\\.(js|css|png|jpg|jpeg|webp|gif|svg|ico|woff2?|mp3|mp4|json|xml|txt|map)(\\?| )|_rsc=' | gzip -9 > /tmp/yam-visits.log.gz && ls -lh /tmp/yam-visits.log.gz`;

export function WebsiteTrafficAnalyticsPanel({ analytics, onAnalyticsUpdated }: Props) {
  const [rangeDays, setRangeDays] = useState<7 | 14 | 30>(14);
  const [chartMetric, setChartMetric] = useState<'uniqueVisitors' | 'pageViews'>('uniqueVisitors');
  const [showImportModal, setShowImportModal] = useState(false);

  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [pastedLogText, setPastedLogText] = useState('');
  const [importMode, setImportMode] = useState<'merge' | 'replace_imported'>('merge');
  const [skipAfterLiveStart, setSkipAfterLiveStart] = useState(true);
  const [importing, setImporting] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [importError, setImportError] = useState('');
  const [importResults, setImportResults] = useState<LogImportHistoryEntry[] | null>(null);
  const [copiedCmd, setCopiedCmd] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const chartPoints = useMemo(() => {
    const all = analytics?.dailySeries30d || [];
    return all.slice(-rangeDays);
  }, [analytics, rangeDays]);

  const maxBarValue = useMemo(() => {
    let max = 1;
    for (const p of chartPoints) {
      const v = chartMetric === 'uniqueVisitors' ? p.uniqueVisitors : p.pageViews;
      if (v > max) max = v;
    }
    return max;
  }, [chartPoints, chartMetric]);

  const handleCopyCommand = async () => {
    try {
      await navigator.clipboard.writeText(VPS_LOG_COMMAND);
      setCopiedCmd(true);
      setTimeout(() => setCopiedCmd(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleImportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setImportError('');
    setImportResults(null);

    if (selectedFiles.length === 0 && !pastedLogText.trim()) {
      setImportError('Upload at least one Nginx access.log (.log / .txt / .gz) or paste log lines below.');
      return;
    }

    setImporting(true);
    try {
      let res: Response;
      if (selectedFiles.length > 0) {
        const fd = new FormData();
        fd.append('mode', importMode);
        fd.append('skipAfterLiveStart', String(skipAfterLiveStart));
        for (const f of selectedFiles) {
          fd.append('files', f);
        }
        if (pastedLogText.trim()) {
          fd.append('logText', pastedLogText.trim());
        }
        res = await fetch('/api/admin/analytics/import', {
          method: 'POST',
          credentials: 'include',
          body: fd,
        });
      } else {
        res = await fetch('/api/admin/analytics/import', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({
            logText: pastedLogText,
            sourceName: 'pasted-nginx.log',
            mode: importMode,
            skipAfterLiveStart,
          }),
        });
      }

      const data = await res.json();
      if (!res.ok || !data.success) {
        setImportError(data?.error || 'Failed to import Nginx logs.');
        return;
      }

      setImportResults(data.imports || []);
      if (data.analytics) {
        onAnalyticsUpdated(data.analytics);
      }
      setSelectedFiles([]);
      setPastedLogText('');
      if (fileInputRef.current) fileInputRef.current.value = '';
    } catch (err: any) {
      setImportError(err?.message || 'Network error while importing logs.');
    } finally {
      setImporting(false);
    }
  };

  const handleClearImported = async () => {
    setClearing(true);
    setImportError('');
    try {
      const res = await fetch('/api/admin/analytics/import', {
        method: 'DELETE',
        credentials: 'include',
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setImportError(data?.error || 'Failed to clear imported history.');
        return;
      }
      setImportResults(null);
      if (data.analytics) {
        onAnalyticsUpdated(data.analytics);
      }
    } catch (err: any) {
      setImportError(err?.message || 'Failed to reset imported logs.');
    } finally {
      setClearing(false);
    }
  };

  const today = analytics?.today || {
    uniqueVisitors: 0,
    pageViews: 0,
    storefrontViews: 0,
    invitationViews: 0,
  };
  const yesterday = analytics?.yesterday || { uniqueVisitors: 0, pageViews: 0 };
  const last7 = analytics?.last7Days || { uniqueVisitors: 0, pageViews: 0 };
  const last30 = analytics?.last30Days || { uniqueVisitors: 0, pageViews: 0 };
  const allTime = analytics?.allTime || {
    uniqueVisitors: 0,
    pageViews: 0,
    storefrontViews: 0,
    invitationViews: 0,
    importedDaysCount: 0,
    totalDaysTracked: 0,
  };

  return (
    <section
      id="website-traffic-section"
      className="bg-white/95 backdrop-blur-xs rounded-2xl border border-[#EAD8C8] shadow-xs p-5 space-y-5"
    >
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-[#EAD8C8]/70 pb-3.5">
        <div className="space-y-0.5">
          <div className="flex items-center gap-2 flex-wrap">
            <h2 className="font-serif italic font-bold text-lg text-[#171412]">
              Website Visitors & Live Traffic
            </h2>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-[11px] font-semibold text-emerald-700">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
              </span>
              <span>{analytics?.onlineNow ?? 0} Online Now</span>
            </span>
            {allTime.importedDaysCount > 0 && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#FAF5EE] border border-[#EAD8C8] text-[10px] font-semibold text-[#8C6D3B]">
                <Sparkles className="w-3 h-3" />
                {allTime.importedDaysCount}d VPS History Backfilled
              </span>
            )}
          </div>
          <p className="text-xs text-[#705E55]">
            First-party unique visitors & pageviews across youaremine.online (bots and /admin excluded).
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => {
              setImportError('');
              setShowImportModal(true);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#7D1935] hover:bg-[#54152B] text-white text-xs font-semibold transition shadow-2xs cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Import VPS History</span>
          </button>
        </div>
      </div>

      {/* 4 Traffic Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="rounded-xl bg-[#FAF5EE]/80 border border-[#EAD8C8] p-4 space-y-1.5">
          <div className="flex items-center justify-between text-xs font-semibold text-[#705E55]">
            <span>Active Right Now</span>
            <Activity className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="font-serif text-2xl font-bold text-[#171412]">
            {(analytics?.onlineNow ?? 0).toLocaleString('en-IN')}
          </div>
          <div className="text-[11px] text-[#705E55]">
            Visitors active in the last 5 minutes
          </div>
        </div>

        <div className="rounded-xl bg-[#FAF5EE]/80 border border-[#EAD8C8] p-4 space-y-1.5">
          <div className="flex items-center justify-between text-xs font-semibold text-[#705E55]">
            <span>Today ({analytics?.todayDate || 'IST'})</span>
            <Users className="w-4 h-4 text-[#7D1935]" />
          </div>
          <div className="font-serif text-2xl font-bold text-[#171412]">
            {today.uniqueVisitors.toLocaleString('en-IN')}{' '}
            <span className="text-xs font-sans font-medium text-[#705E55]">unique</span>
          </div>
          <div className="text-[11px] text-[#705E55]">
            {today.pageViews.toLocaleString('en-IN')} page views • Yesterday:{' '}
            {yesterday.uniqueVisitors.toLocaleString('en-IN')}
          </div>
        </div>

        <div className="rounded-xl bg-[#FAF5EE]/80 border border-[#EAD8C8] p-4 space-y-1.5">
          <div className="flex items-center justify-between text-xs font-semibold text-[#705E55]">
            <span>Last 7 / 30 Days</span>
            <BarChart3 className="w-4 h-4 text-[#8C6D3B]" />
          </div>
          <div className="font-serif text-2xl font-bold text-[#171412]">
            {last30.uniqueVisitors.toLocaleString('en-IN')}{' '}
            <span className="text-xs font-sans font-medium text-[#705E55]">(30d)</span>
          </div>
          <div className="text-[11px] text-[#705E55]">
            Last 7d: {last7.uniqueVisitors.toLocaleString('en-IN')} unique ({last7.pageViews.toLocaleString('en-IN')} views)
          </div>
        </div>

        <div className="rounded-xl bg-[#FAF5EE]/80 border border-[#EAD8C8] p-4 space-y-1.5">
          <div className="flex items-center justify-between text-xs font-semibold text-[#705E55]">
            <span>All-Time Tracked</span>
            <Globe className="w-4 h-4 text-[#6941C6]" />
          </div>
          <div className="font-serif text-2xl font-bold text-[#171412]">
            {allTime.uniqueVisitors.toLocaleString('en-IN')}{' '}
            <span className="text-xs font-sans font-medium text-[#705E55]">visitors</span>
          </div>
          <div className="text-[11px] text-[#705E55]">
            {allTime.storefrontViews.toLocaleString('en-IN')} storefront •{' '}
            {allTime.invitationViews.toLocaleString('en-IN')} invite cards
          </div>
        </div>
      </div>

      {/* Chart + Top Pages + Sources */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Daily Traffic Bar Chart */}
        <div className="lg:col-span-7 rounded-xl border border-[#EAD8C8] p-4 space-y-3">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <h3 className="text-xs font-bold text-[#171412] flex items-center gap-1.5">
              <Eye className="w-3.5 h-3.5 text-[#7D1935]" />
              <span>Daily Website Traffic</span>
            </h3>

            <div className="flex items-center gap-2">
              <div className="flex items-center p-0.5 rounded-full bg-[#FAF5EE] border border-[#EAD8C8]">
                {([
                  { key: 'uniqueVisitors', label: 'Visitors' },
                  { key: 'pageViews', label: 'Views' },
                ] as const).map((opt) => (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => setChartMetric(opt.key)}
                    className={`px-2.5 py-0.5 text-[11px] font-semibold rounded-full transition cursor-pointer ${
                      chartMetric === opt.key
                        ? 'bg-[#7D1935] text-white'
                        : 'text-[#705E55] hover:text-[#171412]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              <div className="flex items-center p-0.5 rounded-full bg-[#FAF5EE] border border-[#EAD8C8]">
                {([7, 14, 30] as const).map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setRangeDays(d)}
                    className={`px-2 py-0.5 text-[11px] font-semibold rounded-full transition cursor-pointer ${
                      rangeDays === d
                        ? 'bg-[#8C6D3B] text-white'
                        : 'text-[#705E55] hover:text-[#171412]'
                    }`}
                  >
                    {d}d
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="h-44 flex items-end gap-1 sm:gap-1.5 pt-6 pb-6 border-b border-[#EAD8C8]">
            {chartPoints.map((pt, idx) => {
              const val = chartMetric === 'uniqueVisitors' ? pt.uniqueVisitors : pt.pageViews;
              const pct = val > 0 ? Math.max(6, Math.round((val / maxBarValue) * 100)) : 2;
              const showLabel =
                rangeDays <= 14 || idx % 5 === 0 || idx === chartPoints.length - 1;

              return (
                <div
                  key={pt.date}
                  className="relative flex-1 h-full flex flex-col justify-end items-center group"
                >
                  {/* Hover Tooltip */}
                  <div className="absolute bottom-full mb-1 hidden group-hover:flex flex-col bg-[#171412] text-white text-[10px] py-1.5 px-2.5 rounded-lg shadow-lg pointer-events-none z-20 whitespace-nowrap">
                    <span className="font-bold">{pt.date}</span>
                    <span>Unique Visitors: {pt.uniqueVisitors.toLocaleString('en-IN')}</span>
                    <span>Page Views: {pt.pageViews.toLocaleString('en-IN')}</span>
                    {pt.hasImportedData && (
                      <span className="text-amber-300">Includes VPS Nginx log</span>
                    )}
                  </div>

                  <div
                    style={{ height: `${pct}%` }}
                    className={`w-full max-w-[20px] rounded-t-xs transition-all ${
                      val === 0
                        ? 'bg-[#EAD8C8]/50'
                        : pt.hasImportedData && !pt.hasLiveData
                        ? 'bg-[#8C6D3B] hover:bg-[#70562D]'
                        : 'bg-[#7D1935] hover:bg-[#54152B]'
                    }`}
                  />

                  {showLabel && (
                    <span className="absolute -bottom-5 text-[9px] text-[#705E55] whitespace-nowrap">
                      {pt.label}
                    </span>
                  )}
                </div>
              );
            })}
          </div>

          <div className="flex items-center justify-between text-[11px] text-[#705E55]">
            <div className="flex items-center gap-3">
              <span className="inline-flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-xs bg-[#7D1935] inline-block" /> Live Site Tracker
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-xs bg-[#8C6D3B] inline-block" /> VPS Nginx Import
              </span>
            </div>
            <span>IST (Asia/Kolkata)</span>
          </div>
        </div>

        {/* Right: Top Pages + Sources & Devices */}
        <div className="lg:col-span-5 grid grid-cols-1 gap-4">
          {/* Top Visited Pages */}
          <div className="rounded-xl border border-[#EAD8C8] p-4 space-y-2.5">
            <h3 className="text-xs font-bold text-[#171412]">Most Visited Pages</h3>
            <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
              {(analytics?.topPages || []).length === 0 ? (
                <p className="text-xs text-[#8C6D3B]/80 italic py-3">
                  No visits recorded yet. Live visits appear here automatically, or import VPS Nginx logs.
                </p>
              ) : (
                analytics!.topPages.slice(0, 7).map((pg) => (
                  <div
                    key={pg.path}
                    className="flex items-center justify-between gap-2 text-xs py-1 border-b border-[#EAD8C8]/40 last:border-b-0"
                  >
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span
                        className={`px-1.5 py-0.5 rounded text-[9px] font-semibold shrink-0 ${
                          pg.routeType === 'invitation'
                            ? 'bg-purple-50 text-purple-700 border border-purple-200'
                            : 'bg-[#FAF5EE] text-[#8C6D3B] border border-[#EAD8C8]'
                        }`}
                      >
                        {pg.routeType === 'invitation' ? 'Invite' : 'Site'}
                      </span>
                      <span className="font-mono text-[11px] text-[#171412] truncate" title={pg.path}>
                        {pg.path}
                      </span>
                    </div>
                    <span className="font-bold text-[#171412] shrink-0">
                      {pg.views.toLocaleString('en-IN')}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Sources + Devices */}
          <div className="rounded-xl border border-[#EAD8C8] p-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <h3 className="text-xs font-bold text-[#171412]">Traffic Sources</h3>
              <div className="space-y-1.5">
                {(analytics?.sources || []).slice(0, 5).map((src) => (
                  <div key={src.source} className="space-y-0.5">
                    <div className="flex justify-between text-[11px]">
                      <span className="text-[#705E55] truncate">{src.source}</span>
                      <span className="font-semibold text-[#171412]">
                        {src.count > 0 ? `${src.percent}%` : '0%'}
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-[#FAF5EE] overflow-hidden">
                      <div
                        style={{ width: `${src.count > 0 ? Math.max(4, src.percent) : 0}%` }}
                        className="h-full bg-[#7D1935] rounded-full"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <h3 className="text-xs font-bold text-[#171412]">Devices</h3>
              <div className="space-y-2">
                {(analytics?.devices || []).map((dev) => {
                  const Icon =
                    dev.device === 'mobile'
                      ? Smartphone
                      : dev.device === 'tablet'
                      ? Tablet
                      : Monitor;
                  return (
                    <div
                      key={dev.device}
                      className="flex items-center justify-between text-xs py-1 px-2.5 rounded-lg bg-[#FAF5EE]/70 border border-[#EAD8C8]/60"
                    >
                      <span className="flex items-center gap-1.5 capitalize text-[#705E55]">
                        <Icon className="w-3.5 h-3.5 text-[#8C6D3B]" />
                        {dev.device}
                      </span>
                      <span className="font-bold text-[#171412]">
                        {dev.count > 0 ? `${dev.percent}%` : '0%'}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Import VPS Nginx Logs Modal */}
      {showImportModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-[#EAD8C8] shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6 space-y-4">
            <div className="flex items-start justify-between gap-3 border-b border-[#EAD8C8] pb-3">
              <div>
                <h3 className="font-serif italic text-xl font-bold text-[#171412]">
                  Import Previous Traffic from VPS Nginx Logs
                </h3>
                <p className="text-xs text-[#705E55] mt-0.5">
                  Supports `.log`, `.txt`, and compressed `.gz` Nginx access logs. Bots, static assets, and Next.js `_rsc` prefetches are filtered out automatically.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowImportModal(false)}
                className="p-1.5 rounded-lg hover:bg-[#FAF5EE] text-[#705E55] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* VPS SSH Command Helper */}
            <div className="rounded-xl bg-[#FAF5EE] border border-[#EAD8C8] p-3.5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-[#7D1935]">
                  Step 1 — Export Nginx access logs on your Hostinger VPS
                </span>
                <button
                  type="button"
                  onClick={handleCopyCommand}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white border border-[#EAD8C8] text-[10px] font-semibold text-[#171412] hover:bg-[#FAF5EE] cursor-pointer"
                >
                  <Copy className="w-3 h-3" />
                  {copiedCmd ? 'Copied!' : 'Copy SSH Command'}
                </button>
              </div>
              <pre className="text-[11px] font-mono bg-[#171412] text-amber-100 rounded-lg p-2.5 overflow-x-auto">
                {VPS_LOG_COMMAND}
              </pre>
              <p className="text-[11px] text-[#705E55]">
                Or upload `/var/log/nginx/access.log`, `access.log.1`, and `.gz` files directly below.
              </p>
            </div>

            <form onSubmit={handleImportSubmit} className="space-y-4">
              {/* File Picker */}
              <div>
                <label className="block text-xs font-semibold text-[#171412] mb-1.5">
                  Upload Nginx Log File(s) (`.log`, `.txt`, `.gz`)
                </label>
                <label className="flex flex-col items-center justify-center gap-1.5 border-2 border-dashed border-[#EAD8C8] hover:border-[#7D1935]/50 rounded-xl p-4 bg-[#FAF5EE]/40 cursor-pointer transition">
                  <FileUp className="w-5 h-5 text-[#7D1935]" />
                  <span className="text-xs font-medium text-[#171412]">
                    {selectedFiles.length > 0
                      ? `${selectedFiles.length} file(s) selected: ${selectedFiles.map((f) => f.name).join(', ')}`
                      : 'Click to select access.log files from your computer'}
                  </span>
                  <input
                    ref={fileInputRef}
                    type="file"
                    multiple
                    accept=".log,.txt,.gz,text/plain,application/gzip"
                    onChange={(e) => setSelectedFiles(Array.from(e.target.files || []))}
                    className="hidden"
                  />
                </label>
              </div>

              {/* Paste Log Lines */}
              <div>
                <label className="block text-xs font-semibold text-[#171412] mb-1.5">
                  Or Paste Nginx Access Log Lines Directly
                </label>
                <textarea
                  rows={4}
                  value={pastedLogText}
                  onChange={(e) => setPastedLogText(e.target.value)}
                  placeholder='103.21.44.12 - - [06/Dec/2026:08:15:32 +0000] "GET / HTTP/2.0" 200 18423 "https://www.instagram.com/" "Mozilla/5.0 ..."'
                  className="w-full rounded-xl border border-[#EAD8C8] bg-white p-2.5 text-[11px] font-mono text-[#171412] focus:outline-none focus:ring-1 focus:ring-[#7D1935]"
                />
              </div>

              {/* Import Options */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#FAF5EE]/60 rounded-xl p-3 border border-[#EAD8C8]">
                <div className="flex items-center gap-3 text-xs">
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="radio"
                      name="importMode"
                      checked={importMode === 'merge'}
                      onChange={() => setImportMode('merge')}
                      className="accent-[#7D1935]"
                    />
                    <span>Merge (deduplicated)</span>
                  </label>
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="radio"
                      name="importMode"
                      checked={importMode === 'replace_imported'}
                      onChange={() => setImportMode('replace_imported')}
                      className="accent-[#7D1935]"
                    />
                    <span>Replace previous imports</span>
                  </label>
                </div>

                <label className="inline-flex items-center gap-1.5 text-xs text-[#705E55] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={skipAfterLiveStart}
                    onChange={(e) => setSkipAfterLiveStart(e.target.checked)}
                    className="accent-[#7D1935]"
                  />
                  <span>Skip hits after live tracker started</span>
                </label>
              </div>

              {importError && (
                <div className="rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs px-3 py-2">
                  {importError}
                </div>
              )}

              {importResults && importResults.length > 0 && (
                <div className="rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs p-3 space-y-1">
                  <div className="font-bold flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4" />
                    Import completed successfully
                  </div>
                  {importResults.map((r) => (
                    <div key={r.id} className="text-[11px]">
                      <strong>{r.sourceName}</strong>: {r.acceptedHits.toLocaleString('en-IN')} real visits imported (
                      {r.linesScanned.toLocaleString('en-IN')} lines • {r.skippedBots} bots, {r.skippedAssets} static/_rsc,{' '}
                      {r.skippedDuplicates} duplicates skipped)
                      {r.dateFrom ? ` • ${r.dateFrom} to ${r.dateTo}` : ''}
                    </div>
                  ))}
                </div>
              )}

              {/* Previous Imports History */}
              {(analytics?.importHistory || []).length > 0 && (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-[#705E55]">Recent Log Imports</span>
                    <button
                      type="button"
                      onClick={handleClearImported}
                      disabled={clearing}
                      className="inline-flex items-center gap-1 text-[11px] text-rose-700 hover:underline cursor-pointer disabled:opacity-50"
                    >
                      <Trash2 className="w-3 h-3" />
                      {clearing ? 'Clearing...' : 'Reset Imported History'}
                    </button>
                  </div>
                  <div className="max-h-24 overflow-y-auto space-y-1 text-[11px] text-[#705E55]">
                    {analytics!.importHistory.slice(0, 5).map((h) => (
                      <div key={h.id} className="flex justify-between gap-2 bg-[#FAF5EE]/60 px-2.5 py-1 rounded">
                        <span className="truncate">
                          {h.sourceName} ({h.dateFrom || '?'} → {h.dateTo || '?'})
                        </span>
                        <span className="font-semibold text-[#171412] shrink-0">
                          +{h.acceptedHits.toLocaleString('en-IN')} visits
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#EAD8C8]">
                <button
                  type="button"
                  onClick={() => setShowImportModal(false)}
                  className="px-4 py-2 rounded-xl border border-[#EAD8C8] text-xs font-semibold text-[#705E55] hover:bg-[#FAF5EE] cursor-pointer"
                >
                  Close
                </button>
                <button
                  type="submit"
                  disabled={importing}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#7D1935] hover:bg-[#54152B] text-white text-xs font-semibold disabled:opacity-50 cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" />
                  {importing ? 'Importing Logs...' : 'Import Historical Traffic'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
