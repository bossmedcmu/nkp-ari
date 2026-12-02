/**
 * Helpers สำหรับสร้างหัวรายงานและเรียงลำดับข้อมูลในหน้าพิมพ์รายงาน A4 คลินิก ARI
 */

import { formatThaiDate, getCalendarBeYearForFiscalMonth, getThaiMonthLabel } from './thaiTime.js';

export function buildPrintScopeTitle(filters = {}) {
  const parts = [];
  if (filters.fiscalYear && filters.fiscalYear !== 'ALL') {
    parts.push(`ปีงบประมาณ ${filters.fiscalYear}`);
  } else {
    parts.push('ทุกปีงบประมาณ');
  }
  if (filters.quarter && filters.quarter !== 'ALL') {
    parts.push(`ไตรมาส ${filters.quarter}`);
  }
  if (filters.month && filters.month !== 'ALL') {
    const beYear = getCalendarBeYearForFiscalMonth(filters.fiscalYear, filters.month);
    const mName = getThaiMonthLabel(filters.month, false);
    parts.push(beYear ? `เดือน${mName} ${beYear}` : `เดือน${mName}`);
  }
  if (filters.dateStart || filters.dateEnd) {
    const startLabel = filters.dateStart ? formatThaiDate(filters.dateStart, true) : 'เริ่มต้น';
    const endLabel = filters.dateEnd ? formatThaiDate(filters.dateEnd, true) : 'ล่าสุด';
    parts.push(`ช่วงวันที่ ${startLabel} – ${endLabel}`);
  }
  return parts.join(' • ');
}

export function sortDailyForPrint(records = [], sortKey = 'dateKey', sortDir = 'asc') {
  const dir = sortDir === 'desc' ? -1 : 1;
  return records.slice().sort((a, b) => {
    if (sortKey === 'dateKey') {
      return a.dateKey.localeCompare(b.dateKey) * dir;
    }
    const va = Number(a[sortKey] ?? 0);
    const vb = Number(b[sortKey] ?? 0);
    return (va - vb) * dir;
  });
}
