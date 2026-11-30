import React, { useState } from 'react';

export interface DevConsoleProps {
  selectedOutcome: 'SUCCESS' | 'FAILED' | 'TIMEOUT' | 'PROCESSING' | 'CREATED' | 'CANCELLED';
  onSelectOutcome: (outcome: any) => void;
  lastRequestPayload?: any;
  lastResponseData?: any;
  latencyMs?: number;
  apiStatusCode?: string;
  webhookStatus?: string;
}

export const DevConsole: React.FC<DevConsoleProps> = ({
  selectedOutcome,
  onSelectOutcome,
  lastRequestPayload,
  lastResponseData,
  latencyMs = 142,
  apiStatusCode = '200 OK',
  webhookStatus = 'Active',
}) => {
  const [activeTab, setActiveTab] = useState<'request' | 'response'>('request');

  const defaultRequestPayload = {
    amount: 249900,
    currency: 'INR',
    customerId: 'cust_rahul_921',
    orderId: 'ORD-10291',
    paymentMethod: 'payflow_wallet',
    simulatorOutcome: selectedOutcome,
  };

  const defaultResponsePayload = {
    paymentId: 'pay_' + Math.random().toString(36).substring(2, 8),
    orderId: 'ORD-10291',
    amount: 249900,
    currency: 'INR',
    status: selectedOutcome === 'FAILED' ? 'FAILED' : 'CAPTURED',
    transactionHash: '0x8f7a819b76c82001',
    webhookStatus: 'DELIVERED_200',
  };

  const displayRequest = lastRequestPayload || defaultRequestPayload;
  const displayResponse = lastResponseData || defaultResponsePayload;

  return (
    <div className="bg-[#0B0F19] text-[#E2E8F0] rounded-xl border border-[#1E293B] shadow-2xl overflow-hidden font-body">
      {/* Devtools Header */}
      <div className="p-4 border-b border-[#1E293B] bg-[#101726] flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="text-lg">🛠️</span>
          <span className="font-headline font-semibold text-white text-sm sm:text-base">
            PayFlow Developer Test Console
          </span>
        </div>
        <div className="flex items-center gap-2">
          <span className="bg-[#312E81] text-[#818CF8] text-[10px] font-code font-bold uppercase tracking-wider px-2 py-0.5 rounded">
            TEST MODE • v1.0.4
          </span>
          <span className="bg-[#064E3B] text-[#34D399] text-[10px] font-code font-semibold px-2 py-0.5 rounded">
            Sandbox (:3000)
          </span>
        </div>
      </div>

      {/* Simulation Actions Bar */}
      <div className="p-4 bg-[#0F172A] border-b border-[#1E293B]">
        <div className="flex items-center justify-between mb-2">
          <p className="text-[11px] font-semibold text-[#94A3B8] uppercase tracking-wider font-code">
            Simulate Payment Outcomes
          </p>
          <span className="text-[11px] text-secondary font-code font-medium">
            Active: <strong className="text-white">{selectedOutcome}</strong>
          </span>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => onSelectOutcome('CREATED')}
            className={`px-2.5 py-1.5 rounded text-xs font-code flex items-center gap-1 transition-all ${
              selectedOutcome === 'CREATED'
                ? 'bg-[#312E81] text-white ring-2 ring-[#818CF8]'
                : 'bg-[#1E293B] hover:bg-[#334155] text-[#E2E8F0]'
            }`}
          >
            <span>⚡</span> Create Payment
          </button>
          <button
            type="button"
            onClick={() => onSelectOutcome('PROCESSING')}
            className={`px-2.5 py-1.5 rounded text-xs font-code flex items-center gap-1 transition-all ${
              selectedOutcome === 'PROCESSING'
                ? 'bg-[#312E81] text-white ring-2 ring-[#818CF8]'
                : 'bg-[#1E293B] hover:bg-[#334155] text-[#E2E8F0]'
            }`}
          >
            <span>⏳</span> Processing
          </button>
          <button
            type="button"
            onClick={() => onSelectOutcome('SUCCESS')}
            className={`px-2.5 py-1.5 rounded text-xs font-code font-semibold flex items-center gap-1 transition-all ${
              selectedOutcome === 'SUCCESS'
                ? 'bg-[#047857] text-white ring-2 ring-[#34D399]'
                : 'bg-[#064E3B] hover:bg-[#047857] text-[#34D399]'
            }`}
          >
            <span>✅</span> Success
          </button>
          <button
            type="button"
            onClick={() => onSelectOutcome('FAILED')}
            className={`px-2.5 py-1.5 rounded text-xs font-code font-semibold flex items-center gap-1 transition-all ${
              selectedOutcome === 'FAILED'
                ? 'bg-[#991B1B] text-white ring-2 ring-[#F87171]'
                : 'bg-[#7F1D1D] hover:bg-[#991B1B] text-[#F87171]'
            }`}
          >
            <span>❌</span> Failed
          </button>
          <button
            type="button"
            onClick={() => onSelectOutcome('TIMEOUT')}
            className={`px-2.5 py-1.5 rounded text-xs font-code flex items-center gap-1 transition-all ${
              selectedOutcome === 'TIMEOUT'
                ? 'bg-[#78350F] text-white ring-2 ring-[#FBBF24]'
                : 'bg-[#451A03] hover:bg-[#78350F] text-[#FBBF24]'
            }`}
          >
            <span>⚠️</span> Timeout
          </button>
        </div>
      </div>

      {/* Tabs (Request vs Response) */}
      <div className="flex border-b border-[#1E293B] bg-[#090D16]">
        <button
          type="button"
          onClick={() => setActiveTab('request')}
          className={`flex-1 py-2.5 px-4 text-center font-code text-xs transition-colors ${
            activeTab === 'request'
              ? 'border-b-2 border-[#818CF8] text-white font-medium bg-[#0B0F19]'
              : 'text-[#94A3B8] hover:text-white'
          }`}
        >
          Request Payload
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('response')}
          className={`flex-1 py-2.5 px-4 text-center font-code text-xs transition-colors ${
            activeTab === 'response'
              ? 'border-b-2 border-[#818CF8] text-white font-medium bg-[#0B0F19]'
              : 'text-[#94A3B8] hover:text-white'
          }`}
        >
          Response Preview
        </button>
      </div>

      {/* Code Inspector Body */}
      <div className="p-4 font-code text-xs overflow-x-auto min-h-[240px] bg-[#080B12]">
        {activeTab === 'request' ? (
          <div className="space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-[#1E293B]">
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded bg-[#312E81] text-[#818CF8] font-bold text-[10px]">
                  POST
                </span>
                <span className="text-[#E2E8F0] font-semibold">/api/payments</span>
              </div>
              <span className="text-[#64748B] text-[11px]">HTTP/1.1</span>
            </div>
            <div>
              <p className="text-[#64748B] text-[10px] uppercase font-bold tracking-wider mb-1">
                Headers
              </p>
              <pre className="text-[#94A3B8] bg-[#0B0F19] p-2.5 rounded border border-[#1E293B] leading-relaxed text-[11px]">
                {JSON.stringify(
                  {
                    Authorization: 'Bearer pf_test_98a72...',
                    'Content-Type': 'application/json',
                    'Idempotency-Key': 'idemp_ord_10291_1730533200',
                  },
                  null,
                  2
                )}
              </pre>
            </div>
            <div>
              <p className="text-[#64748B] text-[10px] uppercase font-bold tracking-wider mb-1">
                JSON Body
              </p>
              <pre className="text-[#A5B4FC] bg-[#0B0F19] p-2.5 rounded border border-[#1E293B] leading-relaxed text-[11px]">
                {JSON.stringify(displayRequest, null, 2)}
              </pre>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-[#1E293B]">
              <div className="flex items-center gap-2">
                <span
                  className={`px-2 py-0.5 rounded font-bold text-[10px] ${
                    apiStatusCode.startsWith('2')
                      ? 'bg-[#064E3B] text-[#34D399]'
                      : 'bg-[#7F1D1D] text-[#F87171]'
                  }`}
                >
                  {apiStatusCode}
                </span>
                <span className="text-[#94A3B8] text-[11px]">application/json</span>
              </div>
              <span className="text-[#64748B] text-[11px]">{latencyMs}ms</span>
            </div>
            <div>
              <p className="text-[#64748B] text-[10px] uppercase font-bold tracking-wider mb-1">
                Response Body
              </p>
              <pre
                className={`p-3 rounded border border-[#1E293B] leading-relaxed whitespace-pre font-code text-[11px] bg-[#0B0F19] ${
                  apiStatusCode.startsWith('2') ? 'text-[#34D399]' : 'text-[#F87171]'
                }`}
              >
                {JSON.stringify(displayResponse, null, 2)}
              </pre>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Telemetry Bar */}
      <footer className="p-3 bg-[#090D16] border-t border-[#1E293B] flex flex-wrap items-center justify-between gap-3 text-[11px] font-code text-[#94A3B8]">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-[#34D399] animate-ping" />
          <span>
            API Status: <strong className="text-white font-medium">{apiStatusCode}</strong>
          </span>
        </div>
        <div>
          Gateway Latency: <strong className="text-white font-medium">{latencyMs}ms</strong>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="material-symbols-outlined text-sm text-[#34D399]">sync_alt</span>
          <span>
            Webhook: <strong className="text-[#34D399] font-medium">{webhookStatus}</strong>
          </span>
        </div>
      </footer>
    </div>
  );
};
