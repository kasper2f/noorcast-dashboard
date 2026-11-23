function doGet(e) {
  var action = e.parameter.action;
  if (action === 'getAdmins') {
    return jsonResponse_({ ok: false, error: 'Direct admin-list access is disabled.' });
  }
  if (isPrivateReadAction_(action)) {
    var session = getAdminSession_(e.parameter.authToken || '');
    if (!session || !canAccessPrivateRead_(session.role, action)) {
      return jsonResponse_({ ok: false, error: 'غير مصرح. سجّل الدخول مجددًا.' });
    }
  }
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var data = [];

  if (action === 'get') {
    var sheet = ss.getSheetByName('Orders');
    if (sheet) {
      var rows = sheet.getDataRange().getValues();
      for (var i = 1; i < rows.length; i++) {
        data.push({ 
          orderId: rows[i][0], 
          packageName: rows[i][1], 
          price: rows[i][2], 
          customerName: rows[i][3], 
          email: rows[i][4], 
          whatsapp: rows[i][5], 
          socials: rows[i][6], 
          details: rows[i][7], 
          status: rows[i][8], 
          createdAt: rows[i][9], 
          couponCode: rows[i][10], 
          discountAmount: rows[i][11],
          freelancerName: rows[i][12] || 'لا يوجد',
          projectImageUrl: rows[i][13] || 'لا يوجد',
          lastContactedBy: rows[i][14] || 'النظام',
          notes: rows[i][15] || 'لا توجد ملاحظات سابقة'
        });
      }
    }
  }

  // 👇 الكود الجديد الخاص بجلب بيانات الشركة 👇
  else if (action === 'getCompanyProfile') {
    var sheet = ss.getSheetByName('CompanyProfile');
    if (!sheet) {
      sheet = ss.insertSheet('CompanyProfile');
      sheet.appendRow(['name', 'mainCompanyName', 'crNumber', 'vatNumber', 'city', 'bankName', 'bankAccountName', 'bankIban']);
    }
    var rows = sheet.getDataRange().getValues();
    var result = [];
    if (rows.length > 1) {
      var headers = rows[0];
      for (var i = 1; i < rows.length; i++) {
        var obj = {};
        for (var j = 0; j < headers.length; j++) {
          obj[headers[j]] = rows[i][j];
        }
        result.push(obj);
      }
    }
    return ContentService.createTextOutput(JSON.stringify(result)).setMimeType(ContentService.MimeType.JSON);
  }

  else if (action === 'getProjects') {
    var sheet = ss.getSheetByName('projects');
    if (sheet) {
      var rows = sheet.getDataRange().getValues();
      for (var i = 1; i < rows.length; i++) {
        data.push({ 
          id: rows[i][0], 
          name: rows[i][1], 
          clientName: rows[i][2], 
          stage: rows[i][3], 
          startDate: rows[i][4], 
          progress: rows[i][5], 
          status: rows[i][6], 
          notes: rows[i][7] 
        });
      }
    }
  }

  else if (action === 'getTasks') {
    var sheet = ss.getSheetByName('tasks');
    if (sheet) {
      var rows = sheet.getDataRange().getValues();
      for (var i = 1; i < rows.length; i++) {
        data.push({ 
          id: rows[i][0], 
          title: rows[i][1], 
          project: rows[i][2], 
          department: rows[i][3] || 'عام', 
          assignedTo: rows[i][4], 
          priority: rows[i][5], 
          deadline: rows[i][6], 
          status: rows[i][7], 
          notes: rows[i][8] 
        });
      }
    }
  }

  else if (action === 'getMagazine') {
    var sheet = ss.getSheetByName('Magazine');
    if (sheet) {
      var rows = sheet.getDataRange().getValues();
      for (var i = 1; i < rows.length; i++) {
        data.push({ 
          id: rows[i][0], title: rows[i][1], imageUrl: rows[i][2], description: rows[i][3], 
          category: rows[i][4], subCategory: rows[i][5], date: rows[i][6], freelancerName: rows[i][7]
        });
      }
    }
  }

 else if (action === 'getServices') {
    var sheet = ss.getSheetByName('Services');
    if (sheet) {
      var rows = sheet.getDataRange().getValues();
      for (var i = 1; i < rows.length; i++) {
        data.push({ 
          id: rows[i][0],          // العمود الأول: الـ id
          title: rows[i][1],       // العمود الثاني: العنوان
          description: rows[i][2], // العمود الثالث: الوصف
          price: rows[i][3],       // العمود الرابع: السعر
          category: rows[i][4],    // العمود الخامس: التصنيف
          features: rows[i][5],    // العمود السادس: الميزات
          addons: rows[i][6]       // العمود السابع: الإضافات
        });
      }
    }
  }

  else if (action === 'getCoupons') {
    var sheet = ss.getSheetByName('Coupons');
    if (sheet) {
      var rows = sheet.getDataRange().getValues();
      for (var i = 1; i < rows.length; i++) {
        data.push({ Code: rows[i][0], DiscountPercentage: rows[i][1], Active: String(rows[i][2]) });
      }
    }
  }

  else if (action === 'getPortfolio') {
    var sheet = ss.getSheetByName('Portfolio');
    if (sheet) {
      var rows = sheet.getDataRange().getValues();
      for (var i = 1; i < rows.length; i++) {
        data.push({ 
          id: rows[i][0], title: rows[i][1], subCategory: rows[i][2], services: rows[i][3], 
          freelancerName: rows[i][4], description: rows[i][5], fullDescription: rows[i][6], 
          caseStudy: rows[i][7], projectAssets: rows[i][8], category: rows[i][9], 
          mediaUrl: rows[i][10], mediaType: rows[i][11], clientName: rows[i][12], createdAt: rows[i][13]
        });
      }
    }
  }

  else if (action === 'getAdmins') {
    var sheet = ss.getSheetByName('Admins');
    if (sheet) {
      var rows = sheet.getDataRange().getValues();
      for (var i = 1; i < rows.length; i++) {
        data.push({ email: rows[i][0], password: rows[i][1] });
      }
    }
  }

 else if (action === 'getExpenses') {
    var sheet = ss.getSheetByName('Expenses');
    if (sheet) {
      var rows = sheet.getDataRange().getValues();
      for (var i = 1; i < rows.length; i++) {
        data.push({ id: rows[i][0], description: rows[i][1], category: rows[i][2], amount: rows[i][3], responsible: rows[i][4], date: rows[i][5] });
      }
    }
  }

  // 👇 الكود المضاف الخاص بالمسودة المرجعية للالتزامات الدورية 👇
  else if (action === 'getFixedExpenses') {
    var sheet = ss.getSheetByName('FixedExpenses');
    if (!sheet) {
      sheet = ss.insertSheet('FixedExpenses');
      sheet.appendRow(['id', 'description', 'category', 'amount', 'billingCycle', 'status', 'responsible', 'date']);
    } else {
      var rows = sheet.getDataRange().getValues();
      if (rows.length > 1) {
        var headers = rows[0];
        for (var i = 1; i < rows.length; i++) {
          var obj = {};
          for (var j = 0; j < headers.length; j++) { 
            obj[headers[j]] = rows[i][j]; 
          }
          data.push(obj);
        }
      }
    }
  }

  else if (action === 'getHR') {
    var sheet = ss.getSheetByName('HR_Payroll');
    if (sheet) {
      var rows = sheet.getDataRange().getValues();
      for (var i = 1; i < rows.length; i++) {
        data.push({ 
          employeeId: rows[i][0], name: rows[i][1], position: rows[i][2], salary: rows[i][3], 
          projectBonus: rows[i][4], netSalary: rows[i][5], billingCycle: rows[i][6], dueDate: rows[i][7], 
          email: rows[i][8], username: rows[i][9], status: rows[i][10], joinDate: rows[i][11] 
        });
      }
    }
  }

  else if (action === 'getInvestors') {
    var sheet = ss.getSheetByName('Investors');
    if (sheet) {
      var rows = sheet.getDataRange().getValues();
      for (var i = 1; i < rows.length; i++) {
        data.push({ 
          investorId: rows[i][0], 
          name: rows[i][1], 
          ownershipPercentage: rows[i][2], 
          investedAmount: rows[i][3], 
          payoutCycle: rows[i][4] || 'ربع سنوي', 
          payoutStatus: rows[i][5] || 'جاهز للصرف', 
          notes: rows[i][6] || '-' 
        });
      }
    }
  }

  else if (action === 'getAuditLogs') {
    var sheet = ss.getSheetByName('AuditLogs');
    if (sheet) {
      var rows = sheet.getDataRange().getValues();
      for (var i = 1; i < rows.length; i++) {
        data.push({ timestamp: rows[i][0], email: rows[i][1], username: rows[i][2], action: rows[i][3], target: rows[i][4], details: rows[i][5] });
      }
    }
  }

  else if (action === 'getHRActionLogs') {
    var sheet = ss.getSheetByName('hr_actions');
    if (sheet) {
      var rows = sheet.getDataRange().getValues();
      for (var i = 1; i < rows.length; i++) {
        data.push({ 
          actionId: rows[i][0], 
          employeeUsername: rows[i][1], 
          actionType: rows[i][2], 
          amount: rows[i][3], 
          reason: rows[i][4], 
          date: rows[i][5], 
          status: rows[i][6] || 'معتمد' 
        });
      }
    }
  }

  else if (action === 'getFreelance') {
    var sheet = ss.getSheetByName('Freelance');
    if (sheet) {
      var rows = sheet.getDataRange().getValues();
      for (var i = 1; i < rows.length; i++) {
        data.push({ 
          id: rows[i][0], 
          name: rows[i][1], 
          specialty: rows[i][2], 
          phone: rows[i][3],
          value: rows[i][4],
          maxValue: rows[i][5],
          status: rows[i][6] || 'نشط' 
        });
      }
    }
  }

  else if (action === 'getFreelanceFinance') {
    var sheet = ss.getSheetByName('freelancefinance');
    if (sheet) {
      var rows = sheet.getDataRange().getValues();
      for (var i = 1; i < rows.length; i++) {
        data.push({ 
          id: rows[i][0], 
          projectId: rows[i][1], 
          freelancerName: rows[i][2], 
          desc: rows[i][3], 
          category: rows[i][4], 
          estimatedCost: rows[i][5], 
          actualCost: rows[i][6], 
          sellPrice: rows[i][7], 
          profit: rows[i][8], 
          status: rows[i][9], 
          notes: rows[i][10], 
          date: rows[i][11] 
        });
      }
    }
  }

  else if (action === 'getInvoices') {
    var sheet = ss.getSheetByName('Invoices');
    if (sheet) {
      var rows = sheet.getDataRange().getValues();
      var columns = headerIndexMap_(rows[0]);
      for (var i = 1; i < rows.length; i++) {
        var getValue = function (name, legacyIndex) {
          var index = columns[name] !== undefined ? columns[name] : legacyIndex;
          return index >= 0 && index < rows[i].length ? rows[i][index] : '';
        };
        var archivedValue = getValue('archived', -1);
        if (archivedValue === true || String(archivedValue).toLowerCase() === 'true') continue;
        var savedDocumentStatus = getValue('documentStatus', -1);
        data.push({ 
          id: getValue('id', 0),
          number: getValue('number', 1),
          client: getValue('client', 2),
          amount: getValue('amount', 3),
          status: getValue('status', 4),
          dueDate: getValue('dueDate', 5),
          isExternal: getValue('isExternal', 6),
          fileUrl: getValue('fileUrl', 7) || '',
          discount: getValue('discount', 8) || 0,
          items: getValue('items', 9) || '[]',
          clientTaxNumber: getValue('clientTaxNumber', -1) || '',
          subtotalExcludingVat: getValue('subtotalExcludingVat', -1),
          vatAmount: getValue('vatAmount', -1),
          totalIncludingVat: getValue('totalIncludingVat', -1),
          amountBasis: getValue('amountBasis', -1) || '',
          documentStatus: savedDocumentStatus || 'legacy',
          issuedAt: getValue('issuedAt', -1) || '',
          issuedBy: getValue('issuedBy', -1) || '',
          date: getValue('issuedAt', -1) || getValue('dueDate', 5),
          vatTreatment: getValue('vatTreatment', -1) || 'unknown',
          archived: false
        });
      }
    }
  }
  else if (action === 'getIncomingBills') {
    var sheet = ss.getSheetByName('IncomingBills');
    if (sheet) {
      var rows = sheet.getDataRange().getValues();
      var columns = headerIndexMap_(rows[0]);
      for (var i = 1; i < rows.length; i++) {
        var getBillValue = function (name, legacyIndex) {
          var index = columns[name] !== undefined ? columns[name] : legacyIndex;
          return index >= 0 && index < rows[i].length ? rows[i][index] : '';
        };
        var archivedBill = getBillValue('archived', -1);
        if (archivedBill === true || String(archivedBill).toLowerCase() === 'true') continue;
        data.push({ 
          id: getBillValue('id', 0),
          supplier: getBillValue('supplier', 1),
          category: getBillValue('category', 2),
          amount: getBillValue('amount', 3),
          frequency: getBillValue('frequency', 4) || 'شهري',
          dueDate: getBillValue('dueDate', 5),
          status: getBillValue('status', 6),
          isTaxable: getBillValue('isTaxable', 7) !== undefined ? getBillValue('isTaxable', 7) : true,
          fileUrl: getBillValue('fileUrl', 8) || '',
          supplierTaxNumber: getBillValue('supplierTaxNumber', -1) || '',
          supplierInvoiceNumber: getBillValue('supplierInvoiceNumber', -1) || '',
          invoiceDate: getBillValue('invoiceDate', -1) || '',
          subtotalExcludingVat: getBillValue('subtotalExcludingVat', -1),
          vatAmount: getBillValue('vatAmount', -1),
          totalIncludingVat: getBillValue('totalIncludingVat', -1),
          vatTreatment: getBillValue('vatTreatment', -1) || 'unknown',
          amountBasis: getBillValue('amountBasis', -1) || '',
          recoverablePercent: getBillValue('recoverablePercent', -1),
          recoverableVatAmount: getBillValue('recoverableVatAmount', -1),
          documentStatus: getBillValue('documentStatus', -1) || 'legacy',
          archived: false
        });
      }
    }
  }

  else if (action === 'getClientContracts') {
    var sheet = ss.getSheetByName('client_contracts');
    if (sheet) {
      var rows = sheet.getDataRange().getValues();
      for (var i = 1; i < rows.length; i++) {
        data.push({ 
          id: rows[i][0], title: rows[i][1], party: rows[i][2], type: rows[i][3], 
          value: rows[i][4], fileName: rows[i][5], fileUrl: rows[i][6], date: rows[i][7] 
        });
      }
    }
  }

  else if (action === 'getEmployeeContracts') {
    var sheet = ss.getSheetByName('employee_contracts');
    if (sheet) {
      var rows = sheet.getDataRange().getValues();
      for (var i = 1; i < rows.length; i++) {
        data.push({ 
          id: rows[i][0], title: rows[i][1], party: rows[i][2], type: rows[i][3], 
          value: rows[i][4], fileName: rows[i][5], fileUrl: rows[i][6], date: rows[i][7] 
        });
      }
    }
  }

  else if (action === 'getFreelancerContracts') {
    var sheet = ss.getSheetByName('freelancer_contracts');
    if (sheet) {
      var rows = sheet.getDataRange().getValues();
      for (var i = 1; i < rows.length; i++) {
        data.push({ 
          id: rows[i][0], freelancerName: rows[i][1], projectTask: rows[i][2], 
          amount: rows[i][3], duration: rows[i][4], fileUrl: rows[i][5], date: rows[i][6] 
        });
      }
    }
  }

  else if (action === 'getGeneralDocuments') {
    var sheet = ss.getSheetByName('general_documents');
    if (sheet) {
      var rows = sheet.getDataRange().getValues();
      for (var i = 1; i < rows.length; i++) {
        data.push({ 
          id: rows[i][0], title: rows[i][1], party: rows[i][2], type: rows[i][3], 
          value: rows[i][4], fileName: rows[i][5], fileUrl: rows[i][6], date: rows[i][7] 
        });
      }
    }
  }

  else if (action === 'getMarketingSocial') {
    var sheet = ss.getSheetByName('MarketingSocial');
    if (sheet) {
      var rows = sheet.getDataRange().getValues();
      for (var i = 1; i < rows.length; i++) {
        data.push({ 
          id: rows[i][0], platform: rows[i][1], postType: rows[i][2], postTitle: rows[i][3], 
          caption: rows[i][4], date: rows[i][5], mediaUrl: rows[i][6], status: rows[i][7] || 'مجدول', updatedBy: rows[i][8] || 'النظام'
        });
      }
    }
  }

 else if (action === 'getQuotes') {
    var sheet = ss.getSheetByName('Quotes');
    if (sheet) {
      var rows = sheet.getDataRange().getValues();
      for (var i = 1; i < rows.length; i++) {
        data.push({ 
          id: rows[i][0], 
          client: rows[i][1], 
          clientTaxNumber: rows[i][2], 
          serviceType: rows[i][3], 
          amount: rows[i][4], 
          vat: rows[i][5], 
          total: rows[i][6], 
          terms: rows[i][7], 
          fileUrl: rows[i][8], 
          date: rows[i][9],
          discount: rows[i][10] || 0,       // جلب الخصم
          items: rows[i][11] || '[]'        // جلب الخدمات كـ JSON
        });
      }
    }
  }
  
  // إرجاع البيانات في نهاية دالة doGet (نقطة الإغلاق الصحيحة)
  return ContentService.createTextOutput(JSON.stringify(data)).setMimeType(ContentService.MimeType.JSON);
}

function doPost(e) {
  try {
    return doPostInternal_(e);
  } catch (error) {
    console.error('Apps Script request failed:', error);
    return jsonResponse_({ ok: false, error: 'تعذر إتمام العملية. تحقق من البيانات أو أعد المحاولة.' });
  }
}

function doPostInternal_(e) {
  var data;
  try {
    data = JSON.parse(e.postData.contents || '{}');
  } catch (parseError) {
    return jsonResponse_({ ok: false, error: 'صيغة الطلب غير صحيحة.' });
  }

  if (data.action === 'loginAdmin') return loginAdmin_(data.email, data.password);
  if (data.action === 'logoutAdmin') return logoutAdmin_(data.authToken);
  if (data.action === 'getPrivateSheet') {
    var readerSession = getAdminSession_(data.authToken);
    var resource = String(data.resource || '');
    if (!readerSession || !isPrivateReadAction_(resource) || !canAccessPrivateRead_(readerSession.role, resource)) {
      return jsonResponse_({ ok: false, error: 'غير مصرح. سجّل الدخول مجددًا.' });
    }
    var output = doGet({ parameter: { action: resource, authToken: data.authToken } });
    var privateData = JSON.parse(output.getContent());
    if (privateData && privateData.ok === false) return jsonResponse_(privateData);
    return jsonResponse_({ ok: true, data: privateData });
  }

  if (isProtectedWriteAction_(data.action)) {
    var writeSession = getAdminSession_(data.authToken);
    if (!writeSession || !canPerformProtectedWrite_(writeSession.role, data.action)) {
      return jsonResponse_({ ok: false, error: 'غير مصرح. سجّل الدخول مجددًا.' });
    }
    data._actorEmail = writeSession.email;
  }

  var ss = SpreadsheetApp.getActiveSpreadsheet();
  
  if (data.type === 'AUDIT_LOG') {
    var auditSheet = ss.getSheetByName('AuditLogs');
    if (!auditSheet) {
      auditSheet = ss.insertSheet('AuditLogs');
      auditSheet.appendRow(['Timestamp', 'UserEmail', 'Username', 'Action', 'Target', 'Details']);
    }
    auditSheet.appendRow([
      data.timestamp || new Date(), 
      data.adminEmail || 'system@noorcast.sa', 
      data.username || 'System', 
      data.action || 'UPDATE', 
      data.target || 'General', 
      data.details || ''
    ]);
    return ContentService.createTextOutput(JSON.stringify({ status: "success" })).setMimeType(ContentService.MimeType.JSON);
  }
  
  // 👇 الكود المضاف الخاص بحفظ بيانات الشركة سحابياً 👇
  if (data.action === 'saveCompanyProfile') {
    var sheet = ss.getSheetByName('CompanyProfile');
    if (!sheet) {
      sheet = ss.insertSheet('CompanyProfile');
      // إنشاء الأعمدة تلقائياً بناءً على طلبك
      sheet.appendRow(['name', 'mainCompanyName', 'crNumber', 'vatNumber', 'city', 'bankName', 'bankAccountName', 'bankIban']);
    }
    
    // مسح البيانات القديمة لكي تبقى إعدادات واحدة فقط (صف واحد)
    if (sheet.getLastRow() > 1) {
      sheet.getRange(2, 1, sheet.getLastRow() - 1, sheet.getLastColumn()).clearContent();
    }
    
    // ترتيب إدخال البيانات ليتطابق مع الأعمدة تماماً
    var rowData = [
      data.name || '',
      data.mainCompanyName || '',
      data.crNumber || '',
      data.vatNumber || '',
      data.city || '',
      data.bankName || '',
      data.bankAccountName || '',
      data.bankIban || ''
    ];
    
    sheet.getRange(2, 1, 1, rowData.length).setValues([rowData]);
    return ContentService.createTextOutput("Success").setMimeType(ContentService.MimeType.TEXT);
  }
  
  if (data.action === 'create') {
    var ordersSheet = ss.getSheetByName('Orders');
    if (ordersSheet) {
      // 1. حفظ الطلب في جدول البيانات (كما هو في كودك الأصلي)
      ordersSheet.appendRow([
        data.orderId, data.packageName, data.price, data.customerName, data.email, 
        data.whatsapp, data.socials, data.details, 'جديد', new Date(), 
        data.couponCode || 'لا يوجد', data.discountAmount || '0 ر.س',
        data.freelancerName || 'لا يوجد', data.projectImageUrl || 'لا يوجد',
        data.lastContactedBy || 'النظام', data.notes || 'لا توجد ملاحظات سابقة'
      ]);

      // 2. إرسال إشعار فوري على الإيميل
      try {
        var myEmail = "kasper2f@gmail.com, noorcast.sa@gmail.com"; // ضع إيميلك الذي تستخدمه في جوالك
        var subject = "🚨 طلب جديد في نوركاست من: " + (data.customerName || "عميل جديد");
        
        var message = "مرحباً، وصلك طلب جديد عبر منصة نوركاست!\n\n";
        message += "📋 تفاصيل الطلب:\n";
        message += "-----------------------------------\n";
        message += "رقم الطلب: " + (data.orderId || "-") + "\n";
        message += "اسم العميل: " + (data.customerName || "-") + "\n";
        message += "رقم الواتساب: " + (data.whatsapp || "-") + "\n";
        message += "الخدمة المطلوبة: " + (data.packageName || "-") + "\n";
        message += "إجمالي المبلغ: " + (data.price || "-") + "\n";
        
        // إظهار كود الخصم إذا تم استخدامه
        if (data.couponCode && data.couponCode !== 'لا يوجد') {
          message += "كود الخصم: " + data.couponCode + " (بخصم " + data.discountAmount + ")\n";
        }

        message += "\n📝 تفاصيل إضافية من العميل:\n" + (data.details || "لم يكتب تفاصيل إضافية") + "\n\n";
        message += "يرجى الدخول للوحة تحكم نوركاست لمتابعة الطلب وتغيير حالته.";

        // تنفيذ إرسال الإيميل
        MailApp.sendEmail(myEmail, subject, message);
      } catch (error) {
        // طباعة الخطأ كصف جديد في الشيت لكي نعرف سبب منع الإرسال
        ordersSheet.appendRow(['ERROR', 'فشل إرسال الإيميل', error.toString(), '', '', '', '', '', '', new Date()]);
      }
    }
  }
else if (data.action === 'saveProject') {
    var projectSheet = ss.getSheetByName('projects');
    if (!projectSheet) {
      projectSheet = ss.insertSheet('projects');
      projectSheet.appendRow(['id', 'name', 'clientName', 'stage', 'startDate', 'progress', 'status', 'notes']);
    }
    var rows = projectSheet.getDataRange().getValues();
    var rowIndex = -1;
    for (var i = 1; i < rows.length; i++) {
      if (String(rows[i][0]) === String(data.id)) {
        rowIndex = i + 1;
        break;
      }
    }
    var rowData = [data.id, data.name || '', data.clientName || '', data.stage || '', data.startDate || '', data.progress || '0', data.status || '', data.notes || ''];
    if (rowIndex > -1) {
      projectSheet.getRange(rowIndex, 1, 1, rowData.length).setValues([rowData]);
    } else {
      projectSheet.appendRow(rowData);
    }
    // ⚠️ أضفنا هذا الرد لكي لا يعلق الموقع
    return ContentService.createTextOutput(JSON.stringify({ status: "success" })).setMimeType(ContentService.MimeType.JSON);
  } 

  // --- دالة إشعار الشات والرسائل الجديدة ---
else if (data.action === 'contact') {
    var messagesSheet = ss.getSheetByName('Messages');
    if (!messagesSheet) {
      messagesSheet = ss.insertSheet('Messages');
      messagesSheet.appendRow(['التاريخ', 'اسم المرسل', 'الإيميل', 'الجوال', 'الرسالة', 'الحالة', 'Chat ID']);
    }

    var targetChatId = String(data.chatId || '').trim();
    var rows = messagesSheet.getDataRange().getValues();
    var exists = false;

    // التحقق هل تم حفظ هذه المحادثة مسبقاً في الشيت؟
    for (var i = 1; i < rows.length; i++) {
      if (rows[i].length > 6 && String(rows[i][6]).trim() === targetChatId) {
        exists = true; // المحادثة مسجلة مسبقاً، نتجاهل الإضافة والإيميل تماماً
        break;
      }
    }

    // إذا كانت المحادثة مسجلة من قبل، نخرج فوراً بدون أي إجراء
    if (exists) {
      return ContentService.createTextOutput(JSON.stringify({ status: "ignored_duplicate" })).setMimeType(ContentService.MimeType.JSON);
    }

    // إذا كانت الرسالة الأولى لهذه المحادثة، نقوم بحفظها وإرسال الإيميل
    messagesSheet.appendRow([
      new Date(), 
      data.name || 'زائر من الشات المباشر', 
      data.email || 'غير محدد', 
      data.phone || 'غير محدد', 
      data.message || 'لا توجد رسالة',
      'جديد',
      targetChatId
    ]);

    try {
      var myEmail = "kasper2f@gmail.com,noorcast.sa@gmail.com"; 
      var subject = "💬 استفسار جديد من عميل عبر الشات: " + (data.name || "زائر للموقع");
      
      var emailBody = "مرحباً، بدأ عميل محادثة جديدة في الشات:\n\n";
      emailBody += "👤 المرسل: " + (data.name || "-") + "\n";
      emailBody += "🏷️ معرف المحادثة: " + (targetChatId ? targetChatId.substring(0, 8) : "-") + "\n";
      emailBody += "-----------------------------------\n";
      emailBody += "✉️ نص الرسالة الأولى:\n" + (data.message || "-") + "\n\n";
      emailBody += "يرجى الدخول للوحة التحكم لمتابعة المحادثة.";

      MailApp.sendEmail(myEmail, subject, emailBody);
    } catch (error) {
      messagesSheet.appendRow(['ERROR', 'فشل إرسال إيميل الشات', error.toString(), '', '', '', targetChatId]);
    }
    
    return ContentService.createTextOutput(JSON.stringify({ status: "success" })).setMimeType(ContentService.MimeType.JSON);
  }

  else if (data.action === 'deleteProject') {
    var projectSheet = ss.getSheetByName('projects');
    if (projectSheet) {
      var rows = projectSheet.getDataRange().getValues();
      var targetId = String(data.projectId || '').trim();
      for (var i = 1; i < rows.length; i++) {
        if (String(rows[i][0]).trim() === targetId) {
          projectSheet.deleteRow(i + 1);
          break;
        }
      }
    }
    // ⚠️ أضفنا هذا الرد لكي لا يعلق الموقع
    return ContentService.createTextOutput(JSON.stringify({ status: "success" })).setMimeType(ContentService.MimeType.JSON);
  }
  else if (data.action === 'saveTask') {
    var taskSheet = ss.getSheetByName('tasks');
    if (!taskSheet) {
      taskSheet = ss.insertSheet('tasks');
      taskSheet.appendRow(['id', 'title', 'project', 'department', 'assignedTo', 'priority', 'deadline', 'status', 'notes']);
    }
    var rows = taskSheet.getDataRange().getValues();
    var rowIndex = -1;
    for (var i = 1; i < rows.length; i++) {
      if (String(rows[i][0]) === String(data.id)) {
        rowIndex = i + 1;
        break;
      }
    }
    var rowData = [data.id, data.title || '', data.project || '', data.department || 'عام', data.assignedTo || '', data.priority || 'متوسطة', data.deadline || '', data.status || 'قيد التنفيذ', data.notes || ''];
    if (rowIndex > -1) {
      taskSheet.getRange(rowIndex, 1, 1, rowData.length).setValues([rowData]);
    } else {
      taskSheet.appendRow(rowData);
    }
  }
  else if (data.action === 'deleteTask') {
    var taskSheet = ss.getSheetByName('tasks');
    if (taskSheet) {
      var rows = taskSheet.getDataRange().getValues();
      var targetId = String(data.taskId || '').trim();
      for (var i = 1; i < rows.length; i++) {
        if (String(rows[i][0]).trim() === targetId) {
          taskSheet.deleteRow(i + 1);
          break;
        }
      }
    }
  }
  else if (data.action === 'update') {
    var sheet = ss.getSheetByName('Orders');
    if (sheet) {
      var rows = sheet.getDataRange().getValues();
      for (var i = 1; i < rows.length; i++) {
        if (rows[i][0] == data.orderId) {
          sheet.getRange(i + 1, 9).setValue(data.status);
          if (data.lastContactedBy) {
            sheet.getRange(i + 1, 15).setValue(data.lastContactedBy);
          }
          if (data.notes) {
            sheet.getRange(i + 1, 16).setValue(data.notes);
          }
          break;
        }
      }
    }
  } 
  
  // دوال الخدمات المطابقة تماماً لترتيب أعمدة شيتك (Title, Description, Price, Category, features, addons)
  else if (data.action === 'addService') {
    var sheet = ss.getSheetByName("Services");
    var id = data.id || Date.now().toString();
    var featuresStr = Array.isArray(data.features) ? data.features.join(',') : data.features;
    var addonsStr = Array.isArray(data.addons) ? JSON.stringify(data.addons) : data.addons;
    sheet.appendRow([id, data.title, data.description, data.price, data.category, featuresStr, addonsStr]);
  }
  else if (data.action === 'updateService') {
    var sheet = ss.getSheetByName("Services");
    var rows = sheet.getDataRange().getValues();
    var featuresStr = Array.isArray(data.features) ? data.features.join(',') : data.features;
    var addonsStr = Array.isArray(data.addons) ? JSON.stringify(data.addons) : data.addons;
    
    for (var i = 1; i < rows.length; i++) {
      if (String(rows[i][0]) === String(data.id)) {
        sheet.getRange(i + 1, 2).setValue(data.title);       // العمود 2: العنوان (Title)
        sheet.getRange(i + 1, 3).setValue(data.description); // العمود 3: الوصف (Description)
        sheet.getRange(i + 1, 4).setValue(data.price);       // العمود 4: السعر (Price)
        sheet.getRange(i + 1, 5).setValue(data.category);    // العمود 5: التصنيف (Category)
        sheet.getRange(i + 1, 6).setValue(featuresStr);      // العمود 6: الميزات (features)
        sheet.getRange(i + 1, 7).setValue(addonsStr);        // العمود 7: الإضافات (addons)
        break;
      }
    }
  }
  else if (data.action === 'deleteService') {
    var sheet = ss.getSheetByName("Services");
    var rows = sheet.getDataRange().getValues();
    for (var i = 1; i < rows.length; i++) {
      if (String(rows[i][0]) === String(data.serviceId)) {
        sheet.deleteRow(i + 1);
        break;
      }
    }
  }

  else if (data.action === 'addHR') {
    var hrSheet = ss.getSheetByName('HR_Payroll');
    if (hrSheet) {
      hrSheet.appendRow([
        data.id || new Date().getTime(), data.name || '', data.role || '', data.salary || 0,
        data.projectBonus || 0, data.netSalary || 0, data.billingCycle || 'شهري', data.dueDate || '',
        data.email || '', data.username || '', data.status || 'نشط ومتواجد بالخدمة', new Date()
      ]);
    }
  } 
  else if (data.action === 'updateHRStatus') {
    var hrSheet = ss.getSheetByName('HR_Payroll');
    if (hrSheet) {
      var rows = hrSheet.getDataRange().getValues();
      var targetUsername = String(data.username || '').toLowerCase().trim();
      for (var i = 1; i < rows.length; i++) {
        var dbUsername = String(rows[i][9] || '').toLowerCase().trim();
        if (dbUsername === targetUsername || dbUsername === '@' + targetUsername) {
          hrSheet.getRange(i + 1, 11).setValue(data.status);
          break;
        }
      }
    }
  } 
  else if (data.action === 'addHRAction') {
    var hrActionSheet = ss.getSheetByName('hr_actions');
    if (!hrActionSheet) {
      hrActionSheet = ss.insertSheet('hr_actions');
      hrActionSheet.appendRow(['ActionId', 'EmployeeUsername', 'ActionType', 'Amount', 'Reason', 'Date', 'Status']);
    }
    var actionId = 'ACT-' + Math.floor(100000 + Math.random() * 900000);
    hrActionSheet.appendRow([actionId, data.employeeUsername || '', data.actionType || '', data.amount || 0, data.reason || '', new Date(), 'معتمد 🟢']);
  } 
  else if (data.action === 'addExpense') {
    var expSheet = ss.getSheetByName('Expenses');
    if (!expSheet) {
      expSheet = ss.insertSheet('Expenses');
      expSheet.appendRow(['id', 'description', 'category', 'amount', 'responsible', 'date']);
    }
    var rows = expSheet.getDataRange().getValues();
    var rowIndex = -1;
    for (var i = 1; i < rows.length; i++) {
      if (String(rows[i][0]) === String(data.id)) {
        rowIndex = i + 1;
        break;
      }
    }
    var rowData = [
      data.id || new Date().getTime(),
      data.description || '',
      data.category || 'تشغيل',
      data.amount || 0,
      data.responsible || 'الإدارة',
      data.date || new Date()
    ];
    if (rowIndex > -1) {
      expSheet.getRange(rowIndex, 1, 1, rowData.length).setValues([rowData]);
    } else {
      expSheet.appendRow(rowData);
    }
  } 
  else if (data.action === 'saveInvestor') {
    var invSheet = ss.getSheetByName('Investors');
    if (!invSheet) {
      invSheet = ss.insertSheet('Investors');
      invSheet.appendRow(['investorId', 'name', 'ownershipPercentage', 'investedAmount', 'payoutCycle', 'payoutStatus', 'notes']);
    }
    var rows = invSheet.getDataRange().getValues();
    var rowIndex = -1;
    for (var i = 1; i < rows.length; i++) {
      if (String(rows[i][0]) === String(data.investorId)) {
        rowIndex = i + 1;
        break;
      }
    }
    var rowData = [
      data.investorId,
      data.name || '',
      data.ownershipPercentage || 0,
      data.investedAmount || 0,
      data.payoutCycle || 'ربع سنوي',
      data.payoutStatus || 'جاهز للصرف',
      data.notes || '-'
    ];
    if (rowIndex > -1) {
      invSheet.getRange(rowIndex, 1, 1, rowData.length).setValues([rowData]);
    } else {
      invSheet.appendRow(rowData);
    }
  }

  else if (data.action === 'saveFreelance') {
    var fSheet = ss.getSheetByName('Freelance');
    if (!fSheet) {
      fSheet = ss.insertSheet('Freelance');
      fSheet.appendRow(['id', 'name', 'specialty', 'phone', 'value', 'maxValue', 'status']);
    }
    var rows = fSheet.getDataRange().getValues();
    var rowIndex = -1;
    for (var i = 1; i < rows.length; i++) {
      if (String(rows[i][0]) === String(data.id)) {
        rowIndex = i + 1;
        break;
      }
    }
    var rowData = [
      data.id || ('FR-' + Date.now()),
      data.name || '',
      data.specialty || '',
      data.phone || '',
      data.value || 0,
      data.maxValue || 0,
      data.status || 'نشط'
    ];
    if (rowIndex > -1) {
      fSheet.getRange(rowIndex, 1, 1, rowData.length).setValues([rowData]);
    } else {
      fSheet.appendRow(rowData);
    }
  }
  else if (data.action === 'deleteFreelance') {
    var fSheet = ss.getSheetByName('Freelance');
    if (fSheet) {
      var rows = fSheet.getDataRange().getValues();
      var targetId = String(data.id || '').trim();
      for (var i = 1; i < rows.length; i++) {
        if (String(rows[i][0]).trim() === targetId) {
          fSheet.deleteRow(i + 1);
          break;
        }
      }
    }
  }

  else if (data.action === 'saveFreelanceFinance') {
    var ffSheet = ss.getSheetByName('freelancefinance');
    if (!ffSheet) {
      ffSheet = ss.insertSheet('freelancefinance');
      ffSheet.appendRow(['id', 'projectId', 'freelancerName', 'desc', 'category', 'estimatedCost', 'actualCost', 'sellPrice', 'profit', 'status', 'notes', 'date']);
    }
    var rows = ffSheet.getDataRange().getValues();
    var rowIndex = -1;
    for (var i = 1; i < rows.length; i++) {
      if (String(rows[i][0]) === String(data.id)) {
        rowIndex = i + 1;
        break;
      }
    }
    var rowData = [
      data.id || ('FRF-' + Date.now()),
      data.projectId || '',
      data.freelancerName || '',
      data.desc || '',
      data.category || '',
      data.estimatedCost || 0,
      data.actualCost || 0,
      data.sellPrice || 0,
      data.profit || 0,
      data.status || 'معلق / مستحق ⏳',
      data.notes || '',
      data.date || new Date()
    ];
    if (rowIndex > -1) {
      ffSheet.getRange(rowIndex, 1, 1, rowData.length).setValues([rowData]);
    } else {
      ffSheet.appendRow(rowData);
    }
  }
  else if (data.action === 'deleteFreelanceFinance') {
    var ffSheet = ss.getSheetByName('freelancefinance');
    if (ffSheet) {
      var rows = ffSheet.getDataRange().getValues();
      var targetId = String(data.id || '').trim();
      for (var i = 1; i < rows.length; i++) {
        if (String(rows[i][0]).trim() === targetId) {
          ffSheet.deleteRow(i + 1);
          break;
        }
      }
    }
  }

  else if (data.action === 'saveInvoice') {
    var invSheet = ss.getSheetByName('Invoices') || ss.insertSheet('Invoices');
    var invoiceColumns = ensureHeaders_(invSheet, [
      'id', 'number', 'client', 'amount', 'status', 'dueDate', 'isExternal', 'fileUrl', 'discount', 'items',
      'clientTaxNumber', 'subtotalExcludingVat', 'vatAmount', 'totalIncludingVat', 'amountBasis',
      'documentStatus', 'issuedAt', 'issuedBy', 'vatTreatment', 'archived', 'createdAt', 'updatedAt'
    ]);
    var invoiceId = String(data.id || ('DRAFT-' + Utilities.getUuid()));
    var currentInvoice = readRecord_(invSheet, invoiceColumns, invoiceId);
    if (currentInvoice && String(currentInvoice.documentStatus || 'legacy') !== 'draft') {
      return jsonResponse_({ ok: false, error: 'لا يمكن تعديل فاتورة معتمدة أو سجل قديم. أنشئ مسودة جديدة.' });
    }
    if (String(data.documentStatus || 'draft') !== 'draft') {
      return jsonResponse_({ ok: false, error: 'يجب حفظ الفاتورة كمسودة أولاً ثم اعتمادها من إجراء الإصدار.' });
    }
    var invoiceItems = parseItems_(data.items);
    if (!String(data.client || '').trim() || invoiceItems.length === 0) {
      return jsonResponse_({ ok: false, error: 'اسم العميل وبند واحد على الأقل مطلوبان.' });
    }
    var validTreatments = ['standard', 'zero_rated', 'exempt', 'out_of_scope', 'unknown'];
    if (invoiceItems.some(function (item) { return validTreatments.indexOf(String(item.vatTreatment || 'unknown')) < 0; })) {
      return jsonResponse_({ ok: false, error: 'المعاملة الضريبية لأحد البنود غير صالحة.' });
    }
    var basis = data.amountBasis === 'inclusive' ? 'inclusive' : 'exclusive';
    var totals = calculateInvoiceTotals_(invoiceItems, basis, data.discount);
    var treatmentList = invoiceItems.map(function (item) { return String(item.vatTreatment || 'unknown'); });
    var record = {
      id: invoiceId,
      number: '',
      client: String(data.client).trim(),
      clientTaxNumber: String(data.clientTaxNumber || '').trim(),
      amount: totals.totalIncludingVat,
      subtotalExcludingVat: totals.subtotalExcludingVat,
      vatAmount: totals.vatAmount,
      totalIncludingVat: totals.totalIncludingVat,
      amountBasis: basis,
      vatTreatment: treatmentList.every(function (value) { return value === treatmentList[0]; }) ? treatmentList[0] : 'mixed',
      status: 'قيد الانتظار',
      documentStatus: 'draft',
      dueDate: data.dueDate || '',
      isExternal: data.isExternal !== false,
      fileUrl: String(data.fileUrl || ''),
      discount: numericValue_(data.discount),
      items: JSON.stringify(totals.lines),
      issuedAt: '',
      issuedBy: '',
      archived: false,
      createdAt: currentInvoice ? currentInvoice.createdAt : new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    writeRecord_(invSheet, invoiceColumns, record);
    appendBillingAudit_(data._actorEmail ? { email: data._actorEmail, username: data._actorEmail } : { email: 'unknown' }, 'SAVE_INVOICE_DRAFT', invoiceId, 'Saved draft');
    return jsonResponse_({ ok: true, record: record });
  }

  else if (data.action === 'issueInvoice') {
    var issueSheet = ss.getSheetByName('Invoices');
    if (!issueSheet) return jsonResponse_({ ok: false, error: 'لم يتم العثور على المسودة.' });
    var issueColumns = ensureHeaders_(issueSheet, [
      'id', 'number', 'client', 'amount', 'status', 'dueDate', 'isExternal', 'fileUrl', 'discount', 'items',
      'clientTaxNumber', 'subtotalExcludingVat', 'vatAmount', 'totalIncludingVat', 'amountBasis',
      'documentStatus', 'issuedAt', 'issuedBy', 'vatTreatment', 'archived', 'createdAt', 'updatedAt'
    ]);
    var issueLock = LockService.getScriptLock();
    issueLock.waitLock(20000);
    try {
      var draft = readRecord_(issueSheet, issueColumns, String(data.id || ''));
      if (!draft || String(draft.documentStatus || '') !== 'draft' || draft.archived === true) {
        return jsonResponse_({ ok: false, error: 'هذه الفاتورة ليست مسودة قابلة للإصدار.' });
      }
      var draftItems = parseItems_(draft.items);
      if (!String(draft.client || '').trim() || draftItems.length === 0 || draftItems.some(function (item) { return !String(item.serviceName || '').trim() || String(item.vatTreatment || 'unknown') === 'unknown' || numericValue_(item.quantity) <= 0; })) {
        return jsonResponse_({ ok: false, error: 'أكمل بيانات العميل والبنود والمعاملة الضريبية لكل بند قبل الإصدار.' });
      }
      var issuedTotals = calculateInvoiceTotals_(draftItems, draft.amountBasis, draft.discount);
      if (issuedTotals.totalIncludingVat <= 0) return jsonResponse_({ ok: false, error: 'يجب أن يكون إجمالي الفاتورة أكبر من صفر.' });
      var issuedAt = new Date().toISOString();
      var issuedRecord = {
        id: draft.id,
        number: nextInvoiceNumber_(issueSheet, issueColumns),
        client: draft.client,
        clientTaxNumber: draft.clientTaxNumber,
        amount: issuedTotals.totalIncludingVat,
        subtotalExcludingVat: issuedTotals.subtotalExcludingVat,
        vatAmount: issuedTotals.vatAmount,
        totalIncludingVat: issuedTotals.totalIncludingVat,
        amountBasis: draft.amountBasis,
        vatTreatment: issuedTotals.lines.every(function (line) { return line.vatTreatment === issuedTotals.lines[0].vatTreatment; }) ? issuedTotals.lines[0].vatTreatment : 'mixed',
        status: draft.status || 'قيد الانتظار',
        documentStatus: 'issued',
        dueDate: draft.dueDate,
        isExternal: draft.isExternal,
        fileUrl: draft.fileUrl,
        discount: draft.discount,
        items: JSON.stringify(issuedTotals.lines),
        issuedAt: issuedAt,
        issuedBy: data._actorEmail || '',
        archived: false,
        createdAt: draft.createdAt,
        updatedAt: issuedAt
      };
      writeRecord_(issueSheet, issueColumns, issuedRecord);
      appendBillingAudit_({ email: data._actorEmail || 'unknown' }, 'ISSUE_INVOICE', issuedRecord.id, issuedRecord.number);
      return jsonResponse_({ ok: true, record: issuedRecord });
    } finally {
      issueLock.releaseLock();
    }
  }

  else if (data.action === 'updateInvoicePaymentStatus') {
    var paymentSheet = ss.getSheetByName('Invoices');
    if (!paymentSheet) return jsonResponse_({ ok: false, error: 'لم يتم العثور على الفاتورة.' });
    var paymentColumns = ensureHeaders_(paymentSheet, ['id', 'number', 'client', 'amount', 'status', 'dueDate', 'isExternal', 'fileUrl', 'discount', 'items', 'documentStatus', 'updatedAt']);
    var paymentRecord = readRecord_(paymentSheet, paymentColumns, String(data.id || ''));
    var allowedPaymentStatuses = ['قيد الانتظار', 'تم سداد المقدم', 'تم سداد الفاتورة كاملة', 'تم التنفيذ'];
    if (!paymentRecord || String(paymentRecord.documentStatus || '') !== 'issued' || allowedPaymentStatuses.indexOf(String(data.status || '')) < 0) {
      return jsonResponse_({ ok: false, error: 'لا يمكن تغيير حالة السداد لهذه الفاتورة.' });
    }
    writeRecord_(paymentSheet, paymentColumns, { id: paymentRecord.id, status: data.status, updatedAt: new Date().toISOString() });
    appendBillingAudit_({ email: data._actorEmail || 'unknown' }, 'UPDATE_INVOICE_PAYMENT', paymentRecord.id, String(data.status));
    return jsonResponse_({ ok: true });
  }

  else if (data.action === 'updateInvoiceFile') {
    var invoiceFileSheet = ss.getSheetByName('Invoices');
    if (!invoiceFileSheet) return jsonResponse_({ ok: false, error: 'لم يتم العثور على الفاتورة.' });
    var invoiceFileColumns = ensureHeaders_(invoiceFileSheet, ['id', 'number', 'client', 'amount', 'status', 'dueDate', 'isExternal', 'fileUrl', 'discount', 'items', 'archived', 'updatedAt']);
    var invoiceFileRecord = readRecord_(invoiceFileSheet, invoiceFileColumns, String(data.id || ''));
    if (!invoiceFileRecord || invoiceFileRecord.archived === true || !String(data.fileUrl || '').trim()) {
      return jsonResponse_({ ok: false, error: 'تعذر ربط المرفق بالفاتورة.' });
    }
    writeRecord_(invoiceFileSheet, invoiceFileColumns, { id: invoiceFileRecord.id, fileUrl: String(data.fileUrl), updatedAt: new Date().toISOString() });
    appendBillingAudit_({ email: data._actorEmail || 'unknown' }, 'ATTACH_INVOICE_FILE', invoiceFileRecord.id, 'File attached');
    return jsonResponse_({ ok: true });
  }

  else if (data.action === 'saveIncomingBill') {
    var billSheet = ss.getSheetByName('IncomingBills') || ss.insertSheet('IncomingBills');
    var billColumns = ensureHeaders_(billSheet, [
      'id', 'supplier', 'category', 'amount', 'frequency', 'dueDate', 'status', 'isTaxable', 'fileUrl',
      'supplierTaxNumber', 'supplierInvoiceNumber', 'invoiceDate', 'subtotalExcludingVat', 'vatAmount',
      'totalIncludingVat', 'vatTreatment', 'amountBasis', 'recoverablePercent', 'recoverableVatAmount',
      'documentStatus', 'archived', 'createdAt', 'updatedAt'
    ]);
    var billId = String(data.id || ('BILL-' + Utilities.getUuid()));
    var currentBill = readRecord_(billSheet, billColumns, billId);
    if (currentBill && ['verified', 'legacy', 'rejected'].indexOf(String(currentBill.documentStatus || 'legacy')) >= 0) {
      return jsonResponse_({ ok: false, error: 'سجل المورد محفوظ للمراجعة. غيّر حالة المراجعة أو أرفق مستندًا دون تعديل قيمه.' });
    }
    if (!String(data.supplier || '').trim()) return jsonResponse_({ ok: false, error: 'اسم المورد مطلوب.' });
    var grossAmount = numericValue_(data.totalIncludingVat !== undefined ? data.totalIncludingVat : data.amount);
    var suppliedVat = data.vatAmount === '' || data.vatAmount === null || data.vatAmount === undefined ? '' : numericValue_(data.vatAmount);
    var treatment = String(data.vatTreatment || 'unknown');
    var billTreatments = ['standard', 'zero_rated', 'exempt', 'out_of_scope', 'unknown'];
    if (billTreatments.indexOf(treatment) < 0) return jsonResponse_({ ok: false, error: 'المعاملة الضريبية الواردة غير صالحة.' });
    if (suppliedVat !== '' && suppliedVat > grossAmount) return jsonResponse_({ ok: false, error: 'قيمة الضريبة لا يمكن أن تتجاوز الإجمالي.' });
    if (currentBill && (currentBill.archived === true || String(currentBill.archived).toLowerCase() === 'true')) {
      return jsonResponse_({ ok: false, error: 'السجل مؤرشف ولا يمكن تعديله.' });
    }
    var netAmount = suppliedVat === '' ? '' : roundMoney_(Math.max(0, grossAmount - suppliedVat));
    var recoverablePercent = data.recoverablePercent === '' || data.recoverablePercent === null || data.recoverablePercent === undefined ? '' : Math.min(100, numericValue_(data.recoverablePercent));
    var recoverableVat = suppliedVat === '' || recoverablePercent === '' ? '' : roundMoney_(suppliedVat * recoverablePercent / 100);
    var billRecord = {
      id: billId,
      supplier: String(data.supplier).trim(),
      supplierTaxNumber: String(data.supplierTaxNumber || '').trim(),
      supplierInvoiceNumber: String(data.supplierInvoiceNumber || '').trim(),
      invoiceDate: data.invoiceDate || '',
      category: data.category || 'أخرى',
      amount: grossAmount,
      subtotalExcludingVat: netAmount,
      vatAmount: suppliedVat,
      totalIncludingVat: grossAmount,
      vatTreatment: treatment,
      amountBasis: 'inclusive',
      recoverablePercent: recoverablePercent,
      recoverableVatAmount: recoverableVat,
      frequency: data.frequency || data.billingCycle || 'مرة واحدة',
      dueDate: data.dueDate || '',
      status: data.status || 'قيد الانتظار',
      isTaxable: treatment === 'standard' || treatment === 'zero_rated',
      fileUrl: String(data.fileUrl || (currentBill && currentBill.fileUrl) || ''),
      documentStatus: currentBill ? 'received' : 'received',
      archived: false,
      createdAt: currentBill ? currentBill.createdAt : new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    writeRecord_(billSheet, billColumns, billRecord);
    appendBillingAudit_({ email: data._actorEmail || 'unknown' }, 'SAVE_INCOMING_BILL', billId, 'Received bill');
    return jsonResponse_({ ok: true, record: billRecord });
  }

  else if (data.action === 'updateIncomingBillPaymentStatus') {
    var billPaymentSheet = ss.getSheetByName('IncomingBills');
    if (!billPaymentSheet) return jsonResponse_({ ok: false, error: 'لم يتم العثور على الفاتورة الواردة.' });
    var billPaymentColumns = ensureHeaders_(billPaymentSheet, ['id', 'supplier', 'category', 'amount', 'frequency', 'dueDate', 'status', 'isTaxable', 'fileUrl', 'documentStatus', 'updatedAt']);
    var billPaymentRecord = readRecord_(billPaymentSheet, billPaymentColumns, String(data.id || ''));
    var allowedBillStatuses = ['قيد الانتظار', 'مسددة', 'مسودة'];
    if (!billPaymentRecord || billPaymentRecord.archived === true || String(billPaymentRecord.documentStatus || 'legacy') === 'legacy' || allowedBillStatuses.indexOf(String(data.status || '')) < 0) {
      return jsonResponse_({ ok: false, error: 'لا يمكن تغيير حالة سداد الفاتورة الواردة.' });
    }
    writeRecord_(billPaymentSheet, billPaymentColumns, { id: billPaymentRecord.id, status: data.status, updatedAt: new Date().toISOString() });
    appendBillingAudit_({ email: data._actorEmail || 'unknown' }, 'UPDATE_INCOMING_PAYMENT', billPaymentRecord.id, String(data.status));
    return jsonResponse_({ ok: true });
  }

  else if (data.action === 'updateIncomingBillReviewStatus') {
    var reviewSheet = ss.getSheetByName('IncomingBills');
    if (!reviewSheet) return jsonResponse_({ ok: false, error: 'لم يتم العثور على الفاتورة الواردة.' });
    var reviewColumns = ensureHeaders_(reviewSheet, ['id', 'supplier', 'category', 'amount', 'frequency', 'dueDate', 'status', 'isTaxable', 'fileUrl', 'documentStatus', 'updatedAt']);
    var reviewRecord = readRecord_(reviewSheet, reviewColumns, String(data.id || ''));
    var allowedReviewStates = ['received', 'verified', 'rejected'];
    if (!reviewRecord || reviewRecord.archived === true || allowedReviewStates.indexOf(String(data.documentStatus || '')) < 0) {
      return jsonResponse_({ ok: false, error: 'حالة المراجعة غير صالحة.' });
    }
    var currentReviewState = String(reviewRecord.documentStatus || 'legacy');
    var requestedReviewState = String(data.documentStatus || '');
    if (currentReviewState === 'legacy' || (currentReviewState === 'verified' && requestedReviewState !== 'verified') ||
        (currentReviewState === 'rejected' && requestedReviewState === 'verified')) {
      return jsonResponse_({ ok: false, error: 'لا يمكن تغيير حالة مراجعة هذا السجل. أعِد السجل المرفوض إلى مستلم أولاً.' });
    }
    if (requestedReviewState === 'verified') {
      var attachedUrl = String(reviewRecord.fileUrl || '').trim();
      var supplierInvoiceNumber = String(reviewRecord.supplierInvoiceNumber || '').trim();
      var invoiceDate = String(reviewRecord.invoiceDate || '').trim();
      var recordedVat = numericValue_(reviewRecord.vatAmount);
      var recordedTreatment = String(reviewRecord.vatTreatment || 'unknown');
      if (!attachedUrl || !supplierInvoiceNumber || !invoiceDate || (recordedVat > 0 && recordedTreatment === 'unknown')) {
        return jsonResponse_({ ok: false, error: 'أرفق المستند وأكمل رقم الفاتورة وتاريخها والمعاملة الضريبية قبل تأكيد المراجعة.' });
      }
    }
    writeRecord_(reviewSheet, reviewColumns, { id: reviewRecord.id, documentStatus: data.documentStatus, updatedAt: new Date().toISOString() });
    appendBillingAudit_({ email: data._actorEmail || 'unknown' }, 'REVIEW_INCOMING_BILL', reviewRecord.id, String(data.documentStatus));
    return jsonResponse_({ ok: true });
  }

  else if (data.action === 'updateIncomingBillFile') {
    var fileSheet = ss.getSheetByName('IncomingBills');
    if (!fileSheet) return jsonResponse_({ ok: false, error: 'لم يتم العثور على الفاتورة الواردة.' });
    var fileColumns = ensureHeaders_(fileSheet, ['id', 'supplier', 'category', 'amount', 'frequency', 'dueDate', 'status', 'isTaxable', 'fileUrl', 'updatedAt']);
    var fileRecord = readRecord_(fileSheet, fileColumns, String(data.id || ''));
    if (!fileRecord || fileRecord.archived === true || !String(data.fileUrl || '').trim()) return jsonResponse_({ ok: false, error: 'تعذر ربط المرفق بالفاتورة.' });
    writeRecord_(fileSheet, fileColumns, { id: fileRecord.id, fileUrl: String(data.fileUrl), updatedAt: new Date().toISOString() });
    appendBillingAudit_({ email: data._actorEmail || 'unknown' }, 'ATTACH_INCOMING_BILL', fileRecord.id, 'File attached');
    return jsonResponse_({ ok: true });
  }

  // 👇 بداية كود الحذف الجديد الخاص بالوارد، المصروفات، والصادر 👇

  else if (data.action === 'deleteIncomingBill') {
    var sheet = ss.getSheetByName('IncomingBills');
    if (!sheet) return jsonResponse_({ ok: false, error: 'لم يتم العثور على الفاتورة الواردة.' });
    var columns = ensureHeaders_(sheet, ['id', 'supplier', 'category', 'amount', 'frequency', 'dueDate', 'status', 'isTaxable', 'fileUrl', 'documentStatus', 'archived', 'updatedAt']);
    var bill = readRecord_(sheet, columns, String(data.id || ''));
    if (!bill || bill.archived === true) return jsonResponse_({ ok: false, error: 'لم يتم العثور على سجل فعال.' });
    var billDocumentStatus = String(bill.documentStatus || 'legacy');
    if (billDocumentStatus === 'legacy' || billDocumentStatus === 'verified') {
      return jsonResponse_({ ok: false, error: 'لا يمكن أرشفة سجل قديم أو فاتورة تمت مراجعتها.' });
    }
    writeRecord_(sheet, columns, { id: bill.id, archived: true, updatedAt: new Date().toISOString() });
    appendBillingAudit_({ email: data._actorEmail || 'unknown' }, 'ARCHIVE_INCOMING_BILL', bill.id, 'Archived, retained in ledger');
    return jsonResponse_({ ok: true });
  }

  else if (data.action === 'deleteExpense') {
    // يحذف المصروف المرتبط من شيت المصروفات أياً كان اسمه (ExpensesSheet أو Expenses)
    var sheet = ss.getSheetByName('ExpensesSheet'); 
    if (!sheet) sheet = ss.getSheetByName('Expenses');
    if (sheet) {
      var rows = sheet.getDataRange().getValues();
      for (var i = 1; i < rows.length; i++) {
        if (String(rows[i][0]) === String(data.id)) {
          sheet.deleteRow(i + 1);
          break;
        }
      }
    }
  }

  else if (data.action === 'deleteInvoice') {
    var sheet = ss.getSheetByName('Invoices');
    if (!sheet) return jsonResponse_({ ok: false, error: 'لم يتم العثور على الفاتورة.' });
    var columns = ensureHeaders_(sheet, ['id', 'number', 'client', 'amount', 'status', 'dueDate', 'isExternal', 'fileUrl', 'discount', 'items', 'documentStatus', 'archived', 'updatedAt']);
    var invoice = readRecord_(sheet, columns, String(data.id || ''));
    if (!invoice || String(invoice.documentStatus || 'legacy') !== 'draft') {
      return jsonResponse_({ ok: false, error: 'لا يمكن حذف فاتورة صادرة أو سجل قديم. الفاتورة المعتمدة تبقى في السجل.' });
    }
    writeRecord_(sheet, columns, { id: invoice.id, documentStatus: 'voided', archived: true, updatedAt: new Date().toISOString() });
    appendBillingAudit_({ email: data._actorEmail || 'unknown' }, 'VOID_INVOICE_DRAFT', invoice.id, 'Draft voided, retained in ledger');
    return jsonResponse_({ ok: true });
  }

  else if (data.action === 'saveClientContract') {
    var sheet = ss.getSheetByName('client_contracts');
    if (!sheet) {
      sheet = ss.insertSheet('client_contracts');
      sheet.appendRow(['id', 'title', 'party', 'type', 'value', 'fileName', 'fileUrl', 'date']);
    }
    var rows = sheet.getDataRange().getValues();
    var rowIndex = -1;
    for (var i = 1; i < rows.length; i++) {
      if (String(rows[i][0]) === String(data.id)) { rowIndex = i + 1; break; }
    }
    var rowData = [data.id, data.title || '', data.party || '', data.type || 'عميل', data.value || '', data.fileName || '', data.fileUrl || '', data.date || new Date()];
    if (rowIndex > -1) { sheet.getRange(rowIndex, 1, 1, rowData.length).setValues([rowData]); } 
    else { sheet.appendRow(rowData); }
  }

  else if (data.action === 'saveEmployeeContract') {
    var sheet = ss.getSheetByName('employee_contracts');
    if (!sheet) {
      sheet = ss.insertSheet('employee_contracts');
      sheet.appendRow(['id', 'title', 'party', 'type', 'value', 'fileName', 'fileUrl', 'date']);
    }
    var rows = sheet.getDataRange().getValues();
    var rowIndex = -1;
    for (var i = 1; i < rows.length; i++) {
      if (String(rows[i][0]) === String(data.id)) { rowIndex = i + 1; break; }
    }
    var rowData = [data.id, data.title || '', data.party || '', data.type || 'موظف', data.value || '', data.fileName || '', data.fileUrl || '', data.date || new Date()];
    if (rowIndex > -1) { sheet.getRange(rowIndex, 1, 1, rowData.length).setValues([rowData]); } 
    else { sheet.appendRow(rowData); }
  }

  else if (data.action === 'saveFreelancerContract') {
    var sheet = ss.getSheetByName('freelancer_contracts');
    if (!sheet) {
      sheet = ss.insertSheet('freelancer_contracts');
      sheet.appendRow(['id', 'freelancerName', 'projectTask', 'amount', 'duration', 'fileUrl', 'date']);
    }
    var rows = sheet.getDataRange().getValues();
    var rowIndex = -1;
    for (var i = 1; i < rows.length; i++) {
      if (String(rows[i][0]) === String(data.id)) { rowIndex = i + 1; break; }
    }
    var rowData = [data.id, data.freelancerName || '', data.projectTask || '', data.amount || 0, data.duration || '', data.fileUrl || '', data.date || new Date()];
    if (rowIndex > -1) { sheet.getRange(rowIndex, 1, 1, rowData.length).setValues([rowData]); } 
    else { sheet.appendRow(rowData); }
  }

  else if (data.action === 'saveGeneralDocument') {
    var sheet = ss.getSheetByName('general_documents');
    if (!sheet) {
      sheet = ss.insertSheet('general_documents');
      sheet.appendRow(['id', 'title', 'party', 'type', 'value', 'fileName', 'fileUrl', 'date']);
    }
    var rows = sheet.getDataRange().getValues();
    var rowIndex = -1;
    for (var i = 1; i < rows.length; i++) {
      if (String(rows[i][0]) === String(data.id)) { rowIndex = i + 1; break; }
    }
    var rowData = [data.id, data.title || '', data.party || '', data.type || 'عام', data.value || '', data.fileName || '', data.fileUrl || '', data.date || new Date()];
    if (rowIndex > -1) { sheet.getRange(rowIndex, 1, 1, rowData.length).setValues([rowData]); } 
    else { sheet.appendRow(rowData); }
  }

  else if (data.action === 'saveCoupon') {
    var couponSheet = ss.getSheetByName('Coupons');
    if (!couponSheet) {
      couponSheet = ss.insertSheet('Coupons');
      couponSheet.appendRow(['Code', 'DiscountPercentage', 'Active']);
    }
    var rows = couponSheet.getDataRange().getValues();
    var rowIndex = -1;
    var targetCode = String(data.code || '').trim().toLowerCase();
    
    for (var i = 1; i < rows.length; i++) {
      if (String(rows[i][0]).trim().toLowerCase() === targetCode) {
        rowIndex = i + 1;
        break;
      }
    }
    
    var rowData = [
      data.code || '',
      data.discount || '',
      data.active !== undefined ? data.active : true
    ];
    
    if (rowIndex > -1) {
      couponSheet.getRange(rowIndex, 1, 1, rowData.length).setValues([rowData]);
    } else {
      couponSheet.appendRow(rowData);
    }
  }

  else if (data.action === 'saveMarketingSocial') {
    var sheet = ss.getSheetByName('MarketingSocial');
    if (!sheet) {
      sheet = ss.insertSheet('MarketingSocial');
      sheet.appendRow(['id', 'platform', 'postType', 'postTitle', 'caption', 'date', 'mediaUrl', 'status', 'updatedBy']);
    }
    var rows = sheet.getDataRange().getValues();
    var rowIndex = -1;
    for (var i = 1; i < rows.length; i++) {
      if (String(rows[i][0]) === String(data.id)) {
        rowIndex = i + 1;
        break;
      }
    }
    var rowData = [
      data.id || ('SOC-' + Date.now()),
      data.platform || '',
      data.postType || '',
      data.postTitle || '',
      data.caption || '',
      data.date || '',
      data.mediaUrl || '',
      data.status || 'مجدول',
      data.updatedBy || 'النظام'
    ];
    if (rowIndex > -1) {
      sheet.getRange(rowIndex, 1, 1, rowData.length).setValues([rowData]);
    } else {
      sheet.appendRow(rowData);
    }
  }
  else if (data.action === 'deleteMarketingSocial') {
    var sheet = ss.getSheetByName('MarketingSocial');
    if (sheet) {
      var rows = sheet.getDataRange().getValues();
      var targetId = String(data.id || '').trim();
      for (var i = 1; i < rows.length; i++) {
        if (String(rows[i][0]).trim() === targetId) {
          sheet.deleteRow(i + 1);
          break;
        }
      }
    }
  }

 else if (data.action === 'saveQuote') {
    var sheet = ss.getSheetByName('Quotes');
    if (!sheet) {
      sheet = ss.insertSheet('Quotes');
      sheet.appendRow(['id', 'client', 'clientTaxNumber', 'serviceType', 'amount', 'vat', 'total', 'terms', 'fileUrl', 'date', 'discount', 'items']);
    } else {
      // التحقق والتأكد من إضافة عناوين الأعمدة الجديدة (discount و items) إن لم تكن موجودة في الصف الأول
      var headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
      if (headers.length < 12) {
        sheet.getRange(1, 11).setValue('discount');
        sheet.getRange(1, 12).setValue('items');
      }
    }

    var rows = sheet.getDataRange().getValues();
    var rowIndex = -1;
    for (var i = 1; i < rows.length; i++) {
      if (String(rows[i][0]) === String(data.id)) { 
        rowIndex = i + 1; 
        break; 
      }
    }

    // تجميع الـ 12 عموداً بالترتيب الدقيق
    var rowData = [
      data.id || '',                                       // 0: id
      data.client || '',                                   // 1: client
      data.clientTaxNumber || '',                        // 2: clientTaxNumber
      data.serviceType || 'خدمة متعددة البنود',             // 3: serviceType
      data.amount || 0,                                    // 4: amount
      data.vat || 0,                                       // 5: vat
      data.total || 0,                                     // 6: total
      data.terms || '',                                    // 7: terms
      data.fileUrl || '',                                  // 8: fileUrl
      data.date || new Date().toISOString().split('T')[0], // 9: date
      data.discount || 0,                                  // 10: discount (العمود 11)
      data.items || '[]'                                   // 11: items (العمود 12 كـ JSON)
    ];

    if (rowIndex > -1) { 
      sheet.getRange(rowIndex, 1, 1, rowData.length).setValues([rowData]); 
    } else { 
      sheet.appendRow(rowData); 
    }
  }

  // 👇 كود الحذف الخاص بعروض الأسعار 👇
  else if (data.action === 'deleteQuote') {
    var sheet = ss.getSheetByName('Quotes');
    if (sheet) {
      var rows = sheet.getDataRange().getValues();
      for (var i = 1; i < rows.length; i++) {
        if (String(rows[i][0]) === String(data.id)) {
          sheet.deleteRow(i + 1);
          break;
        }
      }
    }
  }
  else if (data.action === 'saveFixedExpense') {
    var sheet = ss.getSheetByName('FixedExpenses');
    if (!sheet) {
      sheet = ss.insertSheet('FixedExpenses');
      sheet.appendRow(['id', 'description', 'category', 'amount', 'billingCycle', 'status', 'responsible', 'date']);
    }
    
    var rows = sheet.getDataRange().getValues();
    var rowIndex = -1;
    for (var i = 1; i < rows.length; i++) {
      if (String(rows[i][0]) === String(data.id)) {
        rowIndex = i + 1;
        break;
      }
    }
    
    var rowData = [
      data.id || ('FIX-' + Date.now()),
      data.description || '',
      data.category || 'أخرى',
      data.amount || 0,
      data.billingCycle || 'شهري',
      data.status || 'قيد الانتظار',
      data.responsible || '',
      data.date || new Date().toISOString().split('T')[0]
    ];
    
    if (rowIndex > -1) {
      sheet.getRange(rowIndex, 1, 1, rowData.length).setValues([rowData]);
    } else {
      sheet.appendRow(rowData);
    }
  }

  else if (data.action === 'deleteFixedExpense') {
    var sheet = ss.getSheetByName('FixedExpenses');
    if (sheet) {
      var rows = sheet.getDataRange().getValues();
      for (var i = 1; i < rows.length; i++) {
        if (String(rows[i][0]) === String(data.id)) {
          sheet.deleteRow(i + 1);
          break;
        }
      }
    }
  }
 return jsonResponse_({ ok: true });
}

function forceEmailAuth() {
  MailApp.sendEmail("kasper2f@gmail.com", "تفعيل الصلاحيات", "تم تفعيل الإيميل بنجاح!");
}

function jsonResponse_(value) {
  return ContentService.createTextOutput(JSON.stringify(value)).setMimeType(ContentService.MimeType.JSON);
}

function headerIndexMap_(headers) {
  var result = {};
  (headers || []).forEach(function (header, index) {
    var key = String(header || '').trim();
    if (key) result[key] = index;
  });
  return result;
}

function isPrivateReadAction_(action) {
  return ['getExpenses', 'getInvestors', 'getInvoices', 'getIncomingBills', 'getCompanyProfile', 'getFreelanceFinance', 'getHR', 'getQuotes', 'getAuditLogs', 'getHRActionLogs'].indexOf(String(action || '')) >= 0;
}

function isProtectedWriteAction_(action) {
  return [
    'saveCompanyProfile', 'addExpense', 'saveInvestor', 'saveInvoice', 'issueInvoice',
    'updateInvoicePaymentStatus', 'updateInvoiceFile', 'deleteInvoice', 'saveIncomingBill', 'saveQuote', 'deleteQuote',
    'updateIncomingBillPaymentStatus', 'updateIncomingBillReviewStatus', 'updateIncomingBillFile', 'deleteIncomingBill',
    'deleteExpense', 'saveFreelanceFinance', 'deleteFreelanceFinance'
  ].indexOf(String(action || '')) >= 0;
}

function canAccessPrivateRead_(role, action) {
  var normalizedRole = String(role || '').toLowerCase();
  if (normalizedRole === 'admin') return true;
  return normalizedRole === 'finance' && [
    'getExpenses', 'getInvestors', 'getInvoices', 'getIncomingBills', 'getCompanyProfile', 'getFreelanceFinance', 'getHR', 'getQuotes'
  ].indexOf(action) >= 0;
}

function canPerformProtectedWrite_(role, action) {
  var normalizedRole = String(role || '').toLowerCase();
  if (normalizedRole === 'admin') return true;
  if (normalizedRole !== 'finance') return false;
  return [
    'addExpense', 'saveInvestor', 'saveInvoice', 'issueInvoice', 'updateInvoicePaymentStatus',
    'updateInvoiceFile', 'deleteInvoice', 'saveIncomingBill', 'updateIncomingBillPaymentStatus',
    'updateIncomingBillReviewStatus', 'updateIncomingBillFile', 'deleteIncomingBill', 'deleteExpense',
    'saveQuote', 'deleteQuote', 'saveFreelanceFinance', 'deleteFreelanceFinance'
  ].indexOf(action) >= 0;
}

function loginAdmin_(email, password) {
  var normalizedEmail = String(email || '').trim().toLowerCase();
  var submittedPassword = String(password || '');
  if (!normalizedEmail || !submittedPassword) return jsonResponse_({ ok: false, error: 'بيانات الدخول غير صحيحة.' });

  var cache = CacheService.getScriptCache();
  var failureKey = 'admin_login_failures_' + sha256_(normalizedEmail);
  var failures = Number(cache.get(failureKey) || 0);
  if (failures >= 5) return jsonResponse_({ ok: false, error: 'محاولات كثيرة. أعد المحاولة بعد 15 دقيقة.' });

  var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Admins');
  if (!sheet || sheet.getLastRow() < 2) return failAdminLogin_(cache, failureKey, failures);
  var rows = sheet.getDataRange().getValues();
  for (var i = 1; i < rows.length; i++) {
    var rowEmail = String(rows[i][0] || '').trim().toLowerCase();
    if (rowEmail !== normalizedEmail) continue;

    var storedPassword = String(rows[i][1] || '');
    var passwordMatches = false;
    if (storedPassword.indexOf('sha256$') === 0) {
      var pieces = storedPassword.split('$');
      passwordMatches = pieces.length === 3 && sha256_(pieces[1] + submittedPassword) === pieces[2];
    } else {
      passwordMatches = storedPassword === submittedPassword || storedPassword.trim() === submittedPassword.trim();
      if (passwordMatches) {
        var salt = Utilities.getUuid().replace(/-/g, '');
        sheet.getRange(i + 1, 2).setValue('sha256$' + salt + '$' + sha256_(salt + submittedPassword));
      }
    }
    if (!passwordMatches) return failAdminLogin_(cache, failureKey, failures);

    var role = String(rows[i][2] || 'admin').trim().toLowerCase();
    if (role !== 'admin' && role !== 'finance') return failAdminLogin_(cache, failureKey, failures);
    cache.remove(failureKey);

    var token = Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, '');
    var user = {
      email: normalizedEmail,
      username: String(rows[i][3] || normalizedEmail.split('@')[0]),
      role: role
    };
    cache.put('admin_session_' + sha256_(token), JSON.stringify(user), 21600);
    return jsonResponse_({ ok: true, session: { token: token, user: user, expiresInSeconds: 21600 } });
  }
  return failAdminLogin_(cache, failureKey, failures);
}

function failAdminLogin_(cache, key, failures) {
  cache.put(key, String(failures + 1), 900);
  return jsonResponse_({ ok: false, error: 'بيانات الدخول غير صحيحة.' });
}

function logoutAdmin_(token) {
  var normalizedToken = String(token || '');
  if (normalizedToken) CacheService.getScriptCache().remove('admin_session_' + sha256_(normalizedToken));
  return jsonResponse_({ ok: true });
}

function getAdminSession_(token) {
  var normalizedToken = String(token || '');
  if (!normalizedToken) return null;
  var stored = CacheService.getScriptCache().get('admin_session_' + sha256_(normalizedToken));
  if (!stored) return null;
  try { return JSON.parse(stored); } catch (error) { return null; }
}

function sha256_(value) {
  var bytes = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(value), Utilities.Charset.UTF_8);
  return bytes.map(function (byte) {
    return ('0' + ((byte + 256) % 256).toString(16)).slice(-2);
  }).join('');
}

function ensureHeaders_(sheet, requiredHeaders) {
  var lastColumn = sheet.getLastColumn();
  if (lastColumn < 1) {
    sheet.getRange(1, 1, 1, requiredHeaders.length).setValues([requiredHeaders]);
    return headerIndexMap_(requiredHeaders);
  }
  var headers = sheet.getRange(1, 1, 1, lastColumn).getValues()[0];
  var index = headerIndexMap_(headers);
  requiredHeaders.forEach(function (name) {
    if (index[name] === undefined) {
      lastColumn += 1;
      sheet.getRange(1, lastColumn).setValue(name);
      index[name] = lastColumn - 1;
    }
  });
  return index;
}

function findRecordRow_(sheet, columns, id) {
  var idColumn = columns.id !== undefined ? columns.id + 1 : 1;
  var lastRow = sheet.getLastRow();
  if (lastRow < 2) return -1;
  var ids = sheet.getRange(2, idColumn, lastRow - 1, 1).getValues();
  for (var i = 0; i < ids.length; i++) if (String(ids[i][0]) === String(id)) return i + 2;
  return -1;
}

function writeRecord_(sheet, columns, record) {
  var rowIndex = findRecordRow_(sheet, columns, record.id);
  var lastColumn = sheet.getLastColumn();
  var values = rowIndex > 0 ? sheet.getRange(rowIndex, 1, 1, lastColumn).getValues()[0] : new Array(lastColumn).fill('');
  Object.keys(record).forEach(function (key) {
    if (columns[key] !== undefined) values[columns[key]] = record[key] === undefined || record[key] === null ? '' : record[key];
  });
  if (rowIndex > 0) sheet.getRange(rowIndex, 1, 1, lastColumn).setValues([values]);
  else {
    sheet.appendRow(values);
    rowIndex = sheet.getLastRow();
  }
  return rowIndex;
}

function readRecord_(sheet, columns, id) {
  var rowIndex = findRecordRow_(sheet, columns, id);
  if (rowIndex < 0) return null;
  var values = sheet.getRange(rowIndex, 1, 1, sheet.getLastColumn()).getValues()[0];
  var record = {};
  Object.keys(columns).forEach(function (key) { record[key] = values[columns[key]]; });
  record._rowIndex = rowIndex;
  return record;
}

function roundMoney_(value) {
  return Math.round((Number(value) + Number.EPSILON) * 100) / 100;
}

function numericValue_(value) {
  var parsed = Number(String(value === undefined || value === null ? '' : value).replace(/,/g, '').replace(/[^0-9.-]/g, ''));
  return isFinite(parsed) ? Math.max(0, parsed) : 0;
}

function parseItems_(value) {
  if (Array.isArray(value)) return value;
  try { return JSON.parse(value || '[]'); } catch (error) { return []; }
}

function calculateInvoiceTotals_(items, amountBasis, invoiceDiscountPercent) {
  var discount = Math.min(100, numericValue_(invoiceDiscountPercent)) / 100;
  var lines = items.map(function (item) {
    var quantity = numericValue_(item.quantity);
    var unitPrice = numericValue_(item.unitPrice);
    var lineDiscount = Math.min(100, numericValue_(item.discountPercent)) / 100;
    var treatment = String(item.vatTreatment || 'unknown');
    var rate = treatment === 'standard' ? 0.15 : 0;
    var entered = roundMoney_(quantity * unitPrice * (1 - lineDiscount) * (1 - discount));
    var net = amountBasis === 'inclusive' && rate > 0 ? roundMoney_(entered / (1 + rate)) : entered;
    var tax = treatment === 'unknown' ? 0 : (amountBasis === 'inclusive' && rate > 0 ? roundMoney_(entered - net) : roundMoney_(net * rate));
    return {
      serviceName: String(item.serviceName || ''),
      description: String(item.description || ''),
      quantity: quantity,
      unitPrice: unitPrice,
      discountPercent: lineDiscount * 100,
      vatTreatment: treatment,
      subtotalExcludingVat: net,
      vatAmount: tax,
      totalIncludingVat: roundMoney_(net + tax)
    };
  });
  return {
    subtotalExcludingVat: roundMoney_(lines.reduce(function (sum, line) { return sum + line.subtotalExcludingVat; }, 0)),
    vatAmount: roundMoney_(lines.reduce(function (sum, line) { return sum + line.vatAmount; }, 0)),
    totalIncludingVat: roundMoney_(lines.reduce(function (sum, line) { return sum + line.totalIncludingVat; }, 0)),
    lines: lines
  };
}

function nextInvoiceNumber_(sheet, columns) {
  var year = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy');
  var prefix = 'INV-' + year + '-';
  var propertyKey = 'invoice_sequence_' + year;
  var properties = PropertiesService.getScriptProperties();
  var next = Number(properties.getProperty(propertyKey) || 0);
  var lastRow = sheet.getLastRow();
  if (lastRow > 1 && columns.number !== undefined) {
    var numbers = sheet.getRange(2, columns.number + 1, lastRow - 1, 1).getValues();
    numbers.forEach(function (entry) {
      var number = String(entry[0] || '');
      if (number.indexOf(prefix) === 0) next = Math.max(next, Number(number.slice(prefix.length)) || 0);
    });
  }
  next += 1;
  properties.setProperty(propertyKey, String(next));
  return prefix + String(next).padStart(6, '0');
}

function appendBillingAudit_(session, action, target, details) {
  var spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = spreadsheet.getSheetByName('AuditLogs');
  if (!sheet) {
    sheet = spreadsheet.insertSheet('AuditLogs');
    sheet.appendRow(['Timestamp', 'UserEmail', 'Username', 'Action', 'Target', 'Details']);
  }
  sheet.appendRow([new Date(), session.email, session.username || session.email, action, target, details || '']);
}
