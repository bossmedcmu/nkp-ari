import assert from 'node:assert/strict';
import test from 'node:test';
import {
  computeAnalytics,
  extractFiscalYears,
  filterDailyRecords,
} from '../src/utils/analyticsEngine.js';
import { buildDailyCsv, buildMonthlyCsv } from '../src/utils/csvExporter.js';
import { normalizeAriData } from '../src/utils/dataNormalizer.js';
import { answerMascotQuestion } from '../src/utils/meawSangBrain.js';
import {
  formatThaiDate,
  formatThaiDateShort,
  getThaiFiscalQuarter,
  getThaiFiscalYear,
  parseDateString,
  toDateKey,
} from '../src/utils/thaiTime.js';
import { SAMPLE_ARI_ROWS } from './fixtures.mjs';

test('Thai date parsing and fiscal year boundaries (1 Oct - 30 Sep)', () => {
  assert.deepEqual(parseDateString('2026-09-30'), { year: 2026, month: 9, day: 30 });
  assert.deepEqual(parseDateString('01/10/2569'), { year: 2026, month: 10, day: 1 });
  assert.equal(toDateKey('01/10/2026'), '2026-10-01');

  assert.equal(getThaiFiscalYear('2026-09-30'), 2569);
  assert.equal(getThaiFiscalYear('2026-10-01'), 2570);
  assert.equal(getThaiFiscalQuarter('2026-10-01'), 1);
  assert.equal(getThaiFiscalQuarter('2026-09-30'), 4);
  assert.equal(formatThaiDate('2026-10-01'), '1 ต.ค. 2569');
  assert.equal(formatThaiDateShort('2026-10-01'), '1 ต.ค. 69');
});

test('a duplicated date keeps its latest submission and detects logical anomalies', () => {
  const { dailyRecords, rawCount, duplicateDateCount } = normalizeAriData(SAMPLE_ARI_ROWS);
  assert.equal(rawCount, SAMPLE_ARI_ROWS.length);
  assert.equal(duplicateDateCount, 1);

  const dupDay = dailyRecords.find((d) => d.dateKey === '2026-10-01');
  assert.ok(dupDay);
  assert.equal(dupDay.isDuplicateDate, true);
  assert.equal(dupDay.submissionCount, 2);
  assert.equal(dupDay.rawSubmissions.length, 2);
  // Duplicate rows are re-submissions in the real sheet, so the day takes the
  // latest one by timestamp — 16:40 here — and never the sum of both.
  assert.equal(dupDay.patients, 10);
  assert.equal(dupDay.swab, 4);
  assert.equal(dupDay.swabPositive, 1);
  assert.equal(dupDay.tbDetected, 0);
  assert.equal(dupDay.mpoxEpidemic, 1);
  assert.match(dupDay.remarks, /เวรบ่าย/);
  assert.equal(dupDay.winnerTimestampIso, '2026-10-01 16:40:00');
  // both rows survive for the audit trail
  assert.equal(dupDay.rawSubmissions[0].patients, 15);
  assert.equal(dupDay.rawSubmissions[1].patients, 10);
  assert.match(dupDay.remarks, /เวรบ่าย/);

  const anomalyDay = dailyRecords.find((d) => d.dateKey === '2026-10-20');
  assert.ok(anomalyDay);
  assert.equal(anomalyDay.anomalies.length, 1);
  assert.equal(anomalyDay.anomalies[0].code, 'SWAB_POS_EXCEEDS_SWAB');
});

test('6-dimension analytics engine calculates rates, spikes, surveillance, and quality', () => {
  const { dailyRecords } = normalizeAriData(SAMPLE_ARI_ROWS);
  const fys = extractFiscalYears(dailyRecords);
  assert.deepEqual(fys, [2570, 2569]);

  const analytics = computeAnalytics(dailyRecords, { fiscalYear: '2570' });
  assert.equal(analytics.summary.operatingDays, 14);
  assert.equal(analytics.summary.duplicateDateCount, 1);
  assert.equal(analytics.summary.anomalyDayCount, 1);
  assert.equal(analytics.surveillance.totalTbDetected, 0);
  assert.equal(analytics.surveillance.totalMpox, 1);
  assert.equal(analytics.surveillance.spikeDays.length, 1);
  assert.equal(analytics.surveillance.spikeDays[0].dateKey, '2026-10-20');
  assert.ok(analytics.summary.swabPositivityRate > 0);
  assert.ok(analytics.summary.erEscalationRate > 0);
  assert.ok(analytics.smartInsights.length >= 4);
  assert.equal(analytics.remarksExplorer.entries.length, 2);
});

test('CSV exporter adds UTF-8 BOM and neutralizes formula injection', () => {
  const { dailyRecords } = normalizeAriData(SAMPLE_ARI_ROWS);
  const analytics = computeAnalytics(dailyRecords, {});
  const csv = buildDailyCsv(analytics.dailySeries);
  assert.equal(csv.startsWith('\uFEFF'), true);
  assert.match(csv, /"'=คลินิกหนาแน่นมาก"/);

  const monthlyCsv = buildMonthlyCsv(analytics.monthlySeries);
  assert.equal(monthlyCsv.startsWith('\uFEFF'), true);
  assert.match(monthlyCsv, /ตุลาคม 2569/);
});

test('Meaw Sang brain answers ARI clinical queries accurately in Thai', () => {
  const { dailyRecords } = normalizeAriData(SAMPLE_ARI_ROWS);
  const analytics = computeAnalytics(dailyRecords, {});

  const tbAns = answerMascotQuestion('TB เป็นไงบ้าง', analytics);
  assert.match(tbAns.answer, /ตรวจพบผู้ป่วย TB ทั้งหมด 0 ราย/);

  const mpoxAns = answerMascotQuestion('พบ Mpox ไหม', analytics);
  assert.match(mpoxAns.answer, /1/);

  const erAns = answerMascotQuestion('ส่ง ER เท่าไหร่', analytics);
  assert.match(erAns.answer, /ส่ง ER/);

  const peakAns = answerMascotQuestion('วันไหนเยอะสุด', analytics);
  assert.match(peakAns.answer, /95/);
});

// ---------- shared row builder for the cases below ----------
function ariRow(overrides = {}) {
  return {
    'ประทับเวลา': '2026-10-05 16:00:00',
    'วันที่': '05/10/2026',
    'ยอดผู้ป่วย': '10',
    Swab: '5',
    'Triage (swab positive)': '1',
    CXR: '2',
    'ส่งตรวจ lab': '1',
    'คัดกรอง TB': '2',
    'ตรวจพบผู้ป่วย TB (ราย)': '0',
    'Mpox / โรคระบาด': '0',
    'ส่ง ER': '0',
    'ส่ง consult Med': '0',
    'ส่ง Consult ENT': '0',
    'ส่งต่อ PCU13 / อื่นๆ': '0',
    อื่นๆ: '',
    ...overrides,
  };
}

test('no swab that day is "no test", never 0.0% positivity', () => {
  const rows = [ariRow({ Swab: '0', 'Triage (swab positive)': '0' })];
  const { dailyRecords } = normalizeAriData(rows);
  const analytics = computeAnalytics(dailyRecords, {});

  assert.equal(dailyRecords[0].swabPositivityRate, null);
  assert.equal(analytics.summary.swabPositivityRate, null);
  assert.equal(analytics.summary.swabRate, 0);
});

test('swabs taken and none positive is a real 0.0%', () => {
  const rows = [ariRow({ Swab: '8', 'Triage (swab positive)': '0' })];
  const { dailyRecords } = normalizeAriData(rows);
  const analytics = computeAnalytics(dailyRecords, {});

  assert.equal(dailyRecords[0].swabPositivityRate, 0);
  assert.equal(analytics.summary.swabPositivityRate, 0);
});

test('a window with no swab at all raises no positivity alert', () => {
  const rows = [
    ariRow({ 'วันที่': '05/10/2026', 'ประทับเวลา': '2026-10-05 16:00:00', Swab: '0', 'Triage (swab positive)': '0' }),
    ariRow({ 'วันที่': '06/10/2026', 'ประทับเวลา': '2026-10-06 16:00:00', Swab: '0', 'Triage (swab positive)': '0' }),
  ];
  const { dailyRecords } = normalizeAriData(rows);
  const analytics = computeAnalytics(dailyRecords, {});

  assert.equal(analytics.summary.swabPositivityRate, null);
  assert.equal(analytics.surveillance.positivityAlertLevel, 'unknown');
});

test('a later row of zero wins the day and is kept as a duplicate, not a rollup', () => {
  const rows = [
    ariRow({ 'วันที่': '07/10/2026', 'ประทับเวลา': '2026-10-07 09:00:00', 'ยอดผู้ป่วย': '12' }),
    ariRow({
      'วันที่': '07/10/2026',
      'ประทับเวลา': '2026-10-07 18:00:00',
      'ยอดผู้ป่วย': '0',
      Swab: '0',
      'Triage (swab positive)': '0',
      CXR: '0',
      'ส่งตรวจ lab': '0',
      'คัดกรอง TB': '0',
    }),
  ];
  const { dailyRecords } = normalizeAriData(rows);

  assert.equal(dailyRecords.length, 1);
  assert.equal(dailyRecords[0].patients, 0);
  assert.equal(dailyRecords[0].isDuplicateDate, true);
  assert.equal(dailyRecords[0].rawSubmissions.length, 2);
});

// ---------- new indicators: disease vs testing, and the forecast band ----------
function dateKeys(count, startMonth = 9, startDay = 1) {
  const keys = [];
  let year = 2026;
  let month = startMonth;
  let day = startDay;
  for (let i = 0; i < count; i += 1) {
    keys.push(`${String(day).padStart(2, '0')}/${String(month).padStart(2, '0')}/${year}`);
    day += 1;
    const daysInMonth = new Date(year, month, 0).getDate();
    if (day > daysInMonth) {
      day = 1;
      month += 1;
      if (month > 12) {
        month = 1;
        year += 1;
      }
    }
  }
  return keys;
}

function buildSeries(count, { patients, swab, positive }) {
  return dateKeys(count).map((key, i) => {
    const [dd, mm, yyyy] = key.split('/');
    return ariRow({
      'วันที่': key,
      'ประทับเวลา': `${yyyy}-${mm}-${dd} 16:00:00`,
      'ยอดผู้ป่วย': String(patients(i)),
      Swab: String(swab(i)),
      'Triage (swab positive)': String(positive(i)),
    });
  });
}

test('more patients at the same testing share reads as disease', () => {
  const rows = buildSeries(28, {
    patients: (i) => (i < 21 ? 10 : 20),
    swab: (i) => (i < 21 ? 5 : 10),
    positive: (i) => (i < 21 ? 1 : 2),
  });
  const { dailyRecords } = normalizeAriData(rows);
  const analytics = computeAnalytics(dailyRecords, {});

  assert.equal(analytics.signals.testIntensity.label, 'disease');
  assert.equal(analytics.signals.testIntensity.swabShareDelta, 0);
});

test('more testing at the same patient load reads as testing', () => {
  const rows = buildSeries(28, {
    patients: () => 10,
    swab: (i) => (i < 21 ? 5 : 10),
    positive: (i) => (i < 21 ? 1 : 2),
  });
  const { dailyRecords } = normalizeAriData(rows);
  const analytics = computeAnalytics(dailyRecords, {});

  assert.equal(analytics.signals.testIntensity.label, 'testing');
});

test('a window with no swabs leaves the signal undecided', () => {
  const rows = buildSeries(28, {
    patients: () => 12,
    swab: () => 0,
    positive: () => 0,
  });
  const { dailyRecords } = normalizeAriData(rows);
  const analytics = computeAnalytics(dailyRecords, {});

  assert.equal(analytics.signals.testIntensity.label, 'flat');
  // nothing was tested on any day: the share is 0 and does not move
  assert.equal(analytics.signals.testIntensity.swabShareDelta, 0);
});

test('the forecast band stays off until there are 28 days of history', () => {
  const rows = buildSeries(10, {
    patients: () => 10,
    swab: () => 5,
    positive: () => 1,
  });
  const { dailyRecords } = normalizeAriData(rows);
  const analytics = computeAnalytics(dailyRecords, {});

  assert.equal(analytics.forecast.band, null);
});

test('the forecast band brackets its own expectation once there is history', () => {
  const rows = buildSeries(60, {
    patients: () => 10,
    swab: () => 5,
    positive: () => 1,
  });
  const { dailyRecords } = normalizeAriData(rows);
  const analytics = computeAnalytics(dailyRecords, {});
  const band = analytics.forecast.band;

  assert.equal(band.length, 7);
  band.forEach((d) => {
    assert.equal(d.expected, 10);
    assert.ok(d.low <= d.expected && d.expected <= d.high);
  });
});

test('a single day of data does not throw and reports no growth', () => {
  const rows = buildSeries(1, { patients: () => 7, swab: () => 3, positive: () => 1 });
  const { dailyRecords } = normalizeAriData(rows);
  const analytics = computeAnalytics(dailyRecords, {});

  assert.equal(analytics.summary.operatingDays, 1);
  assert.equal(analytics.monthlySeries[0].growthPct, null);
  assert.equal(analytics.dailySeries[0].ma7Patients, 7);
});

test('a flat series has no spike and no z-score', () => {
  const rows = buildSeries(30, { patients: () => 12, swab: () => 6, positive: () => 1 });
  const { dailyRecords } = normalizeAriData(rows);
  const analytics = computeAnalytics(dailyRecords, {});

  assert.equal(analytics.dailySeries.every((d) => d.zScorePatients === 0), true);
  assert.equal(analytics.surveillance.spikeDays.length, 0);
});

test('growth is null instead of infinite when the previous period had no patients', () => {
  const rows = [
    ...buildSeries(3, { patients: () => 0, swab: () => 0, positive: () => 0 }),
    ...buildSeries(3, { patients: () => 9, swab: () => 4, positive: () => 1 }).map((row, i) => ({
      ...row,
      'วันที่': `0${i + 4}/09/2026`,
      'ประทับเวลา': `2026-09-0${i + 4} 16:00:00`,
    })),
  ];
  const { dailyRecords } = normalizeAriData(rows);
  const analytics = computeAnalytics(dailyRecords, {});
  const september = analytics.monthlySeries.find((m) => m.monthKey === '2026-09');

  assert.ok(september);
  assert.equal(september.growthPct, null);
});

test('timelinessRatePct is null when no records have timestamps', () => {
  const rows = [
    ariRow({ 'วันที่': '08/10/2026', 'ประทับเวลา': '' }),
    ariRow({ 'วันที่': '09/10/2026', 'ประทับเวลา': '' }),
  ];
  const { dailyRecords } = normalizeAriData(rows);
  const analytics = computeAnalytics(dailyRecords, {});

  assert.equal(analytics.dataQuality.timelinessBuckets.unknown, 2);
  assert.equal(analytics.dataQuality.timelinessRatePct, null);
});

test('high_positivity filter excludes records where swabPositivityRate is null', () => {
  const rows = [
    ariRow({ 'วันที่': '10/10/2026', 'ประทับเวลา': '2026-10-10 16:00:00', Swab: '0', 'Triage (swab positive)': '0' }),
    ariRow({ 'วันที่': '11/10/2026', 'ประทับเวลา': '2026-10-11 16:00:00', Swab: '10', 'Triage (swab positive)': '1' }),
    ariRow({ 'วันที่': '12/10/2026', 'ประทับเวลา': '2026-10-12 16:00:00', Swab: '10', 'Triage (swab positive)': '2' }),
    ariRow({ 'วันที่': '13/10/2026', 'ประทับเวลา': '2026-10-13 16:00:00', Swab: '10', 'Triage (swab positive)': '4' }),
  ];
  const { dailyRecords } = normalizeAriData(rows);
  const filtered = filterDailyRecords(dailyRecords, { eventFilter: 'high_positivity' });

  assert.deepEqual(
    filtered.map((r) => r.dateKey),
    ['2026-10-12', '2026-10-13']
  );
});

test('referralBreakdown returns null percentages when totalReferrals or patients is zero', () => {
  const noReferralRows = [
    ariRow({
      'วันที่': '14/10/2026',
      'ประทับเวลา': '2026-10-14 16:00:00',
      'ยอดผู้ป่วย': '10',
      'ส่ง ER': '0',
      'ส่ง consult Med': '0',
      'ส่ง Consult ENT': '0',
      'ส่งต่อ PCU13 / อื่นๆ': '0',
    }),
  ];
  const noRefAnalytics = computeAnalytics(normalizeAriData(noReferralRows).dailyRecords, {});
  for (const item of noRefAnalytics.referralBreakdown) {
    assert.equal(item.pctOfReferrals, null);
    assert.equal(item.pctOfPatients, 0);
  }

  const zeroPatientRows = [
    ariRow({
      'วันที่': '15/10/2026',
      'ประทับเวลา': '2026-10-15 16:00:00',
      'ยอดผู้ป่วย': '0',
      Swab: '0',
      'Triage (swab positive)': '0',
      CXR: '0',
      'ส่งตรวจ lab': '0',
      'คัดกรอง TB': '0',
      'ส่ง ER': '0',
      'ส่ง consult Med': '0',
      'ส่ง Consult ENT': '0',
      'ส่งต่อ PCU13 / อื่นๆ': '0',
    }),
  ];
  const zeroPatientAnalytics = computeAnalytics(normalizeAriData(zeroPatientRows).dailyRecords, {});
  for (const item of zeroPatientAnalytics.referralBreakdown) {
    assert.equal(item.pctOfReferrals, null);
    assert.equal(item.pctOfPatients, null);
  }
});
