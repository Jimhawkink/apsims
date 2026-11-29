'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import ExcelJS from 'exceljs';
import toast, { Toaster } from 'react-hot-toast';
import {
  Award,
  TrendingUp,
  TrendingDown,
  Users,
  BarChart3,
  Activity,
  RefreshCw,
  FileSpreadsheet,
  FileText,
  Printer,
  Target,
  AlertTriangle,
  Sparkles,
  CheckCircle2,
  BookOpen,
  Sigma,
  GitBranch,
  Layers,
  Eye,
  EyeOff,
} from 'lucide-react';
import { GRADE_PALETTE, PrincipalReportPayload } from '@/components/exams/principal-report/types';
import { fetchClientPrincipalFallback } from '@/components/exams/principal-report/fetchClientFallback';
import {
  computeAcademicSnapshot,
  buildMassiveTeacherIntelligence,
  buildClassStreamGradeSchoolComparison,
} from '@/components/exams/principal-report/AnalyticsMathEngine';
import { TeacherAndComparativeWorkbench } from '@/components/exams/principal-report/TeacherAndComparativeWorkbench';
import { TableInspectorModal } from '@/components/exams/principal-report/DatabaseExplorerAndModals';
import { UltraCompactCard } from '@/components/exams/shared/UltraCompactCard';

type PerfTab = 'suite' | 'math' | 'league' | 'podium';

const NATIONAL_MEAN = 62;

function ScoreRing({ score, size = 68 }: { score: number; size?: number }) {
  const r = (size - 10) / 2;
  const circ = 2 * Math.PI * r;
  const dash = (Math.min(100, Math.max(0, score)) / 100) * circ;
  const color = score >= 75 ? '#10b981' : score >= 55 ? '#4f46e5' : score >= 40 ? '#f59e0b' : '#e11d48';
  return (
    <div className="relative flex flex-col items-center justify-center shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} style={{ transform: 'rotate(-90deg)', position: 'absolute', inset: 0 }}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#e2e8f0" strokeWidth="7" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth="7"
          strokeLinecap="round"
          strokeDasharray={`${dash} ${circ}`}
        />
      </svg>
      <div className="relative z-10 text-center">
        <div className="text-base font-black leading-none" style={{ color }}>{score}</div>
        <div className="text-[8px] font-bold text-slate-400 uppercase mt-0.5">Index</div>
      </div>
    </div>
  );
}

export default function TeacherPerformancePage() {
  const [payload, setPayload] = useState<PrincipalReportPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [exportingExcel, setExportingExcel] = useState(false);

  // Global Analytical Filters
  const [selTerm, setSelTerm] = useState<string>('ALL');
  const [selForm, setSelForm] = useState<string>('');
  const [selStream, setSelStream] = useState<string>('');
  const [selExamType, setSelExamType] = useState<string>('ALL');
  const [showCharts, setShowCharts] = useState<boolean>(true);
  const [activeTab, setActiveTab] = useState<PerfTab>('suite');
  const [inspectTableName, setInspectTableName] = useState<string | null>(null);

  const loadAll = useCallback(async (isManual = false) => {
    if (isManual) setRefreshing(true);
    else setLoading(true);
    try {
      const res = await fetch('/api/exams/principal-report', { credentials: 'include', cache: 'no-store' });
      const data: PrincipalReportPayload = res.ok ? await res.json() : await fetchClientPrincipalFallback();
      setPayload(data);
    } catch (err: any) {
      toast.error(err?.message || 'Failed to sync teacher analytics schema');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadAll(false);
  }, [loadAll]);

  const examTypeOptions = useMemo(() => {
    if (!payload) return [];
    const set = new Set<string>();
    payload.examTypes.forEach((et) => et.exam_name && set.add(et.exam_name));
    payload.examMarks.forEach((m) => m.exam_type && set.add(m.exam_type));
    return Array.from(set);
  }, [payload]);

  const filters = useMemo(
    () => ({ selTerm, selForm, selStream, selExamType }),
    [selTerm, selForm, selStream, selExamType]
  );

  const computed = useMemo(() => {
    if (!payload) return null;
    return computeAcademicSnapshot(payload, filters);
  }, [payload, filters]);

  const teacherProfiles = useMemo(() => {
    if (!payload || !computed) return [];
    return buildMassiveTeacherIntelligence(payload, computed, filters);
  }, [payload, computed, filters]);

  const comparative = useMemo(() => {
    if (!payload || !computed) return null;
    return buildClassStreamGradeSchoolComparison(payload, computed);
  }, [payload, computed]);

  const summary = useMemo(() => {
    const scored = teacherProfiles.filter((t) => t.totalEntries > 0);
    const exemplar = teacherProfiles.filter((t) => t.compositeScore >= 75).length;
    const atRisk = teacherProfiles.filter((t) => t.totalEntries > 0 && t.compositeScore < 45).length;
    const avgComp = teacherProfiles.length
      ? Math.round(teacherProfiles.reduce((s, t) => s + t.compositeScore, 0) / teacherProfiles.length)
      : 0;
    const totalCpd = teacherProfiles.reduce((s, t) => s + t.cpdHours, 0);
    const totalLeave = teacherProfiles.reduce((s, t) => s + t.leaveDays, 0);
    const onLeave = teacherProfiles.filter((t) => t.onLeaveNow).length;
    const rising = scored.filter((t) => t.regression.slope > 0.4).length;
    return { scoredCount: scored.length, exemplar, atRisk, avgComp, totalCpd, totalLeave, onLeave, rising };
  }, [teacherProfiles]);

  // ─── Ultra Multi-Sheet Colorful Excel Export ────────────────────────────────
  const exportUltraExcel = async () => {
    if (!payload || !computed || !comparative || exportingExcel) return;
    setExportingExcel(true);
    try {
      const wb = new ExcelJS.Workbook();
      wb.creator = payload.school?.school_name || 'APSIMS Teacher Intelligence';
      wb.created = new Date();

      const styleHeader = (row: ExcelJS.Row, fillArgb: string) => {
        row.height = 26;
        row.eachCell((c) => {
          c.font = { name: 'Calibri', size: 10.5, bold: true, color: { argb: 'FFFFFFFF' } };
          c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: fillArgb } };
          c.alignment = { vertical: 'middle', horizontal: 'left', wrapText: true };
        });
      };

      // Sheet 1: Teacher Value-Added & OLS Performance
      const ws1 = wb.addWorksheet('Teacher Performance', { views: [{ state: 'frozen', ySplit: 2 }] });
      const b1 = ws1.addRow([`${payload.school?.school_name || 'SCHOOL'} — ULTRA TEACHER VALUE-ADDED & PERFORMANCE MATRIX`]);
      ws1.mergeCells(1, 1, 1, 16);
      b1.height = 30;
      b1.getCell(1).font = { name: 'Calibri', size: 13, bold: true, color: { argb: 'FFFFFFFF' } };
      b1.getCell(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF4F46E5' } };

      const h1 = ws1.addRow([
        '#', 'Teacher Name', 'TSC No', 'Specialization', 'Subjects', 'Marks', 'Students',
        'Mean %', 'Grade', 'Pass %', 'vs School', 'vs National', 'OLS Equation', 'OLS Slope',
        'Next Forecast', 'Composite Index / Tier',
      ]);
      styleHeader(h1, 'FF6366F1');
      teacherProfiles.forEach((t, i) => {
        const r = ws1.addRow([
          i + 1,
          t.name,
          t.tscNo,
          t.specialization,
          t.uniqueSubjects.join(', ') || '-',
          t.totalEntries,
          t.studentCount,
          Number(t.stats.mean.toFixed(1)),
          t.grade,
          Number(t.stats.passRate.toFixed(1)),
          Number(t.valueAddedVsSchool.toFixed(1)),
          Number(t.valueAddedVsNational.toFixed(1)),
          t.regression.equation,
          Number(t.regression.slope.toFixed(2)),
          t.regression.nextForecast,
          `${t.compositeScore} (${t.tier})`,
        ]);
        r.height = 20;
      });
      ws1.columns.forEach((c, idx) => { c.width = idx === 1 || idx === 4 || idx === 12 ? 26 : 14; });

      // Sheet 2: Class & Stream Parity Leaderboard
      const ws2 = wb.addWorksheet('Class Stream Comparison', { views: [{ state: 'frozen', ySplit: 1 }] });
      const h2 = ws2.addRow([
        '#', 'Class Stream', 'Class Teacher', 'Students', 'Marks', 'Mean %',
        'KNEC Pts', 'Grade', 'Pass %', 'vs Form', 'vs School', 'OLS Slope', 'Top Subject', 'Weakest Subject',
      ]);
      styleHeader(h2, 'FF0891B2');
      comparative.classStreamRows.forEach((cs, idx) => {
        ws2.addRow([
          idx + 1, cs.label, cs.classTeacher, cs.studentCount, cs.entries,
          Number(cs.stats.mean.toFixed(1)), Number(cs.meanPoints.toFixed(2)), cs.grade,
          Number(cs.stats.passRate.toFixed(1)), Number(cs.valueAddedVsForm.toFixed(1)),
          Number(cs.valueAddedVsSchool.toFixed(1)), Number(cs.regression.slope.toFixed(2)),
          cs.topSubject ? `${cs.topSubject.name} (${cs.topSubject.mean.toFixed(0)}%)` : '-',
          cs.weakSubject ? `${cs.weakSubject.name} (${cs.weakSubject.mean.toFixed(0)}%)` : '-',
        ]);
      });
      ws2.columns.forEach((c) => { c.width = 18; });

      // Sheet 3: Grade / Form Comprehensive Matrix
      const ws3 = wb.addWorksheet('Grade Comparison', { views: [{ state: 'frozen', ySplit: 1 }] });
      const h3 = ws3.addRow([
        'Form / Grade', 'System', 'Roll', 'Entries', 'Mean %', 'Median %', 'StdDev',
        'Boys Mean', 'Girls Mean', 'Stream Parity Gap', 'OLS Slope', 'Fee Collected %',
      ]);
      styleHeader(h3, 'FF2563EB');
      comparative.formGradeRows.forEach((fr) => {
        ws3.addRow([
          fr.formName, fr.system, fr.studentCount, fr.entries,
          Number(fr.stats.mean.toFixed(1)), Number(fr.stats.median.toFixed(1)), Number(fr.stats.stdDev.toFixed(1)),
          Number(fr.boysMean.toFixed(1)), Number(fr.girlsMean.toFixed(1)), Number(fr.paritySpread.toFixed(1)),
          Number(fr.regression.slope.toFixed(2)), Number(fr.feePct.toFixed(1)),
        ]);
      });
      ws3.columns.forEach((c) => { c.width = 17; });

      // Sheet 4: Descriptive Stats & Regression Proof
      const ws4 = wb.addWorksheet('Linear & Stats Proof', { views: [{ state: 'frozen', ySplit: 1 }] });
      const h4 = ws4.addRow([
        'Teacher', 'N', 'Mean %', 'Median Q2', 'Q1', 'Q3', 'IQR', 'StdDev', 'CV %',
        'Min', 'Max', 'OLS Slope', 'R² Fit', 'Std Error', 'Next Forecast',
      ]);
      styleHeader(h4, 'FF9333EA');
      teacherProfiles.forEach((t) => {
        ws4.addRow([
          t.name, t.stats.count, Number(t.stats.mean.toFixed(1)), Number(t.stats.median.toFixed(1)),
          Number(t.stats.q1.toFixed(1)), Number(t.stats.q3.toFixed(1)), Number(t.stats.iqr.toFixed(1)),
          Number(t.stats.stdDev.toFixed(2)), Number(t.stats.cv.toFixed(1)), t.stats.min, t.stats.max,
          Number(t.regression.slope.toFixed(2)), Number(t.regression.r2.toFixed(2)),
          Number(t.regression.stdErr.toFixed(2)), t.regression.nextForecast,
        ]);
      });
      ws4.columns.forEach((c) => { c.width = 15; });

      const buf = await wb.xlsx.writeBuffer();
      const blob = new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `Teacher_Performance_Ultra_Analytics_${new Date().toISOString().slice(0, 10)}.xlsx`;
      a.click();
      URL.revokeObjectURL(a.href);
      toast.success('4-Sheet Ultra Teacher Analytics Workbook downloaded!');
    } catch (err: any) {
      toast.error(err?.message || 'Excel export failed');
    } finally {
      setExportingExcel(false);
    }
  };

  const exportCleanCsv = () => {
    const headers = [
      'Rank', 'Teacher', 'TSC No', 'Subjects', 'Marks', 'Mean %', 'Grade', 'Pass %',
      'vs School %', 'vs National %', 'Linear Equation', 'OLS Slope', 'R2', 'Forecast %',
      'Appraisal', 'CPD Hrs', 'Leave Days', 'Composite Score', 'Tier',
    ];
    const rows = teacherProfiles.map((t, i) => [
      i + 1, t.name, t.tscNo, t.uniqueSubjects.join('; ') || '-', t.totalEntries,
      t.stats.mean.toFixed(1), t.grade, t.stats.passRate.toFixed(1),
      t.valueAddedVsSchool.toFixed(1), t.valueAddedVsNational.toFixed(1),
      t.regression.equation, t.regression.slope.toFixed(2), t.regression.r2.toFixed(2),
      t.regression.nextForecast, t.appraisalRating?.toFixed(1) || '-', t.cpdHours,
      t.leaveDays, t.compositeScore, t.tier,
    ]);
    const csv = '\uFEFF' + [headers, ...rows].map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\r\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
    a.download = `Teacher_Performance_Analytics_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
    toast.success(`Exported ${teacherProfiles.length} teachers to UTF-8 CSV`);
  };

  if (loading || !payload || !computed || !comparative) {
    return (
      <div className="flex flex-col items-center justify-center h-[65vh] gap-3">
        <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-indigo-600 to-cyan-500 text-white flex items-center justify-center shadow-lg">
          <BarChart3 size={24} className="animate-pulse" />
        </div>
        <div className="text-sm font-bold text-slate-800">Compiling Multi-Dimensional Teacher &amp; School Performance Intelligence...</div>
        <div className="text-xs text-slate-500">Synchronizing marks, streams, grades, OLS regressions, appraisals, CPD, schemes &amp; KCSE comparatives</div>
      </div>
    );
  }

  return (
    <div className="space-y-4 pb-8">
      <Toaster position="top-right" />
      <style>{`
        @media print {
          .no-print { display: none !important; }
          body { background: #fff !important; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
        }
      `}</style>

      {/* ══════════════════════════════════════════════════════════════════════
          1. EXECUTIVE HERO COMMAND BAR & GLOBAL SCOPE FILTERS
      ══════════════════════════════════════════════════════════════════════ */}
      <div className="bg-gradient-to-r from-white via-indigo-50/80 to-cyan-50/70 rounded-2xl border border-indigo-200 shadow-sm p-4 space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-indigo-600 via-blue-600 to-cyan-500 text-white flex items-center justify-center shadow-md shrink-0">
              <BarChart3 size={21} />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-800 border border-indigo-200 text-[10px] font-bold uppercase tracking-wider">
                  Teacher &amp; Academic Performance Command Suite
                </span>
                <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200 text-[10px] font-bold">
                  ● {teacherProfiles.length} Staff · {computed.totalEntries.toLocaleString()} Marks · {comparative.classStreamRows.length} Streams
                </span>
              </div>
              <h1 className="text-lg sm:text-xl font-black text-slate-900 mt-1 flex items-center gap-1.5">
                <span>Teacher Value-Added, OLS Linear Regression &amp; Institutional Comparative Analytics</span>
                <Sparkles size={16} className="text-amber-500" />
              </h1>
              <p className="text-xs text-slate-600">
                Deep live analytics across Teachers, Subjects, Class Streams, Grade Levels, Curriculum Systems, OLS Linear Trends, Appraisals &amp; Historical KCSE
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 no-print">
            <button
              onClick={() => loadAll(true)}
              disabled={refreshing}
              className="px-3 py-1.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-bold inline-flex items-center gap-1.5 shadow-sm"
            >
              <RefreshCw size={13} className={refreshing ? 'animate-spin text-indigo-600' : 'text-indigo-600'} />
              <span>Sync DB</span>
            </button>
            <button
              onClick={exportUltraExcel}
              disabled={exportingExcel}
              className="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-sm disabled:opacity-60"
            >
              <FileSpreadsheet size={13} />
              <span>{exportingExcel ? 'Building...' : 'Ultra Excel (4 Sheets)'}</span>
            </button>
            <button
              onClick={exportCleanCsv}
              className="px-3 py-1.5 rounded-xl bg-white border border-emerald-300 text-emerald-700 hover:bg-emerald-50 text-xs font-bold inline-flex items-center gap-1"
            >
              <FileText size={13} />
              <span>CSV</span>
            </button>
            <button
              onClick={() => window.print()}
              className="px-3.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-sm"
            >
              <Printer size={13} />
              <span>Print Report</span>
            </button>
          </div>
        </div>

        {/* Multi-Scope Live Filters */}
        <div className="pt-2.5 border-t border-indigo-100 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2 no-print">
          <div>
            <label className="text-[10px] font-bold uppercase text-slate-500 block mb-0.5">Academic Term</label>
            <select value={selTerm} onChange={(e) => setSelTerm(e.target.value)} className="w-full px-2.5 py-1.5 text-xs font-semibold bg-white border border-slate-200 rounded-lg">
              <option value="ALL">All Terms Combined</option>
              {payload.terms.map((t) => (
                <option key={t.id} value={t.id}>{t.term_name} {t.year}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-[10px] font-bold uppercase text-slate-500 block mb-0.5">Form / Grade</label>
            <select value={selForm} onChange={(e) => setSelForm(e.target.value)} className="w-full px-2.5 py-1.5 text-xs font-semibold bg-white border border-slate-200 rounded-lg">
              <option value="">All Forms &amp; Grades</option>
              {payload.forms.map((f) => (
                <option key={f.id} value={f.id}>{f.form_name}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-[10px] font-bold uppercase text-slate-500 block mb-0.5">Stream Filter</label>
            <select value={selStream} onChange={(e) => setSelStream(e.target.value)} className="w-full px-2.5 py-1.5 text-xs font-semibold bg-white border border-slate-200 rounded-lg">
              <option value="">All Streams</option>
              {payload.streams.map((st) => (
                <option key={st.id} value={st.id}>{st.stream_name}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-[10px] font-bold uppercase text-slate-500 block mb-0.5">Exam Series</label>
            <select value={selExamType} onChange={(e) => setSelExamType(e.target.value)} className="w-full px-2.5 py-1.5 text-xs font-semibold bg-white border border-slate-200 rounded-lg">
              <option value="ALL">All Weighted Series</option>
              {examTypeOptions.map((ex) => (
                <option key={ex} value={ex}>{ex}</option>
              ))}
            </select>
          </div>

          <div className="flex items-end">
            <button
              onClick={() => setShowCharts((v) => !v)}
              className={`w-full py-1.5 px-3 text-xs font-bold rounded-lg border inline-flex items-center justify-center gap-1.5 ${
                showCharts ? 'bg-indigo-100 border-indigo-300 text-indigo-800' : 'bg-white border-slate-200 text-slate-600'
              }`}
            >
              {showCharts ? <Eye size={13} /> : <EyeOff size={13} />}
              <span>Graphical Charts: {showCharts ? 'ON' : 'OFF'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* ══════════════════════════════════════════════════════════════════════
          2. 8-CARD SIZABLE ULTRA FACULTY & BENCHMARK DECK
      ══════════════════════════════════════════════════════════════════════ */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        {[
          {
            id: 'tp-staff',
            label: 'Faculty Staff',
            value: teacherProfiles.length,
            sub: `${summary.scoredCount} evaluated`,
            accentHex: '#0891b2',
            gradientCss: 'linear-gradient(135deg, #0891b2, #38bdf8)',
            icon: <Users size={15} />,
            trendText: 'Teaching',
            trendUp: true,
            progress: teacherProfiles.length ? Math.round((summary.scoredCount / teacherProfiles.length) * 100) : 0,
          },
          {
            id: 'tp-index',
            label: 'Avg Index',
            value: `${summary.avgComp}/100`,
            sub: 'Composite rating',
            accentHex: '#4f46e5',
            gradientCss: 'linear-gradient(135deg, #4f46e5, #8b5cf6)',
            icon: <Activity size={15} />,
            trendText: 'Weighted',
            trendUp: summary.avgComp >= 55,
            progress: summary.avgComp,
          },
          {
            id: 'tp-mean',
            label: 'School Mean',
            value: `${computed.schoolAvg.toFixed(1)}%`,
            sub: `Grade ${computed.meanGrade} (Nat ${NATIONAL_MEAN}%)`,
            accentHex: computed.schoolAvg >= NATIONAL_MEAN ? '#059669' : '#d97706',
            gradientCss:
              computed.schoolAvg >= NATIONAL_MEAN
                ? 'linear-gradient(135deg, #059669, #34d399)'
                : 'linear-gradient(135deg, #d97706, #fbbf24)',
            icon: <Award size={15} />,
            trendText: `Gr ${computed.meanGrade}`,
            trendUp: computed.schoolAvg >= NATIONAL_MEAN,
            sparkData: comparative.examSeriesTrajectory.actualMeans,
          },
          {
            id: 'tp-pass',
            label: 'Pass Rate',
            value: `${computed.passRate.toFixed(1)}%`,
            sub: `${computed.passCount} pass entries`,
            accentHex: '#2563eb',
            gradientCss: 'linear-gradient(135deg, #2563eb, #60a5fa)',
            icon: <CheckCircle2 size={15} />,
            trendText: '≥50% Score',
            trendUp: computed.passRate >= 50,
            progress: Math.round(computed.passRate),
          },
          {
            id: 'tp-ols',
            label: 'OLS Trend',
            value: `${comparative.examSeriesTrajectory.regression.slope >= 0 ? '+' : ''}${comparative.examSeriesTrajectory.regression.slope.toFixed(2)}`,
            sub: `Forecast ${comparative.examSeriesTrajectory.forecastPoint}%`,
            accentHex: '#9333ea',
            gradientCss: 'linear-gradient(135deg, #9333ea, #e879f9)',
            icon: <TrendingUp size={15} />,
            trendText: `${comparative.examSeriesTrajectory.forecastPoint}% Next`,
            trendUp: comparative.examSeriesTrajectory.regression.slope >= 0,
            sparkData: comparative.examSeriesTrajectory.actualMeans,
          },
          {
            id: 'tp-top',
            label: 'Top Tier',
            value: summary.exemplar,
            sub: `${summary.rising} positive slope`,
            accentHex: '#10b981',
            gradientCss: 'linear-gradient(135deg, #059669, #22c55e)',
            icon: <Sparkles size={15} />,
            trendText: 'Exemplar',
            trendUp: true,
            progress: summary.scoredCount ? Math.round((summary.exemplar / summary.scoredCount) * 100) : 0,
          },
          {
            id: 'tp-cpd',
            label: 'CPD Logged',
            value: `${summary.totalCpd}h`,
            sub: `${summary.totalLeave}d leave · ${summary.onLeave} out`,
            accentHex: '#0d9488',
            gradientCss: 'linear-gradient(135deg, #0d9488, #2dd4bf)',
            icon: <BookOpen size={15} />,
            trendText: `${summary.onLeave} out now`,
            trendUp: summary.onLeave === 0,
            progress: Math.min(100, summary.totalCpd),
          },
          {
            id: 'tp-coach',
            label: 'Needs Coaching',
            value: summary.atRisk,
            sub: 'Index < 45 flag',
            accentHex: summary.atRisk > 0 ? '#e11d48' : '#64748b',
            gradientCss:
              summary.atRisk > 0
                ? 'linear-gradient(135deg, #e11d48, #fb7185)'
                : 'linear-gradient(135deg, #64748b, #94a3b8)',
            icon: <AlertTriangle size={15} />,
            trendText: summary.atRisk > 0 ? 'Attention' : 'Clear',
            trendUp: summary.atRisk === 0,
            sparkData: [summary.exemplar, summary.scoredCount - summary.atRisk, summary.atRisk],
          },
        ].map((spec) => (
          <UltraCompactCard key={spec.id} spec={spec} />
        ))}
      </div>

      {/* ══════════════════════════════════════════════════════════════════════
          3. WORKBENCH VIEW SWITCHER TABS
      ══════════════════════════════════════════════════════════════════════ */}
      <div className="flex flex-wrap gap-1.5 bg-white p-1.5 rounded-xl border border-slate-200 shadow-sm w-fit no-print">
        {[
          { k: 'suite', l: 'Executive Suite (Teachers, Linear, Streams & KCSE)', icon: <Sparkles size={13} /> },
          { k: 'math', l: `Statistical Dispersion & OLS Proof (${teacherProfiles.length})`, icon: <Sigma size={13} /> },
          { k: 'league', l: `Subject Performance League (${computed.subjectStats.length})`, icon: <BookOpen size={13} /> },
          { k: 'podium', l: 'Faculty Leaderboard & Podium', icon: <Award size={13} /> },
        ].map((t) => (
          <button
            key={t.k}
            onClick={() => setActiveTab(t.k as PerfTab)}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 transition-all ${
              activeTab === t.k
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'text-slate-600 hover:bg-indigo-50 hover:text-indigo-700'
            }`}
          >
            {t.icon}
            <span>{t.l}</span>
          </button>
        ))}
      </div>

      {/* TAB 1: FULL MULTI-DIMENSIONAL WORKBENCH */}
      {activeTab === 'suite' && (
        <TeacherAndComparativeWorkbench
          payload={payload}
          computed={computed}
          filters={filters}
          showCharts={showCharts}
          onInspectTable={(tb) => setInspectTableName(tb)}
        />
      )}

      {/* TAB 2: MATHEMATICAL DISPERSION & OLS REGRESSION PROOF TABLE */}
      {activeTab === 'math' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-4 py-3 bg-gradient-to-r from-purple-50 via-indigo-50 to-white border-b border-slate-200">
            <h2 className="text-xs sm:text-sm font-black uppercase text-slate-900 flex items-center gap-1.5">
              <Sigma size={15} className="text-purple-600" />
              Quantitative Dispersion, Quartiles &amp; Least-Squares Linear Regression Matrix
            </h2>
            <p className="text-[11px] text-slate-500">
              Full statistical audit per teacher: Sample Size N, Mean μ, Median Q₂, Interquartile Range (Q₃−Q₁), StdDev σ, Coefficient of Variation CV%, OLS Slope m, Fit R² &amp; Projected Next Mean
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-purple-600 text-white text-[10px] uppercase font-semibold">
                <tr>
                  <th className="py-2 px-3 text-left">#</th>
                  <th className="py-2 px-3 text-left">Teacher</th>
                  <th className="py-2 px-3 text-right">N</th>
                  <th className="py-2 px-3 text-right">Mean μ</th>
                  <th className="py-2 px-3 text-right">Median Q₂</th>
                  <th className="py-2 px-3 text-center">Q₁ / Q₃ (IQR)</th>
                  <th className="py-2 px-3 text-right">StdDev σ</th>
                  <th className="py-2 px-3 text-right">CV %</th>
                  <th className="py-2 px-3 text-center">Range</th>
                  <th className="py-2 px-3 text-left">OLS Linear Equation</th>
                  <th className="py-2 px-3 text-right">Slope m</th>
                  <th className="py-2 px-3 text-right">R² Fit</th>
                  <th className="py-2 px-3 text-right">Forecast</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {teacherProfiles.map((t, i) => (
                  <tr key={t.id} className="odd:bg-white even:bg-slate-50/60 hover:bg-purple-50/40">
                    <td className="py-2 px-3 text-slate-400 font-bold">{i + 1}</td>
                    <td className="py-2 px-3 font-bold text-slate-900">{t.name}</td>
                    <td className="py-2 px-3 text-right tabular-nums">{t.stats.count}</td>
                    <td className="py-2 px-3 text-right font-bold tabular-nums">{t.stats.count ? `${t.stats.mean.toFixed(1)}%` : '—'}</td>
                    <td className="py-2 px-3 text-right tabular-nums">{t.stats.count ? `${t.stats.median.toFixed(1)}%` : '—'}</td>
                    <td className="py-2 px-3 text-center text-[11px] tabular-nums">
                      {t.stats.count ? `${t.stats.q1.toFixed(0)}–${t.stats.q3.toFixed(0)} (${t.stats.iqr.toFixed(1)})` : '—'}
                    </td>
                    <td className="py-2 px-3 text-right tabular-nums">{t.stats.count ? t.stats.stdDev.toFixed(2) : '—'}</td>
                    <td className="py-2 px-3 text-right tabular-nums">{t.stats.count ? `${t.stats.cv.toFixed(1)}%` : '—'}</td>
                    <td className="py-2 px-3 text-center tabular-nums text-[11px]">
                      {t.stats.count ? `${t.stats.min}–${t.stats.max}` : '—'}
                    </td>
                    <td className="py-2 px-3 font-mono text-[11px] text-indigo-700">{t.regression.equation}</td>
                    <td className={`py-2 px-3 text-right font-bold tabular-nums ${t.regression.slope >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
                      {t.regression.slope >= 0 ? '+' : ''}{t.regression.slope.toFixed(2)}
                    </td>
                    <td className="py-2 px-3 text-right tabular-nums">{(t.regression.r2 * 100).toFixed(0)}%</td>
                    <td className="py-2 px-3 text-right font-black text-purple-700 tabular-nums">
                      {t.stats.count ? `${t.regression.nextForecast}%` : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: SUBJECT PERFORMANCE & TEACHER ATTRIBUTION LEAGUE */}
      {activeTab === 'league' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-4 py-3 bg-gradient-to-r from-cyan-50 via-blue-50 to-white border-b border-slate-200 flex items-center justify-between">
            <div>
              <h2 className="text-xs sm:text-sm font-black uppercase text-slate-900 flex items-center gap-1.5">
                <BookOpen size={15} className="text-cyan-600" />
                Subject Performance League &amp; National KNEC Benchmark Comparison
              </h2>
            </div>
            <button onClick={() => setInspectTableName('school_subjects')} className="px-2.5 py-1 rounded-lg bg-cyan-600 text-white text-xs font-semibold">
              Inspect Subjects
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-cyan-600 text-white text-[10px] uppercase font-semibold">
                <tr>
                  <th className="py-2 px-3 text-left">Rank</th>
                  <th className="py-2 px-3 text-left">Subject</th>
                  <th className="py-2 px-3 text-left">Lead Teacher</th>
                  <th className="py-2 px-3 text-right">Entries</th>
                  <th className="py-2 px-3 text-right">Mean % (Median)</th>
                  <th className="py-2 px-3 text-center">KNEC Grade</th>
                  <th className="py-2 px-3 text-right">Pass %</th>
                  <th className="py-2 px-3 text-right">A-Rate %</th>
                  <th className="py-2 px-3 text-center">vs National</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {computed.subjectStats.map((sub: any, idx: number) => {
                  const gp = GRADE_PALETTE[sub.grade?.grade] || { color: '#475569', bg: '#f1f5f9', border: '#cbd5e1' };
                  return (
                    <tr key={sub.id} className="odd:bg-white even:bg-slate-50/60 hover:bg-cyan-50/40">
                      <td className="py-2 px-3 font-bold text-slate-400">{idx + 1}</td>
                      <td className="py-2 px-3 font-bold text-slate-900">{sub.subject_name}</td>
                      <td className="py-2 px-3 text-slate-600">{sub.teacherName || 'Unassigned'}</td>
                      <td className="py-2 px-3 text-right tabular-nums">{sub.count}</td>
                      <td className="py-2 px-3 text-right font-black tabular-nums">
                        {sub.avg.toFixed(1)}% <span className="text-[10px] font-normal text-slate-400">({sub.median.toFixed(0)}%)</span>
                      </td>
                      <td className="py-2 px-3 text-center">
                        <span style={{ color: gp.color, background: gp.bg, borderColor: gp.border }} className="px-2 py-0.5 rounded border text-[10px] font-bold">
                          {sub.grade?.grade}
                        </span>
                      </td>
                      <td className="py-2 px-3 text-right font-semibold tabular-nums">{sub.passRate.toFixed(1)}%</td>
                      <td className="py-2 px-3 text-right font-semibold text-emerald-700 tabular-nums">{sub.excellenceRate.toFixed(1)}%</td>
                      <td className="py-2 px-3 text-center">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${sub.national?.above ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-rose-50 text-rose-700 border-rose-200'}`}>
                          {sub.national?.above ? '+' : ''}{sub.national?.gap}%
                        </span>
                      </td>
                    </tr>
                  );
                })}
                {computed.subjectStats.length === 0 && (
                  <tr>
                    <td colSpan={9} className="py-10 text-center text-slate-400 italic">No subject marks recorded in current filter scope.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 4: PODIUM & FACULTY LEADERBOARD */}
      {activeTab === 'podium' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {teacherProfiles.slice(0, 3).map((t, i) => {
              const medals = ['🥇 Top Performer', '🥈 2nd Overall', '🥉 3rd Overall'];
              const grads = [
                'from-amber-500 via-orange-500 to-yellow-500',
                'from-indigo-600 via-blue-600 to-sky-500',
                'from-emerald-500 via-teal-500 to-cyan-500',
              ];
              return (
                <div key={t.id} className={`rounded-2xl bg-gradient-to-br ${grads[i]} text-white p-5 shadow-lg`}>
                  <div className="flex items-center justify-between mb-3">
                    <span className="px-2.5 py-0.5 rounded-full bg-white/20 text-xs font-black">{medals[i]}</span>
                    <span className="text-2xl font-black">{t.compositeScore}/100</span>
                  </div>
                  <div className="text-lg font-black">{t.name}</div>
                  <div className="text-xs opacity-90 mb-3">TSC: {t.tscNo} · {t.uniqueSubjects.slice(0, 3).join(', ') || t.specialization}</div>
                  <div className="grid grid-cols-3 gap-2 text-center bg-white/15 rounded-xl p-2">
                    <div>
                      <div className="text-sm font-black">{t.stats.mean.toFixed(1)}%</div>
                      <div className="text-[10px] opacity-80">Class Mean</div>
                    </div>
                    <div>
                      <div className="text-sm font-black">{t.regression.slope >= 0 ? '+' : ''}{t.regression.slope.toFixed(1)}</div>
                      <div className="text-[10px] opacity-80">OLS Slope</div>
                    </div>
                    <div>
                      <div className="text-sm font-black">{t.cpdHours}h</div>
                      <div className="text-[10px] opacity-80">CPD Logged</div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="divide-y divide-slate-100">
              {teacherProfiles.map((t, idx) => (
                <div key={t.id} className="px-4 py-3 flex flex-wrap items-center justify-between gap-3 hover:bg-indigo-50/40">
                  <div className="flex items-center gap-3">
                    <span className="w-7 h-7 rounded-full bg-indigo-100 text-indigo-800 text-xs font-black flex items-center justify-center">
                      {idx + 1}
                    </span>
                    <div>
                      <div className="text-sm font-bold text-slate-900">{t.name}</div>
                      <div className="text-[11px] text-slate-500">
                        {t.uniqueSubjects.join(', ') || t.specialization} · {t.studentCount} students · {t.weeklyLessons} lessons/wk
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-5">
                    <div className="text-right">
                      <div className="text-xs font-black text-slate-900">{t.stats.mean.toFixed(1)}% ({t.grade})</div>
                      <div className="text-[10px] text-slate-400">Pass {t.stats.passRate.toFixed(0)}%</div>
                    </div>
                    <div className="text-right">
                      <div className={`text-xs font-black ${t.valueAddedVsSchool >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
                        {t.valueAddedVsSchool >= 0 ? '+' : ''}{t.valueAddedVsSchool.toFixed(1)}% VA
                      </div>
                      <div className="text-[10px] text-slate-400">Slope {t.regression.slope >= 0 ? '+' : ''}{t.regression.slope.toFixed(2)}</div>
                    </div>
                    <ScoreRing score={t.compositeScore} size={54} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Live Table Inspector Modal (triggered from comparative matrices) */}
      <TableInspectorModal
        tableName={inspectTableName}
        payload={payload}
        onClose={() => setInspectTableName(null)}
      />
    </div>
  );
}
