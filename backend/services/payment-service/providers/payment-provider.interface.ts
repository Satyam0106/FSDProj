import { PaymentRequest, PaymentResponse, RefundResponse } from '../../../shared/types';

export interface PaymentStatusResponse {
  providerPaymentId: string;
  status: 'SUCCESS' | 'FAILED' | 'TIMEOUT' | 'PROCESSING';
  amount?: number;
}

export interface PaymentProvider {
  name: string;
  createPayment(request: PaymentRequest): Promise<PaymentResponse>;
  getPaymentStatus(providerPaymentId: string): Promise<PaymentStatusResponse>;
  refundPayment(providerPaymentId: string, amount: number): Promise<RefundResponse>;
}
