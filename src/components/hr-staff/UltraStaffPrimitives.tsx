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
    FiUpload,
    FiDownload,
    FiPrinter,
    FiRefreshCw,
    FiCheckCircle,
    FiAward,
    FiBriefcase,
    FiDollarSign,
    FiShield,
    FiActivity,
    FiEye,
    FiEyeOff,
    FiBarChart2,
    FiClock,
    FiAlertTriangle,
    FiCalendar,
    FiTrendingUp,
    FiHeart,
    FiFileText,
    FiSliders,
    FiChevronDown,
    FiChevronUp,
} from 'react-icons/fi';
import {
    StaffMember,
    SchoolProfile,
    StaffHRContextData,
    fmtShortKES,
    fmtKES,
    evaluateCompliance,
    calcKenyaPayrollEstimate,
    staffKey,
} from './staff-types';

ChartJS.register(CategoryScale, LinearScale, BarElement, ArcElement, Title, Tooltip, Legend);

export type OrbTone = 'emerald' | 'blue' | 'indigo' | 'cyan' | 'amber' | 'rose' | 'teal';

const ORB_STYLES: Record<
    OrbTone,
    { orb: string; ring: string; glow: string; bgFade: string; border: string; waveStroke: string; waveFill: string; pillBg: string; pillText: string }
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

export function HR3DOrb({ icon, tone = 'blue', size = 'md' }: { icon: React.ReactNode; tone?: OrbTone; size?: 'sm' | 'md' | 'lg' }) {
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

/**
 * Flush APK-Style Canopy Top Bar (matches APSIMS Mobile AlphaSchoolCanopyHeader + zero top blank space)
 */
export function AlphaHRCanopyHeader({
    school,
    totalCount,
    activeCount,
    incompleteCount,
    loading,
    showKpis,
    onToggleKpis,
    showAnalytics,
    onToggleAnalytics,
    onOpenAdd,
    onOpenImport,
    onOpenAttendance,
    onExportExcel,
    onExportCSV,
    onPrintDirectory,
    onRefresh,
}: {
    school: SchoolProfile;
    totalCount: number;
    activeCount: number;
    incompleteCount: number;
    loading: boolean;
    showKpis: boolean;
    onToggleKpis: () => void;
    showAnalytics: boolean;
    onToggleAnalytics: () => void;
    onOpenAdd: () => void;
    onOpenImport: () => void;
    onOpenAttendance: () => void;
    onExportExcel: () => void;
    onExportCSV: () => void;
    onPrintDirectory: () => void;
    onRefresh: () => void;
}) {
    return (
        <div className="relative overflow-hidden rounded-[20px] bg-white border border-blue-200/80 shadow-[0_8px_28px_-8px_rgba(12,45,107,0.16)] mb-3">
            {/* ── APK-Style Signature Emerald -> Navy -> Royal Blue Undulating Top Canopy Crown ── */}
            <div className="relative h-8 w-full overflow-hidden">
                <svg className="absolute inset-0 w-full h-full" viewBox="0 0 1440 44" preserveAspectRatio="none">
                    <defs>
                        <linearGradient id="hrApkCanopyGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                            <stop offset="0%" stopColor="#059669" />
                            <stop offset="22%" stopColor="#047857" />
                            <stop offset="48%" stopColor="#071e4e" />
                            <stop offset="76%" stopColor="#1d4ed8" />
                            <stop offset="100%" stopColor="#10b981" />
                        </linearGradient>
                        <linearGradient id="hrApkCanopyHi" x1="0%" y1="0%" x2="100%" y2="0%">
                            <stop offset="0%" stopColor="#34d399" stopOpacity="0.45" />
                            <stop offset="50%" stopColor="#60a5fa" stopOpacity="0.35" />
                            <stop offset="100%" stopColor="#a7f3d0" stopOpacity="0.4" />
                        </linearGradient>
                    </defs>
                    <path d="M0,0 L1440,0 L1440,26 C1220,42 980,14 720,28 C460,42 220,16 0,32 Z" fill="url(#hrApkCanopyGrad)" />
                    <path d="M0,0 L1440,0 L1440,14 C1180,26 900,8 620,19 C340,30 160,10 0,20 Z" fill="url(#hrApkCanopyHi)" />
                </svg>
                <div className="relative z-10 h-full px-3.5 sm:px-4 flex items-center justify-between text-white">
                    <div className="flex items-center gap-2 min-w-0">
                        <span className="inline-flex items-center gap-1.5 text-[10px] font-black tracking-wider uppercase">
                            <span className="w-2 h-2 rounded-full bg-emerald-300 animate-pulse" />
                            AlphaSchool HR Canopy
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
                            {activeCount}/{totalCount} ACTIVE
                        </span>
                        {incompleteCount > 0 && (
                            <span className="hidden md:inline-flex px-2 py-0.5 rounded-full bg-amber-400/25 border border-amber-300/40 text-amber-100 text-[9.5px] font-black">
                                {incompleteCount} Incomplete Profiles
                            </span>
                        )}
                    </div>
                </div>
            </div>

            {/* ── Compact Glass Identity & Quick-Action Command Row (Zero Wasted Space) ── */}
            <div
                className="px-3.5 sm:px-4 py-2.5 flex flex-col xl:flex-row xl:items-center xl:justify-between gap-2.5"
                style={{ background: 'linear-gradient(180deg, #ffffff 0%, #f5f9ff 100%)' }}
            >
                {/* Left Title + Status Chips */}
                <div className="flex items-center gap-3 min-w-0">
                    <HR3DOrb icon={<FiUsers size={18} />} tone="indigo" size="md" />
                    <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                            <h1 className="text-base sm:text-lg font-black text-slate-900 tracking-tight leading-tight">
                                Ultra Staff Directory &amp; HR Command
                            </h1>
                            <span className="px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 text-[9.5px] font-extrabold uppercase tracking-wider">
                                TSC + BOM + Support
                            </span>
                            <span className="hidden sm:inline-flex px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[9.5px] font-extrabold uppercase tracking-wider">
                                KRA 2025/26 Synced
                            </span>
                        </div>
                        <p className="text-[11px] font-medium text-slate-500 truncate mt-0.5">
                            360° Staff Profiles · Statutory KRA/SHIF/NSSF Engine · Teaching Workload · Leave, Appraisals &amp; Bulk Actions
                        </p>
                    </div>
                </div>

                {/* Right Command Buttons Deck */}
                <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                    <button
                        type="button"
                        onClick={onOpenAdd}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-extrabold text-white shadow-sm hover:scale-[1.02] active:scale-95 transition-all cursor-pointer"
                        style={{ background: 'linear-gradient(135deg, #047857 0%, #1d4ed8 100%)' }}
                    >
                        <FiUserPlus size={14} /> Add Staff
                    </button>

                    <button
                        type="button"
                        onClick={onOpenAttendance}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-[11px] font-bold bg-teal-50 text-teal-800 border border-teal-200 hover:bg-teal-100 transition-all cursor-pointer"
                        title="Batch Mark Today's Staff Attendance"
                    >
                        <FiClock size={13} /> Daily Roll Call
                    </button>

                    <button
                        type="button"
                        onClick={onOpenImport}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-[11px] font-bold bg-blue-50 text-blue-800 border border-blue-200 hover:bg-blue-100 transition-all cursor-pointer"
                        title="Bulk Import Staff via CSV"
                    >
                        <FiUpload size={13} /> Import CSV
                    </button>

                    <button
                        type="button"
                        onClick={onExportExcel}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-[11px] font-bold bg-emerald-600 hover:bg-emerald-700 text-white shadow-2xs transition-all cursor-pointer"
                        title="Download 3-Sheet Master Excel Workbook (Directory + KRA Statutory + Department Analytics)"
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
                        onClick={onPrintDirectory}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] font-bold bg-indigo-50 text-indigo-800 border border-indigo-200 hover:bg-indigo-100 transition-all cursor-pointer"
                    >
                        <FiPrinter size={12} /> Print
                    </button>

                    <button
                        type="button"
                        onClick={onToggleAnalytics}
                        className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] font-bold border transition-all cursor-pointer ${
                            showAnalytics
                                ? 'bg-purple-600 text-white border-purple-700'
                                : 'bg-purple-50 text-purple-800 border-purple-200 hover:bg-purple-100'
                        }`}
                        title="Toggle Charts & Workforce Analytics"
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
                        title="Show or Hide Top Metric Cards to bring DataGrid higher"
                    >
                        {showKpis ? <FiEye size={12} /> : <FiEyeOff size={12} />}
                        <span>KPIs</span>
                    </button>

                    <button
                        type="button"
                        onClick={onRefresh}
                        disabled={loading}
                        className="p-1.5 rounded-xl bg-white text-slate-600 hover:text-blue-700 border border-slate-200 hover:bg-slate-50 transition-all cursor-pointer"
                        title="Sync All HR & Staff Tables"
                    >
                        <FiRefreshCw size={13} className={loading ? 'animate-spin' : ''} />
                    </button>
                </div>
            </div>

            {/* ── Compact Cross-Module HR Suite Quick Ribbon ── */}
            <div className="px-3.5 sm:px-4 py-1.5 bg-slate-50/90 border-t border-slate-100 flex items-center gap-1.5 overflow-x-auto">
                <span className="text-[9.5px] font-black uppercase tracking-wider text-slate-400 mr-1 shrink-0">HR Suite:</span>
                {[
                    { href: '/dashboard/hr-payroll/payroll', label: 'Payroll & Payslips', icon: FiDollarSign, cls: 'text-emerald-700 bg-emerald-50 border-emerald-200' },
                    { href: '/dashboard/teachers/leave', label: 'Leave Portal', icon: FiCalendar, cls: 'text-blue-700 bg-blue-50 border-blue-200' },
                    { href: '/dashboard/teachers/appraisal', label: 'P1/P2 Appraisal', icon: FiAward, cls: 'text-purple-700 bg-purple-50 border-purple-200' },
                    { href: '/dashboard/teachers/cpd', label: 'Teacher CPD', icon: FiTrendingUp, cls: 'text-cyan-700 bg-cyan-50 border-cyan-200' },
                    { href: '/dashboard/hr-payroll/discipline', label: 'Discipline', icon: FiShield, cls: 'text-rose-700 bg-rose-50 border-rose-200' },
                    { href: '/dashboard/hr-payroll/welfare', label: 'Welfare & Loans', icon: FiHeart, cls: 'text-amber-700 bg-amber-50 border-amber-200' },
                    { href: '/dashboard/hr-payroll/recruitment', label: 'Recruitment', icon: FiBriefcase, cls: 'text-indigo-700 bg-indigo-50 border-indigo-200' },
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

/**
 * APK-Style 3D Orb + Wave Sparkline KPI Card
 */
export function HRWaveOrbCard({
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
                    <HR3DOrb icon={icon} tone={tone} size="sm" />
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

/**
 * 6-Card Interactive APK-Style KPI Deck
 */
export function HRKpiDeck({
    allStaff,
    hrContext,
    filterType,
    filterStatus,
    onQuickFilterType,
    onQuickFilterStatus,
    onOpenComplianceAudit,
}: {
    allStaff: StaffMember[];
    hrContext: StaffHRContextData;
    filterType: string;
    filterStatus: string;
    onQuickFilterType: (t: 'all' | 'teacher' | 'support' | 'subordinate') => void;
    onQuickFilterStatus: (st: string) => void;
    onOpenComplianceAudit: () => void;
}) {
    const metrics = useMemo(() => {
        const total = allStaff.length;
        const teachers = allStaff.filter((s) => s._type === 'teacher').length;
        const supportAndSub = total - teachers;
        const active = allStaff.filter((s) => s.status === 'Active').length;
        const onLeave = allStaff.filter((s) => s.status === 'On Leave').length;
        const male = allStaff.filter((s) => s.gender === 'Male').length;
        const female = allStaff.filter((s) => s.gender === 'Female').length;
        const totalBasic = allStaff.reduce((acc, s) => acc + Number(s.basic_salary || 0), 0);
        const totalNetEst = allStaff.reduce((acc, s) => acc + calcKenyaPayrollEstimate(s.basic_salary).netPay, 0);
        const avgComp = total
            ? Math.round(allStaff.reduce((acc, s) => acc + evaluateCompliance(s).score, 0) / total)
            : 100;
        const presentToday = allStaff.filter(
            (s) => hrContext.todayAttendanceByKey[staffKey(s)]?.status === 'Present'
        ).length;
        const checkedToday = allStaff.filter((s) => Boolean(hrContext.todayAttendanceByKey[staffKey(s)])).length;

        return {
            total,
            teachers,
            supportAndSub,
            active,
            onLeave,
            male,
            female,
            totalBasic,
            totalNetEst,
            avgComp,
            presentToday,
            checkedToday,
        };
    }, [allStaff, hrContext]);

    return (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 mb-3">
            <HRWaveOrbCard
                label="Total Workforce"
                value={metrics.total}
                subtext={`${metrics.male} M · ${metrics.female} F`}
                badge="ALL"
                tone="blue"
                seed={1}
                icon={<FiUsers size={15} />}
                active={filterType === 'all' && filterStatus === 'all'}
                onClick={() => {
                    onQuickFilterType('all');
                    onQuickFilterStatus('all');
                }}
            />
            <HRWaveOrbCard
                label="TSC Teachers"
                value={metrics.teachers}
                subtext={`${metrics.total ? Math.round((metrics.teachers / metrics.total) * 100) : 0}% of workforce`}
                badge="TSC"
                tone="indigo"
                seed={2}
                icon={<FiAward size={15} />}
                active={filterType === 'teacher'}
                onClick={() => onQuickFilterType(filterType === 'teacher' ? 'all' : 'teacher')}
            />
            <HRWaveOrbCard
                label="BOM & Support"
                value={metrics.supportAndSub}
                subtext="Support teachers & staff"
                badge="SUPPORT"
                tone="cyan"
                seed={3}
                icon={<FiBriefcase size={15} />}
                active={filterType === 'support' || filterType === 'subordinate'}
                onClick={() => onQuickFilterType(filterType === 'support' ? 'subordinate' : 'support')}
            />
            <HRWaveOrbCard
                label="Active & On Duty"
                value={metrics.active}
                subtext={`${metrics.onLeave} On Leave · ${metrics.presentToday} present`}
                badge={metrics.checkedToday > 0 ? `${metrics.checkedToday} LOGGED` : 'LIVE'}
                tone="emerald"
                seed={4}
                progress={metrics.total ? (metrics.active / metrics.total) * 100 : 0}
                icon={<FiCheckCircle size={15} />}
                active={filterStatus === 'Active'}
                onClick={() => onQuickFilterStatus(filterStatus === 'Active' ? 'all' : 'Active')}
            />
            <HRWaveOrbCard
                label="Monthly Basic"
                value={fmtShortKES(metrics.totalBasic)}
                subtext={`Est. Net: ${fmtShortKES(metrics.totalNetEst)}`}
                badge="KRA"
                tone="amber"
                seed={5}
                icon={<FiDollarSign size={15} />}
            />
            <HRWaveOrbCard
                label="HR Compliance"
                value={`${metrics.avgComp}%`}
                subtext="Click to filter incomplete"
                badge={metrics.avgComp >= 85 ? 'STRONG' : 'REVIEW'}
                tone={metrics.avgComp >= 80 ? 'teal' : 'rose'}
                seed={6}
                progress={metrics.avgComp}
                icon={<FiShield size={15} />}
                onClick={onOpenComplianceAudit}
            />
        </div>
    );
}

/**
 * Collapsible Visual Workforce & Department Intelligence Panel (Chart.js)
 */
export function HRWorkforceAnalyticsDrawer({
    staff,
    onSelectIncomplete,
}: {
    staff: StaffMember[];
    onSelectIncomplete: (member: StaffMember) => void;
}) {
    const analytics = useMemo(() => {
        const deptTotals = new Map<string, { count: number; wage: number }>();
        staff.forEach((s) => {
            const d = (s.department || 'Unassigned').trim() || 'Unassigned';
            const prev = deptTotals.get(d) || { count: 0, wage: 0 };
            prev.count++;
            prev.wage += Number(s.basic_salary || 0);
            deptTotals.set(d, prev);
        });
        const topDepts = Array.from(deptTotals.entries())
            .sort((a, b) => b[1].wage - a[1].wage)
            .slice(0, 7);

        const tsc = staff.filter((s) => s._type === 'teacher').length;
        const sup = staff.filter((s) => s._type === 'support').length;
        const sub = staff.filter((s) => s._type === 'subordinate').length;

        const incompleteList = staff
            .map((s) => ({ staff: s, comp: evaluateCompliance(s) }))
            .filter((x) => !x.comp.complete)
            .sort((a, b) => a.comp.score - b.comp.score)
            .slice(0, 6);

        return { topDepts, tsc, sup, sub, incompleteList };
    }, [staff]);

    const barData = {
        labels: analytics.topDepts.map(([d]) => (d.length > 16 ? d.slice(0, 15) + '…' : d)),
        datasets: [
            {
                label: 'Monthly Basic (KES)',
                data: analytics.topDepts.map(([, v]) => v.wage),
                backgroundColor: [
                    'rgba(37, 99, 235, 0.85)',
                    'rgba(5, 150, 105, 0.85)',
                    'rgba(79, 70, 229, 0.85)',
                    'rgba(8, 145, 178, 0.85)',
                    'rgba(217, 119, 6, 0.85)',
                    'rgba(124, 58, 237, 0.85)',
                    'rgba(225, 29, 72, 0.85)',
                ],
                borderRadius: 8,
            },
        ],
    };

    const doughnutData = {
        labels: ['TSC Teachers', 'Support Teachers', 'Subordinate Staff'],
        datasets: [
            {
                data: [analytics.tsc, analytics.sup, analytics.sub],
                backgroundColor: ['#4f46e5', '#0284c7', '#10b981'],
                borderWidth: 2,
                borderColor: '#ffffff',
            },
        ],
    };

    return (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 mb-3">
            {/* Dept Wage Distribution */}
            <div className="lg:col-span-5 bg-gradient-to-br from-white via-blue-50/40 to-indigo-50/30 border border-blue-200/70 rounded-2xl p-3.5 shadow-2xs">
                <div className="flex items-center justify-between mb-2">
                    <h3 className="text-xs font-black uppercase tracking-wider text-slate-800 flex items-center gap-1.5">
                        <FiBarChart2 className="text-blue-600" /> Department Wage Bill (Top 7)
                    </h3>
                    <span className="text-[10px] font-bold text-slate-500">KES / Month</span>
                </div>
                <div className="h-44">
                    <Bar
                        data={barData}
                        options={{
                            responsive: true,
                            maintainAspectRatio: false,
                            plugins: { legend: { display: false } },
                            scales: {
                                y: {
                                    ticks: {
                                        font: { size: 10 },
                                        callback: (v) => `${Math.round(Number(v) / 1000)}k`,
                                    },
                                    grid: { color: '#f1f5f9' },
                                },
                                x: { ticks: { font: { size: 10 } }, grid: { display: false } },
                            },
                        }}
                    />
                </div>
            </div>

            {/* Category Split */}
            <div className="lg:col-span-3 bg-gradient-to-br from-white via-emerald-50/35 to-cyan-50/35 border border-emerald-200/70 rounded-2xl p-3.5 shadow-2xs">
                <div className="flex items-center justify-between mb-2">
                    <h3 className="text-xs font-black uppercase tracking-wider text-slate-800 flex items-center gap-1.5">
                        <FiActivity className="text-emerald-600" /> Staff Structure
                    </h3>
                    <span className="text-[10px] font-bold text-emerald-700">{staff.length} Total</span>
                </div>
                <div className="h-44 flex items-center justify-center">
                    <Doughnut
                        data={doughnutData}
                        options={{
                            responsive: true,
                            maintainAspectRatio: false,
                            cutout: '62%',
                            plugins: {
                                legend: {
                                    position: 'bottom',
                                    labels: { boxWidth: 10, font: { size: 10, weight: 'bold' as any } },
                                },
                            },
                        }}
                    />
                </div>
            </div>

            {/* Missing Statutory / Profile Audit Alerts */}
            <div className="lg:col-span-4 bg-gradient-to-br from-white via-amber-50/40 to-rose-50/30 border border-amber-200/70 rounded-2xl p-3.5 shadow-2xs">
                <div className="flex items-center justify-between mb-2">
                    <h3 className="text-xs font-black uppercase tracking-wider text-slate-800 flex items-center gap-1.5">
                        <FiAlertTriangle className="text-amber-600" /> Statutory Compliance Gaps
                    </h3>
                    <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[9.5px] font-black">
                        Click to Complete
                    </span>
                </div>
                <div className="space-y-1.5 max-h-44 overflow-y-auto pr-1">
                    {analytics.incompleteList.length === 0 ? (
                        <div className="h-36 flex flex-col items-center justify-center text-emerald-700">
                            <FiCheckCircle size={24} className="mb-1" />
                            <p className="text-xs font-black">All staff statutory records are 100% complete!</p>
                        </div>
                    ) : (
                        analytics.incompleteList.map(({ staff: m, comp }) => (
                            <button
                                key={`${m._type}:${m.id}`}
                                type="button"
                                onClick={() => onSelectIncomplete(m)}
                                className="w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl bg-white/90 hover:bg-white border border-amber-200/70 text-left transition-all cursor-pointer"
                            >
                                <div className="min-w-0">
                                    <div className="text-[11px] font-extrabold text-slate-900 truncate">
                                        {m.first_name} {m.last_name}
                                    </div>
                                    <div className="text-[9.5px] text-rose-700 font-semibold truncate">
                                        Missing: {comp.missing.slice(0, 3).join(', ')}
                                        {comp.missing.length > 3 ? ` +${comp.missing.length - 3}` : ''}
                                    </div>
                                </div>
                                <span className="shrink-0 px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[10px] font-black">
                                    {comp.score}%
                                </span>
                            </button>
                        ))
                    )}
                </div>
            </div>
        </div>
    );
}
