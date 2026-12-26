'use client';

import React, { useState, useRef, useEffect } from 'react';
import {
    FiSearch,
    FiSliders,
    FiEye,
    FiEdit2,
    FiTrash2,
    FiPhone,
    FiMail,
    FiPrinter,
    FiCheckSquare,
    FiSquare,
    FiChevronLeft,
    FiChevronRight,
    FiChevronUp,
    FiChevronDown,
    FiGrid,
    FiList,
    FiClock,
    FiCalendar,
    FiCheckCircle,
    FiMessageCircle,
    FiDollarSign,
    FiDownload,
    FiUsers,
    FiX,
    FiAlertCircle,
    FiColumns,
} from 'react-icons/fi';
import {
    StaffMember,
    StaffType,
    StaffHRContextData,
    ColumnKey,
    COLUMN_LABELS,
    SortField,
    SortDir,
    TYPE_CONFIG,
    STATUS_OPTIONS,
    fmtKES,
    calcKenyaPayrollEstimate,
    evaluateCompliance,
    getStaffHireDate,
    calcTenureLabel,
    staffKey,
} from './staff-types';

const AVATAR_PALETTE = ['#4f46e5', '#0284c7', '#059669', '#d97706', '#db2777', '#7c3aed', '#0d9488'];
const avatarColor = (name: string) => AVATAR_PALETTE[(name.charCodeAt(0) || 65) % AVATAR_PALETTE.length];

export default function UltraStaffDatagrid({
    loading,
    filteredStaff,
    paginatedStaff,
    totalRecords,
    hrContext,
    search,
    onSearchChange,
    filterType,
    onFilterTypeChange,
    filterStatus,
    onFilterStatusChange,
    filterDept,
    onFilterDeptChange,
    filterCompliance,
    onFilterComplianceChange,
    departmentsList,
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
    selectedKeys,
    onToggleSelect,
    onSelectPage,
    onClearSelection,
    onBulkStatus,
    onBulkOpenModal,
    onBulkExportExcel,
    onBulkDelete,
    onViewStaff,
    onEditStaff,
    onDeleteStaff,
    onQuickAttendance,
    onQuickToggleStatus,
    onQuickLeave,
    onPrintSingle,
}: {
    loading: boolean;
    filteredStaff: StaffMember[];
    paginatedStaff: StaffMember[];
    totalRecords: number;
    hrContext: StaffHRContextData;
    search: string;
    onSearchChange: (q: string) => void;
    filterType: 'all' | StaffType;
    onFilterTypeChange: (t: 'all' | StaffType) => void;
    filterStatus: string;
    onFilterStatusChange: (s: string) => void;
    filterDept: string;
    onFilterDeptChange: (d: string) => void;
    filterCompliance: 'all' | 'complete' | 'incomplete';
    onFilterComplianceChange: (c: 'all' | 'complete' | 'incomplete') => void;
    departmentsList: string[];
    sortField: SortField;
    sortDir: SortDir;
    onSortChange: (f: SortField) => void;
    visibleCols: Record<ColumnKey, boolean>;
    onToggleCol: (col: ColumnKey) => void;
    onResetCols: () => void;
    viewMode: 'table' | 'cards';
    onViewModeChange: (v: 'table' | 'cards') => void;
    page: number;
    perPage: number;
    totalPages: number;
    onPageChange: (p: number) => void;
    onPerPageChange: (n: number) => void;
    selectedKeys: Set<string>;
    onToggleSelect: (k: string) => void;
    onSelectPage: () => void;
    onClearSelection: () => void;
    onBulkStatus: (status: string) => void;
    onBulkOpenModal: () => void;
    onBulkExportExcel: () => void;
    onBulkDelete: () => void;
    onViewStaff: (s: StaffMember) => void;
    onEditStaff: (s: StaffMember) => void;
    onDeleteStaff: (s: StaffMember) => void;
    onQuickAttendance: (s: StaffMember, status: 'Present' | 'Late' | 'Absent') => void;
    onQuickToggleStatus: (s: StaffMember, status: string) => void;
    onQuickLeave: (s: StaffMember) => void;
    onPrintSingle: (s: StaffMember) => void;
}) {
    const [showColMenu, setShowColMenu] = useState(false);
    const colMenuRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const handleOutside = (e: MouseEvent) => {
            if (colMenuRef.current && !colMenuRef.current.contains(e.target as Node)) {
                setShowColMenu(false);
            }
        };
        document.addEventListener('mousedown', handleOutside);
        return () => document.removeEventListener('mousedown', handleOutside);
    }, []);

    const pageAllSelected =
        paginatedStaff.length > 0 && paginatedStaff.every((s) => selectedKeys.has(staffKey(s)));

    const SortIcon = ({ field }: { field: SortField }) => {
        if (sortField !== field) return <span className="opacity-30 text-[9px] ml-1">⇅</span>;
        return sortDir === 'asc' ? <FiChevronUp size={11} className="inline ml-0.5 text-blue-600" /> : <FiChevronDown size={11} className="inline ml-0.5 text-blue-600" />;
    };

    const startItem = filteredStaff.length === 0 ? 0 : (page - 1) * perPage + 1;
    const endItem = Math.min(page * perPage, filteredStaff.length);

    return (
        <div className="space-y-2.5">
            {/* ── SMART COMMAND & FILTER BAR ── */}
            <div className="bg-gradient-to-r from-white via-sky-50/45 to-indigo-50/40 border border-blue-200/75 rounded-2xl p-3 shadow-2xs space-y-2.5">
                <div className="flex flex-wrap items-center gap-2">
                    {/* Search */}
                    <div className="relative flex-1 min-w-[210px]">
                        <FiSearch size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                        <input
                            value={search}
                            onChange={(e) => onSearchChange(e.target.value)}
                            placeholder="Search name, TSC no, staff no, ID, phone, dept..."
                            className="w-full pl-9 pr-8 py-2 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 placeholder:text-slate-400 focus:border-blue-500 outline-none shadow-2xs"
                        />
                        {search && (
                            <button
                                type="button"
                                onClick={() => onSearchChange('')}
                                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                            >
                                <FiX size={13} />
                            </button>
                        )}
                    </div>

                    {/* Staff Category Pills */}
                    <div className="flex flex-wrap items-center gap-1">
                        {(['all', 'teacher', 'support', 'subordinate'] as const).map((t) => {
                            const active = filterType === t;
                            const label =
                                t === 'all'
                                    ? 'All Staff'
                                    : t === 'teacher'
                                      ? 'TSC Teachers'
                                      : t === 'support'
                                        ? 'Support Teachers'
                                        : 'Support Staff';
                            return (
                                <button
                                    key={t}
                                    type="button"
                                    onClick={() => onFilterTypeChange(t)}
                                    className={`px-3 py-1.5 rounded-xl text-[11px] font-extrabold border transition-all cursor-pointer ${
                                        active
                                            ? 'bg-gradient-to-r from-blue-700 to-indigo-700 text-white border-blue-800 shadow-xs'
                                            : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                                    }`}
                                >
                                    {label}
                                </button>
                            );
                        })}
                    </div>

                    {/* View Mode Switcher */}
                    <div className="inline-flex rounded-xl bg-slate-100 p-0.5 border border-slate-200">
                        <button
                            type="button"
                            onClick={() => onViewModeChange('table')}
                            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                                viewMode === 'table' ? 'bg-white text-blue-700 shadow-2xs' : 'text-slate-500 hover:text-slate-800'
                            }`}
                        >
                            <FiList size={12} /> Grid
                        </button>
                        <button
                            type="button"
                            onClick={() => onViewModeChange('cards')}
                            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                                viewMode === 'cards' ? 'bg-white text-blue-700 shadow-2xs' : 'text-slate-500 hover:text-slate-800'
                            }`}
                        >
                            <FiGrid size={12} /> Cards
                        </button>
                    </div>
                </div>

                {/* Secondary Filters Row + Show/Hide Columns */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200/70">
                    <div className="flex flex-wrap items-center gap-2">
                        <select
                            value={filterDept}
                            onChange={(e) => onFilterDeptChange(e.target.value)}
                            className="px-2.5 py-1.5 bg-white border border-slate-200 rounded-xl text-[11px] font-bold text-slate-700 outline-none"
                        >
                            <option value="all">All Departments</option>
                            {departmentsList.map((d) => (
                                <option key={d} value={d}>
                                    Dept: {d}
                                </option>
                            ))}
                        </select>

                        <select
                            value={filterStatus}
                            onChange={(e) => onFilterStatusChange(e.target.value)}
                            className="px-2.5 py-1.5 bg-white border border-slate-200 rounded-xl text-[11px] font-bold text-slate-700 outline-none"
                        >
                            <option value="all">All Statuses</option>
                            {STATUS_OPTIONS.map((st) => (
                                <option key={st} value={st}>
                                    {st}
                                </option>
                            ))}
                        </select>

                        <select
                            value={filterCompliance}
                            onChange={(e) => onFilterComplianceChange(e.target.value as any)}
                            className="px-2.5 py-1.5 bg-white border border-slate-200 rounded-xl text-[11px] font-bold text-slate-700 outline-none"
                        >
                            <option value="all">KRA / Bank: All</option>
                            <option value="complete">100% Compliant Only</option>
                            <option value="incomplete">Missing KRA / Bank / ID</option>
                        </select>

                        {/* Page Size Selector */}
                        <select
                            value={perPage}
                            onChange={(e) => onPerPageChange(Number(e.target.value))}
                            className="px-2.5 py-1.5 bg-white border border-slate-200 rounded-xl text-[11px] font-bold text-slate-700 outline-none"
                        >
                            <option value={15}>15 / page</option>
                            <option value={25}>25 / page</option>
                            <option value={50}>50 / page</option>
                            <option value={500}>Show All ({totalRecords})</option>
                        </select>
                    </div>

                    <div className="flex items-center gap-2">
                        {/* Column Visibility Switcher */}
                        <div className="relative" ref={colMenuRef}>
                            <button
                                type="button"
                                onClick={() => setShowColMenu((v) => !v)}
                                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-white border border-slate-200 hover:border-blue-300 text-[11px] font-bold text-slate-700 shadow-2xs cursor-pointer"
                            >
                                <FiColumns size={12} className="text-blue-600" />
                                Columns ({Object.values(visibleCols).filter(Boolean).length}/{Object.keys(visibleCols).length})
                            </button>
                            {showColMenu && (
                                <div className="absolute right-0 top-full mt-1.5 w-60 bg-white rounded-2xl shadow-2xl border border-slate-200 p-2.5 z-50">
                                    <div className="flex items-center justify-between pb-1.5 mb-1.5 border-b border-slate-100">
                                        <span className="text-[10px] font-black uppercase tracking-wider text-slate-500">
                                            Show / Hide Columns
                                        </span>
                                        <button
                                            type="button"
                                            onClick={onResetCols}
                                            className="text-[10px] font-bold text-blue-600 hover:underline cursor-pointer"
                                        >
                                            Reset
                                        </button>
                                    </div>
                                    <div className="space-y-1">
                                        {(Object.keys(COLUMN_LABELS) as ColumnKey[]).map((key) => (
                                            <label
                                                key={key}
                                                className="flex items-center gap-2 px-2 py-1 rounded-lg hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
                                            >
                                                <input
                                                    type="checkbox"
                                                    checked={visibleCols[key]}
                                                    onChange={() => onToggleCol(key)}
                                                    className="rounded border-slate-300 text-blue-600"
                                                />
                                                {COLUMN_LABELS[key]}
                                            </label>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>

                        <span className="px-2.5 py-1 rounded-full bg-blue-50 border border-blue-200 text-[11px] font-extrabold text-blue-800 whitespace-nowrap">
                            {filteredStaff.length} of {totalRecords} Staff
                        </span>
                    </div>
                </div>
            </div>

            {/* ── MULTI-SELECT BULK OPERATIONS BAR ── */}
            {selectedKeys.size > 0 && (
                <div className="bg-gradient-to-r from-[#071e4e] via-[#0f294a] to-[#047857] text-white rounded-2xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 shadow-lg">
                    <div className="flex items-center gap-2.5">
                        <span className="px-2.5 py-0.5 rounded-full bg-white/20 text-xs font-black">
                            {selectedKeys.size} Selected
                        </span>
                        <button
                            type="button"
                            onClick={onClearSelection}
                            className="text-[11px] font-bold text-emerald-200 hover:text-white underline cursor-pointer"
                        >
                            Clear
                        </button>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                        <button
                            type="button"
                            onClick={() => onBulkStatus('Active')}
                            className="px-2.5 py-1 rounded-lg bg-emerald-500/25 hover:bg-emerald-500/40 border border-emerald-300/40 text-[11px] font-bold cursor-pointer"
                        >
                            Mark Active
                        </button>
                        <button
                            type="button"
                            onClick={() => onBulkStatus('On Leave')}
                            className="px-2.5 py-1 rounded-lg bg-amber-500/25 hover:bg-amber-500/40 border border-amber-300/40 text-[11px] font-bold cursor-pointer"
                        >
                            Set On Leave
                        </button>
                        <button
                            type="button"
                            onClick={onBulkOpenModal}
                            className="px-2.5 py-1 rounded-lg bg-blue-500/30 hover:bg-blue-500/50 border border-blue-300/40 text-[11px] font-bold cursor-pointer"
                        >
                            <FiSliders size={11} className="inline mr-1" />
                            Bulk Dept / Salary Adjust
                        </button>
                        <button
                            type="button"
                            onClick={onBulkExportExcel}
                            className="px-2.5 py-1 rounded-lg bg-white/15 hover:bg-white/25 border border-white/25 text-[11px] font-bold cursor-pointer"
                        >
                            <FiDownload size={11} className="inline mr-1" />
                            Export Selected
                        </button>
                        <button
                            type="button"
                            onClick={onBulkDelete}
                            className="px-2.5 py-1 rounded-lg bg-rose-500/35 hover:bg-rose-500/55 border border-rose-300/40 text-[11px] font-bold cursor-pointer"
                        >
                            <FiTrash2 size={11} className="inline mr-1" />
                            Delete Selected
                        </button>
                    </div>
                </div>
            )}

            {/* ── DATAGRID TABLE OR 3D PROFILE CARDS VIEW ── */}
            {loading ? (
                <div className="bg-white border border-blue-100 rounded-2xl p-16 text-center shadow-2xs">
                    <div className="w-12 h-12 rounded-full border-4 border-blue-100 border-t-blue-600 animate-spin mx-auto mb-3" />
                    <p className="text-sm font-black text-slate-800">Syncing Staff Directory &amp; HR Modules...</p>
                    <p className="text-xs text-slate-500 mt-1">Loading Teachers, Payroll, Leave, Appraisals &amp; Attendance</p>
                </div>
            ) : paginatedStaff.length === 0 ? (
                <div className="bg-white border border-slate-200 rounded-2xl p-14 text-center shadow-2xs">
                    <FiUsers size={42} className="mx-auto text-slate-300 mb-3" />
                    <p className="text-sm font-black text-slate-700">No Staff Records Match Current Filters</p>
                    <p className="text-xs text-slate-400 mt-1">Adjust your search, department, category, or compliance filters.</p>
                </div>
            ) : viewMode === 'cards' ? (
                /* ══ 3D APK-STYLE PROFILE CARDS GRID ══ */
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                    {paginatedStaff.map((s) => {
                        const key = staffKey(s);
                        const cfg = TYPE_CONFIG[s._type];
                        const ac = avatarColor(s.first_name);
                        const comp = evaluateCompliance(s);
                        const est = calcKenyaPayrollEstimate(s.basic_salary);
                        const att = hrContext.todayAttendanceByKey[key];
                        const subCount = s._type === 'teacher' ? (hrContext.subjectsByTeacherId[s.id]?.length || 0) : 0;
                        const selected = selectedKeys.has(key);

                        return (
                            <div
                                key={key}
                                className={`relative rounded-2xl p-3.5 border transition-all hover:shadow-md ${
                                    selected
                                        ? 'border-blue-500 ring-2 ring-blue-200 bg-blue-50/40'
                                        : 'border-blue-100/90 bg-gradient-to-br from-white via-[#f8fbff] to-[#eef5ff]'
                                }`}
                            >
                                <div className="flex items-start justify-between gap-2.5">
                                    <div className="flex items-center gap-2.5 min-w-0">
                                        <button type="button" onClick={() => onToggleSelect(key)} className="text-slate-400 hover:text-blue-600 shrink-0 cursor-pointer">
                                            {selected ? <FiCheckSquare size={16} className="text-blue-600" /> : <FiSquare size={16} />}
                                        </button>
                                        <div
                                            className="w-11 h-11 rounded-2xl flex items-center justify-center text-white font-black text-sm shadow-sm shrink-0"
                                            style={{ background: `linear-gradient(135deg, ${ac}, #0f294a)` }}
                                        >
                                            {(s.first_name[0] || '') + (s.last_name[0] || '')}
                                        </div>
                                        <div className="min-w-0">
                                            <button
                                                type="button"
                                                onClick={() => onViewStaff(s)}
                                                className="text-sm font-black text-slate-900 hover:text-blue-700 truncate block text-left cursor-pointer"
                                            >
                                                {s.first_name} {s.last_name}
                                            </button>
                                            <div className="flex flex-wrap items-center gap-1 mt-0.5">
                                                <span
                                                    className="px-2 py-0.2 rounded-full text-[9.5px] font-extrabold border"
                                                    style={{ background: cfg.bg, color: cfg.color, borderColor: cfg.border }}
                                                >
                                                    {cfg.label}
                                                </span>
                                                <span className="text-[10px] font-bold text-slate-500 truncate">
                                                    {s.tsc_number ? `TSC ${s.tsc_number}` : s.staff_no || `#${s.id}`}
                                                </span>
                                            </div>
                                        </div>
                                    </div>
                                    <span
                                        className={`px-2 py-0.5 rounded-full text-[9.5px] font-extrabold border shrink-0 ${
                                            s.status === 'Active'
                                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                                : s.status === 'On Leave'
                                                  ? 'bg-amber-50 text-amber-800 border-amber-200'
                                                  : 'bg-rose-50 text-rose-700 border-rose-200'
                                        }`}
                                    >
                                        {s.status}
                                    </span>
                                </div>

                                <div className="grid grid-cols-3 gap-2 my-3 bg-white/85 rounded-xl p-2 border border-blue-100/80 text-center">
                                    <div>
                                        <div className="text-[9px] font-bold uppercase text-slate-400">Basic Pay</div>
                                        <div className="text-xs font-black text-indigo-700">{fmtKES(s.basic_salary)}</div>
                                    </div>
                                    <div>
                                        <div className="text-[9px] font-bold uppercase text-slate-400">Est. Net</div>
                                        <div className="text-xs font-black text-emerald-700">{fmtKES(est.netPay)}</div>
                                    </div>
                                    <div>
                                        <div className="text-[9px] font-bold uppercase text-slate-400">Compliance</div>
                                        <div className={`text-xs font-black ${comp.score >= 85 ? 'text-emerald-700' : 'text-amber-700'}`}>
                                            {comp.score}%
                                        </div>
                                    </div>
                                </div>

                                <div className="flex items-center justify-between text-[11px] text-slate-600 mb-2.5 px-0.5">
                                    <span className="truncate font-semibold">{s.department || s.designation || s.role || 'General'}</span>
                                    <span className="text-[10px] font-bold text-slate-500 shrink-0">
                                        {subCount > 0 ? `${subCount} subj` : calcTenureLabel(getStaffHireDate(s))}
                                    </span>
                                </div>

                                <div className="flex items-center justify-between gap-1 pt-2 border-t border-blue-100">
                                    <div className="flex items-center gap-1">
                                        {s.phone && (
                                            <a
                                                href={`tel:${s.phone}`}
                                                className="w-7 h-7 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center hover:bg-emerald-100"
                                                title={`Call ${s.phone}`}
                                            >
                                                <FiPhone size={12} />
                                            </a>
                                        )}
                                        <button
                                            type="button"
                                            onClick={() => onQuickAttendance(s, 'Present')}
                                            className={`px-2 py-1 rounded-lg text-[10px] font-bold cursor-pointer ${
                                                att?.status === 'Present'
                                                    ? 'bg-emerald-600 text-white'
                                                    : 'bg-slate-100 text-slate-600 hover:bg-emerald-50 hover:text-emerald-700'
                                            }`}
                                        >
                                            {att ? `✓ ${att.status}` : 'Mark Present'}
                                        </button>
                                    </div>
                                    <div className="flex items-center gap-1">
                                        <button
                                            type="button"
                                            onClick={() => onViewStaff(s)}
                                            className="px-2 py-1 rounded-lg bg-indigo-50 text-indigo-700 text-[10px] font-extrabold hover:bg-indigo-100 cursor-pointer"
                                        >
                                            360° Dossier
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => onEditStaff(s)}
                                            className="w-7 h-7 rounded-lg bg-amber-50 text-amber-700 flex items-center justify-center hover:bg-amber-100 cursor-pointer"
                                        >
                                            <FiEdit2 size={12} />
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => onDeleteStaff(s)}
                                            className="w-7 h-7 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center hover:bg-rose-100 cursor-pointer"
                                        >
                                            <FiTrash2 size={12} />
                                        </button>
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            ) : (
                /* ══ PREMIUM DATAGRID TABLE ══ */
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
                                    <th
                                        onClick={() => onSortChange('name')}
                                        className="py-3 px-3 text-left text-[10px] font-black uppercase tracking-wider text-slate-600 cursor-pointer select-none whitespace-nowrap hover:text-blue-700"
                                    >
                                        Staff Member <SortIcon field="name" />
                                    </th>
                                    {visibleCols.staff_id && (
                                        <th className="py-3 px-3 text-left text-[10px] font-black uppercase tracking-wider text-slate-600 whitespace-nowrap">
                                            ID / TSC / Qual
                                        </th>
                                    )}
                                    {visibleCols.type && (
                                        <th
                                            onClick={() => onSortChange('type')}
                                            className="py-3 px-3 text-left text-[10px] font-black uppercase tracking-wider text-slate-600 cursor-pointer select-none whitespace-nowrap hover:text-blue-700"
                                        >
                                            Category <SortIcon field="type" />
                                        </th>
                                    )}
                                    {visibleCols.department && (
                                        <th
                                            onClick={() => onSortChange('department')}
                                            className="py-3 px-3 text-left text-[10px] font-black uppercase tracking-wider text-slate-600 cursor-pointer select-none whitespace-nowrap hover:text-blue-700"
                                        >
                                            Dept / Role / Subjects <SortIcon field="department" />
                                        </th>
                                    )}
                                    {visibleCols.contact && (
                                        <th className="py-3 px-3 text-left text-[10px] font-black uppercase tracking-wider text-slate-600 whitespace-nowrap">
                                            Contact
                                        </th>
                                    )}
                                    {visibleCols.salary && (
                                        <th
                                            onClick={() => onSortChange('salary')}
                                            className="py-3 px-3 text-right text-[10px] font-black uppercase tracking-wider text-slate-600 cursor-pointer select-none whitespace-nowrap hover:text-blue-700"
                                        >
                                            Basic / Est. Net <SortIcon field="salary" />
                                        </th>
                                    )}
                                    {visibleCols.statutory && (
                                        <th
                                            onClick={() => onSortChange('compliance')}
                                            className="py-3 px-3 text-left text-[10px] font-black uppercase tracking-wider text-slate-600 cursor-pointer select-none whitespace-nowrap hover:text-blue-700"
                                        >
                                            KRA &amp; Bank <SortIcon field="compliance" />
                                        </th>
                                    )}
                                    {visibleCols.attendance && (
                                        <th className="py-3 px-3 text-left text-[10px] font-black uppercase tracking-wider text-slate-600 whitespace-nowrap">
                                            Today &amp; HR Signals
                                        </th>
                                    )}
                                    {visibleCols.tenure && (
                                        <th
                                            onClick={() => onSortChange('hire_date')}
                                            className="py-3 px-3 text-left text-[10px] font-black uppercase tracking-wider text-slate-600 cursor-pointer select-none whitespace-nowrap hover:text-blue-700"
                                        >
                                            Tenure <SortIcon field="hire_date" />
                                        </th>
                                    )}
                                    {visibleCols.status && (
                                        <th
                                            onClick={() => onSortChange('status')}
                                            className="py-3 px-3 text-center text-[10px] font-black uppercase tracking-wider text-slate-600 cursor-pointer select-none whitespace-nowrap hover:text-blue-700"
                                        >
                                            Status <SortIcon field="status" />
                                        </th>
                                    )}
                                    <th className="py-3 px-3 text-right text-[10px] font-black uppercase tracking-wider text-slate-600 whitespace-nowrap">
                                        Quick Actions
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {paginatedStaff.map((s, rowIdx) => {
                                    const key = staffKey(s);
                                    const cfg = TYPE_CONFIG[s._type];
                                    const ac = avatarColor(s.first_name);
                                    const initials = ((s.first_name[0] || '') + (s.last_name[0] || '')).toUpperCase();
                                    const est = calcKenyaPayrollEstimate(s.basic_salary);
                                    const comp = evaluateCompliance(s);
                                    const hireDate = getStaffHireDate(s);
                                    const att = hrContext.todayAttendanceByKey[key];
                                    const subjects = s._type === 'teacher' ? hrContext.subjectsByTeacherId[s.id] || s.subjects || [] : [];
                                    const leaves = s._type === 'teacher' ? hrContext.leavesByTeacherId[s.id] || [] : [];
                                    const pendingLeaves = leaves.filter((l: any) => l.status === 'Pending').length;
                                    const openDisc = s._type === 'teacher'
                                        ? (hrContext.disciplineByTeacherId[s.id] || []).filter((d: any) => d.status !== 'Resolved' && d.status !== 'Closed').length
                                        : 0;
                                    const selected = selectedKeys.has(key);
                                    const waPhone = s.phone ? s.phone.replace(/\D/g, '').replace(/^0/, '254') : '';

                                    return (
                                        <tr
                                            key={key}
                                            className={`transition-colors ${
                                                selected
                                                    ? 'bg-blue-50/90'
                                                    : rowIdx % 2 === 0
                                                      ? 'bg-white hover:bg-[#f5f9ff]'
                                                      : 'bg-[#f8fbff]/65 hover:bg-[#eff6ff]'
                                            }`}
                                        >
                                            <td className="py-2.5 px-3 text-center">
                                                <button type="button" onClick={() => onToggleSelect(key)} className="text-slate-400 hover:text-blue-700 cursor-pointer">
                                                    {selected ? <FiCheckSquare size={15} className="text-blue-700" /> : <FiSquare size={15} />}
                                                </button>
                                            </td>

                                            {/* Staff Name + Avatar */}
                                            <td className="py-2.5 px-3">
                                                <div className="flex items-center gap-2.5">
                                                    <div
                                                        className="w-9 h-9 rounded-xl flex items-center justify-center text-white text-xs font-black shrink-0 shadow-xs"
                                                        style={{ background: `linear-gradient(135deg, ${ac} 0%, #0f294a 100%)` }}
                                                    >
                                                        {initials}
                                                    </div>
                                                    <div className="min-w-0">
                                                        <button
                                                            type="button"
                                                            onClick={() => onViewStaff(s)}
                                                            className="text-xs font-black text-slate-900 hover:text-blue-700 text-left block truncate max-w-[190px] cursor-pointer"
                                                        >
                                                            {s.first_name} {s.middle_name ? s.middle_name + ' ' : ''}{s.last_name}
                                                        </button>
                                                        <div className="text-[10px] font-semibold text-slate-500 truncate max-w-[190px]">
                                                            {s.gender} {s.contract_type || s.employment_type ? `· ${s.contract_type || s.employment_type}` : ''}
                                                        </div>
                                                    </div>
                                                </div>
                                            </td>

                                            {/* Staff ID / TSC / Qual */}
                                            {visibleCols.staff_id && (
                                                <td className="py-2.5 px-3 whitespace-nowrap">
                                                    <div className="text-[11px] font-extrabold text-slate-800 font-mono">
                                                        {s.tsc_number ? `TSC: ${s.tsc_number}` : s.staff_no || `#${s.id}`}
                                                    </div>
                                                    <div className="text-[10px] text-slate-500 font-medium">
                                                        {s.id_number ? `ID ${s.id_number}` : 'No ID'}
                                                        {s.qualification ? ` · ${s.qualification}` : ''}
                                                    </div>
                                                </td>
                                            )}

                                            {/* Type */}
                                            {visibleCols.type && (
                                                <td className="py-2.5 px-3 whitespace-nowrap">
                                                    <span
                                                        className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10.5px] font-extrabold border"
                                                        style={{ background: cfg.bg, color: cfg.color, borderColor: cfg.border }}
                                                    >
                                                        {cfg.label}
                                                    </span>
                                                </td>
                                            )}

                                            {/* Dept / Role / Subjects */}
                                            {visibleCols.department && (
                                                <td className="py-2.5 px-3">
                                                    <div className="text-xs font-bold text-slate-800 truncate max-w-[180px]">
                                                        {s.department || '—'}
                                                    </div>
                                                    <div className="text-[10px] text-slate-500 truncate max-w-[180px]">
                                                        {s.designation || s.role || (subjects.length ? subjects.slice(0, 2).join(', ') : 'General')}
                                                    </div>
                                                </td>
                                            )}

                                            {/* Contact */}
                                            {visibleCols.contact && (
                                                <td className="py-2.5 px-3">
                                                    {s.phone ? (
                                                        <div className="flex items-center gap-1 text-[11px] font-bold text-slate-700 whitespace-nowrap">
                                                            <FiPhone size={10} className="text-emerald-600" />
                                                            {s.phone}
                                                        </div>
                                                    ) : (
                                                        <span className="text-[10px] text-slate-400">No phone</span>
                                                    )}
                                                    {s.email && (
                                                        <div className="flex items-center gap-1 text-[10px] text-slate-500 truncate max-w-[165px]">
                                                            <FiMail size={10} className="text-slate-400 shrink-0" />
                                                            <span className="truncate">{s.email}</span>
                                                        </div>
                                                    )}
                                                </td>
                                            )}

                                            {/* Salary + Est. Net */}
                                            {visibleCols.salary && (
                                                <td className="py-2.5 px-3 text-right whitespace-nowrap">
                                                    <div className="text-xs font-black text-indigo-700">{fmtKES(s.basic_salary)}</div>
                                                    <div className="text-[10px] font-bold text-emerald-700">
                                                        Net ~{fmtKES(est.netPay)}
                                                    </div>
                                                </td>
                                            )}

                                            {/* KRA & Bank Compliance */}
                                            {visibleCols.statutory && (
                                                <td className="py-2.5 px-3 whitespace-nowrap">
                                                    <div className="flex items-center gap-1.5">
                                                        <div className="w-12 h-1.5 rounded-full bg-slate-100 overflow-hidden border border-slate-200">
                                                            <div
                                                                className={`h-full rounded-full ${
                                                                    comp.score >= 85
                                                                        ? 'bg-emerald-500'
                                                                        : comp.score >= 60
                                                                          ? 'bg-amber-500'
                                                                          : 'bg-rose-500'
                                                                }`}
                                                                style={{ width: `${comp.score}%` }}
                                                            />
                                                        </div>
                                                        <span className="text-[10px] font-black text-slate-700">{comp.score}%</span>
                                                    </div>
                                                    <div className="text-[9.5px] font-semibold text-slate-500 mt-0.5 truncate max-w-[140px]">
                                                        {s.kra_pin ? `KRA ${s.kra_pin}` : 'KRA Missing'} · {s.bank_name || 'No Bank'}
                                                    </div>
                                                </td>
                                            )}

                                            {/* Attendance & HR Signals */}
                                            {visibleCols.attendance && (
                                                <td className="py-2.5 px-3 whitespace-nowrap">
                                                    <div className="flex flex-wrap items-center gap-1">
                                                        <button
                                                            type="button"
                                                            onClick={() => onQuickAttendance(s, att?.status === 'Present' ? 'Late' : 'Present')}
                                                            className={`px-2 py-0.5 rounded-full text-[9.5px] font-extrabold border cursor-pointer ${
                                                                att?.status === 'Present'
                                                                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                                                    : att?.status === 'Late'
                                                                      ? 'bg-amber-50 text-amber-800 border-amber-200'
                                                                      : att?.status === 'Absent'
                                                                        ? 'bg-rose-50 text-rose-700 border-rose-200'
                                                                        : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-blue-50 hover:text-blue-700'
                                                            }`}
                                                            title="Click to log Present / Late today"
                                                        >
                                                            {att ? att.status : '+ Check In'}
                                                        </button>
                                                        {pendingLeaves > 0 && (
                                                            <span className="px-1.5 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[9px] font-black">
                                                                {pendingLeaves} Leave
                                                            </span>
                                                        )}
                                                        {openDisc > 0 && (
                                                            <span className="px-1.5 py-0.5 rounded-full bg-rose-100 text-rose-800 text-[9px] font-black">
                                                                {openDisc} Case
                                                            </span>
                                                        )}
                                                    </div>
                                                </td>
                                            )}

                                            {/* Tenure */}
                                            {visibleCols.tenure && (
                                                <td className="py-2.5 px-3 whitespace-nowrap">
                                                    <div className="text-[11px] font-bold text-slate-700">{hireDate || '—'}</div>
                                                    <div className="text-[9.5px] text-slate-500 font-semibold">{calcTenureLabel(hireDate)}</div>
                                                </td>
                                            )}

                                            {/* Status Pill (1-Click Cycle Active / On Leave) */}
                                            {visibleCols.status && (
                                                <td className="py-2.5 px-3 text-center whitespace-nowrap">
                                                    <button
                                                        type="button"
                                                        onClick={() => onQuickToggleStatus(s, s.status === 'Active' ? 'On Leave' : 'Active')}
                                                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold border cursor-pointer transition-all ${
                                                            s.status === 'Active'
                                                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                                                                : s.status === 'On Leave'
                                                                  ? 'bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-100'
                                                                  : 'bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100'
                                                        }`}
                                                        title="Click to toggle Active / On Leave"
                                                    >
                                                        {s.status}
                                                    </button>
                                                </td>
                                            )}

                                            {/* Quick Actions */}
                                            <td className="py-2.5 px-3 text-right whitespace-nowrap">
                                                <div className="inline-flex items-center gap-1">
                                                    <button
                                                        type="button"
                                                        onClick={() => onViewStaff(s)}
                                                        title="Open 360° Staff Dossier (Payroll, Leave, Attendance, Subjects)"
                                                        className="w-7 h-7 rounded-lg bg-indigo-50 text-indigo-700 hover:bg-indigo-100 flex items-center justify-center cursor-pointer"
                                                    >
                                                        <FiEye size={13} />
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => onEditStaff(s)}
                                                        title="Edit Staff Record"
                                                        className="w-7 h-7 rounded-lg bg-amber-50 text-amber-700 hover:bg-amber-100 flex items-center justify-center cursor-pointer"
                                                    >
                                                        <FiEdit2 size={13} />
                                                    </button>
                                                    {s._type === 'teacher' && (
                                                        <button
                                                            type="button"
                                                            onClick={() => onQuickLeave(s)}
                                                            title="Grant Quick Leave"
                                                            className="w-7 h-7 rounded-lg bg-cyan-50 text-cyan-700 hover:bg-cyan-100 flex items-center justify-center cursor-pointer"
                                                        >
                                                            <FiCalendar size={13} />
                                                        </button>
                                                    )}
                                                    {waPhone && (
                                                        <a
                                                            href={`https://wa.me/${waPhone}`}
                                                            target="_blank"
                                                            rel="noreferrer"
                                                            title="WhatsApp Staff"
                                                            className="w-7 h-7 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 flex items-center justify-center"
                                                        >
                                                            <FiMessageCircle size={13} />
                                                        </a>
                                                    )}
                                                    <button
                                                        type="button"
                                                        onClick={() => onPrintSingle(s)}
                                                        title="Print Official Staff Dossier"
                                                        className="w-7 h-7 rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100 flex items-center justify-center cursor-pointer"
                                                    >
                                                        <FiPrinter size={13} />
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => onDeleteStaff(s)}
                                                        title="Delete Staff"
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

            {/* ── SMART NUMBERED PAGINATION BAR ── */}
            {filteredStaff.length > 0 && (
                <div className="bg-white border border-blue-100 rounded-2xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 shadow-2xs">
                    <span className="text-xs font-bold text-slate-600">
                        Showing <span className="font-black text-slate-900">{startItem}</span>–
                        <span className="font-black text-slate-900">{endItem}</span> of{' '}
                        <span className="font-black text-blue-700">{filteredStaff.length}</span> staff records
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
                                .filter((pNum) => pNum === 1 || pNum === totalPages || Math.abs(pNum - page) <= 2)
                                .map((pNum, idx, arr) => {
                                    const prev = arr[idx - 1];
                                    return (
                                        <React.Fragment key={pNum}>
                                            {prev && pNum - prev > 1 && <span className="px-1 text-xs text-slate-400">…</span>}
                                            <button
                                                type="button"
                                                onClick={() => onPageChange(pNum)}
                                                className={`w-7 h-7 rounded-lg text-xs font-black transition-all cursor-pointer ${
                                                    pNum === page
                                                        ? 'bg-gradient-to-r from-blue-700 to-indigo-700 text-white shadow-xs'
                                                        : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                                                }`}
                                            >
                                                {pNum}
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
