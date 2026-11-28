import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuthContext } from '@/context/AuthContext';
import { usePermissions } from '@/hooks/usePermissions';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';

export function ProtectedRoute() {
  const { user, employee, adminData, loading } = useAuthContext();
  const { canAccessCurrentRoute } = usePermissions();
  const location = useLocation();

  if (loading) return <div className="page-center"><LoadingSpinner /></div>;
  if (!user && !adminData) return <Navigate to="/login" replace state={{ from: location }} />;
  if (adminData) return canAccessCurrentRoute ? <Outlet /> : <Navigate to="/unauthorized" replace />;
  if (!employee || !canAccessCurrentRoute) return <Navigate to="/unauthorized" replace />;
  return <Outlet />;
}