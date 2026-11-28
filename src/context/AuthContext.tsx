import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { auth } from '@/firebase/config';
import { fetchEmployeeByUid } from '@/services/firestore/employees';
import { endAdminSession, getPermissionContext, loginAdmin, type AdminPermissionContext } from '@/services/dbService';
import type { Employee } from '@/types/employee';

interface AuthContextValue {
  user: User | null;
  employee: Employee | null;
  loading: boolean;
  adminData: AdminPermissionContext | null;
  verifyAdminCredentials: (email: string, pass: string) => Promise<boolean>;
  logoutAdmin: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);
const SESSION_TOKEN_KEY = 'noorcast_app_session_token';
const SESSION_PROFILE_KEY = 'noorcast_admin_profile';

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [employee, setEmployee] = useState<Employee | null>(null);
  const [adminData, setAdminData] = useState<AdminPermissionContext | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    localStorage.removeItem('noorcast_admin_session');
    localStorage.removeItem('noorcast_company_profile');
    localStorage.removeItem('hr-payroll-data');
    localStorage.removeItem('currentUser');
    localStorage.removeItem('adminUser');
    localStorage.removeItem('userEmail');
    [
      'Orders', 'Projects', 'Tasks', 'HR', 'Expenses', 'FixedExpenses', 'Investors', 'AuditLogs',
      'HRActionLogs', 'FreelanceSheet', 'FreelanceFinance', 'InvoicesSheet', 'IncomingBillsSheet',
      'CompanyProfile', 'ClientContracts', 'EmployeeContracts', 'FreelancerContracts',
      'GeneralDocuments', 'MarketingSocial', 'Quotes'
    ].forEach((sheet) => localStorage.removeItem(`noorcast_cache_${sheet}`));

    let alive = true;
    let authReady = false;
    let permissionReady = false;
    const finishLoading = () => {
      if (alive && authReady && permissionReady) setLoading(false);
    };

    const token = sessionStorage.getItem(SESSION_TOKEN_KEY);
    if (token) {
      void getPermissionContext().then((context) => {
        if (!alive) return;
        sessionStorage.setItem(SESSION_PROFILE_KEY, JSON.stringify(context));
        setAdminData(context);
      }).catch(() => {
        sessionStorage.removeItem(SESSION_TOKEN_KEY);
        sessionStorage.removeItem(SESSION_PROFILE_KEY);
        if (alive) setAdminData(null);
      }).finally(() => {
        permissionReady = true;
        finishLoading();
      });
    } else {
      sessionStorage.removeItem(SESSION_PROFILE_KEY);
      permissionReady = true;
    }

    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      try {
        setEmployee(firebaseUser ? await fetchEmployeeByUid(firebaseUser.uid) : null);
      } catch (error) {
        console.error('تعذر تحميل ملف الموظف:', error);
        setEmployee(null);
      } finally {
        authReady = true;
        finishLoading();
      }
    });

    return () => {
      alive = false;
      unsubscribe();
    };
  }, []);

  const verifyAdminCredentials = async (email: string, pass: string): Promise<boolean> => {
    try {
      const session = await loginAdmin(email, pass);
      sessionStorage.setItem(SESSION_TOKEN_KEY, session.token);
      sessionStorage.setItem(SESSION_PROFILE_KEY, JSON.stringify(session.user));
      setAdminData(session.user);
      return true;
    } catch (error) {
      console.error('تعذر التحقق من بيانات الدخول:', error);
      return false;
    }
  };

  const logoutAdmin = () => {
    const token = sessionStorage.getItem(SESSION_TOKEN_KEY);
    if (token) void endAdminSession(token);
    setAdminData(null);
    sessionStorage.removeItem(SESSION_TOKEN_KEY);
    sessionStorage.removeItem(SESSION_PROFILE_KEY);
  };

  return <AuthContext.Provider value={{ user, employee, loading, adminData, verifyAdminCredentials, logoutAdmin }}>{children}</AuthContext.Provider>;
}

export function useAuthContext() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuthContext must be used within AuthProvider');
  return context;
}