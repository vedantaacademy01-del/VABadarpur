import React from 'react';
import { Link } from 'react-router-dom';
import { Award, Building2, CheckCircle2, MapPin, ShieldCheck, Users } from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';

export function AboutPage() {
  const { data } = useApp();
  const settings = data?.settings;

  return (
    <div className="bg-[#F5F8FF] pb-20">
      {/* Page Banner */}
      <section className="relative bg-[#0F172A] text-white overflow-hidden">
        <img
          src="/assets/aistudio/0e39df3f-27d7-4f46-bbad-a18ade771896_d45ca6ec.jfif"
          alt="Vedanta Academy Badarpur Computer Lab"
          className="absolute inset-0 h-full w-full object-cover opacity-35"
        />
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16 sm:py-20">
          <div className="max-w-2xl space-y-3">
            <div className="text-xs font-semibold uppercase tracking-widest text-[#12BFEA]">
              About Our Institute
            </div>
            <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-tight">
              {settings?.instituteName || 'Vedanta Academy Badarpur'}
            </h1>
            <p className="text-slate-200 text-base sm:text-lg">
              {settings?.tagline || 'Empowering Students Through Quality Computer Education Since 2009.'}
            </p>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 mt-12 space-y-12">
        {/* Story & RGCSM Partnership */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 space-y-5">
            <h2 className="font-display text-2xl font-bold text-slate-900">
              Our Heritage Since 2009
            </h2>
            <p className="text-slate-600 leading-relaxed">
              {settings?.aboutHistory}
            </p>
            <p className="text-slate-600 leading-relaxed">
              Located conveniently at Modak Complex (Central Bank Building), S.T. Road, Badarpur, our center serves students across Badarpur, Karimganj (Sribhumi), and nearby areas of Barak Valley with structured morning, daytime, and afternoon lab batches.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              {[
                '2,500+ Alumni Trained',
                'Govt. Authorised RGCSM Certification',
                'Individual Practical Computer Lab',
                'Competitive Exam & Job Preparation',
              ].map((pt) => (
                <div key={pt} className="flex items-center gap-2.5 text-sm font-medium text-slate-800">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                  <span>{pt}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 space-y-5">
            <div className="flex items-center gap-4">
              <img
                src={settings?.rgcsmLogoUrl || '/assets/aistudio/logo_7207ef08.jpg'}
                alt="RGCSM Logo"
                className="h-16 w-16 rounded-xl object-contain border border-slate-200 p-1"
              />
              <div>
                <div className="text-xs font-semibold uppercase tracking-wider text-[#1746A2]">
                  Authorised Study Center
                </div>
                <h3 className="font-display text-lg font-bold text-slate-900">
                  RGCSM Skills, Kota
                </h3>
              </div>
            </div>
            <p className="text-sm text-slate-600 leading-relaxed">
              Rajeev Gandhi Computer Saksharta Mission (RGCSM) is an ISO 9001:2015 Certified autonomous institution registered under the Society and Public Trust Act, Govt. of NCT New Delhi, offering nationally recognised computer literacy and skill-development diplomas.
            </p>
            <div className="space-y-2.5 text-xs text-slate-600 border-t border-slate-100 pt-4">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-[#1746A2]" />
                <span>Verifiable QR-coded marksheets and certificates</span>
              </div>
              <div className="flex items-center gap-2">
                <Building2 className="h-4 w-4 text-[#7038B5]" />
                <span>Valid for government &amp; private sector employment</span>
              </div>
              <div className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-[#FF8A26]" />
                <span>{settings?.address}</span>
              </div>
            </div>
            <div className="pt-2 flex gap-3">
              <Link
                to="/courses"
                className="rounded-xl bg-[#1746A2] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#123884] transition-colors"
              >
                Browse Courses
              </Link>
              <Link
                to="/admission"
                className="rounded-xl bg-[#FF8A26] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#e87918] transition-colors"
              >
                Apply Online
              </Link>
            </div>
          </div>
        </div>

        {/* Faculty & Campus Photos */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            {
              img: '/assets/aistudio/546014e8-0287-4b08-9933-f41614262a52_abfea3ad.jfif',
              title: 'Experienced Faculty Team',
              desc: 'Dedicated mentors guiding students through lab practicals and examinations.',
              icon: Users,
            },
            {
              img: '/assets/aistudio/01076474-a5f4-46f9-a74c-c9c49ba38cd6_3639f711.jfif',
              title: 'Modern Computer Lab',
              desc: 'Air-conditioned computer lab equipped for office, accounting, and coding classes.',
              icon: Award,
            },
            {
              img: '/assets/aistudio/ef48f458-7d7b-4364-a162-3d8c23488ba9_02a61d54.jfif',
              title: 'Student Support Desk',
              desc: 'Career counselling, admission guidance, and RGCSM examination support.',
              icon: Building2,
            },
          ].map((card) => (
            <div key={card.title} className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
              <div className="aspect-[4/3] overflow-hidden">
                <img src={card.img} alt={card.title} className="h-full w-full object-cover" />
              </div>
              <div className="p-5 space-y-1.5">
                <h3 className="font-display text-base font-bold text-slate-900">{card.title}</h3>
                <p className="text-xs text-slate-600 leading-relaxed">{card.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
