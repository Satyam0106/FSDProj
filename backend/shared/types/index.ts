import { Role, OrderStatus, PaymentStatus, LedgerEntryType, NotificationType } from '@prisma/client';

export interface JwtPayload {
  userId: string;
  email: string;
  role: Role;
}

export interface ApiResponse<T = unknown> {
  success: boolean;
  message?: string;
  data?: T;
  error?: {
    code: string;
    message: string;
    details?: unknown;
  };
}

export interface CreateOrderItemInput {
  productId: string;
  quantity: number;
}

export interface ShippingAddressInput {
  name: string;
  street: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  phone: string;
}

export interface CreateOrderInput {
  items: CreateOrderItemInput[];
  shippingAddress: ShippingAddressInput;
}

export interface CreatePaymentInput {
  orderId: string;
  paymentMethod: string;
  simulatorOutcome?: 'SUCCESS' | 'FAILED' | 'TIMEOUT';
}

export interface PaymentRequest {
  paymentId: string;
  orderId: string;
  amount: number; // in paise
  currency: string;
  customerId: string;
  paymentMethod: string;
  simulatorOutcome?: 'SUCCESS' | 'FAILED' | 'TIMEOUT';
}

export interface PaymentResponse {
  providerPaymentId: string;
  status: 'SUCCESS' | 'FAILED' | 'TIMEOUT';
  errorCode?: string;
  errorMessage?: string;
  rawResponse?: Record<string, unknown>;
}

export interface RefundResponse {
  refundId: string;
  status: 'SUCCESS' | 'FAILED';
  amount: number;
}
