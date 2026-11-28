import React, { useMemo, useState } from 'react';
import { Calendar, FileDown, Pin, Share2 } from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';

const NOTICE_CATEGORIES = [
  'All Notices',
  'Admission Notices',
  'Examination Notices',
  'Holiday Notices',
  'Result Announcements',
  'Events',
  'General Announcements',
];

export function NoticesPage() {
  const { data } = useApp();
  const [selectedCat, setSelectedCat] = useState('All Notices');
  const [copiedId, setCopiedId] = useState<number | null>(null);

  const notices = data?.notices || [];

  const filtered = useMemo(() => {
    if (selectedCat === 'All Notices') return notices;
    return notices.filter((n) => n.category === selectedCat);
  }, [notices, selectedCat]);

  const handleShare = async (id: number, title: string) => {
    const text = `${title} — Vedanta Academy Badarpur`;
    if (navigator.share) {
      try {
        await navigator.share({ title, text, url: window.location.href });
        return;
      } catch {
        // fallback
      }
    }
    await navigator.clipboard.writeText(`${text} (${window.location.href})`);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <div className="bg-[#F5F8FF] pb-20">
      <section className="bg-[#0F172A] text-white py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-2">
          <div className="text-xs font-semibold uppercase tracking-widest text-[#FF8A26]">
            Official Notice Board
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight">
            Notices &amp; Announcements
          </h1>
          <p className="text-sm text-slate-300 max-w-2xl">
            Stay updated on admissions, RGCSM examination schedules, results, holidays, and institute events.
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 mt-8 space-y-6">
        <div className="flex flex-wrap items-center gap-2">
          {NOTICE_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCat(cat)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                selectedCat === cat
                  ? 'bg-[#1746A2] text-white'
                  : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="space-y-4">
          {filtered.map((notice) => (
            <article
              key={notice.id}
              className="rounded-2xl border border-slate-200 bg-white p-6 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                <div className="flex items-center gap-2">
                  {notice.isPinned && <Pin className="h-3.5 w-3.5 text-[#FF8A26]" />}
                  <span className="font-semibold text-[#1746A2]">{notice.category}</span>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                    <Calendar className="h-3.5 w-3.5" />
                    {notice.publishDate}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => handleShare(notice.id, notice.title)}
                  className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-[#1746A2] cursor-pointer"
                >
                  <Share2 className="h-3.5 w-3.5" />
                  <span>{copiedId === notice.id ? 'Copied' : 'Share'}</span>
                </button>
              </div>

              <h2 className="font-display text-xl font-bold text-slate-900">{notice.title}</h2>
              <p className="text-sm text-slate-600 leading-relaxed">{notice.content || notice.summary}</p>

              {notice.pdfUrl && (
                <div className="pt-2">
                  <a
                    href={notice.pdfUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-[#F5F8FF] px-4 py-2 text-xs font-semibold text-[#1746A2] hover:bg-blue-50 transition-colors"
                  >
                    <FileDown className="h-4 w-4" />
                    <span>Download PDF ({notice.pdfName || 'Notice'})</span>
                  </a>
                </div>
              )}
            </article>
          ))}

          {filtered.length === 0 && (
            <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
              No notices found in this category.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
