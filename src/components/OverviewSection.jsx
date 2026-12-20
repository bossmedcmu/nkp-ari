import React from 'react';
import { formatRatePct } from '../utils/analyticsEngine.js';

export default function OverviewSection({
  analytics,
  sourceType,
  isSyncing,
  onSyncNow,
  onNavigateTab,
}) {
  const { summary, surveillance, diagnosticCascade, referralBreakdown, smartInsights = [] } =
    analytics;

  if (summary.operatingDays === 0) {
    return (
      <div className="pastel-card p-4 p-md-5 text-center my-3">
        <div
          className="d-inline-flex align-items-center justify-content-center rounded-circle text-white mb-3"
          style={{ width: 64, height: 64, background: 'var(--accent-gradient)' }}
        >
          <i className={`bi ${isSyncing ? 'bi-arrow-repeat' : 'bi-cloud-arrow-down-fill'} fs-2`} />
        </div>
        <h2 className="h5 fw-bold font-display mb-2">
          {sourceType === 'live'
            ? 'ไม่พบข้อมูลที่ตรงกับเงื่อนไขตัวกรองปัจจุบัน'
            : 'กำลังรอข้อมูลล่าสุดจากคลินิก ARI'}
        </h2>
        <p className="text-muted-theme small mx-auto mb-3" style={{ maxWidth: 520 }}>
          {sourceType === 'live'
            ? 'ลองปรับตัวกรองช่วงเวลา ปีงบประมาณ หรือเหตุการณ์สำคัญ เพื่อดูสถิติการให้บริการคลินิก ARI'
            : 'กดปุ่ม "ดึงข้อมูลล่าสุด" เพื่อโหลดข้อมูลจริงจากชีทบันทึกข้อมูลคลินิก ARI โรงพยาบาลนครพิงค์'}
        </p>
        <button
          type="button"
          className="btn btn-pastel-primary px-4"
          onClick={onSyncNow}
          disabled={isSyncing}
        >
          {isSyncing ? 'กำลังดึงข้อมูล...' : 'ดึงข้อมูลล่าสุด'}
        </button>
      </div>
    );
  }

  const hasOutbreakAlert =
    surveillance.totalMpox > 0 ||
    surveillance.totalTbDetected > 0 ||
    surveillance.positivityAlertLevel === 'high';

  const positivityBadgeClass =
    surveillance.positivityAlertLevel === 'high'
      ? 'text-bg-danger'
      : surveillance.positivityAlertLevel === 'watch'
      ? 'text-bg-warning'
      : surveillance.positivityAlertLevel === 'unknown'
      ? 'badge-pastel'
      : 'text-bg-success';

  const positivityLabel =
    surveillance.positivityAlertLevel === 'high'
      ? 'เฝ้าระวังสูง (>= 30%)'
      : surveillance.positivityAlertLevel === 'watch'
      ? 'จับตาเฝ้าระวัง (15-29%)'
      : surveillance.positivityAlertLevel === 'unknown'
      ? 'ไม่มีการตรวจ'
      : 'ระดับปกติ (< 15%)';

  const insightToneMap = {
    danger: { icon: 'bi-exclamation-octagon-fill', badge: 'text-bg-danger', label: 'เฝ้าระวังสำคัญ' },
    warning: { icon: 'bi-exclamation-triangle-fill', badge: 'text-bg-warning', label: 'ข้อสังเกต' },
    success: { icon: 'bi-check-circle-fill', badge: 'text-bg-success', label: 'เกณฑ์ดี' },
    info: { icon: 'bi-lightbulb-fill', badge: 'badge-pastel', label: 'ข้อมูลเชิงลึก' },
  };

  return (
    <div className="d-flex flex-column gap-3 gap-lg-4">
      {/* Outbreak & Epidemic Surveillance Banner */}
      {hasOutbreakAlert && (
        <div
          className="pastel-card p-3 border-danger border-opacity-50"
          style={{ background: 'rgba(220, 38, 38, 0.08)' }}
          role="status"
        >
          <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
            <div className="d-flex align-items-center gap-2">
              <span className="badge text-bg-danger rounded-pill px-3 py-2">
                <i className="bi bi-exclamation-octagon-fill me-1" />
                แจ้งเตือนเฝ้าระวังโรคติดต่อ
              </span>
              <div className="small fw-semibold">
                {surveillance.totalMpox > 0 && (
                  <span className="me-3">
                    พบ Mpox / โรคระบาด <strong className="text-danger tabular-nums">{surveillance.totalMpox}</strong> ราย
                  </span>
                )}
                {surveillance.totalTbDetected > 0 && (
                  <span className="me-3">
                    ตรวจพบผู้ป่วย TB <strong className="text-danger tabular-nums">{surveillance.totalTbDetected}</strong> ราย
                  </span>
                )}
                {surveillance.positivityAlertLevel === 'high' && (
                  <span>
                    อัตรา Swab Positive สูงถึง{' '}
                    <strong className="text-danger tabular-nums">
                      {summary.swabPositivityRate === null ? '—' : `${summary.swabPositivityRate}%`}
                    </strong>
                  </span>
                )}
              </div>
            </div>
            <button
              type="button"
              className="btn btn-sm btn-outline-danger rounded-pill px-3"
              onClick={() => onNavigateTab('deep')}
            >
              ดูรายละเอียดเฝ้าระวัง <i className="bi bi-arrow-right ms-1" />
            </button>
          </div>
        </div>
      )}

      {/* 8 Clinical KPI Cards */}
      <div className="row g-3">
        <div className="col-6 col-md-4 col-xl-3">
          <div className="pastel-card pastel-card-hover p-3 h-100">
            <div className="d-flex justify-content-between align-items-start mb-2">
              <span className="small text-muted-theme fw-semibold">ยอดผู้ป่วย ARI รวม</span>
              <span className="badge badge-pastel">
                <i className="bi bi-people-fill" />
              </span>
            </div>
            <div className="fs-3 fw-bold font-display text-accent tabular-nums">
              {summary.patients.toLocaleString()} <span className="fs-6 fw-normal">ราย</span>
            </div>
            <div className="small text-muted-theme mt-1 tabular-nums">
              เฉลี่ย <strong>{summary.avgPatientsPerDay}</strong> ราย/วัน ({summary.operatingDays} วันทำการ)
            </div>
          </div>
        </div>

        <div className="col-6 col-md-4 col-xl-3">
          <div className="pastel-card pastel-card-hover p-3 h-100">
            <div className="d-flex justify-content-between align-items-start mb-2">
              <span className="small text-muted-theme fw-semibold">ตรวจ Swab & ผลบวก</span>
              <span className={`badge rounded-pill ${positivityBadgeClass}`}>
                {positivityLabel}
              </span>
            </div>
            <div className="fs-3 fw-bold font-display tabular-nums" style={{ color: 'var(--accent-primary)' }}>
              {summary.swabPositive.toLocaleString()}{' '}
              <span className="fs-6 fw-normal text-muted-theme">/ {summary.swab.toLocaleString()}</span>
            </div>
            <div className="small text-muted-theme mt-1 tabular-nums">
              Positivity{' '}
              <strong>
                {summary.swabPositivityRate === null ? 'ไม่มีการตรวจ' : `${summary.swabPositivityRate}%`}
              </strong>{' '}
              • ส่งตรวจ{' '}
              <strong>{summary.swabRate === null ? '—' : `${summary.swabRate}%`}</strong> ของผู้ป่วย
            </div>
          </div>
        </div>

        <div className="col-6 col-md-4 col-xl-3">
          <div className="pastel-card pastel-card-hover p-3 h-100">
            <div className="d-flex justify-content-between align-items-start mb-2">
              <span className="small text-muted-theme fw-semibold">เอกซเรย์ปอด (CXR)</span>
              <span className="badge badge-pastel">
                <i className="bi bi-lungs-fill" />
              </span>
            </div>
            <div className="fs-3 fw-bold font-display text-accent tabular-nums">
              {summary.cxr.toLocaleString()} <span className="fs-6 fw-normal">ราย</span>
            </div>
            <div className="small text-muted-theme mt-1 tabular-nums">
              คิดเป็น <strong>{summary.cxrRate === null ? '—' : `${summary.cxrRate}%`}</strong> ของผู้ป่วย ARI ทั้งหมด
            </div>
          </div>
        </div>

        <div className="col-6 col-md-4 col-xl-3">
          <div className="pastel-card pastel-card-hover p-3 h-100">
            <div className="d-flex justify-content-between align-items-start mb-2">
              <span className="small text-muted-theme fw-semibold">ส่งตรวจ Lab</span>
              <span className="badge badge-pastel">
                <i className="bi bi-eyedropper" />
              </span>
            </div>
            <div className="fs-3 fw-bold font-display text-accent tabular-nums">
              {summary.lab.toLocaleString()} <span className="fs-6 fw-normal">ราย</span>
            </div>
            <div className="small text-muted-theme mt-1 tabular-nums">
              คิดเป็น <strong>{summary.labRate === null ? '—' : `${summary.labRate}%`}</strong> ของผู้ป่วย ARI ทั้งหมด
            </div>
          </div>
        </div>

        <div className="col-6 col-md-4 col-xl-3">
          <div className="pastel-card pastel-card-hover p-3 h-100">
            <div className="d-flex justify-content-between align-items-start mb-2">
              <span className="small text-muted-theme fw-semibold">คัดกรอง & พบ TB</span>
              <span className={`badge rounded-pill ${summary.tbDetected > 0 ? 'text-bg-danger' : 'badge-pastel'}`}>
                <i className="bi bi-shield-plus me-1" />
                TB
              </span>
            </div>
            <div className="fs-3 fw-bold font-display tabular-nums">
              <span className={summary.tbDetected > 0 ? 'text-danger' : 'text-accent'}>
                {summary.tbDetected.toLocaleString()}
              </span>{' '}
              <span className="fs-6 fw-normal text-muted-theme">
                / {summary.tbScreened.toLocaleString()} ราย
              </span>
            </div>
            <div className="small text-muted-theme mt-1 tabular-nums">
              คัดกรอง {summary.tbScreenRate === null ? '—' : `${summary.tbScreenRate}%`} • TB Yield{' '}
              <strong>{summary.tbYieldRate === null ? '—' : `${summary.tbYieldRate}%`}</strong>
            </div>
          </div>
        </div>

        <div className="col-6 col-md-4 col-xl-3">
          <div className="pastel-card pastel-card-hover p-3 h-100">
            <div className="d-flex justify-content-between align-items-start mb-2">
              <span className="small text-muted-theme fw-semibold">Mpox / โรคระบาด</span>
              <span className={`badge rounded-pill ${summary.mpoxEpidemic > 0 ? 'text-bg-danger' : 'text-bg-success'}`}>
                {summary.mpoxEpidemic > 0 ? 'พบรายงาน' : 'ปกติ'}
              </span>
            </div>
            <div className={`fs-3 fw-bold font-display tabular-nums ${summary.mpoxEpidemic > 0 ? 'text-danger' : 'text-success'}`}>
              {summary.mpoxEpidemic.toLocaleString()} <span className="fs-6 fw-normal">ราย</span>
            </div>
            <div className="small text-muted-theme mt-1 tabular-nums">
              พบเหตุการณ์ใน {surveillance.mpoxDays.length} วันทำการ
            </div>
          </div>
        </div>

        <div className="col-6 col-md-4 col-xl-3">
          <div className="pastel-card pastel-card-hover p-3 h-100">
            <div className="d-flex justify-content-between align-items-start mb-2">
              <span className="small text-muted-theme fw-semibold">ส่งต่อ & Consult รวม</span>
              <span className="badge badge-pastel">
                <i className="bi bi-hospital-fill" />
              </span>
            </div>
            <div className="fs-3 fw-bold font-display text-accent tabular-nums">
              {summary.totalReferrals.toLocaleString()} <span className="fs-6 fw-normal">ราย</span>
            </div>
            <div className="small text-muted-theme mt-1 tabular-nums">
              ส่ง ER {summary.referEr.toLocaleString()} (
              {summary.erEscalationRate === null ? '—' : `${summary.erEscalationRate}%`}) • Med {summary.consultMed.toLocaleString()} • ENT {summary.consultEnt.toLocaleString()}
            </div>
          </div>
        </div>

        <div className="col-6 col-md-4 col-xl-3">
          <div className="pastel-card pastel-card-hover p-3 h-100">
            <div className="d-flex justify-content-between align-items-start mb-2">
              <span className="small text-muted-theme fw-semibold">วันที่ผู้ป่วยสูงสุด</span>
              <span className="badge badge-pastel">
                <i className="bi bi-graph-up-arrow" />
              </span>
            </div>
            <div className="fs-3 fw-bold font-display text-accent tabular-nums">
              {summary.peakDay ? summary.peakDay.patients.toLocaleString() : 0}{' '}
              <span className="fs-6 fw-normal">ราย</span>
            </div>
            <div className="small text-muted-theme mt-1 text-truncate">
              {summary.peakDay ? `${summary.peakDay.dateLabel} (${summary.peakDay.weekdayLabel})` : '-'}
            </div>
          </div>
        </div>
      </div>

      {/* Diagnostic Cascade & Referral Flow */}
      <div className="row g-3 g-lg-4">
        <div className="col-lg-7">
          <div className="pastel-card p-3 p-md-4 h-100">
            <div className="d-flex justify-content-between align-items-center mb-3">
              <div>
                <h2 className="h6 fw-bold font-display mb-0">
                  <i className="bi bi-filter-circle-fill me-2 text-accent" />
                  กรวยการตรวจวินิจฉัยและคัดกรอง (Diagnostic Cascade)
                </h2>
                <small className="text-muted-theme">
                  สัดส่วนการเข้าถึงหัตถการตรวจวินิจฉัยและการคัดกรองเทียบกับยอดผู้ป่วยคลินิก ARI
                </small>
              </div>
            </div>

            <div className="d-flex flex-column gap-3">
              {diagnosticCascade.map((stage) => {
                const widthPct =
                  stage.ratePct === null ? 0 : Math.min(100, Math.max(2, stage.ratePct));
                const isAlert =
                  (stage.key === 'swabPositive' && stage.ratePct >= 30) ||
                  (stage.key === 'tbDetected' && stage.count > 0);
                return (
                  <div key={stage.key}>
                    <div className="d-flex justify-content-between align-items-center small mb-1">
                      <span className="fw-semibold">
                        {stage.label}
                        {stage.subLabel && (
                          <span className="text-muted-theme fw-normal ms-1">({stage.subLabel})</span>
                        )}
                      </span>
                      <span className="tabular-nums">
                        <strong>{stage.count.toLocaleString()}</strong> ราย (
                        {stage.ratePct === null ? '—' : `${stage.ratePct}%`})
                      </span>
                    </div>
                    <div
                      className="progress rounded-pill"
                      style={{ height: 10, backgroundColor: 'var(--bg-surface-soft)' }}
                    >
                      <div
                        className="progress-bar rounded-pill"
                        style={{
                          width: `${widthPct}%`,
                          background: isAlert
                            ? 'linear-gradient(90deg, #ef4444, #f97316)'
                            : 'var(--accent-gradient)',
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div className="col-lg-5">
          <div className="pastel-card p-3 p-md-4 h-100">
            <div className="mb-3">
              <h2 className="h6 fw-bold font-display mb-0">
                <i className="bi bi-signpost-split-fill me-2 text-accent" />
                โครงสร้างความรุนแรงและการส่งต่อ (Referral Flow)
              </h2>
              <small className="text-muted-theme">
                จำแนกปลายทางส่งต่อทั้ง 4 ช่องทาง และอัตราการส่ง ER ต่อผู้ป่วยทั้งหมด
              </small>
            </div>

            <div className="d-flex flex-column gap-3">
              {referralBreakdown.map((item) => (
                <div
                  key={item.key}
                  className="p-2 px-3 rounded-4 border"
                  style={{
                    backgroundColor: 'var(--bg-surface-soft)',
                    borderColor: 'var(--border-soft)',
                  }}
                >
                  <div className="d-flex justify-content-between align-items-center">
                    <div className="d-flex align-items-center gap-2">
                      <span
                        className="rounded-circle d-inline-block"
                        style={{ width: 10, height: 10, backgroundColor: item.color }}
                      />
                      <span className="fw-semibold small">{item.label}</span>
                    </div>
                    <div className="tabular-nums small">
                      <strong className="fs-6">{item.count.toLocaleString()}</strong> ราย
                    </div>
                  </div>
                  <div className="d-flex justify-content-between small text-muted-theme mt-1 tabular-nums">
                    <span>สัดส่วนในกลุ่มส่งต่อ: {formatRatePct(item.pctOfReferrals)}</span>
                    <span>เทียบผู้ป่วยทั้งหมด: {formatRatePct(item.pctOfPatients)}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Smart Insights Section (merged into Overview) */}
      {smartInsights.length > 0 && (
        <section className="d-flex flex-column gap-3" aria-label="สรุปบทวิเคราะห์สถานการณ์">
          <div className="pastel-card p-3 p-md-4">
            <h2 className="h6 fw-bold font-display mb-1">
              <i className="bi bi-stars me-2 text-accent" />
              สรุปบทวิเคราะห์สถานการณ์ (Smart Insights)
            </h2>
            <p className="small text-muted-theme mb-0">
              สรุปประเด็นสำคัญด้านปริมาณผู้รับบริการ การเฝ้าระวังโรคติดต่อ ความรุนแรง และคุณภาพการบันทึกข้อมูลจากตัวกรองปัจจุบัน
            </p>
          </div>

          <div className="row g-3">
            {smartInsights.map((ins, idx) => {
              const meta = insightToneMap[ins.tone] || insightToneMap.info;
              return (
                <div className="col-md-6" key={`${ins.category}-${idx}`}>
                  <div className="pastel-card pastel-card-hover p-3 p-md-4 h-100">
                    <div className="d-flex justify-content-between align-items-center mb-2">
                      <span className={`badge rounded-pill ${meta.badge}`}>
                        <i className={`bi ${meta.icon} me-1`} />
                        {meta.label}
                      </span>
                    </div>
                    <h3 className="h6 fw-bold font-display mb-2">{ins.title}</h3>
                    <p className="small text-muted-theme mb-0 lh-base">{ins.body}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
