'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertCircle,
  CheckCircle2,
  Copy,
  ExternalLink,
  Globe,
  KeyRound,
  Loader2,
  Megaphone,
  Radio,
  RefreshCw,
  RotateCcw,
  Save,
  Send,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
} from 'lucide-react';
import { useAdmin } from '@/context/AdminContext';
import { apiRequest } from '@/lib/api/client';

interface MarketingConfig {
  metaPixelId: string;
  metaPixelEnabled: boolean;
  metaCapiEnabled: boolean;
  metaCapiIncludeMobileOrders: boolean;
  metaTestEventCode: string;
  metaDomainVerification: string;
  googleSiteVerification: string;
  ga4MeasurementId: string;
  metaCatalogEnabled: boolean;
  hasCapiAccessToken: boolean;
  capiTokenSource: 'admin_store' | 'env' | 'none';
  capiTokenLast4: string;
  catalogFeedPath: string;
  sitemapPath: string;
  robotsPath: string;
}

interface CapiSignal {
  id: string;
  eventName: string;
  eventId: string;
  actionSource: 'website' | 'system_generated';
  orderId?: string;
  draftId?: string;
  value?: number;
  currency?: string;
  status: 'SENT' | 'FAILED' | 'SKIPPED_UNCONFIGURED';
  httpStatus?: number;
  eventsReceived?: number;
  fbtraceId?: string;
  errorMessage?: string;
  isTestEvent: boolean;
  testEventCode?: string;
  latencyMs: number;
  ematchFields: string[];
  retryCount: number;
  createdAt: string;
  updatedAt: string;
}

interface MarketingStats {
  total: number;
  sent: number;
  failed: number;
  skipped: number;
  successRate: number;
  avgLatencyMs: number;
  lastSignalAt: string | null;
  lastSignalStatus: string | null;
}

interface MarketingHubResponse {
  config: MarketingConfig;
  stats: MarketingStats;
  signals: CapiSignal[];
}

export default function AdminMarketingPage() {
  const { hasPermission } = useAdmin();
  const canManage = hasPermission('SETTINGS_MANAGE');

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [retryingId, setRetryingId] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'SENT' | 'FAILED' | 'SKIPPED_UNCONFIGURED'>('ALL');
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [copiedPath, setCopiedPath] = useState<string | null>(null);

  const [config, setConfig] = useState<MarketingConfig | null>(null);
  const [stats, setStats] = useState<MarketingStats | null>(null);
  const [signals, setSignals] = useState<CapiSignal[]>([]);

  // Form states
  const [metaPixelId, setMetaPixelId] = useState('');
  const [metaPixelEnabled, setMetaPixelEnabled] = useState(true);
  const [metaCapiEnabled, setMetaCapiEnabled] = useState(true);
  const [metaCapiIncludeMobileOrders, setMetaCapiIncludeMobileOrders] = useState(true);
  const [metaCapiAccessTokenInput, setMetaCapiAccessTokenInput] = useState('');
  const [metaTestEventCode, setMetaTestEventCode] = useState('');
  const [metaDomainVerification, setMetaDomainVerification] = useState('');
  const [googleSiteVerification, setGoogleSiteVerification] = useState('');
  const [ga4MeasurementId, setGa4MeasurementId] = useState('');
  const [metaCatalogEnabled, setMetaCatalogEnabled] = useState(true);

  // Test Event Panel
  const [testEventName, setTestEventName] = useState<'Purchase' | 'InitiateCheckout' | 'ViewContent' | 'PageView'>('Purchase');
  const [lastTestResult, setLastTestResult] = useState<CapiSignal | null>(null);

  const showToast = (type: 'success' | 'error', message: string) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 4500);
  };

  const applyPayload = (data: MarketingHubResponse) => {
    setConfig(data.config);
    setStats(data.stats);
    setSignals(data.signals || []);
    setMetaPixelId(data.config.metaPixelId || '');
    setMetaPixelEnabled(data.config.metaPixelEnabled);
    setMetaCapiEnabled(data.config.metaCapiEnabled);
    setMetaCapiIncludeMobileOrders(data.config.metaCapiIncludeMobileOrders);
    setMetaTestEventCode(data.config.metaTestEventCode || '');
    setMetaDomainVerification(data.config.metaDomainVerification || '');
    setGoogleSiteVerification(data.config.googleSiteVerification || '');
    setGa4MeasurementId(data.config.ga4MeasurementId || '');
    setMetaCatalogEnabled(data.config.metaCatalogEnabled);
  };

  const fetchHub = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiRequest<MarketingHubResponse>('/api/admin/marketing');
      if (res.success && res.data) {
        applyPayload(res.data);
      } else {
        showToast('error', res.error?.message || 'Failed to load Meta Ads & SEO Hub.');
      }
    } catch {
      showToast('error', 'Network error loading Meta Ads & SEO Hub.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchHub();
  }, [fetchHub]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canManage) return;
    setSaving(true);
    try {
      const payload: Record<string, any> = {
        metaPixelId: metaPixelId.trim(),
        metaPixelEnabled,
        metaCapiEnabled,
        metaCapiIncludeMobileOrders,
        metaTestEventCode: metaTestEventCode.trim(),
        metaDomainVerification: metaDomainVerification.trim(),
        googleSiteVerification: googleSiteVerification.trim(),
        ga4MeasurementId: ga4MeasurementId.trim(),
        metaCatalogEnabled,
      };
      if (metaCapiAccessTokenInput.trim()) {
        payload.metaCapiAccessToken = metaCapiAccessTokenInput.trim();
      }

      const res = await apiRequest<MarketingHubResponse>('/api/admin/marketing', {
        method: 'PUT',
        body: JSON.stringify(payload),
      });

      if (res.success && res.data) {
        applyPayload(res.data);
        setMetaCapiAccessTokenInput('');
        showToast('success', 'Meta Pixel, CAPI & SEO configuration saved.');
      } else {
        showToast('error', res.error?.message || 'Could not save marketing settings.');
      }
    } catch {
      showToast('error', 'Network error saving marketing settings.');
    } finally {
      setSaving(false);
    }
  };

  const handleClearStoredToken = async () => {
    if (!canManage) return;
    if (!confirm('Remove the CAPI Access Token stored in Admin DB? (If META_CAPI_ACCESS_TOKEN exists in .env, it will still be used.)')) {
      return;
    }
    setSaving(true);
    try {
      const res = await apiRequest<MarketingHubResponse>('/api/admin/marketing', {
        method: 'PUT',
        body: JSON.stringify({ clearMetaCapiAccessToken: true }),
      });
      if (res.success && res.data) {
        applyPayload(res.data);
        showToast('success', 'Stored CAPI token removed.');
      }
    } catch {
      showToast('error', 'Failed to remove CAPI token.');
    } finally {
      setSaving(false);
    }
  };

  const handleSendTestSignal = async () => {
    if (!canManage) return;
    setTesting(true);
    try {
      const res = await fetch('/api/admin/marketing/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          eventName: testEventName,
          testEventCode: metaTestEventCode.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (data.signal) {
        setLastTestResult(data.signal);
        if (data.signal.status === 'SENT') {
          showToast(
            'success',
            `Test ${data.signal.eventName} signal delivered to Meta (events_received: ${data.signal.eventsReceived || 1}).`
          );
        } else {
          showToast('error', data.signal.errorMessage || 'Test signal failed or unconfigured.');
        }
        await fetchHub();
      } else {
        showToast('error', data.error?.message || 'Test signal request failed.');
      }
    } catch {
      showToast('error', 'Network error firing test CAPI signal.');
    } finally {
      setTesting(false);
    }
  };

  const handleRetrySignal = async (signalId: string) => {
    if (!canManage) return;
    setRetryingId(signalId);
    try {
      const res = await fetch('/api/admin/marketing/retry', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ signalId }),
      });
      const data = await res.json();
      if (data.signal?.status === 'SENT') {
        showToast('success', `Signal retried successfully (fbtrace_id: ${data.signal.fbtraceId || 'ok'}).`);
      } else {
        showToast('error', data.signal?.errorMessage || data.error?.message || 'Retry failed.');
      }
      await fetchHub();
    } catch {
      showToast('error', 'Network error retrying signal.');
    } finally {
      setRetryingId(null);
    }
  };

  const handleCopyFullUrl = (path: string) => {
    const origin = typeof window !== 'undefined' ? window.location.origin : 'https://youaremine.online';
    navigator.clipboard.writeText(`${origin}${path}`);
    setCopiedPath(path);
    setTimeout(() => setCopiedPath(null), 2000);
  };

  const filteredSignals = useMemo(() => {
    if (statusFilter === 'ALL') return signals;
    return signals.filter((s) => s.status === statusFilter);
  }, [signals, statusFilter]);

  const readyHealthLabel = !config?.metaPixelId
    ? 'Pixel ID Missing'
    : !config?.hasCapiAccessToken
      ? 'Needs CAPI Token'
      : stats && stats.failed > 0 && stats.successRate < 85
        ? 'Degraded Delivery'
        : 'Active & Ready';

  return (
    <div className="space-y-6 max-w-6xl">
      {toast && (
        <div
          className={`fixed top-4 right-4 z-50 flex items-center gap-2 px-4 py-3 rounded-lg shadow-xl text-sm border backdrop-blur-md transition-all ${
            toast.type === 'success'
              ? 'bg-emerald-950/90 border-emerald-800 text-emerald-200'
              : 'bg-rose-950/90 border-rose-800 text-rose-200'
          }`}
        >
          {toast.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
          )}
          <span>{toast.message}</span>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#E6DCC8]">
        <div>
          <h1 className="text-2xl font-serif font-bold text-[#1F1916] flex items-center gap-3">
            <Megaphone className="w-6 h-6 text-[#B38F24]" />
            Meta Ads, CAPI Signal Monitor &amp; SEO Hub
          </h1>
          <p className="text-xs text-[#705E55] mt-1">
            Auto-fire deduplicated Browser Pixel + Server CAPI events, verify Meta signal delivery live, and manage SEO &amp; Catalog feeds.
          </p>
        </div>
        <button
          onClick={fetchHub}
          className="flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-[#2C2114] bg-white border border-[#DFCEAF] rounded-xl hover:border-[#8F6E3B] transition-all self-start sm:self-auto shadow-2xs cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 text-[#8F6E3B] ${loading ? 'animate-spin' : ''}`} />
          Refresh Signals
        </button>
      </div>

      {/* Health Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-stone-900 border border-stone-800 rounded-xl p-4">
          <div className="flex items-center justify-between text-xs text-stone-400 mb-2">
            <span>CAPI Readiness</span>
            <Radio className="w-4 h-4 text-amber-400" />
          </div>
          <p className="text-lg font-semibold text-amber-100">{readyHealthLabel}</p>
          <p className="text-[11px] text-stone-500 mt-1">
            Pixel: {config?.metaPixelId ? config.metaPixelId : 'Unset'} • Token:{' '}
            {config?.hasCapiAccessToken ? `••••${config.capiTokenLast4} (${config.capiTokenSource})` : 'Missing'}
          </p>
        </div>

        <div className="bg-stone-900 border border-stone-800 rounded-xl p-4">
          <div className="flex items-center justify-between text-xs text-stone-400 mb-2">
            <span>Signal Success Rate</span>
            <Activity className="w-4 h-4 text-emerald-400" />
          </div>
          <p className="text-lg font-semibold text-emerald-300">
            {stats ? `${stats.successRate}%` : '—'}
          </p>
          <p className="text-[11px] text-stone-500 mt-1">
            {stats ? `${stats.sent} delivered • ${stats.failed} failed • ${stats.skipped} unconfigured` : 'No signals yet'}
          </p>
        </div>

        <div className="bg-stone-900 border border-stone-800 rounded-xl p-4">
          <div className="flex items-center justify-between text-xs text-stone-400 mb-2">
            <span>Last Delivery &amp; Speed</span>
            <Sparkles className="w-4 h-4 text-amber-400" />
          </div>
          <p className="text-lg font-semibold text-amber-100">
            {stats?.avgLatencyMs ? `${stats.avgLatencyMs} ms avg` : 'Awaiting events'}
          </p>
          <p className="text-[11px] text-stone-500 mt-1">
            {stats?.lastSignalAt
              ? `Last: ${new Date(stats.lastSignalAt).toLocaleString()} (${stats.lastSignalStatus})`
              : 'Send a test event below to verify'}
          </p>
        </div>

        <div className="bg-stone-900 border border-stone-800 rounded-xl p-4">
          <div className="flex items-center justify-between text-xs text-stone-400 mb-2">
            <span>SEO &amp; Catalog Endpoints</span>
            <Globe className="w-4 h-4 text-amber-400" />
          </div>
          <div className="space-y-1.5 text-xs">
            {[
              { label: 'Meta Catalog XML', path: '/api/catalog/meta.xml' },
              { label: 'Sitemap XML', path: '/sitemap.xml' },
              { label: 'Robots.txt', path: '/robots.txt' },
            ].map((item) => (
              <div key={item.path} className="flex items-center justify-between gap-2">
                <a
                  href={item.path}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-amber-300 hover:underline flex items-center gap-1 truncate"
                >
                  <span>{item.label}</span>
                  <ExternalLink className="w-3 h-3 shrink-0" />
                </a>
                <button
                  type="button"
                  onClick={() => handleCopyFullUrl(item.path)}
                  className="text-stone-400 hover:text-amber-200 px-1.5 py-0.5 rounded bg-stone-950 border border-stone-800"
                  title={`Copy ${item.path}`}
                >
                  {copiedPath === item.path ? (
                    <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                  ) : (
                    <Copy className="w-3 h-3" />
                  )}
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>

      {loading ? (
        <div className="p-16 flex flex-col items-center justify-center bg-stone-900/50 border border-stone-800 rounded-xl">
          <Loader2 className="w-8 h-8 text-amber-500 animate-spin mb-3" />
          <p className="text-sm text-stone-400">Loading Meta Ads, CAPI &amp; SEO configuration...</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left: Credentials & Auto-Fire Settings (Col 7) */}
          <form onSubmit={handleSave} className="lg:col-span-7 space-y-6">
            <div className="bg-stone-900 border border-stone-800 rounded-xl p-6 space-y-5">
              <div className="flex items-center justify-between border-b border-stone-800 pb-3">
                <h2 className="text-base font-medium text-amber-200 flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-amber-400" />
                  Meta Pixel &amp; Server CAPI Configuration
                </h2>
                <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-amber-950/60 border border-amber-800/50 text-amber-300">
                  Deduplicated via event_id
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-stone-400 mb-1.5">
                    Meta Pixel / Dataset ID
                  </label>
                  <input
                    type="text"
                    value={metaPixelId}
                    onChange={(e) => setMetaPixelId(e.target.value)}
                    disabled={!canManage}
                    placeholder="e.g. 123456789012345"
                    className="w-full px-3.5 py-2.5 bg-stone-950 border border-stone-800 rounded-lg text-sm text-amber-100 font-mono focus:outline-none focus:border-amber-600/50"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-stone-400 mb-1.5">
                    Test Event Code (Optional, temporary)
                  </label>
                  <input
                    type="text"
                    value={metaTestEventCode}
                    onChange={(e) => setMetaTestEventCode(e.target.value)}
                    disabled={!canManage}
                    placeholder="e.g. TEST12345 (clear when live)"
                    className="w-full px-3.5 py-2.5 bg-stone-950 border border-stone-800 rounded-lg text-sm text-amber-100 font-mono focus:outline-none focus:border-amber-600/50"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-medium text-stone-400 flex items-center gap-1.5">
                    <KeyRound className="w-3.5 h-3.5 text-amber-400" />
                    Conversions API System User Access Token (Server-Only)
                  </label>
                  {config?.capiTokenSource === 'admin_store' && canManage && (
                    <button
                      type="button"
                      onClick={handleClearStoredToken}
                      className="text-[11px] text-rose-400 hover:underline"
                    >
                      Clear stored token
                    </button>
                  )}
                </div>
                <input
                  type="password"
                  value={metaCapiAccessTokenInput}
                  onChange={(e) => setMetaCapiAccessTokenInput(e.target.value)}
                  disabled={!canManage}
                  placeholder={
                    config?.hasCapiAccessToken
                      ? `Token active (••••${config.capiTokenLast4}) — leave blank to keep current`
                      : 'Paste Meta Events Manager CAPI Access Token (EAAG...)'
                  }
                  className="w-full px-3.5 py-2.5 bg-stone-950 border border-stone-800 rounded-lg text-sm text-amber-100 font-mono focus:outline-none focus:border-amber-600/50"
                />
                <p className="text-[11px] text-stone-500 mt-1">
                  Never sent to browsers. Hashed customer phone (`ph`), first name (`fn`), `_fbp`, `_fbc`, IP, and User-Agent are attached automatically on server calls.
                </p>
              </div>

              <div className="space-y-3 pt-2 border-t border-stone-800/70">
                <label className="flex items-center justify-between gap-4 cursor-pointer">
                  <div>
                    <p className="text-sm font-medium text-stone-200">Auto-Fire Browser Meta Pixel</p>
                    <p className="text-xs text-stone-500">
                      Fires `PageView`, `ViewContent`, `CustomizeProduct`, `AddToCart`, `InitiateCheckout`, `Purchase` on storefront routes.
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={metaPixelEnabled}
                    onChange={(e) => setMetaPixelEnabled(e.target.checked)}
                    disabled={!canManage}
                    className="w-4 h-4 accent-amber-600 rounded cursor-pointer"
                  />
                </label>

                <label className="flex items-center justify-between gap-4 cursor-pointer">
                  <div>
                    <p className="text-sm font-medium text-stone-200">Auto-Fire Server CAPI + Webhook Backup</p>
                    <p className="text-xs text-stone-500">
                      Mirrors funnel events &amp; fires authoritative verified `Purchase` directly from `/api/payments/verify` and Razorpay webhook.
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={metaCapiEnabled}
                    onChange={(e) => setMetaCapiEnabled(e.target.checked)}
                    disabled={!canManage}
                    className="w-4 h-4 accent-amber-600 rounded cursor-pointer"
                  />
                </label>

                <label className="flex items-center justify-between gap-4 cursor-pointer">
                  <div>
                    <p className="text-sm font-medium text-stone-200">Include Android App Purchases (system_generated)</p>
                    <p className="text-xs text-stone-500">
                      Logs mobile app orders with `action_source: &quot;system_generated&quot;` so Web Ad ROAS (`website`) stays unpolluted.
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={metaCapiIncludeMobileOrders}
                    onChange={(e) => setMetaCapiIncludeMobileOrders(e.target.checked)}
                    disabled={!canManage}
                    className="w-4 h-4 accent-amber-600 rounded cursor-pointer"
                  />
                </label>
              </div>
            </div>

            {/* Domain Verification, Catalog & Google SEO */}
            <div className="bg-stone-900 border border-stone-800 rounded-xl p-6 space-y-4">
              <h2 className="text-base font-medium text-amber-200 border-b border-stone-800 pb-3 flex items-center gap-2">
                <ShoppingBag className="w-4 h-4 text-amber-400" />
                Domain Verification, Product Catalog &amp; Google SEO
              </h2>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-stone-400 mb-1.5">
                    Meta Domain Verification Code
                  </label>
                  <input
                    type="text"
                    value={metaDomainVerification}
                    onChange={(e) => setMetaDomainVerification(e.target.value)}
                    disabled={!canManage}
                    placeholder="e.g. abc123xyzdomaincode"
                    className="w-full px-3.5 py-2.5 bg-stone-950 border border-stone-800 rounded-lg text-sm text-amber-100 font-mono focus:outline-none focus:border-amber-600/50"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-stone-400 mb-1.5">
                    Google Search Console Verification
                  </label>
                  <input
                    type="text"
                    value={googleSiteVerification}
                    onChange={(e) => setGoogleSiteVerification(e.target.value)}
                    disabled={!canManage}
                    placeholder="Google site verification token"
                    className="w-full px-3.5 py-2.5 bg-stone-950 border border-stone-800 rounded-lg text-sm text-amber-100 font-mono focus:outline-none focus:border-amber-600/50"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-stone-400 mb-1.5">
                    Google Analytics 4 (GA4) Measurement ID
                  </label>
                  <input
                    type="text"
                    value={ga4MeasurementId}
                    onChange={(e) => setGa4MeasurementId(e.target.value)}
                    disabled={!canManage}
                    placeholder="e.g. G-XXXXXXXXXX"
                    className="w-full px-3.5 py-2.5 bg-stone-950 border border-stone-800 rounded-lg text-sm text-amber-100 font-mono focus:outline-none focus:border-amber-600/50"
                  />
                </div>

                <label className="flex items-center justify-between gap-3 bg-stone-950 border border-stone-800 rounded-lg px-4 py-2.5 cursor-pointer self-end">
                  <div>
                    <p className="text-xs font-medium text-stone-200">Enable Meta Catalog XML Feed</p>
                    <p className="text-[11px] text-stone-500">/api/catalog/meta.xml</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={metaCatalogEnabled}
                    onChange={(e) => setMetaCatalogEnabled(e.target.checked)}
                    disabled={!canManage}
                    className="w-4 h-4 accent-amber-600 rounded cursor-pointer"
                  />
                </label>
              </div>

              {canManage && (
                <div className="flex justify-end pt-2">
                  <button
                    type="submit"
                    disabled={saving}
                    className="flex items-center gap-2 px-6 py-2.5 bg-gradient-to-r from-amber-600 to-amber-700 hover:from-amber-500 hover:to-amber-600 disabled:opacity-50 text-white text-sm font-medium rounded-lg shadow-lg transition-all"
                  >
                    {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                    {saving ? 'Saving...' : 'Save Marketing & SEO Settings'}
                  </button>
                </div>
              )}
            </div>
          </form>

          {/* Right: Test Signal Launcher & Verification Check (Col 5) */}
          <div className="lg:col-span-5 space-y-6">
            <div className="bg-stone-900 border border-amber-900/40 rounded-xl p-6 space-y-4">
              <div className="flex items-center justify-between border-b border-stone-800 pb-3">
                <h2 className="text-base font-medium text-amber-200 flex items-center gap-2">
                  <Send className="w-4 h-4 text-amber-400" />
                  Test Signal Verification
                </h2>
                <span className="text-[11px] text-stone-400">Meta Graph v21.0</span>
              </div>

              <p className="text-xs text-stone-400 leading-relaxed">
                Fire an instant live CAPI event to Meta using your saved Pixel ID &amp; Access Token to verify whether signals are arriving cleanly without waiting for a real purchase.
              </p>

              <div>
                <label className="block text-xs font-medium text-stone-400 mb-1.5">Test Event Type</label>
                <select
                  value={testEventName}
                  onChange={(e) => setTestEventName(e.target.value as any)}
                  className="w-full px-3.5 py-2.5 bg-stone-950 border border-stone-800 rounded-lg text-sm text-amber-100 focus:outline-none focus:border-amber-600/50"
                >
                  <option value="Purchase">Purchase (₹299 INR)</option>
                  <option value="InitiateCheckout">InitiateCheckout (₹299 INR)</option>
                  <option value="ViewContent">ViewContent</option>
                  <option value="PageView">PageView</option>
                </select>
              </div>

              <button
                type="button"
                onClick={handleSendTestSignal}
                disabled={testing || !canManage}
                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-emerald-700 hover:bg-emerald-600 disabled:opacity-50 text-white text-sm font-medium transition-all"
              >
                {testing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Radio className="w-4 h-4" />}
                {testing ? 'Sending Signal to Meta...' : `Send Test ${testEventName} Signal`}
              </button>

              {lastTestResult && (
                <div
                  className={`p-3.5 rounded-lg border text-xs space-y-1.5 ${
                    lastTestResult.status === 'SENT'
                      ? 'bg-emerald-950/50 border-emerald-800 text-emerald-200'
                      : 'bg-rose-950/50 border-rose-800 text-rose-200'
                  }`}
                >
                  <div className="flex items-center justify-between font-semibold">
                    <span>
                      Result: {lastTestResult.status} (HTTP {lastTestResult.httpStatus ?? 0})
                    </span>
                    <span>{lastTestResult.latencyMs} ms</span>
                  </div>
                  <div className="font-mono text-[11px] opacity-90">
                    events_received: {lastTestResult.eventsReceived ?? 0} • event_id: {lastTestResult.eventId}
                  </div>
                  {lastTestResult.fbtraceId && (
                    <div className="font-mono text-[11px] opacity-85">fbtrace_id: {lastTestResult.fbtraceId}</div>
                  )}
                  {lastTestResult.errorMessage && (
                    <div className="text-rose-300 pt-1">{lastTestResult.errorMessage}</div>
                  )}
                  <div className="text-[11px] text-stone-300 pt-1">
                    EMQ Fields: {lastTestResult.ematchFields.join(', ') || 'none'}
                  </div>
                </div>
              )}

              <div className="pt-2 border-t border-stone-800 text-[11px] text-stone-400 space-y-1.5">
                <p className="font-medium text-amber-200/90">Meta Ads Setup Checklist:</p>
                <p>1. Save Pixel ID + CAPI Access Token above.</p>
                <p>2. Paste Meta Domain Verification code &amp; click Verify in Business Manager.</p>
                <p>3. Run Test Signal above and check Events Manager → Test Events.</p>
                <p>4. Clear Test Event Code when ready for live campaigns.</p>
                <p>5. Add `/api/catalog/meta.xml` as scheduled feed in Commerce Manager.</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Live CAPI Signal Monitor Table */}
      <div className="bg-stone-900 border border-stone-800 rounded-xl overflow-hidden">
        <div className="p-5 border-b border-stone-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-medium text-amber-200 flex items-center gap-2">
              <Activity className="w-4 h-4 text-amber-400" />
              Live CAPI Signal Delivery Log (&quot;Did Meta Receive It?&quot;)
            </h2>
            <p className="text-xs text-stone-400 mt-0.5">
              Most recent 200 server signals with HTTP status, deduplication `event_id`, EMQ parameters sent, `fbtrace_id`, and one-click retry.
            </p>
          </div>
          <div className="flex items-center gap-2">
            {(['ALL', 'SENT', 'FAILED', 'SKIPPED_UNCONFIGURED'] as const).map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setStatusFilter(status)}
                className={`px-2.5 py-1 rounded text-[11px] font-medium border transition-all ${
                  statusFilter === status
                    ? 'bg-amber-950 border-amber-700 text-amber-200'
                    : 'bg-stone-950 border-stone-800 text-stone-400 hover:text-stone-200'
                }`}
              >
                {status === 'SKIPPED_UNCONFIGURED' ? 'UNCONFIGURED' : status}
              </button>
            ))}
          </div>
        </div>

        {filteredSignals.length === 0 ? (
          <div className="p-10 text-center text-sm text-stone-500">
            No CAPI signals recorded matching filter `{statusFilter}`. Browse the storefront or send a test event above.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-stone-950/70 text-stone-400 border-b border-stone-800">
                <tr>
                  <th className="py-3 px-4 font-medium">Time</th>
                  <th className="py-3 px-4 font-medium">Event &amp; Dedup ID</th>
                  <th className="py-3 px-4 font-medium">Source / Value</th>
                  <th className="py-3 px-4 font-medium">EMQ Fields Sent</th>
                  <th className="py-3 px-4 font-medium">Meta Response</th>
                  <th className="py-3 px-4 font-medium text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-800/80">
                {filteredSignals.map((sig) => (
                  <tr key={sig.id} className="hover:bg-stone-950/40">
                    <td className="py-3 px-4 text-stone-400 whitespace-nowrap">
                      {new Date(sig.createdAt).toLocaleString()}
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-1.5">
                        <span className="font-semibold text-amber-100">{sig.eventName}</span>
                        {sig.isTestEvent && (
                          <span className="px-1.5 py-0.5 text-[10px] rounded bg-amber-950 border border-amber-700/60 text-amber-300">
                            TEST
                          </span>
                        )}
                      </div>
                      <div className="font-mono text-[11px] text-stone-500 truncate max-w-[220px]" title={sig.eventId}>
                        {sig.eventId}
                      </div>
                      {sig.orderId && (
                        <div className="font-mono text-[10px] text-stone-400">Order: {sig.orderId}</div>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <span className="text-stone-300">{sig.actionSource}</span>
                      {typeof sig.value === 'number' && (
                        <div className="font-medium text-amber-200">
                          ₹{sig.value} {sig.currency || 'INR'}
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex flex-wrap gap-1 max-w-[210px]">
                        {(sig.ematchFields || []).map((field) => (
                          <span
                            key={field}
                            className="px-1.5 py-0.5 rounded bg-stone-950 border border-stone-800 text-[10px] font-mono text-stone-300"
                          >
                            {field}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${
                            sig.status === 'SENT'
                              ? 'bg-emerald-950/80 border-emerald-700 text-emerald-300'
                              : sig.status === 'FAILED'
                                ? 'bg-rose-950/80 border-rose-700 text-rose-300'
                                : 'bg-amber-950/80 border-amber-700 text-amber-300'
                          }`}
                        >
                          {sig.status}
                        </span>
                        {sig.httpStatus ? (
                          <span className="text-[11px] font-mono text-stone-400">
                            HTTP {sig.httpStatus} • {sig.latencyMs}ms
                          </span>
                        ) : null}
                      </div>
                      {sig.fbtraceId && (
                        <div className="font-mono text-[10px] text-stone-500 mt-1">
                          fbtrace: {sig.fbtraceId}
                        </div>
                      )}
                      {sig.errorMessage && (
                        <div className="text-[11px] text-rose-300 mt-1 max-w-xs">{sig.errorMessage}</div>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      {sig.status !== 'SENT' && canManage && (
                        <button
                          type="button"
                          onClick={() => handleRetrySignal(sig.id)}
                          disabled={retryingId === sig.id}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-stone-800 hover:bg-stone-700 text-amber-200 text-[11px] disabled:opacity-50"
                        >
                          <RotateCcw className={`w-3 h-3 ${retryingId === sig.id ? 'animate-spin' : ''}`} />
                          {retryingId === sig.id ? 'Retrying...' : 'Retry'}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
