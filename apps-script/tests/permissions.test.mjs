import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import { createHash } from 'node:crypto';
import vm from 'node:vm';

const testDirectory = dirname(fileURLToPath(import.meta.url));
const script = readFileSync(resolve(testDirectory, '..', '..', 'apps-script', 'Code.gs'), 'utf8');
const engine = vm.createContext({ console });
vm.runInContext(script, engine, { filename: 'Code.gs' });
engine.PERMISSION_SCHEMA_READY_ = true;
engine.ContentService = {
  MimeType: { JSON: 'application/json' },
  createTextOutput(content) {
    return { content: String(content), getContent() { return this.content; }, setMimeType() { return this; } };
  },
};
engine.CacheService = { getScriptCache: () => ({ get: () => null, remove: () => {} }) };
engine.SpreadsheetApp = { getActiveSpreadsheet: () => ({ getSheetByName: () => null }) };
engine.Utilities = {
  DigestAlgorithm: { SHA_256: 'SHA_256' },
  Charset: { UTF_8: 'UTF_8' },
  computeDigest: () => [0],
};

function decode(response) {
  return JSON.parse(response.getContent());
}

test('permissions default to deny and role grants allow the exact operation', () => {
  assert.equal(engine.permissionResolution_('', '', false), 'DENY');
  assert.equal(engine.permissionResolution_('ALLOW', '', false), 'ALLOW');
  assert.equal(engine.permissionResolution_('DENY', '', false), 'DENY');
});

test('a user DENY override wins over an allowed role permission', () => {
  engine.PERMISSION_DATA_CACHE_ = {
    rolePermissions: [{ roleId: 'finance', department: 'finance', resource: 'invoices', action: 'view', effect: 'ALLOW' }],
    userPermissions: [{ email: 'analyst@noorcast.sa', department: 'finance', resource: 'invoices', action: 'view', effect: 'DENY' }],
  };
  const user = { email: 'analyst@noorcast.sa', roleId: 'finance', active: true, isSuperAdmin: false };
  assert.equal(engine.permissionEffect_(user, 'finance', 'invoices', 'view'), 'DENY');
  assert.equal(engine.permissionEffect_(user, 'finance', 'invoices', 'export'), 'DENY');
});

test('legacy admin role does not confer super admin; only the configured email does', () => {
  let configuredEmail = '';
  engine.PropertiesService = { getScriptProperties: () => ({ getProperty: (key) => key === 'NOORCAST_SUPER_ADMIN_EMAIL' ? configuredEmail : null }) };
  assert.equal(engine.isConfiguredSuperAdmin_('legacy-admin@noorcast.sa'), false);
  configuredEmail = 'root@noorcast.sa';
  assert.equal(engine.isConfiguredSuperAdmin_('root@noorcast.sa'), true);
  assert.equal(engine.isConfiguredSuperAdmin_('legacy-admin@noorcast.sa'), false);
  assert.match(script, /value\[columns\.isSuperAdmin\] = isConfiguredSuperAdmin_\(email\);/);
});

test('legacy admin migration hashes passwords and promotes only the configured root email', () => {
  const oldUtilities = engine.Utilities;
  const oldProperties = engine.PropertiesService;
  let uuidCounter = 0;
  engine.Utilities = {
    ...oldUtilities,
    computeDigest: (_algorithm, value) => Array.from(createHash('sha256').update(String(value), 'utf8').digest()),
    getUuid: () => 'salt-' + (++uuidCounter),
  };
  engine.PropertiesService = { getScriptProperties: () => ({ getProperty: (key) => key === 'NOORCAST_SUPER_ADMIN_EMAIL' ? 'root@noorcast.sa' : null }) };
  const adminRows = [
    ['email', 'password', 'role', 'username'],
    ['root@noorcast.sa', 'RootPass123!', 'admin', 'root'],
    ['legacy-admin@noorcast.sa', 'LegacyPass123!', 'admin', 'legacy'],
  ];
  const userHeaders = ['email', 'username', 'roleId', 'department', 'active', 'isSuperAdmin', 'managedDepartments', 'managedUsers', 'passwordHash', 'createdAt', 'updatedAt'];
  const userRows = [userHeaders];
  function fakeSheet(rows) {
    return {
      getLastRow: () => rows.length,
      getLastColumn: () => rows[0].length,
      getDataRange: () => ({ getValues: () => rows.map((row) => row.slice()) }),
      getRange(row, column, height = 1, width = 1) {
        return {
          getValues: () => rows.slice(row - 1, row - 1 + height).map((line) => line.slice(column - 1, column - 1 + width)),
          setValue: (value) => { rows[row - 1][column - 1] = value; },
          setValues: (values) => values.forEach((line, offset) => { rows[row - 1 + offset] = line.slice(); }),
        };
      },
      appendRow: (row) => rows.push(row.slice()),
    };
  }
  const sheets = { Admins: fakeSheet(adminRows), Users: fakeSheet(userRows) };
  const spreadsheet = { getSheetByName: (name) => sheets[name] || null };
  const oldSpreadsheetApp = engine.SpreadsheetApp;
  engine.SpreadsheetApp = { getActiveSpreadsheet: () => spreadsheet };
  try {
    engine.migrateLegacyAdmins_(spreadsheet);
    assert.equal(userRows[1][5], true);
    assert.equal(userRows[2][5], false);
    for (const [index, password] of [[1, 'RootPass123!'], [2, 'LegacyPass123!']]) {
      const hash = userRows[index][8];
      assert.match(hash, /^sha256i\$10000\$/);
      assert.equal(engine.verifyPasswordHash_(hash, password), true);
      assert.equal(adminRows[index][1], hash);
    }
  } finally {
    engine.Utilities = oldUtilities;
    engine.PropertiesService = oldProperties;
    engine.SpreadsheetApp = oldSpreadsheetApp;
  }
});

test('super admin bypass is server-side and independent of role rows', () => {
  engine.PERMISSION_DATA_CACHE_ = { rolePermissions: [], userPermissions: [] };
  const user = { email: 'root@noorcast.sa', roleId: 'employee', active: true, isSuperAdmin: true };
  assert.equal(engine.permissionEffect_(user, 'hr', 'payroll', 'export'), 'ALLOW');
  assert.equal(engine.permissionResolution_('DENY', 'DENY', true), 'ALLOW');
});

test('department delegation stays within the department and explicit-user scopes', () => {
  const manager = { email: 'manager@noorcast.sa', managedDepartments: ['hr'], managedUsers: ['specific@noorcast.sa'] };
  assert.equal(engine.isWithinDelegatedScope_(manager, { email: 'staff@noorcast.sa', department: 'hr' }, true), true);
  assert.equal(engine.isWithinDelegatedScope_(manager, { email: 'specific@noorcast.sa', department: 'finance' }, false), true);
  assert.equal(engine.isWithinDelegatedScope_(manager, { email: 'other@noorcast.sa', department: 'finance' }, true), false);
  assert.equal(engine.isWithinDelegatedScope_(manager, { email: 'root@noorcast.sa', department: 'hr', isSuperAdmin: true }, true), false);
});

test('delegated managers cannot escalate, edit themselves, or change the general manager', () => {
  assert.equal(engine.canGrantPermission_(false, true, true, false, false, 'ALLOW'), true);
  assert.equal(engine.canGrantPermission_(false, false, true, false, false, 'ALLOW'), false);
  assert.equal(engine.canGrantPermission_(false, true, false, false, false, 'ALLOW'), false);
  assert.equal(engine.canGrantPermission_(false, true, false, false, false, 'DENY'), true);
  assert.equal(engine.canGrantPermission_(false, true, false, false, false, 'INHERIT'), false);
  assert.equal(engine.canGrantPermission_(false, true, true, false, false, 'INHERIT'), true);
  assert.equal(engine.canGrantPermission_(false, true, true, true, false, 'DENY'), false);
  assert.equal(engine.canGrantPermission_(false, true, true, false, true, 'DENY'), false);
  assert.equal(engine.canGrantPermission_(true, false, false, true, true, 'ALLOW'), true);
});

test('private reads and sensitive writes have explicit server permission mappings', () => {
  assert.equal(engine.permissionForReadAction_('getHR').resource, 'employees');
  assert.equal(engine.permissionForReadAction_('getPayroll').resource, 'payroll');
  assert.equal(engine.permissionForReadAction_('getAdmins'), null);
  assert.equal(engine.isProtectedWriteAction_('deleteHRAction'), true);
  assert.equal(engine.WRITE_PERMISSION_MAP_.saveInvoice[2], 'upsert');
  assert.equal(engine.WRITE_PERMISSION_MAP_.addHR[2], 'upsert');
  assert.equal(engine.WRITE_PERMISSION_MAP_.savePayrollEntry[2], 'upsert');
  assert.equal(engine.WRITE_PERMISSION_MAP_.deletePayrollEntry[2], 'delete');
  assert.equal(engine.WRITE_PERMISSION_MAP_.addHRAction[2], 'approve');
  assert.equal(engine.WRITE_PERMISSION_MAP_.updateInvestorPayoutStatus[2], 'approve');
  assert.equal(engine.WRITE_PERMISSION_MAP_.deleteInvestor[2], 'delete');
  const payrollCreate = engine.permissionForWriteAction_('savePayrollEntry', { id: '' });
  assert.equal(payrollCreate.action, 'create');
  assert.equal(JSON.stringify(payrollCreate.additionalPermissions), JSON.stringify([{ department: 'hr', resource: 'employees', action: 'create' }]));
  assert.equal(engine.WRITE_PERMISSION_MAP_.issueInvoice[2], 'approve');
});


test('HR and payroll upserts require create for new rows and edit for existing rows', () => {
  const oldSpreadsheet = engine.SpreadsheetApp;
  const existingIds = [['employee-1'], ['employee-2']];
  const sheet = { getLastRow: () => 3, getRange: () => ({ getValues: () => existingIds }) };
  engine.SpreadsheetApp = { getActiveSpreadsheet: () => ({ getSheetByName: (name) => name === 'HR_Payroll' ? sheet : null }) };
  try {
    assert.equal(engine.permissionForWriteAction_('addHR', { id: 'employee-1' }).action, 'edit');
    assert.equal(engine.permissionForWriteAction_('addHR', { id: 'employee-new' }).action, 'create');
    assert.equal(engine.permissionForWriteAction_('savePayrollEntry', { id: 'employee-2' }).action, 'edit');
    assert.equal(engine.permissionForWriteAction_('savePayrollEntry', { id: '' }).action, 'create');
  } finally {
    engine.SpreadsheetApp = oldSpreadsheet;
  }
});

test('employee-directory reads omit payroll fields while payroll reads require payroll permission', () => {
  const oldSpreadsheet = engine.SpreadsheetApp;
  const oldSession = engine.getAdminSession_;
  const oldPermission = engine.canUserPerformPermission_;
  const sheet = { getDataRange: () => ({ getValues: () => [['id'], ['employee-1', 'Employee', 'Analyst', 12000, 500, 12500, 'Monthly', '2026-01-01', 'employee@noorcast.sa', 'employee', 'Active', '2025-01-01']] }) };
  engine.SpreadsheetApp = { getActiveSpreadsheet: () => ({ getSheetByName: (name) => name === 'HR_Payroll' ? sheet : null }) };
  engine.getAdminSession_ = () => ({ email: 'manager@noorcast.sa' });
  engine.canUserPerformPermission_ = (_email, _department, resource, action) => action === 'view' && resource === 'employees';
  try {
    const employees = decode(engine.doGet({ parameter: { action: 'getHR', authToken: 'session' } }));
    assert.equal(employees[0].name, 'Employee');
    assert.equal(Object.hasOwn(employees[0], 'salary'), false);
    assert.equal(decode(engine.doGet({ parameter: { action: 'getPayroll', authToken: 'session' } })).ok, false);
    engine.canUserPerformPermission_ = (_email, _department, resource, action) => action === 'view' && (resource === 'employees' || resource === 'payroll');
    const payroll = decode(engine.doGet({ parameter: { action: 'getPayroll', authToken: 'session' } }));
    assert.equal(payroll[0].salary, 12000);
  } finally {
    engine.SpreadsheetApp = oldSpreadsheet;
    engine.getAdminSession_ = oldSession;
    engine.canUserPerformPermission_ = oldPermission;
  }
});

test('direct Apps Script requests cannot use browser-supplied email or role to bypass view checks', () => {
  const response = engine.doPost({ postData: { contents: JSON.stringify({ action: 'getPrivateSheet', resource: 'getHR', email: 'root@noorcast.sa', role: 'admin' }) } });
  assert.equal(decode(response).ok, false);
});

test('direct write calls without a server session are denied even when the payload claims admin', () => {
  const response = engine.doPost({ postData: { contents: JSON.stringify({ action: 'deleteHRAction', actionId: 'ACT-1', email: 'root@noorcast.sa', role: 'admin' }) } });
  assert.equal(decode(response).ok, false);
  const payrollResponse = engine.doPost({ postData: { contents: JSON.stringify({ action: 'deletePayrollEntry', id: 'employee-1', email: 'root@noorcast.sa', role: 'admin' }) } });
  assert.equal(decode(payrollResponse).ok, false);
  const investorResponse = engine.doPost({ postData: { contents: JSON.stringify({ action: 'deleteInvestor', investorId: 'inv-1', email: 'root@noorcast.sa', role: 'admin' }) } });
  assert.equal(decode(investorResponse).ok, false);
});

test('login issues a server session and ignores forged browser identity fields', () => {
  const oldUtilities = engine.Utilities;
  const oldCacheService = engine.CacheService;
  const oldData = engine.PERMISSION_DATA_CACHE_;
  const cacheValues = new Map();
  engine.Utilities = {
    ...oldUtilities,
    computeDigest: (_algorithm, value) => Array.from(createHash('sha256').update(String(value), 'utf8').digest()),
    getUuid: () => '12345678-1234-1234-1234-123456789012',
  };
  engine.CacheService = { getScriptCache: () => ({
    get: (key) => cacheValues.get(key) || null,
    put: (key, value) => cacheValues.set(key, String(value)),
    remove: (key) => cacheValues.delete(key),
  }) };
  const email = 'employee@noorcast.sa';
  const password = 'ValidPass123!';
  const user = { email, username: 'employee', roleId: 'employee', department: 'operations', active: true, isSuperAdmin: false, managedDepartments: [], managedUsers: [], passwordHash: engine.makePasswordHash_(password), _row: 2 };
  const legacyHash = 'sha256$legacy-salt$' + createHash('sha256').update('legacy-salt' + password, 'utf8').digest('hex');
  assert.equal(engine.verifyPasswordHash_(legacyHash, password), true);
  assert.equal(engine.verifyPasswordHash_(legacyHash, 'incorrect'), false);
  assert.equal(engine.isCurrentPasswordHash_(user.passwordHash), true);
  engine.PERMISSION_DATA_CACHE_ = { users: [user], roles: [], rolePermissions: [], userPermissions: [] };
  try {
    assert.equal(decode(engine.loginAdmin_(email, 'incorrect')).ok, false);
    const login = decode(engine.loginAdmin_(email, password));
    assert.equal(login.ok, true);
    assert.equal(Object.hasOwn(login.session.user, 'passwordHash'), false);
    assert.equal(engine.getAdminSession_(login.session.token).email, email);
    const denied = engine.doPost({ postData: { contents: JSON.stringify({ action: 'getPrivateSheet', resource: 'getPayroll', authToken: login.session.token, email: 'root@noorcast.sa', role: 'admin' }) } });
    assert.equal(decode(denied).ok, false);
  } finally {
    engine.Utilities = oldUtilities;
    engine.CacheService = oldCacheService;
    engine.PERMISSION_DATA_CACHE_ = oldData;
  }
});

test('legacy password-list endpoint remains closed', () => {
  const response = engine.doGet({ parameter: { action: 'getAdmins' } });
  assert.equal(decode(response).ok, false);
});
