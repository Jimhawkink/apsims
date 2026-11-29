'use client';

import React, { useMemo, useState } from 'react';
import { Bar, Line, Radar, Doughnut } from 'react-chartjs-2';
import {
  Award,
  TrendingUp,
  Target,
  Users,
  CheckCircle2,
  AlertTriangle,
  Compass,
  BarChart3,
  Layers,
  Sigma,
  ShieldAlert,
  Sparkles,
  BookOpen,
  Search,
  Download,
  ChevronRight,
  ChevronLeft,
  X,
  GraduationCap,
} from 'lucide-react';
import { GRADE_ORDER } from '@/lib/knec-grading';
import { GRADE_PALETTE } from '@/components/exams/principal-report/types';
import { UltraMetricCard } from '@/components/exams/grade-heatmap/GradeHeatmapUI';
import {
  CandidateBand,
  NationalReadinessIntelligence,
  ReadinessTier,
  SubjectReadinessRow,
} from './ReadinessEngine';

export type ReadinessTabId = 'overview' | 'subjects' | 'candidates' | 'charts' | 'cbc' | 'streams';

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

function TierPill({ tier }: { tier: ReadinessTier }) {
  const cls =
    tier === 'Ready'
      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
      : tier === 'Approaching'
      ? 'bg-amber-50 text-amber-700 border-amber-200'
      : 'bg-rose-50 text-rose-700 border-rose-200';
  return <span className={`px-2 py-0.5 rounded-full border text-[10px] font-bold ${cls}`}>{tier}</span>;
}

function BandPill({ band }: { band: CandidateBand }) {
  const cls =
    band === 'University Direct'
      ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
      : band === 'Borderline Push'
      ? 'bg-amber-100 text-amber-800 border-amber-300'
      : band === 'Diploma / TVET'
      ? 'bg-sky-100 text-sky-800 border-sky-300'
      : 'bg-rose-100 text-rose-800 border-rose-300';
  return <span className={`px-2 py-0.5 rounded-full border text-[10px] font-bold whitespace-nowrap ${cls}`}>{band}</span>;
}

export function NationalReadinessSuite({
  intel,
  activeTab,
  setActiveTab,
  onSelectStudent,
  onInspectTable,
}: {
  intel: NationalReadinessIntelligence;
  activeTab: ReadinessTabId;
  setActiveTab: (t: ReadinessTabId) => void;
  onSelectStudent: (stu: any) => void;
  onInspectTable: (table: string) => void;
}) {
  const [candBandFilter, setCandBandFilter] = useState<'ALL' | CandidateBand>('ALL');
  const [candSearch, setCandSearch] = useState('');
  const [candPage, setCandPage] = useState(0);
  const [drillSubject, setDrillSubject] = useState<SubjectReadinessRow | null>(null);
  const [drillSearch, setDrillSearch] = useState('');

  // 8-Card Ultra Readiness Telemetry Deck
  const ultraKpis = useMemo(
    () => [
      {
        id: 'nr-overall',
        label: 'National Readiness Index',
        value: `${intel.overallReadiness}%`,
        sub: `${intel.overallTier} tier across ${intel.totalSubjects} subjects`,
        accentHex: intel.overallReadiness >= 70 ? '#059669' : intel.overallReadiness >= 48 ? '#d97706' : '#e11d48',
        gradientCss:
          intel.overallReadiness >= 70
            ? 'linear-gradient(135deg, #059669, #34d399)'
            : intel.overallReadiness >= 48
            ? 'linear-gradient(135deg, #d97706, #fbbf24)'
            : 'linear-gradient(135deg, #e11d48, #fb7185)',
        icon: <Award size={18} />,
        trendText: intel.overallTier,
        trendUp: intel.overallReadiness >= 60,
        progress: intel.overallReadiness,
      },
      {
        id: 'nr-weighted',
        label: 'CAT-Weighted Mean & Grade',
        value: `${intel.weightedSchoolAvg}% (${intel.meanGrade})`,
        sub: `${intel.meanPoints12.toFixed(2)} / 12 pts · ${intel.activeMarksCount.toLocaleString()} scripts`,
        accentHex: '#4f46e5',
        gradientCss: 'linear-gradient(135deg, #4f46e5, #818cf8)',
        icon: <BookOpen size={18} />,
        trendText: `${intel.totalCandidatesAnalyzed} cands`,
        trendUp: intel.weightedSchoolAvg >= 50,
        sparkData: intel.seriesTrajectory.actualMeans,
      },
      {
        id: 'nr-kuccps',
        label: 'KUCCPS C+ Direct Ready',
        value: `${intel.kuccpsFunnel.universityDirect} (${intel.kuccpsFunnel.universityRatePct}%)`,
        sub: `Best-7 ≥ 46 pts direct degree track`,
        accentHex: '#10b981',
        gradientCss: 'linear-gradient(135deg, #059669, #10b981)',
        icon: <GraduationCap size={18} />,
        trendText: 'University Track',
        trendUp: intel.kuccpsFunnel.universityRatePct >= 40,
        progress: Math.round(intel.kuccpsFunnel.universityRatePct),
      },
      {
        id: 'nr-borderline',
        label: 'Borderline C / Push Cohort',
        value: `${intel.kuccpsFunnel.borderlinePush} learners`,
        sub: '38–45 pts · +1 to +8 pts from KUCCPS C+',
        accentHex: '#d97706',
        gradientCss: 'linear-gradient(135deg, #d97706, #fbbf24)',
        icon: <Target size={18} />,
        trendText: 'High ROI Push',
        trendUp: true,
        sparkData: [
          intel.kuccpsFunnel.criticalIntervention,
          intel.kuccpsFunnel.diplomaTvet,
          intel.kuccpsFunnel.borderlinePush,
          intel.kuccpsFunnel.universityDirect,
        ],
      },
      {
        id: 'nr-above-nat',
        label: 'Above KNEC National Benchmark',
        value: `${intel.aboveNationalCount} / ${intel.totalSubjects}`,
        sub: `${intel.belowNationalCount} subjects trailing national mean`,
        accentHex: '#0891b2',
        gradientCss: 'linear-gradient(135deg, #0891b2, #22d3ee)',
        icon: <TrendingUp size={18} />,
        trendText: `${intel.totalSubjects ? Math.round((intel.aboveNationalCount / intel.totalSubjects) * 100) : 0}% Beating Nat`,
        trendUp: intel.aboveNationalCount >= intel.belowNationalCount,
        progress: intel.totalSubjects ? Math.round((intel.aboveNationalCount / intel.totalSubjects) * 100) : 0,
      },
      {
        id: 'nr-ols',
        label: 'OLS Forecast Trajectory',
        value: `${intel.seriesTrajectory.forecastPoint}%`,
        sub: `Slope ${intel.seriesTrajectory.regression.slope >= 0 ? '+' : ''}${intel.seriesTrajectory.regression.slope.toFixed(2)} pts · R²=${intel.seriesTrajectory.regression.r2.toFixed(2)}`,
        accentHex: '#7c3aed',
        gradientCss: 'linear-gradient(135deg, #7c3aed, #c084fc)',
        icon: <Sigma size={18} />,
        trendText: intel.seriesTrajectory.regression.trendLabel,
        trendUp: intel.seriesTrajectory.regression.slope >= 0,
        sparkData: intel.seriesTrajectory.actualMeans,
      },
      {
        id: 'nr-compulsory',
        label: 'Compulsory Core Gate',
        value: `${intel.kuccpsFunnel.compulsoryGatePct}%`,
        sub: 'Clearing ≥ 2 of Math, English & Kiswahili',
        accentHex: '#0284c7',
        gradientCss: 'linear-gradient(135deg, #0284c7, #38bdf8)',
        icon: <CheckCircle2 size={18} />,
        trendText: 'Core Cluster',
        trendUp: intel.kuccpsFunnel.compulsoryGatePct >= 50,
        progress: Math.round(intel.kuccpsFunnel.compulsoryGatePct),
      },
      {
        id: 'nr-cbc',
        label: 'MoE CBC, KPSEA & SBA',
        value: `${intel.cbc.masteryPct}% EE+ME`,
        sub: `${intel.cbc.kpseaCount} KPSEA · ${intel.cbc.jssLearners} JSS · ${intel.cbc.sbaScoresCount} SBA`,
        accentHex: '#14b8a6',
        gradientCss: 'linear-gradient(135deg, #0d9488, #2dd4bf)',
        icon: <Compass size={18} />,
        trendText: `Idx ${intel.cbc.weightedIndex}/4`,
        trendUp: intel.cbc.masteryPct >= 60,
        sparkData: [
          intel.cbc.rubricCounts.BE,
          intel.cbc.rubricCounts.AE,
          intel.cbc.rubricCounts.ME,
          intel.cbc.rubricCounts.EE,
        ],
      },
    ],
    [intel]
  );

  // Filtered candidate list + pagination
  const filteredCandidates = useMemo(() => {
    const q = candSearch.trim().toLowerCase();
    return intel.candidateReadiness.filter((c) => {
      if (candBandFilter !== 'ALL' && c.band !== candBandFilter) return false;
      if (!q) return true;
      return (
        c.fullName.toLowerCase().includes(q) ||
        c.admNo.toLowerCase().includes(q) ||
        c.formName.toLowerCase().includes(q) ||
        c.streamName.toLowerCase().includes(q)
      );
    });
  }, [intel.candidateReadiness, candBandFilter, candSearch]);

  const PAGE_SIZE = 15;
  const totalPages = Math.max(1, Math.ceil(filteredCandidates.length / PAGE_SIZE));
  const pagedCandidates = filteredCandidates.slice(candPage * PAGE_SIZE, (candPage + 1) * PAGE_SIZE);

  // Charts Data
  const subjectNatChart = useMemo(() => {
    const top14 = intel.subjectReadiness.slice(0, 14);
    return {
      labels: top14.map((s) => s.subjectName),
      datasets: [
        {
          label: 'School Weighted Mean %',
          data: top14.map((s) => s.weightedMean),
          backgroundColor: '#059669',
          borderRadius: 5,
        },
        {
          label: 'KNEC National Benchmark %',
          data: top14.map((s) => s.nationalMean),
          backgroundColor: '#94a3b8',
          borderRadius: 5,
        },
      ],
    };
  }, [intel.subjectReadiness]);

  const olsForecastChart = useMemo(() => {
    const t = intel.seriesTrajectory;
    return {
      labels: [...t.labels, t.nextLabel],
      datasets: [
        {
          label: 'Exam Series Mean %',
          data: [...t.actualMeans, null],
          borderColor: '#059669',
          backgroundColor: 'rgba(5,150,105,0.14)',
          borderWidth: 3,
          pointRadius: 5,
          tension: 0.25,
          fill: true,
        },
        {
          label: `OLS Projection (${t.regression.equation})`,
          data: [...t.regressionLine, t.forecastPoint],
          borderColor: '#4f46e5',
          borderDash: [6, 5],
          borderWidth: 2.5,
          pointRadius: 4,
        },
      ],
    };
  }, [intel.seriesTrajectory]);

  const historyChart = useMemo(() => {
    const rows = intel.kcseHistoryTrend;
    return {
      labels: rows.map((r) => String(r.year)),
      datasets: [
        {
          label: 'School KCSE Mean Points (12-Pt)',
          data: rows.map((r) => r.meanPoints),
          borderColor: '#4f46e5',
          backgroundColor: 'rgba(79,70,229,0.15)',
          borderWidth: 3,
          tension: 0.25,
          fill: true,
        },
        {
          label: 'National Mean Benchmark',
          data: rows.map((r) => r.nationalMean || null),
          borderColor: '#d97706',
          borderDash: [5, 4],
          borderWidth: 2,
        },
      ],
    };
  }, [intel.kcseHistoryTrend]);

  const competencyRadar = useMemo(() => ({
    labels: intel.cbc.coreCompetencies.map((c) => c.name.split('&')[0].trim()),
    datasets: [
      {
        label: 'Attained Mastery %',
        data: intel.cbc.coreCompetencies.map((c) => c.score),
        backgroundColor: 'rgba(8,145,178,0.22)',
        borderColor: '#0891b2',
        borderWidth: 2.5,
      },
      {
        label: 'MoE 80% Benchmark',
        data: intel.cbc.coreCompetencies.map((c) => c.target),
        backgroundColor: 'rgba(5,150,105,0.06)',
        borderColor: '#059669',
        borderDash: [4, 4],
        borderWidth: 1.5,
      },
    ],
  }), [intel.cbc.coreCompetencies]);

  const cbcDonut = useMemo(() => ({
    labels: ['EE (Exceeds)', 'ME (Meets)', 'AE (Approaches)', 'BE (Below)'],
    datasets: [
      {
        data: [
          intel.cbc.rubricCounts.EE,
          intel.cbc.rubricCounts.ME,
          intel.cbc.rubricCounts.AE,
          intel.cbc.rubricCounts.BE,
        ],
        backgroundColor: ['#059669', '#2563EB', '#D97706', '#E11D48'],
        borderWidth: 2,
        borderColor: '#ffffff',
      },
    ],
  }), [intel.cbc.rubricCounts]);

  const filteredDrillCandidates = useMemo(() => {
    if (!drillSubject) return [];
    const q = drillSearch.trim().toLowerCase();
    if (!q) return drillSubject.candidates;
    return drillSubject.candidates.filter(
      (c) =>
        c.fullName.toLowerCase().includes(q) ||
        c.admNo.toLowerCase().includes(q) ||
        c.streamName.toLowerCase().includes(q)
    );
  }, [drillSubject, drillSearch]);

  const exportDrillCsv = () => {
    if (!drillSubject) return;
    const headers = ['Adm No', 'Student', 'Form', 'Stream', 'Weighted %', 'Grade', 'Gap vs National'];
    const rows = filteredDrillCandidates.map((c) => [
      c.admNo, c.fullName, c.formName, c.streamName, c.weightedScore, c.grade, c.gapFromNat,
    ]);
    const csv = '\uFEFF' + [headers, ...rows].map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\r\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
    a.download = `${drillSubject.subjectName.replace(/\s+/g, '_')}_Readiness.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  return (
    <div className="space-y-4">
      {/* ══════════════════════════════════════════════════════════════════════
          1. 8-CARD LATEST ULTRA READINESS TELEMETRY DECK
      ══════════════════════════════════════════════════════════════════════ */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {ultraKpis.map((spec) => (
          <UltraMetricCard key={spec.id} spec={spec} />
        ))}
      </div>

      {/* ══════════════════════════════════════════════════════════════════════
          2. MULTI-LENS COMMAND TABS
      ══════════════════════════════════════════════════════════════════════ */}
      <div className="flex flex-wrap items-center gap-1.5 bg-white p-1.5 rounded-2xl border border-slate-200/85 shadow-xs">
        {[
          { id: 'overview', label: '7-Pillar Readiness & Funnel', badge: `${intel.overallReadiness}%`, icon: <Award size={14} /> },
          { id: 'subjects', label: 'Subject Ultra Cards', badge: intel.totalSubjects, icon: <BookOpen size={14} /> },
          { id: 'candidates', label: 'Candidate KCSE & KUCCPS', badge: intel.totalCandidatesAnalyzed, icon: <GraduationCap size={14} /> },
          { id: 'charts', label: 'Benchmarks, OLS & History', badge: `${intel.kcseHistoryTrend.length} Yrs`, icon: <BarChart3 size={14} /> },
          { id: 'cbc', label: 'CBC, KPSEA & KJSEA', badge: `${intel.cbc.masteryPct}%`, icon: <Compass size={14} /> },
          { id: 'streams', label: 'Streams & Targets Audit', badge: `${intel.streamReadiness.length} Streams`, icon: <Layers size={14} /> },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setActiveTab(t.id as ReadinessTabId)}
            className={`px-3 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition-all ${
              activeTab === t.id
                ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-sm'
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
          TAB 1: 7-PILLAR INSTITUTIONAL AUDIT, FUNNEL & STRATEGY FEED
      ══════════════════════════════════════════════════════════════════════ */}
      {activeTab === 'overview' && (
        <div className="space-y-4">
          {/* Master Readiness Gauge */}
          <div className="bg-white rounded-2xl border border-slate-200/85 shadow-sm p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div>
                <h3 className="text-sm font-black text-slate-900">Institutional National Examination Readiness Meter</h3>
                <p className="text-[11px] text-slate-500">Composite of CAT-weighted mean, KUCCPS C+ pass rate, national benchmark parity, and distinction excellence</p>
              </div>
              <TierPill tier={intel.overallTier} />
            </div>
            <div className="flex items-center gap-4">
              <div className="flex-1 h-4 bg-slate-100 rounded-full overflow-hidden p-0.5 border border-slate-200">
                <div
                  className="h-full rounded-full transition-all duration-700"
                  style={{
                    width: `${intel.overallReadiness}%`,
                    background: 'linear-gradient(90deg, #e11d48 0%, #d97706 48%, #059669 100%)',
                  }}
                />
              </div>
              <div className="text-2xl font-black tabular-nums text-slate-900">{intel.overallReadiness}%</div>
            </div>
            <div className="flex justify-between text-[10px] font-semibold text-slate-400 mt-1.5">
              <span>0% — Intensive Recovery</span>
              <span>48% — Approaching Readiness</span>
              <span>70%+ — National Competition Ready</span>
            </div>
          </div>

          {/* 4-Tier KUCCPS Readiness Funnel Ultra Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {[
              { label: 'University Direct (≥C+ / 46+)', val: intel.kuccpsFunnel.universityDirect, pct: Math.round((intel.kuccpsFunnel.universityDirect / (intel.totalCandidatesAnalyzed || 1)) * 100), hex: '#059669', sub: 'Degree qualified right now' },
              { label: 'Borderline Push (38–45 pts)', val: intel.kuccpsFunnel.borderlinePush, pct: Math.round((intel.kuccpsFunnel.borderlinePush / (intel.totalCandidatesAnalyzed || 1)) * 100), hex: '#d97706', sub: 'Closest to C+ university cutoff' },
              { label: 'Diploma / TVET (27–37 pts)', val: intel.kuccpsFunnel.diplomaTvet, pct: Math.round((intel.kuccpsFunnel.diplomaTvet / (intel.totalCandidatesAnalyzed || 1)) * 100), hex: '#0284c7', sub: 'KMTC & National Polytechnics' },
              { label: 'Critical Support (<27 pts)', val: intel.kuccpsFunnel.criticalIntervention, pct: Math.round((intel.kuccpsFunnel.criticalIntervention / (intel.totalCandidatesAnalyzed || 1)) * 100), hex: '#e11d48', sub: 'Remedial mentoring needed' },
            ].map((b) => (
              <div key={b.label} className="relative overflow-hidden rounded-2xl bg-white border border-slate-200/85 p-4 shadow-sm">
                <div className="absolute top-0 left-0 right-0 h-[3.5px]" style={{ background: b.hex }} />
                <div className="text-[10px] font-bold uppercase text-slate-500 truncate">{b.label}</div>
                <div className="flex items-baseline justify-between mt-1">
                  <span className="text-2xl font-black text-slate-900 tabular-nums">{b.val}</span>
                  <span className="text-xs font-black tabular-nums" style={{ color: b.hex }}>{b.pct}%</span>
                </div>
                <div className="text-[11px] text-slate-500 mt-0.5 truncate">{b.sub}</div>
                <div className="mt-2 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                  <div className="h-full rounded-full" style={{ width: `${b.pct}%`, background: b.hex }} />
                </div>
              </div>
            ))}
          </div>

          {/* 7-Pillar KNEC / MoE Institutional Readiness Checklist */}
          <div className="bg-white rounded-2xl border border-slate-200/85 shadow-sm p-4">
            <h3 className="text-sm font-black text-slate-900 mb-3">7-Pillar KNEC &amp; Kenya MoE Institutional Readiness Audit</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
              {intel.pillars.map((p) => {
                const hex = p.status === 'Ready' ? '#059669' : p.status === 'Approaching' ? '#d97706' : '#e11d48';
                return (
                  <div key={p.id} className="rounded-xl border border-slate-200 bg-slate-50/40 p-3 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-black text-slate-800">{p.title}</span>
                        <TierPill tier={p.status} />
                      </div>
                      <div className="text-sm font-black tabular-nums mt-1.5" style={{ color: hex }}>{p.metric}</div>
                      <p className="text-[10.5px] text-slate-500 mt-0.5">{p.detail}</p>
                    </div>
                    <div className="mt-2.5 h-1.5 bg-slate-200 rounded-full overflow-hidden">
                      <div className="h-full rounded-full" style={{ width: `${p.scorePct}%`, background: hex }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Strategic Action Feed */}
          {intel.strategicInsights.length > 0 && (
            <div className="bg-white rounded-2xl border border-slate-200/85 shadow-sm p-4">
              <h3 className="text-sm font-black text-slate-900 mb-3 flex items-center gap-1.5">
                <Sparkles size={15} className="text-amber-500" />
                <span>Strategic Intervention Briefings</span>
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {intel.strategicInsights.map((sig, i) => {
                  const style =
                    sig.priority === 'critical'
                      ? 'border-rose-200 bg-rose-50/50'
                      : sig.priority === 'high'
                      ? 'border-amber-200 bg-amber-50/50'
                      : sig.priority === 'positive'
                      ? 'border-emerald-200 bg-emerald-50/50'
                      : 'border-indigo-200 bg-indigo-50/50';
                  return (
                    <div key={i} className={`rounded-xl border p-3.5 ${style}`}>
                      <div className="text-[10px] font-black uppercase tracking-wider text-slate-500">{sig.domain}</div>
                      <div className="text-xs font-black text-slate-900 mt-0.5">{sig.title}</div>
                      <p className="text-[11px] text-slate-600 mt-1">{sig.detail}</p>
                      <div className="text-[10.5px] font-bold text-slate-800 mt-2 pt-2 border-t border-black/5">Action: {sig.impact}</div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════════
          TAB 2: SUBJECT READINESS ULTRA CARDS DECK
      ══════════════════════════════════════════════════════════════════════ */}
      {activeTab === 'subjects' && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
          {intel.subjectReadiness.map((s) => {
            const hex = s.tier === 'Ready' ? '#059669' : s.tier === 'Approaching' ? '#d97706' : '#e11d48';
            return (
              <div
                key={s.subjectId}
                onClick={() => { setDrillSubject(s); setDrillSearch(''); }}
                className="group relative overflow-hidden rounded-2xl bg-white border border-slate-200/85 p-4 shadow-sm hover:shadow-lg hover:-translate-y-0.5 transition-all cursor-pointer"
              >
                <div className="absolute top-0 left-0 right-0 h-[3.5px]" style={{ background: hex }} />
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="text-[10px] font-bold uppercase text-slate-400">{s.departmentName}</span>
                      <TierPill tier={s.tier} />
                    </div>
                    <h4 className="text-sm font-black text-slate-900 truncate mt-0.5">{s.subjectName}</h4>
                    <p className="text-[11px] text-slate-500 truncate">{s.teacherName} · {s.count} candidates</p>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-xl font-black tabular-nums" style={{ color: hex }}>{s.readinessScore}%</div>
                    <GradePill g={s.grade} />
                  </div>
                </div>

                {/* School vs National Comparison Bars */}
                <div className="mt-3 space-y-1.5 bg-slate-50 rounded-xl p-2.5 border border-slate-100">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-semibold text-slate-600">School CAT-Weighted: <strong>{s.weightedMean}%</strong></span>
                    <span className={`font-black ${s.natAbove ? 'text-emerald-700' : 'text-rose-700'}`}>
                      {s.natGap >= 0 ? '+' : ''}{s.natGap}% vs Nat
                    </span>
                  </div>
                  <div className="h-2 bg-white rounded-full overflow-hidden border border-slate-200">
                    <div className="h-full rounded-full" style={{ width: `${s.weightedMean}%`, background: '#4f46e5' }} />
                  </div>
                  <div className="flex items-center justify-between text-[10px] text-slate-500">
                    <span>KNEC National Avg: {s.nationalMean}%</span>
                    <span>Syllabus: {s.syllabusPct}%</span>
                  </div>
                  <div className="h-1.5 bg-white rounded-full overflow-hidden border border-slate-200">
                    <div className="h-full rounded-full bg-slate-400" style={{ width: `${s.nationalMean}%` }} />
                  </div>
                </div>

                {/* 12-Grade DNA Bar */}
                <div className="mt-2.5 h-2 rounded-full overflow-hidden flex bg-slate-100">
                  {GRADE_ORDER.map((g) => {
                    const w = s.count > 0 ? ((s.gradeCounts[g] || 0) / s.count) * 100 : 0;
                    if (w <= 0) return null;
                    return <div key={g} title={`${g}: ${s.gradeCounts[g]}`} style={{ width: `${w}%`, background: GRADE_PALETTE[g]?.color }} />;
                  })}
                </div>

                <div className="grid grid-cols-4 gap-1.5 mt-2.5 text-center text-[10px]">
                  <div className="rounded-lg bg-slate-50 py-1"><span className="text-slate-400 block">Pass</span><strong>{s.passRate}%</strong></div>
                  <div className="rounded-lg bg-slate-50 py-1"><span className="text-slate-400 block">A/A-</span><strong className="text-emerald-700">{s.excellenceRate}%</strong></div>
                  <div className="rounded-lg bg-slate-50 py-1"><span className="text-slate-400 block">Crit E</span><strong className="text-rose-700">{s.criticalRate}%</strong></div>
                  <div className="rounded-lg bg-slate-50 py-1"><span className="text-slate-400 block">OLS</span><strong className={s.ols.slope >= 0 ? 'text-emerald-700' : 'text-rose-700'}>{s.ols.slope >= 0 ? '+' : ''}{s.ols.slope.toFixed(1)}</strong></div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════════
          TAB 3: CANDIDATE KCSE & KUCCPS PREDICTOR TABLE
      ══════════════════════════════════════════════════════════════════════ */}
      {activeTab === 'candidates' && (
        <div className="bg-white rounded-2xl border border-slate-200/85 shadow-sm overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2 bg-slate-50/60">
            <div className="flex flex-wrap items-center gap-1.5">
              {(['ALL', 'University Direct', 'Borderline Push', 'Diploma / TVET', 'Critical Intervention'] as const).map((b) => (
                <button
                  key={b}
                  onClick={() => { setCandBandFilter(b); setCandPage(0); }}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border ${
                    candBandFilter === b
                      ? 'bg-emerald-600 text-white border-emerald-600'
                      : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {b === 'ALL' ? `All (${intel.candidateReadiness.length})` : b}
                </button>
              ))}
            </div>
            <div className="relative">
              <Search size={12} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                value={candSearch}
                onChange={(e) => { setCandSearch(e.target.value); setCandPage(0); }}
                placeholder="Search candidate / adm..."
                className="pl-7 pr-3 py-1.5 text-xs bg-white border border-slate-200 rounded-xl"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-[10px] font-black text-slate-500 uppercase">
                  <th className="px-3 py-2.5 text-left">Rank</th>
                  <th className="px-3 py-2.5 text-left">Candidate &amp; Adm</th>
                  <th className="px-2 py-2.5 text-left">Class</th>
                  <th className="px-2 py-2.5 text-center">Best-7</th>
                  <th className="px-2 py-2.5 text-center">Grade</th>
                  <th className="px-2 py-2.5 text-center">Gap C+</th>
                  <th className="px-2 py-2.5 text-center">Core Gate</th>
                  <th className="px-2 py-2.5 text-center">Readiness</th>
                  <th className="px-2 py-2.5 text-left">Pathway Band</th>
                  <th className="px-2 py-2.5 text-left">Weakest Subject</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {pagedCandidates.map((c) => (
                  <tr
                    key={c.studentId}
                    onClick={() => onSelectStudent(c.student)}
                    className="hover:bg-emerald-50/25 cursor-pointer"
                  >
                    <td className="px-3 py-2 font-black text-slate-500">#{c.rank}</td>
                    <td className="px-3 py-2">
                      <div className="font-bold text-slate-900">{c.fullName}</div>
                      <div className="text-[10px] text-slate-400 font-mono">{c.admNo} · {c.subjectsCount} subj</div>
                    </td>
                    <td className="px-2 py-2 text-slate-600 whitespace-nowrap">{c.formName} {c.streamName}</td>
                    <td className="px-2 py-2 text-center font-black text-indigo-700 tabular-nums">{c.best7Points} / 84</td>
                    <td className="px-2 py-2 text-center"><GradePill g={c.meanGrade} /></td>
                    <td className={`px-2 py-2 text-center font-bold tabular-nums ${c.pointsGapToCPlus >= 0 ? 'text-emerald-700' : 'text-amber-700'}`}>
                      {c.pointsGapToCPlus >= 0 ? `+${c.pointsGapToCPlus}` : c.pointsGapToCPlus}
                    </td>
                    <td className="px-2 py-2 text-center font-bold">{c.compulsoryPassed}/3</td>
                    <td className="px-2 py-2 text-center font-black tabular-nums">{c.readinessScore}%</td>
                    <td className="px-2 py-2"><BandPill band={c.band} /></td>
                    <td className="px-2 py-2 text-rose-700 font-semibold">{c.weakestSubject}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="px-4 py-2.5 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600">
            <span>Showing {pagedCandidates.length} of {filteredCandidates.length} candidates · Click row for Student 360° Dossier</span>
            <div className="flex items-center gap-1">
              <button
                disabled={candPage === 0}
                onClick={() => setCandPage((p) => Math.max(0, p - 1))}
                className="px-2.5 py-1 rounded-lg border border-slate-200 disabled:opacity-40 inline-flex items-center gap-1"
              >
                <ChevronLeft size={12} /> Prev
              </button>
              <span className="px-2 font-bold">Page {candPage + 1}/{totalPages}</span>
              <button
                disabled={candPage + 1 >= totalPages}
                onClick={() => setCandPage((p) => p + 1)}
                className="px-2.5 py-1 rounded-lg border border-slate-200 disabled:opacity-40 inline-flex items-center gap-1"
              >
                Next <ChevronRight size={12} />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════════
          TAB 4: BENCHMARKS, OLS FORECAST & MULTI-YEAR KCSE HISTORY
      ══════════════════════════════════════════════════════════════════════ */}
      {activeTab === 'charts' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="bg-white rounded-2xl border border-slate-200/85 shadow-sm p-4">
            <h3 className="text-sm font-black text-slate-900">Subject Weighted Mean vs KNEC National Avg</h3>
            <p className="text-[11px] text-slate-500 mb-3">Direct comparison against KNEC national averages benchmark</p>
            <div className="h-64">
              <Bar data={subjectNatChart} options={{ responsive: true, maintainAspectRatio: false, scales: { y: { max: 100 } } }} />
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/85 shadow-sm p-4">
            <h3 className="text-sm font-black text-slate-900">OLS Exam Series Trajectory &amp; National Projection</h3>
            <p className="text-[11px] text-slate-500 mb-3">
              {intel.seriesTrajectory.regression.equation} · Forecast: <strong>{intel.seriesTrajectory.forecastPoint}%</strong>
            </p>
            <div className="h-64">
              <Line data={olsForecastChart} options={{ responsive: true, maintainAspectRatio: false, scales: { y: { min: 0, max: 100 } } }} />
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/85 shadow-sm p-4 lg:col-span-2">
            <div className="flex items-center justify-between mb-3">
              <div>
                <h3 className="text-sm font-black text-slate-900">Historical KCSE Mean Points Archive ({intel.kcseHistoryTrend.length} Years)</h3>
                <p className="text-[11px] text-slate-500">Multi-year school KCSE progression compared to national mean baseline</p>
              </div>
              <button
                onClick={() => onInspectTable('school_kcse_history')}
                className="text-xs font-bold text-indigo-700 hover:underline"
              >
                Inspect Archive Table
              </button>
            </div>
            {intel.kcseHistoryTrend.length === 0 ? (
              <div className="text-xs text-slate-500 py-8 text-center">No historical KCSE archive rows recorded yet.</div>
            ) : (
              <div className="h-64">
                <Line data={historyChart} options={{ responsive: true, maintainAspectRatio: false, scales: { y: { min: 0, max: 12 } } }} />
              </div>
            )}
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════════
          TAB 5: KENYA MoE CBC, KPSEA & KJSEA READINESS CENTER
      ══════════════════════════════════════════════════════════════════════ */}
      {activeTab === 'cbc' && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { label: 'CBC Mastery (EE+ME)', val: `${intel.cbc.masteryPct}%`, sub: `Index ${intel.cbc.weightedIndex}/4.0 · ${intel.cbc.totalCount} records`, hex: '#0891b2' },
              { label: 'KPSEA Grade 6 Mean', val: `${intel.cbc.kpseaMean}%`, sub: `${intel.cbc.kpseaCount} scores · ${intel.cbc.kpseaReadyPct}% ≥50%`, hex: '#059669' },
              { label: 'JSS / KJSEA Readiness', val: `${intel.cbc.jssLearners} learners`, sub: `${intel.cbc.jssMarksCount} marks · ${intel.cbc.jssTransitionsCount} transitions`, hex: '#4f46e5' },
              { label: 'KNEC SBA Practicals', val: `${intel.cbc.sbaCompletionPct}%`, sub: `${intel.cbc.sbaScoresCount} scores · ${intel.cbc.sbaEvidenceCount} files`, hex: '#7c3aed' },
            ].map((k) => (
              <div key={k.label} className="relative overflow-hidden rounded-2xl bg-white border border-slate-200/85 p-4 shadow-sm">
                <div className="absolute top-0 left-0 right-0 h-[3.5px]" style={{ background: k.hex }} />
                <div className="text-[10px] font-bold uppercase text-slate-500">{k.label}</div>
                <div className="text-xl font-black text-slate-900 mt-1 tabular-nums">{k.val}</div>
                <div className="text-[11px] text-slate-500">{k.sub}</div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="bg-white rounded-2xl border border-slate-200/85 shadow-sm p-4">
              <h3 className="text-sm font-black text-slate-900">7 MoE Core Competencies vs 80% Readiness Benchmark</h3>
              <div className="h-64 mt-2">
                <Radar data={competencyRadar} options={{ responsive: true, maintainAspectRatio: false, scales: { r: { min: 0, max: 100 } } }} />
              </div>
            </div>
            <div className="bg-white rounded-2xl border border-slate-200/85 shadow-sm p-4">
              <h3 className="text-sm font-black text-slate-900">CBC Performance Level Spread</h3>
              <p className="text-[11px] text-slate-500 mb-2">
                {intel.cbc.isMappedFromMarks ? 'Projected from weighted assessment scores' : 'From live cbc_mark_scores & cbc_assessments'}
              </p>
              <div className="h-60">
                <Doughnut data={cbcDonut} options={{ responsive: true, maintainAspectRatio: false, cutout: '60%' }} />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/85 shadow-sm overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-100 bg-cyan-50/40">
              <h3 className="text-sm font-black text-slate-900">Learning Area Readiness Matrix ({intel.cbc.areaReadiness.length})</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-[10px] font-black text-slate-500 uppercase">
                    <th className="px-3 py-2.5 text-left">Learning Area</th>
                    <th className="px-2 py-2.5 text-center">Entries</th>
                    <th className="px-2 py-2.5 text-center">Mean %</th>
                    <th className="px-2 py-2.5 text-center">4-Pt Index</th>
                    <th className="px-2 py-2.5 text-center">EE+ME %</th>
                    <th className="px-2 py-2.5 text-center text-emerald-700">EE</th>
                    <th className="px-2 py-2.5 text-center text-blue-700">ME</th>
                    <th className="px-2 py-2.5 text-center text-amber-700">AE</th>
                    <th className="px-2 py-2.5 text-center text-rose-700">BE</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {intel.cbc.areaReadiness.map((a) => (
                    <tr key={a.name} className="hover:bg-cyan-50/20">
                      <td className="px-3 py-2 font-bold text-slate-900">{a.name}</td>
                      <td className="px-2 py-2 text-center">{a.entries}</td>
                      <td className="px-2 py-2 text-center font-black">{a.mean}%</td>
                      <td className="px-2 py-2 text-center font-bold text-cyan-700">{a.weightedIndex.toFixed(2)}</td>
                      <td className="px-2 py-2 text-center font-black text-emerald-700">{a.masteryPct}%</td>
                      <td className="px-2 py-2 text-center">{a.EE}</td>
                      <td className="px-2 py-2 text-center">{a.ME}</td>
                      <td className="px-2 py-2 text-center">{a.AE}</td>
                      <td className="px-2 py-2 text-center text-rose-700 font-bold">{a.BE}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════════
          TAB 6: STREAM READINESS PARITY & INSTITUTIONAL TARGETS DEVIATION
      ══════════════════════════════════════════════════════════════════════ */}
      {activeTab === 'streams' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {intel.streamReadiness.map((st) => {
              const hex = st.readinessScore >= 70 ? '#059669' : st.readinessScore >= 48 ? '#d97706' : '#e11d48';
              return (
                <div key={st.key} className="relative overflow-hidden rounded-2xl bg-white border border-slate-200/85 p-4 shadow-sm">
                  <div className="absolute top-0 left-0 right-0 h-[3.5px]" style={{ background: hex }} />
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-[10px] font-bold uppercase text-slate-400">{st.system}</div>
                      <h4 className="text-sm font-black text-slate-900">{st.name}</h4>
                    </div>
                    <div className="text-right">
                      <div className="text-lg font-black tabular-nums" style={{ color: hex }}>{st.readinessScore}%</div>
                      <GradePill g={st.meanGrade} />
                    </div>
                  </div>
                  <div className="grid grid-cols-4 gap-1.5 mt-3 text-center text-[10px] bg-slate-50 rounded-xl p-2">
                    <div><span className="text-slate-400 block">Cands</span><strong>{st.candidates}</strong></div>
                    <div><span className="text-slate-400 block">C+ %</span><strong className="text-emerald-700">{st.universityRatePct}%</strong></div>
                    <div><span className="text-slate-400 block">Push</span><strong className="text-amber-700">{st.borderlineCount}</strong></div>
                    <div><span className="text-slate-400 block">CBC %</span><strong className="text-cyan-700">{st.cbcMasteryPct}%</strong></div>
                  </div>
                </div>
              );
            })}
          </div>

          {intel.targetsVariance.length > 0 && (
            <div className="bg-white rounded-2xl border border-slate-200/85 shadow-sm overflow-hidden">
              <div className="px-4 py-3 border-b border-slate-100 bg-slate-50/60">
                <h3 className="text-sm font-black text-slate-900">Class Academic Targets vs Attained Readiness ({intel.targetsVariance.length})</h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-[10px] font-black text-slate-500 uppercase">
                      <th className="px-3 py-2 text-left">Form / Grade</th>
                      <th className="px-3 py-2 text-left">Subject</th>
                      <th className="px-2 py-2 text-center">Target %</th>
                      <th className="px-2 py-2 text-center">Actual %</th>
                      <th className="px-2 py-2 text-center">Deviation</th>
                      <th className="px-2 py-2 text-center">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {intel.targetsVariance.map((tv, idx) => (
                      <tr key={idx}>
                        <td className="px-3 py-2 font-bold text-slate-800">{tv.formName}</td>
                        <td className="px-3 py-2">{tv.subjectName}</td>
                        <td className="px-2 py-2 text-center font-bold">{tv.targetMean}% ({tv.targetGrade})</td>
                        <td className="px-2 py-2 text-center font-black text-indigo-700">{tv.actualMean}%</td>
                        <td className={`px-2 py-2 text-center font-black ${tv.achieved ? 'text-emerald-700' : 'text-rose-700'}`}>
                          {tv.variance >= 0 ? `+${tv.variance}` : tv.variance}%
                        </td>
                        <td className="px-2 py-2 text-center">
                          <TierPill tier={tv.achieved ? 'Ready' : 'Not Ready'} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════════
          INTERACTIVE SUBJECT CANDIDATES DRILLDOWN MODAL
      ══════════════════════════════════════════════════════════════════════ */}
      {drillSubject && (
        <div className="fixed inset-0 z-50 bg-slate-900/55 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5">
          <div className="bg-white w-full max-w-4xl max-h-[88vh] rounded-2xl shadow-2xl border border-slate-200 flex flex-col overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-200 bg-gradient-to-r from-emerald-50/70 via-white to-white flex flex-wrap items-center justify-between gap-2">
              <div>
                <h4 className="text-sm font-black text-slate-900">
                  {drillSubject.subjectName} — Candidate Readiness ({drillSubject.count} Learners · Ready {drillSubject.readinessScore}%)
                </h4>
                <p className="text-[11px] text-slate-500">
                  Teacher: {drillSubject.teacherName} · National Benchmark: {drillSubject.nationalMean}% · Click any candidate for Student 360° Dossier
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                <input
                  value={drillSearch}
                  onChange={(e) => setDrillSearch(e.target.value)}
                  placeholder="Search learner..."
                  className="px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-xl"
                />
                <button
                  onClick={exportDrillCsv}
                  className="px-3 py-1.5 rounded-xl bg-white border border-emerald-200 text-emerald-700 hover:bg-emerald-50 text-xs font-bold inline-flex items-center gap-1"
                >
                  <Download size={12} /> CSV
                </button>
                <button
                  onClick={() => setDrillSubject(null)}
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
                    <th className="px-3 py-2 text-left">#</th>
                    <th className="px-3 py-2 text-left">Adm No</th>
                    <th className="px-3 py-2 text-left">Candidate</th>
                    <th className="px-3 py-2 text-left">Class</th>
                    <th className="px-2 py-2 text-center">Weighted %</th>
                    <th className="px-2 py-2 text-center">Grade</th>
                    <th className="px-2 py-2 text-center">vs Nat</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredDrillCandidates.map((c, idx) => (
                    <tr
                      key={c.studentId}
                      onClick={() => onSelectStudent(c.student)}
                      className="hover:bg-emerald-50/30 cursor-pointer"
                    >
                      <td className="px-3 py-2 text-slate-400 font-bold">{idx + 1}</td>
                      <td className="px-3 py-2 font-mono text-[11px]">{c.admNo}</td>
                      <td className="px-3 py-2 font-bold text-slate-900">{c.fullName}</td>
                      <td className="px-3 py-2 text-slate-600">{c.formName} {c.streamName}</td>
                      <td className="px-2 py-2 text-center font-black text-indigo-700">{c.weightedScore}%</td>
                      <td className="px-2 py-2 text-center"><GradePill g={c.grade} /></td>
                      <td className={`px-2 py-2 text-center font-bold ${c.gapFromNat >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
                        {c.gapFromNat >= 0 ? `+${c.gapFromNat}` : c.gapFromNat}%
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
