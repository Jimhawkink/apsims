'use client';

import React from 'react';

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
  const w = 110;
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
    <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-[18px] mt-1.5 overflow-visible">
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.26" />
          <stop offset="100%" stopColor={color} stopOpacity="0.0" />
        </linearGradient>
      </defs>
      <polygon points={area} fill={`url(#${gradId})`} />
      <polyline points={pts} fill="none" stroke={color} strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function UltraCompactCard({ spec }: { spec: UltraCompactCardSpec }) {
  return (
    <div className="group relative overflow-hidden rounded-xl bg-white border border-slate-200/85 p-3 shadow-xs hover:shadow-md hover:-translate-y-0.5 transition-all duration-200">
      {/* Top 3px gradient accent ribbon */}
      <div className="absolute top-0 left-0 right-0 h-[3px]" style={{ background: spec.gradientCss }} />
      {/* Subtle corner glow halo */}
      <div
        className="absolute -top-6 -right-6 w-16 h-16 rounded-full opacity-[0.08] pointer-events-none"
        style={{ background: spec.accentHex }}
      />

      <div className="flex items-center justify-between gap-1.5">
        <div
          className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0"
          style={{ background: `${spec.accentHex}16`, color: spec.accentHex }}
        >
          {spec.icon}
        </div>
        {spec.trendText && (
          <span
            className={`inline-flex items-center px-1.5 py-0.5 rounded-full text-[9.5px] font-bold border truncate max-w-[115px] ${
              spec.trendUp === undefined
                ? 'bg-slate-50 text-slate-600 border-slate-200'
                : spec.trendUp
                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                : 'bg-rose-50 text-rose-700 border-rose-200'
            }`}
          >
            {spec.trendUp !== undefined && (spec.trendUp ? '▲ ' : '▼ ')}
            {spec.trendText}
          </span>
        )}
      </div>

      <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider truncate mt-2">{spec.label}</p>
      <p className="text-base sm:text-[17.5px] font-black text-slate-900 tabular-nums leading-tight mt-0.5 truncate">
        {spec.value}
      </p>
      <p className="text-[10.5px] text-slate-500 truncate mt-0.5">{spec.sub}</p>

      {spec.progress !== undefined ? (
        <div className="mt-2 h-1 bg-slate-100 rounded-full overflow-hidden">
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
