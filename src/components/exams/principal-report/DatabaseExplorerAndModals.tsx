'use client';
import React, { useState, useEffect, useMemo } from 'react';
import toast from 'react-hot-toast';
import { supabase } from '@/lib/supabase';
import {
  Database,
  Search,
  X,
  Eye,
  ChevronLeft,
  ChevronRight,
  Lock,
  Unlock,
  Target,
  AlertTriangle,
  MessageSquare,
  CheckCircle2,
  FileSpreadsheet,
  FileText,
  ExternalLink,
  Columns3,
  SlidersHorizontal,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  Layers,
  HeartPulse,
  Receipt,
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
  if (/^KES\s/i.test(s)) return 'text-emerald-700 font-semibold';
  if (/^(Yes|Active|Success|Completed|Paid|Approved|Issued|Filed|Resolved|Good|Excellent|EE|ISSUANCE_VERIFIED)$/i.test(s)) {
    return 'text-emerald-700 font-semibold';
  }
  if (/^(Pending|Processing|Draft|In Progress|Minor|ME)$/i.test(s)) {
    return 'text-amber-700 font-semibold';
  }
  if (/^(No|Inactive|Failed|Cancelled|Locked|Open|Critical|BE|Rejected)$/i.test(s)) {
    return 'text-rose-700 font-semibold';
  }
  return 'text-slate-800 font-semibold';
}

function getRecordFocusQuery(tableName: string, rawRow: any): string {
  if (!rawRow || typeof rawRow !== 'object') return '';
  let col = 'id';
  let val = rawRow.id;
  if (val === null || val === undefined || val === '') {
    const fallback = Object.entries(rawRow).find(
      ([k, v]) => v !== null && v !== undefined && String(v).trim() !== '' && typeof v !== 'object' && /^[a-z0-9_]+$/i.test(k)
    );
    if (!fallback) return '';
    col = fallback[0];
    val = fallback[1];
  }
  return `focusTable=${encodeURIComponent(tableName)}&focusId=${encodeURIComponent(String(val))}&focusCol=${encodeURIComponent(col)}`;
}

function getRowActionLink(tableName: string, rawRow: any): { label: string; href: string } {
  if (tableName === 'school_students' && rawRow?.id) {
    return { label: 'Student', href: `/dashboard/students/${rawRow.id}` };
  }
  const route = getTableAppRoute(tableName);
  const query = getRecordFocusQuery(tableName, rawRow);
  const focusedHref = query ? `${route.href}?${query}` : route.href;

  if (tableName === 'school_fee_payments' || tableName === 'school_fee_payment_allocations') {
    return { label: 'Receipt', href: focusedHref };
  }
  if (tableName === 'school_mpesa_transactions') {
    return { label: 'M-Pesa', href: focusedHref };
  }
  if (tableName === 'school_subject_teachers') {
    return { label: 'Assign', href: focusedHref };
  }
  if (/payroll/.test(tableName)) return { label: 'Payroll', href: focusedHref };
  if (/teacher|staff|appraisal|cpd/.test(tableName)) return { label: 'Teacher', href: focusedHref };
  const sid = rawRow?.student_id || rawRow?.linked_student_id;
  if (sid && Number(sid) > 0 && /student/.test(tableName)) {
    return { label: 'Student', href: `/dashboard/students/${sid}` };
  }
  return { label: route.label, href: focusedHref };
}

/* ═════════════════════════════════════════════════════════════════════════════
   1. ALL-TABLES LIVE DATABASE CARDS & EXPLORER (COMPACT 4-COLUMN PRO CARDS)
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
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
      <div className="px-4 py-3 bg-gradient-to-r from-blue-50 via-indigo-50/70 to-white border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="w-8 h-8 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-sm">
            <Database size={15} />
          </span>
          <div>
            <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
              XXI. Complete Institutional Database Cards — Live Records Across Every Table
            </h3>
            <p className="text-[11px] text-slate-500">
              Connection mode: <strong className="text-blue-700">{mode === 'service_role' ? 'Full Service-Role API' : 'Direct Client Sync'}</strong> · Showing {filtered.length} tables ({registry.filter((r) => r.count > 0).length} populated of {registry.length} total tables)
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" size={12} />
            <input
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(0); }}
              placeholder="Search table, field or value..."
              className="pl-7 pr-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-blue-500 w-52"
            />
          </div>

          <button
            onClick={() => { setShowAllCards((v) => !v); setPage(0); }}
            className="px-3 py-1.5 text-xs font-semibold rounded-lg border bg-white border-slate-200 text-slate-700 hover:bg-slate-50 inline-flex items-center gap-1.5"
          >
            <Layers size={12} />
            <span>{showAllCards ? 'Paginate (24)' : `Expand All (${filtered.length})`}</span>
          </button>

          <button
            onClick={() => { setOnlyPopulated((v) => !v); setPage(0); }}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors ${
              onlyPopulated
                ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            {onlyPopulated ? `Populated Only (${registry.filter((r) => r.count > 0).length})` : `All Schema (${registry.length})`}
          </button>
        </div>
      </div>

      {/* Domain Filter Strip */}
      <div className="px-4 py-2 bg-slate-50/80 border-b border-slate-200 flex flex-wrap gap-1.5">
        <button
          onClick={() => { setDomainFilter('ALL'); setPage(0); }}
          className={`px-2.5 py-1 rounded-lg text-[10px] font-semibold transition-colors ${
            domainFilter === 'ALL' ? 'bg-blue-600 text-white shadow-sm' : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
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
              className="px-2.5 py-1 rounded-lg text-[10px] font-semibold border transition-colors"
            >
              {d} ({cnt})
            </button>
          );
        })}
      </div>

      {/* Compact Short 4-Column Cards (Never tall/bloated) */}
      <div className="p-3.5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-2.5">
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
              style={{ borderTopWidth: '3px', borderTopColor: theme.accent }}
              className={`rounded-xl border ${theme.cardBorderClass} ${theme.cardBgClass} p-2.5 cursor-pointer transition-all hover:shadow-md flex flex-col justify-between`}
            >
              <div className="space-y-1.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-slate-900 leading-tight truncate" title={cardTitle}>
                      {cardTitle}
                    </div>
                    <div className="font-mono text-[10px] text-slate-400 truncate" title={entry.table}>
                      {entry.table}
                    </div>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-semibold shrink-0 tabular-nums ${
                      entry.count > 0 ? 'bg-emerald-100 text-emerald-800 border border-emerald-200' : 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    {entry.count.toLocaleString()} rows
                  </span>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <span
                    style={{ background: dc.bg, color: dc.text, borderColor: dc.border }}
                    className="inline-block px-1.5 py-0.5 rounded border text-[9px] font-semibold"
                  >
                    {entry.domain}
                  </span>
                  <span className="text-[9px] font-medium text-slate-400">{entry.columns.length} cols</span>
                </div>

                {/* Single Compact Live Preview Row (max 2 fields to keep cards short & crisp) */}
                {previews.length > 0 ? (
                  <div className="p-1.5 rounded-lg bg-white border border-slate-200/80 text-[10px] space-y-0.5">
                    {Object.entries(previews[0]).slice(0, 2).map(([k, v]) => {
                      const valStr = String(v);
                      const deepHref = getPreviewLinkHref(entry.table, k, valStr, studentHrefMap);
                      const valStyle = getPreviewValueStyle(valStr);
                      return (
                        <div key={k} className="flex items-center justify-between gap-2">
                          <span className="text-slate-400 font-medium truncate capitalize">{k.replace(/_/g, ' ')}:</span>
                          {deepHref ? (
                            <a
                              href={deepHref}
                              target="_blank"
                              rel="noopener noreferrer"
                              onClick={(e) => e.stopPropagation()}
                              style={{ color: dc.text }}
                              title={`Open in ${deepHref}`}
                              className="inline-flex items-center gap-0.5 hover:underline font-semibold truncate max-w-[135px]"
                            >
                              <span className="truncate">{valStr}</span>
                              <ExternalLink size={9} className="shrink-0" />
                            </a>
                          ) : (
                            <span className={`${valStyle} truncate max-w-[135px]`} title={valStr}>
                              {valStr}
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-[10px] text-slate-400 italic py-1">
                    {entry.count === 0 ? 'Ready for data entry · Click to inspect' : 'Click to inspect records'}
                  </p>
                )}
              </div>

              {/* Clean Compact Card Footer (Buttons match card domain colors) */}
              <div className="pt-1.5 mt-1.5 border-t border-slate-200/70 flex items-center justify-between gap-1 text-[10px]">
                <a
                  href={appRoute.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={(e) => e.stopPropagation()}
                  style={{ color: dc.text }}
                  className="hover:underline font-semibold inline-flex items-center gap-1 truncate max-w-[100px]"
                  title={`Open live ${appRoute.label} module`}
                >
                  <span className="truncate">{appRoute.label}</span>
                  <ExternalLink size={9} className="shrink-0" />
                </a>

                <div className="flex items-center gap-1 shrink-0">
                  {entry.count > 0 && (
                    <button
                      type="button"
                      onClick={(e) => handleCardUltraExcel(e, entry.table)}
                      disabled={isExporting}
                      style={{ borderColor: dc.border, color: dc.text, background: dc.bg }}
                      title="Export Ultra Colorful Excel (.xlsx)"
                      className="px-2 py-0.5 rounded border font-semibold inline-flex items-center gap-1 hover:brightness-95 disabled:opacity-60"
                    >
                      <FileSpreadsheet size={10} />
                      <span>{isExporting ? '...' : 'Excel'}</span>
                    </button>
                  )}
                  <span
                    style={{ background: theme.accent, color: '#fff' }}
                    className="px-2 py-0.5 rounded font-semibold inline-flex items-center gap-1 hover:brightness-110"
                  >
                    <Eye size={10} />
                    <span>Open</span>
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {totalPages > 1 && (
        <div className="px-4 py-2.5 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-xs">
          <span className="text-[11px] text-slate-500 font-medium">
            Showing {paged.length} of {filtered.length} tables (Page {page + 1}/{totalPages})
          </span>
          <div className="flex items-center gap-1">
            <button disabled={page === 0} onClick={() => setPage((p) => Math.max(0, p - 1))} className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 disabled:opacity-40">
              <ChevronLeft size={13} />
            </button>
            <button disabled={page >= totalPages - 1} onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))} className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 disabled:opacity-40">
              <ChevronRight size={13} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

/* ═════════════════════════════════════════════════════════════════════════════
   2. DYNAMIC RAW TABLE INSPECTOR MODAL (PROPORTIONAL, ZERO TOP WHITESPACE)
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
  const [sortCol, setSortCol] = useState<string | null>(null);
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const [hiddenCols, setHiddenCols] = useState<Set<string>>(new Set());
  const [forceShowCols, setForceShowCols] = useState<Set<string>>(new Set());
  const [showColPicker, setShowColPicker] = useState(false);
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
    setHiddenCols(new Set());
    setForceShowCols(new Set());
    setShowColPicker(false);
  }, [tableName]);

  const rawCols = useMemo(() => (rows.length > 0 ? Object.keys(rows[0]) : []), [rows]);

  const defaultCols = useMemo(() => {
    if (showRawCols) return rawCols;
    const technicalSkip = new Set(['id', 'created_at', 'updated_at', 'entered_at', 'last_modified_at', 'tenant_id', 'raw_callback']);
    const visible = rawCols.filter((c) => {
      if (forceShowCols.has(c)) return true;
      if (technicalSkip.has(c)) return false;
      return rows.some((r) => r[c] !== null && r[c] !== undefined && String(r[c]).trim() !== '');
    });
    return visible.length > 0 ? visible : rawCols;
  }, [rawCols, rows, showRawCols, forceShowCols]);

  const cols = useMemo(() => {
    const visible = defaultCols.filter((c) => !hiddenCols.has(c));
    return visible.length > 0 ? visible : defaultCols.slice(0, 1);
  }, [defaultCols, hiddenCols]);

  const toggleColumnVisible = (col: string) => {
    const currentlyShown = cols.includes(col);
    if (currentlyShown) {
      if (cols.length <= 1) {
        toast.error('At least 1 column must remain visible.');
        return;
      }
      setHiddenCols((prev) => new Set(prev).add(col));
    } else {
      setHiddenCols((prev) => {
        const next = new Set(prev);
        next.delete(col);
        return next;
      });
      setForceShowCols((prev) => new Set(prev).add(col));
    }
  };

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
        visibleCols: cols,
      });
      toast.success(`Ultra Excel downloaded (${count} rows)`);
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
        visibleCols: cols,
      });
      toast.success(`UTF-8 CSV downloaded (${count} rows)`);
    } catch (err: any) {
      toast.error(err?.message || 'CSV export failed');
    } finally {
      setExportBusy(null);
    }
  };

  const statusToneClasses: Record<'emerald' | 'amber' | 'rose' | 'indigo', string> = {
    emerald: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    amber: 'bg-amber-100 text-amber-800 border-amber-200',
    rose: 'bg-rose-100 text-rose-800 border-rose-200',
    indigo: 'bg-indigo-100 text-indigo-800 border-indigo-200',
  };

  return (
    <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div
        style={{ borderTopWidth: '3px', borderTopColor: theme.accent }}
        className="bg-white rounded-xl border border-slate-200 shadow-2xl w-full max-w-5xl max-h-[80vh] flex flex-col overflow-hidden"
      >
        {/* Single-line top bar with ALL buttons docked at top-right (zero blank space at top-right) */}
        <div className={`px-3.5 py-2 ${theme.heroGradClass} border-b border-slate-200 flex items-center justify-between gap-2 flex-nowrap relative z-30`}>
          <div className="flex items-center gap-2 min-w-0">
            <h3 className="text-sm font-bold text-slate-900 truncate" title={`${formatTableTitle(tableName)} (${tableName})`}>
              {formatTableTitle(tableName)}
            </h3>
            <span
              style={{ background: dc.bg, color: dc.text, borderColor: dc.border }}
              className="hidden sm:inline-block px-2 py-0.5 rounded-md border text-[10px] font-semibold shrink-0"
            >
              {domain}
            </span>
            <span className="text-[11px] text-slate-500 whitespace-nowrap shrink-0">
              · {filteredAndSorted.length}/{total.toLocaleString()}
            </span>
          </div>

          <div className="flex items-center gap-1 shrink-0 relative">
            <div className="relative">
              <Search className="absolute left-2 top-1/2 -translate-y-1/2 text-slate-400" size={11} />
              <input
                value={modalSearch}
                onChange={(e) => setModalSearch(e.target.value)}
                placeholder="Filter rows..."
                style={{ borderColor: dc.border }}
                className="pl-6 pr-5 py-1 text-xs bg-white border rounded-lg focus:outline-none w-28 sm:w-32"
              />
              {modalSearch && (
                <button
                  onClick={() => setModalSearch('')}
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                >
                  <X size={11} />
                </button>
              )}
            </div>

            <a
              href={appRoute.href}
              target="_blank"
              rel="noopener noreferrer"
              style={{ background: theme.accent, color: '#fff' }}
              className="px-2.5 py-1 rounded-lg text-xs font-semibold inline-flex items-center gap-1 shadow-sm hover:brightness-110 whitespace-nowrap"
            >
              <span>{appRoute.label}</span>
              <ExternalLink size={11} />
            </a>

            {/* Show / Hide Columns Dropdown Button */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setShowColPicker((v) => !v)}
                style={{ borderColor: dc.border, color: dc.text, background: showColPicker ? dc.bg : '#fff' }}
                className="px-2 py-1 rounded-lg text-xs font-semibold border inline-flex items-center gap-1 hover:brightness-95 whitespace-nowrap"
                title="Show or hide table columns"
              >
                <SlidersHorizontal size={11} />
                <span>Cols ({cols.length}/{rawCols.length})</span>
              </button>

              {showColPicker && (
                <div className="absolute right-0 top-full mt-1.5 w-60 bg-white rounded-xl border border-slate-200 shadow-2xl p-2 z-50">
                  <div className="flex items-center justify-between pb-1.5 mb-1.5 border-b border-slate-100">
                    <span className="text-[11px] font-bold text-slate-800">Show / Hide Columns</span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => { setShowRawCols(true); setHiddenCols(new Set()); }}
                        style={{ background: theme.accent, color: '#fff' }}
                        className="px-1.5 py-0.5 rounded text-[10px] font-semibold"
                      >
                        All
                      </button>
                      <button
                        type="button"
                        onClick={() => { setShowRawCols(false); setHiddenCols(new Set()); setForceShowCols(new Set()); }}
                        style={{ borderColor: dc.border, color: dc.text }}
                        className="px-1.5 py-0.5 rounded border text-[10px] font-semibold"
                      >
                        Reset
                      </button>
                    </div>
                  </div>
                  <div className="max-h-56 overflow-y-auto space-y-0.5 pr-1">
                    {rawCols.map((c) => {
                      const isShown = cols.includes(c);
                      const label = resolveFieldDisplay(c, rows[0]?.[c], maps, false).header;
                      return (
                        <label
                          key={c}
                          className="flex items-center justify-between gap-2 px-1.5 py-1 rounded-md hover:bg-slate-50 cursor-pointer text-[11px]"
                        >
                          <span className="flex items-center gap-1.5 min-w-0">
                            <input
                              type="checkbox"
                              checked={isShown}
                              onChange={() => toggleColumnVisible(c)}
                              style={{ accentColor: theme.accent }}
                              className="rounded"
                            />
                            <span className="truncate font-medium text-slate-700" title={c}>
                              {showRawCols ? c : label}
                            </span>
                          </span>
                          <span className="font-mono text-[9px] text-slate-400 truncate max-w-[70px]">{c}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            <button
              onClick={() => setShowRawCols((v) => !v)}
              style={{ borderColor: dc.border, color: dc.text, background: showRawCols ? dc.bg : '#fff' }}
              className="px-2 py-1 rounded-lg text-xs font-semibold border inline-flex items-center gap-1 hover:brightness-95 whitespace-nowrap"
            >
              <Columns3 size={11} />
              <span>{showRawCols ? 'Raw' : 'Smart'}</span>
            </button>

            {filteredAndSorted.length > 0 && (
              <>
                <button
                  onClick={handleUltraExcel}
                  disabled={exportBusy !== null}
                  style={{ background: theme.accent, color: '#fff' }}
                  className="px-2.5 py-1 rounded-lg text-xs font-semibold inline-flex items-center gap-1 shadow-sm hover:brightness-110 disabled:opacity-60 whitespace-nowrap"
                  title="Download Ultra Colorful Excel (.xlsx)"
                >
                  <FileSpreadsheet size={12} />
                  <span>{exportBusy === 'excel' ? '...' : 'Ultra Excel'}</span>
                </button>
                <button
                  onClick={handleCleanCsv}
                  disabled={exportBusy !== null}
                  style={{ borderColor: dc.border, color: dc.text, background: '#fff' }}
                  className="px-2 py-1 rounded-lg border text-xs font-semibold inline-flex items-center gap-1 hover:brightness-95 disabled:opacity-60 whitespace-nowrap"
                  title="Download UTF-8 CSV"
                >
                  <FileText size={11} />
                  <span>{exportBusy === 'csv' ? '...' : 'CSV'}</span>
                </button>
              </>
            )}

            <button
              onClick={onClose}
              aria-label="Close modal"
              style={{ borderColor: dc.border, color: dc.text, background: '#fff' }}
              className="p-1 rounded-lg border hover:brightness-95 shrink-0"
            >
              <X size={14} />
            </button>
          </div>
        </div>

        {/* Zero top padding so sticky header sits flush at top-0 */}
        <div className="flex-1 overflow-auto p-0 bg-white relative">
          {loading ? (
            <div className="py-12 px-4 text-center text-slate-500 text-xs">Loading records from `{tableName}`...</div>
          ) : errMsg ? (
            <div className="m-4 p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs">{errMsg}</div>
          ) : filteredAndSorted.length === 0 ? (
            <div className="py-12 px-4 text-center text-slate-400 text-xs italic">
              {rows.length === 0 ? `Table \`${tableName}\` currently contains 0 rows.` : 'No rows match your search filter.'}
            </div>
          ) : (
            <table className="w-full text-xs border-collapse">
              <thead
                className={`sticky top-0 z-20 ${theme.theadGradClass} text-white shadow-sm`}
                style={{ backgroundColor: theme.accent }}
              >
                <tr>
                  <th className="py-2 px-3 text-left font-semibold uppercase whitespace-nowrap text-[10px] tracking-wider border-b border-black/10">
                    #
                  </th>
                  <th className="py-2 px-3 text-left font-semibold uppercase whitespace-nowrap text-[10px] tracking-wider border-b border-black/10">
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
                        className="py-2 px-3 text-left font-semibold uppercase whitespace-nowrap text-[10px] tracking-wider border-b border-black/10 cursor-pointer hover:bg-white/10 select-none"
                      >
                        <span className="inline-flex items-center gap-1">
                          <span>{showRawCols ? c : hdr}</span>
                          {activeSort ? (
                            sortDir === 'asc' ? <ArrowUp size={10} /> : <ArrowDown size={10} />
                          ) : (
                            <ArrowUpDown size={9} className="opacity-60" />
                          )}
                        </span>
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredAndSorted.map(({ raw, cells }, i) => {
                  const rowAction = getRowActionLink(tableName, raw);
                  return (
                    <tr
                      key={raw.id || i}
                      onClick={() => window.open(rowAction.href, '_blank', 'noopener,noreferrer')}
                      title={`Click row to inspect strictly this ${rowAction.label} record`}
                      className="odd:bg-white even:bg-slate-50/70 hover:bg-slate-100/80 cursor-pointer"
                    >
                      <td className="py-1.5 px-3 text-[11px] text-slate-400 tabular-nums whitespace-nowrap">
                        {page * PAGE_SIZE + i + 1}
                      </td>
                      <td className="py-1.5 px-3 whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                        <a
                          href={rowAction.href}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{ borderColor: dc.border, color: dc.text, background: dc.bg }}
                          className="px-2 py-0.5 rounded-md border text-[11px] font-medium inline-flex items-center gap-1 hover:brightness-95"
                          title={`Open strictly this record in ${rowAction.label}`}
                        >
                          <span>{rowAction.label}</span>
                          <ExternalLink size={10} />
                        </a>
                      </td>
                      {cols.map((c) => {
                        const cell = cells[c];
                        if (cell?.boolBadge) {
                          return (
                            <td key={c} className="py-1.5 px-3 whitespace-nowrap">
                              <span
                                className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${
                                  cell.boolBadge.positive
                                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                    : 'bg-rose-50 text-rose-700 border-rose-200'
                                }`}
                              >
                                {cell.boolBadge.label}
                              </span>
                            </td>
                          );
                        }
                        if (cell?.numericMoney !== undefined) {
                          return (
                            <td key={c} className="py-1.5 px-3 whitespace-nowrap">
                              <span className="text-emerald-700 font-semibold tabular-nums">
                                {cell.text}
                              </span>
                            </td>
                          );
                        }
                        let cellHref =
                          tableName === 'school_students' &&
                          raw?.id &&
                          (c === 'id' || c === 'admission_number' || c === 'first_name' || c === 'last_name')
                            ? `/dashboard/students/${raw.id}`
                            : cell?.linkHref;

                        if (cellHref && !cellHref.startsWith('/dashboard/students/')) {
                          if (cellHref === '/dashboard/subjects' && raw?.subject_id) {
                            cellHref = `/dashboard/subjects?focusTable=school_subjects&focusId=${raw.subject_id}&focusCol=id`;
                          } else if (cellHref === '/dashboard/teachers/performance' && raw?.teacher_id) {
                            cellHref = `/dashboard/teachers/performance?focusTable=school_teachers&focusId=${raw.teacher_id}&focusCol=id`;
                          } else if (cellHref === '/dashboard/schemes' && raw?.scheme_id) {
                            cellHref = `/dashboard/schemes?focusTable=school_schemes_of_work&focusId=${raw.scheme_id}&focusCol=id`;
                          } else {
                            cellHref = rowAction.href;
                          }
                        }

                        if (cellHref && cell?.text && cell.text !== '—') {
                          return (
                            <td key={c} className="py-1.5 px-3 whitespace-nowrap max-w-[260px]" onClick={(e) => e.stopPropagation()}>
                              <a
                                href={cellHref}
                                target="_blank"
                                rel="noopener noreferrer"
                                style={{ color: dc.text }}
                                className="inline-flex items-center gap-1 hover:underline font-medium text-xs max-w-full"
                                title={`Open strictly ${cell.text}`}
                              >
                                <span className="truncate">{cell.text}</span>
                                <ExternalLink size={10} className="shrink-0" />
                              </a>
                            </td>
                          );
                        }
                        if (cell?.statusTone) {
                          return (
                            <td key={c} className="py-1.5 px-3 whitespace-nowrap">
                              <span className={`px-2 py-0.5 rounded-full border text-[10px] font-semibold ${statusToneClasses[cell.statusTone]}`}>
                                {cell.text}
                              </span>
                            </td>
                          );
                        }
                        return (
                          <td key={c} className="py-1.5 px-3 text-slate-700 max-w-[260px] truncate text-xs" title={cell?.text || '—'}>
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

        <div className="px-4 py-2 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-xs">
          <span className="text-[11px] text-slate-500 font-medium">
            Page {page + 1} of {totalPages} ({total.toLocaleString()} total records · Click any row to open strictly that record)
          </span>
          <div className="flex items-center gap-1.5">
            <button
              disabled={page === 0}
              onClick={() => setPage((p) => Math.max(0, p - 1))}
              style={{ borderColor: dc.border, color: dc.text, background: '#fff' }}
              className="px-2.5 py-1 rounded-lg border disabled:opacity-40 font-medium inline-flex items-center gap-1 hover:brightness-95"
            >
              <ChevronLeft size={12} /> Prev
            </button>
            <button
              disabled={page >= totalPages - 1}
              onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
              style={{ background: theme.accent, color: '#fff' }}
              className="px-2.5 py-1 rounded-lg disabled:opacity-40 font-medium inline-flex items-center gap-1 hover:brightness-110"
            >
              Next <ChevronRight size={12} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ═════════════════════════════════════════════════════════════════════════════
   3. STUDENT 360° EXECUTIVE DOSSIER MODAL (PROPORTIONAL + COMPACT HEADER)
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
    <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-xl border border-slate-200 border-t-[3px] border-t-indigo-600 shadow-2xl w-full max-w-3xl max-h-[82vh] flex flex-col overflow-hidden">
        <div className="px-4 py-2.5 bg-gradient-to-r from-indigo-50 via-blue-50 to-emerald-50/60 border-b border-slate-200 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white font-bold text-sm flex items-center justify-center shrink-0">
              {(student.first_name?.[0] || '') + (student.last_name?.[0] || '')}
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-slate-900 truncate">
                {student.first_name} {student.middle_name || ''} {student.last_name}
              </h3>
              <p className="text-[11px] text-slate-600 truncate">
                Adm #{student.admission_number || student.admission_no || student.id} · {formName} {streamName} · {student.gender || '—'} · Guardian: {student.guardian_name || '—'} ({student.guardian_phone || '—'})
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <a
              href={`/dashboard/students/${student.id}`}
              target="_blank"
              rel="noopener noreferrer"
              className="px-2.5 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold inline-flex items-center gap-1"
            >
              <span>Student File</span>
              <ExternalLink size={11} />
            </a>
            <button onClick={onClose} className="p-1.5 rounded-lg bg-white border border-indigo-200 text-indigo-700 hover:bg-indigo-50">
              <X size={15} />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3.5">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div className="p-2.5 rounded-xl bg-blue-50 border border-blue-200">
              <div className="text-[10px] font-semibold text-blue-700 uppercase">8-4-4 Entries</div>
              <div className="text-base font-bold text-blue-900">{stuMarks.length}</div>
            </div>
            <div className="p-2.5 rounded-xl bg-cyan-50 border border-cyan-200">
              <div className="text-[10px] font-semibold text-cyan-700 uppercase">CBC Assessments</div>
              <div className="text-base font-bold text-cyan-900">{stuCbc.length}</div>
            </div>
            <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200">
              <div className="text-[10px] font-semibold text-emerald-700 uppercase">Total Fees Paid</div>
              <div className="text-base font-bold text-emerald-900 tabular-nums">{fmtKES(totalFeePaid)}</div>
            </div>
            <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200">
              <div className="text-[10px] font-semibold text-rose-700 uppercase">Discipline / Clinic</div>
              <div className="text-base font-bold text-rose-900">{stuDisc.length} / {stuClinic.length}</div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="rounded-xl border border-slate-200 p-3">
              <div className="text-[11px] font-bold uppercase text-slate-700 mb-1.5 flex items-center gap-1">
                <BookOpen size={12} /> 8-4-4 Exam Marks
              </div>
              {stuMarks.length === 0 ? (
                <p className="text-xs text-slate-400 italic">No 8-4-4 exam marks for selected term.</p>
              ) : (
                <div className="space-y-1 max-h-40 overflow-y-auto">
                  {stuMarks.map((m, idx) => {
                    const sub = payload.subjects.find((s) => s.id === m.subject_id);
                    return (
                      <div key={idx} className="flex justify-between text-xs py-1 border-b border-slate-100">
                        <span className="font-medium text-slate-700">{sub?.subject_name || `Sub #${m.subject_id}`} ({m.exam_type})</span>
                        <span className="font-semibold text-slate-900 tabular-nums">{m.score}%</span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="rounded-xl border border-slate-200 p-3">
              <div className="text-[11px] font-bold uppercase text-slate-700 mb-1.5">CBC Assessments &amp; Notes</div>
              {stuCbc.length === 0 ? (
                <p className="text-xs text-slate-400 italic">No CBC assessments recorded.</p>
              ) : (
                <div className="space-y-1 max-h-40 overflow-y-auto">
                  {stuCbc.map((a, idx) => {
                    const sub = payload.subjects.find((s) => s.id === a.subject_id);
                    return (
                      <div key={idx} className="flex justify-between text-xs py-1 border-b border-slate-100">
                        <span className="font-medium text-slate-700">{sub?.subject_name || `Sub #${a.subject_id}`}</span>
                        <span className="font-semibold text-cyan-800">{a.rubric_level} ({a.raw_score ?? '—'})</span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            <div className="rounded-xl border border-slate-200 p-3 space-y-1">
              <div className="text-[11px] font-bold uppercase text-slate-700 flex items-center gap-1">
                <HeartPulse size={12} /> Health &amp; Welfare Profile
              </div>
              <p className="text-slate-600">Medical Info: <strong>{student.medical_info || stuHealth?.allergies || 'None'}</strong></p>
              <p className="text-slate-600">Special Needs: <strong>{student.special_needs || stuHealth?.chronic_conditions || 'None'}</strong></p>
              <p className="text-slate-600">Leave-Out History: <strong>{stuLeave.length} records</strong> · Discipline: <strong>{stuDisc.length} records</strong></p>
            </div>
            <div className="rounded-xl border border-slate-200 p-3 space-y-1">
              <div className="text-[11px] font-bold uppercase text-slate-700 flex items-center gap-1">
                <Receipt size={12} /> Recent Fee Receipts ({stuFees.length})
              </div>
              {stuFees.slice(0, 4).map((fp) => (
                <div key={fp.id} className="flex justify-between text-slate-600">
                  <span>{fmtDate(fp.payment_date)} · {fp.payment_method}</span>
                  <span className="font-semibold text-emerald-700">{fmtKES(fp.amount)}</span>
                </div>
              ))}
              {stuFees.length === 0 && <p className="text-slate-400 italic">No fee receipts found.</p>}
            </div>
          </div>

          <div className="rounded-xl border border-indigo-200 bg-indigo-50/40 p-3.5 space-y-2">
            <div className="text-xs font-bold text-indigo-900 flex items-center gap-1.5">
              <MessageSquare size={14} /> Official Principal &amp; Class Teacher Report Comments
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label className="text-[10px] font-semibold uppercase text-slate-500 block mb-1">Principal Remarks</label>
                <textarea
                  value={principalComment}
                  onChange={(e) => setPrincipalComment(e.target.value)}
                  rows={2}
                  placeholder="Enter official Principal remark for this student..."
                  className="w-full p-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-blue-500"
                />
              </div>
              <div>
                <label className="text-[10px] font-semibold uppercase text-slate-500 block mb-1">Class Teacher Remarks</label>
                <textarea
                  value={teacherComment}
                  onChange={(e) => setTeacherComment(e.target.value)}
                  rows={2}
                  placeholder="Enter class teacher remark..."
                  className="w-full p-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-blue-500"
                />
              </div>
            </div>
            <div className="flex justify-end">
              <button
                disabled={saving}
                onClick={handleSaveComments}
                className="px-4 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow-sm disabled:opacity-50"
              >
                {saving ? 'Saving...' : 'Save Official Remarks'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ═════════════════════════════════════════════════════════════════════════════
   4. SUBJECT DEEP-DIVE MODAL (PROPORTIONAL + COMPACT HEADER)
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
    <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-xl border border-slate-200 border-t-[3px] border-t-blue-600 shadow-2xl w-full max-w-2xl max-h-[80vh] flex flex-col overflow-hidden">
        <div className="px-4 py-2.5 bg-gradient-to-r from-blue-50 via-cyan-50 to-white border-b border-slate-200 flex items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-slate-900">{subjectStat.subject_name} — Subject Report</h3>
            <p className="text-[11px] text-slate-500">
              Teacher: {subjectStat.teacherName || 'Unassigned'} · Entries: {subjectStat.count} · Mean: {subjectStat.avg.toFixed(1)}% ({subjectStat.grade?.grade})
            </p>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <a
              href="/dashboard/subjects"
              target="_blank"
              rel="noopener noreferrer"
              className="px-2.5 py-1 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold inline-flex items-center gap-1"
            >
              <span>Subjects</span>
              <ExternalLink size={11} />
            </a>
            <button onClick={onClose} className="p-1.5 rounded-lg bg-white border border-blue-200 text-blue-700 hover:bg-blue-50">
              <X size={15} />
            </button>
          </div>
        </div>

        <div className="p-4 space-y-3.5 overflow-y-auto">
          <div className="grid grid-cols-3 gap-2.5 text-center">
            <div className="p-2.5 rounded-xl bg-blue-50 border border-blue-200">
              <div className="text-[10px] font-semibold text-blue-700 uppercase">Pass Rate</div>
              <div className="text-base font-bold text-blue-900">{subjectStat.passRate.toFixed(1)}%</div>
            </div>
            <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200">
              <div className="text-[10px] font-semibold text-emerald-700 uppercase">vs National</div>
              <div className="text-base font-bold text-emerald-900">
                {subjectStat.national?.above ? '+' : ''}{subjectStat.national?.gap}%
              </div>
            </div>
            <div className="p-2.5 rounded-xl bg-purple-50 border border-purple-200">
              <div className="text-[10px] font-semibold text-purple-700 uppercase">Syllabus Topics</div>
              <div className="text-base font-bold text-purple-900">{completedTopics}/{subTopics.length}</div>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 p-3">
            <div className="text-xs font-bold uppercase text-slate-600 mb-2">Curriculum Topics (`school_topics`: {subTopics.length})</div>
            {subTopics.length === 0 ? (
              <p className="text-xs text-slate-400 italic">No syllabus topics linked to this subject ID.</p>
            ) : (
              <div className="space-y-1 max-h-52 overflow-y-auto text-xs">
                {subTopics.slice(0, 30).map((tp) => (
                  <div key={tp.id} className="flex items-center justify-between py-1 border-b border-slate-100">
                    <span className="text-slate-700 font-medium">{tp.topic_name}</span>
                    <span className={`text-[10px] font-semibold px-2 py-0.5 rounded ${tp.is_completed ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-600'}`}>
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
   5. PRINCIPAL GOVERNANCE ACTIONS MODAL (PROPORTIONAL + COMPACT HEADER)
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
    <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-xl border border-slate-200 border-t-[3px] border-t-purple-600 shadow-2xl w-full max-w-xl max-h-[82vh] flex flex-col overflow-hidden">
        <div className="px-4 py-2.5 bg-gradient-to-r from-purple-50 via-fuchsia-50/50 to-white border-b border-slate-200 flex items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-slate-900">Principal Governance &amp; Database Actions</h3>
            <p className="text-[11px] text-slate-500">All updates persist live to Supabase with audit logs</p>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg bg-white border border-purple-200 text-purple-700 hover:bg-purple-50 shrink-0">
            <X size={15} />
          </button>
        </div>

        <div className="px-4 pt-2 flex gap-2 border-b border-slate-200 bg-slate-50">
          {[
            { k: 'locks', l: 'Marks Locks & Releases', icon: <Lock size={12} /> },
            { k: 'targets', l: 'Set Class Targets', icon: <Target size={12} /> },
            { k: 'intervention', l: 'Flag Academic Intervention', icon: <AlertTriangle size={12} /> },
          ].map((t) => (
            <button
              key={t.k}
              onClick={() => setTab(t.k as any)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-t-lg border-b-2 flex items-center gap-1.5 ${
                tab === t.k ? 'bg-white text-purple-700 border-purple-600' : 'text-slate-500 border-transparent hover:text-purple-700'
              }`}
            >
              {t.icon} {t.l}
            </button>
          ))}
        </div>

        <div className="p-4 space-y-3.5 text-xs overflow-y-auto">
          {tab === 'locks' && (
            <div className="space-y-3">
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="text-[10px] font-semibold uppercase text-slate-500 block mb-1">Term</label>
                  <select value={termId} onChange={(e) => setTermId(e.target.value)} className="w-full p-2 border border-slate-200 rounded-lg">
                    {payload.terms.map((t) => <option key={t.id} value={t.id}>{t.term_name} ({t.year})</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-[10px] font-semibold uppercase text-slate-500 block mb-1">Form / Grade</label>
                  <select value={formId} onChange={(e) => setFormId(e.target.value)} className="w-full p-2 border border-slate-200 rounded-lg">
                    {payload.forms.map((f) => <option key={f.id} value={f.id}>{f.form_name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-[10px] font-semibold uppercase text-slate-500 block mb-1">Exam Series</label>
                  <select value={examType} onChange={(e) => setExamType(e.target.value)} className="w-full p-2 border border-slate-200 rounded-lg">
                    {['CAT 1', 'CAT 2', 'Mid-Term', 'End-Term', 'EXAM 1'].map((ex) => (
                      <option key={ex} value={ex}>{ex}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5 pt-1">
                <button
                  disabled={busy}
                  onClick={() => exec({ action: 'toggleLock', term_id: termId, form_id: formId, exam_type: examType, is_locked: true })}
                  className="py-2 px-3 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-semibold flex items-center justify-center gap-1.5"
                >
                  <Lock size={13} /> Lock Marks Entry
                </button>
                <button
                  disabled={busy}
                  onClick={() => exec({ action: 'toggleLock', term_id: termId, form_id: formId, exam_type: examType, is_locked: false })}
                  className="py-2 px-3 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold flex items-center justify-center gap-1.5"
                >
                  <Unlock size={13} /> Unlock Marks
                </button>
                <button
                  disabled={busy}
                  onClick={() => exec({ action: 'toggleRelease', term_id: termId, form_id: formId, exam_type: examType, is_released: true })}
                  className="py-2 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold flex items-center justify-center gap-1.5"
                >
                  <CheckCircle2 size={13} /> Publish Portal Results
                </button>
                <button
                  disabled={busy}
                  onClick={() => exec({ action: 'toggleRelease', term_id: termId, form_id: formId, exam_type: examType, is_released: false })}
                  className="py-2 px-3 rounded-lg bg-amber-100 hover:bg-amber-200 text-amber-900 font-semibold"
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
                  <label className="text-[10px] font-semibold uppercase text-slate-500 block mb-1">Form / Grade</label>
                  <select value={formId} onChange={(e) => setFormId(e.target.value)} className="w-full p-2 border border-slate-200 rounded-lg">
                    {payload.forms.map((f) => <option key={f.id} value={f.id}>{f.form_name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-[10px] font-semibold uppercase text-slate-500 block mb-1">Subject</label>
                  <select value={subjectId} onChange={(e) => setSubjectId(e.target.value)} className="w-full p-2 border border-slate-200 rounded-lg">
                    {payload.subjects.map((s) => <option key={s.id} value={s.id}>{s.subject_name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-[10px] font-semibold uppercase text-slate-500 block mb-1">Target Mean (%)</label>
                  <input type="number" value={targetMean} onChange={(e) => setTargetMean(e.target.value)} className="w-full p-2 border border-slate-200 rounded-lg" />
                </div>
                <div>
                  <label className="text-[10px] font-semibold uppercase text-slate-500 block mb-1">Target KNEC Grade</label>
                  <select value={targetGrade} onChange={(e) => setTargetGrade(e.target.value)} className="w-full p-2 border border-slate-200 rounded-lg">
                    {Object.keys(GRADE_PALETTE).map((g) => <option key={g} value={g}>{g}</option>)}
                  </select>
                </div>
              </div>
              <button
                disabled={busy}
                onClick={() => exec({ action: 'upsertClassTarget', form_id: formId, term_id: termId, subject_id: subjectId, target_mean: targetMean, target_grade: targetGrade })}
                className="w-full py-2 rounded-lg bg-purple-600 hover:bg-purple-700 text-white font-semibold"
              >
                Save Benchmark Target
              </button>
            </div>
          )}

          {tab === 'intervention' && (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] font-semibold uppercase text-slate-500 block mb-1">Student</label>
                  <select value={studentId} onChange={(e) => setStudentId(e.target.value)} className="w-full p-2 border border-slate-200 rounded-lg">
                    {payload.students.map((s) => (
                      <option key={s.id} value={s.id}>{s.first_name} {s.last_name} (#{s.admission_number || s.admission_no})</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-[10px] font-semibold uppercase text-slate-500 block mb-1">Subject</label>
                  <select value={subjectId} onChange={(e) => setSubjectId(e.target.value)} className="w-full p-2 border border-slate-200 rounded-lg">
                    {payload.subjects.map((s) => <option key={s.id} value={s.id}>{s.subject_name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-[10px] font-semibold uppercase text-slate-500 block mb-1">Rubric Level</label>
                  <select value={rubricLevel} onChange={(e) => setRubricLevel(e.target.value)} className="w-full p-2 border border-slate-200 rounded-lg">
                    {['BE', 'AE', 'ME', 'EE'].map((l) => <option key={l} value={l}>{l}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-[10px] font-semibold uppercase text-slate-500 block mb-1">Score at Flag</label>
                  <input type="number" value={rawScore} onChange={(e) => setRawScore(e.target.value)} className="w-full p-2 border border-slate-200 rounded-lg" />
                </div>
              </div>
              <button
                disabled={busy}
                onClick={() => exec({ action: 'flagIntervention', student_id: studentId, subject_id: subjectId, term_id: termId, rubric_level_at_flag: rubricLevel, raw_score_at_flag: rawScore })}
                className="w-full py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-semibold"
              >
                Create Active Flag
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
