import ExcelJS from 'exceljs';
import {
  calcPct,
  scoreToCbcRubric,
  scoreToKnecGrade,
  type DashboardSchoolInfo,
  type StudentDefaulterRow,
} from './dashboard-types';

const PAL = {
  navy: 'FF071E4E',
  emerald: 'FF047857',
  blue: 'FF1D4ED8',
  indigo: 'FF4338CA',
  amber: 'FFB45309',
  rose: 'FFBE123C',
  pearl: 'FFF4F8FF',
  stripe: 'FFF8FAFC',
  white: 'FFFFFFFF',
  border: 'FFE2E8F0',
};

function addBanner(ws: ExcelJS.Worksheet, school: DashboardSchoolInfo, title: string, span: number) {
  ws.mergeCells(1, 1, 1, span);
  const c1 = ws.getCell(1, 1);
  c1.value = (school.school_name || 'APSIMS EXECUTIVE SCHOOL MANAGEMENT').toUpperCase();
  c1.font = { name: 'Calibri', size: 15, bold: true, color: { argb: PAL.white } };
  c1.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: PAL.navy } };
  c1.alignment = { horizontal: 'center', vertical: 'middle' };
  ws.getRow(1).height = 28;

  ws.mergeCells(2, 1, 2, span);
  const c2 = ws.getCell(2, 1);
  const meta = [
    school.motto ? `"${school.motto}"` : null,
    school.registration_number ? `MoE: ${school.registration_number}` : null,
    school.knec_code ? `KNEC: ${school.knec_code}` : null,
    school.county ? `County: ${school.county}` : null,
  ]
    .filter(Boolean)
    .join('  |  ');
  c2.value = meta || 'APSIMS World-Leading National School Analytics Suite';
  c2.font = { name: 'Calibri', size: 10, italic: true, color: { argb: 'FFE2E8F0' } };
  c2.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: PAL.blue } };
  c2.alignment = { horizontal: 'center', vertical: 'middle' };
  ws.getRow(2).height = 20;

  ws.mergeCells(3, 1, 3, span);
  const c3 = ws.getCell(3, 1);
  c3.value = `${title}  —  Generated ${new Date().toLocaleString('en-KE')}`;
  c3.font = { name: 'Calibri', size: 10.5, bold: true, color: { argb: PAL.navy } };
  c3.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: PAL.pearl } };
  c3.alignment = { horizontal: 'center', vertical: 'middle' };
  ws.getRow(3).height = 21;
}

function styleTableHeaders(row: ExcelJS.Row, headers: string[], bg = PAL.emerald) {
  headers.forEach((h, i) => {
    const c = row.getCell(i + 1);
    c.value = h;
    c.font = { name: 'Calibri', size: 10, bold: true, color: { argb: PAL.white } };
    c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: bg } };
    c.alignment = { horizontal: 'center', vertical: 'middle' };
    c.border = {
      top: { style: 'thin', color: { argb: PAL.border } },
      bottom: { style: 'medium', color: { argb: PAL.navy } },
    };
  });
  row.height = 23;
}

export async function exportExecutiveBoardPackExcel(params: {
  school: DashboardSchoolInfo;
  termName: string;
  year: number;
  metrics: {
    activeStudents: number;
    maleCount: number;
    femaleCount: number;
    newEnrollments: number;
    totalStaff: number;
    teachingStaff: number;
    feesCollected: number;
    feesExpected: number;
    feesDue: number;
    todayFees: number;
    otherIncome: number;
    approvedExpenses: number;
    attRate: number;
    attPresent: number;
    attAbsent: number;
    attLate: number;
    meanScore: number;
    healthScore: number;
    openInterventions: number;
    disciplineCount: number;
  };
  formPerf: Array<{ form: string; avg: number; count: number }>;
  subjectPerf: Array<{ name: string; avg: number; count: number }>;
  monthlyFees: Array<{ month: string; fees: number; expenses: number }>;
  defaulters: StudentDefaulterRow[];
  recentPayments: Array<{ studentName: string; method: string; date: string; amount: number }>;
}) {
  const wb = new ExcelJS.Workbook();
  wb.creator = 'APSIMS Executive Intelligence';
  wb.created = new Date();

  const { school, termName, year, metrics } = params;

  // ══ SHEET 1: EXECUTIVE SUMMARY ══════════════════════════════════════════════
  const ws1 = wb.addWorksheet('1. Executive Brief', {
    pageSetup: { orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0 },
  });
  addBanner(ws1, school, `BOARD OF MANAGEMENT EXECUTIVE BRIEF (${termName} ${year})`, 4);
  styleTableHeaders(ws1.getRow(5), ['Institutional Pillar', 'Primary KPI Metric', 'Live Telemetry Value', 'Benchmark / Status']);

  const collRate = calcPct(metrics.feesCollected, metrics.feesExpected);
  const netPos = metrics.feesCollected + metrics.otherIncome - metrics.approvedExpenses;
  const knecProj = scoreToKnecGrade(metrics.meanScore);
  const cbcProj = scoreToCbcRubric(metrics.meanScore);

  const summaryRows: Array<[string, string, string | number, string]> = [
    ['Enrollment & Parity', 'Active Students Enrolled', metrics.activeStudents, `${metrics.maleCount} Boys · ${metrics.femaleCount} Girls`],
    ['Enrollment & Parity', 'New Admissions (YTD)', metrics.newEnrollments, `Academic Year ${year}`],
    ['Staffing & Capacity', 'Active Teaching & Admin Staff', metrics.totalStaff, `${metrics.teachingStaff} Teachers · Ratio 1:${metrics.totalStaff ? (metrics.activeStudents / metrics.totalStaff).toFixed(1) : '0'}`],
    ['Financial Pulse', 'Total Expected Fees Target', metrics.feesExpected, 'KES Annual/Term Expectation'],
    ['Financial Pulse', 'Total Fees Collected', metrics.feesCollected, `${collRate}% Collection Rate`],
    ['Financial Pulse', 'Outstanding Fee Arrears', metrics.feesDue, `${params.defaulters.length} Students With Balance`],
    ['Financial Pulse', 'Today Cash & M-Pesa Inflow', metrics.todayFees, 'Same-Day Settlement'],
    ['Financial Pulse', 'Approved Expenditure', metrics.approvedExpenses, 'Year-To-Date Spend'],
    ['Financial Pulse', 'Net Treasury Position', netPos, netPos >= 0 ? 'SURPLUS POSITION' : 'DEFICIT WATCH'],
    ['Attendance Telemetry', 'Campus Attendance Rate Today', `${metrics.attRate}%`, `${metrics.attPresent} Present · ${metrics.attAbsent} Absent · ${metrics.attLate} Late`],
    ['8-4-4 & CBC Academics', 'School Mean Proficiency', `${metrics.meanScore}%`, `KNEC ${knecProj.grade} (${knecProj.points} pts) · CBC ${cbcProj.code}`],
    ['Governance & Risk', 'Composite Institutional Health', `${metrics.healthScore}%`, metrics.healthScore >= 75 ? 'EXCELLENT STANDING' : 'MONITORED'],
    ['Governance & Risk', 'CBC Open Interventions / Discipline', `${metrics.openInterventions} Flags / ${metrics.disciplineCount} Cases`, 'Requires HOD / Deputy Review'],
  ];

  summaryRows.forEach((r, idx) => {
    const row = ws1.getRow(6 + idx);
    r.forEach((val, ci) => {
      const cell = row.getCell(ci + 1);
      cell.value = val;
      cell.font = { name: 'Calibri', size: 10.5, bold: ci === 2 };
      if (typeof val === 'number' && r[0] === 'Financial Pulse') {
        cell.numFmt = '"KES "#,##0';
      }
      if (idx % 2 === 1) {
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: PAL.stripe } };
      }
    });
  });
  ws1.getColumn(1).width = 24;
  ws1.getColumn(2).width = 36;
  ws1.getColumn(3).width = 26;
  ws1.getColumn(4).width = 38;

  // ══ SHEET 2: ACADEMIC & CBC PERFORMANCE ═════════════════════════════════════
  const ws2 = wb.addWorksheet('2. Academics & CBC', {
    views: [{ state: 'frozen', ySplit: 5 }],
  });
  addBanner(ws2, school, 'DUAL 8-4-4 & CBC ACADEMIC RANKING MATRIX', 5);
  styleTableHeaders(ws2.getRow(5), ['Scope / Level', 'Class or Subject Name', 'Marks Logged', 'Mean Score (%)', 'KNEC Grade & CBC Rubric'], PAL.blue);

  let rowIdx2 = 6;
  params.formPerf.forEach((f) => {
    const k = scoreToKnecGrade(f.avg);
    const c = scoreToCbcRubric(f.avg);
    const r = ws2.getRow(rowIdx2++);
    r.values = ['Form / Grade Level', f.form, f.count, `${f.avg}%`, `${k.grade} (${k.points} pts) · CBC ${c.code}`];
  });
  params.subjectPerf.forEach((s) => {
    const k = scoreToKnecGrade(s.avg);
    const c = scoreToCbcRubric(s.avg);
    const r = ws2.getRow(rowIdx2++);
    r.values = ['Subject Area', s.name, s.count, `${s.avg}%`, `${k.grade} (${k.points} pts) · CBC ${c.code}`];
  });
  [20, 32, 16, 18, 32].forEach((w, i) => { ws2.getColumn(i + 1).width = w; });

  // ══ SHEET 3: FEE DEFAULTERS WATCHLIST ═══════════════════════════════════════
  const ws3 = wb.addWorksheet('3. Fee Arrears Watchlist', {
    views: [{ state: 'frozen', ySplit: 5 }],
  });
  addBanner(ws3, school, 'PRIORITY STUDENT FEE ARREARS & RECOVERY REGISTER', 7);
  styleTableHeaders(ws3.getRow(5), ['#', 'Adm No', 'Student Full Name', 'Class / Form', 'Guardian Phone', 'Expected (KES)', 'Arrears Balance (KES)'], PAL.rose);

  params.defaulters.slice(0, 200).forEach((d, idx) => {
    const r = ws3.getRow(6 + idx);
    r.values = [idx + 1, d.admNo, d.name, d.formName, d.phone || '—', d.expected, d.balance];
    r.getCell(6).numFmt = '"KES "#,##0';
    r.getCell(7).numFmt = '"KES "#,##0';
    r.getCell(7).font = { name: 'Calibri', bold: true, color: { argb: PAL.rose } };
  });
  [8, 16, 30, 18, 18, 18, 22].forEach((w, i) => { ws3.getColumn(i + 1).width = w; });

  // ══ SHEET 4: 12-MONTH CASHFLOW ══════════════════════════════════════════════
  const ws4 = wb.addWorksheet('4. 12M Cashflow Trend', {
    views: [{ state: 'frozen', ySplit: 5 }],
  });
  addBanner(ws4, school, '12-MONTH TREASURY INFLOW VS EXPENDITURE TREND', 4);
  styleTableHeaders(ws4.getRow(5), ['Month', 'Fee Collections (KES)', 'Approved Expenses (KES)', 'Net Cashflow (KES)'], PAL.indigo);

  params.monthlyFees.forEach((m, idx) => {
    const r = ws4.getRow(6 + idx);
    r.values = [m.month, m.fees, m.expenses, m.fees - m.expenses];
    [2, 3, 4].forEach((ci) => { r.getCell(ci).numFmt = '"KES "#,##0'; });
  });
  [18, 24, 24, 24].forEach((w, i) => { ws4.getColumn(i + 1).width = w; });

  // ══ SHEET 5: RECENT COLLECTIONS LEDGER ══════════════════════════════════════
  const ws5 = wb.addWorksheet('5. Recent Fee Receipts', {
    views: [{ state: 'frozen', ySplit: 5 }],
  });
  addBanner(ws5, school, 'RECENT FEE COLLECTION TRANSACTIONS', 4);
  styleTableHeaders(ws5.getRow(5), ['Date', 'Student Name', 'Payment Method', 'Amount Paid (KES)'], PAL.emerald);

  params.recentPayments.slice(0, 100).forEach((p, idx) => {
    const r = ws5.getRow(6 + idx);
    r.values = [p.date, p.studentName, p.method, p.amount];
    r.getCell(4).numFmt = '"KES "#,##0';
  });
  [18, 34, 22, 22].forEach((w, i) => { ws5.getColumn(i + 1).width = w; });

  const buf = await wb.xlsx.writeBuffer();
  const blob = new Blob([buf], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `APSIMS_Executive_Board_Pack_${new Date().toISOString().slice(0, 10)}.xlsx`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
