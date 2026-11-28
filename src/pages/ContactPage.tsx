import React, { useState } from 'react';
import {
  CheckCircle2,
  ExternalLink,
  Loader2,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Send,
} from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';

export function ContactPage() {
  const { data } = useApp();
  const settings = data?.settings;
  const [form, setForm] = useState({
    name: '',
    phone: '',
    email: '',
    subject: 'Course & Admission Enquiry',
    message: '',
    website: '', // honeypot
  });
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const whatsappUrl = `https://wa.me/${(settings?.whatsappNumber || '919101875762').replace(/\D/g, '')}`;
  const mapsQuery = encodeURIComponent(
    'Vedanta Academy, Modak Complex, Central Bank Building, S.T. Road, Badarpur, Assam, India'
  );
  const mapsDirectionsUrl = `https://www.google.com/maps/search/?api=1&query=${mapsQuery}`;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to send message');
      setSent(true);
      setForm({
        name: '',
        phone: '',
        email: '',
        subject: 'Course & Admission Enquiry',
        message: '',
        website: '',
      });
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-[#F5F8FF] pb-20">
      <section className="bg-[#0F172A] text-white py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-2">
          <div className="text-xs font-semibold uppercase tracking-widest text-[#12BFEA]">
            Get in Touch
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight">
            Contact Vedanta Academy Badarpur
          </h1>
          <p className="text-sm text-slate-300 max-w-2xl">
            Visit our study centre at Modak Complex (Central Bank Building), S.T. Road, Badarpur, or call our admission desk.
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 mt-10 grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Info & Map */}
        <div className="lg:col-span-5 space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-5">
            <h2 className="font-display text-xl font-bold text-slate-900">
              {settings?.instituteName || 'Vedanta Academy Badarpur'}
            </h2>
            <div className="space-y-4 text-sm">
              <div className="flex items-start gap-3">
                <MapPin className="h-5 w-5 text-[#FF8A26] shrink-0 mt-0.5" />
                <div>
                  <div className="font-semibold text-slate-900">Campus Address</div>
                  <p className="text-slate-600 text-xs leading-relaxed mt-0.5">
                    {settings?.address ||
                      'Modak Complex (Central Bank Building), S.T. Road, Badarpur, Assam, India.'}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Phone className="h-5 w-5 text-[#1746A2] shrink-0 mt-0.5" />
                <div>
                  <div className="font-semibold text-slate-900">Helpline Numbers</div>
                  <div className="flex flex-wrap gap-3 mt-1 font-mono text-xs tabular-nums">
                    <a href={`tel:${settings?.phone1 || '9101875762'}`} className="text-[#1746A2] hover:underline">
                      {settings?.phone1 || '9101875762'}
                    </a>
                    <a href={`tel:${settings?.phone2 || '8638196236'}`} className="text-[#1746A2] hover:underline">
                      {settings?.phone2 || '8638196236'}
                    </a>
                    <a href={`tel:${settings?.phone3 || '8876687105'}`} className="text-[#1746A2] hover:underline">
                      {settings?.phone3 || '8876687105'}
                    </a>
                  </div>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Mail className="h-5 w-5 text-[#7038B5] shrink-0 mt-0.5" />
                <div>
                  <div className="font-semibold text-slate-900">Email</div>
                  <a
                    href={`mailto:${settings?.email || 'vedantaacademy01@gmail.com'}`}
                    className="text-xs text-[#1746A2] hover:underline"
                  >
                    {settings?.email || 'vedantaacademy01@gmail.com'}
                  </a>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-2.5 pt-2">
              <a
                href={`tel:${settings?.phone1 || '9101875762'}`}
                className="inline-flex items-center gap-2 rounded-xl bg-[#1746A2] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#123884]"
              >
                <Phone className="h-3.5 w-3.5" />
                <span>Call Now</span>
              </a>
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-emerald-700"
              >
                <MessageCircle className="h-3.5 w-3.5" />
                <span>WhatsApp</span>
              </a>
              <a
                href={mapsDirectionsUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                <span>Get Directions</span>
              </a>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden h-64">
            <iframe
              title="Vedanta Academy Badarpur Map"
              src="https://maps.google.com/maps?q=Badarpur%20Assam%20788806&t=&z=15&ie=UTF8&iwloc=&output=embed"
              className="h-full w-full border-0"
              loading="lazy"
            />
          </div>
        </div>

        {/* Contact Form */}
        <div className="lg:col-span-7">
          <form
            onSubmit={handleSubmit}
            className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 space-y-5"
          >
            <div>
              <h2 className="font-display text-2xl font-bold text-slate-900">Send an Enquiry</h2>
              <p className="text-xs text-slate-500 mt-1">
                Ask about course fees, batch timings, RGCSM certification, or admission guidance.
              </p>
            </div>

            {sent && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800 flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                <span>Thank you! Your message has been received by Vedanta Academy Badarpur.</span>
              </div>
            )}

            {error && (
              <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                {error}
              </div>
            )}

            <input
              type="text"
              name="website"
              value={form.website}
              onChange={(e) => setForm({ ...form, website: e.target.value })}
              className="hidden"
              tabIndex={-1}
              autoComplete="off"
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Your Name *</label>
                <input
                  required
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#1746A2] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Phone Number *</label>
                <input
                  required
                  type="tel"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-mono focus:border-[#1746A2] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Email Address *</label>
                <input
                  required
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#1746A2] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Subject *</label>
                <input
                  required
                  type="text"
                  value={form.subject}
                  onChange={(e) => setForm({ ...form, subject: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#1746A2] focus:outline-none"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">Message *</label>
                <textarea
                  required
                  rows={5}
                  value={form.message}
                  onChange={(e) => setForm({ ...form, message: e.target.value })}
                  placeholder="Write your enquiry here..."
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#1746A2] focus:outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-xl bg-[#FF8A26] px-6 py-3 text-sm font-semibold text-white hover:bg-[#e87918] disabled:opacity-50 transition-colors cursor-pointer"
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
              <span>Send Message</span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
