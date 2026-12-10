'use client';

import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { AdminRole, AdminPermission } from '@/lib/security/rbac';

const ADMIN_SESSION_TIMEOUT_MS = 2 * 60 * 60 * 1000; // 2 hours
const LOGOUT_BROADCAST_KEY = 'yam_admin_logout_broadcast';
const LAST_ACTIVITY_KEY = 'yam_admin_last_activity';

export interface AdminActor {
  userId: string;
  role: AdminRole;
  email: string;
  name?: string;
  hasCustomPassword?: boolean;
  totpEnabled?: boolean;
}

export interface AdminContextType {
  actor: AdminActor | null;
  permissions: AdminPermission[];
  isAuthenticated: boolean;
  loading: boolean;
  sessionExpiresAt: number | null;
  sessionRemainingMs: number | null;
  hasPermission: (permission: AdminPermission) => boolean;
  refreshAuth: () => Promise<void>;
  logout: (reason?: 'manual' | 'session_expired') => Promise<void>;
  checkSession: () => Promise<void>;
}

export const AdminContext = createContext<AdminContextType>({
  actor: null,
  permissions: [],
  isAuthenticated: false,
  loading: true,
  sessionExpiresAt: null,
  sessionRemainingMs: null,
  hasPermission: () => false,
  refreshAuth: async () => {},
  logout: async () => {},
  checkSession: async () => {},
});

export const useAdmin = () => useContext(AdminContext);

export function AdminProvider({
  children,
  initialActor = null,
  initialPermissions = [],
  initialExpiresAt = null,
}: {
  children: React.ReactNode;
  initialActor?: AdminActor | null;
  initialPermissions?: AdminPermission[];
  initialExpiresAt?: number | null;
}) {
  const router = useRouter();
  const [actor, setActor] = useState<AdminActor | null>(initialActor);
  const [permissions, setPermissions] = useState<AdminPermission[]>(initialPermissions);
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(Boolean(initialActor));
  const [loading, setLoading] = useState<boolean>(!initialActor);
  const [sessionExpiresAt, setSessionExpiresAt] = useState<number | null>(
    initialExpiresAt || (initialActor ? Date.now() + ADMIN_SESSION_TIMEOUT_MS : null)
  );
  const [sessionRemainingMs, setSessionRemainingMs] = useState<number | null>(() => {
    const exp = initialExpiresAt || (initialActor ? Date.now() + ADMIN_SESSION_TIMEOUT_MS : null);
    return exp ? Math.max(0, exp - Date.now()) : null;
  });

  const checkingRef = useRef<boolean>(false);
  const lastCheckTimeRef = useRef<number>(0);
  const loggingOutRef = useRef<boolean>(false);
  const lastActivityRef = useRef<number>(Date.now());

  // Handle Manual or Automatic 2-Hour Logout (revokes server session + syncs across all open admin tabs)
  const handleLogout = useCallback(
    async (reason: 'manual' | 'session_expired' = 'manual') => {
      if (loggingOutRef.current) return;
      loggingOutRef.current = true;

      try {
        await fetch('/api/admin/logout', {
          method: 'POST',
          credentials: 'include',
        });
      } catch {
        // Continue client cleanup even if network already dropped
      }

      setActor(null);
      setPermissions([]);
      setIsAuthenticated(false);
      setSessionExpiresAt(null);
      setSessionRemainingMs(null);

      try {
        if (typeof window !== 'undefined') {
          window.localStorage.setItem(
            LOGOUT_BROADCAST_KEY,
            JSON.stringify({ reason, at: Date.now() })
          );
          window.localStorage.removeItem(LAST_ACTIVITY_KEY);
        }
      } catch {
        // Ignore storage errors in private browsing
      }

      const targetUrl = reason === 'session_expired' ? '/admin?reason=session_expired' : '/admin';
      // Hard navigate so Server Component AdminLayout immediately renders AdminLoginGate
      if (typeof window !== 'undefined') {
        window.location.assign(targetUrl);
      } else {
        router.push(targetUrl);
      }
    },
    [router]
  );

  // Authenticate session via /api/admin/me
  const checkSession = useCallback(
    async (force = false) => {
      const now = Date.now();
      if (!force && checkingRef.current) return;
      if (!force && now - lastCheckTimeRef.current < 2000) return;

      checkingRef.current = true;
      lastCheckTimeRef.current = now;

      try {
        const res = await fetch('/api/admin/me', {
          credentials: 'include',
          cache: 'no-store',
        });
        const data = await res.json().catch(() => ({}));

        if (res.ok && data.success && data.actor) {
          setActor(data.actor);
          setPermissions(data.permissions || []);
          setIsAuthenticated(true);
          const serverExp =
            typeof data.session?.expiresAt === 'number' && data.session.expiresAt > 0
              ? data.session.expiresAt
              : Date.now() + ADMIN_SESSION_TIMEOUT_MS;
          setSessionExpiresAt(serverExp);
          setSessionRemainingMs(Math.max(0, serverExp - Date.now()));
        } else {
          // If we were previously authenticated and server says 401, trigger auto-logout cleanup
          if (isAuthenticated && res.status === 401) {
            void handleLogout('session_expired');
            return;
          }
          setActor(null);
          setPermissions([]);
          setIsAuthenticated(false);
          setSessionExpiresAt(null);
          setSessionRemainingMs(null);
        }
      } catch (e) {
        console.error('Session check failed:', e);
      } finally {
        checkingRef.current = false;
        setLoading(false);
      }
    },
    [handleLogout, isAuthenticated]
  );

  useEffect(() => {
    checkSession();
  }, [checkSession]);

  // 2-Hour Automatic Session & Inactivity Logout Enforcement + Cross-Tab Sync
  useEffect(() => {
    if (!isAuthenticated || !sessionExpiresAt || typeof window === 'undefined') return;

    const now = Date.now();
    lastActivityRef.current = now;
    try {
      window.localStorage.setItem(LAST_ACTIVITY_KEY, String(now));
    } catch {
      // Ignore storage errors
    }

    const computeDeadline = (): number => {
      const idleDeadline = lastActivityRef.current + ADMIN_SESSION_TIMEOUT_MS;
      return Math.min(sessionExpiresAt, idleDeadline);
    };

    const enforceExpiry = () => {
      const remaining = computeDeadline() - Date.now();
      if (remaining <= 0) {
        setSessionRemainingMs(0);
        void handleLogout('session_expired');
        return true;
      }
      setSessionRemainingMs(remaining);
      return false;
    };

    // Immediate check in case token already expired
    if (enforceExpiry()) return;

    // Track user activity (throttled every 5s) for 2-hour inactivity tracking across tabs
    let lastRecorded = now;
    const recordActivity = () => {
      const t = Date.now();
      if (t - lastRecorded < 5000) return;
      lastRecorded = t;
      lastActivityRef.current = t;
      try {
        window.localStorage.setItem(LAST_ACTIVITY_KEY, String(t));
      } catch {
        // Ignore
      }
    };

    const activityEvents: Array<keyof WindowEventMap> = [
      'mousemove',
      'mousedown',
      'keydown',
      'touchstart',
      'scroll',
    ];
    activityEvents.forEach((evt) => window.addEventListener(evt, recordActivity, { passive: true }));

    // Cross-tab logout and activity sync
    const handleStorage = (e: StorageEvent) => {
      if (e.key === LOGOUT_BROADCAST_KEY && e.newValue) {
        let reason: 'manual' | 'session_expired' = 'manual';
        try {
          const parsed = JSON.parse(e.newValue);
          if (parsed?.reason === 'session_expired') reason = 'session_expired';
        } catch {
          // ignore
        }
        setActor(null);
        setPermissions([]);
        setIsAuthenticated(false);
        const target = reason === 'session_expired' ? '/admin?reason=session_expired' : '/admin';
        window.location.assign(target);
      } else if (e.key === LAST_ACTIVITY_KEY && e.newValue) {
        const parsed = Number(e.newValue);
        if (Number.isFinite(parsed) && parsed > lastActivityRef.current) {
          lastActivityRef.current = parsed;
        }
      }
    };
    window.addEventListener('storage', handleStorage);

    // Handle laptop sleep / waking up background tab
    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === 'visible') {
        if (!enforceExpiry()) {
          void checkSession();
        }
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityOrFocus);
    window.addEventListener('focus', handleVisibilityOrFocus);

    // Tick every second when < 5 minutes left for live countdown, otherwise every 15s (using 1s lightweight interval)
    const tickInterval = window.setInterval(() => {
      enforceExpiry();
    }, 1000);

    // Periodic server-side session verification every 5 minutes (catches remote revocation/deactivation)
    const serverVerifyInterval = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        void checkSession(true);
      }
    }, 5 * 60 * 1000);

    return () => {
      window.clearInterval(tickInterval);
      window.clearInterval(serverVerifyInterval);
      activityEvents.forEach((evt) => window.removeEventListener(evt, recordActivity));
      window.removeEventListener('storage', handleStorage);
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
      window.removeEventListener('focus', handleVisibilityOrFocus);
    };
  }, [isAuthenticated, sessionExpiresAt, handleLogout, checkSession]);

  const hasPermission = (permission: AdminPermission): boolean => {
    return permissions.includes(permission);
  };

  const refreshAuth = useCallback(async () => {
    await checkSession(true);
  }, [checkSession]);

  return (
    <AdminContext.Provider
      value={{
        actor,
        permissions,
        isAuthenticated,
        loading,
        sessionExpiresAt,
        sessionRemainingMs,
        hasPermission,
        refreshAuth,
        logout: handleLogout,
        checkSession,
      }}
    >
      {children}
    </AdminContext.Provider>
  );
}
