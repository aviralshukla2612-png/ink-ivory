'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Plus,
  Search,
  Trash2,
  RefreshCw,
  Loader2,
  Tag,
  CheckCircle2,
  AlertCircle,
  X,
  ToggleLeft,
  ToggleRight,
  Copy,
  Check,
  Zap,
  IndianRupee,
  Download,
  Edit,
} from 'lucide-react';
import { useAdmin } from '@/context/AdminContext';
import { apiRequest } from '@/lib/api/client';
import AdminPagination from '@/components/admin/AdminPagination';

interface CouponItem {
  id: string;
  code: string;
  discountType: 'PERCENTAGE' | 'FIXED';
  discountValue: number; // Paise for FIXED, percent (1-99) for PERCENTAGE
  minOrderValuePaise: number;
  maxDiscountPaise?: number;
  usageLimit?: number;
  usageCount: number;
  expiresAt?: string;
  isActive: boolean;
  isExpired?: boolean;
  limitReached?: boolean;
  effectivelyActive?: boolean;
  totalDiscountGivenPaise?: number;
  createdAt: string;
  updatedAt?: string;
}

function toCsvCell(value: unknown): string {
  const raw = String(value ?? '');
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${safe.replace(/"/g, '""')}"`;
}

function formatDateInputValue(iso?: string): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export default function AdminCouponsPage() {
  const { hasPermission } = useAdmin();
  const canManage = hasPermission('COUPONS_MANAGE');

  const [coupons, setCoupons] = useState<CouponItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [typeFilter, setTypeFilter] = useState('All');
  const [timeFilter, setTimeFilter] = useState('All');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [stats, setStats] = useState({
    totalCoupons: 0,
    activeCoupons: 0,
    inactiveCoupons: 0,
    totalUses: '0',
    totalDiscountGiven: '₹0',
  });

  // Create / Edit Modal State
  const [showModal, setShowModal] = useState(false);
  const [editingCoupon, setEditingCoupon] = useState<CouponItem | null>(null);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [deletingCoupon, setDeletingCoupon] = useState<CouponItem | null>(null);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Form State (human-readable rupees / percent)
  const [code, setCode] = useState('');
  const [discountType, setDiscountType] = useState<'PERCENTAGE' | 'FIXED'>('FIXED');
  const [discountInput, setDiscountInput] = useState<number>(100);
  const [maxDiscountRupees, setMaxDiscountRupees] = useState<string>('');
  const [minOrderRupees, setMinOrderRupees] = useState<number>(299);
  const [usageLimit, setUsageLimit] = useState<number>(500);
  const [expiryDate, setExpiryDate] = useState<string>('');
  const [isActive, setIsActive] = useState<boolean>(true);

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const showToast = (type: 'success' | 'error', message: string) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 4000);
  };

  const fetchCoupons = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiRequest<CouponItem[]>('/api/admin/coupons');
      if (res && res.data) {
        setCoupons(res.data);
        if (res.stats) setStats(res.stats);
      }
    } catch (err: any) {
      console.error('Failed to load coupons:', err);
      showToast('error', err?.message || 'Failed to load promo coupons.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCoupons();
  }, [fetchCoupons]);

  const openCreateModal = () => {
    setEditingCoupon(null);
    setCode('');
    setDiscountType('FIXED');
    setDiscountInput(100);
    setMaxDiscountRupees('');
    setMinOrderRupees(299);
    setUsageLimit(500);
    setExpiryDate('');
    setIsActive(true);
    setShowModal(true);
  };

  const openEditModal = (c: CouponItem) => {
    setEditingCoupon(c);
    setCode(c.code);
    setDiscountType(c.discountType);
    setDiscountInput(
      c.discountType === 'FIXED' ? Math.round((c.discountValue || 0) / 100) : Number(c.discountValue || 10)
    );
    setMaxDiscountRupees(
      c.maxDiscountPaise && c.maxDiscountPaise > 0 ? String(Math.round(c.maxDiscountPaise / 100)) : ''
    );
    setMinOrderRupees(Math.round((c.minOrderValuePaise ?? 0) / 100));
    setUsageLimit(c.usageLimit || 500);
    setExpiryDate(formatDateInputValue(c.expiresAt));
    setIsActive(Boolean(c.isActive));
    setShowModal(true);
  };

  const handleSaveCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canManage) return;

    const cleanCode = code.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
    if (cleanCode.length < 3) {
      showToast('error', 'Coupon code must be at least 3 alphanumeric characters.');
      return;
    }

    const numericInput = Number(discountInput);
    if (!Number.isFinite(numericInput) || numericInput <= 0) {
      showToast('error', 'Discount value must be greater than 0.');
      return;
    }
    if (discountType === 'PERCENTAGE' && numericInput > 99) {
      showToast('error', 'Percentage discount cannot exceed 99%.');
      return;
    }

    // Store FIXED values in paise (matching pricing.ts), PERCENTAGE as 1-99 integer
    const storedDiscountValue =
      discountType === 'FIXED' ? Math.round(numericInput * 100) : Math.round(numericInput);

    const parsedMaxCap =
      discountType === 'PERCENTAGE' && maxDiscountRupees.trim() !== '' && Number(maxDiscountRupees) > 0
        ? Math.round(Number(maxDiscountRupees) * 100)
        : null;

    const parsedExpiry = expiryDate.trim()
      ? new Date(`${expiryDate.trim()}T23:59:59.999Z`).toISOString()
      : null;

    setSaving(true);
    try {
      if (editingCoupon) {
        await apiRequest(`/api/admin/coupons/${encodeURIComponent(editingCoupon.id)}`, {
          method: 'PATCH',
          body: JSON.stringify({
            code: cleanCode,
            discountType,
            discountValue: storedDiscountValue,
            minOrderValuePaise: Math.max(0, Math.round(Number(minOrderRupees || 0) * 100)),
            maxDiscountPaise: parsedMaxCap,
            usageLimit: Math.max(1, Math.round(Number(usageLimit || 1))),
            expiresAt: parsedExpiry,
            isActive,
          }),
        });
        showToast('success', `Coupon ${cleanCode} updated successfully!`);
      } else {
        await apiRequest('/api/admin/coupons', {
          method: 'POST',
          body: JSON.stringify({
            code: cleanCode,
            discountType,
            discountValue: storedDiscountValue,
            minOrderValuePaise: Math.max(0, Math.round(Number(minOrderRupees || 0) * 100)),
            ...(parsedMaxCap ? { maxDiscountPaise: parsedMaxCap } : {}),
            usageLimit: Math.max(1, Math.round(Number(usageLimit || 500))),
            ...(parsedExpiry ? { expiresAt: parsedExpiry } : {}),
            isActive,
          }),
        });
        showToast('success', `Coupon ${cleanCode} created and live on Cart & Checkout!`);
      }

      setShowModal(false);
      setEditingCoupon(null);
      await fetchCoupons();
    } catch (err: any) {
      showToast('error', err?.message || 'Failed to save coupon.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (c: CouponItem) => {
    if (!canManage) return;
    setBusyId(c.id);
    try {
      await apiRequest(`/api/admin/coupons/${encodeURIComponent(c.id)}`, {
        method: 'PATCH',
        body: JSON.stringify({ isActive: !c.isActive }),
      });
      showToast('success', `Coupon ${c.code} ${!c.isActive ? 'activated' : 'paused'}.`);
      await fetchCoupons();
    } catch (err: any) {
      showToast('error', err?.message || 'Failed to update coupon status.');
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!canManage || !deletingCoupon) return;
    setBusyId(deletingCoupon.id);
    try {
      await apiRequest(`/api/admin/coupons/${encodeURIComponent(deletingCoupon.id)}`, {
        method: 'DELETE',
      });
      showToast('success', `Coupon ${deletingCoupon.code} deleted.`);
      setDeletingCoupon(null);
      await fetchCoupons();
    } catch (err: any) {
      showToast('error', err?.message || 'Failed to delete coupon.');
    } finally {
      setBusyId(null);
    }
  };

  const filteredCoupons = useMemo<CouponItem[]>(() => {
    const now = Date.now();
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);
    const weekAgo = now - 7 * 24 * 60 * 60 * 1000;
    const monthAgo = now - 30 * 24 * 60 * 60 * 1000;

    return coupons.filter((c) => {
      if (search && !c.code.toLowerCase().includes(search.trim().toLowerCase())) return false;

      const isExpired = c.isExpired ?? Boolean(c.expiresAt && now > new Date(c.expiresAt).getTime());
      const limitReached = c.limitReached ?? Boolean(c.usageLimit && c.usageCount >= c.usageLimit);
      const liveActive = c.effectivelyActive ?? Boolean(c.isActive && !isExpired && !limitReached);

      if (statusFilter === 'ACTIVE' && !liveActive) return false;
      if (statusFilter === 'INACTIVE' && liveActive) return false;
      if (typeFilter !== 'All' && c.discountType !== typeFilter) return false;

      if (timeFilter !== 'All') {
        const createdMs = new Date(c.createdAt || 0).getTime();
        if (timeFilter === 'TODAY' && createdMs < startOfToday.getTime()) return false;
        if (timeFilter === 'THIS_WEEK' && createdMs < weekAgo) return false;
        if (timeFilter === 'THIS_MONTH' && createdMs < monthAgo) return false;
      }

      return true;
    });
  }, [coupons, search, statusFilter, typeFilter, timeFilter]);

  useEffect(() => {
    setPage(1);
  }, [search, statusFilter, typeFilter, timeFilter]);

  const paginatedCoupons = useMemo<CouponItem[]>(() => {
    const start = (page - 1) * pageSize;
    return filteredCoupons.slice(start, start + pageSize);
  }, [filteredCoupons, page, pageSize]);

  const handleExportCsv = () => {
    if (filteredCoupons.length === 0) {
      showToast('error', 'No coupons available to export.');
      return;
    }
    const headers = [
      'Code',
      'Type',
      'Discount',
      'Max Discount (INR)',
      'Min Spend (INR)',
      'Used',
      'Usage Limit',
      'Total Discount Given (INR)',
      'Status',
      'Expires At',
      'Created At',
    ];
    const rows = filteredCoupons.map((c) => [
      c.code,
      c.discountType,
      c.discountType === 'FIXED' ? `INR ${Math.round(c.discountValue / 100)}` : `${c.discountValue}%`,
      c.maxDiscountPaise ? Math.round(c.maxDiscountPaise / 100) : '',
      Math.round((c.minOrderValuePaise ?? 0) / 100),
      c.usageCount || 0,
      c.usageLimit || '',
      Math.round((c.totalDiscountGivenPaise || 0) / 100),
      c.effectivelyActive ? 'ACTIVE' : c.isExpired ? 'EXPIRED' : c.limitReached ? 'LIMIT_REACHED' : 'PAUSED',
      c.expiresAt || 'No expiry',
      c.createdAt || '',
    ]);
    const csv = [headers, ...rows].map((row) => row.map(toCsvCell).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `you-are-mine-coupons-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    showToast('success', `Exported ${filteredCoupons.length} coupon(s) to CSV.`);
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Top Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-2 border-b border-[#EAD8C8]">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="text-[11px] font-mono tracking-wider uppercase px-2.5 py-0.5 rounded-full bg-[#FAF5EE] text-[#8C6D3B] border border-[#EAD8C8] font-semibold">
              PROMOTIONS &amp; DISCOUNTS • Coupon Management
            </span>
          </div>
          <h1 className="text-2xl lg:text-3xl font-serif font-bold text-[#1F1916] tracking-tight">
            Discount Coupons &amp; Vouchers
          </h1>
          <p className="text-xs text-[#705E55] mt-1">
            Create, edit, toggle, and track live promo codes — changes apply immediately to Website Cart, Checkout, and Mobile App.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#1F1916] bg-white border border-[#EAD8C8] rounded-xl hover:bg-[#FAF5EE] transition shadow-xs cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-[#8C6D3B]" />
            <span>Export CSV</span>
          </button>
          {canManage && (
            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#641A2A] hover:bg-[#4E1421] rounded-xl transition shadow-xs cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Create Promo Coupon</span>
            </button>
          )}
        </div>
      </div>

      {/* 5 Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="bg-white p-4.5 rounded-2xl border border-[#EAD8C8] shadow-xs flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-[#FAF5EE] border border-[#EAD8C8] flex items-center justify-center text-[#8C6D3B] shrink-0">
            <Tag className="w-6 h-6" />
          </div>
          <div>
            <div className="text-2xl font-serif font-bold text-[#1F1916] leading-none">
              {stats.totalCoupons}
            </div>
            <div className="text-xs text-[#705E55] font-medium mt-1">Total Coupons</div>
          </div>
        </div>

        <div className="bg-white p-4.5 rounded-2xl border border-[#EAD8C8] shadow-xs flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-600 shrink-0">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <div>
            <div className="text-2xl font-serif font-bold text-[#1F1916] leading-none">
              {stats.activeCoupons}
            </div>
            <div className="text-xs text-[#705E55] font-medium mt-1">Active Coupons</div>
          </div>
        </div>

        <div className="bg-white p-4.5 rounded-2xl border border-[#EAD8C8] shadow-xs flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-amber-50 border border-amber-100 flex items-center justify-center text-amber-600 shrink-0">
            <AlertCircle className="w-6 h-6" />
          </div>
          <div>
            <div className="text-2xl font-serif font-bold text-[#1F1916] leading-none">
              {stats.inactiveCoupons}
            </div>
            <div className="text-xs text-[#705E55] font-medium mt-1">Inactive / Expired</div>
          </div>
        </div>

        <div className="bg-white p-4.5 rounded-2xl border border-[#EAD8C8] shadow-xs flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-purple-50 border border-purple-100 flex items-center justify-center text-purple-600 shrink-0">
            <Zap className="w-6 h-6" />
          </div>
          <div>
            <div className="text-2xl font-serif font-bold text-[#1F1916] leading-none">
              {stats.totalUses}
            </div>
            <div className="text-xs text-[#705E55] font-medium mt-1">Total Uses</div>
          </div>
        </div>

        <div className="bg-white p-4.5 rounded-2xl border border-[#EAD8C8] shadow-xs flex items-center gap-4 col-span-2 lg:col-span-1">
          <div className="w-12 h-12 rounded-2xl bg-rose-50 border border-rose-100 flex items-center justify-center text-rose-600 shrink-0">
            <IndianRupee className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xl font-serif font-bold text-[#1F1916] leading-none">
              {stats.totalDiscountGiven}
            </div>
            <div className="text-xs text-[#705E55] font-medium mt-1">Total Discount Given</div>
          </div>
        </div>
      </div>

      {/* Toast Feedback */}
      {toast && (
        <div
          className={`flex items-center justify-between p-3.5 rounded-xl border text-xs font-medium ${
            toast.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          <div className="flex items-center gap-2">
            {toast.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            ) : (
              <AlertCircle className="w-4 h-4 text-rose-600" />
            )}
            <span>{toast.message}</span>
          </div>
          <button type="button" onClick={() => setToast(null)} className="p-0.5 cursor-pointer" aria-label="Dismiss">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Filter and Search Bar */}
      <div className="bg-white p-3.5 rounded-2xl border border-[#EAD8C8] shadow-xs flex flex-col md:flex-row items-center gap-3">
        <div className="relative flex-1 w-full">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#8C6D3B]" />
          <input
            type="text"
            placeholder="Search coupons by code..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-[#FAF5EE]/60 border border-[#EAD8C8] rounded-xl text-xs text-[#1F1916] placeholder-[#8C6D3B]/50 focus:outline-none focus:border-[#8C6D3B] focus:bg-white"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
          <select
            value={statusFilter}
            aria-label="Filter by Status"
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 bg-[#FAF5EE]/60 border border-[#EAD8C8] rounded-xl text-xs font-medium text-[#1F1916] focus:outline-none focus:border-[#8C6D3B] cursor-pointer"
          >
            <option value="All">All Statuses</option>
            <option value="ACTIVE">Active</option>
            <option value="INACTIVE">Inactive / Expired</option>
          </select>

          <select
            value={typeFilter}
            aria-label="Filter by Type"
            onChange={(e) => setTypeFilter(e.target.value)}
            className="px-3 py-2 bg-[#FAF5EE]/60 border border-[#EAD8C8] rounded-xl text-xs font-medium text-[#1F1916] focus:outline-none focus:border-[#8C6D3B] cursor-pointer"
          >
            <option value="All">All Types</option>
            <option value="FIXED">Flat INR</option>
            <option value="PERCENTAGE">Percentage</option>
          </select>

          <select
            value={timeFilter}
            aria-label="Filter by Time"
            onChange={(e) => setTimeFilter(e.target.value)}
            className="px-3 py-2 bg-[#FAF5EE]/60 border border-[#EAD8C8] rounded-xl text-xs font-medium text-[#1F1916] focus:outline-none focus:border-[#8C6D3B] cursor-pointer"
          >
            <option value="All">All Time</option>
            <option value="TODAY">Created Today</option>
            <option value="THIS_WEEK">Last 7 Days</option>
            <option value="THIS_MONTH">Last 30 Days</option>
          </select>

          <button
            type="button"
            onClick={() => fetchCoupons()}
            className="p-2 text-[#705E55] hover:text-[#1F1916] bg-[#FAF5EE] border border-[#EAD8C8] rounded-xl hover:border-[#8C6D3B] transition cursor-pointer"
            title="Refresh Table"
            aria-label="Refresh Table"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Coupons Table */}
      <div className="bg-white rounded-2xl border border-[#EAD8C8] shadow-xs overflow-hidden">
        {loading ? (
          <div className="py-24 flex flex-col items-center justify-center gap-2 text-[#705E55]">
            <Loader2 className="w-6 h-6 animate-spin text-[#8C6D3B]" />
            <span className="text-xs font-mono">Loading promo coupons...</span>
          </div>
        ) : filteredCoupons.length === 0 ? (
          <div className="py-20 text-center text-[#705E55]">
            <Tag className="w-10 h-10 text-[#8C6D3B]/40 mx-auto mb-2" />
            <h3 className="font-serif font-bold text-base text-[#1F1916]">No Coupons Found</h3>
            <p className="text-xs mt-1">Try clearing your filters or create a new coupon.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#FAF5EE] text-[#705E55] uppercase text-[10px] font-mono tracking-wider border-b border-[#EAD8C8]">
                <tr>
                  <th className="py-3 px-4 text-center w-14">Sr. No.</th>
                  <th className="py-3 px-4">Coupon Code</th>
                  <th className="py-3 px-4">Type</th>
                  <th className="py-3 px-4">Discount</th>
                  <th className="py-3 px-4">Min Spend</th>
                  <th className="py-3 px-4">Usage (Used / Limit)</th>
                  <th className="py-3 px-4 text-center">Status</th>
                  <th className="py-3 px-4">Validity</th>
                  <th className="py-3 px-4">Created On</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EAD8C8]/60">
                {paginatedCoupons.map((c, idx) => {
                  const srNo = (page - 1) * pageSize + idx + 1;
                  const limitVal = c.usageLimit || 500;
                  const pct = Math.min(100, Math.round(((c.usageCount || 0) / limitVal) * 100));
                  const fixedRupees = Math.round((c.discountValue || 0) / 100);
                  const maxCapRupees =
                    c.maxDiscountPaise && c.maxDiscountPaise > 0
                      ? Math.round(c.maxDiscountPaise / 100)
                      : null;
                  const isExpired =
                    c.isExpired ?? Boolean(c.expiresAt && Date.now() > new Date(c.expiresAt).getTime());
                  const limitReached =
                    c.limitReached ?? Boolean(c.usageLimit && (c.usageCount || 0) >= c.usageLimit);
                  const isRowBusy = busyId === c.id;

                  let statusLabel = 'ACTIVE';
                  let statusClasses = 'bg-emerald-50 text-emerald-700 border border-emerald-200';
                  let dotClass = 'bg-emerald-500';
                  if (!c.isActive) {
                    statusLabel = 'PAUSED';
                    statusClasses = 'bg-amber-50 text-amber-700 border border-amber-200';
                    dotClass = 'bg-amber-500';
                  } else if (isExpired) {
                    statusLabel = 'EXPIRED';
                    statusClasses = 'bg-rose-50 text-rose-700 border border-rose-200';
                    dotClass = 'bg-rose-500';
                  } else if (limitReached) {
                    statusLabel = 'LIMIT REACHED';
                    statusClasses = 'bg-slate-100 text-slate-700 border border-slate-200';
                    dotClass = 'bg-slate-500';
                  }

                  return (
                    <tr key={c.id} className="hover:bg-[#FAF5EE]/40 transition-colors">
                      <td className="py-3.5 px-4 text-center font-mono font-medium text-[#705E55]">
                        {srNo}
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono font-bold text-xs text-[#1F1916] bg-[#FAF5EE] px-2.5 py-1 rounded-lg border border-[#EAD8C8]">
                            {c.code}
                          </span>
                          <button
                            type="button"
                            onClick={() => copyToClipboard(c.code, `cpn-${c.id}`)}
                            className="p-1 text-[#8C6D3B] hover:text-[#1F1916] rounded transition cursor-pointer"
                            title="Copy Code"
                            aria-label="Copy Code"
                          >
                            {copiedId === `cpn-${c.id}` ? (
                              <Check className="w-3 h-3 text-emerald-600" />
                            ) : (
                              <Copy className="w-3 h-3" />
                            )}
                          </button>
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <span className="font-medium text-xs text-[#1F1916]">
                          {c.discountType === 'FIXED' ? 'Flat INR' : 'Percentage %'}
                        </span>
                      </td>

                      <td className="py-3.5 px-4 font-semibold text-xs text-[#8C6D3B]">
                        {c.discountType === 'FIXED' ? (
                          <span>₹{fixedRupees.toLocaleString('en-IN')} OFF</span>
                        ) : (
                          <div>
                            <span>{c.discountValue}% OFF</span>
                            {maxCapRupees !== null && (
                              <span className="block text-[10px] font-normal text-[#705E55]">
                                max ₹{maxCapRupees.toLocaleString('en-IN')}
                              </span>
                            )}
                          </div>
                        )}
                      </td>

                      <td className="py-3.5 px-4 text-xs text-[#705E55]">
                        ₹{Math.round((c.minOrderValuePaise ?? 0) / 100).toLocaleString('en-IN')}
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="w-28 space-y-1">
                          <div className="flex justify-between text-[10px] font-mono font-medium text-[#1F1916]">
                            <span>{c.usageCount || 0}</span>
                            <span className="text-[#705E55]">/ {limitVal}</span>
                          </div>
                          <div className="w-full h-1.5 bg-[#FAF5EE] border border-[#EAD8C8] rounded-full overflow-hidden">
                            <div
                              className="h-full bg-[#8C6D3B] rounded-full"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      </td>

                      <td className="py-3.5 px-4 text-center">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-mono uppercase font-semibold ${statusClasses}`}
                        >
                          <span className={`w-1.5 h-1.5 rounded-full ${dotClass}`} />
                          {statusLabel}
                        </span>
                      </td>

                      <td className="py-3.5 px-4 text-[#705E55] text-xs font-mono">
                        {c.expiresAt
                          ? `Till ${new Date(c.expiresAt).toLocaleDateString('en-IN', {
                              day: '2-digit',
                              month: 'short',
                              year: 'numeric',
                            })}`
                          : 'No expiry'}
                      </td>

                      <td className="py-3.5 px-4 text-[#705E55] text-xs">
                        {new Date(c.createdAt || Date.now()).toLocaleDateString('en-IN', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </td>

                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-1">
                          {canManage && (
                            <>
                              <button
                                type="button"
                                disabled={isRowBusy}
                                onClick={() => handleToggleActive(c)}
                                className="p-1.5 text-[#8C6D3B] hover:text-[#1F1916] hover:bg-[#FAF5EE] rounded-lg transition-colors cursor-pointer disabled:opacity-40"
                                title={c.isActive ? 'Pause Coupon' : 'Activate Coupon'}
                                aria-label={c.isActive ? 'Pause Coupon' : 'Activate Coupon'}
                              >
                                {c.isActive ? (
                                  <ToggleRight className="w-4 h-4 text-emerald-600" />
                                ) : (
                                  <ToggleLeft className="w-4 h-4 text-amber-600" />
                                )}
                              </button>
                              <button
                                type="button"
                                disabled={isRowBusy}
                                onClick={() => openEditModal(c)}
                                className="p-1.5 text-[#8C6D3B] hover:text-[#1F1916] hover:bg-[#FAF5EE] rounded-lg transition-colors cursor-pointer disabled:opacity-40"
                                title="Edit Coupon"
                                aria-label="Edit Coupon"
                              >
                                <Edit className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                disabled={isRowBusy}
                                onClick={() => setDeletingCoupon(c)}
                                className="p-1.5 text-rose-600 hover:text-rose-800 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer disabled:opacity-40"
                                title="Delete Coupon"
                                aria-label="Delete Coupon"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Pagination Footer */}
      <AdminPagination
        currentPage={page}
        totalItems={filteredCoupons.length}
        pageSize={pageSize}
        pageSizeOptions={[5, 10, 20]}
        itemName="coupons"
        onPageChange={(p) => setPage(p)}
        onPageSizeChange={(s) => {
          setPageSize(s);
          setPage(1);
        }}
      />

      {/* Create / Edit Coupon Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl border border-[#EAD8C8] shadow-2xl max-w-md w-full p-6 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-[#EAD8C8]">
              <div className="flex items-center gap-2">
                <Tag className="w-5 h-5 text-[#8C6D3B]" />
                <h3 className="font-serif font-bold text-lg text-[#1F1916]">
                  {editingCoupon ? `Edit Coupon: ${editingCoupon.code}` : 'Create Promo Coupon'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="p-1 text-[#705E55] hover:text-[#1F1916] rounded-lg cursor-pointer"
                aria-label="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveCoupon} className="mt-4 space-y-4">
              <div>
                <label className="text-xs font-semibold text-[#1F1916] block mb-1">
                  Coupon Code *
                </label>
                <input
                  type="text"
                  required
                  minLength={3}
                  maxLength={30}
                  placeholder="e.g. ROYAL100, SUMMER20"
                  value={code}
                  onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9_-]/g, ''))}
                  className="w-full px-3 py-2 bg-[#FAF5EE]/60 border border-[#EAD8C8] rounded-xl text-xs font-mono font-bold text-[#1F1916] focus:outline-none focus:border-[#8C6D3B]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-[#1F1916] block mb-1">
                    Discount Type
                  </label>
                  <select
                    value={discountType}
                    onChange={(e) => {
                      const next = e.target.value as 'PERCENTAGE' | 'FIXED';
                      setDiscountType(next);
                      if (next === 'PERCENTAGE' && discountInput > 99) setDiscountInput(20);
                    }}
                    className="w-full px-3 py-2 bg-[#FAF5EE]/60 border border-[#EAD8C8] rounded-xl text-xs font-medium text-[#1F1916] focus:outline-none focus:border-[#8C6D3B]"
                  >
                    <option value="FIXED">Flat INR (₹)</option>
                    <option value="PERCENTAGE">Percentage (%)</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-semibold text-[#1F1916] block mb-1">
                    {discountType === 'FIXED' ? 'Discount Amount (₹) *' : 'Discount Percent (%) *'}
                  </label>
                  <input
                    type="number"
                    required
                    min={1}
                    max={discountType === 'PERCENTAGE' ? 99 : 50000}
                    value={discountInput}
                    onChange={(e) => setDiscountInput(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-[#FAF5EE]/60 border border-[#EAD8C8] rounded-xl text-xs font-bold text-[#1F1916] focus:outline-none focus:border-[#8C6D3B]"
                  />
                </div>
              </div>

              {discountType === 'PERCENTAGE' && (
                <div>
                  <label className="text-xs font-semibold text-[#1F1916] block mb-1">
                    Max Discount Cap (₹, optional)
                  </label>
                  <input
                    type="number"
                    min={1}
                    placeholder="e.g. 150 (leave empty for no cap)"
                    value={maxDiscountRupees}
                    onChange={(e) => setMaxDiscountRupees(e.target.value)}
                    className="w-full px-3 py-2 bg-[#FAF5EE]/60 border border-[#EAD8C8] rounded-xl text-xs text-[#1F1916] focus:outline-none focus:border-[#8C6D3B]"
                  />
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-[#1F1916] block mb-1">
                    Min Spend (₹)
                  </label>
                  <input
                    type="number"
                    required
                    min={0}
                    value={minOrderRupees}
                    onChange={(e) => setMinOrderRupees(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-[#FAF5EE]/60 border border-[#EAD8C8] rounded-xl text-xs text-[#1F1916] focus:outline-none focus:border-[#8C6D3B]"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-[#1F1916] block mb-1">
                    Usage Limit
                  </label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={usageLimit}
                    onChange={(e) => setUsageLimit(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-[#FAF5EE]/60 border border-[#EAD8C8] rounded-xl text-xs text-[#1F1916] focus:outline-none focus:border-[#8C6D3B]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 items-end">
                <div>
                  <label className="text-xs font-semibold text-[#1F1916] block mb-1">
                    Expiry Date (optional)
                  </label>
                  <input
                    type="date"
                    value={expiryDate}
                    onChange={(e) => setExpiryDate(e.target.value)}
                    className="w-full px-3 py-2 bg-[#FAF5EE]/60 border border-[#EAD8C8] rounded-xl text-xs text-[#1F1916] focus:outline-none focus:border-[#8C6D3B]"
                  />
                </div>
                <label className="flex items-center gap-2 px-3 py-2 bg-[#FAF5EE]/60 border border-[#EAD8C8] rounded-xl text-xs font-medium text-[#1F1916] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isActive}
                    onChange={(e) => setIsActive(e.target.checked)}
                    className="accent-[#641A2A]"
                  />
                  <span>Active immediately</span>
                </label>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#EAD8C8]">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  disabled={saving}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-[#705E55] hover:bg-[#FAF5EE] transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving || !code.trim()}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-white bg-[#641A2A] hover:bg-[#4E1421] transition flex items-center gap-2 disabled:opacity-50 cursor-pointer"
                >
                  {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>{editingCoupon ? 'Save Changes' : 'Save Promo Coupon'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deletingCoupon && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl border border-[#EAD8C8] shadow-2xl max-w-sm w-full p-6">
            <h3 className="font-serif font-bold text-lg text-[#1F1916]">
              Delete Coupon {deletingCoupon.code}?
            </h3>
            <p className="text-xs text-[#705E55] mt-2 leading-relaxed">
              This will permanently remove <span className="font-mono font-bold">{deletingCoupon.code}</span> from Cart, Checkout, and Mobile App. Past paid orders using this code will remain untouched.
            </p>
            <div className="flex items-center justify-end gap-2.5 mt-5 pt-3 border-t border-[#EAD8C8]">
              <button
                type="button"
                onClick={() => setDeletingCoupon(null)}
                disabled={busyId === deletingCoupon.id}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-[#705E55] hover:bg-[#FAF5EE] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                disabled={busyId === deletingCoupon.id}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                {busyId === deletingCoupon.id && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>Delete Coupon</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
