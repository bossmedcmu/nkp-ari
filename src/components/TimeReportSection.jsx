import React, { useState } from 'react';

export default function TimeReportSection({ analytics, onExportMonthlyCsv, totalDays = 0 }) {
  const [viewMode, setViewMode] = useState('monthly'); // 'monthly' | 'quarterly' | 'fiscal'
  const { monthlySeries, quarterlySeries, fiscalYearSeries } = analytics;

  const activeRows =
    viewMode === 'monthly'
      ? monthlySeries
      : viewMode === 'quarterly'
      ? quarterlySeries
      : fiscalYearSeries;

  return (
    <div className="pastel-card p-3 p-md-4">
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <div>
          <h2 className="h6 fw-bold font-display mb-0">
            <i className="bi bi-calendar3 me-2 text-accent" />
            สรุปผลการดำเนินงานตามช่วงเวลา (ปีงบประมาณไทย 1 ต.ค. – 30 ก.ย.)
          </h2>
          <small className="text-muted-theme">
            เปรียบเทียบยอดผู้ป่วย การตรวจวินิจฉัย คัดกรอง TB และส่งต่อ แยกรายเดือน รายไตรมาส และรายปีงบประมาณ
          </small>
        </div>

        <div className="d-flex flex-wrap gap-2">
          <div className="btn-group btn-group-sm" role="group">
            <button
              type="button"
              className={`btn rounded-start-pill ${
                viewMode === 'monthly' ? 'btn-pastel-primary' : 'btn-pastel-soft'
              }`}
              onClick={() => setViewMode('monthly')}
            >
              รายเดือน
            </button>
            <button
              type="button"
              className={`btn ${
                viewMode === 'quarterly' ? 'btn-pastel-primary' : 'btn-pastel-soft'
              }`}
              onClick={() => setViewMode('quarterly')}
            >
              รายไตรมาส
            </button>
            <button
              type="button"
              className={`btn rounded-end-pill ${
                viewMode === 'fiscal' ? 'btn-pastel-primary' : 'btn-pastel-soft'
              }`}
              onClick={() => setViewMode('fiscal')}
            >
              รายปีงบฯ
            </button>
          </div>

          <button
            type="button"
            className="btn btn-sm btn-pastel-soft px-3"
            onClick={onExportMonthlyCsv}
          >
            <i className="bi bi-download me-1" />
            CSV รายเดือน
          </button>
        </div>
      </div>

      {activeRows.length === 0 ? (
        <div className="text-center text-muted-theme py-4">
          {totalDays === 0
            ? 'ยังไม่มีข้อมูลในระบบ — กด "ดึงข้อมูลล่าสุด" เพื่อโหลดจากชีตคลินิก ARI'
            : 'ไม่มีข้อมูลในช่วงเวลาที่เลือก — ลองขยายช่วงวันที่หรือล้างตัวกรอง'}
        </div>
      ) : (
        <div className="table-responsive">
          <table className="table table-sm table-hover table-pastel align-middle mb-0 tabular-nums">
            <thead>
              <tr>
                <th>
                  {viewMode === 'monthly'
                    ? 'เดือน'
                    : viewMode === 'quarterly'
                    ? 'ไตรมาส'
                    : 'ปีงบประมาณ'}
                </th>
                <th className="text-end">วันทำการ</th>
                <th className="text-end">ผู้ป่วย</th>
                <th className="text-end">เฉลี่ย/วัน</th>
                <th className="text-end">Swab</th>
                <th className="text-end">Swab+</th>
                <th className="text-end">% บวก</th>
                <th className="text-end">CXR</th>
                <th className="text-end">Lab</th>
                <th className="text-end">คัดกรอง TB</th>
                <th className="text-end">พบ TB</th>
                <th className="text-end">Mpox</th>
                <th className="text-end">ส่ง ER</th>
                <th className="text-end">Med</th>
                <th className="text-end">ENT</th>
                <th className="text-end">PCU13</th>
                <th className="text-end">รวมส่งต่อ</th>
              </tr>
            </thead>
            <tbody>
              {activeRows.map((row) => {
                const label =
                  viewMode === 'monthly'
                    ? row.monthLabelFull || row.monthLabel
                    : viewMode === 'quarterly'
                    ? row.quarterLabel
                    : row.fiscalLabel;
                const key = row.monthKey || row.quarterKey || row.fiscalYear;
                return (
                  <tr key={key}>
                    <td className="fw-semibold text-nowrap">{label}</td>
                    <td className="text-end">{row.operatingDays}</td>
                    <td className="text-end fw-bold">{row.patients.toLocaleString()}</td>
                    <td className="text-end">{row.avgPatientsPerDay}</td>
                    <td className="text-end">{row.swab.toLocaleString()}</td>
                    <td className="text-end">{row.swabPositive.toLocaleString()}</td>
                    <td className="text-end">
                      {row.swabPositivityRate === null ? '—' : `${row.swabPositivityRate}%`}
                    </td>
                    <td className="text-end">{row.cxr.toLocaleString()}</td>
                    <td className="text-end">{row.lab.toLocaleString()}</td>
                    <td className="text-end">{row.tbScreened.toLocaleString()}</td>
                    <td className={`text-end ${row.tbDetected > 0 ? 'text-danger fw-bold' : ''}`}>
                      {row.tbDetected}
                    </td>
                    <td className={`text-end ${row.mpoxEpidemic > 0 ? 'text-danger fw-bold' : ''}`}>
                      {row.mpoxEpidemic}
                    </td>
                    <td className="text-end">{row.referEr}</td>
                    <td className="text-end">{row.consultMed}</td>
                    <td className="text-end">{row.consultEnt}</td>
                    <td className="text-end">{row.referPcu13}</td>
                    <td className="text-end fw-semibold">{row.totalReferrals.toLocaleString()}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
