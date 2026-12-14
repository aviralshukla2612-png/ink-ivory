'use client';

import React, { useEffect, useState } from 'react';
import { AdminPortalShell } from '@/components/admin/AdminPortalShell';
import { Plus, Pencil, Trash2, CheckCircle2, EyeOff, Star, X } from 'lucide-react';

interface TestimonialRecord {
  id: string;
  name: string;
  role: string;
  quote: string;
  rating: number;
  image: string;
  href: string;
  approved: boolean;
}

const THEME_PRESETS = [
  { label: 'Sheesh Mahal Theme', image: '/images/templates/sheesh-mahal-card.webp', href: '/templates/sheesh-mahal-mirror-palace-wedding' },
  { label: 'Royal Navy Theme', image: '/images/templates/royal-navy-wedding-card.jpg', href: '/templates/the-royal-navy-wedding' },
  { label: 'Paper Palace Theme', image: '/images/templates/udaipur-palace-wedding-card.webp', href: '/templates/paper-palace-wedding' },
  { label: 'Thirumanam Theme', image: '/images/templates/thirumanam-temple-card.webp', href: '/templates/thirumanam-south-indian-temple-wedding' },
  { label: 'Jaipur Palace Theme', image: '/images/templates/jaipur-royal-story-card.webp', href: '/templates/royal-jaipur-palace-story' },
  { label: 'Mughal Archway Theme', image: '/images/templates/mughal-archway-card.webp', href: '/templates/royal-mughal-archway-wedding' },
  { label: 'Lakeside Terrace Theme', image: '/images/templates/lakeside-palace-card.webp', href: '/templates/royal-terrace-palace-wedding' },
  { label: 'Botanical Birthday Theme', image: '/images/birthday/birthday-preview-card.webp', href: '/templates/interactive-birthday-celebration' },
];

export default function AdminTestimonialsPage() {
  const [items, setItems] = useState<TestimonialRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<TestimonialRecord | null>(null);
  const [creating, setCreating] = useState(false);

  const [name, setName] = useState('');
  const [role, setRole] = useState('Sheesh Mahal Theme');
  const [quote, setQuote] = useState('');
  const [rating, setRating] = useState(5);
  const [image, setImage] = useState(THEME_PRESETS[0].image);
  const [href, setHref] = useState(THEME_PRESETS[0].href);
  const [approved, setApproved] = useState(true);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/testimonials');
      const json = await res.json();
      if (json.success) setItems(json.data || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const openCreate = () => {
    setEditing(null);
    setName('');
    setRole(THEME_PRESETS[0].label);
    setQuote('');
    setRating(5);
    setImage(THEME_PRESETS[0].image);
    setHref(THEME_PRESETS[0].href);
    setApproved(true);
    setCreating(true);
  };

  const openEdit = (t: TestimonialRecord) => {
    setCreating(false);
    setEditing(t);
    setName(t.name);
    setRole(t.role);
    setQuote(t.quote);
    setRating(t.rating || 5);
    setImage(t.image);
    setHref(t.href);
    setApproved(t.approved !== false);
  };

  const closeForm = () => {
    setCreating(false);
    setEditing(null);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !quote.trim()) return;
    setSaving(true);
    try {
      const method = editing ? 'PATCH' : 'POST';
      const payload = editing
        ? { id: editing.id, name, role, quote, rating, image, href, approved }
        : { name, role, quote, rating, image, href, approved };
      const res = await fetch('/api/admin/testimonials', {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        closeForm();
        await load();
      }
    } finally {
      setSaving(false);
    }
  };

  const toggleApprove = async (t: TestimonialRecord) => {
    await fetch('/api/admin/testimonials', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: t.id, approved: !t.approved }),
    });
    await load();
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this testimonial?')) return;
    await fetch(`/api/admin/testimonials?id=${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    await load();
  };

  return (
    <AdminPortalShell>
      <div className="p-6 max-w-6xl mx-auto">
        <div className="flex items-center justify-between gap-4 mb-6">
          <div>
            <h1 className="text-2xl font-serif font-bold text-[#23180D]">Testimonials & Reviews</h1>
            <p className="text-sm text-[#7A644E]">
              Manage couple reviews, approve frontend submissions, and edit cards shown on the homepage.
            </p>
          </div>
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#1E140B] text-white text-sm font-semibold hover:bg-[#3A2818] cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Add Testimonial
          </button>
        </div>

        {(creating || editing) && (
          <form
            onSubmit={handleSave}
            className="mb-8 bg-white border border-[#E5D7C3] rounded-2xl p-6 shadow-sm space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-[#23180D]">
                {editing ? 'Edit Testimonial' : 'New Testimonial'}
              </h2>
              <button type="button" onClick={closeForm} className="text-[#7A644E] hover:text-[#23180D]">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#7A644E] mb-1">
                  Couple / Author Name
                </label>
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  placeholder="e.g. Aarav & Meera"
                  className="w-full px-3.5 py-2 rounded-xl border border-[#DFD2BE] text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#7A644E] mb-1">
                  Theme / Occasion Preset
                </label>
                <select
                  value={role}
                  onChange={(e) => {
                    const preset = THEME_PRESETS.find((p) => p.label === e.target.value);
                    setRole(e.target.value);
                    if (preset) {
                      setImage(preset.image);
                      setHref(preset.href);
                    }
                  }}
                  className="w-full px-3.5 py-2 rounded-xl border border-[#DFD2BE] text-sm bg-white"
                >
                  {THEME_PRESETS.map((p) => (
                    <option key={p.label} value={p.label}>
                      {p.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#7A644E] mb-1">
                Review Quote
              </label>
              <textarea
                value={quote}
                onChange={(e) => setQuote(e.target.value)}
                required
                rows={3}
                placeholder="Write their review..."
                className="w-full px-3.5 py-2 rounded-xl border border-[#DFD2BE] text-sm"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-center">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#7A644E] mb-1">
                  Rating (1-5)
                </label>
                <select
                  value={rating}
                  onChange={(e) => setRating(Number(e.target.value))}
                  className="w-full px-3.5 py-2 rounded-xl border border-[#DFD2BE] text-sm bg-white"
                >
                  {[5, 4, 3, 2, 1].map((n) => (
                    <option key={n} value={n}>
                      {n} Stars
                    </option>
                  ))}
                </select>
              </div>

              <label className="inline-flex items-center gap-2 text-sm font-medium text-[#23180D] pt-4">
                <input
                  type="checkbox"
                  checked={approved}
                  onChange={(e) => setApproved(e.target.checked)}
                  className="rounded"
                />
                Visible on Homepage
              </label>

              <div className="flex justify-end gap-2 pt-4">
                <button
                  type="button"
                  onClick={closeForm}
                  className="px-4 py-2 rounded-xl border border-[#DFD2BE] text-sm"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 rounded-xl bg-[#1E140B] text-white text-sm font-semibold disabled:opacity-50"
                >
                  {saving ? 'Saving...' : 'Save'}
                </button>
              </div>
            </div>
          </form>
        )}

        {loading ? (
          <p className="text-sm text-[#7A644E]">Loading testimonials...</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {items.map((item) => (
              <div
                key={item.id}
                className="bg-white border border-[#E5D7C3] rounded-2xl p-4 flex gap-4 items-start shadow-sm"
              >
                <img
                  src={item.image}
                  alt={item.name}
                  className="w-16 h-20 rounded-xl object-cover border border-[#E5D7C3] shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-serif font-semibold text-[#23180D] truncate">{item.name}</h3>
                    <span className="inline-flex items-center gap-0.5 text-xs text-[#C6A467] shrink-0">
                      <Star className="w-3.5 h-3.5 fill-current" /> {item.rating}
                    </span>
                  </div>
                  <p className="text-xs font-medium text-[#9A7440]">{item.role}</p>
                  <p className="text-xs text-[#5E4B3B] mt-1.5 line-clamp-2">“{item.quote}”</p>
                  <div className="flex items-center gap-2 mt-3">
                    <button
                      type="button"
                      onClick={() => toggleApprove(item)}
                      className={`inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-lg border cursor-pointer ${
                        item.approved
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : 'bg-amber-50 text-amber-700 border-amber-200'
                      }`}
                    >
                      {item.approved ? <CheckCircle2 className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                      {item.approved ? 'Live' : 'Hidden'}
                    </button>
                    <button
                      type="button"
                      onClick={() => openEdit(item)}
                      className="inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-lg border border-[#DFD2BE] text-[#23180D] hover:bg-[#FAF6F0] cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" /> Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(item.id)}
                      className="inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-lg border border-red-200 text-red-600 hover:bg-red-50 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Delete
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </AdminPortalShell>
  );
}
