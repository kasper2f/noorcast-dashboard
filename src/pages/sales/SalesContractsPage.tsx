import { usePermissions } from '@/hooks/usePermissions';
import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { FiPlus, FiFileText, FiDownload, FiDollarSign, FiSettings, FiEdit2, FiTrash2, FiSearch, FiCreditCard, FiUpload, FiRefreshCw, FiX } from 'react-icons/fi';
import {
  saveInvoiceToSheet,
  saveExpenseToSheet,
  saveIncomingBillToSheet,
  getFreelanceFinanceSheet,
  saveFreelanceFinanceToSheet,
  issueInvoiceToSheet,
  updateInvoicePaymentStatusToSheet,
  updateInvoiceFileToSheet,
  updateIncomingBillPaymentStatusToSheet,
  updateIncomingBillReviewStatusToSheet,
  updateIncomingBillFileToSheet,
  getInvoicesSheet,
  getIncomingBillsSheet,
  getQuotesSheet,
  saveQuoteToSheet,
  uploadFileToCloudinary,
  deleteQuoteFromSheet,
  deleteInvoiceFromSheet,
  deleteIncomingBillFromSheet,
  getCompanyProfileSheet,
  saveCompanyProfileToSheet,
  getInstantCache,
  subscribeToCacheUpdates
} from '@/services/dbService';
import { calculateInvoiceVat, parseMoney, SAUDI_STANDARD_VAT_RATE } from '@/utils/vat';
import type { InvoiceLineItem, VatTreatment } from '@/types/invoice';
import { useAuthContext } from '@/context/AuthContext';

const EMPTY_COMPANY_PROFILE = {
  name: '', mainCompanyName: '', crNumber: '', vatNumber: '', city: '',
  bankName: '', bankAccountName: '', bankIban: ''
};

export default function SalesContractsPage() {
  const { can } = usePermissions();
  const { adminData } = useAuthContext();
  const canManageCompanyProfile = adminData?.role === 'admin';
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = searchParams.get('tab');
  const [activeTab, setActiveTabState] = useState<'quotes' | 'invoices' | 'incoming_bills'>(
    initialTab === 'invoices' || initialTab === 'incoming_bills' ? initialTab : 'quotes'
  );
  const setActiveTab = (tab: 'quotes' | 'invoices' | 'incoming_bills') => {
    setActiveTabState(tab);
    if (tab === 'quotes') searchParams.delete('tab');
    else searchParams.set('tab', tab);
    setSearchParams(searchParams, { replace: true });
  };

  const [searchTerm, setSearchTerm] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [loadingCloud, setLoadingCloud] = useState(false);

  const noorcastLogoUrl = 'https://res.cloudinary.com/dfwfh4xzb/image/upload/v1790846600/%D8%AC%D8%AF%D9%8A%D8%AF_%D8%B1%D8%A7%D8%B3%D9%8A_%D8%A7%D8%A8%D9%8A%D8%B61_s6ubcr.png';

  const cleanPrice = (val: any) => {
    if (val === null || val === undefined || val === '') return 0;
    const cleanStr = String(val).replace(/,/g, '').replace(/[^0-9.]/g, '');
    const num = parseFloat(cleanStr);
    return isNaN(num) ? 0 : num;
  };

  const escapeHtml = (value: unknown) => String(value ?? '').replace(/[&<>"']/g, (char) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[char] || char));

  const formatDate = (dateStr: any) => {
    if (!dateStr) return '-';
    try {
      const cleanStr = String(dateStr).split('T')[0].split(' ')[0];
      const dateObj = new Date(cleanStr);
      if (isNaN(dateObj.getTime())) return cleanStr;

      const year = dateObj.getFullYear();
      const month = String(dateObj.getMonth() + 1).padStart(2, '0');
      const day = String(dateObj.getDate()).padStart(2, '0');
      return `${year}-${month}-${day}`;
    } catch {
      return String(dateStr).substring(0, 10);
    }
  };

  const mapQuoteRecord = (q: any) => {
    let parsedItems = [];
    try {
      parsedItems = typeof q.items === 'string' ? JSON.parse(q.items) : (q.items || []);
    } catch {
      parsedItems = [{ serviceName: q.serviceType || 'خدمة', quantity: 1, description: '', unitPrice: cleanPrice(q.amount), discountPercent: 0 }];
    }
    return {
      id: String(q.id || 'QT-2026'),
      client: String(q.client || ''),
      clientTaxNumber: String(q.clientTaxNumber || ''),
      items: parsedItems.length > 0 ? parsedItems : [{ serviceName: 'خدمة', quantity: 1, description: '', unitPrice: cleanPrice(q.amount), discountPercent: 0 }],
      amount: Number(q.amount || 0),
      vat: Number(q.vat || 0),
      total: Number(q.total || 0),
      discount: cleanPrice(q.discount || 0),
      terms: String(q.terms || ''),
      fileUrl: q.fileUrl || '',
      date: formatDate(q.date)
    };
  };

  const mapInvoiceRecord = (inv: any) => {
    let parsedItems: InvoiceLineItem[] = [];
    try {
      parsedItems = typeof inv.items === 'string' ? JSON.parse(inv.items) : (inv.items || []);
    } catch {
      parsedItems = [];
    }
    const documentStatus = String(inv.documentStatus || 'legacy');
    return {
      id: String(inv.id || inv.number || 'INV'),
      number: String(inv.number || ''),
      client: String(inv.client || ''),
      clientTaxNumber: String(inv.clientTaxNumber || ''),
      items: parsedItems,
      amount: inv.subtotalExcludingVat === '' || inv.subtotalExcludingVat == null ? null : Number(inv.subtotalExcludingVat),
      vat: inv.vatAmount === '' || inv.vatAmount == null ? null : Number(inv.vatAmount),
      total: inv.totalIncludingVat === '' || inv.totalIncludingVat == null ? Number(inv.amount || 0) : Number(inv.totalIncludingVat),
      discount: cleanPrice(inv.discount || 0),
      status: String(inv.status || 'تم الإرسال'),
      documentStatus,
      amountBasis: String(inv.amountBasis || 'exclusive'),
      dueDate: formatDate(inv.dueDate),
      date: formatDate(inv.date),
      issuedAt: inv.issuedAt || '',
      fileUrl: inv.fileUrl || '',
      fileName: inv.fileUrl ? 'فاتورة_صادرة.pdf' : ''
    };
  };

  const mapBillRecord = (b: any) => ({
    id: String(b.id || 'BILL'),
    supplier: String(b.supplier || ''),
    supplierTaxNumber: String(b.supplierTaxNumber || ''),
    supplierInvoiceNumber: String(b.supplierInvoiceNumber || ''),
    invoiceDate: formatDate(b.invoiceDate),
    category: String(b.category || ''),
    amount: Number(b.amount || 0),
    vatAmount: b.vatAmount === '' || b.vatAmount == null ? null : Number(b.vatAmount),
    vatTreatment: String(b.vatTreatment || 'unknown'),
    recoverablePercent: b.recoverablePercent === '' || b.recoverablePercent == null ? null : Number(b.recoverablePercent),
    recoverableVatAmount: b.recoverableVatAmount === '' || b.recoverableVatAmount == null ? null : Number(b.recoverableVatAmount),
    documentStatus: String(b.documentStatus || 'legacy'),
    frequency: String(b.frequency || 'شهري'),
    dueDate: formatDate(b.dueDate),
    date: formatDate(b.date),
    status: String(b.status || 'غير معروف'),
    fileUrl: b.fileUrl || '',
    fileName: b.fileUrl ? 'فاتورة_التزام.pdf' : ''
  });

  // تهيئة بيانات الشركة من localStorage فوراً
  const [companyInfo, setCompanyInfo] = useState(() => {
    const cachedProfile = getInstantCache<any[]>('getCompanyProfile', []);
    if (Array.isArray(cachedProfile) && cachedProfile.length > 0) {
      return { ...EMPTY_COMPANY_PROFILE, ...cachedProfile[0] };
    }
    try {
      const saved = localStorage.getItem('noorcast_company_profile') || sessionStorage.getItem('noorcast_company_profile');
      return saved ? { ...EMPTY_COMPANY_PROFILE, ...JSON.parse(saved) } : EMPTY_COMPANY_PROFILE;
    } catch {
      return EMPTY_COMPANY_PROFILE;
    }
  });

  const [isEditingProfile, setIsEditingProfile] = useState(false);

  // تهيئة الجداول فوراً من localStorage لمنع اختفاء البيانات عند التحديث أو التنقل
  const [quotes, setQuotes] = useState<any[]>(() => getInstantCache('getQuotes', []).map(mapQuoteRecord));
  const [invoices, setInvoices] = useState<any[]>(() => getInstantCache('getInvoices', []).map(mapInvoiceRecord));
  const [incomingBills, setIncomingBills] = useState<any[]>(() => getInstantCache('getIncomingBills', []).map(mapBillRecord));

  const [isQuoteModalOpen, setIsQuoteModalOpen] = useState(false);
  const [isInvoiceModalOpen, setIsInvoiceModalOpen] = useState(false);
  const [isBillModalOpen, setIsBillModalOpen] = useState(false);

  const [editingQuoteId, setEditingQuoteId] = useState<string | null>(null);
  const [editingInvoiceId, setEditingInvoiceId] = useState<string | null>(null);

  const [newQuote, setNewQuote] = useState({
    clientName: '',
    clientTaxNumber: '',
    terms: 'صالح لمدة 15 يوماً.',
    discount: 0,
    items: [{ serviceName: '', quantity: 1, description: '', unitPrice: 0, discountPercent: 0 }]
  });

  const [newInvoice, setNewInvoice] = useState({
    clientName: '',
    clientTaxNumber: '',
    status: 'قيد الانتظار',
    dueDate: new Date().toISOString().split('T')[0],
    file: null as File | null,
    discount: 0,
    amountBasis: 'exclusive' as 'exclusive' | 'inclusive',
    items: [{ serviceName: '', quantity: 1, description: '', unitPrice: 0, discountPercent: 0, vatTreatment: 'unknown' as VatTreatment }]
  });

  const [newBill, setNewBill] = useState({
    supplier: '',
    supplierTaxNumber: '',
    supplierInvoiceNumber: '',
    invoiceDate: new Date().toISOString().split('T')[0],
    category: 'إيجار المقر',
    customCategory: '',
    amount: '',
    vatAmount: '',
    vatTreatment: 'unknown' as VatTreatment,
    recoverablePercent: '',
    status: 'قيد الانتظار',
    frequency: 'سداد لمرة واحدة',
    dueDate: new Date().toISOString().split('T')[0],
    file: null as File | null
  });

  useEffect(() => {
    loadCloudDocuments(false);

    // الاستماع لأي تحديث يصل من السحابة في الخلفية وتحديث الشاشة فوراً
    const unsubQuotes = subscribeToCacheUpdates('getQuotes', (fresh) => {
      if (Array.isArray(fresh)) setQuotes(fresh.map(mapQuoteRecord));
    });
    const unsubInvoices = subscribeToCacheUpdates('getInvoices', (fresh) => {
      if (Array.isArray(fresh)) setInvoices(fresh.map(mapInvoiceRecord));
    });
    const unsubBills = subscribeToCacheUpdates('getIncomingBills', (fresh) => {
      if (Array.isArray(fresh)) setIncomingBills(fresh.map(mapBillRecord));
    });
    const unsubProfile = subscribeToCacheUpdates('getCompanyProfile', (fresh) => {
      if (Array.isArray(fresh) && fresh.length > 0) {
        const merged = { ...EMPTY_COMPANY_PROFILE, ...fresh[0] };
        setCompanyInfo(merged);
        try { localStorage.setItem('noorcast_company_profile', JSON.stringify(merged)); } catch {}
      }
    });

    return () => {
      unsubQuotes();
      unsubInvoices();
      unsubBills();
      unsubProfile();
    };
  }, []);

  const loadCloudDocuments = async (forceRefresh = false) => {
    try {
      setLoadingCloud(true);
      const [cloudQuotes, cloudInvoices, cloudBills, cloudProfile] = await Promise.all([
        getQuotesSheet(forceRefresh).catch(() => null),
        getInvoicesSheet(forceRefresh).catch(() => null),
        getIncomingBillsSheet(forceRefresh).catch(() => null),
        getCompanyProfileSheet(forceRefresh).catch(() => null)
      ]);

      if (Array.isArray(cloudQuotes)) {
        setQuotes(cloudQuotes.map(mapQuoteRecord));
      }

      if (Array.isArray(cloudInvoices)) {
        setInvoices(cloudInvoices.map(mapInvoiceRecord));
      }

      if (Array.isArray(cloudBills)) {
        setIncomingBills(cloudBills.map(mapBillRecord));
      }

      if (cloudProfile && typeof cloudProfile === 'object') {
        const merged = { ...EMPTY_COMPANY_PROFILE, ...cloudProfile };
        setCompanyInfo(merged);
        try { localStorage.setItem('noorcast_company_profile', JSON.stringify(merged)); } catch {}
      }

      if (forceRefresh) {
        alert("تمت مزامنة المستندات وإعدادات الشركة من السحابة بنجاح! 🔄✅");
      }
    } catch (err) {
      console.error("خطأ في جلب بيانات الفواتير سحابياً:", err);
      if (forceRefresh) alert("تعذر الاتصال بالسحابة، تم الإبقاء على النسخة المحفوظة محلياً.");
    } finally {
      setLoadingCloud(false);
    }
  };

  const calculateItemSubtotal = (item: any) => {
    const qty = cleanPrice(item.quantity);
    const price = cleanPrice(item.unitPrice);
    const disc = cleanPrice(item.discountPercent);
    const sub = qty * price;
    return Math.max(0, sub - (sub * (disc / 100)));
  };

  const handleQuoteItemChange = (index: number, field: string, value: any) => {
    const updatedItems = [...newQuote.items];
    updatedItems[index] = { ...updatedItems[index], [field]: value };
    setNewQuote({ ...newQuote, items: updatedItems });
  };
  const handleAddQuoteItem = () => {
    setNewQuote({ ...newQuote, items: [...newQuote.items, { serviceName: '', quantity: 1, description: '', unitPrice: 0, discountPercent: 0 }] });
  };
  const handleRemoveQuoteItem = (index: number) => {
    if (newQuote.items.length === 1) return;
    setNewQuote({ ...newQuote, items: newQuote.items.filter((_, i) => i !== index) });
  };
  const calculateQuoteSubtotal = () => {
    const sumItems = newQuote.items.reduce((sum, item) => sum + calculateItemSubtotal(item), 0);
    const generalDisc = cleanPrice(newQuote.discount);
    return Math.max(0, sumItems - (sumItems * (generalDisc / 100)));
  };

  const handleInvoiceItemChange = (index: number, field: string, value: any) => {
    const updatedItems = [...newInvoice.items];
    updatedItems[index] = { ...updatedItems[index], [field]: value };
    setNewInvoice({ ...newInvoice, items: updatedItems });
  };
  const handleAddInvoiceItem = () => {
    setNewInvoice({ ...newInvoice, items: [...newInvoice.items, { serviceName: '', quantity: 1, description: '', unitPrice: 0, discountPercent: 0, vatTreatment: 'unknown' }] });
  };
  const handleRemoveInvoiceItem = (index: number) => {
    if (newInvoice.items.length === 1) return;
    setNewInvoice({ ...newInvoice, items: newInvoice.items.filter((_, i) => i !== index) });
  };
  const invoiceTotals = calculateInvoiceVat(newInvoice.items as InvoiceLineItem[], newInvoice.amountBasis, newInvoice.discount);
  const invoiceHasUnknownTreatment = newInvoice.items.some((item) => item.vatTreatment === 'unknown');

  const syncFreelancerStatusOnBillPaid = async (supplierName: string) => {
    try {
      const remoteFinance = await getFreelanceFinanceSheet().catch(() => []);
      if (Array.isArray(remoteFinance) && remoteFinance.length > 0) {
        const supLower = String(supplierName || '').toLowerCase().trim();
        for (const record of remoteFinance) {
          const freeName = String(record.freelancerName || '').toLowerCase().trim();
          if (freeName && (supLower.includes(freeName) || freeName.includes(supLower)) && String(record.status || '').includes('معلق')) {
            const updatedRecord = { ...record, status: 'تم السداد / مصروف فعلي ✅' };
            await saveFreelanceFinanceToSheet(updatedRecord);
          }
        }
      }
    } catch (err) {
      console.error("Error syncing freelancer status from bill:", err);
    }
  };

  const handleUpdateInvoiceStatus = async (id: string, newStatus: string) => {
    const target = invoices.find((inv) => inv.id === id);
    if (!target || target.documentStatus !== 'issued') {
      alert('لا يمكن تغيير حالة السداد إلا لفاتورة معتمدة.');
      return;
    }
    setIsSubmitting(true);
    try {
      await updateInvoicePaymentStatusToSheet(id, newStatus);
      setInvoices((current) => current.map((inv) => inv.id === id ? { ...inv, status: newStatus } : inv));
      alert('تم تحديث حالة السداد.');
    } catch (err) {
      console.error(err);
      alert("حدث خطأ أثناء التحديث السحابي.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleUpdateBillStatus = async (id: string, newStatus: string) => {
    const targetBill = incomingBills.find((bill) => bill.id === id);
    if (!targetBill) return;
    setIsSubmitting(true);
    try {
      await updateIncomingBillPaymentStatusToSheet(id, newStatus);
      setIncomingBills((current) => current.map((bill) => bill.id === id ? { ...bill, status: newStatus } : bill));

      if (newStatus === 'مسددة') {
        await saveExpenseToSheet({
          id: `EXP-BILL-${targetBill.id}`,
          description: targetBill.supplier,
          category: targetBill.category,
          amount: Number(targetBill.amount),
          responsible: 'الإدارة',
          type: 'مصروف',
          date: targetBill.date || new Date().toISOString().split('T')[0]
        });

        await syncFreelancerStatusOnBillPaid(targetBill.supplier);
      }
      alert('تم تحديث حالة السداد.');
    } catch (err) {
      console.error(err);
      alert("حدث خطأ أثناء التحديث سحابياً.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleUpdateBillReviewStatus = async (id: string, documentStatus: string) => {
    const target = incomingBills.find((bill) => bill.id === id);
    if (!target) return;
    if (documentStatus === 'verified' && !target.fileUrl) {
      alert('أرفق نسخة من المستند قبل تأكيد مراجعته.');
      return;
    }
    setIsSubmitting(true);
    try {
      await updateIncomingBillReviewStatusToSheet(id, documentStatus);
      setIncomingBills((current) => current.map((bill) => bill.id === id ? { ...bill, documentStatus } : bill));
      alert('تم تحديث حالة مراجعة المستند.');
    } catch (err) {
      console.error(err);
      alert(err instanceof Error ? err.message : 'تعذر تحديث مراجعة المستند.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleUploadInvoiceFile = async (id: string, file: File) => {
    setIsSubmitting(true);
    try {
      const fileUrl = await uploadFileToCloudinary(file);
      await updateInvoiceFileToSheet(id, fileUrl);
      setInvoices((current) => current.map((inv) => inv.id === id ? { ...inv, fileName: file.name, fileUrl } : inv));
      alert('تم ربط الملف بالفاتورة.');
    } catch (err) {
      console.error(err);
      alert("فشل رفع الملف للسحابة.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleUploadBillFile = async (id: string, file: File) => {
    setIsSubmitting(true);
    try {
      const fileUrl = await uploadFileToCloudinary(file);
      await updateIncomingBillFileToSheet(id, fileUrl);
      setIncomingBills((current) => current.map((bill) => bill.id === id ? { ...bill, fileName: file.name, fileUrl } : bill));
      alert('تم ربط الملف بالمستند الوارد.');
    } catch (err) {
      console.error(err);
      alert("فشل رفع الملف للسحابة.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSaveQuote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newQuote.clientName || newQuote.items.length === 0) { alert("أدخل اسم العميل وبند واحد على الأقل."); return; }
    setIsSubmitting(true);

    try {
      const subTotal = calculateQuoteSubtotal();
      const vat = subTotal * 0.15;
      const total = subTotal + vat;
      const quoteId = editingQuoteId || `QT-2026-${Math.floor(100 + Math.random() * 900)}`;

      const quoteData = {
        id: quoteId,
        client: newQuote.clientName,
        clientTaxNumber: newQuote.clientTaxNumber,
        items: JSON.stringify(newQuote.items),
        amount: subTotal,
        vat,
        total,
        discount: newQuote.discount,
        terms: newQuote.terms,
        fileUrl: '',
        date: new Date().toISOString().split('T')[0]
      };

      await saveQuoteToSheet(quoteData);

      const formattedQuote = {
        ...quoteData,
        items: newQuote.items,
        date: formatDate(quoteData.date)
      };

      if (editingQuoteId) {
        setQuotes(quotes.map(q => q.id === editingQuoteId ? formattedQuote : q));
        setEditingQuoteId(null);
      } else {
        setQuotes([formattedQuote, ...quotes]);
      }

      setIsQuoteModalOpen(false);
      setNewQuote({ clientName: '', clientTaxNumber: '', terms: 'صالح لمدة 15 يوماً.', discount: 0, items: [{ serviceName: '', quantity: 1, description: '', unitPrice: 0, discountPercent: 0 }] });
      alert("تم حفظ عرض السعر وترحيله سحابياً بنجاح! ✅☁️");
    } catch (err) {
      console.error(err);
      alert("حدث خطأ أثناء الحفظ السحابي.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEditQuote = (q: any) => {
    setEditingQuoteId(q.id);
    setNewQuote({
      clientName: q.client,
      clientTaxNumber: q.clientTaxNumber || '',
      terms: q.terms,
      discount: q.discount || 0,
      items: Array.isArray(q.items) && q.items.length > 0 ? q.items : [{ serviceName: 'خدمة', quantity: 1, description: '', unitPrice: cleanPrice(q.amount), discountPercent: 0 }]
    });
    setIsQuoteModalOpen(true);
  };

  const handleDeleteQuote = async (id: string) => {
    if (confirm("هل أنت متأكد من حذف عرض السعر نهائياً من السحابة؟")) {
      try {
        setIsSubmitting(true);
        await deleteQuoteFromSheet(id);
        setQuotes(quotes.filter(q => q.id !== id));
        alert("تم الحذف من السحابة بنجاح!");
      } catch (e) { alert("حدث خطأ أثناء الحذف السحابي"); }
      finally { setIsSubmitting(false); }
    }
  };

  const handleSaveInvoiceModal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newInvoice.clientName || newInvoice.items.length === 0) { alert("أدخل اسم العميل وبند واحد على الأقل."); return; }
    if (newInvoice.items.some((item) => !item.serviceName.trim())) { alert('أدخل وصفًا لكل بند.'); return; }

    setIsSubmitting(true);
    try {
      const previous: any = editingInvoiceId ? invoices.find((invoice) => invoice.id === editingInvoiceId) : null;
      const savedResponse = await saveInvoiceToSheet({
        ...(editingInvoiceId ? { id: editingInvoiceId } : {}),
        client: newInvoice.clientName,
        clientTaxNumber: newInvoice.clientTaxNumber,
        amountBasis: newInvoice.amountBasis,
        amount: invoiceTotals.totalIncludingVat,
        status: previous?.status || 'قيد الانتظار',
        dueDate: newInvoice.dueDate,
        isExternal: true,
        fileUrl: previous?.fileUrl || '',
        discount: newInvoice.discount,
        items: newInvoice.items
      });
      if (!savedResponse || typeof savedResponse !== 'object') throw new Error('لم يؤكد الخادم حفظ المسودة.');
      const saved = savedResponse as Record<string, any>;
      if (!saved.id) throw new Error('لم يؤكد الخادم حفظ المسودة.');
      let fileUrl = String(saved.fileUrl || previous?.fileUrl || '');
      if (newInvoice.file) {
        fileUrl = await uploadFileToCloudinary(newInvoice.file);
        await updateInvoiceFileToSheet(String(saved.id), fileUrl);
      }
      const created = {
        ...saved,
        id: String(saved.id),
        number: String(saved.number || ''),
        client: newInvoice.clientName,
        clientTaxNumber: newInvoice.clientTaxNumber,
        items: newInvoice.items,
        amount: Number(saved.subtotalExcludingVat ?? invoiceTotals.subtotalExcludingVat),
        vat: Number(saved.vatAmount ?? invoiceTotals.vatAmount),
        total: Number(saved.totalIncludingVat ?? invoiceTotals.totalIncludingVat),
        documentStatus: 'draft',
        status: String(saved.status || 'قيد الانتظار'),
        amountBasis: newInvoice.amountBasis,
        discount: newInvoice.discount,
        dueDate: formatDate(newInvoice.dueDate),
        date: formatDate(saved.createdAt || new Date()),
        fileUrl,
        fileName: newInvoice.file?.name || previous?.fileName || ''
      };

      setInvoices((current) => editingInvoiceId
        ? current.map((invoice) => invoice.id === editingInvoiceId ? created : invoice)
        : [created, ...current]);
      setEditingInvoiceId(null);

      setIsInvoiceModalOpen(false);
      setNewInvoice({ clientName: '', clientTaxNumber: '', status: 'قيد الانتظار', dueDate: new Date().toISOString().split('T')[0], file: null, discount: 0, amountBasis: 'exclusive', items: [{ serviceName: '', quantity: 1, description: '', unitPrice: 0, discountPercent: 0, vatTreatment: 'unknown' }] });
      alert('تم حفظ المسودة. لا تصبح معتمدة إلا بعد اختيار إجراء الاعتماد.');
    } catch (err) {
      console.error(err);
      alert(err instanceof Error ? err.message : "حدث خطأ أثناء الإصدار والحفظ.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEditInvoice = (inv: any) => {
    if (inv.documentStatus !== 'draft') { alert('الفواتير المعتمدة والسجلات القديمة للعرض فقط.'); return; }
    setEditingInvoiceId(inv.id);
    setNewInvoice({
      clientName: inv.client,
      clientTaxNumber: inv.clientTaxNumber || '',
      status: inv.status || 'قيد الانتظار',
      dueDate: inv.dueDate || new Date().toISOString().split('T')[0],
      file: null,
      discount: inv.discount || 0,
      amountBasis: inv.amountBasis === 'inclusive' ? 'inclusive' : 'exclusive',
      items: Array.isArray(inv.items) && inv.items.length > 0 ? inv.items : [{ serviceName: '', quantity: 1, description: '', unitPrice: 0, discountPercent: 0, vatTreatment: 'unknown' }]
    });
    setIsInvoiceModalOpen(true);
  };

  const handleIssueInvoice = async (id: string) => {
    const target = invoices.find((invoice) => invoice.id === id);
    if (!target || target.documentStatus !== 'draft') return;
    if (!confirm('سيتم اعتماد بيانات هذه الفاتورة وتثبيتها في السجل الداخلي. هذا الإجراء لا يرسلها إلى ZATCA. هل تريد المتابعة؟')) return;
    setIsSubmitting(true);
    try {
      const issuedResponse = await issueInvoiceToSheet(id);
      if (!issuedResponse || typeof issuedResponse !== 'object') throw new Error('لم يؤكد الخادم اعتماد الفاتورة.');
      const issued = issuedResponse as Record<string, any>;
      if (!issued.id || !issued.number) throw new Error('لم يؤكد الخادم اعتماد الفاتورة.');
      setInvoices((current) => current.map((invoice) => invoice.id === id ? {
        ...invoice,
        ...issued,
        id: String(issued.id),
        number: String(issued.number),
        documentStatus: 'issued',
        items: typeof issued.items === 'string' ? JSON.parse(issued.items) : (issued.items || invoice.items),
        amount: Number(issued.subtotalExcludingVat || 0),
        vat: Number(issued.vatAmount || 0),
        total: Number(issued.totalIncludingVat || 0)
      } : invoice));
      alert(`تم اعتماد الفاتورة داخليًا بالرقم ${issued.number}.`);
    } catch (err) {
      console.error(err);
      alert(err instanceof Error ? err.message : 'تعذر اعتماد الفاتورة.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteInvoice = async (id: string) => {
    const target = invoices.find((invoice) => invoice.id === id);
    if (target?.documentStatus !== 'draft') { alert('لا يمكن حذف فاتورة معتمدة أو سجل قديم.'); return; }
    if (confirm("سيتم إلغاء المسودة وإخفاؤها مع الاحتفاظ بسجلها. هل تريد المتابعة؟")) {
      try {
        setIsSubmitting(true);
        await deleteInvoiceFromSheet(id);
        setInvoices(invoices.filter(i => i.id !== id));
        alert("تم إلغاء المسودة.");
      } catch (e) { alert("حدث خطأ أثناء الحذف السحابي"); }
      finally { setIsSubmitting(false); }
    }
  };

  const handleSaveBill = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBill.supplier || newBill.amount === '') { alert("أدخل اسم المورد والمبلغ الإجمالي كما يظهر في المستند."); return; }
    if (newBill.vatAmount !== '' && parseMoney(newBill.vatAmount) > parseMoney(newBill.amount)) { alert('قيمة الضريبة لا يمكن أن تتجاوز الإجمالي المسجل.'); return; }

    setIsSubmitting(true);
    try {
      const finalCategory = newBill.category === 'تصنيف مخصص (أكتبه بنفسك)...' ? (newBill.customCategory || 'أخرى') : newBill.category;
      const billId = `BILL-${crypto.randomUUID()}`;
      const savedResponse = await saveIncomingBillToSheet({
        id: billId,
        supplier: newBill.supplier,
        supplierTaxNumber: newBill.supplierTaxNumber,
        supplierInvoiceNumber: newBill.supplierInvoiceNumber,
        invoiceDate: newBill.invoiceDate,
        category: finalCategory,
        amount: parseMoney(newBill.amount),
        totalIncludingVat: parseMoney(newBill.amount),
        vatAmount: newBill.vatAmount === '' ? '' : parseMoney(newBill.vatAmount),
        vatTreatment: newBill.vatTreatment,
        recoverablePercent: newBill.recoverablePercent === '' ? '' : parseMoney(newBill.recoverablePercent),
        status: newBill.status,
        frequency: newBill.frequency,
        dueDate: newBill.dueDate,
        date: newBill.invoiceDate
      });
      if (!savedResponse || typeof savedResponse !== 'object') throw new Error('لم يؤكد الخادم حفظ الفاتورة الواردة.');
      const saved = savedResponse as Record<string, any>;
      if (!saved.id) throw new Error('لم يؤكد الخادم حفظ الفاتورة الواردة.');
      let fileUrl = '';
      if (newBill.file) {
        fileUrl = await uploadFileToCloudinary(newBill.file);
        await updateIncomingBillFileToSheet(String(saved.id), fileUrl);
      }
      const created = {
        ...saved,
        id: String(saved.id),
        supplier: newBill.supplier,
        supplierTaxNumber: newBill.supplierTaxNumber,
        supplierInvoiceNumber: newBill.supplierInvoiceNumber,
        invoiceDate: formatDate(newBill.invoiceDate),
        category: finalCategory,
        amount: parseMoney(newBill.amount),
        vatAmount: newBill.vatAmount === '' ? null : parseMoney(newBill.vatAmount),
        vatTreatment: newBill.vatTreatment,
        recoverablePercent: newBill.recoverablePercent === '' ? null : parseMoney(newBill.recoverablePercent),
        recoverableVatAmount: saved.recoverableVatAmount === '' ? null : Number(saved.recoverableVatAmount),
        documentStatus: 'received',
        fileName: newBill.file?.name || '',
        fileUrl,
        date: formatDate(newBill.invoiceDate),
        dueDate: formatDate(newBill.dueDate),
        status: newBill.status,
        frequency: newBill.frequency
      };
      setIncomingBills((current) => [created, ...current]);

      if (newBill.status === 'مسددة') {
        await saveExpenseToSheet({
          id: `EXP-BILL-${created.id}`,
          description: created.supplier,
          category: created.category,
          amount: created.amount,
          responsible: 'الإدارة',
          type: 'مصروف',
          date: created.date
        });

        await syncFreelancerStatusOnBillPaid(created.supplier);
      }

      setIsBillModalOpen(false);
      setNewBill({ supplier: '', supplierTaxNumber: '', supplierInvoiceNumber: '', invoiceDate: new Date().toISOString().split('T')[0], category: 'إيجار المقر', customCategory: '', amount: '', vatAmount: '', vatTreatment: 'unknown', recoverablePercent: '', status: 'قيد الانتظار', frequency: 'سداد لمرة واحدة', dueDate: new Date().toISOString().split('T')[0], file: null });
      alert('تم تسجيل الفاتورة الواردة دون استنتاج ضريبي من الإجمالي.');
    } catch (err) {
      console.error(err);
      alert(err instanceof Error ? err.message : "حدث خطأ أثناء الحفظ السحابي.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteBill = async (id: string) => {
    if (confirm("سيتم أرشفة سجل الفاتورة الواردة والاحتفاظ به في السجل. هل تريد المتابعة؟")) {
      try {
        setIsSubmitting(true);
        await deleteIncomingBillFromSheet(id);
        setIncomingBills(incomingBills.filter(b => b.id !== id));
        alert("تمت أرشفة السجل.");
      } catch (e) { alert("حدث خطأ أثناء الحذف السحابي"); }
      finally { setIsSubmitting(false); }
    }
  };

  const handleViewOrPrintPDF = (item: any) => {
    if (item.fileUrl && /^https:\/\//i.test(String(item.fileUrl))) { window.open(item.fileUrl, '_blank', 'noopener,noreferrer'); }
    else { alert(`لا يوجد ملف مرفق للمستند ${item.fileName || item.id}.`); }
  };

  const handlePrintDocument = (item: any, docType: 'quote' | 'invoice') => {
    const isLegacy = item.documentStatus === 'legacy';
    if (docType === 'invoice' && isLegacy) {
      alert('بيانات الضريبة وحالة الإصدار لهذا السجل القديم غير معروفة. افتح المرفق الأصلي إن كان متاحاً.');
      return;
    }
    const invoiceItems = Array.isArray(item.items) ? item.items as InvoiceLineItem[] : [];
    const invoiceHasUnknownTreatment = docType === 'invoice' && invoiceItems.some((line) => !line.vatTreatment || line.vatTreatment === 'unknown');
    const invoiceUsesStandardVatOnly = docType === 'invoice' && invoiceItems.length > 0 && invoiceItems.every((line) => line.vatTreatment === 'standard');
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;
    const subTotal = item.amount == null ? null : Number(item.amount);
    const subTotalLabel = subTotal == null ? 'غير محدد' : subTotal.toLocaleString();
    const printedInvoiceTotals = docType === 'invoice' && !invoiceHasUnknownTreatment
      ? calculateInvoiceVat(invoiceItems, item.amountBasis === 'inclusive' ? 'inclusive' : 'exclusive', item.discount)
      : null;
    const vatAmount = invoiceHasUnknownTreatment ? null : (item.vat == null ? (docType === 'invoice' ? printedInvoiceTotals?.vatAmount ?? null : null) : Number(item.vat));
    const finalTotal = invoiceHasUnknownTreatment ? null : (item.total == null ? (docType === 'invoice' ? printedInvoiceTotals?.totalIncludingVat ?? null : null) : Number(item.total));
    const isDraftInvoice = docType === 'invoice' && item.documentStatus === 'draft';
    const documentNumber = item.number || (isDraftInvoice ? '' : item.id);

    printWindow.document.write(`
      <html lang="ar" dir="rtl">
        <head>
          <title>${escapeHtml(documentNumber)} - ${escapeHtml(companyInfo.name)}</title>
          <style>
            body { font-family: 'Cairo', Tahoma, sans-serif; padding: 40px; color: #1e293b; background: #fff; }
            .header { text-align: center; border-bottom: 2px solid #0f172a; padding-bottom: 20px; margin-bottom: 25px; }
            .logo-img { height: 50px; object-fit: contain; margin-bottom: 10px; }
            .main-comp { font-size: 1.25rem; font-weight: bold; color: #0f172a; }
            .sub-comp { font-size: 0.95rem; color: #64748b; margin-top: 4px; }
            .doc-header-center { text-align: center; margin-bottom: 25px; }
            .doc-header-center h3 { margin: 0 0 8px 0; color: #2563eb; font-size: 1.3rem; }
            .doc-meta { font-size: 0.9rem; color: #334155; line-height: 1.6; }
            .box { background: #f8fafc; border: 1px solid #e2e8f0; padding: 15px; border-radius: 8px; margin-bottom: 20px; font-size: 0.9rem; }
            table { width: 100%; border-collapse: collapse; margin-top: 20px; }
            th, td { border: 1px solid #cbd5e1; padding: 12px; text-align: right; font-size: 0.9rem; }
            th { background: #f1f5f9; }
            .terms-box { margin-top: 20px; background: #fffbeb; border: 1px solid #fde68a; padding: 15px; border-radius: 8px; font-size: 0.85rem; color: #92400e; white-space: pre-line; }
            .bank-box { margin-top: 20px; background: #f0fdf4; border: 1px solid #bbf7d0; padding: 15px; border-radius: 8px; font-size: 0.85rem; color: #166534; }
            .bank-box h4 { margin: 0 0 8px 0; color: #15803d; }
            .total-section { margin-top: 20px; text-align: left; font-size: 1.05rem; font-weight: bold; }
            .footer { margin-top: 30px; text-align: center; font-size: 0.8rem; color: #64748b; border-top: 1px solid #e2e8f0; padding-top: 15px; }
          </style>
        </head>
        <body>
          <div class="header">
            <img src="${noorcastLogoUrl}" alt="Noorcast Logo" class="logo-img" />
            <div class="main-comp">${escapeHtml(companyInfo.mainCompanyName || companyInfo.name || '')}</div>
            <div class="sub-comp">${companyInfo.crNumber ? `السجل: ${escapeHtml(companyInfo.crNumber)}` : ''} ${companyInfo.vatNumber ? `| الرقم الضريبي: ${escapeHtml(companyInfo.vatNumber)}` : ''}</div>
            ${docType === 'invoice' ? '<div class="sub-comp">العنوان الوطني: RCSB3723، مبنى 3723، شارع الخميس، حي الصالحية، الرياض 12662، المملكة العربية السعودية | الرقم الفرعي: 8297</div>' : ''}
          </div>

          <div class="doc-header-center">
            <h3>${docType === 'invoice' ? (isDraftInvoice ? 'مسودة فاتورة ضريبية' : 'فاتورة ضريبية') : 'عرض سعر'}</h3>
            <div class="doc-meta">
              <strong>${isDraftInvoice ? 'حالة المستند:' : 'رقم المستند:'}</strong> ${isDraftInvoice ? 'مسودة غير مرقمة' : escapeHtml(documentNumber)} &nbsp;|&nbsp;
              <strong>تاريخ الإصدار:</strong> ${escapeHtml(formatDate(item.date))}
              ${item.dueDate ? `&nbsp;|&nbsp; <strong>تاريخ الاستحقاق:</strong> ${escapeHtml(formatDate(item.dueDate))}` : ''}
              ${docType !== 'invoice' && companyInfo.city ? `<br/><strong>العنوان:</strong> ${escapeHtml(companyInfo.city)}` : ''}
            </div>
          </div>

          <div class="box">
            <strong>موجّه إلى العميل / الجهة:</strong> ${escapeHtml(item.client)}<br/>
            ${item.clientTaxNumber ? `<strong>الرقم الضريبي للعميل:</strong> ${escapeHtml(item.clientTaxNumber)}<br/>` : ''}
          </div>

          <table>
            <thead>
              <tr>
                <th>م</th>
                <th>الخدمة</th>
                <th>التفاصيل</th>
                <th>الكمية</th>
                <th>السعر</th>
                <th>الخصم (%)</th>
                <th>${docType === 'invoice' ? (invoiceHasUnknownTreatment ? 'الإجمالي قبل الضريبة' : 'الإجمالي شامل ضريبة القيمة المضافة') : 'القيمة المسجلة'}</th>
              </tr>
            </thead>
            <tbody>
              ${Array.isArray(item.items) ? item.items.map((it: any, i: number) => {
                const itemTot = cleanPrice(it.quantity) * cleanPrice(it.unitPrice);
                const discVal = itemTot * (cleanPrice(it.discountPercent) / 100);
                const finalItemTot = Math.max(0, itemTot - discVal);
                const calculatedLineTotal = printedInvoiceTotals?.lines[i]?.totalIncludingVat;
                return `
                  <tr>
                    <td>${i + 1}</td>
                    <td><strong>${escapeHtml(it.serviceName)}</strong></td>
                    <td>${escapeHtml(it.description || '-')}</td>
                    <td>${escapeHtml(it.quantity)}</td>
                    <td>${cleanPrice(it.unitPrice).toLocaleString()} ر.س</td>
                    <td>${cleanPrice(it.discountPercent)}%</td>
                    <td>${Number(it.totalIncludingVat ?? calculatedLineTotal ?? finalItemTot).toLocaleString()} ر.س</td>
                  </tr>
                `;
              }).join('') : `
                <tr>
                  <td>1</td>
                  <td>خدمة</td>
                  <td>-</td>
                  <td>1</td>
                  <td>${subTotalLabel} ر.س</td>
                  <td>0%</td>
                  <td>${subTotalLabel} ر.س</td>
                </tr>
              `}
            </tbody>
          </table>

          <div class="total-section">
            ${item.discount ? `<p>نسبة الخصم الإضافي: ${item.discount}%</p>` : ''}
            ${subTotal != null ? `<p>المبلغ قبل الضريبة: ${subTotal.toLocaleString()} ر.س</p>` : ''}
            ${vatAmount != null ? `<p>${docType === 'invoice' ? (invoiceUsesStandardVatOnly ? `ضريبة القيمة المضافة (${SAUDI_STANDARD_VAT_RATE}%)` : 'ضريبة القيمة المضافة') : 'ضريبة القيمة المضافة (النسبة النظامية المطبقة حسب بنود المستند)'}: ${vatAmount.toLocaleString()} ر.س</p>` : docType === 'invoice' ? '<p>ضريبة القيمة المضافة: —</p>' : '<p>بيانات الضريبة غير متاحة لهذا السجل القديم.</p>'}
            ${finalTotal != null ? `<p style="color: #2563eb; font-size: 1.2rem;">${docType === 'invoice' ? 'الإجمالي شامل ضريبة القيمة المضافة' : 'الإجمالي المسجل'}: ${finalTotal.toLocaleString()} ر.س</p>` : ''}
          </div>

          ${companyInfo.bankIban ? `
            <div class="bank-box">
              <h4>🏦 بيانات التحويل والحساب البنكي المعتمد:</h4>
              <strong>اسم البنك:</strong> ${escapeHtml(companyInfo.bankName || '-')}<br/>
              <strong>اسم الحساب:</strong> ${escapeHtml(companyInfo.bankAccountName || '-')}<br/>
              <strong>رقم الآيبان (IBAN):</strong> <span style="direction: ltr; display: inline-block; font-weight: bold;">${escapeHtml(companyInfo.bankIban)}</span>
            </div>
          ` : ''}

          ${item.terms ? `
            <div class="terms-box">
              <strong>الشروط والأحكام:</strong><br/>
              ${escapeHtml(item.terms)}
            </div>
          ` : ''}

          ${docType === 'quote' ? '<div class="footer"><p>عرض سعر صادر من النظام الإداري، ولا يعد فاتورة ضريبية.</p></div>' : ''}
          <script>window.print();</script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  const exportToCSV = (data: any[], filename: string) => {
    if (data.length === 0) { alert("لا توجد بيانات."); return; }
    const headers = Object.keys(data[0]).join(',');
    const rows = data.map(obj => Object.values(obj).map(val => `"${typeof val === 'object' && val !== null ? JSON.stringify(val).replace(/"/g, '""') : String(val ?? '').replace(/"/g, '""')}"`).join(','));
    const csvContent = "\uFEFF" + [headers, ...rows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `${filename}_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const filteredQuotes = quotes.filter(q => (q.client || '').toLowerCase().includes(searchTerm.toLowerCase()));
  const filteredInvoices = invoices.filter(i => (i.client || '').toLowerCase().includes(searchTerm.toLowerCase()) || (i.number || '').toLowerCase().includes(searchTerm.toLowerCase()));
  const filteredBills = incomingBills.filter(b => (b.supplier || '').toLowerCase().includes(searchTerm.toLowerCase()));

  return (
    <div style={{ padding: '32px', color: 'white', minHeight: '100vh', background: '#0f172a', fontFamily: 'Cairo, sans-serif', boxSizing: 'border-box' }}>

      <div style={{ textAlign: 'center', marginBottom: '30px', borderBottom: '1px solid #334155', paddingBottom: '18px' }}>
        <img src={noorcastLogoUrl} alt="Noorcast Logo" style={{ height: '45px', objectFit: 'contain', marginBottom: '8px' }} />
        <div style={{ fontSize: '1.35rem', fontWeight: 'bold', color: '#38bdf8', letterSpacing: '0.5px' }}>
          {companyInfo.mainCompanyName || companyInfo.name || 'بيانات الشركة غير مكتملة'}
        </div>
        <div style={{ fontSize: '0.95rem', color: '#94a3b8', marginTop: '4px' }}>
          {companyInfo.crNumber && `السجل التجاري: ${companyInfo.crNumber}`} {companyInfo.vatNumber && `| الرقم الضريبي: ${companyInfo.vatNumber}`}
        </div>
      </div>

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

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '25px', flexWrap: 'wrap', gap: '15px' }}>
        <div>
          <h1 style={{ margin: 0, fontSize: '1.85rem', fontWeight: 'bold' }}>إدارة الفواتير وعروض الأسعار</h1>
          <p style={{ color: '#94a3b8', fontSize: '0.95rem', margin: '6px 0 0 0' }}>
            إدارة عروض الأسعار، الفواتير الضريبية (صادر)، وفواتير الالتزامات والمصروفات (وارد)
          </p>
        </div>

        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          <button onClick={() => loadCloudDocuments(true)} style={secondaryBtn} disabled={loadingCloud}>
            <FiRefreshCw /> {loadingCloud ? 'جاري المزامنة...' : 'مزامنة المستندات سحابياً 🔄'}
          </button>
          {canManageCompanyProfile && <button onClick={() => setIsEditingProfile(!isEditingProfile)} style={secondaryBtn}>
            <FiSettings /> {isEditingProfile ? 'إغلاق إعدادات الشركة' : 'إعدادات الشركة والبنوك ⚙️'}
          </button>}
        </div>
      </div>

      {isEditingProfile && canManageCompanyProfile && (
        <div style={{ background: '#1e293b', padding: '24px', borderRadius: '14px', border: '1px solid #3b82f6', marginBottom: '25px', boxSizing: 'border-box' }}>
          <h3 style={{ marginTop: 0, color: '#38bdf8', fontSize: '1.1rem' }}>⚙️ إعدادات بيانات المنشأة والحسابات البنكية</h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '15px', boxSizing: 'border-box' }}>
            <div>
              <label style={darkLabelStyle}>اسم الشركة الرئيسي (في ترويسة الفواتير):</label>
              <input style={inputStyleWithPlaceholder} placeholder="مثل: شركة النوركاست العالمية المحدودة" value={companyInfo.mainCompanyName || ''} onChange={e => setCompanyInfo({...companyInfo, mainCompanyName: e.target.value})} />
            </div>
            <div>
              <label style={darkLabelStyle}>اسم المنشأة التجاري:</label>
              <input style={inputStyleWithPlaceholder} placeholder="مثل: شركة نوركاست للإعلام والإنتاج" value={companyInfo.name} onChange={e => setCompanyInfo({...companyInfo, name: e.target.value})} />
            </div>
            <div>
              <label style={darkLabelStyle}>رقم السجل التجاري (C.R):</label>
              <input style={inputStyleWithPlaceholder} placeholder="أدخل الرقم المسجل للشركة" value={companyInfo.crNumber} onChange={e => setCompanyInfo({...companyInfo, crNumber: e.target.value})} />
            </div>
            <div>
              <label style={darkLabelStyle}>الرقم الضريبي (VAT Number):</label>
              <input style={inputStyleWithPlaceholder} placeholder="أدخل الرقم المسجل لدى هيئة الزكاة والضريبة" value={companyInfo.vatNumber} onChange={e => setCompanyInfo({...companyInfo, vatNumber: e.target.value})} />
            </div>
            <div>
              <label style={darkLabelStyle}>المدينة:</label>
              <input style={inputStyleWithPlaceholder} placeholder="مثل: الرياض" value={companyInfo.city} onChange={e => setCompanyInfo({...companyInfo, city: e.target.value})} />
            </div>
            <div>
              <label style={darkLabelStyle}>اسم البنك:</label>
              <input style={inputStyleWithPlaceholder} placeholder="مثل: مصرف الراجحي" value={companyInfo.bankName || ''} onChange={e => setCompanyInfo({...companyInfo, bankName: e.target.value})} />
            </div>
            <div>
              <label style={darkLabelStyle}>اسم الحساب البنكي:</label>
              <input style={inputStyleWithPlaceholder} placeholder="مثل: شركة نوركاست" value={companyInfo.bankAccountName || ''} onChange={e => setCompanyInfo({...companyInfo, bankAccountName: e.target.value})} />
            </div>
            <div style={{ gridColumn: '1 / -1' }}>
              <label style={darkLabelStyle}>رقم الآيبان (IBAN):</label>
              <input style={inputStyleWithPlaceholder} placeholder="أدخل رقم الآيبان من مصدره البنكي" value={companyInfo.bankIban || ''} onChange={e => setCompanyInfo({...companyInfo, bankIban: e.target.value})} />
            </div>
          </div>
          <div style={{ marginTop: '15px', textAlign: 'left' }}>
            <button onClick={async () => {
              setIsSubmitting(true);
              try {
                await saveCompanyProfileToSheet(companyInfo);
                try { localStorage.setItem('noorcast_company_profile', JSON.stringify(companyInfo)); } catch {}
                setIsEditingProfile(false);
                alert("تم حفظ وتحديث بيانات الشركة سحابياً لجميع الأجهزة! ✅☁️");
              } catch (e) {
                alert("حدث خطأ في الحفظ السحابي");
              } finally {
                setIsSubmitting(false);
              }
            }} style={primaryBtn} disabled={isSubmitting}>{isSubmitting ? 'جاري الحفظ...' : 'حفظ الإعدادات سحابياً 💾'}</button>
          </div>
        </div>
      )}

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '15px' }}>
        <div style={{ position: 'relative', flex: 1, minWidth: '280px' }}>
          <FiSearch style={{ position: 'absolute', right: '12px', top: '12px', color: '#94a3b8' }} />
          <input type="text" placeholder="بحث عام بالاسم أو الوصف..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} style={searchInputStyle} />
        </div>

        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          {activeTab === 'quotes' && can('sales', 'quotes', 'create') && (<button onClick={() => { setEditingQuoteId(null); setNewQuote({ clientName: '', clientTaxNumber: '', terms: 'صالح لمدة 15 يوماً.', discount: 0, items: [{ serviceName: '', quantity: 1, description: '', unitPrice: 0, discountPercent: 0 }] }); setIsQuoteModalOpen(true); }} style={primaryBtn}><FiPlus /> إنشاء عرض سعر تفصيلي ➕</button>)}
          {activeTab === 'invoices' && can('finance', 'invoices', 'create') && (<button onClick={() => { setEditingInvoiceId(null); setNewInvoice({ clientName: '', clientTaxNumber: '', status: 'قيد الانتظار', dueDate: new Date().toISOString().split('T')[0], file: null, discount: 0, amountBasis: 'exclusive', items: [{ serviceName: '', quantity: 1, description: '', unitPrice: 0, discountPercent: 0, vatTreatment: 'unknown' }] }); setIsInvoiceModalOpen(true); }} style={primaryBtn}><FiPlus /> إنشاء مسودة فاتورة 💰</button>)}
          {activeTab === 'incoming_bills' && can('finance', 'incomingBills', 'create') && (<button onClick={() => setIsBillModalOpen(true)} style={primaryBtn}><FiPlus /> إضافة فاتورة التزام (وارد) 🧾</button>)}
          <button onClick={() => exportToCSV(activeTab === 'quotes' ? quotes : activeTab === 'invoices' ? invoices : incomingBills, 'Report')} style={secondaryBtn}>
            <FiDownload /> تحميل (CSV) 📊
          </button>
        </div>
      </div>

      <div style={{ display: 'flex', gap: '10px', marginBottom: '25px', borderBottom: '1px solid #334155', paddingBottom: '12px', flexWrap: 'wrap' }}>
        <button onClick={() => setActiveTab('quotes')} style={activeTab === 'quotes' ? activeTabBtn : tabBtn}><FiFileText /> عروض الأسعار</button>
        <button onClick={() => setActiveTab('invoices')} style={activeTab === 'invoices' ? activeTabBtn : tabBtn}><FiDollarSign /> الفواتير الضريبية (صادر)</button>
        <button onClick={() => setActiveTab('incoming_bills')} style={activeTab === 'incoming_bills' ? activeTabBtn : tabBtn}><FiCreditCard /> فواتير الالتزامات (وارد)</button>
      </div>

      {isQuoteModalOpen && (
        <div style={modalOverlay}>
          <div style={{ ...modalContent, maxWidth: '850px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <img src={noorcastLogoUrl} alt="Logo" style={{ height: '30px', objectFit: 'contain' }} />
                <h3 style={{ margin: 0, color: '#1e293b', fontWeight: 'bold' }}>{editingQuoteId ? '✏ تعديل عرض السعر' : '📄 عرض سعر تفصيلي جديد'}</h3>
              </div>
              <button onClick={() => setIsQuoteModalOpen(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b' }}><FiX size={20} /></button>
            </div>

            <form onSubmit={handleSaveQuote}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '12px' }}>
                <div>
                  <label style={labelStyle}>اسم العميل *</label>
                  <input style={inputStyle} value={newQuote.clientName} onChange={e => setNewQuote({...newQuote, clientName: e.target.value})} required />
                </div>
                <div>
                  <label style={labelStyle}>الرقم الضريبي للعميل</label>
                  <input style={inputStyle} value={newQuote.clientTaxNumber} onChange={e => setNewQuote({...newQuote, clientTaxNumber: e.target.value})} />
                </div>
              </div>

              <div style={{ margin: '15px 0 10px 0', borderTop: '1px solid #e2e8f0', paddingTop: '15px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                  <label style={{ ...labelStyle, fontSize: '0.95rem', color: '#2563eb' }}>بنود عرض السعر (الخدمة - التفاصيل - الكمية - السعر - الخصم %):</label>
                  {can('sales', 'quotes', 'create') && (<button type="button" onClick={handleAddQuoteItem} style={{ background: '#2563eb', color: 'white', border: 'none', borderRadius: '6px', padding: '6px 12px', fontSize: '0.85rem', cursor: 'pointer', fontWeight: 'bold' }}>
                    + إضافة بند جديد
                  </button>)}
                </div>

                {newQuote.items.map((item, index) => (
                  <div key={index} style={{ background: '#f8fafc', padding: '12px', borderRadius: '8px', border: '1px solid #cbd5e1', marginBottom: '10px', display: 'grid', gridTemplateColumns: '2fr 2.5fr 0.8fr 1.2fr 1fr auto', gap: '8px', alignItems: 'center' }}>
                    <div>
                      <label style={{ fontSize: '0.75rem', color: '#64748b' }}>الخدمة</label>
                      <input style={{ ...inputStyle, margin: 0, padding: '8px' }} placeholder="اسم الخدمة" value={item.serviceName} onChange={e => handleQuoteItemChange(index, 'serviceName', e.target.value)} required />
                    </div>
                    <div>
                      <label style={{ fontSize: '0.75rem', color: '#64748b' }}>التفاصيل</label>
                      <input style={{ ...inputStyle, margin: 0, padding: '8px' }} placeholder="وصف الخدمة" value={item.description} onChange={e => handleQuoteItemChange(index, 'description', e.target.value)} />
                    </div>
                    <div>
                      <label style={{ fontSize: '0.75rem', color: '#64748b' }}>الكمية</label>
                      <input type="number" min="1" style={{ ...inputStyle, margin: 0, padding: '8px' }} value={item.quantity} onChange={e => handleQuoteItemChange(index, 'quantity', e.target.value)} required />
                    </div>
                    <div>
                      <label style={{ fontSize: '0.75rem', color: '#64748b' }}>السعر (ر.س)</label>
                      <input type="number" step="0.01" style={{ ...inputStyle, margin: 0, padding: '8px' }} value={item.unitPrice} onChange={e => handleQuoteItemChange(index, 'unitPrice', e.target.value)} required />
                    </div>
                    <div>
                      <label style={{ fontSize: '0.75rem', color: '#64748b' }}>الخصم (%)</label>
                      <input type="number" min="0" max="100" style={{ ...inputStyle, margin: 0, padding: '8px' }} value={item.discountPercent} onChange={e => handleQuoteItemChange(index, 'discountPercent', e.target.value)} />
                    </div>
                    <div>
                      {newQuote.items.length > 1 && (
                        <button type="button" onClick={() => handleRemoveQuoteItem(index)} style={{ background: '#ef4444', color: 'white', border: 'none', borderRadius: '6px', padding: '8px', cursor: 'pointer', marginTop: '16px' }} title="حذف البند">
                          <FiTrash2 size={16} />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              <div style={{ background: '#f1f5f9', padding: '12px 15px', borderRadius: '8px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <label style={{ fontSize: '0.85rem', fontWeight: 'bold', color: '#1e293b' }}>نسبة الخصم الإضافي على عرض السعر (%):</label>
                  <input type="number" min="0" max="100" style={{ width: '70px', padding: '6px', borderRadius: '6px', border: '1px solid #cbd5e1' }} value={newQuote.discount} onChange={e => setNewQuote({...newQuote, discount: cleanPrice(e.target.value)})} />
                </div>
                <div>
                  <span style={{ fontWeight: 'bold', color: '#1e293b', marginLeft: '10px' }}>الإجمالي الكلي:</span>
                  <span style={{ fontSize: '1.2rem', fontWeight: 'bold', color: '#16a34a' }}>{calculateQuoteSubtotal().toLocaleString()} ر.س</span>
                </div>
              </div>

              <label style={labelStyle}>الشروط والأحكام:</label>
              <textarea rows={3} style={inputStyle} value={newQuote.terms} onChange={e => setNewQuote({...newQuote, terms: e.target.value})} />

              <div style={{ display: 'flex', gap: '10px', marginTop: '15px', justifyContent: 'flex-end' }}>
                <button type="submit" style={primaryBtn} disabled={isSubmitting}>{isSubmitting ? 'جاري الحفظ...' : 'حفظ وترحيل سحابياً ✅'}</button>
                <button type="button" onClick={() => setIsQuoteModalOpen(false)} style={cancelBtn} disabled={isSubmitting}>إلغاء ❌</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {isInvoiceModalOpen && (
        <div style={modalOverlay}>
          <div style={{ ...modalContent, maxWidth: '850px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <img src={noorcastLogoUrl} alt="Logo" style={{ height: '30px', objectFit: 'contain' }} />
                <h3 style={{ margin: 0, color: '#1e293b', fontWeight: 'bold' }}>{editingInvoiceId ? '✏️ تعديل الفاتورة الصادرة' : '💰 فاتورة ضريبية رسمية تفصيلية'}</h3>
              </div>
              <button onClick={() => setIsInvoiceModalOpen(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b' }}><FiX size={20} /></button>
            </div>

            <form onSubmit={handleSaveInvoiceModal}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '12px' }}>
                <div>
                  <label style={labelStyle}>اسم العميل *</label>
                  <input style={inputStyle} value={newInvoice.clientName} onChange={e => setNewInvoice({...newInvoice, clientName: e.target.value})} required />
                </div>
                <div>
                  <label style={labelStyle}>الرقم الضريبي للعميل</label>
                  <input style={inputStyle} value={newInvoice.clientTaxNumber} onChange={e => setNewInvoice({...newInvoice, clientTaxNumber: e.target.value})} />
                </div>
              </div>

              <div style={{ margin: '15px 0 10px 0', borderTop: '1px solid #e2e8f0', paddingTop: '15px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                  <label style={{ ...labelStyle, fontSize: '0.95rem', color: '#2563eb' }}>بنود الفاتورة (الخدمة - التفاصيل - الكمية - السعر - الخصم %):</label>
                  {can('finance', 'invoices', 'create') && (<button type="button" onClick={handleAddInvoiceItem} style={{ background: '#2563eb', color: 'white', border: 'none', borderRadius: '6px', padding: '6px 12px', fontSize: '0.85rem', cursor: 'pointer', fontWeight: 'bold' }}>
                    + إضافة بند جديد
                  </button>)}
                </div>

                {newInvoice.items.map((item, index) => (
                  <div key={index} style={{ background: '#f8fafc', padding: '12px', borderRadius: '8px', border: '1px solid #cbd5e1', marginBottom: '10px', display: 'grid', gridTemplateColumns: '2fr 2fr 0.7fr 1fr 0.8fr 1.5fr auto', gap: '8px', alignItems: 'center' }}>
                    <div>
                      <label style={{ fontSize: '0.75rem', color: '#64748b' }}>الخدمة</label>
                      <input style={{ ...inputStyle, margin: 0, padding: '8px' }} placeholder="اسم الخدمة" value={item.serviceName} onChange={e => handleInvoiceItemChange(index, 'serviceName', e.target.value)} required />
                    </div>
                    <div>
                      <label style={{ fontSize: '0.75rem', color: '#64748b' }}>التفاصيل</label>
                      <input style={{ ...inputStyle, margin: 0, padding: '8px' }} placeholder="وصف الخدمة" value={item.description} onChange={e => handleInvoiceItemChange(index, 'description', e.target.value)} />
                    </div>
                    <div>
                      <label style={{ fontSize: '0.75rem', color: '#64748b' }}>الكمية</label>
                      <input type="number" min="1" style={{ ...inputStyle, margin: 0, padding: '8px' }} value={item.quantity} onChange={e => handleInvoiceItemChange(index, 'quantity', e.target.value)} required />
                    </div>
                    <div>
                      <label style={{ fontSize: '0.75rem', color: '#64748b' }}>السعر (ر.س)</label>
                      <input type="number" step="0.01" style={{ ...inputStyle, margin: 0, padding: '8px' }} value={item.unitPrice} onChange={e => handleInvoiceItemChange(index, 'unitPrice', e.target.value)} required />
                    </div>
                    <div>
                      <label style={{ fontSize: '0.75rem', color: '#64748b' }}>الخصم (%)</label>
                      <input type="number" min="0" max="100" style={{ ...inputStyle, margin: 0, padding: '8px' }} value={item.discountPercent} onChange={e => handleInvoiceItemChange(index, 'discountPercent', e.target.value)} />
                    </div>
                    <div>
                      <label style={{ fontSize: '0.75rem', color: '#64748b' }}>المعاملة الضريبية</label>
                      <select style={{ ...inputStyle, margin: 0, padding: '8px' }} value={item.vatTreatment || 'unknown'} onChange={e => handleInvoiceItemChange(index, 'vatTreatment', e.target.value as VatTreatment)} required>
                        <option value="unknown">حدد المعاملة</option>
                        <option value="standard">النسبة الأساسية ({SAUDI_STANDARD_VAT_RATE}%)</option>
                        <option value="zero_rated">نسبة صفرية</option>
                        <option value="exempt">معفى</option>
                        <option value="out_of_scope">خارج النطاق</option>
                      </select>
                    </div>
                    <div>
                      {newInvoice.items.length > 1 && (
                        <button type="button" onClick={() => handleRemoveInvoiceItem(index)} style={{ background: '#ef4444', color: 'white', border: 'none', borderRadius: '6px', padding: '8px', cursor: 'pointer', marginTop: '16px' }} title="حذف البند">
                          <FiTrash2 size={16} />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              <div style={{ background: '#f1f5f9', padding: '12px 15px', borderRadius: '8px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px', flexWrap: 'wrap', gap: '12px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <label style={{ fontSize: '0.85rem', fontWeight: 'bold', color: '#1e293b' }}>نسبة الخصم الإضافي على الفاتورة (%):</label>
                  <input type="number" min="0" max="100" style={{ width: '70px', padding: '6px', borderRadius: '6px', border: '1px solid #cbd5e1' }} value={newInvoice.discount} onChange={e => setNewInvoice({...newInvoice, discount: cleanPrice(e.target.value)})} />
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <label style={{ fontSize: '0.85rem', fontWeight: 'bold', color: '#1e293b' }}>أساس السعر:</label>
                  <select style={{ ...inputStyle, width: '180px', margin: 0 }} value={newInvoice.amountBasis} onChange={e => setNewInvoice({ ...newInvoice, amountBasis: e.target.value as 'exclusive' | 'inclusive' })}>
                    <option value="exclusive">غير شامل الضريبة</option>
                    <option value="inclusive">شامل الضريبة</option>
                  </select>
                </div>
                <div style={{ color: '#1e293b', fontWeight: 'bold' }}>
                  <div>الإجمالي قبل الضريبة: {invoiceTotals.subtotalExcludingVat.toLocaleString()} ر.س</div>
                  {invoiceHasUnknownTreatment
                    ? <div style={{ color: '#b45309', fontSize: '0.85rem' }}>حدد المعاملة الضريبية لكل بند لحساب الضريبة والإجمالي.</div>
                    : <><div>ضريبة القيمة المضافة: {invoiceTotals.vatAmount.toLocaleString()} ر.س</div><div style={{ color: '#16a34a', fontSize: '1.15rem' }}>الإجمالي: {invoiceTotals.totalIncludingVat.toLocaleString()} ر.س</div></>}
                </div>
              </div>

              <div style={{ marginBottom: '12px' }}>
                <label style={labelStyle}>تاريخ الاستحقاق:</label>
                <input type="date" style={inputStyle} value={newInvoice.dueDate} onChange={e => setNewInvoice({...newInvoice, dueDate: e.target.value})} required />
              </div>

              <p style={{ color: '#92400e', background: '#fffbeb', padding: '10px', borderRadius: '8px', fontSize: '0.85rem' }}>يتم حفظ المستند كمسودة داخلية. اعتماد المسودة هنا لا يرسلها إلى ZATCA ولا يثبت الامتثال لمتطلباتها.</p>
              <label style={labelStyle}>إرفاق ملف المسودة (PDF):</label>
              <input type="file" accept=".pdf" style={{ marginBottom: '15px' }} onChange={(e: any) => setNewInvoice({...newInvoice, file: e.target.files[0]})} />

              <div style={{ display: 'flex', gap: '10px', marginTop: '15px', justifyContent: 'flex-end' }}>
                <button type="submit" style={primaryBtn} disabled={isSubmitting}>{isSubmitting ? 'جاري حفظ المسودة...' : (editingInvoiceId ? 'حفظ تعديلات المسودة' : 'حفظ كمسودة')}</button>
                <button type="button" onClick={() => setIsInvoiceModalOpen(false)} style={cancelBtn} disabled={isSubmitting}>إلغاء ❌</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {isBillModalOpen && (
        <div style={modalOverlay}>
          <form onSubmit={handleSaveBill} style={modalContent}>
            <h3 style={{ marginTop: 0, color: '#1e293b', fontWeight: 'bold' }}>🧾 إضافة فاتورة التزام (وارد / مصروف)</h3>
            <label style={labelStyle}>اسم المورد:</label>
            <input placeholder="مثل: شركة الكهرباء أو اسم المستقل" style={inputStyle} value={newBill.supplier} onChange={e => setNewBill({...newBill, supplier: e.target.value})} required />

            <label style={labelStyle}>الرقم الضريبي للمورد (إن وجد):</label>
            <input style={inputStyle} value={newBill.supplierTaxNumber} onChange={e => setNewBill({ ...newBill, supplierTaxNumber: e.target.value })} />

            <label style={labelStyle}>رقم فاتورة المورد:</label>
            <input style={inputStyle} value={newBill.supplierInvoiceNumber} onChange={e => setNewBill({ ...newBill, supplierInvoiceNumber: e.target.value })} />

            <label style={labelStyle}>تاريخ فاتورة المورد:</label>
            <input type="date" style={inputStyle} value={newBill.invoiceDate} onChange={e => setNewBill({ ...newBill, invoiceDate: e.target.value })} required />

            <label style={labelStyle}>التصنيف المالي:</label>
            <select style={inputStyle} value={newBill.category} onChange={e => setNewBill({...newBill, category: e.target.value})}>
              <option value="إيجار المقر">إيجار المقر</option>
              <option value="مصروفات تشغيلية (كهرباء وماء)">مصروفات تشغيلية (كهرباء وماء)</option>
              <option value="اشتراكات برمجية وتقنية">اشتراكات برمجية وتقنية</option>
              <option value="مستحقات مستقلين ومزودين">مستحقات مستقلين ومزودين</option>
              <option value="مصروفات أخرى">مصروفات أخرى</option>
              <option value="تصنيف مخصص (أكتبه بنفسك)...">تصنيف مخصص (أكتبه بنفسك)...</option>
            </select>

            {newBill.category === 'تصنيف مخصص (أكتبه بنفسك)...' && (
              <>
                <label style={labelStyle}>اكتب التصنيف الجديد:</label>
                <input placeholder="مثل: ضيافة ومكتبية" style={inputStyle} value={newBill.customCategory} onChange={e => setNewBill({...newBill, customCategory: e.target.value})} required />
              </>
            )}

            <label style={labelStyle}>الإجمالي كما يظهر في فاتورة المورد (ر.س):</label>
            <input type="number" min="0" step="0.01" style={inputStyle} value={newBill.amount} onChange={e => setNewBill({...newBill, amount: e.target.value})} required />

            <label style={labelStyle}>ضريبة القيمة المضافة كما تظهر في المستند (اتركها فارغة إن لم تكن معروفة):</label>
            <input type="number" min="0" step="0.01" style={inputStyle} value={newBill.vatAmount} onChange={e => setNewBill({ ...newBill, vatAmount: e.target.value })} />

            <label style={labelStyle}>المعاملة الضريبية الواردة:</label>
            <select style={inputStyle} value={newBill.vatTreatment} onChange={e => setNewBill({ ...newBill, vatTreatment: e.target.value as VatTreatment })}>
              <option value="unknown">غير معروفة / تحتاج مراجعة</option>
              <option value="standard">النسبة الأساسية</option>
              <option value="zero_rated">نسبة صفرية</option>
              <option value="exempt">معفى</option>
              <option value="out_of_scope">خارج النطاق</option>
            </select>

            <label style={labelStyle}>نسبة الضريبة القابلة للاسترداد حسب المراجعة (اختياري):</label>
            <input type="number" min="0" max="100" step="0.01" style={inputStyle} value={newBill.recoverablePercent} onChange={e => setNewBill({ ...newBill, recoverablePercent: e.target.value })} />

            <label style={labelStyle}>تاريخ الاستحقاق:</label>
            <input type="date" style={inputStyle} value={newBill.dueDate} onChange={e => setNewBill({...newBill, dueDate: e.target.value})} required />

            <label style={labelStyle}>دورية السداد:</label>
            <select style={inputStyle} value={newBill.frequency} onChange={e => setNewBill({...newBill, frequency: e.target.value})}>
              <option value="شهري">شهري 🔄</option>
              <option value="ربع سنوي">ربع سنوي 📊</option>
              <option value="نصف سنوي">نصف سنوي 📆</option>
              <option value="سنوي">سنوي 📅</option>
              <option value="سداد لمرة واحدة">سداد لمرة واحدة ⚡</option>
            </select>

            <label style={labelStyle}>حالة السداد:</label>
            <select style={inputStyle} value={newBill.status} onChange={e => setNewBill({...newBill, status: e.target.value})}>
              <option value="مسددة">مسددة</option>
              <option value="قيد الانتظار">قيد الانتظار (معلقة)</option>
            </select>

            <label style={labelStyle}>إرفاق ملف الفاتورة / إيصال السداد (PDF):</label>
            <input type="file" accept=".pdf" style={{ marginBottom: '15px' }} onChange={(e: any) => setNewBill({...newBill, file: e.target.files[0]})} />

            <div style={{ display: 'flex', gap: '10px', marginTop: '15px', justifyContent: 'flex-end' }}>
              <button type="submit" style={primaryBtn} disabled={isSubmitting}>{isSubmitting ? 'جاري الحفظ...' : 'تسجيل الفاتورة الواردة'}</button>
              <button type="button" onClick={() => setIsBillModalOpen(false)} style={cancelBtn} disabled={isSubmitting}>إلغاء ❌</button>
            </div>
          </form>
        </div>
      )}

      <div style={{ background: '#1e293b', borderRadius: '16px', border: '1px solid #334155', padding: '25px', boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.2)' }}>

        {activeTab === 'quotes' && (
          <div>
            <div className="desktop-table-view" style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', color: 'white', fontSize: '0.9rem', minWidth: '700px' }}>
                <thead>
                  <tr style={{ background: '#0f172a', borderBottom: '1px solid #334155', color: '#94a3b8' }}>
                    {['رقم العرض', 'العميل', 'المبلغ الإجمالي', 'تاريخ الإصدار', 'الإجراءات'].map(h => <th key={h} style={thStyle}>{h}</th>)}
                  </tr>
                </thead>
                <tbody>
                  {filteredQuotes.map((q: any, idx: number) => (
                    <tr key={q.id || idx} style={{ borderBottom: '1px solid #334155', background: idx % 2 === 0 ? '#1e293b' : '#1a2638' }}>
                      <td style={{ ...tdStyle, color: '#38bdf8', fontWeight: 'bold', whiteSpace: 'nowrap' }}>{q.id}</td>
                      <td style={{ ...tdStyle, fontWeight: 'bold' }}>{q.client}</td>
                      <td style={{ ...tdStyle, color: '#4ade80', fontWeight: 'bold', whiteSpace: 'nowrap' }}>{Number(q.total).toLocaleString()} ر.س</td>
                      <td style={{ ...tdStyle, color: '#cbd5e1', whiteSpace: 'nowrap' }}>{formatDate(q.date)}</td>
                      <td style={{ ...tdStyle, whiteSpace: 'nowrap' }}>
                        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                          {can('sales', 'quotes', 'export') && (<button onClick={() => handlePrintDocument(q, 'quote')} style={actionBtn} title="طباعة">طباعة</button>)}
                          {can('sales', 'quotes', 'edit') && (<button onClick={() => handleEditQuote(q)} style={iconEditBtn} title="تعديل"><FiEdit2 /></button>)}
                          {can('sales', 'quotes', 'delete') && (<button onClick={() => handleDeleteQuote(q.id)} style={iconDeleteBtn} title="حذف"><FiTrash2 /></button>)}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="mobile-cards-view" style={{ display: 'none', flexDirection: 'column', gap: '14px' }}>
              {filteredQuotes.map((q: any, idx: number) => (
                <div key={q.id || idx} style={{ background: '#0f172a', border: '1px solid #334155', borderRadius: '14px', padding: '16px', display: 'flex', flexDirection: 'column', gap: '8px', color: 'white' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ color: '#38bdf8', fontWeight: 'bold' }}>{q.id}</span>
                    <span style={{ color: '#4ade80', fontWeight: 'bold' }}>{Number(q.total).toLocaleString()} ر.س</span>
                  </div>
                  <div style={{ fontWeight: 'bold', fontSize: '1.05rem', color: '#f8fafc' }}>{q.client}</div>
                  <div style={{ display: 'flex', gap: '8px', marginTop: '6px', borderTop: '1px solid #334155', paddingTop: '10px' }}>
                    {can('sales', 'quotes', 'export') && (<button onClick={() => handlePrintDocument(q, 'quote')} style={{ ...actionBtn, flex: 1, padding: '8px' }}>طباعة</button>)}
                    {can('sales', 'quotes', 'edit') && (<button onClick={() => handleEditQuote(q)} style={{ ...iconEditBtn, flex: 1, padding: '8px' }}>تعديل</button>)}
                    {can('sales', 'quotes', 'delete') && (<button onClick={() => handleDeleteQuote(q.id)} style={{ ...iconDeleteBtn, flex: 1, padding: '8px' }}>حذف</button>)}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'invoices' && (
          <div>
            <div className="desktop-table-view" style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', color: 'white', fontSize: '0.9rem', minWidth: '900px' }}>
                <thead>
                  <tr style={{ background: '#0f172a', borderBottom: '1px solid #334155', color: '#94a3b8' }}>
                    {['رقم المستند', 'العميل', 'الإجمالي المسجل', 'تاريخ الاستحقاق', 'حالة المستند / السداد', 'ملف PDF', 'الإجراءات'].map(h => <th key={h} style={thStyle}>{h}</th>)}
                  </tr>
                </thead>
                <tbody>
                  {filteredInvoices.map((inv: any, idx: number) => (
                    <tr key={inv.id || idx} style={{ borderBottom: '1px solid #334155', background: idx % 2 === 0 ? '#1e293b' : '#1a2638' }}>
                      <td style={{ ...tdStyle, color: '#38bdf8', fontWeight: 'bold', whiteSpace: 'nowrap' }}>{inv.documentStatus === 'draft' ? 'مسودة' : (inv.number || inv.id)}<div style={{ color: '#94a3b8', fontSize: '0.72rem', marginTop: '4px' }}>{inv.documentStatus === 'issued' ? 'معتمدة داخلياً' : inv.documentStatus === 'draft' ? 'مسودة' : 'سجل قديم · الحالة غير معروفة'}</div></td>
                      <td style={{ ...tdStyle, fontWeight: 'bold' }}>{inv.client}</td>
                      <td style={{ ...tdStyle, color: '#4ade80', fontWeight: 'bold', whiteSpace: 'nowrap' }}>{inv.total == null ? 'غير محدد' : `${Number(inv.total).toLocaleString()} ر.س`}</td>
                      <td style={{ ...tdStyle, color: '#f59e0b', fontSize: '0.85rem', whiteSpace: 'nowrap' }}>{formatDate(inv.dueDate)}</td>
                      <td style={{ ...tdStyle, whiteSpace: 'nowrap' }}>
                        {can('finance', 'invoices', 'approve') && (<select
                          value={inv.status}
                          onChange={(e) => handleUpdateInvoiceStatus(inv.id, e.target.value)}
                          disabled={isSubmitting || inv.documentStatus !== 'issued'}
                          style={{ padding: '6px 10px', borderRadius: '6px', background: inv.status.includes('كاملة') || inv.status === 'تم التنفيذ' ? '#065f46' : inv.status.includes('مقدم') ? '#b45309' : '#334155', color: 'white', border: 'none', fontWeight: 'bold', fontSize: '0.8rem', cursor: 'pointer', outline: 'none' }}
                        >
                          {inv.status && !['قيد الانتظار', 'تم سداد المقدم', 'تم سداد الفاتورة كاملة', 'تم التنفيذ'].includes(inv.status) && <option value={inv.status}>{inv.status} · قديمة</option>}
                          <option value="قيد الانتظار">قيد الانتظار</option>
                          <option value="تم سداد المقدم">مقدم 50%</option>
                          <option value="تم سداد الفاتورة كاملة">مسددة كاملة</option>
                          <option value="تم التنفيذ">تم التنفيذ</option>
                        </select>)}
                      </td>
                      <td style={{ ...tdStyle, whiteSpace: 'nowrap' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                          {inv.fileUrl ? (
                            <button onClick={() => handleViewOrPrintPDF(inv)} style={actionBtn}>عرض 📄</button>
                          ) : (
                            <span style={{ color: '#94a3b8', fontSize: '0.8rem' }}>بدون ملف</span>
                          )}
                          <label style={{ cursor: 'pointer', background: '#334155', color: '#38bdf8', padding: '6px 10px', borderRadius: '6px', display: 'flex', alignItems: 'center', gap: '4px', fontSize: '0.8rem', border: '1px solid #475569' }} title="رفع ملف PDF">
                            <FiUpload /> رفع سحابي
                            {(can('finance', 'invoices', 'edit')) && (<input type="file" accept=".pdf" style={{ display: 'none' }} onChange={(e: any) => { if(e.target.files[0]) handleUploadInvoiceFile(inv.id, e.target.files[0]); }} />)}
                          </label>
                        </div>
                      </td>
                      <td style={{ ...tdStyle, whiteSpace: 'nowrap' }}>
                        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                          {can('finance', 'invoices', 'export') && (<button onClick={() => handlePrintDocument(inv, 'invoice')} style={actionBtn}>طباعة</button>)}
                          {inv.documentStatus === 'draft' && can('finance', 'invoices', 'approve') && (<button onClick={() => handleIssueInvoice(inv.id)} style={actionBtn} disabled={isSubmitting}>اعتماد داخلي</button>)}
                          {inv.documentStatus === 'draft' && can('finance', 'invoices', 'edit') && (<button onClick={() => handleEditInvoice(inv)} style={iconEditBtn} title="تعديل المسودة"><FiEdit2 /></button>)}
                          {inv.documentStatus === 'draft' && can('finance', 'invoices', 'delete') && (<button onClick={() => handleDeleteInvoice(inv.id)} style={iconDeleteBtn} title="إلغاء المسودة"><FiTrash2 /></button>)}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="mobile-cards-view" style={{ display: 'none', flexDirection: 'column', gap: '14px' }}>
              {filteredInvoices.map((inv: any, idx: number) => (
                <div key={inv.id || idx} style={{ background: '#0f172a', border: '1px solid #334155', borderRadius: '14px', padding: '16px', display: 'flex', flexDirection: 'column', gap: '8px', color: 'white' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ color: '#38bdf8', fontWeight: 'bold' }}>{inv.documentStatus === 'draft' ? 'مسودة' : (inv.number || inv.id)}</span>
                    <span style={{ color: '#4ade80', fontWeight: 'bold' }}>{inv.total == null ? 'غير محدد' : `${Number(inv.total).toLocaleString()} ر.س`}</span>
                  </div>
                  <div style={{ fontWeight: 'bold', fontSize: '1.05rem', color: '#f8fafc' }}>{inv.client}</div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid #334155', paddingTop: '8px' }}>
                    {can('finance', 'invoices', 'approve') && (<select
                      value={inv.status}
                      onChange={(e) => handleUpdateInvoiceStatus(inv.id, e.target.value)}
                      disabled={isSubmitting || inv.documentStatus !== 'issued'}
                      style={{ padding: '6px 10px', borderRadius: '6px', background: inv.status.includes('كاملة') || inv.status === 'تم التنفيذ' ? '#065f46' : '#334155', color: 'white', border: 'none', fontWeight: 'bold', fontSize: '0.8rem', outline: 'none' }}
                    >
                      {inv.status && !['قيد الانتظار', 'تم سداد المقدم', 'تم سداد الفاتورة كاملة', 'تم التنفيذ'].includes(inv.status) && <option value={inv.status}>{inv.status} · قديمة</option>}
                      <option value="قيد الانتظار">قيد الانتظار</option>
                      <option value="تم سداد المقدم">مقدم 50%</option>
                      <option value="تم سداد الفاتورة كاملة">مسددة كاملة</option>
                      <option value="تم التنفيذ">تم التنفيذ</option>
                    </select>)}

                    <div style={{ display: 'flex', gap: '6px' }}>
                      {can('finance', 'invoices', 'export') && (<button onClick={() => handlePrintDocument(inv, 'invoice')} style={actionBtn}>طباعة</button>)}
                      {inv.documentStatus === 'draft' && can('finance', 'invoices', 'approve') && (<button onClick={() => handleIssueInvoice(inv.id)} style={actionBtn} disabled={isSubmitting}>اعتماد</button>)}
                      {inv.documentStatus === 'draft' && can('finance', 'invoices', 'edit') && (<button onClick={() => handleEditInvoice(inv)} style={iconEditBtn}><FiEdit2 /></button>)}
                      {inv.documentStatus === 'draft' && can('finance', 'invoices', 'delete') && (<button onClick={() => handleDeleteInvoice(inv.id)} style={iconDeleteBtn}><FiTrash2 /></button>)}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'incoming_bills' && (
          <div>
            <div className="desktop-table-view" style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', color: 'white', fontSize: '0.9rem', minWidth: '1150px' }}>
                <thead>
                  <tr style={{ background: '#0f172a', borderBottom: '1px solid #334155', color: '#94a3b8' }}>
                    {['رقم السجل', 'المورد / الجهة', 'التصنيف المالي', 'الإجمالي المسجل', 'ضريبة المستند', 'دورية السداد', 'تاريخ الاستحقاق', 'حالة السداد', 'المراجعة', 'ملف PDF', 'الإجراءات'].map(h => <th key={h} style={thStyle}>{h}</th>)}
                  </tr>
                </thead>
                <tbody>
                  {filteredBills.length > 0 ? (
                    filteredBills.map((b: any, idx: number) => (
                      <tr key={b.id || idx} style={{ borderBottom: '1px solid #334155', background: idx % 2 === 0 ? '#1e293b' : '#1a2638' }}>
                        <td style={{ ...tdStyle, color: '#38bdf8', fontWeight: 'bold', whiteSpace: 'nowrap' }}>{b.id}</td>
                        <td style={{ ...tdStyle, fontWeight: 'bold' }}>{b.supplier}</td>
                        <td style={{ ...tdStyle, whiteSpace: 'nowrap' }}><span style={{ padding: '4px 8px', borderRadius: '6px', background: '#b45309', color: 'white', fontSize: '0.75rem' }}>{b.category}</span></td>
                        <td style={{ ...tdStyle, color: '#ef4444', fontWeight: 'bold', whiteSpace: 'nowrap' }}>{Number(b.amount).toLocaleString()} ر.س</td>
                        <td style={{ ...tdStyle, whiteSpace: 'nowrap' }}>{b.vatAmount == null ? 'غير مسجلة' : `${Number(b.vatAmount).toLocaleString()} ر.س`}<div style={{ color: '#94a3b8', fontSize: '0.72rem' }}>{b.vatTreatment === 'unknown' ? 'المعاملة غير معروفة' : b.vatTreatment}</div></td>
                        <td style={{ ...tdStyle, color: '#38bdf8', fontSize: '0.85rem', fontWeight: 'bold', whiteSpace: 'nowrap' }}>{b.frequency || 'شهري'}</td>
                        <td style={{ ...tdStyle, color: '#f59e0b', fontSize: '0.85rem', whiteSpace: 'nowrap' }}>{formatDate(b.dueDate)}</td>
                        <td style={{ ...tdStyle, whiteSpace: 'nowrap' }}>
                          {can('finance', 'incomingBills', 'approve') && (<select
                            value={b.status}
                            onChange={(e) => handleUpdateBillStatus(b.id, e.target.value)}
                            disabled={isSubmitting || b.documentStatus === 'legacy'}
                            style={{ padding: '6px 10px', borderRadius: '6px', background: b.status === 'مسددة' ? '#065f46' : '#b45309', color: 'white', border: 'none', fontWeight: 'bold', fontSize: '0.8rem', cursor: 'pointer', outline: 'none' }}
                          >
                            <option value="مسودة">مسودة</option>
                            <option value="مسددة">مسددة</option>
                            <option value="قيد الانتظار">قيد الانتظار</option>
                            {b.status === 'غير معروف' && <option value="غير معروف">حالة السداد غير معروفة</option>}
                          </select>)}
                        </td>
                        <td style={{ ...tdStyle, whiteSpace: 'nowrap' }}>
                          {can('finance', 'incomingBills', 'approve') && (<select value={b.documentStatus} onChange={(e) => handleUpdateBillReviewStatus(b.id, e.target.value)} disabled={isSubmitting || b.documentStatus === 'legacy'} style={{ padding: '6px 10px', borderRadius: '6px', background: b.documentStatus === 'verified' ? '#065f46' : b.documentStatus === 'rejected' ? '#7f1d1d' : '#334155', color: 'white', border: 'none', fontWeight: 'bold', fontSize: '0.8rem' }}>
                            <option value="legacy">سجل قديم · للعرض فقط</option>
                            <option value="received">مستلمة</option>
                            <option value="verified">تمت المراجعة</option>
                            <option value="rejected">مرفوضة</option>
                          </select>)}
                        </td>
                        <td style={{ ...tdStyle, whiteSpace: 'nowrap' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                            {b.fileUrl ? (
                              <button onClick={() => handleViewOrPrintPDF(b)} style={actionBtn}>عرض 📄</button>
                            ) : (
                              <span style={{ color: '#94a3b8', fontSize: '0.8rem' }}>بدون ملف</span>
                            )}
                            <label style={{ cursor: 'pointer', background: '#334155', color: '#38bdf8', padding: '6px 10px', borderRadius: '6px', display: 'flex', alignItems: 'center', gap: '4px', fontSize: '0.8rem', border: '1px solid #475569' }} title="رفع ملف PDF">
                              <FiUpload /> رفع سحابي
                              {(can('finance', 'incomingBills', 'edit')) && (<input type="file" accept=".pdf" style={{ display: 'none' }} onChange={(e: any) => { if(e.target.files[0]) handleUploadBillFile(b.id, e.target.files[0]); }} />)}
                            </label>
                          </div>
                        </td>
                        <td style={{ ...tdStyle, whiteSpace: 'nowrap' }}>
                          <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                            <button onClick={() => handleViewOrPrintPDF(b)} style={actionBtn}>معاينة</button>
                            {can('finance', 'incomingBills', 'delete') && (<button onClick={() => handleDeleteBill(b.id)} style={iconDeleteBtn} title="أرشفة" disabled={b.documentStatus === 'legacy' || b.documentStatus === 'verified'}><FiTrash2 /></button>)}
                          </div>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr><td colSpan={11} style={{ textAlign: 'center', padding: '40px', color: '#94a3b8' }}>لا توجد فواتير التزامات واردة.</td></tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className="mobile-cards-view" style={{ display: 'none', flexDirection: 'column', gap: '14px' }}>
              {filteredBills.length > 0 ? (
                filteredBills.map((b: any, idx: number) => (
                  <div key={b.id || idx} style={{ background: '#0f172a', border: '1px solid #334155', borderRadius: '14px', padding: '16px', display: 'flex', flexDirection: 'column', gap: '8px', color: 'white' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ color: '#38bdf8', fontWeight: 'bold' }}>{b.id}</span>
                      <span style={{ color: '#ef4444', fontWeight: 'bold' }}>{Number(b.amount).toLocaleString()} ر.س</span>
                    </div>
                    <div style={{ fontWeight: 'bold', fontSize: '1.05rem', color: '#f8fafc' }}>{b.supplier}</div>

                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid #334155', paddingTop: '8px' }}>
                      {can('finance', 'incomingBills', 'approve') && (<select
                        value={b.status}
                        onChange={(e) => handleUpdateBillStatus(b.id, e.target.value)}
                        disabled={isSubmitting || b.documentStatus === 'legacy'}
                        style={{ padding: '6px 10px', borderRadius: '6px', background: b.status === 'مسددة' ? '#065f46' : '#b45309', color: 'white', border: 'none', fontWeight: 'bold', fontSize: '0.8rem', outline: 'none' }}
                      >
                        <option value="مسودة">مسودة</option>
                        <option value="مسددة">مسددة</option>
                        <option value="قيد الانتظار">قيد الانتظار</option>
                        {b.status === 'غير معروف' && <option value="غير معروف">حالة السداد غير معروفة</option>}
                      </select>)}

                      <div style={{ display: 'flex', gap: '6px' }}>
                        <button onClick={() => handleViewOrPrintPDF(b)} style={actionBtn}>معاينة</button>
                        {can('finance', 'incomingBills', 'delete') && (<button onClick={() => handleDeleteBill(b.id)} style={iconDeleteBtn} disabled={b.documentStatus === 'legacy' || b.documentStatus === 'verified'}><FiTrash2 /></button>)}
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <div style={{ textAlign: 'center', padding: '40px', color: '#94a3b8' }}>لا توجد فواتير التزامات واردة.</div>
              )}
            </div>
          </div>
        )}

      </div>
    </div>
  );
}

const thStyle = { padding: '14px 16px', textAlign: 'right' as const, fontWeight: 'bold' };
const tdStyle = { padding: '14px 16px', textAlign: 'right' as const, verticalAlign: 'middle' as const };
const inputStyle = { width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', marginBottom: '12px', boxSizing: 'border-box' as const, color: '#1e293b', fontSize: '0.9rem', outline: 'none' };
const inputStyleWithPlaceholder = { width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', marginBottom: '12px', boxSizing: 'border-box' as const, color: '#1e293b', backgroundColor: '#ffffff', fontSize: '0.9rem', outline: 'none' };
const labelStyle = { fontSize: '0.85rem', color: '#1e293b', fontWeight: 'bold', display: 'block', marginBottom: '5px' };
const darkLabelStyle = { fontSize: '0.85rem', color: '#cbd5e1', fontWeight: 'bold', display: 'block', marginBottom: '5px' };
const primaryBtn = { padding: '10px 18px', background: '#2563eb', border: 'none', borderRadius: '10px', color: 'white', cursor: 'pointer', fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.9rem' };
const secondaryBtn = { padding: '8px 16px', background: '#334155', border: '1px solid #475569', borderRadius: '8px', color: '#38bdf8', cursor: 'pointer', fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.85rem' };
const cancelBtn = { padding: '10px 18px', background: '#64748b', border: 'none', borderRadius: '10px', color: 'white', cursor: 'pointer', fontWeight: 'bold' };
const actionBtn = { background: '#334155', color: '#38bdf8', border: '1px solid #475569', padding: '6px 12px', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.8rem', whiteSpace: 'nowrap' as const };
const iconEditBtn = { background: '#2563eb', color: 'white', border: 'none', padding: '6px 10px', borderRadius: '6px', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' };
const iconDeleteBtn = { background: '#ef4444', color: 'white', border: 'none', padding: '6px 10px', borderRadius: '6px', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' };
const tabBtn = { padding: '10px 18px', background: '#1e293b', border: '1px solid #334155', borderRadius: '10px', color: '#94a3b8', cursor: 'pointer', fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.9rem', whiteSpace: 'nowrap' as const };
const activeTabBtn = { padding: '10px 18px', background: '#2563eb', border: '1px solid #2563eb', borderRadius: '10px', color: 'white', cursor: 'pointer', fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.9rem', whiteSpace: 'nowrap' as const };
const searchInputStyle = { width: '100%', padding: '10px 35px 10px 15px', borderRadius: '10px', border: '1px solid #334155', background: '#1e293b', color: 'white', boxSizing: 'border-box' as const, fontSize: '0.9rem', outline: 'none' };
const modalOverlay = { position: 'fixed' as const, top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.7)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 2000, padding: '16px', boxSizing: 'border-box' as const };
const modalContent = { background: 'white', padding: '30px', borderRadius: '16px', width: '100%', maxWidth: '480px', color: '#1e293b', boxShadow: '0 20px 25px -5px rgba(0,0,0,0.3)', maxHeight: '90vh', overflowY: 'auto' as const, boxSizing: 'border-box' as const };