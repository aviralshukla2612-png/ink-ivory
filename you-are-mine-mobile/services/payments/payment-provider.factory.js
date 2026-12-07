// YOU ARE MINE — Payment Provider Factory
// Uses the same authoritative Razorpay checkout gateway across website and mobile.

import RazorpayPaymentProvider from './razorpay-payment.provider';

export class PaymentProviderFactory {
  /**
   * Always use the primary Razorpay checkout gateway (matching website checkout)
   */
  static getPrimaryProvider() {
    return RazorpayPaymentProvider;
  }

  /**
   * Return active payment provider(s) for checkout
   */
  static getAvailableProviders() {
    return [
      {
        id: 'razorpay',
        name: 'Razorpay Checkout',
        subtitle: 'UPI, Credit/Debit Cards, NetBanking & Wallets',
        badge: 'Secure Checkout',
        icon: 'credit-card',
        isAvailable: RazorpayPaymentProvider.isAvailable(),
        isPrimary: true,
        policyNote: 'Official Razorpay Checkout — same instant verification as website',
      },
    ];
  }

  /**
   * Get provider instance by ID
   */
  static getProviderById() {
    return RazorpayPaymentProvider;
  }
}

export default PaymentProviderFactory;
