'use client';
import React, { useMemo, useState } from 'react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  RadialLinearScale,
  BarElement,
  LineElement,
  PointElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
  Filler,
} from 'chart.js';
import { Bar, Line, Scatter, Radar } from 'react-chartjs-2';
import {
  Award,
  TrendingUp,
  TrendingDown,
  Users,
  BarChart3,
  Activity,
  GitBranch,
  Layers,
  Search,
  Sparkles,
  ExternalLink,
  X,
  ArrowUpDown,
  Clock,
  BookOpen,
  CheckCircle2,
  AlertTriangle,
  Gauge,
  GraduationCap,
} from 'lucide-react';
import { PrincipalReportPayload, GRADE_PALETTE, fmtKES } from './types';
import {
  buildMassiveTeacherIntelligence,
  buildClassStreamGradeSchoolComparison,
  TeacherPerformanceProfile,
} from './AnalyticsMathEngine';

ChartJS.register(
  CategoryScale,
  LinearScale,
  RadialLinearScale,
  BarElement,
  LineElement,
  PointElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
  Filler
);

type SubTabKey = 'all' | 'teachers' | 'linear' | 'streams' | 'school';
type TeacherSortKey = 'composite' | 'mean' | 'vaSchool' | 'slope' | 'pass' | 'appraisal' | 'cpd' | 'entries';

function DeltaBadge({ val, suffix = '%' }: { val: number | null; suffix?: string }) {
  if (val === null || !Number.isFinite(val)) return <span className="text-slate-400 text-[11px]">—</span>;
  const pos = val >= 0;
  return (
    <span
      className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md text-[10px] font-bold tabular-nums border ${
        pos
          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
          : 'bg-rose-50 text-rose-700 border-rose-200'
      }`}
    >
      {pos ? '+' : ''}{val.toFixed(1)}{suffix}
    </span>
  );
}

function TierBadge({ tier }: { tier: TeacherPerformanceProfile['tier'] }) {
  const styles: Record<TeacherPerformanceProfile['tier'], string> = {
    'Exemplar (A+)': 'bg-emerald-100 text-emerald-800 border-emerald-300',
    'High Impact': 'bg-indigo-100 text-indigo-800 border-indigo-300',
    'Proficient': 'bg-sky-100 text-sky-800 border-sky-300',
    'Developing': 'bg-amber-100 text-amber-800 border-amber-300',
    'Needs Support': 'bg-rose-100 text-rose-800 border-rose-300',
  };
  return (
    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border whitespace-nowrap ${styles[tier]}`}>
      {tier}
    </span>
  );
}

function MiniSparkline({ points, slope }: { points: { label: string; mean: number }[]; slope: number }) {
  if (points.length < 2) return <span className="text-[10px] text-slate-400">Single series</span>;
  const vals = points.map((p) => p.mean);
  const min = Math.min(...vals);
  const max = Math.max(...vals);
  const span = max - min || 1;
  const w = 74;
  const h = 24;
  const coord = vals
    .map((v, idx) => {
      const x = 3 + (idx / (vals.length - 1)) * (w - 6);
      const y = h - 3 - ((v - min) / span) * (h - 6);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');
  const stroke = slope >= 0.4 ? '#059669' : slope <= -0.4 ? '#e11d48' : '#4f46e5';

  return (
    <div className="inline-flex items-center gap-1.5" title={points.map((p) => `${p.label}: ${p.mean.toFixed(1)}%`).join(' → ')}>
      <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
        <polyline points={coord} fill="none" stroke={stroke} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <span className={`text-[10px] font-bold tabular-nums ${slope >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
        {slope >= 0 ? '▲' : '▼'} {Math.abs(slope).toFixed(1)}
      </span>
    </div>
  );
}

export function TeacherAndComparativeWorkbench({
  payload,
  computed,
  filters,
  showCharts,
  onInspectTable,
}: {
  payload: PrincipalReportPayload;
  computed: any;
  filters: { selTerm: string; selForm: string; selStream: string; selExamType: string };
  showCharts: boolean;
  onInspectTable: (table: string) => void;
}) {
  const [subTab, setSubTab] = useState<SubTabKey>('all');
  const [teacherSearch, setTeacherSearch] = useState('');
  const [tierFilter, setTierFilter] = useState<string>('ALL');
  const [subjectFilter, setSubjectFilter] = useState<string>('ALL');
  const [sortKey, setSortKey] = useState<TeacherSortKey>('composite');
  const [sortAsc, setSortAsc] = useState(false);
  const [selectedTeacher, setSelectedTeacher] = useState<TeacherPerformanceProfile | null>(null);
  const [showOnlyActiveTeachers, setShowOnlyActiveTeachers] = useState(true);

  const teacherProfiles = useMemo(
    () => buildMassiveTeacherIntelligence(payload, computed, filters),
    [payload, computed, filters]
  );

  const comparative = useMemo(
    () => buildClassStreamGradeSchoolComparison(payload, computed),
    [payload, computed]
  );

  // Filter + Sort Teacher Matrix
  const filteredTeachers = useMemo(() => {
    const q = teacherSearch.trim().toLowerCase();
    return teacherProfiles
      .filter((t) => {
        if (showOnlyActiveTeachers && t.totalEntries === 0 && t.totalAssignments === 0 && !t.isClassTeacher) return false;
        if (tierFilter !== 'ALL' && t.tier !== tierFilter) return false;
        if (subjectFilter !== 'ALL' && !t.uniqueSubjects.includes(subjectFilter)) return false;
        if (!q) return true;
        return (
          t.name.toLowerCase().includes(q) ||
          t.tscNo.toLowerCase().includes(q) ||
          t.specialization.toLowerCase().includes(q) ||
          t.uniqueSubjects.some((s) => s.toLowerCase().includes(q)) ||
          t.classTeacherOf.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        const pick = (p: TeacherPerformanceProfile) => {
          switch (sortKey) {
            case 'mean': return p.stats.mean;
            case 'vaSchool': return p.valueAddedVsSchool;
            case 'slope': return p.regression.slope;
            case 'pass': return p.stats.passRate;
            case 'appraisal': return p.appraisalRating ?? -1;
            case 'cpd': return p.cpdHours;
            case 'entries': return p.totalEntries;
            default: return p.compositeScore;
          }
        };
        const diff = pick(a) - pick(b);
        return sortAsc ? diff : -diff;
      });
  }, [teacherProfiles, showOnlyActiveTeachers, tierFilter, subjectFilter, teacherSearch, sortKey, sortAsc]);

  const toggleSort = (k: TeacherSortKey) => {
    if (sortKey === k) setSortAsc((v) => !v);
    else {
      setSortKey(k);
      setSortAsc(false);
    }
  };

  // Unique subjects taught across faculty for dropdown
  const facultySubjects = useMemo(() => {
    const set = new Set<string>();
    teacherProfiles.forEach((t) => t.uniqueSubjects.forEach((s) => set.add(s)));
    return Array.from(set).sort();
  }, [teacherProfiles]);

  // Faculty summary metrics
  const facultySummary = useMemo(() => {
    const scored = teacherProfiles.filter((t) => t.totalEntries > 0);
    const avgMean = scored.length ? scored.reduce((s, t) => s + t.stats.mean, 0) / scored.length : 0;
    const exemplarCount = teacherProfiles.filter((t) => t.tier === 'Exemplar (A+)' || t.tier === 'High Impact').length;
    const positiveSlopeCount = scored.filter((t) => t.regression.slope > 0.4).length;
    const supportNeeded = teacherProfiles.filter((t) => t.tier === 'Needs Support' && t.totalEntries > 0).length;
    const topTeacher = scored[0] || teacherProfiles[0] || null;
    return { scoredCount: scored.length, avgMean, exemplarCount, positiveSlopeCount, supportNeeded, topTeacher };
  }, [teacherProfiles]);

  // ── CHART 1: Linear Regression & Multi-Form Progression Line Chart ──────────
  const linearLineChartData = useMemo(() => {
    const traj = comparative.examSeriesTrajectory;
    const allLabels = [...traj.labels, traj.nextLabel];
    const actualWithGap: (number | null)[] = [...traj.actualMeans, null];
    const regFull = [...traj.regressionLine, traj.forecastPoint];
    const palette = ['#0891b2', '#9333ea', '#ea580c'];

    return {
      labels: allLabels,
      datasets: [
        {
          label: 'School Actual Mean %',
          data: actualWithGap,
          borderColor: '#4f46e5',
          backgroundColor: 'rgba(79,70,229,0.12)',
          borderWidth: 3,
          pointRadius: 5,
          tension: 0.25,
          fill: true,
        },
        {
          label: `OLS Linear Fit & Forecast (${traj.regression.equation})`,
          data: regFull,
          borderColor: '#e11d48',
          borderDash: [6, 4],
          borderWidth: 2.5,
          pointRadius: 4,
          pointBackgroundColor: '#e11d48',
          fill: false,
        },
        ...traj.topFormSeries.map((fs, idx) => ({
          label: `${fs.name} Trajectory`,
          data: [...fs.values, null],
          borderColor: palette[idx % palette.length],
          borderWidth: 1.8,
          pointRadius: 3,
          spanGaps: true,
          fill: false,
        })),
      ],
    };
  }, [comparative.examSeriesTrajectory]);

  // ── CHART 2: Teacher Mean vs School & National Benchmark Horizontal Bar ─────
  const teacherBarChartData = useMemo(() => {
    const top12 = teacherProfiles.filter((t) => t.totalEntries > 0).slice(0, 12);
    return {
      labels: top12.map((t) => t.name),
      datasets: [
        {
          label: 'Teacher Mean %',
          data: top12.map((t) => Math.round(t.stats.mean * 10) / 10),
          backgroundColor: top12.map((t) =>
            t.stats.mean >= computed.schoolAvg + 5 ? '#10b981' : t.stats.mean >= computed.schoolAvg ? '#4f46e5' : '#f59e0b'
          ),
          borderRadius: 6,
        },
        {
          label: 'Composite Index (/100)',
          data: top12.map((t) => t.compositeScore),
          backgroundColor: 'rgba(14,165,233,0.45)',
          borderRadius: 6,
        },
      ],
    };
  }, [teacherProfiles, computed.schoolAvg]);

  // ── CHART 3: Teacher Workload vs Mean Outcome Scatter Plot ──────────────────
  const teacherScatterData = useMemo(() => {
    const pts = teacherProfiles
      .filter((t) => t.totalEntries > 0)
      .map((t) => ({
        x: Math.max(t.studentCount, t.weeklyLessons || t.totalEntries),
        y: Math.round(t.stats.mean * 10) / 10,
        name: t.name,
        composite: t.compositeScore,
      }));
    return {
      datasets: [
        {
          label: 'High Impact (>= 60% Mean)',
          data: pts.filter((p) => p.y >= 60),
          backgroundColor: '#10b981',
          pointRadius: 7,
          pointHoverRadius: 9,
        },
        {
          label: 'Developing / Watch (< 60% Mean)',
          data: pts.filter((p) => p.y < 60),
          backgroundColor: '#f43f5e',
          pointRadius: 7,
          pointHoverRadius: 9,
        },
      ],
    };
  }, [teacherProfiles]);

  // ── CHART 4: Multi-Dimensional Faculty Radar vs Benchmark ───────────────────
  const facultyRadarData = useMemo(() => {
    const scored = teacherProfiles.filter((t) => t.totalEntries > 0);
    const avgAxis = (fn: (t: TeacherPerformanceProfile) => number) =>
      scored.length ? Math.round((scored.reduce((s, t) => s + fn(t), 0) / scored.length) * 10) / 10 : 0;
    const top = scored[0];
    return {
      labels: ['Academic Mean', 'Pass Rate %', 'Consistency', 'Syllabus %', 'Appraisal', 'CPD Ready'],
      datasets: [
        {
          label: top ? `Top Performer (${top.name})` : 'Top Teacher',
          data: top
            ? [
                top.radarAxes.academicMean,
                top.radarAxes.passRate,
                top.radarAxes.consistency,
                top.radarAxes.syllabusDelivery,
                top.radarAxes.appraisal,
                top.radarAxes.cpdReadiness,
              ]
            : [0, 0, 0, 0, 0, 0],
          backgroundColor: 'rgba(16,185,129,0.2)',
          borderColor: '#10b981',
          borderWidth: 2.5,
        },
        {
          label: 'Faculty Mean Benchmark',
          data: [
            avgAxis((t) => t.radarAxes.academicMean),
            avgAxis((t) => t.radarAxes.passRate),
            avgAxis((t) => t.radarAxes.consistency),
            avgAxis((t) => t.radarAxes.syllabusDelivery),
            avgAxis((t) => t.radarAxes.appraisal),
            avgAxis((t) => t.radarAxes.cpdReadiness),
          ],
          backgroundColor: 'rgba(79,70,229,0.18)',
          borderColor: '#4f46e5',
          borderWidth: 2,
        },
      ],
    };
  }, [teacherProfiles]);

  // ── CHART 5: Class & Stream Grouped Comparative Chart ───────────────────────
  const classStreamChartData = useMemo(() => {
    const rows = comparative.classStreamRows.filter((r) => r.entries > 0).slice(0, 14);
    return {
      labels: rows.map((r) => r.label),
      datasets: [
        {
          label: 'Stream Mean %',
          data: rows.map((r) => Math.round(r.stats.mean * 10) / 10),
          backgroundColor: '#4f46e5',
          borderRadius: 6,
        },
        {
          label: 'Pass Rate (>=50%)',
          data: rows.map((r) => Math.round(r.stats.passRate * 10) / 10),
          backgroundColor: '#10b981',
          borderRadius: 6,
        },
      ],
    };
  }, [comparative.classStreamRows]);

  // ── CHART 6: Historical KCSE & Grade Trajectory Chart ───────────────────────
  const kcseTrendChartData = useMemo(() => {
    const years = comparative.kcseComparative.years;
    const reg = comparative.kcseComparative.regression;
    return {
      labels: [...years.map((y) => String(y.year)), 'Next KCSE Forecast'],
      datasets: [
        {
          label: 'KCSE Historical Mean',
          data: [...years.map((y) => y.meanScore), null],
          borderColor: '#0ea5e9',
          backgroundColor: 'rgba(14,165,233,0.16)',
          borderWidth: 3,
          pointRadius: 5,
          fill: true,
        },
        {
          label: `KCSE OLS Linear Projection (${reg.equation})`,
          data: [...years.map((_, idx) => Math.round(reg.predict(idx) * 10) / 10), reg.nextForecast],
          borderColor: '#f97316',
          borderDash: [6, 4],
          borderWidth: 2.5,
          pointRadius: 4,
          fill: false,
        },
      ],
    };
  }, [comparative.kcseComparative]);

  const showTeachersBlock = subTab === 'all' || subTab === 'teachers';
  const showLinearBlock = subTab === 'all' || subTab === 'linear';
  const showStreamsBlock = subTab === 'all' || subTab === 'streams';
  const showSchoolBlock = subTab === 'all' || subTab === 'school';

  return (
    <div className="space-y-4">
      {/* ══════════════════════════════════════════════════════════════════════
          EXECUTIVE TEACHER, LINEAR REGRESSION & MULTI-LEVEL COMPARATIVE HEADER
      ══════════════════════════════════════════════════════════════════════ */}
      <div className="bg-white rounded-2xl border border-indigo-200 shadow-sm overflow-hidden">
        <div className="px-4 py-3 bg-gradient-to-r from-indigo-50 via-sky-50 to-emerald-50/70 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-sm">
              <GraduationCap size={18} />
            </span>
            <div>
              <h3 className="text-xs sm:text-sm font-black text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                <span>Faculty Value-Added, Linear Regression &amp; Multi-Level Comparative Analytics</span>
                <Sparkles size={13} className="text-amber-500" />
              </h3>
              <p className="text-[11px] text-slate-500 font-medium">
                Live schema correlation across Teachers × Subjects × Class Streams × Grades × OLS Trend Equations × KCSE History
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {[
              { k: 'all', l: 'All Analytics' },
              { k: 'teachers', l: `Teachers (${teacherProfiles.length})` },
              { k: 'linear', l: 'Linear & Graphical Models' },
              { k: 'streams', l: `Class & Streams (${comparative.classStreamRows.length})` },
              { k: 'school', l: 'Grades, Curriculum & KCSE' },
            ].map((t) => (
              <button
                key={t.k}
                onClick={() => setSubTab(t.k as SubTabKey)}
                className={`px-3 py-1 rounded-lg text-xs font-bold border transition-all ${
                  subTab === t.k
                    ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-indigo-50'
                }`}
              >
                {t.l}
              </button>
            ))}
          </div>
        </div>

        {/* 6 Live Quantitative Summary Strip */}
        <div className="p-3 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 bg-slate-50/50">
          <div className="p-2.5 rounded-xl bg-white border border-indigo-200">
            <div className="text-[10px] font-bold text-indigo-600 uppercase">Evaluated Faculty</div>
            <div className="text-base font-black text-slate-900 mt-0.5">{facultySummary.scoredCount} / {teacherProfiles.length}</div>
            <div className="text-[10px] text-slate-500">Faculty Mean: <strong>{facultySummary.avgMean.toFixed(1)}%</strong></div>
          </div>

          <div className="p-2.5 rounded-xl bg-white border border-emerald-200">
            <div className="text-[10px] font-bold text-emerald-700 uppercase">Top Impact Teacher</div>
            <div className="text-xs font-black text-slate-900 mt-0.5 truncate" title={facultySummary.topTeacher?.name}>
              {facultySummary.topTeacher?.name || '—'}
            </div>
            <div className="text-[10px] text-emerald-700 font-semibold">
              Index {facultySummary.topTeacher?.compositeScore || 0}/100 · {facultySummary.topTeacher?.stats.mean.toFixed(1) || 0}%
            </div>
          </div>

          <div className="p-2.5 rounded-xl bg-white border border-sky-200">
            <div className="text-[10px] font-bold text-sky-700 uppercase">OLS School Slope</div>
            <div className="text-sm font-black text-slate-900 mt-0.5 tabular-nums">
              {comparative.examSeriesTrajectory.regression.slope >= 0 ? '+' : ''}
              {comparative.examSeriesTrajectory.regression.slope.toFixed(2)} pts/exam
            </div>
            <div className="text-[10px] text-slate-500">
              R² = <strong>{(comparative.examSeriesTrajectory.regression.r2 * 100).toFixed(0)}%</strong> · Next <strong>{comparative.examSeriesTrajectory.forecastPoint}%</strong>
            </div>
          </div>

          <div className="p-2.5 rounded-xl bg-white border border-purple-200">
            <div className="text-[10px] font-bold text-purple-700 uppercase">Improving Teachers</div>
            <div className="text-base font-black text-slate-900 mt-0.5">
              {facultySummary.positiveSlopeCount} Rising · {facultySummary.exemplarCount} Top Tier
            </div>
            <div className="text-[10px] text-slate-500">{facultySummary.supportNeeded} need academic coaching</div>
          </div>

          <div className="p-2.5 rounded-xl bg-white border border-amber-200">
            <div className="text-[10px] font-bold text-amber-700 uppercase">Best Class Stream</div>
            <div className="text-xs font-black text-slate-900 mt-0.5 truncate">
              {comparative.classStreamRows[0]?.label || '—'}
            </div>
            <div className="text-[10px] text-amber-800 font-semibold">
              {comparative.classStreamRows[0]?.stats.mean.toFixed(1) || 0}% ({comparative.classStreamRows[0]?.grade || '—'})
            </div>
          </div>

          <div className="p-2.5 rounded-xl bg-white border border-teal-200">
            <div className="text-[10px] font-bold text-teal-700 uppercase">KCSE Benchmark</div>
            <div className="text-base font-black text-slate-900 mt-0.5">
              Best {comparative.kcseComparative.historicalBestMean ? comparative.kcseComparative.historicalBestMean.toFixed(2) : '—'}
            </div>
            <div className="text-[10px] text-slate-500">
              Live Mean <strong>{computed.schoolAvg.toFixed(1)}%</strong> vs Target {comparative.kcseComparative.targetBenchmarkMean.toFixed(0)}%
            </div>
          </div>
        </div>
      </div>

      {/* ══════════════════════════════════════════════════════════════════════
          1. LINEAR REGRESSION & MULTI-DIMENSIONAL GRAPHICAL SUITE
      ══════════════════════════════════════════════════════════════════════ */}
      {showLinearBlock && showCharts && (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
          {/* Linear Progression & OLS Forecast Chart */}
          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex flex-col">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div>
                <h4 className="text-xs font-black uppercase tracking-wider text-slate-800 flex items-center gap-1.5">
                  <TrendingUp size={14} className="text-indigo-600" />
                  Linear Regression Model &amp; Multi-Form Progression
                </h4>
                <p className="text-[11px] text-slate-500">
                  Equation: <code className="font-mono font-bold text-rose-600">{comparative.examSeriesTrajectory.regression.equation}</code> · R² ={' '}
                  <strong>{comparative.examSeriesTrajectory.regression.r2.toFixed(2)}</strong> · Next Forecast:{' '}
                  <strong className="text-emerald-700">{comparative.examSeriesTrajectory.forecastPoint}%</strong>
                </p>
              </div>
              <span className="px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 text-[10px] font-bold">
                {comparative.examSeriesTrajectory.regression.trendLabel}
              </span>
            </div>
            <div className="h-64">
              {comparative.examSeriesTrajectory.labels.length > 0 ? (
                <Line
                  data={linearLineChartData}
                  options={{
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: { legend: { position: 'bottom', labels: { boxWidth: 10, font: { size: 10 } } } },
                    scales: { y: { min: 0, max: 100, ticks: { callback: (v) => `${v}%` } } },
                  }}
                />
              ) : (
                <div className="h-full flex items-center justify-center text-xs text-slate-400 italic">
                  Record multiple exam series (CAT 1, Mid-Term, End-Term) to plot OLS trajectory.
                </div>
              )}
            </div>
          </div>

          {/* 6-Axis Competency Radar & Teacher Scatter Plot */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex flex-col">
              <div className="mb-2">
                <h4 className="text-xs font-black uppercase tracking-wider text-slate-800 flex items-center gap-1.5">
                  <Activity size={14} className="text-emerald-600" />
                  Faculty 6-Axis Competency Radar
                </h4>
                <p className="text-[10px] text-slate-500">Top teacher vs faculty mean benchmark</p>
              </div>
              <div className="h-60">
                <Radar
                  data={facultyRadarData}
                  options={{
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: { legend: { position: 'bottom', labels: { boxWidth: 9, font: { size: 9 } } } },
                    scales: { r: { min: 0, max: 100, ticks: { stepSize: 25, display: false } } },
                  }}
                />
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex flex-col">
              <div className="mb-2">
                <h4 className="text-xs font-black uppercase tracking-wider text-slate-800 flex items-center gap-1.5">
                  <Gauge size={14} className="text-sky-600" />
                  Workload vs Mean Scatter
                </h4>
                <p className="text-[10px] text-slate-500">X = Students/Lessons Load · Y = Mean %</p>
              </div>
              <div className="h-60">
                <Scatter
                  data={teacherScatterData}
                  options={{
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                      legend: { position: 'bottom', labels: { boxWidth: 9, font: { size: 9 } } },
                      tooltip: {
                        callbacks: {
                          label: (ctx: any) => `${ctx.raw?.name || 'Teacher'}: Load ${ctx.raw?.x}, Mean ${ctx.raw?.y}% (Idx ${ctx.raw?.composite})`,
                        },
                      },
                    },
                    scales: {
                      x: { title: { display: true, text: 'Student / Lesson Load', font: { size: 10 } } },
                      y: { min: 0, max: 100, title: { display: true, text: 'Mean %', font: { size: 10 } } },
                    },
                  }}
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════════
          2. MASSIVE TEACHER VALUE-ADDED & PERFORMANCE INTELLIGENCE ENGINE
      ══════════════════════════════════════════════════════════════════════ */}
      {showTeachersBlock && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-4 py-3 bg-gradient-to-r from-indigo-50 via-purple-50/50 to-white border-b border-slate-200 flex flex-wrap items-center justify-between gap-2.5">
            <div>
              <h4 className="text-xs font-black uppercase tracking-wider text-slate-900 flex items-center gap-1.5">
                <Award size={14} className="text-indigo-600" />
                Teacher Performance Matrix, Value-Added Impact &amp; OLS Growth Trajectory
              </h4>
              <p className="text-[11px] text-slate-500">
                Correlates `school_teachers`, `school_subject_teachers`, `teacher_subject_streams`, `school_exam_marks`, `teacher_appraisals`, `teacher_cpd`, `teacher_leaves` &amp; `school_topics` · Click any teacher row for deep-dive modal
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <div className="relative">
                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" size={11} />
                <input
                  value={teacherSearch}
                  onChange={(e) => setTeacherSearch(e.target.value)}
                  placeholder="Search teacher, TSC, subject..."
                  className="pl-7 pr-2.5 py-1 text-xs bg-white border border-slate-200 rounded-lg w-48"
                />
              </div>

              <select
                value={subjectFilter}
                onChange={(e) => setSubjectFilter(e.target.value)}
                className="px-2 py-1 text-xs bg-white border border-slate-200 rounded-lg font-semibold text-slate-700"
              >
                <option value="ALL">All Subjects</option>
                {facultySubjects.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>

              <select
                value={tierFilter}
                onChange={(e) => setTierFilter(e.target.value)}
                className="px-2 py-1 text-xs bg-white border border-slate-200 rounded-lg font-semibold text-slate-700"
              >
                <option value="ALL">All Tiers</option>
                {['Exemplar (A+)', 'High Impact', 'Proficient', 'Developing', 'Needs Support'].map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>

              <button
                onClick={() => setShowOnlyActiveTeachers((v) => !v)}
                className={`px-2.5 py-1 text-xs font-semibold rounded-lg border ${
                  showOnlyActiveTeachers ? 'bg-indigo-50 text-indigo-700 border-indigo-200' : 'bg-white text-slate-600 border-slate-200'
                }`}
              >
                {showOnlyActiveTeachers ? 'Assigned/Scored Only' : `All Staff (${teacherProfiles.length})`}
              </button>

              <a
                href="/dashboard/teachers/performance"
                target="_blank"
                rel="noopener noreferrer"
                className="px-2.5 py-1 text-xs font-semibold rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white inline-flex items-center gap-1"
              >
                <span>Teacher Hub</span>
                <ExternalLink size={11} />
              </a>
            </div>
          </div>

          {showCharts && teacherProfiles.some((t) => t.totalEntries > 0) && (
            <div className="p-4 border-b border-slate-100 bg-slate-50/40">
              <div className="text-[11px] font-bold text-slate-600 mb-2">
                Top 12 Faculty: Subject Class Mean % vs Composite Performance Score (School Benchmark: {computed.schoolAvg.toFixed(1)}%)
              </div>
              <div className="h-52">
                <Bar
                  data={teacherBarChartData}
                  options={{
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: { legend: { position: 'bottom', labels: { boxWidth: 10, font: { size: 10 } } } },
                    scales: { y: { min: 0, max: 100 } },
                  }}
                />
              </div>
            </div>
          )}

          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-indigo-600 text-white text-[10px] uppercase tracking-wider font-semibold">
                <tr>
                  <th className="py-2 px-3 text-left">#</th>
                  <th className="py-2 px-3 text-left">Teacher &amp; Portfolio</th>
                  <th className="py-2 px-3 text-left">Subjects &amp; Streams</th>
                  <th className="py-2 px-3 text-right cursor-pointer hover:bg-white/10" onClick={() => toggleSort('entries')}>
                    <span className="inline-flex items-center gap-1">Marks <ArrowUpDown size={9} /></span>
                  </th>
                  <th className="py-2 px-3 text-right cursor-pointer hover:bg-white/10" onClick={() => toggleSort('mean')}>
                    <span className="inline-flex items-center gap-1">Mean % <ArrowUpDown size={9} /></span>
                  </th>
                  <th className="py-2 px-3 text-center">Grade</th>
                  <th className="py-2 px-3 text-right cursor-pointer hover:bg-white/10" onClick={() => toggleSort('pass')}>
                    <span className="inline-flex items-center gap-1">Pass % <ArrowUpDown size={9} /></span>
                  </th>
                  <th className="py-2 px-3 text-center cursor-pointer hover:bg-white/10" onClick={() => toggleSort('vaSchool')}>
                    <span className="inline-flex items-center gap-1">vs School / Nat <ArrowUpDown size={9} /></span>
                  </th>
                  <th className="py-2 px-3 text-center cursor-pointer hover:bg-white/10" onClick={() => toggleSort('slope')}>
                    <span className="inline-flex items-center gap-1">Linear Slope <ArrowUpDown size={9} /></span>
                  </th>
                  <th className="py-2 px-3 text-center">Syllabus / Load</th>
                  <th className="py-2 px-3 text-center cursor-pointer hover:bg-white/10" onClick={() => toggleSort('appraisal')}>
                    <span className="inline-flex items-center gap-1">Apr / CPD <ArrowUpDown size={9} /></span>
                  </th>
                  <th className="py-2 px-3 text-center cursor-pointer hover:bg-white/10" onClick={() => toggleSort('composite')}>
                    <span className="inline-flex items-center gap-1">Index &amp; Tier <ArrowUpDown size={9} /></span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredTeachers.length === 0 ? (
                  <tr>
                    <td colSpan={12} className="py-8 text-center text-slate-400 italic">
                      No matching teacher performance records found for the active filter.
                    </td>
                  </tr>
                ) : (
                  filteredTeachers.map((t, idx) => {
                    const gp = GRADE_PALETTE[t.grade] || { color: '#475569', bg: '#f1f5f9', border: '#cbd5e1' };
                    return (
                      <tr
                        key={t.id}
                        onClick={() => setSelectedTeacher(t)}
                        className="hover:bg-indigo-50/50 cursor-pointer transition-colors odd:bg-white even:bg-slate-50/50"
                      >
                        <td className="py-2 px-3 text-slate-400 font-bold tabular-nums">{idx + 1}</td>
                        <td className="py-2 px-3">
                          <div className="font-bold text-slate-900 flex items-center gap-1.5">
                            <span>{t.name}</span>
                            {t.isClassTeacher && (
                              <span className="px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-200 text-[9px] font-bold">
                                CT {t.classTeacherOf || ''}
                              </span>
                            )}
                            {t.onLeaveNow && (
                              <span className="px-1.5 py-0.5 rounded bg-rose-50 text-rose-700 border border-rose-200 text-[9px] font-bold">
                                On Leave
                              </span>
                            )}
                          </div>
                          <div className="text-[10px] text-slate-500">
                            TSC: <span className="font-mono">{t.tscNo}</span> · {t.specialization}
                          </div>
                        </td>
                        <td className="py-2 px-3 max-w-[200px]">
                          <div className="flex flex-wrap gap-1">
                            {t.uniqueSubjects.slice(0, 3).map((s) => (
                              <span key={s} className="px-1.5 py-0.5 rounded bg-sky-50 text-sky-800 border border-sky-200 text-[10px] font-semibold">
                                {s}
                              </span>
                            ))}
                            {t.uniqueSubjects.length > 3 && (
                              <span className="text-[10px] text-slate-400 font-semibold">+{t.uniqueSubjects.length - 3}</span>
                            )}
                            {t.uniqueSubjects.length === 0 && <span className="text-slate-400 italic text-[10px]">No subject link</span>}
                          </div>
                          {t.uniqueForms.length > 0 && (
                            <div className="text-[10px] text-slate-400 truncate mt-0.5">
                              {t.uniqueForms.join(', ')} {t.uniqueStreams.length ? `· ${t.uniqueStreams.join(', ')}` : ''}
                            </div>
                          )}
                        </td>
                        <td className="py-2 px-3 text-right tabular-nums">
                          <div className="font-bold text-slate-800">{t.totalEntries}</div>
                          <div className="text-[10px] text-slate-400">{t.studentCount} stds</div>
                        </td>
                        <td className="py-2 px-3 text-right tabular-nums">
                          <div className="font-black text-slate-900">{t.totalEntries > 0 ? `${t.stats.mean.toFixed(1)}%` : '—'}</div>
                          {t.totalEntries > 1 && (
                            <div className="text-[10px] text-slate-400">SD {t.stats.stdDev.toFixed(1)} · CV {t.stats.cv.toFixed(0)}%</div>
                          )}
                        </td>
                        <td className="py-2 px-3 text-center">
                          <span
                            style={{ color: gp.color, background: gp.bg, borderColor: gp.border }}
                            className="px-2 py-0.5 rounded border text-[10px] font-black"
                          >
                            {t.grade} ({t.points})
                          </span>
                        </td>
                        <td className="py-2 px-3 text-right tabular-nums font-bold text-slate-700">
                          {t.totalEntries > 0 ? `${t.stats.passRate.toFixed(0)}%` : '—'}
                          {t.totalEntries > 0 && (
                            <div className="text-[10px] text-emerald-600 font-semibold">{t.stats.excellenceRate.toFixed(0)}% A-tier</div>
                          )}
                        </td>
                        <td className="py-2 px-3 text-center">
                          <div className="flex flex-col items-center gap-0.5">
                            <DeltaBadge val={t.totalEntries > 0 ? t.valueAddedVsSchool : null} />
                            <DeltaBadge val={t.totalEntries > 0 ? t.valueAddedVsNational : null} />
                          </div>
                        </td>
                        <td className="py-2 px-3 text-center">
                          <MiniSparkline points={t.seriesPoints} slope={t.regression.slope} />
                        </td>
                        <td className="py-2 px-3 text-center tabular-nums">
                          <div className="font-bold text-slate-700">{t.topicsTotal > 0 ? `${t.syllabusPct.toFixed(0)}%` : `${t.schemesCount} sch`}</div>
                          <div className="text-[10px] text-slate-400">{t.weeklyLessons} lessons/wk</div>
                        </td>
                        <td className="py-2 px-3 text-center tabular-nums">
                          <div className="font-bold text-slate-800">{t.appraisalRating ? `${t.appraisalRating.toFixed(1)}/5 ★` : '—'}</div>
                          <div className="text-[10px] text-indigo-600 font-semibold">{t.cpdHours}h CPD · {t.leaveDays}d lv</div>
                        </td>
                        <td className="py-2 px-3 text-center">
                          <div className="font-black text-sm text-indigo-700 tabular-nums">{t.compositeScore}</div>
                          <TierBadge tier={t.tier} />
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════════
          3. CLASS & STREAM PARITY LEADERBOARD + SUBJECT × STREAM HEATMAP
      ══════════════════════════════════════════════════════════════════════ */}
      {showStreamsBlock && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
            {/* Stream Leaderboard Table */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex flex-col">
              <div className="px-4 py-3 bg-gradient-to-r from-cyan-50 via-sky-50 to-white border-b border-slate-200 flex items-center justify-between">
                <div>
                  <h4 className="text-xs font-black uppercase tracking-wider text-slate-900 flex items-center gap-1.5">
                    <GitBranch size={14} className="text-cyan-600" />
                    Class &amp; Stream Head-to-Head Leaderboard
                  </h4>
                  <p className="text-[11px] text-slate-500">
                    Compares every Form × Stream cohort, KNEC Best-7 Points, Parity vs Form Mean, OLS Slope &amp; Subject Extremes
                  </p>
                </div>
                <button
                  onClick={() => onInspectTable('school_streams')}
                  className="px-2.5 py-1 rounded-lg bg-cyan-600 text-white text-xs font-semibold"
                >
                  Inspect Streams
                </button>
              </div>
              <div className="overflow-x-auto max-h-96">
                <table className="w-full text-xs">
                  <thead className="sticky top-0 bg-cyan-600 text-white text-[10px] uppercase font-semibold">
                    <tr>
                      <th className="py-2 px-3 text-left">#</th>
                      <th className="py-2 px-3 text-left">Class Stream &amp; CT</th>
                      <th className="py-2 px-3 text-center">Roll (M/F)</th>
                      <th className="py-2 px-3 text-right">Mean %</th>
                      <th className="py-2 px-3 text-center">Pts / Grade</th>
                      <th className="py-2 px-3 text-center">vs Form</th>
                      <th className="py-2 px-3 text-center">Slope</th>
                      <th className="py-2 px-3 text-left">Top / Weak Subject</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {comparative.classStreamRows.map((cs, idx) => (
                      <tr key={`${cs.formId}-${cs.streamId}`} className="hover:bg-cyan-50/40">
                        <td className="py-2 px-3 text-slate-400 font-bold">{idx + 1}</td>
                        <td className="py-2 px-3">
                          <div className="font-bold text-slate-900">{cs.label}</div>
                          <div className="text-[10px] text-slate-500">CT: {cs.classTeacher}</div>
                        </td>
                        <td className="py-2 px-3 text-center tabular-nums">
                          <span className="font-bold">{cs.studentCount}</span>{' '}
                          <span className="text-[10px] text-slate-400">({cs.boysCount}M/{cs.girlsCount}F)</span>
                        </td>
                        <td className="py-2 px-3 text-right font-black text-slate-900 tabular-nums">
                          {cs.entries > 0 ? `${cs.stats.mean.toFixed(1)}%` : '—'}
                          <div className="text-[10px] text-slate-400 font-normal">{cs.entries} marks</div>
                        </td>
                        <td className="py-2 px-3 text-center font-bold">
                          {cs.entries > 0 ? `${cs.meanPoints.toFixed(1)} (${cs.grade})` : '—'}
                        </td>
                        <td className="py-2 px-3 text-center">
                          <DeltaBadge val={cs.entries > 0 ? cs.valueAddedVsForm : null} />
                        </td>
                        <td className="py-2 px-3 text-center font-bold tabular-nums">
                          {cs.regression.slope >= 0 ? (
                            <span className="text-emerald-700">+{cs.regression.slope.toFixed(1)}</span>
                          ) : (
                            <span className="text-rose-700">{cs.regression.slope.toFixed(1)}</span>
                          )}
                        </td>
                        <td className="py-2 px-3 text-[10px]">
                          {cs.topSubject ? (
                            <div>
                              <span className="text-emerald-700 font-semibold">▲ {cs.topSubject.name} ({cs.topSubject.mean.toFixed(0)}%)</span>
                              {cs.weakSubject && (
                                <div className="text-rose-600">▼ {cs.weakSubject.name} ({cs.weakSubject.mean.toFixed(0)}%)</div>
                              )}
                            </div>
                          ) : '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Stream Comparison Grouped Bar Graph */}
            {showCharts && (
              <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex flex-col">
                <div className="mb-3">
                  <h4 className="text-xs font-black uppercase tracking-wider text-slate-800 flex items-center gap-1.5">
                    <BarChart3 size={14} className="text-indigo-600" />
                    Stream vs Stream Mean &amp; Pass Rate Comparison
                  </h4>
                  <p className="text-[11px] text-slate-500">
                    Side-by-side cohort parity check across active classes and streams
                  </p>
                </div>
                <div className="flex-1 min-h-[280px]">
                  <Bar
                    data={classStreamChartData}
                    options={{
                      responsive: true,
                      maintainAspectRatio: false,
                      plugins: { legend: { position: 'bottom', labels: { boxWidth: 10, font: { size: 10 } } } },
                      scales: { y: { min: 0, max: 100, ticks: { callback: (v) => `${v}%` } } },
                    }}
                  />
                </div>
              </div>
            )}
          </div>

          {/* Subject × Class Stream Parity Heatmap */}
          {comparative.streamKeys.length > 0 && comparative.subjectStreamMatrix.length > 0 && (
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="px-4 py-2.5 bg-gradient-to-r from-teal-50 via-emerald-50 to-white border-b border-slate-200 flex items-center justify-between">
                <div>
                  <h4 className="text-xs font-black uppercase tracking-wider text-slate-900">
                    Subject × Class Stream Parity Matrix (Disparity Hotspot Detector)
                  </h4>
                  <p className="text-[11px] text-slate-500">
                    Highlights mean gaps between streams teaching the same subject — large Parity Spread indicates coaching opportunity
                  </p>
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead className="bg-teal-600 text-white text-[10px] uppercase font-semibold">
                    <tr>
                      <th className="py-2 px-3 text-left">Subject</th>
                      <th className="py-2 px-3 text-right">School Mean</th>
                      {comparative.streamKeys.map((sk) => (
                        <th key={sk.key} className="py-2 px-2.5 text-center whitespace-nowrap">{sk.label}</th>
                      ))}
                      <th className="py-2 px-3 text-center">Parity Spread</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {comparative.subjectStreamMatrix.map((row) => (
                      <tr key={row.subjectId} className="hover:bg-teal-50/30">
                        <td className="py-1.5 px-3 font-bold text-slate-900 whitespace-nowrap">{row.subjectName}</td>
                        <td className="py-1.5 px-3 text-right font-bold tabular-nums">{row.schoolMean.toFixed(1)}%</td>
                        {comparative.streamKeys.map((sk) => {
                          const cell = row.streamCells[sk.key];
                          if (!cell) return <td key={sk.key} className="py-1.5 px-2.5 text-center text-slate-300">—</td>;
                          const cellBg =
                            cell.mean >= 70
                              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                              : cell.mean >= 50
                              ? 'bg-sky-50 text-sky-800 border-sky-200'
                              : 'bg-rose-50 text-rose-800 border-rose-200';
                          return (
                            <td key={sk.key} className="py-1.5 px-2 text-center">
                              <span className={`inline-block px-2 py-0.5 rounded border text-[10px] font-bold tabular-nums ${cellBg}`}>
                                {cell.mean.toFixed(0)}% ({cell.grade})
                              </span>
                            </td>
                          );
                        })}
                        <td className="py-1.5 px-3 text-center">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                              row.paritySpread >= 15
                                ? 'bg-rose-100 text-rose-800 border-rose-300'
                                : row.paritySpread >= 8
                                ? 'bg-amber-100 text-amber-800 border-amber-300'
                                : 'bg-emerald-100 text-emerald-800 border-emerald-300'
                            }`}
                          >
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
          4. GRADE / FORM COMPARISON, CURRICULUM PARITY & HISTORICAL KCSE
      ══════════════════════════════════════════════════════════════════════ */}
      {showSchoolBlock && (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="px-4 py-2.5 bg-gradient-to-r from-blue-50 via-indigo-50 to-white border-b border-slate-200 flex items-center justify-between">
              <div>
                <h4 className="text-xs font-black uppercase tracking-wider text-slate-900 flex items-center gap-1.5">
                  <Layers size={14} className="text-blue-600" />
                  Grade / Form Comprehensive Comparison Matrix (Academics × Parity × Gender × Finance × Discipline)
                </h4>
              </div>
              <button
                onClick={() => onInspectTable('school_forms')}
                className="px-2.5 py-1 rounded-lg bg-blue-600 text-white text-xs font-semibold"
              >
                Inspect Grades
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-blue-600 text-white text-[10px] uppercase font-semibold">
                  <tr>
                    <th className="py-2 px-3 text-left">Form / Grade</th>
                    <th className="py-2 px-3 text-center">System</th>
                    <th className="py-2 px-3 text-center">Roll</th>
                    <th className="py-2 px-3 text-right">Mean % (Median)</th>
                    <th className="py-2 px-3 text-center">Grade</th>
                    <th className="py-2 px-3 text-center">Boys vs Girls</th>
                    <th className="py-2 px-3 text-center">Stream Parity Spread</th>
                    <th className="py-2 px-3 text-center">Linear Slope</th>
                    <th className="py-2 px-3 text-right">Fee Rate %</th>
                    <th className="py-2 px-3 text-center">Alerts</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {comparative.formGradeRows.map((fr) => (
                    <tr key={fr.form.id} className="hover:bg-blue-50/40">
                      <td className="py-2 px-3 font-bold text-slate-900">{fr.formName}</td>
                      <td className="py-2 px-3 text-center">
                        <span className="px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-200 text-[10px] font-semibold">
                          {fr.system}
                        </span>
                      </td>
                      <td className="py-2 px-3 text-center font-bold tabular-nums">{fr.studentCount}</td>
                      <td className="py-2 px-3 text-right tabular-nums">
                        <span className="font-black text-slate-900">{fr.entries > 0 ? `${fr.stats.mean.toFixed(1)}%` : '—'}</span>{' '}
                        <span className="text-[10px] text-slate-400">({fr.stats.median.toFixed(0)}%)</span>
                      </td>
                      <td className="py-2 px-3 text-center font-bold">{fr.grade}</td>
                      <td className="py-2 px-3 text-center text-[11px] tabular-nums">
                        <span className="text-blue-700 font-semibold">{fr.boysMean.toFixed(1)}% M</span> vs{' '}
                        <span className="text-rose-700 font-semibold">{fr.girlsMean.toFixed(1)}% F</span>
                      </td>
                      <td className="py-2 px-3 text-center text-[10px]">
                        {fr.bestStream ? (
                          <div>
                            <span className="font-bold text-slate-800">Δ {fr.paritySpread.toFixed(1)}%</span>
                            <div className="text-slate-500">{fr.bestStream.name} ({fr.bestStream.mean.toFixed(0)}%) vs {fr.weakestStream?.name} ({fr.weakestStream?.mean.toFixed(0)}%)</div>
                          </div>
                        ) : 'Single stream'}
                      </td>
                      <td className="py-2 px-3 text-center font-bold tabular-nums">
                        <DeltaBadge val={fr.entries > 0 ? fr.regression.slope : null} suffix=" pts" />
                      </td>
                      <td className="py-2 px-3 text-right tabular-nums">
                        <div className="font-bold text-emerald-700">{fr.feePct.toFixed(0)}%</div>
                        <div className="text-[10px] text-slate-400">{fmtKES(fr.feeCollected)}</div>
                      </td>
                      <td className="py-2 px-3 text-center font-bold text-rose-700 tabular-nums">{fr.disciplineCount}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Curriculum / Gender Parity vs Historical KCSE Regression */}
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
            <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
              <h4 className="text-xs font-black uppercase tracking-wider text-slate-900 mb-3">
                Curriculum Systems &amp; Gender Cohort Comparatives
              </h4>
              <div className="space-y-2.5">
                {comparative.curriculumComparison.map((c) => (
                  <div key={c.label} className="p-3 rounded-xl border border-slate-200 bg-slate-50/50 flex items-center justify-between gap-3">
                    <div>
                      <div className="text-xs font-bold text-slate-900">{c.label}</div>
                      <div className="text-[11px] text-slate-500">
                        {c.students} students · {c.entries} recorded entries
                      </div>
                    </div>
                    <div className="text-right tabular-nums">
                      <div className="text-sm font-black text-indigo-700">{c.mean.toFixed(1)}%</div>
                      <div className="text-[10px] text-emerald-700 font-semibold">Pass Rate: {c.passRate.toFixed(1)}%</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {showCharts && (
              <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex flex-col">
                <div className="mb-2 flex items-center justify-between">
                  <div>
                    <h4 className="text-xs font-black uppercase tracking-wider text-slate-900">
                      Historical School KCSE Mean Trajectory &amp; Linear Forecast
                    </h4>
                    <p className="text-[11px] text-slate-500">
                      {comparative.kcseComparative.years.length > 0
                        ? `OLS Fit: ${comparative.kcseComparative.regression.equation} · Forecast: ${comparative.kcseComparative.predictedNextMean}`
                        : 'Log historical years in `school_kcse_history` to unlock longitudinal KCSE forecasting'}
                    </p>
                  </div>
                  <button
                    onClick={() => onInspectTable('school_kcse_history')}
                    className="px-2 py-0.5 rounded bg-sky-600 text-white text-[10px] font-semibold"
                  >
                    KCSE History
                  </button>
                </div>
                <div className="flex-1 min-h-[210px]">
                  {comparative.kcseComparative.years.length > 0 ? (
                    <Line
                      data={kcseTrendChartData}
                      options={{
                        responsive: true,
                        maintainAspectRatio: false,
                        plugins: { legend: { position: 'bottom', labels: { boxWidth: 10, font: { size: 10 } } } },
                      }}
                    />
                  ) : (
                    <div className="h-full flex items-center justify-center text-xs text-slate-400 italic">
                      No rows found in `school_kcse_history` yet. Current 2026 live mean: {computed.schoolAvg.toFixed(1)}%
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════════
          5. TEACHER DEEP-DIVE ANALYTICS MODAL (CLICK ANY TEACHER ROW)
      ══════════════════════════════════════════════════════════════════════ */}
      {selectedTeacher && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl border border-slate-200 border-t-[3px] border-t-indigo-600 shadow-2xl w-full max-w-4xl max-h-[82vh] flex flex-col overflow-hidden">
            <div className="px-4 py-2.5 bg-gradient-to-r from-indigo-50 via-blue-50 to-white border-b border-slate-200 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white font-bold text-sm flex items-center justify-center shrink-0">
                  {selectedTeacher.initials}
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm font-bold text-slate-900 truncate flex items-center gap-2">
                    <span>{selectedTeacher.name}</span>
                    <TierBadge tier={selectedTeacher.tier} />
                  </h3>
                  <p className="text-[11px] text-slate-500 truncate">
                    TSC: {selectedTeacher.tscNo} · {selectedTeacher.specialization} · {selectedTeacher.qualification} · Index {selectedTeacher.compositeScore}/100
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <a
                  href={`/dashboard/teachers/performance?focusTable=school_teachers&focusId=${selectedTeacher.id}&focusCol=id`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-2.5 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold inline-flex items-center gap-1"
                >
                  <span>Teacher File</span>
                  <ExternalLink size={11} />
                </a>
                <button
                  onClick={() => setSelectedTeacher(null)}
                  className="p-1.5 rounded-lg bg-white border border-indigo-200 text-indigo-700 hover:bg-indigo-50"
                >
                  <X size={15} />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {/* Teacher KPI Cards */}
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                <div className="p-2.5 rounded-xl bg-indigo-50 border border-indigo-200">
                  <div className="text-[10px] font-bold text-indigo-700 uppercase">Class Mean</div>
                  <div className="text-base font-black text-indigo-950">{selectedTeacher.stats.mean.toFixed(1)}% ({selectedTeacher.grade})</div>
                  <div className="text-[10px] text-indigo-700">{selectedTeacher.totalEntries} marks · {selectedTeacher.studentCount} stds</div>
                </div>
                <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200">
                  <div className="text-[10px] font-bold text-emerald-700 uppercase">Value-Added</div>
                  <div className="text-base font-black text-emerald-950">
                    {selectedTeacher.valueAddedVsSchool >= 0 ? '+' : ''}{selectedTeacher.valueAddedVsSchool.toFixed(1)}% School
                  </div>
                  <div className="text-[10px] text-emerald-700">
                    {selectedTeacher.valueAddedVsNational >= 0 ? '+' : ''}{selectedTeacher.valueAddedVsNational.toFixed(1)}% National
                  </div>
                </div>
                <div className="p-2.5 rounded-xl bg-sky-50 border border-sky-200">
                  <div className="text-[10px] font-bold text-sky-700 uppercase">OLS Trajectory</div>
                  <div className="text-sm font-black text-sky-950">
                    {selectedTeacher.regression.slope >= 0 ? '+' : ''}{selectedTeacher.regression.slope.toFixed(2)}/exam
                  </div>
                  <div className="text-[10px] text-sky-700">Forecast: {selectedTeacher.regression.nextForecast}%</div>
                </div>
                <div className="p-2.5 rounded-xl bg-purple-50 border border-purple-200">
                  <div className="text-[10px] font-bold text-purple-700 uppercase">HR &amp; Appraisal</div>
                  <div className="text-base font-black text-purple-950">
                    {selectedTeacher.appraisalRating ? `${selectedTeacher.appraisalRating.toFixed(1)}/5 ★` : 'Pending'}
                  </div>
                  <div className="text-[10px] text-purple-700">{selectedTeacher.cpdHours}h CPD · {selectedTeacher.leaveDays}d leave</div>
                </div>
                <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200">
                  <div className="text-[10px] font-bold text-amber-700 uppercase">Load &amp; Salary</div>
                  <div className="text-base font-black text-amber-950">{selectedTeacher.weeklyLessons} lessons/wk</div>
                  <div className="text-[10px] text-amber-800">
                    {selectedTeacher.grossSalary > 0 ? fmtKES(selectedTeacher.grossSalary) : `${selectedTeacher.schemesCount} schemes`}
                  </div>
                </div>
              </div>

              {/* Teacher Charts: Linear Trajectory + 6-Axis Radar */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                <div className="rounded-xl border border-slate-200 p-3">
                  <div className="text-xs font-bold text-slate-800 mb-1">
                    Linear Trendline ({selectedTeacher.regression.equation} · R² = {selectedTeacher.regression.r2.toFixed(2)})
                  </div>
                  <div className="h-48">
                    {selectedTeacher.seriesPoints.length > 0 ? (
                      <Line
                        data={{
                          labels: [...selectedTeacher.seriesPoints.map((p) => p.label), 'Forecast'],
                          datasets: [
                            {
                              label: 'Teacher Mean %',
                              data: [...selectedTeacher.seriesPoints.map((p) => Math.round(p.mean * 10) / 10), null],
                              borderColor: '#4f46e5',
                              backgroundColor: 'rgba(79,70,229,0.12)',
                              fill: true,
                              tension: 0.2,
                            },
                            {
                              label: 'Linear Fit',
                              data: [
                                ...selectedTeacher.seriesPoints.map((_, idx) => Math.round(selectedTeacher.regression.predict(idx) * 10) / 10),
                                selectedTeacher.regression.nextForecast,
                              ],
                              borderColor: '#e11d48',
                              borderDash: [5, 4],
                            },
                          ],
                        }}
                        options={{
                          responsive: true,
                          maintainAspectRatio: false,
                          scales: { y: { min: 0, max: 100 } },
                        }}
                      />
                    ) : (
                      <div className="h-full flex items-center justify-center text-xs text-slate-400 italic">No chronological exam marks yet.</div>
                    )}
                  </div>
                </div>

                <div className="rounded-xl border border-slate-200 p-3">
                  <div className="text-xs font-bold text-slate-800 mb-1">6-Axis Teacher Competency Profile</div>
                  <div className="h-48">
                    <Radar
                      data={{
                        labels: ['Mean', 'Pass %', 'Consistency', 'Syllabus', 'Appraisal', 'CPD'],
                        datasets: [
                          {
                            label: selectedTeacher.name,
                            data: [
                              selectedTeacher.radarAxes.academicMean,
                              selectedTeacher.radarAxes.passRate,
                              selectedTeacher.radarAxes.consistency,
                              selectedTeacher.radarAxes.syllabusDelivery,
                              selectedTeacher.radarAxes.appraisal,
                              selectedTeacher.radarAxes.cpdReadiness,
                            ],
                            backgroundColor: 'rgba(79,70,229,0.2)',
                            borderColor: '#4f46e5',
                          },
                        ],
                      }}
                      options={{
                        responsive: true,
                        maintainAspectRatio: false,
                        scales: { r: { min: 0, max: 100, ticks: { stepSize: 25, display: false } } },
                      }}
                    />
                  </div>
                </div>
              </div>

              {/* Per Subject-Form-Stream Breakdown Table */}
              <div className="rounded-xl border border-slate-200 overflow-hidden">
                <div className="px-3 py-2 bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-800">
                  Subject × Class × Stream Allocation Performance ({selectedTeacher.subjectSlices.length} slices)
                </div>
                <table className="w-full text-xs">
                  <thead className="bg-indigo-600 text-white text-[10px] uppercase">
                    <tr>
                      <th className="py-1.5 px-3 text-left">Subject</th>
                      <th className="py-1.5 px-3 text-left">Form</th>
                      <th className="py-1.5 px-3 text-left">Stream</th>
                      <th className="py-1.5 px-3 text-right">Entries</th>
                      <th className="py-1.5 px-3 text-right">Mean %</th>
                      <th className="py-1.5 px-3 text-center">Grade</th>
                      <th className="py-1.5 px-3 text-right">Pass %</th>
                      <th className="py-1.5 px-3 text-center">vs School</th>
                      <th className="py-1.5 px-3 text-center">vs Nat</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {selectedTeacher.subjectSlices.map((s, idx) => (
                      <tr key={idx}>
                        <td className="py-1.5 px-3 font-bold text-slate-900">{s.subjectName}</td>
                        <td className="py-1.5 px-3 text-slate-600">{s.formName}</td>
                        <td className="py-1.5 px-3 text-slate-600">{s.streamName}</td>
                        <td className="py-1.5 px-3 text-right tabular-nums">{s.entries}</td>
                        <td className="py-1.5 px-3 text-right font-bold tabular-nums">{s.entries > 0 ? `${s.mean.toFixed(1)}%` : '—'}</td>
                        <td className="py-1.5 px-3 text-center font-bold">{s.grade}</td>
                        <td className="py-1.5 px-3 text-right tabular-nums">{s.entries > 0 ? `${s.passRate.toFixed(0)}%` : '—'}</td>
                        <td className="py-1.5 px-3 text-center"><DeltaBadge val={s.entries > 0 ? s.vsSchool : null} /></td>
                        <td className="py-1.5 px-3 text-center"><DeltaBadge val={s.entries > 0 ? s.vsNational : null} /></td>
                      </tr>
                    ))}
                    {selectedTeacher.subjectSlices.length === 0 && (
                      <tr>
                        <td colSpan={9} className="py-6 text-center text-slate-400 italic">No active subject allocations found for this staff member.</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
