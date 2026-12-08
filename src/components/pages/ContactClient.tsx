'use client';

import React, { useState } from 'react';
import { Mail, MessageSquare, Phone, CheckCircle2, Loader2, AlertCircle, Instagram } from 'lucide-react';
import { usePlatformSettings } from '@/context/PlatformSettingsContext';

export default function ContactPage() {
  const { settings } = usePlatformSettings();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const brandName = settings.platformName || 'You Are Mine';
  const supportEmail = settings.supportEmail || 'concierge@youaremine.online';
  const supportPhone = settings.supportPhone || '+91 (0) 11 4982 9200';
  const telHref = `tel:${supportPhone.replace(/[^\d+]/g, '')}`;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch('/api/support', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, subject, message }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setSubmitted(true);
      } else {
        setError(data.error || 'Could not submit your message. Please try again.');
      }
    } catch {
      setError('Network error submitting inquiry. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="w-full bg-[#F8F4EC] min-h-screen py-12 sm:py-20">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-14">
          <span className="text-[11px] font-semibold tracking-[0.2em] uppercase text-[#8C6837] block mb-2">
            We Are Here For You
          </span>
          <h1 className="text-3xl sm:text-4xl md:text-5xl font-serif font-medium text-[#2C2114] tracking-tight mb-3">
            Contact &amp; Concierge
          </h1>
          <p className="text-sm text-[#6B533E]">
            Have a question regarding personalizing your event web pages or publishing your live links? Our {brandName} team is delighted to assist.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
          <div className="md:col-span-5 bg-[#FCFAF6] rounded-3xl p-6 sm:p-8 border border-[#DFCEAF] shadow-luxury space-y-6">
            <h3 className="font-serif text-lg font-medium text-[#2C2114]">
              Customer Concierge
            </h3>

            <div className="space-y-4 text-xs text-[#574330]">
              <div className="flex items-start gap-3">
                <Mail className="w-4 h-4 text-[#A77B35] mt-0.5 shrink-0" />
                <div>
                  <strong className="block text-[#2C2114]">Email Concierge</strong>
                  <a href={`mailto:${supportEmail}`} className="hover:text-[#8F6E3B] underline">
                    {supportEmail}
                  </a>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Phone className="w-4 h-4 text-[#A77B35] mt-0.5 shrink-0" />
                <div>
                  <strong className="block text-[#2C2114]">Concierge VIP Hotline</strong>
                  <a href={telHref} className="hover:text-[#8F6E3B]">
                    {supportPhone}
                  </a>
                  <span className="block text-[11px] text-[#7A634E] mt-0.5">Mon–Sat, 9am – 8pm</span>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <MessageSquare className="w-4 h-4 text-[#A77B35] mt-0.5 shrink-0" />
                <div>
                  <strong className="block text-[#2C2114]">Bespoke Inquiries</strong>
                  <span>{brandName} Custom Stationery Studio</span>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Instagram className="w-4 h-4 text-[#A77B35] mt-0.5 shrink-0" />
                <div>
                  <strong className="block text-[#2C2114]">Instagram</strong>
                  <a
                    href="https://www.instagram.com/youaremine.online/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-[#8F6E3B] underline"
                  >
                    @youaremine.online
                  </a>
                </div>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-[#FAF7F2] border border-[#E8DFC8] text-[11px] text-[#7A634E] leading-relaxed">
              <strong>Need instant page access?</strong> You can access and manage your event web pages anytime by visiting{' '}
              <a href="/account" className="text-[#8F6E3B] underline">
                My Account
              </a>.
            </div>
          </div>

          <div className="md:col-span-7 bg-[#FCFAF6] rounded-3xl p-6 sm:p-8 border border-[#DFCEAF] shadow-luxury">
            {submitted ? (
              <div className="text-center py-10 space-y-3">
                <CheckCircle2 className="w-12 h-12 text-[#2E6B3F] mx-auto" />
                <h3 className="font-serif text-xl font-medium text-[#2C2114]">
                  Message Received
                </h3>
                <p className="text-xs text-[#6B533E] max-w-sm mx-auto">
                  Thank you for reaching out. Our {brandName} concierge team has logged your support ticket and will reply to{' '}
                  <strong>{email}</strong> within 2–4 business hours.
                </p>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4 text-xs">
                {error && (
                  <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                    <span>{error}</span>
                  </div>
                )}

                <div>
                  <label className="block font-semibold text-[#49341F] mb-1">Your Name</label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Priyam Roy"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#DFCEAF] bg-white text-[#2C2114]"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-[#49341F] mb-1">Email Address</label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="priyam@example.com"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#DFCEAF] bg-white text-[#2C2114]"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-[#49341F] mb-1">Subject</label>
                  <input
                    type="text"
                    required
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder="Customization assistance / Wedding suite inquiry"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#DFCEAF] bg-white text-[#2C2114]"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-[#49341F] mb-1">Message</label>
                  <textarea
                    rows={4}
                    required
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="How can we assist with your special moment?"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#DFCEAF] bg-white text-[#2C2114]"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3.5 rounded-xl bg-[#8F6E3B] hover:bg-[#7D5F31] text-white font-semibold shadow-gold transition-colors inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>{submitting ? 'Sending Message...' : 'Send Message'}</span>
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
