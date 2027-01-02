'use client';

import React from 'react';
import Link from 'next/link';
import {
  FiDownload,
  FiUpload,
  FiPrinter,
  FiLock,
  FiUnlock,
  FiRefreshCw,
  FiEye,
  FiEyeOff,
  FiBarChart2,
  FiChevronDown,
  FiChevronUp,
  FiEdit3,
  FiAward,
  FiGrid,
  FiFileText,
  FiCheckCircle,
  FiTrendingUp,
  FiUserCheck,
  FiX,
  FiExternalLink,
  FiSliders,
} from 'react-icons/fi';

export const MARKS_GRADE_COLORS: Record<string, string> = {
  A: '#059669',
  'A-': '#10b981',
  'B+': '#0891b2',
  B: '#2563eb',
  'B-': '#4f46e5',
  'C+': '#7c3aed',
  C: '#9333ea',
  'C-': '#d97706',
  'D+': '#ea580c',
  D: '#dc2626',
  'D-': '#b91c1c',
  E: '#991b1b',
};

export const MARKS_GRADE_BG: Record<string, string> = {
  A: '#dcfce7',
  'A-': '#ecfdf5',
  'B+': '#e0f2fe',
  B: '#dbeafe',
  'B-': '#e0e7ff',
  'C+': '#ede9fe',
  C: '#f3e8ff',
  'C-': '#fef3c7',
  'D+': '#ffedd5',
  D: '#fee2e2',
  'D-': '#ffe4e6',
  E: '#fef2f2',
};

export function MarksCanopyHeader({
  schoolDetails,
  isReady,
  subjectInfo,
  formInfo,
  streamInfo,
  termInfo,
  selExamType,
  teacherName,
  locked,
  dbLocked,
  isSuperUser,
  enteredCount,
  totalCount,
  completionPct,
  showCoverageMetrics,
  onToggleCoverageMetrics,
  showAnalytics,
  onToggleAnalytics,
  showCards,
  onToggleCards,
  showDatagrid,
  onToggleDatagrid,
  onExportUltraExcel,
  onExportBlankSheet,
  onExportCSV,
  onOpenImport,
  onPrintSheet,
  onToggleLock,
  onRefresh,
  loading,
}: {
  schoolDetails: any;
  isReady: boolean;
  subjectInfo?: any;
  formInfo?: any;
  streamInfo?: any;
  termInfo?: any;
  selExamType: string;
  teacherName: string;
  locked: boolean;
  dbLocked: boolean;
  isSuperUser: boolean;
  enteredCount: number;
  totalCount: number;
  completionPct: number;
  showCoverageMetrics: boolean;
  onToggleCoverageMetrics: () => void;
  showAnalytics: boolean;
  onToggleAnalytics: () => void;
  showCards: boolean;
  onToggleCards: () => void;
  showDatagrid: boolean;
  onToggleDatagrid: () => void;
  onExportUltraExcel: () => void;
  onExportBlankSheet: () => void;
  onExportCSV: () => void;
  onOpenImport: () => void;
  onPrintSheet: () => void;
  onToggleLock: () => void;
  onRefresh: () => void;
  loading: boolean;
}) {
  return (
    <div className="relative overflow-hidden rounded-[20px] bg-white border border-blue-200/85 shadow-[0_8px_28px_-8px_rgba(12,45,107,0.16)] -mt-2">
      {/* ── 1. Flush Undulating Canopy Crown ── */}
      <div className="relative h-8 w-full overflow-hidden">
        <svg className="absolute inset-0 w-full h-full" viewBox="0 0 1440 44" preserveAspectRatio="none">
          <defs>
            <linearGradient id="marksCanopyGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#059669" />
              <stop offset="22%" stopColor="#047857" />
              <stop offset="48%" stopColor="#071e4e" />
              <stop offset="76%" stopColor="#1d4ed8" />
              <stop offset="100%" stopColor="#10b981" />
            </linearGradient>
            <linearGradient id="marksCanopyHi" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#34d399" stopOpacity="0.45" />
              <stop offset="50%" stopColor="#60a5fa" stopOpacity="0.35" />
              <stop offset="100%" stopColor="#a7f3d0" stopOpacity="0.4" />
            </linearGradient>
          </defs>
          <path d="M0,0 L1440,0 L1440,26 C1220,42 980,14 720,28 C460,42 220,16 0,32 Z" fill="url(#marksCanopyGrad)" />
          <path d="M0,0 L1440,0 L1440,14 C1180,26 900,8 620,19 C340,30 160,10 0,20 Z" fill="url(#marksCanopyHi)" />
        </svg>

        <div className="relative z-10 h-full px-3.5 sm:px-4 flex items-center justify-between text-white">
          <div className="flex items-center gap-2 min-w-0">
            <span className="inline-flex items-center gap-1.5 text-[10px] font-black tracking-wider uppercase">
              <span className="w-2 h-2 rounded-full bg-emerald-300 animate-pulse" />
              8-4-4 KNEC Marks Studio
            </span>
            <span className="hidden sm:inline text-white/45 text-xs">|</span>
            <span className="hidden sm:inline text-[10px] font-bold text-emerald-100 truncate">
              {schoolDetails?.school_name || 'APSIMS School'}
              {schoolDetails?.registration_number ? ` · MoE ${schoolDetails.registration_number}` : ''}
              {schoolDetails?.knec_code ? ` · KNEC ${schoolDetails.knec_code}` : ''}
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {isReady && (
              <span className="px-2 py-0.5 rounded-full bg-white/15 border border-white/25 text-[9.5px] font-black">
                {enteredCount}/{totalCount} CAPTURED ({completionPct}%)
              </span>
            )}
            <span className="hidden md:inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-400/25 border border-emerald-200/40 text-emerald-50 text-[9.5px] font-black">
              <FiUserCheck size={10} /> {teacherName}
            </span>
            {locked && (
              <span className="px-2 py-0.5 rounded-full bg-rose-500/85 border border-rose-300 text-white text-[9.5px] font-black">
                LOCKED
              </span>
            )}
          </div>
        </div>
      </div>

      {/* ── 2. Clean Pearl Executive Toolbar (Zero dead space, crisp font scale) ── */}
      <div
        className="px-3.5 sm:px-4 py-2.5 flex flex-col xl:flex-row xl:items-center xl:justify-between gap-2.5"
        style={{ background: 'linear-gradient(180deg, #ffffff 0%, #f5f9ff 100%)' }}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <div
            className="w-10 h-10 rounded-xl shrink-0 flex items-center justify-center text-white shadow-sm"
            style={{ background: 'linear-gradient(135deg, #071e4e 0%, #1d4ed8 60%, #059669 100%)' }}
          >
            <FiEdit3 size={18} />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <h1 className="text-[14px] sm:text-[15px] font-black text-slate-900 tracking-tight truncate">
                8-4-4 Marks Entry &amp; KNEC Grading System
              </h1>
              <span className="px-2 py-0.5 rounded-full bg-blue-600 text-white text-[9px] font-black uppercase">
                8-4-4 Form 4 (2027)
              </span>
            </div>
            <p className="text-[11px] text-slate-500 font-medium truncate">
              {isReady && subjectInfo
                ? `${subjectInfo.subject_name} (${subjectInfo.subject_code || 'KNEC'}) • ${formInfo?.form_name || ''}${streamInfo ? ` (${streamInfo.stream_name})` : ''} • ${termInfo?.term_name || ''} • ${selExamType}`
                : 'Select 8-4-4 Form, Stream, Subject & Term below to capture marks'}
            </p>
          </div>
        </div>

        {/* Action Strip */}
        <div className="flex flex-wrap items-center gap-1.5">
          {isReady && (
            <>
              <button
                type="button"
                onClick={onExportUltraExcel}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-extrabold shadow-xs cursor-pointer"
                title="Download 3-Sheet Master Workbook (Register + Blank Sheet + Analytics)"
              >
                <FiDownload size={12} /> 3-Sheet Excel
              </button>
              <button
                type="button"
                onClick={onExportBlankSheet}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-950 border border-amber-300 text-[11px] font-extrabold cursor-pointer"
                title="Download Blank Printable Raw Entry Sheet (.xlsx)"
              >
                <FiDownload size={12} /> Blank Sheet
              </button>
              <button
                type="button"
                onClick={onExportCSV}
                className="inline-flex items-center gap-1 px-2 py-1.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-[11px] font-bold cursor-pointer"
              >
                CSV
              </button>
              <button
                type="button"
                onClick={onOpenImport}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-blue-50 hover:bg-blue-100 border border-blue-200 text-blue-800 text-[11px] font-bold cursor-pointer"
              >
                <FiUpload size={12} /> Import
              </button>
              <button
                type="button"
                onClick={onPrintSheet}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 text-indigo-800 text-[11px] font-bold cursor-pointer"
              >
                <FiPrinter size={12} /> Print
              </button>
            </>
          )}

          {isSuperUser ? (
            <button
              type="button"
              onClick={onToggleLock}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] font-bold border cursor-pointer ${
                locked ? 'bg-rose-100 text-rose-800 border-rose-300' : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
            >
              {locked ? <><FiLock size={11} /> Unlock</> : <><FiUnlock size={11} /> Lock</>}
            </button>
          ) : dbLocked ? (
            <span className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] font-bold bg-rose-100 text-rose-800 border border-rose-300">
              <FiLock size={11} /> Read Only
            </span>
          ) : null}

          <button
            type="button"
            onClick={onToggleCoverageMetrics}
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] font-bold border cursor-pointer ${
              showCoverageMetrics ? 'bg-blue-600 text-white border-blue-700' : 'bg-blue-50 text-blue-800 border-blue-200'
            }`}
          >
            <span>Form Metrics</span>
            {showCoverageMetrics ? <FiChevronUp size={12} /> : <FiChevronDown size={12} />}
          </button>

          <button
            type="button"
            onClick={onToggleAnalytics}
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] font-bold border cursor-pointer ${
              showAnalytics ? 'bg-purple-600 text-white border-purple-700' : 'bg-purple-50 text-purple-800 border-purple-200'
            }`}
          >
            <FiBarChart2 size={12} /> Charts
          </button>

          <button
            type="button"
            onClick={onToggleCards}
            className={`inline-flex items-center gap-1 px-2 py-1.5 rounded-xl text-[11px] font-bold border cursor-pointer ${
              showCards ? 'bg-sky-50 text-sky-900 border-sky-200' : 'bg-white text-slate-600 border-slate-200'
            }`}
            title="Show/Hide KPI cards so DataGrid moves up"
          >
            {showCards ? <FiEye size={12} /> : <FiEyeOff size={12} />} KPIs
          </button>

          <button
            type="button"
            onClick={onToggleDatagrid}
            className={`inline-flex items-center gap-1 px-2 py-1.5 rounded-xl text-[11px] font-bold border cursor-pointer ${
              showDatagrid ? 'bg-emerald-50 text-emerald-900 border-emerald-200' : 'bg-white text-slate-600 border-slate-200'
            }`}
            title="Show/Hide Marks Entry DataGrid"
          >
            {showDatagrid ? <FiEye size={12} /> : <FiEyeOff size={12} />} Grid
          </button>

          <button
            type="button"
            onClick={onRefresh}
            disabled={loading}
            className="p-1.5 rounded-xl bg-white hover:bg-blue-50 text-slate-600 hover:text-blue-700 border border-slate-200 cursor-pointer"
            title="Refresh Live Database"
          >
            <FiRefreshCw size={13} className={loading ? 'animate-spin' : ''} />
          </button>
        </div>
      </div>

      {/* ── 3. Exam Suite Quick Navigation Ribbon ── */}
      <div className="px-3.5 sm:px-4 py-1.5 bg-slate-50/90 border-t border-slate-100 flex items-center gap-1.5 overflow-x-auto">
        <span className="text-[9.5px] font-black uppercase tracking-wider text-slate-400 mr-1 shrink-0">Exam Suite:</span>
        {[
          { href: '/dashboard/exams/broadsheet', label: 'Ultra Broadsheet', icon: FiGrid, cls: 'text-blue-700 bg-blue-50 border-blue-200' },
          { href: '/dashboard/exams/cbc-marks', label: 'CBC & JSS Marks', icon: FiCheckCircle, cls: 'text-emerald-700 bg-emerald-50 border-emerald-200' },
          { href: '/dashboard/exams/merit-list', label: 'Merit List', icon: FiAward, cls: 'text-amber-700 bg-amber-50 border-amber-200' },
          { href: '/dashboard/exams/report-cards', label: 'Report Cards', icon: FiFileText, cls: 'text-indigo-700 bg-indigo-50 border-indigo-200' },
          { href: '/dashboard/exams/paper-generator', label: 'Paper Generator', icon: FiSliders, cls: 'text-purple-700 bg-purple-50 border-purple-200' },
          { href: '/dashboard/exams/analysis', label: '12-Tab Analysis', icon: FiBarChart2, cls: 'text-cyan-700 bg-cyan-50 border-cyan-200' },
        ].map((nav) => (
          <Link
            key={nav.href}
            href={nav.href}
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10.5px] font-bold border shrink-0 hover:shadow-2xs transition-all ${nav.cls}`}
          >
            <nav.icon size={11} />
            {nav.label}
          </Link>
        ))}
      </div>
    </div>
  );
}

/** Student Cross-Subject Marks Dossier Modal (safely below navbar) */
export function StudentSubjectDossierModal({
  student,
  formName,
  termName,
  examType,
  subjectMarks,
  onClose,
}: {
  student: any | null;
  formName: string;
  termName: string;
  examType: string;
  subjectMarks: Array<{ subjectName: string; code?: string; score: number | null; grade: string; points: number; enteredBy?: string }>;
  onClose: () => void;
}) {
  if (!student) return null;
  const entered = subjectMarks.filter((s) => s.score !== null);
  const total = entered.reduce((acc, s) => acc + Number(s.score || 0), 0);
  const avg = entered.length ? (total / entered.length).toFixed(1) : '—';
  const pts = entered.reduce((acc, s) => acc + Number(s.points || 0), 0);

  return (
    <div
      className="fixed inset-x-0 bottom-0 top-[70px] sm:top-[78px] z-[65] flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white rounded-3xl w-full max-w-2xl shadow-2xl border border-slate-200 overflow-hidden max-h-[85vh] flex flex-col">
        <div
          className="px-5 py-4 text-white flex items-center justify-between gap-3"
          style={{ background: 'linear-gradient(135deg, #071e4e 0%, #1d4ed8 60%, #059669 100%)' }}
        >
          <div>
            <h2 className="text-base font-black">
              {student.first_name} {student.last_name} — Subject Scorecard
            </h2>
            <p className="text-xs text-blue-100 mt-0.5">
              Adm: {student.admission_no || student.admission_number || '—'} · {formName} · {termName} · {examType}
            </p>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-white cursor-pointer">
            <FiX size={16} />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-4">
          <div className="grid grid-cols-3 gap-2.5">
            <div className="rounded-xl bg-blue-50 border border-blue-200/70 p-3 text-center">
              <div className="text-[10px] font-bold uppercase text-blue-600">Subjects Sat</div>
              <div className="text-lg font-black text-blue-900">{entered.length} / {subjectMarks.length}</div>
            </div>
            <div className="rounded-xl bg-emerald-50 border border-emerald-200/70 p-3 text-center">
              <div className="text-[10px] font-bold uppercase text-emerald-700">Mean Average</div>
              <div className="text-lg font-black text-emerald-900">{avg === '—' ? '—' : `${avg}%`}</div>
            </div>
            <div className="rounded-xl bg-indigo-50 border border-indigo-200/70 p-3 text-center">
              <div className="text-[10px] font-bold uppercase text-indigo-700">Total Points</div>
              <div className="text-lg font-black text-indigo-900">{pts}</div>
            </div>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-slate-200">
            <table className="w-full text-xs text-left">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[10.5px] font-black uppercase text-slate-500">
                  <th className="py-2.5 px-3">8-4-4 Subject</th>
                  <th className="py-2.5 px-3 text-center">Score</th>
                  <th className="py-2.5 px-3 text-center">Grade</th>
                  <th className="py-2.5 px-3 text-center">Pts</th>
                  <th className="py-2.5 px-3">Entered By</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {subjectMarks.map((sm) => (
                  <tr key={sm.subjectName} className="hover:bg-slate-50">
                    <td className="py-2 px-3 font-bold text-slate-800">
                      {sm.subjectName} {sm.code ? <span className="text-[10px] text-slate-400 font-mono">({sm.code})</span> : null}
                    </td>
                    <td className="py-2 px-3 text-center font-black text-slate-900">{sm.score !== null ? sm.score : '—'}</td>
                    <td className="py-2 px-3 text-center font-bold">{sm.grade || '—'}</td>
                    <td className="py-2 px-3 text-center font-semibold">{sm.score !== null ? sm.points : '—'}</td>
                    <td className="py-2 px-3 text-slate-500">{sm.enteredBy || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="px-5 py-3 bg-slate-50 border-t border-slate-200 flex justify-between items-center">
          <Link
            href="/dashboard/exams/broadsheet"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-700 hover:underline"
          >
            Open Class Broadsheet <FiExternalLink size={12} />
          </Link>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-xl bg-slate-900 text-white text-xs font-bold cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
