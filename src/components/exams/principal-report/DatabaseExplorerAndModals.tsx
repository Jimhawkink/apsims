'use client';
import React, { useState, useEffect, useMemo } from 'react';
import toast from 'react-hot-toast';
import { supabase } from '@/lib/supabase';
import {
  Database,
  Search,
  X,
  Table2,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Lock,
  Unlock,
  Target,
  AlertTriangle,
  MessageSquare,
  CheckCircle2,
  FileSpreadsheet,
  FileText,
  ArrowUpRight,
  Sparkles,
  Layers,
  Columns3,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  SlidersHorizontal,
  HeartPulse,
  Receipt,
  Send,
  BookOpen,
} from 'lucide-react';
import {
  PrincipalReportPayload,
  TableRegistryEntry,
  DOMAIN_COLORS,
  DOMAIN_THEMES,
  classifyTableDomain,
  getTableAppRoute,
  fmtKES,
  fmtDate,
  GRADE_PALETTE,
  formatTableTitle,
  buildLookupMaps,
  resolveFieldDisplay,
} from './types';
import { exportTableUltraExcel, exportTableCleanCsv } from './TableUltraExport';

function buildStudentQuickHrefLookup(payload?: PrincipalReportPayload | null): Map<string, string> {
  const lookup = new Map<string, string>();
  (payload?.students || []).forEach((s: any) => {
    if (!s?.id) return;
    const href = `/dashboard/students/${s.id}`;
    if (s.admission_number) lookup.set(String(s.admission_number).trim().toUpperCase(), href);
    const full = `${s.first_name || ''} ${s.last_name || ''}`.trim().toUpperCase();
    if (full) lookup.set(full, href);
  });
  return lookup;
}

function getPreviewLinkHref(
  tableName: string,
  fieldLabel: string,
  fieldVal: string,
  studentHrefMap: Map<string, string>
): string | undefined {
  const k = fieldLabel.toLowerCase();
  const v = String(fieldVal || '').trim();
  if (!v || v === '—' || v === '-') return undefined;

  if (k.includes('student') || (tableName === 'school_students' && (k.includes('name') || k.includes('admission')))) {
    const admMatch = v.match(/#([A-Z0-9/_-]{3,})/i);
    if (admMatch) {
      const admKey = admMatch[1].replace(/\.+$/, '').toUpperCase();
      for (const [kAdm, href] of studentHrefMap.entries()) {
        if (kAdm.startsWith(admKey)) return href;
      }
    }
    const namePart = v.split('(')[0].replace(/\.+$/, '').trim().toUpperCase();
    if (namePart) {
      for (const [kName, href] of studentHrefMap.entries()) {
        if (kName.startsWith(namePart)) return href;
      }
    }
    return '/dashboard/students';
  }
  if (k.includes('teacher') || k.includes('staff') || k.includes('assigned')) {
    return tableName === 'school_subject_teachers' ? '/dashboard/teacher-subjects' : '/dashboard/teachers/performance';
  }
  if (k.includes('subject') || k.includes('kcse')) return '/dashboard/subjects';
  if (k.includes('mpesa') || k.includes('receipt') || k.includes('checkout') || k.includes('reference')) {
    return tableName === 'school_mpesa_transactions' ? '/dashboard/fees/mpesa-reconciliation' : '/dashboard/fees/payments';
  }
  if (k.includes('vote')) return '/dashboard/fees/vote-heads';
  if (k.includes('pathway')) return '/dashboard/cbc/senior-school';
  if (k.includes('scheme')) return '/dashboard/schemes';
  if (k.includes('supplier') || k.includes('po ')) return '/dashboard/procurement';
  if (k.includes('store') || k.includes('issuance')) return '/dashboard/stores/ultra';
  if (k.includes('asset')) return '/dashboard/assets/ultra';
  if (k.includes('payroll') || k.includes('salary') || k.includes('net pay')) return '/dashboard/payroll';
  if (k.includes('learning') || k.includes('strand')) return '/dashboard/curriculum/cbc-tracking';
  return undefined;
}

function getPreviewValueStyle(val: string): string {
  const s = String(val || '').trim();
  if (/^KES\s/i.test(s)) return 'bg-emerald-100 text-emerald-900 border border-emerald-300 px-1.5 py-0.5 rounded-md font-black';
  if (/^(Yes|Active|Success|Completed|Paid|Approved|Issued|Filed|Resolved|Good|Excellent|EE|ISSUANCE_VERIFIED)$/i.test(s)) {
    return 'bg-emerald-100 text-emerald-800 border border-emerald-300 px-1.5 py-0.5 rounded-md font-extrabold';
  }
  if (/^(Pending|Processing|Draft|In Progress|Minor|ME)$/i.test(s)) {
    return 'bg-amber-100 text-amber-900 border border-amber-300 px-1.5 py-0.5 rounded-md font-extrabold';
  }
  if (/^(No|Inactive|Failed|Cancelled|Locked|Open|Critical|BE|Rejected)$/i.test(s)) {
    return 'bg-rose-100 text-rose-800 border border-rose-300 px-1.5 py-0.5 rounded-md font-extrabold';
  }
  return 'text-slate-900 font-bold';
}

function getRowActionLink(tableName: string, rawRow: any): { label: string; href: string } {
  if (tableName === 'school_students' && rawRow?.id) {
    return { label: 'Student File', href: `/dashboard/students/${rawRow.id}` };
  }
  if (tableName === 'school_fee_payments' || tableName === 'school_fee_payment_allocations') {
    return { label: 'Fee Ledger', href: '/dashboard/fees/payments' };
  }
  if (tableName === 'school_mpesa_transactions') {
    return { label: 'M-Pesa Recon', href: '/dashboard/fees/mpesa-reconciliation' };
  }
  if (tableName === 'school_subject_teachers') {
    return { label: 'Assignments', href: '/dashboard/teacher-subjects' };
  }
  if (/payroll/.test(tableName)) return { label: 'Payroll', href: '/dashboard/payroll' };
  if (/teacher|staff|appraisal|cpd/.test(tableName)) return { label: 'Teacher Hub', href: '/dashboard/teachers/performance' };
  const sid = rawRow?.student_id || rawRow?.linked_student_id;
  if (sid && Number(sid) > 0) {
    return { label: 'Student File', href: `/dashboard/students/${sid}` };
  }
  return getTableAppRoute(tableName);
}

/* ═════════════════════════════════════════════════════════════════════════════
   1. ALL-TABLES LIVE DATABASE CARDS & EXPLORER (VISIBLE ON MASTER & EXPLORER)
═════════════════════════════════════════════════════════════════════════════ */
export function AllDatabaseTablesExplorer({
  registry,
  mode,
  payload,
  onInspectTable,
}: {
  registry: TableRegistryEntry[];
  mode: string;
  payload?: PrincipalReportPayload | null;
  onInspectTable: (table: string) => void;
}) {
  const [search, setSearch] = useState('');
  const [domainFilter, setDomainFilter] = useState<string>('ALL');
  const [onlyPopulated, setOnlyPopulated] = useState<boolean>(true);
  const [showAllCards, setShowAllCards] = useState<boolean>(true);
  const [page, setPage] = useState(0);
  const [exportingTable, setExportingTable] = useState<string | null>(null);

  const studentHrefMap = useMemo(() => buildStudentQuickHrefLookup(payload), [payload]);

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

  const handleCardUltraExcel = async (e: React.MouseEvent, tableName: string) => {
    e.stopPropagation();
    if (exportingTable) return;
    setExportingTable(tableName);
    try {
      const count = await exportTableUltraExcel({ tableName, payload });
      toast.success(`Ultra Excel exported (${count} rows from ${formatTableTitle(tableName)})`);
    } catch (err: any) {
      toast.error(err?.message || `Could not export ${tableName}`);
    } finally {
      setExportingTable(null);
    }
  };

  return (
    <div className="bg-white rounded-3xl border border-indigo-200/80 shadow-lg overflow-hidden">
      {/* Bright Ultra Executive Explorer Header */}
      <div className="px-5 py-3.5 bg-gradient-to-r from-indigo-600 via-blue-600 to-cyan-500 text-white flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="w-10 h-10 rounded-2xl bg-white/20 backdrop-blur-sm border border-white/30 text-white flex items-center justify-center shadow-md">
            <Database size={18} />
          </span>
          <div>
            <h3 className="text-xs sm:text-sm font-black uppercase tracking-wider flex items-center gap-1.5">
              <span>XXI. Complete Institutional Database Cards — Live Datagrids &amp; Deep Links</span>
              <Sparkles size={14} className="text-yellow-300" />
            </h3>
            <p className="text-[11px] text-white/90 font-medium">
              Sync Mode:{' '}
              <span className="font-black px-1.5 py-0.5 rounded bg-white/20">
                {mode === 'service_role' ? 'Full Service-Role API' : 'Direct Client Sync'}
              </span>{' '}
              · Showing {filtered.length} tables ({registry.filter((r) => r.count > 0).length} populated of {registry.length} total tables)
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-white/80" size={13} />
            <input
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(0); }}
              placeholder="Search table, field or value..."
              className="pl-8 pr-7 py-1.5 text-xs bg-white/20 backdrop-blur-sm border border-white/30 rounded-full text-white placeholder:text-white/75 focus:outline-none focus:bg-white focus:text-slate-900 focus:placeholder:text-slate-400 w-56 transition-all"
            />
            {search && (
              <button
                onClick={() => { setSearch(''); setPage(0); }}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-white/80 hover:text-white"
              >
                <X size={12} />
              </button>
            )}
          </div>

          <button
            onClick={() => { setShowAllCards((v) => !v); setPage(0); }}
            className="px-3.5 py-1.5 text-xs font-extrabold rounded-full bg-white/20 hover:bg-white/30 backdrop-blur-sm border border-white/30 text-white inline-flex items-center gap-1.5 transition-all"
          >
            <Layers size={12} />
            <span>{showAllCards ? 'Paginate (24)' : `Expand All (${filtered.length})`}</span>
          </button>

          <button
            onClick={() => { setOnlyPopulated((v) => !v); setPage(0); }}
            className={`px-3.5 py-1.5 text-xs font-extrabold rounded-full border inline-flex items-center gap-1.5 transition-all shadow-sm ${
              onlyPopulated
                ? 'bg-emerald-400 hover:bg-emerald-300 border-emerald-200 text-emerald-950'
                : 'bg-white text-indigo-700 border-white hover:bg-indigo-50'
            }`}
          >
            <Sparkles size={12} />
            <span>
              {onlyPopulated
                ? `Populated Only (${registry.filter((r) => r.count > 0).length})`
                : `All Schema (${registry.length})`}
            </span>
          </button>
        </div>
      </div>

      {/* Bright Domain Filter Pills */}
      <div className="px-4 py-2.5 bg-gradient-to-r from-indigo-50/80 via-sky-50/70 to-emerald-50/70 border-b border-indigo-100 flex flex-wrap gap-1.5">
        <button
          onClick={() => { setDomainFilter('ALL'); setPage(0); }}
          className={`px-3 py-1 rounded-full text-[10px] font-black transition-all shadow-sm ${
            domainFilter === 'ALL'
              ? 'bg-gradient-to-r from-indigo-600 to-blue-600 text-white'
              : 'bg-white text-indigo-700 border border-indigo-200 hover:bg-indigo-50'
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
              style={
                active
                  ? { background: dc.badge, color: '#fff', borderColor: dc.badge }
                  : { background: '#fff', color: dc.text, borderColor: dc.border }
              }
              className="px-3 py-1 rounded-full text-[10px] font-extrabold border shadow-sm hover:scale-[1.02] transition-all"
            >
              {d} ({cnt})
            </button>
          );
        })}
      </div>

      {/* Bright Jewel Multi-Column Cards */}
      <div className="p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 bg-gradient-to-b from-slate-50 to-indigo-50/30">
        {paged.map((entry) => {
          const dc = DOMAIN_COLORS[entry.domain] || DOMAIN_COLORS['Governance & System'];
          const theme = DOMAIN_THEMES[entry.domain] || DOMAIN_THEMES['Governance & System'];
          const cardTitle = entry.title || formatTableTitle(entry.table);
          const previews = entry.previewRows || [];
          const appRoute = getTableAppRoute(entry.table);
          const isExporting = exportingTable === entry.table;

          return (
            <div
              key={entry.table}
              onClick={() => onInspectTable(entry.table)}
              className={`rounded-2xl border-2 ${theme.cardBorderClass} ${theme.cardBgClass} p-3 cursor-pointer transition-all duration-200 hover:-translate-y-0.5 hover:shadow-xl flex flex-col justify-between`}
            >
              <div className="space-y-2.5">
                {/* Vivid Jewel Header Ribbon */}
                <div className={`rounded-xl px-3 py-2.5 ${theme.heroGradClass} text-white shadow-md flex items-start justify-between gap-2`}>
                  <div className="min-w-0">
                    <div className="text-xs font-black leading-tight truncate drop-shadow-sm" title={cardTitle}>
                      {cardTitle}
                    </div>
                    <div className="font-mono text-[10px] text-white/85 truncate mt-0.5" title={entry.table}>
                      {entry.table}
                    </div>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-black shrink-0 tabular-nums border ${
                      entry.count > 0
                        ? 'bg-white text-emerald-700 border-white shadow-sm'
                        : 'bg-white/25 text-white border-white/40'
                    }`}
                  >
                    {entry.count.toLocaleString()} rows
                  </span>
                </div>

                <div className="flex items-center justify-between gap-2 px-0.5">
                  <span
                    style={{ background: dc.bg, color: dc.text, borderColor: dc.border }}
                    className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border text-[9px] font-black"
                  >
                    <Sparkles size={9} />
                    {entry.domain}
                  </span>
                  <span className="text-[10px] font-extrabold text-slate-600 bg-white/90 px-2 py-0.5 rounded-full border border-slate-200/80">
                    {entry.columns.length} cols
                  </span>
                </div>

                {/* Live Sample Row Values with Bright Pills & Direct Links */}
                {previews.length > 0 ? (
                  <div className="space-y-1.5 pt-0.5">
                    {previews.slice(0, 2).map((row, rIdx) => {
                      const kvs = Object.entries(row).slice(0, 3);
                      return (
                        <div key={rIdx} className="p-2 rounded-xl bg-white/95 border border-white shadow-sm text-[10px] space-y-1">
                          {kvs.map(([k, v]) => {
                            const valStr = String(v);
                            const deepHref = getPreviewLinkHref(entry.table, k, valStr, studentHrefMap);
                            const valStyle = getPreviewValueStyle(valStr);
                            return (
                              <div key={k} className="flex items-center justify-between gap-2">
                                <span className="text-slate-500 font-bold truncate capitalize shrink-0 max-w-[92px]">
                                  {k.replace(/_/g, ' ')}:
                                </span>
                                {deepHref ? (
                                  <a
                                    href={deepHref}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    onClick={(e) => e.stopPropagation()}
                                    title={`Open live record in ${deepHref}`}
                                    className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-indigo-50 hover:bg-indigo-100 text-indigo-700 hover:text-indigo-950 font-black border border-indigo-200 truncate max-w-[155px] transition-colors"
                                  >
                                    <span className="truncate">{valStr}</span>
                                    <ArrowUpRight size={10} className="shrink-0" />
                                  </a>
                                ) : (
                                  <span className={`${valStyle} truncate max-w-[155px]`} title={valStr}>
                                    {valStr}
                                  </span>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-[10px] text-slate-600 italic py-2 px-1.5 bg-white/70 rounded-xl">
                    {entry.count === 0 ? 'Ready for data entry · Click to inspect schema' : 'Click to launch live interactive datagrid'}
                  </p>
                )}
              </div>

              {/* Ultra-Modern 3-Action Pill Footer */}
              <div className="pt-2.5 mt-2.5 border-t border-white/80 flex items-center justify-between gap-1.5">
                <a
                  href={appRoute.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={(e) => e.stopPropagation()}
                  className="px-2.5 py-1 rounded-full bg-white hover:bg-indigo-50 border border-indigo-200 text-indigo-700 text-[10px] font-black inline-flex items-center gap-1 shadow-sm truncate max-w-[110px] transition-all"
                  title={`Open live ${appRoute.label} module`}
                >
                  <span className="truncate">{appRoute.label}</span>
                  <ArrowUpRight size={11} className="shrink-0" />
                </a>

                <div className="flex items-center gap-1 shrink-0">
                  {entry.count > 0 && (
                    <button
                      type="button"
                      onClick={(e) => handleCardUltraExcel(e, entry.table)}
                      disabled={isExporting}
                      title="Export Full Ultra Colorful Excel (.xlsx)"
                      className="px-2.5 py-1 rounded-full bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-white text-[10px] font-black inline-flex items-center gap-1 shadow-sm disabled:opacity-60 transition-all"
                    >
                      <FileSpreadsheet size={11} />
                      <span>{isExporting ? '...' : 'Excel'}</span>
                    </button>
                  )}
                  <span className="px-2.5 py-1 rounded-full bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-700 hover:to-blue-700 text-white text-[10px] font-black inline-flex items-center gap-1 shadow-sm">
                    <Table2 size={11} />
                    <span>Grid</span>
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {totalPages > 1 && (
        <div className="px-5 py-3 bg-gradient-to-r from-indigo-50 via-white to-sky-50 border-t border-indigo-100 flex items-center justify-between text-xs">
          <span className="text-[11px] text-indigo-900 font-extrabold">
            Showing {paged.length} of {filtered.length} tables (Page {page + 1} / {totalPages})
          </span>
          <div className="flex items-center gap-1.5">
            <button
              disabled={page === 0}
              onClick={() => setPage((p) => Math.max(0, p - 1))}
              className="px-3 py-1 rounded-full bg-white border border-indigo-200 text-indigo-700 hover:bg-indigo-50 disabled:opacity-40 font-black inline-flex items-center gap-1 shadow-sm"
            >
              <ChevronLeft size={13} /> Prev
            </button>
            <button
              disabled={page >= totalPages - 1}
              onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
              className="px-3 py-1 rounded-full bg-indigo-600 hover:bg-indigo-700 text-white disabled:opacity-40 font-black inline-flex items-center gap-1 shadow-sm"
            >
              Next <ChevronRight size={13} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

/* ═════════════════════════════════════════════════════════════════════════════
   2. DYNAMIC ULTRA DATAGRID MODAL (ANY TABLE IN SUPABASE — ZERO TOP GAP)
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
  const [compactRows, setCompactRows] = useState(false);
  const [modalSearch, setModalSearch] = useState('');
  const [sortCol, setSortCol] = useState<string | null>(null);
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const [exportBusy, setExportBusy] = useState<'excel' | 'csv' | null>(null);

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
    setSortCol(null);
  }, [tableName]);

  const rawCols = useMemo(() => (rows.length > 0 ? Object.keys(rows[0]) : []), [rows]);

  const cols = useMemo(() => {
    if (showRawCols) return rawCols;
    const technicalSkip = new Set(['id', 'created_at', 'updated_at', 'entered_at', 'last_modified_at', 'tenant_id', 'raw_callback']);
    const visible = rawCols.filter((c) => {
      if (technicalSkip.has(c)) return false;
      const hasAnyValue = rows.some((r) => r[c] !== null && r[c] !== undefined && String(r[c]).trim() !== '');
      return hasAnyValue;
    });
    return visible.length > 0 ? visible : rawCols;
  }, [rawCols, rows, showRawCols]);

  const resolvedRows = useMemo(() => {
    return rows.map((r) => {
      const cells: Record<string, ReturnType<typeof resolveFieldDisplay>> = {};
      cols.forEach((c) => {
        cells[c] = resolveFieldDisplay(c, r[c], maps, showRawCols);
      });
      return { raw: r, cells };
    });
  }, [rows, cols, maps, showRawCols]);

  const filteredAndSorted = useMemo(() => {
    const q = modalSearch.trim().toLowerCase();
    const base = q
      ? resolvedRows.filter(({ cells }) =>
          Object.values(cells).some((cell) => cell.text.toLowerCase().includes(q))
        )
      : resolvedRows;

    if (!sortCol) return base;
    return [...base].sort((a, b) => {
      const ca = a.cells[sortCol];
      const cb = b.cells[sortCol];
      if (ca?.numericMoney !== undefined && cb?.numericMoney !== undefined) {
        return sortDir === 'asc' ? ca.numericMoney - cb.numericMoney : cb.numericMoney - ca.numericMoney;
      }
      const va = String(ca?.text || '');
      const vb = String(cb?.text || '');
      const na = Number(va);
      const nb = Number(vb);
      if (va !== '' && vb !== '' && Number.isFinite(na) && Number.isFinite(nb)) {
        return sortDir === 'asc' ? na - nb : nb - na;
      }
      return sortDir === 'asc' ? va.localeCompare(vb) : vb.localeCompare(va);
    });
  }, [resolvedRows, modalSearch, sortCol, sortDir]);

  if (!tableName) return null;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const tableEntry = payload?.tableRegistry?.find((r) => r.table === tableName);
  const domain = tableEntry?.domain || classifyTableDomain(tableName);
  const dc = DOMAIN_COLORS[domain] || DOMAIN_COLORS['Governance & System'];
  const theme = DOMAIN_THEMES[domain] || DOMAIN_THEMES['Governance & System'];
  const appRoute = getTableAppRoute(tableName);
  const solidAccent = theme.accent;

  const toggleSort = (col: string) => {
    if (sortCol !== col) {
      setSortCol(col);
      setSortDir('asc');
    } else if (sortDir === 'asc') {
      setSortDir('desc');
    } else {
      setSortCol(null);
    }
  };

  const handleUltraExcel = async () => {
    if (exportBusy) return;
    setExportBusy('excel');
    try {
      const preloaded = modalSearch.trim().length > 0
        ? filteredAndSorted.map((r) => r.raw)
        : rows.length >= total && total > 0
          ? rows
          : undefined;
      const count = await exportTableUltraExcel({
        tableName,
        payload,
        showRawCols,
        preloadedRows: preloaded,
      });
      toast.success(`Ultra Colorful Excel downloaded (${count} rows)`);
    } catch (err: any) {
      toast.error(err?.message || 'Excel export failed');
    } finally {
      setExportBusy(null);
    }
  };

  const handleCleanCsv = async () => {
    if (exportBusy) return;
    setExportBusy('csv');
    try {
      const preloaded = modalSearch.trim().length > 0
        ? filteredAndSorted.map((r) => r.raw)
        : rows.length >= total && total > 0
          ? rows
          : undefined;
      const count = await exportTableCleanCsv({
        tableName,
        payload,
        showRawCols,
        preloadedRows: preloaded,
      });
      toast.success(`UTF-8 CSV downloaded (${count} rows)`);
    } catch (err: any) {
      toast.error(err?.message || 'CSV export failed');
    } finally {
      setExportBusy(null);
    }
  };

  const statusToneClasses: Record<'emerald' | 'amber' | 'rose' | 'indigo', string> = {
    emerald: 'bg-emerald-100 text-emerald-800 border-emerald-300',
    amber: 'bg-amber-100 text-amber-900 border-amber-300',
    rose: 'bg-rose-100 text-rose-800 border-rose-300',
    indigo: 'bg-indigo-100 text-indigo-800 border-indigo-300',
  };

  const cellPad = compactRows ? 'py-1.5 px-2.5' : 'py-2.5 px-3';

  return (
    /* Top-flush dock (pt-0) eliminates ALL blank space above the modal */
    <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm z-50 flex items-start justify-center pt-0 px-0 sm:px-3 pb-2">
      <div className="bg-white rounded-b-2xl rounded-t-none border-x border-b border-indigo-200 shadow-2xl w-full max-w-[97vw] h-[97vh] flex flex-col overflow-hidden">
        {/* Super-Bright Jewel Gradient Hero Bar (Zero Dead Space) */}
        <div className={`px-4 py-2.5 ${theme.heroGradClass} text-white flex flex-wrap items-center justify-between gap-2.5 shadow-sm`}>
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-9 h-9 rounded-xl bg-white/20 backdrop-blur-sm border border-white/30 flex items-center justify-center shrink-0 shadow-sm">
              <Table2 size={17} />
            </span>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-sm sm:text-base font-black tracking-tight truncate drop-shadow-sm">
                  {formatTableTitle(tableName)}
                </h3>
                <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded-full bg-white/20 border border-white/30">
                  {tableName}
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-white text-indigo-900 text-[10px] font-black shadow-sm inline-flex items-center gap-1">
                  <Sparkles size={10} className="text-amber-500" />
                  {domain}
                </span>
              </div>
              <p className="text-[11px] text-white/90 font-semibold truncate">
                Showing {filteredAndSorted.length} of {total.toLocaleString()} live records · Click headers to sort · Click any Open link to launch real APSIMS file
              </p>
            </div>
          </div>

          {/* Ultra Modern Glass Pill Controls */}
          <div className="flex flex-wrap items-center gap-1.5">
            <div className="relative">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 text-white/85" size={12} />
              <input
                value={modalSearch}
                onChange={(e) => setModalSearch(e.target.value)}
                placeholder="Search rows..."
                className="pl-7 pr-6 py-1.5 text-xs bg-white/20 backdrop-blur-sm border border-white/35 rounded-full text-white placeholder:text-white/80 focus:outline-none focus:bg-white focus:text-slate-900 focus:placeholder:text-slate-400 w-36 sm:w-44 transition-all"
              />
              {modalSearch && (
                <button
                  onClick={() => setModalSearch('')}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-white/80 hover:text-white"
                >
                  <X size={11} />
                </button>
              )}
            </div>

            <a
              href={appRoute.href}
              target="_blank"
              rel="noopener noreferrer"
              className="px-3 py-1.5 rounded-full bg-white text-indigo-700 hover:bg-indigo-50 text-xs font-black inline-flex items-center gap-1 shadow-sm transition-all"
            >
              <span>Open {appRoute.label}</span>
              <ArrowUpRight size={13} />
            </a>

            <button
              onClick={() => setCompactRows((v) => !v)}
              title="Toggle Row Density"
              className={`px-2.5 py-1.5 rounded-full text-xs font-extrabold border inline-flex items-center gap-1 transition-all ${
                compactRows
                  ? 'bg-amber-300 border-amber-200 text-amber-950 shadow-sm'
                  : 'bg-white/20 border-white/30 text-white hover:bg-white/30'
              }`}
            >
              <SlidersHorizontal size={12} />
              <span className="hidden sm:inline">{compactRows ? 'Compact' : 'Comfy'}</span>
            </button>

            <button
              onClick={() => setShowRawCols((v) => !v)}
              className={`px-3 py-1.5 rounded-full text-xs font-extrabold border inline-flex items-center gap-1.5 transition-all ${
                showRawCols
                  ? 'bg-yellow-300 border-yellow-200 text-slate-950 shadow-sm'
                  : 'bg-white/20 border-white/30 text-white hover:bg-white/30'
              }`}
            >
              <Columns3 size={12} />
              <span>{showRawCols ? 'Raw Cols' : 'Smart Cols'}</span>
            </button>

            {filteredAndSorted.length > 0 && (
              <>
                <button
                  onClick={handleUltraExcel}
                  disabled={exportBusy !== null}
                  className="px-3.5 py-1.5 rounded-full bg-gradient-to-r from-emerald-400 via-green-300 to-teal-300 hover:from-emerald-300 hover:to-teal-200 text-emerald-950 text-xs font-black inline-flex items-center gap-1.5 shadow-md disabled:opacity-60 transition-all"
                  title="Exports ALL records with colorful jewel headers, KES formatting, auto-fit widths & totals"
                >
                  <FileSpreadsheet size={13} />
                  <span>{exportBusy === 'excel' ? 'Building...' : 'Ultra Excel (.xlsx)'}</span>
                </button>
                <button
                  onClick={handleCleanCsv}
                  disabled={exportBusy !== null}
                  className="px-3 py-1.5 rounded-full bg-white/20 hover:bg-white/30 backdrop-blur-sm border border-white/35 text-white text-xs font-extrabold inline-flex items-center gap-1 disabled:opacity-60 transition-all"
                  title="UTF-8 BOM CSV with clean symbols"
                >
                  <FileText size={12} />
                  <span>{exportBusy === 'csv' ? '...' : 'CSV'}</span>
                </button>
              </>
            )}

            <button
              onClick={onClose}
              aria-label="Close modal"
              className="p-1.5 rounded-full bg-white/25 hover:bg-rose-500 border border-white/40 text-white transition-all shadow-sm"
            >
              <X size={16} />
            </button>
          </div>
        </div>

        {/* Zero top padding so sticky bright header sits flush at y=0 and rows never bleed above it */}
        <div className="flex-1 overflow-auto p-0 bg-white relative">
          {loading ? (
            <div className="py-16 px-4 text-center text-indigo-600 text-xs font-bold flex flex-col items-center gap-2">
              <Sparkles className="animate-spin" size={20} />
              <span>Loading live records from `{tableName}`...</span>
            </div>
          ) : errMsg ? (
            <div className="m-4 p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">{errMsg}</div>
          ) : filteredAndSorted.length === 0 ? (
            <div className="py-16 px-4 text-center text-slate-400 text-xs italic">
              {rows.length === 0 ? `Table \`${tableName}\` currently contains 0 rows.` : 'No rows match your search filter.'}
            </div>
          ) : (
            <table className="w-full text-xs border-collapse">
              <thead
                className={`sticky top-0 z-30 shadow-md ${theme.theadGradClass} text-white`}
                style={{ backgroundColor: solidAccent }}
              >
                <tr>
                  <th className="py-2.5 px-3 text-left font-black text-white uppercase whitespace-nowrap text-[10px] tracking-wider border-b border-white/25">
                    #
                  </th>
                  <th className="py-2.5 px-3 text-left font-black text-white uppercase whitespace-nowrap text-[10px] tracking-wider border-b border-white/25">
                    Open File
                  </th>
                  {cols.map((c) => {
                    const hdr = resolvedRows[0]?.cells[c]?.header || c;
                    const activeSort = sortCol === c;
                    return (
                      <th
                        key={c}
                        onClick={() => toggleSort(c)}
                        title={`Sort by ${showRawCols ? c : hdr}`}
                        className="py-2.5 px-3 text-left font-black text-white uppercase whitespace-nowrap text-[10px] tracking-wider border-b border-white/25 cursor-pointer hover:bg-white/15 select-none transition-colors"
                      >
                        <span className="inline-flex items-center gap-1">
                          <span>{showRawCols ? c : hdr}</span>
                          {activeSort ? (
                            sortDir === 'asc' ? <ArrowUp size={11} className="text-yellow-300" /> : <ArrowDown size={11} className="text-yellow-300" />
                          ) : (
                            <ArrowUpDown size={10} className="opacity-55" />
                          )}
                        </span>
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/80">
                {filteredAndSorted.map(({ raw, cells }, i) => {
                  const rowAction = getRowActionLink(tableName, raw);
                  return (
                    <tr key={raw.id || i} className="odd:bg-white even:bg-indigo-50/35 hover:bg-sky-100/60 transition-colors">
                      <td className={`${cellPad} text-[10px] font-black text-slate-500 tabular-nums whitespace-nowrap`}>
                        {page * PAGE_SIZE + i + 1}
                      </td>
                      <td className={`${cellPad} whitespace-nowrap`}>
                        <a
                          href={rowAction.href}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-2.5 py-1 rounded-full bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-700 hover:to-blue-700 text-white text-[10px] font-black inline-flex items-center gap-1 shadow-sm transition-all"
                          title={`Open live file in ${rowAction.label}`}
                        >
                          <span>{rowAction.label}</span>
                          <ArrowUpRight size={11} />
                        </a>
                      </td>
                      {cols.map((c) => {
                        const cell = cells[c];
                        if (cell?.boolBadge) {
                          return (
                            <td key={c} className={`${cellPad} whitespace-nowrap`}>
                              <span
                                className={`px-2.5 py-0.5 rounded-full text-[10px] font-black border ${
                                  cell.boolBadge.positive
                                    ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                                    : 'bg-rose-100 text-rose-800 border-rose-300'
                                }`}
                              >
                                {cell.boolBadge.label}
                              </span>
                            </td>
                          );
                        }
                        if (cell?.numericMoney !== undefined) {
                          return (
                            <td key={c} className={`${cellPad} whitespace-nowrap`}>
                              <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-900 border border-emerald-300 text-[11px] font-black tabular-nums">
                                {cell.text}
                              </span>
                            </td>
                          );
                        }
                        const directStudentHref =
                          tableName === 'school_students' &&
                          raw?.id &&
                          (c === 'id' || c === 'admission_number' || c === 'first_name' || c === 'last_name')
                            ? `/dashboard/students/${raw.id}`
                            : cell?.linkHref;

                        if (directStudentHref && cell?.text && cell.text !== '—') {
                          return (
                            <td key={c} className={`${cellPad} whitespace-nowrap max-w-[260px]`}>
                              <a
                                href={directStudentHref}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-indigo-100 hover:bg-indigo-200 text-indigo-800 border border-indigo-300 font-extrabold text-[11px] max-w-full transition-colors"
                                title={`Open ${cell.text} in ${directStudentHref}`}
                              >
                                <span className="truncate">{cell.text}</span>
                                <ArrowUpRight size={11} className="shrink-0" />
                              </a>
                            </td>
                          );
                        }
                        if (cell?.statusTone) {
                          return (
                            <td key={c} className={`${cellPad} whitespace-nowrap`}>
                              <span className={`px-2.5 py-0.5 rounded-full border text-[10px] font-black ${statusToneClasses[cell.statusTone]}`}>
                                {cell.text}
                              </span>
                            </td>
                          );
                        }
                        return (
                          <td key={c} className={`${cellPad} text-slate-900 max-w-[260px] truncate text-[11px] font-semibold`} title={cell?.text || '—'}>
                            {cell?.text || '—'}
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>

        {/* Ultra Bright Bottom Bar */}
        <div className="px-4 py-2.5 bg-gradient-to-r from-indigo-50 via-white to-emerald-50 border-t border-indigo-100 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 text-[11px] font-extrabold text-indigo-950">
            <span className="px-2.5 py-0.5 rounded-full bg-indigo-100 text-indigo-800 border border-indigo-200">
              Page {page + 1} / {totalPages}
            </span>
            <span className="text-slate-600">{total.toLocaleString()} total records</span>
            {sortCol && (
              <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 border border-amber-200 text-[10px]">
                Sorted: {sortCol} ({sortDir.toUpperCase()})
              </span>
            )}
          </div>
          <div className="flex items-center gap-1.5">
            <button
              disabled={page === 0}
              onClick={() => setPage(0)}
              className="p-1.5 rounded-full bg-white border border-indigo-200 text-indigo-700 hover:bg-indigo-50 disabled:opacity-40 shadow-sm"
              title="First Page"
            >
              <ChevronsLeft size={14} />
            </button>
            <button
              disabled={page === 0}
              onClick={() => setPage((p) => Math.max(0, p - 1))}
              className="px-3 py-1 rounded-full bg-white border border-indigo-200 text-indigo-700 hover:bg-indigo-50 disabled:opacity-40 font-black inline-flex items-center gap-1 shadow-sm"
            >
              <ChevronLeft size={13} /> Prev
            </button>
            <button
              disabled={page >= totalPages - 1}
              onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
              className="px-3 py-1 rounded-full bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-700 hover:to-blue-700 text-white disabled:opacity-40 font-black inline-flex items-center gap-1 shadow-sm"
            >
              Next <ChevronRight size={13} />
            </button>
            <button
              disabled={page >= totalPages - 1}
              onClick={() => setPage(totalPages - 1)}
              className="p-1.5 rounded-full bg-white border border-indigo-200 text-indigo-700 hover:bg-indigo-50 disabled:opacity-40 shadow-sm"
              title="Last Page"
            >
              <ChevronsRight size={14} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ═════════════════════════════════════════════════════════════════════════════
   3. STUDENT 360° EXECUTIVE DOSSIER MODAL (ZERO TOP GAP + BRIGHT JEWEL UI)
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
    <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm z-50 flex items-start justify-center pt-0 px-0 sm:px-3 pb-2">
      <div className="bg-white rounded-b-2xl rounded-t-none border-x border-b border-indigo-200 shadow-2xl w-full max-w-5xl max-h-[96vh] flex flex-col overflow-hidden">
        <div className="px-5 py-3 bg-gradient-to-r from-indigo-600 via-violet-500 to-sky-500 text-white flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-white text-indigo-700 font-black text-base flex items-center justify-center shadow-md">
              {(student.first_name?.[0] || '') + (student.last_name?.[0] || '')}
            </div>
            <div>
              <h3 className="text-base font-black tracking-tight flex items-center gap-1.5">
                <span>{student.first_name} {student.middle_name || ''} {student.last_name}</span>
                <Sparkles size={14} className="text-yellow-300" />
              </h3>
              <p className="text-xs text-white/90 font-semibold">
                Adm #{student.admission_number || student.admission_no || student.id} · {formName} {streamName} · {student.gender || '—'} · Guardian: {student.guardian_name || '—'} ({student.guardian_phone || '—'})
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <a
              href={`/dashboard/students/${student.id}`}
              target="_blank"
              rel="noopener noreferrer"
              className="px-3.5 py-1.5 rounded-full bg-white text-indigo-700 hover:bg-indigo-50 text-xs font-black inline-flex items-center gap-1 shadow-sm"
            >
              <span>Open Student File</span>
              <ArrowUpRight size={13} />
            </a>
            <button
              onClick={onClose}
              className="p-2 rounded-full bg-white/25 hover:bg-rose-500 border border-white/35 text-white transition-all"
            >
              <X size={16} />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4 bg-gradient-to-b from-indigo-50/30 to-white">
          {/* Bright Jewel 360 KPI Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3.5 rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-600 text-white shadow-md">
              <div className="text-[10px] font-black uppercase text-white/85">8-4-4 Entries</div>
              <div className="text-2xl font-black mt-0.5">{stuMarks.length}</div>
            </div>
            <div className="p-3.5 rounded-2xl bg-gradient-to-br from-cyan-500 to-sky-600 text-white shadow-md">
              <div className="text-[10px] font-black uppercase text-white/85">CBC Assessments</div>
              <div className="text-2xl font-black mt-0.5">{stuCbc.length}</div>
            </div>
            <div className="p-3.5 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-md">
              <div className="text-[10px] font-black uppercase text-white/85">Total Fees Paid</div>
              <div className="text-2xl font-black tabular-nums mt-0.5">{fmtKES(totalFeePaid)}</div>
            </div>
            <div className="p-3.5 rounded-2xl bg-gradient-to-br from-rose-500 to-pink-600 text-white shadow-md">
              <div className="text-[10px] font-black uppercase text-white/85">Discipline / Clinic</div>
              <div className="text-2xl font-black mt-0.5">{stuDisc.length} / {stuClinic.length}</div>
            </div>
          </div>

          {/* 8-4-4 & CBC Transcripts Side-by-Side */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            <div className="rounded-2xl border-2 border-indigo-200 bg-white p-3.5 shadow-sm">
              <div className="text-[11px] font-black uppercase text-indigo-700 mb-2 flex items-center gap-1.5">
                <BookOpen size={13} /> 8-4-4 Exam Marks
              </div>
              {stuMarks.length === 0 ? (
                <p className="text-xs text-slate-400 italic">No 8-4-4 exam marks for selected term.</p>
              ) : (
                <div className="space-y-1.5 max-h-44 overflow-y-auto">
                  {stuMarks.map((m, idx) => {
                    const sub = payload.subjects.find((s) => s.id === m.subject_id);
                    return (
                      <div key={idx} className="flex justify-between items-center text-xs py-1 px-2 rounded-lg odd:bg-indigo-50/40">
                        <span className="font-bold text-slate-700">{sub?.subject_name || `Sub #${m.subject_id}`} ({m.exam_type})</span>
                        <span className="font-black text-indigo-700 tabular-nums">{m.score}%</span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="rounded-2xl border-2 border-cyan-200 bg-white p-3.5 shadow-sm">
              <div className="text-[11px] font-black uppercase text-cyan-700 mb-2 flex items-center gap-1.5">
                <Sparkles size={13} /> CBC Assessments &amp; Notes
              </div>
              {stuCbc.length === 0 ? (
                <p className="text-xs text-slate-400 italic">No CBC assessments recorded.</p>
              ) : (
                <div className="space-y-1.5 max-h-44 overflow-y-auto">
                  {stuCbc.map((a, idx) => {
                    const sub = payload.subjects.find((s) => s.id === a.subject_id);
                    return (
                      <div key={idx} className="flex justify-between items-center text-xs py-1 px-2 rounded-lg odd:bg-cyan-50/50">
                        <span className="font-bold text-slate-700">{sub?.subject_name || `Sub #${a.subject_id}`}</span>
                        <span className="font-black text-cyan-700">{a.rubric_level} ({a.raw_score ?? '—'})</span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Welfare, Fees & Health Summary */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 text-xs">
            <div className="rounded-2xl border-2 border-rose-200 bg-rose-50/30 p-3.5 space-y-1.5">
              <div className="text-[11px] font-black uppercase text-rose-700 flex items-center gap-1.5">
                <HeartPulse size={13} /> Health &amp; Welfare Profile
              </div>
              <p className="text-slate-700">Medical Info: <strong>{student.medical_info || stuHealth?.allergies || 'None'}</strong></p>
              <p className="text-slate-700">Special Needs: <strong>{student.special_needs || stuHealth?.chronic_conditions || 'None'}</strong></p>
              <p className="text-slate-700">Leave-Out History: <strong>{stuLeave.length} records</strong> · Discipline: <strong>{stuDisc.length} records</strong></p>
            </div>
            <div className="rounded-2xl border-2 border-emerald-200 bg-emerald-50/30 p-3.5 space-y-1.5">
              <div className="text-[11px] font-black uppercase text-emerald-700 flex items-center gap-1.5">
                <Receipt size={13} /> Recent Fee Receipts ({stuFees.length})
              </div>
              {stuFees.slice(0, 4).map((fp) => (
                <div key={fp.id} className="flex justify-between text-slate-700">
                  <span>{fmtDate(fp.payment_date)} · {fp.payment_method}</span>
                  <span className="font-black text-emerald-700">{fmtKES(fp.amount)}</span>
                </div>
              ))}
              {stuFees.length === 0 && <p className="text-slate-400 italic">No fee receipts found.</p>}
            </div>
          </div>

          {/* Interactive Principal Report Comment Saver */}
          <div className="rounded-2xl border-2 border-indigo-200 bg-gradient-to-r from-indigo-50 via-blue-50 to-violet-50 p-4 space-y-3 shadow-sm">
            <div className="text-xs font-black text-indigo-900 flex items-center gap-1.5">
              <MessageSquare size={15} className="text-indigo-600" />
              Official Principal &amp; Class Teacher Report Comments (Saves to `cbc_report_card_comments`)
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label className="text-[10px] font-black uppercase text-indigo-700 block mb-1">Principal Remarks</label>
                <textarea
                  value={principalComment}
                  onChange={(e) => setPrincipalComment(e.target.value)}
                  rows={2}
                  placeholder="Enter official Principal remark for this student..."
                  className="w-full p-2.5 text-xs bg-white border border-indigo-200 rounded-xl focus:outline-none focus:border-indigo-500"
                />
              </div>
              <div>
                <label className="text-[10px] font-black uppercase text-indigo-700 block mb-1">Class Teacher Remarks</label>
                <textarea
                  value={teacherComment}
                  onChange={(e) => setTeacherComment(e.target.value)}
                  rows={2}
                  placeholder="Enter class teacher remark..."
                  className="w-full p-2.5 text-xs bg-white border border-indigo-200 rounded-xl focus:outline-none focus:border-indigo-500"
                />
              </div>
            </div>
            <div className="flex justify-end">
              <button
                disabled={saving}
                onClick={handleSaveComments}
                className="px-5 py-2 rounded-full bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 text-white text-xs font-black shadow-md disabled:opacity-50 inline-flex items-center gap-1.5"
              >
                <Send size={13} />
                <span>{saving ? 'Saving...' : 'Save Official Remarks to Database'}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ═════════════════════════════════════════════════════════════════════════════
   4. SUBJECT DEEP-DIVE MODAL (ZERO TOP GAP + BRIGHT JEWEL UI)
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
    <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm z-50 flex items-start justify-center pt-0 px-0 sm:px-3 pb-2">
      <div className="bg-white rounded-b-2xl rounded-t-none border-x border-b border-blue-200 shadow-2xl w-full max-w-3xl max-h-[95vh] flex flex-col overflow-hidden">
        <div className="px-5 py-3 bg-gradient-to-r from-blue-600 via-cyan-500 to-teal-500 text-white flex items-center justify-between gap-3">
          <div>
            <h3 className="text-sm sm:text-base font-black tracking-tight flex items-center gap-1.5">
              <BookOpen size={16} />
              <span>{subjectStat.subject_name} — Deep-Dive Subject Report</span>
            </h3>
            <p className="text-xs text-white/90 font-semibold">
              Teacher: {subjectStat.teacherName || 'Unassigned'} · Entries: {subjectStat.count} · Mean: {subjectStat.avg.toFixed(1)}% ({subjectStat.grade?.grade})
            </p>
          </div>
          <div className="flex items-center gap-2">
            <a
              href="/dashboard/subjects"
              target="_blank"
              rel="noopener noreferrer"
              className="px-3 py-1.5 rounded-full bg-white text-blue-700 hover:bg-blue-50 text-xs font-black inline-flex items-center gap-1 shadow-sm"
            >
              <span>Subjects Hub</span>
              <ArrowUpRight size={12} />
            </a>
            <button onClick={onClose} className="p-1.5 rounded-full bg-white/25 hover:bg-rose-500 border border-white/35 text-white transition-all">
              <X size={16} />
            </button>
          </div>
        </div>

        <div className="p-5 space-y-4 overflow-y-auto bg-gradient-to-b from-cyan-50/30 to-white">
          <div className="grid grid-cols-3 gap-3 text-center">
            <div className="p-3.5 rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-600 text-white shadow-md">
              <div className="text-[10px] font-black uppercase text-white/85">Pass Rate</div>
              <div className="text-xl font-black">{subjectStat.passRate.toFixed(1)}%</div>
            </div>
            <div className="p-3.5 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-md">
              <div className="text-[10px] font-black uppercase text-white/85">vs National</div>
              <div className="text-xl font-black">
                {subjectStat.national?.above ? '+' : ''}{subjectStat.national?.gap}%
              </div>
            </div>
            <div className="p-3.5 rounded-2xl bg-gradient-to-br from-purple-500 to-fuchsia-600 text-white shadow-md">
              <div className="text-[10px] font-black uppercase text-white/85">Syllabus Topics</div>
              <div className="text-xl font-black">{completedTopics}/{subTopics.length}</div>
            </div>
          </div>

          <div className="rounded-2xl border-2 border-blue-200 bg-white p-3.5 shadow-sm">
            <div className="text-xs font-black uppercase text-blue-800 mb-2">
              Curriculum Topics (`school_topics`: {subTopics.length})
            </div>
            {subTopics.length === 0 ? (
              <p className="text-xs text-slate-400 italic">No syllabus topics linked to this subject ID.</p>
            ) : (
              <div className="space-y-1.5 max-h-56 overflow-y-auto text-xs">
                {subTopics.slice(0, 30).map((tp) => (
                  <div key={tp.id} className="flex items-center justify-between py-1.5 px-2.5 rounded-xl odd:bg-sky-50/60">
                    <span className="text-slate-800 font-bold">{tp.topic_name}</span>
                    <span
                      className={`text-[10px] font-black px-2.5 py-0.5 rounded-full border ${
                        tp.is_completed
                          ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                          : 'bg-amber-100 text-amber-900 border-amber-300'
                      }`}
                    >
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
   5. PRINCIPAL GOVERNANCE ACTIONS MODAL (ZERO TOP GAP + BRIGHT JEWEL UI)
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
    <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm z-50 flex items-start justify-center pt-0 px-0 sm:px-3 pb-2">
      <div className="bg-white rounded-b-2xl rounded-t-none border-x border-b border-purple-200 shadow-2xl w-full max-w-3xl max-h-[95vh] flex flex-col overflow-hidden">
        <div className="px-5 py-3 bg-gradient-to-r from-purple-600 via-fuchsia-500 to-indigo-600 text-white flex items-center justify-between">
          <div>
            <h3 className="text-sm sm:text-base font-black tracking-tight flex items-center gap-1.5">
              <Sparkles size={15} className="text-yellow-300" />
              <span>Principal Governance &amp; Database Actions</span>
            </h3>
            <p className="text-[11px] text-white/90 font-semibold">
              All updates persist live to Supabase with institutional audit logs
            </p>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-full bg-white/25 hover:bg-rose-500 border border-white/35 text-white transition-all">
            <X size={16} />
          </button>
        </div>

        <div className="px-5 pt-3 flex flex-wrap gap-2 border-b border-purple-100 bg-gradient-to-r from-purple-50 via-fuchsia-50/50 to-indigo-50">
          {[
            { k: 'locks', l: 'Marks Locks & Releases', icon: <Lock size={13} /> },
            { k: 'targets', l: 'Set Class Targets', icon: <Target size={13} /> },
            { k: 'intervention', l: 'Flag Academic Intervention', icon: <AlertTriangle size={13} /> },
          ].map((t) => (
            <button
              key={t.k}
              onClick={() => setTab(t.k as any)}
              className={`px-3.5 py-2 text-xs font-black rounded-t-2xl border-b-2 flex items-center gap-1.5 transition-all ${
                tab === t.k
                  ? 'bg-white text-purple-800 border-purple-600 shadow-sm'
                  : 'text-slate-600 border-transparent hover:text-purple-700'
              }`}
            >
              {t.icon} {t.l}
            </button>
          ))}
        </div>

        <div className="p-5 space-y-4 text-xs overflow-y-auto">
          {tab === 'locks' && (
            <div className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="text-[10px] font-black uppercase text-purple-700 block mb-1">Term</label>
                  <select value={termId} onChange={(e) => setTermId(e.target.value)} className="w-full p-2 border border-purple-200 rounded-xl font-semibold">
                    {payload.terms.map((t) => <option key={t.id} value={t.id}>{t.term_name} ({t.year})</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-[10px] font-black uppercase text-purple-700 block mb-1">Form / Grade</label>
                  <select value={formId} onChange={(e) => setFormId(e.target.value)} className="w-full p-2 border border-purple-200 rounded-xl font-semibold">
                    {payload.forms.map((f) => <option key={f.id} value={f.id}>{f.form_name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-[10px] font-black uppercase text-purple-700 block mb-1">Exam Series</label>
                  <select value={examType} onChange={(e) => setExamType(e.target.value)} className="w-full p-2 border border-purple-200 rounded-xl font-semibold">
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
                  className="py-2.5 px-4 rounded-full bg-gradient-to-r from-rose-500 to-pink-600 hover:from-rose-600 hover:to-pink-700 text-white font-black flex items-center justify-center gap-1.5 shadow-md"
                >
                  <Lock size={14} /> Lock Marks Entry
                </button>
                <button
                  disabled={busy}
                  onClick={() => exec({ action: 'toggleLock', term_id: termId, form_id: formId, exam_type: examType, is_locked: false })}
                  className="py-2.5 px-4 rounded-full bg-sky-100 hover:bg-sky-200 text-sky-900 border border-sky-300 font-black flex items-center justify-center gap-1.5 shadow-sm"
                >
                  <Unlock size={14} /> Unlock Marks
                </button>
                <button
                  disabled={busy}
                  onClick={() => exec({ action: 'toggleRelease', term_id: termId, form_id: formId, exam_type: examType, is_released: true })}
                  className="py-2.5 px-4 rounded-full bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-white font-black flex items-center justify-center gap-1.5 shadow-md"
                >
                  <CheckCircle2 size={14} /> Publish Portal Results
                </button>
                <button
                  disabled={busy}
                  onClick={() => exec({ action: 'toggleRelease', term_id: termId, form_id: formId, exam_type: examType, is_released: false })}
                  className="py-2.5 px-4 rounded-full bg-amber-100 hover:bg-amber-200 text-amber-900 border border-amber-300 font-black shadow-sm"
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
                  <label className="text-[10px] font-black uppercase text-indigo-700 block mb-1">Form / Grade</label>
                  <select value={formId} onChange={(e) => setFormId(e.target.value)} className="w-full p-2 border border-indigo-200 rounded-xl font-semibold">
                    {payload.forms.map((f) => <option key={f.id} value={f.id}>{f.form_name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-[10px] font-black uppercase text-indigo-700 block mb-1">Subject</label>
                  <select value={subjectId} onChange={(e) => setSubjectId(e.target.value)} className="w-full p-2 border border-indigo-200 rounded-xl font-semibold">
                    {payload.subjects.map((s) => <option key={s.id} value={s.id}>{s.subject_name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-[10px] font-black uppercase text-indigo-700 block mb-1">Target Mean (%)</label>
                  <input type="number" value={targetMean} onChange={(e) => setTargetMean(e.target.value)} className="w-full p-2 border border-indigo-200 rounded-xl font-semibold" />
                </div>
                <div>
                  <label className="text-[10px] font-black uppercase text-indigo-700 block mb-1">Target KNEC Grade</label>
                  <select value={targetGrade} onChange={(e) => setTargetGrade(e.target.value)} className="w-full p-2 border border-indigo-200 rounded-xl font-semibold">
                    {Object.keys(GRADE_PALETTE).map((g) => <option key={g} value={g}>{g}</option>)}
                  </select>
                </div>
              </div>
              <button
                disabled={busy}
                onClick={() => exec({ action: 'upsertClassTarget', form_id: formId, term_id: termId, subject_id: subjectId, target_mean: targetMean, target_grade: targetGrade })}
                className="w-full py-2.5 rounded-full bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-700 hover:to-blue-700 text-white font-black shadow-md"
              >
                Save Benchmark Target to `school_class_targets`
              </button>
            </div>
          )}

          {tab === 'intervention' && (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] font-black uppercase text-rose-700 block mb-1">Student</label>
                  <select value={studentId} onChange={(e) => setStudentId(e.target.value)} className="w-full p-2 border border-rose-200 rounded-xl font-semibold">
                    {payload.students.map((s) => (
                      <option key={s.id} value={s.id}>{s.first_name} {s.last_name} (#{s.admission_number || s.admission_no})</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-[10px] font-black uppercase text-rose-700 block mb-1">Subject</label>
                  <select value={subjectId} onChange={(e) => setSubjectId(e.target.value)} className="w-full p-2 border border-rose-200 rounded-xl font-semibold">
                    {payload.subjects.map((s) => <option key={s.id} value={s.id}>{s.subject_name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-[10px] font-black uppercase text-rose-700 block mb-1">Rubric Level</label>
                  <select value={rubricLevel} onChange={(e) => setRubricLevel(e.target.value)} className="w-full p-2 border border-rose-200 rounded-xl font-semibold">
                    {['BE', 'AE', 'ME', 'EE'].map((l) => <option key={l} value={l}>{l}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-[10px] font-black uppercase text-rose-700 block mb-1">Score at Flag</label>
                  <input type="number" value={rawScore} onChange={(e) => setRawScore(e.target.value)} className="w-full p-2 border border-rose-200 rounded-xl font-semibold" />
                </div>
              </div>
              <button
                disabled={busy}
                onClick={() => exec({ action: 'flagIntervention', student_id: studentId, subject_id: subjectId, term_id: termId, rubric_level_at_flag: rubricLevel, raw_score_at_flag: rawScore })}
                className="w-full py-2.5 rounded-full bg-gradient-to-r from-rose-500 to-orange-500 hover:from-rose-600 hover:to-orange-600 text-white font-black shadow-md"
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
