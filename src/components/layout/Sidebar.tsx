import { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { usePermissions } from '@/hooks/usePermissions';

const sectionTitleStyle = { fontSize: '0.85rem', color: '#f8fafc', margin: '20px 10px 10px', textTransform: 'uppercase' as const, cursor: 'pointer', display: 'flex', justifyContent: 'space-between', fontWeight: '800' };
const sectionStyle = { marginBottom: '20px' };

export default function Sidebar() {
  const { can, adminData, employee } = usePermissions();
  const [isFinanceOpen, setIsFinanceOpen] = useState(true);
  const [isMarketingOpen, setIsMarketingOpen] = useState(true);
  const [isOpsOpen, setIsOpsOpen] = useState(true);
  const [isHROpen, setIsHROpen] = useState(true);
  const [isCRMOpen, setIsCRMOpen] = useState(true);
  const [isSalesOpen, setIsSalesOpen] = useState(true);
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    const handleToggleSidebar = () => setIsOpen((prev) => !prev);
    window.addEventListener('toggle-sidebar', handleToggleSidebar);
    return () => window.removeEventListener('toggle-sidebar', handleToggleSidebar);
  }, []);

  const isRoot = adminData?.isSuperAdmin === true || employee?.role === 'admin';
  const showCRM = can('crm', 'orders', 'view') || can('crm', 'leads', 'view') || can('crm', 'clients', 'view');
  const showOperations = can('operations', 'projects', 'view') || can('operations', 'tasks', 'view') || can('operations', 'freelancers', 'view');
  const showFinance = ['invoices', 'expenses', 'fixedExpenses', 'freelanceFinance', 'investors', 'reports'].some((resource) => can('finance', resource, 'view'));
  const showMarketing = can('marketing', 'content', 'view') || can('marketing', 'coupons', 'view');
  const showHR = ['employees', 'payroll', 'performance'].some((resource) => can('hr', resource, 'view'));
  const showSales = can('sales', 'quotes', 'view') || can('sales', 'contracts', 'view');
  const showSalesArchive = can('sales', 'contracts', 'view') && can('hr', 'contracts', 'view') && can('operations', 'contracts', 'view') && can('governance', 'documents', 'view');
  const showAccess = isRoot || adminData?.permissions.some((entry) => entry.resource === 'users' && entry.action === 'manage');
  const closeOnMobile = () => { if (window.innerWidth <= 768) setIsOpen(false); };

  return <>
    <div onClick={() => setIsOpen(false)} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.6)', zIndex: 998, backdropFilter: 'blur(4px)', opacity: isOpen && window.innerWidth <= 768 ? 1 : 0, visibility: isOpen && window.innerWidth <= 768 ? 'visible' : 'hidden', transition: 'opacity .35s, visibility .35s' }} />
    <aside style={{ width: 260, background: '#0f172a', height: '100vh', padding: 20, borderLeft: '1px solid #334155', position: window.innerWidth <= 768 ? 'fixed' : 'relative', right: window.innerWidth <= 768 ? (isOpen ? 0 : -260) : 0, top: 0, transition: window.innerWidth <= 768 ? 'right .35s' : 'none', zIndex: 999, overflowY: 'auto', overflowX: 'hidden', boxShadow: window.innerWidth <= 768 && isOpen ? '-10px 0 25px rgba(0,0,0,.5)' : 'none' }}>
      <nav style={{ marginTop: 10 }}>
        {window.innerWidth <= 768 && <div style={{ display: 'flex', justifyContent: 'flex-start', marginBottom: 15 }}><button onClick={closeOnMobile} aria-label="إغلاق القائمة" style={{ background: '#1e293b', color: '#ef4444', border: '1px solid #334155', borderRadius: 8, width: 36, height: 36, cursor: 'pointer' }}>✕</button></div>}
        {can('dashboard', 'dashboard', 'view') && <div style={sectionStyle}><NavItem to="/" label="لوحة التحكم" onClose={closeOnMobile} /></div>}
        {showCRM && <div style={sectionStyle}><p style={sectionTitleStyle} onClick={() => setIsCRMOpen(!isCRMOpen)}>العملاء والشراكات {isCRMOpen ? '▼' : '▲'}</p>{isCRMOpen && <div>
          {can('crm', 'orders', 'view') && <><NavItem to="/crm/leads" label="العملاء المحتملون (Leads)" onClose={closeOnMobile} /><NavItem to="/crm/active" label="العملاء الفعليون" onClose={closeOnMobile} /><NavItem to="/crm/clients" label="قائمة العملاء (CRM)" onClose={closeOnMobile} /></>}
        </div>}</div>}
        {showOperations && <div style={sectionStyle}><p style={sectionTitleStyle} onClick={() => setIsOpsOpen(!isOpsOpen)}>إدارة التشغيل {isOpsOpen ? '▼' : '▲'}</p>{isOpsOpen && <div>
          {can('operations', 'projects', 'view') && <NavItem to="/projects" label="إدارة المشاريع" onClose={closeOnMobile} />}
          {can('operations', 'tasks', 'view') && <><NavItem to="/tasks" label="إدارة المهام" onClose={closeOnMobile} /><NavItem to="/calendar" label="جدول التقويم" onClose={closeOnMobile} /></>}
          {can('operations', 'freelancers', 'view') && <NavItem to="/projects/freelancer-archive" label="المستقلون والمزودون" onClose={closeOnMobile} />}
        </div>}</div>}
        {showFinance && <div style={sectionStyle}><p style={sectionTitleStyle} onClick={() => setIsFinanceOpen(!isFinanceOpen)}>الحوكمة المالية {isFinanceOpen ? '▼' : '▲'}</p>{isFinanceOpen && <div>
          {can('finance', 'invoices', 'view') && <NavItem to="/finance/invoices" label="المطالبات" onClose={closeOnMobile} />}
          {can('finance', 'expenses', 'view') && <NavItem to="/finance/expenses" label="الإيرادات والمصروفات" onClose={closeOnMobile} />}
          {can('finance', 'fixedExpenses', 'view') && <NavItem to="/finance/fixed-expenses" label="المصروفات الثابتة والاشتراكات" onClose={closeOnMobile} />}
          {can('finance', 'freelanceFinance', 'view') && <NavItem to="/finance/freelance" label="إدارة الفريلانسرز" onClose={closeOnMobile} />}
          {can('finance', 'investors', 'view') && <NavItem to="/finance/investors" label="مستحقات وحصص المستثمرين" onClose={closeOnMobile} />}
          {can('finance', 'reports', 'view') && <><NavItem to="/finance/cash-flow" label="التدفقات النقدية" onClose={closeOnMobile} /><NavItem to="/finance/pl" label="الأرباح والخسائر" onClose={closeOnMobile} /></>}
        </div>}</div>}
        {showMarketing && <div style={sectionStyle}><p style={sectionTitleStyle} onClick={() => setIsMarketingOpen(!isMarketingOpen)}>إدارة التسويق {isMarketingOpen ? '▼' : '▲'}</p>{isMarketingOpen && can('marketing', 'content', 'view') && <NavItem to="/marketing" label="غرفة عمليات التسويق 🚀" onClose={closeOnMobile} />}</div>}
        {showHR && <div style={sectionStyle}><p style={sectionTitleStyle} onClick={() => setIsHROpen(!isHROpen)}>الموارد البشرية {isHROpen ? '▼' : '▲'}</p>{isHROpen && <div>
          {can('hr', 'employees', 'view') && <NavItem to="/hr" label="نظرة عامة" onClose={closeOnMobile} />}
          {can('hr', 'employees', 'view') && can('hr', 'payroll', 'view') && can('hr', 'performance', 'view') && <NavItem to="/hr/admin-control" label="التحكم الإداري والحوكمة" onClose={closeOnMobile} />}
          {can('hr', 'payroll', 'view') && <NavItem to="/hr/payroll" label="مسير الرواتب" onClose={closeOnMobile} />}
          {can('hr', 'performance', 'view') && can('hr', 'employees', 'view') && <NavItem to="/hr/performance" label="تقييم الأداء والتميز" onClose={closeOnMobile} />}
        </div>}</div>}
        {showSales && <div style={sectionStyle}><p style={sectionTitleStyle} onClick={() => setIsSalesOpen(!isSalesOpen)}>الفواتير والعقود {isSalesOpen ? '▼' : '▲'}</p>{isSalesOpen && <div>
          {can('sales', 'quotes', 'view') && <NavItem to="/sales/contracts" label="الفواتير وعروض الأسعار" onClose={closeOnMobile} />}
          {showSalesArchive && <NavItem to="/sales/archive" label="العقود والأرشيف القانوني" onClose={closeOnMobile} />}
        </div>}</div>}
        {showAccess && <div style={sectionStyle}><NavItem to="/admin/access" label="إدارة المستخدمين والصلاحيات" onClose={closeOnMobile} /></div>}
      </nav>
    </aside>
  </>;
}

function NavItem({ to, label, onClose }: { to: string; label: string; onClose?: () => void }) {
  const active = useLocation().pathname === to;
  const [hovered, setHovered] = useState(false);
  return <Link to={to} onClick={onClose} style={{ display: 'block', padding: '10px 15px', textDecoration: 'none', color: active ? '#3b82f6' : (hovered ? '#fff' : '#94a3b8'), fontSize: '.9rem', fontWeight: active ? 'bold' : 'normal', backgroundColor: hovered ? 'rgba(255,255,255,.05)' : 'transparent', borderRadius: 6, transition: 'all .2s', transform: hovered ? 'translateX(5px)' : 'translateX(0)' }} onMouseEnter={() => setHovered(true)} onMouseLeave={() => setHovered(false)}>{label}</Link>;
}