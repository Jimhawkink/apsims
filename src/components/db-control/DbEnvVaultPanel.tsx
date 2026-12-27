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
} from 'react-icons/fi';
import type { SafeEnvStatusRow, EnvCategoryMeta } from '@/lib/env-vault';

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

  const [saving, setSaving] = useState(false);
  const [redeploying, setRedeploying] = useState(false);
  const [verifyingVercel, setVerifyingVercel] = useState(false);
  const [vercelInfo, setVercelInfo] = useState<any>(null);
  const [confirmPushModal, setConfirmPushModal] = useState(false);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      const catOk = selectedCat === 'all' || item.category === selectedCat;
      const searchOk =
        !q ||
        item.key.toLowerCase().includes(q) ||
        item.label.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q);
      return catOk && searchOk;
    });
  }, [items, selectedCat, search]);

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
          `Verified Vercel project "${json.vercelProjectInfo.projectName}" (${json.vercelProjectInfo.remoteEnvCount} encrypted/plain vars).`
        );
      } else {
        toast.error(
          json.vercelProjectInfo?.error ||
            'Save your VERCEL_TOKEN first below, then click Verify Vercel Project.'
        );
      }
    } catch (err: any) {
      toast.error(err?.message || 'Vercel check failed');
    } finally {
      setVerifyingVercel(false);
    }
  };

  const handleSaveChanges = async () => {
    setConfirmPushModal(false);
    setSaving(true);
    try {
      const res = await fetch('/api/system/env-vault', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'save_envs',
          updates: drafts,
          syncToVercel,
          vercelToken: transientVercelToken.trim() || undefined,
          vercelProjectId: projectIdInput.trim() || 'apsims',
          vercelTeamId: teamIdInput.trim() || '',
          vercelTargets: targets,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to save credentials');

      setDrafts({});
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
        toast.success(
          `Saved ${json.savedKeys.length} credential(s) securely into AES-256-GCM server vault!`
        );
      }
    } catch (err: any) {
      toast.error(err?.message || 'Save failed');
    } finally {
      setSaving(false);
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
      toast.success('Active Switched Supabase credentials pushed to Vercel encrypted envs!', {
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
    <div className="space-y-4">
      {/* ══ VERCEL PROJECT SYNC BAR ══ */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div>
            <h2 className="text-base font-black text-slate-900 flex items-center gap-2">
              <FiCloud className="text-blue-600" />
              Vercel Live Environment &amp; Zero-Exposure Credentials Vault
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Secrets are write-only in UI and encrypted at rest using AES-256-GCM. Masked tails only — plaintext secrets never leave the server.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={handleVerifyVercel}
              disabled={verifyingVercel}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-extrabold bg-slate-900 text-white hover:bg-slate-800 disabled:opacity-60 cursor-pointer"
            >
              <FiRefreshCw size={13} className={verifyingVercel ? 'animate-spin' : ''} />
              Verify Vercel Link
            </button>
            <button
              onClick={handleSyncActiveDbToVercel}
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-extrabold bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-60 cursor-pointer"
            >
              <FiUploadCloud size={13} />
              Sync Active DB → Vercel
            </button>
            <button
              onClick={handleTriggerRedeploy}
              disabled={redeploying}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-extrabold bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-60 cursor-pointer"
            >
              <FiZap size={13} />
              {redeploying ? 'Deploying…' : 'Trigger Vercel Redeploy'}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 bg-slate-50/80 p-3.5 rounded-xl border border-slate-200/80">
          <div>
            <label className="block text-[10px] font-black uppercase text-slate-500 mb-1">
              Vercel Project ID / Slug
            </label>
            <input
              value={projectIdInput}
              onChange={(e) => setProjectIdInput(e.target.value)}
              placeholder="apsims"
              className="w-full px-3 py-2 text-xs font-mono font-bold bg-white border border-slate-200 rounded-xl"
            />
          </div>
          <div>
            <label className="block text-[10px] font-black uppercase text-slate-500 mb-1">
              Vercel Team ID (Optional)
            </label>
            <input
              value={teamIdInput}
              onChange={(e) => setTeamIdInput(e.target.value)}
              placeholder="Blank for personal/hobby"
              className="w-full px-3 py-2 text-xs font-mono bg-white border border-slate-200 rounded-xl"
            />
          </div>
          <div>
            <label className="block text-[10px] font-black uppercase text-slate-500 mb-1">
              Vercel Access Token {vercelTokenConfigured ? '(Vaulted ✓)' : '(Unset)'}
            </label>
            <input
              type="password"
              value={transientVercelToken}
              onChange={(e) => setTransientVercelToken(e.target.value)}
              placeholder={vercelTokenConfigured ? 'Using vaulted token (or override here)' : 'Paste vcp_... token'}
              className="w-full px-3 py-2 text-xs font-mono bg-white border border-slate-200 rounded-xl"
            />
          </div>
          <div>
            <label className="block text-[10px] font-black uppercase text-slate-500 mb-1">
              Target Vercel Scopes
            </label>
            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              {(['production', 'preview', 'development'] as const).map((t) => (
                <label
                  key={t}
                  className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-black border cursor-pointer ${
                    targets.includes(t)
                      ? 'bg-blue-600 text-white border-blue-600'
                      : 'bg-white text-slate-600 border-slate-200'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={targets.includes(t)}
                    onChange={() => toggleTarget(t)}
                    className="hidden"
                  />
                  {t}
                </label>
              ))}
            </div>
          </div>
        </div>

        {vercelInfo && (
          <div
            className={`rounded-xl border px-4 py-2.5 text-xs flex flex-wrap items-center justify-between gap-2 ${
              vercelInfo.connected
                ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                : 'bg-amber-50 border-amber-200 text-amber-900'
            }`}
          >
            <span className="font-bold flex items-center gap-1.5">
              {vercelInfo.connected ? <FiCheckCircle className="text-emerald-600" /> : <FiAlertTriangle />}
              {vercelInfo.connected
                ? `Connected to Vercel "${vercelInfo.projectName}" (${vercelInfo.latestDeploymentUrl || 'live'}) · ${vercelInfo.remoteEnvCount} remote env entries`
                : vercelInfo.error}
            </span>
          </div>
        )}
      </div>

      {/* ══ SEARCH + CATEGORY TABS + SAVE STICKY BAR ══ */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-xs space-y-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <FiSearch className="absolute left-3 top-2.5 text-slate-400" size={14} />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search env key or service (e.g. SUPABASE, MPESA, KCB, OPENAI, SMTP)…"
              className="w-full pl-9 pr-3 py-2 text-xs font-semibold rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 text-xs font-bold text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={syncToVercel}
                onChange={(e) => setSyncToVercel(e.target.checked)}
                className="rounded accent-blue-600"
              />
              Auto-Push to Vercel on Save
            </label>
            <button
              onClick={handleRotateSessionSecret}
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-extrabold bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100 cursor-pointer"
            >
              <FiKey size={13} /> Rotate SESSION_SECRET
            </button>
            <button
              onClick={() => setConfirmPushModal(true)}
              disabled={saving || modifiedKeys.length === 0}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-black bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-sm hover:shadow-md disabled:opacity-40 cursor-pointer"
            >
              <FiSave size={13} /> Save {modifiedKeys.length > 0 ? `(${modifiedKeys.length})` : ''} Changes
            </button>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          <button
            onClick={() => setSelectedCat('all')}
            className={`px-3 py-1.5 rounded-xl text-[11px] font-extrabold cursor-pointer ${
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
                onClick={() => setSelectedCat(cat.id)}
                className={`px-3 py-1.5 rounded-xl text-[11px] font-extrabold cursor-pointer ${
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

        {/* Credential Rows Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 pt-1">
          {filteredItems.map((item) => {
            const val = drafts[item.key] ?? '';
            const isRevealed = Boolean(revealField[item.key]);
            return (
              <div
                key={item.key}
                className={`rounded-2xl border p-3.5 transition-all ${
                  val.trim()
                    ? 'border-blue-400 bg-blue-50/40'
                    : item.configured
                    ? 'border-slate-200 bg-white'
                    : 'border-dashed border-slate-200 bg-slate-50/50'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <code className="text-[11px] font-mono font-black text-slate-900 bg-slate-100 px-2 py-0.5 rounded-md">
                        {item.key}
                      </code>
                      {item.isSecret ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-black bg-rose-50 text-rose-700 border border-rose-200">
                          <FiLock size={9} /> ENCRYPTED SECRET
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-black bg-sky-50 text-sky-700 border border-sky-200">
                          CONFIG VALUE
                        </span>
                      )}
                    </div>
                    <p className="text-xs font-bold text-slate-800 mt-1">{item.label}</p>
                    <p className="text-[11px] text-slate-500">{item.description}</p>
                  </div>

                  <div className="text-right flex-shrink-0">
                    {item.configured ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-black bg-emerald-50 text-emerald-700 border border-emerald-200">
                        <FiCheckCircle size={10} /> {item.maskedHint}
                      </span>
                    ) : (
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-500">
                        Unset
                      </span>
                    )}
                    <div className="text-[9px] font-bold text-slate-400 mt-0.5">
                      {item.vercelSynced ? 'Vercel Synced ✓' : item.source.toUpperCase()}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 mt-2.5">
                  <div className="relative flex-1">
                    <input
                      type={item.isSecret && !isRevealed ? 'password' : 'text'}
                      value={val}
                      onChange={(e) => setDrafts((prev) => ({ ...prev, [item.key]: e.target.value }))}
                      placeholder={
                        item.isSecret
                          ? item.configured
                            ? 'Leave blank to keep existing vaulted secret unchanged'
                            : item.placeholder
                          : item.safeValue || item.placeholder
                      }
                      className="w-full pl-3 pr-8 py-2 text-xs font-mono rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                    {item.isSecret && (
                      <button
                        type="button"
                        onClick={() =>
                          setRevealField((prev) => ({ ...prev, [item.key]: !prev[item.key] }))
                        }
                        title="Toggle visibility of newly typed input only"
                        className="absolute right-2.5 top-2 text-slate-400 hover:text-slate-700"
                      >
                        {isRevealed ? <FiEyeOff size={13} /> : <FiEye size={13} />}
                      </button>
                    )}
                  </div>
                  {(item.source === 'vault' || item.source === 'vault+env') && (
                    <button
                      type="button"
                      onClick={() => handleClearKey(item.key)}
                      title="Remove vault override"
                      className="p-2 rounded-xl border border-slate-200 text-slate-500 hover:text-rose-600 hover:border-rose-200 cursor-pointer"
                    >
                      <FiTrash2 size={13} />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Confirm Push Modal (anchored below navbar) */}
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

            <div className="bg-slate-50 rounded-xl p-3 border border-slate-200 text-xs space-y-1">
              <p className="font-bold text-slate-700">Modified keys ({modifiedKeys.length}):</p>
              <div className="flex flex-wrap gap-1 pt-1">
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
