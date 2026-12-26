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
    FiBell,
    FiUpload,
    FiDownload,
    FiPrinter,
    FiRefreshCw,
    FiEye,
    FiEyeOff,
    FiBarChart2,
    FiShield,
    FiCheckCircle,
    FiZap,
    FiSmartphone,
    FiChevronDown,
    FiChevronUp,
    FiLock,
    FiActivity,
} from 'react-icons/fi';
import {
    PortalUser,
    PortalNotification,
    SchoolBrandInfo,
    PortalUserType,
    PORTAL_ROLE_CONFIG,
    NOTIF_TYPE_CFG,
} from './portal-types';

ChartJS.register(CategoryScale, LinearScale, BarElement, ArcElement, Title, Tooltip, Legend);

export type POrbTone = 'emerald' | 'blue' | 'indigo' | 'cyan' | 'amber' | 'rose' | 'purple';

const ORB_THEME: Record<
    POrbTone,
    { orb: string; ring: string; glow: string; bgFade: string; border: string; wave: string; waveFill: string; pillBg: string; pillTxt: string }
> = {
    emerald: {
        orb: 'radial-gradient(circle at 30% 25%, #6ee7b7 0%, #10b981 45%, #047857 90%)',
        ring: 'rgba(16,185,129,0.28)',
        glow: '0 6px 16px -3px rgba(5,150,105,0.40)',
        bgFade: 'linear-gradient(155deg, #ffffff 0%, #f1fcf7 65%, #dcfce7 100%)',
        border: 'rgba(16,185,129,0.24)',
        wave: '#10b981',
        waveFill: 'rgba(16,185,129,0.13)',
        pillBg: '#d1fae5',
        pillTxt: '#065f46',
    },
    blue: {
        orb: 'radial-gradient(circle at 30% 25%, #93c5fd 0%, #3b82f6 45%, #1d4ed8 90%)',
        ring: 'rgba(59,130,246,0.28)',
        glow: '0 6px 16px -3px rgba(37,99,235,0.40)',
        bgFade: 'linear-gradient(155deg, #ffffff 0%, #f4f9ff 65%, #dbeafe 100%)',
        border: 'rgba(59,130,246,0.24)',
        wave: '#2563eb',
        waveFill: 'rgba(37,99,235,0.12)',
        pillBg: '#dbeafe',
        pillTxt: '#1e40af',
    },
    indigo: {
        orb: 'radial-gradient(circle at 30% 25%, #c7d2fe 0%, #6366f1 45%, #4338ca 90%)',
        ring: 'rgba(99,102,241,0.28)',
        glow: '0 6px 16px -3px rgba(79,70,229,0.40)',
        bgFade: 'linear-gradient(155deg, #ffffff 0%, #f6f7ff 65%, #e0e7ff 100%)',
        border: 'rgba(99,102,241,0.24)',
        wave: '#4f46e5',
        waveFill: 'rgba(79,70,229,0.12)',
        pillBg: '#e0e7ff',
        pillTxt: '#3730a3',
    },
    cyan: {
        orb: 'radial-gradient(circle at 30% 25%, #a5f3fc 0%, #06b6d4 45%, #0e7490 90%)',
        ring: 'rgba(6,182,212,0.28)',
        glow: '0 6px 16px -3px rgba(8,145,178,0.40)',
        bgFade: 'linear-gradient(155deg, #ffffff 0%, #f0fcff 65%, #cffafe 100%)',
        border: 'rgba(6,182,212,0.24)',
        wave: '#0891b2',
        waveFill: 'rgba(6,182,212,0.12)',
        pillBg: '#cffafe',
        pillTxt: '#155e75',
    },
    amber: {
        orb: 'radial-gradient(circle at 30% 25%, #fde68a 0%, #f59e0b 45%, #b45309 90%)',
        ring: 'rgba(245,158,11,0.30)',
        glow: '0 6px 16px -3px rgba(217,119,6,0.40)',
        bgFade: 'linear-gradient(155deg, #ffffff 0%, #fffcf2 65%, #fef3c7 100%)',
        border: 'rgba(245,158,11,0.26)',
        wave: '#d97706',
        waveFill: 'rgba(245,158,11,0.13)',
        pillBg: '#fef3c7',
        pillTxt: '#92400e',
    },
    rose: {
        orb: 'radial-gradient(circle at 30% 25%, #fda4af 0%, #f43f5e 45%, #be123c 90%)',
        ring: 'rgba(244,63,94,0.28)',
        glow: '0 6px 16px -3px rgba(225,29,72,0.40)',
        bgFade: 'linear-gradient(155deg, #ffffff 0%, #fff5f6 65%, #ffe4e6 100%)',
        border: 'rgba(244,63,94,0.24)',
        wave: '#e11d48',
        waveFill: 'rgba(244,63,94,0.12)',
        pillBg: '#ffe4e6',
        pillTxt: '#9f1239',
    },
    purple: {
        orb: 'radial-gradient(circle at 30% 25%, #e9d5ff 0%, #a855f7 45%, #7e22ce 90%)',
        ring: 'rgba(168,85,247,0.28)',
        glow: '0 6px 16px -3px rgba(126,34,206,0.40)',
        bgFade: 'linear-gradient(155deg, #ffffff 0%, #faf5ff 65%, #f3e8ff 100%)',
        border: 'rgba(168,85,247,0.24)',
        wave: '#9333ea',
        waveFill: 'rgba(147,51,234,0.12)',
        pillBg: '#f3e8ff',
        pillTxt: '#6b21a8',
    },
};

export function Portal3DOrb({ icon, tone = 'blue', size = 'sm' }: { icon: React.ReactNode; tone?: POrbTone; size?: 'sm' | 'md' }) {
    const t = ORB_THEME[tone];
    const dims = size === 'sm' ? 'w-8 h-8 rounded-xl' : 'w-10 h-10 rounded-xl';
    return (
        <div
            className={`relative shrink-0 flex items-center justify-center text-white overflow-hidden ${dims}`}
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
 * APK-Styled AlphaSchool Canopy Header featuring the Staff Page Emerald-Navy-Blue top strip,
 * unobstructed APK School Campus Canopy image (`/alphaschool-campus-canopy.png`) on the right,
 * Gold Crest Lockup on the left, curved blue bottom wave, and compact action strips.
 */
export function AlphaPortalsCanopyHeader({
    school,
    totalUsers,
    activeUsers,
    unreadAlerts,
    unprovisionedStudentsCount,
    loading,
    showKpis,
    onToggleKpis,
    showAnalytics,
    onToggleAnalytics,
    onOpenAddUser,
    onOpenSendNotif,
    onOpenProvisioning,
    onOpenApkPreview,
    onExportExcel,
    onExportCSV,
    onPrintCards,
    onRefresh,
    onSwitchTab,
}: {
    school: SchoolBrandInfo;
    totalUsers: number;
    activeUsers: number;
    unreadAlerts: number;
    unprovisionedStudentsCount: number;
    loading: boolean;
    showKpis: boolean;
    onToggleKpis: () => void;
    showAnalytics: boolean;
    onToggleAnalytics: () => void;
    onOpenAddUser: () => void;
    onOpenSendNotif: () => void;
    onOpenProvisioning: () => void;
    onOpenApkPreview: () => void;
    onExportExcel: () => void;
    onExportCSV: () => void;
    onPrintCards: () => void;
    onRefresh: () => void;
    onSwitchTab: (tab: 'users' | 'notifications' | 'activity' | 'provisioning') => void;
}) {
    const logoSrc = school.logo_url || '/school_logo.png';
    const motto = school.motto || school.school_motto || 'Educating for a Better Tomorrow';

    return (
        <div className="relative overflow-hidden rounded-[20px] bg-white border border-blue-200/85 shadow-[0_8px_28px_-8px_rgba(10,79,211,0.18)] mb-3">
            {/* ── 1. STAFF-PAGE PREMIUM TOP CANOPY STRIP (Emerald -> Navy -> Royal Blue Wave) ── */}
            <div className="relative h-8 w-full overflow-hidden">
                <svg className="absolute inset-0 w-full h-full" viewBox="0 0 1440 44" preserveAspectRatio="none">
                    <defs>
                        <linearGradient id="ptlApkCanopyGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                            <stop offset="0%" stopColor="#059669" />
                            <stop offset="22%" stopColor="#047857" />
                            <stop offset="48%" stopColor="#071e4e" />
                            <stop offset="76%" stopColor="#1d4ed8" />
                            <stop offset="100%" stopColor="#10b981" />
                        </linearGradient>
                        <linearGradient id="ptlApkCanopyHi" x1="0%" y1="0%" x2="100%" y2="0%">
                            <stop offset="0%" stopColor="#34d399" stopOpacity="0.45" />
                            <stop offset="50%" stopColor="#60a5fa" stopOpacity="0.35" />
                            <stop offset="100%" stopColor="#a7f3d0" stopOpacity="0.4" />
                        </linearGradient>
                    </defs>
                    <path d="M0,0 L1440,0 L1440,26 C1220,42 980,14 720,28 C460,42 220,16 0,32 Z" fill="url(#ptlApkCanopyGrad)" />
                    <path d="M0,0 L1440,0 L1440,14 C1180,26 900,8 620,19 C340,30 160,10 0,20 Z" fill="url(#ptlApkCanopyHi)" />
                </svg>
                <div className="relative z-10 h-full px-3.5 sm:px-4 flex items-center justify-between text-white">
                    <div className="flex items-center gap-2 min-w-0">
                        <span className="inline-flex items-center gap-1.5 text-[10px] font-black tracking-wider uppercase">
                            <span className="w-2 h-2 rounded-full bg-emerald-300 animate-pulse" />
                            AlphaSchool Portals Canopy
                        </span>
                        <span className="hidden sm:inline text-white/50 text-xs">|</span>
                        <span className="hidden sm:inline text-[10px] font-bold text-emerald-100 truncate">
                            {school.school_name || 'APSIMS School Management'}
                            {school.registration_number ? ` · MoE ${school.registration_number}` : ''}
                            {school.knec_code ? ` · KNEC ${school.knec_code}` : ''}
                        </span>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                        <span className="px-2 py-0.5 rounded-full bg-white/15 border border-white/25 text-[9.5px] font-black tracking-wide">
                            {activeUsers}/{totalUsers} ACTIVE
                        </span>
                        <span className="hidden sm:inline-flex px-2 py-0.5 rounded-full bg-amber-400/25 border border-amber-300/40 text-amber-100 text-[9.5px] font-black">
                            {unreadAlerts} Unread
                        </span>
                        {unprovisionedStudentsCount > 0 && (
                            <button
                                type="button"
                                onClick={onOpenProvisioning}
                                className="px-2 py-0.5 rounded-full bg-emerald-400/30 hover:bg-emerald-400/45 border border-emerald-200/45 text-white text-[9.5px] font-black cursor-pointer"
                            >
                                +{unprovisionedStudentsCount} Unlinked
                            </button>
                        )}
                    </div>
                </div>
            </div>

            {/* ── 2. CLEAN PEARL HERO BAND WITH UNOBSTRUCTED APK CAMPUS IMAGE ON RIGHT ── */}
            <div className="relative px-4 sm:px-5 pt-2.5 pb-5 overflow-hidden" style={{ background: 'linear-gradient(180deg, #ffffff 0%, #f5f9ff 100%)' }}>
                {/* Unobstructed Right-Aligned APK School Campus Canopy Building */}
                <div className="pointer-events-none select-none hidden md:block absolute right-3 top-0 bottom-2 w-[300px] lg:w-[370px] overflow-hidden">
                    <img
                        src="/alphaschool-campus-canopy.png"
                        alt="AlphaSchool Campus Building"
                        className="w-full h-full object-contain object-right-bottom opacity-95"
                    />
                    <div
                        className="absolute inset-y-0 left-0 w-16"
                        style={{ background: 'linear-gradient(90deg, #ffffff 0%, rgba(255,255,255,0) 100%)' }}
                    />
                </div>

                {/* Left Brand Lockup Matching APK LoginScreen */}
                <div className="relative z-10 flex items-center gap-3.5 min-w-0 md:pr-[330px] lg:pr-[400px]">
                    <div className="relative w-12 h-12 sm:w-14 sm:h-14 shrink-0 flex items-center justify-center">
                        <svg className="absolute inset-0 w-full h-full" viewBox="0 0 80 80">
                            <defs>
                                <linearGradient id="portalCrestRing" x1="0%" y1="0%" x2="100%" y2="100%">
                                    <stop offset="0%" stopColor="#0A3D91" />
                                    <stop offset="50%" stopColor="#1D4ED8" />
                                    <stop offset="100%" stopColor="#38BDF8" />
                                </linearGradient>
                            </defs>
                            <path
                                d="M 22 68 A 32 32 0 1 1 56 12"
                                fill="none"
                                stroke="url(#portalCrestRing)"
                                strokeWidth="6.5"
                                strokeLinecap="round"
                            />
                        </svg>
                        <img
                            src={logoSrc}
                            alt="School Crest"
                            onError={(e) => { (e.currentTarget as HTMLImageElement).src = '/school_logo.png'; }}
                            className="w-9 h-9 sm:w-10 sm:h-10 rounded-full object-cover bg-white shadow-sm"
                        />
                    </div>

                    <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-lg sm:text-xl font-black text-[#042254] tracking-tight">Alpha</span>
                            <span className="text-lg sm:text-xl font-black text-[#1D4ED8] tracking-tight">School</span>
                            <span className="px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 text-[9.5px] font-extrabold uppercase">
                                v5.0 Portals Command
                            </span>
                            <span className="hidden sm:inline-flex px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[9.5px] font-extrabold uppercase">
                                5-Role APK Sync
                            </span>
                        </div>
                        <div className="text-xs sm:text-sm font-extrabold text-slate-800 truncate">
                            {school.school_name || 'APSIMS - Alpha Plus School Information Management System'}
                        </div>
                        <div className="text-[11px] font-semibold italic text-blue-700 truncate">
                            &ldquo;{motto}&rdquo; · Parent, Student, Teacher, Bursar &amp; Principal Portal Access Hub
                        </div>
                    </div>
                </div>

                {/* Glossy APK Curved Blue Bottom Wave */}
                <div className="pointer-events-none absolute left-0 right-0 bottom-0 h-4">
                    <svg className="w-full h-full" viewBox="0 0 1200 28" preserveAspectRatio="none">
                        <defs>
                            <linearGradient id="portalHeroWave" x1="0%" y1="0%" x2="100%" y2="0%">
                                <stop offset="0%" stopColor="#0A4FD3" />
                                <stop offset="34%" stopColor="#2563EB" />
                                <stop offset="68%" stopColor="#38BDF8" />
                                <stop offset="100%" stopColor="#1D4ED8" />
                            </linearGradient>
                        </defs>
                        <path d="M 0 18 C 340 2, 740 16, 1200 6 L 1200 28 L 0 28 Z" fill="url(#portalHeroWave)" />
                        <path d="M 0 21 C 360 7, 780 20, 1200 11" fill="none" stroke="#93C5FD" strokeOpacity="0.65" strokeWidth="2.2" />
                    </svg>
                </div>
            </div>

            {/* ── 3. ACTION COMMAND BAR ── */}
            <div className="px-3.5 sm:px-4 py-2 bg-white flex flex-wrap items-center justify-between gap-2 border-t border-blue-100">
                <div className="flex flex-wrap items-center gap-1.5">
                    <button
                        type="button"
                        onClick={onOpenAddUser}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-extrabold text-white shadow-sm hover:scale-[1.02] active:scale-95 transition-all cursor-pointer"
                        style={{ background: 'linear-gradient(135deg, #059669 0%, #1d4ed8 100%)' }}
                    >
                        <FiUserPlus size={14} /> Add Portal User
                    </button>

                    <button
                        type="button"
                        onClick={onOpenProvisioning}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11.5px] font-extrabold bg-indigo-50 text-indigo-800 border border-indigo-200 hover:bg-indigo-100 transition-all cursor-pointer"
                        title="Auto-Generate Missing Parent, Student & Teacher Portal Accounts"
                    >
                        <FiZap size={13} /> Bulk Auto-Provision
                    </button>

                    <button
                        type="button"
                        onClick={onOpenSendNotif}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11.5px] font-extrabold bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100 transition-all cursor-pointer"
                    >
                        <FiBell size={13} /> Broadcast Alert
                    </button>

                    <button
                        type="button"
                        onClick={onOpenApkPreview}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11.5px] font-extrabold bg-cyan-50 text-cyan-800 border border-cyan-200 hover:bg-cyan-100 transition-all cursor-pointer"
                        title="Preview APK Mobile Login Theme & Share Portal Link"
                    >
                        <FiSmartphone size={13} /> APK Showcase
                    </button>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                    <button
                        type="button"
                        onClick={onExportExcel}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-[11px] font-bold bg-emerald-600 hover:bg-emerald-700 text-white shadow-2xs cursor-pointer"
                        title="Download 3-Sheet Excel Workbook (Portal Accounts + Notifications + Role Summary)"
                    >
                        <FiDownload size={12} /> 3-Sheet Excel
                    </button>

                    <button
                        type="button"
                        onClick={onExportCSV}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] font-bold bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 cursor-pointer"
                    >
                        <FiDownload size={12} /> CSV
                    </button>

                    <button
                        type="button"
                        onClick={onPrintCards}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] font-bold bg-blue-50 text-blue-800 border border-blue-200 hover:bg-blue-100 cursor-pointer"
                        title="Print Portal Login Cards with School Crest & Canopy Banner"
                    >
                        <FiPrinter size={12} /> Print Passes
                    </button>

                    <button
                        type="button"
                        onClick={onToggleAnalytics}
                        className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] font-bold border transition-all cursor-pointer ${
                            showAnalytics ? 'bg-purple-600 text-white border-purple-700' : 'bg-purple-50 text-purple-800 border-purple-200 hover:bg-purple-100'
                        }`}
                    >
                        <FiBarChart2 size={12} /> Analytics
                        {showAnalytics ? <FiChevronUp size={12} /> : <FiChevronDown size={12} />}
                    </button>

                    <button
                        type="button"
                        onClick={onToggleKpis}
                        className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] font-bold border transition-all cursor-pointer ${
                            showKpis ? 'bg-sky-100 text-sky-900 border-sky-300' : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                        }`}
                    >
                        {showKpis ? <FiEye size={12} /> : <FiEyeOff size={12} />}
                        <span>KPIs</span>
                    </button>

                    <button
                        type="button"
                        onClick={onRefresh}
                        disabled={loading}
                        className="p-1.5 rounded-xl bg-white border border-slate-200 text-slate-600 hover:text-blue-700 hover:bg-slate-50 cursor-pointer"
                        title="Sync Portal Database"
                    >
                        <FiRefreshCw size={13} className={loading ? 'animate-spin' : ''} />
                    </button>
                </div>
            </div>

            {/* ── 4. STAFF-STYLE BOTTOM SUITE QUICK RIBBON ── */}
            <div className="px-3.5 sm:px-4 py-1.5 bg-slate-50/90 border-t border-slate-100 flex items-center gap-1.5 overflow-x-auto">
                <span className="text-[9.5px] font-black uppercase tracking-wider text-slate-400 mr-1 shrink-0">Portals Suite:</span>
                <button
                    type="button"
                    onClick={() => onSwitchTab('users')}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10.5px] font-bold border text-blue-700 bg-blue-50 border-blue-200 shrink-0 hover:shadow-2xs cursor-pointer"
                >
                    <FiUsers size={11} /> Accounts Directory
                </button>
                <button
                    type="button"
                    onClick={() => onSwitchTab('notifications')}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10.5px] font-bold border text-amber-700 bg-amber-50 border-amber-200 shrink-0 hover:shadow-2xs cursor-pointer"
                >
                    <FiBell size={11} /> Push Notifications
                </button>
                <button
                    type="button"
                    onClick={() => onSwitchTab('activity')}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10.5px] font-bold border text-emerald-700 bg-emerald-50 border-emerald-200 shrink-0 hover:shadow-2xs cursor-pointer"
                >
                    <FiActivity size={11} /> Login Audit
                </button>
                <button
                    type="button"
                    onClick={() => onSwitchTab('provisioning')}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10.5px] font-bold border text-indigo-700 bg-indigo-50 border-indigo-200 shrink-0 hover:shadow-2xs cursor-pointer"
                >
                    <FiZap size={11} /> Auto-Provision
                </button>
                <Link
                    href="/portal/login"
                    target="_blank"
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10.5px] font-bold border text-cyan-700 bg-cyan-50 border-cyan-200 shrink-0 hover:shadow-2xs"
                >
                    <FiSmartphone size={11} /> Open Portal Login ↗
                </Link>
                <Link
                    href="/dashboard/hr-payroll/staff"
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10.5px] font-bold border text-purple-700 bg-purple-50 border-purple-200 shrink-0 hover:shadow-2xs"
                >
                    <FiShield size={11} /> Staff Directory
                </Link>
                <Link
                    href="/dashboard/students"
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10.5px] font-bold border text-teal-700 bg-teal-50 border-teal-200 shrink-0 hover:shadow-2xs"
                >
                    <FiUsers size={11} /> Students Directory
                </Link>
            </div>
        </div>
    );
}

/**
 * APK-Style 3D Orb & Wave KPI Deck for All 5 Portals + Adoption Metrics
 */
export function PortalsKpiDeck({
    users,
    notifications,
    filterRole,
    filterStatus,
    onQuickFilterRole,
    onQuickFilterStatus,
    onSwitchTab,
}: {
    users: PortalUser[];
    notifications: PortalNotification[];
    filterRole: 'all' | PortalUserType;
    filterStatus: 'all' | 'active' | 'inactive';
    onQuickFilterRole: (r: 'all' | PortalUserType) => void;
    onQuickFilterStatus: (s: 'all' | 'active' | 'inactive') => void;
    onSwitchTab: (tab: 'users' | 'notifications' | 'activity' | 'provisioning') => void;
}) {
    const metrics = useMemo(() => {
        const total = users.length;
        const count = (r: PortalUserType) => users.filter((u) => u.user_type === r).length;
        const active = users.filter((u) => u.is_active).length;
        const loggedIn = users.filter((u) => Boolean(u.last_login) || Number(u.login_count || 0) > 0).length;
        const unread = notifications.filter((n) => !n.is_read).length;
        return {
            total,
            principal: count('principal'),
            bursar: count('bursar'),
            parent: count('parent'),
            student: count('student'),
            teacher: count('teacher'),
            active,
            loggedIn,
            adoptionPct: total ? Math.round((loggedIn / total) * 100) : 0,
            unread,
        };
    }, [users, notifications]);

    const cards: {
        label: string;
        value: string | number;
        sub: string;
        badge: string;
        tone: POrbTone;
        icon: React.ReactNode;
        seed: number;
        progress?: number;
        active?: boolean;
        onClick: () => void;
    }[] = [
        {
            label: 'Total Accounts',
            value: metrics.total,
            sub: `${metrics.active} Active · ${metrics.adoptionPct}% adopted`,
            badge: 'ALL',
            tone: 'blue',
            seed: 1,
            icon: <FiUsers size={15} />,
            active: filterRole === 'all' && filterStatus === 'all',
            onClick: () => { onQuickFilterRole('all'); onQuickFilterStatus('all'); },
        },
        {
            label: 'Parents',
            value: metrics.parent,
            sub: 'APK Fee Pay & Grades',
            badge: 'PARENT',
            tone: 'indigo',
            seed: 2,
            icon: <FiUsers size={15} />,
            active: filterRole === 'parent',
            onClick: () => onQuickFilterRole(filterRole === 'parent' ? 'all' : 'parent'),
        },
        {
            label: 'Students',
            value: metrics.student,
            sub: 'Results & Timetable',
            badge: 'STUDENT',
            tone: 'purple',
            seed: 3,
            icon: <FiUsers size={15} />,
            active: filterRole === 'student',
            onClick: () => onQuickFilterRole(filterRole === 'student' ? 'all' : 'student'),
        },
        {
            label: 'Teachers',
            value: metrics.teacher,
            sub: 'Marks · Roll Call · Exams',
            badge: 'TSC',
            tone: 'amber',
            seed: 4,
            icon: <FiUsers size={15} />,
            active: filterRole === 'teacher',
            onClick: () => onQuickFilterRole(filterRole === 'teacher' ? 'all' : 'teacher'),
        },
        {
            label: 'Bursar & Admin',
            value: metrics.bursar + metrics.principal,
            sub: `${metrics.principal} Principal · ${metrics.bursar} Bursar`,
            badge: 'EXEC',
            tone: 'cyan',
            seed: 5,
            icon: <FiShield size={15} />,
            active: filterRole === 'principal' || filterRole === 'bursar',
            onClick: () => onQuickFilterRole(filterRole === 'bursar' ? 'principal' : 'bursar'),
        },
        {
            label: 'Active Access',
            value: metrics.active,
            sub: `${metrics.loggedIn} signed in at least once`,
            badge: `${metrics.total ? Math.round((metrics.active / metrics.total) * 100) : 0}%`,
            tone: 'emerald',
            seed: 6,
            progress: metrics.total ? (metrics.active / metrics.total) * 100 : 0,
            icon: <FiCheckCircle size={15} />,
            active: filterStatus === 'active',
            onClick: () => onQuickFilterStatus(filterStatus === 'active' ? 'all' : 'active'),
        },
        {
            label: 'Alerts & Notices',
            value: notifications.length,
            sub: `${metrics.unread} unread notifications`,
            badge: metrics.unread > 0 ? `${metrics.unread} NEW` : 'CLEAR',
            tone: metrics.unread > 0 ? 'rose' : 'emerald',
            seed: 7,
            icon: <FiBell size={15} />,
            onClick: () => onSwitchTab('notifications'),
        },
    ];

    return (
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2 mb-3">
            {cards.map((c) => {
                const p = ORB_THEME[c.tone];
                const wavePath =
                    c.seed % 3 === 0
                        ? 'M0,32 C22,28 38,10 64,16 C86,22 98,6 120,4'
                        : c.seed % 2 === 0
                          ? 'M0,30 C24,18 46,26 70,12 C90,4 104,14 120,7'
                          : 'M0,34 C18,30 38,20 62,22 C84,24 98,8 120,3';
                return (
                    <button
                        key={c.label}
                        type="button"
                        onClick={c.onClick}
                        className={`relative text-left rounded-2xl px-3 py-2.5 overflow-hidden transition-all cursor-pointer hover:-translate-y-0.5 hover:shadow-md ${
                            c.active ? 'ring-2 ring-blue-600 shadow-md' : ''
                        }`}
                        style={{
                            background: p.bgFade,
                            border: `1px solid ${p.border}`,
                            boxShadow: '0 2px 10px -4px rgba(15,23,42,0.06)',
                        }}
                    >
                        <svg viewBox="0 0 120 40" preserveAspectRatio="none" className="pointer-events-none absolute right-0 bottom-0 w-16 h-8 opacity-80">
                            <path d={`${wavePath} L120,40 L0,40 Z`} fill={p.waveFill} />
                            <path d={wavePath} fill="none" stroke={p.wave} strokeWidth="2" strokeLinecap="round" strokeOpacity="0.65" />
                        </svg>
                        <div className="relative z-10 flex items-center justify-between gap-1.5">
                            <div className="flex items-center gap-2 min-w-0">
                                <Portal3DOrb icon={c.icon} tone={c.tone} size="sm" />
                                <div className="min-w-0">
                                    <div className="text-[9px] font-extrabold uppercase tracking-wider text-slate-500 truncate">{c.label}</div>
                                    <div className="text-lg font-black text-slate-900 leading-tight">{c.value}</div>
                                </div>
                            </div>
                        </div>
                        <div className="relative z-10 text-[9.5px] font-semibold text-slate-600 mt-1 truncate">{c.sub}</div>
                        {typeof c.progress === 'number' && (
                            <div className="relative z-10 mt-1 h-1 w-full rounded-full bg-white/80 overflow-hidden">
                                <div className="h-full rounded-full" style={{ width: `${c.progress}%`, background: p.orb }} />
                            </div>
                        )}
                    </button>
                );
            })}
        </div>
    );
}

/**
 * Collapsible Visual Analytics + Security Hardening Drawer
 */
export function PortalsAnalyticsDrawer({
    users,
    notifications,
    onHashLegacyPasswords,
    hashingBusy,
}: {
    users: PortalUser[];
    notifications: PortalNotification[];
    onHashLegacyPasswords: () => Promise<void>;
    hashingBusy: boolean;
}) {
    const roles: PortalUserType[] = ['parent', 'student', 'teacher', 'bursar', 'principal'];
    const barData = {
        labels: roles.map((r) => PORTAL_ROLE_CONFIG[r].label),
        datasets: [
            {
                label: 'Active',
                data: roles.map((r) => users.filter((u) => u.user_type === r && u.is_active).length),
                backgroundColor: '#2563eb',
                borderRadius: 6,
            },
            {
                label: 'Signed In Before',
                data: roles.map((r) => users.filter((u) => u.user_type === r && (u.last_login || (u.login_count || 0) > 0)).length),
                backgroundColor: '#10b981',
                borderRadius: 6,
            },
        ],
    };

    const notifTypes = Object.keys(NOTIF_TYPE_CFG);
    const notifDoughnut = {
        labels: notifTypes.map((t) => NOTIF_TYPE_CFG[t].label),
        datasets: [
            {
                data: notifTypes.map((t) => notifications.filter((n) => n.type === t).length),
                backgroundColor: ['#2563eb', '#f59e0b', '#10b981', '#06b6d4', '#ef4444', '#7c3aed'],
                borderWidth: 2,
                borderColor: '#ffffff',
            },
        ],
    };

    const loggedCount = users.filter((u) => Boolean(u.last_login) || (u.login_count || 0) > 0).length;
    const neverLogged = Math.max(0, users.length - loggedCount);

    return (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 mb-3">
            <div className="lg:col-span-5 bg-gradient-to-br from-white via-blue-50/40 to-indigo-50/30 border border-blue-200/75 rounded-2xl p-3.5 shadow-2xs">
                <div className="flex items-center justify-between mb-2">
                    <h3 className="text-xs font-black uppercase tracking-wider text-slate-800 flex items-center gap-1.5">
                        <FiBarChart2 className="text-blue-600" /> Role Adoption &amp; Sign-In Coverage
                    </h3>
                    <span className="text-[10px] font-bold text-slate-500">Active vs Signed In</span>
                </div>
                <div className="h-44">
                    <Bar
                        data={barData}
                        options={{
                            responsive: true,
                            maintainAspectRatio: false,
                            plugins: { legend: { position: 'bottom', labels: { boxWidth: 10, font: { size: 10 } } } },
                            scales: { y: { ticks: { font: { size: 10 } }, grid: { color: '#f1f5f9' } }, x: { ticks: { font: { size: 10 } }, grid: { display: false } } },
                        }}
                    />
                </div>
            </div>

            <div className="lg:col-span-3 bg-gradient-to-br from-white via-purple-50/35 to-blue-50/35 border border-purple-200/75 rounded-2xl p-3.5 shadow-2xs">
                <div className="flex items-center justify-between mb-2">
                    <h3 className="text-xs font-black uppercase tracking-wider text-slate-800 flex items-center gap-1.5">
                        <FiActivity className="text-purple-600" /> Notice Breakdown
                    </h3>
                    <span className="text-[10px] font-bold text-purple-700">{notifications.length} Sent</span>
                </div>
                <div className="h-44 flex items-center justify-center">
                    <Doughnut
                        data={notifDoughnut}
                        options={{
                            responsive: true,
                            maintainAspectRatio: false,
                            cutout: '58%',
                            plugins: { legend: { position: 'bottom', labels: { boxWidth: 8, font: { size: 9.5 } } } },
                        }}
                    />
                </div>
            </div>

            <div className="lg:col-span-4 bg-gradient-to-br from-white via-emerald-50/40 to-cyan-50/35 border border-emerald-200/75 rounded-2xl p-3.5 shadow-2xs flex flex-col justify-between">
                <div>
                    <h3 className="text-xs font-black uppercase tracking-wider text-slate-800 flex items-center gap-1.5 mb-2">
                        <FiShield className="text-emerald-600" /> Portal Security &amp; Onboarding Health
                    </h3>
                    <div className="grid grid-cols-2 gap-2 mb-3">
                        <div className="bg-white/90 border border-emerald-200 rounded-xl p-2.5 text-center">
                            <div className="text-[9.5px] font-bold uppercase text-slate-500">Logged In</div>
                            <div className="text-xl font-black text-emerald-700">{loggedCount}</div>
                        </div>
                        <div className="bg-white/90 border border-amber-200 rounded-xl p-2.5 text-center">
                            <div className="text-[9.5px] font-bold uppercase text-slate-500">Pending 1st Login</div>
                            <div className="text-xl font-black text-amber-700">{neverLogged}</div>
                        </div>
                    </div>
                </div>

                <div className="bg-white/90 border border-blue-200 rounded-xl p-2.5 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                        <div className="text-[11px] font-black text-slate-900 flex items-center gap-1">
                            <FiLock size={11} className="text-blue-600" /> Bcrypt Security Audit
                        </div>
                        <p className="text-[10px] text-slate-500 truncate">Hash any legacy plaintext portal passwords</p>
                    </div>
                    <button
                        type="button"
                        disabled={hashingBusy}
                        onClick={onHashLegacyPasswords}
                        className="shrink-0 px-3 py-1.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-[10.5px] font-extrabold cursor-pointer disabled:opacity-50"
                    >
                        {hashingBusy ? 'Running...' : 'Run Security Scan'}
                    </button>
                </div>
            </div>
        </div>
    );
}
