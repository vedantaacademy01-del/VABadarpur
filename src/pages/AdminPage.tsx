import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bell,
  BookOpen,
  CreditCard,
  ExternalLink,
  FileCheck2,
  Image as ImageIcon,
  KeyRound,
  LayoutDashboard,
  Layers,
  LogIn,
  LogOut,
  MessageSquareQuote,
  Settings,
  Shield,
  Users,
  UserCog,
} from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';
import {
  BannersPanel,
  CoursesPanel,
  GalleryPanel,
  NoticesPanel,
  TestimonialsPanel,
} from '../components/admin/AdminCatalogPanels.tsx';
import {
  AdminUsersPanel,
  AdmissionsPanel,
  PaymentsPanel,
  SettingsPanel,
  StudentsPanel,
} from '../components/admin/AdminOperationsPanels.tsx';
import type {
  AdmissionRecord,
  AuthUser,
  Banner,
  Course,
  GalleryCategory,
  GalleryItem,
  Notice,
  PaymentRecord,
  StudentRecord,
  Testimonial,
} from '../types.ts';

type AdminTab =
  | 'overview'
  | 'banners'
  | 'courses'
  | 'admissions'
  | 'students'
  | 'payments'
  | 'notices'
  | 'gallery'
  | 'testimonials'
  | 'settings'
  | 'users';

export function AdminPage() {
  const {
    data,
    refreshData,
    appUser,
    adminToken,
    setAdminToken,
    signInWithGoogle,
    logout,
    getAuthHeaders,
  } = useApp();

  const [tab, setTab] = useState<AdminTab>('overview');
  const [authStatus, setAuthStatus] = useState<{
    requiresFirstRunSetup: boolean;
    envPasscodeConfigured: boolean;
  } | null>(null);
  const [passcodeInput, setPasscodeInput] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);

  // Admin datasets
  const [overview, setOverview] = useState<any>(null);
  const [bannersList, setBannersList] = useState<Banner[]>([]);
  const [coursesList, setCoursesList] = useState<Course[]>([]);
  const [admissionsList, setAdmissionsList] = useState<AdmissionRecord[]>([]);
  const [studentsList, setStudentsList] = useState<StudentRecord[]>([]);
  const [paymentsList, setPaymentsList] = useState<PaymentRecord[]>([]);
  const [noticesList, setNoticesList] = useState<Notice[]>([]);
  const [galleryData, setGalleryData] = useState<{
    categories: GalleryCategory[];
    items: GalleryItem[];
  }>({ categories: [], items: [] });
  const [testimonialsList, setTestimonialsList] = useState<Testimonial[]>([]);
  const [usersList, setUsersList] = useState<AuthUser[]>([]);
  const [loadingAdmin, setLoadingAdmin] = useState(false);

  const isAuthorized =
    Boolean(adminToken) ||
    appUser?.role === 'admin' ||
    appUser?.role === 'staff';

  useEffect(() => {
    if (!isAuthorized) {
      fetch('/api/admin/auth-status')
        .then((r) => r.json())
        .then(setAuthStatus)
        .catch(() => {});
    }
  }, [isAuthorized]);

  const loadAllAdmin = useCallback(async () => {
    setLoadingAdmin(true);
    try {
      const headers = await getAuthHeaders();
      if (!headers.Authorization) return;

      const [ov, bn, cr, ad, st, py, nt, gl, ts, us] = await Promise.all([
        fetch('/api/admin/overview', { headers }).then((r) => r.json()),
        fetch('/api/admin/banners', { headers }).then((r) => r.json()),
        fetch('/api/admin/courses', { headers }).then((r) => r.json()),
        fetch('/api/admin/admissions', { headers }).then((r) => r.json()),
        fetch('/api/admin/students', { headers }).then((r) => r.json()),
        fetch('/api/admin/payments', { headers }).then((r) => r.json()),
        fetch('/api/admin/notices', { headers }).then((r) => r.json()),
        fetch('/api/admin/gallery', { headers }).then((r) => r.json()),
        fetch('/api/admin/testimonials', { headers }).then((r) => r.json()),
        fetch('/api/admin/users', { headers }).then((r) => r.json()),
      ]);

      setOverview(ov);
      setBannersList(Array.isArray(bn) ? bn : []);
      setCoursesList(Array.isArray(cr) ? cr : []);
      setAdmissionsList(Array.isArray(ad) ? ad : []);
      setStudentsList(Array.isArray(st) ? st : []);
      setPaymentsList(Array.isArray(py) ? py : []);
      setNoticesList(Array.isArray(nt) ? nt : []);
      setGalleryData(gl?.categories ? gl : { categories: [], items: [] });
      setTestimonialsList(Array.isArray(ts) ? ts : []);
      setUsersList(Array.isArray(us) ? us : []);
      await refreshData();
    } finally {
      setLoadingAdmin(false);
    }
  }, [getAuthHeaders, refreshData]);

  useEffect(() => {
    if (isAuthorized) {
      loadAllAdmin();
    }
  }, [isAuthorized, loadAllAdmin]);

  const handlePasscodeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthLoading(true);
    setAuthError(null);
    try {
      const endpoint = authStatus?.requiresFirstRunSetup
        ? '/api/admin/claim-passcode'
        : '/api/admin/passcode-login';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passcode: passcodeInput }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Authentication failed');
      setAdminToken(json.token);
      setPasscodeInput('');
    } catch (err: any) {
      setAuthError(err.message);
    } finally {
      setAuthLoading(false);
    }
  };

  const handleGoogleAdminSignIn = async () => {
    setAuthError(null);
    try {
      const user = await signInWithGoogle();
      if (user && user.role !== 'admin' && user.role !== 'staff') {
        setAuthError(
          `Signed in as ${user.email}, which is currently a student account. Ask the institute administrator to grant staff/admin access or use the Admin Passcode.`
        );
      }
    } catch (err: any) {
      setAuthError(err.message || 'Google Sign-In failed');
    }
  };

  if (!isAuthorized) {
    return (
      <div className="min-h-screen bg-[#F5F8FF] flex items-center justify-center p-4">
        <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 space-y-6 shadow-sm">
          <div className="flex items-center gap-3">
            <img
              src={data?.settings.logoUrl || '/assets/aistudio/VA_logo_972bf6c9.JPG'}
              alt="Vedanta Academy Logo"
              className="h-12 w-12 rounded-full object-cover border border-slate-200"
            />
            <div>
              <h1 className="font-display text-xl font-bold text-slate-900">
                Admin Dashboard
              </h1>
              <p className="text-xs text-slate-500">Vedanta Academy Badarpur CMS</p>
            </div>
          </div>

          {authError && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs text-red-700">
              {authError}
            </div>
          )}

          <button
            type="button"
            onClick={handleGoogleAdminSignIn}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#1746A2] px-4 py-3 text-sm font-semibold text-white hover:bg-[#123884] transition-colors cursor-pointer"
          >
            <LogIn className="h-4 w-4" />
            <span>Sign In with Institute Google Account</span>
          </button>

          <div className="relative flex items-center justify-center">
            <span className="border-t border-slate-200 w-full" />
            <span className="bg-white px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              or
            </span>
            <span className="border-t border-slate-200 w-full" />
          </div>

          <form onSubmit={handlePasscodeSubmit} className="space-y-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {authStatus?.requiresFirstRunSetup
                  ? 'First-Run Setup: Create Admin Passcode (min 6 chars)'
                  : 'Admin Passcode'}
              </label>
              <div className="relative">
                <KeyRound className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <input
                  required
                  minLength={6}
                  type="password"
                  placeholder="Enter admin passcode..."
                  value={passcodeInput}
                  onChange={(e) => setPasscodeInput(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 pl-9 pr-3 py-2.5 text-sm focus:border-[#1746A2] focus:outline-none"
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={authLoading}
              className="w-full rounded-xl border border-slate-300 bg-slate-50 px-4 py-2.5 text-xs font-semibold text-slate-800 hover:bg-slate-100 transition-colors cursor-pointer"
            >
              {authLoading
                ? 'Verifying...'
                : authStatus?.requiresFirstRunSetup
                ? 'Claim Admin Passcode & Enter'
                : 'Unlock with Passcode'}
            </button>
          </form>

          <div className="text-center pt-2">
            <Link to="/" className="text-xs font-medium text-[#1746A2] hover:underline">
              ← Return to Public Website
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const navItems: Array<{ id: AdminTab; label: string; icon: any }> = [
    { id: 'overview', label: 'Dashboard Overview', icon: LayoutDashboard },
    { id: 'admissions', label: 'Admissions', icon: FileCheck2 },
    { id: 'students', label: 'Students', icon: Users },
    { id: 'payments', label: 'Payments & Razorpay', icon: CreditCard },
    { id: 'courses', label: 'Courses & Syllabus', icon: BookOpen },
    { id: 'banners', label: 'Homepage & Banners', icon: Layers },
    { id: 'notices', label: 'Notices', icon: Bell },
    { id: 'gallery', label: 'Photo Gallery', icon: ImageIcon },
    { id: 'testimonials', label: 'Testimonials', icon: MessageSquareQuote },
    { id: 'settings', label: 'Website & Social', icon: Settings },
    { id: 'users', label: 'Admin Users', icon: UserCog },
  ];

  const stats = overview?.stats || {
    totalStudents: 0,
    totalAdmissions: 0,
    pendingApplications: 0,
    approvedAdmissions: 0,
    totalCourses: 0,
    totalPaymentsAmount: 0,
    totalTransactions: 0,
    pendingPayments: 0,
  };

  return (
    <div className="min-h-screen bg-[#F5F8FF] flex flex-col lg:flex-row">
      {/* Sidebar */}
      <aside className="w-full lg:w-64 bg-[#0F172A] text-slate-200 shrink-0 flex flex-col justify-between">
        <div>
          <div className="p-5 border-b border-slate-800 flex items-center gap-3">
            <img
              src={data?.settings.logoUrl || '/assets/aistudio/VA_logo_972bf6c9.JPG'}
              alt="Logo"
              className="h-9 w-9 rounded-full object-cover bg-white"
            />
            <div>
              <div className="font-display text-sm font-bold text-white">Vedanta Academy</div>
              <div className="text-[11px] text-[#12BFEA]">Institute CMS</div>
            </div>
          </div>

          <nav className="p-3 space-y-1">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`w-full flex items-center gap-3 rounded-lg px-3 py-2.5 text-xs font-semibold transition-colors cursor-pointer ${
                  tab === item.id
                    ? 'bg-[#1746A2] text-white'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                <item.icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            ))}
          </nav>
        </div>

        <div className="p-4 border-t border-slate-800 space-y-2 text-xs">
          <div className="flex items-center gap-2 text-slate-400">
            <Shield className="h-3.5 w-3.5 text-emerald-400" />
            <span className="truncate">{appUser?.email || 'vedantaacademy01@gmail.com'}</span>
          </div>
          <button
            type="button"
            onClick={logout}
            className="w-full flex items-center justify-center gap-2 rounded-lg border border-slate-700 py-2 text-slate-300 hover:bg-slate-800 hover:text-white cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between gap-4">
          <div className="text-xs font-medium text-slate-500">
            Admin Console <span className="mx-1">/</span>{' '}
            <span className="text-slate-900 font-semibold">
              {navItems.find((i) => i.id === tab)?.label}
            </span>
          </div>
          <div className="flex items-center gap-3">
            <Link
              to="/"
              target="_blank"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <span>View Website</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </Link>
          </div>
        </header>

        <main className="p-6 max-w-7xl w-full space-y-6">
          {loadingAdmin && !overview ? (
            <div className="rounded-xl border border-slate-200 bg-white p-12 text-center text-sm text-slate-500">
              Loading institute management data...
            </div>
          ) : null}

          {tab === 'overview' && (
            <div className="space-y-6">
              {/* KPI Grid */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  { label: 'Total Students', val: stats.totalStudents, color: 'text-[#1746A2]' },
                  { label: 'Total Admissions', val: stats.totalAdmissions, color: 'text-slate-900' },
                  { label: 'Pending Applications', val: stats.pendingApplications, color: 'text-amber-700' },
                  { label: 'Approved / Enrolled', val: stats.approvedAdmissions, color: 'text-emerald-700' },
                  { label: 'Active Courses', val: stats.totalCourses, color: 'text-[#7038B5]' },
                  {
                    label: 'Total Fee Collected',
                    val: `₹${Number(stats.totalPaymentsAmount || 0).toLocaleString('en-IN')}`,
                    color: 'text-emerald-700',
                  },
                  { label: 'Verified Transactions', val: stats.totalTransactions, color: 'text-slate-900' },
                  { label: 'Pending Fee Accounts', val: stats.pendingPayments, color: 'text-amber-700' },
                ].map((kpi) => (
                  <div key={kpi.label} className="rounded-xl border border-slate-200 bg-white p-4">
                    <div className="text-xs font-medium text-slate-500">{kpi.label}</div>
                    <div className={`font-mono text-2xl font-bold tabular-nums mt-1 ${kpi.color}`}>
                      {kpi.val}
                    </div>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* Recent Applications */}
                <div className="lg:col-span-7 rounded-xl border border-slate-200 bg-white overflow-hidden">
                  <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between">
                    <h2 className="font-display text-sm font-bold text-slate-900">Recent Applications</h2>
                    <button
                      type="button"
                      onClick={() => setTab('admissions')}
                      className="text-xs font-semibold text-[#1746A2] hover:underline cursor-pointer"
                    >
                      Manage All →
                    </button>
                  </div>
                  <div className="divide-y divide-slate-100 text-xs">
                    {(overview?.recentAdmissions || []).map((a: any) => (
                      <div key={a.id} className="px-5 py-3 flex items-center justify-between gap-3">
                        <div>
                          <div className="font-semibold text-slate-900">{a.studentName}</div>
                          <div className="font-mono text-[11px] text-slate-500">
                            {a.applicationNumber} · {a.courseCode}
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="font-semibold text-[#1746A2]">{a.admissionStatus}</div>
                          <div className="font-mono text-[11px] text-slate-500 tabular-nums">
                            Paid ₹{Number(a.paidAmount).toLocaleString('en-IN')}
                          </div>
                        </div>
                      </div>
                    ))}
                    {(overview?.recentAdmissions || []).length === 0 && (
                      <div className="p-6 text-center text-slate-500">No applications submitted yet.</div>
                    )}
                  </div>
                </div>

                {/* Contact Messages */}
                <div className="lg:col-span-5 rounded-xl border border-slate-200 bg-white overflow-hidden">
                  <div className="px-5 py-3.5 border-b border-slate-100">
                    <h2 className="font-display text-sm font-bold text-slate-900">Contact Enquiries</h2>
                  </div>
                  <div className="divide-y divide-slate-100 text-xs">
                    {(overview?.recentMessages || []).map((m: any) => (
                      <div key={m.id} className="px-5 py-3 space-y-1">
                        <div className="flex justify-between">
                          <span className="font-semibold text-slate-900">{m.name}</span>
                          <span className="font-mono text-slate-500">{m.phone}</span>
                        </div>
                        <div className="font-medium text-[#1746A2]">{m.subject}</div>
                        <p className="text-slate-600 line-clamp-2">{m.message}</p>
                      </div>
                    ))}
                    {(overview?.recentMessages || []).length === 0 && (
                      <div className="p-6 text-center text-slate-500">No enquiries received yet.</div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {tab === 'banners' && (
            <BannersPanel
              banners={bannersList}
              settings={data?.settings || null}
              getAuthHeaders={getAuthHeaders}
              onReload={loadAllAdmin}
            />
          )}

          {tab === 'courses' && (
            <CoursesPanel
              courses={coursesList}
              getAuthHeaders={getAuthHeaders}
              onReload={loadAllAdmin}
            />
          )}

          {tab === 'gallery' && (
            <GalleryPanel
              categories={galleryData.categories}
              items={galleryData.items}
              getAuthHeaders={getAuthHeaders}
              onReload={loadAllAdmin}
            />
          )}

          {tab === 'notices' && (
            <NoticesPanel
              notices={noticesList}
              getAuthHeaders={getAuthHeaders}
              onReload={loadAllAdmin}
            />
          )}

          {tab === 'testimonials' && (
            <TestimonialsPanel
              testimonials={testimonialsList}
              getAuthHeaders={getAuthHeaders}
              onReload={loadAllAdmin}
            />
          )}

          {tab === 'admissions' && (
            <AdmissionsPanel
              admissions={admissionsList}
              courses={coursesList}
              getAuthHeaders={getAuthHeaders}
              onReload={loadAllAdmin}
            />
          )}

          {tab === 'students' && (
            <StudentsPanel
              studentsList={studentsList}
              courses={coursesList}
              getAuthHeaders={getAuthHeaders}
              onReload={loadAllAdmin}
            />
          )}

          {tab === 'payments' && (
            <PaymentsPanel
              payments={paymentsList}
              settings={data?.settings || null}
              getAuthHeaders={getAuthHeaders}
              onReload={loadAllAdmin}
            />
          )}

          {tab === 'settings' && (
            <SettingsPanel
              settings={data?.settings || null}
              socialLinks={data?.socialLinks || []}
              getAuthHeaders={getAuthHeaders}
              onReload={loadAllAdmin}
            />
          )}

          {tab === 'users' && (
            <AdminUsersPanel
              usersList={usersList}
              getAuthHeaders={getAuthHeaders}
              onReload={loadAllAdmin}
            />
          )}
        </main>
      </div>
    </div>
  );
}
