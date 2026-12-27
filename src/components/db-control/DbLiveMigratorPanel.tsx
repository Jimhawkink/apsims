'use client';

import React, { useState } from 'react';
import toast from 'react-hot-toast';
import {
  FiCheckCircle,
  FiAlertTriangle,
  FiEye,
  FiEyeOff,
  FiArrowRight,
  FiPlay,
  FiShield,
  FiDownload,
  FiRefreshCw,
  FiRepeat,
  FiServer,
} from 'react-icons/fi';
import { ALL_APSIMS_TABLES, APSIMS_TABLE_GROUPS, buildSequenceResetSql } from '@/lib/db-tables';

interface MigrationRowStatus {
  table: string;
  status:
    | 'pending'
    | 'running'
    | 'migrated_verified'
    | 'empty_source'
    | 'skipped_missing_source'
    | 'count_mismatch'
    | 'error';
  sourceCount: number;
  migratedCount: number;
  targetCountBefore: number;
  targetCountAfter: number;
  verifiedZeroLoss: boolean;
  error?: string;
}

export default function DbLiveMigratorPanel({
  activeUrl,
  activeProjectName,
  onSwitchCompleted,
  onQuickBackup,
}: {
  activeUrl: string;
  activeProjectName: string;
  onSwitchCompleted: (newConfig: any) => void;
  onQuickBackup: () => Promise<void>;
}) {
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [targetName, setTargetName] = useState('');
  const [targetUrl, setTargetUrl] = useState('');
  const [targetAnonKey, setTargetAnonKey] = useState('');
  const [targetServiceKey, setTargetServiceKey] = useState('');
  const [showSecrets, setShowSecrets] = useState(false);

  const [testingTarget, setTestingTarget] = useState(false);
  const [targetProbe, setTargetProbe] = useState<any>(null);

  const [backupCompleted, setBackupCompleted] = useState(false);
  const [backingUp, setBackingUp] = useState(false);
  const [skipBackupConfirmed, setSkipBackupConfirmed] = useState(false);

  const [selectedGroupIds, setSelectedGroupIds] = useState<string[]>(
    APSIMS_TABLE_GROUPS.map((g) => g.id)
  );
  const [transferMode, setTransferMode] = useState<'upsert_with_ids' | 'skip_existing'>('upsert_with_ids');
  const [migrating, setMigrating] = useState(false);
  const [stopRequested, setStopRequested] = useState(false);
  const [tableRows, setTableRows] = useState<MigrationRowStatus[]>([]);
  const [progressIdx, setProgressIdx] = useState(0);
  const [totalTablesToRun, setTotalTablesToRun] = useState(0);

  const [parityChecking, setParityChecking] = useState(false);
  const [paritySummary, setParitySummary] = useState<any>(null);

  const [alsoSyncVercel, setAlsoSyncVercel] = useState(true);
  const [cutoverAck, setCutoverAck] = useState(false);
  const [switching, setSwitching] = useState(false);

  const selectedTables = APSIMS_TABLE_GROUPS.filter((g) => selectedGroupIds.includes(g.id)).flatMap(
    (g) => g.tables
  );

  const handleTestTarget = async () => {
    if (!targetUrl.trim() || !targetAnonKey.trim()) {
      return toast.error('Enter Target Supabase URL and Anon Key first.');
    }
    setTestingTarget(true);
    try {
      const res = await fetch('/api/system/db-test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'probe_target',
          url: targetUrl.trim(),
          anonKey: targetAnonKey.trim(),
          serviceRoleKey: targetServiceKey.trim(),
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        throw new Error(json.error || 'Target connection check failed');
      }
      setTargetProbe(json);
      if (json.sameAsActive) {
        toast.error('Target URL matches the active database. Enter a DIFFERENT Supabase project URL.');
      } else {
        toast.success(`Target reachable in ${json.latencyMs}ms! ${json.existingTables} core tables detected.`);
      }
    } catch (err: any) {
      toast.error(err?.message || 'Target probe failed');
    } finally {
      setTestingTarget(false);
    }
  };

  const handleRunPreBackup = async () => {
    setBackingUp(true);
    try {
      await onQuickBackup();
      setBackupCompleted(true);
    } finally {
      setBackingUp(false);
    }
  };

  const toggleGroup = (id: string) => {
    setSelectedGroupIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleStartLiveMigration = async () => {
    if (!targetUrl.trim() || !targetAnonKey.trim()) {
      return toast.error('Target credentials are missing.');
    }
    if (!targetServiceKey.trim()) {
      toast('Tip: Service Role Key was not provided — RLS on target may block protected writes.', {
        icon: '⚠️',
      });
    }
    if (selectedTables.length === 0) {
      return toast.error('Select at least one module group to migrate.');
    }

    setMigrating(true);
    setStopRequested(false);
    setParitySummary(null);
    setTotalTablesToRun(selectedTables.length);
    setProgressIdx(0);

    const initial: MigrationRowStatus[] = selectedTables.map((t) => ({
      table: t,
      status: 'pending',
      sourceCount: 0,
      migratedCount: 0,
      targetCountBefore: 0,
      targetCountAfter: 0,
      verifiedZeroLoss: false,
    }));
    setTableRows(initial);

    let totalRowsVerified = 0;
    let tablesMigratedCount = 0;
    const errList: string[] = [];

    for (let i = 0; i < selectedTables.length; i++) {
      if (stopRequested) break;
      const tbl = selectedTables[i];
      setProgressIdx(i + 1);
      setTableRows((prev) =>
        prev.map((r) => (r.table === tbl ? { ...r, status: 'running' } : r))
      );

      try {
        const res = await fetch('/api/system/db-migrate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'migrate_table',
            targetUrl: targetUrl.trim(),
            targetAnonKey: targetAnonKey.trim(),
            targetServiceRoleKey: targetServiceKey.trim(),
            table: tbl,
            mode: transferMode,
          }),
        });
        const json = await res.json();

        const nextRow: MigrationRowStatus = {
          table: tbl,
          status: json.status || (res.ok ? 'migrated_verified' : 'error'),
          sourceCount: Number(json.sourceCount) || 0,
          migratedCount: Number(json.migratedCount) || 0,
          targetCountBefore: Number(json.targetCountBefore) || 0,
          targetCountAfter: Number(json.targetCountAfter) || 0,
          verifiedZeroLoss: Boolean(json.verifiedZeroLoss),
          error: json.error,
        };

        if (nextRow.error) errList.push(`${tbl}: ${nextRow.error}`);
        if (nextRow.verifiedZeroLoss && nextRow.sourceCount > 0) {
          tablesMigratedCount += 1;
          totalRowsVerified += nextRow.sourceCount;
        }

        setTableRows((prev) => prev.map((r) => (r.table === tbl ? nextRow : r)));
      } catch (err: any) {
        errList.push(`${tbl}: ${err?.message || 'Network failure'}`);
        setTableRows((prev) =>
          prev.map((r) =>
            r.table === tbl
              ? { ...r, status: 'error', error: err?.message || 'Request error', verifiedZeroLoss: false }
              : r
          )
        );
      }
    }

    // Record audit completion
    await fetch('/api/system/db-migrate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'log_complete',
        targetUrl: targetUrl.trim(),
        targetAnonKey: targetAnonKey.trim(),
        targetServiceRoleKey: targetServiceKey.trim(),
        tablesProcessed: tablesMigratedCount,
        rowsVerified: totalRowsVerified,
        allParityOk: errList.length === 0,
        errors: errList.slice(0, 20),
      }),
    }).catch(() => {});

    setMigrating(false);
    if (errList.length === 0) {
      toast.success(
        `Zero-Loss Transfer Complete! Verified ${totalRowsVerified.toLocaleString()} rows across ${tablesMigratedCount} populated tables.`,
        { duration: 6000 }
      );
    } else {
      toast.error(`Transfer completed with ${errList.length} error(s). Inspect rows below before cutover.`);
    }
  };

  const handleParityCheck = async () => {
    setParityChecking(true);
    try {
      const res = await fetch('/api/system/db-migrate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'parity_check',
          targetUrl: targetUrl.trim(),
          targetAnonKey: targetAnonKey.trim(),
          targetServiceRoleKey: targetServiceKey.trim(),
          tables: selectedTables,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Parity audit failed');
      setParitySummary(json);
      if (json.ok) {
        toast.success(`100% Parity Verified! Source ${json.totalSourceRows.toLocaleString()} == Target ${json.totalTargetRows.toLocaleString()} rows.`);
      } else {
        toast.error(`${json.mismatchCount} table(s) still have count mismatches.`);
      }
    } catch (err: any) {
      toast.error(err?.message || 'Parity audit failed');
    } finally {
      setParityChecking(false);
    }
  };

  const handleDownloadSeqSql = () => {
    const sql = buildSequenceResetSql(ALL_APSIMS_TABLES);
    const blob = new Blob([sql], { type: 'text/sql;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'apsims_target_sequence_sync.sql';
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Sequence alignment SQL downloaded.');
  };

  const handleCutoverSwitch = async () => {
    if (!cutoverAck) {
      return toast.error('Confirm parity verification checkbox before switching live traffic.');
    }
    setSwitching(true);
    try {
      const res = await fetch('/api/system/db-config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          projectName: targetName.trim() || 'Switched Supabase Project',
          environmentLabel: 'Production',
          url: targetUrl.trim(),
          anonKey: targetAnonKey.trim(),
          serviceRoleKey: targetServiceKey.trim(),
          notes: `Zero-Loss Migrated from ${activeProjectName}`,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Switch failed');

      if (alsoSyncVercel) {
        await fetch('/api/system/env-vault', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'sync_active_db_to_vercel',
            serviceRoleKey: targetServiceKey.trim(),
          }),
        }).catch(() => {});
      }

      onSwitchCompleted(json.config);
      toast.success('APSIMS Web + Mobile APK switched cleanly to the new Supabase project!', {
        duration: 6000,
      });
    } catch (err: any) {
      toast.error(err?.message || 'Cutover switch failed');
    } finally {
      setSwitching(false);
    }
  };

  const stepsMeta = [
    { num: 1 as const, label: '1. Connect & Probe Target' },
    { num: 2 as const, label: '2. Safety Snapshot Guard' },
    { num: 3 as const, label: '3. Live Table Transfer' },
    { num: 4 as const, label: '4. Parity & Cutover' },
  ];

  const pct = totalTablesToRun > 0 ? Math.round((progressIdx / totalTablesToRun) * 100) : 0;
  const errorRows = tableRows.filter((r) => r.status === 'error' || r.status === 'count_mismatch');
  const populatedMigrated = tableRows.filter((r) => r.sourceCount > 0);

  return (
    <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs space-y-5">
      {/* Stepper Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div>
          <h2 className="text-base font-black text-slate-900 flex items-center gap-2">
            <FiRepeat className="text-blue-600" />
            4-Step Zero-Data-Loss Supabase Migration Wizard
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Active Source: <span className="font-mono font-bold text-slate-700">{activeUrl}</span>
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {stepsMeta.map((s) => (
            <button
              key={s.num}
              onClick={() => setStep(s.num)}
              className={`px-3 py-1.5 rounded-xl text-xs font-extrabold transition-all cursor-pointer ${
                step === s.num
                  ? 'bg-blue-600 text-white shadow-sm'
                  : step > s.num
                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      {/* ── STEP 1 ── */}
      {step === 1 && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-[11px] font-black uppercase text-slate-500 mb-1">
                Target Project Label
              </label>
              <input
                value={targetName}
                onChange={(e) => setTargetName(e.target.value)}
                placeholder="e.g. APSIMS 2027 Supabase Cluster"
                className="w-full px-3.5 py-2.5 text-xs font-semibold rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-[11px] font-black uppercase text-slate-500 mb-1">
                Target Supabase Project URL *
              </label>
              <input
                value={targetUrl}
                onChange={(e) => setTargetUrl(e.target.value)}
                placeholder="https://your-new-project.supabase.co"
                className="w-full px-3.5 py-2.5 text-xs font-mono font-semibold rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-[11px] font-black uppercase text-slate-500 mb-1">
                Target Anon / Publishable Key *
              </label>
              <div className="relative">
                <input
                  type={showSecrets ? 'text' : 'password'}
                  value={targetAnonKey}
                  onChange={(e) => setTargetAnonKey(e.target.value)}
                  placeholder="eyJhbGciOiJIUzI1NiIs..."
                  className="w-full pl-3.5 pr-9 py-2.5 text-xs font-mono rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <button
                  type="button"
                  onClick={() => setShowSecrets((v) => !v)}
                  className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-700"
                >
                  {showSecrets ? <FiEyeOff size={14} /> : <FiEye size={14} />}
                </button>
              </div>
            </div>
            <div>
              <label className="block text-[11px] font-black uppercase text-slate-500 mb-1">
                Target Service Role Key (Required for RLS-bypass bulk transfer)
              </label>
              <input
                type={showSecrets ? 'text' : 'password'}
                value={targetServiceKey}
                onChange={(e) => setTargetServiceKey(e.target.value)}
                placeholder="eyJhbGciOiJIUzI1NiIs... (held in memory only)"
                className="w-full px-3.5 py-2.5 text-xs font-mono rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <button
              onClick={handleTestTarget}
              disabled={testingTarget}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-black hover:bg-slate-800 disabled:opacity-60 cursor-pointer"
            >
              <FiServer size={13} />
              {testingTarget ? 'Probing Target Supabase…' : 'Run Target Pre-Flight Check'}
            </button>
            <button
              onClick={() => setStep(2)}
              disabled={!targetUrl || !targetAnonKey}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-blue-600 text-white text-xs font-black hover:bg-blue-700 disabled:opacity-40 cursor-pointer"
            >
              Next: Safety Snapshot <FiArrowRight size={13} />
            </button>
          </div>

          {targetProbe && (
            <div
              className={`rounded-2xl border p-4 text-xs space-y-2 ${
                targetProbe.schemaInitialized
                  ? 'bg-emerald-50/70 border-emerald-200 text-emerald-950'
                  : 'bg-amber-50/80 border-amber-200 text-amber-950'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-black flex items-center gap-1.5">
                  {targetProbe.schemaInitialized ? (
                    <FiCheckCircle className="text-emerald-600" />
                  ) : (
                    <FiAlertTriangle className="text-amber-600" />
                  )}
                  Target Status: {targetProbe.latencyMs}ms · {targetProbe.existingTables}/{targetProbe.tablesChecked} core tables found ·{' '}
                  {targetProbe.totalSampleRows.toLocaleString()} existing rows
                </p>
                {targetProbe.hasServicePrivilege && (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-emerald-600 text-white">
                    Service Role Verified
                  </span>
                )}
              </div>
              {!targetProbe.schemaInitialized && (
                <p className="opacity-90">
                  Target schema appears empty! Make sure you run your APSIMS SQL migrations (plus{' '}
                  <code className="font-mono font-bold">migrations/system_db_routing.sql</code>) on the target Supabase SQL Editor before running Step 3 transfer.
                </p>
              )}
            </div>
          )}
        </div>
      )}

      {/* ── STEP 2 ── */}
      {step === 2 && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-5 space-y-3">
            <h3 className="text-sm font-black text-emerald-950 flex items-center gap-2">
              <FiShield className="text-emerald-600" />
              Pre-Migration Disaster Recovery Snapshot
            </h3>
            <p className="text-xs text-emerald-900/90 leading-relaxed">
              Before transferring live production data to the new Supabase project, export a complete JSON snapshot of{' '}
              <strong>{activeProjectName}</strong> ({ALL_APSIMS_TABLES.length} registered tables) as an immutable offline fallback.
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <button
                onClick={handleRunPreBackup}
                disabled={backingUp}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-black hover:bg-emerald-700 disabled:opacity-60 shadow-sm cursor-pointer"
              >
                {backingUp ? <FiRefreshCw size={13} className="animate-spin" /> : <FiDownload size={13} />}
                {backingUp ? 'Generating Full Snapshot…' : 'Download Full Pre-Switch Backup (.json)'}
              </button>
              {backupCompleted && (
                <span className="inline-flex items-center gap-1.5 text-xs font-black text-emerald-700">
                  <FiCheckCircle /> Snapshot Downloaded Safely
                </span>
              )}
            </div>
          </div>

          <label className="flex items-center gap-2 text-xs font-semibold text-slate-600 cursor-pointer">
            <input
              type="checkbox"
              checked={skipBackupConfirmed}
              onChange={(e) => setSkipBackupConfirmed(e.target.checked)}
              className="rounded accent-blue-600"
            />
            I confirm I already hold a recent verified backup if skipping download above.
          </label>

          <div className="flex justify-between pt-2">
            <button
              onClick={() => setStep(1)}
              className="px-4 py-2 rounded-xl text-xs font-bold border border-slate-200 text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Back
            </button>
            <button
              onClick={() => setStep(3)}
              disabled={!backupCompleted && !skipBackupConfirmed}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-blue-600 text-white text-xs font-black hover:bg-blue-700 disabled:opacity-40 cursor-pointer"
            >
              Next: Transfer Data <FiArrowRight size={13} />
            </button>
          </div>
        </div>
      )}

      {/* ── STEP 3 ── */}
      {step === 3 && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <button
                onClick={() => setSelectedGroupIds(APSIMS_TABLE_GROUPS.map((g) => g.id))}
                className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
              >
                Select All ({APSIMS_TABLE_GROUPS.length} Groups)
              </button>
              <button
                onClick={() => setSelectedGroupIds([])}
                className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
              >
                Clear
              </button>
            </div>
            <select
              value={transferMode}
              onChange={(e) => setTransferMode(e.target.value as any)}
              className="px-3 py-1.5 text-xs font-bold border border-slate-200 rounded-xl bg-white"
            >
              <option value="upsert_with_ids">Upsert Preserving IDs (Zero Loss · Recommended)</option>
              <option value="skip_existing">Insert Only Missing IDs (Skip Existing)</option>
            </select>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
            {APSIMS_TABLE_GROUPS.map((g) => {
              const checked = selectedGroupIds.includes(g.id);
              return (
                <label
                  key={g.id}
                  className={`flex items-start gap-2 p-2.5 rounded-xl border text-xs cursor-pointer transition-all ${
                    checked
                      ? 'border-blue-400 bg-blue-50/70 text-blue-950'
                      : 'border-slate-200 bg-slate-50/60 text-slate-600'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleGroup(g.id)}
                    className="mt-0.5 accent-blue-600"
                  />
                  <div>
                    <div className="font-black leading-tight">{g.label}</div>
                    <div className="text-[10px] opacity-75">{g.tables.length} tables</div>
                  </div>
                </label>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <div className="flex items-center gap-2">
              <button
                onClick={handleStartLiveMigration}
                disabled={migrating || selectedTables.length === 0}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 text-white text-xs font-black shadow-sm hover:shadow-md disabled:opacity-50 cursor-pointer"
              >
                {migrating ? <FiRefreshCw size={13} className="animate-spin" /> : <FiPlay size={13} />}
                {migrating
                  ? `Migrating ${progressIdx}/${totalTablesToRun}…`
                  : `Start Live Transfer (${selectedTables.length} tables)`}
              </button>
              {migrating && (
                <button
                  onClick={() => setStopRequested(true)}
                  className="px-3 py-2 rounded-xl text-xs font-black bg-rose-100 text-rose-700 hover:bg-rose-200 cursor-pointer"
                >
                  Pause After Current Table
                </button>
              )}
              <button
                onClick={handleDownloadSeqSql}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border border-slate-200 text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                <FiDownload size={12} /> Sequence Sync SQL
              </button>
            </div>
            <button
              onClick={() => setStep(4)}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-black hover:bg-slate-800 cursor-pointer"
            >
              Next: Verify Parity &amp; Cutover <FiArrowRight size={13} />
            </button>
          </div>

          {tableRows.length > 0 && (
            <div className="space-y-2.5 pt-2">
              <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-blue-600 to-emerald-500 transition-all duration-300"
                  style={{ width: `${pct}%` }}
                />
              </div>
              <div className="flex items-center justify-between text-[11px] font-bold text-slate-600">
                <span>
                  Progress: {progressIdx}/{totalTablesToRun} tables ({pct}%)
                </span>
                <span>
                  Populated migrated: {populatedMigrated.length} · Errors: {errorRows.length}
                </span>
              </div>

              <div className="max-h-64 overflow-y-auto rounded-xl border border-slate-200 divide-y divide-slate-100">
                {tableRows
                  .filter((r) => r.sourceCount > 0 || r.status === 'error' || r.status === 'running')
                  .map((r) => (
                    <div key={r.table} className="px-3 py-2 flex items-center justify-between gap-2 text-xs">
                      <span className="font-mono font-bold text-slate-800">{r.table}</span>
                      <div className="flex items-center gap-3">
                        <span className="text-slate-500">
                          Src: <strong>{r.sourceCount}</strong> → Target: <strong>{r.targetCountAfter}</strong>
                        </span>
                        {r.status === 'migrated_verified' && (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-emerald-50 text-emerald-700">
                            100% Parity
                          </span>
                        )}
                        {r.status === 'running' && (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-blue-50 text-blue-700">
                            Copying…
                          </span>
                        )}
                        {r.error && (
                          <span className="text-[10px] font-bold text-rose-600 max-w-xs truncate" title={r.error}>
                            {r.error}
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ── STEP 4 ── */}
      {step === 4 && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-indigo-200 bg-indigo-50/50 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-black text-indigo-950">
                  Final Source vs Target Exact Row Parity Verification
                </h3>
                <p className="text-xs text-indigo-800/80">
                  Confirms Target Supabase has every single record from Source before switching Web &amp; Mobile APK traffic.
                </p>
              </div>
              <button
                onClick={handleParityCheck}
                disabled={parityChecking}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-black hover:bg-indigo-700 disabled:opacity-60 cursor-pointer"
              >
                <FiRefreshCw size={13} className={parityChecking ? 'animate-spin' : ''} />
                {parityChecking ? 'Auditing Parity…' : 'Run Parity Audit'}
              </button>
            </div>

            {paritySummary && (
              <div
                className={`rounded-xl border p-3 text-xs ${
                  paritySummary.ok
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                    : 'bg-rose-50 border-rose-200 text-rose-900'
                }`}
              >
                <p className="font-black">
                  Source Rows: {paritySummary.totalSourceRows.toLocaleString()} vs Target Rows:{' '}
                  {paritySummary.totalTargetRows.toLocaleString()} ({paritySummary.mismatchCount} mismatched tables)
                </p>
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4 space-y-3">
            <label className="flex items-center gap-2 text-xs font-bold text-slate-800 cursor-pointer">
              <input
                type="checkbox"
                checked={alsoSyncVercel}
                onChange={(e) => setAlsoSyncVercel(e.target.checked)}
                className="rounded accent-indigo-600"
              />
              Also push new Supabase URL, Anon Key &amp; Service Key to Vercel Environment Variables (if token vaulted)
            </label>

            <label className="flex items-center gap-2 text-xs font-bold text-slate-800 cursor-pointer">
              <input
                type="checkbox"
                checked={cutoverAck}
                onChange={(e) => setCutoverAck(e.target.checked)}
                className="rounded accent-emerald-600"
              />
              I verified target data parity and want to switch both APSIMS Web App &amp; Android APK to{' '}
              <span className="font-mono text-indigo-700">{targetUrl || 'Target Project'}</span> now.
            </label>

            <div className="flex items-center justify-between pt-1">
              <button
                onClick={() => setStep(3)}
                className="px-4 py-2 rounded-xl text-xs font-bold border border-slate-200 text-slate-700 hover:bg-white cursor-pointer"
              >
                Back to Transfer
              </button>
              <button
                onClick={handleCutoverSwitch}
                disabled={switching || !cutoverAck}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 text-white text-xs font-black shadow-md hover:shadow-lg disabled:opacity-40 cursor-pointer"
              >
                <FiShield size={14} />
                {switching ? 'Switching Production Traffic…' : 'Execute Atomic Switch (Web + APK)'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
