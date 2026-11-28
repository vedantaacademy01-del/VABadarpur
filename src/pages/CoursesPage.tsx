import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Search } from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';

const CATEGORIES = [
  'All Courses',
  'Professional Diploma Courses',
  'Computer Applications',
  'Accounting',
  'Office Automation',
  'Programming',
  'Artificial Intelligence and Emerging Technologies',
];

export function CoursesPage() {
  const { data } = useApp();
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All Courses');

  const courses = data?.courses || [];

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return courses.filter((c) => {
      const catOk = selectedCategory === 'All Courses' || c.category === selectedCategory;
      const textOk =
        !q ||
        c.name.toLowerCase().includes(q) ||
        c.code.toLowerCase().includes(q) ||
        c.shortDescription.toLowerCase().includes(q) ||
        c.category.toLowerCase().includes(q);
      return catOk && textOk;
    });
  }, [courses, search, selectedCategory]);

  return (
    <div className="bg-[#F5F8FF] pb-20">
      {/* Header Banner */}
      <section className="relative bg-[#0F172A] text-white overflow-hidden">
        <img
          src="/assets/aistudio/131c3de4-cb93-4476-bbb6-fe3bf696a291_def59aa9.jfif"
          alt="RGCSM Certified Courses at Vedanta Academy Badarpur"
          className="absolute inset-0 h-full w-full object-cover opacity-30"
        />
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-14 sm:py-16">
          <div className="max-w-2xl space-y-2.5">
            <div className="text-xs font-semibold uppercase tracking-widest text-[#12BFEA]">
              RGCSM Authorised Course Catalogue
            </div>
            <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight">
              Computer &amp; Professional Courses in Badarpur
            </h1>
            <p className="text-sm sm:text-base text-slate-200">
              Explore diploma, accounting, programming, and AI programmes available at Vedanta Academy Badarpur.
            </p>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 mt-8 space-y-6">
        {/* Search & Category Controls */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search ADCA, DOAP, PGDCA, Tally, Python..."
                className="w-full rounded-xl border border-slate-200 bg-[#F5F8FF] pl-10 pr-4 py-2.5 text-sm focus:border-[#1746A2] focus:bg-white focus:outline-none"
              />
            </div>
            <div className="text-xs font-medium text-slate-500 tabular-nums">
              Showing {filtered.length} of {courses.length} active programmes
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  selectedCategory === cat
                    ? 'bg-[#1746A2] text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Courses Grid */}
        {filtered.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center space-y-3">
            <p className="text-slate-600 font-medium">No courses matched your filter criteria.</p>
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setSelectedCategory('All Courses');
              }}
              className="rounded-xl bg-[#1746A2] px-4 py-2 text-xs font-semibold text-white"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filtered.map((course) => (
              <article
                key={course.id}
                className="flex flex-col rounded-2xl border border-slate-200 bg-white overflow-hidden hover:border-[#1746A2]/50 transition-colors"
              >
                <div className="aspect-[16/10] w-full overflow-hidden bg-slate-100">
                  <img
                    src={course.imageUrl}
                    alt={course.name}
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="flex-1 p-5 flex flex-col justify-between space-y-4">
                  <div className="space-y-2">
                    <div className="flex items-center gap-2 text-xs text-slate-500 font-medium">
                      <span className="font-mono font-semibold text-[#1746A2]">{course.code}</span>
                      <span aria-hidden="true">·</span>
                      <span>{course.duration}</span>
                      <span aria-hidden="true">·</span>
                      <span className="truncate">{course.category}</span>
                    </div>
                    <h2 className="font-display text-lg font-bold text-slate-900 leading-snug">
                      {course.name}
                    </h2>
                    <p className="text-xs text-slate-500">Eligibility: {course.eligibility}</p>
                    <p className="text-sm text-slate-600 line-clamp-2">{course.shortDescription}</p>
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                    <div>
                      <div className="text-[11px] text-slate-500">
                        {course.admissionOpen ? 'Admissions Open' : 'Admissions Closed'}
                      </div>
                      <div className="font-mono text-base font-bold text-slate-900 tabular-nums">
                        ₹{course.feeAmount.toLocaleString('en-IN')}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Link
                        to={`/courses/${course.slug}`}
                        className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap"
                      >
                        Syllabus
                      </Link>
                      {course.admissionOpen && (
                        <Link
                          to={`/admission?course=${course.id}`}
                          className="inline-flex items-center gap-1 rounded-xl bg-[#FF8A26] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#e87918] transition-colors whitespace-nowrap"
                        >
                          <span>Apply</span>
                          <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                      )}
                    </div>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
