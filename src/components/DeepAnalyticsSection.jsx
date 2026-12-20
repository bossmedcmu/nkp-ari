import React, { useMemo, useState } from 'react';
import { THAI_DAYS_SHORT } from '../utils/thaiTime.js';
import { formatRatePct } from '../utils/analyticsEngine.js';

export default function DeepAnalyticsSection({ analytics, onSelectDay, totalDays = 0 }) {
  const {
    monthlySeries,
    quarterlySeries,
    surveillance,
    workloadPatterns,
    dataQuality,
    remarksExplorer,
    summary,
  } = analytics;

  const [remarkQuery, setRemarkQuery] = useState('');

  const filteredRemarks = useMemo(() => {
    const q = remarkQuery.trim().toLowerCase();
    if (!q) return remarksExplorer.entries;
    return remarksExplorer.entries.filter(
      (e) => e.remarks.toLowerCase().includes(q) || e.dateLabel.toLowerCase().includes(q)
    );
  }, [remarksExplorer.entries, remarkQuery]);

  const intensity = analytics.signals?.testIntensity;
  const intensityText =
    intensity?.label === 'disease'
      ? `ผู้ป่วยเฉลี่ยเพิ่มขึ้น ${intensity.patientChangePct}% ขณะที่สัดส่วนการส่งตรวจแทบไม่เปลี่ยน — เข้าได้กับโรคที่เพิ่มจริง ไม่ใช่เพราะตรวจมากขึ้น`
      : intensity?.label === 'testing'
      ? `สัดส่วนการส่งตรวจเปลี่ยนไป ${intensity.swabShareDelta} จุดจากค่าปกติ ${intensity.baseSwabShare}% — ตัวเลขที่สูงขึ้นอาจมาจากการตรวจที่มากขึ้น`
      : 'ยังไม่เห็นสัญญาณชัดใน 7 วันล่าสุด (ต้องมีข้อมูลอย่างน้อยสองสัปดาห์จึงเทียบได้)';

  if (summary.operatingDays === 0) {
    return (
      <div className="pastel-card p-4 text-center text-muted-theme">
        {totalDays === 0
          ? 'ยังไม่มีข้อมูลในระบบ — กด "ดึงข้อมูลล่าสุด" เพื่อโหลดจากชีตคลินิก ARI'
          : 'ไม่มีข้อมูลในช่วงเวลาที่เลือก — ลองขยายช่วงวันที่หรือล้างตัวกรอง'}
      </div>
    );
  }

  const maxHeatmapAvg = Math.max(
    1,
    ...workloadPatterns.monthlyHeatmap.flatMap((m) => m.cells.map((c) => c.avgPatients))
  );

  return (
    <div className="d-flex flex-column gap-3 gap-lg-4">
      {/* 0. More disease or more testing — the question the patient count cannot answer */}
      <div className="pastel-card p-3 p-md-4">
        <h2 className="h6 fw-bold font-display mb-2">
          <i className="bi bi-activity me-2 text-accent" />
          คนไข้เพิ่มขึ้น เพราะโรคระบาด หรือเพราะตรวจมากขึ้น
        </h2>
        <p className="small mb-1">{intensityText}</p>
        <p className="small text-muted-theme mb-0">
          เทียบผู้ป่วยเฉลี่ย 7 วันล่าสุดกับ 7 วันก่อนหน้า · สัดส่วนส่งตรวจปกติ{' '}
          {formatRatePct(intensity?.baseSwabShare)} · ผลบวกล่าสุด{' '}
          {formatRatePct(intensity?.recentPositivity)}
        </p>
      </div>

      {/* 0b. Yield by month — the rates already exist per group, they just had no screen */}
      <div className="pastel-card p-3 p-md-4">
        <h2 className="h6 fw-bold font-display mb-3">
          <i className="bi bi-funnel me-2 text-accent" />
          ผลผลิตของเครื่องมือวินิจฉัยรายเดือน
        </h2>
        <div className="table-responsive">
          <table className="table table-sm table-pastel align-middle mb-0">
            <thead>
              <tr>
                <th>เดือน</th>
                <th className="text-end">ผู้ป่วย</th>
                <th className="text-end">ส่งตรวจ</th>
                <th className="text-end">Swab+</th>
                <th className="text-end">CXR</th>
                <th className="text-end">คัดกรอง TB</th>
                <th className="text-end">TB Yield</th>
              </tr>
            </thead>
            <tbody>
              {monthlySeries.map((m) => (
                <tr key={m.monthKey}>
                  <td className="fw-semibold">{m.monthLabel}</td>
                  <td className="text-end tabular-nums">{m.patients.toLocaleString()}</td>
                  <td className="text-end tabular-nums">{formatRatePct(m.swabRate)}</td>
                  <td className="text-end tabular-nums">{formatRatePct(m.swabPositivityRate)}</td>
                  <td className="text-end tabular-nums">{formatRatePct(m.cxrRate)}</td>
                  <td className="text-end tabular-nums">{formatRatePct(m.tbScreenRate)}</td>
                  <td className="text-end tabular-nums">{formatRatePct(m.tbYieldRate)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="small text-muted-theme mt-2 mb-0">
          ทุกช่องเป็นอัตราต่อผู้ป่วยของเดือนนั้น ยกเว้น Swab+ (ต่อจำนวนที่ส่งตรวจ) และ TB Yield (ต่อจำนวนที่คัดกรอง)
        </p>
      </div>
      {/* 1. MoM & QoQ Growth */}
      <div className="row g-3">
        <div className="col-lg-6">
          <div className="pastel-card p-3 p-md-4 h-100">
            <h2 className="h6 fw-bold font-display mb-3">
              <i className="bi bi-graph-up me-2 text-accent" />
              อัตราเปลี่ยนแปลงรายเดือน (MoM Growth)
            </h2>
            <div className="table-responsive">
              <table className="table table-sm table-pastel align-middle mb-0">
                <thead>
                  <tr>
                    <th>เดือน</th>
                    <th className="text-end">ผู้ป่วย</th>
                    <th className="text-end">Swab+ (%)</th>
                    <th className="text-end">ส่ง ER (%)</th>
                    <th className="text-end">MoM</th>
                  </tr>
                </thead>
                <tbody>
                  {monthlySeries.map((m) => (
                    <tr key={m.monthKey}>
                      <td className="fw-semibold">{m.monthLabel}</td>
                      <td className="text-end tabular-nums">{m.patients.toLocaleString()}</td>
                      <td className="text-end tabular-nums">
                        {m.swabPositivityRate === null ? '—' : `${m.swabPositivityRate}%`}
                      </td>
                      <td className="text-end tabular-nums">
                        {m.erEscalationRate === null ? '—' : `${m.erEscalationRate}%`}
                      </td>
                      <td className="text-end tabular-nums">
                        {m.growthPct === null ? (
                          <span className="text-muted-theme">-</span>
                        ) : (
                          <span
                            className={`badge rounded-pill ${
                              m.growthPct >= 0 ? 'text-bg-warning' : 'text-bg-success'
                            }`}
                          >
                            {m.growthPct > 0 ? `+${m.growthPct}%` : `${m.growthPct}%`}
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div className="col-lg-6">
          <div className="pastel-card p-3 p-md-4 h-100">
            <h2 className="h6 fw-bold font-display mb-3">
              <i className="bi bi-calendar-range-fill me-2 text-accent" />
              อัตราเปลี่ยนแปลงรายไตรมาส (QoQ Growth)
            </h2>
            <div className="table-responsive">
              <table className="table table-sm table-pastel align-middle mb-0">
                <thead>
                  <tr>
                    <th>ไตรมาส</th>
                    <th className="text-end">วันทำการ</th>
                    <th className="text-end">ผู้ป่วย</th>
                    <th className="text-end">เฉลี่ย/วัน</th>
                    <th className="text-end">QoQ</th>
                  </tr>
                </thead>
                <tbody>
                  {quarterlySeries.map((q) => (
                    <tr key={q.quarterKey}>
                      <td className="fw-semibold">{q.quarterLabel}</td>
                      <td className="text-end tabular-nums">{q.operatingDays}</td>
                      <td className="text-end tabular-nums">{q.patients.toLocaleString()}</td>
                      <td className="text-end tabular-nums">{q.avgPatientsPerDay}</td>
                      <td className="text-end tabular-nums">
                        {q.growthPct === null ? (
                          <span className="text-muted-theme">-</span>
                        ) : (
                          <span
                            className={`badge rounded-pill ${
                              q.growthPct >= 0 ? 'text-bg-warning' : 'text-bg-success'
                            }`}
                          >
                            {q.growthPct > 0 ? `+${q.growthPct}%` : `${q.growthPct}%`}
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      {/* 2. Epidemic Spike Detection & TB / Mpox Surveillance */}
      <div className="row g-3">
        <div className="col-lg-6">
          <div className="pastel-card p-3 p-md-4 h-100">
            <h2 className="h6 fw-bold font-display mb-1">
              <i className="bi bi-activity me-2 text-accent" />
              ตรวจจับวันที่ผู้ป่วยพุ่งสูงผิดปกติ (Epidemic Spike)
            </h2>
            <p className="small text-muted-theme mb-3">
              คัดกรองวันที่มีผู้ป่วยสูงกว่าค่าเฉลี่ยอย่างมีนัยสำคัญ (Z-Score &ge; 2.0)
            </p>
            {surveillance.spikeDays.length === 0 ? (
              <div className="small text-success fw-semibold">
                <i className="bi bi-check-circle-fill me-1" />
                ไม่พบวันที่มีผู้ป่วยพุ่งผิดปกติในช่วงเวลานี้
              </div>
            ) : (
              <div className="table-responsive">
                <table className="table table-sm table-pastel align-middle mb-0">
                  <thead>
                    <tr>
                      <th>วันที่</th>
                      <th className="text-end">ผู้ป่วย</th>
                      <th className="text-end">Swab+</th>
                      <th className="text-end">Z-Score</th>
                    </tr>
                  </thead>
                  <tbody>
                    {surveillance.spikeDays.map((d) => (
                      <tr
                        key={d.dateKey}
                        style={{ cursor: 'pointer' }}
                        onClick={() => onSelectDay(d)}
                      >
                        <td className="fw-semibold">{d.dateLabel}</td>
                        <td className="text-end tabular-nums text-danger fw-bold">
                          {d.patients.toLocaleString()}
                        </td>
                        <td className="text-end tabular-nums">{d.swabPositive}</td>
                        <td className="text-end tabular-nums">
                          <span className="badge text-bg-danger rounded-pill">+{d.zScorePatients}</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        <div className="col-lg-6">
          <div className="pastel-card p-3 p-md-4 h-100">
            <h2 className="h6 fw-bold font-display mb-1">
              <i className="bi bi-shield-exclamation me-2 text-danger" />
              บันทึกเหตุการณ์เฝ้าระวัง TB และ Mpox / โรคระบาด
            </h2>
            <p className="small text-muted-theme mb-3">
              วันที่ตรวจพบผู้ป่วย TB ({surveillance.tbDetectedDays.length} วัน) หรือมีรายงาน Mpox / โรคระบาด ({surveillance.mpoxDays.length} วัน)
            </p>
            {surveillance.tbDetectedDays.length === 0 && surveillance.mpoxDays.length === 0 ? (
              <div className="small text-success fw-semibold">
                <i className="bi bi-check-circle-fill me-1" />
                ยังไม่พบผู้ป่วย TB รายใหม่หรือ Mpox / โรคระบาดในช่วงที่เลือก
              </div>
            ) : (
              <div className="d-flex flex-column gap-2" style={{ maxHeight: 240, overflowY: 'auto' }}>
                {Array.from(
                  new Map(
                    [...surveillance.mpoxDays, ...surveillance.tbDetectedDays].map((d) => [
                      d.dateKey,
                      d,
                    ])
                  ).values()
                )
                  .sort((a, b) => b.dateKey.localeCompare(a.dateKey))
                  .map((d) => (
                    <button
                      key={d.dateKey}
                      type="button"
                      className="btn btn-sm text-start p-2 px-3 rounded-4 border d-flex justify-content-between align-items-center"
                      style={{
                        backgroundColor: 'var(--bg-surface-soft)',
                        borderColor: 'var(--border-soft)',
                      }}
                      onClick={() => onSelectDay(d)}
                    >
                      <div>
                        <div className="fw-semibold small">{d.dateLabel}</div>
                        <div className="small text-muted-theme">
                          ผู้ป่วยรวม {d.patients} ราย • {d.remarks || 'ไม่มีหมายเหตุเพิ่มเติม'}
                        </div>
                      </div>
                      <div className="d-flex gap-1 flex-shrink-0 tabular-nums">
                        {d.tbDetected > 0 && (
                          <span className="badge text-bg-warning rounded-pill">
                            TB +{d.tbDetected}
                          </span>
                        )}
                        {d.mpoxEpidemic > 0 && (
                          <span className="badge text-bg-danger rounded-pill">
                            Mpox +{d.mpoxEpidemic}
                          </span>
                        )}
                      </div>
                    </button>
                  ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 3. Monthly x Day-of-Week Heatmap */}
      <div className="pastel-card p-3 p-md-4">
        <h2 className="h6 fw-bold font-display mb-1">
          <i className="bi bi-grid-3x3-gap-fill me-2 text-accent" />
          ตารางความหนาแน่นภาระงาน (Workload Heatmap: เดือน &times; วันในสัปดาห์)
        </h2>
        <p className="small text-muted-theme mb-3">
          แสดงค่าเฉลี่ยผู้ป่วยต่อวันในแต่ละวันของสัปดาห์ (สีฟ้าน้ำทะเลเข้มขึ้นตามความหนาแน่น)
        </p>
        <div className="table-responsive">
          <table className="table table-sm table-bordered align-middle text-center mb-0">
            <thead>
              <tr>
                <th className="text-start">เดือน</th>
                {THAI_DAYS_SHORT.map((d) => (
                  <th key={d}>{d}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {workloadPatterns.monthlyHeatmap.map((row) => (
                <tr key={row.monthKey}>
                  <td className="text-start fw-semibold small">{row.monthLabel}</td>
                  {row.cells.map((cell) => {
                    const intensity = cell.avgPatients / maxHeatmapAvg;
                    const bgAlpha = cell.count === 0 ? 0.03 : 0.12 + intensity * 0.68;
                    return (
                      <td
                        key={cell.dayIndex}
                        className="heatmap-cell tabular-nums small"
                        style={{
                          backgroundColor: `rgba(8, 145, 178, ${bgAlpha.toFixed(2)})`,
                          color: intensity > 0.55 ? '#ffffff' : 'var(--text-main)',
                          fontWeight: cell.count > 0 ? 600 : 400,
                        }}
                        title={`เฉลี่ย ${cell.avgPatients} ราย/วัน (${cell.count} วัน)`}
                      >
                        {cell.count > 0 ? cell.avgPatients : '-'}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* 4. Data Quality Audit & Duplicate Dates + Logical Anomalies */}
      <div className="row g-3">
        <div className="col-lg-6">
          <div className="pastel-card p-3 p-md-4 h-100">
            <h2 className="h6 fw-bold font-display mb-2">
              <i className="bi bi-clipboard2-check-fill me-2 text-accent" />
              คุณภาพการบันทึกข้อมูลและรายการวันซ้ำ
            </h2>
            <div className="row g-2 mb-3 small tabular-nums">
              <div className="col-4">
                <div className="p-2 rounded-4 text-center" style={{ backgroundColor: 'var(--bg-surface-soft)' }}>
                  <div className="text-muted-theme">ทันเวลา (&le; 1 วัน)</div>
                  <div className="fs-5 fw-bold text-success">
                    {formatRatePct(dataQuality.timelinessRatePct)}
                  </div>
                </div>
              </div>
              <div className="col-4">
                <div className="p-2 rounded-4 text-center" style={{ backgroundColor: 'var(--bg-surface-soft)' }}>
                  <div className="text-muted-theme">วันบันทึกหลายรอบ</div>
                  <div className="fs-5 fw-bold text-warning">{dataQuality.duplicateDays.length} วัน</div>
                </div>
              </div>
              <div className="col-4">
                <div className="p-2 rounded-4 text-center" style={{ backgroundColor: 'var(--bg-surface-soft)' }}>
                  <div className="text-muted-theme">จุดตรวจตรรกะ</div>
                  <div className="fs-5 fw-bold text-danger">{dataQuality.anomalyDays.length} วัน</div>
                </div>
              </div>
            </div>

            {dataQuality.duplicateDays.length > 0 && (
              <div className="mb-3">
                <div className="small fw-semibold mb-1">
                  วันที่ส่งฟอร์มมากกว่า 1 ครั้ง (ใช้ยอดจากรอบล่าสุดของวันนั้น — กดดูประวัติทุกรอบได้):
                </div>
                <div className="d-flex flex-wrap gap-1">
                  {dataQuality.duplicateDays.map((dup) => (
                    <button
                      key={dup.dateKey}
                      type="button"
                      className="btn btn-sm btn-pastel-soft py-1 px-2 tabular-nums"
                      onClick={() => {
                        const rec = analytics.dailySeries.find((r) => r.dateKey === dup.dateKey);
                        if (rec) onSelectDay(rec);
                      }}
                    >
                      {dup.dateLabel} ({dup.submissionCount} รอบ)
                    </button>
                  ))}
                </div>
              </div>
            )}

            {dataQuality.anomalyDays.length > 0 ? (
              <div>
                <div className="small fw-semibold text-danger mb-1">
                  พบค่าที่ควรตรวจทานความถูกต้องทางตรรกะ:
                </div>
                <div className="d-flex flex-column gap-1">
                  {dataQuality.anomalyDays.map((item) => (
                    <button
                      key={item.dateKey}
                      type="button"
                      className="btn btn-sm btn-outline-danger text-start rounded-3"
                      onClick={() => onSelectDay(item.record)}
                    >
                      <strong>{item.dateLabel}:</strong>{' '}
                      {item.anomalies.map((a) => a.label).join(', ')}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="small text-success">
                <i className="bi bi-check-circle-fill me-1" />
                ไม่พบความขัดแย้งทางตรรกะในตัวเลขข้อมูลที่กรอง
              </div>
            )}
          </div>
        </div>

        {/* 5. Remarks Explorer */}
        <div className="col-lg-6">
          <div className="pastel-card p-3 p-md-4 h-100">
            <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-2">
              <h2 className="h6 fw-bold font-display mb-0">
                <i className="bi bi-chat-square-text-fill me-2 text-accent" />
                คลังหมายเหตุจากช่อง "อื่นๆ" ({remarksExplorer.entries.length} วัน)
              </h2>
              <input
                type="search"
                className="form-control form-control-sm rounded-pill"
                style={{ maxWidth: 200 }}
                placeholder="ค้นหาคำสำคัญ..."
                value={remarkQuery}
                onChange={(e) => setRemarkQuery(e.target.value)}
              />
            </div>

            {remarksExplorer.topKeywords.length > 0 && (
              <div className="d-flex flex-wrap gap-1 mb-2">
                {remarksExplorer.topKeywords.map((kw) => (
                  <button
                    key={kw.keyword}
                    type="button"
                    className="badge badge-pastel border-0 py-1 px-2"
                    style={{ cursor: 'pointer' }}
                    onClick={() => setRemarkQuery(kw.keyword)}
                  >
                    {kw.keyword} ({kw.count})
                  </button>
                ))}
              </div>
            )}

            <div className="d-flex flex-column gap-2" style={{ maxHeight: 230, overflowY: 'auto' }}>
              {filteredRemarks.length === 0 ? (
                <div className="small text-muted-theme">ไม่พบหมายเหตุที่ตรงกับคำค้นหา</div>
              ) : (
                filteredRemarks.map((entry) => (
                  <div
                    key={entry.dateKey}
                    className="p-2 px-3 rounded-4 border small"
                    style={{
                      backgroundColor: 'var(--bg-surface-soft)',
                      borderColor: 'var(--border-soft)',
                    }}
                  >
                    <div className="d-flex justify-content-between fw-semibold">
                      <span>{entry.dateLabel}</span>
                      <span className="text-muted-theme tabular-nums">
                        ผู้ป่วย {entry.patients} ราย
                      </span>
                    </div>
                    <div className="mt-1">{entry.remarks}</div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
