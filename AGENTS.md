---
trigger: always_on
description: NKP ARI Dashboard — project context capsule (L3): stack, คำสั่งตรวจรับ, เส้นทางข้อมูล, เกตความปลอดภัย และกฎเฉพาะโปรเจกต์
---

# NKP ARI Dashboard — L3 Project Capsule

> ชั้นนี้ชนะ L1/L2 เมื่อขัดกัน แต่ห้ามลดทอน security, PDPA, การซ่อนรายละเอียดระบบบน UI และหลักห้ามแต่งข้อมูล (L1 §8, L1-02 §3)
> บรรทัดอ้างอิงทั้งหมดอ่านจากโปรเจกต์นี้เมื่อ 8 ธ.ค. 2026

## โปรเจกต์
แดชบอร์ดติดตามและวิเคราะห์ผลการดำเนินงานคลินิก ARI โรงพยาบาลนครพิงค์ — 7 แท็บ, มาสคอต "เหมียวซัง", ธีมฟ้าน้ำทะเล

## คำสั่งตรวจรับ (canonical)
- `npm test` → `node --test tests/core.test.mjs` — 5 tests, ผ่านหมด (วัดเมื่อ 8 ธ.ค. 2026)
- `npm run build` → `vite build` — ผ่านใน 1.15s พร้อม warning chunk 580.74 kB > 500 kB
- `npm run dev` → `vite` สำหรับตรวจด้วยตา
- CI บังคับลำดับเดียวกัน: `.github/workflows/deploy.yml:61-65` (`npm ci` → `npm test` → `npm run build`)

## Stack
React 19 + Vite 8 (JSX ล้วน ไม่มี TypeScript), Bootstrap 5.3 + bootstrap-icons, Chart.js 4 ผ่าน react-chartjs-2 — ไม่มี backend ในโปรเจกต์

## เส้นทางข้อมูล
Google Apps Script Web App (`apps-script/Code.gs`) → fetch ด้วย `VITE_APPS_SCRIPT_URL` + `VITE_APPS_SCRIPT_API_KEY` → `src/utils/dataNormalizer.js` → state ใน `src/App.jsx`
- cache อยู่ใน sessionStorage อายุ 60 นาที (`src/services/sheetService.js:10`) ล้างเมื่อหมดอายุ/ออกจากระบบ/ปิดแท็บ
- ปีงบประมาณ พ.ศ. 1 ต.ค. – 30 ก.ย. ครอบด้วยเทสต์แล้ว (`tests/core.test.mjs:17-28`)

## การยืนยันตัวตน
- SHA-256 + salt สร้างตอน build จาก GitHub Secrets (`.github/workflows/deploy.yml:34-59`) — ห้ามฝังรหัสจริงในซอร์ส
- session 8 ชั่วโมง, ล็อกหลังพลาด 5 ครั้ง หน่วง 30 วินาที (`src/utils/authCrypto.js:8-10`), เทียบค่าแบบ timing-safe (`authCrypto.js:20`)
- ค่า `VITE_*` ถูกฝังใน bundle — ใครเปิด devtools ก็เห็น ห้ามย้ายความลับที่ต้องปกปิดจริงมาไว้ใน env ฝั่งนี้

## โครงไฟล์
- `src/App.jsx` — state หลักและรายชื่อ 7 แท็บ (`App.jsx:30-38`)
- `src/services/` — ชั้นเดียวที่แตะ network
- `src/utils/` — ตรรกะล้วน มีเทสต์ครอบ: `thaiTime`, `analyticsEngine`, `csvExporter`, `dataNormalizer`, `meawSangBrain`
- `src/components/` — UI แยกตามแท็บ + `LoginPage`, `PrintReportPortal`

## กฎเฉพาะโปรเจกต์
- เวลาไทยใช้ `src/utils/thaiTime.js` เท่านั้น ห้าม `toISOString()` หรือ `.split('T')` เพื่อตัดวันที่ (L1 §6)
- UI ห้ามแสดงชื่อไลบรารี ผู้ให้บริการ คลาวด์ path หรือ commit hash (L1-02 §1) — ตรวจด้วย grep ใน `src/components` เมื่อ 8 ธ.ค. 2026 ไม่พบชื่อเหล่านั้น
- เกต review: diff ที่แตะ auth/token/pii/patient/hn/cid ต้องผ่าน read-only review ก่อน merge (L1-02 Rule A) — โปรเจกต์นี้แสดงข้อมูลผู้ป่วยคลินิก จึงเข้าเกตเกือบทุก diff
- ห้ามใช้ข้อมูลผู้ป่วยจริงทดสอบ ให้ใช้ `tests/fixtures.mjs` (L1-02 §4)
- รหัสผ่าน/คีย์ของ Apps Script อยู่ใน Script Properties และ GitHub Secrets เท่านั้น

## กติกาตัวเลข (ล็อกเมื่อ 9 ธ.ค. 2026)

- **อัตราที่ไม่มีตัวหารเป็น `null` ไม่ใช่ 0** — `pct()` ใน `analyticsEngine.js` คืน `null` และทุกจุดที่แสดงต้องผ่าน `formatRatePct` หรือ ternary ("ไม่มีการตรวจ"/—) ห้ามใส่ `%` ตรง ๆ กับค่าที่อาจเป็น `null`; ตัวเตือน `positivityAlertLevel` คืน `'unknown'` ในกรณีนี้
- **หนึ่งวันใช้ยอดจากแถวล่าสุดตาม `ประทับเวลา`** (`dataNormalizer.js`) — ไม่บวกทุกแถว เพราะแถวซ้ำในชีตจริงคือการส่งซ้ำ/แก้ยอด ไม่ใช่หลายเวร; `rawSubmissions` เก็บทุกแถวไว้ตรวจ
- **ตัวชี้วัดที่เพิ่มในรอบนี้:** `signals.testIntensity` (disease/testing/flat), `forecast.band` (7 วัน, `null` เมื่อข้อมูล < 28 วัน), ตารางยิลด์รายเดือนในแท็บ 6 มิติ
- เทสต์ทั้งหมดอยู่ใน `tests/core.test.mjs` (14 เทสต์) — เพิ่มเติมจากนี้ต้องคงทั้งข้อที่ว่า "ไม่มีการตรวจ ≠ 0.0%" และ "วันซ้ำไม่บวกซ้ำ"

## ที่ยังไม่มี ต้องตัดสินก่อนใช้
- เลขรุ่นที่แสดงบนจอมาจาก `src/data/systemMeta.js` (`USER_CHANGELOG`, ปัจจุบัน `1.01.00`) — กติกา `x.yy.zz` ของ L1 §7 ใช้กับไฟล์นี้ ไม่ใช่ `package.json`; เลข `yy` เลื่อนเมื่อเริ่มวันที่มีการแก้โค้ดใหม่ และ `zz` เริ่มที่ `00`
- git ใช้กับ repo นี้ได้แล้วหลังตั้ง `safe.directory` (9 ธ.ค. 2026)
- ชีตจริงมี 21 คอลัมน์ ไม่ใช่ 15: 6 คอลัมน์ท้ายเป็นของค้างจากการแก้ฟอร์ม (`คอลัมน์ 11`, `คอลัมน์ 10` สองคู่, `ส่ง ER`, `ส่ง PCU13`) ว่างทุกแถว และชื่อ `ส่ง ER` ซ้ำกับคอลัมน์ที่ 7 — normalizer จับด้วยชื่อไม่ใช่ตำแหน่ง จึงไม่กระทบ แต่ห้ามพึ่งลำดับคอลัมน์
- แถวซ้ำในชีตคือการส่งซ้ำหรือแก้ยอด ไม่ใช่หลายเวร: หนึ่งวันใช้ **แถวล่าสุดตาม `ประทับเวลา`** เป็นยอดของวัน (ผู้ใช้ตัดสิน 9 ธ.ค. 2026)
