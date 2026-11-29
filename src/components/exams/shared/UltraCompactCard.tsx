'use client';

import React from 'react';

export const ULTRA_HERO_CARD_CLS =
  'bg-white/95 backdrop-blur-md rounded-[22px] border border-white/90 shadow-[0_10px_30px_-10px_rgba(30,58,138,0.12),0_1px_3px_rgba(15,23,42,0.04)] px-4 sm:px-5 pt-4 sm:pt-5 pb-4 sm:pb-5 space-y-4 overflow-hidden';

export const ULTRA_ACTION_TRAY_CLS =
  'bg-[#f4f7fc]/90 border border-slate-200/80 rounded-2xl p-2 shadow-[inset_0_1px_2px_rgba(255,255,255,0.95)] flex flex-col items-end gap-1.5 shrink-0 no-print';

export const ULTRA_FILTER_SHELF_CLS =
  '-mx-4 sm:-mx-5 -mb-4 sm:-mb-5 px-4 sm:px-5 py-3 bg-[#f3f7fd]/90 border-t border-slate-200/70 rounded-b-[22px] no-print';

export const ULTRA_FILTER_SELECT_CLS =
  'w-full px-3.5 py-2 text-xs font-bold bg-white border border-slate-200/90 rounded-full text-slate-800 shadow-[0_2px_8px_rgba(30,58,138,0.05),inset_0_-1px_0_rgba(148,163,184,0.15)] focus:outline-none focus:border-emerald-500 transition-colors cursor-pointer';

export const ULTRA_PILL_BTN_SECONDARY =
  'px-3.5 py-1.5 rounded-full bg-white border border-blue-200/80 hover:border-blue-300 hover:bg-blue-50/40 text-blue-700 text-xs font-bold inline-flex items-center gap-1.5 shadow-xs transition-all';

export const ULTRA_PILL_BTN_CSV =
  'px-3 py-1.5 rounded-full bg-emerald-50 border border-emerald-300/80 text-emerald-700 hover:bg-emerald-100 text-xs font-bold inline-flex items-center gap-1 transition-all shadow-xs';

export const ULTRA_PILL_BTN_PRINT =
  'px-3.5 py-1.5 rounded-full bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-[0_4px_12px_rgba(37,99,235,0.3)] transition-all';

export const ULTRA_PILL_BTN_EXCEL =
  'px-4 py-1.5 rounded-full bg-gradient-to-r from-emerald-500 to-green-600 hover:from-emerald-600 hover:to-green-700 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-[0_4px_12px_rgba(16,185,129,0.32)] transition-all disabled:opacity-60';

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

function buildSmoothCurvePath(pts: { x: number; y: number }[]): string {
  if (pts.length === 0) return '';
  if (pts.length === 1) return `M ${pts[0].x},${pts[0].y}`;
  let d = `M ${pts[0].x.toFixed(1)},${pts[0].y.toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i];
    const p1 = pts[i + 1];
    const mx = (p0.x + p1.x) / 2;
    d += ` C ${mx.toFixed(1)},${p0.y.toFixed(1)} ${mx.toFixed(1)},${p1.y.toFixed(1)} ${p1.x.toFixed(1)},${p1.y.toFixed(1)}`;
  }
  return d;
}

export function MiniAreaSpark({ data, color, idSuffix }: { data: number[]; color: string; idSuffix: string }) {
  const safe = data.length >= 3 ? data : data.length === 2 ? [data[0], (data[0] + data[1]) * 0.52, data[1]] : [35, 50, 48];
  const min = Math.min(...safe);
  const max = Math.max(...safe);
  const span = max - min || 1;
  const w = 200;
  const h = 20;
  const coords = safe.map((v, i) => ({
    x: (i / (safe.length - 1)) * w,
    y: h - 3 - ((v - min) / span) * (h - 6),
  }));
  const lineD = buildSmoothCurvePath(coords);
  const areaD = `${lineD} L ${w},${h} L 0,${h} Z`;
  const gradId = `uc-spk-${idSuffix.replace(/[^a-zA-Z0-9]/g, '')}`;

  return (
    <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" className="w-full h-[18px] mt-2 block overflow-visible">
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.28" />
          <stop offset="100%" stopColor={color} stopOpacity="0.02" />
        </linearGradient>
      </defs>
      <path d={areaD} fill={`url(#${gradId})`} />
      <path d={lineD} fill="none" stroke={color} strokeWidth="1.9" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

export function UltraCompactCard({ spec }: { spec: UltraCompactCardSpec }) {
  return (
    <div
      className="group relative overflow-hidden rounded-[18px] px-3.5 py-2.5 shadow-[0_6px_20px_-8px_rgba(30,64,175,0.12),0_1px_3px_rgba(15,23,42,0.03)] hover:shadow-[0_12px_28px_-6px_rgba(30,64,175,0.18)] hover:-translate-y-0.5 transition-all duration-200 border"
      style={{
        borderColor: `${spec.accentHex}34`,
        background: `linear-gradient(180deg, ${spec.accentHex}0b 0%, rgba(255,255,255,0.98) 42%, #ffffff 100%)`,
      }}
    >
      {/* Razor-thin 1.5px tapered top accent line inside card radius */}
      <div
        className="absolute top-0 left-3 right-3 h-[1.5px] rounded-full opacity-90"
        style={{
          background: `linear-gradient(90deg, transparent 0%, ${spec.accentHex}dd 24%, ${spec.accentHex} 50%, ${spec.accentHex}dd 76%, transparent 100%)`,
        }}
      />

      <div className="flex items-center justify-between gap-1.5">
        <div
          className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0"
          style={{ background: `${spec.accentHex}1c`, color: spec.accentHex }}
        >
          {spec.icon}
        </div>
        {spec.trendText && (
          <span
            className={`inline-flex items-center px-2 py-0.5 rounded-md text-[9.5px] font-bold truncate max-w-[125px] ${
              spec.trendUp === undefined
                ? 'bg-slate-100 text-slate-600'
                : spec.trendUp
                ? 'bg-emerald-100/80 text-emerald-700'
                : 'bg-rose-100/85 text-rose-700'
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
        <div className="mt-2.5 h-[5px] bg-slate-100 rounded-full overflow-hidden">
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
