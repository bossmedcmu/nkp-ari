/**
 * Google Apps Script Web App API สำหรับดึงข้อมูลคลินิก ARI โรงพยาบาลนครพิงค์ (Private Sheet)
 *
 * วิธีตั้งค่า:
 * 1. นำโค้ดนี้ไปวางใน Google Apps Script (https://script.google.com) โดยใช้บัญชีที่มีสิทธิ์เข้าถึงชีท
 * 2. ไปที่ Project Settings -> Script Properties เพิ่ม property ชื่อ APPS_SCRIPT_API_KEY (กำหนดรหัสลับยาวๆ เอง)
 * 3. กด Deploy -> New deployment -> Web app -> Execute as: Me -> Who has access: Anyone
 * 4. นำ Web App URL และ API Key ไปใส่ใน GitHub Secrets: APPS_SCRIPT_URL และ APPS_SCRIPT_API_KEY
 */

const FISCAL_YEAR_SOURCES = [
  {
    label: 'คลินิก ARI โรงพยาบาลนครพิงค์ (ชีทหลัก)',
    fiscalYearHint: '2569',
    ari: {
      spreadsheetId: '1U2R5NG8FOHQYcdK-HKDSAhU_aivBaS1dcIqAKaZSI9c',
      gid: 353739758,
    },
  },
  // เมื่อขึ้นปีงบประมาณใหม่ หากสร้างไฟล์ Google Sheet แยก สามารถเพิ่ม block ใหม่ด้านล่างนี้ได้เลย:
  // {
  //   label: 'ปีงบประมาณ 2571',
  //   fiscalYearHint: '2571',
  //   ari: { spreadsheetId: 'SPREADSHEET_ID_ARI_2571', gid: 0 },
  // },
];

function timingSafeEqualStr(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) {
    return false;
  }
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

function doPost(e) {
  try {
    const rawBody = e && e.postData && e.postData.contents ? e.postData.contents : '{}';
    const payload = JSON.parse(rawBody);
    const expectedKey = PropertiesService.getScriptProperties().getProperty('APPS_SCRIPT_API_KEY') || '';

    if (
      !expectedKey ||
      !payload ||
      typeof payload !== 'object' ||
      typeof payload.apiKey !== 'string' ||
      !timingSafeEqualStr(payload.apiKey, expectedKey)
    ) {
      return jsonResponse({ ok: false, error: 'Unauthorized request' });
    }

    const ariRows = [];
    const sources = [];

    FISCAL_YEAR_SOURCES.forEach(function (src) {
      const ariResult = src.ari ? readSheetByGid(src.ari.spreadsheetId, src.ari.gid, src.fiscalYearHint) : [];

      ariResult.forEach(function (r) {
        ariRows.push(r);
      });

      sources.push({
        label: src.label,
        ariCount: ariResult.length,
      });
    });

    const fetchedAt = Utilities.formatDate(new Date(), 'Asia/Bangkok', "yyyy-MM-dd'T'HH:mm:ss'+07:00'");

    return jsonResponse({
      ok: true,
      fetchedAt: fetchedAt,
      sources: sources,
      ariRows: ariRows,
    });
  } catch (err) {
    Logger.log(err);
    return jsonResponse({
      ok: false,
      error: 'Unable to process request',
    });
  }
}

function doGet() {
  return jsonResponse({
    ok: true,
    status: 'NKP ARI Clinic API ready (use POST with apiKey)',
  });
}

function readSheetByGid(spreadsheetId, targetGid, fiscalYearHint) {
  if (!spreadsheetId) return [];
  const ss = SpreadsheetApp.openById(spreadsheetId);
  const sheets = ss.getSheets();
  let targetSheet = null;

  for (let i = 0; i < sheets.length; i++) {
    if (Number(sheets[i].getSheetId()) === Number(targetGid)) {
      targetSheet = sheets[i];
      break;
    }
  }
  if (!targetSheet && sheets.length > 0) {
    targetSheet = sheets[0];
  }
  if (!targetSheet) return [];

  const values = targetSheet.getDataRange().getValues();
  if (!values || values.length < 2) return [];

  const headers = values[0].map(function (h) {
    return String(h || '').replace(/\s+/g, ' ').trim();
  });

  const rows = [];
  for (let r = 1; r < values.length; r++) {
    const rowArr = values[r];
    const hasAnyValue = rowArr.some(function (cell) {
      return cell !== '' && cell !== null && cell !== undefined;
    });
    if (!hasAnyValue) continue;

    const obj = { _sourceFiscalHint: fiscalYearHint || '' };
    for (let c = 0; c < headers.length; c++) {
      const key = headers[c];
      if (!key) continue;
      const cell = rowArr[c];
      let formattedValue;
      if (Object.prototype.toString.call(cell) === '[object Date]' && !isNaN(cell.getTime())) {
        if (key.indexOf('ประทับเวลา') !== -1) {
          formattedValue = Utilities.formatDate(cell, 'Asia/Bangkok', 'yyyy-MM-dd HH:mm:ss');
        } else {
          formattedValue = Utilities.formatDate(cell, 'Asia/Bangkok', 'yyyy-MM-dd');
        }
      } else {
        formattedValue = cell === null || cell === undefined ? '' : String(cell).trim();
      }
      if (
        Object.prototype.hasOwnProperty.call(obj, key) &&
        obj[key] !== '' &&
        formattedValue === ''
      ) {
        continue;
      }
      obj[key] = formattedValue;
    }
    rows.push(obj);
  }
  return rows;
}

function jsonResponse(data) {
  return ContentService.createTextOutput(JSON.stringify(data)).setMimeType(ContentService.MimeType.JSON);
}
