'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import Link from 'next/link';
import toast from 'react-hot-toast';
import { supabase } from '@/lib/supabase';
import {
  FiBarChart2,
  FiClipboard,
  FiDownload,
  FiFileText,
  FiGrid,
  FiLayers,
  FiPrinter,
  FiRefreshCw,
  FiTrendingUp,
} from 'react-icons/fi';
import { HiOutlineDocumentReport } from 'react-icons/hi';

import {
  ULTRA_HERO_CARD_CLS,
  ULTRA_ACTION_TRAY_CLS,
  ULTRA_FILTER_SHELF_CLS,
  ULTRA_FILTER_SELECT_CLS,
  ULTRA_PILL_BTN_SECONDARY,
  ULTRA_PILL_BTN_CSV,
  ULTRA_PILL_BTN_PRINT,
  ULTRA_PILL_BTN_EXCEL,
} from '@/components/exams/shared/UltraCompactCard';
import type { PrincipalReportPayload } from '@/components/exams/principal-report/types';
import { fetchClientPrincipalFallback } from '@/components/exams/principal-report/fetchClientFallback';
import {
  StudentDossierModal,
  TableInspectorModal,
} from '@/components/exams/principal-report/DatabaseExplorerAndModals';
import type { CbcGradeBand } from '@/components/curriculum/cbc-tracking/KicdCurriculumCatalog';
import {
  CbcAnalyticsFilter,
  MOE_LEARNING_AREAS,
  computeCbcAnalyticsDashboard,
} from '@/components/exams/cbc-analytics/CbcAnalyticsDbEngine';
import {
  exportCbcAnalyticsCsv,
  exportCbcAnalyticsExcel,
} from '@/components/exams/cbc-analytics/UltraCbcAnalyticsExport';
import {
  UltraCbcReportsTab,
  UltraLiveBroadsheetTab,
  UltraReportsChartsStrip,
  UltraReportsCohortsTab,
  UltraReportsDirectoryTab,
  UltraReportsOrbCards,
  UltraReportsSbaAuditTab,
  UltraReportsTranscriptsTab,
} from '@/components/exams/cbc-reports/UltraCbcReportsUI';

const FONT_STACK = "'Outfit', 'Nunito', 'Inter', system-ui, -apple-system, sans-serif";

export default function UltraCbcReportsCenterPage() {
  const [payload, setPayload] = useState<PrincipalReportPayload | null>(null);
  const [schoolCbcMarks, setSchoolCbcMarks] = useState<any[]>([]);
  const [schoolCbcAssessments, setSchoolCbcAssessments] = useState<any[]>([]);
  const [kicdAlignments, setKicdAlignments] = useState<any[]>([]);
  const [healthAllergies, setHealthAllergies] = useState<any[]>([]);
  const [healthRecords, setHealthRecords] = useState<any[]>([]);
  const [clinicVisits, setClinicVisits] = useState<any[]>([]);
  const [schoolName, setSchoolName] = useState('ST. CATHERINE SECONDARY SCHOOL TEGAT');

  const [loading, setLoading] = useState(true);
  const [exportingExcel, setExportingExcel] = useState(false);

  // Filters
  const [gradeBand, setGradeBand] = useState<CbcGradeBand>('ALL');
  const [selForm, setSelForm] = useState<string>('all');
  const [selTerm, setSelTerm] = useState<string>('all');
  const [selStream, setSelStream] = useState<string>('all');
  const [selPathway, setSelPathway] = useState<string>('ALL');
  const [selLearningArea, setSelLearningArea] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const [activeTab, setActiveTab] = useState<UltraCbcReportsTab>('directory');
  const [dossierStudent, setDossierStudent] = useState<any | null>(null);
  const [inspectTableName, setInspectTableName] = useState<string | null>(null);

  const fetchAll = useCallback(async () => {
    setLoading(true);
    try {
      let reportPayload: PrincipalReportPayload | null = null;
      try {
        const res = await fetch('/api/exams/principal-report', { credentials: 'include' });
        if (res.ok) {
          const json = await res.json();
          if (json && json.students) reportPayload = json;
        }
      } catch {
        // fallback below
      }
      if (!reportPayload) {
        reportPayload = await fetchClientPrincipalFallback();
      }

      const [marksRes, scaRes, alignRes, allergyRes, ehrRes, clinicRes, schoolRes] = await Promise.all([
        (supabase as any)
          .from('school_cbc_marks')
          .select('id, student_id, subject_id, strand, sub_strand, competency_level, marks, term, term_id, academic_year, school_subjects(subject_name)')
          .limit(5000),
        (supabase as any).from('school_cbc_assessments').select('*').limit(5000),
        (supabase as any).from('school_kicd_alignment').select('*').order('id', { ascending: false }).limit(1000),
        supabase.from('school_health_allergies').select('*').limit(1000),
        supabase.from('school_health_records').select('*').limit(1500),
        supabase.from('school_clinic_visits').select('*').order('visit_date', { ascending: false }).limit(1000),
        supabase.from('school_info').select('school_name').limit(1).maybeSingle(),
      ]);

      setPayload(reportPayload);
      setSchoolCbcMarks(marksRes.data || []);
      setSchoolCbcAssessments(scaRes.data || []);
      setKicdAlignments(alignRes.data || []);
      setHealthAllergies(allergyRes.data || []);
      setHealthRecords(ehrRes.data || reportPayload?.healthRecords || []);
      setClinicVisits(clinicRes.data || reportPayload?.clinicVisits || []);

      if (schoolRes.data?.school_name) {
        setSchoolName(String(schoolRes.data.school_name).toUpperCase());
      } else if (reportPayload?.school?.school_name) {
        setSchoolName(String(reportPayload.school.school_name).toUpperCase());
      }
    } catch (err: any) {
      toast.error('Failed to sync CBC report center records: ' + (err?.message || 'Error'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  const filterObj: CbcAnalyticsFilter = useMemo(
    () => ({
      gradeBand,
      selForm,
      selTerm,
      selStream,
      selPathway,
      selLearningArea,
      searchQuery,
    }),
    [gradeBand, selForm, selTerm, selStream, selPathway, selLearningArea, searchQuery]
  );

  const data = useMemo(
    () =>
      computeCbcAnalyticsDashboard({
        payload,
        schoolCbcMarks,
        schoolCbcAssessments,
        kicdAlignments,
        healthAllergies,
        healthRecords,
        clinicVisits,
        filter: filterObj,
      }),
    [payload, schoolCbcMarks, schoolCbcAssessments, kicdAlignments, healthAllergies, healthRecords, clinicVisits, filterObj]
  );

  const activeTermLabel =
    selTerm === 'all'
      ? 'All Terms Combined'
      : payload?.terms?.find((t: any) => String(t.id) === selTerm)?.term_name || `Term ${selTerm}`;

  const handleExportExcel = async () => {
    setExportingExcel(true);
    try {
      await exportCbcAnalyticsExcel({
        data,
        filter: filterObj,
        schoolName,
        termLabel: activeTermLabel,
      });
      toast.success('Exported 6-Sheet CBC Master Reports Workbook!');
    } catch (err: any) {
      toast.error('Excel export failed: ' + (err?.message || 'Error'));
    } finally {
      setExportingExcel(false);
    }
  };

  const handleExportCsv = () => {
    exportCbcAnalyticsCsv(data);
    toast.success('Exported CBC Master Broadsheet CSV!');
  };

  const handleDossierAction = async (actionPayload: any) => {
    const sb = supabase as any;
    const termIdNum = selTerm !== 'all' ? Number(selTerm) : Number(payload?.terms?.[0]?.id || 1);
    await sb.from('cbc_student_comments').upsert(
      {
        student_id: actionPayload.student_id,
        term_id: termIdNum,
        principal_comment: actionPayload.principal_comment,
        class_teacher_comment: actionPayload.class_teacher_comment,
      },
      { onConflict: 'student_id,term_id' }
    );
    toast.success('Learner transcript comments saved!');
    await fetchAll();
  };

  const TABS: { id: UltraCbcReportsTab; label: string; badge?: string | number; icon: React.ReactNode }[] = [
    { id: 'directory', label: '21-Report Suite Directory', badge: '21', icon: <FiLayers size={13} /> },
    { id: 'broadsheet', label: 'Live CBC Broadsheet', badge: data.learnerRows.length, icon: <FiGrid size={13} /> },
    { id: 'transcripts', label: 'Merit & Printable Transcripts', badge: data.totalStudents, icon: <FiFileText size={13} /> },
    { id: 'sba_audit', label: 'SBA & KICD Compliance Audit', badge: data.sbaTasksCount + data.kpseaCount, icon: <FiClipboard size={13} /> },
    { id: 'cohorts', label: 'Pathways & Stream Cohorts', badge: data.streamParityRows.length, icon: <FiTrendingUp size={13} /> },
  ];

  return (
    <div
      className="min-h-screen px-3 sm:px-5 lg:px-6 py-4 space-y-4 bg-gradient-to-br from-[#eef4fb] via-[#f4f8fe] to-[#edf7f4]"
      style={{ fontFamily: FONT_STACK }}
    >
      {/* ── 1. ULTRA AURORA HERO + ACTION TRAY + FILTER SHELF ─────────────── */}
      <div className={ULTRA_HERO_CARD_CLS}>
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5 min-w-0">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-blue-600 via-indigo-600 to-teal-500 flex items-center justify-center text-white shadow-[0_10px_22px_-6px_rgba(37,99,235,0.45)] shrink-0">
              <HiOutlineDocumentReport size={26} />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-blue-50 text-blue-700 border border-blue-200/80">
                  KENYA KNEC • KICD • MoE CBC REPORTS COMMAND CENTER
                </span>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-emerald-50 text-emerald-700 border border-emerald-200/80">
                  • 21 Reports • {data.totalObs} Live Rubrics • {data.masteryPct}% EE+ME Mastery
                </span>
              </div>
              <h1 className="text-lg sm:text-xl lg:text-[22px] font-black text-slate-900 tracking-tight mt-1 leading-snug">
                {schoolName} — Ultra CBC Reports, Live Broadsheets & Transcript Studio
              </h1>
              <p className="text-xs text-slate-500 font-medium mt-0.5">
                All 21 KNEC-compliant report modules, live sizable-pagination broadsheets (5–25/pg), printable learner transcripts, OLS cohorts, SBA audits & 6-sheet Excel export
              </p>
            </div>
          </div>

          <div className={ULTRA_ACTION_TRAY_CLS}>
            <div className="flex items-center gap-1.5 flex-wrap justify-end">
              <button
                type="button"
                onClick={fetchAll}
                className={ULTRA_PILL_BTN_SECONDARY}
                disabled={loading}
              >
                <FiRefreshCw size={12} className={loading ? 'animate-spin' : ''} /> Sync DB
              </button>
              <Link
                href="/dashboard/exams/cbc-analytics"
                className="px-3 py-1.5 rounded-full bg-indigo-50 border border-indigo-200 text-indigo-700 hover:bg-indigo-100 text-xs font-bold inline-flex items-center gap-1 transition"
              >
                <FiBarChart2 size={12} /> CBC Analytics
              </Link>
              <Link
                href="/dashboard/exams/cbc-report-cards"
                className="px-3 py-1.5 rounded-full bg-teal-50 border border-teal-200 text-teal-700 hover:bg-teal-100 text-xs font-bold inline-flex items-center gap-1 transition"
              >
                <FiFileText size={12} /> Report Cards
              </Link>
            </div>
            <div className="flex items-center gap-1.5 flex-wrap justify-end">
              <button type="button" onClick={handleExportCsv} className={ULTRA_PILL_BTN_CSV}>
                <FiFileText size={12} /> CSV
              </button>
              <button type="button" onClick={() => window.print()} className={ULTRA_PILL_BTN_PRINT}>
                <FiPrinter size={12} /> Print
              </button>
              <button type="button" onClick={handleExportExcel} disabled={exportingExcel} className={ULTRA_PILL_BTN_EXCEL}>
                <FiDownload size={12} /> {exportingExcel ? 'Building...' : 'Ultra Excel (6 Sheets)'}
              </button>
            </div>
          </div>
        </div>

        {/* Ice-Blue Filter Shelf */}
        <div className={ULTRA_FILTER_SHELF_CLS}>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
            <div>
              <label className="block text-[9.5px] font-black uppercase tracking-wider text-slate-500 mb-1 px-1">CBC Tier</label>
              <select
                value={gradeBand}
                onChange={(e) => {
                  setGradeBand(e.target.value as CbcGradeBand);
                  setSelForm('all');
                }}
                className={ULTRA_FILTER_SELECT_CLS}
              >
                <option value="ALL">All CBC Tiers (Gr 1–12)</option>
                <option value="SENIOR">Senior School (Gr 10–12)</option>
                <option value="JSS">Junior Secondary (Gr 7–9)</option>
                <option value="PRIMARY">Primary / KPSEA (Gr 1–6)</option>
              </select>
            </div>

            <div>
              <label className="block text-[9.5px] font-black uppercase tracking-wider text-slate-500 mb-1 px-1">Class / Grade</label>
              <select value={selForm} onChange={(e) => setSelForm(e.target.value)} className={ULTRA_FILTER_SELECT_CLS}>
                <option value="all">All Classes ({data.totalStudents})</option>
                {(payload?.forms || []).map((f: any) => (
                  <option key={f.id} value={String(f.id)}>{f.form_name}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[9.5px] font-black uppercase tracking-wider text-slate-500 mb-1 px-1">Term</label>
              <select value={selTerm} onChange={(e) => setSelTerm(e.target.value)} className={ULTRA_FILTER_SELECT_CLS}>
                <option value="all">All Terms Combined</option>
                {(payload?.terms || []).map((t: any) => (
                  <option key={t.id} value={String(t.id)}>{t.term_name} ({t.academic_year || 'Active'})</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[9.5px] font-black uppercase tracking-wider text-slate-500 mb-1 px-1">Stream</label>
              <select value={selStream} onChange={(e) => setSelStream(e.target.value)} className={ULTRA_FILTER_SELECT_CLS}>
                <option value="all">All Streams</option>
                {(payload?.streams || []).map((s: any) => (
                  <option key={s.id} value={String(s.id)}>{s.stream_name || s.name}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[9.5px] font-black uppercase tracking-wider text-slate-500 mb-1 px-1">Pathway</label>
              <select value={selPathway} onChange={(e) => setSelPathway(e.target.value)} className={ULTRA_FILTER_SELECT_CLS}>
                <option value="ALL">All Pathways</option>
                <option value="STEM">🔬 STEM</option>
                <option value="ARTS">🎨 Arts & Sports</option>
                <option value="SOCIAL">🌍 Social Sciences</option>
              </select>
            </div>

            <div>
              <label className="block text-[9.5px] font-black uppercase tracking-wider text-slate-500 mb-1 px-1">Learning Area</label>
              <select value={selLearningArea} onChange={(e) => setSelLearningArea(e.target.value)} className={ULTRA_FILTER_SELECT_CLS}>
                <option value="ALL">All 7 Learning Areas</option>
                {MOE_LEARNING_AREAS.map((la) => (
                  <option key={la.area} value={la.area}>{la.icon} {la.area}</option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* ── 2. /dashboard GLOSSY ORB CLICKABLE CARDS ──────────────────────── */}
      <UltraReportsOrbCards data={data} />

      {/* ── 2B. ALWAYS-VISIBLE SIDE-BY-SIDE ANALYTICS CHARTS ──────────────── */}
      <UltraReportsChartsStrip data={data} />

      {/* ── 3. COMMAND TABS + QUICK SEARCH ───────────────────────────────── */}
      <div className="flex items-center gap-1.5 flex-wrap bg-white/85 backdrop-blur-sm p-1.5 rounded-2xl border border-slate-200/80 shadow-xs no-print">
        {TABS.map((t) => {
          const active = activeTab === t.id;
          return (
            <button
              type="button"
              key={t.id}
              onClick={() => setActiveTab(t.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition-all ${
                active
                  ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-100/80'
              }`}
            >
              {t.icon}
              <span>{t.label}</span>
              {t.badge !== undefined && (
                <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-black ${active ? 'bg-white/20 text-white' : 'bg-slate-200/80 text-slate-700'}`}>
                  {t.badge}
                </span>
              )}
            </button>
          );
        })}
        <input
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search learner in reports..."
          className="ml-auto px-3 py-1.5 text-xs font-semibold bg-white border border-slate-200 rounded-xl w-48 focus:outline-none focus:border-blue-500"
        />
      </div>

      {/* ── 4. ACTIVE MODULE ─────────────────────────────────────────────── */}
      {loading && !payload ? (
        <div className="bg-white/90 rounded-[22px] border border-slate-200 p-12 text-center space-y-2">
          <div className="w-8 h-8 border-2 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-sm font-black text-slate-700">Loading 21 CBC Report Engines & Live Transcripts...</p>
        </div>
      ) : (
        <>
          {activeTab === 'directory' && <UltraReportsDirectoryTab data={data} />}
          {activeTab === 'broadsheet' && <UltraLiveBroadsheetTab data={data} onOpenStudent={(s) => setDossierStudent(s)} />}
          {activeTab === 'transcripts' && (
            <UltraReportsTranscriptsTab
              data={data}
              schoolName={schoolName}
              termLabel={activeTermLabel}
              onOpenStudent={(s) => setDossierStudent(s)}
            />
          )}
          {activeTab === 'sba_audit' && <UltraReportsSbaAuditTab data={data} onInspectTable={(t) => setInspectTableName(t)} />}
          {activeTab === 'cohorts' && <UltraReportsCohortsTab data={data} />}
        </>
      )}

      {/* ── 5. MODALS ────────────────────────────────────────────────────── */}
      {payload && (
        <StudentDossierModal
          student={dossierStudent}
          payload={payload}
          selTerm={selTerm === 'all' ? String(payload.terms?.[0]?.id || '1') : selTerm}
          onClose={() => setDossierStudent(null)}
          onAction={handleDossierAction}
        />
      )}

      <TableInspectorModal
        tableName={inspectTableName}
        payload={payload}
        onClose={() => setInspectTableName(null)}
      />
    </div>
  );
}
