'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  Loader2,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';

interface TotpSetupPayload {
  secret: string;
  otpauthUri: string;
  setupToken: string;
  expiresAt: number;
}

export function AdminTotpSecurityCard() {
  const [loading, setLoading] = useState(true);
  const [enabled, setEnabled] = useState(false);
  const [setupData, setSetupData] = useState<TotpSetupPayload | null>(null);
  const [showDisableForm, setShowDisableForm] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [totpCode, setTotpCode] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [copiedSecret, setCopiedSecret] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const loadStatus = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/me/totp', { credentials: 'include', cache: 'no-store' });
      const data = await res.json();
      if (res.ok && data.success) {
        setEnabled(Boolean(data.enabled));
      }
    } catch {
      // Non-fatal
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStatus();
  }, [loadStatus]);

  const handleStartSetup = async () => {
    setFeedback(null);
    setSubmitting(true);
    try {
      const res = await fetch('/api/admin/me/totp?setup=1', { credentials: 'include', cache: 'no-store' });
      const data = await res.json();
      if (res.ok && data.success && data.setup) {
        setSetupData(data.setup);
        setCurrentPassword('');
        setTotpCode('');
      } else {
        setFeedback({ type: 'error', message: data?.error?.message || 'Unable to initiate 2FA setup.' });
      }
    } catch {
      setFeedback({ type: 'error', message: 'Network error starting 2FA setup.' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopySecret = async () => {
    if (!setupData?.secret) return;
    try {
      await navigator.clipboard.writeText(setupData.secret);
      setCopiedSecret(true);
      setTimeout(() => setCopiedSecret(false), 2000);
    } catch {}
  };

  const handleEnableSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!setupData) return;
    setFeedback(null);
    setSubmitting(true);
    try {
      const res = await fetch('/api/admin/me/totp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          currentPassword: currentPassword.trim(),
          setupToken: setupData.setupToken,
          code: totpCode.trim(),
        }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setEnabled(true);
        setSetupData(null);
        setCurrentPassword('');
        setTotpCode('');
        setFeedback({
          type: 'success',
          message: data.message || 'Two-factor authentication is now active on your account.',
        });
      } else {
        setFeedback({
          type: 'error',
          message: data?.error?.message || 'Verification failed. Check your password and 6-digit code.',
        });
      }
    } catch {
      setFeedback({ type: 'error', message: 'Network error enabling 2FA.' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDisableSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setSubmitting(true);
    try {
      const res = await fetch('/api/admin/me/totp', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          currentPassword: currentPassword.trim(),
          code: totpCode.trim(),
        }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setEnabled(false);
        setShowDisableForm(false);
        setCurrentPassword('');
        setTotpCode('');
        setFeedback({ type: 'success', message: data.message || 'Two-factor authentication has been disabled.' });
      } else {
        setFeedback({
          type: 'error',
          message: data?.error?.message || 'Unable to disable 2FA. Verify password and authenticator code.',
        });
      }
    } catch {
      setFeedback({ type: 'error', message: 'Network error disabling 2FA.' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-white border border-[#E6DCC8] rounded-2xl p-6 space-y-4 shadow-2xs">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#F0E8D8]">
        <div className="flex items-start gap-3">
          <div
            className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${
              enabled
                ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                : 'bg-[#FBF4E1] border-[#E5C982] text-[#8F671B]'
            }`}
          >
            <Smartphone className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-sm font-serif font-bold text-[#1F1916]">
                Two-Factor Authentication (Authenticator 2FA)
              </h3>
              {!loading && (
                <span
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border ${
                    enabled
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : 'bg-amber-50 text-amber-800 border-amber-200'
                  }`}
                >
                  {enabled ? (
                    <>
                      <ShieldCheck className="w-3 h-3" />
                      Active
                    </>
                  ) : (
                    <>
                      <ShieldAlert className="w-3 h-3" />
                      Not Enabled
                    </>
                  )}
                </span>
              )}
            </div>
            <p className="text-[11px] text-[#705E55] mt-0.5">
              Protect your admin login with RFC 6238 6-digit codes from Google Authenticator, Authy, or 1Password.
            </p>
          </div>
        </div>

        {!loading && !enabled && !setupData && (
          <button
            type="button"
            disabled={submitting}
            onClick={handleStartSetup}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#1F1916] hover:bg-[#382E26] text-[#F5D680] text-xs font-semibold transition-all cursor-pointer shrink-0 disabled:opacity-50"
          >
            {submitting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <ShieldCheck className="w-3.5 h-3.5" />}
            <span>Set Up 2FA</span>
          </button>
        )}

        {!loading && enabled && !showDisableForm && (
          <button
            type="button"
            onClick={() => {
              setShowDisableForm(true);
              setFeedback(null);
              setCurrentPassword('');
              setTotpCode('');
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-semibold transition-all cursor-pointer shrink-0"
          >
            Disable 2FA
          </button>
        )}
      </div>

      {feedback && (
        <div
          className={`p-3 rounded-xl text-xs flex items-center gap-2 border ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-rose-50 border-rose-200 text-rose-900'
          }`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          )}
          <span>{feedback.message}</span>
        </div>
      )}

      {setupData && !enabled && (
        <form onSubmit={handleEnableSubmit} className="space-y-4 pt-1">
          <div className="p-4 rounded-xl bg-[#FCFAF6] border border-[#E6DCC8] space-y-2.5 text-xs">
            <div className="font-semibold text-[#1F1916]">
              Step 1: Add this setup key to your Authenticator app
            </div>
            <p className="text-[11px] text-[#705E55]">
              Open Google Authenticator, Authy, or 1Password → Add account → Enter a setup key (Time-based / 6 digits):
            </p>
            <div className="flex items-center gap-2">
              <code className="flex-1 px-3 py-2 rounded-lg bg-white border border-[#DFCEAF] font-mono text-xs font-bold tracking-wider text-[#1F1916] break-all select-all">
                {setupData.secret}
              </code>
              <button
                type="button"
                onClick={handleCopySecret}
                className="inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-white border border-[#DFCEAF] hover:border-[#8F6E3B] text-xs font-semibold text-[#2C2114] cursor-pointer shrink-0"
              >
                {copiedSecret ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedSecret ? 'Copied' : 'Copy'}</span>
              </button>
            </div>
            <div>
              <a
                href={setupData.otpauthUri}
                className="text-[11px] font-semibold text-[#8F6E3B] underline hover:text-[#641A2A]"
              >
                Open directly in Authenticator app (otpauth://)
              </a>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="block text-[#2C2114] font-semibold mb-1.5">Current Admin Password</label>
              <input
                type="password"
                required
                autoComplete="current-password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="Verify your password"
                className="w-full px-3.5 py-2.5 bg-[#FCFAF6] border border-[#DFCEAF] rounded-xl text-[#1F1916] focus:outline-none focus:border-[#B38F24]"
              />
            </div>

            <div>
              <label className="block text-[#2C2114] font-semibold mb-1.5">6-Digit Authenticator Code</label>
              <input
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                required
                value={totpCode}
                onChange={(e) => setTotpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="123456"
                className="w-full px-3.5 py-2.5 bg-[#FCFAF6] border border-[#DFCEAF] rounded-xl text-[#1F1916] font-mono tracking-[0.25em] focus:outline-none focus:border-[#B38F24]"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => {
                setSetupData(null);
                setFeedback(null);
              }}
              className="px-4 py-2 rounded-xl border border-[#DFCEAF] text-xs font-semibold text-[#49341F] hover:bg-[#FAF7F2] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || totpCode.length !== 6 || !currentPassword}
              className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-[#1F1916] hover:bg-[#382E26] text-[#F5D680] text-xs font-semibold cursor-pointer disabled:opacity-50"
            >
              {submitting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <ShieldCheck className="w-3.5 h-3.5" />}
              <span>Verify &amp; Activate 2FA</span>
            </button>
          </div>
        </form>
      )}

      {showDisableForm && enabled && (
        <form onSubmit={handleDisableSubmit} className="space-y-4 pt-1">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="block text-[#2C2114] font-semibold mb-1.5">Current Admin Password</label>
              <input
                type="password"
                required
                autoComplete="current-password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="Enter current password"
                className="w-full px-3.5 py-2.5 bg-[#FCFAF6] border border-[#DFCEAF] rounded-xl text-[#1F1916] focus:outline-none focus:border-[#B38F24]"
              />
            </div>

            <div>
              <label className="block text-[#2C2114] font-semibold mb-1.5">Live 6-Digit Authenticator Code</label>
              <input
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                required
                value={totpCode}
                onChange={(e) => setTotpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="123456"
                className="w-full px-3.5 py-2.5 bg-[#FCFAF6] border border-[#DFCEAF] rounded-xl text-[#1F1916] font-mono tracking-[0.25em] focus:outline-none focus:border-[#B38F24]"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => {
                setShowDisableForm(false);
                setFeedback(null);
              }}
              className="px-4 py-2 rounded-xl border border-[#DFCEAF] text-xs font-semibold text-[#49341F] hover:bg-[#FAF7F2] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || totpCode.length !== 6 || !currentPassword}
              className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-rose-700 hover:bg-rose-800 text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
            >
              {submitting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : null}
              <span>Confirm Disable 2FA</span>
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
