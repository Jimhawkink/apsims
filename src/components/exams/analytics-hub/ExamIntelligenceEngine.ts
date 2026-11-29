import {
  GRADE_ORDER,
  getSubjectGrade,
  vsNational,
  processStudentAllMarks,
  computeKNECMeanGrade,
} from '@/lib/knec-grading';
import { PrincipalReportPayload } from '@/components/exams/principal-report/types';
import {
  linearRegressionOLS,
  descriptiveStats,
  buildClassStreamGradeSchoolComparison,
  buildMassiveTeacherIntelligence,
  LinearRegressionResult,
  DescriptiveStats,
} from '@/components/exams/principal-report/AnalyticsMathEngine';

export interface HubFilters {
  selTerm: string;
  selForm: string;
  selStream: string;
  selExamType: string;
  selSubject: string;
}

export interface DiagnosticInsight {
  severity: 'critical' | 'warning' | 'positive' | 'info';
  domain: '8-4-4' | 'CBC' | 'Parity' | 'Linear' | 'Integrity' | 'Readiness';
  title: string;
  detail: string;
  recommendation: string;
}

export interface SubjectHeatmapRow {
  subjectId: number;
  subjectName: string;
  code: string;
  category: string;
  teacherName: string;
  entries: number;
  stats: DescriptiveStats;
  grade: string;
  points: number;
  difficultyIndex: number;
  vsNationalGap: number;
  aboveNational: boolean;
  gradeCounts: Record<string, number>;
  histogramBins: number[];
}

export interface ExamAnomalyItem {
  id: string;
  studentId: number;
  studentName: string;
  admNo: string;
  formStream: string;
  subjectName: string;
  examType: string;
  score: number;
  subjectMean: number;
  studentMean: number;
  zScore: number;
  reason: string;
  severity: 'High' | 'Medium';
}

export interface MarksCompletionRow {
  subjectId: number;
  subjectName: string;
  expectedStudents: number;
  enteredCount: number;
  missingCount: number;
  completionPct: number;
  meanScore: number;
}

export interface DualCurriculumIntelligence {
  // 8-4-4 Core Metrics
  totalStudents: number;
  activeMarksCount: number;
  schoolStats: DescriptiveStats;
  meanGrade: string;
  meanPoints12: number;
  gradeDistribution: Record<string, number>;
  decileHistogram: number[];
  kuccpsTiers: {
    degreeQualified: number; // C+ and above (>= 46 pts or avg >= 50 / meanGrade in A..C+)
    diplomaQualified: number; // C / C- (33..45 pts)
    certificateTier: number; // D+ / D (21..32 pts)
    artisanSupportTier: number; // D- / E (< 21 pts)
    degreeRatePct: number;
  };
  studentMeritList: {
    rank: number;
    student: any;
    admNo: string;
    fullName: string;
    formName: string;
    streamName: string;
    subjectsCount: number;
    totalPoints: number;
    meanPoints: number;
    meanGrade: string;
    avgScore: number;
    best7: any[];
    weakestSubject: string;
    strongestSubject: string;
    kuccpsBand: string;
    regression: LinearRegressionResult;
  }[];
  topStudents: any[];
  atRiskStudents: any[];
  subjectHeatmap: SubjectHeatmapRow[];
  departmentStats: {
    name: string;
    subjectsCount: number;
    entries: number;
    mean: number;
    passRate: number;
    grade: string;
  }[];

  // CBC, JSS, KPSEA, SBA & Senior School Pathways
  cbc: {
    totalAssessments: number;
    totalCompetencySummaries: number;
    totalMarkScores: number;
    rubricCounts: { EE: number; ME: number; AE: number; BE: number };
    masteryPct: number;
    meanScorePct: number;
    learningAreaStats: {
      id: number;
      name: string;
      code: string;
      entries: number;
      mean: number;
      EE: number;
      ME: number;
      AE: number;
      BE: number;
      masteryPct: number;
    }[];
    strandHeatmap: {
      strandName: string;
      areaName: string;
      entries: number;
      EE: number;
      ME: number;
      AE: number;
      BE: number;
      masteryPct: number;
    }[];
    coreCompetencies: { name: string; score: number; target: number; count: number }[];
    gradeRubricBreakdown: {
      gradeName: string;
      entries: number;
      EE: number;
      ME: number;
      AE: number;
      BE: number;
      masteryPct: number;
    }[];
    pathways: {
      name: string;
      code: string;
      subjectCount: number;
      studentCount: number;
      meanScore: number;
    }[];
    jssStats: {
      learnersCount: number;
      marksCount: number;
      jssMean: number;
      satTasksCount: number;
      satScoresCount: number;
      transitionsCount: number;
      kpseaCount: number;
      kpseaMean: number;
      sbaTasksCount: number;
      sbaScoresCount: number;
      sbaEvidenceCount: number;
    };
    activeFlags: {
      id: any;
      studentName: string;
      subjectName: string;
      rubricLevel: string;
      rawScore: any;
      status: string;
      createdAt: string;
    }[];
    teacherNotesCount: number;
  };

  // Multi-Level Comparatives, OLS Regression, Integrity & Completion
  comparative: ReturnType<typeof buildClassStreamGradeSchoolComparison>;
  teachersSummary: ReturnType<typeof buildMassiveTeacherIntelligence>;
  anomalies: ExamAnomalyItem[];
  integrityScore: number;
  marksCompletion: MarksCompletionRow[];
  overallCompletionPct: number;
  locksAudit: any[];
  releasesAudit: any[];
  targetsVariance: {
    formName: string;
    subjectName: string;
    targetMean: number;
    targetGrade: string;
    actualMean: number;
    variance: number;
    achieved: boolean;
  }[];
  diagnostics: DiagnosticInsight[];
}

function normalizeRubric(level: any): 'EE' | 'ME' | 'AE' | 'BE' | null {
  const s = String(level || '').trim().toUpperCase();
  if (s === 'EE' || s.startsWith('EXCEED')) return 'EE';
  if (s === 'ME' || s.startsWith('MEET')) return 'ME';
  if (s === 'AE' || s.startsWith('APPROACH')) return 'AE';
  if (s === 'BE' || s.startsWith('BELOW')) return 'BE';
  return null;
}

function rubricToPct(r: 'EE' | 'ME' | 'AE' | 'BE' | null): number {
  if (r === 'EE') return 88;
  if (r === 'ME') return 68;
  if (r === 'AE') return 48;
  if (r === 'BE') return 26;
  return 0;
}

const MOE_CORE_COMPETENCIES = [
  'Communication & Collaboration',
  'Critical Thinking & Problem Solving',
  'Creativity & Imagination',
  'Citizenship',
  'Digital Literacy',
  'Learning to Learn',
  'Self-Efficacy',
];

export function buildDualCurriculumIntelligence(
  payload: PrincipalReportPayload,
  filters: HubFilters
): DualCurriculumIntelligence {
  const {
    students,
    forms,
    streams,
    subjects,
    departments,
    examMarks,
    gradingSystem,
    teachers,
    subjectTeachers,
    classTargets,
    marksLock,
    reportReleases,
    cbcAssessments,
    cbcSummaries: cbcCompetencySummaries,
    cbcFlags,
    cbcMarkScores,
    cbcPathways,
    cbcPathwaySubjects,
    cbcSeniorPathways,
    cbcStudentSubjects,
    cbcTeacherNotes,
    schoolCbcLearningAreas,
    schoolCbcStrands,
    jssLearningAreas,
    jssLearnerProfiles,
    jssMarks,
    jssSatTasks,
    jssSatScores,
    jssTransitionReports,
    kpseaScores,
    sbaTasks,
    sbaScores,
    sbaEvidence,
    studentSubjects844,
  } = payload;

  const studentMap = new Map<number, any>(students.map((s) => [s.id, s]));
  const formMap = new Map<number, any>(forms.map((f) => [f.id, f]));
  const streamMap = new Map<number, any>(streams.map((st) => [st.id, st]));
  const subjectMap = new Map<number, any>(subjects.map((sb) => [sb.id, sb]));
  const teacherMap = new Map<number, any>(teachers.map((t) => [t.id, t]));

  const filteredStudents = students.filter((s) => {
    if (filters.selForm && String(s.form_id) !== filters.selForm) return false;
    if (filters.selStream && String(s.stream_id) !== filters.selStream) return false;
    return true;
  });
  const allowedStudentIds = new Set(filteredStudents.map((s) => s.id));

  const filteredMarks = examMarks.filter((m) => {
    if (filters.selTerm !== 'ALL' && String(m.term_id) !== filters.selTerm) return false;
    if (filters.selExamType !== 'ALL' && m.exam_type !== filters.selExamType) return false;
    if (filters.selSubject && String(m.subject_id) !== filters.selSubject) return false;
    if (!allowedStudentIds.has(m.student_id)) return false;
    return true;
  });

  const allScores = filteredMarks.map((m) => Number(m.score ?? m.marks ?? 0));
  const schoolStats = descriptiveStats(allScores);
  const meanGradeObj = getSubjectGrade(schoolStats.mean, gradingSystem);

  // Decile score histogram
  const decileHistogram = Array.from({ length: 10 }, () => 0);
  allScores.forEach((sc) => {
    const idx = sc >= 100 ? 9 : Math.max(0, Math.min(9, Math.floor(sc / 10)));
    decileHistogram[idx]++;
  });

  // 8-4-4 Student Weighted Best-7 Merit Engine
  const studentMeritList = filteredStudents
    .map((stu) => {
      const sm = filteredMarks.filter((m) => m.student_id === stu.id);
      if (!sm.length) return null;
      const normMarks = sm.map((m) => ({ ...m, score: Number(m.score ?? m.marks ?? 0) }));
      const processed = processStudentAllMarks(normMarks, subjects, gradingSystem);
      const knec = computeKNECMeanGrade(processed);
      const avgScore = processed.reduce((a, r) => a + r.score, 0) / (processed.length || 1);
      const sortedSubs = [...processed].sort((a, b) => b.score - a.score);

      // Student chronological trajectory regression
      const pMap = new Map<string, { sort: number; vals: number[] }>();
      normMarks.forEach((m) => {
        const k = `T${m.term_id || 1}-${m.exam_type || 'Exam'}`;
        if (!pMap.has(k)) {
          const w = Number(m.term_id || 1) * 100 + (/cat\s*1/i.test(m.exam_type || '') ? 10 : /cat\s*2/i.test(m.exam_type || '') ? 20 : /mid/i.test(m.exam_type || '') ? 30 : 40);
          pMap.set(k, { sort: w, vals: [] });
        }
        pMap.get(k)!.vals.push(m.score);
      });
      const regPts = Array.from(pMap.values())
        .sort((a, b) => a.sort - b.sort)
        .map((p, idx) => ({ x: idx, y: p.vals.reduce((a, b) => a + b, 0) / p.vals.length }));

      const mg = knec.meanGrade;
      const kuccpsBand =
        ['A', 'A-', 'B+', 'B', 'B-', 'C+'].includes(mg)
          ? 'KUCCPS Degree (C+ & Above)'
          : ['C', 'C-'].includes(mg)
          ? 'KNEC Diploma Tier (C / C-)'
          : ['D+', 'D'].includes(mg)
          ? 'Craft Certificate Tier (D+ / D)'
          : 'Artisan / Coaching Priority';

      return {
        rank: 0,
        student: stu,
        admNo: stu.admission_number || stu.admission_no || String(stu.id),
        fullName: `${stu.first_name || ''} ${stu.last_name || ''}`.trim(),
        formName: formMap.get(stu.form_id)?.form_name || '—',
        streamName: streamMap.get(stu.stream_id)?.stream_name || '—',
        subjectsCount: processed.length,
        totalPoints: knec.totalPoints,
        meanPoints: Math.round((knec.totalPoints / Math.max(1, knec.best7.length)) * 100) / 100,
        meanGrade: mg,
        avgScore: Math.round(avgScore * 10) / 10,
        best7: knec.best7,
        strongestSubject: sortedSubs[0] ? `${sortedSubs[0].subjectName} (${sortedSubs[0].score.toFixed(0)}%)` : '—',
        weakestSubject: sortedSubs.length > 1 ? `${sortedSubs[sortedSubs.length - 1].subjectName} (${sortedSubs[sortedSubs.length - 1].score.toFixed(0)}%)` : '—',
        kuccpsBand,
        regression: linearRegressionOLS(regPts),
      };
    })
    .filter(Boolean)
    .sort((a: any, b: any) => {
      const ai = GRADE_ORDER.indexOf(a.meanGrade);
      const bi = GRADE_ORDER.indexOf(b.meanGrade);
      return ai - bi || b.totalPoints - a.totalPoints || b.avgScore - a.avgScore;
    }) as DualCurriculumIntelligence['studentMeritList'];

  studentMeritList.forEach((s, i) => { s.rank = i + 1; });

  const gradeDistribution: Record<string, number> = {};
  GRADE_ORDER.forEach((g) => { gradeDistribution[g] = 0; });
  studentMeritList.forEach((s) => {
    gradeDistribution[s.meanGrade] = (gradeDistribution[s.meanGrade] || 0) + 1;
  });

  const degreeQualified = studentMeritList.filter((s) => ['A', 'A-', 'B+', 'B', 'B-', 'C+'].includes(s.meanGrade)).length;
  const diplomaQualified = studentMeritList.filter((s) => ['C', 'C-'].includes(s.meanGrade)).length;
  const certificateTier = studentMeritList.filter((s) => ['D+', 'D'].includes(s.meanGrade)).length;
  const artisanSupportTier = studentMeritList.filter((s) => ['D-', 'E'].includes(s.meanGrade)).length;

  const meanPoints12 = studentMeritList.length
    ? Math.round((studentMeritList.reduce((sum, s) => sum + s.meanPoints, 0) / studentMeritList.length) * 100) / 100
    : meanGradeObj.points;

  const topStudents = studentMeritList.slice(0, 15);
  const atRiskStudents = studentMeritList
    .filter((s) => s.avgScore < 45 || GRADE_ORDER.indexOf(s.meanGrade) >= 8)
    .sort((a, b) => a.avgScore - b.avgScore);

  // Subject × Grade A..E Heatmap + Difficulty Index
  const subjectHeatmap: SubjectHeatmapRow[] = subjects
    .filter((sb) => !filters.selSubject || String(sb.id) === filters.selSubject)
    .map((sb) => {
      const sm = filteredMarks.filter((m) => Number(m.subject_id) === Number(sb.id));
      if (!sm.length) return null;
      const scores = sm.map((m) => Number(m.score ?? m.marks ?? 0));
      const dStats = descriptiveStats(scores);
      const gr = getSubjectGrade(dStats.mean, gradingSystem);
      const nat = vsNational(sb.subject_name, dStats.mean);

      const gCounts: Record<string, number> = {};
      GRADE_ORDER.forEach((g) => { gCounts[g] = 0; });
      const bins = Array.from({ length: 10 }, () => 0);
      scores.forEach((sc) => {
        const g = getSubjectGrade(sc, gradingSystem).grade;
        gCounts[g] = (gCounts[g] || 0) + 1;
        const bIdx = sc >= 100 ? 9 : Math.max(0, Math.min(9, Math.floor(sc / 10)));
        bins[bIdx]++;
      });

      const link = subjectTeachers.find((st) => Number(st.subject_id) === Number(sb.id) && (!filters.selForm || !st.form_id || String(st.form_id) === filters.selForm));
      const tch = link ? teacherMap.get(link.teacher_id) : null;

      return {
        subjectId: sb.id,
        subjectName: sb.subject_name,
        code: sb.subject_code || '',
        category: sb.category || sb.department || 'General',
        teacherName: tch ? `${tch.first_name} ${tch.last_name}` : (sm[0]?.entered_by_name || 'Unassigned'),
        entries: dStats.count,
        stats: dStats,
        grade: gr.grade,
        points: gr.points,
        difficultyIndex: Math.round((100 - dStats.passRate) * 10) / 10,
        vsNationalGap: nat.gap,
        aboveNational: nat.above,
        gradeCounts: gCounts,
        histogramBins: bins,
      };
    })
    .filter(Boolean)
    .sort((a: any, b: any) => b.stats.mean - a.stats.mean) as SubjectHeatmapRow[];

  // Departmental rollup
  const deptBuckets = new Map<string, { subjectsCount: number; scores: number[] }>();
  subjectHeatmap.forEach((sh) => {
    const depObj = departments.find((d) => Number(d.id) === Number(subjectMap.get(sh.subjectId)?.department_id));
    const dName = depObj?.department_name || depObj?.name || sh.category || 'Academic Core';
    if (!deptBuckets.has(dName)) deptBuckets.set(dName, { subjectsCount: 0, scores: [] });
    const b = deptBuckets.get(dName)!;
    b.subjectsCount++;
    filteredMarks.filter((m) => Number(m.subject_id) === sh.subjectId).forEach((m) => b.scores.push(Number(m.score ?? 0)));
  });
  const departmentStats = Array.from(deptBuckets.entries())
    .map(([name, val]) => {
      const ds = descriptiveStats(val.scores);
      return {
        name,
        subjectsCount: val.subjectsCount,
        entries: ds.count,
        mean: ds.mean,
        passRate: ds.passRate,
        grade: getSubjectGrade(ds.mean, gradingSystem).grade,
      };
    })
    .sort((a, b) => b.mean - a.mean);

  // ═══════════════════════════════════════════════════════════════════════════
  // KENYA MoE CBC, JSS, KPSEA, SBA & SENIOR PATHWAYS ENGINE
  // ═══════════════════════════════════════════════════════════════════════════
  const filteredCbc = cbcAssessments.filter((a) => {
    if (filters.selTerm !== 'ALL' && a.term_id && String(a.term_id) !== filters.selTerm) return false;
    if (filters.selSubject && a.subject_id && String(a.subject_id) !== filters.selSubject) return false;
    if ((filters.selForm || filters.selStream) && a.student_id && !allowedStudentIds.has(a.student_id)) return false;
    return true;
  });

  const rubricCounts = { EE: 0, ME: 0, AE: 0, BE: 0 };
  const cbcPctScores: number[] = [];
  filteredCbc.forEach((a) => {
    const rb = normalizeRubric(a.rubric_level || a.performance_level);
    if (rb) rubricCounts[rb]++;
    const raw = Number(a.raw_score || 0);
    cbcPctScores.push(raw > 0 ? raw : rubricToPct(rb));
  });
  const cbcTotalScored = rubricCounts.EE + rubricCounts.ME + rubricCounts.AE + rubricCounts.BE;
  const cbcMasteryPct = cbcTotalScored > 0 ? ((rubricCounts.EE + rubricCounts.ME) / cbcTotalScored) * 100 : 0;
  const cbcMeanScorePct = cbcPctScores.length ? cbcPctScores.reduce((a, b) => a + b, 0) / cbcPctScores.length : 0;

  // CBC Learning Area Matrix
  const allAreas = [...schoolCbcLearningAreas, ...jssLearningAreas];
  const learningAreaBuckets = new Map<string, { id: number; name: string; code: string; EE: number; ME: number; AE: number; BE: number; scores: number[] }>();
  filteredCbc.forEach((a) => {
    const laObj = allAreas.find((la) => Number(la.id) === Number(a.learning_area_id)) || subjectMap.get(a.subject_id);
    const areaName = laObj?.name || laObj?.area_name || laObj?.subject_name || (a.subject_id ? `Learning Area #${a.subject_id}` : 'General CBC');
    const areaId = Number(a.learning_area_id || a.subject_id || 0);
    if (!learningAreaBuckets.has(areaName)) {
      learningAreaBuckets.set(areaName, { id: areaId, name: areaName, code: laObj?.code || laObj?.subject_code || '', EE: 0, ME: 0, AE: 0, BE: 0, scores: [] });
    }
    const bucket = learningAreaBuckets.get(areaName)!;
    const rb = normalizeRubric(a.rubric_level || a.performance_level);
    if (rb) bucket[rb]++;
    const sc = Number(a.raw_score || 0) || rubricToPct(rb);
    if (sc > 0) bucket.scores.push(sc);
  });

  const learningAreaStats = Array.from(learningAreaBuckets.values())
    .map((b) => {
      const tot = b.EE + b.ME + b.AE + b.BE;
      return {
        id: b.id,
        name: b.name,
        code: b.code,
        entries: tot,
        mean: b.scores.length ? b.scores.reduce((s, v) => s + v, 0) / b.scores.length : 0,
        EE: b.EE,
        ME: b.ME,
        AE: b.AE,
        BE: b.BE,
        masteryPct: tot > 0 ? ((b.EE + b.ME) / tot) * 100 : 0,
      };
    })
    .sort((a, b) => b.masteryPct - a.masteryPct || b.entries - a.entries);

  // CBC Strand Heatmap
  const strandBuckets = new Map<string, { strandName: string; areaName: string; EE: number; ME: number; AE: number; BE: number }>();
  filteredCbc.forEach((a) => {
    const stObj = schoolCbcStrands.find((s) => Number(s.id) === Number(a.strand_id));
    const sName = a.strand_name || stObj?.strand_name || 'Integrated Strand';
    const sub = subjectMap.get(a.subject_id);
    const areaName = sub?.subject_name || 'Learning Area';
    const key = `${areaName}::${sName}`;
    if (!strandBuckets.has(key)) strandBuckets.set(key, { strandName: sName, areaName, EE: 0, ME: 0, AE: 0, BE: 0 });
    const b = strandBuckets.get(key)!;
    const rb = normalizeRubric(a.rubric_level || a.performance_level);
    if (rb) b[rb]++;
  });
  const strandHeatmap = Array.from(strandBuckets.values())
    .map((b) => {
      const entries = b.EE + b.ME + b.AE + b.BE;
      return { ...b, entries, masteryPct: entries ? ((b.EE + b.ME) / entries) * 100 : 0 };
    })
    .sort((a, b) => b.entries - a.entries)
    .slice(0, 18);

  // 7 MoE Core Competencies from cbcCompetencySummaries & cbcAssessments
  const coreCompetencies = MOE_CORE_COMPETENCIES.map((comp) => {
    const keyword = comp.split(' ')[0].toLowerCase();
    const matched = [...cbcCompetencySummaries, ...filteredCbc].filter((item) => {
      const text = `${item.competency_name || ''} ${item.core_competency || ''} ${item.competency || ''} ${item.notes || ''}`.toLowerCase();
      return text.includes(keyword);
    });
    const scores = matched.map((m) => {
      const raw = Number(m.score || m.raw_score || m.rating_pct || 0);
      if (raw > 0) return raw;
      return rubricToPct(normalizeRubric(m.rubric_level || m.level));
    }).filter((v) => v > 0);
    const avgComp = scores.length ? scores.reduce((a, b) => a + b, 0) / scores.length : cbcMasteryPct;
    return { name: comp, score: Math.round(avgComp * 10) / 10, target: 80, count: matched.length };
  });

  // Per-Grade CBC Breakdown
  const gradeRubricBuckets = new Map<string, { EE: number; ME: number; AE: number; BE: number }>();
  filteredCbc.forEach((a) => {
    const stu = studentMap.get(a.student_id);
    const gName = stu ? (formMap.get(stu.form_id)?.form_name || `Form #${stu.form_id}`) : 'Unassigned Grade';
    if (!gradeRubricBuckets.has(gName)) gradeRubricBuckets.set(gName, { EE: 0, ME: 0, AE: 0, BE: 0 });
    const b = gradeRubricBuckets.get(gName)!;
    const rb = normalizeRubric(a.rubric_level || a.performance_level);
    if (rb) b[rb]++;
  });
  const gradeRubricBreakdown = Array.from(gradeRubricBuckets.entries()).map(([gradeName, b]) => {
    const entries = b.EE + b.ME + b.AE + b.BE;
    return { gradeName, entries, ...b, masteryPct: entries ? ((b.EE + b.ME) / entries) * 100 : 0 };
  });

  // Senior School Career Pathways
  const pathways = cbcPathways.map((p) => {
    const pSubs = cbcPathwaySubjects.filter((ps) => Number(ps.pathway_id) === Number(p.id));
    const subIds = new Set(pSubs.map((ps) => Number(ps.subject_id)));
    const enrolledStudents = new Set([
      ...cbcSeniorPathways.filter((sp) => Number(sp.pathway_id) === Number(p.id)).map((sp) => sp.student_id),
      ...cbcStudentSubjects.filter((cs) => Number(cs.pathway_id) === Number(p.id) || subIds.has(Number(cs.subject_id))).map((cs) => cs.student_id),
    ]);
    const pScores = filteredCbc
      .filter((a) => subIds.has(Number(a.subject_id)))
      .map((a) => Number(a.raw_score || 0) || rubricToPct(normalizeRubric(a.rubric_level)))
      .filter((v) => v > 0);
    return {
      name: p.pathway_name || p.name || `Pathway #${p.id}`,
      code: p.pathway_code || p.code || '',
      subjectCount: pSubs.length,
      studentCount: enrolledStudents.size,
      meanScore: pScores.length ? Math.round((pScores.reduce((a, b) => a + b, 0) / pScores.length) * 10) / 10 : 0,
    };
  });

  const jssScoreVals = jssMarks.map((m) => Number(m.marks_obtained ?? m.raw_score ?? 0)).filter((v) => v > 0);
  const kpseaVals = kpseaScores.map((k) => Number(k.score ?? k.marks ?? k.total_score ?? 0)).filter((v) => v > 0);

  const activeFlags = cbcFlags.slice(0, 20).map((f) => {
    const stu = studentMap.get(f.student_id);
    const sub = subjectMap.get(f.subject_id);
    return {
      id: f.id,
      studentName: stu ? `${stu.first_name} ${stu.last_name}` : `Student #${f.student_id}`,
      subjectName: sub?.subject_name || `Subject #${f.subject_id}`,
      rubricLevel: f.rubric_level_at_flag || f.rubric_level || 'BE',
      rawScore: f.raw_score_at_flag ?? f.raw_score ?? '—',
      status: f.status || 'Open',
      createdAt: f.created_at || '',
    };
  });

  // ═══════════════════════════════════════════════════════════════════════════
  // COMPARATIVE & FACULTY ENGINE REUSE
  // ═══════════════════════════════════════════════════════════════════════════
  const snapForShared = {
    studentMap,
    filteredStudents,
    filteredMarks,
    schoolAvg: schoolStats.mean,
    meanGrade: meanGradeObj.grade,
    passRate: schoolStats.passRate,
    subjectStats: subjectHeatmap.map((s) => ({
      id: s.subjectId,
      subject_name: s.subjectName,
      avg: s.stats.mean,
      national: { gap: s.vsNationalGap, above: s.aboveNational },
      grade: { grade: s.grade, points: s.points },
    })),
    genderStats: (() => {
      const calcG = (fem: boolean) => {
        const gs = filteredStudents.filter((st) => (fem ? /f/i.test(String(st.gender || '')) : !/f/i.test(String(st.gender || ''))));
        const gIds = new Set(gs.map((st) => st.id));
        const gm = filteredMarks.filter((m) => gIds.has(m.student_id)).map((m) => Number(m.score ?? 0));
        return {
          students: gs.length,
          avg: gm.length ? gm.reduce((a, b) => a + b, 0) / gm.length : 0,
          passRate: gm.length ? (gm.filter((v) => v >= 50).length / gm.length) * 100 : 0,
        };
      };
      return { M: calcG(false), F: calcG(true) };
    })(),
  };

  const comparative = buildClassStreamGradeSchoolComparison(payload, snapForShared);
  const teachersSummary = buildMassiveTeacherIntelligence(payload, snapForShared, filters);

  // ═══════════════════════════════════════════════════════════════════════════
  // EXAM INTEGRITY ANOMALY MONITOR (Z-SCORE > 2.0 & STUDENT SPIKES)
  // ═══════════════════════════════════════════════════════════════════════════
  const stuMeanLookup = new Map<number, number>(studentMeritList.map((s) => [s.student.id, s.avgScore]));
  const subStatsLookup = new Map<number, DescriptiveStats>(subjectHeatmap.map((s) => [s.subjectId, s.stats]));
  const anomalies: ExamAnomalyItem[] = [];

  filteredMarks.forEach((m, idx) => {
    const sc = Number(m.score ?? m.marks ?? 0);
    const subS = subStatsLookup.get(m.subject_id);
    const stuAvg = stuMeanLookup.get(m.student_id) ?? sc;
    if (!subS || subS.stdDev < 3) return;
    const z = (sc - subS.mean) / subS.stdDev;
    const diffFromSelf = sc - stuAvg;

    if (Math.abs(z) >= 2.0 || (Math.abs(diffFromSelf) >= 28 && subS.count >= 5)) {
      const stu = studentMap.get(m.student_id);
      const reason =
        z >= 2.0
          ? `Extreme Positive Outlier (+${z.toFixed(1)}σ above class mean)`
          : z <= -2.0
          ? `Severe Drop Outlier (${z.toFixed(1)}σ below class mean)`
          : diffFromSelf > 0
          ? `Score Spike (+${diffFromSelf.toFixed(0)}% above student personal avg)`
          : `Sudden Plunge (${diffFromSelf.toFixed(0)}% below student personal avg)`;

      anomalies.push({
        id: `${m.id || idx}`,
        studentId: m.student_id,
        studentName: stu ? `${stu.first_name} ${stu.last_name}` : `Student #${m.student_id}`,
        admNo: stu?.admission_number || stu?.admission_no || '—',
        formStream: stu ? `${formMap.get(stu.form_id)?.form_name || ''} ${streamMap.get(stu.stream_id)?.stream_name || ''}`.trim() : '—',
        subjectName: subjectMap.get(m.subject_id)?.subject_name || `Subject #${m.subject_id}`,
        examType: m.exam_type || 'Exam',
        score: sc,
        subjectMean: subS.mean,
        studentMean: stuAvg,
        zScore: z,
        reason,
        severity: Math.abs(z) >= 2.5 ? 'High' : 'Medium',
      });
    }
  });
  anomalies.sort((a, b) => Math.abs(b.zScore) - Math.abs(a.zScore));
  const anomalyRate = filteredMarks.length ? anomalies.length / filteredMarks.length : 0;
  const integrityScore = Math.max(0, Math.min(100, Math.round(100 - anomalyRate * 250)));

  // Marks Completion Audit
  const marksCompletion: MarksCompletionRow[] = subjectHeatmap.map((sh) => {
    const regCount = studentSubjects844.filter((ss) => Number(ss.subject_id) === sh.subjectId && allowedStudentIds.has(ss.student_id)).length;
    const expected = regCount > 0 ? regCount : filteredStudents.length;
    const uniqEntered = new Set(filteredMarks.filter((m) => Number(m.subject_id) === sh.subjectId).map((m) => m.student_id)).size;
    const missing = Math.max(0, expected - uniqEntered);
    const pct = expected > 0 ? Math.min(100, (uniqEntered / expected) * 100) : 100;
    return {
      subjectId: sh.subjectId,
      subjectName: sh.subjectName,
      expectedStudents: expected,
      enteredCount: uniqEntered,
      missingCount: missing,
      completionPct: Math.round(pct),
      meanScore: sh.stats.mean,
    };
  });
  const overallCompletionPct = marksCompletion.length
    ? Math.round(marksCompletion.reduce((s, r) => s + r.completionPct, 0) / marksCompletion.length)
    : 0;

  // Target vs Attained Variance
  const targetsVariance = classTargets.map((ct) => {
    const fm = filteredMarks.filter((m) => {
      if (ct.subject_id && Number(m.subject_id) !== Number(ct.subject_id)) return false;
      const stu = studentMap.get(m.student_id);
      if (ct.form_id && stu && Number(stu.form_id) !== Number(ct.form_id)) return false;
      return true;
    });
    const actual = fm.length ? fm.reduce((s, m) => s + Number(m.score ?? 0), 0) / fm.length : 0;
    const target = Number(ct.target_mean || 65);
    return {
      formName: ct.form_id ? (formMap.get(ct.form_id)?.form_name || `Form #${ct.form_id}`) : 'All Forms',
      subjectName: ct.subject_id ? (subjectMap.get(ct.subject_id)?.subject_name || `Subject #${ct.subject_id}`) : 'All Subjects',
      targetMean: target,
      targetGrade: ct.target_grade || getSubjectGrade(target, gradingSystem).grade,
      actualMean: Math.round(actual * 10) / 10,
      variance: Math.round((actual - target) * 10) / 10,
      achieved: actual >= target,
    };
  });

  // ═══════════════════════════════════════════════════════════════════════════
  // AUTO-GENERATED AI DIAGNOSTIC INTELLIGENCE
  // ═══════════════════════════════════════════════════════════════════════════
  const diagnostics: DiagnosticInsight[] = [];

  if (studentMeritList.length > 0) {
    const degPct = Math.round((degreeQualified / studentMeritList.length) * 100);
    diagnostics.push({
      severity: degPct >= 50 ? 'positive' : degPct >= 25 ? 'info' : 'warning',
      domain: 'Readiness',
      title: `KUCCPS Direct University Readiness: ${degreeQualified} of ${studentMeritList.length} Students (${degPct}%)`,
      detail: `${degreeQualified} learners currently meet the C+ & above threshold, while ${diplomaQualified} sit in Diploma band (C/C-) and ${certificateTier + artisanSupportTier} require targeted remediation.`,
      recommendation: 'Focus border-line C / C- candidates through intensive holiday clinics and peer tutoring in Group 2 & 3 sciences/maths.',
    });
  }

  const weakSub = [...subjectHeatmap].sort((a, b) => a.stats.mean - b.stats.mean)[0];
  const topSub = subjectHeatmap[0];
  if (topSub && weakSub && topSub.subjectId !== weakSub.subjectId) {
    diagnostics.push({
      severity: weakSub.stats.mean < 45 ? 'critical' : 'warning',
      domain: '8-4-4',
      title: `Widest Subject Polarity: ${topSub.subjectName} (${topSub.stats.mean.toFixed(1)}%) vs ${weakSub.subjectName} (${weakSub.stats.mean.toFixed(1)}%)`,
      detail: `${weakSub.subjectName} has a Difficulty Index of ${weakSub.difficultyIndex}% (${weakSub.stats.passRate.toFixed(0)}% pass rate, teacher: ${weakSub.teacherName}).`,
      recommendation: `Schedule departmental review and remedial team-teaching for ${weakSub.subjectName} using ${topSub.subjectName} instructional benchmarks.`,
    });
  }

  const traj = comparative.examSeriesTrajectory.regression;
  if (comparative.examSeriesTrajectory.labels.length >= 2) {
    diagnostics.push({
      severity: traj.slope >= 0.4 ? 'positive' : traj.slope <= -0.4 ? 'critical' : 'info',
      domain: 'Linear',
      title: `OLS Linear Trajectory: ${traj.trendLabel} (${traj.slope >= 0 ? '+' : ''}${traj.slope.toFixed(2)} pts/series)`,
      detail: `Fitted linear equation ${traj.equation} (R² = ${(traj.r2 * 100).toFixed(0)}%) forecasts next school average at ${traj.nextForecast}%.`,
      recommendation: traj.slope < 0 ? 'Convene HODs immediately to arrest negative velocity before final grading series.' : 'Maintain continuous assessment cadence to lock in projected gains.',
    });
  }

  const highParitySub = [...comparative.subjectStreamMatrix].sort((a, b) => b.paritySpread - a.paritySpread)[0];
  if (highParitySub && highParitySub.paritySpread >= 10) {
    diagnostics.push({
      severity: 'warning',
      domain: 'Parity',
      title: `Stream Disparity Alert in ${highParitySub.subjectName}: Δ ${highParitySub.paritySpread.toFixed(1)}% Gap Across Streams`,
      detail: `Different class streams taking ${highParitySub.subjectName} diverge by ${highParitySub.paritySpread.toFixed(1)} percentage points despite sharing syllabus timelines.`,
      recommendation: 'Standardize schemes of work, lesson plans, and cross-stream team marking across parallel streams.',
    });
  }

  if (cbcTotalScored > 0) {
    diagnostics.push({
      severity: cbcMasteryPct >= 70 ? 'positive' : cbcMasteryPct >= 50 ? 'info' : 'warning',
      domain: 'CBC',
      title: `CBC / JSS Mastery: ${cbcMasteryPct.toFixed(1)}% (EE + ME) Across ${cbcTotalScored.toLocaleString()} Assessments`,
      detail: `Distribution: ${rubricCounts.EE} EE, ${rubricCounts.ME} ME, ${rubricCounts.AE} AE, ${rubricCounts.BE} BE · ${activeFlags.length} active BE intervention flags logged.`,
      recommendation: 'Prioritize differentiated learner support for BE cohorts and validate SBA evidence uploads per strand.',
    });
  }

  if (anomalies.length > 0) {
    diagnostics.push({
      severity: anomalies.filter((a) => a.severity === 'High').length > 3 ? 'warning' : 'info',
      domain: 'Integrity',
      title: `Exam Integrity Scan Detected ${anomalies.length} Statistical Outliers (Index: ${integrityScore}/100)`,
      detail: `Top variance: ${anomalies[0].studentName} scored ${anomalies[0].score}% in ${anomalies[0].subjectName} (${anomalies[0].reason}).`,
      recommendation: 'Verify script moderation on flagged scripts in the Integrity & Completion tab.',
    });
  }

  return {
    totalStudents: filteredStudents.length,
    activeMarksCount: filteredMarks.length,
    schoolStats,
    meanGrade: meanGradeObj.grade,
    meanPoints12,
    gradeDistribution,
    decileHistogram,
    kuccpsTiers: {
      degreeQualified,
      diplomaQualified,
      certificateTier,
      artisanSupportTier,
      degreeRatePct: studentMeritList.length ? Math.round((degreeQualified / studentMeritList.length) * 100) : 0,
    },
    studentMeritList,
    topStudents,
    atRiskStudents,
    subjectHeatmap,
    departmentStats,
    cbc: {
      totalAssessments: filteredCbc.length,
      totalCompetencySummaries: cbcCompetencySummaries.length,
      totalMarkScores: cbcMarkScores.length,
      rubricCounts,
      masteryPct: cbcMasteryPct,
      meanScorePct: cbcMeanScorePct,
      learningAreaStats,
      strandHeatmap,
      coreCompetencies,
      gradeRubricBreakdown,
      pathways,
      jssStats: {
        learnersCount: jssLearnerProfiles.length,
        marksCount: jssMarks.length,
        jssMean: jssScoreVals.length ? jssScoreVals.reduce((a, b) => a + b, 0) / jssScoreVals.length : 0,
        satTasksCount: jssSatTasks.length,
        satScoresCount: jssSatScores.length,
        transitionsCount: jssTransitionReports.length,
        kpseaCount: kpseaScores.length,
        kpseaMean: kpseaVals.length ? kpseaVals.reduce((a, b) => a + b, 0) / kpseaVals.length : 0,
        sbaTasksCount: sbaTasks.length,
        sbaScoresCount: sbaScores.length,
        sbaEvidenceCount: sbaEvidence.length,
      },
      activeFlags,
      teacherNotesCount: cbcTeacherNotes.length,
    },
    comparative,
    teachersSummary,
    anomalies,
    integrityScore,
    marksCompletion,
    overallCompletionPct,
    locksAudit: marksLock,
    releasesAudit: reportReleases,
    targetsVariance,
    diagnostics,
  };
}
