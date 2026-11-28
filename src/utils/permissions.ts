import type { Department, Role } from '../types/employee';

export const DEPARTMENT_ROUTES: Record<Department, string[]> = {
  finance: ['/finance'],
  operations: ['/operations', '/projects', '/tasks', '/calendar'],
  hr: ['/hr'],
};

export const SHARED_ROUTES = ['/'];

export type PermissionRequirement = { department: string; resource: string; action: 'view' };

const ROUTE_PERMISSIONS: Array<{ match: (path: string) => boolean; required: PermissionRequirement[] }> = [
  { match: (path) => path === '/', required: [{ department: 'dashboard', resource: 'dashboard', action: 'view' }] },
  { match: (path) => path.startsWith('/admin/access'), required: [] },
  { match: (path) => path === '/sales/contracts', required: [
    { department: 'sales', resource: 'quotes', action: 'view' },
    { department: 'finance', resource: 'invoices', action: 'view' },
    { department: 'finance', resource: 'incomingBills', action: 'view' },
  ] },
  { match: (path) => path === '/sales/archive', required: [
    { department: 'sales', resource: 'contracts', action: 'view' },
    { department: 'hr', resource: 'contracts', action: 'view' },
    { department: 'operations', resource: 'contracts', action: 'view' },
    { department: 'governance', resource: 'documents', action: 'view' },
  ] },
  { match: (path) => path.startsWith('/sales/quotes') || path.startsWith('/crm/quote/'), required: [{ department: 'sales', resource: 'quotes', action: 'view' }] },
  { match: (path) => path.startsWith('/crm/'), required: [{ department: 'crm', resource: 'orders', action: 'view' }] },
  { match: (path) => path.startsWith('/projects/freelancer-archive'), required: [{ department: 'operations', resource: 'freelancers', action: 'view' }] },
  { match: (path) => path === '/projects', required: [{ department: 'operations', resource: 'projects', action: 'view' }] },
  { match: (path) => path === '/tasks' || path === '/calendar', required: [{ department: 'operations', resource: 'tasks', action: 'view' }] },
  { match: (path) => path === '/finance', required: [{ department: 'finance', resource: 'reports', action: 'view' }] },
  { match: (path) => path.startsWith('/finance/invoices'), required: [{ department: 'finance', resource: 'invoices', action: 'view' }] },
  { match: (path) => path.startsWith('/finance/expenses'), required: [
    { department: 'finance', resource: 'expenses', action: 'view' },
    { department: 'finance', resource: 'invoices', action: 'view' },
    { department: 'finance', resource: 'incomingBills', action: 'view' },
    { department: 'hr', resource: 'payroll', action: 'view' },
  ] },
  { match: (path) => path.startsWith('/finance/fixed-expenses'), required: [{ department: 'finance', resource: 'fixedExpenses', action: 'view' }] },
  { match: (path) => path.startsWith('/finance/freelance'), required: [
    { department: 'finance', resource: 'freelanceFinance', action: 'view' },
    { department: 'operations', resource: 'projects', action: 'view' },
  ] },
  { match: (path) => path.startsWith('/finance/investors'), required: [{ department: 'finance', resource: 'investors', action: 'view' }] },
  { match: (path) => path.startsWith('/finance/cash-flow') || path.startsWith('/finance/pl'), required: [{ department: 'finance', resource: 'reports', action: 'view' }] },
  { match: (path) => path.startsWith('/marketing'), required: [{ department: 'marketing', resource: 'content', action: 'view' }] },
  { match: (path) => path === '/hr', required: [{ department: 'hr', resource: 'employees', action: 'view' }] },
  { match: (path) => path === '/hr/admin-control', required: [
    { department: 'hr', resource: 'employees', action: 'view' },
    { department: 'hr', resource: 'payroll', action: 'view' },
    { department: 'hr', resource: 'performance', action: 'view' },
  ] },
  { match: (path) => path.startsWith('/hr/payroll'), required: [{ department: 'hr', resource: 'payroll', action: 'view' }] },
  { match: (path) => path.startsWith('/hr/performance'), required: [{ department: 'hr', resource: 'performance', action: 'view' }, { department: 'hr', resource: 'employees', action: 'view' }] },
];

export function getRoutePermissions(path: string): PermissionRequirement[] | null {
  return ROUTE_PERMISSIONS.find((item) => item.match(path))?.required ?? null;
}

export function canAccessRoute(department: Department, role: Role, path: string): boolean {
  if (role === 'admin') return true;
  if (SHARED_ROUTES.some((route) => path === route || path.startsWith(`${route}/`))) return true;
  const allowedPrefixes = DEPARTMENT_ROUTES[department] ?? [];
  return allowedPrefixes.some((prefix) => path === prefix || path.startsWith(`${prefix}/`));
}

export function getDepartmentNavItems(department: Department, role: Role) {
  const items: Array<{ path: string; label: string }> = [
    { path: '/', label: 'dashboard' as const },
    { path: '/assistant', label: 'assistant' as const },
  ];
  if (role === 'admin' || department === 'finance') items.splice(1, 0, { path: '/finance', label: 'finance' as const });
  if (role === 'admin' || department === 'operations') items.splice(role === 'admin' ? 2 : 1, 0, { path: '/operations', label: 'operations' as const });
  if (role === 'admin' || department === 'hr') items.splice(items.length - 1, 0, { path: '/hr', label: 'hr' as const });
  return items;
}