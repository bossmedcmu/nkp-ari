import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import AboutSection from './components/AboutSection.jsx';
import ChartsSection from './components/ChartsSection.jsx';
import DailyLogSection from './components/DailyLogSection.jsx';
import DeepAnalyticsSection from './components/DeepAnalyticsSection.jsx';
import FilterBar from './components/FilterBar.jsx';
import InsightsSection from './components/InsightsSection.jsx';
import LoginPage from './components/LoginPage.jsx';
import MeawSangMascot from './components/MeawSangMascot.jsx';
import Navbar from './components/Navbar.jsx';
import OverviewSection from './components/OverviewSection.jsx';
import PrintReportPortal from './components/PrintReportPortal.jsx';
import TimeReportSection from './components/TimeReportSection.jsx';
import {
  clearCachedDataset,
  createEmptyDataset,
  fetchAndStoreLiveDataset,
  getRemainingCacheMinutes,
  loadInitialDataset,
} from './services/sheetService.js';
import { computeAnalytics, extractFiscalYears } from './utils/analyticsEngine.js';
import { clearSession, getActiveSession } from './utils/authCrypto.js';
import { buildDailyCsv, buildMonthlyCsv, downloadCsvFile } from './utils/csvExporter.js';
import { loadMeawSangPrefs, saveMeawSangPrefs } from './utils/meawSangBrain.js';
import { DAILY_THEMES, getBangkokDayOfWeek } from './utils/thaiTime.js';

const COLOR_MODE_KEY = 'nkp_ari_color_mode';
const THEME_PREF_KEY = 'nkp_ari_theme_pref';

const TABS = [
  { id: 'overview', label: 'ภาพรวมคลินิก ARI', icon: 'bi-speedometer2' },
  { id: 'charts', label: 'กราฟวิเคราะห์', icon: 'bi-bar-chart-line-fill' },
  { id: 'deep', label: 'วิเคราะห์เชิงลึก 6 มิติ', icon: 'bi-compass-fill' },
  { id: 'daily', label: 'ทะเบียนรายวัน', icon: 'bi-table' },
  { id: 'time', label: 'สรุปรายช่วงเวลา', icon: 'bi-calendar3' },
  { id: 'insights', label: 'สรุปบทวิเคราะห์', icon: 'bi-stars' },
  { id: 'about', label: 'เกี่ยวกับระบบ', icon: 'bi-info-circle-fill' },
];

export default function App() {
  const [session, setSession] = useState(() => getActiveSession());
  const [dataset, setDataset] = useState(() => loadInitialDataset());
  const [activeTab, setActiveTab] = useState('overview');
  const [selectedFiscalYear, setSelectedFiscalYear] = useState('ALL');
  const [selectedQuarter, setSelectedQuarter] = useState('ALL');
  const [selectedMonth, setSelectedMonth] = useState('ALL');
  const [dateStart, setDateStart] = useState('');
  const [dateEnd, setDateEnd] = useState('');
  const [eventFilter, setEventFilter] = useState('ALL');
  const [selectedDayDetail, setSelectedDayDetail] = useState(null);
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncNotice, setSyncNotice] = useState(null);
  const [isPrintOpen, setIsPrintOpen] = useState(false);
  const [remainingMinutes, setRemainingMinutes] = useState(() =>
    getRemainingCacheMinutes(dataset.expiresAt)
  );

  const [colorMode, setColorMode] = useState(() => {
    try {
      return localStorage.getItem(COLOR_MODE_KEY) || 'light';
    } catch {
      return 'light';
    }
  });

  const [themePreference, setThemePreference] = useState(() => {
    try {
      return localStorage.getItem(THEME_PREF_KEY) || 'ocean';
    } catch {
      return 'ocean';
    }
  });

  const [meawPrefs, setMeawPrefs] = useState(() => loadMeawSangPrefs());

  const initialSyncTriggeredRef = useRef(false);
  const syncRequestSeqRef = useRef(0);

  const bangkokDayIndex = useMemo(() => getBangkokDayOfWeek(new Date()), []);
  const todayThemeInfo = DAILY_THEMES[bangkokDayIndex] || DAILY_THEMES[5];

  const fiscalYears = useMemo(
    () => extractFiscalYears(dataset.dailyRecords),
    [dataset.dailyRecords]
  );

  const printInitialFilters = useMemo(
    () => ({
      fiscalYear: selectedFiscalYear,
      quarter: selectedQuarter,
      month: selectedMonth,
      dateStart,
      dateEnd,
      eventFilter,
    }),
    [selectedFiscalYear, selectedQuarter, selectedMonth, dateStart, dateEnd, eventFilter]
  );

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (selectedQuarter !== 'ALL') count += 1;
    if (selectedMonth !== 'ALL') count += 1;
    if (dateStart) count += 1;
    if (dateEnd) count += 1;
    if (eventFilter !== 'ALL') count += 1;
    return count;
  }, [selectedQuarter, selectedMonth, dateStart, dateEnd, eventFilter]);

  const analytics = useMemo(() => {
    return computeAnalytics(dataset.dailyRecords, {
      fiscalYear: selectedFiscalYear,
      quarter: selectedQuarter,
      month: selectedMonth,
      dateStart,
      dateEnd,
      eventFilter,
    });
  }, [
    dataset.dailyRecords,
    selectedFiscalYear,
    selectedQuarter,
    selectedMonth,
    dateStart,
    dateEnd,
    eventFilter,
  ]);

  // A notice that repeats the banner already on screen reads as "the button did
  // nothing". Every attempt carries the Bangkok time it was tried.
  const attemptTimeLabel = () =>
    new Date().toLocaleTimeString('th-TH', {
      timeZone: 'Asia/Bangkok',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });

  const handleSyncNow = useCallback(async () => {
    const reqId = ++syncRequestSeqRef.current;
    setIsSyncing(true);
    setSyncNotice(null);
    try {
      const res = await fetchAndStoreLiveDataset();
      if (reqId !== syncRequestSeqRef.current || !getActiveSession()) {
        clearCachedDataset();
        return;
      }
      if (res.ok && res.dataset) {
        setDataset(res.dataset);
        setRemainingMinutes(getRemainingCacheMinutes(res.dataset.expiresAt));
        setSyncNotice({
          type: 'success',
          text: `ดึงข้อมูลคลินิก ARI ล่าสุดเรียบร้อยแล้ว (${res.dataset.lastUpdatedLabel}) — ข้อมูลชั่วคราวจะถูกล้างอัตโนมัติใน 60 นาที`,
        });
      } else if (res.notConfigured) {
        setSyncNotice({
          type: 'warning',
          text: `${res.message} — ลองอีกครั้งเมื่อ ${attemptTimeLabel()}`,
        });
      }
    } catch (err) {
      if (reqId !== syncRequestSeqRef.current || !getActiveSession()) return;
      setSyncNotice({
        type: 'danger',
        text: `${err?.message || 'เกิดข้อผิดพลาดระหว่างดึงข้อมูล กรุณาลองใหม่อีกครั้ง'} (${attemptTimeLabel()})`,
      });
    } finally {
      if (reqId === syncRequestSeqRef.current) {
        setIsSyncing(false);
      }
    }
  }, []);

  useEffect(() => {
    const dayThemeAttr = themePreference === 'auto' ? String(bangkokDayIndex) : 'ocean';
    document.documentElement.setAttribute('data-day-theme', dayThemeAttr);
    document.documentElement.setAttribute('data-color-mode', colorMode);
    try {
      localStorage.setItem(COLOR_MODE_KEY, colorMode);
      localStorage.setItem(THEME_PREF_KEY, themePreference);
    } catch {
      // ignore
    }
  }, [colorMode, themePreference, bangkokDayIndex]);

  useEffect(() => {
    if (session && !initialSyncTriggeredRef.current) {
      initialSyncTriggeredRef.current = true;
      if (dataset.sourceType !== 'live') {
        handleSyncNow();
      }
    }
  }, [session, dataset.sourceType, handleSyncNow]);

  useEffect(() => {
    if (!session || !dataset.expiresAt) {
      setRemainingMinutes(0);
      return undefined;
    }

    setRemainingMinutes(getRemainingCacheMinutes(dataset.expiresAt));

    const timer = setInterval(() => {
      if (!getActiveSession()) {
        clearCachedDataset();
        setDataset(createEmptyDataset());
        setRemainingMinutes(0);
        clearSession();
        setSession(null);
        return;
      }
      if (Date.now() >= dataset.expiresAt) {
        clearCachedDataset();
        setDataset(createEmptyDataset());
        setRemainingMinutes(0);
        setSyncNotice({
          type: 'warning',
          text: 'ข้อมูลชั่วคราวบนเครื่องครบอายุการใช้งาน 60 นาทีและถูกล้างออกอัตโนมัติแล้ว กรุณากด "ดึงข้อมูลล่าสุด" เพื่อใช้งานต่อ',
        });
      } else {
        setRemainingMinutes(getRemainingCacheMinutes(dataset.expiresAt));
      }
    }, 30000);

    return () => clearInterval(timer);
  }, [session, dataset.expiresAt]);

  function handleResetFilters() {
    setSelectedFiscalYear('ALL');
    setSelectedQuarter('ALL');
    setSelectedMonth('ALL');
    setDateStart('');
    setDateEnd('');
    setEventFilter('ALL');
  }

  function handleExportDailyCsv() {
    const csv = buildDailyCsv(analytics.dailySeries);
    downloadCsvFile('nkp-ari-daily-report.csv', csv);
  }

  function handleExportMonthlyCsv() {
    const csv = buildMonthlyCsv(analytics.monthlySeries);
    downloadCsvFile('nkp-ari-monthly-report.csv', csv);
  }

  const handleUpdateMeawPrefs = useCallback((patch) => {
    setMeawPrefs((prev) => {
      const next = { ...prev, ...patch };
      saveMeawSangPrefs(next);
      return next;
    });
  }, []);

  function handleLogout() {
    syncRequestSeqRef.current += 1;
    initialSyncTriggeredRef.current = false;
    clearCachedDataset();
    clearSession();
    setDataset(createEmptyDataset());
    setRemainingMinutes(0);
    setSyncNotice(null);
    setSelectedDayDetail(null);
    setSession(null);
  }

  if (!session) {
    return (
      <LoginPage
        onLoginSuccess={(newSession) => {
          initialSyncTriggeredRef.current = false;
          setDataset(loadInitialDataset());
          setSession(newSession);
        }}
        colorMode={colorMode}
        onToggleColorMode={() => setColorMode((m) => (m === 'light' ? 'dark' : 'light'))}
      />
    );
  }

  return (
    <div className="min-vh-100 pb-5">
      <Navbar
        username={session.username}
        fiscalYears={fiscalYears}
        selectedFiscalYear={selectedFiscalYear}
        onChangeFiscalYear={setSelectedFiscalYear}
        lastUpdatedLabel={dataset.lastUpdatedLabel}
        sourceType={dataset.sourceType}
        remainingMinutes={remainingMinutes}
        isSyncing={isSyncing}
        onSyncNow={handleSyncNow}
        onOpenPrint={() => setIsPrintOpen(true)}
        colorMode={colorMode}
        onToggleColorMode={() => setColorMode((m) => (m === 'light' ? 'dark' : 'light'))}
        themePreference={themePreference}
        onToggleThemePreference={() =>
          setThemePreference((p) => (p === 'ocean' ? 'auto' : 'ocean'))
        }
        todayThemeInfo={todayThemeInfo}
        onLogout={handleLogout}
      />

      <main className="container-fluid px-3 px-lg-4">
        {syncNotice && (
          <div
            className={`alert alert-${syncNotice.type} alert-dismissible fade show rounded-4 shadow-sm mb-3 small`}
            role="alert"
          >
            <i className="bi bi-info-circle-fill me-2" />
            {syncNotice.text}
            <button
              type="button"
              className="btn-close"
              onClick={() => setSyncNotice(null)}
              aria-label="ปิดการแจ้งเตือน"
            />
          </div>
        )}

        <FilterBar
          selectedFiscalYear={selectedFiscalYear}
          selectedQuarter={selectedQuarter}
          onChangeQuarter={setSelectedQuarter}
          selectedMonth={selectedMonth}
          onChangeMonth={setSelectedMonth}
          dateStart={dateStart}
          onChangeDateStart={setDateStart}
          dateEnd={dateEnd}
          onChangeDateEnd={setDateEnd}
          eventFilter={eventFilter}
          onChangeEventFilter={setEventFilter}
          activeFilterCount={activeFilterCount}
          onResetFilters={handleResetFilters}
          onExportDailyCsv={handleExportDailyCsv}
          onExportMonthlyCsv={handleExportMonthlyCsv}
          filteredDaysCount={analytics.summary.operatingDays}
        />

        {/* Section Tabs */}
        <ul className="nav nav-pills nav-pills-pastel nav-pills-scroll mb-3 mb-lg-4" role="tablist">
          {TABS.map((tab) => (
            <li className="nav-item" key={tab.id} role="presentation">
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === tab.id}
                className={`nav-link ${activeTab === tab.id ? 'active' : ''}`}
                onClick={() => setActiveTab(tab.id)}
              >
                <i className={`bi ${tab.icon} me-1`} />
                {tab.label}
              </button>
            </li>
          ))}
        </ul>

        {activeTab === 'overview' && (
          <OverviewSection
            analytics={analytics}
            sourceType={dataset.sourceType}
            isSyncing={isSyncing}
            onSyncNow={handleSyncNow}
            onNavigateTab={setActiveTab}
          />
        )}

        {activeTab === 'charts' && (
          <ChartsSection
            analytics={analytics}
            colorMode={colorMode}
            totalDays={dataset.dailyRecords.length}
          />
        )}

        {activeTab === 'deep' && (
          <DeepAnalyticsSection
            analytics={analytics}
            totalDays={dataset.dailyRecords.length}
            onSelectDay={(dayRec) => {
              setSelectedDayDetail(dayRec);
              setActiveTab('daily');
            }}
          />
        )}

        {activeTab === 'daily' && (
          <DailyLogSection
            dailySeries={analytics.dailySeries}
            totalDays={dataset.dailyRecords.length}
            selectedDayDetail={selectedDayDetail}
            onSelectDay={setSelectedDayDetail}
            onExportDailyCsv={handleExportDailyCsv}
          />
        )}

        {activeTab === 'time' && (
          <TimeReportSection
            analytics={analytics}
            totalDays={dataset.dailyRecords.length}
            onExportMonthlyCsv={handleExportMonthlyCsv}
          />
        )}

        {activeTab === 'insights' && (
          <InsightsSection analytics={analytics} totalDays={dataset.dailyRecords.length} />
        )}

        {activeTab === 'about' && <AboutSection />}
      </main>

      {isPrintOpen && (
        <PrintReportPortal
          dailyRecords={dataset.dailyRecords}
          fiscalYears={fiscalYears}
          initialFilters={printInitialFilters}
          onClose={() => setIsPrintOpen(false)}
        />
      )}

      <MeawSangMascot
        analytics={analytics}
        sourceType={dataset.sourceType}
        isSyncing={isSyncing}
        remainingMinutes={remainingMinutes}
        activeFilterCount={activeFilterCount}
        prefs={meawPrefs}
        onUpdatePrefs={handleUpdateMeawPrefs}
        onOpenPrint={() => setIsPrintOpen(true)}
        onSyncNow={handleSyncNow}
        onToggleColorMode={() => setColorMode((m) => (m === 'light' ? 'dark' : 'light'))}
        onToggleThemePreference={() =>
          setThemePreference((p) => (p === 'ocean' ? 'auto' : 'ocean'))
        }
        onNavigateTab={setActiveTab}
        onResetFilters={handleResetFilters}
        onExportCsv={handleExportDailyCsv}
      />
    </div>
  );
}
