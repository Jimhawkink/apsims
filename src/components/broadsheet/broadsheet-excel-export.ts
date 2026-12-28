import ExcelJS from 'exceljs';
import type {
  BroadsheetSubject,
  SchoolMeta,
  StudentBroadsheetRow,
  SubjectBroadsheetStat,
} from './broadsheet-types';

const PAL = {
  navy: 'FF071E4E',
  blue: 'FF1D4ED8',
  emerald: 'FF047857',
  indigo: 'FF4338CA',
  amber: 'FFB45309',
  pearl: 'FFF4F8FF',
  stripe: 'FFF8FAFC',
  white: 'FFFFFFFF',
  border: 'FFE2E8F0',
};

function addSchoolHeader(ws: ExcelJS.Worksheet, school: SchoolMeta, title: string, span: number) {
  ws.mergeCells(1, 1, 1, span);
  const c1 = ws.getCell(1, 1);
  c1.value = (school.school_name || 'APSIMS SCHOOL BROADSHEET').toUpperCase();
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
  ]
    .filter(Boolean)
    .join('  |  ');
  c2.value = meta || 'Kenya Leading 8-4-4 & CBC Broadsheet Engine';
  c2.font = { name: 'Calibri', size: 10, italic: true, color: { argb: 'FFE2E8F0' } };
  c2.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: PAL.blue } };
  c2.alignment = { horizontal: 'center', vertical: 'middle' };
  ws.getRow(2).height = 20;

  ws.mergeCells(3, 1, 3, span);
  const c3 = ws.getCell(3, 1);
  c3.value = `${title}  |  Generated: ${new Date().toLocaleString('en-KE')}`;
  c3.font = { name: 'Calibri', size: 10.5, bold: true, color: { argb: PAL.navy } };
  c3.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: PAL.pearl } };
  c3.alignment = { horizontal: 'center', vertical: 'middle' };
  ws.getRow(3).height = 21;
}

function styleHeaders(row: ExcelJS.Row, headers: string[], bg = PAL.emerald) {
  headers.forEach((h, i) => {
    const cell = row.getCell(i + 1);
    cell.value = h;
    cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: PAL.white } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: bg } };
    cell.alignment = { horizontal: 'center', vertical: 'middle' };
  });
  row.height = 23;
}

export async function exportUltraBroadsheetExcel(params: {
  school: SchoolMeta;
  formName: string;
  streamName: string;
  termName: string;
  examType: string;
  rows: StudentBroadsheetRow[];
  subjects: BroadsheetSubject[];
  subjectStats: SubjectBroadsheetStat[];
  streamStats: Array<{ streamName: string; count: number; avg: number; grade: string }>;
  classAvg: number;
  classGrade: string;
  passRate: number;
}) {
  const wb = new ExcelJS.Workbook();
  wb.creator = 'APSIMS Ultra Broadsheet Engine';
  wb.created = new Date();

  const { school, formName, streamName, termName, examType, rows, subjects, subjectStats, streamStats, classAvg, classGrade, passRate } = params;

  // ── SHEET 1: MASTER BROADSHEET REGISTER ────────────────────────────────────
  const ws1 = wb.addWorksheet('1. Broadsheet Matrix', {
    views: [{ state: 'frozen', xSplit: 3, ySplit: 5 }],
    pageSetup: { orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0 },
  });
  const h1 = [
    'Rank',
    'Adm No',
    'Student Full Name',
    'Stream',
    'Sex',
    ...subjects.map((s) => s.subject_code || s.subject_name.slice(0, 8)),
    'Total',
    'Mean %',
    'KNEC Grd',
    'Points',
    'CBC Level',
  ];
  addSchoolHeader(ws1, school, `BROADSHEET: ${formName} ${streamName ? `(${streamName})` : ''} · ${examType} · ${termName}`, h1.length);
  styleHeaders(ws1.getRow(5), h1, PAL.navy);

  rows.forEach((r, idx) => {
    const excelRow = ws1.getRow(6 + idx);
    excelRow.values = [
      r.rank,
      r.student.admission_no || r.student.admission_number || '—',
      `${r.student.first_name} ${r.student.last_name}`,
      r.streamName || '—',
      (r.student.gender || '')[0] || '—',
      ...subjects.map((s) => {
        const item = r.subjectScores[s.id];
        return item ? `${item.score} (${item.grade})` : '—';
      }),
      r.totalScore || 0,
      Number(r.avgScore.toFixed(1)),
      r.meanGrade.grade,
      r.totalPoints || 0,
      r.cbcOverall || '—',
    ];
    if (idx % 2 === 1) {
      excelRow.eachCell((c) => {
        c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: PAL.stripe } };
      });
    }
  });

  // Summary Footer Row
  const footRow = ws1.getRow(6 + rows.length);
  footRow.values = [
    '',
    '',
    'CLASS MEAN / PASS RATE',
    `${passRate.toFixed(1)}% Pass`,
    '',
    ...subjects.map((s) => {
      const st = subjectStats.find((x) => x.subject.id === s.id);
      return st && st.avg > 0 ? `${st.avg.toFixed(1)} (${st.grade.grade})` : '—';
    }),
    '—',
    Number(classAvg.toFixed(1)),
    classGrade,
    '—',
    '—',
  ];
  footRow.eachCell((c) => {
    c.font = { name: 'Calibri', size: 10, bold: true, color: { argb: PAL.navy } };
    c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: PAL.pearl } };
  });

  ws1.columns.forEach((c, idx) => {
    c.width = idx === 2 ? 26 : idx <= 4 ? 12 : 13;
  });

  // ── SHEET 2: SUBJECT ANALYSIS ──────────────────────────────────────────────
  const ws2 = wb.addWorksheet('2. Subject Analysis', { views: [{ state: 'frozen', ySplit: 5 }] });
  const h2 = ['Rank', 'Subject Code', 'Subject Name', 'Sat', 'Mean (%)', 'Mean Grade', 'Highest', 'Lowest', 'Pass Count', 'Pass Rate %'];
  addSchoolHeader(ws2, school, `SUBJECT PERFORMANCE ANALYSIS — ${formName} (${examType})`, h2.length);
  styleHeaders(ws2.getRow(5), h2, PAL.blue);

  [...subjectStats]
    .sort((a, b) => b.avg - a.avg)
    .forEach((ss, idx) => {
      const r = ws2.getRow(6 + idx);
      r.values = [
        idx + 1,
        ss.subject.subject_code || '—',
        ss.subject.subject_name,
        ss.total,
        Number(ss.avg.toFixed(1)),
        ss.grade.grade,
        ss.highest,
        ss.lowest,
        ss.passes,
        Number(ss.passRate.toFixed(1)),
      ];
    });
  [8, 15, 28, 10, 12, 13, 12, 12, 12, 14].forEach((w, i) => {
    ws2.getColumn(i + 1).width = w;
  });

  // ── SHEET 3: STREAM COMPARISON ─────────────────────────────────────────────
  const ws3 = wb.addWorksheet('3. Stream Ranking');
  const h3 = ['Rank', 'Stream Name', 'Candidates', 'Stream Mean (%)', 'Mean Grade'];
  addSchoolHeader(ws3, school, `STREAM BATTLE & COMPARISON — ${formName}`, h3.length);
  styleHeaders(ws3.getRow(5), h3, PAL.indigo);

  [...streamStats]
    .sort((a, b) => b.avg - a.avg)
    .forEach((st, idx) => {
      ws3.getRow(6 + idx).values = [idx + 1, st.streamName, st.count, Number(st.avg.toFixed(1)), st.grade];
    });
  [10, 24, 15, 18, 15].forEach((w, i) => {
    ws3.getColumn(i + 1).width = w;
  });

  // ── SHEET 4: MISSING MARKS AUDIT ───────────────────────────────────────────
  const ws4 = wb.addWorksheet('4. Missing Marks Audit');
  const h4 = ['Adm No', 'Student Full Name', 'Stream', 'Subjects Sat', 'Missing Subjects List'];
  addSchoolHeader(ws4, school, `EXAM ATTENDANCE & MISSING MARKS AUDIT — ${formName}`, h4.length);
  styleHeaders(ws4.getRow(5), h4, PAL.amber);

  let auditIdx = 6;
  rows.forEach((r) => {
    const missing = subjects.filter((s) => !r.subjectScores[s.id]).map((s) => s.subject_code || s.subject_name);
    if (missing.length > 0) {
      ws4.getRow(auditIdx++).values = [
        r.student.admission_no || r.student.admission_number || '—',
        `${r.student.first_name} ${r.student.last_name}`,
        r.streamName || '—',
        r.subjectCount,
        missing.join(', '),
      ];
    }
  });
  [14, 28, 14, 14, 52].forEach((w, i) => {
    ws4.getColumn(i + 1).width = w;
  });

  const buf = await wb.xlsx.writeBuffer();
  const blob = new Blob([buf], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `APSIMS_Ultra_Broadsheet_${formName.replace(/\s+/g, '_')}_${examType.replace(/\s+/g, '_')}.xlsx`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
