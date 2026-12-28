'use client';

import React, { useMemo } from 'react';
import Link from 'next/link';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js';
import { Bar, Doughnut } from 'react-chartjs-2';
import {
  FiGrid,
  FiDownload,
  FiPrinter,
  FiRefreshCw,
  FiEye,
  FiEyeOff,
  FiBarChart2,
  FiChevronDown,
  FiChevronUp,
  FiUsers,
  FiBookOpen,
  FiAward,
  FiCheckCircle,
  FiStar,
  FiZap,
  FiLayers,
  FiX,
  FiExternalLink,
  FiEdit3,
  FiFileText,
  FiSliders,
} from 'react-icons/fi';
import {
  CBC_RUBRIC_META,
  getGradeColor,
  KNEC_GRADE_ORDER,
  pctFmt,
  type BroadsheetSubject,
  type GradeEntry,
  type SchoolMeta,
  type StudentBroadsheetRow,
  type SubjectBroadsheetStat,
} from './broadsheet-types';

ChartJS.register(CategoryScale, LinearScale, BarElement, ArcElement, Title, Tooltip, Legend);

export function GradeBadge({ grade, small }: { grade: string; small?: boolean }) {
  const c = getGradeColor(grade);
  return (
    <span
      style={{ background: c.bg, color: c.text }}
      className={`inline-flex items-center justify-center font-black rounded ${
        small ? 'text-[9px] px-1.5 py-0.5' : 'text-[11px] px-2 py-0.5 min-w-[28px]'
      }`}
    >
      {grade}
    </span>
  );
}

export function GradeDistBar({ data, total }: { data: Record<string, number>; total: number }) {
  return (
    <div>
      <div className="flex h-5 rounded-lg overflow-hidden w-full border border-slate-200/70 bg-slate-100">
        {KNEC_GRADE_ORDER.map((g) => {
          const cnt = data[g] || 0;
          const w = total > 0 ? (cnt / total) * 100 : 0;
          if (w === 0) return null;
          return (
            <div
              key={g}
              style={{ width: `${w}%`, background: getGradeColor(g).bg }}
              className="flex items-center justify-center text-white text-[9px] font-black overflow-hidden hover:opacity-90 transition-opacity"
              title={`${g}: ${cnt} (${pctFmt(w)})`}
            >
              {w > 5 ? g : ''}
            </div>
          );
        })}
      </div>
      <div className="flex flex-wrap gap-x-2.5 gap-y-1 mt-1.5">
        {KNEC_GRADE_ORDER.filter((g) => (data[g] || 0) > 0).map((g) => (
          <span key={g} className="flex items-center gap-1 text-[10px] font-semibold text-slate-600">
            <span className="w-2 h-2 rounded-xs inline-block" style={{ background: getGradeColor(g).bg }} />
            {g}: <strong>{data[g]}</strong>
          </span>
        ))}
      </div>
    </div>
  );
}

export function BroadsheetCanopyHeader({
  school,
  curriculumMode,
  onChangeCurriculumMode,
  showDualCbcOverlay,
  onToggleDualCbcOverlay,
  isReady,
  hasRows,
  candidateCount,
  classAvg,
  classGrade,
  showKpis,
  onToggleKpis,
  showAnalytics,
  onToggleAnalytics,
  onExportExcel,
  onExportCSV,
  onPrintBroadsheet,
  onRefresh,
  loading,
}: {
  school: SchoolMeta;
  curriculumMode: '844' | 'cbc';
  onChangeCurriculumMode: (m: '844' | 'cbc') => void;
  showDualCbcOverlay: boolean;
  onToggleDualCbcOverlay: () => void;
  isReady: boolean;
  hasRows: boolean;
  candidateCount: number;
  classAvg: number;
  classGrade: string;
  showKpis: boolean;
  onToggleKpis: () => void;
  showAnalytics: boolean;
  onToggleAnalytics: () => void;
  onExportExcel: () => void;
  onExportCSV: () => void;
  onPrintBroadsheet: () => void;
  onRefresh: () => void;
  loading: boolean;
}) {
  return (
    <div className="relative overflow-hidden rounded-[20px] bg-white border border-blue-200/85 shadow-[0_8px_28px_-8px_rgba(12,45,107,0.16)] -mt-2">
      {/* ── Flush Undulating Canopy Crown ── */}
      <div className="relative h-8 w-full overflow-hidden">
        <svg className="absolute inset-0 w-full h-full" viewBox="0 0 1440 44" preserveAspectRatio="none">
          <defs>
            <linearGradient id="bsCanopyGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#059669" />
              <stop offset="22%" stopColor="#047857" />
              <stop offset="48%" stopColor="#071e4e" />
              <stop offset="76%" stopColor="#1d4ed8" />
              <stop offset="100%" stopColor="#10b981" />
            </linearGradient>
            <linearGradient id="bsCanopyHi" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#34d399" stopOpacity="0.45" />
              <stop offset="50%" stopColor="#60a5fa" stopOpacity="0.35" />
              <stop offset="100%" stopColor="#a7f3d0" stopOpacity="0.4" />
            </linearGradient>
          </defs>
          <path d="M0,0 L1440,0 L1440,26 C1220,42 980,14 720,28 C460,42 220,16 0,32 Z" fill="url(#bsCanopyGrad)" />
          <path d="M0,0 L1440,0 L1440,14 C1180,26 900,8 620,19 C340,30 160,10 0,20 Z" fill="url(#bsCanopyHi)" />
        </svg>

        <div className="relative z-10 h-full px-3.5 sm:px-4 flex items-center justify-between text-white">
          <div className="flex items-center gap-2 min-w-0">
            <span className="inline-flex items-center gap-1.5 text-[10px] font-black tracking-wider uppercase">
              <span className="w-2 h-2 rounded-full bg-emerald-300 animate-pulse" />
              APSIMS Ultra Broadsheet Engine
            </span>
            <span className="hidden sm:inline text-white/45 text-xs">|</span>
            <span className="hidden sm:inline text-[10px] font-bold text-emerald-100 truncate">
              {school.school_name || 'APSIMS School'}
              {school.registration_number ? ` · MoE ${school.registration_number}` : ''}
              {school.knec_code ? ` · KNEC ${school.knec_code}` : ''}
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {isReady && hasRows && (
              <>
                <span className="px-2 py-0.5 rounded-full bg-white/15 border border-white/25 text-[9.5px] font-black">
                  {candidateCount} CANDIDATES
                </span>
                <span className="hidden sm:inline-flex px-2 py-0.5 rounded-full bg-emerald-400/25 border border-emerald-200/40 text-emerald-50 text-[9.5px] font-black">
                  MEAN {classAvg.toFixed(1)}% ({classGrade})
                </span>
              </>
            )}
          </div>
        </div>
      </div>

      {/* ── Identity & Primary Action Bar ── */}
      <div
        className="px-3.5 sm:px-4 py-2.5 flex flex-col xl:flex-row xl:items-center xl:justify-between gap-2.5"
        style={{ background: 'linear-gradient(180deg, #ffffff 0%, #f5f9ff 100%)' }}
      >
        <div className="flex items-center gap-3 flex-wrap min-w-0">
          <div
            className="w-10 h-10 rounded-xl shrink-0 flex items-center justify-center text-white shadow-sm"
            style={{ background: 'linear-gradient(135deg, #071e4e 0%, #1d4ed8 60%, #059669 100%)' }}
          >
            <FiGrid size={18} />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-1.5">
              <h1 className="text-[15px] font-black text-slate-900 tracking-tight">
                Examination Broadsheet &amp; Intelligence Studio
              </h1>
              <span className="px-2 py-0.5 rounded-full bg-blue-50 text-blue-800 border border-blue-200 text-[9.5px] font-black uppercase">
                KNEC 12-Point &amp; CBC
              </span>
            </div>
            <p className="text-[11px] text-slate-500 font-medium">
              Merit rankings, subject champions, stream battles, missing-marks forensics &amp; 4-sheet Excel export
            </p>
          </div>
        </div>

        {/* Controls */}
        <div className="flex flex-wrap items-center gap-1.5">
          {/* Curriculum Switcher */}
          <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100/80 p-0.5">
            <button
              type="button"
              onClick={() => onChangeCurriculumMode('844')}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-extrabold transition-all cursor-pointer ${
                curriculumMode === '844' ? 'bg-blue-600 text-white shadow-2xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <FiLayers size={11} /> 8-4-4 / KCSE
            </button>
            <button
              type="button"
              onClick={() => onChangeCurriculumMode('cbc')}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-extrabold transition-all cursor-pointer ${
                curriculumMode === 'cbc' ? 'bg-violet-600 text-white shadow-2xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <FiZap size={11} /> CBC / KICD
            </button>
          </div>

          {curriculumMode === '844' && (
            <button
              type="button"
              onClick={onToggleDualCbcOverlay}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] font-bold border cursor-pointer transition-all ${
                showDualCbcOverlay
                  ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
              }`}
              title="Overlay CBC EE/ME/AE/BE levels inside 8-4-4 cells"
            >
              <span>+ CBC Tags</span>
            </button>
          )}

          {isReady && hasRows && curriculumMode === '844' && (
            <>
              <button
                type="button"
                onClick={onExportExcel}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-extrabold shadow-xs cursor-pointer"
              >
                <FiDownload size={12} /> 4-Sheet Excel
              </button>
              <button
                type="button"
                onClick={onExportCSV}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-[11px] font-bold cursor-pointer"
              >
                CSV
              </button>
              <button
                type="button"
                onClick={onPrintBroadsheet}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-[11px] font-extrabold shadow-xs cursor-pointer"
              >
                <FiPrinter size={12} /> Landscape Print
              </button>
            </>
          )}

          <button
            type="button"
            onClick={onToggleAnalytics}
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] font-bold border cursor-pointer ${
              showAnalytics ? 'bg-indigo-600 text-white border-indigo-700' : 'bg-indigo-50 text-indigo-800 border-indigo-200'
            }`}
          >
            <FiBarChart2 size={12} /> Charts
            {showAnalytics ? <FiChevronUp size={12} /> : <FiChevronDown size={12} />}
          </button>

          <button
            type="button"
            onClick={onToggleKpis}
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] font-bold border cursor-pointer ${
              showKpis ? 'bg-sky-50 text-sky-900 border-sky-200' : 'bg-white text-slate-600 border-slate-200'
            }`}
          >
            {showKpis ? <FiEye size={12} /> : <FiEyeOff size={12} />} KPIs
          </button>

          <button
            type="button"
            onClick={onRefresh}
            disabled={loading}
            className="p-1.5 rounded-xl bg-white hover:bg-blue-50 text-slate-600 hover:text-blue-700 border border-slate-200 cursor-pointer"
            title="Reload Database"
          >
            <FiRefreshCw size={13} className={loading ? 'animate-spin' : ''} />
          </button>
        </div>
      </div>

      {/* ── Exam Suite Quick Ribbon ── */}
      <div className="px-3.5 sm:px-4 py-1.5 bg-slate-50/90 border-t border-slate-100 flex items-center gap-1.5 overflow-x-auto">
        <span className="text-[9.5px] font-black uppercase tracking-wider text-slate-400 mr-1 shrink-0">Exam Suite:</span>
        {[
          { href: '/dashboard/exams/marks', label: '8-4-4 Marks Entry', icon: FiEdit3, cls: 'text-blue-700 bg-blue-50 border-blue-200' },
          { href: '/dashboard/exams/cbc-marks', label: 'CBC & JSS Marks', icon: FiCheckCircle, cls: 'text-emerald-700 bg-emerald-50 border-emerald-200' },
          { href: '/dashboard/exams/merit-list', label: 'Merit List', icon: FiAward, cls: 'text-amber-700 bg-amber-50 border-amber-200' },
          { href: '/dashboard/exams/report-cards', label: 'Report Cards', icon: FiFileText, cls: 'text-indigo-700 bg-indigo-50 border-indigo-200' },
          { href: '/dashboard/exams/paper-generator', label: 'Paper Generator', icon: FiLayers, cls: 'text-purple-700 bg-purple-50 border-purple-200' },
          { href: '/dashboard/exams/analysis', label: '12-Tab Analysis', icon: FiBarChart2, cls: 'text-cyan-700 bg-cyan-50 border-cyan-200' },
          { href: '/dashboard/exams/kcse-prediction', label: 'KCSE Predictor', icon: FiSliders, cls: 'text-rose-700 bg-rose-50 border-rose-200' },
        ].map((nav) => (
          <Link
            key={nav.href}
            href={nav.href}
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10.5px] font-bold border shrink-0 hover:shadow-2xs transition-all ${nav.cls}`}
          >
            <nav.icon size={11} />
            {nav.label}
          </Link>
        ))}
      </div>
    </div>
  );
}

type OrbTone = 'blue' | 'indigo' | 'emerald' | 'cyan' | 'amber' | 'rose';
const ORB_PALETTE: Record<
  OrbTone,
  { orb: string; bgFade: string; border: string; wave: string; waveFill: string; pillBg: string; pillTxt: string }
> = {
  blue: {
    orb: 'radial-gradient(circle at 30% 25%, #93c5fd 0%, #3b82f6 45%, #1d4ed8 90%)',
    bgFade: 'linear-gradient(155deg, #ffffff 0%, #f4f9ff 65%, #dbeafe 100%)',
    border: 'rgba(59,130,246,0.26)',
    wave: '#2563eb',
    waveFill: 'rgba(37,99,235,0.12)',
    pillBg: '#dbeafe',
    pillTxt: '#1e40af',
  },
  indigo: {
    orb: 'radial-gradient(circle at 30% 25%, #c7d2fe 0%, #6366f1 45%, #4338ca 90%)',
    bgFade: 'linear-gradient(155deg, #ffffff 0%, #f6f7ff 65%, #e0e7ff 100%)',
    border: 'rgba(99,102,241,0.26)',
    wave: '#4f46e5',
    waveFill: 'rgba(79,70,229,0.12)',
    pillBg: '#e0e7ff',
    pillTxt: '#3730a3',
  },
  emerald: {
    orb: 'radial-gradient(circle at 30% 25%, #6ee7b7 0%, #10b981 45%, #047857 90%)',
    bgFade: 'linear-gradient(155deg, #ffffff 0%, #f1fcf7 65%, #dcfce7 100%)',
    border: 'rgba(16,185,129,0.26)',
    wave: '#10b981',
    waveFill: 'rgba(16,185,129,0.13)',
    pillBg: '#d1fae5',
    pillTxt: '#065f46',
  },
  cyan: {
    orb: 'radial-gradient(circle at 30% 25%, #a5f3fc 0%, #06b6d4 45%, #0e7490 90%)',
    bgFade: 'linear-gradient(155deg, #ffffff 0%, #f0fcff 65%, #cffafe 100%)',
    border: 'rgba(6,182,212,0.26)',
    wave: '#0891b2',
    waveFill: 'rgba(6,182,212,0.12)',
    pillBg: '#cffafe',
    pillTxt: '#155e75',
  },
  amber: {
    orb: 'radial-gradient(circle at 30% 25%, #fde68a 0%, #f59e0b 45%, #b45309 90%)',
    bgFade: 'linear-gradient(155deg, #ffffff 0%, #fffcf2 65%, #fef3c7 100%)',
    border: 'rgba(245,158,11,0.28)',
    wave: '#d97706',
    waveFill: 'rgba(245,158,11,0.13)',
    pillBg: '#fef3c7',
    pillTxt: '#92400e',
  },
  rose: {
    orb: 'radial-gradient(circle at 30% 25%, #fda4af 0%, #f43f5e 45%, #be123c 90%)',
    bgFade: 'linear-gradient(155deg, #ffffff 0%, #fff5f6 65%, #ffe4e6 100%)',
    border: 'rgba(244,63,94,0.26)',
    wave: '#e11d48',
    waveFill: 'rgba(244,63,94,0.12)',
    pillBg: '#ffe4e6',
    pillTxt: '#9f1239',
  },
};

export function BroadsheetWaveOrbDeck({
  totalCandidates,
  activeSubjectsCount,
  classAvg,
  classAvgGrade,
  passRate,
  passCount,
  failCount,
  topRow,
  boysAvg,
  boysCount,
  girlsAvg,
  girlsCount,
  onSelectTab,
}: {
  totalCandidates: number;
  activeSubjectsCount: number;
  classAvg: number;
  classAvgGrade: GradeEntry;
  passRate: number;
  passCount: number;
  failCount: number;
  topRow?: StudentBroadsheetRow;
  boysAvg: number;
  boysCount: number;
  girlsAvg: number;
  girlsCount: number;
  onSelectTab: (tab: 'broadsheet' | 'subject' | 'class' | 'stream' | 'form' | 'school') => void;
}) {
  const cards: Array<{
    label: string;
    value: string | number;
    subtext: string;
    badge: string;
    tone: OrbTone;
    icon: React.ReactNode;
    tab: 'broadsheet' | 'subject' | 'class' | 'stream' | 'form' | 'school';
    progress?: number;
  }> = [
    {
      label: 'Candidates Sat',
      value: totalCandidates,
      subtext: `${boysCount} Boys · ${girlsCount} Girls`,
      badge: 'COHORT',
      tone: 'blue',
      icon: <FiUsers size={16} />,
      tab: 'broadsheet',
    },
    {
      label: 'Subjects Assessed',
      value: activeSubjectsCount,
      subtext: 'Active grading subjects',
      badge: 'CURRICULUM',
      tone: 'indigo',
      icon: <FiBookOpen size={16} />,
      tab: 'subject',
    },
    {
      label: 'Class Mean & Grade',
      value: classAvg > 0 ? `${classAvg.toFixed(1)}% · ${classAvgGrade.grade}` : '—',
      subtext: classAvg > 0 ? `${classAvgGrade.points} KNEC points benchmark` : 'Awaiting marks',
      badge: classAvgGrade.grade,
      tone: 'cyan',
      icon: <FiAward size={16} />,
      tab: 'class',
      progress: classAvg,
    },
    {
      label: 'Pass Rate (≥50%)',
      value: passRate > 0 ? `${passRate.toFixed(1)}%` : '—',
      subtext: `${passCount} Pass · ${failCount} Support`,
      badge: passRate >= 70 ? 'STRONG' : 'WATCH',
      tone: passRate >= 50 ? 'emerald' : 'rose',
      icon: <FiCheckCircle size={16} />,
      tab: 'class',
      progress: passRate,
    },
    {
      label: 'Class Top Score',
      value: topRow && topRow.avgScore > 0 ? `${topRow.avgScore.toFixed(1)}%` : '—',
      subtext: topRow ? `${topRow.student.first_name} ${topRow.student.last_name} (${topRow.meanGrade.grade})` : '—',
      badge: '#1 RANK',
      tone: 'amber',
      icon: <FiStar size={16} />,
      tab: 'broadsheet',
    },
    {
      label: 'Gender Parity Avg',
      value: boysCount > 0 && girlsCount > 0 ? `${boysAvg.toFixed(0)}% / ${girlsAvg.toFixed(0)}%` : '—',
      subtext: `Boys ${boysAvg.toFixed(1)}% · Girls ${girlsAvg.toFixed(1)}%`,
      badge: 'EQUITY',
      tone: 'rose',
      icon: <FiBarChart2 size={16} />,
      tab: 'stream',
    },
  ];

  return (
    <div className="grid grid-cols-2 lg:grid-cols-6 gap-2.5">
      {cards.map((c, idx) => {
        const p = ORB_PALETTE[c.tone];
        return (
          <button
            key={c.label}
            type="button"
            onClick={() => onSelectTab(c.tab)}
            className="group relative text-left rounded-2xl p-3 border shadow-2xs hover:-translate-y-0.5 hover:shadow-md transition-all overflow-hidden cursor-pointer flex flex-col justify-between min-h-[96px]"
            style={{ background: p.bgFade, borderColor: p.border }}
          >
            <svg viewBox="0 0 160 36" preserveAspectRatio="none" className="pointer-events-none absolute right-0 bottom-0 w-32 h-9 opacity-70">
              <path
                d={idx % 2 === 0 ? 'M0,26 Q22,12 45,20 T90,14 T135,19 T160,8 L160,36 L0,36 Z' : 'M0,22 Q28,28 56,14 T108,20 T140,10 T160,15 L160,36 L0,36 Z'}
                fill={p.waveFill}
              />
              <path
                d={idx % 2 === 0 ? 'M0,26 Q22,12 45,20 T90,14 T135,19 T160,8' : 'M0,22 Q28,28 56,14 T108,20 T140,10 T160,15'}
                fill="none"
                stroke={p.wave}
                strokeWidth="2"
                strokeLinecap="round"
              />
            </svg>
            <div className="relative z-10 flex items-start justify-between gap-1.5">
              <div className="flex items-center gap-2 min-w-0">
                <div
                  className="w-8 h-8 rounded-full shrink-0 flex items-center justify-center text-white"
                  style={{ background: p.orb, boxShadow: '0 4px 10px -2px rgba(0,0,0,0.2)' }}
                >
                  {c.icon}
                </div>
                <div className="min-w-0">
                  <div className="text-[9.5px] font-black uppercase tracking-wider text-slate-500 truncate">{c.label}</div>
                  <div className="text-base font-black text-slate-900 leading-tight truncate">{c.value}</div>
                </div>
              </div>
              <span
                className="shrink-0 px-1.5 py-0.5 rounded-full text-[8.5px] font-black uppercase"
                style={{ backgroundColor: p.pillBg, color: p.pillTxt }}
              >
                {c.badge}
              </span>
            </div>
            <div className="relative z-10 mt-1.5">
              <div className="text-[10px] font-semibold text-slate-600 truncate">{c.subtext}</div>
              {typeof c.progress === 'number' && (
                <div className="mt-1 h-1.5 rounded-full bg-white/80 overflow-hidden border border-slate-200/70">
                  <div className="h-full rounded-full" style={{ width: `${Math.min(100, c.progress)}%`, background: p.orb }} />
                </div>
              )}
            </div>
          </button>
        );
      })}
    </div>
  );
}

export function BroadsheetAnalyticsDrawer({
  classGradeDist,
  subjectStats,
  streamStats,
}: {
  classGradeDist: Record<string, number>;
  subjectStats: SubjectBroadsheetStat[];
  streamStats: Array<{ streamName: string; avg: number; count: number }>;
}) {
  const sortedSubs = useMemo(
    () => [...subjectStats].sort((a, b) => b.avg - a.avg).slice(0, 12),
    [subjectStats]
  );

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
      <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs">
        <h3 className="text-xs font-black uppercase tracking-wider text-slate-800 mb-2">
          KNEC Grade Distribution Curve (A–E)
        </h3>
        <div className="h-44">
          <Bar
            data={{
              labels: [...KNEC_GRADE_ORDER],
              datasets: [
                {
                  label: 'Students',
                  data: KNEC_GRADE_ORDER.map((g) => classGradeDist[g] || 0),
                  backgroundColor: KNEC_GRADE_ORDER.map((g) => getGradeColor(g).bg),
                  borderRadius: 5,
                },
              ],
            }}
            options={{
              responsive: true,
              maintainAspectRatio: false,
              plugins: { legend: { display: false } },
              scales: {
                y: { beginAtZero: true, ticks: { stepSize: 1, font: { size: 10 } } },
                x: { grid: { display: false }, ticks: { font: { size: 10, weight: 'bold' } } },
              },
            }}
          />
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs">
        <h3 className="text-xs font-black uppercase tracking-wider text-slate-800 mb-2">
          Subject Mean Score Comparison
        </h3>
        <div className="h-44">
          <Bar
            data={{
              labels: sortedSubs.map((s) => s.subject.subject_code || s.subject.subject_name.slice(0, 6)),
              datasets: [
                {
                  label: 'Mean %',
                  data: sortedSubs.map((s) => Number(s.avg.toFixed(1))),
                  backgroundColor: sortedSubs.map((s) => (s.avg >= 65 ? '#059669' : s.avg >= 50 ? '#2563eb' : '#f59e0b')),
                  borderRadius: 6,
                },
              ],
            }}
            options={{
              responsive: true,
              maintainAspectRatio: false,
              plugins: { legend: { display: false } },
              scales: {
                y: { beginAtZero: true, max: 100, ticks: { font: { size: 10 } } },
                x: { grid: { display: false }, ticks: { font: { size: 9.5 } } },
              },
            }}
          />
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs">
        <h3 className="text-xs font-black uppercase tracking-wider text-slate-800 mb-2">
          Stream Performance Comparison
        </h3>
        <div className="h-44">
          {streamStats.length > 0 ? (
            <Doughnut
              data={{
                labels: streamStats.map((s) => `${s.streamName} (${s.avg.toFixed(1)}%)`),
                datasets: [
                  {
                    data: streamStats.map((s) => Number(s.avg.toFixed(1)) || 1),
                    backgroundColor: ['#2563eb', '#059669', '#7c3aed', '#f59e0b', '#ec4899'],
                    borderWidth: 2,
                    borderColor: '#ffffff',
                  },
                ],
              }}
              options={{
                responsive: true,
                maintainAspectRatio: false,
                cutout: '60%',
                plugins: {
                  legend: { position: 'bottom', labels: { boxWidth: 10, font: { size: 10 } } },
                },
              }}
            />
          ) : (
            <div className="h-full flex items-center justify-center text-xs text-slate-400">
              No multi-stream marks to compare
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/** Student Academic Broadsheet Dossier Modal (safely below top navbar) */
export function StudentBroadsheetDossierModal({
  row,
  subjects,
  subjectStats,
  onClose,
}: {
  row: StudentBroadsheetRow | null;
  subjects: BroadsheetSubject[];
  subjectStats: SubjectBroadsheetStat[];
  onClose: () => void;
}) {
  if (!row) return null;

  return (
    <div
      className="fixed inset-x-0 bottom-0 top-[70px] sm:top-[78px] z-[65] flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white rounded-3xl w-full max-w-3xl shadow-2xl border border-slate-200 overflow-hidden max-h-[85vh] flex flex-col">
        <div
          className="px-5 py-4 text-white flex items-center justify-between gap-3"
          style={{ background: 'linear-gradient(135deg, #071e4e 0%, #1d4ed8 60%, #059669 100%)' }}
        >
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded-md bg-amber-400 text-slate-950 text-[10px] font-black">
                RANK #{row.rank}
              </span>
              <h2 className="text-base font-black">
                {row.student.first_name} {row.student.last_name}
              </h2>
            </div>
            <p className="text-xs text-blue-100 mt-0.5">
              Adm: {row.student.admission_no || row.student.admission_number || '—'} · Stream: {row.streamName || 'All'} · Mean {row.avgScore.toFixed(1)}% ({row.meanGrade.grade}, {row.totalPoints} pts)
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-white cursor-pointer"
          >
            <FiX size={16} />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-4">
          {/* Summary Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div className="rounded-xl bg-blue-50 border border-blue-200/80 p-3 text-center">
              <div className="text-[10px] font-bold uppercase text-blue-600">Total Marks</div>
              <div className="text-lg font-black text-blue-900">{row.totalScore}</div>
            </div>
            <div className="rounded-xl bg-indigo-50 border border-indigo-200/80 p-3 text-center">
              <div className="text-[10px] font-bold uppercase text-indigo-600">Mean Score</div>
              <div className="text-lg font-black text-indigo-900">{row.avgScore.toFixed(1)}%</div>
            </div>
            <div className="rounded-xl bg-emerald-50 border border-emerald-200/80 p-3 text-center">
              <div className="text-[10px] font-bold uppercase text-emerald-700">KNEC Grade / Pts</div>
              <div className="text-lg font-black text-emerald-900">
                {row.meanGrade.grade} ({row.totalPoints})
              </div>
            </div>
            <div className="rounded-xl bg-amber-50 border border-amber-200/80 p-3 text-center">
              <div className="text-[10px] font-bold uppercase text-amber-700">CBC Rubric Equiv</div>
              <div className="text-lg font-black text-amber-900">
                {row.cbcOverall ? `${row.cbcOverall} · ${CBC_RUBRIC_META[row.cbcOverall].label.split(' ')[0]}` : '—'}
              </div>
            </div>
          </div>

          {/* Subject-by-Subject Scorecard */}
          <div className="overflow-x-auto rounded-2xl border border-slate-200">
            <table className="w-full text-xs text-left">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[10.5px] font-black uppercase text-slate-500">
                  <th className="py-2.5 px-3">Subject</th>
                  <th className="py-2.5 px-3 text-center">Score</th>
                  <th className="py-2.5 px-3 text-center">KNEC Grd</th>
                  <th className="py-2.5 px-3 text-center">CBC</th>
                  <th className="py-2.5 px-3 text-center">Class Avg</th>
                  <th className="py-2.5 px-3 text-right">Variance</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {subjects.map((sub) => {
                  const sc = row.subjectScores[sub.id];
                  const ss = subjectStats.find((x) => x.subject.id === sub.id);
                  const cAvg = ss?.avg || 0;
                  const diff = sc ? sc.score - cAvg : null;
                  return (
                    <tr key={sub.id} className="hover:bg-slate-50">
                      <td className="py-2 px-3 font-bold text-slate-800">
                        {sub.subject_name}{' '}
                        {sub.subject_code && <span className="text-[10px] text-slate-400 font-mono">({sub.subject_code})</span>}
                      </td>
                      <td className="py-2 px-3 text-center font-black text-slate-900">{sc ? sc.score : '—'}</td>
                      <td className="py-2 px-3 text-center">{sc ? <GradeBadge grade={sc.grade} small /> : '—'}</td>
                      <td className="py-2 px-3 text-center">
                        {sc ? (
                          <span
                            className="px-1.5 py-0.5 rounded text-[9.5px] font-black"
                            style={{ backgroundColor: CBC_RUBRIC_META[sc.cbc].bg, color: CBC_RUBRIC_META[sc.cbc].color }}
                          >
                            {sc.cbc}
                          </span>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td className="py-2 px-3 text-center text-slate-500 font-semibold">{cAvg > 0 ? cAvg.toFixed(1) : '—'}</td>
                      <td className="py-2 px-3 text-right font-extrabold">
                        {diff !== null ? (
                          <span className={diff >= 0 ? 'text-emerald-600' : 'text-rose-600'}>
                            {diff >= 0 ? `+${diff.toFixed(1)}` : diff.toFixed(1)}
                          </span>
                        ) : (
                          '—'
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        <div className="px-5 py-3 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-2">
          <Link
            href={`/dashboard/students/${row.student.id}`}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-slate-700 hover:text-blue-700 text-xs font-bold"
          >
            Student Profile <FiExternalLink size={12} />
          </Link>
          <div className="flex gap-2">
            <Link
              href="/dashboard/exams/report-cards"
              className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-black"
            >
              Open Report Cards <FiExternalLink size={12} />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
