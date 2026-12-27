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
  FiUsers,
  FiUserPlus,
  FiDownload,
  FiRefreshCw,
  FiCheckCircle,
  FiShield,
  FiKey,
  FiEye,
  FiEyeOff,
  FiBarChart2,
  FiAlertTriangle,
  FiLock,
  FiDatabase,
  FiSettings,
  FiHardDrive,
  FiActivity,
  FiChevronDown,
  FiChevronUp,
  FiUserCheck,
} from 'react-icons/fi';
import {
  ROLES_META,
  isSuperAdminAccount,
  getRoleMeta,
  type SuperAdminTab,
} from './super-admin-config';

ChartJS.register(CategoryScale, LinearScale, BarElement, ArcElement, Title, Tooltip, Legend);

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

export function SA3DOrb({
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

export function SAWaveOrbCard({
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
          <SA3DOrb icon={icon} tone={tone} size="sm" />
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

export function SuperAdminCanopyHeader({
  school,
  totalUsers,
  activeUsers,
  inactiveUsers,
  loading,
  showKpis,
  onToggleKpis,
  showAnalytics,
  onToggleAnalytics,
  activeTab,
  onSelectTab,
  onOpenAdd,
  onExportExcel,
  onExportCSV,
  onRefresh,
  isSuperAdmin,
  auditCount,
}: {
  school: { school_name?: string; registration_number?: string; knec_code?: string };
  totalUsers: number;
  activeUsers: number;
  inactiveUsers: number;
  loading: boolean;
  showKpis: boolean;
  onToggleKpis: () => void;
  showAnalytics: boolean;
  onToggleAnalytics: () => void;
  activeTab: SuperAdminTab;
  onSelectTab: (tab: SuperAdminTab) => void;
  onOpenAdd: () => void;
  onExportExcel: () => void;
  onExportCSV: () => void;
  onRefresh: () => void;
  isSuperAdmin: boolean;
  auditCount: number;
}) {
  return (
    <div className="relative overflow-hidden rounded-[20px] bg-white border border-blue-200/80 shadow-[0_8px_28px_-8px_rgba(12,45,107,0.16)] -mt-2 mb-3">
      {/* ── Signature Undulating Emerald -> Navy -> Royal Blue Canopy Crown ── */}
      <div className="relative h-8 w-full overflow-hidden">
        <svg className="absolute inset-0 w-full h-full" viewBox="0 0 1440 44" preserveAspectRatio="none">
          <defs>
            <linearGradient id="saApkCanopyGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#059669" />
              <stop offset="22%" stopColor="#047857" />
              <stop offset="48%" stopColor="#071e4e" />
              <stop offset="76%" stopColor="#1d4ed8" />
              <stop offset="100%" stopColor="#10b981" />
            </linearGradient>
            <linearGradient id="saApkCanopyHi" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#34d399" stopOpacity="0.45" />
              <stop offset="50%" stopColor="#60a5fa" stopOpacity="0.35" />
              <stop offset="100%" stopColor="#a7f3d0" stopOpacity="0.4" />
            </linearGradient>
          </defs>
          <path d="M0,0 L1440,0 L1440,26 C1220,42 980,14 720,28 C460,42 220,16 0,32 Z" fill="url(#saApkCanopyGrad)" />
          <path d="M0,0 L1440,0 L1440,14 C1180,26 900,8 620,19 C340,30 160,10 0,20 Z" fill="url(#saApkCanopyHi)" />
        </svg>
        <div className="relative z-10 h-full px-3.5 sm:px-4 flex items-center justify-between text-white">
          <div className="flex items-center gap-2 min-w-0">
            <span className="inline-flex items-center gap-1.5 text-[10px] font-black tracking-wider uppercase">
              <span className="w-2 h-2 rounded-full bg-emerald-300 animate-pulse" />
              APSIMS Super Admin Command
            </span>
            <span className="hidden sm:inline text-white/50 text-xs">|</span>
            <span className="hidden sm:inline text-[10px] font-bold text-emerald-100 truncate">
              {school.school_name || 'APSIMS School Management'}
              {school.registration_number ? ` · MoE ${school.registration_number}` : ''}
              {school.knec_code ? ` · KNEC ${school.knec_code}` : ''}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 rounded-full bg-white/15 border border-white/25 text-[9.5px] font-black tracking-wide">
              {activeUsers}/{totalUsers} ACTIVE ACCOUNTS
            </span>
            {inactiveUsers > 0 && (
              <span className="hidden md:inline-flex px-2 py-0.5 rounded-full bg-rose-500/70 border border-white/30 text-white text-[9.5px] font-black">
                {inactiveUsers} Suspended
              </span>
            )}
          </div>
        </div>
      </div>

      {/* ── Glass Identity & Action Command Bar ── */}
      <div
        className="px-3.5 sm:px-4 py-2.5 flex flex-col xl:flex-row xl:items-center xl:justify-between gap-2.5"
        style={{ background: 'linear-gradient(180deg, #ffffff 0%, #f5f9ff 100%)' }}
      >
        <div className="flex items-center gap-3 min-w-0">
          <SA3DOrb icon={<FiShield size={18} />} tone="rose" size="md" />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <h1 className="text-base sm:text-lg font-black text-slate-900 tracking-tight leading-tight">
                Super Admin — Access, Roles &amp; Security Command
              </h1>
              <span className="px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200 text-[9.5px] font-extrabold uppercase tracking-wider">
                {ROLES_META.length} Role Tiers
              </span>
              <span className="hidden sm:inline-flex px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[9.5px] font-extrabold uppercase tracking-wider">
                Live Audit Telemetry
              </span>
            </div>
            <p className="text-[11px] font-medium text-slate-500 truncate mt-0.5">
              Granular 70+ Page RBAC Matrix · Teacher Record Linking · Role Default Synchronization · Security Audit &amp; Excel Reporting
            </p>
          </div>
        </div>

        {/* Right Command Buttons */}
        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onOpenAdd}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-extrabold text-white shadow-sm hover:scale-[1.02] active:scale-95 transition-all cursor-pointer"
            style={{ background: 'linear-gradient(135deg, #047857 0%, #1d4ed8 100%)' }}
          >
            <FiUserPlus size={14} /> Add User
          </button>

          <button
            type="button"
            onClick={onExportExcel}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-[11px] font-bold bg-emerald-600 hover:bg-emerald-700 text-white shadow-2xs transition-all cursor-pointer"
          >
            <FiDownload size={13} /> 3-Sheet Excel
          </button>

          <button
            type="button"
            onClick={onExportCSV}
            className="inline-flex items-center gap-1 px-2 py-1.5 rounded-xl text-[11px] font-bold bg-white text-slate-700 border border-slate-200 hover:bg-slate-50 transition-all cursor-pointer"
          >
            <FiDownload size={12} /> CSV
          </button>

          <button
            type="button"
            onClick={onToggleAnalytics}
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] font-bold border transition-all cursor-pointer ${
              showAnalytics
                ? 'bg-purple-600 text-white border-purple-700'
                : 'bg-purple-50 text-purple-800 border-purple-200 hover:bg-purple-100'
            }`}
          >
            <FiBarChart2 size={12} /> Analytics
            {showAnalytics ? <FiChevronUp size={12} /> : <FiChevronDown size={12} />}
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

      {/* ── Quick Suite Ribbon ── */}
      <div className="px-3.5 sm:px-4 py-1.5 bg-slate-50/90 border-t border-slate-100 flex items-center gap-1.5 overflow-x-auto">
        <span className="text-[9.5px] font-black uppercase tracking-wider text-slate-400 mr-1 shrink-0">Command Tabs:</span>
        {[
          { id: 'users' as SuperAdminTab, label: `Users Directory (${totalUsers})`, icon: FiUsers, cls: 'text-blue-700 bg-blue-50 border-blue-200' },
          { id: 'roles' as SuperAdminTab, label: `Roles & Presets (${ROLES_META.length})`, icon: FiShield, cls: 'text-indigo-700 bg-indigo-50 border-indigo-200' },
          { id: 'permissions' as SuperAdminTab, label: 'Permissions Matrix', icon: FiKey, cls: 'text-purple-700 bg-purple-50 border-purple-200' },
          { id: 'audit' as SuperAdminTab, label: `Security Audit Log (${auditCount})`, icon: FiActivity, cls: 'text-emerald-700 bg-emerald-50 border-emerald-200' },
        ].map((nav) => (
          <button
            key={nav.id}
            type="button"
            onClick={() => onSelectTab(nav.id)}
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10.5px] font-bold border shrink-0 transition-all cursor-pointer ${
              activeTab === nav.id ? 'bg-slate-900 text-white border-slate-900' : `${nav.cls} hover:shadow-2xs`
            }`}
          >
            <nav.icon size={11} />
            {nav.label}
          </button>
        ))}

        <span className="h-3.5 w-px bg-slate-200 mx-0.5 shrink-0" />
        {isSuperAdmin && (
          <Link
            href="/dashboard/super-admin/database"
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10.5px] font-bold border border-rose-200 bg-rose-50 text-rose-800 hover:bg-rose-100 shrink-0"
          >
            <FiDatabase size={11} /> Super Config, Envs &amp; DB Vault
          </Link>
        )}
        <Link
          href="/dashboard/settings"
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10.5px] font-bold border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 shrink-0"
        >
          <FiSettings size={11} /> System Settings
        </Link>
        <Link
          href="/dashboard/backup"
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10.5px] font-bold border border-teal-200 bg-teal-50 text-teal-800 hover:bg-teal-100 shrink-0"
        >
          <FiHardDrive size={11} /> Backups
        </Link>
      </div>
    </div>
  );
}

export function SuperAdminKpiDeck({
  users,
  auditCount,
  filterStatus,
  roleFilter,
  onQuickRoleFilter,
  onQuickStatusFilter,
  onOpenAuditTab,
}: {
  users: any[];
  auditCount: number;
  filterStatus: string;
  roleFilter: string;
  onQuickRoleFilter: (role: string) => void;
  onQuickStatusFilter: (status: string) => void;
  onOpenAuditTab: () => void;
}) {
  const m = useMemo(() => {
    const total = users.length;
    const active = users.filter((u) => u.is_active !== false).length;
    const superAdmins = users.filter((u) => isSuperAdminAccount(u)).length;
    const teachers = users.filter((u) => u.role === 'teacher').length;
    const linkedTeachers = users.filter((u) => Boolean(u.teacher_id)).length;
    const mustChange = users.filter((u) => Boolean(u.must_change_pass)).length;
    const loggedInEver = users.filter((u) => Boolean(u.last_login)).length;
    return { total, active, superAdmins, teachers, linkedTeachers, mustChange, loggedInEver };
  }, [users]);

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 mb-3">
      <SAWaveOrbCard
        label="Total Accounts"
        value={m.total}
        subtext={`${m.loggedInEver} signed in at least once`}
        badge="ALL"
        tone="blue"
        seed={1}
        icon={<FiUsers size={15} />}
        active={!roleFilter && filterStatus === 'all'}
        onClick={() => {
          onQuickRoleFilter('');
          onQuickStatusFilter('all');
        }}
      />
      <SAWaveOrbCard
        label="Active Access"
        value={m.active}
        subtext={`${m.total - m.active} suspended`}
        badge="LIVE"
        tone="emerald"
        seed={2}
        progress={m.total ? (m.active / m.total) * 100 : 0}
        icon={<FiCheckCircle size={15} />}
        active={filterStatus === 'active'}
        onClick={() => onQuickStatusFilter(filterStatus === 'active' ? 'all' : 'active')}
      />
      <SAWaveOrbCard
        label="Super Admins"
        value={m.superAdmins}
        subtext="Root vault & user authority"
        badge="ROOT"
        tone="rose"
        seed={3}
        icon={<FiLock size={15} />}
        active={roleFilter === 'admin'}
        onClick={() => onQuickRoleFilter(roleFilter === 'admin' ? '' : 'admin')}
      />
      <SAWaveOrbCard
        label="Teacher Accounts"
        value={m.teachers}
        subtext={`${m.linkedTeachers} linked to TSC staff`}
        badge="FACULTY"
        tone="indigo"
        seed={4}
        icon={<FiUserCheck size={15} />}
        active={roleFilter === 'teacher'}
        onClick={() => onQuickRoleFilter(roleFilter === 'teacher' ? '' : 'teacher')}
      />
      <SAWaveOrbCard
        label="Password Reset Due"
        value={m.mustChange}
        subtext="Flagged for next sign-in"
        badge="SECURITY"
        tone="amber"
        seed={5}
        icon={<FiAlertTriangle size={15} />}
        active={filterStatus === 'must_change'}
        onClick={() => onQuickStatusFilter(filterStatus === 'must_change' ? 'all' : 'must_change')}
      />
      <SAWaveOrbCard
        label="Audit Trail Logs"
        value={auditCount}
        subtext="Recent login & policy events"
        badge="AUDIT"
        tone="teal"
        seed={6}
        icon={<FiActivity size={15} />}
        onClick={onOpenAuditTab}
      />
    </div>
  );
}

export function SuperAdminAnalyticsDrawer({ users }: { users: any[] }) {
  const roleDistribution = useMemo(() => {
    return ROLES_META.map((r) => ({
      ...r,
      count: users.filter((u) => getRoleMeta(u.role).key === r.key).length,
    })).filter((r) => r.count > 0);
  }, [users]);

  const activeCount = users.filter((u) => u.is_active !== false).length;
  const inactiveCount = users.length - activeCount;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 mb-3">
      <div className="lg:col-span-2 bg-white rounded-2xl border border-blue-100 p-4 shadow-xs">
        <h3 className="text-xs font-black uppercase tracking-wider text-slate-800 mb-3">
          Accounts Distribution by Role
        </h3>
        <div className="h-52">
          <Bar
            data={{
              labels: roleDistribution.map((r) => r.label),
              datasets: [
                {
                  label: 'User Accounts',
                  data: roleDistribution.map((r) => r.count),
                  backgroundColor: roleDistribution.map((r) => r.color),
                  borderRadius: 8,
                },
              ],
            }}
            options={{
              responsive: true,
              maintainAspectRatio: false,
              plugins: { legend: { display: false } },
              scales: { y: { beginAtZero: true, ticks: { stepSize: 1 } } },
            }}
          />
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-blue-100 p-4 shadow-xs">
        <h3 className="text-xs font-black uppercase tracking-wider text-slate-800 mb-3">
          Access Adoption Health
        </h3>
        <div className="h-52 flex items-center justify-center">
          <Doughnut
            data={{
              labels: ['Active Accounts', 'Suspended Accounts'],
              datasets: [
                {
                  data: [activeCount, inactiveCount],
                  backgroundColor: ['#10b981', '#f43f5e'],
                  borderWidth: 0,
                },
              ],
            }}
            options={{
              responsive: true,
              maintainAspectRatio: false,
              plugins: { legend: { position: 'bottom' } },
            }}
          />
        </div>
      </div>
    </div>
  );
}
