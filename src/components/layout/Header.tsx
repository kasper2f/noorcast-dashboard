import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { logout } from '@/firebase/auth';
import { useAuth } from '@/hooks/useAuth';
import { useAuthContext } from '@/context/AuthContext';
import { ar } from '@/i18n/ar';
import { getHRPayrollSheet, requestNotificationPermission } from '@/services/dbService';
import { FiBell } from 'react-icons/fi';

const NOORCAST_HEADER_LOGO =
  'https://res.cloudinary.com/dfwfh4xzb/image/upload/v1790846600/%D8%AC%D8%AF%D9%8A%D8%AF_%D8%B1%D8%A7%D8%B3%D9%8A_%D8%A7%D8%A8%D9%8A%D8%B61_s6ubcr.png';

export function Header({ userIdentifier }: { userIdentifier?: string; onToggleSidebar?: () => void }) {
  const { employee } = useAuth();
  const { adminData } = useAuthContext();
  const navigate = useNavigate();
  const [displayName, setDisplayName] = useState('');
  const [displayMeta, setDisplayMeta] = useState('');

  useEffect(() => {
    let isMounted = true;

    async function resolveIdentity() {
      // 1. الأولوية لبيانات الجلسة النشطة الحالية (adminData) أو بيانات الموظف (employee)
      const activeEmail = String(adminData?.email || employee?.email || userIdentifier || '').trim().toLowerCase();
      const activeUsername = String(adminData?.username || '').trim();
      const baseFallbackName =
        employee?.fullName ||
        activeUsername ||
        (activeEmail.includes('@') ? activeEmail.split('@')[0] : activeEmail) ||
        sessionStorage.getItem('username') ||
        localStorage.getItem('username') ||
        '';

      if (isMounted && baseFallbackName) {
        setDisplayName(baseFallbackName);
      }

      if (employee?.fullName) {
        const dept = ar.departments?.[employee.department] || employee.department || '';
        const role = ar.roles?.[employee.role] || employee.role || '';
        if (isMounted && (dept || role)) setDisplayMeta(`${dept} · ${role}`.trim());
        return;
      }

      // 2. البحث عن الاسم الكامل والمسمى الوظيفي في كشف الرواتب والموظفين حسب الإيميل أو اسم المستخدم الحالي
      const lookupKeys = [
        activeEmail,
        activeUsername.toLowerCase(),
        String(userIdentifier || '').trim().toLowerCase(),
        String(sessionStorage.getItem('userEmail') || '').trim().toLowerCase(),
        String(localStorage.getItem('userEmail') || '').trim().toLowerCase()
      ].filter(Boolean);

      if (lookupKeys.length === 0) return;

      try {
        const hrData = await getHRPayrollSheet();
        if (isMounted && Array.isArray(hrData) && hrData.length > 0) {
          const matched = hrData.find((emp: any) => {
            const empUser = String(emp.username || '').toLowerCase().replace(/^@/, '').trim();
            const empEmail = String(emp.email || '').toLowerCase().trim();
            return lookupKeys.some((key) => {
              const cleanKey = key.replace(/^@/, '');
              return (empEmail && empEmail === cleanKey) || (empUser && empUser === cleanKey);
            });
          });

          if (matched && matched.name) {
            setDisplayName(matched.name);
            setDisplayMeta(matched.position || matched.role || '');
            return;
          }
        }
      } catch (err) {
        console.error('خطأ في جلب بيانات الموظف للهيدر:', err);
      }
    }

    resolveIdentity();
    return () => {
      isMounted = false;
    };
  }, [adminData?.email, adminData?.username, employee, userIdentifier]);

  async function handleLogout() {
    try {
      ['userEmail', 'username', 'currentUser', 'adminUser', 'noorcast_user'].forEach((key) => {
        localStorage.removeItem(key);
        sessionStorage.removeItem(key);
      });
    } catch {}
    await logout();
    navigate('/login');
  }

  // تفعيل إشعارات الجوال
  const handleEnablePushNotifications = async () => {
    try {
      const token = await requestNotificationPermission();
      if (token) {
        alert("تم تفعيل إشعارات الجوال والداشبورد بنجاح! 🔔🚀\nستصلك التنبيهات الفورية للطلبات والمهام الجديدة.");
      } else {
        alert("يرجى السماح للإشعارات من إعدادات المتصفح.");
      }
    } catch (error) {
      console.error(error);
      alert("حدث خطأ أثناء محاولة تفعيل الإشعارات.");
    }
  };

  // دالة إطلاق حدث فتح السايد بار
  const handleMenuClick = () => {
    window.dispatchEvent(new CustomEvent('toggle-sidebar'));
  };

  return (
    <>
      <style>{`
        @media (max-width: 768px) {
          .header-container {
            padding: 0 12px !important;
            height: 64px !important;
            display: flex !important;
            justify-content: space-between !important;
            align-items: center !important;
          }
          .header-right-group {
            display: flex !important;
            align-items: center !important;
            gap: 10px !important;
          }
          .header-logo-text {
            display: none !important;
          }
          .header-name {
            font-size: 0.85rem !important;
            max-width: 120px !important;
            white-space: nowrap !important;
            overflow: hidden !important;
            text-overflow: ellipsis !important;
          }
          .header-meta {
            display: none !important;
          }
          .header-logout-btn, .header-notif-btn {
            padding: 6px 10px !important;
            font-size: 0.75rem !important;
          }
        }
      `}</style>

      <header className="header header-container" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%', padding: '0 24px', background: '#1e293b', borderBottom: '1px solid #334155', height: '70px', boxSizing: 'border-box' }}>
        
        {/* القسم الأيمن: زر القائمة (الخطوط الثلاثة) + اللوغو */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <button 
            type="button"
            onClick={handleMenuClick}
            style={{ 
              background: 'transparent', 
              color: '#38bdf8', 
              border: 'none', 
              fontSize: '1.3rem', 
              cursor: 'pointer',
              display: window.innerWidth > 768 ? 'none' : 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '4px'
            }}
            aria-label="القائمة"
          >
            ☰
          </button>

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <img 
              src={NOORCAST_HEADER_LOGO} 
              alt="Noorcast Logo" 
              style={{ height: '38px', width: 'auto', objectFit: 'contain' }} 
            />
            <span className="header-logo-text" style={{ fontSize: '1.1rem', fontWeight: 'bold', color: 'white' }}>
              إدارة نوركاست
            </span>
          </div>
        </div>

        {/* القسم الأوسط: اسم الموظف المسجل دخوله حالياً */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'white' }}>
          {displayName && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', background: '#0f172a', padding: '6px 14px', borderRadius: '999px', border: '1px solid #334155' }}>
              <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#22c55e', display: 'inline-block' }} />
              <span className="header-name" style={{ fontWeight: 'bold', fontSize: '0.92rem', color: '#f8fafc' }}>{displayName}</span>
              {displayMeta && (
                <span className="header-meta" style={{ fontSize: '0.78rem', color: '#94a3b8' }}>({displayMeta})</span>
              )}
            </div>
          )}
        </div>

        {/* القسم الأيسر: أيقونة الجرس الإشعارات + زر تسجيل الخروج */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <button 
            type="button" 
            className="header-notif-btn" 
            onClick={handleEnablePushNotifications} 
            title="تفعيل تنبيهات الجوال والداشبورد"
            style={{ 
              background: 'rgba(37, 99, 235, 0.15)', 
              color: '#38bdf8', 
              border: '1px solid rgba(56, 189, 248, 0.3)', 
              width: '36px', 
              height: '36px', 
              borderRadius: '8px', 
              cursor: 'pointer', 
              display: 'inline-flex', 
              alignItems: 'center', 
              justifyContent: 'center' 
            }}
          >
            <FiBell size={18} />
          </button>

          <button 
            type="button" 
            className="btn btn-ghost header-logout-btn" 
            onClick={handleLogout} 
            style={{ background: 'rgba(239, 68, 68, 0.1)', color: '#ef4444', border: '1px solid rgba(239, 68, 68, 0.2)', padding: '6px 14px', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold' }}
          >
            {ar.auth?.logout || 'تسجيل الخروج'}
          </button>
        </div>
      </header>
    </>
  );
}