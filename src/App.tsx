import { useEffect } from 'react';
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import { ProtectedAdminRoute } from '@/src/components/auth/ProtectedAdminRoute';
import { AppErrorBoundary } from '@/src/components/shared/AppErrorBoundary';
import { AuthProvider } from '@/src/contexts/AuthContext';
import { SiteSettingsProvider } from '@/src/contexts/SiteSettingsContext';
import { ToastProvider } from '@/src/contexts/ToastContext';
import { ActivityLogsAdminPage } from '@/src/pages/admin/ActivityLogsAdminPage';
import { AdminLoginPage } from '@/src/pages/admin/AdminLoginPage';
import { AdministratorsAdminPage } from '@/src/pages/admin/AdministratorsAdminPage';
import { AgendasAdminPage } from '@/src/pages/admin/AgendasAdminPage';
import { ArticlesAdminPage } from '@/src/pages/admin/ArticlesAdminPage';
import { DashboardPage } from '@/src/pages/admin/DashboardPage';
import { GalleryAdminPage } from '@/src/pages/admin/GalleryAdminPage';
import { ManagementAdminPage } from '@/src/pages/admin/ManagementAdminPage';
import { MessagesAdminPage } from '@/src/pages/admin/MessagesAdminPage';
import { SettingsAdminPage } from '@/src/pages/admin/SettingsAdminPage';
import { NotFoundPage } from '@/src/pages/errors/NotFoundPage';
import { ServerErrorPage } from '@/src/pages/errors/ServerErrorPage';
import { AgendaDetailPage } from '@/src/pages/public/AgendaDetailPage';
import { AgendaListPage } from '@/src/pages/public/AgendaListPage';
import { ContactPage } from '@/src/pages/public/ContactPage';
import { GalleryDetailPage } from '@/src/pages/public/GalleryDetailPage';
import { GalleryListPage } from '@/src/pages/public/GalleryListPage';
import { HomePage } from '@/src/pages/public/HomePage';
import { ManagementPage } from '@/src/pages/public/ManagementPage';
import { NewsDetailPage } from '@/src/pages/public/NewsDetailPage';
import { NewsListPage } from '@/src/pages/public/NewsListPage';
import { ProfilePage } from '@/src/pages/public/ProfilePage';

function ScrollToTop() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (!hash) {
      window.scrollTo(0, 0);
    }
  }, [pathname, hash]);
  return null;
}

export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <SiteSettingsProvider>
          <BrowserRouter>
            <AppErrorBoundary>
              <ScrollToTop />
              <Routes>
                {/* Rute Publik Resmi (Sitemap DESIGN.md 5.1.A) */}
                <Route path="/" element={<HomePage />} />
                <Route path="/profil" element={<ProfilePage />} />
                <Route path="/kepengurusan" element={<ManagementPage />} />
                <Route path="/berita" element={<NewsListPage />} />
                <Route path="/berita/:slug" element={<NewsDetailPage />} />
                <Route path="/agenda" element={<AgendaListPage />} />
                <Route path="/agenda/:slug" element={<AgendaDetailPage />} />
                <Route path="/galeri" element={<GalleryListPage />} />
                <Route path="/galeri/:slug" element={<GalleryDetailPage />} />
                <Route path="/kontak" element={<ContactPage />} />

                {/* Rute Portal Administrator (10 Rute Resmi DESIGN.md 5.1.B) */}
                <Route path="/admin/login" element={<AdminLoginPage />} />
                <Route
                  path="/admin"
                  element={
                    <ProtectedAdminRoute>
                      <DashboardPage />
                    </ProtectedAdminRoute>
                  }
                />
                <Route
                  path="/admin/artikel"
                  element={
                    <ProtectedAdminRoute>
                      <ArticlesAdminPage />
                    </ProtectedAdminRoute>
                  }
                />
                <Route
                  path="/admin/agenda"
                  element={
                    <ProtectedAdminRoute>
                      <AgendasAdminPage />
                    </ProtectedAdminRoute>
                  }
                />
                <Route
                  path="/admin/kepengurusan"
                  element={
                    <ProtectedAdminRoute>
                      <ManagementAdminPage />
                    </ProtectedAdminRoute>
                  }
                />
                <Route
                  path="/admin/galeri"
                  element={
                    <ProtectedAdminRoute>
                      <GalleryAdminPage />
                    </ProtectedAdminRoute>
                  }
                />
                <Route
                  path="/admin/pesan"
                  element={
                    <ProtectedAdminRoute>
                      <MessagesAdminPage />
                    </ProtectedAdminRoute>
                  }
                />
                <Route
                  path="/admin/administrator"
                  element={
                    <ProtectedAdminRoute requireSuperAdmin>
                      <AdministratorsAdminPage />
                    </ProtectedAdminRoute>
                  }
                />
                <Route
                  path="/admin/log-aktivitas"
                  element={
                    <ProtectedAdminRoute>
                      <ActivityLogsAdminPage />
                    </ProtectedAdminRoute>
                  }
                />
                <Route
                  path="/admin/pengaturan"
                  element={
                    <ProtectedAdminRoute requireSuperAdmin>
                      <SettingsAdminPage />
                    </ProtectedAdminRoute>
                  }
                />

                {/* Halaman Error Sistem */}
                <Route path="/500" element={<ServerErrorPage />} />
                <Route path="*" element={<NotFoundPage />} />
              </Routes>
            </AppErrorBoundary>
          </BrowserRouter>
        </SiteSettingsProvider>
      </AuthProvider>
    </ToastProvider>
  );
}
