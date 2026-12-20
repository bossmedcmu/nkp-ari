/**
 * บริการดึงข้อมูลคลินิก ARI จากแหล่งข้อมูลออนไลน์และพักข้อมูลชั่วคราวเฉพาะใน Session
 * ข้อมูลที่ดึงมามีอายุจำกัด 60 นาที และถูกล้างออกทันทีเมื่อหมดอายุ ออกจากระบบ หรือปิดแท็บ
 */

import { normalizeAriData } from '../utils/dataNormalizer.js';
import { formatThaiDateTime, getBangkokNowIso } from '../utils/thaiTime.js';

const SESSION_CACHE_KEY = 'nkp_ari_session_data_v1';
export const DATA_CACHE_TTL_MS = 60 * 60 * 1000; // 60 นาที
const FETCH_TIMEOUT_MS = 25000; // 25 วินาที

export function isLiveSyncConfigured() {
  const url = String(import.meta.env.VITE_APPS_SCRIPT_URL || '').trim();
  const key = String(import.meta.env.VITE_APPS_SCRIPT_API_KEY || '').trim();
  return Boolean(url && key);
}

export function createEmptyDataset() {
  return {
    dailyRecords: [],
    rawCount: 0,
    duplicateDateCount: 0,
    sourceType: 'empty',
    lastUpdatedIso: '',
    lastUpdatedLabel: 'ยังไม่ได้ดึงข้อมูลล่าสุด',
    sourcesMeta: [],
    expiresAt: 0,
  };
}

export function getRemainingCacheMinutes(expiresAt) {
  if (!expiresAt || typeof expiresAt !== 'number') return 0;
  const diff = expiresAt - Date.now();
  return diff > 0 ? Math.ceil(diff / 60000) : 0;
}

export function clearCachedDataset() {
  try {
    sessionStorage.removeItem(SESSION_CACHE_KEY);
  } catch {
    // ignore storage errors
  }
}

export function loadInitialDataset() {
  try {
    const raw = sessionStorage.getItem(SESSION_CACHE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      const isValidExpiry =
        parsed && typeof parsed.expiresAt === 'number' && Date.now() < parsed.expiresAt;
      if (isValidExpiry && Array.isArray(parsed.ariRaw)) {
        const normalized = normalizeAriData(parsed.ariRaw);
        return {
          ...normalized,
          sourceType: 'live',
          lastUpdatedIso: parsed.lastUpdatedIso || '',
          lastUpdatedLabel: parsed.lastUpdatedIso
            ? formatThaiDateTime(parsed.lastUpdatedIso)
            : 'ดึงข้อมูลล่าสุดแล้ว',
          sourcesMeta: parsed.sourcesMeta || [],
          expiresAt: parsed.expiresAt,
        };
      }
      sessionStorage.removeItem(SESSION_CACHE_KEY);
    }
  } catch {
    try {
      sessionStorage.removeItem(SESSION_CACHE_KEY);
    } catch {
      // ignore
    }
  }

  return createEmptyDataset();
}

export async function fetchAndStoreLiveDataset() {
  const url = String(import.meta.env.VITE_APPS_SCRIPT_URL || '').trim();
  const apiKey = String(import.meta.env.VITE_APPS_SCRIPT_API_KEY || '').trim();

  if (!url || !apiKey) {
    return {
      ok: false,
      notConfigured: true,
      message:
        'ระบบยังไม่ได้เชื่อมต่อแหล่งข้อมูลออนไลน์ กรุณาติดต่อผู้ดูแลระบบเพื่อตั้งค่าการเชื่อมต่อ',
    };
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

  let response;
  try {
    response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8',
      },
      body: JSON.stringify({ apiKey }),
      signal: controller.signal,
    });
  } catch (err) {
    if (err && err.name === 'AbortError') {
      throw new Error('การเชื่อมต่อแหล่งข้อมูลใช้เวลานานเกินกำหนด กรุณาลองใหม่อีกครั้ง');
    }
    throw new Error('ไม่สามารถเชื่อมต่อแหล่งข้อมูลได้ กรุณาตรวจสอบการเชื่อมต่อและลองใหม่อีกครั้ง');
  } finally {
    clearTimeout(timeoutId);
  }

  if (!response.ok) {
    throw new Error(`ไม่สามารถเชื่อมต่อแหล่งข้อมูลได้ (รหัสสถานะ ${response.status})`);
  }

  let payload;
  try {
    payload = await response.json();
  } catch {
    throw new Error('รูปแบบข้อมูลที่ได้รับจากแหล่งข้อมูลไม่ถูกต้อง');
  }

  if (!payload || typeof payload !== 'object' || !payload.ok) {
    throw new Error('การตรวจสอบสิทธิ์ดึงข้อมูลไม่สำเร็จ');
  }

  const ariRaw = Array.isArray(payload.ariRows) ? payload.ariRows : [];
  const fetchedIso = payload.fetchedAt || getBangkokNowIso();
  const expiresAt = Date.now() + DATA_CACHE_TTL_MS;

  try {
    sessionStorage.setItem(
      SESSION_CACHE_KEY,
      JSON.stringify({
        sourceType: 'live',
        lastUpdatedIso: fetchedIso,
        expiresAt,
        sourcesMeta: payload.sources || [],
        ariRaw,
      })
    );
  } catch {
    // ignore storage quota error
  }

  const normalized = normalizeAriData(ariRaw);
  return {
    ok: true,
    dataset: {
      ...normalized,
      sourceType: 'live',
      lastUpdatedIso: fetchedIso,
      lastUpdatedLabel: formatThaiDateTime(fetchedIso),
      sourcesMeta: payload.sources || [],
      expiresAt,
    },
  };
}
