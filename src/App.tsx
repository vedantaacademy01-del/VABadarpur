import React, { useEffect } from 'react';
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import { AppProvider, useApp } from './context/AppContext.tsx';
import { Layout } from './components/Layout.tsx';
import { HomePage } from './pages/HomePage.tsx';
import { AboutPage } from './pages/AboutPage.tsx';
import { CoursesPage } from './pages/CoursesPage.tsx';
import { CourseDetailPage } from './pages/CourseDetailPage.tsx';
import { AdmissionPage } from './pages/AdmissionPage.tsx';
import { GalleryPage } from './pages/GalleryPage.tsx';
import { NoticesPage } from './pages/NoticesPage.tsx';
import { StudentCornerPage } from './pages/StudentCornerPage.tsx';
import { ContactPage } from './pages/ContactPage.tsx';
import { AdminPage } from './pages/AdminPage.tsx';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

function AppRoutes() {
  const { loading, error, refreshData } = useApp();

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F5F8FF] flex items-center justify-center p-6">
        <div className="text-center space-y-3">
          <img
            src="/assets/aistudio/VA_logo_972bf6c9.JPG"
            alt="Vedanta Academy Badarpur"
            className="h-16 w-16 rounded-full mx-auto object-cover border border-slate-200 animate-pulse"
          />
          <div className="font-display text-lg font-bold text-[#1746A2]">
            Vedanta Academy Badarpur
          </div>
          <p className="text-xs text-slate-500">Loading institute portal...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-[#F5F8FF] flex items-center justify-center p-6">
        <div className="max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center space-y-4">
          <h1 className="font-display text-xl font-bold text-slate-900">
            Unable to Connect to Server
          </h1>
          <p className="text-sm text-slate-600">{error}</p>
          <button
            type="button"
            onClick={refreshData}
            className="rounded-xl bg-[#1746A2] px-5 py-2.5 text-sm font-semibold text-white cursor-pointer"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <Layout>
      <ScrollToTop />
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/courses" element={<CoursesPage />} />
        <Route path="/courses/:slug" element={<CourseDetailPage />} />
        <Route path="/admission" element={<AdmissionPage />} />
        <Route path="/gallery" element={<GalleryPage />} />
        <Route path="/notices" element={<NoticesPage />} />
        <Route path="/student" element={<StudentCornerPage />} />
        <Route path="/contact" element={<ContactPage />} />
        <Route path="/admin" element={<AdminPage />} />
        <Route path="*" element={<HomePage />} />
      </Routes>
    </Layout>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AppProvider>
        <AppRoutes />
      </AppProvider>
    </BrowserRouter>
  );
}
