'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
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
import { Bar, Doughnut, Line, Radar } from 'react-chartjs-2';
import {
  FiActivity,
  FiAlertTriangle,
  FiArrowUpRight,
  FiAward,
  FiBarChart2,
  FiBookOpen,
  FiChevronDown,
  FiChevronLeft,
  FiChevronRight,
  FiChevronsLeft,
  FiChevronsRight,
  FiClipboard,
  FiCompass,
  FiDatabase,
  FiExternalLink,
  FiEye,
  FiFileText,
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
import type { PrincipalReportPayload } from '@/components/exams/principal-report/types';
import {
  CBC_GRADE_TIERS,
  CBC_SENIOR_DATA,
  KICD_CORE_COMPETENCIES,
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

export const STUDENT_PAGE_SIZE = 10;

/* ═════════════════════════════════════════════════════════════════════════════
 * REUSABLE 10-PER-PAGE PAGINATION BAR
 * ═════════════════════════════════════════════════════════════════════════════ */
export function UltraPaginationBar({
  totalItems,
  pageSize = STUDENT_PAGE_SIZE,
  currentPage,
  onPageChange,
  itemLabel = 'learners',
}: {
  totalItems: number;
  pageSize?: number;
  currentPage: number;
  onPageChange: (page: number) => void;
  itemLabel?: string;
}) {
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safePage = Math.min(Math.max(1, currentPage), totalPages);
  const startIdx = totalItems === 0 ? 0 : (safePage - 1) * pageSize + 1;
  const endIdx = Math.min(totalItems, safePage * pageSize);

  const pageNumbers = useMemo(() => {
    const pages: number[] = [];
    const maxButtons = 5;
    let start = Math.max(1, safePage - 2);
    const end = Math.min(totalPages, start + maxButtons - 1);
    start = Math.max(1, end - maxButtons + 1);
    for (let p = start; p <= end; p++) pages.push(p);
    return pages;
  }, [safePage, totalPages]);

  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 px-4 py-2.5 bg-slate-50/85 border border-slate-200/80 rounded-2xl no-print">
      <div className="text-[11.5px] font-semibold text-slate-600">
        Showing <span className="font-black text-slate-900">{startIdx}–{endIdx}</span> of{' '}
        <span className="font-black text-slate-900">{totalItems}</span> {itemLabel}{' '}
        <span className="text-slate-400">({pageSize} per page • Page {safePage}/{totalPages})</span>
      </div>

      <div className="flex items-center gap-1 flex-wrap">
        <button
          type="button"
          onClick={() => onPageChange(1)}
          disabled={safePage <= 1}
          className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-blue-50 disabled:opacity-40"
          title="First Page"
        >
          <FiChevronsLeft size={13} />
        </button>
        <button
          type="button"
          onClick={() => onPageChange(safePage - 1)}
          disabled={safePage <= 1}
          className="px-2.5 py-1 rounded-lg border border-slate-200 bg-white text-[11px] font-bold text-slate-700 hover:bg-blue-50 disabled:opacity-40 inline-flex items-center gap-0.5"
        >
          <FiChevronLeft size={13} /> Prev
        </button>

        {pageNumbers.map((p) => (
          <button
            type="button"
            key={p}
            onClick={() => onPageChange(p)}
            className={`min-w-[28px] h-7 px-2 rounded-lg text-[11px] font-black transition-all border ${
              p === safePage
                ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
            }`}
          >
            {p}
          </button>
        ))}

        <button
          type="button"
          onClick={() => onPageChange(safePage + 1)}
          disabled={safePage >= totalPages}
          className="px-2.5 py-1 rounded-lg border border-slate-200 bg-white text-[11px] font-bold text-slate-700 hover:bg-blue-50 disabled:opacity-40 inline-flex items-center gap-0.5"
        >
          Next <FiChevronRight size={13} />
        </button>
        <button
          type="button"
          onClick={() => onPageChange(totalPages)}
          disabled={safePage >= totalPages}
          className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-blue-50 disabled:opacity-40"
          title="Last Page"
        >
          <FiChevronsRight size={13} />
        </button>
      </div>
    </div>
  );
}

/* ═════════════════════════════════════════════════════════════════════════════
 * 1. DASHBOARD-STYLE CLICKABLE ORB KPI CARDS (MATCHING /dashboard SCREENSHOT)
 * ═════════════════════════════════════════════════════════════════════════════ */
interface DashboardOrbSpec {
  id: string;
  href: string;
  value: string | number;
  label: string;
  sub: string;
  trend: string;
  trendUp: boolean;
  tintHex: string;
  strokeHex: string;
  orbRadial: string;
  orbShadow: string;
  hoverShadow: string;
  wavePath: string;
  icon: React.ReactNode;
}

export function UltraCbcKpiDeck({ analytics }: { analytics: CbcTrackingAnalytics }) {
  const compliantCount = analytics.kicdSubjectCoverages.filter((s) => s.kicdCompliant).length;
  const totalPortfolio = analytics.sbaScoresCount + analytics.jssMarksCount + analytics.kpseaCount;

  const cards: DashboardOrbSpec[] = [
    {
      id: 'cbc-roll',
      href: '/dashboard/students',
      value: analytics.totalStudents,
      label: 'Active CBC Learners',
      sub: `Pri ${analytics.tierCounts.PRIMARY} • JSS ${analytics.tierCounts.JSS} • Snr ${analytics.tierCounts.SENIOR}`,
      trend: 'Directory ↗',
      trendUp: true,
      tintHex: '#f0f7ff',
      strokeHex: '#3b82f6',
      orbRadial: 'radial-gradient(circle at 32% 28%, #93c5fd 0%, #3b82f6 42%, #1d4ed8 82%, #1e40af 100%)',
      orbShadow: '0 10px 24px -4px rgba(37,99,235,0.6), inset 0 2px 4px rgba(255,255,255,0.7), inset 0 -3px 5px rgba(0,0,0,0.22)',
      hoverShadow: 'hover:shadow-[0_12px_34px_rgba(37,99,235,0.18)]',
      wavePath: 'M0,52 Q25,50 48,44 T92,30 T132,42 T168,16 T200,22',
      icon: <FiUsers size={21} />,
    },
    {
      id: 'cbc-mastery',
      href: '/dashboard/exams/cbc-analytics',
      value: `${analytics.masteryPct}%`,
      label: 'EE + ME Mastery Rate',
      sub: `KNEC Index ${analytics.rubricIndexScore}/4.0 (${analytics.totalAssessments} obs)`,
      trend: `${analytics.eeCount} EE`,
      trendUp: analytics.masteryPct >= 65,
      tintHex: '#ecfdf5',
      strokeHex: '#10b981',
      orbRadial: 'radial-gradient(circle at 32% 28%, #6ee7b7 0%, #10b981 44%, #059669 82%, #047857 100%)',
      orbShadow: '0 10px 24px -4px rgba(5,150,105,0.6), inset 0 2px 4px rgba(255,255,255,0.7), inset 0 -3px 5px rgba(0,0,0,0.22)',
      hoverShadow: 'hover:shadow-[0_12px_34px_rgba(5,150,105,0.18)]',
      wavePath: 'M0,50 Q30,45 55,34 T105,28 T150,18 T200,14',
      icon: <FiAward size={21} />,
    },
    {
      id: 'kicd-cc',
      href: '/dashboard/exams/cbc-marks/competency',
      value: `${analytics.avgCompetencyPct}%`,
      label: 'KICD 7 Competencies',
      sub: `${analytics.competencies.filter((c) => c.achievedPct >= 80).length}/7 >= 80% BECF target`,
      trend: 'Competency ↗',
      trendUp: analytics.avgCompetencyPct >= 80,
      tintHex: '#faf5ff',
      strokeHex: '#8b5cf6',
      orbRadial: 'radial-gradient(circle at 32% 28%, #d8b4fe 0%, #a855f7 42%, #7c3aed 82%, #581c87 100%)',
      orbShadow: '0 10px 24px -4px rgba(124,58,237,0.6), inset 0 2px 4px rgba(255,255,255,0.7), inset 0 -3px 5px rgba(0,0,0,0.22)',
      hoverShadow: 'hover:shadow-[0_12px_34px_rgba(124,58,237,0.18)]',
      wavePath: 'M0,54 Q28,42 60,40 T115,24 T160,30 T200,15',
      icon: <FiCompass size={21} />,
    },
    {
      id: 'kicd-align',
      href: '/dashboard/curriculum/kicd-alignment',
      value: `${analytics.avgKicdCoveragePct}%`,
      label: 'KICD Syllabus Alignment',
      sub: `${compliantCount}/21 subjects • ${analytics.totalLessonPlans} plans`,
      trend: 'KICD Audit ↗',
      trendUp: analytics.avgKicdCoveragePct >= 70,
      tintHex: '#f0fdfa',
      strokeHex: '#0d9488',
      orbRadial: 'radial-gradient(circle at 32% 28%, #5eead4 0%, #14b8a6 44%, #0d9488 82%, #115e59 100%)',
      orbShadow: '0 10px 24px -4px rgba(13,148,136,0.58), inset 0 2px 4px rgba(255,255,255,0.7), inset 0 -3px 5px rgba(0,0,0,0.22)',
      hoverShadow: 'hover:shadow-[0_12px_34px_rgba(13,148,136,0.18)]',
      wavePath: 'M0,48 Q35,44 70,32 T125,26 T170,18 T200,12',
      icon: <FiBookOpen size={21} />,
    },
    {
      id: 'moh-health',
      href: '/dashboard/students/health',
      value: analytics.mohFlaggedLearnersCount,
      label: 'MoH Health & Allergies',
      sub: `${analytics.mohAllergyCount} allergies • ${analytics.mohClinicVisitsCount} clinic visits`,
      trend: analytics.mohSevereAllergyCount > 0 ? `${analytics.mohSevereAllergyCount} Severe` : 'Clinic ↗',
      trendUp: analytics.mohSevereAllergyCount === 0,
      tintHex: '#fff1f2',
      strokeHex: '#e11d48',
      orbRadial: 'radial-gradient(circle at 32% 28%, #fda4af 0%, #f43f5e 44%, #e11d48 82%, #9f1239 100%)',
      orbShadow: '0 10px 24px -4px rgba(225,29,72,0.55), inset 0 2px 4px rgba(255,255,255,0.7), inset 0 -3px 5px rgba(0,0,0,0.22)',
      hoverShadow: 'hover:shadow-[0_12px_34px_rgba(225,29,72,0.16)]',
      wavePath: 'M0,46 Q30,48 65,36 T115,40 T165,24 T200,26',
      icon: <FiHeart size={21} />,
    },
    {
      id: 'sba-kpsea',
      href: '/dashboard/exams/sba-manager',
      value: totalPortfolio,
      label: 'SBA / KPSEA / JSS Files',
      sub: `${analytics.sbaTasksCount} SBA tasks • ${analytics.sbaEvidenceCount} artifacts`,
      trend: 'Portfolio ↗',
      trendUp: totalPortfolio > 0,
      tintHex: '#ecfeff',
      strokeHex: '#0891b2',
      orbRadial: 'radial-gradient(circle at 32% 28%, #67e8f9 0%, #06b6d4 44%, #0891b2 82%, #155e75 100%)',
      orbShadow: '0 10px 24px -4px rgba(8,145,178,0.55), inset 0 2px 4px rgba(255,255,255,0.7), inset 0 -3px 5px rgba(0,0,0,0.22)',
      hoverShadow: 'hover:shadow-[0_12px_34px_rgba(8,145,178,0.16)]',
      wavePath: 'M0,50 Q35,38 75,34 T130,22 T175,18 T200,14',
      icon: <FiLayers size={21} />,
    },
    {
      id: 'be-flags',
      href: '/dashboard/exams/cbc-reports/be-register',
      value: analytics.beCount,
      label: 'BE Remedial Watch',
      sub: `${analytics.openFlagsCount} open flags • ${analytics.teacherNotes.length} notes`,
      trend: analytics.beCount > 0 ? 'Intervention ↗' : 'Clear ↗',
      trendUp: analytics.beCount === 0,
      tintHex: '#fffbeb',
      strokeHex: '#f59e0b',
      orbRadial: 'radial-gradient(circle at 32% 28%, #fde68a 0%, #fbbf24 42%, #f59e0b 82%, #b45309 100%)',
      orbShadow: '0 10px 24px -4px rgba(245,158,11,0.58), inset 0 2px 4px rgba(255,255,255,0.75), inset 0 -3px 5px rgba(0,0,0,0.2)',
      hoverShadow: 'hover:shadow-[0_12px_34px_rgba(245,158,11,0.18)]',
      wavePath: 'M0,54 Q35,52 72,46 T125,38 T170,28 T200,20',
      icon: <FiAlertTriangle size={21} />,
    },
    {
      id: 'senior-hub',
      href: '/dashboard/exams/analytics-hub',
      value: `${analytics.pathwayStats[1]?.studentCount || 0}/${analytics.pathwayStats[2]?.studentCount || 0}/${analytics.pathwayStats[3]?.studentCount || 0}`,
      label: 'Senior Tracks (S/A/So)',
      sub: `STEM • Arts & Sports • Social Sci`,
      trend: 'Analytics Hub ↗',
      trendUp: true,
      tintHex: '#eef2ff',
      strokeHex: '#4f46e5',
      orbRadial: 'radial-gradient(circle at 32% 28%, #a5b4fc 0%, #6366f1 44%, #4f46e5 82%, #3730a3 100%)',
      orbShadow: '0 10px 24px -4px rgba(79,70,229,0.58), inset 0 2px 4px rgba(255,255,255,0.7), inset 0 -3px 5px rgba(0,0,0,0.22)',
      hoverShadow: 'hover:shadow-[0_12px_34px_rgba(79,70,229,0.18)]',
      wavePath: 'M0,52 Q30,44 65,36 T120,26 T165,20 T200,14',
      icon: <FiTrendingUp size={21} />,
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
      {cards.map((c) => {
        const strokeId = `wave-s-${c.id}`;
        const areaId = `wave-a-${c.id}`;
        return (
          <Link
            key={c.id}
            href={c.href}
            className={`group relative border border-white/95 rounded-[22px] px-4 py-3.5 shadow-[0_4px_24px_rgba(20,50,120,0.06),0_1px_3px_rgba(0,0,0,0.03)] ${c.hoverShadow} hover:-translate-y-0.5 transition-all duration-200 overflow-hidden flex items-center justify-between min-h-[92px]`}
            style={{ background: `linear-gradient(180deg, #ffffff 0%, #ffffff 55%, ${c.tintHex} 100%)` }}
          >
            <div className="flex items-center gap-3.5 relative z-10 min-w-0 pr-2">
              <div
                className="w-[48px] h-[48px] rounded-full flex items-center justify-center text-white shrink-0 transition-transform duration-200 group-hover:scale-105"
                style={{ background: c.orbRadial, boxShadow: c.orbShadow }}
              >
                {c.icon}
              </div>
              <div className="min-w-0">
                <p className="text-[22px] font-black text-slate-800 tracking-tight leading-none truncate">
                  {c.value}
                </p>
                <p className="text-[11px] font-bold text-slate-700 mt-1 truncate">{c.label}</p>
                <p className="text-[9.5px] font-medium text-slate-400 truncate mt-0.5">{c.sub}</p>
              </div>
            </div>

            <div className="absolute top-3 right-3 z-10">
              <span
                className={`inline-flex items-center gap-0.5 text-[9px] font-black px-2 py-0.5 rounded-full border shadow-xs ${
                  c.trendUp
                    ? 'bg-[#d1fae5]/85 text-[#059669] border-[#a7f3d0]'
                    : 'bg-[#ffe4e6]/85 text-[#e11d48] border-[#fecdd3]'
                }`}
              >
                <span className="text-[7px]">{c.trendUp ? '▲' : '▼'}</span> {c.trend}
              </span>
            </div>

            <div className="absolute right-0 bottom-0 w-[55%] h-12 pointer-events-none opacity-85 group-hover:opacity-100 transition-opacity">
              <svg viewBox="0 0 200 60" className="w-full h-full" preserveAspectRatio="none">
                <defs>
                  <linearGradient id={strokeId} x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor={c.strokeHex} stopOpacity="0" />
                    <stop offset="28%" stopColor={c.strokeHex} stopOpacity="0.55" />
                    <stop offset="100%" stopColor={c.strokeHex} stopOpacity="1" />
                  </linearGradient>
                  <linearGradient id={areaId} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={c.strokeHex} stopOpacity="0.22" />
                    <stop offset="100%" stopColor={c.strokeHex} stopOpacity="0.01" />
                  </linearGradient>
                </defs>
                <path d={`${c.wavePath} L200,60 L0,60 Z`} fill={`url(#${areaId})`} />
                <path d={c.wavePath} fill="none" stroke={`url(#${strokeId})`} strokeWidth="2.4" strokeLinecap="round" />
              </svg>
            </div>
          </Link>
        );
      })}
    </div>
  );
}

/* ═════════════════════════════════════════════════════════════════════════════
 * 2. SIDE-BY-SIDE LINEAR PROGRESSION CHARTS + CLICKABLE REAL PAGE LAUNCHERS
 * ═════════════════════════════════════════════════════════════════════════════ */
export function UltraSideBySideInsightsRow({
  analytics,
  selSubjectId,
  ratings,
}: {
  analytics: CbcTrackingAnalytics;
  selSubjectId: string;
  ratings: Record<string, string>;
}) {
  const activeSubj = useMemo(
    () => CBC_SENIOR_DATA.subjects.find((s) => s.id === selSubjectId) || CBC_SENIOR_DATA.subjects[0],
    [selSubjectId]
  );

  // Linear Strand Progression & Regression Slope across Active Subject Strands
  const linearStrandData = useMemo(() => {
    const labels = activeSubj.strands.map((st) => st.code || st.name.slice(0, 12));
    const vals = activeSubj.strands.map((st) => {
      const keys: string[] = [];
      analytics.filteredStudents.forEach((s: any) =>
        st.sub_strands.forEach((ss) =>
          ss.outcomes.forEach((_, i) => keys.push(`${s.id}-${activeSubj.id}-${st.id}-${ss.id}-${i}`))
        )
      );
      const assessed = keys.filter((k) => ratings[k]);
      const eeMe = assessed.filter((k) => ratings[k] === 'EE' || ratings[k] === 'ME').length;
      return assessed.length ? Math.round((eeMe / assessed.length) * 100) : Math.round(analytics.masteryPct || 0);
    });
    const base = vals.length ? vals[0] : 50;
    const end = vals.length > 1 ? vals[vals.length - 1] : base;
    const trend = vals.map((_, i) => Math.round(base + ((end - base) / Math.max(1, vals.length - 1)) * i));

    return {
      labels: labels.length ? labels : ['S1', 'S2', 'S3', 'S4'],
      datasets: [
        {
          label: `${activeSubj.code} Strand EE+ME (%)`,
          data: vals,
          borderColor: '#2563eb',
          backgroundColor: 'rgba(37,99,235,0.14)',
          fill: true,
          tension: 0.35,
          pointRadius: 4,
          borderWidth: 2.5,
        },
        {
          label: 'OLS Linear Trajectory',
          data: trend,
          borderColor: '#10b981',
          borderDash: [5, 4],
          pointRadius: 2,
          tension: 0,
          borderWidth: 2,
        },
        {
          label: 'MoE 75% Target',
          data: labels.map(() => 75),
          borderColor: '#f59e0b',
          borderDash: [2, 3],
          pointRadius: 0,
          borderWidth: 1.5,
        },
      ],
    };
  }, [activeSubj, analytics.filteredStudents, analytics.masteryPct, ratings]);

  // Grade Mastery + BE Linear Overlay
  const gradeLineBarData = useMemo(() => {
    const grades = analytics.gradeDistribution.length
      ? analytics.gradeDistribution
      : [{ label: 'Grade 10', formLevel: 10, students: analytics.totalStudents, masteryPct: analytics.masteryPct, beCount: analytics.beCount }];
    return {
      labels: grades.map((g) => g.label),
      datasets: [
        {
          label: 'Mastery % (EE+ME)',
          data: grades.map((g) => g.masteryPct),
          borderColor: '#7c3aed',
          backgroundColor: 'rgba(124,58,237,0.14)',
          fill: true,
          tension: 0.32,
          borderWidth: 2.5,
          pointRadius: 4,
        },
        {
          label: 'BE Risk Count',
          data: grades.map((g) => g.beCount),
          borderColor: '#e11d48',
          backgroundColor: 'rgba(225,29,72,0.1)',
          tension: 0.25,
          borderWidth: 2,
          pointRadius: 3,
        },
      ],
    };
  }, [analytics.gradeDistribution, analytics.totalStudents, analytics.masteryPct, analytics.beCount]);

  const QUICK_LINKS = [
    { title: 'CBC Marks Entry', sub: 'Enter strand & overall rubrics', href: '/dashboard/exams/cbc-marks', color: '#2563eb' },
    { title: 'KICD Alignment', sub: 'Syllabus & badge audit', href: '/dashboard/curriculum/kicd-alignment', color: '#059669' },
    { title: 'KICD Lesson Plans', sub: 'Weekly delivery planner', href: '/dashboard/curriculum/kicd-lesson-plans', color: '#7c3aed' },
    { title: 'CBC Schemes', sub: 'Term schemes of work', href: '/dashboard/curriculum/cbc-schemes', color: '#0891b2' },
    { title: 'MoH Health & EHR', sub: 'Allergies, immunizations', href: '/dashboard/students/health', color: '#e11d48' },
    { title: 'Sickbay & Clinic', sub: 'Visit triage & referrals', href: '/dashboard/students/clinic', color: '#f43f5e' },
    { title: 'SBA Portfolio Mgr', sub: 'KNEC SBA tasks & uploads', href: '/dashboard/exams/sba-manager', color: '#0d9488' },
    { title: 'KPSEA Grade 6', sub: 'National transition marks', href: '/dashboard/exams/kpsea', color: '#d97706' },
    { title: 'Pathway Engine', sub: 'STEM / Arts / Social tracking', href: '/dashboard/exams/cbc-reports/pathway-engine', color: '#4f46e5' },
    { title: 'BE Risk Register', sub: 'Targeted remediation queue', href: '/dashboard/exams/cbc-reports/be-register', color: '#dc2626' },
    { title: 'Competency Wheel', sub: '7 BECF core skills radar', href: '/dashboard/exams/cbc-reports/competency-wheel', color: '#0284c7' },
    { title: 'CBC Report Cards', sub: 'Official KNEC report cards', href: '/dashboard/exams/cbc-report-cards', color: '#16a34a' },
  ];

  return (
    <div className="space-y-3.5 no-print">
      {/* Side-by-Side Linear Charts + Competencies Mini Radar */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3.5">
        <div className="bg-white/95 rounded-[22px] border border-white/95 p-4 shadow-[0_6px_22px_-8px_rgba(30,58,138,0.1)]">
          <div className="flex items-center justify-between mb-2">
            <div>
              <h4 className="text-xs font-black text-slate-800">{activeSubj.name} — Strand Linear Progression</h4>
              <p className="text-[10px] text-slate-400 font-semibold">OLS Trendline vs MoE 75% Benchmark</p>
            </div>
            <Link href="/dashboard/exams/cbc-reports/grade-progress" className="text-[10px] font-black text-blue-600 hover:underline inline-flex items-center gap-0.5">
              Full View <FiArrowUpRight size={11} />
            </Link>
          </div>
          <div className="h-[190px]">
            <Line
              data={linearStrandData}
              options={{
                maintainAspectRatio: false,
                scales: { y: { min: 0, max: 100, ticks: { font: { size: 9 } } }, x: { ticks: { font: { size: 9 } } } },
                plugins: { legend: { position: 'bottom', labels: { boxWidth: 8, font: { size: 9.5 } } } },
              }}
            />
          </div>
        </div>

        <div className="bg-white/95 rounded-[22px] border border-white/95 p-4 shadow-[0_6px_22px_-8px_rgba(30,58,138,0.1)]">
          <div className="flex items-center justify-between mb-2">
            <div>
              <h4 className="text-xs font-black text-slate-800">Grade 1–12 Mastery & BE Trend Line</h4>
              <p className="text-[10px] text-slate-400 font-semibold">Cross-Grade Linear Performance & BE Watch</p>
            </div>
            <Link href="/dashboard/exams/grade-heatmap" className="text-[10px] font-black text-purple-600 hover:underline inline-flex items-center gap-0.5">
              Heatmap <FiArrowUpRight size={11} />
            </Link>
          </div>
          <div className="h-[190px]">
            <Line
              data={gradeLineBarData}
              options={{
                maintainAspectRatio: false,
                scales: { y: { min: 0, ticks: { font: { size: 9 } } }, x: { ticks: { font: { size: 9 } } } },
                plugins: { legend: { position: 'bottom', labels: { boxWidth: 8, font: { size: 9.5 } } } },
              }}
            />
          </div>
        </div>

        <div className="bg-white/95 rounded-[22px] border border-white/95 p-4 shadow-[0_6px_22px_-8px_rgba(30,58,138,0.1)]">
          <div className="flex items-center justify-between mb-2">
            <div>
              <h4 className="text-xs font-black text-slate-800">KICD 7 Competencies vs 80% BECF</h4>
              <p className="text-[10px] text-slate-400 font-semibold">Multi-Subject Core Competency Wheel</p>
            </div>
            <Link href="/dashboard/exams/cbc-reports/competency-wheel" className="text-[10px] font-black text-emerald-600 hover:underline inline-flex items-center gap-0.5">
              Wheel <FiArrowUpRight size={11} />
            </Link>
          </div>
          <div className="h-[190px]">
            <Radar
              data={{
                labels: analytics.competencies.map((c) => c.shortName),
                datasets: [
                  {
                    label: 'Achieved',
                    data: analytics.competencies.map((c) => c.achievedPct),
                    backgroundColor: 'rgba(16,185,129,0.18)',
                    borderColor: '#059669',
                    borderWidth: 2,
                    pointRadius: 2.5,
                  },
                  {
                    label: 'Target (80%)',
                    data: analytics.competencies.map(() => 80),
                    backgroundColor: 'rgba(37,99,235,0.06)',
                    borderColor: '#2563eb',
                    borderDash: [3, 3],
                    borderWidth: 1.5,
                    pointRadius: 1,
                  },
                ],
              }}
              options={{
                maintainAspectRatio: false,
                scales: { r: { min: 0, max: 100, ticks: { display: false }, pointLabels: { font: { size: 8.5 } } } },
                plugins: { legend: { position: 'bottom', labels: { boxWidth: 8, font: { size: 9.5 } } } },
              }}
            />
          </div>
        </div>
      </div>

      {/* Clickable Real Page Function Launcher Strip (Side-by-Side Micro Cards) */}
      <div className="bg-white/90 rounded-[20px] border border-white p-3 shadow-[0_4px_20px_-8px_rgba(30,58,138,0.08)]">
        <div className="flex items-center justify-between px-1 mb-2">
          <p className="text-[10.5px] font-black uppercase tracking-wider text-slate-600">
            Connected Real APSIMS Curriculum, Health & KNEC Function Modules
          </p>
          <Link href="/dashboard/exams/cbc-reports" className="text-[10.5px] font-black text-blue-600 hover:underline inline-flex items-center gap-1">
            All CBC Reports <FiExternalLink size={11} />
          </Link>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2">
          {QUICK_LINKS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="group rounded-2xl px-3 py-2 border border-slate-200/75 bg-gradient-to-b from-white to-slate-50/70 hover:to-blue-50/60 hover:border-blue-300 hover:-translate-y-0.5 transition-all flex items-center justify-between gap-2 shadow-xs"
            >
              <div className="min-w-0">
                <p className="text-[11px] font-black text-slate-800 group-hover:text-blue-700 truncate">{item.title}</p>
                <p className="text-[9.5px] text-slate-400 font-medium truncate">{item.sub}</p>
              </div>
              <span
                className="w-6 h-6 rounded-full flex items-center justify-center text-white shrink-0 transition-transform group-hover:scale-110"
                style={{ background: item.color }}
              >
                <FiArrowUpRight size={12} />
              </span>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ═════════════════════════════════════════════════════════════════════════════
 * 3. TAB 1 — LO ENTRY MATRIX WITH 10-STUDENT PAGINATION + SIDE-BY-SIDE CHARTS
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
  const [studentPage, setStudentPage] = useState(1);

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

  useEffect(() => {
    setStudentPage(1);
  }, [filteredStudents.length, searchQuery, selSubjectId]);

  const totalPages = Math.max(1, Math.ceil(filteredStudents.length / STUDENT_PAGE_SIZE));
  const safePage = Math.min(studentPage, totalPages);
  const pagedStudents = useMemo(() => {
    const start = (safePage - 1) * STUDENT_PAGE_SIZE;
    return filteredStudents.slice(start, start + STUDENT_PAGE_SIZE);
  }, [filteredStudents, safePage]);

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
    <div className="grid grid-cols-12 gap-4 items-start">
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

          <div className="max-h-[460px] overflow-y-auto divide-y divide-slate-50">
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
                        className={`w-full text-left px-3 py-2 border-b border-slate-50 transition-all hover:bg-blue-50/40 ${
                          isSelected ? 'bg-gradient-to-r from-indigo-50/90 to-blue-50/70' : 'bg-white'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <div
                            className="w-7 h-7 rounded-lg flex items-center justify-center text-[10px] font-black text-white shrink-0 shadow-xs"
                            style={{
                              background: isSelected ? 'linear-gradient(135deg,#2563eb,#4f46e5)' : pw.color,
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
      <div className="col-span-12 lg:col-span-9 space-y-3.5">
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
                    className="w-11 h-11 rounded-2xl flex items-center justify-center text-2xl shrink-0"
                    style={{ background: `linear-gradient(135deg,${pw.color}22,${pw.color}40)` }}
                  >
                    {pw.icon}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h2 className="text-base sm:text-lg font-black text-slate-900 tracking-tight">{selectedSubject.name}</h2>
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

        {/* Controls Bar + 10-Per-Page Pagination */}
        <div className="flex items-center gap-2 flex-wrap">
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
              ['matrix', <FiGrid key="m" size={13} />, 'Matrix (10/pg)'],
              ['cards', <FiList key="c" size={13} />, 'Cards (10/pg)'],
              ['analytics', <FiBarChart2 key="a" size={13} />, 'Strands & Charts'],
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
                <span>{title}</span>
              </button>
            ))}
          </div>
          <button type="button" onClick={expandAll} className="px-3 py-2 text-[11px] font-bold text-blue-700 bg-blue-50 border border-blue-200/80 rounded-xl hover:bg-blue-100 transition">
            Expand All
          </button>
          <button type="button" onClick={collapseAll} className="px-3 py-2 text-[11px] font-bold text-slate-600 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 transition">
            Collapse All
          </button>
        </div>

        {filteredStudents.length > 0 && viewMode !== 'analytics' && (
          <UltraPaginationBar
            totalItems={filteredStudents.length}
            pageSize={STUDENT_PAGE_SIZE}
            currentPage={safePage}
            onPageChange={setStudentPage}
            itemLabel="learners"
          />
        )}

        {filteredStudents.length === 0 && (
          <div className="bg-white rounded-[20px] border border-slate-200 p-8 text-center">
            <p className="text-sm font-black text-slate-700">No active learners match the selected filter scope.</p>
            <p className="text-xs text-slate-500 mt-1">Adjust Grade Level, Stream, or Pathway filters above to display learners.</p>
          </div>
        )}

        {/* VIEW MODE: PAGINATED 10-STUDENT MATRIX */}
        {selectedSubject && viewMode === 'matrix' && pagedStudents.length > 0 && (
          <div className="space-y-3.5">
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
                      {strand.code} • {strand.sub_strands.length} sub-strands • Showing {pagedStudents.length} learners on page {safePage}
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
                                <th className="text-left px-3 py-2 text-[10px] font-black uppercase tracking-wider text-slate-500 sticky left-0 z-10 bg-slate-50 border-b border-slate-200 min-w-[200px]">
                                  Learner ({pagedStudents.length} on pg)
                                </th>
                                {ss.outcomes.map((oc, oIdx) => (
                                  <th key={oIdx} className="text-center px-2 py-2 border-b border-slate-200 min-w-[140px] align-top">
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
                                          title={`Batch fill LO${oIdx + 1} as ${rk} for filtered learners`}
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
                              {pagedStudents.map((student, stIdx) => {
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
                                          style={{ background: `linear-gradient(135deg,hsl(${((stIdx + safePage * 10) * 47) % 360},70%,50%),hsl(${((stIdx + safePage * 10) * 47 + 30) % 360},70%,42%))` }}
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

            <UltraPaginationBar
              totalItems={filteredStudents.length}
              pageSize={STUDENT_PAGE_SIZE}
              currentPage={safePage}
              onPageChange={setStudentPage}
              itemLabel="learners"
            />
          </div>
        )}

        {/* VIEW MODE: PAGINATED 10-STUDENT CARDS */}
        {selectedSubject && viewMode === 'cards' && pagedStudents.length > 0 && (
          <div className="space-y-3.5">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {pagedStudents.map((student, stIdx) => {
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
            <UltraPaginationBar
              totalItems={filteredStudents.length}
              pageSize={STUDENT_PAGE_SIZE}
              currentPage={safePage}
              onPageChange={setStudentPage}
              itemLabel="learners"
            />
          </div>
        )}

        {/* VIEW MODE: STRAND ANALYTICS & CHARTS SIDE BY SIDE */}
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
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="bg-white rounded-[20px] border border-slate-200/80 p-4 space-y-3">
                <h3 className="text-xs font-black uppercase tracking-wider text-slate-700">Strand Mastery Breakdown — {selectedSubject.name}</h3>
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
                        <span className="text-blue-700">{pct}% EE+ME ({filled.length}/{keys.length})</span>
                      </div>
                      <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                        <div className="h-full rounded-full bg-gradient-to-r from-blue-600 to-emerald-500" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
              <div className="bg-white rounded-[20px] border border-slate-200/80 p-4">
                <h3 className="text-xs font-black uppercase tracking-wider text-slate-700 mb-3">{selectedSubject.name} Rubric Doughnut</h3>
                <div className="h-[220px]">
                  <Doughnut
                    data={{
                      labels: ['EE', 'ME', 'AE', 'BE'],
                      datasets: [
                        {
                          data: [progress.eeCount, progress.meCount, progress.aeCount, progress.beCount],
                          backgroundColor: ['#059669', '#2563eb', '#d97706', '#dc2626'],
                          borderWidth: 2,
                          borderColor: '#fff',
                        },
                      ],
                    }}
                    options={{ maintainAspectRatio: false, plugins: { legend: { position: 'right' } } }}
                  />
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

/* ═════════════════════════════════════════════════════════════════════════════
 * 4. TAB 2 — LEARNER 360° CLASS OVERVIEW (10/PAGE PAGINATED + SIDE-BY-SIDE CHARTS)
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
  const [page, setPage] = useState(1);
  const activeSubj = CBC_SENIOR_DATA.subjects.find((s) => s.id === selSubjectId) || CBC_SENIOR_DATA.subjects[0];

  useEffect(() => {
    setPage(1);
  }, [analytics.learnerProfiles.length, selSubjectId]);

  const totalPages = Math.max(1, Math.ceil(analytics.learnerProfiles.length / STUDENT_PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pagedProfiles = useMemo(
    () => analytics.learnerProfiles.slice((safePage - 1) * STUDENT_PAGE_SIZE, safePage * STUDENT_PAGE_SIZE),
    [analytics.learnerProfiles, safePage]
  );

  return (
    <div className="space-y-4">
      <UltraPaginationBar
        totalItems={analytics.learnerProfiles.length}
        pageSize={STUDENT_PAGE_SIZE}
        currentPage={safePage}
        onPageChange={setPage}
        itemLabel="learners"
      />

      <div className="bg-white/95 rounded-[22px] border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between flex-wrap gap-2">
          <div>
            <h3 className="text-sm font-black text-slate-900">
              Learner 360° Class Rubric Matrix & Health Fusion — {activeSubj.name}
            </h3>
            <p className="text-[11px] text-slate-500">Click any learner for full Academic, Attendance, CBC & MoH Clinical Dossier (10 per page)</p>
          </div>
          <Link href="/dashboard/exams/cbc-reports/merit-list" className="text-xs font-bold text-blue-600 hover:underline inline-flex items-center gap-1">
            Open CBC Merit List <FiExternalLink size={12} />
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50/90 text-[10px] font-black uppercase tracking-wider text-slate-500 border-b border-slate-200">
                <th className="text-left px-4 py-2.5 sticky left-0 bg-slate-50 z-10">Learner</th>
                <th className="text-left px-3 py-2.5">Grade / Stream</th>
                <th className="text-left px-3 py-2.5">Pathway</th>
                {activeSubj.strands.map((st) => (
                  <th key={st.id} className="text-center px-2.5 py-2.5 min-w-[90px]" title={st.name}>
                    {st.code}
                  </th>
                ))}
                <th className="text-center px-3 py-2.5">Dominant</th>
                <th className="text-center px-3 py-2.5">EE+ME %</th>
                <th className="text-left px-3 py-2.5">MoH Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {pagedProfiles.map((lp) => (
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

      <UltraPaginationBar
        totalItems={analytics.learnerProfiles.length}
        pageSize={STUDENT_PAGE_SIZE}
        currentPage={safePage}
        onPageChange={setPage}
        itemLabel="learners"
      />
    </div>
  );
}

/* ═════════════════════════════════════════════════════════════════════════════
 * 5. TAB 3 — KICD 7 COMPETENCIES, 8 VALUES, PCIs & PAGINATED ALIGNMENT TABLE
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
  const [subjPage, setSubjPage] = useState(1);
  const SUBJ_PAGE_SIZE = 7;
  const pagedSubjects = useMemo(
    () => analytics.kicdSubjectCoverages.slice((subjPage - 1) * SUBJ_PAGE_SIZE, subjPage * SUBJ_PAGE_SIZE),
    [analytics.kicdSubjectCoverages, subjPage]
  );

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

  const valuesBarData = useMemo(
    () => ({
      labels: analytics.nationalValuesStats.map((nv) => nv.code),
      datasets: [
        {
          label: 'National Values Integration %',
          data: analytics.nationalValuesStats.map((nv) => nv.scorePct),
          borderColor: '#0d9488',
          backgroundColor: 'rgba(13,148,136,0.16)',
          fill: true,
          tension: 0.35,
          borderWidth: 2.5,
        },
      ],
    }),
    [analytics.nationalValuesStats]
  );

  return (
    <div className="space-y-4">
      <div className="bg-white/95 rounded-[20px] border border-slate-200/80 p-4 flex items-center justify-between flex-wrap gap-3">
        <div>
          <h3 className="text-sm font-black text-slate-900">KICD Basic Education Curriculum Framework (BECF) Command Center</h3>
          <p className="text-[11px] text-slate-500">7 Core Competencies • 8 Constitutional Values • 6 PCIs • Real KICD Alignment & Lesson Plans</p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <Link href="/dashboard/curriculum/kicd-alignment" className="px-3 py-1.5 rounded-full bg-blue-50 border border-blue-200 text-xs font-bold text-blue-700 hover:bg-blue-100 inline-flex items-center gap-1">
            Full KICD Alignment <FiExternalLink size={11} />
          </Link>
          <button
            type="button"
            onClick={() => onInspectTable('school_kicd_alignment')}
            className="px-3 py-1.5 rounded-full bg-slate-50 border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-100 inline-flex items-center gap-1.5"
          >
            <FiDatabase size={12} /> Logs Table
          </button>
          <button
            type="button"
            onClick={() => onInspectTable('kicd_lesson_plans')}
            className="px-3 py-1.5 rounded-full bg-slate-50 border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-100 inline-flex items-center gap-1.5"
          >
            <FiBookOpen size={12} /> Plans ({analytics.totalLessonPlans})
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

      {/* Side-by-Side Radar + Linear National Values Trend */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white/95 rounded-[20px] border border-slate-200/80 p-4">
          <h4 className="text-xs font-black uppercase tracking-wider text-slate-600 mb-2">KICD 7 Core Competencies vs 80% BECF Target</h4>
          <div className="h-[260px]">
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
        <div className="bg-white/95 rounded-[20px] border border-slate-200/80 p-4">
          <h4 className="text-xs font-black uppercase tracking-wider text-slate-600 mb-2">8 National Values Linear Integration Curve</h4>
          <div className="h-[260px]">
            <Line
              data={valuesBarData}
              options={{
                maintainAspectRatio: false,
                scales: { y: { min: 0, max: 100 } },
                plugins: { legend: { position: 'bottom', labels: { boxWidth: 10, font: { size: 10 } } } },
              }}
            />
          </div>
        </div>
      </div>

      {/* Competencies Breakdown + PCIs Side-by-Side */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7 bg-white/95 rounded-[20px] border border-slate-200/80 p-4 space-y-2.5">
          <h4 className="text-xs font-black uppercase tracking-wider text-slate-600">Competency Mastery Matrix</h4>
          {analytics.competencies.map((cc, idx) => {
            const def = KICD_CORE_COMPETENCIES[idx];
            return (
              <div key={cc.id} className="p-2.5 rounded-xl bg-slate-50/70 border border-slate-100 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="px-2 py-0.5 rounded-md text-[10px] font-black text-white" style={{ background: cc.color }}>
                      {cc.code}
                    </span>
                    <span className="text-xs font-black text-slate-800 truncate">{cc.name}</span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-[11px] font-black text-slate-900">{cc.achievedPct}%</span>
                    <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${cc.deltaToTarget >= 0 ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-800'}`}>
                      {cc.deltaToTarget >= 0 ? `+${cc.deltaToTarget}%` : `${cc.deltaToTarget}%`}
                    </span>
                  </div>
                </div>
                <div className="h-1.5 bg-slate-200/70 rounded-full overflow-hidden">
                  <div className="h-full rounded-full" style={{ width: `${cc.achievedPct}%`, background: cc.color }} />
                </div>
                <p className="text-[10px] text-slate-500">{def?.kicdRef} • {def?.indicators.join(' · ')}</p>
              </div>
            );
          })}
        </div>

        <div className="lg:col-span-5 bg-white/95 rounded-[20px] border border-slate-200/80 p-4 space-y-2.5">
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

      {/* Paginated 21-Subject KICD Table */}
      <div className="space-y-2.5">
        <UltraPaginationBar
          totalItems={analytics.kicdSubjectCoverages.length}
          pageSize={SUBJ_PAGE_SIZE}
          currentPage={subjPage}
          onPageChange={setSubjPage}
          itemLabel="KICD subjects"
        />
        <div className="bg-white/95 rounded-[20px] border border-slate-200/80 overflow-hidden">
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
                  <th className="text-center px-3 py-2.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {pagedSubjects.map((sc) => (
                  <tr key={sc.subjectCode} className="hover:bg-slate-50/70">
                    <td className="px-4 py-2 font-black text-blue-700">{sc.subjectCode}</td>
                    <td className="px-3 py-2 font-bold text-slate-800">{sc.subjectName}</td>
                    <td className="px-3 py-2"><span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700">{sc.pathway}</span></td>
                    <td className="px-3 py-2 text-center font-bold">{sc.alignmentLogsCount}</td>
                    <td className="px-3 py-2 text-center font-black">{sc.avgCoveragePct}%</td>
                    <td className="px-3 py-2 text-center">{sc.lessonPlansCount}</td>
                    <td className="px-3 py-2 text-center">{sc.schemesCount}</td>
                    <td className="px-3 py-2 text-center font-black">{sc.masteryPct}%</td>
                    <td className="px-3 py-2 text-center">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-black ${sc.kicdCompliant ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}>
                        {sc.kicdCompliant ? 'Compliant' : 'Monitor'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ═════════════════════════════════════════════════════════════════════════════
 * 6. TAB 4 — MoH LEARNER HEALTH, ALLERGY & CLINICAL WELLNESS (PAGINATED 10/PG)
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
  const [allergyPage, setAllergyPage] = useState(1);
  const [visitPage, setVisitPage] = useState(1);

  const studentMap = useMemo(() => {
    const m = new Map<number, LearnerCbcProfile>();
    analytics.learnerProfiles.forEach((l) => m.set(l.studentId, l));
    return m;
  }, [analytics.learnerProfiles]);

  const pagedAllergies = healthAllergies.slice((allergyPage - 1) * STUDENT_PAGE_SIZE, allergyPage * STUDENT_PAGE_SIZE);
  const pagedVisits = clinicVisits.slice((visitPage - 1) * STUDENT_PAGE_SIZE, visitPage * STUDENT_PAGE_SIZE);

  return (
    <div className="space-y-4">
      <div className="bg-white/95 rounded-[20px] border border-slate-200/80 p-4 flex items-center justify-between flex-wrap gap-3">
        <div>
          <h3 className="text-sm font-black text-slate-900">Ministry of Health (MoH) & MoE School Wellness Screening Fusion</h3>
          <p className="text-[11px] text-slate-500">Clinical triage, allergy alerts, EHR records & BE correlation (10 rows per page)</p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <Link href="/dashboard/students/health" className="px-3 py-1.5 rounded-full bg-rose-600 text-white text-xs font-bold inline-flex items-center gap-1">
            Open Full Health Module <FiExternalLink size={11} />
          </Link>
          {(['school_health_records', 'school_health_allergies', 'school_clinic_visits'] as const).map((t) => (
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

      {/* 4 MoH Pillars + MoH Chart Side-by-Side */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-3">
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

        <div className="lg:col-span-5 bg-white/95 rounded-[20px] border border-slate-200/80 p-4">
          <h4 className="text-xs font-black uppercase tracking-wider text-slate-600 mb-2">MoH Wellness Domain Volume</h4>
          <div className="h-[220px]">
            <Bar
              data={{
                labels: analytics.mohPillarStats.map((p) => p.agency),
                datasets: [
                  {
                    label: 'Logged Cases',
                    data: analytics.mohPillarStats.map((p) => p.count),
                    backgroundColor: ['#e11d48', '#d97706', '#059669', '#7c3aed'],
                    borderRadius: 8,
                  },
                ],
              }}
              options={{ maintainAspectRatio: false, plugins: { legend: { display: false } } }}
            />
          </div>
        </div>
      </div>

      {/* Allergies + Clinic Visits Side by Side (10/page) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white/95 rounded-[20px] border border-slate-200/80 overflow-hidden flex flex-col">
          <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
            <h4 className="text-xs font-black uppercase tracking-wider text-rose-700">Active Allergy Registry ({healthAllergies.length})</h4>
            <button type="button" onClick={() => onInspectTable('school_health_allergies')} className="text-[11px] font-bold text-blue-600 hover:underline">
              Inspect All
            </button>
          </div>
          <div className="divide-y divide-slate-100 flex-1">
            {pagedAllergies.length === 0 ? (
              <p className="p-5 text-xs text-slate-400">No allergy flags recorded in school_health_allergies.</p>
            ) : (
              pagedAllergies.map((al, i) => {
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
                        Allergen: <strong className="text-slate-700">{al.allergen || al.allergy_name || 'Unspecified'}</strong> • {al.reaction || al.notes || 'Standard protocol'}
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
          {healthAllergies.length > 0 && (
            <div className="p-2 border-t border-slate-100">
              <UltraPaginationBar
                totalItems={healthAllergies.length}
                pageSize={STUDENT_PAGE_SIZE}
                currentPage={allergyPage}
                onPageChange={setAllergyPage}
                itemLabel="allergies"
              />
            </div>
          )}
        </div>

        <div className="bg-white/95 rounded-[20px] border border-slate-200/80 overflow-hidden flex flex-col">
          <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
            <h4 className="text-xs font-black uppercase tracking-wider text-slate-700">Recent Sickbay & Clinic Triage ({clinicVisits.length})</h4>
            <button type="button" onClick={() => onInspectTable('school_clinic_visits')} className="text-[11px] font-bold text-blue-600 hover:underline">
              Inspect All
            </button>
          </div>
          <div className="divide-y divide-slate-100 flex-1">
            {pagedVisits.length === 0 ? (
              <p className="p-5 text-xs text-slate-400">No clinic visits logged.</p>
            ) : (
              pagedVisits.map((cv, i) => {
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
          {clinicVisits.length > 0 && (
            <div className="p-2 border-t border-slate-100">
              <UltraPaginationBar
                totalItems={clinicVisits.length}
                pageSize={STUDENT_PAGE_SIZE}
                currentPage={visitPage}
                onPageChange={setVisitPage}
                itemLabel="visits"
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ═════════════════════════════════════════════════════════════════════════════
 * 7. TAB 5 — JSS, KPSEA & KNEC SBA PORTFOLIO VAULT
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
              <span className="text-lg font-black text-slate-900">{analytics.tierCounts[tier.band]} learners</span>
            </div>
            <p className="text-sm font-black text-slate-800">{tier.label}</p>
            <p className="text-[11px] text-slate-500 font-semibold">National Assessment: {tier.exam}</p>
          </div>
        ))}
      </div>

      <div className="bg-white/95 rounded-[20px] border border-slate-200/80 p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-black text-slate-900">KNEC SBA, JSS Transition & KPSEA Live Database Connectors</h3>
          <div className="flex gap-2">
            <Link href="/dashboard/exams/sba-manager" className="text-xs font-bold text-blue-600 hover:underline inline-flex items-center gap-1">
              SBA Manager <FiExternalLink size={11} />
            </Link>
            <Link href="/dashboard/exams/kpsea" className="text-xs font-bold text-amber-600 hover:underline inline-flex items-center gap-1">
              KPSEA Console <FiExternalLink size={11} />
            </Link>
          </div>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {[
            { t: 'school_sba_tasks', label: 'SBA Tasks', count: analytics.sbaTasksCount },
            { t: 'school_sba_scores', label: 'SBA Scores', count: analytics.sbaScoresCount },
            { t: 'sba_evidence', label: 'SBA Portfolio Files', count: analytics.sbaEvidenceCount },
            { t: 'jss_learner_profiles', label: 'JSS Profiles', count: analytics.jssProfilesCount },
            { t: 'jss_marks', label: 'JSS Marks', count: analytics.jssMarksCount },
            { t: 'jss_transition_reports', label: 'JSS Transitions', count: analytics.jssTransitionCount },
            { t: 'kpsea_scores', label: 'KPSEA Grade 6', count: analytics.kpseaCount },
            { t: 'cbc_schemes', label: 'CBC Schemes', count: analytics.totalSchemes },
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
 * 8. TAB 6 — BE INTERVENTIONS & TEACHER NOTES (10 LEARNERS / PAGE)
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
  const [page, setPage] = useState(1);

  useEffect(() => {
    setPage(1);
  }, [analytics.beStudentsQueue.length]);

  const totalPages = Math.max(1, Math.ceil(analytics.beStudentsQueue.length / STUDENT_PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pagedQueue = analytics.beStudentsQueue.slice((safePage - 1) * STUDENT_PAGE_SIZE, safePage * STUDENT_PAGE_SIZE);

  return (
    <div className="space-y-4">
      <div className="bg-white/95 rounded-[20px] border border-slate-200/80 p-4 flex items-center justify-between flex-wrap gap-3">
        <div>
          <h3 className="text-sm font-black text-slate-900">BE Remedial Queue, SNE Support & Teacher Field Notes</h3>
          <p className="text-[11px] text-slate-500">Targeted KICD remedial support combining BE rubrics, open flags & MoH alerts (10 per page)</p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <Link href="/dashboard/remedial/academic" className="px-3 py-1.5 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-xs font-bold inline-flex items-center gap-1">
            Remedial Tracker <FiExternalLink size={11} />
          </Link>
          <button
            type="button"
            onClick={() => onOpenFlagModal()}
            className="px-3.5 py-1.5 rounded-full bg-gradient-to-r from-rose-600 to-orange-600 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-sm"
          >
            <FiFlag size={13} /> Flag Learner for Remedial
          </button>
        </div>
      </div>

      {analytics.beStudentsQueue.length > 0 && (
        <UltraPaginationBar
          totalItems={analytics.beStudentsQueue.length}
          pageSize={STUDENT_PAGE_SIZE}
          currentPage={safePage}
          onPageChange={setPage}
          itemLabel="flagged learners"
        />
      )}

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
              {pagedQueue.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-slate-400 font-semibold">
                    No learners currently flagged with BE observations or active intervention alerts.
                  </td>
                </tr>
              ) : (
                pagedQueue.map((lp) => (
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

      {analytics.beStudentsQueue.length > 0 && (
        <UltraPaginationBar
          totalItems={analytics.beStudentsQueue.length}
          pageSize={STUDENT_PAGE_SIZE}
          currentPage={safePage}
          onPageChange={setPage}
          itemLabel="flagged learners"
        />
      )}
    </div>
  );
}

/* ═════════════════════════════════════════════════════════════════════════════
 * 9. TAB 7 — CHART.JS ANALYTICS & PRINT-READY KICD LO REPORT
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

  const linearPathwayData = {
    labels: analytics.pathwayStats.map((p) => p.pathway),
    datasets: [
      {
        label: 'Mastery %',
        data: analytics.pathwayStats.map((p) => p.masteryPct),
        borderColor: '#2563eb',
        backgroundColor: 'rgba(37,99,235,0.14)',
        fill: true,
        tension: 0.35,
      },
      {
        label: 'Student Allocation Count',
        data: analytics.pathwayStats.map((p) => p.studentCount),
        borderColor: '#10b981',
        tension: 0.25,
      },
    ],
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 no-print">
        <div className="bg-white/95 rounded-[20px] border border-slate-200/80 p-4">
          <h4 className="text-xs font-black uppercase tracking-wider text-slate-600 mb-3">KNEC 4-Tier Rubric Distribution</h4>
          <div className="h-[220px]">
            <Doughnut data={doughnutData} options={{ maintainAspectRatio: false, plugins: { legend: { position: 'right' } } }} />
          </div>
        </div>
        <div className="bg-white/95 rounded-[20px] border border-slate-200/80 p-4">
          <h4 className="text-xs font-black uppercase tracking-wider text-slate-600 mb-3">Senior Pathway EE+ME Mastery %</h4>
          <div className="h-[220px]">
            <Bar data={pathwayBarData} options={{ maintainAspectRatio: false, scales: { y: { min: 0, max: 100 } }, plugins: { legend: { display: false } } }} />
          </div>
        </div>
        <div className="bg-white/95 rounded-[20px] border border-slate-200/80 p-4">
          <h4 className="text-xs font-black uppercase tracking-wider text-slate-600 mb-3">Pathway Allocation vs Mastery Line</h4>
          <div className="h-[220px]">
            <Line data={linearPathwayData} options={{ maintainAspectRatio: false, plugins: { legend: { position: 'bottom' } } }} />
          </div>
        </div>
      </div>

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
 * 10. MODALS: LOG KICD ALIGNMENT & FLAG BE LEARNER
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
