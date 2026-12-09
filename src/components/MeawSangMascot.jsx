import React, { useEffect, useMemo, useRef, useState } from 'react';
import MeawSangFigure from './MeawSangFigure.jsx';
import { ARI_FORM_URL } from '../data/systemMeta.js';
import {
  EYE_ACCESSORY_ITEMS,
  HEAD_ACCESSORY_ITEMS,
  OUTFIT_ITEMS,
  POSE_LABELS,
  answerMascotQuestion,
  clampMascotPosition,
  computeMascotLayout,
  playMeowSound,
} from '../utils/meawSangBrain.js';

const AUTO_POSES = ['sit', 'play', 'roll', 'sit', 'peek'];

export default function MeawSangMascot({
  analytics,
  sourceType,
  isSyncing = false,
  remainingMinutes = 0,
  activeFilterCount = 0,
  prefs,
  onUpdatePrefs,
  onOpenPrint,
  onSyncNow,
  onToggleColorMode,
  onToggleThemePreference,
  onNavigateTab,
  onResetFilters,
  onExportCsv,
}) {
  const [panelOpen, setPanelOpen] = useState(false);
  const [activePanelTab, setActivePanelTab] = useState('assistant');
  const [bubbleVisible, setBubbleVisible] = useState(true);
  const [bubbleOverride, setBubbleOverride] = useState('');
  const [bubbleIndex, setBubbleIndex] = useState(0);

  const [pose, setPose] = useState('sit');
  const [manualPoseLockedUntil, setManualPoseLockedUntil] = useState(0);
  const [isExcited, setIsExcited] = useState(false);
  const [showHearts, setShowHearts] = useState(false);
  const [showTreat, setShowTreat] = useState(false);
  const [showBall, setShowBall] = useState(false);

  const [searchText, setSearchText] = useState('');
  const [assistantReply, setAssistantReply] = useState(null);

  const [isDragging, setIsDragging] = useState(false);
  const [viewport, setViewport] = useState(() =>
    typeof window !== 'undefined'
      ? { w: window.innerWidth, h: window.innerHeight }
      : { w: 1200, h: 800 }
  );

  const dragStateRef = useRef({
    active: false,
    moved: false,
    startX: 0,
    startY: 0,
    originX: 0,
    originY: 0,
  });
  const lastInteractionRef = useRef(Date.now());
  const warnedExpiryRef = useRef(false);
  const prevSyncingRef = useRef(isSyncing);

  const s = analytics.summary;

  const playfulMessages = useMemo(() => {
    return [
      'เหมียวซังพร้อมช่วยดูแลคลินิก ARI แล้วฮับ ลากน้องไปมุมไหนก็ได้นะ!',
      `ยอดผู้ป่วยคลินิก ARI ตอนนี้ ${s.patients.toLocaleString()} ราย (${s.operatingDays} วันทำการ) แล้วฮับ`,
      `อัตราผลบวก Swab อยู่ที่ ${s.swabPositivityRate === null ? 'ไม่มีการตรวจ' : s.swabPositivityRate + '%'} (ส่งตรวจ ${s.swab.toLocaleString()} ราย, พบผลบวก ${s.swabPositive.toLocaleString()} ราย)`,
      s.tbDetected > 0 || s.mpoxEpidemic > 0
        ? `เหมียวซังจับตาให้แล้ว: พบ TB ${s.tbDetected} ราย และ Mpox/โรคระบาด ${s.mpoxEpidemic} ราย`
        : 'พิมพ์ถามเหมียวซังได้นะ เช่น "Swab", "TB", "ส่ง ER", หรือ "สูงสุด"!',
      sourceType === 'live'
        ? `ส่งต่อ ER ${s.referEr.toLocaleString()} ราย (${
            s.erEscalationRate === null ? 'ไม่มีการตรวจ' : s.erEscalationRate + '%'
          }) เหมียวซังจำแม่นเลย!`
        : 'กด "ดึงข้อมูลล่าสุด" เพื่ออัปเดตข้อมูลคลินิก ARI ได้เลยฮับ!',
    ];
  }, [s, sourceType]);

  useEffect(() => {
    function handleResize() {
      const nextVp = { w: window.innerWidth, h: window.innerHeight };
      setViewport(nextVp);
      if (prefs.position) {
        const clamped = clampMascotPosition(prefs.position, nextVp, nextVp.w <= 576);
        if (clamped && (clamped.x !== prefs.position.x || clamped.y !== prefs.position.y)) {
          onUpdatePrefs({ position: clamped });
        }
      }
    }
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [prefs.position, onUpdatePrefs]);

  useEffect(() => {
    const timer = setInterval(() => {
      const now = Date.now();
      if (now - lastInteractionRef.current > 45000 && !panelOpen && !isDragging) {
        setPose('sleep');
        return;
      }
      if (now < manualPoseLockedUntil || panelOpen || isDragging) return;
      setPose(AUTO_POSES[Math.floor(Math.random() * AUTO_POSES.length)]);
    }, 8000);
    return () => clearInterval(timer);
  }, [manualPoseLockedUntil, panelOpen, isDragging]);

  useEffect(() => {
    const timer = setInterval(() => {
      if (!panelOpen && !bubbleOverride) {
        setBubbleIndex((i) => (i + 1) % playfulMessages.length);
      }
    }, 9000);
    return () => clearInterval(timer);
  }, [panelOpen, bubbleOverride, playfulMessages.length]);

  useEffect(() => {
    if (prevSyncingRef.current && !isSyncing && sourceType === 'live') {
      setPose('happy');
      setManualPoseLockedUntil(Date.now() + 5000);
      setBubbleOverride(`ดึงข้อมูลคลินิก ARI ล่าสุดเรียบร้อยแล้วฮับ (${s.patients.toLocaleString()} ราย)!`);
      setBubbleVisible(true);
      setTimeout(() => setBubbleOverride(''), 5500);
    }
    prevSyncingRef.current = isSyncing;
  }, [isSyncing, sourceType, s.patients]);

  useEffect(() => {
    if (sourceType === 'live' && remainingMinutes > 0 && remainingMinutes <= 5 && !warnedExpiryRef.current) {
      warnedExpiryRef.current = true;
      setBubbleOverride(`ข้อมูลชั่วคราวจะล้างใน ${remainingMinutes} นาที กดดึงข้อมูลใหม่ได้ตลอดนะฮับ!`);
      setBubbleVisible(true);
    } else if (remainingMinutes > 5) {
      warnedExpiryRef.current = false;
    }
  }, [sourceType, remainingMinutes]);

  useEffect(() => {
    if (!prefs.eyeBreakReminder) return undefined;
    const timer = setInterval(() => {
      setBubbleOverride('เหมียวซังเตือนพักสายตา 20 วินาที มองไกลๆ สบายตานะฮับ!');
      setBubbleVisible(true);
    }, 45 * 60 * 1000);
    return () => clearInterval(timer);
  }, [prefs.eyeBreakReminder]);

  const layout = computeMascotLayout(prefs, viewport);

  function triggerExcitement(nextPose = 'happy', bubbleText = '') {
    lastInteractionRef.current = Date.now();
    setPose(nextPose);
    setManualPoseLockedUntil(Date.now() + 5500);
    setIsExcited(true);
    setTimeout(() => setIsExcited(false), 600);
    if (bubbleText) {
      setBubbleOverride(bubbleText);
      setBubbleVisible(true);
      setTimeout(() => setBubbleOverride(''), 4500);
    }
    playMeowSound(prefs.soundEnabled);
  }

  function handlePointerDown(e) {
    if (e.button && e.button !== 0) return;
    dragStateRef.current = {
      active: true,
      moved: false,
      startX: e.clientX,
      startY: e.clientY,
      originX: layout.pos.x,
      originY: layout.pos.y,
    };
    e.currentTarget.setPointerCapture?.(e.pointerId);
  }

  function handlePointerMove(e) {
    if (!dragStateRef.current.active) return;
    const dx = e.clientX - dragStateRef.current.startX;
    const dy = e.clientY - dragStateRef.current.startY;
    if (Math.abs(dx) > 5 || Math.abs(dy) > 5) {
      dragStateRef.current.moved = true;
      setIsDragging(true);
      const next = clampMascotPosition(
        { x: dragStateRef.current.originX + dx, y: dragStateRef.current.originY + dy },
        viewport,
        layout.isMobile
      );
      if (next) onUpdatePrefs({ position: next });
    }
  }

  function handlePointerUp() {
    if (!dragStateRef.current.active) return;
    const wasMoved = dragStateRef.current.moved;
    dragStateRef.current.active = false;
    setIsDragging(false);
    if (!wasMoved) {
      lastInteractionRef.current = Date.now();
      setPanelOpen((v) => !v);
      playMeowSound(prefs.soundEnabled);
    }
  }

  function handleAsk(e) {
    e.preventDefault();
    const res = answerMascotQuestion(searchText, analytics);
    setAssistantReply(res);
    triggerExcitement('happy');
  }

  if (prefs.minimized) {
    return (
      <div className="nung-meaw-minimized-dock">
        <button
          type="button"
          className="btn btn-pastel-primary px-3 py-2 shadow"
          onClick={() => onUpdatePrefs({ minimized: false })}
          title="เรียกเหมียวซังกลับมา"
        >
          <i className="bi bi-chat-heart-fill me-1" />
          เรียกเหมียวซัง
        </button>
      </div>
    );
  }

  const activeBubbleText = bubbleOverride || playfulMessages[bubbleIndex];
  const bubbleAbove = layout.pos.y > 160;
  const bubbleLeft = Math.min(Math.max(12, layout.pos.x - 140), viewport.w - 278);

  const panelLeft = layout.openPanelLeft
    ? Math.max(12, layout.pos.x - 388)
    : Math.min(viewport.w - 388, layout.pos.x + layout.size + 12);
  const panelTop = Math.min(Math.max(76, layout.pos.y - 220), Math.max(76, viewport.h - 460));

  return (
    <>
      {/* Speech Bubble */}
      {bubbleVisible && !panelOpen && !isDragging && (
        <div
          className={`meaw-cloud-bubble ${bubbleAbove ? 'bubble-above' : 'bubble-below'}`}
          style={{
            left: bubbleLeft,
            top: bubbleAbove ? Math.max(70, layout.pos.y - 96) : layout.pos.y + layout.size + 12,
            '--meaw-tail-left': `${Math.max(20, Math.min(200, layout.pos.x - bubbleLeft + 28))}px`,
          }}
        >
          <div className="d-flex justify-content-between align-items-start gap-2">
            <span>{activeBubbleText}</span>
            <button
              type="button"
              className="btn-close"
              style={{ fontSize: '0.62rem' }}
              aria-label="ซ่อนข้อความ"
              onClick={() => setBubbleVisible(false)}
            />
          </div>
        </div>
      )}

      {/* Draggable Mascot */}
      <div
        className="nung-meaw-dock"
        style={{
          left: layout.pos.x,
          top: layout.pos.y,
        }}
      >
        <button
          type="button"
          className={`nung-meaw-figure-btn ${isDragging ? 'is-dragging' : ''}`}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          title="คลิกเปิดผู้ช่วยเหมียวซัง หรือลากย้ายตำแหน่ง"
          aria-label="ผู้ช่วยเหมียวซัง"
        >
          <MeawSangFigure
            pose={pose}
            outfit={prefs.outfit}
            headAccessory={prefs.headAccessory}
            eyeAccessory={prefs.eyeAccessory}
            isDragging={isDragging}
            isExcited={isExcited}
            size={layout.size}
            showHearts={showHearts}
            showTreat={showTreat}
            showBall={showBall}
          />
          <span className="meaw-status-pill" aria-hidden="true">
            <i className="bi bi-chat-heart-fill" />
          </span>
        </button>
      </div>

      {/* Interactive Panel */}
      {panelOpen && (
        <div
          className="meaw-panel p-3"
          style={{ left: Math.max(12, panelLeft), top: panelTop }}
          role="dialog"
          aria-label="ผู้ช่วยเหมียวซัง"
        >
          <div className="d-flex justify-content-between align-items-center mb-2">
            <div className="fw-bold font-display d-flex align-items-center gap-2">
              <i className="bi bi-stars text-accent" />
              <span>เหมียวซัง • ผู้ช่วยคลินิก ARI</span>
            </div>
            <div className="d-flex align-items-center gap-1">
              <button
                type="button"
                className="btn btn-sm btn-pastel-soft px-2 py-0"
                onClick={() => onUpdatePrefs({ minimized: true })}
                title="พับเก็บเหมียวซัง"
                aria-label="พับเก็บเหมียวซัง"
              >
                <i className="bi bi-dash-lg" />
              </button>
              <button
                type="button"
                className="btn-close"
                style={{ fontSize: '0.75rem' }}
                onClick={() => setPanelOpen(false)}
                aria-label="ปิดหน้าต่าง"
              />
            </div>
          </div>

          <div className="btn-group btn-group-sm w-100 mb-3">
            <button
              type="button"
              className={`btn ${activePanelTab === 'assistant' ? 'btn-pastel-primary' : 'btn-pastel-soft'}`}
              onClick={() => setActivePanelTab('assistant')}
            >
              ถาม-ตอบ ARI
            </button>
            <button
              type="button"
              className={`btn ${activePanelTab === 'wardrobe' ? 'btn-pastel-primary' : 'btn-pastel-soft'}`}
              onClick={() => setActivePanelTab('wardrobe')}
            >
              แต่งตัว
            </button>
            <button
              type="button"
              className={`btn ${activePanelTab === 'play' ? 'btn-pastel-primary' : 'btn-pastel-soft'}`}
              onClick={() => setActivePanelTab('play')}
            >
              เล่น &amp; ตั้งค่า
            </button>
          </div>

          {activePanelTab === 'assistant' && (
            <div className="d-flex flex-column gap-2">
              <form onSubmit={handleAsk} className="input-group input-group-sm">
                <input
                  type="text"
                  className="form-control rounded-start-pill"
                  placeholder="ถาม เช่น Swab, TB, Mpox, ส่ง ER..."
                  value={searchText}
                  onChange={(e) => setSearchText(e.target.value)}
                />
                <button type="submit" className="btn btn-pastel-primary rounded-end-pill px-3">
                  ถาม
                </button>
              </form>

              <div className="d-flex flex-wrap gap-1">
                {['Swab', 'TB', 'Mpox', 'ส่ง ER', 'สูงสุด', 'ซ้ำ'].map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    className="btn btn-sm btn-pastel-soft py-0 px-2"
                    style={{ fontSize: '0.76rem' }}
                    onClick={() => {
                      setSearchText(chip);
                      setAssistantReply(answerMascotQuestion(chip, analytics));
                      triggerExcitement('happy');
                    }}
                  >
                    {chip}
                  </button>
                ))}
              </div>

              {assistantReply && (
                <div
                  className="p-2 px-3 rounded-4 border small"
                  style={{
                    backgroundColor: 'var(--bg-surface-soft)',
                    borderColor: 'var(--border-soft)',
                  }}
                >
                  <div className="fw-bold text-accent mb-1">{assistantReply.title}</div>
                  <div>{assistantReply.answer}</div>
                </div>
              )}

              <div className="border-top pt-2 mt-1 d-flex flex-wrap gap-1" style={{ borderColor: 'var(--border-soft)' }}>
                <a
                  href={ARI_FORM_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-sm btn-emerald-form px-2"
                >
                  <i className="bi bi-journal-plus me-1" />
                  เปิดฟอร์ม ARI
                </a>
                <button
                  type="button"
                  className="btn btn-sm btn-pastel-soft px-2"
                  onClick={() => {
                    onNavigateTab('deep');
                    setPanelOpen(false);
                  }}
                >
                  วิเคราะห์เชิงลึก
                </button>
                <button
                  type="button"
                  className="btn btn-sm btn-pastel-soft px-2"
                  onClick={onOpenPrint}
                >
                  พิมพ์ A4
                </button>
                <button
                  type="button"
                  className="btn btn-sm btn-pastel-soft px-2"
                  onClick={onExportCsv}
                >
                  ส่งออก CSV
                </button>
                <button
                  type="button"
                  className="btn btn-sm btn-pastel-soft px-2"
                  onClick={onSyncNow}
                >
                  ดึงข้อมูลใหม่
                </button>
                {activeFilterCount > 0 && (
                  <button
                    type="button"
                    className="btn btn-sm btn-outline-secondary rounded-pill px-2"
                    onClick={onResetFilters}
                  >
                    ล้างตัวกรอง
                  </button>
                )}
              </div>
            </div>
          )}

          {activePanelTab === 'wardrobe' && (
            <div className="d-flex flex-column gap-2 small">
              <div>
                <div className="fw-semibold mb-1">ชุดคลินิก &amp; ลำลอง</div>
                <div className="d-flex flex-wrap gap-1">
                  {OUTFIT_ITEMS.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      className={`btn btn-sm ${
                        prefs.outfit === item.id ? 'btn-pastel-primary' : 'btn-pastel-soft'
                      }`}
                      onClick={() => {
                        onUpdatePrefs({ outfit: item.id });
                        triggerExcitement('happy', `ใส่${item.label}แล้วเท่ไหมฮับ!`);
                      }}
                    >
                      <i className={`bi ${item.icon} me-1`} />
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="fw-semibold mb-1">หมวก &amp; เครื่องประดับศีรษะ</div>
                <div className="d-flex flex-wrap gap-1">
                  {HEAD_ACCESSORY_ITEMS.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      className={`btn btn-sm ${
                        prefs.headAccessory === item.id ? 'btn-pastel-primary' : 'btn-pastel-soft'
                      }`}
                      onClick={() => {
                        onUpdatePrefs({ headAccessory: item.id });
                        triggerExcitement('peek');
                      }}
                    >
                      <i className={`bi ${item.icon} me-1`} />
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="fw-semibold mb-1">แว่นตา</div>
                <div className="d-flex flex-wrap gap-1">
                  {EYE_ACCESSORY_ITEMS.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      className={`btn btn-sm ${
                        prefs.eyeAccessory === item.id ? 'btn-pastel-primary' : 'btn-pastel-soft'
                      }`}
                      onClick={() => {
                        onUpdatePrefs({ eyeAccessory: item.id });
                        triggerExcitement('happy');
                      }}
                    >
                      <i className={`bi ${item.icon} me-1`} />
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {activePanelTab === 'play' && (
            <div className="d-flex flex-column gap-2 small">
              <div className="d-flex flex-wrap gap-1">
                <button
                  type="button"
                  className="btn btn-sm btn-pastel-soft"
                  onClick={() => {
                    setShowHearts(true);
                    setTimeout(() => setShowHearts(false), 1400);
                    triggerExcitement('roll', 'เหมียว~ ชอบให้ลูบหัวที่สุดเลยฮับ!');
                  }}
                >
                  <i className="bi bi-heart-fill text-danger me-1" />
                  ลูบหัวเหมียวซัง
                </button>
                <button
                  type="button"
                  className="btn btn-sm btn-pastel-soft"
                  onClick={() => {
                    setShowBall(true);
                    setTimeout(() => setShowBall(false), 2600);
                    triggerExcitement('play', 'เย้! โยนลูกบอลไหมพรมฟ้าน้ำทะเล!');
                  }}
                >
                  <i className="bi bi-vinyl-fill text-accent me-1" />
                  โยนลูกบอล
                </button>
                <button
                  type="button"
                  className="btn btn-sm btn-pastel-soft"
                  onClick={() => {
                    setShowTreat(true);
                    setTimeout(() => setShowTreat(false), 1500);
                    triggerExcitement('happy', 'ง่ำๆ ขอบคุณสำหรับขนมปลาทูฮับ!');
                  }}
                >
                  <i className="bi bi-gift-fill text-warning me-1" />
                  ให้รางวัล
                </button>
              </div>

              <div>
                <div className="fw-semibold mb-1">เปลี่ยนท่าทาง ({POSE_LABELS[pose]})</div>
                <div className="d-flex flex-wrap gap-1">
                  {Object.entries(POSE_LABELS).map(([k, lbl]) => (
                    <button
                      key={k}
                      type="button"
                      className={`btn btn-sm ${pose === k ? 'btn-pastel-primary' : 'btn-pastel-soft'}`}
                      onClick={() => triggerExcitement(k)}
                    >
                      {lbl}
                    </button>
                  ))}
                </div>
              </div>

              <div className="border-top pt-2 d-flex flex-column gap-1" style={{ borderColor: 'var(--border-soft)' }}>
                <label className="form-check-label d-flex align-items-center justify-content-between">
                  <span>เสียงเหมียวเบาๆ</span>
                  <input
                    type="checkbox"
                    className="form-check-input"
                    checked={prefs.soundEnabled}
                    onChange={(e) => onUpdatePrefs({ soundEnabled: e.target.checked })}
                  />
                </label>
                <label className="form-check-label d-flex align-items-center justify-content-between">
                  <span>เตือนพักสายตาทุก 45 นาที</span>
                  <input
                    type="checkbox"
                    className="form-check-input"
                    checked={prefs.eyeBreakReminder}
                    onChange={(e) => onUpdatePrefs({ eyeBreakReminder: e.target.checked })}
                  />
                </label>
                <div className="d-flex gap-1 mt-1">
                  <button
                    type="button"
                    className="btn btn-sm btn-pastel-soft flex-grow-1"
                    onClick={onToggleColorMode}
                  >
                    สลับโหมดสว่าง/มืด
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm btn-pastel-soft flex-grow-1"
                    onClick={onToggleThemePreference}
                  >
                    สลับธีมฟ้าน้ำทะเล/ตามวัน
                  </button>
                </div>
                <button
                  type="button"
                  className="btn btn-sm btn-outline-secondary rounded-pill mt-1"
                  onClick={() => onUpdatePrefs({ position: null })}
                >
                  รีเซ็ตตำแหน่งเหมียวซัง
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </>
  );
}
