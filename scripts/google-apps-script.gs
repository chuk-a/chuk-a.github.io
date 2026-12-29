/**
 * iPod Mongolia — Google Sheets + Apps Script Inventory & Order Backend
 * Spreadsheet ID: 1_K9d4M7gTbYzh91ZUan0Fg0HoC-pdDzfgOCwhX5LjLM
 *
 * Setup (one-time):
 * 1. Open your Google Sheet → Extensions → Apps Script
 * 2. Delete default code, paste ALL of this file, Save
 * 3. Select function `seedStoreStatus` at top → click Run (grant permissions once)
 *    - Creates `StoreStatus` & `Orders` tabs WITHOUT touching your existing tabs
 * 4. Click Deploy → New deployment → Type: Web app
 *    - Execute as: Me
 *    - Who has access: Anyone
 * 5. Copy the generated Web App URL (`https://script.google.com/macros/s/.../exec`)
 *    and paste it into the chat so we can connect chuka.qzz.io/ipod-mongolia.
 */

const SHEET_STATUS = 'StoreStatus';
const SHEET_ORDERS = 'Orders';
const OWNER_EMAIL = 'chuluunbaatar@gmail.com';

// Захиалга орж ирмэгц автоматаар тавих төлөв:
// 'reserved' = шар ЗАХИАЛГАТАЙ (гүйлгээ шалгаад 'sold' эсвэл 'available' болгоно)
// 'sold'     = шууд улаан ЗАРАГДСАН
const AUTO_ORDER_STATUS = 'reserved';

const INITIAL_PRODUCTS = [
  ['classic-sd64-2000mah-800k', 'iPod Classic (64GB SD Mod)', '64GB SD · 2000mAh · Хар · Хайрцагтай', 800000, 'available'],
  ['classic-6-black-80gb', 'iPod Classic 6th Gen', '80GB · Хар (Matte Black)', 500000, 'sold'],
  ['classic-5-black-60gb-pqtxl', 'iPod Video 5th Gen', '60GB · Хар (A1136 · SN: ...PQTXL)', 700000, 'available'],
  ['classic-5-black-60gb-a8txn', 'iPod Video 5th Gen', '60GB · Хар (A1136 · SN: ...A8TXN)', 500000, 'available'],
  ['classic-5-white-30gb-vkv9k', 'iPod Video 5th Gen', '30GB · Цагаан (A1136 · SN: ...VKV9K)', 400000, 'available'],
  ['classic-5-black-30gb-jv9m', 'iPod Video 5th Gen', '30GB · Хар (A1136 · SN: ...JV9M)', 400000, 'available'],
  ['classic-4-u2-20gb', 'iPod 4th Gen (U2 / Хар нүүр)', '20GB · Хар нүүр, цагаан Click Wheel (A1059)', 350000, 'available'],
  ['classic-3-white-20gb', 'iPod 3rd Gen (Touch Buttons)', 'Бодит 20GB (Арын гэр 15GB) · Цагаан', 350000, 'available'],
  ['classic-3-white-10gb', 'iPod 3rd Gen (Touch Buttons)', '10GB · Цагаан (A1040)', 300000, 'available'],
  ['classic-4-photo-20gb', 'iPod 4th Gen Photo', '20GB · Цагаан (Color Display)', 450000, 'available'],
  ['classic-4-mono-40gb-a', 'iPod 4th Gen (Click Wheel)', '40GB · Цагаан (A1059 Mono)', 350000, 'available'],
  ['classic-4-mono-40gb-b', 'iPod 4th Gen (Click Wheel #2)', '40GB · Цагаан (A1059 Mono)', 230000, 'sold'],
  ['nano-4-orange-8gb', 'iPod Nano 4th Gen', '8GB · Улбар шар (Orange)', 200000, 'available'],
  ['nano-4-blue-8gb', 'iPod Nano 4th Gen', '8GB · Цэнхэр (Electric Blue)', 180000, 'sold'],
  ['nano-4-pink-4gb', 'iPod Nano 4th Gen', '4GB · Ягаан (Magenta Pink)', 170000, 'sold'],
  ['mini-1-blue-4gb', 'iPod Mini (1st Gen)', '4GB · Мөсөн Цэнхэр (Ice Blue)', 160000, 'available'],
  ['mini-1-pink-4gb', 'iPod Mini (1st Gen)', '4GB · Ягаан (Pink)', 160000, 'available'],
  ['nano-6-pink-8gb', 'iPod Nano 6th Gen', '8GB · Ягаан (Pink)', 300000, 'sold'],
  ['nano-6-blue-8gb', 'iPod Nano 6th Gen', '8GB · Цэнхэр (Blue)', 300000, 'available'],
  ['nano-2-silver-2gb-b', 'iPod Nano 2nd Gen (#2)', '2GB · Мөнгөлөг (Silver)', 150000, 'available'],
  ['nano-2-silver-2gb', 'iPod Nano 2nd Gen', '2GB · Мөнгөлөг (Silver)', 120000, 'sold'],
  ['classic-5-white-sold', 'iPod Classic 5th Gen', 'Цагаан · Оригинал хайрцагтай', '', 'sold'],
];

function getSpreadsheet_() {
  return SpreadsheetApp.getActiveSpreadsheet();
}

function jsonOutput_(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

/**
 * Нэг удаа гараар Run хийнэ.
 * Хуучин табуудыг хөндөхгүйгээр зөвхөн `StoreStatus` болон `Orders` таб үүсгэнэ.
 */
function seedStoreStatus() {
  const ss = getSpreadsheet_();
  const now = new Date();

  let statusSheet = ss.getSheetByName(SHEET_STATUS);
  if (!statusSheet) {
    statusSheet = ss.insertSheet(SHEET_STATUS);
    statusSheet.appendRow(['id', 'name', 'subtitle', 'price', 'status', 'updated_at', 'note']);
    statusSheet.setFrozenRows(1);
    statusSheet.getRange(1, 1, 1, 7).setFontWeight('bold');
  }

  const existingIds = new Set();
  const lastRow = statusSheet.getLastRow();
  if (lastRow > 1) {
    const ids = statusSheet.getRange(2, 1, lastRow - 1, 1).getValues();
    ids.forEach((r) => existingIds.add(String(r[0]).trim()));
  }

  const toAppend = INITIAL_PRODUCTS
    .filter((p) => !existingIds.has(p[0]))
    .map((p) => [p[0], p[1], p[2], p[3], p[4], now, '']);

  if (toAppend.length > 0) {
    statusSheet.getRange(statusSheet.getLastRow() + 1, 1, toAppend.length, 7).setValues(toAppend);
  }

  // Dropdown validation for status column (available / reserved / sold)
  const rule = SpreadsheetApp.newDataValidation()
    .requireValueInList(['available', 'reserved', 'sold'], true)
    .setAllowInvalid(false)
    .build();
  statusSheet.getRange(2, 5, Math.max(statusSheet.getLastRow(), 50), 1).setDataValidation(rule);

  let ordersSheet = ss.getSheetByName(SHEET_ORDERS);
  if (!ordersSheet) {
    ordersSheet = ss.insertSheet(SHEET_ORDERS);
    ordersSheet.appendRow([
      'created_at', 'name', 'phone', 'delivery', 'product_ids', 'items', 'total', 'notes', 'payment_status'
    ]);
    ordersSheet.setFrozenRows(1);
    ordersSheet.getRange(1, 1, 1, 9).setFontWeight('bold');
  }
}

/**
 * Сайт ачаалах үед бүх iPod-ийн төлөвийг (зөвхөн id -> status) буцаана.
 * Хувийн үнэ/өртөг/захиалагчийн мэдээлэл ОГТ ил гаргахгүй.
 */
function doGet() {
  try {
    const ss = getSpreadsheet_();
    const sheet = ss.getSheetByName(SHEET_STATUS);
    if (!sheet) return jsonOutput_({ ok: false, error: 'StoreStatus tab missing' });

    const lastRow = sheet.getLastRow();
    const statuses = {};
    if (lastRow > 1) {
      const rows = sheet.getRange(2, 1, lastRow - 1, 5).getValues();
      rows.forEach((r) => {
        const id = String(r[0] || '').trim();
        const st = String(r[4] || 'available').trim().toLowerCase();
        if (id) statuses[id] = st;
      });
    }
    return jsonOutput_({ ok: true, statuses: statuses, updatedAt: new Date().toISOString() });
  } catch (err) {
    return jsonOutput_({ ok: false, error: String(err) });
  }
}

/**
 * Сайт дээр захиалга илгээхэд дуудагдана.
 * - Давхардсан захиалгаас LockService-ээр хамгаална
 * - StoreStatus төлөвийг `reserved` (эсвэл `sold`) болгоно
 * - Orders таб дээр мөр нэмнэ
 * - OWNER_EMAIL руу шууд Gmail мэдэгдэл явуулна
 */
function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const body = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    const productIds = Array.isArray(body.productIds)
      ? body.productIds.map((id) => String(id).trim()).filter(Boolean)
      : [];

    if (!body.name || !body.phone || productIds.length === 0) {
      return jsonOutput_({ ok: false, error: 'invalid_payload' });
    }

    const ss = getSpreadsheet_();
    const statusSheet = ss.getSheetByName(SHEET_STATUS);
    const ordersSheet = ss.getSheetByName(SHEET_ORDERS);
    if (!statusSheet || !ordersSheet) {
      return jsonOutput_({ ok: false, error: 'missing_tabs' });
    }

    const lastRow = statusSheet.getLastRow();
    const rows = lastRow > 1 ? statusSheet.getRange(2, 1, lastRow - 1, 7).getValues() : [];
    const rowById = {};
    rows.forEach((r, idx) => {
      const id = String(r[0] || '').trim();
      if (id) rowById[id] = { rowNum: idx + 2, status: String(r[4] || 'available').trim().toLowerCase(), name: r[1] };
    });

    // Check if any selected iPod is already reserved or sold
    const alreadyTaken = productIds.filter((id) => rowById[id] && rowById[id].status !== 'available');
    if (alreadyTaken.length > 0) {
      return jsonOutput_({ ok: false, error: 'already_taken', ids: alreadyTaken });
    }

    const now = new Date();
    const updatedStatuses = {};
    productIds.forEach((id) => {
      if (rowById[id]) {
        const rn = rowById[id].rowNum;
        statusSheet.getRange(rn, 5).setValue(AUTO_ORDER_STATUS);
        statusSheet.getRange(rn, 6).setValue(now);
        statusSheet.getRange(rn, 7).setValue(body.name + ' (' + body.phone + ')');
        updatedStatuses[id] = AUTO_ORDER_STATUS;
      }
    });

    ordersSheet.appendRow([
      now,
      body.name,
      String(body.phone),
      body.delivery || '',
      productIds.join(', '),
      body.summary || '',
      body.total || '',
      body.notes || '',
      AUTO_ORDER_STATUS,
    ]);

    const sheetUrl = ss.getUrl();
    const emailBody = [
      'Шинэ iPod захиалга орж ирлээ!',
      '',
      'Захиалагч: ' + body.name,
      'Утас: ' + body.phone,
      'Хүлээн авах: ' + (body.delivery || ''),
      'Нийт дүн: ' + (body.total || ''),
      '',
      'Бараа:',
      body.summary || productIds.join(', '),
      '',
      'Тэмдэглэл: ' + (body.notes || 'Байхгүй'),
      '',
      'Автоматаар тавьсан төлөв: ' + AUTO_ORDER_STATUS.toUpperCase(),
      'Төлбөр шалгаад Sheet дээр sold / available болгох:',
      sheetUrl,
    ].join('\n');

    MailApp.sendEmail({
      to: OWNER_EMAIL,
      subject: 'Шинэ iPod захиалга — ' + body.name + ' (' + (body.total || '') + ')',
      body: emailBody,
    });

    // (Сонголт) Хэрэв Apps Script → Services → Tasks API нэмбэл эндээс Google Task үүсгэж болно:
    // Tasks.Tasks.insert({ title: 'iPod захиалга: ' + body.name + ' (' + body.phone + ')', notes: body.summary }, '@default');

    return jsonOutput_({
      ok: true,
      appliedStatus: AUTO_ORDER_STATUS,
      statuses: updatedStatuses,
    });
  } catch (err) {
    return jsonOutput_({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
}
