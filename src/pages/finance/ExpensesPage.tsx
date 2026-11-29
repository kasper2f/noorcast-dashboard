import { usePermissions } from '@/hooks/usePermissions';
import { useState, useEffect } from 'react';
import { FiDownload, FiRefreshCcw } from 'react-icons/fi';
import {
  saveExpenseToSheet,
  getExpensesSheet,
  getFixedExpensesSheet,
  getInvoicesSheet,
  getIncomingBillsSheet,
  getHRPayrollSheet,
  getInvestorsSheet,
  getInstantCache,
  subscribeToCacheUpdates
} from '@/services/dbService';

export default function ExpensesPage() {
  const { can } = usePermissions();

  // تهيئة كافة الجداول فوراً من localStorage بدون شاشة تحميل فارغة
  const [invoices, setInvoices] = useState<any[]>(() => getInstantCache('getInvoices', []));
  const [incomingBills, setIncomingBills] = useState<any[]>(() => getInstantCache('getIncomingBills', []));
  const [manualExpenses, setManualExpenses] = useState<any[]>(() =>
    getInstantCache('getExpenses', []).filter((e: any) => String(e.id || '').startsWith('MANUAL-'))
  );
  const [fixedExpenses, setFixedExpenses] = useState<any[]>(() => getInstantCache('getFixedExpenses', []));
  const [hrPayroll, setHrPayroll] = useState<any[]>(() => getInstantCache('getPayroll', []));
  const [investors, setInvestors] = useState<any[]>(() => getInstantCache('getInvestors', []));

  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<'main' | 'fixed' | 'investors'>('main');

  // حالة فلتر الضريبة (الكل أو الخاضعة للضريبة فقط)
  const [taxFilterMode, setTaxFilterMode] = useState<'all' | 'taxable_only'>('all');

  const cleanPrice = (val: any) => {
    if (val === null || val === undefined || val === '') return 0;
    if (typeof val === 'number') return isNaN(val) ? 0 : val;
    const cleanStr = String(val).replace(/,/g, '').replace(/[^0-9.-]/g, '');
    const num = parseFloat(cleanStr);
    return isNaN(num) ? 0 : num;
  };

  const formatDateClean = (dateStr: string) => {
    if (!dateStr) return '-';
    try {
      const cleanDatePart = String(dateStr).split('T')[0];
      const parts = cleanDatePart.split('-');
      if (parts.length === 3) {
        const year = parts[0];
        const month = parseInt(parts[1], 10);
        const dayNum = parseInt(parts[2], 10);
        return `${dayNum}/${month}/${year}`;
      }
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return dateStr;
      return `${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear()}`;
    } catch {
      return dateStr;
    }
  };

  const formatBillVatDisplay = (b: any) => {
    const treatment = String(b.vatTreatment || '').trim();
    const hasRecordedVat =
      b.vatAmount !== null &&
      b.vatAmount !== undefined &&
      String(b.vatAmount).trim() !== '';
    const numericVat = hasRecordedVat ? cleanPrice(b.vatAmount) * b.financials.ratio : 0;

    if (treatment === 'out_of_scope') {
      return '0 ر.س (غير خاضعة)';
    }
    if (treatment === 'exempt') {
      return '0 ر.س (معفاة)';
    }
    if (treatment === 'zero_rated') {
      return '0 ر.س (نسبة صفرية)';
    }
    if (
      b.documentStatus === 'verified' &&
      b.recoverableVatAmount != null &&
      String(b.recoverableVatAmount).trim() !== ''
    ) {
      return `${(cleanPrice(b.recoverableVatAmount) * b.financials.ratio).toLocaleString()} ر.س (مستردة)`;
    }
    if (hasRecordedVat) {
      return numericVat === 0 ? '0 ر.س (بدون ضريبة)' : `${numericVat.toLocaleString()} ر.س`;
    }
    return 'غير مسجلة';
  };

  const loadCloudAccountingData = async (forceRefresh = false) => {
    try {
      setLoading(true);

      const [cloudInvoices, cloudBills, cloudExpenses, cloudFixed, hrData, invsData] = await Promise.all([
        getInvoicesSheet(forceRefresh).catch(() => null),
        getIncomingBillsSheet(forceRefresh).catch(() => null),
        getExpensesSheet(forceRefresh).catch(() => null),
        getFixedExpensesSheet(forceRefresh).catch(() => null),
        getHRPayrollSheet(forceRefresh).catch(() => null),
        getInvestorsSheet(forceRefresh).catch(() => null)
      ]);

      if (Array.isArray(cloudInvoices)) setInvoices(cloudInvoices);
      if (Array.isArray(cloudBills)) setIncomingBills(cloudBills);
      if (Array.isArray(cloudExpenses)) {
        setManualExpenses(cloudExpenses.filter((e: any) => String(e.id || '').startsWith('MANUAL-')));
      }
      if (Array.isArray(cloudFixed)) setFixedExpenses(cloudFixed);
      if (Array.isArray(hrData)) setHrPayroll(hrData);
      if (Array.isArray(invsData)) setInvestors(invsData);
    } catch (error) {
      console.error("خطأ في جلب البيانات المحاسبية:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCloudAccountingData(false);

    // الاستماع لأي تحديث فوري في الكاش المحلي أو الخلفي
    const unsubInvoices = subscribeToCacheUpdates('getInvoices', (fresh) => {
      if (Array.isArray(fresh)) setInvoices(fresh);
    });
    const unsubBills = subscribeToCacheUpdates('getIncomingBills', (fresh) => {
      if (Array.isArray(fresh)) setIncomingBills(fresh);
    });
    const unsubExpenses = subscribeToCacheUpdates('getExpenses', (fresh) => {
      if (Array.isArray(fresh)) {
        setManualExpenses(fresh.filter((e: any) => String(e.id || '').startsWith('MANUAL-')));
      }
    });
    const unsubFixed = subscribeToCacheUpdates('getFixedExpenses', (fresh) => {
      if (Array.isArray(fresh)) setFixedExpenses(fresh);
    });
    const unsubPayroll = subscribeToCacheUpdates('getPayroll', (fresh) => {
      if (Array.isArray(fresh)) setHrPayroll(fresh);
    });
    const unsubInvestors = subscribeToCacheUpdates('getInvestors', (fresh) => {
      if (Array.isArray(fresh)) setInvestors(fresh);
    });

    return () => {
      unsubInvoices();
      unsubBills();
      unsubExpenses();
      unsubFixed();
      unsubPayroll();
      unsubInvestors();
    };
  }, []);

  const [formData, setFormData] = useState({
    id: '',
    description: '',
    category: 'تشغيل',
    amount: '',
    responsible: '',
    type: 'مصروف',
    date: new Date().toISOString().split('T')[0]
  });
  const [isModalOpen, setIsModalOpen] = useState(false);

  const getEffectiveFinancials = (item: any) => {
    const status = String(item.status || '').trim();
    const rawTotal = cleanPrice(
      item.totalIncludingVat !== undefined && item.totalIncludingVat !== ''
        ? item.totalIncludingVat
        : (item.total || item.amount)
    );

    let ratio = 0;
    if (status === 'تم سداد الفاتورة كاملة' || status === 'تم التنفيذ' || status === 'تم السداد' || status === 'مسددة') {
      ratio = 1.0;
    } else if (status === 'تم سداد المقدم') {
      ratio = 0.5;
    }

    const effectiveTotal = rawTotal * ratio;
    const recordedVat = item.vatAmount === '' || item.vatAmount == null ? null : cleanPrice(item.vatAmount);
    const effectiveVat = recordedVat == null ? null : recordedVat * ratio;
    const effectiveBasic = effectiveVat == null ? null : effectiveTotal - effectiveVat;

    return { ratio, effectiveTotal, effectiveVat, effectiveBasic, statusLabel: status };
  };

  // 💡 1. الإيرادات: تعتمد على الفواتير الصادرة المسددة (باستبعاد المسودات والملغاة)
  const paidInvoicesList = invoices
    .filter((inv) => inv.documentStatus !== 'draft' && inv.documentStatus !== 'voided')
    .map((inv) => {
      const financials = getEffectiveFinancials(inv);
      return { ...inv, financials };
    })
    .filter((inv) => inv.financials.ratio > 0);

  const totalRevenues = paidInvoicesList.reduce((sum, inv) => sum + cleanPrice(inv.financials.effectiveTotal), 0);
  const totalInvoicesVat = paidInvoicesList
    .filter((inv) => inv.documentStatus === 'issued' && inv.financials.effectiveVat != null)
    .reduce((sum, inv) => sum + cleanPrice(inv.financials.effectiveVat), 0);

  // 💡 2. المصروفات: تعتمد على الفواتير الواردة المسددة + الحركات اليدوية المسجلة
  const paidIncomingBillsList = incomingBills
    .map((bill) => {
      const financials = getEffectiveFinancials(bill);
      return { ...bill, financials };
    })
    .filter((bill) => {
      if (bill.financials.ratio === 0) return false;
      const hasVerifiedRecordedVat =
        bill.documentStatus === 'verified' &&
        bill.vatAmount !== '' &&
        bill.vatAmount != null &&
        bill.recoverableVatAmount !== '' &&
        bill.recoverableVatAmount != null;
      if (taxFilterMode === 'taxable_only' && !hasVerifiedRecordedVat) return false;
      return true;
    });

  const activeManualExpenses = taxFilterMode === 'taxable_only' ? [] : manualExpenses;
  const totalManualExpenses = activeManualExpenses.reduce((sum, exp) => sum + cleanPrice(exp.amount), 0);

  const totalExpenses =
    paidIncomingBillsList.reduce((sum, bill) => sum + cleanPrice(bill.financials.effectiveTotal), 0) +
    totalManualExpenses;

  const totalBillsVat = paidIncomingBillsList
    .filter((bill) => bill.documentStatus === 'verified' && bill.recoverableVatAmount !== '' && bill.recoverableVatAmount != null)
    .reduce((sum, bill) => sum + cleanPrice(bill.recoverableVatAmount) * bill.financials.ratio, 0);

  // 💡 3. الالتزامات القائمة:
  // - الفواتير الواردة غير المسددة
  // - التزامات "مرة واحدة" غير المسددة فقط
  // - كافة الالتزامات الدورية (شهري، ربع سنوي، نصف سنوي، سنوي) تبقى قائمة حتى تُحذف أو تُلغى
  const isUnpaidStatus = (rawStatus: any) => {
    const status = String(rawStatus || '').trim();
    return status === 'قيد الانتظار' || status === 'معلق' || status === 'غير مسددة';
  };

  const pendingIncomingBillsTotal = incomingBills
    .filter((b) => b.documentStatus !== 'rejected' && isUnpaidStatus(b.status))
    .reduce((sum, b) => sum + cleanPrice(b.totalIncludingVat || b.amount || b.total), 0);

  const activeFixedExpensesTotal = fixedExpenses
    .filter((fix) => {
      const status = String(fix.status || '').trim();
      const cycle = String(fix.billingCycle || 'شهري').trim();
      if (status === 'ملغي' || status === 'موقوف') return false;
      if (cycle === 'مرة واحدة') {
        return isUnpaidStatus(status);
      }
      return true;
    })
    .reduce((sum, fix) => sum + cleanPrice(fix.amount), 0);

  const totalLiabilities = pendingIncomingBillsTotal + activeFixedExpensesTotal;

  // 💡 4. صافي الضريبة والأرباح (يتأثر فقط بالفواتير الصادرة والواردة دون احتساب الالتزامات الثابتة المرجعية)
  const netVatDue = totalInvoicesVat - totalBillsVat;
  const netActualProfit = totalRevenues - totalExpenses - pendingIncomingBillsTotal - (netVatDue > 0 ? netVatDue : 0);

  const handleExportFinancialReport = () => {
    const reportTitle =
      taxFilterMode === 'taxable_only'
        ? "=== ملخص داخلي للفواتير الواردة الموثقة ضريبياً (ليس إقراراً ضريبياً) ==="
        : "=== تقرير مالي داخلي (ليس إقراراً ضريبياً) ===";

    const reportRows = [
      [reportTitle],
      [`إجمالي الإيرادات:,${totalRevenues} ر.س`],
      [`إجمالي المصروفات:,${totalExpenses} ر.س`],
      [`إجمالي الالتزامات القائمة:,${totalLiabilities} ر.س`],
      [`ضريبة المخرجات (الفواتير الصادرة):,${totalInvoicesVat} ر.س`],
      [`ضريبة المدخلات القابلة للاسترداد:,${totalBillsVat} ر.س`],
      [`صافي ضريبة القيمة المضافة المسجلة داخلياً:,${netVatDue} ر.س`],
      [`صافي الربح الفعلي:,${netActualProfit} ر.س`],
      [""],
      ["=== تفصيل الحركات ==="],
      ["رقم المستند", "المصدر / الوصف", "النوع", "التصنيف", "المبلغ (ر.س)", "الضريبة (ر.س)", "الحالة", "التاريخ"]
    ];

    paidInvoicesList.forEach((inv: any) => {
      reportRows.push([
        inv.number || inv.id,
        `فاتورة صادرة - ${inv.client}`,
        "إيراد",
        "مبيعات",
        cleanPrice(inv.financials.effectiveTotal),
        inv.financials.effectiveVat != null ? cleanPrice(inv.financials.effectiveVat) : 0,
        inv.financials.statusLabel,
        formatDateClean(inv.dueDate || inv.date)
      ]);
    });

    paidIncomingBillsList.forEach((b: any) => {
      const billDesc = b.documentStatus === 'verified' ? "فاتورة واردة - تمت مراجعتها" : "فاتورة واردة - غير مراجعة";
      const vatVal =
        b.documentStatus === 'verified' && b.recoverableVatAmount != null
          ? cleanPrice(b.recoverableVatAmount) * b.financials.ratio
          : (b.vatAmount != null ? cleanPrice(b.vatAmount) * b.financials.ratio : 0);
      reportRows.push([
        b.id,
        `${billDesc} - ${b.supplier}`,
        "مصروف",
        b.category || b.supplier,
        -cleanPrice(b.financials.effectiveTotal),
        vatVal,
        b.financials.statusLabel,
        formatDateClean(b.dueDate || b.date)
      ]);
    });

    activeManualExpenses.forEach((exp: any) => {
      reportRows.push([
        exp.id,
        `حركة يدوية - ${exp.description}`,
        "مصروف",
        exp.category || "تشغيل",
        -cleanPrice(exp.amount),
        0,
        "مسددة",
        formatDateClean(exp.date)
      ]);
    });

    const csvContent = "\uFEFF" + reportRows.map((e) => e.join(",")).join("\n");
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `تقرير_مالي_${taxFilterMode === 'taxable_only' ? 'خاضع_للضريبة' : 'شامل'}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleSaveExpense = async () => {
    if (!formData.description || !formData.amount) {
      alert("الرجاء إدخال الوصف والمبلغ.");
      return;
    }
    try {
      setLoading(true);
      const newRecord = {
        id: 'MANUAL-' + Date.now(),
        description: formData.description,
        category: formData.category,
        amount: cleanPrice(formData.amount),
        responsible: formData.responsible || 'الإدارة',
        date: formData.date
      };
      await saveExpenseToSheet(newRecord);
      setManualExpenses((prev) => [newRecord, ...prev]);
      resetForm();
      alert("تم الحفظ بنجاح! ✅");
    } catch (err) {
      alert("فشل الحفظ.");
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setFormData({ id: '', description: '', category: 'تشغيل', amount: '', responsible: '', type: 'مصروف', date: new Date().toISOString().split('T')[0] });
    setIsModalOpen(false);
  };

  const hasAnyCachedRows =
    paidInvoicesList.length > 0 ||
    paidIncomingBillsList.length > 0 ||
    activeManualExpenses.length > 0 ||
    hrPayroll.length > 0 ||
    investors.length > 0;

  return (
    <div style={{ padding: '24px', color: 'white', minHeight: '100vh', background: '#0f172a', fontFamily: 'Cairo, sans-serif', boxSizing: 'border-box' }}>

      <style>{`
        @media (max-width: 900px) {
          .desktop-table-view { display: none !important; }
          .mobile-cards-view { display: flex !important; }
        }
        @media (min-width: 901px) {
          .desktop-table-view { display: block !important; }
          .mobile-cards-view { display: none !important; }
        }
      `}</style>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '15px' }}>
        <div>
          <h1 style={{ margin: 0, fontSize: '1.5rem', fontWeight: 'bold' }}>الايرادات والمصروفات</h1>
          <p style={{ color: '#94a3b8', fontSize: '0.85rem', margin: '4px 0 0 0' }}>ملخص مالي داخلي يعتمد على القيم المسجلة في المستندات ولا يستنتج الضريبة للسجلات القديمة</p>
        </div>

        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          <button onClick={() => loadCloudAccountingData(true)} style={{ background: '#334155', color: 'white', padding: '8px 16px', borderRadius: '8px', border: 'none', cursor: 'pointer', fontWeight: 'bold', display: 'flex', alignItems: 'center' }} disabled={loading}>
            <FiRefreshCcw style={{ marginLeft: '5px' }} /> {loading ? 'جاري السحب...' : 'تحديث 🔄'}
          </button>
          {can('finance', 'expenses', 'export') && (<button onClick={handleExportFinancialReport} style={{ background: '#059669', color: 'white', padding: '8px 16px', borderRadius: '8px', border: 'none', cursor: 'pointer', fontWeight: 'bold', display: 'flex', alignItems: 'center' }}>
            <FiDownload style={{ marginLeft: '5px' }} /> تحميل Excel 📊
          </button>)}
          {can('finance', 'expenses', 'create') && (<button onClick={() => setIsModalOpen(true)} style={primaryBtn}>+ إضافة حركة يدوية</button>)}
        </div>
      </div>

      <div style={{ display: 'flex', gap: '15px', marginTop: '20px', background: '#1e293b', padding: '12px 18px', borderRadius: '12px', border: '1px solid #334155', alignItems: 'center', flexWrap: 'wrap' }}>
        <span style={{ fontSize: '0.9rem', color: '#94a3b8', fontWeight: 'bold' }}>عرض المصروفات:</span>
        <button
          onClick={() => setTaxFilterMode('all')}
          style={{ padding: '8px 16px', borderRadius: '8px', border: taxFilterMode === 'all' ? '1px solid #3b82f6' : '1px solid #334155', background: taxFilterMode === 'all' ? '#2563eb' : '#0f172a', color: 'white', fontWeight: 'bold', cursor: 'pointer', fontSize: '0.85rem' }}
        >
          الكل
        </button>
        <button
          onClick={() => setTaxFilterMode('taxable_only')}
          style={{ padding: '8px 16px', borderRadius: '8px', border: taxFilterMode === 'taxable_only' ? '1px solid #059669' : '1px solid #334155', background: taxFilterMode === 'taxable_only' ? '#059669' : '#0f172a', color: 'white', fontWeight: 'bold', cursor: 'pointer', fontSize: '0.85rem' }}
        >
          الفواتير الواردة الموثقة ضريبياً فقط
        </button>
      </div>

      <div style={{ display: 'flex', gap: '10px', marginTop: '20px', borderBottom: '1px solid #334155', paddingBottom: '12px', flexWrap: 'wrap' }}>
        <button onClick={() => setActiveTab('main')} style={tabBtnStyle(activeTab === 'main')}> الإيرادات والمصروفات الرئيسية</button>
        <button onClick={() => setActiveTab('fixed')} style={tabBtnStyle(activeTab === 'fixed')}> المصروفات الثابتة والرواتب (مرجعي)</button>
        <button onClick={() => setActiveTab('investors')} style={tabBtnStyle(activeTab === 'investors')}> المستثمرين رؤوس الأموال</button>
      </div>

      {activeTab === 'main' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '15px', marginTop: '20px' }}>
          <div style={cardStyle}>
            <span style={{ color: '#94a3b8', fontSize: '0.8rem' }}>إجمالي الإيرادات:</span>
            <strong style={{ display: 'block', fontSize: '1.4rem', color: '#4ade80', marginTop: '5px' }}>{totalRevenues.toLocaleString()} ر.س</strong>
          </div>
          <div style={cardStyle}>
            <span style={{ color: '#94a3b8', fontSize: '0.8rem' }}>إجمالي المصروفات التشغيلية:</span>
            <strong style={{ display: 'block', fontSize: '1.4rem', color: '#f87171', marginTop: '5px' }}>{totalExpenses.toLocaleString()} ر.س</strong>
          </div>
          <div style={cardStyle}>
            <span style={{ color: '#94a3b8', fontSize: '0.8rem' }}>إجمالي الالتزامات القائمة:</span>
            <strong style={{ display: 'block', fontSize: '1.4rem', color: '#38bdf8', marginTop: '5px' }}>{totalLiabilities.toLocaleString()} ر.س</strong>
            <span style={{ display: 'block', fontSize: '0.72rem', color: '#94a3b8', marginTop: '4px' }}>
              فواتير معلقة: {pendingIncomingBillsTotal.toLocaleString()} | دورية/قائمة: {activeFixedExpensesTotal.toLocaleString()}
            </span>
          </div>
          <div style={cardStyle}>
            <span style={{ color: '#94a3b8', fontSize: '0.8rem' }}>صافي VAT المسجلة داخلياً (ليس إقراراً ضريبياً):</span>
            <strong style={{ display: 'block', fontSize: '1.4rem', color: '#fbbf24', marginTop: '5px' }}>{netVatDue.toLocaleString()} ر.س</strong>
            <span style={{ display: 'block', fontSize: '0.72rem', color: '#94a3b8', marginTop: '4px' }}>
              صادر: {totalInvoicesVat.toLocaleString()} | وارد مسترد: {totalBillsVat.toLocaleString()}
            </span>
          </div>
          <div style={{ ...cardStyle, background: '#065f46', border: '1px solid #059669' }}>
            <span style={{ color: '#d1fae5', fontSize: '0.8rem' }}>صافي الربح الفعلي للشركة:</span>
            <strong style={{ display: 'block', fontSize: '1.5rem', color: 'white', marginTop: '5px' }}>{netActualProfit.toLocaleString()} ر.س</strong>
          </div>
        </div>
      )}

      {loading && !hasAnyCachedRows ? (
        <div style={{ textAlign: 'center', padding: '60px', color: '#38bdf8', fontSize: '1.1rem', fontWeight: 'bold' }}>
          🔄 جاري جلب الحركات المحاسبية بدقة...
        </div>
      ) : (
        <>
          {activeTab === 'main' && (
            <div style={{ marginTop: '20px' }}>

              {/* 1. جدول اللابتوب */}
              <div className="desktop-table-view" style={{ overflowX: 'auto', background: '#1e293b', padding: '20px', borderRadius: '16px', border: '1px solid #334155', boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.2)' }}>
                <h3 style={{ marginTop: 0, color: 'white', fontSize: '1.1rem' }}>سجل الحركات المالية (فواتير صادرة وواردة وحركات يدوية)</h3>
                <table style={{ width: '100%', borderCollapse: 'collapse', color: 'white', marginTop: '10px', minWidth: '1000px' }}>
                  <thead>
                    <tr style={{ borderBottom: '2px solid #334155', background: '#0f172a', color: '#94a3b8' }}>
                      {['المصدر / رقم المستند', 'النوع', 'التصنيف', 'المبلغ', 'الضريبة (VAT)', 'الجهة / المسؤول', 'الحالة', 'التاريخ'].map(h => <th key={h} style={thStyle}>{h}</th>)}
                    </tr>
                  </thead>
                  <tbody>
                    {paidInvoicesList.map((inv: any, index: number) => (
                      <tr key={`inv-${inv.id}`} style={{ borderBottom: '1px solid #334155', background: index % 2 === 0 ? '#1e293b' : '#1a2638' }}>
                        <td style={{ ...tdStyle, fontWeight: 'bold' }}>
                          فاتورة صادرة
                          <div style={{ fontSize: '0.75rem', color: '#38bdf8' }}>{inv.number || inv.id}</div>
                        </td>
                        <td style={{ ...tdStyle, color: '#4ade80', fontWeight: 'bold' }}>إيراد</td>
                        <td style={tdStyle}>مبيعات</td>
                        <td style={{ ...tdStyle, color: '#4ade80', fontWeight: 'bold' }}>+{cleanPrice(inv.financials.effectiveTotal).toLocaleString()} ر.س</td>
                        <td style={{ ...tdStyle, color: '#fbbf24', fontSize: '0.85rem' }}>
                          {inv.documentStatus === 'issued' && inv.financials.effectiveVat != null
                            ? `${cleanPrice(inv.financials.effectiveVat).toLocaleString()} ر.س`
                            : 'غير مسجلة'}
                        </td>
                        <td style={tdStyle}>{inv.client}</td>
                        <td style={tdStyle}>{inv.financials.statusLabel}</td>
                        <td style={{ ...tdStyle, color: '#f59e0b', fontWeight: 'bold' }}>{formatDateClean(inv.dueDate || inv.date)}</td>
                      </tr>
                    ))}
                    {paidIncomingBillsList.map((b: any, index: number) => {
                      const billSourceText = b.documentStatus === 'verified' ? "فاتورة واردة - تمت مراجعتها" : "فاتورة واردة - غير مراجعة";
                      const vatDisplay = formatBillVatDisplay(b);
                      const isZeroOrExempt = vatDisplay.startsWith('0 ر.س');

                      return (
                        <tr key={`bill-${b.id}`} style={{ borderBottom: '1px solid #334155', background: (index + paidInvoicesList.length) % 2 === 0 ? '#1e293b' : '#1a2638' }}>
                          <td style={{ ...tdStyle, fontWeight: 'bold' }}>
                            {billSourceText}
                            <div style={{ fontSize: '0.75rem', color: '#94a3b8' }}>{b.id}</div>
                          </td>
                          <td style={{ ...tdStyle, color: '#f87171', fontWeight: 'bold' }}>مصروف</td>
                          <td style={tdStyle}>{b.category || b.supplier}</td>
                          <td style={{ ...tdStyle, color: '#f87171', fontWeight: 'bold' }}>-{cleanPrice(b.financials.effectiveTotal).toLocaleString()} ر.س</td>
                          <td style={{ ...tdStyle, color: isZeroOrExempt ? '#94a3b8' : '#fbbf24', fontSize: '0.85rem' }}>{vatDisplay}</td>
                          <td style={tdStyle}>{b.supplier}</td>
                          <td style={tdStyle}>{b.financials.statusLabel}</td>
                          <td style={{ ...tdStyle, color: '#f59e0b', fontWeight: 'bold' }}>{formatDateClean(b.dueDate || b.date)}</td>
                        </tr>
                      );
                    })}
                    {activeManualExpenses.map((exp: any, index: number) => (
                      <tr key={`exp-${exp.id}`} style={{ borderBottom: '1px solid #334155', background: (index + paidInvoicesList.length + paidIncomingBillsList.length) % 2 === 0 ? '#1e293b' : '#1a2638' }}>
                        <td style={{ ...tdStyle, fontWeight: 'bold' }}>
                          {exp.description}
                          <div style={{ fontSize: '0.75rem', color: '#94a3b8' }}>حركة يدوية</div>
                        </td>
                        <td style={{ ...tdStyle, color: '#f87171', fontWeight: 'bold' }}>مصروف</td>
                        <td style={tdStyle}>{exp.category || 'تشغيل'}</td>
                        <td style={{ ...tdStyle, color: '#f87171', fontWeight: 'bold' }}>-{cleanPrice(exp.amount).toLocaleString()} ر.س</td>
                        <td style={{ ...tdStyle, color: '#94a3b8', fontSize: '0.85rem' }}>0 ر.س (غير خاضعة)</td>
                        <td style={tdStyle}>{exp.responsible || 'الإدارة'}</td>
                        <td style={tdStyle}>مسددة</td>
                        <td style={{ ...tdStyle, color: '#f59e0b', fontWeight: 'bold' }}>{formatDateClean(exp.date)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* 2. عرض الجوال */}
              <div className="mobile-cards-view" style={{ display: 'none', flexDirection: 'column', gap: '14px', marginTop: '20px' }}>
                {paidInvoicesList.map((inv: any) => (
                  <div key={`inv-m-${inv.id}`} style={{ background: '#1e293b', border: '1px solid #334155', borderRadius: '14px', padding: '16px', display: 'flex', flexDirection: 'column', gap: '8px', color: 'white' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontWeight: 'bold', color: '#4ade80' }}>فاتورة صادرة ({inv.number || inv.id})</span>
                      <span style={{ fontSize: '0.75rem', color: '#94a3b8' }}>📅 {formatDateClean(inv.dueDate || inv.date)}</span>
                    </div>
                    <div style={{ fontSize: '1rem', fontWeight: 'bold', color: '#f8fafc' }}>العميل: {inv.client}</div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid #334155', paddingTop: '8px' }}>
                      <div>
                        <span style={{ color: '#4ade80', fontWeight: 'bold', fontSize: '1.05rem', display: 'block' }}>+{cleanPrice(inv.financials.effectiveTotal).toLocaleString()} ر.س</span>
                        {inv.documentStatus === 'issued' && inv.financials.effectiveVat != null && (
                          <span style={{ fontSize: '0.75rem', color: '#fbbf24' }}>الضريبة: {cleanPrice(inv.financials.effectiveVat).toLocaleString()} ر.س</span>
                        )}
                      </div>
                      <span style={{ padding: '3px 8px', borderRadius: '4px', background: '#065f46', fontSize: '0.75rem' }}>{inv.financials.statusLabel}</span>
                    </div>
                  </div>
                ))}

                {paidIncomingBillsList.map((b: any) => {
                  const billSourceText = b.documentStatus === 'verified' ? "فاتورة واردة (تمت مراجعتها)" : "فاتورة واردة (غير مراجعة)";
                  const vatDisplay = formatBillVatDisplay(b);
                  return (
                    <div key={`bill-m-${b.id}`} style={{ background: '#1e293b', border: '1px solid #334155', borderRadius: '14px', padding: '16px', display: 'flex', flexDirection: 'column', gap: '8px', color: 'white' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ fontWeight: 'bold', color: '#f87171' }}>{billSourceText}</span>
                        <span style={{ fontSize: '0.75rem', color: '#94a3b8' }}>📅 {formatDateClean(b.dueDate || b.date)}</span>
                      </div>
                      <div style={{ fontSize: '1rem', fontWeight: 'bold', color: '#f8fafc' }}>المورد: {b.supplier}</div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid #334155', paddingTop: '8px' }}>
                        <div>
                          <span style={{ color: '#f87171', fontWeight: 'bold', fontSize: '1.05rem', display: 'block' }}>-{cleanPrice(b.financials.effectiveTotal).toLocaleString()} ر.س</span>
                          <span style={{ fontSize: '0.75rem', color: vatDisplay.startsWith('0 ر.س') ? '#94a3b8' : '#fbbf24' }}>
                            الضريبة: {vatDisplay}
                          </span>
                        </div>
                        <span style={{ padding: '3px 8px', borderRadius: '4px', background: '#334155', fontSize: '0.75rem' }}>{b.financials.statusLabel}</span>
                      </div>
                    </div>
                  );
                })}
              </div>

            </div>
          )}

          {activeTab === 'fixed' && (
            <div style={{ marginTop: '20px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
              <div className="desktop-table-view" style={{ background: '#1e293b', padding: '20px', borderRadius: '16px', border: '1px solid #334155' }}>
                <h3 style={{ color: '#38bdf8', marginTop: 0, fontSize: '1.1rem' }}>مسودة الرواتب الشهرية (مرجعي)</h3>
                <table style={{ width: '100%', borderCollapse: 'collapse', color: 'white', marginTop: '15px', minWidth: '700px' }}>
                  <thead>
                    <tr style={{ borderBottom: '2px solid #334155', background: '#0f172a', color: '#94a3b8' }}>
                      {['الموظف / الجهة', 'المسمى الوظيفي', 'الراتب الأساسي', 'صافي الاستحقاق', 'الحالة'].map(h => <th key={h} style={thStyle}>{h}</th>)}
                    </tr>
                  </thead>
                  <tbody>
                    {hrPayroll.map((emp: any, index: number) => (
                      <tr key={emp.employeeId || index} style={{ borderBottom: '1px solid #334155', background: index % 2 === 0 ? '#1e293b' : '#1a2638' }}>
                        <td style={{ ...tdStyle, fontWeight: 'bold' }}>{emp.name}</td>
                        <td style={tdStyle}>{emp.position}</td>
                        <td style={tdStyle}>{cleanPrice(emp.salary).toLocaleString()} ر.س</td>
                        <td style={{ ...tdStyle, color: '#38bdf8', fontWeight: 'bold' }}>{cleanPrice(emp.netSalary || emp.salary).toLocaleString()} ر.س</td>
                        <td style={tdStyle}>{emp.status}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {fixedExpenses.length > 0 && (
                <div className="desktop-table-view" style={{ background: '#1e293b', padding: '20px', borderRadius: '16px', border: '1px solid #334155' }}>
                  <h3 style={{ color: '#fbbf24', marginTop: 0, fontSize: '1.1rem' }}>الالتزامات والمصروفات الثابتة المجدولة (مرجعي)</h3>
                  <table style={{ width: '100%', borderCollapse: 'collapse', color: 'white', marginTop: '15px', minWidth: '700px' }}>
                    <thead>
                      <tr style={{ borderBottom: '2px solid #334155', background: '#0f172a', color: '#94a3b8' }}>
                        {['البيان', 'التصنيف', 'المبلغ', 'الدورية', 'المسؤول', 'الحالة'].map(h => <th key={h} style={thStyle}>{h}</th>)}
                      </tr>
                    </thead>
                    <tbody>
                      {fixedExpenses.map((fix: any, index: number) => (
                        <tr key={fix.id || index} style={{ borderBottom: '1px solid #334155', background: index % 2 === 0 ? '#1e293b' : '#1a2638' }}>
                          <td style={{ ...tdStyle, fontWeight: 'bold' }}>{fix.description}</td>
                          <td style={tdStyle}>{fix.category}</td>
                          <td style={{ ...tdStyle, color: '#f87171', fontWeight: 'bold' }}>{cleanPrice(fix.amount).toLocaleString()} ر.س</td>
                          <td style={tdStyle}>{fix.billingCycle}</td>
                          <td style={tdStyle}>{fix.responsible || '-'}</td>
                          <td style={tdStyle}>{fix.status}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              <div className="mobile-cards-view" style={{ display: 'none', flexDirection: 'column', gap: '14px', marginTop: '20px' }}>
                {hrPayroll.map((emp: any, index: number) => (
                  <div key={`emp-m-${emp.employeeId || index}`} style={{ background: '#1e293b', border: '1px solid #334155', borderRadius: '14px', padding: '16px', display: 'flex', flexDirection: 'column', gap: '8px', color: 'white' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontWeight: 'bold', fontSize: '1.05rem', color: '#f8fafc' }}>{emp.name}</span>
                      <span style={{ padding: '3px 8px', borderRadius: '4px', background: '#334155', fontSize: '0.75rem' }}>{emp.status}</span>
                    </div>
                    <div style={{ fontSize: '0.85rem', color: '#38bdf8' }}>{emp.position}</div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid #334155', paddingTop: '8px', fontSize: '0.9rem' }}>
                      <span style={{ color: '#94a3b8' }}>الصافي: <strong style={{ color: '#4ade80' }}>{cleanPrice(emp.netSalary || emp.salary).toLocaleString()} ر.س</strong></span>
                      <span style={{ color: '#94a3b8' }}>الأساسي: {cleanPrice(emp.salary).toLocaleString()} ر.س</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'investors' && (
            <div style={{ marginTop: '20px' }}>
              <div className="desktop-table-view" style={{ background: '#1e293b', padding: '20px', borderRadius: '16px', border: '1px solid #334155' }}>
                <h3 style={{ color: 'white', marginTop: 0, fontSize: '1.1rem' }}>قائمة الشركاء والمستثمرين</h3>
                <table style={{ width: '100%', borderCollapse: 'collapse', color: 'white', marginTop: '15px', minWidth: '700px' }}>
                  <thead>
                    <tr style={{ borderBottom: '2px solid #334155', background: '#0f172a', color: '#94a3b8' }}>
                      {['اسم الشريك', 'نسبة الشراكة', 'رأس المال المستثمر', 'حالة الصرف', 'ملاحظات'].map(h => <th key={h} style={thStyle}>{h}</th>)}
                    </tr>
                  </thead>
                  <tbody>
                    {investors.map((inv: any, index: number) => (
                      <tr key={inv.investorId || index} style={{ borderBottom: '1px solid #334155', background: index % 2 === 0 ? '#1e293b' : '#1a2638' }}>
                        <td style={{ ...tdStyle, fontWeight: 'bold', color: '#38bdf8' }}>{inv.name}</td>
                        <td style={tdStyle}>{inv.ownershipPercentage}%</td>
                        <td style={tdStyle}>{cleanPrice(inv.investedAmount).toLocaleString()} ر.س</td>
                        <td style={tdStyle}>{inv.payoutStatus}</td>
                        <td style={tdStyle}>{inv.notes}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="mobile-cards-view" style={{ display: 'none', flexDirection: 'column', gap: '14px', marginTop: '20px' }}>
                {investors.map((inv: any, index: number) => (
                  <div key={`inv-m-${inv.investorId || index}`} style={{ background: '#1e293b', border: '1px solid #334155', borderRadius: '14px', padding: '16px', display: 'flex', flexDirection: 'column', gap: '8px', color: 'white' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontWeight: 'bold', fontSize: '1.05rem', color: '#38bdf8' }}>{inv.name}</span>
                      <span style={{ padding: '3px 8px', borderRadius: '4px', background: '#065f46', fontSize: '0.75rem', fontWeight: 'bold' }}>{inv.ownershipPercentage}%</span>
                    </div>
                    <div style={{ fontSize: '0.9rem', color: '#4ade80' }}>رأس المال: {cleanPrice(inv.investedAmount).toLocaleString()} ر.س</div>
                    {inv.notes && <div style={{ fontSize: '0.8rem', color: '#94a3b8' }}>ملاحظات: {inv.notes}</div>}
                    <div style={{ display: 'flex', justifyContent: 'flex-end', borderTop: '1px solid #334155', paddingTop: '8px', fontSize: '0.8rem' }}>
                      <span>الحالة: {inv.payoutStatus}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}

      {isModalOpen && (
        <div style={modalOverlay}>
          <div style={modalContent}>
            <h3 style={{ marginTop: 0, color: '#1e293b', fontSize: '1.2rem' }}>إضافة حركة مالية يدوية سحابياً</h3>

            <label style={labelStyle}>نوع الحركة:</label>
            <select style={inputStyle} value={formData.type} onChange={e => setFormData({ ...formData, type: e.target.value })}>
              <option value="مصروف">مصروف 💸</option>
              <option value="إيراد">إيراد 💰</option>
            </select>

            <label style={labelStyle}>وصف الحركة:</label>
            <input placeholder="مثل: رسوم بنكية أو اشتراك" style={inputStyle} value={formData.description} onChange={e => setFormData({ ...formData, description: e.target.value })} />

            <label style={labelStyle}>التصنيف:</label>
            <input placeholder="مثل: تشغيل، تسويق" style={inputStyle} value={formData.category} onChange={e => setFormData({ ...formData, category: e.target.value })} />

            <label style={labelStyle}>المبلغ (ر.س):</label>
            <input type="number" placeholder="0.00" style={inputStyle} value={formData.amount} onChange={e => setFormData({ ...formData, amount: e.target.value })} />

            <label style={labelStyle}>المسؤول / الجهة:</label>
            <input placeholder="اسم الجهة أو المسؤول" style={inputStyle} value={formData.responsible} onChange={e => setFormData({ ...formData, responsible: e.target.value })} />

            <div style={{ display: 'flex', gap: '10px', marginTop: '20px', justifyContent: 'flex-end' }}>
              {(can('finance', 'expenses', 'create') || can('finance', 'expenses', 'edit')) && (<button onClick={handleSaveExpense} style={primaryBtn} disabled={loading}>{loading ? 'جاري الحفظ...' : 'حفظ ✅'}</button>)}
              <button onClick={resetForm} style={secondaryBtn}>إلغاء ❌</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const tabBtnStyle = (isActive: boolean) => ({
  background: isActive ? '#2563eb' : '#1e293b',
  color: 'white',
  padding: '10px 18px',
  borderRadius: '10px',
  border: isActive ? '1px solid #3b82f6' : '1px solid #334155',
  cursor: 'pointer',
  fontWeight: 'bold',
  fontSize: '0.9rem'
});

const cardStyle = { background: '#1e293b', padding: '16px', borderRadius: '12px', border: '1px solid #334155' };
const thStyle = { padding: '14px 16px', textAlign: 'right' as const, fontSize: '0.9rem' };
const tdStyle = { padding: '14px 16px', textAlign: 'right' as const, fontSize: '0.9rem', verticalAlign: 'middle' as const };
const labelStyle = { display: 'block', fontSize: '0.85rem', fontWeight: 'bold', marginBottom: '5px', color: '#1e293b' };
const inputStyle = { width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1', marginBottom: '12px', boxSizing: 'border-box' as const, color: '#1e293b', fontSize: '0.9rem' };
const primaryBtn = { padding: '8px 16px', background: '#2563eb', border: 'none', borderRadius: '8px', color: 'white', cursor: 'pointer', fontWeight: 'bold' };
const secondaryBtn = { padding: '8px 16px', background: '#64748b', border: 'none', borderRadius: '8px', color: 'white', cursor: 'pointer', fontWeight: 'bold' };
const modalOverlay = { position: 'fixed' as const, top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.6)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 2000, padding: '16px' };
const modalContent = { background: 'white', padding: '24px', borderRadius: '16px', width: '100%', maxWidth: '450px', color: '#1e293b', boxShadow: '0 20px 25px -5px rgba(0,0,0,0.3)' };