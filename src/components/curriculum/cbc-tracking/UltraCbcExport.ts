import ExcelJS from 'exceljs';
import type { CbcTrackingAnalytics, CbcTrackingFilter } from './CbcTrackingEngine';
import { CBC_SENIOR_DATA, RUBRIC } from './KicdCurriculumCatalog';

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

function styleHeaderRow(row: ExcelJS.Row, bgHex = '1E3A8A') {
  row.height = 24;
  row.eachCell((cell) => {
    cell.font = { name: 'Calibri', size: 10.5, bold: true, color: { argb: 'FFFFFFFF' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: `FF${bgHex}` } };
    cell.alignment = { vertical: 'middle', horizontal: 'left', wrapText: true };
    cell.border = {
      top: { style: 'thin', color: { argb: 'FFCBD5E1' } },
      bottom: { style: 'medium', color: { argb: 'FF0F172A' } },
      left: { style: 'thin', color: { argb: 'FFCBD5E1' } },
      right: { style: 'thin', color: { argb: 'FFCBD5E1' } },
    };
  });
}

function styleTitleBanner(ws: ExcelJS.Worksheet, title: string, subTitle: string, colCount: number, accentHex = '0F766E') {
  ws.mergeCells(1, 1, 1, colCount);
  const r1 = ws.getRow(1);
  r1.height = 28;
  const c1 = r1.getCell(1);
  c1.value = title;
  c1.font = { name: 'Calibri', size: 13, bold: true, color: { argb: 'FFFFFFFF' } };
  c1.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: `FF${accentHex}` } };
  c1.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };

  ws.mergeCells(2, 1, 2, colCount);
  const r2 = ws.getRow(2);
  r2.height = 20;
  const c2 = r2.getCell(1);
  c2.value = subTitle;
  c2.font = { name: 'Calibri', size: 9.5, italic: true, color: { argb: 'FF334155' } };
  c2.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF1F5F9' } };
  c2.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
}

function autoFitColumns(ws: ExcelJS.Worksheet, minW = 12, maxW = 42) {
  ws.columns.forEach((col) => {
    let maxLen = minW;
    col.eachCell?.({ includeEmpty: false }, (cell) => {
      const val = String(cell.value ?? '');
      maxLen = Math.max(maxLen, Math.min(maxW, val.length + 3));
    });
    col.width = maxLen;
  });
}

export async function exportCbcTrackingExcel(params: {
  analytics: CbcTrackingAnalytics;
  filter: CbcTrackingFilter;
  schoolName?: string;
  termLabel?: string;
  selectedSubjectId?: string;
  ratings?: Record<string, string>;
}) {
  const { analytics, filter, schoolName = 'APSIMS School Portal', termLabel = 'All Terms', selectedSubjectId, ratings = {} } = params;
  const wb = new ExcelJS.Workbook();
  wb.creator = 'APSIMS KICD + MoH CBC Suite';
  wb.created = new Date();

  const subtitle = `${schoolName} • Term: ${termLabel} • Band: ${filter.gradeBand} • Pathway: ${filter.selPathway} • Exported: ${new Date().toLocaleString()}`;

  // ── SHEET 1: KICD Executive KPIs & Pathway Matrix ─────────────────────────
  const ws1 = wb.addWorksheet('1. KICD Executive KPIs', { views: [{ state: 'frozen', ySplit: 4 }] });
  styleTitleBanner(ws1, 'KENYA KICD • MoH • CBC EXECUTIVE INTELLIGENCE SUMMARY', subtitle, 5, '0F766E');
  ws1.addRow([]);
  const h1 = ws1.addRow(['KPI Metric', 'Measured Value', 'Benchmark / Target', 'Breakdown & Context', 'Regulatory Framework']);
  styleHeaderRow(h1, '1E3A8A');

  const kpiRows = [
    ['Active CBC Roll', analytics.totalStudents, 'All Active Learners', `Primary: ${analytics.tierCounts.PRIMARY} | JSS: ${analytics.tierCounts.JSS} | Senior: ${analytics.tierCounts.SENIOR}`, 'MoE CBC 2-6-3-3-3'],
    ['EE + ME Mastery Rate', `${analytics.masteryPct}%`, '>= 75% Target', `EE: ${analytics.eeCount} | ME: ${analytics.meCount} | AE: ${analytics.aeCount} | BE: ${analytics.beCount}`, 'KNEC 4-Tier Scale'],
    ['KNEC Mean Rubric Index', `${analytics.rubricIndexScore} / 4.00`, '>= 2.80 / 4.00', `${analytics.totalAssessments} total Learning Outcome observations`, 'KNEC CBA / SBA'],
    ['KICD 7 Core Competencies Avg', `${analytics.avgCompetencyPct}%`, '80.0% BECF Target', `${analytics.competencies.filter(c => c.achievedPct >= 80).length}/7 competencies at or above target`, 'KICD BECF 2017'],
    ['KICD Subject Alignment Coverage', `${analytics.avgKicdCoveragePct}%`, '>= 70% MoE Minimum', `${analytics.totalLessonPlans} lesson plans | ${analytics.totalSchemes} schemes of work`, 'KICD Curriculum Audit'],
    ['MoH Health & Wellness Alerts', analytics.mohFlaggedLearnersCount, '100% Triaged', `${analytics.mohAllergyCount} allergies (${analytics.mohSevereAllergyCount} severe) | ${analytics.mohClinicVisitsCount} clinic visits`, 'MoH Kenya School Health'],
    ['JSS / KPSEA / SBA Portfolio', analytics.sbaScoresCount + analytics.jssMarksCount + analytics.kpseaCount, 'Full Portfolio Sync', `${analytics.sbaTasksCount} SBA tasks | ${analytics.sbaEvidenceCount} artifacts | ${analytics.jssTransitionCount} JSS transitions`, 'KNEC SBA & KJSEA'],
    ['BE Remedial & Intervention Queue', analytics.beStudentsQueue.length, '0 Unresolved', `${analytics.beCount} BE rubrics | ${analytics.openFlagsCount} open flags | ${analytics.teacherNotes.length} notes`, 'KICD Inclusive Ed / SNE'],
  ];
  kpiRows.forEach((r, idx) => {
    const row = ws1.addRow(r);
    row.eachCell((c) => {
      c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: idx % 2 === 0 ? 'FFFFFFFF' : 'FFF8FAFC' } };
      c.font = { name: 'Calibri', size: 10 };
    });
  });

  ws1.addRow([]);
  const ph = ws1.addRow(['Senior Pathway', 'Student Count', 'Subjects', 'Rubric Obs.', 'EE+ME Mastery %']);
  styleHeaderRow(ph, '0369A1');
  analytics.pathwayStats.forEach((pw) => {
    ws1.addRow([pw.label, pw.studentCount, pw.subjectCount, pw.assessedCount, `${pw.masteryPct}%`]);
  });
  autoFitColumns(ws1, 16, 48);

  // ── SHEET 2: Learner 360° CBC & MoH Roster ───────────────────────────────
  const ws2 = wb.addWorksheet('2. Learner 360 Roster', { views: [{ state: 'frozen', ySplit: 4 }] });
  styleTitleBanner(ws2, 'LEARNER 360° CBC RUBRIC, PATHWAY & MoH HEALTH ROSTER', subtitle, 13, '1D4ED8');
  ws2.addRow([]);
  const h2 = ws2.addRow([
    'Adm No', 'Learner Name', 'Grade / Form', 'CBC Tier', 'Stream', 'Senior Pathway',
    'Dominant Rubric', 'EE', 'ME', 'AE', 'BE', 'Mastery %', 'MoH Health & Allergy Status',
  ]);
  styleHeaderRow(h2, '1E3A8A');

  analytics.learnerProfiles.forEach((lp, idx) => {
    const row = ws2.addRow([
      lp.admissionNumber,
      lp.fullName,
      lp.formName,
      lp.gradeBand,
      lp.streamName,
      lp.pathway,
      lp.dominantRubric,
      lp.ee,
      lp.me,
      lp.ae,
      lp.be,
      `${lp.masteryPct}%`,
      `${lp.healthStatus}${lp.allergyCount > 0 ? ` — ${lp.allergySummary}` : ''}`,
    ]);
    const domColor = lp.dominantRubric !== 'N/A' ? RUBRIC[lp.dominantRubric].color.replace('#', 'FF') : 'FF64748B';
    row.getCell(7).font = { bold: true, color: { argb: domColor } };
    if (lp.be > 0 || lp.hasMedicalAlert) {
      row.getCell(13).font = { bold: true, color: { argb: 'FFB91C1C' } };
    }
    row.eachCell((c) => {
      if (!c.fill) {
        c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: idx % 2 === 0 ? 'FFFFFFFF' : 'FFF8FAFC' } };
      }
    });
  });
  autoFitColumns(ws2, 11, 38);

  // ── SHEET 3: KICD 7 Core Competencies, Values & PCIs ─────────────────────
  const ws3 = wb.addWorksheet('3. KICD Competencies & Values', { views: [{ state: 'frozen', ySplit: 4 }] });
  styleTitleBanner(ws3, 'KICD 7 CORE COMPETENCIES, 8 NATIONAL VALUES & PCI AUDIT', subtitle, 8, '6D28D9');
  ws3.addRow([]);
  const h3 = ws3.addRow(['Code', 'KICD Core Competency', 'KICD Ref', 'Achieved %', 'BECF Target %', 'Delta', 'EE + ME', 'Linked Subjects']);
  styleHeaderRow(h3, '5B21B6');
  analytics.competencies.forEach((cc) => {
    ws3.addRow([cc.code, cc.name, cc.kicdRef, `${cc.achievedPct}%`, `${cc.targetPct}%`, `${cc.deltaToTarget >= 0 ? '+' : ''}${cc.deltaToTarget}%`, cc.eeCount + cc.meCount, cc.linkedSubjects.join(', ')]);
  });

  ws3.addRow([]);
  const hv = ws3.addRow(['Value Code', 'Kenya Constitution / KICD National Value', 'Domain', 'Measured Score %', '', '', '', '']);
  styleHeaderRow(hv, '0F766E');
  analytics.nationalValuesStats.forEach((nv) => {
    ws3.addRow([nv.code, nv.name, nv.domain, `${nv.scorePct}%`]);
  });

  ws3.addRow([]);
  const hp = ws3.addRow(['PCI Code', 'Pertinent & Contemporary Issue (PCI)', 'School Action Focus', 'Coverage %', '', '', '', '']);
  styleHeaderRow(hp, '0369A1');
  analytics.pciCoverageStats.forEach((pci) => {
    ws3.addRow([pci.kicdCode, pci.name, pci.focus, `${pci.coveragePct}%`]);
  });
  autoFitColumns(ws3, 12, 46);

  // ── SHEET 4: KICD Alignment, Lesson Plans & Active Subject LO Outcomes ────
  const ws4 = wb.addWorksheet('4. KICD Alignment & LOs', { views: [{ state: 'frozen', ySplit: 4 }] });
  styleTitleBanner(ws4, 'KICD SUBJECT ALIGNMENT, SCHEMES, LESSON PLANS & OUTCOMES', subtitle, 8, '047857');
  ws4.addRow([]);
  const h4 = ws4.addRow(['Code', 'Subject Name', 'Pathway', 'Alignment Logs', 'Avg Coverage %', 'Lesson Plans', 'Schemes', 'Status']);
  styleHeaderRow(h4, '065F46');
  analytics.kicdSubjectCoverages.forEach((sc) => {
    ws4.addRow([
      sc.subjectCode,
      sc.subjectName,
      sc.pathway,
      sc.alignmentLogsCount,
      `${sc.avgCoveragePct}%`,
      sc.lessonPlansCount,
      sc.schemesCount,
      sc.kicdCompliant ? 'KICD Compliant' : 'Monitor / Log',
    ]);
  });

  const activeSubj = CBC_SENIOR_DATA.subjects.find((s) => s.id === selectedSubjectId) || CBC_SENIOR_DATA.subjects[0];
  if (activeSubj) {
    ws4.addRow([]);
    const hs = ws4.addRow(['Active Subject', activeSubj.name, 'Strand', 'Sub-Strand', 'Learning Outcome (KICD)', 'EE', 'ME', 'AE / BE']);
    styleHeaderRow(hs, '1E3A8A');
    activeSubj.strands.forEach((st) => {
      st.sub_strands.forEach((ss) => {
        ss.outcomes.forEach((oc, oIdx) => {
          let ee = 0, me = 0, aeBe = 0;
          analytics.filteredStudents.forEach((s: any) => {
            const k = `${s.id}-${activeSubj.id}-${st.id}-${ss.id}-${oIdx}`;
            const val = ratings[k];
            if (val === 'EE') ee++;
            else if (val === 'ME') me++;
            else if (val === 'AE' || val === 'BE') aeBe++;
          });
          ws4.addRow([activeSubj.code, activeSubj.name, st.name, ss.name, oc, ee, me, aeBe]);
        });
      });
    });
  }
  autoFitColumns(ws4, 12, 48);

  // ── SHEET 5: MoH Health, Clinic, BE Intervention & SBA Summary ────────────
  const ws5 = wb.addWorksheet('5. MoH Health & BE Watch', { views: [{ state: 'frozen', ySplit: 4 }] });
  styleTitleBanner(ws5, 'MoH LEARNER HEALTH WATCH, SNE / BE REMEDIAL & SBA PORTFOLIO', subtitle, 9, 'B91C1C');
  ws5.addRow([]);
  const h5 = ws5.addRow([
    'Adm No', 'Learner Name', 'Grade', 'Pathway', 'BE Count', 'Open Flags', 'MoH Health Status', 'Allergies / Chronic Notes', 'Clinic Visits',
  ]);
  styleHeaderRow(h5, '991B1B');
  analytics.beStudentsQueue.forEach((lp) => {
    ws5.addRow([
      lp.admissionNumber,
      lp.fullName,
      lp.formName,
      lp.pathway,
      lp.be,
      lp.interventionFlagCount,
      lp.healthStatus,
      lp.allergySummary,
      lp.clinicVisitCount,
    ]);
  });
  autoFitColumns(ws5, 12, 42);

  const buf = await wb.xlsx.writeBuffer();
  const stamp = new Date().toISOString().slice(0, 10);
  triggerDownload(
    new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }),
    `APSIMS_KICD_MoH_CBC_Report_${stamp}.xlsx`
  );
}

export function exportCbcTrackingCsv(analytics: CbcTrackingAnalytics) {
  const headers = [
    'Admission Number',
    'Learner Name',
    'Grade',
    'CBC Tier',
    'Stream',
    'Pathway',
    'Dominant Rubric',
    'EE',
    'ME',
    'AE',
    'BE',
    'Mastery %',
    'MoH Health Status',
    'Allergies',
    'Clinic Visits',
    'Intervention Flags',
  ];
  const esc = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const lines = [
    headers.map(esc).join(','),
    ...analytics.learnerProfiles.map((lp) =>
      [
        lp.admissionNumber,
        lp.fullName,
        lp.formName,
        lp.gradeBand,
        lp.streamName,
        lp.pathway,
        lp.dominantRubric,
        lp.ee,
        lp.me,
        lp.ae,
        lp.be,
        `${lp.masteryPct}%`,
        lp.healthStatus,
        lp.allergySummary,
        lp.clinicVisitCount,
        lp.interventionFlagCount,
      ]
        .map(esc)
        .join(',')
    ),
  ];
  const stamp = new Date().toISOString().slice(0, 10);
  triggerDownload(
    new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' }),
    `APSIMS_KICD_MoH_CBC_Roster_${stamp}.csv`
  );
}
