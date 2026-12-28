'use client';

import React from 'react';
import {
  FiUsers,
  FiDollarSign,
  FiAlertTriangle,
  FiCheckCircle,
  FiAward,
  FiShield,
} from 'react-icons/fi';
import {
  calcPct,
  fmtNum,
  fmtShortKes,
  scoreToKnecGrade,
  type DashboardTabKey,
} from './dashboard-types';

type Tone = 'blue' | 'emerald' | 'amber' | 'cyan' | 'indigo' | 'rose';

const TONE_MAP: Record<
  Tone,
  { orb: string; ring: string; glow: string; bgFade: string; border: string; waveStroke: string; waveFill: string; pillBg: string; pillTxt: string }
> = {
  blue: {
    orb: 'radial-gradient(circle at 30% 25%, #93c5fd 0%, #3b82f6 45%, #1d4ed8 90%)',
    ring: 'rgba(59,130,246,0.28)',
    glow: '0 6px 16px -3px rgba(37,99,235,0.40)',
    bgFade: 'linear-gradient(155deg, #ffffff 0%, #f4f9ff 65%, #dbeafe 100%)',
    border: 'rgba(59,130,246,0.26)',
    waveStroke: '#2563eb',
    waveFill: 'rgba(37,99,235,0.12)',
    pillBg: '#dbeafe',
    pillTxt: '#1e40af',
  },
  emerald: {
    orb: 'radial-gradient(circle at 30% 25%, #6ee7b7 0%, #10b981 45%, #047857 90%)',
    ring: 'rgba(16,185,129,0.28)',
    glow: '0 6px 16px -3px rgba(5,150,105,0.40)',
    bgFade: 'linear-gradient(155deg, #ffffff 0%, #f1fcf7 65%, #dcfce7 100%)',
    border: 'rgba(16,185,129,0.26)',
    waveStroke: '#10b981',
    waveFill: 'rgba(16,185,129,0.13)',
    pillBg: '#d1fae5',
    pillTxt: '#065f46',
  },
  amber: {
    orb: 'radial-gradient(circle at 30% 25%, #fde68a 0%, #f59e0b 45%, #b45309 90%)',
    ring: 'rgba(245,158,11,0.30)',
    glow: '0 6px 16px -3px rgba(217,119,6,0.40)',
    bgFade: 'linear-gradient(155deg, #ffffff 0%, #fffcf2 65%, #fef3c7 100%)',
    border: 'rgba(245,158,11,0.28)',
    waveStroke: '#d97706',
    waveFill: 'rgba(245,158,11,0.13)',
    pillBg: '#fef3c7',
    pillTxt: '#92400e',
  },
  cyan: {
    orb: 'radial-gradient(circle at 30% 25%, #a5f3fc 0%, #06b6d4 45%, #0e7490 90%)',
    ring: 'rgba(6,182,212,0.28)',
    glow: '0 6px 16px -3px rgba(8,145,178,0.40)',
    bgFade: 'linear-gradient(155deg, #ffffff 0%, #f0fcff 65%, #cffafe 100%)',
    border: 'rgba(6,182,212,0.26)',
    waveStroke: '#0891b2',
    waveFill: 'rgba(6,182,212,0.12)',
    pillBg: '#cffafe',
    pillTxt: '#155e75',
  },
  indigo: {
    orb: 'radial-gradient(circle at 30% 25%, #c7d2fe 0%, #6366f1 45%, #4338ca 90%)',
    ring: 'rgba(99,102,241,0.28)',
    glow: '0 6px 16px -3px rgba(79,70,229,0.40)',
    bgFade: 'linear-gradient(155deg, #ffffff 0%, #f6f7ff 65%, #e0e7ff 100%)',
    border: 'rgba(99,102,241,0.26)',
    waveStroke: '#4f46e5',
    waveFill: 'rgba(79,70,229,0.12)',
    pillBg: '#e0e7ff',
    pillTxt: '#3730a3',
  },
  rose: {
    orb: 'radial-gradient(circle at 30% 25%, #fda4af 0%, #f43f5e 45%, #be123c 90%)',
    ring: 'rgba(244,63,94,0.28)',
    glow: '0 6px 16px -3px rgba(225,29,72,0.40)',
    bgFade: 'linear-gradient(155deg, #ffffff 0%, #fff5f6 65%, #ffe4e6 100%)',
    border: 'rgba(244,63,94,0.26)',
    waveStroke: '#e11d48',
    waveFill: 'rgba(244,63,94,0.12)',
    pillBg: '#ffe4e6',
    pillTxt: '#9f1239',
  },
};

const WAVE_PATHS: Record<number, { line: string; fill: string }> = {
  1: { line: 'M0,26 Q22,12 45,20 T90,14 T135,19 T160,8', fill: 'M0,26 Q22,12 45,20 T90,14 T135,19 T160,8 L160,36 L0,36 Z' },
  2: { line: 'M0,22 Q28,28 56,14 T108,20 T140,10 T160,15', fill: 'M0,22 Q28,28 56,14 T108,20 T140,10 T160,15 L160,36 L0,36 Z' },
  3: { line: 'M0,29 Q30,17 65,24 T115,12 T160,10', fill: 'M0,29 Q30,17 65,24 T115,12 T160,10 L160,36 L0,36 Z' },
};

function WaveOrbItem({
  label,
  value,
  subtext,
  badge,
  tone,
  seed,
  progress,
  icon,
  onClick,
}: {
  label: string;
  value: string | number;
  subtext: string;
  badge: string;
  tone: Tone;
  seed: number;
  progress?: number;
  icon: React.ReactNode;
  onClick?: () => void;
}) {
  const t = TONE_MAP[tone];
  const w = WAVE_PATHS[(seed % 3) + 1] || WAVE_PATHS[1];

  return (
    <button
      type="button"
      onClick={onClick}
      className="group relative text-left rounded-2xl p-3.5 transition-all duration-200 overflow-hidden border shadow-[0_3px_14px_rgba(15,23,42,0.04)] hover:-translate-y-0.5 hover:shadow-md cursor-pointer flex flex-col justify-between min-h-[100px]"
      style={{ background: t.bgFade, borderColor: t.border }}
    >
      <svg viewBox="0 0 160 36" preserveAspectRatio="none" className="pointer-events-none absolute right-0 bottom-0 w-36 h-10 opacity-75 group-hover:opacity-95 transition-opacity">
        <path d={w.fill} fill={t.waveFill} />
        <path d={w.line} fill="none" stroke={t.waveStroke} strokeWidth="2" strokeLinecap="round" />
      </svg>

      <div className="relative z-10 flex items-start justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <div
            className="w-10 h-10 rounded-full shrink-0 flex items-center justify-center text-white relative overflow-hidden group-hover:scale-105 transition-transform"
            style={{
              background: t.orb,
              boxShadow: `${t.glow}, inset 0 2px 3px rgba(255,255,255,0.48), inset 0 -2px 5px rgba(0,0,0,0.20)`,
              border: `1.5px solid ${t.ring}`,
            }}
          >
            {icon}
          </div>
          <div className="min-w-0">
            <div className="text-[10px] font-black uppercase tracking-wider text-slate-500 truncate">{label}</div>
            <div className="text-lg font-black text-slate-900 tracking-tight leading-tight truncate">{value}</div>
          </div>
        </div>

        <span
          className="shrink-0 px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wide"
          style={{ backgroundColor: t.pillBg, color: t.pillTxt }}
        >
          {badge}
        </span>
      </div>

      <div className="relative z-10 mt-1.5">
        <div className="text-[10.5px] font-semibold text-slate-600 truncate">{subtext}</div>
        {typeof progress === 'number' && (
          <div className="mt-1.5 h-1.5 w-full rounded-full bg-white/85 overflow-hidden border border-slate-200/70">
            <div className="h-full rounded-full transition-all duration-500" style={{ width: `${Math.min(100, Math.max(0, progress))}%`, background: t.orb }} />
          </div>
        )}
      </div>
    </button>
  );
}

export function ExecutiveWaveOrbDeck({
  activeStudents,
  maleCount,
  femaleCount,
  newEnrollments,
  feesCollected,
  feesExpected,
  feesDue,
  todayFees,
  attRate,
  todayPre,
  todayAbs,
  meanScore,
  cbcMasteryPct,
  riskAlertsCount,
  pendingStoreIssues,
  openInterventions,
  onSelectTab,
}: {
  activeStudents: number;
  maleCount: number;
  femaleCount: number;
  newEnrollments: number;
  feesCollected: number;
  feesExpected: number;
  feesDue: number;
  todayFees: number;
  attRate: number;
  todayPre: number;
  todayAbs: number;
  meanScore: number;
  cbcMasteryPct: number;
  riskAlertsCount: number;
  pendingStoreIssues: number;
  openInterventions: number;
  onSelectTab: (tab: DashboardTabKey) => void;
}) {
  const collRate = calcPct(feesCollected, feesExpected);
  const knec = scoreToKnecGrade(meanScore);

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-2.5">
      <WaveOrbItem
        label="Active Students"
        value={fmtNum(activeStudents)}
        subtext={`${maleCount} Boys · ${femaleCount} Girls · +${newEnrollments} new`}
        badge="ENROLLED"
        tone="blue"
        seed={1}
        progress={activeStudents > 0 ? calcPct(maleCount + femaleCount, activeStudents) : 0}
        icon={<FiUsers size={17} />}
        onClick={() => onSelectTab('trends')}
      />
      <WaveOrbItem
        label="Fees Collected"
        value={fmtShortKes(feesCollected)}
        subtext={`Today: ${fmtShortKes(todayFees)} · ${collRate}% settled`}
        badge={`${collRate}%`}
        tone="emerald"
        seed={2}
        progress={collRate}
        icon={<FiDollarSign size={17} />}
        onClick={() => onSelectTab('finance')}
      />
      <WaveOrbItem
        label="Fee Arrears"
        value={fmtShortKes(feesDue)}
        subtext={`Expected ${fmtShortKes(feesExpected)}`}
        badge={feesDue > 0 ? 'RECOVERY' : 'CLEAR'}
        tone="amber"
        seed={3}
        progress={feesExpected > 0 ? Math.min(100, calcPct(feesDue, feesExpected)) : 0}
        icon={<FiAlertTriangle size={16} />}
        onClick={() => onSelectTab('finance')}
      />
      <WaveOrbItem
        label="Attendance Today"
        value={`${attRate}%`}
        subtext={`${todayPre} Present · ${todayAbs} Absent`}
        badge="ROLL CALL"
        tone="cyan"
        seed={1}
        progress={attRate}
        icon={<FiCheckCircle size={17} />}
        onClick={() => onSelectTab('trends')}
      />
      <WaveOrbItem
        label="Academic & CBC"
        value={`${meanScore}% · ${knec.grade}`}
        subtext={`CBC EE+ME Mastery: ${cbcMasteryPct}%`}
        badge={`KNEC ${knec.points}P`}
        tone="indigo"
        seed={2}
        progress={meanScore}
        icon={<FiAward size={17} />}
        onClick={() => onSelectTab('academics')}
      />
      <WaveOrbItem
        label="Alerts & Issues"
        value={fmtNum(riskAlertsCount)}
        subtext={`${pendingStoreIssues} Stores · ${openInterventions} CBC Flags`}
        badge={riskAlertsCount > 0 ? 'WATCH' : 'CLEAR'}
        tone="rose"
        seed={3}
        icon={<FiShield size={17} />}
        onClick={() => onSelectTab('stores')}
      />
    </div>
  );
}
