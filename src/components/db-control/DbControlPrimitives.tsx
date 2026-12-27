'use client';

import React from 'react';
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
} from 'react-icons/fi';

export type DbControlTab = 'switcher' | 'migrator' | 'vercel_envs' | 'backup' | 'sql_audit';

export interface DbControlKpis {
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

export function DbControlHeader({
  kpis,
  loadingProbe,
  onProbeActive,
  onQuickBackup,
  backingUp,
  onOpenSqlTab,
}: {
  kpis: DbControlKpis;
  loadingProbe: boolean;
  onProbeActive: () => void;
  onQuickBackup: () => void;
  backingUp: boolean;
  onOpenSqlTab: () => void;
}) {
  const shortHost = (() => {
    try {
      return kpis.projectName || 'APSIMS Supabase';
    } catch {
      return 'APSIMS Supabase';
    }
  })();

  const kpiCards = [
    {
      label: 'ACTIVE SUPABASE',
      value: kpis.isDefault ? 'Primary Env' : 'Switched Live',
      sub: `${shortHost} · v${kpis.version}`,
      icon: FiDatabase,
      grad: 'from-blue-50 via-indigo-50/70 to-white',
      border: 'border-indigo-200/70',
      orb: 'from-blue-600 to-indigo-600',
      text: 'text-indigo-700',
    },
    {
      label: 'SCHEMA HEALTH',
      value: `${kpis.existingTables}/${kpis.totalInventoryTables}`,
      sub: kpis.latencyMs !== null ? `${kpis.latencyMs}ms round-trip latency` : 'Click Probe to verify',
      icon: FiActivity,
      grad: 'from-emerald-50 via-teal-50/70 to-white',
      border: 'border-emerald-200/70',
      orb: 'from-emerald-500 to-teal-600',
      text: 'text-emerald-700',
    },
    {
      label: 'SAMPLED RECORDS',
      value: kpis.totalSampleRows.toLocaleString(),
      sub: 'Core transactional rows live',
      icon: FiLayers,
      grad: 'from-violet-50 via-purple-50/70 to-white',
      border: 'border-violet-200/70',
      orb: 'from-violet-600 to-purple-600',
      text: 'text-violet-700',
    },
    {
      label: 'VERCEL & ENV VAULT',
      value: `${kpis.configuredEnvs}/${kpis.totalEnvs}`,
      sub: 'AES-256-GCM masked secrets',
      icon: FiLock,
      grad: 'from-amber-50 via-orange-50/70 to-white',
      border: 'border-amber-200/70',
      orb: 'from-amber-500 to-orange-600',
      text: 'text-amber-700',
    },
    {
      label: 'WEB + APK ROUTING',
      value: `Sync v${kpis.version}`,
      sub: 'Dynamic API + Android discovery',
      icon: FiSmartphone,
      grad: 'from-cyan-50 via-sky-50/70 to-white',
      border: 'border-cyan-200/70',
      orb: 'from-cyan-500 to-blue-600',
      text: 'text-cyan-700',
    },
    {
      label: 'ROUTING LAYER',
      value: kpis.sourceLabel,
      sub: kpis.lastSwitchedAt && !kpis.lastSwitchedAt.startsWith('1970')
        ? `Updated ${new Date(kpis.lastSwitchedAt).toLocaleDateString()}`
        : 'Default environment baseline',
      icon: FiShield,
      grad: 'from-rose-50 via-pink-50/70 to-white',
      border: 'border-rose-200/70',
      orb: 'from-rose-500 to-red-600',
      text: 'text-rose-700',
    },
  ];

  return (
    <div className="-mt-2 space-y-3">
      {/* ══ ULTRA-PREMIUM CANOPY HEADER STRIP ══ */}
      <div className="relative overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-sm">
        <div
          className="h-1.5 w-full"
          style={{
            background:
              'linear-gradient(90deg, #0f172a 0%, #1d4ed8 28%, #0ea5e9 52%, #10b981 76%, #7c3aed 100%)',
          }}
        />
        <div
          className="absolute inset-0 pointer-events-none opacity-45"
          style={{
            background:
              'radial-gradient(circle at 92% 18%, rgba(59,130,246,0.14), transparent 45%), radial-gradient(circle at 8% 85%, rgba(16,185,129,0.10), transparent 40%)',
          }}
        />

        <div className="relative px-4 sm:px-6 py-4 flex flex-col xl:flex-row xl:items-center xl:justify-between gap-4">
          <div className="flex items-start sm:items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-slate-900 via-blue-900 to-indigo-700 text-white flex items-center justify-center shadow-lg shadow-blue-900/20 flex-shrink-0 border border-white/20">
              <FiDatabase size={22} />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-rose-600 text-white shadow-sm">
                  <FiShield size={10} /> Super Admin Only
                </span>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-emerald-50 text-emerald-700 border border-emerald-200">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  Zero-Exposure Vault
                </span>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">
                  {kpis.environmentLabel} · v{kpis.version}
                </span>
              </div>
              <h1 className="text-lg sm:text-xl font-black text-slate-900 tracking-tight mt-1">
                APSIMS Super Vault — Database Switcher, Live Migrator &amp; Vercel Envs
              </h1>
              <p className="text-xs text-slate-500 font-medium">
                Safely backup, migrate without data loss, switch Supabase projects across Web + Mobile APK, and push encrypted Vercel credentials.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={onProbeActive}
              disabled={loadingProbe}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-extrabold bg-slate-900 text-white hover:bg-slate-800 disabled:opacity-60 shadow-sm transition-all cursor-pointer"
            >
              <FiRefreshCw size={13} className={loadingProbe ? 'animate-spin' : ''} />
              {loadingProbe ? 'Probing DB…' : 'Probe Active DB'}
            </button>
            <button
              onClick={onQuickBackup}
              disabled={backingUp}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-extrabold bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-60 shadow-sm transition-all cursor-pointer"
            >
              <FiDownload size={13} />
              {backingUp ? 'Exporting Vault…' : 'Full JSON Snapshot'}
            </button>
            <button
              onClick={onOpenSqlTab}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-extrabold bg-indigo-50 text-indigo-700 border border-indigo-200 hover:bg-indigo-100 transition-all cursor-pointer"
            >
              <FiTerminal size={13} />
              Routing SQL &amp; Audit
            </button>
          </div>
        </div>
      </div>

      {/* ══ 6-CARD 3D ORB TELEMETRY ROW ══ */}
      <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-2.5">
        {kpiCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className={`rounded-2xl border ${card.border} bg-gradient-to-br ${card.grad} p-3 shadow-xs hover:shadow-md transition-all`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[9px] font-black uppercase tracking-wider text-slate-500">
                  {card.label}
                </span>
                <div
                  className={`w-7 h-7 rounded-xl bg-gradient-to-br ${card.orb} text-white flex items-center justify-center shadow-sm`}
                >
                  <Icon size={13} />
                </div>
              </div>
              <div className={`text-base font-black mt-1.5 truncate ${card.text}`}>{card.value}</div>
              <div className="text-[10px] font-semibold text-slate-500 truncate mt-0.5">{card.sub}</div>
            </div>
          );
        })}
      </div>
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
    { id: 'vercel_envs', label: 'Vercel Envs & Secrets', badge: `${envCount} Keys`, icon: FiCloud },
    { id: 'backup', label: 'Backup & Safe Restore', badge: '180+ Tables', icon: FiHardDrive },
    { id: 'sql_audit', label: 'SQL Setup & Audit', badge: `${auditCount}`, icon: FiTerminal },
  ];

  return (
    <div className="bg-white rounded-2xl border border-slate-200/90 p-1.5 shadow-xs flex flex-wrap gap-1.5">
      {tabs.map((t) => {
        const Icon = t.icon;
        const active = activeTab === t.id;
        return (
          <button
            key={t.id}
            onClick={() => onChange(t.id)}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-extrabold transition-all cursor-pointer ${
              active
                ? 'bg-gradient-to-r from-slate-900 via-blue-900 to-indigo-800 text-white shadow-sm'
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
