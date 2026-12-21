'use client';

import type {
  Classroom,
  Entry,
  Form,
  Period,
  RemedialProgram,
  Requirement,
  SchoolDetailsMeta,
  Stream,
  Subject,
  Teacher,
} from './timetable-types';
import { DAYS, ALL_DAYS, DAY_SHORT, getEntryBlockSpan } from './timetable-colors';
import { detectCurriculumType } from './timetable-generator';

export interface UltraExcelExportPayload {
  term: string;
  year: number;
  includeSaturday: boolean;
  periods: Period[];
  entries: Entry[];
  forms: Form[];
  streams: Stream[];
  subjects: Subject[];
  teachers: Teacher[];
  requirements: Requirement[];
  classrooms: Classroom[];
  remedialPrograms?: RemedialProgram[];
  schoolDetails?: SchoolDetailsMeta | null;
  getTName: (id: number | null) => string;
  getSName: (id: number | null) => string;
  getCName: (fid: number, sid: number) => string;
  getFName?: (fid: number) => string;
}

const EXCEL_PALETTE = [
  { bg: 'FFDBEAFE', fg: 'FF1E3A8A' },
  { bg: 'FFDCFCE7', fg: 'FF14532D' },
  { bg: 'FFFEF3C7', fg: 'FF78350F' },
  { bg: 'FFFCE7F3', fg: 'FF831843' },
  { bg: 'FFE0E7FF', fg: 'FF312E81' },
  { bg: 'FFD1FAE5', fg: 'FF064E3B' },
  { bg: 'FFEDE9FE', fg: 'FF4C1D95' },
  { bg: 'FFFFEDD5', fg: 'FF7C2D12' },
  { bg: 'FFCFFAFE', fg: 'FF164E63' },
  { bg: 'FFF3E8FF', fg: 'FF581C87' },
  { bg: 'FFE0F2FE', fg: 'FF0C4A6E' },
  { bg: 'FFFEE2E2', fg: 'FF7F1D1D' },
];

function getExcelSubjectColors(subjectId: number | null, subjects: Subject[]) {
  if (!subjectId) return { bg: 'FFF8FAFC', fg: 'FF64748B' };
  const idx = subjects.findIndex((s) => s.id === subjectId);
  const safe = idx >= 0 ? idx : Math.abs(subjectId);
  return EXCEL_PALETTE[safe % EXCEL_PALETTE.length];
}

function addSchoolBanner(
  ws: any,
  colCount: number,
  sheetTitle: string,
  subtitle: string,
  schoolDetails?: SchoolDetailsMeta | null,
  bannerHex = 'FF0B2545'
) {
  const schoolName = (schoolDetails?.school_name || 'APSIMS ULTRA KENYA SCHOOL').toUpperCase();
  const motto = schoolDetails?.school_motto || schoolDetails?.motto || 'Excellence in CBC & 8-4-4 Education';
  const regLine = [
    schoolDetails?.knec_code ? `KNEC: ${schoolDetails.knec_code}` : null,
    schoolDetails?.registration_number ? `MoE Reg: ${schoolDetails.registration_number}` : null,
    schoolDetails?.county ? `County: ${schoolDetails.county}` : null,
  ]
    .filter(Boolean)
    .join('  •  ');

  const safeCols = Math.max(4, colCount);
  ws.mergeCells(1, 1, 1, safeCols);
  const r1 = ws.getCell(1, 1);
  r1.value = `${schoolName}  —  ${sheetTitle}`;
  r1.font = { name: 'Calibri', size: 15, bold: true, color: { argb: 'FFFFFFFF' } };
  r1.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: bannerHex } };
  r1.alignment = { horizontal: 'center', vertical: 'middle' };
  ws.getRow(1).height = 30;

  ws.mergeCells(2, 1, 2, safeCols);
  const r2 = ws.getCell(2, 1);
  r2.value = `${subtitle}${regLine ? `   |   ${regLine}` : ''}   |   "${motto}"`;
  r2.font = { name: 'Calibri', size: 10, italic: true, color: { argb: 'FFE0F2FE' } };
  r2.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF133B5C' } };
  r2.alignment = { horizontal: 'center', vertical: 'middle' };
  ws.getRow(2).height = 21;

  ws.mergeCells(3, 1, 3, safeCols);
  const r3 = ws.getCell(3, 1);
  r3.value = `Generated via APSIMS Ultra Timetable Engine v3.0 • ${new Date().toLocaleString('en-KE')}`;
  r3.font = { name: 'Calibri', size: 9, color: { argb: 'FF475569' } };
  r3.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF1F5F9' } };
  r3.alignment = { horizontal: 'center', vertical: 'middle' };
  ws.getRow(3).height = 17;
}

function triggerDownload(buffer: ArrayBuffer, filename: string) {
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

const THIN_BORDER = {
  top: { style: 'thin', color: { argb: 'FFCBD5E1' } },
  left: { style: 'thin', color: { argb: 'FFCBD5E1' } },
  bottom: { style: 'thin', color: { argb: 'FFCBD5E1' } },
  right: { style: 'thin', color: { argb: 'FFCBD5E1' } },
} as const;

export async function exportUltraTimetableWorkbook(payload: UltraExcelExportPayload): Promise<string> {
  const ExcelJS = (await import('exceljs')).default;
  const wb = new ExcelJS.Workbook();
  wb.creator = 'APSIMS Ultra Timetable Engine';
  wb.created = new Date();

  const days = payload.includeSaturday ? [...ALL_DAYS] : [...DAYS];
  const sortedPeriods = [...payload.periods].sort((a, b) => a.period_number - b.period_number);
  const schedulablePeriods = sortedPeriods.filter(
    (p) => p.period_type === 'lesson' || p.period_type === 'remedial' || p.period_type === 'prep'
  );
  const formsSorted = [...payload.forms].sort((a, b) => (a.form_level || a.id) - (b.form_level || b.id));

  // Build list of active class combinations from requirements + entries + forms*streams
  const classPairs: { form: Form; stream: Stream; label: string; track: 'CBC' | '844' }[] = [];
  const seenClass = new Set<string>();
  const addClassPair = (fid: number, sid: number) => {
    const k = `${fid}__${sid}`;
    if (seenClass.has(k)) return;
    const f = formsSorted.find((x) => x.id === fid);
    const s = payload.streams.find((x) => x.id === sid);
    if (!f || !s) return;
    seenClass.add(k);
    classPairs.push({
      form: f,
      stream: s,
      label: `${f.form_name} ${s.stream_name}`,
      track: detectCurriculumType(f),
    });
  };
  payload.entries.forEach((e) => addClassPair(e.form_id, e.stream_id));
  payload.requirements.forEach((r) => addClassPair(r.form_id, r.stream_id));
  formsSorted.forEach((f) => payload.streams.forEach((s) => addClassPair(f.id, s.id)));

  // ═══════════════════════════════════════════════════════════════════════════
  // SHEET 1: MASTER WEEKLY BROADSHEET (ALL CLASSES × DAYS × PERIODS)
  // ═══════════════════════════════════════════════════════════════════════════
  const ws1 = wb.addWorksheet('1. Master Broadsheet', {
    views: [{ state: 'frozen', xSplit: 3, ySplit: 5 }],
    pageSetup: { orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0 },
  });

  const periodCols = schedulablePeriods.length > 0 ? schedulablePeriods : sortedPeriods;
  const totalCols1 = 3 + Math.max(1, periodCols.length);
  addSchoolBanner(
    ws1,
    totalCols1,
    'MASTER WEEKLY TIMETABLE BROADSHEET (CBC & 8-4-4 + REMEDIALS)',
    `${payload.term} ${payload.year}  •  ${classPairs.length} Classes  •  ${payload.entries.length} Scheduled Slots`,
    payload.schoolDetails,
    'FF0B2545'
  );

  const headerRow1 = ws1.getRow(5);
  headerRow1.values = [
    'Day',
    'Class / Stream',
    'Curriculum',
    ...periodCols.map((p) => `${p.period_name}\n${p.start_time.slice(0, 5)}-${p.end_time.slice(0, 5)}${p.period_type === 'remedial' ? ' [REM]' : ''}`),
  ];
  headerRow1.height = 34;
  headerRow1.eachCell((cell: any, colIdx: number) => {
    const p = periodCols[colIdx - 4];
    const isRem = p?.period_type === 'remedial' || p?.period_type === 'prep';
    cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: isRem ? 'FFB45309' : 'FF1E3A8A' } };
    cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
    cell.border = THIN_BORDER;
  });

  let rowIdx1 = 6;
  days.forEach((day) => {
    classPairs.forEach((cp) => {
      const r = ws1.getRow(rowIdx1);
      r.getCell(1).value = day === 'Saturday' ? 'SAT (Clinics)' : DAY_SHORT[day] || day;
      r.getCell(1).font = { bold: true, size: 10, color: { argb: day === 'Saturday' ? 'FF0F766E' : 'FF0F172A' } };
      r.getCell(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: day === 'Saturday' ? 'FFCCFBF1' : 'FFF8FAFC' } };
      r.getCell(1).alignment = { horizontal: 'center', vertical: 'middle' };

      r.getCell(2).value = cp.label;
      r.getCell(2).font = { bold: true, size: 10, color: { argb: 'FF0F172A' } };
      r.getCell(2).alignment = { horizontal: 'left', vertical: 'middle' };

      r.getCell(3).value = cp.track === 'CBC' ? 'CBC / KICD' : '8-4-4 / KCSE';
      r.getCell(3).font = { bold: true, size: 9, color: { argb: cp.track === 'CBC' ? 'FF065F46' : 'FF3730A3' } };
      r.getCell(3).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: cp.track === 'CBC' ? 'FFD1FAE5' : 'FFE0E7FF' } };
      r.getCell(3).alignment = { horizontal: 'center', vertical: 'middle' };

      periodCols.forEach((p, idx) => {
        const c = r.getCell(4 + idx);
        const entry = payload.entries.find(
          (e) =>
            e.day_of_week === day &&
            e.period_id === p.id &&
            e.form_id === cp.form.id &&
            e.stream_id === cp.stream.id
        );
        if (entry && entry.subject_id) {
          const sName = payload.getSName(entry.subject_id);
          const tName = payload.getTName(entry.teacher_id);
          const roomTag = entry.room ? `\n[${entry.room}]` : '';
          const span = getEntryBlockSpan(entry, payload.entries, payload.periods);
          const dblTag = span >= 3 ? ' (3x)' : span === 2 ? ' (2x)' : '';
          c.value = `${sName}${dblTag}\n${tName}${roomTag}`;
          const colStyle = getExcelSubjectColors(entry.subject_id, payload.subjects);
          c.font = { name: 'Calibri', size: 9, bold: true, color: { argb: colStyle.fg } };
          c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: colStyle.bg } };
        } else {
          c.value = p.period_type === 'remedial' ? 'Study / Rem' : '—';
          c.font = { name: 'Calibri', size: 9, color: { argb: 'FF94A3B8' } };
          c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFFFFF' } };
        }
        c.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
        c.border = THIN_BORDER;
      });

      [1, 2, 3].forEach((ci) => { r.getCell(ci).border = THIN_BORDER; });
      r.height = 36;
      rowIdx1++;
    });
  });

  ws1.getColumn(1).width = 14;
  ws1.getColumn(2).width = 22;
  ws1.getColumn(3).width = 14;
  for (let c = 4; c <= totalCols1; c++) ws1.getColumn(c).width = 18;

  // ═══════════════════════════════════════════════════════════════════════════
  // SHEET 2: CLASS GRIDS & CBC / 8-4-4 CURRICULUM AUDIT
  // ═══════════════════════════════════════════════════════════════════════════
  const ws2 = wb.addWorksheet('2. Class Grids & Audit', {
    views: [{ state: 'frozen', xSplit: 1, ySplit: 5 }],
    pageSetup: { orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0 },
  });
  const totalCols2 = 2 + days.length;
  addSchoolBanner(
    ws2,
    totalCols2,
    'CLASS TIMETABLE GRIDS & DUAL CURRICULUM (CBC / 8-4-4) AUDIT',
    `${payload.term} ${payload.year}  •  Includes Breaks, Assemblies, Lunch, CBC CSL & Remedial Hours`,
    payload.schoolDetails,
    'FF065F46'
  );

  let rowIdx2 = 5;
  classPairs.forEach((cp) => {
    const classEntries = payload.entries.filter(
      (e) => e.form_id === cp.form.id && e.stream_id === cp.stream.id
    );
    const classReqs = payload.requirements.filter(
      (r) => r.form_id === cp.form.id && r.stream_id === cp.stream.id
    );
    const reqTotal = classReqs.reduce((a, r) => a + r.lessons_per_week, 0);
    const pct = reqTotal > 0 ? Math.round((classEntries.length / reqTotal) * 100) : 100;

    ws2.mergeCells(rowIdx2, 1, rowIdx2, totalCols2);
    const secHeader = ws2.getCell(rowIdx2, 1);
    secHeader.value = `${cp.label}  [${cp.track === 'CBC' ? 'CBC / KICD' : '8-4-4 / KCSE'}]  —  Scheduled: ${classEntries.length}/${reqTotal || classEntries.length} lessons (${pct}%)`;
    secHeader.font = { bold: true, size: 11, color: { argb: 'FFFFFFFF' } };
    secHeader.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: cp.track === 'CBC' ? 'FF047857' : 'FF1D4ED8' } };
    secHeader.alignment = { horizontal: 'left', vertical: 'middle' };
    ws2.getRow(rowIdx2).height = 24;
    rowIdx2++;

    const tblHead = ws2.getRow(rowIdx2);
    tblHead.values = ['Period', 'Time', ...days.map((d) => d.toUpperCase())];
    tblHead.height = 22;
    tblHead.eachCell((cell: any) => {
      cell.font = { bold: true, size: 9.5, color: { argb: 'FF0F172A' } };
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE2E8F0' } };
      cell.alignment = { horizontal: 'center', vertical: 'middle' };
      cell.border = THIN_BORDER;
    });
    rowIdx2++;

    sortedPeriods.forEach((p) => {
      const pr = ws2.getRow(rowIdx2);
      pr.getCell(1).value = p.period_name;
      pr.getCell(1).font = { bold: true, size: 9.5 };
      pr.getCell(1).alignment = { horizontal: 'center', vertical: 'middle' };
      pr.getCell(1).border = THIN_BORDER;

      pr.getCell(2).value = `${p.start_time.slice(0, 5)} - ${p.end_time.slice(0, 5)}`;
      pr.getCell(2).font = { size: 9, color: { argb: 'FF475569' } };
      pr.getCell(2).alignment = { horizontal: 'center', vertical: 'middle' };
      pr.getCell(2).border = THIN_BORDER;

      const isNonLesson = ['break', 'assembly', 'lunch', 'games'].includes(p.period_type);
      days.forEach((d, di) => {
        const cell = pr.getCell(3 + di);
        if (isNonLesson) {
          cell.value = p.period_name.toUpperCase();
          cell.font = { bold: true, size: 9, color: { argb: 'FF92400E' } };
          cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFEF3C7' } };
        } else {
          const entry = classEntries.find((e) => e.day_of_week === d && e.period_id === p.id);
          if (entry && entry.subject_id) {
            const span = getEntryBlockSpan(entry, classEntries, sortedPeriods);
            const tag = span >= 3 ? ' [3x]' : span === 2 ? ' [2x]' : '';
            cell.value = `${payload.getSName(entry.subject_id)}${tag}\n${payload.getTName(entry.teacher_id)}${entry.room ? ` • ${entry.room}` : ''}`;
            const cs = getExcelSubjectColors(entry.subject_id, payload.subjects);
            cell.font = { bold: true, size: 9, color: { argb: cs.fg } };
            cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: cs.bg } };
          } else {
            cell.value = p.period_type === 'remedial' ? 'Remedial / Self Study' : 'Free';
            cell.font = { size: 8.5, color: { argb: 'FF94A3B8' } };
          }
        }
        cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
        cell.border = THIN_BORDER;
      });
      pr.height = isNonLesson ? 20 : 32;
      rowIdx2++;
    });

    rowIdx2 += 1;
  });

  ws2.getColumn(1).width = 18;
  ws2.getColumn(2).width = 14;
  for (let c = 3; c <= totalCols2; c++) ws2.getColumn(c).width = 23;

  // ═══════════════════════════════════════════════════════════════════════════
  // SHEET 3: REMEDIALS, PREP & SATURDAY CLINICS REGISTER
  // ═══════════════════════════════════════════════════════════════════════════
  const ws3 = wb.addWorksheet('3. Remedials & Prep', {
    views: [{ state: 'frozen', xSplit: 0, ySplit: 5 }],
  });
  addSchoolBanner(
    ws3,
    8,
    'REMEDIALS, DAWN/EVENING CATCH-UP, NIGHT PREP & SATURDAY CLINICS',
    `${payload.term} ${payload.year}  •  Integrated School Remedials & Timetable Intervention Slots`,
    payload.schoolDetails,
    'FFB45309'
  );

  const h3 = ws3.getRow(5);
  h3.values = ['Day', 'Slot / Time', 'Type', 'Class / Stream', 'Track', 'Subject', 'Teacher On Duty', 'Room / Venue'];
  h3.height = 24;
  h3.eachCell((cell: any) => {
    cell.font = { bold: true, size: 10, color: { argb: 'FFFFFFFF' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFB45309' } };
    cell.alignment = { horizontal: 'center', vertical: 'middle' };
    cell.border = THIN_BORDER;
  });

  const periodMap = new Map<number, Period>();
  payload.periods.forEach((p) => periodMap.set(p.id, p));
  const remedialEntries = payload.entries.filter((e) => {
    const p = periodMap.get(e.period_id);
    return e.day_of_week === 'Saturday' || p?.period_type === 'remedial' || p?.period_type === 'prep';
  });

  let r3Idx = 6;
  remedialEntries.forEach((e) => {
    const p = periodMap.get(e.period_id);
    const f = payload.forms.find((x) => x.id === e.form_id);
    const row = ws3.getRow(r3Idx++);
    row.values = [
      e.day_of_week,
      p ? `${p.period_name} (${p.start_time.slice(0, 5)}-${p.end_time.slice(0, 5)})` : `P${e.period_id}`,
      (p?.period_type || 'remedial').toUpperCase(),
      payload.getCName(e.form_id, e.stream_id),
      detectCurriculumType(f),
      payload.getSName(e.subject_id),
      payload.getTName(e.teacher_id),
      e.room || 'Homeroom',
    ];
    row.height = 22;
    row.eachCell((c: any) => {
      c.border = THIN_BORDER;
      c.alignment = { horizontal: 'center', vertical: 'middle' };
      c.font = { size: 9.5 };
    });
  });

  if (payload.remedialPrograms && payload.remedialPrograms.length > 0) {
    r3Idx += 1;
    ws3.mergeCells(r3Idx, 1, r3Idx, 8);
    const sec = ws3.getCell(r3Idx, 1);
    sec.value = `ACTIVE ACADEMIC REMEDIAL PROGRAMS (${payload.remedialPrograms.length})`;
    sec.font = { bold: true, size: 11, color: { argb: 'FFFFFFFF' } };
    sec.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F172A' } };
    ws3.getRow(r3Idx).height = 24;
    r3Idx++;

    const ph = ws3.getRow(r3Idx++);
    ph.values = ['Program Name', 'Subject', 'Target Form', 'Lead Teacher', 'Schedule Text', 'Target Score', 'Max Learners', 'Status'];
    ph.eachCell((c: any) => {
      c.font = { bold: true, size: 9.5 };
      c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE2E8F0' } };
      c.border = THIN_BORDER;
    });

    payload.remedialPrograms.forEach((prog) => {
      const f = payload.forms.find((x) => x.id === prog.form_id);
      const pr = ws3.getRow(r3Idx++);
      pr.values = [
        prog.name,
        payload.getSName(prog.subject_id),
        f ? f.form_name : 'All Forms',
        payload.getTName(prog.teacher_id),
        prog.schedule || 'Flexible',
        prog.target_score != null ? `${prog.target_score}%` : '50%+',
        prog.max_students || 'Open',
        prog.status,
      ];
      pr.eachCell((c: any) => {
        c.border = THIN_BORDER;
        c.font = { size: 9.5 };
      });
    });
  }

  [14, 24, 12, 20, 10, 22, 22, 16].forEach((w, i) => { ws3.getColumn(i + 1).width = w; });

  // ═══════════════════════════════════════════════════════════════════════════
  // SHEET 4: TSC TEACHER WORKLOAD & GAP MATRIX
  // ═══════════════════════════════════════════════════════════════════════════
  const ws4 = wb.addWorksheet('4. Teacher TSC Load', {
    views: [{ state: 'frozen', xSplit: 2, ySplit: 5 }],
  });
  addSchoolBanner(
    ws4,
    12,
    'TSC TEACHER WORKLOAD, DUAL CURRICULUM & WEEKLY SPREAD MATRIX',
    `${payload.term} ${payload.year}  •  Benchmark: 27 Lessons/Week (TSC Secondary Standard)`,
    payload.schoolDetails,
    'FF4338CA'
  );

  const h4 = ws4.getRow(5);
  h4.values = [
    '#',
    'Teacher Name',
    'TSC No.',
    'Mon',
    'Tue',
    'Wed',
    'Thu',
    'Fri',
    'Sat',
    'Total /Wk',
    'TSC % (27L)',
    'Load Status',
  ];
  h4.height = 26;
  h4.eachCell((c: any) => {
    c.font = { bold: true, size: 10, color: { argb: 'FFFFFFFF' } };
    c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF4338CA' } };
    c.alignment = { horizontal: 'center', vertical: 'middle' };
    c.border = THIN_BORDER;
  });

  payload.teachers.forEach((t, idx) => {
    const tEntries = payload.entries.filter((e) => e.teacher_id === t.id);
    const total = tEntries.length;
    const pct = Math.round((total / 27) * 100);
    const status = total === 0 ? 'Unassigned' : total > 27 ? 'Overloaded (>27)' : total >= 22 ? 'Optimal' : 'Light';
    const dCount = (d: string) => tEntries.filter((e) => e.day_of_week === d).length;

    const r = ws4.getRow(6 + idx);
    r.values = [
      idx + 1,
      `${t.first_name} ${t.last_name}`.trim(),
      t.tsc_number || '—',
      dCount('Monday'),
      dCount('Tuesday'),
      dCount('Wednesday'),
      dCount('Thursday'),
      dCount('Friday'),
      dCount('Saturday'),
      total,
      `${pct}%`,
      status,
    ];
    r.height = 21;
    r.eachCell((c: any, colIdx: number) => {
      c.border = THIN_BORDER;
      c.font = { size: 9.5, bold: colIdx === 2 || colIdx === 10 || colIdx === 12 };
      c.alignment = { horizontal: colIdx === 2 ? 'left' : 'center', vertical: 'middle' };
      if (colIdx === 12) {
        c.fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: {
            argb:
              total > 27 ? 'FFFEE2E2' : total >= 22 ? 'FFDCFCE7' : total === 0 ? 'FFF1F5F9' : 'FFFEF3C7',
          },
        };
      }
    });
  });

  [6, 26, 13, 8, 8, 8, 8, 8, 8, 11, 13, 18].forEach((w, i) => { ws4.getColumn(i + 1).width = w; });

  // ═══════════════════════════════════════════════════════════════════════════
  // SHEET 5: ROOMS & SCIENCE/ICT LABS UTILIZATION MATRIX
  // ═══════════════════════════════════════════════════════════════════════════
  const ws5 = wb.addWorksheet('5. Rooms & Labs Matrix', {
    views: [{ state: 'frozen', xSplit: 1, ySplit: 5 }],
  });
  addSchoolBanner(
    ws5,
    7,
    'FACILITIES, SCIENCE LABS & COMPUTER ROOMS UTILIZATION',
    `${payload.term} ${payload.year}  •  Tracks Room Bookings Across Regular & Remedial Sessions`,
    payload.schoolDetails,
    'FF0F766E'
  );

  const h5 = ws5.getRow(5);
  h5.values = ['Room / Lab Name', 'Code', 'Room Type', 'Capacity', 'Periods Booked', 'Utilization %', 'Classes Scheduled'];
  h5.height = 24;
  h5.eachCell((c: any) => {
    c.font = { bold: true, size: 10, color: { argb: 'FFFFFFFF' } };
    c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F766E' } };
    c.alignment = { horizontal: 'center', vertical: 'middle' };
    c.border = THIN_BORDER;
  });

  const weeklyCap = Math.max(1, periodCols.length * days.length);
  const roomRows = payload.classrooms.length
    ? payload.classrooms
    : [{ room_name: 'Homeroom Classes', room_code: 'GEN', room_type: 'classroom', capacity: 45, is_active: true }];

  roomRows.forEach((rm, idx) => {
    const rmEntries = payload.entries.filter(
      (e) => (e.room || '').trim().toLowerCase() === rm.room_name.trim().toLowerCase()
    );
    const uniqClasses = Array.from(new Set(rmEntries.map((e) => payload.getCName(e.form_id, e.stream_id))));
    const r = ws5.getRow(6 + idx);
    r.values = [
      rm.room_name,
      rm.room_code || '—',
      rm.room_type,
      rm.capacity,
      rmEntries.length,
      `${Math.round((rmEntries.length / weeklyCap) * 100)}%`,
      uniqClasses.join(', ') || 'Available / Open',
    ];
    r.height = 22;
    r.eachCell((c: any, ci: number) => {
      c.border = THIN_BORDER;
      c.font = { size: 9.5, bold: ci === 1 };
      c.alignment = { horizontal: ci === 1 || ci === 7 ? 'left' : 'center', vertical: 'middle', wrapText: true };
    });
  });

  [24, 10, 16, 11, 16, 15, 38].forEach((w, i) => { ws5.getColumn(i + 1).width = w; });

  const buf = await wb.xlsx.writeBuffer();
  const safeTerm = payload.term.replace(/\s+/g, '_');
  const fileName = `APSIMS_Ultra_Timetable_${safeTerm}_${payload.year}.xlsx`;
  triggerDownload(buf, fileName);
  return fileName;
}

export async function exportSingleGridWorkbook(
  title: string,
  subtitle: string,
  days: string[],
  periods: Period[],
  getCellEntry: (day: string, periodId: number) => { main: string; sub?: string; badge?: string; subjectId?: number | null } | null,
  subjects: Subject[],
  schoolDetails?: SchoolDetailsMeta | null
) {
  const ExcelJS = (await import('exceljs')).default;
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet('Timetable', {
    pageSetup: { orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 1 },
  });

  const sortedPeriods = [...periods].sort((a, b) => a.period_number - b.period_number);
  const totalCols = 2 + days.length;
  addSchoolBanner(ws, totalCols, title, subtitle, schoolDetails, 'FF0B2545');

  const h = ws.getRow(5);
  h.values = ['Period', 'Time', ...days.map((d) => d.toUpperCase())];
  h.height = 26;
  h.eachCell((c: any) => {
    c.font = { bold: true, size: 10, color: { argb: 'FFFFFFFF' } };
    c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E3A8A' } };
    c.alignment = { horizontal: 'center', vertical: 'middle' };
    c.border = THIN_BORDER;
  });

  sortedPeriods.forEach((p, idx) => {
    const r = ws.getRow(6 + idx);
    r.getCell(1).value = p.period_name;
    r.getCell(1).font = { bold: true, size: 10 };
    r.getCell(1).alignment = { horizontal: 'center', vertical: 'middle' };
    r.getCell(1).border = THIN_BORDER;

    r.getCell(2).value = `${p.start_time.slice(0, 5)}-${p.end_time.slice(0, 5)}`;
    r.getCell(2).font = { size: 9, color: { argb: 'FF475569' } };
    r.getCell(2).alignment = { horizontal: 'center', vertical: 'middle' };
    r.getCell(2).border = THIN_BORDER;

    const isNonLesson = ['break', 'assembly', 'lunch', 'games'].includes(p.period_type);
    days.forEach((d, di) => {
      const c = r.getCell(3 + di);
      if (isNonLesson) {
        c.value = p.period_name.toUpperCase();
        c.font = { bold: true, size: 9.5, color: { argb: 'FF92400E' } };
        c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFEF3C7' } };
      } else {
        const info = getCellEntry(d, p.id);
        if (info) {
          c.value = [info.main, info.sub, info.badge].filter(Boolean).join('\n');
          const cs = getExcelSubjectColors(info.subjectId ?? null, subjects);
          c.font = { bold: true, size: 9.5, color: { argb: cs.fg } };
          c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: cs.bg } };
        } else {
          c.value = p.period_type === 'remedial' ? 'Remedial Open' : 'Free';
          c.font = { size: 9, color: { argb: 'FF94A3B8' } };
        }
      }
      c.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
      c.border = THIN_BORDER;
    });
    r.height = isNonLesson ? 22 : 38;
  });

  ws.getColumn(1).width = 18;
  ws.getColumn(2).width = 14;
  for (let i = 3; i <= totalCols; i++) ws.getColumn(i).width = 24;

  const buf = await wb.xlsx.writeBuffer();
  const safeName = title.replace(/[^a-z0-9]+/gi, '_').replace(/^_|_$/g, '');
  triggerDownload(buf, `${safeName}.xlsx`);
}
