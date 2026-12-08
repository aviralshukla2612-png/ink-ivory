'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { AlertTriangle, Lock } from 'lucide-react';
import { isFullscreenChromeHidden } from '@/components/layout/MainContentShell';

export interface PublicPlatformSettings {
  platformName: string;
  supportEmail: string;
  supportPhone: string;
  defaultCurrency: 'INR' | 'USD' | string;
  maintenanceMode: boolean;
  allowNewRegistrations: boolean;
  maxAudioUploadBytes: number;
  maxImageUploadBytes: number;
  maxVideoUploadBytes: number;
  updatedAt?: string;
}

const DEFAULT_PUBLIC_SETTINGS: PublicPlatformSettings = {
  platformName: 'You Are Mine',
  supportEmail: 'concierge@youaremine.online',
  supportPhone: '+91 (0) 11 4982 9200',
  defaultCurrency: 'INR',
  maintenanceMode: false,
  allowNewRegistrations: true,
  maxAudioUploadBytes: 25 * 1024 * 1024,
  maxImageUploadBytes: 10 * 1024 * 1024,
  maxVideoUploadBytes: 40 * 1024 * 1024,
};

const INR_TO_USD_RATE = 85;

interface PlatformSettingsContextValue {
  settings: PublicPlatformSettings;
  loaded: boolean;
  refreshSettings: () => Promise<void>;
  formatPrice: (amountINR: number) => string;
}

const PlatformSettingsContext = createContext<PlatformSettingsContextValue>({
  settings: DEFAULT_PUBLIC_SETTINGS,
  loaded: false,
  refreshSettings: async () => {},
  formatPrice: (amountINR: number) => `₹${amountINR}`,
});

export function usePlatformSettings() {
  return useContext(PlatformSettingsContext);
}

export function PlatformSettingsProvider({ children }: { children: React.ReactNode }) {
  const [settings, setSettings] = useState<PublicPlatformSettings>(DEFAULT_PUBLIC_SETTINGS);
  const [loaded, setLoaded] = useState(false);

  const refreshSettings = useCallback(async () => {
    try {
      const res = await fetch('/api/settings/public', { cache: 'no-store' });
      const data = await res.json();
      if (res.ok && data?.success && data?.data) {
        setSettings((prev) => ({ ...prev, ...data.data }));
      }
    } catch {
      // Keep graceful defaults on transient network error
    } finally {
      setLoaded(true);
    }
  }, []);

  useEffect(() => {
    refreshSettings();
  }, [refreshSettings]);

  const formatPrice = useCallback(
    (amountINR: number) => {
      if (settings.defaultCurrency === 'USD') {
        const usd = Math.max(1, amountINR / INR_TO_USD_RATE);
        return `$${usd.toFixed(2)}`;
      }
      return `₹${amountINR}`;
    },
    [settings.defaultCurrency]
  );

  return (
    <PlatformSettingsContext.Provider value={{ settings, loaded, refreshSettings, formatPrice }}>
      {children}
    </PlatformSettingsContext.Provider>
  );
}

/**
 * Displays live Maintenance Mode or Paused Registrations notices across public storefront pages.
 * Never interrupts Admin Portal, live published invitations, or embedded template previews.
 */
export function PlatformStatusBanner() {
  const pathname = usePathname();
  const { settings } = usePlatformSettings();

  if (typeof window !== 'undefined' && window.self !== window.top) return null;
  if (!pathname) return null;
  if (pathname.startsWith('/admin')) return null;
  if (isFullscreenChromeHidden(pathname) && !pathname.startsWith('/customize')) return null;

  if (settings.maintenanceMode) {
    return (
      <div className="w-full bg-[#241B14] border-b border-[#D4AF37]/40 text-[#FAF4E8] px-4 py-2.5 text-xs z-40">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-center gap-2 text-center">
          <AlertTriangle className="w-4 h-4 text-[#E5B942] shrink-0" />
          <span className="font-semibold text-[#F5DC9B]">Scheduled Maintenance:</span>
          <span>
            Publishing and new orders are temporarily paused while we upgrade {settings.platformName}. Existing invitations stay live.
          </span>
          {settings.supportEmail ? (
            <a
              href={`mailto:${settings.supportEmail}`}
              className="underline text-[#E5B942] hover:text-white ml-1 font-medium"
            >
              {settings.supportEmail}
            </a>
          ) : null}
        </div>
      </div>
    );
  }

  if (!settings.allowNewRegistrations && pathname.startsWith('/customize')) {
    return (
      <div className="w-full bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2 text-xs z-40">
        <div className="max-w-7xl mx-auto flex items-center justify-center gap-2 text-center">
          <Lock className="w-3.5 h-3.5 text-amber-700 shrink-0" />
          <span>
            New draft creation and customer registrations are currently paused by {settings.platformName}.
          </span>
        </div>
      </div>
    );
  }

  return null;
}
