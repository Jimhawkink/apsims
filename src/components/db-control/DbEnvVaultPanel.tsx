'use client';

import React, { useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import {
  FiCloud,
  FiLock,
  FiKey,
  FiSearch,
  FiSave,
  FiRefreshCw,
  FiCheckCircle,
  FiAlertTriangle,
  FiTrash2,
  FiUploadCloud,
  FiEye,
  FiEyeOff,
  FiZap,
  FiGrid,
  FiList,
  FiColumns,
  FiEdit2,
  FiChevronLeft,
  FiChevronRight,
  FiX,
} from 'react-icons/fi';
import type { SafeEnvStatusRow, EnvCategoryMeta } from '@/lib/env-vault';

type EnvColKey = 'key' | 'category' | 'status' | 'source' | 'vercel' | 'quickInput';

const ENV_COL_LABELS: Record<EnvColKey, string> = {
  key: 'Variable & Description',
  category: 'Module Group',
  status: 'Masked Vault Status',
  source: 'Storage Origin',
  vercel: 'Vercel Sync',
  quickInput: 'Update Value',
};

export default function DbEnvVaultPanel({
  categories,
  items,
  vercelProjectId,
  vercelTeamId,
  vercelTokenConfigured,
  onReload,
}: {
  categories: readonly EnvCategoryMeta[];
  items: SafeEnvStatusRow[];
  vercelProjectId: string;
  vercelTeamId: string;
  vercelTokenConfigured: boolean;
  onReload: (withVercel?: boolean) => Promise<void>;
}) {
  const [selectedCat, setSelectedCat] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'configured' | 'unset' | 'secrets'>('all');
  const [search, setSearch] = useState('');
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [revealField, setRevealField] = useState<Record<string, boolean>>({});
  const [syncToVercel, setSyncToVercel] = useState(true);
  const [targets, setTargets] = useState<Array<'production' | 'preview' | 'development'>>([
    'production',
    'preview',
  ]);
  const [transientVercelToken, setTransientVercelToken] = useState('');
  const [projectIdInput, setProjectIdInput] = useState(vercelProjectId || 'apsims');
  const [teamIdInput, setTeamIdInput] = useState(vercelTeamId || '');

  // Datagrid & pagination controls (15 per page like /hr-payroll/staff)
  const [viewMode, setViewMode] = useState<'table' | 'cards'>('table');
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(15);
  const [showColMenu, setShowColMenu] = useState(false);
  const [visibleCols, setVisibleCols] = useState<Record<EnvColKey, boolean>>({
    key: true,
    category: true,
    status: true,
    source: true,
    vercel: true,
    quickInput: true,
  });

  // Modals (anchored cleanly below navbar)
  const [editModalItem, setEditModalItem] = useState<SafeEnvStatusRow | null>(null);
  const [editModalValue, setEditModalValue] = useState('');
  const [editModalReveal, setEditModalReveal] = useState(false);
  const [confirmPushModal, setConfirmPushModal] = useState(false);

  const [saving, setSaving] = useState(false);
  const [redeploying, setRedeploying] = useState(false);
  const [verifyingVercel, setVerifyingVercel] = useState(false);
  const [vercelInfo, setVercelInfo] = useState<any>(null);

  const catLabelMap = useMemo(() => {
    const m = new Map<string, string>();
    categories.forEach((c) => m.set(c.id, c.label));
    return m;
  }, [categories]);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      if (selectedCat !== 'all' && item.category !== selectedCat) return false;
      if (statusFilter === 'configured' && !item.configured) return false;
      if (statusFilter === 'unset' && item.configured) return false;
      if (statusFilter === 'secrets' && !item.isSecret) return false;
      if (q) {
        const hit =
          item.key.toLowerCase().includes(q) ||
          item.label.toLowerCase().includes(q) ||
          item.description.toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [items, selectedCat, statusFilter, search]);

  const totalPages = Math.max(1, Math.ceil(filteredItems.length / perPage));
  const safePage = Math.min(page, totalPages);
  const pagedItems = useMemo(() => {
    const start = (safePage - 1) * perPage;
    return filteredItems.slice(start, start + perPage);
  }, [filteredItems, safePage, perPage]);

  const modifiedKeys = useMemo(
    () => Object.entries(drafts).filter(([, val]) => val.trim().length > 0).map(([k]) => k),
    [drafts]
  );

  const toggleTarget = (t: 'production' | 'preview' | 'development') => {
    setTargets((prev) => (prev.includes(t) ? prev.filter((x) => x !== t) : [...prev, t]));
  };

  const handleVerifyVercel = async () => {
    setVerifyingVercel(true);
    try {
      const res = await fetch('/api/system/env-vault?vercel=1');
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Verification failed');
      setVercelInfo(json.vercelProjectInfo || null);
      if (json.vercelProjectInfo?.connected) {
        toast.success(
          `Verified Vercel "${json.vercelProjectInfo.projectName}" (${json.vercelProjectInfo.remoteEnvCount} remote env vars).`
        );
      } else {
        toast.error(
          json.vercelProjectInfo?.error ||
            'Save VERCEL_TOKEN first, then click Verify Vercel Link.'
        );
      }
    } catch (err: any) {
      toast.error(err?.message || 'Vercel verification failed');
    } finally {
      setVerifyingVercel(false);
    }
  };

  const persistUpdates = async (updatesMap: Record<string, string>) => {
    setSaving(true);
    try {
      const res = await fetch('/api/system/env-vault', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'save_envs',
          updates: updatesMap,
          syncToVercel,
          vercelToken: transientVercelToken.trim() || undefined,
          vercelProjectId: projectIdInput.trim() || 'apsims',
          vercelTeamId: teamIdInput.trim() || '',
          vercelTargets: targets,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to save credentials');

      setTransientVercelToken('');
      await onReload(false);

      if (json.vercelSync?.attempted) {
        if (json.vercelSync.ok) {
          toast.success(json.vercelSync.message, { duration: 6000 });
        } else {
          toast(
            `Saved ${json.savedKeys.length} key(s) to Vault. Vercel note: ${json.vercelSync.message}`,
            { icon: '⚠️', duration: 6000 }
          );
        }
      } else {
        toast.success(`Saved ${json.savedKeys.length} encrypted credential(s) cleanly!`);
      }
      return true;
    } catch (err: any) {
      toast.error(err?.message || 'Save failed');
      return false;
    } finally {
      setSaving(false);
    }
  };

  const handleSaveChanges = async () => {
    setConfirmPushModal(false);
    const ok = await persistUpdates(drafts);
    if (ok) setDrafts({});
  };

  const handleSaveSingleModal = async () => {
    if (!editModalItem || !editModalValue.trim()) {
      return toast.error('Enter a new value before saving.');
    }
    const ok = await persistUpdates({ [editModalItem.key]: editModalValue.trim() });
    if (ok) {
      setEditModalItem(null);
      setEditModalValue('');
      setEditModalReveal(false);
    }
  };

  const handleSyncActiveDbToVercel = async () => {
    setSaving(true);
    try {
      const res = await fetch('/api/system/env-vault', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'sync_active_db_to_vercel',
          vercelToken: transientVercelToken.trim() || undefined,
          vercelProjectId: projectIdInput.trim() || 'apsims',
          vercelTeamId: teamIdInput.trim() || '',
          vercelTargets: targets,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        throw new Error(json.vercelSync?.message || json.error || 'Vercel DB sync failed');
      }
      await onReload(false);
      toast.success('Active Switched Supabase keys pushed to Vercel encrypted envs!', {
        duration: 5000,
      });
    } catch (err: any) {
      toast.error(err?.message || 'Vercel DB sync failed');
    } finally {
      setSaving(false);
    }
  };

  const handleRotateSessionSecret = async () => {
    setSaving(true);
    try {
      const res = await fetch('/api/system/env-vault', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'rotate_session_secret',
          syncToVercel,
          vercelToken: transientVercelToken.trim() || undefined,
          vercelProjectId: projectIdInput.trim() || 'apsims',
          vercelTeamId: teamIdInput.trim() || '',
          vercelTargets: targets,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Rotation failed');
      await onReload(false);
      toast.success(`SESSION_SECRET rotated securely (${json.maskedHint})!`);
    } catch (err: any) {
      toast.error(err?.message || 'Secret rotation failed');
    } finally {
      setSaving(false);
    }
  };

  const handleTriggerRedeploy = async () => {
    setRedeploying(true);
    try {
      const res = await fetch('/api/system/env-vault', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'trigger_redeploy',
          vercelToken: transientVercelToken.trim() || undefined,
          vercelProjectId: projectIdInput.trim() || 'apsims',
          vercelTeamId: teamIdInput.trim() || '',
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Redeploy trigger failed');
      toast.success(`Production Redeploy Queued on Vercel! (${json.url || json.deploymentId})`, {
        duration: 6000,
      });
    } catch (err: any) {
      toast.error(err?.message || 'Redeploy failed');
    } finally {
      setRedeploying(false);
    }
  };

  const handleClearKey = async (key: string) => {
    setSaving(true);
    try {
      const res = await fetch('/api/system/env-vault', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'save_envs',
          updates: {},
          clearKeys: [key],
          syncToVercel: false,
        }),
      });
      if (!res.ok) throw new Error('Clear failed');
      await onReload(false);
      toast.success(`Cleared vault override for ${key}`);
    } catch (err: any) {
      toast.error(err?.message || 'Failed to clear override');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-3">
      {/* ══ VERCEL CONNECTION & LIVE SYNC BAR ══ */}
      <div className="bg-white rounded-2xl border border-blue-200/80 p-4 shadow-xs space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-2.5">
          <div>
            <h2 className="text-sm sm:text-base font-black text-slate-900 flex items-center gap-2">
              <FiCloud className="text-blue-600" />
              Vercel Live Environment &amp; Zero-Exposure Credentials Vault
            </h2>
            <p className="text-[11px] text-slate-500">
              Secrets are AES-256-GCM encrypted server-side &amp; masked strictly as tails — plaintext secrets never leave the server.
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            <button
              onClick={handleVerifyVercel}
              disabled={verifyingVercel}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11px] font-extrabold bg-slate-900 text-white hover:bg-slate-800 disabled:opacity-60 cursor-pointer"
            >
              <FiRefreshCw size={12} className={verifyingVercel ? 'animate-spin' : ''} />
              Verify Vercel Link
            </button>
            <button
              onClick={handleSyncActiveDbToVercel}
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11px] font-extrabold bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-60 cursor-pointer"
            >
              <FiUploadCloud size={12} />
              Sync Active DB → Vercel
            </button>
            <button
              onClick={handleTriggerRedeploy}
              disabled={redeploying}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11px] font-extrabold bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-60 cursor-pointer"
            >
              <FiZap size={12} />
              {redeploying ? 'Deploying…' : 'Trigger Redeploy'}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 bg-slate-50/90 p-3 rounded-xl border border-slate-200/80">
          <div>
            <label className="block text-[9.5px] font-black uppercase text-slate-500 mb-1">
              Vercel Project ID / Slug
            </label>
            <input
              value={projectIdInput}
              onChange={(e) => setProjectIdInput(e.target.value)}
              placeholder="apsims"
              className="w-full px-3 py-1.5 text-xs font-mono font-bold bg-white border border-slate-200 rounded-xl"
            />
          </div>
          <div>
            <label className="block text-[9.5px] font-black uppercase text-slate-500 mb-1">
              Vercel Team ID (Optional)
            </label>
            <input
              value={teamIdInput}
              onChange={(e) => setTeamIdInput(e.target.value)}
              placeholder="Blank for Hobby"
              className="w-full px-3 py-1.5 text-xs font-mono bg-white border border-slate-200 rounded-xl"
            />
          </div>
          <div>
            <label className="block text-[9.5px] font-black uppercase text-slate-500 mb-1">
              Vercel Token {vercelTokenConfigured ? '(Vaulted ✓)' : '(Unset)'}
            </label>
            <input
              type="password"
              value={transientVercelToken}
              onChange={(e) => setTransientVercelToken(e.target.value)}
              placeholder={vercelTokenConfigured ? 'Using vaulted token' : 'Paste vcp_...'}
              className="w-full px-3 py-1.5 text-xs font-mono bg-white border border-slate-200 rounded-xl"
            />
          </div>
          <div>
            <label className="block text-[9.5px] font-black uppercase text-slate-500 mb-1">
              Target Vercel Scopes
            </label>
            <div className="flex flex-wrap items-center gap-1 pt-0.5">
              {(['production', 'preview', 'development'] as const).map((t) => (
                <label
                  key={t}
                  className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-black border cursor-pointer ${
                    targets.includes(t)
                      ? 'bg-blue-600 text-white border-blue-600'
                      : 'bg-white text-slate-600 border-slate-200'
                  }`}
                >
                  <input type="checkbox" checked={targets.includes(t)} onChange={() => toggleTarget(t)} className="hidden" />
                  {t}
                </label>
              ))}
            </div>
          </div>
        </div>

        {vercelInfo && (
          <div
            className={`rounded-xl border px-3.5 py-2 text-xs flex items-center gap-2 ${
              vercelInfo.connected
                ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                : 'bg-amber-50 border-amber-200 text-amber-900'
            }`}
          >
            {vercelInfo.connected ? <FiCheckCircle className="text-emerald-600" /> : <FiAlertTriangle />}
            <span className="font-bold">
              {vercelInfo.connected
                ? `Connected to Vercel "${vercelInfo.projectName}" (${vercelInfo.latestDeploymentUrl || 'live'}) · ${vercelInfo.remoteEnvCount} remote vars`
                : vercelInfo.error}
            </span>
          </div>
        )}
      </div>

      {/* ══ DATAGRID SHELL (Matches /hr-payroll/staff Precision Toolbar + Pagination) ══ */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden">
        {/* Toolbar */}
        <div className="p-3.5 border-b border-slate-100 space-y-2.5 bg-gradient-to-r from-slate-50/70 via-white to-blue-50/40">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
            <div className="relative flex-1 max-w-md">
              <FiSearch className="absolute left-3 top-2.5 text-slate-400" size={14} />
              <input
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Filter by key name, service, M-Pesa, KCB, OpenAI, Supabase…"
                className="w-full pl-9 pr-3 py-2 text-xs font-semibold rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <label className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-slate-100 text-[11px] font-bold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={syncToVercel}
                  onChange={(e) => setSyncToVercel(e.target.checked)}
                  className="rounded accent-blue-600"
                />
                Auto-Push Vercel
              </label>

              <button
                onClick={handleRotateSessionSecret}
                disabled={saving}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] font-extrabold bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100 cursor-pointer"
              >
                <FiKey size={12} /> Rotate Session Secret
              </button>

              <button
                onClick={() => setConfirmPushModal(true)}
                disabled={saving || modifiedKeys.length === 0}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-black bg-gradient-to-r from-[#047857] to-[#1d4ed8] text-white shadow-sm disabled:opacity-40 cursor-pointer"
              >
                <FiSave size={12} /> Save {modifiedKeys.length > 0 ? `(${modifiedKeys.length})` : ''} Vault
              </button>

              {/* Grid / Cards switcher */}
              <div className="inline-flex rounded-xl border border-slate-200 bg-white p-0.5">
                <button
                  onClick={() => setViewMode('table')}
                  className={`p-1.5 rounded-lg cursor-pointer ${
                    viewMode === 'table' ? 'bg-slate-900 text-white' : 'text-slate-500'
                  }`}
                  title="DataGrid View"
                >
                  <FiList size={13} />
                </button>
                <button
                  onClick={() => setViewMode('cards')}
                  className={`p-1.5 rounded-lg cursor-pointer ${
                    viewMode === 'cards' ? 'bg-slate-900 text-white' : 'text-slate-500'
                  }`}
                  title="Cards View"
                >
                  <FiGrid size={13} />
                </button>
              </div>

              {/* Column picker */}
              {viewMode === 'table' && (
                <div className="relative">
                  <button
                    onClick={() => setShowColMenu((v) => !v)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] font-bold border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    <FiColumns size={12} /> Columns
                  </button>
                  {showColMenu && (
                    <div className="absolute right-0 mt-1.5 w-52 bg-white rounded-2xl border border-slate-200 shadow-xl p-2 z-30 space-y-1">
                      {(Object.keys(ENV_COL_LABELS) as EnvColKey[]).map((col) => (
                        <label
                          key={col}
                          className="flex items-center gap-2 px-2 py-1 rounded-lg hover:bg-slate-50 text-xs font-bold text-slate-700 cursor-pointer"
                        >
                          <input
                            type="checkbox"
                            checked={visibleCols[col]}
                            onChange={() =>
                              setVisibleCols((prev) => ({ ...prev, [col]: !prev[col] }))
                            }
                            className="accent-blue-600"
                          />
                          {ENV_COL_LABELS[col]}
                        </label>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Filter Pills */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              <button
                onClick={() => {
                  setSelectedCat('all');
                  setPage(1);
                }}
                className={`px-2.5 py-1 rounded-xl text-[10.5px] font-extrabold cursor-pointer ${
                  selectedCat === 'all' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                All ({items.length})
              </button>
              {categories.map((cat) => {
                const count = items.filter((i) => i.category === cat.id).length;
                return (
                  <button
                    key={cat.id}
                    onClick={() => {
                      setSelectedCat(cat.id);
                      setPage(1);
                    }}
                    className={`px-2.5 py-1 rounded-xl text-[10.5px] font-extrabold cursor-pointer ${
                      selectedCat === cat.id
                        ? 'bg-blue-600 text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {cat.label} ({count})
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-1.5">
              <select
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value as any);
                  setPage(1);
                }}
                className="px-2.5 py-1 text-[11px] font-bold border border-slate-200 rounded-xl bg-white"
              >
                <option value="all">All Status</option>
                <option value="configured">Configured Only</option>
                <option value="unset">Unset Only</option>
                <option value="secrets">Encrypted Secrets Only</option>
              </select>

              <select
                value={perPage}
                onChange={(e) => {
                  setPerPage(Number(e.target.value));
                  setPage(1);
                }}
                className="px-2.5 py-1 text-[11px] font-bold border border-slate-200 rounded-xl bg-white"
              >
                <option value={10}>10 / page</option>
                <option value={15}>15 / page</option>
                <option value={30}>30 / page</option>
                <option value={60}>All ({filteredItems.length})</option>
              </select>
            </div>
          </div>
        </div>

        {/* Table Mode */}
        {viewMode === 'table' ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-gradient-to-r from-[#071e4e] to-[#1d4ed8] text-white text-[10px] font-black uppercase tracking-wider">
                <tr>
                  <th className="px-3.5 py-2.5 w-10">#</th>
                  {visibleCols.key && <th className="px-3.5 py-2.5">Env Key &amp; Purpose</th>}
                  {visibleCols.category && <th className="px-3.5 py-2.5">Module</th>}
                  {visibleCols.status && <th className="px-3.5 py-2.5">Vault / Mask Preview</th>}
                  {visibleCols.source && <th className="px-3.5 py-2.5">Origin</th>}
                  {visibleCols.vercel && <th className="px-3.5 py-2.5">Vercel</th>}
                  {visibleCols.quickInput && <th className="px-3.5 py-2.5 min-w-[230px]">Inline Override</th>}
                  <th className="px-3.5 py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {pagedItems.map((item, idx) => {
                  const rowNum = (safePage - 1) * perPage + idx + 1;
                  const val = drafts[item.key] ?? '';
                  const isRevealed = Boolean(revealField[item.key]);
                  return (
                    <tr
                      key={item.key}
                      className={`transition-colors ${
                        val.trim() ? 'bg-blue-50/50' : idx % 2 === 0 ? 'bg-white' : 'bg-slate-50/45'
                      } hover:bg-blue-50/30`}
                    >
                      <td className="px-3.5 py-2.5 font-bold text-slate-400">{rowNum}</td>
                      {visibleCols.key && (
                        <td className="px-3.5 py-2.5">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <code className="font-mono text-[11px] font-black text-slate-900 bg-slate-100 px-2 py-0.5 rounded">
                              {item.key}
                            </code>
                            {item.isSecret ? (
                              <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[9px] font-black bg-rose-50 text-rose-700 border border-rose-200">
                                <FiLock size={8} /> SECRET
                              </span>
                            ) : (
                              <span className="inline-flex items-center px-1.5 py-0.5 rounded-full text-[9px] font-black bg-sky-50 text-sky-700 border border-sky-200">
                                CONFIG
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] font-semibold text-slate-700 mt-0.5">{item.label}</p>
                        </td>
                      )}
                      {visibleCols.category && (
                        <td className="px-3.5 py-2.5 text-[11px] font-bold text-slate-600 whitespace-nowrap">
                          {catLabelMap.get(item.category) || item.category}
                        </td>
                      )}
                      {visibleCols.status && (
                        <td className="px-3.5 py-2.5">
                          {item.configured ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-black bg-emerald-50 text-emerald-700 border border-emerald-200 font-mono">
                              <FiCheckCircle size={10} /> {item.maskedHint}
                            </span>
                          ) : (
                            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-500">
                              Unset
                            </span>
                          )}
                        </td>
                      )}
                      {visibleCols.source && (
                        <td className="px-3.5 py-2.5 text-[10px] font-black uppercase text-slate-500">
                          {item.source}
                        </td>
                      )}
                      {visibleCols.vercel && (
                        <td className="px-3.5 py-2.5">
                          {item.vercelSynced ? (
                            <span className="px-2 py-0.5 rounded-full text-[9.5px] font-black bg-indigo-50 text-indigo-700 border border-indigo-200">
                              Synced ✓
                            </span>
                          ) : (
                            <span className="text-[10px] font-semibold text-slate-400">—</span>
                          )}
                        </td>
                      )}
                      {visibleCols.quickInput && (
                        <td className="px-3.5 py-2.5">
                          <div className="relative">
                            <input
                              type={item.isSecret && !isRevealed ? 'password' : 'text'}
                              value={val}
                              onChange={(e) =>
                                setDrafts((prev) => ({ ...prev, [item.key]: e.target.value }))
                              }
                              placeholder={
                                item.isSecret
                                  ? item.configured
                                    ? 'Keep stored secret'
                                    : item.placeholder
                                  : item.safeValue || item.placeholder
                              }
                              className="w-full pl-2.5 pr-7 py-1.5 text-[11px] font-mono rounded-lg border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                            />
                            {item.isSecret && (
                              <button
                                type="button"
                                onClick={() =>
                                  setRevealField((prev) => ({
                                    ...prev,
                                    [item.key]: !prev[item.key],
                                  }))
                                }
                                className="absolute right-2 top-1.5 text-slate-400 hover:text-slate-700"
                              >
                                {isRevealed ? <FiEyeOff size={12} /> : <FiEye size={12} />}
                              </button>
                            )}
                          </div>
                        </td>
                      )}
                      <td className="px-3.5 py-2.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            onClick={() => {
                              setEditModalItem(item);
                              setEditModalValue(item.isSecret ? '' : item.safeValue || '');
                              setEditModalReveal(false);
                            }}
                            className="p-1.5 rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100 cursor-pointer"
                            title="Edit in Secure Vault Modal"
                          >
                            <FiEdit2 size={12} />
                          </button>
                          {(item.source === 'vault' || item.source === 'vault+env') && (
                            <button
                              onClick={() => handleClearKey(item.key)}
                              className="p-1.5 rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-100 cursor-pointer"
                              title="Clear Vault Override"
                            >
                              <FiTrash2 size={12} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          /* Cards Mode */
          <div className="p-4 grid grid-cols-1 lg:grid-cols-2 gap-3">
            {pagedItems.map((item) => {
              const val = drafts[item.key] ?? '';
              const isRevealed = Boolean(revealField[item.key]);
              return (
                <div
                  key={item.key}
                  className={`rounded-2xl border p-3.5 transition-all ${
                    val.trim() ? 'border-blue-400 bg-blue-50/40' : 'border-slate-200 bg-white'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <code className="text-[11px] font-mono font-black text-slate-900 bg-slate-100 px-2 py-0.5 rounded">
                        {item.key}
                      </code>
                      <p className="text-xs font-bold text-slate-800 mt-1">{item.label}</p>
                      <p className="text-[11px] text-slate-500">{item.description}</p>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                        item.configured ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      {item.configured ? item.maskedHint : 'Unset'}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 mt-2.5">
                    <div className="relative flex-1">
                      <input
                        type={item.isSecret && !isRevealed ? 'password' : 'text'}
                        value={val}
                        onChange={(e) => setDrafts((p) => ({ ...p, [item.key]: e.target.value }))}
                        placeholder={
                          item.isSecret
                            ? item.configured
                              ? 'Keep existing secret unchanged'
                              : item.placeholder
                            : item.safeValue || item.placeholder
                        }
                        className="w-full pl-3 pr-8 py-1.5 text-xs font-mono rounded-xl border border-slate-200"
                      />
                      {item.isSecret && (
                        <button
                          type="button"
                          onClick={() => setRevealField((p) => ({ ...p, [item.key]: !p[item.key] }))}
                          className="absolute right-2.5 top-2 text-slate-400"
                        >
                          {isRevealed ? <FiEyeOff size={12} /> : <FiEye size={12} />}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Pagination Footer */}
        <div className="px-4 py-2.5 border-t border-slate-100 bg-slate-50/70 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-bold text-slate-500">
            Showing {(safePage - 1) * perPage + 1}–{Math.min(safePage * perPage, filteredItems.length)} of{' '}
            {filteredItems.length} credential keys
          </span>
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={safePage === 1}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 bg-white font-bold disabled:opacity-40 cursor-pointer"
            >
              <FiChevronLeft size={13} /> Prev
            </button>
            <span className="px-2 font-black text-slate-700">
              Page {safePage} / {totalPages}
            </span>
            <button
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={safePage === totalPages}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 bg-white font-bold disabled:opacity-40 cursor-pointer"
            >
              Next <FiChevronRight size={13} />
            </button>
          </div>
        </div>
      </div>

      {/* Secure Single-Key Edit Modal (anchored below navbar) */}
      {editModalItem && (
        <div className="fixed inset-x-0 bottom-0 top-[70px] sm:top-[78px] z-[65] bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-md w-full overflow-hidden">
            <div className="px-5 py-3.5 bg-gradient-to-r from-[#071e4e] to-[#1d4ed8] text-white flex items-center justify-between">
              <div>
                <h3 className="text-sm font-black">Update {editModalItem.key}</h3>
                <p className="text-[11px] text-blue-100">{editModalItem.label}</p>
              </div>
              <button onClick={() => setEditModalItem(null)} className="text-white/80 hover:text-white cursor-pointer">
                <FiX size={16} />
              </button>
            </div>
            <div className="p-5 space-y-3">
              <p className="text-xs text-slate-600">{editModalItem.description}</p>
              {editModalItem.configured && (
                <div className="text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2">
                  Currently Configured: <span className="font-mono">{editModalItem.maskedHint}</span>
                </div>
              )}
              <div>
                <label className="block text-[10px] font-black uppercase text-slate-500 mb-1">
                  New Credential Value
                </label>
                <div className="relative">
                  <input
                    type={editModalItem.isSecret && !editModalReveal ? 'password' : 'text'}
                    value={editModalValue}
                    onChange={(e) => setEditModalValue(e.target.value)}
                    placeholder={editModalItem.placeholder}
                    className="w-full pl-3 pr-9 py-2.5 text-xs font-mono rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  {editModalItem.isSecret && (
                    <button
                      type="button"
                      onClick={() => setEditModalReveal((v) => !v)}
                      className="absolute right-2.5 top-2.5 text-slate-400"
                    >
                      {editModalReveal ? <FiEyeOff size={14} /> : <FiEye size={14} />}
                    </button>
                  )}
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  onClick={() => setEditModalItem(null)}
                  className="px-4 py-2 rounded-xl text-xs font-bold border border-slate-200 text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSaveSingleModal}
                  disabled={saving}
                  className="px-4 py-2 rounded-xl text-xs font-black bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50 cursor-pointer"
                >
                  {saving ? 'Encrypting…' : syncToVercel ? 'Encrypt & Sync Vercel' : 'Encrypt & Save'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Confirm Bulk Vault Push Modal */}
      {confirmPushModal && (
        <div className="fixed inset-x-0 bottom-0 top-[70px] sm:top-[78px] z-[65] bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-md w-full p-5 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center">
                <FiLock size={19} />
              </div>
              <div>
                <h3 className="text-sm font-black text-slate-900">Confirm Encrypted Vault Update</h3>
                <p className="text-xs text-slate-500">
                  {syncToVercel ? `Saving to Vault & pushing to Vercel (${targets.join(', ')})` : 'Saving to Server Vault & .env.local'}
                </p>
              </div>
            </div>
            <div className="bg-slate-50 rounded-xl p-3 border border-slate-200 text-xs">
              <p className="font-bold text-slate-700">Modified keys ({modifiedKeys.length}):</p>
              <div className="flex flex-wrap gap-1 pt-1.5">
                {modifiedKeys.map((k) => (
                  <code key={k} className="px-2 py-0.5 rounded bg-white border border-slate-200 font-mono text-[10px] font-bold">
                    {k}
                  </code>
                ))}
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setConfirmPushModal(false)}
                className="px-4 py-2 rounded-xl text-xs font-bold border border-slate-200 text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveChanges}
                className="px-4 py-2 rounded-xl text-xs font-black bg-blue-600 text-white hover:bg-blue-700 cursor-pointer"
              >
                Encrypt &amp; Save
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
