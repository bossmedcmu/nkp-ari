import assert from 'node:assert/strict';
import test from 'node:test';
import { computeAnalytics, extractFiscalYears } from '../src/utils/analyticsEngine.js';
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

test('Normalizer aggregates duplicate-date rows and detects logical anomalies', () => {
  const { dailyRecords, rawCount, duplicateDateCount } = normalizeAriData(SAMPLE_ARI_ROWS);
  assert.equal(rawCount, SAMPLE_ARI_ROWS.length);
  assert.equal(duplicateDateCount, 1);

  const dupDay = dailyRecords.find((d) => d.dateKey === '2026-10-01');
  assert.ok(dupDay);
  assert.equal(dupDay.isDuplicateDate, true);
  assert.equal(dupDay.submissionCount, 2);
  assert.equal(dupDay.rawSubmissions.length, 2);
  assert.equal(dupDay.patients, 25); // 15 + 10
  assert.equal(dupDay.swab, 12); // 8 + 4
  assert.equal(dupDay.swabPositive, 4); // 3 + 1
  assert.equal(dupDay.tbDetected, 1);
  assert.equal(dupDay.mpoxEpidemic, 1);
  assert.match(dupDay.remarks, /เวรเช้า/);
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
  assert.equal(analytics.surveillance.totalTbDetected, 1);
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
  assert.match(tbAns.answer, /1/);

  const mpoxAns = answerMascotQuestion('พบ Mpox ไหม', analytics);
  assert.match(mpoxAns.answer, /1/);

  const erAns = answerMascotQuestion('ส่ง ER เท่าไหร่', analytics);
  assert.match(erAns.answer, /ส่ง ER/);

  const peakAns = answerMascotQuestion('วันไหนเยอะสุด', analytics);
  assert.match(peakAns.answer, /95/);
});
