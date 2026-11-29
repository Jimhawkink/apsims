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
  Award,
  RefreshCw,
  FileSpreadsheet,
  FileText,
  Printer,
  Sparkles,
  ExternalLink,
  Search,
} from 'lucide-react';
import { PrincipalReportPayload } from '@/components/exams/principal-report/types';
import { fetchClientPrincipalFallback } from '@/components/exams/principal-report/fetchClientFallback';
import { StudentDossierModal, TableInspectorModal } from '@/components/exams/principal-report/DatabaseExplorerAndModals';
import { buildNationalReadinessIntelligence } from '@/components/exams/national-readiness/ReadinessEngine';
import { NationalReadinessSuite, ReadinessTabId } from '@/components/exams/national-readiness/NationalReadinessSuite';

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

export default function NationalReadinessPage() {
  const [payload, setPayload] = useState<PrincipalReportPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [exportingExcel, setExportingExcel] = useState(false);

  // Scopes
  const [selTerm, setSelTerm] = useState<string>('ALL');
  const [selForm, setSelForm] = useState<string>('');
  const [selStream, setSelStream] = useState<string>('');
  const [selExamType, setSelExamType] = useState<string>('ALL');
  const [selTier, setSelTier] = useState<string>('ALL');
  const [search, setSearch] = useState<string>('');
  const [activeTab, setActiveTab] = useState<ReadinessTabId>('overview');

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
      toast.error(err?.message || 'Failed to synchronize National Readiness report');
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
      toast.error(err?.message || 'Update failed');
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
    () => ({ selTerm, selForm, selStream, selExamType, selTier, search }),
    [selTerm, selForm, selStream, selExamType, selTier, search]
  );

  const intel = useMemo(() => {
    if (!payload) return null;
    return buildNationalReadinessIntelligence(payload, filters);
  }, [payload, filters]);

  const currentTerm = useMemo(() => {
    if (!payload || selTerm === 'ALL') return null;
    return payload.terms.find((t) => String(t.id) === selTerm) || null;
  }, [payload, selTerm]);

  const scopeLabel = currentTerm
    ? `${currentTerm.term_name} ${currentTerm.year || currentTerm.academic_year || ''}`.trim()
    : `All Terms (${new Date().getFullYear()})`;

  // ─── 5-Sheet Ultra ExcelJS Export ──────────────────────────────────────────
  const handleExportUltraExcel = async () => {
    if (!payload || !intel || exportingExcel) return;
    setExportingExcel(true);
    try {
      const wb = new ExcelJS.Workbook();
      wb.creator = payload.school?.school_name || 'APSIMS National Readiness';
      wb.created = new Date();

      const styleHeader = (row: ExcelJS.Row, bgArgb: string) => {
        row.height = 24;
        row.eachCell((c) => {
          c.font = { name: 'Calibri', size: 10.5, bold: true, color: { argb: 'FFFFFFFF' } };
          c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: bgArgb } };
          c.alignment = { vertical: 'middle', horizontal: 'left' };
        });
      };

      // Sheet 1: Candidate KCSE & KUCCPS Predictor
      const ws1 = wb.addWorksheet('Candidate Readiness', { views: [{ state: 'frozen', ySplit: 2 }] });
      const b1 = ws1.addRow([`${payload.school?.school_name || 'SCHOOL'} — NATIONAL EXAM CANDIDATE READINESS (${scopeLabel})`]);
      ws1.mergeCells(1, 1, 1, 12);
      b1.height = 28;
      b1.getCell(1).font = { name: 'Calibri', size: 12, bold: true, color: { argb: 'FFFFFFFF' } };
      b1.getCell(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF059669' } };

      const h1 = ws1.addRow([
        'Rank', 'Adm No', 'Candidate Name', 'Class', 'Subjects', 'Best-7 Pts', 'Mean Grade',
        'Weighted Avg %', 'Gap to C+', 'Core Gate (/3)', 'Readiness %', 'Pathway Band',
      ]);
      styleHeader(h1, 'FF0D9488');
      intel.candidateReadiness.forEach((c) => {
        ws1.addRow([
          c.rank, c.admNo, c.fullName, `${c.formName} ${c.streamName}`, c.subjectsCount,
          c.best7Points, c.meanGrade, c.weightedAvg, c.pointsGapToCPlus, c.compulsoryPassed,
          c.readinessScore, c.band,
        ]);
      });
      ws1.columns.forEach((col, idx) => { col.width = idx === 2 ? 24 : 14; });

      // Sheet 2: Subject vs National KNEC
      const ws2 = wb.addWorksheet('Subject vs National', { views: [{ state: 'frozen', ySplit: 1 }] });
      const h2 = ws2.addRow([
        'Subject', 'Dept', 'Teacher', 'Candidates', 'Weighted Mean %', 'KNEC National %',
        'Gap vs Nat', 'Grade', 'Pass %', 'A/A- %', 'Crit E %', 'Syllabus %', 'Readiness %', 'Tier',
      ]);
      styleHeader(h2, 'FF4F46E5');
      intel.subjectReadiness.forEach((s) => {
        ws2.addRow([
          s.subjectName, s.departmentName, s.teacherName, s.count, s.weightedMean, s.nationalMean,
          s.natGap, s.grade, s.passRate, s.excellenceRate, s.criticalRate, s.syllabusPct, s.readinessScore, s.tier,
        ]);
      });
      ws2.columns.forEach((col, idx) => { col.width = idx <= 2 ? 22 : 12; });

      // Sheet 3: Stream Parity & Target Deviations
      const ws3 = wb.addWorksheet('Stream & Target Audit', { views: [{ state: 'frozen', ySplit: 1 }] });
      const h3 = ws3.addRow([
        'Stream / Class', 'System', 'Candidates', 'University Ready', 'Borderline Push', 'C+ Rate %', 'Mean %', 'Grade', 'Readiness %', 'CBC EE+ME %',
      ]);
      styleHeader(h3, 'FF0284C7');
      intel.streamReadiness.forEach((st) => {
        ws3.addRow([
          st.name, st.system, st.candidates, st.universityReadyCount, st.borderlineCount,
          st.universityRatePct, st.meanAvg, st.meanGrade, st.readinessScore, st.cbcMasteryPct,
        ]);
      });
      ws3.columns.forEach((col, idx) => { col.width = idx === 0 ? 22 : 14; });

      // Sheet 4: CBC, KPSEA & SBA
      const ws4 = wb.addWorksheet('CBC KPSEA & SBA', { views: [{ state: 'frozen', ySplit: 1 }] });
      const h4 = ws4.addRow(['Learning Area', 'Entries', 'Mean %', '4-Pt Index', 'EE+ME %', 'EE', 'ME', 'AE', 'BE']);
      styleHeader(h4, 'FF0891B2');
      intel.cbc.areaReadiness.forEach((a) => {
        ws4.addRow([a.name, a.entries, a.mean, a.weightedIndex, a.masteryPct, a.EE, a.ME, a.AE, a.BE]);
      });
      ws4.columns.forEach((col, idx) => { col.width = idx === 0 ? 26 : 12; });

      // Sheet 5: 7-Pillar Institutional Audit
      const ws5 = wb.addWorksheet('7-Pillar Checklist', { views: [{ state: 'frozen', ySplit: 1 }] });
      const h5 = ws5.addRow(['Pillar', 'Metric', 'Score %', 'Status', 'Detail']);
      styleHeader(h5, 'FF7C3AED');
      intel.pillars.forEach((p) => {
        ws5.addRow([p.title, p.metric, p.scorePct, p.status, p.detail]);
      });
      ws5.columns.forEach((col, idx) => { col.width = idx === 4 ? 42 : 22; });

      const buf = await wb.xlsx.writeBuffer();
      const blob = new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `National_Exam_Readiness_${new Date().toISOString().slice(0, 10)}.xlsx`;
      a.click();
      URL.revokeObjectURL(a.href);
      toast.success('Exported 5-Sheet National Readiness Workbook');
    } catch (err: any) {
      toast.error(err?.message || 'Excel export failed');
    } finally {
      setExportingExcel(false);
    }
  };

  // ─── Clean UTF-8 CSV Export ────────────────────────────────────────────────
  const handleExportCsv = () => {
    if (!intel) return;
    const headers = ['Subject', 'Teacher', 'Candidates', 'Weighted Mean %', 'KNEC National %', 'Gap', 'Grade', 'Pass %', 'Readiness %', 'Status'];
    const rows = intel.subjectReadiness.map((s) => [
      s.subjectName, s.teacherName, s.count, s.weightedMean, s.nationalMean,
      s.natGap, s.grade, `${s.passRate}%`, `${s.readinessScore}%`, s.tier,
    ]);
    const csv = '\uFEFF' + [headers, ...rows].map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\r\n');
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
    link.download = `National_Readiness_Subjects_${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(link.href);
    toast.success('Exported Subject National Readiness CSV');
  };

  if (loading || !payload || !intel) {
    return (
      <div className="flex flex-col items-center justify-center h-[65vh] gap-3">
        <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-emerald-600 via-teal-600 to-indigo-600 text-white flex items-center justify-center shadow-lg">
          <Award size={22} className="animate-pulse" />
        </div>
        <div className="text-sm font-bold text-slate-800">Compiling National Examination Readiness Intelligence...</div>
        <div className="text-xs text-slate-500">Computing KNEC Best-7 Candidates, KUCCPS Cutoffs, OLS Projections, KPSEA &amp; SBA Portfolio</div>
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
          1. ULTRA COMMAND HERO & MULTI-DIMENSIONAL SCOPE FILTERS
      ══════════════════════════════════════════════════════════════════════ */}
      <div className="bg-gradient-to-r from-white via-emerald-50/80 to-indigo-50/75 rounded-2xl border border-emerald-200 shadow-sm p-4 space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-emerald-600 via-teal-600 to-indigo-600 text-white flex items-center justify-center shadow-md shrink-0">
              <Sparkles size={20} />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200 text-[10px] font-bold uppercase tracking-wider">
                  KNEC KCSE · KJSEA · KPSEA National Readiness Command
                </span>
                <span className="px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-800 border border-indigo-200 text-[10px] font-bold">
                  ● {scopeLabel} · {intel.totalCandidatesAnalyzed} Candidates · Readiness {intel.overallReadiness}%
                </span>
              </div>
              <h1 className="text-lg sm:text-xl font-black text-slate-900 mt-1">
                {payload.school?.school_name || 'APSIMS'} — National Examination Readiness &amp; KUCCPS Benchmark
              </h1>
              <p className="text-xs text-slate-600">
                CAT-weighted candidate Best-7 predictions, Borderline C+ push tracker, KNEC National variance, 7-Pillar audit, OLS projections &amp; CBC/KPSEA/SBA readiness
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 no-print">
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
              <RefreshCw size={13} className={refreshing ? 'animate-spin text-emerald-600' : 'text-emerald-600'} />
              <span>Sync</span>
            </button>
            <button
              onClick={handleExportUltraExcel}
              disabled={exportingExcel}
              className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-sm disabled:opacity-60"
            >
              <FileSpreadsheet size={13} />
              <span>{exportingExcel ? 'Building...' : 'Ultra Excel (5 Sheets)'}</span>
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

        {/* 6 Live Filters */}
        <div className="pt-2.5 border-t border-emerald-100 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 no-print">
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
            <label className="text-[10px] font-bold uppercase text-slate-500 block mb-0.5">Cohort / Form / Grade</label>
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
              <option value="ALL">CAT-Weighted All Series</option>
              {examTypeOptions.map((ex) => (
                <option key={ex} value={ex}>{ex}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-[10px] font-bold uppercase text-slate-500 block mb-0.5">Readiness Status</label>
            <select
              value={selTier}
              onChange={(e) => setSelTier(e.target.value)}
              className="w-full px-2.5 py-1.5 text-xs font-semibold bg-white border border-slate-200 rounded-lg"
            >
              <option value="ALL">All Status Tiers</option>
              <option value="Ready">Ready (≥70%)</option>
              <option value="Approaching">Approaching (48–69%)</option>
              <option value="Not Ready">Not Ready (&lt;48%)</option>
            </select>
          </div>

          <div>
            <label className="text-[10px] font-bold uppercase text-slate-500 block mb-0.5">Search Subject / Candidate</label>
            <div className="relative">
              <Search size={12} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search..."
                className="w-full pl-7 pr-2.5 py-1.5 text-xs font-semibold bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-emerald-400"
              />
            </div>
          </div>
        </div>
      </div>

      {/* ══════════════════════════════════════════════════════════════════════
          2. ULTRA READINESS CARDS, PILLARS, FUNNEL, CHARTS & CBC CENTER
      ══════════════════════════════════════════════════════════════════════ */}
      <NationalReadinessSuite
        intel={intel}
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
