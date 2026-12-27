'use client';

import React, { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import {
  FiShield,
  FiDatabase,
  FiEye,
  FiEyeOff,
  FiCheckCircle,
  FiRotateCcw,
  FiSmartphone,
  FiServer,
  FiRepeat,
  FiCopy,
  FiAlertTriangle,
} from 'react-icons/fi';
import { supabase, setRuntimeSupabaseConfig } from '@/lib/supabase';
import { ALL_APSIMS_TABLES } from '@/lib/db-tables';
import type { SafeEnvStatusRow, EnvCategoryMeta } from '@/lib/env-vault';
import {
  DbControlHeader,
  DbNavTabs,
  StatusNoticeBanner,
  type DbControlTab,
} from '@/components/db-control/DbControlPrimitives';
import DbLiveMigratorPanel from '@/components/db-control/DbLiveMigratorPanel';
import DbEnvVaultPanel from '@/components/db-control/DbEnvVaultPanel';
import DbBackupRestorePanel from '@/components/db-control/DbBackupRestorePanel';
import DbSqlAuditPanel from '@/components/db-control/DbSqlAuditPanel';

const isAllowedSuperRole = (r?: string | null) => {
  const norm = String(r || '').toLowerCase().replace(/[\s_-]+/g, '').trim();
  return norm === 'admin' || norm === 'superadmin';
};

export default function SuperAdminDatabaseVaultPage() {
  const [authChecking, setAuthChecking] = useState(true);
  const [authorized, setAuthorized] = useState(false);

  const [tab, setTab] = useState<DbControlTab>('switcher');
  const [showKpis, setShowKpis] = useState(true);
  const [schoolInfo, setSchoolInfo] = useState<{ school_name?: string; registration_number?: string; knec_code?: string }>({});
  const [dbConfig, setDbConfig] = useState<any>(null);
  const [auditTrail, setAuditTrail] = useState<any[]>([]);
  const [bootstrapSql, setBootstrapSql] = useState('');
  const [probeData, setProbeData] = useState<any>(null);
  const [loadingProbe, setLoadingProbe] = useState(false);
  const [backingUp, setBackingUp] = useState(false);

  const [envCategories, setEnvCategories] = useState<EnvCategoryMeta[]>([]);
  const [envItems, setEnvItems] = useState<SafeEnvStatusRow[]>([]);
  const [vercelMeta, setVercelMeta] = useState({
    projectId: 'apsims',
    teamId: '',
    tokenConfigured: false,
  });

  // Switcher form state
  const [formProjectName, setFormProjectName] = useState('');
  const [formEnvLabel, setFormEnvLabel] = useState('Production');
  const [formUrl, setFormUrl] = useState('');
  const [formAnonKey, setFormAnonKey] = useState('');
  const [formServiceKey, setFormServiceKey] = useState('');
  const [formRootServiceKey, setFormRootServiceKey] = useState('');
  const [formNotes, setFormNotes] = useState('');
  const [showKeys, setShowKeys] = useState(false);
  const [testingSwitch, setTestingSwitch] = useState(false);
  const [switchTestResult, setSwitchTestResult] = useState<any>(null);
  const [switchingDb, setSwitchingDb] = useState(false);
  const [confirmModal, setConfirmModal] = useState<
    | null
    | { type: 'switch'; payload: any }
    | { type: 'rollback' }
  >(null);

  const loadAll = useCallback(async () => {
    try {
      const [cfgRes, vaultRes, schoolRes] = await Promise.all([
        fetch('/api/system/db-config?includeAudit=1&includeSql=1', { cache: 'no-store' }),
        fetch('/api/system/env-vault', { cache: 'no-store' }),
        supabase.from('school_details').select('school_name, registration_number, knec_code').limit(1).maybeSingle(),
      ]);
      if (schoolRes?.data) {
        setSchoolInfo(schoolRes.data);
      }
      if (cfgRes.ok) {
        const cfg = await cfgRes.json();
        setDbConfig(cfg);
        setAuditTrail(cfg.auditTrail || []);
        if (cfg.bootstrapSql) setBootstrapSql(cfg.bootstrapSql);
        setFormProjectName((prev) => prev || cfg.projectName || '');
        setFormEnvLabel(cfg.environmentLabel || 'Production');
      }
      if (vaultRes.ok) {
        const v = await vaultRes.json();
        setEnvCategories(v.categories || []);
        setEnvItems(v.items || []);
        setVercelMeta({
          projectId: v.vercelProjectId || 'apsims',
          teamId: v.vercelTeamId || '',
          tokenConfigured: Boolean(v.vercelTokenConfigured),
        });
      }
    } catch {
      // Non-fatal
    }
  }, []);

  const handleProbeActive = useCallback(async () => {
    setLoadingProbe(true);
    try {
      const res = await fetch('/api/system/db-test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode: 'probe_active' }),
      });
      const json = await res.json();
      if (res.ok && json.ok) {
        setProbeData(json);
      }
    } catch {
      // Ignore probe failures
    } finally {
      setLoadingProbe(false);
    }
  }, []);

  useEffect(() => {
    const checkAccess = async () => {
      try {
        const res = await fetch('/api/auth/session', { cache: 'no-store' });
        if (!res.ok) {
          setAuthorized(false);
          setAuthChecking(false);
          return;
        }
        const { user } = await res.json();
        const isSuper = isAllowedSuperRole(user?.role) || isAllowedSuperRole(user?.user_type);
        setAuthorized(isSuper);
        setAuthChecking(false);
        if (isSuper) {
          await loadAll();
          await handleProbeActive();
        }
      } catch {
        setAuthorized(false);
        setAuthChecking(false);
      }
    };
    checkAccess();
  }, [loadAll, handleProbeActive]);

  const handleQuickBackup = async () => {
    setBackingUp(true);
    try {
      const res = await fetch('/api/backup?tables=all');
      if (!res.ok) throw new Error('Backup export failed');
      const blob = await res.blob();
      const dlUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = dlUrl;
      a.download = `APSIMS_Full_Vault_${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(dlUrl);
      toast.success('Complete 190+ table JSON snapshot downloaded!');
    } catch (err: any) {
      toast.error(err?.message || 'Backup failed');
    } finally {
      setBackingUp(false);
    }
  };

  const handleTestCandidateDb = async () => {
    if (!formUrl.trim() || !formAnonKey.trim()) {
      return toast.error('Enter Supabase URL and Anon Key first.');
    }
    setTestingSwitch(true);
    try {
      const res = await fetch('/api/system/db-test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'probe_target',
          url: formUrl.trim(),
          anonKey: formAnonKey.trim(),
          serviceRoleKey: formServiceKey.trim(),
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) throw new Error(json.error || 'Connection test failed');
      setSwitchTestResult(json);
      toast.success(`Verified! Latency ${json.latencyMs}ms · ${json.existingTables} core tables detected.`);
    } catch (err: any) {
      toast.error(err?.message || 'Probe failed');
    } finally {
      setTestingSwitch(false);
    }
  };

  const executeConfirmedAction = async () => {
    if (!confirmModal) return;
    setSwitchingDb(true);
    try {
      const bodyPayload =
        confirmModal.type === 'rollback'
          ? { action: 'rollback_default', rootServiceRoleKey: formRootServiceKey.trim() }
          : confirmModal.payload;

      const res = await fetch('/api/system/db-config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(bodyPayload),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Database switch failed');

      if (json.config?.url && json.config?.anonKey) {
        setRuntimeSupabaseConfig(
          json.config.isDefault
            ? null
            : {
                url: json.config.url,
                anonKey: json.config.anonKey,
                projectName: json.config.projectName,
                version: json.config.version,
                switchedAt: json.config.switchedAt,
              },
          true
        );
      }

      if (Array.isArray(json.warnings) && json.warnings.length > 0) {
        toast(json.warnings[0], { icon: '⚠️', duration: 7000 });
      } else {
        toast.success(
          confirmModal.type === 'rollback'
            ? 'Rolled back to Default Environment Supabase project!'
            : `Switched Web + APK to "${json.config?.projectName}" (v${json.config?.version})!`,
          { duration: 6000 }
        );
      }

      setConfirmModal(null);
      setFormServiceKey('');
      await loadAll();
      await handleProbeActive();
    } catch (err: any) {
      toast.error(err?.message || 'Switch operation failed');
    } finally {
      setSwitchingDb(false);
    }
  };

  if (authChecking) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 rounded-full border-4 border-indigo-600 border-t-transparent animate-spin" />
          <p className="text-xs font-black uppercase tracking-wider text-slate-500">
            Verifying Super Admin Clearance…
          </p>
        </div>
      </div>
    );
  }

  if (!authorized) {
    return (
      <div className="max-w-xl mx-auto mt-12 bg-white rounded-3xl border border-rose-200 shadow-xl p-8 text-center space-y-4">
        <div className="w-16 h-16 mx-auto rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center">
          <FiShield size={32} />
        </div>
        <h1 className="text-xl font-black text-slate-900">Restricted — Super Admin Only</h1>
        <p className="text-xs text-slate-600 leading-relaxed">
          Database switching, live migration, Vercel environment variables, and encrypted credentials vault are locked to{' '}
          <strong>Super Admin</strong> accounts. Principal, Bursar, and Teacher roles cannot access infrastructure secrets.
        </p>
      </div>
    );
  }

  const configuredEnvsCount = envItems.filter((i) => i.configured).length;

  return (
    <div className="space-y-3 pb-16">
      <DbControlHeader
        kpis={{
          schoolName: schoolInfo.school_name,
          moeReg: schoolInfo.registration_number,
          knecCode: schoolInfo.knec_code,
          projectName: dbConfig?.projectName || 'Primary Supabase',
          environmentLabel: dbConfig?.environmentLabel || 'Production',
          isDefault: dbConfig?.isDefault !== false,
          sourceLabel:
            dbConfig?.source === 'bootstrap-db'
              ? 'Global Bootstrap'
              : dbConfig?.source === 'local-override'
              ? 'Local Node'
              : 'Env Default',
          latencyMs: probeData?.latencyMs ?? null,
          existingTables: probeData?.existingTables ?? 0,
          totalInventoryTables: ALL_APSIMS_TABLES.length,
          totalSampleRows: probeData?.totalSampleRows ?? 0,
          configuredEnvs: configuredEnvsCount,
          totalEnvs: envItems.length || 54,
          version: dbConfig?.version || 1,
          lastSwitchedAt: dbConfig?.switchedAt || '',
        }}
        activeTab={tab}
        onSelectTab={setTab}
        showKpis={showKpis}
        onToggleKpis={() => setShowKpis((v) => !v)}
        loadingProbe={loadingProbe}
        onProbeActive={handleProbeActive}
        onQuickBackup={handleQuickBackup}
        backingUp={backingUp}
      />

      {probeData && !probeData.routingTableReady && (
        <StatusNoticeBanner
          tone="amber"
          title="Bootstrap Routing SQL Not Initialized Yet"
          message='Run "migrations/system_db_routing.sql" in your root Supabase SQL Editor (click "SQL Setup & Audit" tab) so global multi-device switching (Vercel + Android APK) persists permanently across cold restarts.'
        />
      )}

      <DbNavTabs
        activeTab={tab}
        onChange={setTab}
        envCount={configuredEnvsCount}
        auditCount={auditTrail.length}
      />

      {/* ══════ TAB 1: LIVE DATABASE SWITCHER ══════ */}
      {tab === 'switcher' && (
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
          <div className="xl:col-span-2 bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-slate-100 pb-3">
              <div>
                <h2 className="text-base font-black text-slate-900 flex items-center gap-2">
                  <FiRepeat className="text-indigo-600" />
                  Live Supabase Project Switcher (Web + Mobile APK)
                </h2>
                <p className="text-xs text-slate-500">
                  Switch APSIMS web &amp; Android APK simultaneously to another Supabase project without exposing service keys.
                </p>
              </div>
              {dbConfig && !dbConfig.isDefault && (
                <button
                  onClick={() => setConfirmModal({ type: 'rollback' })}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-black bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100 cursor-pointer"
                >
                  <FiRotateCcw size={12} /> Revert to Env Default
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-[11px] font-black uppercase text-slate-500 mb-1">
                  Target Project Display Name
                </label>
                <input
                  value={formProjectName}
                  onChange={(e) => setFormProjectName(e.target.value)}
                  placeholder="e.g. APSIMS 2027 Supabase Cluster"
                  className="w-full px-3.5 py-2.5 text-xs font-semibold rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <div>
                <label className="block text-[11px] font-black uppercase text-slate-500 mb-1">
                  Environment Label
                </label>
                <select
                  value={formEnvLabel}
                  onChange={(e) => setFormEnvLabel(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-xs font-bold rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="Production">Production</option>
                  <option value="Staging">Staging / Testing</option>
                  <option value="DR Failover">Disaster Recovery Failover</option>
                </select>
              </div>
              <div className="md:col-span-2">
                <label className="block text-[11px] font-black uppercase text-slate-500 mb-1">
                  New Supabase Project URL *
                </label>
                <input
                  value={formUrl}
                  onChange={(e) => setFormUrl(e.target.value)}
                  placeholder="https://newprojectref.supabase.co"
                  className="w-full px-3.5 py-2.5 text-xs font-mono font-semibold rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <div>
                <label className="block text-[11px] font-black uppercase text-slate-500 mb-1">
                  New Anon / Publishable Key *
                </label>
                <div className="relative">
                  <input
                    type={showKeys ? 'text' : 'password'}
                    value={formAnonKey}
                    onChange={(e) => setFormAnonKey(e.target.value)}
                    placeholder="eyJhbGciOiJIUzI1NiIs..."
                    className="w-full pl-3.5 pr-9 py-2.5 text-xs font-mono rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                  <button
                    type="button"
                    onClick={() => setShowKeys((v) => !v)}
                    className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-700"
                  >
                    {showKeys ? <FiEyeOff size={14} /> : <FiEye size={14} />}
                  </button>
                </div>
              </div>
              <div>
                <label className="block text-[11px] font-black uppercase text-slate-500 mb-1">
                  New Service Role Key (Encrypted Server Vault)
                </label>
                <input
                  type={showKeys ? 'text' : 'password'}
                  value={formServiceKey}
                  onChange={(e) => setFormServiceKey(e.target.value)}
                  placeholder="Optional · never returned to browser"
                  className="w-full px-3.5 py-2.5 text-xs font-mono rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <div className="md:col-span-2">
                <label className="block text-[11px] font-black uppercase text-slate-500 mb-1">
                  Switch Audit Note / Reason
                </label>
                <input
                  value={formNotes}
                  onChange={(e) => setFormNotes(e.target.value)}
                  placeholder="e.g. Upgraded to dedicated Supabase Pro cluster after parity verification"
                  className="w-full px-3.5 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>

            {switchTestResult && (
              <div
                className={`rounded-xl border p-3.5 text-xs space-y-1.5 ${
                  switchTestResult.schemaInitialized
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                    : 'bg-amber-50 border-amber-200 text-amber-950'
                }`}
              >
                <p className="font-black flex items-center gap-1.5">
                  <FiCheckCircle />
                  Target Reachable ({switchTestResult.latencyMs}ms) · {switchTestResult.existingTables}/
                  {switchTestResult.tablesChecked} core tables · {switchTestResult.totalSampleRows.toLocaleString()} rows
                </p>
                {!switchTestResult.schemaInitialized && (
                  <p className="text-[11px]">
                    Warning: Schema appears empty on target! Use the <strong>Zero-Loss Migrator</strong> tab before cutting over live traffic.
                  </p>
                )}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <button
                onClick={handleTestCandidateDb}
                disabled={testingSwitch}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-black hover:bg-slate-800 disabled:opacity-60 cursor-pointer"
              >
                <FiServer size={13} />
                {testingSwitch ? 'Testing Connection…' : 'Test Target Connection'}
              </button>

              <button
                onClick={() => {
                  if (!formUrl.trim() || !formAnonKey.trim()) {
                    return toast.error('Provide Target Supabase URL and Anon Key first.');
                  }
                  setConfirmModal({
                    type: 'switch',
                    payload: {
                      projectName: formProjectName.trim() || 'Switched Supabase Project',
                      environmentLabel: formEnvLabel,
                      url: formUrl.trim(),
                      anonKey: formAnonKey.trim(),
                      serviceRoleKey: formServiceKey.trim(),
                      rootServiceRoleKey: formRootServiceKey.trim(),
                      notes: formNotes.trim(),
                    },
                  });
                }}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#047857] to-[#1d4ed8] text-white text-xs font-black shadow-sm hover:shadow-md cursor-pointer"
              >
                <FiDatabase size={13} />
                Activate Switched Database (Web + APK)
              </button>
            </div>
          </div>

          <div className="space-y-4">
            <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-xs space-y-3">
              <h3 className="text-xs font-black uppercase tracking-wider text-slate-800 flex items-center gap-2">
                <FiSmartphone className="text-cyan-600" />
                Live Discovery Endpoint (APK &amp; Web)
              </h3>
              <p className="text-[11px] text-slate-500 leading-relaxed">
                Both Next.js Web and APSIMS Android APK pull active Supabase coordinates from this public-safe endpoint at launch:
              </p>
              <div className="flex items-center gap-2 bg-slate-950 text-cyan-300 px-3 py-2 rounded-xl font-mono text-[11px]">
                <span className="truncate flex-1">/api/system/db-config</span>
                <button
                  onClick={() => {
                    navigator.clipboard.writeText(`${window.location.origin}/api/system/db-config`);
                    toast.success('Discovery URL copied!');
                  }}
                  className="text-white/80 hover:text-white cursor-pointer"
                >
                  <FiCopy size={12} />
                </button>
              </div>
              <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 text-[11px] space-y-1">
                <div className="flex justify-between">
                  <span className="text-slate-500 font-bold">Active URL:</span>
                  <span className="font-mono font-bold text-slate-800 truncate max-w-[180px]" title={dbConfig?.url}>
                    {dbConfig?.url || 'Env Default'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 font-bold">Server Service Key:</span>
                  <span className="font-black text-emerald-700">
                    {dbConfig?.hasServerServiceKey ? 'Vaulted ✓' : 'Anon Fallback'}
                  </span>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-xs space-y-2.5">
              <h3 className="text-xs font-black uppercase tracking-wider text-slate-800">
                Recent Switched Targets ({dbConfig?.history?.length || 0})
              </h3>
              {!dbConfig?.history?.length ? (
                <p className="text-[11px] text-slate-500 py-3">
                  No previous targets cached yet. Switching creates 1-click rollback history here automatically.
                </p>
              ) : (
                <div className="space-y-2 max-h-60 overflow-y-auto">
                  {dbConfig.history.map((h: any, idx: number) => (
                    <div key={`${h.url}-${idx}`} className="rounded-xl border border-slate-200 p-2.5 bg-slate-50/70 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-black text-slate-800 truncate">{h.projectName}</span>
                        <button
                          onClick={() => {
                            setFormProjectName(h.projectName);
                            setFormEnvLabel(h.environmentLabel || 'Production');
                            setFormUrl(h.url);
                            setFormAnonKey(h.anonKey);
                            toast.success('Loaded previous database config into form.');
                          }}
                          className="text-[10px] font-black text-indigo-700 hover:underline cursor-pointer"
                        >
                          Load
                        </button>
                      </div>
                      <p className="text-[10px] font-mono text-slate-500 truncate">{h.url}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ══════ TAB 2: ZERO-LOSS LIVE MIGRATOR ══════ */}
      {tab === 'migrator' && (
        <DbLiveMigratorPanel
          activeUrl={dbConfig?.url || ''}
          activeProjectName={dbConfig?.projectName || 'Primary Supabase'}
          onSwitchCompleted={async (newCfg) => {
            if (newCfg?.url && newCfg?.anonKey) {
              setRuntimeSupabaseConfig(
                {
                  url: newCfg.url,
                  anonKey: newCfg.anonKey,
                  projectName: newCfg.projectName,
                  version: newCfg.version,
                  switchedAt: newCfg.switchedAt,
                },
                true
              );
            }
            await loadAll();
            await handleProbeActive();
          }}
          onQuickBackup={handleQuickBackup}
        />
      )}

      {/* ══════ TAB 3: VERCEL ENVS & CREDENTIALS VAULT ══════ */}
      {tab === 'vercel_envs' && (
        <DbEnvVaultPanel
          categories={envCategories}
          items={envItems}
          vercelProjectId={vercelMeta.projectId}
          vercelTeamId={vercelMeta.teamId}
          vercelTokenConfigured={vercelMeta.tokenConfigured}
          onReload={loadAll}
        />
      )}

      {/* ══════ TAB 4: BACKUP & SMART RESTORE ══════ */}
      {tab === 'backup' && (
        <DbBackupRestorePanel
          activeProjectName={dbConfig?.projectName || 'Active Supabase'}
          onAfterChange={loadAll}
        />
      )}

      {/* ══════ TAB 5: BOOTSTRAP SQL & AUDIT LOG ══════ */}
      {tab === 'sql_audit' && <DbSqlAuditPanel bootstrapSql={bootstrapSql} auditTrail={auditTrail} />}

      {/* Safety Switch / Rollback Modal (anchored cleanly below navbar) */}
      {confirmModal && (
        <div className="fixed inset-x-0 bottom-0 top-[70px] sm:top-[78px] z-[65] bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-md w-full p-5 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center">
                <FiAlertTriangle size={20} />
              </div>
              <div>
                <h3 className="text-sm font-black text-slate-900">
                  {confirmModal.type === 'rollback'
                    ? 'Confirm Rollback to Primary Env DB'
                    : 'Confirm Live Supabase Database Switch'}
                </h3>
                <p className="text-xs text-slate-500">Applies immediately to Web &amp; Mobile APK</p>
              </div>
            </div>

            <p className="text-xs text-slate-700 leading-relaxed">
              {confirmModal.type === 'rollback'
                ? 'APSIMS Web and Mobile APK will revert to reading your deployment default environment Supabase project.'
                : `APSIMS Web App and Android APK will route requests to "${confirmModal.payload.projectName}" (${confirmModal.payload.url}). Ensure all schema & records are migrated first if switching live users.`}
            </p>

            <div>
              <label className="block text-[10px] font-black uppercase text-slate-500 mb-1">
                Optional Root Service Role Key (Only if Vercel lacks SUPABASE_SERVICE_ROLE_KEY)
              </label>
              <input
                type="password"
                value={formRootServiceKey}
                onChange={(e) => setFormRootServiceKey(e.target.value)}
                placeholder="Leave blank if configured in Vercel"
                className="w-full px-3 py-2 text-xs font-mono rounded-xl border border-slate-200"
              />
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <button
                onClick={() => setConfirmModal(null)}
                disabled={switchingDb}
                className="px-4 py-2 rounded-xl text-xs font-bold border border-slate-200 text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={executeConfirmedAction}
                disabled={switchingDb}
                className="px-4 py-2 rounded-xl text-xs font-black bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-60 cursor-pointer"
              >
                {switchingDb ? 'Applying Switch…' : 'Confirm & Switch Now'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
