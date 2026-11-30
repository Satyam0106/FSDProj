import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { api, ApiClientError } from '../services/api';
import { DevConsole } from '../components/DevConsole';
import { PaymentModal } from '../components/PaymentModal';

export const CheckoutPage: React.FC = () => {
  const { user } = useAuth();
  const { items, totalAmountPaise, formattedTotal, clearCart } = useCart();
  const navigate = useNavigate();

  // Payment method selection
  const [paymentMethod, setPaymentMethod] = useState('payflow_wallet');
  const [simulatorOutcome, setSimulatorOutcome] = useState<
    'SUCCESS' | 'FAILED' | 'TIMEOUT' | 'PROCESSING' | 'CREATED' | 'CANCELLED'
  >('SUCCESS');

  // Dev Console Telemetry state
  const [lastRequestPayload, setLastRequestPayload] = useState<any>(null);
  const [lastResponseData, setLastResponseData] = useState<any>(null);
  const [latencyMs, setLatencyMs] = useState(142);
  const [apiStatusCode, setApiStatusCode] = useState('200 OK');
  const [webhookStatus, setWebhookStatus] = useState('Active');

  // Payment Modal State
  const [modalOpen, setModalOpen] = useState(false);
  const [modalState, setModalState] = useState<'processing' | 'success' | 'failed'>('processing');
  const [currentOrderId, setCurrentOrderId] = useState<string>('');
  const [currentPaymentId, setCurrentPaymentId] = useState<string>('');
  const [transactionHash, setTransactionHash] = useState<string>('');
  const [paymentErrorMessage, setPaymentErrorMessage] = useState<string>('');
  const [paymentErrorCode, setPaymentErrorCode] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Default customer & shipping address
  const [shippingAddress] = useState({
    name: user?.name || 'Rahul Sharma',
    street: 'Flat 402, Indiranagar 100ft Road',
    city: 'Bengaluru',
    state: 'Karnataka',
    postalCode: '560038',
    country: 'IN',
    phone: '+91 98765 43210',
  });

  // Calculate order items
  const orderItems = items.map((i) => ({
    productId: i.productId,
    quantity: i.quantity,
  }));

  // Update dev console default payload preview
  useEffect(() => {
    setLastRequestPayload({
      amount: totalAmountPaise,
      currency: 'INR',
      customerId: user?.id || 'cust_rahul_921',
      orderId: currentOrderId || 'ORD-10291',
      paymentMethod,
      simulatorOutcome,
    });
  }, [totalAmountPaise, user, paymentMethod, simulatorOutcome, currentOrderId]);

  // Main Payment Orchestration Flow
  const handlePayNow = async () => {
    if (!user) {
      navigate('/login');
      return;
    }

    if (items.length === 0) {
      alert('Your shopping bag is empty. Please add items to proceed.');
      navigate('/');
      return;
    }

    setIsSubmitting(true);
    setModalOpen(true);
    setModalState('processing');

    const startTime = Date.now();

    try {
      // Step 1: Create Order & Reserve Inventory
      const orderRes = await api.orders.create({
        items: orderItems,
        shippingAddress,
      });

      const orderId = orderRes.order.id;
      setCurrentOrderId(orderId);

      // Step 2: Generate Idempotency Key
      const idempotencyKey = `idemp_${orderId}_${Date.now()}`;

      const paymentPayload = {
        orderId,
        paymentMethod,
        simulatorOutcome:
          simulatorOutcome === 'SUCCESS' ||
          simulatorOutcome === 'FAILED' ||
          simulatorOutcome === 'TIMEOUT'
            ? simulatorOutcome
            : undefined,
      };

      setLastRequestPayload({
        ...paymentPayload,
        amount: totalAmountPaise,
        currency: 'INR',
        customerId: user.id,
      });

      // Step 3: Call Payment Orchestrator API
      const paymentRes = await api.payments.process(paymentPayload, idempotencyKey);
      const elapsed = Date.now() - startTime;
      setLatencyMs(elapsed);
      setApiStatusCode('200 OK');
      setWebhookStatus('Delivered 200');
      setLastResponseData(paymentRes);

      // Step 4: Display Success
      setCurrentPaymentId(paymentRes.paymentId);
      setTransactionHash(paymentRes.transactionHash || '0x8f7a819b76c82001');
      setModalState('success');
      clearCart();
    } catch (err: any) {
      const elapsed = Date.now() - startTime;
      setLatencyMs(elapsed);

      let errCode = 'PAYMENT_FAILED';
      let errMsg = err.message || 'Payment provider declined the transaction';

      if (err instanceof ApiClientError) {
        errCode = err.code;
        errMsg = err.message;
        setApiStatusCode(`${err.status} ${errCode}`);
      } else {
        setApiStatusCode('500 ERROR');
      }

      setWebhookStatus('Triggered Error');
      setLastResponseData({
        error: errCode,
        message: errMsg,
        details: err?.details || {},
      });

      setPaymentErrorCode(errCode);
      setPaymentErrorMessage(errMsg);
      setModalState('failed');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-12 py-8 font-body">
      {/* Checkout Progress Stepper */}
      <nav aria-label="Checkout Progress" className="w-full max-w-2xl mx-auto mb-10">
        <ol className="flex items-center justify-between relative">
          <div className="absolute left-0 top-1/2 -translate-y-1/2 h-0.5 w-full bg-outline-variant/40 -z-0" />
          <div className="absolute left-0 top-1/2 -translate-y-1/2 h-0.5 w-full bg-secondary -z-0" />

          {/* Step 1 */}
          <li className="relative z-10 flex flex-col items-center">
            <div className="w-9 h-9 rounded-full bg-secondary text-on-secondary flex items-center justify-center font-code text-xs shadow-sm ring-4 ring-background">
              <span className="material-symbols-outlined text-base">check</span>
            </div>
            <span className="mt-2 font-code text-[11px] text-primary tracking-wider font-semibold uppercase">
              1. Address
            </span>
          </li>

          {/* Step 2 */}
          <li className="relative z-10 flex flex-col items-center">
            <div className="w-9 h-9 rounded-full bg-secondary text-on-secondary flex items-center justify-center font-code text-xs shadow-sm ring-4 ring-background">
              <span className="material-symbols-outlined text-base">check</span>
            </div>
            <span className="mt-2 font-code text-[11px] text-primary tracking-wider font-semibold uppercase">
              2. Shipping
            </span>
          </li>

          {/* Step 3 */}
          <li className="relative z-10 flex flex-col items-center">
            <div className="w-9 h-9 rounded-full bg-primary-container text-white flex items-center justify-center font-code text-xs shadow-md ring-4 ring-surface-container-high animate-pulse">
              <span>3</span>
            </div>
            <span className="mt-2 font-code text-[11px] text-secondary font-bold tracking-wider uppercase">
              3. Payment
            </span>
          </li>
        </ol>
      </nav>

      {/* 12-Column Split View */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* LEFT COLUMN: Consumer Checkout Flow (7 cols) */}
        <section className="lg:col-span-7 space-y-6">
          {/* Customer & Shipping Details */}
          <article className="bg-surface-container-lowest rounded-2xl p-5 sm:p-6 shadow-sm border border-outline-variant/40">
            <header className="flex items-center justify-between pb-4 border-b border-outline-variant/30">
              <div className="flex items-center gap-3">
                <span className="w-8 h-8 rounded-full bg-surface-container text-secondary flex items-center justify-center">
                  <span className="material-symbols-outlined text-lg">person</span>
                </span>
                <h2 className="font-headline font-bold text-base text-primary">
                  Customer & Shipping Details
                </h2>
              </div>
              <span className="font-code text-xs text-secondary font-medium">Verified Account</span>
            </header>

            <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs text-on-surface-variant">
              <div>
                <p className="font-code text-[10px] text-outline uppercase tracking-wider mb-1">
                  Customer
                </p>
                <p className="font-semibold text-on-surface text-sm">{shippingAddress.name}</p>
                <p>{user?.email || 'rahul.sharma@payflowtest.dev'}</p>
                <p>{shippingAddress.phone}</p>
              </div>
              <div>
                <p className="font-code text-[10px] text-outline uppercase tracking-wider mb-1">
                  Delivery Address
                </p>
                <p className="font-medium text-on-surface">{shippingAddress.street}</p>
                <p>
                  {shippingAddress.city}, {shippingAddress.state} — {shippingAddress.postalCode}
                </p>
                <p className="text-secondary font-medium mt-1">
                  Standard Priority (2-3 Business Days)
                </p>
              </div>
            </div>
          </article>

          {/* Order Summary */}
          <article className="bg-surface-container-lowest rounded-2xl p-5 sm:p-6 shadow-sm border border-outline-variant/40">
            <header className="flex items-center justify-between pb-4 border-b border-outline-variant/30">
              <div className="flex items-center gap-3">
                <span className="w-8 h-8 rounded-full bg-surface-container text-secondary flex items-center justify-center">
                  <span className="material-symbols-outlined text-lg">shopping_bag</span>
                </span>
                <h2 className="font-headline font-bold text-base text-primary">
                  Order Summary ({items.length} {items.length === 1 ? 'Item' : 'Items'})
                </h2>
              </div>
              <span className="font-headline font-bold text-base text-primary">
                {formattedTotal}
              </span>
            </header>

            <div className="mt-4 divide-y divide-outline-variant/20 max-h-60 overflow-y-auto">
              {items.map((item) => {
                const itemPriceFormatted = (item.price / 100).toLocaleString('en-IN', {
                  style: 'currency',
                  currency: 'INR',
                  maximumFractionDigits: 0,
                });

                return (
                  <div key={item.productId} className="py-3 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-14 h-14 rounded-lg bg-surface-container overflow-hidden flex-shrink-0">
                        <img
                          src={item.imageUrl}
                          alt={item.name}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div>
                        <h3 className="font-headline font-semibold text-xs text-primary">
                          {item.name}
                        </h3>
                        <p className="font-code text-[11px] text-outline">
                          Qty: {item.quantity} • {item.color || 'Standard'}
                        </p>
                      </div>
                    </div>
                    <span className="font-code font-semibold text-xs text-primary">
                      {itemPriceFormatted}
                    </span>
                  </div>
                );
              })}
            </div>

            <div className="mt-4 pt-3 border-t border-outline-variant/30 space-y-2 text-xs">
              <div className="flex justify-between text-on-surface-variant">
                <span>Subtotal</span>
                <span className="font-code">{formattedTotal}</span>
              </div>
              <div className="flex justify-between text-on-surface-variant">
                <span>Standard Insured Shipping</span>
                <span className="text-emerald-700 font-semibold font-code">FREE</span>
              </div>
              <div className="flex justify-between text-on-surface font-semibold pt-2 text-sm">
                <span>Total Payable</span>
                <span className="font-headline font-bold text-secondary text-base">
                  {formattedTotal}
                </span>
              </div>
            </div>
          </article>

          {/* Payment Method Selector */}
          <article className="bg-surface-container-lowest rounded-2xl p-5 sm:p-6 shadow-sm border border-outline-variant/40">
            <header className="flex items-center gap-3 mb-4">
              <span className="w-8 h-8 rounded-full bg-surface-container text-secondary flex items-center justify-center">
                <span className="material-symbols-outlined text-lg">credit_card</span>
              </span>
              <h2 className="font-headline font-bold text-base text-primary">
                Select Payment Method
              </h2>
            </header>

            <fieldset className="space-y-3">
              <legend className="sr-only">Payment methods</legend>

              {/* Option 1: PayFlow Instant */}
              <label
                className={`relative flex items-center justify-between p-4 rounded-xl border-2 cursor-pointer transition-all ${
                  paymentMethod === 'payflow_wallet'
                    ? 'border-secondary bg-surface-container-low/60'
                    : 'border-outline-variant/50 hover:border-secondary/60 bg-surface-container-lowest'
                }`}
              >
                <div className="flex items-center gap-3">
                  <input
                    type="radio"
                    name="payment_method"
                    value="payflow_wallet"
                    checked={paymentMethod === 'payflow_wallet'}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                    className="w-4 h-4 text-secondary focus:ring-secondary"
                  />
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-xs sm:text-sm text-primary">
                        PayFlow Instant Wallet
                      </span>
                      <span className="bg-secondary text-on-secondary px-2 py-0.5 rounded-full font-code text-[10px] font-bold">
                        Fast Track
                      </span>
                    </div>
                    <p className="text-xs text-outline mt-0.5">
                      Direct 1-click test checkout with sandbox balance
                    </p>
                  </div>
                </div>
                <span className="material-symbols-outlined text-secondary text-xl">bolt</span>
              </label>

              {/* Option 2: UPI */}
              <label
                className={`relative flex items-center justify-between p-4 rounded-xl border cursor-pointer transition-all ${
                  paymentMethod === 'upi'
                    ? 'border-secondary bg-surface-container-low/60'
                    : 'border-outline-variant/50 hover:border-secondary/60 bg-surface-container-lowest'
                }`}
              >
                <div className="flex items-center gap-3">
                  <input
                    type="radio"
                    name="payment_method"
                    value="upi"
                    checked={paymentMethod === 'upi'}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                    className="w-4 h-4 text-secondary focus:ring-secondary"
                  />
                  <div>
                    <span className="font-semibold text-xs sm:text-sm text-primary">
                      UPI (Google Pay, PhonePe, Paytm)
                    </span>
                    <p className="text-xs text-outline mt-0.5">Instant approval via your primary VPA</p>
                  </div>
                </div>
                <span className="material-symbols-outlined text-outline text-xl">qr_code_2</span>
              </label>

              {/* Option 3: Credit / Debit Cards */}
              <label
                className={`relative flex items-center justify-between p-4 rounded-xl border cursor-pointer transition-all ${
                  paymentMethod === 'card'
                    ? 'border-secondary bg-surface-container-low/60'
                    : 'border-outline-variant/50 hover:border-secondary/60 bg-surface-container-lowest'
                }`}
              >
                <div className="flex items-center gap-3">
                  <input
                    type="radio"
                    name="payment_method"
                    value="card"
                    checked={paymentMethod === 'card'}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                    className="w-4 h-4 text-secondary focus:ring-secondary"
                  />
                  <div>
                    <span className="font-semibold text-xs sm:text-sm text-primary">
                      Credit / Debit Cards
                    </span>
                    <p className="text-xs text-outline mt-0.5">
                      Visa, Mastercard, RuPay, Amex supported
                    </p>
                  </div>
                </div>
                <span className="material-symbols-outlined text-outline text-xl">credit_card</span>
              </label>

              {/* Option 4: Net Banking */}
              <label
                className={`relative flex items-center justify-between p-4 rounded-xl border cursor-pointer transition-all ${
                  paymentMethod === 'netbanking'
                    ? 'border-secondary bg-surface-container-low/60'
                    : 'border-outline-variant/50 hover:border-secondary/60 bg-surface-container-lowest'
                }`}
              >
                <div className="flex items-center gap-3">
                  <input
                    type="radio"
                    name="payment_method"
                    value="netbanking"
                    checked={paymentMethod === 'netbanking'}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                    className="w-4 h-4 text-secondary focus:ring-secondary"
                  />
                  <div>
                    <span className="font-semibold text-xs sm:text-sm text-primary">
                      Net Banking
                    </span>
                    <p className="text-xs text-outline mt-0.5">
                      HDFC, ICICI, SBI, Axis & 40+ banks
                    </p>
                  </div>
                </div>
                <span className="material-symbols-outlined text-outline text-xl">
                  account_balance
                </span>
              </label>
            </fieldset>

            {/* Main PayFlow CTA Button */}
            <div className="mt-6 pt-4 border-t border-outline-variant/30">
              <button
                type="button"
                onClick={handlePayNow}
                disabled={isSubmitting || items.length === 0}
                className="w-full py-4 px-6 rounded-xl bg-secondary text-on-secondary font-headline font-bold text-base flex items-center justify-center gap-2 hover:bg-secondary-container active:scale-[0.99] transition-all shadow-md disabled:opacity-50"
              >
                <span className="material-symbols-outlined fill-icon">bolt</span>
                <span>Pay {formattedTotal} with PayFlow</span>
              </button>
              <p className="mt-2 text-center font-code text-[11px] text-outline">
                Simulated with Redis Idempotency Key & Kafka event-driven ledger
              </p>
            </div>
          </article>
        </section>

        {/* RIGHT COLUMN: PayFlow Developer / Test Mode Panel (5 cols) */}
        <aside className="lg:col-span-5 sticky top-24">
          <DevConsole
            selectedOutcome={simulatorOutcome}
            onSelectOutcome={(outcome) => setSimulatorOutcome(outcome)}
            lastRequestPayload={lastRequestPayload}
            lastResponseData={lastResponseData}
            latencyMs={latencyMs}
            apiStatusCode={apiStatusCode}
            webhookStatus={webhookStatus}
          />
        </aside>
      </div>

      {/* Payment Processing/Success/Failed Modal */}
      <PaymentModal
        isOpen={modalOpen}
        state={modalState}
        orderId={currentOrderId}
        paymentId={currentPaymentId}
        transactionHash={transactionHash}
        amountPaise={totalAmountPaise}
        paymentMethod={
          paymentMethod === 'payflow_wallet'
            ? 'PayFlow Instant Wallet'
            : paymentMethod === 'upi'
            ? 'UPI Direct'
            : paymentMethod === 'card'
            ? 'Credit / Debit Card'
            : 'Net Banking'
        }
        errorMessage={paymentErrorMessage}
        errorCode={paymentErrorCode}
        onRetry={handlePayNow}
        onViewOrder={() => {
          setModalOpen(false);
          if (currentOrderId) {
            navigate(`/orders/${currentOrderId}`);
          } else {
            navigate('/orders');
          }
        }}
        onClose={() => setModalOpen(false)}
      />
    </div>
  );
};
