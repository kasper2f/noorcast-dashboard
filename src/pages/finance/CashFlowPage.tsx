import { useState, useEffect, useCallback } from 'react';
import {
  getInvoicesSheet,
  getIncomingBillsSheet,
  getExpensesSheet,
  getFixedExpensesSheet,
  getInstantCache,
  subscribeToCacheUpdates
} from '@/services/dbService';
import {
  FiTrendingUp,
  FiTrendingDown,
  FiDollarSign,
  FiRefreshCw,
  FiShield,
  FiPercent,
  FiCheckCircle
} from 'react-icons/fi';

export default function CashFlowPage() {
  const [cashInTotal, setCashInTotal] = useState(0);
  const [cashOutTotal, setCashOutTotal] = useState(0);
  const [liabilitiesTotal, setLiabilitiesTotal] = useState(0);
  const [pendingBillsTotal, setPendingBillsTotal] = useState(0);
  const [activeFixedTotal, setActiveFixedTotal] = useState(0);
  const [vatTotal, setVatTotal] = useState(0);
  const [netActualProfit, setNetActualProfit] = useState(0);

  const [loading, setLoading] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [syncNotice, setSyncNotice] = useState('');

  const cleanPrice = (val: any) => {
    if (val === null || val === undefined || val === '') return 0;
    if (typeof val === 'number') return isNaN(val) ? 0 : val;
    const cleanStr = String(val).replace(/,/g, '').replace(/[^0-9.-]/g, '');
    const num = parseFloat(cleanStr);
    return isNaN(num) ? 0 : num;
  };

  const isUnpaidStatus = (rawStatus: any) => {
    const status = String(rawStatus || '').trim();
    return status === 'قيد الانتظار' || status === 'معلق' || status === 'غير مسددة';
  };

  const calculateMetrics = useCallback(
    (invoicesData: any[], billsData: any[], expensesData: any[], fixedExpensesData: any[]) => {
      // 1. التدفق الداخل (Cash In): الفواتير الصادرة المحصلة فعلياً (باستبعاد المسودات والملغاة)
      const paidInvoices = (Array.isArray(invoicesData) ? invoicesData : []).filter((inv: any) => {
        if (inv.documentStatus === 'draft' || inv.documentStatus === 'voided') return false;
        const s = String(inv.status || '').trim();
        return (
          s === 'تم سداد الفاتورة كاملة' ||
          s === 'تم التنفيذ' ||
          s === 'تم السداد' ||
          s === 'مسددة' ||
          s === 'تم سداد المقدم'
        );
      });

      const totalIn = paidInvoices.reduce((sum: number, inv: any) => {
        const rawTotal = cleanPrice(
          inv.totalIncludingVat !== undefined && inv.totalIncludingVat !== ''
            ? inv.totalIncludingVat
            : inv.total || inv.amount
        );
        const status = String(inv.status || '').trim();
        const ratio = status === 'تم سداد المقدم' ? 0.5 : 1.0;
        return sum + rawTotal * ratio;
      }, 0);
      setCashInTotal(totalIn);

      // 2. التدفق الخارج (Cash Out): الفواتير الواردة المسددة + المصروفات اليدوية
      const rawBills = Array.isArray(billsData) ? billsData : [];
      const paidBillsOut = rawBills.reduce((sum: number, bill: any) => {
        const status = String(bill.status || '').trim();
        let ratio = 0;
        if (
          status === 'تم سداد الفاتورة كاملة' ||
          status === 'تم التنفيذ' ||
          status === 'تم السداد' ||
          status === 'مسددة'
        ) {
          ratio = 1.0;
        } else if (status === 'تم سداد المقدم') {
          ratio = 0.5;
        }
        if (ratio === 0) return sum;
        const rawTotal = cleanPrice(
          bill.totalIncludingVat !== undefined && bill.totalIncludingVat !== ''
            ? bill.totalIncludingVat
            : bill.total || bill.amount
        );
        return sum + rawTotal * ratio;
      }, 0);

      const rawExpenses = Array.isArray(expensesData) ? expensesData : [];
      const manualExpensesOut = rawExpenses
        .filter((e: any) => {
          const isManual = String(e.id || '').startsWith('MANUAL-');
          const t = String(e.type || '').trim().toLowerCase();
          const desc = String(e.description || '').toLowerCase();
          const amount = cleanPrice(e.amount);
          return (
            isManual &&
            t !== 'إيراد' &&
            t !== 'irad' &&
            amount > 0 &&
            amount !== 5750 &&
            !desc.includes('مقدم فاتورة')
          );
        })
        .reduce((sum: number, e: any) => sum + cleanPrice(e.amount), 0);

      const totalOut = paidBillsOut + manualExpensesOut;
      setCashOutTotal(totalOut);

      // 3. الالتزامات القائمة:
      // - الفواتير الواردة غير المسددة (باستبعاد المرفوضة)
      // - التزامات "مرة واحدة" غير المسددة فقط
      // - كافة الالتزامات الدورية (شهري، ربع سنوي، نصف سنوي، سنوي) تبقى قائمة حتى تُلغى أو تُحذف
      const pendingBills = rawBills
        .filter((b: any) => b.documentStatus !== 'rejected' && isUnpaidStatus(b.status))
        .reduce(
          (sum: number, b: any) => sum + cleanPrice(b.totalIncludingVat || b.amount || b.total),
          0
        );

      const rawFixed = Array.isArray(fixedExpensesData) ? fixedExpensesData : [];
      const activeFixed = rawFixed
        .filter((fix: any) => {
          const status = String(fix.status || '').trim();
          const cycle = String(fix.billingCycle || 'شهري').trim();
          if (status === 'ملغي' || status === 'موقوف') return false;
          if (cycle === 'مرة واحدة') {
            return isUnpaidStatus(status);
          }
          return true;
        })
        .reduce((sum: number, fix: any) => sum + cleanPrice(fix.amount), 0);

      setPendingBillsTotal(pendingBills);
      setActiveFixedTotal(activeFixed);
      setLiabilitiesTotal(pendingBills + activeFixed);

      // 4. صافي ضريبة القيمة المضافة المسجلة داخلياً
      const totalInvoicesVat = paidInvoices.reduce((sum: number, invoice: any) => {
        const vatAmount =
          invoice.vatAmount === '' || invoice.vatAmount == null
            ? null
            : cleanPrice(invoice.vatAmount);
        const status = String(invoice.status || '').trim();
        const ratio = status === 'تم سداد المقدم' ? 0.5 : 1;
        return sum + (invoice.documentStatus === 'issued' && vatAmount != null ? vatAmount * ratio : 0);
      }, 0);

      const totalBillsVat = rawBills
        .filter((bill: any) => {
          const s = String(bill.status || '').trim();
          const isPaid =
            s === 'مسددة' ||
            s === 'تم السداد' ||
            s === 'تم سداد الفاتورة كاملة' ||
            s === 'تم التنفيذ' ||
            s === 'تم سداد المقدم';
          return (
            isPaid &&
            bill.documentStatus === 'verified' &&
            bill.recoverableVatAmount !== '' &&
            bill.recoverableVatAmount != null
          );
        })
        .reduce((sum: number, bill: any) => {
          const s = String(bill.status || '').trim();
          const ratio = s === 'تم سداد المقدم' ? 0.5 : 1;
          return sum + cleanPrice(bill.recoverableVatAmount) * ratio;
        }, 0);

      const netVat = totalInvoicesVat - totalBillsVat;
      setVatTotal(netVat);

      // 5. صافي الربح الفعلي للشركة (يتأثر فقط بالفواتير الصادرة والواردة دون خصم الالتزامات الثابتة المرجعية)
      const actualProfit = totalIn - totalOut - pendingBills - (netVat > 0 ? netVat : 0);
      setNetActualProfit(actualProfit);
    },
    []
  );

  // سحب البيانات من السحابة وتحديث المؤشرات
  const loadCloudCashFlowData = useCallback(
    async (isManualSync = false) => {
      try {
        if (isManualSync) {
          setSyncing(true);
          setSyncNotice('');
        } else {
          const hasCache =
            getInstantCache('getInvoices', []).length > 0 ||
            getInstantCache('getIncomingBills', []).length > 0 ||
            getInstantCache('getFixedExpenses', []).length > 0;
          if (!hasCache) setLoading(true);
        }

        const [invoicesData, billsData, expensesData, fixedData] = await Promise.all([
          getInvoicesSheet(isManualSync),
          getIncomingBillsSheet(isManualSync),
          getExpensesSheet(isManualSync),
          getFixedExpensesSheet(isManualSync)
        ]);

        calculateMetrics(invoicesData, billsData, expensesData, fixedData);

        if (isManualSync) {
          setSyncNotice('تمت المزامنة السحابية وتحديث كافة المؤشرات بنجاح ✅');
          setTimeout(() => setSyncNotice(''), 3500);
        }
      } catch (error) {
        console.error('خطأ في جلب بيانات التدفقات النقدية سحابياً:', error);
        if (isManualSync) {
          setSyncNotice('تعذر إكمال المزامنة السحابية، يرجى المحاولة مرة أخرى.');
          setTimeout(() => setSyncNotice(''), 4000);
        }
      } finally {
        setLoading(false);
        setSyncing(false);
      }
    },
    [calculateMetrics]
  );

  useEffect(() => {
    // عرض فوري من الكاش المحلي ثم تحديث من السحابة
    calculateMetrics(
      getInstantCache('getInvoices', []),
      getInstantCache('getIncomingBills', []),
      getInstantCache('getExpenses', []),
      getInstantCache('getFixedExpenses', [])
    );
    void loadCloudCashFlowData(false);

    const recomputeFromCache = () => {
      calculateMetrics(
        getInstantCache('getInvoices', []),
        getInstantCache('getIncomingBills', []),
        getInstantCache('getExpenses', []),
        getInstantCache('getFixedExpenses', [])
      );
    };

    const unsubInv = subscribeToCacheUpdates('getInvoices', recomputeFromCache);
    const unsubBills = subscribeToCacheUpdates('getIncomingBills', recomputeFromCache);
    const unsubExp = subscribeToCacheUpdates('getExpenses', recomputeFromCache);
    const unsubFixed = subscribeToCacheUpdates('getFixedExpenses', recomputeFromCache);

    return () => {
      unsubInv();
      unsubBills();
      unsubExp();
      unsubFixed();
    };
  }, [calculateMetrics, loadCloudCashFlowData]);

  // حساب النسبة المئوية للمؤشرات البصرية للأعمدة
  const maxScale = Math.max(
    cashInTotal,
    cashOutTotal,
    liabilitiesTotal,
    Math.abs(vatTotal),
    Math.abs(netActualProfit),
    1
  );
  const inPercent = Math.min(Math.round((cashInTotal / maxScale) * 100), 100);
  const outPercent = Math.min(Math.round((cashOutTotal / maxScale) * 100), 100);
  const liabilitiesPercent = Math.min(Math.round((liabilitiesTotal / maxScale) * 100), 100);
  const vatPercent = Math.min(Math.round((Math.max(vatTotal, 0) / maxScale) * 100), 100);
  const profitPercent = Math.min(Math.round((Math.abs(netActualProfit) / maxScale) * 100), 100);

  return (
    <div style={{ padding: '32px', color: 'white', minHeight: '100vh', background: '#0f172a', fontFamily: 'Cairo, sans-serif', boxSizing: 'border-box', overflowX: 'hidden' }}>
      <style>{`
        @keyframes spinIcon {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
        .spinning-refresh {
          animation: spinIcon 0.9s linear infinite;
        }
        .sync-action-btn {
          transition: transform 0.15s ease, background-color 0.2s ease, opacity 0.2s ease;
        }
        .sync-action-btn:hover:not(:disabled) {
          background: #1d4ed8 !important;
          transform: translateY(-1px);
        }
        .sync-action-btn:active:not(:disabled) {
          transform: scale(0.97);
        }
        @media (max-width: 600px) {
          .cashflow-grid {
            grid-template-columns: 1fr !important;
          }
          h1 {
            font-size: 1.4rem !important;
          }
        }
      `}</style>

      {/* رأس الصفحة وزر التحديث */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '15px', marginBottom: '20px' }}>
        <div>
          <h1 style={{ margin: 0, fontSize: '1.85rem', fontWeight: 'bold' }}>التدفقات النقدية والمؤشرات الحيوية</h1>
          <p style={{ color: '#94a3b8', fontSize: '0.95rem', margin: '6px 0 0 0' }}>
            مؤشرات الأداء المالي والسيولة النقدية مسحوبة مباشرة وحصرياً من ورقة الإيرادات والمصروفات
          </p>
        </div>

        <button
          type="button"
          className="sync-action-btn"
          onClick={() => void loadCloudCashFlowData(true)}
          disabled={syncing || loading}
          style={{
            ...primaryBtn,
            background: syncing ? '#1e40af' : '#2563eb',
            opacity: syncing ? 0.85 : 1,
            cursor: syncing ? 'wait' : 'pointer'
          }}
        >
          <FiRefreshCw
            className={syncing ? 'spinning-refresh' : ''}
            style={{ marginLeft: '8px', fontSize: '1.05rem' }}
          />
          {syncing ? 'جاري المزامنة السحابية...' : 'مزامنة سحابية 🔄'}
        </button>
      </div>

      {/* شريط إشعار حالة المزامنة */}
      {syncNotice && (
        <div
          role="status"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            background: syncNotice.includes('✅') ? 'rgba(6, 95, 70, 0.85)' : 'rgba(127, 29, 29, 0.85)',
            border: syncNotice.includes('✅') ? '1px solid #10b981' : '1px solid #ef4444',
            color: 'white',
            padding: '10px 16px',
            borderRadius: '10px',
            marginBottom: '20px',
            fontSize: '0.9rem',
            fontWeight: 'bold'
          }}
        >
          <FiCheckCircle />
          <span>{syncNotice}</span>
        </div>
      )}

      {loading ? (
        <div style={{ textAlign: 'center', padding: '80px', color: '#38bdf8', fontSize: '1.1rem', fontWeight: 'bold' }}>
          🔄 جاري حساب وتحليل المؤشرات المالية سحابياً... يرجى الانتظار
        </div>
      ) : (
        <>
          {/* لوحة المؤشرات الرئيسية الـ 5 مع ضبط التجاوب الدقيق */}
          <div className="cashflow-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '16px', marginBottom: '30px' }}>
            {/* 1. التدفق الداخل */}
            <div style={{ background: '#1e293b', padding: '20px', borderRadius: '14px', border: '1px solid #334155', borderRight: '5px solid #16a34a', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)', boxSizing: 'border-box' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                <span style={{ color: '#94a3b8', fontSize: '0.85rem', fontWeight: 'bold' }}>إجمالي التدفق الداخل</span>
                <div style={{ background: 'rgba(22, 163, 74, 0.15)', padding: '8px', borderRadius: '10px' }}>
                  <FiTrendingUp style={{ color: '#4ade80', fontSize: '1.2rem' }} />
                </div>
              </div>
              <strong style={{ display: 'block', fontSize: '1.5rem', color: '#4ade80', fontWeight: 'bold', wordBreak: 'break-word' }}>
                {cashInTotal.toLocaleString()} <span style={{ fontSize: '0.85rem', color: '#94a3b8' }}>ر.س</span>
              </strong>
            </div>

            {/* 2. التدفق الخارج */}
            <div style={{ background: '#1e293b', padding: '20px', borderRadius: '14px', border: '1px solid #334155', borderRight: '5px solid #dc2626', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)', boxSizing: 'border-box' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                <span style={{ color: '#94a3b8', fontSize: '0.85rem', fontWeight: 'bold' }}>إجمالي التدفق الخارج</span>
                <div style={{ background: 'rgba(220, 38, 38, 0.15)', padding: '8px', borderRadius: '10px' }}>
                  <FiTrendingDown style={{ color: '#f87171', fontSize: '1.2rem' }} />
                </div>
              </div>
              <strong style={{ display: 'block', fontSize: '1.5rem', color: '#f87171', fontWeight: 'bold', wordBreak: 'break-word' }}>
                {cashOutTotal.toLocaleString()} <span style={{ fontSize: '0.85rem', color: '#94a3b8' }}>ر.س</span>
              </strong>
            </div>

            {/* 3. الالتزامات القائمة */}
            <div style={{ background: '#1e293b', padding: '20px', borderRadius: '14px', border: '1px solid #334155', borderRight: '5px solid #0284c7', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)', boxSizing: 'border-box' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                <span style={{ color: '#94a3b8', fontSize: '0.85rem', fontWeight: 'bold' }}>إجمالي الالتزامات القائمة</span>
                <div style={{ background: 'rgba(2, 132, 199, 0.15)', padding: '8px', borderRadius: '10px' }}>
                  <FiShield style={{ color: '#38bdf8', fontSize: '1.2rem' }} />
                </div>
              </div>
              <strong style={{ display: 'block', fontSize: '1.5rem', color: '#38bdf8', fontWeight: 'bold', wordBreak: 'break-word' }}>
                {liabilitiesTotal.toLocaleString()} <span style={{ fontSize: '0.85rem', color: '#94a3b8' }}>ر.س</span>
              </strong>
              <span style={{ display: 'block', fontSize: '0.74rem', color: '#94a3b8', marginTop: '6px' }}>
                فواتير معلقة: {pendingBillsTotal.toLocaleString()} | دورية/قائمة: {activeFixedTotal.toLocaleString()}
              </span>
            </div>

            {/* 4. إجمالي الضرائب */}
            <div style={{ background: '#1e293b', padding: '20px', borderRadius: '14px', border: '1px solid #334155', borderRight: '5px solid #d97706', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)', boxSizing: 'border-box' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                <span style={{ color: '#94a3b8', fontSize: '0.85rem', fontWeight: 'bold' }}>صافي VAT المسجل داخلياً (ليس إقراراً)</span>
                <div style={{ background: 'rgba(217, 119, 6, 0.15)', padding: '8px', borderRadius: '10px' }}>
                  <FiPercent style={{ color: '#fbbf24', fontSize: '1.2rem' }} />
                </div>
              </div>
              <strong style={{ display: 'block', fontSize: '1.5rem', color: '#fbbf24', fontWeight: 'bold', wordBreak: 'break-word' }}>
                {vatTotal.toLocaleString()} <span style={{ fontSize: '0.85rem', color: '#94a3b8' }}>ر.س</span>
              </strong>
            </div>

            {/* 5. صافي الربح الفعلي */}
            <div style={{ background: 'linear-gradient(135deg, #065f46 0%, #047857 100%)', padding: '20px', borderRadius: '14px', border: '1px solid #059669', borderRight: '5px solid #10b981', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)', boxSizing: 'border-box', gridColumn: '1 / -1' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                <span style={{ color: '#d1fae5', fontSize: '0.9rem', fontWeight: 'bold' }}>صافي الربح الفعلي للشركة</span>
                <div style={{ background: 'rgba(255, 255, 255, 0.15)', padding: '8px', borderRadius: '10px' }}>
                  <FiDollarSign style={{ color: 'white', fontSize: '1.2rem' }} />
                </div>
              </div>
              <strong style={{ display: 'block', fontSize: '1.8rem', color: 'white', fontWeight: 'bold', wordBreak: 'break-word' }}>
                {netActualProfit.toLocaleString()} <span style={{ fontSize: '0.95rem', color: '#d1fae5' }}>ر.س</span>
              </strong>
            </div>
          </div>

          {/* لوحة المؤشرات البصرية التفاعلية (الأعمدة الملونة) */}
          <div style={{ background: '#1e293b', padding: '28px', borderRadius: '16px', border: '1px solid #334155', boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.2)' }}>
            <h3 style={{ marginTop: 0, marginBottom: '20px', color: 'white', fontSize: '1.1rem' }}>مؤشرات الأداء النسبي للسيولة والربحية 📊</h3>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              {/* مؤشر الإيرادات والتدفق الداخل (أخضر) */}
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px', fontSize: '0.9rem', flexWrap: 'wrap', gap: '5px' }}>
                  <span style={{ color: '#4ade80', fontWeight: 'bold' }}>إجمالي التدفق الداخل (الإيرادات المحصلة)</span>
                  <span style={{ color: 'white', fontWeight: 'bold' }}>{cashInTotal.toLocaleString()} ر.س</span>
                </div>
                <div style={{ width: '100%', background: '#0f172a', height: '12px', borderRadius: '6px', overflow: 'hidden', border: '1px solid #334155' }}>
                  <div style={{ width: `${inPercent}%`, background: '#22c55e', height: '100%', borderRadius: '6px', transition: 'width 0.5s ease-in-out' }}></div>
                </div>
              </div>

              {/* مؤشر المصروفات والتدفق الخارج (أحمر) */}
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px', fontSize: '0.9rem', flexWrap: 'wrap', gap: '5px' }}>
                  <span style={{ color: '#f87171', fontWeight: 'bold' }}>إجمالي التدفق الخارج (المصروفات التشغيلية)</span>
                  <span style={{ color: 'white', fontWeight: 'bold' }}>{cashOutTotal.toLocaleString()} ر.س</span>
                </div>
                <div style={{ width: '100%', background: '#0f172a', height: '12px', borderRadius: '6px', overflow: 'hidden', border: '1px solid #334155' }}>
                  <div style={{ width: `${outPercent}%`, background: '#ef4444', height: '100%', borderRadius: '6px', transition: 'width 0.5s ease-in-out' }}></div>
                </div>
              </div>

              {/* مؤشر الالتزامات القائمة (سماوي) */}
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px', fontSize: '0.9rem', flexWrap: 'wrap', gap: '5px' }}>
                  <span style={{ color: '#38bdf8', fontWeight: 'bold' }}>إجمالي الالتزامات القائمة (فواتير معلقة + دورية)</span>
                  <span style={{ color: 'white', fontWeight: 'bold' }}>{liabilitiesTotal.toLocaleString()} ر.س</span>
                </div>
                <div style={{ width: '100%', background: '#0f172a', height: '12px', borderRadius: '6px', overflow: 'hidden', border: '1px solid #334155' }}>
                  <div style={{ width: `${liabilitiesPercent}%`, background: '#0284c7', height: '100%', borderRadius: '6px', transition: 'width 0.5s ease-in-out' }}></div>
                </div>
              </div>

              {/* مؤشر الضرائب (أصفر) */}
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px', fontSize: '0.9rem', flexWrap: 'wrap', gap: '5px' }}>
                  <span style={{ color: '#fbbf24', fontWeight: 'bold' }}>صافي VAT المسجل داخلياً</span>
                  <span style={{ color: 'white', fontWeight: 'bold' }}>{vatTotal.toLocaleString()} ر.س</span>
                </div>
                <div style={{ width: '100%', background: '#0f172a', height: '12px', borderRadius: '6px', overflow: 'hidden', border: '1px solid #334155' }}>
                  <div style={{ width: `${vatPercent}%`, background: '#f59e0b', height: '100%', borderRadius: '6px', transition: 'width 0.5s ease-in-out' }}></div>
                </div>
              </div>

              {/* مؤشر صافي الربح الفعلي */}
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px', fontSize: '0.9rem', flexWrap: 'wrap', gap: '5px' }}>
                  <span style={{ color: '#34d399', fontWeight: 'bold' }}>صافي الربح الفعلي للشركة</span>
                  <span style={{ color: 'white', fontWeight: 'bold' }}>{netActualProfit.toLocaleString()} ر.س</span>
                </div>
                <div style={{ width: '100%', background: '#0f172a', height: '12px', borderRadius: '6px', overflow: 'hidden', border: '1px solid #334155' }}>
                  <div style={{ width: `${profitPercent}%`, background: '#10b981', height: '100%', borderRadius: '6px', transition: 'width 0.5s ease-in-out' }}></div>
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

const primaryBtn = {
  padding: '10px 20px',
  background: '#2563eb',
  border: 'none',
  borderRadius: '10px',
  color: 'white',
  cursor: 'pointer',
  fontWeight: 'bold',
  display: 'flex',
  alignItems: 'center',
  fontSize: '0.95rem'
};