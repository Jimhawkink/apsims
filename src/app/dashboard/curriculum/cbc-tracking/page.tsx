'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import toast from 'react-hot-toast';
import { supabase } from '@/lib/supabase';
import {
  FiActivity,
  FiBarChart2,
  FiBookOpen,
  FiCompass,
  FiDownload,
  FiFileText,
  FiFlag,
  FiGrid,
  FiHeart,
  FiLayers,
  FiPrinter,
  FiRefreshCw,
  FiSave,
  FiUsers,
  FiZap,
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
import {
  StudentDossierModal,
  TableInspectorModal,
} from '@/components/exams/principal-report/DatabaseExplorerAndModals';

import {
  AssessType,
  CbcGradeBand,
  CBC_SENIOR_DATA,
  RUBRIC,
  RubricKey,
  ViewMode,
  getSubjectById,
} from '@/components/curriculum/cbc-tracking/KicdCurriculumCatalog';
import {
  CbcTrackingFilter,
  computeCbcTrackingAnalytics,
} from '@/components/curriculum/cbc-tracking/CbcTrackingEngine';
import {
  FlagBeLearnerModal,
  LogKicdAlignmentModal,
  UltraBeInterventionsTab,
  UltraCbcKpiDeck,
  UltraCbcTab,
  UltraChartsAndReportsTab,
  UltraClassOverviewTab,
  UltraKicdCompetenciesTab,
  UltraLoEntryMatrixTab,
  UltraMohHealthTab,
  UltraPortfolioTab,
  UltraSideBySideInsightsRow,
} from '@/components/curriculum/cbc-tracking/UltraCbcTrackingUI';
import {
  exportCbcTrackingCsv,
  exportCbcTrackingExcel,
} from '@/components/curriculum/cbc-tracking/UltraCbcExport';

interface CbcAssessmentRow {
  student_id: number;
  subject_code: string;
  term_id: number;
  assessment_type: string;
  rubric_level: string;
  rating_key: string;
  updated_at: string;
}

const FONT_STACK = "'Outfit', 'Nunito', 'Inter', system-ui, -apple-system, sans-serif";

export default function UltraKicdMohCbcTrackingPage() {
  const [payload, setPayload] = useState<PrincipalReportPayload | null>(null);
  const [schoolCbcRows, setSchoolCbcRows] = useState<any[]>([]);
  const [kicdAlignments, setKicdAlignments] = useState<any[]>([]);
  const [healthAllergies, setHealthAllergies] = useState<any[]>([]);
  const [healthRecords, setHealthRecords] = useState<any[]>([]);
  const [clinicVisits, setClinicVisits] = useState<any[]>([]);
  const [streams, setStreams] = useState<any[]>([]);
  const [schoolName, setSchoolName] = useState('ST. CATHERINE SECONDARY SCHOOL TEGAT');

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [exportingExcel, setExportingExcel] = useState(false);

  // Filters
  const [gradeBand, setGradeBand] = useState<CbcGradeBand>('ALL');
  const [selGrade, setSelGrade] = useState<string>('all');
  const [selTerm, setSelTerm] = useState<string>('');
  const [selClass, setSelClass] = useState<string>('all');
  const [selPathway, setSelPathway] = useState<string>('ALL');
  const [selSubjectId, setSelSubjectId] = useState<string>('ENG');
  const [assessType, setAssessType] = useState<AssessType>('formative');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Entry UI State
  const [activeTab, setActiveTab] = useState<UltraCbcTab>('entry');
  const [viewMode, setViewMode] = useState<ViewMode>('matrix');
  const [expandedStrands, setExpandedStrands] = useState<Set<string>>(
    () => new Set(['ENG-S1', 'ENG-SS1'])
  );
  const [ratings, setRatings] = useState<Record<string, string>>({});

  // Modals
  const [dossierStudent, setDossierStudent] = useState<any | null>(null);
  const [inspectTableName, setInspectTableName] = useState<string | null>(null);
  const [showLogAlignmentModal, setShowLogAlignmentModal] = useState(false);
  const [flagModalState, setFlagModalState] = useState<{ open: boolean; studentId?: number }>({
    open: false,
  });

  // ── 1. Comprehensive Multi-Table Sync (/api/exams/principal-report + Supabase) ──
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
        // fallback handled below
      }

      if (!reportPayload) {
        reportPayload = await fetchClientPrincipalFallback();
      }

      const [
        cbcRes,
        alignRes,
        allergyRes,
        ehrRes,
        clinicRes,
        streamRes,
        schoolInfoRes,
      ] = await Promise.all([
        (supabase as any).from('school_cbc_assessments').select('*').limit(5000),
        (supabase as any).from('school_kicd_alignment').select('*').order('id', { ascending: false }).limit(1000),
        supabase.from('school_health_allergies').select('*').limit(1000),
        supabase.from('school_health_records').select('*').limit(1500),
        supabase.from('school_clinic_visits').select('*').order('visit_date', { ascending: false }).limit(1000),
        supabase.from('school_streams').select('*').order('stream_name'),
        supabase.from('school_info').select('school_name').limit(1).maybeSingle(),
      ]);

      setPayload(reportPayload);
      setSchoolCbcRows(cbcRes.data || []);
      setKicdAlignments(alignRes.data || []);
      setHealthAllergies(allergyRes.data || []);
      setHealthRecords(ehrRes.data || reportPayload?.healthRecords || []);
      setClinicVisits(clinicRes.data || reportPayload?.clinicVisits || []);
      setStreams(streamRes.data || reportPayload?.streams || []);

      if (schoolInfoRes.data?.school_name) {
        setSchoolName(String(schoolInfoRes.data.school_name).toUpperCase());
      } else if (reportPayload?.school?.school_name) {
        setSchoolName(String(reportPayload.school.school_name).toUpperCase());
      }

      const termsList = reportPayload?.terms || [];
      setSelTerm((prev) => prev || String(termsList[0]?.id || '1'));
    } catch (err: any) {
      toast.error('Failed to synchronize KICD & MoH CBC records: ' + (err?.message || 'Error'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  // ── 2. Load Subject-Specific Ratings into Live Matrix State ──
  useEffect(() => {
    if (!selSubjectId || !selTerm) return;
    let active = true;
    const loadMatrixRatings = async () => {
      const { data } = await (supabase as any)
        .from('school_cbc_assessments')
        .select('rating_key, rubric_level')
        .eq('subject_code', selSubjectId)
        .eq('term_id', Number(selTerm))
        .eq('assessment_type', assessType);

      if (!active) return;
      const loaded: Record<string, string> = {};
      (data || []).forEach((row: any) => {
        if (row.rating_key && row.rubric_level) {
          loaded[row.rating_key] = row.rubric_level;
        }
      });
      setRatings((prev) => ({ ...prev, ...loaded }));
    };
    loadMatrixRatings();
    return () => {
      active = false;
    };
  }, [selSubjectId, selTerm, assessType]);

  const filteredSubjects = useMemo(() => {
    return CBC_SENIOR_DATA.subjects.filter(
      (s) => selPathway === 'ALL' || s.pathway === 'CORE' || s.pathway === selPathway
    );
  }, [selPathway]);

  useEffect(() => {
    const first = filteredSubjects[0];
    if (first && !filteredSubjects.some((s) => s.id === selSubjectId)) {
      setSelSubjectId(first.id);
    }
  }, [filteredSubjects, selSubjectId]);

  const filterObj: CbcTrackingFilter = useMemo(
    () => ({
      gradeBand,
      selGrade,
      selTerm,
      selClass,
      selPathway,
      selSubjectCode: selSubjectId,
      assessType,
      searchQuery,
    }),
    [gradeBand, selGrade, selTerm, selClass, selPathway, selSubjectId, assessType, searchQuery]
  );

  const analytics = useMemo(
    () =>
      computeCbcTrackingAnalytics({
        payload,
        schoolCbcRows,
        kicdAlignments,
        healthAllergies,
        healthRecords,
        clinicVisits,
        liveRatings: ratings,
        filter: filterObj,
      }),
    [payload, schoolCbcRows, kicdAlignments, healthAllergies, healthRecords, clinicVisits, ratings, filterObj]
  );

  // ── 3. Matrix Accordion & Rating Mutations ──
  const toggleStrand = useCallback((id: string) => {
    setExpandedStrands((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const expandAll = useCallback(() => {
    const subj = getSubjectById(selSubjectId);
    if (!subj) return;
    const ids = new Set<string>();
    subj.strands.forEach((st) => {
      ids.add(st.id);
      st.sub_strands.forEach((ss) => ids.add(ss.id));
    });
    setExpandedStrands(ids);
  }, [selSubjectId]);

  const collapseAll = useCallback(() => {
    setExpandedStrands(new Set());
  }, []);

  const setRating = useCallback((key: string, level: RubricKey | '') => {
    setRatings((prev) => ({ ...prev, [key]: level }));
  }, []);

  const handleBatchFillOutcome = useCallback(
    (strandId: string, ssId: string, oIdx: number, level: RubricKey) => {
      if (analytics.filteredStudents.length === 0) return;
      setRatings((prev) => {
        const next = { ...prev };
        analytics.filteredStudents.forEach((s: any) => {
          next[`${s.id}-${selSubjectId}-${strandId}-${ssId}-${oIdx}`] = level;
        });
        return next;
      });
      toast.success(`Set LO${oIdx + 1} to ${level} for ${analytics.filteredStudents.length} learners`);
    },
    [analytics.filteredStudents, selSubjectId]
  );

  // ── 4. Auto-Fill from cbc_assessments Marks Entry ──
  const autoFillFromMarks = useCallback(
    async (silent = false) => {
      const subject = getSubjectById(selSubjectId);
      if (!subject || !selTerm || analytics.filteredStudents.length === 0) {
        if (!silent) toast.error('Select a subject, term, and ensure learners are loaded');
        return;
      }
      try {
        const { data: subRows, error: subErr } = await supabase
          .from('school_subjects')
          .select('id, subject_name')
          .ilike('subject_name', `%${subject.name.split('/')[0].trim()}%`)
          .limit(5);

        if (subErr || !subRows || subRows.length === 0) {
          if (!silent) toast.error(`Subject "${subject.name}" not found in school_subjects`);
          return;
        }
        const subjectIds = subRows.map((s: any) => s.id);
        const studentIds = analytics.filteredStudents.map((s: any) => s.id);

        const { data: marks, error: markErr } = await supabase
          .from('cbc_assessments')
          .select('student_id, strand_id, rubric_level')
          .in('subject_id', subjectIds)
          .eq('term_id', Number(selTerm))
          .in('student_id', studentIds)
          .not('strand_id', 'is', null)
          .neq('strand_id', 'OVERALL');

        const markMap: Record<string, string> = {};
        if (!markErr && marks && marks.length > 0) {
          marks.forEach((m: any) => {
            if (m.rubric_level && m.strand_id) {
              markMap[`${m.student_id}::${m.strand_id}`] = m.rubric_level;
            }
          });
        } else {
          const { data: overallMarks } = await supabase
            .from('cbc_assessments')
            .select('student_id, rubric_level')
            .in('subject_id', subjectIds)
            .eq('term_id', Number(selTerm))
            .in('student_id', studentIds);
          (overallMarks || []).forEach((m: any) => {
            if (m.rubric_level) markMap[`${m.student_id}::OVERALL`] = m.rubric_level;
          });
        }

        if (Object.keys(markMap).length === 0) {
          if (!silent) toast.error('No CBC marks found for this subject/term yet');
          return;
        }

        const autoRatings: Record<string, string> = {};
        analytics.filteredStudents.forEach((student: any) => {
          subject.strands.forEach((strand) => {
            strand.sub_strands.forEach((ss) => {
              const level =
                markMap[`${student.id}::${ss.id}`] ||
                markMap[`${student.id}::${strand.id}`] ||
                markMap[`${student.id}::OVERALL`];
              if (!level) return;
              ss.outcomes.forEach((_, oIdx) => {
                autoRatings[`${student.id}-${subject.id}-${strand.id}-${ss.id}-${oIdx}`] = level;
              });
            });
          });
        });

        setRatings((prev) => ({ ...autoRatings, ...prev }));
        if (!silent) {
          toast.success(`Auto-filled ${Object.keys(autoRatings).length} Learning Outcomes from CBC marks!`);
        }
      } catch (err: any) {
        if (!silent) toast.error('Auto-fill error: ' + err.message);
      }
    },
    [selSubjectId, selTerm, analytics.filteredStudents]
  );

  // ── 5. Save Rubric Matrix to school_cbc_assessments ──
  const handleSave = async () => {
    if (!selTerm || !selSubjectId) {
      toast.error('Select a term and subject first');
      return;
    }
    if (analytics.filteredStudents.length === 0) {
      toast.error('No students in current filter view');
      return;
    }
    setSaving(true);
    const activeSet = new Set(analytics.filteredStudents.map((s: any) => String(s.id)));
    const batch: CbcAssessmentRow[] = [];

    for (const [ratingKey, level] of Object.entries(ratings)) {
      if (!level) continue;
      const parts = ratingKey.split('-');
      if (parts[1] !== selSubjectId || !activeSet.has(parts[0])) continue;
      batch.push({
        student_id: Number(parts[0]),
        subject_code: selSubjectId,
        term_id: Number(selTerm),
        assessment_type: assessType,
        rubric_level: level,
        rating_key: ratingKey,
        updated_at: new Date().toISOString(),
      });
    }

    if (batch.length === 0) {
      toast.error('Enter at least one LO rating before saving');
      setSaving(false);
      return;
    }

    const sb = supabase as any;
    const { error } = await sb
      .from('school_cbc_assessments')
      .upsert(batch, { onConflict: 'rating_key,term_id,assessment_type' });

    if (error) {
      const studentIds = [...new Set(batch.map((r) => r.student_id))];
      await sb
        .from('school_cbc_assessments')
        .delete()
        .eq('subject_code', selSubjectId)
        .eq('term_id', Number(selTerm))
        .eq('assessment_type', assessType)
        .in('student_id', studentIds);
      const { error: insErr } = await sb.from('school_cbc_assessments').insert(batch);
      if (insErr) {
        toast.error('Save failed: ' + insErr.message);
        setSaving(false);
        return;
      }
    }

    setSaving(false);
    toast.success(`Saved ${batch.length} KICD Learning Outcome ratings!`);
    await fetchAll();
  };

  // ── 6. Save KICD Alignment Log & BE Intervention Flag ──
  const handleSaveKicdAlignment = async (row: {
    subject_code: string;
    strand: string;
    topic: string;
    kicd_ref: string;
    coverage_pct: number;
    assessment_done: boolean;
    notes: string;
    term_id: number;
  }) => {
    const formId = Number(payload?.forms?.[0]?.id || 1);
    const { error } = await (supabase as any).from('school_kicd_alignment').insert({
      ...row,
      form_id: formId,
    });
    if (error) {
      toast.error('Failed to log alignment: ' + error.message);
      throw error;
    }
    toast.success('KICD syllabus alignment logged!');
  };

  const handleFlagBeLearner = async (flagPayload: {
    student_id: number;
    reason: string;
    plan: string;
  }) => {
    const sb = supabase as any;
    const { error } = await sb.from('cbc_intervention_flags').insert({
      student_id: flagPayload.student_id,
      term_id: Number(selTerm || 1),
      subject_code: selSubjectId,
      reason: flagPayload.reason,
      intervention_plan: flagPayload.plan,
      status: 'open',
      flagged_at: new Date().toISOString(),
    });
    if (error) {
      // fallback note insert if flag schema differs slightly
      const { error: noteErr } = await sb.from('cbc_teacher_notes').insert({
        student_id: flagPayload.student_id,
        term_id: Number(selTerm || 1),
        title: 'BE Intervention Flag',
        note: `${flagPayload.reason} — Plan: ${flagPayload.plan}`,
      });
      if (noteErr) {
        toast.error('Could not save intervention flag: ' + error.message);
        throw error;
      }
    }
    toast.success('BE remedial intervention flag created!');
    await fetchAll();
  };

  const handleDossierAction = async (actionPayload: any) => {
    const sb = supabase as any;
    const termIdNum = Number(selTerm || payload?.terms?.[0]?.id || 1);
    await sb.from('cbc_student_comments').upsert(
      {
        student_id: actionPayload.student_id,
        term_id: termIdNum,
        principal_comment: actionPayload.principal_comment,
        class_teacher_comment: actionPayload.class_teacher_comment,
      },
      { onConflict: 'student_id,term_id' }
    );
    toast.success('Student dossier comments saved!');
    await fetchAll();
  };

  // ── 7. Exports ──
  const activeTermLabel =
    payload?.terms?.find((t: any) => String(t.id) === String(selTerm))?.term_name ||
    payload?.terms?.[0]?.term_name ||
    'Current Term';

  const handleExportExcel = async () => {
    setExportingExcel(true);
    try {
      await exportCbcTrackingExcel({
        analytics,
        filter: filterObj,
        schoolName,
        termLabel: activeTermLabel,
        selectedSubjectId: selSubjectId,
        ratings,
      });
      toast.success('Exported 5-Sheet KICD + MoH CBC Excel Workbook!');
    } catch (err: any) {
      toast.error('Excel export failed: ' + (err?.message || 'Unknown error'));
    } finally {
      setExportingExcel(false);
    }
  };

  const handleExportCsv = () => {
    exportCbcTrackingCsv(analytics);
    toast.success('Exported CBC + MoH Learner CSV!');
  };

  const handlePrint = () => {
    setActiveTab('reports');
    setTimeout(() => window.print(), 250);
  };

  const selGradeNum = useMemo(() => {
    if (selGrade !== 'all') return Number(selGrade);
    return gradeBand === 'JSS' ? 7 : gradeBand === 'PRIMARY' ? 6 : 10;
  }, [selGrade, gradeBand]);

  const TABS: { id: UltraCbcTab; label: string; badge?: string | number; icon: React.ReactNode }[] = [
    { id: 'entry', label: 'LO Matrix & Entry', badge: Object.values(ratings).filter(Boolean).length || undefined, icon: <FiGrid size={13} /> },
    { id: 'overview', label: 'Learner 360° Matrix', badge: analytics.learnerProfiles.length, icon: <FiUsers size={13} /> },
    { id: 'kicd', label: 'KICD Competencies & Alignment', badge: `${analytics.avgCompetencyPct}%`, icon: <FiCompass size={13} /> },
    { id: 'moh', label: 'MoH Health & Wellness', badge: analytics.mohFlaggedLearnersCount, icon: <FiHeart size={13} /> },
    { id: 'portfolio', label: 'JSS, KPSEA & SBA', badge: analytics.sbaTasksCount + analytics.kpseaCount, icon: <FiLayers size={13} /> },
    { id: 'interventions', label: 'BE Interventions', badge: analytics.beStudentsQueue.length, icon: <FiFlag size={13} /> },
    { id: 'reports', label: 'Charts & Print Report', icon: <FiBarChart2 size={13} /> },
  ];

  return (
    <div
      className="min-h-screen px-3 sm:px-5 lg:px-6 py-2.5 space-y-3 bg-gradient-to-br from-[#eef4fb] via-[#f4f8fe] to-[#edf7f4]"
      style={{ fontFamily: FONT_STACK }}
    >
      {/* ── 1. SLIM COMPACT AURORA HEADER + INLINE ACTION TRAY + FILTER SHELF ── */}
      <div className={ULTRA_HERO_CARD_CLS}>
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-600 via-indigo-600 to-emerald-500 flex items-center justify-center text-white shadow-sm shrink-0">
              <HiOutlineAcademicCap size={19} />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-sm sm:text-[15px] font-black text-slate-900 tracking-tight leading-tight truncate">
                  KICD, MoH & CBC Tracking Command
                </h1>
                <span className="text-[10.5px] font-bold text-slate-500 truncate max-w-[230px]" title={schoolName}>
                  • {schoolName}
                </span>
                <span className="px-2 py-0.5 rounded-full text-[9.5px] font-black bg-emerald-50 text-emerald-700 border border-emerald-200/80">
                  {analytics.totalAssessments} Rubrics • {analytics.avgKicdCoveragePct}% KICD • {analytics.mohFlaggedLearnersCount} MoH
                </span>
              </div>
              <p className="text-[11px] text-slate-500 font-medium truncate">
                21 KICD Learning Areas • 7 Core Competencies • MoH Clinical & Allergy Watch • KNEC SBA / KPSEA
              </p>
            </div>
          </div>

          {/* Single-Row Slim Glass Action Tray */}
          <div className={ULTRA_ACTION_TRAY_CLS}>
            <button
              type="button"
              onClick={fetchAll}
              className={ULTRA_PILL_BTN_SECONDARY}
              disabled={loading}
              aria-label="Synchronize KICD, MoH and CBC records"
            >
              <FiRefreshCw size={11} className={loading ? 'animate-spin' : ''} />
              Sync
            </button>
            <button
              type="button"
              onClick={() => autoFillFromMarks(false)}
              className="px-2.5 py-1 rounded-full bg-amber-50 border border-amber-300/80 text-amber-800 hover:bg-amber-100 text-[11px] font-bold inline-flex items-center gap-1 transition-all shadow-xs"
            >
              <FiZap size={11} /> Auto-Fill
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="px-3 py-1 rounded-full bg-gradient-to-r from-indigo-600 to-blue-700 hover:from-indigo-700 hover:to-blue-800 text-white text-[11px] font-bold inline-flex items-center gap-1 shadow-xs transition-all disabled:opacity-60"
            >
              <FiSave size={11} /> {saving ? 'Saving...' : 'Save'}
            </button>
            <button type="button" onClick={handleExportCsv} className={ULTRA_PILL_BTN_CSV}>
              <FiFileText size={11} /> CSV
            </button>
            <button type="button" onClick={handlePrint} className={ULTRA_PILL_BTN_PRINT}>
              <FiPrinter size={11} /> Print
            </button>
            <button type="button" onClick={handleExportExcel} disabled={exportingExcel} className={ULTRA_PILL_BTN_EXCEL}>
              <FiDownload size={11} /> {exportingExcel ? 'Building...' : 'Excel (5)'}
            </button>
          </div>
        </div>

        {/* Ice-Blue Recessed Filter Shelf */}
        <div className={ULTRA_FILTER_SHELF_CLS}>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
            <div>
              <label className="block text-[9.5px] font-black uppercase tracking-wider text-slate-500 mb-1 px-1">
                CBC Tier / Band
              </label>
              <select
                value={gradeBand}
                onChange={(e) => {
                  setGradeBand(e.target.value as CbcGradeBand);
                  setSelGrade('all');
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
              <label className="block text-[9.5px] font-black uppercase tracking-wider text-slate-500 mb-1 px-1">
                Grade / Form Level
              </label>
              <select value={selGrade} onChange={(e) => setSelGrade(e.target.value)} className={ULTRA_FILTER_SELECT_CLS}>
                <option value="all">All Grades ({analytics.totalStudents})</option>
                {(payload?.forms || []).map((f: any) => (
                  <option key={f.id} value={String(f.form_level || f.id)}>
                    {f.form_name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[9.5px] font-black uppercase tracking-wider text-slate-500 mb-1 px-1">
                Academic Term
              </label>
              <select value={selTerm} onChange={(e) => setSelTerm(e.target.value)} className={ULTRA_FILTER_SELECT_CLS}>
                {(payload?.terms || []).length === 0 && <option value="1">Term 1</option>}
                {(payload?.terms || []).map((t: any) => (
                  <option key={t.id} value={String(t.id)}>
                    {t.term_name} ({t.academic_year || 'Active'})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[9.5px] font-black uppercase tracking-wider text-slate-500 mb-1 px-1">
                Stream / Class
              </label>
              <select value={selClass} onChange={(e) => setSelClass(e.target.value)} className={ULTRA_FILTER_SELECT_CLS}>
                <option value="all">All Streams</option>
                {streams.map((st: any) => (
                  <option key={st.id} value={String(st.id)}>
                    {st.stream_name || st.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[9.5px] font-black uppercase tracking-wider text-slate-500 mb-1 px-1">
                KICD Pathway Track
              </label>
              <select value={selPathway} onChange={(e) => setSelPathway(e.target.value)} className={ULTRA_FILTER_SELECT_CLS}>
                <option value="ALL">All Pathways (21 Subjects)</option>
                <option value="CORE">Compulsory Core</option>
                <option value="STEM">🔬 STEM Track</option>
                <option value="ARTS">🎨 Arts & Sports Sci</option>
                <option value="SOCIAL">🌍 Social Sciences</option>
              </select>
            </div>

            <div>
              <label className="block text-[9.5px] font-black uppercase tracking-wider text-slate-500 mb-1 px-1">
                Assessment Mode
              </label>
              <select value={assessType} onChange={(e) => setAssessType(e.target.value as AssessType)} className={ULTRA_FILTER_SELECT_CLS}>
                <option value="formative">Formative (CBA)</option>
                <option value="summative">Summative / End-Term</option>
                <option value="project">SBA Project Task</option>
                <option value="observation">Classroom Observation</option>
                <option value="practical">Lab / Studio Practical</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* ── 2. SLIM 4-METRIC WORKSPACE BAR (NO CHART CLUTTER ABOVE MATRIX) ── */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 no-print">
        <div className="bg-white/95 rounded-xl border border-slate-200/80 px-3 py-2 flex items-center justify-between">
          <span className="text-[11px] font-bold text-slate-500">Active Roll</span>
          <span className="text-sm font-black text-blue-700 tabular-nums">{analytics.totalStudents}</span>
        </div>
        <div className="bg-white/95 rounded-xl border border-slate-200/80 px-3 py-2 flex items-center justify-between">
          <span className="text-[11px] font-bold text-slate-500">EE + ME Mastery</span>
          <span className="text-sm font-black text-emerald-700 tabular-nums">{analytics.masteryPct}% ({analytics.rubricIndexScore}/4)</span>
        </div>
        <div className="bg-white/95 rounded-xl border border-slate-200/80 px-3 py-2 flex items-center justify-between">
          <span className="text-[11px] font-bold text-slate-500">KICD 7 Skills Avg</span>
          <span className="text-sm font-black text-purple-700 tabular-nums">{analytics.avgCompetencyPct}%</span>
        </div>
        <div className="bg-white/95 rounded-xl border border-slate-200/80 px-3 py-2 flex items-center justify-between">
          <span className="text-[11px] font-bold text-slate-500">BE Watch &amp; MoH</span>
          <span className="text-sm font-black text-rose-700 tabular-nums">{analytics.beCount} BE • {analytics.mohFlaggedLearnersCount} MoH</span>
        </div>
      </div>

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
                  ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-100/80'
              }`}
            >
              {t.icon}
              <span>{t.label}</span>
              {t.badge !== undefined && (
                <span
                  className={`px-1.5 py-0.5 rounded-full text-[10px] font-black ${
                    active ? 'bg-white/20 text-white' : 'bg-slate-200/80 text-slate-700'
                  }`}
                >
                  {t.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* ── 4. ACTIVE COMMAND MODULE CONTENT ─────────────────────────────── */}
      {loading && !payload ? (
        <div className="bg-white/90 rounded-[22px] border border-slate-200 p-12 text-center space-y-2">
          <div className="w-8 h-8 border-2 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-sm font-black text-slate-700">Synchronizing KICD, MoH & CBC Analytics...</p>
        </div>
      ) : (
        <>
          {activeTab === 'entry' && (
            <UltraLoEntryMatrixTab
              analytics={analytics}
              selGradeNum={selGradeNum}
              selPathway={selPathway}
              selSubjectId={selSubjectId}
              setSelSubjectId={setSelSubjectId}
              filteredSubjects={filteredSubjects}
              viewMode={viewMode}
              setViewMode={setViewMode}
              searchQuery={searchQuery}
              setSearchQuery={setSearchQuery}
              expandedStrands={expandedStrands}
              toggleStrand={toggleStrand}
              expandAll={expandAll}
              collapseAll={collapseAll}
              ratings={ratings}
              setRating={setRating}
              onBatchFillOutcome={handleBatchFillOutcome}
              onOpenStudent={(st) => setDossierStudent(st)}
            />
          )}

          {activeTab === 'overview' && (
            <UltraClassOverviewTab
              analytics={analytics}
              selSubjectId={selSubjectId}
              ratings={ratings}
              onOpenStudent={(st) => setDossierStudent(st)}
            />
          )}

          {activeTab === 'kicd' && (
            <UltraKicdCompetenciesTab
              analytics={analytics}
              onOpenLogAlignment={() => setShowLogAlignmentModal(true)}
              onInspectTable={(t) => setInspectTableName(t)}
            />
          )}

          {activeTab === 'moh' && (
            <UltraMohHealthTab
              analytics={analytics}
              healthAllergies={healthAllergies}
              clinicVisits={clinicVisits}
              onInspectTable={(t) => setInspectTableName(t)}
              onOpenStudent={(st) => setDossierStudent(st)}
            />
          )}

          {activeTab === 'portfolio' && (
            <UltraPortfolioTab
              analytics={analytics}
              payload={payload}
              onInspectTable={(t) => setInspectTableName(t)}
            />
          )}

          {activeTab === 'interventions' && (
            <UltraBeInterventionsTab
              analytics={analytics}
              onOpenFlagModal={(studentId) => setFlagModalState({ open: true, studentId })}
              onOpenStudent={(st) => setDossierStudent(st)}
            />
          )}

          {activeTab === 'reports' && (
            <div className="space-y-4">
              <UltraCbcKpiDeck analytics={analytics} />
              <UltraSideBySideInsightsRow analytics={analytics} selSubjectId={selSubjectId} ratings={ratings} />
              <UltraChartsAndReportsTab
                analytics={analytics}
                selSubjectId={selSubjectId}
                ratings={ratings}
                onPrint={() => window.print()}
              />
            </div>
          )}
        </>
      )}

      {/* ── 5. INTERACTIVE MODALS ────────────────────────────────────────── */}
      {payload && (
        <StudentDossierModal
          student={dossierStudent}
          payload={payload}
          selTerm={selTerm}
          onClose={() => setDossierStudent(null)}
          onAction={handleDossierAction}
        />
      )}

      <TableInspectorModal
        tableName={inspectTableName}
        payload={payload}
        onClose={() => setInspectTableName(null)}
      />

      <LogKicdAlignmentModal
        open={showLogAlignmentModal}
        onClose={() => setShowLogAlignmentModal(false)}
        terms={payload?.terms || []}
        defaultTermId={selTerm}
        onSaved={fetchAll}
        saveFn={handleSaveKicdAlignment}
      />

      <FlagBeLearnerModal
        open={flagModalState.open}
        defaultStudentId={flagModalState.studentId}
        students={analytics.filteredStudents}
        onClose={() => setFlagModalState({ open: false })}
        onSave={handleFlagBeLearner}
      />
    </div>
  );
}
