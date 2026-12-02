import React from 'react';
import imgSit from '../assets/meaw-sang.png';
import imgHappy from '../assets/meaw-sang-happy.png';
import imgPlay from '../assets/meaw-sang-play.png';
import imgRoll from '../assets/meaw-sang-roll.png';
import imgSleep from '../assets/meaw-sang-sleep.png';

const POSE_META = {
  sit: {
    src: imgSit,
    vbW: 240,
    vbH: 254,
    widthPx: 112,
    head: { x: 128, y: 26, s: 1.0, r: 0 },
    eye: { x: 128, y: 82, s: 1.0, r: 0 },
    torso: { x: 128, y: 142, s: 1.0, r: 0 },
    showTorsoOutfit: true,
    animClass: 'meaw-pose-sit',
  },
  happy: {
    src: imgHappy,
    vbW: 240,
    vbH: 253,
    widthPx: 112,
    head: { x: 128, y: 24, s: 1.0, r: 0 },
    eye: { x: 128, y: 80, s: 1.0, r: 0 },
    torso: { x: 128, y: 140, s: 1.0, r: 0 },
    showTorsoOutfit: true,
    animClass: 'meaw-pose-happy',
  },
  peek: {
    src: imgSit,
    vbW: 240,
    vbH: 254,
    widthPx: 112,
    head: { x: 128, y: 26, s: 1.0, r: 0 },
    eye: { x: 128, y: 82, s: 1.0, r: 0 },
    torso: { x: 128, y: 142, s: 1.0, r: 0 },
    showTorsoOutfit: true,
    animClass: 'meaw-pose-peek',
  },
  play: {
    src: imgPlay,
    vbW: 240,
    vbH: 291,
    widthPx: 116,
    head: { x: 132, y: 30, s: 0.96, r: 0 },
    eye: { x: 132, y: 88, s: 0.96, r: 0 },
    torso: { x: 132, y: 150, s: 0.96, r: 0 },
    showTorsoOutfit: false,
    animClass: 'meaw-pose-play',
  },
  roll: {
    src: imgRoll,
    vbW: 240,
    vbH: 162,
    widthPx: 124,
    head: { x: 42, y: 80, s: 0.85, r: -90 },
    eye: { x: 66, y: 82, s: 0.85, r: -90 },
    torso: { x: 132, y: 84, s: 0.85, r: -90 },
    showTorsoOutfit: false,
    animClass: 'meaw-pose-roll',
  },
  sleep: {
    src: imgSleep,
    vbW: 240,
    vbH: 208,
    widthPx: 124,
    head: { x: 168, y: 48, s: 0.92, r: 4 },
    eye: { x: 168, y: 98, s: 0.92, r: 4 },
    torso: { x: 100, y: 128, s: 0.92, r: 0 },
    showTorsoOutfit: false,
    animClass: 'meaw-pose-sleep',
  },
};

function getColors() {
  return {
    primary: 'var(--accent-primary, #0891b2)',
    secondary: 'var(--accent-secondary, #22d3ee)',
    soft: 'var(--accent-soft, #cffafe)',
    text: 'var(--accent-text, #0e7490)',
  };
}

function renderHeadAccessory(headId, colors) {
  switch (headId) {
    case 'nurseCap':
      return (
        <g transform="translate(0, -10)">
          <path d="M-28,6 C-25,-16 25,-16 28,6 Z" fill="#ffffff" stroke={colors.primary} strokeWidth="2.2" />
          <path d="M-28,6 Q0,11 28,6 L26,12 Q0,16 -26,12 Z" fill={colors.primary} />
          <rect x="-5" y="-7" width="10" height="3.2" rx="1.2" fill="#dc2626" />
          <rect x="-1.6" y="-10.5" width="3.2" height="10" rx="1.2" fill="#dc2626" />
        </g>
      );
    case 'captainHat':
      return (
        <g transform="translate(0, -12)">
          <path d="M-32,6 L-24,-12 L24,-12 L32,6 Z" fill="#0f172a" stroke="#ffffff" strokeWidth="1.6" />
          <ellipse cx="0" cy="-12" rx="30" ry="7" fill="#ffffff" stroke={colors.primary} strokeWidth="2" />
          <rect x="-26" y="2" width="52" height="6" rx="3" fill={colors.primary} />
          <circle cx="0" cy="-4" r="4.5" fill="#fbbf24" />
        </g>
      );
    case 'bow':
      return (
        <g transform="translate(26, -2) rotate(14)">
          <path d="M0,0 C-14,-12 -22,-2 -18,8 C-14,14 -4,8 0,2 Z" fill={colors.primary} stroke="#ffffff" strokeWidth="1.4" />
          <path d="M0,0 C14,-12 22,-2 18,8 C14,14 4,8 0,2 Z" fill={colors.primary} stroke="#ffffff" strokeWidth="1.4" />
          <circle cx="0" cy="1" r="4.5" fill={colors.secondary} stroke="#ffffff" strokeWidth="1.2" />
        </g>
      );
    default:
      return null;
  }
}

function renderEyeAccessory(eyeId, colors) {
  switch (eyeId) {
    case 'glasses':
      return (
        <g>
          <circle cx="-26" cy="0" r="17" fill="rgba(224,242,254,0.22)" stroke={colors.text} strokeWidth="2.6" />
          <circle cx="26" cy="0" r="17" fill="rgba(224,242,254,0.22)" stroke={colors.text} strokeWidth="2.6" />
          <path d="M-9,0 Q0,-4 9,0" fill="none" stroke={colors.text} strokeWidth="2.4" />
        </g>
      );
    case 'sunglasses':
      return (
        <g>
          <rect x="-44" y="-12" width="35" height="23" rx="8" fill="#0f172a" stroke={colors.secondary} strokeWidth="2" />
          <rect x="9" y="-12" width="35" height="23" rx="8" fill="#0f172a" stroke={colors.secondary} strokeWidth="2" />
          <line x1="-9" y1="-2" x2="9" y2="-2" stroke={colors.secondary} strokeWidth="2.4" />
          <line x1="-38" y1="-6" x2="-26" y2="5" stroke="rgba(255,255,255,0.45)" strokeWidth="2.2" strokeLinecap="round" />
          <line x1="15" y1="-6" x2="27" y2="5" stroke="rgba(255,255,255,0.45)" strokeWidth="2.2" strokeLinecap="round" />
        </g>
      );
    default:
      return null;
  }
}

function renderTorsoOutfit(outfitId, colors) {
  switch (outfitId) {
    case 'gown':
      return (
        <g>
          <path d="M-36,-10 Q0,4 36,-10 L46,56 Q0,66 -46,56 Z" fill="#ffffff" fillOpacity="0.92" stroke={colors.primary} strokeWidth="2" />
          <line x1="0" y1="2" x2="0" y2="58" stroke={colors.soft} strokeWidth="2" />
          <path d="M-24,-8 Q-12,18 0,10 Q12,18 24,-8" fill="none" stroke="#0891b2" strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="-18" cy="24" r="5" fill="#0891b2" />
          <rect x="12" y="18" width="18" height="20" rx="4" fill={colors.soft} stroke={colors.primary} strokeWidth="1.2" />
          <text x="21" y="31" textAnchor="middle" fontSize="8" fontWeight="700" fill={colors.text}>ARI</text>
        </g>
      );
    case 'hoodie':
      return (
        <g>
          <path d="M-38,-8 Q0,8 38,-8 L46,56 Q0,66 -46,56 Z" fill={colors.primary} fillOpacity="0.88" stroke="#ffffff" strokeWidth="1.8" />
          <rect x="-24" y="22" width="48" height="22" rx="9" fill={colors.secondary} fillOpacity="0.82" />
          <line x1="-10" y1="4" x2="-10" y2="20" stroke="#ffffff" strokeWidth="2.2" strokeLinecap="round" />
          <line x1="10" y1="4" x2="10" y2="20" stroke="#ffffff" strokeWidth="2.2" strokeLinecap="round" />
        </g>
      );
    case 'captain':
      return (
        <g>
          <path d="M-36,-8 Q0,4 36,-8 L45,56 Q0,65 -45,56 Z" fill="#0f172a" fillOpacity="0.9" stroke="#fbbf24" strokeWidth="1.8" />
          <path d="M-28,-4 L0,18 L28,-4" fill="#ffffff" stroke={colors.primary} strokeWidth="1.5" />
          <rect x="-3" y="18" width="6" height="32" rx="2" fill={colors.primary} />
        </g>
      );
    case 'pajama':
      return (
        <g>
          <path d="M-36,-8 Q0,4 36,-8 L46,56 Q0,66 -46,56 Z" fill={colors.soft} fillOpacity="0.92" stroke={colors.primary} strokeWidth="1.8" />
          <circle cx="-18" cy="18" r="5" fill={colors.secondary} />
          <circle cx="18" cy="22" r="4" fill={colors.primary} />
          <circle cx="-6" cy="40" r="4" fill={colors.primary} />
          <circle cx="16" cy="42" r="5" fill={colors.secondary} />
        </g>
      );
    default:
      return null;
  }
}

export default function MeawSangFigure({
  pose = 'sit',
  outfit = 'gown',
  headAccessory = 'none',
  eyeAccessory = 'none',
  isDragging = false,
  isExcited = false,
  size,
  showHearts = false,
  showTreat = false,
  showBall = false,
}) {
  const meta = POSE_META[pose] || POSE_META.sit;
  const colors = getColors();
  const displayWidth = size || meta.widthPx;

  const animClass = isDragging
    ? 'meaw-pose-drag'
    : isExcited
    ? 'meaw-pose-excited'
    : meta.animClass;

  const hasOverlay =
    (meta.showTorsoOutfit && outfit !== 'none') ||
    headAccessory !== 'none' ||
    eyeAccessory !== 'none';

  return (
    <div className={`meaw-figure-stage ${animClass}`} style={{ width: `${displayWidth}px` }}>
      <img
        src={meta.src}
        alt="มาสคอตเหมียวซัง"
        className="meaw-figure-img"
        draggable={false}
      />

      {hasOverlay && (
        <svg
          className="meaw-outfit-layer meaw-outfit-front"
          viewBox={`0 0 ${meta.vbW} ${meta.vbH}`}
          aria-hidden="true"
        >
          {meta.showTorsoOutfit && outfit !== 'none' && (
            <g transform={`translate(${meta.torso.x}, ${meta.torso.y}) rotate(${meta.torso.r}) scale(${meta.torso.s})`}>
              {renderTorsoOutfit(outfit, colors)}
            </g>
          )}
          {eyeAccessory !== 'none' && (
            <g transform={`translate(${meta.eye.x}, ${meta.eye.y}) rotate(${meta.eye.r}) scale(${meta.eye.s})`}>
              {renderEyeAccessory(eyeAccessory, colors)}
            </g>
          )}
          {headAccessory !== 'none' && (
            <g transform={`translate(${meta.head.x}, ${meta.head.y}) rotate(${meta.head.r}) scale(${meta.head.s})`}>
              {renderHeadAccessory(headAccessory, colors)}
            </g>
          )}
        </svg>
      )}

      {pose === 'sleep' && !isDragging && (
        <div className="meaw-zzz-float" aria-hidden="true">
          <span>Z</span>
          <span>z</span>
          <span>z</span>
        </div>
      )}

      {showHearts && (
        <div className="meaw-hearts-float" aria-hidden="true">
          <i className="bi bi-heart-fill" />
          <i className="bi bi-heart-fill" />
          <i className="bi bi-heart-fill" />
        </div>
      )}

      {showTreat && (
        <div className="meaw-treat-float" aria-hidden="true">
          <i className="bi bi-award-fill" />
        </div>
      )}

      {showBall && <div className="meaw-toy-ball" aria-hidden="true" />}
    </div>
  );
}
