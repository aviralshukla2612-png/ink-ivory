import {
  PaymentProvider,
  PaymentProviderId,
  CreateOrderInput,
  CreatedOrderResult,
  VerifyPaymentInput,
  VerificationResult,
  WebhookEventResult,
} from '../types';
import {
  createRazorpayOrder,
  fetchRazorpayPaymentDetails,
  verifyRazorpaySignature,
  verifyWebhookSignature,
  getRazorpayKeyId,
  hasConfiguredRazorpayKeys,
} from '../../razorpay';
import { logSecurityEvent } from '../../security/logger';

export class RazorpayProvider implements PaymentProvider {
  readonly id: PaymentProviderId = 'razorpay';
  readonly name = 'Razorpay Gateway';

  get isConfigured(): boolean {
    return hasConfiguredRazorpayKeys();
  }

  async createOrder(input: CreateOrderInput): Promise<CreatedOrderResult> {
    const result = await createRazorpayOrder({
      amount: input.amountPaise,
      currency: input.currency || 'INR',
      receipt: input.receipt,
      notes: {
        draftId: input.draftId,
        templateId: input.templateId,
        customerPhone: input.customerPhone,
        customerName: input.customerName,
        ...(input.notes || {}),
      },
    });

    return {
      provider: this.id,
      providerOrderId: result.id,
      amount: result.amount,
      currency: result.currency,
      isLiveOrder: result.isLiveRazorpayOrder,
      providerData: {
        keyId: getRazorpayKeyId(),
      },
    };
  }

  async verifyPayment(input: VerifyPaymentInput): Promise<VerificationResult> {
    if (!input.signature) {
      logSecurityEvent({
        event: 'PAYMENT_VERIFICATION_MISSING_SIGNATURE',
        level: 'CRITICAL',
        details: { orderId: input.orderId, paymentId: input.paymentId },
      });
      return {
        success: false,
        provider: this.id,
        providerPaymentId: input.paymentId,
        providerOrderId: input.orderId,
        status: 'FAILED',
        amountPaise: input.expectedAmountPaise || 0,
        currency: input.expectedCurrency || 'INR',
        signatureValid: false,
        error: 'Missing payment signature.',
      };
    }

    const isValid = verifyRazorpaySignature({
      orderId: input.orderId,
      paymentId: input.paymentId,
      signature: input.signature,
    });

    if (!isValid) {
      logSecurityEvent({
        event: 'PAYMENT_SIGNATURE_VERIFICATION_FAILED',
        level: 'CRITICAL',
        details: { orderId: input.orderId, paymentId: input.paymentId },
      });
      return {
        success: false,
        provider: this.id,
        providerPaymentId: input.paymentId,
        providerOrderId: input.orderId,
        status: 'FAILED',
        amountPaise: input.expectedAmountPaise || 0,
        currency: input.expectedCurrency || 'INR',
        signatureValid: false,
        error: 'Invalid payment signature. Verification rejected.',
      };
    }

    // Server-to-server Razorpay payment status/amount/order verification for live orders
    const isRealLivePayment =
      hasConfiguredRazorpayKeys() &&
      /^pay_[a-zA-Z0-9]+$/.test(input.paymentId) &&
      !input.paymentId.startsWith('pay_test_') &&
      !input.paymentId.startsWith('pay_dev_') &&
      !input.paymentId.startsWith('pay_mock_') &&
      !input.orderId.startsWith('order_test_') &&
      !input.orderId.startsWith('local_order_');

    let confirmedAmountPaise = input.expectedAmountPaise || 0;
    let confirmedCurrency = (input.expectedCurrency || 'INR').toUpperCase();

    if (isRealLivePayment) {
      const lookup = await fetchRazorpayPaymentDetails(input.paymentId);
      if (lookup.outcome === 'ok') {
        const p = lookup.payment;
        const expectedAmount = input.expectedAmountPaise || 0;
        const orderMatches = !p.order_id || p.order_id === input.orderId;
        const statusAllowed = p.status === 'captured' || p.status === 'authorized';
        const amountMatches = expectedAmount <= 0 || p.amount >= expectedAmount;
        const currencyMatches = !input.expectedCurrency || p.currency === confirmedCurrency;

        if (!orderMatches || !statusAllowed || !amountMatches || !currencyMatches) {
          logSecurityEvent({
            event: 'PAYMENT_GATEWAY_MISMATCH_REJECTED',
            level: 'CRITICAL',
            details: {
              orderId: input.orderId,
              paymentId: input.paymentId,
              gatewayOrderId: p.order_id,
              gatewayStatus: p.status,
              gatewayAmount: p.amount,
              expectedAmount,
              gatewayCurrency: p.currency,
              expectedCurrency: confirmedCurrency,
            },
          });
          return {
            success: false,
            provider: this.id,
            providerPaymentId: input.paymentId,
            providerOrderId: input.orderId,
            status: 'FAILED',
            amountPaise: p.amount,
            currency: p.currency,
            signatureValid: false,
            error: 'Payment gateway confirmation failed: payment status, order, or amount mismatch.',
          };
        }

        confirmedAmountPaise = p.amount || confirmedAmountPaise;
        confirmedCurrency = p.currency || confirmedCurrency;
      } else if (lookup.outcome === 'rejected') {
        logSecurityEvent({
          event: 'PAYMENT_GATEWAY_NOT_FOUND_REJECTED',
          level: 'CRITICAL',
          details: {
            orderId: input.orderId,
            paymentId: input.paymentId,
            reason: lookup.reason,
          },
        });
        return {
          success: false,
          provider: this.id,
          providerPaymentId: input.paymentId,
          providerOrderId: input.orderId,
          status: 'FAILED',
          amountPaise: confirmedAmountPaise,
          currency: confirmedCurrency,
          signatureValid: false,
          error: 'Payment record could not be confirmed with Razorpay gateway.',
        };
      } else {
        // Transient Razorpay GET timeout/5xx: cryptographic HMAC-SHA256 signature already verified
        // using RAZORPAY_KEY_SECRET; log degraded lookup and let webhook reconciliation double-check.
        logSecurityEvent({
          event: 'RAZORPAY_PAYMENT_FETCH_DEGRADED',
          level: 'WARN',
          details: {
            orderId: input.orderId,
            paymentId: input.paymentId,
            reason: lookup.reason,
          },
        });
      }
    }

    return {
      success: true,
      provider: this.id,
      providerPaymentId: input.paymentId,
      providerOrderId: input.orderId,
      status: 'CAPTURED',
      amountPaise: confirmedAmountPaise,
      currency: confirmedCurrency,
      signatureValid: true,
    };
  }

  async verifyWebhook(rawBody: string, signature: string): Promise<boolean> {
    const webhookSecret = (process.env.RAZORPAY_WEBHOOK_SECRET || '').trim();
    if (!webhookSecret) {
      logSecurityEvent({
        event: 'RAZORPAY_WEBHOOK_SECRET_MISSING',
        level: 'CRITICAL',
      });
      return false;
    }
    return verifyWebhookSignature(rawBody, signature, webhookSecret);
  }

  async parseWebhookEvent(rawBody: string, signature: string): Promise<WebhookEventResult> {
    const isAuthentic = await this.verifyWebhook(rawBody, signature);
    if (!isAuthentic) {
      throw new Error('Invalid webhook signature');
    }

    const event = JSON.parse(rawBody);
    const eventId = event.event_id || event.id || `evt_rzp_${Date.now()}`;
    const eventType = event.event || '';

    const paymentEntity = event.payload?.payment?.entity;
    const orderEntity = event.payload?.order?.entity;
    const refundEntity = event.payload?.refund?.entity;

    const orderId = paymentEntity?.order_id || orderEntity?.id;
    const paymentId = paymentEntity?.id || refundEntity?.payment_id;
    const amountPaise = refundEntity?.amount || paymentEntity?.amount || orderEntity?.amount;
    const currency = refundEntity?.currency || paymentEntity?.currency || orderEntity?.currency || 'INR';

    let status: WebhookEventResult['status'] = 'PROCESSING';
    let isHandled = false;

    if (eventType === 'payment.captured' || eventType === 'order.paid') {
      status = 'CAPTURED';
      isHandled = true;
    } else if (eventType === 'payment.authorized') {
      status = 'AUTHORIZED';
      isHandled = true;
    } else if (eventType === 'payment.failed') {
      status = 'FAILED';
      isHandled = true;
    } else if (eventType === 'refund.processed' || eventType === 'refund.created') {
      status = 'REFUNDED';
      isHandled = true;
    }

    return {
      provider: this.id,
      eventId,
      eventType,
      orderId,
      paymentId,
      status,
      amountPaise,
      currency,
      isHandled,
      rawEntity: event,
    };
  }
}
