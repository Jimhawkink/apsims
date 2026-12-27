'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { FiAlertTriangle, FiTrash2, FiX } from 'react-icons/fi';
import { supabase } from '@/lib/supabase';
import {
  CURRICULUM_ENGINES,
  exportPapersCatalogExcel,
  exportSinglePaperSpecExcel,
  getPaperCurriculum,
  openPrintableExamPaper,
  type CurriculumEngineId,
  type ExamPaperRecord,
  type PaperQuestionItem,
  type SchoolProfileMeta,
} from '@/components/paper-generator/paper-types';
import {
  AlphaPaperCanopyHeader,
  PaperAnalyticsDrawer,
  PaperKpiDeck,
} from '@/components/paper-generator/PaperGeneratorPrimitives';
import { PaperDatagrid } from '@/components/paper-generator/PaperDatagrid';
import {
  PaperBuilderModal,
  PaperViewerModal,
} from '@/components/paper-generator/PaperBuilderModal';

export default function ExamPaperGeneratorPage() {
  const [loading, setLoading] = useState(true);
  const [papers, setPapers] = useState<ExamPaperRecord[]>([]);
  const [subjects, setSubjects] = useState<any[]>([]);
  const [forms, setForms] = useState<any[]>([]);
  const [terms, setTerms] = useState<any[]>([]);
  const [examTypes, setExamTypes] = useState<any[]>([]);
  const [questionsBank, setQuestionsBank] = useState<any[]>([]);
  const [allBankQuestions, setAllBankQuestions] = useState<any[]>([]);
  const [paperLinks, setPaperLinks] = useState<any[]>([]);
  const [school, setSchool] = useState<SchoolProfileMeta>({
    school_name: 'APSIMS School',
  });

  // UI Panel & Filter States
  const [showKpis, setShowKpis] = useState(true);
  const [showAnalytics, setShowAnalytics] = useState(false);
  const [curriculumFilter, setCurriculumFilter] = useState<'all' | CurriculumEngineId>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [subjectFilter, setSubjectFilter] = useState<string>('all');
  const [search, setSearch] = useState('');

  // Modal States
  const [builderOpen, setBuilderOpen] = useState(false);
  const [builderKey, setBuilderKey] = useState(1);
  const [editingPaper, setEditingPaper] = useState<ExamPaperRecord | null>(null);
  const [initialCurriculum, setInitialCurriculum] = useState<CurriculumEngineId>('8-4-4');
  const [initialQuestions, setInitialQuestions] = useState<PaperQuestionItem[]>([]);
  const [viewerPaper, setViewerPaper] = useState<ExamPaperRecord | null>(null);

  // Confirm Delete Modal State
  const [confirmDelete, setConfirmDelete] = useState<{
    ids: number[];
    label: string;
  } | null>(null);
  const [deleting, setDeleting] = useState(false);

  const fetchAll = useCallback(async () => {
    setLoading(true);
    try {
      const [pRes, sRes, qRes, fRes, tRes, eRes, schRes, linksRes] = await Promise.all([
        supabase.from('school_exam_papers').select('*').order('created_at', { ascending: false }),
        supabase.from('school_subjects').select('*').eq('is_active', true).order('subject_name'),
        supabase.from('school_question_bank').select('*'),
        supabase.from('school_forms').select('*').order('form_level'),
        supabase.from('school_terms').select('*').order('id', { ascending: false }),
        supabase.from('school_exam_types').select('*').order('id'),
        supabase.from('school_details').select('*').limit(1).maybeSingle(),
        supabase.from('school_exam_paper_questions').select('*').order('question_order', { ascending: true }),
      ]);

      let subList = sRes.data || [];
      if (subList.length === 0) {
        const allSubRes = await supabase.from('school_subjects').select('*').order('subject_name');
        subList = allSubRes.data || [];
      }

      const allQs = qRes.data || [];
      const approvedQs = allQs.filter((q: any) => q.is_approved !== false);

      setPapers((pRes.data as ExamPaperRecord[]) || []);
      setSubjects(subList);
      setAllBankQuestions(allQs);
      setQuestionsBank(approvedQs);
      setForms(fRes.data || []);
      setTerms(tRes.data || []);
      setExamTypes(eRes.data || []);
      setPaperLinks(linksRes.data || []);
      if (schRes.data) {
        setSchool({
          school_name: schRes.data.school_name || 'APSIMS School',
          motto: schRes.data.motto || '',
          registration_number: schRes.data.registration_number || '',
          knec_code: schRes.data.knec_code || '',
          postal_address: schRes.data.postal_address || '',
          physical_address: schRes.data.physical_address || '',
          phone1: schRes.data.phone1 || '',
          email: schRes.data.email || '',
          logo_url: schRes.data.logo_url || '',
        });
      }
    } catch (err: any) {
      toast.error(err?.message || 'Failed to load exam paper workspace.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  const bankById = useMemo(() => {
    const map = new Map<number, any>();
    for (const q of allBankQuestions) {
      map.set(Number(q.id), q);
    }
    return map;
  }, [allBankQuestions]);

  const resolvePaperQuestions = useCallback(
    (paper: ExamPaperRecord): PaperQuestionItem[] => {
      const snap = paper.paper_content?.questions_snapshot;
      if (Array.isArray(snap) && snap.length > 0) {
        return snap;
      }
      const linked = paperLinks.filter((l) => l.paper_id === paper.id);
      if (linked.length > 0) {
        return linked
          .map((l) => {
            const q = bankById.get(Number(l.question_id));
            if (!q) return null;
            return {
              id: q.id,
              subject_id: q.subject_id,
              form_id: q.form_id,
              question_text: q.question_text,
              question_type: q.question_type || 'structured',
              difficulty: q.difficulty || 'medium',
              marks: Number(l.marks_override ?? q.marks ?? 1),
              options: q.options || null,
              correct_answer: q.correct_answer || null,
              explanation: q.explanation || null,
              marking_scheme: q.marking_scheme || q.explanation || null,
              blooms_level: q.blooms_level || 'apply',
              kicd_strand: q.kicd_strand || null,
              learning_outcome: q.learning_outcome || null,
              cognitive_level: q.cognitive_level || null,
              section_label: l.section_label || 'Section A',
            } as PaperQuestionItem;
          })
          .filter(Boolean) as PaperQuestionItem[];
      }
      return [];
    },
    [paperLinks, bankById]
  );

  const getQuestionCount = useCallback(
    (paper: ExamPaperRecord) => resolvePaperQuestions(paper).length,
    [resolvePaperQuestions]
  );

  const getSubjectName = useCallback(
    (id?: number | null) => subjects.find((s) => s.id === id)?.subject_name || 'Subject',
    [subjects]
  );

  const getFormName = useCallback(
    (id?: number | null) => forms.find((f) => f.id === id)?.form_name || 'All Forms / Grades',
    [forms]
  );

  // Actions
  const handleOpenNewPaper = () => {
    setEditingPaper(null);
    setInitialCurriculum(curriculumFilter !== 'all' ? curriculumFilter : '8-4-4');
    setInitialQuestions([]);
    setBuilderKey((k) => k + 1);
    setBuilderOpen(true);
  };

  const handleOpenAiPreset = (curr: CurriculumEngineId) => {
    setEditingPaper(null);
    setInitialCurriculum(curr);
    setInitialQuestions([]);
    setBuilderKey((k) => k + 1);
    setBuilderOpen(true);
  };

  const handleEdit = (paper: ExamPaperRecord) => {
    const qs = resolvePaperQuestions(paper);
    setEditingPaper(paper);
    setInitialCurriculum(getPaperCurriculum(paper, forms));
    setInitialQuestions(qs);
    setBuilderKey((k) => k + 1);
    setBuilderOpen(true);
  };

  const handleClone = async (paper: ExamPaperRecord) => {
    const tid = toast.loading('Cloning exam paper...');
    try {
      const qs = resolvePaperQuestions(paper);
      const { data: inserted, error } = await supabase
        .from('school_exam_papers')
        .insert([
          {
            paper_title: `${paper.paper_title} (Copy)`,
            subject_id: paper.subject_id,
            form_id: paper.form_id,
            term_id: paper.term_id,
            exam_type_id: paper.exam_type_id,
            total_marks: paper.total_marks,
            duration_minutes: paper.duration_minutes,
            instructions: paper.instructions,
            paper_content: paper.paper_content || {
              curriculum: getPaperCurriculum(paper, forms),
              sections: [],
              questions_snapshot: qs,
            },
            paper_type: paper.paper_type || 'auto_generated',
            status: 'Draft',
            is_printable: true,
          },
        ])
        .select()
        .single();

      if (error) throw error;

      if (inserted?.id) {
        const numericLinks = qs
          .filter((q) => typeof q.id === 'number' || /^\d+$/.test(String(q.id)))
          .map((q, idx) => ({
            paper_id: inserted.id,
            question_id: Number(q.id),
            question_order: idx + 1,
            marks_override: Number(q.marks || 1),
            section_label: q.section_label || 'Section A',
          }));
        if (numericLinks.length > 0) {
          await supabase.from('school_exam_paper_questions').insert(numericLinks);
        }
      }
      toast.success('Cloned paper as Draft!', { id: tid });
      await fetchAll();
    } catch (err: any) {
      toast.error(err?.message || 'Failed to clone paper.', { id: tid });
    }
  };

  const handleToggleStatus = async (paper: ExamPaperRecord) => {
    const nextStatus = paper.status === 'Published' ? 'Draft' : 'Published';
    const { error } = await supabase
      .from('school_exam_papers')
      .update({ status: nextStatus })
      .eq('id', paper.id);
    if (error) {
      toast.error(error.message);
      return;
    }
    setPapers((prev) =>
      prev.map((p) => (p.id === paper.id ? { ...p, status: nextStatus } : p))
    );
    toast.success(`Marked "${paper.paper_title}" as ${nextStatus}.`);
  };

  const executeDeleteIds = async () => {
    if (!confirmDelete || confirmDelete.ids.length === 0) return;
    setDeleting(true);
    try {
      const ids = confirmDelete.ids;
      await supabase.from('school_exam_paper_questions').delete().in('paper_id', ids);
      const { error } = await supabase.from('school_exam_papers').delete().in('id', ids);
      if (error) throw error;
      toast.success(`Deleted ${ids.length} exam paper${ids.length > 1 ? 's' : ''}.`);
      setConfirmDelete(null);
      await fetchAll();
    } catch (err: any) {
      toast.error(err?.message || 'Delete failed.');
    } finally {
      setDeleting(false);
    }
  };

  const handleBulkAction = async (ids: number[], action: 'publish' | 'draft' | 'delete') => {
    if (ids.length === 0) return;
    if (action === 'delete') {
      setConfirmDelete({
        ids,
        label: `${ids.length} selected exam paper${ids.length > 1 ? 's' : ''}`,
      });
      return;
    }
    const nextStatus = action === 'publish' ? 'Published' : 'Draft';
    const { error } = await supabase
      .from('school_exam_papers')
      .update({ status: nextStatus })
      .in('id', ids);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success(`Updated ${ids.length} papers to ${nextStatus}.`);
    await fetchAll();
  };

  const handlePrintVariant = (
    paper: ExamPaperRecord,
    variant: 'student_paper' | 'marking_scheme' | 'cbc_rubric'
  ) => {
    const qs = resolvePaperQuestions(paper);
    if (qs.length === 0) {
      toast.error('This paper has no questions saved yet. Click Edit to add or generate questions.');
      return;
    }
    openPrintableExamPaper(
      paper,
      qs,
      school,
      getSubjectName(paper.subject_id),
      getFormName(paper.form_id),
      variant
    );
  };

  const handleExportSpec = async (paper: ExamPaperRecord) => {
    const qs = resolvePaperQuestions(paper);
    if (qs.length === 0) {
      toast.error('Add questions first to export Table of Specifications.');
      return;
    }
    await exportSinglePaperSpecExcel(
      paper,
      qs,
      getSubjectName(paper.subject_id),
      getFormName(paper.form_id),
      school.school_name
    );
    toast.success('Exported Table of Specifications (.xlsx)');
  };

  const handleExportCatalog = async () => {
    await exportPapersCatalogExcel(papers, subjects, forms, terms, school.school_name);
    toast.success('Exported Master Exam Papers Catalog (.xlsx)');
  };

  const publishedCount = useMemo(
    () => papers.filter((p) => p.status === 'Published').length,
    [papers]
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/20 to-emerald-50/20 p-3 sm:p-5 space-y-3">
      {/* Flush Canopy Header & Exam Suite Navigation */}
      <AlphaPaperCanopyHeader
        school={school}
        papersCount={papers.length}
        publishedCount={publishedCount}
        questionsCount={questionsBank.length}
        showKpis={showKpis}
        onToggleKpis={() => setShowKpis((v) => !v)}
        showAnalytics={showAnalytics}
        onToggleAnalytics={() => setShowAnalytics((v) => !v)}
        onOpenNewPaper={handleOpenNewPaper}
        onOpenAiPreset={handleOpenAiPreset}
        onExportCatalog={handleExportCatalog}
        onRefresh={fetchAll}
        loading={loading}
      />

      {/* Interactive 3D Orb Wave KPI Deck */}
      {showKpis && (
        <PaperKpiDeck
          papers={papers}
          questionsCount={questionsBank.length}
          forms={forms}
          curriculumFilter={curriculumFilter}
          statusFilter={statusFilter}
          onSelectCurriculum={setCurriculumFilter}
          onSelectStatus={setStatusFilter}
        />
      )}

      {/* Dual 8-4-4 + CBC Interactive Curriculum Strip (Quick Launch) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
        {CURRICULUM_ENGINES.map((eng) => {
          const active = curriculumFilter === eng.id;
          return (
            <div
              key={eng.id}
              onClick={() => setCurriculumFilter((prev) => (prev === eng.id ? 'all' : eng.id))}
              className={`cursor-pointer rounded-2xl border p-3 transition-all flex items-center justify-between gap-2 ${
                active
                  ? 'shadow-md ring-2 ring-offset-1'
                  : 'bg-white/95 hover:shadow-sm border-slate-200/80'
              }`}
              style={{
                backgroundColor: active ? eng.bg : '#ffffff',
                borderColor: active ? eng.color : undefined,
                boxShadow: active ? `0 4px 16px -4px ${eng.color}35` : undefined,
              }}
            >
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span
                    className="px-2 py-0.5 rounded-md text-[9.5px] font-black uppercase text-white"
                    style={{ backgroundColor: eng.color }}
                  >
                    {eng.badge}
                  </span>
                  <span className="text-[11px] font-bold text-slate-500">{eng.gradesLabel}</span>
                </div>
                <div className="text-[12.5px] font-extrabold text-slate-900 mt-1 truncate">
                  {eng.label}
                </div>
                <div className="text-[10.5px] text-slate-500 truncate">{eng.desc}</div>
              </div>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleOpenAiPreset(eng.id);
                }}
                className="shrink-0 px-2.5 py-1.5 rounded-xl text-[10.5px] font-extrabold text-white shadow-xs hover:opacity-90"
                style={{ backgroundColor: eng.color }}
              >
                + Build
              </button>
            </div>
          );
        })}
      </div>

      {/* Collapsible Chart.js Analytics Drawer */}
      {showAnalytics && <PaperAnalyticsDrawer papers={papers} forms={forms} />}

      {/* 15-Record Paginated Exam Papers DataGrid */}
      <PaperDatagrid
        papers={papers}
        subjects={subjects}
        forms={forms}
        terms={terms}
        examTypes={examTypes}
        curriculumFilter={curriculumFilter}
        onChangeCurriculumFilter={setCurriculumFilter}
        statusFilter={statusFilter}
        onChangeStatusFilter={setStatusFilter}
        subjectFilter={subjectFilter}
        onChangeSubjectFilter={setSubjectFilter}
        search={search}
        onChangeSearch={setSearch}
        getQuestionCount={getQuestionCount}
        onPreview={(p) => setViewerPaper(p)}
        onPrintVariant={handlePrintVariant}
        onExportSpec={handleExportSpec}
        onEdit={handleEdit}
        onClone={handleClone}
        onToggleStatus={handleToggleStatus}
        onDelete={(p) =>
          setConfirmDelete({
            ids: [p.id],
            label: `"${p.paper_title}"`,
          })
        }
        onBulkAction={handleBulkAction}
        onOpenNewPaper={handleOpenNewPaper}
      />

      {/* 3-Step Intelligent 8-4-4 + CBC Paper Builder Wizard Modal */}
      {builderOpen && (
        <PaperBuilderModal
          key={builderKey}
          open={builderOpen}
          editingPaper={editingPaper}
          initialCurriculum={initialCurriculum}
          initialQuestions={initialQuestions}
          subjects={subjects}
          forms={forms}
          terms={terms}
          examTypes={examTypes}
          questionsBank={questionsBank}
          school={school}
          onSaved={fetchAll}
          onClose={() => setBuilderOpen(false)}
        />
      )}

      {/* Full Paper + Marking Scheme + CBC Rubric Inspector Modal */}
      {viewerPaper && (
        <PaperViewerModal
          paper={viewerPaper}
          questions={resolvePaperQuestions(viewerPaper)}
          school={school}
          subjectName={getSubjectName(viewerPaper.subject_id)}
          formName={getFormName(viewerPaper.form_id)}
          onClose={() => setViewerPaper(null)}
        />
      )}

      {/* Delete Confirmation Modal (anchored safely below top navbar) */}
      {confirmDelete && (
        <div
          className="fixed inset-x-0 bottom-0 top-[70px] sm:top-[78px] z-[65] flex items-center justify-center p-4 bg-slate-950/55 backdrop-blur-xs"
          onClick={(e) => {
            if (e.target === e.currentTarget && !deleting) setConfirmDelete(null);
          }}
        >
          <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl border border-rose-200 overflow-hidden">
            <div className="px-5 py-3.5 bg-gradient-to-r from-rose-600 to-rose-700 text-white flex items-center justify-between">
              <div className="flex items-center gap-2 font-black text-sm">
                <FiAlertTriangle size={16} />
                Confirm Exam Paper Deletion
              </div>
              <button
                type="button"
                disabled={deleting}
                onClick={() => setConfirmDelete(null)}
                className="p-1 rounded-lg bg-white/15 hover:bg-white/25 cursor-pointer"
              >
                <FiX size={15} />
              </button>
            </div>
            <div className="p-5 space-y-4">
              <p className="text-[13px] text-slate-700 leading-relaxed">
                Are you sure you want to permanently delete{' '}
                <span className="font-extrabold text-slate-900">{confirmDelete.label}</span> and
                its linked question order entries? This cannot be undone.
              </p>
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  disabled={deleting}
                  onClick={() => setConfirmDelete(null)}
                  className="px-4 py-2 rounded-xl border border-slate-200 bg-white text-slate-700 text-xs font-bold hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={deleting}
                  onClick={executeDeleteIds}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-black disabled:opacity-50 cursor-pointer"
                >
                  <FiTrash2 size={13} />
                  {deleting ? 'Deleting…' : 'Delete Permanently'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
