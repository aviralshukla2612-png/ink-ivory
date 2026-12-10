'use client';

import React, { useState } from 'react';
import NextImage from 'next/image';
import {
  AlertCircle,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
  ShieldCheck,
} from 'lucide-react';

export function AdminLoginGate() {
  const [loginMode, setLoginMode] = useState<'password' | 'key'>('password');
  const [emailInput, setEmailInput] = useState<string>('');
  const [passwordInput, setPasswordInput] = useState<string>('');
  const [adminKeyInput, setAdminKeyInput] = useState<string>('');
  const [totpCodeInput, setTotpCodeInput] = useState<string>('');
  const [requiresTotp, setRequiresTotp] = useState<boolean>(false);
  const [showSecret, setShowSecret] = useState<boolean>(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authenticating, setAuthenticating] = useState<boolean>(false);

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthenticating(true);
    setAuthError(null);

    try {
      const basePayload =
        loginMode === 'key'
          ? { adminKey: adminKeyInput.trim() }
          : { email: emailInput.trim(), password: passwordInput.trim() };
      const payload = totpCodeInput.trim()
        ? { ...basePayload, totpCode: totpCodeInput.trim() }
        : basePayload;

      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(payload),
      });
      const data = await res.json();

      if (res.ok && data.success) {
        setPasswordInput('');
        setAdminKeyInput('');
        setTotpCodeInput('');
        // Reload so the Server Component AdminLayout re-verifies the HttpOnly cookie and mounts the portal
        window.location.reload();
      } else {
        if (data.requiresTotp) {
          setRequiresTotp(true);
        }
        setAuthError(data.error || 'Authentication rejected. Access denied.');
      }
    } catch {
      setAuthError('Authentication server unreachable. Please verify network.');
    } finally {
      setAuthenticating(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#14110E] flex items-center justify-center p-4 relative overflow-hidden">
      <div className="absolute top-1/4 -left-20 w-96 h-96 bg-[#D4AF37]/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-1/4 -right-20 w-96 h-96 bg-[#641A2A]/20 rounded-full blur-3xl pointer-events-none" />

      <div className="relative z-10 max-w-md w-full bg-[#1C1814] border border-[#382E24] rounded-3xl p-8 sm:p-10 shadow-2xl text-center">
        <div className="flex items-center justify-center mx-auto mb-6">
          <div className="px-5 py-3.5 bg-[#25201A] border border-[#3E3429] rounded-2xl shadow-lg">
            <NextImage
              src="/logo-dark-bg.webp"
              alt="You Are Mine"
              width={220}
              height={65}
              className="h-12 sm:h-14 w-auto object-contain"
              priority
            />
          </div>
        </div>

        <span className="text-[11px] uppercase tracking-[0.3em] font-semibold text-[#D4AF37] block mb-2">
          You Are Mine Security Gateway
        </span>
        <h1 className="font-serif text-2xl sm:text-3xl font-medium text-[#FAF8F5] mb-2 tracking-tight">
          Executive Admin Access
        </h1>
        <p className="text-xs text-[#A69B8D] leading-relaxed mb-5 font-normal">
          Sign in with your executive credentials to manage invitation templates, customer orders, and financial operations.
        </p>

        <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[#25201A] border border-[#382E24] mb-5">
          <button
            type="button"
            onClick={() => {
              setLoginMode('password');
              setAuthError(null);
            }}
            className={`py-2 rounded-lg text-[11px] font-semibold uppercase tracking-wider transition-all cursor-pointer ${
              loginMode === 'password'
                ? 'bg-[#D4AF37] text-[#1C1814] shadow-sm'
                : 'text-[#A69B8D] hover:text-[#FAF8F5]'
            }`}
          >
            ID &amp; Password
          </button>
          <button
            type="button"
            onClick={() => {
              setLoginMode('key');
              setAuthError(null);
            }}
            className={`py-2 rounded-lg text-[11px] font-semibold uppercase tracking-wider transition-all cursor-pointer ${
              loginMode === 'key'
                ? 'bg-[#D4AF37] text-[#1C1814] shadow-sm'
                : 'text-[#A69B8D] hover:text-[#FAF8F5]'
            }`}
          >
            Master Key
          </button>
        </div>

        <form onSubmit={handleLoginSubmit} className="space-y-4 text-left">
          {loginMode === 'password' ? (
            <>
              <div>
                <label className="block text-[11px] uppercase tracking-wider font-semibold text-[#C4B7A6] mb-1.5">
                  Admin ID or Email
                </label>
                <input
                  type="text"
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  placeholder="admin@youaremine.online or custom Admin ID"
                  autoComplete="username"
                  required
                  className="w-full px-4 py-3 rounded-xl bg-[#28221B] border border-[#44382B] text-sm text-[#FAF8F5] placeholder-[#776B5D] focus:outline-none focus:ring-2 focus:ring-[#D4AF37] transition-all"
                />
              </div>

              <div>
                <label className="block text-[11px] uppercase tracking-wider font-semibold text-[#C4B7A6] mb-1.5">
                  Password
                </label>
                <div className="relative">
                  <input
                    type={showSecret ? 'text' : 'password'}
                    value={passwordInput}
                    onChange={(e) => setPasswordInput(e.target.value)}
                    placeholder="••••••••••••"
                    autoComplete="current-password"
                    required
                    className="w-full pl-4 pr-11 py-3 rounded-xl bg-[#28221B] border border-[#44382B] text-sm text-[#FAF8F5] placeholder-[#776B5D] focus:outline-none focus:ring-2 focus:ring-[#D4AF37] transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShowSecret((prev) => !prev)}
                    aria-label={showSecret ? 'Hide password' : 'Show password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#A69B8D] hover:text-[#FAF8F5] p-1 cursor-pointer"
                  >
                    {showSecret ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            </>
          ) : (
            <div>
              <label className="block text-[11px] uppercase tracking-wider font-semibold text-[#C4B7A6] mb-1.5">
                Admin Master Security Key
              </label>
              <div className="relative">
                <KeyRound className="w-4 h-4 text-[#A69B8D] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type={showSecret ? 'text' : 'password'}
                  value={adminKeyInput}
                  onChange={(e) => setAdminKeyInput(e.target.value)}
                  placeholder="ADMIN_SECRET_KEY from server env"
                  autoComplete="off"
                  required
                  className="w-full pl-10 pr-11 py-3 rounded-xl bg-[#28221B] border border-[#44382B] text-sm text-[#FAF8F5] placeholder-[#776B5D] focus:outline-none focus:ring-2 focus:ring-[#D4AF37] transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowSecret((prev) => !prev)}
                  aria-label={showSecret ? 'Hide key' : 'Show key'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#A69B8D] hover:text-[#FAF8F5] p-1 cursor-pointer"
                >
                  {showSecret ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
          )}

          {requiresTotp && (
            <div>
              <label className="block text-[11px] uppercase tracking-wider font-semibold text-[#D4AF37] mb-1.5">
                Authenticator Code (2FA)
              </label>
              <input
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                value={totpCodeInput}
                onChange={(e) => setTotpCodeInput(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="6-digit code"
                required
                className="w-full px-4 py-3 rounded-xl bg-[#28221B] border border-[#D4AF37]/60 text-sm text-[#FAF8F5] tracking-[0.35em] text-center font-mono placeholder-[#776B5D] focus:outline-none focus:ring-2 focus:ring-[#D4AF37] transition-all"
              />
            </div>
          )}

          {authError && (
            <div className="p-3 rounded-xl bg-red-950/60 border border-red-800 text-red-200 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-red-400" />
              <span>{authError}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={authenticating}
            className="w-full py-3.5 rounded-xl bg-gradient-to-r from-[#D4AF37] to-[#B38F24] hover:from-[#E5C158] hover:to-[#C49E33] text-[#1C1814] font-semibold text-xs uppercase tracking-widest transition-all shadow-lg hover:shadow-[#D4AF37]/20 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
          >
            {authenticating ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Verifying Credentials...</span>
              </>
            ) : (
              <>
                <ShieldCheck className="w-4 h-4" />
                <span>Unlock Admin Portal</span>
              </>
            )}
          </button>
        </form>

        <div className="mt-8 pt-6 border-t border-[#2C241D] flex items-center justify-center gap-2 text-[10.5px] text-[#7A6E5F]">
          <Lock className="w-3.5 h-3.5 text-[#D4AF37]" />
          <span>Protected by Server-Side Session Gate, HMAC-SHA256 &amp; Rate Limiting</span>
        </div>
      </div>
    </div>
  );
}
