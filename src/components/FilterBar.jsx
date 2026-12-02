import React, { useState } from 'react';
import { getCalendarBeYearForFiscalMonth, getThaiMonthLabel } from '../utils/thaiTime.js';

export default function FilterBar({
  selectedFiscalYear,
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
  onExportDailyCsv,
  onExportMonthlyCsv,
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

  return (
    <div className="pastel-card p-3 mb-3 mb-lg-4">
      <div className="d-flex d-lg-none align-items-center justify-content-between gap-2">
        <button
          type="button"
          className="btn btn-sm btn-pastel-soft d-flex align-items-center gap-2"
          onClick={() => setMobileExpanded((v) => !v)}
          aria-expanded={mobileExpanded}
        >
          <i className="bi bi-funnel-fill" />
          <span>ตัวกรองช่วงเวลา & เหตุการณ์</span>
          {activeFilterCount > 0 && (
            <span className="badge text-bg-primary rounded-pill tabular-nums">
              {activeFilterCount}
            </span>
          )}
          <i className={`bi ${mobileExpanded ? 'bi-chevron-up' : 'bi-chevron-down'}`} />
        </button>

        <div className="d-flex align-items-center gap-1">
          {activeFilterCount > 0 && (
            <button
              type="button"
              className="btn btn-sm btn-outline-secondary rounded-pill px-2"
              onClick={onResetFilters}
            >
              ล้าง
            </button>
          )}
          <button
            type="button"
            className="btn btn-sm btn-pastel-primary px-2"
            onClick={onExportDailyCsv}
            title="ส่งออก CSV รายวัน"
          >
            <i className="bi bi-file-earmark-spreadsheet-fill" />
          </button>
        </div>
      </div>

      <div className={`${mobileExpanded ? 'mt-3' : 'd-none'} d-lg-block`}>
        <div className="row g-2 align-items-end">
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

          <div className="col-12 col-md-8 col-lg-2">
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

          <div className="col-12 col-lg-2 d-flex flex-wrap gap-1 justify-content-lg-end">
            {activeFilterCount > 0 && (
              <button
                type="button"
                className="btn btn-sm btn-outline-secondary rounded-pill px-2"
                onClick={onResetFilters}
                title="ล้างตัวกรองทั้งหมด"
              >
                <i className="bi bi-arrow-counterclockwise me-1" />
                ล้าง
              </button>
            )}
            <button
              type="button"
              className="btn btn-sm btn-pastel-soft px-2"
              onClick={onExportDailyCsv}
              title="ส่งออก CSV รายวัน"
            >
              <i className="bi bi-download me-1" />
              CSV รายวัน
            </button>
            <button
              type="button"
              className="btn btn-sm btn-pastel-soft px-2"
              onClick={onExportMonthlyCsv}
              title="ส่งออก CSV รายเดือน"
            >
              <i className="bi bi-calendar3 me-1" />
              รายเดือน
            </button>
          </div>
        </div>

        <div className="mt-2 pt-2 border-top d-flex flex-wrap align-items-center justify-content-between gap-2 small text-muted-theme" style={{ borderColor: 'var(--border-soft)' }}>
          <span>
            <i className="bi bi-calendar-check-fill me-1 text-accent" />
            กำลังแสดงผลข้อมูล <strong className="tabular-nums">{filteredDaysCount.toLocaleString()}</strong> วันทำการ
          </span>
          {activeFilterCount > 0 && (
            <span className="badge badge-pastel tabular-nums">
              ใช้งานตัวกรอง {activeFilterCount} รายการ
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
