import React, { useState } from 'react';
import {
  CheckCircle2,
  Edit3,
  FileUp,
  ImagePlus,
  Loader2,
  Pin,
  Plus,
  Trash2,
} from 'lucide-react';
import type {
  Banner,
  Course,
  GalleryCategory,
  GalleryItem,
  Notice,
  SyllabusModule,
  Testimonial,
  WebsiteSettings,
} from '../../types.ts';

type HeadersFn = () => Promise<Record<string, string>>;

async function uploadMediaFile(file: File, getAuthHeaders: HeadersFn): Promise<string> {
  const headers = await getAuthHeaders();
  const fd = new FormData();
  fd.append('file', file);
  const res = await fetch('/api/admin/upload', {
    method: 'POST',
    headers,
    body: fd,
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error || 'Upload failed');
  return json.fileUrl;
}

// ============================================================================
// 1. Homepage & Banners Panel
// ============================================================================
export function BannersPanel({
  banners,
  settings,
  getAuthHeaders,
  onReload,
}: {
  banners: Banner[];
  settings: WebsiteSettings | null;
  getAuthHeaders: HeadersFn;
  onReload: () => Promise<void>;
}) {
  const [homeForm, setHomeForm] = useState({
    aboutHeading: settings?.aboutHeading || '',
    aboutHistory: settings?.aboutHistory || '',
    promoMessage: settings?.promoMessage || '',
  });
  const [savingHome, setSavingHome] = useState(false);

  const [editing, setEditing] = useState<Partial<Banner> | null>(null);
  const [savingBanner, setSavingBanner] = useState(false);
  const [uploading, setUploading] = useState(false);

  const handleSaveHomepage = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingHome(true);
    try {
      const headers = await getAuthHeaders();
      await fetch('/api/admin/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', ...headers },
        body: JSON.stringify(homeForm),
      });
      await onReload();
    } finally {
      setSavingHome(false);
    }
  };

  const handleSaveBanner = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setSavingBanner(true);
    try {
      const headers = await getAuthHeaders();
      const method = editing.id ? 'PUT' : 'POST';
      const url = editing.id ? `/api/admin/banners/${editing.id}` : '/api/admin/banners';
      await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json', ...headers },
        body: JSON.stringify(editing),
      });
      setEditing(null);
      await onReload();
    } finally {
      setSavingBanner(false);
    }
  };

  const handleDeleteBanner = async (id: number) => {
    const headers = await getAuthHeaders();
    await fetch(`/api/admin/banners/${id}`, { method: 'DELETE', headers });
    await onReload();
  };

  return (
    <div className="space-y-6">
      {/* Homepage Intro & Promo */}
      <form onSubmit={handleSaveHomepage} className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-bold text-slate-900">Homepage Introduction &amp; Promo Banner</h2>
          <button
            type="submit"
            disabled={savingHome}
            className="rounded-lg bg-[#1746A2] px-4 py-2 text-xs font-semibold text-white hover:bg-[#123884] disabled:opacity-50 cursor-pointer"
          >
            {savingHome ? 'Saving...' : 'Save Homepage Copy'}
          </button>
        </div>
        <div className="space-y-3">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Promotional Announcement Bar</label>
            <input
              type="text"
              value={homeForm.promoMessage}
              onChange={(e) => setHomeForm({ ...homeForm, promoMessage: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">About Section Heading</label>
            <input
              type="text"
              value={homeForm.aboutHeading}
              onChange={(e) => setHomeForm({ ...homeForm, aboutHeading: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Institute History &amp; Introduction</label>
            <textarea
              rows={3}
              value={homeForm.aboutHistory}
              onChange={(e) => setHomeForm({ ...homeForm, aboutHistory: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
        </div>
      </form>

      {/* Hero Banner Slides */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-bold text-slate-900">Hero Banner Slides ({banners.length})</h2>
          <button
            type="button"
            onClick={() =>
              setEditing({
                title: '',
                subtitle: '',
                badgeText: 'Admissions Open',
                imageUrl: '/assets/aistudio/01076474-a5f4-46f9-a74c-c9c49ba38cd6_3639f711.jfif',
                primaryCtaText: 'Apply Now',
                primaryCtaLink: '/admission',
                secondaryCtaText: 'Explore Courses',
                secondaryCtaLink: '/courses',
                displayOrder: banners.length + 1,
                isActive: true,
              })
            }
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#FF8A26] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#e87918] cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add Slide</span>
          </button>
        </div>

        {editing && (
          <form onSubmit={handleSaveBanner} className="rounded-xl border border-blue-200 bg-[#F5F8FF] p-5 space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Slide Title *</label>
                <input
                  required
                  type="text"
                  value={editing.title || ''}
                  onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Top Kicker Text</label>
                <input
                  type="text"
                  value={editing.badgeText || ''}
                  onChange={(e) => setEditing({ ...editing, badgeText: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                />
              </div>
              <div className="md:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">Subtitle *</label>
                <input
                  required
                  type="text"
                  value={editing.subtitle || ''}
                  onChange={(e) => setEditing({ ...editing, subtitle: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Image URL or Upload *</label>
                <div className="flex gap-2">
                  <input
                    required
                    type="text"
                    value={editing.imageUrl || ''}
                    onChange={(e) => setEditing({ ...editing, imageUrl: e.target.value })}
                    className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-mono"
                  />
                  <label className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold cursor-pointer hover:bg-slate-50">
                    {uploading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <FileUp className="h-3.5 w-3.5" />}
                    <span>Upload</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={async (e) => {
                        const f = e.target.files?.[0];
                        if (!f) return;
                        setUploading(true);
                        try {
                          const url = await uploadMediaFile(f, getAuthHeaders);
                          setEditing({ ...editing, imageUrl: url });
                        } finally {
                          setUploading(false);
                        }
                      }}
                    />
                  </label>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Order</label>
                  <input
                    type="number"
                    value={editing.displayOrder ?? 0}
                    onChange={(e) => setEditing({ ...editing, displayOrder: Number(e.target.value) })}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-mono"
                  />
                </div>
                <div className="flex items-end pb-2">
                  <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editing.isActive !== false}
                      onChange={(e) => setEditing({ ...editing, isActive: e.target.checked })}
                    />
                    <span>Active on Home</span>
                  </label>
                </div>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingBanner}
                className="rounded-lg bg-[#1746A2] px-4 py-2 text-xs font-semibold text-white cursor-pointer"
              >
                {savingBanner ? 'Saving...' : 'Save Slide'}
              </button>
            </div>
          </form>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {banners.map((b) => (
            <div key={b.id} className="rounded-xl border border-slate-200 overflow-hidden flex flex-col">
              <div className="aspect-[16/9] bg-slate-100 relative">
                <img src={b.imageUrl} alt={b.title} className="h-full w-full object-cover" />
              </div>
              <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                <div>
                  <div className="text-[11px] font-mono text-slate-500">
                    Order #{b.displayOrder} · {b.isActive ? 'Active' : 'Hidden'}
                  </div>
                  <div className="font-bold text-sm text-slate-900 mt-0.5">{b.title}</div>
                  <p className="text-xs text-slate-600 line-clamp-2 mt-1">{b.subtitle}</p>
                </div>
                <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-2">
                  <button
                    type="button"
                    onClick={() => setEditing(b)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#1746A2] hover:underline cursor-pointer"
                  >
                    <Edit3 className="h-3.5 w-3.5" /> Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteBanner(b.id)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-red-600 hover:underline cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Delete
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// 2. Courses & Syllabus Panel
// ============================================================================
export function CoursesPanel({
  courses,
  getAuthHeaders,
  onReload,
}: {
  courses: Course[];
  getAuthHeaders: HeadersFn;
  onReload: () => Promise<void>;
}) {
  const [editing, setEditing] = useState<Partial<Course> | null>(null);
  const [outcomesText, setOutcomesText] = useState('');
  const [syllabusText, setSyllabusText] = useState('');
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  const openEditor = (course?: Course) => {
    if (course) {
      setEditing(course);
      setOutcomesText((course.learningOutcomes || []).join('\n'));
      setSyllabusText(
        (course.syllabus || [])
          .map((m) => `${m.moduleTitle}: ${m.topics.join(', ')}`)
          .join('\n')
      );
    } else {
      setEditing({
        code: '',
        name: '',
        category: 'Computer Applications',
        duration: '6 Months',
        eligibility: '10th Pass',
        shortDescription: '',
        overview: '',
        certificationInfo: 'RGCSM Authorised Certification',
        feeAmount: 5000,
        admissionFeeAmount: 1000,
        imageUrl: '/assets/aistudio/01076474-a5f4-46f9-a74c-c9c49ba38cd6_3639f711.jfif',
        isFeatured: false,
        isAvailable: true,
        admissionOpen: true,
        displayOrder: courses.length + 1,
      });
      setOutcomesText('Practical Office & Software Fluency\nJob-Oriented Skill Certification');
      setSyllabusText('Module 1 - Fundamentals: Computer Concepts, Windows OS\nModule 2 - Core Tools: MS Word, Excel, PowerPoint');
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    try {
      const parsedOutcomes = outcomesText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean);

      const parsedSyllabus: SyllabusModule[] = syllabusText
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean)
        .map((line, idx) => {
          const [titlePart, topicsPart] = line.split(':');
          return {
            moduleOrder: idx + 1,
            moduleTitle: (titlePart || `Module ${idx + 1}`).trim(),
            topics: (topicsPart || '')
              .split(',')
              .map((t) => t.trim())
              .filter(Boolean),
          };
        });

      const headers = await getAuthHeaders();
      const method = editing.id ? 'PUT' : 'POST';
      const url = editing.id ? `/api/admin/courses/${editing.id}` : '/api/admin/courses';
      await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json', ...headers },
        body: JSON.stringify({
          ...editing,
          learningOutcomes: parsedOutcomes,
          syllabus: parsedSyllabus,
        }),
      });
      setEditing(null);
      await onReload();
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    const headers = await getAuthHeaders();
    const res = await fetch(`/api/admin/courses/${id}`, { method: 'DELETE', headers });
    if (!res.ok) {
      const json = await res.json();
      alert(json.error || 'Could not delete course');
      return;
    }
    await onReload();
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-lg font-bold text-slate-900">
          Manage Courses &amp; Availability ({courses.length})
        </h2>
        <button
          type="button"
          onClick={() => openEditor()}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#FF8A26] px-4 py-2 text-xs font-semibold text-white hover:bg-[#e87918] cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          <span>Add Course</span>
        </button>
      </div>

      {editing && (
        <form onSubmit={handleSave} className="rounded-xl border border-blue-200 bg-white p-6 space-y-4">
          <h3 className="font-display text-base font-bold text-[#1746A2]">
            {editing.id ? `Edit Course: ${editing.code}` : 'New Course'}
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Course Code *</label>
              <input
                required
                type="text"
                value={editing.code || ''}
                onChange={(e) => setEditing({ ...editing, code: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">Course Full Name *</label>
              <input
                required
                type="text"
                value={editing.name || ''}
                onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Category *</label>
              <select
                value={editing.category || 'Computer Applications'}
                onChange={(e) => setEditing({ ...editing, category: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
              >
                <option value="Professional Diploma Courses">Professional Diploma Courses</option>
                <option value="Computer Applications">Computer Applications</option>
                <option value="Accounting">Accounting</option>
                <option value="Office Automation">Office Automation</option>
                <option value="Programming">Programming</option>
                <option value="Artificial Intelligence and Emerging Technologies">
                  Artificial Intelligence and Emerging Technologies
                </option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Duration *</label>
              <input
                required
                type="text"
                value={editing.duration || ''}
                onChange={(e) => setEditing({ ...editing, duration: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Eligibility *</label>
              <input
                required
                type="text"
                value={editing.eligibility || ''}
                onChange={(e) => setEditing({ ...editing, eligibility: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Total Fee (INR) *</label>
              <input
                required
                type="number"
                value={editing.feeAmount ?? 0}
                onChange={(e) => setEditing({ ...editing, feeAmount: Number(e.target.value) })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Admission Fee (INR) *</label>
              <input
                required
                type="number"
                value={editing.admissionFeeAmount ?? 0}
                onChange={(e) => setEditing({ ...editing, admissionFeeAmount: Number(e.target.value) })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Image URL or Upload</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={editing.imageUrl || ''}
                  onChange={(e) => setEditing({ ...editing, imageUrl: e.target.value })}
                  className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-xs font-mono"
                />
                <label className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-2.5 py-2 text-xs font-semibold cursor-pointer hover:bg-slate-50">
                  {uploading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <FileUp className="h-3.5 w-3.5" />}
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={async (e) => {
                      const f = e.target.files?.[0];
                      if (!f) return;
                      setUploading(true);
                      try {
                        const url = await uploadMediaFile(f, getAuthHeaders);
                        setEditing({ ...editing, imageUrl: url });
                      } finally {
                        setUploading(false);
                      }
                    }}
                  />
                </label>
              </div>
            </div>
            <div className="sm:col-span-2 lg:col-span-3">
              <label className="block text-xs font-semibold text-slate-700 mb-1">Short Description *</label>
              <input
                required
                type="text"
                value={editing.shortDescription || ''}
                onChange={(e) => setEditing({ ...editing, shortDescription: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div className="sm:col-span-2 lg:col-span-3">
              <label className="block text-xs font-semibold text-slate-700 mb-1">Detailed Overview</label>
              <textarea
                rows={2}
                value={editing.overview || ''}
                onChange={(e) => setEditing({ ...editing, overview: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div className="sm:col-span-1 lg:col-span-1">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Learning Outcomes (one per line)
              </label>
              <textarea
                rows={4}
                value={outcomesText}
                onChange={(e) => setOutcomesText(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
              />
            </div>
            <div className="sm:col-span-1 lg:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Syllabus Modules (`Module Title: topic 1, topic 2` per line)
              </label>
              <textarea
                rows={4}
                value={syllabusText}
                onChange={(e) => setSyllabusText(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-mono"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-6 pt-1 text-xs font-semibold text-slate-700">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={editing.isAvailable !== false}
                onChange={(e) => setEditing({ ...editing, isAvailable: e.target.checked })}
              />
              <span>Verified &amp; Available on Website</span>
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={editing.admissionOpen !== false}
                onChange={(e) => setEditing({ ...editing, admissionOpen: e.target.checked })}
              />
              <span>Online Admission Open</span>
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(editing.isFeatured)}
                onChange={(e) => setEditing({ ...editing, isFeatured: e.target.checked })}
              />
              <span>Featured on Homepage</span>
            </label>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-[#1746A2] px-5 py-2 text-xs font-semibold text-white cursor-pointer"
            >
              {saving ? 'Saving...' : 'Save Course'}
            </button>
          </div>
        </form>
      )}

      <div className="rounded-xl border border-slate-200 bg-white overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
            <tr>
              <th className="px-4 py-3 font-semibold">Code</th>
              <th className="px-4 py-3 font-semibold">Course Name</th>
              <th className="px-4 py-3 font-semibold">Duration</th>
              <th className="px-4 py-3 font-semibold text-right">Fee</th>
              <th className="px-4 py-3 font-semibold">Status</th>
              <th className="px-4 py-3 font-semibold text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {courses.map((c) => (
              <tr key={c.id} className="hover:bg-slate-50/70">
                <td className="px-4 py-3 font-mono font-semibold text-[#1746A2]">{c.code}</td>
                <td className="px-4 py-3 font-medium text-slate-900">{c.name}</td>
                <td className="px-4 py-3 text-slate-600">{c.duration}</td>
                <td className="px-4 py-3 font-mono font-bold text-right tabular-nums">
                  ₹{c.feeAmount.toLocaleString('en-IN')}
                </td>
                <td className="px-4 py-3 text-slate-600">
                  {c.isAvailable ? 'Published' : 'Hidden'} · {c.admissionOpen ? 'Open' : 'Closed'}
                  {c.isFeatured ? ' · Featured' : ''}
                </td>
                <td className="px-4 py-3 text-right space-x-3 whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => openEditor(c)}
                    className="text-[#1746A2] font-semibold hover:underline cursor-pointer"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(c.id)}
                    className="text-red-600 font-semibold hover:underline cursor-pointer"
                  >
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ============================================================================
// 3. Gallery Panel (with Multi-Image Upload & Category Creation)
// ============================================================================
export function GalleryPanel({
  categories,
  items,
  getAuthHeaders,
  onReload,
}: {
  categories: GalleryCategory[];
  items: GalleryItem[];
  getAuthHeaders: HeadersFn;
  onReload: () => Promise<void>;
}) {
  const [newCatName, setNewCatName] = useState('');
  const [uploadCatId, setUploadCatId] = useState<number>(categories[0]?.id || 1);
  const [titlePrefix, setTitlePrefix] = useState('Institute Campus Photo');
  const [caption, setCaption] = useState('Vedanta Academy Badarpur');
  const [uploading, setUploading] = useState(false);

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatName.trim()) return;
    const headers = await getAuthHeaders();
    await fetch('/api/admin/gallery-categories', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...headers },
      body: JSON.stringify({ name: newCatName.trim(), displayOrder: categories.length + 1 }),
    });
    setNewCatName('');
    await onReload();
  };

  const handleMultiUpload = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setUploading(true);
    try {
      const headers = await getAuthHeaders();
      for (let i = 0; i < files.length; i++) {
        const f = files[i];
        const url = await uploadMediaFile(f, getAuthHeaders);
        await fetch('/api/admin/gallery', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', ...headers },
          body: JSON.stringify({
            categoryId: uploadCatId || categories[0]?.id,
            title: files.length > 1 ? `${titlePrefix} (${i + 1})` : titlePrefix,
            caption,
            imageUrl: url,
            displayOrder: items.length + i + 1,
            isFeatured: true,
          }),
        });
      }
      await onReload();
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (id: number) => {
    const headers = await getAuthHeaders();
    await fetch(`/api/admin/gallery/${id}`, { method: 'DELETE', headers });
    await onReload();
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <form onSubmit={handleAddCategory} className="lg:col-span-4 rounded-xl border border-slate-200 bg-white p-5 space-y-3">
          <h3 className="font-display text-sm font-bold text-slate-900">Create Gallery Category</h3>
          <div className="flex gap-2">
            <input
              type="text"
              placeholder="Category name..."
              value={newCatName}
              onChange={(e) => setNewCatName(e.target.value)}
              className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-xs"
            />
            <button
              type="submit"
              className="rounded-lg bg-[#1746A2] px-3 py-2 text-xs font-semibold text-white cursor-pointer"
            >
              Add
            </button>
          </div>
        </form>

        <div className="lg:col-span-8 rounded-xl border border-slate-200 bg-white p-5 space-y-3">
          <h3 className="font-display text-sm font-bold text-slate-900">Upload Gallery Photographs (Multiple Supported)</h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <select
              value={uploadCatId}
              onChange={(e) => setUploadCatId(Number(e.target.value))}
              className="rounded-lg border border-slate-300 px-3 py-2 text-xs bg-white"
            >
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            <input
              type="text"
              placeholder="Title"
              value={titlePrefix}
              onChange={(e) => setTitlePrefix(e.target.value)}
              className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
            />
            <input
              type="text"
              placeholder="Caption"
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
            />
          </div>
          <label className="inline-flex items-center gap-2 rounded-lg bg-[#FF8A26] px-4 py-2 text-xs font-semibold text-white hover:bg-[#e87918] cursor-pointer">
            {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <ImagePlus className="h-4 w-4" />}
            <span>{uploading ? 'Uploading Photos...' : 'Select & Upload Photos'}</span>
            <input
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              onChange={(e) => handleMultiUpload(e.target.files)}
            />
          </label>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
        {items.map((item) => {
          const catName = categories.find((c) => c.id === item.categoryId)?.name || 'General';
          return (
            <div key={item.id} className="rounded-xl border border-slate-200 bg-white overflow-hidden flex flex-col">
              <div className="aspect-[4/3] bg-slate-100">
                <img src={item.imageUrl} alt={item.title} className="h-full w-full object-cover" />
              </div>
              <div className="p-3 flex-1 flex flex-col justify-between space-y-2">
                <div>
                  <div className="text-[11px] font-medium text-[#1746A2]">{catName}</div>
                  <div className="text-xs font-bold text-slate-900 line-clamp-1">{item.title}</div>
                </div>
                <button
                  type="button"
                  onClick={() => handleDelete(item.id)}
                  className="text-left text-[11px] font-semibold text-red-600 hover:underline cursor-pointer"
                >
                  Delete Photo
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ============================================================================
// 4. Notices Panel
// ============================================================================
export function NoticesPanel({
  notices,
  getAuthHeaders,
  onReload,
}: {
  notices: Notice[];
  getAuthHeaders: HeadersFn;
  onReload: () => Promise<void>;
}) {
  const [editing, setEditing] = useState<Partial<Notice> | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploadingPdf, setUploadingPdf] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    try {
      const headers = await getAuthHeaders();
      const method = editing.id ? 'PUT' : 'POST';
      const url = editing.id ? `/api/admin/notices/${editing.id}` : '/api/admin/notices';
      await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json', ...headers },
        body: JSON.stringify(editing),
      });
      setEditing(null);
      await onReload();
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    const headers = await getAuthHeaders();
    await fetch(`/api/admin/notices/${id}`, { method: 'DELETE', headers });
    await onReload();
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-lg font-bold text-slate-900">Notices &amp; Announcements ({notices.length})</h2>
        <button
          type="button"
          onClick={() =>
            setEditing({
              title: '',
              category: 'Admission Notices',
              summary: '',
              content: '',
              publishDate: new Date().toISOString().slice(0, 10),
              expiryDate: '',
              isPinned: false,
              isActive: true,
            })
          }
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#FF8A26] px-4 py-2 text-xs font-semibold text-white cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          <span>Publish Notice</span>
        </button>
      </div>

      {editing && (
        <form onSubmit={handleSave} className="rounded-xl border border-blue-200 bg-white p-6 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">Notice Title *</label>
              <input
                required
                type="text"
                value={editing.title || ''}
                onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Category *</label>
              <select
                value={editing.category || 'Admission Notices'}
                onChange={(e) => setEditing({ ...editing, category: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
              >
                <option value="Admission Notices">Admission Notices</option>
                <option value="Examination Notices">Examination Notices</option>
                <option value="Holiday Notices">Holiday Notices</option>
                <option value="Result Announcements">Result Announcements</option>
                <option value="Events">Events</option>
                <option value="General Announcements">General Announcements</option>
              </select>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Publish Date</label>
                <input
                  type="date"
                  value={editing.publishDate || ''}
                  onChange={(e) => setEditing({ ...editing, publishDate: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Expiry Date</label>
                <input
                  type="date"
                  value={editing.expiryDate || ''}
                  onChange={(e) => setEditing({ ...editing, expiryDate: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-mono"
                />
              </div>
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">Short Summary *</label>
              <input
                required
                type="text"
                value={editing.summary || ''}
                onChange={(e) => setEditing({ ...editing, summary: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">Full Notice Details</label>
              <textarea
                rows={3}
                value={editing.content || ''}
                onChange={(e) => setEditing({ ...editing, content: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Attach PDF Notice (Optional)</label>
              <label className="inline-flex items-center gap-2 rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold cursor-pointer hover:bg-slate-50">
                {uploadingPdf ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <FileUp className="h-3.5 w-3.5" />}
                <span>{editing.pdfName || 'Upload PDF'}</span>
                <input
                  type="file"
                  accept="application/pdf"
                  className="hidden"
                  onChange={async (e) => {
                    const f = e.target.files?.[0];
                    if (!f) return;
                    setUploadingPdf(true);
                    try {
                      const url = await uploadMediaFile(f, getAuthHeaders);
                      setEditing({ ...editing, pdfUrl: url, pdfName: f.name });
                    } finally {
                      setUploadingPdf(false);
                    }
                  }}
                />
              </label>
            </div>
            <div className="flex items-center gap-5 text-xs font-semibold">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(editing.isPinned)}
                  onChange={(e) => setEditing({ ...editing, isPinned: e.target.checked })}
                />
                <span>Pin to Top</span>
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={editing.isActive !== false}
                  onChange={(e) => setEditing({ ...editing, isActive: e.target.checked })}
                />
                <span>Active</span>
              </label>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-[#1746A2] px-4 py-2 text-xs font-semibold text-white cursor-pointer"
            >
              {saving ? 'Saving...' : 'Save Notice'}
            </button>
          </div>
        </form>
      )}

      <div className="space-y-3">
        {notices.map((n) => (
          <div key={n.id} className="rounded-xl border border-slate-200 bg-white p-4 flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-xs text-slate-500">
                {n.isPinned && <Pin className="h-3.5 w-3.5 text-[#FF8A26]" />}
                <span className="font-semibold text-[#1746A2]">{n.category}</span>
                <span>·</span>
                <span className="font-mono">{n.publishDate}</span>
                <span>·</span>
                <span>{n.isActive ? 'Published' : 'Draft'}</span>
              </div>
              <div className="font-bold text-sm text-slate-900">{n.title}</div>
            </div>
            <div className="flex items-center gap-3 text-xs font-semibold">
              <button type="button" onClick={() => setEditing(n)} className="text-[#1746A2] hover:underline cursor-pointer">
                Edit
              </button>
              <button type="button" onClick={() => handleDelete(n.id)} className="text-red-600 hover:underline cursor-pointer">
                Delete
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ============================================================================
// 5. Testimonials Panel
// ============================================================================
export function TestimonialsPanel({
  testimonials,
  getAuthHeaders,
  onReload,
}: {
  testimonials: Testimonial[];
  getAuthHeaders: HeadersFn;
  onReload: () => Promise<void>;
}) {
  const [editing, setEditing] = useState<Partial<Testimonial> | null>(null);
  const [saving, setSaving] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    try {
      const headers = await getAuthHeaders();
      const method = editing.id ? 'PUT' : 'POST';
      const url = editing.id ? `/api/admin/testimonials/${editing.id}` : '/api/admin/testimonials';
      await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json', ...headers },
        body: JSON.stringify(editing),
      });
      setEditing(null);
      await onReload();
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    const headers = await getAuthHeaders();
    await fetch(`/api/admin/testimonials/${id}`, { method: 'DELETE', headers });
    await onReload();
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-lg font-bold text-slate-900">Student Testimonials ({testimonials.length})</h2>
        <button
          type="button"
          onClick={() =>
            setEditing({
              studentName: '',
              courseName: 'ADCA',
              batchYear: '2026',
              currentRole: 'RGCSM Certified Graduate',
              quote: '',
              photoUrl: '/assets/aistudio/4_801e651f.jfif',
              isActive: true,
              displayOrder: testimonials.length + 1,
            })
          }
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#FF8A26] px-4 py-2 text-xs font-semibold text-white cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          <span>Add Testimonial</span>
        </button>
      </div>

      {editing && (
        <form onSubmit={handleSave} className="rounded-xl border border-blue-200 bg-white p-6 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Student Name *</label>
              <input
                required
                type="text"
                value={editing.studentName || ''}
                onChange={(e) => setEditing({ ...editing, studentName: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Course &amp; Batch</label>
              <input
                type="text"
                value={editing.courseName || ''}
                onChange={(e) => setEditing({ ...editing, courseName: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Current Role / Outcome</label>
              <input
                type="text"
                value={editing.currentRole || ''}
                onChange={(e) => setEditing({ ...editing, currentRole: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Photo URL</label>
              <input
                type="text"
                value={editing.photoUrl || ''}
                onChange={(e) => setEditing({ ...editing, photoUrl: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-mono"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">Quote *</label>
              <textarea
                required
                rows={3}
                value={editing.quote || ''}
                onChange={(e) => setEditing({ ...editing, quote: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-[#1746A2] px-4 py-2 text-xs font-semibold text-white cursor-pointer"
            >
              {saving ? 'Saving...' : 'Save'}
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {testimonials.map((t) => (
          <div key={t.id} className="rounded-xl border border-slate-200 bg-white p-4 space-y-2">
            <div className="flex items-center justify-between">
              <div className="font-bold text-sm text-slate-900">
                {t.studentName} <span className="text-xs font-normal text-slate-500">· {t.courseName}</span>
              </div>
              <div className="flex gap-2 text-xs font-semibold">
                <button type="button" onClick={() => setEditing(t)} className="text-[#1746A2] hover:underline cursor-pointer">
                  Edit
                </button>
                <button type="button" onClick={() => handleDelete(t.id)} className="text-red-600 hover:underline cursor-pointer">
                  Delete
                </button>
              </div>
            </div>
            <p className="text-xs text-slate-600">&ldquo;{t.quote}&rdquo;</p>
          </div>
        ))}
      </div>
    </div>
  );
}
