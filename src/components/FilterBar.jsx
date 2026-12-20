import React, { useMemo, useState } from 'react';
import {
  formatThaiDate,
  getBangkokDateParts,
  getCalendarBeYearForFiscalMonth,
  getThaiMonthLabel,
} from '../utils/thaiTime.js';

const EVENT_LABELS = {
  tb_found: 'พบ TB',
  mpox: 'พบ Mpox / โรคระบาด',
  er_refer: 'ส่ง ER',
  high_positivity: 'Swab+ ≥ 20%',
  duplicate: 'บันทึกซ้ำหลายรอบ',
  has_remarks: 'มีหมายเหตุ',
};

function formatYmdFromUtcMs(ms) {
  const d = new Date(ms);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
}

function getBangkokPresetRange(preset) {
  const nowParts = getBangkokDateParts(new Date());
  const todayUtcMs = Date.UTC(nowParts.year, nowParts.month - 1, nowParts.day);
  const todayKey = formatYmdFromUtcMs(todayUtcMs);
  const pad = (n) => String(n).padStart(2, '0');

  if (preset === '7d') {
    return { start: formatYmdFromUtcMs(todayUtcMs - 6 * 86400000), end: todayKey };
  }
  if (preset === '30d') {
    return { start: formatYmdFromUtcMs(todayUtcMs - 29 * 86400000), end: todayKey };
  }
  if (preset === 'month') {
    return { start: `${nowParts.year}-${pad(nowParts.month)}-01`, end: todayKey };
  }
  return { start: '', end: '' };
}

export default function FilterBar({
  fiscalYears = [],
  selectedFiscalYear = 'ALL',
  onChangeFiscalYear,
  selectedQuarter,
  onChangeQuarter,
  selectedMonth,
  onChangeMonth,
  dateStart,
  onChangeDateStart,
  dateEnd,
  onChangeDateEnd,
  eventFilter,
  onChangeEventFilter,
  activeFilterCount,
  onResetFilters,
  filteredDaysCount,
}) {
  const [mobileExpanded, setMobileExpanded] = useState(false);

  const monthOptions = [10, 11, 12, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((mNum) => {
    const beYear = getCalendarBeYearForFiscalMonth(selectedFiscalYear, mNum);
    const label = beYear
      ? `${getThaiMonthLabel(mNum, true)} ${beYear}`
      : getThaiMonthLabel(mNum, false);
    return { value: mNum, label };
  });

  const activePreset = useMemo(() => {
    if (
      selectedFiscalYear === 'ALL' &&
      selectedQuarter === 'ALL' &&
      selectedMonth === 'ALL' &&
      eventFilter === 'ALL' &&
      !dateStart &&
      !dateEnd
    ) {
      return 'all';
    }
    const r7 = getBangkokPresetRange('7d');
    if (dateStart === r7.start && dateEnd === r7.end) return '7d';
    const r30 = getBangkokPresetRange('30d');
    if (dateStart === r30.start && dateEnd === r30.end) return '30d';
    const rm = getBangkokPresetRange('month');
    if (dateStart === rm.start && dateEnd === rm.end) return 'month';
    return '';
  }, [selectedFiscalYear, selectedQuarter, selectedMonth, eventFilter, dateStart, dateEnd]);

  function applyPreset(preset) {
    if (preset === 'all') {
      onResetFilters();
      return;
    }
    const { start, end } = getBangkokPresetRange(preset);
    onChangeFiscalYear?.('ALL');
    onChangeQuarter('ALL');
    onChangeMonth('ALL');
    onChangeDateStart(start);
    onChangeDateEnd(end);
  }

  const summaryChips = useMemo(() => {
    const chips = [];
    if (selectedFiscalYear !== 'ALL') {
      chips.push(`ปีงบฯ ${selectedFiscalYear}`);
    }
    if (selectedQuarter !== 'ALL') {
      chips.push(`Q${selectedQuarter}`);
    }
    if (selectedMonth !== 'ALL') {
      const mLabel = getThaiMonthLabel(Number(selectedMonth), true);
      if (mLabel) chips.push(mLabel);
    }
    if (dateStart && dateEnd) {
      chips.push(`${formatThaiDate(dateStart, true)} – ${formatThaiDate(dateEnd, true)}`);
    } else if (dateStart) {
      chips.push(`ตั้งแต่ ${formatThaiDate(dateStart, true)}`);
    } else if (dateEnd) {
      chips.push(`ถึง ${formatThaiDate(dateEnd, true)}`);
    }
    if (eventFilter !== 'ALL') {
      chips.push(EVENT_LABELS[eventFilter] || eventFilter);
    }
    return chips;
  }, [selectedFiscalYear, selectedQuarter, selectedMonth, dateStart, dateEnd, eventFilter]);

  return (
    <div className="pastel-card p-3 mb-3 mb-lg-4">
      {/* Quick Presets + Mobile Toggle Row */}
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
        <div className="d-flex flex-wrap align-items-center gap-1">
          <button
            type="button"
            className="btn btn-sm btn-pastel-soft d-inline-flex d-lg-none align-items-center gap-2 navbar-touch-btn"
            onClick={() => setMobileExpanded((v) => !v)}
            aria-expanded={mobileExpanded}
          >
            <i className="bi bi-funnel-fill" />
            <span>ตัวกรอง</span>
            {activeFilterCount > 0 && (
              <span className="badge text-bg-primary rounded-pill tabular-nums">
                {activeFilterCount}
              </span>
            )}
            <i className={`bi ${mobileExpanded ? 'bi-chevron-up' : 'bi-chevron-down'}`} />
          </button>

          <div className="d-flex flex-wrap align-items-center gap-1">
            {[
              { id: 'all', label: 'ทั้งหมด' },
              { id: '7d', label: '7 วันล่าสุด' },
              { id: '30d', label: '30 วันล่าสุด' },
              { id: 'month', label: 'เดือนนี้' },
            ].map((p) => (
              <button
                key={p.id}
                type="button"
                className={`btn btn-sm filter-quick-preset-btn px-3 ${
                  activePreset === p.id ? 'btn-pastel-primary' : 'btn-pastel-soft'
                }`}
                onClick={() => applyPreset(p.id)}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        <div className="d-flex flex-wrap align-items-center gap-2 small text-muted-theme">
          <span>
            <i className="bi bi-calendar-check-fill me-1 text-accent" />
            <strong className="tabular-nums">{filteredDaysCount.toLocaleString()}</strong> วันทำการ
          </span>
          {activeFilterCount > 0 && (
            <button
              type="button"
              className="btn btn-sm btn-outline-secondary rounded-pill px-2 py-1"
              onClick={onResetFilters}
              title="ล้างตัวกรองทั้งหมด"
            >
              <i className="bi bi-arrow-counterclockwise me-1" />
              ล้างตัวกรอง
            </button>
          )}
        </div>
      </div>

      {/* Active filter chips (always visible even when collapsed on mobile) */}
      {summaryChips.length > 0 && (
        <div className="d-flex flex-wrap align-items-center filter-chip-row gap-1 mt-2">
          {summaryChips.map((chip) => (
            <span key={chip} className="badge badge-pastel px-2 py-1 small">
              {chip}
            </span>
          ))}
        </div>
      )}

      {/* Detailed Filter Controls (collapsible on < lg) */}
      <div className={`${mobileExpanded ? 'mt-3 pt-2 border-top' : 'd-none'} d-lg-block mt-lg-3 pt-lg-2 border-top-lg`} style={{ borderColor: 'var(--border-soft)' }}>
        <div className="row g-2 align-items-end">
          <div className="col-6 col-md-4 col-lg-2">
            <label className="form-label small text-muted-theme mb-1">ปีงบประมาณ</label>
            <select
              className="form-select form-select-sm rounded-pill"
              value={selectedFiscalYear}
              onChange={(e) => onChangeFiscalYear?.(e.target.value)}
              aria-label="เลือกปีงบประมาณ"
            >
              <option value="ALL">ทุกปีงบประมาณ</option>
              {fiscalYears.map((fy) => (
                <option key={fy} value={String(fy)}>
                  ปีงบฯ {fy}
                </option>
              ))}
            </select>
          </div>

          <div className="col-6 col-md-4 col-lg-2">
            <label className="form-label small text-muted-theme mb-1">ไตรมาส (ปีงบฯ)</label>
            <select
              className="form-select form-select-sm rounded-pill"
              value={selectedQuarter}
              onChange={(e) => onChangeQuarter(e.target.value)}
            >
              <option value="ALL">ทุกไตรมาส</option>
              <option value="1">Q1 (ต.ค. – ธ.ค.)</option>
              <option value="2">Q2 (ม.ค. – มี.ค.)</option>
              <option value="3">Q3 (เม.ย. – มิ.ย.)</option>
              <option value="4">Q4 (ก.ค. – ก.ย.)</option>
            </select>
          </div>

          <div className="col-6 col-md-4 col-lg-2">
            <label className="form-label small text-muted-theme mb-1">เดือน</label>
            <select
              className="form-select form-select-sm rounded-pill"
              value={selectedMonth}
              onChange={(e) => onChangeMonth(e.target.value)}
            >
              <option value="ALL">ทุกเดือน</option>
              {monthOptions.map((m) => (
                <option key={m.value} value={String(m.value)}>
                  {m.label}
                </option>
              ))}
            </select>
          </div>

          <div className="col-6 col-md-4 col-lg-2">
            <label className="form-label small text-muted-theme mb-1">ตั้งแต่วันที่</label>
            <input
              type="date"
              className="form-control form-control-sm rounded-pill"
              value={dateStart}
              onChange={(e) => onChangeDateStart(e.target.value)}
            />
          </div>

          <div className="col-6 col-md-4 col-lg-2">
            <label className="form-label small text-muted-theme mb-1">ถึงวันที่</label>
            <input
              type="date"
              className="form-control form-control-sm rounded-pill"
              value={dateEnd}
              onChange={(e) => onChangeDateEnd(e.target.value)}
            />
          </div>

          <div className="col-6 col-md-4 col-lg-2">
            <label className="form-label small text-muted-theme mb-1">เหตุการณ์สำคัญ</label>
            <select
              className="form-select form-select-sm rounded-pill"
              value={eventFilter}
              onChange={(e) => onChangeEventFilter(e.target.value)}
            >
              <option value="ALL">ทุกวันทำการ</option>
              <option value="tb_found">เฉพาะวันที่พบผู้ป่วย TB</option>
              <option value="mpox">เฉพาะวันที่พบ Mpox / โรคระบาด</option>
              <option value="er_refer">เฉพาะวันที่มีการส่ง ER</option>
              <option value="high_positivity">เฉพาะวัน Swab+ &ge; 20%</option>
              <option value="duplicate">เฉพาะวันที่บันทึกซ้ำหลายรอบ</option>
              <option value="has_remarks">เฉพาะวันที่มีหมายเหตุ (อื่นๆ)</option>
            </select>
          </div>
        </div>
      </div>
    </div>
  );
}
