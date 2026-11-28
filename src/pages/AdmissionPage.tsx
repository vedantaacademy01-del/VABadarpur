import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  CheckCircle2,
  CreditCard,
  FileUp,
  Loader2,
  Search,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';
import { PaymentModal } from '../components/PaymentModal.tsx';
import { ReceiptPrintable } from '../components/ReceiptPrintable.tsx';
import type {
  AdmissionRecord,
  Course,
  PaymentRecord,
  StudentDocumentRecord,
  StudentRecord,
} from '../types.ts';

interface UploadedDoc {
  docType: string;
  fileName: string;
  mimeType: string;
  fileSize: number;
  fileUrl: string;
}

export function AdmissionPage() {
  const { data, appUser, getAuthHeaders } = useApp();
  const [searchParams] = useSearchParams();
  const preselectedCourseId = searchParams.get('course');
  const initialTab = searchParams.get('tab') === 'track' ? 'track' : 'apply';

  const [activeTab, setActiveTab] = useState<'apply' | 'track'>(initialTab);
  const [step, setStep] = useState<'form' | 'review' | 'confirmed'>('form');

  // Form fields
  const [form, setForm] = useState({
    fullName: '',
    fatherName: '',
    motherName: '',
    dob: '',
    gender: 'Male',
    mobile: '',
    whatsapp: '',
    email: '',
    villageTown: '',
    postOffice: '',
    policeStation: 'Badarpur',
    district: 'Sribhumi (Karimganj)',
    state: 'Assam',
    pinCode: '788806',
    completeAddress: '',
    highestQualification: '12th Pass',
    schoolCollege: '',
    passingYear: '2025',
    courseId: preselectedCourseId || '',
    sessionName: '2026–27 (Morning/Day Batch)',
    website: '', // honeypot
  });

  const [documents, setDocuments] = useState<Record<string, UploadedDoc | null>>({
    photograph: null,
    signature: null,
    educational_certificate: null,
    other: null,
  });
  const [uploadingDoc, setUploadingDoc] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Confirmed application state
  const [confirmedData, setConfirmedData] = useState<{
    admission: AdmissionRecord;
    student: StudentRecord;
    course: Course;
  } | null>(null);
  const [latestPayment, setLatestPayment] = useState<PaymentRecord | null>(null);
  const [showPayModal, setShowPayModal] = useState(false);

  // Track Application tab state
  const [trackAppNo, setTrackAppNo] = useState('');
  const [trackVerifier, setTrackVerifier] = useState('');
  const [trackingLoading, setTrackingLoading] = useState(false);
  const [trackError, setTrackError] = useState<string | null>(null);
  const [trackedResult, setTrackedResult] = useState<{
    admission: AdmissionRecord;
    student: StudentRecord;
    course: Course;
    payments: PaymentRecord[];
    documents: StudentDocumentRecord[];
  } | null>(null);
  const [showTrackPayModal, setShowTrackPayModal] = useState(false);

  const openCourses = (data?.courses || []).filter((c) => c.isAvailable && c.admissionOpen);

  useEffect(() => {
    if (preselectedCourseId) {
      setForm((prev) => ({ ...prev, courseId: preselectedCourseId }));
    } else if (!form.courseId && openCourses.length > 0) {
      setForm((prev) => ({ ...prev, courseId: String(openCourses[0].id) }));
    }
  }, [preselectedCourseId, openCourses.length]);

  useEffect(() => {
    if (appUser?.email && !form.email) {
      setForm((prev) => ({
        ...prev,
        email: appUser.email,
        fullName: prev.fullName || appUser.displayName || '',
      }));
    }
  }, [appUser]);

  const selectedCourse = openCourses.find((c) => String(c.id) === String(form.courseId)) || openCourses[0];

  const handleFileUpload = async (docType: string, file: File | undefined) => {
    if (!file) return;
    setUploadingDoc(docType);
    setFormError(null);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await fetch('/api/uploads/public', { method: 'POST', body: fd });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Upload failed');
      setDocuments((prev) => ({
        ...prev,
        [docType]: {
          docType,
          fileName: json.fileName,
          mimeType: json.mimeType,
          fileSize: json.fileSize,
          fileUrl: json.fileUrl,
        },
      }));
    } catch (err: any) {
      setFormError(err.message || 'Document upload failed');
    } finally {
      setUploadingDoc(null);
    }
  };

  const handleReview = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!selectedCourse) {
      setFormError('Please select a course.');
      return;
    }
    if (!/^\d{10}$/.test(form.mobile.replace(/\D/g, '').slice(-10))) {
      setFormError('Please enter a valid 10-digit mobile number.');
      return;
    }
    setStep('review');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSubmitAdmission = async () => {
    setSubmitting(true);
    setFormError(null);
    try {
      const headers = await getAuthHeaders();
      const docPayload = Object.values(documents).filter(Boolean);
      const res = await fetch('/api/admissions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...headers },
        body: JSON.stringify({
          ...form,
          courseId: Number(form.courseId),
          documents: docPayload,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Admission submission failed');
      setConfirmedData({
        admission: json.admission,
        student: json.student,
        course: json.course,
      });
      setStep('confirmed');
      setShowPayModal(true);
    } catch (err: any) {
      setFormError(err.message || 'Unable to submit application.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleTrackSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setTrackingLoading(true);
    setTrackError(null);
    try {
      const res = await fetch('/api/admissions/track', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          applicationNumber: trackAppNo.trim(),
          verifier: trackVerifier.trim(),
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Unable to find application');
      setTrackedResult(json);
    } catch (err: any) {
      setTrackError(err.message);
      setTrackedResult(null);
    } finally {
      setTrackingLoading(false);
    }
  };

  return (
    <div className="bg-[#F5F8FF] pb-20">
      {/* Header */}
      <section className="no-print bg-gradient-to-r from-[#1746A2] via-[#7038B5] to-[#1746A2] text-white py-12">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="space-y-2">
            <div className="text-xs font-semibold uppercase tracking-widest text-[#12BFEA]">
              Session 2026–27
            </div>
            <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight">
              Online Admission &amp; Fee Payment
            </h1>
            <p className="text-sm text-blue-100 max-w-2xl">
              Complete your enrolment form, upload documents, pay admission fees securely via UPI/Card/NetBanking, and download your acknowledgement receipt.
            </p>
          </div>
          <div className="flex items-center gap-2 bg-white/10 p-1 rounded-xl backdrop-blur-sm self-start">
            <button
              type="button"
              onClick={() => setActiveTab('apply')}
              className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                activeTab === 'apply' ? 'bg-white text-[#1746A2]' : 'text-white hover:bg-white/10'
              }`}
            >
              New Admission
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('track')}
              className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                activeTab === 'track' ? 'bg-white text-[#1746A2]' : 'text-white hover:bg-white/10'
              }`}
            >
              Track &amp; Pay Fee
            </button>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 mt-8">
        {activeTab === 'apply' ? (
          <>
            {/* Step Progress */}
            <div className="no-print mb-6 grid grid-cols-3 gap-3 text-xs font-semibold">
              {[
                { id: 'form', label: '01. Fill Form & Upload Docs' },
                { id: 'review', label: '02. Review Application' },
                { id: 'confirmed', label: '03. Pay Fee & Receipt' },
              ].map((item) => (
                <div
                  key={item.id}
                  className={`rounded-xl border px-4 py-3 text-center ${
                    step === item.id
                      ? 'border-[#1746A2] bg-white text-[#1746A2] shadow-sm'
                      : 'border-slate-200 bg-white/60 text-slate-500'
                  }`}
                >
                  {item.label}
                </div>
              ))}
            </div>

            {step === 'form' && (
              <form onSubmit={handleReview} className="space-y-6">
                {formError && (
                  <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                    {formError}
                  </div>
                )}

                {/* Honeypot */}
                <input
                  type="text"
                  name="website"
                  value={form.website}
                  onChange={(e) => setForm({ ...form, website: e.target.value })}
                  className="hidden"
                  tabIndex={-1}
                  autoComplete="off"
                />

                {/* 1. Course Selection */}
                <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
                  <h2 className="font-display text-lg font-bold text-slate-900">1. Course Selection</h2>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                        Select Course *
                      </label>
                      <select
                        required
                        value={form.courseId}
                        onChange={(e) => setForm({ ...form, courseId: e.target.value })}
                        className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm bg-white focus:border-[#1746A2] focus:outline-none"
                      >
                        {openCourses.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.code} — {c.name} ({c.duration})
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                        Admission Session *
                      </label>
                      <select
                        required
                        value={form.sessionName}
                        onChange={(e) => setForm({ ...form, sessionName: e.target.value })}
                        className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm bg-white focus:border-[#1746A2] focus:outline-none"
                      >
                        <option value="2026–27 (Morning Batch)">2026–27 (Morning Batch)</option>
                        <option value="2026–27 (Daytime Batch)">2026–27 (Daytime Batch)</option>
                        <option value="2026–27 (Afternoon Batch)">2026–27 (Afternoon Batch)</option>
                      </select>
                    </div>
                  </div>
                  {selectedCourse && (
                    <div className="rounded-xl border border-slate-200 bg-[#F5F8FF] p-4 flex flex-wrap items-center justify-between gap-4 text-xs">
                      <div>
                        <span className="text-slate-500">Duration: </span>
                        <span className="font-semibold text-slate-900">{selectedCourse.duration}</span>
                        <span className="mx-2 text-slate-300">|</span>
                        <span className="text-slate-500">Eligibility: </span>
                        <span className="font-semibold text-slate-900">{selectedCourse.eligibility}</span>
                      </div>
                      <div className="flex items-center gap-4">
                        <div>
                          <span className="text-slate-500">Total Fee: </span>
                          <span className="font-mono font-bold text-slate-900 tabular-nums">
                            ₹{selectedCourse.feeAmount.toLocaleString('en-IN')}
                          </span>
                        </div>
                        <div>
                          <span className="text-slate-500">Admission Fee: </span>
                          <span className="font-mono font-bold text-[#1746A2] tabular-nums">
                            ₹{selectedCourse.admissionFeeAmount.toLocaleString('en-IN')}
                          </span>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* 2. Personal Details */}
                <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
                  <h2 className="font-display text-lg font-bold text-slate-900">2. Personal Details</h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Student Full Name *</label>
                      <input
                        required
                        type="text"
                        value={form.fullName}
                        onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                        className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#1746A2] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Father&apos;s Name *</label>
                      <input
                        required
                        type="text"
                        value={form.fatherName}
                        onChange={(e) => setForm({ ...form, fatherName: e.target.value })}
                        className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#1746A2] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Mother&apos;s Name *</label>
                      <input
                        required
                        type="text"
                        value={form.motherName}
                        onChange={(e) => setForm({ ...form, motherName: e.target.value })}
                        className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#1746A2] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Date of Birth *</label>
                      <input
                        required
                        type="date"
                        value={form.dob}
                        onChange={(e) => setForm({ ...form, dob: e.target.value })}
                        className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#1746A2] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Gender *</label>
                      <select
                        required
                        value={form.gender}
                        onChange={(e) => setForm({ ...form, gender: e.target.value })}
                        className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm bg-white focus:border-[#1746A2] focus:outline-none"
                      >
                        <option value="Male">Male</option>
                        <option value="Female">Female</option>
                        <option value="Other">Other</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Mobile Number *</label>
                      <input
                        required
                        type="tel"
                        placeholder="10-digit mobile"
                        value={form.mobile}
                        onChange={(e) => setForm({ ...form, mobile: e.target.value })}
                        className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-mono focus:border-[#1746A2] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">WhatsApp Number *</label>
                      <input
                        required
                        type="tel"
                        placeholder="10-digit WhatsApp"
                        value={form.whatsapp}
                        onChange={(e) => setForm({ ...form, whatsapp: e.target.value })}
                        className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-mono focus:border-[#1746A2] focus:outline-none"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Email Address *</label>
                      <input
                        required
                        type="email"
                        value={form.email}
                        onChange={(e) => setForm({ ...form, email: e.target.value })}
                        className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#1746A2] focus:outline-none"
                      />
                    </div>
                  </div>
                </div>

                {/* 3. Address Details */}
                <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
                  <h2 className="font-display text-lg font-bold text-slate-900">3. Address Details</h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Village / Town *</label>
                      <input
                        required
                        type="text"
                        value={form.villageTown}
                        onChange={(e) => setForm({ ...form, villageTown: e.target.value })}
                        className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#1746A2] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Post Office *</label>
                      <input
                        required
                        type="text"
                        value={form.postOffice}
                        onChange={(e) => setForm({ ...form, postOffice: e.target.value })}
                        className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#1746A2] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Police Station *</label>
                      <input
                        required
                        type="text"
                        value={form.policeStation}
                        onChange={(e) => setForm({ ...form, policeStation: e.target.value })}
                        className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#1746A2] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">District *</label>
                      <input
                        required
                        type="text"
                        value={form.district}
                        onChange={(e) => setForm({ ...form, district: e.target.value })}
                        className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#1746A2] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">State *</label>
                      <input
                        required
                        type="text"
                        value={form.state}
                        onChange={(e) => setForm({ ...form, state: e.target.value })}
                        className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#1746A2] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">PIN Code *</label>
                      <input
                        required
                        type="text"
                        maxLength={6}
                        value={form.pinCode}
                        onChange={(e) => setForm({ ...form, pinCode: e.target.value })}
                        className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-mono focus:border-[#1746A2] focus:outline-none"
                      />
                    </div>
                    <div className="sm:col-span-2 lg:col-span-3">
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Complete Address *</label>
                      <textarea
                        required
                        rows={2}
                        value={form.completeAddress}
                        onChange={(e) => setForm({ ...form, completeAddress: e.target.value })}
                        className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#1746A2] focus:outline-none"
                      />
                    </div>
                  </div>
                </div>

                {/* 4. Educational Details */}
                <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
                  <h2 className="font-display text-lg font-bold text-slate-900">4. Educational Details</h2>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Highest Qualification *</label>
                      <select
                        required
                        value={form.highestQualification}
                        onChange={(e) => setForm({ ...form, highestQualification: e.target.value })}
                        className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm bg-white focus:border-[#1746A2] focus:outline-none"
                      >
                        <option value="8th Pass">8th Pass</option>
                        <option value="10th Pass (HSLC)">10th Pass (HSLC)</option>
                        <option value="12th Pass (HS)">12th Pass (HS)</option>
                        <option value="Graduate (BA/BSc/BCom)">Graduate (BA/BSc/BCom)</option>
                        <option value="Post Graduate">Post Graduate</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">School / College Name *</label>
                      <input
                        required
                        type="text"
                        value={form.schoolCollege}
                        onChange={(e) => setForm({ ...form, schoolCollege: e.target.value })}
                        className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#1746A2] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Passing Year *</label>
                      <input
                        required
                        type="text"
                        value={form.passingYear}
                        onChange={(e) => setForm({ ...form, passingYear: e.target.value })}
                        className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-mono focus:border-[#1746A2] focus:outline-none"
                      />
                    </div>
                  </div>
                </div>

                {/* 5. Document Upload */}
                <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
                  <div>
                    <h2 className="font-display text-lg font-bold text-slate-900">5. Document Upload</h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Accepted formats: JPG, PNG, WEBP, or PDF (max 5 MB per file).
                    </p>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {[
                      { key: 'photograph', label: 'Student Photograph' },
                      { key: 'signature', label: 'Student Signature' },
                      { key: 'educational_certificate', label: 'Educational Certificate / Marksheet' },
                      { key: 'other', label: 'Aadhaar / Other ID (Optional)' },
                    ].map((doc) => {
                      const uploaded = documents[doc.key];
                      const isBusy = uploadingDoc === doc.key;
                      return (
                        <div key={doc.key} className="rounded-xl border border-slate-200 bg-[#F5F8FF] p-4 space-y-2">
                          <div className="text-xs font-semibold text-slate-800">{doc.label}</div>
                          <label className="flex items-center justify-between gap-2 rounded-lg border border-dashed border-slate-300 bg-white px-3 py-2 text-xs text-slate-600 cursor-pointer hover:border-[#1746A2]">
                            <span className="truncate">
                              {isBusy
                                ? 'Uploading...'
                                : uploaded
                                ? uploaded.fileName
                                : 'Choose file to upload'}
                            </span>
                            {isBusy ? (
                              <Loader2 className="h-4 w-4 animate-spin text-[#1746A2]" />
                            ) : uploaded ? (
                              <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                            ) : (
                              <FileUp className="h-4 w-4 text-slate-400 shrink-0" />
                            )}
                            <input
                              type="file"
                              accept=".jpg,.jpeg,.png,.webp,.pdf"
                              className="hidden"
                              onChange={(e) => handleFileUpload(doc.key, e.target.files?.[0])}
                            />
                          </label>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="flex justify-end">
                  <button
                    type="submit"
                    className="rounded-xl bg-[#1746A2] px-6 py-3 text-sm font-semibold text-white hover:bg-[#123884] transition-colors cursor-pointer"
                  >
                    Review Application →
                  </button>
                </div>
              </form>
            )}

            {step === 'review' && (
              <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 space-y-6">
                <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                  <div>
                    <h2 className="font-display text-xl font-bold text-slate-900">
                      Review Your Admission Application
                    </h2>
                    <p className="text-xs text-slate-500">
                      Verify all particulars carefully before submitting and proceeding to payment.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setStep('form')}
                    className="text-xs font-semibold text-[#1746A2] hover:underline"
                  >
                    Edit Form
                  </button>
                </div>

                {formError && (
                  <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                    {formError}
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm">
                  <div className="space-y-2">
                    <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Student &amp; Contact
                    </div>
                    <div className="space-y-1 text-xs">
                      <div><span className="text-slate-500">Name:</span> <span className="font-semibold">{form.fullName}</span></div>
                      <div><span className="text-slate-500">Father&apos;s Name:</span> {form.fatherName}</div>
                      <div><span className="text-slate-500">Mother&apos;s Name:</span> {form.motherName}</div>
                      <div><span className="text-slate-500">DOB / Gender:</span> {form.dob} · {form.gender}</div>
                      <div><span className="text-slate-500">Mobile / WhatsApp:</span> {form.mobile} / {form.whatsapp}</div>
                      <div><span className="text-slate-500">Email:</span> {form.email}</div>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Course &amp; Address
                    </div>
                    <div className="space-y-1 text-xs">
                      <div><span className="text-slate-500">Course:</span> <span className="font-semibold">{selectedCourse?.name}</span></div>
                      <div><span className="text-slate-500">Session:</span> {form.sessionName}</div>
                      <div><span className="text-slate-500">Total Fee:</span> ₹{selectedCourse?.feeAmount.toLocaleString('en-IN')}</div>
                      <div><span className="text-slate-500">Qualification:</span> {form.highestQualification} ({form.passingYear})</div>
                      <div><span className="text-slate-500">Address:</span> {form.completeAddress}, {form.district}, {form.state} - {form.pinCode}</div>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-5">
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <ShieldCheck className="h-4 w-4 text-emerald-600" />
                    <span>Unique Application Number generated immediately upon submission</span>
                  </div>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={handleSubmitAdmission}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#FF8A26] px-6 py-3 text-sm font-semibold text-white hover:bg-[#e87918] disabled:opacity-50 transition-colors cursor-pointer"
                  >
                    {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                    <span>Confirm &amp; Proceed to Payment</span>
                  </button>
                </div>
              </div>
            )}

            {step === 'confirmed' && confirmedData && data?.settings && (
              <div className="space-y-6">
                <div className="no-print rounded-2xl border border-emerald-200 bg-emerald-50 p-6 flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-start gap-3">
                    <UserCheck className="h-6 w-6 text-emerald-700 shrink-0 mt-0.5" />
                    <div>
                      <h2 className="font-display text-lg font-bold text-emerald-950">
                        Application Submitted — {confirmedData.admission.applicationNumber}
                      </h2>
                      <p className="text-xs text-emerald-800 mt-0.5">
                        {latestPayment
                          ? `Payment of ₹${latestPayment.amount.toLocaleString('en-IN')} verified. Download or print your official receipt below.`
                          : 'Please complete your admission fee payment to confirm your seat.'}
                      </p>
                    </div>
                  </div>
                  {confirmedData.admission.paidAmount < confirmedData.admission.courseFeeSnapshot && (
                    <button
                      type="button"
                      onClick={() => setShowPayModal(true)}
                      className="inline-flex items-center gap-2 rounded-xl bg-[#FF8A26] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#e87918] transition-colors cursor-pointer"
                    >
                      <CreditCard className="h-4 w-4" />
                      <span>
                        {confirmedData.admission.paidAmount > 0 ? 'Pay Balance Fee' : 'Pay Admission Fee Now'}
                      </span>
                    </button>
                  )}
                </div>

                <ReceiptPrintable
                  settings={data.settings}
                  admission={confirmedData.admission}
                  student={confirmedData.student}
                  course={confirmedData.course}
                  payment={latestPayment}
                />

                <PaymentModal
                  isOpen={showPayModal}
                  onClose={() => setShowPayModal(false)}
                  applicationNumber={confirmedData.admission.applicationNumber}
                  studentName={confirmedData.student.fullName}
                  courseName={confirmedData.course.name}
                  courseFee={confirmedData.admission.courseFeeSnapshot}
                  admissionFee={confirmedData.admission.admissionFeeSnapshot}
                  paidAmount={confirmedData.admission.paidAmount}
                  onSuccess={(payment) => {
                    setLatestPayment(payment);
                    setShowPayModal(false);
                    setConfirmedData((prev) =>
                      prev
                        ? {
                            ...prev,
                            admission: {
                              ...prev.admission,
                              paidAmount: prev.admission.paidAmount + payment.amount,
                              paymentStatus:
                                prev.admission.paidAmount + payment.amount >=
                                prev.admission.courseFeeSnapshot
                                  ? 'Paid'
                                  : 'Partial',
                              admissionStatus: 'Submitted',
                            },
                          }
                        : null
                    );
                  }}
                />
              </div>
            )}
          </>
        ) : (
          /* Track Application & Pay Fee */
          <div className="space-y-6">
            <form
              onSubmit={handleTrackSubmit}
              className="no-print rounded-2xl border border-slate-200 bg-white p-6 space-y-4"
            >
              <h2 className="font-display text-lg font-bold text-slate-900">
                Track Application Status &amp; Pay Balance Fee
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Application Number
                  </label>
                  <input
                    required
                    type="text"
                    placeholder="e.g. VA-APP-2026-123456"
                    value={trackAppNo}
                    onChange={(e) => setTrackAppNo(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-mono uppercase focus:border-[#1746A2] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Date of Birth or Mobile Number
                  </label>
                  <input
                    required
                    type="text"
                    placeholder="YYYY-MM-DD or 10-digit mobile"
                    value={trackVerifier}
                    onChange={(e) => setTrackVerifier(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-mono focus:border-[#1746A2] focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  disabled={trackingLoading}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#1746A2] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#123884] disabled:opacity-50 transition-colors cursor-pointer"
                >
                  {trackingLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
                  <span>Track Application</span>
                </button>
              </div>
              {trackError && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-700">
                  {trackError}
                </div>
              )}
            </form>

            {trackedResult && data?.settings && (
              <div className="space-y-6">
                <div className="no-print rounded-2xl border border-slate-200 bg-white p-6 flex flex-wrap items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="text-xs font-semibold text-slate-500">
                      Application {trackedResult.admission.applicationNumber} · {trackedResult.course.code}
                    </div>
                    <div className="text-lg font-bold text-slate-900">
                      Status: <span className="text-[#1746A2]">{trackedResult.admission.admissionStatus}</span>
                      {' · '}
                      Payment: <span className="text-emerald-700">{trackedResult.admission.paymentStatus}</span>
                    </div>
                  </div>
                  {trackedResult.admission.paidAmount < trackedResult.admission.courseFeeSnapshot && (
                    <button
                      type="button"
                      onClick={() => setShowTrackPayModal(true)}
                      className="inline-flex items-center gap-2 rounded-xl bg-[#FF8A26] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#e87918] cursor-pointer"
                    >
                      <CreditCard className="h-4 w-4" />
                      <span>Pay Outstanding Fee</span>
                    </button>
                  )}
                </div>

                <ReceiptPrintable
                  settings={data.settings}
                  admission={trackedResult.admission}
                  student={trackedResult.student}
                  course={trackedResult.course}
                  payment={trackedResult.payments.find((p) => p.status === 'captured') || null}
                />

                <PaymentModal
                  isOpen={showTrackPayModal}
                  onClose={() => setShowTrackPayModal(false)}
                  applicationNumber={trackedResult.admission.applicationNumber}
                  studentName={trackedResult.student.fullName}
                  courseName={trackedResult.course.name}
                  courseFee={trackedResult.admission.courseFeeSnapshot}
                  admissionFee={trackedResult.admission.admissionFeeSnapshot}
                  paidAmount={trackedResult.admission.paidAmount}
                  onSuccess={(payment) => {
                    setShowTrackPayModal(false);
                    setTrackedResult((prev) =>
                      prev
                        ? {
                            ...prev,
                            admission: {
                              ...prev.admission,
                              paidAmount: prev.admission.paidAmount + payment.amount,
                              paymentStatus:
                                prev.admission.paidAmount + payment.amount >=
                                prev.admission.courseFeeSnapshot
                                  ? 'Paid'
                                  : 'Partial',
                              admissionStatus:
                                prev.admission.admissionStatus === 'Payment Pending'
                                  ? 'Submitted'
                                  : prev.admission.admissionStatus,
                            },
                            payments: [payment, ...prev.payments],
                          }
                        : null
                    );
                  }}
                />
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
