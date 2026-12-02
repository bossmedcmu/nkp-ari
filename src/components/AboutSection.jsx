import React from 'react';
import {
  ARI_FORM_URL,
  SECURITY_HIGHLIGHTS,
  SYSTEM_FEATURES,
  SYSTEM_UPDATED_ISO,
  SYSTEM_VERSION,
  USER_CHANGELOG,
} from '../data/systemMeta.js';
import { formatThaiDateTime } from '../utils/thaiTime.js';

export default function AboutSection() {
  const updatedLabel = SYSTEM_UPDATED_ISO ? formatThaiDateTime(SYSTEM_UPDATED_ISO) : '-';

  return (
    <div className="d-flex flex-column gap-3 gap-lg-4">
      <div className="pastel-card p-4">
        <div className="d-flex flex-wrap justify-content-between align-items-start gap-3">
          <div>
            <span className="badge badge-pastel px-3 py-2 mb-2">
              <i className="bi bi-lungs-fill me-1" />
              รุ่นระบบ v{SYSTEM_VERSION}
            </span>
            <h2 className="h5 fw-bold font-display mb-1">
              ระบบติดตามและวิเคราะห์ผลการดำเนินงานคลินิก ARI โรงพยาบาลนครพิงค์
            </h2>
            <p className="small text-muted-theme mb-0">
              ปรับปรุงล่าสุด: <strong>{updatedLabel}</strong>
            </p>
          </div>
          <a
            href={ARI_FORM_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-sm btn-emerald-form px-3 py-2"
          >
            <i className="bi bi-journal-plus me-1" />
            เปิดแบบฟอร์มบันทึกข้อมูล ARI
          </a>
        </div>
      </div>

      <div className="pastel-card p-4">
        <h3 className="h6 fw-bold font-display mb-3">
          <i className="bi bi-stars me-2 text-accent" />
          ความสามารถหลักของระบบ
        </h3>
        <div className="row g-3">
          {SYSTEM_FEATURES.map((feat) => (
            <div className="col-md-6" key={feat.title}>
              <div
                className="p-3 rounded-4 border h-100"
                style={{
                  backgroundColor: 'var(--bg-surface-soft)',
                  borderColor: 'var(--border-soft)',
                }}
              >
                <div className="fw-semibold mb-1">
                  <i className={`bi ${feat.icon} me-2 text-accent`} />
                  {feat.title}
                </div>
                <p className="small text-muted-theme mb-0">{feat.description}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="pastel-card p-4">
        <h3 className="h6 fw-bold font-display mb-3">
          <i className="bi bi-shield-lock-fill me-2 text-accent" />
          มาตรฐานความปลอดภัยและการดูแลข้อมูล
        </h3>
        <ul className="small text-muted-theme mb-0 ps-3 d-flex flex-column gap-2">
          {SECURITY_HIGHLIGHTS.map((item, idx) => (
            <li key={idx}>{item}</li>
          ))}
        </ul>
      </div>

      <div className="pastel-card p-4">
        <h3 className="h6 fw-bold font-display mb-3">
          <i className="bi bi-clock-history me-2 text-accent" />
          ประวัติการพัฒนาและปรับปรุงระบบ
        </h3>
        <div className="d-flex flex-column gap-3">
          {USER_CHANGELOG.map((log) => (
            <div key={log.version}>
              <div className="d-flex align-items-center gap-2 mb-2">
                <span className="badge badge-pastel px-3 py-1">v{log.version}</span>
                <span className="small text-muted-theme">{log.dateLabel}</span>
              </div>
              <ul className="small text-muted-theme mb-0 ps-3 d-flex flex-column gap-1">
                {log.items.map((it, i) => (
                  <li key={i}>{it}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
