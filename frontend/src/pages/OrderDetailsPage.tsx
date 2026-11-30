import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';

export const OrderDetailsPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [order, setOrder] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) {
      navigate('/login');
      return;
    }
    if (!id) return;

    setLoading(true);
    api.orders
      .getById(id)
      .then((res) => {
        setOrder(res.order);
      })
      .catch((err) => {
        console.error('Failed to load order details:', err);
      })
      .finally(() => {
        setLoading(false);
      });
  }, [id, user, navigate]);

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center font-body">
        <div className="w-10 h-10 border-4 border-secondary border-t-transparent rounded-full animate-spin mx-auto mb-4" />
        <p className="text-sm text-outline">Loading order telemetry & ledger trace...</p>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="max-w-md mx-auto px-4 py-20 text-center font-body">
        <h2 className="text-lg font-bold font-headline mb-2">Order Not Found</h2>
        <Link to="/orders" className="text-secondary font-semibold text-xs hover:underline">
          Return to orders
        </Link>
      </div>
    );
  }

  const formattedTotal = (order.total_amount / 100).toLocaleString('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  });

  const isConfirmed = order.status === 'CONFIRMED';
  const isFailed = order.status === 'PAYMENT_FAILED';

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 font-body space-y-6">
      {/* Back button */}
      <Link
        to="/orders"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-outline hover:text-primary transition-colors"
      >
        <span className="material-symbols-outlined text-[18px]">arrow_back</span>
        <span>Back to Orders</span>
      </Link>

      {/* Header */}
      <div className="bg-surface-container-lowest rounded-2xl p-6 border border-outline-variant/40 shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="font-code text-xs text-outline">ORDER RECEIPT</span>
          <h1 className="text-2xl font-bold font-headline text-primary mt-0.5">
            ORD-{order.id.slice(0, 8).toUpperCase()}
          </h1>
          <p className="text-xs text-outline mt-1">
            Placed on {new Date(order.created_at).toLocaleString('en-IN')}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <span
            className={`px-4 py-1.5 rounded-full text-xs font-code font-bold flex items-center gap-1.5 ${
              isConfirmed
                ? 'bg-emerald-100 text-emerald-800'
                : isFailed
                ? 'bg-error-container text-error'
                : 'bg-secondary-fixed text-on-secondary-fixed-variant'
            }`}
          >
            <span
              className={`w-2 h-2 rounded-full ${
                isConfirmed ? 'bg-emerald-600' : isFailed ? 'bg-error' : 'bg-secondary'
              }`}
            />
            {order.status}
          </span>
          <span className="text-xl font-headline font-bold text-secondary">{formattedTotal}</span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-start">
        {/* Left 2 Cols: Order Items & Delivery */}
        <div className="md:col-span-2 space-y-6">
          {/* Order Items */}
          <article className="bg-surface-container-lowest rounded-2xl p-6 border border-outline-variant/40 shadow-sm">
            <h2 className="text-base font-bold font-headline text-primary mb-4">Ordered Items</h2>
            <div className="divide-y divide-outline-variant/30">
              {order.order_items.map((item: any) => {
                const itemFormattedPrice = (item.unit_price / 100).toLocaleString('en-IN', {
                  style: 'currency',
                  currency: 'INR',
                  maximumFractionDigits: 0,
                });

                return (
                  <div key={item.id} className="py-3 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <div className="w-14 h-14 rounded-xl bg-surface-container overflow-hidden flex-shrink-0">
                        <img
                          src={item.product?.image_url}
                          alt={item.product?.name}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div>
                        <h3 className="font-headline font-semibold text-xs text-primary">
                          {item.product?.name}
                        </h3>
                        <p className="font-code text-[11px] text-outline">
                          Qty: {item.quantity} • {itemFormattedPrice} each
                        </p>
                      </div>
                    </div>
                    <span className="font-code font-bold text-xs text-primary">
                      {((item.unit_price * item.quantity) / 100).toLocaleString('en-IN', {
                        style: 'currency',
                        currency: 'INR',
                        maximumFractionDigits: 0,
                      })}
                    </span>
                  </div>
                );
              })}
            </div>
          </article>

          {/* Shipping Address */}
          {order.shipping_address && (
            <article className="bg-surface-container-lowest rounded-2xl p-6 border border-outline-variant/40 shadow-sm text-xs">
              <h2 className="text-base font-bold font-headline text-primary mb-2">
                Shipping Address
              </h2>
              <div className="text-on-surface-variant space-y-0.5">
                <p className="font-semibold text-on-surface text-sm">
                  {order.shipping_address.name}
                </p>
                <p>{order.shipping_address.street}</p>
                <p>
                  {order.shipping_address.city}, {order.shipping_address.state} —{' '}
                  {order.shipping_address.postalCode}
                </p>
                <p className="text-outline">{order.shipping_address.phone}</p>
              </div>
            </article>
          )}
        </div>

        {/* Right 1 Col: Payment & Ledger Telemetry */}
        <div className="space-y-6">
          {/* Payment Details */}
          <article className="bg-surface-container-lowest rounded-2xl p-5 border border-outline-variant/40 shadow-sm text-xs space-y-3">
            <h2 className="text-sm font-bold font-headline text-primary border-b border-outline-variant/30 pb-2">
              Payment Orchestration Trace
            </h2>

            {order.payments?.length === 0 ? (
              <p className="text-outline text-xs">No payment attempt recorded yet.</p>
            ) : (
              order.payments.map((p: any) => (
                <div key={p.id} className="space-y-2">
                  <div className="flex justify-between">
                    <span className="text-outline">Provider:</span>
                    <span className="font-code font-semibold">{p.provider}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-outline">Status:</span>
                    <span
                      className={`font-code font-semibold ${
                        p.status === 'CAPTURED' ? 'text-emerald-700' : 'text-error'
                      }`}
                    >
                      {p.status}
                    </span>
                  </div>
                  {p.transaction_hash && (
                    <div className="flex justify-between">
                      <span className="text-outline">Txn Hash:</span>
                      <span className="font-code text-on-surface">{p.transaction_hash}</span>
                    </div>
                  )}

                  {/* Payment Attempts */}
                  {p.payment_attempts?.length > 0 && (
                    <div className="mt-3 pt-2 border-t border-outline-variant/20">
                      <span className="font-code text-[10px] text-outline uppercase font-semibold">
                        Payment Attempts ({p.payment_attempts.length})
                      </span>
                      <div className="mt-1 space-y-1">
                        {p.payment_attempts.map((att: any) => (
                          <div
                            key={att.id}
                            className="p-2 rounded bg-surface text-[11px] font-code flex justify-between items-center"
                          >
                            <span>Attempt #{att.attempt_number}</span>
                            <span
                              className={`px-1.5 py-0.5 rounded text-[10px] ${
                                att.status === 'SUCCESS'
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : 'bg-error-container text-error'
                              }`}
                            >
                              {att.status}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Ledger Entries */}
                  {p.ledger_entries?.length > 0 && (
                    <div className="mt-3 pt-2 border-t border-outline-variant/20">
                      <span className="font-code text-[10px] text-outline uppercase font-semibold">
                        Ledger Audit Records
                      </span>
                      <div className="mt-1 space-y-1">
                        {p.ledger_entries.map((l: any) => (
                          <div
                            key={l.id}
                            className="p-2 rounded bg-surface-container-low text-[11px] font-code space-y-0.5"
                          >
                            <div className="flex justify-between text-emerald-700 font-semibold">
                              <span>{l.entry_type}</span>
                              <span>
                                {(l.amount / 100).toLocaleString('en-IN', {
                                  style: 'currency',
                                  currency: 'INR',
                                  maximumFractionDigits: 0,
                                })}
                              </span>
                            </div>
                            <p className="text-[10px] text-outline truncate">{l.reference}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ))
            )}
          </article>
        </div>
      </div>
    </div>
  );
};
