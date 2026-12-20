import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { computeAnalytics } from '../utils/analyticsEngine.js';
import { buildPrintScopeTitle, sortDailyForPrint } from '../utils/printReportHelpers.js';
import { formatThaiDateTime, getCalendarBeYearForFiscalMonth, getThaiMonthLabel } from '../utils/thaiTime.js';

export default function PrintReportPortal({
  dailyRecords,
  fiscalYears,
  initialFilters,
  onClose,
}) {
  const [orientation, setOrientation] = useState('landscape'); // 'landscape' | 'portrait'
  const [reportFormat, setReportFormat] = useState('daily'); // 'daily' | 'monthly'
  const [showSummaryBox, setShowSummaryBox] = useState(true);
  const [showInsightsBox, setShowInsightsBox] = useState(true);
  const [sortKey, setSortKey] = useState('dateKey');
  const [sortDir, setSortDir] = useState('asc');

  const [fiscalYear, setFiscalYear] = useState(initialFilters?.fiscalYear || 'ALL');
  const [quarter, setQuarter] = useState(initialFilters?.quarter || 'ALL');
  const [month, setMonth] = useState(initialFilters?.month || 'ALL');
  const [dateStart, setDateStart] = useState(initialFilters?.dateStart || '');
  const [dateEnd, setDateEnd] = useState(initialFilters?.dateEnd || '');
  const [eventFilter, setEventFilter] = useState(initialFilters?.eventFilter || 'ALL');

  const [preparerName, setPreparerName] = useState('เจ้าหน้าที่คลินิก ARI');
  const [reviewerName, setReviewerName] = useState('หัวหน้าคลินิก ARI');

  useEffect(() => {
    document.body.classList.add('print-portal-active');
    function handleKeyDown(e) {
      if (e.key === 'Escape') {
        onClose();
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.classList.remove('print-portal-active');
    };
  }, [onClose]);

  const scopedAnalytics = useMemo(() => {
    return computeAnalytics(dailyRecords, {
      fiscalYear,
      quarter,
      month,
      dateStart,
      dateEnd,
      eventFilter,
    });
  }, [dailyRecords, fiscalYear, quarter, month, dateStart, dateEnd, eventFilter]);

  const sortedDaily = useMemo(
    () => sortDailyForPrint(scopedAnalytics.dailySeries, sortKey, sortDir),
    [scopedAnalytics.dailySeries, sortKey, sortDir]
  );

  const scopeTitle = useMemo(
    () => buildPrintScopeTitle({ fiscalYear, quarter, month, dateStart, dateEnd }),
    [fiscalYear, quarter, month, dateStart, dateEnd]
  );

  const monthOptions = [10, 11, 12, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((mNum) => {
    const beYear = getCalendarBeYearForFiscalMonth(fiscalYear, mNum);
    return {
      value: mNum,
      label: beYear ? `${getThaiMonthLabel(mNum, true)} ${beYear}` : getThaiMonthLabel(mNum, false),
    };
  });

  const { summary, monthlySeries, smartInsights } = scopedAnalytics;
  const isPortrait = orientation === 'portrait';

  return createPortal(
    <div className="print-portal-overlay" role="dialog" aria-modal="true" aria-label="พิมพ์รายงาน A4">
      <style>{`@page { size: A4 ${orientation}; margin: 10mm; }`}</style>

      {/* Toolbar (No Print) */}
      <div className="print-toolbar-card no-print">
        <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
          <div className="fw-bold font-display fs-5">
            <i className="bi bi-printer-fill me-2 text-info" />
            ตั้งค่าและพิมพ์รายงานมาตรฐาน A4 — คลินิก ARI
          </div>
          <div className="d-flex gap-2">
            <button
              type="button"
              className="btn btn-sm btn-primary rounded-pill px-4"
              onClick={() => window.print()}
            >
              <i className="bi bi-printer-fill me-1" />
              สั่งพิมพ์ / บันทึกเป็น PDF
            </button>
            <button
              type="button"
              className="btn btn-sm btn-outline-secondary rounded-pill px-3"
              onClick={onClose}
            >
              <i className="bi bi-x-lg me-1" />
              ปิดหน้าพิมพ์
            </button>
          </div>
        </div>

        <div className="row g-2 small">
          <div className="col-6 col-md-3 col-lg-2">
            <label className="form-label mb-1">รูปแบบรายงาน</label>
            <select
              className="form-select form-select-sm"
              value={reportFormat}
              onChange={(e) => setReportFormat(e.target.value)}
            >
              <option value="daily">ทะเบียนรายวัน</option>
              <option value="monthly">สรุปรายเดือน</option>
            </select>
          </div>

          <div className="col-6 col-md-3 col-lg-2">
            <label className="form-label mb-1">แนวกระดาษ A4</label>
            <select
              className="form-select form-select-sm"
              value={orientation}
              onChange={(e) => setOrientation(e.target.value)}
            >
              <option value="landscape">แนวนอน (Landscape)</option>
              <option value="portrait">แนวตั้ง (Portrait)</option>
            </select>
          </div>

          <div className="col-6 col-md-3 col-lg-2">
            <label className="form-label mb-1">ปีงบประมาณ</label>
            <select
              className="form-select form-select-sm"
              value={fiscalYear}
              onChange={(e) => setFiscalYear(e.target.value)}
            >
              <option value="ALL">ทุกปีงบประมาณ</option>
              {fiscalYears.map((fy) => (
                <option key={fy} value={String(fy)}>
                  ปีงบฯ {fy}
                </option>
              ))}
            </select>
          </div>

          <div className="col-6 col-md-3 col-lg-2">
            <label className="form-label mb-1">ไตรมาส</label>
            <select
              className="form-select form-select-sm"
              value={quarter}
              onChange={(e) => setQuarter(e.target.value)}
            >
              <option value="ALL">ทุกไตรมาส</option>
              <option value="1">Q1</option>
              <option value="2">Q2</option>
              <option value="3">Q3</option>
              <option value="4">Q4</option>
            </select>
          </div>

          <div className="col-6 col-md-3 col-lg-2">
            <label className="form-label mb-1">เดือน</label>
            <select
              className="form-select form-select-sm"
              value={month}
              onChange={(e) => setMonth(e.target.value)}
            >
              <option value="ALL">ทุกเดือน</option>
              {monthOptions.map((m) => (
                <option key={m.value} value={String(m.value)}>
                  {m.label}
                </option>
              ))}
            </select>
          </div>

          <div className="col-6 col-md-3 col-lg-2">
            <label className="form-label mb-1">เหตุการณ์</label>
            <select
              className="form-select form-select-sm"
              value={eventFilter}
              onChange={(e) => setEventFilter(e.target.value)}
            >
              <option value="ALL">ทั้งหมด</option>
              <option value="tb_found">พบ TB</option>
              <option value="mpox">พบ Mpox</option>
              <option value="er_refer">ส่ง ER</option>
            </select>
          </div>

          <div className="col-6 col-md-3 col-lg-2">
            <label className="form-label mb-1">ตั้งแต่วันที่</label>
            <input
              type="date"
              className="form-control form-control-sm"
              value={dateStart}
              onChange={(e) => setDateStart(e.target.value)}
            />
          </div>

          <div className="col-6 col-md-3 col-lg-2">
            <label className="form-label mb-1">ถึงวันที่</label>
            <input
              type="date"
              className="form-control form-control-sm"
              value={dateEnd}
              onChange={(e) => setDateEnd(e.target.value)}
            />
          </div>

          <div className="col-6 col-md-3 col-lg-2">
            <label className="form-label mb-1">เรียงตาม</label>
            <div className="input-group input-group-sm">
              <select
                className="form-select"
                value={sortKey}
                onChange={(e) => setSortKey(e.target.value)}
              >
                <option value="dateKey">วันที่</option>
                <option value="patients">ยอดผู้ป่วย</option>
                <option value="swabPositive">Swab+</option>
                <option value="referEr">ส่ง ER</option>
              </select>
              <button
                type="button"
                className="btn btn-outline-secondary"
                onClick={() => setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'))}
              >
                {sortDir === 'asc' ? 'น้อย→มาก' : 'มาก→น้อย'}
              </button>
            </div>
          </div>

          <div className="col-6 col-md-3 col-lg-3">
            <label className="form-label mb-1">ผู้จัดทำรายงาน</label>
            <input
              type="text"
              className="form-control form-control-sm"
              value={preparerName}
              onChange={(e) => setPreparerName(e.target.value)}
            />
          </div>

          <div className="col-6 col-md-3 col-lg-3">
            <label className="form-label mb-1">ผู้ตรวจสอบ / หัวหน้างาน</label>
            <input
              type="text"
              className="form-control form-control-sm"
              value={reviewerName}
              onChange={(e) => setReviewerName(e.target.value)}
            />
          </div>

          <div className="col-12 d-flex flex-wrap gap-3 pt-1">
            <label className="form-check-label d-flex align-items-center gap-1">
              <input
                type="checkbox"
                className="form-check-input"
                checked={showSummaryBox}
                onChange={(e) => setShowSummaryBox(e.target.checked)}
              />
              แสดงกล่องสรุปตัวชี้วัดหลัก
            </label>
            <label className="form-check-label d-flex align-items-center gap-1">
              <input
                type="checkbox"
                className="form-check-input"
                checked={showInsightsBox}
                onChange={(e) => setShowInsightsBox(e.target.checked)}
              />
              แสดงบทวิเคราะห์สรุปสถานการณ์
            </label>
          </div>
        </div>
      </div>

      {/* A4 Printable Sheet */}
      <div className="print-preview-scroll">
      <div className={isPortrait ? 'a4-sheet-portrait' : 'a4-sheet-landscape'}>
        <div className="d-flex justify-content-between align-items-start border-bottom pb-2 mb-2">
          <div>
            <h1 className="h5 fw-bold mb-1">
              รายงานผลการดำเนินงานคลินิกโรคติดเชื้อระบบทางเดินหายใจเฉียบพลัน (ARI Clinic)
            </h1>
            <div className="small text-secondary">
              โรงพยาบาลนครพิงค์ • ขอบเขตข้อมูล: <strong>{scopeTitle}</strong>
            </div>
          </div>
          <div className="text-end small text-secondary">
            <div>พิมพ์เมื่อ: {formatThaiDateTime(new Date())}</div>
            <div>จำนวนวันทำการ: {summary.operatingDays.toLocaleString()} วัน</div>
          </div>
        </div>

        {showSummaryBox && (
          <div className="print-summary-box mb-2 small tabular-nums">
            <div className="row g-2">
              <div className="col-3">
                <strong>ผู้ป่วยรวม:</strong> {summary.patients.toLocaleString()} ราย (เฉลี่ย {summary.avgPatientsPerDay}/วัน)
              </div>
              <div className="col-3">
                <strong>Swab / ผลบวก:</strong> {summary.swab.toLocaleString()} / {summary.swabPositive.toLocaleString()} (
                {summary.swabPositivityRate === null ? 'ไม่มีการตรวจ' : `${summary.swabPositivityRate}%`})
              </div>
              <div className="col-3">
                <strong>CXR / Lab / TB:</strong> {summary.cxr.toLocaleString()} / {summary.lab.toLocaleString()} / พบ TB {summary.tbDetected}
              </div>
              <div className="col-3">
                <strong>Mpox / ส่งต่อรวม:</strong> {summary.mpoxEpidemic} / {summary.totalReferrals.toLocaleString()} (ER {summary.referEr})
              </div>
            </div>
          </div>
        )}

        {reportFormat === 'daily' ? (
          <table className={`a4-print-table ${isPortrait ? 'a4-table-portrait-full' : ''}`}>
            <thead>
              <tr>
                <th style={{ width: '11%' }}>วันที่</th>
                <th style={{ width: '7%' }}>ผู้ป่วย</th>
                <th style={{ width: '6%' }}>Swab</th>
                <th style={{ width: '7%' }}>Swab+</th>
                <th style={{ width: '7%' }}>%บวก</th>
                <th style={{ width: '6%' }}>CXR</th>
                <th style={{ width: '6%' }}>Lab</th>
                <th style={{ width: '7%' }}>คัดTB</th>
                <th style={{ width: '6%' }}>พบTB</th>
                <th style={{ width: '6%' }}>Mpox</th>
                <th style={{ width: '6%' }}>ER</th>
                <th style={{ width: '6%' }}>Med</th>
                <th style={{ width: '6%' }}>ENT</th>
                <th style={{ width: '6%' }}>PCU13</th>
                <th style={{ width: '7%' }}>รวมส่ง</th>
              </tr>
            </thead>
            <tbody>
              {sortedDaily.map((r) => (
                <tr key={r.dateKey}>
                  <td>{r.dateLabelShort}</td>
                  <td className="text-end fw-bold">{r.patients.toLocaleString()}</td>
                  <td className="text-end">{r.swab.toLocaleString()}</td>
                  <td className="text-end">{r.swabPositive.toLocaleString()}</td>
                  <td className="text-end">{r.swabPositivityRate === null ? '—' : `${r.swabPositivityRate}%`}</td>
                  <td className="text-end">{r.cxr.toLocaleString()}</td>
                  <td className="text-end">{r.lab.toLocaleString()}</td>
                  <td className="text-end">{r.tbScreened.toLocaleString()}</td>
                  <td className="text-end">{r.tbDetected}</td>
                  <td className="text-end">{r.mpoxEpidemic}</td>
                  <td className="text-end">{r.referEr}</td>
                  <td className="text-end">{r.consultMed}</td>
                  <td className="text-end">{r.consultEnt}</td>
                  <td className="text-end">{r.referPcu13}</td>
                  <td className="text-end fw-semibold">{r.totalReferrals}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <td>รวมทั้งหมด</td>
                <td className="text-end">{summary.patients.toLocaleString()}</td>
                <td className="text-end">{summary.swab.toLocaleString()}</td>
                <td className="text-end">{summary.swabPositive.toLocaleString()}</td>
                <td className="text-end">
                  {summary.swabPositivityRate === null ? '—' : `${summary.swabPositivityRate}%`}
                </td>
                <td className="text-end">{summary.cxr.toLocaleString()}</td>
                <td className="text-end">{summary.lab.toLocaleString()}</td>
                <td className="text-end">{summary.tbScreened.toLocaleString()}</td>
                <td className="text-end">{summary.tbDetected}</td>
                <td className="text-end">{summary.mpoxEpidemic}</td>
                <td className="text-end">{summary.referEr}</td>
                <td className="text-end">{summary.consultMed}</td>
                <td className="text-end">{summary.consultEnt}</td>
                <td className="text-end">{summary.referPcu13}</td>
                <td className="text-end">{summary.totalReferrals.toLocaleString()}</td>
              </tr>
            </tfoot>
          </table>
        ) : (
          <table className={`a4-print-table ${isPortrait ? 'a4-table-portrait-full' : ''}`}>
            <thead>
              <tr>
                <th style={{ width: '14%' }}>เดือน</th>
                <th style={{ width: '6%' }}>วัน</th>
                <th style={{ width: '7%' }}>ผู้ป่วย</th>
                <th style={{ width: '6%' }}>Swab</th>
                <th style={{ width: '6%' }}>Swab+</th>
                <th style={{ width: '7%' }}>%บวก</th>
                <th style={{ width: '6%' }}>CXR</th>
                <th style={{ width: '6%' }}>Lab</th>
                <th style={{ width: '7%' }}>คัดTB</th>
                <th style={{ width: '6%' }}>พบTB</th>
                <th style={{ width: '6%' }}>Mpox</th>
                <th style={{ width: '6%' }}>ER</th>
                <th style={{ width: '6%' }}>Med</th>
                <th style={{ width: '6%' }}>ENT</th>
                <th style={{ width: '5%' }}>PCU</th>
              </tr>
            </thead>
            <tbody>
              {monthlySeries.map((m) => (
                <tr key={m.monthKey}>
                  <td>{m.monthLabelFull}</td>
                  <td className="text-end">{m.operatingDays}</td>
                  <td className="text-end fw-bold">{m.patients.toLocaleString()}</td>
                  <td className="text-end">{m.swab.toLocaleString()}</td>
                  <td className="text-end">{m.swabPositive.toLocaleString()}</td>
                  <td className="text-end">
                    {m.swabPositivityRate === null ? '—' : `${m.swabPositivityRate}%`}
                  </td>
                  <td className="text-end">{m.cxr.toLocaleString()}</td>
                  <td className="text-end">{m.lab.toLocaleString()}</td>
                  <td className="text-end">{m.tbScreened.toLocaleString()}</td>
                  <td className="text-end">{m.tbDetected}</td>
                  <td className="text-end">{m.mpoxEpidemic}</td>
                  <td className="text-end">{m.referEr}</td>
                  <td className="text-end">{m.consultMed}</td>
                  <td className="text-end">{m.consultEnt}</td>
                  <td className="text-end">{m.referPcu13}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <td>รวมทั้งหมด</td>
                <td className="text-end">{summary.operatingDays}</td>
                <td className="text-end">{summary.patients.toLocaleString()}</td>
                <td className="text-end">{summary.swab.toLocaleString()}</td>
                <td className="text-end">{summary.swabPositive.toLocaleString()}</td>
                <td className="text-end">
                  {summary.swabPositivityRate === null ? '—' : `${summary.swabPositivityRate}%`}
                </td>
                <td className="text-end">{summary.cxr.toLocaleString()}</td>
                <td className="text-end">{summary.lab.toLocaleString()}</td>
                <td className="text-end">{summary.tbScreened.toLocaleString()}</td>
                <td className="text-end">{summary.tbDetected}</td>
                <td className="text-end">{summary.mpoxEpidemic}</td>
                <td className="text-end">{summary.referEr}</td>
                <td className="text-end">{summary.consultMed}</td>
                <td className="text-end">{summary.consultEnt}</td>
                <td className="text-end">{summary.referPcu13}</td>
              </tr>
            </tfoot>
          </table>
        )}

        {showInsightsBox && smartInsights.length > 0 && (
          <div className="mt-2 p-2 border rounded small">
            <div className="fw-bold mb-1">สรุปข้อสังเกตเชิงวิเคราะห์:</div>
            <ul className="mb-0 ps-3">
              {smartInsights.slice(0, 4).map((ins, i) => (
                <li key={i}>
                  <strong>{ins.title}:</strong> {ins.body}
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className={`print-signature-grid ${isPortrait ? 'is-portrait' : ''} small text-center`}>
          <div>
            <div className="mb-4">ลงชื่อ..............................................................ผู้จัดทำรายงาน</div>
            <div>( {preparerName} )</div>
            <div className="text-secondary">วันที่ ......./......./.............</div>
          </div>
          <div>
            <div className="mb-4">ลงชื่อ..............................................................ผู้ตรวจสอบ</div>
            <div>( {reviewerName} )</div>
            <div className="text-secondary">วันที่ ......./......./.............</div>
          </div>
        </div>
      </div>
      </div>
    </div>,
    document.body
  );
}
