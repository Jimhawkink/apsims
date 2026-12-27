'use client';

import React, { useState } from 'react';
import {
  FiSearch,
  FiEdit2,
  FiTrash2,
  FiEye,
  FiCopy,
  FiGrid,
  FiList,
  FiColumns,
  FiChevronLeft,
  FiChevronRight,
  FiChevronUp,
  FiChevronDown,
  FiUsers,
  FiCheckSquare,
  FiSquare,
  FiShield,
  FiLock,
  FiUnlock,
  FiX,
} from 'react-icons/fi';
import {
  ROLES_META,
  ALL_PERMISSION_KEYS,
  USER_COL_LABELS,
  getRoleMeta,
  isSuperAdminAccount,
  type UserColKey,
} from './super-admin-config';

export type SortKey = 'name' | 'role' | 'lastLogin' | 'permissions';

export default function SuperAdminUsersDatagrid({
  paginatedUsers,
  filteredCount,
  totalCount,
  teachers,
  search,
  onSearchChange,
  roleFilter,
  onRoleFilterChange,
  statusFilter,
  onStatusFilterChange,
  sectionFilter,
  onSectionFilterChange,
  sortKey,
  sortDir,
  onSortChange,
  viewMode,
  onViewModeChange,
  visibleCols,
  onToggleCol,
  onResetCols,
  page,
  perPage,
  totalPages,
  onPageChange,
  onPerPageChange,
  selectedIds,
  onToggleSelect,
  onSelectPage,
  onClearSelection,
  onBulkActivate,
  onBulkDeactivate,
  onBulkForceReset,
  onViewDossier,
  onEditUser,
  onCloneUser,
  onToggleActive,
  onDeleteUser,
}: {
  paginatedUsers: any[];
  filteredCount: number;
  totalCount: number;
  teachers: any[];
  search: string;
  onSearchChange: (q: string) => void;
  roleFilter: string;
  onRoleFilterChange: (r: string) => void;
  statusFilter: string;
  onStatusFilterChange: (s: string) => void;
  sectionFilter: string;
  onSectionFilterChange: (s: string) => void;
  sortKey: SortKey;
  sortDir: 'asc' | 'desc';
  onSortChange: (k: SortKey) => void;
  viewMode: 'table' | 'cards';
  onViewModeChange: (v: 'table' | 'cards') => void;
  visibleCols: Record<UserColKey, boolean>;
  onToggleCol: (c: UserColKey) => void;
  onResetCols: () => void;
  page: number;
  perPage: number;
  totalPages: number;
  onPageChange: (p: number) => void;
  onPerPageChange: (n: number) => void;
  selectedIds: Set<number>;
  onToggleSelect: (id: number) => void;
  onSelectPage: () => void;
  onClearSelection: () => void;
  onBulkActivate: () => void;
  onBulkDeactivate: () => void;
  onBulkForceReset: () => void;
  onViewDossier: (u: any) => void;
  onEditUser: (u: any) => void;
  onCloneUser: (u: any) => void;
  onToggleActive: (u: any) => void;
  onDeleteUser: (u: any) => void;
}) {
  const [showColMenu, setShowColMenu] = useState(false);

  const allOnPageSelected =
    paginatedUsers.length > 0 && paginatedUsers.every((u) => selectedIds.has(u.id));

  const renderSortIcon = (k: SortKey) => {
    if (sortKey !== k) return null;
    return sortDir === 'asc' ? <FiChevronUp size={11} /> : <FiChevronDown size={11} />;
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden">
      {/* ── Precision Filter & Command Toolbar ── */}
      <div className="p-3.5 border-b border-slate-100 space-y-2.5 bg-gradient-to-r from-slate-50/70 via-white to-blue-50/40">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
          <div className="relative flex-1 max-w-md">
            <FiSearch className="absolute left-3 top-2.5 text-slate-400" size={14} />
            <input
              value={search}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search name, username, email, phone, or role…"
              className="w-full pl-9 pr-3 py-2 text-xs font-semibold rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <select
              value={statusFilter}
              onChange={(e) => onStatusFilterChange(e.target.value)}
              className="px-2.5 py-1.5 text-[11px] font-bold border border-slate-200 rounded-xl bg-white"
            >
              <option value="all">All Status</option>
              <option value="active">Active Only</option>
              <option value="inactive">Suspended Only</option>
              <option value="must_change">Password Reset Due</option>
            </select>

            <select
              value={sectionFilter}
              onChange={(e) => onSectionFilterChange(e.target.value)}
              className="px-2.5 py-1.5 text-[11px] font-bold border border-slate-200 rounded-xl bg-white"
            >
              <option value="all">All Campuses</option>
              <option value="secondary">Secondary Only</option>
              <option value="primary">Primary Only</option>
              <option value="both">Both Campuses</option>
            </select>

            <select
              value={perPage}
              onChange={(e) => onPerPageChange(Number(e.target.value))}
              className="px-2.5 py-1.5 text-[11px] font-bold border border-slate-200 rounded-xl bg-white"
            >
              <option value={10}>10 / page</option>
              <option value={15}>15 / page</option>
              <option value={30}>30 / page</option>
              <option value={100}>All ({filteredCount})</option>
            </select>

            <div className="inline-flex rounded-xl border border-slate-200 bg-white p-0.5">
              <button
                onClick={() => onViewModeChange('table')}
                className={`p-1.5 rounded-lg cursor-pointer ${
                  viewMode === 'table' ? 'bg-slate-900 text-white' : 'text-slate-500'
                }`}
                title="DataGrid View"
              >
                <FiList size={13} />
              </button>
              <button
                onClick={() => onViewModeChange('cards')}
                className={`p-1.5 rounded-lg cursor-pointer ${
                  viewMode === 'cards' ? 'bg-slate-900 text-white' : 'text-slate-500'
                }`}
                title="Cards View"
              >
                <FiGrid size={13} />
              </button>
            </div>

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
                    <div className="flex items-center justify-between px-2 py-1 border-b border-slate-100">
                      <span className="text-[10px] font-black uppercase text-slate-400">Visible Columns</span>
                      <button
                        onClick={onResetCols}
                        className="text-[10px] font-black text-blue-600 hover:underline cursor-pointer"
                      >
                        Reset
                      </button>
                    </div>
                    {(Object.keys(USER_COL_LABELS) as UserColKey[]).map((col) => (
                      <label
                        key={col}
                        className="flex items-center gap-2 px-2 py-1 rounded-lg hover:bg-slate-50 text-xs font-bold text-slate-700 cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={visibleCols[col]}
                          onChange={() => onToggleCol(col)}
                          className="accent-blue-600"
                        />
                        {USER_COL_LABELS[col]}
                      </label>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Role Filter Chips */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
          <button
            onClick={() => onRoleFilterChange('')}
            className={`px-2.5 py-1 rounded-xl text-[10.5px] font-extrabold shrink-0 cursor-pointer ${
              !roleFilter ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            All Roles ({totalCount})
          </button>
          {ROLES_META.map((r) => (
            <button
              key={r.key}
              onClick={() => onRoleFilterChange(roleFilter === r.key ? '' : r.key)}
              className={`px-2.5 py-1 rounded-xl text-[10.5px] font-extrabold shrink-0 border transition-all cursor-pointer ${
                roleFilter === r.key
                  ? 'text-white shadow-xs'
                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
              }`}
              style={roleFilter === r.key ? { background: r.color, borderColor: r.color } : {}}
            >
              {r.icon} {r.label}
            </button>
          ))}
        </div>

        {/* Floating Bulk Selection Bar */}
        {selectedIds.size > 0 && (
          <div className="rounded-xl bg-slate-900 text-white px-3.5 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 font-black">
              <span className="px-2 py-0.5 rounded-full bg-emerald-500 text-white text-[10px]">
                {selectedIds.size} selected
              </span>
              <span>Bulk Account Actions:</span>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                onClick={onBulkActivate}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-[11px] font-black cursor-pointer"
              >
                <FiUnlock size={11} /> Activate
              </button>
              <button
                onClick={onBulkDeactivate}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-[11px] font-black cursor-pointer"
              >
                <FiLock size={11} /> Suspend
              </button>
              <button
                onClick={onBulkForceReset}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-500 hover:bg-amber-600 text-[11px] font-black cursor-pointer"
              >
                <FiShield size={11} /> Flag Password Change
              </button>
              <button
                onClick={onClearSelection}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white/15 hover:bg-white/25 text-[11px] font-bold cursor-pointer"
              >
                <FiX size={11} /> Clear
              </button>
            </div>
          </div>
        )}
      </div>

      {/* ── Table Mode vs Cards Mode ── */}
      {viewMode === 'table' ? (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-gradient-to-r from-[#071e4e] to-[#1d4ed8] text-white text-[10px] font-black uppercase tracking-wider">
              <tr>
                <th className="px-3 py-2.5 w-9">
                  <button onClick={onSelectPage} className="text-white/90 hover:text-white cursor-pointer">
                    {allOnPageSelected ? <FiCheckSquare size={14} /> : <FiSquare size={14} />}
                  </button>
                </th>
                <th className="px-2.5 py-2.5 w-9">#</th>
                {visibleCols.user && (
                  <th
                    onClick={() => onSortChange('name')}
                    className="px-3 py-2.5 cursor-pointer select-none whitespace-nowrap"
                  >
                    <span className="inline-flex items-center gap-1">User Identity {renderSortIcon('name')}</span>
                  </th>
                )}
                {visibleCols.username && <th className="px-3 py-2.5 whitespace-nowrap">Username</th>}
                {visibleCols.role && (
                  <th
                    onClick={() => onSortChange('role')}
                    className="px-3 py-2.5 cursor-pointer select-none whitespace-nowrap"
                  >
                    <span className="inline-flex items-center gap-1">Role {renderSortIcon('role')}</span>
                  </th>
                )}
                {visibleCols.section && <th className="px-3 py-2.5 whitespace-nowrap">Campus</th>}
                {visibleCols.teacherLink && <th className="px-3 py-2.5 whitespace-nowrap">Linked Teacher</th>}
                {visibleCols.contact && <th className="px-3 py-2.5 whitespace-nowrap">Email / Phone</th>}
                {visibleCols.status && <th className="px-3 py-2.5 whitespace-nowrap">Status</th>}
                {visibleCols.lastLogin && (
                  <th
                    onClick={() => onSortChange('lastLogin')}
                    className="px-3 py-2.5 cursor-pointer select-none whitespace-nowrap"
                  >
                    <span className="inline-flex items-center gap-1">Last Login {renderSortIcon('lastLogin')}</span>
                  </th>
                )}
                {visibleCols.permissions && (
                  <th
                    onClick={() => onSortChange('permissions')}
                    className="px-3 py-2.5 cursor-pointer select-none whitespace-nowrap"
                  >
                    <span className="inline-flex items-center gap-1">Pages {renderSortIcon('permissions')}</span>
                  </th>
                )}
                <th className="px-3 py-2.5 text-right whitespace-nowrap">Quick Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {paginatedUsers.map((u, idx) => {
                const rowNum = (page - 1) * perPage + idx + 1;
                const rm = getRoleMeta(u.role);
                const linkedTeacher = teachers.find((t) => t.id === u.teacher_id);
                const permCount = Object.values(u.page_permissions || u.permissions || {}).filter(Boolean).length;
                const isProtected = isSuperAdminAccount(u);

                return (
                  <tr
                    key={u.id}
                    className={`transition-colors ${
                      u.is_active === false ? 'opacity-60 bg-rose-50/20' : idx % 2 === 0 ? 'bg-white' : 'bg-slate-50/45'
                    } hover:bg-blue-50/35`}
                  >
                    <td className="px-3 py-2.5">
                      <button
                        onClick={() => onToggleSelect(u.id)}
                        className="text-slate-400 hover:text-blue-600 cursor-pointer"
                      >
                        {selectedIds.has(u.id) ? (
                          <FiCheckSquare size={14} className="text-blue-600" />
                        ) : (
                          <FiSquare size={14} />
                        )}
                      </button>
                    </td>
                    <td className="px-2.5 py-2.5 font-bold text-slate-400">{rowNum}</td>
                    {visibleCols.user && (
                      <td className="px-3 py-2.5">
                        <div className="flex items-center gap-2.5">
                          <div
                            className="w-8 h-8 rounded-xl flex items-center justify-center text-sm font-black text-white shadow-xs shrink-0"
                            style={{ background: rm.color }}
                          >
                            {rm.icon}
                          </div>
                          <div className="min-w-0">
                            <p className="font-extrabold text-slate-900 truncate">{u.full_name}</p>
                            <div className="flex items-center gap-1 flex-wrap">
                              {u.must_change_pass && (
                                <span className="text-[9.5px] font-black text-amber-700 bg-amber-50 px-1.5 rounded">
                                  Reset Due
                                </span>
                              )}
                              {u.can_assign_roles && (
                                <span className="text-[9.5px] font-black text-purple-700 bg-purple-50 px-1.5 rounded">
                                  Role Admin
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </td>
                    )}
                    {visibleCols.username && (
                      <td className="px-3 py-2.5 font-mono text-[11px] font-bold text-slate-600">
                        {u.username}
                      </td>
                    )}
                    {visibleCols.role && (
                      <td className="px-3 py-2.5">
                        <span
                          className="inline-flex items-center gap-1 text-[10px] font-black px-2 py-0.5 rounded-full whitespace-nowrap"
                          style={{ background: `${rm.color}18`, color: rm.color }}
                        >
                          {rm.icon} {rm.label}
                        </span>
                      </td>
                    )}
                    {visibleCols.section && (
                      <td className="px-3 py-2.5">
                        <span className="px-2 py-0.5 rounded-md text-[10px] font-extrabold bg-slate-100 text-slate-700 uppercase">
                          {u.school_section || 'secondary'}
                        </span>
                      </td>
                    )}
                    {visibleCols.teacherLink && (
                      <td className="px-3 py-2.5 text-[11px] text-slate-600">
                        {linkedTeacher ? `${linkedTeacher.first_name} ${linkedTeacher.last_name}` : '—'}
                      </td>
                    )}
                    {visibleCols.contact && (
                      <td className="px-3 py-2.5 text-[11px] text-slate-500">
                        <p className="truncate max-w-[160px]">{u.email || '—'}</p>
                        {u.phone && <p className="text-[10px] font-mono">{u.phone}</p>}
                      </td>
                    )}
                    {visibleCols.status && (
                      <td className="px-3 py-2.5">
                        <button
                          onClick={() => onToggleActive(u)}
                          className={`text-[10px] font-black px-2 py-0.5 rounded-full cursor-pointer whitespace-nowrap ${
                            u.is_active !== false
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : 'bg-rose-50 text-rose-700 border border-rose-200'
                          }`}
                        >
                          {u.is_active !== false ? 'Active' : 'Suspended'}
                        </button>
                      </td>
                    )}
                    {visibleCols.lastLogin && (
                      <td className="px-3 py-2.5 text-[11px] text-slate-500 whitespace-nowrap">
                        <div>{u.last_login ? new Date(u.last_login).toLocaleDateString('en-KE') : 'Never'}</div>
                        {u.login_count > 0 && (
                          <div className="text-[9.5px] font-bold text-slate-400">{u.login_count} logins</div>
                        )}
                      </td>
                    )}
                    {visibleCols.permissions && (
                      <td className="px-3 py-2.5">
                        <span className="text-[10px] font-black text-indigo-700 bg-indigo-50 border border-indigo-200 px-2 py-0.5 rounded-full whitespace-nowrap">
                          {permCount}/{ALL_PERMISSION_KEYS.length}
                        </span>
                      </td>
                    )}
                    <td className="px-3 py-2.5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          onClick={() => onViewDossier(u)}
                          className="p-1.5 rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200 cursor-pointer"
                          title="View 360° Security Dossier"
                        >
                          <FiEye size={12} />
                        </button>
                        <button
                          onClick={() => onEditUser(u)}
                          className="p-1.5 rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100 cursor-pointer"
                          title="Edit User & Permissions"
                        >
                          <FiEdit2 size={12} />
                        </button>
                        <button
                          onClick={() => onCloneUser(u)}
                          className="p-1.5 rounded-lg bg-indigo-50 text-indigo-700 hover:bg-indigo-100 cursor-pointer"
                          title="Clone Role & Permissions into New User"
                        >
                          <FiCopy size={12} />
                        </button>
                        {!isProtected && (
                          <button
                            onClick={() => onDeleteUser(u)}
                            className="p-1.5 rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-100 cursor-pointer"
                            title="Delete Account"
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

          {paginatedUsers.length === 0 && (
            <div className="py-12 text-center text-slate-400">
              <FiUsers size={36} className="mx-auto mb-2 text-slate-200" />
              <p className="text-xs font-bold">No matching accounts found</p>
            </div>
          )}
        </div>
      ) : (
        /* Cards Grid View */
        <div className="p-4 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
          {paginatedUsers.map((u) => {
            const rm = getRoleMeta(u.role);
            const permCount = Object.values(u.page_permissions || u.permissions || {}).filter(Boolean).length;
            const isProtected = isSuperAdminAccount(u);
            return (
              <div
                key={u.id}
                className="rounded-2xl border border-slate-200 p-4 hover:shadow-md transition-all bg-white space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div
                      className="w-10 h-10 rounded-xl flex items-center justify-center text-lg font-black text-white"
                      style={{ background: rm.color }}
                    >
                      {rm.icon}
                    </div>
                    <div>
                      <p className="font-black text-slate-900 text-xs">{u.full_name}</p>
                      <p className="font-mono text-[11px] text-slate-500">@{u.username}</p>
                    </div>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                      u.is_active !== false ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
                    }`}
                  >
                    {u.is_active !== false ? 'Active' : 'Suspended'}
                  </span>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                  <span
                    className="px-2 py-0.5 rounded-full font-black"
                    style={{ background: `${rm.color}18`, color: rm.color }}
                  >
                    {rm.label}
                  </span>
                  <span className="font-bold text-indigo-700">
                    {permCount}/{ALL_PERMISSION_KEYS.length} pages
                  </span>
                </div>

                <div className="flex items-center justify-end gap-1.5 pt-2 border-t border-slate-100">
                  <button
                    onClick={() => onViewDossier(u)}
                    className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 text-[11px] font-bold cursor-pointer"
                  >
                    Dossier
                  </button>
                  <button
                    onClick={() => onEditUser(u)}
                    className="px-2.5 py-1 rounded-lg bg-blue-600 text-white text-[11px] font-bold cursor-pointer"
                  >
                    Edit
                  </button>
                  {!isProtected && (
                    <button
                      onClick={() => onDeleteUser(u)}
                      className="px-2.5 py-1 rounded-lg bg-rose-50 text-rose-600 text-[11px] font-bold cursor-pointer"
                    >
                      Delete
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Pagination Footer */}
      <div className="px-4 py-2.5 border-t border-slate-100 bg-slate-50/70 flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="font-bold text-slate-500">
          Showing {filteredCount === 0 ? 0 : (page - 1) * perPage + 1}–
          {Math.min(page * perPage, filteredCount)} of {filteredCount} accounts
        </span>
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => onPageChange(Math.max(1, page - 1))}
            disabled={page === 1}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 bg-white font-bold disabled:opacity-40 cursor-pointer"
          >
            <FiChevronLeft size={13} /> Prev
          </button>
          <span className="px-2 font-black text-slate-700">
            Page {page} / {totalPages}
          </span>
          <button
            onClick={() => onPageChange(Math.min(totalPages, page + 1))}
            disabled={page === totalPages}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 bg-white font-bold disabled:opacity-40 cursor-pointer"
          >
            Next <FiChevronRight size={13} />
          </button>
        </div>
      </div>
    </div>
  );
}
