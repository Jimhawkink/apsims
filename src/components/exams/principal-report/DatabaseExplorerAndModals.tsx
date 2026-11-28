'use client';
import React, { useState, useEffect, useMemo } from 'react';
import { supabase } from '@/lib/supabase';
import {
  FiDatabase, FiSearch, FiX, FiEye, FiChevronLeft, FiChevronRight,
  FiLock, FiUnlock, FiTarget, FiAlertTriangle, FiMessageSquare, FiCheckCircle, FiUser, FiBookOpen, FiDownload
} from 'react-icons/fi';
import {
  PrincipalReportPayload,
  TableRegistryEntry,
  DOMAIN_COLORS,
  fmtKES,
  fmtDate,
  GRADE_PALETTE,
  formatTableTitle,
  buildLookupMaps,
  resolveFieldDisplay,
} from './types';

/* ═════════════════════════════════════════════════════════════════════════════
   1. ALL-TABLES LIVE DATABASE CARDS & EXPLORER (VISIBLE ON MASTER & EXPLORER)
═════════════════════════════════════════════════════════════════════════════ */
export function AllDatabaseTablesExplorer({
  registry,
  mode,
  onInspectTable,
}: {
  registry: TableRegistryEntry[];
  mode: string;
  onInspectTable: (table: string) => void;
}) {
  const [search, setSearch] = useState('');
  const [domainFilter, setDomainFilter] = useState<string>('ALL');
  const [onlyPopulated, setOnlyPopulated] = useState<boolean>(true);
  const [showAllCards, setShowAllCards] = useState<boolean>(true);
  const [page, setPage] = useState(0);

  const domains = useMemo(() => {
    const counts: Record<string, number> = {};
    registry.forEach((r) => {
      if (onlyPopulated && r.count <= 0) return;
      counts[r.domain] = (counts[r.domain] || 0) + 1;
    });
    return Object.entries(counts).sort((a, b) => b[1] - a[1]);
  }, [registry, onlyPopulated]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...registry]
      .filter((r) => {
        if (onlyPopulated && r.count <= 0) return false;
        if (domainFilter !== 'ALL' && r.domain !== domainFilter) return false;
        if (!q) return true;
        return (
          r.table.toLowerCase().includes(q) ||
          (r.title || '').toLowerCase().includes(q) ||
          r.columns.some((c) => c.toLowerCase().includes(q)) ||
          (r.previewRows || []).some((row) => JSON.stringify(row).toLowerCase().includes(q))
        );
      })
      .sort((a, b) => b.count - a.count || a.table.localeCompare(b.table));
  }, [registry, onlyPopulated, domainFilter, search]);

  const PAGE_SIZE = showAllCards ? Math.max(1, filtered.length) : 24;
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paged = filtered.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
      <div className="px-4 py-3 bg-gradient-to-r from-indigo-50/80 via-blue-50/50 to-white border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="w-8 h-8 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center shadow-2xs">
            <FiDatabase size={15} />
          </span>
          <div>
            <h3 className="text-xs font-black text-slate-800 uppercase tracking-wider">
              XXI. Complete Institutional Database Cards — Live Records Across Every Table
            </h3>
            <p className="text-[10px] text-slate-500 font-medium">
              Connection mode: <strong className="text-indigo-700">{mode === 'service_role' ? 'Full Service-Role API' : 'Direct Client Sync'}</strong> · Showing {filtered.length} tables ({registry.filter((r) => r.count > 0).length} populated of {registry.length} total tables)
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <FiSearch className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" size={11} />
            <input
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(0); }}
              placeholder="Search table, field or value..."
              className="pl-7 pr-3 py-1.5 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-indigo-600 w-56"
            />
          </div>

          <button
            onClick={() => { setShowAllCards((v) => !v); setPage(0); }}
            className="px-3 py-1.5 text-xs font-bold rounded-xl border bg-white border-slate-200 text-slate-700 hover:bg-slate-50"
          >
            {showAllCards ? 'Paginate (24)' : `Expand All (${filtered.length})`}
          </button>

          <button
            onClick={() => { setOnlyPopulated((v) => !v); setPage(0); }}
            className={`px-3 py-1.5 text-xs font-bold rounded-xl border transition-all ${
              onlyPopulated
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-white border-slate-200 text-slate-700'
            }`}
          >
            {onlyPopulated ? `Populated Only (${registry.filter((r) => r.count > 0).length})` : `All Schema (${registry.length})`}
          </button>
        </div>
      </div>

      {/* Domain Filter Strip */}
      <div className="px-4 py-2.5 bg-slate-50/80 border-b border-slate-200 flex flex-wrap gap-1.5">
        <button
          onClick={() => { setDomainFilter('ALL'); setPage(0); }}
          className={`px-2.5 py-1 rounded-xl text-[10px] font-black transition-all ${
            domainFilter === 'ALL' ? 'bg-indigo-600 text-white shadow-2xs' : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
          }`}
        >
          All Domains ({onlyPopulated ? registry.filter((r) => r.count > 0).length : registry.length})
        </button>
        {domains.map(([d, cnt]) => {
          const dc = DOMAIN_COLORS[d] || DOMAIN_COLORS['Governance & System'];
          const active = domainFilter === d;
          return (
            <button
              key={d}
              onClick={() => { setDomainFilter(active ? 'ALL' : d); setPage(0); }}
              style={active ? { background: dc.badge, color: '#fff', borderColor: dc.badge } : { background: '#fff', color: dc.text, borderColor: dc.border }}
              className="px-2.5 py-1 rounded-xl text-[10px] font-bold border transition-all"
            >
              {d} ({cnt})
            </button>
          );
        })}
      </div>

      {/* Rich Multi-Column Table Cards with LIVE Sample Data Previews */}
      <div className="p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
        {paged.map((entry) => {
          const dc = DOMAIN_COLORS[entry.domain] || DOMAIN_COLORS['Governance & System'];
          const cardTitle = entry.title || formatTableTitle(entry.table);
          const previews = entry.previewRows || [];
          return (
            <div
              key={entry.table}
              onClick={() => onInspectTable(entry.table)}
              className="rounded-2xl border border-slate-200/90 hover:border-indigo-400 bg-gradient-to-br from-white via-slate-50/50 to-indigo-50/20 p-3.5 cursor-pointer transition-all hover:shadow-md flex flex-col justify-between"
            >
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-xs font-black text-slate-900 leading-tight truncate" title={cardTitle}>
                      {cardTitle}
                    </div>
                    <div className="font-mono text-[10px] text-slate-400 truncate mt-0.5" title={entry.table}>
                      {entry.table}
                    </div>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-black shrink-0 tabular-nums ${
                      entry.count > 0 ? 'bg-emerald-100 text-emerald-800 border border-emerald-200' : 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    {entry.count.toLocaleString()} rows
                  </span>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <span
                    style={{ background: dc.bg, color: dc.text, borderColor: dc.border }}
                    className="inline-block px-2 py-0.5 rounded-md border text-[9px] font-bold"
                  >
                    {entry.domain}
                  </span>
                  <span className="text-[9px] font-semibold text-slate-400">{entry.columns.length} cols</span>
                </div>

                {/* Live Sample Row Values */}
                {previews.length > 0 ? (
                  <div className="space-y-1 pt-0.5">
                    {previews.slice(0, 2).map((row, rIdx) => {
                      const kvs = Object.entries(row).slice(0, 3);
                      return (
                        <div key={rIdx} className="p-1.5 rounded-lg bg-white border border-slate-200/80 text-[10px] space-y-0.5">
                          {kvs.map(([k, v]) => (
                            <div key={k} className="flex items-center justify-between gap-2">
                              <span className="text-slate-400 font-semibold truncate capitalize">{k.replace(/_/g, ' ')}:</span>
                              <span className="text-slate-800 font-bold truncate max-w-[140px]">{String(v)}</span>
                            </div>
                          ))}
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-[10px] text-slate-400 italic py-2">
                    {entry.count === 0 ? 'Ready for data entry · Click to inspect structure' : 'Click to inspect full live table records'}
                  </p>
                )}
              </div>

              <div className="pt-2 mt-2 border-t border-slate-200/70 flex items-center justify-between text-[10px] font-bold text-indigo-700">
                <span>Open Full Datagrid &amp; CSV</span>
                <FiEye size={11} />
              </div>
            </div>
          );
        })}
      </div>

      {totalPages > 1 && (
        <div className="px-4 py-2.5 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-xs">
          <span className="text-[11px] text-slate-500 font-semibold">
            Showing {paged.length} of {filtered.length} tables (Page {page + 1}/{totalPages})
          </span>
          <div className="flex items-center gap-1">
            <button disabled={page === 0} onClick={() => setPage((p) => Math.max(0, p - 1))} className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 disabled:opacity-40">
              <FiChevronLeft size={13} />
            </button>
            <button disabled={page >= totalPages - 1} onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))} className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 disabled:opacity-40">
              <FiChevronRight size={13} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

/* ═════════════════════════════════════════════════════════════════════════════
   2. DYNAMIC RAW TABLE INSPECTOR MODAL (ANY TABLE IN SUPABASE)
═════════════════════════════════════════════════════════════════════════════ */
export function TableInspectorModal({
  tableName,
  payload,
  onClose,
}: {
  tableName: string | null;
  payload?: PrincipalReportPayload | null;
  onClose: () => void;
}) {
  const [rows, setRows] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(0);
  const [loading, setLoading] = useState(false);
  const [errMsg, setErrMsg] = useState('');
  const [showRawCols, setShowRawCols] = useState(false);
  const [modalSearch, setModalSearch] = useState('');

  const maps = useMemo(() => buildLookupMaps(payload), [payload]);
  const PAGE_SIZE = 50;

  useEffect(() => {
    if (!tableName) return;
    let active = true;
    setLoading(true);
    setErrMsg('');
    (async () => {
      try {
        const res = await fetch(
          `/api/exams/principal-report?action=inspectTable&table=${encodeURIComponent(tableName)}&page=${page}&limit=${PAGE_SIZE}`
        );
        if (res.ok) {
          const json = await res.json();
          if (active) {
            setRows(json.rows || []);
            setTotal(json.total || 0);
            setLoading(false);
          }
          return;
        }
      } catch {
        // fall through to direct Supabase anon fallback
      }
      const { data, count, error } = await supabase
        .from(tableName)
        .select('*', { count: 'exact' })
        .range(page * PAGE_SIZE, page * PAGE_SIZE + PAGE_SIZE - 1);
      if (active) {
        if (error) setErrMsg(error.message);
        const sanitized = (data || []).map((row: any) => {
          const copy = { ...row };
          delete copy.password_hash;
          delete copy.reset_token;
          delete copy.sms_api_key;
          delete copy.consumer_secret;
          delete copy.passkey;
          delete copy.smtp_pass;
          return copy;
        });
        setRows(sanitized);
        setTotal(count ?? (data?.length || 0));
        setLoading(false);
      }
    })();
    return () => { active = false; };
  }, [tableName, page]);

  useEffect(() => {
    setPage(0);
    setModalSearch('');
  }, [tableName]);

  const rawCols = useMemo(() => (rows.length > 0 ? Object.keys(rows[0]) : []), [rows]);

  const cols = useMemo(() => {
    if (showRawCols) return rawCols;
    const technicalSkip = new Set(['id', 'created_at', 'updated_at', 'entered_at', 'last_modified_at', 'tenant_id', 'raw_callback']);
    const visible = rawCols.filter((c) => {
      if (technicalSkip.has(c)) return false;
      // Hide columns that are 100% empty/null across the current page unless showRawCols is ON
      const hasAnyValue = rows.some((r) => r[c] !== null && r[c] !== undefined && String(r[c]).trim() !== '');
      return hasAnyValue;
    });
    return visible.length > 0 ? visible : rawCols;
  }, [rawCols, rows, showRawCols]);

  const resolvedRows = useMemo(() => {
    return rows.map((r) => {
      const cells: Record<string, { header: string; text: string; boolBadge?: { label: string; positive: boolean } }> = {};
      cols.forEach((c) => {
        cells[c] = resolveFieldDisplay(c, r[c], maps, showRawCols);
      });
      return { raw: r, cells };
    });
  }, [rows, cols, maps, showRawCols]);

  const filteredResolved = useMemo(() => {
    const q = modalSearch.trim().toLowerCase();
    if (!q) return resolvedRows;
    return resolvedRows.filter(({ cells }) =>
      Object.values(cells).some((cell) => cell.text.toLowerCase().includes(q))
    );
  }, [resolvedRows, modalSearch]);

  if (!tableName) return null;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const exportCsv = () => {
    if (!filteredResolved.length) return;
    const headers = cols.map((c) => resolvedRows[0]?.cells[c]?.header || c);
    const csv = [
      headers.map((h) => `"${String(h).replace(/"/g, '""')}"`).join(','),
      ...filteredResolved.map(({ cells }) =>
        cols
          .map((c) => `"${String(cells[c]?.text ?? '').replace(/"/g, '""')}"`)
          .join(',')
      ),
    ].join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
    a.download = `${tableName}_resolved_page_${page + 1}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  return (
    <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-6xl max-h-[88vh] flex flex-col overflow-hidden">
        <div className="px-5 py-3.5 bg-gradient-to-r from-indigo-50 via-blue-50 to-white border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-black text-slate-900">
              {formatTableTitle(tableName)}{' '}
              <span className="font-mono text-xs font-semibold text-slate-400">({tableName})</span>
            </h3>
            <p className="text-[11px] text-slate-500">
              Resolved Human View · Showing {filteredResolved.length} of {total.toLocaleString()} total rows
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <FiSearch className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" size={11} />
              <input
                value={modalSearch}
                onChange={(e) => setModalSearch(e.target.value)}
                placeholder="Filter rows..."
                className="pl-7 pr-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-indigo-500 w-44"
              />
            </div>

            <button
              onClick={() => setShowRawCols((v) => !v)}
              className={`px-2.5 py-1.5 rounded-xl text-xs font-bold border ${
                showRawCols
                  ? 'bg-indigo-100 border-indigo-300 text-indigo-900'
                  : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              {showRawCols ? 'Raw Columns: ON' : 'Smart View: ON'}
            </button>

            {filteredResolved.length > 0 && (
              <button
                onClick={exportCsv}
                className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-2xs"
              >
                <FiDownload size={12} /> Export CSV
              </button>
            )}
            <button onClick={onClose} className="p-1.5 rounded-xl bg-white border border-slate-200 text-slate-500 hover:text-slate-900">
              <FiX size={16} />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-auto p-4">
          {loading ? (
            <div className="py-12 text-center text-slate-400 text-xs font-semibold">Loading resolved records from `{tableName}`...</div>
          ) : errMsg ? (
            <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs">{errMsg}</div>
          ) : filteredResolved.length === 0 ? (
            <div className="py-12 text-center text-slate-400 text-xs italic">
              {rows.length === 0 ? `Table \`${tableName}\` currently contains 0 rows.` : 'No rows match your search filter.'}
            </div>
          ) : (
            <table className="w-full text-xs border-collapse">
              <thead className="sticky top-0 bg-slate-100 border-b border-slate-200 z-10">
                <tr>
                  <th className="py-2 px-2.5 text-left font-black text-slate-500 uppercase whitespace-nowrap text-[9px] tracking-wider">#</th>
                  {cols.map((c) => {
                    const hdr = resolvedRows[0]?.cells[c]?.header || c;
                    return (
                      <th key={c} className="py-2 px-2.5 text-left font-black text-slate-600 uppercase whitespace-nowrap text-[9px] tracking-wider" title={c}>
                        {showRawCols ? c : hdr}
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredResolved.map(({ raw, cells }, i) => (
                  <tr key={raw.id || i} className="hover:bg-blue-50/40">
                    <td className="py-2 px-2.5 text-[10px] font-bold text-slate-400 tabular-nums">{page * PAGE_SIZE + i + 1}</td>
                    {cols.map((c) => {
                      const cell = cells[c];
                      if (cell?.boolBadge) {
                        return (
                          <td key={c} className="py-2 px-2.5 whitespace-nowrap">
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                              cell.boolBadge.positive
                                ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                                : 'bg-slate-100 text-slate-600 border border-slate-200'
                            }`}>
                              {cell.boolBadge.label}
                            </span>
                          </td>
                        );
                      }
                      return (
                        <td key={c} className="py-2 px-2.5 text-slate-800 max-w-[260px] truncate text-[11px] font-medium" title={cell?.text || '—'}>
                          {cell?.text || '—'}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        <div className="px-5 py-2.5 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-xs">
          <span className="text-[11px] text-slate-500 font-semibold">
            Page {page + 1} of {totalPages} ({total.toLocaleString()} total records)
          </span>
          <div className="flex items-center gap-1.5">
            <button disabled={page === 0} onClick={() => setPage((p) => Math.max(0, p - 1))} className="px-3 py-1 rounded-lg bg-white border border-slate-200 disabled:opacity-40 font-bold">
              Prev
            </button>
            <button disabled={page >= totalPages - 1} onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))} className="px-3 py-1 rounded-lg bg-white border border-slate-200 disabled:opacity-40 font-bold">
              Next
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ═════════════════════════════════════════════════════════════════════════════
   3. STUDENT 360° EXECUTIVE DOSSIER MODAL
═════════════════════════════════════════════════════════════════════════════ */
export function StudentDossierModal({
  student,
  payload,
  selTerm,
  onClose,
  onAction,
}: {
  student: any | null;
  payload: PrincipalReportPayload;
  selTerm: string;
  onClose: () => void;
  onAction: (actionPayload: any) => Promise<void>;
}) {
  const termIdNum = Number(selTerm || payload.terms[0]?.id || 3);
  const existingComment = useMemo(() => {
    if (!student) return null;
    return payload.cbcComments.find((c) => c.student_id === student.id && c.term_id === termIdNum) || null;
  }, [payload.cbcComments, student, termIdNum]);

  const [principalComment, setPrincipalComment] = useState('');
  const [teacherComment, setTeacherComment] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setPrincipalComment(existingComment?.principal_comment || '');
    setTeacherComment(existingComment?.class_teacher_comment || '');
  }, [existingComment, student?.id]);

  if (!student) return null;

  const formName = payload.forms.find((f) => f.id === student.form_id)?.form_name || '—';
  const streamName = payload.streams.find((s) => s.id === student.stream_id)?.stream_name || '—';
  const stuMarks = payload.examMarks.filter((m) => m.student_id === student.id && (!selTerm || String(m.term_id) === selTerm));
  const stuCbc = payload.cbcAssessments.filter((a) => a.student_id === student.id);
  const stuFees = payload.feePayments.filter((p) => p.student_id === student.id);
  const totalFeePaid = stuFees.reduce((s, p) => s + Number(p.amount || 0), 0);
  const stuDisc = payload.disciplineRecords.filter((d) => d.student_id === student.id);
  const stuClinic = payload.clinicVisits.filter((c) => c.student_id === student.id);
  const stuHealth = payload.healthRecords.find((h) => h.student_id === student.id);
  const stuLeave = payload.leaveOuts.filter((l) => l.student_id === student.id);

  const handleSaveComments = async () => {
    setSaving(true);
    await onAction({
      action: 'savePrincipalComment',
      student_id: student.id,
      term_id: termIdNum,
      principal_comment: principalComment,
      class_teacher_comment: teacherComment,
    });
    setSaving(false);
  };

  return (
    <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden">
        <div className="px-5 py-4 bg-gradient-to-r from-indigo-50 via-blue-50 to-emerald-50/40 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-indigo-600 text-white font-black text-base flex items-center justify-center shadow-sm">
              {(student.first_name?.[0] || '') + (student.last_name?.[0] || '')}
            </div>
            <div>
              <h3 className="text-base font-black text-slate-900">
                {student.first_name} {student.middle_name || ''} {student.last_name}
              </h3>
              <p className="text-xs text-slate-600 font-medium">
                Adm #{student.admission_number || student.admission_no || student.id} · {formName} {streamName} · {student.gender || '—'} · Guardian: {student.guardian_name || '—'} ({student.guardian_phone || '—'})
              </p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 rounded-xl bg-white border border-slate-200 text-slate-500 hover:text-slate-900">
            <FiX size={16} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {/* Quick 360 KPI Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div className="p-3 rounded-xl bg-blue-50/70 border border-blue-200/70">
              <div className="text-[10px] font-black text-blue-700 uppercase">8-4-4 Entries</div>
              <div className="text-lg font-black text-blue-900">{stuMarks.length}</div>
            </div>
            <div className="p-3 rounded-xl bg-cyan-50/70 border border-cyan-200/70">
              <div className="text-[10px] font-black text-cyan-700 uppercase">CBC Assessments</div>
              <div className="text-lg font-black text-cyan-900">{stuCbc.length}</div>
            </div>
            <div className="p-3 rounded-xl bg-emerald-50/70 border border-emerald-200/70">
              <div className="text-[10px] font-black text-emerald-700 uppercase">Total Fees Paid</div>
              <div className="text-lg font-black text-emerald-900 tabular-nums">{fmtKES(totalFeePaid)}</div>
            </div>
            <div className="p-3 rounded-xl bg-rose-50/70 border border-rose-200/70">
              <div className="text-[10px] font-black text-rose-700 uppercase">Discipline / Clinic</div>
              <div className="text-lg font-black text-rose-900">{stuDisc.length} / {stuClinic.length}</div>
            </div>
          </div>

          {/* 8-4-4 & CBC Transcripts Side-by-Side */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="rounded-xl border border-slate-200 p-3">
              <div className="text-[11px] font-black uppercase text-slate-700 mb-2">8-4-4 Exam Marks</div>
              {stuMarks.length === 0 ? (
                <p className="text-xs text-slate-400 italic">No 8-4-4 exam marks for selected term.</p>
              ) : (
                <div className="space-y-1 max-h-44 overflow-y-auto">
                  {stuMarks.map((m, idx) => {
                    const sub = payload.subjects.find((s) => s.id === m.subject_id);
                    return (
                      <div key={idx} className="flex justify-between text-xs py-1 border-b border-slate-100">
                        <span className="font-semibold text-slate-700">{sub?.subject_name || `Sub #${m.subject_id}`} ({m.exam_type})</span>
                        <span className="font-black text-slate-900 tabular-nums">{m.score}%</span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="rounded-xl border border-slate-200 p-3">
              <div className="text-[11px] font-black uppercase text-slate-700 mb-2">CBC Assessments & Notes</div>
              {stuCbc.length === 0 ? (
                <p className="text-xs text-slate-400 italic">No CBC assessments recorded.</p>
              ) : (
                <div className="space-y-1 max-h-44 overflow-y-auto">
                  {stuCbc.map((a, idx) => {
                    const sub = payload.subjects.find((s) => s.id === a.subject_id);
                    return (
                      <div key={idx} className="flex justify-between text-xs py-1 border-b border-slate-100">
                        <span className="font-semibold text-slate-700">{sub?.subject_name || `Sub #${a.subject_id}`}</span>
                        <span className="font-black text-cyan-800">{a.rubric_level} ({a.raw_score ?? '—'})</span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Welfare, Fees & Health Summary */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            <div className="rounded-xl border border-slate-200 p-3 space-y-1">
              <div className="text-[11px] font-black uppercase text-slate-700">Health & Welfare Profile</div>
              <p className="text-slate-600">Medical Info: <strong>{student.medical_info || stuHealth?.allergies || 'None'}</strong></p>
              <p className="text-slate-600">Special Needs: <strong>{student.special_needs || stuHealth?.chronic_conditions || 'None'}</strong></p>
              <p className="text-slate-600">Leave-Out History: <strong>{stuLeave.length} records</strong> · Discipline: <strong>{stuDisc.length} records</strong></p>
            </div>
            <div className="rounded-xl border border-slate-200 p-3 space-y-1">
              <div className="text-[11px] font-black uppercase text-slate-700">Recent Fee Receipts ({stuFees.length})</div>
              {stuFees.slice(0, 4).map((fp) => (
                <div key={fp.id} className="flex justify-between text-slate-600">
                  <span>{fmtDate(fp.payment_date)} · {fp.payment_method}</span>
                  <span className="font-bold text-emerald-700">{fmtKES(fp.amount)}</span>
                </div>
              ))}
              {stuFees.length === 0 && <p className="text-slate-400 italic">No fee receipts found.</p>}
            </div>
          </div>

          {/* Interactive Principal Report Comment Saver */}
          <div className="rounded-xl border border-indigo-200 bg-indigo-50/40 p-4 space-y-2.5">
            <div className="text-xs font-black text-indigo-900 flex items-center gap-1.5">
              <FiMessageSquare size={14} /> Official Principal & Class Teacher Report Comments (Saves to `cbc_report_card_comments`)
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">Principal Remarks</label>
                <textarea
                  value={principalComment}
                  onChange={(e) => setPrincipalComment(e.target.value)}
                  rows={2}
                  placeholder="Enter official Principal remark for this student..."
                  className="w-full p-2 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-indigo-500"
                />
              </div>
              <div>
                <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">Class Teacher Remarks</label>
                <textarea
                  value={teacherComment}
                  onChange={(e) => setTeacherComment(e.target.value)}
                  rows={2}
                  placeholder="Enter class teacher remark..."
                  className="w-full p-2 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-indigo-500"
                />
              </div>
            </div>
            <div className="flex justify-end">
              <button
                disabled={saving}
                onClick={handleSaveComments}
                className="px-4 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-xs disabled:opacity-50"
              >
                {saving ? 'Saving...' : 'Save Official Remarks to Database'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ═════════════════════════════════════════════════════════════════════════════
   4. SUBJECT DEEP-DIVE MODAL
═════════════════════════════════════════════════════════════════════════════ */
export function SubjectDetailModal({
  subjectStat,
  payload,
  onClose,
}: {
  subjectStat: any | null;
  payload: PrincipalReportPayload;
  onClose: () => void;
}) {
  if (!subjectStat) return null;
  const subTopics = payload.topics.filter((t) => t.subject_id === subjectStat.id);
  const completedTopics = subTopics.filter((t) => t.is_completed).length;

  return (
    <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-2xl max-h-[85vh] flex flex-col overflow-hidden">
        <div className="px-5 py-3.5 bg-gradient-to-r from-indigo-50 via-blue-50 to-white border-b border-slate-200 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-black text-slate-900">{subjectStat.subject_name} — Deep-Dive Report</h3>
            <p className="text-xs text-slate-500">
              Teacher: {subjectStat.teacherName || 'Unassigned'} · Entries: {subjectStat.count} · Mean: {subjectStat.avg.toFixed(1)}% ({subjectStat.grade?.grade})
            </p>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-xl bg-white border border-slate-200 text-slate-500">
            <FiX size={16} />
          </button>
        </div>

        <div className="p-5 space-y-4 overflow-y-auto">
          <div className="grid grid-cols-3 gap-3 text-center">
            <div className="p-3 rounded-xl bg-blue-50 border border-blue-200">
              <div className="text-[10px] font-black text-blue-700 uppercase">Pass Rate</div>
              <div className="text-lg font-black text-blue-900">{subjectStat.passRate.toFixed(1)}%</div>
            </div>
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200">
              <div className="text-[10px] font-black text-emerald-700 uppercase">vs National</div>
              <div className="text-lg font-black text-emerald-900">
                {subjectStat.national?.above ? '+' : ''}{subjectStat.national?.gap}%
              </div>
            </div>
            <div className="p-3 rounded-xl bg-purple-50 border border-purple-200">
              <div className="text-[10px] font-black text-purple-700 uppercase">Syllabus Topics</div>
              <div className="text-lg font-black text-purple-900">{completedTopics}/{subTopics.length}</div>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 p-3">
            <div className="text-xs font-black uppercase text-slate-600 mb-2">Curriculum Topics (`school_topics`: {subTopics.length})</div>
            {subTopics.length === 0 ? (
              <p className="text-xs text-slate-400 italic">No syllabus topics linked to this subject ID.</p>
            ) : (
              <div className="space-y-1 max-h-52 overflow-y-auto text-xs">
                {subTopics.slice(0, 30).map((tp) => (
                  <div key={tp.id} className="flex items-center justify-between py-1 border-b border-slate-100">
                    <span className="text-slate-700 font-medium">{tp.topic_name}</span>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${tp.is_completed ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-600'}`}>
                      {tp.is_completed ? 'Covered' : 'Pending'}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ═════════════════════════════════════════════════════════════════════════════
   5. PRINCIPAL GOVERNANCE ACTIONS MODAL (LOCKS, RELEASES, TARGETS, INTERVENTIONS)
═════════════════════════════════════════════════════════════════════════════ */
export function GovernanceActionModal({
  openTab,
  payload,
  selTerm,
  onClose,
  onAction,
}: {
  openTab: 'locks' | 'targets' | 'intervention' | null;
  payload: PrincipalReportPayload;
  selTerm: string;
  onClose: () => void;
  onAction: (actionPayload: any) => Promise<void>;
}) {
  const [tab, setTab] = useState<'locks' | 'targets' | 'intervention'>(openTab || 'locks');
  const [formId, setFormId] = useState('3');
  const [termId, setTermId] = useState(selTerm || String(payload.terms[0]?.id || 3));
  const [examType, setExamType] = useState('End-Term');
  const [subjectId, setSubjectId] = useState(String(payload.subjects[0]?.id || 1));
  const [targetMean, setTargetMean] = useState('68');
  const [targetGrade, setTargetGrade] = useState('B');
  const [studentId, setStudentId] = useState(String(payload.students[0]?.id || ''));
  const [rubricLevel, setRubricLevel] = useState('BE');
  const [rawScore, setRawScore] = useState('35');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (openTab) setTab(openTab);
  }, [openTab]);

  useEffect(() => {
    if (selTerm) setTermId(selTerm);
  }, [selTerm]);

  if (!openTab) return null;

  const exec = async (p: any) => {
    setBusy(true);
    await onAction(p);
    setBusy(false);
  };

  return (
    <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-2xl overflow-hidden">
        <div className="px-5 py-3.5 bg-gradient-to-r from-indigo-50 via-purple-50 to-white border-b border-slate-200 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-black text-slate-900">Principal Governance & Database Actions</h3>
            <p className="text-[11px] text-slate-500">All updates persist live to Supabase with institutional audit logs</p>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-xl bg-white border border-slate-200 text-slate-500">
            <FiX size={16} />
          </button>
        </div>

        <div className="px-5 pt-3 flex gap-2 border-b border-slate-200 bg-slate-50">
          {[
            { k: 'locks', l: 'Marks Locks & Releases', icon: <FiLock size={12} /> },
            { k: 'targets', l: 'Set Class Targets', icon: <FiTarget size={12} /> },
            { k: 'intervention', l: 'Flag Academic Intervention', icon: <FiAlertTriangle size={12} /> },
          ].map((t) => (
            <button
              key={t.k}
              onClick={() => setTab(t.k as any)}
              className={`px-3 py-2 text-xs font-bold rounded-t-xl border-b-2 flex items-center gap-1.5 ${
                tab === t.k ? 'bg-white text-indigo-800 border-indigo-600' : 'text-slate-500 border-transparent'
              }`}
            >
              {t.icon} {t.l}
            </button>
          ))}
        </div>

        <div className="p-5 space-y-4 text-xs">
          {tab === 'locks' && (
            <div className="space-y-3">
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="text-[10px] font-black uppercase text-slate-500 block mb-1">Term</label>
                  <select value={termId} onChange={(e) => setTermId(e.target.value)} className="w-full p-2 border border-slate-200 rounded-xl">
                    {payload.terms.map((t) => <option key={t.id} value={t.id}>{t.term_name} ({t.year})</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-[10px] font-black uppercase text-slate-500 block mb-1">Form / Grade</label>
                  <select value={formId} onChange={(e) => setFormId(e.target.value)} className="w-full p-2 border border-slate-200 rounded-xl">
                    {payload.forms.map((f) => <option key={f.id} value={f.id}>{f.form_name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-[10px] font-black uppercase text-slate-500 block mb-1">Exam Series</label>
                  <select value={examType} onChange={(e) => setExamType(e.target.value)} className="w-full p-2 border border-slate-200 rounded-xl">
                    {['CAT 1', 'CAT 2', 'Mid-Term', 'End-Term', 'EXAM 1'].map((ex) => (
                      <option key={ex} value={ex}>{ex}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5 pt-2">
                <button
                  disabled={busy}
                  onClick={() => exec({ action: 'toggleLock', term_id: termId, form_id: formId, exam_type: examType, is_locked: true })}
                  className="py-2.5 px-3 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold flex items-center justify-center gap-1.5"
                >
                  <FiLock size={13} /> Lock Marks Entry
                </button>
                <button
                  disabled={busy}
                  onClick={() => exec({ action: 'toggleLock', term_id: termId, form_id: formId, exam_type: examType, is_locked: false })}
                  className="py-2.5 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold flex items-center justify-center gap-1.5"
                >
                  <FiUnlock size={13} /> Unlock Marks
                </button>
                <button
                  disabled={busy}
                  onClick={() => exec({ action: 'toggleRelease', term_id: termId, form_id: formId, exam_type: examType, is_released: true })}
                  className="py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold flex items-center justify-center gap-1.5"
                >
                  <FiCheckCircle size={13} /> Publish Portal Results
                </button>
                <button
                  disabled={busy}
                  onClick={() => exec({ action: 'toggleRelease', term_id: termId, form_id: formId, exam_type: examType, is_released: false })}
                  className="py-2.5 px-3 rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-900 font-bold"
                >
                  Hold Results
                </button>
              </div>
            </div>
          )}

          {tab === 'targets' && (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] font-black uppercase text-slate-500 block mb-1">Form / Grade</label>
                  <select value={formId} onChange={(e) => setFormId(e.target.value)} className="w-full p-2 border border-slate-200 rounded-xl">
                    {payload.forms.map((f) => <option key={f.id} value={f.id}>{f.form_name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-[10px] font-black uppercase text-slate-500 block mb-1">Subject</label>
                  <select value={subjectId} onChange={(e) => setSubjectId(e.target.value)} className="w-full p-2 border border-slate-200 rounded-xl">
                    {payload.subjects.map((s) => <option key={s.id} value={s.id}>{s.subject_name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-[10px] font-black uppercase text-slate-500 block mb-1">Target Mean (%)</label>
                  <input type="number" value={targetMean} onChange={(e) => setTargetMean(e.target.value)} className="w-full p-2 border border-slate-200 rounded-xl" />
                </div>
                <div>
                  <label className="text-[10px] font-black uppercase text-slate-500 block mb-1">Target KNEC Grade</label>
                  <select value={targetGrade} onChange={(e) => setTargetGrade(e.target.value)} className="w-full p-2 border border-slate-200 rounded-xl">
                    {Object.keys(GRADE_PALETTE).map((g) => <option key={g} value={g}>{g}</option>)}
                  </select>
                </div>
              </div>
              <button
                disabled={busy}
                onClick={() => exec({ action: 'upsertClassTarget', form_id: formId, term_id: termId, subject_id: subjectId, target_mean: targetMean, target_grade: targetGrade })}
                className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold"
              >
                Save Benchmark Target to `school_class_targets`
              </button>
            </div>
          )}

          {tab === 'intervention' && (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] font-black uppercase text-slate-500 block mb-1">Student</label>
                  <select value={studentId} onChange={(e) => setStudentId(e.target.value)} className="w-full p-2 border border-slate-200 rounded-xl">
                    {payload.students.map((s) => (
                      <option key={s.id} value={s.id}>{s.first_name} {s.last_name} (#{s.admission_number || s.admission_no})</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-[10px] font-black uppercase text-slate-500 block mb-1">Subject</label>
                  <select value={subjectId} onChange={(e) => setSubjectId(e.target.value)} className="w-full p-2 border border-slate-200 rounded-xl">
                    {payload.subjects.map((s) => <option key={s.id} value={s.id}>{s.subject_name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-[10px] font-black uppercase text-slate-500 block mb-1">Rubric Level</label>
                  <select value={rubricLevel} onChange={(e) => setRubricLevel(e.target.value)} className="w-full p-2 border border-slate-200 rounded-xl">
                    {['BE', 'AE', 'ME', 'EE'].map((l) => <option key={l} value={l}>{l}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-[10px] font-black uppercase text-slate-500 block mb-1">Score at Flag</label>
                  <input type="number" value={rawScore} onChange={(e) => setRawScore(e.target.value)} className="w-full p-2 border border-slate-200 rounded-xl" />
                </div>
              </div>
              <button
                disabled={busy}
                onClick={() => exec({ action: 'flagIntervention', student_id: studentId, subject_id: subjectId, term_id: termId, rubric_level_at_flag: rubricLevel, raw_score_at_flag: rawScore })}
                className="w-full py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold"
              >
                Create Active Flag in `cbc_intervention_flags`
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
