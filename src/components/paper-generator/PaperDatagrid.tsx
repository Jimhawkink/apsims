'use client';

import React, { useMemo, useState } from 'react';
import {
  FiSearch,
  FiGrid,
  FiLayers,
  FiSliders,
  FiEye,
  FiPrinter,
  FiFileText,
  FiAward,
  FiDownload,
  FiEdit2,
  FiCopy,
  FiCheckCircle,
  FiTrash2,
  FiChevronLeft,
  FiChevronRight,
  FiPlus,
  FiClock,
  FiCpu,
  FiCheck,
} from 'react-icons/fi';
import {
  CURRICULUM_ENGINES,
  getPaperCurriculum,
  type CurriculumEngineId,
  type ExamPaperRecord,
} from './paper-types';

type ColumnKey =
  | 'title'
  | 'curriculum'
  | 'subject'
  | 'form'
  | 'questions'
  | 'marks'
  | 'duration'
  | 'mode'
  | 'status';

const COLUMN_DEFS: Array<{ key: ColumnKey; label: string }> = [
  { key: 'title', label: 'Paper & Code' },
  { key: 'curriculum', label: 'Curriculum Engine' },
  { key: 'subject', label: 'Subject / Learning Area' },
  { key: 'form', label: 'Class / Grade' },
  { key: 'questions', label: 'Items' },
  { key: 'marks', label: 'Marks' },
  { key: 'duration', label: 'Duration' },
  { key: 'mode', label: 'Mode' },
  { key: 'status', label: 'Status' },
];

export interface PaperDatagridProps {
  papers: ExamPaperRecord[];
  subjects: any[];
  forms: any[];
  terms: any[];
  examTypes: any[];
  curriculumFilter: 'all' | CurriculumEngineId;
  onChangeCurriculumFilter: (c: 'all' | CurriculumEngineId) => void;
  statusFilter: string;
  onChangeStatusFilter: (s: string) => void;
  subjectFilter: string;
  onChangeSubjectFilter: (s: string) => void;
  search: string;
  onChangeSearch: (q: string) => void;
  getQuestionCount: (p: ExamPaperRecord) => number;
  onPreview: (p: ExamPaperRecord) => void;
  onPrintVariant: (p: ExamPaperRecord, variant: 'student_paper' | 'marking_scheme' | 'cbc_rubric') => void;
  onExportSpec: (p: ExamPaperRecord) => void;
  onEdit: (p: ExamPaperRecord) => void;
  onClone: (p: ExamPaperRecord) => void;
  onToggleStatus: (p: ExamPaperRecord) => void;
  onDelete: (p: ExamPaperRecord) => void;
  onBulkAction: (ids: number[], action: 'publish' | 'draft' | 'delete') => void;
  onOpenNewPaper: () => void;
}

export function PaperDatagrid({
  papers,
  subjects,
  forms,
  terms,
  examTypes,
  curriculumFilter,
  onChangeCurriculumFilter,
  statusFilter,
  onChangeStatusFilter,
  subjectFilter,
  onChangeSubjectFilter,
  search,
  onChangeSearch,
  getQuestionCount,
  onPreview,
  onPrintVariant,
  onExportSpec,
  onEdit,
  onClone,
  onToggleStatus,
  onDelete,
  onBulkAction,
  onOpenNewPaper,
}: PaperDatagridProps) {
  const [viewMode, setViewMode] = useState<'grid' | 'cards'>('grid');
  const [perPage, setPerPage] = useState<number>(15);
  const [page, setPage] = useState<number>(1);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [colMenuOpen, setColMenuOpen] = useState<boolean>(false);
  const [visibleCols, setVisibleCols] = useState<Record<ColumnKey, boolean>>({
    title: true,
    curriculum: true,
    subject: true,
    form: true,
    questions: true,
    marks: true,
    duration: true,
    mode: false,
    status: true,
  });

  const subjectMap = useMemo(() => {
    const m = new Map<number, string>();
    for (const s of subjects) m.set(s.id, s.subject_name);
    return m;
  }, [subjects]);

  const formMap = useMemo(() => {
    const m = new Map<number, string>();
    for (const f of forms) m.set(f.id, f.form_name);
    return m;
  }, [forms]);

  const termMap = useMemo(() => {
    const m = new Map<number, string>();
    for (const t of terms) m.set(t.id, t.term_name);
    return m;
  }, [terms]);

  const examTypeMap = useMemo(() => {
    const m = new Map<number, string>();
    for (const e of examTypes) m.set(e.id, e.type_name || e.name || '');
    return m;
  }, [examTypes]);

  const countsByCurriculum = useMemo(() => {
    const map: Record<CurriculumEngineId, number> = {
      '8-4-4': 0,
      'CBC-PRIMARY': 0,
      'CBC-JSS': 0,
      'CBC-SENIOR': 0,
    };
    for (const p of papers) {
      map[getPaperCurriculum(p, forms)] += 1;
    }
    return map;
  }, [papers, forms]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return papers.filter((p) => {
      const curr = getPaperCurriculum(p, forms);
      if (curriculumFilter !== 'all' && curr !== curriculumFilter) return false;
      if (statusFilter !== 'all' && (p.status || 'Draft') !== statusFilter) return false;
      if (subjectFilter !== 'all' && String(p.subject_id) !== subjectFilter) return false;
      if (q) {
        const subName = (subjectMap.get(p.subject_id) || '').toLowerCase();
        const formName = (p.form_id ? formMap.get(p.form_id) || '' : '').toLowerCase();
        const strand = (p.paper_content?.kicd_strand || '').toLowerCase();
        const code = (p.paper_content?.paper_code || '').toLowerCase();
        const hay = `${p.paper_title} ${subName} ${formName} ${strand} ${code} ${curr}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [papers, forms, curriculumFilter, statusFilter, subjectFilter, search, subjectMap, formMap]);

  const totalPages = perPage <= 0 ? 1 : Math.max(1, Math.ceil(filtered.length / perPage));
  const safePage = Math.min(page, totalPages);

  const pagedRows = useMemo(() => {
    if (perPage <= 0) return filtered;
    const start = (safePage - 1) * perPage;
    return filtered.slice(start, start + perPage);
  }, [filtered, perPage, safePage]);

  const allOnPageSelected =
    pagedRows.length > 0 && pagedRows.every((r) => selectedIds.includes(r.id));

  const toggleSelectAllOnPage = () => {
    if (allOnPageSelected) {
      const pageSet = new Set(pagedRows.map((r) => r.id));
      setSelectedIds((prev) => prev.filter((id) => !pageSet.has(id)));
    } else {
      const merged = new Set([...selectedIds, ...pagedRows.map((r) => r.id)]);
      setSelectedIds(Array.from(merged));
    }
  };

  const toggleOne = (id: number) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const toggleCol = (key: ColumnKey) => {
    setVisibleCols((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const activeColCount = Object.values(visibleCols).filter(Boolean).length;

  const getEngineMeta = (c: CurriculumEngineId) =>
    CURRICULUM_ENGINES.find((e) => e.id === c) || CURRICULUM_ENGINES[0];

  return (
    <section
      className="rounded-2xl border border-slate-200/80 bg-white shadow-[0_4px_24px_rgba(15,23,42,0.04)] overflow-hidden"
      style={{ fontFamily: 'inherit' }}
    >
      {/* Top Toolbar */}
      <div className="p-3.5 sm:p-4 border-b border-slate-200/80 bg-gradient-to-r from-slate-50/90 via-blue-50/35 to-emerald-50/35 space-y-3">
        {/* Row 1: Search + Curriculum Filter Pills + View & Column Controls */}
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-2.5">
          {/* Curriculum Pills */}
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                onChangeCurriculumFilter('all');
                setPage(1);
              }}
              className={`px-3 py-1.5 rounded-xl text-[12px] font-bold transition-all border ${
                curriculumFilter === 'all'
                  ? 'bg-slate-900 text-white border-slate-900 shadow-sm'
                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
              }`}
            >
              All Curricula ({papers.length})
            </button>
            {CURRICULUM_ENGINES.map((eng) => {
              const active = curriculumFilter === eng.id;
              return (
                <button
                  key={eng.id}
                  type="button"
                  onClick={() => {
                    onChangeCurriculumFilter(eng.id);
                    setPage(1);
                  }}
                  style={
                    active
                      ? { backgroundColor: eng.color, borderColor: eng.color, color: '#fff' }
                      : { backgroundColor: '#ffffff', borderColor: '#e2e8f0', color: '#475569' }
                  }
                  className="px-3 py-1.5 rounded-xl text-[12px] font-bold transition-all border shadow-xs flex items-center gap-1.5 hover:opacity-95"
                >
                  <span
                    className="w-2 h-2 rounded-full"
                    style={{ backgroundColor: active ? '#ffffff' : eng.color }}
                  />
                  <span>{eng.shortLabel}</span>
                  <span
                    className={`px-1.5 py-0.2 rounded-md text-[10px] font-extrabold ${
                      active ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {countsByCurriculum[eng.id]}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Right Controls: Grid/Cards + Columns + Page Size */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Page size selector (15 default) */}
            <div className="flex items-center gap-1.5 bg-white border border-slate-200 rounded-xl px-2.5 py-1.5 text-[12px] font-semibold text-slate-700">
              <span className="text-slate-400 text-[11px] font-bold uppercase tracking-wider">Rows:</span>
              <select
                value={perPage}
                onChange={(e) => {
                  setPerPage(Number(e.target.value));
                  setPage(1);
                }}
                className="bg-transparent font-bold text-slate-800 outline-none cursor-pointer"
              >
                <option value={10}>10</option>
                <option value={15}>15 (Default)</option>
                <option value={30}>30</option>
                <option value={0}>All</option>
              </select>
            </div>

            {/* Show/Hide Columns Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setColMenuOpen((v) => !v)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-[12px] font-bold text-slate-700 shadow-xs"
              >
                <FiSliders className="w-3.5 h-3.5 text-indigo-600" />
                <span>Columns ({activeColCount}/{COLUMN_DEFS.length})</span>
              </button>
              {colMenuOpen && (
                <>
                  <div
                    className="fixed inset-0 z-20"
                    onClick={() => setColMenuOpen(false)}
                  />
                  <div className="absolute right-0 mt-1.5 w-56 rounded-2xl border border-slate-200 bg-white shadow-xl z-30 p-2 space-y-1">
                    <div className="px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                      Visible DataGrid Columns
                    </div>
                    {COLUMN_DEFS.map((col) => (
                      <button
                        key={col.key}
                        type="button"
                        onClick={() => toggleCol(col.key)}
                        className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-xl text-[12px] font-semibold hover:bg-slate-50 text-slate-700"
                      >
                        <span>{col.label}</span>
                        <span
                          className={`w-4 h-4 rounded-md flex items-center justify-center border ${
                            visibleCols[col.key]
                              ? 'bg-indigo-600 border-indigo-600 text-white'
                              : 'border-slate-300 bg-white'
                          }`}
                        >
                          {visibleCols[col.key] && <FiCheck className="w-3 h-3" />}
                        </span>
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>

            {/* Grid vs Cards View Toggle */}
            <div className="inline-flex rounded-xl border border-slate-200 bg-white p-0.5 shadow-xs">
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[12px] font-bold transition-all ${
                  viewMode === 'grid'
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'text-slate-600 hover:bg-slate-50'
                }`}
              >
                <FiLayers className="w-3.5 h-3.5" />
                <span>Grid</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('cards')}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[12px] font-bold transition-all ${
                  viewMode === 'cards'
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'text-slate-600 hover:bg-slate-50'
                }`}
              >
                <FiGrid className="w-3.5 h-3.5" />
                <span>Cards</span>
              </button>
            </div>
          </div>
        </div>

        {/* Row 2: Search Input + Subject + Status Filter */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5 items-center">
          <div className="md:col-span-6 relative">
            <FiSearch className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                onChangeSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search paper title, code (e.g. 101/1), subject, KICD strand, CBC or 8-4-4..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 bg-white text-[13px] text-slate-800 placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 outline-none"
            />
          </div>

          <div className="md:col-span-3">
            <select
              value={subjectFilter}
              onChange={(e) => {
                onChangeSubjectFilter(e.target.value);
                setPage(1);
              }}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-[12.5px] font-semibold text-slate-700 outline-none focus:border-blue-500"
            >
              <option value="all">All Subjects / Learning Areas</option>
              {subjects.map((s) => (
                <option key={s.id} value={String(s.id)}>
                  {s.subject_name}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3 flex items-center gap-2">
            <select
              value={statusFilter}
              onChange={(e) => {
                onChangeStatusFilter(e.target.value);
                setPage(1);
              }}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-[12.5px] font-semibold text-slate-700 outline-none focus:border-blue-500"
            >
              <option value="all">All Statuses</option>
              <option value="Published">Published Ready</option>
              <option value="Draft">Drafts Only</option>
            </select>
            <span className="shrink-0 px-2.5 py-1.5 rounded-xl bg-blue-50 text-blue-700 border border-blue-200/80 text-[11px] font-extrabold">
              {filtered.length} papers
            </span>
          </div>
        </div>
      </div>

      {/* Bulk Action Strip (appears when >= 1 checkbox ticked) */}
      {selectedIds.length > 0 && (
        <div className="px-4 py-2.5 bg-indigo-50/90 border-b border-indigo-200/70 flex flex-wrap items-center justify-between gap-2">
          <div className="text-[12.5px] font-bold text-indigo-900">
            {selectedIds.length} exam paper{selectedIds.length > 1 ? 's' : ''} selected
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                onBulkAction(selectedIds, 'publish');
                setSelectedIds([]);
              }}
              className="px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11.5px] font-bold inline-flex items-center gap-1"
            >
              <FiCheckCircle className="w-3.5 h-3.5" />
              Publish Selected
            </button>
            <button
              type="button"
              onClick={() => {
                onBulkAction(selectedIds, 'draft');
                setSelectedIds([]);
              }}
              className="px-3 py-1 rounded-lg bg-amber-500 hover:bg-amber-600 text-white text-[11.5px] font-bold"
            >
              Set as Draft
            </button>
            <button
              type="button"
              onClick={() => {
                onBulkAction(selectedIds, 'delete');
                setSelectedIds([]);
              }}
              className="px-3 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-[11.5px] font-bold inline-flex items-center gap-1"
            >
              <FiTrash2 className="w-3.5 h-3.5" />
              Delete Selected
            </button>
            <button
              type="button"
              onClick={() => setSelectedIds([])}
              className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-slate-600 text-[11.5px] font-semibold hover:bg-slate-50"
            >
              Clear
            </button>
          </div>
        </div>
      )}

      {/* Empty State */}
      {filtered.length === 0 ? (
        <div className="py-16 px-6 text-center bg-gradient-to-b from-white to-slate-50/60">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-gradient-to-br from-blue-50 to-indigo-100 border border-blue-200/70 flex items-center justify-center text-blue-600 mb-3">
            <FiFileText className="w-6 h-6" />
          </div>
          <h3 className="text-[15px] font-extrabold text-slate-800">
            No exam papers match your current filters
          </h3>
          <p className="text-[12.5px] text-slate-500 max-w-md mx-auto mt-1 mb-4">
            Create an intelligent 8-4-4 KCSE, CBC Primary, CBC JSS, or CBC Senior School paper using Question Bank Auto-Select or our AI Examiner Synthesizer.
          </p>
          <button
            type="button"
            onClick={onOpenNewPaper}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 text-white text-[12.5px] font-bold shadow-sm hover:opacity-95"
          >
            <FiPlus className="w-4 h-4" />
            Generate First Exam Paper
          </button>
        </div>
      ) : viewMode === 'grid' ? (
        /* Ultra Clean Tabular DataGrid */
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-gradient-to-r from-slate-50 via-blue-50/50 to-indigo-50/40 border-b border-slate-200/90 text-[11px] font-extrabold uppercase tracking-wider text-slate-600">
                <th className="py-3 pl-4 pr-2 w-10">
                  <input
                    type="checkbox"
                    checked={allOnPageSelected}
                    onChange={toggleSelectAllOnPage}
                    className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                  />
                </th>
                <th className="py-3 px-2 w-10 text-slate-400">#</th>
                {visibleCols.title && <th className="py-3 px-3 min-w-[230px]">Paper Title & Blueprint</th>}
                {visibleCols.curriculum && <th className="py-3 px-3 min-w-[130px]">Curriculum</th>}
                {visibleCols.subject && <th className="py-3 px-3 min-w-[140px]">Subject / Area</th>}
                {visibleCols.form && <th className="py-3 px-3 min-w-[115px]">Class / Term</th>}
                {visibleCols.questions && <th className="py-3 px-3 text-center">Items</th>}
                {visibleCols.marks && <th className="py-3 px-3 text-center">Marks</th>}
                {visibleCols.duration && <th className="py-3 px-3 text-center">Duration</th>}
                {visibleCols.mode && <th className="py-3 px-3">Mode</th>}
                {visibleCols.status && <th className="py-3 px-3 text-center">Status</th>}
                <th className="py-3 pr-4 pl-3 text-right min-w-[250px]">Quick Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-[12.5px]">
              {pagedRows.map((p, idx) => {
                const curr = getPaperCurriculum(p, forms);
                const eng = getEngineMeta(curr);
                const qCount = getQuestionCount(p);
                const subName = subjectMap.get(p.subject_id) || 'Unassigned';
                const frmName = p.form_id ? formMap.get(p.form_id) || 'All Forms' : 'All Forms';
                const trmName = p.term_id ? termMap.get(p.term_id) || '' : '';
                const exTypeName = p.exam_type_id ? examTypeMap.get(p.exam_type_id) || '' : '';
                const isSelected = selectedIds.includes(p.id);
                const rowNum = (safePage - 1) * (perPage || filtered.length) + idx + 1;
                const isAi = p.paper_type === 'ai_generated' || p.paper_type === 'ai_synthesized';
                const isCbc = curr !== '8-4-4';
                const isPublished = p.status === 'Published';

                return (
                  <tr
                    key={p.id}
                    className={`transition-colors ${
                      isSelected
                        ? 'bg-blue-50/70'
                        : idx % 2 === 0
                        ? 'bg-white hover:bg-blue-50/35'
                        : 'bg-slate-50/40 hover:bg-blue-50/35'
                    }`}
                  >
                    <td className="py-2.5 pl-4 pr-2 align-middle">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => toggleOne(p.id)}
                        className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                      />
                    </td>
                    <td className="py-2.5 px-2 text-[11px] font-bold text-slate-400 align-middle">
                      {rowNum}
                    </td>

                    {visibleCols.title && (
                      <td className="py-2.5 px-3 align-middle">
                        <div className="flex items-start gap-2.5">
                          <div
                            className="w-8 h-8 rounded-xl shrink-0 flex items-center justify-center border text-[11px] font-extrabold mt-0.5"
                            style={{
                              backgroundColor: eng.bg,
                              color: eng.color,
                              borderColor: `${eng.color}30`,
                            }}
                          >
                            {isAi ? <FiCpu className="w-4 h-4" /> : <FiFileText className="w-4 h-4" />}
                          </div>
                          <div className="min-w-0">
                            <button
                              type="button"
                              onClick={() => onPreview(p)}
                              className="text-left font-bold text-slate-800 hover:text-blue-700 leading-snug line-clamp-1"
                            >
                              {p.paper_title}
                            </button>
                            <div className="flex flex-wrap items-center gap-1.5 mt-0.5 text-[11px] text-slate-500">
                              {p.paper_content?.paper_code && (
                                <span className="px-1.5 py-0.2 rounded bg-slate-100 text-slate-700 font-bold text-[10px]">
                                  Code: {p.paper_content.paper_code}
                                </span>
                              )}
                              {exTypeName && (
                                <span className="text-slate-500 font-medium">{exTypeName}</span>
                              )}
                              {p.paper_content?.kicd_strand && (
                                <span className="text-emerald-700 font-semibold truncate max-w-[180px]">
                                  Strand: {p.paper_content.kicd_strand}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </td>
                    )}

                    {visibleCols.curriculum && (
                      <td className="py-2.5 px-3 align-middle">
                        <span
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-extrabold border"
                          style={{
                            backgroundColor: eng.bg,
                            color: eng.color,
                            borderColor: `${eng.color}33`,
                          }}
                        >
                          <span
                            className="w-1.5 h-1.5 rounded-full"
                            style={{ backgroundColor: eng.color }}
                          />
                          {eng.shortLabel}
                        </span>
                      </td>
                    )}

                    {visibleCols.subject && (
                      <td className="py-2.5 px-3 align-middle">
                        <div className="font-semibold text-slate-800">{subName}</div>
                        {p.paper_content?.cbc_pathway && (
                          <div className="text-[10.5px] text-violet-700 font-medium truncate max-w-[160px]">
                            {p.paper_content.cbc_pathway.split('(')[0].trim()}
                          </div>
                        )}
                      </td>
                    )}

                    {visibleCols.form && (
                      <td className="py-2.5 px-3 align-middle">
                        <div className="font-bold text-slate-700">{frmName}</div>
                        {trmName && <div className="text-[11px] text-slate-400">{trmName}</div>}
                      </td>
                    )}

                    {visibleCols.questions && (
                      <td className="py-2.5 px-3 text-center align-middle">
                        <span className="inline-flex items-center justify-center px-2 py-0.5 rounded-lg bg-slate-100 text-slate-700 font-extrabold text-[11.5px]">
                          {qCount} Qs
                        </span>
                      </td>
                    )}

                    {visibleCols.marks && (
                      <td className="py-2.5 px-3 text-center align-middle">
                        <span className="inline-flex items-center justify-center px-2.5 py-0.5 rounded-lg bg-blue-50 text-blue-700 border border-blue-200/70 font-extrabold text-[12px]">
                          {p.total_marks}
                        </span>
                      </td>
                    )}

                    {visibleCols.duration && (
                      <td className="py-2.5 px-3 text-center align-middle text-slate-600 font-semibold">
                        <span className="inline-flex items-center gap-1">
                          <FiClock className="w-3 h-3 text-slate-400" />
                          {p.duration_minutes}m
                        </span>
                      </td>
                    )}

                    {visibleCols.mode && (
                      <td className="py-2.5 px-3 align-middle">
                        <span className="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200/60">
                          {p.paper_type === 'ai_generated' || p.paper_type === 'ai_synthesized'
                            ? 'AI Synthesized'
                            : p.paper_type === 'manual'
                            ? 'Manual Craft'
                            : 'Bank Blueprint'}
                        </span>
                      </td>
                    )}

                    {visibleCols.status && (
                      <td className="py-2.5 px-3 text-center align-middle">
                        <button
                          type="button"
                          onClick={() => onToggleStatus(p)}
                          title="Click to toggle Published / Draft"
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-extrabold border transition-all ${
                            isPublished
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                              : 'bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100'
                          }`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              isPublished ? 'bg-emerald-500' : 'bg-amber-500'
                            }`}
                          />
                          {p.status || 'Draft'}
                        </button>
                      </td>
                    )}

                    {/* Quick Actions */}
                    <td className="py-2.5 pr-4 pl-3 align-middle">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => onPreview(p)}
                          title="Inspect Exam Paper"
                          className="p-1.5 rounded-lg bg-slate-100 hover:bg-blue-100 text-slate-600 hover:text-blue-700 transition-colors"
                        >
                          <FiEye className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onPrintVariant(p, 'student_paper')}
                          title="Print Official Student Exam Paper"
                          className="p-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-600 border border-blue-200/60 transition-colors"
                        >
                          <FiPrinter className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onPrintVariant(p, 'marking_scheme')}
                          title="Print Official Marking Scheme"
                          className="p-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-700 border border-amber-200/60 transition-colors"
                        >
                          <FiFileText className="w-3.5 h-3.5" />
                        </button>
                        {isCbc && (
                          <button
                            type="button"
                            onClick={() => onPrintVariant(p, 'cbc_rubric')}
                            title="Print CBC KICD EE/ME/AE/BE Rubric Matrix"
                            className="p-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200/60 transition-colors"
                          >
                            <FiAward className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onExportSpec(p)}
                          title="Export Excel Table of Specifications (.xlsx)"
                          className="p-1.5 rounded-lg bg-teal-50 hover:bg-teal-100 text-teal-700 border border-teal-200/60 transition-colors"
                        >
                          <FiDownload className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onEdit(p)}
                          title="Edit Paper Blueprint & Questions"
                          className="p-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200/60 transition-colors"
                        >
                          <FiEdit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onClone(p)}
                          title="Clone Paper as New Draft"
                          className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 transition-colors"
                        >
                          <FiCopy className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDelete(p)}
                          title="Delete Exam Paper"
                          className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200/60 transition-colors"
                        >
                          <FiTrash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        /* Premium Cards Grid View */
        <div className="p-4 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5 bg-slate-50/40">
          {pagedRows.map((p) => {
            const curr = getPaperCurriculum(p, forms);
            const eng = getEngineMeta(curr);
            const qCount = getQuestionCount(p);
            const subName = subjectMap.get(p.subject_id) || 'Unassigned';
            const frmName = p.form_id ? formMap.get(p.form_id) || 'All Forms' : 'All Forms';
            const isCbc = curr !== '8-4-4';
            const isPublished = p.status === 'Published';

            return (
              <div
                key={p.id}
                className="rounded-2xl border border-slate-200/80 bg-white shadow-xs hover:shadow-md transition-all overflow-hidden flex flex-col justify-between"
              >
                <div>
                  {/* Curriculum Top Accent Bar */}
                  <div className="h-1.5 w-full" style={{ backgroundColor: eng.color }} />
                  <div className="p-4 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <span
                        className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg text-[10.5px] font-extrabold border"
                        style={{
                          backgroundColor: eng.bg,
                          color: eng.color,
                          borderColor: `${eng.color}30`,
                        }}
                      >
                        {eng.badge} · {eng.shortLabel}
                      </span>
                      <button
                        type="button"
                        onClick={() => onToggleStatus(p)}
                        className={`px-2 py-0.5 rounded-full text-[10.5px] font-extrabold border ${
                          isPublished
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : 'bg-amber-50 text-amber-700 border-amber-200'
                        }`}
                      >
                        {p.status || 'Draft'}
                      </button>
                    </div>

                    <div>
                      <button
                        type="button"
                        onClick={() => onPreview(p)}
                        className="text-left text-[14px] font-extrabold text-slate-900 hover:text-blue-700 line-clamp-2 leading-snug"
                      >
                        {p.paper_title}
                      </button>
                      <p className="text-[12px] text-slate-500 mt-1 font-medium">
                        {subName} · {frmName}
                        {p.paper_content?.paper_code ? ` · ${p.paper_content.paper_code}` : ''}
                      </p>
                    </div>

                    {p.paper_content?.kicd_strand && (
                      <div className="px-2.5 py-1.5 rounded-xl bg-emerald-50/70 border border-emerald-200/70 text-[11px] font-semibold text-emerald-800">
                        KICD Strand: {p.paper_content.kicd_strand}
                      </div>
                    )}

                    <div className="grid grid-cols-3 gap-2 pt-1">
                      <div className="rounded-xl bg-slate-50 border border-slate-200/70 p-2 text-center">
                        <div className="text-[10px] font-bold uppercase text-slate-400">Questions</div>
                        <div className="text-[13px] font-extrabold text-slate-800">{qCount}</div>
                      </div>
                      <div className="rounded-xl bg-blue-50/70 border border-blue-200/60 p-2 text-center">
                        <div className="text-[10px] font-bold uppercase text-blue-500">Total Marks</div>
                        <div className="text-[13px] font-extrabold text-blue-700">{p.total_marks}</div>
                      </div>
                      <div className="rounded-xl bg-indigo-50/70 border border-indigo-200/60 p-2 text-center">
                        <div className="text-[10px] font-bold uppercase text-indigo-500">Duration</div>
                        <div className="text-[13px] font-extrabold text-indigo-700">{p.duration_minutes}m</div>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="px-4 py-2.5 bg-slate-50/80 border-t border-slate-200/70 flex items-center justify-between gap-1.5">
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onPrintVariant(p, 'student_paper')}
                      className="px-2 py-1 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-[11px] font-bold inline-flex items-center gap-1"
                    >
                      <FiPrinter className="w-3 h-3" />
                      Print
                    </button>
                    <button
                      type="button"
                      onClick={() => onPrintVariant(p, 'marking_scheme')}
                      className="px-2 py-1 rounded-lg bg-amber-100 hover:bg-amber-200 text-amber-800 text-[11px] font-bold"
                    >
                      Scheme
                    </button>
                    {isCbc && (
                      <button
                        type="button"
                        onClick={() => onPrintVariant(p, 'cbc_rubric')}
                        className="px-2 py-1 rounded-lg bg-emerald-100 hover:bg-emerald-200 text-emerald-800 text-[11px] font-bold"
                      >
                        Rubric
                      </button>
                    )}
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onExportSpec(p)}
                      title="Excel Spec Sheet"
                      className="p-1.5 rounded-lg bg-white border border-slate-200 text-teal-700 hover:bg-teal-50"
                    >
                      <FiDownload className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onEdit(p)}
                      title="Edit"
                      className="p-1.5 rounded-lg bg-white border border-slate-200 text-indigo-700 hover:bg-indigo-50"
                    >
                      <FiEdit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onClone(p)}
                      title="Clone"
                      className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-600 hover:bg-slate-100"
                    >
                      <FiCopy className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete(p)}
                      title="Delete"
                      className="p-1.5 rounded-lg bg-white border border-slate-200 text-rose-600 hover:bg-rose-50"
                    >
                      <FiTrash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Pagination Footer (15 records per page default) */}
      <div className="px-4 py-3 border-t border-slate-200/80 bg-slate-50/70 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 text-[12px]">
        <div className="text-slate-600 font-semibold">
          {filtered.length === 0 ? (
            '0 records'
          ) : perPage <= 0 ? (
            <>
              Showing all <span className="font-extrabold text-slate-900">{filtered.length}</span> exam papers
            </>
          ) : (
            <>
              Showing{' '}
              <span className="font-extrabold text-slate-900">
                {(safePage - 1) * perPage + 1}–{Math.min(safePage * perPage, filtered.length)}
              </span>{' '}
              of <span className="font-extrabold text-slate-900">{filtered.length}</span> exam papers
            </>
          )}
        </div>

        {perPage > 0 && totalPages > 1 && (
          <div className="flex items-center gap-1">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-slate-200 bg-white text-slate-700 font-bold disabled:opacity-40 hover:bg-slate-50"
            >
              <FiChevronLeft className="w-3.5 h-3.5" />
              Prev
            </button>

            {Array.from({ length: totalPages }, (_, i) => i + 1)
              .filter((n) => n === 1 || n === totalPages || Math.abs(n - safePage) <= 1)
              .map((n, i, arr) => {
                const prev = arr[i - 1];
                return (
                  <React.Fragment key={n}>
                    {prev && n - prev > 1 && (
                      <span className="px-1.5 text-slate-400 font-bold">…</span>
                    )}
                    <button
                      type="button"
                      onClick={() => setPage(n)}
                      className={`w-8 h-8 rounded-xl text-[12px] font-extrabold border transition-all ${
                        safePage === n
                          ? 'bg-blue-600 border-blue-600 text-white shadow-xs'
                          : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {n}
                    </button>
                  </React.Fragment>
                );
              })}

            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-slate-200 bg-white text-slate-700 font-bold disabled:opacity-40 hover:bg-slate-50"
            >
              Next
              <FiChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
