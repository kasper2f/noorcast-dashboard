import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { auth } from '@/firebase/config';
import { fetchEmployeeByUid } from '@/services/firestore/employees';
import { endAdminSession, loginAdmin } from '@/services/dbService';
import type { Employee } from '@/types/employee';

interface AuthContextValue {
  user: User | null;
  employee: Employee | null;
  loading: boolean;
  adminData: { email: string; username: string; role: string } | null;
  verifyAdminCredentials: (email: string, pass: string) => Promise<boolean>;
  logoutAdmin: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [employee, setEmployee] = useState<Employee | null>(null);
  const [adminData, setAdminData] = useState<{ email: string; username: string; role: string } | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Remove credentials and finance snapshots written by the previous client-side login flow.
    localStorage.removeItem('noorcast_admin_session');
    localStorage.removeItem('noorcast_cache_Admins');
    localStorage.removeItem('noorcast_cache_InvoicesSheet');
    localStorage.removeItem('noorcast_cache_IncomingBillsSheet');
    localStorage.removeItem('noorcast_cache_ExpensesSheet');
    localStorage.removeItem('noorcast_cache_CompanyProfile');
    localStorage.removeItem('noorcast_company_profile');

    const savedToken = sessionStorage.getItem('noorcast_app_session_token');
    const savedAdmin = sessionStorage.getItem('noorcast_admin_profile');
    if (savedToken && savedAdmin) {
      try {
        setAdminData(JSON.parse(savedAdmin));
      } catch {
        sessionStorage.removeItem('noorcast_app_session_token');
        sessionStorage.removeItem('noorcast_admin_profile');
      }
    } else {
      sessionStorage.removeItem('noorcast_app_session_token');
      sessionStorage.removeItem('noorcast_admin_profile');
    }

    // 2. الاستماع لحالة Firebase Auth
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);

      if (firebaseUser) {
        const employeeData = await fetchEmployeeByUid(firebaseUser.uid);
        setEmployee(employeeData);
      } else {
        setEmployee(null);
      }

      setLoading(false);
    });

    return unsubscribe;
  }, []);

  // Credentials are checked by Apps Script; the browser receives only a short-lived session token.
  const verifyAdminCredentials = async (email: string, pass: string): Promise<boolean> => {
    try {
      const session = await loginAdmin(email, pass);
      sessionStorage.setItem('noorcast_app_session_token', session.token);
      sessionStorage.setItem('noorcast_admin_profile', JSON.stringify(session.user));
      setAdminData(session.user);
      return true;
    } catch (error) {
      console.error('تعذر التحقق من بيانات الدخول:', error);
      return false;
    }
  };

  // دالة تسجيل الخروج للمشرف
  const logoutAdmin = () => {
    const token = sessionStorage.getItem('noorcast_app_session_token');
    if (token) void endAdminSession(token);
    setAdminData(null);
    sessionStorage.removeItem('noorcast_app_session_token');
    sessionStorage.removeItem('noorcast_admin_profile');
  };

  return (
    <AuthContext.Provider value={{ user, employee, loading, adminData, verifyAdminCredentials, logoutAdmin }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuthContext() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuthContext must be used within AuthProvider');
  }
  return context;
}
