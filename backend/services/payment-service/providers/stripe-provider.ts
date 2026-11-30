import { PaymentProvider, PaymentStatusResponse } from './payment-provider.interface';
import { PaymentRequest, PaymentResponse, RefundResponse } from '../../../shared/types';

export class StripeProvider implements PaymentProvider {
  public readonly name = 'STRIPE';

  public async createPayment(request: PaymentRequest): Promise<PaymentResponse> {
    // Adapter skeleton for Stripe PaymentIntents API
    // const intent = await stripe.paymentIntents.create({ amount: request.amount, currency: request.currency.toLowerCase() });
    return {
      providerPaymentId: `pi_${Date.now()}`,
      status: 'SUCCESS',
      rawResponse: {
        note: 'Stripe adapter skeleton ready for production credentials',
      },
    };
  }

  public async getPaymentStatus(providerPaymentId: string): Promise<PaymentStatusResponse> {
    return {
      providerPaymentId,
      status: 'SUCCESS',
    };
  }

  public async refundPayment(providerPaymentId: string, amount: number): Promise<RefundResponse> {
    return {
      refundId: `re_${Date.now()}`,
      status: 'SUCCESS',
      amount,
    };
  }
}
