'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import toast from 'react-hot-toast';
import { supabase } from '@/lib/supabase';
import {
  FiAward,
  FiBarChart2,
  FiBookOpen,
  FiClipboard,
  FiCompass,
  FiDatabase,
  FiDownload,
  FiFileText,
  FiPlus,
  FiPrinter,
  FiRefreshCw,
} from 'react-icons/fi';
import { HiOutlineAcademicCap } from 'react-icons/hi2';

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
import { TableInspectorModal } from '@/components/exams/principal-report/DatabaseExplorerAndModals';

import {
  KICD_844_AREAS,
  Kicd844SubjectStat,
  KicdAlignmentFilter,
  computeKicdAlignmentData,
} from '@/components/curriculum/kicd-alignment/KicdAlignmentEngine';
import {
  DualKicdAlignmentModal,
  SubjectStrandDetailModal,
  UltraKicd844Tab,
  UltraKicdAuditBadgesBanner,
  UltraKicdBadgesTab,
  UltraKicdCbcTab,
  UltraKicdChartsStrip,
  UltraKicdLogsTab,
  UltraKicdReportsTab,
  UltraKicdRightAuditSidebar,
  UltraKicdTab,
  UltraKicdVaultTab,
} from '@/components/curriculum/kicd-alignment/UltraKicdAlignmentUI';
import {
  exportKicdAlignmentCsv,
  exportKicdAlignmentExcel,
} from '@/components/curriculum/kicd-alignment/UltraKicdAlignmentExport';

const FONT_STACK = "'Outfit', 'Nunito', 'Inter', system-ui, -apple-system, sans-serif";

export default function UltraKicdAlignmentPage() {
  const [payload, setPayload] = useState<PrincipalReportPayload | null>(null);
  const [terms, setTerms] = useState<any[]>([]);
  const [alignments, setAlignments] = useState<any[]>([]);
  const [schoolCbcAssessments, setSchoolCbcAssessments] = useState<any[]>([]);
  const [schoolName, setSchoolName] = useState('ST. CATHERINE SECONDARY SCHOOL TEGAT');

  const [loading, setLoading] = useState(true);
  const [exportingExcel, setExportingExcel] = useState(false);

  // Filters
  const [track, setTrack] = useState<'ALL' | '844' | 'CBC'>('ALL');
  const [selTerm, setSelTerm] = useState<string>('all');
  const [selSubject, setSelSubject] = useState<string>('ALL');
  const [complianceStatus, setComplianceStatus] = useState<'ALL' | 'COMPLIANT' | 'REVIEW' | 'UNLOGGED'>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const [activeTab, setActiveTab] = useState<UltraKicdTab>('844');

  // Enriched Modals
  const [logModalOpen, setLogModalOpen] = useState(false);
  const [editingRow, setEditingRow] = useState<any | null>(null);
  const [presetSubjectCode, setPresetSubjectCode] = useState<string | undefined>(undefined);
  const [inspectSubject, setInspectSubject] = useState<Kicd844SubjectStat | null>(null);
  const [inspectTableName, setInspectTableName] = useState<string | null>(null);

  const load = useCallback(async () => {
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

      const [tRes, aRes, cbcRes, schRes] = await Promise.all([
        supabase.from('school_terms').select('*').order('id', { ascending: false }),
        (supabase as any).from('school_kicd_alignment').select('*').order('id', { ascending: false }).limit(2000),
        (supabase as any).from('school_cbc_assessments').select('student_id,subject_code,term_id,assessment_type,rubric_level,rating_key').limit(5000),
        supabase.from('school_info').select('school_name').limit(1).maybeSingle(),
      ]);

      setPayload(reportPayload);
      setTerms(tRes.data || reportPayload?.terms || []);
      setAlignments(aRes.data || []);
      setSchoolCbcAssessments(cbcRes.data || []);

      if (schRes.data?.school_name) {
        setSchoolName(String(schRes.data.school_name).toUpperCase());
      } else if (reportPayload?.school?.school_name) {
        setSchoolName(String(reportPayload.school.school_name).toUpperCase());
      }
    } catch (err: any) {
      toast.error('Failed to sync KICD alignment data: ' + (err?.message || 'Error'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const filterObj: KicdAlignmentFilter = useMemo(
    () => ({ track, selTerm, selSubject, complianceStatus, searchQuery }),
    [track, selTerm, selSubject, complianceStatus, searchQuery]
  );

  const data = useMemo(
    () =>
      computeKicdAlignmentData({
        payload,
        alignments,
        schoolCbcAssessments,
        filter: filterObj,
      }),
    [payload, alignments, schoolCbcAssessments, filterObj]
  );

  const activeTermLabel =
    selTerm === 'all'
      ? 'All Terms Combined'
      : terms.find((t: any) => String(t.id) === selTerm)?.term_name || `Term ${selTerm}`;

  // ── Live CRUD Mutations on school_kicd_alignment ──
  const handleSaveAlignment = async (form: {
    id?: number;
    subject_code: string;
    strand: string;
    topic: string;
    kicd_ref: string;
    coverage_pct: number;
    assessment_done: boolean;
    notes: string;
    term_id: number | null;
  }) => {
    const sb = supabase as any;
    if (form.id) {
      const { error } = await sb
        .from('school_kicd_alignment')
        .update({
          subject_code: form.subject_code,
          strand: form.strand,
          topic: form.topic,
          kicd_ref: form.kicd_ref,
          coverage_pct: form.coverage_pct,
          assessment_done: form.assessment_done,
          notes: form.notes,
        })
        .eq('id', form.id);
      if (error) {
        toast.error('Update failed: ' + error.message);
        throw error;
      }
      toast.success('KICD coverage log updated!');
    } else {
      const { error } = await sb.from('school_kicd_alignment').insert({
        subject_code: form.subject_code,
        strand: form.strand,
        topic: form.topic,
        kicd_ref: form.kicd_ref,
        coverage_pct: form.coverage_pct,
        assessment_done: form.assessment_done,
        notes: form.notes,
        term_id: form.term_id,
      });
      if (error) {
        toast.error('Insert failed: ' + error.message);
        throw error;
      }
      toast.success('KICD coverage logged!');
    }
    await load();
  };

  const handleToggleDone = async (row: any) => {
    const { error } = await (supabase as any)
      .from('school_kicd_alignment')
      .update({ assessment_done: !row.assessment_done })
      .eq('id', row.id);
    if (error) toast.error(error.message);
    else {
      toast.success(row.assessment_done ? 'Marked Pending' : 'Marked Verified ✓');
      await load();
    }
  };

  const handleDeleteLog = async (id: number) => {
    const { error } = await (supabase as any).from('school_kicd_alignment').delete().eq('id', id);
    if (error) toast.error(error.message);
    else {
      toast.success('Alignment log removed');
      await load();
    }
  };

  const handleExportExcel = async () => {
    setExportingExcel(true);
    try {
      await exportKicdAlignmentExcel({ data, schoolName, termLabel: activeTermLabel });
      toast.success('Exported 5-Sheet KICD Alignment Excel Workbook!');
    } catch (err: any) {
      toast.error('Excel export failed: ' + (err?.message || 'Error'));
    } finally {
      setExportingExcel(false);
    }
  };

  const handleExportCsv = () => {
    exportKicdAlignmentCsv(data);
    toast.success('Exported KICD Coverage Logs CSV!');
  };

  const TABS: { id: UltraKicdTab; label: string; badge?: string | number; icon: React.ReactNode }[] = [
    { id: '844', label: '8-4-4 Curriculum Grid', badge: data.subject844Stats.length, icon: <FiBookOpen size={13} /> },
    { id: 'cbc', label: 'CBC 21 Subjects & PCIs', badge: data.totalCbcObs, icon: <FiCompass size={13} /> },
    { id: 'logs', label: 'Alignment Ledger', badge: data.totalLogs, icon: <FiClipboard size={13} /> },
    { id: 'badges', label: 'KICD Badges & Cert', badge: `${data.earnedBadgesCount}/${data.badges.length}`, icon: <FiAward size={13} /> },
    { id: 'vault', label: 'Lesson Plans & Schemes DB', badge: data.lessonPlansCount + data.schemesCount, icon: <FiDatabase size={13} /> },
    { id: 'reports', label: 'Trends & Audit Report', icon: <FiBarChart2 size={13} /> },
  ];

  return (
    <div
      className="min-h-screen px-3 sm:px-5 lg:px-6 py-2.5 space-y-3 bg-gradient-to-br from-[#eef4fb] via-[#f4f8fe] to-[#edf7f4]"
      style={{ fontFamily: FONT_STACK }}
    >
      {/* ── 1. SLIM COMPACT AURORA HEADER + ACTION TRAY + FILTER SHELF ─────── */}
      <div className={ULTRA_HERO_CARD_CLS}>
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-600 via-indigo-600 to-emerald-500 flex items-center justify-center text-white shadow-sm shrink-0">
              <HiOutlineAcademicCap size={19} />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-sm sm:text-[15px] font-black text-slate-900 tracking-tight leading-tight truncate">
                  KICD Curriculum Alignment &amp; Compliance
                </h1>
                <span className="text-[10.5px] font-bold text-slate-500 truncate max-w-[230px]" title={schoolName}>
                  • {schoolName}
                </span>
                <span className="px-2 py-0.5 rounded-full text-[9.5px] font-black bg-emerald-50 text-emerald-700 border border-emerald-200/80">
                  {data.overall844Coverage}% 8-4-4 • {data.cbcAvgScore}% CBC • {data.earnedBadgesCount}/{data.badges.length} Badges
                </span>
              </div>
              <p className="text-[11px] text-slate-500 font-medium truncate">
                MoE 70% Mandate • 8-4-4 &amp; CBC 21-Subject Strands • Lesson Plans, Schemes &amp; PCIs Audit
              </p>
            </div>
          </div>

          <div className={ULTRA_ACTION_TRAY_CLS}>
            <button type="button" onClick={load} className={ULTRA_PILL_BTN_SECONDARY} disabled={loading}>
              <FiRefreshCw size={11} className={loading ? 'animate-spin' : ''} /> Sync
            </button>
            <button
              type="button"
              onClick={() => {
                setEditingRow(null);
                setPresetSubjectCode(undefined);
                setLogModalOpen(true);
              }}
              className="px-3 py-1 rounded-full bg-gradient-to-r from-indigo-600 to-blue-700 text-white text-[11px] font-bold inline-flex items-center gap-1 shadow-xs"
            >
              <FiPlus size={11} /> Log Coverage
            </button>
            <button type="button" onClick={handleExportCsv} className={ULTRA_PILL_BTN_CSV}>
              <FiFileText size={11} /> CSV
            </button>
            <button type="button" onClick={() => window.print()} className={ULTRA_PILL_BTN_PRINT}>
              <FiPrinter size={11} /> Print
            </button>
            <button type="button" onClick={handleExportExcel} disabled={exportingExcel} className={ULTRA_PILL_BTN_EXCEL}>
              <FiDownload size={11} /> {exportingExcel ? 'Building...' : 'Excel (5)'}
            </button>
          </div>
        </div>

        {/* Ice-Blue Filter Shelf */}
        <div className={ULTRA_FILTER_SHELF_CLS}>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
            <div>
              <label className="block text-[9px] font-black uppercase tracking-wider text-slate-500 mb-0.5 px-1">Curriculum Track</label>
              <select value={track} onChange={(e) => setTrack(e.target.value as any)} className={ULTRA_FILTER_SELECT_CLS}>
                <option value="ALL">All Tracks (8-4-4 + CBC)</option>
                <option value="844">Kenya 8-4-4 Subjects</option>
                <option value="CBC">CBC Senior / JSS</option>
              </select>
            </div>

            <div>
              <label className="block text-[9px] font-black uppercase tracking-wider text-slate-500 mb-0.5 px-1">Academic Term</label>
              <select value={selTerm} onChange={(e) => setSelTerm(e.target.value)} className={ULTRA_FILTER_SELECT_CLS}>
                <option value="all">All Terms</option>
                {terms.map((t: any) => (
                  <option key={t.id} value={String(t.id)}>{t.term_name}{t.is_current ? ' (Current)' : ''}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[9px] font-black uppercase tracking-wider text-slate-500 mb-0.5 px-1">Subject Focus</label>
              <select value={selSubject} onChange={(e) => setSelSubject(e.target.value)} className={ULTRA_FILTER_SELECT_CLS}>
                <option value="ALL">All KICD Subjects</option>
                {KICD_844_AREAS.map((a) => (
                  <option key={a.code} value={a.code}>{a.name} ({a.code})</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[9px] font-black uppercase tracking-wider text-slate-500 mb-0.5 px-1">MoE Compliance</label>
              <select value={complianceStatus} onChange={(e) => setComplianceStatus(e.target.value as any)} className={ULTRA_FILTER_SELECT_CLS}>
                <option value="ALL">All Statuses</option>
                <option value="COMPLIANT">Compliant (&gt;=70%)</option>
                <option value="REVIEW">Below 70% Review</option>
                <option value="UNLOGGED">Unlogged</option>
              </select>
            </div>

            <div>
              <label className="block text-[9px] font-black uppercase tracking-wider text-slate-500 mb-0.5 px-1">Search Topic / Strand</label>
              <input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter strand or ref..."
                className={ULTRA_FILTER_SELECT_CLS}
              />
            </div>
          </div>
        </div>
      </div>

      {/* ── 2. MINISTRY OF EDUCATION KICD BADGES & MANDATE BANNER ──────────── */}
      <UltraKicdAuditBadgesBanner data={data} />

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
                  ? 'bg-gradient-to-r from-emerald-600 to-teal-700 text-white shadow-sm'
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
      </div>

      {/* ── 4. SPLIT AUDIT BOARD: LEFT 8-COL WORKSPACE + RIGHT 4-COL RAIL ─── */}
      {loading && alignments.length === 0 ? (
        <div className="bg-white/90 rounded-[22px] border border-slate-200 p-12 text-center space-y-2">
          <div className="w-8 h-8 border-2 border-emerald-600 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-sm font-black text-slate-700">Synchronizing KICD Alignment, Lesson Plans &amp; CBC Rubrics...</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          <div className="lg:col-span-8 space-y-4">
            {activeTab === '844' && (
              <UltraKicd844Tab
                data={data}
                onQuickLog={(code) => {
                  setEditingRow(null);
                  setPresetSubjectCode(code);
                  setLogModalOpen(true);
                }}
                onInspectSubject={(subj) => setInspectSubject(subj)}
              />
            )}
            {activeTab === 'cbc' && (
              <UltraKicdCbcTab
                data={data}
                onQuickLog={(code) => {
                  setEditingRow(null);
                  setPresetSubjectCode(code);
                  setLogModalOpen(true);
                }}
              />
            )}
            {activeTab === 'logs' && (
              <UltraKicdLogsTab
                data={data}
                onNewLog={() => {
                  setEditingRow(null);
                  setPresetSubjectCode(undefined);
                  setLogModalOpen(true);
                }}
                onEditLog={(row) => {
                  setEditingRow(row);
                  setLogModalOpen(true);
                }}
                onToggleDone={handleToggleDone}
                onDeleteLog={handleDeleteLog}
              />
            )}
            {activeTab === 'badges' && <UltraKicdBadgesTab data={data} schoolName={schoolName} />}
            {activeTab === 'vault' && <UltraKicdVaultTab data={data} payload={payload} onInspectTable={(t) => setInspectTableName(t)} />}
            {activeTab === 'reports' && (
              <div className="space-y-4">
                <UltraKicdChartsStrip data={data} />
                <UltraKicdReportsTab data={data} />
              </div>
            )}
          </div>

          <div className="lg:col-span-4 no-print">
            <UltraKicdRightAuditSidebar data={data} />
          </div>
        </div>
      )}

      {/* ── 5. ENRICHED MODALS ───────────────────────────────────────────── */}
      <DualKicdAlignmentModal
        open={logModalOpen}
        editingRow={editingRow}
        presetSubjectCode={presetSubjectCode}
        terms={terms}
        defaultTermId={selTerm === 'all' ? String(terms[0]?.id || '') : selTerm}
        onClose={() => setLogModalOpen(false)}
        onSave={handleSaveAlignment}
      />

      <SubjectStrandDetailModal
        subject={inspectSubject}
        logs={data.filteredLogs}
        onClose={() => setInspectSubject(null)}
        onLogForSubject={(code) => {
          setEditingRow(null);
          setPresetSubjectCode(code);
          setLogModalOpen(true);
        }}
      />

      <TableInspectorModal
        tableName={inspectTableName}
        payload={payload}
        onClose={() => setInspectTableName(null)}
      />
    </div>
  );
}
