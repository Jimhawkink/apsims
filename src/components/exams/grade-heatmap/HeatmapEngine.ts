import {
  GRADE_ORDER,
  getSubjectGrade,
  vsNational,
  scoreToLevel,
} from '@/lib/knec-grading';
import { PrincipalReportPayload } from '@/components/exams/principal-report/types';
import {
  linearRegressionOLS,
  descriptiveStats,
  LinearRegressionResult,
  DescriptiveStats,
} from '@/components/exams/principal-report/AnalyticsMathEngine';

export type CurriculumMode = 'dual' | '844' | 'cbc';
export type CbcLevel = 'EE' | 'ME' | 'AE' | 'BE';

export const CBC_ORDER: CbcLevel[] = ['EE', 'ME', 'AE', 'BE'];

export const CBC_META: Record<CbcLevel, { code: CbcLevel; name: string; range: string; color: string; bg: string; border: string; pts: number }> = {
  EE: { code: 'EE', name: 'Exceeds Expectation', range: '80–100%', color: '#059669', bg: '#ECFDF5', border: '#6EE7B7', pts: 4 },
  ME: { code: 'ME', name: 'Meets Expectation', range: '60–79%', color: '#2563EB', bg: '#EFF6FF', border: '#93C5FD', pts: 3 },
  AE: { code: 'AE', name: 'Approaches Expectation', range: '40–59%', color: '#D97706', bg: '#FFFBEB', border: '#FCD34D', pts: 2 },
  BE: { code: 'BE', name: 'Below Expectation', range: '0–39%', color: '#E11D48', bg: '#FFF1F2', border: '#FDA4AF', pts: 1 },
};

const MOE_CORE_COMPETENCIES = [
  'Communication & Collaboration',
  'Critical Thinking & Problem Solving',
  'Creativity & Imagination',
  'Citizenship',
  'Digital Literacy',
  'Learning to Learn',
  'Self-Efficacy',
];

export interface HeatmapFilters {
  selTerm: string;
  selForm: string;
  selStream: string;
  selExamType: string;
  selDepartment: string;
  search: string;
}

export interface CellStudentEntry {
  studentId: number;
  student: any;
  fullName: string;
  admNo: string;
  formName: string;
  streamName: string;
  subjectName: string;
  examType: string;
  score: number;
  gradeOrRubric: string;
  zScore?: number;
}

export interface SubjectHeatmapRow844 {
  subjectId: number;
  subjectName: string;
  code: string;
  departmentName: string;
  teacherName: string;
  entries: number;
  stats: DescriptiveStats;
  meanGrade: string;
  meanPoints12: number;
  kuccpsRatePct: number;
  difficultyIndex: number;
  vsNatGap: number;
  vsNatAbove: boolean;
  gradeCounts: Record<string, number>;
  cellStudents: Record<string, CellStudentEntry[]>;
  examSeriesSpark: number[];
  ols: LinearRegressionResult;
  zOutliersCount: number;
}

export interface CohortHeatmapRow {
  key: string;
  name: string;
  subLabel: string;
  entries: number;
  distinctStudents: number;
  mean: number;
  stdDev: number;
  meanGrade: string;
  passRate: number;
  kuccpsRatePct: number;
  gradeCounts: Record<string, number>;
  cbcCounts: Record<CbcLevel, number>;
  cbcMasteryPct: number;
  spark: number[];
}

export interface CbcSubjectHeatmapRow {
  key: string;
  id: number;
  name: string;
  code: string;
  teacherName: string;
  entries: number;
  meanScore: number;
  weightedIndex: number;
  dominantRubric: CbcLevel;
  masteryPct: number;
  rubricCounts: Record<CbcLevel, number>;
  cellStudents: Record<CbcLevel, CellStudentEntry[]>;
  spark: number[];
  ols: LinearRegressionResult;
  strandsCount: number;
  isNativeCbc: boolean;
}

export interface CbcStrandRow {
  strandName: string;
  areaName: string;
  entries: number;
  EE: number;
  ME: number;
  AE: number;
  BE: number;
  masteryPct: number;
  weightedIndex: number;
}

export interface HeatmapIntelligence {
  // 8-4-4 Core
  marksCount: number;
  distinctStudents844: number;
  schoolStats844: DescriptiveStats;
  schoolMeanGrade844: string;
  schoolMeanPoints12: number;
  schoolKuccpsRatePct: number;
  overallGradeCounts: Record<string, number>;
  bandBreakdown: {
    label: string;
    desc: string;
    grades: string[];
    count: number;
    pct: number;
    color: string;
  }[];
  subjectRows844: SubjectHeatmapRow844[];
  formRows: CohortHeatmapRow[];
  streamRows: CohortHeatmapRow[];
  departmentNames: string[];
  topSubject844: SubjectHeatmapRow844 | null;
  weakestSubject844: SubjectHeatmapRow844 | null;
  seriesOlsTrajectory: {
    labels: string[];
    actualMeans: number[];
    regressionLine: number[];
    nextLabel: string;
    forecastPoint: number;
    regression: LinearRegressionResult;
  };
  zOutliers: CellStudentEntry[];

  // CBC / JSS Core
  cbc: {
    isMappedFromNumeric: boolean;
    nativeRecordsCount: number;
    totalEntries: number;
    distinctStudents: number;
    rubricCounts: Record<CbcLevel, number>;
    masteryPct: number;
    eePct: number;
    beAlertCount: number;
    weightedIndex: number;
    meanScorePct: number;
    subjectRows: CbcSubjectHeatmapRow[];
    strandRows: CbcStrandRow[];
    coreCompetencies: { name: string; score: number; target: number; count: number }[];
    activeFlags: {
      id: any;
      studentId: number;
      studentName: string;
      subjectName: string;
      rubricLevel: string;
      rawScore: any;
      status: string;
    }[];
    jssStats: {
      learnersCount: number;
      marksCount: number;
      kpseaCount: number;
      kpseaMean: number;
      sbaTasksCount: number;
      sbaScoresCount: number;
      sbaEvidenceCount: number;
      pathwaysCount: number;
    };
  };
}

function normalizeRubric(level: any, fallbackScore?: number): CbcLevel {
  const s = String(level || '').trim().toUpperCase();
  if (s === 'EE' || s.startsWith('EXCEED')) return 'EE';
  if (s === 'ME' || s.startsWith('MEET')) return 'ME';
  if (s === 'AE' || s.startsWith('APPROACH')) return 'AE';
  if (s === 'BE' || s.startsWith('BELOW')) return 'BE';
  if (fallbackScore !== undefined && Number.isFinite(fallbackScore) && fallbackScore > 0) {
    return scoreToLevel(fallbackScore);
  }
  return 'ME';
}

function rubricToPct(r: CbcLevel): number {
  if (r === 'EE') return 88;
  if (r === 'ME') return 68;
  if (r === 'AE') return 48;
  return 26;
}

function emptyGradeMap(): Record<string, number> {
  const map: Record<string, number> = {};
  GRADE_ORDER.forEach((g) => { map[g] = 0; });
  return map;
}

function emptyCbcMap(): Record<CbcLevel, number> {
  return { EE: 0, ME: 0, AE: 0, BE: 0 };
}

function formatTeacherName(t: any): string {
  if (!t) return 'Unassigned';
  const full = `${t.first_name || ''} ${t.last_name || ''}`.trim();
  return full || t.full_name || t.email || 'Unassigned';
}

function formatStudentName(s: any): string {
  if (!s) return 'Unknown Student';
  return `${s.first_name || ''} ${s.last_name || ''}`.trim() || s.admission_number || `Student #${s.id}`;
}

export function buildHeatmapIntelligence(
  payload: PrincipalReportPayload,
  filters: HeatmapFilters
): HeatmapIntelligence {
  const {
    students = [],
    forms = [],
    streams = [],
    subjects = [],
    departments = [],
    teachers = [],
    subjectTeachers = [],
    examMarks = [],
    gradingSystem = [],
    terms = [],
    cbcAssessments = [],
    cbcMarkScores = [],
    cbcSummaries = [],
    cbcFlags = [],
    schoolCbcLearningAreas = [],
    schoolCbcStrands = [],
    jssLearningAreas = [],
    jssLearnerProfiles = [],
    jssMarks = [],
    kpseaScores = [],
    sbaTasks = [],
    sbaScores = [],
    sbaEvidence = [],
    cbcPathways = [],
  } = payload;

  const studentMap = new Map<number, any>(students.map((s) => [Number(s.id), s]));
  const formMap = new Map<number, any>(forms.map((f) => [Number(f.id), f]));
  const streamMap = new Map<number, any>(streams.map((st) => [Number(st.id), st]));
  const subjectMap = new Map<number, any>(subjects.map((sb) => [Number(sb.id), sb]));
  const deptMap = new Map<number, any>(departments.map((d) => [Number(d.id), d]));
  const teacherMap = new Map<number, any>(teachers.map((t) => [Number(t.id), t]));
  const termOrderMap = new Map<number, number>(
    [...terms].reverse().map((t, idx) => [Number(t.id), idx])
  );

  // Subject → Teacher lookup
  const subjectTeacherLookup = new Map<number, string>();
  subjectTeachers.forEach((st) => {
    if (!subjectTeacherLookup.has(Number(st.subject_id))) {
      const t = teacherMap.get(Number(st.teacher_id));
      if (t) subjectTeacherLookup.set(Number(st.subject_id), formatTeacherName(t));
    }
  });

  // Resolve department names
  const resolveDeptName = (sub: any): string => {
    if (!sub) return 'General';
    if (sub.department_id && deptMap.has(Number(sub.department_id))) {
      return deptMap.get(Number(sub.department_id))?.department_name || deptMap.get(Number(sub.department_id))?.name || 'General';
    }
    if (sub.category) return String(sub.category);
    const n = String(sub.subject_name || '').toLowerCase();
    if (/math/.test(n)) return 'Mathematics';
    if (/english|kiswahili|french|german|arabic|literature/.test(n)) return 'Languages';
    if (/bio|chem|phys|science/.test(n)) return 'Sciences';
    if (/hist|geo|cre|ire|hre|social/.test(n)) return 'Humanities';
    if (/comp|bus|agri|home|art|music|tech/.test(n)) return 'Technical & Applied';
    return 'General';
  };

  // Allowed students by form_id & stream_id (schema-safe: live on school_students, NOT school_exam_marks!)
  const allowedStudentIds = new Set<number>();
  students.forEach((s) => {
    if (filters.selForm && String(s.form_id) !== filters.selForm) return;
    if (filters.selStream && String(s.stream_id) !== filters.selStream) return;
    allowedStudentIds.add(Number(s.id));
  });

  // Filter 8-4-4 marks cleanly
  const searchQ = filters.search.trim().toLowerCase();
  const filteredMarks = examMarks.filter((m) => {
    if (filters.selTerm && filters.selTerm !== 'ALL' && String(m.term_id) !== filters.selTerm) return false;
    if (filters.selExamType && filters.selExamType !== 'ALL' && String(m.exam_type || '') !== filters.selExamType) return false;
    if ((filters.selForm || filters.selStream) && !allowedStudentIds.has(Number(m.student_id))) return false;
    const sub = subjectMap.get(Number(m.subject_id));
    const dName = resolveDeptName(sub);
    if (filters.selDepartment && dName !== filters.selDepartment) return false;
    return true;
  });

  // Distinct departments list
  const deptSet = new Set<string>();
  subjects.forEach((s) => deptSet.add(resolveDeptName(s)));
  const departmentNames = Array.from(deptSet).sort();

  // Compute global 8-4-4 stats & grades
  const allScores844 = filteredMarks.map((m) => Number(m.score ?? 0));
  const schoolStats844 = descriptiveStats(allScores844);
  const schoolGradeObj = getSubjectGrade(schoolStats844.mean, gradingSystem);
  const overallGradeCounts = emptyGradeMap();
  let sumPoints844 = 0;
  let kuccpsCount844 = 0;

  filteredMarks.forEach((m) => {
    const sc = Number(m.score ?? 0);
    const gr = getSubjectGrade(sc, gradingSystem);
    overallGradeCounts[gr.grade] = (overallGradeCounts[gr.grade] || 0) + 1;
    sumPoints844 += gr.points;
    if (sc >= 50 || ['A', 'A-', 'B+', 'B', 'B-', 'C+'].includes(gr.grade)) kuccpsCount844++;
  });

  const schoolMeanPoints12 = filteredMarks.length ? sumPoints844 / filteredMarks.length : 0;
  const schoolKuccpsRatePct = filteredMarks.length ? (kuccpsCount844 / filteredMarks.length) * 100 : 0;
  const distinctStudents844 = new Set(filteredMarks.map((m) => Number(m.student_id))).size;

  const bandBreakdown = [
    { label: 'Distinction', desc: 'A & A-', grades: ['A', 'A-'], color: '#14532D' },
    { label: 'Credit Upper', desc: 'B+ to B-', grades: ['B+', 'B', 'B-'], color: '#15803D' },
    { label: 'University Cutoff', desc: 'C+ (Direct KUCCPS)', grades: ['C+'], color: '#CA8A04' },
    { label: 'Diploma Tier', desc: 'C & C-', grades: ['C', 'C-'], color: '#EA580C' },
    { label: 'Below Average', desc: 'D+, D & D-', grades: ['D+', 'D', 'D-'], color: '#DC2626' },
    { label: 'Critical Support', desc: 'E Grade', grades: ['E'], color: '#7F1D1D' },
  ].map((b) => {
    const count = b.grades.reduce((acc, g) => acc + (overallGradeCounts[g] || 0), 0);
    return { ...b, count, pct: filteredMarks.length ? Math.round((count / filteredMarks.length) * 1000) / 10 : 0 };
  });

  // Group marks by subject for 8-4-4 Subject × Grade Heatmap
  const subMarksMap = new Map<number, any[]>();
  filteredMarks.forEach((m) => {
    const sid = Number(m.subject_id);
    if (!subMarksMap.has(sid)) subMarksMap.set(sid, []);
    subMarksMap.get(sid)!.push(m);
  });

  const zOutliers: CellStudentEntry[] = [];

  const subjectRows844: SubjectHeatmapRow844[] = [];
  subMarksMap.forEach((sMarks, sid) => {
    const sub = subjectMap.get(sid) || { id: sid, subject_name: `Subject #${sid}`, subject_code: '' };
    const dName = resolveDeptName(sub);
    const teacherName = subjectTeacherLookup.get(sid) || 'Assigned Faculty';
    if (searchQ) {
      const hay = `${sub.subject_name || ''} ${sub.subject_code || ''} ${dName} ${teacherName}`.toLowerCase();
      if (!hay.includes(searchQ)) return;
    }

    const scores = sMarks.map((m) => Number(m.score ?? 0));
    const stats = descriptiveStats(scores);
    const grMean = getSubjectGrade(stats.mean, gradingSystem);
    const nat = vsNational(sub.subject_name || '', stats.mean);

    const gCounts = emptyGradeMap();
    const cellStudents: Record<string, CellStudentEntry[]> = {};
    GRADE_ORDER.forEach((g) => { cellStudents[g] = []; });

    let ptsSum = 0;
    let kuccpsC = 0;
    let zCount = 0;

    // Chronological exam buckets for sparkline + OLS slope
    const seriesBuckets = new Map<string, { order: number; scores: number[] }>();

    sMarks.forEach((m) => {
      const sc = Number(m.score ?? 0);
      const gr = getSubjectGrade(sc, gradingSystem);
      gCounts[gr.grade] = (gCounts[gr.grade] || 0) + 1;
      ptsSum += gr.points;
      if (sc >= 50 || ['A', 'A-', 'B+', 'B', 'B-', 'C+'].includes(gr.grade)) kuccpsC++;

      const stu = studentMap.get(Number(m.student_id));
      const fObj = stu ? formMap.get(Number(stu.form_id)) : null;
      const stObj = stu ? streamMap.get(Number(stu.stream_id)) : null;
      const z = stats.stdDev > 2 ? (sc - stats.mean) / stats.stdDev : 0;
      if (Math.abs(z) >= 2.0) zCount++;

      const cellItem: CellStudentEntry = {
        studentId: Number(m.student_id),
        student: stu || { id: m.student_id, first_name: 'Student', last_name: `#${m.student_id}` },
        fullName: formatStudentName(stu),
        admNo: stu?.admission_number || stu?.adm_no || `#${m.student_id}`,
        formName: fObj?.form_name || '—',
        streamName: stObj?.stream_name || '—',
        subjectName: sub.subject_name || `Subject #${sid}`,
        examType: String(m.exam_type || 'Exam'),
        score: sc,
        gradeOrRubric: gr.grade,
        zScore: Math.round(z * 100) / 100,
      };
      if (cellStudents[gr.grade]) cellStudents[gr.grade].push(cellItem);
      if (Math.abs(z) >= 2.0) zOutliers.push(cellItem);

      const tOrd = termOrderMap.get(Number(m.term_id)) ?? 0;
      const sKey = `${String(tOrd).padStart(2, '0')}::${m.exam_type || 'Exam'}`;
      if (!seriesBuckets.has(sKey)) seriesBuckets.set(sKey, { order: tOrd * 10, scores: [] });
      seriesBuckets.get(sKey)!.scores.push(sc);
    });

    GRADE_ORDER.forEach((g) => {
      cellStudents[g].sort((a, b) => b.score - a.score);
    });

    const orderedSeries = Array.from(seriesBuckets.entries())
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([, v]) => v.scores.reduce((a, b) => a + b, 0) / (v.scores.length || 1));

    const ols = linearRegressionOLS(orderedSeries.map((y, idx) => ({ x: idx + 1, y })));
    const difficultyIndex = Math.round((kuccpsC / (sMarks.length || 1)) * 1000) / 10;

    subjectRows844.push({
      subjectId: sid,
      subjectName: sub.subject_name || `Subject #${sid}`,
      code: sub.subject_code || '',
      departmentName: dName,
      teacherName,
      entries: sMarks.length,
      stats,
      meanGrade: grMean.grade,
      meanPoints12: Math.round((ptsSum / (sMarks.length || 1)) * 100) / 100,
      kuccpsRatePct: difficultyIndex,
      difficultyIndex,
      vsNatGap: nat.gap,
      vsNatAbove: nat.above,
      gradeCounts: gCounts,
      cellStudents,
      examSeriesSpark: orderedSeries.length >= 2 ? orderedSeries : [stats.q1, stats.median, stats.mean, stats.q3],
      ols,
      zOutliersCount: zCount,
    });
  });

  subjectRows844.sort((a, b) => b.stats.mean - a.stats.mean);
  zOutliers.sort((a, b) => Math.abs(b.zScore || 0) - Math.abs(a.zScore || 0));

  // Global Exam Series OLS Trajectory
  const globalSeriesMap = new Map<string, { sortKey: number; label: string; scores: number[] }>();
  const examWeightOrder = (ex: string) => {
    const s = ex.toLowerCase();
    if (s.includes('open') || s.includes('base')) return 1;
    if (s.includes('cat 1') || s.includes('cat1')) return 2;
    if (s.includes('mid')) return 3;
    if (s.includes('cat 2') || s.includes('cat2')) return 4;
    if (s.includes('end') || s.includes('final')) return 5;
    if (s.includes('mock') || s.includes('trial')) return 6;
    return 7;
  };
  filteredMarks.forEach((m) => {
    const tOrd = termOrderMap.get(Number(m.term_id)) ?? 0;
    const tObj = terms.find((t) => Number(t.id) === Number(m.term_id));
    const tPrefix = tObj ? `${tObj.term_name}` : 'Term';
    const ex = String(m.exam_type || 'Exam');
    const key = `${tOrd}::${examWeightOrder(ex)}::${ex}`;
    if (!globalSeriesMap.has(key)) {
      globalSeriesMap.set(key, {
        sortKey: tOrd * 100 + examWeightOrder(ex),
        label: filters.selTerm !== 'ALL' ? ex : `${tPrefix} · ${ex}`,
        scores: [],
      });
    }
    globalSeriesMap.get(key)!.scores.push(Number(m.score ?? 0));
  });
  const sortedGlobalSeries = Array.from(globalSeriesMap.values()).sort((a, b) => a.sortKey - b.sortKey);
  const actualMeans = sortedGlobalSeries.map((s) => Math.round((s.scores.reduce((a, b) => a + b, 0) / (s.scores.length || 1)) * 10) / 10);
  const trajOls = linearRegressionOLS(actualMeans.map((y, idx) => ({ x: idx + 1, y })));
  const regressionLine = actualMeans.map((_, idx) => Math.round(trajOls.predict(idx + 1) * 10) / 10);

  // Merge CBC Assessments + cbcMarkScores (Schema-safe, deduplicated like useCBCReportData)
  const mergedCbcNative: any[] = [];
  const seenCbc = new Set<string>();
  const pushCbcRow = (row: any) => {
    const key = `${row.student_id}-${row.subject_id || row.learning_area_id}-${row.assessment_type || 'S'}-${row.task_name || row.strand_id || ''}`;
    if (!seenCbc.has(key)) {
      seenCbc.add(key);
      mergedCbcNative.push(row);
    }
  };
  cbcMarkScores.forEach(pushCbcRow);
  cbcAssessments.forEach(pushCbcRow);

  const filteredCbcNative = mergedCbcNative.filter((c) => {
    if (filters.selTerm && filters.selTerm !== 'ALL' && c.term_id && String(c.term_id) !== filters.selTerm) return false;
    if ((filters.selForm || filters.selStream) && c.student_id && !allowedStudentIds.has(Number(c.student_id))) return false;
    if (filters.selDepartment && c.subject_id) {
      const sub = subjectMap.get(Number(c.subject_id));
      if (resolveDeptName(sub) !== filters.selDepartment) return false;
    }
    return true;
  });

  // Determine whether CBC mode uses native CBC rows or falls back to score-mapped CBC rubric projection
  const isMappedFromNumeric = filteredCbcNative.length === 0 && filteredMarks.length > 0;
  const activeCbcSource = filteredCbcNative.length > 0
    ? filteredCbcNative.map((c) => {
        const raw = Number(c.raw_score ?? c.score ?? 0);
        const rubric = normalizeRubric(c.rubric_level || c.performance_level, raw);
        return {
          ...c,
          _score: raw > 0 ? raw : rubricToPct(rubric),
          _rubric: rubric,
          _isNative: true,
        };
      })
    : filteredMarks.map((m) => {
        const sc = Number(m.score ?? 0);
        const rubric = scoreToLevel(sc);
        return {
          ...m,
          _score: sc,
          _rubric: rubric,
          _isNative: false,
        };
      });

  // Form / Grade & Stream Parity Rows (both 8-4-4 & CBC simultaneously!)
  const buildCohortRows = (groupBy: 'form' | 'stream'): CohortHeatmapRow[] => {
    const map = new Map<string, { name: string; subLabel: string; marks844: any[]; cbcRows: any[]; studentIds: Set<number> }>();
    filteredMarks.forEach((m) => {
      const stu = studentMap.get(Number(m.student_id));
      if (!stu) return;
      const fid = Number(stu.form_id || 0);
      const stid = Number(stu.stream_id || 0);
      const fObj = formMap.get(fid);
      const stObj = streamMap.get(stid);
      const key = groupBy === 'form' ? `F-${fid}` : `FS-${fid}-${stid}`;
      const name = groupBy === 'form'
        ? (fObj?.form_name || `Form #${fid}`)
        : `${fObj?.form_name || 'Class'} ${stObj?.stream_name || ''}`.trim();
      const subLabel = groupBy === 'form'
        ? String(fObj?.education_system || (/grade/i.test(name) ? 'CBC / JSS' : '8-4-4'))
        : (stObj?.stream_name || 'Main Stream');
      if (!map.has(key)) map.set(key, { name, subLabel, marks844: [], cbcRows: [], studentIds: new Set() });
      const b = map.get(key)!;
      b.marks844.push(m);
      b.studentIds.add(Number(stu.id));
    });

    activeCbcSource.forEach((c) => {
      const stu = studentMap.get(Number(c.student_id));
      if (!stu) return;
      const fid = Number(stu.form_id || 0);
      const stid = Number(stu.stream_id || 0);
      const fObj = formMap.get(fid);
      const stObj = streamMap.get(stid);
      const key = groupBy === 'form' ? `F-${fid}` : `FS-${fid}-${stid}`;
      const name = groupBy === 'form'
        ? (fObj?.form_name || `Form #${fid}`)
        : `${fObj?.form_name || 'Class'} ${stObj?.stream_name || ''}`.trim();
      const subLabel = groupBy === 'form'
        ? String(fObj?.education_system || (/grade/i.test(name) ? 'CBC / JSS' : '8-4-4'))
        : (stObj?.stream_name || 'Main Stream');
      if (!map.has(key)) map.set(key, { name, subLabel, marks844: [], cbcRows: [], studentIds: new Set() });
      const b = map.get(key)!;
      b.cbcRows.push(c);
      b.studentIds.add(Number(stu.id));
    });

    return Array.from(map.entries())
      .map(([key, b]) => {
        const scores = b.marks844.map((m) => Number(m.score ?? 0));
        const ds = descriptiveStats(scores);
        const gCounts = emptyGradeMap();
        let kuccps = 0;
        b.marks844.forEach((m) => {
          const sc = Number(m.score ?? 0);
          const gr = getSubjectGrade(sc, gradingSystem);
          gCounts[gr.grade] = (gCounts[gr.grade] || 0) + 1;
          if (sc >= 50 || ['A', 'A-', 'B+', 'B', 'B-', 'C+'].includes(gr.grade)) kuccps++;
        });
        const cCounts = emptyCbcMap();
        b.cbcRows.forEach((c) => {
          cCounts[c._rubric as CbcLevel]++;
        });
        const cTot = b.cbcRows.length;
        const cbcMasteryPct = cTot > 0 ? Math.round(((cCounts.EE + cCounts.ME) / cTot) * 1000) / 10 : 0;
        return {
          key,
          name: b.name,
          subLabel: b.subLabel,
          entries: b.marks844.length || cTot,
          distinctStudents: b.studentIds.size,
          mean: Math.round(ds.mean * 10) / 10,
          stdDev: Math.round(ds.stdDev * 10) / 10,
          meanGrade: getSubjectGrade(ds.mean, gradingSystem).grade,
          passRate: Math.round(ds.passRate * 10) / 10,
          kuccpsRatePct: b.marks844.length ? Math.round((kuccps / b.marks844.length) * 1000) / 10 : 0,
          gradeCounts: gCounts,
          cbcCounts: cCounts,
          cbcMasteryPct,
          spark: scores.length >= 4 ? [ds.min, ds.q1, ds.median, ds.mean, ds.q3, ds.max] : [ds.mean || cbcMasteryPct],
        };
      })
      .sort((a, b) => b.mean - a.mean || b.cbcMasteryPct - a.cbcMasteryPct);
  };

  const formRows = buildCohortRows('form');
  const streamRows = buildCohortRows('stream');

  // CBC Learning Area / Subject Heatmap & Strand Heatmap
  const allAreas = [...schoolCbcLearningAreas, ...jssLearningAreas];
  const cbcTotalsMap = emptyCbcMap();
  const cbcStudentIds = new Set<number>();
  const cbcScoresArr: number[] = [];

  const areaBuckets = new Map<string, {
    id: number;
    name: string;
    code: string;
    teacherName: string;
    counts: Record<CbcLevel, number>;
    cellStudents: Record<CbcLevel, CellStudentEntry[]>;
    scores: number[];
    strands: Set<string>;
    seriesMap: Map<string, number[]>;
    isNativeCbc: boolean;
  }>();

  const strandBuckets = new Map<string, { strandName: string; areaName: string; EE: number; ME: number; AE: number; BE: number }>();

  activeCbcSource.forEach((c) => {
    const rb: CbcLevel = c._rubric;
    const sc: number = c._score;
    cbcTotalsMap[rb]++;
    if (c.student_id) cbcStudentIds.add(Number(c.student_id));
    cbcScoresArr.push(sc);

    const laObj = allAreas.find((la) => Number(la.id) === Number(c.learning_area_id));
    const subObj = subjectMap.get(Number(c.subject_id));
    const areaId = Number(c.subject_id || c.learning_area_id || 0);
    const areaName = laObj?.name || laObj?.area_name || subObj?.subject_name || (areaId ? `Learning Area #${areaId}` : 'General Competency');
    const code = laObj?.code || subObj?.subject_code || '';
    const teacherName = (c.teacher_id && teacherMap.has(Number(c.teacher_id))
      ? formatTeacherName(teacherMap.get(Number(c.teacher_id)))
      : subjectTeacherLookup.get(Number(c.subject_id))) || 'CBC Facilitator';

    if (searchQ) {
      const hay = `${areaName} ${code} ${teacherName}`.toLowerCase();
      if (!hay.includes(searchQ)) return;
    }

    const bucketKey = `${areaId}-${areaName}`;
    if (!areaBuckets.has(bucketKey)) {
      areaBuckets.set(bucketKey, {
        id: areaId,
        name: areaName,
        code,
        teacherName,
        counts: emptyCbcMap(),
        cellStudents: { EE: [], ME: [], AE: [], BE: [] },
        scores: [],
        strands: new Set(),
        seriesMap: new Map(),
        isNativeCbc: Boolean(c._isNative),
      });
    }
    const b = areaBuckets.get(bucketKey)!;
    b.counts[rb]++;
    b.scores.push(sc);

    const stu = studentMap.get(Number(c.student_id));
    const fObj = stu ? formMap.get(Number(stu.form_id)) : null;
    const stObj = stu ? streamMap.get(Number(stu.stream_id)) : null;
    b.cellStudents[rb].push({
      studentId: Number(c.student_id),
      student: stu || { id: c.student_id, first_name: 'Learner', last_name: `#${c.student_id}` },
      fullName: formatStudentName(stu),
      admNo: stu?.admission_number || stu?.adm_no || `#${c.student_id}`,
      formName: fObj?.form_name || '—',
      streamName: stObj?.stream_name || '—',
      subjectName: areaName,
      examType: String(c.assessment_type || c.exam_type || (c._isNative ? 'CBC Formative' : 'Summative')),
      score: Math.round(sc * 10) / 10,
      gradeOrRubric: rb,
    });

    const stObjStrand = schoolCbcStrands.find((s) => Number(s.id) === Number(c.strand_id));
    const sName = c.strand_name || c.strand || stObjStrand?.strand_name || (c.task_name ? String(c.task_name) : '');
    if (sName) {
      b.strands.add(sName);
      const sk = `${areaName}::${sName}`;
      if (!strandBuckets.has(sk)) strandBuckets.set(sk, { strandName: sName, areaName, EE: 0, ME: 0, AE: 0, BE: 0 });
      strandBuckets.get(sk)![rb]++;
    }

    const tOrd = termOrderMap.get(Number(c.term_id)) ?? 0;
    const serKey = `${String(tOrd).padStart(2, '0')}::${c.assessment_type || c.exam_type || 'Assmt'}`;
    if (!b.seriesMap.has(serKey)) b.seriesMap.set(serKey, []);
    b.seriesMap.get(serKey)!.push(sc);
  });

  const cbcSubjectRows: CbcSubjectHeatmapRow[] = Array.from(areaBuckets.values())
    .map((b) => {
      const entries = b.counts.EE + b.counts.ME + b.counts.AE + b.counts.BE;
      const meanScore = b.scores.length ? b.scores.reduce((s, v) => s + v, 0) / b.scores.length : 0;
      const weightedIndex = entries > 0
        ? (b.counts.EE * 4 + b.counts.ME * 3 + b.counts.AE * 2 + b.counts.BE * 1) / entries
        : 0;
      const masteryPct = entries > 0 ? ((b.counts.EE + b.counts.ME) / entries) * 100 : 0;
      const dominantRubric = normalizeRubric(null, meanScore);
      CBC_ORDER.forEach((lv) => b.cellStudents[lv].sort((x, y) => y.score - x.score));

      const seriesMeans = Array.from(b.seriesMap.entries())
        .sort((a, b) => a[0].localeCompare(b[0]))
        .map(([, arr]) => arr.reduce((x, y) => x + y, 0) / (arr.length || 1));

      return {
        key: `${b.id}-${b.name}`,
        id: b.id,
        name: b.name,
        code: b.code,
        teacherName: b.teacherName,
        entries,
        meanScore: Math.round(meanScore * 10) / 10,
        weightedIndex: Math.round(weightedIndex * 100) / 100,
        dominantRubric,
        masteryPct: Math.round(masteryPct * 10) / 10,
        rubricCounts: b.counts,
        cellStudents: b.cellStudents,
        spark: seriesMeans.length >= 2 ? seriesMeans : [meanScore * 0.9, meanScore * 0.96, meanScore],
        ols: linearRegressionOLS(seriesMeans.map((y, idx) => ({ x: idx + 1, y }))),
        strandsCount: b.strands.size,
        isNativeCbc: b.isNativeCbc,
      };
    })
    .sort((a, b) => b.masteryPct - a.masteryPct || b.weightedIndex - a.weightedIndex);

  const strandRows: CbcStrandRow[] = Array.from(strandBuckets.values())
    .map((s) => {
      const entries = s.EE + s.ME + s.AE + s.BE;
      return {
        ...s,
        entries,
        masteryPct: entries > 0 ? Math.round(((s.EE + s.ME) / entries) * 1000) / 10 : 0,
        weightedIndex: entries > 0 ? Math.round(((s.EE * 4 + s.ME * 3 + s.AE * 2 + s.BE * 1) / entries) * 100) / 100 : 0,
      };
    })
    .sort((a, b) => b.entries - a.entries)
    .slice(0, 24);

  const totalCbcEntries = cbcTotalsMap.EE + cbcTotalsMap.ME + cbcTotalsMap.AE + cbcTotalsMap.BE;
  const cbcMasteryPct = totalCbcEntries > 0 ? ((cbcTotalsMap.EE + cbcTotalsMap.ME) / totalCbcEntries) * 100 : 0;
  const cbcWeightedIdx = totalCbcEntries > 0
    ? (cbcTotalsMap.EE * 4 + cbcTotalsMap.ME * 3 + cbcTotalsMap.AE * 2 + cbcTotalsMap.BE * 1) / totalCbcEntries
    : 0;
  const cbcMeanPct = cbcScoresArr.length ? cbcScoresArr.reduce((a, b) => a + b, 0) / cbcScoresArr.length : 0;

  const coreCompetencies = MOE_CORE_COMPETENCIES.map((comp) => {
    const kw = comp.split(' ')[0].toLowerCase();
    const matched = [...cbcSummaries, ...filteredCbcNative].filter((row) => {
      const txt = `${row.competency_name || ''} ${row.core_competency || ''} ${row.competency || ''} ${row.notes || ''}`.toLowerCase();
      return txt.includes(kw);
    });
    const scores = matched
      .map((m) => Number(m.score ?? m.raw_score ?? 0) || rubricToPct(normalizeRubric(m.rubric_level || m.level)))
      .filter((n) => n > 0);
    const val = scores.length ? scores.reduce((a, b) => a + b, 0) / scores.length : cbcMasteryPct;
    return { name: comp, score: Math.round(val * 10) / 10, target: 80, count: matched.length };
  });

  const activeFlags = cbcFlags.slice(0, 20).map((f) => {
    const stu = studentMap.get(Number(f.student_id));
    const sub = subjectMap.get(Number(f.subject_id));
    return {
      id: f.id,
      studentId: Number(f.student_id),
      studentName: formatStudentName(stu),
      subjectName: sub?.subject_name || `Area #${f.subject_id}`,
      rubricLevel: String(f.rubric_level || 'BE'),
      rawScore: f.raw_score ?? '—',
      status: String(f.status || 'Open'),
    };
  });

  const kpseaMean = kpseaScores.length
    ? Math.round((kpseaScores.reduce((a, b) => a + Number(b.score || b.percentage || 0), 0) / kpseaScores.length) * 10) / 10
    : 0;

  return {
    marksCount: filteredMarks.length,
    distinctStudents844,
    schoolStats844,
    schoolMeanGrade844: schoolGradeObj.grade,
    schoolMeanPoints12: Math.round(schoolMeanPoints12 * 100) / 100,
    schoolKuccpsRatePct: Math.round(schoolKuccpsRatePct * 10) / 10,
    overallGradeCounts,
    bandBreakdown,
    subjectRows844,
    formRows,
    streamRows,
    departmentNames,
    topSubject844: subjectRows844[0] || null,
    weakestSubject844: subjectRows844[subjectRows844.length - 1] || null,
    seriesOlsTrajectory: {
      labels: sortedGlobalSeries.map((s) => s.label),
      actualMeans,
      regressionLine,
      nextLabel: 'Projected Next',
      forecastPoint: trajOls.nextForecast,
      regression: trajOls,
    },
    zOutliers,
    cbc: {
      isMappedFromNumeric,
      nativeRecordsCount: filteredCbcNative.length,
      totalEntries: totalCbcEntries,
      distinctStudents: cbcStudentIds.size,
      rubricCounts: cbcTotalsMap,
      masteryPct: Math.round(cbcMasteryPct * 10) / 10,
      eePct: totalCbcEntries > 0 ? Math.round((cbcTotalsMap.EE / totalCbcEntries) * 1000) / 10 : 0,
      beAlertCount: cbcTotalsMap.BE,
      weightedIndex: Math.round(cbcWeightedIdx * 100) / 100,
      meanScorePct: Math.round(cbcMeanPct * 10) / 10,
      subjectRows: cbcSubjectRows,
      strandRows,
      coreCompetencies,
      activeFlags,
      jssStats: {
        learnersCount: jssLearnerProfiles.length,
        marksCount: jssMarks.length,
        kpseaCount: kpseaScores.length,
        kpseaMean,
        sbaTasksCount: sbaTasks.length,
        sbaScoresCount: sbaScores.length,
        sbaEvidenceCount: sbaEvidence.length,
        pathwaysCount: cbcPathways.length,
      },
    },
  };
}
