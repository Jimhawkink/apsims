'use client';

import React, { useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import {
  FiDownload,
  FiUpload,
  FiHardDrive,
  FiCheckCircle,
  FiAlertTriangle,
  FiFileText,
  FiShield,
  FiRefreshCw,
  FiSearch,
  FiChevronLeft,
  FiChevronRight,
  FiDatabase,
} from 'react-icons/fi';
import { ALL_APSIMS_TABLES, APSIMS_TABLE_GROUPS } from '@/lib/db-tables';

interface DryRunResult {
  tablesPlanned: number;
  totalRowsPlanned: number;
  results: Array<{ table: string; sourceRows: number }>;
}

interface RestoreReport {
  success: boolean;
  preserveIds: boolean;
  tablesRestored: number;
  totalInserted: number;
  errorCount: number;
  results: Array<{ table: string; sourceRows: number; inserted: number; error?: string }>;
}

export default function DbBackupRestorePanel({
  activeProjectName,
  onAfterChange,
}: {
  activeProjectName: string;
  onAfterChange?: () => void;
}) {
  const [selectedGroup, setSelectedGroup] = useState<string>('all');
  const [downloading, setDownloading] = useState(false);

  // Table explorer pagination (15 per page)
  const [tableSearch, setTableSearch] = useState('');
  const [tableGroupFilter, setTableGroupFilter] = useState('all');
  const [tablePage, setTablePage] = useState(1);
  const perPage = 15;

  const [uploadedJson, setUploadedJson] = useState<any>(null);
  const [uploadedFileName, setUploadedFileName] = useState('');
  const [preserveIds, setPreserveIds] = useState(true);
  const [dryRunPreview, setDryRunPreview] = useState<DryRunResult | null>(null);
  const [restoring, setRestoring] = useState(false);
  const [restoreReport, setRestoreReport] = useState<RestoreReport | null>(null);
  const [confirmRestoreModal, setConfirmRestoreModal] = useState(false);

  const flatTableRows = useMemo(() => {
    const out: Array<{ fkOrder: number; table: string; groupId: string; groupLabel: string }> = [];
    let order = 1;
    APSIMS_TABLE_GROUPS.forEach((g) => {
      g.tables.forEach((t) => {
        out.push({ fkOrder: order++, table: t, groupId: g.id, groupLabel: g.label });
      });
    });
    return out;
  }, []);

  const filteredTables = useMemo(() => {
    const q = tableSearch.trim().toLowerCase();
    return flatTableRows.filter((row) => {
      if (tableGroupFilter !== 'all' && row.groupId !== tableGroupFilter) return false;
      if (q && !row.table.toLowerCase().includes(q) && !row.groupLabel.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [flatTableRows, tableSearch, tableGroupFilter]);

  const totalTablePages = Math.max(1, Math.ceil(filteredTables.length / perPage));
  const safeTablePage = Math.min(tablePage, totalTablePages);
  const pagedTables = filteredTables.slice((safeTablePage - 1) * perPage, safeTablePage * perPage);

  const handleDownloadBackup = async (groupId: string, singleTable?: string) => {
    setDownloading(true);
    try {
      const url = singleTable
        ? `/api/backup?tables=${encodeURIComponent(singleTable)}`
        : groupId === 'all'
        ? '/api/backup?tables=all'
        : `/api/backup?group=${encodeURIComponent(groupId)}`;
      const res = await fetch(url);
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || 'Backup export failed');
      }
      const blob = await res.blob();
      const dlUrl = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      const disp = res.headers.get('Content-Disposition') || '';
      const match = disp.match(/filename="([^"]+)"/);
      a.href = dlUrl;
      a.download =
        singleTable
          ? `APSIMS_${singleTable}_${new Date().toISOString().slice(0, 10)}.json`
          : match?.[1] || `APSIMS_Backup_${groupId}_${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(dlUrl);
      const tables = res.headers.get('X-Backup-Tables') || '?';
      const rows = res.headers.get('X-Backup-Records') || '?';
      toast.success(`Exported ${tables} table(s), ${rows} rows cleanly!`, { duration: 5000 });
      onAfterChange?.();
    } catch (err: any) {
      toast.error(err?.message || 'Backup download failed');
    } finally {
      setDownloading(false);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setRestoreReport(null);
    setDryRunPreview(null);
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      if (!parsed?._meta?.format) {
        toast.error('Not a valid APSIMS JSON backup file (_meta missing).');
        return;
      }
      setUploadedJson(parsed);
      setUploadedFileName(file.name);

      const res = await fetch('/api/backup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ backup: parsed, dryRun: true, preserveIds }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Dry run inspection failed');
      setDryRunPreview(json);
      toast.success(`Dry-Run Ready: ${json.tablesPlanned} tables, ${json.totalRowsPlanned.toLocaleString()} rows.`);
    } catch (err: any) {
      toast.error(err?.message || 'Could not parse backup JSON');
    }
  };

  const handleExecuteRestore = async () => {
    if (!uploadedJson) return;
    setConfirmRestoreModal(false);
    setRestoring(true);
    try {
      const res = await fetch('/api/backup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ backup: uploadedJson, preserveIds, dryRun: false }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Restore failed');
      setRestoreReport(json);
      if (json.errorCount === 0) {
        toast.success(`Restore complete: ${json.totalInserted.toLocaleString()} rows across ${json.tablesRestored} tables!`);
      } else {
        toast.error(`Restore completed with ${json.errorCount} table warning(s).`);
      }
      onAfterChange?.();
    } catch (err: any) {
      toast.error(err?.message || 'Restore failed');
    } finally {
      setRestoring(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* ══ BACKUP EXPORT PANEL ══ */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs space-y-4">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <div>
            <h2 className="text-base font-black text-slate-900 flex items-center gap-2">
              <FiHardDrive className="text-emerald-600" />
              Complete System Vault Snapshot ({activeProjectName})
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Exports all {ALL_APSIMS_TABLES.length} registered APSIMS tables in parent-first foreign-key order with exact IDs preserved.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <select
              value={selectedGroup}
              onChange={(e) => setSelectedGroup(e.target.value)}
              className="px-3 py-2 text-xs font-bold border border-slate-200 rounded-xl bg-slate-50 text-slate-800"
            >
              <option value="all">All {APSIMS_TABLE_GROUPS.length} Modules ({ALL_APSIMS_TABLES.length} Tables)</option>
              {APSIMS_TABLE_GROUPS.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.label} ({g.tables.length} tables)
                </option>
              ))}
            </select>
            <button
              onClick={() => handleDownloadBackup(selectedGroup)}
              disabled={downloading}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-[#047857] to-[#1d4ed8] text-white text-xs font-black shadow-sm disabled:opacity-60 cursor-pointer"
            >
              {downloading ? <FiRefreshCw size={14} className="animate-spin" /> : <FiDownload size={14} />}
              {downloading ? 'Exporting…' : 'Export JSON Vault'}
            </button>
          </div>
        </div>
      </div>

      {/* ══ FK-ORDERED RESTORE PANEL ══ */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs space-y-4">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <div>
            <h2 className="text-base font-black text-slate-900 flex items-center gap-2">
              <FiUpload className="text-indigo-600" />
              FK-Safe Backup Restore with Dry-Run Inspector
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Restores into the active Supabase project preserving original IDs and syncing PostgreSQL sequences cleanly.
            </p>
          </div>
          <label className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-indigo-50 border border-indigo-200 text-xs font-bold text-indigo-800 cursor-pointer">
            <input
              type="checkbox"
              checked={preserveIds}
              onChange={(e) => setPreserveIds(e.target.checked)}
              className="rounded accent-indigo-600"
            />
            Preserve Original IDs (Foreign-Key Safe)
          </label>
        </div>

        <label className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 hover:border-indigo-400 bg-slate-50/70 hover:bg-indigo-50/30 p-5 transition-all cursor-pointer">
          <FiFileText size={24} className="text-indigo-500 mb-1.5" />
          <span className="text-xs font-black text-slate-800">
            {uploadedFileName ? `Loaded: ${uploadedFileName}` : 'Choose an APSIMS_Backup_*.json snapshot file'}
          </span>
          <span className="text-[11px] text-slate-500 mt-0.5">
            Automatic Dry-Run counts every table before writing rows
          </span>
          <input type="file" accept=".json,application/json" onChange={handleFileUpload} className="hidden" />
        </label>

        {dryRunPreview && (
          <div className="rounded-2xl border border-indigo-200 bg-indigo-50/40 p-4 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <div className="text-xs">
                <p className="font-black text-indigo-950">
                  Dry-Run Verified: {dryRunPreview.tablesPlanned} tables · {dryRunPreview.totalRowsPlanned.toLocaleString()} total records
                </p>
              </div>
              <button
                onClick={() => setConfirmRestoreModal(true)}
                disabled={restoring}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 text-white text-xs font-black shadow-sm disabled:opacity-60 cursor-pointer"
              >
                <FiShield size={13} />
                {restoring ? 'Restoring Rows…' : 'Execute Verified Restore'}
              </button>
            </div>
            <div className="max-h-48 overflow-y-auto rounded-xl border border-indigo-200/80 bg-white divide-y divide-slate-100">
              {dryRunPreview.results.map((r) => (
                <div key={r.table} className="px-3 py-1.5 flex items-center justify-between text-xs">
                  <span className="font-mono font-bold text-slate-700">{r.table}</span>
                  <span className="font-extrabold text-indigo-700">{r.sourceRows.toLocaleString()} rows</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {restoreReport && (
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 space-y-2">
            <p className="text-xs font-black text-slate-900 flex items-center gap-1.5">
              {restoreReport.errorCount === 0 ? <FiCheckCircle className="text-emerald-600" /> : <FiAlertTriangle className="text-amber-600" />}
              Restore Report: {restoreReport.totalInserted.toLocaleString()} rows restored ({restoreReport.errorCount} warnings)
            </p>
            <div className="max-h-56 overflow-y-auto rounded-xl border border-slate-200 bg-white divide-y divide-slate-100">
              {restoreReport.results.map((r) => (
                <div key={r.table} className="px-3 py-2 flex items-center justify-between text-xs">
                  <span className="font-mono font-bold text-slate-700">{r.table}</span>
                  <div className="flex items-center gap-2">
                    <span className="text-slate-500">{r.inserted}/{r.sourceRows}</span>
                    {r.error ? (
                      <span className="text-[10px] font-bold text-rose-600 max-w-xs truncate">{r.error}</span>
                    ) : (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-emerald-50 text-emerald-700">Verified</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* ══ 15-ROW PAGINATED FULL TABLE SCHEMA INVENTORY DATAGRID ══ */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden">
        <div className="p-3.5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 bg-slate-50/70">
          <div className="flex items-center gap-2">
            <FiDatabase className="text-blue-600" />
            <h3 className="text-sm font-black text-slate-900">
              Canonical Table Vault Registry ({filteredTables.length} tables)
            </h3>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <FiSearch className="absolute left-2.5 top-2 text-slate-400" size={13} />
              <input
                value={tableSearch}
                onChange={(e) => {
                  setTableSearch(e.target.value);
                  setTablePage(1);
                }}
                placeholder="Search table name…"
                className="pl-8 pr-3 py-1.5 text-xs font-semibold rounded-xl border border-slate-200 bg-white"
              />
            </div>
            <select
              value={tableGroupFilter}
              onChange={(e) => {
                setTableGroupFilter(e.target.value);
                setTablePage(1);
              }}
              className="px-2.5 py-1.5 text-xs font-bold rounded-xl border border-slate-200 bg-white"
            >
              <option value="all">All Modules</option>
              {APSIMS_TABLE_GROUPS.map((g) => (
                <option key={g.id} value={g.id}>{g.label}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-gradient-to-r from-[#071e4e] to-[#1d4ed8] text-white text-[10px] font-black uppercase">
              <tr>
                <th className="px-3.5 py-2.5">FK Order</th>
                <th className="px-3.5 py-2.5">Table Name</th>
                <th className="px-3.5 py-2.5">Module Group</th>
                <th className="px-3.5 py-2.5 text-right">Quick Single Export</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {pagedTables.map((row, idx) => (
                <tr key={row.table} className={idx % 2 === 0 ? 'bg-white' : 'bg-slate-50/40'}>
                  <td className="px-3.5 py-2 font-black text-slate-400">#{row.fkOrder}</td>
                  <td className="px-3.5 py-2 font-mono font-bold text-slate-800">{row.table}</td>
                  <td className="px-3.5 py-2 text-slate-600 font-semibold">{row.groupLabel}</td>
                  <td className="px-3.5 py-2 text-right">
                    <button
                      onClick={() => handleDownloadBackup('all', row.table)}
                      disabled={downloading}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10.5px] font-extrabold bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 cursor-pointer"
                    >
                      <FiDownload size={11} /> Export JSON
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="px-4 py-2.5 border-t border-slate-100 bg-slate-50/70 flex items-center justify-between text-xs">
          <span className="font-bold text-slate-500">
            Showing {(safeTablePage - 1) * perPage + 1}–{Math.min(safeTablePage * perPage, filteredTables.length)} of{' '}
            {filteredTables.length} tables
          </span>
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setTablePage((p) => Math.max(1, p - 1))}
              disabled={safeTablePage === 1}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 bg-white font-bold disabled:opacity-40 cursor-pointer"
            >
              <FiChevronLeft size={13} /> Prev
            </button>
            <span className="px-2 font-black text-slate-700">
              {safeTablePage} / {totalTablePages}
            </span>
            <button
              onClick={() => setTablePage((p) => Math.min(totalTablePages, p + 1))}
              disabled={safeTablePage === totalTablePages}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 bg-white font-bold disabled:opacity-40 cursor-pointer"
            >
              Next <FiChevronRight size={13} />
            </button>
          </div>
        </div>
      </div>

      {/* Confirm Restore Modal */}
      {confirmRestoreModal && dryRunPreview && (
        <div className="fixed inset-x-0 bottom-0 top-[70px] sm:top-[78px] z-[65] bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-md w-full p-5 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center">
                <FiAlertTriangle size={20} />
              </div>
              <div>
                <h3 className="text-sm font-black text-slate-900">Confirm Database Restore</h3>
                <p className="text-xs text-slate-500">Target: {activeProjectName}</p>
              </div>
            </div>
            <p className="text-xs text-slate-700 leading-relaxed">
              You are about to upsert <strong>{dryRunPreview.totalRowsPlanned.toLocaleString()} records</strong> across{' '}
              <strong>{dryRunPreview.tablesPlanned} tables</strong> with{' '}
              <strong>{preserveIds ? 'ID Preservation ON' : 'Fresh Auto IDs'}</strong>.
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => setConfirmRestoreModal(false)}
                className="px-4 py-2 rounded-xl text-xs font-bold border border-slate-200 text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleExecuteRestore}
                className="px-4 py-2 rounded-xl text-xs font-black bg-indigo-600 text-white hover:bg-indigo-700 cursor-pointer"
              >
                Confirm &amp; Restore
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
