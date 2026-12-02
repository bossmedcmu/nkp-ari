/**
 * Helper สำหรับจัดการวันเวลาในเขตเวลาประเทศไทย (Asia/Bangkok, GMT+7)
 * ห้ามใช้ .toISOString().split('T') เพื่อป้องกันปัญหาวันที่ถอยหลัง 1 วันช่วง 00:00-06:59 น.
 */

const BANGKOK_TZ = 'Asia/Bangkok';

export const THAI_MONTHS_SHORT = [
  'ม.ค.',
  'ก.พ.',
  'มี.ค.',
  'เม.ย.',
  'พ.ค.',
  'มิ.ย.',
  'ก.ค.',
  'ส.ค.',
  'ก.ย.',
  'ต.ค.',
  'พ.ย.',
  'ธ.ค.',
];

export const THAI_MONTHS_FULL = [
  'มกราคม',
  'กุมภาพันธ์',
  'มีนาคม',
  'เมษายน',
  'พฤษภาคม',
  'มิถุนายน',
  'กรกฎาคม',
  'สิงหาคม',
  'กันยายน',
  'ตุลาคม',
  'พฤศจิกายน',
  'ธันวาคม',
];

export const THAI_DAYS_SHORT = ['อา.', 'จ.', 'อ.', 'พ.', 'พฤ.', 'ศ.', 'ส.'];

export const THAI_WEEKDAYS = [
  'อาทิตย์',
  'จันทร์',
  'อังคาร',
  'พุธ',
  'พฤหัสบดี',
  'ศุกร์',
  'เสาร์',
];

export const DAILY_THEMES = [
  { dayIndex: 0, name: 'วันอาทิตย์ — โทนแดงกุหลาบพาสเทล', shortName: 'อาทิตย์', colorHex: '#fb7185' },
  { dayIndex: 1, name: 'วันจันทร์ — โทนเหลืองครีมพาสเทล', shortName: 'จันทร์', colorHex: '#eab308' },
  { dayIndex: 2, name: 'วันอังคาร — โทนชมพูพาสเทล', shortName: 'อังคาร', colorHex: '#f472b6' },
  { dayIndex: 3, name: 'วันพุธ — โทนเขียวมินต์พาสเทล', shortName: 'พุธ', colorHex: '#10b981' },
  { dayIndex: 4, name: 'วันพฤหัสบดี — โทนส้มพีชพาสเทล', shortName: 'พฤหัส', colorHex: '#f97316' },
  { dayIndex: 5, name: 'วันศุกร์ — โทนฟ้าทะเลสดใส', shortName: 'ศุกร์', colorHex: '#0891b2' },
  { dayIndex: 6, name: 'วันเสาร์ — โทนม่วงลาเวนเดอร์พาสเทล', shortName: 'เสาร์', colorHex: '#8b5cf6' },
];

export function getBangkokDateParts(date = new Date()) {
  const d = date instanceof Date ? date : new Date(date);
  if (Number.isNaN(d.getTime())) {
    return getBangkokDateParts(new Date());
  }
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone: BANGKOK_TZ,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    weekday: 'short',
    hour12: false,
  });
  const parts = {};
  for (const part of formatter.formatToParts(d)) {
    if (part.type !== 'literal') {
      parts[part.type] = part.value;
    }
  }
  const weekdayMap = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
  const hourNum = Number(parts.hour) === 24 ? 0 : Number(parts.hour);
  return {
    year: Number(parts.year),
    month: Number(parts.month),
    day: Number(parts.day),
    hour: hourNum,
    minute: Number(parts.minute),
    second: Number(parts.second),
    dayOfWeek: weekdayMap[parts.weekday] ?? 0,
    dateKey: `${parts.year}-${parts.month}-${parts.day}`,
  };
}

export function getBangkokDayOfWeek(date = new Date()) {
  return getBangkokDateParts(date).dayOfWeek;
}

export function getBangkokNowIso() {
  const p = getBangkokDateParts(new Date());
  const pad = (n) => String(n).padStart(2, '0');
  return `${p.year}-${pad(p.month)}-${pad(p.day)}T${pad(p.hour)}:${pad(p.minute)}:${pad(p.second)}+07:00`;
}

/**
 * แปลงสตริงวันที่ (YYYY-MM-DD, DD/MM/YYYY, หรือ ISO timestamp) เป็น { year, month, day } ค.ศ.
 */
export function parseDateString(dateStr) {
  if (!dateStr) return null;
  const raw = String(dateStr).trim();

  // ISO / YYYY-MM-DD
  const isoMatch = raw.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (isoMatch) {
    let year = Number(isoMatch[1]);
    const month = Number(isoMatch[2]);
    const day = Number(isoMatch[3]);
    if (year > 2400) year -= 543;
    if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
      return { year, month, day };
    }
  }

  // DD/MM/YYYY หรือ M/D/YYYY (Google Forms / Sheets)
  const slashMatch = raw.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
  if (slashMatch) {
    const first = Number(slashMatch[1]);
    const second = Number(slashMatch[2]);
    let year = Number(slashMatch[3]);
    if (year > 2400) year -= 543;

    // รองรับทั้ง DD/MM/YYYY (มาตรฐานไทย) และ M/D/YYYY (กรณี second > 12)
    let day = first;
    let month = second;
    if (month > 12 && day <= 12) {
      month = first;
      day = second;
    }
    if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
      return { year, month, day };
    }
  }

  return null;
}

export const parseDateFlexible = parseDateString;

export function toDateKey(dateStr) {
  const p = parseDateString(dateStr);
  if (!p) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${p.year}-${pad(p.month)}-${pad(p.day)}`;
}

/**
 * คำนวณปีงบประมาณไทย (พ.ศ.): 1 ต.ค. - 30 ก.ย.
 * ตัวอย่าง: 2026-10-01 -> 2570, 2026-09-30 -> 2569
 */
export function getThaiFiscalYear(dateStr) {
  const p = parseDateString(dateStr);
  if (!p) return null;
  const beYear = p.year + 543;
  return p.month >= 10 ? beYear + 1 : beYear;
}

/**
 * คำนวณไตรมาสปีงบประมาณไทย (1-4): Q1: ต.ค.-ธ.ค., Q2: ม.ค.-มี.ค., Q3: เม.ย.-มิ.ย., Q4: ก.ค.-ก.ย.
 */
export function getThaiFiscalQuarter(dateStr) {
  const p = parseDateString(dateStr);
  if (!p) return null;
  if (p.month >= 10) return 1;
  if (p.month <= 3) return 2;
  if (p.month <= 6) return 3;
  return 4;
}

export function getDayOfWeekFromDateKey(dateKey) {
  const p = parseDateString(dateKey);
  if (!p) return null;
  const d = new Date(Date.UTC(p.year, p.month - 1, p.day, 12, 0, 0));
  return d.getUTCDay();
}

export function getThaiWeekdayLabel(dayIndex) {
  return THAI_WEEKDAYS[dayIndex] || '';
}

export function getThaiMonthLabel(monthNum, short = false) {
  const idx = Number(monthNum) - 1;
  if (idx < 0 || idx > 11) return '';
  return short ? THAI_MONTHS_SHORT[idx] : THAI_MONTHS_FULL[idx];
}

export function formatThaiDate(dateStr, shortMonth = true) {
  const p = parseDateString(dateStr);
  if (!p) return '-';
  const beYear = p.year + 543;
  const mLabel = getThaiMonthLabel(p.month, shortMonth);
  return `${p.day} ${mLabel} ${beYear}`;
}

export function formatThaiDateShort(dateStr) {
  const p = parseDateString(dateStr);
  if (!p) return '-';
  const beShort = String(p.year + 543).slice(-2);
  const mLabel = getThaiMonthLabel(p.month, true);
  return `${p.day} ${mLabel} ${beShort}`;
}

export function formatThaiDateSlash(dateStr) {
  const p = parseDateString(dateStr);
  if (!p) return '-';
  return `${p.day}/${p.month}/${p.year + 543}`;
}

export function getCalendarBeYearForFiscalMonth(fiscalYear, monthNum) {
  if (fiscalYear === null || fiscalYear === undefined || fiscalYear === '' || fiscalYear === 'ALL') {
    return null;
  }
  const fy = Number(fiscalYear);
  const m = Number(monthNum);
  if (!Number.isFinite(fy) || !Number.isFinite(m) || m < 1 || m > 12) {
    return null;
  }
  return m >= 10 ? fy - 1 : fy;
}

export function formatThaiMonthYear(yearCe, monthNum, shortMonth = true) {
  const beYear = Number(yearCe) + 543;
  const mLabel = getThaiMonthLabel(monthNum, shortMonth);
  return `${mLabel} ${beYear}`;
}

export function formatThaiDateTime(dateOrIso) {
  if (!dateOrIso) return 'ยังไม่มีข้อมูลการดึงล่าสุด';
  const d = dateOrIso instanceof Date ? dateOrIso : new Date(dateOrIso);
  if (Number.isNaN(d.getTime())) return String(dateOrIso);
  const p = getBangkokDateParts(d);
  const pad = (n) => String(n).padStart(2, '0');
  const beYear = p.year + 543;
  return `${p.day} ${getThaiMonthLabel(p.month, true)} ${beYear} เวลา ${pad(p.hour)}:${pad(p.minute)}:${pad(p.second)} น.`;
}

export function diffDays(opDateStr, timestampStr) {
  const op = parseDateString(opDateStr);
  const ts = parseDateString(timestampStr);
  if (!op || !ts) return 0;
  const opMs = Date.UTC(op.year, op.month - 1, op.day);
  const tsMs = Date.UTC(ts.year, ts.month - 1, ts.day);
  return Math.round((tsMs - opMs) / 86400000);
}
