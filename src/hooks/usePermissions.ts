import { useCallback, useMemo } from 'react';
import { useLocation } from 'react-router-dom';
import { useAuthContext } from '@/context/AuthContext';
import { canAccessRoute, getDepartmentNavItems, getRoutePermissions, type PermissionRequirement } from '@/utils/permissions';
import type { PermissionAction } from '@/services/dbService';

export function usePermissions() {
  const { employee, adminData } = useAuthContext();
  const location = useLocation();

  const can = useCallback((department: string, resource: string, action: PermissionAction) => {
    if (adminData) return adminData.isSuperAdmin || adminData.permissions.some((entry) => entry.department === department && entry.resource === resource && entry.action === action);
    if (!employee || action !== 'view') return false;
    return employee.role === 'admin' || employee.department === department;
  }, [adminData, employee]);

  const canAccessCurrentRoute = useMemo(() => {
    if (adminData) {
      if (adminData.isSuperAdmin) return true;
      if (location.pathname.startsWith('/admin/access')) return adminData.permissions.some((entry) => entry.resource === 'users' && entry.action === 'manage');
      const required = getRoutePermissions(location.pathname);
      return !!required?.length && required.every((item: PermissionRequirement) => can(item.department, item.resource, 'view'));
    }
    return !!employee && canAccessRoute(employee.department, employee.role, location.pathname);
  }, [adminData, can, employee, location.pathname]);

  const navItems = useMemo(() => {
    if (!employee) return [];
    return getDepartmentNavItems(employee.department, employee.role);
  }, [employee]);

  return { canAccessCurrentRoute, navItems, employee, can, adminData };
}