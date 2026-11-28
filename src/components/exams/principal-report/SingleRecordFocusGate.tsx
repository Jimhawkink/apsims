'use client';
import React, { useEffect, useState, useMemo } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import {
  ArrowLeft,
  ExternalLink,
  Printer,
  Layers,
  CheckCircle2,
  XCircle,
  Loader2,
} from 'lucide-react';
import {
  classifyTableDomain,
  DOMAIN_COLORS,
  DOMAIN_THEMES,
  formatTableTitle,
  buildLookupMaps,
  resolveFieldDisplay,
  getTableAppRoute,
} from './types';

const SENSITIVE_KEYS = new Set([
  'password_hash', 'reset_token', 'sms_api_key', 'consumer_secret', 'passkey', 'smtp_pass',
]);

export default function SingleRecordFocusGate({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [focusParams, setFocusParams] = useState<{ table: string; id: string; col: string } | null>(null);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [record, setRecord] = useState<any | null>(null);
  const [lookups, setLookups] = useState<Record<string, any>>({});

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const sp = new URLSearchParams(window.location.search);
    const t = sp.get('focusTable');
    const id = sp.get('focusId');
    const col = sp.get('focusCol') || 'id';
    if (t && id && /^[a-z0-9_]+$/i.test(t) && /^[a-z0-9_]+$/i.test(col)) {
      setFocusParams({ table: t, id, col });
    } else {
      setFocusParams(null);
      setRecord(null);
      setErrorMsg('');
    }
  }, [pathname]);

  useEffect(() => {
    if (!focusParams) return;
    let active = true;
    setLoading(true);
    setErrorMsg('');
    (async () => {
      try {
        const res = await fetch(
          `/api/exams/principal-report?action=inspectRecord&table=${encodeURIComponent(focusParams.table)}&id=${encodeURIComponent(focusParams.id)}&col=${encodeURIComponent(focusParams.col)}`
        );
        if (res.ok) {
          const json = await res.json();
          if (active) {
            setRecord(json.row || null);
            setLookups(json.lookups || {});
            setLoading(false);
          }
          return;
        }
      } catch {
        // fall through to direct anon Supabase lookup
      }

      const eqVal: string | number = /^\d+$/.test(focusParams.id) ? Number(focusParams.id) : focusParams.id;
      const { data, error } = await supabase
        .from(focusParams.table)
        .select('*')
        .eq(focusParams.col, eqVal)
        .limit(1)
        .maybeSingle();

      if (active) {
        if (error) {
          setErrorMsg(error.message);
        } else if (!data) {
          setErrorMsg(`No matching record found in ${focusParams.table} (${focusParams.col}=${focusParams.id}).`);
        } else {
          const copy = { ...data };
          SENSITIVE_KEYS.forEach((k) => delete copy[k]);
          setRecord(copy);
        }
        setLoading(false);
      }
    })();
    return () => { active = false; };
  }, [focusParams]);

  const maps = useMemo(() => {
    const mockPayload: any = {
      students: lookups.student ? [lookups.student] : [],
      subjects: lookups.subject ? [lookups.subject] : [],
      teachers: lookups.teacher ? [lookups.teacher] : [],
      forms: lookups.form ? [lookups.form] : [],
      streams: lookups.stream ? [lookups.stream] : [],
      terms: lookups.term ? [lookups.term] : [],
      voteHeads: lookups.voteHead ? [lookups.voteHead] : [],
    };
    return buildLookupMaps(mockPayload);
  }, [lookups]);

  if (!focusParams) {
    return <>{children}</>;
  }

  const domain = classifyTableDomain(focusParams.table);
  const dc = DOMAIN_COLORS[domain] || DOMAIN_COLORS['Governance & System'];
  const theme = DOMAIN_THEMES[domain] || DOMAIN_THEMES['Governance & System'];
  const title = formatTableTitle(focusParams.table);
  const appRoute = getTableAppRoute(focusParams.table);

  const openFullModulePage = () => {
    setFocusParams(null);
    router.replace(pathname);
  };

  const fields = record
    ? Object.entries(record).filter(([, v]) => v !== null && v !== undefined && String(v).trim() !== '')
    : [];

  return (
    <div className="py-4 max-w-4xl mx-auto">
      <div
        style={{ borderTopWidth: '3px', borderTopColor: theme.accent }}
        className="bg-white rounded-xl border border-slate-200 shadow-lg overflow-hidden"
      >
        {/* Top bar — compact single row, controls on top right */}
        <div className={`px-4 py-3 ${theme.heroGradClass} border-b border-slate-200 flex items-center justify-between gap-2`}>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-bold text-slate-900 truncate">
                {title} — Selected Record #{focusParams.id}
              </h2>
              <span
                style={{ background: dc.bg, color: dc.text, borderColor: dc.border }}
                className="px-2 py-0.5 rounded-md border text-[10px] font-semibold shrink-0"
              >
                {domain}
              </span>
            </div>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Focused single transaction/action view inside <span className="font-mono">{pathname}</span>
            </p>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => window.print()}
              style={{ borderColor: dc.border, color: dc.text, background: '#fff' }}
              className="px-2.5 py-1 rounded-lg border text-xs font-semibold inline-flex items-center gap-1 hover:brightness-95"
            >
              <Printer size={12} /> Print
            </button>
            <button
              type="button"
              onClick={openFullModulePage}
              style={{ background: theme.accent, color: '#fff' }}
              className="px-2.5 py-1 rounded-lg text-xs font-semibold inline-flex items-center gap-1 hover:brightness-110"
            >
              <Layers size={12} /> Open Full {appRoute.label}
            </button>
            <button
              type="button"
              onClick={() => window.history.length > 1 ? window.close() : router.push('/dashboard/exams/principal-report')}
              style={{ borderColor: dc.border, color: dc.text, background: '#fff' }}
              className="px-2.5 py-1 rounded-lg border text-xs font-semibold inline-flex items-center gap-1 hover:brightness-95"
            >
              <ArrowLeft size={12} /> Close
            </button>
          </div>
        </div>

        {/* Record Content */}
        <div className="p-4">
          {loading ? (
            <div className="py-12 flex items-center justify-center gap-2 text-xs text-slate-500">
              <Loader2 className="animate-spin" size={15} />
              <span>Loading selected record from `{focusParams.table}`...</span>
            </div>
          ) : errorMsg ? (
            <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs">
              {errorMsg}
            </div>
          ) : fields.length === 0 ? (
            <p className="py-10 text-center text-xs text-slate-400 italic">No populated fields on this record.</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {fields.map(([key, val]) => {
                const cell = resolveFieldDisplay(key, val, maps, false);
                return (
                  <div key={key} className="p-2.5 rounded-lg border border-slate-200 bg-slate-50/50">
                    <div className="text-[10px] font-semibold uppercase text-slate-400 tracking-wider">
                      {cell.header}
                    </div>
                    <div className="mt-1 text-xs font-semibold text-slate-900 break-words">
                      {cell.boolBadge ? (
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold border ${
                            cell.boolBadge.positive
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : 'bg-rose-50 text-rose-700 border-rose-200'
                          }`}
                        >
                          {cell.boolBadge.positive ? <CheckCircle2 size={11} /> : <XCircle size={11} />}
                          {cell.boolBadge.label}
                        </span>
                      ) : cell.numericMoney !== undefined ? (
                        <span className="text-emerald-700 font-bold tabular-nums">{cell.text}</span>
                      ) : cell.linkHref && !cell.linkHref.startsWith(pathname) ? (
                        <a
                          href={cell.linkHref}
                          className="text-blue-600 hover:text-blue-800 hover:underline inline-flex items-center gap-1"
                        >
                          <span>{cell.text}</span>
                          <ExternalLink size={11} />
                        </a>
                      ) : (
                        <span>{cell.text}</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
