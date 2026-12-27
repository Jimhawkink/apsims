'use client';

import React, { useMemo, useState } from 'react';
import {
  FiX,
  FiSave,
  FiEye,
  FiEyeOff,
  FiKey,
  FiRefreshCw,
  FiShield,
  FiUser,
  FiCheckCircle,
  FiClock,
  FiActivity,
  FiSearch,
} from 'react-icons/fi';
import {
  PAGE_PERMISSIONS,
  ALL_PERMISSION_KEYS,
  ROLES_META,
  getRoleMeta,
  generateStrongPassword,
} from './super-admin-config';

export function UserFormModal({
  open,
  editUser,
  form,
  setForm,
  password,
  setPassword,
  perms,
  setPerms,
  teachers,
  saving,
  onApplyPreset,
  onSave,
  onClose,
}: {
  open: boolean;
  editUser: any;
  form: {
    full_name: string;
    username: string;
    email: string;
    phone: string;
    role: string;
    school_section: 'secondary' | 'primary' | 'both';
    is_active: boolean;
    teacher_id: string | number;
    can_assign_roles: boolean;
    must_change_pass: boolean;
  };
  setForm: React.Dispatch<React.SetStateAction<any>>;
  password: string;
  setPassword: (pw: string) => void;
  perms: Record<string, boolean>;
  setPerms: React.Dispatch<React.SetStateAction<Record<string, boolean>>>;
  teachers: any[];
  saving: boolean;
  onApplyPreset: (roleKey: string) => void;
  onSave: () => void;
  onClose: () => void;
}) {
  const [showPass, setShowPass] = useState(false);
  const [permSearch, setPermSearch] = useState('');

  const filteredGroups = useMemo(() => {
    const q = permSearch.trim().toLowerCase();
    if (!q) return PAGE_PERMISSIONS;
    return PAGE_PERMISSIONS.map((g) => ({
      ...g,
      items: g.items.filter(
        (i) => i.label.toLowerCase().includes(q) || i.key.toLowerCase().includes(q) || i.desc.toLowerCase().includes(q)
      ),
    })).filter((g) => g.items.length > 0);
  }, [permSearch]);

  if (!open) return null;

  const grantedCount = Object.values(perms).filter(Boolean).length;

  return (
    <div
      className="fixed inset-x-0 bottom-0 top-[70px] sm:top-[78px] z-[65] flex items-start justify-center p-3 sm:p-5 overflow-y-auto bg-slate-950/60 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white rounded-3xl w-full max-w-5xl shadow-2xl border border-slate-200 overflow-hidden my-auto">
        {/* Canopy Modal Header */}
        <div
          className="px-5 py-4 text-white flex items-center justify-between"
          style={{ background: 'linear-gradient(135deg, #059669 0%, #071e4e 52%, #1d4ed8 100%)' }}
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/15 border border-white/25 flex items-center justify-center">
              <FiShield size={18} />
            </div>
            <div>
              <h2 className="font-black text-base sm:text-lg leading-tight">
                {editUser ? `Edit Access Profile — ${editUser.full_name}` : 'Create New APSIMS System Account'}
              </h2>
              <p className="text-[11px] text-emerald-100">
                Assign role preset, campus scope, linked teacher profile &amp; {grantedCount}/{ALL_PERMISSION_KEYS.length} page permissions
              </p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 rounded-xl bg-white/15 hover:bg-white/25 text-white cursor-pointer">
            <FiX size={16} />
          </button>
        </div>

        <div className="p-5 grid grid-cols-1 lg:grid-cols-2 gap-6 max-h-[68vh] overflow-y-auto">
          {/* Left Column: Account Details */}
          <div className="space-y-4">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
              Account Identity &amp; Security
            </p>

            <div className="grid grid-cols-2 gap-3">
              {[
                { label: 'Full Name *', key: 'full_name', type: 'text', placeholder: 'e.g. John Kamau' },
                { label: 'Username *', key: 'username', type: 'text', placeholder: 'e.g. jkamau' },
                { label: 'Email', key: 'email', type: 'email', placeholder: 'email@school.ac.ke' },
                { label: 'Phone', key: 'phone', type: 'tel', placeholder: '07XXXXXXXX' },
              ].map((f) => (
                <div key={f.key}>
                  <label className="text-[10px] font-black text-slate-500 uppercase block mb-1">{f.label}</label>
                  <input
                    type={f.type}
                    value={(form as any)[f.key]}
                    placeholder={f.placeholder}
                    onChange={(e) => setForm((p: any) => ({ ...p, [f.key]: e.target.value }))}
                    className="w-full px-3 py-2 text-xs font-semibold border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              ))}
            </div>

            {/* Campus Section */}
            <div>
              <label className="text-[10px] font-black text-slate-500 uppercase block mb-1">
                Campus Section Visibility
              </label>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: 'secondary', label: 'Secondary (Forms / 8-4-4 / Senior)' },
                  { id: 'primary', label: 'Primary & JSS' },
                  { id: 'both', label: 'Both Campuses' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setForm((p: any) => ({ ...p, school_section: opt.id }))}
                    className={`px-2.5 py-2 rounded-xl text-[11px] font-extrabold border text-center cursor-pointer transition-all ${
                      form.school_section === opt.id
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-white'
                    }`}
                  >
                    {opt.id.toUpperCase()}
                  </button>
                ))}
              </div>
            </div>

            {/* Password with generator */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-[10px] font-black text-slate-500 uppercase">
                  {editUser ? 'Reset Password (leave blank to keep)' : 'Password *'}
                </label>
                <button
                  type="button"
                  onClick={() => {
                    const pw = generateStrongPassword();
                    setPassword(pw);
                    setShowPass(true);
                  }}
                  className="inline-flex items-center gap-1 text-[10px] font-black text-indigo-700 hover:underline cursor-pointer"
                >
                  <FiRefreshCw size={10} /> Generate Strong Password
                </button>
              </div>
              <div className="relative">
                <input
                  type={showPass ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={editUser ? 'Enter new password to rotate…' : 'Set initial password…'}
                  className="w-full pl-3 pr-10 py-2 text-xs font-mono border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <button
                  type="button"
                  onClick={() => setShowPass((v) => !v)}
                  className="absolute right-3 top-2 text-slate-400 hover:text-slate-700"
                >
                  {showPass ? <FiEyeOff size={14} /> : <FiEye size={14} />}
                </button>
              </div>
            </div>

            {/* Role Picker */}
            <div>
              <label className="text-[10px] font-black text-slate-500 uppercase block mb-1.5">Role Preset *</label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                {ROLES_META.map((r) => (
                  <button
                    key={r.key}
                    type="button"
                    onClick={() => onApplyPreset(r.key)}
                    className={`px-2.5 py-2 text-[11px] font-extrabold rounded-xl text-left transition border cursor-pointer ${
                      form.role === r.key
                        ? 'text-white shadow-sm'
                        : 'border-slate-200 text-slate-700 bg-slate-50/70 hover:bg-white'
                    }`}
                    style={form.role === r.key ? { background: r.color, borderColor: r.color } : {}}
                  >
                    {r.icon} {r.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Link Teacher */}
            {['teacher', 'hod', 'deputy'].includes(form.role) && (
              <div>
                <label className="text-[10px] font-black text-slate-500 uppercase block mb-1">
                  Link to Teacher Record
                </label>
                <select
                  value={form.teacher_id}
                  onChange={(e) => setForm((p: any) => ({ ...p, teacher_id: e.target.value }))}
                  className="w-full px-3 py-2 text-xs font-bold border border-slate-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">— Not linked —</option>
                  {teachers.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.first_name} {t.last_name} ({t.teacher_code || 'No code'})
                    </option>
                  ))}
                </select>
                <p className="text-[10px] text-slate-400 mt-1">
                  Scopes teacher dashboards &amp; marks entry to their assigned classes/subjects.
                </p>
              </div>
            )}

            {/* Security Flags */}
            <div className="space-y-1.5 bg-slate-50 rounded-2xl p-3 border border-slate-200/80">
              {[
                { key: 'is_active', label: 'Account Active', desc: 'Inactive accounts are locked out immediately' },
                { key: 'can_assign_roles', label: 'Can Assign Roles', desc: 'Delegated user management access' },
                { key: 'must_change_pass', label: 'Force Password Change on Next Login', desc: 'One-time credential rotation prompt' },
              ].map((f) => (
                <label key={f.key} className="flex items-start gap-2.5 p-1.5 rounded-xl hover:bg-white cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean((form as any)[f.key])}
                    onChange={(e) => setForm((p: any) => ({ ...p, [f.key]: e.target.checked }))}
                    className="mt-0.5 rounded accent-blue-600"
                  />
                  <div>
                    <p className="text-xs font-bold text-slate-800">{f.label}</p>
                    <p className="text-[10px] text-slate-500">{f.desc}</p>
                  </div>
                </label>
              ))}
            </div>
          </div>

          {/* Right Column: Searchable Permissions Tree */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                Page Permissions ({grantedCount}/{ALL_PERMISSION_KEYS.length})
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const obj: Record<string, boolean> = {};
                    ALL_PERMISSION_KEYS.forEach((k) => { obj[k] = true; });
                    setPerms(obj);
                  }}
                  className="text-[10px] font-black text-blue-600 hover:underline cursor-pointer"
                >
                  All On
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const obj: Record<string, boolean> = {};
                    ALL_PERMISSION_KEYS.forEach((k) => { obj[k] = false; });
                    setPerms(obj);
                  }}
                  className="text-[10px] font-black text-slate-500 hover:underline cursor-pointer"
                >
                  All Off
                </button>
                <button
                  type="button"
                  onClick={() => onApplyPreset(form.role)}
                  className="text-[10px] font-black text-rose-600 hover:underline cursor-pointer"
                >
                  Reset Role Default
                </button>
              </div>
            </div>

            <div className="relative">
              <FiSearch className="absolute left-3 top-2 text-slate-400" size={13} />
              <input
                value={permSearch}
                onChange={(e) => setPermSearch(e.target.value)}
                placeholder="Search pages or permissions…"
                className="w-full pl-8 pr-3 py-1.5 text-xs rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div className="space-y-2.5">
              {filteredGroups.map((group) => (
                <div key={group.group} className="bg-slate-50/90 rounded-xl p-3 border border-slate-200/80">
                  <div className="flex items-center justify-between mb-1.5">
                    <p className="text-[10px] font-black text-slate-600 uppercase">{group.group}</p>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setPerms((prev) => {
                            const next = { ...prev };
                            group.items.forEach((i) => { next[i.key] = true; });
                            return next;
                          })
                        }
                        className="text-[9.5px] font-black text-emerald-700 hover:underline cursor-pointer"
                      >
                        +Group
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setPerms((prev) => {
                            const next = { ...prev };
                            group.items.forEach((i) => { next[i.key] = false; });
                            return next;
                          })
                        }
                        className="text-[9.5px] font-bold text-slate-400 hover:underline cursor-pointer"
                      >
                        -Group
                      </button>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1">
                    {group.items.map((item) => (
                      <label key={item.key} className="flex items-center gap-2 cursor-pointer py-0.5 text-xs">
                        <input
                          type="checkbox"
                          checked={Boolean(perms[item.key])}
                          onChange={(e) => setPerms((p) => ({ ...p, [item.key]: e.target.checked }))}
                          className="rounded accent-blue-600"
                        />
                        <span className="text-[11px] text-slate-700 font-semibold truncate">{item.label}</span>
                      </label>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-bold text-slate-600 bg-white hover:bg-slate-100 rounded-xl border border-slate-200 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onSave}
            disabled={saving}
            className="inline-flex items-center gap-1.5 px-5 py-2 text-xs font-black text-white rounded-xl shadow-sm hover:shadow-md disabled:opacity-50 cursor-pointer"
            style={{ background: 'linear-gradient(135deg, #047857 0%, #1d4ed8 100%)' }}
          >
            <FiSave size={13} /> {saving ? 'Saving Account…' : editUser ? 'Save Account Changes' : 'Create User Account'}
          </button>
        </div>
      </div>
    </div>
  );
}

export function UserSecurityDossierModal({
  user,
  teachers,
  auditLogs,
  onEdit,
  onClose,
}: {
  user: any;
  teachers: any[];
  auditLogs: any[];
  onEdit: (u: any) => void;
  onClose: () => void;
}) {
  if (!user) return null;
  const rm = getRoleMeta(user.role);
  const linkedTeacher = teachers.find((t) => t.id === user.teacher_id);
  const userPerms = user.page_permissions || user.permissions || {};
  const enabledKeys = ALL_PERMISSION_KEYS.filter((k) => Boolean(userPerms[k]));
  const userLogs = auditLogs.filter(
    (l) => String(l.actor_id) === String(user.id) || (l.actor_name || '').toLowerCase() === (user.username || '').toLowerCase()
  ).slice(0, 8);

  return (
    <div
      className="fixed inset-x-0 bottom-0 top-[70px] sm:top-[78px] z-[65] flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white rounded-3xl w-full max-w-3xl shadow-2xl border border-slate-200 overflow-hidden max-h-[85vh] flex flex-col">
        <div
          className="px-5 py-4 text-white flex items-center justify-between"
          style={{ background: 'linear-gradient(135deg, #071e4e 0%, #1d4ed8 65%, #059669 100%)' }}
        >
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-white/15 border border-white/25 flex items-center justify-center text-xl">
              {rm.icon}
            </div>
            <div>
              <h2 className="text-base font-black">{user.full_name}</h2>
              <p className="text-xs text-blue-100">
                @{user.username} · {rm.label} · Campus: {(user.school_section || 'secondary').toUpperCase()}
              </p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 rounded-xl bg-white/15 hover:bg-white/25 text-white cursor-pointer">
            <FiX size={16} />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div className="rounded-xl border border-slate-200 p-3 bg-slate-50/70">
              <p className="text-[9.5px] font-black text-slate-400 uppercase">Status</p>
              <p className="text-xs font-black text-slate-900 mt-0.5 flex items-center gap-1">
                <FiCheckCircle className={user.is_active !== false ? 'text-emerald-600' : 'text-rose-600'} />
                {user.is_active !== false ? 'Active' : 'Suspended'}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 p-3 bg-slate-50/70">
              <p className="text-[9.5px] font-black text-slate-400 uppercase">Permissions</p>
              <p className="text-xs font-black text-indigo-700 mt-0.5 flex items-center gap-1">
                <FiKey /> {enabledKeys.length}/{ALL_PERMISSION_KEYS.length}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 p-3 bg-slate-50/70">
              <p className="text-[9.5px] font-black text-slate-400 uppercase">Last Login</p>
              <p className="text-xs font-bold text-slate-800 mt-0.5 flex items-center gap-1">
                <FiClock /> {user.last_login ? new Date(user.last_login).toLocaleDateString('en-KE') : 'Never'}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 p-3 bg-slate-50/70">
              <p className="text-[9.5px] font-black text-slate-400 uppercase">Linked Teacher</p>
              <p className="text-xs font-bold text-slate-800 mt-0.5 truncate flex items-center gap-1">
                <FiUser /> {linkedTeacher ? `${linkedTeacher.first_name} ${linkedTeacher.last_name}` : 'None'}
              </p>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 p-4">
            <h3 className="text-xs font-black uppercase text-slate-700 mb-2">
              Granted Page Permissions ({enabledKeys.length})
            </h3>
            <div className="flex flex-wrap gap-1.5 max-h-40 overflow-y-auto">
              {enabledKeys.length === 0 ? (
                <span className="text-xs text-slate-400">No explicit permissions granted</span>
              ) : (
                enabledKeys.map((k) => (
                  <span key={k} className="px-2 py-0.5 rounded-lg text-[10px] font-bold bg-indigo-50 text-indigo-800 border border-indigo-200">
                    {k}
                  </span>
                ))
              )}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 p-4">
            <h3 className="text-xs font-black uppercase text-slate-700 mb-2 flex items-center gap-1.5">
              <FiActivity className="text-emerald-600" /> Recent Audit Events
            </h3>
            {userLogs.length === 0 ? (
              <p className="text-xs text-slate-400">No recent audit trail entries recorded for this username.</p>
            ) : (
              <div className="divide-y divide-slate-100 text-xs">
                {userLogs.map((l) => (
                  <div key={l.id} className="py-1.5 flex items-center justify-between gap-2">
                    <span className="font-bold text-slate-800">{l.action}</span>
                    <span className="text-slate-500 font-mono text-[11px]">{l.ip_address || '—'}</span>
                    <span className="text-slate-400">{new Date(l.created_at).toLocaleString('en-KE')}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex justify-end gap-2">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-bold border border-slate-200 bg-white text-slate-700 cursor-pointer"
          >
            Close
          </button>
          <button
            onClick={() => {
              onClose();
              onEdit(user);
            }}
            className="px-4 py-2 rounded-xl text-xs font-black bg-blue-600 text-white hover:bg-blue-700 cursor-pointer"
          >
            Edit Permissions &amp; Profile
          </button>
        </div>
      </div>
    </div>
  );
}
