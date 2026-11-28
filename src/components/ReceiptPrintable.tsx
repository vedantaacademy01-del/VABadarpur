import React from 'react';
import { Printer } from 'lucide-react';
import type { AdmissionRecord, Course, PaymentRecord, StudentRecord, WebsiteSettings } from '../types.ts';

interface ReceiptPrintableProps {
  settings: WebsiteSettings;
  admission: AdmissionRecord;
  student: StudentRecord;
  course: Course;
  payment?: PaymentRecord | null;
}

export function ReceiptPrintable({
  settings,
  admission,
  student,
  course,
  payment,
}: ReceiptPrintableProps) {
  const balance = Math.max(0, admission.courseFeeSnapshot - admission.paidAmount);

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div className="flex items-center gap-4">
          <img
            src={settings.logoUrl}
            alt="Vedanta Academy Logo"
            className="h-14 w-14 rounded-full object-cover border border-slate-200"
          />
          <div>
            <h3 className="text-xl font-bold text-[#1746A2]">{settings.instituteName}</h3>
            <p className="text-xs text-slate-600">Authorised Study Partner of RGCSM Skills, Kota, Rajasthan</p>
            <p className="text-xs text-slate-500">{settings.address}</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <img
            src={settings.rgcsmLogoUrl}
            alt="RGCSM Logo"
            className="h-12 w-12 object-contain"
          />
          <button
            type="button"
            onClick={() => window.print()}
            className="no-print inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
          >
            <Printer className="h-4 w-4" />
            <span>Print / Save PDF</span>
          </button>
        </div>
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-2">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            {payment ? 'Fee Payment Receipt & Acknowledgement' : 'Online Admission Acknowledgement'}
          </span>
          <div className="font-mono text-base font-bold text-slate-900 mt-0.5">
            {payment ? payment.receiptNumber : admission.applicationNumber}
          </div>
        </div>
        <div className="text-right text-xs text-slate-600 space-y-0.5">
          <div>
            Application No: <span className="font-mono font-semibold text-slate-900">{admission.applicationNumber}</span>
          </div>
          <div>
            Enrollment No: <span className="font-mono font-semibold text-slate-900">{student.enrollmentNumber}</span>
          </div>
          <div>
            Status: <span className="font-semibold text-[#1746A2]">{admission.admissionStatus}</span>
          </div>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-6 border-t border-slate-100 pt-5 text-sm">
        <div className="space-y-2">
          <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500">Student Particulars</h4>
          <div className="grid grid-cols-2 gap-y-1.5 text-xs">
            <span className="text-slate-500">Full Name</span>
            <span className="font-semibold text-slate-900">{student.fullName}</span>
            <span className="text-slate-500">Father&apos;s Name</span>
            <span className="text-slate-800">{student.fatherName}</span>
            <span className="text-slate-500">Date of Birth</span>
            <span className="font-mono text-slate-800">{student.dob}</span>
            <span className="text-slate-500">Mobile</span>
            <span className="font-mono text-slate-800">{student.mobile}</span>
            <span className="text-slate-500">Email</span>
            <span className="text-slate-800 truncate">{student.email}</span>
            <span className="text-slate-500">Address</span>
            <span className="text-slate-800">{student.villageTown}, {student.district}, {student.state} - {student.pinCode}</span>
          </div>
        </div>

        <div className="space-y-2">
          <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500">Course & Fee Summary</h4>
          <div className="grid grid-cols-2 gap-y-1.5 text-xs">
            <span className="text-slate-500">Course Enrolled</span>
            <span className="font-semibold text-slate-900">{course.name}</span>
            <span className="text-slate-500">Session / Duration</span>
            <span className="text-slate-800">{admission.sessionName} · {course.duration}</span>
            <span className="text-slate-500">Total Course Fee</span>
            <span className="font-mono font-semibold text-slate-900 tabular-nums">₹{admission.courseFeeSnapshot.toLocaleString('en-IN')}</span>
            <span className="text-slate-500">Total Paid</span>
            <span className="font-mono font-semibold text-emerald-700 tabular-nums">₹{admission.paidAmount.toLocaleString('en-IN')}</span>
            <span className="text-slate-500">Balance Due</span>
            <span className="font-mono font-semibold text-amber-700 tabular-nums">₹{balance.toLocaleString('en-IN')}</span>
          </div>
        </div>
      </div>

      {payment && (
        <div className="mt-5 rounded-xl border border-slate-200 bg-[#F5F8FF] p-4 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="text-slate-500">Transaction ID: </span>
              <span className="font-mono font-semibold text-slate-900">
                {payment.razorpayPaymentId || payment.razorpayOrderId}
              </span>
              {payment.isTestMode && (
                <span className="ml-2 text-amber-700 font-medium">(Test Mode Transaction)</span>
              )}
            </div>
            <div>
              <span className="text-slate-500">Paid This Transaction: </span>
              <span className="font-mono font-bold text-emerald-700 tabular-nums">
                ₹{payment.amount.toLocaleString('en-IN')}
              </span>
              <span className="text-slate-500"> via {payment.paymentMethod || 'Online'}</span>
            </div>
          </div>
        </div>
      )}

      <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-4 text-[11px] text-slate-500">
        <span>Helpline: {settings.phone1} / {settings.phone2} · {settings.email}</span>
        <span>Computer-generated receipt · Verified by {settings.instituteName}</span>
      </div>
    </div>
  );
}
