import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Download,
  ExternalLink,
  Plus,
  Search,
  UserPlus,
} from 'lucide-react';
import type {
  AdmissionRecord,
  AuthUser,
  Course,
  PaymentRecord,
  SocialLink,
  StudentRecord,
  WebsiteSettings,
} from '../../types.ts';

type HeadersFn = () => Promise<Record<string, string>>;

const ADMISSION_STATUSES = [
  'Submitted',
  'Payment Pending',
  'Under Review',
  'Approved',
  'Rejected',
  'Enrolled',
];

// ============================================================================
// 1. Admissions Management Panel
// ============================================================================
export function AdmissionsPanel({
  admissions,
  courses,
  getAuthHeaders,
  onReload,
}: {
  admissions: AdmissionRecord[];
  courses: Course[];
  getAuthHeaders: HeadersFn;
  onReload: () => Promise<void>;
}) {
  const [search, setSearch] = useState('');
  const [courseFilter, setCourseFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selected, setSelected] = useState<AdmissionRecord | null>(null);
  const [remarks, setRemarks] = useState('');
  const [statusVal, setStatusVal] = useState('');
  const [saving, setSaving] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return admissions.filter((a) => {
      const courseOk = courseFilter === 'all' || String(a.courseId) === courseFilter;
      const statusOk = statusFilter === 'all' || a.admissionStatus === statusFilter;
      const textOk =
        !q ||
        a.applicationNumber.toLowerCase().includes(q) ||
        (a.student?.fullName || '').toLowerCase().includes(q) ||
        (a.student?.mobile || '').includes(q);
      return courseOk && statusOk && textOk;
    });
  }, [admissions, search, courseFilter, statusFilter]);

  const handleExportCsv = async () => {
    const headers = await getAuthHeaders();
    const res = await fetch('/api/admin/admissions/export', { headers });
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'vedanta-admissions.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleUpdateStatus = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    setSaving(true);
    try {
      const headers = await getAuthHeaders();
      await fetch(`/api/admin/admissions/${selected.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', ...headers },
        body: JSON.stringify({ admissionStatus: statusVal, remarks }),
      });
      setSelected(null);
      await onReload();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-lg font-bold text-slate-900">
          Admission Applications ({filtered.length})
        </h2>
        <button
          type="button"
          onClick={handleExportCsv}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
        >
          <Download className="h-3.5 w-3.5" />
          <span>Export CSV</span>
        </button>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search app no., student, mobile..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-lg border border-slate-200 pl-9 pr-3 py-2 text-xs"
          />
        </div>
        <select
          value={courseFilter}
          onChange={(e) => setCourseFilter(e.target.value)}
          className="rounded-lg border border-slate-200 px-3 py-2 text-xs bg-white"
        >
          <option value="all">All Courses</option>
          {courses.map((c) => (
            <option key={c.id} value={c.id}>
              {c.code} — {c.name}
            </option>
          ))}
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-lg border border-slate-200 px-3 py-2 text-xs bg-white"
        >
          <option value="all">All Statuses</option>
          {ADMISSION_STATUSES.map((st) => (
            <option key={st} value={st}>
              {st}
            </option>
          ))}
        </select>
      </div>

      {selected && (
        <form onSubmit={handleUpdateStatus} className="rounded-xl border border-blue-200 bg-white p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <div>
              <div className="font-mono text-xs font-bold text-[#1746A2]">{selected.applicationNumber}</div>
              <div className="font-display text-base font-bold text-slate-900">
                {selected.student?.fullName} — {selected.course?.code}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setSelected(null)}
              className="text-xs font-semibold text-slate-500 hover:text-slate-900"
            >
              Close
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="space-y-1">
              <div><span className="text-slate-500">Father:</span> {selected.student?.fatherName}</div>
              <div><span className="text-slate-500">DOB:</span> <span className="font-mono">{selected.student?.dob}</span></div>
              <div><span className="text-slate-500">Mobile / Email:</span> {selected.student?.mobile} · {selected.student?.email}</div>
              <div><span className="text-slate-500">Address:</span> {selected.student?.completeAddress}, {selected.student?.district} - {selected.student?.pinCode}</div>
              <div><span className="text-slate-500">Qualification:</span> {selected.student?.highestQualification} ({selected.student?.passingYear})</div>
            </div>
            <div className="space-y-2">
              <div className="font-semibold text-slate-700">Uploaded Documents ({selected.documents?.length || 0})</div>
              {selected.documents && selected.documents.length > 0 ? (
                <div className="space-y-1">
                  {selected.documents.map((doc) => (
                    <a
                      key={doc.id}
                      href={doc.fileUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-1.5 text-[#1746A2] hover:bg-slate-50"
                    >
                      <span>{doc.docType}: {doc.fileName}</span>
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  ))}
                </div>
              ) : (
                <div className="text-slate-500">No documents attached.</div>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-100">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Admission Status</label>
              <select
                value={statusVal}
                onChange={(e) => setStatusVal(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs bg-white"
              >
                {ADMISSION_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Admin Remarks</label>
              <input
                type="text"
                value={remarks}
                onChange={(e) => setRemarks(e.target.value)}
                placeholder="Verification notes..."
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-[#1746A2] px-4 py-2 text-xs font-semibold text-white cursor-pointer"
            >
              {saving ? 'Updating...' : 'Update Application'}
            </button>
          </div>
        </form>
      )}

      <div className="rounded-xl border border-slate-200 bg-white overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
            <tr>
              <th className="px-4 py-3 font-semibold">Application No.</th>
              <th className="px-4 py-3 font-semibold">Student</th>
              <th className="px-4 py-3 font-semibold">Course</th>
              <th className="px-4 py-3 font-semibold text-right">Paid / Fee</th>
              <th className="px-4 py-3 font-semibold">Status</th>
              <th className="px-4 py-3 font-semibold text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.map((a) => (
              <tr key={a.id} className="hover:bg-slate-50/70">
                <td className="px-4 py-3 font-mono font-semibold text-[#1746A2]">{a.applicationNumber}</td>
                <td className="px-4 py-3">
                  <div className="font-semibold text-slate-900">{a.student?.fullName}</div>
                  <div className="text-[11px] font-mono text-slate-500">{a.student?.mobile}</div>
                </td>
                <td className="px-4 py-3 text-slate-700">{a.course?.code}</td>
                <td className="px-4 py-3 font-mono text-right tabular-nums">
                  ₹{a.paidAmount.toLocaleString('en-IN')} / ₹{a.courseFeeSnapshot.toLocaleString('en-IN')}
                </td>
                <td className="px-4 py-3 font-medium text-slate-700">
                  {a.admissionStatus} · {a.paymentStatus}
                </td>
                <td className="px-4 py-3 text-right">
                  <button
                    type="button"
                    onClick={() => {
                      setSelected(a);
                      setStatusVal(a.admissionStatus);
                      setRemarks(a.remarks || '');
                    }}
                    className="text-[#1746A2] font-semibold hover:underline cursor-pointer"
                  >
                    Review
                  </button>
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                  No admission records match the current filter.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ============================================================================
// 2. Students Management Panel
// ============================================================================
export function StudentsPanel({
  studentsList,
  courses,
  getAuthHeaders,
  onReload,
}: {
  studentsList: Array<StudentRecord & { admissions?: any[]; payments?: any[] }>;
  courses: Course[];
  getAuthHeaders: HeadersFn;
  onReload: () => Promise<void>;
}) {
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({
    fullName: '',
    fatherName: '',
    mobile: '',
    email: '',
    courseId: String(courses[0]?.id || ''),
    sessionName: '2026–27',
    paidAmount: '0',
  });
  const [saving, setSaving] = useState(false);

  const handleAddStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const headers = await getAuthHeaders();
      await fetch('/api/admin/students', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...headers },
        body: JSON.stringify({
          ...form,
          courseId: Number(form.courseId),
          paidAmount: Number(form.paidAmount || 0),
        }),
      });
      setShowAdd(false);
      await onReload();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-lg font-bold text-slate-900">
          Student Directory ({studentsList.length})
        </h2>
        <button
          type="button"
          onClick={() => setShowAdd((v) => !v)}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#FF8A26] px-4 py-2 text-xs font-semibold text-white cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          <span>Add Student Manually</span>
        </button>
      </div>

      {showAdd && (
        <form onSubmit={handleAddStudent} className="rounded-xl border border-blue-200 bg-white p-5 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              required
              type="text"
              placeholder="Full Name *"
              value={form.fullName}
              onChange={(e) => setForm({ ...form, fullName: e.target.value })}
              className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
            />
            <input
              type="text"
              placeholder="Father's Name"
              value={form.fatherName}
              onChange={(e) => setForm({ ...form, fatherName: e.target.value })}
              className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
            />
            <input
              required
              type="tel"
              placeholder="Mobile Number *"
              value={form.mobile}
              onChange={(e) => setForm({ ...form, mobile: e.target.value })}
              className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-mono"
            />
            <input
              type="email"
              placeholder="Email Address"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
            />
            <select
              value={form.courseId}
              onChange={(e) => setForm({ ...form, courseId: e.target.value })}
              className="rounded-lg border border-slate-300 px-3 py-2 text-xs bg-white"
            >
              {courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.code} — {c.name}
                </option>
              ))}
            </select>
            <input
              type="number"
              placeholder="Initial Paid Fee (INR)"
              value={form.paidAmount}
              onChange={(e) => setForm({ ...form, paidAmount: e.target.value })}
              className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-mono"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setShowAdd(false)} className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="rounded-lg bg-[#1746A2] px-4 py-1.5 text-xs font-semibold text-white cursor-pointer">
              {saving ? 'Adding...' : 'Save Student'}
            </button>
          </div>
        </form>
      )}

      <div className="rounded-xl border border-slate-200 bg-white overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
            <tr>
              <th className="px-4 py-3 font-semibold">Enrollment No.</th>
              <th className="px-4 py-3 font-semibold">Student Name</th>
              <th className="px-4 py-3 font-semibold">Contact</th>
              <th className="px-4 py-3 font-semibold">Courses</th>
              <th className="px-4 py-3 font-semibold">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {studentsList.map((s) => (
              <tr key={s.id} className="hover:bg-slate-50/70">
                <td className="px-4 py-3 font-mono font-semibold text-[#1746A2]">{s.enrollmentNumber}</td>
                <td className="px-4 py-3 font-semibold text-slate-900">{s.fullName}</td>
                <td className="px-4 py-3 font-mono text-slate-600">{s.mobile}</td>
                <td className="px-4 py-3 text-slate-700">
                  {(s.admissions || []).map((a) => a.courseCode).join(', ') || '-'}
                </td>
                <td className="px-4 py-3 text-slate-700">{s.status}</td>
              </tr>
            ))}
            {studentsList.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-slate-500">
                  No students recorded yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ============================================================================
// 3. Payments & Razorpay Configuration Panel
// ============================================================================
export function PaymentsPanel({
  payments,
  settings,
  getAuthHeaders,
  onReload,
}: {
  payments: Array<PaymentRecord & { studentName?: string }>;
  settings: WebsiteSettings | null;
  getAuthHeaders: HeadersFn;
  onReload: () => Promise<void>;
}) {
  const [search, setSearch] = useState('');
  const [rzpForm, setRzpForm] = useState({
    razorpayKeyId: settings?.razorpayKeyId || '',
    razorpayMode: settings?.razorpayMode || 'test',
  });
  const [savingRzp, setSavingRzp] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return payments.filter(
      (p) =>
        !q ||
        p.receiptNumber.toLowerCase().includes(q) ||
        (p.studentName || '').toLowerCase().includes(q) ||
        (p.razorpayPaymentId || '').toLowerCase().includes(q)
    );
  }, [payments, search]);

  const handleSaveGateway = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingRzp(true);
    try {
      const headers = await getAuthHeaders();
      await fetch('/api/admin/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', ...headers },
        body: JSON.stringify(rzpForm),
      });
      await onReload();
    } finally {
      setSavingRzp(false);
    }
  };

  return (
    <div className="space-y-6">
      <form onSubmit={handleSaveGateway} className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-base font-bold text-slate-900">Razorpay Gateway Settings</h2>
            <p className="text-xs text-slate-500">
              Secret keys (`RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`) are stored safely in server Secrets. Test mode stays active until live keys are configured.
            </p>
          </div>
          <button
            type="submit"
            disabled={savingRzp}
            className="rounded-lg bg-[#1746A2] px-4 py-2 text-xs font-semibold text-white cursor-pointer"
          >
            {savingRzp ? 'Saving...' : 'Save Gateway Settings'}
          </button>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Razorpay Public Key ID</label>
            <input
              type="text"
              placeholder="rzp_test_... or rzp_live_..."
              value={rzpForm.razorpayKeyId}
              onChange={(e) => setRzpForm({ ...rzpForm, razorpayKeyId: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Gateway Mode</label>
            <select
              value={rzpForm.razorpayMode}
              onChange={(e) => setRzpForm({ ...rzpForm, razorpayMode: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs bg-white"
            >
              <option value="test">Test / Sandbox Mode</option>
              <option value="live">Live Production Mode</option>
            </select>
          </div>
        </div>
      </form>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="font-display text-lg font-bold text-slate-900">
          Transaction History ({filtered.length})
        </h3>
        <input
          type="text"
          placeholder="Search receipt, student, payment ID..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs w-64"
        />
      </div>

      <div className="rounded-xl border border-slate-200 bg-white overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
            <tr>
              <th className="px-4 py-3 font-semibold">Receipt No.</th>
              <th className="px-4 py-3 font-semibold">Student</th>
              <th className="px-4 py-3 font-semibold">Course</th>
              <th className="px-4 py-3 font-semibold">Razorpay ID</th>
              <th className="px-4 py-3 font-semibold text-right">Amount</th>
              <th className="px-4 py-3 font-semibold">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.map((p) => (
              <tr key={p.id} className="hover:bg-slate-50/70">
                <td className="px-4 py-3 font-mono font-semibold text-[#1746A2]">{p.receiptNumber}</td>
                <td className="px-4 py-3 font-medium text-slate-900">{p.studentName}</td>
                <td className="px-4 py-3 text-slate-600">{p.courseCode}</td>
                <td className="px-4 py-3 font-mono text-[11px] text-slate-600">
                  {p.razorpayPaymentId || p.razorpayOrderId}
                </td>
                <td className="px-4 py-3 font-mono font-bold text-right tabular-nums">
                  ₹{p.amount.toLocaleString('en-IN')}
                </td>
                <td className="px-4 py-3 font-semibold text-emerald-700">
                  {p.status} {p.isTestMode ? '(Test)' : ''}
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                  No payment transactions found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ============================================================================
// 4. Social Links & Website Settings Panel
// ============================================================================
export function SettingsPanel({
  settings,
  socialLinks,
  getAuthHeaders,
  onReload,
}: {
  settings: WebsiteSettings | null;
  socialLinks: SocialLink[];
  getAuthHeaders: HeadersFn;
  onReload: () => Promise<void>;
}) {
  const [form, setForm] = useState({
    instituteName: settings?.instituteName || '',
    tagline: settings?.tagline || '',
    address: settings?.address || '',
    phone1: settings?.phone1 || '',
    phone2: settings?.phone2 || '',
    phone3: settings?.phone3 || '',
    email: settings?.email || '',
    whatsappNumber: settings?.whatsappNumber || '',
    websiteUrl: settings?.websiteUrl || '',
    logoUrl: settings?.logoUrl || '',
    rgcsmLogoUrl: settings?.rgcsmLogoUrl || '',
    seoTitle: settings?.seoTitle || '',
    seoDescription: settings?.seoDescription || '',
    footerText: settings?.footerText || '',
    googleAnalyticsId: settings?.googleAnalyticsId || '',
    googleSearchConsoleCode: settings?.googleSearchConsoleCode || '',
  });
  const [socials, setSocials] = useState(
    ['whatsapp', 'facebook', 'instagram', 'youtube'].map((plat) => {
      const found = socialLinks.find((s) => s.platform === plat);
      return (
        found || {
          id: 0,
          platform: plat,
          label: plat.charAt(0).toUpperCase() + plat.slice(1),
          url: '',
          isActive: false,
          displayOrder: 0,
        }
      );
    })
  );
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedMsg(false);
    try {
      const headers = await getAuthHeaders();
      await fetch('/api/admin/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', ...headers },
        body: JSON.stringify(form),
      });
      await fetch('/api/admin/social-links', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', ...headers },
        body: JSON.stringify({ links: socials }),
      });
      setSavedMsg(true);
      await onReload();
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-lg font-bold text-slate-900">Website Settings, Branding &amp; SEO</h2>
        <button
          type="submit"
          disabled={saving}
          className="rounded-lg bg-[#1746A2] px-5 py-2 text-xs font-semibold text-white cursor-pointer"
        >
          {saving ? 'Saving...' : 'Save All Settings'}
        </button>
      </div>

      {savedMsg && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs text-emerald-800 flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          <span>Settings and social media links updated successfully.</span>
        </div>
      )}

      <div className="rounded-xl border border-slate-200 bg-white p-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">Institute Name</label>
          <input
            type="text"
            value={form.instituteName}
            onChange={(e) => setForm({ ...form, instituteName: e.target.value })}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">Tagline</label>
          <input
            type="text"
            value={form.tagline}
            onChange={(e) => setForm({ ...form, tagline: e.target.value })}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>
        <div className="sm:col-span-2">
          <label className="block text-xs font-semibold text-slate-700 mb-1">Address</label>
          <input
            type="text"
            value={form.address}
            onChange={(e) => setForm({ ...form, address: e.target.value })}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">Phone 1</label>
          <input
            type="text"
            value={form.phone1}
            onChange={(e) => setForm({ ...form, phone1: e.target.value })}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">Phone 2</label>
          <input
            type="text"
            value={form.phone2}
            onChange={(e) => setForm({ ...form, phone2: e.target.value })}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">Phone 3</label>
          <input
            type="text"
            value={form.phone3}
            onChange={(e) => setForm({ ...form, phone3: e.target.value })}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">Email</label>
          <input
            type="email"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">SEO Page Title</label>
          <input
            type="text"
            value={form.seoTitle}
            onChange={(e) => setForm({ ...form, seoTitle: e.target.value })}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">Google Analytics ID (Optional)</label>
          <input
            type="text"
            placeholder="G-XXXXXXXXXX"
            value={form.googleAnalyticsId}
            onChange={(e) => setForm({ ...form, googleAnalyticsId: e.target.value })}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono"
          />
        </div>
        <div className="sm:col-span-2">
          <label className="block text-xs font-semibold text-slate-700 mb-1">SEO Meta Description</label>
          <textarea
            rows={2}
            value={form.seoDescription}
            onChange={(e) => setForm({ ...form, seoDescription: e.target.value })}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>
        <div className="sm:col-span-2">
          <label className="block text-xs font-semibold text-slate-700 mb-1">Footer Text</label>
          <textarea
            rows={2}
            value={form.footerText}
            onChange={(e) => setForm({ ...form, footerText: e.target.value })}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>
      </div>

      {/* Social Media URLs */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-3">
        <h3 className="font-display text-base font-bold text-slate-900">Social Media Links</h3>
        <div className="space-y-3">
          {socials.map((s, idx) => (
            <div key={s.platform} className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
              <div className="sm:col-span-2 text-xs font-semibold text-slate-800">{s.label}</div>
              <input
                type="url"
                placeholder={`Enter official ${s.label} URL...`}
                value={s.url}
                onChange={(e) => {
                  const next = [...socials];
                  next[idx] = { ...next[idx], url: e.target.value };
                  setSocials(next);
                }}
                className="sm:col-span-8 rounded-lg border border-slate-300 px-3 py-2 text-xs"
              />
              <label className="sm:col-span-2 inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={s.isActive}
                  onChange={(e) => {
                    const next = [...socials];
                    next[idx] = { ...next[idx], isActive: e.target.checked };
                    setSocials(next);
                  }}
                />
                <span>Active</span>
              </label>
            </div>
          ))}
        </div>
      </div>
    </form>
  );
}

// ============================================================================
// 5. Admin User Management Panel
// ============================================================================
export function AdminUsersPanel({
  usersList,
  getAuthHeaders,
  onReload,
}: {
  usersList: AuthUser[];
  getAuthHeaders: HeadersFn;
  onReload: () => Promise<void>;
}) {
  const [email, setEmail] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [role, setRole] = useState('staff');
  const [saving, setSaving] = useState(false);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const headers = await getAuthHeaders();
      await fetch('/api/admin/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...headers },
        body: JSON.stringify({ email, displayName, role, permissions: ['admissions', 'notices', 'students'] }),
      });
      setEmail('');
      setDisplayName('');
      await onReload();
    } finally {
      setSaving(false);
    }
  };

  const handleRoleChange = async (id: number, nextRole: string) => {
    const headers = await getAuthHeaders();
    await fetch(`/api/admin/users/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', ...headers },
      body: JSON.stringify({ role: nextRole }),
    });
    await onReload();
  };

  return (
    <div className="space-y-5">
      <form onSubmit={handleAdd} className="rounded-xl border border-slate-200 bg-white p-5 space-y-3">
        <div className="flex items-center gap-2 font-display text-base font-bold text-slate-900">
          <UserPlus className="h-4 w-4 text-[#1746A2]" />
          <span>Add or Promote Admin / Staff User (Google Sign-In Email)</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <input
            required
            type="email"
            placeholder="Staff Google Email *"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="rounded-lg border border-slate-300 px-3 py-2 text-xs sm:col-span-2"
          />
          <input
            type="text"
            placeholder="Full Name"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
          />
          <select
            value={role}
            onChange={(e) => setRole(e.target.value)}
            className="rounded-lg border border-slate-300 px-3 py-2 text-xs bg-white"
          >
            <option value="staff">Staff</option>
            <option value="admin">Super Admin</option>
          </select>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="rounded-lg bg-[#1746A2] px-4 py-2 text-xs font-semibold text-white cursor-pointer"
        >
          {saving ? 'Saving...' : 'Grant Access'}
        </button>
      </form>

      <div className="rounded-xl border border-slate-200 bg-white overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
            <tr>
              <th className="px-4 py-3 font-semibold">Email</th>
              <th className="px-4 py-3 font-semibold">Name</th>
              <th className="px-4 py-3 font-semibold">Role</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {usersList.map((u) => (
              <tr key={u.id} className="hover:bg-slate-50/70">
                <td className="px-4 py-3 font-mono text-slate-900">{u.email}</td>
                <td className="px-4 py-3 text-slate-700">{u.displayName || '-'}</td>
                <td className="px-4 py-3">
                  {u.id && (
                    <select
                      value={u.role}
                      onChange={(e) => handleRoleChange(u.id!, e.target.value)}
                      className="rounded-lg border border-slate-200 px-2 py-1 text-xs bg-white"
                    >
                      <option value="admin">admin</option>
                      <option value="staff">staff</option>
                      <option value="student">student</option>
                    </select>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
