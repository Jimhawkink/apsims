import ExcelJS from 'exceljs';
import type { KicdAlignmentDashboardData } from './KicdAlignmentEngine';

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

function styleBanner(ws: ExcelJS.Worksheet, title: string, sub: string, cols: number, bgHex: string) {
  ws.mergeCells(1, 1, 1, cols);
  const r1 = ws.getRow(1);
  r1.height = 28;
  r1.getCell(1).value = title;
  r1.getCell(1).font = { name: 'Calibri', size: 13, bold: true, color: { argb: 'FFFFFFFF' } };
  r1.getCell(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: `FF${bgHex}` } };
  r1.getCell(1).alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };

  ws.mergeCells(2, 1, 2, cols);
  const r2 = ws.getRow(2);
  r2.height = 19;
  r2.getCell(1).value = sub;
  r2.getCell(1).font = { name: 'Calibri', size: 9.5, italic: true, color: { argb: 'FF334155' } };
  r2.getCell(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF1F5F9' } };
  r2.getCell(1).alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
}

function styleHead(row: ExcelJS.Row, bgHex = '1E3A8A') {
  row.height = 23;
  row.eachCell((c) => {
    c.font = { name: 'Calibri', size: 10.5, bold: true, color: { argb: 'FFFFFFFF' } };
    c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: `FF${bgHex}` } };
    c.alignment = { vertical: 'middle', horizontal: 'left', wrapText: true };
  });
}

function autoFit(ws: ExcelJS.Worksheet) {
  ws.columns.forEach((col) => {
    let maxW = 12;
    col.eachCell?.({ includeEmpty: false }, (c) => {
      maxW = Math.max(maxW, Math.min(46, String(c.value ?? '').length + 3));
    });
    col.width = maxW;
  });
}

export async function exportKicdAlignmentExcel(params: {
  data: KicdAlignmentDashboardData;
  schoolName: string;
  termLabel: string;
}) {
  const { data, schoolName, termLabel } = params;
  const wb = new ExcelJS.Workbook();
  wb.creator = 'APSIMS KICD Curriculum Alignment Suite';
  wb.created = new Date();
  const sub = `${schoolName} • Term: ${termLabel} • Exported: ${new Date().toLocaleString()}`;

  // Sheet 1: Executive KICD Audit Summary
  const ws1 = wb.addWorksheet('1. KICD Executive Audit', { views: [{ state: 'frozen', ySplit: 4 }] });
  styleBanner(ws1, 'KENYA MoE / KICD CURRICULUM ALIGNMENT & COMPLIANCE AUDIT', sub, 4, '0F766E');
  ws1.addRow([]);
  styleHead(ws1.addRow(['KICD Compliance Metric', 'Measured Value', 'MoE Benchmark', 'Notes']), '1E3A8A');
  [
    ['8-4-4 Avg Syllabus Coverage', `${data.overall844Coverage}%`, '>= 70.0% Minimum', `${data.totalLogs} logged curriculum entries`],
    ['CBC KICD Competency Score', `${data.cbcAvgScore}%`, '>= 70.0% Proficiency', `${data.totalCbcObs} CBC rubric observations`],
    ['Verified Assessments Logged', data.verifiedLogsCount, '100% Verified', `Out of ${data.totalLogs} alignment records`],
    ['KICD Lesson Plans Logged', data.lessonPlansCount, 'Weekly Tracking', 'kicd_lesson_plans / school_lesson_plans'],
    ['CBC Schemes of Work', data.schemesCount, 'Termly Ready', 'cbc_schemes / school_schemes_of_work'],
    ['KICD Badges Earned', `${data.earnedBadgesCount} / ${data.badges.length}`, '5/5 Gold Compliance', data.badges.filter((b) => b.earned).map((b) => b.name).join(', ') || 'In Progress'],
  ].forEach((r) => ws1.addRow(r));
  autoFit(ws1);

  // Sheet 2: 8-4-4 Curriculum Coverage Matrix
  const ws2 = wb.addWorksheet('2. 8-4-4 Curriculum Matrix', { views: [{ state: 'frozen', ySplit: 4 }] });
  styleBanner(ws2, '8-4-4 SUBJECT & STRAND KICD SYLLABUS COVERAGE', sub, 8, '1D4ED8');
  ws2.addRow([]);
  styleHead(ws2.addRow(['Code', 'Subject Name', 'Avg Coverage %', 'Strands Covered', 'Total Strands', 'Logs', 'Lesson Plans', 'Status']));
  data.subject844Stats.forEach((s) =>
    ws2.addRow([s.code, s.name, `${s.avgPct}%`, s.strandsCovered, s.strands.length, s.totalLogs, s.lessonPlans, s.status])
  );
  autoFit(ws2);

  // Sheet 3: CBC 21-Subject KICD & Competency Alignment
  const ws3 = wb.addWorksheet('3. CBC 21 Subjects KICD', { views: [{ state: 'frozen', ySplit: 4 }] });
  styleBanner(ws3, 'SENIOR CBC 21 LEARNING AREAS & RUBRIC ALIGNMENT', sub, 10, '6D28D9');
  ws3.addRow([]);
  styleHead(ws3.addRow(['Code', 'Subject Name', 'Pathway', 'Obs.', 'EE', 'ME', 'AE', 'BE', 'KICD Score %', 'Status']), '5B21B6');
  data.cbcSubjectStats.forEach((s) =>
    ws3.addRow([s.code, s.name, s.pathway, s.totalObs, s.ee, s.me, s.ae, s.be, `${s.scorePct}%`, s.compliant ? 'Compliant' : 'Monitor'])
  );
  autoFit(ws3);

  // Sheet 4: Full Alignment Logs Ledger
  const ws4 = wb.addWorksheet('4. Alignment Logs Ledger', { views: [{ state: 'frozen', ySplit: 4 }] });
  styleBanner(ws4, 'DETAILED KICD COVERAGE LOGS (school_kicd_alignment)', sub, 8, '047857');
  ws4.addRow([]);
  styleHead(ws4.addRow(['ID', 'Subject', 'Strand', 'Topic Covered', 'KICD Ref', 'Coverage %', 'Assessment Done', 'Notes']), '065F46');
  data.filteredLogs.forEach((l: any) =>
    ws4.addRow([l.id, l.subject_code, l.strand, l.topic, l.kicd_ref || '—', `${l.coverage_pct}%`, l.assessment_done ? 'Done' : 'Pending', l.notes || ''])
  );
  autoFit(ws4);

  // Sheet 5: Competencies, PCIs & Badges
  const ws5 = wb.addWorksheet('5. Competencies & Badges', { views: [{ state: 'frozen', ySplit: 4 }] });
  styleBanner(ws5, 'KICD CORE COMPETENCIES, PCIs & COMPLIANCE BADGES', sub, 5, 'B45309');
  ws5.addRow([]);
  styleHead(ws5.addRow(['Code', 'Competency / Badge / PCI', 'Score / Criteria', 'Target', 'Status']), '92400E');
  data.competencies.forEach((c) => ws5.addRow([c.code, c.name, `${c.achievedPct}%`, `${c.targetPct}%`, c.achievedPct >= c.targetPct ? 'Met' : 'Developing']));
  data.badges.forEach((b) => ws5.addRow([b.icon, b.name, b.criteria, `${b.threshold}%`, b.earned ? 'EARNED' : 'LOCKED']));
  autoFit(ws5);

  const buf = await wb.xlsx.writeBuffer();
  triggerDownload(
    new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }),
    `APSIMS_KICD_Alignment_Audit_${new Date().toISOString().slice(0, 10)}.xlsx`
  );
}

export function exportKicdAlignmentCsv(data: KicdAlignmentDashboardData) {
  const esc = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const lines = [
    ['ID', 'Subject', 'Strand', 'Topic', 'KICD Ref', 'Coverage %', 'Verified', 'Notes'].map(esc).join(','),
    ...data.filteredLogs.map((l: any) =>
      [l.id, l.subject_code, l.strand, l.topic, l.kicd_ref || '', `${l.coverage_pct}%`, l.assessment_done ? 'Done' : 'Pending', l.notes || ''].map(esc).join(',')
    ),
  ];
  triggerDownload(
    new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' }),
    `APSIMS_KICD_Alignment_Logs_${new Date().toISOString().slice(0, 10)}.csv`
  );
}
