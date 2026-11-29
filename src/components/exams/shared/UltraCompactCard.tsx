'use client';

import React from 'react';

export const ULTRA_HERO_CARD_CLS =
  'bg-white/92 backdrop-blur-md rounded-[22px] border border-white shadow-[0_12px_34px_-12px_rgba(30,58,138,0.14),0_1px_3px_rgba(15,23,42,0.04)] p-4 sm:p-5 space-y-3.5';

export const ULTRA_ACTION_TRAY_CLS =
  'bg-slate-100/80 border border-slate-200/75 rounded-2xl p-1.5 shadow-[inset_0_1px_2px_rgba(255,255,255,0.95)] flex flex-wrap items-center gap-1.5 no-print';

export const ULTRA_FILTER_SELECT_CLS =
  'w-full px-3 py-2 text-xs font-bold bg-slate-50/85 hover:bg-white border border-slate-200/85 rounded-xl text-slate-800 shadow-[0_2px_6px_rgba(15,23,42,0.03)] focus:outline-none focus:border-indigo-400 transition-colors';

export const ULTRA_PILL_BTN_SECONDARY =
  'px-3.5 py-1.5 rounded-full bg-white border border-slate-200/90 hover:border-indigo-300 hover:bg-slate-50 text-slate-700 text-xs font-bold inline-flex items-center gap-1.5 shadow-xs transition-all';

export const ULTRA_PILL_BTN_CSV =
  'px-3 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 hover:bg-emerald-100 text-xs font-bold inline-flex items-center gap-1 transition-all shadow-xs';

export const ULTRA_PILL_BTN_PRINT =
  'px-3.5 py-1.5 rounded-full bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-[0_4px_12px_rgba(37,99,235,0.28)] transition-all';

export const ULTRA_PILL_BTN_EXCEL =
  'px-4 py-1.5 rounded-full bg-gradient-to-r from-emerald-500 to-green-600 hover:from-emerald-600 hover:to-green-700 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-[0_4px_12px_rgba(16,185,129,0.28)] transition-all disabled:opacity-60';

export interface UltraCompactCardSpec {
  id: string;
  label: string;
  value: string | number;
  sub: string;
  accentHex: string;
  gradientCss: string;
  icon: React.ReactNode;
  trendText?: string;
  trendUp?: boolean;
  progress?: number;
  sparkData?: number[];
}

export function MiniAreaSpark({ data, color, idSuffix }: { data: number[]; color: string; idSuffix: string }) {
  const safe = data.length >= 2 ? data : [data[0] || 40, data[0] || 40];
  const min = Math.min(...safe);
  const max = Math.max(...safe);
  const span = max - min || 1;
  const w = 120;
  const h = 18;
  const pts = safe
    .map((v, i) => {
      const x = (i / (safe.length - 1)) * w;
      const y = h - 2 - ((v - min) / span) * (h - 4);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');
  const area = `0,${h} ${pts} ${w},${h}`;
  const gradId = `uc-spk-${idSuffix.replace(/[^a-zA-Z0-9]/g, '')}`;

  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-[18px] mt-2 overflow-visible">
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.28" />
          <stop offset="100%" stopColor={color} stopOpacity="0.0" />
        </linearGradient>
      </defs>
      <polygon points={area} fill={`url(#${gradId})`} />
      <polyline points={pts} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function UltraCompactCard({ spec }: { spec: UltraCompactCardSpec }) {
  return (
    <div className="group relative overflow-hidden rounded-2xl bg-white/95 backdrop-blur-sm border border-slate-200/80 px-3.5 py-3 shadow-[0_8px_22px_-8px_rgba(30,64,175,0.10),0_1px_3px_rgba(15,23,42,0.04)] hover:shadow-[0_14px_30px_-8px_rgba(30,64,175,0.18)] hover:-translate-y-0.5 transition-all duration-200">
      {/* Top 3px gradient accent bar */}
      <div className="absolute top-0 left-0 right-0 h-[3px]" style={{ background: spec.gradientCss }} />
      {/* Soft top-right ambient glow */}
      <div
        className="absolute -top-6 -right-6 w-16 h-16 rounded-full opacity-[0.07] pointer-events-none"
        style={{ background: spec.accentHex }}
      />

      <div className="flex items-center justify-between gap-1.5">
        <div
          className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0"
          style={{ background: `${spec.accentHex}18`, color: spec.accentHex }}
        >
          {spec.icon}
        </div>
        {spec.trendText && (
          <span
            className={`inline-flex items-center px-2 py-0.5 rounded-md text-[9.5px] font-bold truncate max-w-[120px] ${
              spec.trendUp === undefined
                ? 'bg-slate-100 text-slate-600'
                : spec.trendUp
                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200/60'
                : 'bg-rose-50 text-rose-700 border border-rose-200/60'
            }`}
          >
            {spec.trendUp !== undefined && (spec.trendUp ? '▲ ' : '▼ ')}
            {spec.trendText}
          </span>
        )}
      </div>

      <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider truncate mt-2">{spec.label}</p>
      <p className="text-[18px] sm:text-[19.5px] font-black text-slate-900 tabular-nums leading-tight mt-0.5 truncate">
        {spec.value}
      </p>
      <p className="text-[10.5px] font-medium text-slate-500 truncate mt-0.5">{spec.sub}</p>

      {spec.progress !== undefined ? (
        <div className="mt-2.5 h-1.5 bg-slate-100 rounded-full overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-500"
            style={{ width: `${Math.min(100, Math.max(0, spec.progress))}%`, background: spec.gradientCss }}
          />
        </div>
      ) : spec.sparkData ? (
        <MiniAreaSpark data={spec.sparkData} color={spec.accentHex} idSuffix={spec.id} />
      ) : null}
    </div>
  );
}
