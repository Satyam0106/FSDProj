import { PaymentProvider, PaymentStatusResponse } from './payment-provider.interface';
import { PaymentRequest, PaymentResponse, RefundResponse } from '../../../shared/types';
import crypto from 'crypto';

export class MockProvider implements PaymentProvider {
  public readonly name = 'MOCK';

  public async createPayment(request: PaymentRequest): Promise<PaymentResponse> {
    // Artificial realistic delay (350ms) to allow frontend to show 'Processing Payment...'
    await new Promise((resolve) => setTimeout(resolve, 350));

    // Mode determination: explicit simulator outcome override from Dev Console takes precedence,
    // otherwise fallback to environment variable PAYMENT_MODE, defaulting to SUCCESS
    const outcome =
      request.simulatorOutcome ||
      process.env.PAYMENT_MODE?.toUpperCase() ||
      'SUCCESS';

    const providerPaymentId = `mock_pay_${crypto.randomBytes(6).toString('hex')}`;

    if (outcome === 'SUCCESS') {
      return {
        providerPaymentId,
        status: 'SUCCESS',
        rawResponse: {
          gateway: 'PayFlow Mock Gateway v1.0',
          settlement: 'INSTANT_SETTLED',
          authorizedAt: new Date().toISOString(),
        },
      };
    }

    if (outcome === 'FAILED') {
      return {
        providerPaymentId,
        status: 'FAILED',
        errorCode: 'INSUFFICIENT_FUNDS_OR_DECLINED',
        errorMessage: 'Transaction declined by issuing bank sandbox simulator',
        rawResponse: {
          gateway: 'PayFlow Mock Gateway v1.0',
          declineCode: 'BANK_DECLINED_04',
        },
      };
    }

    if (outcome === 'TIMEOUT') {
      return {
        providerPaymentId,
        status: 'TIMEOUT',
        errorCode: 'GATEWAY_TIMEOUT',
        errorMessage: 'Simulated issuing bank network timeout after 5000ms',
        rawResponse: {
          gateway: 'PayFlow Mock Gateway v1.0',
          latencyMs: 5002,
        },
      };
    }

    // Default fallback to success
    return {
      providerPaymentId,
      status: 'SUCCESS',
    };
  }

  public async getPaymentStatus(providerPaymentId: string): Promise<PaymentStatusResponse> {
    return {
      providerPaymentId,
      status: 'SUCCESS',
    };
  }

  public async refundPayment(providerPaymentId: string, amount: number): Promise<RefundResponse> {
    await new Promise((resolve) => setTimeout(resolve, 200));
    return {
      refundId: `mock_ref_${crypto.randomBytes(6).toString('hex')}`,
      status: 'SUCCESS',
      amount,
    };
  }
}
