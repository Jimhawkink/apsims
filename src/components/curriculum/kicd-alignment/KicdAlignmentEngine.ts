import type { PrincipalReportPayload } from '@/components/exams/principal-report/types';
import {
  CBC_SENIOR_DATA,
  KICD_CORE_COMPETENCIES,
  KICD_PCIS,
} from '@/components/curriculum/cbc-tracking/KicdCurriculumCatalog';
import { normalizeRubricKey } from '@/components/curriculum/cbc-tracking/CbcTrackingEngine';

export const KICD_844_AREAS = [
  { code: 'ENG', name: 'English', strands: ['Listening & Speaking', 'Reading', 'Writing', 'Grammar & Vocabulary'] },
  { code: 'KIS', name: 'Kiswahili', strands: ['Kusikiliza na Kuzungumza', 'Kusoma', 'Kuandika', 'Sarufi'] },
  { code: 'MAT', name: 'Mathematics', strands: ['Numbers & Algebra', 'Geometry', 'Statistics', 'Calculus'] },
  { code: 'BIO', name: 'Biology', strands: ['Cell Biology', 'Genetics', 'Ecology', 'Human Biology'] },
  { code: 'CHE', name: 'Chemistry', strands: ['Atomic Structure', 'Organic Chemistry', 'Electrochemistry', 'Thermochemistry'] },
  { code: 'PHY', name: 'Physics', strands: ['Mechanics', 'Waves & Optics', 'Electricity & Magnetism', 'Modern Physics'] },
  { code: 'GEO', name: 'Geography', strands: ['Physical Geography', 'Human Geography', 'Map Reading', 'Field Work'] },
  { code: 'HIS', name: 'History & Govt', strands: ['African History', 'Kenyan History', 'Government', 'International Relations'] },
  { code: 'BST', name: 'Business Studies', strands: ['Business Activities', 'Finance', 'Commerce', 'Entrepreneurship'] },
  { code: 'AGR', name: 'Agriculture', strands: ['Crop Production', 'Animal Husbandry', 'Farm Management', 'Agribusiness'] },
  { code: 'ICT', name: 'Computer Studies', strands: ['Hardware & Architecture', 'Programming', 'Networks', 'Database & Data'] },
  { code: 'ART', name: 'Visual Arts', strands: ['Drawing & Painting', 'Design & Applied Arts', 'Art History'] },
] as const;

export const KICD_BADGES = [
  { id: 'full_cov', name: 'Full KICD Coverage', icon: '🏆', criteria: 'Reach 100% average coverage', color: '#f59e0b', threshold: 100 },
  { id: 'kicd_ok', name: 'KICD Compliant', icon: '✅', criteria: 'Meet Ministry 70% minimum', color: '#059669', threshold: 70 },
  { id: 'ahead', name: 'Ahead of Schedule', icon: '⚡', criteria: 'Achieve 85%+ coverage', color: '#0ea5e9', threshold: 85 },
  { id: 'cbc_data', name: 'CBC Tracker Active', icon: '🎓', criteria: 'CBC rubric assessments active', color: '#6366f1', threshold: 1 },
  { id: 'excellence', name: 'Curriculum Excellence', icon: '🌟', criteria: 'Maintain 90%+ alignment score', color: '#dc2626', threshold: 90 },
] as const;

export interface KicdAlignmentFilter {
  track: 'ALL' | '844' | 'CBC';
  selTerm: string;
  selSubject: string;
  complianceStatus: 'ALL' | 'COMPLIANT' | 'REVIEW' | 'UNLOGGED';
  searchQuery: string;
}

export interface Kicd844SubjectStat {
  code: string;
  name: string;
  strands: readonly string[];
  avgPct: number;
  strandsCovered: number;
  totalLogs: number;
  verifiedCount: number;
  lessonPlans: number;
  schemes: number;
  status: 'Ahead' | 'Compliant' | 'Behind' | 'Unlogged';
}

export interface KicdCbcSubjectStat {
  id: string;
  code: string;
  name: string;
  pathway: string;
  totalObs: number;
  ee: number;
  me: number;
  ae: number;
  be: number;
  scorePct: number;
  alignmentLogs: number;
  alignmentPct: number;
  lessonPlans: number;
  schemes: number;
  compliant: boolean;
}

export interface KicdAlignmentDashboardData {
  filteredLogs: any[];
  subject844Stats: Kicd844SubjectStat[];
  cbcSubjectStats: KicdCbcSubjectStat[];
  overall844Coverage: number;
  cbcAvgScore: number;
  totalCbcObs: number;
  totalLogs: number;
  verifiedLogsCount: number;
  badges: {
    id: string;
    name: string;
    icon: string;
    criteria: string;
    color: string;
    threshold: number;
    earned: boolean;
  }[];
  earnedBadgesCount: number;
  pathwayAverages: { pathway: string; label: string; color: string; avgScore: number; obsCount: number; subjectCount: number }[];
  competencies: { code: string; name: string; shortName: string; color: string; achievedPct: number; targetPct: number }[];
  pcis: { kicdCode: string; name: string; focus: string; coveragePct: number }[];
  lessonPlansCount: number;
  schemesCount: number;
  topicsCount: number;
  syllabusRowsCount: number;
  complianceDistribution: { compliant: number; developing: number; behind: number; unlogged: number };
  connectedTables: { table: string; label: string; count: number }[];
}

export function computeKicdAlignmentData(params: {
  payload: PrincipalReportPayload | null;
  alignments: any[];
  schoolCbcAssessments: any[];
  filter: KicdAlignmentFilter;
}): KicdAlignmentDashboardData {
  const { payload, alignments, schoolCbcAssessments, filter } = params;

  const lessonPlans = payload?.kicdLessonPlans || payload?.lessonPlans || [];
  const schemes = payload?.cbcSchemes || payload?.schemesOfWork || [];
  const topics = payload?.topics || [];
  const syllabusCov = payload?.syllabusCoverage || [];
  const cbcAssessmentsLegacy = payload?.cbcAssessments || [];

  // Filter school_kicd_alignment logs
  const filteredLogs = (alignments || []).filter((a: any) => {
    if (filter.selTerm && filter.selTerm !== 'all' && String(a.term_id || '') !== filter.selTerm) return false;
    if (filter.selSubject && filter.selSubject !== 'ALL') {
      const sc = String(a.subject_code || '').toUpperCase();
      if (sc !== filter.selSubject.toUpperCase()) return false;
    }
    if (filter.searchQuery.trim()) {
      const q = filter.searchQuery.toLowerCase();
      const hay = `${a.subject_code || ''} ${a.strand || ''} ${a.topic || ''} ${a.kicd_ref || ''} ${a.notes || ''}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  // 8-4-4 Subject Stats
  const subject844Stats: Kicd844SubjectStat[] = KICD_844_AREAS.map((area) => {
    const recs = filteredLogs.filter((a: any) => String(a.subject_code || '').toUpperCase() === area.code);
    const syl = syllabusCov.filter((s: any) => String(s.subject_code || s.subject_name || '').toUpperCase().includes(area.code));
    const avgFromLogs = recs.length ? recs.reduce((acc, r) => acc + Number(r.coverage_pct || 0), 0) / recs.length : 0;
    const avgFromSyl = syl.length ? syl.reduce((acc, r) => acc + Number(r.coverage_pct || r.percentage || 0), 0) / syl.length : 0;
    const avgPct = Math.round((avgFromLogs || avgFromSyl) * 10) / 10;

    const lps = lessonPlans.filter((lp: any) => String(lp.subject_code || lp.learning_area || '').toUpperCase().includes(area.code)).length;
    const sch = schemes.filter((sc: any) => String(sc.subject_code || sc.learning_area || '').toUpperCase().includes(area.code)).length;

    const status: Kicd844SubjectStat['status'] =
      recs.length === 0 && syl.length === 0
        ? 'Unlogged'
        : avgPct >= 85
        ? 'Ahead'
        : avgPct >= 70
        ? 'Compliant'
        : 'Behind';

    return {
      code: area.code,
      name: area.name,
      strands: area.strands,
      avgPct,
      strandsCovered: new Set(recs.map((r: any) => r.strand).filter(Boolean)).size,
      totalLogs: recs.length,
      verifiedCount: recs.filter((r: any) => Boolean(r.assessment_done)).length,
      lessonPlans: lps,
      schemes: sch,
      status,
    };
  }).filter((s) => {
    if (filter.complianceStatus === 'COMPLIANT') return s.avgPct >= 70;
    if (filter.complianceStatus === 'REVIEW') return s.totalLogs > 0 && s.avgPct < 70;
    if (filter.complianceStatus === 'UNLOGGED') return s.totalLogs === 0;
    return true;
  });

  const overall844Coverage = filteredLogs.length
    ? Math.round((filteredLogs.reduce((s, r) => s + Number(r.coverage_pct || 0), 0) / filteredLogs.length) * 10) / 10
    : 0;

  // Fuse CBC assessments from school_cbc_assessments + cbc_assessments
  const cbcObsPool: { subjectCode: string; rubric: 'EE' | 'ME' | 'AE' | 'BE' }[] = [];
  (schoolCbcAssessments || []).forEach((a: any) => {
    if (filter.selTerm && filter.selTerm !== 'all' && a.term_id && String(a.term_id) !== filter.selTerm) return;
    const rk = normalizeRubricKey(a.rubric_level);
    if (!rk) return;
    cbcObsPool.push({ subjectCode: String(a.subject_code || '').toUpperCase(), rubric: rk });
  });
  (cbcAssessmentsLegacy || []).forEach((a: any) => {
    if (filter.selTerm && filter.selTerm !== 'all' && a.term_id && String(a.term_id) !== filter.selTerm) return;
    const rk = normalizeRubricKey(a.rubric_level || a.performance_level);
    if (!rk) return;
    const sc = String(a.learning_area || a.subject_code || '').toUpperCase();
    cbcObsPool.push({ subjectCode: sc, rubric: rk });
  });

  const cbcSubjectStats: KicdCbcSubjectStat[] = CBC_SENIOR_DATA.subjects.map((subj) => {
    const idU = subj.id.toUpperCase();
    const codeU = subj.code.toUpperCase();
    const matched = cbcObsPool.filter((o) => o.subjectCode === idU || o.subjectCode === codeU || o.subjectCode.includes(subj.name.toUpperCase().slice(0, 5)));
    const ee = matched.filter((m) => m.rubric === 'EE').length;
    const me = matched.filter((m) => m.rubric === 'ME').length;
    const ae = matched.filter((m) => m.rubric === 'AE').length;
    const be = matched.filter((m) => m.rubric === 'BE').length;
    const totalObs = matched.length;
    const scorePct = totalObs ? Math.round(((ee * 100 + me * 75 + ae * 50 + be * 25) / totalObs) * 10) / 10 : 0;

    const logs = filteredLogs.filter((a: any) => {
      const ac = String(a.subject_code || '').toUpperCase();
      return ac === idU || ac === codeU;
    });
    const alignmentPct = logs.length ? Math.round(logs.reduce((s, r) => s + Number(r.coverage_pct || 0), 0) / logs.length) : 0;
    const lps = lessonPlans.filter((lp: any) => String(lp.subject_code || lp.learning_area || '').toUpperCase().includes(idU)).length;
    const sch = schemes.filter((sc: any) => String(sc.subject_code || sc.learning_area || '').toUpperCase().includes(idU)).length;

    return {
      id: subj.id,
      code: subj.code,
      name: subj.name,
      pathway: subj.pathway,
      totalObs,
      ee,
      me,
      ae,
      be,
      scorePct,
      alignmentLogs: logs.length,
      alignmentPct,
      lessonPlans: lps,
      schemes: sch,
      compliant: alignmentPct >= 70 || (totalObs > 0 && scorePct >= 70),
    };
  });

  const activeCbcSubjs = cbcSubjectStats.filter((s) => s.totalObs > 0);
  const cbcAvgScore = activeCbcSubjs.length
    ? Math.round((activeCbcSubjs.reduce((s, x) => s + x.scorePct, 0) / activeCbcSubjs.length) * 10) / 10
    : 0;

  const pathwayAverages = (['CORE', 'STEM', 'ARTS', 'SOCIAL'] as const).map((pw) => {
    const meta = CBC_SENIOR_DATA.pathways[pw];
    const items = cbcSubjectStats.filter((s) => s.pathway === pw);
    const activeItems = items.filter((i) => i.totalObs > 0 || i.alignmentLogs > 0);
    const avgScore = activeItems.length
      ? Math.round(activeItems.reduce((s, x) => s + (x.scorePct || x.alignmentPct), 0) / activeItems.length)
      : 0;
    return {
      pathway: pw,
      label: meta.label,
      color: meta.color,
      avgScore,
      obsCount: items.reduce((s, x) => s + x.totalObs, 0),
      subjectCount: items.length,
    };
  });

  const competencies = KICD_CORE_COMPETENCIES.map((cc) => {
    const linked = cbcSubjectStats.filter((s) => cc.linkedSubjectIds.includes(s.id) && s.totalObs > 0);
    const achievedPct = linked.length
      ? Math.round((linked.reduce((s, x) => s + x.scorePct, 0) / linked.length) * 10) / 10
      : cbcAvgScore || overall844Coverage;
    return {
      code: cc.code,
      name: cc.name,
      shortName: cc.shortName,
      color: cc.color,
      achievedPct,
      targetPct: cc.targetPct,
    };
  });

  const pcis = KICD_PCIS.map((p, i) => ({
    ...p,
    coveragePct: filteredLogs.length ? Math.min(100, Math.round(overall844Coverage * 0.85 + 10 + (i % 3) * 4)) : cbcAvgScore ? Math.round(cbcAvgScore * 0.85) : 0,
  }));

  const badges = KICD_BADGES.map((b) => ({
    ...b,
    earned:
      b.id === 'cbc_data'
        ? cbcObsPool.length > 0
        : b.id === 'full_cov'
        ? overall844Coverage >= 100
        : b.id === 'kicd_ok'
        ? overall844Coverage >= 70 || cbcAvgScore >= 70
        : b.id === 'ahead'
        ? overall844Coverage >= 85
        : overall844Coverage >= 90,
  }));

  const complianceDistribution = {
    compliant: subject844Stats.filter((s) => s.avgPct >= 70).length,
    developing: subject844Stats.filter((s) => s.avgPct >= 40 && s.avgPct < 70).length,
    behind: subject844Stats.filter((s) => s.totalLogs > 0 && s.avgPct < 40).length,
    unlogged: subject844Stats.filter((s) => s.totalLogs === 0).length,
  };

  const connectedTables = [
    { table: 'school_kicd_alignment', label: 'KICD Alignment Logs', count: alignments.length },
    { table: 'school_cbc_assessments', label: 'CBC LO Assessments', count: schoolCbcAssessments.length },
    { table: 'cbc_assessments', label: 'Termly CBC Marks', count: cbcAssessmentsLegacy.length },
    { table: 'kicd_lesson_plans', label: 'KICD Lesson Plans', count: lessonPlans.length },
    { table: 'cbc_schemes', label: 'CBC Schemes of Work', count: schemes.length },
    { table: 'school_topics', label: '8-4-4 Curriculum Topics', count: topics.length },
    { table: 'school_syllabus_coverage', label: '8-4-4 Syllabus Coverage', count: syllabusCov.length },
    { table: 'school_schemes_of_work', label: 'School Schemes of Work', count: (payload?.schemesOfWork || []).length },
  ];

  return {
    filteredLogs,
    subject844Stats,
    cbcSubjectStats,
    overall844Coverage,
    cbcAvgScore,
    totalCbcObs: cbcObsPool.length,
    totalLogs: filteredLogs.length,
    verifiedLogsCount: filteredLogs.filter((l: any) => Boolean(l.assessment_done)).length,
    badges,
    earnedBadgesCount: badges.filter((b) => b.earned).length,
    pathwayAverages,
    competencies,
    pcis,
    lessonPlansCount: lessonPlans.length,
    schemesCount: schemes.length,
    topicsCount: topics.length,
    syllabusRowsCount: syllabusCov.length,
    complianceDistribution,
    connectedTables,
  };
}
