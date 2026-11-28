import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  getAccessControlData,
  saveAccessRole,
  saveAccessUser,
  saveRolePermission,
  saveUserPermissionsBulk,
  type AccessControlData,
  type PermissionAction
} from '@/services/dbService';

type PermissionEffect = 'ALLOW' | 'DENY' | 'INHERIT';

const actionLabels: Record<PermissionAction, string> = { view: 'عرض', create: 'إنشاء', edit: 'تعديل', delete: 'حذف', approve: 'اعتماد', export: 'تصدير', manage: 'إدارة' };
const departmentLabels: Record<string, string> = { dashboard: 'لوحة التحكم', crm: 'العملاء', operations: 'التشغيل', finance: 'المالية', hr: 'الموارد البشرية', marketing: 'التسويق', sales: 'المبيعات والعقود', governance: 'الحوكمة' };
const resourceLabels: Record<string, string> = { dashboard: 'لوحة التحكم', leads: 'العملاء المحتملون', clients: 'العملاء', orders: 'الطلبات', projects: 'المشاريع', tasks: 'المهام', freelancers: 'المستقلون', contracts: 'العقود', invoices: 'الفواتير الصادرة', incomingBills: 'الفواتير الواردة', expenses: 'المصروفات', fixedExpenses: 'المصروفات الثابتة', investors: 'المستثمرون', freelanceFinance: 'مستحقات المستقلين', reports: 'التقارير المالية', employees: 'الموظفون', payroll: 'مسير الرواتب', performance: 'الأداء', content: 'المحتوى التسويقي', coupons: 'الكوبونات', services: 'الخدمات', quotes: 'عروض الأسعار', companyProfile: 'بيانات الشركة', auditLogs: 'سجل التدقيق', documents: 'المستندات', permissions: 'الصلاحيات', users: 'المستخدمون' };
const departments = Object.keys(departmentLabels);
const actions = Object.keys(actionLabels) as PermissionAction[];
const inputStyle = { width: '100%', padding: '10px 12px', borderRadius: 8, border: '1px solid #334155', background: '#0f172a', color: 'white', boxSizing: 'border-box' as const };
const buttonStyle = { padding: '9px 14px', borderRadius: 8, border: '1px solid #2563eb', background: '#2563eb', color: 'white', cursor: 'pointer', fontWeight: 700 as const };

export default function AccessControlPage() {
  const [data, setData] = useState<AccessControlData | null>(null);
  const [selectedEmail, setSelectedEmail] = useState('');
  const [selectedRole, setSelectedRole] = useState('');
  const [selectedDepartment, setSelectedDepartment] = useState('');
  const [tab, setTab] = useState<'users' | 'roles'>('users');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [saveProgress, setSaveProgress] = useState('');
  const [form, setForm] = useState({ email: '', username: '', roleId: 'employee', department: 'operations', password: '', active: true, managedDepartments: [] as string[], managedUsersText: '' });
  const [roleForm, setRoleForm] = useState({ roleId: '', name: '', description: '' });

  // تخزين التغييرات المؤقتة محلياً لحفظها دفعة واحدة
  const [pendingUserOverrides, setPendingUserOverrides] = useState<Record<string, PermissionEffect>>({});
  const [pendingRolePermissions, setPendingRolePermissions] = useState<Record<string, PermissionEffect>>({});

  const refresh = async () => {
    setError('');
    const next = await getAccessControlData();
    setData(next);
    setSelectedEmail((current) => next.users.some((user) => user.email === current) ? current : next.users[0]?.email || '');
    setSelectedRole((current) => next.roles.some((role) => role.roleId === current && role.roleId !== 'admin') ? current : next.roles.find((role) => role.roleId !== 'admin')?.roleId || '');
    setSelectedDepartment((current) => next.catalog.some((entry) => entry.department === current) ? current : next.catalog[0]?.department || '');
  };

  useEffect(() => { void refresh().catch((cause) => setError(cause instanceof Error ? cause.message : 'تعذر تحميل الصلاحيات.')); }, []);

  const selectedUser = data?.users.find((user) => user.email === selectedEmail) || null;
  const visibleCatalog = useMemo(() => data?.catalog.filter((entry) => entry.department === selectedDepartment) || [], [data, selectedDepartment]);
  const roleOptions = data?.roles.filter((role) => role.roleId !== 'admin') || [];
  const setFormValue = (key: keyof typeof form, value: unknown) => setForm((current) => ({ ...current, [key]: value }));

  const pendingUserCount = Object.keys(pendingUserOverrides).length;
  const pendingRoleCount = Object.keys(pendingRolePermissions).length;

  useEffect(() => {
    if (!selectedEmail || !selectedUser) return;
    setForm({ email: selectedUser.email, username: selectedUser.username, roleId: selectedUser.roleId, department: selectedUser.department, password: '', active: selectedUser.active, managedDepartments: selectedUser.managedDepartments || [], managedUsersText: (selectedUser.managedUsers || []).join(', ') });
  }, [selectedEmail, selectedUser?.email]);

  const selectUser = (email: string) => {
    if (email !== selectedEmail && pendingUserCount > 0) {
      if (!confirm(`لديك ${pendingUserCount} تعديلات غير محفوظة لهذا المستخدم. هل تريد تجاهلها والانتقال؟`)) return;
      setPendingUserOverrides({});
    }
    setSelectedEmail(email);
    const user = data?.users.find((item) => item.email === email);
    if (user) {
      setForm({ email: user.email, username: user.username, roleId: user.roleId, department: user.department, password: '', active: user.active, managedDepartments: user.managedDepartments || [], managedUsersText: (user.managedUsers || []).join(', ') });
      if (data?.catalog.some((entry) => entry.department === user.department)) {
        setSelectedDepartment(user.department);
      }
    }
  };

  const handleSelectRole = (roleId: string) => {
    if (roleId !== selectedRole && pendingRoleCount > 0) {
      if (!confirm(`لديك ${pendingRoleCount} تعديلات غير محفوظة لهذا الدور. هل تريد تجاهلها والانتقال؟`)) return;
      setPendingRolePermissions({});
    }
    setSelectedRole(roleId);
  };

  const newUser = () => {
    if (pendingUserCount > 0) {
      if (!confirm(`لديك ${pendingUserCount} تعديلات غير محفوظة. هل تريد تجاهلها؟`)) return;
      setPendingUserOverrides({});
    }
    setSelectedEmail('');
    setForm({ email: '', username: '', roleId: roleOptions[0]?.roleId || 'employee', department: 'operations', password: '', active: true, managedDepartments: [], managedUsersText: '' });
  };

  const saveUser = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true); setError(''); setNotice('');
    try {
      await saveAccessUser({ email: form.email, username: form.username, roleId: form.roleId, department: form.department, active: form.active, password: form.password || undefined, managedDepartments: form.managedDepartments, managedUsers: form.managedUsersText.split(/[,;\n]/).map((value) => value.trim().toLowerCase()).filter(Boolean) });
      setNotice('تم حفظ حساب المستخدم ونطاق التفويض.');
      await refresh();
      setForm((current) => ({ ...current, password: '' }));
      setSelectedEmail(form.email.toLowerCase());
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'تعذر حفظ المستخدم.'); }
    finally { setBusy(false); }
  };

  // تحديث محلي فوري لخلية واحدة
  const stageUserOverride = (resource: string, action: PermissionAction, effect: PermissionEffect, targetDept: string = selectedDepartment) => {
    if (!selectedUser || !data) return;
    const emailKey = selectedUser.email.toLowerCase();
    const cellKey = `${emailKey}|${targetDept}|${resource}|${action}`;
    const savedEffect: PermissionEffect = data.userPermissions.find(
      (item) => item.email.toLowerCase() === emailKey && item.department === targetDept && item.resource === resource && item.action === action
    )?.effect || 'INHERIT';

    setPendingUserOverrides((current) => {
      const next = { ...current };
      if (effect === savedEffect) {
        delete next[cellKey];
      } else {
        next[cellKey] = effect;
      }
      return next;
    });
  };

  // ⚡ زر 1: منح الصلاحيات الكاملة لقسم الموظف الأساسي + جميع الأقسام المخول بها بالأعلى
  const grantFullAuthorizedDepartments = () => {
    if (!selectedUser || !data) return;
    const emailKey = selectedUser.email.toLowerCase();
    const targetDepartments = Array.from(new Set([form.department, ...form.managedDepartments].filter(Boolean)));
    const matchingEntries = data.catalog.filter((entry) => targetDepartments.includes(entry.department));

    if (matchingEntries.length === 0) {
      setError('لا توجد موارد متاحة ضمن الأقسام المحددة.');
      return;
    }

    setPendingUserOverrides((current) => {
      const next = { ...current };
      matchingEntries.forEach((entry) => {
        entry.actions.forEach((action) => {
          const cellKey = `${emailKey}|${entry.department}|${entry.resource}|${action}`;
          const savedEffect: PermissionEffect = data.userPermissions.find(
            (item) => item.email.toLowerCase() === emailKey && item.department === entry.department && item.resource === entry.resource && item.action === action
          )?.effect || 'INHERIT';

          if (savedEffect === 'ALLOW') {
            delete next[cellKey];
          } else {
            next[cellKey] = 'ALLOW';
          }
        });
      });
      return next;
    });

    if (data.catalog.some((entry) => entry.department === form.department)) {
      setSelectedDepartment(form.department);
    }

    const deptNames = targetDepartments.map((d) => departmentLabels[d] || d).join('، ');
    setError('');
    setNotice(`تم تحديد الصلاحيات الكاملة للأقسام: (${deptNames}). اضغط "حفظ التغييرات" لاعتمادها دفعة واحدة.`);
  };

  // ⚡ زر 2: منح أو إعادة كامل صلاحيات القسم المعروض حالياً
  const setBulkForCurrentDepartment = (effect: PermissionEffect) => {
    if (!selectedUser || !data) return;
    const emailKey = selectedUser.email.toLowerCase();

    setPendingUserOverrides((current) => {
      const next = { ...current };
      visibleCatalog.forEach((entry) => {
        entry.actions.forEach((action) => {
          const cellKey = `${emailKey}|${selectedDepartment}|${entry.resource}|${action}`;
          const savedEffect: PermissionEffect = data.userPermissions.find(
            (item) => item.email.toLowerCase() === emailKey && item.department === selectedDepartment && item.resource === entry.resource && item.action === action
          )?.effect || 'INHERIT';

          if (effect === savedEffect) {
            delete next[cellKey];
          } else {
            next[cellKey] = effect;
          }
        });
      });
      return next;
    });
  };

  // ⚡ زر 3: منح أو إعادة كامل صلاحيات مورد (صف) واحد
  const setBulkForResource = (resource: string, resourceActions: PermissionAction[], effect: PermissionEffect) => {
    if (!selectedUser || !data) return;
    const emailKey = selectedUser.email.toLowerCase();

    setPendingUserOverrides((current) => {
      const next = { ...current };
      resourceActions.forEach((action) => {
        const cellKey = `${emailKey}|${selectedDepartment}|${resource}|${action}`;
        const savedEffect: PermissionEffect = data.userPermissions.find(
          (item) => item.email.toLowerCase() === emailKey && item.department === selectedDepartment && item.resource === resource && item.action === action
        )?.effect || 'INHERIT';

        if (effect === savedEffect) {
          delete next[cellKey];
        } else {
          next[cellKey] = effect;
        }
      });
      return next;
    });
  };

  // حفظ جميع التجاوزات الفردية المعدلة في طلب واحد سريع
  const commitUserOverrides = async () => {
    const entries = Object.entries(pendingUserOverrides);
    if (entries.length === 0) return;

    setBusy(true); setError(''); setNotice('');
    setSaveProgress(`جارٍ حفظ ${entries.length} صلاحية دفعة واحدة…`);
    try {
      const payload = entries.map(([cellKey, effect]) => {
        const [email, department, resource, action] = cellKey.split('|');
        return {
          email,
          department,
          resource,
          permissionAction: action as PermissionAction,
          effect
        };
      });

      await saveUserPermissionsBulk(payload);
      setPendingUserOverrides({});
      await refresh();
      setNotice(`تم حفظ جميع التجاوزات الفردية (${entries.length}) وتسجيلها في سجل التدقيق بنجاح.`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'تعذر حفظ الصلاحيات.');
      await refresh().catch(() => {});
    } finally {
      setSaveProgress('');
      setBusy(false);
    }
  };

  const addRole = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true); setError(''); setNotice('');
    try {
      await saveAccessRole(roleForm);
      await refresh();
      setSelectedRole(roleForm.roleId.toLowerCase());
      setRoleForm({ roleId: '', name: '', description: '' });
      setNotice('تم إنشاء الدور. أضف صلاحياته من المصفوفة.');
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'تعذر إنشاء الدور.'); }
    finally { setBusy(false); }
  };

  const stageRolePermission = (resource: string, action: PermissionAction, effect: PermissionEffect) => {
    if (!selectedRole || !data) return;
    const cellKey = `${selectedRole}|${selectedDepartment}|${resource}|${action}`;
    const savedEffect: PermissionEffect = data.rolePermissions.find(
      (item) => item.roleId === selectedRole && item.department === selectedDepartment && item.resource === resource && item.action === action
    )?.effect || 'INHERIT';

    setPendingRolePermissions((current) => {
      const next = { ...current };
      if (effect === savedEffect) {
        delete next[cellKey];
      } else {
        next[cellKey] = effect;
      }
      return next;
    });
  };

  const commitRolePermissions = async () => {
    const entries = Object.entries(pendingRolePermissions);
    if (entries.length === 0) return;

    setBusy(true); setError(''); setNotice('');
    let savedCount = 0;
    try {
      for (const [cellKey, effect] of entries) {
        const [roleId, department, resource, action] = cellKey.split('|');
        savedCount += 1;
        setSaveProgress(`جارٍ حفظ ${savedCount} من ${entries.length}…`);
        await saveRolePermission({
          roleId,
          department,
          resource,
          permissionAction: action as PermissionAction,
          effect
        });
      }
      setPendingRolePermissions({});
      await refresh();
      setNotice(`تم حفظ جميع صلاحيات الدور (${entries.length}) بنجاح.`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'تعذر حفظ بعض صلاحيات الدور.');
      await refresh().catch(() => {});
    } finally {
      setSaveProgress('');
      setBusy(false);
    }
  };

  if (!data && !error) return <div style={{ padding: 24, color: '#cbd5e1' }}>جارٍ تحميل إعدادات الصلاحيات…</div>;
  if (!data) return <div style={{ padding: 24, color: '#fecaca' }}>{error}</div>;

  const selectStyle = { ...inputStyle, minWidth: 130, padding: '7px 8px' };
  const getCellStyle = (value: PermissionEffect, isDirty: boolean) => ({
    ...selectStyle,
    minWidth: 100,
    border: isDirty ? '2px solid #f59e0b' : value === 'ALLOW' ? '1px solid #059669' : value === 'DENY' ? '1px solid #dc2626' : '1px solid #334155',
    background: isDirty ? '#1e1b4b' : value === 'ALLOW' ? '#064e3b' : value === 'DENY' ? '#450a0a' : '#0f172a'
  });

  const authorizedDeptsCount = new Set([form.department, ...form.managedDepartments].filter(Boolean)).size;

  return <main dir="rtl" style={{ padding: 24, color: '#e2e8f0', maxWidth: 1550, margin: '0 auto' }}>
    <h1 style={{ margin: '0 0 8px', color: 'white' }}>إدارة المستخدمين والصلاحيات</h1>
    <p style={{ color: '#94a3b8', margin: '0 0 18px' }}>تُطبّق الصلاحيات على الخادم لكل طلب. المنع الفردي يتقدّم على صلاحية الدور، وكل تعديل يُسجّل في سجل التدقيق.</p>
    {notice && <p role="status" style={{ padding: 10, borderRadius: 8, background: '#064e3b', color: '#bbf7d0' }}>{notice}</p>}
    {error && <p role="alert" style={{ padding: 10, borderRadius: 8, background: '#7f1d1d', color: '#fecaca' }}>{error}</p>}
    <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
      <button onClick={() => setTab('users')} style={{ ...buttonStyle, background: tab === 'users' ? '#2563eb' : '#1e293b' }}>المستخدمون وتجاوزاتهم</button>
      {data.canManageRoles && <button onClick={() => setTab('roles')} style={{ ...buttonStyle, background: tab === 'roles' ? '#2563eb' : '#1e293b' }}>الأدوار الافتراضية</button>}
      <button onClick={() => { setPendingUserOverrides({}); setPendingRolePermissions({}); void refresh(); }} disabled={busy} style={{ ...buttonStyle, background: '#1e293b' }}>تحديث</button>
    </div>

    {tab === 'users' && <div style={{ display: 'grid', gridTemplateColumns: 'minmax(240px, 310px) minmax(0, 1fr)', gap: 18, alignItems: 'start' }}>
      <section style={{ background: '#111827', border: '1px solid #334155', borderRadius: 12, padding: 14 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}><h2 style={{ margin: '0 0 12px', fontSize: 18 }}>الحسابات</h2>{data.canManageRoles && <button onClick={newUser} style={buttonStyle}>مستخدم جديد</button>}</div>
        <div style={{ display: 'grid', gap: 6 }}>{data.users.map((item) => <button key={item.email} onClick={() => selectUser(item.email)} style={{ textAlign: 'right', padding: 10, color: item.email === selectedEmail ? 'white' : '#cbd5e1', background: item.email === selectedEmail ? '#1d4ed8' : '#1e293b', border: '1px solid #334155', borderRadius: 8, cursor: 'pointer' }}>{item.username}<small style={{ display: 'block', color: '#cbd5e1', marginTop: 3 }}>{item.email} · {item.roleId}{!item.active ? ' · موقوف' : ''}</small></button>)}</div>
      </section>
      <div style={{ display: 'grid', gap: 18 }}>
        {data.canManageRoles && <form onSubmit={saveUser} style={{ background: '#111827', border: '1px solid #334155', borderRadius: 12, padding: 16 }}>
          <h2 style={{ margin: '0 0 12px', fontSize: 18 }}>{selectedEmail ? 'بيانات الحساب والتفويض' : 'إنشاء حساب'}</h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(200px,1fr))', gap: 10 }}>
            <label>البريد الإلكتروني<input required type="email" disabled={!!selectedEmail} value={form.email} onChange={(event) => setFormValue('email', event.target.value)} style={inputStyle} /></label>
            <label>اسم المستخدم<input required value={form.username} onChange={(event) => setFormValue('username', event.target.value)} style={inputStyle} /></label>
            <label>الدور<select value={form.roleId} onChange={(event) => setFormValue('roleId', event.target.value)} style={inputStyle}>{roleOptions.map((role) => <option key={role.roleId} value={role.roleId}>{role.name}</option>)}</select></label>
            <label>القسم<select value={form.department} onChange={(event) => setFormValue('department', event.target.value)} style={inputStyle}>{departments.map((department) => <option key={department} value={department}>{departmentLabels[department]}</option>)}</select></label>
            <label>{selectedEmail ? 'تعيين كلمة مرور جديدة (اختياري)' : 'كلمة مرور مؤقتة (10 أحرف على الأقل)'}<input required={!selectedEmail} minLength={selectedEmail ? undefined : 10} type="password" value={form.password} onChange={(event) => setFormValue('password', event.target.value)} style={inputStyle} /></label>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8 }}><input type="checkbox" checked={form.active} onChange={(event) => setFormValue('active', event.target.checked)} /> الحساب نشط</label>
          </div>
          <fieldset style={{ border: '1px solid #334155', borderRadius: 8, margin: '12px 0', padding: 10 }}><legend>الأقسام التي يمكن لهذا المدير إدارتها</legend><div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>{departments.map((department) => <label key={department} style={{ display: 'flex', gap: 5, alignItems: 'center' }}><input type="checkbox" checked={form.managedDepartments.includes(department)} onChange={(event) => setFormValue('managedDepartments', event.target.checked ? [...form.managedDepartments, department] : form.managedDepartments.filter((item) => item !== department))} />{departmentLabels[department]}</label>)}</div></fieldset>
          <label>مستخدمون محددون بالتفويض، مفصولون بفواصل<textarea rows={2} value={form.managedUsersText} onChange={(event) => setFormValue('managedUsersText', event.target.value)} style={{ ...inputStyle, marginTop: 5 }} placeholder="name@example.com" /></label>
          <button type="submit" disabled={busy} style={{ ...buttonStyle, marginTop: 12 }}>{busy && !saveProgress ? 'جارٍ الحفظ…' : 'حفظ الحساب'}</button>
        </form>}

        <section style={{ background: '#111827', border: '1px solid #334155', borderRadius: 12, padding: 16 }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: 10, alignItems: 'center', marginBottom: 12 }}>
            <div>
              <h2 style={{ margin: 0, fontSize: 18 }}>التجاوزات الفردية</h2>
              <p style={{ margin: '5px 0 0', color: '#94a3b8' }}>استخدم أزرار المنح السريع أو حدد الصلاحيات ثم اضغط حفظ لتطبيقها دفعة واحدة.</p>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <span>القسم</span>
                <select value={selectedDepartment} onChange={(event) => setSelectedDepartment(event.target.value)} style={selectStyle}>
                  {[...new Set(data.catalog.map((entry) => entry.department))].map((department) => (
                    <option key={department} value={department}>{departmentLabels[department] || department}</option>
                  ))}
                </select>
              </label>

              {selectedUser && !selectedUser.isSuperAdmin && (
                <>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={grantFullAuthorizedDepartments}
                    style={{ ...buttonStyle, background: '#0284c7', borderColor: '#38bdf8' }}
                    title="تفعيل سماح لكل موارد قسم الموظف والأقسام المخول بها بالأعلى"
                  >
                    سماح كامل لقسمه والأقسام المخولة ({authorizedDeptsCount}) ⚡
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => setBulkForCurrentDepartment('ALLOW')}
                    style={{ ...buttonStyle, background: '#1e293b', borderColor: '#059669', color: '#6ee7b7' }}
                  >
                    سماح للقسم المعروض
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => setBulkForCurrentDepartment('INHERIT')}
                    style={{ ...buttonStyle, background: '#1e293b', borderColor: '#475569', color: '#cbd5e1' }}
                  >
                    إعادة للدور
                  </button>
                </>
              )}

              {pendingUserCount > 0 && (
                <>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => setPendingUserOverrides({})}
                    style={{ ...buttonStyle, background: '#334155', borderColor: '#475569' }}
                  >
                    تراجع
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void commitUserOverrides()}
                    style={{ ...buttonStyle, background: '#059669', borderColor: '#10b981' }}
                  >
                    {saveProgress || `حفظ التغييرات (${pendingUserCount})`}
                  </button>
                </>
              )}
            </div>
          </div>

          {!selectedUser ? <p style={{ color: '#94a3b8' }}>اختر مستخدمًا لعرض صلاحياته.</p> : selectedUser.isSuperAdmin ? <p style={{ color: '#fbbf24' }}>هذا حساب المدير العام؛ صلاحياته كاملة ولا تتأثر بالتجاوزات.</p> : <div style={{ overflowX: 'auto' }}><table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 960 }}><thead><tr><th style={{ textAlign: 'right', padding: 8 }}>المورد</th>{actions.map((action) => <th key={action} style={{ padding: 8 }}>{actionLabels[action]}</th>)}<th style={{ padding: 8 }}>تحديد سريع</th></tr></thead><tbody>{visibleCatalog.map((entry) => <tr key={`${entry.department}.${entry.resource}`} style={{ borderTop: '1px solid #334155' }}><th style={{ textAlign: 'right', padding: 8 }}>{resourceLabels[entry.resource] || entry.resource}</th>{entry.actions.map((action) => {
            const emailKey = selectedUser.email.toLowerCase();
            const cellKey = `${emailKey}|${selectedDepartment}|${entry.resource}|${action}`;
            const savedOverride: PermissionEffect = data.userPermissions.find((item) => item.email.toLowerCase() === emailKey && item.department === selectedDepartment && item.resource === entry.resource && item.action === action)?.effect || 'INHERIT';
            const isDirty = Object.prototype.hasOwnProperty.call(pendingUserOverrides, cellKey);
            const currentValue: PermissionEffect = isDirty ? pendingUserOverrides[cellKey] : savedOverride;
            return <td key={action} style={{ padding: 5 }}>
              <select
                aria-label={`${resourceLabels[entry.resource] || entry.resource}: ${actionLabels[action]}`}
                disabled={busy}
                value={currentValue}
                onChange={(event) => stageUserOverride(entry.resource, action, event.target.value as PermissionEffect)}
                style={getCellStyle(currentValue, isDirty)}
              >
                <option value="INHERIT">الدور</option>
                <option value="ALLOW">سماح</option>
                <option value="DENY">منع</option>
              </select>
            </td>;
          })}
            <td style={{ padding: 5, whiteSpace: 'nowrap' }}>
              <div style={{ display: 'flex', gap: 4 }}>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => setBulkForResource(entry.resource, entry.actions, 'ALLOW')}
                  style={{ padding: '5px 8px', borderRadius: 6, border: '1px solid #059669', background: '#064e3b', color: '#a7f3d0', cursor: 'pointer', fontSize: 12, fontWeight: 700 }}
                >
                  سماح للكل
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => setBulkForResource(entry.resource, entry.actions, 'INHERIT')}
                  style={{ padding: '5px 8px', borderRadius: 6, border: '1px solid #475569', background: '#1e293b', color: '#cbd5e1', cursor: 'pointer', fontSize: 12 }}
                >
                  الدور
                </button>
              </div>
            </td>
          </tr>)}</tbody></table></div>}
        </section>
      </div>
    </div>}

    {tab === 'roles' && data.canManageRoles && <div style={{ display: 'grid', gap: 16 }}>
      <form onSubmit={addRole} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(170px,1fr))', gap: 8, background: '#111827', border: '1px solid #334155', borderRadius: 12, padding: 14 }}><label>معرّف الدور<input required value={roleForm.roleId} onChange={(event) => setRoleForm({ ...roleForm, roleId: event.target.value })} style={inputStyle} placeholder="support_manager" /></label><label>اسم الدور<input required value={roleForm.name} onChange={(event) => setRoleForm({ ...roleForm, name: event.target.value })} style={inputStyle} /></label><label>الوصف<input value={roleForm.description} onChange={(event) => setRoleForm({ ...roleForm, description: event.target.value })} style={inputStyle} /></label><button type="submit" disabled={busy} style={{ ...buttonStyle, alignSelf: 'end' }}>إنشاء دور</button></form>
      <section style={{ background: '#111827', border: '1px solid #334155', borderRadius: 12, padding: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
          <h2 style={{ margin: 0 }}>الصلاحيات الافتراضية للدور</h2>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
            <select value={selectedRole} onChange={(event) => handleSelectRole(event.target.value)} style={selectStyle}>{roleOptions.map((role) => <option key={role.roleId} value={role.roleId}>{role.name}</option>)}</select>
            <select value={selectedDepartment} onChange={(event) => setSelectedDepartment(event.target.value)} style={selectStyle}>{[...new Set(data.catalog.map((entry) => entry.department))].map((department) => <option key={department} value={department}>{departmentLabels[department] || department}</option>)}</select>
            {pendingRoleCount > 0 && (
              <>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => setPendingRolePermissions({})}
                  style={{ ...buttonStyle, background: '#334155', borderColor: '#475569' }}
                >
                  تراجع
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void commitRolePermissions()}
                  style={{ ...buttonStyle, background: '#059669', borderColor: '#10b981' }}
                >
                  {saveProgress || `حفظ التغييرات (${pendingRoleCount})`}
                </button>
              </>
            )}
          </div>
        </div>
        <div style={{ overflowX: 'auto', marginTop: 12 }}><table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 880 }}><thead><tr><th style={{ textAlign: 'right', padding: 8 }}>المورد</th>{actions.map((action) => <th key={action} style={{ padding: 8 }}>{actionLabels[action]}</th>)}</tr></thead><tbody>{visibleCatalog.map((entry) => <tr key={`${entry.department}.${entry.resource}`} style={{ borderTop: '1px solid #334155' }}><th style={{ textAlign: 'right', padding: 8 }}>{resourceLabels[entry.resource] || entry.resource}</th>{entry.actions.map((action) => {
          const cellKey = `${selectedRole}|${selectedDepartment}|${entry.resource}|${action}`;
          const savedEffect: PermissionEffect = data.rolePermissions.find((item) => item.roleId === selectedRole && item.department === selectedDepartment && item.resource === entry.resource && item.action === action)?.effect || 'INHERIT';
          const isDirty = Object.prototype.hasOwnProperty.call(pendingRolePermissions, cellKey);
          const currentValue: PermissionEffect = isDirty ? pendingRolePermissions[cellKey] : savedEffect;
          return <td key={action} style={{ padding: 5 }}>
            <select
              aria-label={`${resourceLabels[entry.resource] || entry.resource}: ${actionLabels[action]}`}
              disabled={busy || !selectedRole}
              value={currentValue}
              onChange={(event) => stageRolePermission(entry.resource, action, event.target.value as PermissionEffect)}
              style={getCellStyle(currentValue, isDirty)}
            >
              <option value="INHERIT">منع افتراضي</option>
              <option value="ALLOW">سماح</option>
              <option value="DENY">منع</option>
            </select>
          </td>;
        })}</tr>)}</tbody></table></div>
      </section>
    </div>}
  </main>;
}