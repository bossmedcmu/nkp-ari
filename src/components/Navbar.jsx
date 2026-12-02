import React, { useState } from 'react';
import { ARI_FORM_URL } from '../data/systemMeta.js';

export default function Navbar({
  username,
  fiscalYears,
  selectedFiscalYear,
  onChangeFiscalYear,
  lastUpdatedLabel,
  sourceType,
  remainingMinutes,
  isSyncing,
  onSyncNow,
  onOpenPrint,
  colorMode,
  onToggleColorMode,
  themePreference,
  onToggleThemePreference,
  todayThemeInfo,
  onLogout,
}) {
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);

  const hasHeaderFilterActive = selectedFiscalYear !== 'ALL';

  return (
    <header className="pastel-navbar sticky-top py-2 px-3 px-lg-4 mb-3 mb-lg-4">
      <div className="container-fluid px-0">
        {/* Compact Mobile Header (< lg) */}
        <div className="d-flex d-lg-none align-items-center justify-content-between gap-2">
          <div className="d-flex align-items-center gap-2 min-w-0">
            <div
              className="d-flex align-items-center justify-content-center rounded-circle text-white shadow-sm"
              style={{
                width: 34,
                height: 34,
                background: 'var(--accent-gradient)',
                flexShrink: 0,
              }}
            >
              <i className="bi bi-lungs-fill" />
            </div>
            <div className="min-w-0">
              <div className="fw-bold font-display text-truncate" style={{ fontSize: '0.94rem' }}>
                NKP ARI Clinic
              </div>
              <div className="d-flex align-items-center gap-1" style={{ fontSize: '0.72rem' }}>
                {sourceType === 'live' ? (
                  <span className="text-success fw-semibold text-truncate tabular-nums">
                    ● ข้อมูลจริง {remainingMinutes > 0 ? `(ล้างใน ${remainingMinutes} น.)` : ''}
                  </span>
                ) : (
                  <span className="text-muted-theme text-truncate">รอข้อมูลล่าสุด</span>
                )}
              </div>
            </div>
          </div>

          <div className="d-flex align-items-center gap-1 flex-shrink-0">
            <a
              href={ARI_FORM_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-sm btn-emerald-form px-2 py-1"
              title="เปิดฟอร์มบันทึกข้อมูล ARI"
              aria-label="เปิดฟอร์มบันทึกข้อมูล ARI"
            >
              <i className="bi bi-plus-circle-fill" />
            </a>

            <button
              type="button"
              className="btn btn-sm btn-pastel-primary px-2 py-1"
              onClick={onSyncNow}
              disabled={isSyncing}
              title="ดึงข้อมูลล่าสุด"
              aria-label="ดึงข้อมูลล่าสุด"
            >
              {isSyncing ? (
                <span className="spinner-border spinner-border-sm" />
              ) : (
                <i className="bi bi-cloud-arrow-down-fill" />
              )}
            </button>

            <button
              type="button"
              className="btn btn-sm btn-pastel-soft px-2 py-1 position-relative"
              onClick={() => setMobileDrawerOpen((v) => !v)}
              aria-expanded={mobileDrawerOpen}
              aria-label="เปิดหรือปิดแถบเครื่องมือ"
              title="ตัวกรองและเครื่องมือ"
            >
              <i className={`bi ${mobileDrawerOpen ? 'bi-x-lg' : 'bi-sliders'}`} />
              {hasHeaderFilterActive && !mobileDrawerOpen && (
                <span
                  className="position-absolute top-0 start-100 translate-middle p-1 bg-danger border border-light rounded-circle"
                  aria-hidden="true"
                />
              )}
            </button>

            <button
              type="button"
              className="btn btn-sm btn-outline-danger rounded-pill px-2 py-1"
              onClick={onLogout}
              title={`ออกจากระบบ (${username})`}
              aria-label="ออกจากระบบ"
            >
              <i className="bi bi-box-arrow-right" />
            </button>
          </div>
        </div>

        {/* Mobile Collapsible Controls Drawer */}
        {mobileDrawerOpen && (
          <div
            className="d-lg-none mt-2 pt-2 border-top d-flex flex-column gap-2"
            style={{ borderColor: 'var(--border-soft)' }}
          >
            <div className="d-flex flex-wrap justify-content-between align-items-center gap-1 small text-muted-theme">
              <span>
                <i className="bi bi-clock-history me-1 text-accent" />
                อัปเดต: <strong>{lastUpdatedLabel}</strong>
              </span>
              {sourceType === 'live' && remainingMinutes > 0 && (
                <span className="badge badge-pastel tabular-nums">
                  ล้างข้อมูลอัตโนมัติใน {remainingMinutes} นาที
                </span>
              )}
            </div>

            <div className="d-flex flex-wrap align-items-center gap-2">
              <select
                className="form-select form-select-sm rounded-pill flex-grow-1"
                value={selectedFiscalYear}
                onChange={(e) => onChangeFiscalYear(e.target.value)}
                aria-label="เลือกปีงบประมาณ"
              >
                <option value="ALL">ทุกปีงบประมาณ</option>
                {fiscalYears.map((fy) => (
                  <option key={fy} value={String(fy)}>
                    ปีงบประมาณ {fy}
                  </option>
                ))}
              </select>

              <a
                href={ARI_FORM_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-sm btn-emerald-form px-3"
              >
                <i className="bi bi-journal-plus me-1" />
                บันทึกข้อมูล ARI
              </a>
            </div>

            <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
              <button
                type="button"
                className="btn btn-sm btn-pastel-soft px-3"
                onClick={() => {
                  setMobileDrawerOpen(false);
                  onOpenPrint();
                }}
              >
                <i className="bi bi-printer-fill me-1" />
                พิมพ์รายงาน A4
              </button>

              <div className="d-flex align-items-center gap-2">
                <button
                  type="button"
                  className="btn btn-sm btn-pastel-soft px-3"
                  onClick={onToggleThemePreference}
                >
                  <i className="bi bi-palette-fill me-1" />
                  {themePreference === 'ocean' ? 'ฟ้าน้ำทะเล' : 'สีตามวัน'}
                </button>
                <button
                  type="button"
                  className="btn btn-sm btn-pastel-soft px-3"
                  onClick={onToggleColorMode}
                >
                  <i className={`bi ${colorMode === 'dark' ? 'bi-sun-fill' : 'bi-moon-stars-fill'} me-1`} />
                  {colorMode === 'dark' ? 'สว่าง' : 'มืด'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Full Desktop Header (>= lg) */}
        <div className="d-none d-lg-flex flex-wrap align-items-center justify-content-between gap-3">
          <div className="d-flex align-items-center gap-3">
            <div
              className="d-flex align-items-center justify-content-center rounded-circle text-white shadow-sm"
              style={{
                width: 44,
                height: 44,
                background: 'var(--accent-gradient)',
                flexShrink: 0,
              }}
            >
              <i className="bi bi-lungs-fill fs-5" />
            </div>
            <div>
              <div className="fw-bold font-display fs-5 lh-sm">
                คลินิก ARI โรงพยาบาลนครพิงค์
              </div>
              <div className="small text-muted-theme d-flex flex-wrap align-items-center gap-2">
                <span>
                  <i className="bi bi-clock-history me-1 text-accent" />
                  {lastUpdatedLabel}
                </span>
                {sourceType === 'live' ? (
                  <span className="badge text-bg-success rounded-pill tabular-nums">
                    ข้อมูลล่าสุด • ล้างอัตโนมัติใน {remainingMinutes} น.
                  </span>
                ) : (
                  <span className="badge badge-pastel">รอการดึงข้อมูลล่าสุด</span>
                )}
                {themePreference === 'auto' && (
                  <span className="badge badge-pastel d-none d-xl-inline-flex align-items-center gap-1">
                    <span
                      className="rounded-circle d-inline-block"
                      style={{
                        width: 8,
                        height: 8,
                        backgroundColor: todayThemeInfo?.colorHex,
                      }}
                    />
                    {todayThemeInfo?.shortName}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="d-flex flex-wrap align-items-center gap-2">
            <select
              className="form-select form-select-sm rounded-pill"
              style={{ width: 'auto', minWidth: '170px' }}
              value={selectedFiscalYear}
              onChange={(e) => onChangeFiscalYear(e.target.value)}
              aria-label="เลือกปีงบประมาณ"
            >
              <option value="ALL">ทุกปีงบประมาณ</option>
              {fiscalYears.map((fy) => (
                <option key={fy} value={String(fy)}>
                  ปีงบประมาณ {fy}
                </option>
              ))}
            </select>

            <a
              href={ARI_FORM_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-sm btn-emerald-form px-3"
              title="เปิดแบบฟอร์มบันทึกข้อมูล ARI รายวัน"
            >
              <i className="bi bi-journal-plus me-1" />
              บันทึกข้อมูล ARI
            </a>

            <button
              type="button"
              className="btn btn-sm btn-pastel-primary px-3"
              onClick={onSyncNow}
              disabled={isSyncing}
            >
              {isSyncing ? (
                <>
                  <span className="spinner-border spinner-border-sm me-1" />
                  กำลังดึงข้อมูล...
                </>
              ) : (
                <>
                  <i className="bi bi-cloud-arrow-down-fill me-1" />
                  ดึงข้อมูลล่าสุด
                </>
              )}
            </button>

            <button
              type="button"
              className="btn btn-sm btn-pastel-soft px-3"
              onClick={onOpenPrint}
            >
              <i className="bi bi-printer-fill me-1" />
              พิมพ์ A4
            </button>

            <button
              type="button"
              className="btn btn-sm btn-pastel-soft px-2"
              onClick={onToggleThemePreference}
              title={
                themePreference === 'ocean'
                  ? 'ธีมหลักฟ้าน้ำทะเล (กดเพื่อสลับเป็นสีพาสเทลตามวัน)'
                  : 'ธีมพาสเทลตามวัน (กดเพื่อสลับกลับธีมฟ้าน้ำทะเล)'
              }
              aria-label="สลับธีมสี"
            >
              <i className="bi bi-palette-fill me-1" />
              {themePreference === 'ocean' ? 'ฟ้าน้ำทะเล' : 'ตามวัน'}
            </button>

            <button
              type="button"
              className="btn btn-sm btn-pastel-soft px-2"
              onClick={onToggleColorMode}
              title={colorMode === 'dark' ? 'สลับเป็นโหมดสว่าง' : 'สลับเป็นโหมดมืด'}
              aria-label="สลับโหมดสีสว่างหรือมืด"
            >
              <i className={`bi ${colorMode === 'dark' ? 'bi-sun-fill' : 'bi-moon-stars-fill'}`} />
            </button>

            <button
              type="button"
              className="btn btn-sm btn-outline-danger rounded-pill px-3"
              onClick={onLogout}
              title={`ออกจากระบบ (${username})`}
            >
              <i className="bi bi-box-arrow-right me-1" />
              ออก
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
