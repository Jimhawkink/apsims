'use client';
import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { Bar, Line, Doughnut, Radar } from 'react-chartjs-2';
import {
  Sparkles,
  TrendingUp,
  Award,
  Layers,
  ShieldAlert,
  BookOpen,
  GitBranch,
  GraduationCap,
  Search,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  AlertTriangle,
  ExternalLink,
  Compass,
  Grid,
  Sigma,
  Target,
  Activity,
} from 'lucide-react';
import { GRADE_ORDER } from '@/lib/knec-grading';
import { GRADE_PALETTE, PrincipalReportPayload } from '@/components/exams/principal-report/types';
import { DualCurriculumIntelligence } from './ExamIntelligenceEngine';

export type HubMainTab = 'overview' | 'kcse844' | 'cbc' | 'streamsLinear' | 'integrity' | 'modules';

const BASE = '/dashboard/exams';

const ALL_EXAM_MODULES = [
  {
    group: '8-4-4 & KCSE Core Analytics',
    color: '#4f46e5',
    items: [
      { href: `${BASE}/grade-heatmap`, title: 'Grade Heatmap Matrix', badge: 'HOT', tag: 'Subject × A–E color heatmap' },
      { href: `${BASE}/national-readiness`, title: 'KCSE Readiness Tracker', badge: 'KCSE', tag: 'Predicted mean grade per candidate' },
      { href: `${BASE}/kcse-prediction`, title: 'KCSE Grade Predictor', badge: 'FORECAST', tag: 'Statistical university entry forecast' },
      { href: `${BASE}/university-predictor`, title: 'KUCCPS University Predictor', badge: 'KUCCPS', tag: 'Cluster points & degree eligibility' },
      { href: `${BASE}/grade-distribution`, title: 'Grade Distribution & Bell Curve', badge: 'STATS', tag: 'Percentiles, SD, skewness & kurtosis' },
      { href: `${BASE}/stream-battle`, title: 'Stream Battle Leaderboard', badge: 'STREAMS', tag: 'Class-vs-class head-to-head parity' },
      { href: `${BASE}/broadsheet`, title: 'Official Merit Broadsheet', badge: 'PRINT', tag: 'Full tabular class broadsheet' },
      { href: `${BASE}/merit-list`, title: 'School Merit List Engine', badge: 'RANK', tag: 'Weighted Best-7 rankings' },
      { href: `${BASE}/subject-difficulty`, title: 'Subject Difficulty Index', badge: 'INDEX', tag: 'Hardest vs easiest subjects' },
      { href: `${BASE}/kcse-history`, title: 'Historical KCSE Archive', badge: 'ARCHIVE', tag: 'Multi-year KCSE trends & county rank' },
      { href: `${BASE}/five-year-trend`, title: '5-Year Trend Forecaster', badge: 'TREND', tag: 'Longitudinal multi-year comparison' },
      { href: `${BASE}/targets-tracker`, title: 'Class Targets & Deviation', badge: 'TARGETS', tag: 'Target vs attained tracking' },
    ],
  },
  {
    group: 'Kenya MoE CBC, JSS, KPSEA & Senior School',
    color: '#0891b2',
    items: [
      { href: `${BASE}/cbc-analytics`, title: 'CBC Executive Dashboard', badge: 'MoE', tag: 'EE · ME · AE · BE across learning areas' },
      { href: `${BASE}/cbc-formative`, title: 'CBC Formative Tracker', badge: 'SBA', tag: 'Ongoing formative rubric mastery' },
      { href: `${BASE}/cbc-reports/competency-wheel`, title: '7 Core Competencies Wheel', badge: 'RADAR', tag: '7 KICD competencies vs 80% target' },
      { href: `${BASE}/cbc-reports/pathway-engine`, title: 'Senior School Pathways AI', badge: 'PATHWAY', tag: 'STEM / Social / Arts / TVET guidance' },
      { href: `${BASE}/cbc-reports/rubric-analytics`, title: 'Rubric & Strand Heatmap', badge: 'STRAND', tag: 'Learning Area × Strand mastery' },
      { href: `${BASE}/kpsea`, title: 'KPSEA Grade 6 Command', badge: 'KPSEA', tag: 'Primary transition analytics' },
      { href: `${BASE}/sba-manager`, title: 'KNEC SBA Task Manager', badge: 'SBA', tag: 'Project tasks & KNEC upload readiness' },
      { href: `${BASE}/sba-evidence`, title: 'SBA Portfolio Evidence', badge: 'PORTFOLIO', tag: 'Practical assessments & evidence files' },
      { href: `${BASE}/student-passport`, title: 'Learner CBC Passport', badge: '360°', tag: 'Individual competency transcript' },
    ],
  },
  {
    group: 'Student, Teacher & Executive Intelligence',
    color: '#059669',
    items: [
      { href: `${BASE}/executive-dashboard`, title: 'BOM Executive Scorecard', badge: 'BOM', tag: 'Board-ready institutional health report' },
      { href: '/dashboard/teachers/performance', title: 'Teacher Value-Added & OLS Hub', badge: 'TSC', tag: 'Linear slope, Radar, Scatter & Stream ROI' },
      { href: `${BASE}/teacher-correlation`, title: 'Teacher Outcome Correlator', badge: 'STAFF', tag: 'Subject mean vs teacher accountability' },
      { href: `${BASE}/student-trajectory`, title: 'Student Learning Trajectory', badge: 'INDIVIDUAL', tag: 'Multi-exam longitudinal growth' },
      { href: `${BASE}/peer-comparison`, title: 'Peer Percentile Engine', badge: 'BENCHMARK', tag: 'Student vs class & school norm' },
      { href: `${BASE}/cohort-tracker`, title: 'Longitudinal Cohort Tracker', badge: 'COHORT', tag: 'Track intake cohorts Form 1 to 4' },
      { href: `${BASE}/value-added`, title: 'Value-Added Growth Engine', badge: 'IMPACT', tag: 'Entry baseline vs current gain' },
      { href: `${BASE}/intervention-engine`, title: 'At-Risk Intervention Engine', badge: 'URGENT', tag: 'Flag at-risk learners & notify parents' },
      { href: `${BASE}/departmental`, title: 'Departmental Performance', badge: 'HOD', tag: 'Science vs Humanities vs Maths vs Languages' },
      { href: `${BASE}/marks-completion`, title: 'Marks Completion Monitor', badge: 'AUDIT', tag: 'Missing scripts & teacher entry %' },
      { href: `${BASE}/exam-integrity`, title: 'Z-Score Integrity Monitor', badge: 'SECURITY', tag: 'Outlier & spike fraud detection' },
      { href: `${BASE}/ai-insights`, title: 'AI Academic Advisor', badge: 'AI', tag: 'Automated strategic recommendations' },
      { href: `${BASE}/principal-report`, title: 'Principal Complete Report', badge: 'ALL DB', tag: 'Full institution + 110 DB cards' },
    ],
  },
];

function GradeChip({ g }: { g: string }) {
  const p = GRADE_PALETTE[g] || { color: '#475569', bg: '#f1f5f9', border: '#cbd5e1' };
  return (
    <span
      style={{ color: p.color, background: p.bg, borderColor: p.border }}
      className="px-2 py-0.5 rounded-md border text-[10px] font-black inline-block"
    >
      {g || '—'}
    </span>
  );
}

export function DualCurriculumAnalyticsSuite({
  intel,
  payload,
  activeTab,
  setActiveTab,
  onSelectStudent,
  onInspectTable,
}: {
  intel: DualCurriculumIntelligence;
  payload: PrincipalReportPayload;
  activeTab: HubMainTab;
  setActiveTab: (t: HubMainTab) => void;
  onSelectStudent: (student: any) => void;
  onInspectTable: (table: string) => void;
}) {
  const [meritSearch, setMeritSearch] = useState('');
  const [meritBand, setMeritBand] = useState<'all' | 'degree' | 'diploma' | 'risk'>('all');
  const [meritPage, setMeritPage] = useState(0);
  const [anomalyFilter, setAnomalyFilter] = useState<'all' | 'High' | 'Medium'>('all');

  const filteredMerit = useMemo(() => {
    const q = meritSearch.trim().toLowerCase();
    return intel.studentMeritList.filter((s) => {
      if (meritBand === 'degree' && !['A', 'A-', 'B+', 'B', 'B-', 'C+'].includes(s.meanGrade)) return false;
      if (meritBand === 'diploma' && !['C', 'C-'].includes(s.meanGrade)) return false;
      if (meritBand === 'risk' && s.avgScore >= 45) return false;
      if (!q) return true;
      return (
        s.fullName.toLowerCase().includes(q) ||
        s.admNo.toLowerCase().includes(q) ||
        s.formName.toLowerCase().includes(q) ||
        s.streamName.toLowerCase().includes(q)
      );
    });
  }, [intel.studentMeritList, meritBand, meritSearch]);

  const PAGE_SIZE = 15;
  const totalMeritPages = Math.max(1, Math.ceil(filteredMerit.length / PAGE_SIZE));
  const pagedMerit = filteredMerit.slice(meritPage * PAGE_SIZE, (meritPage + 1) * PAGE_SIZE);

  // Charts Data
  const olsTrendData = useMemo(() => {
    const t = intel.comparative.examSeriesTrajectory;
    const palette = ['#0891b2', '#9333ea', '#f59e0b'];
    return {
      labels: [...t.labels, t.nextLabel],
      datasets: [
        {
          label: 'School Exam Mean %',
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
          borderColor: '#e11d48',
          borderDash: [6, 4],
          borderWidth: 2.5,
          pointRadius: 4,
          fill: false,
        },
        ...t.topFormSeries.map((fs, i) => ({
          label: fs.name,
          data: [...fs.values, null],
          borderColor: palette[i % palette.length],
          borderWidth: 1.8,
          pointRadius: 3,
          spanGaps: true,
          fill: false,
        })),
      ],
    };
  }, [intel.comparative.examSeriesTrajectory]);

  const gradeDoughnutData = useMemo(() => ({
    labels: GRADE_ORDER,
    datasets: [{
      data: GRADE_ORDER.map((g) => intel.gradeDistribution[g] || 0),
      backgroundColor: GRADE_ORDER.map((g) => GRADE_PALETTE[g]?.color || '#64748b'),
      borderWidth: 2,
      borderColor: '#ffffff',
    }],
  }), [intel.gradeDistribution]);

  const histogramData = useMemo(() => ({
    labels: ['0–9', '10–19', '20–29', '30–39', '40–49', '50–59', '60–69', '70–79', '80–89', '90–100'],
    datasets: [{
      label: 'Exam Marks Count',
      data: intel.decileHistogram,
      backgroundColor: intel.decileHistogram.map((_, idx) =>
        idx >= 7 ? '#10b981' : idx >= 5 ? '#4f46e5' : idx >= 4 ? '#f59e0b' : '#e11d48'
      ),
      borderRadius: 6,
    }],
  }), [intel.decileHistogram]);

  const deptChartData = useMemo(() => ({
    labels: intel.departmentStats.map((d) => d.name),
    datasets: [
      {
        label: 'Mean Score %',
        data: intel.departmentStats.map((d) => Math.round(d.mean * 10) / 10),
        backgroundColor: '#4f46e5',
        borderRadius: 6,
      },
      {
        label: 'Pass Rate %',
        data: intel.departmentStats.map((d) => Math.round(d.passRate * 10) / 10),
        backgroundColor: '#10b981',
        borderRadius: 6,
      },
    ],
  }), [intel.departmentStats]);

  const cbcDoughnutData = useMemo(() => ({
    labels: ['EE (Exceeds)', 'ME (Meets)', 'AE (Approaches)', 'BE (Below)'],
    datasets: [{
      data: [intel.cbc.rubricCounts.EE, intel.cbc.rubricCounts.ME, intel.cbc.rubricCounts.AE, intel.cbc.rubricCounts.BE],
      backgroundColor: ['#10b981', '#2563eb', '#f59e0b', '#e11d48'],
      borderWidth: 2,
      borderColor: '#fff',
    }],
  }), [intel.cbc.rubricCounts]);

  const cbcCompetencyRadarData = useMemo(() => ({
    labels: intel.cbc.coreCompetencies.map((c) => c.name.split(' & ')[0]),
    datasets: [
      {
        label: 'Attained Mastery %',
        data: intel.cbc.coreCompetencies.map((c) => c.score),
        backgroundColor: 'rgba(8,145,178,0.22)',
        borderColor: '#0891b2',
        borderWidth: 2.5,
      },
      {
        label: 'Kenya MoE 80% Target',
        data: intel.cbc.coreCompetencies.map(() => 80),
        backgroundColor: 'rgba(16,185,129,0.08)',
        borderColor: '#10b981',
        borderDash: [5, 3],
        borderWidth: 2,
      },
    ],
  }), [intel.cbc.coreCompetencies]);

  const cbcAreasChartData = useMemo(() => {
    const top12 = intel.cbc.learningAreaStats.slice(0, 12);
    return {
      labels: top12.map((a) => a.name.length > 18 ? `${a.name.slice(0, 16)}…` : a.name),
      datasets: [
        { label: 'EE', data: top12.map((a) => a.EE), backgroundColor: '#10b981', stack: 's' },
        { label: 'ME', data: top12.map((a) => a.ME), backgroundColor: '#2563eb', stack: 's' },
        { label: 'AE', data: top12.map((a) => a.AE), backgroundColor: '#f59e0b', stack: 's' },
        { label: 'BE', data: top12.map((a) => a.BE), backgroundColor: '#e11d48', stack: 's' },
      ],
    };
  }, [intel.cbc.learningAreaStats]);

  const streamChartData = useMemo(() => {
    const rows = intel.comparative.classStreamRows.filter((r) => r.entries > 0).slice(0, 14);
    return {
      labels: rows.map((r) => r.label),
      datasets: [
        { label: 'Stream Mean %', data: rows.map((r) => Math.round(r.stats.mean * 10) / 10), backgroundColor: '#4f46e5', borderRadius: 6 },
        { label: 'Pass Rate %', data: rows.map((r) => Math.round(r.stats.passRate * 10) / 10), backgroundColor: '#06b6d4', borderRadius: 6 },
      ],
    };
  }, [intel.comparative.classStreamRows]);

  return (
    <div className="space-y-5">
      {/* Sub-Navigation Tab Bar */}
      <div className="bg-white rounded-2xl border border-slate-200 p-1.5 shadow-sm flex flex-wrap gap-1.5 no-print">
        {[
          { k: 'overview', l: 'Overview & AI Intelligence', icon: <Sparkles size={13} /> },
          { k: 'kcse844', l: `8-4-4 & KCSE Engine (${intel.studentMeritList.length})`, icon: <Award size={13} /> },
          { k: 'cbc', l: `CBC, JSS, KPSEA & Pathways (${intel.cbc.totalAssessments})`, icon: <GraduationCap size={13} /> },
          { k: 'streamsLinear', l: `OLS Linear, Streams & Parity (${intel.comparative.classStreamRows.length})`, icon: <GitBranch size={13} /> },
          { k: 'integrity', l: `Integrity & Completion (${intel.anomalies.length})`, icon: <ShieldAlert size={13} /> },
          { k: 'modules', l: '34 Exam & CBC Modules', icon: <Grid size={13} /> },
        ].map((t) => (
          <button
            key={t.k}
            onClick={() => setActiveTab(t.k as HubMainTab)}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition-all ${
              activeTab === t.k
                ? 'bg-gradient-to-r from-indigo-600 to-blue-600 text-white shadow-sm'
                : 'text-slate-600 hover:bg-indigo-50 hover:text-indigo-700'
            }`}
          >
            {t.icon}
            <span>{t.l}</span>
          </button>
        ))}
      </div>

      {/* ══════════════════════════════════════════════════════════════════════
          TAB 1: EXECUTIVE OVERVIEW & AUTO AI DIAGNOSTICS
      ══════════════════════════════════════════════════════════════════════ */}
      {activeTab === 'overview' && (
        <div className="space-y-4">
          {/* AI Diagnostics Intelligence Engine */}
          <div className="bg-white rounded-2xl border border-indigo-200 shadow-sm overflow-hidden">
            <div className="px-4 py-3 bg-gradient-to-r from-indigo-50 via-sky-50 to-emerald-50/70 border-b border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sparkles size={16} className="text-indigo-600" />
                <h2 className="text-xs sm:text-sm font-black uppercase tracking-wider text-slate-900">
                  Real-Time Academic Intelligence &amp; Automated Strategic Diagnostics
                </h2>
              </div>
              <span className="text-[11px] font-bold text-indigo-700 bg-white px-2.5 py-0.5 rounded-full border border-indigo-200">
                {intel.diagnostics.length} Live Signals Detected
              </span>
            </div>
            <div className="p-4 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
              {intel.diagnostics.map((d, idx) => {
                const palette =
                  d.severity === 'critical'
                    ? 'bg-rose-50/70 border-rose-200 text-rose-900'
                    : d.severity === 'warning'
                    ? 'bg-amber-50/70 border-amber-200 text-amber-950'
                    : d.severity === 'positive'
                    ? 'bg-emerald-50/70 border-emerald-200 text-emerald-950'
                    : 'bg-sky-50/70 border-sky-200 text-sky-950';
                return (
                  <div key={idx} className={`p-3.5 rounded-xl border ${palette} space-y-1.5`}>
                    <div className="flex items-center justify-between gap-2">
                      <span className="px-2 py-0.5 rounded bg-white/90 border border-black/10 text-[10px] font-black uppercase">
                        {d.domain}
                      </span>
                      <span className="text-[10px] font-bold uppercase opacity-75">{d.severity}</span>
                    </div>
                    <div className="text-xs font-extrabold leading-snug">{d.title}</div>
                    <p className="text-[11px] opacity-85 leading-relaxed">{d.detail}</p>
                    <div className="pt-1.5 border-t border-black/10 text-[10px] font-semibold">
                      Action: {d.recommendation}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Primary Visual Analytics Row */}
          <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
            <div className="xl:col-span-2 bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <div>
                  <h3 className="text-xs font-black uppercase text-slate-900 flex items-center gap-1.5">
                    <TrendingUp size={14} className="text-indigo-600" />
                    Multi-Series OLS Linear Regression &amp; Next-Exam Forecast
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Equation: <code className="font-mono font-bold text-rose-600">{intel.comparative.examSeriesTrajectory.regression.equation}</code> · R² = {(intel.comparative.examSeriesTrajectory.regression.r2 * 100).toFixed(0)}% · Projected: <strong className="text-emerald-700">{intel.comparative.examSeriesTrajectory.forecastPoint}%</strong>
                  </p>
                </div>
              </div>
              <div className="h-64">
                {intel.comparative.examSeriesTrajectory.labels.length > 0 ? (
                  <Line
                    data={olsTrendData}
                    options={{
                      responsive: true,
                      maintainAspectRatio: false,
                      plugins: { legend: { position: 'bottom', labels: { boxWidth: 10, font: { size: 10 } } } },
                      scales: { y: { min: 0, max: 100, ticks: { callback: (v) => `${v}%` } } },
                    }}
                  />
                ) : (
                  <div className="h-full flex items-center justify-center text-xs text-slate-400 italic">
                    No chronological exam mark series available in this filter scope.
                  </div>
                )}
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex flex-col">
              <h3 className="text-xs font-black uppercase text-slate-900 mb-1">12-Grade KNEC Candidate Spread</h3>
              <p className="text-[11px] text-slate-500 mb-2">
                {intel.kuccpsTiers.degreeQualified} C+ &amp; Above ({intel.kuccpsTiers.degreeRatePct}% KUCCPS Degree Eligible)
              </p>
              <div className="h-52">
                <Doughnut
                  data={gradeDoughnutData}
                  options={{
                    responsive: true,
                    maintainAspectRatio: false,
                    cutout: '58%',
                    plugins: { legend: { position: 'right', labels: { boxWidth: 10, font: { size: 10 } } } },
                  }}
                />
              </div>
              <div className="mt-2 pt-2 border-t border-slate-100 grid grid-cols-3 gap-1.5 text-center text-[10px]">
                <div className="p-1.5 rounded bg-emerald-50 text-emerald-800 font-bold">
                  C+ &amp; Up: {intel.kuccpsTiers.degreeQualified}
                </div>
                <div className="p-1.5 rounded bg-blue-50 text-blue-800 font-bold">
                  C / C-: {intel.kuccpsTiers.diplomaQualified}
                </div>
                <div className="p-1.5 rounded bg-rose-50 text-rose-800 font-bold">
                  D+ &amp; Below: {intel.kuccpsTiers.certificateTier + intel.kuccpsTiers.artisanSupportTier}
                </div>
              </div>
            </div>
          </div>

          {/* Departmental + CBC vs 8-4-4 Dual Summary */}
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
            <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
              <h3 className="text-xs font-black uppercase text-slate-900 mb-3">Departmental Performance Leaderboard</h3>
              <div className="h-56">
                {intel.departmentStats.length > 0 ? (
                  <Bar
                    data={deptChartData}
                    options={{
                      responsive: true,
                      maintainAspectRatio: false,
                      plugins: { legend: { position: 'bottom', labels: { boxWidth: 10, font: { size: 10 } } } },
                      scales: { y: { min: 0, max: 100 } },
                    }}
                  />
                ) : (
                  <div className="h-full flex items-center justify-center text-xs text-slate-400 italic">No departmental marks found.</div>
                )}
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-xs font-black uppercase text-slate-900">Kenya MoE CBC Mastery Snapshot (EE / ME / AE / BE)</h3>
                <button
                  onClick={() => setActiveTab('cbc')}
                  className="text-xs font-bold text-cyan-700 hover:underline inline-flex items-center gap-1"
                >
                  Open Full CBC Suite <ExternalLink size={11} />
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
                <div className="h-48">
                  <Doughnut
                    data={cbcDoughnutData}
                    options={{
                      responsive: true,
                      maintainAspectRatio: false,
                      cutout: '62%',
                      plugins: { legend: { position: 'bottom', labels: { boxWidth: 10, font: { size: 10 } } } },
                    }}
                  />
                </div>
                <div className="space-y-2 text-xs">
                  {[
                    { k: 'EE', label: 'Exceeds Expectation (EE)', val: intel.cbc.rubricCounts.EE, cls: 'bg-emerald-50 text-emerald-800 border-emerald-200' },
                    { k: 'ME', label: 'Meets Expectation (ME)', val: intel.cbc.rubricCounts.ME, cls: 'bg-blue-50 text-blue-800 border-blue-200' },
                    { k: 'AE', label: 'Approaches Exp. (AE)', val: intel.cbc.rubricCounts.AE, cls: 'bg-amber-50 text-amber-800 border-amber-200' },
                    { k: 'BE', label: 'Below Expectation (BE)', val: intel.cbc.rubricCounts.BE, cls: 'bg-rose-50 text-rose-800 border-rose-200' },
                  ].map((r) => (
                    <div key={r.k} className={`px-3 py-2 rounded-xl border flex items-center justify-between font-bold ${r.cls}`}>
                      <span>{r.label}</span>
                      <span className="text-sm font-black tabular-nums">{r.val}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════════
          TAB 2: 8-4-4 & KCSE DEEP ANALYTICS (HEATMAP, KUCCPS, HISTOGRAM, MERIT)
      ══════════════════════════════════════════════════════════════════════ */}
      {activeTab === 'kcse844' && (
        <div className="space-y-4">
          {/* KUCCPS & Statistical Moments Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="p-3.5 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-sm">
              <div className="text-[10px] font-bold uppercase opacity-85">KUCCPS University (C+ &amp; Above)</div>
              <div className="text-2xl font-black mt-0.5">{intel.kuccpsTiers.degreeQualified} ({intel.kuccpsTiers.degreeRatePct}%)</div>
              <div className="text-[11px] opacity-85">Direct degree eligibility benchmark</div>
            </div>
            <div className="p-3.5 rounded-2xl bg-gradient-to-br from-indigo-500 to-blue-600 text-white shadow-sm">
              <div className="text-[10px] font-bold uppercase opacity-85">Mean KNEC Points (12-Pt Scale)</div>
              <div className="text-2xl font-black mt-0.5">{intel.meanPoints12.toFixed(2)} pts ({intel.meanGrade})</div>
              <div className="text-[11px] opacity-85">School Mean {intel.schoolStats.mean.toFixed(1)}% · Median {intel.schoolStats.median.toFixed(1)}%</div>
            </div>
            <div className="p-3.5 rounded-2xl bg-gradient-to-br from-purple-500 to-violet-600 text-white shadow-sm">
              <div className="text-[10px] font-bold uppercase opacity-85">Score Spread (StdDev / IQR)</div>
              <div className="text-2xl font-black mt-0.5">σ = {intel.schoolStats.stdDev.toFixed(1)} · IQR {intel.schoolStats.iqr.toFixed(0)}</div>
              <div className="text-[11px] opacity-85">CV {intel.schoolStats.cv.toFixed(1)}% · Q₁ {intel.schoolStats.q1.toFixed(0)} – Q₃ {intel.schoolStats.q3.toFixed(0)}</div>
            </div>
            <div className="p-3.5 rounded-2xl bg-gradient-to-br from-amber-500 to-orange-600 text-white shadow-sm">
              <div className="text-[10px] font-bold uppercase opacity-85">Diploma vs Intervention Candidates</div>
              <div className="text-2xl font-black mt-0.5">{intel.kuccpsTiers.diplomaQualified} Dip · {intel.atRiskStudents.length} Risk</div>
              <div className="text-[11px] opacity-85">Diploma (C/C-) vs Below 45% alert</div>
            </div>
          </div>

          {/* Decile Histogram */}
          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
            <h3 className="text-xs font-black uppercase text-slate-900 mb-2">
              10-Band Score Distribution Histogram (0–9 to 90–100) — Statistical Bell Curve Shape
            </h3>
            <div className="h-52">
              <Bar
                data={histogramData}
                options={{
                  responsive: true,
                  maintainAspectRatio: false,
                  plugins: { legend: { display: false } },
                }}
              />
            </div>
          </div>

          {/* 12-Grade Subject Heatmap Matrix */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="px-4 py-3 bg-gradient-to-r from-indigo-50 via-blue-50 to-white border-b border-slate-200 flex items-center justify-between">
              <div>
                <h3 className="text-xs font-black uppercase text-slate-900">
                  Full Subject × 12-Grade KNEC Heatmap, Difficulty Index (DI) &amp; National Variance
                </h3>
                <p className="text-[11px] text-slate-500">Shows exact student mark distribution per grade (A through E) across every subject</p>
              </div>
              <button onClick={() => onInspectTable('school_exam_marks')} className="px-2.5 py-1 rounded-lg bg-indigo-600 text-white text-xs font-semibold">
                Inspect Marks Table
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-[11px]">
                <thead className="bg-indigo-600 text-white text-[10px] uppercase font-semibold">
                  <tr>
                    <th className="py-2 px-2.5 text-left">Subject</th>
                    <th className="py-2 px-2 text-left">Lead Teacher</th>
                    <th className="py-2 px-2 text-right">N</th>
                    <th className="py-2 px-2 text-right">Mean %</th>
                    <th className="py-2 px-2 text-center">Grade</th>
                    <th className="py-2 px-2 text-right">Pass %</th>
                    <th className="py-2 px-2 text-right">DI %</th>
                    <th className="py-2 px-2 text-center">vs Nat</th>
                    {GRADE_ORDER.map((g) => (
                      <th key={g} className="py-2 px-1.5 text-center">{g}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {intel.subjectHeatmap.map((sh) => (
                    <tr key={sh.subjectId} className="hover:bg-indigo-50/40">
                      <td className="py-1.5 px-2.5 font-bold text-slate-900 whitespace-nowrap">{sh.subjectName}</td>
                      <td className="py-1.5 px-2 text-slate-600 whitespace-nowrap">{sh.teacherName}</td>
                      <td className="py-1.5 px-2 text-right tabular-nums">{sh.entries}</td>
                      <td className="py-1.5 px-2 text-right font-black tabular-nums">{sh.stats.mean.toFixed(1)}%</td>
                      <td className="py-1.5 px-2 text-center"><GradeChip g={sh.grade} /></td>
                      <td className="py-1.5 px-2 text-right font-semibold tabular-nums">{sh.stats.passRate.toFixed(0)}%</td>
                      <td className="py-1.5 px-2 text-right text-amber-700 font-bold tabular-nums">{sh.difficultyIndex.toFixed(0)}%</td>
                      <td className="py-1.5 px-2 text-center">
                        <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${sh.aboveNational ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}>
                          {sh.aboveNational ? '+' : ''}{sh.vsNationalGap}%
                        </span>
                      </td>
                      {GRADE_ORDER.map((g) => {
                        const c = sh.gradeCounts[g] || 0;
                        const topBand = ['A', 'A-', 'B+', 'B'].includes(g);
                        const failBand = ['D-', 'E'].includes(g);
                        const cls = c === 0
                          ? 'text-slate-300'
                          : topBand
                          ? 'bg-emerald-100 text-emerald-900 font-bold'
                          : failBand
                          ? 'bg-rose-100 text-rose-900 font-bold'
                          : 'bg-slate-100 text-slate-800 font-semibold';
                        return (
                          <td key={g} className="py-1.5 px-1 text-center tabular-nums">
                            <span className={`inline-block min-w-[20px] rounded px-1 ${cls}`}>{c}</span>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Searchable Weighted Best-7 Merit Grid */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-xs font-black uppercase text-slate-900">
                  Weighted KNEC Best-7 Student Merit List ({filteredMerit.length} Ranked Candidates)
                </h3>
                <p className="text-[11px] text-slate-500">Click any candidate to inspect their full 360° Academic, Welfare &amp; Fee Dossier</p>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <div className="relative">
                  <Search size={11} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    value={meritSearch}
                    onChange={(e) => { setMeritSearch(e.target.value); setMeritPage(0); }}
                    placeholder="Search student or Adm..."
                    className="pl-7 pr-2.5 py-1 text-xs bg-white border border-slate-200 rounded-lg w-44"
                  />
                </div>
                {([
                  ['all', 'All'],
                  ['degree', 'KUCCPS C+ & Up'],
                  ['diploma', 'Diploma (C/C-)'],
                  ['risk', 'At Risk (<45%)'],
                ] as const).map(([k, lbl]) => (
                  <button
                    key={k}
                    onClick={() => { setMeritBand(k); setMeritPage(0); }}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold border ${
                      meritBand === k ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-white text-slate-600 border-slate-200'
                    }`}
                  >
                    {lbl}
                  </button>
                ))}
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-slate-800 text-white text-[10px] uppercase">
                  <tr>
                    <th className="py-2 px-3 text-left">Rank</th>
                    <th className="py-2 px-3 text-left">Candidate &amp; Adm</th>
                    <th className="py-2 px-3 text-left">Class</th>
                    <th className="py-2 px-3 text-right">Subjects</th>
                    <th className="py-2 px-3 text-right">Best-7 Pts</th>
                    <th className="py-2 px-3 text-right">Mean %</th>
                    <th className="py-2 px-3 text-center">KNEC Grade</th>
                    <th className="py-2 px-3 text-left">Strongest / Weakest</th>
                    <th className="py-2 px-3 text-left">KUCCPS Pathway</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {pagedMerit.map((s) => (
                    <tr
                      key={s.student.id}
                      onClick={() => onSelectStudent(s.student)}
                      className="hover:bg-indigo-50/50 cursor-pointer odd:bg-white even:bg-slate-50/50"
                    >
                      <td className="py-2 px-3 font-black text-indigo-700 tabular-nums">#{s.rank}</td>
                      <td className="py-2 px-3">
                        <div className="font-bold text-slate-900">{s.fullName}</div>
                        <div className="text-[10px] font-mono text-slate-400">{s.admNo}</div>
                      </td>
                      <td className="py-2 px-3 text-slate-600">{s.formName} {s.streamName}</td>
                      <td className="py-2 px-3 text-right tabular-nums">{s.subjectsCount}</td>
                      <td className="py-2 px-3 text-right font-bold tabular-nums">{s.totalPoints} / 84</td>
                      <td className="py-2 px-3 text-right font-black tabular-nums">{s.avgScore.toFixed(1)}%</td>
                      <td className="py-2 px-3 text-center"><GradeChip g={s.meanGrade} /></td>
                      <td className="py-2 px-3 text-[10px]">
                        <div className="text-emerald-700 font-semibold">▲ {s.strongestSubject}</div>
                        <div className="text-rose-600">▼ {s.weakestSubject}</div>
                      </td>
                      <td className="py-2 px-3 text-[11px] font-semibold text-slate-700">{s.kuccpsBand}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {totalMeritPages > 1 && (
              <div className="px-4 py-2 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-xs">
                <span>Page {meritPage + 1} of {totalMeritPages}</span>
                <div className="flex gap-1">
                  <button disabled={meritPage === 0} onClick={() => setMeritPage((p) => p - 1)} className="px-2.5 py-1 rounded bg-white border border-slate-200 disabled:opacity-40"><ChevronLeft size={12} /></button>
                  <button disabled={meritPage >= totalMeritPages - 1} onClick={() => setMeritPage((p) => p + 1)} className="px-2.5 py-1 rounded bg-indigo-600 text-white disabled:opacity-40"><ChevronRight size={12} /></button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════════
          TAB 3: KENYA MoE CBC, JSS, KPSEA, SBA & SENIOR PATHWAYS SUITE
      ══════════════════════════════════════════════════════════════════════ */}
      {activeTab === 'cbc' && (
        <div className="space-y-4">
          {/* Top CBC + JSS + KPSEA + SBA Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-2.5">
            {[
              { label: 'CBC Mastery (EE+ME)', val: `${intel.cbc.masteryPct.toFixed(1)}%`, sub: `${intel.cbc.totalAssessments} assessments`, grad: 'from-cyan-500 to-teal-600' },
              { label: 'Exceeds (EE)', val: intel.cbc.rubricCounts.EE, sub: `Meets (ME): ${intel.cbc.rubricCounts.ME}`, grad: 'from-emerald-500 to-green-600' },
              { label: 'Below Exp. (BE)', val: intel.cbc.rubricCounts.BE, sub: `Approaches (AE): ${intel.cbc.rubricCounts.AE}`, grad: 'from-rose-500 to-pink-600' },
              { label: 'JSS & SAT Engine', val: `${intel.cbc.jssStats.marksCount} marks`, sub: `${intel.cbc.jssStats.learnersCount} profiles · ${intel.cbc.jssStats.transitionsCount} trans`, grad: 'from-indigo-500 to-violet-600' },
              { label: 'KPSEA Grade 6', val: `${intel.cbc.jssStats.kpseaCount} scores`, sub: `Mean: ${intel.cbc.jssStats.kpseaMean.toFixed(1)}%`, grad: 'from-blue-500 to-sky-600' },
              { label: 'KNEC SBA Tasks', val: `${intel.cbc.jssStats.sbaScoresCount} scored`, sub: `${intel.cbc.jssStats.sbaTasksCount} tasks · ${intel.cbc.jssStats.sbaEvidenceCount} files`, grad: 'from-amber-500 to-orange-600' },
            ].map((c) => (
              <div key={c.label} className={`rounded-xl bg-gradient-to-br ${c.grad} text-white p-3 shadow-sm`}>
                <div className="text-[10px] font-bold uppercase opacity-85 truncate">{c.label}</div>
                <div className="text-lg font-black mt-0.5 tabular-nums">{c.val}</div>
                <div className="text-[10px] opacity-85 truncate mt-0.5">{c.sub}</div>
              </div>
            ))}
          </div>

          {/* 7 Core Competencies Radar + Learning Areas Stacked Rubrics */}
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
            <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
              <h3 className="text-xs font-black uppercase text-slate-900 mb-1">
                7 Kenya MoE Core Competencies Radar vs 80% National Target
              </h3>
              <p className="text-[11px] text-slate-500 mb-2">Tracks Communication, Critical Thinking, Creativity, Citizenship, Digital Literacy, Learning to Learn &amp; Self-Efficacy</p>
              <div className="h-64">
                <Radar
                  data={cbcCompetencyRadarData}
                  options={{
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: { legend: { position: 'bottom', labels: { boxWidth: 10, font: { size: 10 } } } },
                    scales: { r: { min: 0, max: 100, ticks: { stepSize: 25, display: false } } },
                  }}
                />
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
              <h3 className="text-xs font-black uppercase text-slate-900 mb-1">
                Learning Area Rubric Mastery Distribution (EE · ME · AE · BE)
              </h3>
              <p className="text-[11px] text-slate-500 mb-2">Compares mastery density across CBC &amp; JSS learning areas</p>
              <div className="h-64">
                {intel.cbc.learningAreaStats.length > 0 ? (
                  <Bar
                    data={cbcAreasChartData}
                    options={{
                      responsive: true,
                      maintainAspectRatio: false,
                      plugins: { legend: { position: 'bottom', labels: { boxWidth: 10, font: { size: 10 } } } },
                      scales: { x: { stacked: true }, y: { stacked: true } },
                    }}
                  />
                ) : (
                  <div className="h-full flex items-center justify-center text-xs text-slate-400 italic">No CBC assessment scores recorded in current filter.</div>
                )}
              </div>
            </div>
          </div>

          {/* Senior School Career Pathways Cards */}
          {intel.cbc.pathways.length > 0 && (
            <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
              <div className="flex items-center justify-between mb-3">
                <div>
                  <h3 className="text-xs font-black uppercase text-slate-900">
                    Senior School Career Pathways Alignment (Grade 10–12 Tracking)
                  </h3>
                  <p className="text-[11px] text-slate-500">Live enrolment &amp; competency averages from `cbc_pathways`, `cbc_senior_pathways` &amp; `cbc_student_subjects`</p>
                </div>
                <button onClick={() => onInspectTable('cbc_pathways')} className="px-2.5 py-1 rounded-lg bg-cyan-600 text-white text-xs font-semibold">
                  Inspect Pathways
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {intel.cbc.pathways.map((p) => (
                  <div key={p.name} className="p-3.5 rounded-xl border border-cyan-200 bg-gradient-to-br from-cyan-50/70 to-white">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-black text-cyan-900">{p.name}</span>
                      <span className="text-[10px] font-mono bg-white px-1.5 py-0.5 rounded border border-cyan-200 text-cyan-700">{p.code || 'PATH'}</span>
                    </div>
                    <div className="mt-2 flex items-baseline justify-between">
                      <span className="text-xl font-black text-slate-900">{p.studentCount}</span>
                      <span className="text-xs font-bold text-emerald-700">{p.meanScore > 0 ? `${p.meanScore}% mean` : 'Active'}</span>
                    </div>
                    <div className="text-[10px] text-slate-500 mt-1">{p.subjectCount} pathway subjects configured</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Strand Heatmap + Per-Grade + Active Flags */}
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="px-4 py-2.5 bg-cyan-50 border-b border-slate-200 flex items-center justify-between">
                <h3 className="text-xs font-black uppercase text-slate-900">CBC Strand Mastery Heatmap (`EE / ME / AE / BE`)</h3>
                <button onClick={() => onInspectTable('cbc_assessments')} className="px-2 py-0.5 rounded bg-cyan-600 text-white text-[10px] font-semibold">Raw CBC Data</button>
              </div>
              <div className="overflow-x-auto max-h-80">
                <table className="w-full text-xs">
                  <thead className="sticky top-0 bg-cyan-600 text-white text-[10px] uppercase">
                    <tr>
                      <th className="py-2 px-3 text-left">Strand &amp; Area</th>
                      <th className="py-2 px-2 text-center">EE</th>
                      <th className="py-2 px-2 text-center">ME</th>
                      <th className="py-2 px-2 text-center">AE</th>
                      <th className="py-2 px-2 text-center">BE</th>
                      <th className="py-2 px-3 text-right">Mastery %</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {intel.cbc.strandHeatmap.map((st, idx) => (
                      <tr key={idx} className="hover:bg-cyan-50/40">
                        <td className="py-1.5 px-3">
                          <div className="font-bold text-slate-900">{st.strandName}</div>
                          <div className="text-[10px] text-slate-400">{st.areaName}</div>
                        </td>
                        <td className="py-1.5 px-2 text-center font-bold text-emerald-700">{st.EE}</td>
                        <td className="py-1.5 px-2 text-center font-bold text-blue-700">{st.ME}</td>
                        <td className="py-1.5 px-2 text-center font-bold text-amber-700">{st.AE}</td>
                        <td className="py-1.5 px-2 text-center font-bold text-rose-700">{st.BE}</td>
                        <td className="py-1.5 px-3 text-right font-black tabular-nums">{st.masteryPct.toFixed(0)}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="px-4 py-2.5 bg-rose-50 border-b border-slate-200 flex items-center justify-between">
                <h3 className="text-xs font-black uppercase text-rose-900">Active CBC Below-Expectation (BE) Intervention Flags</h3>
                <button onClick={() => onInspectTable('cbc_intervention_flags')} className="px-2 py-0.5 rounded bg-rose-600 text-white text-[10px] font-semibold">Inspect Flags</button>
              </div>
              <div className="overflow-x-auto max-h-80">
                <table className="w-full text-xs">
                  <thead className="sticky top-0 bg-rose-600 text-white text-[10px] uppercase">
                    <tr>
                      <th className="py-2 px-3 text-left">Learner</th>
                      <th className="py-2 px-3 text-left">Learning Area</th>
                      <th className="py-2 px-2 text-center">Rubric</th>
                      <th className="py-2 px-2 text-right">Score</th>
                      <th className="py-2 px-3 text-center">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {intel.cbc.activeFlags.map((fl) => (
                      <tr key={fl.id} className="hover:bg-rose-50/40">
                        <td className="py-1.5 px-3 font-bold text-slate-900">{fl.studentName}</td>
                        <td className="py-1.5 px-3 text-slate-700">{fl.subjectName}</td>
                        <td className="py-1.5 px-2 text-center">
                          <span className="px-2 py-0.5 rounded bg-rose-100 text-rose-800 border border-rose-200 text-[10px] font-black">{fl.rubricLevel}</span>
                        </td>
                        <td className="py-1.5 px-2 text-right font-bold">{fl.rawScore}</td>
                        <td className="py-1.5 px-3 text-center text-[10px] font-bold text-rose-700">{fl.status}</td>
                      </tr>
                    ))}
                    {intel.cbc.activeFlags.length === 0 && (
                      <tr><td colSpan={5} className="py-8 text-center text-slate-400 italic">No active CBC intervention flags logged.</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════════
          TAB 4: LINEAR MODELS, STREAMS & PARITY COMPARISONS
      ══════════════════════════════════════════════════════════════════════ */}
      {activeTab === 'streamsLinear' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
            <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
              <h3 className="text-xs font-black uppercase text-slate-900 mb-2">
                Stream vs Stream Head-to-Head Mean &amp; Pass Rate
              </h3>
              <div className="h-64">
                <Bar
                  data={streamChartData}
                  options={{
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: { legend: { position: 'bottom', labels: { boxWidth: 10, font: { size: 10 } } } },
                    scales: { y: { min: 0, max: 100 } },
                  }}
                />
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="px-4 py-2.5 bg-indigo-50 border-b border-slate-200 flex items-center justify-between">
                <h3 className="text-xs font-black uppercase text-slate-900">Class &amp; Stream Leaderboard + OLS Slope</h3>
                <button onClick={() => onInspectTable('school_streams')} className="px-2 py-0.5 rounded bg-indigo-600 text-white text-[10px] font-semibold">Streams</button>
              </div>
              <div className="overflow-x-auto max-h-64">
                <table className="w-full text-xs">
                  <thead className="sticky top-0 bg-indigo-600 text-white text-[10px] uppercase">
                    <tr>
                      <th className="py-2 px-3 text-left">#</th>
                      <th className="py-2 px-3 text-left">Class Stream</th>
                      <th className="py-2 px-3 text-right">Mean %</th>
                      <th className="py-2 px-3 text-center">Grade</th>
                      <th className="py-2 px-3 text-center">vs Form</th>
                      <th className="py-2 px-3 text-center">OLS Slope</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {intel.comparative.classStreamRows.map((cs, i) => (
                      <tr key={`${cs.formId}-${cs.streamId}`}>
                        <td className="py-1.5 px-3 font-bold text-slate-400">{i + 1}</td>
                        <td className="py-1.5 px-3 font-bold text-slate-900">{cs.label} <span className="text-[10px] text-slate-400 font-normal">({cs.studentCount})</span></td>
                        <td className="py-1.5 px-3 text-right font-black tabular-nums">{cs.entries ? `${cs.stats.mean.toFixed(1)}%` : '—'}</td>
                        <td className="py-1.5 px-3 text-center"><GradeChip g={cs.grade} /></td>
                        <td className="py-1.5 px-3 text-center font-bold">
                          <span className={cs.valueAddedVsForm >= 0 ? 'text-emerald-700' : 'text-rose-700'}>
                            {cs.valueAddedVsForm >= 0 ? '+' : ''}{cs.valueAddedVsForm.toFixed(1)}%
                          </span>
                        </td>
                        <td className="py-1.5 px-3 text-center font-bold">
                          <span className={cs.regression.slope >= 0 ? 'text-emerald-700' : 'text-rose-700'}>
                            {cs.regression.slope >= 0 ? '+' : ''}{cs.regression.slope.toFixed(2)}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Subject × Stream Disparity Heatmap */}
          {intel.comparative.streamKeys.length > 0 && (
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="px-4 py-2.5 bg-teal-50 border-b border-slate-200">
                <h3 className="text-xs font-black uppercase text-slate-900">
                  Subject × Class Stream Parity Disparity Matrix (Spread Δ Detection)
                </h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead className="bg-teal-600 text-white text-[10px] uppercase">
                    <tr>
                      <th className="py-2 px-3 text-left">Subject</th>
                      <th className="py-2 px-2 text-right">School</th>
                      {intel.comparative.streamKeys.map((sk) => (
                        <th key={sk.key} className="py-2 px-2 text-center whitespace-nowrap">{sk.label}</th>
                      ))}
                      <th className="py-2 px-3 text-center">Parity Δ</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {intel.comparative.subjectStreamMatrix.map((row) => (
                      <tr key={row.subjectId}>
                        <td className="py-1.5 px-3 font-bold text-slate-900">{row.subjectName}</td>
                        <td className="py-1.5 px-2 text-right font-bold tabular-nums">{row.schoolMean.toFixed(1)}%</td>
                        {intel.comparative.streamKeys.map((sk) => {
                          const cell = row.streamCells[sk.key];
                          if (!cell) return <td key={sk.key} className="py-1.5 px-2 text-center text-slate-300">—</td>;
                          return (
                            <td key={sk.key} className="py-1.5 px-2 text-center">
                              <span className={`px-1.5 py-0.5 rounded border text-[10px] font-bold ${cell.mean >= 70 ? 'bg-emerald-50 text-emerald-800 border-emerald-200' : cell.mean >= 50 ? 'bg-sky-50 text-sky-800 border-sky-200' : 'bg-rose-50 text-rose-800 border-rose-200'}`}>
                                {cell.mean.toFixed(0)}%
                              </span>
                            </td>
                          );
                        })}
                        <td className="py-1.5 px-3 text-center font-black">
                          <span className={row.paritySpread >= 12 ? 'text-rose-700' : 'text-emerald-700'}>
                            Δ {row.paritySpread.toFixed(1)}%
                          </span>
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
          TAB 5: EXAM INTEGRITY, COMPLETION & CLASS TARGETS
      ══════════════════════════════════════════════════════════════════════ */}
      {activeTab === 'integrity' && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="p-3.5 rounded-2xl bg-gradient-to-br from-indigo-500 to-blue-600 text-white shadow-sm">
              <div className="text-[10px] font-bold uppercase opacity-85">Exam Integrity Score</div>
              <div className="text-2xl font-black mt-0.5">{intel.integrityScore} / 100</div>
              <div className="text-[11px] opacity-85">{intel.anomalies.length} Z-score outliers detected</div>
            </div>
            <div className="p-3.5 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-sm">
              <div className="text-[10px] font-bold uppercase opacity-85">Marks Completion Rate</div>
              <div className="text-2xl font-black mt-0.5">{intel.overallCompletionPct}%</div>
              <div className="text-[11px] opacity-85">Across {intel.marksCompletion.length} examined subjects</div>
            </div>
            <div className="p-3.5 rounded-2xl bg-gradient-to-br from-purple-500 to-fuchsia-600 text-white shadow-sm">
              <div className="text-[10px] font-bold uppercase opacity-85">Active Locks &amp; Releases</div>
              <div className="text-2xl font-black mt-0.5">{intel.locksAudit.length} / {intel.releasesAudit.length}</div>
              <div className="text-[11px] opacity-85">Marks lock &amp; portal release policies</div>
            </div>
            <div className="p-3.5 rounded-2xl bg-gradient-to-br from-amber-500 to-orange-600 text-white shadow-sm">
              <div className="text-[10px] font-bold uppercase opacity-85">Class Targets Tracked</div>
              <div className="text-2xl font-black mt-0.5">{intel.targetsVariance.filter((t) => t.achieved).length} / {intel.targetsVariance.length}</div>
              <div className="text-[11px] opacity-85">Benchmarks met or exceeded</div>
            </div>
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
            {/* Z-Score Anomaly Table */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="px-4 py-2.5 bg-rose-50 border-b border-slate-200 flex items-center justify-between gap-2">
                <h3 className="text-xs font-black uppercase text-rose-900">Statistical Anomaly &amp; Outlier Detector (`|Z| ≥ 2.0`)</h3>
                <div className="flex gap-1">
                  {(['all', 'High', 'Medium'] as const).map((f) => (
                    <button
                      key={f}
                      onClick={() => setAnomalyFilter(f)}
                      className={`px-2 py-0.5 rounded text-[10px] font-bold ${anomalyFilter === f ? 'bg-rose-600 text-white' : 'bg-white text-rose-700 border border-rose-200'}`}
                    >
                      {f}
                    </button>
                  ))}
                </div>
              </div>
              <div className="overflow-x-auto max-h-80">
                <table className="w-full text-xs">
                  <thead className="sticky top-0 bg-rose-600 text-white text-[10px] uppercase">
                    <tr>
                      <th className="py-2 px-3 text-left">Student</th>
                      <th className="py-2 px-3 text-left">Subject</th>
                      <th className="py-2 px-2 text-right">Score</th>
                      <th className="py-2 px-2 text-right">Z-Score</th>
                      <th className="py-2 px-3 text-left">Diagnostic Signal</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {intel.anomalies
                      .filter((a) => anomalyFilter === 'all' || a.severity === anomalyFilter)
                      .slice(0, 40)
                      .map((a) => (
                        <tr key={a.id} className="hover:bg-rose-50/40">
                          <td className="py-1.5 px-3">
                            <div className="font-bold text-slate-900">{a.studentName}</div>
                            <div className="text-[10px] text-slate-400">{a.admNo} · {a.formStream}</div>
                          </td>
                          <td className="py-1.5 px-3 text-slate-700">{a.subjectName} <span className="text-[10px] text-slate-400">({a.examType})</span></td>
                          <td className="py-1.5 px-2 text-right font-black">{a.score}%</td>
                          <td className="py-1.5 px-2 text-right font-mono font-bold text-rose-700">{a.zScore >= 0 ? '+' : ''}{a.zScore.toFixed(1)}σ</td>
                          <td className="py-1.5 px-3 text-[11px] text-slate-600">{a.reason}</td>
                        </tr>
                      ))}
                    {intel.anomalies.length === 0 && (
                      <tr><td colSpan={5} className="py-8 text-center text-emerald-700 font-semibold">Clean integrity audit — 0 statistical score outliers found.</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Marks Completion Matrix */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="px-4 py-2.5 bg-emerald-50 border-b border-slate-200 flex items-center justify-between">
                <h3 className="text-xs font-black uppercase text-emerald-950">Marks Entry Completion &amp; Missing Scripts Audit</h3>
                <Link href={`${BASE}/marks-completion`} className="px-2 py-0.5 rounded bg-emerald-600 text-white text-[10px] font-semibold">Full Monitor</Link>
              </div>
              <div className="overflow-x-auto max-h-80">
                <table className="w-full text-xs">
                  <thead className="sticky top-0 bg-emerald-600 text-white text-[10px] uppercase">
                    <tr>
                      <th className="py-2 px-3 text-left">Subject</th>
                      <th className="py-2 px-2 text-right">Entered</th>
                      <th className="py-2 px-2 text-right">Expected</th>
                      <th className="py-2 px-2 text-right">Missing</th>
                      <th className="py-2 px-3 text-right">Completion %</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {intel.marksCompletion.map((mc) => (
                      <tr key={mc.subjectId} className="hover:bg-emerald-50/30">
                        <td className="py-1.5 px-3 font-bold text-slate-900">{mc.subjectName}</td>
                        <td className="py-1.5 px-2 text-right tabular-nums">{mc.enteredCount}</td>
                        <td className="py-1.5 px-2 text-right tabular-nums">{mc.expectedStudents}</td>
                        <td className="py-1.5 px-2 text-right font-bold text-rose-600 tabular-nums">{mc.missingCount}</td>
                        <td className="py-1.5 px-3 text-right">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${mc.completionPct >= 90 ? 'bg-emerald-100 text-emerald-800' : mc.completionPct >= 60 ? 'bg-amber-100 text-amber-800' : 'bg-rose-100 text-rose-800'}`}>
                            {mc.completionPct}%
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Class Targets Variance Matrix */}
          {intel.targetsVariance.length > 0 && (
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="px-4 py-2.5 bg-indigo-50 border-b border-slate-200 flex items-center justify-between">
                <h3 className="text-xs font-black uppercase text-slate-900">Configured Academic Targets vs Attained Performance (`school_class_targets`)</h3>
                <button onClick={() => onInspectTable('school_class_targets')} className="px-2 py-0.5 rounded bg-indigo-600 text-white text-[10px] font-semibold">Edit Targets Table</button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead className="bg-indigo-600 text-white text-[10px] uppercase">
                    <tr>
                      <th className="py-2 px-3 text-left">Form / Grade</th>
                      <th className="py-2 px-3 text-left">Subject</th>
                      <th className="py-2 px-3 text-right">Target Mean</th>
                      <th className="py-2 px-3 text-center">Target Grade</th>
                      <th className="py-2 px-3 text-right">Attained Mean</th>
                      <th className="py-2 px-3 text-center">Deviation</th>
                      <th className="py-2 px-3 text-center">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {intel.targetsVariance.map((tv, i) => (
                      <tr key={i}>
                        <td className="py-1.5 px-3 font-bold text-slate-900">{tv.formName}</td>
                        <td className="py-1.5 px-3 text-slate-700">{tv.subjectName}</td>
                        <td className="py-1.5 px-3 text-right font-semibold tabular-nums">{tv.targetMean.toFixed(1)}%</td>
                        <td className="py-1.5 px-3 text-center"><GradeChip g={tv.targetGrade} /></td>
                        <td className="py-1.5 px-3 text-right font-black tabular-nums">{tv.actualMean.toFixed(1)}%</td>
                        <td className={`py-1.5 px-3 text-center font-bold tabular-nums ${tv.variance >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
                          {tv.variance >= 0 ? '+' : ''}{tv.variance.toFixed(1)}%
                        </td>
                        <td className="py-1.5 px-3 text-center">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${tv.achieved ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}>
                            {tv.achieved ? 'Achieved' : 'Below Target'}
                          </span>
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
          TAB 6: ALL 34 LIVE EXAM & CBC ANALYTICS MODULES LAUNCHPAD
      ══════════════════════════════════════════════════════════════════════ */}
      {activeTab === 'modules' && (
        <div className="space-y-5">
          {ALL_EXAM_MODULES.map((grp) => (
            <div key={grp.group} className="space-y-2.5">
              <div className="flex items-center gap-2.5">
                <div className="w-1.5 h-6 rounded-full" style={{ background: grp.color }} />
                <h3 className="text-xs font-black uppercase tracking-wider text-slate-800">{grp.group} ({grp.items.length})</h3>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
                {grp.items.map((m) => (
                  <Link
                    key={m.href}
                    href={m.href}
                    style={{ borderTopWidth: '3px', borderTopColor: grp.color }}
                    className="bg-white rounded-xl border border-slate-200 hover:border-indigo-400 p-3 shadow-sm hover:shadow-md transition-all flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-slate-900">{m.title}</span>
                        <span style={{ background: `${grp.color}18`, color: grp.color }} className="px-1.5 py-0.5 rounded text-[9px] font-black shrink-0">
                          {m.badge}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 mt-1">{m.tag}</p>
                    </div>
                    <div className="pt-2 mt-2 border-t border-slate-100 flex items-center justify-between text-[11px] font-semibold" style={{ color: grp.color }}>
                      <span>Launch Suite</span>
                      <ExternalLink size={11} />
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
