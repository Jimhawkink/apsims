'use client';

import React, { useMemo } from 'react';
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
 * APK-Styled AlphaSchool Canopy Header featuring the official School Campus Image
 * (`/alphaschool-campus-canopy.png` + crest lockup + blue bottom SVG wave matching LoginScreen APK!)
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
}) {
    const logoSrc = school.logo_url || '/school_logo.png';
    const motto = school.motto || school.school_motto || 'Educating for a Better Tomorrow';

    return (
        <div className="relative overflow-hidden rounded-[22px] bg-white border border-blue-200/85 shadow-[0_10px_32px_-10px_rgba(10,79,211,0.20)] mb-3">
            {/* ── Top Pearl White Hero Area with APK Campus Canopy Building Image on Right ── */}
            <div className="relative px-4 sm:px-6 pt-3.5 pb-6 overflow-hidden" style={{ background: 'linear-gradient(180deg, #ffffff 0%, #f4f9ff 100%)' }}>
                {/* Subtle Soft Ambient Glow Left */}
                <div
                    aria-hidden
                    className="pointer-events-none absolute -top-10 -left-10 w-72 h-72 rounded-full opacity-35 blur-2xl"
                    style={{ background: 'radial-gradient(circle, #bae6fd 0%, transparent 70%)' }}
                />

                {/* EXACT APK SCHOOL CAMPUS BUILDING IMAGE ON RIGHT (from apsims-mobile AlphaSchoolCanopyHeader) */}
                <div className="pointer-events-none select-none hidden md:block absolute right-0 top-0 bottom-0 w-[440px] lg:w-[540px] overflow-hidden">
                    <img
                        src="/alphaschool-campus-canopy.png"
                        alt="AlphaSchool Campus Building"
                        className="absolute right-0 bottom-1 h-[108%] w-auto max-w-none object-contain object-right opacity-95"
                    />
                    {/* Soft left fade so action text on left stays super legible */}
                    <div
                        className="absolute inset-y-0 left-0 w-36"
                        style={{ background: 'linear-gradient(90deg, #ffffff 0%, rgba(255,255,255,0.65) 45%, transparent 100%)' }}
                    />
                </div>

                {/* Top Meta Status Pill Row */}
                <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 mb-2.5">
                    <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-blue-50/90 border border-blue-200/80 shadow-2xs">
                        <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                        <span className="text-[10px] font-black uppercase tracking-wider text-blue-900">
                            APSIMS Portals &amp; APK Access Control
                        </span>
                        {school.registration_number && (
                            <span className="text-[10px] font-bold text-slate-500">· MoE {school.registration_number}</span>
                        )}
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                        <span className="px-2.5 py-0.5 rounded-full bg-emerald-50/95 border border-emerald-200 text-emerald-800 text-[10px] font-black">
                            {activeUsers}/{totalUsers} Active Users
                        </span>
                        <span className="px-2.5 py-0.5 rounded-full bg-amber-50/95 border border-amber-200 text-amber-800 text-[10px] font-black">
                            {unreadAlerts} Unread Alerts
                        </span>
                        {unprovisionedStudentsCount > 0 && (
                            <button
                                type="button"
                                onClick={onOpenProvisioning}
                                className="px-2.5 py-0.5 rounded-full bg-blue-600 text-white text-[10px] font-black hover:bg-blue-700 shadow-2xs cursor-pointer"
                            >
                                +{unprovisionedStudentsCount} Unlinked Students
                            </button>
                        )}
                    </div>
                </div>

                {/* Brand Lockup Matching APK LoginScreen (`Alpha` + `School` + Circular Blue Crest Ring) */}
                <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
                    <div className="flex items-center gap-3.5 min-w-0">
                        {/* Circular Animated Crest Ring matching AlphaSchoolCanopyHeader */}
                        <div className="relative w-14 h-14 sm:w-16 sm:h-16 shrink-0 flex items-center justify-center">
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
                                className="w-10 h-10 sm:w-11 sm:h-11 rounded-full object-cover bg-white shadow-sm"
                            />
                        </div>

                        <div className="min-w-0">
                            <div className="flex flex-wrap items-baseline gap-1.5">
                                <span className="text-xl sm:text-2xl font-black text-[#042254] tracking-tight">Alpha</span>
                                <span className="text-xl sm:text-2xl font-black text-[#1D4ED8] tracking-tight">School</span>
                                <span className="ml-1 px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 text-[9.5px] font-extrabold uppercase">
                                    v5.0 Portals Command
                                </span>
                            </div>
                            <div className="text-xs sm:text-sm font-extrabold text-slate-800 truncate">
                                {school.school_name || 'APSIMS - Alpha Plus School Information Management System'}
                            </div>
                            <div className="text-[11px] font-semibold italic text-blue-700 truncate">
                                &ldquo;{motto}&rdquo; · Parent, Student, Teacher, Bursar &amp; Principal Access Hub
                            </div>
                        </div>
                    </div>

                    {/* Thumbnail Preview Pill of Campus Login Screen (APK + Web Courtyard Image) */}
                    <div className="flex items-center gap-2 shrink-0">
                        <button
                            type="button"
                            onClick={onOpenApkPreview}
                            className="group flex items-center gap-2.5 px-2.5 py-1.5 rounded-2xl bg-white/95 hover:bg-white border border-blue-200 shadow-sm hover:shadow-md transition-all cursor-pointer"
                            title="Preview School Login Screen & APK Campus Branding"
                        >
                            <div className="w-12 h-9 rounded-xl overflow-hidden border border-slate-200 relative shrink-0">
                                <img src="/login-bg.png" alt="APSIMS School Login Campus" className="w-full h-full object-cover group-hover:scale-105 transition-transform" />
                            </div>
                            <div className="text-left pr-1">
                                <div className="text-[10.5px] font-black text-slate-900 flex items-center gap-1">
                                    <FiSmartphone size={11} className="text-blue-600" />
                                    APK &amp; Web Login
                                </div>
                                <div className="text-[9.5px] font-bold text-blue-600">View School Branding →</div>
                            </div>
                        </button>
                    </div>
                </div>

                {/* Exact APK Bottom Curved Blue Wave (`headerWaveGrad`) */}
                <div className="pointer-events-none absolute left-0 right-0 bottom-0 h-5">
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

            {/* ── Compact Action Deck Bar Directly Below Wave ── */}
            <div className="px-4 py-2.5 bg-white flex flex-wrap items-center justify-between gap-2 border-t border-blue-100">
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
                        title="Print Portal Login Cards with School Logo & Campus Banner"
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
