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
import { Bar, Doughnut, Line, Radar, Scatter } from 'react-chartjs-2';
import {
  FiActivity,
  FiAlertTriangle,
  FiArrowUpRight,
  FiAward,
  FiBarChart2,
  FiBookOpen,
  FiCompass,
  FiDatabase,
  FiExternalLink,
  FiEye,
  FiFlag,
  FiGrid,
  FiHeart,
  FiLayers,
  FiPlus,
  FiPrinter,
  FiShield,
  FiTarget,
  FiTrendingUp,
  FiUsers,
  FiX,
} from 'react-icons/fi';
import { UltraPaginationBar, STUDENT_PAGE_SIZE } from '@/components/curriculum/cbc-tracking/UltraCbcTrackingUI';
import { RUBRIC, RubricKey } from '@/components/curriculum/cbc-tracking/KicdCurriculumCatalog';
import type { CbcAnalyticsDashboardData } from './CbcAnalyticsDbEngine';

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

export type UltraCbcAnalyticsTab =
  | 'overview'
  | 'learners'
  | 'parity'
  | 'kicd'
  | 'pathways'
  | 'interventions'
  | 'vault';

/* ═════════════════════════════════════════════════════════════════════════════
 * 1. /dashboard-STYLE GLOSSY 3D ORB CLICKABLE CARDS (8 KPI CARDS)
 * ═════════════════════════════════════════════════════════════════════════════ */
export function UltraCbcAnalyticsOrbCards({ data }: { data: CbcAnalyticsDashboardData }) {
  const sbaTotal = data.sbaScoresCount + data.jssMarksCount + data.kpseaCount;

  const cards = [
    {
      id: 'an-roll',
      href: '/dashboard/students',
      value: data.totalStudents,
      label: 'Active CBC Learners',
      sub: `${data.totalObs} fused rubric obs across ${data.classRows.length} classes`,
      trend: 'Students ↗',
      trendUp: true,
      tintHex: '#f0f7ff',
      strokeHex: '#3b82f6',
      orbRadial: 'radial-gradient(circle at 32% 28%, #93c5fd 0%, #3b82f6 42%, #1d4ed8 82%, #1e40af 100%)',
      orbShadow: '0 10px 24px -4px rgba(37,99,235,0.58), inset 0 2px 4px rgba(255,255,255,0.7), inset 0 -3px 5px rgba(0,0,0,0.22)',
      hoverShadow: 'hover:shadow-[0_12px_34px_rgba(37,99,235,0.18)]',
      wavePath: 'M0,52 Q28,48 56,40 T108,28 T156,36 T200,18',
      icon: <FiUsers size={21} />,
    },
    {
      id: 'an-mastery',
      href: '/dashboard/exams/cbc-marks',
      value: `${data.masteryPct}%`,
      label: 'EE + ME Mastery Rate',
      sub: `Mean ${data.meanRubricPts}/4.0 • SD ±${data.statisticalSummary.stdDevPts}`,
      trend: `EE ${data.statisticalSummary.excellenceRatePct}% ↗`,
      trendUp: data.masteryPct >= 65,
      tintHex: '#ecfdf5',
      strokeHex: '#10b981',
      orbRadial: 'radial-gradient(circle at 32% 28%, #6ee7b7 0%, #10b981 44%, #059669 82%, #047857 100%)',
      orbShadow: '0 10px 24px -4px rgba(5,150,105,0.58), inset 0 2px 4px rgba(255,255,255,0.7), inset 0 -3px 5px rgba(0,0,0,0.22)',
      hoverShadow: 'hover:shadow-[0_12px_34px_rgba(5,150,105,0.18)]',
      wavePath: 'M0,50 Q30,44 58,34 T108,26 T156,18 T200,12',
      icon: <FiAward size={21} />,
    },
    {
      id: 'an-comp',
      href: '/dashboard/exams/cbc-marks/competency',
      value: `${data.avgCompetencyPct}%`,
      label: 'KICD 7 Competencies',
      sub: `${data.competencies.filter((c) => c.achievedPct >= 80).length}/7 >= 80% BECF threshold`,
      trend: 'Competency ↗',
      trendUp: data.avgCompetencyPct >= 80,
      tintHex: '#faf5ff',
      strokeHex: '#8b5cf6',
      orbRadial: 'radial-gradient(circle at 32% 28%, #d8b4fe 0%, #a855f7 42%, #7c3aed 82%, #581c87 100%)',
      orbShadow: '0 10px 24px -4px rgba(124,58,237,0.58), inset 0 2px 4px rgba(255,255,255,0.7), inset 0 -3px 5px rgba(0,0,0,0.22)',
      hoverShadow: 'hover:shadow-[0_12px_34px_rgba(124,58,237,0.18)]',
      wavePath: 'M0,54 Q28,40 60,36 T116,24 T162,28 T200,15',
      icon: <FiCompass size={21} />,
    },
    {
      id: 'an-track',
      href: '/dashboard/curriculum/cbc-tracking',
      value: `${data.kicdCoveragePct}%`,
      label: 'KICD LO & Alignment',
      sub: `${data.lessonPlansCount} lesson plans • ${data.schemesCount} schemes`,
      trend: 'LO Matrix ↗',
      trendUp: data.kicdCoveragePct >= 70,
      tintHex: '#f0fdfa',
      strokeHex: '#0d9488',
      orbRadial: 'radial-gradient(circle at 32% 28%, #5eead4 0%, #14b8a6 44%, #0d9488 82%, #115e59 100%)',
      orbShadow: '0 10px 24px -4px rgba(13,148,136,0.58), inset 0 2px 4px rgba(255,255,255,0.7), inset 0 -3px 5px rgba(0,0,0,0.22)',
      hoverShadow: 'hover:shadow-[0_12px_34px_rgba(13,148,136,0.18)]',
      wavePath: 'M0,48 Q35,44 70,32 T125,24 T170,18 T200,12',
      icon: <FiBookOpen size={21} />,
    },
    {
      id: 'an-be',
      href: '/dashboard/exams/cbc-reports/be-register',
      value: data.be,
      label: 'BE Risk & Z-Outliers',
      sub: `${data.statisticalSummary.zOutliersCount} Z<-1.5 outliers • ${data.openFlagsCount} open flags`,
      trend: data.be > 0 ? 'Intervention ↗' : 'Clear ↗',
      trendUp: data.be === 0,
      tintHex: '#fffbeb',
      strokeHex: '#f59e0b',
      orbRadial: 'radial-gradient(circle at 32% 28%, #fde68a 0%, #fbbf24 42%, #f59e0b 82%, #b45309 100%)',
      orbShadow: '0 10px 24px -4px rgba(245,158,11,0.58), inset 0 2px 4px rgba(255,255,255,0.75), inset 0 -3px 5px rgba(0,0,0,0.2)',
      hoverShadow: 'hover:shadow-[0_12px_34px_rgba(245,158,11,0.18)]',
      wavePath: 'M0,54 Q35,50 72,44 T125,36 T170,26 T200,18',
      icon: <FiAlertTriangle size={21} />,
    },
    {
      id: 'an-moh',
      href: '/dashboard/students/health',
      value: data.mohFlaggedLearnersCount,
      label: 'MoH Health & Clinical',
      sub: `${data.mohAllergiesCount} allergies • ${data.mohClinicVisitsCount} clinic visits`,
      trend: 'MoH Wellness ↗',
      trendUp: data.mohFlaggedLearnersCount === 0,
      tintHex: '#fff1f2',
      strokeHex: '#e11d48',
      orbRadial: 'radial-gradient(circle at 32% 28%, #fda4af 0%, #f43f5e 44%, #e11d48 82%, #9f1239 100%)',
      orbShadow: '0 10px 24px -4px rgba(225,29,72,0.55), inset 0 2px 4px rgba(255,255,255,0.7), inset 0 -3px 5px rgba(0,0,0,0.22)',
      hoverShadow: 'hover:shadow-[0_12px_34px_rgba(225,29,72,0.16)]',
      wavePath: 'M0,46 Q30,48 65,36 T115,40 T165,24 T200,26',
      icon: <FiHeart size={21} />,
    },
    {
      id: 'an-sba',
      href: '/dashboard/exams/sba-manager',
      value: sbaTotal,
      label: 'KNEC SBA / KPSEA / JSS',
      sub: `${data.sbaTasksCount} tasks • ${data.sbaEvidenceCount} artifacts • ${data.kpseaCount} KPSEA`,
      trend: 'Portfolio ↗',
      trendUp: sbaTotal > 0,
      tintHex: '#ecfeff',
      strokeHex: '#0891b2',
      orbRadial: 'radial-gradient(circle at 32% 28%, #67e8f9 0%, #06b6d4 44%, #0891b2 82%, #155e75 100%)',
      orbShadow: '0 10px 24px -4px rgba(8,145,178,0.55), inset 0 2px 4px rgba(255,255,255,0.7), inset 0 -3px 5px rgba(0,0,0,0.22)',
      hoverShadow: 'hover:shadow-[0_12px_34px_rgba(8,145,178,0.16)]',
      wavePath: 'M0,50 Q35,38 75,34 T130,22 T175,18 T200,14',
      icon: <FiLayers size={21} />,
    },
    {
      id: 'an-pathway',
      href: '/dashboard/exams/cbc-reports/pathway-engine',
      value: `r=${data.statisticalSummary.pearsonAttMastery}`,
      label: 'Attend × Mastery & Pathways',
      sub: `OLS Slope ${data.statisticalSummary.olsSlope >= 0 ? '+' : ''}${data.statisticalSummary.olsSlope}% • ${data.teacherParityRows.length} teachers`,
      trend: 'Pathway Engine ↗',
      trendUp: data.statisticalSummary.olsSlope >= 0,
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
        const strokeId = `an-wave-s-${c.id}`;
        const areaId = `an-wave-a-${c.id}`;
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
                <p className="text-[22px] font-black text-slate-800 tracking-tight leading-none truncate">{c.value}</p>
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
 * 2. ALWAYS-VISIBLE SIDE-BY-SIDE LINEAR / SCATTER / RADAR + MODULE LAUNCHERS
 * ═════════════════════════════════════════════════════════════════════════════ */
export function UltraAnalyticsTelemetryStrip({ data }: { data: CbcAnalyticsDashboardData }) {
  const linearClassTrend = useMemo(() => {
    const pts = data.classRows.length
      ? data.classRows
      : [{ formName: 'Grade 10', masteryPct: data.masteryPct, meanPts: data.meanRubricPts }];
    const y0 = pts[0]?.masteryPct || 0;
    const yEnd = y0 + data.statisticalSummary.olsSlope * Math.max(0, pts.length - 1);
    return {
      labels: pts.map((p) => p.formName),
      datasets: [
        {
          label: 'Class EE+ME Mastery (%)',
          data: pts.map((p) => p.masteryPct),
          borderColor: '#2563eb',
          backgroundColor: 'rgba(37,99,235,0.14)',
          fill: true,
          tension: 0.35,
          borderWidth: 2.5,
          pointRadius: 4,
        },
        {
          label: `OLS Slope (${data.statisticalSummary.olsSlope >= 0 ? '+' : ''}${data.statisticalSummary.olsSlope}%)`,
          data: pts.map((_, i) => Math.round(y0 + ((yEnd - y0) / Math.max(1, pts.length - 1)) * i)),
          borderColor: '#10b981',
          borderDash: [5, 4],
          borderWidth: 2,
          pointRadius: 2,
        },
        {
          label: 'MoE 75% Benchmark',
          data: pts.map(() => 75),
          borderColor: '#f59e0b',
          borderDash: [2, 3],
          borderWidth: 1.5,
          pointRadius: 0,
        },
      ],
    };
  }, [data]);

  const scatterData = useMemo(
    () => ({
      datasets: [
        {
          label: `Learners (r = ${data.statisticalSummary.pearsonAttMastery})`,
          data: data.attendanceScatter.map((p) => ({ x: p.x, y: p.y })),
          backgroundColor: data.attendanceScatter.map((p) =>
            p.rubric === 'EE' ? '#059669' : p.rubric === 'ME' ? '#2563eb' : p.rubric === 'AE' ? '#d97706' : '#dc2626'
          ),
          pointRadius: 5,
          pointHoverRadius: 7,
        },
      ],
    }),
    [data]
  );

  const MODULE_LAUNCHERS = [
    { title: 'LO Matrix Entry', sub: 'Grade strands & outcomes', href: '/dashboard/curriculum/cbc-tracking', color: '#2563eb' },
    { title: 'CBC Marks Entry', sub: 'Strand & term rubrics', href: '/dashboard/exams/cbc-marks', color: '#059669' },
    { title: 'CBC Report Cards', sub: 'Print KNEC reports', href: '/dashboard/exams/cbc-report-cards', color: '#4f46e5' },
    { title: 'CBC Merit List', sub: 'Ranked school merit', href: '/dashboard/exams/cbc-reports/merit-list', color: '#0891b2' },
    { title: 'Pathway Engine', sub: 'STEM / Arts / Social', href: '/dashboard/exams/cbc-reports/pathway-engine', color: '#7c3aed' },
    { title: 'BE Risk Register', sub: 'Flagged BE intervention', href: '/dashboard/exams/cbc-reports/be-register', color: '#dc2626' },
    { title: 'Competency Wheel', sub: '7 BECF core skills', href: '/dashboard/exams/cbc-reports/competency-wheel', color: '#0d9488' },
    { title: 'SBA Manager', sub: 'KNEC SBA tasks', href: '/dashboard/exams/sba-manager', color: '#d97706' },
    { title: 'KPSEA Grade 6', sub: 'Transition records', href: '/dashboard/exams/kpsea', color: '#ea580c' },
    { title: 'KICD Alignment', sub: 'Curriculum badges', href: '/dashboard/curriculum/kicd-alignment', color: '#16a34a' },
    { title: 'Teacher Parity', sub: 'Staff correlation lab', href: '/dashboard/exams/cbc-reports/teacher-effectiveness', color: '#9333ea' },
    { title: 'MoH Health & EHR', sub: 'Allergies & clinic', href: '/dashboard/students/health', color: '#e11d48' },
  ];

  return (
    <div className="space-y-3.5 no-print">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3.5">
        <div className="bg-white/95 rounded-[22px] border border-white p-4 shadow-[0_6px_22px_-8px_rgba(30,58,138,0.1)]">
          <div className="flex items-center justify-between mb-2">
            <div>
              <h4 className="text-xs font-black text-slate-800">Class Linear Progression & OLS Regression</h4>
              <p className="text-[10px] text-slate-400 font-semibold">Inter-Class Range: {data.statisticalSummary.interClassRange}%</p>
            </div>
            <Link href="/dashboard/exams/term-trend" className="text-[10px] font-black text-blue-600 hover:underline inline-flex items-center gap-0.5">
              Trends <FiArrowUpRight size={11} />
            </Link>
          </div>
          <div className="h-[195px]">
            <Line
              data={linearClassTrend}
              options={{
                maintainAspectRatio: false,
                scales: { y: { min: 0, max: 100, ticks: { font: { size: 9 } } }, x: { ticks: { font: { size: 9 } } } },
                plugins: { legend: { position: 'bottom', labels: { boxWidth: 8, font: { size: 9.5 } } } },
              }}
            />
          </div>
        </div>

        <div className="bg-white/95 rounded-[22px] border border-white p-4 shadow-[0_6px_22px_-8px_rgba(30,58,138,0.1)]">
          <div className="flex items-center justify-between mb-2">
            <div>
              <h4 className="text-xs font-black text-slate-800">Attendance % vs Mean Rubric Index Scatter</h4>
              <p className="text-[10px] text-slate-400 font-semibold">Pearson Correlation r = {data.statisticalSummary.pearsonAttMastery}</p>
            </div>
            <Link href="/dashboard/exams/cbc-reports/learning-dna" className="text-[10px] font-black text-purple-600 hover:underline inline-flex items-center gap-0.5">
              Learning DNA <FiArrowUpRight size={11} />
            </Link>
          </div>
          <div className="h-[195px]">
            <Scatter
              data={scatterData}
              options={{
                maintainAspectRatio: false,
                scales: {
                  x: { title: { display: true, text: 'Attendance %', font: { size: 9 } }, min: 0, max: 105 },
                  y: { title: { display: true, text: 'Rubric (1-4)', font: { size: 9 } }, min: 0.5, max: 4.2 },
                },
                plugins: { legend: { position: 'bottom', labels: { boxWidth: 8, font: { size: 9.5 } } } },
              }}
            />
          </div>
        </div>

        <div className="bg-white/95 rounded-[22px] border border-white p-4 shadow-[0_6px_22px_-8px_rgba(30,58,138,0.1)]">
          <div className="flex items-center justify-between mb-2">
            <div>
              <h4 className="text-xs font-black text-slate-800">KICD 7 Core Competencies Radar</h4>
              <p className="text-[10px] text-slate-400 font-semibold">Avg {data.avgCompetencyPct}% vs 80% BECF Benchmark</p>
            </div>
            <Link href="/dashboard/exams/cbc-reports/competency-wheel" className="text-[10px] font-black text-emerald-600 hover:underline inline-flex items-center gap-0.5">
              Full Wheel <FiArrowUpRight size={11} />
            </Link>
          </div>
          <div className="h-[195px]">
            <Radar
              data={{
                labels: data.competencies.map((c) => c.shortName),
                datasets: [
                  {
                    label: 'Achieved',
                    data: data.competencies.map((c) => c.achievedPct),
                    backgroundColor: 'rgba(16,185,129,0.18)',
                    borderColor: '#059669',
                    borderWidth: 2,
                  },
                  {
                    label: 'BECF 80%',
                    data: data.competencies.map(() => 80),
                    backgroundColor: 'rgba(37,99,235,0.06)',
                    borderColor: '#2563eb',
                    borderDash: [3, 3],
                    borderWidth: 1.5,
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

      {/* 12 Clickable Sub-Module Launch Cards */}
      <div className="bg-white/90 rounded-[20px] border border-white p-3 shadow-[0_4px_20px_-8px_rgba(30,58,138,0.08)]">
        <div className="flex items-center justify-between px-1 mb-2">
          <p className="text-[10.5px] font-black uppercase tracking-wider text-slate-600">
            Real APSIMS CBC Sub-Modules & Analytics Workbenches (Direct Page Links)
          </p>
          <Link href="/dashboard/exams/cbc-reports" className="text-[10.5px] font-black text-blue-600 hover:underline inline-flex items-center gap-1">
            All 20+ CBC Report Pages <FiExternalLink size={11} />
          </Link>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2">
          {MODULE_LAUNCHERS.map((m) => (
            <Link
              key={m.href}
              href={m.href}
              className="group rounded-2xl px-3 py-2 border border-slate-200/75 bg-gradient-to-b from-white to-slate-50/70 hover:to-blue-50/60 hover:border-blue-300 hover:-translate-y-0.5 transition-all flex items-center justify-between gap-2 shadow-xs"
            >
              <div className="min-w-0">
                <p className="text-[11px] font-black text-slate-800 group-hover:text-blue-700 truncate">{m.title}</p>
                <p className="text-[9.5px] text-slate-400 font-medium truncate">{m.sub}</p>
              </div>
              <span
                className="w-6 h-6 rounded-full flex items-center justify-center text-white shrink-0 transition-transform group-hover:scale-110"
                style={{ background: m.color }}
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
 * 2B. ASYMMETRIC BENTO BI COCKPIT (5-COL 2x2 ORBS + 7-COL SWITCHABLE CHART)
 * ═════════════════════════════════════════════════════════════════════════════ */
export function UltraAnalyticsBentoCockpit({ data }: { data: CbcAnalyticsDashboardData }) {
  const [chartMode, setChartMode] = useState<'ols' | 'scatter' | 'radar' | 'stacked'>('ols');

  const bentoOrbs = [
    {
      href: '/dashboard/exams/cbc-marks',
      val: `${data.masteryPct}%`,
      label: 'EE + ME Mastery Rate',
      sub: `Mean ${data.meanRubricPts}/4.0 • SD ±${data.statisticalSummary.stdDevPts}`,
      tint: '#ecfdf5',
      orb: 'radial-gradient(circle at 32% 28%, #6ee7b7 0%, #10b981 44%, #059669 82%, #047857 100%)',
      shadow: '0 8px 20px -4px rgba(5,150,105,0.55)',
      icon: <FiAward size={19} />,
    },
    {
      href: '/dashboard/exams/cbc-reports/learning-dna',
      val: `r = ${data.statisticalSummary.pearsonAttMastery}`,
      label: 'Attendance × Mastery',
      sub: `OLS Slope ${data.statisticalSummary.olsSlope >= 0 ? '+' : ''}${data.statisticalSummary.olsSlope}%`,
      tint: '#eef2ff',
      orb: 'radial-gradient(circle at 32% 28%, #a5b4fc 0%, #6366f1 44%, #4f46e5 82%, #3730a3 100%)',
      shadow: '0 8px 20px -4px rgba(79,70,229,0.55)',
      icon: <FiTrendingUp size={19} />,
    },
    {
      href: '/dashboard/exams/cbc-reports/be-register',
      val: data.be,
      label: 'BE & Z-Score Risk',
      sub: `${data.statisticalSummary.zOutliersCount} Z<-1.5 • ${data.openFlagsCount} flags`,
      tint: '#fff1f2',
      orb: 'radial-gradient(circle at 32% 28%, #fda4af 0%, #f43f5e 44%, #e11d48 82%, #9f1239 100%)',
      shadow: '0 8px 20px -4px rgba(225,29,72,0.5)',
      icon: <FiAlertTriangle size={19} />,
    },
    {
      href: '/dashboard/students/health',
      val: `${data.teacherParityRows.length} / ${data.mohFlaggedLearnersCount}`,
      label: 'Teachers & MoH Watch',
      sub: `${data.mohAllergiesCount} allergies • ${data.mohClinicVisitsCount} visits`,
      tint: '#fffbeb',
      orb: 'radial-gradient(circle at 32% 28%, #fde68a 0%, #fbbf24 42%, #f59e0b 82%, #b45309 100%)',
      shadow: '0 8px 20px -4px rgba(245,158,11,0.52)',
      icon: <FiHeart size={19} />,
    },
  ];

  const classPts = data.classRows.length
    ? data.classRows
    : [{ formName: 'Grade 10', masteryPct: data.masteryPct, ee: data.ee, me: data.me, ae: data.ae, be: data.be }];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 no-print items-stretch">
      <div className="lg:col-span-5 grid grid-cols-2 gap-2.5">
        {bentoOrbs.map((b) => (
          <Link
            key={b.label}
            href={b.href}
            className="group relative rounded-[20px] border border-white/95 p-3.5 shadow-[0_4px_18px_rgba(20,50,120,0.06)] hover:-translate-y-0.5 hover:shadow-md transition-all flex flex-col justify-between overflow-hidden"
            style={{ background: `linear-gradient(180deg,#ffffff 0%,#ffffff 55%,${b.tint} 100%)` }}
          >
            <div className="flex items-center justify-between gap-2">
              <div
                className="w-10 h-10 rounded-full flex items-center justify-center text-white shrink-0 transition-transform group-hover:scale-105"
                style={{ background: b.orb, boxShadow: b.shadow }}
              >
                {b.icon}
              </div>
              <FiArrowUpRight size={14} className="text-slate-400 group-hover:text-blue-600" />
            </div>
            <div className="mt-2.5">
              <p className="text-xl font-black text-slate-900 leading-none tabular-nums">{b.val}</p>
              <p className="text-[11px] font-bold text-slate-700 mt-1 truncate">{b.label}</p>
              <p className="text-[9.5px] text-slate-400 truncate mt-0.5">{b.sub}</p>
            </div>
          </Link>
        ))}
      </div>

      <div className="lg:col-span-7 bg-white/95 rounded-[22px] border border-white p-4 shadow-[0_6px_22px_-8px_rgba(30,58,138,0.1)] flex flex-col justify-between">
        <div className="flex items-center justify-between gap-2 flex-wrap mb-2">
          <div>
            <h3 className="text-xs sm:text-sm font-black text-slate-900">Psychometric Observatory</h3>
            <p className="text-[10.5px] text-slate-400 font-semibold">Switch statistical model inline across {data.totalObs} fused rubric records</p>
          </div>
          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
            {([
              ['ols', 'OLS Linear'],
              ['scatter', 'Attend Scatter'],
              ['radar', '7 Skills Radar'],
              ['stacked', 'Class Bars'],
            ] as const).map(([m, lbl]) => (
              <button
                type="button"
                key={m}
                onClick={() => setChartMode(m)}
                className={`px-2.5 py-1 rounded-lg text-[10.5px] font-bold transition ${
                  chartMode === m ? 'bg-indigo-600 text-white shadow-xs' : 'text-slate-600 hover:bg-white'
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>
        </div>

        <div className="h-[205px]">
          {chartMode === 'ols' && (
            <Line
              data={{
                labels: classPts.map((p) => p.formName),
                datasets: [
                  { label: 'Class Mastery %', data: classPts.map((p) => p.masteryPct), borderColor: '#2563eb', backgroundColor: 'rgba(37,99,235,0.14)', fill: true, tension: 0.35 },
                  { label: 'MoE 75% Benchmark', data: classPts.map(() => 75), borderColor: '#10b981', borderDash: [4, 4], pointRadius: 0 },
                ],
              }}
              options={{ maintainAspectRatio: false, scales: { y: { min: 0, max: 100 } }, plugins: { legend: { position: 'bottom', labels: { boxWidth: 8, font: { size: 9.5 } } } } }}
            />
          )}
          {chartMode === 'scatter' && (
            <Scatter
              data={{
                datasets: [
                  {
                    label: `Learners (r = ${data.statisticalSummary.pearsonAttMastery})`,
                    data: data.attendanceScatter.map((p) => ({ x: p.x, y: p.y })),
                    backgroundColor: '#4f46e5',
                    pointRadius: 5,
                  },
                ],
              }}
              options={{ maintainAspectRatio: false, scales: { x: { min: 0, max: 105 }, y: { min: 0.5, max: 4.2 } }, plugins: { legend: { position: 'bottom' } } }}
            />
          )}
          {chartMode === 'radar' && (
            <Radar
              data={{
                labels: data.competencies.map((c) => c.shortName),
                datasets: [
                  { label: 'Achieved %', data: data.competencies.map((c) => c.achievedPct), backgroundColor: 'rgba(16,185,129,0.18)', borderColor: '#059669' },
                  { label: 'BECF 80%', data: data.competencies.map(() => 80), borderColor: '#2563eb', borderDash: [3, 3] },
                ],
              }}
              options={{ maintainAspectRatio: false, scales: { r: { min: 0, max: 100, ticks: { display: false } } }, plugins: { legend: { position: 'bottom' } } }}
            />
          )}
          {chartMode === 'stacked' && (
            <Bar
              data={{
                labels: classPts.map((c) => c.formName),
                datasets: [
                  { label: 'EE', data: classPts.map((c) => c.ee), backgroundColor: '#059669' },
                  { label: 'ME', data: classPts.map((c) => c.me), backgroundColor: '#2563eb' },
                  { label: 'AE', data: classPts.map((c) => c.ae), backgroundColor: '#f59e0b' },
                  { label: 'BE', data: classPts.map((c) => c.be), backgroundColor: '#dc2626' },
                ],
              }}
              options={{ maintainAspectRatio: false, scales: { x: { stacked: true }, y: { stacked: true } }, plugins: { legend: { position: 'bottom' } } }}
            />
          )}
        </div>
      </div>
    </div>
  );
}

/* ═════════════════════════════════════════════════════════════════════════════
 * 3. TAB 1 — EXECUTIVE OVERVIEW, STATISTICAL SPREAD & LEARNING AREA HEATMAP
 * ═════════════════════════════════════════════════════════════════════════════ */
export function UltraAnalyticsOverviewTab({ data }: { data: CbcAnalyticsDashboardData }) {
  const doughnutData = {
    labels: ['EE (Exceeding)', 'ME (Meeting)', 'AE (Approaching)', 'BE (Below)'],
    datasets: [
      {
        data: [data.ee, data.me, data.ae, data.be],
        backgroundColor: ['#059669', '#2563eb', '#d97706', '#dc2626'],
        borderWidth: 2,
        borderColor: '#fff',
      },
    ],
  };

  const classStackedData = {
    labels: data.classRows.map((c) => c.formName),
    datasets: [
      { label: 'EE', data: data.classRows.map((c) => c.ee), backgroundColor: '#059669' },
      { label: 'ME', data: data.classRows.map((c) => c.me), backgroundColor: '#2563eb' },
      { label: 'AE', data: data.classRows.map((c) => c.ae), backgroundColor: '#f59e0b' },
      { label: 'BE', data: data.classRows.map((c) => c.be), backgroundColor: '#dc2626' },
    ],
  };

  const laLineData = {
    labels: data.learningAreaRows.map((l) => l.area),
    datasets: [
      {
        label: 'EE + ME Mastery (%)',
        data: data.learningAreaRows.map((l) => l.masteryPct),
        borderColor: '#4f46e5',
        backgroundColor: 'rgba(79,70,229,0.14)',
        fill: true,
        tension: 0.3,
        borderWidth: 2.5,
      },
    ],
  };

  return (
    <div className="space-y-4">
      {/* Psychometric & Statistical Metrics Row */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
        {[
          { k: 'Mean Rubric Index', v: `${data.meanRubricPts} / 4.0`, c: '#2563eb' },
          { k: 'Std Deviation (σ)', v: `±${data.statisticalSummary.stdDevPts}`, c: '#7c3aed' },
          { k: 'OLS Mastery Slope', v: `${data.statisticalSummary.olsSlope >= 0 ? '+' : ''}${data.statisticalSummary.olsSlope}%`, c: '#059669' },
          { k: 'Excellence (EE%)', v: `${data.statisticalSummary.excellenceRatePct}%`, c: '#0d9488' },
          { k: 'Inter-Class Spread', v: `${data.statisticalSummary.interClassRange}%`, c: '#d97706' },
          { k: 'Z < -1.5 Risk Outliers', v: data.statisticalSummary.zOutliersCount, c: '#dc2626' },
        ].map((st) => (
          <div key={st.k} className="bg-white/95 rounded-2xl border border-slate-200/80 px-3.5 py-2.5">
            <p className="text-[10px] font-black uppercase tracking-wider text-slate-400">{st.k}</p>
            <p className="text-lg font-black mt-0.5 tabular-nums" style={{ color: st.c }}>{st.v}</p>
          </div>
        ))}
      </div>

      {/* 3 Side-by-Side Overview Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="bg-white/95 rounded-[20px] border border-slate-200/80 p-4">
          <h4 className="text-xs font-black uppercase tracking-wider text-slate-600 mb-2">School-Wide 4-Tier Distribution</h4>
          <div className="h-[220px]">
            <Doughnut data={doughnutData} options={{ maintainAspectRatio: false, cutout: '62%', plugins: { legend: { position: 'right' } } }} />
          </div>
        </div>
        <div className="bg-white/95 rounded-[20px] border border-slate-200/80 p-4">
          <h4 className="text-xs font-black uppercase tracking-wider text-slate-600 mb-2">Class Stacked Rubric Volume</h4>
          <div className="h-[220px]">
            <Bar data={classStackedData} options={{ maintainAspectRatio: false, scales: { x: { stacked: true }, y: { stacked: true } } }} />
          </div>
        </div>
        <div className="bg-white/95 rounded-[20px] border border-slate-200/80 p-4">
          <h4 className="text-xs font-black uppercase tracking-wider text-slate-600 mb-2">MoE Learning Area Mastery Line</h4>
          <div className="h-[220px]">
            <Line data={laLineData} options={{ maintainAspectRatio: false, scales: { y: { min: 0, max: 100 } } }} />
          </div>
        </div>
      </div>

      {/* Learning Area x Form Competency Heatmap */}
      <div className="bg-white/95 rounded-[22px] border border-slate-200/80 overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between flex-wrap gap-2">
          <div>
            <h3 className="text-sm font-black text-slate-900">Kenya MoE Learning Area × Grade Competency Heatmap</h3>
            <p className="text-[11px] text-slate-500">Fusing all 6 CBC/JSS rubric tables across every active grade cohort</p>
          </div>
          <Link href="/dashboard/exams/grade-heatmap" className="text-xs font-bold text-blue-600 hover:underline inline-flex items-center gap-1">
            Open Full Heatmap <FiExternalLink size={11} />
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="bg-slate-50 text-[10px] font-black uppercase tracking-wider text-slate-500 border-b border-slate-200">
                <th className="text-left px-4 py-2.5 sticky left-0 bg-slate-50">Grade / Form</th>
                {data.learningAreaRows.map((la) => (
                  <th key={la.area} className="text-center px-3 py-2.5">{la.icon} {la.area}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.learningAreaHeatmap.map((row) => (
                <tr key={row.formName}>
                  <td className="px-4 py-2.5 font-black text-slate-800 sticky left-0 bg-white">{row.formName}</td>
                  {row.areaCells.map((cell) => (
                    <td key={cell.area} className="px-2 py-2 text-center">
                      {cell.obs > 0 && cell.dominant !== 'N/A' ? (
                        <div
                          className="rounded-xl px-2 py-1 border font-black text-[10.5px]"
                          style={{
                            background: RUBRIC[cell.dominant].bg,
                            color: RUBRIC[cell.dominant].color,
                            borderColor: RUBRIC[cell.dominant].border,
                          }}
                        >
                          {cell.dominant} • {cell.masteryPct}% <span className="font-normal opacity-75">({cell.obs})</span>
                        </div>
                      ) : (
                        <span className="text-slate-300 text-[10px]">—</span>
                      )}
                    </td>
                  ))}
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
 * 4. TAB 2 — LEARNER 360° PERFORMANCE ROSTER (10 LEARNERS / PAGE)
 * ═════════════════════════════════════════════════════════════════════════════ */
export function UltraAnalyticsLearnerRosterTab({
  data,
  onOpenStudent,
}: {
  data: CbcAnalyticsDashboardData;
  onOpenStudent: (student: any) => void;
}) {
  const [page, setPage] = useState(1);
  const [sortBy, setSortBy] = useState<'mastery' | 'meanPts' | 'be' | 'name'>('mastery');

  const sortedRows = useMemo(() => {
    const arr = [...data.learnerRows];
    if (sortBy === 'mastery') arr.sort((a, b) => b.masteryPct - a.masteryPct || b.meanPts - a.meanPts);
    else if (sortBy === 'meanPts') arr.sort((a, b) => b.meanPts - a.meanPts);
    else if (sortBy === 'be') arr.sort((a, b) => b.be - a.be || a.masteryPct - b.masteryPct);
    else arr.sort((a, b) => a.fullName.localeCompare(b.fullName));
    return arr;
  }, [data.learnerRows, sortBy]);

  useEffect(() => {
    setPage(1);
  }, [sortedRows.length, sortBy]);

  const totalPages = Math.max(1, Math.ceil(sortedRows.length / STUDENT_PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pagedRows = sortedRows.slice((safePage - 1) * STUDENT_PAGE_SIZE, safePage * STUDENT_PAGE_SIZE);

  return (
    <div className="space-y-3.5">
      <div className="flex items-center justify-between flex-wrap gap-2 bg-white/95 rounded-2xl border border-slate-200/80 px-4 py-2.5">
        <div>
          <h3 className="text-sm font-black text-slate-900">Learner 360° Multi-Dimensional CBC Performance Roster</h3>
          <p className="text-[11px] text-slate-500">Click any learner to open full Academic, Attendance, SBA & MoH Clinical Dossier (10 per page)</p>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="text-[10.5px] font-bold text-slate-500">Sort by:</span>
          {([
            ['mastery', 'Mastery %'],
            ['meanPts', 'Mean Index'],
            ['be', 'Highest BE Risk'],
            ['name', 'A–Z'],
          ] as const).map(([k, lbl]) => (
            <button
              type="button"
              key={k}
              onClick={() => setSortBy(k)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition ${
                sortBy === k ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {lbl}
            </button>
          ))}
        </div>
      </div>

      <UltraPaginationBar
        totalItems={sortedRows.length}
        pageSize={STUDENT_PAGE_SIZE}
        currentPage={safePage}
        onPageChange={setPage}
        itemLabel="learners"
      />

      <div className="bg-white/95 rounded-[20px] border border-slate-200/80 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="bg-slate-50 text-[10px] font-black uppercase tracking-wider text-slate-500 border-b border-slate-200">
                <th className="text-left px-4 py-2.5 sticky left-0 bg-slate-50">Learner</th>
                <th className="text-left px-3 py-2.5">Grade / Stream</th>
                <th className="text-left px-3 py-2.5">Pathway</th>
                <th className="text-center px-2.5 py-2.5">Dom.</th>
                <th className="text-center px-2.5 py-2.5">EE/ME/AE/BE</th>
                <th className="text-center px-2.5 py-2.5">Mean / 4</th>
                <th className="text-center px-2.5 py-2.5">EE+ME %</th>
                <th className="text-center px-2.5 py-2.5">SBA / Attend</th>
                <th className="text-left px-3 py-2.5">MoH Health</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {pagedRows.map((lr) => (
                <tr key={lr.studentId} className="hover:bg-blue-50/35 transition-colors">
                  <td className="px-4 py-2.5 sticky left-0 bg-white">
                    <button type="button" onClick={() => onOpenStudent(lr.rawStudent)} className="text-left group">
                      <p className="font-bold text-slate-800 group-hover:text-blue-700">{lr.fullName}</p>
                      <p className="text-[10px] text-slate-400">{lr.admissionNumber}</p>
                    </button>
                  </td>
                  <td className="px-3 py-2.5 text-slate-600 font-semibold">{lr.formName} ({lr.streamName})</td>
                  <td className="px-3 py-2.5">
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-sky-50 text-sky-700">{lr.pathway}</span>
                  </td>
                  <td className="px-2.5 py-2.5 text-center font-black">
                    {lr.dominantRubric !== 'N/A' ? (
                      <span
                        className="px-2 py-0.5 rounded-md border text-[10px]"
                        style={{
                          background: RUBRIC[lr.dominantRubric].bg,
                          color: RUBRIC[lr.dominantRubric].color,
                          borderColor: RUBRIC[lr.dominantRubric].border,
                        }}
                      >
                        {lr.dominantRubric}
                      </span>
                    ) : (
                      '—'
                    )}
                  </td>
                  <td className="px-2.5 py-2.5 text-center font-bold text-[10.5px]">
                    <span className="text-emerald-700">{lr.ee}</span> / <span className="text-blue-700">{lr.me}</span> /{' '}
                    <span className="text-amber-700">{lr.ae}</span> / <span className="text-rose-700">{lr.be}</span>
                  </td>
                  <td className="px-2.5 py-2.5 text-center font-black text-slate-900">{lr.meanPts}</td>
                  <td className="px-2.5 py-2.5 text-center font-black text-blue-700">{lr.masteryPct}%</td>
                  <td className="px-2.5 py-2.5 text-center text-[10.5px] font-semibold">
                    {lr.sbaCount} SBA • {lr.attendancePct}% Att
                  </td>
                  <td className="px-3 py-2.5">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        lr.mohStatus === 'Clear'
                          ? 'bg-emerald-50 text-emerald-700'
                          : lr.mohStatus === 'Allergy Alert'
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-rose-100 text-rose-700'
                      }`}
                    >
                      {lr.mohStatus}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <UltraPaginationBar
        totalItems={sortedRows.length}
        pageSize={STUDENT_PAGE_SIZE}
        currentPage={safePage}
        onPageChange={setPage}
        itemLabel="learners"
      />
    </div>
  );
}

/* ═════════════════════════════════════════════════════════════════════════════
 * 5. TAB 3 — STREAM PARITY, GENDER EQUITY & TEACHER EFFECTIVENESS (10/PG)
 * ═════════════════════════════════════════════════════════════════════════════ */
export function UltraAnalyticsParityTab({ data }: { data: CbcAnalyticsDashboardData }) {
  const [teacherPage, setTeacherPage] = useState(1);
  const pagedTeachers = data.teacherParityRows.slice((teacherPage - 1) * STUDENT_PAGE_SIZE, teacherPage * STUDENT_PAGE_SIZE);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white/95 rounded-[20px] border border-slate-200/80 p-4">
          <div className="flex items-center justify-between mb-2">
            <h4 className="text-xs font-black uppercase tracking-wider text-slate-700">Stream Parity Comparison (EE+ME Mastery %)</h4>
            <Link href="/dashboard/exams/cbc-reports/stream-comparison" className="text-[11px] font-bold text-blue-600 hover:underline inline-flex items-center gap-0.5">
              Stream Battle <FiExternalLink size={11} />
            </Link>
          </div>
          <div className="h-[220px]">
            <Bar
              data={{
                labels: data.streamParityRows.map((s) => s.streamName),
                datasets: [
                  {
                    label: 'Mastery % (EE+ME)',
                    data: data.streamParityRows.map((s) => s.masteryPct),
                    backgroundColor: '#2563eb',
                    borderRadius: 8,
                  },
                ],
              }}
              options={{ maintainAspectRatio: false, scales: { y: { min: 0, max: 100 } } }}
            />
          </div>
        </div>

        <div className="bg-white/95 rounded-[20px] border border-slate-200/80 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-black uppercase tracking-wider text-slate-700">MoE Gender Equity Audit</h4>
            <Link href="/dashboard/exams/cbc-reports/gender-equity" className="text-[11px] font-bold text-purple-600 hover:underline inline-flex items-center gap-0.5">
              Gender Report <FiExternalLink size={11} />
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {data.genderEquityRows.map((g) => (
              <div key={g.gender} className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/70 space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black text-slate-800">{g.gender}</span>
                  <span className="text-xs font-black text-blue-700">{g.masteryPct}% EE+ME</span>
                </div>
                <p className="text-[11px] text-slate-500">{g.studentsCount} learners • {g.obsCount} rubric obs</p>
                <p className="text-[10.5px] font-bold text-slate-700">Mean {g.meanPts}/4.0 • BE Count: {g.beCount}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Teacher Effectiveness Parity (10 per page) */}
      <div className="space-y-2.5">
        {data.teacherParityRows.length > 0 && (
          <UltraPaginationBar
            totalItems={data.teacherParityRows.length}
            pageSize={STUDENT_PAGE_SIZE}
            currentPage={teacherPage}
            onPageChange={setTeacherPage}
            itemLabel="teachers"
          />
        )}
        <div className="bg-white/95 rounded-[20px] border border-slate-200/80 overflow-hidden">
          <div className="px-5 py-3 border-b border-slate-100 flex items-center justify-between">
            <h4 className="text-xs font-black uppercase tracking-wider text-slate-700">Teacher Effectiveness & Classroom Parity ({data.teacherParityRows.length})</h4>
            <Link href="/dashboard/exams/cbc-reports/teacher-effectiveness" className="text-[11px] font-bold text-blue-600 hover:underline inline-flex items-center gap-0.5">
              Full Teacher Matrix <FiExternalLink size={11} />
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-slate-50 text-[10px] font-black uppercase tracking-wider text-slate-500 border-b border-slate-200">
                  <th className="text-left px-4 py-2.5">Teacher</th>
                  <th className="text-left px-3 py-2.5">Subjects</th>
                  <th className="text-center px-3 py-2.5">Matched Obs.</th>
                  <th className="text-center px-3 py-2.5">EE Rate</th>
                  <th className="text-center px-3 py-2.5">EE+ME Mastery</th>
                  <th className="text-center px-3 py-2.5">BE Rate</th>
                  <th className="text-center px-3 py-2.5">Mean Index</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {pagedTeachers.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-6 text-center text-slate-400">
                      Assign teachers to subjects in Teacher Subjects module to compute staff effectiveness parity.
                    </td>
                  </tr>
                ) : (
                  pagedTeachers.map((t, i) => (
                    <tr key={i} className="hover:bg-slate-50/80">
                      <td className="px-4 py-2.5 font-bold text-slate-800">{t.teacherName}</td>
                      <td className="px-3 py-2.5 text-slate-600">{t.subjectNames}</td>
                      <td className="px-3 py-2.5 text-center font-bold">{t.obsCount}</td>
                      <td className="px-3 py-2.5 text-center font-bold text-emerald-700">{t.eePct}%</td>
                      <td className="px-3 py-2.5 text-center font-black text-blue-700">{t.masteryPct}%</td>
                      <td className="px-3 py-2.5 text-center font-bold text-rose-700">{t.bePct}%</td>
                      <td className="px-3 py-2.5 text-center font-black">{t.meanPts} / 4</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ═════════════════════════════════════════════════════════════════════════════
 * 6. TAB 4 — KICD 7 COMPETENCIES, 8 NATIONAL VALUES & PCIs
 * ═════════════════════════════════════════════════════════════════════════════ */
export function UltraAnalyticsKicdTab({ data }: { data: CbcAnalyticsDashboardData }) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
      <div className="lg:col-span-7 bg-white/95 rounded-[20px] border border-slate-200/80 p-4 space-y-2.5">
        <h4 className="text-xs font-black uppercase tracking-wider text-slate-700">KICD 7 Core Competencies vs 80% BECF Benchmark</h4>
        {data.competencies.map((cc) => (
          <div key={cc.id} className="p-2.5 rounded-xl bg-slate-50/70 border border-slate-100 space-y-1">
            <div className="flex items-center justify-between text-xs font-bold">
              <span className="text-slate-800"><span className="px-1.5 py-0.5 rounded text-white text-[10px] mr-1.5" style={{ background: cc.color }}>{cc.code}</span>{cc.name}</span>
              <span className="font-black text-slate-900">{cc.achievedPct}% ({cc.delta >= 0 ? `+${cc.delta}%` : `${cc.delta}%`})</span>
            </div>
            <div className="h-1.5 bg-slate-200 rounded-full overflow-hidden">
              <div className="h-full rounded-full" style={{ width: `${cc.achievedPct}%`, background: cc.color }} />
            </div>
          </div>
        ))}
      </div>

      <div className="lg:col-span-5 bg-white/95 rounded-[20px] border border-slate-200/80 p-4 space-y-3">
        <h4 className="text-xs font-black uppercase tracking-wider text-slate-700">8 National Values Linear Scorecard</h4>
        <div className="h-[190px]">
          <Line
            data={{
              labels: data.nationalValues.map((v) => v.code),
              datasets: [{ label: 'Value Score %', data: data.nationalValues.map((v) => v.scorePct), borderColor: '#059669', backgroundColor: 'rgba(5,150,105,0.12)', fill: true, tension: 0.35 }],
            }}
            options={{ maintainAspectRatio: false, scales: { y: { min: 0, max: 100 } } }}
          />
        </div>
        <div className="space-y-1.5">
          {data.pcis.map((p) => (
            <div key={p.id} className="flex items-center justify-between px-3 py-1.5 rounded-xl bg-slate-50 text-xs">
              <span className="font-bold text-slate-700 truncate">{p.kicdCode}: {p.name}</span>
              <span className="font-black text-blue-700 shrink-0">{p.coveragePct}%</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ═════════════════════════════════════════════════════════════════════════════
 * 7. TAB 5 — SENIOR PATHWAYS, JSS, KPSEA & SBA VAULT
 * ═════════════════════════════════════════════════════════════════════════════ */
export function UltraAnalyticsPathwaysSbaTab({
  data,
  onInspectTable,
}: {
  data: CbcAnalyticsDashboardData;
  onInspectTable: (t: string) => void;
}) {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {data.pathwayBreakdown.map((pw) => (
          <div key={pw.pathway} className="bg-white/95 rounded-[20px] border border-slate-200/80 p-4 space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-black px-2.5 py-0.5 rounded-full text-white" style={{ background: pw.color }}>{pw.icon} {pw.pathway}</span>
              <span className="text-lg font-black text-slate-900">{pw.students} learners</span>
            </div>
            <p className="text-xs font-bold text-slate-800">{pw.label}</p>
            <p className="text-[11px] text-slate-500">Mastery: <strong>{pw.masteryPct}%</strong> • Mean {pw.meanPts}/4.0 ({pw.obs} obs)</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white/95 rounded-[20px] border border-slate-200/80 p-4">
          <h4 className="text-xs font-black uppercase tracking-wider text-slate-700 mb-3">Senior Pathway Allocation vs Mastery %</h4>
          <div className="h-[220px]">
            <Bar
              data={{
                labels: data.pathwayBreakdown.map((p) => p.pathway),
                datasets: [{ label: 'Mastery %', data: data.pathwayBreakdown.map((p) => p.masteryPct), backgroundColor: ['#10b981', '#0ea5e9', '#d946ef', '#f59e0b'], borderRadius: 8 }],
              }}
              options={{ maintainAspectRatio: false, scales: { y: { min: 0, max: 100 } } }}
            />
          </div>
        </div>
        <div className="bg-white/95 rounded-[20px] border border-slate-200/80 p-4 space-y-2.5">
          <h4 className="text-xs font-black uppercase tracking-wider text-slate-700">Live SBA, JSS & KPSEA Tables (Click to Inspect)</h4>
          <div className="grid grid-cols-2 gap-2">
            {data.connectedTables
              .filter((t) => t.domain === 'SBA' || t.domain === 'JSS/KPSEA')
              .map((t) => (
                <button
                  type="button"
                  key={t.table}
                  onClick={() => onInspectTable(t.table)}
                  className="p-3 rounded-xl border border-slate-200 bg-slate-50/70 hover:bg-blue-50 text-left transition"
                >
                  <div className="flex justify-between text-[10px] font-black uppercase text-slate-500">
                    <span>{t.label}</span>
                    <FiEye size={12} className="text-blue-600" />
                  </div>
                  <p className="text-lg font-black text-slate-900 mt-1">{t.count}</p>
                </button>
              ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ═════════════════════════════════════════════════════════════════════════════
 * 8. TAB 6 — BE REMEDIAL & MoH HEALTH WATCH (10/PAGE)
 * ═════════════════════════════════════════════════════════════════════════════ */
export function UltraAnalyticsInterventionsTab({
  data,
  onOpenFlagModal,
  onOpenStudent,
}: {
  data: CbcAnalyticsDashboardData;
  onOpenFlagModal: (studentId?: number) => void;
  onOpenStudent: (student: any) => void;
}) {
  const [page, setPage] = useState(1);
  const totalPages = Math.max(1, Math.ceil(data.beRemedialQueue.length / STUDENT_PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paged = data.beRemedialQueue.slice((safePage - 1) * STUDENT_PAGE_SIZE, safePage * STUDENT_PAGE_SIZE);

  return (
    <div className="space-y-3.5">
      <div className="bg-white/95 rounded-[20px] border border-slate-200/80 p-4 flex items-center justify-between flex-wrap gap-3">
        <div>
          <h3 className="text-sm font-black text-slate-900">BE Risk Watch, SNE Interventions & MoH Health Correlation</h3>
          <p className="text-[11px] text-slate-500">{data.beRemedialQueue.length} learners on watch (10 per page)</p>
        </div>
        <div className="flex gap-2">
          <Link href="/dashboard/exams/cbc-reports/be-register" className="px-3 py-1.5 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-xs font-bold inline-flex items-center gap-1">
            BE Register <FiExternalLink size={11} />
          </Link>
          <button
            type="button"
            onClick={() => onOpenFlagModal()}
            className="px-3.5 py-1.5 rounded-full bg-rose-600 text-white text-xs font-bold inline-flex items-center gap-1.5"
          >
            <FiFlag size={12} /> Flag BE Learner
          </button>
        </div>
      </div>

      {data.beRemedialQueue.length > 0 && (
        <UltraPaginationBar
          totalItems={data.beRemedialQueue.length}
          pageSize={STUDENT_PAGE_SIZE}
          currentPage={safePage}
          onPageChange={setPage}
          itemLabel="watch learners"
        />
      )}

      <div className="bg-white/95 rounded-[20px] border border-slate-200/80 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="bg-slate-50 text-[10px] font-black uppercase tracking-wider text-slate-500 border-b border-slate-200">
                <th className="text-left px-4 py-2.5">Learner</th>
                <th className="text-left px-3 py-2.5">Grade</th>
                <th className="text-center px-3 py-2.5">BE Obs.</th>
                <th className="text-center px-3 py-2.5">Mastery %</th>
                <th className="text-left px-3 py-2.5">MoH Status</th>
                <th className="text-center px-3 py-2.5">Flags / Notes</th>
                <th className="text-right px-4 py-2.5">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {paged.map((lr) => (
                <tr key={lr.studentId} className="hover:bg-rose-50/25">
                  <td className="px-4 py-2.5 font-bold text-slate-800">{lr.fullName} <span className="block text-[10px] font-normal text-slate-400">{lr.admissionNumber}</span></td>
                  <td className="px-3 py-2.5">{lr.formName}</td>
                  <td className="px-3 py-2.5 text-center font-black text-rose-700">{lr.be}</td>
                  <td className="px-3 py-2.5 text-center font-black">{lr.masteryPct}%</td>
                  <td className="px-3 py-2.5"><span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-800">{lr.mohStatus}</span></td>
                  <td className="px-3 py-2.5 text-center font-bold">{lr.flagCount} / {lr.noteCount}</td>
                  <td className="px-4 py-2.5 text-right space-x-1.5">
                    <button type="button" onClick={() => onOpenStudent(lr.rawStudent)} className="px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 text-[11px] font-bold">Dossier</button>
                    <button type="button" onClick={() => onOpenFlagModal(lr.studentId)} className="px-2.5 py-1 rounded-lg bg-rose-50 text-rose-700 text-[11px] font-bold">Flag</button>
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
 * 9. TAB 7 — LIVE 22-TABLE DATABASE VAULT & MoE ASSESSMENT GUIDE
 * ═════════════════════════════════════════════════════════════════════════════ */
export function UltraAnalyticsVaultAndGuideTab({
  data,
  onInspectTable,
}: {
  data: CbcAnalyticsDashboardData;
  onInspectTable: (table: string) => void;
}) {
  return (
    <div className="space-y-4">
      <div className="bg-white/95 rounded-[20px] border border-slate-200/80 p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-black text-slate-900">APSIMS Live CBC, KICD, SBA, JSS & MoH Database Inspector Vault</h3>
            <p className="text-[11px] text-slate-500">Click any database table to inspect live rows, sort columns & export Excel/CSV</p>
          </div>
          <span className="px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-black">
            {data.connectedTables.length} Live Tables
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5">
          {data.connectedTables.map((tb) => (
            <button
              type="button"
              key={tb.table}
              onClick={() => onInspectTable(tb.table)}
              className="p-3 rounded-2xl border border-slate-200/80 bg-slate-50/70 hover:bg-blue-50/60 hover:border-blue-300 text-left transition-all"
            >
              <div className="flex items-center justify-between gap-1">
                <span className="text-[9.5px] font-black uppercase text-blue-700">{tb.domain}</span>
                <FiEye size={12} className="text-slate-400" />
              </div>
              <p className="text-xs font-black text-slate-800 mt-1 truncate">{tb.label}</p>
              <div className="flex items-center justify-between mt-1">
                <span className="text-[9.5px] font-mono text-slate-400 truncate">{tb.table}</span>
                <span className="text-sm font-black text-slate-900 tabular-nums">{tb.count}</span>
              </div>
            </button>
          ))}
        </div>
      </div>

      <div className="bg-white/95 rounded-[20px] border border-slate-200/80 p-5 space-y-3">
        <h3 className="text-sm font-black text-slate-900">Kenya MoE / KNEC CBC Assessment & 4-Tier Rubric Standard</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
          {(['EE', 'ME', 'AE', 'BE'] as RubricKey[]).map((k) => (
            <div key={k} className="p-3.5 rounded-2xl border" style={{ background: RUBRIC[k].bg, borderColor: RUBRIC[k].border }}>
              <p className="text-xs font-black" style={{ color: RUBRIC[k].color }}>
                {k} — {RUBRIC[k].label} ({RUBRIC[k].points} pts)
              </p>
              <p className="text-[11px] font-bold text-slate-700 mt-1">Score Band: {RUBRIC[k].threshold}</p>
              <p className="text-[10.5px] text-slate-600 mt-0.5">Scale Level: {RUBRIC[k].short}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
