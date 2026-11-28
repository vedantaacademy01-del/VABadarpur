import React from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Award, CheckCircle2, Clock, GraduationCap, Share2 } from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';

export function CourseDetailPage() {
  const { slug } = useParams();
  const { data } = useApp();
  const [copied, setCopied] = React.useState(false);

  const course = (data?.courses || []).find((c) => c.slug === slug);

  if (!data) {
    return <div className="p-16 text-center text-slate-500">Loading course details...</div>;
  }

  if (!course) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center space-y-4">
        <h1 className="font-display text-2xl font-bold text-slate-900">Course Not Found</h1>
        <p className="text-slate-600">This course may currently be unavailable or moved.</p>
        <Link
          to="/courses"
          className="inline-flex items-center gap-2 rounded-xl bg-[#1746A2] px-5 py-2.5 text-sm font-semibold text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Courses</span>
        </Link>
      </div>
    );
  }

  const handleShare = async () => {
    const shareUrl = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({ title: course.name, text: course.shortDescription, url: shareUrl });
        return;
      } catch {
        // fallback to clipboard
      }
    }
    await navigator.clipboard.writeText(shareUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="bg-[#F5F8FF] pb-20">
      <section className="bg-[#0F172A] text-white py-12 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-6">
          <Link
            to="/courses"
            className="inline-flex items-center gap-2 text-xs font-semibold text-slate-300 hover:text-white transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to All Courses</span>
          </Link>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 space-y-4">
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#12BFEA] font-semibold">
                <span className="font-mono">{course.code}</span>
                <span aria-hidden="true">·</span>
                <span>{course.category}</span>
                <span aria-hidden="true">·</span>
                <span>{course.admissionOpen ? 'Admissions Open' : 'Admissions Closed'}</span>
              </div>
              <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-balance">
                {course.name}
              </h1>
              <p className="text-slate-200 leading-relaxed max-w-2xl">{course.overview}</p>
              <div className="flex flex-wrap items-center gap-6 pt-2 text-sm text-slate-200">
                <div className="flex items-center gap-2">
                  <Clock className="h-4 w-4 text-[#FF8A26]" />
                  <span>Duration: {course.duration}</span>
                </div>
                <div className="flex items-center gap-2">
                  <GraduationCap className="h-4 w-4 text-[#12BFEA]" />
                  <span>Eligibility: {course.eligibility}</span>
                </div>
              </div>
            </div>

            <div className="lg:col-span-5 rounded-2xl border border-slate-700 bg-slate-900/80 p-6 space-y-4">
              <div className="flex items-baseline justify-between">
                <div>
                  <div className="text-xs text-slate-400">Total Course Fee</div>
                  <div className="font-mono text-3xl font-bold text-white tabular-nums">
                    ₹{course.feeAmount.toLocaleString('en-IN')}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-xs text-slate-400">Admission Fee</div>
                  <div className="font-mono text-lg font-semibold text-[#12BFEA] tabular-nums">
                    ₹{course.admissionFeeAmount.toLocaleString('en-IN')}
                  </div>
                </div>
              </div>
              <div className="text-xs text-slate-300 border-t border-slate-800 pt-3">
                {course.certificationInfo}
              </div>
              <div className="flex flex-wrap gap-3 pt-1">
                {course.admissionOpen && (
                  <Link
                    to={`/admission?course=${course.id}`}
                    className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-[#FF8A26] px-5 py-3 text-sm font-semibold text-white hover:bg-[#e87918] transition-colors"
                  >
                    <span>Apply Online</span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                )}
                <button
                  type="button"
                  onClick={handleShare}
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-700 px-4 py-3 text-xs font-semibold text-slate-200 hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  <Share2 className="h-4 w-4" />
                  <span>{copied ? 'Link Copied' : 'Share'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 mt-10 grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Syllabus */}
        <div className="lg:col-span-8 space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 space-y-5">
            <h2 className="font-display text-2xl font-bold text-slate-900">Detailed Syllabus</h2>
            {course.syllabus.length === 0 ? (
              <p className="text-sm text-slate-600">Contact the institute office for module-wise syllabus details.</p>
            ) : (
              <div className="space-y-4">
                {course.syllabus.map((mod, idx) => (
                  <div key={mod.id || idx} className="rounded-xl border border-slate-200 bg-[#F5F8FF] p-5 space-y-2.5">
                    <h3 className="font-display text-base font-bold text-[#1746A2]">
                      0{idx + 1}. {mod.moduleTitle}
                    </h3>
                    <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {mod.topics.map((topic, tIdx) => (
                        <li key={tIdx} className="flex items-start gap-2 text-sm text-slate-700">
                          <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                          <span>{topic}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Career Outcomes & Preview Photo */}
        <div className="lg:col-span-4 space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
            <img src={course.imageUrl} alt={course.name} className="w-full aspect-[4/3] object-cover" />
            <div className="p-6 space-y-4">
              <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                <Award className="h-4 w-4 text-[#FF8A26]" />
                <span>Career &amp; Learning Outcomes</span>
              </div>
              <ul className="space-y-2">
                {course.learningOutcomes.map((out, i) => (
                  <li key={i} className="flex items-start gap-2 text-sm text-slate-600">
                    <CheckCircle2 className="h-4 w-4 text-[#1746A2] shrink-0 mt-0.5" />
                    <span>{out}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
