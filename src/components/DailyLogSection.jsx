import React, { useMemo, useState } from 'react';

export default function DailyLogSection({
  dailySeries,
  totalDays = 0,
  selectedDayDetail,
  onSelectDay,
  onExportDailyCsv,
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [sortKey, setSortKey] = useState('dateKey');
  const [sortDir, setSortDir] = useState('desc');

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

  function SortHeader({ colKey, label, align = 'end' }) {
    const active = sortKey === colKey;
    return (
      <th
        className={`text-${align}`}
        style={{ cursor: 'pointer', userSelect: 'none' }}
        onClick={() => handleSort(colKey)}
      >
        {label}{' '}
        {active && (
          <i className={`bi ${sortDir === 'desc' ? 'bi-caret-down-fill' : 'bi-caret-up-fill'} ms-1`} />
        )}
      </th>
    );
  }

  return (
    <div className="pastel-card p-3 p-md-4">
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <div>
          <h2 className="h6 fw-bold font-display mb-0">
            <i className="bi bi-table me-2 text-accent" />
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
          />
          <button
            type="button"
            className="btn btn-sm btn-pastel-primary px-3"
            onClick={onExportDailyCsv}
          >
            <i className="bi bi-file-earmark-spreadsheet-fill me-1" />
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
        <div className="table-responsive">
          <table className="table table-sm table-hover table-pastel align-middle mb-0">
            <thead>
              <tr>
                <SortHeader colKey="dateKey" label="วันที่" align="start" />
                <SortHeader colKey="patients" label="ผู้ป่วย" />
                <SortHeader colKey="swab" label="Swab" />
                <SortHeader colKey="swabPositive" label="Swab+" />
                <SortHeader colKey="swabPositivityRate" label="% บวก" />
                <SortHeader colKey="cxr" label="CXR" />
                <SortHeader colKey="lab" label="Lab" />
                <SortHeader colKey="tbScreened" label="คัดกรอง TB" />
                <SortHeader colKey="tbDetected" label="พบ TB" />
                <SortHeader colKey="mpoxEpidemic" label="Mpox" />
                <SortHeader colKey="referEr" label="ER" />
                <SortHeader colKey="totalReferrals" label="รวมส่งต่อ" />
                <th>สถานะ</th>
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
                    {r.swabPositivityRate === null ? '—' : `${r.swabPositivityRate}%`}
                  </td>
                  <td className="text-end tabular-nums">{r.cxr.toLocaleString()}</td>
                  <td className="text-end tabular-nums">{r.lab.toLocaleString()}</td>
                  <td className="text-end tabular-nums">{r.tbScreened.toLocaleString()}</td>
                  <td className={`text-end tabular-nums ${r.tbDetected > 0 ? 'text-danger fw-bold' : ''}`}>
                    {r.tbDetected}
                  </td>
                  <td className={`text-end tabular-nums ${r.mpoxEpidemic > 0 ? 'text-danger fw-bold' : ''}`}>
                    {r.mpoxEpidemic}
                  </td>
                  <td className="text-end tabular-nums">{r.referEr}</td>
                  <td className="text-end tabular-nums fw-semibold">{r.totalReferrals}</td>
                  <td className="text-nowrap">
                    <div className="d-flex gap-1">
                      {r.isDuplicateDate && (
                        <span className="badge text-bg-warning rounded-pill" title="ส่งข้อมูลหลายรอบในวันเดียวกัน (รวมยอดแล้ว)">
                          {r.submissionCount} รอบ
                        </span>
                      )}
                      {r.anomalies.length > 0 && (
                        <span className="badge text-bg-danger rounded-pill" title="พบค่าผิดปกติทางตรรกะ">
                          ตรวจทาน
                        </span>
                      )}
                      {r.remarks && (
                        <span className="badge badge-pastel" title={r.remarks}>
                          <i className="bi bi-chat-text" />
                        </span>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Drill-down Day Modal */}
      {selectedDayDetail && (
        <div
          className="modal show d-block"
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
                <h3 className="modal-title h6 fw-bold font-display">
                  <i className="bi bi-calendar2-day-fill me-2 text-accent" />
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
                      <div className="p-2 rounded-3 border" style={{ borderColor: 'var(--border-soft)' }}>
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
                      ประวัติการบันทึกซ้ำในวันเดียวกัน ({selectedDayDetail.rawSubmissions.length} รอบ — แดชบอร์ดรวมยอดให้แล้ว)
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
