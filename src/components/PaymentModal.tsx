import React, { useState } from 'react';
import { CreditCard, ShieldCheck, Smartphone, Landmark, X, CheckCircle2, Loader2 } from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';
import type { PaymentRecord } from '../types.ts';

declare global {
  interface Window {
    Razorpay?: any;
  }
}

interface PaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  applicationNumber: string;
  studentName: string;
  courseName: string;
  courseFee: number;
  admissionFee: number;
  paidAmount: number;
  defaultPaymentType?: 'admission_fee' | 'course_fee' | 'installment' | 'outstanding_fee';
  onSuccess: (payment: PaymentRecord) => void;
}

export function PaymentModal({
  isOpen,
  onClose,
  applicationNumber,
  studentName,
  courseName,
  courseFee,
  admissionFee,
  paidAmount,
  defaultPaymentType = 'admission_fee',
  onSuccess,
}: PaymentModalProps) {
  const { data, getAuthHeaders } = useApp();
  const outstanding = Math.max(0, courseFee - paidAmount);
  const [paymentType, setPaymentType] = useState<'admission_fee' | 'course_fee' | 'installment' | 'outstanding_fee'>(
    paidAmount > 0 ? 'outstanding_fee' : defaultPaymentType
  );
  const [customAmount, setCustomAmount] = useState<string>(String(Math.min(2000, outstanding || 1000)));
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sandboxOrder, setSandboxOrder] = useState<{
    orderId: string;
    amount: number;
    receiptNumber: string;
  } | null>(null);
  const [sandboxMethod, setSandboxMethod] = useState<'UPI' | 'Card' | 'NetBanking'>('UPI');
  const [upiId, setUpiId] = useState('student@okaxis');

  if (!isOpen) return null;

  const payableAmount =
    paymentType === 'admission_fee'
      ? Math.min(admissionFee, outstanding)
      : paymentType === 'course_fee' || paymentType === 'outstanding_fee'
      ? outstanding
      : Math.min(Math.max(500, Number(customAmount) || 500), outstanding);

  const handleProceed = async () => {
    setLoading(true);
    setError(null);
    try {
      const headers = await getAuthHeaders();
      const res = await fetch('/api/payments/create-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...headers },
        body: JSON.stringify({
          applicationNumber,
          paymentType,
          customAmount: paymentType === 'installment' ? Number(customAmount) : undefined,
        }),
      });
      const orderData = await res.json();
      if (!res.ok) {
        throw new Error(orderData.error || 'Could not initiate payment');
      }

      if (orderData.gatewayMode === 'razorpay' && window.Razorpay && orderData.keyId) {
        const options = {
          key: orderData.keyId,
          amount: orderData.amountPaise,
          currency: orderData.currency,
          name: data?.settings.instituteName || 'Vedanta Academy Badarpur',
          description: `${courseName} (${applicationNumber})`,
          image: data?.settings.logoUrl || '/assets/aistudio/VA_logo_972bf6c9.JPG',
          order_id: orderData.orderId,
          prefill: orderData.prefill,
          theme: { color: '#1746A2' },
          handler: async (response: any) => {
            try {
              const verifyRes = await fetch('/api/payments/verify', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  razorpay_order_id: response.razorpay_order_id,
                  razorpay_payment_id: response.razorpay_payment_id,
                  razorpay_signature: response.razorpay_signature,
                  paymentMethod: 'Razorpay',
                }),
              });
              const verified = await verifyRes.json();
              if (!verifyRes.ok) throw new Error(verified.error || 'Verification failed');
              onSuccess(verified.payment);
            } catch (err: any) {
              setError(err.message);
            }
          },
          modal: {
            ondismiss: () => setLoading(false),
          },
        };
        const rzp = new window.Razorpay(options);
        rzp.open();
        setLoading(false);
        return;
      }

      // Sandbox Test Mode Checkout
      setSandboxOrder({
        orderId: orderData.orderId,
        amount: orderData.amount,
        receiptNumber: orderData.receiptNumber,
      });
    } catch (err: any) {
      setError(err.message || 'Payment initiation failed');
    } finally {
      setLoading(false);
    }
  };

  const handleSandboxConfirm = async () => {
    if (!sandboxOrder) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/payments/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          razorpay_order_id: sandboxOrder.orderId,
          paymentMethod: sandboxMethod,
          sandboxConfirm: true,
        }),
      });
      const verified = await res.json();
      if (!res.ok) throw new Error(verified.error || 'Verification failed');
      setSandboxOrder(null);
      onSuccess(verified.payment);
    } catch (err: any) {
      setError(err.message || 'Verification failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-100 bg-gradient-to-r from-[#1746A2] to-[#7038B5] px-6 py-4 text-white">
          <div>
            <p className="text-xs font-medium text-blue-100">
              {data?.paymentGateway.razorpayConfigured ? 'Razorpay Secure Checkout' : 'Razorpay Test Mode Gateway'}
            </p>
            <h3 className="text-lg font-semibold">Online Fee Payment</h3>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-white/80 hover:bg-white/15 hover:text-white transition-colors"
            aria-label="Close payment modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          <div className="rounded-xl border border-slate-200 bg-[#F5F8FF] p-4 space-y-1.5 text-sm">
            <div className="flex justify-between">
              <span className="text-slate-500">Student</span>
              <span className="font-semibold text-slate-900">{studentName}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Application No.</span>
              <span className="font-mono text-xs font-semibold text-[#1746A2]">{applicationNumber}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Course</span>
              <span className="font-medium text-slate-800 text-right max-w-[260px] truncate">{courseName}</span>
            </div>
            <div className="flex justify-between border-t border-slate-200 pt-2 mt-2">
              <span className="text-slate-600">Outstanding Balance</span>
              <span className="font-mono font-bold text-slate-900 tabular-nums">₹{outstanding.toLocaleString('en-IN')}</span>
            </div>
          </div>

          {!sandboxOrder ? (
            <>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
                  Select Payment Option
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {paidAmount === 0 && (
                    <button
                      type="button"
                      onClick={() => setPaymentType('admission_fee')}
                      className={`rounded-xl border p-3 text-left transition-colors ${
                        paymentType === 'admission_fee'
                          ? 'border-[#1746A2] bg-blue-50/70 text-[#1746A2]'
                          : 'border-slate-200 hover:border-slate-300 text-slate-700'
                      }`}
                    >
                      <div className="text-xs font-semibold">Admission Fee</div>
                      <div className="font-mono text-sm font-bold tabular-nums mt-0.5">
                        ₹{Math.min(admissionFee, outstanding).toLocaleString('en-IN')}
                      </div>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setPaymentType(paidAmount > 0 ? 'outstanding_fee' : 'course_fee')}
                    className={`rounded-xl border p-3 text-left transition-colors ${
                      paymentType === 'course_fee' || paymentType === 'outstanding_fee'
                        ? 'border-[#1746A2] bg-blue-50/70 text-[#1746A2]'
                        : 'border-slate-200 hover:border-slate-300 text-slate-700'
                    }`}
                  >
                    <div className="text-xs font-semibold">{paidAmount > 0 ? 'Full Balance' : 'Full Course Fee'}</div>
                    <div className="font-mono text-sm font-bold tabular-nums mt-0.5">
                      ₹{outstanding.toLocaleString('en-IN')}
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaymentType('installment')}
                    className={`rounded-xl border p-3 text-left transition-colors ${
                      paymentType === 'installment'
                        ? 'border-[#1746A2] bg-blue-50/70 text-[#1746A2]'
                        : 'border-slate-200 hover:border-slate-300 text-slate-700'
                    }`}
                  >
                    <div className="text-xs font-semibold">Installment</div>
                    <div className="text-xs text-slate-500 mt-0.5">Min ₹500</div>
                  </button>
                </div>
              </div>

              {paymentType === 'installment' && (
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Installment Amount (INR)
                  </label>
                  <input
                    type="number"
                    min={500}
                    max={outstanding}
                    value={customAmount}
                    onChange={(e) => setCustomAmount(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 font-mono text-sm focus:border-[#1746A2] focus:outline-none"
                  />
                </div>
              )}

              {error && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-700">
                  {error}
                </div>
              )}

              <div className="flex items-center justify-between pt-2">
                <div className="flex items-center gap-2 text-xs text-slate-500">
                  <ShieldCheck className="h-4 w-4 text-emerald-600" />
                  <span>Server-side signature verified</span>
                </div>
                <button
                  type="button"
                  disabled={loading || payableAmount <= 0}
                  onClick={handleProceed}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#FF8A26] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#e87918] disabled:opacity-50 transition-colors cursor-pointer"
                >
                  {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                  <span>Pay ₹{payableAmount.toLocaleString('en-IN')}</span>
                </button>
              </div>
            </>
          ) : (
            <div className="space-y-4">
              <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-800">
                Test Mode Active: Admin has not configured live Razorpay credentials yet. Complete this simulated payment to generate a verified test transaction and receipt.
              </div>

              <div>
                <div className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
                  Choose Payment Method
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: 'UPI' as const, label: 'UPI / QR', icon: Smartphone },
                    { id: 'Card' as const, label: 'Debit/Credit', icon: CreditCard },
                    { id: 'NetBanking' as const, label: 'NetBanking', icon: Landmark },
                  ].map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setSandboxMethod(m.id)}
                      className={`flex flex-col items-center gap-1 rounded-xl border p-3 text-xs font-medium transition-colors ${
                        sandboxMethod === m.id
                          ? 'border-[#1746A2] bg-blue-50 text-[#1746A2]'
                          : 'border-slate-200 text-slate-600 hover:border-slate-300'
                      }`}
                    >
                      <m.icon className="h-4 w-4" />
                      <span>{m.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              {sandboxMethod === 'UPI' && (
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Test UPI ID</label>
                  <input
                    type="text"
                    value={upiId}
                    onChange={(e) => setUpiId(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-[#1746A2] focus:outline-none"
                  />
                </div>
              )}

              {error && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-700">
                  {error}
                </div>
              )}

              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  onClick={() => setSandboxOrder(null)}
                  className="text-sm font-medium text-slate-600 hover:text-slate-900"
                >
                  Back
                </button>
                <button
                  type="button"
                  disabled={loading}
                  onClick={handleSandboxConfirm}
                  className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50 transition-colors cursor-pointer"
                >
                  {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
                  <span>Confirm Test Payment (₹{sandboxOrder.amount.toLocaleString('en-IN')})</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
