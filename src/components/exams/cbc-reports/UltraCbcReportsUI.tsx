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
  FiArrowRight,
  FiArrowUpRight,
  FiAward,
  FiBarChart2,
  FiBookOpen,
  FiCheckCircle,
  FiChevronLeft,
  FiChevronRight,
  FiChevronsLeft,
  FiChevronsRight,
  FiClipboard,
  FiColumns,
  FiCompass,
  FiCpu,
  FiDatabase,
  FiExternalLink,
  FiEye,
  FiFileText,
  FiFlag,
  FiGitBranch,
  FiGrid,
  FiHeart,
  FiLayers,
  FiMap,
  FiPrinter,
  FiSearch,
  FiShield,
  FiTarget,
  FiTrendingUp,
  FiUsers,
} from 'react-icons/fi';
import type { PrincipalReportPayload } from '@/components/exams/principal-report/types';
import { RUBRIC, RubricKey } from '@/components/curriculum/cbc-tracking/KicdCurriculumCatalog';
import type {
  AnalyticsLearnerRow,
  CbcAnalyticsDashboardData,
} from '@/components/exams/cbc-analytics/CbcAnalyticsDbEngine';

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

export type UltraCbcReportsTab =
  | 'directory'
  | 'broadsheet'
  | 'transcripts'
  | 'sba_audit'
  | 'cohorts';

export const REPORT_PAGE_SIZES = [5, 10, 15, 20, 25] as const;

/* ═════════════════════════════════════════════════════════════════════════════
 * REUSABLE SIZABLE PAGINATION BAR (5 | 10 | 15 | 20 | 25 ROWS / PAGE)
 * ═════════════════════════════════════════════════════════════════════════════ */
export function UltraSizablePaginationBar({
  totalItems,
  pageSize,
  onPageSizeChange,
  currentPage,
  onPageChange,
  itemLabel = 'records',
}: {
  totalItems: number;
  pageSize: number;
  onPageSizeChange: (size: number) => void;
  currentPage: number;
  onPageChange: (p: number) => void;
  itemLabel?: string;
}) {
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safePage = Math.min(Math.max(1, currentPage), totalPages);
  const startIdx = totalItems === 0 ? 0 : (safePage - 1) * pageSize + 1;
  const endIdx = Math.min(totalItems, safePage * pageSize);

  const pageNumbers = useMemo(() => {
    const pages: number[] = [];
    let start = Math.max(1, safePage - 2);
    const end = Math.min(totalPages, start + 4);
    start = Math.max(1, end - 4);
    for (let p = start; p <= end; p++) pages.push(p);
    return pages;
  }, [safePage, totalPages]);

  return (
    <div className="flex flex-col md:flex-row md:items-center justify-between gap-2.5 px-4 py-2.5 bg-white/95 border border-slate-200/80 rounded-2xl shadow-xs no-print">
      <div className="flex items-center gap-3 flex-wrap text-xs">
        <span className="font-semibold text-slate-600">
          Showing <strong className="font-black text-slate-900">{startIdx}–{endIdx}</strong> of{' '}
          <strong className="font-black text-slate-900">{totalItems}</strong> {itemLabel}
        </span>

        <div className="flex items-center gap-1 bg-slate-100/90 p-0.5 rounded-xl border border-slate-200/70">
          <span className="text-[10px] font-black uppercase tracking-wider text-slate-500 px-2">Per Page:</span>
          {REPORT_PAGE_SIZES.map((sz) => (
            <button
              type="button"
              key={sz}
              onClick={() => {
                onPageSizeChange(sz);
                onPageChange(1);
              }}
              className={`px-2 py-0.5 rounded-lg text-[11px] font-black transition-all ${
                pageSize === sz ? 'bg-blue-600 text-white shadow-xs' : 'text-slate-600 hover:bg-white'
              }`}
            >
              {sz}
            </button>
          ))}
        </div>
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
 * 1. /dashboard-STYLE GLOSSY ORB CLICKABLE REPORT KPI CARDS (8 CARDS)
 * ═════════════════════════════════════════════════════════════════════════════ */
export function UltraReportsOrbCards({ data }: { data: CbcAnalyticsDashboardData }) {
  const sbaTotal = data.sbaScoresCount + data.jssMarksCount + data.kpseaCount;

  const cards = [
    {
      id: 'rp-broadsheet',
      href: '/dashboard/exams/cbc-reports/broadsheet',
      value: data.totalObs,
      label: 'CBC Broadsheet Obs.',
      sub: `${data.totalStudents} active learners • ${data.classRows.length} classes`,
      trend: 'Broadsheet ↗',
      trendUp: true,
      tintHex: '#f0f7ff',
      strokeHex: '#3b82f6',
      orbRadial: 'radial-gradient(circle at 32% 28%, #93c5fd 0%, #3b82f6 42%, #1d4ed8 82%, #1e40af 100%)',
      orbShadow: '0 10px 24px -4px rgba(37,99,235,0.58), inset 0 2px 4px rgba(255,255,255,0.7), inset 0 -3px 5px rgba(0,0,0,0.22)',
      wavePath: 'M0,52 Q28,48 56,40 T108,28 T156,36 T200,18',
      icon: <FiGrid size={21} />,
    },
    {
      id: 'rp-merit',
      href: '/dashboard/exams/cbc-reports/merit-list',
      value: `${data.masteryPct}%`,
      label: 'Merit & EE+ME Rate',
      sub: `Mean ${data.meanRubricPts}/4.0 • EE ${data.statisticalSummary.excellenceRatePct}%`,
      trend: 'Merit List ↗',
      trendUp: data.masteryPct >= 65,
      tintHex: '#ecfdf5',
      strokeHex: '#10b981',
      orbRadial: 'radial-gradient(circle at 32% 28%, #6ee7b7 0%, #10b981 44%, #059669 82%, #047857 100%)',
      orbShadow: '0 10px 24px -4px rgba(5,150,105,0.58), inset 0 2px 4px rgba(255,255,255,0.7), inset 0 -3px 5px rgba(0,0,0,0.22)',
      wavePath: 'M0,50 Q30,44 58,34 T108,26 T156,18 T200,12',
      icon: <FiAward size={21} />,
    },
    {
      id: 'rp-cards',
      href: '/dashboard/exams/cbc-report-cards',
      value: data.totalStudents,
      label: 'Report Cards Ready',
      sub: `OLS Slope ${data.statisticalSummary.olsSlope >= 0 ? '+' : ''}${data.statisticalSummary.olsSlope}% across grades`,
      trend: 'Report Cards ↗',
      trendUp: true,
      tintHex: '#faf5ff',
      strokeHex: '#8b5cf6',
      orbRadial: 'radial-gradient(circle at 32% 28%, #d8b4fe 0%, #a855f7 42%, #7c3aed 82%, #581c87 100%)',
      orbShadow: '0 10px 24px -4px rgba(124,58,237,0.58), inset 0 2px 4px rgba(255,255,255,0.7), inset 0 -3px 5px rgba(0,0,0,0.22)',
      wavePath: 'M0,54 Q28,40 60,36 T116,24 T162,28 T200,15',
      icon: <FiFileText size={21} />,
    },
    {
      id: 'rp-risk',
      href: '/dashboard/exams/cbc-reports/at-risk',
      value: data.be,
      label: 'AI At-Risk & BE Register',
      sub: `${data.statisticalSummary.zOutliersCount} Z<-1.5 outliers • ${data.openFlagsCount} flags`,
      trend: 'At-Risk Engine ↗',
      trendUp: data.be === 0,
      tintHex: '#fff1f2',
      strokeHex: '#e11d48',
      orbRadial: 'radial-gradient(circle at 32% 28%, #fda4af 0%, #f43f5e 44%, #e11d48 82%, #9f1239 100%)',
      orbShadow: '0 10px 24px -4px rgba(225,29,72,0.55), inset 0 2px 4px rgba(255,255,255,0.7), inset 0 -3px 5px rgba(0,0,0,0.22)',
      wavePath: 'M0,46 Q30,48 65,36 T115,40 T165,24 T200,26',
      icon: <FiAlertTriangle size={21} />,
    },
    {
      id: 'rp-pathway',
      href: '/dashboard/exams/cbc-reports/pathway-engine',
      value: `${data.pathwayBreakdown[1]?.students || 0}/${data.pathwayBreakdown[2]?.students || 0}/${data.pathwayBreakdown[3]?.students || 0}`,
      label: 'Pathway Fit (STEM/Art/So)',
      sub: `Senior & Grade 9 KJSEA pathway readiness`,
      trend: 'Pathway Engine ↗',
      trendUp: true,
      tintHex: '#f0fdfa',
      strokeHex: '#0d9488',
      orbRadial: 'radial-gradient(circle at 32% 28%, #5eead4 0%, #14b8a6 44%, #0d9488 82%, #115e59 100%)',
      orbShadow: '0 10px 24px -4px rgba(13,148,136,0.58), inset 0 2px 4px rgba(255,255,255,0.7), inset 0 -3px 5px rgba(0,0,0,0.22)',
      wavePath: 'M0,48 Q35,44 70,32 T125,24 T170,18 T200,12',
      icon: <FiMap size={21} />,
    },
    {
      id: 'rp-sba',
      href: '/dashboard/exams/cbc-reports/sba-audit',
      value: sbaTotal,
      label: 'KNEC SBA & KPSEA Audit',
      sub: `${data.sbaTasksCount} SBA tasks • ${data.sbaEvidenceCount} files`,
      trend: 'SBA Audit ↗',
      trendUp: sbaTotal > 0,
      tintHex: '#ecfeff',
      strokeHex: '#0891b2',
      orbRadial: 'radial-gradient(circle at 32% 28%, #67e8f9 0%, #06b6d4 44%, #0891b2 82%, #155e75 100%)',
      orbShadow: '0 10px 24px -4px rgba(8,145,178,0.55), inset 0 2px 4px rgba(255,255,255,0.7), inset 0 -3px 5px rgba(0,0,0,0.22)',
      wavePath: 'M0,50 Q35,38 75,34 T130,22 T175,18 T200,14',
      icon: <FiClipboard size={21} />,
    },
    {
      id: 'rp-teacher',
      href: '/dashboard/exams/cbc-reports/teacher-effectiveness',
      value: data.teacherParityRows.length,
      label: 'Teacher Parity Reports',
      sub: `Inter-class range: ${data.statisticalSummary.interClassRange}% • Stream equity`,
      trend: 'Teachers ↗',
      trendUp: true,
      tintHex: '#fffbeb',
      strokeHex: '#f59e0b',
      orbRadial: 'radial-gradient(circle at 32% 28%, #fde68a 0%, #fbbf24 42%, #f59e0b 82%, #b45309 100%)',
      orbShadow: '0 10px 24px -4px rgba(245,158,11,0.58), inset 0 2px 4px rgba(255,255,255,0.75), inset 0 -3px 5px rgba(0,0,0,0.2)',
      wavePath: 'M0,54 Q35,50 72,44 T125,36 T170,26 T200,18',
      icon: <FiUsers size={21} />,
    },
    {
      id: 'rp-wheel',
      href: '/dashboard/exams/cbc-reports/competency-wheel',
      value: `${data.avgCompetencyPct}%`,
      label: 'Competency Wheel & DNA',
      sub: `7 Core Competencies vs 80% BECF target`,
      trend: 'Wheel ↗',
      trendUp: data.avgCompetencyPct >= 80,
      tintHex: '#eef2ff',
      strokeHex: '#4f46e5',
      orbRadial: 'radial-gradient(circle at 32% 28%, #a5b4fc 0%, #6366f1 44%, #4f46e5 82%, #3730a3 100%)',
      orbShadow: '0 10px 24px -4px rgba(79,70,229,0.58), inset 0 2px 4px rgba(255,255,255,0.7), inset 0 -3px 5px rgba(0,0,0,0.22)',
      wavePath: 'M0,52 Q30,44 65,36 T120,26 T165,20 T200,14',
      icon: <FiCompass size={21} />,
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
      {cards.map((c) => {
        const strokeId = `rp-wave-s-${c.id}`;
        const areaId = `rp-wave-a-${c.id}`;
        return (
          <Link
            key={c.id}
            href={c.href}
            className="group relative border border-white/95 rounded-[22px] px-4 py-3.5 shadow-[0_4px_24px_rgba(20,50,120,0.06),0_1px_3px_rgba(0,0,0,0.03)] hover:shadow-[0_12px_32px_rgba(37,99,235,0.16)] hover:-translate-y-0.5 transition-all duration-200 overflow-hidden flex items-center justify-between min-h-[92px]"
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
 * 1B. PUBLISHING STUDIO SPLIT DOCK (8-COL DARK/EMERALD DECK + 4-COL READINESS GAUGE)
 * ═════════════════════════════════════════════════════════════════════════════ */
export function UltraReportsStudioHeroDock({
  data,
  onSelectTab,
}: {
  data: CbcAnalyticsDashboardData;
  onSelectTab: (tab: UltraCbcReportsTab) => void;
}) {
  const pubCards = [
    {
      title: 'Official CBC Broadsheet',
      metric: `${data.totalObs} Rubrics`,
      sub: `${data.classRows.length} classes • Ranked stream view`,
      href: '/dashboard/exams/cbc-reports/broadsheet',
      actionLabel: 'Preview Live',
      tab: 'broadsheet' as UltraCbcReportsTab,
      grad: 'linear-gradient(135deg, #0f172a 0%, #1e3a8a 100%)',
    },
    {
      title: 'KNEC Student Report Cards',
      metric: `${data.totalStudents} Transcripts`,
      sub: `Bulk print + parent portal remarks`,
      href: '/dashboard/exams/cbc-report-cards',
      actionLabel: 'Open Studio',
      tab: 'transcripts' as UltraCbcReportsTab,
      grad: 'linear-gradient(135deg, #065f46 0%, #0d9488 100%)',
    },
    {
      title: 'School Merit & Ranking',
      metric: `${data.masteryPct}% EE+ME`,
      sub: `Mean ${data.meanRubricPts}/4.0 • Gender & stream split`,
      href: '/dashboard/exams/cbc-reports/merit-list',
      actionLabel: 'Merit Page',
      tab: 'transcripts' as UltraCbcReportsTab,
      grad: 'linear-gradient(135deg, #312e81 0%, #6d28d9 100%)',
    },
    {
      title: 'AI At-Risk & SBA Audit',
      metric: `${data.be} BE • ${data.sbaTasksCount} SBA`,
      sub: `Flags, interventions & KNEC evidence`,
      href: '/dashboard/exams/cbc-reports/at-risk',
      actionLabel: 'Audit SBA',
      tab: 'sba_audit' as UltraCbcReportsTab,
      grad: 'linear-gradient(135deg, #7f1d1d 0%, #be123c 100%)',
    },
  ];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 no-print items-stretch">
      <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-3">
        {pubCards.map((pc) => (
          <div
            key={pc.title}
            className="rounded-[20px] p-4 text-white shadow-md flex flex-col justify-between relative overflow-hidden"
            style={{ background: pc.grad }}
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-[10px] font-black uppercase tracking-wider text-white/65">KNEC PUBLISHING MODULE</p>
                <h3 className="text-sm font-black text-white mt-0.5">{pc.title}</h3>
              </div>
              <span className="px-2 py-0.5 rounded-full bg-white/15 text-white text-[10px] font-black shrink-0">
                {pc.metric}
              </span>
            </div>
            <p className="text-[11px] text-white/75 mt-1.5">{pc.sub}</p>
            <div className="flex items-center gap-2 mt-3">
              <button
                type="button"
                onClick={() => onSelectTab(pc.tab)}
                className="px-3 py-1 rounded-full bg-white text-slate-900 text-[11px] font-black hover:bg-white/90 transition"
              >
                {pc.actionLabel}
              </button>
              <Link
                href={pc.href}
                className="px-3 py-1 rounded-full bg-white/15 hover:bg-white/25 text-white text-[11px] font-bold inline-flex items-center gap-1 transition"
              >
                Full Page <FiArrowUpRight size={11} />
              </Link>
            </div>
          </div>
        ))}
      </div>

      <div className="lg:col-span-4 bg-white/95 rounded-[20px] border border-slate-200/80 p-4 flex flex-col justify-between shadow-xs">
        <div>
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-black uppercase tracking-wider text-slate-700">Print Readiness Mix</h4>
            <span className="text-[10.5px] font-black text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
              21 Active Reports
            </span>
          </div>
          <p className="text-[10.5px] text-slate-400 mt-0.5">Distribution across {data.totalObs} reportable observations</p>
        </div>
        <div className="h-[155px] my-1">
          <Doughnut
            data={{
              labels: ['EE', 'ME', 'AE', 'BE'],
              datasets: [
                {
                  data: [data.ee || 1, data.me, data.ae, data.be],
                  backgroundColor: ['#059669', '#2563eb', '#d97706', '#dc2626'],
                  borderWidth: 2,
                  borderColor: '#fff',
                },
              ],
            }}
            options={{ maintainAspectRatio: false, cutout: '64%', plugins: { legend: { position: 'right', labels: { boxWidth: 10, font: { size: 10 } } } } }}
          />
        </div>
        <div className="grid grid-cols-4 gap-1 text-center pt-1 border-t border-slate-100 text-[10px] font-black">
          <span className="text-emerald-700">EE {data.ee}</span>
          <span className="text-blue-700">ME {data.me}</span>
          <span className="text-amber-700">AE {data.ae}</span>
          <span className="text-rose-700">BE {data.be}</span>
        </div>
      </div>
    </div>
  );
}

/* ═════════════════════════════════════════════════════════════════════════════
 * 2. ALWAYS-VISIBLE SIDE-BY-SIDE ANALYTICS CHARTS STRIP
 * ═════════════════════════════════════════════════════════════════════════════ */
export function UltraReportsChartsStrip({ data }: { data: CbcAnalyticsDashboardData }) {
  const linearCohortData = useMemo(() => {
    const pts = data.classRows.length
      ? data.classRows
      : [{ formName: 'Grade 10', masteryPct: data.masteryPct, meanPts: data.meanRubricPts }];
    return {
      labels: pts.map((p) => p.formName),
      datasets: [
        {
          label: 'EE + ME Mastery (%)',
          data: pts.map((p) => p.masteryPct),
          borderColor: '#2563eb',
          backgroundColor: 'rgba(37,99,235,0.14)',
          fill: true,
          tension: 0.35,
          borderWidth: 2.5,
        },
        {
          label: 'MoE 75% Target',
          data: pts.map(() => 75),
          borderColor: '#10b981',
          borderDash: [4, 4],
          pointRadius: 0,
          borderWidth: 1.8,
        },
      ],
    };
  }, [data]);

  const scatterData = useMemo(
    () => ({
      datasets: [
        {
          label: `Attendance × Mastery (r=${data.statisticalSummary.pearsonAttMastery})`,
          data: data.attendanceScatter.map((p) => ({ x: p.x, y: p.y })),
          backgroundColor: data.attendanceScatter.map((p) =>
            p.rubric === 'EE' ? '#059669' : p.rubric === 'ME' ? '#2563eb' : p.rubric === 'AE' ? '#d97706' : '#dc2626'
          ),
          pointRadius: 5,
        },
      ],
    }),
    [data]
  );

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-3.5 no-print">
      <div className="bg-white/95 rounded-[22px] border border-white p-4 shadow-[0_6px_22px_-8px_rgba(30,58,138,0.1)]">
        <div className="flex items-center justify-between mb-2">
          <div>
            <h4 className="text-xs font-black text-slate-800">Grade Linear Mastery Trajectory</h4>
            <p className="text-[10px] text-slate-400 font-semibold">OLS Slope: {data.statisticalSummary.olsSlope >= 0 ? '+' : ''}{data.statisticalSummary.olsSlope}% per tier</p>
          </div>
          <Link href="/dashboard/exams/cbc-reports/cohort-analysis" className="text-[10px] font-black text-blue-600 hover:underline inline-flex items-center gap-0.5">
            Cohort <FiArrowUpRight size={11} />
          </Link>
        </div>
        <div className="h-[185px]">
          <Line data={linearCohortData} options={{ maintainAspectRatio: false, scales: { y: { min: 0, max: 100 } }, plugins: { legend: { position: 'bottom', labels: { boxWidth: 8, font: { size: 9.5 } } } } }} />
        </div>
      </div>

      <div className="bg-white/95 rounded-[22px] border border-white p-4 shadow-[0_6px_22px_-8px_rgba(30,58,138,0.1)]">
        <div className="flex items-center justify-between mb-2">
          <div>
            <h4 className="text-xs font-black text-slate-800">Attendance % vs Rubric Index Scatter</h4>
            <p className="text-[10px] text-slate-400 font-semibold">Pearson Correlation r = {data.statisticalSummary.pearsonAttMastery}</p>
          </div>
          <Link href="/dashboard/exams/cbc-reports/formative-gap" className="text-[10px] font-black text-purple-600 hover:underline inline-flex items-center gap-0.5">
            Gap Analysis <FiArrowUpRight size={11} />
          </Link>
        </div>
        <div className="h-[185px]">
          <Scatter data={scatterData} options={{ maintainAspectRatio: false, scales: { x: { min: 0, max: 105 }, y: { min: 0.5, max: 4.2 } }, plugins: { legend: { position: 'bottom', labels: { boxWidth: 8, font: { size: 9.5 } } } } }} />
        </div>
      </div>

      <div className="bg-white/95 rounded-[22px] border border-white p-4 shadow-[0_6px_22px_-8px_rgba(30,58,138,0.1)]">
        <div className="flex items-center justify-between mb-2">
          <div>
            <h4 className="text-xs font-black text-slate-800">7 Core Competencies Radar Wheel</h4>
            <p className="text-[10px] text-slate-400 font-semibold">Avg {data.avgCompetencyPct}% vs 80% BECF</p>
          </div>
          <Link href="/dashboard/exams/cbc-reports/competency-wheel" className="text-[10px] font-black text-emerald-600 hover:underline inline-flex items-center gap-0.5">
            Wheel <FiArrowUpRight size={11} />
          </Link>
        </div>
        <div className="h-[185px]">
          <Radar
            data={{
              labels: data.competencies.map((c) => c.shortName),
              datasets: [
                { label: 'Achieved', data: data.competencies.map((c) => c.achievedPct), backgroundColor: 'rgba(16,185,129,0.18)', borderColor: '#059669', borderWidth: 2 },
                { label: 'Target 80%', data: data.competencies.map(() => 80), backgroundColor: 'rgba(37,99,235,0.06)', borderColor: '#2563eb', borderDash: [3, 3], borderWidth: 1.5 },
              ],
            }}
            options={{ maintainAspectRatio: false, scales: { r: { min: 0, max: 100, ticks: { display: false }, pointLabels: { font: { size: 8.5 } } } }, plugins: { legend: { position: 'bottom', labels: { boxWidth: 8, font: { size: 9.5 } } } } }}
          />
        </div>
      </div>
    </div>
  );
}

/* ═════════════════════════════════════════════════════════════════════════════
 * 3. TAB 1 — COMPLETE 21-REPORT DIRECTORY (TIERED & FILTERABLE SIDE-BY-SIDE)
 * ═════════════════════════════════════════════════════════════════════════════ */
interface ReportCardItem {
  id: string;
  tier: 'tier1' | 'tier2' | 'tier3' | 'tier4';
  tierLabel: string;
  href: string;
  title: string;
  desc: string;
  tags: string[];
  badge: 'standard' | 'zeraki-missing' | 'new-ground';
  color: string;
  bg: string;
  metric?: string;
}

export function UltraReportsDirectoryTab({ data }: { data: CbcAnalyticsDashboardData }) {
  const [tierFilter, setTierFilter] = useState<string>('ALL');
  const [dirSearch, setDirSearch] = useState('');

  const ALL_REPORTS: ReportCardItem[] = useMemo(
    () => [
      { id: 'broadsheet', tier: 'tier1', tierLabel: 'Tier 1 — Core', href: '/dashboard/exams/cbc-reports/broadsheet', title: 'CBC Broadsheet', desc: 'All students × subjects with EE/ME/AE/BE rubrics and stream rankings.', tags: ['Excel', 'PDF', 'Per Term'], badge: 'standard', color: '#1d4ed8', bg: '#eff6ff', metric: `${data.totalObs} obs` },
      { id: 'merit-list', tier: 'tier1', tierLabel: 'Tier 1 — Core', href: '/dashboard/exams/cbc-reports/merit-list', title: 'Merit List / Ranking', desc: 'Ranked by EE → ME → AE counts with stream & gender splits.', tags: ['Ranking', 'Gender Split'], badge: 'standard', color: '#2563eb', bg: '#eff6ff', metric: `${data.totalStudents} ranked` },
      { id: 'report-card', tier: 'tier1', tierLabel: 'Tier 1 — Core', href: '/dashboard/exams/cbc-report-cards', title: 'Student Report Cards', desc: 'Printable KNEC report cards with competencies, values & teacher notes.', tags: ['Bulk Print', 'Parent Portal'], badge: 'standard', color: '#4f46e5', bg: '#eef2ff', metric: `${data.totalStudents} ready` },
      { id: 'subject-perf', tier: 'tier1', tierLabel: 'Tier 1 — Core', href: '/dashboard/exams/cbc-reports/subject-performance', title: 'Subject Performance', desc: 'Per-subject EE/ME/AE/BE charts, term comparison & teacher stats.', tags: ['Charts', 'Trends'], badge: 'standard', color: '#0891b2', bg: '#ecfeff', metric: '7 Areas' },
      { id: 'at-risk', tier: 'tier2', tierLabel: 'Tier 2 — Intelligence', href: '/dashboard/exams/cbc-reports/at-risk', title: 'AI At-Risk Predictor', desc: 'Flags learners likely to drop to BE based on trajectory & attendance.', tags: ['Early Warning', 'AI Risk'], badge: 'zeraki-missing', color: '#dc2626', bg: '#fef2f2', metric: `${data.beRemedialQueue.length} flagged` },
      { id: 'term-tracker', tier: 'tier2', tierLabel: 'Tier 2 — Intelligence', href: '/dashboard/exams/cbc-reports/term-tracker', title: 'Term-over-Term Tracker', desc: 'Visual T1 → T2 → T3 mastery delta heatmap per learner.', tags: ['Heatmap', 'Drill-down'], badge: 'zeraki-missing', color: '#0d9488', bg: '#f0fdfa', metric: `${data.termTrajectory.length} terms` },
      { id: 'teacher-eff', tier: 'tier2', tierLabel: 'Tier 2 — Intelligence', href: '/dashboard/exams/cbc-reports/teacher-effectiveness', title: 'Teacher Effectiveness', desc: 'Staff EE/ME %, improvement rate & school benchmark parity.', tags: ['Admin Only', 'TSC'], badge: 'zeraki-missing', color: '#7c3aed', bg: '#f5f3ff', metric: `${data.teacherParityRows.length} staff` },
      { id: 'pathway-ready', tier: 'tier2', tierLabel: 'Tier 2 — Intelligence', href: '/dashboard/exams/cbc-reports/pathway-readiness', title: 'Pathway Readiness (KJSEA)', desc: 'Calculates Grade 9 Senior School STEM / Arts / Social readiness.', tags: ['Grade 9', 'KJSEA'], badge: 'zeraki-missing', color: '#d97706', bg: '#fffbeb', metric: '3 Tracks' },
      { id: 'pathway-engine', tier: 'tier2', tierLabel: 'Tier 2 — Intelligence', href: '/dashboard/exams/cbc-reports/pathway-engine', title: 'Senior Pathway Engine', desc: 'Full allocation & subject-fit scoring for Grade 10–12 learners.', tags: ['Senior School', 'Pathways'], badge: 'new-ground', color: '#4f46e5', bg: '#eef2ff', metric: `${data.pathwayBreakdown.reduce((s, p) => s + p.students, 0)} entries` },
      { id: 'formative-gap', tier: 'tier2', tierLabel: 'Tier 2 — Intelligence', href: '/dashboard/exams/cbc-reports/formative-gap', title: 'Formative vs Summative Gap', desc: 'Detects exam anxiety or disparity between SBA and summative scores.', tags: ['Integrity', 'Counselor'], badge: 'zeraki-missing', color: '#ea580c', bg: '#fff7ed', metric: `r=${data.statisticalSummary.pearsonAttMastery}` },
      { id: 'gender-equity', tier: 'tier2', tierLabel: 'Tier 2 — Intelligence', href: '/dashboard/exams/cbc-reports/gender-equity', title: 'Gender & Stream Equity', desc: 'Male vs Female EE/ME parity per subject across STEM & Languages.', tags: ['TSC Compliant', 'Equity'], badge: 'zeraki-missing', color: '#db2777', bg: '#fdf2f8', metric: `${data.genderEquityRows.length} cohorts` },
      { id: 'rubric-analytics', tier: 'tier2', tierLabel: 'Tier 2 — Intelligence', href: '/dashboard/exams/cbc-reports/rubric-analytics', title: 'Rubric Spread Analytics', desc: 'Standard deviation, mean index & Z-score distribution diagnostics.', tags: ['Psychometrics', 'Z-Score'], badge: 'new-ground', color: '#0284c7', bg: '#f0f9ff', metric: `SD ±${data.statisticalSummary.stdDevPts}` },
      { id: 'learning-dna', tier: 'tier3', tierLabel: 'Tier 3 — Innovations', href: '/dashboard/exams/cbc-reports/learning-dna', title: 'Student Learning DNA', desc: 'Individual radar fingerprint across all learning areas & terms.', tags: ['Radar', 'Parent View'], badge: 'new-ground', color: '#7c3aed', bg: '#f5f3ff', metric: 'DNA Wheel' },
      { id: 'competency-wheel', tier: 'tier3', tierLabel: 'Tier 3 — Innovations', href: '/dashboard/exams/cbc-reports/competency-wheel', title: 'Competency Wheel (BECF)', desc: 'KICD 7 Core Competencies achieved % against 80% national target.', tags: ['KICD BECF', '7 Skills'], badge: 'new-ground', color: '#059669', bg: '#ecfdf5', metric: `${data.avgCompetencyPct}% avg` },
      { id: 'intervention-tr', tier: 'tier3', tierLabel: 'Tier 3 — Innovations', href: '/dashboard/exams/cbc-reports/intervention-tracker', title: 'Intervention Outcomes', desc: 'Tracks BE-flagged learners through remedial steps & outcomes.', tags: ['KNEC Audit', 'Remedial'], badge: 'new-ground', color: '#dc2626', bg: '#fef2f2', metric: `${data.openFlagsCount} open` },
      { id: 'sba-audit', tier: 'tier3', tierLabel: 'Tier 3 — Innovations', href: '/dashboard/exams/cbc-reports/sba-audit', title: 'SBA Completeness Audit', desc: 'Audits teacher formative task submissions & KNEC portfolio evidence.', tags: ['KNEC SBA', 'Compliance'], badge: 'new-ground', color: '#0d9488', bg: '#f0fdfa', metric: `${data.sbaTasksCount} tasks` },
      { id: 'cohort-analysis', tier: 'tier3', tierLabel: 'Tier 3 — Innovations', href: '/dashboard/exams/cbc-reports/cohort-analysis', title: 'Longitudinal Cohort Value-Add', desc: 'Tracks 3-year progression from Grade 10 to Grade 12 term by term.', tags: ['Board Report', 'OLS'], badge: 'new-ground', color: '#0369a1', bg: '#f0f9ff', metric: `${data.statisticalSummary.olsSlope >= 0 ? '+' : ''}${data.statisticalSummary.olsSlope}% slope` },
      { id: 'marks-completion', tier: 'tier4', tierLabel: 'Tier 4 — Admin Ops', href: '/dashboard/exams/cbc-reports/marks-completion', title: 'Marks Entry Completion', desc: 'Tracks marks submission coverage % per subject and term deadline.', tags: ['Principal', 'Alerts'], badge: 'standard', color: '#475569', bg: '#f8fafc', metric: `${data.kicdCoveragePct}% KICD` },
      { id: 'be-register', tier: 'tier4', tierLabel: 'Tier 4 — Admin Ops', href: '/dashboard/exams/cbc-reports/be-register', title: 'BE Intervention Register', desc: 'Printable HOD register of all BE learners, assigned plans & dates.', tags: ['HOD Report', 'Printable'], badge: 'standard', color: '#b91c1c', bg: '#fef2f2', metric: `${data.be} BE obs` },
      { id: 'stream-compare', tier: 'tier4', tierLabel: 'Tier 4 — Admin Ops', href: '/dashboard/exams/cbc-reports/stream-comparison', title: 'Stream Comparison Matrix', desc: 'Side-by-side stream performance & parity benchmarking.', tags: ['Streaming', 'HOD'], badge: 'standard', color: '#2563eb', bg: '#eff6ff', metric: `${data.streamParityRows.length} streams` },
      { id: 'grade-progress', tier: 'tier4', tierLabel: 'Tier 4 — Admin Ops', href: '/dashboard/exams/cbc-reports/grade-progress', title: 'Grade Progress One-Pager', desc: 'Executive Board summary per Grade: roll, assessed %, EE/ME/AE/BE.', tags: ['BoM / PTA', 'One-Pager'], badge: 'standard', color: '#0f766e', bg: '#f0fdfa', metric: `${data.classRows.length} grades` },
    ],
    [data]
  );

  const visibleReports = useMemo(() => {
    const q = dirSearch.trim().toLowerCase();
    return ALL_REPORTS.filter((r) => {
      if (tierFilter !== 'ALL' && r.tier !== tierFilter) return false;
      if (q && !`${r.title} ${r.desc} ${r.tags.join(' ')}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [ALL_REPORTS, tierFilter, dirSearch]);

  return (
    <div className="space-y-4">
      <div className="bg-white/95 rounded-2xl border border-slate-200/80 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div className="flex items-center gap-1.5 flex-wrap">
          {[
            ['ALL', 'All 21 Reports'],
            ['tier1', 'Tier 1: Core'],
            ['tier2', 'Tier 2: Intelligence'],
            ['tier3', 'Tier 3: Innovations'],
            ['tier4', 'Tier 4: Admin Ops'],
          ].map(([id, lbl]) => (
            <button
              type="button"
              key={id}
              onClick={() => setTierFilter(id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                tierFilter === id ? 'bg-blue-600 text-white shadow-xs' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {lbl}
            </button>
          ))}
        </div>
        <div className="relative w-full sm:w-64">
          <FiSearch size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            value={dirSearch}
            onChange={(e) => setDirSearch(e.target.value)}
            placeholder="Find report or tag..."
            className="w-full pl-8 pr-3 py-1.5 text-xs font-semibold border border-slate-200 rounded-xl bg-white focus:outline-none focus:border-blue-500"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
        {visibleReports.map((r) => (
          <Link
            key={r.id}
            href={r.href}
            className="group bg-white/95 rounded-[20px] border border-slate-200/80 hover:border-blue-300 hover:shadow-[0_12px_28px_-8px_rgba(37,99,235,0.2)] hover:-translate-y-0.5 p-4 flex flex-col justify-between transition-all"
          >
            <div>
              <div className="flex items-start justify-between gap-2 mb-2.5">
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black" style={{ background: r.bg, color: r.color }}>
                  {r.tierLabel}
                </span>
                {r.metric && (
                  <span className="text-[10.5px] font-black text-slate-700 bg-slate-100 px-2 py-0.5 rounded-lg">
                    {r.metric}
                  </span>
                )}
              </div>
              <h3 className="text-sm font-black text-slate-900 group-hover:text-blue-700 transition-colors">{r.title}</h3>
              <p className="text-[11.5px] text-slate-500 mt-1 leading-relaxed">{r.desc}</p>
            </div>
            <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between gap-2">
              <div className="flex flex-wrap gap-1">
                {r.tags.map((tg) => (
                  <span key={tg} className="text-[9.5px] font-bold px-2 py-0.5 rounded bg-slate-50 text-slate-500 border border-slate-200/70">
                    {tg}
                  </span>
                ))}
              </div>
              <span className="text-xs font-black text-blue-600 inline-flex items-center gap-0.5 shrink-0">
                Open <FiArrowRight size={12} />
              </span>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}

/* ═════════════════════════════════════════════════════════════════════════════
 * 4. TAB 2 — LIVE PRINTABLE BROADSHEET (SIZABLE PAGINATION + SIDE-BY-SIDE FILTERS)
 * ═════════════════════════════════════════════════════════════════════════════ */
export function UltraLiveBroadsheetTab({
  data,
  onOpenStudent,
}: {
  data: CbcAnalyticsDashboardData;
  onOpenStudent: (st: any) => void;
}) {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState<number>(10);
  const [rubricFilter, setRubricFilter] = useState<string>('ALL');

  const filteredRows = useMemo(() => {
    const arr =
      rubricFilter === 'ALL'
        ? data.learnerRows
        : data.learnerRows.filter((l) => l.dominantRubric === rubricFilter);
    return [...arr].sort((a, b) => b.meanPts - a.meanPts || b.masteryPct - a.masteryPct);
  }, [data.learnerRows, rubricFilter]);

  const pagedRows = useMemo(
    () => filteredRows.slice((page - 1) * pageSize, page * pageSize),
    [filteredRows, page, pageSize]
  );

  return (
    <div className="space-y-3.5">
      {/* Side-by-Side Controls Bar */}
      <div className="bg-white/95 rounded-2xl border border-slate-200/80 p-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="text-[10.5px] font-black uppercase tracking-wider text-slate-500 mr-1">Filter Dominant Rubric:</span>
          {(['ALL', 'EE', 'ME', 'AE', 'BE'] as const).map((rk) => (
            <button
              type="button"
              key={rk}
              onClick={() => {
                setRubricFilter(rk);
                setPage(1);
              }}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-black border transition ${
                rubricFilter === rk
                  ? 'bg-blue-600 text-white border-blue-600'
                  : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
              }`}
            >
              {rk}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <Link href="/dashboard/exams/cbc-reports/broadsheet" className="text-xs font-bold text-blue-600 hover:underline inline-flex items-center gap-1">
            Dedicated Broadsheet <FiExternalLink size={11} />
          </Link>
        </div>
      </div>

      <UltraSizablePaginationBar
        totalItems={filteredRows.length}
        pageSize={pageSize}
        onPageSizeChange={setPageSize}
        currentPage={page}
        onPageChange={setPage}
        itemLabel="broadsheet learners"
      />

      <div className="bg-white/95 rounded-[20px] border border-slate-200/80 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="bg-slate-50 text-[10px] font-black uppercase tracking-wider text-slate-500 border-b border-slate-200">
                <th className="text-left px-3 py-2.5">Rank</th>
                <th className="text-left px-3 py-2.5 sticky left-0 bg-slate-50">Learner</th>
                <th className="text-left px-3 py-2.5">Class / Stream</th>
                <th className="text-left px-3 py-2.5">Pathway</th>
                <th className="text-center px-2.5 py-2.5">EE</th>
                <th className="text-center px-2.5 py-2.5">ME</th>
                <th className="text-center px-2.5 py-2.5">AE</th>
                <th className="text-center px-2.5 py-2.5">BE</th>
                <th className="text-center px-2.5 py-2.5">Dom.</th>
                <th className="text-center px-2.5 py-2.5">Mean / 4</th>
                <th className="text-center px-2.5 py-2.5">EE+ME %</th>
                <th className="text-left px-3 py-2.5">MoH Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {pagedRows.map((lr, idx) => {
                const rank = (page - 1) * pageSize + idx + 1;
                return (
                  <tr key={lr.studentId} className="hover:bg-blue-50/35">
                    <td className="px-3 py-2 font-black text-slate-500">#{rank}</td>
                    <td className="px-3 py-2 sticky left-0 bg-white">
                      <button type="button" onClick={() => onOpenStudent(lr.rawStudent)} className="text-left group">
                        <p className="font-bold text-slate-800 group-hover:text-blue-700">{lr.fullName}</p>
                        <p className="text-[10px] text-slate-400">{lr.admissionNumber}</p>
                      </button>
                    </td>
                    <td className="px-3 py-2 text-slate-600 font-semibold">{lr.formName} • {lr.streamName}</td>
                    <td className="px-3 py-2"><span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-sky-50 text-sky-700">{lr.pathway}</span></td>
                    <td className="px-2.5 py-2 text-center font-black text-emerald-700">{lr.ee}</td>
                    <td className="px-2.5 py-2 text-center font-black text-blue-700">{lr.me}</td>
                    <td className="px-2.5 py-2 text-center font-black text-amber-700">{lr.ae}</td>
                    <td className="px-2.5 py-2 text-center font-black text-rose-700">{lr.be}</td>
                    <td className="px-2.5 py-2 text-center">
                      {lr.dominantRubric !== 'N/A' ? (
                        <span className="px-2 py-0.5 rounded-md text-[10px] font-black border" style={{ background: RUBRIC[lr.dominantRubric].bg, color: RUBRIC[lr.dominantRubric].color, borderColor: RUBRIC[lr.dominantRubric].border }}>
                          {lr.dominantRubric}
                        </span>
                      ) : '—'}
                    </td>
                    <td className="px-2.5 py-2 text-center font-black">{lr.meanPts}</td>
                    <td className="px-2.5 py-2 text-center font-black text-blue-700">{lr.masteryPct}%</td>
                    <td className="px-3 py-2">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${lr.mohStatus === 'Clear' ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-100 text-rose-700'}`}>
                        {lr.mohStatus}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <UltraSizablePaginationBar
        totalItems={filteredRows.length}
        pageSize={pageSize}
        onPageSizeChange={setPageSize}
        currentPage={page}
        onPageChange={setPage}
        itemLabel="broadsheet learners"
      />
    </div>
  );
}

/* ═════════════════════════════════════════════════════════════════════════════
 * 5. TAB 3 — SIDE-BY-SIDE MERIT LIST & LIVE PRINTABLE KNEC TRANSCRIPT PREVIEW
 * ═════════════════════════════════════════════════════════════════════════════ */
export function UltraReportsTranscriptsTab({
  data,
  schoolName,
  termLabel,
  onOpenStudent,
}: {
  data: CbcAnalyticsDashboardData;
  schoolName: string;
  termLabel: string;
  onOpenStudent: (st: any) => void;
}) {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState<number>(10);
  const [selectedLearnerId, setSelectedLearnerId] = useState<number | null>(null);

  const ranked = useMemo(
    () => [...data.learnerRows].sort((a, b) => b.ee - a.ee || b.me - a.me || b.meanPts - a.meanPts),
    [data.learnerRows]
  );

  const paged = useMemo(
    () => ranked.slice((page - 1) * pageSize, page * pageSize),
    [ranked, page, pageSize]
  );

  const previewLearner: AnalyticsLearnerRow | undefined =
    ranked.find((r) => r.studentId === selectedLearnerId) || paged[0];

  return (
    <div className="space-y-3.5">
      <UltraSizablePaginationBar
        totalItems={ranked.length}
        pageSize={pageSize}
        onPageSizeChange={setPageSize}
        currentPage={page}
        onPageChange={setPage}
        itemLabel="merit candidates"
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Left: Ranked Candidates List */}
        <div className="lg:col-span-6 bg-white/95 rounded-[20px] border border-slate-200/80 overflow-hidden no-print">
          <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
            <h4 className="text-xs font-black uppercase tracking-wider text-slate-700">CBC Merit Ranking (Click to Preview Transcript)</h4>
            <Link href="/dashboard/exams/cbc-report-cards" className="text-[11px] font-bold text-blue-600 hover:underline">
              Bulk Print →
            </Link>
          </div>
          <div className="divide-y divide-slate-100">
            {paged.map((lr, idx) => {
              const rank = (page - 1) * pageSize + idx + 1;
              const isSel = previewLearner?.studentId === lr.studentId;
              return (
                <button
                  type="button"
                  key={lr.studentId}
                  onClick={() => setSelectedLearnerId(lr.studentId)}
                  className={`w-full px-4 py-2.5 text-left flex items-center justify-between gap-2 transition ${
                    isSel ? 'bg-blue-50/90 border-l-4 border-blue-600' : 'hover:bg-slate-50'
                  }`}
                >
                  <div className="min-w-0">
                    <p className="text-xs font-black text-slate-800 truncate">
                      <span className="text-blue-700 mr-1.5">#{rank}</span>
                      {lr.fullName}
                    </p>
                    <p className="text-[10px] text-slate-400">
                      {lr.admissionNumber} • {lr.formName} ({lr.streamName}) • {lr.pathway}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-xs font-black text-slate-900">{lr.masteryPct}% ({lr.meanPts}/4)</p>
                    <p className="text-[9.5px] font-bold text-emerald-700">EE:{lr.ee} ME:{lr.me} AE:{lr.ae} BE:{lr.be}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right: Printable Official KICD / KNEC Learner Transcript */}
        <div className="lg:col-span-6 bg-white rounded-[22px] border border-slate-200 shadow-sm p-5 space-y-4">
          {previewLearner ? (
            <>
              <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
                <div>
                  <p className="text-[10px] font-black uppercase tracking-wider text-emerald-700">{schoolName}</p>
                  <h3 className="text-base font-black text-slate-900 mt-0.5">
                    KNEC / KICD CBC LEARNER TRANSCRIPT
                  </h3>
                  <p className="text-xs text-slate-500">
                    {previewLearner.fullName} • {previewLearner.admissionNumber} • {termLabel}
                  </p>
                </div>
                <div className="flex items-center gap-1.5 no-print">
                  <button
                    type="button"
                    onClick={() => onOpenStudent(previewLearner.rawStudent)}
                    className="px-2.5 py-1.5 rounded-xl bg-blue-50 text-blue-700 text-[11px] font-bold"
                  >
                    Dossier & Remarks
                  </button>
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="px-2.5 py-1.5 rounded-xl bg-slate-900 text-white text-[11px] font-bold inline-flex items-center gap-1"
                  >
                    <FiPrinter size={12} /> Print
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                  <p className="text-[10px] font-bold text-slate-400">DOMINANT LEVEL</p>
                  <p className="text-lg font-black text-blue-700">{previewLearner.dominantRubric}</p>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                  <p className="text-[10px] font-bold text-slate-400">EE + ME MASTERY</p>
                  <p className="text-lg font-black text-emerald-700">{previewLearner.masteryPct}%</p>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                  <p className="text-[10px] font-bold text-slate-400">ATTENDANCE & MoH</p>
                  <p className="text-sm font-black text-slate-800">{previewLearner.attendancePct}% • {previewLearner.mohStatus}</p>
                </div>
              </div>

              <div className="space-y-1.5">
                <p className="text-[10.5px] font-black uppercase tracking-wider text-slate-500">Core Competency Alignment Profile</p>
                {data.competencies.map((cc) => (
                  <div key={cc.id} className="flex items-center gap-2 text-xs">
                    <span className="w-28 font-bold text-slate-700 truncate">{cc.shortName}</span>
                    <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div className="h-full rounded-full" style={{ width: `${Math.min(100, Math.round((previewLearner.masteryPct || cc.achievedPct) * 0.6 + cc.achievedPct * 0.4))}%`, background: cc.color }} />
                    </div>
                    <span className="text-[10.5px] font-black text-slate-700 w-9 text-right">{cc.code}</span>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <p className="text-xs text-slate-400 py-8 text-center">Select a learner to preview transcript.</p>
          )}
        </div>
      </div>
    </div>
  );
}

/* ═════════════════════════════════════════════════════════════════════════════
 * 6. TAB 4 — SBA, KPSEA & MARKS COMPLETION AUDIT VAULT
 * ═════════════════════════════════════════════════════════════════════════════ */
export function UltraReportsSbaAuditTab({
  data,
  onInspectTable,
}: {
  data: CbcAnalyticsDashboardData;
  onInspectTable: (t: string) => void;
}) {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white/95 rounded-[20px] border border-slate-200/80 p-4">
          <div className="flex items-center justify-between mb-2">
            <h4 className="text-xs font-black uppercase tracking-wider text-slate-700">Live Database Records by Assessment Domain</h4>
            <Link href="/dashboard/exams/cbc-reports/sba-audit" className="text-xs font-bold text-blue-600 hover:underline inline-flex items-center gap-1">
              SBA Audit Module <FiExternalLink size={11} />
            </Link>
          </div>
          <div className="h-[220px]">
            <Bar
              data={{
                labels: ['SBA Tasks', 'SBA Scores', 'SBA Evidence', 'JSS Marks', 'KPSEA', 'Lesson Plans', 'KICD Align'],
                datasets: [
                  {
                    label: 'Logged Records',
                    data: [
                      data.sbaTasksCount,
                      data.sbaScoresCount,
                      data.sbaEvidenceCount,
                      data.jssMarksCount,
                      data.kpseaCount,
                      data.lessonPlansCount,
                      data.connectedTables.find((t) => t.table === 'school_kicd_alignment')?.count || 0,
                    ],
                    backgroundColor: ['#0d9488', '#2563eb', '#7c3aed', '#0891b2', '#d97706', '#059669', '#4f46e5'],
                    borderRadius: 8,
                  },
                ],
              }}
              options={{ maintainAspectRatio: false, plugins: { legend: { display: false } } }}
            />
          </div>
        </div>

        <div className="bg-white/95 rounded-[20px] border border-slate-200/80 p-4 space-y-2.5">
          <h4 className="text-xs font-black uppercase tracking-wider text-slate-700">Click Any Compliance Table to Inspect Live Rows</h4>
          <div className="grid grid-cols-2 gap-2">
            {data.connectedTables.slice(0, 10).map((t) => (
              <button
                type="button"
                key={t.table}
                onClick={() => onInspectTable(t.table)}
                className="p-2.5 rounded-xl border border-slate-200 bg-slate-50/70 hover:bg-blue-50 text-left flex items-center justify-between transition"
              >
                <div className="min-w-0">
                  <p className="text-[11px] font-bold text-slate-800 truncate">{t.label}</p>
                  <p className="text-[9.5px] font-mono text-slate-400 truncate">{t.table}</p>
                </div>
                <span className="text-sm font-black text-blue-700 shrink-0 ml-2">{t.count}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ═════════════════════════════════════════════════════════════════════════════
 * 7. TAB 5 — COHORT, STREAM PARITY, GENDER & LEARNING AREA ANALYSIS
 * ═════════════════════════════════════════════════════════════════════════════ */
export function UltraReportsCohortsTab({ data }: { data: CbcAnalyticsDashboardData }) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <div className="bg-white/95 rounded-[20px] border border-slate-200/80 p-4">
        <div className="flex items-center justify-between mb-2">
          <h4 className="text-xs font-black uppercase tracking-wider text-slate-700">Senior Pathway Allocation & Mastery (%)</h4>
          <Link href="/dashboard/exams/cbc-reports/pathway-engine" className="text-xs font-bold text-blue-600 hover:underline">
            Pathway Engine →
          </Link>
        </div>
        <div className="h-[230px]">
          <Doughnut
            data={{
              labels: data.pathwayBreakdown.map((p) => `${p.pathway} (${p.students})`),
              datasets: [{ data: data.pathwayBreakdown.map((p) => p.students || 1), backgroundColor: ['#10b981', '#0ea5e9', '#d946ef', '#f59e0b'], borderWidth: 2, borderColor: '#fff' }],
            }}
            options={{ maintainAspectRatio: false, plugins: { legend: { position: 'right' } } }}
          />
        </div>
      </div>

      <div className="bg-white/95 rounded-[20px] border border-slate-200/80 p-4">
        <div className="flex items-center justify-between mb-2">
          <h4 className="text-xs font-black uppercase tracking-wider text-slate-700">Stream & Class Parity Linear Curve</h4>
          <Link href="/dashboard/exams/cbc-reports/stream-comparison" className="text-xs font-bold text-purple-600 hover:underline">
            Stream Battle →
          </Link>
        </div>
        <div className="h-[230px]">
          <Line
            data={{
              labels: data.streamParityRows.map((s) => s.streamName),
              datasets: [{ label: 'Stream EE+ME %', data: data.streamParityRows.map((s) => s.masteryPct), borderColor: '#7c3aed', backgroundColor: 'rgba(124,58,237,0.14)', fill: true, tension: 0.3 }],
            }}
            options={{ maintainAspectRatio: false, scales: { y: { min: 0, max: 100 } } }}
          />
        </div>
      </div>
    </div>
  );
}
