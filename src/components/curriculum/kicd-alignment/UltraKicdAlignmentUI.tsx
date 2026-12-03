'use client';

import React, { useMemo, useState } from 'react';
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
  FiArrowUpRight,
  FiAward,
  FiBarChart2,
  FiBookOpen,
  FiCheckCircle,
  FiCompass,
  FiDatabase,
  FiEdit2,
  FiExternalLink,
  FiEye,
  FiFileText,
  FiGrid,
  FiLayers,
  FiPlus,
  FiPrinter,
  FiShield,
  FiTarget,
  FiTrash2,
  FiTrendingUp,
  FiX,
} from 'react-icons/fi';
import { UltraSizablePaginationBar } from '@/components/exams/cbc-reports/UltraCbcReportsUI';
import { CBC_SENIOR_DATA } from '@/components/curriculum/cbc-tracking/KicdCurriculumCatalog';
import {
  KICD_844_AREAS,
  Kicd844SubjectStat,
  KicdAlignmentDashboardData,
} from './KicdAlignmentEngine';
import type { PrincipalReportPayload } from '@/components/exams/principal-report/types';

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

export type UltraKicdTab = '844' | 'cbc' | 'logs' | 'badges' | 'vault' | 'reports';

/* ═════════════════════════════════════════════════════════════════════════════
 * 1. /dashboard-STYLE GLOSSY ORB CLICKABLE KICD CARDS (8 KPI CARDS)
 * ═════════════════════════════════════════════════════════════════════════════ */
export function UltraKicdOrbCards({ data }: { data: KicdAlignmentDashboardData }) {
  const cards = [
    {
      id: 'k-844',
      href: '/dashboard/syllabus-coverage',
      value: `${data.overall844Coverage}%`,
      label: '8-4-4 Syllabus Coverage',
      sub: `${data.complianceDistribution.compliant}/${KICD_844_AREAS.length} subjects >= 70% MoE min`,
      trend: data.overall844Coverage >= 70 ? 'KICD Compliant ↗' : 'Below 70% ↗',
      trendUp: data.overall844Coverage >= 70,
      tintHex: '#f0f7ff',
      strokeHex: '#3b82f6',
      orbRadial: 'radial-gradient(circle at 32% 28%, #93c5fd 0%, #3b82f6 42%, #1d4ed8 82%, #1e40af 100%)',
      orbShadow: '0 10px 24px -4px rgba(37,99,235,0.58), inset 0 2px 4px rgba(255,255,255,0.7), inset 0 -3px 5px rgba(0,0,0,0.22)',
      wavePath: 'M0,52 Q28,48 56,40 T108,28 T156,36 T200,18',
      icon: <FiBookOpen size={21} />,
    },
    {
      id: 'k-cbc',
      href: '/dashboard/curriculum/cbc-tracking',
      value: `${data.cbcAvgScore}%`,
      label: 'CBC KICD Score',
      sub: `${data.totalCbcObs} CBC LO rubric ratings across 21 areas`,
      trend: 'LO Tracking ↗',
      trendUp: data.cbcAvgScore >= 70,
      tintHex: '#ecfdf5',
      strokeHex: '#10b981',
      orbRadial: 'radial-gradient(circle at 32% 28%, #6ee7b7 0%, #10b981 44%, #059669 82%, #047857 100%)',
      orbShadow: '0 10px 24px -4px rgba(5,150,105,0.58), inset 0 2px 4px rgba(255,255,255,0.7), inset 0 -3px 5px rgba(0,0,0,0.22)',
      wavePath: 'M0,50 Q30,44 58,34 T108,26 T156,18 T200,12',
      icon: <FiCompass size={21} />,
    },
    {
      id: 'k-logs',
      href: '/dashboard/exams/cbc-reports/marks-completion',
      value: data.totalLogs,
      label: 'Alignment Coverage Logs',
      sub: `${data.verifiedLogsCount} verified assessments logged`,
      trend: 'Completion ↗',
      trendUp: data.totalLogs > 0,
      tintHex: '#faf5ff',
      strokeHex: '#8b5cf6',
      orbRadial: 'radial-gradient(circle at 32% 28%, #d8b4fe 0%, #a855f7 42%, #7c3aed 82%, #581c87 100%)',
      orbShadow: '0 10px 24px -4px rgba(124,58,237,0.58), inset 0 2px 4px rgba(255,255,255,0.7), inset 0 -3px 5px rgba(0,0,0,0.22)',
      wavePath: 'M0,54 Q28,40 60,36 T116,24 T162,28 T200,15',
      icon: <FiLayers size={21} />,
    },
    {
      id: 'k-plans',
      href: '/dashboard/curriculum/kicd-lesson-plans',
      value: data.lessonPlansCount,
      label: 'KICD Lesson Plans',
      sub: `${data.topicsCount} syllabus topics tracked`,
      trend: 'Lesson Plans ↗',
      trendUp: true,
      tintHex: '#f0fdfa',
      strokeHex: '#0d9488',
      orbRadial: 'radial-gradient(circle at 32% 28%, #5eead4 0%, #14b8a6 44%, #0d9488 82%, #115e59 100%)',
      orbShadow: '0 10px 24px -4px rgba(13,148,136,0.58), inset 0 2px 4px rgba(255,255,255,0.7), inset 0 -3px 5px rgba(0,0,0,0.22)',
      wavePath: 'M0,48 Q35,44 70,32 T125,24 T170,18 T200,12',
      icon: <FiFileText size={21} />,
    },
    {
      id: 'k-schemes',
      href: '/dashboard/curriculum/cbc-schemes',
      value: data.schemesCount,
      label: 'CBC Schemes of Work',
      sub: `Termly KICD lesson distribution`,
      trend: 'CBC Schemes ↗',
      trendUp: data.schemesCount > 0,
      tintHex: '#ecfeff',
      strokeHex: '#0891b2',
      orbRadial: 'radial-gradient(circle at 32% 28%, #67e8f9 0%, #06b6d4 44%, #0891b2 82%, #155e75 100%)',
      orbShadow: '0 10px 24px -4px rgba(8,145,178,0.55), inset 0 2px 4px rgba(255,255,255,0.7), inset 0 -3px 5px rgba(0,0,0,0.22)',
      wavePath: 'M0,50 Q35,38 75,34 T130,22 T175,18 T200,14',
      icon: <FiGrid size={21} />,
    },
    {
      id: 'k-badges',
      href: '/dashboard/schemes',
      value: `${data.earnedBadgesCount}/${data.badges.length}`,
      label: 'KICD Ministry Badges',
      sub: `${data.badges.filter((b) => b.earned).map((b) => b.icon).join(' ') || 'Log coverage to unlock'}`,
      trend: data.earnedBadgesCount > 0 ? 'Earned ↗' : 'Unlock ↗',
      trendUp: data.earnedBadgesCount > 0,
      tintHex: '#fffbeb',
      strokeHex: '#f59e0b',
      orbRadial: 'radial-gradient(circle at 32% 28%, #fde68a 0%, #fbbf24 42%, #f59e0b 82%, #b45309 100%)',
      orbShadow: '0 10px 24px -4px rgba(245,158,11,0.58), inset 0 2px 4px rgba(255,255,255,0.75), inset 0 -3px 5px rgba(0,0,0,0.2)',
      wavePath: 'M0,54 Q35,50 72,44 T125,36 T170,26 T200,18',
      icon: <FiAward size={21} />,
    },
    {
      id: 'k-comp',
      href: '/dashboard/exams/cbc-marks/competency',
      value: `${Math.round(data.competencies.reduce((s, c) => s + c.achievedPct, 0) / Math.max(1, data.competencies.length))}%`,
      label: '7 BECF Competencies',
      sub: `${data.pcis.length} KICD PCIs monitored`,
      trend: 'Competencies ↗',
      trendUp: true,
      tintHex: '#fff1f2',
      strokeHex: '#e11d48',
      orbRadial: 'radial-gradient(circle at 32% 28%, #fda4af 0%, #f43f5e 44%, #e11d48 82%, #9f1239 100%)',
      orbShadow: '0 10px 24px -4px rgba(225,29,72,0.55), inset 0 2px 4px rgba(255,255,255,0.7), inset 0 -3px 5px rgba(0,0,0,0.22)',
      wavePath: 'M0,46 Q30,48 65,36 T115,40 T165,24 T200,26',
      icon: <FiTarget size={21} />,
    },
    {
      id: 'k-analytics',
      href: '/dashboard/exams/cbc-analytics',
      value: data.overall844Coverage >= 70 || data.cbcAvgScore >= 70 ? 'Compliant' : 'Monitor',
      label: 'DQASO Audit Readiness',
      sub: `MoE 70% threshold across tracks`,
      trend: 'CBC Analytics ↗',
      trendUp: data.overall844Coverage >= 70 || data.cbcAvgScore >= 70,
      tintHex: '#eef2ff',
      strokeHex: '#4f46e5',
      orbRadial: 'radial-gradient(circle at 32% 28%, #a5b4fc 0%, #6366f1 44%, #4f46e5 82%, #3730a3 100%)',
      orbShadow: '0 10px 24px -4px rgba(79,70,229,0.58), inset 0 2px 4px rgba(255,255,255,0.7), inset 0 -3px 5px rgba(0,0,0,0.22)',
      wavePath: 'M0,52 Q30,44 65,36 T120,26 T165,20 T200,14',
      icon: <FiShield size={21} />,
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
      {cards.map((c) => (
        <Link
          key={c.id}
          href={c.href}
          className="group relative border border-white/95 rounded-[22px] px-4 py-3.5 shadow-[0_4px_24px_rgba(20,50,120,0.06),0_1px_3px_rgba(0,0,0,0.03)] hover:shadow-[0_12px_32px_rgba(37,99,235,0.16)] hover:-translate-y-0.5 transition-all duration-200 overflow-hidden flex items-center justify-between min-h-[90px]"
          style={{ background: `linear-gradient(180deg, #ffffff 0%, #ffffff 55%, ${c.tintHex} 100%)` }}
        >
          <div className="flex items-center gap-3.5 relative z-10 min-w-0 pr-2">
            <div
              className="w-[46px] h-[46px] rounded-full flex items-center justify-center text-white shrink-0 transition-transform duration-200 group-hover:scale-105"
              style={{ background: c.orbRadial, boxShadow: c.orbShadow }}
            >
              {c.icon}
            </div>
            <div className="min-w-0">
              <p className="text-[21px] font-black text-slate-800 tracking-tight leading-none truncate">{c.value}</p>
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
                <linearGradient id={`ks-${c.id}`} x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor={c.strokeHex} stopOpacity="0" />
                  <stop offset="28%" stopColor={c.strokeHex} stopOpacity="0.55" />
                  <stop offset="100%" stopColor={c.strokeHex} stopOpacity="1" />
                </linearGradient>
                <linearGradient id={`ka-${c.id}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={c.strokeHex} stopOpacity="0.22" />
                  <stop offset="100%" stopColor={c.strokeHex} stopOpacity="0.01" />
                </linearGradient>
              </defs>
              <path d={`${c.wavePath} L200,60 L0,60 Z`} fill={`url(#ka-${c.id})`} />
              <path d={c.wavePath} fill="none" stroke={`url(#ks-${c.id})`} strokeWidth="2.4" strokeLinecap="round" />
            </svg>
          </div>
        </Link>
      ))}
    </div>
  );
}

/* ═════════════════════════════════════════════════════════════════════════════
 * 1B. AUDIT BOARD BADGES BANNER + PERSISTENT RIGHT COMPLIANCE SIDE-RAIL
 * ═════════════════════════════════════════════════════════════════════════════ */
export function UltraKicdAuditBadgesBanner({ data }: { data: KicdAlignmentDashboardData }) {
  return (
    <div className="bg-gradient-to-r from-[#064e3b] via-[#065f46] to-[#0f172a] rounded-[20px] p-4 text-white shadow-md grid grid-cols-1 lg:grid-cols-12 gap-3.5 items-center no-print">
      <div className="lg:col-span-5 space-y-2">
        <div className="flex items-center justify-between text-xs font-black">
          <span className="text-emerald-200 uppercase tracking-wider text-[10px]">Kenya MoE 70% Syllabus Mandate</span>
          <span className="text-emerald-300">{data.overall844Coverage >= 70 || data.cbcAvgScore >= 70 ? 'COMPLIANT ✓' : 'MONITOR'}</span>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="bg-white/10 rounded-xl px-3 py-2">
            <p className="text-[10px] text-white/70 font-bold">8-4-4 Coverage</p>
            <p className="text-lg font-black text-white tabular-nums">{data.overall844Coverage}%</p>
            <div className="h-1.5 bg-white/15 rounded-full mt-1 overflow-hidden">
              <div className="h-full bg-emerald-400 rounded-full" style={{ width: `${Math.min(100, data.overall844Coverage)}%` }} />
            </div>
          </div>
          <div className="bg-white/10 rounded-xl px-3 py-2">
            <p className="text-[10px] text-white/70 font-bold">CBC KICD Score</p>
            <p className="text-lg font-black text-cyan-200 tabular-nums">{data.cbcAvgScore}%</p>
            <div className="h-1.5 bg-white/15 rounded-full mt-1 overflow-hidden">
              <div className="h-full bg-cyan-400 rounded-full" style={{ width: `${Math.min(100, data.cbcAvgScore)}%` }} />
            </div>
          </div>
        </div>
      </div>

      <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-5 gap-2">
        {data.badges.map((b) => (
          <div
            key={b.id}
            className={`rounded-xl p-2.5 text-center border transition ${
              b.earned ? 'bg-white/15 border-emerald-300/60' : 'bg-white/5 border-white/10 opacity-60'
            }`}
          >
            <div className="text-xl">{b.icon}</div>
            <p className="text-[10.5px] font-black text-white leading-tight mt-1">{b.name}</p>
            <p className="text-[9px] text-emerald-200 mt-0.5">{b.earned ? 'Earned ✓' : `${b.threshold}% Req`}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

export function UltraKicdRightAuditSidebar({ data }: { data: KicdAlignmentDashboardData }) {
  const topSubjects = useMemo(
    () => [...data.subject844Stats].sort((a, b) => b.avgPct - a.avgPct || b.totalLogs - a.totalLogs).slice(0, 6),
    [data.subject844Stats]
  );

  return (
    <div className="space-y-3.5 sticky top-24">
      <div className="bg-white/95 rounded-[20px] border border-slate-200/80 p-4 shadow-xs">
        <div className="flex items-center justify-between mb-2">
          <h4 className="text-xs font-black uppercase tracking-wider text-slate-700">MoE 70% Audit Gauge</h4>
          <span className="text-[10.5px] font-black text-blue-700">{data.totalLogs} logs</span>
        </div>
        <div className="h-[165px]">
          <Doughnut
            data={{
              labels: ['Compliant', 'Developing', 'Behind', 'Unlogged'],
              datasets: [
                {
                  data: [
                    data.complianceDistribution.compliant,
                    data.complianceDistribution.developing,
                    data.complianceDistribution.behind,
                    data.complianceDistribution.unlogged,
                  ],
                  backgroundColor: ['#059669', '#d97706', '#dc2626', '#94a3b8'],
                  borderWidth: 2,
                  borderColor: '#fff',
                },
              ],
            }}
            options={{ maintainAspectRatio: false, cutout: '64%', plugins: { legend: { position: 'right', labels: { boxWidth: 10, font: { size: 9.5 } } } } }}
          />
        </div>
      </div>

      <div className="bg-white/95 rounded-[20px] border border-slate-200/80 p-4 shadow-xs space-y-2">
        <div className="flex items-center justify-between">
          <h4 className="text-xs font-black uppercase tracking-wider text-slate-700">Department Leaderboard</h4>
          <Link href="/dashboard/syllabus-coverage" className="text-[10.5px] font-bold text-blue-600 hover:underline">
            Syllabus →
          </Link>
        </div>
        {topSubjects.map((s, idx) => (
          <div key={s.code} className="flex items-center justify-between px-2.5 py-1.5 rounded-xl bg-slate-50 border border-slate-100 text-xs">
            <span className="font-bold text-slate-800 truncate">
              <span className="text-blue-700 font-black mr-1.5">#{idx + 1}</span>
              {s.name}
            </span>
            <span className="font-black text-emerald-700 shrink-0">{s.avgPct}%</span>
          </div>
        ))}
      </div>

      <div className="bg-white/95 rounded-[20px] border border-slate-200/80 p-3.5 shadow-xs space-y-1.5">
        <p className="text-[10px] font-black uppercase tracking-wider text-slate-500">Connected KICD Modules</p>
        {[
          { label: 'Lesson Plans Planner', count: data.lessonPlansCount, href: '/dashboard/curriculum/kicd-lesson-plans' },
          { label: 'CBC Schemes of Work', count: data.schemesCount, href: '/dashboard/curriculum/cbc-schemes' },
          { label: 'CBC LO Matrix Studio', count: data.totalCbcObs, href: '/dashboard/curriculum/cbc-tracking' },
        ].map((lnk) => (
          <Link
            key={lnk.href}
            href={lnk.href}
            className="flex items-center justify-between px-3 py-2 rounded-xl bg-slate-50 hover:bg-blue-50 text-xs font-bold text-slate-700 hover:text-blue-700 transition"
          >
            <span>{lnk.label}</span>
            <span className="text-[10.5px] font-black text-blue-700 inline-flex items-center gap-1">
              {lnk.count} <FiArrowUpRight size={11} />
            </span>
          </Link>
        ))}
      </div>
    </div>
  );
}

/* ═════════════════════════════════════════════════════════════════════════════
 * 2. ALWAYS-VISIBLE SIDE-BY-SIDE KICD TRENDS & COMPLIANCE CHARTS
 * ═════════════════════════════════════════════════════════════════════════════ */
export function UltraKicdChartsStrip({ data }: { data: KicdAlignmentDashboardData }) {
  const line844 = useMemo(() => {
    const list = KICD_844_AREAS.map((a) => data.subject844Stats.find((s) => s.code === a.code)?.avgPct || 0);
    return {
      labels: KICD_844_AREAS.map((a) => a.code),
      datasets: [
        {
          label: 'Syllabus Coverage %',
          data: list,
          borderColor: '#2563eb',
          backgroundColor: 'rgba(37,99,235,0.14)',
          fill: true,
          tension: 0.35,
          borderWidth: 2.4,
        },
        {
          label: 'MoE 70% Mandate',
          data: KICD_844_AREAS.map(() => 70),
          borderColor: '#10b981',
          borderDash: [4, 4],
          pointRadius: 0,
          borderWidth: 1.8,
        },
      ],
    };
  }, [data.subject844Stats]);

  const pathwayBar = useMemo(
    () => ({
      labels: data.pathwayAverages.map((p) => p.pathway),
      datasets: [
        {
          label: 'KICD / CBC Score %',
          data: data.pathwayAverages.map((p) => p.avgScore),
          backgroundColor: ['#10b981', '#0ea5e9', '#d946ef', '#f59e0b'],
          borderRadius: 8,
        },
      ],
    }),
    [data.pathwayAverages]
  );

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-3.5 no-print">
      <div className="bg-white/95 rounded-[20px] border border-white p-4 shadow-[0_6px_22px_-8px_rgba(30,58,138,0.1)]">
        <div className="flex items-center justify-between mb-2">
          <div>
            <h4 className="text-xs font-black text-slate-800">12-Subject Syllabus Linear Trajectory</h4>
            <p className="text-[10px] text-slate-400 font-semibold">Subject coverage % vs MoE 70% minimum mandate</p>
          </div>
          <Link href="/dashboard/syllabus-coverage" className="text-[10px] font-black text-blue-600 hover:underline inline-flex items-center gap-0.5">
            Syllabus <FiArrowUpRight size={11} />
          </Link>
        </div>
        <div className="h-[180px]">
          <Line data={line844} options={{ maintainAspectRatio: false, scales: { y: { min: 0, max: 100 } }, plugins: { legend: { position: 'bottom', labels: { boxWidth: 8, font: { size: 9.5 } } } } }} />
        </div>
      </div>

      <div className="bg-white/95 rounded-[20px] border border-white p-4 shadow-[0_6px_22px_-8px_rgba(30,58,138,0.1)]">
        <div className="flex items-center justify-between mb-2">
          <div>
            <h4 className="text-xs font-black text-slate-800">CBC Pathway Alignment & Score %</h4>
            <p className="text-[10px] text-slate-400 font-semibold">Senior School tracks alignment across 21 areas</p>
          </div>
          <Link href="/dashboard/curriculum/cbc-tracking" className="text-[10px] font-black text-emerald-600 hover:underline inline-flex items-center gap-0.5">
            LO Matrix <FiArrowUpRight size={11} />
          </Link>
        </div>
        <div className="h-[180px]">
          <Bar data={pathwayBar} options={{ maintainAspectRatio: false, scales: { y: { min: 0, max: 100 } }, plugins: { legend: { display: false } } }} />
        </div>
      </div>

      <div className="bg-white/95 rounded-[20px] border border-white p-4 shadow-[0_6px_22px_-8px_rgba(30,58,138,0.1)]">
        <div className="flex items-center justify-between mb-2">
          <div>
            <h4 className="text-xs font-black text-slate-800">7 BECF Core Competencies Radar</h4>
            <p className="text-[10px] text-slate-400 font-semibold">Subject-linked competency coverage vs 80% target</p>
          </div>
          <Link href="/dashboard/exams/cbc-reports/competency-wheel" className="text-[10px] font-black text-purple-600 hover:underline inline-flex items-center gap-0.5">
            Wheel <FiArrowUpRight size={11} />
          </Link>
        </div>
        <div className="h-[180px]">
          <Radar
            data={{
              labels: data.competencies.map((c) => c.shortName),
              datasets: [
                { label: 'Achieved', data: data.competencies.map((c) => c.achievedPct), backgroundColor: 'rgba(37,99,235,0.18)', borderColor: '#2563eb', borderWidth: 2 },
                { label: 'BECF 80%', data: data.competencies.map((c) => c.targetPct), backgroundColor: 'rgba(16,185,129,0.06)', borderColor: '#10b981', borderDash: [3, 3], borderWidth: 1.5 },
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
 * 3. TAB 1 — 8-4-4 KICD GRID + QUICK SUBJECT INSPECTOR & LOGGING
 * ═════════════════════════════════════════════════════════════════════════════ */
export function UltraKicd844Tab({
  data,
  onQuickLog,
  onInspectSubject,
}: {
  data: KicdAlignmentDashboardData;
  onQuickLog: (subjCode: string) => void;
  onInspectSubject: (subj: Kicd844SubjectStat) => void;
}) {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
        {data.subject844Stats.map((s) => {
          const badgeCls =
            s.status === 'Ahead'
              ? 'bg-emerald-100 text-emerald-700'
              : s.status === 'Compliant'
              ? 'bg-blue-100 text-blue-700'
              : s.status === 'Behind'
              ? 'bg-rose-100 text-rose-700'
              : 'bg-slate-100 text-slate-500';
          const barColor =
            s.avgPct >= 80 ? '#059669' : s.avgPct >= 70 ? '#2563eb' : s.avgPct >= 40 ? '#d97706' : '#dc2626';

          return (
            <div key={s.code} className="bg-white/95 rounded-[20px] border border-slate-200/80 p-4 shadow-xs hover:shadow-md transition-all flex flex-col justify-between space-y-3">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="px-2 py-0.5 rounded-lg bg-indigo-50 text-indigo-700 text-[10.5px] font-black">{s.code}</span>
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-black ${badgeCls}`}>{s.status}</span>
                </div>
                <h3 className="text-sm font-black text-slate-900 mt-1.5">{s.name}</h3>
                <p className="text-[10.5px] text-slate-500 font-semibold mt-0.5">
                  {s.strandsCovered}/{s.strands.length} strands covered • {s.totalLogs} logs • {s.lessonPlans} plans
                </p>

                <div className="mt-2.5">
                  <div className="flex justify-between text-[11px] font-black mb-1">
                    <span className="text-slate-600">Coverage</span>
                    <span style={{ color: barColor }}>{s.avgPct}%</span>
                  </div>
                  <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div className="h-full rounded-full transition-all" style={{ width: `${Math.min(100, s.avgPct)}%`, background: barColor }} />
                  </div>
                </div>

                <div className="flex flex-wrap gap-1 mt-2.5">
                  {s.strands.map((st) => (
                    <span key={st} className="text-[9.5px] px-2 py-0.5 rounded bg-slate-50 border border-slate-200/70 text-slate-600 font-semibold">
                      {st}
                    </span>
                  ))}
                </div>
              </div>

              <div className="pt-2.5 border-t border-slate-100 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => onInspectSubject(s)}
                  className="text-[11px] font-bold text-slate-600 hover:text-blue-700 inline-flex items-center gap-1"
                >
                  <FiEye size={12} /> Strand Details
                </button>
                <button
                  type="button"
                  onClick={() => onQuickLog(s.code)}
                  className="px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 hover:bg-blue-100 text-[11px] font-bold inline-flex items-center gap-1"
                >
                  <FiPlus size={11} /> Log Coverage
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ═════════════════════════════════════════════════════════════════════════════
 * 4. TAB 2 — CBC 21 SUBJECTS KICD + CORE COMPETENCIES & PCIs (SIZABLE PAGINATION)
 * ═════════════════════════════════════════════════════════════════════════════ */
export function UltraKicdCbcTab({
  data,
  onQuickLog,
}: {
  data: KicdAlignmentDashboardData;
  onQuickLog: (subjCode: string) => void;
}) {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const paged = useMemo(
    () => data.cbcSubjectStats.slice((page - 1) * pageSize, page * pageSize),
    [data.cbcSubjectStats, page, pageSize]
  );

  return (
    <div className="space-y-4">
      <UltraSizablePaginationBar
        totalItems={data.cbcSubjectStats.length}
        pageSize={pageSize}
        onPageSizeChange={setPageSize}
        currentPage={page}
        onPageChange={setPage}
        itemLabel="CBC learning areas"
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-8 bg-white/95 rounded-[20px] border border-slate-200/80 overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
            <h4 className="text-xs font-black uppercase tracking-wider text-slate-700">21 KICD CBC Learning Areas Alignment Audit</h4>
            <Link href="/dashboard/curriculum/cbc-tracking" className="text-[11px] font-bold text-blue-600 hover:underline">
              Open LO Matrix →
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-slate-50 text-[10px] font-black uppercase tracking-wider text-slate-500 border-b border-slate-200">
                  <th className="text-left px-3 py-2.5">Subject</th>
                  <th className="text-left px-3 py-2.5">Pathway</th>
                  <th className="text-center px-2 py-2.5">Rubrics (EE/ME/AE/BE)</th>
                  <th className="text-center px-2 py-2.5">KICD Score</th>
                  <th className="text-center px-2 py-2.5">Logs / Plans</th>
                  <th className="text-right px-3 py-2.5">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {paged.map((s) => (
                  <tr key={s.id} className="hover:bg-blue-50/35">
                    <td className="px-3 py-2 font-bold text-slate-800">
                      <span className="text-blue-700 font-black mr-1.5">{s.code}</span>
                      {s.name}
                    </td>
                    <td className="px-3 py-2"><span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-slate-100 text-slate-700">{s.pathway}</span></td>
                    <td className="px-2 py-2 text-center font-bold text-[10.5px]">
                      <span className="text-emerald-700">{s.ee}</span> / <span className="text-blue-700">{s.me}</span> /{' '}
                      <span className="text-amber-700">{s.ae}</span> / <span className="text-rose-700">{s.be}</span>
                    </td>
                    <td className="px-2 py-2 text-center font-black">{s.scorePct}%</td>
                    <td className="px-2 py-2 text-center font-semibold">{s.alignmentLogs} logs • {s.lessonPlans} plans</td>
                    <td className="px-3 py-2 text-right">
                      <button
                        type="button"
                        onClick={() => onQuickLog(s.code)}
                        className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 font-bold text-[11px] hover:bg-emerald-100"
                      >
                        + Log
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="lg:col-span-4 bg-white/95 rounded-[20px] border border-slate-200/80 p-4 space-y-2.5">
          <h4 className="text-xs font-black uppercase tracking-wider text-slate-700">KICD PCIs Integration Status</h4>
          {data.pcis.map((p) => (
            <div key={p.kicdCode} className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 space-y-1">
              <div className="flex items-center justify-between text-xs font-bold">
                <span className="text-slate-800 truncate">{p.kicdCode}: {p.name}</span>
                <span className="text-blue-700 font-black shrink-0">{p.coveragePct}%</span>
              </div>
              <p className="text-[10px] text-slate-500 truncate">{p.focus}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ═════════════════════════════════════════════════════════════════════════════
 * 5. TAB 3 — ALIGNMENT COVERAGE LEDGER (SIZABLE PAGINATION + EDIT/VERIFY/DELETE)
 * ═════════════════════════════════════════════════════════════════════════════ */
export function UltraKicdLogsTab({
  data,
  onNewLog,
  onEditLog,
  onToggleDone,
  onDeleteLog,
}: {
  data: KicdAlignmentDashboardData;
  onNewLog: () => void;
  onEditLog: (row: any) => void;
  onToggleDone: (row: any) => Promise<void>;
  onDeleteLog: (id: number) => Promise<void>;
}) {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const paged = useMemo(
    () => data.filteredLogs.slice((page - 1) * pageSize, page * pageSize),
    [data.filteredLogs, page, pageSize]
  );

  return (
    <div className="space-y-3.5">
      <div className="bg-white/95 rounded-2xl border border-slate-200/80 p-3 flex items-center justify-between flex-wrap gap-2">
        <div>
          <h3 className="text-sm font-black text-slate-900">KICD Alignment Ledger (school_kicd_alignment)</h3>
          <p className="text-[11px] text-slate-500">{data.filteredLogs.length} entries • Toggle verification, edit coverage %, or delete entries</p>
        </div>
        <button
          type="button"
          onClick={onNewLog}
          className="px-3.5 py-1.5 rounded-full bg-gradient-to-r from-blue-600 to-indigo-600 text-white text-xs font-bold inline-flex items-center gap-1"
        >
          <FiPlus size={12} /> Log New Coverage
        </button>
      </div>

      <UltraSizablePaginationBar
        totalItems={data.filteredLogs.length}
        pageSize={pageSize}
        onPageSizeChange={setPageSize}
        currentPage={page}
        onPageChange={setPage}
        itemLabel="alignment logs"
      />

      <div className="bg-white/95 rounded-[20px] border border-slate-200/80 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="bg-slate-50 text-[10px] font-black uppercase tracking-wider text-slate-500 border-b border-slate-200">
                <th className="text-left px-3 py-2.5">#</th>
                <th className="text-left px-3 py-2.5">Subject</th>
                <th className="text-left px-3 py-2.5">Strand</th>
                <th className="text-left px-3 py-2.5">Topic Covered</th>
                <th className="text-left px-3 py-2.5">KICD Ref</th>
                <th className="text-center px-3 py-2.5">Coverage %</th>
                <th className="text-center px-3 py-2.5">Verified</th>
                <th className="text-right px-4 py-2.5">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {paged.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-10 text-center text-slate-400 font-semibold">
                    No KICD alignment logs match your current filters. Click &quot;+ Log New Coverage&quot; to record syllabus coverage.
                  </td>
                </tr>
              ) : (
                paged.map((a: any, i: number) => (
                  <tr key={a.id} className="hover:bg-blue-50/30">
                    <td className="px-3 py-2 text-slate-400 font-bold">{(page - 1) * pageSize + i + 1}</td>
                    <td className="px-3 py-2"><span className="px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 font-black text-[10.5px]">{a.subject_code}</span></td>
                    <td className="px-3 py-2 font-bold text-slate-800">{a.strand}</td>
                    <td className="px-3 py-2 text-slate-700">{a.topic}</td>
                    <td className="px-3 py-2 font-mono text-[10.5px] text-slate-500">{a.kicd_ref || '—'}</td>
                    <td className="px-3 py-2 text-center font-black text-blue-700">{a.coverage_pct}%</td>
                    <td className="px-3 py-2 text-center">
                      <button
                        type="button"
                        onClick={() => onToggleDone(a)}
                        className={`px-2 py-0.5 rounded-full text-[10px] font-black border ${
                          a.assessment_done ? 'bg-emerald-100 text-emerald-700 border-emerald-200' : 'bg-amber-50 text-amber-700 border-amber-200'
                        }`}
                      >
                        {a.assessment_done ? 'Verified ✓' : 'Pending'}
                      </button>
                    </td>
                    <td className="px-4 py-2 text-right space-x-1">
                      <button type="button" onClick={() => onEditLog(a)} className="p-1.5 rounded-lg bg-slate-100 text-slate-600 hover:bg-blue-100 hover:text-blue-700" title="Edit Log">
                        <FiEdit2 size={12} />
                      </button>
                      <button type="button" onClick={() => onDeleteLog(a.id)} className="p-1.5 rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-100" title="Delete Log">
                        <FiTrash2 size={12} />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

/* ═════════════════════════════════════════════════════════════════════════════
 * 6. TAB 4 — KICD BADGES, DEPARTMENT LEADERBOARD & PRINTABLE AUDIT CERT
 * ═════════════════════════════════════════════════════════════════════════════ */
export function UltraKicdBadgesTab({
  data,
  schoolName,
}: {
  data: KicdAlignmentDashboardData;
  schoolName: string;
}) {
  const leaderboard = useMemo(
    () => [...data.subject844Stats].sort((a, b) => b.avgPct - a.avgPct || b.totalLogs - a.totalLogs),
    [data.subject844Stats]
  );

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        {data.badges.map((b) => (
          <div
            key={b.id}
            className={`rounded-[20px] border p-4 text-center space-y-1.5 transition ${
              b.earned ? 'bg-white border-emerald-300 shadow-sm' : 'bg-slate-50/80 border-slate-200 opacity-70'
            }`}
          >
            <div className="text-3xl">{b.icon}</div>
            <p className="text-xs font-black text-slate-900">{b.name}</p>
            <p className="text-[10.5px] text-slate-500">{b.criteria}</p>
            <span
              className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-black ${
                b.earned ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-600'
              }`}
            >
              {b.earned ? 'EARNED ✓' : 'IN PROGRESS'}
            </span>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white/95 rounded-[20px] border border-slate-200/80 p-4 space-y-2">
          <h4 className="text-xs font-black uppercase tracking-wider text-slate-700">Department Alignment Leaderboard</h4>
          {leaderboard.slice(0, 8).map((s, idx) => (
            <div key={s.code} className="flex items-center justify-between px-3 py-2 rounded-xl bg-slate-50 border border-slate-100 text-xs">
              <div className="flex items-center gap-2">
                <span className="font-black text-blue-700">#{idx + 1}</span>
                <span className="font-bold text-slate-800">{s.name} ({s.code})</span>
              </div>
              <span className="font-black text-emerald-700">{s.avgPct}%</span>
            </div>
          ))}
        </div>

        <div className="bg-white rounded-[20px] border-2 border-emerald-200 p-5 flex flex-col justify-between space-y-3">
          <div>
            <p className="text-[10px] font-black uppercase tracking-wider text-emerald-700">MINISTRY OF EDUCATION • KICD / DQASO</p>
            <h3 className="text-base font-black text-slate-900 mt-1">Curriculum Alignment Compliance Certificate</h3>
            <p className="text-xs text-slate-600 mt-1">
              Institution: <strong>{schoolName}</strong>
            </p>
            <p className="text-xs text-slate-600 mt-1">
              Measured 8-4-4 Coverage: <strong>{data.overall844Coverage}%</strong> • CBC KICD Score: <strong>{data.cbcAvgScore}%</strong> • Badges Earned:{' '}
              <strong>{data.earnedBadgesCount}/{data.badges.length}</strong>
            </p>
          </div>
          <button
            type="button"
            onClick={() => window.print()}
            className="no-print self-start px-4 py-1.5 rounded-full bg-emerald-600 text-white text-xs font-bold inline-flex items-center gap-1.5 hover:bg-emerald-700"
          >
            <FiPrinter size={12} /> Print Audit Certificate
          </button>
        </div>
      </div>
    </div>
  );
}

/* ═════════════════════════════════════════════════════════════════════════════
 * 7. TAB 5 — CURRICULUM DATABASE VAULT (LESSON PLANS, SCHEMES, TOPICS)
 * ═════════════════════════════════════════════════════════════════════════════ */
export function UltraKicdVaultTab({
  data,
  payload,
  onInspectTable,
}: {
  data: KicdAlignmentDashboardData;
  payload: PrincipalReportPayload | null;
  onInspectTable: (t: string) => void;
}) {
  const recentPlans = payload?.kicdLessonPlans || payload?.lessonPlans || [];

  return (
    <div className="space-y-4">
      <div className="bg-white/95 rounded-[20px] border border-slate-200/80 p-4 space-y-3">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div>
            <h3 className="text-sm font-black text-slate-900">KICD Curriculum, Schemes & Lesson Plans Live Tables</h3>
            <p className="text-[11px] text-slate-500">Click any database connector to inspect raw rows & export</p>
          </div>
          <div className="flex gap-2">
            <Link href="/dashboard/curriculum/kicd-lesson-plans" className="text-xs font-bold text-blue-600 hover:underline inline-flex items-center gap-1">
              Lesson Plans <FiExternalLink size={11} />
            </Link>
            <Link href="/dashboard/curriculum/cbc-schemes" className="text-xs font-bold text-emerald-600 hover:underline inline-flex items-center gap-1">
              CBC Schemes <FiExternalLink size={11} />
            </Link>
          </div>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {data.connectedTables.map((tb) => (
            <button
              type="button"
              key={tb.table}
              onClick={() => onInspectTable(tb.table)}
              className="p-3 rounded-2xl border border-slate-200 bg-slate-50/70 hover:bg-blue-50 text-left transition"
            >
              <div className="flex justify-between text-[10px] font-black uppercase text-blue-700">
                <span>{tb.label}</span>
                <FiEye size={12} />
              </div>
              <p className="text-xl font-black text-slate-900 mt-1">{tb.count}</p>
              <p className="text-[9.5px] font-mono text-slate-400 truncate">{tb.table}</p>
            </button>
          ))}
        </div>
      </div>

      {recentPlans.length > 0 && (
        <div className="bg-white/95 rounded-[20px] border border-slate-200/80 p-4 space-y-2">
          <h4 className="text-xs font-black uppercase tracking-wider text-slate-700">Recent KICD Lesson Plans ({recentPlans.length})</h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            {recentPlans.slice(0, 8).map((lp: any, idx: number) => (
              <div key={lp.id || idx} className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 text-xs flex justify-between items-center">
                <div>
                  <p className="font-bold text-slate-800">{lp.topic || lp.sub_strand || lp.title || `Lesson Plan #${lp.id}`}</p>
                  <p className="text-[10px] text-slate-500">{lp.subject_code || lp.learning_area || 'KICD'} • Week {lp.week_number || '—'}</p>
                </div>
                <span className="px-2 py-0.5 rounded bg-teal-50 text-teal-700 font-black text-[10px]">Plan Ready</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

/* ═════════════════════════════════════════════════════════════════════════════
 * 8. TAB 6 — COMPLIANCE ANALYTICS & PRINTABLE REPORT
 * ═════════════════════════════════════════════════════════════════════════════ */
export function UltraKicdReportsTab({ data }: { data: KicdAlignmentDashboardData }) {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white/95 rounded-[20px] border border-slate-200/80 p-4">
          <h4 className="text-xs font-black uppercase tracking-wider text-slate-700 mb-3">MoE Compliance Status Distribution</h4>
          <div className="h-[230px]">
            <Doughnut
              data={{
                labels: ['Compliant >=70%', 'Developing (40-69%)', 'Behind <40%', 'Unlogged'],
                datasets: [
                  {
                    data: [
                      data.complianceDistribution.compliant,
                      data.complianceDistribution.developing,
                      data.complianceDistribution.behind,
                      data.complianceDistribution.unlogged,
                    ],
                    backgroundColor: ['#059669', '#d97706', '#dc2626', '#94a3b8'],
                    borderWidth: 2,
                    borderColor: '#fff',
                  },
                ],
              }}
              options={{ maintainAspectRatio: false, plugins: { legend: { position: 'right' } } }}
            />
          </div>
        </div>

        <div className="bg-white/95 rounded-[20px] border border-slate-200/80 p-4">
          <h4 className="text-xs font-black uppercase tracking-wider text-slate-700 mb-3">8-4-4 vs CBC Senior Alignment Linear Comparison</h4>
          <div className="h-[230px]">
            <Line
              data={{
                labels: KICD_844_AREAS.map((a) => a.code),
                datasets: [
                  {
                    label: '8-4-4 Coverage %',
                    data: KICD_844_AREAS.map((a) => data.subject844Stats.find((s) => s.code === a.code)?.avgPct || 0),
                    borderColor: '#2563eb',
                    tension: 0.35,
                  },
                  {
                    label: 'MoE 70% Target',
                    data: KICD_844_AREAS.map(() => 70),
                    borderColor: '#10b981',
                    borderDash: [4, 4],
                    pointRadius: 0,
                  },
                ],
              }}
              options={{ maintainAspectRatio: false, scales: { y: { min: 0, max: 100 } } }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

/* ═════════════════════════════════════════════════════════════════════════════
 * 9. ENRICHED MODALS: DUAL 8-4-4/CBC LOG+EDIT MODAL & SUBJECT STRAND INSPECTOR
 * ═════════════════════════════════════════════════════════════════════════════ */
export function DualKicdAlignmentModal({
  open,
  editingRow,
  presetSubjectCode,
  terms,
  defaultTermId,
  onClose,
  onSave,
}: {
  open: boolean;
  editingRow: any | null;
  presetSubjectCode?: string;
  terms: any[];
  defaultTermId: string;
  onClose: () => void;
  onSave: (form: {
    id?: number;
    subject_code: string;
    strand: string;
    topic: string;
    kicd_ref: string;
    coverage_pct: number;
    assessment_done: boolean;
    notes: string;
    term_id: number | null;
  }) => Promise<void>;
}) {
  const [track, setTrack] = useState<'844' | 'CBC'>('844');
  const [subjectCode, setSubjectCode] = useState(editingRow?.subject_code || presetSubjectCode || 'ENG');
  const [strand, setStrand] = useState(editingRow?.strand || '');
  const [topic, setTopic] = useState(editingRow?.topic || '');
  const [kicdRef, setKicdRef] = useState(editingRow?.kicd_ref || 'KICD-2026-REF');
  const [coveragePct, setCoveragePct] = useState(String(editingRow?.coverage_pct ?? '75'));
  const [assessmentDone, setAssessmentDone] = useState(Boolean(editingRow?.assessment_done ?? true));
  const [notes, setNotes] = useState(editingRow?.notes || '');
  const [saving, setSaving] = useState(false);

  React.useEffect(() => {
    if (editingRow) {
      setSubjectCode(editingRow.subject_code || 'ENG');
      setStrand(editingRow.strand || '');
      setTopic(editingRow.topic || '');
      setKicdRef(editingRow.kicd_ref || '');
      setCoveragePct(String(editingRow.coverage_pct ?? 75));
      setAssessmentDone(Boolean(editingRow.assessment_done));
      setNotes(editingRow.notes || '');
    } else if (presetSubjectCode) {
      setSubjectCode(presetSubjectCode);
      setStrand('');
      setTopic('');
    }
  }, [editingRow, presetSubjectCode, open]);

  if (!open) return null;

  const subjectOptions =
    track === '844'
      ? KICD_844_AREAS.map((s) => ({ code: s.code, name: s.name, strands: [...s.strands] }))
      : CBC_SENIOR_DATA.subjects.map((s) => ({
          code: s.code,
          name: `${s.name} (${s.pathway})`,
          strands: s.strands.map((st) => st.name),
        }));

  const currentStrands = subjectOptions.find((s) => s.code === subjectCode)?.strands || [];
  const covNum = Math.min(100, Math.max(0, Number(coveragePct) || 0));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSave({
        id: editingRow?.id,
        subject_code: subjectCode,
        strand: strand || currentStrands[0] || 'Core Strand',
        topic: topic || 'Curriculum Coverage Entry',
        kicd_ref: kicdRef,
        coverage_pct: covNum,
        assessment_done: assessmentDone,
        notes,
        term_id: defaultTermId ? Number(defaultTermId) : terms[0]?.id ? Number(terms[0].id) : null,
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4" onClick={onClose}>
      <form
        onSubmit={submit}
        onClick={(e) => e.stopPropagation()}
        className="bg-white rounded-[22px] border border-slate-200 shadow-2xl max-w-lg w-full p-5 space-y-3.5"
      >
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-base font-black text-slate-900">
              {editingRow ? 'Edit KICD Curriculum Coverage' : 'Log KICD Curriculum Alignment'}
            </h3>
            <p className="text-[11px] text-slate-500">Supports both Kenya 8-4-4 & CBC Senior/JSS strands</p>
          </div>
          <button type="button" onClick={onClose} className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500">
            <FiX size={16} />
          </button>
        </div>

        <div className="flex gap-1.5 bg-slate-100 p-1 rounded-xl">
          {(['844', 'CBC'] as const).map((tr) => (
            <button
              type="button"
              key={tr}
              onClick={() => setTrack(tr)}
              className={`flex-1 py-1.5 rounded-lg text-xs font-black transition ${track === tr ? 'bg-blue-600 text-white' : 'text-slate-600'}`}
            >
              {tr === '844' ? '8-4-4 Curriculum' : 'CBC Senior / JSS'}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-3 text-xs">
          <div>
            <label className="font-bold text-slate-600 block mb-1">Subject *</label>
            <select value={subjectCode} onChange={(e) => { setSubjectCode(e.target.value); setStrand(''); }} className="w-full px-3 py-2 border border-slate-200 rounded-xl font-semibold">
              {subjectOptions.map((s) => (
                <option key={s.code} value={s.code}>{s.name} ({s.code})</option>
              ))}
            </select>
          </div>
          <div>
            <label className="font-bold text-slate-600 block mb-1">Coverage % ({covNum >= 70 ? 'Compliant' : 'Below 70%'})</label>
            <input type="number" min={0} max={100} value={coveragePct} onChange={(e) => setCoveragePct(e.target.value)} className="w-full px-3 py-2 border border-slate-200 rounded-xl font-semibold" />
          </div>
        </div>

        <div className="text-xs">
          <label className="font-bold text-slate-600 block mb-1">KICD Strand *</label>
          {currentStrands.length > 0 ? (
            <select value={strand} onChange={(e) => setStrand(e.target.value)} className="w-full px-3 py-2 border border-slate-200 rounded-xl font-semibold">
              <option value="">Select strand…</option>
              {currentStrands.map((st) => <option key={st} value={st}>{st}</option>)}
            </select>
          ) : (
            <input value={strand} onChange={(e) => setStrand(e.target.value)} placeholder="Enter strand name..." required className="w-full px-3 py-2 border border-slate-200 rounded-xl font-semibold" />
          )}
        </div>

        <div className="grid grid-cols-2 gap-3 text-xs">
          <div>
            <label className="font-bold text-slate-600 block mb-1">Topic / Sub-Strand Covered *</label>
            <input value={topic} onChange={(e) => setTopic(e.target.value)} placeholder="e.g. Quadratic Equations" required className="w-full px-3 py-2 border border-slate-200 rounded-xl font-semibold" />
          </div>
          <div>
            <label className="font-bold text-slate-600 block mb-1">KICD Ref Code</label>
            <input value={kicdRef} onChange={(e) => setKicdRef(e.target.value)} placeholder="e.g. MAT/F3/ALG/3.2" className="w-full px-3 py-2 border border-slate-200 rounded-xl font-semibold" />
          </div>
        </div>

        <div className="text-xs">
          <label className="font-bold text-slate-600 block mb-1">Verification & PCI Notes</label>
          <textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Practical lab work, SBA verification..." className="w-full px-3 py-2 border border-slate-200 rounded-xl font-semibold" />
        </div>

        <label className="flex items-center gap-2 text-xs font-bold text-slate-700">
          <input type="checkbox" checked={assessmentDone} onChange={(e) => setAssessmentDone(e.target.checked)} className="rounded" />
          Formative / Assessment check completed
        </label>

        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className="px-4 py-2 rounded-full border border-slate-200 text-xs font-bold text-slate-600">Cancel</button>
          <button type="submit" disabled={saving} className="px-4 py-2 rounded-full bg-blue-600 text-white text-xs font-bold hover:bg-blue-700 disabled:opacity-60">
            {saving ? 'Saving...' : editingRow ? 'Update Log' : 'Save Coverage Log'}
          </button>
        </div>
      </form>
    </div>
  );
}

export function SubjectStrandDetailModal({
  subject,
  logs,
  onClose,
  onLogForSubject,
}: {
  subject: Kicd844SubjectStat | null;
  logs: any[];
  onClose: () => void;
  onLogForSubject: (code: string) => void;
}) {
  if (!subject) return null;
  const subLogs = logs.filter((l: any) => String(l.subject_code || '').toUpperCase() === subject.code);

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4" onClick={onClose}>
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white rounded-[22px] border border-slate-200 shadow-2xl max-w-xl w-full p-5 space-y-4 max-h-[85vh] overflow-y-auto"
      >
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-base font-black text-slate-900">{subject.name} ({subject.code}) — Strand Inspector</h3>
            <p className="text-xs text-slate-500">Avg Coverage: <strong>{subject.avgPct}%</strong> • {subLogs.length} logged entries</p>
          </div>
          <button type="button" onClick={onClose} className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500"><FiX size={16} /></button>
        </div>

        <div className="grid grid-cols-2 gap-2">
          {subject.strands.map((st) => {
            const stLogs = subLogs.filter((l: any) => l.strand === st);
            const stAvg = stLogs.length ? Math.round(stLogs.reduce((s, r) => s + Number(r.coverage_pct || 0), 0) / stLogs.length) : 0;
            return (
              <div key={st} className="p-3 rounded-xl bg-slate-50 border border-slate-200/70">
                <p className="text-xs font-black text-slate-800">{st}</p>
                <p className="text-[11px] font-bold text-blue-700 mt-1">{stAvg}% ({stLogs.length} logs)</p>
              </div>
            );
          })}
        </div>

        <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
          <button type="button" onClick={onClose} className="px-4 py-1.5 rounded-full border border-slate-200 text-xs font-bold text-slate-600">Close</button>
          <button type="button" onClick={() => { onClose(); onLogForSubject(subject.code); }} className="px-4 py-1.5 rounded-full bg-blue-600 text-white text-xs font-bold">+ Log {subject.code} Coverage</button>
        </div>
      </div>
    </div>
  );
}
