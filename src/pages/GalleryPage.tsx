import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';

export function GalleryPage() {
  const { data } = useApp();
  const [selectedSlug, setSelectedSlug] = useState<string>('all');
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);

  const categories = data?.galleryCategories || [];
  const items = data?.gallery || [];

  const filtered = useMemo(() => {
    if (selectedSlug === 'all') return items;
    const cat = categories.find((c) => c.slug === selectedSlug);
    if (!cat) return items;
    return items.filter((item) => item.categoryId === cat.id);
  }, [items, categories, selectedSlug]);

  const activePhoto = lightboxIdx !== null ? filtered[lightboxIdx] : null;

  return (
    <div className="bg-[#F5F8FF] pb-20">
      <section className="bg-[#0F172A] text-white py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-2">
          <div className="text-xs font-semibold uppercase tracking-widest text-[#12BFEA]">
            Campus &amp; Activities
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight">
            Vedanta Academy Photo Gallery
          </h1>
          <p className="text-sm text-slate-300 max-w-2xl">
            Glimpses of computer lab sessions, RGCSM certificate distributions, faculty mentorship, and student batches at Badarpur.
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 mt-8 space-y-6">
        {/* Category Filter Bar */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setSelectedSlug('all');
              setLightboxIdx(null);
            }}
            className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer ${
              selectedSlug === 'all'
                ? 'bg-[#1746A2] text-white'
                : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            All Photos ({items.length})
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => {
                setSelectedSlug(cat.slug);
                setLightboxIdx(null);
              }}
              className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                selectedSlug === cat.slug
                  ? 'bg-[#1746A2] text-white'
                  : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>

        {/* Photo Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((item, idx) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setLightboxIdx(idx)}
              className="group text-left rounded-2xl border border-slate-200 bg-white overflow-hidden hover:border-[#1746A2]/50 transition-colors cursor-pointer"
            >
              <div className="aspect-[4/3] overflow-hidden bg-slate-100">
                <img
                  src={item.imageUrl}
                  alt={item.title}
                  className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
              </div>
              <div className="p-4 space-y-1">
                <h2 className="font-display text-sm font-bold text-slate-900 line-clamp-1">
                  {item.title}
                </h2>
                <p className="text-xs text-slate-600 line-clamp-2">{item.caption}</p>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Lightbox Modal */}
      {activePhoto && lightboxIdx !== null && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4">
          <button
            type="button"
            onClick={() => setLightboxIdx(null)}
            aria-label="Close lightbox"
            className="absolute top-4 right-4 rounded-full bg-white/15 p-2.5 text-white hover:bg-white/25 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>

          {filtered.length > 1 && (
            <>
              <button
                type="button"
                onClick={() =>
                  setLightboxIdx((lightboxIdx - 1 + filtered.length) % filtered.length)
                }
                aria-label="Previous photo"
                className="absolute left-4 rounded-full bg-white/15 p-2.5 text-white hover:bg-white/25 cursor-pointer"
              >
                <ChevronLeft className="h-6 w-6" />
              </button>
              <button
                type="button"
                onClick={() => setLightboxIdx((lightboxIdx + 1) % filtered.length)}
                aria-label="Next photo"
                className="absolute right-4 rounded-full bg-white/15 p-2.5 text-white hover:bg-white/25 cursor-pointer"
              >
                <ChevronRight className="h-6 w-6" />
              </button>
            </>
          )}

          <div className="max-w-4xl w-full space-y-3 text-center">
            <img
              src={activePhoto.imageUrl}
              alt={activePhoto.title}
              className="mx-auto max-h-[78vh] rounded-xl object-contain"
            />
            <div className="text-white">
              <h3 className="font-display text-base font-bold">{activePhoto.title}</h3>
              <p className="text-xs text-slate-300 mt-0.5">{activePhoto.caption}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
