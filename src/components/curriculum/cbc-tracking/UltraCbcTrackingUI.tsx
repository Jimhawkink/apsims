'use client';

import React, { useMemo, useState } from 'react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  RadialLinearScale,
  BarElement,
  LineElement,
  PointElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
  Filler,
} from 'chart.js';
import { Bar, Doughnut, Radar } from 'react-chartjs-2';
import {
  FiActivity,
  FiAlertTriangle,
  FiAward,
  FiBarChart2,
  FiBookOpen,
  FiCheckCircle,
  FiChevronDown,
  FiChevronRight,
  FiClipboard,
  FiCompass,
  FiDatabase,
  FiEye,
  FiFlag,
  FiGrid,
  FiHeart,
  FiLayers,
  FiList,
  FiPlus,
  FiPrinter,
  FiSearch,
  FiShield,
  FiTarget,
  FiTrendingUp,
  FiUsers,
  FiX,
} from 'react-icons/fi';
import { UltraCompactCard, UltraCompactCardSpec } from '@/components/exams/shared/UltraCompactCard';
import type { PrincipalReportPayload } from '@/components/exams/principal-report/types';
import {
  AssessType,
  CBC_GRADE_TIERS,
  CBC_SENIOR_DATA,
  KICD_CORE_COMPETENCIES,
  KICD_NATIONAL_VALUES,
  RUBRIC,
  RUBRIC_KEYS,
  RubricKey,
  ViewMode,
  computeProgress,
  getPathway,
} from './KicdCurriculumCatalog';
import type { CbcTrackingAnalytics, LearnerCbcProfile } from './CbcTrackingEngine';

ChartJS.register(
  CategoryScale,
  LinearScale,
  RadialLinearScale,
  BarElement,
  LineElement,
  PointElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
  Filler
);

export type UltraCbcTab =
  | 'entry'
  | 'overview'
  | 'kicd'
  | 'moh'
  | 'portfolio'
  | 'interventions'
  | 'reports';

/* ═════════════════════════════════════════════════════════════════════════════
 * 1. 10-CARD ULTRA-COMPACT KICD + MoH + CBC KPI DECK
 * ═════════════════════════════════════════════════════════════════════════════ */
export function UltraCbcKpiDeck({ analytics }: { analytics: CbcTrackingAnalytics }) {
  const compliantCount = analytics.kicdSubjectCoverages.filter((s) => s.kicdCompliant).length;
  const totalPortfolioItems = analytics.sbaScoresCount + analytics.jssMarksCount + analytics.kpseaCount;

  const cards: UltraCompactCardSpec[] = [
    {
      id: 'cbc-roll',
      label: 'ACTIVE CBC ROLL',
      value: analytics.totalStudents,
      sub: `Pri ${analytics.tierCounts.PRIMARY} • JSS ${analytics.tierCounts.JSS} • Snr ${analytics.tierCounts.SENIOR}`,
      accentHex: '#2563eb',
      gradientCss: 'linear-gradient(90deg, #2563eb, #38bdf8)',
      icon: <FiUsers size={14} />,
      trendText: 'Live Roll',
      trendUp: true,
      sparkData: [
        Math.max(5, analytics.tierCounts.PRIMARY || 12),
        Math.max(8, analytics.tierCounts.JSS || 24),
        Math.max(12, analytics.tierCounts.SENIOR || analytics.totalStudents || 30),
        Math.max(15, analytics.totalStudents),
      ],
    },
    {
      id: 'cbc-mastery',
      label: 'EE + ME MASTERY',
      value: `${analytics.masteryPct}%`,
      sub: `KNEC Index ${analytics.rubricIndexScore} / 4.00`,
      accentHex: '#059669',
      gradientCss: 'linear-gradient(90deg, #059669, #10b981)',
      icon: <FiAward size={14} />,
      trendText: analytics.masteryPct >= 70 ? 'MoE Target Met' : 'Developing',
      trendUp: analytics.masteryPct >= 70,
      progress: analytics.masteryPct,
    },
    {
      id: 'cbc-rubrics',
      label: 'RUBRIC OBSERVATIONS',
      value: analytics.totalAssessments,
      sub: `EE ${analytics.eeCount} • ME ${analytics.meCount} • AE ${analytics.aeCount} • BE ${analytics.beCount}`,
      accentHex: '#7c3aed',
      gradientCss: 'linear-gradient(90deg, #7c3aed, #a855f7)',
      icon: <FiTarget size={14} />,
      trendText: `${analytics.eeCount} EE`,
      trendUp: analytics.eeCount >= analytics.beCount,
      sparkData: [analytics.beCount || 2, analytics.aeCount || 6, analytics.meCount || 12, analytics.eeCount || 10],
    },
    {
      id: 'kicd-cc',
      label: 'KICD 7 COMPETENCIES',
      value: `${analytics.avgCompetencyPct}%`,
      sub: `${analytics.competencies.filter((c) => c.achievedPct >= 80).length}/7 >= 80% BECF target`,
      accentHex: '#0891b2',
      gradientCss: 'linear-gradient(90deg, #0891b2, #06b6d4)',
      icon: <FiCompass size={14} />,
      trendText: '80% Target',
      trendUp: analytics.avgCompetencyPct >= 80,
      progress: analytics.avgCompetencyPct,
    },
    {
      id: 'kicd-align',
      label: 'KICD ALIGNMENT & PLANS',
      value: `${analytics.avgKicdCoveragePct}%`,
      sub: `${analytics.totalLessonPlans} plans • ${analytics.totalSchemes} schemes`,
      accentHex: '#4f46e5',
      gradientCss: 'linear-gradient(90deg, #4f46e5, #6366f1)',
      icon: <FiBookOpen size={14} />,
      trendText: `${compliantCount}/21 Compliant`,
      trendUp: analytics.avgKicdCoveragePct >= 70,
      progress: analytics.avgKicdCoveragePct,
    },
    {
      id: 'moh-watch',
      label: 'MoH HEALTH & WELLNESS',
      value: analytics.mohFlaggedLearnersCount,
      sub: `${analytics.mohAllergyCount} allergies • ${analytics.mohClinicVisitsCount} clinic visits`,
      accentHex: '#e11d48',
      gradientCss: 'linear-gradient(90deg, #e11d48, #fb7185)',
      icon: <FiHeart size={14} />,
      trendText: analytics.mohSevereAllergyCount > 0 ? `${analytics.mohSevereAllergyCount} Severe` : 'MoH Active',
      trendUp: analytics.mohSevereAllergyCount === 0,
      sparkData: [
        analytics.mohTotalEhrRecords || 4,
        analytics.mohAllergyCount || 2,
        analytics.mohClinicVisitsCount || 3,
        analytics.mohGuidanceReferralsCount || 1,
      ],
    },
    {
      id: 'sba-portfolio',
      label: 'JSS / KPSEA / SBA',
      value: totalPortfolioItems,
      sub: `${analytics.sbaTasksCount} tasks • ${analytics.sbaEvidenceCount} portfolio files`,
      accentHex: '#0d9488',
      gradientCss: 'linear-gradient(90deg, #0d9488, #14b8a6)',
      icon: <FiLayers size={14} />,
      trendText: `${analytics.kpseaCount} KPSEA`,
      trendUp: totalPortfolioItems > 0,
      sparkData: [analytics.kpseaCount || 1, analytics.jssMarksCount || 2, analytics.sbaScoresCount || 3, analytics.sbaEvidenceCount || 2],
    },
    {
      id: 'senior-pathways',
      label: 'SENIOR PATHWAYS',
      value: `${analytics.pathwayStats[1]?.studentCount || 0} / ${analytics.pathwayStats[2]?.studentCount || 0} / ${analytics.pathwayStats[3]?.studentCount || 0}`,
      sub: 'STEM • Arts & Sports • Social Sci',
      accentHex: '#0284c7',
      gradientCss: 'linear-gradient(90deg, #0284c7, #38bdf8)',
      icon: <FiTrendingUp size={14} />,
      trendText: 'MoE 3 Tracks',
      trendUp: true,
      progress: 100,
    },
    {
      id: 'be-remedial',
      label: 'BE REMEDIAL & FLAGS',
      value: analytics.beCount,
      sub: `${analytics.openFlagsCount} open flags • ${analytics.teacherNotes.length} teacher notes`,
      accentHex: '#d97706',
      gradientCss: 'linear-gradient(90deg, #d97706, #f59e0b)',
      icon: <FiAlertTriangle size={14} />,
      trendText: analytics.beCount > 0 ? 'Intervention' : 'Clear',
      trendUp: analytics.beCount === 0,
      sparkData: [analytics.beCount + 3, Math.max(1, analytics.beCount + 1), analytics.beCount, analytics.openFlagsCount],
    },
    {
      id: 'knec-readiness',
      label: 'KICD COMPLIANCE',
      value: `${compliantCount}/21`,
      sub: `${analytics.populatedModuleCount} live APSIMS DB tables`,
      accentHex: '#16a34a',
      gradientCss: 'linear-gradient(90deg, #16a34a, #22c55e)',
      icon: <FiShield size={14} />,
      trendText: `${Math.round((compliantCount / 21) * 100)}% Index`,
      trendUp: compliantCount >= 7,
      progress: Math.round((compliantCount / 21) * 100),
    },
  ];

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5 sm:gap-3">
      {cards.map((spec) => (
        <UltraCompactCard key={spec.id} spec={spec} />
      ))}
    </div>
  );
}

/* ═════════════════════════════════════════════════════════════════════════════
 * 2. TAB 1 — LO ENTRY MATRIX & STICKY SUBJECT BROWSER (PRESERVED & UPGRADED)
 * ═════════════════════════════════════════════════════════════════════════════ */
interface LoMatrixTabProps {
  analytics: CbcTrackingAnalytics;
  selGradeNum: number;
  selPathway: string;
  selSubjectId: string;
  setSelSubjectId: (id: string) => void;
  filteredSubjects: typeof CBC_SENIOR_DATA.subjects;
  viewMode: ViewMode;
  setViewMode: (v: ViewMode) => void;
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  expandedStrands: Set<string>;
  toggleStrand: (id: string) => void;
  expandAll: () => void;
  collapseAll: () => void;
  ratings: Record<string, string>;
  setRating: (key: string, level: RubricKey | '') => void;
  onBatchFillOutcome: (strandId: string, ssId: string, oIdx: number, level: RubricKey) => void;
  onOpenStudent: (student: any) => void;
}

export function UltraLoEntryMatrixTab(props: LoMatrixTabProps) {
  const {
    analytics,
    selGradeNum,
    selSubjectId,
    setSelSubjectId,
    filteredSubjects,
    viewMode,
    setViewMode,
    searchQuery,
    setSearchQuery,
    expandedStrands,
    toggleStrand,
    expandAll,
    collapseAll,
    ratings,
    setRating,
    onBatchFillOutcome,
    onOpenStudent,
  } = props;

  const [subjectSearch, setSubjectSearch] = useState('');
  const visibleSubjects = useMemo(() => {
    const q = subjectSearch.trim().toLowerCase();
    if (!q) return filteredSubjects;
    return filteredSubjects.filter(
      (s) => s.name.toLowerCase().includes(q) || s.code.toLowerCase().includes(q)
    );
  }, [filteredSubjects, subjectSearch]);

  const selectedSubject = useMemo(
    () => CBC_SENIOR_DATA.subjects.find((s) => s.id === selSubjectId) || visibleSubjects[0] || CBC_SENIOR_DATA.subjects[0],
    [selSubjectId, visibleSubjects]
  );

  const filteredStudents = analytics.filteredStudents;
  const profileByStudentId = useMemo(() => {
    const m = new Map<number, LearnerCbcProfile>();
    analytics.learnerProfiles.forEach((lp) => m.set(lp.studentId, lp));
    return m;
  }, [analytics.learnerProfiles]);

  const progress = useMemo(() => {
    if (!selectedSubject) return null;
    return computeProgress(ratings, filteredStudents, selectedSubject);
  }, [ratings, filteredStudents, selectedSubject]);

  return (
    <div className="grid grid-cols-12 gap-4 sm:gap-5 items-start">
      {/* ── LEFT SUBJECT PANEL ─────────────────────────────────────────── */}
      <div className="col-span-12 lg:col-span-3 space-y-3">
        <div className="bg-white/95 rounded-[20px] border border-slate-200/80 shadow-[0_8px_24px_-8px_rgba(30,58,138,0.1)] overflow-hidden sticky top-24">
          <div className="px-4 py-3 border-b border-slate-100 bg-gradient-to-r from-slate-50 to-blue-50/40 space-y-2">
            <div className="flex items-center justify-between">
              <p className="text-[11px] font-black uppercase tracking-wider text-slate-600">KICD Learning Areas</p>
              <span className="text-[10px] font-extrabold text-blue-700 bg-blue-100/80 px-2 py-0.5 rounded-full">
                {visibleSubjects.length} subjects
              </span>
            </div>
            <div className="relative">
              <FiSearch size={12} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                value={subjectSearch}
                onChange={(e) => setSubjectSearch(e.target.value)}
                placeholder="Filter subject..."
                className="w-full pl-7 pr-2.5 py-1.5 text-[11px] font-semibold bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-blue-400"
              />
            </div>
          </div>

          <div className="max-h-[600px] overflow-y-auto divide-y divide-slate-50">
            {(['CORE', 'STEM', 'ARTS', 'SOCIAL'] as const).map((pwKey) => {
              const subjects = visibleSubjects.filter((s) => s.pathway === pwKey);
              if (!subjects.length) return null;
              const pw = getPathway(pwKey);
              return (
                <div key={pwKey}>
                  <div
                    className="px-3.5 py-1.5 text-[9.5px] font-black uppercase tracking-wider flex items-center gap-1.5 sticky top-0 z-10 backdrop-blur-sm"
                    style={{ background: pw.bg, color: pw.color }}
                  >
                    <span>{pw.icon}</span>
                    <span>{pwKey}</span>
                    <span className="ml-auto opacity-75">({subjects.length})</span>
                  </div>
                  {subjects.map((subject) => {
                    const isSelected = selectedSubject?.id === subject.id;
                    return (
                      <button
                        type="button"
                        key={subject.id}
                        onClick={() => setSelSubjectId(subject.id)}
                        className={`w-full text-left px-3 py-2.5 border-b border-slate-50 transition-all hover:bg-blue-50/40 ${
                          isSelected ? 'bg-gradient-to-r from-indigo-50/90 to-blue-50/70' : 'bg-white'
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <div
                            className="w-7 h-7 rounded-lg flex items-center justify-center text-[10px] font-black text-white shrink-0 shadow-xs"
                            style={{
                              background: isSelected
                                ? 'linear-gradient(135deg,#2563eb,#4f46e5)'
                                : pw.color,
                            }}
                          >
                            {subject.code.slice(0, 3)}
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className={`text-xs font-bold truncate ${isSelected ? 'text-blue-800' : 'text-slate-800'}`}>
                              {subject.name}
                            </p>
                            <p className="text-[9.5px] text-slate-400 font-semibold">
                              {subject.lessons_per_week} lessons/wk • {subject.strands.length} strands
                            </p>
                          </div>
                          {subject.compulsory && (
                            <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" title="Compulsory KICD Subject" />
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* ── RIGHT MATRIX / CARDS / STRAND ANALYTICS ─────────────────────── */}
      <div className="col-span-12 lg:col-span-9 space-y-4">
        {selectedSubject && (
          <div className="rounded-[20px] p-4 border bg-white/95 shadow-[0_8px_24px_-8px_rgba(30,58,138,0.08)] flex items-center gap-4 flex-wrap">
            {(() => {
              const pw = getPathway(selectedSubject.pathway);
              const totalOutcomes = selectedSubject.strands.reduce(
                (a, s) => a + s.sub_strands.reduce((b, ss) => b + ss.outcomes.length, 0),
                0
              );
              return (
                <>
                  <div
                    className="w-12 h-12 rounded-2xl flex items-center justify-center text-2xl shrink-0"
                    style={{ background: `linear-gradient(135deg,${pw.color}22,${pw.color}40)` }}
                  >
                    {pw.icon}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h2 className="text-lg font-black text-slate-900 tracking-tight">{selectedSubject.name}</h2>
                      <span className="text-[10px] font-black px-2.5 py-0.5 rounded-full text-white" style={{ background: pw.color }}>
                        {selectedSubject.pathway}
                      </span>
                      {selectedSubject.compulsory && (
                        <span className="text-[10px] font-black px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-700">
                          COMPULSORY CORE
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500 font-medium mt-0.5">
                      {selectedSubject.strands.length} KICD strands • {totalOutcomes} Learning Outcomes • {selectedSubject.lessons_per_week} lessons/week • Grade {selGradeNum}
                    </p>
                  </div>
                  {progress && (
                    <div className="flex items-center gap-4 shrink-0">
                      <div className="text-right">
                        <p className="text-2xl font-black text-slate-900 tabular-nums">{progress.pct}%</p>
                        <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">LO Coverage</p>
                      </div>
                      <div className="w-32">
                        <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all duration-500"
                            style={{ width: `${progress.pct}%`, background: `linear-gradient(90deg,${pw.color},${pw.color}aa)` }}
                          />
                        </div>
                        <div className="flex gap-1 mt-2">
                          {RUBRIC_KEYS.map((k) => {
                            const cnt =
                              k === 'EE' ? progress.eeCount : k === 'ME' ? progress.meCount : k === 'AE' ? progress.aeCount : progress.beCount;
                            return (
                              <div
                                key={k}
                                className="flex-1 h-1.5 rounded-full"
                                style={{ background: RUBRIC[k].color, opacity: cnt > 0 ? 0.88 : 0.16 }}
                                title={`${k}: ${cnt}`}
                              />
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  )}
                </>
              );
            })()}
          </div>
        )}

        {/* Controls Bar */}
        <div className="flex items-center gap-2.5 flex-wrap">
          <div className="relative flex-1 min-w-[200px]">
            <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={13} />
            <input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search learner name or admission number..."
              className="w-full pl-8 pr-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 placeholder-slate-400 focus:outline-none focus:border-blue-500 shadow-xs"
            />
          </div>
          <div className="flex gap-1 p-1 bg-white border border-slate-200 rounded-xl shadow-xs">
            {([
              ['matrix', <FiGrid key="m" size={13} />, 'Matrix'],
              ['cards', <FiList key="c" size={13} />, 'Cards'],
              ['analytics', <FiBarChart2 key="a" size={13} />, 'Strands'],
            ] as const).map(([mode, icon, title]) => (
              <button
                type="button"
                key={mode}
                onClick={() => setViewMode(mode)}
                className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 transition-all ${
                  viewMode === mode ? 'bg-blue-600 text-white shadow-xs' : 'text-slate-500 hover:bg-slate-50'
                }`}
              >
                {icon}
                <span className="hidden sm:inline">{title}</span>
              </button>
            ))}
          </div>
          <button type="button" onClick={expandAll} className="px-3 py-2 text-[11px] font-bold text-blue-700 bg-blue-50 border border-blue-200/80 rounded-xl hover:bg-blue-100 transition">
            Expand All
          </button>
          <button type="button" onClick={collapseAll} className="px-3 py-2 text-[11px] font-bold text-slate-600 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 transition">
            Collapse All
          </button>
          <span className="text-xs font-extrabold text-slate-500 px-2">{filteredStudents.length} learners</span>
        </div>

        {filteredStudents.length === 0 && (
          <div className="bg-white rounded-[20px] border border-slate-200 p-8 text-center">
            <p className="text-sm font-black text-slate-700">No active learners match the selected filter scope.</p>
            <p className="text-xs text-slate-500 mt-1">Adjust Grade Level, Stream, or Pathway filters above to display learners.</p>
          </div>
        )}

        {/* VIEW MODE: MATRIX */}
        {selectedSubject && viewMode === 'matrix' && filteredStudents.length > 0 && (
          <div className="space-y-4">
            {selectedSubject.strands.map((strand, sIdx) => (
              <div key={strand.id} className="bg-white rounded-[20px] border border-slate-200/80 shadow-xs overflow-hidden">
                <button
                  type="button"
                  onClick={() => toggleStrand(strand.id)}
                  className="w-full flex items-center gap-3 px-4 py-3 text-left border-b border-slate-100 bg-gradient-to-r from-slate-50 to-indigo-50/30 hover:from-slate-100/70 transition"
                >
                  <div className="w-7 h-7 rounded-lg flex items-center justify-center text-xs font-black text-white bg-gradient-to-br from-blue-600 to-indigo-600">
                    {sIdx + 1}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-black text-slate-800">{strand.name}</p>
                    <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">
                      {strand.code} • {strand.sub_strands.length} sub-strands
                    </p>
                  </div>
                  {expandedStrands.has(strand.id) ? <FiChevronDown size={16} className="text-slate-400" /> : <FiChevronRight size={16} className="text-slate-400" />}
                </button>

                {expandedStrands.has(strand.id) &&
                  strand.sub_strands.map((ss, ssIdx) => (
                    <div key={ss.id} className="border-b border-slate-100 last:border-b-0">
                      <button
                        type="button"
                        onClick={() => toggleStrand(ss.id)}
                        className="w-full flex items-center gap-2 px-4 py-2.5 text-left hover:bg-slate-50/80 transition"
                      >
                        <div className="w-5 h-5 rounded-md flex items-center justify-center text-[10px] font-black text-blue-700 bg-blue-50 shrink-0">
                          {ssIdx + 1}
                        </div>
                        <p className="text-xs font-bold text-slate-700 flex-1">{ss.name}</p>
                        <span className="text-[10px] font-bold text-slate-400">{ss.outcomes.length} outcomes</span>
                        {expandedStrands.has(ss.id) ? <FiChevronDown size={13} className="text-slate-400" /> : <FiChevronRight size={13} className="text-slate-400" />}
                      </button>

                      {expandedStrands.has(ss.id) && (
                        <div className="overflow-x-auto border-t border-slate-100">
                          <table className="w-full border-collapse text-[11px]">
                            <thead>
                              <tr className="bg-slate-50/80">
                                <th className="text-left px-3 py-2 text-[10px] font-black uppercase tracking-wider text-slate-500 sticky left-0 z-10 bg-slate-50 border-b border-slate-200 min-w-[210px]">
                                  Learner & Health Flag
                                </th>
                                {ss.outcomes.map((oc, oIdx) => (
                                  <th key={oIdx} className="text-center px-2 py-2 border-b border-slate-200 min-w-[145px] align-top">
                                    <span className="block text-[10px] font-black text-blue-700">LO{oIdx + 1}</span>
                                    <span className="block text-[9.5px] font-medium text-slate-500 leading-tight mt-0.5 line-clamp-2" title={oc}>
                                      {oc}
                                    </span>
                                    <div className="flex items-center justify-center gap-0.5 mt-1.5">
                                      {RUBRIC_KEYS.map((rk) => (
                                        <button
                                          type="button"
                                          key={rk}
                                          onClick={() => onBatchFillOutcome(strand.id, ss.id, oIdx, rk)}
                                          className="px-1.5 py-0.5 rounded text-[8.5px] font-black border border-slate-200 bg-white hover:bg-slate-100 text-slate-600"
                                          title={`Batch fill column LO${oIdx + 1} as ${rk}`}
                                        >
                                          {rk}
                                        </button>
                                      ))}
                                    </div>
                                  </th>
                                ))}
                              </tr>
                            </thead>
                            <tbody>
                              {filteredStudents.map((student, stIdx) => {
                                const prof = profileByStudentId.get(Number(student.id));
                                return (
                                  <tr
                                    key={student.id}
                                    className={`hover:bg-blue-50/30 transition-colors border-b border-slate-100 ${stIdx % 2 === 0 ? 'bg-white' : 'bg-slate-50/35'}`}
                                  >
                                    <td className="px-3 py-2 sticky left-0 z-10 bg-inherit">
                                      <button
                                        type="button"
                                        onClick={() => onOpenStudent(student)}
                                        className="flex items-center gap-2 text-left group w-full"
                                      >
                                        <div
                                          className="w-7 h-7 rounded-full flex items-center justify-center text-[10px] font-black text-white shrink-0"
                                          style={{ background: `linear-gradient(135deg,hsl(${(stIdx * 47) % 360},70%,50%),hsl(${(stIdx * 47 + 30) % 360},70%,42%))` }}
                                        >
                                          {(student.first_name?.[0] || '') + (student.last_name?.[0] || '')}
                                        </div>
                                        <div className="min-w-0">
                                          <p className="font-bold text-slate-800 group-hover:text-blue-700 truncate">
                                            {student.last_name}, {student.first_name}
                                          </p>
                                          <div className="flex items-center gap-1.5">
                                            <span className="text-[9.5px] text-slate-400">{student.admission_number}</span>
                                            {prof?.hasMedicalAlert && (
                                              <span className="text-[8.5px] font-black px-1.5 py-0 rounded bg-rose-100 text-rose-700" title={prof.allergySummary}>
                                                MoH Alert
                                              </span>
                                            )}
                                          </div>
                                        </div>
                                      </button>
                                    </td>
                                    {ss.outcomes.map((_, oIdx) => {
                                      const key = `${student.id}-${selectedSubject.id}-${strand.id}-${ss.id}-${oIdx}`;
                                      const current = (ratings[key] || '') as RubricKey | '';
                                      return (
                                        <td key={oIdx} className="px-1.5 py-2 text-center">
                                          <div className="flex justify-center gap-1">
                                            {RUBRIC_KEYS.map((level) => {
                                              const r = RUBRIC[level];
                                              const isActive = current === level;
                                              return (
                                                <button
                                                  type="button"
                                                  key={level}
                                                  onClick={() => setRating(key, isActive ? '' : level)}
                                                  className="w-7 h-7 rounded-lg text-[9.5px] font-black transition-all border"
                                                  style={{
                                                    background: isActive ? r.bg : '#ffffff',
                                                    color: isActive ? r.color : '#94a3b8',
                                                    borderColor: isActive ? r.border : '#e2e8f0',
                                                    transform: isActive ? 'scale(1.06)' : 'none',
                                                  }}
                                                  title={`${level} — ${r.label}`}
                                                >
                                                  {level}
                                                </button>
                                              );
                                            })}
                                          </div>
                                        </td>
                                      );
                                    })}
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  ))}
              </div>
            ))}
          </div>
        )}

        {/* VIEW MODE: CARDS */}
        {selectedSubject && viewMode === 'cards' && filteredStudents.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {filteredStudents.map((student, stIdx) => {
              const studentRatings = Object.entries(ratings).filter(([k]) => k.startsWith(`${student.id}-${selectedSubject.id}-`));
              const filled = studentRatings.filter(([, v]) => v).length;
              const total = selectedSubject.strands.reduce((a, s) => a + s.sub_strands.reduce((b, ss) => b + ss.outcomes.length, 0), 0);
              const pct = total ? Math.round((filled / total) * 100) : 0;
              const dominant = studentRatings.reduce((acc: Record<string, number>, [, v]) => {
                if (v) acc[v] = (acc[v] || 0) + 1;
                return acc;
              }, {});
              const topLevel = Object.entries(dominant).sort((a, b) => b[1] - a[1])[0]?.[0] as RubricKey | undefined;
              const prof = profileByStudentId.get(Number(student.id));

              return (
                <div key={student.id} className="bg-white rounded-[20px] border border-slate-200/80 shadow-xs p-4 space-y-3">
                  <div className="flex items-center gap-3">
                    <div
                      className="w-10 h-10 rounded-xl flex items-center justify-center text-sm font-black text-white shrink-0"
                      style={{ background: `linear-gradient(135deg,hsl(${(stIdx * 47) % 360},70%,50%),hsl(${(stIdx * 47 + 30) % 360},70%,42%))` }}
                    >
                      {(student.first_name?.[0] || '') + (student.last_name?.[0] || '')}
                    </div>
                    <div className="flex-1 min-w-0">
                      <button type="button" onClick={() => onOpenStudent(student)} className="font-black text-slate-900 hover:text-blue-700 text-sm truncate block">
                        {student.last_name}, {student.first_name}
                      </button>
                      <p className="text-[10.5px] text-slate-400 font-semibold">
                        {student.admission_number} • Grade {selGradeNum} {prof?.hasMedicalAlert ? `• ${prof.healthStatus}` : ''}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-lg font-black text-slate-900">{pct}%</p>
                      <p className="text-[10px] text-slate-400">{filled}/{total}</p>
                    </div>
                    {topLevel && (
                      <span
                        className="px-2.5 py-1 rounded-xl text-xs font-black border"
                        style={{ background: RUBRIC[topLevel].bg, color: RUBRIC[topLevel].color, borderColor: RUBRIC[topLevel].border }}
                      >
                        {topLevel}
                      </span>
                    )}
                  </div>
                  <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                    <div className="h-full rounded-full transition-all" style={{ width: `${pct}%`, background: topLevel ? RUBRIC[topLevel].color : '#2563eb' }} />
                  </div>
                  <div className="space-y-2">
                    {selectedSubject.strands.map((strand) => (
                      <div key={strand.id}>
                        <p className="text-[10px] font-black text-slate-500 uppercase tracking-wider mb-1">{strand.name}</p>
                        <div className="flex flex-wrap gap-1">
                          {strand.sub_strands.flatMap((ss) =>
                            ss.outcomes.map((_, oIdx) => {
                              const key = `${student.id}-${selectedSubject.id}-${strand.id}-${ss.id}-${oIdx}`;
                              const r = ratings[key] as RubricKey;
                              return (
                                <button
                                  type="button"
                                  key={key}
                                  onClick={() => {
                                    const levels = ['', ...RUBRIC_KEYS] as (RubricKey | '')[];
                                    const curr = levels.indexOf((ratings[key] || '') as any);
                                    setRating(key, levels[(curr + 1) % levels.length] || '');
                                  }}
                                  className="w-8 h-7 rounded-lg text-[9.5px] font-black border transition-transform hover:scale-105"
                                  style={{
                                    background: r ? RUBRIC[r].bg : '#f8fafc',
                                    color: r ? RUBRIC[r].color : '#94a3b8',
                                    borderColor: r ? RUBRIC[r].border : '#e2e8f0',
                                  }}
                                  title={`${ss.name} — LO${oIdx + 1} (click to cycle)`}
                                >
                                  {r || '–'}
                                </button>
                              );
                            })
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* VIEW MODE: STRAND ANALYTICS */}
        {selectedSubject && viewMode === 'analytics' && progress && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {RUBRIC_KEYS.map((k) => {
                const count = k === 'EE' ? progress.eeCount : k === 'ME' ? progress.meCount : k === 'AE' ? progress.aeCount : progress.beCount;
                const share = progress.filled ? Math.round((count / progress.filled) * 100) : 0;
                return (
                  <div key={k} className="bg-white rounded-[18px] p-4 border" style={{ borderColor: RUBRIC[k].border }}>
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-black" style={{ color: RUBRIC[k].color }}>{k} — {RUBRIC[k].short}</span>
                      <span className="text-xs font-black text-slate-400">{share}%</span>
                    </div>
                    <p className="text-2xl font-black text-slate-900 mt-1">{count}</p>
                    <p className="text-[10.5px] text-slate-500">{RUBRIC[k].label}</p>
                  </div>
                );
              })}
            </div>
            <div className="bg-white rounded-[20px] border border-slate-200/80 p-5 space-y-3">
              <h3 className="text-sm font-black text-slate-900">Strand Mastery Breakdown — {selectedSubject.name}</h3>
              {selectedSubject.strands.map((st) => {
                const keys: string[] = [];
                filteredStudents.forEach((s: any) =>
                  st.sub_strands.forEach((ss) => ss.outcomes.forEach((_, i) => keys.push(`${s.id}-${selectedSubject.id}-${st.id}-${ss.id}-${i}`)))
                );
                const filled = keys.filter((k) => ratings[k]);
                const eeMe = filled.filter((k) => ratings[k] === 'EE' || ratings[k] === 'ME').length;
                const pct = filled.length ? Math.round((eeMe / filled.length) * 100) : 0;
                return (
                  <div key={st.id} className="space-y-1">
                    <div className="flex justify-between text-xs font-bold">
                      <span className="text-slate-800">{st.name}</span>
                      <span className="text-blue-700">{pct}% EE+ME ({filled.length}/{keys.length} assessed)</span>
                    </div>
                    <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div className="h-full rounded-full bg-gradient-to-r from-blue-600 to-emerald-500" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

/* ═════════════════════════════════════════════════════════════════════════════
 * 3. TAB 2 — CLASS OVERVIEW & LEARNER 360° MATRIX
 * ═════════════════════════════════════════════════════════════════════════════ */
export function UltraClassOverviewTab({
  analytics,
  selSubjectId,
  ratings,
  onOpenStudent,
}: {
  analytics: CbcTrackingAnalytics;
  selSubjectId: string;
  ratings: Record<string, string>;
  onOpenStudent: (student: any) => void;
}) {
  const activeSubj = CBC_SENIOR_DATA.subjects.find((s) => s.id === selSubjectId) || CBC_SENIOR_DATA.subjects[0];

  return (
    <div className="space-y-4">
      <div className="bg-white/95 rounded-[22px] border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between flex-wrap gap-2">
          <div>
            <h3 className="text-sm font-black text-slate-900">
              Learner 360° Class Rubric Matrix & Health Fusion — {activeSubj.name}
            </h3>
            <p className="text-[11px] text-slate-500">Click any learner to inspect full Academic, Attendance, CBC & Clinical Dossier</p>
          </div>
          <span className="text-[11px] font-bold text-blue-700 bg-blue-50 px-3 py-1 rounded-full">
            {analytics.learnerProfiles.length} active learners
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50/90 text-[10px] font-black uppercase tracking-wider text-slate-500 border-b border-slate-200">
                <th className="text-left px-4 py-2.5 sticky left-0 bg-slate-50 z-10">Learner</th>
                <th className="text-left px-3 py-2.5">Grade / Stream</th>
                <th className="text-left px-3 py-2.5">Pathway</th>
                {activeSubj.strands.map((st) => (
                  <th key={st.id} className="text-center px-2.5 py-2.5 min-w-[95px]" title={st.name}>
                    {st.code}
                  </th>
                ))}
                <th className="text-center px-3 py-2.5">Dominant</th>
                <th className="text-center px-3 py-2.5">EE+ME %</th>
                <th className="text-left px-3 py-2.5">MoH Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {analytics.learnerProfiles.slice(0, 60).map((lp) => (
                <tr key={lp.studentId} className="hover:bg-blue-50/40 transition-colors">
                  <td className="px-4 py-2.5 sticky left-0 bg-white z-10">
                    <button type="button" onClick={() => onOpenStudent(lp.rawStudent)} className="text-left group">
                      <p className="font-bold text-slate-800 group-hover:text-blue-700">{lp.fullName}</p>
                      <p className="text-[10px] text-slate-400">{lp.admissionNumber}</p>
                    </button>
                  </td>
                  <td className="px-3 py-2.5 text-slate-600 font-semibold">{lp.formName} ({lp.streamName})</td>
                  <td className="px-3 py-2.5">
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-sky-50 text-sky-700 border border-sky-200">
                      {lp.pathway}
                    </span>
                  </td>
                  {activeSubj.strands.map((st) => {
                    const keys: string[] = [];
                    st.sub_strands.forEach((ss) =>
                      ss.outcomes.forEach((_, i) => keys.push(`${lp.studentId}-${activeSubj.id}-${st.id}-${ss.id}-${i}`))
                    );
                    const vals = keys.map((k) => ratings[k]).filter(Boolean);
                    const counts: Record<string, number> = {};
                    vals.forEach((v) => {
                      counts[v] = (counts[v] || 0) + 1;
                    });
                    const dom = Object.entries(counts).sort((a, b) => b[1] - a[1])[0]?.[0] as RubricKey | undefined;
                    return (
                      <td key={st.id} className="px-2.5 py-2.5 text-center">
                        {dom ? (
                          <span
                            className="inline-block px-2 py-0.5 rounded-md text-[10px] font-black border"
                            style={{ background: RUBRIC[dom].bg, color: RUBRIC[dom].color, borderColor: RUBRIC[dom].border }}
                          >
                            {dom}
                          </span>
                        ) : (
                          <span className="text-slate-300">—</span>
                        )}
                      </td>
                    );
                  })}
                  <td className="px-3 py-2.5 text-center font-black">
                    {lp.dominantRubric !== 'N/A' ? (
                      <span style={{ color: RUBRIC[lp.dominantRubric].color }}>{lp.dominantRubric}</span>
                    ) : (
                      <span className="text-slate-300">—</span>
                    )}
                  </td>
                  <td className="px-3 py-2.5 text-center font-black text-slate-800 tabular-nums">{lp.masteryPct}%</td>
                  <td className="px-3 py-2.5">
                    <span
                      className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        lp.healthStatus === 'Clear'
                          ? 'bg-emerald-50 text-emerald-700'
                          : lp.healthStatus === 'Allergy Alert'
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-rose-100 text-rose-700'
                      }`}
                    >
                      {lp.healthStatus}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

/* ═════════════════════════════════════════════════════════════════════════════
 * 4. TAB 3 — KICD 7 COMPETENCIES, 8 VALUES, PCIs & SYLLABUS ALIGNMENT
 * ═════════════════════════════════════════════════════════════════════════════ */
export function UltraKicdCompetenciesTab({
  analytics,
  onOpenLogAlignment,
  onInspectTable,
}: {
  analytics: CbcTrackingAnalytics;
  onOpenLogAlignment: () => void;
  onInspectTable: (table: string) => void;
}) {
  const radarData = useMemo(
    () => ({
      labels: analytics.competencies.map((c) => c.shortName),
      datasets: [
        {
          label: 'Achieved Mastery (%)',
          data: analytics.competencies.map((c) => c.achievedPct),
          backgroundColor: 'rgba(37, 99, 235, 0.18)',
          borderColor: '#2563eb',
          pointBackgroundColor: '#2563eb',
          borderWidth: 2,
        },
        {
          label: 'KICD BECF Benchmark (80%)',
          data: analytics.competencies.map((c) => c.targetPct),
          backgroundColor: 'rgba(16, 185, 129, 0.08)',
          borderColor: '#10b981',
          borderDash: [4, 4],
          pointRadius: 2,
          borderWidth: 1.5,
        },
      ],
    }),
    [analytics.competencies]
  );

  return (
    <div className="space-y-4">
      {/* Header action strip */}
      <div className="bg-white/95 rounded-[20px] border border-slate-200/80 p-4 flex items-center justify-between flex-wrap gap-3">
        <div>
          <h3 className="text-sm font-black text-slate-900">KICD Basic Education Curriculum Framework (BECF) Command Center</h3>
          <p className="text-[11px] text-slate-500">7 Core Competencies • 8 Constitutional Values • 6 PCIs • Live KICD Lesson Plans & Syllabus Alignment</p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => onInspectTable('school_kicd_alignment')}
            className="px-3 py-1.5 rounded-full bg-slate-50 border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-100 inline-flex items-center gap-1.5"
          >
            <FiDatabase size={12} /> Alignment Logs
          </button>
          <button
            type="button"
            onClick={() => onInspectTable('kicd_lesson_plans')}
            className="px-3 py-1.5 rounded-full bg-slate-50 border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-100 inline-flex items-center gap-1.5"
          >
            <FiBookOpen size={12} /> Lesson Plans ({analytics.totalLessonPlans})
          </button>
          <button
            type="button"
            onClick={onOpenLogAlignment}
            className="px-3.5 py-1.5 rounded-full bg-gradient-to-r from-emerald-500 to-teal-600 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-sm hover:opacity-95"
          >
            <FiPlus size={13} /> Log KICD Alignment
          </button>
        </div>
      </div>

      {/* Competencies Radar + Bars */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-5 bg-white/95 rounded-[20px] border border-slate-200/80 p-4">
          <h4 className="text-xs font-black uppercase tracking-wider text-slate-600 mb-3">KICD 7 Core Competencies vs 80% BECF Target</h4>
          <div className="h-[290px]">
            <Radar
              data={radarData}
              options={{
                maintainAspectRatio: false,
                scales: { r: { min: 0, max: 100, ticks: { stepSize: 20, font: { size: 9 } } } },
                plugins: { legend: { position: 'bottom', labels: { boxWidth: 10, font: { size: 10 } } } },
              }}
            />
          </div>
        </div>

        <div className="lg:col-span-7 bg-white/95 rounded-[20px] border border-slate-200/80 p-4 space-y-3">
          <h4 className="text-xs font-black uppercase tracking-wider text-slate-600">Competency Mastery Matrix</h4>
          {analytics.competencies.map((cc, idx) => {
            const def = KICD_CORE_COMPETENCIES[idx];
            return (
              <div key={cc.id} className="p-2.5 rounded-xl bg-slate-50/70 border border-slate-100 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="px-2 py-0.5 rounded-md text-[10px] font-black text-white" style={{ background: cc.color }}>
                      {cc.code}
                    </span>
                    <span className="text-xs font-black text-slate-800 truncate">{cc.name}</span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-[11px] font-black text-slate-900">{cc.achievedPct}%</span>
                    <span
                      className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                        cc.deltaToTarget >= 0 ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {cc.deltaToTarget >= 0 ? `+${cc.deltaToTarget}%` : `${cc.deltaToTarget}%`}
                    </span>
                  </div>
                </div>
                <div className="h-1.5 bg-slate-200/70 rounded-full overflow-hidden">
                  <div className="h-full rounded-full" style={{ width: `${cc.achievedPct}%`, background: cc.color }} />
                </div>
                <p className="text-[10px] text-slate-500">
                  {def?.kicdRef} • Indicators: {def?.indicators.join(' · ')}
                </p>
              </div>
            );
          })}
        </div>
      </div>

      {/* 8 National Values & 6 PCIs */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white/95 rounded-[20px] border border-slate-200/80 p-4 space-y-2.5">
          <h4 className="text-xs font-black uppercase tracking-wider text-slate-600">Kenya Constitution Art. 10 — 8 National Values</h4>
          <div className="grid grid-cols-2 gap-2">
            {analytics.nationalValuesStats.map((nv) => (
              <div key={nv.id} className="p-2.5 rounded-xl border border-slate-100 bg-slate-50/50">
                <div className="flex items-center justify-between text-[11px] font-bold">
                  <span className="text-slate-800 truncate">{nv.name}</span>
                  <span style={{ color: nv.color }}>{nv.scorePct}%</span>
                </div>
                <p className="text-[9.5px] text-slate-400 mt-0.5">{nv.domain}</p>
                <div className="h-1 bg-slate-200 rounded-full mt-1.5 overflow-hidden">
                  <div className="h-full rounded-full" style={{ width: `${nv.scorePct}%`, background: nv.color }} />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white/95 rounded-[20px] border border-slate-200/80 p-4 space-y-2.5">
          <h4 className="text-xs font-black uppercase tracking-wider text-slate-600">KICD Pertinent & Contemporary Issues (PCIs)</h4>
          <div className="space-y-2">
            {analytics.pciCoverageStats.map((pci) => (
              <div key={pci.id} className="p-2.5 rounded-xl border border-slate-100 bg-slate-50/50 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs font-bold text-slate-800 truncate">
                    <span className="text-blue-700 mr-1.5">{pci.kicdCode}</span>
                    {pci.name}
                  </p>
                  <p className="text-[10px] text-slate-500 truncate">{pci.focus}</p>
                </div>
                <span className="px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 text-xs font-black shrink-0">{pci.coveragePct}%</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 21-Subject KICD Compliance Table */}
      <div className="bg-white/95 rounded-[20px] border border-slate-200/80 overflow-hidden">
        <div className="px-5 py-3 border-b border-slate-100 flex items-center justify-between">
          <h4 className="text-xs font-black uppercase tracking-wider text-slate-700">21 Senior KICD Subjects — Syllabus Alignment & Mastery Audit</h4>
          <span className="text-[10.5px] font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full">MoE ≥ 70% Standard</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="bg-slate-50 text-[10px] font-black uppercase tracking-wider text-slate-500 border-b border-slate-200">
                <th className="text-left px-4 py-2.5">Code</th>
                <th className="text-left px-3 py-2.5">Subject Name</th>
                <th className="text-left px-3 py-2.5">Pathway</th>
                <th className="text-center px-3 py-2.5">KICD Logs</th>
                <th className="text-center px-3 py-2.5">Syllabus %</th>
                <th className="text-center px-3 py-2.5">Lesson Plans</th>
                <th className="text-center px-3 py-2.5">Schemes</th>
                <th className="text-center px-3 py-2.5">LO Mastery</th>
                <th className="text-center px-3 py-2.5">Compliance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {analytics.kicdSubjectCoverages.map((sc) => (
                <tr key={sc.subjectCode} className="hover:bg-slate-50/70">
                  <td className="px-4 py-2 font-black text-blue-700">{sc.subjectCode}</td>
                  <td className="px-3 py-2 font-bold text-slate-800">{sc.subjectName}</td>
                  <td className="px-3 py-2">
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700">{sc.pathway}</span>
                  </td>
                  <td className="px-3 py-2 text-center font-bold">{sc.alignmentLogsCount}</td>
                  <td className="px-3 py-2 text-center font-black">{sc.avgCoveragePct}%</td>
                  <td className="px-3 py-2 text-center">{sc.lessonPlansCount}</td>
                  <td className="px-3 py-2 text-center">{sc.schemesCount}</td>
                  <td className="px-3 py-2 text-center font-black">{sc.masteryPct}%</td>
                  <td className="px-3 py-2 text-center">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                        sc.kicdCompliant ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-50 text-amber-700'
                      }`}
                    >
                      {sc.kicdCompliant ? 'Compliant' : 'Review'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

/* ═════════════════════════════════════════════════════════════════════════════
 * 5. TAB 4 — MoH LEARNER HEALTH, ALLERGY & CLINICAL WELLNESS WATCH
 * ═════════════════════════════════════════════════════════════════════════════ */
export function UltraMohHealthTab({
  analytics,
  healthAllergies,
  clinicVisits,
  onInspectTable,
  onOpenStudent,
}: {
  analytics: CbcTrackingAnalytics;
  healthAllergies: any[];
  clinicVisits: any[];
  onInspectTable: (table: string) => void;
  onOpenStudent: (student: any) => void;
}) {
  const studentMap = useMemo(() => {
    const m = new Map<number, LearnerCbcProfile>();
    analytics.learnerProfiles.forEach((l) => m.set(l.studentId, l));
    return m;
  }, [analytics.learnerProfiles]);

  return (
    <div className="space-y-4">
      <div className="bg-white/95 rounded-[20px] border border-slate-200/80 p-4 flex items-center justify-between flex-wrap gap-3">
        <div>
          <h3 className="text-sm font-black text-slate-900">Ministry of Health (MoH) & MoE School Wellness Screening Fusion</h3>
          <p className="text-[11px] text-slate-500">Live clinical triage, allergy severity alerts, chronic EHR tags & BE rubric correlation</p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          {(['school_health_records', 'school_health_allergies', 'school_clinic_visits', 'guidance_referrals'] as const).map((t) => (
            <button
              type="button"
              key={t}
              onClick={() => onInspectTable(t)}
              className="px-3 py-1.5 rounded-full bg-rose-50/70 border border-rose-200 text-rose-700 text-[11px] font-bold hover:bg-rose-100 inline-flex items-center gap-1"
            >
              <FiHeart size={11} /> {t.replace('school_', '')}
            </button>
          ))}
        </div>
      </div>

      {/* 4 MoH Policy Pillars */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {analytics.mohPillarStats.map((p) => (
          <div key={p.id} className="bg-white/95 rounded-[18px] border border-slate-200/80 p-4 space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-black px-2 py-0.5 rounded-full text-white" style={{ background: p.color }}>
                {p.agency}
              </span>
              <span className="text-lg font-black text-slate-900 tabular-nums">{p.count}</span>
            </div>
            <p className="text-xs font-black text-slate-800">{p.name}</p>
            <p className="text-[10.5px] text-slate-500">{p.desc}</p>
            <p className="text-[10px] font-bold pt-1" style={{ color: p.color }}>{p.status}</p>
          </div>
        ))}
      </div>

      {/* Allergies + Recent Clinic Visits */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white/95 rounded-[20px] border border-slate-200/80 overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
            <h4 className="text-xs font-black uppercase tracking-wider text-rose-700">Active Allergy & Special Care Registry ({healthAllergies.length})</h4>
            <button type="button" onClick={() => onInspectTable('school_health_allergies')} className="text-[11px] font-bold text-blue-600 hover:underline">
              Inspect All
            </button>
          </div>
          <div className="divide-y divide-slate-100 max-h-[320px] overflow-y-auto">
            {healthAllergies.length === 0 ? (
              <p className="p-5 text-xs text-slate-400">No allergy flags recorded in school_health_allergies.</p>
            ) : (
              healthAllergies.slice(0, 25).map((al, i) => {
                const lp = studentMap.get(Number(al.student_id));
                return (
                  <div key={al.id || i} className="px-4 py-2.5 flex items-center justify-between gap-2 hover:bg-rose-50/30">
                    <div className="min-w-0">
                      <button
                        type="button"
                        onClick={() => lp && onOpenStudent(lp.rawStudent)}
                        className="text-xs font-bold text-slate-800 hover:text-blue-700 truncate block"
                      >
                        {lp ? lp.fullName : `Student #${al.student_id}`}
                      </button>
                      <p className="text-[10.5px] text-slate-500 truncate">
                        Allergen: <strong className="text-slate-700">{al.allergen || al.allergy_name || 'Unspecified'}</strong> • Reaction: {al.reaction || al.notes || 'Standard protocol'}
                      </p>
                    </div>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-amber-100 text-amber-800 shrink-0">
                      {al.severity || 'Alert'}
                    </span>
                  </div>
                );
              })
            )}
          </div>
        </div>

        <div className="bg-white/95 rounded-[20px] border border-slate-200/80 overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
            <h4 className="text-xs font-black uppercase tracking-wider text-slate-700">Recent Sickbay & Clinic Triage ({clinicVisits.length})</h4>
            <button type="button" onClick={() => onInspectTable('school_clinic_visits')} className="text-[11px] font-bold text-blue-600 hover:underline">
              Inspect All
            </button>
          </div>
          <div className="divide-y divide-slate-100 max-h-[320px] overflow-y-auto">
            {clinicVisits.length === 0 ? (
              <p className="p-5 text-xs text-slate-400">No clinic visits logged.</p>
            ) : (
              clinicVisits.slice(0, 25).map((cv, i) => {
                const lp = studentMap.get(Number(cv.student_id));
                return (
                  <div key={cv.id || i} className="px-4 py-2.5 flex items-center justify-between gap-2 hover:bg-slate-50">
                    <div className="min-w-0">
                      <button
                        type="button"
                        onClick={() => lp && onOpenStudent(lp.rawStudent)}
                        className="text-xs font-bold text-slate-800 hover:text-blue-700 truncate block"
                      >
                        {lp ? lp.fullName : `Student #${cv.student_id}`}
                      </button>
                      <p className="text-[10.5px] text-slate-500 truncate">
                        {cv.symptoms || cv.diagnosis || cv.complaint || 'Clinic checkup'} • {cv.visit_date ? String(cv.visit_date).slice(0, 10) : 'Recent'}
                      </p>
                    </div>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-blue-700 shrink-0">
                      {cv.disposition || cv.status || 'Treated'}
                    </span>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ═════════════════════════════════════════════════════════════════════════════
 * 6. TAB 5 — JSS, KPSEA & KNEC SBA PORTFOLIO VAULT
 * ═════════════════════════════════════════════════════════════════════════════ */
export function UltraPortfolioTab({
  analytics,
  payload,
  onInspectTable,
}: {
  analytics: CbcTrackingAnalytics;
  payload: PrincipalReportPayload | null;
  onInspectTable: (table: string) => void;
}) {
  const sbaTasks = payload?.sbaTasks || [];
  const jssTransitions = payload?.jssTransitionReports || [];
  const kpseaRows = payload?.kpseaScores || [];

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {CBC_GRADE_TIERS.map((tier) => (
          <div key={tier.band} className="bg-white/95 rounded-[20px] border border-slate-200/80 p-4 space-y-2">
            <div className="flex items-center justify-between">
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black text-white" style={{ background: tier.accent }}>
                {tier.band}
              </span>
              <span className="text-lg font-black text-slate-900">
                {analytics.tierCounts[tier.band]} learners
              </span>
            </div>
            <p className="text-sm font-black text-slate-800">{tier.label}</p>
            <p className="text-[11px] text-slate-500 font-semibold">National Assessment: {tier.exam}</p>
          </div>
        ))}
      </div>

      {/* Clickable Table Vault */}
      <div className="bg-white/95 rounded-[20px] border border-slate-200/80 p-4 space-y-3">
        <h3 className="text-sm font-black text-slate-900">KNEC SBA, JSS Transition & KPSEA Live Database Connectors</h3>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5">
          {[
            { t: 'school_sba_tasks', label: 'SBA Tasks', count: analytics.sbaTasksCount },
            { t: 'school_sba_scores', label: 'SBA Scores', count: analytics.sbaScoresCount },
            { t: 'sba_evidence', label: 'SBA Portfolio Files', count: analytics.sbaEvidenceCount },
            { t: 'jss_learner_profiles', label: 'JSS Profiles', count: analytics.jssProfilesCount },
            { t: 'jss_marks', label: 'JSS Marks', count: analytics.jssMarksCount },
            { t: 'jss_transition_reports', label: 'JSS Transition Reports', count: analytics.jssTransitionCount },
            { t: 'kpsea_scores', label: 'KPSEA Grade 6 Scores', count: analytics.kpseaCount },
            { t: 'cbc_schemes', label: 'CBC Schemes of Work', count: analytics.totalSchemes },
          ].map((item) => (
            <button
              type="button"
              key={item.t}
              onClick={() => onInspectTable(item.t)}
              className="p-3 rounded-2xl border border-slate-200/80 bg-slate-50/70 hover:bg-blue-50/60 hover:border-blue-300 text-left transition-all"
            >
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-black uppercase text-slate-500">{item.label}</span>
                <FiEye size={12} className="text-blue-600" />
              </div>
              <p className="text-xl font-black text-slate-900 mt-1 tabular-nums">{item.count}</p>
              <p className="text-[9.5px] text-blue-700 font-semibold truncate">{item.t}</p>
            </button>
          ))}
        </div>
      </div>

      {/* Previews of SBA Tasks & Transitions */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white/95 rounded-[20px] border border-slate-200/80 p-4 space-y-2.5">
          <h4 className="text-xs font-black uppercase tracking-wider text-slate-700">KNEC School-Based Assessment (SBA) Tasks</h4>
          {sbaTasks.length === 0 ? (
            <p className="text-xs text-slate-400 py-4">No SBA tasks recorded yet in school_sba_tasks.</p>
          ) : (
            sbaTasks.slice(0, 10).map((t: any, i: number) => (
              <div key={t.id || i} className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between">
                <div>
                  <p className="text-xs font-bold text-slate-800">{t.title || t.task_name || `SBA Task #${t.id}`}</p>
                  <p className="text-[10px] text-slate-500">Max Score: {t.max_score || 100} • Term {t.term_id || '—'}</p>
                </div>
                <span className="px-2 py-0.5 rounded bg-teal-50 text-teal-700 text-[10px] font-black">KNEC SBA</span>
              </div>
            ))
          )}
        </div>

        <div className="bg-white/95 rounded-[20px] border border-slate-200/80 p-4 space-y-2.5">
          <h4 className="text-xs font-black uppercase tracking-wider text-slate-700">JSS / KPSEA Transition Records</h4>
          {jssTransitions.length === 0 && kpseaRows.length === 0 ? (
            <p className="text-xs text-slate-400 py-4">No JSS transition or KPSEA records logged yet.</p>
          ) : (
            [...jssTransitions.slice(0, 5), ...kpseaRows.slice(0, 5)].map((r: any, i: number) => (
              <div key={r.id || i} className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between">
                <div>
                  <p className="text-xs font-bold text-slate-800">Learner #{r.student_id || '—'}</p>
                  <p className="text-[10px] text-slate-500">{r.recommended_pathway || r.performance_level || 'Senior Pathway Ready'}</p>
                </div>
                <span className="px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 text-[10px] font-black">
                  {r.overall_rubric || r.score || 'Verified'}
                </span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

/* ═════════════════════════════════════════════════════════════════════════════
 * 7. TAB 6 — BE INTERVENTIONS, SNE SUPPORT & TEACHER NOTES
 * ═════════════════════════════════════════════════════════════════════════════ */
export function UltraBeInterventionsTab({
  analytics,
  onOpenFlagModal,
  onOpenStudent,
}: {
  analytics: CbcTrackingAnalytics;
  onOpenFlagModal: (studentId?: number) => void;
  onOpenStudent: (student: any) => void;
}) {
  return (
    <div className="space-y-4">
      <div className="bg-white/95 rounded-[20px] border border-slate-200/80 p-4 flex items-center justify-between flex-wrap gap-3">
        <div>
          <h3 className="text-sm font-black text-slate-900">BE (Below Expectations) Remedial Queue, SNE Support & Teacher Field Notes</h3>
          <p className="text-[11px] text-slate-500">Proactive learner watch combining BE rubrics, open flags, teacher notes & MoH health alerts</p>
        </div>
        <button
          type="button"
          onClick={() => onOpenFlagModal()}
          className="px-3.5 py-1.5 rounded-full bg-gradient-to-r from-rose-600 to-orange-600 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-sm"
        >
          <FiFlag size={13} /> Flag Learner for Remedial
        </button>
      </div>

      <div className="bg-white/95 rounded-[20px] border border-slate-200/80 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="bg-slate-50 text-[10px] font-black uppercase tracking-wider text-slate-500 border-b border-slate-200">
                <th className="text-left px-4 py-2.5">Learner</th>
                <th className="text-left px-3 py-2.5">Grade & Pathway</th>
                <th className="text-center px-3 py-2.5">BE Obs.</th>
                <th className="text-center px-3 py-2.5">Mastery</th>
                <th className="text-left px-3 py-2.5">MoH Health Tag</th>
                <th className="text-center px-3 py-2.5">Flags / Notes</th>
                <th className="text-right px-4 py-2.5">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {analytics.beStudentsQueue.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-slate-400 font-semibold">
                    No learners currently flagged with BE observations or active intervention alerts.
                  </td>
                </tr>
              ) : (
                analytics.beStudentsQueue.map((lp) => (
                  <tr key={lp.studentId} className="hover:bg-rose-50/25">
                    <td className="px-4 py-2.5">
                      <p className="font-bold text-slate-800">{lp.fullName}</p>
                      <p className="text-[10px] text-slate-400">{lp.admissionNumber}</p>
                    </td>
                    <td className="px-3 py-2.5 font-semibold text-slate-600">{lp.formName} • {lp.pathway}</td>
                    <td className="px-3 py-2.5 text-center">
                      <span className="px-2 py-0.5 rounded-md bg-rose-100 text-rose-700 font-black">{lp.be}</span>
                    </td>
                    <td className="px-3 py-2.5 text-center font-black">{lp.masteryPct}%</td>
                    <td className="px-3 py-2.5">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-800">{lp.healthStatus}</span>
                    </td>
                    <td className="px-3 py-2.5 text-center font-bold">{lp.interventionFlagCount} flags / {lp.teacherNoteCount} notes</td>
                    <td className="px-4 py-2.5 text-right space-x-1.5">
                      <button
                        type="button"
                        onClick={() => onOpenStudent(lp.rawStudent)}
                        className="px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 font-bold text-[11px] hover:bg-blue-100"
                      >
                        Dossier
                      </button>
                      <button
                        type="button"
                        onClick={() => onOpenFlagModal(lp.studentId)}
                        className="px-2.5 py-1 rounded-lg bg-rose-50 text-rose-700 font-bold text-[11px] hover:bg-rose-100"
                      >
                        Flag
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Teacher Notes */}
      {analytics.teacherNotes.length > 0 && (
        <div className="bg-white/95 rounded-[20px] border border-slate-200/80 p-4 space-y-2">
          <h4 className="text-xs font-black uppercase tracking-wider text-slate-600">Recent Teacher CBC Observations ({analytics.teacherNotes.length})</h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {analytics.teacherNotes.slice(0, 8).map((n: any, idx: number) => (
              <div key={n.id || idx} className="p-3 rounded-xl bg-slate-50 border border-slate-100 text-xs">
                <p className="font-bold text-slate-800">Learner #{n.student_id} — {n.title || n.category || 'Observation'}</p>
                <p className="text-slate-600 mt-0.5">{n.note || n.comment || n.description}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

/* ═════════════════════════════════════════════════════════════════════════════
 * 8. TAB 7 — CHART.JS ANALYTICS & PRINT-READY KICD LO REPORT
 * ═════════════════════════════════════════════════════════════════════════════ */
export function UltraChartsAndReportsTab({
  analytics,
  selSubjectId,
  ratings,
  onPrint,
}: {
  analytics: CbcTrackingAnalytics;
  selSubjectId: string;
  ratings: Record<string, string>;
  onPrint: () => void;
}) {
  const activeSubj = CBC_SENIOR_DATA.subjects.find((s) => s.id === selSubjectId) || CBC_SENIOR_DATA.subjects[0];

  const doughnutData = {
    labels: ['EE (Exceeding)', 'ME (Meeting)', 'AE (Approaching)', 'BE (Below)'],
    datasets: [
      {
        data: [analytics.eeCount, analytics.meCount, analytics.aeCount, analytics.beCount],
        backgroundColor: ['#059669', '#2563eb', '#d97706', '#dc2626'],
        borderWidth: 2,
        borderColor: '#ffffff',
      },
    ],
  };

  const pathwayBarData = {
    labels: analytics.pathwayStats.map((p) => p.pathway),
    datasets: [
      {
        label: 'EE + ME Mastery (%)',
        data: analytics.pathwayStats.map((p) => p.masteryPct),
        backgroundColor: ['#10b981', '#0ea5e9', '#d946ef', '#f59e0b'],
        borderRadius: 8,
      },
    ],
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 no-print">
        <div className="bg-white/95 rounded-[20px] border border-slate-200/80 p-4">
          <h4 className="text-xs font-black uppercase tracking-wider text-slate-600 mb-3">KNEC 4-Tier Rubric Distribution</h4>
          <div className="h-[240px]">
            <Doughnut data={doughnutData} options={{ maintainAspectRatio: false, plugins: { legend: { position: 'right' } } }} />
          </div>
        </div>
        <div className="bg-white/95 rounded-[20px] border border-slate-200/80 p-4">
          <h4 className="text-xs font-black uppercase tracking-wider text-slate-600 mb-3">Senior Pathway EE+ME Mastery %</h4>
          <div className="h-[240px]">
            <Bar
              data={pathwayBarData}
              options={{ maintainAspectRatio: false, scales: { y: { min: 0, max: 100 } }, plugins: { legend: { display: false } } }}
            />
          </div>
        </div>
      </div>

      {/* Print-ready Learning Outcomes Report */}
      <div className="bg-white/95 rounded-[20px] border border-slate-200/80 overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between flex-wrap gap-2">
          <div>
            <h3 className="text-sm font-black text-slate-900">KICD Learning Outcome Assessment Report — {activeSubj.name}</h3>
            <p className="text-[11px] text-slate-500">{analytics.filteredStudents.length} learners • Ready for KNEC / BoM / HOD filing</p>
          </div>
          <button
            type="button"
            onClick={onPrint}
            className="no-print px-3.5 py-1.5 rounded-full bg-blue-600 text-white text-xs font-bold inline-flex items-center gap-1.5 hover:bg-blue-700"
          >
            <FiPrinter size={13} /> Print KICD Report
          </button>
        </div>

        <div className="p-4 space-y-4">
          {activeSubj.strands.map((st) => (
            <div key={st.id} className="space-y-2">
              <p className="text-xs font-black uppercase tracking-wider text-blue-700 border-b border-slate-100 pb-1">
                {st.code} — {st.name}
              </p>
              {st.sub_strands.map((ss) => (
                <div key={ss.id} className="pl-2 space-y-1">
                  <p className="text-xs font-bold text-slate-800">{ss.name}</p>
                  {ss.outcomes.map((oc, oIdx) => {
                    let ee = 0, me = 0, ae = 0, be = 0;
                    analytics.filteredStudents.forEach((s: any) => {
                      const k = `${s.id}-${activeSubj.id}-${st.id}-${ss.id}-${oIdx}`;
                      const v = ratings[k];
                      if (v === 'EE') ee++;
                      else if (v === 'ME') me++;
                      else if (v === 'AE') ae++;
                      else if (v === 'BE') be++;
                    });
                    return (
                      <div key={oIdx} className="flex items-center justify-between gap-3 py-1 px-2.5 rounded-lg bg-slate-50/70 text-[11px]">
                        <span className="text-slate-700">LO{oIdx + 1}: {oc}</span>
                        <div className="flex items-center gap-1.5 shrink-0 font-black text-[10px]">
                          <span className="text-emerald-700">EE:{ee}</span>
                          <span className="text-blue-700">ME:{me}</span>
                          <span className="text-amber-700">AE:{ae}</span>
                          <span className="text-rose-700">BE:{be}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ═════════════════════════════════════════════════════════════════════════════
 * 9. MODALS: LOG KICD ALIGNMENT & FLAG BE LEARNER
 * ═════════════════════════════════════════════════════════════════════════════ */
export function LogKicdAlignmentModal({
  open,
  onClose,
  terms,
  defaultTermId,
  onSaved,
  saveFn,
}: {
  open: boolean;
  onClose: () => void;
  terms: any[];
  defaultTermId: string;
  onSaved: () => Promise<void>;
  saveFn: (row: {
    subject_code: string;
    strand: string;
    topic: string;
    kicd_ref: string;
    coverage_pct: number;
    assessment_done: boolean;
    notes: string;
    term_id: number;
  }) => Promise<void>;
}) {
  const [subjectCode, setSubjectCode] = useState('ENG');
  const [strand, setStrand] = useState('');
  const [topic, setTopic] = useState('');
  const [kicdRef, setKicdRef] = useState('KICD-BECF-2026');
  const [coveragePct, setCoveragePct] = useState('85');
  const [assessmentDone, setAssessmentDone] = useState(true);
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await saveFn({
        subject_code: subjectCode,
        strand: strand || 'General Strand',
        topic: topic || 'Core Curriculum Delivery',
        kicd_ref: kicdRef,
        coverage_pct: Math.min(100, Math.max(0, Number(coveragePct) || 0)),
        assessment_done: assessmentDone,
        notes,
        term_id: Number(defaultTermId || terms[0]?.id || 1),
      });
      await onSaved();
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
      <form onSubmit={handleSubmit} className="bg-white rounded-[22px] border border-slate-200 shadow-2xl max-w-md w-full p-5 space-y-3.5">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-black text-slate-900">Log KICD Curriculum Alignment</h3>
          <button type="button" onClick={onClose} className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500">
            <FiX size={16} />
          </button>
        </div>
        <div className="grid grid-cols-2 gap-3 text-xs">
          <div>
            <label className="font-bold text-slate-600 block mb-1">Subject</label>
            <select value={subjectCode} onChange={(e) => setSubjectCode(e.target.value)} className="w-full px-3 py-2 border border-slate-200 rounded-xl font-semibold">
              {CBC_SENIOR_DATA.subjects.map((s) => (
                <option key={s.id} value={s.code}>{s.name} ({s.code})</option>
              ))}
            </select>
          </div>
          <div>
            <label className="font-bold text-slate-600 block mb-1">Coverage %</label>
            <input type="number" min={0} max={100} value={coveragePct} onChange={(e) => setCoveragePct(e.target.value)} className="w-full px-3 py-2 border border-slate-200 rounded-xl font-semibold" />
          </div>
        </div>
        <div className="text-xs">
          <label className="font-bold text-slate-600 block mb-1">Strand / KICD Module</label>
          <input value={strand} onChange={(e) => setStrand(e.target.value)} placeholder="e.g. Algebra & Functions" required className="w-full px-3 py-2 border border-slate-200 rounded-xl font-semibold" />
        </div>
        <div className="grid grid-cols-2 gap-3 text-xs">
          <div>
            <label className="font-bold text-slate-600 block mb-1">Sub-Strand / Topic</label>
            <input value={topic} onChange={(e) => setTopic(e.target.value)} placeholder="Specific outcome topic" className="w-full px-3 py-2 border border-slate-200 rounded-xl font-semibold" />
          </div>
          <div>
            <label className="font-bold text-slate-600 block mb-1">KICD Design Ref</label>
            <input value={kicdRef} onChange={(e) => setKicdRef(e.target.value)} className="w-full px-3 py-2 border border-slate-200 rounded-xl font-semibold" />
          </div>
        </div>
        <div className="text-xs">
          <label className="font-bold text-slate-600 block mb-1">PCIs & Teacher Verification Notes</label>
          <textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="PCI-01 ESD, digital literacy tools used..." className="w-full px-3 py-2 border border-slate-200 rounded-xl font-semibold" />
        </div>
        <label className="flex items-center gap-2 text-xs font-bold text-slate-700">
          <input type="checkbox" checked={assessmentDone} onChange={(e) => setAssessmentDone(e.target.checked)} className="rounded" />
          Formative / SBA verification completed
        </label>
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className="px-4 py-2 rounded-full border border-slate-200 text-xs font-bold text-slate-600">
            Cancel
          </button>
          <button type="submit" disabled={saving} className="px-4 py-2 rounded-full bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 disabled:opacity-60">
            {saving ? 'Saving...' : 'Save KICD Log'}
          </button>
        </div>
      </form>
    </div>
  );
}

export function FlagBeLearnerModal({
  open,
  defaultStudentId,
  students,
  onClose,
  onSave,
}: {
  open: boolean;
  defaultStudentId?: number;
  students: any[];
  onClose: () => void;
  onSave: (payload: { student_id: number; reason: string; plan: string }) => Promise<void>;
}) {
  const [studentId, setStudentId] = useState<string>(defaultStudentId ? String(defaultStudentId) : String(students[0]?.id || ''));
  const [reason, setReason] = useState('Repeated BE rubrics — Needs SNE / individualized KICD remedial plan');
  const [plan, setPlan] = useState('Weekly peer mentorship + differentiated practical tasks + parent consultation');
  const [saving, setSaving] = useState(false);

  if (!open) return null;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!studentId) return;
    setSaving(true);
    try {
      await onSave({ student_id: Number(studentId), reason, plan });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
      <form onSubmit={submit} className="bg-white rounded-[22px] border border-slate-200 shadow-2xl max-w-md w-full p-5 space-y-3.5">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-black text-slate-900">Flag Learner for KICD / SNE Intervention</h3>
          <button type="button" onClick={onClose} className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500">
            <FiX size={16} />
          </button>
        </div>
        <div className="text-xs">
          <label className="font-bold text-slate-600 block mb-1">Learner</label>
          <select value={studentId} onChange={(e) => setStudentId(e.target.value)} className="w-full px-3 py-2 border border-slate-200 rounded-xl font-semibold">
            {students.map((s: any) => (
              <option key={s.id} value={s.id}>
                {s.last_name}, {s.first_name} ({s.admission_number})
              </option>
            ))}
          </select>
        </div>
        <div className="text-xs">
          <label className="font-bold text-slate-600 block mb-1">Trigger Reason</label>
          <textarea rows={2} value={reason} onChange={(e) => setReason(e.target.value)} required className="w-full px-3 py-2 border border-slate-200 rounded-xl font-semibold" />
        </div>
        <div className="text-xs">
          <label className="font-bold text-slate-600 block mb-1">Remedial / IEP Action Plan</label>
          <textarea rows={2} value={plan} onChange={(e) => setPlan(e.target.value)} required className="w-full px-3 py-2 border border-slate-200 rounded-xl font-semibold" />
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className="px-4 py-2 rounded-full border border-slate-200 text-xs font-bold text-slate-600">
            Cancel
          </button>
          <button type="submit" disabled={saving} className="px-4 py-2 rounded-full bg-rose-600 text-white text-xs font-bold hover:bg-rose-700 disabled:opacity-60">
            {saving ? 'Logging...' : 'Create Intervention Flag'}
          </button>
        </div>
      </form>
    </div>
  );
}
