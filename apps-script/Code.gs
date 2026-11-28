function doGet(e) {
  var action = e.parameter.action;
  if (action === 'getAdmins') {
    return jsonResponse_({ ok: false, error: 'Direct admin-list access is disabled.' });
  }
  var readPermission = permissionForReadAction_(action);
  if (readPermission) {
    var session = getAdminSession_(e.parameter.authToken || '');
    if (!session || !canUserPerformPermission_(session.email, readPermission.department, readPermission.resource, readPermission.action)) {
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
        data.push({ employeeId: rows[i][0], name: rows[i][1], position: rows[i][2], email: rows[i][8], username: rows[i][9], status: rows[i][10], joinDate: rows[i][11] });
      }
    }
  }

  else if (action === 'getPayroll') {
    var sheet = ss.getSheetByName('HR_Payroll');
    if (sheet) {
      var rows = sheet.getDataRange().getValues();
      for (var i = 1; i < rows.length; i++) {
        data.push({ employeeId: rows[i][0], name: rows[i][1], position: rows[i][2], salary: rows[i][3], projectBonus: rows[i][4], netSalary: rows[i][5], billingCycle: rows[i][6], dueDate: rows[i][7], email: rows[i][8], username: rows[i][9], status: rows[i][10], joinDate: rows[i][11] });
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
  if (data.action === 'getPermissionContext' || data.action === 'getAccessControlData') {
    var contextSession = getAdminSession_(data.authToken);
    if (!contextSession) return jsonResponse_({ ok: false, error: 'الجلسة غير صالحة.' });
    return data.action === 'getPermissionContext' ? getPermissionContextResponse_(contextSession) : accessControlData_(contextSession);
  }
  if (data.action === 'saveUserPermission' || data.action === 'saveUser' || data.action === 'saveRole' || data.action === 'saveRolePermission') {
    var managementSession = getAdminSession_(data.authToken);
    if (!managementSession) return jsonResponse_({ ok: false, error: 'الجلسة غير صالحة.' });
    if (data.action === 'saveUserPermission') return saveUserPermission_(managementSession, data);
    if (data.action === 'saveUser') return saveUser_(managementSession, data);
    if (data.action === 'saveRole') return saveRole_(managementSession, data);
    return saveRolePermission_(managementSession, data);
  }
  if (data.action === 'getPrivateSheet') {
    var readerSession = getAdminSession_(data.authToken);
    var resource = String(data.resource || '');
    var readPermission = permissionForReadAction_(resource);
    if (!readerSession || !readPermission || !canUserPerformPermission_(readerSession.email, readPermission.department, readPermission.resource, readPermission.action)) {
      return jsonResponse_({ ok: false, error: 'غير مصرح. سجّل الدخول مجددًا.' });
    }
    var output = doGet({ parameter: { action: resource, authToken: data.authToken } });
    var privateData = JSON.parse(output.getContent());
    if (privateData && privateData.ok === false) return jsonResponse_(privateData);
    return jsonResponse_({ ok: true, data: privateData });
  }

  var requiredWritePermission = permissionForWriteAction_(data.action, data);
  if (requiredWritePermission) {
    var writeSession = getAdminSession_(data.authToken);
    if (!writeSession || !canUserPerformPermission_(writeSession.email, requiredWritePermission.department, requiredWritePermission.resource, requiredWritePermission.action)) {
      return jsonResponse_({ ok: false, error: 'غير مصرح. سجّل الدخول مجددًا.' });
    }
    var permissionChecks = [requiredWritePermission].concat(requiredWritePermission.additionalPermissions || []);
    var hasAllWritePermissions = permissionChecks.every(function (permission) { return canUserPerformPermission_(writeSession.email, permission.department, permission.resource, permission.action); });
    if (!hasAllWritePermissions) return jsonResponse_({ ok: false, error: 'غير مصرح. سجّل الدخول مجددًا.' });
    data._actorEmail = writeSession.email;
    data.lastContactedBy = writeSession.email;
  }

  var ss = SpreadsheetApp.getActiveSpreadsheet();
  
  if (data.action === 'saveFCMToken') {
    var fcmToken = String(data.token || '').trim();
    if (!fcmToken) return jsonResponse_({ ok: false, error: 'رمز الإشعار غير صالح.' });
    var fcmSheet = ss.getSheetByName('FCMTokens');
    if (!fcmSheet) fcmSheet = ss.insertSheet('FCMTokens');
    var fcmColumns = ensureHeaders_(fcmSheet, ['email', 'token', 'timestamp']);
    var fcmRow = findRowByValue_(fcmSheet, 'email', data._actorEmail);
    var fcmValues = fcmRow > 0 ? fcmSheet.getRange(fcmRow, 1, 1, fcmSheet.getLastColumn()).getValues()[0] : new Array(fcmSheet.getLastColumn()).fill('');
    fcmValues[fcmColumns.email] = data._actorEmail;
    fcmValues[fcmColumns.token] = fcmToken;
    fcmValues[fcmColumns.timestamp] = new Date();
    if (fcmRow > 0) fcmSheet.getRange(fcmRow, 1, 1, fcmSheet.getLastColumn()).setValues([fcmValues]);
    else fcmSheet.appendRow(fcmValues);
    return jsonResponse_({ ok: true });
  }
  if (data.type === 'AUDIT_LOG') {
    var auditSession = getAdminSession_(data.authToken);
    if (!auditSession) return jsonResponse_({ ok: false, error: 'الجلسة غير صالحة.' });
    return safeAuditLog_(auditSession, data);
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
        'النظام', data.notes || 'لا توجد ملاحظات سابقة'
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

  else if (data.action === 'addHR' || data.action === 'savePayrollEntry') {
    var hrSheet = ss.getSheetByName('HR_Payroll');
    if (hrSheet) {
      var hrId = data.id || new Date().getTime();
      var hrRowIndex = -1;
      var hrRows = hrSheet.getDataRange().getValues();
      for (var hrIndex = 1; hrIndex < hrRows.length; hrIndex++) {
        if (String(hrRows[hrIndex][0]) === String(hrId)) { hrRowIndex = hrIndex + 1; break; }
      }
      var hrValues = hrRowIndex > 0
        ? hrSheet.getRange(hrRowIndex, 1, 1, Math.max(12, hrSheet.getLastColumn())).getValues()[0]
        : new Array(Math.max(12, hrSheet.getLastColumn())).fill('');
      hrValues[0] = hrId;
      if (data.action === 'addHR' && hrRowIndex > 0) {
        hrValues[1] = data.name || '';
        hrValues[2] = data.role || '';
        hrValues[8] = data.email || '';
        hrValues[9] = data.username || '';
      } else if (data.action === 'savePayrollEntry' && hrRowIndex > 0) {
        hrValues[3] = data.salary || 0;
        hrValues[4] = data.projectBonus || 0;
        hrValues[5] = data.netSalary || 0;
        hrValues[6] = data.billingCycle || 'شهري';
        hrValues[7] = data.dueDate || '';
      } else {
        hrValues[1] = data.name || '';
        hrValues[2] = data.role || '';
        hrValues[3] = data.salary || 0;
        hrValues[4] = data.projectBonus || 0;
        hrValues[5] = data.netSalary || 0;
        hrValues[6] = data.billingCycle || 'شهري';
        hrValues[7] = data.dueDate || '';
        hrValues[8] = data.email || '';
        hrValues[9] = data.username || '';
        hrValues[10] = data.status || 'نشط ومتواجد بالخدمة';
      }
      hrValues[11] = new Date();
      if (hrRowIndex > 0) hrSheet.getRange(hrRowIndex, 1, 1, hrValues.length).setValues([hrValues]);
      else hrSheet.appendRow(hrValues);
    }
  }

  else if (data.action === 'deletePayrollEntry') {
    var payrollSheet = ss.getSheetByName('HR_Payroll');
    if (!payrollSheet) return jsonResponse_({ ok: false, error: 'لم يتم العثور على سجل الرواتب.' });
    var payrollRows = payrollSheet.getDataRange().getValues();
    for (var payrollIndex = 1; payrollIndex < payrollRows.length; payrollIndex++) {
      if (String(payrollRows[payrollIndex][0]) === String(data.id || '')) {
        payrollSheet.deleteRow(payrollIndex + 1);
        safeAuditLog_(writeSession, { action: 'DELETE_PAYROLL_RECORD', target: String(data.id || ''), details: 'تم حذف سجل رواتب' });
        return jsonResponse_({ ok: true });
      }
    }
    return jsonResponse_({ ok: false, error: 'لم يتم العثور على سجل الرواتب.' });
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
  else if (data.action === 'deleteHRAction') {
    var hrActionSheet = ss.getSheetByName('hr_actions');
    if (!hrActionSheet) return jsonResponse_({ ok: false, error: 'لم يتم العثور على السجل.' });
    var rows = hrActionSheet.getDataRange().getValues();
    var requestedActionId = String(data.actionId || '');
    for (var i = 1; i < rows.length; i++) {
      if (String(rows[i][0]) === requestedActionId) {
        hrActionSheet.deleteRow(i + 1);
        return jsonResponse_({ ok: true });
      }
    }
    return jsonResponse_({ ok: false, error: 'لم يتم العثور على السجل.' });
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
    var preservedPayoutStatus = rowIndex > 0 ? rows[rowIndex - 1][5] : 'جاهز للصرف';
    var rowData = [
      data.investorId,
      data.name || '',
      data.ownershipPercentage || 0,
      data.investedAmount || 0,
      data.payoutCycle || 'ربع سنوي',
      preservedPayoutStatus || 'جاهز للصرف',
      data.notes || '-'
    ];
    if (rowIndex > -1) {
      invSheet.getRange(rowIndex, 1, 1, rowData.length).setValues([rowData]);
    } else {
      invSheet.appendRow(rowData);
    }
  }

  else if (data.action === 'updateInvestorPayoutStatus') {
    var payoutSheet = ss.getSheetByName('Investors');
    var allowedPayoutStatuses = ['جاهز للصرف', 'تم التحويل', 'معلق / إعادة استثمار'];
    var requestedPayoutStatus = String(data.payoutStatus || '');
    if (!payoutSheet || allowedPayoutStatuses.indexOf(requestedPayoutStatus) < 0) return jsonResponse_({ ok: false, error: 'حالة الصرف غير صالحة.' });
    var payoutRows = payoutSheet.getDataRange().getValues();
    for (var payoutIndex = 1; payoutIndex < payoutRows.length; payoutIndex++) {
      if (String(payoutRows[payoutIndex][0]) === String(data.investorId || '')) {
        payoutSheet.getRange(payoutIndex + 1, 6).setValue(requestedPayoutStatus);
        safeAuditLog_(writeSession, { action: 'UPDATE_INVESTOR_PAYOUT_STATUS', target: String(data.investorId), details: requestedPayoutStatus });
        return jsonResponse_({ ok: true });
      }
    }
    return jsonResponse_({ ok: false, error: 'لم يتم العثور على المستثمر.' });
  }

  else if (data.action === 'deleteInvestor') {
    var deleteInvestorSheet = ss.getSheetByName('Investors');
    if (!deleteInvestorSheet) return jsonResponse_({ ok: false, error: 'لم يتم العثور على المستثمر.' });
    var deleteInvestorRows = deleteInvestorSheet.getDataRange().getValues();
    for (var deleteInvestorIndex = 1; deleteInvestorIndex < deleteInvestorRows.length; deleteInvestorIndex++) {
      if (String(deleteInvestorRows[deleteInvestorIndex][0]) === String(data.investorId || '')) {
        deleteInvestorSheet.deleteRow(deleteInvestorIndex + 1);
        safeAuditLog_(writeSession, { action: 'DELETE_INVESTOR', target: String(data.investorId), details: 'تم حذف سجل المستثمر' });
        return jsonResponse_({ ok: true });
      }
    }
    return jsonResponse_({ ok: false, error: 'لم يتم العثور على المستثمر.' });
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

// Permission checks are implemented in the centralized permission engine below.

function loginAdmin_(email, password) {
  ensurePermissionSchema_();
  var normalizedEmail = String(email || '').trim().toLowerCase();
  var submittedPassword = String(password || '');
  if (!normalizedEmail || !submittedPassword) return jsonResponse_({ ok: false, error: 'بيانات الدخول غير صحيحة.' });
  var cache = CacheService.getScriptCache();
  var failureKey = 'admin_login_failures_' + sha256_(normalizedEmail);
  var failures = Number(cache.get(failureKey) || 0);
  if (failures >= 5) return jsonResponse_({ ok: false, error: 'محاولات كثيرة. أعد المحاولة بعد 15 دقيقة.' });

  var user = getPermissionUser_(normalizedEmail);
  if (!user || !user.active) return failAdminLogin_(cache, failureKey, failures);
  var passwordMatches = false;
  if (user.passwordHash) {
    passwordMatches = verifyPasswordHash_(user.passwordHash, submittedPassword);
  } else {
    var legacySheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Admins');
    if (legacySheet && legacySheet.getLastRow() > 1) {
      var legacyRows = legacySheet.getDataRange().getValues();
      for (var i = 1; i < legacyRows.length; i++) {
        if (String(legacyRows[i][0] || '').trim().toLowerCase() !== normalizedEmail) continue;
        var storedPassword = String(legacyRows[i][1] || '');
        if (isStoredPasswordHash_(storedPassword)) passwordMatches = verifyPasswordHash_(storedPassword, submittedPassword);
        else passwordMatches = storedPassword === submittedPassword || storedPassword.trim() === submittedPassword.trim();
        if (passwordMatches) {
          var upgradedHash = makePasswordHash_(submittedPassword);
          storeUserPasswordHash_(user, normalizedEmail, upgradedHash);
          user.passwordHash = upgradedHash;
        }
        break;
      }
    }
  }
  if (!passwordMatches) return failAdminLogin_(cache, failureKey, failures);
  if (!isCurrentPasswordHash_(user.passwordHash)) {
    var currentPasswordHash = makePasswordHash_(submittedPassword);
    storeUserPasswordHash_(user, normalizedEmail, currentPasswordHash);
    user.passwordHash = currentPasswordHash;
  }
  cache.remove(failureKey);
  var token = Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, '');
  cache.put('admin_session_' + sha256_(token), JSON.stringify({ email: normalizedEmail }), 21600);
  return jsonResponse_({ ok: true, session: { token: token, user: permissionContextForUser_(user), expiresInSeconds: 21600 } });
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
  var cache = CacheService.getScriptCache();
  var stored = cache.get('admin_session_' + sha256_(normalizedToken));
  if (!stored) return null;
  try {
    var cachedSession = JSON.parse(stored);
    var user = getPermissionUser_(cachedSession.email);
    if (!user || !user.active) {
      cache.remove('admin_session_' + sha256_(normalizedToken));
      return null;
    }
    return { email: user.email, role: user.roleId, isSuperAdmin: user.isSuperAdmin };
  } catch (error) { return null; }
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


var PERMISSION_ACTIONS_ = ['view', 'create', 'edit', 'delete', 'approve', 'export', 'manage'];
var PERMISSION_SCHEMA_READY_ = false;
var PERMISSION_DATA_CACHE_ = null;

var PERMISSION_CATALOG_ = [
  ['dashboard', 'dashboard'],
  ['crm', 'leads'], ['crm', 'clients'], ['crm', 'orders'],
  ['operations', 'projects'], ['operations', 'tasks'], ['operations', 'freelancers'], ['operations', 'contracts'], ['operations', 'users'],
  ['finance', 'invoices'], ['finance', 'incomingBills'], ['finance', 'expenses'], ['finance', 'fixedExpenses'], ['finance', 'investors'], ['finance', 'freelanceFinance'], ['finance', 'reports'], ['finance', 'users'],
  ['hr', 'employees'], ['hr', 'payroll'], ['hr', 'performance'], ['hr', 'contracts'], ['hr', 'users'],
  ['marketing', 'content'], ['marketing', 'coupons'], ['marketing', 'services'], ['marketing', 'users'],
  ['sales', 'quotes'], ['sales', 'contracts'], ['sales', 'companyProfile'], ['sales', 'users'],
  ['governance', 'auditLogs'], ['governance', 'documents'], ['governance', 'permissions']
];

var READ_PERMISSION_MAP_ = {
  get: ['crm', 'orders', 'view'],
  getCompanyProfile: ['sales', 'companyProfile', 'view'],
  getProjects: ['operations', 'projects', 'view'],
  getTasks: ['operations', 'tasks', 'view'],
  getExpenses: ['finance', 'expenses', 'view'],
  getFixedExpenses: ['finance', 'fixedExpenses', 'view'],
  getHR: ['hr', 'employees', 'view'],
  getPayroll: ['hr', 'payroll', 'view'],
  getInvestors: ['finance', 'investors', 'view'],
  getAuditLogs: ['governance', 'auditLogs', 'view'],
  getHRActionLogs: ['hr', 'performance', 'view'],
  getFreelance: ['operations', 'freelancers', 'view'],
  getFreelanceFinance: ['finance', 'freelanceFinance', 'view'],
  getInvoices: ['finance', 'invoices', 'view'],
  getIncomingBills: ['finance', 'incomingBills', 'view'],
  getClientContracts: ['sales', 'contracts', 'view'],
  getEmployeeContracts: ['hr', 'contracts', 'view'],
  getFreelancerContracts: ['operations', 'contracts', 'view'],
  getGeneralDocuments: ['governance', 'documents', 'view'],
  getMarketingSocial: ['marketing', 'content', 'view'],
  getQuotes: ['sales', 'quotes', 'view']
};

var WRITE_PERMISSION_MAP_ = {
  saveCompanyProfile: ['sales', 'companyProfile', 'edit'],
  saveFCMToken: ['dashboard', 'dashboard', 'view'],
  update: ['crm', 'orders', 'edit'],
  saveProject: ['operations', 'projects', 'upsert', 'projects', 'id'],
  deleteProject: ['operations', 'projects', 'delete'],
  saveTask: ['operations', 'tasks', 'upsert', 'tasks', 'id'],
  deleteTask: ['operations', 'tasks', 'delete'],
  addService: ['marketing', 'services', 'create'],
  updateService: ['marketing', 'services', 'edit'],
  deleteService: ['marketing', 'services', 'delete'],
  addHR: ['hr', 'employees', 'upsert', 'HR_Payroll', 'id'],
  savePayrollEntry: ['hr', 'payroll', 'upsert', 'HR_Payroll', 'id'],
  updateHRStatus: ['hr', 'employees', 'approve'],
  addHRAction: ['hr', 'performance', 'approve'],
  addExcellenceNomination: ['hr', 'performance', 'create'],
  addExpense: ['finance', 'expenses', 'upsert', 'Expenses', 'id'],
  saveInvestor: ['finance', 'investors', 'upsert', 'Investors', 'investorId'],
  updateInvestorPayoutStatus: ['finance', 'investors', 'approve'],
  deleteInvestor: ['finance', 'investors', 'delete'],
  saveFreelance: ['operations', 'freelancers', 'upsert', 'Freelance', 'id'],
  deleteFreelance: ['operations', 'freelancers', 'delete'],
  saveFreelanceFinance: ['finance', 'freelanceFinance', 'upsert', 'freelancefinance', 'id'],
  deleteFreelanceFinance: ['finance', 'freelanceFinance', 'delete'],
  saveInvoice: ['finance', 'invoices', 'upsert', 'Invoices', 'id'],
  issueInvoice: ['finance', 'invoices', 'approve'],
  updateInvoicePaymentStatus: ['finance', 'invoices', 'approve'],
  updateInvoiceFile: ['finance', 'invoices', 'edit'],
  saveIncomingBill: ['finance', 'incomingBills', 'upsert', 'IncomingBills', 'id'],
  updateIncomingBillPaymentStatus: ['finance', 'incomingBills', 'approve'],
  updateIncomingBillReviewStatus: ['finance', 'incomingBills', 'approve'],
  updateIncomingBillFile: ['finance', 'incomingBills', 'edit'],
  deleteIncomingBill: ['finance', 'incomingBills', 'delete'],
  deleteExpense: ['finance', 'expenses', 'delete'],
  deleteInvoice: ['finance', 'invoices', 'delete'],
  saveClientContract: ['sales', 'contracts', 'upsert', 'client_contracts', 'id'],
  saveEmployeeContract: ['hr', 'contracts', 'upsert', 'employee_contracts', 'id'],
  saveFreelancerContract: ['operations', 'contracts', 'upsert', 'freelancer_contracts', 'id'],
  saveGeneralDocument: ['governance', 'documents', 'upsert', 'general_documents', 'id'],
  saveCoupon: ['marketing', 'coupons', 'upsert', 'Coupons', 'Code', 'code'],
  saveMarketingSocial: ['marketing', 'content', 'upsert', 'MarketingSocial', 'id'],
  deleteMarketingSocial: ['marketing', 'content', 'delete'],
  saveQuote: ['sales', 'quotes', 'upsert', 'Quotes', 'id'],
  deleteQuote: ['sales', 'quotes', 'delete'],
  saveFixedExpense: ['finance', 'fixedExpenses', 'upsert', 'FixedExpenses', 'id'],
  deleteFixedExpense: ['finance', 'fixedExpenses', 'delete'],
  deleteHRAction: ['hr', 'performance', 'delete'],
  deletePayrollEntry: ['hr', 'payroll', 'delete']
};

function permissionCatalog_() {
  return PERMISSION_CATALOG_.map(function (entry) {
    return { department: entry[0], resource: entry[1], actions: PERMISSION_ACTIONS_.slice() };
  });
}

function permissionResolution_(roleEffect, overrideEffect, isSuperAdmin) {
  if (isSuperAdmin) return 'ALLOW';
  var override = String(overrideEffect || '').toUpperCase();
  if (override === 'ALLOW' || override === 'DENY') return override;
  return String(roleEffect || '').toUpperCase() === 'ALLOW' ? 'ALLOW' : 'DENY';
}

function canGrantPermission_(actorIsSuperAdmin, hasManagementScope, actorHasPermission, targetIsSuperAdmin, sameUser, effect) {
  if (actorIsSuperAdmin) return true;
  if (!hasManagementScope || targetIsSuperAdmin || sameUser) return false;
  return String(effect || '').toUpperCase() === 'DENY' || actorHasPermission;
}

function isWithinDelegatedScope_(actor, target, hasDepartmentManagePermission) {
  if (!actor || !target || actor.email === target.email || target.isSuperAdmin) return false;
  var users = actor.managedUsers || [];
  var departments = actor.managedDepartments || [];
  var explicitUser = users.map(function (email) { return String(email).toLowerCase(); }).indexOf(String(target.email || '').toLowerCase()) >= 0;
  var departmentScope = departments.indexOf(String(target.department || '')) >= 0 && hasDepartmentManagePermission;
  return explicitUser || departmentScope;
}

function ensurePermissionSchema_() {
  if (PERMISSION_SCHEMA_READY_) return;
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(5000)) throw new Error('Permission schema is being initialized. Retry the request.');
  try {
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var schemas = {
      Users: ['email', 'username', 'roleId', 'department', 'active', 'isSuperAdmin', 'managedDepartments', 'managedUsers', 'passwordHash', 'createdAt', 'updatedAt'],
      Roles: ['roleId', 'name', 'description', 'active', 'isSystem', 'defaultsSeeded', 'createdAt', 'updatedAt'],
      RolePermissions: ['roleId', 'department', 'resource', 'action', 'effect', 'updatedAt'],
      UserPermissions: ['email', 'department', 'resource', 'action', 'effect', 'updatedBy', 'updatedAt'],
      PermissionAuditLogs: ['timestamp', 'actorEmail', 'targetEmail', 'department', 'resource', 'action', 'effect', 'details']
    };
    Object.keys(schemas).forEach(function (name) {
      var sheet = ss.getSheetByName(name);
      if (!sheet) sheet = ss.insertSheet(name);
      ensureHeaders_(sheet, schemas[name]);
    });

    var roles = [
      ['admin', 'مدير النظام', 'حساب نظام قديم؛ لا يمنح صلاحية المدير العام بحد ذاته', true],
      ['finance', 'المالية', 'صلاحيات مالية أساسية', true],
      ['operations_manager', 'مدير العمليات', 'إدارة المشاريع والمهام والمستقلين ضمن التفويض', true],
      ['hr_manager', 'مدير الموارد البشرية', 'إدارة شؤون الموارد البشرية ضمن التفويض', true],
      ['marketing_manager', 'مدير التسويق', 'إدارة المحتوى التسويقي ضمن التفويض', true],
      ['employee', 'موظف', 'صلاحيات أساسية محدودة', true]
    ];
    var roleSheet = ss.getSheetByName('Roles');
    var roleObjects = sheetObjects_(roleSheet);
    roles.forEach(function (role) {
      var existing = roleObjects.filter(function (item) { return item.roleId === role[0]; })[0];
      if (!existing) roleSheet.appendRow([role[0], role[1], role[2], true, role[3], false, new Date(), new Date()]);
    });
    seedRolePermissionDefaults_(ss);
    migrateLegacyAdmins_(ss);
    syncConfiguredSuperAdmin_(ss);
    PERMISSION_DATA_CACHE_ = null;
    PERMISSION_SCHEMA_READY_ = true;
  } finally {
    lock.releaseLock();
  }
}

function seedRolePermissionDefaults_(ss) {
  var sheet = ss.getSheetByName('Roles');
  var rows = sheetObjects_(sheet);
  rows.forEach(function (role) {
    if (String(role.isSystem).toLowerCase() !== 'true' || String(role.defaultsSeeded).toLowerCase() === 'true') return;
    var defaults = defaultRolePermissions_(role.roleId);
    var permissionSheet = ss.getSheetByName('RolePermissions');
    defaults.forEach(function (entry) {
      permissionSheet.appendRow([role.roleId, entry[0], entry[1], entry[2], 'ALLOW', new Date()]);
    });
    var roleRow = findRowByValue_(sheet, 'roleId', role.roleId);
    if (roleRow > 0) sheet.getRange(roleRow, headerIndexMap_(sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0]).defaultsSeeded + 1).setValue(true);
  });
}

function defaultRolePermissions_(roleId) {
  var rows = [];
  function add(department, resource, actions) {
    actions.forEach(function (action) { rows.push([department, resource, action]); });
  }
  var view = ['view'];
  var content = ['view', 'create', 'edit', 'delete', 'export'];
  var finance = ['view', 'create', 'edit', 'delete', 'approve', 'export'];
  if (roleId === 'finance') {
    add('dashboard', 'dashboard', view);
    ['invoices', 'incomingBills', 'expenses', 'fixedExpenses', 'investors', 'freelanceFinance', 'reports'].forEach(function (resource) { add('finance', resource, finance); });
    add('sales', 'quotes', ['view', 'create', 'edit', 'delete', 'approve', 'export']);
    add('sales', 'contracts', ['view', 'create', 'edit', 'export']);
    add('sales', 'companyProfile', ['view', 'edit']);
    add('hr', 'employees', view);
    add('hr', 'payroll', ['view', 'export']);
    add('crm', 'orders', view);
    add('operations', 'projects', view);
    add('governance', 'auditLogs', view);
  } else if (roleId === 'operations_manager') {
    ['projects', 'tasks', 'freelancers', 'contracts'].forEach(function (resource) { add('operations', resource, content.concat(['approve'])); });
    add('operations', 'users', ['view', 'manage']);
    add('crm', 'leads', view);
    add('dashboard', 'dashboard', view);
  } else if (roleId === 'hr_manager') {
    ['employees', 'payroll', 'performance', 'contracts'].forEach(function (resource) { add('hr', resource, content.concat(['approve'])); });
    add('hr', 'users', ['view', 'manage']);
    add('dashboard', 'dashboard', view);
  } else if (roleId === 'marketing_manager') {
    ['content', 'coupons', 'services'].forEach(function (resource) { add('marketing', resource, content); });
    add('marketing', 'users', ['view', 'manage']);
    add('crm', 'leads', view);
    add('dashboard', 'dashboard', view);
  } else if (roleId === 'employee') {
    add('dashboard', 'dashboard', view);
    add('operations', 'tasks', view);
  }
  return rows;
}

function migrateLegacyAdmins_(ss) {
  var legacy = ss.getSheetByName('Admins');
  if (!legacy || legacy.getLastRow() < 2) return;
  var users = ss.getSheetByName('Users');
  var columns = headerIndexMap_(users.getRange(1, 1, 1, users.getLastColumn()).getValues()[0]);
  var rows = legacy.getDataRange().getValues();
  for (var i = 1; i < rows.length; i++) {
    var email = String(rows[i][0] || '').trim().toLowerCase();
    if (!email) continue;
    var rowIndex = findRowByValue_(users, 'email', email);
    var legacyRole = String(rows[i][2] || 'admin').trim().toLowerCase();
    var roleId = legacyRole === 'finance' ? 'finance' : (legacyRole === 'admin' ? 'admin' : 'employee');
    if (rowIndex < 0) {
      var passwordValue = String(rows[i][1] || '');
      var passwordHash = isStoredPasswordHash_(passwordValue) ? passwordValue : (passwordValue ? makePasswordHash_(passwordValue) : '');
      var value = new Array(users.getLastColumn()).fill('');
      value[columns.email] = email;
      value[columns.username] = String(rows[i][3] || email.split('@')[0]);
      value[columns.roleId] = roleId;
      value[columns.department] = roleId === 'finance' ? 'finance' : (roleId === 'admin' ? 'governance' : 'operations');
      value[columns.active] = true;
      value[columns.isSuperAdmin] = isConfiguredSuperAdmin_(email);
      value[columns.managedDepartments] = '[]';
      value[columns.managedUsers] = '[]';
      value[columns.passwordHash] = passwordHash;
      value[columns.createdAt] = new Date();
      value[columns.updatedAt] = new Date();
      users.appendRow(value);
      if (passwordHash && !isStoredPasswordHash_(passwordValue)) legacy.getRange(i + 1, 2).setValue(passwordHash);
    } else {
      var current = users.getRange(rowIndex, 1, 1, users.getLastColumn()).getValues()[0];
      if (!String(current[columns.roleId] || '')) users.getRange(rowIndex, columns.roleId + 1).setValue(roleId);
      if (!String(current[columns.department] || '')) users.getRange(rowIndex, columns.department + 1).setValue(roleId === 'finance' ? 'finance' : (roleId === 'admin' ? 'governance' : 'operations'));
      if (!String(current[columns.passwordHash] || '')) {
        var legacyPassword = String(rows[i][1] || '');
        if (legacyPassword) {
          var upgradedPasswordHash = isStoredPasswordHash_(legacyPassword) ? legacyPassword : makePasswordHash_(legacyPassword);
          users.getRange(rowIndex, columns.passwordHash + 1).setValue(upgradedPasswordHash);
          if (!isStoredPasswordHash_(legacyPassword)) legacy.getRange(i + 1, 2).setValue(upgradedPasswordHash);
        }
      } else {
        var legacyStoredPassword = String(rows[i][1] || '');
        if (legacyStoredPassword && !isStoredPasswordHash_(legacyStoredPassword)) legacy.getRange(i + 1, 2).setValue(current[columns.passwordHash]);
      }
      if (current[columns.active] === '') users.getRange(rowIndex, columns.active + 1).setValue(true);
    }
  }
}

function configuredSuperAdminEmail_() {
  return String(PropertiesService.getScriptProperties().getProperty('NOORCAST_SUPER_ADMIN_EMAIL') || '').trim().toLowerCase();
}

function isConfiguredSuperAdmin_(email) {
  var configuredEmail = configuredSuperAdminEmail_();
  return !!configuredEmail && String(email || '').trim().toLowerCase() === configuredEmail;
}

function syncConfiguredSuperAdmin_(ss) {
  var users = ss.getSheetByName('Users');
  if (!users || users.getLastRow() < 2) return;
  var headers = headerIndexMap_(users.getRange(1, 1, 1, users.getLastColumn()).getValues()[0]);
  if (headers.isSuperAdmin === undefined) return;
  var rows = sheetObjects_(users);
  rows.forEach(function (user, index) {
    var shouldBeSuperAdmin = isConfiguredSuperAdmin_(user.email);
    var currentlySuperAdmin = user.isSuperAdmin === true || String(user.isSuperAdmin).toLowerCase() === 'true';
    if (currentlySuperAdmin !== shouldBeSuperAdmin) users.getRange(index + 2, headers.isSuperAdmin + 1).setValue(shouldBeSuperAdmin);
  });
}

function sheetObjects_(sheet) {
  if (!sheet || sheet.getLastRow() < 2) return [];
  var values = sheet.getDataRange().getValues();
  var headers = values[0].map(function (value) { return String(value || '').trim(); });
  return values.slice(1).map(function (row) {
    var result = {};
    headers.forEach(function (header, index) { if (header) result[header] = row[index]; });
    return result;
  }).filter(function (item) { return Object.keys(item).length > 0; });
}

function findRowByValue_(sheet, columnName, value) {
  if (!sheet || sheet.getLastRow() < 2) return -1;
  var headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
  var index = headerIndexMap_(headers)[columnName];
  if (index === undefined) return -1;
  var values = sheet.getRange(2, index + 1, sheet.getLastRow() - 1, 1).getValues();
  for (var i = 0; i < values.length; i++) {
    if (String(values[i][0] || '').trim().toLowerCase() === String(value || '').trim().toLowerCase()) return i + 2;
  }
  return -1;
}

function parseList_(value) {
  if (Array.isArray(value)) return value;
  try { var parsed = JSON.parse(String(value || '[]')); return Array.isArray(parsed) ? parsed : []; } catch (error) { return []; }
}

function getPermissionUser_(email) {
  ensurePermissionSchema_();
  var object = permissionData_().users.filter(function (item) { return String(item.email || '').trim().toLowerCase() === String(email || '').trim().toLowerCase(); })[0];
  if (!object) return null;
  object = JSON.parse(JSON.stringify(object));
  object.email = String(object.email || '').trim().toLowerCase();
  object.roleId = String(object.roleId || 'employee');
  object.department = String(object.department || 'operations');
  object.username = String(object.username || object.email.split('@')[0]);
  object.isSuperAdmin = String(object.isSuperAdmin).toLowerCase() === 'true' || object.isSuperAdmin === true;
  object.active = object.active === '' || object.active === undefined ? true : !(String(object.active).toLowerCase() === 'false' || object.active === false || String(object.active) === '0');
  object.managedDepartments = parseList_(object.managedDepartments);
  object.managedUsers = parseList_(object.managedUsers).map(function (item) { return String(item).toLowerCase(); });
  return object;
}

function permissionData_() {
  ensurePermissionSchema_();
  if (!PERMISSION_DATA_CACHE_) {
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    PERMISSION_DATA_CACHE_ = {
      users: sheetObjects_(ss.getSheetByName('Users')).map(function (item, index) { item._row = index + 2; return item; }),
      roles: sheetObjects_(ss.getSheetByName('Roles')),
      rolePermissions: sheetObjects_(ss.getSheetByName('RolePermissions')),
      userPermissions: sheetObjects_(ss.getSheetByName('UserPermissions'))
    };
  }
  return PERMISSION_DATA_CACHE_;
}

function getPermissionRows_(sheetName, keyColumn, keyValue) {
  return sheetObjects_(SpreadsheetApp.getActiveSpreadsheet().getSheetByName(sheetName)).filter(function (item) {
    return String(item[keyColumn] || '').trim().toLowerCase() === String(keyValue || '').trim().toLowerCase();
  });
}

function permissionEffect_(user, department, resource, action) {
  if (!user || !user.active) return 'DENY';
  if (user.isSuperAdmin) return 'ALLOW';
  var data = permissionData_();
  var roleRows = data.rolePermissions.filter(function (row) { return String(row.roleId).toLowerCase() === String(user.roleId).toLowerCase(); });
  var userRows = data.userPermissions.filter(function (row) { return String(row.email).toLowerCase() === String(user.email).toLowerCase(); });
  var roleEffect = '';
  var overrideEffect = '';
  roleRows.forEach(function (row) {
    if (row.department === department && row.resource === resource && row.action === action) roleEffect = row.effect;
  });
  userRows.forEach(function (row) {
    if (row.department === department && row.resource === resource && row.action === action) overrideEffect = row.effect;
  });
  return permissionResolution_(roleEffect, overrideEffect, false);
}

function canUserPerformPermission_(email, department, resource, action) {
  var user = getPermissionUser_(email);
  return permissionEffect_(user, department, resource, action) === 'ALLOW';
}

function effectivePermissionsForUser_(user) {
  var result = [];
  PERMISSION_CATALOG_.forEach(function (entry) {
    PERMISSION_ACTIONS_.forEach(function (action) {
      var effect = permissionEffect_(user, entry[0], entry[1], action);
      if (effect === 'ALLOW') result.push({ department: entry[0], resource: entry[1], action: action, effect: effect });
    });
  });
  return result;
}

function permissionContextForUser_(user) {
  return {
    email: user.email,
    username: user.username,
    role: user.roleId,
    roleId: user.roleId,
    department: user.department,
    isSuperAdmin: user.isSuperAdmin,
    managedDepartments: user.managedDepartments,
    managedUsers: user.managedUsers,
    permissions: effectivePermissionsForUser_(user)
  };
}

function permissionForReadAction_(action) {
  var required = READ_PERMISSION_MAP_[String(action || '')];
  return required ? { department: required[0], resource: required[1], action: required[2] } : null;
}

function isPrivateReadAction_(action) {
  return permissionForReadAction_(action) !== null;
}

function permissionForWriteAction_(action, data) {
  var required = WRITE_PERMISSION_MAP_[String(action || '')];
  if (!required) return null;
  var operation = required[2];
  if (operation === 'upsert') {
    var exists = (action === 'addHR' || action === 'savePayrollEntry')
      ? hrRecordExists_(data && data.id)
      : recordExistsForPermission_(required[3], required[4], data && data[required[5] || required[4]]);
    operation = exists ? 'edit' : 'create';
  }
  var permission = { department: required[0], resource: required[1], action: operation };
  if (action === 'savePayrollEntry' && operation === 'create') permission.additionalPermissions = [{ department: 'hr', resource: 'employees', action: 'create' }];
  return permission;
}

function hrRecordExists_(id) {
  if (!id) return false;
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('HR_Payroll');
  if (!sheet || sheet.getLastRow() < 2) return false;
  var values = sheet.getRange(2, 1, sheet.getLastRow() - 1, 1).getValues();
  for (var i = 0; i < values.length; i++) if (String(values[i][0]) === String(id)) return true;
  return false;
}
function recordExistsForPermission_(sheetName, idField, id) {
  if (!id) return false;
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(sheetName);
  return findRowByValue_(sheet, idField, id) > 0;
}

function isProtectedWriteAction_(action) {
  return !!permissionForWriteAction_(action, {});
}

function canAccessPrivateRead_(email, action) {
  var permission = permissionForReadAction_(action);
  return !!permission && canUserPerformPermission_(email, permission.department, permission.resource, permission.action);
}

function canPerformProtectedWrite_(email, action, data) {
  var permission = permissionForWriteAction_(action, data);
  if (!permission || !canUserPerformPermission_(email, permission.department, permission.resource, permission.action)) return false;
  return (permission.additionalPermissions || []).every(function (item) { return canUserPerformPermission_(email, item.department, item.resource, item.action); });
}

function publicUser_(user) {
  return {
    email: user.email,
    username: user.username,
    roleId: user.roleId,
    role: user.roleId,
    department: user.department,
    active: user.active,
    isSuperAdmin: user.isSuperAdmin,
    managedDepartments: user.managedDepartments,
    managedUsers: user.managedUsers
  };
}

function accessControlData_(session) {
  var actor = getPermissionUser_(session.email);
  if (!actor || !actor.active) return jsonResponse_({ ok: false, error: 'غير مصرح.' });
  var allUsers = permissionData_().users.map(function (item) { return getPermissionUser_(item.email); }).filter(Boolean);
  var visibleUsers = allUsers.filter(function (target) { return actor.isSuperAdmin || canManageUser_(actor, target); });
  if (!actor.isSuperAdmin && !visibleUsers.length) return jsonResponse_({ ok: false, error: 'لا تملك صلاحية إدارة المستخدمين.' });
  var departments = actor.isSuperAdmin ? uniqueDepartments_() : uniqueDepartments_().filter(function (department) {
    return canUserPerformPermission_(actor.email, department, 'users', 'manage');
  });
  if (!actor.isSuperAdmin) {
    actor.managedUsers.forEach(function (email) {
      var target = getPermissionUser_(email);
      if (target && departments.indexOf(target.department) < 0) departments.push(target.department);
    });
  }
  var allowedCatalog = permissionCatalog_().filter(function (entry) {
    return actor.isSuperAdmin || departments.indexOf(entry.department) >= 0;
  });
  var roles = permissionData_().roles.filter(function (role) {
    return String(role.active).toLowerCase() !== 'false';
  }).map(function (role) { return { roleId: role.roleId, name: role.name, description: role.description, isSystem: role.isSystem === true || String(role.isSystem).toLowerCase() === 'true' }; });
  var rolePermissions = actor.isSuperAdmin ? permissionData_().rolePermissions : [];
  var userPermissions = permissionData_().userPermissions.filter(function (row) {
    var target = getPermissionUser_(row.email);
    return target && visibleUsers.some(function (item) { return item.email === target.email; }) && allowedCatalog.some(function (entry) { return entry.department === row.department && entry.resource === row.resource; });
  });
  return jsonResponse_({ ok: true, data: { users: visibleUsers.map(publicUser_), roles: roles, catalog: allowedCatalog, rolePermissions: rolePermissions, userPermissions: userPermissions, canManageRoles: actor.isSuperAdmin, actor: publicUser_(actor) } });
}

function uniqueDepartments_() {
  return PERMISSION_CATALOG_.reduce(function (items, entry) { if (items.indexOf(entry[0]) < 0) items.push(entry[0]); return items; }, []);
}

function canManageUser_(actor, target) {
  if (!actor || !target) return false;
  var hasManage = canUserPerformPermission_(actor.email, target.department, 'users', 'manage');
  if (actor.isSuperAdmin) return true;
  return isWithinDelegatedScope_(actor, target, hasManage);
}

function getPermissionContextResponse_(session) {
  var user = getPermissionUser_(session.email);
  if (!user || !user.active) return jsonResponse_({ ok: false, error: 'الجلسة غير صالحة.' });
  return jsonResponse_({ ok: true, data: permissionContextForUser_(user) });
}

function saveUserPermission_(session, data) {
  var actor = getPermissionUser_(session.email);
  var email = String(data.email || '').trim().toLowerCase();
  var target = getPermissionUser_(email);
  var department = String(data.department || '');
  var resource = String(data.resource || '');
  var action = String(data.permissionAction || '');
  var effect = String(data.effect || 'INHERIT').toUpperCase();
  var catalogEntry = PERMISSION_CATALOG_.filter(function (entry) { return entry[0] === department && entry[1] === resource; })[0];
  if (!actor || !target || !catalogEntry || PERMISSION_ACTIONS_.indexOf(action) < 0 || ['ALLOW', 'DENY', 'INHERIT'].indexOf(effect) < 0) return jsonResponse_({ ok: false, error: 'بيانات الصلاحية غير صالحة.' });
  var scope = actor.isSuperAdmin || canManageUser_(actor, target);
  if (!actor.isSuperAdmin && actor.managedDepartments.indexOf(department) < 0 && department !== target.department) scope = false;
  var ownPermission = actor.isSuperAdmin || canUserPerformPermission_(actor.email, department, resource, action);
  if (!canGrantPermission_(actor.isSuperAdmin, scope, ownPermission, target.isSuperAdmin, actor.email === target.email, effect)) return jsonResponse_({ ok: false, error: 'لا يمكنك منح صلاحية خارج نطاق تفويضك.' });
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('UserPermissions');
  var headers = headerIndexMap_(sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0]);
  var existingRows = sheetObjects_(sheet);
  var found = existingRows.filter(function (row) { return String(row.email).toLowerCase() === email && row.department === department && row.resource === resource && row.action === action; })[0];
  var rowIndex = found ? findCompositePermissionRow_(sheet, email, department, resource, action) : -1;
  if (effect === 'INHERIT') {
    if (rowIndex > 0) sheet.deleteRow(rowIndex);
  } else {
    var record = { email: email, department: department, resource: resource, action: action, effect: effect, updatedBy: actor.email, updatedAt: new Date() };
    if (rowIndex > 0) {
      var current = sheet.getRange(rowIndex, 1, 1, sheet.getLastColumn()).getValues()[0];
      Object.keys(record).forEach(function (key) { current[headers[key]] = record[key]; });
      sheet.getRange(rowIndex, 1, 1, current.length).setValues([current]);
    } else {
      sheet.appendRow([record.email, record.department, record.resource, record.action, record.effect, record.updatedBy, record.updatedAt]);
    }
  }
  logPermissionChange_(actor.email, email, department, resource, action, effect, 'تم تحديث تجاوز صلاحية مستخدم');
  return jsonResponse_({ ok: true });
}

function findCompositePermissionRow_(sheet, email, department, resource, action) {
  return sheetObjects_(sheet).reduce(function (found, row, index) {
    if (found > 0) return found;
    if (String(row.email).toLowerCase() === email && row.department === department && row.resource === resource && row.action === action) return index + 2;
    return -1;
  }, -1);
}

function saveUser_(session, data) {
  var actor = getPermissionUser_(session.email);
  if (!actor || !actor.isSuperAdmin) return jsonResponse_({ ok: false, error: 'إدارة الحسابات متاحة للمدير العام فقط.' });
  var email = String(data.email || '').trim().toLowerCase();
  var roleId = String(data.roleId || 'employee');
  var department = String(data.department || 'operations');
  if (!/^\S+@\S+\.\S+$/.test(email) || !uniqueDepartments_().includes(department)) return jsonResponse_({ ok: false, error: 'البريد الإلكتروني أو القسم غير صالح.' });
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var role = sheetObjects_(ss.getSheetByName('Roles')).filter(function (item) { return item.roleId === roleId && String(item.active).toLowerCase() !== 'false'; })[0];
  if (!role) return jsonResponse_({ ok: false, error: 'الدور المحدد غير موجود.' });
  var sheet = ss.getSheetByName('Users');
  var rowIndex = findRowByValue_(sheet, 'email', email);
  var isNew = rowIndex < 0;
  var password = String(data.password || '');
  if (isNew && password.length < 10) return jsonResponse_({ ok: false, error: 'كلمة المرور الجديدة يجب أن تتكون من 10 أحرف على الأقل.' });
  var row = isNew ? new Array(sheet.getLastColumn()).fill('') : sheet.getRange(rowIndex, 1, 1, sheet.getLastColumn()).getValues()[0];
  var headers = headerIndexMap_(sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0]);
  var existing = isNew ? null : getPermissionUser_(email);
  var managedDepartments = parseList_(data.managedDepartments).filter(function (item) { return uniqueDepartments_().indexOf(item) >= 0; });
  var managedUsers = parseList_(data.managedUsers).map(function (item) { return String(item).trim().toLowerCase(); }).filter(function (item) { return item && item !== email; });
  var values = {
    email: email,
    username: String(data.username || email.split('@')[0]).trim(),
    roleId: roleId,
    department: department,
    active: data.active === false || String(data.active).toLowerCase() === 'false' ? false : true,
    isSuperAdmin: existing ? existing.isSuperAdmin : false,
    managedDepartments: JSON.stringify(managedDepartments),
    managedUsers: JSON.stringify(managedUsers),
    updatedAt: new Date()
  };
  if (password) values.passwordHash = makePasswordHash_(password);
  if (isNew) values.createdAt = new Date();
  Object.keys(values).forEach(function (key) { row[headers[key]] = values[key]; });
  if (isNew) sheet.appendRow(row);
  else sheet.getRange(rowIndex, 1, 1, row.length).setValues([row]);
  logPermissionChange_(actor.email, email, department, 'users', 'manage', 'ALLOW', isNew ? 'تم إنشاء حساب مستخدم' : 'تم تحديث حساب مستخدم');
  return jsonResponse_({ ok: true });
}

function saveRole_(session, data) {
  var actor = getPermissionUser_(session.email);
  if (!actor || !actor.isSuperAdmin) return jsonResponse_({ ok: false, error: 'إدارة الأدوار متاحة للمدير العام فقط.' });
  var roleId = String(data.roleId || '').trim().toLowerCase().replace(/[^a-z0-9_-]/g, '');
  var name = String(data.name || '').trim();
  if (!roleId || roleId === 'admin' || !name) return jsonResponse_({ ok: false, error: 'اسم الدور ومعرّفه مطلوبان.' });
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Roles');
  if (findRowByValue_(sheet, 'roleId', roleId) > 0) return jsonResponse_({ ok: false, error: 'معرّف الدور مستخدم مسبقًا.' });
  sheet.appendRow([roleId, name, String(data.description || ''), true, false, true, new Date(), new Date()]);
  logPermissionChange_(actor.email, '', '', 'roles', 'manage', 'ALLOW', 'تم إنشاء دور');
  return jsonResponse_({ ok: true });
}

function saveRolePermission_(session, data) {
  var actor = getPermissionUser_(session.email);
  if (!actor || !actor.isSuperAdmin) return jsonResponse_({ ok: false, error: 'تعديل صلاحيات الأدوار متاح للمدير العام فقط.' });
  var roleId = String(data.roleId || '');
  var department = String(data.department || '');
  var resource = String(data.resource || '');
  var action = String(data.permissionAction || '');
  var effect = String(data.effect || 'INHERIT').toUpperCase();
  if (roleId === 'admin' || findRowByValue_(SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Roles'), 'roleId', roleId) < 0 || !PERMISSION_CATALOG_.some(function (entry) { return entry[0] === department && entry[1] === resource; }) || PERMISSION_ACTIONS_.indexOf(action) < 0 || ['ALLOW', 'DENY', 'INHERIT'].indexOf(effect) < 0) return jsonResponse_({ ok: false, error: 'بيانات صلاحية الدور غير صالحة.' });
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('RolePermissions');
  var rowIndex = findRolePermissionRow_(sheet, roleId, department, resource, action);
  if (effect === 'INHERIT') {
    if (rowIndex > 0) sheet.deleteRow(rowIndex);
  } else if (rowIndex > 0) {
    var headers = headerIndexMap_(sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0]);
    sheet.getRange(rowIndex, headers.effect + 1).setValue(effect);
    sheet.getRange(rowIndex, headers.updatedAt + 1).setValue(new Date());
  } else {
    sheet.appendRow([roleId, department, resource, action, effect, new Date()]);
  }
  logPermissionChange_(actor.email, '', department, resource, action, effect, 'تم تحديث صلاحية دور');
  return jsonResponse_({ ok: true });
}

function findRolePermissionRow_(sheet, roleId, department, resource, action) {
  var rows = sheetObjects_(sheet);
  for (var i = 0; i < rows.length; i++) if (rows[i].roleId === roleId && rows[i].department === department && rows[i].resource === resource && rows[i].action === action) return i + 2;
  return -1;
}

function logPermissionChange_(actor, target, department, resource, action, effect, details) {
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('PermissionAuditLogs');
  sheet.appendRow([new Date(), actor, target, department, resource, action, effect, details]);
}

var PASSWORD_HASH_ITERATIONS_ = 10000;

function makePasswordHash_(password) {
  var salt = Utilities.getUuid().replace(/-/g, '');
  return 'sha256i$' + PASSWORD_HASH_ITERATIONS_ + '$' + salt + '$' + iteratedPasswordHash_(salt, password, PASSWORD_HASH_ITERATIONS_);
}

function iteratedPasswordHash_(salt, password, iterations) {
  var hash = sha256_(String(salt) + ':' + String(password));
  for (var i = 1; i < iterations; i++) hash = sha256_(String(salt) + ':' + i + ':' + hash);
  return hash;
}

function isStoredPasswordHash_(stored) {
  return String(stored || '').indexOf('sha256$') === 0 || String(stored || '').indexOf('sha256i$') === 0;
}

function isCurrentPasswordHash_(stored) {
  var pieces = String(stored || '').split('$');
  return pieces.length === 4 && pieces[0] === 'sha256i' && Number(pieces[1]) === PASSWORD_HASH_ITERATIONS_;
}

function verifyPasswordHash_(stored, password) {
  var pieces = String(stored || '').split('$');
  if (pieces.length === 4 && pieces[0] === 'sha256i' && Number(pieces[1]) === PASSWORD_HASH_ITERATIONS_) {
    return iteratedPasswordHash_(pieces[2], password, PASSWORD_HASH_ITERATIONS_) === pieces[3];
  }
  return pieces.length === 3 && pieces[0] === 'sha256' && sha256_(pieces[1] + String(password)) === pieces[2];
}

function storeUserPasswordHash_(user, email, passwordHash) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var users = ss.getSheetByName('Users');
  if (users) {
    var headers = headerIndexMap_(users.getRange(1, 1, 1, users.getLastColumn()).getValues()[0]);
    var row = Number(user && user._row) || findRowByValue_(users, 'email', email);
    if (row > 0 && headers.passwordHash !== undefined) users.getRange(row, headers.passwordHash + 1).setValue(passwordHash);
  }
  var legacy = ss.getSheetByName('Admins');
  if (legacy && legacy.getLastRow() > 1) {
    var rows = legacy.getDataRange().getValues();
    for (var i = 1; i < rows.length; i++) {
      if (String(rows[i][0] || '').trim().toLowerCase() === String(email || '').trim().toLowerCase()) {
        legacy.getRange(i + 1, 2).setValue(passwordHash);
        break;
      }
    }
  }
}
function safeAuditLog_(session, data) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName('AuditLogs');
  if (!sheet) {
    sheet = ss.insertSheet('AuditLogs');
    sheet.appendRow(['Timestamp', 'UserEmail', 'Username', 'Action', 'Target', 'Details']);
  }
  var actor = getPermissionUser_(session.email);
  if (!actor || !actor.active) return jsonResponse_({ ok: false, error: 'غير مصرح.' });
  sheet.appendRow([new Date(), actor.email, actor.username, String(data.action || 'UPDATE'), String(data.target || 'General'), String(data.details || '').slice(0, 1000)]);
  return jsonResponse_({ ok: true });
}
