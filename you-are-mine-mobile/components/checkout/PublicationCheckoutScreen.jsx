// YOU ARE MINE — PublicationCheckoutScreen Component
// Master Checkout Screen with server quotes, coupon application, and platform-compliant payment launch.

import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  ScrollView,
  SafeAreaView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Image,
  StyleSheet,
} from 'react-native';
import { useRouter } from 'expo-router';
import { ArrowLeft, Shield } from 'lucide-react-native';
import { Colors } from '../../constants/colors';
import { PaymentService } from '../../services/payments/payment.service';
import { PaymentProviderFactory } from '../../services/payments/payment-provider.factory';
import { DraftsService } from '../../services/drafts.service';
import { TemplatesService } from '../../services/templates.service';
import { useAuthStore } from '../../store/auth.store';
import { useCartStore } from '../../store/cart.store';
import { useEditorStore } from '../../store/editor.store';

import { DltPhoneOtpCard } from '../auth/DltPhoneOtpCard';
import OrderSummaryCard from './OrderSummaryCard';
import PriceBreakdown from './PriceBreakdown';
import CouponInput from './CouponInput';
import PaymentMethodSelector from './PaymentMethodSelector';
import CheckoutFooter from './CheckoutFooter';
import RazorpayWebViewModal from './RazorpayWebViewModal';

export default function PublicationCheckoutScreen({ draftId }) {
  const router = useRouter();
  const { customer, isAuthenticated, confirmOtp } = useAuthStore();

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [couponLoading, setCouponLoading] = useState(false);

  const [draft, setDraft] = useState(null);
  const [template, setTemplate] = useState(null);
  const [quote, setQuote] = useState(null);
  const [appliedCoupon, setAppliedCoupon] = useState(null);

  // DLT SMS OTP verification + mobile number state
  const storedDigits = customer?.phone ? customer.phone.replace(/\D/g, '').slice(-10) : '';
  const [customerPhone, setCustomerPhone] = useState(storedDigits);
  const [verifiedPhone, setVerifiedPhone] = useState(
    isAuthenticated && storedDigits.length === 10 ? storedDigits : ''
  );
  const [otpCode, setOtpCode] = useState('');
  const [phoneError, setPhoneError] = useState('');

  // Native WebView fallback modal bridge for Razorpay Checkout
  const [rzpModalOptions, setRzpModalOptions] = useState(null);
  const rzpPromiseRef = useRef(null);

  const openWebViewCheckout = (options) =>
    new Promise((resolve, reject) => {
      rzpPromiseRef.current = { resolve, reject };
      setRzpModalOptions(options);
    });

  const providers = PaymentProviderFactory.getAvailableProviders();
  const primaryProvider = PaymentProviderFactory.getPrimaryProvider();
  const [selectedProviderId, setSelectedProviderId] = useState(primaryProvider.providerId);

  // Initialize checkout by loading or creating draft, loading template, and authoritative quote
  useEffect(() => {
    let isMounted = true;

    async function initializeCheckout() {
      if (!draftId) {
        Alert.alert('Error', 'Invalid draft ID for checkout.');
        router.back();
        return;
      }

      try {
        setLoading(true);

        // 1. Resolve Template metadata and existing Draft (including offline/local editor draft fallback)
        const editorSnapshot = useEditorStore.getState();
        const isLocalDraftId = String(draftId).startsWith('drf_local_');
        let draftData = isLocalDraftId
          ? null
          : await DraftsService.getDraft(draftId).catch(() => null);
        let templateData = null;

        const matchingStoreTemplateId =
          editorSnapshot?.draftId === draftId ? editorSnapshot?.templateId : null;

        try {
          const templates = await TemplatesService.getTemplates();
          const lookupId = draftData?.templateId || matchingStoreTemplateId || draftId;
          templateData = templates.find((t) => t.id === lookupId || t.slug === lookupId) || null;
        } catch (tErr) {
          console.warn('Template fetch warning:', tErr);
        }

        if (!templateData) {
          const fallbackTplId = matchingStoreTemplateId || (String(draftId).startsWith('tpl-') ? draftId : null);
          if (fallbackTplId) {
            try {
              templateData = await TemplatesService.getTemplateById(fallbackTplId);
            } catch (tErr) {
              console.warn('Single template fetch warning:', tErr);
            }
          }
        }

        // 2. Fetch authoritative Server Quote early so TOTAL DUE never renders empty if draft creation retries
        const quoteTargetId = draftData?.templateId || templateData?.id || draftId;
        let quoteRes = null;
        try {
          quoteRes = await PaymentService.getQuote(quoteTargetId);
        } catch (qErr) {
          console.warn('Quote fetch warning:', qErr);
        }

        if (isMounted) {
          setTemplate(templateData);
          const resolvedInr = Number.isFinite(Number(templateData?.price)) ? Number(templateData.price) : 299;
          const resolvedPaise = Math.round(resolvedInr * 100);
          setQuote(quoteRes?.quote || {
            baseAmountPaise: resolvedPaise,
            finalAmountPaise: resolvedPaise,
            baseAmountRupees: resolvedInr,
            finalAmountRupees: resolvedInr,
            formattedBase: `₹${resolvedInr}`,
            formattedFinal: `₹${resolvedInr}`,
          });
        }

        if (!draftData && templateData) {
          draftData = await DraftsService.createDraft({
            templateId: templateData.id,
            title: templateData.title || 'My Celebration Invitation',
            fields: templateData.defaultFields || {},
            design: templateData.designConfig || {},
          });
        }

        if (!draftData) {
          throw new Error('Draft not found or unauthorized.');
        }

        if (isMounted) {
          setDraft(draftData);
        }
      } catch (err) {
        Alert.alert('Checkout Initialization Error', err.message || 'Unable to open checkout for this draft.', [
          { text: 'Return', onPress: () => router.back() },
        ]);
      } finally {
        if (isMounted) setLoading(false);
      }
    }

    initializeCheckout();

    return () => {
      isMounted = false;
    };
  }, [draftId]);

  // Handle Coupon Application
  const handleApplyCoupon = async (couponCode) => {
    try {
      setCouponLoading(true);
      const quoteTargetId = draft?.templateId || template?.id || draftId;
      const res = await PaymentService.getQuote(quoteTargetId, couponCode);
      if (res?.quote) {
        setQuote(res.quote);
        setAppliedCoupon(couponCode);
      }
    } catch (err) {
      throw err;
    } finally {
      setCouponLoading(false);
    }
  };

  // Handle Coupon Removal
  const handleRemoveCoupon = async () => {
    try {
      setCouponLoading(true);
      const quoteTargetId = draft?.templateId || template?.id || draftId;
      const res = await PaymentService.getQuote(quoteTargetId, null);
      if (res?.quote) {
        setQuote(res.quote);
        setAppliedCoupon(null);
      }
    } catch (err) {
      console.warn('Failed to reset quote:', err);
    } finally {
      setCouponLoading(false);
    }
  };

  // Handle DLT OTP verification + Razorpay / Platform Payment Execution
  const handlePublishAndPay = async () => {
    if (submitting) return; // Prevent double taps

    const activeDraftId = draft?.id || draftId;
    const cleanPhone = customerPhone.replace(/\D/g, '').slice(-10);
    if (cleanPhone.length < 10) {
      setPhoneError('Please enter a valid 10-digit mobile number for DLT OTP & order delivery.');
      return;
    }

    const providerObj = PaymentProviderFactory.getPrimaryProvider();
    if (!providerObj || !providerObj.isAvailable()) {
      Alert.alert(
        'Checkout Unavailable',
        'Razorpay Checkout is currently unavailable in this runtime. Please try again.'
      );
      return;
    }

    try {
      setSubmitting(true);
      setPhoneError('');

      // 0. Ensure DLT SMS OTP verification matches website checkout
      let freshOtpProof = null;
      if (verifiedPhone !== cleanPhone) {
        const cleanOtp = otpCode.replace(/\D/g, '').slice(0, 6);
        if (cleanOtp.length < 6) {
          setPhoneError('Please send and verify the 6-digit DLT OTP sent to your mobile number.');
          setSubmitting(false);
          return;
        }
        const otpRes = await confirmOtp(cleanPhone, cleanOtp);
        if (!otpRes?.success) {
          setPhoneError(otpRes?.error || 'Incorrect DLT OTP code. Please check your SMS.');
          setSubmitting(false);
          return;
        }
        freshOtpProof = otpRes.verificationToken || null;
        setVerifiedPhone(cleanPhone);
      }

      const customerName = draft?.fields?.names || customer?.name || 'Valued Customer';
      const customerEmail = customer?.email || `${cleanPhone}@customer.youaremine.online`;
      const customerPayload = {
        name: customerName,
        email: customerEmail,
        phone: cleanPhone,
      };
      const orderCustomerInfo = {
        customerPhone: `+91 ${cleanPhone}`,
        customerName,
        otpVerificationToken: freshOtpProof,
      };

      // 1. Create or retrieve authoritative server Razorpay order (with website-style stale-draft recovery)
      let currentDraftId = activeDraftId;
      let orderRes = null;
      try {
        orderRes = await PaymentService.createOrder(
          currentDraftId,
          appliedCoupon,
          'razorpay',
          orderCustomerInfo
        );
      } catch (createErr) {
        const msg = String(createErr?.message || '');
        const isMissingOrUnownedDraft =
          /draft/i.test(msg) || /not found/i.test(msg) || /unauthorized/i.test(msg);
        if (isMissingOrUnownedDraft && template?.id) {
          const recoveredDraft = await DraftsService.createDraft({
            templateId: template.id,
            title: template.title || 'My Celebration Invitation',
            fields: draft?.fields || template.defaultFields || {},
            design: draft?.design || template.designConfig || {},
          });
          if (recoveredDraft?.id) {
            currentDraftId = recoveredDraft.id;
            setDraft(recoveredDraft);
            orderRes = await PaymentService.createOrder(
              currentDraftId,
              appliedCoupon,
              'razorpay',
              orderCustomerInfo
            );
          } else {
            throw createErr;
          }
        } else {
          throw createErr;
        }
      }

      if (!orderRes?.success || !orderRes?.orderId || !(orderRes?.keyId || orderRes?.key)) {
        throw new Error(orderRes?.error || 'Unable to initialize Razorpay order with the server.');
      }

      // 2. Launch Razorpay Checkout (Web SDK, Native SDK, or In-App WebView Modal)
      const paymentResult = await providerObj.launchPayment(
        {
          orderId: orderRes.orderId,
          amount: orderRes.amount,
          keyId: orderRes.keyId || orderRes.key,
          isLiveRazorpayOrder: Boolean(orderRes.isLiveRazorpayOrder),
          currency: orderRes.currency || 'INR',
          draftTitle: draft?.title || template?.title || 'Celebration Invitation',
        },
        customerPayload,
        openWebViewCheckout
      );

      if (!paymentResult?.paymentId) {
        throw new Error('Payment confirmation did not return a Razorpay payment reference.');
      }

      const rawSlugSource = draft?.fields?.names || template?.slug || 'invitation';
      const cleanedSlug = rawSlugSource
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');
      const requestedSlug = cleanedSlug || template?.slug || 'invitation';

      // 3. Server Signature Verification & Atomic Publication Activation (same contract as website)
      const verifyRes = await PaymentService.verifyPayment({
        orderId: paymentResult.orderId || orderRes.orderId,
        paymentId: paymentResult.paymentId,
        signature: paymentResult.signature || '',
        draftId: currentDraftId,
        requestedSlug,
        customerPhone: `+91 ${cleanPhone}`,
        customerName,
        provider: 'razorpay',
      });

      if (verifyRes?.success) {
        await useCartStore.getState().removeFromCart(template?.id || draft?.templateId || draftId);
        // Navigate to Success Screen
        router.replace({
          pathname: '/checkout/success',
          params: {
            slug: verifyRes.slug || 'celebration',
            invitationUrl: verifyRes.invitationUrl || `https://youaremine.online/invite/${verifyRes.slug}`,
            title: draft?.title || 'Bespoke Invitation',
            orderId: orderRes.orderId,
          },
        });
      } else {
        throw new Error(verifyRes?.error || 'Verification completed with uncertain status.');
      }
    } catch (err) {
      if (err.message === 'PAYMENT_CANCELLED_BY_USER') {
        // Customer dismissed modal / cancelled; don't show scary error
        return;
      }

      router.push({
        pathname: '/checkout/failure',
        params: {
          errorMessage: err.message || 'Payment or verification was interrupted.',
          draftId: draftId,
        },
      });
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={Colors.primary} />
        <Text style={styles.loadingText}>Loading bespoke invitation quote...</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
          disabled={submitting}
          activeOpacity={0.7}
        >
          <ArrowLeft size={20} color={Colors.textPrimary} />
        </TouchableOpacity>
        <View style={styles.headerBrandRow}>
          <Image
            source={require('../../assets/logo.png')}
            style={styles.headerInlineLogo}
            resizeMode="contain"
          />
          <Text style={styles.headerTitle}>Checkout</Text>
        </View>
        <View style={styles.headerRightPlaceholder} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Order Summary Card */}
        <OrderSummaryCard draft={draft} template={template} quote={quote} />

        {/* Customer Mobile Verification via TRAI DLT SMS OTP (Matches Website Checkout) */}
        <DltPhoneOtpCard
          customerName={draft?.fields?.names || customer?.name || 'Customer'}
          phone={customerPhone}
          onPhoneChange={(val) => {
            setCustomerPhone(val);
            if (phoneError) setPhoneError('');
          }}
          verifiedPhone={verifiedPhone}
          onVerified={(verified) => setVerifiedPhone(verified)}
          otpValue={otpCode}
          onOtpChange={(val) => {
            setOtpCode(val);
            if (phoneError) setPhoneError('');
          }}
          externalError={phoneError}
        />

        {/* Coupon Input */}
        <CouponInput
          appliedCoupon={appliedCoupon}
          onApplyCoupon={handleApplyCoupon}
          onRemoveCoupon={handleRemoveCoupon}
          loading={couponLoading}
        />

        {/* Payment Method Selector */}
        <PaymentMethodSelector
          providers={providers}
          selectedProviderId={selectedProviderId}
          onSelectProvider={(id) => setSelectedProviderId(id)}
        />

        {/* Price Breakdown */}
        <PriceBreakdown quote={quote} />

        {/* Trust Badges */}
        <View style={styles.trustRow}>
          <Shield size={14} color={Colors.mutedGold} />
          <Text style={styles.trustText}>Official YOU ARE MINE Digital Guarantee</Text>
        </View>
      </ScrollView>

      {/* Sticky Bottom Footer */}
      <CheckoutFooter
        finalAmount={
          quote?.formattedFinal ||
          (quote?.finalAmountRupees !== undefined && quote?.finalAmountRupees !== null
            ? `₹${quote.finalAmountRupees}`
            : quote?.finalAmountPaise !== undefined && quote?.finalAmountPaise !== null
              ? `₹${Math.round(Number(quote.finalAmountPaise) / 100)}`
              : undefined)
        }
        onPublishAndPay={handlePublishAndPay}
        loading={submitting}
      />

      {/* In-App Razorpay WebView Checkout Modal for Mobile Native Runtimes */}
      <RazorpayWebViewModal
        visible={Boolean(rzpModalOptions)}
        options={rzpModalOptions}
        onSuccess={(paymentRes) => {
          setRzpModalOptions(null);
          rzpPromiseRef.current?.resolve(paymentRes);
          rzpPromiseRef.current = null;
        }}
        onCancel={() => {
          setRzpModalOptions(null);
          rzpPromiseRef.current?.reject(new Error('PAYMENT_CANCELLED_BY_USER'));
          rzpPromiseRef.current = null;
        }}
        onError={(err) => {
          setRzpModalOptions(null);
          rzpPromiseRef.current?.reject(err);
          rzpPromiseRef.current = null;
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  loadingContainer: {
    flex: 1,
    backgroundColor: Colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 13,
    color: Colors.textSecondary,
    fontFamily: 'serif',
  },
  header: {
    height: 56,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    backgroundColor: Colors.background,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Colors.divider,
  },
  backButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: Colors.cream,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  headerBrandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerInlineLogo: {
    width: 72,
    height: 24,
  },
  headerTitle: {
    fontFamily: 'serif',
    fontSize: 16,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  headerRightPlaceholder: {
    width: 38,
  },
  scrollContent: {
    paddingBottom: 30,
  },
  trustRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 20,
    marginBottom: 10,
  },
  trustText: {
    fontSize: 11,
    color: Colors.textSecondary,
    fontWeight: '600',
  },
  phoneCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    marginHorizontal: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  phoneHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  phoneCardTitle: {
    fontFamily: 'serif',
    fontSize: 15,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  phoneCardSubtitle: {
    fontSize: 12,
    color: Colors.textSecondary,
    lineHeight: 17,
    marginBottom: 12,
  },
  phoneInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: Colors.border,
    borderRadius: 12,
    backgroundColor: '#FAF7F2',
    overflow: 'hidden',
  },
  phoneInputRowError: {
    borderColor: '#C92A2A',
  },
  countryBadge: {
    paddingHorizontal: 12,
    paddingVertical: 12,
    backgroundColor: '#F3ECE0',
    borderRightWidth: 1,
    borderRightColor: Colors.border,
  },
  countryBadgeText: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  phoneTextInput: {
    flex: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    fontWeight: '600',
    color: Colors.textPrimary,
  },
  phoneErrorText: {
    fontSize: 11,
    color: '#C92A2A',
    fontWeight: '500',
    marginTop: 6,
  },
  deliveryNoticeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 10,
    paddingTop: 8,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: Colors.divider,
  },
  deliveryNoticeText: {
    fontSize: 11,
    color: '#2E6B3F',
    fontWeight: '500',
    flex: 1,
  },
});
