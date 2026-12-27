'use client';

import React, { useState } from 'react';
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
} from 'react-icons/fi';
import { APSIMS_TABLE_GROUPS } from '@/lib/db-tables';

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

  const [uploadedJson, setUploadedJson] = useState<any>(null);
  const [uploadedFileName, setUploadedFileName] = useState('');
  const [preserveIds, setPreserveIds] = useState(true);
  const [dryRunPreview, setDryRunPreview] = useState<DryRunResult | null>(null);
  const [restoring, setRestoring] = useState(false);
  const [restoreReport, setRestoreReport] = useState<RestoreReport | null>(null);
  const [confirmRestoreModal, setConfirmRestoreModal] = useState(false);

  const handleDownloadBackup = async (groupId: string) => {
    setDownloading(true);
    try {
      const url = groupId === 'all' ? '/api/backup?tables=all' : `/api/backup?group=${encodeURIComponent(groupId)}`;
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
      a.download = match?.[1] || `APSIMS_Backup_${groupId}_${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(dlUrl);
      const tables = res.headers.get('X-Backup-Tables') || '?';
      const rows = res.headers.get('X-Backup-Records') || '?';
      toast.success(`Exported ${tables} tables (${rows} rows) cleanly!`, { duration: 5000 });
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

      // Run server-side dry run inspection automatically
      const res = await fetch('/api/backup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ backup: parsed, dryRun: true, preserveIds }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Dry run inspection failed');
      setDryRunPreview(json);
      toast.success(`Inspect ready: ${json.tablesPlanned} tables, ${json.totalRowsPlanned.toLocaleString()} rows.`);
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
        toast.success(`Restore complete: ${json.totalInserted.toLocaleString()} rows restored across ${json.tablesRestored} tables!`);
      } else {
        toast.error(`Restore finished with ${json.errorCount} table warning(s). Check log below.`);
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
      {/* ══ BACKUP VAULT SECTION ══ */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs space-y-4">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <div>
            <h2 className="text-base font-black text-slate-900 flex items-center gap-2">
              <FiHardDrive className="text-emerald-600" />
              Complete System Vault Snapshot ({activeProjectName})
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Exports all 180+ APSIMS tables in parent-first foreign-key order with exact IDs &amp; row counts preserved.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <select
              value={selectedGroup}
              onChange={(e) => setSelectedGroup(e.target.value)}
              className="px-3 py-2 text-xs font-bold border border-slate-200 rounded-xl bg-slate-50 text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            >
              <option value="all">All 11 Modules (Full System)</option>
              {APSIMS_TABLE_GROUPS.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.label} ({g.tables.length} tables)
                </option>
              ))}
            </select>
            <button
              onClick={() => handleDownloadBackup(selectedGroup)}
              disabled={downloading}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 text-white text-xs font-black shadow-sm hover:shadow-md disabled:opacity-60 transition-all cursor-pointer"
            >
              {downloading ? <FiRefreshCw size={14} className="animate-spin" /> : <FiDownload size={14} />}
              {downloading ? 'Exporting…' : 'Export JSON Vault'}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {APSIMS_TABLE_GROUPS.map((g) => (
            <div
              key={g.id}
              className={`rounded-xl border p-3 transition-all ${
                selectedGroup === g.id
                  ? 'border-emerald-400 bg-emerald-50/50'
                  : 'border-slate-200/80 bg-slate-50/60 hover:bg-white'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-black text-slate-800">{g.label}</span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-white border border-slate-200 text-slate-600">
                  {g.tables.length} tables
                </span>
              </div>
              <p className="text-[11px] text-slate-500 mt-1 line-clamp-2">{g.description}</p>
            </div>
          ))}
        </div>
      </div>

      {/* ══ SAFE FK-ORDERED RESTORE SECTION ══ */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs space-y-4">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <div>
            <h2 className="text-base font-black text-slate-900 flex items-center gap-2">
              <FiUpload className="text-indigo-600" />
              FK-Safe Backup Restore with Dry-Run Inspector
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Restores into the active database in topological order while preserving original IDs and syncing PostgreSQL sequences.
            </p>
          </div>
          <label className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-indigo-50 border border-indigo-200 text-xs font-bold text-indigo-800 cursor-pointer">
            <input
              type="checkbox"
              checked={preserveIds}
              onChange={(e) => setPreserveIds(e.target.checked)}
              className="rounded accent-indigo-600"
            />
            Preserve Original IDs (Recommended for Foreign Keys)
          </label>
        </div>

        <label className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 hover:border-indigo-400 bg-slate-50/70 hover:bg-indigo-50/30 p-6 transition-all cursor-pointer">
          <FiFileText size={26} className="text-indigo-500 mb-2" />
          <span className="text-xs font-black text-slate-800">
            {uploadedFileName ? `Selected: ${uploadedFileName}` : 'Click to choose an APSIMS_Backup_*.json snapshot'}
          </span>
          <span className="text-[11px] text-slate-500 mt-1">
            Automatic Dry-Run counts every table before any row is written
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
                {uploadedJson?._meta?.source_project && (
                  <p className="text-[11px] text-indigo-700 mt-0.5">
                    Source Snapshot: {uploadedJson._meta.source_project} ({new Date(uploadedJson._meta.created_at).toLocaleString()})
                  </p>
                )}
              </div>
              <button
                onClick={() => setConfirmRestoreModal(true)}
                disabled={restoring}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 text-white text-xs font-black shadow-sm hover:shadow-md disabled:opacity-60 cursor-pointer"
              >
                <FiShield size={13} />
                {restoring ? 'Restoring Rows…' : 'Execute Verified Restore'}
              </button>
            </div>

            <div className="max-h-52 overflow-y-auto rounded-xl border border-indigo-200/80 bg-white divide-y divide-slate-100">
              {dryRunPreview.results.slice(0, 60).map((r) => (
                <div key={r.table} className="px-3 py-1.5 flex items-center justify-between text-xs">
                  <span className="font-mono font-bold text-slate-700">{r.table}</span>
                  <span className="font-extrabold text-indigo-700">{r.sourceRows.toLocaleString()} rows</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {restoreReport && (
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-black text-slate-900 flex items-center gap-1.5">
                {restoreReport.errorCount === 0 ? (
                  <FiCheckCircle className="text-emerald-600" />
                ) : (
                  <FiAlertTriangle className="text-amber-600" />
                )}
                Restore Summary: {restoreReport.totalInserted.toLocaleString()} rows restored ({restoreReport.errorCount} warnings)
              </p>
            </div>
            <div className="max-h-60 overflow-y-auto rounded-xl border border-slate-200 bg-white divide-y divide-slate-100">
              {restoreReport.results.map((r) => (
                <div key={r.table} className="px-3 py-2 flex items-center justify-between gap-2 text-xs">
                  <span className="font-mono font-bold text-slate-700">{r.table}</span>
                  <div className="flex items-center gap-3">
                    <span className="text-slate-500">
                      {r.inserted}/{r.sourceRows} rows
                    </span>
                    {r.error ? (
                      <span className="text-[10px] font-bold text-rose-600 max-w-xs truncate" title={r.error}>
                        {r.error}
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-emerald-50 text-emerald-700">
                        Verified
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Confirm Restore Modal (anchored below navbar) */}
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
              <strong>{dryRunPreview.tablesPlanned} tables</strong> with <strong>{preserveIds ? 'ID Preservation ON' : 'Fresh Auto IDs'}</strong>.
              Existing matching primary IDs will be updated cleanly without losing foreign key links.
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
