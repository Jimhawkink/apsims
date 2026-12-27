'use client';

import React from 'react';
import Link from 'next/link';
import {
  FiDatabase,
  FiShield,
  FiRefreshCw,
  FiDownload,
  FiActivity,
  FiSmartphone,
  FiLock,
  FiLayers,
  FiCheckCircle,
  FiAlertTriangle,
  FiHardDrive,
  FiCloud,
  FiTerminal,
  FiArrowRight,
  FiRepeat,
  FiEye,
  FiEyeOff,
  FiSettings,
  FiUsers,
} from 'react-icons/fi';

export type DbControlTab = 'switcher' | 'migrator' | 'vercel_envs' | 'backup' | 'sql_audit';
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

export function Db3DOrb({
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

export function DbWaveOrbCard({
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
      <svg
        viewBox="0 0 120 40"
        preserveAspectRatio="none"
        className="pointer-events-none absolute right-0 bottom-0 w-20 h-9 opacity-80"
      >
        <path d={`${wavePath} L120,40 L0,40 Z`} fill={p.waveFill} />
        <path d={wavePath} fill="none" stroke={p.waveStroke} strokeWidth="2" strokeLinecap="round" strokeOpacity="0.65" />
      </svg>

      <div className="relative z-10 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <Db3DOrb icon={icon} tone={tone} size="sm" />
          <div className="min-w-0">
            <div className="text-[9.5px] font-extrabold uppercase tracking-wider text-slate-500 truncate">
              {label}
            </div>
            <div className="text-base sm:text-lg font-black text-slate-900 tracking-tight leading-tight truncate">
              {value}
            </div>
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

export interface DbControlKpis {
  schoolName?: string;
  moeReg?: string;
  knecCode?: string;
  projectName: string;
  environmentLabel: string;
  isDefault: boolean;
  sourceLabel: string;
  latencyMs: number | null;
  existingTables: number;
  totalInventoryTables: number;
  totalSampleRows: number;
  configuredEnvs: number;
  totalEnvs: number;
  version: number;
  lastSwitchedAt: string;
}

/**
 * Flush APK-Style Canopy Top Bar + 6 Wave Sparkline KPI Deck
 * Matches /dashboard/hr-payroll/staff aesthetic seamlessly with zero wasted space.
 */
export function DbControlHeader({
  kpis,
  activeTab,
  onSelectTab,
  showKpis,
  onToggleKpis,
  loadingProbe,
  onProbeActive,
  onQuickBackup,
  backingUp,
}: {
  kpis: DbControlKpis;
  activeTab: DbControlTab;
  onSelectTab: (tab: DbControlTab) => void;
  showKpis: boolean;
  onToggleKpis: () => void;
  loadingProbe: boolean;
  onProbeActive: () => void;
  onQuickBackup: () => void;
  backingUp: boolean;
}) {
  const shortHost = kpis.projectName || 'APSIMS Supabase';

  return (
    <div className="-mt-2 space-y-2.5">
      {/* ── FLUSH SIGNATURE EMERALD -> NAVY -> ROYAL BLUE UNDULATING CANOPY CROWN ── */}
      <div className="relative overflow-hidden rounded-[20px] bg-white border border-blue-200/80 shadow-[0_8px_28px_-8px_rgba(12,45,107,0.16)]">
        <div className="relative h-8 w-full overflow-hidden">
          <svg className="absolute inset-0 w-full h-full" viewBox="0 0 1440 44" preserveAspectRatio="none">
            <defs>
              <linearGradient id="dbCanopyGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#059669" />
                <stop offset="22%" stopColor="#047857" />
                <stop offset="48%" stopColor="#071e4e" />
                <stop offset="76%" stopColor="#1d4ed8" />
                <stop offset="100%" stopColor="#10b981" />
              </linearGradient>
              <linearGradient id="dbCanopyHi" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#34d399" stopOpacity="0.45" />
                <stop offset="50%" stopColor="#60a5fa" stopOpacity="0.35" />
                <stop offset="100%" stopColor="#a7f3d0" stopOpacity="0.4" />
              </linearGradient>
            </defs>
            <path d="M0,0 L1440,0 L1440,26 C1220,42 980,14 720,28 C460,42 220,16 0,32 Z" fill="url(#dbCanopyGrad)" />
            <path d="M0,0 L1440,0 L1440,14 C1180,26 900,8 620,19 C340,30 160,10 0,20 Z" fill="url(#dbCanopyHi)" />
          </svg>
          <div className="relative z-10 h-full px-3.5 sm:px-4 flex items-center justify-between text-white">
            <div className="flex items-center gap-2 min-w-0">
              <span className="inline-flex items-center gap-1.5 text-[10px] font-black tracking-wider uppercase">
                <span className="w-2 h-2 rounded-full bg-emerald-300 animate-pulse" />
                APSIMS Super Vault Canopy
              </span>
              <span className="hidden sm:inline text-white/50 text-xs">|</span>
              <span className="hidden sm:inline text-[10px] font-bold text-emerald-100 truncate">
                {kpis.schoolName || 'APSIMS School Management'}
                {kpis.moeReg ? ` · MoE ${kpis.moeReg}` : ''}
                {kpis.knecCode ? ` · KNEC ${kpis.knecCode}` : ''}
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="px-2 py-0.5 rounded-full bg-rose-500/80 border border-white/30 text-[9.5px] font-black uppercase tracking-wide">
                Super Admin Only
              </span>
              <span className="px-2 py-0.5 rounded-full bg-white/15 border border-white/25 text-[9.5px] font-black tracking-wide">
                {kpis.environmentLabel.toUpperCase()} · v{kpis.version}
              </span>
            </div>
          </div>
        </div>

        {/* ── COMPACT GLASS IDENTITY & COMMAND ROW ── */}
        <div
          className="px-3.5 sm:px-4 py-2.5 flex flex-col xl:flex-row xl:items-center xl:justify-between gap-2.5"
          style={{ background: 'linear-gradient(180deg, #ffffff 0%, #f5f9ff 100%)' }}
        >
          <div className="flex items-center gap-3 min-w-0">
            <Db3DOrb icon={<FiDatabase size={18} />} tone="indigo" size="md" />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <h1 className="text-base sm:text-lg font-black text-slate-900 tracking-tight leading-tight">
                  Super Config, Vercel Envs &amp; Database Vault
                </h1>
                <span className="px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 text-[9.5px] font-extrabold uppercase tracking-wider">
                  Web + APK Synced
                </span>
                <span className="hidden sm:inline-flex px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[9.5px] font-extrabold uppercase tracking-wider">
                  AES-256-GCM Zero-Exposure
                </span>
              </div>
              <p className="text-[11px] font-medium text-slate-500 truncate mt-0.5">
                Live Supabase Switcher · 4-Step Zero-Loss Migrator · Encrypted Vercel Env Vault · 190+ Table Backup &amp; FK-Safe Restore
              </p>
            </div>
          </div>

          {/* Right Quick Command Deck */}
          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => onSelectTab('switcher')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-extrabold text-white shadow-sm hover:scale-[1.02] active:scale-95 transition-all cursor-pointer"
              style={{ background: 'linear-gradient(135deg, #047857 0%, #1d4ed8 100%)' }}
            >
              <FiRepeat size={13} /> Switch Supabase
            </button>

            <button
              type="button"
              onClick={() => onSelectTab('vercel_envs')}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-[11px] font-bold bg-indigo-50 text-indigo-800 border border-indigo-200 hover:bg-indigo-100 transition-all cursor-pointer"
            >
              <FiCloud size={12} /> Vercel Envs ({kpis.configuredEnvs})
            </button>

            <button
              type="button"
              onClick={onQuickBackup}
              disabled={backingUp}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-[11px] font-bold bg-emerald-600 hover:bg-emerald-700 text-white shadow-2xs disabled:opacity-60 transition-all cursor-pointer"
            >
              <FiDownload size={12} />
              {backingUp ? 'Exporting…' : 'Full JSON Backup'}
            </button>

            <button
              type="button"
              onClick={onToggleKpis}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] font-bold border transition-all cursor-pointer ${
                showKpis
                  ? 'bg-sky-100 text-sky-900 border-sky-300'
                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
              }`}
              title="Show or Hide Top Wave Metric Cards to bring DataGrid higher"
            >
              {showKpis ? <FiEye size={12} /> : <FiEyeOff size={12} />}
              <span>KPIs</span>
            </button>

            <button
              type="button"
              onClick={onProbeActive}
              disabled={loadingProbe}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] font-bold bg-white text-slate-700 border border-slate-200 hover:bg-slate-50 transition-all cursor-pointer"
              title="Probe Active Supabase Health & Row Counts"
            >
              <FiRefreshCw size={12} className={loadingProbe ? 'animate-spin' : ''} />
              <span>Probe</span>
            </button>
          </div>
        </div>

        {/* ── COMPACT CROSS-MODULE QUICK RIBBON ── */}
        <div className="px-3.5 sm:px-4 py-1.5 bg-slate-50/90 border-t border-slate-100 flex items-center gap-1.5 overflow-x-auto">
          <span className="text-[9.5px] font-black uppercase tracking-wider text-slate-400 mr-1 shrink-0">
            Super Suite:
          </span>
          {[
            { id: 'switcher' as DbControlTab, label: 'Live DB Switcher', icon: FiRepeat, cls: 'text-indigo-700 bg-indigo-50 border-indigo-200' },
            { id: 'migrator' as DbControlTab, label: 'Zero-Loss Migrator', icon: FiArrowRight, cls: 'text-blue-700 bg-blue-50 border-blue-200' },
            { id: 'vercel_envs' as DbControlTab, label: `Vercel & Env Vault (${kpis.totalEnvs})`, icon: FiCloud, cls: 'text-purple-700 bg-purple-50 border-purple-200' },
            { id: 'backup' as DbControlTab, label: `Backup & Restore (${kpis.totalInventoryTables})`, icon: FiHardDrive, cls: 'text-emerald-700 bg-emerald-50 border-emerald-200' },
            { id: 'sql_audit' as DbControlTab, label: 'Bootstrap SQL & Audit', icon: FiTerminal, cls: 'text-amber-700 bg-amber-50 border-amber-200' },
          ].map((nav) => {
            const active = activeTab === nav.id;
            return (
              <button
                key={nav.id}
                type="button"
                onClick={() => onSelectTab(nav.id)}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10.5px] font-bold border shrink-0 transition-all cursor-pointer ${
                  active ? 'bg-slate-900 text-white border-slate-900 shadow-2xs' : `${nav.cls} hover:shadow-2xs`
                }`}
              >
                <nav.icon size={11} />
                {nav.label}
              </button>
            );
          })}
          <span className="h-3.5 w-px bg-slate-200 mx-0.5 shrink-0" />
          <Link
            href="/dashboard/settings"
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10.5px] font-bold border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 shrink-0"
          >
            <FiSettings size={11} /> System Settings
          </Link>
          <Link
            href="/dashboard/super-admin"
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10.5px] font-bold border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 shrink-0"
          >
            <FiUsers size={11} /> Super Admin Users
          </Link>
        </div>
      </div>

      {/* ── 6-CARD INTERACTIVE WAVE SPARKLINE KPI DECK ── */}
      {showKpis && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          <DbWaveOrbCard
            label="Active Supabase"
            value={kpis.isDefault ? 'Primary Env' : 'Switched'}
            subtext={`${shortHost} · v${kpis.version}`}
            badge={kpis.isDefault ? 'DEFAULT' : 'LIVE'}
            tone="blue"
            seed={1}
            icon={<FiDatabase size={14} />}
            active={activeTab === 'switcher'}
            onClick={() => onSelectTab('switcher')}
          />
          <DbWaveOrbCard
            label="Schema Coverage"
            value={`${kpis.existingTables}/${kpis.totalInventoryTables}`}
            subtext={kpis.latencyMs !== null ? `${kpis.latencyMs}ms latency` : 'Click Probe to scan'}
            badge="TABLES"
            tone="emerald"
            seed={2}
            progress={kpis.totalInventoryTables ? (kpis.existingTables / kpis.totalInventoryTables) * 100 : 0}
            icon={<FiActivity size={14} />}
            active={activeTab === 'backup'}
            onClick={() => onSelectTab('backup')}
          />
          <DbWaveOrbCard
            label="Core Live Rows"
            value={kpis.totalSampleRows.toLocaleString()}
            subtext="Verified across core tables"
            badge="PARITY"
            tone="indigo"
            seed={3}
            icon={<FiLayers size={14} />}
            active={activeTab === 'migrator'}
            onClick={() => onSelectTab('migrator')}
          />
          <DbWaveOrbCard
            label="Vercel Envs Vault"
            value={`${kpis.configuredEnvs}/${kpis.totalEnvs}`}
            subtext="AES-256-GCM masked keys"
            badge="ENCRYPTED"
            tone="teal"
            seed={4}
            progress={kpis.totalEnvs ? (kpis.configuredEnvs / kpis.totalEnvs) * 100 : 0}
            icon={<FiLock size={14} />}
            active={activeTab === 'vercel_envs'}
            onClick={() => onSelectTab('vercel_envs')}
          />
          <DbWaveOrbCard
            label="Web + APK Sync"
            value={`v${kpis.version}`}
            subtext="Live API discovery active"
            badge="APK READY"
            tone="cyan"
            seed={5}
            icon={<FiSmartphone size={14} />}
            active={activeTab === 'switcher'}
            onClick={() => onSelectTab('switcher')}
          />
          <DbWaveOrbCard
            label="Routing Mode"
            value={kpis.sourceLabel}
            subtext={
              kpis.lastSwitchedAt && !kpis.lastSwitchedAt.startsWith('1970')
                ? new Date(kpis.lastSwitchedAt).toLocaleDateString()
                : 'Deployment baseline'
            }
            badge="AUDIT"
            tone="amber"
            seed={6}
            icon={<FiShield size={14} />}
            active={activeTab === 'sql_audit'}
            onClick={() => onSelectTab('sql_audit')}
          />
        </div>
      )}
    </div>
  );
}

export function DbNavTabs({
  activeTab,
  onChange,
  envCount,
  auditCount,
}: {
  activeTab: DbControlTab;
  onChange: (t: DbControlTab) => void;
  envCount: number;
  auditCount: number;
}) {
  const tabs: Array<{
    id: DbControlTab;
    label: string;
    badge?: string;
    icon: React.ComponentType<{ size?: number }>;
  }> = [
    { id: 'switcher', label: 'Live DB Switcher', badge: 'Web + APK', icon: FiRepeat },
    { id: 'migrator', label: 'Zero-Loss Migrator', badge: '4-Step Wizard', icon: FiArrowRight },
    { id: 'vercel_envs', label: 'Vercel Envs & Secrets', badge: `${envCount} Set`, icon: FiCloud },
    { id: 'backup', label: 'Backup & Safe Restore', badge: '190+ Tables', icon: FiHardDrive },
    { id: 'sql_audit', label: 'SQL Setup & Audit', badge: `${auditCount}`, icon: FiTerminal },
  ];

  return (
    <div className="bg-white rounded-2xl border border-blue-100 p-1.5 shadow-xs flex flex-wrap gap-1.5">
      {tabs.map((t) => {
        const Icon = t.icon;
        const active = activeTab === t.id;
        return (
          <button
            key={t.id}
            onClick={() => onChange(t.id)}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-extrabold transition-all cursor-pointer ${
              active
                ? 'bg-gradient-to-r from-[#071e4e] via-[#1d4ed8] to-[#059669] text-white shadow-sm'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Icon size={14} />
            <span>{t.label}</span>
            {t.badge && (
              <span
                className={`px-1.5 py-0.5 rounded-md text-[10px] font-black ${
                  active ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
                }`}
              >
                {t.badge}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

export function StatusNoticeBanner({
  tone,
  title,
  message,
}: {
  tone: 'emerald' | 'amber' | 'rose' | 'blue';
  title: string;
  message: string;
}) {
  const styles = {
    emerald: 'bg-emerald-50 border-emerald-200 text-emerald-900',
    amber: 'bg-amber-50 border-amber-200 text-amber-900',
    rose: 'bg-rose-50 border-rose-200 text-rose-900',
    blue: 'bg-blue-50 border-blue-200 text-blue-900',
  }[tone];
  const Icon = tone === 'emerald' ? FiCheckCircle : FiAlertTriangle;
  return (
    <div className={`rounded-2xl border px-4 py-3 flex items-start gap-3 ${styles}`}>
      <Icon size={17} className="mt-0.5 flex-shrink-0" />
      <div className="text-xs leading-relaxed">
        <p className="font-black">{title}</p>
        <p className="opacity-90 mt-0.5">{message}</p>
      </div>
    </div>
  );
}
