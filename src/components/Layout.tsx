import React, { useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import {
  Phone,
  Mail,
  MapPin,
  Menu,
  X,
  MessageCircle,
  Facebook,
  Instagram,
  Youtube,
  ArrowRight,
  User,
} from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';

function SocialIcon({ platform }: { platform: string }) {
  switch (platform) {
    case 'facebook':
      return <Facebook className="h-4 w-4" />;
    case 'instagram':
      return <Instagram className="h-4 w-4" />;
    case 'youtube':
      return <Youtube className="h-4 w-4" />;
    default:
      return <MessageCircle className="h-4 w-4" />;
  }
}

export function Layout({ children }: { children: React.ReactNode }) {
  const { data, appUser } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const isAdminRoute = location.pathname.startsWith('/admin');

  if (isAdminRoute) {
    return <>{children}</>;
  }

  const settings = data?.settings;
  const activeSocials = (data?.socialLinks || []).filter((s) => s.isActive && s.url);
  const featuredCourses = (data?.courses || []).filter((c) => c.isFeatured).slice(0, 5);
  const whatsappUrl =
    activeSocials.find((s) => s.platform === 'whatsapp')?.url ||
    `https://wa.me/${(settings?.whatsappNumber || '919101875762').replace(/\D/g, '')}`;

  const navItems = [
    { to: '/', label: 'Home' },
    { to: '/about', label: 'About Us' },
    { to: '/courses', label: 'Courses' },
    { to: '/gallery', label: 'Gallery' },
    { to: '/notices', label: 'Notices' },
    { to: '/student', label: 'Student Corner' },
    { to: '/contact', label: 'Contact' },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#F5F8FF] text-slate-900">
      {/* Non-sticky Top Utility Strip */}
      <div className="no-print border-b border-slate-200/80 bg-[#0F172A] text-slate-200 text-xs">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-2 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
            <a
              href={`tel:${settings?.phone1 || '9101875762'}`}
              className="inline-flex items-center gap-1.5 hover:text-[#12BFEA] transition-colors whitespace-nowrap"
            >
              <Phone className="h-3.5 w-3.5 text-[#FF8A26]" />
              <span className="font-mono tabular-nums">{settings?.phone1 || '9101875762'}</span>
            </a>
            <a
              href={`mailto:${settings?.email || 'vedantaacademy01@gmail.com'}`}
              className="hidden sm:inline-flex items-center gap-1.5 hover:text-[#12BFEA] transition-colors whitespace-nowrap"
            >
              <Mail className="h-3.5 w-3.5 text-[#12BFEA]" />
              <span>{settings?.email || 'vedantaacademy01@gmail.com'}</span>
            </a>
            <span className="hidden lg:inline text-slate-400">
              Authorised Study Partner of RGCSM Skills, Kota
            </span>
          </div>

          <div className="flex items-center gap-4">
            {activeSocials.length > 0 && (
              <div className="flex items-center gap-2.5">
                {activeSocials.map((s) => (
                  <a
                    key={s.platform}
                    href={s.url}
                    target="_blank"
                    rel="noreferrer"
                    aria-label={s.label}
                    className="text-slate-300 hover:text-white transition-colors"
                  >
                    <SocialIcon platform={s.platform} />
                  </a>
                ))}
              </div>
            )}
            <Link
              to="/student"
              className="inline-flex items-center gap-1.5 font-medium text-slate-200 hover:text-white transition-colors whitespace-nowrap"
            >
              <User className="h-3.5 w-3.5 text-[#12BFEA]" />
              <span>{appUser ? appUser.displayName || 'Student Portal' : 'Student Login'}</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Sticky Main Header */}
      <header className="no-print sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur-md">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-6">
          {/* Brand Zone */}
          <Link to="/" className="flex items-center gap-3 shrink-0 group">
            <img
              src={settings?.logoUrl || '/assets/aistudio/VA_logo_972bf6c9.JPG'}
              alt="Vedanta Academy Badarpur Logo"
              className="h-10 w-10 rounded-full object-cover border border-slate-200"
            />
            <span className="font-display text-lg font-bold tracking-tight text-[#1746A2] whitespace-nowrap">
              Vedanta Academy
            </span>
            <img
              src={settings?.rgcsmLogoUrl || '/assets/aistudio/logo_7207ef08.jpg'}
              alt="RGCSM Skills Logo"
              className="hidden sm:block h-9 w-9 rounded object-contain border border-slate-100 bg-white p-0.5"
              title="Authorised Study Partner of RGCSM Skills, Kota"
            />
          </Link>

          {/* Navigation Zone */}
          <nav className="hidden lg:flex items-center gap-6 text-sm font-medium text-slate-600">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  `whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
                    isActive
                      ? 'border-[#1746A2] text-[#1746A2] font-semibold'
                      : 'border-transparent hover:text-[#1746A2] hover:border-slate-300'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          {/* Action Zone */}
          <div className="flex items-center gap-3 shrink-0">
            <Link
              to="/admission"
              className="hidden sm:inline-flex items-center gap-2 rounded-xl bg-[#FF8A26] px-4 py-2 text-xs font-semibold text-white hover:bg-[#e87918] transition-colors whitespace-nowrap shrink-0 shadow-sm"
            >
              <span>Apply Online</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              className="lg:hidden rounded-lg p-2 text-slate-700 hover:bg-slate-100 transition-colors"
              aria-label="Toggle navigation menu"
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className="lg:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-2 shadow-lg">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `block rounded-xl px-3.5 py-2.5 text-sm font-medium ${
                    isActive
                      ? 'bg-blue-50 text-[#1746A2] font-semibold'
                      : 'text-slate-700 hover:bg-slate-50'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
            <div className="pt-2 border-t border-slate-100 flex flex-col gap-2">
              <Link
                to="/admission"
                onClick={() => setMobileOpen(false)}
                className="w-full text-center rounded-xl bg-[#FF8A26] px-4 py-2.5 text-sm font-semibold text-white"
              >
                Apply Online
              </Link>
              <Link
                to="/student"
                onClick={() => setMobileOpen(false)}
                className="w-full text-center rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-[#1746A2]"
              >
                Student Login
              </Link>
            </div>
          </div>
        )}
      </header>

      {/* Main Content */}
      <main className="flex-1">{children}</main>

      {/* Footer */}
      <footer className="no-print bg-[#0F172A] text-slate-300 border-t border-slate-800">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-14 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <img
                src={settings?.logoUrl || '/assets/aistudio/VA_logo_972bf6c9.JPG'}
                alt="Vedanta Academy Logo"
                className="h-12 w-12 rounded-full object-cover border border-slate-700 bg-white"
              />
              <div>
                <div className="font-display text-lg font-bold text-white">
                  {settings?.instituteName || 'Vedanta Academy Badarpur'}
                </div>
                <div className="text-xs text-[#12BFEA]">Est. 2009 · Badarpur, Assam</div>
              </div>
            </div>
            <p className="text-sm leading-relaxed text-slate-400">
              {settings?.footerText ||
                'Authorised Study Partner of Rajeev Gandhi Computer Saksharta Mission (RGCSM), Kota, Rajasthan. Empowering students with quality computer education since 2009.'}
            </p>
            <div className="flex items-center gap-3 pt-1">
              <img
                src={settings?.rgcsmLogoUrl || '/assets/aistudio/logo_7207ef08.jpg'}
                alt="RGCSM Logo"
                className="h-11 w-11 rounded-lg bg-white p-1 object-contain"
              />
              <span className="text-xs text-slate-400 leading-snug">
                Authorised Study Center of RGCSM Skills, Kota (Govt. of India Authorised Organisation)
              </span>
            </div>
          </div>

          <div>
            <h4 className="font-display text-sm font-semibold text-white uppercase tracking-wider mb-4">
              Quick Links
            </h4>
            <ul className="space-y-2.5 text-sm">
              <li><Link to="/about" className="hover:text-white transition-colors">About Vedanta Academy</Link></li>
              <li><Link to="/courses" className="hover:text-white transition-colors">Course Catalogue</Link></li>
              <li><Link to="/admission" className="hover:text-white transition-colors">Online Admission</Link></li>
              <li><Link to="/notices" className="hover:text-white transition-colors">Notices & Updates</Link></li>
              <li><Link to="/gallery" className="hover:text-white transition-colors">Photo Gallery</Link></li>
              <li><Link to="/student" className="hover:text-white transition-colors">Student Corner</Link></li>
              <li><Link to="/admin" className="hover:text-white transition-colors text-slate-400">Admin Console</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="font-display text-sm font-semibold text-white uppercase tracking-wider mb-4">
              Popular Courses
            </h4>
            <ul className="space-y-2.5 text-sm">
              {featuredCourses.map((c) => (
                <li key={c.id}>
                  <Link to={`/courses/${c.slug}`} className="hover:text-white transition-colors line-clamp-1">
                    {c.code} — {c.duration}
                  </Link>
                </li>
              ))}
              <li>
                <Link to="/courses" className="text-[#FF8A26] hover:text-orange-300 font-medium inline-flex items-center gap-1">
                  <span>View All Courses</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-3 text-sm">
            <h4 className="font-display text-sm font-semibold text-white uppercase tracking-wider mb-4">
              Contact Us
            </h4>
            <div className="flex items-start gap-2.5 text-slate-400">
              <MapPin className="h-4 w-4 text-[#FF8A26] shrink-0 mt-0.5" />
              <span>{settings?.address || 'Modak Complex (Central Bank Building), S.T. Road, Badarpur, Assam, India.'}</span>
            </div>
            <div className="flex items-start gap-2.5">
              <Phone className="h-4 w-4 text-[#12BFEA] shrink-0 mt-0.5" />
              <div className="space-y-0.5 font-mono text-xs tabular-nums">
                <div><a href={`tel:${settings?.phone1 || '9101875762'}`} className="hover:text-white">{settings?.phone1 || '9101875762'}</a></div>
                <div><a href={`tel:${settings?.phone2 || '8638196236'}`} className="hover:text-white">{settings?.phone2 || '8638196236'}</a></div>
                <div><a href={`tel:${settings?.phone3 || '8876687105'}`} className="hover:text-white">{settings?.phone3 || '8876687105'}</a></div>
              </div>
            </div>
            <div className="flex items-center gap-2.5">
              <Mail className="h-4 w-4 text-[#12BFEA] shrink-0" />
              <a href={`mailto:${settings?.email || 'vedantaacademy01@gmail.com'}`} className="hover:text-white truncate">
                {settings?.email || 'vedantaacademy01@gmail.com'}
              </a>
            </div>
            {activeSocials.length > 0 && (
              <div className="flex items-center gap-3 pt-2">
                {activeSocials.map((s) => (
                  <a
                    key={s.platform}
                    href={s.url}
                    target="_blank"
                    rel="noreferrer"
                    aria-label={s.label}
                    className="rounded-lg border border-slate-700 p-2 text-slate-300 hover:border-slate-500 hover:text-white transition-colors"
                  >
                    <SocialIcon platform={s.platform} />
                  </a>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="border-t border-slate-800/80 py-5">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500">
            <span>
              © {new Date().getFullYear()} {settings?.instituteName || 'Vedanta Academy Badarpur'}. All rights reserved.
            </span>
            <span>Authorised Study Partner · RGCSM Skills, Kota, Rajasthan</span>
          </div>
        </div>
      </footer>

      {/* Floating WhatsApp Chat Button */}
      <a
        href={whatsappUrl}
        target="_blank"
        rel="noreferrer"
        aria-label="Chat on WhatsApp"
        className="no-print fixed bottom-5 right-5 z-40 flex h-12 w-12 items-center justify-center rounded-full bg-emerald-600 text-white shadow-lg hover:bg-emerald-700 hover:scale-105 transition-transform"
      >
        <MessageCircle className="h-6 w-6" />
      </a>
    </div>
  );
}
