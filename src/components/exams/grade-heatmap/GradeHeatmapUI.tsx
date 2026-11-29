'use client';

import React, { useMemo, useState } from 'react';
import { Bar, Line, Radar, Doughnut } from 'react-chartjs-2';
import {
  Award,
  TrendingUp,
  TrendingDown,
  Users,
  Grid,
  LayoutGrid,
  BarChart3,
  Layers,
  ShieldAlert,
  Sparkles,
  BookOpen,
  X,
  Search,
  Download,
  ChevronRight,
  Compass,
  CheckCircle2,
  AlertTriangle,
  Activity,
  Target,
  Sigma,
} from 'lucide-react';
import { GRADE_ORDER } from '@/lib/knec-grading';
import { GRADE_PALETTE } from '@/components/exams/principal-report/types';
import {
  CBC_META,
  CBC_ORDER,
  CbcLevel,
  CellStudentEntry,
  CurriculumMode,
  HeatmapIntelligence,
  SubjectHeatmapRow844,
  CbcSubjectHeatmapRow,
} from './HeatmapEngine';

export type HeatmapTabId = 'heatmap' | 'ultra_cards' | 'charts' | 'cohorts' | 'cbc' | 'rankings';
export type CellDisplayMode = 'count' | 'pct' | 'both';

interface UltraCardSpec {
  id: string;
  label: string;
  value: string;
  sub: string;
  accentHex: string;
  gradientCss: string;
  icon: React.ReactNode;
  trendText?: string;
  trendUp?: boolean;
  progress?: number;
  sparkData?: number[];
}

function SvgSparkline({ data, color, idSuffix }: { data: number[]; color: string; idSuffix: string }) {
  const safe = data.length >= 2 ? data : [data[0] || 50, data[0] || 50];
  const min = Math.min(...safe);
  const max = Math.max(...safe);
  const span = max - min || 1;
  const w = 120;
  const h = 30;
  const pts = safe
    .map((v, i) => {
      const x = (i / (safe.length - 1)) * w;
      const y = h - 3 - ((v - min) / span) * (h - 6);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');
  const area = `0,${h} ${pts} ${w},${h}`;
  const gradId = `gh-spark-${idSuffix.replace(/[^a-zA-Z0-9]/g, '')}`;

  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-7 mt-2 overflow-visible">
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.28" />
          <stop offset="100%" stopColor={color} stopOpacity="0.0" />
        </linearGradient>
      </defs>
      <polygon points={area} fill={`url(#${gradId})`} />
      <polyline points={pts} fill="none" stroke={color} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function UltraMetricCard({ spec }: { spec: UltraCardSpec }) {
  return (
    <div className="group relative overflow-hidden rounded-2xl bg-white border border-slate-200/85 p-4 shadow-sm hover:shadow-lg hover:-translate-y-0.5 transition-all duration-300">
      {/* Top 3.5px accent ribbon */}
      <div className="absolute top-0 left-0 right-0 h-[3.5px]" style={{ background: spec.gradientCss }} />
      {/* Subtle ambient corner glow */}
      <div
        className="absolute -top-9 -right-9 w-24 h-24 rounded-full opacity-[0.07] pointer-events-none"
        style={{ background: spec.accentHex }}
      />

      <div className="flex items-start justify-between gap-2 mb-2.5">
        <div
          className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 shadow-xs"
          style={{ background: `${spec.accentHex}18`, color: spec.accentHex }}
        >
          {spec.icon}
        </div>
        {spec.trendText && (
          <span
            className={`inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full text-[10px] font-bold border ${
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

      <p className="text-[10.5px] font-bold text-slate-500 uppercase tracking-wider truncate">{spec.label}</p>
      <p className="text-xl sm:text-[22px] font-black text-slate-900 tabular-nums leading-tight mt-0.5 truncate">
        {spec.value}
      </p>
      <p className="text-[11px] text-slate-500 mt-0.5 truncate">{spec.sub}</p>

      {spec.progress !== undefined && (
        <div className="mt-2.5">
          <div className="flex justify-between text-[10px] text-slate-500 mb-1">
            <span>Attainment</span>
            <span className="font-bold text-slate-700 tabular-nums">{spec.progress}%</span>
          </div>
          <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-700"
              style={{ width: `${Math.min(100, Math.max(0, spec.progress))}%`, background: spec.gradientCss }}
            />
          </div>
        </div>
      )}

      {spec.sparkData && <SvgSparkline data={spec.sparkData} color={spec.accentHex} idSuffix={spec.id} />}
    </div>
  );
}

function GradePill({ g }: { g: string }) {
  const pal = GRADE_PALETTE[g] || { color: '#475569', bg: '#f1f5f9', border: '#cbd5e1' };
  return (
    <span
      className="px-2 py-0.5 rounded-md border text-[10px] font-black inline-block tabular-nums"
      style={{ color: pal.color, background: pal.bg, borderColor: pal.border }}
    >
      {g || '—'}
    </span>
  );
}

function RubricPill({ r }: { r: CbcLevel }) {
  const m = CBC_META[r];
  return (
    <span
      className="px-2 py-0.5 rounded-md border text-[10px] font-black inline-block"
      style={{ color: m.color, background: m.bg, borderColor: m.border }}
    >
      {m.code}
    </span>
  );
}

export function GradeHeatmapUI({
  intel,
  curriculum,
  activeTab,
  setActiveTab,
  onSelectStudent,
  onInspectTable,
}: {
  intel: HeatmapIntelligence;
  curriculum: CurriculumMode;
  activeTab: HeatmapTabId;
  setActiveTab: (t: HeatmapTabId) => void;
  onSelectStudent: (student: any) => void;
  onInspectTable: (table: string) => void;
}) {
  const [cellMode, setCellMode] = useState<CellDisplayMode>('both');
  const [drawerTitle, setDrawerTitle] = useState<string | null>(null);
  const [drawerStudents, setDrawerStudents] = useState<CellStudentEntry[]>([]);
  const [drawerAccent, setDrawerAccent] = useState<string>('#4f46e5');
  const [drawerSearch, setDrawerSearch] = useState('');
  const [cohortMode, setCohortMode] = useState<'form' | 'stream'>('stream');

  const openCellDrilldown = (title: string, list: CellStudentEntry[], accentHex: string) => {
    setDrawerTitle(title);
    setDrawerStudents(list);
    setDrawerAccent(accentHex);
    setDrawerSearch('');
  };

  // 8 Ultra KPI Cards dynamically built around curriculum mode
  const ultraKpis = useMemo<UltraCardSpec[]>(() => {
    const sparkSchool = intel.seriesOlsTrajectory.actualMeans.length >= 2
      ? intel.seriesOlsTrajectory.actualMeans
      : [intel.schoolStats844.q1, intel.schoolStats844.median, intel.schoolStats844.mean, intel.schoolStats844.q3];

    const cbcDistributionSpark = [
      intel.cbc.rubricCounts.BE,
      intel.cbc.rubricCounts.AE,
      intel.cbc.rubricCounts.ME,
      intel.cbc.rubricCounts.EE,
    ];

    const cards: UltraCardSpec[] = [
      {
        id: 'total-marks',
        label: curriculum === 'cbc' ? 'CBC Assessments' : 'Analyzed Exam Marks',
        value: (curriculum === 'cbc' ? intel.cbc.totalEntries : intel.marksCount).toLocaleString(),
        sub: curriculum === 'cbc'
          ? `${intel.cbc.distinctStudents} learners · ${intel.cbc.subjectRows.length} areas`
          : `${intel.distinctStudents844} candidates · ${intel.subjectRows844.length} subjects`,
        accentHex: '#4f46e5',
        gradientCss: 'linear-gradient(135deg, #4f46e5, #818cf8)',
        icon: <Grid size={18} />,
        trendText: curriculum === 'dual' ? `+${intel.cbc.totalEntries} CBC` : 'Live DB',
        trendUp: true,
        sparkData: sparkSchool,
      },
      {
        id: 'mean-attainment',
        label: curriculum === 'cbc' ? 'CBC Mean & Index' : 'Mean Score & KNEC Grade',
        value: curriculum === 'cbc'
          ? `${intel.cbc.meanScorePct.toFixed(1)}% (${intel.cbc.weightedIndex.toFixed(2)}/4)`
          : `${intel.schoolStats844.mean.toFixed(1)}% (${intel.schoolMeanGrade844})`,
        sub: curriculum === 'cbc'
          ? `${intel.cbc.isMappedFromNumeric ? 'Score-mapped projection' : 'Native rubric records'}`
          : `${intel.schoolMeanPoints12.toFixed(2)} / 12.0 pts · Med ${intel.schoolStats844.median.toFixed(0)}%`,
        accentHex: '#059669',
        gradientCss: 'linear-gradient(135deg, #059669, #34d399)',
        icon: <Award size={18} />,
        trendText: `IQR ${intel.schoolStats844.iqr.toFixed(1)}`,
        trendUp: intel.schoolStats844.mean >= 50,
        progress: Math.round(curriculum === 'cbc' ? intel.cbc.meanScorePct : intel.schoolStats844.mean),
      },
      {
        id: 'kuccps-or-mastery',
        label: curriculum === 'cbc' ? 'CBC Mastery (EE + ME)' : 'KUCCPS C+ Direct Rate',
        value: curriculum === 'cbc'
          ? `${intel.cbc.masteryPct.toFixed(1)}%`
          : `${intel.schoolKuccpsRatePct.toFixed(1)}%`,
        sub: curriculum === 'cbc'
          ? `${intel.cbc.rubricCounts.EE} EE · ${intel.cbc.rubricCounts.ME} ME · ${intel.cbc.rubricCounts.AE} AE`
          : `Pass (>=50%): ${intel.schoolStats844.passRate.toFixed(1)}% · Exc: ${intel.schoolStats844.excellenceRate.toFixed(0)}%`,
        accentHex: '#0891b2',
        gradientCss: 'linear-gradient(135deg, #0891b2, #22d3ee)',
        icon: <Target size={18} />,
        trendText: curriculum === 'cbc' ? `${intel.cbc.eePct}% EE` : `${intel.overallGradeCounts['C+'] || 0} on C+`,
        trendUp: (curriculum === 'cbc' ? intel.cbc.masteryPct : intel.schoolKuccpsRatePct) >= 50,
        progress: Math.round(curriculum === 'cbc' ? intel.cbc.masteryPct : intel.schoolKuccpsRatePct),
      },
      {
        id: 'top-subject',
        label: curriculum === 'cbc' ? 'Leading Learning Area' : 'Top Performing Subject',
        value: curriculum === 'cbc'
          ? (intel.cbc.subjectRows[0]?.name || '—')
          : (intel.topSubject844?.subjectName || '—'),
        sub: curriculum === 'cbc' && intel.cbc.subjectRows[0]
          ? `${intel.cbc.subjectRows[0].masteryPct}% EE+ME · ${intel.cbc.subjectRows[0].weightedIndex}/4 pts`
          : intel.topSubject844
          ? `${intel.topSubject844.stats.mean.toFixed(1)}% (${intel.topSubject844.meanGrade}) · ${intel.topSubject844.teacherName}`
          : 'No data in scope',
        accentHex: '#10b981',
        gradientCss: 'linear-gradient(135deg, #10b981, #6ee7b7)',
        icon: <TrendingUp size={18} />,
        trendText: curriculum !== 'cbc' && intel.topSubject844 ? `+${intel.topSubject844.vsNatGap}% Nat` : 'Rank #1',
        trendUp: true,
        sparkData: curriculum === 'cbc' ? intel.cbc.subjectRows[0]?.spark : intel.topSubject844?.examSeriesSpark,
      },
      {
        id: 'weakest-subject',
        label: curriculum === 'cbc' ? 'Area Needing Support' : 'Most Challenging Subject',
        value: curriculum === 'cbc'
          ? (intel.cbc.subjectRows[intel.cbc.subjectRows.length - 1]?.name || '—')
          : (intel.weakestSubject844?.subjectName || '—'),
        sub: curriculum === 'cbc' && intel.cbc.subjectRows.length
          ? `${intel.cbc.subjectRows[intel.cbc.subjectRows.length - 1].masteryPct}% mastery · ${intel.cbc.subjectRows[intel.cbc.subjectRows.length - 1].rubricCounts.BE} BE`
          : intel.weakestSubject844
          ? `${intel.weakestSubject844.stats.mean.toFixed(1)}% (${intel.weakestSubject844.meanGrade}) · Risk ${intel.weakestSubject844.stats.riskRate.toFixed(0)}%`
          : 'No data',
        accentHex: '#e11d48',
        gradientCss: 'linear-gradient(135deg, #e11d48, #fb7185)',
        icon: <AlertTriangle size={18} />,
        trendText: curriculum !== 'cbc' && intel.weakestSubject844 ? `${intel.weakestSubject844.vsNatGap}% Nat` : 'Focus',
        trendUp: false,
        sparkData: curriculum === 'cbc'
          ? intel.cbc.subjectRows[intel.cbc.subjectRows.length - 1]?.spark
          : intel.weakestSubject844?.examSeriesSpark,
      },
      {
        id: 'ols-linear',
        label: 'OLS Linear Trajectory',
        value: `${intel.seriesOlsTrajectory.forecastPoint}% Next`,
        sub: `Slope ${intel.seriesOlsTrajectory.regression.slope >= 0 ? '+' : ''}${intel.seriesOlsTrajectory.regression.slope.toFixed(2)} pts · R² ${intel.seriesOlsTrajectory.regression.r2.toFixed(2)}`,
        accentHex: '#7c3aed',
        gradientCss: 'linear-gradient(135deg, #7c3aed, #c084fc)',
        icon: <Sigma size={18} />,
        trendText: intel.seriesOlsTrajectory.regression.trendLabel,
        trendUp: intel.seriesOlsTrajectory.regression.slope >= 0,
        sparkData: intel.seriesOlsTrajectory.actualMeans,
      },
      {
        id: 'cbc-bridge',
        label: 'CBC Mastery & JSS/SBA',
        value: `${intel.cbc.masteryPct.toFixed(1)}% EE+ME`,
        sub: `${intel.cbc.rubricCounts.EE} EE · ${intel.cbc.rubricCounts.ME} ME · ${intel.cbc.rubricCounts.BE} BE alerts`,
        accentHex: '#0ea5e9',
        gradientCss: 'linear-gradient(135deg, #0284c7, #38bdf8)',
        icon: <Compass size={18} />,
        trendText: intel.cbc.nativeRecordsCount > 0 ? `${intel.cbc.nativeRecordsCount} Native` : 'Mapped',
        trendUp: intel.cbc.masteryPct >= 60,
        sparkData: cbcDistributionSpark,
      },
      {
        id: 'spread-outliers',
        label: 'Spread & Z-Score Audit',
        value: `SD ${intel.schoolStats844.stdDev.toFixed(1)} · ${intel.zOutliers.length} Outliers`,
        sub: `Min ${intel.schoolStats844.min.toFixed(0)}% · Max ${intel.schoolStats844.max.toFixed(0)}% · ${intel.streamRows.length} streams`,
        accentHex: '#d97706',
        gradientCss: 'linear-gradient(135deg, #d97706, #fbbf24)',
        icon: <ShieldAlert size={18} />,
        trendText: `CV ${intel.schoolStats844.cv.toFixed(0)}%`,
        trendUp: intel.zOutliers.length <= 8,
        sparkData: [intel.schoolStats844.min, intel.schoolStats844.q1, intel.schoolStats844.median, intel.schoolStats844.q3, intel.schoolStats844.max],
      },
    ];
    return cards;
  }, [intel, curriculum]);

  // Charts config
  const bellCurveChart = useMemo(() => ({
    labels: GRADE_ORDER,
    datasets: [
      {
        type: 'bar' as const,
        label: 'Student Entries per Grade',
        data: GRADE_ORDER.map((g) => intel.overallGradeCounts[g] || 0),
        backgroundColor: GRADE_ORDER.map((g) => GRADE_PALETTE[g]?.color || '#6366f1'),
        borderRadius: 6,
      },
    ],
  }), [intel.overallGradeCounts]);

  const subjectCompChart = useMemo(() => {
    const top14 = intel.subjectRows844.slice(0, 14);
    return {
      labels: top14.map((s) => s.subjectName),
      datasets: [
        {
          label: 'Mean Score %',
          data: top14.map((s) => Math.round(s.stats.mean * 10) / 10),
          backgroundColor: '#4f46e5',
          borderRadius: 5,
        },
        {
          label: 'KUCCPS C+ Rate %',
          data: top14.map((s) => s.kuccpsRatePct),
          backgroundColor: '#10b981',
          borderRadius: 5,
        },
      ],
    };
  }, [intel.subjectRows844]);

  const olsChart = useMemo(() => {
    const t = intel.seriesOlsTrajectory;
    return {
      labels: [...t.labels, t.nextLabel],
      datasets: [
        {
          label: 'Observed Exam Series Mean %',
          data: [...t.actualMeans, null],
          borderColor: '#4f46e5',
          backgroundColor: 'rgba(79,70,229,0.14)',
          borderWidth: 3,
          pointRadius: 5,
          tension: 0.25,
          fill: true,
        },
        {
          label: `OLS Fit (${t.regression.equation})`,
          data: [...t.regressionLine, t.forecastPoint],
          borderColor: '#059669',
          borderDash: [6, 5],
          borderWidth: 2.5,
          pointRadius: 4,
        },
      ],
    };
  }, [intel.seriesOlsTrajectory]);

  const competencyRadar = useMemo(() => ({
    labels: intel.cbc.coreCompetencies.map((c) => c.name.split('&')[0].trim()),
    datasets: [
      {
        label: 'Attained Mastery %',
        data: intel.cbc.coreCompetencies.map((c) => c.score),
        backgroundColor: 'rgba(8,145,178,0.22)',
        borderColor: '#0891b2',
        borderWidth: 2.5,
        pointBackgroundColor: '#0891b2',
      },
      {
        label: 'MoE 80% Target',
        data: intel.cbc.coreCompetencies.map((c) => c.target),
        backgroundColor: 'rgba(5,150,105,0.06)',
        borderColor: '#059669',
        borderDash: [4, 4],
        borderWidth: 1.5,
      },
    ],
  }), [intel.cbc.coreCompetencies]);

  const cbcDonut = useMemo(() => ({
    labels: CBC_ORDER.map((c) => `${c} — ${CBC_META[c].name}`),
    datasets: [
      {
        data: CBC_ORDER.map((c) => intel.cbc.rubricCounts[c] || 0),
        backgroundColor: CBC_ORDER.map((c) => CBC_META[c].color),
        borderWidth: 2,
        borderColor: '#ffffff',
      },
    ],
  }), [intel.cbc.rubricCounts]);

  const filteredDrawerStudents = useMemo(() => {
    const q = drawerSearch.trim().toLowerCase();
    if (!q) return drawerStudents;
    return drawerStudents.filter((s) =>
      s.fullName.toLowerCase().includes(q) ||
      s.admNo.toLowerCase().includes(q) ||
      s.formName.toLowerCase().includes(q) ||
      s.streamName.toLowerCase().includes(q)
    );
  }, [drawerStudents, drawerSearch]);

  const exportDrawerCsv = () => {
    const headers = ['Adm No', 'Student', 'Form/Grade', 'Stream', 'Subject', 'Exam', 'Score %', 'Grade/Rubric'];
    const rows = filteredDrawerStudents.map((s) => [
      s.admNo, s.fullName, s.formName, s.streamName, s.subjectName, s.examType, s.score, s.gradeOrRubric,
    ]);
    const csv = '\uFEFF' + [headers, ...rows].map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\r\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
    a.download = `Heatmap_Drilldown_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  return (
    <div className="space-y-4">
      {/* ══════════════════════════════════════════════════════════════════════
          1. 8-CARD LATEST ULTRA TELEMETRY DECK
      ══════════════════════════════════════════════════════════════════════ */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {ultraKpis.map((spec) => (
          <UltraMetricCard key={spec.id} spec={spec} />
        ))}
      </div>

      {/* ══════════════════════════════════════════════════════════════════════
          2. INTERACTIVE GRADE & CBC LEGEND + DISPLAY MODE BAR
      ══════════════════════════════════════════════════════════════════════ */}
      <div className="bg-white rounded-2xl border border-slate-200/85 shadow-sm p-3.5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div className="space-y-2 flex-1">
          {curriculum !== 'cbc' && (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[10px] font-black text-slate-500 uppercase mr-1">KNEC 8-4-4 Scale:</span>
              {GRADE_ORDER.map((g) => {
                const pal = GRADE_PALETTE[g] || { color: '#475569', bg: '#f1f5f9', border: '#cbd5e1' };
                const cnt = intel.overallGradeCounts[g] || 0;
                return (
                  <span
                    key={g}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg border text-[10px] font-black"
                    style={{ color: pal.color, background: pal.bg, borderColor: pal.border }}
                  >
                    <span>{g}</span>
                    <span className="opacity-70 font-bold tabular-nums">({cnt})</span>
                  </span>
                );
              })}
            </div>
          )}
          {curriculum !== '844' && (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[10px] font-black text-slate-500 uppercase mr-1">Kenya MoE CBC:</span>
              {CBC_ORDER.map((lv) => {
                const m = CBC_META[lv];
                return (
                  <span
                    key={lv}
                    className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg border text-[10px] font-black"
                    style={{ color: m.color, background: m.bg, borderColor: m.border }}
                  >
                    <span>{m.code}</span>
                    <span className="font-semibold opacity-80">{m.range}</span>
                    <span className="font-black tabular-nums">({intel.cbc.rubricCounts[lv]})</span>
                  </span>
                );
              })}
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-cyan-50 text-cyan-800 border border-cyan-200">
                {intel.cbc.isMappedFromNumeric ? 'Score-Mapped CBC Mode' : 'Live Native CBC Rubrics'}
              </span>
            </div>
          )}
        </div>

        {/* Cell Intensity Format Toggle */}
        <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl shrink-0 self-start lg:self-center">
          {[
            { k: 'both', l: 'Count + %' },
            { k: 'count', l: 'Counts Only' },
            { k: 'pct', l: 'Row % Only' },
          ].map((m) => (
            <button
              key={m.k}
              onClick={() => setCellMode(m.k as CellDisplayMode)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition ${
                cellMode === m.k ? 'bg-white text-indigo-700 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {m.l}
            </button>
          ))}
        </div>
      </div>

      {/* ══════════════════════════════════════════════════════════════════════
          3. MULTI-LENS VIEW TABS
      ══════════════════════════════════════════════════════════════════════ */}
      <div className="flex flex-wrap items-center gap-1.5 bg-white p-1.5 rounded-2xl border border-slate-200/85 shadow-xs">
        {[
          { id: 'heatmap', label: 'Subject × Grade Matrix', badge: curriculum === 'cbc' ? intel.cbc.subjectRows.length : intel.subjectRows844.length, icon: <Grid size={14} /> },
          { id: 'ultra_cards', label: 'Ultra Subject Cards Deck', badge: curriculum === 'cbc' ? intel.cbc.subjectRows.length : intel.subjectRows844.length, icon: <LayoutGrid size={14} /> },
          { id: 'charts', label: 'Bell Curve & OLS Linear', badge: `${intel.seriesOlsTrajectory.actualMeans.length} Series`, icon: <BarChart3 size={14} /> },
          { id: 'cohorts', label: 'Form & Stream Parity', badge: `${intel.streamRows.length} Streams`, icon: <Layers size={14} /> },
          { id: 'cbc', label: 'CBC Rubrics & Strands', badge: `${intel.cbc.masteryPct}%`, icon: <Compass size={14} /> },
          { id: 'rankings', label: 'Rankings & Z-Outliers', badge: `${intel.zOutliers.length} Flags`, icon: <ShieldAlert size={14} /> },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setActiveTab(t.id as HeatmapTabId)}
            className={`px-3 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition-all ${
              activeTab === t.id
                ? 'bg-gradient-to-r from-indigo-600 to-blue-600 text-white shadow-sm'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            {t.icon}
            <span>{t.label}</span>
            <span
              className={`px-1.5 py-0.5 rounded-full text-[9px] font-black tabular-nums ${
                activeTab === t.id ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
              }`}
            >
              {t.badge}
            </span>
          </button>
        ))}
      </div>

      {/* ══════════════════════════════════════════════════════════════════════
          TAB 1: SUBJECT × GRADE INTERACTIVE MATRIX (8-4-4 & CBC)
      ══════════════════════════════════════════════════════════════════════ */}
      {activeTab === 'heatmap' && (
        <div className="space-y-4">
          {curriculum !== 'cbc' && (
            <Matrix844Card
              intel={intel}
              cellMode={cellMode}
              onClickCell={(sub, g) => {
                const list = sub.cellStudents[g] || [];
                if (!list.length) return;
                openCellDrilldown(`${sub.subjectName} — Grade ${g} (${list.length} Students)`, list, GRADE_PALETTE[g]?.color || '#4f46e5');
              }}
              onClickSubject={(sub) => {
                const all = GRADE_ORDER.flatMap((g) => sub.cellStudents[g] || []);
                openCellDrilldown(`${sub.subjectName} — Full Cohort (${all.length} Marks)`, all, '#4f46e5');
              }}
            />
          )}

          {curriculum !== '844' && (
            <MatrixCbcCard
              intel={intel}
              cellMode={cellMode}
              onClickCell={(area, lv) => {
                const list = area.cellStudents[lv] || [];
                if (!list.length) return;
                openCellDrilldown(`${area.name} — ${lv} (${CBC_META[lv].name})`, list, CBC_META[lv].color);
              }}
              onClickArea={(area) => {
                const all = CBC_ORDER.flatMap((lv) => area.cellStudents[lv] || []);
                openCellDrilldown(`${area.name} — CBC Cohort (${all.length})`, all, '#0891b2');
              }}
            />
          )}
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════════
          TAB 2: LATEST ULTRA SUBJECT & LEARNING AREA CARDS DECK
      ══════════════════════════════════════════════════════════════════════ */}
      {activeTab === 'ultra_cards' && (
        <div className="space-y-4">
          {curriculum !== 'cbc' && (
            <div>
              <div className="flex items-center justify-between mb-2.5">
                <h3 className="text-xs font-black uppercase tracking-wider text-slate-600">
                  8-4-4 Subject Intelligence Ultra Cards ({intel.subjectRows844.length})
                </h3>
                <span className="text-[11px] text-slate-500">Click any card to inspect students, grades &amp; Z-scores</span>
              </div>
              {intel.subjectRows844.length === 0 ? (
                <EmptyStateBox message="No 8-4-4 exam marks match the active filters." />
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
                  {intel.subjectRows844.map((s) => (
                    <SubjectUltraCard844
                      key={s.subjectId}
                      s={s}
                      onInspect={() => {
                        const all = GRADE_ORDER.flatMap((g) => s.cellStudents[g] || []);
                        openCellDrilldown(`${s.subjectName} — All Candidates (${all.length})`, all, '#4f46e5');
                      }}
                    />
                  ))}
                </div>
              )}
            </div>
          )}

          {curriculum !== '844' && (
            <div>
              <div className="flex items-center justify-between mb-2.5">
                <h3 className="text-xs font-black uppercase tracking-wider text-cyan-700">
                  Kenya MoE CBC Learning Area Ultra Cards ({intel.cbc.subjectRows.length})
                </h3>
                <span className="text-[11px] text-slate-500">
                  {intel.cbc.isMappedFromNumeric ? 'Score-mapped EE/ME/AE/BE rubrics' : 'Live native CBC assessments'}
                </span>
              </div>
              {intel.cbc.subjectRows.length === 0 ? (
                <EmptyStateBox message="No CBC records match the active filters." />
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
                  {intel.cbc.subjectRows.map((a) => (
                    <CbcAreaUltraCard
                      key={a.key}
                      a={a}
                      onInspect={() => {
                        const all = CBC_ORDER.flatMap((lv) => a.cellStudents[lv] || []);
                        openCellDrilldown(`${a.name} — CBC Learners (${all.length})`, all, '#0891b2');
                      }}
                    />
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════════
          TAB 3: BELL CURVE, BAND ULTRA CARDS & OLS LINEAR PROGRESSION
      ══════════════════════════════════════════════════════════════════════ */}
      {activeTab === 'charts' && (
        <div className="space-y-4">
          {/* 6 KNEC Grade Tier Ultra Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {intel.bandBreakdown.map((b) => (
              <div
                key={b.label}
                className="relative overflow-hidden rounded-2xl bg-white border border-slate-200/85 p-3.5 shadow-sm"
              >
                <div className="absolute top-0 left-0 right-0 h-[3.5px]" style={{ background: b.color }} />
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-black uppercase text-slate-500">{b.label}</span>
                  <span className="text-[10px] font-black px-1.5 py-0.5 rounded bg-slate-100 text-slate-700">{b.grades.join('/')}</span>
                </div>
                <div className="text-xl font-black text-slate-900 tabular-nums mt-1">{b.count}</div>
                <div className="text-[10.5px] text-slate-500 truncate">{b.desc}</div>
                <div className="mt-2 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                  <div className="h-full rounded-full" style={{ width: `${b.pct}%`, background: b.color }} />
                </div>
                <div className="text-[10px] font-bold mt-1 text-right tabular-nums" style={{ color: b.color }}>{b.pct}%</div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="bg-white rounded-2xl border border-slate-200/85 shadow-sm p-4">
              <div className="flex items-center justify-between mb-3">
                <div>
                  <h3 className="text-sm font-black text-slate-900">12-Grade KNEC Bell Distribution</h3>
                  <p className="text-[11px] text-slate-500">Mean {intel.schoolStats844.mean.toFixed(1)}% ({intel.schoolMeanGrade844}) · Med {intel.schoolStats844.median.toFixed(0)}% · SD {intel.schoolStats844.stdDev.toFixed(1)}</p>
                </div>
                <GradePill g={intel.schoolMeanGrade844} />
              </div>
              <div className="h-64">
                <Bar data={bellCurveChart} options={{ responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } } }} />
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200/85 shadow-sm p-4">
              <div className="flex items-center justify-between mb-3">
                <div>
                  <h3 className="text-sm font-black text-slate-900">OLS Linear Regression &amp; Next Exam Forecast</h3>
                  <p className="text-[11px] text-slate-500">
                    {intel.seriesOlsTrajectory.regression.equation} · R²={intel.seriesOlsTrajectory.regression.r2.toFixed(2)} · Next {intel.seriesOlsTrajectory.forecastPoint}%
                  </p>
                </div>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">
                  {intel.seriesOlsTrajectory.regression.trendLabel}
                </span>
              </div>
              <div className="h-64">
                <Line data={olsChart} options={{ responsive: true, maintainAspectRatio: false, scales: { y: { min: 0, max: 100 } } }} />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/85 shadow-sm p-4">
            <div className="flex items-center justify-between mb-3">
              <div>
                <h3 className="text-sm font-black text-slate-900">Subject Mean Score vs KUCCPS C+ Direct Qualification Rate</h3>
                <p className="text-[11px] text-slate-500">Comparing subject mean against percentage of students scoring C+ (≥50%) and above</p>
              </div>
            </div>
            <div className="h-72">
              <Bar data={subjectCompChart} options={{ responsive: true, maintainAspectRatio: false, scales: { y: { max: 100 } } }} />
            </div>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════════
          TAB 4: FORM / GRADE & CLASS STREAM PARITY MATRIX
      ══════════════════════════════════════════════════════════════════════ */}
      {activeTab === 'cohorts' && (
        <div className="bg-white rounded-2xl border border-slate-200/85 shadow-sm overflow-hidden">
          <div className="px-4 py-3.5 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2 bg-slate-50/60">
            <div>
              <h3 className="text-sm font-black text-slate-900">
                {cohortMode === 'stream' ? 'Class Stream × Grade Parity Matrix' : 'Form / Grade Level × Grade Matrix'}
              </h3>
              <p className="text-[11px] text-slate-500">Side-by-side 8-4-4 12-grade distribution, KUCCPS C+ rate, SD &amp; CBC EE+ME mastery across cohorts</p>
            </div>
            <div className="flex gap-1 bg-white p-1 rounded-xl border border-slate-200">
              <button
                onClick={() => setCohortMode('stream')}
                className={`px-3 py-1 rounded-lg text-xs font-bold ${cohortMode === 'stream' ? 'bg-indigo-600 text-white' : 'text-slate-600'}`}
              >
                By Stream ({intel.streamRows.length})
              </button>
              <button
                onClick={() => setCohortMode('form')}
                className={`px-3 py-1 rounded-lg text-xs font-bold ${cohortMode === 'form' ? 'bg-indigo-600 text-white' : 'text-slate-600'}`}
              >
                By Form / Grade ({intel.formRows.length})
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-[10px] font-black text-slate-500 uppercase">
                  <th className="px-3 py-2.5 text-left sticky left-0 bg-slate-50">Cohort</th>
                  <th className="px-2 py-2.5 text-center">Learners</th>
                  <th className="px-2 py-2.5 text-center">Entries</th>
                  <th className="px-2 py-2.5 text-center">Mean %</th>
                  <th className="px-2 py-2.5 text-center">Grade</th>
                  <th className="px-2 py-2.5 text-center">C+ Rate</th>
                  <th className="px-2 py-2.5 text-center">CBC EE+ME</th>
                  {GRADE_ORDER.map((g) => (
                    <th key={g} className="px-1.5 py-2.5 text-center" style={{ color: GRADE_PALETTE[g]?.color }}>
                      {g}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(cohortMode === 'stream' ? intel.streamRows : intel.formRows).map((r) => (
                  <tr key={r.key} className="hover:bg-indigo-50/20">
                    <td className="px-3 py-2.5 font-bold text-slate-800 sticky left-0 bg-white whitespace-nowrap">
                      <div>{r.name}</div>
                      <div className="text-[10px] text-slate-400 font-medium">{r.subLabel}</div>
                    </td>
                    <td className="px-2 py-2.5 text-center font-bold tabular-nums">{r.distinctStudents}</td>
                    <td className="px-2 py-2.5 text-center tabular-nums">{r.entries}</td>
                    <td className="px-2 py-2.5 text-center font-black tabular-nums text-indigo-700">{r.mean.toFixed(1)}%</td>
                    <td className="px-2 py-2.5 text-center"><GradePill g={r.meanGrade} /></td>
                    <td className="px-2 py-2.5 text-center font-bold text-emerald-700 tabular-nums">{r.kuccpsRatePct}%</td>
                    <td className="px-2 py-2.5 text-center font-bold text-cyan-700 tabular-nums">{r.cbcMasteryPct}%</td>
                    {GRADE_ORDER.map((g) => {
                      const cnt = r.gradeCounts[g] || 0;
                      const intensity = r.entries > 0 ? cnt / r.entries : 0;
                      const hex = GRADE_PALETTE[g]?.color || '#4f46e5';
                      return (
                        <td key={g} className="px-1 py-2 text-center">
                          <span
                            className="inline-block min-w-[26px] py-0.5 px-1 rounded text-[11px] font-bold tabular-nums"
                            style={{
                              background: cnt === 0 ? '#f8fafc' : `${hex}${Math.round(Math.max(0.14, intensity * 0.95) * 255).toString(16).padStart(2, '0')}`,
                              color: cnt === 0 ? '#cbd5e1' : intensity > 0.35 ? '#ffffff' : hex,
                            }}
                          >
                            {cnt || '—'}
                          </span>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════════
          TAB 5: KENYA MoE CBC, STRANDS & 7 CORE COMPETENCIES SUITE
      ══════════════════════════════════════════════════════════════════════ */}
      {activeTab === 'cbc' && (
        <div className="space-y-4">
          {/* JSS / KPSEA / SBA Ultra Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { label: 'JSS Learners & Marks', val: `${intel.cbc.jssStats.learnersCount} / ${intel.cbc.jssStats.marksCount}`, sub: 'Junior School DB telemetry', hex: '#0891b2' },
              { label: 'KPSEA Grade 6 Records', val: `${intel.cbc.jssStats.kpseaCount}`, sub: `Mean ${intel.cbc.jssStats.kpseaMean}%`, hex: '#059669' },
              { label: 'KNEC SBA Portfolio', val: `${intel.cbc.jssStats.sbaScoresCount} scores`, sub: `${intel.cbc.jssStats.sbaTasksCount} tasks · ${intel.cbc.jssStats.sbaEvidenceCount} files`, hex: '#7c3aed' },
              { label: 'Senior Pathways & Flags', val: `${intel.cbc.jssStats.pathwaysCount} pathways`, sub: `${intel.cbc.activeFlags.length} active BE flags`, hex: '#e11d48' },
            ].map((item) => (
              <div key={item.label} className="relative overflow-hidden rounded-2xl bg-white border border-slate-200/85 p-3.5 shadow-sm">
                <div className="absolute top-0 left-0 right-0 h-[3.5px]" style={{ background: item.hex }} />
                <div className="text-[10px] font-bold text-slate-500 uppercase">{item.label}</div>
                <div className="text-lg font-black text-slate-900 mt-0.5 tabular-nums">{item.val}</div>
                <div className="text-[11px] text-slate-500">{item.sub}</div>
              </div>
            ))}
          </div>

          {/* Learning Area × CBC Matrix */}
          <MatrixCbcCard
            intel={intel}
            cellMode={cellMode}
            onClickCell={(area, lv) => {
              const list = area.cellStudents[lv] || [];
              if (!list.length) return;
              openCellDrilldown(`${area.name} — ${lv} (${CBC_META[lv].name})`, list, CBC_META[lv].color);
            }}
            onClickArea={(area) => {
              const all = CBC_ORDER.flatMap((lv) => area.cellStudents[lv] || []);
              openCellDrilldown(`${area.name} — CBC Cohort (${all.length})`, all, '#0891b2');
            }}
          />

          {/* Radar + Doughnut Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="bg-white rounded-2xl border border-slate-200/85 shadow-sm p-4">
              <h3 className="text-sm font-black text-slate-900">7 Kenya MoE Core Competencies vs 80% Target</h3>
              <p className="text-[11px] text-slate-500 mb-3">Computed from cbc_competency_summaries &amp; formative assessments</p>
              <div className="h-64">
                <Radar data={competencyRadar} options={{ responsive: true, maintainAspectRatio: false, scales: { r: { min: 0, max: 100 } } }} />
              </div>
            </div>
            <div className="bg-white rounded-2xl border border-slate-200/85 shadow-sm p-4">
              <h3 className="text-sm font-black text-slate-900">CBC Performance Rubric Mix (EE / ME / AE / BE)</h3>
              <p className="text-[11px] text-slate-500 mb-3">
                Mastery Rate (EE+ME): <strong>{intel.cbc.masteryPct}%</strong> · Weighted Index: <strong>{intel.cbc.weightedIndex} / 4.0</strong>
              </p>
              <div className="h-64 flex items-center justify-center">
                <Doughnut data={cbcDonut} options={{ responsive: true, maintainAspectRatio: false, cutout: '62%' }} />
              </div>
            </div>
          </div>

          {/* Strand Mastery Heatmap */}
          {intel.cbc.strandRows.length > 0 && (
            <div className="bg-white rounded-2xl border border-slate-200/85 shadow-sm overflow-hidden">
              <div className="px-4 py-3 border-b border-slate-100 bg-cyan-50/40">
                <h3 className="text-sm font-black text-slate-900">CBC Strand &amp; Sub-Strand Heatmap ({intel.cbc.strandRows.length} Strands)</h3>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 p-4">
                {intel.cbc.strandRows.map((st, idx) => (
                  <div key={`${st.areaName}-${st.strandName}-${idx}`} className="rounded-xl border border-slate-200 p-3 bg-slate-50/40">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-[10px] font-bold uppercase text-cyan-700">{st.areaName}</div>
                        <div className="text-xs font-black text-slate-800">{st.strandName}</div>
                      </div>
                      <span className="text-xs font-black text-emerald-700 tabular-nums">{st.masteryPct}%</span>
                    </div>
                    <div className="grid grid-cols-4 gap-1 mt-2 text-center text-[10px] font-bold">
                      <span className="rounded py-0.5 bg-emerald-100 text-emerald-800">EE {st.EE}</span>
                      <span className="rounded py-0.5 bg-blue-100 text-blue-800">ME {st.ME}</span>
                      <span className="rounded py-0.5 bg-amber-100 text-amber-800">AE {st.AE}</span>
                      <span className="rounded py-0.5 bg-rose-100 text-rose-800">BE {st.BE}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Active CBC Flags */}
          {intel.cbc.activeFlags.length > 0 && (
            <div className="bg-white rounded-2xl border border-rose-200 shadow-sm p-4">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-black text-rose-900">CBC BE / Intervention Flags ({intel.cbc.activeFlags.length})</h3>
                <button
                  onClick={() => onInspectTable('cbc_intervention_flags')}
                  className="text-xs font-bold text-indigo-700 hover:underline"
                >
                  Open DB Table Inspector
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {intel.cbc.activeFlags.map((fl) => (
                  <div key={fl.id} className="rounded-xl border border-rose-100 bg-rose-50/40 p-2.5 flex items-center justify-between gap-2">
                    <div>
                      <div className="text-xs font-black text-slate-900">{fl.studentName}</div>
                      <div className="text-[10.5px] text-slate-600">{fl.subjectName} · Score {fl.rawScore}</div>
                    </div>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-rose-100 text-rose-800 border border-rose-200">
                      {fl.rubricLevel} · {fl.status}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════════
          TAB 6: SUBJECT RANKINGS, IQR & Z-SCORE OUTLIERS
      ══════════════════════════════════════════════════════════════════════ */}
      {activeTab === 'rankings' && (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200/85 shadow-sm overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between bg-slate-50/60">
              <div>
                <h3 className="text-sm font-black text-slate-900">Ranked Subject Performance, IQR Spread &amp; National Comparison</h3>
                <p className="text-[11px] text-slate-500">Click any row to inspect candidate marks &amp; grade breakdown</p>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-[10px] font-black text-slate-500 uppercase">
                    <th className="px-3 py-2.5 text-center">#</th>
                    <th className="px-3 py-2.5 text-left">Subject &amp; Dept</th>
                    <th className="px-3 py-2.5 text-left">Teacher</th>
                    <th className="px-2 py-2.5 text-center">N</th>
                    <th className="px-2 py-2.5 text-center">Mean %</th>
                    <th className="px-2 py-2.5 text-center">Grade</th>
                    <th className="px-2 py-2.5 text-center">12-Pt</th>
                    <th className="px-2 py-2.5 text-center">DI (C+%)</th>
                    <th className="px-2 py-2.5 text-center">vs Nat</th>
                    <th className="px-2 py-2.5 text-center">Q1–Q3 (SD)</th>
                    <th className="px-2 py-2.5 text-center">OLS Slope</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {intel.subjectRows844.map((s, idx) => (
                    <tr
                      key={s.subjectId}
                      onClick={() => {
                        const all = GRADE_ORDER.flatMap((g) => s.cellStudents[g] || []);
                        openCellDrilldown(`${s.subjectName} — Ranked Cohort (${all.length})`, all, '#4f46e5');
                      }}
                      className="hover:bg-indigo-50/25 cursor-pointer"
                    >
                      <td className="px-3 py-2.5 text-center font-black">{idx < 3 ? ['🥇', '🥈', '🥉'][idx] : idx + 1}</td>
                      <td className="px-3 py-2.5">
                        <div className="font-bold text-slate-900">{s.subjectName}</div>
                        <div className="text-[10px] text-slate-400">{s.departmentName}</div>
                      </td>
                      <td className="px-3 py-2.5 text-slate-700">{s.teacherName}</td>
                      <td className="px-2 py-2.5 text-center font-bold tabular-nums">{s.entries}</td>
                      <td className="px-2 py-2.5 text-center font-black text-indigo-700 tabular-nums">{s.stats.mean.toFixed(1)}%</td>
                      <td className="px-2 py-2.5 text-center"><GradePill g={s.meanGrade} /></td>
                      <td className="px-2 py-2.5 text-center font-bold tabular-nums">{s.meanPoints12.toFixed(2)}</td>
                      <td className="px-2 py-2.5 text-center font-bold text-emerald-700 tabular-nums">{s.kuccpsRatePct}%</td>
                      <td className="px-2 py-2.5 text-center">
                        <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${s.vsNatAbove ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}>
                          {s.vsNatGap >= 0 ? '+' : ''}{s.vsNatGap}%
                        </span>
                      </td>
                      <td className="px-2 py-2.5 text-center text-[11px] tabular-nums text-slate-600">
                        {s.stats.q1.toFixed(0)}–{s.stats.q3.toFixed(0)}% (SD {s.stats.stdDev.toFixed(1)})
                      </td>
                      <td className="px-2 py-2.5 text-center">
                        <span className={`text-[11px] font-bold tabular-nums ${s.ols.slope >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
                          {s.ols.slope >= 0 ? '▲' : '▼'} {s.ols.slope.toFixed(2)}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Z-Score Outliers */}
          <div className="bg-white rounded-2xl border border-slate-200/85 shadow-sm p-4">
            <h3 className="text-sm font-black text-slate-900">Z-Score Variance Outliers (|z| ≥ 2.0 SD)</h3>
            <p className="text-[11px] text-slate-500 mb-3">
              Statistically unusual individual scores relative to subject mean and spread — click any card to inspect the student dossier.
            </p>
            {intel.zOutliers.length === 0 ? (
              <div className="text-xs text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl p-3 font-semibold">
                No extreme Z-score anomalies detected in the selected filter scope.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {intel.zOutliers.slice(0, 15).map((o, idx) => (
                  <button
                    key={`${o.studentId}-${o.subjectName}-${idx}`}
                    onClick={() => onSelectStudent(o.student)}
                    className="text-left rounded-xl border border-amber-200 bg-amber-50/40 hover:bg-amber-50 p-3 transition flex items-center justify-between gap-2"
                  >
                    <div>
                      <div className="text-xs font-black text-slate-900">{o.fullName}</div>
                      <div className="text-[10.5px] text-slate-600">{o.formName} {o.streamName} · {o.subjectName}</div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="text-xs font-black text-slate-900">{o.score}% ({o.gradeOrRubric})</div>
                      <div className="text-[10px] font-bold text-amber-700">z = {o.zScore}</div>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════════
          INTERACTIVE CELL / SUBJECT STUDENT DRILLDOWN MODAL (Matched Color UI)
      ══════════════════════════════════════════════════════════════════════ */}
      {drawerTitle && (
        <div className="fixed inset-0 z-50 bg-slate-900/55 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5">
          <div className="bg-white w-full max-w-4xl max-h-[88vh] rounded-2xl shadow-2xl border border-slate-200 flex flex-col overflow-hidden">
            {/* Compact Header with inline controls (zero blank top space) */}
            <div className="px-4 py-3 border-b border-slate-200 bg-gradient-to-r from-slate-50 via-indigo-50/70 to-white flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-2.5 h-8 rounded-full shrink-0" style={{ background: drawerAccent }} />
                <div className="min-w-0">
                  <h4 className="text-sm font-black text-slate-900 truncate">{drawerTitle}</h4>
                  <p className="text-[11px] text-slate-500">Click any student row to launch Student 360° Executive Dossier</p>
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <div className="relative">
                  <Search size={12} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    value={drawerSearch}
                    onChange={(e) => setDrawerSearch(e.target.value)}
                    placeholder="Filter student..."
                    className="pl-7 pr-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-indigo-400"
                  />
                </div>
                <button
                  onClick={exportDrawerCsv}
                  className="px-3 py-1.5 rounded-xl bg-white border border-indigo-200 text-indigo-700 hover:bg-indigo-50 text-xs font-bold inline-flex items-center gap-1"
                >
                  <Download size={12} />
                  <span>CSV</span>
                </button>
                <button
                  onClick={() => setDrawerTitle(null)}
                  className="p-1.5 rounded-xl bg-white border border-slate-200 text-slate-600 hover:bg-slate-100"
                >
                  <X size={15} />
                </button>
              </div>
            </div>

            <div className="overflow-auto flex-1">
              <table className="w-full text-xs">
                <thead className="sticky top-0 bg-slate-50 border-b border-slate-200 text-[10px] font-black text-slate-500 uppercase">
                  <tr>
                    <th className="px-3 py-2.5 text-left">#</th>
                    <th className="px-3 py-2.5 text-left">Adm No</th>
                    <th className="px-3 py-2.5 text-left">Student Name</th>
                    <th className="px-3 py-2.5 text-left">Class</th>
                    <th className="px-3 py-2.5 text-left">Exam</th>
                    <th className="px-3 py-2.5 text-center">Score %</th>
                    <th className="px-3 py-2.5 text-center">Grade/Rubric</th>
                    <th className="px-3 py-2.5 text-right">Dossier</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredDrawerStudents.map((st, idx) => (
                    <tr
                      key={`${st.studentId}-${st.examType}-${idx}`}
                      onClick={() => onSelectStudent(st.student)}
                      className="hover:bg-indigo-50/35 cursor-pointer"
                    >
                      <td className="px-3 py-2 text-slate-400 font-bold">{idx + 1}</td>
                      <td className="px-3 py-2 font-mono text-[11px] text-slate-600">{st.admNo}</td>
                      <td className="px-3 py-2 font-bold text-slate-900">{st.fullName}</td>
                      <td className="px-3 py-2 text-slate-600">{st.formName} {st.streamName}</td>
                      <td className="px-3 py-2 text-slate-500">{st.examType}</td>
                      <td className="px-3 py-2 text-center font-black text-indigo-700 tabular-nums">{st.score}%</td>
                      <td className="px-3 py-2 text-center">
                        {CBC_ORDER.includes(st.gradeOrRubric as CbcLevel) ? (
                          <RubricPill r={st.gradeOrRubric as CbcLevel} />
                        ) : (
                          <GradePill g={st.gradeOrRubric} />
                        )}
                      </td>
                      <td className="px-3 py-2 text-right">
                        <span className="inline-flex items-center gap-0.5 text-[11px] font-bold text-indigo-600">
                          Inspect <ChevronRight size={12} />
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Sub-Components for Ultra Cards & Matrices ──────────────────────────────

function Matrix844Card({
  intel,
  cellMode,
  onClickCell,
  onClickSubject,
}: {
  intel: HeatmapIntelligence;
  cellMode: CellDisplayMode;
  onClickCell: (sub: SubjectHeatmapRow844, grade: string) => void;
  onClickSubject: (sub: SubjectHeatmapRow844) => void;
}) {
  return (
    <div className="bg-white rounded-2xl border border-slate-200/85 shadow-sm overflow-hidden">
      <div className="px-4 py-3 border-b border-slate-100 bg-gradient-to-r from-indigo-50/60 via-white to-white flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-black text-slate-900">8-4-4 KNEC 12-Grade Subject × Grade Matrix</h3>
          <p className="text-[11px] text-slate-500">
            Color density proportional to cohort share · Dashed line marks KUCCPS Direct Cutoff (C+) · Click any cell to inspect students
          </p>
        </div>
        <span className="px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-800 border border-indigo-200 text-[10px] font-bold">
          {intel.subjectRows844.length} Subjects · {intel.marksCount.toLocaleString()} Marks
        </span>
      </div>

      {intel.subjectRows844.length === 0 ? (
        <EmptyStateBox message="No 8-4-4 marks match the active filters." />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-[10px] font-black text-slate-500 uppercase">
                <th className="px-3.5 py-2.5 text-left sticky left-0 bg-slate-50 z-10 min-w-[190px]">Subject &amp; Faculty</th>
                <th className="px-2 py-2.5 text-center">N</th>
                <th className="px-2 py-2.5 text-center">Mean</th>
                <th className="px-2 py-2.5 text-center">DI (C+%)</th>
                {GRADE_ORDER.map((g) => (
                  <th
                    key={g}
                    className={`px-1.5 py-2.5 text-center min-w-[44px] ${g === 'C+' ? 'border-r-2 border-dashed border-amber-400' : ''}`}
                    style={{ color: GRADE_PALETTE[g]?.color }}
                  >
                    {g}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {intel.subjectRows844.map((s) => (
                <tr key={s.subjectId} className="hover:bg-slate-50/70 transition group">
                  <td
                    onClick={() => onClickSubject(s)}
                    className="px-3.5 py-2.5 sticky left-0 bg-white group-hover:bg-indigo-50/30 z-10 cursor-pointer border-r border-slate-100"
                  >
                    <div className="font-black text-slate-900 text-xs flex items-center gap-1.5">
                      <span>{s.subjectName}</span>
                      {s.code && <span className="text-[9px] text-slate-400 font-semibold">{s.code}</span>}
                    </div>
                    <div className="text-[10px] text-slate-500 truncate max-w-[180px]">{s.teacherName} · {s.departmentName}</div>
                  </td>
                  <td className="px-2 py-2 text-center font-bold text-slate-700 tabular-nums">{s.entries}</td>
                  <td className="px-2 py-2 text-center whitespace-nowrap">
                    <span className="font-black text-slate-900 tabular-nums mr-1">{s.stats.mean.toFixed(1)}%</span>
                    <GradePill g={s.meanGrade} />
                  </td>
                  <td className="px-2 py-2 text-center font-black tabular-nums text-emerald-700">{s.kuccpsRatePct}%</td>
                  {GRADE_ORDER.map((g) => {
                    const count = s.gradeCounts[g] || 0;
                    const pct = s.entries > 0 ? Math.round((count / s.entries) * 100) : 0;
                    const intensity = s.entries > 0 ? count / s.entries : 0;
                    const hex = GRADE_PALETTE[g]?.color || '#4f46e5';
                    const alphaHex = Math.round(Math.max(0.14, Math.min(0.92, intensity * 1.65)) * 255).toString(16).padStart(2, '0');
                    const darkBg = count > 0 && intensity >= 0.24;
                    return (
                      <td
                        key={g}
                        onClick={() => onClickCell(s, g)}
                        title={`${s.subjectName} · Grade ${g}: ${count} (${pct}%)`}
                        className={`px-1 py-1.5 text-center ${count > 0 ? 'cursor-pointer' : ''} ${g === 'C+' ? 'border-r-2 border-dashed border-amber-400' : ''}`}
                      >
                        <div
                          className="rounded-lg py-1 px-1 transition-transform hover:scale-105 leading-tight"
                          style={{
                            background: count === 0 ? '#f8fafc' : `${hex}${alphaHex}`,
                            color: count === 0 ? '#cbd5e1' : darkBg ? '#ffffff' : hex,
                          }}
                        >
                          <div className="text-[11px] font-black tabular-nums">
                            {count === 0 ? '—' : cellMode === 'pct' ? `${pct}%` : count}
                          </div>
                          {count > 0 && cellMode === 'both' && (
                            <div className="text-[8.5px] font-bold opacity-85 tabular-nums">{pct}%</div>
                          )}
                        </div>
                      </td>
                    );
                  })}
                </tr>
              ))}
              {/* Totals Row */}
              <tr className="border-t-2 border-indigo-200 bg-indigo-50/75 font-black text-indigo-950">
                <td className="px-3.5 py-2.5 sticky left-0 bg-indigo-50 z-10 text-xs">SCHOOL AGGREGATE ({intel.subjectRows844.length} Subjects)</td>
                <td className="px-2 py-2.5 text-center tabular-nums">{intel.marksCount}</td>
                <td className="px-2 py-2.5 text-center tabular-nums">{intel.schoolStats844.mean.toFixed(1)}% ({intel.schoolMeanGrade844})</td>
                <td className="px-2 py-2.5 text-center text-emerald-700 tabular-nums">{intel.schoolKuccpsRatePct}%</td>
                {GRADE_ORDER.map((g) => {
                  const cnt = intel.overallGradeCounts[g] || 0;
                  const pct = intel.marksCount > 0 ? Math.round((cnt / intel.marksCount) * 100) : 0;
                  return (
                    <td key={g} className={`px-1 py-2 text-center tabular-nums ${g === 'C+' ? 'border-r-2 border-dashed border-amber-400' : ''}`}>
                      <div className="text-[11px]">{cnt}</div>
                      <div className="text-[8.5px] text-indigo-600">{pct}%</div>
                    </td>
                  );
                })}
              </tr>
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function MatrixCbcCard({
  intel,
  cellMode,
  onClickCell,
  onClickArea,
}: {
  intel: HeatmapIntelligence;
  cellMode: CellDisplayMode;
  onClickCell: (area: CbcSubjectHeatmapRow, lv: CbcLevel) => void;
  onClickArea: (area: CbcSubjectHeatmapRow) => void;
}) {
  return (
    <div className="bg-white rounded-2xl border border-cyan-200/85 shadow-sm overflow-hidden">
      <div className="px-4 py-3 border-b border-cyan-100 bg-gradient-to-r from-cyan-50/65 via-white to-white flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-black text-slate-900">Kenya MoE CBC Learning Area × Rubric Heatmap (EE / ME / AE / BE)</h3>
          <p className="text-[11px] text-slate-500">
            {intel.cbc.isMappedFromNumeric
              ? 'Projected CBC rubrics from numeric assessment scores (EE ≥80%, ME 60–79%, AE 40–59%, BE <40%)'
              : 'Direct Kenya MoE rubric levels from cbc_mark_scores & cbc_assessments'}
          </p>
        </div>
        <span className="px-2.5 py-1 rounded-full bg-cyan-50 text-cyan-800 border border-cyan-200 text-[10px] font-bold">
          Mastery (EE+ME): {intel.cbc.masteryPct}% · Index {intel.cbc.weightedIndex}/4.0
        </span>
      </div>

      {intel.cbc.subjectRows.length === 0 ? (
        <EmptyStateBox message="No CBC or score-mapped assessments available in the selected filter scope." />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-[10px] font-black text-slate-500 uppercase">
                <th className="px-3.5 py-2.5 text-left sticky left-0 bg-slate-50 z-10 min-w-[200px]">Learning Area / Subject</th>
                <th className="px-2 py-2.5 text-center">Assessed</th>
                <th className="px-2 py-2.5 text-center">Mean %</th>
                <th className="px-2 py-2.5 text-center">CBC Index</th>
                <th className="px-2 py-2.5 text-center">EE+ME %</th>
                {CBC_ORDER.map((lv) => (
                  <th key={lv} className="px-2 py-2.5 text-center min-w-[76px]" style={{ color: CBC_META[lv].color }}>
                    {lv} ({CBC_META[lv].range})
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {intel.cbc.subjectRows.map((a) => (
                <tr key={a.key} className="hover:bg-cyan-50/20 transition group">
                  <td
                    onClick={() => onClickArea(a)}
                    className="px-3.5 py-2.5 sticky left-0 bg-white group-hover:bg-cyan-50/30 z-10 cursor-pointer border-r border-slate-100"
                  >
                    <div className="font-black text-slate-900">{a.name}</div>
                    <div className="text-[10px] text-slate-500">{a.teacherName} · {a.strandsCount} strands</div>
                  </td>
                  <td className="px-2 py-2 text-center font-bold tabular-nums">{a.entries}</td>
                  <td className="px-2 py-2 text-center font-black tabular-nums">{a.meanScore}% <RubricPill r={a.dominantRubric} /></td>
                  <td className="px-2 py-2 text-center font-black text-cyan-700 tabular-nums">{a.weightedIndex.toFixed(2)}</td>
                  <td className="px-2 py-2 text-center font-black text-emerald-700 tabular-nums">{a.masteryPct}%</td>
                  {CBC_ORDER.map((lv) => {
                    const cnt = a.rubricCounts[lv] || 0;
                    const pct = a.entries > 0 ? Math.round((cnt / a.entries) * 100) : 0;
                    const intensity = a.entries > 0 ? cnt / a.entries : 0;
                    const hex = CBC_META[lv].color;
                    const alphaHex = Math.round(Math.max(0.14, Math.min(0.92, intensity * 1.45)) * 255).toString(16).padStart(2, '0');
                    const darkBg = cnt > 0 && intensity >= 0.3;
                    return (
                      <td key={lv} onClick={() => onClickCell(a, lv)} className={`px-1.5 py-1.5 text-center ${cnt > 0 ? 'cursor-pointer' : ''}`}>
                        <div
                          className="rounded-lg py-1.5 px-2 transition-transform hover:scale-105 leading-tight"
                          style={{
                            background: cnt === 0 ? '#f8fafc' : `${hex}${alphaHex}`,
                            color: cnt === 0 ? '#cbd5e1' : darkBg ? '#ffffff' : hex,
                          }}
                        >
                          <div className="text-xs font-black tabular-nums">{cnt === 0 ? '—' : cellMode === 'pct' ? `${pct}%` : cnt}</div>
                          {cnt > 0 && cellMode === 'both' && <div className="text-[9px] font-bold opacity-85 tabular-nums">{pct}%</div>}
                        </div>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function SubjectUltraCard844({ s, onInspect }: { s: SubjectHeatmapRow844; onInspect: () => void }) {
  const accent =
    s.stats.mean >= 70 ? '#059669' : s.stats.mean >= 55 ? '#4f46e5' : s.stats.mean >= 45 ? '#d97706' : '#e11d48';
  const grad =
    s.stats.mean >= 70
      ? 'linear-gradient(135deg, #059669, #34d399)'
      : s.stats.mean >= 55
      ? 'linear-gradient(135deg, #4f46e5, #818cf8)'
      : s.stats.mean >= 45
      ? 'linear-gradient(135deg, #d97706, #fbbf24)'
      : 'linear-gradient(135deg, #e11d48, #fb7185)';

  return (
    <div
      onClick={onInspect}
      className="group relative overflow-hidden rounded-2xl bg-white border border-slate-200/85 p-4 shadow-sm hover:shadow-lg hover:-translate-y-0.5 transition-all cursor-pointer"
    >
      <div className="absolute top-0 left-0 right-0 h-[3.5px]" style={{ background: grad }} />
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">{s.departmentName}</span>
            {s.zOutliersCount > 0 && (
              <span className="px-1.5 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200 text-[9px] font-bold">
                {s.zOutliersCount} Z-flag
              </span>
            )}
          </div>
          <h4 className="text-sm font-black text-slate-900 truncate mt-0.5">{s.subjectName}</h4>
          <p className="text-[11px] text-slate-500 truncate">{s.teacherName} · {s.entries} scripts</p>
        </div>
        <div className="text-right shrink-0">
          <GradePill g={s.meanGrade} />
          <div className={`text-[10px] font-bold mt-1 tabular-nums ${s.ols.slope >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
            {s.ols.slope >= 0 ? '▲' : '▼'} {s.ols.slope.toFixed(2)} OLS
          </div>
        </div>
      </div>

      <div className="mt-3 flex items-baseline justify-between">
        <div>
          <span className="text-2xl font-black text-slate-900 tabular-nums">{s.stats.mean.toFixed(1)}%</span>
          <span className="text-[11px] text-slate-500 ml-1.5">({s.meanPoints12.toFixed(1)} pts)</span>
        </div>
        <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold border ${
          s.vsNatAbove ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-rose-50 text-rose-700 border-rose-200'
        }`}>
          {s.vsNatGap >= 0 ? '+' : ''}{s.vsNatGap}% vs Nat
        </span>
      </div>

      {/* 12-Grade DNA Proportional Bar */}
      <div className="mt-2.5 h-2 rounded-full overflow-hidden flex bg-slate-100">
        {GRADE_ORDER.map((g) => {
          const w = s.entries > 0 ? ((s.gradeCounts[g] || 0) / s.entries) * 100 : 0;
          if (w <= 0) return null;
          return <div key={g} title={`${g}: ${s.gradeCounts[g]}`} style={{ width: `${w}%`, background: GRADE_PALETTE[g]?.color }} />;
        })}
      </div>

      <div className="grid grid-cols-4 gap-1.5 mt-2.5 text-center text-[10px] bg-slate-50 rounded-xl p-2 border border-slate-100">
        <div><div className="text-slate-400">Pass≥50</div><div className="font-black text-slate-800">{s.kuccpsRatePct}%</div></div>
        <div><div className="text-slate-400">Med</div><div className="font-black text-slate-800">{s.stats.median.toFixed(0)}%</div></div>
        <div><div className="text-slate-400">Q1–Q3</div><div className="font-black text-slate-800">{s.stats.q1.toFixed(0)}–{s.stats.q3.toFixed(0)}</div></div>
        <div><div className="text-slate-400">SD</div><div className="font-black text-slate-800">{s.stats.stdDev.toFixed(1)}</div></div>
      </div>

      <SvgSparkline data={s.examSeriesSpark} color={accent} idSuffix={`sub-${s.subjectId}`} />
    </div>
  );
}

function CbcAreaUltraCard({ a, onInspect }: { a: CbcSubjectHeatmapRow; onInspect: () => void }) {
  const accent = a.masteryPct >= 75 ? '#059669' : a.masteryPct >= 55 ? '#0891b2' : a.masteryPct >= 40 ? '#d97706' : '#e11d48';
  return (
    <div
      onClick={onInspect}
      className="group relative overflow-hidden rounded-2xl bg-white border border-slate-200/85 p-4 shadow-sm hover:shadow-lg hover:-translate-y-0.5 transition-all cursor-pointer"
    >
      <div className="absolute top-0 left-0 right-0 h-[3.5px]" style={{ background: accent }} />
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <span className="text-[10px] font-bold uppercase tracking-wider text-cyan-700">
            {a.isNativeCbc ? 'CBC Learning Area' : 'Score-Mapped CBC'}
          </span>
          <h4 className="text-sm font-black text-slate-900 truncate">{a.name}</h4>
          <p className="text-[11px] text-slate-500 truncate">{a.teacherName} · {a.entries} assessments</p>
        </div>
        <RubricPill r={a.dominantRubric} />
      </div>

      <div className="mt-3 flex items-baseline justify-between">
        <div>
          <span className="text-2xl font-black text-slate-900 tabular-nums">{a.masteryPct}%</span>
          <span className="text-[11px] text-slate-500 ml-1">EE+ME Mastery</span>
        </div>
        <span className="text-xs font-black text-cyan-700">{a.weightedIndex.toFixed(2)} / 4.0</span>
      </div>

      {/* 4-Band CBC Proportional Bar */}
      <div className="mt-2.5 h-2.5 rounded-full overflow-hidden flex bg-slate-100">
        {CBC_ORDER.map((lv) => {
          const w = a.entries > 0 ? (a.rubricCounts[lv] / a.entries) * 100 : 0;
          if (w <= 0) return null;
          return <div key={lv} title={`${lv}: ${a.rubricCounts[lv]}`} style={{ width: `${w}%`, background: CBC_META[lv].color }} />;
        })}
      </div>

      <div className="grid grid-cols-4 gap-1 mt-2.5 text-center text-[10px] font-bold">
        <div className="rounded-lg py-1 bg-emerald-50 text-emerald-700">EE {a.rubricCounts.EE}</div>
        <div className="rounded-lg py-1 bg-blue-50 text-blue-700">ME {a.rubricCounts.ME}</div>
        <div className="rounded-lg py-1 bg-amber-50 text-amber-700">AE {a.rubricCounts.AE}</div>
        <div className="rounded-lg py-1 bg-rose-50 text-rose-700">BE {a.rubricCounts.BE}</div>
      </div>

      <SvgSparkline data={a.spark} color={accent} idSuffix={`cbc-${a.key}`} />
    </div>
  );
}

function EmptyStateBox({ message }: { message: string }) {
  return (
    <div className="py-14 text-center px-4">
      <div className="w-11 h-11 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-2.5">
        <Grid size={20} />
      </div>
      <p className="text-sm font-bold text-slate-700">{message}</p>
      <p className="text-xs text-slate-400 mt-1">Adjust Term, Exam Series, Form/Grade, or Stream filters above</p>
    </div>
  );
}
