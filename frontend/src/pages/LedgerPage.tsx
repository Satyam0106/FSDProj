import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';

export const LedgerPage: React.FC = () => {
  const { user } = useAuth();
  const [entries, setEntries] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchLedger = () => {
    setRefreshing(true);
    api.ledger
      .list()
      .then((res) => {
        setEntries(res.entries || []);
      })
      .catch((err) => {
        console.error('Failed to load ledger records:', err);
      })
      .finally(() => {
        setLoading(false);
        setRefreshing(false);
      });
  };

  useEffect(() => {
    fetchLedger();
  }, [user]);

  const totalVolumePaise = entries
    .filter((e) => e.entry_type === 'PAYMENT_CAPTURED')
    .reduce((sum, e) => sum + e.amount, 0);

  const formattedVolume = (totalVolumePaise / 100).toLocaleString('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  });

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-12 py-8 font-body space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-outline-variant/30">
        <div>
          <div className="flex items-center gap-2">
            <span className="w-8 h-8 rounded-lg bg-secondary/10 text-secondary flex items-center justify-center">
              <span className="material-symbols-outlined text-[20px]">account_balance</span>
            </span>
            <h1 className="text-2xl font-bold font-headline text-primary tracking-tight">
              PayFlow Financial Ledger
            </h1>
          </div>
          <p className="text-xs text-outline mt-1">
            Immutable financial double-entry records and transaction trace log
          </p>
        </div>

        <button
          onClick={fetchLedger}
          disabled={refreshing}
          className="px-4 py-2 bg-surface-container-low hover:bg-surface-container text-primary rounded-xl text-xs font-semibold flex items-center gap-2 border border-outline-variant/50 transition-all active:scale-95"
        >
          <span className={`material-symbols-outlined text-sm ${refreshing ? 'animate-spin' : ''}`}>
            sync
          </span>
          <span>{refreshing ? 'Syncing...' : 'Refresh Records'}</span>
        </button>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-surface-container-lowest p-5 rounded-2xl border border-outline-variant/40 shadow-sm">
          <span className="font-code text-[11px] text-outline uppercase font-semibold">
            Total Settled Volume
          </span>
          <p className="text-2xl font-bold text-secondary font-headline mt-1">{formattedVolume}</p>
          <span className="text-[11px] text-emerald-700 font-medium">100% captured via PayFlow</span>
        </div>

        <div className="bg-surface-container-lowest p-5 rounded-2xl border border-outline-variant/40 shadow-sm">
          <span className="font-code text-[11px] text-outline uppercase font-semibold">
            Ledger Entries Count
          </span>
          <p className="text-2xl font-bold text-primary font-headline mt-1">{entries.length}</p>
          <span className="text-[11px] text-outline">Immutable audit records</span>
        </div>

        <div className="bg-surface-container-lowest p-5 rounded-2xl border border-outline-variant/40 shadow-sm">
          <span className="font-code text-[11px] text-outline uppercase font-semibold">
            Accounting Currency
          </span>
          <p className="text-2xl font-bold text-primary font-headline mt-1">INR (paise)</p>
          <span className="text-[11px] text-outline">64-bit integer monetary storage</span>
        </div>
      </div>

      {/* Ledger Table */}
      <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/40 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-outline-variant/30 flex items-center justify-between">
          <h2 className="text-sm font-bold font-headline text-primary">All Ledger Entries</h2>
          <span className="font-code text-xs px-2.5 py-0.5 rounded-full bg-surface-container text-on-surface-variant font-medium">
            Live Stream
          </span>
        </div>

        {loading ? (
          <div className="py-20 text-center">
            <div className="w-10 h-10 border-4 border-secondary border-t-transparent rounded-full animate-spin mx-auto mb-3" />
            <p className="text-xs text-outline font-code">Loading ledger stream...</p>
          </div>
        ) : entries.length === 0 ? (
          <div className="py-20 text-center text-xs text-outline">
            <p>No ledger entries recorded yet. Place an order and pay to generate entries!</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs font-body divide-y divide-outline-variant/30">
              <thead className="bg-surface-container-low/50 text-[11px] font-code text-outline uppercase">
                <tr>
                  <th className="py-3 px-4">Entry ID</th>
                  <th className="py-3 px-4">Timestamp</th>
                  <th className="py-3 px-4">Entry Type</th>
                  <th className="py-3 px-4">Amount</th>
                  <th className="py-3 px-4">Reference</th>
                  <th className="py-3 px-4">Order / Payment</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/20 font-code text-xs">
                {entries.map((entry) => {
                  const formattedAmount = (entry.amount / 100).toLocaleString('en-IN', {
                    style: 'currency',
                    currency: 'INR',
                    maximumFractionDigits: 0,
                  });

                  const isCapture = entry.entry_type === 'PAYMENT_CAPTURED';

                  return (
                    <tr key={entry.id} className="hover:bg-surface-container-low/30 transition-colors">
                      <td className="py-3.5 px-4 font-semibold text-primary">
                        {entry.id.slice(0, 8)}...
                      </td>
                      <td className="py-3.5 px-4 text-on-surface-variant">
                        {new Date(entry.created_at).toLocaleString('en-IN')}
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            isCapture
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-error-container text-error'
                          }`}
                        >
                          {entry.entry_type}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 font-bold text-sm text-primary font-headline">
                        {formattedAmount}
                      </td>
                      <td className="py-3.5 px-4 text-on-surface-variant text-[11px]">
                        {entry.reference}
                      </td>
                      <td className="py-3.5 px-4">
                        {entry.payment?.order_id ? (
                          <Link
                            to={`/orders/${entry.payment.order_id}`}
                            className="text-secondary hover:underline font-semibold"
                          >
                            ORD-{entry.payment.order_id.slice(0, 8).toUpperCase()}
                          </Link>
                        ) : (
                          <span className="text-outline">{entry.payment_id.slice(0, 8)}</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
