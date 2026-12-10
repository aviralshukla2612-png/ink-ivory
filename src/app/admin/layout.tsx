import React from 'react';
import { cookies } from 'next/headers';
import { ADMIN_COOKIE_NAME, ensureFreshAdminRevocations, verifyAdminSessionToken } from '@/lib/auth';
import { normalizeAdminRole, ROLE_PERMISSIONS } from '@/lib/security/rbac';
import { store } from '@/lib/store';
import { AdminProvider, type AdminActor } from '@/context/AdminContext';
import { AdminPortalShell } from '@/components/admin/AdminPortalShell';
import { AdminLoginGate } from '@/components/admin/AdminLoginGate';

// Enforce per-request server-side verification for every /admin/* route
export const dynamic = 'force-dynamic';

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await ensureFreshAdminRevocations(0);
  const cookieStore = await cookies();
  const sessionCookie = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
  const verified = sessionCookie ? verifyAdminSessionToken(sessionCookie) : null;

  if (!verified) {
    return <AdminLoginGate />;
  }

  // Hydrate and verify active staff record server-side before rendering any admin sub-page
  const staffList = await store.listStaff();
  const matched =
    staffList.find((s) => s.id === verified.userId) ||
    (verified.userId === 'usr_admin_default' && verified.role === 'ADMIN'
      ? staffList.find((s) => s.role === 'ADMIN')
      : undefined);

  if (matched && matched.isActive === false) {
    return <AdminLoginGate />;
  }
  if (!matched && verified.userId !== 'usr_admin_default') {
    return <AdminLoginGate />;
  }

  const resolvedRole = normalizeAdminRole(matched?.role || verified.role);
  if (!resolvedRole) {
    return <AdminLoginGate />;
  }

  const initialActor: AdminActor = {
    userId: matched?.id || verified.userId,
    role: resolvedRole,
    email: matched?.email || verified.email,
    name: matched?.name || 'You Are Mine Admin',
    hasCustomPassword: Boolean(matched?.passwordHash),
    totpEnabled: Boolean(matched?.totpEnabled),
  };
  const initialPermissions = ROLE_PERMISSIONS[resolvedRole] || [];

  return (
    <AdminProvider
      initialActor={initialActor}
      initialPermissions={initialPermissions}
      initialExpiresAt={verified.expiresAt}
    >
      <AdminPortalShell>{children}</AdminPortalShell>
    </AdminProvider>
  );
}
