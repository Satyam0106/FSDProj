import { PaymentProvider, PaymentStatusResponse } from './payment-provider.interface';
import { PaymentRequest, PaymentResponse, RefundResponse } from '../../../shared/types';

export class RazorpayProvider implements PaymentProvider {
  public readonly name = 'RAZORPAY';

  public async createPayment(request: PaymentRequest): Promise<PaymentResponse> {
    // Adapter skeleton for Razorpay Orders API
    // const order = await razorpay.orders.create({ amount: request.amount, currency: request.currency });
    return {
      providerPaymentId: `rzp_order_${Date.now()}`,
      status: 'SUCCESS',
      rawResponse: {
        note: 'Razorpay adapter skeleton ready for production credentials',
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
      refundId: `rfnd_${Date.now()}`,
      status: 'SUCCESS',
      amount,
    };
  }
}
