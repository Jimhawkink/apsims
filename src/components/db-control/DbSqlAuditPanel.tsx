'use client';

import React, { useState } from 'react';
import toast from 'react-hot-toast';
import { FiCopy, FiDownload, FiTerminal, FiClock } from 'react-icons/fi';
import { ALL_APSIMS_TABLES, buildSequenceResetSql } from '@/lib/db-tables';

export default function DbSqlAuditPanel({
  bootstrapSql,
  auditTrail,
}: {
  bootstrapSql: string;
  auditTrail: any[];
}) {
  const [sqlView, setSqlView] = useState<'bootstrap' | 'sequences'>('bootstrap');
  const [page, setPage] = useState(1);
  const pageSize = 10;

  const sequenceSql = buildSequenceResetSql(ALL_APSIMS_TABLES);
  const activeSql = sqlView === 'bootstrap' ? bootstrapSql || '-- Run migrations/system_db_routing.sql' : sequenceSql;

  const handleCopy = () => {
    navigator.clipboard.writeText(activeSql);
    toast.success('SQL script copied to clipboard — paste into Supabase SQL Editor!');
  };

  const handleDownload = () => {
    const blob = new Blob([activeSql], { type: 'text/sql;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download =
      sqlView === 'bootstrap'
        ? 'system_db_routing_bootstrap.sql'
        : 'apsims_sequence_sync.sql';
    a.click();
    URL.revokeObjectURL(url);
  };

  const totalPages = Math.max(1, Math.ceil(auditTrail.length / pageSize));
  const pagedRows = auditTrail.slice((page - 1) * pageSize, page * pageSize);

  return (
    <div className="space-y-4">
      {/* ══ SQL RUNNER PANEL ══ */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h2 className="text-base font-black text-slate-900 flex items-center gap-2">
              <FiTerminal className="text-indigo-600" />
              Supabase SQL Setup &amp; Sequence Alignment
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Run Bootstrap SQL once on your Root project so Web + APK dynamically discover database switches and encrypted vault secrets work across serverless deployments.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => setSqlView('bootstrap')}
              className={`px-3 py-1.5 rounded-xl text-xs font-extrabold cursor-pointer ${
                sqlView === 'bootstrap'
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              Bootstrap Routing + Vault SQL
            </button>
            <button
              onClick={() => setSqlView('sequences')}
              className={`px-3 py-1.5 rounded-xl text-xs font-extrabold cursor-pointer ${
                sqlView === 'sequences'
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              Sequence Reset SQL
            </button>
            <button
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-black bg-indigo-600 text-white hover:bg-indigo-700 cursor-pointer"
            >
              <FiCopy size={12} /> Copy SQL
            </button>
            <button
              onClick={handleDownload}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border border-slate-200 text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              <FiDownload size={12} /> .sql
            </button>
          </div>
        </div>

        <pre className="rounded-2xl bg-slate-950 text-emerald-300 p-4 text-[11px] font-mono overflow-x-auto max-h-72 leading-relaxed border border-slate-800">
          {activeSql}
        </pre>
      </div>

      {/* ══ AUDIT LOG DATAGRID ══ */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
            <FiClock className="text-blue-600" />
            Database Switch, Migration &amp; Vercel Audit Trail ({auditTrail.length})
          </h3>
          {auditTrail.length > pageSize && (
            <div className="flex items-center gap-1.5 text-xs">
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
                className="px-2.5 py-1 rounded-lg border border-slate-200 font-bold disabled:opacity-40 cursor-pointer"
              >
                Prev
              </button>
              <span className="font-bold text-slate-600">
                {page} / {totalPages}
              </span>
              <button
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
                className="px-2.5 py-1 rounded-lg border border-slate-200 font-bold disabled:opacity-40 cursor-pointer"
              >
                Next
              </button>
            </div>
          )}
        </div>

        {pagedRows.length === 0 ? (
          <p className="text-xs text-slate-500 py-6 text-center">
            No audit events logged yet (or run Bootstrap SQL above to create <code className="font-mono">school_system_db_audit</code>).
          </p>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-[10px] font-black uppercase text-slate-500">
                <tr>
                  <th className="px-3 py-2.5">Action</th>
                  <th className="px-3 py-2.5">Actor</th>
                  <th className="px-3 py-2.5">Target / Project</th>
                  <th className="px-3 py-2.5">Verified</th>
                  <th className="px-3 py-2.5">Status</th>
                  <th className="px-3 py-2.5">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {pagedRows.map((row) => (
                  <tr key={row.id} className="hover:bg-slate-50/70">
                    <td className="px-3 py-2 font-black text-slate-800">{row.action_type}</td>
                    <td className="px-3 py-2 font-semibold text-slate-700">{row.actor}</td>
                    <td className="px-3 py-2 font-mono text-[11px] text-slate-600 max-w-xs truncate">
                      {row.target_url || row.details?.projectId || '—'}
                    </td>
                    <td className="px-3 py-2 text-slate-600">
                      {row.tables_processed || 0} tbls · {(row.rows_verified || 0).toLocaleString()} rows
                    </td>
                    <td className="px-3 py-2">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                          row.status === 'success'
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-amber-50 text-amber-700'
                        }`}
                      >
                        {row.status}
                      </span>
                    </td>
                    <td className="px-3 py-2 text-slate-500 whitespace-nowrap">
                      {row.created_at ? new Date(row.created_at).toLocaleString() : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
