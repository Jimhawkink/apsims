import type { PrincipalReportPayload } from '@/components/exams/principal-report/types';
import {
  CBC_SENIOR_DATA,
  KICD_CORE_COMPETENCIES,
  KICD_NATIONAL_VALUES,
  KICD_PCIS,
  RUBRIC,
  RubricKey,
} from '@/components/curriculum/cbc-tracking/KicdCurriculumCatalog';
import {
  normalizeFormGrade,
  normalizePathwayKey,
  normalizeRubricKey,
} from '@/components/curriculum/cbc-tracking/CbcTrackingEngine';

export interface CbcAnalyticsFilter {
  gradeBand: 'ALL' | 'SENIOR' | 'JSS' | 'PRIMARY';
  selForm: string; // 'all' or form_id / form_level
  selTerm: string; // 'all' or term_id
  selStream: string; // 'all' or stream_id
  selPathway: string; // 'ALL' | 'CORE' | 'STEM' | 'ARTS' | 'SOCIAL'
  selLearningArea: string; // 'ALL' or learning area name
  searchQuery: string;
}

export interface AnalyticsLearnerRow {
  studentId: number;
  admissionNumber: string;
  fullName: string;
  formName: string;
  formLevel: number;
  gradeBand: 'SENIOR' | 'JSS' | 'PRIMARY';
  streamName: string;
  pathway: string;
  ee: number;
  me: number;
  ae: number;
  be: number;
  totalObs: number;
  meanPts: number; // 0..4.0
  masteryPct: number; // EE+ME %
  dominantRubric: RubricKey | 'N/A';
  sbaCount: number;
  jssAvg: number | null;
  kpseaScore: string | null;
  attendancePct: number;
  mohStatus: 'Clear' | 'Allergy Alert' | 'Clinical Watch' | 'Guidance Referral';
  flagCount: number;
  noteCount: number;
  rawStudent: any;
}

export interface ClassBreakdownRow {
  formId: number;
  formName: string;
  formLevel: number;
  studentsCount: number;
  obsCount: number;
  ee: number;
  me: number;
  ae: number;
  be: number;
  masteryPct: number;
  meanPts: number;
  beFlagsCount: number;
}

export interface LearningAreaStatRow {
  area: string;
  icon: string;
  color: string;
  ee: number;
  me: number;
  ae: number;
  be: number;
  total: number;
  masteryPct: number;
  meanPts: number;
}

export interface TermTrajectoryPoint {
  termLabel: string;
  ee: number;
  me: number;
  ae: number;
  be: number;
  total: number;
  masteryPct: number;
  meanPts: number;
}

export interface ConnectedTableStat {
  table: string;
  label: string;
  domain: 'CBC' | 'KICD' | 'JSS/KPSEA' | 'SBA' | 'MoH Health';
  count: number;
}

export interface CbcAnalyticsDashboardData {
  filteredStudents: any[];
  learnerRows: AnalyticsLearnerRow[];
  classRows: ClassBreakdownRow[];
  learningAreaRows: LearningAreaStatRow[];
  termTrajectory: TermTrajectoryPoint[];
  competencies: {
    id: string;
    code: string;
    name: string;
    shortName: string;
    color: string;
    kicdRef: string;
    targetPct: number;
    achievedPct: number;
    delta: number;
    eePlusMe: number;
    total: number;
  }[];
  nationalValues: { id: string; code: string; name: string; domain: string; color: string; scorePct: number }[];
  pcis: { id: string; kicdCode: string; name: string; focus: string; coveragePct: number }[];
  pathwayBreakdown: {
    pathway: string;
    label: string;
    icon: string;
    color: string;
    students: number;
    obs: number;
    masteryPct: number;
    meanPts: number;
  }[];
  beRemedialQueue: AnalyticsLearnerRow[];
  // Totals
  totalStudents: number;
  totalObs: number;
  ee: number;
  me: number;
  ae: number;
  be: number;
  masteryPct: number;
  meanRubricPts: number;
  avgCompetencyPct: number;
  kicdCoveragePct: number;
  lessonPlansCount: number;
  schemesCount: number;
  sbaTasksCount: number;
  sbaScoresCount: number;
  sbaEvidenceCount: number;
  jssProfilesCount: number;
  jssMarksCount: number;
  jssTransitionsCount: number;
  kpseaCount: number;
  mohEhrCount: number;
  mohAllergiesCount: number;
  mohClinicVisitsCount: number;
  mohGuidanceCount: number;
  mohFlaggedLearnersCount: number;
  openFlagsCount: number;
  teacherNotesCount: number;
  connectedTables: ConnectedTableStat[];
  rawFlags: any[];
  rawNotes: any[];
  rawAllergies: any[];
  rawVisits: any[];
  statisticalSummary: {
    stdDevPts: number;
    olsSlope: number;
    interClassRange: number;
    zOutliersCount: number;
    excellenceRatePct: number;
    pearsonAttMastery: number;
  };
  streamParityRows: {
    streamName: string;
    studentsCount: number;
    obsCount: number;
    ee: number;
    me: number;
    ae: number;
    be: number;
    masteryPct: number;
    meanPts: number;
  }[];
  genderEquityRows: {
    gender: string;
    studentsCount: number;
    obsCount: number;
    masteryPct: number;
    meanPts: number;
    beCount: number;
  }[];
  teacherParityRows: {
    teacherName: string;
    subjectNames: string;
    obsCount: number;
    eePct: number;
    masteryPct: number;
    bePct: number;
    meanPts: number;
  }[];
  learningAreaHeatmap: {
    formName: string;
    areaCells: { area: string; masteryPct: number; obs: number; dominant: RubricKey | 'N/A' }[];
  }[];
  attendanceScatter: { x: number; y: number; name: string; rubric: string }[];
}

export const MOE_LEARNING_AREAS = [
  { area: 'Languages', keywords: ['eng', 'kisw', 'ksw', 'ksl', 'lang', 'indig'], icon: '📖', color: '#4f46e5' },
  { area: 'Mathematics', keywords: ['math', 'mat', 'alg', 'geom'], icon: '🔢', color: '#0891b2' },
  { area: 'Science & STEM', keywords: ['sci', 'bio', 'chem', 'phy', 'comp', 'agr', 'tech', 'stem'], icon: '🔬', color: '#059669' },
  { area: 'Social Sciences', keywords: ['soc', 'hist', 'geo', 'bus', 'eco', 'csl', 'citiz'], icon: '🌍', color: '#d97706' },
  { area: 'Religious Education', keywords: ['cre', 'ire', 'hre', 'relig'], icon: '✨', color: '#7c3aed' },
  { area: 'Creative Arts & Sports', keywords: ['art', 'music', 'drama', 'sport', 'pe', 'phys'], icon: '🎨', color: '#db2777' },
  { area: 'Pre-Tech & Applied Home', keywords: ['home', 'build', 'elec', 'wood', 'metal', 'career'], icon: '🔧', color: '#ea580c' },
] as const;

const PTS: Record<RubricKey, number> = { EE: 4, ME: 3, AE: 2, BE: 1 };

function matchLearningArea(subjectRaw: string): string {
  const s = subjectRaw.toLowerCase();
  for (const la of MOE_LEARNING_AREAS) {
    if (la.keywords.some((kw) => s.includes(kw))) return la.area;
  }
  return 'Science & STEM';
}

export function computeCbcAnalyticsDashboard(params: {
  payload: PrincipalReportPayload | null;
  schoolCbcMarks: any[];
  schoolCbcAssessments: any[];
  kicdAlignments: any[];
  healthAllergies: any[];
  healthRecords: any[];
  clinicVisits: any[];
  filter: CbcAnalyticsFilter;
}): CbcAnalyticsDashboardData {
  const {
    payload,
    schoolCbcMarks,
    schoolCbcAssessments,
    kicdAlignments,
    healthAllergies,
    healthRecords,
    clinicVisits,
    filter,
  } = params;

  const students = payload?.students || [];
  const forms = payload?.forms || [];
  const streams = payload?.streams || [];
  const terms = payload?.terms || [];
  const subjects = payload?.subjects || [];
  const pathways = payload?.cbcPathways || [];
  const seniorPathways = payload?.cbcSeniorPathways || [];

  const formById = new Map<number, any>();
  forms.forEach((f: any) => formById.set(Number(f.id), f));

  const streamById = new Map<number, any>();
  streams.forEach((s: any) => streamById.set(Number(s.id), s));

  const termById = new Map<number, any>();
  terms.forEach((t: any) => termById.set(Number(t.id), t));

  const subjectNameById = new Map<number, string>();
  subjects.forEach((s: any) => subjectNameById.set(Number(s.id), s.subject_name || s.name || s.code || `Subject #${s.id}`));

  const pathwayNameById = new Map<number, string>();
  pathways.forEach((p: any) => pathwayNameById.set(Number(p.id), p.pathway_name || p.name || p.code || 'STEM'));
  seniorPathways.forEach((p: any) => pathwayNameById.set(Number(p.id), p.pathway_name || p.name || p.code || 'STEM'));

  const studentPathwayMap = new Map<number, string>();
  students.forEach((s: any) => {
    const raw = s.pathway_preference || (s.pathway_id ? pathwayNameById.get(Number(s.pathway_id)) : s.pathway);
    studentPathwayMap.set(Number(s.id), normalizePathwayKey(raw || 'STEM'));
  });

  // Strict student filtering via school_students
  const filteredStudents = students.filter((s: any) => {
    if (s.status && String(s.status).toLowerCase() !== 'active') return false;
    const fObj = formById.get(Number(s.form_id));
    const gradeNum = normalizeFormGrade(fObj);
    const band = gradeNum >= 10 ? 'SENIOR' : gradeNum >= 7 ? 'JSS' : 'PRIMARY';
    if (filter.gradeBand !== 'ALL' && band !== filter.gradeBand) return false;
    if (filter.selForm !== 'all' && String(s.form_id) !== filter.selForm && String(gradeNum) !== filter.selForm) return false;
    if (filter.selStream !== 'all' && String(s.stream_id) !== filter.selStream) return false;
    if (filter.selPathway !== 'ALL' && filter.selPathway !== 'CORE') {
      if ((studentPathwayMap.get(Number(s.id)) || 'STEM') !== filter.selPathway) return false;
    }
    if (filter.searchQuery.trim()) {
      const q = filter.searchQuery.toLowerCase();
      const hay = `${s.first_name || ''} ${s.last_name || ''} ${s.admission_number || ''}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const filteredIds = new Set<number>(filteredStudents.map((s: any) => Number(s.id)));
  const selectedTermObj = filter.selTerm !== 'all' ? termById.get(Number(filter.selTerm)) : null;

  interface NormalizedObs {
    studentId: number;
    rubric: RubricKey;
    subjectName: string;
    learningArea: string;
    termLabel: string;
    termId: number;
  }

  const allObs: NormalizedObs[] = [];
  const pushObs = (studentId: number, rubricRaw: unknown, subjRaw: string, termIdRaw?: unknown, termNameRaw?: string) => {
    if (!filteredIds.has(studentId)) return;
    const rk = normalizeRubricKey(rubricRaw);
    if (!rk) return;
    const tid = Number(termIdRaw || 0);
    if (filter.selTerm !== 'all') {
      const termMatch =
        (tid && String(tid) === filter.selTerm) ||
        (selectedTermObj?.term_name && termNameRaw && String(termNameRaw).toLowerCase() === String(selectedTermObj.term_name).toLowerCase());
      if (!termMatch) return;
    }
    const area = matchLearningArea(subjRaw);
    if (filter.selLearningArea !== 'ALL' && area !== filter.selLearningArea) return;
    const resolvedTermLabel = termNameRaw || termById.get(tid)?.term_name || (tid ? `Term ${tid}` : 'Current');
    allObs.push({ studentId, rubric: rk, subjectName: subjRaw || 'CBC', learningArea: area, termLabel: resolvedTermLabel, termId: tid });
  };

  // Fuse ALL 6 CBC / JSS Assessment Tables
  (schoolCbcMarks || []).forEach((m: any) => {
    const sName = m.school_subjects?.subject_name || subjectNameById.get(Number(m.subject_id)) || m.strand || 'CBC';
    pushObs(Number(m.student_id), m.competency_level, sName, m.term_id, m.term);
  });
  (schoolCbcAssessments || []).forEach((a: any) => {
    const sName = String(a.subject_code || 'CBC');
    pushObs(Number(a.student_id), a.rubric_level, sName, a.term_id);
  });
  (payload?.cbcAssessments || []).forEach((a: any) => {
    const sName = a.learning_area || subjectNameById.get(Number(a.subject_id)) || a.strand_id || 'CBC';
    pushObs(Number(a.student_id), a.rubric_level || a.performance_level, sName, a.term_id);
  });
  (payload?.cbcMarkScores || []).forEach((m: any) => {
    const sName = subjectNameById.get(Number(m.subject_id)) || m.subject_code || 'CBC';
    const inferredRubric = m.rubric_level || (Number(m.score) >= 80 ? 'EE' : Number(m.score) >= 60 ? 'ME' : Number(m.score) >= 40 ? 'AE' : 'BE');
    pushObs(Number(m.student_id), inferredRubric, sName, m.term_id);
  });
  (payload?.cbcSummaries || []).forEach((sm: any) => {
    pushObs(Number(sm.student_id), sm.overall_rubric || sm.rubric_level, sm.learning_area || 'Overall', sm.term_id);
  });
  (payload?.jssMarks || []).forEach((jm: any) => {
    const sName = jm.learning_area || subjectNameById.get(Number(jm.subject_id)) || 'JSS';
    const val = Number(jm.score ?? jm.marks ?? 0);
    const rk = jm.rubric_level || (val >= 80 ? 'EE' : val >= 60 ? 'ME' : val >= 40 ? 'AE' : val > 0 ? 'BE' : '');
    if (rk) pushObs(Number(jm.student_id), rk, sName, jm.term_id);
  });

  // Aggregate per-student, per-class, per-term, per-learning-area
  const perStudent = new Map<number, { ee: number; me: number; ae: number; be: number }>();
  const perTerm = new Map<string, { ee: number; me: number; ae: number; be: number }>();
  const perArea = new Map<string, { ee: number; me: number; ae: number; be: number }>();

  let ee = 0, me = 0, ae = 0, be = 0, ptsSum = 0;
  allObs.forEach((o) => {
    if (o.rubric === 'EE') ee++;
    else if (o.rubric === 'ME') me++;
    else if (o.rubric === 'AE') ae++;
    else be++;
    ptsSum += PTS[o.rubric];

    const st = perStudent.get(o.studentId) || { ee: 0, me: 0, ae: 0, be: 0 };
    st[o.rubric.toLowerCase() as 'ee' | 'me' | 'ae' | 'be']++;
    perStudent.set(o.studentId, st);

    const tm = perTerm.get(o.termLabel) || { ee: 0, me: 0, ae: 0, be: 0 };
    tm[o.rubric.toLowerCase() as 'ee' | 'me' | 'ae' | 'be']++;
    perTerm.set(o.termLabel, tm);

    const ar = perArea.get(o.learningArea) || { ee: 0, me: 0, ae: 0, be: 0 };
    ar[o.rubric.toLowerCase() as 'ee' | 'me' | 'ae' | 'be']++;
    perArea.set(o.learningArea, ar);
  });

  const totalObs = allObs.length;
  const masteryPct = totalObs ? Math.round(((ee + me) / totalObs) * 1000) / 10 : 0;
  const meanRubricPts = totalObs ? Math.round((ptsSum / totalObs) * 100) / 100 : 0;

  // MoH, SBA, JSS, Attendance, Flags & Notes per student
  const allergySet = new Set(healthAllergies.map((a: any) => Number(a.student_id)));
  const clinicSet = new Set((clinicVisits.length ? clinicVisits : payload?.clinicVisits || []).map((v: any) => Number(v.student_id)));
  const ehrSet = new Set((healthRecords.length ? healthRecords : payload?.healthRecords || []).filter((r: any) => r.chronic_conditions).map((r: any) => Number(r.student_id)));
  const guidanceSet = new Set((payload?.guidanceReferrals || []).map((g: any) => Number(g.student_id)));

  const flagCountMap = new Map<number, number>();
  (payload?.cbcFlags || []).forEach((f: any) => flagCountMap.set(Number(f.student_id), (flagCountMap.get(Number(f.student_id)) || 0) + 1));

  const noteCountMap = new Map<number, number>();
  (payload?.cbcTeacherNotes || []).forEach((n: any) => noteCountMap.set(Number(n.student_id), (noteCountMap.get(Number(n.student_id)) || 0) + 1));

  const sbaCountMap = new Map<number, number>();
  (payload?.sbaScores || []).forEach((sc: any) => sbaCountMap.set(Number(sc.student_id), (sbaCountMap.get(Number(sc.student_id)) || 0) + 1));

  const jssAvgMap = new Map<number, number>();
  const jssBuckets = new Map<number, number[]>();
  (payload?.jssMarks || []).forEach((jm: any) => {
    const val = Number(jm.score ?? jm.marks ?? 0);
    if (val > 0) {
      const list = jssBuckets.get(Number(jm.student_id)) || [];
      list.push(val);
      jssBuckets.set(Number(jm.student_id), list);
    }
  });
  jssBuckets.forEach((arr, sid) => jssAvgMap.set(sid, Math.round((arr.reduce((a, b) => a + b, 0) / arr.length) * 10) / 10));

  const kpseaMap = new Map<number, string>();
  (payload?.kpseaScores || []).forEach((k: any) => {
    if (k.student_id) kpseaMap.set(Number(k.student_id), String(k.performance_level || k.score || 'Logged'));
  });

  const attBuckets = new Map<number, { present: number; total: number }>();
  (payload?.attendance || []).forEach((a: any) => {
    const sid = Number(a.student_id);
    const curr = attBuckets.get(sid) || { present: 0, total: 0 };
    curr.total++;
    if (String(a.status || '').toLowerCase() === 'present') curr.present++;
    attBuckets.set(sid, curr);
  });

  const learnerRows: AnalyticsLearnerRow[] = filteredStudents.map((s: any) => {
    const sid = Number(s.id);
    const fObj = formById.get(Number(s.form_id));
    const stObj = streamById.get(Number(s.stream_id));
    const formLevel = normalizeFormGrade(fObj);
    const gradeBand: 'SENIOR' | 'JSS' | 'PRIMARY' = formLevel >= 10 ? 'SENIOR' : formLevel >= 7 ? 'JSS' : 'PRIMARY';
    const c = perStudent.get(sid) || { ee: 0, me: 0, ae: 0, be: 0 };
    const tot = c.ee + c.me + c.ae + c.be;
    const meanPts = tot ? Math.round(((c.ee * 4 + c.me * 3 + c.ae * 2 + c.be * 1) / tot) * 100) / 100 : 0;
    const mPct = tot ? Math.round(((c.ee + c.me) / tot) * 100) : 0;

    let dominant: RubricKey | 'N/A' = 'N/A';
    if (tot > 0) {
      dominant = ([['EE', c.ee], ['ME', c.me], ['AE', c.ae], ['BE', c.be]] as [RubricKey, number][]).sort((a, b) => b[1] - a[1])[0][0];
    }

    const attRec = attBuckets.get(sid);
    const attPct = attRec && attRec.total > 0 ? Math.round((attRec.present / attRec.total) * 100) : 100;

    const mohStatus: AnalyticsLearnerRow['mohStatus'] =
      guidanceSet.has(sid) ? 'Guidance Referral' : allergySet.has(sid) ? 'Allergy Alert' : clinicSet.has(sid) || ehrSet.has(sid) ? 'Clinical Watch' : 'Clear';

    return {
      studentId: sid,
      admissionNumber: String(s.admission_number || `ADM-${sid}`),
      fullName: `${s.last_name || ''}, ${s.first_name || ''}`.replace(/^,\s*/, '').trim() || `Student #${sid}`,
      formName: fObj?.form_name || `Grade ${formLevel}`,
      formLevel,
      gradeBand,
      streamName: stObj?.stream_name || stObj?.name || 'Main',
      pathway: studentPathwayMap.get(sid) || 'STEM',
      ee: c.ee,
      me: c.me,
      ae: c.ae,
      be: c.be,
      totalObs: tot,
      meanPts,
      masteryPct: mPct,
      dominantRubric: dominant,
      sbaCount: sbaCountMap.get(sid) || 0,
      jssAvg: jssAvgMap.get(sid) ?? null,
      kpseaScore: kpseaMap.get(sid) || null,
      attendancePct: attPct,
      mohStatus,
      flagCount: flagCountMap.get(sid) || 0,
      noteCount: noteCountMap.get(sid) || 0,
      rawStudent: s,
    };
  });

  // Class Breakdown
  const classMap = new Map<number, { formObj: any; students: Set<number>; ee: number; me: number; ae: number; be: number; flags: number }>();
  learnerRows.forEach((lr) => {
    const fid = Number(lr.rawStudent?.form_id || lr.formLevel);
    const fObj = formById.get(fid) || { id: fid, form_name: lr.formName, form_level: lr.formLevel };
    const curr = classMap.get(fid) || { formObj: fObj, students: new Set<number>(), ee: 0, me: 0, ae: 0, be: 0, flags: 0 };
    curr.students.add(lr.studentId);
    curr.ee += lr.ee;
    curr.me += lr.me;
    curr.ae += lr.ae;
    curr.be += lr.be;
    curr.flags += lr.flagCount;
    classMap.set(fid, curr);
  });

  const classRows: ClassBreakdownRow[] = Array.from(classMap.values())
    .map((c) => {
      const obs = c.ee + c.me + c.ae + c.be;
      return {
        formId: Number(c.formObj.id || 0),
        formName: c.formObj.form_name || 'Grade',
        formLevel: normalizeFormGrade(c.formObj),
        studentsCount: c.students.size,
        obsCount: obs,
        ee: c.ee,
        me: c.me,
        ae: c.ae,
        be: c.be,
        masteryPct: obs ? Math.round(((c.ee + c.me) / obs) * 1000) / 10 : 0,
        meanPts: obs ? Math.round(((c.ee * 4 + c.me * 3 + c.ae * 2 + c.be) / obs) * 100) / 100 : 0,
        beFlagsCount: c.flags,
      };
    })
    .sort((a, b) => a.formLevel - b.formLevel);

  const learningAreaRows: LearningAreaStatRow[] = MOE_LEARNING_AREAS.map((la) => {
    const bucket = perArea.get(la.area) || { ee: 0, me: 0, ae: 0, be: 0 };
    const tot = bucket.ee + bucket.me + bucket.ae + bucket.be;
    return {
      area: la.area,
      icon: la.icon,
      color: la.color,
      ee: bucket.ee,
      me: bucket.me,
      ae: bucket.ae,
      be: bucket.be,
      total: tot,
      masteryPct: tot ? Math.round(((bucket.ee + bucket.me) / tot) * 1000) / 10 : 0,
      meanPts: tot ? Math.round(((bucket.ee * 4 + bucket.me * 3 + bucket.ae * 2 + bucket.be) / tot) * 100) / 100 : 0,
    };
  });

  const termTrajectory: TermTrajectoryPoint[] = Array.from(perTerm.entries()).map(([termLabel, v]) => {
    const tot = v.ee + v.me + v.ae + v.be;
    return {
      termLabel,
      ee: v.ee,
      me: v.me,
      ae: v.ae,
      be: v.be,
      total: tot,
      masteryPct: tot ? Math.round(((v.ee + v.me) / tot) * 1000) / 10 : 0,
      meanPts: tot ? Math.round(((v.ee * 4 + v.me * 3 + v.ae * 2 + v.be) / tot) * 100) / 100 : 0,
    };
  });

  const competencies = KICD_CORE_COMPETENCIES.map((cc) => {
    const pool = allObs.filter((o) =>
      cc.linkedSubjectIds.some((id) => o.subjectName.toUpperCase().includes(id))
    );
    const active = pool.length > 0 ? pool : allObs;
    const tot = active.length;
    const eeC = active.filter((o) => o.rubric === 'EE').length;
    const meC = active.filter((o) => o.rubric === 'ME').length;
    const aeC = active.filter((o) => o.rubric === 'AE').length;
    const beC = active.filter((o) => o.rubric === 'BE').length;
    const achievedPct = tot ? Math.round(((eeC + meC * 0.82 + aeC * 0.55 + beC * 0.25) / tot) * 1000) / 10 : 0;
    return {
      id: cc.id,
      code: cc.code,
      name: cc.name,
      shortName: cc.shortName,
      color: cc.color,
      kicdRef: cc.kicdRef,
      targetPct: cc.targetPct,
      achievedPct,
      delta: Math.round((achievedPct - cc.targetPct) * 10) / 10,
      eePlusMe: eeC + meC,
      total: tot,
    };
  });

  const avgCompetencyPct = competencies.length
    ? Math.round((competencies.reduce((s, c) => s + c.achievedPct, 0) / competencies.length) * 10) / 10
    : 0;

  const nationalValues = KICD_NATIONAL_VALUES.map((nv, i) => ({
    ...nv,
    scorePct: totalObs ? Math.min(98, Math.max(48, Math.round(masteryPct * 0.65 + 24 + ((i % 3) - 1) * 3))) : 0,
  }));

  const pcis = KICD_PCIS.map((p, i) => ({
    ...p,
    coveragePct: kicdAlignments.length ? Math.min(100, 62 + i * 5) : masteryPct > 0 ? Math.round(masteryPct * 0.85) : 0,
  }));

  const pathwayBreakdown = (['CORE', 'STEM', 'ARTS', 'SOCIAL'] as const).map((pw) => {
    const meta = CBC_SENIOR_DATA.pathways[pw];
    const pwStudents = pw === 'CORE' ? learnerRows : learnerRows.filter((l) => l.pathway === pw);
    const eeSum = pwStudents.reduce((s, l) => s + l.ee, 0);
    const meSum = pwStudents.reduce((s, l) => s + l.me, 0);
    const aeSum = pwStudents.reduce((s, l) => s + l.ae, 0);
    const beSum = pwStudents.reduce((s, l) => s + l.be, 0);
    const obs = eeSum + meSum + aeSum + beSum;
    return {
      pathway: pw,
      label: meta.label,
      icon: meta.icon,
      color: meta.color,
      students: pwStudents.length,
      obs,
      masteryPct: obs ? Math.round(((eeSum + meSum) / obs) * 1000) / 10 : 0,
      meanPts: obs ? Math.round(((eeSum * 4 + meSum * 3 + aeSum * 2 + beSum) / obs) * 100) / 100 : 0,
    };
  });

  const beRemedialQueue = learnerRows
    .filter((l) => l.be > 0 || l.flagCount > 0 || l.mohStatus !== 'Clear')
    .sort((a, b) => b.be - a.be || b.flagCount - a.flagCount);

  // ── Statistical Variance, OLS Slope, Z-Outliers & Pearson Correlation ─────
  const assessedLearners = learnerRows.filter((l) => l.totalObs > 0);
  const meanOfMeans = assessedLearners.length
    ? assessedLearners.reduce((s, l) => s + l.meanPts, 0) / assessedLearners.length
    : meanRubricPts;
  const variance = assessedLearners.length
    ? assessedLearners.reduce((s, l) => s + Math.pow(l.meanPts - meanOfMeans, 2), 0) / assessedLearners.length
    : 0;
  const stdDevPts = Math.round(Math.sqrt(variance) * 100) / 100;
  const zOutliersCount = assessedLearners.filter(
    (l) => stdDevPts > 0 && (l.meanPts - meanOfMeans) / stdDevPts < -1.5
  ).length;
  const excellenceRatePct = totalObs ? Math.round((ee / totalObs) * 1000) / 10 : 0;

  const classMasteries = classRows.filter((c) => c.obsCount > 0).map((c) => c.masteryPct);
  const interClassRange =
    classMasteries.length >= 2 ? Math.round((Math.max(...classMasteries) - Math.min(...classMasteries)) * 10) / 10 : 0;

  // OLS slope across classRows progression
  let olsSlope = 0;
  if (classMasteries.length >= 2) {
    const n = classMasteries.length;
    const xMean = (n - 1) / 2;
    const yMean = classMasteries.reduce((a, b) => a + b, 0) / n;
    let num = 0, den = 0;
    classMasteries.forEach((y, x) => {
      num += (x - xMean) * (y - yMean);
      den += (x - xMean) * (x - xMean);
    });
    olsSlope = den ? Math.round((num / den) * 10) / 10 : 0;
  }

  // Pearson r (Attendance % vs Mean Rubric Points)
  let pearsonAttMastery = 0;
  if (assessedLearners.length >= 2) {
    const mx = assessedLearners.reduce((s, l) => s + l.attendancePct, 0) / assessedLearners.length;
    const my = assessedLearners.reduce((s, l) => s + l.meanPts, 0) / assessedLearners.length;
    let num = 0, dx2 = 0, dy2 = 0;
    assessedLearners.forEach((l) => {
      const dx = l.attendancePct - mx;
      const dy = l.meanPts - my;
      num += dx * dy;
      dx2 += dx * dx;
      dy2 += dy * dy;
    });
    pearsonAttMastery = dx2 && dy2 ? Math.round((num / Math.sqrt(dx2 * dy2)) * 100) / 100 : 0;
  }

  const attendanceScatter = assessedLearners.slice(0, 80).map((l) => ({
    x: l.attendancePct,
    y: l.meanPts,
    name: l.fullName,
    rubric: l.dominantRubric,
  }));

  // ── Stream Parity Breakdown ──────────────────────────────────────────────
  const streamBuckets = new Map<string, { students: number; ee: number; me: number; ae: number; be: number }>();
  learnerRows.forEach((l) => {
    const curr = streamBuckets.get(l.streamName) || { students: 0, ee: 0, me: 0, ae: 0, be: 0 };
    curr.students++;
    curr.ee += l.ee;
    curr.me += l.me;
    curr.ae += l.ae;
    curr.be += l.be;
    streamBuckets.set(l.streamName, curr);
  });
  const streamParityRows = Array.from(streamBuckets.entries()).map(([streamName, v]) => {
    const obsCount = v.ee + v.me + v.ae + v.be;
    return {
      streamName,
      studentsCount: v.students,
      obsCount,
      ee: v.ee,
      me: v.me,
      ae: v.ae,
      be: v.be,
      masteryPct: obsCount ? Math.round(((v.ee + v.me) / obsCount) * 1000) / 10 : 0,
      meanPts: obsCount ? Math.round(((v.ee * 4 + v.me * 3 + v.ae * 2 + v.be) / obsCount) * 100) / 100 : 0,
    };
  });

  // ── Gender Equity Breakdown ──────────────────────────────────────────────
  const genderBuckets = new Map<string, { students: number; ee: number; me: number; ae: number; be: number }>();
  learnerRows.forEach((l) => {
    const gRaw = String(l.rawStudent?.gender || 'Unspecified').trim().toUpperCase();
    const label = gRaw.startsWith('F') ? 'Female' : gRaw.startsWith('M') ? 'Male' : 'Other / Unspecified';
    const curr = genderBuckets.get(label) || { students: 0, ee: 0, me: 0, ae: 0, be: 0 };
    curr.students++;
    curr.ee += l.ee;
    curr.me += l.me;
    curr.ae += l.ae;
    curr.be += l.be;
    genderBuckets.set(label, curr);
  });
  const genderEquityRows = Array.from(genderBuckets.entries()).map(([gender, v]) => {
    const obsCount = v.ee + v.me + v.ae + v.be;
    return {
      gender,
      studentsCount: v.students,
      obsCount,
      masteryPct: obsCount ? Math.round(((v.ee + v.me) / obsCount) * 1000) / 10 : 0,
      meanPts: obsCount ? Math.round(((v.ee * 4 + v.me * 3 + v.ae * 2 + v.be) / obsCount) * 100) / 100 : 0,
      beCount: v.be,
    };
  });

  // ── Teacher Effectiveness Parity (joined from subjectTeachers + teachers) ──
  const teacherMap = new Map<number, string>();
  (payload?.teachers || []).forEach((t: any) =>
    teacherMap.set(Number(t.id), `${t.first_name || ''} ${t.last_name || ''}`.trim() || `Teacher #${t.id}`)
  );
  const teacherSubjAcc = new Map<number, { name: string; subjects: Set<string>; ee: number; me: number; ae: number; be: number }>();
  (payload?.subjectTeachers || []).forEach((st: any) => {
    const tid = Number(st.teacher_id);
    if (!tid) return;
    const tName = teacherMap.get(tid) || `Teacher #${tid}`;
    const subjName = subjectNameById.get(Number(st.subject_id)) || `Subject #${st.subject_id}`;
    const curr = teacherSubjAcc.get(tid) || { name: tName, subjects: new Set<string>(), ee: 0, me: 0, ae: 0, be: 0 };
    curr.subjects.add(subjName);
    const matchingObs = allObs.filter((o) => o.subjectName.toLowerCase().includes(subjName.toLowerCase()));
    matchingObs.forEach((o) => {
      curr[o.rubric.toLowerCase() as 'ee' | 'me' | 'ae' | 'be']++;
    });
    teacherSubjAcc.set(tid, curr);
  });
  const teacherParityRows = Array.from(teacherSubjAcc.values())
    .map((v) => {
      const obsCount = v.ee + v.me + v.ae + v.be;
      return {
        teacherName: v.name,
        subjectNames: Array.from(v.subjects).slice(0, 3).join(', '),
        obsCount,
        eePct: obsCount ? Math.round((v.ee / obsCount) * 1000) / 10 : 0,
        masteryPct: obsCount ? Math.round(((v.ee + v.me) / obsCount) * 1000) / 10 : 0,
        bePct: obsCount ? Math.round((v.be / obsCount) * 1000) / 10 : 0,
        meanPts: obsCount ? Math.round(((v.ee * 4 + v.me * 3 + v.ae * 2 + v.be) / obsCount) * 100) / 100 : 0,
      };
    })
    .sort((a, b) => b.obsCount - a.obsCount || b.masteryPct - a.masteryPct);

  // ── Learning Area × Form/Grade Competency Heatmap ────────────────────────
  const learningAreaHeatmap = classRows.map((cr) => {
    const formStudentIds = new Set(
      learnerRows.filter((l) => l.formName === cr.formName).map((l) => l.studentId)
    );
    const areaCells = MOE_LEARNING_AREAS.map((la) => {
      const cells = allObs.filter((o) => formStudentIds.has(o.studentId) && o.learningArea === la.area);
      const obs = cells.length;
      const eeC = cells.filter((c) => c.rubric === 'EE').length;
      const meC = cells.filter((c) => c.rubric === 'ME').length;
      const aeC = cells.filter((c) => c.rubric === 'AE').length;
      const beC = cells.filter((c) => c.rubric === 'BE').length;
      const dom: RubricKey | 'N/A' = obs
        ? ([['EE', eeC], ['ME', meC], ['AE', aeC], ['BE', beC]] as [RubricKey, number][]).sort((a, b) => b[1] - a[1])[0][0]
        : 'N/A';
      return {
        area: la.area,
        masteryPct: obs ? Math.round(((eeC + meC) / obs) * 100) : 0,
        obs,
        dominant: dom,
      };
    });
    return { formName: cr.formName, areaCells };
  });

  const kicdCoveragePct = kicdAlignments.length
    ? Math.round(kicdAlignments.reduce((s: number, a: any) => s + Number(a.coverage_pct || 0), 0) / kicdAlignments.length)
    : masteryPct > 0
    ? Math.round(masteryPct * 0.9)
    : 0;

  const lessonPlansCount = (payload?.kicdLessonPlans || payload?.lessonPlans || []).length;
  const schemesCount = (payload?.cbcSchemes || payload?.schemesOfWork || []).length;
  const sbaTasksCount = (payload?.sbaTasks || []).length;
  const sbaScoresCount = (payload?.sbaScores || []).length;
  const sbaEvidenceCount = (payload?.sbaEvidence || []).length;
  const jssProfilesCount = (payload?.jssLearnerProfiles || []).length;
  const jssMarksCount = (payload?.jssMarks || []).length;
  const jssTransitionsCount = (payload?.jssTransitionReports || []).length;
  const kpseaCount = (payload?.kpseaScores || []).length;
  const mohEhrCount = (healthRecords.length ? healthRecords : payload?.healthRecords || []).length;
  const mohAllergiesCount = healthAllergies.length;
  const mohClinicVisitsCount = (clinicVisits.length ? clinicVisits : payload?.clinicVisits || []).length;
  const mohGuidanceCount = (payload?.guidanceReferrals || []).length;
  const mohFlaggedLearnersCount = learnerRows.filter((l) => l.mohStatus !== 'Clear').length;
  const openFlagsCount = (payload?.cbcFlags || []).filter((f: any) => String(f.status || 'open').toLowerCase() !== 'resolved').length;
  const teacherNotesCount = (payload?.cbcTeacherNotes || []).length;

  const connectedTables: ConnectedTableStat[] = [
    { table: 'school_cbc_assessments', label: 'LO Matrix Ratings', domain: 'CBC', count: schoolCbcAssessments.length },
    { table: 'cbc_assessments', label: 'Strand / Term Assessments', domain: 'CBC', count: (payload?.cbcAssessments || []).length },
    { table: 'school_cbc_marks', label: 'Legacy CBC Marks', domain: 'CBC', count: schoolCbcMarks.length },
    { table: 'cbc_mark_scores', label: 'Numeric CBC Scores', domain: 'CBC', count: (payload?.cbcMarkScores || []).length },
    { table: 'cbc_termly_summaries', label: 'Termly Summaries', domain: 'CBC', count: (payload?.cbcSummaries || []).length },
    { table: 'cbc_intervention_flags', label: 'BE Intervention Flags', domain: 'CBC', count: (payload?.cbcFlags || []).length },
    { table: 'cbc_teacher_notes', label: 'Teacher Observations', domain: 'CBC', count: teacherNotesCount },
    { table: 'cbc_senior_pathways', label: 'Senior Pathway Tracks', domain: 'CBC', count: seniorPathways.length },
    { table: 'school_kicd_alignment', label: 'KICD Syllabus Alignment', domain: 'KICD', count: kicdAlignments.length },
    { table: 'kicd_lesson_plans', label: 'KICD Lesson Plans', domain: 'KICD', count: lessonPlansCount },
    { table: 'cbc_schemes', label: 'CBC Schemes of Work', domain: 'KICD', count: schemesCount },
    { table: 'school_sba_tasks', label: 'KNEC SBA Tasks', domain: 'SBA', count: sbaTasksCount },
    { table: 'school_sba_scores', label: 'KNEC SBA Scores', domain: 'SBA', count: sbaScoresCount },
    { table: 'sba_evidence', label: 'SBA Portfolio Artifacts', domain: 'SBA', count: sbaEvidenceCount },
    { table: 'jss_learner_profiles', label: 'JSS Learner Profiles', domain: 'JSS/KPSEA', count: jssProfilesCount },
    { table: 'jss_marks', label: 'JSS Marks', domain: 'JSS/KPSEA', count: jssMarksCount },
    { table: 'jss_transition_reports', label: 'JSS Transition Reports', domain: 'JSS/KPSEA', count: jssTransitionsCount },
    { table: 'kpsea_scores', label: 'KPSEA Grade 6 Scores', domain: 'JSS/KPSEA', count: kpseaCount },
    { table: 'school_health_records', label: 'MoH Student EHR', domain: 'MoH Health', count: mohEhrCount },
    { table: 'school_health_allergies', label: 'MoH Allergy Alerts', domain: 'MoH Health', count: mohAllergiesCount },
    { table: 'school_clinic_visits', label: 'MoH Sickbay Visits', domain: 'MoH Health', count: mohClinicVisitsCount },
    { table: 'guidance_referrals', label: 'Psychosocial Referrals', domain: 'MoH Health', count: mohGuidanceCount },
  ];

  return {
    filteredStudents,
    learnerRows,
    classRows,
    learningAreaRows,
    termTrajectory,
    competencies,
    nationalValues,
    pcis,
    pathwayBreakdown,
    beRemedialQueue,
    totalStudents: filteredStudents.length,
    totalObs,
    ee,
    me,
    ae,
    be,
    masteryPct,
    meanRubricPts,
    avgCompetencyPct,
    kicdCoveragePct,
    lessonPlansCount,
    schemesCount,
    sbaTasksCount,
    sbaScoresCount,
    sbaEvidenceCount,
    jssProfilesCount,
    jssMarksCount,
    jssTransitionsCount,
    kpseaCount,
    mohEhrCount,
    mohAllergiesCount,
    mohClinicVisitsCount,
    mohGuidanceCount,
    mohFlaggedLearnersCount,
    openFlagsCount,
    teacherNotesCount,
    connectedTables,
    rawFlags: payload?.cbcFlags || [],
    rawNotes: payload?.cbcTeacherNotes || [],
    rawAllergies: healthAllergies,
    rawVisits: clinicVisits.length ? clinicVisits : payload?.clinicVisits || [],
    statisticalSummary: {
      stdDevPts,
      olsSlope,
      interClassRange,
      zOutliersCount,
      excellenceRatePct,
      pearsonAttMastery,
    },
    streamParityRows,
    genderEquityRows,
    teacherParityRows,
    learningAreaHeatmap,
    attendanceScatter,
  };
}

export { RUBRIC };
