import React, { useEffect, useMemo, useState } from 'react';
import TimeReportSection from './TimeReportSection.jsx';
import { formatRatePct } from '../utils/analyticsEngine.js';

function SortHeader({ colKey, label, align = 'end', sortKey, sortDir, onSort }) {
  const active = sortKey === colKey;
  const ariaSort = active ? (sortDir === 'desc' ? 'descending' : 'ascending') : 'none';

  function handleKeyDown(e) {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onSort(colKey);
    }
  }

  return (
    <th
      scope="col"
      role="columnheader"
      aria-sort={ariaSort}
      tabIndex={0}
      className={`text-${align}`}
      style={{ cursor: 'pointer', userSelect: 'none' }}
      onClick={() => onSort(colKey)}
      onKeyDown={handleKeyDown}
    >
      {label}{' '}
      {active && (
        <i
          className={`bi ${sortDir === 'desc' ? 'bi-caret-down-fill' : 'bi-caret-up-fill'} ms-1`}
          aria-hidden="true"
        />
      )}
    </th>
  );
}

export default function DailyLogSection({
  analytics,
  dailySeries,
  totalDays = 0,
  selectedDayDetail,
  onSelectDay,
  onExportDailyCsv,
  onExportMonthlyCsv,
}) {
  const [subView, setSubView] = useState('daily'); // 'daily' | 'summary'
  const [searchQuery, setSearchQuery] = useState('');
  const [sortKey, setSortKey] = useState('dateKey');
  const [sortDir, setSortDir] = useState('desc');

  // Automatically switch to daily view whenever a day detail modal is opened
  useEffect(() => {
    if (selectedDayDetail) {
      setSubView('daily');
    }
  }, [selectedDayDetail]);

  // Close Day Detail Modal with Escape key
  useEffect(() => {
    if (!selectedDayDetail) return undefined;
    function handleKeyDown(e) {
      if (e.key === 'Escape') {
        onSelectDay(null);
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedDayDetail, onSelectDay]);

  const rows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const filtered = !q
      ? dailySeries
      : dailySeries.filter(
          (r) =>
            r.dateLabel.toLowerCase().includes(q) ||
            r.weekdayLabel.toLowerCase().includes(q) ||
            (r.remarks && r.remarks.toLowerCase().includes(q))
        );

    const dir = sortDir === 'desc' ? -1 : 1;
    return filtered.slice().sort((a, b) => {
      if (sortKey === 'dateKey') return a.dateKey.localeCompare(b.dateKey) * dir;
      return ((Number(a[sortKey]) || 0) - (Number(b[sortKey]) || 0)) * dir;
    });
  }, [dailySeries, searchQuery, sortKey, sortDir]);

  function handleSort(key) {
    if (sortKey === key) {
      setSortDir((d) => (d === 'desc' ? 'asc' : 'desc'));
    } else {
      setSortKey(key);
      setSortDir('desc');
    }
  }

  return (
    <div className="d-flex flex-column gap-3">
      {/* Segmented Toggle: ทะเบียนรายวัน | สรุปรายช่วงเวลา */}
      <div className="pastel-card p-2 p-sm-3 d-flex flex-wrap align-items-center justify-content-between gap-2">
        <div
          className="btn-group btn-group-sm"
          role="group"
          aria-label="เลือกรูปแบบมุมมองทะเบียนและรายงาน"
        >
          <button
            type="button"
            className={`btn rounded-start-pill px-3 ${
              subView === 'daily' ? 'btn-pastel-primary' : 'btn-pastel-soft'
            }`}
            aria-pressed={subView === 'daily'}
            onClick={() => setSubView('daily')}
          >
            <i className="bi bi-table me-1" aria-hidden="true" />
            ทะเบียนรายวัน
          </button>
          <button
            type="button"
            className={`btn rounded-end-pill px-3 ${
              subView === 'summary' ? 'btn-pastel-primary' : 'btn-pastel-soft'
            }`}
            aria-pressed={subView === 'summary'}
            onClick={() => setSubView('summary')}
          >
            <i className="bi bi-calendar3 me-1" aria-hidden="true" />
            สรุปรายช่วงเวลา
          </button>
        </div>

        <small className="text-muted-theme d-none d-md-inline">
          {subView === 'daily'
            ? 'คลิกหรือแตะแต่ละวันเพื่อดูรายละเอียดครบทุกช่อง'
            : 'สรุปเปรียบเทียบรายเดือน รายไตรมาส และรายปีงบประมาณ'}
        </small>
      </div>

      {subView === 'summary' ? (
        <TimeReportSection
          analytics={analytics}
          onExportMonthlyCsv={onExportMonthlyCsv}
          totalDays={totalDays}
        />
      ) : (
        <div className="pastel-card p-3 p-md-4">
          <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
            <div>
              <h2 className="h6 fw-bold font-display mb-0">
                <i className="bi bi-table me-2 text-accent" aria-hidden="true" />
                ทะเบียนข้อมูลรายวันคลินิก ARI ({rows.length.toLocaleString()} วัน)
              </h2>
              <small className="text-muted-theme">
                คลิกที่แถวเพื่อดูรายละเอียดครบทุกช่องและตรวจสอบรายรอบกรณีบันทึกซ้ำวันเดียวกัน
              </small>
            </div>

            <div className="d-flex flex-wrap gap-2">
              <input
                type="search"
                className="form-control form-control-sm rounded-pill"
                style={{ width: 220 }}
                placeholder="ค้นหาวันที่ หรือ หมายเหตุ..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                aria-label="ค้นหาวันที่ หรือ หมายเหตุ"
              />
              <button
                type="button"
                className="btn btn-sm btn-pastel-primary px-3"
                onClick={onExportDailyCsv}
              >
                <i className="bi bi-file-earmark-spreadsheet-fill me-1" aria-hidden="true" />
                ส่งออก CSV
              </button>
            </div>
          </div>

          {rows.length === 0 ? (
            <div className="text-center text-muted-theme py-4">
              {searchQuery.trim()
                ? 'ไม่พบรายการที่ตรงกับคำค้นหา'
                : totalDays === 0
                ? 'ยังไม่มีข้อมูลในระบบ — กด "ดึงข้อมูลล่าสุด" เพื่อโหลดจากชีตคลินิก ARI'
                : 'ไม่มีข้อมูลในช่วงเวลาที่เลือก — ลองขยายช่วงวันที่หรือล้างตัวกรอง'}
            </div>
          ) : (
            <>
              {/* Mobile portrait card list (< sm) */}
              <div className="d-sm-none d-flex flex-column gap-2">
                {rows.map((r) => (
                  <button
                    key={r.dateKey}
                    type="button"
                    className="btn text-start p-3 rounded-4 border w-100"
                    style={{
                      backgroundColor: 'var(--bg-surface-soft)',
                      borderColor: 'var(--border-soft)',
                    }}
                    onClick={() => onSelectDay(r)}
                  >
                    <div className="d-flex justify-content-between align-items-start gap-2 mb-2">
                      <div>
                        <div className="fw-bold small">{r.dateLabel}</div>
                        <div className="small text-muted-theme">{r.weekdayLabel}</div>
                      </div>
                      <div className="text-end tabular-nums">
                        <span className="fs-6 fw-bold text-accent">
                          {r.patients.toLocaleString()}
                        </span>{' '}
                        <span className="small text-muted-theme">ราย</span>
                      </div>
                    </div>

                    <div className="d-flex flex-wrap gap-2 small tabular-nums mb-1">
                      <span>
                        Swab+: <strong>{r.swabPositive.toLocaleString()}</strong> (
                        {formatRatePct(r.swabPositivityRate)})
                      </span>
                      <span>
                        ER: <strong>{r.referEr}</strong>
                      </span>
                      {r.tbDetected > 0 && (
                        <span className="badge text-bg-warning rounded-pill">
                          TB {r.tbDetected}
                        </span>
                      )}
                      {r.mpoxEpidemic > 0 && (
                        <span className="badge text-bg-danger rounded-pill">
                          Mpox {r.mpoxEpidemic}
                        </span>
                      )}
                    </div>

                    {(r.isDuplicateDate || r.anomalies.length > 0 || r.remarks) && (
                      <div className="d-flex flex-wrap gap-1 mt-2">
                        {r.isDuplicateDate && (
                          <span className="badge text-bg-warning rounded-pill">
                            {r.submissionCount} รอบ
                          </span>
                        )}
                        {r.anomalies.length > 0 && (
                          <span className="badge text-bg-danger rounded-pill">ตรวจทาน</span>
                        )}
                        {r.remarks && (
                          <span className="badge badge-pastel text-truncate" style={{ maxWidth: 200 }}>
                            <i className="bi bi-chat-text me-1" aria-hidden="true" />
                            หมายเหตุ
                          </span>
                        )}
                      </div>
                    )}
                  </button>
                ))}
              </div>

              {/* Desktop / Tablet sortable table (>= sm) */}
              <div className="d-none d-sm-block table-responsive">
                <table className="table table-sm table-hover table-pastel align-middle mb-0">
                  <thead>
                    <tr>
                      <SortHeader
                        colKey="dateKey"
                        label="วันที่"
                        align="start"
                        sortKey={sortKey}
                        sortDir={sortDir}
                        onSort={handleSort}
                      />
                      <SortHeader
                        colKey="patients"
                        label="ผู้ป่วย"
                        sortKey={sortKey}
                        sortDir={sortDir}
                        onSort={handleSort}
                      />
                      <SortHeader
                        colKey="swab"
                        label="Swab"
                        sortKey={sortKey}
                        sortDir={sortDir}
                        onSort={handleSort}
                      />
                      <SortHeader
                        colKey="swabPositive"
                        label="Swab+"
                        sortKey={sortKey}
                        sortDir={sortDir}
                        onSort={handleSort}
                      />
                      <SortHeader
                        colKey="swabPositivityRate"
                        label="% บวก"
                        sortKey={sortKey}
                        sortDir={sortDir}
                        onSort={handleSort}
                      />
                      <SortHeader
                        colKey="cxr"
                        label="CXR"
                        sortKey={sortKey}
                        sortDir={sortDir}
                        onSort={handleSort}
                      />
                      <SortHeader
                        colKey="lab"
                        label="Lab"
                        sortKey={sortKey}
                        sortDir={sortDir}
                        onSort={handleSort}
                      />
                      <SortHeader
                        colKey="tbScreened"
                        label="คัดกรอง TB"
                        sortKey={sortKey}
                        sortDir={sortDir}
                        onSort={handleSort}
                      />
                      <SortHeader
                        colKey="tbDetected"
                        label="พบ TB"
                        sortKey={sortKey}
                        sortDir={sortDir}
                        onSort={handleSort}
                      />
                      <SortHeader
                        colKey="mpoxEpidemic"
                        label="Mpox"
                        sortKey={sortKey}
                        sortDir={sortDir}
                        onSort={handleSort}
                      />
                      <SortHeader
                        colKey="referEr"
                        label="ER"
                        sortKey={sortKey}
                        sortDir={sortDir}
                        onSort={handleSort}
                      />
                      <SortHeader
                        colKey="totalReferrals"
                        label="รวมส่งต่อ"
                        sortKey={sortKey}
                        sortDir={sortDir}
                        onSort={handleSort}
                      />
                      <th scope="col">สถานะ</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((r) => (
                      <tr
                        key={r.dateKey}
                        style={{ cursor: 'pointer' }}
                        onClick={() => onSelectDay(r)}
                      >
                        <td className="text-nowrap fw-semibold">
                          {r.dateLabel}
                          <div className="small text-muted-theme fw-normal">{r.weekdayLabel}</div>
                        </td>
                        <td className="text-end tabular-nums fw-bold">{r.patients.toLocaleString()}</td>
                        <td className="text-end tabular-nums">{r.swab.toLocaleString()}</td>
                        <td className="text-end tabular-nums">{r.swabPositive.toLocaleString()}</td>
                        <td className="text-end tabular-nums">
                          {formatRatePct(r.swabPositivityRate)}
                        </td>
                        <td className="text-end tabular-nums">{r.cxr.toLocaleString()}</td>
                        <td className="text-end tabular-nums">{r.lab.toLocaleString()}</td>
                        <td className="text-end tabular-nums">{r.tbScreened.toLocaleString()}</td>
                        <td
                          className={`text-end tabular-nums ${
                            r.tbDetected > 0 ? 'text-danger fw-bold' : ''
                          }`}
                        >
                          {r.tbDetected}
                        </td>
                        <td
                          className={`text-end tabular-nums ${
                            r.mpoxEpidemic > 0 ? 'text-danger fw-bold' : ''
                          }`}
                        >
                          {r.mpoxEpidemic}
                        </td>
                        <td className="text-end tabular-nums">{r.referEr}</td>
                        <td className="text-end tabular-nums fw-semibold">{r.totalReferrals}</td>
                        <td className="text-nowrap">
                          <div className="d-flex gap-1">
                            {r.isDuplicateDate && (
                              <span
                                className="badge text-bg-warning rounded-pill"
                                title="ส่งข้อมูลหลายรอบในวันเดียวกัน (ใช้ยอดรอบล่าสุดของวัน)"
                              >
                                {r.submissionCount} รอบ
                              </span>
                            )}
                            {r.anomalies.length > 0 && (
                              <span
                                className="badge text-bg-danger rounded-pill"
                                title="พบค่าผิดปกติทางตรรกะ"
                              >
                                ตรวจทาน
                              </span>
                            )}
                            {r.remarks && (
                              <span className="badge badge-pastel" title={r.remarks}>
                                <i className="bi bi-chat-text" aria-hidden="true" />
                              </span>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      )}

      {/* Drill-down Day Modal */}
      {selectedDayDetail && (
        <div
          className="modal show d-block"
          role="dialog"
          aria-modal="true"
          aria-labelledby="day-detail-modal-title"
          tabIndex="-1"
          style={{ backgroundColor: 'rgba(8, 20, 36, 0.55)' }}
          onClick={() => onSelectDay(null)}
        >
          <div
            className="modal-dialog modal-lg modal-dialog-scrollable"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-content rounded-4">
              <div className="modal-header">
                <h3 id="day-detail-modal-title" className="modal-title h6 fw-bold font-display">
                  <i className="bi bi-calendar2-day-fill me-2 text-accent" aria-hidden="true" />
                  รายละเอียดประจำวันที่ {selectedDayDetail.dateLabel} ({selectedDayDetail.weekdayLabel})
                </h3>
                <button
                  type="button"
                  className="btn-close"
                  onClick={() => onSelectDay(null)}
                  aria-label="ปิดหน้าต่าง"
                />
              </div>
              <div className="modal-body">
                <div className="row g-2 small tabular-nums mb-3">
                  {[
                    ['ยอดผู้ป่วย', selectedDayDetail.patients],
                    ['Swab', selectedDayDetail.swab],
                    [
                      'Triage (Swab+)',
                      `${selectedDayDetail.swabPositive} (${
                        selectedDayDetail.swabPositivityRate === null
                          ? 'ไม่มีการตรวจ'
                          : `${selectedDayDetail.swabPositivityRate}%`
                      })`,
                    ],
                    ['CXR', selectedDayDetail.cxr],
                    ['ส่งตรวจ Lab', selectedDayDetail.lab],
                    ['คัดกรอง TB', selectedDayDetail.tbScreened],
                    ['พบผู้ป่วย TB', selectedDayDetail.tbDetected],
                    ['Mpox / โรคระบาด', selectedDayDetail.mpoxEpidemic],
                    ['ส่ง ER', selectedDayDetail.referEr],
                    ['Consult Med', selectedDayDetail.consultMed],
                    ['Consult ENT', selectedDayDetail.consultEnt],
                    ['PCU13 / อื่นๆ', selectedDayDetail.referPcu13],
                  ].map(([lbl, val]) => (
                    <div className="col-6 col-md-4" key={lbl}>
                      <div
                        className="p-2 rounded-3 border"
                        style={{ borderColor: 'var(--border-soft)' }}
                      >
                        <div className="text-muted-theme">{lbl}</div>
                        <div className="fw-bold fs-6">{val}</div>
                      </div>
                    </div>
                  ))}
                </div>

                {selectedDayDetail.remarks && (
                  <div className="alert alert-info py-2 px-3 small rounded-3">
                    <strong>หมายเหตุ (อื่นๆ):</strong> {selectedDayDetail.remarks}
                  </div>
                )}

                {selectedDayDetail.anomalies.length > 0 && (
                  <div className="alert alert-danger py-2 px-3 small rounded-3">
                    <strong>รายการควรตรวจทาน:</strong>
                    <ul className="mb-0 mt-1 ps-3">
                      {selectedDayDetail.anomalies.map((a) => (
                        <li key={a.code}>{a.label}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {selectedDayDetail.rawSubmissions.length > 1 && (
                  <div className="mt-3">
                    <h4 className="h6 fw-bold mb-2">
                      ประวัติการบันทึกซ้ำในวันเดียวกัน ({selectedDayDetail.rawSubmissions.length} รอบ — ใช้ยอดรอบล่าสุดของวัน)
                    </h4>
                    <div className="table-responsive">
                      <table className="table table-sm table-bordered small align-middle mb-0 tabular-nums">
                        <thead>
                          <tr>
                            <th>รอบที่</th>
                            <th>เวลาบันทึก</th>
                            <th className="text-end">ผู้ป่วย</th>
                            <th className="text-end">Swab</th>
                            <th className="text-end">Swab+</th>
                            <th className="text-end">CXR</th>
                            <th className="text-end">ER</th>
                            <th>หมายเหตุ</th>
                          </tr>
                        </thead>
                        <tbody>
                          {selectedDayDetail.rawSubmissions.map((sub, i) => (
                            <tr key={`${sub.rowIndex}-${i}`}>
                              <td>#{i + 1}</td>
                              <td className="text-nowrap">{sub.timestampIso || '-'}</td>
                              <td className="text-end">{sub.patients}</td>
                              <td className="text-end">{sub.swab}</td>
                              <td className="text-end">{sub.swabPositive}</td>
                              <td className="text-end">{sub.cxr}</td>
                              <td className="text-end">{sub.referEr}</td>
                              <td>{sub.remarks || '-'}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-sm btn-pastel-primary px-4"
                  onClick={() => onSelectDay(null)}
                >
                  ปิดหน้าต่าง
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
