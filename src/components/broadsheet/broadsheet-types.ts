'use client';

export interface GradeEntry {
  grade: string;
  min_score: number;
  max_score: number;
  points: number;
  remarks: string;
}

export interface BroadsheetStudent {
  id: number;
  first_name: string;
  last_name: string;
  admission_no?: string;
  admission_number?: string;
  form_id: number;
  stream_id?: number;
  gender?: string;
  status: string;
}

export interface BroadsheetSubject {
  id: number;
  subject_name: string;
  subject_code?: string;
  is_active: boolean;
  teacher_id?: number;
  category?: string;
}

export interface BroadsheetMark {
  student_id: number;
  subject_id: number;
  score: number;
  term_id: number;
  exam_type: string;
}

export interface BroadsheetForm {
  id: number;
  form_name: string;
  form_level: number;
}

export interface BroadsheetStream {
  id: number;
  stream_name: string;
  form_id?: number;
}

export interface BroadsheetTerm {
  id: number;
  term_name: string;
  is_current: boolean;
}

export interface SchoolMeta {
  school_name: string;
  motto?: string;
  registration_number?: string;
  knec_code?: string;
  postal_address?: string;
  phone1?: string;
  email?: string;
  logo_url?: string;
}

export interface StudentBroadsheetRow {
  student: BroadsheetStudent;
  streamName: string;
  subjectScores: Record<number, { score: number; grade: string; points: number; cbc: 'EE' | 'ME' | 'AE' | 'BE' }>;
  totalScore: number;
  totalPoints: number;
  subjectCount: number;
  avgScore: number;
  meanPoints: number;
  meanGrade: GradeEntry;
  cbcOverall: 'EE' | 'ME' | 'AE' | 'BE' | null;
  rank: number;
}

export interface SubjectBroadsheetStat {
  subject: BroadsheetSubject;
  avg: number;
  grade: GradeEntry;
  dist: Record<string, number>;
  passes: number;
  total: number;
  highest: number;
  lowest: number;
  passRate: number;
  scores: number[];
}

export const KNEC_GRADE_ORDER = ['A', 'A-', 'B+', 'B', 'B-', 'C+', 'C', 'C-', 'D+', 'D', 'D-', 'E'] as const;

export const DEFAULT_KNEC_GRADING: GradeEntry[] = [
  { grade: 'A', min_score: 80, max_score: 100, points: 12, remarks: 'Distinction' },
  { grade: 'A-', min_score: 75, max_score: 79.99, points: 11, remarks: 'Distinction' },
  { grade: 'B+', min_score: 70, max_score: 74.99, points: 10, remarks: 'Credit' },
  { grade: 'B', min_score: 65, max_score: 69.99, points: 9, remarks: 'Credit' },
  { grade: 'B-', min_score: 60, max_score: 64.99, points: 8, remarks: 'Credit' },
  { grade: 'C+', min_score: 55, max_score: 59.99, points: 7, remarks: 'Pass' },
  { grade: 'C', min_score: 50, max_score: 54.99, points: 6, remarks: 'Pass' },
  { grade: 'C-', min_score: 45, max_score: 49.99, points: 5, remarks: 'Fair' },
  { grade: 'D+', min_score: 40, max_score: 44.99, points: 4, remarks: 'Below Avg' },
  { grade: 'D', min_score: 35, max_score: 39.99, points: 3, remarks: 'Weak' },
  { grade: 'D-', min_score: 30, max_score: 34.99, points: 2, remarks: 'Weak' },
  { grade: 'E', min_score: 0, max_score: 29.99, points: 1, remarks: 'Poor' },
];

export const GRADE_COLORS: Record<string, { bg: string; text: string; light: string }> = {
  A: { bg: '#059669', text: '#fff', light: '#d1fae5' },
  'A-': { bg: '#10b981', text: '#fff', light: '#d1fae5' },
  'B+': { bg: '#3b82f6', text: '#fff', light: '#dbeafe' },
  B: { bg: '#4f46e5', text: '#fff', light: '#e0e7ff' },
  'B-': { bg: '#7c3aed', text: '#fff', light: '#ede9fe' },
  'C+': { bg: '#ec4899', text: '#fff', light: '#fce7f3' },
  C: { bg: '#f97316', text: '#fff', light: '#ffedd5' },
  'C-': { bg: '#f59e0b', text: '#fff', light: '#fef3c7' },
  'D+': { bg: '#ef4444', text: '#fff', light: '#fee2e2' },
  D: { bg: '#dc2626', text: '#fff', light: '#fee2e2' },
  'D-': { bg: '#b91c1c', text: '#fff', light: '#fee2e2' },
  E: { bg: '#7f1d1d', text: '#fff', light: '#fee2e2' },
};

export const CBC_RUBRIC_META: Record<'EE' | 'ME' | 'AE' | 'BE', { bg: string; color: string; border: string; label: string }> = {
  EE: { bg: '#d1fae5', color: '#047857', border: '#6ee7b7', label: 'Exceeding Expectations' },
  ME: { bg: '#dbeafe', color: '#1d4ed8', border: '#93c5fd', label: 'Meeting Expectations' },
  AE: { bg: '#fef3c7', color: '#b45309', border: '#fcd34d', label: 'Approaching Expectations' },
  BE: { bg: '#fee2e2', color: '#b91c1c', border: '#fca5a5', label: 'Below Expectations' },
};

export const getGradeColor = (grade: string) =>
  GRADE_COLORS[grade] || { bg: '#94a3b8', text: '#fff', light: '#f1f5f9' };

export const scoreToCbc = (score: number): 'EE' | 'ME' | 'AE' | 'BE' => {
  if (score >= 80) return 'EE';
  if (score >= 50) return 'ME';
  if (score >= 40) return 'AE';
  return 'BE';
};

export const pctFmt = (n: number) => `${Number(n || 0).toFixed(1)}%`;
export const avgNums = (arr: number[]) => (arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : 0);

function escapeHtml(s: string) {
  return String(s || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

/** Open A4 Landscape Printable Official KNEC Broadsheet */
export function openPrintableBroadsheet(params: {
  school: SchoolMeta;
  formName: string;
  streamName: string;
  termName: string;
  examType: string;
  rows: StudentBroadsheetRow[];
  subjects: BroadsheetSubject[];
  subjectStats: SubjectBroadsheetStat[];
  classAvg: number;
  classGrade: string;
  passRate: number;
}) {
  const { school, formName, streamName, termName, examType, rows, subjects, subjectStats, classAvg, classGrade, passRate } = params;
  const win = window.open('', '_blank', 'width=1200,height=850');
  if (!win) return;

  const subjectHeaders = subjects
    .map((s) => `<th>${escapeHtml(s.subject_code || s.subject_name.slice(0, 5).toUpperCase())}</th>`)
    .join('');

  const bodyRows = rows
    .map((r) => {
      const cells = subjects
        .map((s) => {
          const item = r.subjectScores[s.id];
          return `<td>${item ? `<strong>${item.score}</strong> <small>${item.grade}</small>` : '—'}</td>`;
        })
        .join('');
      return `
        <tr>
          <td class="c"><strong>${r.rank}</strong></td>
          <td class="c mono">${escapeHtml(r.student.admission_no || r.student.admission_number || '—')}</td>
          <td class="l">${escapeHtml(`${r.student.first_name} ${r.student.last_name}`)}</td>
          <td class="c">${escapeHtml(r.streamName || '—')}</td>
          <td class="c">${(r.student.gender || '')[0] || '-'}</td>
          ${cells}
          <td class="c"><strong>${r.totalScore || '—'}</strong></td>
          <td class="c"><strong>${r.avgScore > 0 ? r.avgScore.toFixed(1) : '—'}</strong></td>
          <td class="c"><strong>${r.avgScore > 0 ? r.meanGrade.grade : '—'}</strong></td>
          <td class="c">${r.totalPoints || '—'}</td>
        </tr>`;
    })
    .join('');

  const avgRow = subjects
    .map((s) => {
      const st = subjectStats.find((x) => x.subject.id === s.id);
      return `<td class="c"><strong>${st && st.avg > 0 ? st.avg.toFixed(1) : '—'}</strong><br/><small>${st && st.avg > 0 ? st.grade.grade : ''}</small></td>`;
    })
    .join('');

  win.document.write(`<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(formName)} Broadsheet — ${escapeHtml(examType)}</title>
  <style>
    @page { size: A4 landscape; margin: 9mm; }
    body { font-family: Arial, Helvetica, sans-serif; color: #0f172a; margin: 0; font-size: 10px; }
    .hdr { text-align: center; border-bottom: 2px solid #071e4e; padding-bottom: 6px; margin-bottom: 8px; }
    .hdr h1 { margin: 0; font-size: 16px; color: #071e4e; letter-spacing: 0.4px; }
    .hdr p { margin: 2px 0; font-size: 10px; color: #475569; }
    .meta { display: flex; justify-content: space-between; font-weight: bold; background: #f1f5f9; padding: 5px 8px; border-radius: 4px; margin-bottom: 8px; }
    table { width: 100%; border-collapse: collapse; }
    th, td { border: 1px solid #cbd5e1; padding: 3px 4px; text-align: center; }
    th { background: #071e4e; color: #ffffff; font-size: 9px; text-transform: uppercase; }
    td.l { text-align: left; white-space: nowrap; font-weight: 600; }
    td.c { text-align: center; }
    .mono { font-family: monospace; font-size: 9px; }
    tr:nth-child(even) { background: #f8fafc; }
    tfoot td { background: #e2e8f0; font-weight: bold; }
    .sigs { display: flex; justify-content: space-between; margin-top: 18px; font-size: 10px; }
    .sig-line { border-top: 1px solid #334155; width: 200px; padding-top: 3px; text-align: center; }
    .no-print { margin: 10px; text-align: right; }
    @media print { .no-print { display: none; } }
  </style>
</head>
<body>
  <div class="no-print">
    <button onclick="window.print()" style="padding:7px 14px;background:#059669;color:#fff;border:none;border-radius:6px;font-weight:bold;cursor:pointer">Print Landscape Broadsheet</button>
  </div>
  <div class="hdr">
    <h1>${escapeHtml((school.school_name || 'APSIMS SCHOOL').toUpperCase())}</h1>
    <p>${school.motto ? `"${escapeHtml(school.motto)}" · ` : ''}${school.registration_number ? `MoE: ${escapeHtml(school.registration_number)} · ` : ''}${school.knec_code ? `KNEC: ${escapeHtml(school.knec_code)}` : ''}</p>
    <p><strong>OFFICIAL EXAMINATION BROADSHEET &amp; MERIT REGISTER</strong></p>
  </div>
  <div class="meta">
    <span>Class: ${escapeHtml(formName)}${streamName ? ` (${escapeHtml(streamName)})` : ' (All Streams)'}</span>
    <span>Exam: ${escapeHtml(examType)} · ${escapeHtml(termName)}</span>
    <span>Candidates: ${rows.length} · Class Mean: ${classAvg.toFixed(1)}% (${escapeHtml(classGrade)}) · Pass Rate: ${passRate.toFixed(1)}%</span>
  </div>
  <table>
    <thead>
      <tr>
        <th>Pos</th><th>Adm</th><th>Student Name</th><th>Stream</th><th>Sex</th>
        ${subjectHeaders}
        <th>Tot</th><th>Avg%</th><th>Grd</th><th>Pts</th>
      </tr>
    </thead>
    <tbody>${bodyRows}</tbody>
    <tfoot>
      <tr>
        <td colspan="5" class="l">CLASS SUBJECT MEAN</td>
        ${avgRow}
        <td>—</td>
        <td>${classAvg.toFixed(1)}%</td>
        <td>${escapeHtml(classGrade)}</td>
        <td>—</td>
      </tr>
    </tfoot>
  </table>
  <div class="sigs">
    <div class="sig-line">Exams Officer Signature &amp; Date</div>
    <div class="sig-line">Dean of Studies Signature &amp; Date</div>
    <div class="sig-line">Principal / Stamp</div>
  </div>
</body>
</html>`);
  win.document.close();
}
