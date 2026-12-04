import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { ButtonLink } from '@/src/components/ui/Button';
import { AlertBanner, LoadingState } from '@/src/components/ui/StateBlocks';
import { useAuth } from '@/src/contexts/AuthContext';
import { AdminLayout } from '@/src/layouts/AdminLayout';

interface ProtectedAdminRouteProps {
  children: React.ReactNode;
  requireSuperAdmin?: boolean;
}

export function ProtectedAdminRoute({
  children,
  requireSuperAdmin = false,
}: ProtectedAdminRouteProps) {
  const { loading, isAuthenticated, isSuperAdmin } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen bg-[var(--color-surface-canvas)] p-6 flex items-center justify-center">
        <div className="w-full max-w-md">
          <LoadingState message="Memeriksa sesi administrator..." rows={2} />
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/admin/login" state={{ from: location }} replace />;
  }

  if (requireSuperAdmin && !isSuperAdmin) {
    return (
      <AdminLayout title="Akses Terbatas">
        <div className="max-w-2xl">
          <AlertBanner
            tone="error"
            title="Akses Ditolak"
            message="Halaman ini hanya dapat diakses oleh administrator dengan peran Super Admin."
          />
          <div className="mt-4">
            <ButtonLink to="/admin" variant="secondary">
              Kembali ke Dashboard
            </ButtonLink>
          </div>
        </div>
      </AdminLayout>
    );
  }

  return <>{children}</>;
}
