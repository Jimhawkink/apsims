'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  FiSearch,
  FiSliders,
  FiCheck,
  FiLayers,
  FiGrid,
  FiDollarSign,
  FiAlertTriangle,
  FiUsers,
  FiFileText,
  FiShield,
  FiChevronLeft,
  FiChevronRight,
  FiDownload,
  FiExternalLink,
} from 'react-icons/fi';
import {
  fmtKes,
  type AuditTrailRow,
  type ExamPaperBrief,
  type StudentDefaulterRow,
} from './dashboard-types';

type GridSubTab = 'payments' | 'defaulters' | 'students' | 'exams' | 'audit';

export function ExecutiveTabbedDatagrid({
  payments,
  defaulters,
  students,
  forms,
  streams,
  examPapers,
  auditLogs,
  onExportBoardPack,
}: {
  payments: any[];
  defaulters: StudentDefaulterRow[];
  students: any[];
  forms: any[];
  streams: any[];
  examPapers: ExamPaperBrief[];
  auditLogs: AuditTrailRow[];
  onExportBoardPack: () => void;
}) {
  const [subTab, setSubTab] = useState<GridSubTab>('payments');
  const [search, setSearch] = useState('');
  const [formFilter, setFormFilter] = useState('all');
  const [methodFilter, setMethodFilter] = useState('all');
  const [viewMode, setViewMode] = useState<'grid' | 'cards'>('grid');
  const [perPage, setPerPage] = useState<number>(15);
  const [page, setPage] = useState<number>(1);
  const [colMenuOpen, setColMenuOpen] = useState(false);

  const [hiddenCols, setHiddenCols] = useState<Record<string, boolean>>({});

  const studentMap = useMemo(() => {
    const m = new Map<number, any>();
    students.forEach((s) => m.set(s.id, s));
    return m;
  }, [students]);

  const formMap = useMemo(() => {
    const m = new Map<number, string>();
    forms.forEach((f) => m.set(f.id, f.form_name));
    return m;
  }, [forms]);

  const streamMap = useMemo(() => {
    const m = new Map<number, string>();
    streams.forEach((s) => m.set(s.id, s.stream_name));
    return m;
  }, [streams]);

  const activeStudents = useMemo(
    () => students.filter((s) => s.status === 'Active'),
    [students]
  );

  const toggleCol = (k: string) =>
    setHiddenCols((prev) => ({ ...prev, [k]: !prev[k] }));
  const isColVisible = (k: string) => !hiddenCols[k];

  const colDefsForTab = useMemo(() => {
    switch (subTab) {
      case 'payments':
        return [
          { key: 'student', label: 'Student & Adm' },
          { key: 'class', label: 'Class / Form' },
          { key: 'method', label: 'Channel' },
          { key: 'date', label: 'Settlement Date' },
          { key: 'amount', label: 'Amount (KES)' },
        ];
      case 'defaulters':
        return [
          { key: 'student', label: 'Student & Adm' },
          { key: 'class', label: 'Class / Form' },
          { key: 'phone', label: 'Guardian Phone' },
          { key: 'expected', label: 'Expected vs Paid' },
          { key: 'balance', label: 'Arrears Balance' },
        ];
      case 'students':
        return [
          { key: 'student', label: 'Student Name & Adm' },
          { key: 'class', label: 'Form & Stream' },
          { key: 'gender', label: 'Gender' },
          { key: 'phone', label: 'Guardian Contact' },
          { key: 'status', label: 'Status' },
        ];
      case 'exams':
        return [
          { key: 'title', label: 'Paper Title' },
          { key: 'curriculum', label: 'Curriculum Engine' },
          { key: 'subject', label: 'Subject & Form' },
          { key: 'marks', label: 'Marks & Time' },
          { key: 'status', label: 'Status' },
        ];
      case 'audit':
        return [
          { key: 'actor', label: 'Actor / Role' },
          { key: 'action', label: 'Action / Module' },
          { key: 'details', label: 'Event Summary' },
          { key: 'time', label: 'Timestamp' },
        ];
    }
  }, [subTab]);

  // Build filtered rows for the active tab
  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();

    if (subTab === 'payments') {
      return payments.filter((p) => {
        const st = studentMap.get(p.student_id);
        const fId = p.form_id || st?.form_id;
        if (formFilter !== 'all' && String(fId) !== formFilter) return false;
        const m = (p.payment_method || 'Cash').toLowerCase();
        if (methodFilter !== 'all' && !m.includes(methodFilter.toLowerCase())) return false;
        if (q) {
          const name = st ? `${st.first_name} ${st.last_name}`.toLowerCase() : '';
          const adm = (st?.admission_no || st?.admission_number || '').toLowerCase();
          if (!`${name} ${adm} ${m} ${p.amount}`.includes(q)) return false;
        }
        return true;
      });
    }

    if (subTab === 'defaulters') {
      return defaulters.filter((d) => {
        if (formFilter !== 'all' && String(d.formId) !== formFilter) return false;
        if (q) {
          if (!`${d.name} ${d.admNo} ${d.formName} ${d.phone}`.toLowerCase().includes(q)) return false;
        }
        return true;
      });
    }

    if (subTab === 'students') {
      return activeStudents.filter((s) => {
        if (formFilter !== 'all' && String(s.form_id) !== formFilter) return false;
        if (q) {
          const fName = (formMap.get(s.form_id) || '').toLowerCase();
          const adm = (s.admission_no || s.admission_number || '').toLowerCase();
          const hay = `${s.first_name} ${s.last_name} ${adm} ${fName} ${s.guardian_phone || ''}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });
    }

    if (subTab === 'exams') {
      return examPapers.filter((ep) => {
        if (q) {
          const hay = `${ep.paper_title} ${ep.subject_name} ${ep.form_name} ${ep.curriculum}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });
    }

    // audit
    return auditLogs.filter((al) => {
      if (q) {
        const hay = `${al.username || ''} ${al.user_role || ''} ${al.action || ''} ${al.module || ''} ${al.details || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [subTab, search, formFilter, methodFilter, payments, defaulters, activeStudents, examPapers, auditLogs, studentMap, formMap]);

  const totalPages = perPage <= 0 ? 1 : Math.max(1, Math.ceil(filteredRows.length / perPage));
  const safePage = Math.min(page, totalPages);
  const pagedRows = useMemo(() => {
    if (perPage <= 0) return filteredRows;
    const start = (safePage - 1) * perPage;
    return filteredRows.slice(start, start + perPage);
  }, [filteredRows, perPage, safePage]);

  const tabMeta: Array<{
    key: GridSubTab;
    label: string;
    count: number;
    icon: React.ReactNode;
    accent: string;
  }> = [
    { key: 'payments', label: 'Fee Collections', count: payments.length, icon: <FiDollarSign size={13} />, accent: '#059669' },
    { key: 'defaulters', label: 'Arrears Watchlist', count: defaulters.length, icon: <FiAlertTriangle size={13} />, accent: '#d97706' },
    { key: 'students', label: 'Student Registry', count: activeStudents.length, icon: <FiUsers size={13} />, accent: '#2563eb' },
    { key: 'exams', label: 'Exam Papers', count: examPapers.length, icon: <FiFileText size={13} />, accent: '#4f46e5' },
    { key: 'audit', label: 'Security Audit Trail', count: auditLogs.length, icon: <FiShield size={13} />, accent: '#dc2626' },
  ];

  return (
    <section className="rounded-2xl border border-slate-200/85 bg-white shadow-[0_6px_26px_rgba(15,23,42,0.05)] overflow-hidden">
      {/* Header & Switcher */}
      <div className="p-3.5 sm:p-4 border-b border-slate-200/80 bg-gradient-to-r from-slate-50/90 via-blue-50/40 to-emerald-50/35 space-y-3">
        <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-2.5">
          {/* Sub-Tabs */}
          <div className="flex flex-wrap items-center gap-1.5">
            {tabMeta.map((t) => {
              const active = subTab === t.key;
              return (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => {
                    setSubTab(t.key);
                    setPage(1);
                  }}
                  style={
                    active
                      ? { backgroundColor: t.accent, borderColor: t.accent, color: '#ffffff' }
                      : undefined
                  }
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[12px] font-bold border transition-all cursor-pointer ${
                    active
                      ? 'shadow-xs'
                      : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {t.icon}
                  <span>{t.label}</span>
                  <span
                    className={`px-1.5 py-0.2 rounded-md text-[10px] font-extrabold ${
                      active ? 'bg-white/25 text-white' : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {t.count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Controls: Rows (15 default), Columns toggle, View mode, Board Pack Export */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 bg-white border border-slate-200 rounded-xl px-2.5 py-1.5 text-[11.5px] font-bold text-slate-700">
              <span className="text-slate-400 text-[10px] uppercase">Rows:</span>
              <select
                value={perPage}
                onChange={(e) => {
                  setPerPage(Number(e.target.value));
                  setPage(1);
                }}
                className="bg-transparent font-extrabold text-slate-800 outline-none cursor-pointer"
              >
                <option value={10}>10</option>
                <option value={15}>15 (Default)</option>
                <option value={30}>30</option>
                <option value={0}>All</option>
              </select>
            </div>

            <div className="relative">
              <button
                type="button"
                onClick={() => setColMenuOpen((v) => !v)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-[11.5px] font-bold text-slate-700 cursor-pointer"
              >
                <FiSliders size={12} className="text-indigo-600" />
                <span>Columns</span>
              </button>
              {colMenuOpen && (
                <>
                  <div className="fixed inset-0 z-20" onClick={() => setColMenuOpen(false)} />
                  <div className="absolute right-0 mt-1.5 w-52 rounded-2xl border border-slate-200 bg-white shadow-xl z-30 p-2 space-y-1">
                    {colDefsForTab.map((col) => {
                      const vis = isColVisible(col.key);
                      return (
                        <button
                          key={col.key}
                          type="button"
                          onClick={() => toggleCol(col.key)}
                          className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-xl text-[12px] font-semibold hover:bg-slate-50 text-slate-700 cursor-pointer"
                        >
                          <span>{col.label}</span>
                          <span
                            className={`w-4 h-4 rounded-md flex items-center justify-center border ${
                              vis ? 'bg-indigo-600 border-indigo-600 text-white' : 'border-slate-300 bg-white'
                            }`}
                          >
                            {vis && <FiCheck size={11} />}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </>
              )}
            </div>

            <div className="inline-flex rounded-xl border border-slate-200 bg-white p-0.5">
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11.5px] font-bold cursor-pointer ${
                  viewMode === 'grid' ? 'bg-blue-600 text-white' : 'text-slate-600 hover:bg-slate-50'
                }`}
              >
                <FiLayers size={12} />
                Grid
              </button>
              <button
                type="button"
                onClick={() => setViewMode('cards')}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11.5px] font-bold cursor-pointer ${
                  viewMode === 'cards' ? 'bg-blue-600 text-white' : 'text-slate-600 hover:bg-slate-50'
                }`}
              >
                <FiGrid size={12} />
                Cards
              </button>
            </div>

            <button
              type="button"
              onClick={onExportBoardPack}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-[11.5px] font-extrabold shadow-xs cursor-pointer"
            >
              <FiDownload size={12} />
              Export .xlsx
            </button>
          </div>
        </div>

        {/* Search & Context Filters */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-2 items-center">
          <div className="md:col-span-6 relative">
            <FiSearch className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search student, admission no, M-Pesa/payment method, audit event, or exam paper..."
              className="w-full pl-8 pr-3 py-1.5 rounded-xl border border-slate-200 bg-white text-[12.5px] text-slate-800 placeholder:text-slate-400 focus:border-blue-500 outline-none"
            />
          </div>

          <div className="md:col-span-3">
            <select
              value={formFilter}
              onChange={(e) => {
                setFormFilter(e.target.value);
                setPage(1);
              }}
              disabled={subTab === 'exams' || subTab === 'audit'}
              className="w-full px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-[12px] font-semibold text-slate-700 outline-none disabled:opacity-50"
            >
              <option value="all">All Classes / Forms</option>
              {forms.map((f) => (
                <option key={f.id} value={String(f.id)}>
                  {f.form_name}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3 flex items-center gap-2">
            {subTab === 'payments' ? (
              <select
                value={methodFilter}
                onChange={(e) => {
                  setMethodFilter(e.target.value);
                  setPage(1);
                }}
                className="w-full px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-[12px] font-semibold text-slate-700 outline-none"
              >
                <option value="all">All Channels</option>
                <option value="M-Pesa">M-Pesa</option>
                <option value="Bank">Bank Transfer</option>
                <option value="Cash">Cash</option>
                <option value="Cheque">Cheque</option>
              </select>
            ) : (
              <div className="w-full text-right text-[11px] font-extrabold text-blue-700 bg-blue-50 border border-blue-200/80 px-3 py-1.5 rounded-xl">
                {filteredRows.length} matching records
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Body: Grid or Cards */}
      {pagedRows.length === 0 ? (
        <div className="py-12 px-6 text-center text-slate-400 text-xs font-semibold">
          No records match the current filter in this workspace view.
        </div>
      ) : viewMode === 'cards' ? (
        <div className="p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 bg-slate-50/40">
          {pagedRows.map((row: any, idx: number) => {
            if (subTab === 'payments') {
              const st = studentMap.get(row.student_id);
              const name = st ? `${st.first_name} ${st.last_name}` : `Student #${row.student_id}`;
              return (
                <div key={row.id || idx} className="rounded-2xl border border-emerald-200/70 bg-gradient-to-br from-white to-emerald-50/40 p-3.5 shadow-2xs space-y-2">
                  <div className="flex justify-between items-start gap-2">
                    <div className="font-bold text-slate-900 text-xs truncate">{name}</div>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-emerald-100 text-emerald-800">{row.payment_method || 'Cash'}</span>
                  </div>
                  <div className="text-lg font-black text-emerald-700">{fmtKes(Number(row.amount || 0))}</div>
                  <div className="flex justify-between text-[11px] text-slate-500">
                    <span>{formMap.get(row.form_id || st?.form_id) || 'Class'}</span>
                    <span>{row.payment_date ? new Date(row.payment_date).toLocaleDateString('en-KE') : '—'}</span>
                  </div>
                </div>
              );
            }
            if (subTab === 'defaulters') {
              const d = row as StudentDefaulterRow;
              return (
                <div key={d.studentId} className="rounded-2xl border border-amber-200/80 bg-gradient-to-br from-white to-amber-50/40 p-3.5 shadow-2xs space-y-2">
                  <div className="flex justify-between items-start">
                    <div>
                      <div className="font-bold text-slate-900 text-xs">{d.name}</div>
                      <div className="text-[10.5px] text-slate-500">{d.admNo} · {d.formName}</div>
                    </div>
                    <span className="px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 text-[10px] font-black">{d.pctPaid}% Paid</span>
                  </div>
                  <div className="text-base font-black text-rose-700">Bal: {fmtKes(d.balance)}</div>
                  <div className="flex justify-between items-center text-[10.5px] pt-1">
                    <span className="text-slate-500">{d.phone || 'No Phone'}</span>
                    <Link href="/dashboard/fees/collect" className="font-extrabold text-blue-600 hover:underline">Collect →</Link>
                  </div>
                </div>
              );
            }
            if (subTab === 'students') {
              return (
                <div key={row.id} className="rounded-2xl border border-blue-200/70 bg-gradient-to-br from-white to-blue-50/40 p-3.5 shadow-2xs space-y-1.5">
                  <div className="flex justify-between items-start">
                    <div className="font-bold text-slate-900 text-xs">{row.first_name} {row.last_name}</div>
                    <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-black">{row.status}</span>
                  </div>
                  <div className="text-[11px] text-slate-600">
                    Adm: <strong>{row.admission_no || row.admission_number || '—'}</strong> · {formMap.get(row.form_id) || 'Class'} {streamMap.get(row.stream_id) || ''}
                  </div>
                  <div className="flex justify-between text-[10.5px] text-slate-500 pt-1">
                    <span>{row.gender || '—'}</span>
                    <span>{row.guardian_phone || '—'}</span>
                  </div>
                </div>
              );
            }
            if (subTab === 'exams') {
              const ep = row as ExamPaperBrief;
              return (
                <div key={ep.id} className="rounded-2xl border border-indigo-200/70 bg-gradient-to-br from-white to-indigo-50/40 p-3.5 shadow-2xs space-y-1.5">
                  <div className="flex justify-between">
                    <span className="px-2 py-0.5 rounded bg-indigo-100 text-indigo-800 text-[10px] font-black">{ep.curriculum}</span>
                    <span className="text-[10px] font-bold text-slate-500">{ep.status}</span>
                  </div>
                  <div className="font-bold text-slate-900 text-xs line-clamp-1">{ep.paper_title}</div>
                  <div className="text-[11px] text-slate-500">{ep.subject_name} · {ep.form_name} · {ep.total_marks} Mks</div>
                </div>
              );
            }
            const al = row as AuditTrailRow;
            return (
              <div key={al.id || idx} className="rounded-2xl border border-rose-200/70 bg-gradient-to-br from-white to-rose-50/30 p-3.5 shadow-2xs space-y-1">
                <div className="flex justify-between text-[11px]">
                  <strong className="text-slate-900">{al.username || 'System'}</strong>
                  <span className="text-slate-400">{al.created_at ? new Date(al.created_at).toLocaleDateString('en-KE') : ''}</span>
                </div>
                <div className="text-xs font-bold text-rose-700">{al.action || al.module || 'Event'}</div>
                <div className="text-[11px] text-slate-600 line-clamp-2">{al.details || '—'}</div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-gradient-to-r from-slate-50 via-blue-50/50 to-emerald-50/40 border-b border-slate-200/90 text-[11px] font-extrabold uppercase tracking-wider text-slate-600">
                <th className="py-2.5 pl-4 pr-2 w-10 text-slate-400">#</th>
                {colDefsForTab.map(
                  (col) =>
                    isColVisible(col.key) && (
                      <th key={col.key} className="py-2.5 px-3">
                        {col.label}
                      </th>
                    )
                )}
                <th className="py-2.5 pr-4 pl-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-[12.5px]">
              {pagedRows.map((row: any, idx: number) => {
                const rowNum = (safePage - 1) * (perPage || filteredRows.length) + idx + 1;

                if (subTab === 'payments') {
                  const st = studentMap.get(row.student_id);
                  const fName = formMap.get(row.form_id || st?.form_id) || 'Class';
                  return (
                    <tr key={row.id || idx} className="hover:bg-emerald-50/35 transition-colors">
                      <td className="py-2.5 pl-4 pr-2 text-[11px] font-bold text-slate-400">{rowNum}</td>
                      {isColVisible('student') && (
                        <td className="py-2.5 px-3">
                          <div className="font-bold text-slate-800">{st ? `${st.first_name} ${st.last_name}` : `Student #${row.student_id}`}</div>
                          <div className="text-[11px] text-slate-400">Adm: {st?.admission_no || st?.admission_number || `#${row.student_id}`}</div>
                        </td>
                      )}
                      {isColVisible('class') && (
                        <td className="py-2.5 px-3 font-semibold text-slate-700">{fName}</td>
                      )}
                      {isColVisible('method') && (
                        <td className="py-2.5 px-3">
                          <span className="px-2 py-0.5 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200 text-[11px] font-extrabold">
                            {row.payment_method || 'Cash'}
                          </span>
                        </td>
                      )}
                      {isColVisible('date') && (
                        <td className="py-2.5 px-3 text-slate-600 font-medium">
                          {row.payment_date ? new Date(row.payment_date).toLocaleDateString('en-KE', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'}
                        </td>
                      )}
                      {isColVisible('amount') && (
                        <td className="py-2.5 px-3 font-black text-emerald-700 font-mono">{fmtKes(Number(row.amount || 0))}</td>
                      )}
                      <td className="py-2.5 pr-4 pl-3 text-right">
                        <Link href="/dashboard/fees/receipts" className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-blue-100 text-slate-700 hover:text-blue-700 text-[11px] font-bold">
                          Receipt <FiExternalLink size={11} />
                        </Link>
                      </td>
                    </tr>
                  );
                }

                if (subTab === 'defaulters') {
                  const d = row as StudentDefaulterRow;
                  return (
                    <tr key={d.studentId} className="hover:bg-amber-50/35 transition-colors">
                      <td className="py-2.5 pl-4 pr-2 text-[11px] font-bold text-slate-400">{rowNum}</td>
                      {isColVisible('student') && (
                        <td className="py-2.5 px-3">
                          <div className="font-bold text-slate-800">{d.name}</div>
                          <div className="text-[11px] text-slate-400">Adm: {d.admNo}</div>
                        </td>
                      )}
                      {isColVisible('class') && <td className="py-2.5 px-3 font-semibold text-slate-700">{d.formName}</td>}
                      {isColVisible('phone') && <td className="py-2.5 px-3 text-slate-600 font-mono text-[12px]">{d.phone || '—'}</td>}
                      {isColVisible('expected') && (
                        <td className="py-2.5 px-3">
                          <div className="text-[11.5px] font-bold text-slate-700">{fmtKes(d.paid)} / {fmtKes(d.expected)}</div>
                          <div className="h-1.5 w-24 bg-slate-100 rounded-full overflow-hidden mt-0.5">
                            <div className="h-full bg-amber-500 rounded-full" style={{ width: `${Math.min(100, d.pctPaid)}%` }} />
                          </div>
                        </td>
                      )}
                      {isColVisible('balance') && (
                        <td className="py-2.5 px-3 font-black text-rose-700 font-mono">{fmtKes(d.balance)}</td>
                      )}
                      <td className="py-2.5 pr-4 pl-3 text-right">
                        <div className="inline-flex gap-1">
                          <Link href="/dashboard/fees/collect" className="px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-[11px] font-bold">
                            Collect
                          </Link>
                          <Link href="/dashboard/fees/bulk-reminders" className="px-2.5 py-1 rounded-lg bg-purple-50 hover:bg-purple-100 text-purple-800 border border-purple-200 text-[11px] font-bold">
                            SMS
                          </Link>
                        </div>
                      </td>
                    </tr>
                  );
                }

                if (subTab === 'students') {
                  const fName = formMap.get(row.form_id) || 'Class';
                  const sName = streamMap.get(row.stream_id) || '';
                  return (
                    <tr key={row.id} className="hover:bg-blue-50/35 transition-colors">
                      <td className="py-2.5 pl-4 pr-2 text-[11px] font-bold text-slate-400">{rowNum}</td>
                      {isColVisible('student') && (
                        <td className="py-2.5 px-3">
                          <div className="font-bold text-slate-800">{row.first_name} {row.last_name}</div>
                          <div className="text-[11px] text-slate-400">Adm: {row.admission_no || row.admission_number || '—'}</div>
                        </td>
                      )}
                      {isColVisible('class') && (
                        <td className="py-2.5 px-3">
                          <span className="px-2 py-0.5 rounded-lg bg-blue-50 text-blue-800 border border-blue-200/70 text-[11px] font-bold">
                            {fName} {sName}
                          </span>
                        </td>
                      )}
                      {isColVisible('gender') && (
                        <td className="py-2.5 px-3 font-semibold text-slate-700">{row.gender || '—'}</td>
                      )}
                      {isColVisible('phone') && (
                        <td className="py-2.5 px-3 font-mono text-[12px] text-slate-600">{row.guardian_phone || '—'}</td>
                      )}
                      {isColVisible('status') && (
                        <td className="py-2.5 px-3">
                          <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-extrabold">
                            {row.status}
                          </span>
                        </td>
                      )}
                      <td className="py-2.5 pr-4 pl-3 text-right">
                        <Link href={`/dashboard/students/${row.id}`} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-blue-100 text-slate-700 hover:text-blue-700 text-[11px] font-bold">
                          Profile <FiExternalLink size={11} />
                        </Link>
                      </td>
                    </tr>
                  );
                }

                if (subTab === 'exams') {
                  const ep = row as ExamPaperBrief;
                  return (
                    <tr key={ep.id} className="hover:bg-indigo-50/35 transition-colors">
                      <td className="py-2.5 pl-4 pr-2 text-[11px] font-bold text-slate-400">{rowNum}</td>
                      {isColVisible('title') && (
                        <td className="py-2.5 px-3 font-bold text-slate-800">{ep.paper_title}</td>
                      )}
                      {isColVisible('curriculum') && (
                        <td className="py-2.5 px-3">
                          <span className="px-2 py-0.5 rounded-lg bg-indigo-50 text-indigo-800 border border-indigo-200 text-[11px] font-extrabold">
                            {ep.curriculum}
                          </span>
                        </td>
                      )}
                      {isColVisible('subject') && (
                        <td className="py-2.5 px-3 text-slate-700 font-semibold">{ep.subject_name} · {ep.form_name}</td>
                      )}
                      {isColVisible('marks') && (
                        <td className="py-2.5 px-3 font-bold text-slate-700">{ep.total_marks} Mks · {ep.duration_minutes}m</td>
                      )}
                      {isColVisible('status') && (
                        <td className="py-2.5 px-3">
                          <span className={`px-2 py-0.5 rounded-full text-[11px] font-extrabold border ${ep.status === 'Published' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-amber-50 text-amber-700 border-amber-200'}`}>
                            {ep.status}
                          </span>
                        </td>
                      )}
                      <td className="py-2.5 pr-4 pl-3 text-right">
                        <Link href="/dashboard/exams/paper-generator" className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-[11px] font-bold">
                          Open Studio <FiExternalLink size={11} />
                        </Link>
                      </td>
                    </tr>
                  );
                }

                const al = row as AuditTrailRow;
                return (
                  <tr key={al.id || idx} className="hover:bg-rose-50/30 transition-colors">
                    <td className="py-2.5 pl-4 pr-2 text-[11px] font-bold text-slate-400">{rowNum}</td>
                    {isColVisible('actor') && (
                      <td className="py-2.5 px-3">
                        <div className="font-bold text-slate-800">{al.username || 'System'}</div>
                        <div className="text-[10.5px] text-slate-400">{al.user_role || 'admin'}</div>
                      </td>
                    )}
                    {isColVisible('action') && (
                      <td className="py-2.5 px-3">
                        <span className="px-2 py-0.5 rounded-lg bg-rose-50 text-rose-800 border border-rose-200 text-[11px] font-extrabold">
                          {al.action || al.module || 'EVENT'}
                        </span>
                      </td>
                    )}
                    {isColVisible('details') && (
                      <td className="py-2.5 px-3 text-slate-600 max-w-md truncate">{al.details || '—'}</td>
                    )}
                    {isColVisible('time') && (
                      <td className="py-2.5 px-3 text-slate-500 text-[11.5px] whitespace-nowrap">
                        {al.created_at ? new Date(al.created_at).toLocaleString('en-KE', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) : '—'}
                      </td>
                    )}
                    <td className="py-2.5 pr-4 pl-3 text-right">
                      <Link href="/dashboard/super-admin" className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-rose-100 text-slate-700 hover:text-rose-700 text-[11px] font-bold">
                        Audit <FiExternalLink size={11} />
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Pagination Footer */}
      <div className="px-4 py-3 border-t border-slate-200/80 bg-slate-50/70 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-[12px]">
        <div className="text-slate-600 font-semibold">
          {perPage <= 0 ? (
            <>Showing all <span className="font-extrabold text-slate-900">{filteredRows.length}</span> rows</>
          ) : (
            <>
              Showing{' '}
              <span className="font-extrabold text-slate-900">
                {(safePage - 1) * perPage + 1}–{Math.min(safePage * perPage, filteredRows.length)}
              </span>{' '}
              of <span className="font-extrabold text-slate-900">{filteredRows.length}</span> records
            </>
          )}
        </div>

        {perPage > 0 && totalPages > 1 && (
          <div className="flex items-center gap-1">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl border border-slate-200 bg-white text-slate-700 font-bold disabled:opacity-40 cursor-pointer"
            >
              <FiChevronLeft size={13} />
              Prev
            </button>
            {Array.from({ length: totalPages }, (_, i) => i + 1)
              .filter((n) => n === 1 || n === totalPages || Math.abs(n - safePage) <= 1)
              .map((n, i, arr) => {
                const prev = arr[i - 1];
                return (
                  <React.Fragment key={n}>
                    {prev && n - prev > 1 && <span className="px-1 text-slate-400">…</span>}
                    <button
                      type="button"
                      onClick={() => setPage(n)}
                      className={`w-7 h-7 rounded-xl text-[11.5px] font-extrabold border cursor-pointer ${
                        safePage === n ? 'bg-blue-600 border-blue-600 text-white' : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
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
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl border border-slate-200 bg-white text-slate-700 font-bold disabled:opacity-40 cursor-pointer"
            >
              Next
              <FiChevronRight size={13} />
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
