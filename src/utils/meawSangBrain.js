/**
 * สมองและคลังแต่งตัวของ "เหมียวซัง" ผู้ช่วยประจำคลินิก ARI โรงพยาบาลนครพิงค์
 */

const PREFS_KEY = 'nkp_ari_meawsang_prefs_v1';

// A rate with no denominator is "not measured", not 0% — the mascot must not
// read "null%" or claim the clinic tested and found nothing.
function rateLabel(value) {
  return value === null || value === undefined ? 'ไม่มีการตรวจ' : `${value}%`;
}

export const POSE_LABELS = {
  sit: 'นั่งรอรับเรื่อง',
  happy: 'ดีใจ/ร่าเริง',
  play: 'เล่นลูกบอลไหมพรม',
  roll: 'กลิ้งตัวอ้อน',
  sleep: 'นอนพักสายตา',
  peek: 'แอบส่องกราฟ',
};

export const OUTFIT_ITEMS = [
  { id: 'none', label: 'ชุดขนลายน้ำตาลธรรมชาติ', icon: 'bi-stars' },
  { id: 'gown', label: 'เสื้อกาวน์คลินิก ARI', icon: 'bi-heart-pulse' },
  { id: 'hoodie', label: 'ฮู้ดฟ้าน้ำทะเล', icon: 'bi-tsunami' },
  { id: 'captain', label: 'ชุดกัปตันทะเล', icon: 'bi-compass' },
  { id: 'pajama', label: 'ชุดนอนลายคลื่น', icon: 'bi-moon-stars' },
];

export const HEAD_ACCESSORY_ITEMS = [
  { id: 'none', label: 'ไม่สวมหมวก', icon: 'bi-slash-circle' },
  { id: 'nurseCap', label: 'หมวกพยาบาล', icon: 'bi-plus-square' },
  { id: 'captainHat', label: 'หมวกกัปตัน', icon: 'bi-award' },
  { id: 'bow', label: 'โบว์ฟ้าน้ำทะเล', icon: 'bi-bookmark-heart' },
];

export const EYE_ACCESSORY_ITEMS = [
  { id: 'none', label: 'ไม่สวมแว่น', icon: 'bi-slash-circle' },
  { id: 'glasses', label: 'แว่นตานักวิเคราะห์', icon: 'bi-eyeglasses' },
  { id: 'sunglasses', label: 'แว่นกันแดดริมทะเล', icon: 'bi-brightness-high' },
];

export function loadMeawSangPrefs() {
  const defaults = {
    outfit: 'gown',
    headAccessory: 'none',
    eyeAccessory: 'none',
    soundEnabled: true,
    eyeBreakReminder: false,
    minimized: false,
    position: null,
  };
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (!raw) return defaults;
    return { ...defaults, ...JSON.parse(raw) };
  } catch {
    return defaults;
  }
}

export function saveMeawSangPrefs(nextPrefs) {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(nextPrefs));
  } catch {
    // ignore storage errors
  }
}

export function clampMascotPosition(pos, viewport, isMobile) {
  if (!pos || typeof pos.x !== 'number' || typeof pos.y !== 'number') return null;
  const size = isMobile ? 76 : 96;
  const maxX = Math.max(12, viewport.w - size - 12);
  const maxY = Math.max(12, viewport.h - size - 12);
  return {
    x: Math.min(Math.max(12, pos.x), maxX),
    y: Math.min(Math.max(70, pos.y), maxY),
  };
}

export function computeMascotLayout(prefs, viewport) {
  const isMobile = viewport.w <= 576;
  const size = isMobile ? 76 : 96;
  const defaultPos = {
    x: Math.max(12, viewport.w - size - 20),
    y: Math.max(80, viewport.h - size - 24),
  };
  const pos = clampMascotPosition(prefs?.position, viewport, isMobile) || defaultPos;
  const openPanelLeft = pos.x > viewport.w / 2;
  return { pos, size, isMobile, openPanelLeft };
}

export function playMeowSound(enabled = true) {
  if (!enabled || typeof window === 'undefined') return;
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    const now = ctx.currentTime;
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(760, now + 0.08);
    osc.frequency.exponentialRampToValueAtTime(440, now + 0.24);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(0.08, now + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.28);
    setTimeout(() => ctx.close().catch(() => {}), 350);
  } catch {
    // ignore audio error
  }
}

export function answerMascotQuestion(questionText, analytics) {
  const q = String(questionText || '').trim().toLowerCase();
  const s = analytics?.summary;
  if (!s || s.operatingDays === 0) {
    return {
      title: 'ยังไม่มีข้อมูลในตัวกรองปัจจุบัน',
      answer: 'เหมียวซังยังรอข้อมูลอยู่น้า ลองกด "ดึงข้อมูลล่าสุด" หรือล้างตัวกรองดูก่อนนะเหมียว~',
    };
  }

  if (!q) {
    return {
      title: 'สรุปภาพรวมคลินิก ARI',
      answer: `ตอนนี้มีข้อมูล ${s.operatingDays} วันทำการ ยอดผู้ป่วยรวม ${s.patients.toLocaleString()} ราย (เฉลี่ย ${s.avgPatientsPerDay} ราย/วัน), Swab+ ${s.swabPositive.toLocaleString()} ราย (${rateLabel(s.swabPositivityRate)}), ส่งต่อรวม ${s.totalReferrals.toLocaleString()} ราย`,
    };
  }

  if (q.includes('tb') || q.includes('วัณโรค')) {
    return {
      title: 'สถานการณ์คัดกรองวัณโรค (TB)',
      answer: `คัดกรอง TB ไปแล้ว ${s.tbScreened.toLocaleString()} ราย (${rateLabel(s.tbScreenRate)} ของผู้ป่วย) และตรวจพบผู้ป่วย TB ทั้งหมด ${s.tbDetected.toLocaleString()} ราย (Yield ${rateLabel(s.tbYieldRate)})`,
    };
  }

  if (q.includes('mpox') || q.includes('ระบาด') || q.includes('ฝีดาษ')) {
    return {
      title: 'การเฝ้าระวัง Mpox / โรคระบาด',
      answer:
        s.mpoxEpidemic > 0
          ? `พบรายงาน Mpox / โรคระบาดสะสม ${s.mpoxEpidemic.toLocaleString()} ราย ใน ${analytics.surveillance.mpoxDays.length} วันทำการ เหมียวซังปักธงแจ้งเตือนไว้ให้แล้ว!`
          : 'ยังไม่พบรายงานผู้ป่วย Mpox / โรคระบาดเพิ่มเติมในช่วงเวลาที่เลือก (0 ราย)',
    };
  }

  if (q.includes('swab') || q.includes('บวก') || q.includes('positive') || q.includes('triage')) {
    const peakPos = s.peakPositivityDay;
    return {
      title: 'ผลการตรวจ Swab และอัตราผลบวก',
      answer: `ส่งตรวจ Swab ${s.swab.toLocaleString()} ราย (${rateLabel(s.swabRate)}) พบผลบวก (Triage) ${s.swabPositive.toLocaleString()} ราย คิดเป็น Positivity Rate ${rateLabel(s.swabPositivityRate)}${
        peakPos ? ` (วันอัตราบวกสูงสุด: ${peakPos.dateLabel} ที่ ${rateLabel(peakPos.swabPositivityRate)})` : ''
      }`,
    };
  }

  if (q.includes('er') || q.includes('ส่งต่อ') || q.includes('consult') || q.includes('med') || q.includes('ent') || q.includes('pcu')) {
    return {
      title: 'สรุปการส่งต่อและ Consult',
      answer: `ส่งต่อรวม ${s.totalReferrals.toLocaleString()} ราย (${rateLabel(s.referralRate)}): ส่ง ER ${s.referEr.toLocaleString()} ราย (${rateLabel(s.erEscalationRate)}), Consult Med ${s.consultMed.toLocaleString()} ราย, Consult ENT ${s.consultEnt.toLocaleString()} ราย, และส่งต่อ PCU13/อื่นๆ ${s.referPcu13.toLocaleString()} ราย`,
    };
  }

  if (q.includes('cxr') || q.includes('เอกซเรย์') || q.includes('lab') || q.includes('แล็บ')) {
    return {
      title: 'การส่งตรวจ CXR และ Lab',
      answer: `ส่งเอกซเรย์ปอด (CXR) ${s.cxr.toLocaleString()} ราย (${rateLabel(s.cxrRate)}) และส่งตรวจทางห้องปฏิบัติการ (Lab) ${s.lab.toLocaleString()} ราย (${rateLabel(s.labRate)})`,
    };
  }

  if (q.includes('ซ้ำ') || q.includes('คุณภาพ') || q.includes('ผิดปกติ')) {
    return {
      title: 'คุณภาพข้อมูลและวันที่บันทึกซ้ำ',
      answer: `พบวันที่บันทึกซ้ำหลายรอบ (ระบบใช้ยอดจากแถวล่าสุดของวันนั้น) ${s.duplicateDateCount} วัน, ความผิดปกติทางตรรกะ ${s.anomalyDayCount} วัน และบันทึกทันเวลาภายใน 1 วัน ${rateLabel(analytics.dataQuality.timelinessRatePct)}`,
    };
  }

  if (q.includes('เยอะสุด') || q.includes('สูงสุด') || q.includes('peak') || q.includes('มากสุด')) {
    const p = s.peakDay;
    return {
      title: 'วันที่มีผู้ป่วยสูงสุด',
      answer: p
        ? `วันที่ยอดผู้ป่วยมากที่สุดคือ ${p.dateLabel} (${p.weekdayLabel}) จำนวน ${p.patients.toLocaleString()} ราย (Swab+ ${p.swabPositive} ราย, ส่งต่อ ${p.totalReferrals} ราย)`
        : 'ยังไม่พบข้อมูลวันสูงสุด',
    };
  }

  return {
    title: 'สรุปสถิติคลินิก ARI ปัจจุบัน',
    answer: `ในช่วง ${s.operatingDays} วันทำการ มีผู้ป่วย ${s.patients.toLocaleString()} ราย, Swab+ ${s.swabPositive.toLocaleString()} ราย (${rateLabel(s.swabPositivityRate)}), CXR ${s.cxr.toLocaleString()} ราย, คัดกรอง TB ${s.tbScreened.toLocaleString()} (พบ ${s.tbDetected}), และส่งต่อรวม ${s.totalReferrals.toLocaleString()} ราย ลองถามเฉพาะคำเช่น "Swab", "TB", "Mpox", "ส่ง ER", หรือ "สูงสุด" ได้เลยเหมียว~`,
  };
}
