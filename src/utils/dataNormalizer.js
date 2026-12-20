/**
 * ตัวแปลงข้อมูลดิบจาก Google Sheets (ฟอร์มเก็บข้อมูล ARI 14 ช่อง + ประทับเวลา)
 * - วันที่ซ้ำจะเลือกใช้แถวล่าสุดตาม "ประทับเวลา" เป็นยอดของวัน (พร้อมเก็บ rawSubmissions รายแถวไว้ตรวจสอบ)
 * - ตรวจความทันเวลาการบันทึก (Timestamp vs วันที่) และความผิดปกติทางตรรกะ (Logical Anomalies)
 */

import {
  diffDays,
  formatThaiDate,
  formatThaiDateShort,
  getDayOfWeekFromDateKey,
  getThaiFiscalQuarter,
  getThaiFiscalYear,
  getThaiMonthLabel,
  getThaiWeekdayLabel,
  parseDateString,
  toDateKey,
} from './thaiTime.js';

export const ARI_METRIC_KEYS = [
  'patients',
  'swab',
  'swabPositive',
  'cxr',
  'lab',
  'tbScreened',
  'tbDetected',
  'mpoxEpidemic',
  'referEr',
  'consultMed',
  'consultEnt',
  'referPcu13',
];

function cleanHeaderKey(key) {
  return String(key || '')
    .replace(/[\s\u00A0]+/g, ' ')
    .trim()
    .toLowerCase();
}

function toSafeInt(val) {
  if (val === null || val === undefined || val === '') return 0;
  if (typeof val === 'number') {
    return Number.isFinite(val) ? Math.max(0, Math.round(val)) : 0;
  }
  const cleaned = String(val).replace(/,/g, '').trim();
  const num = Number(cleaned);
  return Number.isFinite(num) ? Math.max(0, Math.round(num)) : 0;
}

function mapRawRowToFields(rawRow) {
  const mapped = {
    timestampIso: '',
    dateRaw: '',
    patients: 0,
    swab: 0,
    swabPositive: 0,
    cxr: 0,
    lab: 0,
    tbScreened: 0,
    tbDetected: 0,
    mpoxEpidemic: 0,
    referEr: 0,
    consultMed: 0,
    consultEnt: 0,
    referPcu13: 0,
    remarks: '',
    sourceFiscalHint: rawRow?._sourceFiscalHint ? String(rawRow._sourceFiscalHint).trim() : '',
  };

  if (!rawRow || typeof rawRow !== 'object') return mapped;

  for (const [origKey, val] of Object.entries(rawRow)) {
    if (origKey.startsWith('_')) continue;
    const k = cleanHeaderKey(origKey);
    if (!k) continue;

    if (k.includes('ประทับเวลา') || k === 'timestamp') {
      mapped.timestampIso = val === null || val === undefined ? '' : String(val).trim();
    } else if (k === 'วันที่' || k === 'date') {
      mapped.dateRaw = val === null || val === undefined ? '' : String(val).trim();
    } else if (k.includes('ยอดผู้ป่วย') || k === 'patients') {
      mapped.patients = toSafeInt(val);
    } else if (k.includes('triage') || k.includes('swab positive')) {
      mapped.swabPositive = toSafeInt(val);
    } else if (k === 'swab') {
      mapped.swab = toSafeInt(val);
    } else if (k === 'cxr') {
      mapped.cxr = toSafeInt(val);
    } else if (k.includes('ส่งตรวจ lab') || k === 'lab') {
      mapped.lab = toSafeInt(val);
    } else if (k.includes('ตรวจพบผู้ป่วย tb') || k.includes('tb detected')) {
      mapped.tbDetected = toSafeInt(val);
    } else if (k.includes('คัดกรอง tb') || k.includes('tb screened')) {
      mapped.tbScreened = toSafeInt(val);
    } else if (k.includes('mpox') || k.includes('โรคระบาด')) {
      mapped.mpoxEpidemic = toSafeInt(val);
    } else if (k.includes('ส่ง er') || k === 'referer') {
      mapped.referEr = toSafeInt(val);
    } else if (k.includes('consult med')) {
      mapped.consultMed = toSafeInt(val);
    } else if (k.includes('consult ent')) {
      mapped.consultEnt = toSafeInt(val);
    } else if (k.includes('pcu13') || k.includes('ส่งต่อ pcu')) {
      mapped.referPcu13 = toSafeInt(val);
    } else if (k === 'อื่นๆ' || k === 'หมายเหตุ' || k === 'remarks') {
      const text = val === null || val === undefined ? '' : String(val).trim();
      if (text && text !== '-') mapped.remarks = text;
    }
  }

  return mapped;
}

export function detectLogicalAnomalies(record) {
  const anomalies = [];
  if (record.swabPositive > record.swab) {
    anomalies.push({
      code: 'SWAB_POS_EXCEEDS_SWAB',
      label: `Swab+ (${record.swabPositive}) มากกว่า Swab (${record.swab})`,
    });
  }
  if (record.tbDetected > record.tbScreened) {
    anomalies.push({
      code: 'TB_DETECTED_EXCEEDS_SCREENED',
      label: `พบ TB (${record.tbDetected}) มากกว่าคัดกรอง TB (${record.tbScreened})`,
    });
  }
  if (record.swab > record.patients) {
    anomalies.push({
      code: 'SWAB_EXCEEDS_PATIENTS',
      label: `ยอด Swab (${record.swab}) มากกว่ายอดผู้ป่วย (${record.patients})`,
    });
  }
  const totalRef =
    record.referEr + record.consultMed + record.consultEnt + record.referPcu13;
  if (totalRef > record.patients && record.patients > 0) {
    anomalies.push({
      code: 'REFERRAL_EXCEEDS_PATIENTS',
      label: `ยอดส่งต่อรวม (${totalRef}) มากกว่ายอดผู้ป่วย (${record.patients})`,
    });
  }
  return anomalies;
}

export function normalizeAriData(rawRows = []) {
  if (!Array.isArray(rawRows) || rawRows.length === 0) {
    return {
      dailyRecords: [],
      rawCount: 0,
      duplicateDateCount: 0,
    };
  }

  const byDateMap = new Map();
  let validRawCount = 0;

  rawRows.forEach((rawRow, idx) => {
    const f = mapRawRowToFields(rawRow);
    const dateKey = toDateKey(f.dateRaw) || toDateKey(f.timestampIso);
    if (!dateKey) return;

    const parsedDate = parseDateString(dateKey);
    if (!parsedDate) return;

    validRawCount += 1;

    const submission = {
      rowIndex: idx + 1,
      timestampIso: f.timestampIso,
      dateKey,
      patients: f.patients,
      swab: f.swab,
      swabPositive: f.swabPositive,
      cxr: f.cxr,
      lab: f.lab,
      tbScreened: f.tbScreened,
      tbDetected: f.tbDetected,
      mpoxEpidemic: f.mpoxEpidemic,
      referEr: f.referEr,
      consultMed: f.consultMed,
      consultEnt: f.consultEnt,
      referPcu13: f.referPcu13,
      remarks: f.remarks,
    };

    if (!byDateMap.has(dateKey)) {
      const monthKey = `${parsedDate.year}-${String(parsedDate.month).padStart(2, '0')}`;
      const dayOfWeek = getDayOfWeekFromDateKey(dateKey);
      const fiscalYear =
        getThaiFiscalYear(dateKey) || (f.sourceFiscalHint ? Number(f.sourceFiscalHint) : null);
      const quarter = getThaiFiscalQuarter(dateKey);

      byDateMap.set(dateKey, {
        id: `ari-${dateKey}`,
        dateKey,
        yearCe: parsedDate.year,
        monthNum: parsedDate.month,
        dayNum: parsedDate.day,
        monthKey,
        monthLabelShort: `${getThaiMonthLabel(parsedDate.month, true)} ${String(parsedDate.year + 543).slice(-2)}`,
        monthLabelFull: `${getThaiMonthLabel(parsedDate.month, false)} ${parsedDate.year + 543}`,
        dateLabel: formatThaiDate(dateKey, true),
        dateLabelShort: formatThaiDateShort(dateKey),
        dayOfWeek,
        weekdayLabel: getThaiWeekdayLabel(dayOfWeek),
        fiscalYear,
        quarter,
        patients: 0,
        swab: 0,
        swabPositive: 0,
        cxr: 0,
        lab: 0,
        tbScreened: 0,
        tbDetected: 0,
        mpoxEpidemic: 0,
        referEr: 0,
        consultMed: 0,
        consultEnt: 0,
        referPcu13: 0,
        totalReferrals: 0,
        remarksList: [],
        remarks: '',
        latestTimestampIso: '',
        winnerTimestampIso: '',
        winnerRemarks: '',
        delayDays: null,
        submissionCount: 0,
        isDuplicateDate: false,
        rawSubmissions: [],
        anomalies: [],
      });
    }

    const agg = byDateMap.get(dateKey);
    // One row wins the day: the latest submission by timestamp. Duplicate rows in
    // the real sheet are re-submissions and corrections, not shifts, so summing
    // them counted those days twice. Every raw row is kept on rawSubmissions.
    const previousWinner = agg.winnerTimestampIso || '';
    const isNewer =
      !previousWinner || (submission.timestampIso && submission.timestampIso >= previousWinner);
    if (isNewer) {
      for (const metricKey of ARI_METRIC_KEYS) {
        agg[metricKey] = submission[metricKey];
      }
      agg.winnerTimestampIso = submission.timestampIso || '';
      agg.winnerRemarks = submission.remarks || '';
      if (
        submission.timestampIso &&
        (!agg.latestTimestampIso || submission.timestampIso > agg.latestTimestampIso)
      ) {
        agg.latestTimestampIso = submission.timestampIso;
      }
    }
    if (submission.remarks && !agg.remarksList.includes(submission.remarks)) {
      agg.remarksList.push(submission.remarks);
    }
    agg.submissionCount += 1;
    agg.rawSubmissions.push(submission);
  });

  let duplicateDateCount = 0;
  const dailyRecords = Array.from(byDateMap.values())
    .sort((a, b) => a.dateKey.localeCompare(b.dateKey))
    .map((rec) => {
      rec.isDuplicateDate = rec.submissionCount > 1;
      if (rec.isDuplicateDate) duplicateDateCount += 1;

      rec.remarks = rec.winnerRemarks || rec.remarksList.join(' | ');
      rec.totalReferrals =
        rec.referEr + rec.consultMed + rec.consultEnt + rec.referPcu13;

      if (rec.latestTimestampIso) {
        rec.delayDays = diffDays(rec.dateKey, rec.latestTimestampIso);
      }

      rec.swabPositivityRate =
        rec.swab > 0 ? Number(((rec.swabPositive / rec.swab) * 100).toFixed(1)) : null;
      rec.erEscalationRate =
        rec.patients > 0 ? Number(((rec.referEr / rec.patients) * 100).toFixed(1)) : null;
      rec.anomalies = detectLogicalAnomalies(rec);
      return rec;
    });

  return {
    dailyRecords,
    rawCount: validRawCount,
    duplicateDateCount,
  };
}
