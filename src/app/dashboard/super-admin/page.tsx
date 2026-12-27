'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { supabase } from '@/lib/supabase';
import toast from 'react-hot-toast';
import {
  FiSave,
  FiSearch,
  FiKey,
  FiActivity,
  FiChevronLeft,
  FiChevronRight,
} from 'react-icons/fi';
import {
  PAGE_PERMISSIONS,
  ALL_PERMISSION_KEYS,
  ROLE_PRESETS,
  ROLES_META,
  DEFAULT_USER_COLS,
  isSuperAdminAccount,
  getRoleMeta,
  exportUsersCSV,
  exportSuperAdminExcel,
  type SuperAdminTab,
  type UserColKey,
} from '@/components/super-admin/super-admin-config';
import {
  SuperAdminCanopyHeader,
  SuperAdminKpiDeck,
  SuperAdminAnalyticsDrawer,
} from '@/components/super-admin/SuperAdminPrimitives';
import SuperAdminUsersDatagrid, { type SortKey } from '@/components/super-admin/SuperAdminUsersDatagrid';
import { UserFormModal, UserSecurityDossierModal } from '@/components/super-admin/SuperAdminModals';

export default function SuperAdminPage() {
  const [tab, setTab] = useState<SuperAdminTab>('users');
  const [users, setUsers] = useState<any[]>([]);
  const [teachers, setTeachers] = useState<any[]>([]);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [school, setSchool] = useState<any>({});
  const [loading, setLoading] = useState(true);
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);

  // Header & Deck toggles
  const [showKpis, setShowKpis] = useState(true);
  const [showAnalytics, setShowAnalytics] = useState(false);

  // Users Datagrid filtering, sorting & pagination
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sectionFilter, setSectionFilter] = useState('all');
  const [sortKey, setSortKey] = useState<SortKey>('name');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const [viewMode, setViewMode] = useState<'table' | 'cards'>('table');
  const [visibleCols, setVisibleCols] = useState<Record<UserColKey, boolean>>({ ...DEFAULT_USER_COLS });
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(15);
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());

  // Modals state
  const [showModal, setShowModal] = useState(false);
  const [editUser, setEditUser] = useState<any>(null);
  const [dossierUser, setDossierUser] = useState<any>(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    full_name: '',
    username: '',
    email: '',
    phone: '',
    role: 'teacher',
    school_section: 'secondary' as 'secondary' | 'primary' | 'both',
    is_active: true,
    teacher_id: '' as string | number,
    can_assign_roles: false,
    must_change_pass: false,
  });
  const [password, setPassword] = useState('');
  const [perms, setPerms] = useState<Record<string, boolean>>({});

  // Role Matrix Editor state
  const [editRoleKey, setEditRoleKey] = useState('teacher');
  const [rolePerms, setRolePerms] = useState<Record<string, boolean>>({});
  const [matrixSearch, setMatrixSearch] = useState('');

  // Audit Log pagination
  const [auditSearch, setAuditSearch] = useState('');
  const [auditPage, setAuditPage] = useState(1);
  const auditPerPage = 15;

  useEffect(() => {
    try {
      const u = JSON.parse(localStorage.getItem('school_user') || '{}');
      setIsSuperAdmin(isSuperAdminAccount(u));
    } catch {}
  }, []);

  const buildDefaultPerms = (role: string) => {
    const preset = ROLE_PRESETS[role] || [];
    const obj: Record<string, boolean> = {};
    ALL_PERMISSION_KEYS.forEach((k) => { obj[k] = preset.includes(k); });
    return obj;
  };

  const buildPermsFromExisting = (existing: any, role: string) => {
    const defaults = buildDefaultPerms(role);
    const obj: Record<string, boolean> = { ...defaults };
    Object.keys(existing || {}).forEach((k) => { obj[k] = Boolean(existing[k]); });
    return obj;
  };

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [uRes, tRes, sRes, aRes] = await Promise.all([
        supabase.from('school_users').select('*').order('full_name'),
        supabase.from('school_teachers').select('id,first_name,last_name,teacher_code').order('first_name'),
        supabase.from('school_details').select('school_name,registration_number,knec_code').limit(1).maybeSingle(),
        supabase.from('school_audit_log').select('*').order('created_at', { ascending: false }).limit(150),
      ]);
      setUsers(uRes.data || []);
      setTeachers(tRes.data || []);
      if (sRes.data) setSchool(sRes.data);
      setAuditLogs(aRes.data || []);
    } catch {
      // Non-fatal
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    setRolePerms(buildDefaultPerms('teacher'));
  }, [load]);

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = users.filter((u) => {
      const hitSearch =
        !q ||
        `${u.full_name} ${u.username} ${u.email} ${u.phone} ${u.role}`
          .toLowerCase()
          .includes(q);
      if (!hitSearch) return false;
      if (roleFilter && getRoleMeta(u.role).key !== roleFilter) return false;
      if (statusFilter === 'active' && u.is_active === false) return false;
      if (statusFilter === 'inactive' && u.is_active !== false) return false;
      if (statusFilter === 'must_change' && !u.must_change_pass) return false;
      if (sectionFilter !== 'all' && (u.school_section || 'secondary') !== sectionFilter) return false;
      return true;
    });

    return [...list].sort((a, b) => {
      let cmp = 0;
      if (sortKey === 'name') {
        cmp = String(a.full_name || '').localeCompare(String(b.full_name || ''));
      } else if (sortKey === 'role') {
        cmp = getRoleMeta(a.role).label.localeCompare(getRoleMeta(b.role).label);
      } else if (sortKey === 'lastLogin') {
        cmp = new Date(a.last_login || 0).getTime() - new Date(b.last_login || 0).getTime();
      } else if (sortKey === 'permissions') {
        const ac = Object.values(a.page_permissions || a.permissions || {}).filter(Boolean).length;
        const bc = Object.values(b.page_permissions || b.permissions || {}).filter(Boolean).length;
        cmp = ac - bc;
      }
      return sortDir === 'asc' ? cmp : -cmp;
    });
  }, [users, search, roleFilter, statusFilter, sectionFilter, sortKey, sortDir]);

  const totalPages = Math.max(1, Math.ceil(filteredUsers.length / perPage));
  const safePage = Math.min(page, totalPages);
  const paginatedUsers = useMemo(() => {
    const start = (safePage - 1) * perPage;
    return filteredUsers.slice(start, start + perPage);
  }, [filteredUsers, safePage, perPage]);

  const filteredAudits = useMemo(() => {
    const q = auditSearch.trim().toLowerCase();
    return auditLogs.filter(
      (l) =>
        !q ||
        `${l.action} ${l.actor_name} ${l.actor_role} ${l.ip_address}`
          .toLowerCase()
          .includes(q)
    );
  }, [auditLogs, auditSearch]);

  const auditTotalPages = Math.max(1, Math.ceil(filteredAudits.length / auditPerPage));
  const safeAuditPage = Math.min(auditPage, auditTotalPages);
  const paginatedAudits = filteredAudits.slice(
    (safeAuditPage - 1) * auditPerPage,
    safeAuditPage * auditPerPage
  );

  const openAdd = () => {
    setEditUser(null);
    setForm({
      full_name: '',
      username: '',
      email: '',
      phone: '',
      role: 'teacher',
      school_section: 'secondary',
      is_active: true,
      teacher_id: '',
      can_assign_roles: false,
      must_change_pass: false,
    });
    setPassword('');
    setPerms(buildDefaultPerms('teacher'));
    setShowModal(true);
  };

  const openEdit = (u: any) => {
    setEditUser(u);
    setForm({
      full_name: u.full_name || '',
      username: u.username || '',
      email: u.email || '',
      phone: u.phone || '',
      role: getRoleMeta(u.role).key,
      school_section: (u.school_section || 'secondary') as 'secondary' | 'primary' | 'both',
      is_active: u.is_active !== false,
      teacher_id: u.teacher_id || '',
      can_assign_roles: Boolean(u.can_assign_roles),
      must_change_pass: Boolean(u.must_change_pass),
    });
    setPassword('');
    setPerms(buildPermsFromExisting(u.page_permissions || u.permissions || {}, getRoleMeta(u.role).key));
    setShowModal(true);
  };

  const openClone = (u: any) => {
    setEditUser(null);
    setForm({
      full_name: `${u.full_name} (Copy)`,
      username: `${u.username}_2`,
      email: '',
      phone: '',
      role: getRoleMeta(u.role).key,
      school_section: (u.school_section || 'secondary') as 'secondary' | 'primary' | 'both',
      is_active: true,
      teacher_id: '',
      can_assign_roles: Boolean(u.can_assign_roles),
      must_change_pass: true,
    });
    setPassword('');
    setPerms(buildPermsFromExisting(u.page_permissions || u.permissions || {}, getRoleMeta(u.role).key));
    setShowModal(true);
  };

  const applyRolePreset = (role: string) => {
    setForm((p) => ({ ...p, role, can_assign_roles: role === 'admin' || role === 'principal' }));
    setPerms(buildDefaultPerms(role));
  };

  const saveUser = async () => {
    if (!form.full_name.trim()) return toast.error('Full name required');
    if (!form.username.trim()) return toast.error('Username required');
    if (!editUser && !password) return toast.error('Password required for new accounts');

    setSaving(true);
    const pagePermissions: Record<string, boolean> = {};
    ALL_PERMISSION_KEYS.forEach((k) => { pagePermissions[k] = Boolean(perms[k]); });

    const payload: any = {
      full_name: form.full_name.trim(),
      username: form.username.trim().toLowerCase(),
      email: form.email || null,
      phone: form.phone || null,
      role: form.role,
      user_type: form.role,
      school_section: form.school_section,
      is_active: form.is_active,
      teacher_id: form.teacher_id ? Number(form.teacher_id) : null,
      can_assign_roles: form.can_assign_roles,
      must_change_pass: form.must_change_pass,
      page_permissions: pagePermissions,
      permissions: pagePermissions,
    };
    if (password) payload.password_hash = password;

    const { error } = editUser
      ? await supabase.from('school_users').update(payload).eq('id', editUser.id)
      : await supabase.from('school_users').insert(payload);

    setSaving(false);
    if (error) return toast.error(`Save failed: ${error.message}`);
    toast.success(editUser ? 'User account updated!' : 'User account created!');
    setShowModal(false);
    load();
  };

  const deleteUser = async (u: any) => {
    if (isSuperAdminAccount(u)) return toast.error('Cannot delete protected Super Admin account');
    if (!confirm(`Delete user "${u.full_name}"? This cannot be undone.`)) return;
    await supabase.from('school_users').delete().eq('id', u.id);
    toast.success('User deleted');
    load();
  };

  const toggleActive = async (u: any) => {
    if (isSuperAdminAccount(u)) return toast.error('Cannot deactivate protected Super Admin account');
    await supabase.from('school_users').update({ is_active: !u.is_active }).eq('id', u.id);
    toast.success(u.is_active ? 'Account suspended' : 'Account activated');
    load();
  };

  const handleBulkStatus = async (isActive: boolean) => {
    const ids = Array.from(selectedIds).filter((id) => {
      const u = users.find((x) => x.id === id);
      return u && !isSuperAdminAccount(u);
    });
    if (ids.length === 0) return toast.error('No non-root accounts selected');
    await supabase.from('school_users').update({ is_active: isActive }).in('id', ids);
    toast.success(`${isActive ? 'Activated' : 'Suspended'} ${ids.length} account(s)`);
    setSelectedIds(new Set());
    load();
  };

  const handleBulkForceReset = async () => {
    const ids = Array.from(selectedIds);
    if (ids.length === 0) return;
    await supabase.from('school_users').update({ must_change_pass: true }).in('id', ids);
    toast.success(`Flagged ${ids.length} account(s) for password change on next login`);
    setSelectedIds(new Set());
    load();
  };

  const openRoleEditor = (roleKey: string) => {
    setEditRoleKey(roleKey);
    setRolePerms(buildDefaultPerms(roleKey));
    setTab('permissions');
  };

  const saveRolePermissions = async () => {
    if (!editRoleKey) return;
    const pagePermissions: Record<string, boolean> = {};
    ALL_PERMISSION_KEYS.forEach((k) => { pagePermissions[k] = Boolean(rolePerms[k]); });
    const { error } = await supabase
      .from('school_users')
      .update({ page_permissions: pagePermissions, permissions: pagePermissions })
      .eq('role', editRoleKey);

    if (error) return toast.error(`Failed: ${error.message}`);
    toast.success(`Permissions synchronized across all ${getRoleMeta(editRoleKey).label} accounts!`);
    load();
  };

  const activeCount = users.filter((u) => u.is_active !== false).length;

  return (
    <div className="space-y-3 pb-16">
      <SuperAdminCanopyHeader
        school={school}
        totalUsers={users.length}
        activeUsers={activeCount}
        inactiveUsers={users.length - activeCount}
        loading={loading}
        showKpis={showKpis}
        onToggleKpis={() => setShowKpis((v) => !v)}
        showAnalytics={showAnalytics}
        onToggleAnalytics={() => setShowAnalytics((v) => !v)}
        activeTab={tab}
        onSelectTab={setTab}
        onOpenAdd={openAdd}
        onExportExcel={() =>
          exportSuperAdminExcel(users, teachers, auditLogs, school?.school_name || 'APSIMS').then(() =>
            toast.success('Exported 3-Sheet Super Admin Excel Workbook!')
          )
        }
        onExportCSV={() => {
          exportUsersCSV(filteredUsers, teachers);
          toast.success('Exported CSV report!');
        }}
        onRefresh={load}
        isSuperAdmin={isSuperAdmin}
        auditCount={auditLogs.length}
      />

      {showKpis && (
        <SuperAdminKpiDeck
          users={users}
          auditCount={auditLogs.length}
          filterStatus={statusFilter}
          roleFilter={roleFilter}
          onQuickRoleFilter={(r) => {
            setRoleFilter(r);
            setTab('users');
            setPage(1);
          }}
          onQuickStatusFilter={(s) => {
            setStatusFilter(s);
            setTab('users');
            setPage(1);
          }}
          onOpenAuditTab={() => setTab('audit')}
        />
      )}

      {showAnalytics && <SuperAdminAnalyticsDrawer users={users} />}

      {/* ══════ TAB 1: USERS DIRECTORY COMMAND ══════ */}
      {tab === 'users' && (
        <SuperAdminUsersDatagrid
          paginatedUsers={paginatedUsers}
          filteredCount={filteredUsers.length}
          totalCount={users.length}
          teachers={teachers}
          search={search}
          onSearchChange={(q) => { setSearch(q); setPage(1); }}
          roleFilter={roleFilter}
          onRoleFilterChange={(r) => { setRoleFilter(r); setPage(1); }}
          statusFilter={statusFilter}
          onStatusFilterChange={(s) => { setStatusFilter(s); setPage(1); }}
          sectionFilter={sectionFilter}
          onSectionFilterChange={(s) => { setSectionFilter(s); setPage(1); }}
          sortKey={sortKey}
          sortDir={sortDir}
          onSortChange={(k) => {
            if (sortKey === k) setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
            else { setSortKey(k); setSortDir('asc'); }
          }}
          viewMode={viewMode}
          onViewModeChange={setViewMode}
          visibleCols={visibleCols}
          onToggleCol={(c) => setVisibleCols((p) => ({ ...p, [c]: !p[c] }))}
          onResetCols={() => setVisibleCols({ ...DEFAULT_USER_COLS })}
          page={safePage}
          perPage={perPage}
          totalPages={totalPages}
          onPageChange={setPage}
          onPerPageChange={(n) => { setPerPage(n); setPage(1); }}
          selectedIds={selectedIds}
          onToggleSelect={(id) =>
            setSelectedIds((prev) => {
              const next = new Set(prev);
              if (next.has(id)) next.delete(id);
              else next.add(id);
              return next;
            })
          }
          onSelectPage={() =>
            setSelectedIds((prev) => {
              const next = new Set(prev);
              const allOnPage = paginatedUsers.every((u) => next.has(u.id));
              paginatedUsers.forEach((u) => {
                if (allOnPage) next.delete(u.id);
                else next.add(u.id);
              });
              return next;
            })
          }
          onClearSelection={() => setSelectedIds(new Set())}
          onBulkActivate={() => handleBulkStatus(true)}
          onBulkDeactivate={() => handleBulkStatus(false)}
          onBulkForceReset={handleBulkForceReset}
          onViewDossier={setDossierUser}
          onEditUser={openEdit}
          onCloneUser={openClone}
          onToggleActive={toggleActive}
          onDeleteUser={deleteUser}
        />
      )}

      {/* ══════ TAB 2: ROLES & PRESETS ══════ */}
      {tab === 'roles' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {ROLES_META.map((r) => {
            const count = users.filter((u) => getRoleMeta(u.role).key === r.key).length;
            const preset = ROLE_PRESETS[r.key] || [];
            return (
              <div key={r.key} className="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-4 hover:shadow-md transition-all space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div
                      className="w-10 h-10 rounded-xl flex items-center justify-center text-lg text-white shadow-sm"
                      style={{ background: r.color }}
                    >
                      {r.icon}
                    </div>
                    <div>
                      <p className="font-black text-slate-900 text-sm">{r.label}</p>
                      <p className="text-[10px] text-slate-400 uppercase font-black">
                        {r.key} · {count} user{count !== 1 ? 's' : ''}
                      </p>
                    </div>
                  </div>
                  <span
                    className="text-[10px] font-black px-2 py-0.5 rounded-full"
                    style={{ background: `${r.color}18`, color: r.color }}
                  >
                    {preset.length}/{ALL_PERMISSION_KEYS.length}
                  </span>
                </div>

                <div className="flex flex-wrap gap-1 min-h-[52px]">
                  {preset.slice(0, 7).map((k) => {
                    const item = PAGE_PERMISSIONS.flatMap((g) => g.items).find((i) => i.key === k);
                    return (
                      <span key={k} className="text-[9.5px] font-bold bg-slate-100 text-slate-700 px-2 py-0.5 rounded-md">
                        {item?.label || k}
                      </span>
                    );
                  })}
                  {preset.length > 7 && (
                    <span className="text-[9.5px] font-black bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded-md">
                      +{preset.length - 7} more
                    </span>
                  )}
                </div>

                <div className="flex gap-2 pt-1">
                  <button
                    onClick={() => openRoleEditor(r.key)}
                    className="flex-1 px-3 py-2 text-xs font-black text-white rounded-xl cursor-pointer shadow-xs"
                    style={{ background: r.color }}
                  >
                    Configure Matrix
                  </button>
                  <button
                    onClick={() => {
                      setRoleFilter(r.key);
                      setTab('users');
                      setPage(1);
                    }}
                    className="px-3 py-2 text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl cursor-pointer"
                  >
                    Users ({count})
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ══════ TAB 3: MATRIX PERMISSIONS EDITOR ══════ */}
      {tab === 'permissions' && (
        <div className="space-y-3">
          <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-xs space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                {ROLES_META.map((r) => (
                  <button
                    key={r.key}
                    onClick={() => openRoleEditor(r.key)}
                    className={`px-3 py-1.5 text-xs font-extrabold rounded-xl border transition cursor-pointer ${
                      editRoleKey === r.key
                        ? 'text-white shadow-sm'
                        : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-white'
                    }`}
                    style={editRoleKey === r.key ? { background: r.color, borderColor: r.color } : {}}
                  >
                    {r.icon} {r.label}
                  </button>
                ))}
              </div>
              <button
                onClick={saveRolePermissions}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-black text-white rounded-xl shadow-sm cursor-pointer"
                style={{ background: 'linear-gradient(135deg, #047857 0%, #1d4ed8 100%)' }}
              >
                <FiSave size={13} /> Sync to All {getRoleMeta(editRoleKey).label}s
              </button>
            </div>

            <div className="relative max-w-md">
              <FiSearch className="absolute left-3 top-2.5 text-slate-400" size={13} />
              <input
                value={matrixSearch}
                onChange={(e) => setMatrixSearch(e.target.value)}
                placeholder="Filter permissions in matrix…"
                className="w-full pl-8 pr-3 py-1.5 text-xs rounded-xl border border-slate-200 bg-slate-50 focus:bg-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
            {PAGE_PERMISSIONS.map((group) => {
              const q = matrixSearch.trim().toLowerCase();
              const items = group.items.filter(
                (i) => !q || i.label.toLowerCase().includes(q) || i.key.toLowerCase().includes(q)
              );
              if (items.length === 0) return null;
              return (
                <div key={group.group} className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden">
                  <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-100 flex items-center justify-between">
                    <span className="font-black text-slate-800 text-xs">{group.group}</span>
                    <div className="flex gap-2">
                      <button
                        onClick={() => {
                          const next = { ...rolePerms };
                          group.items.forEach((i) => { next[i.key] = true; });
                          setRolePerms(next);
                        }}
                        className="text-[10px] font-black text-blue-600 hover:underline cursor-pointer"
                      >
                        All On
                      </button>
                      <button
                        onClick={() => {
                          const next = { ...rolePerms };
                          group.items.forEach((i) => { next[i.key] = false; });
                          setRolePerms(next);
                        }}
                        className="text-[10px] font-bold text-slate-400 hover:underline cursor-pointer"
                      >
                        All Off
                      </button>
                    </div>
                  </div>
                  <div className="p-3 grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                    {items.map((item) => (
                      <label key={item.key} className="flex items-start gap-2 p-2 rounded-xl hover:bg-slate-50 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={Boolean(rolePerms[item.key])}
                          onChange={(e) => setRolePerms((p) => ({ ...p, [item.key]: e.target.checked }))}
                          className="mt-0.5 rounded accent-blue-600"
                        />
                        <div className="min-w-0">
                          <p className="text-[11px] font-bold text-slate-800 truncate">{item.label}</p>
                          <p className="text-[9.5px] text-slate-400 truncate">{item.desc}</p>
                        </div>
                      </label>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ══════ TAB 4: LIVE SECURITY AUDIT LOG (15/PAGE DATAGRID) ══════ */}
      {tab === 'audit' && (
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden">
          <div className="p-3.5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-slate-50/70">
            <h2 className="text-sm font-black text-slate-900 flex items-center gap-2">
              <FiActivity className="text-emerald-600" />
              System Login &amp; Access Audit Trail ({filteredAudits.length} events)
            </h2>
            <div className="relative w-full sm:w-64">
              <FiSearch className="absolute left-3 top-2 text-slate-400" size={13} />
              <input
                value={auditSearch}
                onChange={(e) => { setAuditSearch(e.target.value); setAuditPage(1); }}
                placeholder="Search actor, action or IP…"
                className="w-full pl-8 pr-3 py-1.5 text-xs rounded-xl border border-slate-200 bg-white"
              />
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-gradient-to-r from-[#071e4e] to-[#1d4ed8] text-white text-[10px] font-black uppercase">
                <tr>
                  <th className="px-3.5 py-2.5">Action</th>
                  <th className="px-3.5 py-2.5">Actor</th>
                  <th className="px-3.5 py-2.5">Role</th>
                  <th className="px-3.5 py-2.5">IP Address</th>
                  <th className="px-3.5 py-2.5">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {paginatedAudits.map((row, idx) => (
                  <tr key={row.id || idx} className={idx % 2 === 0 ? 'bg-white' : 'bg-slate-50/45'}>
                    <td className="px-3.5 py-2 font-black text-slate-800">{row.action}</td>
                    <td className="px-3.5 py-2 font-semibold text-slate-700">{row.actor_name || '—'}</td>
                    <td className="px-3.5 py-2 text-slate-600">{row.actor_role || '—'}</td>
                    <td className="px-3.5 py-2 font-mono text-[11px] text-slate-500">{row.ip_address || '—'}</td>
                    <td className="px-3.5 py-2 text-slate-500 whitespace-nowrap">
                      {row.created_at ? new Date(row.created_at).toLocaleString('en-KE') : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="px-4 py-2.5 border-t border-slate-100 bg-slate-50/70 flex items-center justify-between text-xs">
            <span className="font-bold text-slate-500">
              Page {safeAuditPage} / {auditTotalPages}
            </span>
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => setAuditPage((p) => Math.max(1, p - 1))}
                disabled={safeAuditPage === 1}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 bg-white font-bold disabled:opacity-40 cursor-pointer"
              >
                <FiChevronLeft size={13} /> Prev
              </button>
              <button
                onClick={() => setAuditPage((p) => Math.min(auditTotalPages, p + 1))}
                disabled={safeAuditPage === auditTotalPages}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 bg-white font-bold disabled:opacity-40 cursor-pointer"
              >
                Next <FiChevronRight size={13} />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modals (anchored cleanly below navbar) */}
      <UserFormModal
        open={showModal}
        editUser={editUser}
        form={form}
        setForm={setForm}
        password={password}
        setPassword={setPassword}
        perms={perms}
        setPerms={setPerms}
        teachers={teachers}
        saving={saving}
        onApplyPreset={applyRolePreset}
        onSave={saveUser}
        onClose={() => setShowModal(false)}
      />

      <UserSecurityDossierModal
        user={dossierUser}
        teachers={teachers}
        auditLogs={auditLogs}
        onEdit={openEdit}
        onClose={() => setDossierUser(null)}
      />
    </div>
  );
}
