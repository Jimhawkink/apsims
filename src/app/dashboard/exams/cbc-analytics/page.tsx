'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import Link from 'next/link';
import toast from 'react-hot-toast';
import { supabase } from '@/lib/supabase';
import {
  FiBarChart2,
  FiCompass,
  FiDatabase,
  FiDownload,
  FiEdit3,
  FiFileText,
  FiFlag,
  FiGrid,
  FiLayers,
  FiPrinter,
  FiRefreshCw,
  FiUsers,
} from 'react-icons/fi';
import { HiOutlineChartBar } from 'react-icons/hi2';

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
import { FlagBeLearnerModal } from '@/components/curriculum/cbc-tracking/UltraCbcTrackingUI';

import {
  CbcAnalyticsFilter,
  MOE_LEARNING_AREAS,
  computeCbcAnalyticsDashboard,
} from '@/components/exams/cbc-analytics/CbcAnalyticsDbEngine';
import {
  UltraAnalyticsInterventionsTab,
  UltraAnalyticsKicdTab,
  UltraAnalyticsLearnerRosterTab,
  UltraAnalyticsOverviewTab,
  UltraAnalyticsParityTab,
  UltraAnalyticsPathwaysSbaTab,
  UltraAnalyticsTelemetryStrip,
  UltraAnalyticsVaultAndGuideTab,
  UltraCbcAnalyticsOrbCards,
  UltraCbcAnalyticsTab,
} from '@/components/exams/cbc-analytics/UltraCbcAnalyticsUI';
import {
  exportCbcAnalyticsCsv,
  exportCbcAnalyticsExcel,
} from '@/components/exams/cbc-analytics/UltraCbcAnalyticsExport';

const FONT_STACK = "'Outfit', 'Nunito', 'Inter', system-ui, -apple-system, sans-serif";

export default function UltraCbcAnalyticsPage() {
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

  const [activeTab, setActiveTab] = useState<UltraCbcAnalyticsTab>('overview');

  // Interactive Modals
  const [dossierStudent, setDossierStudent] = useState<any | null>(null);
  const [inspectTableName, setInspectTableName] = useState<string | null>(null);
  const [flagModalState, setFlagModalState] = useState<{ open: boolean; studentId?: number }>({ open: false });

  // ── Load All CBC / JSS / KPSEA / SBA / KICD / MoH Tables Live ──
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
      toast.error('Failed to sync CBC analytics records: ' + (err?.message || 'Unknown error'));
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
      toast.success('Exported 6-Sheet Ultra CBC Analytics Workbook!');
    } catch (err: any) {
      toast.error('Excel export failed: ' + (err?.message || 'Error'));
    } finally {
      setExportingExcel(false);
    }
  };

  const handleExportCsv = () => {
    exportCbcAnalyticsCsv(data);
    toast.success('Exported Learner 360° CBC CSV!');
  };

  const handleFlagBeLearner = async (flagPayload: { student_id: number; reason: string; plan: string }) => {
    const sb = supabase as any;
    const termIdNum = selTerm !== 'all' ? Number(selTerm) : Number(payload?.terms?.[0]?.id || 1);
    const { error } = await sb.from('cbc_intervention_flags').insert({
      student_id: flagPayload.student_id,
      term_id: termIdNum,
      reason: flagPayload.reason,
      intervention_plan: flagPayload.plan,
      status: 'open',
      flagged_at: new Date().toISOString(),
    });
    if (error) {
      const { error: noteErr } = await sb.from('cbc_teacher_notes').insert({
        student_id: flagPayload.student_id,
        term_id: termIdNum,
        title: 'BE Intervention Flag',
        note: `${flagPayload.reason} — Plan: ${flagPayload.plan}`,
      });
      if (noteErr) {
        toast.error('Could not log flag: ' + error.message);
        throw error;
      }
    }
    toast.success('Learner flagged for KICD remedial support!');
    await fetchAll();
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
    toast.success('Learner dossier comments saved!');
    await fetchAll();
  };

  const TABS: { id: UltraCbcAnalyticsTab; label: string; badge?: string | number; icon: React.ReactNode }[] = [
    { id: 'overview', label: 'Overview, Stats & Heatmap', badge: data.totalObs, icon: <FiBarChart2 size={13} /> },
    { id: 'learners', label: 'Learner 360° Roster (10/pg)', badge: data.learnerRows.length, icon: <FiUsers size={13} /> },
    { id: 'parity', label: 'Stream, Gender & Teacher Parity', badge: data.teacherParityRows.length, icon: <FiGrid size={13} /> },
    { id: 'kicd', label: 'KICD Competencies & Values', badge: `${data.avgCompetencyPct}%`, icon: <FiCompass size={13} /> },
    { id: 'pathways', label: 'Pathways, JSS & SBA Vault', badge: data.sbaTasksCount + data.kpseaCount, icon: <FiLayers size={13} /> },
    { id: 'interventions', label: 'BE Watch & MoH Alerts', badge: data.beRemedialQueue.length, icon: <FiFlag size={13} /> },
    { id: 'vault', label: '22 DB Tables & MoE Guide', badge: data.connectedTables.filter((t) => t.count > 0).length, icon: <FiDatabase size={13} /> },
  ];

  return (
    <div
      className="min-h-screen px-3 sm:px-5 lg:px-6 py-4 space-y-4 bg-gradient-to-br from-[#eef4fb] via-[#f4f8fe] to-[#edf7f4]"
      style={{ fontFamily: FONT_STACK }}
    >
      {/* ── 1. ULTRA FROSTED AURORA HERO + ACTION TRAY + FILTER SHELF ────── */}
      <div className={ULTRA_HERO_CARD_CLS}>
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5 min-w-0">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-indigo-600 via-blue-600 to-emerald-500 flex items-center justify-center text-white shadow-[0_10px_22px_-6px_rgba(37,99,235,0.45)] shrink-0">
              <HiOutlineChartBar size={26} />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-indigo-50 text-indigo-700 border border-indigo-200/80">
                  KENYA MoE / KICD EXECUTIVE CBC ANALYTICS INTELLIGENCE HUB
                </span>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-emerald-50 text-emerald-700 border border-emerald-200/80">
                  • {data.totalObs} Fused Rubrics • {data.connectedTables.length} Connected DB Tables • r={data.statisticalSummary.pearsonAttMastery}
                </span>
              </div>
              <h1 className="text-lg sm:text-xl lg:text-[22px] font-black text-slate-900 tracking-tight mt-1 leading-snug">
                {schoolName} — Ultra CBC Psychometrics, Pathways, Teacher Parity & Wellness Analytics
              </h1>
              <p className="text-xs text-slate-500 font-medium mt-0.5">
                Multi-table database intelligence uniting CBC Marks, LO Rubrics, OLS Mastery Regressions, Attendance Correlation, Stream & Gender Equity, Teacher Effectiveness & MoH Wellness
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
                aria-label="Synchronize CBC Analytics Database"
              >
                <FiRefreshCw size={12} className={loading ? 'animate-spin' : ''} /> Sync DB
              </button>
              <Link
                href="/dashboard/exams/cbc-marks"
                className="px-3 py-1.5 rounded-full bg-indigo-50 border border-indigo-200 text-indigo-700 hover:bg-indigo-100 text-xs font-bold inline-flex items-center gap-1 transition"
              >
                <FiEdit3 size={12} /> CBC Marks Entry
              </Link>
              <Link
                href="/dashboard/curriculum/cbc-tracking"
                className="px-3 py-1.5 rounded-full bg-teal-50 border border-teal-200 text-teal-700 hover:bg-teal-100 text-xs font-bold inline-flex items-center gap-1 transition"
              >
                <FiCompass size={12} /> LO Tracking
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
              <label className="block text-[9.5px] font-black uppercase tracking-wider text-slate-500 mb-1 px-1">Learning Area / Search</label>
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

      {/* ── 2. /dashboard GLOSSY ORB CLICKABLE KPI CARDS ─────────────────── */}
      <UltraCbcAnalyticsOrbCards data={data} />

      {/* ── 2B. ALWAYS-VISIBLE SIDE-BY-SIDE LINEAR / SCATTER / RADAR + MODULE LAUNCHERS ── */}
      <UltraAnalyticsTelemetryStrip data={data} />

      {/* ── 3. COMMAND NAVIGATION PILLS ──────────────────────────────────── */}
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
                  ? 'bg-gradient-to-r from-indigo-600 to-blue-600 text-white shadow-sm'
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
          placeholder="Quick filter learner..."
          className="ml-auto px-3 py-1.5 text-xs font-semibold bg-white border border-slate-200 rounded-xl w-44 focus:outline-none focus:border-blue-500"
        />
      </div>

      {/* ── 4. ACTIVE EXECUTIVE MODULE ───────────────────────────────────── */}
      {loading && !payload ? (
        <div className="bg-white/90 rounded-[22px] border border-slate-200 p-12 text-center space-y-2">
          <div className="w-8 h-8 border-2 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-sm font-black text-slate-700">Synchronizing 22+ APSIMS CBC, KICD, SBA & MoH Tables...</p>
        </div>
      ) : (
        <>
          {activeTab === 'overview' && <UltraAnalyticsOverviewTab data={data} />}
          {activeTab === 'learners' && <UltraAnalyticsLearnerRosterTab data={data} onOpenStudent={(s) => setDossierStudent(s)} />}
          {activeTab === 'parity' && <UltraAnalyticsParityTab data={data} />}
          {activeTab === 'kicd' && <UltraAnalyticsKicdTab data={data} />}
          {activeTab === 'pathways' && <UltraAnalyticsPathwaysSbaTab data={data} onInspectTable={(t) => setInspectTableName(t)} />}
          {activeTab === 'interventions' && (
            <UltraAnalyticsInterventionsTab
              data={data}
              onOpenFlagModal={(sid) => setFlagModalState({ open: true, studentId: sid })}
              onOpenStudent={(s) => setDossierStudent(s)}
            />
          )}
          {activeTab === 'vault' && <UltraAnalyticsVaultAndGuideTab data={data} onInspectTable={(t) => setInspectTableName(t)} />}
        </>
      )}

      {/* ── 5. INTERACTIVE MODALS ────────────────────────────────────────── */}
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

      <FlagBeLearnerModal
        open={flagModalState.open}
        defaultStudentId={flagModalState.studentId}
        students={data.filteredStudents}
        onClose={() => setFlagModalState({ open: false })}
        onSave={handleFlagBeLearner}
      />
    </div>
  );
}
