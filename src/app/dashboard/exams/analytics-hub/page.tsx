'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import ExcelJS from 'exceljs';
import toast, { Toaster } from 'react-hot-toast';
import Link from 'next/link';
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
import {
  BarChart3,
  RefreshCw,
  FileSpreadsheet,
  FileText,
  Printer,
  Sparkles,
  Award,
  GraduationCap,
  ShieldAlert,
  TrendingUp,
  ExternalLink,
  Users,
  CheckCircle2,
  Layers,
  Compass,
  AlertTriangle,
} from 'lucide-react';
import { GRADE_ORDER } from '@/lib/knec-grading';
import { PrincipalReportPayload } from '@/components/exams/principal-report/types';
import { fetchClientPrincipalFallback } from '@/components/exams/principal-report/fetchClientFallback';
import { buildDualCurriculumIntelligence } from '@/components/exams/analytics-hub/ExamIntelligenceEngine';
import { DualCurriculumAnalyticsSuite, HubMainTab } from '@/components/exams/analytics-hub/DualCurriculumAnalyticsSuite';
import { StudentDossierModal, TableInspectorModal } from '@/components/exams/principal-report/DatabaseExplorerAndModals';
import { UltraCompactCard } from '@/components/exams/shared/UltraCompactCard';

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

export default function AnalyticsHubPage() {
  const [payload, setPayload] = useState<PrincipalReportPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [exportingExcel, setExportingExcel] = useState(false);

  // Filters & Tab
  const [selTerm, setSelTerm] = useState<string>('ALL');
  const [selForm, setSelForm] = useState<string>('');
  const [selStream, setSelStream] = useState<string>('');
  const [selExamType, setSelExamType] = useState<string>('ALL');
  const [selSubject, setSelSubject] = useState<string>('');
  const [activeTab, setActiveTab] = useState<HubMainTab>('overview');

  // Modals
  const [selectedStudent, setSelectedStudent] = useState<any | null>(null);
  const [inspectTableName, setInspectTableName] = useState<string | null>(null);

  const loadAll = useCallback(async (isManual = false) => {
    if (isManual) setRefreshing(true);
    else setLoading(true);
    try {
      const res = await fetch('/api/exams/principal-report', { credentials: 'include', cache: 'no-store' });
      const data: PrincipalReportPayload = res.ok ? await res.json() : await fetchClientPrincipalFallback();
      setPayload(data);
    } catch (err: any) {
      toast.error(err?.message || 'Failed to synchronize Academic Analytics Hub');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadAll(false);
  }, [loadAll]);

  const handleAction = useCallback(async (actionPayload: any) => {
    try {
      const res = await fetch('/api/exams/principal-report', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(actionPayload),
      });
      if (!res.ok) {
        const json = await res.json().catch(() => ({}));
        toast.error(json?.error || `Requires Admin/Principal session (${res.status})`);
        return;
      }
      toast.success('Updated in database');
      await loadAll(true);
    } catch (err: any) {
      toast.error(err?.message || 'Failed to save update');
    }
  }, [loadAll]);

  const examTypeOptions = useMemo(() => {
    if (!payload) return [];
    const set = new Set<string>();
    payload.examTypes.forEach((et) => et.exam_name && set.add(et.exam_name));
    payload.examMarks.forEach((m) => m.exam_type && set.add(m.exam_type));
    return Array.from(set);
  }, [payload]);

  const filters = useMemo(
    () => ({ selTerm, selForm, selStream, selExamType, selSubject }),
    [selTerm, selForm, selStream, selExamType, selSubject]
  );

  const intel = useMemo(() => {
    if (!payload) return null;
    return buildDualCurriculumIntelligence(payload, filters);
  }, [payload, filters]);

  // ─── 5-Sheet Ultra Colorful Dual Curriculum Excel Workbook ────────────────
  const handleExportUltraExcel = async () => {
    if (!payload || !intel || exportingExcel) return;
    setExportingExcel(true);
    try {
      const wb = new ExcelJS.Workbook();
      wb.creator = payload.school?.school_name || 'APSIMS Analytics Hub';
      wb.created = new Date();

      const styleHeader = (row: ExcelJS.Row, bgArgb: string) => {
        row.height = 26;
        row.eachCell((c) => {
          c.font = { name: 'Calibri', size: 10.5, bold: true, color: { argb: 'FFFFFFFF' } };
          c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: bgArgb } };
          c.alignment = { vertical: 'middle', horizontal: 'left' };
        });
      };

      // Sheet 1: 8-4-4 Subject × Grade Heatmap
      const ws1 = wb.addWorksheet('8-4-4 Subject Heatmap', { views: [{ state: 'frozen', ySplit: 2 }] });
      const b1 = ws1.addRow([`${payload.school?.school_name || 'SCHOOL'} — 8-4-4 SUBJECT GRADE HEATMAP & NATIONAL BENCHMARK`]);
      ws1.mergeCells(1, 1, 1, 20);
      b1.height = 28;
      b1.getCell(1).font = { name: 'Calibri', size: 12, bold: true, color: { argb: 'FFFFFFFF' } };
      b1.getCell(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF4F46E5' } };

      const h1 = ws1.addRow([
        'Subject', 'Teacher', 'N', 'Mean %', 'Median %', 'StdDev', 'Grade', 'Pass %', 'DI %', 'vs Nat %', ...GRADE_ORDER,
      ]);
      styleHeader(h1, 'FF6366F1');
      intel.subjectHeatmap.forEach((sh) => {
        ws1.addRow([
          sh.subjectName, sh.teacherName, sh.entries, Number(sh.stats.mean.toFixed(1)),
          Number(sh.stats.median.toFixed(1)), Number(sh.stats.stdDev.toFixed(1)),
          sh.grade, Number(sh.stats.passRate.toFixed(1)), sh.difficultyIndex,
          sh.vsNationalGap, ...GRADE_ORDER.map((g) => sh.gradeCounts[g] || 0),
        ]);
      });
      ws1.columns.forEach((c, idx) => { c.width = idx <= 1 ? 22 : 10; });

      // Sheet 2: KUCCPS Merit & Best-7 List
      const ws2 = wb.addWorksheet('KUCCPS Merit List', { views: [{ state: 'frozen', ySplit: 1 }] });
      const h2 = ws2.addRow([
        'Rank', 'Student Name', 'Adm No', 'Class', 'Subjects', 'Best-7 Pts', 'Mean Pts',
        'Mean %', 'KNEC Grade', 'Strongest', 'Weakest', 'KUCCPS Pathway Band', 'OLS Slope',
      ]);
      styleHeader(h2, 'FF059669');
      intel.studentMeritList.forEach((s) => {
        ws2.addRow([
          s.rank, s.fullName, s.admNo, `${s.formName} ${s.streamName}`, s.subjectsCount,
          s.totalPoints, s.meanPoints, s.avgScore, s.meanGrade, s.strongestSubject,
          s.weakestSubject, s.kuccpsBand, Number(s.regression.slope.toFixed(2)),
        ]);
      });
      ws2.columns.forEach((c, idx) => { c.width = idx === 1 || idx === 11 ? 26 : 15; });

      // Sheet 3: Kenya MoE CBC Rubrics & Learning Areas
      const ws3 = wb.addWorksheet('CBC Rubrics & Areas', { views: [{ state: 'frozen', ySplit: 1 }] });
      const h3 = ws3.addRow(['Learning Area', 'Code', 'Entries', 'Mean %', 'EE', 'ME', 'AE', 'BE', 'Mastery % (EE+ME)']);
      styleHeader(h3, 'FF0891B2');
      intel.cbc.learningAreaStats.forEach((la) => {
        ws3.addRow([
          la.name, la.code || '-', la.entries, Number(la.mean.toFixed(1)),
          la.EE, la.ME, la.AE, la.BE, Number(la.masteryPct.toFixed(1)),
        ]);
      });
      ws3.columns.forEach((c, idx) => { c.width = idx === 0 ? 28 : 14; });

      // Sheet 4: Streams & OLS Linear Regression
      const ws4 = wb.addWorksheet('Streams & OLS Linear', { views: [{ state: 'frozen', ySplit: 1 }] });
      const h4 = ws4.addRow(['#', 'Class Stream', 'Class Teacher', 'Students', 'Entries', 'Mean %', 'Grade', 'vs Form', 'OLS Slope', 'Equation']);
      styleHeader(h4, 'FF2563EB');
      intel.comparative.classStreamRows.forEach((cs, idx) => {
        ws4.addRow([
          idx + 1, cs.label, cs.classTeacher, cs.studentCount, cs.entries,
          Number(cs.stats.mean.toFixed(1)), cs.grade, Number(cs.valueAddedVsForm.toFixed(1)),
          Number(cs.regression.slope.toFixed(2)), cs.regression.equation,
        ]);
      });
      ws4.columns.forEach((c, idx) => { c.width = idx === 1 || idx === 2 || idx === 9 ? 22 : 13; });

      // Sheet 5: Exam Integrity Anomalies & Missing Marks Completion
      const ws5 = wb.addWorksheet('Integrity & Completion', { views: [{ state: 'frozen', ySplit: 1 }] });
      const h5 = ws5.addRow(['Student', 'Adm No', 'Class', 'Subject', 'Exam', 'Score %', 'Z-Score', 'Severity', 'Reason']);
      styleHeader(h5, 'FFE11D48');
      intel.anomalies.forEach((a) => {
        ws5.addRow([a.studentName, a.admNo, a.formStream, a.subjectName, a.examType, a.score, Number(a.zScore.toFixed(2)), a.severity, a.reason]);
      });
      ws5.columns.forEach((c, idx) => { c.width = idx === 8 ? 36 : 16; });

      const buf = await wb.xlsx.writeBuffer();
      const blob = new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `Dual_844_CBC_Analytics_Hub_${new Date().toISOString().slice(0, 10)}.xlsx`;
      a.click();
      URL.revokeObjectURL(a.href);
      toast.success('5-Sheet Dual 8-4-4 & CBC Ultra Excel Workbook exported!');
    } catch (err: any) {
      toast.error(err?.message || 'Excel export failed');
    } finally {
      setExportingExcel(false);
    }
  };

  const handleExportCleanCsv = () => {
    if (!intel) return;
    const headers = ['Rank', 'Student', 'Adm No', 'Form', 'Stream', 'Subjects', 'Best-7 Pts', 'Mean %', 'KNEC Grade', 'KUCCPS Band'];
    const rows = intel.studentMeritList.map((s) => [
      s.rank, s.fullName, s.admNo, s.formName, s.streamName, s.subjectsCount,
      s.totalPoints, s.avgScore.toFixed(1), s.meanGrade, s.kuccpsBand,
    ]);
    const csv = '\uFEFF' + [headers, ...rows].map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\r\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
    a.download = `Merit_And_Readiness_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
    toast.success(`Exported ${intel.studentMeritList.length} ranked students to UTF-8 CSV`);
  };

  if (loading || !payload || !intel) {
    return (
      <div className="flex flex-col items-center justify-center h-[65vh] gap-3">
        <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-indigo-600 via-blue-600 to-cyan-500 text-white flex items-center justify-center shadow-lg">
          <BarChart3 size={24} className="animate-pulse" />
        </div>
        <div className="text-sm font-bold text-slate-800">Booting Dual 8-4-4 &amp; Kenya MoE CBC Exam Intelligence Hub...</div>
        <div className="text-xs text-slate-500">Synchronizing KNEC Best-7, KUCCPS Eligibility, CBC Strands, JSS/KPSEA/SBA, OLS Regressions &amp; Z-Score Integrity</div>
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
          1. DUAL CURRICULUM COMMAND HERO BAR & LIVE FILTERS
      ══════════════════════════════════════════════════════════════════════ */}
      <div className="bg-gradient-to-r from-white via-indigo-50/85 to-cyan-50/80 rounded-2xl border border-indigo-200 shadow-sm p-4 space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-indigo-600 via-violet-600 to-cyan-500 text-white flex items-center justify-center shadow-md shrink-0">
              <Sparkles size={21} />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-800 border border-indigo-200 text-[10px] font-bold uppercase tracking-wider">
                  Kenya 8-4-4 KCSE &amp; MoE CBC / JSS Dual Analytics Command Center
                </span>
                <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200 text-[10px] font-bold">
                  ● {intel.activeMarksCount.toLocaleString()} 8-4-4 Marks · {intel.cbc.totalAssessments.toLocaleString()} CBC · {intel.studentMeritList.length} Ranked
                </span>
              </div>
              <h1 className="text-lg sm:text-xl font-black text-slate-900 mt-1">
                {payload.school?.school_name || 'APSIMS'} — Ultra Academic &amp; Examination Analytics Hub
              </h1>
              <p className="text-xs text-slate-600">
                Real-time KNEC Best-7 Merit, KUCCPS Degree Predictor, 12-Grade Heatmaps, CBC Strands &amp; 7 Core Competencies, Senior Pathways, OLS Regressions &amp; Integrity Monitor
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 no-print">
            <Link
              href="/dashboard/teachers/performance"
              className="px-3 py-1.5 rounded-xl bg-white border border-purple-200 text-purple-700 hover:bg-purple-50 text-xs font-bold inline-flex items-center gap-1"
            >
              <span>Teacher Analytics</span>
              <ExternalLink size={11} />
            </Link>
            <button
              onClick={() => loadAll(true)}
              disabled={refreshing}
              className="px-3 py-1.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-bold inline-flex items-center gap-1.5 shadow-sm"
            >
              <RefreshCw size={13} className={refreshing ? 'animate-spin text-indigo-600' : 'text-indigo-600'} />
              <span>Sync DB</span>
            </button>
            <button
              onClick={handleExportUltraExcel}
              disabled={exportingExcel}
              className="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-sm disabled:opacity-60"
            >
              <FileSpreadsheet size={13} />
              <span>{exportingExcel ? 'Building...' : 'Ultra Excel (5 Sheets)'}</span>
            </button>
            <button
              onClick={handleExportCleanCsv}
              className="px-2.5 py-1.5 rounded-xl bg-white border border-emerald-300 text-emerald-700 hover:bg-emerald-50 text-xs font-bold inline-flex items-center gap-1"
            >
              <FileText size={12} />
              <span>CSV</span>
            </button>
            <button
              onClick={() => window.print()}
              className="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-sm"
            >
              <Printer size={13} />
              <span>Print</span>
            </button>
          </div>
        </div>

        {/* Multi-Dimensional Filter Controls */}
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
            <label className="text-[10px] font-bold uppercase text-slate-500 block mb-0.5">Form / Grade Level</label>
            <select value={selForm} onChange={(e) => setSelForm(e.target.value)} className="w-full px-2.5 py-1.5 text-xs font-semibold bg-white border border-slate-200 rounded-lg">
              <option value="">All Forms &amp; Grades ({payload.students.length})</option>
              {payload.forms.map((f) => (
                <option key={f.id} value={f.id}>{f.form_name} ({f.education_system || '8-4-4/CBC'})</option>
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
          <div>
            <label className="text-[10px] font-bold uppercase text-slate-500 block mb-0.5">Subject Focus</label>
            <select value={selSubject} onChange={(e) => setSelSubject(e.target.value)} className="w-full px-2.5 py-1.5 text-xs font-semibold bg-white border border-slate-200 rounded-lg">
              <option value="">All Subjects ({payload.subjects.length})</option>
              {payload.subjects.map((sb) => (
                <option key={sb.id} value={sb.id}>{sb.subject_name}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* ══════════════════════════════════════════════════════════════════════
          2. 10-CARD SIZABLE ULTRA TELEMETRY DECK
      ══════════════════════════════════════════════════════════════════════ */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
        {[
          {
            id: 'hub-roll',
            label: 'Active Roll',
            value: intel.totalStudents,
            sub: `${intel.activeMarksCount.toLocaleString()} exam marks`,
            accentHex: '#2563eb',
            gradientCss: 'linear-gradient(135deg, #2563eb, #60a5fa)',
            icon: <Users size={15} />,
            trendText: 'Live Roll',
            trendUp: true,
            sparkData: [intel.totalStudents * 0.85, intel.totalStudents * 0.92, intel.totalStudents],
          },
          {
            id: 'hub-mean',
            label: '8-4-4 Mean',
            value: `${intel.schoolStats.mean.toFixed(1)}% (${intel.meanGrade})`,
            sub: `${intel.meanPoints12.toFixed(2)} / 12 pts · Med ${intel.schoolStats.median.toFixed(0)}%`,
            accentHex: '#4f46e5',
            gradientCss: 'linear-gradient(135deg, #4f46e5, #8b5cf6)',
            icon: <Award size={15} />,
            trendText: `${intel.meanPoints12.toFixed(1)} pts`,
            trendUp: intel.schoolStats.mean >= 50,
            progress: Math.round(intel.schoolStats.mean),
          },
          {
            id: 'hub-pass',
            label: 'Pass Rate (≥50%)',
            value: `${intel.schoolStats.passRate.toFixed(1)}%`,
            sub: `Excellence (≥75%): ${intel.schoolStats.excellenceRate.toFixed(0)}%`,
            accentHex: '#059669',
            gradientCss: 'linear-gradient(135deg, #059669, #34d399)',
            icon: <CheckCircle2 size={15} />,
            trendText: `Exc ${intel.schoolStats.excellenceRate.toFixed(0)}%`,
            trendUp: intel.schoolStats.passRate >= 50,
            progress: Math.round(intel.schoolStats.passRate),
          },
          {
            id: 'hub-kuccps',
            label: 'KUCCPS C+ Direct',
            value: `${intel.kuccpsTiers.degreeQualified} (${intel.kuccpsTiers.degreeRatePct}%)`,
            sub: `Diploma C/C-: ${intel.kuccpsTiers.diplomaQualified}`,
            accentHex: '#10b981',
            gradientCss: 'linear-gradient(135deg, #10b981, #14b8a6)',
            icon: <GraduationCap size={15} />,
            trendText: 'Degree Ready',
            trendUp: intel.kuccpsTiers.degreeRatePct >= 40,
            progress: Math.round(intel.kuccpsTiers.degreeRatePct),
          },
          {
            id: 'hub-cbc',
            label: 'CBC Mastery (EE+ME)',
            value: `${intel.cbc.masteryPct.toFixed(1)}%`,
            sub: `${intel.cbc.rubricCounts.EE} EE · ${intel.cbc.rubricCounts.ME} ME · ${intel.cbc.rubricCounts.BE} BE`,
            accentHex: '#0891b2',
            gradientCss: 'linear-gradient(135deg, #0891b2, #22d3ee)',
            icon: <Compass size={15} />,
            trendText: 'MoE Scale',
            trendUp: intel.cbc.masteryPct >= 60,
            sparkData: [
              intel.cbc.rubricCounts.BE,
              intel.cbc.rubricCounts.AE,
              intel.cbc.rubricCounts.ME,
              intel.cbc.rubricCounts.EE,
            ],
          },
          {
            id: 'hub-ols',
            label: 'OLS Linear Forecast',
            value: `${intel.comparative.examSeriesTrajectory.forecastPoint}%`,
            sub: `Slope ${intel.comparative.examSeriesTrajectory.regression.slope >= 0 ? '+' : ''}${intel.comparative.examSeriesTrajectory.regression.slope.toFixed(2)} pts/exam`,
            accentHex: '#9333ea',
            gradientCss: 'linear-gradient(135deg, #9333ea, #e879f9)',
            icon: <TrendingUp size={15} />,
            trendText: `R² ${intel.comparative.examSeriesTrajectory.regression.r2.toFixed(2)}`,
            trendUp: intel.comparative.examSeriesTrajectory.regression.slope >= 0,
            sparkData: intel.comparative.examSeriesTrajectory.actualMeans,
          },
          {
            id: 'hub-jss',
            label: 'JSS / KPSEA / SBA',
            value: intel.cbc.jssStats.marksCount + intel.cbc.jssStats.kpseaCount + intel.cbc.jssStats.sbaScoresCount,
            sub: `${intel.cbc.jssStats.sbaEvidenceCount} SBA portfolio files`,
            accentHex: '#0d9488',
            gradientCss: 'linear-gradient(135deg, #0d9488, #2dd4bf)',
            icon: <Layers size={15} />,
            trendText: `${intel.cbc.jssStats.kpseaCount} KPSEA`,
            trendUp: true,
            sparkData: [
              intel.cbc.jssStats.marksCount,
              intel.cbc.jssStats.kpseaCount,
              intel.cbc.jssStats.sbaScoresCount,
              intel.cbc.jssStats.sbaEvidenceCount,
            ],
          },
          {
            id: 'hub-completion',
            label: 'Marks Completion',
            value: `${intel.overallCompletionPct}%`,
            sub: `${intel.marksCompletion.length} subject checklists`,
            accentHex: '#0284c7',
            gradientCss: 'linear-gradient(135deg, #0284c7, #38bdf8)',
            icon: <BarChart3 size={15} />,
            trendText: intel.overallCompletionPct >= 85 ? 'On Track' : 'Pending',
            trendUp: intel.overallCompletionPct >= 75,
            progress: Math.round(intel.overallCompletionPct),
          },
          {
            id: 'hub-integrity',
            label: 'Integrity Index',
            value: `${intel.integrityScore}/100`,
            sub: `${intel.anomalies.length} Z-score outliers`,
            accentHex: intel.anomalies.length > 5 ? '#e11d48' : '#d97706',
            gradientCss:
              intel.anomalies.length > 5
                ? 'linear-gradient(135deg, #e11d48, #fb7185)'
                : 'linear-gradient(135deg, #d97706, #fbbf24)',
            icon: <ShieldAlert size={15} />,
            trendText: `${intel.anomalies.length} Z-Flags`,
            trendUp: intel.anomalies.length <= 5,
            progress: Math.round(intel.integrityScore),
          },
          {
            id: 'hub-risk',
            label: 'At-Risk & Flags',
            value: intel.atRiskStudents.length + intel.cbc.activeFlags.length,
            sub: `${intel.atRiskStudents.length} 8-4-4 · ${intel.cbc.activeFlags.length} CBC flags`,
            accentHex: '#dc2626',
            gradientCss: 'linear-gradient(135deg, #dc2626, #f87171)',
            icon: <AlertTriangle size={15} />,
            trendText: 'Intervention',
            trendUp: false,
            sparkData: [intel.atRiskStudents.length, intel.cbc.activeFlags.length],
          },
        ].map((spec) => (
          <UltraCompactCard key={spec.id} spec={spec} />
        ))}
      </div>

      {/* ══════════════════════════════════════════════════════════════════════
          3. DUAL 8-4-4 & CBC ANALYTICS SUITE
      ══════════════════════════════════════════════════════════════════════ */}
      <DualCurriculumAnalyticsSuite
        intel={intel}
        payload={payload}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        onSelectStudent={(stu) => setSelectedStudent(stu)}
        onInspectTable={(tb) => setInspectTableName(tb)}
      />

      {/* Student 360° Executive Dossier Modal */}
      <StudentDossierModal
        student={selectedStudent}
        payload={payload}
        selTerm={selTerm === 'ALL' ? '' : selTerm}
        onClose={() => setSelectedStudent(null)}
        onAction={handleAction}
      />

      {/* Live DB Table Inspector Modal */}
      <TableInspectorModal
        tableName={inspectTableName}
        payload={payload}
        onClose={() => setInspectTableName(null)}
      />
    </div>
  );
}
