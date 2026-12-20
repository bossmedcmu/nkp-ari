import React from 'react';
import {
  ArcElement,
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  Filler,
  Legend,
  LineElement,
  LinearScale,
  PointElement,
  Tooltip,
} from 'chart.js';
import { Bar, Doughnut, Line } from 'react-chartjs-2';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Tooltip,
  Legend,
  Filler
);

export default function ChartsSection({ analytics, colorMode, totalDays = 0 }) {
  const { dailySeries, monthlySeries, referralBreakdown, workloadPatterns, summary } = analytics;

  if (summary.operatingDays === 0) {
    return (
      <div className="pastel-card p-4 text-center text-muted-theme">
        {totalDays === 0
          ? 'ยังไม่มีข้อมูลในระบบ — กด "ดึงข้อมูลล่าสุด" เพื่อโหลดจากชีตคลินิก ARI'
          : 'ไม่มีข้อมูลในช่วงเวลาที่เลือก — ลองขยายช่วงวันที่หรือล้างตัวกรอง'}
      </div>
    );
  }

  const textColor = colorMode === 'dark' ? '#e0f2fe' : '#164e63';
  const gridColor = colorMode === 'dark' ? 'rgba(56, 189, 248, 0.14)' : 'rgba(8, 145, 178, 0.12)';

  const commonOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        labels: { color: textColor, font: { family: 'Noto Sans Thai, sans-serif' } },
      },
    },
    scales: {
      x: {
        ticks: { color: textColor, maxRotation: 45 },
        grid: { color: gridColor },
      },
      y: {
        beginAtZero: true,
        ticks: { color: textColor },
        grid: { color: gridColor },
      },
    },
  };

  // 1. Daily Patients + 7-Day Moving Average
  const dailyTrendData = {
    labels: dailySeries.map((d) => d.dateLabelShort),
    datasets: [
      {
        type: 'bar',
        label: 'ยอดผู้ป่วยรายวัน',
        data: dailySeries.map((d) => d.patients),
        backgroundColor: 'rgba(34, 211, 238, 0.45)',
        borderColor: '#0891b2',
        borderWidth: 1,
        borderRadius: 4,
      },
      {
        type: 'line',
        label: 'ค่าเฉลี่ยเคลื่อนที่ 7 วัน (7-day MA)',
        data: dailySeries.map((d) => d.ma7Patients),
        borderColor: '#0284c7',
        backgroundColor: 'rgba(2, 132, 199, 0.12)',
        borderWidth: 2.5,
        pointRadius: dailySeries.length > 45 ? 0 : 2.5,
        tension: 0.35,
      },
    ],
  };

  // 2. Swab vs Swab Positive & Positivity Rate
  const swabChartData = {
    labels: dailySeries.map((d) => d.dateLabelShort),
    datasets: [
      {
        type: 'bar',
        label: 'ส่งตรวจ Swab',
        data: dailySeries.map((d) => d.swab),
        backgroundColor: 'rgba(8, 145, 178, 0.35)',
        borderRadius: 4,
        yAxisID: 'y',
      },
      {
        type: 'bar',
        label: 'Triage (Swab Positive)',
        data: dailySeries.map((d) => d.swabPositive),
        backgroundColor: 'rgba(220, 38, 38, 0.72)',
        borderRadius: 4,
        yAxisID: 'y',
      },
      {
        type: 'line',
        label: 'Positivity Rate (%)',
        data: dailySeries.map((d) => d.swabPositivityRate),
        borderColor: '#f59e0b',
        borderWidth: 2,
        pointRadius: dailySeries.length > 45 ? 0 : 2.5,
        tension: 0.3,
        yAxisID: 'y1',
      },
    ],
  };

  const swabChartOptions = {
    ...commonOptions,
    scales: {
      x: commonOptions.scales.x,
      y: {
        ...commonOptions.scales.y,
        position: 'left',
        title: { display: true, text: 'จำนวน (ราย)', color: textColor },
      },
      y1: {
        beginAtZero: true,
        max: 100,
        position: 'right',
        grid: { drawOnChartArea: false },
        ticks: { color: textColor, callback: (v) => `${v}%` },
        title: { display: true, text: 'Positivity (%)', color: textColor },
      },
    },
  };

  // 3. Monthly Referral Mix Stacked Bar
  const monthlyReferralData = {
    labels: monthlySeries.map((m) => m.monthLabel),
    datasets: [
      {
        label: 'ส่ง ER',
        data: monthlySeries.map((m) => m.referEr),
        backgroundColor: '#dc2626',
        borderRadius: 4,
      },
      {
        label: 'Consult Med',
        data: monthlySeries.map((m) => m.consultMed),
        backgroundColor: '#0891b2',
        borderRadius: 4,
      },
      {
        label: 'Consult ENT',
        data: monthlySeries.map((m) => m.consultEnt),
        backgroundColor: '#0d9488',
        borderRadius: 4,
      },
      {
        label: 'PCU13 / อื่นๆ',
        data: monthlySeries.map((m) => m.referPcu13),
        backgroundColor: '#38bdf8',
        borderRadius: 4,
      },
    ],
  };

  const stackedBarOptions = {
    ...commonOptions,
    scales: {
      x: { ...commonOptions.scales.x, stacked: true },
      y: { ...commonOptions.scales.y, stacked: true },
    },
  };

  // 4. Referral Share Doughnut
  const referralDoughnutData = {
    labels: referralBreakdown.map((r) => r.shortLabel),
    datasets: [
      {
        data: referralBreakdown.map((r) => r.count),
        backgroundColor: referralBreakdown.map((r) => r.color),
        borderWidth: 2,
        borderColor: colorMode === 'dark' ? '#12263f' : '#ffffff',
      },
    ],
  };

  // 5. Day-of-week Workload
  const dowData = {
    labels: workloadPatterns.byDayOfWeek.map((d) => d.shortLabel),
    datasets: [
      {
        label: 'ยอดผู้ป่วยเฉลี่ย/วัน',
        data: workloadPatterns.byDayOfWeek.map((d) => d.avgPatients),
        backgroundColor: '#0891b2',
        borderRadius: 6,
      },
      {
        label: 'ส่งตรวจ Swab เฉลี่ย/วัน',
        data: workloadPatterns.byDayOfWeek.map((d) => d.avgSwab),
        backgroundColor: '#22d3ee',
        borderRadius: 6,
      },
    ],
  };

  // 6. Monthly CXR, Lab & TB Screening
  const monthlyDiagnosticData = {
    labels: monthlySeries.map((m) => m.monthLabel),
    datasets: [
      {
        label: 'CXR',
        data: monthlySeries.map((m) => m.cxr),
        borderColor: '#0891b2',
        backgroundColor: 'rgba(8, 145, 178, 0.14)',
        fill: true,
        tension: 0.3,
      },
      {
        label: 'ส่งตรวจ Lab',
        data: monthlySeries.map((m) => m.lab),
        borderColor: '#059669',
        backgroundColor: 'rgba(5, 150, 105, 0.12)',
        fill: true,
        tension: 0.3,
      },
      {
        label: 'คัดกรอง TB',
        data: monthlySeries.map((m) => m.tbScreened),
        borderColor: '#0284c7',
        borderDash: [5, 4],
        tension: 0.3,
      },
    ],
  };

  return (
    <div className="row g-3 g-lg-4">
      {analytics.forecast?.band && (
        <div className="col-12">
          <div className="pastel-card p-3 p-md-4">
            <h2 className="h6 fw-bold font-display mb-2">
              <i className="bi bi-calendar-week me-2 text-accent" />
              ช่วงคาดหมาย 7 วันข้างหน้า
            </h2>
            <div className="table-responsive">
              <table className="table table-sm table-pastel align-middle mb-0">
                <thead>
                  <tr>
                    <th>วัน</th>
                    <th className="text-end">คาดว่า</th>
                    <th className="text-end">ช่วง</th>
                  </tr>
                </thead>
                <tbody>
                  {analytics.forecast.band.map((d) => (
                    <tr key={d.dayOffset}>
                      <td>
                        {d.dayLabel} (+{d.dayOffset})
                      </td>
                      <td className="text-end tabular-nums">
                        {d.expected === null ? '—' : d.expected}
                      </td>
                      <td className="text-end tabular-nums">
                        {d.low === null ? '—' : `${d.low}–${d.high}`}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="small text-muted-theme mt-2 mb-0">
              คาดจากค่าเฉลี่ยของผู้ป่วยวันนั้นของสัปดาห์ บวก/ลบ 1.5 เท่าของส่วนเบี่ยงเบน — ไม่ใช่การพยากรณ์โรค
            </p>
          </div>
        </div>
      )}
      <div className="col-12">
        <div className="pastel-card p-3 p-md-4">
          <div className="mb-3">
            <h2 className="h6 fw-bold font-display mb-0">
              <i className="bi bi-graph-up-arrow me-2 text-accent" />
              แนวโน้มยอดผู้ป่วยรายวันและค่าเฉลี่ยเคลื่อนที่ 7 วัน (7-Day Moving Average)
            </h2>
            <small className="text-muted-theme">
              ช่วยแยกแยะแนวโน้มจริงจากการผันผวนรายวัน
            </small>
          </div>
          <div className="chart-box-lg">
            <Bar data={dailyTrendData} options={commonOptions} />
          </div>
        </div>
      </div>

      <div className="col-12">
        <div className="pastel-card p-3 p-md-4">
          <div className="mb-3">
            <h2 className="h6 fw-bold font-display mb-0">
              <i className="bi bi-virus me-2 text-accent" />
              การเฝ้าระวังผลตรวจ Swab และอัตราผลบวก (Swab Positivity %) รายวัน
            </h2>
            <small className="text-muted-theme">
              เปรียบเทียบปริมาณการส่งตรวจ Swab, ยอด Triage ผลบวก และเปอร์เซ็นต์ความชุกของเชื้อ
            </small>
          </div>
          <div className="chart-box-lg">
            <Bar data={swabChartData} options={swabChartOptions} />
          </div>
        </div>
      </div>

      <div className="col-lg-8">
        <div className="pastel-card p-3 p-md-4 h-100">
          <div className="mb-3">
            <h2 className="h6 fw-bold font-display mb-0">
              <i className="bi bi-bar-chart-steps me-2 text-accent" />
              แนวโน้มการส่งต่อและ Consult รายเดือน
            </h2>
            <small className="text-muted-theme">จำแนก ER, Consult Med, Consult ENT และ PCU13</small>
          </div>
          <div className="chart-box-md">
            <Bar data={monthlyReferralData} options={stackedBarOptions} />
          </div>
        </div>
      </div>

      <div className="col-lg-4">
        <div className="pastel-card p-3 p-md-4 h-100">
          <div className="mb-3">
            <h2 className="h6 fw-bold font-display mb-0">
              <i className="bi bi-pie-chart-fill me-2 text-accent" />
              สัดส่วนปลายทางส่งต่อรวม
            </h2>
            <small className="text-muted-theme">รวม {summary.totalReferrals.toLocaleString()} ราย</small>
          </div>
          <div className="chart-box-md">
            <Doughnut
              data={referralDoughnutData}
              options={{
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                  legend: {
                    position: 'bottom',
                    labels: { color: textColor, font: { family: 'Noto Sans Thai, sans-serif' } },
                  },
                },
              }}
            />
          </div>
        </div>
      </div>

      <div className="col-lg-6">
        <div className="pastel-card p-3 p-md-4 h-100">
          <div className="mb-3">
            <h2 className="h6 fw-bold font-display mb-0">
              <i className="bi bi-calendar-week-fill me-2 text-accent" />
              ภาระงานเฉลี่ยตามวันในสัปดาห์ (จันทร์ – อาทิตย์)
            </h2>
            <small className="text-muted-theme">ใช้ประกอบการวางแผนอัตรากำลังและเวชภัณฑ์</small>
          </div>
          <div className="chart-box-md">
            <Bar data={dowData} options={commonOptions} />
          </div>
        </div>
      </div>

      <div className="col-lg-6">
        <div className="pastel-card p-3 p-md-4 h-100">
          <div className="mb-3">
            <h2 className="h6 fw-bold font-display mb-0">
              <i className="bi bi-clipboard2-pulse-fill me-2 text-accent" />
              แนวโน้มการส่งตรวจ CXR, Lab และคัดกรอง TB รายเดือน
            </h2>
            <small className="text-muted-theme">ติดตามปริมาณการตรวจสนับสนุนการวินิจฉัย</small>
          </div>
          <div className="chart-box-md">
            <Line data={monthlyDiagnosticData} options={commonOptions} />
          </div>
        </div>
      </div>
    </div>
  );
}
