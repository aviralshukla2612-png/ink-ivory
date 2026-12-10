'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  ShieldCheck,
  Lock,
  CheckCircle2,
  ArrowLeft,
  Sparkles,
  Phone,
  Loader2,
  Tag,
  ChevronDown,
} from 'lucide-react';
import { useCart } from '@/context/CartContext';
import { CardPreview } from '@/components/cards/CardPreview';
import { computeDiscountBadge } from '@/lib/pricing-badge';
import {
  generateEventId,
  getClientAttribution,
  trackFunnelEvent,
  trackPurchaseBrowserOnce,
} from '@/lib/marketing/pixel';

export default function CheckoutPage() {
  const router = useRouter();
  const {
    cart,
    totalPrice,
    discount,
    clearCart,
    updateItemDraftId,
    appliedCoupon,
    applyingCoupon,
    applyCoupon,
    removeCoupon,
  } = useCart();

  const [showMobileSummary, setShowMobileSummary] = useState(false);
  const [showPromoInput, setShowPromoInput] = useState(Boolean(appliedCoupon));
  const [couponInput, setCouponInput] = useState('');
  const [couponError, setCouponError] = useState('');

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

  const [customerPhone, setCustomerPhone] = useState('');
  const [otpDigits, setOtpDigits] = useState(['', '', '', '', '', '']);
  const otpInputRefs = React.useRef<(HTMLInputElement | null)[]>([]);
  const otp = otpDigits.join('');
  const [otpSent, setOtpSent] = useState(false);
  const [isSendingOtp, setIsSendingOtp] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [otpError, setOtpError] = useState('');
  const [otpVerificationToken, setOtpVerificationToken] = useState('');
  const [resendTimer, setResendTimer] = useState(0);

  // Auto-focus first OTP digit when OTP step appears
  useEffect(() => {
    if (otpSent) {
      setTimeout(() => {
        otpInputRefs.current[0]?.focus();
      }, 100);
    }
  }, [otpSent]);

  // Timer countdown for OTP resend
  useEffect(() => {
    if (resendTimer > 0) {
      const timer = setTimeout(() => setResendTimer((t) => t - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [resendTimer]);

  const handleSendOtp = async () => {
    const cleanNumber = customerPhone.replace(/\D/g, '').slice(-10);
    if (cleanNumber.length < 10) {
      setOtpError('Please enter a valid 10-digit mobile number.');
      return;
    }
    setOtpError('');
    setIsSendingOtp(true);

    try {
      const primaryItem = cart[0];
      const customerName = primaryItem?.customization?.names || 'Valued Customer';
      const res = await fetch('/api/auth/send-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phone: cleanNumber,
          name: customerName,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (data.success) {
        setOtpSent(true);
        setResendTimer(60);
      } else {
        setOtpError(data.error || data.message || 'Failed to dispatch OTP. Please try again.');
      }
    } catch (err: any) {
      console.warn('Send OTP network error:', err);
      setOtpError('Network error while sending OTP. Please check your connection and try again.');
    } finally {
      setIsSendingOtp(false);
    }
  };

  const handleResendOtp = () => {
    if (resendTimer > 0) return;
    setOtpDigits(['', '', '', '', '', '']);
    setOtpError('');
    handleSendOtp();
  };

  const handleDigitChange = (index: number, value: string) => {
    const cleanDigits = value.replace(/\D/g, '');
    if (!cleanDigits) {
      const updated = [...otpDigits];
      updated[index] = '';
      setOtpDigits(updated);
      setOtpError('');
      return;
    }

    if (cleanDigits.length === 1) {
      const updated = [...otpDigits];
      updated[index] = cleanDigits;
      setOtpDigits(updated);
      setOtpError('');
      if (index < 5) {
        otpInputRefs.current[index + 1]?.focus();
      }
    } else {
      // Pasted or typed multi-character input
      const updated = [...otpDigits];
      cleanDigits.slice(0, 6 - index).split('').forEach((d, i) => {
        if (index + i < 6) {
          updated[index + i] = d;
        }
      });
      setOtpDigits(updated);
      setOtpError('');
      const nextIdx = Math.min(index + cleanDigits.length, 5);
      otpInputRefs.current[nextIdx]?.focus();
    }
  };

  const handleDigitKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace') {
      if (!otpDigits[index] && index > 0) {
        const updated = [...otpDigits];
        updated[index - 1] = '';
        setOtpDigits(updated);
        otpInputRefs.current[index - 1]?.focus();
      }
    } else if (e.key === 'ArrowLeft' && index > 0) {
      otpInputRefs.current[index - 1]?.focus();
    } else if (e.key === 'ArrowRight' && index < 5) {
      otpInputRefs.current[index + 1]?.focus();
    } else if (e.key === 'Enter') {
      if (otpDigits.join('').length === 6) {
        handleVerifyOtpAndPay();
      }
    }
  };

  const handleOtpPaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pasteData = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (!pasteData) return;
    const updated = [...otpDigits];
    pasteData.split('').forEach((d, i) => {
      if (i < 6) updated[i] = d;
    });
    setOtpDigits(updated);
    setOtpError('');
    const targetIdx = Math.min(pasteData.length, 5);
    otpInputRefs.current[targetIdx]?.focus();
  };

  const handleVerifyOtpAndPay = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const cleanOtp = otp.trim();
    if (cleanOtp.length < 6) {
      setOtpError('Please enter the 6-digit OTP sent to your phone.');
      return;
    }

    setOtpError('');
    setIsProcessing(true);

    // Verify OTP via live DLT endpoint (strict fail-closed)
    let verifiedProofToken = '';
    try {
      const verifyOtpRes = await fetch('/api/auth/verify-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phone: customerPhone,
          otp: cleanOtp,
        }),
      });
      const verifyOtpData = await verifyOtpRes.json().catch(() => ({}));
      if (!verifyOtpRes.ok || !verifyOtpData.success) {
        setOtpError(verifyOtpData.error || verifyOtpData.message || 'Incorrect OTP code. Please check your SMS and try again.');
        setIsProcessing(false);
        return;
      }
      verifiedProofToken = verifyOtpData.verificationToken || '';
      if (verifiedProofToken) setOtpVerificationToken(verifiedProofToken);

      trackFunnelEvent({
        eventName: 'CompleteRegistration',
        contentIds: cart.map((c) => c.template.id),
        contentName: cart[0]?.template?.title || 'OTP Verification',
        value: totalPrice,
        currency: 'INR',
        sendServerCapi: false,
      });
    } catch (err) {
      setOtpError('Unable to verify OTP with server. Please check your connection and retry.');
      setIsProcessing(false);
      return;
    }

    try {
      const primaryItem = cart[0];
      const customerName = primaryItem?.customization?.names || 'Valued Customer';
      let dId = primaryItem?.draftId;

      // 1. Helper to persist/recover draft on server (prevents stale localStorage draftId 404s)
      const saveFreshServerDraft = async (preferredDraftId?: string): Promise<string> => {
        if (!primaryItem) return '';
        const attemptSave = async (draftIdToUse?: string) => {
          const draftRes = await fetch('/api/drafts', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              ...(draftIdToUse ? { id: draftIdToUse } : {}),
              templateId: primaryItem.template.id,
              title: primaryItem.customization?.names || primaryItem.template.title,
              fields: primaryItem.customization || primaryItem.template.defaultFields || {},
              design: primaryItem.designConfig || primaryItem.template.designConfig || {},
              customAudioUrl: primaryItem.customization?.audioSource || undefined,
              customAudioTitle: primaryItem.customization?.songTitle || undefined,
              status: 'READY_TO_PUBLISH',
            }),
          });
          const draftData = await draftRes.json().catch(() => ({}));
          return { draftRes, draftData };
        };

        try {
          let { draftRes, draftData } = await attemptSave(preferredDraftId);
          // If caller no longer owns preferredDraftId (e.g. rotated session) or it's already published, mint a clean draft
          if (
            preferredDraftId &&
            (!draftRes.ok || !draftData?.success || draftData?.draft?.status === 'PUBLISHED')
          ) {
            ({ draftRes, draftData } = await attemptSave(undefined));
          }
          if (draftData?.success && draftData?.draft?.id) {
            updateItemDraftId(primaryItem.customizedId, draftData.draft.id, primaryItem.template.id);
            return draftData.draft.id;
          }
        } catch (err) {
          console.warn('Draft save fallback:', err);
        }
        return '';
      };

      if (primaryItem) {
        const syncedDraftId = await saveFreshServerDraft(dId);
        if (syncedDraftId) {
          dId = syncedDraftId;
        }
      }

      // 2. Create Order on Server
      const checkoutEventId = generateEventId('yam_ic');
      const clientAttribution = {
        ...getClientAttribution(),
        checkoutEventId,
      };
      trackFunnelEvent({
        eventName: 'InitiateCheckout',
        eventId: checkoutEventId,
        contentIds: cart.map((c) => c.template.id),
        contentName: primaryItem?.template?.title || 'Bespoke Digital Invitation',
        contentCategory: primaryItem?.template?.occasion,
        value: totalPrice,
        currency: 'INR',
        sendServerCapi: false, // Server fires matching InitiateCheckout inside /api/payments/create-order
      });

      let orderId = '';
      let serverOrderCreated = false;
      let paymentOrderData: any = null;

      const requestCreateOrder = async (targetDraftId: string) => {
        const orderRes = await fetch('/api/payments/create-order', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            draftId: targetDraftId,
            ...(appliedCoupon ? { couponCode: appliedCoupon } : {}),
            customerPhone,
            customerName,
            otpVerificationToken: verifiedProofToken || otpVerificationToken,
            amount: totalPrice,
            marketingAttribution: clientAttribution,
          }),
        });
        const orderData = await orderRes.json();
        return { orderRes, orderData };
      };

      if (dId) {
        try {
          let { orderRes, orderData } = await requestCreateOrder(dId);

          // Auto-recover if cart holds a stale draftId (e.g. after server rebuild or session rotation)
          const isMissingOrUnownedDraft =
            orderRes.status === 404 ||
            (orderRes.status === 403 && /draft/i.test(String(orderData?.error || '')));

          if (isMissingOrUnownedDraft && primaryItem) {
            const recoveredDraftId = await saveFreshServerDraft();
            if (recoveredDraftId) {
              dId = recoveredDraftId;
              const retryResult = await requestCreateOrder(dId);
              orderRes = retryResult.orderRes;
              orderData = retryResult.orderData;
            }
          }

          if (orderData.success && orderData.orderId) {
            orderId = orderData.orderId;
            serverOrderCreated = true;
            paymentOrderData = orderData;
          } else if (orderData?.error || orderData?.message) {
            alert(orderData.error || orderData.message);
            setIsProcessing(false);
            return;
          }
        } catch (err) {
          console.warn('Create payment order error:', err);
        }
      }

      if (!serverOrderCreated || !orderId) {
        if (process.env.NODE_ENV !== 'production' && process.env.NEXT_PUBLIC_ALLOW_DEV_PAYMENT_MOCK === 'true') {
          orderId = `ORD-${Date.now().toString(36).toUpperCase()}-${Math.floor(1000 + Math.random() * 9000)}`;
        } else {
          alert('Unable to initialize a verified payment order with the server. Please try again.');
          setIsProcessing(false);
          return;
        }
      }

      const fallbackSlug = (
        primaryItem?.customization?.names ||
        primaryItem?.template?.slug ||
        'invitation'
      )
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');

      const completeVerificationAndRedirect = async (payId: string, sig: string) => {
        let liveUrl = '';
        let liveSlug = '';
        let verifiedOnServer = false;
        let verifyErrorMessage = '';

        if (!dId) {
          setOtpError(
            `Unable to verify payment because the draft reference is missing (Order: ${orderId}, Payment: ${payId}). Your cart was preserved — please check My Account or contact support.`
          );
          setIsProcessing(false);
          return;
        }

        try {
          const verifyRes = await fetch('/api/payments/verify', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              orderId,
              paymentId: payId,
              signature: sig,
              draftId: dId,
              requestedSlug: fallbackSlug,
              customerPhone,
              customerName,
              marketingAttribution: clientAttribution,
            }),
          });
          const verifyData = await verifyRes.json().catch(() => ({}));
          if (verifyRes.ok && verifyData.success && (verifyData.invitationUrl || verifyData.slug)) {
            verifiedOnServer = true;
            liveUrl = verifyData.invitationUrl || `/invite/${verifyData.slug}`;
            liveSlug = verifyData.slug || '';
            trackPurchaseBrowserOnce({
              orderId,
              value: totalPrice,
              currency: 'INR',
              contentIds: cart.map((c) => c.template.id),
              contentName: primaryItem?.template?.title || 'Bespoke Digital Invitation',
            });
          } else {
            verifyErrorMessage =
              verifyData?.error ||
              verifyData?.message ||
              'Server payment verification did not complete.';
          }
        } catch (err) {
          console.error('Verify error:', err);
          verifyErrorMessage = 'Network error while verifying payment with the server.';
        }

        // Fail closed: never fabricate a completed order, clear the cart, or redirect to success if server verification failed
        if (!verifiedOnServer || !liveUrl) {
          setOtpError(
            `${verifyErrorMessage} If your payment was debited (Order: ${orderId}, Payment: ${payId}), your invitation will auto-activate via webhook in My Account within a minute — your cart has been preserved.`
          );
          setIsProcessing(false);
          return;
        }

        const customerEmail = `${customerPhone.replace(/\D/g, '')}@customer.youaremine.online`;

        const purchasedOrder = {
          id: orderId,
          date: new Date().toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
          }),
          customerName,
          customerEmail,
          customerPhone: `+91 ${customerPhone}`,
          items: cart,
          totalAmount: totalPrice,
          discountAmount: discount,
          paymentStatus: 'completed',
          paymentId: payId,
          liveUrl,
          liveSlug,
        };

        const existingOrders = JSON.parse(localStorage.getItem('cardly_orders') || '[]');
        localStorage.setItem('cardly_orders', JSON.stringify([purchasedOrder, ...existingOrders]));

        const existingDesigns = JSON.parse(localStorage.getItem('cardly_purchased_designs') || '[]');
        const newDesigns = cart.map((item) => ({
          ...item,
          orderId,
          purchasedDate: new Date().toISOString(),
          liveUrl,
          liveSlug,
        }));
        localStorage.setItem('cardly_purchased_designs', JSON.stringify([...newDesigns, ...existingDesigns]));

        clearCart();
        setIsProcessing(false);
        router.push(`/order-success/${orderId}`);
      };

      const customerEmail = `${customerPhone.replace(/\D/g, '')}@customer.youaremine.online`;

      // Razorpay Live Key ID (strictly supplied by server order creation or public env var)
      const rzpKey =
        paymentOrderData?.keyId ||
        process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID ||
        '';

      // If Razorpay SDK is loaded, launch official Razorpay Checkout modal
      if ((window as any).Razorpay && rzpKey && !rzpKey.includes('test_inkivory')) {
        const orderAmountPaise = paymentOrderData?.amount ?? Math.round(totalPrice * 100);
        let paymentCompleted = false;
        let paymentFailed = false;
        const options: any = {
          key: rzpKey,
          amount: orderAmountPaise,
          currency: paymentOrderData?.currency || 'INR',
          name: 'You Are Mine',
          description: `Digital Invitation Suite (${cart.length} item${cart.length > 1 ? 's' : ''})`,
          image: '/logo.png',
          handler: async (response: any) => {
            paymentCompleted = true;
            await completeVerificationAndRedirect(
              response.razorpay_payment_id || '',
              response.razorpay_signature || ''
            );
          },
          prefill: {
            name: customerName,
            contact: customerPhone,
            email: customerEmail,
          },
          theme: {
            color: '#8F6E3B',
          },
          modal: {
            ondismiss: () => {
              setIsProcessing(false);
              if (!paymentCompleted) {
                router.replace(paymentFailed ? '/cart?payment=failed' : '/cart?payment=cancelled');
              }
            },
          },
        };

        // Only attach order_id if it's a REAL verified Razorpay order from the official API
        if (
          paymentOrderData?.isLiveRazorpayOrder === true &&
          paymentOrderData?.orderId &&
          paymentOrderData.orderId.startsWith('order_')
        ) {
          options.order_id = paymentOrderData.orderId;
        }

        const rzp = new (window as any).Razorpay(options);
        rzp.on('payment.failed', () => {
          paymentFailed = true;
          setIsProcessing(false);
        });
        rzp.open();
        return;
      }

      if (process.env.NODE_ENV !== 'production' && process.env.NEXT_PUBLIC_ALLOW_DEV_PAYMENT_MOCK === 'true') {
        await completeVerificationAndRedirect(
          `pay_dev_${Date.now()}`,
          `dev_mock_signature_${Date.now()}`
        );
        return;
      }

      alert('Secure Razorpay Checkout is unavailable right now. Please refresh and try again.');
      setIsProcessing(false);
    } catch (err: any) {
      alert(err.message || 'Payment processing error. Please try again.');
      setIsProcessing(false);
    }
  };

  if (cart.length === 0) {
    return (
      <div className="w-full min-h-screen bg-[#F8F4EC] flex items-center justify-center p-4">
        <div className="bg-[#FCFAF6] rounded-3xl p-8 border border-[#DFCEAF] text-center max-w-md shadow-sm">
          <h2 className="font-serif text-xl text-[#2C2114] mb-2">
            No items in checkout
          </h2>
          <p className="text-xs text-[#7A634E] mb-6">
            Please create or customize an event web page first.
          </p>
          <Link
            href="/templates"
            className="px-6 py-2.5 rounded-full bg-[#8F6E3B] text-white text-xs font-semibold"
          >
            Browse Templates
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full bg-[#F8F4EC] min-h-screen py-5 sm:py-12 pb-16">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">

        {/* Breadcrumb */}
        <div className="mb-4 sm:mb-6 flex items-center justify-between gap-2 text-xs text-[#8C6837]">
          <div className="flex items-center gap-2">
            <Link href="/cart" className="hover:underline flex items-center gap-1">
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Cart</span>
            </Link>
            <span>/</span>
            <span className="text-[#49341F] font-medium">Express Checkout</span>
          </div>
          {cart[0]?.template?.id && (
            <Link
              href={`/customize/${cart[0].template.id}${cart[0].draftId ? `?draftId=${cart[0].draftId}` : ''}`}
              className="text-[11px] font-semibold text-[#8F6E3B] hover:underline"
            >
              Edit Card
            </Link>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-8 items-start">

          {/* LEFT: Phone Number & OTP Payment Form (Col 7) */}
          <div className="order-2 lg:order-1 lg:col-span-7 bg-[#FCFAF6] rounded-2xl sm:rounded-3xl p-5 sm:p-8 border border-[#DFCEAF] shadow-luxury space-y-5 sm:space-y-6">
            <div>
              <span className="text-[10px] font-semibold tracking-widest uppercase text-[#8C6837] block mb-1">
                Instant Verification &amp; Payment
              </span>
              <h2 className="font-serif text-xl sm:text-2xl font-medium text-[#2C2114]">
                {otpSent ? 'Enter 6-Digit OTP' : 'Pay via Mobile Number & OTP'}
              </h2>
              <p className="text-xs text-[#7A634E] mt-1">
                {otpSent
                  ? `Enter the 6-digit OTP sent to your phone to complete payment and publish your page.`
                  : 'Enter your 10-digit mobile number to receive your payment OTP and unlock your live invitation.'}
              </p>
            </div>

            {!otpSent ? (
              /* Step 1: Mobile Number Input */
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-[#49341F] mb-1.5">
                    Mobile Number
                  </label>
                  <div className="flex items-center rounded-xl border border-[#DFCEAF] bg-white overflow-hidden focus-within:ring-1 focus-within:ring-[#A77B35] focus-within:border-[#A77B35] transition-all">
                    <span className="px-3.5 py-3 bg-[#FAF6EE] border-r border-[#DFCEAF] text-xs font-bold text-[#5C4523] select-none flex items-center gap-1.5">
                      <span>🇮🇳</span>
                      <span>+91</span>
                    </span>
                    <input
                      type="tel"
                      maxLength={10}
                      autoFocus
                      value={customerPhone}
                      onChange={(e) => {
                        const val = e.target.value.replace(/\D/g, '').slice(0, 10);
                        setCustomerPhone(val);
                        setOtpError('');
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && customerPhone.length >= 10) {
                          handleSendOtp();
                        }
                      }}
                      placeholder="Enter 10-digit mobile number"
                      className="w-full px-3.5 py-3 text-sm font-semibold tracking-wider text-[#2C2114] bg-transparent focus:outline-none placeholder:text-[#B3A08A] placeholder:font-normal placeholder:tracking-normal"
                    />
                  </div>
                  {otpError && (
                    <p className="text-xs text-red-600 mt-1.5 font-medium">{otpError}</p>
                  )}
                </div>

                {/* Primary Action Button */}
                <button
                  type="button"
                  onClick={handleSendOtp}
                  disabled={isSendingOtp || customerPhone.replace(/\D/g, '').length < 10}
                  className="w-full py-3.5 px-6 rounded-xl bg-gradient-to-r from-[#8F6E3B] via-[#A88347] to-[#8F6E3B] hover:opacity-95 disabled:opacity-50 text-white text-sm font-semibold shadow-gold flex items-center justify-center gap-2 transition-all cursor-pointer"
                >
                  {isSendingOtp ? (
                    <span className="flex items-center gap-2">
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Sending OTP...</span>
                    </span>
                  ) : (
                    <span className="flex items-center gap-2">
                      <Lock className="w-4 h-4" />
                      <span>Send OTP &amp; Pay ₹{totalPrice}</span>
                    </span>
                  )}
                </button>

                {/* Secure Trust Badge */}
                <div className="p-3.5 rounded-xl bg-[#FAF7F2] border border-[#E8DFC8] flex items-center gap-3 text-xs text-[#6B533E]">
                  <ShieldCheck className="w-5 h-5 text-[#2E6B3F] flex-shrink-0" />
                  <span>
                    Safe &amp; instant OTP checkout. Your live event web page is activated immediately upon verification.
                  </span>
                </div>
              </div>
            ) : (
              /* Step 2: OTP Entry */
              <div className="space-y-5">
                {/* Number Summary */}
                <div className="flex items-center justify-between p-3.5 rounded-xl bg-[#FAF7F0] border border-[#E8DFC8]">
                  <div className="flex items-center gap-2.5">
                    <div className="w-7 h-7 rounded-full bg-[#8F6E3B]/15 text-[#8F6E3B] flex items-center justify-center">
                      <Phone className="w-3.5 h-3.5" />
                    </div>
                    <div>
                      <span className="text-[10px] text-[#7A634E] block">OTP Sent To:</span>
                      <span className="font-mono font-bold text-sm text-[#2C2114]">
                        +91 {customerPhone}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setOtpSent(false);
                      setOtpDigits(['', '', '', '', '', '']);
                      setOtpError('');
                    }}
                    className="text-xs font-semibold text-[#8F6E3B] hover:text-[#5C4523] underline cursor-pointer"
                  >
                    Change Number
                  </button>
                </div>

                {/* 6 Separate Box OTP UI */}
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <label className="block text-xs font-semibold text-[#49341F]">
                      Verification Code (OTP)
                    </label>
                  </div>

                  <div className="flex items-center justify-center gap-2 sm:gap-3 my-2">
                    {[0, 1, 2, 3, 4, 5].map((idx) => (
                      <input
                        key={idx}
                        ref={(el) => {
                          otpInputRefs.current[idx] = el;
                        }}
                        type="text"
                        inputMode="numeric"
                        pattern="[0-9]*"
                        maxLength={1}
                        value={otpDigits[idx]}
                        onChange={(e) => handleDigitChange(idx, e.target.value)}
                        onKeyDown={(e) => handleDigitKeyDown(idx, e)}
                        onPaste={handleOtpPaste}
                        className={`w-11 h-14 sm:w-13 sm:h-16 text-center text-xl sm:text-2xl font-bold rounded-xl sm:rounded-2xl border-2 transition-all outline-none ${
                          otpDigits[idx]
                            ? 'border-[#8F6E3B] bg-[#FFFDF9] text-[#2C2114] shadow-xs'
                            : 'border-[#DFCEAF] bg-white text-[#2C2114] hover:border-[#C4B293] focus:border-[#8F6E3B] focus:ring-4 focus:ring-[#8F6E3B]/10'
                        }`}
                      />
                    ))}
                  </div>

                  {otpError && (
                    <p className="text-xs text-red-600 mt-2 text-center font-medium">{otpError}</p>
                  )}
                </div>

                {/* Verify & Pay Button */}
                <button
                  type="button"
                  onClick={() => handleVerifyOtpAndPay()}
                  disabled={isProcessing || otp.length < 6}
                  className="w-full py-4 px-6 rounded-xl bg-gradient-to-r from-[#8F6E3B] via-[#A88347] to-[#8F6E3B] hover:opacity-95 disabled:opacity-50 text-white text-sm font-semibold shadow-gold flex items-center justify-center gap-2 transition-all cursor-pointer"
                >
                  {isProcessing ? (
                    <span className="flex items-center gap-2">
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Verifying OTP &amp; Publishing Your Invitation...</span>
                    </span>
                  ) : (
                    <span className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Verify OTP &amp; Pay ₹{totalPrice}</span>
                    </span>
                  )}
                </button>

                {/* Resend Options */}
                <div className="flex items-center justify-between text-xs text-[#7A634E] pt-1">
                  <span>Didn&apos;t receive code?</span>
                  {resendTimer > 0 ? (
                    <span className="text-[#8C7359]">
                      Resend in <strong>{resendTimer}s</strong>
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={handleResendOtp}
                      className="font-semibold text-[#8F6E3B] hover:underline cursor-pointer"
                    >
                      Resend OTP
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* ORDER SUMMARY: Compact collapsible strip above OTP on < lg mobile; full right column on lg+ */}
          <div className="order-1 lg:order-2 lg:col-span-5 bg-[#FCFAF6] rounded-2xl sm:rounded-3xl p-4 sm:p-8 border border-[#DFCEAF] shadow-luxury space-y-4 sm:space-y-6">
            {/* Mobile Compact Summary Toggle Bar */}
            <button
              type="button"
              onClick={() => setShowMobileSummary((prev) => !prev)}
              className="lg:hidden w-full flex items-center justify-between gap-3 text-left cursor-pointer"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-[52px] rounded-lg overflow-hidden border border-[#DFCEAF] bg-[#111827] shrink-0">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={cart[0]?.template?.previewImage || '/images/templates/royal-navy-wedding-card.webp'}
                    alt={cart[0]?.template?.title || 'Card thumbnail'}
                    className="block w-full h-full object-cover object-center"
                  />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[#2C2114] truncate">
                    {cart[0]?.customization?.names || cart[0]?.template?.title || 'Digital Invitation'}
                    {cart.length > 1 ? ` +${cart.length - 1} more` : ''}
                  </p>
                  <p className="text-[11px] text-[#8F6E3B] font-medium flex items-center gap-1">
                    <span>{showMobileSummary ? 'Hide details & promo' : 'View details & promo code'}</span>
                    <ChevronDown
                      className={`w-3.5 h-3.5 transition-transform ${showMobileSummary ? 'rotate-180' : ''}`}
                    />
                  </p>
                </div>
              </div>
              <div className="text-right shrink-0">
                <span className="text-base font-serif font-bold text-[#2C2114]">₹{totalPrice}</span>
                {discount > 0 && (
                  <span className="block text-[9.5px] font-semibold text-[#2E6B3F]">
                    -₹{discount} off
                  </span>
                )}
              </div>
            </button>

            <div className={`${showMobileSummary ? 'block pt-3 border-t border-[#EFE7D5]' : 'hidden'} lg:block space-y-5`}>
              <h3 className="hidden lg:block font-serif text-lg font-medium text-[#2C2114] border-b border-[#EFE7D5] pb-3">
                Order Summary ({cart.length} item{cart.length > 1 ? 's' : ''})
              </h3>

              {/* Cart Items List */}
              <div className="space-y-3.5 max-h-[360px] overflow-y-auto pr-1">
                {cart.map((item, idx) => (
                  <div key={item.customizedId || idx} className="flex gap-3 items-center">
                    <div className="w-12 h-16 sm:w-16 sm:h-20 rounded-xl overflow-hidden border border-[#DFCEAF] bg-[#111827] relative flex-shrink-0 shadow-sm aspect-[3/4]">
                      <img
                        src={item.template?.previewImage || '/images/templates/royal-navy-wedding-card.webp'}
                        alt={item.template?.title || 'Card thumbnail'}
                        className="w-full h-full object-cover object-center"
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="text-xs font-semibold text-[#2C2114] truncate">
                        {item.customization?.names || item.template.title}
                      </h4>
                      <p className="text-[10px] text-[#7A634E] truncate">
                        {item.template.occasion} • Live Invitation
                      </p>
                      {(() => {
                        const origPrice = item.template.originalPrice || item.template.originalPriceINR || 999;
                        const dynamicBadge = computeDiscountBadge(
                          item.template.price,
                          origPrice,
                          item.template.discountBadge
                        );
                        return (
                          <div className="flex items-center gap-1.5 mt-0.5">
                            {origPrice > item.template.price && (
                              <span className="text-[11px] text-[#99816B] line-through">₹{origPrice}</span>
                            )}
                            <span className="text-xs font-bold text-[#8F6E3B]">₹{item.template.price}</span>
                            {dynamicBadge && (
                              <span className="text-[9px] bg-emerald-50 text-emerald-800 border border-emerald-200 px-1 py-0.5 rounded font-semibold">
                                {dynamicBadge}
                              </span>
                            )}
                          </div>
                        );
                      })()}
                    </div>
                  </div>
                ))}
              </div>

              {/* Collapsible Promo Code (works even when user comes directly from Customizer) */}
              <div className="border-t border-[#EFE7D5] pt-3">
                <button
                  type="button"
                  onClick={() => setShowPromoInput((prev) => !prev)}
                  className="w-full flex items-center justify-between text-xs font-medium text-[#49341F] cursor-pointer"
                >
                  <span className="flex items-center gap-1.5">
                    <Tag className="w-3.5 h-3.5 text-[#A77B35]" />
                    <span>{appliedCoupon ? `Promo Applied (${appliedCoupon})` : 'Have a promo code?'}</span>
                  </span>
                  <ChevronDown
                    className={`w-3.5 h-3.5 text-[#8F6E3B] transition-transform ${
                      showPromoInput || appliedCoupon ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                {(showPromoInput || appliedCoupon) && (
                  <form onSubmit={handleApplyCoupon} className="space-y-2 mt-2">
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={couponInput}
                        onChange={(e) => setCouponInput(e.target.value)}
                        placeholder="Enter promo code"
                        disabled={applyingCoupon}
                        className="flex-1 px-3 py-1.5 text-xs rounded-xl border border-[#DFCEAF] bg-white text-[#2C2114] uppercase focus:outline-none focus:ring-1 focus:ring-[#A77B35] disabled:opacity-60"
                      />
                      <button
                        type="submit"
                        disabled={applyingCoupon || !couponInput.trim()}
                        className="px-3.5 py-1.5 bg-[#8F6E3B] text-white text-xs font-semibold rounded-xl hover:bg-[#7D5F31] cursor-pointer disabled:opacity-50"
                      >
                        {applyingCoupon ? '...' : 'Apply'}
                      </button>
                    </div>
                    {couponError && <p className="text-[10px] text-red-600">{couponError}</p>}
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

              {/* Price Breakdown */}
              <div className="border-t border-[#EFE7D5] pt-3 space-y-2 text-xs">
                <div className="flex justify-between text-[#7A634E]">
                  <span>Subtotal</span>
                  <span>₹{totalPrice + discount}</span>
                </div>
                {discount > 0 && (
                  <div className="flex justify-between text-[#2E6B3F] font-medium">
                    <span>Discount</span>
                    <span>-₹{discount}</span>
                  </div>
                )}
                <div className="flex justify-between text-[#7A634E]">
                  <span>Delivery</span>
                  <span className="text-[#2E6B3F] font-medium">Instant Digital Unlock</span>
                </div>
                <div className="flex justify-between text-sm font-serif font-semibold text-[#2C2114] pt-2 border-t border-[#EFE7D5]">
                  <span>Total Due</span>
                  <span className="text-[#8F6E3B]">₹{totalPrice}</span>
                </div>
              </div>

              {/* Guarantee Callout */}
              <div className="p-3 bg-[#FAF7F2] rounded-xl border border-[#DFCEAF] flex items-center gap-2.5 text-[11px] text-[#5C4523]">
                <Sparkles className="w-4 h-4 text-[#8F6E3B] flex-shrink-0" />
                <span>Includes lifetime hosting, guest RSVP dashboard, and instant music sync.</span>
              </div>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}

