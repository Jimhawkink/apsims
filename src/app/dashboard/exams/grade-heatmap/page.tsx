'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import ExcelJS from 'exceljs';
import Link from 'next/link';
import toast, { Toaster } from 'react-hot-toast';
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
  Grid,
  RefreshCw,
  FileSpreadsheet,
  FileText,
  Printer,
  Sparkles,
  ExternalLink,
  Search,
  Layers,
  Compass,
  BookOpen,
} from 'lucide-react';
import { GRADE_ORDER } from '@/lib/knec-grading';
import { PrincipalReportPayload } from '@/components/exams/principal-report/types';
import { fetchClientPrincipalFallback } from '@/components/exams/principal-report/fetchClientFallback';
import { StudentDossierModal, TableInspectorModal } from '@/components/exams/principal-report/DatabaseExplorerAndModals';
import { buildHeatmapIntelligence, CBC_ORDER, CurriculumMode } from '@/components/exams/grade-heatmap/HeatmapEngine';
import { GradeHeatmapUI, HeatmapTabId } from '@/components/exams/grade-heatmap/GradeHeatmapUI';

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

export default function GradeHeatmapPage() {
  const [payload, setPayload] = useState<PrincipalReportPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [exportingExcel, setExportingExcel] = useState(false);

  // Scopes & Display State
  const [curriculum, setCurriculum] = useState<CurriculumMode>('dual');
  const [activeTab, setActiveTab] = useState<HeatmapTabId>('heatmap');
  const [selTerm, setSelTerm] = useState<string>('ALL');
  const [selForm, setSelForm] = useState<string>('');
  const [selStream, setSelStream] = useState<string>('');
  const [selExamType, setSelExamType] = useState<string>('ALL');
  const [selDepartment, setSelDepartment] = useState<string>('');
  const [search, setSearch] = useState<string>('');

  // Drilldown Modals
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
      toast.error(err?.message || 'Failed to load examination intelligence data');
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
      toast.success('Updated & synced to database');
      await loadAll(true);
    } catch (err: any) {
      toast.error(err?.message || 'Failed to update record');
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
    () => ({ selTerm, selForm, selStream, selExamType, selDepartment, search }),
    [selTerm, selForm, selStream, selExamType, selDepartment, search]
  );

  const intel = useMemo(() => {
    if (!payload) return null;
    return buildHeatmapIntelligence(payload, filters);
  }, [payload, filters]);

  const currentTerm = useMemo(() => {
    if (!payload || selTerm === 'ALL') return null;
    return payload.terms.find((t) => String(t.id) === selTerm) || null;
  }, [payload, selTerm]);

  const scopeLabel = currentTerm
    ? `${currentTerm.term_name} ${currentTerm.year || currentTerm.academic_year || ''}`.trim()
    : `All Terms (${new Date().getFullYear()})`;

  // ─── 4-Sheet Ultra ExcelJS Export ──────────────────────────────────────────
  const handleExportUltraExcel = async () => {
    if (!payload || !intel || exportingExcel) return;
    setExportingExcel(true);
    try {
      const wb = new ExcelJS.Workbook();
      wb.creator = payload.school?.school_name || 'APSIMS Ultra Grade Heatmap';
      wb.created = new Date();

      const styleHeader = (row: ExcelJS.Row, bgArgb: string) => {
        row.height = 24;
        row.eachCell((c) => {
          c.font = { name: 'Calibri', size: 10.5, bold: true, color: { argb: 'FFFFFFFF' } };
          c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: bgArgb } };
          c.alignment = { vertical: 'middle', horizontal: 'left' };
        });
      };

      // Sheet 1: 8-4-4 Subject × Grade Matrix
      const ws1 = wb.addWorksheet('8-4-4 Subject Heatmap', { views: [{ state: 'frozen', ySplit: 2 }] });
      const b1 = ws1.addRow([`${payload.school?.school_name || 'SCHOOL'} — 8-4-4 SUBJECT × GRADE MATRIX (${scopeLabel})`]);
      ws1.mergeCells(1, 1, 1, 22);
      b1.height = 28;
      b1.getCell(1).font = { name: 'Calibri', size: 12, bold: true, color: { argb: 'FFFFFFFF' } };
      b1.getCell(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF4F46E5' } };

      const h1 = ws1.addRow([
        'Subject', 'Department', 'Teacher', 'N', 'Mean %', 'Median %', 'StdDev', 'Grade', '12-Pt', 'DI (C+%)', 'vs Nat %', ...GRADE_ORDER,
      ]);
      styleHeader(h1, 'FF6366F1');
      intel.subjectRows844.forEach((s) => {
        ws1.addRow([
          s.subjectName, s.departmentName, s.teacherName, s.entries,
          Number(s.stats.mean.toFixed(1)), Number(s.stats.median.toFixed(1)),
          Number(s.stats.stdDev.toFixed(1)), s.meanGrade, s.meanPoints12,
          s.kuccpsRatePct, s.vsNatGap, ...GRADE_ORDER.map((g) => s.gradeCounts[g] || 0),
        ]);
      });
      ws1.columns.forEach((c, idx) => { c.width = idx <= 2 ? 22 : 10; });

      // Sheet 2: Class & Stream Parity Matrix
      const ws2 = wb.addWorksheet('Class & Stream Heatmap', { views: [{ state: 'frozen', ySplit: 1 }] });
      const h2 = ws2.addRow([
        'Cohort / Stream', 'System', 'Learners', 'Entries', 'Mean %', 'Grade', 'Pass %', 'C+ Rate %', 'CBC EE+ME %', ...GRADE_ORDER,
      ]);
      styleHeader(h2, 'FF059669');
      [...intel.streamRows, ...intel.formRows].forEach((r) => {
        ws2.addRow([
          r.name, r.subLabel, r.distinctStudents, r.entries, r.mean, r.meanGrade,
          r.passRate, r.kuccpsRatePct, r.cbcMasteryPct, ...GRADE_ORDER.map((g) => r.gradeCounts[g] || 0),
        ]);
      });
      ws2.columns.forEach((c, idx) => { c.width = idx === 0 ? 22 : 11; });

      // Sheet 3: Kenya MoE CBC Rubrics & Learning Areas
      const ws3 = wb.addWorksheet('CBC Rubrics & Areas', { views: [{ state: 'frozen', ySplit: 1 }] });
      const h3 = ws3.addRow([
        'Learning Area / Subject', 'Facilitator', 'Assessed', 'Mean %', '4-Pt Index', 'EE+ME Mastery %', 'Dominant', 'EE', 'ME', 'AE', 'BE',
      ]);
      styleHeader(h3, 'FF0891B2');
      intel.cbc.subjectRows.forEach((a) => {
        ws3.addRow([
          a.name, a.teacherName, a.entries, a.meanScore, a.weightedIndex,
          a.masteryPct, a.dominantRubric, a.rubricCounts.EE, a.rubricCounts.ME, a.rubricCounts.AE, a.rubricCounts.BE,
        ]);
      });
      ws3.columns.forEach((c, idx) => { c.width = idx <= 1 ? 24 : 13; });

      // Sheet 4: Z-Score Audit & OLS Forecast
      const ws4 = wb.addWorksheet('Z-Score & OLS Audit', { views: [{ state: 'frozen', ySplit: 1 }] });
      const h4 = ws4.addRow(['Adm No', 'Student', 'Class', 'Subject', 'Exam', 'Score %', 'Grade', 'Z-Score']);
      styleHeader(h4, 'FFD97706');
      intel.zOutliers.forEach((o) => {
        ws4.addRow([
          o.admNo, o.fullName, `${o.formName} ${o.streamName}`, o.subjectName,
          o.examType, o.score, o.gradeOrRubric, o.zScore ?? 0,
        ]);
      });
      ws4.columns.forEach((c) => { c.width = 18; });

      const buf = await wb.xlsx.writeBuffer();
      const blob = new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `Ultra_Grade_Heatmap_${new Date().toISOString().slice(0, 10)}.xlsx`;
      a.click();
      URL.revokeObjectURL(a.href);
      toast.success('Exported 4-Sheet Ultra Heatmap Workbook');
    } catch (err: any) {
      toast.error(err?.message || 'Excel export failed');
    } finally {
      setExportingExcel(false);
    }
  };

  // ─── Clean UTF-8 CSV Export ────────────────────────────────────────────────
  const handleExportCsv = () => {
    if (!intel) return;
    if (curriculum === 'cbc') {
      const headers = ['Learning Area', 'Facilitator', 'Assessed', 'Mean %', '4-Pt Index', 'EE+ME %', ...CBC_ORDER];
      const rows = intel.cbc.subjectRows.map((a) => [
        a.name, a.teacherName, a.entries, a.meanScore, a.weightedIndex, `${a.masteryPct}%`, ...CBC_ORDER.map((lv) => a.rubricCounts[lv] || 0),
      ]);
      const csv = '\uFEFF' + [headers, ...rows].map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\r\n');
      const link = document.createElement('a');
      link.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
      link.download = `CBC_Rubric_Heatmap_${new Date().toISOString().slice(0, 10)}.csv`;
      link.click();
      URL.revokeObjectURL(link.href);
      toast.success('Exported CBC Rubric CSV');
      return;
    }

    const headers = ['Subject', 'Department', 'Teacher', 'N', 'Mean %', 'Grade', 'DI (C+%)', ...GRADE_ORDER];
    const rows = intel.subjectRows844.map((s) => [
      s.subjectName, s.departmentName, s.teacherName, s.entries,
      s.stats.mean.toFixed(1), s.meanGrade, `${s.kuccpsRatePct}%`,
      ...GRADE_ORDER.map((g) => s.gradeCounts[g] || 0),
    ]);
    const csv = '\uFEFF' + [headers, ...rows].map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\r\n');
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
    link.download = `KNEC_Grade_Heatmap_${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(link.href);
    toast.success('Exported 8-4-4 Grade Heatmap CSV');
  };

  if (loading || !payload || !intel) {
    return (
      <div className="flex flex-col items-center justify-center h-[65vh] gap-3">
        <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-indigo-600 via-blue-600 to-cyan-500 text-white flex items-center justify-center shadow-lg">
          <Grid size={22} className="animate-pulse" />
        </div>
        <div className="text-sm font-bold text-slate-800">Booting Ultra Dual-Curriculum Grade Heatmap...</div>
        <div className="text-xs text-slate-500">Synchronizing KNEC 12-Grade Matrices, Stream Parity, OLS Trends &amp; MoE CBC Rubrics</div>
      </div>
    );
  }

  return (
    <div className="space-y-4 pb-10">
      <Toaster position="top-right" />
      <style>{`
        @media print {
          .no-print { display: none !important; }
          body { background: #fff !important; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
        }
      `}</style>

      {/* ══════════════════════════════════════════════════════════════════════
          1. ULTRA COMMAND HERO HEADER & MULTI-DIMENSIONAL FILTERS
      ══════════════════════════════════════════════════════════════════════ */}
      <div className="bg-gradient-to-r from-white via-indigo-50/80 to-cyan-50/75 rounded-2xl border border-indigo-200 shadow-sm p-4 space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-indigo-600 via-blue-600 to-cyan-500 text-white flex items-center justify-center shadow-md shrink-0">
              <Sparkles size={20} />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-800 border border-indigo-200 text-[10px] font-bold uppercase tracking-wider">
                  Ultra Grade &amp; Competency Matrix
                </span>
                <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200 text-[10px] font-bold">
                  ● {scopeLabel} · {intel.marksCount.toLocaleString()} Marks · {intel.cbc.totalEntries.toLocaleString()} CBC
                </span>
              </div>
              <h1 className="text-lg sm:text-xl font-black text-slate-900 mt-1">
                {payload.school?.school_name || 'APSIMS'} — Subject × Grade &amp; CBC Rubric Heatmap
              </h1>
              <p className="text-xs text-slate-600">
                Interactive 12-grade KNEC matrix, stream parity heatmaps, Ultra Subject Cards, OLS regression trajectories &amp; Kenya MoE CBC Strands
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 no-print">
            {/* 3-Way Curriculum Selector */}
            <div className="flex items-center gap-1 bg-white p-1 rounded-xl border border-indigo-200 shadow-xs">
              {[
                { k: 'dual', l: 'Dual View', icon: <Layers size={12} /> },
                { k: '844', l: '8-4-4 KCSE', icon: <BookOpen size={12} /> },
                { k: 'cbc', l: 'CBC MoE', icon: <Compass size={12} /> },
              ].map((m) => (
                <button
                  key={m.k}
                  onClick={() => {
                    setCurriculum(m.k as CurriculumMode);
                    if (m.k === 'cbc' && activeTab === 'charts') setActiveTab('cbc');
                  }}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 transition ${
                    curriculum === m.k
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {m.icon}
                  <span>{m.l}</span>
                </button>
              ))}
            </div>

            <Link
              href="/dashboard/exams/analytics-hub"
              className="px-3 py-1.5 rounded-xl bg-white border border-purple-200 text-purple-700 hover:bg-purple-50 text-xs font-bold inline-flex items-center gap-1"
            >
              <span>Analytics Hub</span>
              <ExternalLink size={11} />
            </Link>
            <button
              onClick={() => loadAll(true)}
              disabled={refreshing}
              className="px-3 py-1.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-bold inline-flex items-center gap-1.5 shadow-sm"
            >
              <RefreshCw size={13} className={refreshing ? 'animate-spin text-indigo-600' : 'text-indigo-600'} />
              <span>Sync</span>
            </button>
            <button
              onClick={handleExportUltraExcel}
              disabled={exportingExcel}
              className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-sm disabled:opacity-60"
            >
              <FileSpreadsheet size={13} />
              <span>{exportingExcel ? 'Building...' : 'Ultra Excel (4 Sheets)'}</span>
            </button>
            <button
              onClick={handleExportCsv}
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

        {/* 6 Live Schema-Safe Filter Controls */}
        <div className="pt-2.5 border-t border-indigo-100 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 no-print">
          <div>
            <label className="text-[10px] font-bold uppercase text-slate-500 block mb-0.5">Academic Term</label>
            <select
              value={selTerm}
              onChange={(e) => setSelTerm(e.target.value)}
              className="w-full px-2.5 py-1.5 text-xs font-semibold bg-white border border-slate-200 rounded-lg"
            >
              <option value="ALL">All Terms Combined</option>
              {payload.terms.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.term_name} {t.year || t.academic_year || ''}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-[10px] font-bold uppercase text-slate-500 block mb-0.5">Form / Grade Level</label>
            <select
              value={selForm}
              onChange={(e) => setSelForm(e.target.value)}
              className="w-full px-2.5 py-1.5 text-xs font-semibold bg-white border border-slate-200 rounded-lg"
            >
              <option value="">All Forms &amp; Grades ({payload.students.length})</option>
              {payload.forms.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.form_name} ({f.education_system || '8-4-4/CBC'})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-[10px] font-bold uppercase text-slate-500 block mb-0.5">Stream Filter</label>
            <select
              value={selStream}
              onChange={(e) => setSelStream(e.target.value)}
              className="w-full px-2.5 py-1.5 text-xs font-semibold bg-white border border-slate-200 rounded-lg"
            >
              <option value="">All Streams</option>
              {payload.streams.map((st) => (
                <option key={st.id} value={st.id}>{st.stream_name}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-[10px] font-bold uppercase text-slate-500 block mb-0.5">Exam Series</label>
            <select
              value={selExamType}
              onChange={(e) => setSelExamType(e.target.value)}
              className="w-full px-2.5 py-1.5 text-xs font-semibold bg-white border border-slate-200 rounded-lg"
            >
              <option value="ALL">All Weighted Series</option>
              {examTypeOptions.map((ex) => (
                <option key={ex} value={ex}>{ex}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-[10px] font-bold uppercase text-slate-500 block mb-0.5">Department</label>
            <select
              value={selDepartment}
              onChange={(e) => setSelDepartment(e.target.value)}
              className="w-full px-2.5 py-1.5 text-xs font-semibold bg-white border border-slate-200 rounded-lg"
            >
              <option value="">All Departments</option>
              {intel.departmentNames.map((d) => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-[10px] font-bold uppercase text-slate-500 block mb-0.5">Search Subject / Teacher</label>
            <div className="relative">
              <Search size={12} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Filter subjects..."
                className="w-full pl-7 pr-2.5 py-1.5 text-xs font-semibold bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-400"
              />
            </div>
          </div>
        </div>
      </div>

      {/* ══════════════════════════════════════════════════════════════════════
          2. ULTRA CARDS DECK, MATRICES, CHARTS & CBC WORKBENCH
      ══════════════════════════════════════════════════════════════════════ */}
      <GradeHeatmapUI
        intel={intel}
        curriculum={curriculum}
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
