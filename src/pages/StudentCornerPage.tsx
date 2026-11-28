import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BookOpen,
  CreditCard,
  FileText,
  GraduationCap,
  LogIn,
  LogOut,
  Printer,
  Search,
} from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';
import { PaymentModal } from '../components/PaymentModal.tsx';
import { ReceiptPrintable } from '../components/ReceiptPrintable.tsx';
import type { AdmissionRecord, PaymentRecord, StudentRecord } from '../types.ts';

interface PortalPayload {
  students: StudentRecord[];
  admissions: AdmissionRecord[];
  payments: PaymentRecord[];
}

export function StudentCornerPage() {
  const { data, appUser, authReady, signInWithGoogle, logout, getAuthHeaders } = useApp();
  const [portal, setPortal] = useState<PortalPayload | null>(null);
  const [loading, setLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [payTarget, setPayTarget] = useState<AdmissionRecord | null>(null);
  const [receiptTarget, setReceiptTarget] = useState<{
    admission: AdmissionRecord;
    payment: PaymentRecord | null;
  } | null>(null);

  const loadPortal = useCallback(async () => {
    setLoading(true);
    try {
      const headers = await getAuthHeaders();
      if (!headers.Authorization) {
        setPortal(null);
        return;
      }
      const res = await fetch('/api/student/portal', { headers });
      if (res.ok) {
        const json = await res.json();
        setPortal(json);
      }
    } finally {
      setLoading(false);
    }
  }, [getAuthHeaders]);

  useEffect(() => {
    if (authReady && appUser) {
      loadPortal();
    } else if (authReady && !appUser) {
      setPortal(null);
    }
  }, [authReady, appUser, loadPortal]);

  const handleGoogleSignIn = async () => {
    setAuthError(null);
    try {
      await signInWithGoogle();
    } catch (err: any) {
      setAuthError(err.message || 'Sign-in cancelled or blocked.');
    }
  };

  const notices = (data?.notices || []).slice(0, 4);

  return (
    <div className="bg-[#F5F8FF] pb-20">
      <section className="no-print bg-[#0F172A] text-white py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="text-xs font-semibold uppercase tracking-widest text-[#12BFEA]">
              Student Portal
            </div>
            <h1 className="font-display text-3xl font-bold tracking-tight">Student Corner</h1>
            <p className="text-sm text-slate-300">
              Access your profile, enrolled courses, payment history, outstanding fees, receipts, and notices.
            </p>
          </div>
          {appUser ? (
            <div className="flex items-center gap-3">
              <div className="text-right text-xs">
                <div className="font-semibold text-white">{appUser.displayName || appUser.email}</div>
                <div className="text-slate-400">{appUser.email}</div>
              </div>
              <button
                type="button"
                onClick={logout}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 px-3.5 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-800 cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Sign Out</span>
              </button>
            </div>
          ) : null}
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 mt-8 space-y-8">
        {!appUser ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="rounded-2xl border border-slate-200 bg-white p-8 space-y-5">
              <div className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-[#1746A2]">
                <GraduationCap className="h-6 w-6" />
              </div>
              <h2 className="font-display text-2xl font-bold text-slate-900">
                Sign In to Your Student Account
              </h2>
              <p className="text-sm text-slate-600 leading-relaxed">
                Sign in with the Google email address used during your online admission to view your profile, enrolled courses, outstanding fee balance, and downloadable receipts.
              </p>
              {authError && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs text-red-700">
                  {authError}
                </div>
              )}
              <button
                type="button"
                onClick={handleGoogleSignIn}
                className="inline-flex items-center gap-2 rounded-xl bg-[#1746A2] px-5 py-3 text-sm font-semibold text-white hover:bg-[#123884] transition-colors cursor-pointer"
              >
                <LogIn className="h-4 w-4" />
                <span>Continue with Google</span>
              </button>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-8 space-y-5">
              <div className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-orange-50 text-[#FF8A26]">
                <Search className="h-6 w-6" />
              </div>
              <h2 className="font-display text-2xl font-bold text-slate-900">
                Track Application by Application Number
              </h2>
              <p className="text-sm text-slate-600 leading-relaxed">
                Applied without signing in? Use your unique Application Number and Date of Birth or Mobile Number to track your admission status, pay fees, or print your acknowledgement.
              </p>
              <div className="flex flex-wrap gap-3">
                <Link
                  to="/admission?tab=track"
                  className="inline-flex items-center gap-2 rounded-xl bg-[#FF8A26] px-5 py-3 text-sm font-semibold text-white hover:bg-[#e87918] transition-colors"
                >
                  <span>Track Application Status</span>
                </Link>
                <Link
                  to="/admission"
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <span>New Admission</span>
                </Link>
              </div>
            </div>
          </div>
        ) : loading ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center text-sm text-slate-500">
            Loading your student records...
          </div>
        ) : (
          <>
            {portal && portal.admissions.length === 0 ? (
              <div className="rounded-2xl border border-slate-200 bg-white p-8 space-y-4">
                <h2 className="font-display text-xl font-bold text-slate-900">
                  No Linked Admission Found for {appUser.email}
                </h2>
                <p className="text-sm text-slate-600">
                  If you already submitted an admission form with a different email, you can track it via your Application Number, or start a new online admission now.
                </p>
                <div className="flex flex-wrap gap-3">
                  <Link
                    to="/admission"
                    className="rounded-xl bg-[#FF8A26] px-5 py-2.5 text-sm font-semibold text-white"
                  >
                    Apply Online
                  </Link>
                  <Link
                    to="/admission?tab=track"
                    className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-700"
                  >
                    Track by Application Number
                  </Link>
                </div>
              </div>
            ) : (
              portal && (
                <div className="space-y-8">
                  {/* Profile + Admissions */}
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                    <div className="lg:col-span-4 rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
                      <h2 className="font-display text-lg font-bold text-slate-900">Student Profile</h2>
                      {portal.students[0] && (
                        <div className="space-y-2 text-xs">
                          <div><span className="text-slate-500">Name:</span> <span className="font-semibold text-slate-900">{portal.students[0].fullName}</span></div>
                          <div><span className="text-slate-500">Enrollment No:</span> <span className="font-mono font-semibold text-[#1746A2]">{portal.students[0].enrollmentNumber}</span></div>
                          <div><span className="text-slate-500">Father&apos;s Name:</span> {portal.students[0].fatherName}</div>
                          <div><span className="text-slate-500">DOB:</span> <span className="font-mono">{portal.students[0].dob}</span></div>
                          <div><span className="text-slate-500">Mobile:</span> <span className="font-mono">{portal.students[0].mobile}</span></div>
                          <div><span className="text-slate-500">Email:</span> {portal.students[0].email}</div>
                          <div><span className="text-slate-500">Address:</span> {portal.students[0].completeAddress}</div>
                        </div>
                      )}
                    </div>

                    <div className="lg:col-span-8 space-y-4">
                      <h2 className="font-display text-lg font-bold text-slate-900">
                        Enrolled Courses &amp; Fee Status
                      </h2>
                      {portal.admissions.map((adm) => {
                        const balance = Math.max(0, adm.courseFeeSnapshot - adm.paidAmount);
                        return (
                          <div
                            key={adm.id}
                            className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4"
                          >
                            <div className="flex flex-wrap items-start justify-between gap-4">
                              <div>
                                <div className="text-xs font-mono text-slate-500">
                                  {adm.applicationNumber} · {adm.sessionName}
                                </div>
                                <h3 className="font-display text-lg font-bold text-slate-900 mt-0.5">
                                  {adm.course?.name}
                                </h3>
                                <div className="text-xs text-slate-600 mt-1">
                                  Admission Status: <span className="font-semibold text-[#1746A2]">{adm.admissionStatus}</span>
                                  {' · '}
                                  Payment: <span className="font-semibold text-emerald-700">{adm.paymentStatus}</span>
                                </div>
                              </div>
                              <div className="flex flex-wrap gap-2">
                                {balance > 0 && (
                                  <button
                                    type="button"
                                    onClick={() => setPayTarget(adm)}
                                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#FF8A26] px-4 py-2 text-xs font-semibold text-white hover:bg-[#e87918] cursor-pointer"
                                  >
                                    <CreditCard className="h-3.5 w-3.5" />
                                    <span>Pay ₹{balance.toLocaleString('en-IN')}</span>
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => setReceiptTarget({ admission: adm, payment: null })}
                                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                                >
                                  <Printer className="h-3.5 w-3.5" />
                                  <span>Acknowledgement</span>
                                </button>
                              </div>
                            </div>

                            <div className="grid grid-cols-3 gap-4 border-t border-slate-100 pt-4 text-xs">
                              <div>
                                <div className="text-slate-500">Total Fee</div>
                                <div className="font-mono text-sm font-bold text-slate-900 tabular-nums">
                                  ₹{adm.courseFeeSnapshot.toLocaleString('en-IN')}
                                </div>
                              </div>
                              <div>
                                <div className="text-slate-500">Paid Amount</div>
                                <div className="font-mono text-sm font-bold text-emerald-700 tabular-nums">
                                  ₹{adm.paidAmount.toLocaleString('en-IN')}
                                </div>
                              </div>
                              <div>
                                <div className="text-slate-500">Outstanding</div>
                                <div className="font-mono text-sm font-bold text-amber-700 tabular-nums">
                                  ₹{balance.toLocaleString('en-IN')}
                                </div>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Payment History Table */}
                  <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
                    <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
                      <h2 className="font-display text-lg font-bold text-slate-900">
                        Fee Payment History
                      </h2>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
                          <tr>
                            <th className="px-5 py-3 font-semibold">Receipt No.</th>
                            <th className="px-5 py-3 font-semibold">Course</th>
                            <th className="px-5 py-3 font-semibold">Method</th>
                            <th className="px-5 py-3 font-semibold text-right">Amount</th>
                            <th className="px-5 py-3 font-semibold">Status</th>
                            <th className="px-5 py-3 font-semibold text-right">Receipt</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {portal.payments.map((p) => {
                            const adm = portal.admissions.find((a) => a.id === p.admissionId);
                            return (
                              <tr key={p.id} className="hover:bg-slate-50/70">
                                <td className="px-5 py-3 font-mono font-semibold text-slate-900">{p.receiptNumber}</td>
                                <td className="px-5 py-3 text-slate-700">{p.courseCode}</td>
                                <td className="px-5 py-3 text-slate-600">{p.paymentMethod || 'Online'}</td>
                                <td className="px-5 py-3 font-mono font-bold text-right tabular-nums">
                                  ₹{p.amount.toLocaleString('en-IN')}
                                </td>
                                <td className="px-5 py-3 font-semibold text-emerald-700">{p.status}</td>
                                <td className="px-5 py-3 text-right">
                                  {adm && p.status === 'captured' && (
                                    <button
                                      type="button"
                                      onClick={() => setReceiptTarget({ admission: adm, payment: p })}
                                      className="inline-flex items-center gap-1 text-[#1746A2] font-semibold hover:underline cursor-pointer"
                                    >
                                      <FileText className="h-3.5 w-3.5" />
                                      <span>Receipt</span>
                                    </button>
                                  )}
                                </td>
                              </tr>
                            );
                          })}
                          {portal.payments.length === 0 && (
                            <tr>
                              <td colSpan={6} className="px-5 py-6 text-center text-slate-500">
                                No fee transactions recorded yet.
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )
            )}
          </>
        )}

        {/* Selected Printable Receipt Modal/Section */}
        {receiptTarget && data?.settings && receiptTarget.admission.student && receiptTarget.admission.course && (
          <div className="space-y-3">
            <div className="no-print flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-slate-900">Receipt Preview</h3>
              <button
                type="button"
                onClick={() => setReceiptTarget(null)}
                className="text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
              >
                Close Preview
              </button>
            </div>
            <ReceiptPrintable
              settings={data.settings}
              admission={receiptTarget.admission}
              student={receiptTarget.admission.student}
              course={receiptTarget.admission.course}
              payment={receiptTarget.payment}
            />
          </div>
        )}

        {/* Latest Notices */}
        <div className="no-print rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <BookOpen className="h-5 w-5 text-[#1746A2]" />
              <h2 className="font-display text-lg font-bold text-slate-900">Recent Institute Notices</h2>
            </div>
            <Link to="/notices" className="text-xs font-semibold text-[#1746A2] hover:underline">
              All Notices →
            </Link>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {notices.map((n) => (
              <div key={n.id} className="rounded-xl border border-slate-200 bg-[#F5F8FF] p-4 space-y-1">
                <div className="text-xs text-slate-500 font-mono">
                  {n.category} · {n.publishDate}
                </div>
                <div className="text-sm font-bold text-slate-900">{n.title}</div>
                <p className="text-xs text-slate-600 line-clamp-2">{n.summary}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {payTarget && payTarget.student && payTarget.course && (
        <PaymentModal
          isOpen={Boolean(payTarget)}
          onClose={() => setPayTarget(null)}
          applicationNumber={payTarget.applicationNumber}
          studentName={payTarget.student.fullName}
          courseName={payTarget.course.name}
          courseFee={payTarget.courseFeeSnapshot}
          admissionFee={payTarget.admissionFeeSnapshot}
          paidAmount={payTarget.paidAmount}
          defaultPaymentType="outstanding_fee"
          onSuccess={() => {
            setPayTarget(null);
            loadPortal();
          }}
        />
      )}
    </div>
  );
}
