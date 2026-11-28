import { initializeApp, getApps, getApp } from 'firebase/app';
import { getMessaging, getToken, onMessage } from 'firebase/messaging';

// رابط الـ Web App الخاص بـ Google Sheets السحابي
const GOOGLE_SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbzlL0sfoWhBFXXoLd9ZiPu6boq9WvLlalu4_kf6DkXMdQtmf-XMM32Hxrq0TzFPga3K/exec';
const ADMIN_SESSION_TOKEN_KEY = 'noorcast_app_session_token';
const PRIVATE_SHEET_ACTIONS = new Set([
  'get', 'getCompanyProfile', 'getProjects', 'getTasks', 'getExpenses', 'getFixedExpenses', 'getHR', 'getPayroll',
  'getInvestors', 'getAuditLogs', 'getHRActionLogs', 'getFreelance', 'getFreelanceFinance', 'getInvoices',
  'getIncomingBills', 'getClientContracts', 'getEmployeeContracts', 'getFreelancerContracts',
  'getGeneralDocuments', 'getMarketingSocial', 'getQuotes'
]);

export type PermissionAction = 'view' | 'create' | 'edit' | 'delete' | 'approve' | 'export' | 'manage';
export type PermissionEntry = { department: string; resource: string; action: PermissionAction; effect: 'ALLOW' };
export type AdminPermissionContext = {
  email: string; username: string; role: string; roleId: string; department: string;
  isSuperAdmin: boolean; managedDepartments: string[]; managedUsers: string[]; permissions: PermissionEntry[];
};

type ScriptResponse<T = unknown> = {
  ok?: boolean;
  success?: boolean;
  error?: string;
  data?: T;
  session?: { token: string; user: AdminPermissionContext; expiresInSeconds?: number };
  record?: T;
};

// 🛡️ ذاكرة مؤقتة محلية لمنع اختفاء البيانات وتذبذب الشاشات (In-Memory Fallback Cache)
const memoryCache: { [key: string]: { data: any, timestamp: number } } = {};

// ⏱️ تتبع آخر عمليات الحفظ/الحذف لمنع استبدال البيانات الجديدة بنسخة قديمة من السيرفر
const recentWriteTimestamps: { [key: string]: number } = {};

function parseItemsSafe(items: any): any[] {
  if (Array.isArray(items)) return items;
  if (typeof items === 'string' && items.trim()) {
    try {
      const parsed = JSON.parse(items);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }
  return [];
}

function normalizeSheetItems(action: string, rows: any): any {
  if (!Array.isArray(rows)) return rows;
  if (action === 'getInvoices' || action === 'getQuotes' || action === 'getIncomingBills') {
    return rows.map((row: any) => ({
      ...row,
      items: parseItemsSafe(row.items)
    }));
  }
  return rows;
}

function persistLocalCache(cacheKey: string, data: any, notifyUI: boolean = true) {
  if (data === undefined || data === null) return;
  if (typeof data === 'object' && !Array.isArray(data) && (data.ok === false || data.error)) return;

  memoryCache[cacheKey] = { data, timestamp: Date.now() };
  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem(`noorcast_cache_${cacheKey}`, JSON.stringify(data));
      if (notifyUI) {
        window.dispatchEvent(new CustomEvent('noorcast-cache-updated', {
          detail: { action: cacheKey, tabName: cacheKey, data }
        }));
      }
    } catch {}
  }
}

export function getInstantCache<T = any[]>(cacheKey: string, fallback: T = [] as unknown as T): T {
  if (memoryCache[cacheKey]?.data) return memoryCache[cacheKey].data as T;
  if (typeof window !== 'undefined') {
    try {
      const saved = localStorage.getItem(`noorcast_cache_${cacheKey}`);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return normalizeSheetItems(cacheKey, parsed) as T;
      }
    } catch {}
  }
  return fallback;
}

export function subscribeToCacheUpdates(cacheKey: string, callback: (newData: any) => void) {
  if (typeof window === 'undefined') return () => {};
  const handler = (event: Event) => {
    const customEvent = event as CustomEvent;
    if (customEvent.detail?.action === cacheKey || customEvent.detail?.tabName === cacheKey) {
      callback(customEvent.detail.data);
    }
  };
  window.addEventListener('noorcast-cache-updated', handler);
  return () => window.removeEventListener('noorcast-cache-updated', handler);
}

function upsertLocalCacheRecord(cacheKey: string, record: any, idField: string = 'id') {
  recentWriteTimestamps[cacheKey] = Date.now();
  const current = getInstantCache<any[]>(cacheKey, []);
  const targetId = String(record?.[idField] || '');
  const normalizedRecord = (cacheKey === 'getInvoices' || cacheKey === 'getQuotes' || cacheKey === 'getIncomingBills')
    ? { ...record, items: parseItemsSafe(record.items) }
    : record;

  let updated: any[];
  if (targetId && current.some((item: any) => String(item?.[idField] || '') === targetId)) {
    updated = current.map((item: any) =>
      String(item?.[idField] || '') === targetId ? { ...item, ...normalizedRecord } : item
    );
  } else {
    updated = [normalizedRecord, ...current];
  }
  persistLocalCache(cacheKey, updated, true);
}

function removeLocalCacheRecord(cacheKey: string, id: string, idField: string = 'id') {
  recentWriteTimestamps[cacheKey] = Date.now();
  const current = getInstantCache<any[]>(cacheKey, []);
  const updated = current.filter((item: any) => String(item?.[idField] || '') !== String(id));
  persistLocalCache(cacheKey, updated, true);
}

async function postScriptAction<T = unknown>(payload: Record<string, unknown>): Promise<ScriptResponse<T>> {
  const response = await fetch(GOOGLE_SCRIPT_URL, {
    method: 'POST',
    mode: 'cors',
    headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
    body: JSON.stringify(payload),
  });
  if (!response.ok) throw new Error(`Google Apps Script returned ${response.status}`);
  const result = await response.json() as ScriptResponse<T>;
  if (result.ok === false || result.success === false || result.error) {
    throw new Error(result.error || 'تعذر إكمال العملية في Google Sheets.');
  }
  return result;
}

async function postPrivateAction<T = unknown>(payload: Record<string, unknown>): Promise<ScriptResponse<T>> {
  const token = typeof window !== 'undefined' ? sessionStorage.getItem(ADMIN_SESSION_TOKEN_KEY) : null;
  if (!token) throw new Error('انتهت الجلسة. سجّل الدخول مجددًا.');
  return postScriptAction<T>({ ...payload, authToken: token });
}

export async function loginAdmin(email: string, password: string) {
  const result = await postScriptAction({ action: 'loginAdmin', email, password });
  if (!result.session?.token || !result.session.user) throw new Error('بيانات الدخول غير صحيحة.');
  return result.session;
}

export async function endAdminSession(token: string): Promise<void> {
  try {
    await postScriptAction({ action: 'logoutAdmin', authToken: token });
  } catch {
    // Local logout still succeeds if the Apps Script endpoint is temporarily unavailable.
  }
}

export async function getPermissionContext(): Promise<AdminPermissionContext> {
  const result = await postPrivateAction<AdminPermissionContext>({ action: 'getPermissionContext' });
  if (!result.data) throw new Error('تعذر تحميل صلاحيات الحساب.');
  return result.data;
}

export type AccessControlData = {
  users: Array<AdminPermissionContext & { active: boolean }>;
  roles: Array<{ roleId: string; name: string; description: string; isSystem: boolean }>;
  catalog: Array<{ department: string; resource: string; actions: PermissionAction[] }>;
  rolePermissions: Array<{ roleId: string; department: string; resource: string; action: PermissionAction; effect: 'ALLOW' | 'DENY' }>;
  userPermissions: Array<{ email: string; department: string; resource: string; action: PermissionAction; effect: 'ALLOW' | 'DENY' }>;
  canManageRoles: boolean;
  actor: AdminPermissionContext;
};

export async function getAccessControlData(): Promise<AccessControlData> {
  const result = await postPrivateAction<AccessControlData>({ action: 'getAccessControlData' });
  if (!result.data) throw new Error('تعذر تحميل إدارة الصلاحيات.');
  return result.data;
}

export async function saveUserPermission(data: { email: string; department: string; resource: string; permissionAction: PermissionAction; effect: 'ALLOW' | 'DENY' | 'INHERIT' }) {
  return postPrivateAction({ action: 'saveUserPermission', ...data });
}

export async function saveUserPermissionsBulk(items: Array<{ email: string; department: string; resource: string; permissionAction: PermissionAction; effect: 'ALLOW' | 'DENY' | 'INHERIT' }>) {
  return postPrivateAction({ action: 'saveUserPermissionsBulk', items });
}

export async function saveAccessUser(data: { email: string; username: string; roleId: string; department: string; active: boolean; password?: string; managedDepartments: string[]; managedUsers: string[] }) {
  return postPrivateAction({ action: 'saveUser', ...data });
}

export async function saveAccessRole(data: { roleId: string; name: string; description: string }) {
  return postPrivateAction({ action: 'saveRole', ...data });
}

export async function saveRolePermission(data: { roleId: string; department: string; resource: string; permissionAction: PermissionAction; effect: 'ALLOW' | 'DENY' | 'INHERIT' }) {
  return postPrivateAction({ action: 'saveRolePermission', ...data });
}

export async function saveCouponToSheet(data: { code: string; discount: number | string; active: boolean }) {
  upsertLocalCacheRecord('Coupons', { Code: data.code, DiscountPercentage: data.discount, Active: String(data.active) }, 'Code');
  return postPrivateAction({ action: 'saveCoupon', ...data });
}

export async function deleteHRActionFromSheet(actionId: string) {
  removeLocalCacheRecord('getHRActionLogs', actionId, 'actionId');
  return postPrivateAction({ action: 'deleteHRAction', actionId });
}

async function getPrivateSheet<T = unknown[]>(action: string, forceRefresh: boolean = false): Promise<T> {
  const token = typeof window !== 'undefined' ? sessionStorage.getItem(ADMIN_SESSION_TOKEN_KEY) : null;
  if (!token) throw new Error('انتهت الجلسة. سجّل الدخول مجددًا.');

  const cached = getInstantCache<any[] | null>(action, null);
  const hasCachedData = Array.isArray(cached) && cached.length > 0;

  const fetchAndCache = async (): Promise<T> => {
    const result = await postPrivateAction<T>({ action: 'getPrivateSheet', resource: action });
    const rawData = (result.data ?? []) as T;
    const normalized = normalizeSheetItems(action, rawData) as T;

    if (Array.isArray(normalized) && normalized.length === 0 && hasCachedData) {
      return cached as unknown as T;
    }

    persistLocalCache(action, normalized, true);
    return normalized;
  };

  if (!forceRefresh && hasCachedData) {
    if (typeof window !== 'undefined') {
      const lastWrite = recentWriteTimestamps[action] || 0;
      const elapsed = Date.now() - lastWrite;
      const delay = elapsed < 4000 ? (4000 - elapsed) : 150;
      setTimeout(() => {
        fetchAndCache().catch(() => {});
      }, delay);
    }
    return cached as unknown as T;
  }

  try {
    return await fetchAndCache();
  } catch (error) {
    if (hasCachedData) {
      console.warn(`📦 تم تحميل [${action}] من التخزين المحلي بسبب تعذر الاتصال بالسحابة.`);
      return cached as unknown as T;
    }
    throw error;
  }
}

// إعدادات Firebase المشتركة
const firebaseConfig = {
  apiKey: "AIzaSyBuASn2zREWSf9w4klqsrkn_IsUiOoM8hc",
  authDomain: "noorcast-53ecf.firebaseapp.com",
  projectId: "noorcast-53ecf",
  storageBucket: "noorcast-53ecf.firebasestorage.app",
  messagingSenderId: "126242239603",
  appId: "1:126242239603:web:9834da65953f0ef9066606",
  databaseURL: "https://noorcast-53ecf-default-rtdb.firebaseio.com/"
};

export const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();

const validateAndAlertEmptyData = (data: any, tabName: string) => {
  const isEmpty = !data || (Array.isArray(data) && data.length === 0) || (typeof data === 'object' && Object.keys(data).length === 0);
  
  if (isEmpty) {
    if (memoryCache[tabName] && memoryCache[tabName].data) {
      console.warn(`⚠️ تذبذب في سحابة قوقل: تبويب [${tabName}] أعاد بيانات فارغة، وتم استرجاع آخر نسخة ناجحة تلقائياً.`);
      return memoryCache[tabName].data;
    }
    
    if (typeof window !== 'undefined') {
      try {
        const localSaved = localStorage.getItem(`noorcast_cache_${tabName}`);
        if (localSaved) {
          const parsed = JSON.parse(localSaved);
          if (Array.isArray(parsed) && parsed.length > 0) return parsed;
        }
      } catch (e) {}
    }

    console.warn(`⚠️ تنبيه: تبويب أو جدول [${tabName}] فارغ تماماً ولا يحتوي على بيانات.`);
    return data;
  }

  persistLocalCache(tabName, data, true);
  return data;
};

const safeFetchFromSheet = async (actionQuery: string, tabName: string, forceRefresh: boolean = false, fallbackValue: any = []) => {
  if (PRIVATE_SHEET_ACTIONS.has(actionQuery)) return getPrivateSheet(actionQuery, forceRefresh);

  if (!forceRefresh && typeof window !== 'undefined') {
    try {
      const localSaved = localStorage.getItem(`noorcast_cache_${tabName}`);
      if (localSaved) {
        const parsed = JSON.parse(localSaved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setTimeout(async () => {
            try {
              const bgRes = await fetch(`${GOOGLE_SCRIPT_URL}?action=${actionQuery}&_t=${Date.now()}`);
              if (bgRes.ok) {
                const bgData = await bgRes.json();
                if (Array.isArray(bgData) && bgData.length > 0) {
                  persistLocalCache(tabName, bgData, true);
                }
              }
            } catch (err) {}
          }, 150);
          return parsed;
        }
      }
    } catch (e) {}
  }

  try {
    const response = await fetch(`${GOOGLE_SCRIPT_URL}?action=${actionQuery}&_t=${Date.now()}`);
    if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
    
    const data = await response.json();
    return validateAndAlertEmptyData(data, tabName);
  } catch (error) {
    console.error(`خطأ في جلب بيانات [${tabName}]:`, error);
    
    if (memoryCache[tabName] && memoryCache[tabName].data) {
      return memoryCache[tabName].data;
    }
    
    if (typeof window !== 'undefined') {
      try {
        const localSaved = localStorage.getItem(`noorcast_cache_${tabName}`);
        if (localSaved) return JSON.parse(localSaved);
      } catch (e) {}
    }
    
    return fallbackValue;
  }
};

export const requestNotificationPermission = async () => {
  try {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      alert('عذراً، متصفحك الحالي لا يدعم الإشعارات الفورية.');
      return null;
    }

    const permission = await Notification.requestPermission();
    if (permission === 'granted') {
      let token = 'noorcast-token-' + Math.random().toString(36).substring(2) + Date.now();
      
      try {
        let registration = await navigator.serviceWorker.getRegistration();
        if (!registration && 'serviceWorker' in navigator) {
          registration = await navigator.serviceWorker.register('/firebase-messaging-sw.js', { scope: '/' }).catch(() => undefined);
        }
        if (registration && 'ready' in navigator.serviceWorker) {
          await navigator.serviceWorker.ready;
        }

        const messaging = getMessaging(app);
        const fcmToken = await getToken(messaging, { 
          vapidKey: 'BDPwZ_Eb6m39a4W1yHB4Qkd8KhFsukCrHxNZT81xsO764mrjbOSxlsO7dtLQPi8a2nBRD9Dj9khoUcw4jsk7Qqw',
          serviceWorkerRegistration: registration ?? undefined
        }).catch(() => null);

        if (fcmToken) token = fcmToken;
      } catch (err) {}

      localStorage.setItem('fcm_token', token);
      localStorage.setItem('notifications_enabled', 'true');

      await postPrivateAction({ action: 'saveFCMToken', token }).catch(() => {});

      alert('تم تفعيل إشعارات الجوال والداشبورد السحابية بنجاح تام! 🔔🚀');
      return token;
    } else {
      alert('تم رفض إذن الإشعارات من المتصفح.');
    }
  } catch (error) {
    console.error('An error occurred while requesting notification permission: ', error);
  }
  return null;
};

export const onForegroundMessage = (callback?: (payload: any) => void) => {
  try {
    const messaging = getMessaging(app);
    onMessage(messaging, (payload) => {
      if (callback) callback(payload);
    });
  } catch (e) {}
};

export const uploadFileToCloudinary = async (file: File): Promise<string> => {
  try {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('upload_preset', 'noorcast_preset'); 

    const response = await fetch('https://api.cloudinary.com/v1_1/dfwfh4xzb/auto/upload', {
      method: 'POST',
      body: formData,
    });

    const data = await response.json();
    if (data.secure_url) return data.secure_url;
    throw new Error(data.error?.message || 'فشل رفع الملف إلى السحابة');
  } catch (error) {
    console.error("Cloudinary upload error:", error);
    throw error;
  }
};

export const logDashboardAction = async (action: string, target: string, details: string) => {
  try {
    if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent('dashboard-activity', { detail: { action, target, details } }));
    await postPrivateAction({ type: 'AUDIT_LOG', action, target, details });
  } catch (error) {}
};

export const getAuditLogs = async (forceRefresh = false) => getPrivateSheet<any[]>('getAuditLogs', forceRefresh);
export const getHRActionLogs = async (forceRefresh = false) => getPrivateSheet<any[]>('getHRActionLogs', forceRefresh);

export const updateEmployeeStatusInSheet = async (username: string, newStatus: string) => {
  await postPrivateAction({ action: 'updateHRStatus', username, status: newStatus });
};

export const nominateEmployeeForExcellence = async (nominationData: { employeeUsername: string; reason: string; weekTitle?: string; }) => {
  const result = await postPrivateAction({ action: 'addExcellenceNomination', timestamp: new Date().toISOString(), ...nominationData });
  await logDashboardAction('EXCELLENCE_NOMINATION', `@${nominationData.employeeUsername}`, `تم ترشيح الموظف لجائزة التميز: ${nominationData.reason}`);
  return result;
};

export const submitAdministrativeAction = async (actionData: { employeeUsername: string; actionType: string; amount: number; reason: string; }) => {
  return postPrivateAction({ action: 'addHRAction', timestamp: new Date().toISOString(), ...actionData });
};

// ==========================================
// 📥 دوال الجلب (تقرأ من localStorage فوراً وتحدث في الخلفية)
// ==========================================

export const getOrders = async (forceRefresh = false) => safeFetchFromSheet('get', 'Orders', forceRefresh);
export const getServices = async (forceRefresh = false) => {
  const data = await safeFetchFromSheet('getServices', 'Services', forceRefresh);
  return Array.isArray(data) ? data.map((s: any) => ({ ...s, category: s.category ? String(s.category).trim() : 'أخرى' })) : [];
};
export const getCoupons = async (forceRefresh = false) => safeFetchFromSheet('getCoupons', 'Coupons', forceRefresh);
export const getExpensesSheet = async (forceRefresh = false) => {
  const validData = await getPrivateSheet<any[]>('getExpenses', forceRefresh);
  if (Array.isArray(validData)) {
    return validData.filter((item: any) => {
      const desc = String(item.description || '').toLowerCase();
      const amt = Number(item.amount || 0);
      return amt !== 5750 && !desc.includes('مقدم فاتورة') && !desc.includes('inv-2026-001');
    });
  }
  return [];
};
export const getHREmployeesSheet = async (forceRefresh = false) => getPrivateSheet<any[]>('getHR', forceRefresh);
export const getHRPayrollSheet = async (forceRefresh = false) => getPrivateSheet<any[]>('getPayroll', forceRefresh);
export const getInvestorsSheet = async (forceRefresh = false) => getPrivateSheet<any[]>('getInvestors', forceRefresh);
export const getInvoicesSheet = async (forceRefresh = false) => getPrivateSheet<any[]>('getInvoices', forceRefresh);
export const getIncomingBillsSheet = async (forceRefresh = false) => getPrivateSheet<any[]>('getIncomingBills', forceRefresh);
export const getClientContractsSheet = async (forceRefresh = false) => safeFetchFromSheet('getClientContracts', 'ClientContracts', forceRefresh);
export const getEmployeeContractsSheet = async (forceRefresh = false) => safeFetchFromSheet('getEmployeeContracts', 'EmployeeContracts', forceRefresh);
export const getFreelancerContractsSheet = async (forceRefresh = false) => safeFetchFromSheet('getFreelancerContracts', 'FreelancerContracts', forceRefresh);
export const getGeneralDocumentsSheet = async (forceRefresh = false) => safeFetchFromSheet('getGeneralDocuments', 'GeneralDocuments', forceRefresh);
export const getMarketingSocialSheet = async (forceRefresh = false) => safeFetchFromSheet('getMarketingSocial', 'MarketingSocial', forceRefresh);
export const getQuotesSheet = async (forceRefresh = false) => getPrivateSheet<any[]>('getQuotes', forceRefresh);
export const getFreelanceSheet = async (forceRefresh = false) => safeFetchFromSheet('getFreelance', 'FreelanceSheet', forceRefresh);
export const getFreelanceFinanceSheet = async (forceRefresh = false) => getPrivateSheet<any[]>('getFreelanceFinance', forceRefresh);
export const getProjects = async (forceRefresh = false) => safeFetchFromSheet('getProjects', 'Projects', forceRefresh);
export const getTasks = async (forceRefresh = false) => safeFetchFromSheet('getTasks', 'Tasks', forceRefresh);

// ==========================================
// 📤 دوال الحفظ والتحديث والحذف (مع مزامنة localStorage الفورية)
// ==========================================

export const updateOrderStatus = async (orderId: string, status: string, _lastContactedBy?: string, notes?: string) => {
  const result = await postPrivateAction({ action: 'update', orderId, status, notes });
  upsertLocalCacheRecord('get', { orderId, status, ...(notes ? { notes } : {}) }, 'orderId');
  await logDashboardAction('UPDATE_ORDER', `Order #${orderId}`, `تم تحديث حالة الطلب إلى [${status}]`);
  return result;
};

export const addService = async (serviceData: any) => {
  const result = await postPrivateAction({ action: 'addService', ...serviceData });
  upsertLocalCacheRecord('Services', { id: serviceData.id || Date.now().toString(), ...serviceData }, 'id');
  await logDashboardAction('ADD_SERVICE', serviceData.title || 'New Service', 'تمت إضافة خدمة جديدة');
  return result;
};

export const updateService = async (serviceData: any) => {
  const result = await postPrivateAction({ action: 'updateService', ...serviceData });
  upsertLocalCacheRecord('Services', serviceData, 'id');
  await logDashboardAction('UPDATE_SERVICE', serviceData.title || `Service #${serviceData.id}`, 'تم تحديث بيانات الخدمة');
  return result;
};

export const deleteService = async (serviceId: string) => {
  const result = await postPrivateAction({ action: 'deleteService', serviceId });
  removeLocalCacheRecord('Services', serviceId, 'id');
  await logDashboardAction('DELETE_SERVICE', `Service #${serviceId}`, 'تم حذف الخدمة');
  return result;
};

export const saveExpenseToSheet = async (expenseData: any) => {
  try {
    const record = { id: expenseData.id || String(Date.now()), ...expenseData };
    await postPrivateAction({ action: 'addExpense', ...record });
    upsertLocalCacheRecord('getExpenses', record, 'id');
    await logDashboardAction('SAVE_EXPENSE', expenseData.description, `تم حفظ مصروف بمبلغ ${expenseData.amount} ر.س`);
    return "Success";
  } catch (error) {
    throw error;
  }
};

export const addHREntryToSheet = async (hrData: any) => {
  const result = await postPrivateAction({ action: 'addHR', ...hrData });
  upsertLocalCacheRecord('getHR', { employeeId: hrData.id || Date.now(), ...hrData }, 'employeeId');
  await logDashboardAction('ADD_HR_EMPLOYEE', hrData.name || 'Employee', `تمت إضافة الموظف براتب ${hrData.salary || 0} ر.س`);
  return result;
};

export const savePayrollEntryToSheet = async (hrData: any) => {
  const result = await postPrivateAction({ action: 'savePayrollEntry', ...hrData });
  upsertLocalCacheRecord('getPayroll', { employeeId: hrData.id || Date.now(), ...hrData }, 'employeeId');
  await logDashboardAction('SAVE_PAYROLL_ENTRY', hrData.name || 'Payroll record', 'تم حفظ سجل الرواتب');
  return result;
};

export const deletePayrollEntryFromSheet = async (id: string) => {
  const result = await postPrivateAction({ action: 'deletePayrollEntry', id });
  removeLocalCacheRecord('getPayroll', id, 'employeeId');
  await logDashboardAction('DELETE_PAYROLL_RECORD', id, 'تم حذف سجل رواتب');
  return result;
};

export const updateInvestorPayoutStatusToSheet = async (investorId: string, payoutStatus: string) => {
  const res = await postPrivateAction({ action: 'updateInvestorPayoutStatus', investorId, payoutStatus });
  upsertLocalCacheRecord('getInvestors', { investorId, payoutStatus }, 'investorId');
  return res;
};

export const deleteInvestorFromSheet = async (investorId: string) => {
  const res = await postPrivateAction({ action: 'deleteInvestor', investorId });
  removeLocalCacheRecord('getInvestors', investorId, 'investorId');
  return res;
};

export const saveInvestorToSheet = async (investorData: any) => {
  try {
    await postPrivateAction({ action: 'saveInvestor', ...investorData });
    upsertLocalCacheRecord('getInvestors', investorData, 'investorId');
    await logDashboardAction('SAVE_INVESTOR', investorData.name, `تم حفظ بيانات المستثمر بنسبة ملكية ${investorData.ownershipPercentage}%`);
    return "Success";
  } catch (error) {
    throw error;
  }
};

export const saveInvoiceToSheet = async (invoiceData: any) => {
  try {
    const payload = {
      ...invoiceData,
      items: typeof invoiceData.items === 'object' ? JSON.stringify(invoiceData.items) : (invoiceData.items || '[]'),
      discount: invoiceData.discount || 0
    };

    const result = await postPrivateAction({ action: 'saveInvoice', ...payload });
    const savedRecord = (result.record ?? result.data ?? invoiceData) as any;
    upsertLocalCacheRecord('getInvoices', savedRecord, 'id');
    await logDashboardAction('SAVE_INVOICE', savedRecord.number || invoiceData.number || 'Invoice', `تم حفظ الفاتورة بقيمة ${savedRecord.amount || invoiceData.amount || 0} ر.س`);
    return result.record ?? result.data ?? 'Success';
  } catch (error) {
    throw error;
  }
};

export const saveIncomingBillToSheet = async (billData: any) => {
  try {
    const result = await postPrivateAction({ action: 'saveIncomingBill', ...billData });
    const savedRecord = (result.record ?? result.data ?? billData) as any;
    upsertLocalCacheRecord('getIncomingBills', savedRecord, 'id');
    await logDashboardAction('SAVE_INCOMING_BILL', savedRecord.supplier || billData.supplier || 'Bill', `تم حفظ الفاتورة الواردة بقيمة ${savedRecord.amount || billData.amount} ر.س`);
    return result.record ?? result.data ?? 'Success';
  } catch (error) {
    throw error;
  }
};

export const issueInvoiceToSheet = async (id: string) => {
  const result = await postPrivateAction({ action: 'issueInvoice', id });
  const issuedRecord = (result.record ?? result.data) as any;
  if (issuedRecord) upsertLocalCacheRecord('getInvoices', issuedRecord, 'id');
  return issuedRecord;
};

export const updateInvoicePaymentStatusToSheet = async (id: string, status: string) => {
  const res = await postPrivateAction({ action: 'updateInvoicePaymentStatus', id, status });
  upsertLocalCacheRecord('getInvoices', { id, status }, 'id');
  return res;
};

export const updateInvoiceFileToSheet = async (id: string, fileUrl: string) => {
  const res = await postPrivateAction({ action: 'updateInvoiceFile', id, fileUrl });
  upsertLocalCacheRecord('getInvoices', { id, fileUrl }, 'id');
  return res;
};

export const updateIncomingBillPaymentStatusToSheet = async (id: string, status: string) => {
  const res = await postPrivateAction({ action: 'updateIncomingBillPaymentStatus', id, status });
  upsertLocalCacheRecord('getIncomingBills', { id, status }, 'id');
  return res;
};

export const updateIncomingBillReviewStatusToSheet = async (id: string, documentStatus: string) => {
  const res = await postPrivateAction({ action: 'updateIncomingBillReviewStatus', id, documentStatus });
  upsertLocalCacheRecord('getIncomingBills', { id, documentStatus }, 'id');
  return res;
};

export const updateIncomingBillFileToSheet = async (id: string, fileUrl: string) => {
  const res = await postPrivateAction({ action: 'updateIncomingBillFile', id, fileUrl });
  upsertLocalCacheRecord('getIncomingBills', { id, fileUrl }, 'id');
  return res;
};

export const saveClientContractToSheet = async (contractData: any) => {
  const res = await postPrivateAction({ action: 'saveClientContract', ...contractData });
  upsertLocalCacheRecord('getClientContracts', contractData, 'id');
  return res;
};

export const saveEmployeeContractToSheet = async (contractData: any) => {
  const res = await postPrivateAction({ action: 'saveEmployeeContract', ...contractData });
  upsertLocalCacheRecord('getEmployeeContracts', contractData, 'id');
  return res;
};

export const saveFreelancerContractToSheet = async (contractData: any) => {
  const res = await postPrivateAction({ action: 'saveFreelancerContract', ...contractData });
  upsertLocalCacheRecord('getFreelancerContracts', contractData, 'id');
  return res;
};

export const saveGeneralDocumentToSheet = async (docData: any) => {
  const res = await postPrivateAction({ action: 'saveGeneralDocument', ...docData });
  upsertLocalCacheRecord('getGeneralDocuments', docData, 'id');
  return res;
};

export const saveMarketingSocialToSheet = async (data: any) => {
  const res = await postPrivateAction({ action: 'saveMarketingSocial', ...data });
  upsertLocalCacheRecord('getMarketingSocial', data, 'id');
  return res;
};

export const deleteMarketingSocialFromSheet = async (id: string) => {
  const res = await postPrivateAction({ action: 'deleteMarketingSocial', id });
  removeLocalCacheRecord('getMarketingSocial', id, 'id');
  return res;
};

export const saveQuoteToSheet = async (quoteData: any) => {
  try {
    const payload = {
      ...quoteData,
      items: typeof quoteData.items === 'object' ? JSON.stringify(quoteData.items) : (quoteData.items || '[]'),
      discount: quoteData.discount || 0
    };

    const res = await postPrivateAction({ action: 'saveQuote', ...payload });
    upsertLocalCacheRecord('getQuotes', quoteData, 'id');
    return res;
  } catch (error) {
    throw error;
  }
};

export const saveFreelanceToSheet = async (freelancerData: any) => {
  const res = await postPrivateAction({ action: 'saveFreelance', ...freelancerData });
  upsertLocalCacheRecord('getFreelance', freelancerData, 'id');
  return res;
};

export const deleteFreelanceFromSheet = async (id: string) => {
  const res = await postPrivateAction({ action: 'deleteFreelance', id });
  removeLocalCacheRecord('getFreelance', id, 'id');
  return res;
};

export const saveFreelanceFinanceToSheet = async (data: any) => {
  try {
    await postPrivateAction({ action: 'saveFreelanceFinance', ...data });
    upsertLocalCacheRecord('getFreelanceFinance', data, 'id');
    return "Success";
  } catch (error) {
    throw error;
  }
};

export const deleteFreelanceFinanceFromSheet = async (id: string) => {
  try {
    await postPrivateAction({ action: 'deleteFreelanceFinance', id });
    removeLocalCacheRecord('getFreelanceFinance', id, 'id');
    return "Success";
  } catch (error) {
    throw error;
  }
};

export const saveProjectToSheet = async (projectData: any) => {
  const result = await postPrivateAction({ action: 'saveProject', ...projectData });
  upsertLocalCacheRecord('getProjects', projectData, 'id');
  await logDashboardAction('SAVE_PROJECT', projectData.name || 'Project', 'تم حفظ/تحديث المشروع سحابياً');
  return result;
};

export const deleteProjectFromSheet = async (projectId: string) => {
  const result = await postPrivateAction({ action: 'deleteProject', projectId });
  removeLocalCacheRecord('getProjects', projectId, 'id');
  await logDashboardAction('DELETE_PROJECT', `Project #${projectId}`, 'تم حذف المشروع سحابياً');
  return result;
};

export const saveTaskToSheet = async (taskData: any) => {
  const result = await postPrivateAction({ action: 'saveTask', ...taskData });
  upsertLocalCacheRecord('getTasks', taskData, 'id');
  await logDashboardAction('SAVE_TASK', taskData.title || 'Task', 'تم حفظ/تحديث المهمة');
  return result;
};

export const deleteTaskFromSheet = async (taskId: string) => {
  const result = await postPrivateAction({ action: 'deleteTask', taskId });
  removeLocalCacheRecord('getTasks', taskId, 'id');
  await logDashboardAction('DELETE_TASK', `Task #${taskId}`, 'تم حذف المهمة سحابياً');
  return result;
};

// ==========================================
// 💡 الدوال الجديدة (الحذف + إعدادات الشركة + الالتزامات المستقلة)
// ==========================================

export const getCompanyProfileSheet = async (forceRefresh = false) => {
  try {
    const data = await getPrivateSheet<any[]>('getCompanyProfile', forceRefresh);
    if (Array.isArray(data) && data.length > 0) {
      return data[0]; 
    }
    return null;
  } catch (error) {
    console.error("خطأ في جلب بيانات الشركة:", error);
    return null;
  }
};

export const saveCompanyProfileToSheet = async (profileData: any) => {
  try {
    const result = await postPrivateAction({ action: 'saveCompanyProfile', ...profileData });
    recentWriteTimestamps['getCompanyProfile'] = Date.now();
    persistLocalCache('getCompanyProfile', [profileData], true);
    return result.record ?? 'Success';
  } catch (error) {
    throw error;
  }
};

export const deleteQuoteFromSheet = async (id: string) => {
  try {
    const res = await postPrivateAction({ action: 'deleteQuote', id });
    removeLocalCacheRecord('getQuotes', id, 'id');
    return res;
  } catch (error) { throw error; }
};

export const deleteInvoiceFromSheet = async (id: string) => {
  try {
    const res = await postPrivateAction({ action: 'deleteInvoice', id });
    removeLocalCacheRecord('getInvoices', id, 'id');
    return res;
  } catch (error) { throw error; }
};

export const deleteIncomingBillFromSheet = async (id: string) => {
  try {
    const res = await postPrivateAction({ action: 'deleteIncomingBill', id });
    removeLocalCacheRecord('getIncomingBills', id, 'id');
    return res;
  } catch (error) { throw error; }
};

export const getFixedExpensesSheet = async (forceRefresh = false) => getPrivateSheet<any[]>('getFixedExpenses', forceRefresh);

export const saveFixedExpenseToSheet = async (data: any) => {
  const res = await postPrivateAction({ action: 'saveFixedExpense', ...data });
  upsertLocalCacheRecord('getFixedExpenses', data, 'id');
  return res;
};

export const deleteFixedExpenseFromSheet = async (id: string) => {
  const res = await postPrivateAction({ action: 'deleteFixedExpense', id });
  removeLocalCacheRecord('getFixedExpenses', id, 'id');
  return res;
};