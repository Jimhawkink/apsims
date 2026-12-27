'use client';

import React, { useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { supabase } from '@/lib/supabase';
import {
  FiX,
  FiSave,
  FiCpu,
  FiZap,
  FiPlus,
  FiTrash2,
  FiArrowUp,
  FiArrowDown,
  FiCheck,
  FiPrinter,
  FiSearch,
  FiSliders,
  FiEye,
  FiAward,
  FiLayers,
  FiBookOpen,
} from 'react-icons/fi';
import {
  CURRICULUM_ENGINES,
  CBC_CORE_COMPETENCIES,
  CBC_PATHWAYS_LIST,
  PAPER_TEMPLATES,
  QUESTION_TYPE_OPTIONS,
  BLOOMS_TAXONOMY,
  buildAiPaperSynthesisPrompt,
  openPrintableExamPaper,
  exportSinglePaperSpecExcel,
  type CurriculumEngineId,
  type SectionBlueprint,
  type PaperQuestionItem,
  type ExamPaperRecord,
  type SchoolProfileMeta,
} from './paper-types';

export function PaperBuilderModal({
  open,
  editingPaper,
  initialCurriculum,
  initialQuestions,
  subjects,
  forms,
  terms,
  examTypes,
  questionsBank,
  school,
  onSaved,
  onClose,
}: {
  open: boolean;
  editingPaper: ExamPaperRecord | null;
  initialCurriculum: CurriculumEngineId;
  initialQuestions: PaperQuestionItem[];
  subjects: any[];
  forms: any[];
  terms: any[];
  examTypes: any[];
  questionsBank: any[];
  school: SchoolProfileMeta;
  onSaved: () => void;
  onClose: () => void;
}) {
  const initContent = editingPaper?.paper_content;
  const [step, setStep] = useState<0 | 1 | 2>(0);

  const [curriculum, setCurriculum] = useState<CurriculumEngineId>(
    initContent?.curriculum || initialCurriculum || '8-4-4'
  );
  const [title, setTitle] = useState(editingPaper?.paper_title || '');
  const [subjectId, setSubjectId] = useState<number>(
    editingPaper?.subject_id || subjects[0]?.id || 0
  );
  const [formId, setFormId] = useState<number>(editingPaper?.form_id || 0);
  const [termId, setTermId] = useState<number>(
    editingPaper?.term_id || terms.find((t) => t.is_current)?.id || 0
  );
  const [examTypeId, setExamTypeId] = useState<number>(editingPaper?.exam_type_id || 0);
  const [paperCode, setPaperCode] = useState(initContent?.paper_code || '101/1');
  const [duration, setDuration] = useState<number>(editingPaper?.duration_minutes || 120);
  const [instructions, setInstructions] = useState(
    editingPaper?.instructions ||
      'Write your Name and Admission Number clearly. Answer ALL questions in the spaces provided.'
  );
  const [kicdStrand, setKicdStrand] = useState(initContent?.kicd_strand || '');
  const [kicdSubStrand, setKicdSubStrand] = useState(initContent?.kicd_sub_strand || '');
  const [cbcPathway, setCbcPathway] = useState(initContent?.cbc_pathway || CBC_PATHWAYS_LIST[0]);
  const [coreCompetencies, setCoreCompetencies] = useState<string[]>(
    initContent?.core_competencies || ['Critical Thinking and Problem Solving', 'Communication and Collaboration']
  );
  const [includeWritingLines, setIncludeWritingLines] = useState<boolean>(
    initContent?.include_marking_lines !== false
  );
  const [includeCbcRubrics, setIncludeCbcRubrics] = useState<boolean>(
    initContent?.include_cbc_rubrics !== false
  );
  const [diffMix, setDiffMix] = useState({ easy: 30, medium: 45, hard: 25 });
  const [sections, setSections] = useState<SectionBlueprint[]>(
    initContent?.sections?.length
      ? initContent.sections
      : PAPER_TEMPLATES[1].sections.map((s) => ({ ...s }))
  );

  // Selected Questions state
  const [selectedQs, setSelectedQs] = useState<PaperQuestionItem[]>(initialQuestions);
  const [paperMode, setPaperMode] = useState<string>(editingPaper?.paper_type || 'auto_generated');
  const [targetStatus, setTargetStatus] = useState<'Draft' | 'Published'>(
    (editingPaper?.status === 'Published' ? 'Published' : 'Draft')
  );

  // Sourcing & Filters
  const [bankSearch, setBankSearch] = useState('');
  const [bankTypeFilter, setBankTypeFilter] = useState('all');
  const [bankDiffFilter, setBankDiffFilter] = useState('all');
  const [activeAssignSection, setActiveAssignSection] = useState(
    sections[0]?.label || 'SECTION A'
  );
  const [aiGenerating, setAiGenerating] = useState(false);
  const [aiProvider, setAiProvider] = useState<'auto' | 'openai' | 'anthropic'>('auto');
  const [saveAiToBank, setSaveAiToBank] = useState(true);
  const [saving, setSaving] = useState(false);

  // Quick manual question drawer
  const [showCustomForm, setShowCustomForm] = useState(false);
  const [customQ, setCustomQ] = useState({
    question_text: '',
    question_type: 'short_answer',
    difficulty: 'medium',
    marks: 3,
    blooms_level: 'apply',
    kicd_strand: '',
    correct_answer: '',
    marking_scheme: '',
  });

  // Preview answers toggle
  const [previewAnswers, setPreviewAnswers] = useState(false);

  const availableTemplates = useMemo(
    () => PAPER_TEMPLATES.filter((t) => t.curriculum === curriculum),
    [curriculum]
  );

  const filteredBank = useMemo(() => {
    const qLower = bankSearch.trim().toLowerCase();
    return questionsBank.filter((item) => {
      if (subjectId && item.subject_id !== subjectId) return false;
      if (bankTypeFilter !== 'all' && item.question_type !== bankTypeFilter) return false;
      if (bankDiffFilter !== 'all' && (item.difficulty || '').toLowerCase() !== bankDiffFilter) return false;
      if (
        qLower &&
        !`${item.question_text} ${item.kicd_strand || ''} ${item.learning_outcome || ''}`
          .toLowerCase()
          .includes(qLower)
      ) {
        return false;
      }
      return true;
    });
  }, [questionsBank, subjectId, bankTypeFilter, bankDiffFilter, bankSearch]);

  const totalSelectedMarks = useMemo(
    () => selectedQs.reduce((s, q) => s + Number(q.marks || 1), 0),
    [selectedQs]
  );

  const bloomsStats = useMemo(() => {
    const map: Record<string, number> = {};
    BLOOMS_TAXONOMY.forEach((b) => { map[b.key] = 0; });
    selectedQs.forEach((q) => {
      const lvl = (q.blooms_level || 'apply').toLowerCase();
      map[lvl] = (map[lvl] || 0) + 1;
    });
    return map;
  }, [selectedQs]);

  if (!open) return null;

  const subjectObj = subjects.find((s) => s.id === subjectId);
  const formObj = forms.find((f) => f.id === formId);

  const applyTemplate = (tplId: string) => {
    const tpl = PAPER_TEMPLATES.find((t) => t.id === tplId);
    if (!tpl) return;
    setDuration(tpl.durationMinutes);
    setInstructions(tpl.defaultInstructions);
    setSections(tpl.sections.map((s) => ({ ...s })));
    setActiveAssignSection(tpl.sections[0]?.label || 'SECTION A');
    toast.success(`Loaded template: ${tpl.name}`);
  };

  const handleCurriculumSwitch = (nextCur: CurriculumEngineId) => {
    setCurriculum(nextCur);
    const matching = PAPER_TEMPLATES.find((t) => t.curriculum === nextCur);
    if (matching) {
      setDuration(matching.durationMinutes);
      setInstructions(matching.defaultInstructions);
      setSections(matching.sections.map((s) => ({ ...s })));
      setActiveAssignSection(matching.sections[0]?.label || 'SECTION A');
    }
  };

  const handleAutoSelectFromBank = () => {
    if (!subjectId) return toast.error('Select a subject first.');
    const pool = questionsBank.filter((q) => q.subject_id === subjectId);
    if (pool.length === 0) {
      toast('No approved questions in bank for this subject — use "Synthesize Full Paper with AI" below!', {
        icon: '🤖',
      });
      setStep(1);
      return;
    }

    const picked: PaperQuestionItem[] = [];
    const usedIds = new Set<string | number>();

    sections.forEach((sec) => {
      const candidates = pool.filter((q) => q.question_type === sec.question_type && !usedIds.has(q.id));
      const fallbackPool = candidates.length >= sec.count ? candidates : pool.filter((q) => !usedIds.has(q.id));
      const easy = fallbackPool.filter((q) => (q.difficulty || '').toLowerCase() === 'easy').sort(() => Math.random() - 0.5);
      const med = fallbackPool.filter((q) => (q.difficulty || '').toLowerCase() === 'medium').sort(() => Math.random() - 0.5);
      const hard = fallbackPool.filter((q) => (q.difficulty || '').toLowerCase() === 'hard').sort(() => Math.random() - 0.5);

      const nEasy = Math.round((sec.count * diffMix.easy) / 100);
      const nMed = Math.round((sec.count * diffMix.medium) / 100);
      const nHard = Math.max(0, sec.count - nEasy - nMed);

      const secPick = [...easy.slice(0, nEasy), ...med.slice(0, nMed), ...hard.slice(0, nHard)];
      if (secPick.length < sec.count) {
        fallbackPool.forEach((q) => {
          if (secPick.length < sec.count && !secPick.find((x) => x.id === q.id)) secPick.push(q);
        });
      }

      secPick.forEach((q) => {
        usedIds.add(q.id);
        picked.push({ ...q, section_label: sec.label });
      });
    });

    setSelectedQs(picked);
    setPaperMode('auto_generated');
    setStep(1);
    toast.success(`Auto-assembled ${picked.length} balanced questions from Question Bank!`);
  };

  const handleSynthesizeWithAI = async () => {
    if (!subjectId) return toast.error('Select a Subject first.');
    const activeTitle = title.trim() || `${subjectObj?.subject_name || 'Subject'} — ${curriculum} Exam`;
    if (!title.trim()) setTitle(activeTitle);

    setAiGenerating(true);
    try {
      const { system, user } = buildAiPaperSynthesisPrompt({
        curriculum,
        subjectName: subjectObj?.subject_name || 'Subject',
        formName: formObj?.form_name || 'Secondary / CBC Level',
        paperTitle: activeTitle,
        kicdStrand,
        kicdSubStrand,
        cbcPathway,
        coreCompetencies,
        sections,
        difficultyMix: diffMix,
      });

      const res = await fetch('/api/ai-generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          system,
          user,
          ...(aiProvider !== 'auto' ? { provider: aiProvider } : {}),
        }),
      });
      const raw = await res.json();
      if (!res.ok) throw new Error(raw.error || 'AI generation failed');

      const txt =
        raw?.content?.[0]?.text ||
        (typeof raw === 'string' ? raw : JSON.stringify(raw));
      const match = String(txt).match(/\[[\s\S]*\]/);
      if (!match) throw new Error('AI returned unexpected format instead of question JSON array');

      const parsed: any[] = JSON.parse(match[0]);
      const normalized: PaperQuestionItem[] = parsed.map((q, idx) => ({
        id: `ai-${Date.now()}-${idx}`,
        subject_id: subjectId,
        form_id: formId || null,
        question_text: q.question_text || '',
        question_type: q.question_type || sections[0]?.question_type || 'structured',
        difficulty: q.difficulty || 'medium',
        marks: Number(q.marks) || 2,
        options: Array.isArray(q.options) ? q.options : null,
        correct_answer: q.correct_answer || '',
        marking_scheme: q.marking_scheme || '',
        explanation: q.explanation || '',
        blooms_level: q.blooms_level || 'apply',
        kicd_strand: q.kicd_strand || kicdStrand || '',
        sub_strand: q.sub_strand || kicdSubStrand || '',
        learning_outcome: q.learning_outcome || '',
        core_competency: q.core_competency || coreCompetencies[0] || '',
        cbc_rubric_ee: q.cbc_rubric_ee || '',
        cbc_rubric_me: q.cbc_rubric_me || '',
        cbc_rubric_ae: q.cbc_rubric_ae || '',
        cbc_rubric_be: q.cbc_rubric_be || '',
        section_label: q.section_label || sections[0]?.label || 'SECTION A',
        _isAiDraft: true,
      }));

      setSelectedQs((prev) => [...prev, ...normalized]);
      setPaperMode('ai_generated');
      setStep(1);
      toast.success(`AI synthesized ${normalized.length} ${curriculum} curriculum questions!`);
    } catch (err: any) {
      toast.error(err?.message || 'AI Paper synthesis failed');
    } finally {
      setAiGenerating(false);
    }
  };

  const handleAddCustomQuestion = () => {
    if (!customQ.question_text.trim()) return toast.error('Question text is required.');
    const nextItem: PaperQuestionItem = {
      id: `custom-${Date.now()}`,
      subject_id: subjectId,
      form_id: formId || null,
      question_text: customQ.question_text.trim(),
      question_type: customQ.question_type,
      difficulty: customQ.difficulty,
      marks: Number(customQ.marks) || 1,
      blooms_level: customQ.blooms_level,
      kicd_strand: customQ.kicd_strand || kicdStrand,
      correct_answer: customQ.correct_answer,
      marking_scheme: customQ.marking_scheme,
      section_label: activeAssignSection,
      _isAiDraft: true,
    };
    setSelectedQs((prev) => [...prev, nextItem]);
    setCustomQ({
      question_text: '',
      question_type: 'short_answer',
      difficulty: 'medium',
      marks: 3,
      blooms_level: 'apply',
      kicd_strand: '',
      correct_answer: '',
      marking_scheme: '',
    });
    setShowCustomForm(false);
    toast.success('Added custom question to paper.');
  };

  const moveQuestion = (idx: number, dir: -1 | 1) => {
    const nextIdx = idx + dir;
    if (nextIdx < 0 || nextIdx >= selectedQs.length) return;
    setSelectedQs((prev) => {
      const copy = [...prev];
      const [item] = copy.splice(idx, 1);
      copy.splice(nextIdx, 0, item);
      return copy;
    });
  };

  const handleSavePaper = async (printAfter?: 'student_paper' | 'marking_scheme') => {
    if (!title.trim() || !subjectId) {
      return toast.error('Paper title and Subject are required.');
    }
    if (selectedQs.length === 0) {
      return toast.error('Add or generate at least one question before saving.');
    }

    setSaving(true);
    try {
      // Optional: persist newly drafted AI/custom questions cleanly into school_question_bank
      const resolvedQuestions: PaperQuestionItem[] = [];
      for (const q of selectedQs) {
        if (q._isAiDraft && saveAiToBank) {
          const insertBank = {
            subject_id: subjectId,
            form_id: formId || null,
            question_text: q.question_text,
            question_type: q.question_type || 'structured',
            difficulty: (q.difficulty || 'medium').toLowerCase(),
            marks: Number(q.marks) || 1,
            options: q.options || null,
            correct_answer: q.correct_answer || null,
            explanation: q.marking_scheme || q.explanation || null,
            blooms_level: q.blooms_level || 'apply',
            kicd_strand: q.kicd_strand || kicdStrand || null,
            learning_outcome: q.learning_outcome || null,
            cognitive_level: q.blooms_level || null,
            source: paperMode === 'ai_generated' ? 'ai_generated' : 'teacher_created',
            is_approved: true,
            created_by: 'admin',
          };
          const { data: savedQ } = await supabase
            .from('school_question_bank')
            .insert([insertBank])
            .select()
            .maybeSingle();
          if (savedQ?.id) {
            resolvedQuestions.push({ ...q, id: savedQ.id, _isAiDraft: false });
          } else {
            resolvedQuestions.push(q);
          }
        } else {
          resolvedQuestions.push(q);
        }
      }

      const finalTotalMarks = resolvedQuestions.reduce((s, q) => s + Number(q.marks || 1), 0);
      const paperContentPayload = {
        curriculum,
        paper_code: paperCode,
        kicd_strand: kicdStrand,
        kicd_sub_strand: kicdSubStrand,
        cbc_pathway: curriculum === 'CBC-SENIOR' ? cbcPathway : '',
        core_competencies: curriculum !== '8-4-4' ? coreCompetencies : [],
        include_marking_lines: includeWritingLines,
        include_cbc_rubrics: includeCbcRubrics,
        sections,
        questions_snapshot: resolvedQuestions,
      };

      const paperPayload = {
        paper_title: title.trim(),
        subject_id: subjectId,
        form_id: formId || null,
        term_id: termId || null,
        exam_type_id: examTypeId || null,
        total_marks: finalTotalMarks,
        duration_minutes: duration,
        instructions: instructions.trim() || null,
        paper_content: paperContentPayload,
        paper_type: paperMode,
        status: targetStatus,
        is_printable: true,
        updated_at: new Date().toISOString(),
      };

      let savedPaper: ExamPaperRecord;
      if (editingPaper?.id) {
        const { data, error } = await supabase
          .from('school_exam_papers')
          .update(paperPayload)
          .eq('id', editingPaper.id)
          .select()
          .single();
        if (error) throw error;
        savedPaper = data;
        await supabase.from('school_exam_paper_questions').delete().eq('paper_id', savedPaper.id);
      } else {
        const { data, error } = await supabase
          .from('school_exam_papers')
          .insert([{ ...paperPayload, created_by: 'admin' }])
          .select()
          .single();
        if (error) throw error;
        savedPaper = data;
      }

      // Sync numeric bank IDs into school_exam_paper_questions
      const numericLinks = resolvedQuestions
        .map((q, i) => ({
          paper_id: savedPaper.id,
          question_id: typeof q.id === 'number' ? q.id : Number(q.id),
          question_order: i + 1,
          section_label: q.section_label || 'SECTION A',
          marks_override: Number(q.marks) || null,
        }))
        .filter((l) => Number.isFinite(l.question_id) && l.question_id > 0);

      if (numericLinks.length > 0) {
        await supabase.from('school_exam_paper_questions').insert(numericLinks);
      }

      toast.success(editingPaper ? 'Exam paper updated cleanly!' : 'Exam paper generated & saved!');
      onSaved();

      if (printAfter) {
        openPrintableExamPaper(
          savedPaper,
          resolvedQuestions,
          school,
          subjectObj?.subject_name || 'Subject',
          formObj?.form_name || 'All Levels',
          printAfter
        );
      }
      onClose();
    } catch (err: any) {
      toast.error(err?.message || 'Failed to save exam paper');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-x-0 bottom-0 top-[70px] sm:top-[78px] z-[65] flex items-start justify-center p-2 sm:p-4 overflow-y-auto bg-slate-950/60 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white rounded-3xl w-full max-w-6xl shadow-2xl border border-slate-200 overflow-hidden my-auto">
        {/* Canopy Modal Header */}
        <div
          className="px-5 py-3.5 text-white flex flex-wrap items-center justify-between gap-2"
          style={{ background: 'linear-gradient(135deg, #059669 0%, #071e4e 52%, #1d4ed8 100%)' }}
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/15 border border-white/25 flex items-center justify-center">
              <FiZap size={18} />
            </div>
            <div>
              <h2 className="font-black text-base sm:text-lg leading-tight">
                {editingPaper ? `Edit Paper: ${editingPaper.paper_title}` : 'AI & Blueprint Exam Paper Synthesizer'}
              </h2>
              <p className="text-[11px] text-emerald-100">
                Dual 8-4-4 KNEC + CBC (KPSEA / KJSEA / Senior School) · {selectedQs.length} Questions · {totalSelectedMarks} Total Marks
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {['1. Curriculum & Blueprint', '2. Bank + AI Questions', '3. Spec Preview & Print'].map((lbl, i) => (
              <button
                key={lbl}
                type="button"
                onClick={() => setStep(i as 0 | 1 | 2)}
                className={`hidden md:inline-flex px-3 py-1 rounded-xl text-[11px] font-black cursor-pointer transition-all ${
                  step === i ? 'bg-white text-slate-900 shadow-sm' : 'bg-white/15 text-white/90 hover:bg-white/25'
                }`}
              >
                {lbl}
              </button>
            ))}
            <button onClick={onClose} className="p-2 rounded-xl bg-white/15 hover:bg-white/25 text-white cursor-pointer">
              <FiX size={16} />
            </button>
          </div>
        </div>

        {/* Modal Body */}
        <div className="p-4 sm:p-5 max-h-[68vh] overflow-y-auto space-y-4 bg-slate-50/50">
          {/* ── STEP 0: CURRICULUM & BLUEPRINT ── */}
          {step === 0 && (
            <div className="space-y-4">
              {/* Curriculum Selector Grid */}
              <div>
                <p className="text-[10px] font-black uppercase tracking-wider text-slate-500 mb-2">
                  1. Select Examination Curriculum Engine
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                  {CURRICULUM_ENGINES.map((eng) => {
                    const active = curriculum === eng.id;
                    return (
                      <button
                        key={eng.id}
                        type="button"
                        onClick={() => handleCurriculumSwitch(eng.id)}
                        className={`p-3 rounded-2xl border-2 text-left transition-all cursor-pointer ${
                          active ? 'border-blue-600 shadow-sm bg-white' : 'border-slate-200 bg-white/70 hover:border-slate-300'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1 mb-1">
                          <span className="text-[10px] font-black px-2 py-0.5 rounded-full" style={{ background: eng.bg, color: eng.color }}>
                            {eng.badge} · {eng.gradesLabel}
                          </span>
                        </div>
                        <p className="text-xs font-black text-slate-900">{eng.label}</p>
                        <p className="text-[10px] text-slate-500 mt-0.5 line-clamp-2">{eng.desc}</p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Core Metadata + Template Presets */}
              <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2">
                  <span className="text-xs font-black text-slate-800">Paper Metadata &amp; KNEC/KICD Template</span>
                  <div className="flex flex-wrap gap-1.5">
                    {availableTemplates.map((tpl) => (
                      <button
                        key={tpl.id}
                        type="button"
                        onClick={() => applyTemplate(tpl.id)}
                        className="px-2.5 py-1 rounded-lg text-[10px] font-black bg-indigo-50 text-indigo-700 border border-indigo-200 hover:bg-indigo-100 cursor-pointer"
                      >
                        Load: {tpl.name.split('(')[0].trim()}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  <div className="sm:col-span-2">
                    <label className="block text-[10px] font-black uppercase text-slate-500 mb-1">Paper Title *</label>
                    <input
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder={
                        curriculum === '8-4-4'
                          ? 'e.g. Form 4 Chemistry Paper 2 End-Term Exam'
                          : 'e.g. Grade 8 Integrated Science KJSEA Competency Assessment'
                      }
                      className="w-full px-3 py-2 text-xs font-semibold border border-slate-200 rounded-xl"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-black uppercase text-slate-500 mb-1">Subject / Learning Area *</label>
                    <select
                      value={subjectId}
                      onChange={(e) => setSubjectId(Number(e.target.value))}
                      className="w-full px-3 py-2 text-xs font-bold border border-slate-200 rounded-xl bg-white"
                    >
                      {subjects.map((s) => (
                        <option key={s.id} value={s.id}>{s.subject_name}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] font-black uppercase text-slate-500 mb-1">Form / Grade Level</label>
                    <select
                      value={formId}
                      onChange={(e) => setFormId(Number(e.target.value))}
                      className="w-full px-3 py-2 text-xs font-bold border border-slate-200 rounded-xl bg-white"
                    >
                      <option value={0}>— All Levels —</option>
                      {forms.map((f) => (
                        <option key={f.id} value={f.id}>{f.form_name}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] font-black uppercase text-slate-500 mb-1">Paper Code (e.g. 233/2)</label>
                    <input
                      value={paperCode}
                      onChange={(e) => setPaperCode(e.target.value)}
                      className="w-full px-3 py-2 text-xs font-mono font-bold border border-slate-200 rounded-xl"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-black uppercase text-slate-500 mb-1">Term</label>
                    <select
                      value={termId}
                      onChange={(e) => setTermId(Number(e.target.value))}
                      className="w-full px-3 py-2 text-xs font-bold border border-slate-200 rounded-xl bg-white"
                    >
                      <option value={0}>— Select Term —</option>
                      {terms.map((t) => (
                        <option key={t.id} value={t.id}>{t.term_name}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] font-black uppercase text-slate-500 mb-1">Exam Type</label>
                    <select
                      value={examTypeId}
                      onChange={(e) => setExamTypeId(Number(e.target.value))}
                      className="w-full px-3 py-2 text-xs font-bold border border-slate-200 rounded-xl bg-white"
                    >
                      <option value={0}>— Standard Exam —</option>
                      {examTypes.map((et) => (
                        <option key={et.id} value={et.id}>{et.exam_name || et.name}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] font-black uppercase text-slate-500 mb-1">Duration (Minutes)</label>
                    <input
                      type="number"
                      min={15}
                      max={300}
                      value={duration}
                      onChange={(e) => setDuration(Number(e.target.value))}
                      className="w-full px-3 py-2 text-xs font-mono font-bold border border-slate-200 rounded-xl"
                    />
                  </div>
                </div>

                {/* CBC KICD Alignment Controls */}
                {curriculum !== '8-4-4' && (
                  <div className="rounded-2xl bg-emerald-50/70 border border-emerald-200 p-3.5 space-y-3">
                    <p className="text-[10.5px] font-black uppercase text-emerald-900">
                      KICD Strand &amp; Core Competencies Alignment ({curriculum})
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      <div>
                        <label className="block text-[10px] font-black uppercase text-emerald-800 mb-1">KICD Strand / Theme</label>
                        <input
                          value={kicdStrand}
                          onChange={(e) => setKicdStrand(e.target.value)}
                          placeholder="e.g. Mixtures, Elements & Compounds"
                          className="w-full px-3 py-1.5 text-xs bg-white border border-emerald-200 rounded-xl"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-black uppercase text-emerald-800 mb-1">Sub-Strand Focus</label>
                        <input
                          value={kicdSubStrand}
                          onChange={(e) => setKicdSubStrand(e.target.value)}
                          placeholder="e.g. Separation of Mixtures"
                          className="w-full px-3 py-1.5 text-xs bg-white border border-emerald-200 rounded-xl"
                        />
                      </div>
                      {curriculum === 'CBC-SENIOR' && (
                        <div>
                          <label className="block text-[10px] font-black uppercase text-emerald-800 mb-1">Senior Pathway</label>
                          <select
                            value={cbcPathway}
                            onChange={(e) => setCbcPathway(e.target.value)}
                            className="w-full px-3 py-1.5 text-xs font-bold bg-white border border-emerald-200 rounded-xl"
                          >
                            {CBC_PATHWAYS_LIST.map((p) => (
                              <option key={p} value={p}>{p}</option>
                            ))}
                          </select>
                        </div>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {CBC_CORE_COMPETENCIES.map((comp) => {
                        const on = coreCompetencies.includes(comp);
                        return (
                          <button
                            key={comp}
                            type="button"
                            onClick={() =>
                              setCoreCompetencies((prev) =>
                                prev.includes(comp) ? prev.filter((x) => x !== comp) : [...prev, comp]
                              )
                            }
                            className={`px-2.5 py-1 rounded-full text-[10px] font-bold border cursor-pointer ${
                              on ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-white text-emerald-800 border-emerald-200'
                            }`}
                          >
                            {comp}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Custom Sections Builder */}
                <div className="space-y-2 pt-1">
                  <div className="flex items-center justify-between">
                    <span className="text-[10.5px] font-black uppercase text-slate-600">
                      Section Blueprint ({sections.reduce((s, x) => s + x.count, 0)} Qs · Target {sections.reduce((s, x) => s + x.target_marks, 0)} Marks)
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setSections((prev) => [
                          ...prev,
                          {
                            id: `sec-${Date.now()}`,
                            label: `SECTION ${String.fromCharCode(65 + prev.length)}`,
                            instructions: 'Attempt all questions.',
                            question_type: 'short_answer',
                            count: 4,
                            target_marks: 20,
                          },
                        ])
                      }
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-900 text-white text-[10.5px] font-black cursor-pointer"
                    >
                      <FiPlus size={11} /> Add Section
                    </button>
                  </div>

                  <div className="space-y-2">
                    {sections.map((sec, i) => (
                      <div key={sec.id} className="grid grid-cols-12 gap-2 items-center bg-slate-50 p-2.5 rounded-xl border border-slate-200">
                        <input
                          value={sec.label}
                          onChange={(e) =>
                            setSections((p) => p.map((x, idx) => (idx === i ? { ...x, label: e.target.value } : x)))
                          }
                          className="col-span-4 px-2.5 py-1.5 text-xs font-bold bg-white border border-slate-200 rounded-lg"
                        />
                        <select
                          value={sec.question_type}
                          onChange={(e) =>
                            setSections((p) => p.map((x, idx) => (idx === i ? { ...x, question_type: e.target.value } : x)))
                          }
                          className="col-span-4 px-2 py-1.5 text-xs font-bold bg-white border border-slate-200 rounded-lg"
                        >
                          {QUESTION_TYPE_OPTIONS.map((o) => (
                            <option key={o.value} value={o.value}>{o.label}</option>
                          ))}
                        </select>
                        <input
                          type="number"
                          min={1}
                          value={sec.count}
                          onChange={(e) =>
                            setSections((p) => p.map((x, idx) => (idx === i ? { ...x, count: Number(e.target.value) } : x)))
                          }
                          title="Question count"
                          className="col-span-1 px-2 py-1.5 text-xs font-mono text-center bg-white border border-slate-200 rounded-lg"
                        />
                        <input
                          type="number"
                          min={1}
                          value={sec.target_marks}
                          onChange={(e) =>
                            setSections((p) => p.map((x, idx) => (idx === i ? { ...x, target_marks: Number(e.target.value) } : x)))
                          }
                          title="Target marks"
                          className="col-span-2 px-2 py-1.5 text-xs font-mono text-center bg-white border border-slate-200 rounded-lg"
                        />
                        <button
                          type="button"
                          onClick={() => setSections((p) => p.filter((_, idx) => idx !== i))}
                          disabled={sections.length <= 1}
                          className="col-span-1 p-1.5 text-rose-500 hover:bg-rose-50 rounded-lg disabled:opacity-30 cursor-pointer flex justify-center"
                        >
                          <FiTrash2 size={13} />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-black uppercase text-slate-500 mb-1">Candidate Instructions</label>
                  <textarea
                    rows={2}
                    value={instructions}
                    onChange={(e) => setInstructions(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl"
                  />
                </div>
              </div>
            </div>
          )}

          {/* ── STEP 1: QUESTION SOURCING (BANK + AI SYNTHESIS + CUSTOM QUESTION) ── */}
          {step === 1 && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* Left: Question Bank & AI Control */}
              <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
                <div className="rounded-xl bg-gradient-to-r from-[#071e4e] to-[#1d4ed8] text-white p-3.5 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-black flex items-center gap-1.5">
                      <FiCpu /> AI Full-Paper Synthesizer ({curriculum})
                    </span>
                    <select
                      value={aiProvider}
                      onChange={(e) => setAiProvider(e.target.value as any)}
                      className="px-2 py-0.5 text-[10px] font-bold rounded-lg bg-white/15 text-white border border-white/25"
                    >
                      <option value="auto" className="text-slate-900">Auto (Claude / GPT)</option>
                      <option value="openai" className="text-slate-900">OpenAI GPT-4o</option>
                      <option value="anthropic" className="text-slate-900">Claude Sonnet</option>
                    </select>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="inline-flex items-center gap-1.5 text-[10.5px] font-bold text-blue-100 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={saveAiToBank}
                        onChange={(e) => setSaveAiToBank(e.target.checked)}
                        className="rounded accent-emerald-400"
                      />
                      Auto-archive generated questions to Bank
                    </label>
                    <button
                      type="button"
                      onClick={handleSynthesizeWithAI}
                      disabled={aiGenerating}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-black shadow-sm disabled:opacity-50 cursor-pointer"
                    >
                      <FiZap size={12} />
                      {aiGenerating ? 'Synthesizing Paper…' : 'Synthesize Questions with AI'}
                    </button>
                  </div>
                </div>

                {/* Bank Search + Quick Add Custom */}
                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative flex-1 min-w-[160px]">
                    <FiSearch className="absolute left-2.5 top-2 text-slate-400" size={13} />
                    <input
                      value={bankSearch}
                      onChange={(e) => setBankSearch(e.target.value)}
                      placeholder="Search question bank…"
                      className="w-full pl-8 pr-3 py-1.5 text-xs border border-slate-200 rounded-xl"
                    />
                  </div>
                  <select
                    value={bankTypeFilter}
                    onChange={(e) => setBankTypeFilter(e.target.value)}
                    className="px-2 py-1.5 text-[11px] font-bold border border-slate-200 rounded-xl bg-white"
                  >
                    <option value="all">All Types</option>
                    {QUESTION_TYPE_OPTIONS.map((o) => (
                      <option key={o.value} value={o.value}>{o.label}</option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => setShowCustomForm((v) => !v)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-indigo-50 text-indigo-700 border border-indigo-200 text-[11px] font-black cursor-pointer"
                  >
                    <FiPlus size={12} /> Custom Q
                  </button>
                </div>

                {showCustomForm && (
                  <div className="rounded-xl bg-indigo-50/70 border border-indigo-200 p-3 space-y-2 text-xs">
                    <textarea
                      rows={2}
                      value={customQ.question_text}
                      onChange={(e) => setCustomQ((p) => ({ ...p, question_text: e.target.value }))}
                      placeholder="Enter custom exam question text…"
                      className="w-full px-2.5 py-1.5 rounded-lg border border-indigo-200 bg-white"
                    />
                    <div className="grid grid-cols-3 gap-2">
                      <select
                        value={customQ.question_type}
                        onChange={(e) => setCustomQ((p) => ({ ...p, question_type: e.target.value }))}
                        className="px-2 py-1 rounded-lg border border-indigo-200 bg-white font-bold"
                      >
                        {QUESTION_TYPE_OPTIONS.map((o) => (
                          <option key={o.value} value={o.value}>{o.label}</option>
                        ))}
                      </select>
                      <input
                        type="number"
                        min={1}
                        value={customQ.marks}
                        onChange={(e) => setCustomQ((p) => ({ ...p, marks: Number(e.target.value) }))}
                        className="px-2 py-1 rounded-lg border border-indigo-200 bg-white text-center font-bold"
                        placeholder="Marks"
                      />
                      <button
                        type="button"
                        onClick={handleAddCustomQuestion}
                        className="px-3 py-1 rounded-lg bg-indigo-600 text-white font-black cursor-pointer"
                      >
                        + Add
                      </button>
                    </div>
                  </div>
                )}

                <div className="flex items-center justify-between text-[11px] text-slate-500">
                  <span className="font-bold">{filteredBank.length} approved bank item(s)</span>
                  <div className="flex items-center gap-1.5">
                    <span>Add clicks to:</span>
                    <select
                      value={activeAssignSection}
                      onChange={(e) => setActiveAssignSection(e.target.value)}
                      className="px-2 py-0.5 border border-slate-200 rounded-lg bg-white font-bold text-slate-700"
                    >
                      {sections.map((s) => (
                        <option key={s.id} value={s.label}>{s.label}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="max-h-[42vh] overflow-y-auto space-y-2 pr-1">
                  {filteredBank.length === 0 ? (
                    <div className="py-10 text-center text-xs text-slate-400">
                      No matching approved bank questions for this subject — click <strong>Synthesize Questions with AI</strong> above or <strong>+ Custom Q</strong>.
                    </div>
                  ) : (
                    filteredBank.map((q) => {
                      const picked = selectedQs.some((s) => String(s.id) === String(q.id));
                      return (
                        <button
                          key={q.id}
                          type="button"
                          onClick={() =>
                            picked
                              ? setSelectedQs((p) => p.filter((x) => String(x.id) !== String(q.id)))
                              : setSelectedQs((p) => [...p, { ...q, section_label: activeAssignSection }])
                          }
                          className={`w-full text-left p-2.5 rounded-xl border transition-all cursor-pointer ${
                            picked ? 'border-emerald-400 bg-emerald-50/60' : 'border-slate-200 bg-white hover:border-blue-300'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <p className="text-xs font-bold text-slate-800 line-clamp-2">{q.question_text}</p>
                            <span className={`px-2 py-0.5 rounded-full text-[9.5px] font-black shrink-0 ${picked ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-500'}`}>
                              {picked ? 'Picked ✓' : `+ ${q.marks || 1}m`}
                            </span>
                          </div>
                          <div className="flex flex-wrap gap-1.5 mt-1 text-[9.5px] font-bold">
                            <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">{q.question_type}</span>
                            <span className="px-1.5 py-0.5 rounded bg-blue-50 text-blue-700">{q.difficulty}</span>
                            {q.kicd_strand && <span className="px-1.5 py-0.5 rounded bg-teal-50 text-teal-700">{q.kicd_strand}</span>}
                          </div>
                        </button>
                      );
                    })
                  )}
                </div>
              </div>

              {/* Right: Assembled Paper Sequence */}
              <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
                <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                  <h3 className="text-xs font-black uppercase text-slate-800">
                    Assembled Questions ({selectedQs.length} · {totalSelectedMarks} Marks)
                  </h3>
                  {selectedQs.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setSelectedQs([])}
                      className="text-[10.5px] font-bold text-rose-600 hover:underline cursor-pointer"
                    >
                      Clear All
                    </button>
                  )}
                </div>

                <div className="max-h-[48vh] overflow-y-auto space-y-2 pr-1">
                  {selectedQs.length === 0 ? (
                    <p className="py-12 text-center text-xs text-slate-400">
                      Click questions from the bank or click <strong>Synthesize Questions with AI</strong> to build your paper.
                    </p>
                  ) : (
                    selectedQs.map((q, idx) => (
                      <div key={String(q.id)} className="p-2.5 rounded-xl border border-slate-200 bg-slate-50/70 space-y-1.5">
                        <div className="flex items-start justify-between gap-2">
                          <span className="text-[10px] font-black text-indigo-700">
                            Q{idx + 1} · {q.section_label || 'SECTION A'} {q._isAiDraft ? '· AI' : ''}
                          </span>
                          <div className="flex items-center gap-1">
                            <input
                              type="number"
                              min={1}
                              value={q.marks}
                              onChange={(e) =>
                                setSelectedQs((p) =>
                                  p.map((x, i) => (i === idx ? { ...x, marks: Number(e.target.value) || 1 } : x))
                                )
                              }
                              className="w-12 px-1 py-0.5 text-[10px] font-mono font-bold text-center border border-slate-200 rounded bg-white"
                              title="Override marks"
                            />
                            <button type="button" onClick={() => moveQuestion(idx, -1)} className="p-1 text-slate-500 hover:text-slate-900 cursor-pointer">
                              <FiArrowUp size={11} />
                            </button>
                            <button type="button" onClick={() => moveQuestion(idx, 1)} className="p-1 text-slate-500 hover:text-slate-900 cursor-pointer">
                              <FiArrowDown size={11} />
                            </button>
                            <button
                              type="button"
                              onClick={() => setSelectedQs((p) => p.filter((_, i) => i !== idx))}
                              className="p-1 text-rose-500 hover:bg-rose-50 rounded cursor-pointer"
                            >
                              <FiTrash2 size={11} />
                            </button>
                          </div>
                        </div>
                        <p className="text-xs font-semibold text-slate-800 line-clamp-2">{q.question_text}</p>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ── STEP 2: TABLE OF SPECIFICATIONS + PREVIEW ── */}
          {step === 2 && (
            <div className="space-y-4">
              {/* TOS Coverage Summary */}
              <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-black text-slate-900">{title || 'Untitled Exam Paper'}</h3>
                    <p className="text-xs text-slate-500">
                      {curriculum} · {subjectObj?.subject_name || 'Subject'} · {formObj?.form_name || 'All Levels'} · {duration} mins ·{' '}
                      <strong>{totalSelectedMarks} Marks</strong>
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      value={targetStatus}
                      onChange={(e) => setTargetStatus(e.target.value as 'Draft' | 'Published')}
                      className="px-3 py-1.5 text-xs font-extrabold border border-slate-200 rounded-xl bg-white"
                    >
                      <option value="Draft">Save as Draft</option>
                      <option value="Published">Publish Immediately</option>
                    </select>
                    <button
                      type="button"
                      onClick={() => setPreviewAnswers((v) => !v)}
                      className="px-3 py-1.5 rounded-xl text-xs font-extrabold bg-emerald-50 text-emerald-700 border border-emerald-200 cursor-pointer"
                    >
                      {previewAnswers ? 'Hide Marking Scheme' : 'Show Marking Scheme'}
                    </button>
                  </div>
                </div>

                {/* Bloom's Taxonomy Chips */}
                <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-slate-100 text-[10px] font-black">
                  <span className="text-slate-400 uppercase mr-1">Bloom&apos;s Spec:</span>
                  {BLOOMS_TAXONOMY.map((b) => (
                    <span key={b.key} className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
                      {b.label}: {bloomsStats[b.key] || 0}
                    </span>
                  ))}
                </div>
              </div>

              {/* Clean Exam Sheet Preview */}
              <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-2.5">
                {selectedQs.map((q, idx) => (
                  <div key={String(q.id)} className="p-3 rounded-xl border border-slate-100 bg-slate-50/50 space-y-1">
                    <div className="flex items-start justify-between gap-2 text-xs">
                      <span className="font-black text-slate-900">
                        {idx + 1}. {q.question_text}
                      </span>
                      <span className="font-black text-indigo-700 shrink-0">({q.marks} mks)</span>
                    </div>
                    {Array.isArray(q.options) && q.options.length > 0 && (
                      <div className="grid grid-cols-2 gap-1 pl-4 text-[11px] text-slate-700">
                        {q.options.map((o) => (
                          <div key={o.key}>
                            <strong>{o.key}.</strong> {o.value}
                          </div>
                        ))}
                      </div>
                    )}
                    {previewAnswers && (
                      <div className="mt-1.5 p-2 rounded-lg bg-emerald-50 border border-emerald-200 text-[11px] text-emerald-900">
                        <strong>Answer:</strong> {q.correct_answer || '—'}
                        {q.marking_scheme && <div className="mt-0.5"><strong>Marking Guide:</strong> {q.marking_scheme}</div>}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 bg-white border-t border-slate-200 flex flex-wrap items-center justify-between gap-2">
          <div className="flex gap-2">
            {step > 0 && (
              <button
                type="button"
                onClick={() => setStep((s) => (s - 1) as 0 | 1 | 2)}
                className="px-4 py-2 rounded-xl text-xs font-bold border border-slate-200 text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Back
              </button>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-bold border border-slate-200 text-slate-600 hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>

            {step === 0 && (
              <>
                <button
                  type="button"
                  onClick={handleAutoSelectFromBank}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-black bg-indigo-600 text-white hover:bg-indigo-700 cursor-pointer"
                >
                  <FiBookOpen size={13} /> Auto-Select Bank Questions
                </button>
                <button
                  type="button"
                  onClick={handleSynthesizeWithAI}
                  disabled={aiGenerating}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-black text-white shadow-sm cursor-pointer disabled:opacity-50"
                  style={{ background: 'linear-gradient(135deg, #059669 0%, #1d4ed8 100%)' }}
                >
                  <FiZap size={13} /> {aiGenerating ? 'Synthesizing…' : 'Synthesize Full Paper with AI'}
                </button>
              </>
            )}

            {step === 1 && (
              <button
                type="button"
                onClick={() => setStep(2)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-black bg-slate-900 text-white hover:bg-slate-800 cursor-pointer"
              >
                <FiEye size={13} /> Review Spec ({selectedQs.length} Qs)
              </button>
            )}

            {step === 2 && (
              <>
                <button
                  type="button"
                  onClick={() => handleSavePaper()}
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-black bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-50 cursor-pointer"
                >
                  <FiSave size={13} /> {saving ? 'Saving…' : 'Save Exam Paper'}
                </button>
                <button
                  type="button"
                  onClick={() => handleSavePaper('student_paper')}
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-black text-white shadow-sm disabled:opacity-50 cursor-pointer"
                  style={{ background: 'linear-gradient(135deg, #059669 0%, #1d4ed8 100%)' }}
                >
                  <FiPrinter size={13} /> Save &amp; Print Paper
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export function PaperViewerModal({
  paper,
  questions,
  school,
  subjectName,
  formName,
  onClose,
}: {
  paper: ExamPaperRecord | null;
  questions: PaperQuestionItem[];
  school: SchoolProfileMeta;
  subjectName: string;
  formName: string;
  onClose: () => void;
}) {
  const [viewMode, setViewMode] = useState<'student_paper' | 'marking_scheme' | 'cbc_rubric'>('student_paper');
  if (!paper) return null;

  return (
    <div
      className="fixed inset-x-0 bottom-0 top-[70px] sm:top-[78px] z-[65] flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white rounded-3xl w-full max-w-4xl shadow-2xl border border-slate-200 overflow-hidden max-h-[85vh] flex flex-col">
        <div
          className="px-5 py-3.5 text-white flex flex-wrap items-center justify-between gap-2"
          style={{ background: 'linear-gradient(135deg, #071e4e 0%, #1d4ed8 60%, #059669 100%)' }}
        >
          <div>
            <h2 className="text-base font-black">{paper.paper_title}</h2>
            <p className="text-[11px] text-blue-100">
              {subjectName} · {formName} · {paper.total_marks} Marks · {paper.duration_minutes} mins
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => openPrintableExamPaper(paper, questions, school, subjectName, formName, viewMode)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-black cursor-pointer"
            >
              <FiPrinter size={13} /> Print / PDF
            </button>
            <button
              onClick={() => exportSinglePaperSpecExcel(paper, questions, subjectName, formName, school.school_name)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-black cursor-pointer"
            >
              Spec Excel
            </button>
            <button onClick={onClose} className="p-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-white cursor-pointer">
              <FiX size={16} />
            </button>
          </div>
        </div>

        <div className="px-5 py-2.5 bg-slate-50 border-b border-slate-200 flex gap-2 flex-wrap">
          {[
            { id: 'student_paper', label: 'Student Question Paper' },
            { id: 'marking_scheme', label: 'Official Marking Scheme' },
            { id: 'cbc_rubric', label: 'CBC KICD Rubric Matrix' },
          ].map((m) => (
            <button
              key={m.id}
              onClick={() => setViewMode(m.id as any)}
              className={`px-3 py-1.5 rounded-xl text-xs font-black cursor-pointer ${
                viewMode === m.id ? 'bg-slate-900 text-white' : 'bg-white text-slate-600 border border-slate-200'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>

        <div className="p-5 overflow-y-auto space-y-3">
          {questions.length === 0 ? (
            <p className="text-xs text-slate-400 py-10 text-center">No questions attached to this paper yet.</p>
          ) : (
            questions.map((q, idx) => (
              <div key={String(q.id)} className="p-3.5 rounded-2xl border border-slate-200 bg-white space-y-1.5">
                <div className="flex items-start justify-between gap-2 text-xs">
                  <p className="font-black text-slate-900">
                    {idx + 1}. {q.question_text}
                  </p>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-indigo-50 text-indigo-700 shrink-0">
                    {q.marks} mks
                  </span>
                </div>
                {Array.isArray(q.options) && q.options.length > 0 && (
                  <div className="grid grid-cols-2 gap-1 pl-4 text-xs text-slate-700">
                    {q.options.map((o) => (
                      <div key={o.key}>
                        <strong>{o.key}.</strong> {o.value}
                      </div>
                    ))}
                  </div>
                )}
                {viewMode === 'marking_scheme' && (
                  <div className="mt-1 p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-950 space-y-1">
                    <p><strong>Answer:</strong> {q.correct_answer || '—'}</p>
                    {q.marking_scheme && <p><strong>Marking Allocation:</strong> {q.marking_scheme}</p>}
                  </div>
                )}
                {viewMode === 'cbc_rubric' && (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1 text-[10.5px]">
                    <div className="p-2 rounded-lg bg-emerald-50 border border-emerald-200">
                      <strong className="text-emerald-800 block">EE (Exceeds)</strong>
                      {q.cbc_rubric_ee || 'Exceptional mastery & transfer'}
                    </div>
                    <div className="p-2 rounded-lg bg-blue-50 border border-blue-200">
                      <strong className="text-blue-800 block">ME (Meets)</strong>
                      {q.cbc_rubric_me || 'Meets expected competency'}
                    </div>
                    <div className="p-2 rounded-lg bg-amber-50 border border-amber-200">
                      <strong className="text-amber-800 block">AE (Approaching)</strong>
                      {q.cbc_rubric_ae || 'Needs guided practice'}
                    </div>
                    <div className="p-2 rounded-lg bg-rose-50 border border-rose-200">
                      <strong className="text-rose-800 block">BE (Below)</strong>
                      {q.cbc_rubric_be || 'Needs targeted support'}
                    </div>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
