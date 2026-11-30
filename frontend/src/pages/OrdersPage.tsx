import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';

export const OrdersPage: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) {
      navigate('/login');
      return;
    }

    setLoading(true);
    api.orders
      .list()
      .then((res) => {
        setOrders(res.orders);
      })
      .catch((err) => {
        console.error('Failed to load orders:', err);
      })
      .finally(() => {
        setLoading(false);
      });
  }, [user, navigate]);

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center font-body">
        <div className="w-10 h-10 border-4 border-secondary border-t-transparent rounded-full animate-spin mx-auto mb-4" />
        <p className="text-sm text-outline">Loading your order history...</p>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 font-body space-y-6">
      <div className="flex items-center justify-between pb-3 border-b border-outline-variant/30">
        <div>
          <h1 className="text-2xl font-bold font-headline text-primary">Your Orders</h1>
          <p className="text-xs text-outline mt-0.5">Track your past purchases and payment status</p>
        </div>
        <span className="font-code text-xs px-3 py-1 rounded-full bg-surface-container text-on-surface-variant font-medium">
          {orders.length} {orders.length === 1 ? 'Order' : 'Orders'}
        </span>
      </div>

      {orders.length === 0 ? (
        <div className="text-center py-20 bg-surface-container-lowest rounded-2xl border border-outline-variant/30 p-6">
          <div className="w-16 h-16 rounded-full bg-surface-container flex items-center justify-center mx-auto mb-4 text-outline">
            <span className="material-symbols-outlined text-3xl">receipt_long</span>
          </div>
          <h2 className="text-lg font-bold font-headline mb-1">No Orders Found</h2>
          <p className="text-xs text-outline mb-6">You haven't placed any orders yet.</p>
          <Link
            to="/"
            className="px-6 py-2.5 bg-primary text-on-primary rounded-xl text-xs font-semibold hover:bg-primary/90 transition-all shadow-md inline-flex items-center gap-2"
          >
            <span>Explore Collection</span>
            <span className="material-symbols-outlined text-sm">arrow_forward</span>
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => {
            const formattedTotal = (order.totalAmount / 100).toLocaleString('en-IN', {
              style: 'currency',
              currency: 'INR',
              maximumFractionDigits: 0,
            });

            const dateStr = new Date(order.createdAt).toLocaleDateString('en-IN', {
              year: 'numeric',
              month: 'short',
              day: 'numeric',
              hour: '2-digit',
              minute: '2-digit',
            });

            const isConfirmed = order.status === 'CONFIRMED';
            const isFailed = order.status === 'PAYMENT_FAILED';

            return (
              <article
                key={order.id}
                className="bg-surface-container-lowest rounded-2xl p-5 border border-outline-variant/40 shadow-sm hover:shadow-md transition-shadow"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-outline-variant/30 text-xs">
                  <div>
                    <span className="font-code text-[11px] text-outline">ORDER NUMBER</span>
                    <p className="font-code font-bold text-sm text-primary">
                      ORD-{order.id.slice(0, 8).toUpperCase()}
                    </p>
                  </div>
                  <div>
                    <span className="font-code text-[11px] text-outline">DATE PLACED</span>
                    <p className="font-medium text-on-surface">{dateStr}</p>
                  </div>
                  <div>
                    <span className="font-code text-[11px] text-outline">TOTAL AMOUNT</span>
                    <p className="font-headline font-bold text-sm text-secondary">
                      {formattedTotal}
                    </p>
                  </div>
                  <div>
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-code font-semibold flex items-center gap-1 ${
                        isConfirmed
                          ? 'bg-emerald-100 text-emerald-800'
                          : isFailed
                          ? 'bg-error-container text-error'
                          : 'bg-secondary-fixed text-on-secondary-fixed-variant'
                      }`}
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          isConfirmed ? 'bg-emerald-600' : isFailed ? 'bg-error' : 'bg-secondary'
                        }`}
                      />
                      {order.status}
                    </span>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-3 overflow-x-auto">
                    {order.items.slice(0, 3).map((item: any) => (
                      <div
                        key={item.id}
                        className="w-14 h-14 rounded-xl bg-surface-container overflow-hidden flex-shrink-0 border border-outline-variant/30"
                      >
                        <img
                          src={item.imageUrl}
                          alt={item.name}
                          className="w-full h-full object-cover"
                        />
                      </div>
                    ))}
                    {order.items.length > 3 && (
                      <div className="w-14 h-14 rounded-xl bg-surface-container-high flex items-center justify-center font-code text-xs text-outline font-semibold">
                        +{order.items.length - 3}
                      </div>
                    )}
                  </div>

                  <Link
                    to={`/orders/${order.id}`}
                    className="px-4 py-2 bg-surface-container-low hover:bg-surface-container text-primary rounded-xl text-xs font-semibold transition-colors flex items-center gap-1.5 border border-outline-variant/50"
                  >
                    <span>View Order Details</span>
                    <span className="material-symbols-outlined text-sm">arrow_forward</span>
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
