'use client';

import React, { useMemo } from 'react';
import Link from 'next/link';
import ExcelJS from 'exceljs';
import {
  FiSettings,
  FiPlus,
  FiDownload,
  FiRefreshCw,
  FiEye,
  FiEyeOff,
  FiShield,
  FiDatabase,
  FiBook,
  FiLayers,
  FiGrid,
  FiLink,
  FiCalendar,
  FiActivity,
  FiCheckCircle,
  FiAlertTriangle,
  FiChevronLeft,
  FiChevronRight,
  FiSearch,
  FiUsers,
  FiTarget,
  FiChevronDown,
  FiChevronUp,
} from 'react-icons/fi';

export type OrbTone = 'emerald' | 'blue' | 'indigo' | 'cyan' | 'amber' | 'rose' | 'teal';

const ORB_STYLES: Record<
  OrbTone,
  {
    orb: string;
    ring: string;
    glow: string;
    bgFade: string;
    border: string;
    waveStroke: string;
    waveFill: string;
    pillBg: string;
    pillText: string;
  }
> = {
  emerald: {
    orb: 'radial-gradient(circle at 30% 25%, #6ee7b7 0%, #10b981 45%, #047857 90%)',
    ring: 'rgba(16,185,129,0.28)',
    glow: '0 6px 16px -3px rgba(5,150,105,0.40)',
    bgFade: 'linear-gradient(155deg, #ffffff 0%, #f1fcf7 65%, #dcfce7 100%)',
    border: 'rgba(16,185,129,0.24)',
    waveStroke: '#10b981',
    waveFill: 'rgba(16,185,129,0.13)',
    pillBg: '#d1fae5',
    pillText: '#065f46',
  },
  blue: {
    orb: 'radial-gradient(circle at 30% 25%, #93c5fd 0%, #3b82f6 45%, #1d4ed8 90%)',
    ring: 'rgba(59,130,246,0.28)',
    glow: '0 6px 16px -3px rgba(37,99,235,0.40)',
    bgFade: 'linear-gradient(155deg, #ffffff 0%, #f4f9ff 65%, #dbeafe 100%)',
    border: 'rgba(59,130,246,0.24)',
    waveStroke: '#2563eb',
    waveFill: 'rgba(37,99,235,0.12)',
    pillBg: '#dbeafe',
    pillText: '#1e40af',
  },
  indigo: {
    orb: 'radial-gradient(circle at 30% 25%, #c7d2fe 0%, #6366f1 45%, #4338ca 90%)',
    ring: 'rgba(99,102,241,0.28)',
    glow: '0 6px 16px -3px rgba(79,70,229,0.40)',
    bgFade: 'linear-gradient(155deg, #ffffff 0%, #f6f7ff 65%, #e0e7ff 100%)',
    border: 'rgba(99,102,241,0.24)',
    waveStroke: '#4f46e5',
    waveFill: 'rgba(79,70,229,0.12)',
    pillBg: '#e0e7ff',
    pillText: '#3730a3',
  },
  cyan: {
    orb: 'radial-gradient(circle at 30% 25%, #a5f3fc 0%, #06b6d4 45%, #0e7490 90%)',
    ring: 'rgba(6,182,212,0.28)',
    glow: '0 6px 16px -3px rgba(8,145,178,0.40)',
    bgFade: 'linear-gradient(155deg, #ffffff 0%, #f0fcff 65%, #cffafe 100%)',
    border: 'rgba(6,182,212,0.24)',
    waveStroke: '#0891b2',
    waveFill: 'rgba(6,182,212,0.12)',
    pillBg: '#cffafe',
    pillText: '#155e75',
  },
  amber: {
    orb: 'radial-gradient(circle at 30% 25%, #fde68a 0%, #f59e0b 45%, #b45309 90%)',
    ring: 'rgba(245,158,11,0.30)',
    glow: '0 6px 16px -3px rgba(217,119,6,0.40)',
    bgFade: 'linear-gradient(155deg, #ffffff 0%, #fffcf2 65%, #fef3c7 100%)',
    border: 'rgba(245,158,11,0.26)',
    waveStroke: '#d97706',
    waveFill: 'rgba(245,158,11,0.13)',
    pillBg: '#fef3c7',
    pillText: '#92400e',
  },
  rose: {
    orb: 'radial-gradient(circle at 30% 25%, #fda4af 0%, #f43f5e 45%, #be123c 90%)',
    ring: 'rgba(244,63,94,0.28)',
    glow: '0 6px 16px -3px rgba(225,29,72,0.40)',
    bgFade: 'linear-gradient(155deg, #ffffff 0%, #fff5f6 65%, #ffe4e6 100%)',
    border: 'rgba(244,63,94,0.24)',
    waveStroke: '#e11d48',
    waveFill: 'rgba(244,63,94,0.12)',
    pillBg: '#ffe4e6',
    pillText: '#9f1239',
  },
  teal: {
    orb: 'radial-gradient(circle at 30% 25%, #99f6e4 0%, #14b8a6 45%, #0f766e 90%)',
    ring: 'rgba(20,184,166,0.28)',
    glow: '0 6px 16px -3px rgba(13,148,136,0.40)',
    bgFade: 'linear-gradient(155deg, #ffffff 0%, #f0fdfb 65%, #ccfbf1 100%)',
    border: 'rgba(20,184,166,0.24)',
    waveStroke: '#0d9488',
    waveFill: 'rgba(20,184,166,0.12)',
    pillBg: '#ccfbf1',
    pillText: '#115e59',
  },
};

export function Settings3DOrb({
  icon,
  tone = 'blue',
  size = 'md',
}: {
  icon: React.ReactNode;
  tone?: OrbTone;
  size?: 'sm' | 'md' | 'lg';
}) {
  const t = ORB_STYLES[tone];
  const sz = size === 'sm' ? 'w-8 h-8 rounded-xl' : size === 'lg' ? 'w-12 h-12 rounded-2xl' : 'w-10 h-10 rounded-xl';
  return (
    <div
      className={`relative shrink-0 flex items-center justify-center text-white overflow-hidden ${sz}`}
      style={{
        background: t.orb,
        boxShadow: `${t.glow}, inset 0 2px 3px rgba(255,255,255,0.48), inset 0 -2px 5px rgba(0,0,0,0.20)`,
        border: `1.5px solid ${t.ring}`,
      }}
    >
      <span
        aria-hidden
        className="pointer-events-none absolute top-0.5 left-1.5 right-1.5 h-[40%] rounded-full"
        style={{ background: 'linear-gradient(180deg, rgba(255,255,255,0.52) 0%, rgba(255,255,255,0.06) 100%)' }}
      />
      <span className="relative z-10 flex items-center justify-center">{icon}</span>
    </div>
  );
}

export function SettingsWaveOrbCard({
  label,
  value,
  subtext,
  badge,
  tone,
  icon,
  progress,
  seed = 1,
  onClick,
  active,
}: {
  label: string;
  value: string | number;
  subtext?: string;
  badge?: string;
  tone: OrbTone;
  icon: React.ReactNode;
  progress?: number;
  seed?: number;
  onClick?: () => void;
  active?: boolean;
}) {
  const p = ORB_STYLES[tone];
  const wavePath =
    seed % 3 === 0
      ? 'M0,32 C22,28 38,10 64,16 C86,22 98,6 120,4'
      : seed % 2 === 0
      ? 'M0,30 C24,18 46,26 70,12 C90,4 104,14 120,7'
      : 'M0,34 C18,30 38,20 62,22 C84,24 98,8 120,3';

  return (
    <button
      type="button"
      onClick={onClick}
      className={`group relative w-full text-left rounded-2xl px-3.5 py-2.5 overflow-hidden transition-all duration-150 cursor-pointer hover:-translate-y-0.5 hover:shadow-md ${
        active ? 'ring-2 ring-blue-600 shadow-md' : ''
      }`}
      style={{
        background: p.bgFade,
        border: `1px solid ${p.border}`,
        boxShadow: '0 2px 10px -4px rgba(15,23,42,0.06)',
      }}
    >
      <svg viewBox="0 0 120 40" preserveAspectRatio="none" className="pointer-events-none absolute right-0 bottom-0 w-20 h-9 opacity-80">
        <path d={`${wavePath} L120,40 L0,40 Z`} fill={p.waveFill} />
        <path d={wavePath} fill="none" stroke={p.waveStroke} strokeWidth="2" strokeLinecap="round" strokeOpacity="0.65" />
      </svg>

      <div className="relative z-10 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <Settings3DOrb icon={icon} tone={tone} size="sm" />
          <div className="min-w-0">
            <div className="text-[9.5px] font-extrabold uppercase tracking-wider text-slate-500 truncate">{label}</div>
            <div className="text-lg font-black text-slate-900 tracking-tight leading-tight truncate">{value}</div>
          </div>
        </div>
        {badge && (
          <span
            className="shrink-0 px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wide"
            style={{ backgroundColor: p.pillBg, color: p.pillText }}
          >
            {badge}
          </span>
        )}
      </div>

      {subtext && <div className="relative z-10 text-[10px] font-semibold text-slate-600 mt-1 truncate">{subtext}</div>}

      {typeof progress === 'number' && (
        <div className="relative z-10 mt-1.5 h-1.5 w-full rounded-full bg-white/85 overflow-hidden border border-slate-200/70">
          <div
            className="h-full rounded-full transition-all duration-500"
            style={{ width: `${Math.min(100, Math.max(0, progress))}%`, background: p.orb }}
          />
        </div>
      )}
    </button>
  );
}

export function AlphaSettingsCanopyHeader({
  schoolDetails,
  activeTermName,
  showKpis,
  onToggleKpis,
  showDiagnostics,
  onToggleDiagnostics,
  showCrudAdd,
  addBtnLabel,
  onOpenAdd,
  isTermsTab,
  onOpenAddTerm,
  onExportExcel,
  onRefresh,
  loading,
  isSuperAdmin,
}: {
  schoolDetails: any;
  activeTermName: string;
  showKpis: boolean;
  onToggleKpis: () => void;
  showDiagnostics: boolean;
  onToggleDiagnostics: () => void;
  showCrudAdd: boolean;
  addBtnLabel: string;
  onOpenAdd: () => void;
  isTermsTab: boolean;
  onOpenAddTerm: () => void;
  onExportExcel: () => void;
  onRefresh: () => void;
  loading: boolean;
  isSuperAdmin: boolean;
}) {
  return (
    <div className="relative overflow-hidden rounded-[20px] bg-white border border-blue-200/80 shadow-[0_8px_28px_-8px_rgba(12,45,107,0.16)] -mt-2 mb-3">
      {/* ── Signature Undulating Emerald -> Navy -> Royal Blue Canopy Crown ── */}
      <div className="relative h-8 w-full overflow-hidden">
        <svg className="absolute inset-0 w-full h-full" viewBox="0 0 1440 44" preserveAspectRatio="none">
          <defs>
            <linearGradient id="setApkCanopyGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#059669" />
              <stop offset="22%" stopColor="#047857" />
              <stop offset="48%" stopColor="#071e4e" />
              <stop offset="76%" stopColor="#1d4ed8" />
              <stop offset="100%" stopColor="#10b981" />
            </linearGradient>
            <linearGradient id="setApkCanopyHi" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#34d399" stopOpacity="0.45" />
              <stop offset="50%" stopColor="#60a5fa" stopOpacity="0.35" />
              <stop offset="100%" stopColor="#a7f3d0" stopOpacity="0.4" />
            </linearGradient>
          </defs>
          <path d="M0,0 L1440,0 L1440,26 C1220,42 980,14 720,28 C460,42 220,16 0,32 Z" fill="url(#setApkCanopyGrad)" />
          <path d="M0,0 L1440,0 L1440,14 C1180,26 900,8 620,19 C340,30 160,10 0,20 Z" fill="url(#setApkCanopyHi)" />
        </svg>
        <div className="relative z-10 h-full px-3.5 sm:px-4 flex items-center justify-between text-white">
          <div className="flex items-center gap-2 min-w-0">
            <span className="inline-flex items-center gap-1.5 text-[10px] font-black tracking-wider uppercase">
              <span className="w-2 h-2 rounded-full bg-emerald-300 animate-pulse" />
              APSIMS System Settings Command
            </span>
            <span className="hidden sm:inline text-white/50 text-xs">|</span>
            <span className="hidden sm:inline text-[10px] font-bold text-emerald-100 truncate">
              {schoolDetails?.school_name || 'APSIMS School Management'}
              {schoolDetails?.registration_number ? ` · MoE ${schoolDetails.registration_number}` : ''}
              {schoolDetails?.knec_code ? ` · KNEC ${schoolDetails.knec_code}` : ''}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 rounded-full bg-white/15 border border-white/25 text-[9.5px] font-black tracking-wide">
              TERM: {activeTermName || 'UNSET'}
            </span>
            <span className="hidden md:inline-flex px-2 py-0.5 rounded-full bg-emerald-500/35 border border-emerald-200/40 text-emerald-50 text-[9.5px] font-black">
              8-4-4 &amp; CBC Dual Engine
            </span>
          </div>
        </div>
      </div>

      {/* ── Glass Identity & Quick-Action Command Row ── */}
      <div
        className="px-3.5 sm:px-4 py-2.5 flex flex-col xl:flex-row xl:items-center xl:justify-between gap-2.5"
        style={{ background: 'linear-gradient(180deg, #ffffff 0%, #f5f9ff 100%)' }}
      >
        <div className="flex items-center gap-3 min-w-0">
          <Settings3DOrb icon={<FiSettings size={18} />} tone="indigo" size="md" />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <h1 className="text-base sm:text-lg font-black text-slate-900 tracking-tight leading-tight">
                Institutional Configuration &amp; Gateways Hub
              </h1>
              <span className="px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 text-[9.5px] font-extrabold uppercase tracking-wider">
                15 Control Modules
              </span>
            </div>
            <p className="text-[11px] font-medium text-slate-500 truncate mt-0.5">
              Secondary &amp; Primary Profiles · Academic Targets · Forms, Streams, Subjects &amp; Allocations · CBC Pathways · SMS, M-Pesa &amp; WhatsApp
            </p>
          </div>
        </div>

        {/* Right Command Buttons */}
        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
          {showCrudAdd && (
            <button
              type="button"
              onClick={onOpenAdd}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-extrabold text-white shadow-sm hover:scale-[1.02] active:scale-95 transition-all cursor-pointer"
              style={{ background: 'linear-gradient(135deg, #047857 0%, #1d4ed8 100%)' }}
            >
              <FiPlus size={14} /> Add {addBtnLabel}
            </button>
          )}
          {isTermsTab && (
            <button
              type="button"
              onClick={onOpenAddTerm}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-extrabold text-white shadow-sm hover:scale-[1.02] active:scale-95 transition-all cursor-pointer"
              style={{ background: 'linear-gradient(135deg, #047857 0%, #1d4ed8 100%)' }}
            >
              <FiPlus size={14} /> Add Term
            </button>
          )}

          <button
            type="button"
            onClick={onExportExcel}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-[11px] font-bold bg-emerald-600 hover:bg-emerald-700 text-white shadow-2xs transition-all cursor-pointer"
          >
            <FiDownload size={13} /> 3-Sheet Excel
          </button>

          <button
            type="button"
            onClick={onToggleDiagnostics}
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] font-bold border transition-all cursor-pointer ${
              showDiagnostics
                ? 'bg-purple-600 text-white border-purple-700'
                : 'bg-purple-50 text-purple-800 border-purple-200 hover:bg-purple-100'
            }`}
          >
            <FiActivity size={12} /> Readiness
            {showDiagnostics ? <FiChevronUp size={12} /> : <FiChevronDown size={12} />}
          </button>

          <button
            type="button"
            onClick={onToggleKpis}
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] font-bold border transition-all cursor-pointer ${
              showKpis
                ? 'bg-sky-100 text-sky-900 border-sky-300'
                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
            }`}
          >
            {showKpis ? <FiEye size={12} /> : <FiEyeOff size={12} />}
            <span>KPIs</span>
          </button>

          <button
            type="button"
            onClick={onRefresh}
            disabled={loading}
            className="p-1.5 rounded-xl bg-white text-slate-600 hover:text-blue-700 border border-slate-200 hover:bg-slate-50 transition-all cursor-pointer"
          >
            <FiRefreshCw size={13} className={loading ? 'animate-spin' : ''} />
          </button>
        </div>
      </div>

      {/* ── Cross-Suite Quick Ribbon ── */}
      <div className="px-3.5 sm:px-4 py-1.5 bg-slate-50/90 border-t border-slate-100 flex items-center gap-1.5 overflow-x-auto">
        <span className="text-[9.5px] font-black uppercase tracking-wider text-slate-400 mr-1 shrink-0">Admin Suite:</span>
        {isSuperAdmin && (
          <Link
            href="/dashboard/super-admin/database"
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10.5px] font-bold border border-rose-200 bg-rose-50 text-rose-800 hover:bg-rose-100 shrink-0"
          >
            <FiDatabase size={11} /> Super Config, Envs &amp; DB Vault
          </Link>
        )}
        <Link
          href="/dashboard/super-admin"
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10.5px] font-bold border border-indigo-200 bg-indigo-50 text-indigo-800 hover:bg-indigo-100 shrink-0"
        >
          <FiShield size={11} /> Super Admin Roles
        </Link>
        <Link
          href="/dashboard/settings/cbc-config"
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10.5px] font-bold border border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100 shrink-0"
        >
          <FiBook size={11} /> CBC Strands Config
        </Link>
        <Link
          href="/dashboard/portals"
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10.5px] font-bold border border-blue-200 bg-blue-50 text-blue-800 hover:bg-blue-100 shrink-0"
        >
          <FiUsers size={11} /> APK &amp; Portal Users
        </Link>
        <Link
          href="/dashboard/backup"
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10.5px] font-bold border border-teal-200 bg-teal-50 text-teal-800 hover:bg-teal-100 shrink-0"
        >
          <FiLayers size={11} /> Backup Vault
        </Link>
      </div>
    </div>
  );
}

export function SettingsKpiDeck({
  formsCount,
  streamsCount,
  subjectsCount,
  classesCount,
  subjectTeachersCount,
  termsCount,
  activeTermName,
  activeTab,
  onJumpTab,
}: {
  formsCount: number;
  streamsCount: number;
  subjectsCount: number;
  classesCount: number;
  subjectTeachersCount: number;
  termsCount: number;
  activeTermName: string;
  activeTab: string;
  onJumpTab: (tab: any) => void;
}) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 mb-3">
      <SettingsWaveOrbCard
        label="Forms / Grades"
        value={formsCount}
        subtext="8-4-4 & CBC levels"
        badge="LEVELS"
        tone="indigo"
        seed={1}
        icon={<FiLayers size={14} />}
        active={activeTab === 'forms'}
        onClick={() => onJumpTab('forms')}
      />
      <SettingsWaveOrbCard
        label="Class Streams"
        value={streamsCount}
        subtext="Parallel sections"
        badge="STREAMS"
        tone="cyan"
        seed={2}
        icon={<FiGrid size={14} />}
        active={activeTab === 'streams'}
        onClick={() => onJumpTab('streams')}
      />
      <SettingsWaveOrbCard
        label="Subjects"
        value={subjectsCount}
        subtext="Core & elective catalog"
        badge="CURRICULUM"
        tone="emerald"
        seed={3}
        icon={<FiBook size={14} />}
        active={activeTab === 'subjects'}
        onClick={() => onJumpTab('subjects')}
      />
      <SettingsWaveOrbCard
        label="Active Classes"
        value={classesCount}
        subtext="Form + Stream + Teacher"
        badge="CLASSES"
        tone="amber"
        seed={4}
        icon={<FiUsers size={14} />}
        active={activeTab === 'classes'}
        onClick={() => onJumpTab('classes')}
      />
      <SettingsWaveOrbCard
        label="Teacher Links"
        value={subjectTeachersCount}
        subtext="Subject allocations"
        badge="ALLOCATED"
        tone="blue"
        seed={5}
        icon={<FiLink size={14} />}
        active={activeTab === 'subject-teachers'}
        onClick={() => onJumpTab('subject-teachers')}
      />
      <SettingsWaveOrbCard
        label="Academic Terms"
        value={termsCount}
        subtext={activeTermName || 'Set current term'}
        badge={activeTermName ? 'ACTIVE' : 'SETUP'}
        tone="teal"
        seed={6}
        icon={<FiCalendar size={14} />}
        active={activeTab === 'terms'}
        onClick={() => onJumpTab('terms')}
      />
    </div>
  );
}

export function SettingsDiagnosticsDrawer({
  schoolDetails,
  primaryDetails,
  activeTermName,
  formsCount,
  classesCount,
  subjectTeachersCount,
  onJumpTab,
}: {
  schoolDetails: any;
  primaryDetails: any;
  activeTermName: string;
  formsCount: number;
  classesCount: number;
  subjectTeachersCount: number;
  onJumpTab: (tab: any) => void;
}) {
  const checks = useMemo(
    () => [
      { label: 'Secondary Identity', ok: Boolean(schoolDetails?.school_name), tab: 'school-details', hint: schoolDetails?.school_name || 'Add name' },
      { label: 'Primary / JSS Info', ok: Boolean(primaryDetails?.school_name), tab: 'primary-school', hint: primaryDetails?.school_name || 'Optional' },
      { label: 'Active Term Set', ok: Boolean(activeTermName), tab: 'terms', hint: activeTermName || 'Activate 1 term' },
      { label: 'Classes & Streams', ok: formsCount > 0 && classesCount > 0, tab: 'classes', hint: `${classesCount} classes linked` },
      { label: 'Subject–Teacher Map', ok: subjectTeachersCount > 0, tab: 'subject-teachers', hint: `${subjectTeachersCount} links` },
      { label: 'Africa’s Talking SMS', ok: Boolean(schoolDetails?.sms_enabled && schoolDetails?.sms_api_key), tab: 'sms', hint: schoolDetails?.sms_enabled ? 'Enabled' : 'Disabled' },
      { label: 'M-Pesa Daraja STK', ok: Boolean(schoolDetails?.mpesa_shortcode && schoolDetails?.mpesa_consumer_key), tab: 'mpesa', hint: schoolDetails?.mpesa_shortcode || 'Not set' },
      { label: 'WhatsApp Gateway', ok: Boolean(schoolDetails?.whatsapp_enabled && schoolDetails?.whatsapp_token), tab: 'whatsapp', hint: schoolDetails?.whatsapp_enabled ? 'Enabled' : 'Disabled' },
    ],
    [schoolDetails, primaryDetails, activeTermName, formsCount, classesCount, subjectTeachersCount]
  );

  const passed = checks.filter((c) => c.ok).length;

  return (
    <div className="bg-white rounded-2xl border border-blue-200/80 p-4 shadow-xs mb-3 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <FiTarget className="text-indigo-600" />
          <h3 className="text-xs font-black uppercase tracking-wider text-slate-800">
            Institutional Configuration Readiness ({passed}/{checks.length} Ready)
          </h3>
        </div>
        <span className="text-[11px] font-bold text-slate-500">Click any card to configure immediately</span>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2">
        {checks.map((c) => (
          <button
            key={c.label}
            type="button"
            onClick={() => onJumpTab(c.tab)}
            className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
              c.ok
                ? 'bg-emerald-50/70 border-emerald-200 hover:bg-emerald-100/70'
                : 'bg-amber-50/70 border-amber-200 hover:bg-amber-100/70'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-black text-slate-800 truncate">{c.label}</span>
              {c.ok ? (
                <FiCheckCircle size={12} className="text-emerald-600 shrink-0" />
              ) : (
                <FiAlertTriangle size={12} className="text-amber-600 shrink-0" />
              )}
            </div>
            <p className="text-[10px] font-semibold text-slate-500 truncate mt-1">{c.hint}</p>
          </button>
        ))}
      </div>
    </div>
  );
}

export function TableFilterToolbar({
  title,
  subtitle,
  search,
  onSearchChange,
  perPage,
  onPerPageChange,
  totalFiltered,
}: {
  title: string;
  subtitle: string;
  search: string;
  onSearchChange: (v: string) => void;
  perPage: number;
  onPerPageChange: (n: number) => void;
  totalFiltered: number;
}) {
  return (
    <div className="px-4 py-3 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 bg-gradient-to-r from-slate-50/70 via-white to-blue-50/40">
      <div>
        <p className="text-xs font-black text-slate-900">{title}</p>
        <p className="text-[10.5px] font-semibold text-slate-500">{subtitle}</p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative">
          <FiSearch className="absolute left-3 top-2 text-slate-400" size={13} />
          <input
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Filter records…"
            className="pl-8 pr-3 py-1.5 text-xs font-semibold rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
        <select
          value={perPage}
          onChange={(e) => onPerPageChange(Number(e.target.value))}
          className="px-2.5 py-1.5 text-[11px] font-bold border border-slate-200 rounded-xl bg-white"
        >
          <option value={10}>10 / page</option>
          <option value={15}>15 / page</option>
          <option value={30}>30 / page</option>
          <option value={200}>All ({totalFiltered})</option>
        </select>
      </div>
    </div>
  );
}

export function TablePaginationFooter({
  page,
  perPage,
  totalFiltered,
  onPageChange,
}: {
  page: number;
  perPage: number;
  totalFiltered: number;
  onPageChange: (p: number) => void;
}) {
  const totalPages = Math.max(1, Math.ceil(totalFiltered / perPage));
  const safePage = Math.min(page, totalPages);
  return (
    <div className="px-4 py-2.5 border-t border-slate-100 bg-slate-50/70 flex flex-wrap items-center justify-between gap-2 text-xs">
      <span className="font-bold text-slate-500">
        Showing {totalFiltered === 0 ? 0 : (safePage - 1) * perPage + 1}–
        {Math.min(safePage * perPage, totalFiltered)} of {totalFiltered} records
      </span>
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => onPageChange(Math.max(1, safePage - 1))}
          disabled={safePage === 1}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 bg-white font-bold disabled:opacity-40 cursor-pointer"
        >
          <FiChevronLeft size={13} /> Prev
        </button>
        <span className="px-2 font-black text-slate-700">
          Page {safePage} / {totalPages}
        </span>
        <button
          type="button"
          onClick={() => onPageChange(Math.min(totalPages, safePage + 1))}
          disabled={safePage === totalPages}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 bg-white font-bold disabled:opacity-40 cursor-pointer"
        >
          Next <FiChevronRight size={13} />
        </button>
      </div>
    </div>
  );
}

export async function exportSettingsExcelWorkbook({
  schoolDetails,
  primaryDetails,
  forms,
  streams,
  subjects,
  classes,
  subjectTeachers,
  terms,
  teachers,
}: {
  schoolDetails: any;
  primaryDetails: any;
  forms: any[];
  streams: any[];
  subjects: any[];
  classes: any[];
  subjectTeachers: any[];
  terms: any[];
  teachers: any[];
}) {
  const wb = new ExcelJS.Workbook();
  wb.creator = 'APSIMS Settings Command';
  wb.created = new Date();

  const headerStyle = {
    font: { bold: true, color: { argb: 'FFFFFFFF' }, size: 10 },
    fill: { type: 'pattern' as const, pattern: 'solid' as const, fgColor: { argb: 'FF071E4E' } },
  };

  // Sheet 1: School Identity & Terms
  const ws1 = wb.addWorksheet('School Profiles & Terms');
  ws1.addRow(['Setting Field', 'Secondary Value', 'Primary / JSS Value']).eachCell((c) => Object.assign(c, headerStyle));
  [
    ['School Name', schoolDetails?.school_name || '—', primaryDetails?.school_name || '—'],
    ['Motto', schoolDetails?.motto || '—', primaryDetails?.motto || '—'],
    ['MoE Registration', schoolDetails?.registration_number || '—', primaryDetails?.registration_number || '—'],
    ['KNEC Code', schoolDetails?.knec_code || '—', primaryDetails?.knec_code || '—'],
    ['TSC Code', schoolDetails?.tsc_code || '—', primaryDetails?.tsc_code || '—'],
    ['County', schoolDetails?.county || '—', primaryDetails?.county || '—'],
    ['Email', schoolDetails?.email || '—', primaryDetails?.email || '—'],
    ['Phone', schoolDetails?.phone1 || '—', primaryDetails?.phone1 || '—'],
    ['Bank', schoolDetails?.bank_name || '—', primaryDetails?.bank_name || '—'],
    ['M-Pesa Paybill', schoolDetails?.mpesa_paybill || '—', primaryDetails?.mpesa_paybill || '—'],
  ].forEach((r) => ws1.addRow(r));
  ws1.addRow([]);
  ws1.addRow(['Term Name', 'Year', 'Start Date', 'End Date', 'Active']).eachCell((c) => Object.assign(c, headerStyle));
  terms.forEach((t) => ws1.addRow([t.term_name, t.academic_year, t.start_date, t.end_date, t.is_current ? 'ACTIVE' : 'No']));
  ws1.columns.forEach((c) => { c.width = 28; });

  // Sheet 2: Forms, Streams & Classes
  const ws2 = wb.addWorksheet('Forms, Streams & Classes');
  ws2.addRow(['Class Name', 'Form', 'Stream', 'Class Teacher', 'Year']).eachCell((c) => Object.assign(c, headerStyle));
  const fMap = new Map(forms.map((f) => [f.id, f.form_name]));
  const stMap = new Map(streams.map((s) => [s.id, s.stream_name]));
  const tMap = new Map(teachers.map((t) => [t.id, `${t.first_name} ${t.last_name}`]));
  classes.forEach((c) => {
    const fn = fMap.get(c.form_id) || '—';
    const sn = stMap.get(c.stream_id) || '—';
    ws2.addRow([`${fn} ${sn}`, fn, sn, tMap.get(c.teacher_id) || 'Unassigned', c.year || '—']);
  });
  ws2.columns.forEach((c) => { c.width = 24; });

  // Sheet 3: Subjects & Teacher Links
  const ws3 = wb.addWorksheet('Subjects & Allocations');
  ws3.addRow(['Subject Name', 'Code', 'Category', 'Assigned Teacher', 'Form', 'Stream']).eachCell((c) => Object.assign(c, headerStyle));
  const subMap = new Map(subjects.map((s) => [s.id, s]));
  subjectTeachers.forEach((st) => {
    const sb = subMap.get(st.subject_id);
    ws3.addRow([
      sb?.subject_name || '—',
      sb?.subject_code || '—',
      sb?.category || 'Core',
      tMap.get(st.teacher_id) || '—',
      st.form_id ? fMap.get(st.form_id) || '—' : 'All Forms',
      st.stream_id ? stMap.get(st.stream_id) || '—' : 'All Streams',
    ]);
  });
  ws3.columns.forEach((c) => { c.width = 22; });

  const buf = await wb.xlsx.writeBuffer();
  const blob = new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `APSIMS_Settings_Config_${new Date().toISOString().slice(0, 10)}.xlsx`;
  a.click();
  URL.revokeObjectURL(url);
}
