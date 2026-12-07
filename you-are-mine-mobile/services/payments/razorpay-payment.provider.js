// YOU ARE MINE — Razorpay Native / Web Payment Provider
// Supports standard Razorpay modal checkout on web and native SDK on Android direct builds.

import { Platform } from 'react-native';

export class RazorpayPaymentProvider {
  static providerId = 'razorpay';
  static displayName = 'Razorpay (UPI, Cards, NetBanking)';

  /**
   * Check if Razorpay is configured and ready in current runtime
   */
  static isAvailable() {
    if (Platform.OS === 'web') {
      return typeof window !== 'undefined';
    }
    // Native APK SDK OR in-app Razorpay WebView modal supported on Android/iOS
    return true;
  }

  static hasNativeModule() {
    if (Platform.OS === 'web') return false;
    try {
      const nativeRazorpay = require('react-native-razorpay');
      return !!(nativeRazorpay && nativeRazorpay.default);
    } catch {
      return false;
    }
  }

  /**
   * Execute payment flow using backend order details
   * @param {Object} orderDetails - Returned from POST /api/payments/create-order
   * @param {Object} customer - Customer metadata
   * @param {Function} openWebViewCheckout - Fallback modal bridge for Expo Go / pure JS builds
   */
  static async launchPayment(orderDetails, customer = {}, openWebViewCheckout = null) {
    const {
      orderId,
      amount,
      currency = 'INR',
      draftTitle = 'Bespoke Invitation',
      isLiveRazorpayOrder = false,
    } = orderDetails;
    const key = orderDetails.keyId || orderDetails.key;

    if (!orderId || !key) {
      throw new Error('Invalid order reference: Missing Razorpay order ID or publishable key.');
    }

    const useLiveOrderId = Boolean(
      isLiveRazorpayOrder === true && typeof orderId === 'string' && orderId.startsWith('order_')
    );

    const prefill = {
      ...(customer.name ? { name: customer.name } : {}),
      ...(customer.email ? { email: customer.email } : {}),
      ...(customer.phone ? { contact: customer.phone } : {}),
    };

    // 1. Web Environment: Load or invoke standard Razorpay checkout
    if (Platform.OS === 'web') {
      return new Promise((resolve, reject) => {
        if (typeof window === 'undefined') {
          return reject(new Error('Window context not available for Web checkout'));
        }

        const options = {
          key,
          amount,
          currency,
          name: 'You Are Mine',
          description: `Publication: ${draftTitle}`,
          image: 'https://youaremine.online/logo.png',
          ...(useLiveOrderId ? { order_id: orderId } : {}),
          prefill,
          theme: {
            color: '#8F6E3B',
          },
          handler: (response) => {
            resolve({
              provider: 'razorpay',
              orderId: response.razorpay_order_id || orderId,
              paymentId: response.razorpay_payment_id,
              signature: response.razorpay_signature || '',
            });
          },
          modal: {
            ondismiss: () => {
              reject(new Error('PAYMENT_CANCELLED_BY_USER'));
            },
          },
        };

        const openModal = () => {
          const rzp = new window.Razorpay(options);
          rzp.on('payment.failed', (resp) => {
            reject(new Error(resp?.error?.description || 'Transaction declined by Razorpay'));
          });
          rzp.open();
        };

        if (window.Razorpay) {
          openModal();
        } else {
          // Dynamic script injection fallback for web
          const script = document.createElement('script');
          script.src = 'https://checkout.razorpay.com/v1/checkout.js';
          script.async = true;
          script.onload = openModal;
          script.onerror = () => reject(new Error('Failed to load Razorpay payment gateway script'));
          document.body.appendChild(script);
        }
      });
    }

    // 2. Native Android / iOS with Native SDK compiled
    if (this.hasNativeModule()) {
      try {
        const nativeRazorpay = require('react-native-razorpay').default;
        const options = {
          description: `Publication: ${draftTitle}`,
          currency,
          key,
          amount,
          name: 'You Are Mine',
          image: 'https://youaremine.online/logo.png',
          ...(useLiveOrderId ? { order_id: orderId } : {}),
          prefill,
          theme: { color: '#8F6E3B' },
        };

        const data = await nativeRazorpay.open(options);
        return {
          provider: 'razorpay',
          orderId: data.razorpay_order_id || orderId,
          paymentId: data.razorpay_payment_id,
          signature: data.razorpay_signature || '',
        };
      } catch (err) {
        if (err.code === 0 || err.message?.includes('cancelled') || err.description?.includes('cancelled')) {
          throw new Error('PAYMENT_CANCELLED_BY_USER');
        }
        throw new Error(err.description || err.message || 'Razorpay payment flow failed');
      }
    }

    // 3. Expo Go / Standard JS Native Runtime: In-App Razorpay WebView Modal
    if (typeof openWebViewCheckout === 'function') {
      return await openWebViewCheckout({
        key,
        amount,
        currency,
        orderId,
        useLiveOrderId,
        draftTitle,
        prefill,
      });
    }

    throw new Error('Razorpay payment window is unavailable in this runtime.');
  }
}

export default RazorpayPaymentProvider;
