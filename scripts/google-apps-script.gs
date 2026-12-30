/**
 * iPod Mongolia — Google Sheets + Apps Script Inventory & Order Backend
 * Spreadsheet ID: 1_K9d4M7gTbYzh91ZUan0Fg0HoC-pdDzfgOCwhX5LjLM
 *
 * Existing sheet upgrade steps:
 * 1. Open Google Sheet → Extensions → Apps Script
 * 2. Replace ALL code with this file → Save (Cmd+S)
 * 3. Select `seedStoreStatus` → Run (safe to re-run! Adds missing `serial` / `ordered_at`
 *    columns & fills verified serial numbers WITHOUT overwriting existing statuses!)
 * 4. Click Deploy → Manage deployments → Pencil icon (Edit) → Version: New version → Deploy
 *    (IMPORTANT: use Manage deployments so your existing /exec URL stays the SAME!)
 */

const SHEET_STATUS = 'StoreStatus';
const SHEET_ORDERS = 'Orders';
const OWNER_EMAIL = 'chuluunbaatar@gmail.com';
const ORDER_CC_EMAIL = 'info@ipodmongolia.store';
const TIMEZONE = 'Asia/Ulaanbaatar';

// Захиалга орж ирмэгц автоматаар тавих төлөв:
// 'reserved' = шар ЗАХИАЛГАТАЙ (гүйлгээ шалгаад 'sold' эсвэл 'available' болгоно)
// 'sold'     = шууд улаан ЗАРАГДСАН
const AUTO_ORDER_STATUS = 'reserved';

const STATUS_HEADERS = ['id', 'name', 'subtitle', 'price', 'status', 'updated_at', 'note', 'serial', 'ordered_at'];
const ORDER_HEADERS = [
  'created_at', 'order_date', 'order_time', 'name', 'phone', 'delivery',
  'product_ids', 'serials', 'items', 'total_num', 'total', 'notes', 'payment_status'
];

// [id, name, subtitle, price, defaultStatus, verifiedSerial]
const INITIAL_PRODUCTS = [
  ['classic-sd64-2000mah-800k', 'iPod Classic (64GB SD Mod)', '64GB SD · 2000mAh · Хар · Хайрцагтай', 800000, 'available', ''],
  ['classic-6-black-80gb', 'iPod Classic 6th Gen', '80GB · Хар (Matte Black)', 500000, 'sold', ''],
  ['classic-5-black-60gb-pqtxl', 'iPod Video 5th Gen', '60GB · Хар (A1136 · SN: ...PQTXL)', 700000, 'available', '4J5514PQTXL'],
  ['classic-5-black-60gb-a8txn', 'iPod Video 5th Gen', '60GB · Хар (A1136 · SN: ...A8TXN)', 500000, 'available', '8K6090A8TXN'],
  ['classic-5-white-30gb-vkv9k', 'iPod Video 5th Gen', '30GB · Цагаан (A1136 · SN: ...VKV9K)', 400000, 'available', '8K7280VKV9K'],
  ['classic-5-black-30gb-jv9m', 'iPod Video 5th Gen', '30GB · Хар (A1136 · SN: ...JV9M)', 400000, 'available', '9C706A1JV9M'],
  ['classic-4-u2-20gb', 'iPod 4th Gen (Хар нүүр)', '20GB · Хар нүүр, цагаан Click Wheel (A1059 · SN: ...GPS9)', 350000, 'available', 'JQ515WEGPS9'],
  ['classic-3-white-20gb', 'iPod 3rd Gen (Touch Buttons)', 'Бодит 20GB (Арын гэр 15GB) · Цагаан', 350000, 'available', 'GQ40802HNLW'],
  ['classic-3-white-10gb', 'iPod 3rd Gen (Touch Buttons)', '10GB · Цагаан (A1040)', 300000, 'available', 'JQ3457G7NRH'],
  ['classic-4-photo-20gb', 'iPod 4th Gen Photo', '20GB · Цагаан (Color Display)', 450000, 'available', 'JQ5393W8TDS'],
  ['classic-4-mono-40gb-a', 'iPod 4th Gen (Click Wheel)', '40GB · Цагаан (A1059 Mono)', 350000, 'available', 'JQ429KMGPQ7'],
  ['classic-4-mono-40gb-b', 'iPod 4th Gen (Click Wheel #2)', '40GB · Цагаан (A1059 Mono)', 230000, 'sold', ''],
  ['nano-4-orange-8gb', 'iPod Nano 4th Gen', '8GB · Улбар шар (Orange)', 200000, 'available', '5K9430DF3QW'],
  ['nano-4-blue-8gb-b', 'iPod Nano 4th Gen', '8GB · Цэнхэр (SN: ...Z3QS)', 200000, 'available', '6U842AMZ3QS'],
  ['nano-4-blue-8gb', 'iPod Nano 4th Gen', '8GB · Цэнхэр (Electric Blue)', 180000, 'sold', '5U847EF03QU'],
  ['nano-4-pink-4gb', 'iPod Nano 4th Gen', '4GB · Ягаан (Magenta Pink)', 170000, 'sold', 'YM83540W37H'],
  ['mini-1-blue-4gb', 'iPod Mini (1st Gen)', '4GB · Мөсөн Цэнхэр (Ice Blue)', 200000, 'available', 'JQ4334RCQKL'],
  ['mini-1-pink-4gb', 'iPod Mini (1st Gen)', '4GB · Ягаан (Pink)', 200000, 'available', 'YM4526LSQKK'],
  ['nano-6-pink-8gb', 'iPod Nano 6th Gen', '8GB · Ягаан (Pink)', 300000, 'sold', ''],
  ['nano-6-blue-8gb', 'iPod Nano 6th Gen', '8GB · Цэнхэр (Blue)', 300000, 'available', ''],
  ['nano-2-silver-2gb-b', 'iPod Nano 2nd Gen (#2)', '2GB · Мөнгөлөг (Silver)', 150000, 'available', '7K636FF8VQ5'],
  ['nano-2-silver-2gb', 'iPod Nano 2nd Gen', '2GB · Мөнгөлөг (Silver)', 120000, 'sold', '5U711E8RVQ5'],
  ['classic-5-white-sold', 'iPod Classic 5th Gen', 'Цагаан · Оригинал хайрцагтай', '', 'sold', ''],
];

function getSpreadsheet_() {
  return SpreadsheetApp.getActiveSpreadsheet();
}

function jsonOutput_(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function ensureHeaders_(sheet, requiredHeaders) {
  const lastCol = Math.max(sheet.getLastColumn(), 1);
  const current = sheet.getLastRow() >= 1
    ? sheet.getRange(1, 1, 1, lastCol).getValues()[0].map((h) => String(h || '').trim())
    : [];

  if (current.length === 0 || current.every((h) => !h)) {
    sheet.getRange(1, 1, 1, requiredHeaders.length).setValues([requiredHeaders]).setFontWeight('bold');
    sheet.setFrozenRows(1);
    return requiredHeaders.slice();
  }

  let nextCol = current.length + 1;
  requiredHeaders.forEach((h) => {
    if (current.indexOf(h) === -1) {
      sheet.getRange(1, nextCol).setValue(h).setFontWeight('bold');
      current.push(h);
      nextCol++;
    }
  });
  sheet.setFrozenRows(1);
  return current;
}

function getHeaderMap_(sheet) {
  const lastCol = Math.max(sheet.getLastColumn(), 1);
  const headers = sheet.getRange(1, 1, 1, lastCol).getValues()[0].map((h) => String(h || '').trim());
  const map = {};
  headers.forEach((h, i) => {
    if (h) map[h] = i + 1; // 1-indexed column number
  });
  return { headers, map };
}

function formatDateTime_(d) {
  return Utilities.formatDate(d, TIMEZONE, 'yyyy-MM-dd HH:mm:ss');
}

function parseNumericTotal_(val, fallbackText) {
  if (typeof val === 'number' && !isNaN(val)) return val;
  const digits = String(val || fallbackText || '').replace(/[^\d]/g, '');
  return digits ? Number(digits) : '';
}

/**
 * Нэг удаа эсвэл шинэчлэлийн дараа гараар Run хийнэ.
 * Хуучин мөрүүдийн төлөвийг дарж устгахгүй; шинэ `serial` / `ordered_at` баганууд болон
 * тодорхой байгаа сериал дугааруудыг нөхөж оруулна.
 */
function seedStoreStatus() {
  const ss = getSpreadsheet_();
  const nowStr = formatDateTime_(new Date());

  let statusSheet = ss.getSheetByName(SHEET_STATUS);
  if (!statusSheet) statusSheet = ss.insertSheet(SHEET_STATUS);
  ensureHeaders_(statusSheet, STATUS_HEADERS);
  const { map: sMap } = getHeaderMap_(statusSheet);

  const lastRow = statusSheet.getLastRow();
  const rowById = {};
  if (lastRow > 1) {
    const idVals = statusSheet.getRange(2, sMap.id, lastRow - 1, 1).getValues();
    idVals.forEach((r, i) => {
      const id = String(r[0] || '').trim();
      if (id) rowById[id] = i + 2;
    });
  }

  INITIAL_PRODUCTS.forEach((p) => {
    const [id, name, subtitle, price, defaultStatus, serial] = p;
    if (rowById[id]) {
      // Fill serial only if currently blank
      if (serial && sMap.serial) {
        const curSn = String(statusSheet.getRange(rowById[id], sMap.serial).getValue() || '').trim();
        if (!curSn) statusSheet.getRange(rowById[id], sMap.serial).setValue(serial);
      }
    } else {
      const newRow = new Array(Object.keys(sMap).length).fill('');
      if (sMap.id) newRow[sMap.id - 1] = id;
      if (sMap.name) newRow[sMap.name - 1] = name;
      if (sMap.subtitle) newRow[sMap.subtitle - 1] = subtitle;
      if (sMap.price) newRow[sMap.price - 1] = price;
      if (sMap.status) newRow[sMap.status - 1] = defaultStatus;
      if (sMap.updated_at) newRow[sMap.updated_at - 1] = nowStr;
      if (sMap.serial) newRow[sMap.serial - 1] = serial;
      statusSheet.appendRow(newRow);
    }
  });

  if (sMap.status) {
    const rule = SpreadsheetApp.newDataValidation()
      .requireValueInList(['available', 'reserved', 'sold'], true)
      .setAllowInvalid(false)
      .build();
    statusSheet.getRange(2, sMap.status, Math.max(statusSheet.getLastRow(), 50), 1).setDataValidation(rule);
  }
  if (sMap.updated_at) statusSheet.getRange(2, sMap.updated_at, Math.max(statusSheet.getLastRow(), 50), 1).setNumberFormat('yyyy-mm-dd hh:mm:ss');
  if (sMap.ordered_at) statusSheet.getRange(2, sMap.ordered_at, Math.max(statusSheet.getLastRow(), 50), 1).setNumberFormat('yyyy-mm-dd hh:mm:ss');

  let ordersSheet = ss.getSheetByName(SHEET_ORDERS);
  if (!ordersSheet) ordersSheet = ss.insertSheet(SHEET_ORDERS);
  ensureHeaders_(ordersSheet, ORDER_HEADERS);
}

/**
 * Сайт ачаалах үед бүх iPod-ийн төлөв (id -> status) болон үнийг (id -> price) буцаана.
 */
function doGet() {
  try {
    const ss = getSpreadsheet_();
    const sheet = ss.getSheetByName(SHEET_STATUS);
    if (!sheet) return jsonOutput_({ ok: false, error: 'StoreStatus tab missing' });

    const { map } = getHeaderMap_(sheet);
    const lastRow = sheet.getLastRow();
    const lastCol = Math.max(sheet.getLastColumn(), 1);
    const statuses = {};
    const prices = {};

    if (lastRow > 1 && map.id && map.status) {
      const rows = sheet.getRange(2, 1, lastRow - 1, lastCol).getValues();
      rows.forEach((r) => {
        const id = String(r[map.id - 1] || '').trim();
        if (!id) return;
        const st = String(r[map.status - 1] || 'available').trim().toLowerCase();
        statuses[id] = st;
        if (map.price) {
          const parsedPrice = parseNumericTotal_(r[map.price - 1], '');
          if (typeof parsedPrice === 'number' && !isNaN(parsedPrice) && parsedPrice > 0) {
            prices[id] = parsedPrice;
          }
        }
      });
    }
    return jsonOutput_({ ok: true, statuses: statuses, prices: prices, updatedAt: new Date().toISOString() });
  } catch (err) {
    return jsonOutput_({ ok: false, error: String(err) });
  }
}

/**
 * Сайт дээр захиалга илгээхэд дуудагдана.
 * - LockService-ээр давхар захиалгаас хамгаална
 * - StoreStatus дээр `status`, `ordered_at`, `updated_at`, `note` шинэчилнэ
 * - Orders дээр огноо (`order_date`), цаг (`order_time`), `serials`, тоон дүн (`total_num`) бүхий мөр нэмнэ
 * - OWNER_EMAIL руу сериал болон огноотой шууд Gmail мэдэгдэл илгээнэ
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

    ensureHeaders_(statusSheet, STATUS_HEADERS);
    ensureHeaders_(ordersSheet, ORDER_HEADERS);
    const { map: sMap } = getHeaderMap_(statusSheet);
    const { headers: oHeaders, map: oMap } = getHeaderMap_(ordersSheet);

    const lastRow = statusSheet.getLastRow();
    const lastCol = Math.max(statusSheet.getLastColumn(), 1);
    const rows = lastRow > 1 ? statusSheet.getRange(2, 1, lastRow - 1, lastCol).getValues() : [];

    const rowById = {};
    rows.forEach((r, idx) => {
      const id = String(r[sMap.id - 1] || '').trim();
      if (id) {
        rowById[id] = {
          rowNum: idx + 2,
          status: String(r[sMap.status - 1] || 'available').trim().toLowerCase(),
          name: sMap.name ? r[sMap.name - 1] : id,
          serial: sMap.serial ? String(r[sMap.serial - 1] || '').trim() : '',
        };
      }
    });

    const alreadyTaken = productIds.filter((id) => rowById[id] && rowById[id].status !== 'available');
    if (alreadyTaken.length > 0) {
      return jsonOutput_({ ok: false, error: 'already_taken', ids: alreadyTaken });
    }

    const now = new Date();
    const dateStr = Utilities.formatDate(now, TIMEZONE, 'yyyy-MM-dd');
    const timeStr = Utilities.formatDate(now, TIMEZONE, 'HH:mm:ss');
    const dateTimeStr = dateStr + ' ' + timeStr;
    const totalNum = parseNumericTotal_(body.totalNum, body.total);

    const updatedStatuses = {};
    const serialList = [];

    productIds.forEach((id) => {
      if (rowById[id]) {
        const rn = rowById[id].rowNum;
        if (sMap.status) statusSheet.getRange(rn, sMap.status).setValue(AUTO_ORDER_STATUS);
        if (sMap.ordered_at) statusSheet.getRange(rn, sMap.ordered_at).setValue(dateTimeStr);
        if (sMap.updated_at) statusSheet.getRange(rn, sMap.updated_at).setValue(dateTimeStr);
        if (sMap.note) statusSheet.getRange(rn, sMap.note).setValue(body.name + ' (' + body.phone + ') — ' + dateStr);
        updatedStatuses[id] = AUTO_ORDER_STATUS;
        if (rowById[id].serial) serialList.push(rowById[id].serial);
      }
    });

    const serialsStr = serialList.join(', ');
    const orderRow = new Array(oHeaders.length).fill('');
    if (oMap.created_at) orderRow[oMap.created_at - 1] = dateTimeStr;
    if (oMap.order_date) orderRow[oMap.order_date - 1] = dateStr;
    if (oMap.order_time) orderRow[oMap.order_time - 1] = timeStr;
    if (oMap.name) orderRow[oMap.name - 1] = body.name;
    if (oMap.phone) orderRow[oMap.phone - 1] = String(body.phone);
    if (oMap.delivery) orderRow[oMap.delivery - 1] = body.delivery || '';
    if (oMap.product_ids) orderRow[oMap.product_ids - 1] = productIds.join(', ');
    if (oMap.serials) orderRow[oMap.serials - 1] = serialsStr;
    if (oMap.items) orderRow[oMap.items - 1] = body.summary || '';
    if (oMap.total_num) orderRow[oMap.total_num - 1] = totalNum;
    if (oMap.total) orderRow[oMap.total - 1] = body.total || '';
    if (oMap.notes) orderRow[oMap.notes - 1] = body.notes || '';
    if (oMap.payment_status) orderRow[oMap.payment_status - 1] = AUTO_ORDER_STATUS;
    ordersSheet.appendRow(orderRow);

    const sheetUrl = ss.getUrl();
    const emailBody = [
      'Шинэ iPod захиалга орж ирлээ!',
      '',
      'Захиалсан огноо: ' + dateTimeStr + ' (УБ цаг)',
      'Захиалагч: ' + body.name,
      'Утас: ' + body.phone,
      'Хүлээн авах: ' + (body.delivery || ''),
      'Нийт дүн: ' + (body.total || ''),
      serialsStr ? 'Сериал дугаар: ' + serialsStr : '',
      '',
      'Бараа:',
      body.summary || productIds.join(', '),
      '',
      'Тэмдэглэл: ' + (body.notes || 'Байхгүй'),
      '',
      'Автоматаар тавьсан төлөв: ' + AUTO_ORDER_STATUS.toUpperCase(),
      'Төлбөр шалгаад Sheet дээр sold / available болгох:',
      sheetUrl,
    ].filter((line, idx, arr) => line !== '' || arr[idx - 1] !== '').join('\n');

    MailApp.sendEmail({
      to: OWNER_EMAIL,
      cc: ORDER_CC_EMAIL,
      replyTo: ORDER_CC_EMAIL,
      subject: 'Шинэ iPod захиалга — ' + body.name + ' (' + (body.total || '') + ') [' + dateStr + ']',
      body: emailBody,
    });

    const tgMessage = [
      '🛒 Шинэ iPod захиалга!',
      '',
      '📅 ' + dateTimeStr + ' (УБ)',
      '👤 ' + body.name + ' · ' + body.phone,
      '🚚 ' + (body.delivery || ''),
      '💰 Нийт: ' + (body.total || ''),
      serialsStr ? '🔢 Сериал: ' + serialsStr : '',
      '',
      '📦 Бараа:',
      body.summary || productIds.join(', '),
      body.notes && body.notes !== 'Байхгүй' ? '\n📝 ' + body.notes : '',
      '',
      'Төлөв: ' + AUTO_ORDER_STATUS.toUpperCase(),
      sheetUrl,
    ].filter((line) => line !== '').join('\n');

    sendTelegramNotification_(tgMessage);

    return jsonOutput_({
      ok: true,
      appliedStatus: AUTO_ORDER_STATUS,
      statuses: updatedStatuses,
      orderedAt: dateTimeStr,
    });
  } catch (err) {
    return jsonOutput_({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
}

/**
 * Telegram Bot мэдэгдэл илгээнэ (token, chat_id-г Project Settings → Script Properties-д хадгална).
 * Түлхүүр тохируулаагүй бол алдаа өгөхгүйгээр алгасна.
 */
function sendTelegramNotification_(text) {
  try {
    const props = PropertiesService.getScriptProperties();
    const token = String(props.getProperty('TELEGRAM_BOT_TOKEN') || '').trim();
    const chatId = String(props.getProperty('TELEGRAM_CHAT_ID') || '').trim();
    if (!token || !chatId) return false;

    const res = UrlFetchApp.fetch('https://api.telegram.org/bot' + token + '/sendMessage', {
      method: 'post',
      contentType: 'application/json',
      payload: JSON.stringify({
        chat_id: chatId,
        text: text,
        disable_web_page_preview: true,
      }),
      muteHttpExceptions: true,
    });
    return res.getResponseCode() === 200;
  } catch (err) {
    console.error('Telegram notification error:', err);
    return false;
  }
}

/**
 * Script Properties-д TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID хийсний дараа
 * энэ функцийг 1 удаа Run хийж Telegram руу туршилтын мэдэгдэл илгээн шалгана.
 */
function testTelegramNotification() {
  const ok = sendTelegramNotification_(
    '✅ iPod Mongolia Telegram мэдэгдэл амжилттай холбогдлоо!\n' + formatDateTime_(new Date())
  );
  if (!ok) {
    throw new Error('Telegram илгээж чадсангүй. Script Properties дээрх TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID болон бот руу /start дарсан эсэхээ шалгана уу.');
  }
}
