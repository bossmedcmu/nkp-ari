import React, { useEffect, useState } from 'react';
import MeawSangFigure from './MeawSangFigure.jsx';
import { getRateLimitStatus, isDevFallbackMode, verifyCredentials } from '../utils/authCrypto.js';

export default function LoginPage({ onLoginSuccess, colorMode, onToggleColorMode }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [cooldownSec, setCooldownSec] = useState(() => getRateLimitStatus().remainingSeconds);
  const [catPose, setCatPose] = useState('sit');

  const devFallback = isDevFallbackMode();

  useEffect(() => {
    if (cooldownSec <= 0) return undefined;
    const timer = setInterval(() => {
      const status = getRateLimitStatus();
      setCooldownSec(status.remainingSeconds);
      if (status.remainingSeconds <= 0) {
        setErrorMsg('');
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldownSec]);

  async function handleSubmit(e) {
    e.preventDefault();
    setErrorMsg('');
    setIsSubmitting(true);
    try {
      const result = await verifyCredentials(username, password);
      if (!result.ok) {
        setErrorMsg(result.message);
        if (result.reason === 'locked') {
          setCooldownSec(result.remainingSeconds || 30);
        }
        return;
      }
      setCatPose('happy');
      onLoginSuccess(result.session);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="min-vh-100 d-flex flex-column justify-content-center p-3 p-md-4 position-relative login-page-shell">
      <div className="login-color-toggle">
        <button
          type="button"
          className="btn btn-sm btn-pastel-soft px-3 py-2"
          onClick={onToggleColorMode}
          aria-label="สลับโหมดสีสว่างหรือมืด"
        >
          <i className={`bi ${colorMode === 'dark' ? 'bi-sun-fill' : 'bi-moon-stars-fill'} me-1`} />
          {colorMode === 'dark' ? 'โหมดสว่าง' : 'โหมดมืด'}
        </button>
      </div>

      <div className="container" style={{ maxWidth: '880px' }}>
        <div className="pastel-card p-4 p-md-5 login-card-responsive">
          <div className="row align-items-center g-4">
            <div className="col-md-5 text-center">
              <button
                type="button"
                className="btn border-0 bg-transparent p-0 login-hero-cat-btn"
                onClick={() => setCatPose((p) => (p === 'sit' ? 'happy' : 'sit'))}
                title="กดทักทายเหมียวซัง!"
                aria-label="กดทักทายเหมียวซัง"
              >
                <MeawSangFigure
                  pose={catPose}
                  outfit="gown"
                  headAccessory="nurseCap"
                  eyeAccessory="none"
                  size={152}
                />
              </button>
              <div className="mt-2">
                <span className="badge badge-pastel px-3 py-2">
                  <i className="bi bi-heart-pulse-fill me-1" />
                  คลินิก ARI โรงพยาบาลนครพิงค์
                </span>
              </div>
              <p className="small text-muted-theme mt-2 mb-0">
                สวัสดีฮับ! เหมียวซังพร้อมช่วยเฝ้าระวังโรคและสรุปข้อมูลคลินิก ARI แล้ว
              </p>
            </div>

            <div className="col-md-7">
              <div className="mb-3">
                <h1 className="h4 fw-bold font-display mb-1">
                  เข้าสู่ระบบแดชบอร์ดคลินิก ARI
                </h1>
                <p className="text-muted-theme small mb-0">
                  ระบบติดตามและวิเคราะห์ผลการดำเนินงานเชิงลึก คลินิกโรคติดเชื้อระบบทางเดินหายใจเฉียบพลัน
                </p>
              </div>

              {devFallback && (
                <div className="alert alert-info py-2 px-3 small rounded-4 mb-3">
                  <i className="bi bi-info-circle-fill me-1" />
                  รุ่นทดลองบนเครื่องนี้ยังไม่ได้ตั้งบัญชีผู้ใช้ — เข้าใช้งานได้ด้วยบัญชีทดสอบชั่วคราวเท่านั้น
                </div>
              )}

              {errorMsg && (
                <div className="alert alert-danger py-2 px-3 small rounded-4 mb-3" role="alert">
                  <i className="bi bi-exclamation-triangle-fill me-1" />
                  {errorMsg}
                </div>
              )}

              <form onSubmit={handleSubmit}>
                <div className="mb-3">
                  <label htmlFor="ari-username" className="form-label small fw-semibold">
                    ชื่อผู้ใช้งาน (Username)
                  </label>
                  <div className="input-group">
                    <span className="input-group-text rounded-start-pill bg-transparent">
                      <i className="bi bi-person-fill text-accent" />
                    </span>
                    <input
                      id="ari-username"
                      type="text"
                      className="form-control rounded-end-pill"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder="กรอกชื่อผู้ใช้งาน"
                      autoComplete="username"
                      disabled={cooldownSec > 0 || isSubmitting}
                      required
                    />
                  </div>
                </div>

                <div className="mb-4">
                  <label htmlFor="ari-password" className="form-label small fw-semibold">
                    รหัสผ่าน (Password)
                  </label>
                  <div className="input-group">
                    <span className="input-group-text rounded-start-pill bg-transparent">
                      <i className="bi bi-shield-lock-fill text-accent" />
                    </span>
                    <input
                      id="ari-password"
                      type={showPassword ? 'text' : 'password'}
                      className="form-control"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="กรอกรหัสผ่าน"
                      autoComplete="current-password"
                      disabled={cooldownSec > 0 || isSubmitting}
                      required
                    />
                    <button
                      type="button"
                      className="btn btn-pastel-soft rounded-end-pill px-3"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? 'ซ่อนรหัสผ่าน' : 'แสดงรหัสผ่าน'}
                    >
                      <i className={`bi ${showPassword ? 'bi-eye-slash' : 'bi-eye'}`} />
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  className="btn btn-pastel-primary w-100 py-2"
                  disabled={cooldownSec > 0 || isSubmitting}
                >
                  {isSubmitting ? (
                    <>
                      <span className="spinner-border spinner-border-sm me-2" />
                      กำลังตรวจสอบสิทธิ์...
                    </>
                  ) : cooldownSec > 0 ? (
                    <>กรุณารอ {cooldownSec} วินาที</>
                  ) : (
                    <>
                      <i className="bi bi-box-arrow-in-right me-2" />
                      เข้าสู่ระบบแดชบอร์ด
                    </>
                  )}
                </button>
              </form>

              <div className="mt-3 pt-3 border-top d-flex flex-wrap justify-content-between gap-2 small text-muted-theme" style={{ borderColor: 'var(--border-soft)' }}>
                <span>
                  <i className="bi bi-clock-history me-1 text-accent" />
                  ข้อมูลดึงใหม่เมื่อเข้าสู่ระบบ และล้างอัตโนมัติใน 60 นาที
                </span>
                <span>
                  <i className="bi bi-lock-fill me-1 text-accent" />
                  ปลอดภัยสำหรับหน่วยงาน
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
