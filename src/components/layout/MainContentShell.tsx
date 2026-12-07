'use client';

import React, { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';

const FULLSCREEN_PREFIXES = [
  '/admin',
  '/invite',
  '/embed',
  '/template-',
  '/valentine',
  '/birthday',
  '/date-planner',
  '/preview',
  '/customize',
];

export function isFullscreenChromeHidden(pathname: string | null): boolean {
  if (!pathname) return false;
  return FULLSCREEN_PREFIXES.some((prefix) => pathname.startsWith(prefix));
}

export default function MainContentShell({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [inIframe, setInIframe] = useState(false);

  useEffect(() => {
    setInIframe(window.self !== window.top);
  }, []);

  const hideChrome = inIframe || isFullscreenChromeHidden(pathname);
  const hideMobileBottomNav =
    hideChrome || pathname?.startsWith('/cart') || pathname?.startsWith('/checkout');

  return (
    <main className={hideMobileBottomNav ? 'flex-1 min-h-0' : 'flex-1 pb-16 lg:pb-0'}>
      {children}
    </main>
  );
}
