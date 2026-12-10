'use client';

import React, { Suspense, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  ShoppingBag,
  Trash2,
  Edit3,
  ArrowRight,
  ShieldCheck,
  Tag,
  ArrowLeft,
  ChevronDown,
  Info,
  X,
} from 'lucide-react';
import { useCart } from '@/context/CartContext';
import { usePlatformSettings } from '@/context/PlatformSettingsContext';
import { computeDiscountBadge } from '@/lib/pricing-badge';

function CartPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const paymentStatus = searchParams.get('payment');
  const [bannerDismissed, setBannerDismissed] = useState(false);
  const { formatPrice } = usePlatformSettings();
  const {
    cart,
    removeFromCart,
    clearCart,
    totalPrice,
    totalItems,
    discount,
    appliedCoupon,
    applyingCoupon,
    applyCoupon,
    removeCoupon,
  } = useCart();

  const [couponInput, setCouponInput] = useState('');
  const [couponError, setCouponError] = useState('');
  const [isPromoOpen, setIsPromoOpen] = useState(Boolean(appliedCoupon));

  const handleApplyCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    setCouponError('');
    if (!couponInput.trim()) return;

    const result = await applyCoupon(couponInput);
    if (!result.success) {
      setCouponError(result.error || 'Invalid or expired promo code.');
    } else {
      setCouponInput('');
    }
  };

  const rawTotal = cart.reduce((sum, item) => sum + item.template.price, 0);

  return (
    <div className="w-full bg-[#F8F4EC] min-h-screen pt-6 pb-28 sm:py-14 lg:pb-16">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">

        {/* Header */}
        <div className="flex items-center justify-between mb-5 sm:mb-8 pb-3 sm:pb-4 border-b border-[#E8DFC8]">
          <div>
            <h1 className="text-xl sm:text-3xl font-serif font-medium text-[#2C2114]">
              Your Cart
            </h1>
            <p className="text-xs text-[#7A634E] mt-0.5 sm:mt-1">
              {totalItems} {totalItems === 1 ? 'invitation' : 'invitations'} ready to publish live
            </p>
          </div>

          <Link
            href="/templates"
            className="text-xs font-semibold text-[#8F6E3B] hover:underline flex items-center gap-1 shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Continue Shopping</span>
            <span className="sm:hidden">Templates</span>
          </Link>
        </div>

        {/* Friendly notice when user cancels or exits payment modal */}
        {!bannerDismissed && (paymentStatus === 'cancelled' || paymentStatus === 'failed') && (
          <div
            className={`mb-5 rounded-2xl px-4 py-3 border flex items-start justify-between gap-3 text-xs ${
              paymentStatus === 'failed'
                ? 'bg-rose-50/90 border-rose-200 text-rose-900'
                : 'bg-[#FFFDF8] border-[#DFCEAF] text-[#49341F]'
            }`}
          >
            <div className="flex items-start gap-2.5 min-w-0">
              <Info
                className={`w-4 h-4 shrink-0 mt-0.5 ${
                  paymentStatus === 'failed' ? 'text-rose-600' : 'text-[#8F6E3B]'
                }`}
              />
              <div>
                <p className="font-semibold">
                  {paymentStatus === 'failed'
                    ? 'Payment did not go through.'
                    : 'Payment cancelled — your invitation is safely saved in your cart.'}
                </p>
                <p className="text-[11px] opacity-80 mt-0.5">
                  You can edit your design, apply a promo code, or proceed to checkout whenever you&apos;re ready.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setBannerDismissed(true);
                router.replace('/cart');
              }}
              className="p-1 rounded-lg hover:bg-black/5 shrink-0 cursor-pointer"
              aria-label="Dismiss notice"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {cart.length === 0 ? (
          <div className="bg-[#FCFAF6] rounded-3xl p-12 text-center border border-[#DFCEAF] max-w-lg mx-auto shadow-sm">
            <ShoppingBag className="w-12 h-12 text-[#A77B35] mx-auto mb-4 opacity-50" />
            <h2 className="font-serif text-xl font-medium text-[#2C2114] mb-2">
              Your cart is empty
            </h2>
            <p className="text-xs text-[#7A634E] mb-6 leading-relaxed">
              Explore our bespoke digital invitation collections and find the perfect web page design for your special celebration.
            </p>
            <Link
              href="/templates"
              className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-[#8F6E3B] text-white text-xs font-semibold shadow-gold"
            >
              <span>Explore Collections</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">

            {/* Cart Items List (Col 8) */}
            <div className="lg:col-span-8 space-y-3 sm:space-y-4">
              {cart.map((item) => (
                <div
                  key={item.customizedId}
                  className="bg-[#FCFAF6] rounded-2xl p-3 sm:p-5 border border-[#E8DFC8] shadow-sm flex flex-row items-start sm:items-center gap-3 sm:gap-5 overflow-hidden"
                >
                  {/* Thumbnail — explicit px/valid Tailwind v3 size so it never overflows on 360px mobile */}
                  <div className="w-[74px] h-[98px] sm:w-24 sm:h-32 rounded-xl overflow-hidden shadow-sm border border-[#DFCEAF] shrink-0 relative bg-[#111827]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={item.template?.previewImage || '/images/templates/royal-navy-wedding-card.webp'}
                      alt={item.template?.title || 'Card thumbnail'}
                      className="block w-full h-full object-cover object-center"
                    />
                  </div>

                  {/* Info + Mobile Actions */}
                  <div className="flex-1 min-w-0 flex flex-col justify-between gap-2 sm:flex-row sm:items-center sm:gap-4">
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center flex-wrap gap-1.5">
                        <span className="text-[9.5px] sm:text-[10px] font-bold uppercase tracking-wider text-[#8F6E3B] bg-[#EDE2CF] px-2 py-0.5 rounded-full">
                          {item.template.occasion}
                        </span>
                        <span className="hidden sm:inline text-[10px] text-[#2E6B3F] font-semibold bg-[#E8F3EA] px-2 py-0.5 rounded-full">
                          Live Web Suite
                        </span>
                      </div>

                      <h3 className="font-serif text-sm sm:text-lg font-medium text-[#2C2114] leading-snug line-clamp-2 sm:truncate">
                        {item.template.title}
                      </h3>

                      <p className="text-[11px] sm:text-xs text-[#7A634E] truncate">
                        For:{' '}
                        <strong className="text-[#49341F]">
                          {item.customization?.names || item.template.defaultFields.names}
                        </strong>
                      </p>

                      <div className="text-[10px] sm:text-[11px] text-[#8C7359]">
                        Interactive web page • Instant live link
                      </div>
                    </div>

                    {/* Price & Actions */}
                    <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 pt-2 sm:pt-0 border-t sm:border-t-0 border-[#F2ECE0] shrink-0">
                      {(() => {
                        const origPrice = item.template.originalPrice || item.template.originalPriceINR || 999;
                        const dynamicBadge = computeDiscountBadge(
                          item.template.price,
                          origPrice,
                          item.template.discountBadge
                        );
                        return (
                          <div className="flex items-center gap-1.5">
                            {origPrice > item.template.price && (
                              <span className="text-[11px] sm:text-xs text-[#99816B] line-through font-medium">
                                {formatPrice(origPrice)}
                              </span>
                            )}
                            <span className="text-sm sm:text-lg font-serif font-bold text-[#2C2114]">
                              {item.template.isFree ? 'Free' : formatPrice(item.template.price)}
                            </span>
                            {dynamicBadge && (
                              <span className="text-[9.5px] bg-[#E5A842]/15 text-[#8F6E3B] border border-[#DFCEAF] px-1.5 py-0.5 rounded font-bold">
                                {dynamicBadge}
                              </span>
                            )}
                          </div>
                        );
                      })()}

                      <div className="flex items-center gap-1.5 sm:gap-2">
                        <Link
                          href={`/customize/${item.template.id}?cartItemId=${item.customizedId}${
                            item.draftId ? `&draftId=${item.draftId}` : ''
                          }`}
                          className="px-2.5 py-1.5 rounded-lg border border-[#DFCEAF] bg-white text-[#6B533E] hover:text-[#8F6E3B] text-[11px] font-medium flex items-center gap-1"
                          title="Edit Customization"
                        >
                          <Edit3 className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                          <span>Edit</span>
                        </Link>

                        <button
                          type="button"
                          onClick={() => removeFromCart(item.customizedId!)}
                          className="p-1.5 rounded-lg border border-[#DFCEAF] bg-white text-[#8C4343] hover:bg-red-50 text-xs flex items-center cursor-pointer"
                          title="Remove from Cart"
                          aria-label="Remove from Cart"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}

              <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-1.5 pt-2">
                <button
                  type="button"
                  onClick={clearCart}
                  className="text-xs text-[#8C4343] hover:underline self-start cursor-pointer"
                >
                  Clear all items
                </button>
                <div className="text-[11px] sm:text-xs text-[#7A634E]">
                  All purchases are digital and available immediately upon confirmation.
                </div>
              </div>
            </div>

            {/* Order Summary (Col 4) */}
            <div className="lg:col-span-4 bg-[#FCFAF6] rounded-2xl sm:rounded-3xl p-4 sm:p-6 border border-[#DFCEAF] shadow-luxury space-y-4 sm:space-y-6">
              <h2 className="font-serif text-base sm:text-lg font-medium text-[#2C2114] pb-2.5 sm:pb-3 border-b border-[#EFE7D5]">
                Order Summary
              </h2>

              {/* Collapsible Promo Code Box */}
              <div>
                <button
                  type="button"
                  onClick={() => setIsPromoOpen((prev) => !prev)}
                  className="w-full flex items-center justify-between text-xs font-medium text-[#49341F] cursor-pointer py-0.5"
                >
                  <span className="flex items-center gap-1.5">
                    <Tag className="w-3.5 h-3.5 text-[#A77B35]" />
                    <span>{appliedCoupon ? `Promo Applied (${appliedCoupon})` : 'Have a promo code?'}</span>
                  </span>
                  <ChevronDown
                    className={`w-3.5 h-3.5 text-[#8F6E3B] transition-transform ${
                      isPromoOpen || appliedCoupon ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                {(isPromoOpen || appliedCoupon) && (
                  <form onSubmit={handleApplyCoupon} className="space-y-2 mt-2.5">
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={couponInput}
                        onChange={(e) => setCouponInput(e.target.value)}
                        placeholder="Enter promo code"
                        disabled={applyingCoupon}
                        className="flex-1 px-3 py-2 text-xs rounded-xl border border-[#DFCEAF] bg-white text-[#2C2114] uppercase focus:outline-none focus:ring-1 focus:ring-[#A77B35] disabled:opacity-60"
                      />
                      <button
                        type="submit"
                        disabled={applyingCoupon || !couponInput.trim()}
                        className="px-4 py-2 bg-[#8F6E3B] text-white text-xs font-semibold rounded-xl hover:bg-[#7D5F31] cursor-pointer disabled:opacity-50"
                      >
                        {applyingCoupon ? '...' : 'Apply'}
                      </button>
                    </div>
                    {couponError && (
                      <p className="text-[10px] text-red-600">{couponError}</p>
                    )}
                    {appliedCoupon && (
                      <div className="flex items-center justify-between text-xs text-[#2E6B3F] bg-[#E8F3EA] p-2 rounded-lg">
                        <span>Code &quot;{appliedCoupon}&quot; active!</span>
                        <button
                          type="button"
                          onClick={removeCoupon}
                          className="text-red-500 hover:underline font-bold cursor-pointer"
                          aria-label="Remove promo code"
                        >
                          ✕
                        </button>
                      </div>
                    )}
                  </form>
                )}
              </div>

              {/* Price Calculation */}
              <div className="space-y-2 text-xs text-[#574330] pt-2 border-t border-[#EFE7D5]">
                <div className="flex justify-between">
                  <span>Subtotal</span>
                  <span className="font-serif font-medium text-[#2C2114]">{formatPrice(rawTotal)}</span>
                </div>

                {discount > 0 && (
                  <div className="flex justify-between text-[#2E6B3F] font-medium">
                    <span>Promotional Discount</span>
                    <span>-{formatPrice(discount)}</span>
                  </div>
                )}

                <div className="flex justify-between text-[#2E6B3F]">
                  <span>Digital Delivery</span>
                  <span>Instant Live Link</span>
                </div>

                <div className="flex justify-between text-base font-serif font-bold text-[#2C2114] pt-2.5 border-t border-[#EFE7D5]">
                  <span>Total Amount</span>
                  <span>{formatPrice(totalPrice)}</span>
                </div>
              </div>

              {/* Desktop Checkout CTA */}
              <button
                onClick={() => router.push('/checkout')}
                className="hidden lg:flex w-full py-3.5 px-6 rounded-xl bg-[#8F6E3B] hover:bg-[#7D5F31] text-white text-xs sm:text-sm font-semibold shadow-gold items-center justify-center gap-2 transition-all duration-200 cursor-pointer"
              >
                <span>Proceed to Checkout</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              {/* Guarantees */}
              <div className="text-center pt-1 space-y-1 text-[11px] text-[#7A634E]">
                <div className="flex items-center justify-center gap-1.5 text-[#2E6B3F] font-medium">
                  <ShieldCheck className="w-4 h-4" />
                  <span>100% Secure Checkout via Razorpay</span>
                </div>
                <p>Instant public link unlock &amp; RSVP dashboard after payment.</p>
              </div>

            </div>

          </div>
        )}

      </div>

      {/* Mobile Sticky Bottom Checkout Bar */}
      {cart.length > 0 && (
        <div
          className="fixed bottom-0 inset-x-0 z-40 lg:hidden bg-[#FFFDF9]/95 backdrop-blur-md border-t border-[#DFCEAF] px-4 py-3 shadow-[0_-6px_24px_rgba(73,52,31,0.12)]"
          style={{ paddingBottom: 'max(env(safe-area-inset-bottom), 0.75rem)' }}
        >
          <div className="max-w-md mx-auto flex items-center justify-between gap-3">
            <div className="min-w-0">
              <span className="text-[10px] uppercase tracking-wider font-semibold text-[#7A634E] block leading-tight">
                {totalItems} {totalItems === 1 ? 'Suite' : 'Suites'} Total
              </span>
              <div className="flex items-center gap-1.5">
                <span className="text-lg font-serif font-bold text-[#2C2114] leading-tight">
                  {formatPrice(totalPrice)}
                </span>
                {discount > 0 && (
                  <span className="text-[10px] font-semibold text-[#2E6B3F] bg-[#E8F3EA] px-1.5 py-0.5 rounded">
                    Saved {formatPrice(discount)}
                  </span>
                )}
              </div>
            </div>

            <button
              onClick={() => router.push('/checkout')}
              className="flex-1 max-w-[210px] py-3 px-4 rounded-xl bg-gradient-to-r from-[#8F6E3B] via-[#A88347] to-[#8F6E3B] text-white text-xs sm:text-sm font-bold shadow-gold flex items-center justify-center gap-1.5 active:scale-[0.98] transition-transform cursor-pointer"
            >
              <span>Checkout</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default function CartPage() {
  return (
    <Suspense
      fallback={
        <div className="w-full bg-[#F8F4EC] min-h-screen flex items-center justify-center text-xs text-[#7A634E]">
          Loading cart...
        </div>
      }
    >
      <CartPageContent />
    </Suspense>
  );
}

