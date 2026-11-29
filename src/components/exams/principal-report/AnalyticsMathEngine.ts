import { getSubjectGrade, vsNational, GRADE_ORDER, computeKNECMeanGrade, processStudentAllMarks } from '@/lib/knec-grading';
import { PrincipalReportPayload } from './types';

export interface LinearRegressionResult {
  slope: number;
  intercept: number;
  r: number;
  r2: number;
  stdErr: number;
  nextForecast: number;
  equation: string;
  trendLabel: 'Accelerating Gain' | 'Steady Gain' | 'Stable Plateau' | 'Gradual Decline' | 'Sharp Decline';
  predict: (x: number) => number;
}

export function linearRegressionOLS(points: { x: number; y: number }[]): LinearRegressionResult {
  const n = points.length;
  if (n === 0) {
    return {
      slope: 0,
      intercept: 0,
      r: 0,
      r2: 0,
      stdErr: 0,
      nextForecast: 0,
      equation: 'Insufficient data',
      trendLabel: 'Stable Plateau',
      predict: () => 0,
    };
  }
  if (n === 1) {
    const y0 = Number(points[0].y || 0);
    return {
      slope: 0,
      intercept: y0,
      r: 0,
      r2: 0,
      stdErr: 0,
      nextForecast: Math.round(y0 * 10) / 10,
      equation: `y = ${y0.toFixed(1)}`,
      trendLabel: 'Stable Plateau',
      predict: () => y0,
    };
  }

  let sumX = 0;
  let sumY = 0;
  let sumXY = 0;
  let sumX2 = 0;
  let sumY2 = 0;
  for (const p of points) {
    sumX += p.x;
    sumY += p.y;
    sumXY += p.x * p.y;
    sumX2 += p.x * p.x;
    sumY2 += p.y * p.y;
  }

  const meanX = sumX / n;
  const meanY = sumY / n;
  const sxx = sumX2 - n * meanX * meanX;
  const syy = sumY2 - n * meanY * meanY;
  const sxy = sumXY - n * meanX * meanY;

  const slope = Math.abs(sxx) < 1e-9 ? 0 : sxy / sxx;
  const intercept = meanY - slope * meanX;
  const denom = Math.sqrt(Math.max(0, sxx * syy));
  const r = denom < 1e-9 ? 0 : Math.max(-1, Math.min(1, sxy / denom));
  const r2 = r * r;

  let sse = 0;
  for (const p of points) {
    const err = p.y - (slope * p.x + intercept);
    sse += err * err;
  }
  const stdErr = n > 2 ? Math.sqrt(sse / (n - 2)) : 0;

  const predict = (x: number) => Math.max(0, Math.min(100, slope * x + intercept));
  const nextX = points[n - 1].x + 1;
  const nextForecast = Math.round(predict(nextX) * 10) / 10;
  const sign = slope >= 0 ? '+' : '-';
  const intSign = intercept >= 0 ? `+ ${intercept.toFixed(1)}` : `- ${Math.abs(intercept).toFixed(1)}`;
  const equation = `y = ${sign}${Math.abs(slope).toFixed(2)}x ${intSign}`;

  let trendLabel: LinearRegressionResult['trendLabel'] = 'Stable Plateau';
  if (slope >= 2.5) trendLabel = 'Accelerating Gain';
  else if (slope >= 0.4) trendLabel = 'Steady Gain';
  else if (slope <= -2.5) trendLabel = 'Sharp Decline';
  else if (slope <= -0.4) trendLabel = 'Gradual Decline';

  return { slope, intercept, r, r2, stdErr, nextForecast, equation, trendLabel, predict };
}

export interface DescriptiveStats {
  count: number;
  mean: number;
  median: number;
  stdDev: number;
  cv: number;
  q1: number;
  q3: number;
  iqr: number;
  min: number;
  max: number;
  passRate: number;
  excellenceRate: number;
  riskRate: number;
}

export function descriptiveStats(scores: number[]): DescriptiveStats {
  const n = scores.length;
  if (!n) {
    return {
      count: 0, mean: 0, median: 0, stdDev: 0, cv: 0,
      q1: 0, q3: 0, iqr: 0, min: 0, max: 0,
      passRate: 0, excellenceRate: 0, riskRate: 0,
    };
  }
  const sorted = [...scores].sort((a, b) => a - b);
  const mean = sorted.reduce((a, b) => a + b, 0) / n;
  const quantile = (q: number) => {
    const pos = (n - 1) * q;
    const base = Math.floor(pos);
    const rest = pos - base;
    return sorted[base + 1] !== undefined
      ? sorted[base] + rest * (sorted[base + 1] - sorted[base])
      : sorted[base];
  };
  const median = quantile(0.5);
  const q1 = quantile(0.25);
  const q3 = quantile(0.75);
  const variance = n > 1
    ? sorted.reduce((s, v) => s + (v - mean) * (v - mean), 0) / n
    : 0;
  const stdDev = Math.sqrt(variance);
  const cv = mean > 0 ? (stdDev / mean) * 100 : 0;
  const passRate = (sorted.filter((v) => v >= 50).length / n) * 100;
  const excellenceRate = (sorted.filter((v) => v >= 75).length / n) * 100;
  const riskRate = (sorted.filter((v) => v < 40).length / n) * 100;

  return {
    count: n,
    mean,
    median,
    stdDev,
    cv,
    q1,
    q3,
    iqr: q3 - q1,
    min: sorted[0],
    max: sorted[n - 1],
    passRate,
    excellenceRate,
    riskRate,
  };
}

export interface TeacherSubjectSlice {
  subjectId: number;
  subjectName: string;
  code: string;
  formId: number | null;
  formName: string;
  streamId: number | null;
  streamName: string;
  entries: number;
  studentCount: number;
  mean: number;
  passRate: number;
  excellenceRate: number;
  grade: string;
  points: number;
  vsSchool: number;
  vsNational: number;
  aboveNational: boolean;
}

export interface TeacherPerformanceProfile {
  teacher: any;
  id: number;
  name: string;
  initials: string;
  tscNo: string;
  specialization: string;
  qualification: string;
  status: string;
  isClassTeacher: boolean;
  classTeacherOf: string;
  isSupport: boolean;

  subjectSlices: TeacherSubjectSlice[];
  uniqueSubjects: string[];
  uniqueForms: string[];
  uniqueStreams: string[];
  totalAssignments: number;
  totalEntries: number;
  studentCount: number;

  stats: DescriptiveStats;
  grade: string;
  points: number;
  valueAddedVsSchool: number;
  valueAddedVsNational: number;
  valueAddedVsTarget: number | null;

  seriesPoints: { label: string; mean: number; count: number }[];
  regression: LinearRegressionResult;

  weeklyLessons: number;
  schemesCount: number;
  approvedSchemes: number;
  topicsTotal: number;
  topicsCovered: number;
  syllabusPct: number;
  lessonPlansCount: number;

  appraisalRating: number | null;
  appraisalStatus: string | null;
  cpdHours: number;
  leaveDays: number;
  onLeaveNow: boolean;
  grossSalary: number;
  salaryPerMeanPoint: number | null;

  radarAxes: {
    academicMean: number;
    passRate: number;
    consistency: number;
    syllabusDelivery: number;
    appraisal: number;
    cpdReadiness: number;
  };
  compositeScore: number;
  tier: 'Exemplar (A+)' | 'High Impact' | 'Proficient' | 'Developing' | 'Needs Support';
}

function seriesSortWeight(termId: any, examType: string): number {
  const t = Number(termId || 1) * 100;
  const ex = String(examType || '').toLowerCase();
  if (/cat\s*1|opener|baseline/i.test(ex)) return t + 10;
  if (/cat\s*2/i.test(ex)) return t + 20;
  if (/mid/i.test(ex)) return t + 30;
  if (/end|final|annual|mock/i.test(ex)) return t + 40;
  return t + 25;
}

export function buildMassiveTeacherIntelligence(
  payload: PrincipalReportPayload,
  computed: any,
  filters: { selTerm: string; selForm: string; selStream: string; selExamType: string }
): TeacherPerformanceProfile[] {
  const {
    teachers,
    supportTeachers,
    subjects,
    forms,
    streams,
    subjectTeachers,
    teacherSubjectStreams = [],
    timetableEntries,
    schemesOfWork,
    topics,
    lessonPlans,
    teacherAppraisals,
    staffAppraisals,
    teacherCpd,
    teacherLeaves,
    payroll,
    classTargets,
    jssMarks,
    cbcAssessments,
  } = payload;

  const subjectMap = new Map<number, any>(subjects.map((s) => [s.id, s]));
  const formMap = new Map<number, any>(forms.map((f) => [f.id, f]));
  const streamMap = new Map<number, any>(streams.map((st) => [st.id, st]));
  const studentMap: Map<number, any> = computed.studentMap;
  const filteredMarks: any[] = computed.filteredMarks || [];
  const schoolAvg: number = computed.schoolAvg || 0;
  const gradingSystem = payload.gradingSystem || [];
  const now = new Date();

  const allStaff = [
    ...teachers.map((t) => ({ ...t, __isSupport: false })),
    ...supportTeachers
      .filter((st) => subjectTeachers.some((lnk) => lnk.teacher_id === st.id))
      .map((st) => ({ ...st, __isSupport: true })),
  ];

  // Combine links from school_subject_teachers + teacher_subject_streams
  const combinedAssignments = [
    ...subjectTeachers.filter((st) => st.is_active !== false),
    ...teacherSubjectStreams.map((tss: any) => ({ ...tss, __fromStreamTable: true })),
  ];

  const profiles: TeacherPerformanceProfile[] = allStaff.map((t) => {
    const fullName = `${t.first_name || ''} ${t.last_name || ''}`.trim() || t.full_name || `Teacher #${t.id}`;
    const initials = `${(t.first_name?.[0] || fullName[0] || 'T')}${(t.last_name?.[0] || '')}`.toUpperCase();

    // Direct explicit allocations
    let myLinks = combinedAssignments.filter((st) => Number(st.teacher_id) === Number(t.id));

    // If a teacher has no rows in allocation tables, infer from timetableEntries or schemesOfWork or marks entered_by
    if (myLinks.length === 0) {
      const tt = timetableEntries.filter((e) => Number(e.teacher_id) === Number(t.id) && e.subject_id);
      const seen = new Set<string>();
      tt.forEach((e) => {
        const key = `${e.subject_id}-${e.form_id || ''}-${e.stream_id || ''}`;
        if (!seen.has(key)) {
          seen.add(key);
          myLinks.push({
            teacher_id: t.id,
            subject_id: e.subject_id,
            form_id: e.form_id || null,
            stream_id: e.stream_id || null,
            is_class_teacher: false,
          });
        }
      });
    }

    if (myLinks.length === 0) {
      const directMarks = filteredMarks.filter(
        (m) =>
          Number(m.teacher_id) === Number(t.id) ||
          Number(m.entered_by) === Number(t.id) ||
          (m.entered_by_name && String(m.entered_by_name).toLowerCase() === fullName.toLowerCase())
      );
      const seenSub = new Set<number>();
      directMarks.forEach((m) => {
        if (m.subject_id && !seenSub.has(m.subject_id)) {
          seenSub.add(m.subject_id);
          const stu = studentMap.get(m.student_id);
          myLinks.push({
            teacher_id: t.id,
            subject_id: m.subject_id,
            form_id: stu?.form_id || null,
            stream_id: null,
          });
        }
      });
    }

    // Filter assignments by active Form/Stream scope
    const scopedLinks = myLinks.filter((lnk) => {
      if (filters.selForm && lnk.form_id && String(lnk.form_id) !== filters.selForm) return false;
      if (filters.selStream && lnk.stream_id && String(lnk.stream_id) !== filters.selStream) return false;
      return true;
    });

    const effectiveLinks = scopedLinks.length > 0 ? scopedLinks : myLinks;

    // Deduplicate assignments by subject+form+stream
    const dedupMap = new Map<string, any>();
    effectiveLinks.forEach((lnk) => {
      const k = `${lnk.subject_id || 'na'}-${lnk.form_id || 'all'}-${lnk.stream_id || 'all'}`;
      if (!dedupMap.has(k)) dedupMap.set(k, lnk);
    });
    const cleanLinks = Array.from(dedupMap.values());

    // Resolve class teacher assignment
    const classTeacherLink = myLinks.find((l) => l.is_class_teacher);
    const isClassTeacher = !!classTeacherLink;
    const classTeacherOf = classTeacherLink
      ? `${formMap.get(classTeacherLink.form_id)?.form_name || ''} ${streamMap.get(classTeacherLink.stream_id)?.stream_name || ''}`.trim()
      : '';

    const teacherAllMarkRows: any[] = [];
    const seenMarkKeys = new Set<string>();
    const subjectSlices: TeacherSubjectSlice[] = [];

    cleanLinks.forEach((lnk) => {
      const subId = Number(lnk.subject_id || 0);
      if (!subId) return;
      const sub = subjectMap.get(subId);
      const subName = sub?.subject_name || `Subject #${subId}`;
      const fId = lnk.form_id ? Number(lnk.form_id) : null;
      const stId = lnk.stream_id ? Number(lnk.stream_id) : null;

      // Primary source: 8-4-4 filteredMarks matching subject + (optional form/stream)
      let sliceMarks = filteredMarks.filter((m) => {
        if (Number(m.subject_id) !== subId) return false;
        const stu = studentMap.get(m.student_id);
        if (fId && stu && Number(stu.form_id) !== fId) return false;
        if (stId && stu && Number(stu.stream_id) !== stId) return false;
        return true;
      });

      // Fallback to JSS/CBC marks if 8-4-4 marks empty for this subject
      if (sliceMarks.length === 0) {
        const jss = jssMarks
          .filter((jm) => Number(jm.subject_id) === subId && (!filters.selTerm || filters.selTerm === 'ALL' || String(jm.term_id) === filters.selTerm))
          .map((jm) => ({ ...jm, score: Number(jm.marks_obtained ?? jm.raw_score ?? 0), exam_type: jm.assessment_type || 'JSS' }))
          .filter((jm) => {
            const stu = studentMap.get(jm.student_id);
            if (fId && stu && Number(stu.form_id) !== fId) return false;
            if (stId && stu && Number(stu.stream_id) !== stId) return false;
            return jm.score > 0;
          });
        if (jss.length > 0) {
          sliceMarks = jss;
        } else {
          const rubricFallback: Record<string, number> = { EE: 88, ME: 68, AE: 48, BE: 26, 'Exceeds Expectation': 88, 'Meets Expectation': 68, 'Approaches Expectation': 48, 'Below Expectation': 26 };
          const cbc = cbcAssessments
            .filter((a) => Number(a.subject_id) === subId && (!filters.selTerm || filters.selTerm === 'ALL' || String(a.term_id) === filters.selTerm))
            .map((a) => ({ ...a, score: a.raw_score ? Number(a.raw_score) : (rubricFallback[String(a.rubric_level || '')] || 0), exam_type: a.assessment_type || 'CBC' }))
            .filter((a) => {
              const stu = studentMap.get(a.student_id);
              if (fId && stu && Number(stu.form_id) !== fId) return false;
              if (stId && stu && Number(stu.stream_id) !== stId) return false;
              return a.score > 0;
            });
          sliceMarks = cbc;
        }
      }

      sliceMarks.forEach((m) => {
        const mkKey = m.id ? `${m.id}` : `${m.student_id}-${m.subject_id}-${m.term_id}-${m.exam_type}`;
        if (!seenMarkKeys.has(mkKey)) {
          seenMarkKeys.add(mkKey);
          teacherAllMarkRows.push(m);
        }
      });

      const sc = sliceMarks.map((m) => Number(m.score || 0));
      const dStats = descriptiveStats(sc);
      const gr = getSubjectGrade(dStats.mean, gradingSystem);
      const nat = vsNational(subName, dStats.mean);

      subjectSlices.push({
        subjectId: subId,
        subjectName: subName,
        code: sub?.subject_code || '',
        formId: fId,
        formName: fId ? (formMap.get(fId)?.form_name || `Form #${fId}`) : 'All Forms',
        streamId: stId,
        streamName: stId ? (streamMap.get(stId)?.stream_name || `Stream #${stId}`) : 'All Streams',
        entries: dStats.count,
        studentCount: new Set(sliceMarks.map((m) => m.student_id)).size,
        mean: dStats.mean,
        passRate: dStats.passRate,
        excellenceRate: dStats.excellenceRate,
        grade: dStats.count > 0 ? gr.grade : '—',
        points: dStats.count > 0 ? gr.points : 0,
        vsSchool: schoolAvg > 0 && dStats.count > 0 ? dStats.mean - schoolAvg : 0,
        vsNational: dStats.count > 0 ? nat.gap : 0,
        aboveNational: nat.above,
      });
    });

    const overallScores = teacherAllMarkRows.map((m) => Number(m.score || 0));
    const stats = descriptiveStats(overallScores);
    const overallGrade = stats.count > 0 ? getSubjectGrade(stats.mean, gradingSystem) : { grade: '—', points: 0 };

    // Value-added vs national weighted average
    const activeSlices = subjectSlices.filter((s) => s.entries > 0);
    const valueAddedVsSchool = stats.count > 0 && schoolAvg > 0 ? stats.mean - schoolAvg : 0;
    const valueAddedVsNational = activeSlices.length > 0
      ? activeSlices.reduce((sum, s) => sum + s.vsNational * s.entries, 0) / activeSlices.reduce((sum, s) => sum + s.entries, 0)
      : 0;

    // Target check
    const relevantTargets = classTargets.filter((ct) =>
      activeSlices.some((s) => Number(ct.subject_id) === s.subjectId && (!s.formId || !ct.form_id || Number(ct.form_id) === s.formId))
    );
    const avgTargetMean = relevantTargets.length > 0
      ? relevantTargets.reduce((sum, ct) => sum + Number(ct.target_mean || 0), 0) / relevantTargets.length
      : null;
    const valueAddedVsTarget = avgTargetMean !== null && stats.count > 0 ? stats.mean - avgTargetMean : null;

    // Linear Growth Trajectory across Term × Exam Series
    const periodMap = new Map<string, { label: string; sort: number; scores: number[] }>();
    teacherAllMarkRows.forEach((m) => {
      const termNum = m.term_id ? `T${m.term_id}` : 'T';
      const ex = String(m.exam_type || 'Exam').trim();
      const key = `${termNum}-${ex}`;
      if (!periodMap.has(key)) {
        periodMap.set(key, {
          label: `${termNum} ${ex}`,
          sort: seriesSortWeight(m.term_id, ex),
          scores: [],
        });
      }
      periodMap.get(key)!.scores.push(Number(m.score || 0));
    });
    const seriesPoints = Array.from(periodMap.values())
      .sort((a, b) => a.sort - b.sort)
      .map((p) => ({
        label: p.label,
        mean: p.scores.reduce((a, b) => a + b, 0) / (p.scores.length || 1),
        count: p.scores.length,
      }));
    const regression = linearRegressionOLS(seriesPoints.map((sp, idx) => ({ x: idx, y: sp.mean })));

    // Operational / Instructional delivery metrics
    const weeklyLessons = timetableEntries.filter((e) => Number(e.teacher_id) === Number(t.id)).length;
    const mySchemes = schemesOfWork.filter(
      (sc) =>
        Number(sc.teacher_id) === Number(t.id) ||
        cleanLinks.some((l) => Number(l.subject_id) === Number(sc.subject_id) && (!l.form_id || !sc.form_id || Number(l.form_id) === Number(sc.form_id)))
    );
    const approvedSchemes = mySchemes.filter((sc) => /approved|active|completed/i.test(String(sc.status || ''))).length;
    const matchingTopics = topics.filter((tp) =>
      cleanLinks.some((l) => Number(l.subject_id) === Number(tp.subject_id) && (!l.form_id || !tp.form_id || Number(l.form_id) === Number(tp.form_id)))
    );
    const topicsCovered = matchingTopics.filter((tp) => tp.is_completed).length;
    const syllabusPct = matchingTopics.length > 0 ? (topicsCovered / matchingTopics.length) * 100 : (mySchemes.length > 0 ? 70 : 0);
    const lessonPlansCount = lessonPlans.filter((lp) => Number(lp.teacher_id) === Number(t.id)).length;

    // HR: Appraisal, CPD, Leave, Salary ROI
    const aprs = [...teacherAppraisals, ...staffAppraisals].filter(
      (a) => Number(a.teacher_id || a.staff_id) === Number(t.id)
    );
    const latestApr = aprs.sort((a, b) => String(b.created_at || '').localeCompare(String(a.created_at || '')))[0];
    const appraisalRating = latestApr?.overall_rating ? Number(latestApr.overall_rating) : null;
    const appraisalStatus = latestApr?.status || null;

    const cpdHours = teacherCpd
      .filter((c) => Number(c.teacher_id) === Number(t.id))
      .reduce((s, c) => s + Number(c.hours || 0), 0);

    const leaves = teacherLeaves.filter((l) => Number(l.teacher_id) === Number(t.id));
    const leaveDays = leaves.reduce((s, l) => s + Number(l.days_requested || 0), 0);
    const onLeaveNow = leaves.some((l) => {
      if (!l.start_date || !l.end_date) return false;
      const sd = new Date(l.start_date);
      const ed = new Date(l.end_date);
      return now >= sd && now <= ed;
    });

    const myPayRow = payroll.find(
      (p) =>
        Number(p.teacher_id || p.staff_id) === Number(t.id) ||
        (p.staff_name && String(p.staff_name).toLowerCase() === fullName.toLowerCase()) ||
        (p.employee_name && String(p.employee_name).toLowerCase() === fullName.toLowerCase())
    );
    const grossSalary = Number(myPayRow?.gross_pay || t.basic_salary || 0);
    const salaryPerMeanPoint = grossSalary > 0 && stats.mean > 0 ? Math.round(grossSalary / stats.mean) : null;

    // 6-Axis Radar Normalization (0 - 100)
    const radarAxes = {
      academicMean: Math.round(stats.mean * 10) / 10,
      passRate: Math.round(stats.passRate * 10) / 10,
      consistency: stats.count > 0 ? Math.round(Math.max(10, Math.min(100, 100 - stats.stdDev * 1.8)) * 10) / 10 : 0,
      syllabusDelivery: Math.round(syllabusPct * 10) / 10,
      appraisal: appraisalRating ? Math.round((appraisalRating / 5) * 100) : 70,
      cpdReadiness: cpdHours > 0 ? Math.round(Math.min(100, (cpdHours / 40) * 100)) : 55,
    };

    // Weighted Composite Performance Index (auto-normalizes across populated signals)
    let wSum = 0;
    let wDenom = 0;
    if (stats.count > 0) {
      wSum += stats.mean * 0.45 + stats.passRate * 0.20 + radarAxes.consistency * 0.10;
      wDenom += 0.75;
    }
    if (matchingTopics.length > 0 || mySchemes.length > 0) {
      wSum += radarAxes.syllabusDelivery * 0.10;
      wDenom += 0.10;
    }
    if (appraisalRating !== null) {
      wSum += radarAxes.appraisal * 0.10;
      wDenom += 0.10;
    }
    if (cpdHours > 0) {
      wSum += radarAxes.cpdReadiness * 0.05;
      wDenom += 0.05;
    }
    const compositeScore = wDenom > 0 ? Math.round(Math.min(100, (wSum / wDenom))) : 0;

    let tier: TeacherPerformanceProfile['tier'] = 'Needs Support';
    if (compositeScore >= 80) tier = 'Exemplar (A+)';
    else if (compositeScore >= 68) tier = 'High Impact';
    else if (compositeScore >= 55) tier = 'Proficient';
    else if (compositeScore >= 42) tier = 'Developing';

    return {
      teacher: t,
      id: Number(t.id),
      name: fullName,
      initials,
      tscNo: t.tsc_number || t.staff_no || '—',
      specialization: t.specialization || t.subject_specialization || 'General Studies',
      qualification: t.qualification || 'Trained Graduate',
      status: t.status || 'Active',
      isClassTeacher,
      classTeacherOf,
      isSupport: !!t.__isSupport,

      subjectSlices: subjectSlices.sort((a, b) => b.mean - a.mean),
      uniqueSubjects: Array.from(new Set(subjectSlices.map((s) => s.subjectName))),
      uniqueForms: Array.from(new Set(subjectSlices.map((s) => s.formName).filter((x) => x !== 'All Forms'))),
      uniqueStreams: Array.from(new Set(subjectSlices.map((s) => s.streamName).filter((x) => x !== 'All Streams'))),
      totalAssignments: cleanLinks.length,
      totalEntries: stats.count,
      studentCount: new Set(teacherAllMarkRows.map((m) => m.student_id)).size,

      stats,
      grade: overallGrade.grade,
      points: overallGrade.points,
      valueAddedVsSchool,
      valueAddedVsNational,
      valueAddedVsTarget,
      seriesPoints,
      regression,

      weeklyLessons,
      schemesCount: mySchemes.length,
      approvedSchemes,
      topicsTotal: matchingTopics.length,
      topicsCovered,
      syllabusPct,
      lessonPlansCount,

      appraisalRating,
      appraisalStatus,
      cpdHours,
      leaveDays,
      onLeaveNow,
      grossSalary,
      salaryPerMeanPoint,

      radarAxes,
      compositeScore,
      tier,
    };
  });

  return profiles.sort((a, b) => b.compositeScore - a.compositeScore || b.stats.mean - a.stats.mean);
}

export interface ClassStreamComparisonRow {
  formId: number;
  formName: string;
  streamId: number;
  streamName: string;
  label: string;
  classTeacher: string;
  studentCount: number;
  boysCount: number;
  girlsCount: number;
  entries: number;
  stats: DescriptiveStats;
  grade: string;
  meanPoints: number;
  valueAddedVsForm: number;
  valueAddedVsSchool: number;
  regression: LinearRegressionResult;
  topSubject: { name: string; mean: number } | null;
  weakSubject: { name: string; mean: number } | null;
  feeCollected: number;
}

export interface FormGradeComparisonRow {
  form: any;
  formName: string;
  system: string;
  studentCount: number;
  boysMean: number;
  girlsMean: number;
  entries: number;
  stats: DescriptiveStats;
  grade: string;
  meanPoints: number;
  vsSchool: number;
  paritySpread: number;
  bestStream: { name: string; mean: number } | null;
  weakestStream: { name: string; mean: number } | null;
  regression: LinearRegressionResult;
  cbcMasteryPct: number;
  feeCollected: number;
  feeExpected: number;
  feePct: number;
  disciplineCount: number;
}

export interface ComparativeSuite {
  classStreamRows: ClassStreamComparisonRow[];
  formGradeRows: FormGradeComparisonRow[];
  subjectStreamMatrix: {
    subjectId: number;
    subjectName: string;
    schoolMean: number;
    nationalGap: number;
    streamCells: Record<string, { mean: number; grade: string; count: number }>;
    paritySpread: number;
  }[];
  streamKeys: { key: string; label: string }[];
  examSeriesTrajectory: {
    labels: string[];
    actualMeans: number[];
    regressionLine: number[];
    forecastPoint: number;
    nextLabel: string;
    regression: LinearRegressionResult;
    topFormSeries: { name: string; values: (number | null)[] }[];
  };
  kcseComparative: {
    years: { year: number; meanScore: number; meanGrade: string; candidates: number }[];
    regression: LinearRegressionResult;
    predictedNextMean: number;
    currentLiveMean: number;
    historicalBestMean: number;
    targetBenchmarkMean: number;
  };
  curriculumComparison: {
    label: string;
    students: number;
    entries: number;
    mean: number;
    passRate: number;
    excellenceRate: number;
  }[];
}

export function buildClassStreamGradeSchoolComparison(
  payload: PrincipalReportPayload,
  computed: any
): ComparativeSuite {
  const {
    students,
    forms,
    streams,
    subjects,
    gradingSystem,
    subjectTeachers,
    teachers,
    cbcAssessments,
    feePayments,
    feeStructures,
    disciplineRecords,
    kcseHistory,
    classTargets,
  } = payload;

  const filteredMarks: any[] = computed.filteredMarks || [];
  const studentMap: Map<number, any> = computed.studentMap;
  const schoolAvg: number = computed.schoolAvg || 0;
  const teacherMap = new Map<number, any>(teachers.map((t) => [t.id, t]));
  const subjectMap = new Map<number, any>(subjects.map((s) => [s.id, s]));

  // Precompute student-level mark & fee maps
  const feeByStudent = new Map<number, number>();
  feePayments.forEach((fp) => feeByStudent.set(fp.student_id, (feeByStudent.get(fp.student_id) || 0) + Number(fp.amount || 0)));

  const feeStructByForm = new Map<number, number>();
  feeStructures.forEach((fs) => feeStructByForm.set(fs.form_id, (feeStructByForm.get(fs.form_id) || 0) + Number(fs.amount || 0)));

  const buildPeriodRegression = (marksList: any[]) => {
    const periods = new Map<string, { sort: number; vals: number[] }>();
    marksList.forEach((m) => {
      const k = `T${m.term_id || 1}-${m.exam_type || 'Exam'}`;
      if (!periods.has(k)) periods.set(k, { sort: seriesSortWeight(m.term_id, m.exam_type), vals: [] });
      periods.get(k)!.vals.push(Number(m.score || 0));
    });
    const pts = Array.from(periods.values())
      .sort((a, b) => a.sort - b.sort)
      .map((p, i) => ({ x: i, y: p.vals.reduce((a, b) => a + b, 0) / (p.vals.length || 1) }));
    return linearRegressionOLS(pts);
  };

  // 1. Class Stream Comparison Matrix (Form × Stream)
  const classStreamRows: ClassStreamComparisonRow[] = [];
  forms.forEach((f) => {
    const formStudents = computed.filteredStudents.filter((s: any) => Number(s.form_id) === Number(f.id));
    if (!formStudents.length) return;

    const formMarks = filteredMarks.filter((m) => Number(studentMap.get(m.student_id)?.form_id) === Number(f.id));
    const formStats = descriptiveStats(formMarks.map((m) => Number(m.score || 0)));

    streams.forEach((st) => {
      const stStudents = formStudents.filter((s: any) => Number(s.stream_id) === Number(st.id));
      if (!stStudents.length) return;
      const stIds = new Set(stStudents.map((s: any) => s.id));
      const stMarks = formMarks.filter((m) => stIds.has(m.student_id));
      const stStats = descriptiveStats(stMarks.map((m) => Number(m.score || 0)));
      const gr = getSubjectGrade(stStats.mean, gradingSystem);

      // Compute KNEC best-7 mean points across students in this class stream
      let pointsSum = 0;
      let pointsCnt = 0;
      stStudents.forEach((s: any) => {
        const sm = stMarks.filter((m) => m.student_id === s.id);
        if (!sm.length) return;
        const proc = processStudentAllMarks(sm, subjects, gradingSystem);
        const res = computeKNECMeanGrade(proc);
        pointsSum += res.totalPoints / Math.max(1, res.best7.length);
        pointsCnt++;
      });

      // Subject extremes inside this class stream
      const subBuckets = new Map<number, number[]>();
      stMarks.forEach((m) => {
        if (!subBuckets.has(m.subject_id)) subBuckets.set(m.subject_id, []);
        subBuckets.get(m.subject_id)!.push(Number(m.score || 0));
      });
      const subMeans = Array.from(subBuckets.entries()).map(([sid, vals]) => ({
        name: subjectMap.get(sid)?.subject_name || `Sub #${sid}`,
        mean: vals.reduce((a, b) => a + b, 0) / vals.length,
      })).sort((a, b) => b.mean - a.mean);

      const ctLink = subjectTeachers.find(
        (lnk) => lnk.is_class_teacher && Number(lnk.form_id) === Number(f.id) && Number(lnk.stream_id) === Number(st.id)
      );
      const ctObj = ctLink ? teacherMap.get(ctLink.teacher_id) : null;
      const classTeacher = ctObj ? `${ctObj.first_name} ${ctObj.last_name}` : 'Unassigned';

      const feeCollected = stStudents.reduce((s: number, stu: any) => s + (feeByStudent.get(stu.id) || 0), 0);

      classStreamRows.push({
        formId: Number(f.id),
        formName: f.form_name,
        streamId: Number(st.id),
        streamName: st.stream_name,
        label: `${f.form_name} ${st.stream_name}`,
        classTeacher,
        studentCount: stStudents.length,
        boysCount: stStudents.filter((s: any) => !/f/i.test(String(s.gender || ''))).length,
        girlsCount: stStudents.filter((s: any) => /f/i.test(String(s.gender || ''))).length,
        entries: stStats.count,
        stats: stStats,
        grade: stStats.count > 0 ? gr.grade : '—',
        meanPoints: pointsCnt > 0 ? pointsSum / pointsCnt : gr.points,
        valueAddedVsForm: stStats.count > 0 && formStats.count > 0 ? stStats.mean - formStats.mean : 0,
        valueAddedVsSchool: stStats.count > 0 && schoolAvg > 0 ? stStats.mean - schoolAvg : 0,
        regression: buildPeriodRegression(stMarks),
        topSubject: subMeans[0] || null,
        weakSubject: subMeans.length > 1 ? subMeans[subMeans.length - 1] : null,
        feeCollected,
      });
    });
  });

  // 2. Grade / Form Level Comparison Rows
  const formGradeRows: FormGradeComparisonRow[] = forms
    .map((f) => {
      const fStudents = computed.filteredStudents.filter((s: any) => Number(s.form_id) === Number(f.id));
      const fIds = new Set(fStudents.map((s: any) => s.id));
      const fMarks = filteredMarks.filter((m) => fIds.has(m.student_id));
      if (!fStudents.length && !fMarks.length) return null;

      const fStats = descriptiveStats(fMarks.map((m) => Number(m.score || 0)));
      const gr = getSubjectGrade(fStats.mean, gradingSystem);
      const boysIds = new Set(fStudents.filter((s: any) => !/f/i.test(String(s.gender || ''))).map((s: any) => s.id));
      const girlsIds = new Set(fStudents.filter((s: any) => /f/i.test(String(s.gender || ''))).map((s: any) => s.id));
      const boysSc = fMarks.filter((m) => boysIds.has(m.student_id)).map((m) => Number(m.score || 0));
      const girlsSc = fMarks.filter((m) => girlsIds.has(m.student_id)).map((m) => Number(m.score || 0));
      const boysMean = boysSc.length ? boysSc.reduce((a, b) => a + b, 0) / boysSc.length : 0;
      const girlsMean = girlsSc.length ? girlsSc.reduce((a, b) => a + b, 0) / girlsSc.length : 0;

      const fStreams = classStreamRows.filter((cs) => cs.formId === Number(f.id) && cs.entries > 0).sort((a, b) => b.stats.mean - a.stats.mean);
      const bestStream = fStreams[0] ? { name: fStreams[0].streamName, mean: fStreams[0].stats.mean } : null;
      const weakestStream = fStreams.length > 1 ? { name: fStreams[fStreams.length - 1].streamName, mean: fStreams[fStreams.length - 1].stats.mean } : null;
      const paritySpread = bestStream && weakestStream ? bestStream.mean - weakestStream.mean : 0;

      const fCbc = cbcAssessments.filter((a) => fIds.has(a.student_id));
      const cbcPass = fCbc.filter((a) => ['EE', 'ME', 'Exceeds Expectation', 'Meets Expectation'].includes(String(a.rubric_level || ''))).length;
      const cbcMasteryPct = fCbc.length ? (cbcPass / fCbc.length) * 100 : 0;

      const feeCollected = fStudents.reduce((s: number, stu: any) => s + (feeByStudent.get(stu.id) || 0), 0);
      const feeExpected = (feeStructByForm.get(f.id) || 0) * fStudents.length;
      const feePct = feeExpected > 0 ? Math.min(100, (feeCollected / feeExpected) * 100) : 0;
      const disciplineCount = disciplineRecords.filter((d) => fIds.has(d.student_id)).length;

      return {
        form: f,
        formName: f.form_name,
        system: f.education_system || (/grade/i.test(f.form_name) ? 'CBC' : '8-4-4'),
        studentCount: fStudents.length,
        boysMean,
        girlsMean,
        entries: fStats.count,
        stats: fStats,
        grade: fStats.count > 0 ? gr.grade : '—',
        meanPoints: fStats.count > 0 ? gr.points : 0,
        vsSchool: fStats.count > 0 && schoolAvg > 0 ? fStats.mean - schoolAvg : 0,
        paritySpread,
        bestStream,
        weakestStream,
        regression: buildPeriodRegression(fMarks),
        cbcMasteryPct,
        feeCollected,
        feeExpected,
        feePct,
        disciplineCount,
      };
    })
    .filter(Boolean) as FormGradeComparisonRow[];

  // 3. Subject × Stream Heatmap Matrix
  const streamKeys = classStreamRows
    .filter((r) => r.entries > 0)
    .slice(0, 10)
    .map((r) => ({ key: `${r.formId}-${r.streamId}`, label: r.label }));

  const subjectStreamMatrix = (computed.subjectStats || [])
    .slice(0, 15)
    .map((sub: any) => {
      const streamCells: Record<string, { mean: number; grade: string; count: number }> = {};
      const cellMeans: number[] = [];
      streamKeys.forEach(({ key }) => {
        const [fIdStr, stIdStr] = key.split('-');
        const cellMarks = filteredMarks.filter((m) => {
          if (Number(m.subject_id) !== Number(sub.id)) return false;
          const stu = studentMap.get(m.student_id);
          return stu && String(stu.form_id) === fIdStr && String(stu.stream_id) === stIdStr;
        });
        if (cellMarks.length > 0) {
          const avg = cellMarks.reduce((s, m) => s + Number(m.score || 0), 0) / cellMarks.length;
          streamCells[key] = { mean: avg, grade: getSubjectGrade(avg, gradingSystem).grade, count: cellMarks.length };
          cellMeans.push(avg);
        }
      });
      const paritySpread = cellMeans.length > 1 ? Math.max(...cellMeans) - Math.min(...cellMeans) : 0;
      return {
        subjectId: sub.id,
        subjectName: sub.subject_name,
        schoolMean: sub.avg,
        nationalGap: sub.national?.gap || 0,
        streamCells,
        paritySpread,
      };
    });

  // 4. Multi-Series Chronological Linear Trajectory
  const periodGroups = new Map<string, { label: string; sort: number; marks: any[] }>();
  filteredMarks.forEach((m) => {
    const label = `T${m.term_id || 1} ${m.exam_type || 'Exam'}`;
    if (!periodGroups.has(label)) {
      periodGroups.set(label, { label, sort: seriesSortWeight(m.term_id, m.exam_type), marks: [] });
    }
    periodGroups.get(label)!.marks.push(m);
  });
  const orderedPeriods = Array.from(periodGroups.values()).sort((a, b) => a.sort - b.sort);
  const labels = orderedPeriods.map((p) => p.label);
  const actualMeans = orderedPeriods.map((p) => {
    const sc = p.marks.map((m) => Number(m.score || 0));
    return sc.length ? Math.round((sc.reduce((a, b) => a + b, 0) / sc.length) * 10) / 10 : 0;
  });
  const seriesReg = linearRegressionOLS(actualMeans.map((y, x) => ({ x, y })));
  const regressionLine = actualMeans.map((_, x) => Math.round(seriesReg.predict(x) * 10) / 10);

  const sortedForms = [...formGradeRows].filter((f) => f.entries > 0).sort((a, b) => b.stats.mean - a.stats.mean);
  const trackedForms = sortedForms.slice(0, 3);
  const topFormSeries = trackedForms.map((tf) => ({
    name: tf.formName,
    values: orderedPeriods.map((p) => {
      const fm = p.marks.filter((m) => Number(studentMap.get(m.student_id)?.form_id) === Number(tf.form.id));
      if (!fm.length) return null;
      return Math.round((fm.reduce((s, m) => s + Number(m.score || 0), 0) / fm.length) * 10) / 10;
    }),
  }));

  // 5. Historical KCSE Year-Over-Year Comparison & Linear Projection
  const kcseYears = [...kcseHistory]
    .filter((k) => Number(k.year || 0) > 0)
    .sort((a, b) => Number(a.year) - Number(b.year))
    .map((k) => ({
      year: Number(k.year),
      meanScore: Number(k.mean_score || k.mean_points || 0),
      meanGrade: k.mean_grade || '—',
      candidates: Number(k.total_candidates || k.candidates || 0),
    }));
  const kcseReg = linearRegressionOLS(kcseYears.map((y, idx) => ({ x: idx, y: y.meanScore })));
  const historicalBestMean = kcseYears.length ? Math.max(...kcseYears.map((k) => k.meanScore)) : 0;
  const targetBenchmarkMean = classTargets.length
    ? classTargets.reduce((s, t) => s + Number(t.target_mean || 0), 0) / classTargets.length
    : 65;

  // 6. Curriculum / Gender Comparatives
  const cbcScores = cbcAssessments
    .map((a) => Number(a.raw_score || ({ EE: 88, ME: 68, AE: 48, BE: 26 } as any)[String(a.rubric_level || '')] || 0))
    .filter((v) => v > 0);
  const cbcStat = descriptiveStats(cbcScores);
  const eightFourFourStat = descriptiveStats(filteredMarks.map((m) => Number(m.score || 0)));

  const curriculumComparison = [
    {
      label: '8-4-4 Secondary Examinations',
      students: new Set(filteredMarks.map((m) => m.student_id)).size,
      entries: eightFourFourStat.count,
      mean: eightFourFourStat.mean,
      passRate: eightFourFourStat.passRate,
      excellenceRate: eightFourFourStat.excellenceRate,
    },
    {
      label: 'CBC / JSS Competency Model',
      students: new Set(cbcAssessments.map((a) => a.student_id)).size,
      entries: cbcAssessments.length,
      mean: cbcStat.mean,
      passRate: cbcStat.passRate,
      excellenceRate: cbcStat.excellenceRate,
    },
    {
      label: 'Male Cohort (Boys)',
      students: computed.genderStats.M.students,
      entries: filteredMarks.filter((m) => !/f/i.test(String(studentMap.get(m.student_id)?.gender || ''))).length,
      mean: computed.genderStats.M.avg,
      passRate: computed.genderStats.M.passRate,
      excellenceRate: 0,
    },
    {
      label: 'Female Cohort (Girls)',
      students: computed.genderStats.F.students,
      entries: filteredMarks.filter((m) => /f/i.test(String(studentMap.get(m.student_id)?.gender || ''))).length,
      mean: computed.genderStats.F.avg,
      passRate: computed.genderStats.F.passRate,
      excellenceRate: 0,
    },
  ];

  return {
    classStreamRows: classStreamRows.sort((a, b) => b.stats.mean - a.stats.mean),
    formGradeRows,
    subjectStreamMatrix,
    streamKeys,
    examSeriesTrajectory: {
      labels,
      actualMeans,
      regressionLine,
      forecastPoint: seriesReg.nextForecast,
      nextLabel: 'Next Linear Forecast',
      regression: seriesReg,
      topFormSeries,
    },
    kcseComparative: {
      years: kcseYears,
      regression: kcseReg,
      predictedNextMean: kcseReg.nextForecast,
      currentLiveMean: schoolAvg,
      historicalBestMean,
      targetBenchmarkMean,
    },
    curriculumComparison,
  };
}

export function computeAcademicSnapshot(
  payload: PrincipalReportPayload,
  filters: { selTerm: string; selForm: string; selStream: string; selExamType: string }
) {
  const { students, subjects, examMarks, gradingSystem, forms, streams, teachers, subjectTeachers } = payload;
  const studentMap = new Map<number, any>(students.map((s) => [s.id, s]));
  const teacherMap = new Map<number, any>(teachers.map((t) => [t.id, t]));

  const filteredStudents = students.filter((s) => {
    if (filters.selForm && String(s.form_id) !== filters.selForm) return false;
    if (filters.selStream && String(s.stream_id) !== filters.selStream) return false;
    return true;
  });
  const allowedIds = new Set(filteredStudents.map((s) => s.id));

  const filteredMarks = examMarks.filter((m) => {
    if (filters.selTerm !== 'ALL' && String(m.term_id) !== filters.selTerm) return false;
    if (filters.selExamType !== 'ALL' && m.exam_type !== filters.selExamType) return false;
    if (!allowedIds.has(m.student_id)) return false;
    return true;
  });

  const allScores = filteredMarks.map((m) => Number(m.score || 0));
  const schoolAvg = allScores.length ? allScores.reduce((a, b) => a + b, 0) / allScores.length : 0;
  const meanGrade = getSubjectGrade(schoolAvg, gradingSystem).grade;
  const passCount = allScores.filter((s) => s >= 50).length;
  const passRate = allScores.length ? (passCount / allScores.length) * 100 : 0;

  const subjectStats = subjects
    .map((sub) => {
      const sm = filteredMarks.filter((m) => m.subject_id === sub.id);
      if (!sm.length) return null;
      const sc = sm.map((m) => Number(m.score || 0));
      const d = descriptiveStats(sc);
      const link = subjectTeachers.find((st) => st.subject_id === sub.id && (!filters.selForm || !st.form_id || String(st.form_id) === filters.selForm));
      const tch = link ? teacherMap.get(link.teacher_id) : null;
      return {
        ...sub,
        avg: d.mean,
        median: d.median,
        stdDev: d.stdDev,
        cv: d.cv,
        passRate: d.passRate,
        excellenceRate: d.excellenceRate,
        count: d.count,
        national: vsNational(sub.subject_name, d.mean),
        grade: getSubjectGrade(d.mean, gradingSystem),
        teacherName: tch ? `${tch.first_name} ${tch.last_name}` : (sm[0]?.entered_by_name || ''),
      };
    })
    .filter(Boolean)
    .sort((a: any, b: any) => b.avg - a.avg) as any[];

  const calcGender = (isFem: boolean) => {
    const gs = filteredStudents.filter((s) => (isFem ? /f/i.test(String(s.gender || '')) : !/f/i.test(String(s.gender || ''))));
    const gm = filteredMarks.filter((m) => gs.some((s) => s.id === m.student_id));
    const sc = gm.map((m) => Number(m.score || 0));
    const avg = sc.length ? sc.reduce((a, b) => a + b, 0) / sc.length : 0;
    const pRate = sc.length ? (sc.filter((v) => v >= 50).length / sc.length) * 100 : 0;
    return { students: gs.length, avg, passRate: pRate };
  };

  return {
    studentMap,
    filteredStudents,
    filteredMarks,
    schoolAvg,
    meanGrade,
    passRate,
    passCount,
    totalStudents: filteredStudents.length,
    totalEntries: filteredMarks.length,
    subjectStats,
    genderStats: { M: calcGender(false), F: calcGender(true) },
    forms,
    streams,
  };
}
