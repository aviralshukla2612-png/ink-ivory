'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  ShieldAlert,
  Plus,
  Trash2,
  RefreshCw,
  Loader2,
  CheckCircle2,
  AlertCircle,
  X,
  Shield,
  KeyRound,
  Eye,
  EyeOff,
  Lock,
  UserCog,
  Pencil,
} from 'lucide-react';
import { useAdmin } from '@/context/AdminContext';
import { apiRequest } from '@/lib/api/client';

interface StaffUser {
  id: string;
  email: string;
  name: string;
  role: 'ADMIN' | 'FINANCE' | 'CONTENT_MANAGER' | 'SUPPORT';
  isActive?: boolean;
  createdAt: string;
}

export default function AdminStaffPage() {
  const { hasPermission, actor, refreshAuth } = useAdmin();
  const canManage = hasPermission('STAFF_MANAGE');

  const [staff, setStaff] = useState<StaffUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [inviting, setInviting] = useState(false);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Own Admin Login ID & Password form state
  const [adminDisplayName, setAdminDisplayName] = useState('');
  const [adminLoginId, setAdminLoginId] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [credTotpCode, setCredTotpCode] = useState('');
  const [credRequiresTotp, setCredRequiresTotp] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrentPass, setShowCurrentPass] = useState(false);
  const [showNewPass, setShowNewPass] = useState(false);
  const [savingCredentials, setSavingCredentials] = useState(false);

  // New staff modal state
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [invitePassword, setInvitePassword] = useState('');
  const [showInvitePass, setShowInvitePass] = useState(false);
  const [role, setRole] = useState<'ADMIN' | 'FINANCE' | 'CONTENT_MANAGER' | 'SUPPORT'>('SUPPORT');
  const [inviteAdminPassword, setInviteAdminPassword] = useState('');
  const [inviteTotpCode, setInviteTotpCode] = useState('');

  // Edit existing staff modal state (change ID / reset password / rename / promote)
  const [editingStaff, setEditingStaff] = useState<StaffUser | null>(null);
  const [editName, setEditName] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editPassword, setEditPassword] = useState('');
  const [editPendingRole, setEditPendingRole] = useState<StaffUser['role'] | null>(null);
  const [editAdminPassword, setEditAdminPassword] = useState('');
  const [editTotpCode, setEditTotpCode] = useState('');
  const [showEditPass, setShowEditPass] = useState(false);
  const [savingEdit, setSavingEdit] = useState(false);

  const showToast = (type: 'success' | 'error', message: string) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 4500);
  };

  useEffect(() => {
    if (actor) {
      setAdminLoginId(actor.email || '');
      setAdminDisplayName(actor.name || 'You Are Mine Admin');
    }
  }, [actor]);

  const fetchStaff = useCallback(async () => {
    if (!canManage) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const res = await apiRequest<StaffUser[]>('/api/admin/staff');
      if (res.success && res.data) {
        setStaff(res.data);
      } else {
        showToast('error', res.error?.message || 'Failed to load staff list.');
      }
    } catch {
      showToast('error', 'Network error fetching staff directory.');
    } finally {
      setLoading(false);
    }
  }, [canManage]);

  useEffect(() => {
    fetchStaff();
  }, [fetchStaff]);

  const handleUpdateCredentials = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentPassword) {
      showToast('error', 'Please enter your current password to confirm changes.');
      return;
    }
    if ((actor?.totpEnabled || credRequiresTotp) && credTotpCode.trim().length < 6) {
      showToast('error', 'Please enter your 6-digit authenticator code (2FA).');
      return;
    }
    if (newPassword && newPassword.length < 8) {
      showToast('error', 'New password must be at least 8 characters long.');
      return;
    }
    if (newPassword && newPassword !== confirmPassword) {
      showToast('error', 'New password and confirm password do not match.');
      return;
    }

    setSavingCredentials(true);
    try {
      const payload: Record<string, string> = {
        currentPassword,
      };
      if (credTotpCode.trim()) payload.totpCode = credTotpCode.trim();
      if (adminLoginId.trim()) payload.newEmail = adminLoginId.trim().toLowerCase();
      if (adminDisplayName.trim()) payload.name = adminDisplayName.trim();
      if (newPassword) payload.newPassword = newPassword;

      const res = await fetch('/api/admin/me', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));

      if (res.ok && data.success) {
        setCurrentPassword('');
        setCredTotpCode('');
        setCredRequiresTotp(false);
        setNewPassword('');
        setConfirmPassword('');
        await refreshAuth();
        if (canManage) await fetchStaff();
        showToast(
          'success',
          newPassword
            ? `Admin Login ID (${data.actor?.email}) & Password updated successfully!`
            : `Admin account updated (${data.actor?.email})!`
        );
      } else {
        if (data?.requiresTotp) setCredRequiresTotp(true);
        showToast('error', data?.error?.message || data?.error || data?.message || 'Failed to update credentials.');
      }
    } catch {
      showToast('error', 'Network error updating admin credentials.');
    } finally {
      setSavingCredentials(false);
    }
  };

  const handleInviteStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim()) return;
    if (!invitePassword || invitePassword.length < 8) {
      showToast('error', 'Initial password is required and must be at least 8 characters.');
      return;
    }
    if (role === 'ADMIN' && !inviteAdminPassword) {
      showToast('error', 'Enter your current admin password to create a Full Administrator.');
      return;
    }

    setInviting(true);
    try {
      const payload: Record<string, string> = {
        name: name.trim(),
        email: email.trim().toLowerCase(),
        role,
        password: invitePassword,
      };
      if (role === 'ADMIN' && inviteAdminPassword) {
        payload.currentPassword = inviteAdminPassword;
        if (inviteTotpCode.trim()) payload.totpCode = inviteTotpCode.trim();
      }

      const res = await apiRequest<StaffUser>('/api/admin/staff', {
        method: 'POST',
        body: JSON.stringify(payload),
      });

      if (res.success && res.data) {
        showToast('success', `Staff member ${res.data.name} created.`);
        setShowInviteModal(false);
        setName('');
        setEmail('');
        setInvitePassword('');
        setInviteAdminPassword('');
        setInviteTotpCode('');
        fetchStaff();
      } else {
        showToast('error', res.error?.message || 'Failed to create staff member.');
      }
    } catch {
      showToast('error', 'Network error inviting staff member.');
    } finally {
      setInviting(false);
    }
  };

  const openEditStaffModal = (s: StaffUser, pendingRole: StaffUser['role'] | null = null) => {
    setEditingStaff(s);
    setEditName(s.name || '');
    setEditEmail(s.email || '');
    setEditPassword('');
    setEditPendingRole(pendingRole);
    setEditAdminPassword('');
    setEditTotpCode('');
    setShowEditPass(false);
  };

  const handleSaveStaffEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingStaff) return;
    if (editPassword && editPassword.length < 8) {
      showToast('error', 'New password must be at least 8 characters.');
      return;
    }

    const isTargetAdmin = editingStaff.role === 'ADMIN';
    const isPromoting = !isTargetAdmin && editPendingRole === 'ADMIN';
    const isEmailChanged =
      editEmail.trim().toLowerCase() !== (editingStaff.email || '').toLowerCase();
    const needsStepUp = isPromoting || (isTargetAdmin && (Boolean(editPassword) || isEmailChanged));

    if (needsStepUp && !editAdminPassword) {
      showToast('error', 'Enter your current admin password to confirm administrator security changes.');
      return;
    }

    setSavingEdit(true);
    try {
      const payload: Record<string, string> = {};
      if (editName.trim()) payload.name = editName.trim();
      if (editEmail.trim()) payload.email = editEmail.trim().toLowerCase();
      if (editPassword) payload.password = editPassword;
      if (editPendingRole) payload.role = editPendingRole;
      if (needsStepUp && editAdminPassword) {
        payload.currentPassword = editAdminPassword;
        if (editTotpCode.trim()) payload.totpCode = editTotpCode.trim();
      }

      const res = await apiRequest<StaffUser>(`/api/admin/staff/${encodeURIComponent(editingStaff.id)}`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
      });

      if (res.success) {
        showToast('success', `Updated login credentials for ${editName || editingStaff.name}.`);
        setEditingStaff(null);
        setEditPendingRole(null);
        setEditAdminPassword('');
        setEditTotpCode('');
        await refreshAuth();
        fetchStaff();
      } else {
        showToast('error', res.error?.message || 'Failed to update staff account.');
      }
    } catch {
      showToast('error', 'Network error updating staff account.');
    } finally {
      setSavingEdit(false);
    }
  };

  const handleRoleChange = async (staffMember: StaffUser, newRole: StaffUser['role']) => {
    if (newRole === 'ADMIN' && staffMember.role !== 'ADMIN') {
      openEditStaffModal(staffMember, 'ADMIN');
      return;
    }
    try {
      const res = await apiRequest<StaffUser>(`/api/admin/staff/${encodeURIComponent(staffMember.id)}`, {
        method: 'PATCH',
        body: JSON.stringify({ role: newRole }),
      });

      if (res.success) {
        showToast('success', `Role updated to ${newRole}.`);
        fetchStaff();
      } else {
        showToast('error', res.error?.message || 'Failed to update role.');
      }
    } catch {
      showToast('error', 'Network error updating staff role.');
    }
  };

  const handleDeleteStaff = async (userId: string, staffName: string) => {
    if (!confirm(`Are you sure you want to revoke access for "${staffName || userId}"?`)) return;

    try {
      const res = await apiRequest(`/api/admin/staff/${encodeURIComponent(userId)}`, {
        method: 'DELETE',
      });

      if (res.success) {
        showToast('success', `Staff member "${staffName || userId}" removed.`);
        fetchStaff();
      } else {
        showToast('error', res.error?.message || 'Failed to remove staff member.');
      }
    } catch {
      showToast('error', 'Network error removing staff.');
    }
  };

  const getRoleBadge = (r: string) => {
    switch (r) {
      case 'ADMIN':
        return (
          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-semibold bg-[#FBF4E1] text-[#8F671B] border border-[#E5C982]">
            Admin
          </span>
        );
      case 'FINANCE':
        return (
          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200">
            Finance Director
          </span>
        );
      case 'CONTENT_MANAGER':
        return (
          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-semibold bg-purple-50 text-purple-800 border border-purple-200">
            Creative Editor
          </span>
        );
      case 'SUPPORT':
        return (
          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-semibold bg-stone-100 text-stone-700 border border-stone-200">
            Concierge Specialist
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-medium bg-stone-100 text-stone-700">
            {r}
          </span>
        );
    }
  };

  const passwordMismatch = Boolean(confirmPassword && newPassword !== confirmPassword);

  return (
    <div className="space-y-6">
      {toast && (
        <div
          className={`fixed top-5 right-5 z-50 flex items-center gap-2.5 px-4 py-3 rounded-xl shadow-lg text-xs font-medium border transition-all ${
            toast.type === 'success'
              ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
              : 'bg-rose-50 border-rose-300 text-rose-900'
          }`}
        >
          {toast.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          )}
          <span>{toast.message}</span>
        </div>
      )}

      {/* Page Header — Crisp Light Ivory & Gold Luxury Theme */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#E6DCC8]">
        <div>
          <span className="inline-flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-[0.2em] text-[#8F6E3B] mb-1">
            <ShieldAlert className="w-3.5 h-3.5 text-[#B38F24]" />
            Access Control &amp; Security
          </span>
          <h1 className="text-2xl lg:text-3xl font-serif font-bold text-[#1F1916] tracking-tight">
            Staff &amp; Role Permissions
          </h1>
          <p className="text-xs text-[#705E55] mt-1">
            Update your Admin Login ID &amp; Password, and manage authorized staff privileges across the portal.
          </p>
        </div>

        <div className="flex items-center gap-2.5 self-start sm:self-auto">
          <button
            type="button"
            onClick={fetchStaff}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white border border-[#DFCEAF] hover:border-[#8F6E3B] text-xs font-semibold text-[#2C2114] transition-all shadow-2xs cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-[#8F6E3B] ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
          {canManage && (
            <button
              type="button"
              onClick={() => setShowInviteModal(true)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-[#D4AF37] to-[#B38F24] hover:from-[#DFBC49] hover:to-[#C09B2D] text-[#1C1814] text-xs font-bold shadow-sm transition-all cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Invite Staff Member</span>
            </button>
          )}
        </div>
      </div>

      {/* =================================================================== */}
      {/* ADMIN LOGIN ID & PASSWORD MANAGEMENT CARD                           */}
      {/* =================================================================== */}
      <section
        id="credentials"
        className="bg-white border border-[#E6DCC8] rounded-2xl shadow-xs overflow-hidden"
      >
        <div className="px-6 py-4 bg-[#FCFAF6] border-b border-[#EFE7D5] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#FBF4E1] to-[#F1E2BC] border border-[#E5C982] flex items-center justify-center text-[#8F671B] shrink-0">
              <KeyRound className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-serif font-bold text-[#1F1916]">
                Change Admin Login ID &amp; Password
              </h2>
              <p className="text-[11.5px] text-[#705E55]">
                Signed in as{' '}
                <span className="font-mono font-semibold text-[#2C2114]">
                  {actor?.email || 'admin@youaremine.online'}
                </span>{' '}
                • Updates apply immediately and keep your current session active.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto">
            {getRoleBadge(actor?.role || 'ADMIN')}
            {actor?.hasCustomPassword ? (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                <Lock className="w-3 h-3" />
                Custom Password Active
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-800 border border-amber-200">
                <Lock className="w-3 h-3" />
                Using Default Key
              </span>
            )}
          </div>
        </div>

        <form onSubmit={handleUpdateCredentials} className="p-6 space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#2C2114] mb-1.5">
                Admin Login ID / Email
              </label>
              <input
                type="text"
                required
                value={adminLoginId}
                onChange={(e) => setAdminLoginId(e.target.value)}
                placeholder="e.g. admin@youaremine.online or master_admin"
                autoComplete="username"
                className="w-full px-3.5 py-2.5 text-xs rounded-xl bg-[#FCFAF6] border border-[#DFCEAF] text-[#1F1916] placeholder-[#9E8975] focus:outline-none focus:ring-2 focus:ring-[#D4AF37]/40 focus:border-[#B38F24]"
              />
              <p className="text-[10.5px] text-[#7A634E] mt-1">
                Use either an email address or a custom username (no spaces) to sign in.
              </p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#2C2114] mb-1.5">
                Admin Display Name
              </label>
              <input
                type="text"
                required
                value={adminDisplayName}
                onChange={(e) => setAdminDisplayName(e.target.value)}
                placeholder="e.g. You Are Mine Admin"
                className="w-full px-3.5 py-2.5 text-xs rounded-xl bg-[#FCFAF6] border border-[#DFCEAF] text-[#1F1916] placeholder-[#9E8975] focus:outline-none focus:ring-2 focus:ring-[#D4AF37]/40 focus:border-[#B38F24]"
              />
              <p className="text-[10.5px] text-[#7A634E] mt-1">
                Shown across staff directory and audit logs.
              </p>
            </div>
          </div>

          <div className="pt-3 border-t border-[#F0E8D8] grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#2C2114] mb-1.5">
                Current Password <span className="text-rose-600">*</span>
              </label>
              <div className="relative">
                <input
                  type={showCurrentPass ? 'text' : 'password'}
                  required
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="Enter current password"
                  autoComplete="current-password"
                  className="w-full pl-3.5 pr-10 py-2.5 text-xs rounded-xl bg-[#FCFAF6] border border-[#DFCEAF] text-[#1F1916] placeholder-[#9E8975] focus:outline-none focus:ring-2 focus:ring-[#D4AF37]/40 focus:border-[#B38F24]"
                />
                <button
                  type="button"
                  onClick={() => setShowCurrentPass((v) => !v)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#8F7A65] hover:text-[#2C2114] p-1 cursor-pointer"
                  aria-label={showCurrentPass ? 'Hide current password' : 'Show current password'}
                >
                  {showCurrentPass ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                </button>
              </div>
              <p className="text-[10.5px] text-[#7A634E] mt-1">
                {actor?.hasCustomPassword
                  ? 'Required to verify your identity.'
                  : 'Enter your current admin password.'}
              </p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#2C2114] mb-1.5">
                New Password <span className="text-[#8F7A65] font-normal">(optional)</span>
              </label>
              <div className="relative">
                <input
                  type={showNewPass ? 'text' : 'password'}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Min 8 characters"
                  autoComplete="new-password"
                  className="w-full pl-3.5 pr-10 py-2.5 text-xs rounded-xl bg-[#FCFAF6] border border-[#DFCEAF] text-[#1F1916] placeholder-[#9E8975] focus:outline-none focus:ring-2 focus:ring-[#D4AF37]/40 focus:border-[#B38F24]"
                />
                <button
                  type="button"
                  onClick={() => setShowNewPass((v) => !v)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#8F7A65] hover:text-[#2C2114] p-1 cursor-pointer"
                  aria-label={showNewPass ? 'Hide new password' : 'Show new password'}
                >
                  {showNewPass ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                </button>
              </div>
              <p className="text-[10.5px] text-[#7A634E] mt-1">
                Leave blank if you only want to change your Login ID or name.
              </p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#2C2114] mb-1.5">
                Confirm New Password
              </label>
              <input
                type={showNewPass ? 'text' : 'password'}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                disabled={!newPassword}
                placeholder="Re-enter new password"
                autoComplete="new-password"
                className={`w-full px-3.5 py-2.5 text-xs rounded-xl bg-[#FCFAF6] border text-[#1F1916] placeholder-[#9E8975] focus:outline-none focus:ring-2 disabled:opacity-50 ${
                  passwordMismatch
                    ? 'border-rose-400 focus:ring-rose-200'
                    : 'border-[#DFCEAF] focus:ring-[#D4AF37]/40 focus:border-[#B38F24]'
                }`}
              />
              {passwordMismatch ? (
                <p className="text-[10.5px] text-rose-600 font-medium mt-1">Passwords do not match.</p>
              ) : (
                <p className="text-[10.5px] text-[#7A634E] mt-1">
                  Encrypted with salted scrypt hashing before saving.
                </p>
              )}
            </div>
          </div>

          {(actor?.totpEnabled || credRequiresTotp) && (
            <div className="max-w-xs">
              <label className="block text-xs font-semibold text-[#2C2114] mb-1.5">
                Authenticator Code (2FA) <span className="text-rose-600">*</span>
              </label>
              <input
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                required
                value={credTotpCode}
                onChange={(e) => setCredTotpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="6-digit code"
                className="w-full px-3.5 py-2.5 text-xs rounded-xl bg-[#FCFAF6] border border-[#D4AF37] text-[#1F1916] font-mono tracking-[0.25em] placeholder-[#9E8975] focus:outline-none focus:ring-2 focus:ring-[#D4AF37]/40"
              />
              <p className="text-[10.5px] text-[#7A634E] mt-1">
                Required because 2FA is active on your account.
              </p>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <span className="text-[11px] text-[#7A634E] flex items-center gap-1.5">
              <Shield className="w-3.5 h-3.5 text-[#8F6E3B]" />
              Protected with salted scrypt password hashing and 2FA support.
            </span>

            <button
              type="submit"
              disabled={savingCredentials || passwordMismatch}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#1F1916] hover:bg-[#332922] text-[#FAF5EE] text-xs font-semibold shadow-sm transition-all cursor-pointer disabled:opacity-50"
            >
              {savingCredentials ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-[#D4AF37]" />
                  <span>Updating Credentials...</span>
                </>
              ) : (
                <>
                  <UserCog className="w-3.5 h-3.5 text-[#D4AF37]" />
                  <span>Update Admin ID &amp; Password</span>
                </>
              )}
            </button>
          </div>
        </form>
      </section>

      {/* =================================================================== */}
      {/* STAFF DIRECTORY TABLE — HIGH-CONTRAST LIGHT IVORY DESIGN            */}
      {/* =================================================================== */}
      {canManage && (
      <section className="bg-white border border-[#E6DCC8] rounded-2xl shadow-xs overflow-hidden">
        <div className="px-6 py-4 bg-[#FCFAF6] border-b border-[#EFE7D5] flex items-center justify-between">
          <div>
            <h2 className="text-base font-serif font-bold text-[#1F1916]">
              Authorized Staff Directory
            </h2>
            <p className="text-[11px] text-[#705E55] mt-0.5">
              {staff.length} authorized {staff.length === 1 ? 'account' : 'accounts'} with admin portal access
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F8F4EC] border-b border-[#E8DFC8] text-[#695034] font-semibold uppercase tracking-wider text-[10.5px]">
              <tr>
                <th className="py-3.5 px-5">Staff Member</th>
                <th className="py-3.5 px-5">Login ID / Email</th>
                <th className="py-3.5 px-5">Role Privileges</th>
                <th className="py-3.5 px-5">Status</th>
                <th className="py-3.5 px-5">Member Since</th>
                <th className="py-3.5 px-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F0E8D8] text-[#2C2114]">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-14 text-center text-[#705E55]">
                    <Loader2 className="w-5 h-5 animate-spin mx-auto mb-2 text-[#B38F24]" />
                    Loading staff directory...
                  </td>
                </tr>
              ) : staff.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-14 text-center text-[#705E55]">
                    No staff members found.
                  </td>
                </tr>
              ) : (
                staff.map((s) => {
                  const isSelf = actor?.userId === s.id || actor?.email?.toLowerCase() === s.email?.toLowerCase();
                  return (
                    <tr key={s.id} className="hover:bg-[#FAF7F0] transition-colors">
                      <td className="py-3.5 px-5 font-semibold text-[#1F1916]">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#FBF4E1] to-[#EED9A4] border border-[#DEC17A] flex items-center justify-center text-[#7A5615] font-serif font-bold text-xs shrink-0 uppercase">
                            {(s.name || s.email || 'A').charAt(0)}
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="truncate">{s.name || 'Admin User'}</span>
                              {isSelf && (
                                <span className="px-1.5 py-0.5 rounded bg-[#F5EEDB] text-[#8F6E3B] text-[9.5px] font-bold uppercase tracking-wider">
                                  You
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-5 font-mono text-[11.5px] text-[#5E4D3E]">
                        {s.email}
                      </td>
                      <td className="py-3.5 px-5">
                        {canManage && !isSelf ? (
                          <select
                            value={s.role}
                            onChange={(e) => handleRoleChange(s, e.target.value as StaffUser['role'])}
                            className="px-2.5 py-1.5 text-xs font-medium bg-[#FCFAF6] border border-[#DFCEAF] rounded-lg text-[#2C2114] focus:outline-none focus:border-[#B38F24] cursor-pointer"
                          >
                            <option value="ADMIN">Admin</option>
                            <option value="FINANCE">Finance</option>
                            <option value="CONTENT_MANAGER">Content Manager</option>
                            <option value="SUPPORT">Support</option>
                          </select>
                        ) : (
                          getRoleBadge(s.role)
                        )}
                      </td>
                      <td className="py-3.5 px-5">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                          Active
                        </span>
                      </td>
                      <td className="py-3.5 px-5 text-[#705E55]">
                        {s.createdAt ? new Date(s.createdAt).toLocaleDateString() : '—'}
                      </td>
                      <td className="py-3.5 px-5 text-right">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          {canManage && !isSelf && (
                            <button
                              type="button"
                              onClick={() => openEditStaffModal(s)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#FAF7F0] hover:bg-[#EFE6D5] border border-[#E4D8BA] text-[#5C4523] text-[11px] font-semibold transition-colors cursor-pointer"
                              title="Edit Login ID or Reset Password"
                            >
                              <Pencil className="w-3 h-3" />
                              <span>Edit ID / Pass</span>
                            </button>
                          )}
                          {canManage && !isSelf && (
                            <button
                              type="button"
                              onClick={() => handleDeleteStaff(s.id, s.name)}
                              className="p-1.5 rounded-lg hover:bg-rose-50 text-[#8F7A65] hover:text-rose-600 border border-transparent hover:border-rose-200 transition-colors cursor-pointer"
                              title="Revoke Access"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>
      )}

      {/* Invite Staff Modal — Crisp Light Luxury Style */}
      {showInviteModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <div className="w-full max-w-md bg-white border border-[#E6DCC8] rounded-2xl shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 bg-[#FCFAF6] border-b border-[#EFE7D5]">
              <h3 className="text-base font-serif font-bold text-[#1F1916] flex items-center gap-2">
                <Shield className="w-4 h-4 text-[#B38F24]" />
                Invite Staff Member
              </h3>
              <button
                type="button"
                onClick={() => setShowInviteModal(false)}
                className="text-[#8F7A65] hover:text-[#1F1916] p-1 rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleInviteStaff} className="p-6 space-y-4 text-xs">
              <div>
                <label className="block text-[#2C2114] font-semibold mb-1.5">Full Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Radhika Sharma"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-[#FCFAF6] border border-[#DFCEAF] rounded-xl text-[#1F1916] placeholder-[#9E8975] focus:outline-none focus:border-[#B38F24]"
                />
              </div>

              <div>
                <label className="block text-[#2C2114] font-semibold mb-1.5">Login ID or Work Email</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. support@youaremine.online"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-[#FCFAF6] border border-[#DFCEAF] rounded-xl text-[#1F1916] placeholder-[#9E8975] focus:outline-none focus:border-[#B38F24]"
                />
              </div>

              <div>
                <label className="block text-[#2C2114] font-semibold mb-1.5">Initial Password</label>
                <div className="relative">
                  <input
                    type={showInvitePass ? 'text' : 'password'}
                    required
                    minLength={8}
                    placeholder="Minimum 8 characters"
                    value={invitePassword}
                    onChange={(e) => setInvitePassword(e.target.value)}
                    className="w-full pl-3.5 pr-10 py-2.5 bg-[#FCFAF6] border border-[#DFCEAF] rounded-xl text-[#1F1916] placeholder-[#9E8975] focus:outline-none focus:border-[#B38F24]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowInvitePass((v) => !v)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#8F7A65] hover:text-[#2C2114] p-1 cursor-pointer"
                  >
                    {showInvitePass ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-[#2C2114] font-semibold mb-1.5">Assigned Role</label>
                <select
                  value={role}
                  onChange={(e: any) => setRole(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-[#FCFAF6] border border-[#DFCEAF] rounded-xl text-[#1F1916] focus:outline-none focus:border-[#B38F24]"
                >
                  <option value="SUPPORT">Support Concierge (Inquiries, Customers)</option>
                  <option value="CONTENT_MANAGER">Content Manager (Templates, Builder, Media)</option>
                  <option value="FINANCE">Finance Director (Orders, Payments, Refunds, Coupons)</option>
                  <option value="ADMIN">Full Administrator</option>
                </select>
              </div>

              {role === 'ADMIN' && (
                <div className="p-3.5 rounded-xl bg-amber-50/70 border border-[#E5C982] space-y-3">
                  <p className="text-[11px] font-semibold text-[#6F4E17]">
                    Step-Up Verification Required for New Administrator
                  </p>
                  <div>
                    <label className="block text-[#2C2114] font-semibold mb-1">
                      Your Current Admin Password <span className="text-rose-600">*</span>
                    </label>
                    <input
                      type="password"
                      required
                      value={inviteAdminPassword}
                      onChange={(e) => setInviteAdminPassword(e.target.value)}
                      placeholder="Confirm your current password"
                      className="w-full px-3 py-2 bg-white border border-[#DFCEAF] rounded-lg text-[#1F1916] focus:outline-none focus:border-[#B38F24]"
                    />
                  </div>
                  {actor?.totpEnabled && (
                    <div>
                      <label className="block text-[#2C2114] font-semibold mb-1">
                        Your 6-Digit Authenticator Code (2FA) <span className="text-rose-600">*</span>
                      </label>
                      <input
                        type="text"
                        inputMode="numeric"
                        maxLength={6}
                        required
                        value={inviteTotpCode}
                        onChange={(e) => setInviteTotpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                        placeholder="6-digit code"
                        className="w-full px-3 py-2 bg-white border border-[#DFCEAF] rounded-lg text-[#1F1916] font-mono tracking-[0.25em] focus:outline-none focus:border-[#B38F24]"
                      />
                    </div>
                  )}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-3 border-t border-[#F0E8D8]">
                <button
                  type="button"
                  onClick={() => setShowInviteModal(false)}
                  className="px-4 py-2 text-[#5E4D3E] hover:bg-[#F5F2EB] rounded-xl font-medium cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={inviting}
                  className="inline-flex items-center gap-1.5 px-5 py-2 font-bold bg-gradient-to-r from-[#D4AF37] to-[#B38F24] hover:from-[#DFBC49] hover:to-[#C09B2D] text-[#1C1814] rounded-xl shadow-sm disabled:opacity-50 cursor-pointer"
                >
                  {inviting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  Create Staff Account
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Existing Staff Credentials Modal */}
      {editingStaff && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <div className="w-full max-w-md bg-white border border-[#E6DCC8] rounded-2xl shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 bg-[#FCFAF6] border-b border-[#EFE7D5]">
              <h3 className="text-base font-serif font-bold text-[#1F1916] flex items-center gap-2">
                <KeyRound className="w-4 h-4 text-[#B38F24]" />
                Edit Staff Login ID &amp; Password
              </h3>
              <button
                type="button"
                onClick={() => setEditingStaff(null)}
                className="text-[#8F7A65] hover:text-[#1F1916] p-1 rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSaveStaffEdit} className="p-6 space-y-4 text-xs">
              <div>
                <label className="block text-[#2C2114] font-semibold mb-1.5">Display Name</label>
                <input
                  type="text"
                  required
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-[#FCFAF6] border border-[#DFCEAF] rounded-xl text-[#1F1916] focus:outline-none focus:border-[#B38F24]"
                />
              </div>

              <div>
                <label className="block text-[#2C2114] font-semibold mb-1.5">Login ID / Email</label>
                <input
                  type="text"
                  required
                  value={editEmail}
                  onChange={(e) => setEditEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-[#FCFAF6] border border-[#DFCEAF] rounded-xl text-[#1F1916] focus:outline-none focus:border-[#B38F24]"
                />
              </div>

              <div>
                <label className="block text-[#2C2114] font-semibold mb-1.5">
                  Reset Password <span className="text-[#8F7A65] font-normal">(optional, min 8 chars)</span>
                </label>
                <div className="relative">
                  <input
                    type={showEditPass ? 'text' : 'password'}
                    placeholder="Leave blank to keep existing password"
                    value={editPassword}
                    onChange={(e) => setEditPassword(e.target.value)}
                    className="w-full pl-3.5 pr-10 py-2.5 bg-[#FCFAF6] border border-[#DFCEAF] rounded-xl text-[#1F1916] placeholder-[#9E8975] focus:outline-none focus:border-[#B38F24]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowEditPass((v) => !v)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#8F7A65] hover:text-[#2C2114] p-1 cursor-pointer"
                  >
                    {showEditPass ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>

              {(editPendingRole === 'ADMIN' ||
                (editingStaff.role === 'ADMIN' &&
                  (Boolean(editPassword) ||
                    editEmail.trim().toLowerCase() !== (editingStaff.email || '').toLowerCase()))) && (
                <div className="p-3.5 rounded-xl bg-amber-50/70 border border-[#E5C982] space-y-3">
                  <p className="text-[11px] font-semibold text-[#6F4E17]">
                    {editPendingRole === 'ADMIN'
                      ? 'Confirm Promotion to Full Administrator'
                      : 'Step-Up Verification Required for Administrator Credentials'}
                  </p>
                  <div>
                    <label className="block text-[#2C2114] font-semibold mb-1">
                      Your Current Admin Password <span className="text-rose-600">*</span>
                    </label>
                    <input
                      type="password"
                      required
                      value={editAdminPassword}
                      onChange={(e) => setEditAdminPassword(e.target.value)}
                      placeholder="Confirm your current password"
                      className="w-full px-3 py-2 bg-white border border-[#DFCEAF] rounded-lg text-[#1F1916] focus:outline-none focus:border-[#B38F24]"
                    />
                  </div>
                  {actor?.totpEnabled && (
                    <div>
                      <label className="block text-[#2C2114] font-semibold mb-1">
                        Your 6-Digit Authenticator Code (2FA) <span className="text-rose-600">*</span>
                      </label>
                      <input
                        type="text"
                        inputMode="numeric"
                        maxLength={6}
                        required
                        value={editTotpCode}
                        onChange={(e) => setEditTotpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                        placeholder="6-digit code"
                        className="w-full px-3 py-2 bg-white border border-[#DFCEAF] rounded-lg text-[#1F1916] font-mono tracking-[0.25em] focus:outline-none focus:border-[#B38F24]"
                      />
                    </div>
                  )}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-3 border-t border-[#F0E8D8]">
                <button
                  type="button"
                  onClick={() => setEditingStaff(null)}
                  className="px-4 py-2 text-[#5E4D3E] hover:bg-[#F5F2EB] rounded-xl font-medium cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingEdit}
                  className="inline-flex items-center gap-1.5 px-5 py-2 font-bold bg-[#1F1916] hover:bg-[#332922] text-[#FAF5EE] rounded-xl shadow-sm disabled:opacity-50 cursor-pointer"
                >
                  {savingEdit && <Loader2 className="w-3.5 h-3.5 animate-spin text-[#D4AF37]" />}
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
