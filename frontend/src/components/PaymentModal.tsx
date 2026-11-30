import React from 'react';

export interface PaymentModalProps {
  isOpen: boolean;
  state: 'processing' | 'success' | 'failed';
  orderId?: string;
  paymentId?: string;
  transactionHash?: string;
  amountPaise: number;
  paymentMethod?: string;
  errorMessage?: string;
  errorCode?: string;
  onRetry?: () => void;
  onViewOrder?: () => void;
  onClose?: () => void;
}

export const PaymentModal: React.FC<PaymentModalProps> = ({
  isOpen,
  state,
  orderId,
  paymentId,
  transactionHash,
  amountPaise,
  paymentMethod = 'PayFlow Instant Wallet',
  errorMessage,
  errorCode,
  onRetry,
  onViewOrder,
  onClose,
}) => {
  if (!isOpen) return null;

  const formattedAmount = (amountPaise / 100).toLocaleString('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
      <div className="w-full max-w-md bg-surface-container-lowest rounded-2xl border border-outline-variant/60 shadow-2xl overflow-hidden flex flex-col font-body animate-scale-up">
        {/* Header */}
        <div className="p-4 bg-surface-container-low border-b border-outline-variant/40 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-secondary flex items-center justify-center shadow-sm">
              <span className="material-symbols-outlined text-on-secondary text-[20px] fill-icon">
                bolt
              </span>
            </div>
            <div className="flex flex-col">
              <div className="flex items-center gap-1.5">
                <span className="text-sm font-bold text-on-surface tracking-tight font-headline">
                  PayFlow
                </span>
                <span className="text-[10px] uppercase font-bold tracking-wider px-1.5 py-0.5 bg-secondary-fixed text-on-secondary-fixed-variant rounded font-code">
                  TEST
                </span>
              </div>
              <span className="text-[11px] text-on-surface-variant leading-none">
                Secure Payment Orchestrator
              </span>
            </div>
          </div>
          <div className="flex flex-col items-end gap-1">
            <div className="flex items-center gap-1 text-[11px] text-tertiary-fixed-dim bg-tertiary-container px-2 py-0.5 rounded-full font-code font-medium">
              <span className="material-symbols-outlined text-[13px] text-on-tertiary-container fill-icon">
                lock
              </span>
              <span className="text-on-tertiary-container">256-bit Encrypted</span>
            </div>
          </div>
        </div>

        {/* Order Banner */}
        <div className="p-3.5 bg-surface border-b border-outline-variant/40 flex items-center justify-between">
          <div className="flex flex-col">
            <div className="flex items-center gap-2 font-code text-xs">
              <span className="font-semibold text-secondary truncate max-w-[150px]">
                {orderId ? `ORD-${orderId.slice(0, 8).toUpperCase()}` : 'ORD-PENDING'}
              </span>
              {paymentId && (
                <>
                  <span className="text-outline">•</span>
                  <span className="text-on-surface-variant truncate max-w-[120px]">
                    {paymentId.slice(0, 12)}
                  </span>
                </>
              )}
            </div>
            <span className="text-xs text-on-surface-variant mt-0.5">{paymentMethod}</span>
          </div>
          <div className="text-right">
            <span className="text-[10px] uppercase font-code text-outline">Total Amount</span>
            <p className="text-base font-bold text-primary font-headline">{formattedAmount}</p>
          </div>
        </div>

        {/* Content based on state */}
        <div className="p-6 flex flex-col items-center text-center">
          {state === 'processing' && (
            <div className="w-full flex flex-col items-center">
              {/* Radar pulse */}
              <div className="relative flex items-center justify-center my-6">
                <div className="w-20 h-20 rounded-full bg-secondary-fixed opacity-70 animate-ping absolute" />
                <div className="w-16 h-16 rounded-full bg-secondary flex items-center justify-center relative z-10 shadow-lg">
                  <span className="material-symbols-outlined text-on-secondary text-3xl animate-spin">
                    sync
                  </span>
                </div>
              </div>

              <h3 className="text-lg font-bold text-on-surface font-headline">
                Initializing secure payment gateway...
              </h3>
              <p className="text-xs text-on-surface-variant mt-2 max-w-xs leading-relaxed">
                Connecting with simulated issuing bank via PayFlow API... Please do not refresh or
                close this window.
              </p>

              <div className="mt-6 flex items-center gap-2 px-3 py-1.5 bg-surface-container rounded-full border border-outline-variant font-code text-xs text-secondary">
                <span className="w-2 h-2 rounded-full bg-secondary animate-pulse" />
                <span>Handshake: 142ms • Encryption verified</span>
              </div>
            </div>
          )}

          {state === 'success' && (
            <div className="w-full flex flex-col items-center">
              <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center my-2 shadow-sm">
                <span className="material-symbols-outlined text-4xl fill-icon">check_circle</span>
              </div>

              <h2 className="text-xl font-bold text-on-surface tracking-tight mt-1 font-headline">
                Payment Successful
              </h2>
              <p className="text-xs text-emerald-700 font-medium mt-0.5">
                Transaction processed securely by PayFlow Orchestrator
              </p>

              {/* Verified details grid */}
              <div className="w-full mt-5 bg-surface rounded-xl p-4 border border-outline-variant/50 divide-y divide-outline-variant/30 text-left text-xs font-body">
                <div className="flex justify-between items-center py-2">
                  <span className="text-on-surface-variant">Transaction Hash</span>
                  <span className="font-code font-semibold text-on-surface">
                    {transactionHash || '0x8f7a819b76c82001'}
                  </span>
                </div>
                <div className="flex justify-between items-center py-2">
                  <span className="text-on-surface-variant">Order Reference</span>
                  <span className="font-code text-on-surface">
                    {orderId ? orderId.slice(0, 16) : 'ORD-10291'}
                  </span>
                </div>
                <div className="flex justify-between items-center py-2">
                  <span className="text-on-surface-variant">Amount Paid</span>
                  <span className="font-bold text-primary text-sm font-headline">
                    {formattedAmount}
                  </span>
                </div>
                <div className="flex justify-between items-center py-2">
                  <span className="text-on-surface-variant">Ledger Status</span>
                  <span className="text-emerald-700 font-semibold flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                    CONFIRMED_CAPTURED
                  </span>
                </div>
              </div>

              <div className="w-full mt-6 flex flex-col gap-2">
                <button
                  type="button"
                  onClick={onViewOrder}
                  className="w-full py-3 px-4 rounded-xl bg-primary text-on-primary font-semibold text-sm hover:bg-primary/90 transition-all active:scale-[0.99] shadow-md"
                >
                  View Order Confirmation
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="w-full py-2.5 px-4 rounded-xl border border-outline-variant/60 text-xs font-medium text-on-surface-variant hover:bg-surface-container transition-colors"
                >
                  Continue Browsing
                </button>
              </div>
            </div>
          )}

          {state === 'failed' && (
            <div className="w-full flex flex-col items-center">
              <div className="w-16 h-16 rounded-full bg-error-container text-error flex items-center justify-center my-2 shadow-sm">
                <span className="material-symbols-outlined text-4xl fill-icon">cancel</span>
              </div>

              <h2 className="text-xl font-bold text-error tracking-tight mt-1 font-headline">
                Payment Failed
              </h2>
              <p className="text-xs text-on-surface-variant mt-1 max-w-xs">
                {errorMessage || 'Transaction declined by issuing bank sandbox simulator.'}
              </p>

              {errorCode && (
                <div className="mt-3 px-3 py-1 bg-error-container/60 text-error rounded-full font-code text-xs font-semibold">
                  CODE: {errorCode}
                </div>
              )}

              <div className="w-full mt-5 bg-surface-container-low rounded-xl p-3 border border-outline-variant/40 text-left text-xs">
                <p className="text-on-surface font-medium">Automatic Inventory Protection:</p>
                <p className="text-outline text-[11px] mt-0.5">
                  Reserved stock has been automatically released back to inventory. No funds were
                  debited.
                </p>
              </div>

              <div className="w-full mt-6 flex flex-col gap-2">
                <button
                  type="button"
                  onClick={onRetry}
                  className="w-full py-3 px-4 rounded-xl bg-secondary text-on-secondary font-semibold text-sm hover:bg-secondary-container transition-all active:scale-[0.99] shadow-md flex items-center justify-center gap-2"
                >
                  <span className="material-symbols-outlined text-base">refresh</span>
                  <span>Try Again with PayFlow</span>
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="w-full py-2.5 px-4 rounded-xl border border-outline-variant/60 text-xs font-medium text-on-surface-variant hover:bg-surface-container transition-colors"
                >
                  Return to Checkout
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
