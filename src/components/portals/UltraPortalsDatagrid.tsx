'use client';

import React, { useState, useRef, useEffect } from 'react';
import {
    FiSearch,
    FiColumns,
    FiList,
    FiGrid,
    FiCheckSquare,
    FiSquare,
    FiChevronLeft,
    FiChevronRight,
    FiChevronUp,
    FiChevronDown,
    FiEye,
    FiEdit2,
    FiTrash2,
    FiKey,
    FiBell,
    FiPhone,
    FiMail,
    FiMessageCircle,
    FiCheck,
    FiX,
    FiDownload,
    FiLock,
    FiUnlock,
    FiUsers,
    FiPrinter,
} from 'react-icons/fi';
import {
    PortalUser,
    PortalUserType,
    PortalColumnKey,
    PORTAL_COL_LABELS,
    PortalSortField,
    SortDir,
    PORTAL_ROLE_CONFIG,
    formatKenyanWA,
    formatRelativeDate,
} from './portal-types';

export default function UltraPortalsDatagrid({
    loading,
    filteredUsers,
    pagedUsers,
    totalUsers,
    unreadByUserId,
    search,
    onSearchChange,
    filterRole,
    onFilterRoleChange,
    filterStatus,
    onFilterStatusChange,
    filterLoginState,
    onFilterLoginStateChange,
    sortField,
    sortDir,
    onSortChange,
    visibleCols,
    onToggleCol,
    onResetCols,
    viewMode,
    onViewModeChange,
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
    onBulkDisable,
    onBulkNotify,
    onBulkExportExcel,
    onBulkDelete,
    onViewDossier,
    onEditUser,
    onToggleUserStatus,
    onQuickResetPassword,
    onNotifyUser,
    onPrintSinglePass,
    onDeleteUser,
}: {
    loading: boolean;
    filteredUsers: PortalUser[];
    pagedUsers: PortalUser[];
    totalUsers: number;
    unreadByUserId: Record<number, number>;
    search: string;
    onSearchChange: (q: string) => void;
    filterRole: 'all' | PortalUserType;
    onFilterRoleChange: (r: 'all' | PortalUserType) => void;
    filterStatus: 'all' | 'active' | 'inactive';
    onFilterStatusChange: (s: 'all' | 'active' | 'inactive') => void;
    filterLoginState: 'all' | 'logged_in' | 'never';
    onFilterLoginStateChange: (l: 'all' | 'logged_in' | 'never') => void;
    sortField: PortalSortField;
    sortDir: SortDir;
    onSortChange: (f: PortalSortField) => void;
    visibleCols: Record<PortalColumnKey, boolean>;
    onToggleCol: (k: PortalColumnKey) => void;
    onResetCols: () => void;
    viewMode: 'table' | 'cards';
    onViewModeChange: (v: 'table' | 'cards') => void;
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
    onBulkDisable: () => void;
    onBulkNotify: () => void;
    onBulkExportExcel: () => void;
    onBulkDelete: () => void;
    onViewDossier: (u: PortalUser) => void;
    onEditUser: (u: PortalUser) => void;
    onToggleUserStatus: (u: PortalUser) => void;
    onQuickResetPassword: (u: PortalUser) => void;
    onNotifyUser: (u: PortalUser) => void;
    onPrintSinglePass: (u: PortalUser) => void;
    onDeleteUser: (u: PortalUser) => void;
}) {
    const [colOpen, setColOpen] = useState(false);
    const colRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const handler = (e: MouseEvent) => {
            if (colRef.current && !colRef.current.contains(e.target as Node)) setColOpen(false);
        };
        document.addEventListener('mousedown', handler);
        return () => document.removeEventListener('mousedown', handler);
    }, []);

    const pageAllSelected = pagedUsers.length > 0 && pagedUsers.every((u) => selectedIds.has(u.id));
    const startItem = filteredUsers.length === 0 ? 0 : (page - 1) * perPage + 1;
    const endItem = Math.min(page * perPage, filteredUsers.length);

    const SortMark = ({ field }: { field: PortalSortField }) => {
        if (sortField !== field) return <span className="opacity-30 text-[9px] ml-1">⇅</span>;
        return sortDir === 'asc' ? <FiChevronUp size={11} className="inline ml-0.5 text-blue-600" /> : <FiChevronDown size={11} className="inline ml-0.5 text-blue-600" />;
    };

    const getLinkedDisplay = (u: PortalUser) => {
        if (u.user_type === 'principal') return { main: 'School Principal', sub: 'Executive Admin Access' };
        if (u.user_type === 'bursar') return { main: 'School Bursar', sub: 'Finance & Stores Access' };
        if (u.user_type === 'teacher') {
            return u.school_teachers
                ? {
                      main: `${u.school_teachers.last_name}, ${u.school_teachers.first_name}`,
                      sub: u.school_teachers.tsc_number ? `TSC ${u.school_teachers.tsc_number}` : `Teacher #${u.school_teachers.id}`,
                  }
                : { main: 'Unlinked Teacher', sub: 'Edit to attach profile' };
        }
        return u.school_students
            ? {
                  main: `${u.school_students.last_name}, ${u.school_students.first_name}`,
                  sub: `Adm ${u.school_students.admission_number}`,
              }
            : { main: 'Unlinked Student', sub: 'Edit to attach student' };
    };

    return (
        <div className="space-y-2.5">
            {/* ── SMART FILTER & COMMAND TOOLBAR ── */}
            <div className="bg-gradient-to-r from-white via-sky-50/45 to-indigo-50/40 border border-blue-200/75 rounded-2xl p-3 shadow-2xs space-y-2.5">
                <div className="flex flex-wrap items-center gap-2">
                    <div className="relative flex-1 min-w-[210px]">
                        <FiSearch size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                        <input
                            value={search}
                            onChange={(e) => onSearchChange(e.target.value)}
                            placeholder="Search username, full name, phone, email, admission or TSC no..."
                            className="w-full pl-9 pr-8 py-2 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 placeholder:text-slate-400 focus:border-blue-500 outline-none shadow-2xs"
                        />
                        {search && (
                            <button type="button" onClick={() => onSearchChange('')} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer">
                                <FiX size={13} />
                            </button>
                        )}
                    </div>

                    {/* Portal Role Pills */}
                    <div className="flex flex-wrap items-center gap-1">
                        {(['all', 'parent', 'student', 'teacher', 'bursar', 'principal'] as const).map((r) => {
                            const active = filterRole === r;
                            return (
                                <button
                                    key={r}
                                    type="button"
                                    onClick={() => onFilterRoleChange(r)}
                                    className={`px-2.5 py-1.5 rounded-xl text-[11px] font-extrabold border transition-all cursor-pointer ${
                                        active
                                            ? 'bg-gradient-to-r from-blue-700 to-indigo-700 text-white border-blue-800 shadow-xs'
                                            : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                                    }`}
                                >
                                    {r === 'all' ? 'All Roles' : PORTAL_ROLE_CONFIG[r].badge}
                                </button>
                            );
                        })}
                    </div>

                    {/* Grid / Cards View Toggle */}
                    <div className="inline-flex rounded-xl bg-slate-100 p-0.5 border border-slate-200">
                        <button
                            type="button"
                            onClick={() => onViewModeChange('table')}
                            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${
                                viewMode === 'table' ? 'bg-white text-blue-700 shadow-2xs' : 'text-slate-500'
                            }`}
                        >
                            <FiList size={12} /> Grid
                        </button>
                        <button
                            type="button"
                            onClick={() => onViewModeChange('cards')}
                            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${
                                viewMode === 'cards' ? 'bg-white text-blue-700 shadow-2xs' : 'text-slate-500'
                            }`}
                        >
                            <FiGrid size={12} /> Cards
                        </button>
                    </div>
                </div>

                {/* Secondary Filters + Page Size + Columns Menu */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200/70">
                    <div className="flex flex-wrap items-center gap-2">
                        <select
                            value={filterStatus}
                            onChange={(e) => onFilterStatusChange(e.target.value as any)}
                            className="px-2.5 py-1.5 bg-white border border-slate-200 rounded-xl text-[11px] font-bold text-slate-700 outline-none"
                        >
                            <option value="all">Access: All</option>
                            <option value="active">Active Accounts Only</option>
                            <option value="inactive">Disabled / Off Only</option>
                        </select>

                        <select
                            value={filterLoginState}
                            onChange={(e) => onFilterLoginStateChange(e.target.value as any)}
                            className="px-2.5 py-1.5 bg-white border border-slate-200 rounded-xl text-[11px] font-bold text-slate-700 outline-none"
                        >
                            <option value="all">Login Adoption: All</option>
                            <option value="logged_in">Has Signed In</option>
                            <option value="never">Never Logged In Yet</option>
                        </select>

                        <select
                            value={perPage}
                            onChange={(e) => onPerPageChange(Number(e.target.value))}
                            className="px-2.5 py-1.5 bg-white border border-slate-200 rounded-xl text-[11px] font-bold text-slate-700 outline-none"
                        >
                            <option value={15}>15 / page</option>
                            <option value={25}>25 / page</option>
                            <option value={50}>50 / page</option>
                            <option value={500}>Show All ({totalUsers})</option>
                        </select>
                    </div>

                    <div className="flex items-center gap-2">
                        <div className="relative" ref={colRef}>
                            <button
                                type="button"
                                onClick={() => setColOpen((v) => !v)}
                                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-white border border-slate-200 hover:border-blue-300 text-[11px] font-bold text-slate-700 shadow-2xs cursor-pointer"
                            >
                                <FiColumns size={12} className="text-blue-600" />
                                Columns ({Object.values(visibleCols).filter(Boolean).length}/{Object.keys(visibleCols).length})
                            </button>
                            {colOpen && (
                                <div className="absolute right-0 top-full mt-1.5 w-60 bg-white rounded-2xl shadow-2xl border border-slate-200 p-2.5 z-50">
                                    <div className="flex items-center justify-between pb-1.5 mb-1.5 border-b border-slate-100">
                                        <span className="text-[10px] font-black uppercase tracking-wider text-slate-500">Show / Hide Columns</span>
                                        <button type="button" onClick={onResetCols} className="text-[10px] font-bold text-blue-600 hover:underline cursor-pointer">
                                            Reset
                                        </button>
                                    </div>
                                    <div className="space-y-1">
                                        {(Object.keys(PORTAL_COL_LABELS) as PortalColumnKey[]).map((key) => (
                                            <label key={key} className="flex items-center gap-2 px-2 py-1 rounded-lg hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer">
                                                <input type="checkbox" checked={visibleCols[key]} onChange={() => onToggleCol(key)} className="rounded text-blue-600" />
                                                {PORTAL_COL_LABELS[key]}
                                            </label>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>

                        <span className="px-2.5 py-1 rounded-full bg-blue-50 border border-blue-200 text-[11px] font-extrabold text-blue-800">
                            {filteredUsers.length} of {totalUsers} accounts
                        </span>
                    </div>
                </div>
            </div>

            {/* ── MULTI-SELECT BULK OPERATIONS BAR ── */}
            {selectedIds.size > 0 && (
                <div className="bg-gradient-to-r from-[#071e4e] via-[#1d4ed8] to-[#047857] text-white rounded-2xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 shadow-lg">
                    <div className="flex items-center gap-2.5">
                        <span className="px-2.5 py-0.5 rounded-full bg-white/20 text-xs font-black">{selectedIds.size} Selected</span>
                        <button type="button" onClick={onClearSelection} className="text-[11px] font-bold text-emerald-200 hover:text-white underline cursor-pointer">
                            Clear
                        </button>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                        <button type="button" onClick={onBulkActivate} className="px-2.5 py-1 rounded-lg bg-emerald-500/30 hover:bg-emerald-500/45 border border-emerald-300/40 text-[11px] font-bold cursor-pointer">
                            <FiUnlock size={11} className="inline mr-1" /> Activate All
                        </button>
                        <button type="button" onClick={onBulkDisable} className="px-2.5 py-1 rounded-lg bg-amber-500/30 hover:bg-amber-500/45 border border-amber-300/40 text-[11px] font-bold cursor-pointer">
                            <FiLock size={11} className="inline mr-1" /> Suspend All
                        </button>
                        <button type="button" onClick={onBulkNotify} className="px-2.5 py-1 rounded-lg bg-blue-400/30 hover:bg-blue-400/45 border border-blue-200/40 text-[11px] font-bold cursor-pointer">
                            <FiBell size={11} className="inline mr-1" /> Notify Selected
                        </button>
                        <button type="button" onClick={onBulkExportExcel} className="px-2.5 py-1 rounded-lg bg-white/15 hover:bg-white/25 border border-white/25 text-[11px] font-bold cursor-pointer">
                            <FiDownload size={11} className="inline mr-1" /> Export Excel
                        </button>
                        <button type="button" onClick={onBulkDelete} className="px-2.5 py-1 rounded-lg bg-rose-500/35 hover:bg-rose-500/55 border border-rose-300/40 text-[11px] font-bold cursor-pointer">
                            <FiTrash2 size={11} className="inline mr-1" /> Delete
                        </button>
                    </div>
                </div>
            )}

            {/* ── DATAGRID TABLE OR CARDS VIEW ── */}
            {loading ? (
                <div className="bg-white border border-blue-100 rounded-2xl p-16 text-center shadow-2xs">
                    <div className="w-12 h-12 rounded-full border-4 border-blue-100 border-t-blue-600 animate-spin mx-auto mb-3" />
                    <p className="text-sm font-black text-slate-800">Syncing Portal Accounts &amp; Notifications...</p>
                </div>
            ) : pagedUsers.length === 0 ? (
                <div className="bg-white border border-slate-200 rounded-2xl p-14 text-center shadow-2xs">
                    <FiUsers size={40} className="mx-auto text-slate-300 mb-3" />
                    <p className="text-sm font-black text-slate-700">No Portal Users Found</p>
                    <p className="text-xs text-slate-400 mt-1">Adjust your search, role, status, or adoption filter.</p>
                </div>
            ) : viewMode === 'cards' ? (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                    {pagedUsers.map((u) => {
                        const roleCfg = PORTAL_ROLE_CONFIG[u.user_type] || PORTAL_ROLE_CONFIG.parent;
                        const linked = getLinkedDisplay(u);
                        const selected = selectedIds.has(u.id);
                        const unread = unreadByUserId[u.id] || 0;
                        const wa = formatKenyanWA(u.phone);

                        return (
                            <div
                                key={u.id}
                                className={`rounded-2xl p-3.5 border transition-all hover:shadow-md ${
                                    selected ? 'border-blue-500 ring-2 ring-blue-200 bg-blue-50/40' : 'border-blue-100 bg-gradient-to-br from-white via-[#f8fbff] to-[#eef5ff]'
                                }`}
                            >
                                <div className="flex items-start justify-between gap-2">
                                    <div className="flex items-center gap-2.5 min-w-0">
                                        <button type="button" onClick={() => onToggleSelect(u.id)} className="text-slate-400 hover:text-blue-600 cursor-pointer shrink-0">
                                            {selected ? <FiCheckSquare size={16} className="text-blue-600" /> : <FiSquare size={16} />}
                                        </button>
                                        <div
                                            className="w-10 h-10 rounded-xl flex items-center justify-center text-white font-black text-xs shrink-0 shadow-xs"
                                            style={{ background: roleCfg.gradient }}
                                        >
                                            {u.user_type === 'principal' ? '👑' : u.user_type === 'bursar' ? '🏦' : (u.full_name || u.username).slice(0, 2).toUpperCase()}
                                        </div>
                                        <div className="min-w-0">
                                            <button type="button" onClick={() => onViewDossier(u)} className="text-sm font-black text-slate-900 hover:text-blue-700 truncate block text-left cursor-pointer">
                                                {u.full_name || u.username}
                                            </button>
                                            <div className="text-[11px] font-mono font-bold text-blue-700 truncate">@{u.username}</div>
                                        </div>
                                    </div>
                                    <span
                                        className="px-2 py-0.5 rounded-full text-[9.5px] font-extrabold border shrink-0"
                                        style={{ background: roleCfg.bg, color: roleCfg.color, borderColor: roleCfg.border }}
                                    >
                                        {roleCfg.badge}
                                    </span>
                                </div>

                                <div className="my-2.5 bg-white/85 border border-blue-100 rounded-xl p-2.5 text-xs">
                                    <div className="text-[9.5px] font-extrabold uppercase text-slate-400">Linked Profile</div>
                                    <div className="font-bold text-slate-800 truncate">{linked.main}</div>
                                    <div className="text-[10.5px] text-slate-500">{linked.sub}</div>
                                </div>

                                <div className="flex items-center justify-between text-[11px] text-slate-600 mb-2.5">
                                    <span>Logins: <b className="text-slate-900">{u.login_count || 0}</b> · {formatRelativeDate(u.last_login)}</span>
                                    <button
                                        type="button"
                                        onClick={() => onToggleUserStatus(u)}
                                        className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold border cursor-pointer ${
                                            u.is_active ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-rose-50 text-rose-700 border-rose-200'
                                        }`}
                                    >
                                        {u.is_active ? 'Active' : 'Suspended'}
                                    </button>
                                </div>

                                <div className="flex items-center justify-between pt-2 border-t border-blue-100">
                                    <div className="flex gap-1">
                                        <button type="button" onClick={() => onViewDossier(u)} className="px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700 text-[10.5px] font-extrabold hover:bg-indigo-100 cursor-pointer">
                                            360° Account
                                        </button>
                                        <button type="button" onClick={() => onQuickResetPassword(u)} className="px-2 py-1 rounded-lg bg-amber-50 text-amber-800 text-[10.5px] font-bold hover:bg-amber-100 cursor-pointer">
                                            Reset PW
                                        </button>
                                    </div>
                                    <div className="flex gap-1">
                                        {wa && (
                                            <a href={`https://wa.me/${wa}`} target="_blank" rel="noreferrer" className="w-7 h-7 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center">
                                                <FiMessageCircle size={12} />
                                            </a>
                                        )}
                                        <button type="button" onClick={() => onEditUser(u)} className="w-7 h-7 rounded-lg bg-blue-50 text-blue-700 flex items-center justify-center cursor-pointer">
                                            <FiEdit2 size={12} />
                                        </button>
                                        <button type="button" onClick={() => onDeleteUser(u)} className="w-7 h-7 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center cursor-pointer">
                                            <FiTrash2 size={12} />
                                        </button>
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            ) : (
                <div className="bg-white border border-blue-200/80 rounded-2xl shadow-[0_6px_24px_-8px_rgba(15,41,74,0.12)] overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full border-collapse">
                            <thead>
                                <tr className="bg-gradient-to-r from-[#eff5ff] via-[#f4f8ff] to-[#ecfdf5] border-b-2 border-blue-200/80">
                                    <th className="py-3 px-3 w-9 text-center">
                                        <button type="button" onClick={onSelectPage} className="text-slate-500 hover:text-blue-700 cursor-pointer" title="Select all on page">
                                            {pageAllSelected ? <FiCheckSquare size={15} className="text-blue-700" /> : <FiSquare size={15} />}
                                        </button>
                                    </th>
                                    <th className="py-3 px-2 text-center text-[10px] font-black uppercase tracking-wider text-slate-500 w-10">#</th>
                                    <th onClick={() => onSortChange('name')} className="py-3 px-3 text-left text-[10px] font-black uppercase tracking-wider text-slate-600 cursor-pointer select-none whitespace-nowrap hover:text-blue-700">
                                        Account Holder <SortMark field="name" />
                                    </th>
                                    {visibleCols.username && (
                                        <th onClick={() => onSortChange('username')} className="py-3 px-3 text-left text-[10px] font-black uppercase tracking-wider text-slate-600 cursor-pointer select-none whitespace-nowrap hover:text-blue-700">
                                            Username <SortMark field="username" />
                                        </th>
                                    )}
                                    {visibleCols.type && (
                                        <th onClick={() => onSortChange('type')} className="py-3 px-3 text-left text-[10px] font-black uppercase tracking-wider text-slate-600 cursor-pointer select-none whitespace-nowrap hover:text-blue-700">
                                            Role <SortMark field="type" />
                                        </th>
                                    )}
                                    {visibleCols.linked_entity && (
                                        <th className="py-3 px-3 text-left text-[10px] font-black uppercase tracking-wider text-slate-600 whitespace-nowrap">
                                            Linked Profile
                                        </th>
                                    )}
                                    {visibleCols.contact && (
                                        <th className="py-3 px-3 text-left text-[10px] font-black uppercase tracking-wider text-slate-600 whitespace-nowrap">
                                            Contact Details
                                        </th>
                                    )}
                                    {visibleCols.engagement && (
                                        <th onClick={() => onSortChange('logins')} className="py-3 px-3 text-center text-[10px] font-black uppercase tracking-wider text-slate-600 cursor-pointer select-none whitespace-nowrap hover:text-blue-700">
                                            Hits &amp; Alerts <SortMark field="logins" />
                                        </th>
                                    )}
                                    {visibleCols.last_login && (
                                        <th onClick={() => onSortChange('last_login')} className="py-3 px-3 text-left text-[10px] font-black uppercase tracking-wider text-slate-600 cursor-pointer select-none whitespace-nowrap hover:text-blue-700">
                                            Last Login <SortMark field="last_login" />
                                        </th>
                                    )}
                                    {visibleCols.status && (
                                        <th onClick={() => onSortChange('status')} className="py-3 px-3 text-center text-[10px] font-black uppercase tracking-wider text-slate-600 cursor-pointer select-none whitespace-nowrap hover:text-blue-700">
                                            Access <SortMark field="status" />
                                        </th>
                                    )}
                                    <th className="py-3 px-3 text-right text-[10px] font-black uppercase tracking-wider text-slate-600 whitespace-nowrap">
                                        Quick Actions
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {pagedUsers.map((u, idx) => {
                                    const roleCfg = PORTAL_ROLE_CONFIG[u.user_type] || PORTAL_ROLE_CONFIG.parent;
                                    const linked = getLinkedDisplay(u);
                                    const selected = selectedIds.has(u.id);
                                    const unread = unreadByUserId[u.id] || 0;
                                    const wa = formatKenyanWA(u.phone);

                                    return (
                                        <tr
                                            key={u.id}
                                            className={`transition-colors ${
                                                selected ? 'bg-blue-50/90' : idx % 2 === 0 ? 'bg-white hover:bg-[#f5f9ff]' : 'bg-[#f8fbff]/65 hover:bg-[#eff6ff]'
                                            }`}
                                        >
                                            <td className="py-2.5 px-3 text-center">
                                                <button type="button" onClick={() => onToggleSelect(u.id)} className="text-slate-400 hover:text-blue-700 cursor-pointer">
                                                    {selected ? <FiCheckSquare size={15} className="text-blue-700" /> : <FiSquare size={15} />}
                                                </button>
                                            </td>
                                            <td className="py-2.5 px-2 text-center text-[11px] font-extrabold text-slate-400">
                                                {(page - 1) * perPage + idx + 1}
                                            </td>

                                            {/* Account Holder */}
                                            <td className="py-2.5 px-3">
                                                <div className="flex items-center gap-2.5">
                                                    <div
                                                        className="w-9 h-9 rounded-xl flex items-center justify-center text-white text-xs font-black shrink-0 shadow-xs"
                                                        style={{ background: roleCfg.gradient }}
                                                    >
                                                        {u.user_type === 'principal' ? '👑' : u.user_type === 'bursar' ? '🏦' : (u.full_name || u.username).slice(0, 2).toUpperCase()}
                                                    </div>
                                                    <div className="min-w-0">
                                                        <button
                                                            type="button"
                                                            onClick={() => onViewDossier(u)}
                                                            className="text-xs font-black text-slate-900 hover:text-blue-700 text-left block truncate max-w-[180px] cursor-pointer"
                                                        >
                                                            {u.full_name || u.username}
                                                        </button>
                                                        <div className="text-[10px] font-medium text-slate-400 truncate max-w-[180px]">
                                                            ID #{u.id} · {roleCfg.apkPortal.split('(')[0].trim()}
                                                        </div>
                                                    </div>
                                                </div>
                                            </td>

                                            {/* Username */}
                                            {visibleCols.username && (
                                                <td className="py-2.5 px-3 whitespace-nowrap">
                                                    <span className="px-2 py-0.5 rounded-lg bg-slate-100 border border-slate-200 font-mono text-[11px] font-bold text-slate-800">
                                                        @{u.username}
                                                    </span>
                                                    {u.created_at && (
                                                        <div className="text-[9.5px] text-slate-400 mt-0.5">
                                                            Added {new Date(u.created_at).toLocaleDateString('en-KE')}
                                                        </div>
                                                    )}
                                                </td>
                                            )}

                                            {/* Role */}
                                            {visibleCols.type && (
                                                <td className="py-2.5 px-3 whitespace-nowrap">
                                                    <span
                                                        className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10.5px] font-extrabold border"
                                                        style={{ background: roleCfg.bg, color: roleCfg.color, borderColor: roleCfg.border }}
                                                    >
                                                        {roleCfg.badge}
                                                    </span>
                                                </td>
                                            )}

                                            {/* Linked Student / Teacher */}
                                            {visibleCols.linked_entity && (
                                                <td className="py-2.5 px-3">
                                                    <div className="text-xs font-bold text-slate-800 truncate max-w-[185px]">{linked.main}</div>
                                                    <div className="text-[10px] font-semibold text-slate-500 truncate max-w-[185px]">{linked.sub}</div>
                                                </td>
                                            )}

                                            {/* Contact */}
                                            {visibleCols.contact && (
                                                <td className="py-2.5 px-3">
                                                    {u.phone ? (
                                                        <div className="flex items-center gap-1 text-[11px] font-bold text-slate-700 whitespace-nowrap">
                                                            <FiPhone size={10} className="text-emerald-600" /> {u.phone}
                                                        </div>
                                                    ) : (
                                                        <span className="text-[10px] text-slate-400">No phone</span>
                                                    )}
                                                    {u.email && (
                                                        <div className="flex items-center gap-1 text-[10px] text-slate-500 truncate max-w-[165px]">
                                                            <FiMail size={10} className="text-slate-400 shrink-0" />
                                                            <span className="truncate">{u.email}</span>
                                                        </div>
                                                    )}
                                                </td>
                                            )}

                                            {/* Login Hits & Unread Alerts */}
                                            {visibleCols.engagement && (
                                                <td className="py-2.5 px-3 text-center whitespace-nowrap">
                                                    <div className="inline-flex items-center gap-1.5">
                                                        <span className="px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 text-[10px] font-black">
                                                            {u.login_count || 0} logins
                                                        </span>
                                                        {unread > 0 && (
                                                            <span className="px-1.5 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[9.5px] font-black">
                                                                {unread} 🔔
                                                            </span>
                                                        )}
                                                    </div>
                                                </td>
                                            )}

                                            {/* Last Login */}
                                            {visibleCols.last_login && (
                                                <td className="py-2.5 px-3 whitespace-nowrap">
                                                    <div className={`text-[11px] font-bold ${u.last_login ? 'text-slate-800' : 'text-slate-400'}`}>
                                                        {formatRelativeDate(u.last_login)}
                                                    </div>
                                                    {u.last_login && (
                                                        <div className="text-[9.5px] text-slate-400">
                                                            {new Date(u.last_login).toLocaleTimeString('en-KE', { hour: '2-digit', minute: '2-digit' })}
                                                        </div>
                                                    )}
                                                </td>
                                            )}

                                            {/* Status 1-Click Toggle */}
                                            {visibleCols.status && (
                                                <td className="py-2.5 px-3 text-center whitespace-nowrap">
                                                    <button
                                                        type="button"
                                                        onClick={() => onToggleUserStatus(u)}
                                                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold border cursor-pointer transition-all ${
                                                            u.is_active
                                                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                                                                : 'bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100'
                                                        }`}
                                                        title="Click to enable or suspend portal access"
                                                    >
                                                        {u.is_active ? <><FiCheck size={10} /> Active</> : <><FiX size={10} /> Disabled</>}
                                                    </button>
                                                </td>
                                            )}

                                            {/* Row Quick Actions */}
                                            <td className="py-2.5 px-3 text-right whitespace-nowrap">
                                                <div className="inline-flex items-center gap-1">
                                                    <button
                                                        type="button"
                                                        onClick={() => onViewDossier(u)}
                                                        title="Open 360° Portal Account Dossier (Children Links, Logs, Password Reset)"
                                                        className="w-7 h-7 rounded-lg bg-indigo-50 text-indigo-700 hover:bg-indigo-100 flex items-center justify-center cursor-pointer"
                                                    >
                                                        <FiEye size={13} />
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => onEditUser(u)}
                                                        title="Edit User & Credentials"
                                                        className="w-7 h-7 rounded-lg bg-purple-50 text-purple-700 hover:bg-purple-100 flex items-center justify-center cursor-pointer"
                                                    >
                                                        <FiEdit2 size={13} />
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => onQuickResetPassword(u)}
                                                        title="Reset Password & Copy New Credentials"
                                                        className="w-7 h-7 rounded-lg bg-amber-50 text-amber-700 hover:bg-amber-100 flex items-center justify-center cursor-pointer"
                                                    >
                                                        <FiKey size={13} />
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => onNotifyUser(u)}
                                                        title="Send Direct Portal Notification"
                                                        className="w-7 h-7 rounded-lg bg-cyan-50 text-cyan-700 hover:bg-cyan-100 flex items-center justify-center cursor-pointer"
                                                    >
                                                        <FiBell size={13} />
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => onPrintSinglePass(u)}
                                                        title="Print Access Card"
                                                        className="w-7 h-7 rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100 flex items-center justify-center cursor-pointer"
                                                    >
                                                        <FiPrinter size={13} />
                                                    </button>
                                                    {wa && (
                                                        <a
                                                            href={`https://wa.me/${wa}`}
                                                            target="_blank"
                                                            rel="noreferrer"
                                                            title="Open WhatsApp Chat"
                                                            className="w-7 h-7 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 flex items-center justify-center"
                                                        >
                                                            <FiMessageCircle size={13} />
                                                        </a>
                                                    )}
                                                    <button
                                                        type="button"
                                                        onClick={() => onDeleteUser(u)}
                                                        title="Delete Portal Account"
                                                        className="w-7 h-7 rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-100 flex items-center justify-center cursor-pointer"
                                                    >
                                                        <FiTrash2 size={13} />
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {/* ── PREMIUM NUMBERED PAGINATION BAR ── */}
            {filteredUsers.length > 0 && (
                <div className="bg-white border border-blue-100 rounded-2xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 shadow-2xs">
                    <span className="text-xs font-bold text-slate-600">
                        Showing <span className="font-black text-slate-900">{startItem}</span>–
                        <span className="font-black text-slate-900">{endItem}</span> of{' '}
                        <span className="font-black text-blue-700">{filteredUsers.length}</span> portal accounts
                    </span>

                    {totalPages > 1 && (
                        <div className="flex items-center gap-1">
                            <button
                                type="button"
                                onClick={() => onPageChange(Math.max(1, page - 1))}
                                disabled={page === 1}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 bg-white text-xs font-bold text-slate-600 disabled:opacity-40 hover:bg-slate-50 cursor-pointer"
                            >
                                <FiChevronLeft size={13} /> Prev
                            </button>

                            {Array.from({ length: totalPages }, (_, i) => i + 1)
                                .filter((n) => n === 1 || n === totalPages || Math.abs(n - page) <= 2)
                                .map((n, idx, arr) => {
                                    const prev = arr[idx - 1];
                                    return (
                                        <React.Fragment key={n}>
                                            {prev && n - prev > 1 && <span className="px-1 text-xs text-slate-400">…</span>}
                                            <button
                                                type="button"
                                                onClick={() => onPageChange(n)}
                                                className={`w-7 h-7 rounded-lg text-xs font-black transition-all cursor-pointer ${
                                                    n === page
                                                        ? 'bg-gradient-to-r from-blue-700 to-indigo-700 text-white shadow-xs'
                                                        : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                                                }`}
                                            >
                                                {n}
                                            </button>
                                        </React.Fragment>
                                    );
                                })}

                            <button
                                type="button"
                                onClick={() => onPageChange(Math.min(totalPages, page + 1))}
                                disabled={page === totalPages}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 bg-white text-xs font-bold text-slate-600 disabled:opacity-40 hover:bg-slate-50 cursor-pointer"
                            >
                                Next <FiChevronRight size={13} />
                            </button>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}
