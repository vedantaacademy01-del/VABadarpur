import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  BookOpen,
  Briefcase,
  ChevronLeft,
  ChevronRight,
  Cpu,
  GraduationCap,
  Laptop,
  Pin,
  Quote,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';

export function HomePage() {
  const { data } = useApp();
  const [slideIdx, setSlideIdx] = useState(0);

  const banners = data?.banners || [];
  const featuredCourses = (data?.courses || []).filter((c) => c.isFeatured).slice(0, 6);
  const latestNotices = (data?.notices || []).slice(0, 4);
  const galleryPreview = (data?.gallery || []).slice(0, 6);
  const testimonials = data?.testimonials || [];
  const settings = data?.settings;
  const activeSocials = (data?.socialLinks || []).filter((s) => s.isActive && s.url);

  useEffect(() => {
    if (banners.length <= 1) return;
    const timer = setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % banners.length);
    }, 6000);
    return () => clearInterval(timer);
  }, [banners.length]);

  const currentBanner = banners[slideIdx] || {
    title: 'Build Your Future with Digital Skills',
    subtitle: 'Learn Computer Applications, Programming, Accounting and Artificial Intelligence.',
    badgeText: 'Admissions Open · Session 2026–27',
    imageUrl: '/assets/aistudio/01076474-a5f4-46f9-a74c-c9c49ba38cd6_3639f711.jfif',
    primaryCtaText: 'Apply Online',
    primaryCtaLink: '/admission',
    secondaryCtaText: 'Explore Courses',
    secondaryCtaLink: '/courses',
  };

  const whyChooseItems = [
    {
      icon: Award,
      title: 'Established in 2009',
      desc: 'Over 17 years of trusted academic excellence in Badarpur and Barak Valley.',
    },
    {
      icon: ShieldCheck,
      title: 'Authorised RGCSM Study Partner',
      desc: 'Recognised center of Rajeev Gandhi Computer Saksharta Mission, Kota (Govt. of India Authorised).',
    },
    {
      icon: Users,
      title: '2,500+ Students Trained',
      desc: 'Alumni successfully working across government offices, banks, and private enterprises.',
    },
    {
      icon: Laptop,
      title: 'Practical Computer Training',
      desc: 'Dedicated one-student-one-PC lab sessions focused on real-world software fluency.',
    },
    {
      icon: GraduationCap,
      title: 'Experienced Instructors',
      desc: 'Supportive faculty guiding every learner through fundamentals, accounting, and coding.',
    },
    {
      icon: Briefcase,
      title: 'Career-Oriented Courses',
      desc: 'Job-ready diplomas in Office Automation, Tally GST, DTP, Python, PHP, and AI.',
    },
  ];

  return (
    <div>
      {/* Promotional Notice Ticker */}
      {settings?.promoMessage && (
        <div className="bg-gradient-to-r from-[#1746A2] via-[#7038B5] to-[#1746A2] text-white text-xs sm:text-sm py-2 px-4 text-center font-medium">
          <span>{settings.promoMessage}</span>
        </div>
      )}

      {/* Hero Rotating Banner */}
      <section className="relative overflow-hidden bg-[#0F172A] text-white">
        <div className="relative min-h-[480px] lg:min-h-[560px] flex items-center">
          <img
            src={currentBanner.imageUrl}
            alt={currentBanner.title}
            className="absolute inset-0 h-full w-full object-cover object-center transition-opacity duration-500"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#0F172A]/92 via-[#0F172A]/75 to-[#1746A2]/45" />

          <div className="relative z-10 mx-auto max-w-7xl w-full px-4 sm:px-6 lg:px-8 py-16 lg:py-24">
            <div className="max-w-2xl space-y-6">
              <div className="text-xs font-semibold uppercase tracking-widest text-[#12BFEA]">
                {currentBanner.badgeText}
              </div>
              <h1 className="font-display text-4xl sm:text-5xl lg:text-[3.5rem] font-bold leading-[1.1] tracking-tight text-balance">
                {currentBanner.title}
              </h1>
              <p className="text-base sm:text-lg text-slate-200 leading-relaxed max-w-xl">
                {currentBanner.subtitle}
              </p>
              <div className="flex flex-wrap items-center gap-4 pt-2">
                <Link
                  to={currentBanner.primaryCtaLink || '/admission'}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#FF8A26] px-6 py-3 text-sm font-semibold text-white hover:bg-[#e87918] transition-colors shadow-md whitespace-nowrap"
                >
                  <span>{currentBanner.primaryCtaText || 'Apply Online'}</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  to={currentBanner.secondaryCtaLink || '/courses'}
                  className="inline-flex items-center gap-2 rounded-xl border border-white/30 bg-white/10 px-6 py-3 text-sm font-semibold text-white hover:bg-white/20 transition-colors backdrop-blur-sm whitespace-nowrap"
                >
                  <span>{currentBanner.secondaryCtaText || 'Explore Courses'}</span>
                </Link>
              </div>
            </div>
          </div>

          {banners.length > 1 && (
            <>
              <button
                type="button"
                onClick={() => setSlideIdx((prev) => (prev - 1 + banners.length) % banners.length)}
                aria-label="Previous slide"
                className="hidden md:flex absolute left-4 top-1/2 -translate-y-1/2 z-10 h-10 w-10 items-center justify-center rounded-full bg-black/35 text-white hover:bg-black/60 transition-colors cursor-pointer"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={() => setSlideIdx((prev) => (prev + 1) % banners.length)}
                aria-label="Next slide"
                className="hidden md:flex absolute right-4 top-1/2 -translate-y-1/2 z-10 h-10 w-10 items-center justify-center rounded-full bg-black/35 text-white hover:bg-black/60 transition-colors cursor-pointer"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
              <div className="absolute bottom-5 left-1/2 -translate-x-1/2 z-10 flex items-center gap-2">
                {banners.map((b, idx) => (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => setSlideIdx(idx)}
                    aria-label={`Go to slide ${idx + 1}`}
                    className={`h-2 rounded-full transition-all cursor-pointer ${
                      idx === slideIdx ? 'w-7 bg-[#FF8A26]' : 'w-2 bg-white/50 hover:bg-white/80'
                    }`}
                  />
                ))}
              </div>
            </>
          )}
        </div>
      </section>

      {/* Achievements Strip (Full-Width 4-Column Row Below Hero) */}
      <section className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 grid grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="space-y-1">
            <div className="font-mono text-2xl sm:text-3xl font-bold text-[#1746A2] tabular-nums">
              2009
            </div>
            <div className="text-xs sm:text-sm font-medium text-slate-600">
              Year Established in Badarpur
            </div>
          </div>
          <div className="space-y-1">
            <div className="font-mono text-2xl sm:text-3xl font-bold text-[#7038B5] tabular-nums">
              2,500+
            </div>
            <div className="text-xs sm:text-sm font-medium text-slate-600">
              Students Successfully Trained
            </div>
          </div>
          <div className="space-y-1">
            <div className="font-display text-xl sm:text-2xl font-bold text-slate-900">
              RGCSM Partner
            </div>
            <div className="text-xs sm:text-sm font-medium text-slate-600">
              Authorised Study Center, Kota
            </div>
          </div>
          <div className="space-y-1">
            <div className="font-mono text-2xl sm:text-3xl font-bold text-[#FF8A26] tabular-nums">
              14+
            </div>
            <div className="text-xs sm:text-sm font-medium text-slate-600">
              Diploma & Job-Ready Courses
            </div>
          </div>
        </div>
      </section>

      {/* About Vedanta Academy + RGCSM Affiliation */}
      <section className="py-16 lg:py-20 bg-[#F5F8FF]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center space-y-5">
            <div className="text-xs font-semibold uppercase tracking-widest text-[#1746A2]">
              About Vedanta Academy Badarpur
            </div>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-slate-900 tracking-tight text-balance">
              {settings?.aboutHeading || 'Quality Computer Education & Skill Development Since 2009'}
            </h2>
            <p className="text-slate-600 leading-relaxed">
              {settings?.aboutHistory}
            </p>
            <div className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-4">
              <img
                src={settings?.rgcsmLogoUrl || '/assets/aistudio/logo_7207ef08.jpg'}
                alt="RGCSM Skills Kota Logo"
                className="h-14 w-14 rounded-lg object-contain border border-slate-100 p-1 shrink-0"
              />
              <div>
                <div className="text-sm font-bold text-slate-900">
                  Rajeev Gandhi Computer Saksharta Mission (RGCSM)
                </div>
                <p className="text-xs text-slate-600 mt-0.5">
                  Authorised Study Partner · Govt. of India Authorised ISO 9001:2015 Certified Organisation, Kota, Rajasthan.
                </p>
              </div>
            </div>
            <div className="pt-1 flex flex-wrap items-center gap-4">
              <Link
                to="/about"
                className="inline-flex items-center gap-2 rounded-xl bg-[#1746A2] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#123884] transition-colors"
              >
                <span>Read Our Story</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/contact"
                className="text-sm font-semibold text-[#1746A2] hover:underline"
              >
                Visit Modak Complex, Badarpur →
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6 grid grid-cols-2 gap-4">
            <div className="rounded-2xl overflow-hidden border border-slate-200 bg-white shadow-sm h-64 sm:h-80">
              <img
                src="/assets/aistudio/ef48f458-7d7b-4364-a162-3d8c23488ba9_02a61d54.jfif"
                alt="Vedanta Academy Office and Counselling Desk"
                className="h-full w-full object-cover"
              />
            </div>
            <div className="rounded-2xl overflow-hidden border border-slate-200 bg-white shadow-sm h-64 sm:h-80 mt-6">
              <img
                src="/assets/aistudio/546014e8-0287-4b08-9933-f41614262a52_abfea3ad.jfif"
                alt="Vedanta Academy Faculty Members"
                className="h-full w-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Popular Courses */}
      <section className="py-16 lg:py-20 bg-white border-y border-slate-200">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4 mb-10">
            <div className="max-w-2xl space-y-2">
              <div className="text-xs font-semibold uppercase tracking-widest text-[#7038B5]">
                Career Programmes
              </div>
              <h2 className="font-display text-3xl sm:text-4xl font-bold text-slate-900 tracking-tight">
                Popular RGCSM &amp; Skill Courses
              </h2>
              <p className="text-slate-600">
                Industry-aligned computer diplomas, Tally GST accounting, programming, and emerging AI skills.
              </p>
            </div>
            <Link
              to="/courses"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50 transition-colors whitespace-nowrap"
            >
              <span>All Courses</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {featuredCourses.map((course) => (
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
                      <span className="truncate">{course.eligibility}</span>
                    </div>
                    <h3 className="font-display text-lg font-bold text-slate-900 leading-snug">
                      {course.name}
                    </h3>
                    <p className="text-sm text-slate-600 line-clamp-2">
                      {course.shortDescription}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-3">
                    <div>
                      <div className="text-[11px] text-slate-500">Course Fee</div>
                      <div className="font-mono text-base font-bold text-slate-900 tabular-nums">
                        ₹{course.feeAmount.toLocaleString('en-IN')}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Link
                        to={`/courses/${course.slug}`}
                        className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap"
                      >
                        View Details
                      </Link>
                      <Link
                        to={`/admission?course=${course.id}`}
                        className="rounded-xl bg-[#FF8A26] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#e87918] transition-colors whitespace-nowrap"
                      >
                        Apply Now
                      </Link>
                    </div>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Why Choose Us */}
      <section className="py-16 lg:py-20 bg-[#F5F8FF]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl space-y-2 mb-10">
            <div className="text-xs font-semibold uppercase tracking-widest text-[#1746A2]">
              Why Choose Vedanta Academy
            </div>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-slate-900 tracking-tight">
              Student-First Learning Environment
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {whyChooseItems.map((item) => (
              <div
                key={item.title}
                className="rounded-2xl border border-slate-200 bg-white p-6 space-y-3"
              >
                <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-[#1746A2]">
                  <item.icon className="h-5 w-5" />
                </div>
                <h3 className="font-display text-lg font-bold text-slate-900">{item.title}</h3>
                <p className="text-sm text-slate-600 leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Latest Notices & Student Testimonials Split */}
      <section className="py-16 lg:py-20 bg-white border-y border-slate-200">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10">
          {/* Latest Notices */}
          <div className="lg:col-span-5 space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-xs font-semibold uppercase tracking-widest text-[#FF8A26]">
                  Notice Board
                </div>
                <h2 className="font-display text-2xl font-bold text-slate-900 mt-1">
                  Latest Notices &amp; Updates
                </h2>
              </div>
              <Link to="/notices" className="text-xs font-semibold text-[#1746A2] hover:underline">
                View All →
              </Link>
            </div>

            <div className="divide-y divide-slate-200 rounded-2xl border border-slate-200 bg-[#F5F8FF]">
              {latestNotices.map((notice) => (
                <div key={notice.id} className="p-4 space-y-1.5">
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    {notice.isPinned && <Pin className="h-3.5 w-3.5 text-[#FF8A26]" />}
                    <span className="font-medium text-[#1746A2]">{notice.category}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">{notice.publishDate}</span>
                  </div>
                  <Link
                    to="/notices"
                    className="block font-semibold text-sm text-slate-900 hover:text-[#1746A2] transition-colors"
                  >
                    {notice.title}
                  </Link>
                  <p className="text-xs text-slate-600 line-clamp-2">{notice.summary}</p>
                </div>
              ))}
              {latestNotices.length === 0 && (
                <div className="p-6 text-sm text-slate-500">No active notices right now.</div>
              )}
            </div>
          </div>

          {/* Student Testimonials */}
          <div className="lg:col-span-7 space-y-5">
            <div>
              <div className="text-xs font-semibold uppercase tracking-widest text-[#7038B5]">
                Student Voices
              </div>
              <h2 className="font-display text-2xl font-bold text-slate-900 mt-1">
                Certified Graduates Share Their Journey
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {testimonials.slice(0, 4).map((t) => (
                <div
                  key={t.id}
                  className="rounded-2xl border border-slate-200 bg-[#F5F8FF] p-5 flex flex-col justify-between space-y-4"
                >
                  <div className="space-y-2">
                    <Quote className="h-5 w-5 text-[#1746A2]/40" />
                    <p className="text-sm text-slate-700 leading-relaxed">&ldquo;{t.quote}&rdquo;</p>
                  </div>
                  <div className="flex items-center gap-3 pt-2 border-t border-slate-200/70">
                    {t.photoUrl && (
                      <img
                        src={t.photoUrl}
                        alt={t.studentName}
                        className="h-10 w-10 rounded-full object-cover border border-slate-200"
                      />
                    )}
                    <div>
                      <div className="text-sm font-bold text-slate-900">{t.studentName}</div>
                      <div className="text-xs text-slate-500">
                        {t.courseName} · {t.currentRole}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Gallery Preview */}
      <section className="py-16 lg:py-20 bg-[#F5F8FF]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
            <div>
              <div className="text-xs font-semibold uppercase tracking-widest text-[#1746A2]">
                Campus Life
              </div>
              <h2 className="font-display text-3xl font-bold text-slate-900 mt-1">
                Inside Vedanta Academy Badarpur
              </h2>
            </div>
            <Link
              to="/gallery"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50 transition-colors"
            >
              <span>Explore Full Gallery</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            {galleryPreview.map((item) => (
              <Link
                key={item.id}
                to="/gallery"
                className="group relative aspect-[4/3] rounded-2xl overflow-hidden border border-slate-200 bg-white"
              >
                <img
                  src={item.imageUrl}
                  alt={item.title}
                  className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent opacity-90" />
                <div className="absolute bottom-3 left-3 right-3 text-white">
                  <div className="text-sm font-semibold line-clamp-1">{item.title}</div>
                  <div className="text-xs text-slate-200 line-clamp-1">{item.caption}</div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Final Conversion CTA Band */}
      <section className="py-16 bg-gradient-to-r from-[#1746A2] via-[#7038B5] to-[#1746A2] text-white">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 text-center space-y-5">
          <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-[#12BFEA]">
            <Cpu className="h-4 w-4" />
            <span>Admissions Open for New Batches</span>
          </div>
          <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-balance">
            Ready to Start Your Computer &amp; Career Training?
          </h2>
          <p className="text-sm sm:text-base text-blue-100 max-w-2xl mx-auto">
            Apply online in minutes, upload your documents, and pay your admission fee securely via UPI, Debit/Credit Card, or NetBanking.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
            <Link
              to="/admission"
              className="inline-flex items-center gap-2 rounded-xl bg-[#FF8A26] px-6 py-3 text-sm font-semibold text-white hover:bg-[#e87918] transition-colors shadow-lg"
            >
              <BookOpen className="h-4 w-4" />
              <span>Start Online Admission</span>
            </Link>
            {activeSocials.slice(0, 2).map((s) => (
              <a
                key={s.platform}
                href={s.url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-xl border border-white/30 bg-white/10 px-5 py-3 text-sm font-semibold text-white hover:bg-white/20 transition-colors"
              >
                <span>Connect on {s.label}</span>
              </a>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
