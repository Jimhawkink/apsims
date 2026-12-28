'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  FiRefreshCw,
  FiDownload,
  FiPrinter,
  FiRadio,
  FiChevronLeft,
  FiChevronRight,
  FiPause,
  FiPlay,
  FiEye,
  FiEyeOff,
  FiActivity,
  FiArrowUpRight,
  FiAlertTriangle,
  FiAlertCircle,
  FiCheckCircle,
  FiAward,
  FiTrendingUp,
} from 'react-icons/fi';
import {
  calcPct,
  fmtKes,
  fmtShortKes,
  scoreToCbcRubric,
  scoreToKnecGrade,
  type AlJazeeraHeadline,
  type DashboardSchoolInfo,
  type DateRangeKey,
} from './dashboard-types';

export function AlphaDashboardCanopyHero({
  school,
  userName,
  userRole,
  liveTime,
  currentTermName,
  daysRemaining,
  termPct,
  year,
  dateRange,
  onChangeDateRange,
  customFrom,
  customTo,
  onChangeCustomFrom,
  onChangeCustomTo,
  showKpis,
  onToggleKpis,
  showStudio,
  onToggleStudio,
  onExportBoardPack,
  onPrintBrief,
  onRefresh,
  loading,
  healthScore,
  meanScore,
  attRate,
  collRate,
}: {
  school: DashboardSchoolInfo;
  userName: string;
  userRole: string;
  liveTime: string;
  currentTermName: string;
  daysRemaining: number;
  termPct: number;
  year: number;
  dateRange: DateRangeKey;
  onChangeDateRange: (r: DateRangeKey) => void;
  customFrom: string;
  customTo: string;
  onChangeCustomFrom: (v: string) => void;
  onChangeCustomTo: (v: string) => void;
  showKpis: boolean;
  onToggleKpis: () => void;
  showStudio: boolean;
  onToggleStudio: () => void;
  onExportBoardPack: () => void;
  onPrintBrief: () => void;
  onRefresh: () => void;
  loading: boolean;
  healthScore: number;
  meanScore: number;
  attRate: number;
  collRate: number;
}) {
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good Morning' : hour < 17 ? 'Good Afternoon' : 'Good Evening';
  const logoSrc = school.logo_url || '/school_logo.png';
  const knecProj = scoreToKnecGrade(meanScore);

  const rangeOpts: Array<{ key: DateRangeKey; label: string }> = [
    { key: 'today', label: 'Today' },
    { key: 'week', label: 'Week' },
    { key: 'month', label: 'Month' },
    { key: 'term', label: 'Term' },
    { key: 'year', label: 'Year' },
    { key: 'custom', label: 'Custom' },
  ];

  return (
    <div className="relative overflow-hidden rounded-[20px] bg-white border border-blue-200/85 shadow-[0_8px_28px_-8px_rgba(12,45,107,0.16)] -mt-2">
      {/* ── 1. FLUSH UNDULATING CANOPY CROWN ── */}
      <div className="relative h-8 w-full overflow-hidden">
        <svg className="absolute inset-0 w-full h-full" viewBox="0 0 1440 44" preserveAspectRatio="none">
          <defs>
            <linearGradient id="dashCanopyGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#059669" />
              <stop offset="22%" stopColor="#047857" />
              <stop offset="48%" stopColor="#071e4e" />
              <stop offset="76%" stopColor="#1d4ed8" />
              <stop offset="100%" stopColor="#10b981" />
            </linearGradient>
            <linearGradient id="dashCanopyHi" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#34d399" stopOpacity="0.45" />
              <stop offset="50%" stopColor="#60a5fa" stopOpacity="0.35" />
              <stop offset="100%" stopColor="#a7f3d0" stopOpacity="0.4" />
            </linearGradient>
          </defs>
          <path d="M0,0 L1440,0 L1440,26 C1220,42 980,14 720,28 C460,42 220,16 0,32 Z" fill="url(#dashCanopyGrad)" />
          <path d="M0,0 L1440,0 L1440,14 C1180,26 900,8 620,19 C340,30 160,10 0,20 Z" fill="url(#dashCanopyHi)" />
        </svg>

        <div className="relative z-10 h-full px-3.5 sm:px-4 flex items-center justify-between text-white">
          <div className="flex items-center gap-2 min-w-0">
            <span className="inline-flex items-center gap-1.5 text-[10px] font-black tracking-wider uppercase">
              <span className="w-2 h-2 rounded-full bg-emerald-300 animate-pulse" />
              APSIMS Broadcast Command
            </span>
            <span className="hidden sm:inline text-white/45 text-xs">|</span>
            <span className="hidden sm:inline text-[10px] font-bold text-emerald-100 truncate">
              {school.school_name || 'APSIMS School'}
              {school.registration_number ? ` · MoE ${school.registration_number}` : ''}
              {school.knec_code ? ` · KNEC ${school.knec_code}` : ''}
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <span className="hidden md:inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/15 border border-white/25 text-[9.5px] font-mono font-bold">
              EAT {liveTime}
            </span>
            <span className="px-2 py-0.5 rounded-full bg-emerald-400/25 border border-emerald-200/40 text-emerald-50 text-[9.5px] font-black">
              {currentTermName} {year} · {termPct}% ({daysRemaining}d left)
            </span>
            <span className="hidden sm:inline-flex px-2 py-0.5 rounded-full bg-amber-400/30 border border-amber-300/45 text-amber-100 text-[9.5px] font-black">
              #1 KENYA ERP
            </span>
          </div>
        </div>
      </div>

      {/* ── 2. CLEAN PEARL EXECUTIVE HERO BAND + UNOBSTRUCTED CAMPUS CANOPY ── */}
      <div
        className="relative px-3.5 sm:px-5 pt-2.5 pb-3 overflow-hidden"
        style={{ background: 'linear-gradient(180deg, #ffffff 0%, #f5f9ff 100%)' }}
      >
        {/* Unobstructed Right Campus Building */}
        <div className="pointer-events-none select-none hidden xl:block absolute right-2 top-0 bottom-0 w-[330px] overflow-hidden">
          <img
            src="/alphaschool-campus-canopy.png"
            alt="APSIMS Campus"
            className="w-full h-full object-contain object-right-bottom opacity-90"
          />
          <div
            className="absolute inset-y-0 left-0 w-20"
            style={{ background: 'linear-gradient(90deg, #ffffff 0%, rgba(255,255,255,0) 100%)' }}
          />
        </div>

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 xl:pr-[340px]">
          {/* Left Identity Lockup */}
          <div className="flex items-center gap-3 min-w-0">
            <div className="relative w-12 h-12 shrink-0 flex items-center justify-center">
              <svg className="absolute inset-0 w-full h-full" viewBox="0 0 80 80">
                <defs>
                  <linearGradient id="dashCrestArc" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#059669" />
                    <stop offset="50%" stopColor="#1d4ed8" />
                    <stop offset="100%" stopColor="#38bdf8" />
                  </linearGradient>
                </defs>
                <path
                  d="M 22 68 A 32 32 0 1 1 56 12"
                  fill="none"
                  stroke="url(#dashCrestArc)"
                  strokeWidth="6.5"
                  strokeLinecap="round"
                />
              </svg>
              <img
                src={logoSrc}
                alt="School Crest"
                onError={(e) => {
                  (e.currentTarget as HTMLImageElement).src = '/school_logo.png';
                }}
                className="w-9 h-9 rounded-full object-cover bg-white shadow-xs"
              />
            </div>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <h1 className="text-[15px] sm:text-base font-black text-slate-900 tracking-tight truncate">
                  {greeting}, <span className="text-blue-700">{userName}</span>
                </h1>
                {userRole && (
                  <span className="px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 text-[9.5px] font-black uppercase">
                    {userRole}
                  </span>
                )}
                <span className="hidden sm:inline-flex px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[9.5px] font-black uppercase">
                  Dual 8-4-4 &amp; CBC Live
                </span>
              </div>

              {/* World-Leading Live Micro-Badges */}
              <div className="flex flex-wrap items-center gap-1.5 mt-1 text-[10.5px]">
                <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 font-bold border border-slate-200/80">
                  Health Index: <strong className={healthScore >= 70 ? 'text-emerald-700' : 'text-amber-700'}>{healthScore}%</strong>
                </span>
                <span className="px-2 py-0.5 rounded-md bg-blue-50 text-blue-800 font-bold border border-blue-200/70">
                  Collection Velocity: <strong>{collRate}%</strong>
                </span>
                <span className="px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-800 font-bold border border-indigo-200/70">
                  Mean / KNEC: <strong>{meanScore}% ({knecProj.grade})</strong>
                </span>
                <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-800 font-bold border border-emerald-200/70">
                  Attendance: <strong>{attRate}%</strong>
                </span>
              </div>
            </div>
          </div>

          {/* Right Action Toolbar */}
          <div className="flex flex-wrap items-center gap-1.5">
            <div className="flex items-center gap-0.5 bg-slate-100/90 p-0.5 rounded-full border border-slate-200/90">
              {rangeOpts.map((opt) => (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => onChangeDateRange(opt.key)}
                  className={`px-2 py-1 rounded-full text-[10px] font-bold transition-all cursor-pointer ${
                    dateRange === opt.key
                      ? 'bg-blue-600 text-white shadow-xs'
                      : 'text-slate-600 hover:text-blue-700 hover:bg-white/70'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {dateRange === 'custom' && (
              <div className="flex items-center gap-1 bg-white px-2 py-1 rounded-full border border-slate-200 shadow-2xs">
                <input
                  type="date"
                  value={customFrom}
                  onChange={(e) => onChangeCustomFrom(e.target.value)}
                  className="text-[10px] bg-transparent text-slate-700 outline-none w-24"
                />
                <span className="text-slate-400 text-[10px]">→</span>
                <input
                  type="date"
                  value={customTo}
                  onChange={(e) => onChangeCustomTo(e.target.value)}
                  className="text-[10px] bg-transparent text-slate-700 outline-none w-24"
                />
              </div>
            )}

            <button
              type="button"
              onClick={onExportBoardPack}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-extrabold shadow-xs cursor-pointer"
              title="Download 5-Sheet Executive Board Pack Excel"
            >
              <FiDownload size={12} />
              <span>Board Pack .xlsx</span>
            </button>

            <button
              type="button"
              onClick={onPrintBrief}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-[11px] font-bold shadow-2xs cursor-pointer"
              title="Print Executive Snapshot"
            >
              <FiPrinter size={12} />
              <span className="hidden sm:inline">Print</span>
            </button>

            <button
              type="button"
              onClick={onToggleStudio}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] font-bold border transition-all cursor-pointer ${
                showStudio
                  ? 'bg-indigo-600 text-white border-indigo-700 shadow-xs'
                  : 'bg-indigo-50 text-indigo-800 border-indigo-200 hover:bg-indigo-100'
              }`}
              title="Show/Hide Al Jazeera Telemetry Studio"
            >
              <FiRadio size={12} />
              <span className="hidden sm:inline">Broadcast Matrix</span>
            </button>

            <button
              type="button"
              onClick={onToggleKpis}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] font-bold border transition-all cursor-pointer ${
                showKpis
                  ? 'bg-sky-50 text-sky-900 border-sky-200'
                  : 'bg-white text-slate-600 border-slate-200'
              }`}
              title="Show/Hide KPI Deck"
            >
              {showKpis ? <FiEye size={12} /> : <FiEyeOff size={12} />}
              <span className="hidden sm:inline">KPIs</span>
            </button>

            <button
              type="button"
              onClick={onRefresh}
              disabled={loading}
              className="p-1.5 rounded-xl bg-white hover:bg-blue-50 text-slate-600 hover:text-blue-700 border border-slate-200 cursor-pointer"
              title="Refresh Real-Time DB Telemetry"
            >
              <FiRefreshCw size={13} className={loading ? 'animate-spin' : ''} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/** Al Jazeera Broadcast Live Breaking Ticker Strip */
export function AlJazeeraLiveTickerRibbon({
  headlines,
}: {
  headlines: AlJazeeraHeadline[];
}) {
  const [idx, setIdx] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused || headlines.length <= 1) return;
    const t = setInterval(() => {
      setIdx((prev) => (prev + 1) % headlines.length);
    }, 5000);
    return () => clearInterval(t);
  }, [paused, headlines.length]);

  if (headlines.length === 0) return null;
  const active = headlines[idx % headlines.length];

  const catBg =
    active.priority === 'alert'
      ? 'bg-rose-600 text-white'
      : active.priority === 'up'
      ? 'bg-emerald-600 text-white'
      : active.priority === 'live'
      ? 'bg-amber-500 text-slate-950'
      : 'bg-blue-600 text-white';

  return (
    <div
      className="rounded-2xl overflow-hidden border border-slate-800 shadow-[0_6px_22px_rgba(7,20,43,0.18)] flex flex-col sm:flex-row items-stretch text-white"
      style={{ background: 'linear-gradient(90deg, #07142b 0%, #0b2249 60%, #071e4e 100%)' }}
    >
      {/* Left LIVE BROADCAST Anchor Pill */}
      <div className="px-3.5 py-2 bg-gradient-to-r from-rose-700 via-rose-600 to-amber-600 flex items-center justify-between sm:justify-start gap-2 shrink-0">
        <div className="flex items-center gap-2">
          <span className="relative flex h-2.5 w-2.5">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-white opacity-80" />
            <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-white" />
          </span>
          <span className="text-[10.5px] font-black uppercase tracking-widest whitespace-nowrap">
            LIVE PULSE DESK
          </span>
        </div>
        <span className="sm:hidden text-[10px] font-bold text-white/90">
          {(idx % headlines.length) + 1}/{headlines.length}
        </span>
      </div>

      {/* Center Rotating Editorial Headline */}
      <Link
        href={active.href}
        className="flex-1 px-3.5 py-2 flex items-center justify-between gap-3 min-w-0 hover:bg-white/5 transition-colors group"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <span className={`px-2 py-0.5 rounded-md text-[9.5px] font-black uppercase tracking-wider shrink-0 ${catBg}`}>
            {active.category}
          </span>
          <p className="text-[12px] font-semibold text-slate-100 truncate group-hover:text-emerald-300 transition-colors">
            {active.text}
          </p>
        </div>
        <div className="hidden md:flex items-center gap-2 shrink-0">
          {active.metricBadge && (
            <span className="px-2 py-0.5 rounded-full bg-white/10 border border-white/15 text-[10px] font-extrabold text-emerald-300">
              {active.metricBadge}
            </span>
          )}
          <FiArrowUpRight className="text-slate-400 group-hover:text-white transition-colors" size={14} />
        </div>
      </Link>

      {/* Right Desk Controls */}
      <div className="hidden sm:flex items-center gap-1 px-2.5 py-1.5 bg-black/25 border-l border-white/10 shrink-0">
        <span className="text-[10px] font-mono text-slate-300 mr-1">
          {(idx % headlines.length) + 1}/{headlines.length}
        </span>
        <button
          type="button"
          onClick={() => setIdx((p) => (p - 1 + headlines.length) % headlines.length)}
          className="p-1 rounded-lg hover:bg-white/15 text-slate-300 hover:text-white cursor-pointer"
          title="Previous Bulletin"
        >
          <FiChevronLeft size={13} />
        </button>
        <button
          type="button"
          onClick={() => setPaused((p) => !p)}
          className="p-1 rounded-lg hover:bg-white/15 text-slate-300 hover:text-white cursor-pointer"
          title={paused ? 'Resume Ticker' : 'Pause Ticker'}
        >
          {paused ? <FiPlay size={12} /> : <FiPause size={12} />}
        </button>
        <button
          type="button"
          onClick={() => setIdx((p) => (p + 1) % headlines.length)}
          className="p-1 rounded-lg hover:bg-white/15 text-slate-300 hover:text-white cursor-pointer"
          title="Next Bulletin"
        >
          <FiChevronRight size={13} />
        </button>
      </div>
    </div>
  );
}

/** 4-Pod Al Jazeera Executive Telemetry Matrix */
export function AlJazeeraTelemetryStudio({
  feesCollected,
  feesExpected,
  todayFees,
  otherIncome,
  approvedExpenses,
  paymentChannels,
  meanScore,
  competencyStats,
  schemesApproved,
  schemesCount,
  lessonPlansApproved,
  lessonPlansCount,
  kpseaMean,
  healthScore,
  attRate,
  todayPre,
  todayAbs,
  todayLat,
  teachingRatio,
  activeStaff,
  openInterventions,
  disciplineCount,
  openIssues,
  subjectPerf,
  alerts,
}: {
  feesCollected: number;
  feesExpected: number;
  todayFees: number;
  otherIncome: number;
  approvedExpenses: number;
  paymentChannels: Array<{ method: string; amount: number; count: number; color: string }>;
  meanScore: number;
  competencyStats: {
    ee: { count: number; pct: number };
    me: { count: number; pct: number };
    ae: { count: number; pct: number };
    be: { count: number; pct: number };
    total: number;
  };
  schemesApproved: number;
  schemesCount: number;
  lessonPlansApproved: number;
  lessonPlansCount: number;
  kpseaMean: number;
  healthScore: number;
  attRate: number;
  todayPre: number;
  todayAbs: number;
  todayLat: number;
  teachingRatio: string;
  activeStaff: number;
  openInterventions: number;
  disciplineCount: number;
  openIssues: number;
  subjectPerf: Array<{ name: string; avg: number; count: number }>;
  alerts: Array<{ type: string; msg: string; level: 'warn' | 'error' | 'info' }>;
}) {
  const totalInflow = feesCollected + otherIncome;
  const operatingRatio = totalInflow > 0 ? Math.min(199, Math.round((approvedExpenses / totalInflow) * 100)) : 0;
  const collRate = calcPct(feesCollected, feesExpected);
  const knec = scoreToKnecGrade(meanScore);
  const cbc = scoreToCbcRubric(meanScore);
  const healthColor = healthScore >= 75 ? '#059669' : healthScore >= 50 ? '#d97706' : '#dc2626';

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3">
      {/* ── POD 1: TREASURY & PAYMENT CHANNELS ── */}
      <div
        className="rounded-2xl border border-emerald-200/80 p-3.5 shadow-xs flex flex-col justify-between"
        style={{ background: 'linear-gradient(155deg, #ffffff 0%, #f1fcf7 65%, #dcfce7 100%)' }}
      >
        <div>
          <div className="flex items-center justify-between mb-2">
            <span className="text-[10px] font-black uppercase tracking-wider text-emerald-800">
              Treasury &amp; Channels
            </span>
            <Link href="/dashboard/fees/mpesa-reconciliation" className="text-[10px] font-extrabold text-emerald-700 hover:underline">
              Reconcile →
            </Link>
          </div>
          <div className="flex items-baseline justify-between gap-2">
            <div>
              <div className="text-lg font-black text-slate-900">{fmtShortKes(feesCollected)}</div>
              <div className="text-[10.5px] font-semibold text-slate-500">
                Today: <span className="text-emerald-700 font-extrabold">{fmtKes(todayFees)}</span>
              </div>
            </div>
            <div className="text-right">
              <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-black">
                {collRate}% Target
              </span>
              <div className="text-[10px] font-bold text-slate-500 mt-0.5">
                Burn: {operatingRatio}%
              </div>
            </div>
          </div>

          <div className="mt-2.5 space-y-1.5">
            {paymentChannels.slice(0, 3).map((ch) => {
              const share = calcPct(ch.amount, feesCollected || 1);
              return (
                <div key={ch.method} className="space-y-0.5">
                  <div className="flex justify-between text-[10.5px] font-bold text-slate-700">
                    <span>{ch.method} ({ch.count})</span>
                    <span>{share}% · {fmtShortKes(ch.amount)}</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-white/80 overflow-hidden border border-emerald-200/60">
                    <div className="h-full rounded-full" style={{ width: `${Math.max(4, share)}%`, backgroundColor: ch.color }} />
                  </div>
                </div>
              );
            })}
            {paymentChannels.length === 0 && (
              <div className="text-[11px] text-slate-400 py-2">No settled fee channels logged yet</div>
            )}
          </div>
        </div>
        <div className="mt-2.5 pt-2 border-t border-emerald-200/60 flex justify-between text-[10px] font-bold text-emerald-900">
          <span>Net Surplus: {fmtShortKes(totalInflow - approvedExpenses)}</span>
          <Link href="/dashboard/fees/reports/pl" className="hover:underline">P&amp;L →</Link>
        </div>
      </div>

      {/* ── POD 2: DUAL 8-4-4 KNEC & CBC RADAR ── */}
      <div
        className="rounded-2xl border border-blue-200/80 p-3.5 shadow-xs flex flex-col justify-between"
        style={{ background: 'linear-gradient(155deg, #ffffff 0%, #f4f9ff 65%, #dbeafe 100%)' }}
      >
        <div>
          <div className="flex items-center justify-between mb-2">
            <span className="text-[10px] font-black uppercase tracking-wider text-blue-900">
              Dual 8-4-4 &amp; CBC Index
            </span>
            <Link href="/dashboard/exams/kcse-prediction" className="text-[10px] font-extrabold text-blue-700 hover:underline">
              Predictor →
            </Link>
          </div>

          <div className="flex items-center justify-between gap-2 mb-2.5">
            <div className="flex items-center gap-2">
              <div
                className="w-10 h-10 rounded-xl flex items-center justify-center font-black text-base shadow-xs border"
                style={{ backgroundColor: knec.bg, color: knec.color, borderColor: `${knec.color}30` }}
              >
                {knec.grade}
              </div>
              <div>
                <div className="text-base font-black text-slate-900 leading-tight">{meanScore}%</div>
                <div className="text-[10px] font-bold text-slate-500">KNEC {knec.points}/12 pts · {cbc.code}</div>
              </div>
            </div>
            <div className="text-right">
              <div className="text-[10px] font-bold text-slate-500">KPSEA Mean</div>
              <div className="text-sm font-black text-indigo-700">{kpseaMean > 0 ? `${kpseaMean}%` : '—'}</div>
            </div>
          </div>

          {/* EE / ME / AE / BE Stacked Bar */}
          <div className="space-y-1">
            <div className="flex justify-between text-[10px] font-extrabold text-slate-600">
              <span className="text-emerald-700">EE {competencyStats.ee.pct}%</span>
              <span className="text-blue-700">ME {competencyStats.me.pct}%</span>
              <span className="text-amber-700">AE {competencyStats.ae.pct}%</span>
              <span className="text-rose-700">BE {competencyStats.be.pct}%</span>
            </div>
            <div className="h-2.5 rounded-full overflow-hidden flex bg-white border border-blue-200/70">
              <div style={{ width: `${competencyStats.ee.pct}%` }} className="bg-emerald-500 h-full" />
              <div style={{ width: `${competencyStats.me.pct}%` }} className="bg-blue-500 h-full" />
              <div style={{ width: `${competencyStats.ae.pct}%` }} className="bg-amber-400 h-full" />
              <div style={{ width: `${competencyStats.be.pct}%` }} className="bg-rose-500 h-full" />
            </div>
          </div>
        </div>

        <div className="mt-2.5 pt-2 border-t border-blue-200/60 flex justify-between text-[10px] font-bold text-blue-900">
          <span>Schemes: {schemesApproved}/{schemesCount}</span>
          <span>Lesson Plans: {lessonPlansApproved}/{lessonPlansCount}</span>
        </div>
      </div>

      {/* ── POD 3: INSTITUTIONAL HEALTH & OPERATIONS ── */}
      <div
        className="rounded-2xl border border-indigo-200/80 p-3.5 shadow-xs flex flex-col justify-between"
        style={{ background: 'linear-gradient(155deg, #ffffff 0%, #f6f7ff 65%, #e0e7ff 100%)' }}
      >
        <div>
          <div className="flex items-center justify-between mb-2">
            <span className="text-[10px] font-black uppercase tracking-wider text-indigo-900">
              Campus Health &amp; Staff
            </span>
            <Link href="/dashboard/attendance" className="text-[10px] font-extrabold text-indigo-700 hover:underline">
              Roll Call →
            </Link>
          </div>

          <div className="flex items-center gap-3">
            <div className="relative w-12 h-12 shrink-0">
              <svg viewBox="0 0 36 36" className="w-12 h-12 -rotate-90">
                <circle cx="18" cy="18" r="15" fill="none" stroke="#e2e8f0" strokeWidth="3.2" />
                <circle
                  cx="18"
                  cy="18"
                  r="15"
                  fill="none"
                  stroke={healthColor}
                  strokeWidth="3.2"
                  strokeDasharray={`${healthScore} 100`}
                  strokeLinecap="round"
                />
              </svg>
              <div className="absolute inset-0 flex items-center justify-center text-[11px] font-black" style={{ color: healthColor }}>
                {healthScore}%
              </div>
            </div>

            <div className="min-w-0 flex-1 grid grid-cols-2 gap-1.5 text-[10.5px]">
              <div className="rounded-lg bg-white/85 px-2 py-1 border border-indigo-100">
                <div className="text-slate-400 text-[9px] font-bold uppercase">Attendance</div>
                <div className="font-black text-slate-800">{attRate}% ({todayPre}P)</div>
              </div>
              <div className="rounded-lg bg-white/85 px-2 py-1 border border-indigo-100">
                <div className="text-slate-400 text-[9px] font-bold uppercase">Staff Ratio</div>
                <div className="font-black text-slate-800">1:{teachingRatio} ({activeStaff})</div>
              </div>
              <div className="rounded-lg bg-white/85 px-2 py-1 border border-indigo-100">
                <div className="text-slate-400 text-[9px] font-bold uppercase">Absent/Late</div>
                <div className="font-black text-rose-700">{todayAbs}A · {todayLat}L</div>
              </div>
              <div className="rounded-lg bg-white/85 px-2 py-1 border border-indigo-100">
                <div className="text-slate-400 text-[9px] font-bold uppercase">Risk Flags</div>
                <div className="font-black text-amber-700">{openInterventions + disciplineCount + openIssues}</div>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-2.5 pt-2 border-t border-indigo-200/60 flex justify-between text-[10px] font-bold text-indigo-900">
          <span>{openInterventions} CBC · {disciplineCount} Disc · {openIssues} Tickets</span>
          <Link href="/dashboard/discipline" className="hover:underline">Audit →</Link>
        </div>
      </div>

      {/* ── POD 4: SUBJECT LEADERS & THRESHOLD RADAR ── */}
      <div
        className="rounded-2xl border border-amber-200/80 p-3.5 shadow-xs flex flex-col justify-between"
        style={{ background: 'linear-gradient(155deg, #ffffff 0%, #fffcf2 65%, #fef3c7 100%)' }}
      >
        <div>
          <div className="flex items-center justify-between mb-2">
            <span className="text-[10px] font-black uppercase tracking-wider text-amber-900">
              Subject Leaders &amp; Alerts
            </span>
            <Link href="/dashboard/exams/analysis" className="text-[10px] font-extrabold text-amber-800 hover:underline">
              12-Tab →
            </Link>
          </div>

          <div className="space-y-1.5">
            {subjectPerf.slice(0, 3).map((s, i) => (
              <div key={s.name} className="flex items-center justify-between gap-2 bg-white/85 px-2.5 py-1 rounded-lg border border-amber-200/60 text-[11px]">
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className="w-4 h-4 rounded text-[9px] font-black flex items-center justify-center bg-amber-500 text-white shrink-0">
                    {i + 1}
                  </span>
                  <span className="font-bold text-slate-800 truncate">{s.name}</span>
                </div>
                <span className="font-black text-emerald-700 shrink-0">{s.avg}%</span>
              </div>
            ))}
            {subjectPerf.length === 0 && (
              <div className="text-[11px] text-slate-500 py-1">No exam subject scores yet</div>
            )}

            {alerts.slice(0, 2).map((a, idx) => (
              <div
                key={idx}
                className={`flex items-center gap-1.5 px-2 py-1 rounded-lg text-[10px] font-bold border ${
                  a.level === 'error'
                    ? 'bg-rose-50 text-rose-800 border-rose-200'
                    : a.level === 'warn'
                    ? 'bg-amber-100/80 text-amber-900 border-amber-300'
                    : 'bg-blue-50 text-blue-800 border-blue-200'
                }`}
              >
                {a.level === 'error' ? (
                  <FiAlertCircle className="shrink-0" size={11} />
                ) : a.level === 'warn' ? (
                  <FiAlertTriangle className="shrink-0" size={11} />
                ) : (
                  <FiCheckCircle className="shrink-0" size={11} />
                )}
                <span className="truncate">{a.msg}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-2.5 pt-2 border-t border-amber-200/70 flex justify-between text-[10px] font-bold text-amber-900">
          <span className="inline-flex items-center gap-1"><FiTrendingUp size={11} /> {subjectPerf.length} Subjects Ranked</span>
          <Link href="/dashboard/exams/merit-list" className="hover:underline inline-flex items-center gap-0.5"><FiAward size={11} /> Merit →</Link>
        </div>
      </div>
    </div>
  );
}
