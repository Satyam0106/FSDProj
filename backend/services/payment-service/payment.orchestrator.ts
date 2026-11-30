import { PaymentProvider } from './providers/payment-provider.interface';
import { MockProvider } from './providers/mock-provider';
import { RazorpayProvider } from './providers/razorpay-provider';
import { StripeProvider } from './providers/stripe-provider';
import { PaymentRequest, PaymentResponse } from '../../shared/types';

export class PaymentOrchestrator {
  private providers: Map<string, PaymentProvider> = new Map();

  constructor() {
    this.registerProvider(new MockProvider());
    this.registerProvider(new RazorpayProvider());
    this.registerProvider(new StripeProvider());
  }

  public registerProvider(provider: PaymentProvider) {
    this.providers.set(provider.name.toUpperCase(), provider);
  }

  public selectProvider(providerName?: string): PaymentProvider {
    if (providerName && this.providers.has(providerName.toUpperCase())) {
      return this.providers.get(providerName.toUpperCase())!;
    }
    // Default to MOCK provider for current implementation
    return this.providers.get('MOCK')!;
  }

  public async executePayment(
    request: PaymentRequest,
    preferredProvider = 'MOCK'
  ): Promise<{ provider: PaymentProvider; response: PaymentResponse }> {
    const provider = this.selectProvider(preferredProvider);
    const response = await provider.createPayment(request);
    return { provider, response };
  }
}

export const orchestrator = new PaymentOrchestrator();
