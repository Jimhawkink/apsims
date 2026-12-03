import ExcelJS from 'exceljs';
import type { CbcAnalyticsDashboardData, CbcAnalyticsFilter } from './CbcAnalyticsDbEngine';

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
  row.eachCell((cell) => {
    cell.font = { name: 'Calibri', size: 10.5, bold: true, color: { argb: 'FFFFFFFF' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: `FF${bgHex}` } };
    cell.alignment = { vertical: 'middle', horizontal: 'left', wrapText: true };
  });
}

function autoFit(ws: ExcelJS.Worksheet) {
  ws.columns.forEach((col) => {
    let maxW = 12;
    col.eachCell?.({ includeEmpty: false }, (c) => {
      maxW = Math.max(maxW, Math.min(44, String(c.value ?? '').length + 3));
    });
    col.width = maxW;
  });
}

export async function exportCbcAnalyticsExcel(params: {
  data: CbcAnalyticsDashboardData;
  filter: CbcAnalyticsFilter;
  schoolName: string;
  termLabel: string;
}) {
  const { data, filter, schoolName, termLabel } = params;
  const wb = new ExcelJS.Workbook();
  wb.creator = 'APSIMS Ultra CBC Analytics';
  wb.created = new Date();

  const subtitle = `${schoolName} • Term: ${termLabel} • Tier: ${filter.gradeBand} • Pathway: ${filter.selPathway} • Exported: ${new Date().toLocaleString()}`;

  // Sheet 1: Executive KPIs & Statistical Summary
  const ws1 = wb.addWorksheet('1. Executive CBC KPIs', { views: [{ state: 'frozen', ySplit: 4 }] });
  styleBanner(ws1, 'KENYA MoE / KICD CBC ANALYTICS EXECUTIVE SUMMARY', subtitle, 4, '1E3A8A');
  ws1.addRow([]);
  styleHead(ws1.addRow(['Analytics Metric', 'Measured Value', 'Benchmark / Context', 'Framework']), '1E40AF');
  [
    ['Active CBC Roll', data.totalStudents, 'Filtered Learners', 'MoE CBC 2-6-3-3-3'],
    ['Total Rubric Observations', data.totalObs, `EE ${data.ee} | ME ${data.me} | AE ${data.ae} | BE ${data.be}`, 'Fused 6 DB Tables'],
    ['EE + ME Mastery Rate', `${data.masteryPct}%`, `Excellence (EE): ${data.statisticalSummary.excellenceRatePct}%`, 'KNEC 4-Tier Standard'],
    ['Mean Rubric Index', `${data.meanRubricPts} / 4.00`, `Std Dev: ±${data.statisticalSummary.stdDevPts} | Z-Outliers: ${data.statisticalSummary.zOutliersCount}`, 'Psychometric Index'],
    ['OLS Class Progression Slope', `${data.statisticalSummary.olsSlope >= 0 ? '+' : ''}${data.statisticalSummary.olsSlope}%`, `Inter-Class Range: ${data.statisticalSummary.interClassRange}%`, 'Linear Regression'],
    ['Attendance × Mastery Correlation', `r = ${data.statisticalSummary.pearsonAttMastery}`, 'Pearson correlation coefficient', 'Behavioural Link'],
    ['KICD 7 Core Competencies Avg', `${data.avgCompetencyPct}%`, 'BECF 80.0% Target', 'KICD BECF'],
    ['KICD Syllabus Alignment', `${data.kicdCoveragePct}%`, `${data.lessonPlansCount} plans | ${data.schemesCount} schemes`, 'KICD Curriculum'],
    ['MoH Health & Wellness Alerts', data.mohFlaggedLearnersCount, `${data.mohAllergiesCount} allergies | ${data.mohClinicVisitsCount} clinic visits`, 'MoH School Health'],
  ].forEach((r) => ws1.addRow(r));
  autoFit(ws1);

  // Sheet 2: Class, Stream & Gender Parity
  const ws2 = wb.addWorksheet('2. Class & Parity Matrix', { views: [{ state: 'frozen', ySplit: 4 }] });
  styleBanner(ws2, 'CLASS, STREAM & GENDER PARITY ANALYTICS', subtitle, 9, '0F766E');
  ws2.addRow([]);
  styleHead(ws2.addRow(['Class / Form', 'Learners', 'Obs.', 'EE', 'ME', 'AE', 'BE', 'EE+ME %', 'Mean (4.0)']), '047857');
  data.classRows.forEach((c) => ws2.addRow([c.formName, c.studentsCount, c.obsCount, c.ee, c.me, c.ae, c.be, `${c.masteryPct}%`, c.meanPts]));
  ws2.addRow([]);
  styleHead(ws2.addRow(['Stream', 'Learners', 'Obs.', 'EE', 'ME', 'AE', 'BE', 'EE+ME %', 'Mean (4.0)']), '0369A1');
  data.streamParityRows.forEach((s) => ws2.addRow([s.streamName, s.studentsCount, s.obsCount, s.ee, s.me, s.ae, s.be, `${s.masteryPct}%`, s.meanPts]));
  ws2.addRow([]);
  styleHead(ws2.addRow(['Gender Equity Cohort', 'Learners', 'Obs.', 'EE+ME %', 'Mean (4.0)', 'BE Count', '', '', '']), '6D28D9');
  data.genderEquityRows.forEach((g) => ws2.addRow([g.gender, g.studentsCount, g.obsCount, `${g.masteryPct}%`, g.meanPts, g.beCount]));
  autoFit(ws2);

  // Sheet 3: Learner 360 CBC Roster
  const ws3 = wb.addWorksheet('3. Learner 360 Roster', { views: [{ state: 'frozen', ySplit: 4 }] });
  styleBanner(ws3, 'COMPLETE LEARNER 360° CBC PERFORMANCE & WELLNESS ROSTER', subtitle, 14, '1D4ED8');
  ws3.addRow([]);
  styleHead(ws3.addRow([
    'Adm No', 'Learner Name', 'Grade', 'Stream', 'Pathway', 'Dominant', 'EE', 'ME', 'AE', 'BE', 'Mastery %', 'Mean (4.0)', 'Attend %', 'MoH Health',
  ]));
  data.learnerRows.forEach((lr) => {
    ws3.addRow([
      lr.admissionNumber, lr.fullName, lr.formName, lr.streamName, lr.pathway, lr.dominantRubric,
      lr.ee, lr.me, lr.ae, lr.be, `${lr.masteryPct}%`, lr.meanPts, `${lr.attendancePct}%`, lr.mohStatus,
    ]);
  });
  autoFit(ws3);

  // Sheet 4: KICD 7 Competencies & Learning Areas
  const ws4 = wb.addWorksheet('4. Learning Areas & KICD', { views: [{ state: 'frozen', ySplit: 4 }] });
  styleBanner(ws4, 'KENYA MoE LEARNING AREAS & KICD 7 CORE COMPETENCIES', subtitle, 7, '6D28D9');
  ws4.addRow([]);
  styleHead(ws4.addRow(['Learning Area', 'Obs.', 'EE', 'ME', 'AE', 'BE', 'EE+ME %']), '5B21B6');
  data.learningAreaRows.forEach((la) => ws4.addRow([la.area, la.total, la.ee, la.me, la.ae, la.be, `${la.masteryPct}%`]));
  ws4.addRow([]);
  styleHead(ws4.addRow(['Code', 'Core Competency', 'KICD Ref', 'Achieved %', 'Target %', 'Delta', 'EE+ME Obs']), '0369A1');
  data.competencies.forEach((cc) => ws4.addRow([cc.code, cc.name, cc.kicdRef, `${cc.achievedPct}%`, `${cc.targetPct}%`, `${cc.delta}%`, cc.eePlusMe]));
  autoFit(ws4);

  // Sheet 5: Teacher Effectiveness Parity & Pathways
  const ws5 = wb.addWorksheet('5. Teachers & Pathways', { views: [{ state: 'frozen', ySplit: 4 }] });
  styleBanner(ws5, 'TEACHER EFFECTIVENESS PARITY & SENIOR PATHWAY TRACKING', subtitle, 7, '0D9488');
  ws5.addRow([]);
  styleHead(ws5.addRow(['Teacher Name', 'Assigned Subjects', 'Obs.', 'EE %', 'EE+ME %', 'BE %', 'Mean (4.0)']), '0F766E');
  data.teacherParityRows.forEach((t) => ws5.addRow([t.teacherName, t.subjectNames, t.obsCount, `${t.eePct}%`, `${t.masteryPct}%`, `${t.bePct}%`, t.meanPts]));
  ws5.addRow([]);
  styleHead(ws5.addRow(['Senior Pathway', 'Full Track Label', 'Learners', 'Obs.', 'Mastery %', 'Mean (4.0)', '']), '1E40AF');
  data.pathwayBreakdown.forEach((p) => ws5.addRow([p.pathway, p.label, p.students, p.obs, `${p.masteryPct}%`, p.meanPts]));
  autoFit(ws5);

  // Sheet 6: BE Remedial & Database Tables Audit
  const ws6 = wb.addWorksheet('6. BE Watch & DB Tables', { views: [{ state: 'frozen', ySplit: 4 }] });
  styleBanner(ws6, 'BE REMEDIAL INTERVENTIONS, MoH WATCH & LIVE DB AUDIT', subtitle, 8, 'B91C1C');
  ws6.addRow([]);
  styleHead(ws6.addRow(['Adm No', 'Learner Name', 'Grade', 'BE Obs.', 'Mastery %', 'MoH Status', 'Flags', 'Notes']), '991B1B');
  data.beRemedialQueue.forEach((b) => ws6.addRow([b.admissionNumber, b.fullName, b.formName, b.be, `${b.masteryPct}%`, b.mohStatus, b.flagCount, b.noteCount]));
  ws6.addRow([]);
  styleHead(ws6.addRow(['Database Table', 'Description', 'Domain', 'Live Rows', '', '', '', '']), '1E3A8A');
  data.connectedTables.forEach((tb) => ws6.addRow([tb.table, tb.label, tb.domain, tb.count]));
  autoFit(ws6);

  const buf = await wb.xlsx.writeBuffer();
  triggerDownload(
    new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }),
    `APSIMS_Ultra_CBC_Analytics_${new Date().toISOString().slice(0, 10)}.xlsx`
  );
}

export function exportCbcAnalyticsCsv(data: CbcAnalyticsDashboardData) {
  const esc = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const head = [
    'Admission Number', 'Learner Name', 'Grade', 'Stream', 'Pathway', 'Dominant Rubric',
    'EE', 'ME', 'AE', 'BE', 'Mastery %', 'Mean (4.0)', 'Attendance %', 'SBA Count', 'MoH Status',
  ];
  const lines = [
    head.map(esc).join(','),
    ...data.learnerRows.map((l) =>
      [
        l.admissionNumber, l.fullName, l.formName, l.streamName, l.pathway, l.dominantRubric,
        l.ee, l.me, l.ae, l.be, `${l.masteryPct}%`, l.meanPts, `${l.attendancePct}%`, l.sbaCount, l.mohStatus,
      ]
        .map(esc)
        .join(',')
    ),
  ];
  triggerDownload(
    new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' }),
    `APSIMS_CBC_Analytics_Roster_${new Date().toISOString().slice(0, 10)}.csv`
  );
}
