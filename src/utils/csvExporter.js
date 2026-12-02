/**
 * ส่งออกข้อมูลคลินิก ARI เป็นไฟล์ CSV ภาษาไทย (UTF-8 BOM) พร้อมป้องกัน CSV Formula Injection
 */

function escapeCsvCell(value) {
  let str = value === null || value === undefined ? '' : String(value);
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  const escaped = str.replace(/"/g, '""');
  return `"${escaped}"`;
}

function buildCsvContent(headers, rows) {
  const lines = [headers.map(escapeCsvCell).join(',')];
  for (const row of rows) {
    lines.push(row.map(escapeCsvCell).join(','));
  }
  return `\uFEFF${lines.join('\r\n')}`;
}

export function buildDailyCsv(dailyRecords = []) {
  const headers = [
    'วันที่',
    'วันในสัปดาห์',
    'ปีงบประมาณ',
    'ไตรมาส',
    'จำนวนครั้งที่บันทึก',
    'ยอดผู้ป่วย',
    'Swab',
    'Triage (Swab Positive)',
    'Positivity Rate (%)',
    'CXR',
    'ส่งตรวจ Lab',
    'คัดกรอง TB',
    'ตรวจพบ TB (ราย)',
    'Mpox / โรคระบาด',
    'ส่ง ER',
    'Consult Med',
    'Consult ENT',
    'ส่งต่อ PCU13 / อื่นๆ',
    'รวมส่งต่อ',
    'หมายเหตุ / อื่นๆ',
  ];

  const rows = dailyRecords.map((r) => [
    r.dateLabel,
    r.weekdayLabel,
    r.fiscalYear || '',
    r.quarter ? `Q${r.quarter}` : '',
    r.submissionCount,
    r.patients,
    r.swab,
    r.swabPositive,
    r.swabPositivityRate,
    r.cxr,
    r.lab,
    r.tbScreened,
    r.tbDetected,
    r.mpoxEpidemic,
    r.referEr,
    r.consultMed,
    r.consultEnt,
    r.referPcu13,
    r.totalReferrals,
    r.remarks || '',
  ]);

  return buildCsvContent(headers, rows);
}

export function buildMonthlyCsv(monthlySeries = []) {
  const headers = [
    'เดือน',
    'วันทำการ',
    'ยอดผู้ป่วย',
    'เฉลี่ย/วัน',
    'Swab',
    'Swab Positive',
    'Positivity (%)',
    'CXR',
    'ส่งตรวจ Lab',
    'คัดกรอง TB',
    'พบ TB (ราย)',
    'Mpox / โรคระบาด',
    'ส่ง ER',
    'Consult Med',
    'Consult ENT',
    'PCU13 / อื่นๆ',
    'รวมส่งต่อ',
    'อัตราการส่งต่อ (%)',
  ];

  const rows = monthlySeries.map((m) => [
    m.monthLabelFull || m.monthLabel,
    m.operatingDays,
    m.patients,
    m.avgPatientsPerDay,
    m.swab,
    m.swabPositive,
    m.swabPositivityRate,
    m.cxr,
    m.lab,
    m.tbScreened,
    m.tbDetected,
    m.mpoxEpidemic,
    m.referEr,
    m.consultMed,
    m.consultEnt,
    m.referPcu13,
    m.totalReferrals,
    m.referralRate,
  ]);

  return buildCsvContent(headers, rows);
}

export function downloadCsvFile(filename, csvContent) {
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
