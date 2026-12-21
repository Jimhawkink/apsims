'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { Period } from './timetable-types';

export type OrbTone =
    | 'blue'
    | 'emerald'
    | 'purple'
    | 'amber'
    | 'rose'
    | 'cyan'
    | 'indigo'
    | 'teal'
    | 'slate';

const ORB_PALETTES: Record<
    OrbTone,
    {
        orbGradient: string;
        ring: string;
        glow: string;
        cardFade: string;
        cardBorder: string;
        waveStroke: string;
        waveFill: string;
        pillBg: string;
        pillText: string;
    }
> = {
    blue: {
        orbGradient: 'radial-gradient(circle at 32% 28%, #93c5fd 0%, #3b82f6 42%, #1d4ed8 85%, #1e3a8a 100%)',
        ring: 'rgba(59,130,246,0.28)',
        glow: '0 8px 20px -4px rgba(37,99,235,0.42)',
        cardFade: 'linear-gradient(180deg, #ffffff 0%, #f5f9ff 65%, #e8f1ff 100%)',
        cardBorder: 'rgba(59,130,246,0.18)',
        waveStroke: '#3b82f6',
        waveFill: 'rgba(59,130,246,0.12)',
        pillBg: '#dbeafe',
        pillText: '#1d4ed8',
    },
    emerald: {
        orbGradient: 'radial-gradient(circle at 32% 28%, #6ee7b7 0%, #10b981 42%, #059669 85%, #064e3b 100%)',
        ring: 'rgba(16,185,129,0.28)',
        glow: '0 8px 20px -4px rgba(5,150,105,0.42)',
        cardFade: 'linear-gradient(180deg, #ffffff 0%, #f3fcf8 65%, #dff9ee 100%)',
        cardBorder: 'rgba(16,185,129,0.20)',
        waveStroke: '#10b981',
        waveFill: 'rgba(16,185,129,0.12)',
        pillBg: '#d1fae5',
        pillText: '#047857',
    },
    purple: {
        orbGradient: 'radial-gradient(circle at 32% 28%, #d8b4fe 0%, #9333ea 44%, #7e22ce 85%, #4c1d95 100%)',
        ring: 'rgba(147,51,234,0.28)',
        glow: '0 8px 20px -4px rgba(126,34,206,0.42)',
        cardFade: 'linear-gradient(180deg, #ffffff 0%, #faf6ff 65%, #f0e7ff 100%)',
        cardBorder: 'rgba(147,51,234,0.18)',
        waveStroke: '#9333ea',
        waveFill: 'rgba(147,51,234,0.11)',
        pillBg: '#f3e8ff',
        pillText: '#7e22ce',
    },
    amber: {
        orbGradient: 'radial-gradient(circle at 32% 28%, #fde68a 0%, #f59e0b 45%, #d97706 85%, #78350f 100%)',
        ring: 'rgba(245,158,11,0.30)',
        glow: '0 8px 20px -4px rgba(217,119,6,0.42)',
        cardFade: 'linear-gradient(180deg, #ffffff 0%, #fffbf2 65%, #fef2d6 100%)',
        cardBorder: 'rgba(245,158,11,0.22)',
        waveStroke: '#f59e0b',
        waveFill: 'rgba(245,158,11,0.13)',
        pillBg: '#fef3c7',
        pillText: '#b45309',
    },
    rose: {
        orbGradient: 'radial-gradient(circle at 32% 28%, #fda4af 0%, #f43f5e 45%, #e11d48 85%, #881337 100%)',
        ring: 'rgba(244,63,94,0.28)',
        glow: '0 8px 20px -4px rgba(225,29,72,0.40)',
        cardFade: 'linear-gradient(180deg, #ffffff 0%, #fff6f7 65%, #ffe6ea 100%)',
        cardBorder: 'rgba(244,63,94,0.18)',
        waveStroke: '#f43f5e',
        waveFill: 'rgba(244,63,94,0.12)',
        pillBg: '#ffe4e6',
        pillText: '#be123c',
    },
    cyan: {
        orbGradient: 'radial-gradient(circle at 32% 28%, #a5f3fc 0%, #06b6d4 44%, #0891b2 85%, #164e63 100%)',
        ring: 'rgba(6,182,212,0.28)',
        glow: '0 8px 20px -4px rgba(8,145,178,0.40)',
        cardFade: 'linear-gradient(180deg, #ffffff 0%, #f2fcff 65%, #dff8ff 100%)',
        cardBorder: 'rgba(6,182,212,0.20)',
        waveStroke: '#06b6d4',
        waveFill: 'rgba(6,182,212,0.12)',
        pillBg: '#cffafe',
        pillText: '#0e7490',
    },
    indigo: {
        orbGradient: 'radial-gradient(circle at 32% 28%, #a5b4fc 0%, #6366f1 44%, #4f46e5 85%, #312e81 100%)',
        ring: 'rgba(99,102,241,0.28)',
        glow: '0 8px 20px -4px rgba(79,70,229,0.42)',
        cardFade: 'linear-gradient(180deg, #ffffff 0%, #f6f7ff 65%, #e8ebff 100%)',
        cardBorder: 'rgba(99,102,241,0.18)',
        waveStroke: '#6366f1',
        waveFill: 'rgba(99,102,241,0.12)',
        pillBg: '#e0e7ff',
        pillText: '#4338ca',
    },
    teal: {
        orbGradient: 'radial-gradient(circle at 32% 28%, #99f6e4 0%, #14b8a6 44%, #0d9488 85%, #134e4a 100%)',
        ring: 'rgba(20,184,166,0.28)',
        glow: '0 8px 20px -4px rgba(13,148,136,0.40)',
        cardFade: 'linear-gradient(180deg, #ffffff 0%, #f1fcfa 65%, #dcfaf5 100%)',
        cardBorder: 'rgba(20,184,166,0.20)',
        waveStroke: '#14b8a6',
        waveFill: 'rgba(20,184,166,0.12)',
        pillBg: '#ccfbf1',
        pillText: '#0f766e',
    },
    slate: {
        orbGradient: 'radial-gradient(circle at 32% 28%, #cbd5e1 0%, #64748b 44%, #334155 85%, #0f172a 100%)',
        ring: 'rgba(100,116,139,0.28)',
        glow: '0 8px 20px -4px rgba(51,65,85,0.35)',
        cardFade: 'linear-gradient(180deg, #ffffff 0%, #f8fafc 65%, #eef2f6 100%)',
        cardBorder: 'rgba(100,116,139,0.18)',
        waveStroke: '#64748b',
        waveFill: 'rgba(100,116,139,0.10)',
        pillBg: '#f1f5f9',
        pillText: '#334155',
    },
};

export function Orb3D({
    icon,
    tone = 'blue',
    size = 'md',
    className = '',
}: {
    icon: React.ReactNode;
    tone?: OrbTone;
    size?: 'xs' | 'sm' | 'md' | 'lg';
    className?: string;
}) {
    const p = ORB_PALETTES[tone];
    const dims =
        size === 'xs'
            ? 'w-7 h-7 rounded-xl text-xs'
            : size === 'sm'
              ? 'w-9 h-9 rounded-2xl text-sm'
              : size === 'lg'
                ? 'w-14 h-14 rounded-[20px] text-xl'
                : 'w-11 h-11 rounded-2xl text-base';

    return (
        <div
            className={`relative shrink-0 flex items-center justify-center text-white select-none overflow-hidden ${dims} ${className}`}
            style={{
                background: p.orbGradient,
                boxShadow: `${p.glow}, inset 0 2px 4px rgba(255,255,255,0.45), inset 0 -3px 6px rgba(0,0,0,0.22)`,
                border: `1.5px solid ${p.ring}`,
            }}
        >
            {/* Top glossy specular reflection arc (matches APSIMS Mobile AlphaSchool3DIcons) */}
            <span
                aria-hidden
                className="pointer-events-none absolute top-0.5 left-1.5 right-1.5 h-[42%] rounded-full"
                style={{
                    background:
                        'linear-gradient(180deg, rgba(255,255,255,0.55) 0%, rgba(255,255,255,0.08) 100%)',
                }}
            />
            <span className="relative z-10 flex items-center justify-center drop-shadow-sm">{icon}</span>
        </div>
    );
}

export function WaveOrbKpiCard({
    label,
    value,
    subtext,
    icon,
    tone = 'blue',
    badge,
    progress,
    waveSeed = 1,
    onClick,
}: {
    label: string;
    value: string | number;
    subtext?: string;
    icon: React.ReactNode;
    tone?: OrbTone;
    badge?: string;
    progress?: number;
    waveSeed?: number;
    onClick?: () => void;
}) {
    const p = ORB_PALETTES[tone];
    const wavePath =
        waveSeed % 3 === 0
            ? 'M0,34 C22,30 34,12 58,18 C80,24 94,8 120,6'
            : waveSeed % 2 === 0
              ? 'M0,32 C24,20 42,28 66,14 C88,3 102,16 120,8'
              : 'M0,36 C18,34 38,22 60,24 C82,26 98,10 120,4';

    const Tag = onClick ? 'button' : 'div';

    return (
        <Tag
            type={onClick ? 'button' : undefined}
            onClick={onClick}
            className={`group relative w-full text-left rounded-2xl p-4 overflow-hidden transition-all duration-200 ${
                onClick ? 'cursor-pointer hover:-translate-y-0.5 hover:shadow-lg active:scale-[0.99]' : ''
            }`}
            style={{
                background: p.cardFade,
                border: `1px solid ${p.cardBorder}`,
                boxShadow: '0 4px 14px -4px rgba(15,23,42,0.06)',
            }}
        >
            {/* Corner Sparkline Wave */}
            <svg
                aria-hidden
                viewBox="0 0 120 42"
                preserveAspectRatio="none"
                className="pointer-events-none absolute right-0 bottom-0 w-28 h-12 opacity-80"
            >
                <path d={`${wavePath} L120,42 L0,42 Z`} fill={p.waveFill} />
                <path
                    d={wavePath}
                    fill="none"
                    stroke={p.waveStroke}
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeOpacity="0.65"
                />
            </svg>

            <div className="relative z-10 flex items-start justify-between gap-2.5">
                <Orb3D icon={icon} tone={tone} size="md" />
                {badge && (
                    <span
                        className="px-2 py-0.5 rounded-full text-[10px] font-bold tracking-wide uppercase"
                        style={{ backgroundColor: p.pillBg, color: p.pillText }}
                    >
                        {badge}
                    </span>
                )}
            </div>

            <div className="relative z-10 mt-3">
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">{label}</div>
                <div className="text-2xl font-black text-slate-900 tracking-tight leading-tight mt-0.5">
                    {value}
                </div>
                {subtext && <div className="text-[11px] font-medium text-slate-500 mt-1 truncate">{subtext}</div>}
            </div>

            {typeof progress === 'number' && (
                <div className="relative z-10 mt-2.5 h-1.5 w-full rounded-full bg-white/80 overflow-hidden border border-slate-200/60">
                    <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{
                            width: `${Math.min(100, Math.max(0, progress))}%`,
                            background: p.orbGradient,
                        }}
                    />
                </div>
            )}
        </Tag>
    );
}

export function CurriculumPill({
    track,
    size = 'xs',
}: {
    track: 'CBC' | '844' | 'REMEDIAL' | 'PREP';
    size?: 'xs' | 'sm';
}) {
    const styles: Record<string, string> = {
        CBC: 'bg-emerald-50 text-emerald-700 border-emerald-200',
        '844': 'bg-indigo-50 text-indigo-700 border-indigo-200',
        REMEDIAL: 'bg-amber-50 text-amber-800 border-amber-300',
        PREP: 'bg-purple-50 text-purple-700 border-purple-200',
    };
    const labels: Record<string, string> = {
        CBC: 'CBC · KICD',
        '844': '8-4-4 · KCSE',
        REMEDIAL: 'REMEDIAL',
        PREP: 'NIGHT PREP',
    };
    return (
        <span
            className={`inline-flex items-center gap-1 rounded-full border font-extrabold uppercase tracking-wider ${
                size === 'sm' ? 'px-2.5 py-0.5 text-[10px]' : 'px-1.5 py-0.5 text-[9px]'
            } ${styles[track]}`}
        >
            <span
                className={`w-1.5 h-1.5 rounded-full ${
                    track === 'CBC'
                        ? 'bg-emerald-500'
                        : track === '844'
                          ? 'bg-indigo-500'
                          : track === 'REMEDIAL'
                            ? 'bg-amber-500'
                            : 'bg-purple-500'
                }`}
            />
            {labels[track]}
        </span>
    );
}

export function SquircleActionBtn({
    title,
    subtitle,
    icon,
    tone = 'blue',
    badge,
    onClick,
}: {
    title: string;
    subtitle: string;
    icon: React.ReactNode;
    tone?: OrbTone;
    badge?: string;
    onClick: () => void;
}) {
    const p = ORB_PALETTES[tone];
    return (
        <button
            type="button"
            onClick={onClick}
            className="group relative flex items-center gap-3 p-3.5 rounded-2xl text-left transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md active:scale-[0.98]"
            style={{
                background: p.cardFade,
                border: `1px solid ${p.cardBorder}`,
            }}
        >
            <Orb3D icon={icon} tone={tone} size="sm" className="group-hover:scale-105 transition-transform" />
            <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                    <span className="text-xs font-extrabold text-slate-900 truncate">{title}</span>
                    {badge && (
                        <span
                            className="px-1.5 py-0.2 rounded text-[9px] font-black uppercase"
                            style={{ backgroundColor: p.pillBg, color: p.pillText }}
                        >
                            {badge}
                        </span>
                    )}
                </div>
                <div className="text-[11px] font-medium text-slate-500 truncate mt-0.5">{subtitle}</div>
            </div>
            <span className="text-slate-400 group-hover:text-slate-700 group-hover:translate-x-0.5 transition-all text-sm font-bold">
                ›
            </span>
        </button>
    );
}

export function APSIMSToggleSwitch({
    checked,
    onChange,
    label,
    description,
    tone = 'emerald',
}: {
    checked: boolean;
    onChange: (next: boolean) => void;
    label: string;
    description?: string;
    tone?: 'emerald' | 'blue' | 'amber' | 'purple';
}) {
    const activeBg =
        tone === 'emerald'
            ? 'bg-emerald-500 shadow-emerald-200'
            : tone === 'amber'
              ? 'bg-amber-500 shadow-amber-200'
              : tone === 'purple'
                ? 'bg-purple-600 shadow-purple-200'
                : 'bg-blue-600 shadow-blue-200';

    return (
        <label className="flex items-center justify-between gap-3 p-3 rounded-xl border border-slate-200/80 bg-white/80 hover:bg-white transition-colors cursor-pointer select-none">
            <div className="min-w-0">
                <div className="text-xs font-bold text-slate-800">{label}</div>
                {description && <div className="text-[11px] text-slate-500 mt-0.5 leading-snug">{description}</div>}
            </div>
            <button
                type="button"
                role="switch"
                aria-checked={checked}
                onClick={() => onChange(!checked)}
                className={`relative inline-flex h-6 w-11 shrink-0 rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none shadow-sm ${
                    checked ? activeBg : 'bg-slate-200'
                }`}
            >
                <span
                    className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                        checked ? 'translate-x-5' : 'translate-x-0'
                    }`}
                />
            </button>
        </label>
    );
}

function toMins(hhmm: string): number {
    if (!hhmm) return -1;
    const parts = hhmm.slice(0, 5).split(':');
    const h = Number(parts[0]);
    const m = Number(parts[1]);
    if (!Number.isFinite(h) || !Number.isFinite(m)) return -1;
    return h * 60 + m;
}

export function LiveBellRadarBar({
    periods,
    activeDayName,
    totalSlotsToday,
    remedialCountToday,
    onOpenPeriod,
}: {
    periods: Period[];
    activeDayName?: string;
    totalSlotsToday?: number;
    remedialCountToday?: number;
    onOpenPeriod?: (periodId: number) => void;
}) {
    const [now, setNow] = useState<Date>(() => new Date());

    useEffect(() => {
        const timer = setInterval(() => setNow(new Date()), 1000);
        return () => clearInterval(timer);
    }, []);

    const bellState = useMemo(() => {
        const mins = now.getHours() * 60 + now.getMinutes();
        const secs = now.getSeconds();
        const sorted = [...periods].sort((a, b) => a.period_number - b.period_number);
        let active: Period | null = null;
        let next: Period | null = null;

        for (const p of sorted) {
            const s = toMins(p.start_time);
            const e = toMins(p.end_time);
            if (s < 0 || e < 0) continue;
            if (mins >= s && mins < e) {
                active = p;
            } else if (mins < s && !next) {
                next = p;
            }
        }

        const timeLabel = now.toLocaleTimeString('en-KE', {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
            hour12: true,
        });

        const dayLabel =
            activeDayName ||
            ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][now.getDay()];

        let remainingText = 'Outside Timetable Hours';
        let progress = 0;

        if (active) {
            const s = toMins(active.start_time);
            const e = toMins(active.end_time);
            const totalSecs = Math.max(60, (e - s) * 60);
            const elapsedSecs = (mins - s) * 60 + secs;
            const remSecs = Math.max(0, totalSecs - elapsedSecs);
            const rm = Math.floor(remSecs / 60);
            const rs = remSecs % 60;
            remainingText = `${rm}m ${rs.toString().padStart(2, '0')}s left`;
            progress = Math.min(100, Math.round((elapsedSecs / totalSecs) * 100));
        } else if (next) {
            const s = toMins(next.start_time);
            const untilMins = Math.max(0, s - mins);
            remainingText = `Starts in ${untilMins}m`;
        }

        return { active, next, timeLabel, dayLabel, remainingText, progress };
    }, [now, periods, activeDayName]);

    const isRemedial =
        bellState.active?.period_type === 'remedial' || bellState.active?.period_type === 'prep';

    return (
        <div
            className="relative overflow-hidden rounded-2xl p-4 text-white shadow-lg"
            style={{
                background: isRemedial
                    ? 'linear-gradient(125deg, #451a03 0%, #92400e 45%, #7c2d12 100%)'
                    : 'linear-gradient(125deg, #0b1e38 0%, #103b5c 48%, #0d5b54 100%)',
                border: '1px solid rgba(255,255,255,0.14)',
            }}
        >
            <div
                aria-hidden
                className="pointer-events-none absolute -right-12 -top-12 w-48 h-48 rounded-full opacity-25 blur-2xl"
                style={{ background: 'radial-gradient(circle, #38bdf8, transparent 70%)' }}
            />

            <div className="relative z-10 flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3.5 min-w-0">
                    <div className="relative">
                        <Orb3D
                            tone={isRemedial ? 'amber' : bellState.active ? 'emerald' : 'cyan'}
                            size="md"
                            icon={
                                <span className="text-base font-black">
                                    {bellState.active ? (isRemedial ? 'REM' : `P${bellState.active.period_number}`) : '🔔'}
                                </span>
                            }
                        />
                        {bellState.active && (
                            <span className="absolute -top-0.5 -right-0.5 flex h-3 w-3">
                                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-300 opacity-80" />
                                <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-400 border border-white" />
                            </span>
                        )}
                    </div>

                    <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-white/15 text-emerald-200 border border-white/15">
                                LIVE BELL · {bellState.dayLabel}
                            </span>
                            <span className="font-mono text-xs font-bold text-sky-200">{bellState.timeLabel}</span>
                        </div>
                        <div className="text-sm sm:text-base font-extrabold tracking-tight mt-1 truncate">
                            {bellState.active ? (
                                <>
                                    Now Active: {bellState.active.period_name}{' '}
                                    <span className="text-emerald-200 font-semibold text-xs">
                                        ({bellState.active.start_time.slice(0, 5)} – {bellState.active.end_time.slice(0, 5)})
                                    </span>
                                </>
                            ) : bellState.next ? (
                                <>
                                    Next Bell: {bellState.next.period_name}{' '}
                                    <span className="text-sky-200 font-semibold text-xs">
                                        at {bellState.next.start_time.slice(0, 5)}
                                    </span>
                                </>
                            ) : (
                                'Campus Between Sessions · Night Prep / Weekend Clinics Ready'
                            )}
                        </div>
                        {bellState.active && (
                            <div className="mt-1.5 flex items-center gap-2 max-w-md">
                                <div className="flex-1 h-1.5 bg-white/15 rounded-full overflow-hidden">
                                    <div
                                        className="h-full rounded-full bg-gradient-to-r from-emerald-300 to-cyan-300 transition-all duration-1000"
                                        style={{ width: `${bellState.progress}%` }}
                                    />
                                </div>
                                <span className="text-[11px] font-bold text-emerald-200 shrink-0">
                                    {bellState.remainingText}
                                </span>
                            </div>
                        )}
                    </div>
                </div>

                <div className="flex items-center gap-2.5 flex-wrap">
                    {typeof totalSlotsToday === 'number' && (
                        <div className="px-3 py-1.5 rounded-xl bg-white/10 border border-white/15 text-center">
                            <div className="text-sm font-black text-white">{totalSlotsToday}</div>
                            <div className="text-[9px] font-bold uppercase tracking-wider text-sky-200">
                                Today Lessons
                            </div>
                        </div>
                    )}
                    {typeof remedialCountToday === 'number' && (
                        <div className="px-3 py-1.5 rounded-xl bg-amber-400/20 border border-amber-300/30 text-center">
                            <div className="text-sm font-black text-amber-200">{remedialCountToday}</div>
                            <div className="text-[9px] font-bold uppercase tracking-wider text-amber-100">
                                Remedials
                            </div>
                        </div>
                    )}
                    {bellState.active && onOpenPeriod && (
                        <button
                            type="button"
                            onClick={() => onOpenPeriod(bellState.active!.id)}
                            className="px-3 py-2 rounded-xl bg-white text-slate-900 hover:bg-emerald-50 text-xs font-extrabold shadow-sm transition-all cursor-pointer"
                        >
                            Inspect Live Now →
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
}

export function TimelineDayPill({
    day,
    shortLabel,
    count,
    active,
    isToday,
    colorHex,
    onClick,
}: {
    day: string;
    shortLabel: string;
    count: number;
    active: boolean;
    isToday?: boolean;
    colorHex: string;
    onClick: () => void;
}) {
    return (
        <button
            type="button"
            onClick={onClick}
            aria-label={`Select ${day}`}
            className={`relative flex flex-col items-center justify-center min-w-[66px] px-3 py-2 rounded-2xl border transition-all duration-150 cursor-pointer ${
                active
                    ? 'text-white shadow-md -translate-y-0.5'
                    : 'bg-white/90 text-slate-700 border-slate-200 hover:bg-slate-50'
            }`}
            style={
                active
                    ? {
                          background: `linear-gradient(135deg, ${colorHex} 0%, #0f172a 135%)`,
                          borderColor: colorHex,
                      }
                    : undefined
            }
        >
            <div className="flex items-center gap-1 text-[11px] font-black tracking-wider uppercase">
                {shortLabel}
                {isToday && (
                    <span
                        className={`w-1.5 h-1.5 rounded-full ${active ? 'bg-emerald-300' : 'bg-emerald-500'}`}
                        title="Today"
                    />
                )}
            </div>
            <span
                className={`mt-1 px-2 py-0.2 rounded-full text-[10px] font-bold ${
                    active ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
                }`}
            >
                {count} {count === 1 ? 'slot' : 'slots'}
            </span>
        </button>
    );
}

export function MobileLessonCard({
    periodNumber,
    periodName,
    startTime,
    endTime,
    subjectName,
    subjectCode,
    teacherName,
    classNameLabel,
    roomName,
    curriculum,
    isDouble,
    isRemedial,
    isPinned,
    accentHex = '#2563eb',
    bgHex = '#eff6ff',
    onClick,
}: {
    periodNumber: number;
    periodName?: string;
    startTime: string;
    endTime: string;
    subjectName: string;
    subjectCode?: string;
    teacherName?: string;
    classNameLabel?: string;
    roomName?: string;
    curriculum?: 'CBC' | '844' | 'REMEDIAL' | 'PREP';
    isDouble?: boolean;
    isRemedial?: boolean;
    isPinned?: boolean;
    accentHex?: string;
    bgHex?: string;
    onClick?: () => void;
}) {
    const startH = Number(startTime.slice(0, 2));
    const ampm = Number.isFinite(startH) && startH >= 12 ? 'PM' : 'AM';
    const stripe = isRemedial ? '#d97706' : accentHex;

    return (
        <div
            onClick={onClick}
            className={`group relative flex items-stretch rounded-2xl border overflow-hidden transition-all duration-150 ${
                onClick ? 'cursor-pointer hover:shadow-md hover:-translate-y-0.5' : ''
            }`}
            style={{
                background: isRemedial
                    ? 'linear-gradient(95deg, #fffbeb 0%, #ffffff 70%)'
                    : `linear-gradient(95deg, ${bgHex} 0%, #ffffff 62%)`,
                borderColor: isRemedial ? 'rgba(245,158,11,0.35)' : 'rgba(148,163,184,0.22)',
            }}
        >
            {/* Left Gradient Accent Stripe */}
            <div className="w-1.5 shrink-0" style={{ backgroundColor: stripe }} />

            {/* Time Column */}
            <div className="w-20 sm:w-24 shrink-0 px-3 py-3 border-r border-slate-200/70 flex flex-col justify-center bg-white/55">
                <span className="text-[11px] font-black text-slate-900 font-mono">
                    {startTime.slice(0, 5)}
                </span>
                <span className="text-[10px] font-semibold text-slate-400 font-mono">
                    to {endTime.slice(0, 5)}
                </span>
                <span className="mt-1 inline-flex w-fit px-1.5 py-0.2 rounded bg-slate-100 text-[9px] font-extrabold text-slate-600">
                    P{periodNumber} · {ampm}
                </span>
            </div>

            {/* Body */}
            <div className="flex-1 min-w-0 px-3.5 py-3 flex flex-col justify-center">
                <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-sm font-black text-slate-900 truncate">{subjectName}</span>
                    {subjectCode && (
                        <span className="px-1.5 py-0.2 rounded bg-slate-900/5 text-[10px] font-bold text-slate-600 font-mono">
                            {subjectCode}
                        </span>
                    )}
                    {curriculum && <CurriculumPill track={curriculum} />}
                    {isDouble && (
                        <span className="px-1.5 py-0.2 rounded-full bg-indigo-600 text-white text-[9px] font-black">
                            2× DOUBLE
                        </span>
                    )}
                    {isPinned && (
                        <span
                            className="px-1.5 py-0.2 rounded-full bg-slate-800 text-white text-[9px] font-bold"
                            title="Pinned / Locked Slot"
                        >
                            PINNED
                        </span>
                    )}
                </div>

                <div className="mt-1.5 flex flex-wrap items-center gap-3 text-[11px] font-medium text-slate-600">
                    {teacherName && (
                        <span className="inline-flex items-center gap-1 truncate">
                            <span className="w-1.5 h-1.5 rounded-full bg-blue-500" />
                            {teacherName}
                        </span>
                    )}
                    {classNameLabel && (
                        <span className="inline-flex items-center gap-1 truncate font-bold text-slate-700">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                            {classNameLabel}
                        </span>
                    )}
                    {roomName && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.2 rounded-full bg-white border border-slate-200 text-slate-700 font-bold text-[10px]">
                            📍 {roomName}
                        </span>
                    )}
                    {periodName && !isRemedial && (
                        <span className="text-[10px] text-slate-400 hidden sm:inline">{periodName}</span>
                    )}
                </div>
            </div>
        </div>
    );
}
