// YOU ARE MINE — PublicationCheckoutScreen Component
// Master Checkout Screen with server quotes, coupon application, and platform-compliant payment launch.

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  ScrollView,
  SafeAreaView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  StyleSheet,
} from 'react-native';
import { useRouter } from 'expo-router';
import { ArrowLeft, Shield, Phone, ShieldCheck } from 'lucide-react-native';
import { Colors } from '../../constants/colors';
import { PaymentService } from '../../services/payments/payment.service';
import { PaymentProviderFactory } from '../../services/payments/payment-provider.factory';
import { DraftsService } from '../../services/drafts.service';
import { TemplatesService } from '../../services/templates.service';
import { useAuthStore } from '../../store/auth.store';

import OrderSummaryCard from './OrderSummaryCard';
import PriceBreakdown from './PriceBreakdown';
import CouponInput from './CouponInput';
import PaymentMethodSelector from './PaymentMethodSelector';
import CheckoutFooter from './CheckoutFooter';

export default function PublicationCheckoutScreen({ draftId }) {
  const router = useRouter();
  const customer = useAuthStore((state) => state.customer);

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [couponLoading, setCouponLoading] = useState(false);

  const [draft, setDraft] = useState(null);
  const [template, setTemplate] = useState(null);
  const [quote, setQuote] = useState(null);
  const [appliedCoupon, setAppliedCoupon] = useState(null);

  // Phone number state for order delivery & live link (just like the website)
  const [customerPhone, setCustomerPhone] = useState(
    customer?.phone ? customer.phone.replace(/\D/g, '').slice(-10) : ''
  );
  const [phoneError, setPhoneError] = useState('');

  const providers = PaymentProviderFactory.getAvailableProviders();
  const primaryProvider = PaymentProviderFactory.getPrimaryProvider();
  const [selectedProviderId, setSelectedProviderId] = useState(primaryProvider.providerId);

  // Initialize checkout by loading draft, template, and authoritative quote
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

        // 1. Fetch Draft
        const draftData = await DraftsService.getDraft(draftId);
        if (!draftData) {
          throw new Error('Draft not found or unauthorized.');
        }

        // 2. Fetch Template Metadata
        let templateData = null;
        try {
          const templates = await TemplatesService.getTemplates();
          templateData = templates.find((t) => t.id === draftData.templateId);
        } catch (tErr) {
          console.warn('Template fetch warning:', tErr);
        }

        // 3. Fetch Server Quote
        const quoteRes = await PaymentService.getQuote(draftId);

        if (isMounted) {
          setDraft(draftData);
          setTemplate(templateData);
          const resolvedInr = Number.isFinite(Number(templateData?.price)) ? Number(templateData.price) : 299;
          const resolvedPaise = Math.round(resolvedInr * 100);
          setQuote(quoteRes?.quote || {
            basePricePaise: resolvedPaise,
            finalPricePaise: resolvedPaise,
            formattedBase: `₹${resolvedInr}`,
            formattedFinal: `₹${resolvedInr}`,
          });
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
      const res = await PaymentService.getQuote(draftId, couponCode);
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
      const res = await PaymentService.getQuote(draftId, null);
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

  // Handle Publish & Pay Execution
  const handlePublishAndPay = async () => {
    if (submitting) return; // Prevent double taps

    // Mobile Number validation (just like website checkout)
    const cleanPhone = customerPhone.replace(/\D/g, '').slice(-10);
    if (cleanPhone.length < 10) {
      setPhoneError('Please enter a valid 10-digit mobile number for order delivery.');
      return;
    }
    setPhoneError('');

    const providerObj = PaymentProviderFactory.getProviderById(selectedProviderId);
    if (!providerObj || !providerObj.isAvailable()) {
      Alert.alert(
        'Platform Provider Notice',
        `The ${providerObj?.displayName || 'selected payment provider'} is currently not active in this development runtime. You can complete publication using the web checkout at youaremine.online or contact concierge support.`
      );
      return;
    }

    try {
      setSubmitting(true);

      const customerPayload = {
        ...(customer || {}),
        phone: '+91 ' + cleanPhone,
      };

      // 1. Create or retrieve active payment order
      const orderRes = await PaymentService.createOrder(draftId, appliedCoupon, selectedProviderId);

      // 2. Launch Native Payment SDK
      const paymentResult = await providerObj.launchPayment(
        {
          orderId: orderRes.orderId,
          amount: orderRes.amount,
          key: orderRes.key,
          currency: orderRes.currency || 'INR',
          draftTitle: draft?.title || 'Celebration Invitation',
        },
        customerPayload
      );

      // 3. Server Verification & Atomic Publication Activation
      const verifyRes = await PaymentService.verifyPayment({
        orderId: orderRes.orderId,
        paymentId: paymentResult.paymentId || `pay_${Date.now()}`,
        signature: paymentResult.signature || '',
        provider: selectedProviderId,
      });

      if (verifyRes?.success) {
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
        <Text style={styles.headerTitle}>Checkout & Publish</Text>
        <View style={styles.headerRightPlaceholder} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Order Summary Card */}
        <OrderSummaryCard draft={draft} template={template} quote={quote} />

        {/* Customer Delivery Phone Card (Like Website Checkout) */}
        <View style={styles.phoneCard}>
          <View style={styles.phoneHeaderRow}>
            <Phone size={16} color={Colors.primary} />
            <Text style={styles.phoneCardTitle}>Delivery & Invitation Access</Text>
          </View>
          <Text style={styles.phoneCardSubtitle}>
            Enter your mobile number to receive your live invitation link and order invoice via SMS.
          </Text>

          <View style={[styles.phoneInputRow, phoneError ? styles.phoneInputRowError : null]}>
            <View style={styles.countryBadge}>
              <Text style={styles.countryBadgeText}>🇮🇳 +91</Text>
            </View>
            <TextInput
              style={styles.phoneTextInput}
              placeholder="Enter 10-digit mobile number"
              placeholderTextColor="#A89B92"
              keyboardType="phone-pad"
              maxLength={10}
              value={customerPhone}
              onChangeText={(val) => {
                setCustomerPhone(val.replace(/\D/g, ''));
                if (phoneError) setPhoneError('');
              }}
            />
          </View>
          {phoneError ? <Text style={styles.phoneErrorText}>{phoneError}</Text> : null}

          <View style={styles.deliveryNoticeRow}>
            <ShieldCheck size={14} color="#2E6B3F" />
            <Text style={styles.deliveryNoticeText}>
              Your live invitation link is sent to this number upon payment.
            </Text>
          </View>
        </View>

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
        finalAmount={quote?.formattedFinal}
        onPublishAndPay={handlePublishAndPay}
        loading={submitting}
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
  headerTitle: {
    fontFamily: 'serif',
    fontSize: 18,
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
