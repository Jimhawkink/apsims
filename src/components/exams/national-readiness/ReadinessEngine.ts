import {
  GRADE_ORDER,
  computeWeightedMark,
  computeKNECMeanGrade,
  getSubjectGrade,
  processStudentAllMarks,
  scoreToLevel,
  vsNational,
} from '@/lib/knec-grading';
import { PrincipalReportPayload } from '@/components/exams/principal-report/types';
import {
  descriptiveStats,
  linearRegressionOLS,
  DescriptiveStats,
  LinearRegressionResult,
} from '@/components/exams/principal-report/AnalyticsMathEngine';

export interface ReadinessFilters {
  selTerm: string;
  selForm: string;
  selStream: string;
  selExamType: string;
  selTier: string;
  search: string;
}

export type ReadinessTier = 'Ready' | 'Approaching' | 'Not Ready';
export type CandidateBand = 'University Direct' | 'Borderline Push' | 'Diploma / TVET' | 'Critical Intervention';

export interface SubjectCandidateEntry {
  studentId: number;
  student: any;
  fullName: string;
  admNo: string;
  formName: string;
  streamName: string;
  weightedScore: number;
  grade: string;
  gapFromNat: number;
}

export interface SubjectReadinessRow {
  subjectId: number;
  subjectName: string;
  code: string;
  departmentName: string;
  teacherName: string;
  count: number;
  weightedMean: number;
  stats: DescriptiveStats;
  nationalMean: number;
  natGap: number;
  natAbove: boolean;
  grade: string;
  points12: number;
  passRate: number;
  excellenceRate: number;
  criticalRate: number;
  readinessScore: number;
  tier: ReadinessTier;
  syllabusPct: number;
  gradeCounts: Record<string, number>;
  seriesSpark: number[];
  ols: LinearRegressionResult;
  candidates: SubjectCandidateEntry[];
}

export interface CandidateReadinessRow {
  rank: number;
  studentId: number;
  student: any;
  fullName: string;
  admNo: string;
  formName: string;
  streamName: string;
  subjectsCount: number;
  best7Points: number;
  meanPoints12: number;
  meanGrade: string;
  weightedAvg: number;
  pointsGapToCPlus: number;
  compulsoryPassed: number;
  readinessScore: number;
  band: CandidateBand;
  strongestSubject: string;
  weakestSubject: string;
  seriesSpark: number[];
  ols: LinearRegressionResult;
}

export interface CohortReadinessRow {
  key: string;
  name: string;
  system: string;
  candidates: number;
  universityReadyCount: number;
  borderlineCount: number;
  universityRatePct: number;
  meanAvg: number;
  meanGrade: string;
  stdDev: number;
  readinessScore: number;
  cbcMasteryPct: number;
}

export interface PillarCheckItem {
  id: string;
  title: string;
  metric: string;
  scorePct: number;
  status: ReadinessTier;
  detail: string;
}

export interface StrategicActionItem {
  priority: 'critical' | 'high' | 'opportunity' | 'positive';
  domain: string;
  title: string;
  detail: string;
  impact: string;
}

export interface NationalReadinessIntelligence {
  overallReadiness: number;
  overallTier: ReadinessTier;
  weightedSchoolAvg: number;
  meanGrade: string;
  meanPoints12: number;
  aboveNationalCount: number;
  belowNationalCount: number;
  totalSubjects: number;
  totalCandidatesAnalyzed: number;
  activeMarksCount: number;

  // KUCCPS & Borderline Funnel
  kuccpsFunnel: {
    universityDirect: number;
    borderlinePush: number;
    diplomaTvet: number;
    criticalIntervention: number;
    universityRatePct: number;
    compulsoryGatePct: number;
  };

  subjectReadiness: SubjectReadinessRow[];
  candidateReadiness: CandidateReadinessRow[];
  streamReadiness: CohortReadinessRow[];
  formReadiness: CohortReadinessRow[];
  pillars: PillarCheckItem[];
  targetsVariance: {
    formName: string;
    subjectName: string;
    targetMean: number;
    targetGrade: string;
    actualMean: number;
    variance: number;
    achieved: boolean;
  }[];
  kcseHistoryTrend: {
    year: number;
    meanPoints: number;
    meanGrade: string;
    candidates: number;
    nationalMean: number;
    universityCount: number;
  }[];
  seriesTrajectory: {
    labels: string[];
    actualMeans: number[];
    regressionLine: number[];
    nextLabel: string;
    forecastPoint: number;
    regression: LinearRegressionResult;
  };
  overallGradeCounts: Record<string, number>;

  // Kenya MoE National CBC / KPSEA / KJSEA / SBA
  cbc: {
    isMappedFromMarks: boolean;
    nativeCount: number;
    totalCount: number;
    rubricCounts: { EE: number; ME: number; AE: number; BE: number };
    masteryPct: number;
    weightedIndex: number;
    meanScorePct: number;
    coreCompetencies: { name: string; score: number; target: number }[];
    areaReadiness: {
      name: string;
      entries: number;
      mean: number;
      masteryPct: number;
      weightedIndex: number;
      EE: number;
      ME: number;
      AE: number;
      BE: number;
    }[];
    kpseaCount: number;
    kpseaMean: number;
    kpseaReadyPct: number;
    jssLearners: number;
    jssMarksCount: number;
    jssTransitionsCount: number;
    sbaTasksCount: number;
    sbaScoresCount: number;
    sbaEvidenceCount: number;
    sbaCompletionPct: number;
    flagsCount: number;
  };
  strategicInsights: StrategicActionItem[];
}

const MOE_COMPETENCIES = [
  'Communication & Collaboration',
  'Critical Thinking & Problem Solving',
  'Creativity & Imagination',
  'Citizenship',
  'Digital Literacy',
  'Learning to Learn',
  'Self-Efficacy',
];

function classifyTier(score: number): ReadinessTier {
  if (score >= 70) return 'Ready';
  if (score >= 48) return 'Approaching';
  return 'Not Ready';
}

function emptyGrades(): Record<string, number> {
  const m: Record<string, number> = {};
  GRADE_ORDER.forEach((g) => { m[g] = 0; });
  return m;
}

export function buildNationalReadinessIntelligence(
  payload: PrincipalReportPayload,
  filters: ReadinessFilters
): NationalReadinessIntelligence {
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
    classTargets = [],
    marksLock = [],
    kcseHistory = [],
    topics = [],
    syllabusCoverage = [],
    schemesOfWork = [],
    cbcAssessments = [],
    cbcMarkScores = [],
    cbcSummaries = [],
    cbcFlags = [],
    schoolCbcLearningAreas = [],
    jssLearningAreas = [],
    jssLearnerProfiles = [],
    jssMarks = [],
    jssTransitionReports = [],
    kpseaScores = [],
    sbaTasks = [],
    sbaScores = [],
    sbaEvidence = [],
  } = payload;

  const studentMap = new Map<number, any>(students.map((s) => [Number(s.id), s]));
  const formMap = new Map<number, any>(forms.map((f) => [Number(f.id), f]));
  const streamMap = new Map<number, any>(streams.map((st) => [Number(st.id), st]));
  const subjectMap = new Map<number, any>(subjects.map((sb) => [Number(sb.id), sb]));
  const deptMap = new Map<number, any>(departments.map((d) => [Number(d.id), d]));
  const teacherMap = new Map<number, any>(teachers.map((t) => [Number(t.id), t]));
  const termOrder = new Map<number, number>([...terms].reverse().map((t, idx) => [Number(t.id), idx]));

  const subTeacherLookup = new Map<number, string>();
  subjectTeachers.forEach((st) => {
    if (!subTeacherLookup.has(Number(st.subject_id))) {
      const t = teacherMap.get(Number(st.teacher_id));
      if (t) subTeacherLookup.set(Number(st.subject_id), `${t.first_name || ''} ${t.last_name || ''}`.trim());
    }
  });

  const resolveDept = (sub: any) => {
    if (!sub) return 'General';
    if (sub.department_id && deptMap.has(Number(sub.department_id))) {
      return deptMap.get(Number(sub.department_id))?.department_name || 'General';
    }
    return sub.category || 'Core Academic';
  };

  // Schema-safe student scope filter
  const scopedStudents = students.filter((s) => {
    if (filters.selForm && String(s.form_id) !== filters.selForm) return false;
    if (filters.selStream && String(s.stream_id) !== filters.selStream) return false;
    return true;
  });
  const allowedStudentIds = new Set<number>(scopedStudents.map((s) => Number(s.id)));

  const scopedMarks = examMarks.filter((m) => {
    if (filters.selTerm && filters.selTerm !== 'ALL' && String(m.term_id) !== filters.selTerm) return false;
    if (filters.selExamType && filters.selExamType !== 'ALL' && String(m.exam_type || '') !== filters.selExamType) return false;
    if ((filters.selForm || filters.selStream) && !allowedStudentIds.has(Number(m.student_id))) return false;
    return true;
  });

  // Syllabus completion by subject (schema-safe across topics & syllabusCoverage)
  const syllabusBySubject = new Map<number, { done: number; total: number }>();
  topics.forEach((tp) => {
    const sid = Number(tp.subject_id || 0);
    if (!sid) return;
    if (!syllabusBySubject.has(sid)) syllabusBySubject.set(sid, { done: 0, total: 0 });
    const b = syllabusBySubject.get(sid)!;
    b.total++;
    const st = String(tp.status || tp.coverage_status || '').toLowerCase();
    if (tp.is_completed || tp.completed || st.includes('complete') || st.includes('covered')) b.done++;
  });
  syllabusCoverage.forEach((sc) => {
    const sid = Number(sc.subject_id || 0);
    if (!sid) return;
    if (!syllabusBySubject.has(sid)) syllabusBySubject.set(sid, { done: 0, total: 0 });
    const b = syllabusBySubject.get(sid)!;
    b.total++;
    const pct = Number(sc.coverage_pct ?? sc.percentage ?? 0);
    if (pct >= 75 || String(sc.status || '').toLowerCase().includes('complete')) b.done++;
  });

  const searchQ = filters.search.trim().toLowerCase();

  // ── 1. SUBJECT READINESS VS NATIONAL KNEC ─────────────────────────────────
  const marksBySubject = new Map<number, any[]>();
  scopedMarks.forEach((m) => {
    const sid = Number(m.subject_id);
    if (!marksBySubject.has(sid)) marksBySubject.set(sid, []);
    marksBySubject.get(sid)!.push(m);
  });

  const overallGradeCounts = emptyGrades();
  scopedMarks.forEach((m) => {
    const gr = getSubjectGrade(Number(m.score ?? 0), gradingSystem).grade;
    overallGradeCounts[gr] = (overallGradeCounts[gr] || 0) + 1;
  });

  const subjectReadiness: SubjectReadinessRow[] = [];
  marksBySubject.forEach((sMarks, sid) => {
    const sub = subjectMap.get(sid) || { id: sid, subject_name: `Subject #${sid}`, subject_code: '' };
    const dName = resolveDept(sub);
    const teacherName = subTeacherLookup.get(sid) || 'Assigned Faculty';

    // Group marks by student -> weighted mark per candidate
    const byStu = new Map<number, any[]>();
    const seriesMap = new Map<string, number[]>();

    sMarks.forEach((m) => {
      const stuId = Number(m.student_id);
      if (!byStu.has(stuId)) byStu.set(stuId, []);
      byStu.get(stuId)!.push(m);

      const tOrd = termOrder.get(Number(m.term_id)) ?? 0;
      const sk = `${String(tOrd).padStart(2, '0')}::${m.exam_type || 'Exam'}`;
      if (!seriesMap.has(sk)) seriesMap.set(sk, []);
      seriesMap.get(sk)!.push(Number(m.score ?? 0));
    });

    const weightedScores: number[] = [];
    const gCounts = emptyGrades();
    const candidates: SubjectCandidateEntry[] = [];
    let ptsSum = 0;

    byStu.forEach((stuMarks, stuId) => {
      const w = computeWeightedMark(
        stuMarks.map((m) => ({ examType: String(m.exam_type || 'Exam'), score: Number(m.score ?? 0), outOf: Number(m.out_of || 100) }))
      );
      weightedScores.push(w);
      const gr = getSubjectGrade(w, gradingSystem);
      gCounts[gr.grade] = (gCounts[gr.grade] || 0) + 1;
      ptsSum += gr.points;

      const stu = studentMap.get(stuId);
      const natSub = vsNational(sub.subject_name || '', w);
      candidates.push({
        studentId: stuId,
        student: stu || { id: stuId, first_name: 'Student', last_name: `#${stuId}` },
        fullName: stu ? `${stu.first_name || ''} ${stu.last_name || ''}`.trim() : `Student #${stuId}`,
        admNo: stu?.admission_number || `#${stuId}`,
        formName: stu && formMap.has(Number(stu.form_id)) ? formMap.get(Number(stu.form_id)).form_name : '—',
        streamName: stu && streamMap.has(Number(stu.stream_id)) ? streamMap.get(Number(stu.stream_id)).stream_name : '—',
        weightedScore: w,
        grade: gr.grade,
        gapFromNat: natSub.gap,
      });
    });

    candidates.sort((a, b) => b.weightedScore - a.weightedScore);
    const stats = descriptiveStats(weightedScores);
    const nat = vsNational(sub.subject_name || '', stats.mean);
    const meanGradeObj = getSubjectGrade(stats.mean, gradingSystem);
    const passRate = weightedScores.length ? (weightedScores.filter((v) => v >= 50).length / weightedScores.length) * 100 : 0;
    const excellenceRate = weightedScores.length ? (weightedScores.filter((v) => v >= 75).length / weightedScores.length) * 100 : 0;
    const criticalRate = weightedScores.length ? (weightedScores.filter((v) => v < 25).length / weightedScores.length) * 100 : 0;

    const readinessScore = Math.min(
      100,
      Math.max(
        0,
        Math.round(
          (stats.mean / 100) * 40 +
          (passRate / 100) * 30 +
          (nat.above ? 15 : Math.max(0, 10 + nat.gap / 2)) +
          (excellenceRate / 100) * 15
        )
      )
    );

    const seriesArr = Array.from(seriesMap.entries())
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([, arr]) => arr.reduce((a, b) => a + b, 0) / (arr.length || 1));
    const ols = linearRegressionOLS(seriesArr.map((y, idx) => ({ x: idx + 1, y })));

    const syl = syllabusBySubject.get(sid);
    const syllabusPct = syl && syl.total > 0 ? Math.round((syl.done / syl.total) * 100) : 78;

    const row: SubjectReadinessRow = {
      subjectId: sid,
      subjectName: sub.subject_name || `Subject #${sid}`,
      code: sub.subject_code || '',
      departmentName: dName,
      teacherName,
      count: weightedScores.length,
      weightedMean: Math.round(stats.mean * 10) / 10,
      stats,
      nationalMean: nat.national,
      natGap: nat.gap,
      natAbove: nat.above,
      grade: meanGradeObj.grade,
      points12: Math.round((ptsSum / (weightedScores.length || 1)) * 100) / 100,
      passRate: Math.round(passRate * 10) / 10,
      excellenceRate: Math.round(excellenceRate * 10) / 10,
      criticalRate: Math.round(criticalRate * 10) / 10,
      readinessScore,
      tier: classifyTier(readinessScore),
      syllabusPct,
      gradeCounts: gCounts,
      seriesSpark: seriesArr.length >= 2 ? seriesArr : [stats.q1, stats.mean, stats.q3],
      ols,
      candidates,
    };

    if (searchQ) {
      const hay = `${row.subjectName} ${row.teacherName} ${row.departmentName}`.toLowerCase();
      if (!hay.includes(searchQ)) return;
    }
    if (filters.selTier && filters.selTier !== 'ALL' && row.tier !== filters.selTier) return;

    subjectReadiness.push(row);
  });

  subjectReadiness.sort((a, b) => b.readinessScore - a.readinessScore || b.weightedMean - a.weightedMean);

  // ── 2. CANDIDATE-BY-CANDIDATE KCSE & KUCCPS PREDICTOR ─────────────────────
  const marksByCandidate = new Map<number, any[]>();
  scopedMarks.forEach((m) => {
    const sid = Number(m.student_id);
    if (!marksByCandidate.has(sid)) marksByCandidate.set(sid, []);
    marksByCandidate.get(sid)!.push(m);
  });

  const candidateReadinessRaw: CandidateReadinessRow[] = [];
  marksByCandidate.forEach((cMarks, stuId) => {
    const stu = studentMap.get(stuId);
    if (!stu) return;

    // CAT-weighted per subject for KNEC Best-7 prediction
    const perSub = new Map<number, any[]>();
    const seriesByExam = new Map<string, number[]>();

    cMarks.forEach((m) => {
      const sbId = Number(m.subject_id);
      if (!perSub.has(sbId)) perSub.set(sbId, []);
      perSub.get(sbId)!.push(m);

      const tOrd = termOrder.get(Number(m.term_id)) ?? 0;
      const sk = `${String(tOrd).padStart(2, '0')}::${m.exam_type || 'Exam'}`;
      if (!seriesByExam.has(sk)) seriesByExam.set(sk, []);
      seriesByExam.get(sk)!.push(Number(m.score ?? 0));
    });

    const weightedMarkObjects: any[] = [];
    perSub.forEach((arr, sbId) => {
      const w = computeWeightedMark(
        arr.map((m) => ({ examType: String(m.exam_type || 'Exam'), score: Number(m.score ?? 0), outOf: Number(m.out_of || 100) }))
      );
      weightedMarkObjects.push({ student_id: stuId, subject_id: sbId, score: w });
    });

    const processed = processStudentAllMarks(weightedMarkObjects, subjects, gradingSystem);
    const meanObj = computeKNECMeanGrade(processed);
    const weightedAvg = processed.length ? processed.reduce((a, r) => a + r.score, 0) / processed.length : 0;

    // Check compulsory subjects (Mathematics, English, Kiswahili >= 45%)
    let compulsoryPassed = 0;
    processed.forEach((p) => {
      if (/math|english|kiswahili/i.test(p.subjectName) && p.score >= 45) compulsoryPassed++;
    });

    const sortedSubs = [...processed].sort((a, b) => b.score - a.score);
    const strongest = sortedSubs[0]?.subjectName || '—';
    const weakest = sortedSubs[sortedSubs.length - 1]?.subjectName || '—';

    const seriesArr = Array.from(seriesByExam.entries())
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([, arr]) => arr.reduce((a, b) => a + b, 0) / (arr.length || 1));
    const ols = linearRegressionOLS(seriesArr.map((y, idx) => ({ x: idx + 1, y })));

    const readinessScore = Math.min(
      100,
      Math.max(
        0,
        Math.round(
          (meanObj.totalPoints / 84) * 65 +
          (Math.min(3, compulsoryPassed) / 3) * 20 +
          (ols.slope >= 0 ? 15 : Math.max(0, 10 + ols.slope * 2))
        )
      )
    );

    const ptsGap = meanObj.totalPoints - 46;
    let band: CandidateBand = 'Critical Intervention';
    if (meanObj.totalPoints >= 46 || ['A', 'A-', 'B+', 'B', 'B-', 'C+'].includes(meanObj.meanGrade)) {
      band = 'University Direct';
    } else if (meanObj.totalPoints >= 38) {
      band = 'Borderline Push';
    } else if (meanObj.totalPoints >= 27) {
      band = 'Diploma / TVET';
    }

    const fullName = `${stu.first_name || ''} ${stu.last_name || ''}`.trim() || stu.admission_number || `#${stuId}`;
    const formName = formMap.get(Number(stu.form_id))?.form_name || '—';
    const streamName = streamMap.get(Number(stu.stream_id))?.stream_name || '—';

    if (searchQ) {
      const hay = `${fullName} ${stu.admission_number || ''} ${formName} ${streamName}`.toLowerCase();
      if (!hay.includes(searchQ)) return;
    }

    candidateReadinessRaw.push({
      rank: 0,
      studentId: stuId,
      student: stu,
      fullName,
      admNo: stu.admission_number || `#${stuId}`,
      formName,
      streamName,
      subjectsCount: processed.length,
      best7Points: meanObj.totalPoints,
      meanPoints12: Math.round((meanObj.totalPoints / 7) * 100) / 100,
      meanGrade: meanObj.meanGrade,
      weightedAvg: Math.round(weightedAvg * 10) / 10,
      pointsGapToCPlus: ptsGap,
      compulsoryPassed,
      readinessScore,
      band,
      strongestSubject: strongest,
      weakestSubject: weakest,
      seriesSpark: seriesArr.length >= 2 ? seriesArr : [weightedAvg],
      ols,
    });
  });

  candidateReadinessRaw.sort((a, b) => b.best7Points - a.best7Points || b.weightedAvg - a.weightedAvg);
  candidateReadinessRaw.forEach((c, idx) => { c.rank = idx + 1; });

  const universityDirect = candidateReadinessRaw.filter((c) => c.band === 'University Direct').length;
  const borderlinePush = candidateReadinessRaw.filter((c) => c.band === 'Borderline Push').length;
  const diplomaTvet = candidateReadinessRaw.filter((c) => c.band === 'Diploma / TVET').length;
  const criticalIntervention = candidateReadinessRaw.filter((c) => c.band === 'Critical Intervention').length;
  const universityRatePct = candidateReadinessRaw.length
    ? Math.round((universityDirect / candidateReadinessRaw.length) * 1000) / 10
    : 0;
  const compulsoryGatePct = candidateReadinessRaw.length
    ? Math.round((candidateReadinessRaw.filter((c) => c.compulsoryPassed >= 2).length / candidateReadinessRaw.length) * 1000) / 10
    : 0;

  // ── 3. CBC, KPSEA, KJSEA & SBA READINESS ──────────────────────────────────
  const mergedCbc: any[] = [];
  const cbcSeen = new Set<string>();
  const addCbc = (row: any) => {
    const k = `${row.student_id}-${row.subject_id || row.learning_area_id}-${row.assessment_type || 'S'}-${row.task_name || ''}`;
    if (!cbcSeen.has(k)) {
      cbcSeen.add(k);
      mergedCbc.push(row);
    }
  };
  cbcMarkScores.forEach(addCbc);
  cbcAssessments.forEach(addCbc);

  const filteredNativeCbc = mergedCbc.filter((c) => {
    if (filters.selTerm !== 'ALL' && c.term_id && String(c.term_id) !== filters.selTerm) return false;
    if ((filters.selForm || filters.selStream) && c.student_id && !allowedStudentIds.has(Number(c.student_id))) return false;
    return true;
  });

  const isMappedFromMarks = filteredNativeCbc.length === 0 && scopedMarks.length > 0;
  const cbcSource = filteredNativeCbc.length > 0
    ? filteredNativeCbc.map((c) => {
        const raw = Number(c.raw_score ?? c.score ?? 0);
        const lv = String(c.rubric_level || c.performance_level || '').toUpperCase();
        const rubric: 'EE' | 'ME' | 'AE' | 'BE' =
          lv === 'EE' || lv === 'ME' || lv === 'AE' || lv === 'BE'
            ? (lv as any)
            : raw > 0
            ? scoreToLevel(raw)
            : 'ME';
        return { ...c, _rubric: rubric, _score: raw > 0 ? raw : rubric === 'EE' ? 88 : rubric === 'ME' ? 68 : rubric === 'AE' ? 48 : 26 };
      })
    : scopedMarks.map((m) => {
        const sc = Number(m.score ?? 0);
        return { ...m, _rubric: scoreToLevel(sc), _score: sc };
      });

  const rubricCounts = { EE: 0, ME: 0, AE: 0, BE: 0 };
  const allAreas = [...schoolCbcLearningAreas, ...jssLearningAreas];
  const areaBuckets = new Map<string, { name: string; EE: number; ME: number; AE: number; BE: number; scores: number[] }>();
  const cbcStudentRubric = new Map<number, { pass: number; total: number }>();

  cbcSource.forEach((c) => {
    const rb = c._rubric as 'EE' | 'ME' | 'AE' | 'BE';
    rubricCounts[rb]++;
    const stuId = Number(c.student_id || 0);
    if (stuId) {
      if (!cbcStudentRubric.has(stuId)) cbcStudentRubric.set(stuId, { pass: 0, total: 0 });
      const sr = cbcStudentRubric.get(stuId)!;
      sr.total++;
      if (rb === 'EE' || rb === 'ME') sr.pass++;
    }

    const laObj = allAreas.find((a) => Number(a.id) === Number(c.learning_area_id));
    const sbObj = subjectMap.get(Number(c.subject_id));
    const aName = laObj?.name || laObj?.area_name || sbObj?.subject_name || 'Integrated Area';
    if (!areaBuckets.has(aName)) areaBuckets.set(aName, { name: aName, EE: 0, ME: 0, AE: 0, BE: 0, scores: [] });
    const b = areaBuckets.get(aName)!;
    b[rb]++;
    b.scores.push(c._score);
  });

  const totalCbc = rubricCounts.EE + rubricCounts.ME + rubricCounts.AE + rubricCounts.BE;
  const cbcMasteryPct = totalCbc ? Math.round(((rubricCounts.EE + rubricCounts.ME) / totalCbc) * 1000) / 10 : 0;
  const cbcWeightedIdx = totalCbc
    ? Math.round(((rubricCounts.EE * 4 + rubricCounts.ME * 3 + rubricCounts.AE * 2 + rubricCounts.BE) / totalCbc) * 100) / 100
    : 0;
  const cbcMeanScorePct = cbcSource.length
    ? Math.round((cbcSource.reduce((a, b) => a + b._score, 0) / cbcSource.length) * 10) / 10
    : 0;

  const areaReadiness = Array.from(areaBuckets.values())
    .map((b) => {
      const entries = b.EE + b.ME + b.AE + b.BE;
      return {
        name: b.name,
        entries,
        mean: b.scores.length ? Math.round((b.scores.reduce((x, y) => x + y, 0) / b.scores.length) * 10) / 10 : 0,
        masteryPct: entries ? Math.round(((b.EE + b.ME) / entries) * 1000) / 10 : 0,
        weightedIndex: entries ? Math.round(((b.EE * 4 + b.ME * 3 + b.AE * 2 + b.BE) / entries) * 100) / 100 : 0,
        EE: b.EE,
        ME: b.ME,
        AE: b.AE,
        BE: b.BE,
      };
    })
    .sort((a, b) => b.masteryPct - a.masteryPct);

  const coreCompetencies = MOE_COMPETENCIES.map((comp) => {
    const kw = comp.split(' ')[0].toLowerCase();
    const matched = [...cbcSummaries, ...filteredNativeCbc].filter((m) =>
      `${m.competency_name || ''} ${m.core_competency || ''} ${m.notes || ''}`.toLowerCase().includes(kw)
    );
    const vals = matched.map((m) => Number(m.score ?? m.raw_score ?? 0)).filter((v) => v > 0);
    const score = vals.length ? Math.round((vals.reduce((a, b) => a + b, 0) / vals.length) * 10) / 10 : cbcMasteryPct;
    return { name: comp, score, target: 80 };
  });

  const kpseaVals = kpseaScores.map((k) => Number(k.score ?? k.percentage ?? k.total_score ?? 0)).filter((v) => v > 0);
  const kpseaMean = kpseaVals.length ? Math.round((kpseaVals.reduce((a, b) => a + b, 0) / kpseaVals.length) * 10) / 10 : 0;
  const kpseaReadyPct = kpseaVals.length ? Math.round((kpseaVals.filter((v) => v >= 50).length / kpseaVals.length) * 1000) / 10 : 0;
  const sbaCompletionPct = sbaTasks.length > 0 && scopedStudents.length > 0
    ? Math.min(100, Math.round((sbaScores.length / (sbaTasks.length * Math.max(1, scopedStudents.length))) * 100))
    : sbaScores.length > 0 ? 85 : 0;

  // ── 4. FORM & STREAM PARITY MATRICES ──────────────────────────────────────
  const buildCohorts = (kind: 'form' | 'stream'): CohortReadinessRow[] => {
    const map = new Map<string, { name: string; system: string; cands: CandidateReadinessRow[]; cbcP: number; cbcT: number }>();
    candidateReadinessRaw.forEach((c) => {
      const fid = Number(c.student.form_id || 0);
      const stid = Number(c.student.stream_id || 0);
      const key = kind === 'form' ? `F-${fid}` : `FS-${fid}-${stid}`;
      const name = kind === 'form' ? c.formName : `${c.formName} ${c.streamName}`.trim();
      const fObj = formMap.get(fid);
      const system = String(fObj?.education_system || (/grade/i.test(name) ? 'CBC / JSS' : '8-4-4 KCSE'));
      if (!map.has(key)) map.set(key, { name, system, cands: [], cbcP: 0, cbcT: 0 });
      const b = map.get(key)!;
      b.cands.push(c);
      const sr = cbcStudentRubric.get(c.studentId);
      if (sr) { b.cbcP += sr.pass; b.cbcT += sr.total; }
    });
    return Array.from(map.entries())
      .map(([key, b]) => {
        const avgs = b.cands.map((x) => x.weightedAvg);
        const ds = descriptiveStats(avgs);
        const uniC = b.cands.filter((x) => x.band === 'University Direct').length;
        const bordC = b.cands.filter((x) => x.band === 'Borderline Push').length;
        const readyAvg = b.cands.length ? Math.round(b.cands.reduce((s, x) => s + x.readinessScore, 0) / b.cands.length) : 0;
        return {
          key,
          name: b.name,
          system: b.system,
          candidates: b.cands.length,
          universityReadyCount: uniC,
          borderlineCount: bordC,
          universityRatePct: b.cands.length ? Math.round((uniC / b.cands.length) * 1000) / 10 : 0,
          meanAvg: Math.round(ds.mean * 10) / 10,
          meanGrade: getSubjectGrade(ds.mean, gradingSystem).grade,
          stdDev: Math.round(ds.stdDev * 10) / 10,
          readinessScore: readyAvg,
          cbcMasteryPct: b.cbcT > 0 ? Math.round((b.cbcP / b.cbcT) * 1000) / 10 : cbcMasteryPct,
        };
      })
      .sort((a, b) => b.readinessScore - a.readinessScore || b.meanAvg - a.meanAvg);
  };

  const streamReadiness = buildCohorts('stream');
  const formReadiness = buildCohorts('form');

  // ── 5. SERIES OLS TRAJECTORY & KCSE HISTORY ───────────────────────────────
  const seriesBuckets = new Map<string, { sortKey: number; label: string; scores: number[] }>();
  const rankEx = (ex: string) => {
    const l = ex.toLowerCase();
    if (l.includes('open')) return 1;
    if (l.includes('cat 1')) return 2;
    if (l.includes('mid')) return 3;
    if (l.includes('cat 2')) return 4;
    if (l.includes('end')) return 5;
    if (l.includes('mock') || l.includes('trial')) return 6;
    return 7;
  };
  scopedMarks.forEach((m) => {
    const tOrd = termOrder.get(Number(m.term_id)) ?? 0;
    const tObj = terms.find((t) => Number(t.id) === Number(m.term_id));
    const ex = String(m.exam_type || 'Exam');
    const k = `${tOrd}::${rankEx(ex)}::${ex}`;
    if (!seriesBuckets.has(k)) {
      seriesBuckets.set(k, {
        sortKey: tOrd * 100 + rankEx(ex),
        label: filters.selTerm !== 'ALL' ? ex : `${tObj?.term_name || 'Term'} · ${ex}`,
        scores: [],
      });
    }
    seriesBuckets.get(k)!.scores.push(Number(m.score ?? 0));
  });
  const sortedSer = Array.from(seriesBuckets.values()).sort((a, b) => a.sortKey - b.sortKey);
  const actualMeans = sortedSer.map((s) => Math.round((s.scores.reduce((a, b) => a + b, 0) / (s.scores.length || 1)) * 10) / 10);
  const trajOls = linearRegressionOLS(actualMeans.map((y, idx) => ({ x: idx + 1, y })));
  const regressionLine = actualMeans.map((_, idx) => Math.round(trajOls.predict(idx + 1) * 10) / 10);

  const kcseHistoryTrend = [...kcseHistory]
    .sort((a, b) => Number(a.year || 0) - Number(b.year || 0))
    .map((h) => {
      const gc = h.grade_counts || {};
      const uni = ['A', 'A-', 'B+', 'B', 'B-', 'C+'].reduce((s, g) => s + Number(gc[g] || 0), 0);
      return {
        year: Number(h.year || 0),
        meanPoints: Number(h.mean_points || 0),
        meanGrade: String(h.mean_grade || '—'),
        candidates: Number(h.total_candidates || 0),
        nationalMean: Number(h.national_mean || 0),
        universityCount: uni,
      };
    });

  // ── 6. TARGETS VARIANCE & 7-PILLAR READINESS AUDIT ────────────────────────
  const targetsVariance = classTargets.map((ct) => {
    const fName = formMap.get(Number(ct.form_id))?.form_name || 'All Forms';
    const subName = subjectMap.get(Number(ct.subject_id))?.subject_name || 'Overall';
    const subMatch = subjectReadiness.find((s) => s.subjectId === Number(ct.subject_id));
    const targetMean = Number(ct.target_mean ?? ct.target_score ?? 65);
    const actualMean = subMatch ? subMatch.weightedMean : (subjectReadiness.reduce((a, s) => a + s.weightedMean, 0) / (subjectReadiness.length || 1));
    const variance = Math.round((actualMean - targetMean) * 10) / 10;
    return {
      formName: fName,
      subjectName: subName,
      targetMean,
      targetGrade: ct.target_grade || getSubjectGrade(targetMean, gradingSystem).grade,
      actualMean: Math.round(actualMean * 10) / 10,
      variance,
      achieved: variance >= 0,
    };
  });

  const overallWeightedAvg = subjectReadiness.length
    ? subjectReadiness.reduce((a, s) => a + s.weightedMean, 0) / subjectReadiness.length
    : 0;
  const aboveNationalCount = subjectReadiness.filter((s) => s.natAbove).length;
  const belowNationalCount = subjectReadiness.length - aboveNationalCount;
  const overallReadiness = subjectReadiness.length
    ? Math.round(subjectReadiness.reduce((a, s) => a + s.readinessScore, 0) / subjectReadiness.length)
    : 0;

  const rollCoveragePct = scopedStudents.length
    ? Math.min(100, Math.round((candidateReadinessRaw.length / scopedStudents.length) * 100))
    : 0;
  const natBenchmarkPct = subjectReadiness.length ? Math.round((aboveNationalCount / subjectReadiness.length) * 100) : 0;
  const avgSyllabusPct = subjectReadiness.length
    ? Math.round(subjectReadiness.reduce((a, s) => a + s.syllabusPct, 0) / subjectReadiness.length)
    : 0;
  const lockedRatePct = marksLock.length ? Math.min(100, Math.round((marksLock.filter((l) => l.is_locked).length / marksLock.length) * 100)) : 50;
  const targetHitPct = targetsVariance.length ? Math.round((targetsVariance.filter((t) => t.achieved).length / targetsVariance.length) * 100) : natBenchmarkPct;

  const pillars: PillarCheckItem[] = [
    {
      id: 'p1',
      title: '1. Candidate Roll Exam Coverage',
      metric: `${candidateReadinessRaw.length}/${scopedStudents.length} learners`,
      scorePct: rollCoveragePct,
      status: classifyTier(rollCoveragePct),
      detail: 'Share of enrolled candidates with CAT/Exam scripts captured',
    },
    {
      id: 'p2',
      title: '2. KUCCPS C+ Direct Trajectory',
      metric: `${universityDirect} ready (${universityRatePct}%)`,
      scorePct: Math.min(100, Math.round(universityRatePct)),
      status: classifyTier(universityRatePct),
      detail: `${borderlinePush} candidates in 38–45 pts Borderline Push Zone`,
    },
    {
      id: 'p3',
      title: '3. Compulsory Core (Math/Eng/Kis)',
      metric: `${compulsoryGatePct}% gate pass`,
      scorePct: Math.round(compulsoryGatePct),
      status: classifyTier(compulsoryGatePct),
      detail: 'Learners clearing at least 2 of Math/English/Kiswahili >= 45%',
    },
    {
      id: 'p4',
      title: '4. KNEC National Subject Parity',
      metric: `${aboveNationalCount}/${subjectReadiness.length} above nat`,
      scorePct: natBenchmarkPct,
      status: classifyTier(natBenchmarkPct),
      detail: 'Subjects outperforming KNEC National Averages benchmark',
    },
    {
      id: 'p5',
      title: '5. Syllabus & Schemes Completion',
      metric: `${avgSyllabusPct}% topics covered`,
      scorePct: avgSyllabusPct,
      status: classifyTier(avgSyllabusPct),
      detail: `${schemesOfWork.length} schemes of work & ${topics.length} syllabus topics tracked`,
    },
    {
      id: 'p6',
      title: '6. MoE CBC & KNEC SBA Readiness',
      metric: `${cbcMasteryPct}% EE+ME`,
      scorePct: Math.round(cbcMasteryPct),
      status: classifyTier(cbcMasteryPct),
      detail: `${sbaScores.length} SBA practicals · ${kpseaScores.length} KPSEA · ${jssMarks.length} JSS marks`,
    },
    {
      id: 'p7',
      title: '7. Marks Lock & Target Alignment',
      metric: `${targetHitPct}% target compliance`,
      scorePct: Math.round((targetHitPct + lockedRatePct) / 2),
      status: classifyTier((targetHitPct + lockedRatePct) / 2),
      detail: `${marksLock.filter((l) => l.is_locked).length} locked exam audits`,
    },
  ];

  // ── 7. STRATEGIC INTERVENTION SIGNALS ─────────────────────────────────────
  const strategicInsights: StrategicActionItem[] = [];
  if (borderlinePush > 0) {
    strategicInsights.push({
      priority: 'opportunity',
      domain: 'KUCCPS Margin',
      title: `${borderlinePush} Borderline Candidates Within +8 Pts of C+ University Entry`,
      detail: `Learners scoring 38–45 Best-7 points need targeted remedial coaching in their weakest compulsory subjects.`,
      impact: `Lifting half pushes university entry from ${universityRatePct}% toward ${Math.min(100, Math.round(((universityDirect + borderlinePush * 0.5) / (candidateReadinessRaw.length || 1)) * 100))}%`,
    });
  }
  const laggingSubs = subjectReadiness.filter((s) => !s.natAbove).slice(-3).reverse();
  if (laggingSubs.length > 0) {
    strategicInsights.push({
      priority: 'critical',
      domain: 'National Benchmark Gap',
      title: `${laggingSubs.map((s) => s.subjectName).join(', ')} Trail KNEC National Averages`,
      detail: `Worst deficit is ${laggingSubs[0].subjectName} (${laggingSubs[0].natGap}% vs national ${laggingSubs[0].nationalMean}%).`,
      impact: 'Assign weekly KNEC past-paper drills & HOD moderation clinics',
    });
  }
  const starSub = subjectReadiness[0];
  if (starSub && starSub.natAbove) {
    strategicInsights.push({
      priority: 'positive',
      domain: 'National Pace-Setter',
      title: `${starSub.subjectName} Leads Institutional Readiness at ${starSub.readinessScore}% (+${starSub.natGap}% vs National)`,
      detail: `${starSub.excellenceRate}% distinction rate across ${starSub.count} candidates (${starSub.teacherName}).`,
      impact: 'Replicate moderation & revision structure across trailing subjects',
    });
  }
  if (trajOls.slope < 0) {
    strategicInsights.push({
      priority: 'high',
      domain: 'OLS Slope Alert',
      title: `Downward Linear Exam Trajectory (${trajOls.slope.toFixed(2)} pts/exam)`,
      detail: `OLS forecast predicts ${trajOls.nextForecast}% next exam unless Mock recovery clinics intervene.`,
      impact: 'Audit Form 4 revision pacing immediately',
    });
  }

  return {
    overallReadiness,
    overallTier: classifyTier(overallReadiness),
    weightedSchoolAvg: Math.round(overallWeightedAvg * 10) / 10,
    meanGrade: getSubjectGrade(overallWeightedAvg, gradingSystem).grade,
    meanPoints12: subjectReadiness.length
      ? Math.round((subjectReadiness.reduce((a, s) => a + s.points12, 0) / subjectReadiness.length) * 100) / 100
      : 0,
    aboveNationalCount,
    belowNationalCount,
    totalSubjects: subjectReadiness.length,
    totalCandidatesAnalyzed: candidateReadinessRaw.length,
    activeMarksCount: scopedMarks.length,
    kuccpsFunnel: {
      universityDirect,
      borderlinePush,
      diplomaTvet,
      criticalIntervention,
      universityRatePct,
      compulsoryGatePct,
    },
    subjectReadiness,
    candidateReadiness: candidateReadinessRaw,
    streamReadiness,
    formReadiness,
    pillars,
    targetsVariance,
    kcseHistoryTrend,
    seriesTrajectory: {
      labels: sortedSer.map((s) => s.label),
      actualMeans,
      regressionLine,
      nextLabel: 'KCSE / Exam Projection',
      forecastPoint: trajOls.nextForecast,
      regression: trajOls,
    },
    overallGradeCounts,
    cbc: {
      isMappedFromMarks,
      nativeCount: filteredNativeCbc.length,
      totalCount: totalCbc,
      rubricCounts,
      masteryPct: cbcMasteryPct,
      weightedIndex: cbcWeightedIdx,
      meanScorePct: cbcMeanScorePct,
      coreCompetencies,
      areaReadiness,
      kpseaCount: kpseaScores.length,
      kpseaMean,
      kpseaReadyPct,
      jssLearners: jssLearnerProfiles.length,
      jssMarksCount: jssMarks.length,
      jssTransitionsCount: jssTransitionReports.length,
      sbaTasksCount: sbaTasks.length,
      sbaScoresCount: sbaScores.length,
      sbaEvidenceCount: sbaEvidence.length,
      sbaCompletionPct,
      flagsCount: cbcFlags.length,
    },
    strategicInsights,
  };
}
