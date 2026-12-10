'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import {
  Settings,
  Save,
  RefreshCw,
  Loader2,
  CheckCircle2,
  AlertCircle,
  KeyRound,
  Sliders,
  Mail,
  HardDrive,
  Trash2,
  ArrowRight,
} from 'lucide-react';
import { useAdmin } from '@/context/AdminContext';
import { usePlatformSettings } from '@/context/PlatformSettingsContext';
import { apiRequest } from '@/lib/api/client';
import { AdminTotpSecurityCard } from '@/components/admin/AdminTotpSecurityCard';

interface PlatformSettings {
  id: string;
  platformName: string;
  supportEmail: string;
  supportPhone?: string;
  defaultCurrency: string;
  maintenanceMode: boolean;
  allowNewRegistrations: boolean;
  maxAudioUploadBytes: number;
  maxImageUploadBytes: number;
  maxVideoUploadBytes?: number;
  updatedAt: string;
}

export default function AdminSettingsPage() {
  const { hasPermission } = useAdmin();
  const { refreshSettings } = usePlatformSettings();
  const canManage = hasPermission('SETTINGS_MANAGE');

  const [settings, setSettings] = useState<PlatformSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [purging, setPurging] = useState(false);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Form states
  const [platformName, setPlatformName] = useState('You Are Mine');
  const [supportEmail, setSupportEmail] = useState('concierge@youaremine.online');
  const [supportPhone, setSupportPhone] = useState('+91 (0) 11 4982 9200');
  const [defaultCurrency, setDefaultCurrency] = useState('INR');
  const [maintenanceMode, setMaintenanceMode] = useState(false);
  const [allowNewRegistrations, setAllowNewRegistrations] = useState(true);
  const [maxAudioMB, setMaxAudioMB] = useState(25);
  const [maxImageMB, setMaxImageMB] = useState(10);
  const [maxVideoMB, setMaxVideoMB] = useState(40);

  const showToast = (type: 'success' | 'error', message: string) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 4000);
  };

  const fetchSettings = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiRequest<PlatformSettings>('/api/admin/settings');
      if (res.success && res.data) {
        setSettings(res.data);
        setPlatformName(res.data.platformName);
        setSupportEmail(res.data.supportEmail);
        setSupportPhone(res.data.supportPhone || '');
        setDefaultCurrency(res.data.defaultCurrency);
        setMaintenanceMode(res.data.maintenanceMode);
        setAllowNewRegistrations(res.data.allowNewRegistrations);
        setMaxAudioMB(Math.round(res.data.maxAudioUploadBytes / (1024 * 1024)));
        setMaxImageMB(Math.round(res.data.maxImageUploadBytes / (1024 * 1024)));
        setMaxVideoMB(Math.round((res.data.maxVideoUploadBytes || 40 * 1024 * 1024) / (1024 * 1024)));
      } else {
        showToast('error', res.error?.message || 'Failed to load platform settings.');
      }
    } catch {
      showToast('error', 'Network error fetching settings.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSettings();
  }, [fetchSettings]);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canManage) return;

    setSaving(true);
    try {
      const payload = {
        platformName,
        supportEmail,
        supportPhone,
        defaultCurrency,
        maintenanceMode,
        allowNewRegistrations,
        maxAudioUploadBytes: maxAudioMB * 1024 * 1024,
        maxImageUploadBytes: maxImageMB * 1024 * 1024,
        maxVideoUploadBytes: maxVideoMB * 1024 * 1024,
      };

      const res = await apiRequest<PlatformSettings>('/api/admin/settings', {
        method: 'PUT',
        body: JSON.stringify(payload),
      });

      if (res.success && res.data) {
        showToast('success', 'Platform settings saved successfully.');
        setSettings(res.data);
        refreshSettings().catch(() => {});
      } else {
        showToast('error', res.error?.message || 'Failed to update settings.');
      }
    } catch {
      showToast('error', 'Network error updating settings.');
    } finally {
      setSaving(false);
    }
  };

  const handlePurgeDummyData = async () => {
    if (!canManage) return;
    if (!confirm('Remove all test/dummy drafts, orders, payments, invitations, publications, tickets, and audit logs while preserving your templates and prices?')) {
      return;
    }
    setPurging(true);
    try {
      const res = await fetch('/api/admin/reset-dummy-data', {
        method: 'POST',
        credentials: 'include',
      });
      const data = await res.json();
      if (data.success) {
        showToast('success', 'All dummy and test data removed successfully.');
      } else {
        showToast('error', data.error || 'Failed to purge dummy data.');
      }
    } catch {
      showToast('error', 'Network error while purging dummy data.');
    } finally {
      setPurging(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      {toast && (
        <div
          className={`fixed top-5 right-5 z-50 flex items-center gap-2.5 px-4 py-3 rounded-xl shadow-lg text-xs font-medium border transition-all ${
            toast.type === 'success'
              ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
              : 'bg-rose-50 border-rose-300 text-rose-900'
          }`}
        >
          {toast.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          ) : (
            <AlertCircle className="w-4 h-4 text-rose-600" />
          )}
          {toast.message}
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#E6DCC8]">
        <div>
          <span className="inline-flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-[0.2em] text-[#8F6E3B] mb-1">
            <Settings className="w-3.5 h-3.5 text-[#B38F24]" />
            Global Configuration
          </span>
          <h1 className="text-2xl lg:text-3xl font-serif font-bold text-[#1F1916] tracking-tight">
            Platform Settings
          </h1>
          <p className="text-xs text-[#705E55] mt-1">
            Global concierge branding, support hotline, upload boundaries, and maintenance controls.
          </p>
        </div>
        <button
          type="button"
          onClick={fetchSettings}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-[#2C2114] bg-white border border-[#DFCEAF] rounded-xl hover:border-[#8F6E3B] transition-all shadow-2xs self-start sm:self-auto cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 text-[#8F6E3B] ${loading ? 'animate-spin' : ''}`} />
          Reload
        </button>
      </div>

      {/* Quick shortcut to Change Admin ID & Password */}
      <Link
        href="/admin/staff#credentials"
        className="flex items-center justify-between gap-4 p-4 rounded-2xl bg-[#FCFAF6] border border-[#E5C982] hover:border-[#B38F24] transition-all shadow-2xs group"
      >
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#FBF4E1] to-[#F1E2BC] border border-[#E5C982] flex items-center justify-center text-[#8F671B] shrink-0">
            <KeyRound className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-bold text-[#1F1916]">Change Admin Login ID &amp; Password</div>
            <div className="text-[11px] text-[#705E55]">
              Update your executive portal Login ID, display name, or password securely.
            </div>
          </div>
        </div>
        <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#8F6E3B] group-hover:translate-x-0.5 transition-transform shrink-0">
          <span>Manage Credentials</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </span>
      </Link>

      {/* Self-service RFC 6238 Two-Factor Authentication (TOTP 2FA) Enrollment */}
      <AdminTotpSecurityCard />

      {loading ? (
        <div className="py-16 bg-white border border-[#E6DCC8] rounded-2xl text-center text-[#705E55] text-xs">
          <Loader2 className="w-6 h-6 animate-spin mx-auto mb-2 text-[#B38F24]" />
          Loading platform configurations...
        </div>
      ) : (
        <form onSubmit={handleSaveSettings} className="space-y-6">
          {/* Brand & Support Contacts */}
          <div className="bg-white border border-[#E6DCC8] rounded-2xl p-6 space-y-4 shadow-2xs">
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#F0E8D8]">
              <h3 className="text-sm font-serif font-bold text-[#1F1916] flex items-center gap-2">
                <Mail className="w-4 h-4 text-[#B38F24]" />
                Brand &amp; Concierge Hotline
              </h3>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                Live on Footer, Contact &amp; Checkout
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="block text-[#2C2114] font-semibold mb-1.5">Platform Brand Name</label>
                <input
                  type="text"
                  required
                  value={platformName}
                  onChange={(e) => setPlatformName(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-[#FCFAF6] border border-[#DFCEAF] rounded-xl text-[#1F1916] focus:outline-none focus:border-[#B38F24]"
                />
              </div>

              <div>
                <label className="block text-[#2C2114] font-semibold mb-1.5">Default Billing Currency</label>
                <select
                  value={defaultCurrency}
                  onChange={(e) => setDefaultCurrency(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-[#FCFAF6] border border-[#DFCEAF] rounded-xl text-[#1F1916] focus:outline-none focus:border-[#B38F24]"
                >
                  <option value="INR">INR — Indian Rupee (₹)</option>
                  <option value="USD">USD — US Dollar ($)</option>
                </select>
              </div>

              <div>
                <label className="block text-[#2C2114] font-semibold mb-1.5">Support Concierge Email</label>
                <input
                  type="email"
                  required
                  value={supportEmail}
                  onChange={(e) => setSupportEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-[#FCFAF6] border border-[#DFCEAF] rounded-xl text-[#1F1916] focus:outline-none focus:border-[#B38F24]"
                />
              </div>

              <div>
                <label className="block text-[#2C2114] font-semibold mb-1.5">Concierge VIP Hotline</label>
                <input
                  type="text"
                  value={supportPhone}
                  onChange={(e) => setSupportPhone(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-[#FCFAF6] border border-[#DFCEAF] rounded-xl text-[#1F1916] focus:outline-none focus:border-[#B38F24]"
                />
              </div>
            </div>
          </div>

          {/* Upload File Limits */}
          <div className="bg-white border border-[#E6DCC8] rounded-2xl p-6 space-y-4 shadow-2xs">
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#F0E8D8]">
              <h3 className="text-sm font-serif font-bold text-[#1F1916] flex items-center gap-2">
                <HardDrive className="w-4 h-4 text-[#B38F24]" />
                Media Upload Limits &amp; Storage Security
              </h3>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                Enforced on Upload APIs
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
              <div>
                <label className="block text-[#2C2114] font-semibold mb-1.5">Max Audio Limit (MB)</label>
                <input
                  type="number"
                  min={1}
                  max={100}
                  value={maxAudioMB}
                  onChange={(e) => setMaxAudioMB(Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 bg-[#FCFAF6] border border-[#DFCEAF] rounded-xl text-[#1F1916] focus:outline-none focus:border-[#B38F24]"
                />
                <p className="text-[10.5px] text-[#7A634E] mt-1">MP3, WAV, AAC, M4A (1–100 MB).</p>
              </div>

              <div>
                <label className="block text-[#2C2114] font-semibold mb-1.5">Max Image Limit (MB)</label>
                <input
                  type="number"
                  min={1}
                  max={50}
                  value={maxImageMB}
                  onChange={(e) => setMaxImageMB(Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 bg-[#FCFAF6] border border-[#DFCEAF] rounded-xl text-[#1F1916] focus:outline-none focus:border-[#B38F24]"
                />
                <p className="text-[10.5px] text-[#7A634E] mt-1">JPEG, PNG, WebP (1–50 MB).</p>
              </div>

              <div>
                <label className="block text-[#2C2114] font-semibold mb-1.5">Max Video Limit (MB)</label>
                <input
                  type="number"
                  min={5}
                  max={100}
                  value={maxVideoMB}
                  onChange={(e) => setMaxVideoMB(Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 bg-[#FCFAF6] border border-[#DFCEAF] rounded-xl text-[#1F1916] focus:outline-none focus:border-[#B38F24]"
                />
                <p className="text-[10.5px] text-[#7A634E] mt-1">MP4, MOV, WebM (5–100 MB).</p>
              </div>
            </div>
          </div>

          {/* Operational Toggles */}
          <div className="bg-white border border-[#E6DCC8] rounded-2xl p-6 space-y-4 shadow-2xs">
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#F0E8D8]">
              <h3 className="text-sm font-serif font-bold text-[#1F1916] flex items-center gap-2">
                <Sliders className="w-4 h-4 text-[#B38F24]" />
                Operational Toggles
              </h3>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                Enforced Live
              </span>
            </div>

            <div className="space-y-3 text-xs">
              <label className="flex items-center justify-between p-3.5 bg-[#FCFAF6] border border-[#E8DFC8] rounded-xl cursor-pointer hover:border-[#C9B288]">
                <div>
                  <div className="font-semibold text-[#1F1916]">System Maintenance Mode</div>
                  <div className="text-[11px] text-[#705E55]">Temporarily pauses public publishing while keeping admin operational.</div>
                </div>
                <input
                  type="checkbox"
                  checked={maintenanceMode}
                  onChange={(e) => setMaintenanceMode(e.target.checked)}
                  className="w-4 h-4 accent-[#B38F24] rounded cursor-pointer"
                />
              </label>

              <label className="flex items-center justify-between p-3.5 bg-[#FCFAF6] border border-[#E8DFC8] rounded-xl cursor-pointer hover:border-[#C9B288]">
                <div>
                  <div className="font-semibold text-[#1F1916]">Allow New Customer Registrations</div>
                  <div className="text-[11px] text-[#705E55]">Enable guest token issuance and public draft creation.</div>
                </div>
                <input
                  type="checkbox"
                  checked={allowNewRegistrations}
                  onChange={(e) => setAllowNewRegistrations(e.target.checked)}
                  className="w-4 h-4 accent-[#B38F24] rounded cursor-pointer"
                />
              </label>
            </div>
          </div>

          {canManage && (
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <button
                type="button"
                onClick={handlePurgeDummyData}
                disabled={purging}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 rounded-xl transition-all disabled:opacity-50 cursor-pointer"
              >
                {purging ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
                Clear All Dummy &amp; Test Data
              </button>

              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 px-6 py-2.5 text-xs font-bold bg-gradient-to-r from-[#D4AF37] to-[#B38F24] hover:from-[#DFBC49] hover:to-[#C09B2D] text-[#1C1814] rounded-xl shadow-sm transition-all disabled:opacity-50 cursor-pointer"
              >
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                Save Platform Changes
              </button>
            </div>
          )}
        </form>
      )}
    </div>
  );
}
