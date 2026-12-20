/**
 * เครื่องมือวิเคราะห์ข้อมูลคลินิก ARI โรงพยาบาลนครพิงค์ ครบ 6 มิติ
 * 1. แนวโน้ม & 7-Day Moving Average + MoM/QoQ
 * 2. Epidemic & Outbreak Surveillance (Swab Positivity, Z-Score Spike, TB/Mpox Alert)
 * 3. Diagnostic & Screening Cascade (Swab -> Swab+, CXR, Lab, TB Screening -> TB Yield)
 * 4. Severity & Referral Flow (ER, Consult Med, Consult ENT, PCU13)
 * 5. Workload Pattern & Monthly Heatmap (Day-of-Week x Month)
 * 6. Data Quality & Remarks Explorer (Timeliness, Duplicate Dates, Logical Anomalies, Remarks)
 */

import { ARI_METRIC_KEYS } from './dataNormalizer.js';
import { THAI_DAYS_SHORT, formatThaiMonthYear, getThaiMonthLabel } from './thaiTime.js';

// null = no denominator to divide by. A day with no swab has no positivity rate;
// returning 0 claimed it was tested and found negative.
function pct(num, denom, digits = 1) {
  if (!denom || denom <= 0) return null;
  return Number(((num / denom) * 100).toFixed(digits));
}

export function formatRatePct(value) {
  return value === null || value === undefined ? '—' : `${value}%`;
}

export function isNoDataRate(value) {
  return value === null || value === undefined;
}

function sumMetrics(records) {
  const totals = {};
  for (const key of ARI_METRIC_KEYS) {
    totals[key] = 0;
  }
  for (const r of records) {
    for (const key of ARI_METRIC_KEYS) {
      totals[key] += r[key] || 0;
    }
  }
  totals.totalReferrals =
    totals.referEr + totals.consultMed + totals.consultEnt + totals.referPcu13;
  return totals;
}

function attachDerivedRates(group, daysCount) {
  const days = Math.max(daysCount, 0);
  return {
    ...group,
    operatingDays: days,
    avgPatientsPerDay: days > 0 ? Number((group.patients / days).toFixed(1)) : 0,
    swabRate: pct(group.swab, group.patients),
    swabPositivityRate: pct(group.swabPositive, group.swab),
    cxrRate: pct(group.cxr, group.patients),
    labRate: pct(group.lab, group.patients),
    tbScreenRate: pct(group.tbScreened, group.patients),
    tbYieldRate: pct(group.tbDetected, group.tbScreened, 2),
    referralRate: pct(group.totalReferrals, group.patients),
    erEscalationRate: pct(group.referEr, group.patients),
  };
}

export function extractFiscalYears(dailyRecords = []) {
  const set = new Set();
  for (const r of dailyRecords) {
    if (r.fiscalYear) set.add(r.fiscalYear);
  }
  return Array.from(set).sort((a, b) => b - a);
}

export function filterDailyRecords(dailyRecords = [], filters = {}) {
  const {
    fiscalYear = 'ALL',
    quarter = 'ALL',
    month = 'ALL',
    dateStart = '',
    dateEnd = '',
    eventFilter = 'ALL',
  } = filters;

  return dailyRecords.filter((rec) => {
    if (fiscalYear !== 'ALL' && String(rec.fiscalYear) !== String(fiscalYear)) return false;
    if (quarter !== 'ALL' && String(rec.quarter) !== String(quarter)) return false;
    if (month !== 'ALL' && Number(rec.monthNum) !== Number(month)) return false;
    if (dateStart && rec.dateKey < dateStart) return false;
    if (dateEnd && rec.dateKey > dateEnd) return false;

    if (eventFilter === 'tb_found' && rec.tbDetected <= 0) return false;
    if (eventFilter === 'mpox' && rec.mpoxEpidemic <= 0) return false;
    if (eventFilter === 'er_refer' && rec.referEr <= 0) return false;
    if (
      eventFilter === 'high_positivity' &&
      (rec.swabPositivityRate === null || rec.swabPositivityRate < 20)
    )
      return false;
    if (eventFilter === 'duplicate' && !rec.isDuplicateDate) return false;
    if (eventFilter === 'has_remarks' && !rec.remarks) return false;

    return true;
  });
}

function buildDailySeriesWithMAAndZScore(filteredRecords) {
  if (filteredRecords.length === 0) return [];

  const patientVals = filteredRecords.map((r) => r.patients);
  const meanPatients = patientVals.reduce((s, v) => s + v, 0) / patientVals.length;
  const variance =
    patientVals.reduce((s, v) => s + (v - meanPatients) ** 2, 0) / patientVals.length;
  const stdPatients = Math.sqrt(variance);

  return filteredRecords.map((rec, idx) => {
    const startIdx = Math.max(0, idx - 6);
    const windowSlice = filteredRecords.slice(startIdx, idx + 1);
    const ma7Patients = Number(
      (windowSlice.reduce((s, d) => s + d.patients, 0) / windowSlice.length).toFixed(1)
    );
    const ma7SwabPositive = Number(
      (windowSlice.reduce((s, d) => s + d.swabPositive, 0) / windowSlice.length).toFixed(1)
    );
    const zScorePatients =
      stdPatients > 0 ? Number(((rec.patients - meanPatients) / stdPatients).toFixed(2)) : 0;
    const isSpike = zScorePatients >= 2.0 && rec.patients >= 5;

    return {
      ...rec,
      ma7Patients,
      ma7SwabPositive,
      zScorePatients,
      isSpike,
    };
  });
}

function buildGroupedSeries(records, keyFn, metaFn) {
  const map = new Map();
  for (const r of records) {
    const k = keyFn(r);
    if (!map.has(k)) {
      map.set(k, { ...metaFn(r, k), items: [] });
    }
    map.get(k).items.push(r);
  }
  const list = Array.from(map.values()).map((g) => {
    const totals = sumMetrics(g.items);
    const { items, ...rest } = g;
    return attachDerivedRates({ ...rest, ...totals }, items.length);
  });
  return list;
}

function attachGrowthRates(series) {
  return series.map((item, idx) => {
    if (idx === 0) {
      return { ...item, growthPct: null };
    }
    const prev = series[idx - 1];
    if (!prev || prev.patients <= 0) {
      return { ...item, growthPct: null };
    }
    const growthPct = Number((((item.patients - prev.patients) / prev.patients) * 100).toFixed(1));
    return { ...item, growthPct };
  });
}

function buildWorkloadPatterns(filteredRecords, monthlySeries) {
  const dayBuckets = Array.from({ length: 7 }, (_, dayIndex) => ({
    dayIndex,
    shortLabel: THAI_DAYS_SHORT[dayIndex],
    daysCount: 0,
    patients: 0,
    swab: 0,
    swabPositive: 0,
    totalReferrals: 0,
  }));

  for (const rec of filteredRecords) {
    const bucket = dayBuckets[rec.dayOfWeek];
    if (!bucket) continue;
    bucket.daysCount += 1;
    bucket.patients += rec.patients;
    bucket.swab += rec.swab;
    bucket.swabPositive += rec.swabPositive;
    bucket.totalReferrals += rec.totalReferrals;
  }

  const byDayOfWeek = dayBuckets.map((b) => ({
    ...b,
    avgPatients: b.daysCount > 0 ? Number((b.patients / b.daysCount).toFixed(1)) : 0,
    avgSwab: b.daysCount > 0 ? Number((b.swab / b.daysCount).toFixed(1)) : 0,
  }));

  // Monthly x Day-of-Week Heatmap
  const monthlyHeatmap = monthlySeries.map((m) => {
    const cells = Array.from({ length: 7 }, (_, dow) => {
      const matching = filteredRecords.filter(
        (r) => r.monthKey === m.monthKey && r.dayOfWeek === dow
      );
      const total = matching.reduce((s, r) => s + r.patients, 0);
      const avg = matching.length > 0 ? Number((total / matching.length).toFixed(1)) : 0;
      return {
        dayIndex: dow,
        count: matching.length,
        totalPatients: total,
        avgPatients: avg,
      };
    });
    return {
      monthKey: m.monthKey,
      monthLabel: m.monthLabel,
      cells,
    };
  });

  return { byDayOfWeek, monthlyHeatmap };
}

function buildDataQuality(filteredRecords) {
  const timelinessBuckets = {
    sameDay: 0,
    nextDay: 0,
    delayed: 0,
    unknown: 0,
  };
  const duplicateDays = [];
  const anomalyDays = [];

  for (const r of filteredRecords) {
    if (r.delayDays === null || r.delayDays === undefined) {
      timelinessBuckets.unknown += 1;
    } else if (r.delayDays <= 0) {
      timelinessBuckets.sameDay += 1;
    } else if (r.delayDays === 1) {
      timelinessBuckets.nextDay += 1;
    } else {
      timelinessBuckets.delayed += 1;
    }

    if (r.isDuplicateDate) {
      duplicateDays.push({
        dateKey: r.dateKey,
        dateLabel: r.dateLabel,
        submissionCount: r.submissionCount,
        patients: r.patients,
        rawSubmissions: r.rawSubmissions,
      });
    }

    if (r.anomalies && r.anomalies.length > 0) {
      anomalyDays.push({
        dateKey: r.dateKey,
        dateLabel: r.dateLabel,
        anomalies: r.anomalies,
        record: r,
      });
    }
  }

  const knownCount =
    timelinessBuckets.sameDay + timelinessBuckets.nextDay + timelinessBuckets.delayed;
  const timelinessRatePct =
    knownCount > 0 ? pct(timelinessBuckets.sameDay + timelinessBuckets.nextDay, knownCount) : null;

  // ตรวจหาวันธรรมดา (จันทร์-ศุกร์) ที่ขาดหายระหว่างวันแรกถึงวันสุดท้าย
  const missingWeekdays = [];
  if (filteredRecords.length >= 2) {
    const presentSet = new Set(filteredRecords.map((r) => r.dateKey));
    const first = filteredRecords[0];
    const last = filteredRecords[filteredRecords.length - 1];
    const cursor = new Date(Date.UTC(first.yearCe, first.monthNum - 1, first.dayNum, 12, 0, 0));
    const endMs = Date.UTC(last.yearCe, last.monthNum - 1, last.dayNum, 12, 0, 0);

    while (cursor.getTime() <= endMs && missingWeekdays.length < 60) {
      const dow = cursor.getUTCDay();
      const y = cursor.getUTCFullYear();
      const m = String(cursor.getUTCMonth() + 1).padStart(2, '0');
      const d = String(cursor.getUTCDate()).padStart(2, '0');
      const key = `${y}-${m}-${d}`;
      if (dow >= 1 && dow <= 5 && !presentSet.has(key)) {
        missingWeekdays.push(key);
      }
      cursor.setUTCDate(cursor.getUTCDate() + 1);
    }
  }

  return {
    timelinessBuckets,
    timelinessRatePct,
    duplicateDays,
    anomalyDays,
    missingWeekdays,
  };
}

function buildRemarksExplorer(filteredRecords) {
  const entries = [];
  const keywordCounts = new Map();
  const stopWords = new Set(['และ', 'หรือ', 'ที่', 'ใน', 'จาก', 'มี', 'ไม่', 'ได้', 'ราย', 'คน', 'วัน', 'ส่ง']);

  for (const r of filteredRecords) {
    if (!r.remarks) continue;
    entries.push({
      dateKey: r.dateKey,
      dateLabel: r.dateLabel,
      patients: r.patients,
      swabPositive: r.swabPositive,
      tbDetected: r.tbDetected,
      mpoxEpidemic: r.mpoxEpidemic,
      referEr: r.referEr,
      remarks: r.remarks,
    });

    const tokens = r.remarks
      .split(/[\s,|/();:.-]+/)
      .map((t) => t.trim())
      .filter((t) => t.length >= 2 && !stopWords.has(t));
    for (const token of tokens) {
      const lower = token.toLowerCase();
      keywordCounts.set(lower, (keywordCounts.get(lower) || 0) + 1);
    }
  }

  const topKeywords = Array.from(keywordCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 12)
    .map(([keyword, count]) => ({ keyword, count }));

  return {
    entries: entries.slice().reverse(),
    topKeywords,
  };
}

function buildSmartInsights({
  summary,
  dailySeries,
  monthlySeries,
  surveillance,
  referralBreakdown,
  workloadPatterns,
  dataQuality,
}) {
  if (summary.operatingDays === 0) return [];
  const insights = [];

  // 1. Trend & Volume
  const latestMonth = monthlySeries[monthlySeries.length - 1];
  if (latestMonth && latestMonth.growthPct !== null) {
    const dir = latestMonth.growthPct >= 0 ? 'เพิ่มขึ้น' : 'ลดลง';
    insights.push({
      category: 'trend',
      tone: latestMonth.growthPct >= 15 ? 'warning' : 'info',
      title: `แนวโน้มผู้ป่วยเดือนล่าสุด (${latestMonth.monthLabel})`,
      body: `มียอดผู้ป่วย ${latestMonth.patients.toLocaleString()} ราย (${dir} ${Math.abs(
        latestMonth.growthPct
      )}% เทียบกับเดือนก่อนหน้า) เฉลี่ยวันละ ${latestMonth.avgPatientsPerDay} ราย`,
    });
  } else if (summary.peakDay) {
    insights.push({
      category: 'trend',
      tone: 'info',
      title: 'ภาพรวมปริมาณผู้รับบริการ',
      body: `ให้บริการรวม ${summary.operatingDays} วันทำการ ยอดผู้ป่วยสะสม ${summary.patients.toLocaleString()} ราย (เฉลี่ย ${summary.avgPatientsPerDay} ราย/วัน) สูงสุดวันที่ ${summary.peakDay.dateLabel} จำนวน ${summary.peakDay.patients.toLocaleString()} ราย`,
    });
  }

  // 2. Outbreak Surveillance (Swab Positivity, Spikes, TB, Mpox)
  const posTone =
    surveillance.positivityAlertLevel === 'high'
      ? 'danger'
      : surveillance.positivityAlertLevel === 'watch'
      ? 'warning'
      : 'success';
  insights.push({
    category: 'surveillance',
    tone: posTone,
    title: `อัตราผลบวกจากการตรวจ Swab อยู่ที่ ${summary.swabPositivityRate}%`,
    body: `ส่งตรวจ Swab ทั้งหมด ${summary.swab.toLocaleString()} ราย (${summary.swabRate}% ของผู้ป่วย) พบผลบวก (Triage) ${summary.swabPositive.toLocaleString()} ราย${
      surveillance.spikeDays.length > 0
        ? ` และตรวจพบวันที่มีผู้ป่วยพุ่งสูงผิดปกติ ${surveillance.spikeDays.length} วัน`
        : ''
    }`,
  });

  if (surveillance.totalMpox > 0 || surveillance.totalTbDetected > 0) {
    insights.push({
      category: 'surveillance',
      tone: 'danger',
      title: 'การเฝ้าระวังโรคติดต่อสำคัญ (TB / Mpox)',
      body: `ช่วงเวลาที่เลือกตรวจพบผู้ป่วย TB รวม ${surveillance.totalTbDetected} ราย (จากคัดกรอง ${summary.tbScreened.toLocaleString()} ราย, Yield ${summary.tbYieldRate}%) และพบรายงาน Mpox / โรคระบาดรวม ${surveillance.totalMpox} ราย`,
    });
  }

  // 3. Referral & Severity
  const topRef = referralBreakdown
    .slice()
    .sort((a, b) => b.count - a.count)[0];
  insights.push({
    category: 'severity',
    tone: summary.erEscalationRate >= 10 ? 'warning' : 'info',
    title: `สัดส่วนการส่งต่อผู้ป่วย ${summary.referralRate}% (ส่ง ER ${summary.erEscalationRate}%)`,
    body: `ส่งต่อรวม ${summary.totalReferrals.toLocaleString()} ราย ช่องทางหลักคือ ${
      topRef && topRef.count > 0 ? `${topRef.label} (${topRef.count.toLocaleString()} ราย)` : 'ยังไม่มีการส่งต่อ'
    } โดยส่งห้องฉุกเฉิน (ER) ${summary.referEr.toLocaleString()} ราย`,
  });

  // 4. Workload Pattern
  const peakDow = workloadPatterns.byDayOfWeek
    .filter((d) => d.daysCount > 0)
    .sort((a, b) => b.avgPatients - a.avgPatients)[0];
  if (peakDow) {
    insights.push({
      category: 'workload',
      tone: 'info',
      title: `วัน${peakDow.shortLabel.replace('.', '')}มีภาระงานเฉลี่ยสูงสุด`,
      body: `วัน${peakDow.shortLabel.replace('.', '')}มียอดผู้ป่วยเฉลี่ย ${peakDow.avgPatients} ราย/วัน (${peakDow.daysCount} วันทำการ) ควรเตรียมอัตรากำลังและชุดตรวจ Swab ให้พร้อมเป็นพิเศษ`,
    });
  }

  // 5. Data Quality
  const qualityIssues =
    dataQuality.duplicateDays.length + dataQuality.anomalyDays.length;
  insights.push({
    category: 'quality',
    tone: qualityIssues > 0 ? 'warning' : 'success',
    title:
      qualityIssues > 0
        ? `พบประเด็นคุณภาพข้อมูลที่ควรตรวจทาน ${qualityIssues} รายการ`
        : 'คุณภาพการบันทึกข้อมูลอยู่ในเกณฑ์ดี',
    body: `บันทึกข้อมูลทันเวลาภายใน 1 วัน ${formatRatePct(dataQuality.timelinessRatePct)}, วันที่บันทึกหลายรอบ (ใช้ยอดรอบล่าสุดของวัน) ${dataQuality.duplicateDays.length} วัน, และความผิดปกติทางตรรกะ ${dataQuality.anomalyDays.length} วัน`,
  });

  return insights;
}

export function computeAnalytics(dailyRecords = [], filters = {}) {
  const filtered = filterDailyRecords(dailyRecords, filters);
  const dailySeries = buildDailySeriesWithMAAndZScore(filtered);

  const totals = sumMetrics(dailySeries);
  const peakDay =
    dailySeries.length > 0
      ? dailySeries.reduce((best, cur) => (cur.patients > best.patients ? cur : best), dailySeries[0])
      : null;
  const peakPositivityDay =
    dailySeries.filter((d) => d.swab > 0).length > 0
      ? dailySeries
          .filter((d) => d.swab > 0)
          .reduce(
            (best, cur) => (cur.swabPositivityRate > best.swabPositivityRate ? cur : best),
            dailySeries.filter((d) => d.swab > 0)[0]
          )
      : null;

  const monthlyRaw = buildGroupedSeries(
    dailySeries,
    (r) => r.monthKey,
    (r, monthKey) => ({
      monthKey,
      yearCe: r.yearCe,
      monthNum: r.monthNum,
      monthLabel: formatThaiMonthYear(r.yearCe, r.monthNum, true),
      monthLabelFull: `${getThaiMonthLabel(r.monthNum, false)} ${r.yearCe + 543}`,
    })
  ).sort((a, b) => a.monthKey.localeCompare(b.monthKey));
  const monthlySeries = attachGrowthRates(monthlyRaw);

  const quarterlyRaw = buildGroupedSeries(
    dailySeries,
    (r) => `${r.fiscalYear}-Q${r.quarter}`,
    (r, key) => ({
      quarterKey: key,
      fiscalYear: r.fiscalYear,
      quarter: r.quarter,
      quarterLabel: `Q${r.quarter}/${r.fiscalYear}`,
    })
  ).sort((a, b) =>
    a.fiscalYear !== b.fiscalYear ? a.fiscalYear - b.fiscalYear : a.quarter - b.quarter
  );
  const quarterlySeries = attachGrowthRates(quarterlyRaw);

  const fiscalYearSeries = buildGroupedSeries(
    dailySeries,
    (r) => String(r.fiscalYear || 'ไม่ระบุ'),
    (r, fyKey) => ({
      fiscalYear: fyKey,
      fiscalLabel: `ปีงบฯ ${fyKey}`,
    })
  ).sort((a, b) => String(a.fiscalYear).localeCompare(String(b.fiscalYear)));

  const duplicateDateCount = dailySeries.filter((d) => d.isDuplicateDate).length;
  const anomalyDayCount = dailySeries.filter((d) => d.anomalies.length > 0).length;

  const summary = attachDerivedRates(
    {
      ...totals,
      peakDay,
      peakPositivityDay,
      duplicateDateCount,
      anomalyDayCount,
    },
    dailySeries.length
  );

  const spikeDays = dailySeries.filter((d) => d.isSpike);
  const tbDetectedDays = dailySeries.filter((d) => d.tbDetected > 0);
  const mpoxDays = dailySeries.filter((d) => d.mpoxEpidemic > 0);

  // No swabs in the window means the level is unknown, not "normal": an alert
  // fed a 0 stays quiet on the day testing stopped.
  const positivityAlertLevel =
    summary.swabPositivityRate === null
      ? 'unknown'
      : summary.swabPositivityRate >= 30
      ? 'high'
      : summary.swabPositivityRate >= 15
      ? 'watch'
      : 'normal';

  const surveillance = {
    positivityAlertLevel,
    spikeDays,
    tbDetectedDays,
    mpoxDays,
    totalTbDetected: summary.tbDetected,
    totalMpox: summary.mpoxEpidemic,
  };

  const diagnosticCascade = [
    { key: 'patients', label: 'ยอดผู้ป่วย ARI ทั้งหมด', count: summary.patients, ratePct: 100 },
    { key: 'swab', label: 'ส่งตรวจ Swab', count: summary.swab, ratePct: summary.swabRate },
    {
      key: 'swabPositive',
      label: 'Triage (Swab Positive)',
      count: summary.swabPositive,
      ratePct: summary.swabPositivityRate,
      subLabel: 'เทียบยอด Swab',
    },
    { key: 'cxr', label: 'เอกซเรย์ปอด (CXR)', count: summary.cxr, ratePct: summary.cxrRate },
    { key: 'lab', label: 'ส่งตรวจ Lab', count: summary.lab, ratePct: summary.labRate },
    { key: 'tbScreened', label: 'คัดกรองวัณโรค (TB)', count: summary.tbScreened, ratePct: summary.tbScreenRate },
    {
      key: 'tbDetected',
      label: 'ตรวจพบผู้ป่วย TB (ราย)',
      count: summary.tbDetected,
      ratePct: summary.tbYieldRate,
      subLabel: 'เทียบยอดคัดกรอง TB',
    },
  ];

  const referralBreakdown = [
    {
      key: 'referEr',
      label: 'ส่งห้องฉุกเฉิน (ER)',
      shortLabel: 'ส่ง ER',
      count: summary.referEr,
      pctOfReferrals: pct(summary.referEr, summary.totalReferrals),
      pctOfPatients: pct(summary.referEr, summary.patients),
      color: '#dc2626',
    },
    {
      key: 'consultMed',
      label: 'ส่ง Consult Med',
      shortLabel: 'Consult Med',
      count: summary.consultMed,
      pctOfReferrals: pct(summary.consultMed, summary.totalReferrals),
      pctOfPatients: pct(summary.consultMed, summary.patients),
      color: '#0891b2',
    },
    {
      key: 'consultEnt',
      label: 'ส่ง Consult ENT',
      shortLabel: 'Consult ENT',
      count: summary.consultEnt,
      pctOfReferrals: pct(summary.consultEnt, summary.totalReferrals),
      pctOfPatients: pct(summary.consultEnt, summary.patients),
      color: '#0d9488',
    },
    {
      key: 'referPcu13',
      label: 'ส่งต่อ PCU13 / อื่นๆ',
      shortLabel: 'PCU13 / อื่นๆ',
      count: summary.referPcu13,
      pctOfReferrals: pct(summary.referPcu13, summary.totalReferrals),
      pctOfPatients: pct(summary.referPcu13, summary.patients),
      color: '#0284c7',
    },
  ];

  // A rise in patients can mean more disease or more testing, and the patient
  // count alone cannot tell them apart. The swab share can: holding steady while
  // patients climb means the rise is in illness.
  const medianOf = (values) => {
    const sorted = values.filter((v) => Number.isFinite(v)).sort((a, b) => a - b);
    if (!sorted.length) return null;
    const mid = Math.floor(sorted.length / 2);
    return sorted.length % 2
      ? sorted[mid]
      : Number(((sorted[mid] + sorted[mid - 1]) / 2).toFixed(1));
  };
  const swabShare = (row) => (row.patients > 0 ? (row.swab / row.patients) * 100 : null);
  const avgPatientsOf = (rows) =>
    rows.length ? rows.reduce((sum, r) => sum + r.patients, 0) / rows.length : null;

  const recentRows = dailySeries.slice(-7);
  const priorRows = dailySeries.slice(-14, -7);
  const recentVolume = avgPatientsOf(recentRows);
  const priorVolume = avgPatientsOf(priorRows);
  const patientChangePct =
    recentVolume !== null && priorVolume
      ? Number((((recentVolume - priorVolume) / priorVolume) * 100).toFixed(1))
      : null;
  const baseSwabShare = medianOf(dailySeries.map(swabShare));
  const recentSwabShare = medianOf(recentRows.map(swabShare));
  const swabShareDelta =
    recentSwabShare !== null && baseSwabShare !== null
      ? Number((recentSwabShare - baseSwabShare).toFixed(1))
      : null;
  const recentPositivity = medianOf(recentRows.map((r) => r.swabPositivityRate));

  // Order matters: a jump in how much is tested explains the numbers on its own,
  // so "testing" wins before "disease" is considered.
  let testIntensityLabel = 'flat';
  if (swabShareDelta !== null && swabShareDelta > 5) {
    testIntensityLabel = 'testing';
  } else if (
    patientChangePct !== null &&
    patientChangePct > 20 &&
    swabShareDelta !== null &&
    Math.abs(swabShareDelta) <= 5 &&
    recentPositivity !== null
  ) {
    testIntensityLabel = 'disease';
  }

  const signals = {
    testIntensity: {
      windowDays: recentRows.length,
      label: testIntensityLabel,
      patientChangePct,
      swabShareDelta,
      baseSwabShare,
      recentPositivity,
    },
  };

  const workloadPatterns = buildWorkloadPatterns(dailySeries, monthlySeries);

  // Seven days ahead from the day-of-week average, widened by the series' own
  // spread. Refused below 28 days: a band drawn on two weeks is a guess.
  const forecast = { band: null };
  if (dailySeries.length >= 28) {
    const lastDow = dailySeries[dailySeries.length - 1].dayOfWeek;
    const patientValues = dailySeries.map((r) => r.patients);
    const meanPatientsAll =
      patientValues.reduce((sum, v) => sum + v, 0) / (patientValues.length || 1);
    const varianceAll =
      patientValues.reduce((sum, v) => sum + (v - meanPatientsAll) ** 2, 0) /
      (patientValues.length || 1);
    const spread = 1.5 * Math.sqrt(varianceAll);
    forecast.band = Array.from({ length: 7 }, (_, i) => {
      const dow = (lastDow + i + 1) % 7;
      const bucket = workloadPatterns.byDayOfWeek.find(
        (d) => d.dayIndex === dow && d.daysCount > 0
      );
      if (!bucket) {
        return {
          dayOffset: i + 1,
          dayOfWeek: dow,
          dayLabel: THAI_DAYS_SHORT[dow],
          expected: null,
          low: null,
          high: null,
        };
      }
      return {
        dayOffset: i + 1,
        dayOfWeek: dow,
        dayLabel: THAI_DAYS_SHORT[dow],
        expected: bucket.avgPatients,
        low: Math.max(0, Number((bucket.avgPatients - spread).toFixed(1))),
        high: Number((bucket.avgPatients + spread).toFixed(1)),
      };
    });
  }
  const dataQuality = buildDataQuality(dailySeries);
  const remarksExplorer = buildRemarksExplorer(dailySeries);
  const smartInsights = buildSmartInsights({
    summary,
    dailySeries,
    monthlySeries,
    surveillance,
    referralBreakdown,
    workloadPatterns,
    dataQuality,
  });

  return {
    summary,
    dailySeries,
    monthlySeries,
    quarterlySeries,
    fiscalYearSeries,
    surveillance,
    diagnosticCascade,
    referralBreakdown,
    workloadPatterns,
    dataQuality,
    remarksExplorer,
    signals,
    forecast,
    smartInsights,
  };
}
