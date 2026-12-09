import React from 'react';

export default function InsightsSection({ analytics, totalDays = 0 }) {
  const { smartInsights, summary } = analytics;

  if (summary.operatingDays === 0) {
    return (
      <div className="pastel-card p-4 text-center text-muted-theme">
        {totalDays === 0
          ? 'ยังไม่มีข้อมูลในระบบ — กด "ดึงข้อมูลล่าสุด" เพื่อโหลดจากชีตคลินิก ARI'
          : 'ไม่มีข้อมูลในช่วงเวลาที่เลือก — ลองขยายช่วงวันที่หรือล้างตัวกรอง'}
      </div>
    );
  }

  const toneMap = {
    danger: { icon: 'bi-exclamation-octagon-fill', badge: 'text-bg-danger', label: 'เฝ้าระวังสำคัญ' },
    warning: { icon: 'bi-exclamation-triangle-fill', badge: 'text-bg-warning', label: 'ข้อสังเกต' },
    success: { icon: 'bi-check-circle-fill', badge: 'text-bg-success', label: 'เกณฑ์ดี' },
    info: { icon: 'bi-lightbulb-fill', badge: 'badge-pastel', label: 'ข้อมูลเชิงลึก' },
  };

  return (
    <div className="d-flex flex-column gap-3">
      <div className="pastel-card p-3 p-md-4">
        <h2 className="h6 fw-bold font-display mb-1">
          <i className="bi bi-stars me-2 text-accent" />
          บทวิเคราะห์สถานการณ์คลินิก ARI อัตโนมัติ (Smart Insights)
        </h2>
        <p className="small text-muted-theme mb-0">
          สรุปประเด็นสำคัญด้านปริมาณผู้รับบริการ การเฝ้าระวังโรคติดต่อ ความรุนแรง และคุณภาพการบันทึกข้อมูลจากตัวกรองปัจจุบัน
        </p>
      </div>

      <div className="row g-3">
        {smartInsights.map((ins, idx) => {
          const meta = toneMap[ins.tone] || toneMap.info;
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
    </div>
  );
}
