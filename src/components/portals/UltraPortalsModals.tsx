'use client';

import React, { useState, useMemo } from 'react';
import {
    FiX,
    FiUserPlus,
    FiSave,
    FiShield,
    FiZap,
    FiEye,
    FiEyeOff,
    FiCheck,
    FiSend,
    FiBell,
    FiUsers,
    FiKey,
    FiCopy,
    FiDownload,
    FiMessageCircle,
    FiPhone,
    FiMail,
    FiTrash2,
    FiSmartphone,
    FiExternalLink,
    FiPlus,
    FiPrinter,
    FiClock,
    FiSearch,
} from 'react-icons/fi';
import {
    PortalUser,
    PortalUserType,
    PortalStudentLite,
    PortalTeacherLite,
    PortalNotification,
    PortalActivityLog,
    ParentStudentLink,
    SchoolBrandInfo,
    PORTAL_ROLE_CONFIG,
    NOTIF_TYPE_CFG,
    generateStrongPassword,
    formatKenyanWA,
    formatRelativeDate,
} from './portal-types';
import { printPortalAccessCards } from './UltraPortalsExcelExport';

const inputCls =
    'w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 placeholder:text-slate-400 focus:border-blue-500 outline-none shadow-2xs';
const labelCls = 'block text-[10px] font-extrabold uppercase tracking-wider text-slate-500 mb-1';

export interface PortalUserFormState {
    user_type: PortalUserType;
    linked_student_id: number;
    linked_teacher_id: number;
    username: string;
    full_name: string;
    email: string;
    phone: string;
    is_active: boolean;
    password: string;
    auto_password: boolean;
}

export interface GeneratedCredentialItem {
    username: string;
    password: string;
    full_name: string;
    role: PortalUserType;
    phone?: string | null;
}

/* ── Searchable Student Picker ── */
function StudentPicker({
    students,
    value,
    onSelectStudent,
}: {
    students: PortalStudentLite[];
    value: number;
    onSelectStudent: (s: PortalStudentLite) => void;
}) {
    const [q, setQ] = useState('');
    const [open, setOpen] = useState(false);
    const selected = students.find((s) => s.id === value);

    const filtered = useMemo(() => {
        if (!q.trim()) return students.slice(0, 35);
        const lq = q.toLowerCase();
        return students
            .filter((s) => `${s.last_name} ${s.first_name} ${s.admission_number}`.toLowerCase().includes(lq))
            .slice(0, 50);
    }, [students, q]);

    return (
        <div className="relative">
            <button
                type="button"
                onClick={() => setOpen((o) => !o)}
                className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-xs text-left flex items-center justify-between hover:border-blue-400 cursor-pointer"
            >
                <span className={selected ? 'font-bold text-slate-900 truncate' : 'text-slate-400 font-semibold'}>
                    {selected
                        ? `${selected.last_name}, ${selected.first_name} (${selected.admission_number})${selected.school_forms?.form_name ? ` — ${selected.school_forms.form_name}` : ''}`
                        : `Search from ${students.length} active students...`}
                </span>
                <span className="text-slate-400 text-[10px] ml-2">{open ? '▲' : '▼'}</span>
            </button>

            {open && (
                <div className="absolute z-50 w-full bg-white border border-blue-200 rounded-2xl shadow-2xl mt-1 overflow-hidden">
                    <div className="p-2 border-b border-slate-100 bg-slate-50">
                        <div className="relative">
                            <FiSearch size={12} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
                            <input
                                autoFocus
                                value={q}
                                onChange={(e) => setQ(e.target.value)}
                                placeholder="Type student name or admission no..."
                                className="w-full pl-8 pr-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs outline-none focus:border-blue-500"
                            />
                        </div>
                    </div>
                    <div className="max-h-56 overflow-y-auto divide-y divide-slate-50">
                        {filtered.length === 0 ? (
                            <div className="p-4 text-center text-xs text-slate-400">No students match &ldquo;{q}&rdquo;</div>
                        ) : (
                            filtered.map((s) => (
                                <button
                                    key={s.id}
                                    type="button"
                                    onClick={() => {
                                        onSelectStudent(s);
                                        setOpen(false);
                                        setQ('');
                                    }}
                                    className={`w-full px-3.5 py-2 text-left text-xs hover:bg-blue-50 transition-colors cursor-pointer ${
                                        value === s.id ? 'bg-blue-50 font-bold text-blue-800' : ''
                                    }`}
                                >
                                    <div className="font-bold text-slate-900">
                                        {s.last_name}, {s.first_name}{' '}
                                        <span className="font-mono text-blue-700">({s.admission_number})</span>
                                    </div>
                                    <div className="text-[10px] text-slate-500">
                                        {s.school_forms?.form_name || 'Student'}
                                        {s.guardian_name ? ` · Guardian: ${s.guardian_name}` : ''}
                                        {s.guardian_phone ? ` (${s.guardian_phone})` : ''}
                                    </div>
                                </button>
                            ))
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}

/* ══════════════════════════════════════════════════════════════════════════════
   1. ADD / EDIT PORTAL USER MODAL (APK CANOPY STYLED + AUTO-FILL)
══════════════════════════════════════════════════════════════════════════════ */
export function PortalUserFormModal({
    editItem,
    form,
    onChange,
    students,
    teachers,
    saving,
    onSave,
    onClose,
}: {
    editItem: PortalUser | null;
    form: PortalUserFormState;
    onChange: (patch: Partial<PortalUserFormState>) => void;
    students: PortalStudentLite[];
    teachers: PortalTeacherLite[];
    saving: boolean;
    onSave: () => void;
    onClose: () => void;
}) {
    const [showPw, setShowPw] = useState(false);

    const handlePickStudent = (st: PortalStudentLite) => {
        const cleanAdm = (st.admission_number || String(st.id)).toLowerCase().replace(/[^a-z0-9]/g, '');
        const suggestedUsername =
            form.user_type === 'parent' ? `parent.${cleanAdm}` : `student.${cleanAdm}`;
        const suggestedName =
            form.user_type === 'parent'
                ? st.guardian_name || `Parent of ${st.first_name} ${st.last_name}`
                : `${st.first_name} ${st.last_name}`;
        onChange({
            linked_student_id: st.id,
            username: editItem ? form.username : form.username || suggestedUsername,
            full_name: editItem ? form.full_name : form.full_name || suggestedName,
            phone: form.phone || st.guardian_phone || '',
            email: form.email || st.guardian_email || '',
        });
    };

    const handlePickTeacher = (teacherId: number) => {
        const tc = teachers.find((t) => t.id === teacherId);
        if (!tc) {
            onChange({ linked_teacher_id: 0 });
            return;
        }
        const slug = `${tc.first_name}.${tc.last_name}`.toLowerCase().replace(/[^a-z0-9.]/g, '');
        onChange({
            linked_teacher_id: teacherId,
            username: editItem ? form.username : form.username || slug,
            full_name: editItem ? form.full_name : form.full_name || `${tc.first_name} ${tc.last_name}`,
            phone: form.phone || tc.phone || '',
            email: form.email || tc.email || '',
        });
    };

    return (
        <div className="fixed inset-x-0 top-[70px] sm:top-[78px] bottom-0 z-[65] bg-slate-900/55 backdrop-blur-xs flex items-start sm:items-center justify-center p-3 sm:p-4 overflow-y-auto" onClick={onClose}>
            <div
                className="bg-white rounded-3xl w-full max-w-xl max-h-[calc(100vh-108px)] flex flex-col overflow-hidden shadow-2xl border border-blue-100"
                onClick={(e) => e.stopPropagation()}
            >
                {/* APK-Styled Modal Canopy Header */}
                <div
                    className="relative px-6 py-4 text-white flex items-center justify-between overflow-hidden shrink-0"
                    style={{ background: 'linear-gradient(105deg, #071e4e 0%, #1d4ed8 58%, #047857 100%)' }}
                >
                    <img
                        src="/alphaschool-campus-canopy.png"
                        alt="Campus"
                        className="pointer-events-none select-none absolute right-2 bottom-0 h-20 opacity-20 object-contain"
                    />
                    <div className="relative z-10 flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-white/15 border border-white/25 flex items-center justify-center">
                            <FiUserPlus size={18} />
                        </div>
                        <div>
                            <h2 className="text-base font-black">{editItem ? 'Edit Portal Account' : 'Create Portal User Account'}</h2>
                            <p className="text-[11px] text-blue-100 font-semibold">
                                Instant APK &amp; Web Portal access for Parent, Student, Teacher, Bursar or Principal
                            </p>
                        </div>
                    </div>
                    <button type="button" onClick={onClose} className="relative z-10 w-8 h-8 rounded-xl bg-white/15 hover:bg-white/25 flex items-center justify-center cursor-pointer">
                        <FiX size={16} />
                    </button>
                </div>

                {/* Body */}
                <div className="p-5 overflow-y-auto space-y-4 flex-1">
                    {/* Role Selector Pills */}
                    <div>
                        <label className={labelCls}>Select Portal Role</label>
                        <div className="grid grid-cols-5 gap-1.5">
                            {(['parent', 'student', 'teacher', 'bursar', 'principal'] as PortalUserType[]).map((r) => {
                                const cfg = PORTAL_ROLE_CONFIG[r];
                                const active = form.user_type === r;
                                return (
                                    <button
                                        key={r}
                                        type="button"
                                        onClick={() => onChange({ user_type: r })}
                                        className="py-2 px-1 rounded-xl text-[10.5px] font-extrabold border-2 transition-all text-center cursor-pointer"
                                        style={{
                                            borderColor: active ? cfg.color : '#e2e8f0',
                                            background: active ? cfg.bg : '#f8fafc',
                                            color: active ? cfg.color : '#64748b',
                                        }}
                                    >
                                        {cfg.badge}
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    {/* Linked Entity Picker */}
                    <div>
                        {form.user_type === 'principal' || form.user_type === 'bursar' ? (
                            <div
                                className={`p-3 rounded-2xl border text-xs font-bold flex items-center gap-2 ${
                                    form.user_type === 'bursar'
                                        ? 'bg-cyan-50 border-cyan-200 text-cyan-800'
                                        : 'bg-rose-50 border-rose-200 text-rose-800'
                                }`}
                            >
                                <FiShield size={15} />
                                {form.user_type === 'bursar'
                                    ? 'Bursar Account — Unlocks Fees, Expenses, Income, Bank Recon & Stores in APK'
                                    : 'Principal Account — Unlocks Full Executive Analytics & Approvals across School'}
                            </div>
                        ) : form.user_type === 'teacher' ? (
                            <div>
                                <label className={labelCls}>Linked TSC Teacher *</label>
                                <select
                                    value={form.linked_teacher_id}
                                    onChange={(e) => handlePickTeacher(Number(e.target.value))}
                                    className={inputCls}
                                >
                                    <option value={0}>Select Teacher to Link...</option>
                                    {teachers.map((t) => (
                                        <option key={t.id} value={t.id}>
                                            {t.last_name}, {t.first_name} {t.tsc_number ? `(TSC ${t.tsc_number})` : ''}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        ) : (
                            <div>
                                <label className={labelCls}>Linked Student * (auto-fills guardian phone &amp; username)</label>
                                <StudentPicker students={students} value={form.linked_student_id} onSelectStudent={handlePickStudent} />
                            </div>
                        )}
                    </div>

                    {/* Username + Full Name */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                            <label className={labelCls}>Login Username *</label>
                            <input
                                className={inputCls}
                                value={form.username}
                                onChange={(e) => onChange({ username: e.target.value })}
                                placeholder="e.g. parent.1045"
                            />
                        </div>
                        <div>
                            <label className={labelCls}>Full Display Name</label>
                            <input
                                className={inputCls}
                                value={form.full_name}
                                onChange={(e) => onChange({ full_name: e.target.value })}
                                placeholder="e.g. Mary Chebet"
                            />
                        </div>
                        <div>
                            <label className={labelCls}>Phone Number (WhatsApp / SMS)</label>
                            <input
                                className={inputCls}
                                value={form.phone}
                                onChange={(e) => onChange({ phone: e.target.value })}
                                placeholder="07XX XXX XXX"
                            />
                        </div>
                        <div>
                            <label className={labelCls}>Email Address</label>
                            <input
                                className={inputCls}
                                value={form.email}
                                onChange={(e) => onChange({ email: e.target.value })}
                                placeholder="user@school.ac.ke"
                            />
                        </div>
                    </div>

                    {/* Password Security Block */}
                    <div className="rounded-2xl bg-gradient-to-r from-amber-50/85 to-orange-50/60 border border-amber-200 p-3.5">
                        <div className="flex items-center justify-between mb-2">
                            <span className="text-[10.5px] font-black uppercase tracking-wider text-amber-800 flex items-center gap-1.5">
                                <FiKey size={12} /> Portal Login Password
                            </span>
                            <button
                                type="button"
                                onClick={() => onChange({ auto_password: !form.auto_password })}
                                className={`px-2.5 py-1 rounded-lg text-[10px] font-extrabold border cursor-pointer ${
                                    form.auto_password ? 'bg-emerald-100 text-emerald-800 border-emerald-300' : 'bg-white text-slate-700 border-slate-300'
                                }`}
                            >
                                {form.auto_password ? '⚡ Auto-Generate 10-Char' : '✏️ Manual Entry'}
                            </button>
                        </div>

                        {form.auto_password ? (
                            <div className="flex items-center gap-2 bg-white/90 rounded-xl px-3 py-2 border border-amber-200 text-xs text-slate-600">
                                <FiZap className="text-amber-500 shrink-0" />
                                {editItem
                                    ? 'If kept on Auto when editing without clicking Manual, wait — toggle Manual to leave blank or enter a new password!'
                                    : 'A strong 10-character password will be generated & displayed immediately for copying/WhatsApp.'}
                            </div>
                        ) : (
                            <div className="relative">
                                <input
                                    type={showPw ? 'text' : 'password'}
                                    value={form.password}
                                    onChange={(e) => onChange({ password: e.target.value })}
                                    placeholder={editItem ? 'Leave blank to keep existing password...' : 'Enter password...'}
                                    className="w-full px-3.5 py-2 pr-10 bg-white border border-amber-200 rounded-xl text-xs font-semibold outline-none"
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowPw((v) => !v)}
                                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-amber-700 cursor-pointer"
                                >
                                    {showPw ? <FiEyeOff size={15} /> : <FiEye size={15} />}
                                </button>
                            </div>
                        )}
                    </div>

                    {/* Active Status Toggle */}
                    <div className="flex items-center justify-between px-3.5 py-2.5 rounded-2xl bg-slate-50 border border-slate-200">
                        <div>
                            <div className="text-xs font-extrabold text-slate-800">Account Active Status</div>
                            <div className="text-[10.5px] text-slate-500">Allow this account to sign in to APSIMS Mobile APK &amp; Web Portal</div>
                        </div>
                        <button
                            type="button"
                            onClick={() => onChange({ is_active: !form.is_active })}
                            className={`px-3.5 py-1.5 rounded-xl text-xs font-extrabold border cursor-pointer ${
                                form.is_active ? 'bg-emerald-600 text-white border-emerald-700' : 'bg-rose-50 text-rose-700 border-rose-200'
                            }`}
                        >
                            {form.is_active ? '✓ Enabled' : '✕ Suspended'}
                        </button>
                    </div>
                </div>

                {/* Footer */}
                <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-100 flex items-center justify-between shrink-0">
                    <button type="button" onClick={onClose} className="px-4 py-2 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-600 cursor-pointer">
                        Cancel
                    </button>
                    <button
                        type="button"
                        disabled={saving}
                        onClick={onSave}
                        className="px-5 py-2 rounded-xl text-xs font-extrabold text-white flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                        style={{ background: 'linear-gradient(135deg, #059669, #1d4ed8)' }}
                    >
                        <FiSave size={13} />
                        {saving ? 'Saving...' : editItem ? 'Update Account' : 'Create Portal User'}
                    </button>
                </div>
            </div>
        </div>
    );
}

/* ══════════════════════════════════════════════════════════════════════════════
   2. 360° PORTAL ACCOUNT DOSSIER MODAL (LINKS, LOGS, RESET PW & ALERTS)
══════════════════════════════════════════════════════════════════════════════ */
export function PortalDossier360Modal({
    user,
    school,
    students,
    parentLinks,
    activityLogs,
    userNotifications,
    onClose,
    onEdit,
    onToggleStatus,
    onResetPassword,
    onAddChildLink,
    onRemoveChildLink,
    onSendDirectNotification,
}: {
    user: PortalUser;
    school: SchoolBrandInfo;
    students: PortalStudentLite[];
    parentLinks: ParentStudentLink[];
    activityLogs: PortalActivityLog[];
    userNotifications: PortalNotification[];
    onClose: () => void;
    onEdit: () => void;
    onToggleStatus: () => void;
    onResetPassword: (u: PortalUser, newPw: string) => Promise<void>;
    onAddChildLink: (portalUserId: number, studentId: number, rel: string) => Promise<void>;
    onRemoveChildLink: (linkId: number) => Promise<void>;
    onSendDirectNotification: (u: PortalUser) => void;
}) {
    const [tab, setTab] = useState<'overview' | 'children' | 'logs' | 'alerts'>('overview');
    const [extraStudentId, setExtraStudentId] = useState(0);
    const [relLabel, setRelLabel] = useState('Parent');
    const [linkingBusy, setLinkingBusy] = useState(false);
    const [resetBusy, setResetBusy] = useState(false);
    const [customPw, setCustomPw] = useState(() => generateStrongPassword(10));

    const cfg = PORTAL_ROLE_CONFIG[user.user_type] || PORTAL_ROLE_CONFIG.parent;
    const wa = formatKenyanWA(user.phone);

    return (
        <div className="fixed inset-x-0 top-[70px] sm:top-[78px] bottom-0 z-[65] bg-slate-900/55 backdrop-blur-xs flex items-start sm:items-center justify-center p-3 sm:p-4 overflow-y-auto" onClick={onClose}>
            <div
                className="bg-white rounded-3xl w-full max-w-3xl max-h-[calc(100vh-108px)] flex flex-col overflow-hidden shadow-2xl border border-blue-200"
                onClick={(e) => e.stopPropagation()}
            >
                {/* APK Canopy Banner Top */}
                <div
                    className="relative px-6 py-5 text-white overflow-hidden shrink-0"
                    style={{ background: 'linear-gradient(105deg, #071e4e 0%, #1d4ed8 55%, #047857 100%)' }}
                >
                    <img src="/alphaschool-campus-canopy.png" alt="Campus" className="pointer-events-none select-none absolute right-2 bottom-0 h-28 opacity-20 object-contain" />
                    <button type="button" onClick={onClose} className="absolute top-4 right-4 w-8 h-8 rounded-xl bg-white/15 hover:bg-white/25 flex items-center justify-center cursor-pointer z-10">
                        <FiX size={16} />
                    </button>

                    <div className="relative z-10 flex flex-wrap items-center gap-4">
                        <div className="w-14 h-14 rounded-2xl bg-white/20 border border-white/35 flex items-center justify-center text-xl font-black">
                            {(user.full_name || user.username).slice(0, 2).toUpperCase()}
                        </div>
                        <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                                <h2 className="text-lg font-black">{user.full_name || user.username}</h2>
                                <span className="px-2.5 py-0.5 rounded-full bg-white/20 text-[10px] font-black">{cfg.badge}</span>
                                <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black ${user.is_active ? 'bg-emerald-400/30 text-emerald-100' : 'bg-rose-400/30 text-rose-100'}`}>
                                    {user.is_active ? 'Active' : 'Suspended'}
                                </span>
                            </div>
                            <p className="text-xs text-blue-100 font-mono mt-0.5">@{user.username} · {user.login_count || 0} Total Logins · Last: {formatRelativeDate(user.last_login)}</p>

                            <div className="flex flex-wrap gap-1.5 mt-2.5">
                                {user.phone && (
                                    <a href={`tel:${user.phone}`} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/15 hover:bg-white/25 text-[11px] font-bold">
                                        <FiPhone size={11} /> Call
                                    </a>
                                )}
                                {wa && (
                                    <a href={`https://wa.me/${wa}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-500/35 hover:bg-emerald-500/50 text-[11px] font-bold">
                                        <FiMessageCircle size={11} /> WhatsApp
                                    </a>
                                )}
                                <button type="button" onClick={() => onSendDirectNotification(user)} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/15 hover:bg-white/25 text-[11px] font-bold cursor-pointer">
                                    <FiBell size={11} /> Send Alert
                                </button>
                                <button type="button" onClick={() => printPortalAccessCards([user], school)} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white text-slate-900 hover:bg-blue-50 text-[11px] font-extrabold cursor-pointer">
                                    <FiPrinter size={11} /> Print Access Pass
                                </button>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Tabs */}
                <div className="px-5 py-2 bg-slate-50 border-b border-slate-200 flex gap-1.5 overflow-x-auto shrink-0">
                    {[
                        { id: 'overview', label: '1. Account & Reset Password' },
                        { id: 'children', label: `2. Linked Children (${parentLinks.length + (user.linked_student_id ? 1 : 0)})` },
                        { id: 'logs', label: `3. Login History (${activityLogs.length})` },
                        { id: 'alerts', label: `4. Alerts (${userNotifications.length})` },
                    ].map((t) => (
                        <button
                            key={t.id}
                            type="button"
                            onClick={() => setTab(t.id as any)}
                            className={`px-3 py-1.5 rounded-xl text-[11px] font-extrabold shrink-0 cursor-pointer ${
                                tab === t.id ? 'bg-blue-700 text-white shadow-2xs' : 'bg-white border border-slate-200 text-slate-600'
                            }`}
                        >
                            {t.label}
                        </button>
                    ))}
                </div>

                <div className="p-5 overflow-y-auto flex-1 space-y-4">
                    {tab === 'overview' && (
                        <>
                            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                                {[
                                    ['Username', `@${user.username}`],
                                    ['Full Name', user.full_name || '—'],
                                    ['Role Access', cfg.label],
                                    ['Phone', user.phone || '—'],
                                    ['Email', user.email || '—'],
                                    ['Created', user.created_at ? new Date(user.created_at).toLocaleDateString('en-KE') : '—'],
                                ].map(([k, v]) => (
                                    <div key={String(k)} className="bg-slate-50 border border-slate-200/75 rounded-xl p-2.5">
                                        <div className="text-[9.5px] font-extrabold uppercase text-slate-400">{k}</div>
                                        <div className="text-xs font-bold text-slate-900 mt-0.5 truncate">{v}</div>
                                    </div>
                                ))}
                            </div>

                            {/* Instant Password Reset Box */}
                            <div className="rounded-2xl bg-amber-50/80 border border-amber-200 p-4 space-y-2.5">
                                <div className="flex items-center justify-between">
                                    <span className="text-xs font-black text-amber-900 flex items-center gap-1.5">
                                        <FiKey size={13} /> Quick Reset Password &amp; Copy Credentials
                                    </span>
                                    <button
                                        type="button"
                                        onClick={() => setCustomPw(generateStrongPassword(10))}
                                        className="text-[10.5px] font-extrabold text-blue-700 hover:underline cursor-pointer"
                                    >
                                        Generate Another
                                    </button>
                                </div>
                                <div className="flex flex-wrap gap-2">
                                    <input
                                        value={customPw}
                                        onChange={(e) => setCustomPw(e.target.value)}
                                        className="flex-1 min-w-[180px] px-3 py-2 bg-white border border-amber-200 rounded-xl font-mono text-xs font-bold text-slate-900 outline-none"
                                    />
                                    <button
                                        type="button"
                                        disabled={resetBusy || !customPw.trim()}
                                        onClick={async () => {
                                            setResetBusy(true);
                                            await onResetPassword(user, customPw.trim());
                                            setResetBusy(false);
                                        }}
                                        className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-extrabold cursor-pointer disabled:opacity-50"
                                    >
                                        {resetBusy ? 'Resetting...' : 'Apply New Password'}
                                    </button>
                                </div>
                            </div>
                        </>
                    )}

                    {tab === 'children' && (
                        <div className="space-y-4">
                            <div className="p-3 rounded-2xl bg-blue-50 border border-blue-200">
                                <div className="text-[10px] font-black uppercase text-blue-800 mb-1">Primary Linked Student / Teacher</div>
                                {user.user_type === 'teacher' ? (
                                    <div className="text-xs font-bold text-slate-900">
                                        {user.school_teachers
                                            ? `${user.school_teachers.last_name}, ${user.school_teachers.first_name} (TSC ${user.school_teachers.tsc_number || '—'})`
                                            : 'Not linked to a teacher profile'}
                                    </div>
                                ) : (
                                    <div className="text-xs font-bold text-slate-900">
                                        {user.school_students
                                            ? `${user.school_students.last_name}, ${user.school_students.first_name} (Adm ${user.school_students.admission_number})`
                                            : 'Not linked to a primary student'}
                                    </div>
                                )}
                            </div>

                            {user.user_type === 'parent' && (
                                <>
                                    <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-2.5">
                                        <div className="text-[10px] font-black uppercase text-slate-600">
                                            Link Additional Sibling (`school_parent_students`)
                                        </div>
                                        <StudentPicker
                                            students={students}
                                            value={extraStudentId}
                                            onSelectStudent={(st) => setExtraStudentId(st.id)}
                                        />
                                        <div className="flex gap-2">
                                            <select value={relLabel} onChange={(e) => setRelLabel(e.target.value)} className={`${inputCls} w-40`}>
                                                <option>Parent</option>
                                                <option>Father</option>
                                                <option>Mother</option>
                                                <option>Guardian</option>
                                                <option>Sponsor</option>
                                            </select>
                                            <button
                                                type="button"
                                                disabled={linkingBusy || !extraStudentId}
                                                onClick={async () => {
                                                    setLinkingBusy(true);
                                                    await onAddChildLink(user.id, extraStudentId, relLabel);
                                                    setExtraStudentId(0);
                                                    setLinkingBusy(false);
                                                }}
                                                className="px-4 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-extrabold cursor-pointer disabled:opacity-50"
                                            >
                                                <FiPlus size={12} className="inline mr-1" /> Attach Child
                                            </button>
                                        </div>
                                    </div>

                                    <div className="space-y-1.5">
                                        <div className="text-[10px] font-black uppercase text-slate-500">Additional Linked Students ({parentLinks.length})</div>
                                        {parentLinks.map((lnk) => (
                                            <div key={lnk.id} className="flex items-center justify-between px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs">
                                                <div>
                                                    <span className="font-bold text-slate-900">
                                                        {lnk.school_students
                                                            ? `${lnk.school_students.last_name}, ${lnk.school_students.first_name} (${lnk.school_students.admission_number})`
                                                            : `Student #${lnk.student_id}`}
                                                    </span>
                                                    <span className="ml-2 px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 text-[10px] font-bold">
                                                        {lnk.relationship || 'Parent'}
                                                    </span>
                                                </div>
                                                <button
                                                    type="button"
                                                    onClick={() => onRemoveChildLink(lnk.id)}
                                                    className="p-1.5 rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-100 cursor-pointer"
                                                >
                                                    <FiTrash2 size={12} />
                                                </button>
                                            </div>
                                        ))}
                                        {parentLinks.length === 0 && <p className="text-xs text-slate-400">No extra siblings attached yet.</p>}
                                    </div>
                                </>
                            )}
                        </div>
                    )}

                    {tab === 'logs' && (
                        <div className="space-y-1.5">
                            {activityLogs.length === 0 ? (
                                <p className="text-xs text-slate-400 py-6 text-center">No portal activity logs recorded yet for this account.</p>
                            ) : (
                                activityLogs.map((log) => (
                                    <div key={log.id} className="flex items-center justify-between px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs">
                                        <div>
                                            <span className="font-black text-slate-800 uppercase">{log.action || 'login'}</span>
                                            {log.ip_address && <span className="ml-2 font-mono text-[10px] text-slate-500">IP: {log.ip_address}</span>}
                                        </div>
                                        <span className="text-[11px] font-semibold text-slate-500">{new Date(log.created_at).toLocaleString('en-KE')}</span>
                                    </div>
                                ))
                            )}
                        </div>
                    )}

                    {tab === 'alerts' && (
                        <div className="space-y-1.5">
                            {userNotifications.length === 0 ? (
                                <p className="text-xs text-slate-400 py-6 text-center">No notifications targeted to this user yet.</p>
                            ) : (
                                userNotifications.map((n) => (
                                    <div key={n.id} className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs">
                                        <div className="flex items-center justify-between">
                                            <span className="font-black text-slate-900">{n.title}</span>
                                            <span className={`px-2 py-0.5 rounded-full text-[9.5px] font-bold ${n.is_read ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-800'}`}>
                                                {n.is_read ? 'Read' : 'Unread'}
                                            </span>
                                        </div>
                                        <p className="text-slate-600 mt-1">{n.message}</p>
                                    </div>
                                ))
                            )}
                        </div>
                    )}
                </div>

                <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-100 flex items-center justify-between shrink-0">
                    <button type="button" onClick={onToggleStatus} className="px-4 py-2 rounded-xl bg-white border border-slate-200 text-xs font-extrabold text-slate-700 cursor-pointer">
                        {user.is_active ? 'Suspend Account' : 'Reactivate Account'}
                    </button>
                    <div className="flex gap-2">
                        <button type="button" onClick={onEdit} className="px-4 py-2 rounded-xl bg-blue-700 text-white text-xs font-extrabold cursor-pointer">
                            Edit User
                        </button>
                        <button type="button" onClick={onClose} className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-extrabold cursor-pointer">
                            Close
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}

/* ══════════════════════════════════════════════════════════════════════════════
   3. APK & WEB LOGIN SCHOOL IMAGE PREVIEW MODAL
══════════════════════════════════════════════════════════════════════════════ */
export function ApkBrandingPreviewModal({
    school,
    onClose,
}: {
    school: SchoolBrandInfo;
    onClose: () => void;
}) {
    const logoSrc = school.logo_url || '/school_logo.png';
    const motto = school.motto || school.school_motto || 'Educating for a Better Tomorrow';
    const portalUrl = typeof window !== 'undefined' ? `${window.location.origin}/portal/login` : '/portal/login';

    return (
        <div className="fixed inset-x-0 top-[70px] sm:top-[78px] bottom-0 z-[65] bg-slate-900/60 backdrop-blur-xs flex items-start sm:items-center justify-center p-3 sm:p-4 overflow-y-auto" onClick={onClose}>
            <div className="bg-white rounded-3xl w-full max-w-4xl max-h-[calc(100vh-108px)] flex flex-col overflow-hidden shadow-2xl border border-blue-200" onClick={(e) => e.stopPropagation()}>
                <div className="px-6 py-4 text-white flex items-center justify-between" style={{ background: 'linear-gradient(95deg, #071e4e, #1d4ed8, #047857)' }}>
                    <div className="flex items-center gap-2.5">
                        <FiSmartphone size={18} />
                        <div>
                            <h3 className="text-base font-black">APSIMS Mobile APK &amp; Portal Branding Showcase</h3>
                            <p className="text-[11px] text-blue-100">Official AlphaSchool campus canopy branding shared across all 5 APK portals</p>
                        </div>
                    </div>
                    <button type="button" onClick={onClose} className="w-8 h-8 rounded-xl bg-white/15 flex items-center justify-center cursor-pointer">
                        <FiX size={16} />
                    </button>
                </div>

                <div className="p-6 overflow-y-auto grid grid-cols-1 md:grid-cols-12 gap-5 items-center bg-[#f4f8ff]">
                    {/* Left: Mobile APK Login Screen Frame */}
                    <div className="md:col-span-5 flex justify-center">
                        <div className="w-[270px] rounded-[34px] border-[7px] border-slate-900 bg-gradient-to-b from-white to-[#eaf3fe] shadow-2xl overflow-hidden">
                            {/* Canopy Top Inside Phone */}
                            <div className="relative bg-white pt-4 pb-5 px-3 overflow-hidden border-b border-blue-100">
                                <img
                                    src="/alphaschool-campus-canopy.png"
                                    alt="AlphaSchool APK Campus"
                                    className="w-full h-24 object-contain object-right"
                                />
                                <div className="flex items-center gap-2.5 -mt-6 relative z-10">
                                    <img src={logoSrc} onError={(e) => { (e.currentTarget as HTMLImageElement).src = '/school_logo.png'; }} alt="Crest" className="w-11 h-11 rounded-full border-2 border-blue-600 bg-white object-cover shadow" />
                                    <div>
                                        <div className="text-base font-black leading-none">
                                            <span className="text-[#042254]">Alpha</span>
                                            <span className="text-[#1D4ED8]">School</span>
                                        </div>
                                        <div className="text-[9.5px] font-bold text-slate-500 mt-0.5">APSIMS Portal</div>
                                    </div>
                                </div>
                            </div>
                            <div className="p-3.5 space-y-2.5">
                                <div className="bg-white rounded-2xl p-3 border border-blue-100 shadow-xs space-y-2">
                                    <div className="text-[11px] font-black text-slate-900">Sign In to Portal</div>
                                    <div className="px-2.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-[10px] text-slate-400">Username / Adm / TSC</div>
                                    <div className="px-2.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-[10px] text-slate-400">••••••••••</div>
                                    <div className="py-2 rounded-xl text-center text-white text-[11px] font-black" style={{ background: 'linear-gradient(90deg, #042254, #1D4ED8)' }}>
                                        AUTHENTICATE
                                    </div>
                                </div>
                                <div className="text-center text-[9.5px] font-bold text-blue-700 italic">&ldquo;{motto}&rdquo;</div>
                            </div>
                        </div>
                    </div>

                    {/* Right: APK School Canopy Showcase & Portal Link */}
                    <div className="md:col-span-7 space-y-3.5">
                        <div className="rounded-2xl overflow-hidden border border-blue-200 shadow-md bg-gradient-to-br from-white via-sky-50 to-blue-100 p-4">
                            <div className="flex items-center gap-3 mb-2">
                                <img src={logoSrc} onError={(e) => { (e.currentTarget as HTMLImageElement).src = '/school_logo.png'; }} alt="School Crest" className="w-11 h-11 rounded-full border-2 border-blue-600 bg-white object-cover" />
                                <div>
                                    <div className="text-sm font-black text-slate-900 uppercase">{school.school_name || 'AlphaSchool APSIMS'}</div>
                                    <div className="text-[11px] font-bold text-blue-700 italic">&ldquo;{motto}&rdquo;</div>
                                </div>
                            </div>
                            <img src="/alphaschool-campus-canopy.png" alt="AlphaSchool Campus Building" className="w-full h-44 object-contain" />
                        </div>

                        <div className="bg-white rounded-2xl p-4 border border-blue-100 space-y-2">
                            <div className="text-[10px] font-black uppercase tracking-wider text-slate-500">Shareable Web &amp; APK Portal URL</div>
                            <div className="flex items-center gap-2">
                                <input readOnly value={portalUrl} className={`${inputCls} font-mono`} />
                                <button
                                    type="button"
                                    onClick={() => { navigator.clipboard.writeText(portalUrl); }}
                                    className="px-3.5 py-2 rounded-xl bg-blue-700 text-white text-xs font-extrabold cursor-pointer shrink-0"
                                >
                                    <FiCopy size={12} className="inline mr-1" /> Copy URL
                                </button>
                                <a href="/portal/login" target="_blank" rel="noreferrer" className="px-3 py-2 rounded-xl bg-emerald-600 text-white text-xs font-extrabold shrink-0">
                                    <FiExternalLink size={12} className="inline mr-1" /> Open
                                </a>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}

/* ══════════════════════════════════════════════════════════════════════════════
   4. SEND NOTIFICATION / BROADCAST MODAL (SINGLE, SELECTED BATCH, OR ROLE)
══════════════════════════════════════════════════════════════════════════════ */
export function NotificationDispatchModal({
    users,
    initialTargetId,
    selectedUserIds,
    onClose,
    onSend,
}: {
    users: PortalUser[];
    initialTargetId: number;
    selectedUserIds: number[];
    onClose: () => void;
    onSend: (opts: {
        mode: 'single' | 'broadcast' | 'selected' | 'role';
        portalUserId: number;
        roleTarget: PortalUserType;
        title: string;
        type: string;
        message: string;
    }) => Promise<void>;
}) {
    const [mode, setMode] = useState<'single' | 'broadcast' | 'selected' | 'role'>(
        selectedUserIds.length > 0 && initialTargetId === 0
            ? 'selected'
            : initialTargetId > 0
              ? 'single'
              : 'broadcast'
    );
    const [portalUserId, setPortalUserId] = useState(initialTargetId);
    const [roleTarget, setRoleTarget] = useState<PortalUserType>('parent');
    const [title, setTitle] = useState('');
    const [type, setType] = useState('info');
    const [message, setMessage] = useState('');
    const [sending, setSending] = useState(false);

    const TEMPLATES = [
        { label: 'Fee Reminder', type: 'fee', title: 'Term Fee Balance Reminder', msg: 'Dear Parent, kindly settle any outstanding term fee balance via M-Pesa / KCB inside your APSIMS Portal.' },
        { label: 'Results Released', type: 'result', title: 'Official Exam Results Published', msg: 'New assessment results and report cards are now live on your APSIMS Mobile & Web Portal.' },
        { label: 'Opening / PTM', type: 'info', title: 'School Calendar & PTM Notice', msg: 'Please review the upcoming academic calendar dates and event schedule in your APSIMS Portal.' },
    ];

    return (
        <div className="fixed inset-x-0 top-[70px] sm:top-[78px] bottom-0 z-[65] bg-slate-900/55 backdrop-blur-xs flex items-start sm:items-center justify-center p-3 sm:p-4 overflow-y-auto" onClick={onClose}>
            <div className="bg-white rounded-3xl w-full max-w-lg max-h-[calc(100vh-108px)] flex flex-col overflow-hidden shadow-2xl border border-blue-200" onClick={(e) => e.stopPropagation()}>
                <div className="px-6 py-4 text-white flex items-center justify-between shrink-0" style={{ background: 'linear-gradient(95deg, #1d4ed8, #0891b2)' }}>
                    <div className="flex items-center gap-2.5">
                        <FiBell size={18} />
                        <div>
                            <h3 className="text-base font-black">Portal Notification &amp; Alert Dispatch</h3>
                            <p className="text-[11px] text-blue-100">Instant in-app delivery to Parents, Students, Teachers &amp; Staff</p>
                        </div>
                    </div>
                    <button type="button" onClick={onClose} className="w-8 h-8 rounded-xl bg-white/15 flex items-center justify-center cursor-pointer">
                        <FiX size={16} />
                    </button>
                </div>

                <div className="p-5 space-y-4 overflow-y-auto flex-1">
                    {/* Quick Templates */}
                    <div>
                        <label className={labelCls}>Quick Templates</label>
                        <div className="flex flex-wrap gap-1.5">
                            {TEMPLATES.map((tpl) => (
                                <button
                                    key={tpl.label}
                                    type="button"
                                    onClick={() => { setType(tpl.type); setTitle(tpl.title); setMessage(tpl.msg); }}
                                    className="px-2.5 py-1 rounded-lg bg-blue-50 text-blue-800 border border-blue-200 text-[10.5px] font-bold hover:bg-blue-100 cursor-pointer"
                                >
                                    ⚡ {tpl.label}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Target Audience Mode */}
                    <div>
                        <label className={labelCls}>Target Audience</label>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 mb-2">
                            {[
                                { k: 'broadcast', l: 'All Active Users' },
                                { k: 'role', l: 'By Portal Role' },
                                { k: 'single', l: 'Specific User' },
                                ...(selectedUserIds.length > 0 ? [{ k: 'selected', l: `Selected (${selectedUserIds.length})` }] : []),
                            ].map((opt) => (
                                <button
                                    key={opt.k}
                                    type="button"
                                    onClick={() => setMode(opt.k as any)}
                                    className={`py-1.5 px-2 rounded-xl text-[10.5px] font-extrabold border cursor-pointer ${
                                        mode === opt.k ? 'bg-blue-700 text-white border-blue-800' : 'bg-slate-50 text-slate-600 border-slate-200'
                                    }`}
                                >
                                    {opt.l}
                                </button>
                            ))}
                        </div>

                        {mode === 'single' && (
                            <select value={portalUserId} onChange={(e) => setPortalUserId(Number(e.target.value))} className={inputCls}>
                                <option value={0}>Select Target Portal User...</option>
                                {users.filter((u) => u.is_active).map((u) => (
                                    <option key={u.id} value={u.id}>
                                        {u.full_name || u.username} (@{u.username} · {u.user_type})
                                    </option>
                                ))}
                            </select>
                        )}
                        {mode === 'role' && (
                            <select value={roleTarget} onChange={(e) => setRoleTarget(e.target.value as PortalUserType)} className={inputCls}>
                                <option value="parent">All Active Parents ({users.filter((u) => u.is_active && u.user_type === 'parent').length})</option>
                                <option value="student">All Active Students ({users.filter((u) => u.is_active && u.user_type === 'student').length})</option>
                                <option value="teacher">All Active Teachers ({users.filter((u) => u.is_active && u.user_type === 'teacher').length})</option>
                                <option value="bursar">All Active Bursars</option>
                                <option value="principal">All Active Principals</option>
                            </select>
                        )}
                    </div>

                    <div>
                        <label className={labelCls}>Title *</label>
                        <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Fee Reminder, Exam Results..." className={inputCls} />
                    </div>

                    <div>
                        <label className={labelCls}>Category</label>
                        <div className="grid grid-cols-3 gap-1.5">
                            {Object.keys(NOTIF_TYPE_CFG).map((t) => {
                                const cfg = NOTIF_TYPE_CFG[t];
                                return (
                                    <button
                                        key={t}
                                        type="button"
                                        onClick={() => setType(t)}
                                        className="px-2 py-1.5 rounded-xl text-[10.5px] font-extrabold border cursor-pointer"
                                        style={{
                                            background: type === t ? cfg.bg : '#f8fafc',
                                            color: type === t ? cfg.color : '#64748b',
                                            borderColor: type === t ? cfg.color : '#e2e8f0',
                                        }}
                                    >
                                        {cfg.emoji} {cfg.label}
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    <div>
                        <label className={labelCls}>Message</label>
                        <textarea rows={3} value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Write clear message..." className={inputCls} />
                    </div>
                </div>

                <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-100 flex justify-end gap-2">
                    <button type="button" onClick={onClose} className="px-4 py-2 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-600 cursor-pointer">
                        Cancel
                    </button>
                    <button
                        type="button"
                        disabled={sending || !title.trim()}
                        onClick={async () => {
                            setSending(true);
                            await onSend({ mode, portalUserId, roleTarget, title: title.trim(), type, message: message.trim() });
                            setSending(false);
                        }}
                        className="px-5 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-extrabold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                    >
                        <FiSend size={12} /> {sending ? 'Dispatching...' : 'Send Notification'}
                    </button>
                </div>
            </div>
        </div>
    );
}

/* ══════════════════════════════════════════════════════════════════════════════
   5. GENERATED CREDENTIALS SLIP RESULT MODAL (AFTER CREATE / RESET / BULK PROVISION)
══════════════════════════════════════════════════════════════════════════════ */
export function GeneratedCredentialsModal({
    credentials,
    school,
    onClose,
}: {
    credentials: GeneratedCredentialItem[];
    school: SchoolBrandInfo;
    onClose: () => void;
}) {
    const downloadCredsCSV = () => {
        const header = 'Full Name,Role,Username,Temporary Password,Phone';
        const rows = credentials.map((c) => `"${c.full_name}","${c.role}","${c.username}","${c.password}","${c.phone || ''}"`);
        const blob = new Blob([[header, ...rows].join('\n')], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `APSIMS_Generated_Portal_Passwords_${new Date().toISOString().slice(0, 10)}.csv`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    };

    return (
        <div className="fixed inset-x-0 top-[70px] sm:top-[78px] bottom-0 z-[65] bg-slate-900/60 backdrop-blur-xs flex items-start sm:items-center justify-center p-3 sm:p-4 overflow-y-auto" onClick={onClose}>
            <div className="bg-white rounded-3xl w-full max-w-2xl max-h-[calc(100vh-108px)] flex flex-col overflow-hidden shadow-2xl border border-emerald-200" onClick={(e) => e.stopPropagation()}>
                <div className="px-6 py-4 text-white flex items-center justify-between" style={{ background: 'linear-gradient(95deg, #047857, #1d4ed8)' }}>
                    <div className="flex items-center gap-2.5">
                        <FiKey size={18} />
                        <div>
                            <h3 className="text-base font-black">Issued Portal Credentials ({credentials.length})</h3>
                            <p className="text-[11px] text-emerald-100">Copy or download now — passwords are stored securely with bcrypt hashing</p>
                        </div>
                    </div>
                    <button type="button" onClick={onClose} className="w-8 h-8 rounded-xl bg-white/15 flex items-center justify-center cursor-pointer">
                        <FiX size={16} />
                    </button>
                </div>

                <div className="p-4 overflow-y-auto flex-1 space-y-2">
                    {credentials.map((c, idx) => {
                        const wa = formatKenyanWA(c.phone);
                        const shareText = `${school.school_name || 'AlphaSchool'} Portal Access\nRole: ${c.role.toUpperCase()}\nUsername: ${c.username}\nPassword: ${c.password}\nWeb Login: ${typeof window !== 'undefined' ? window.location.origin : ''}/portal/login`;
                        return (
                            <div key={idx} className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-2xl bg-slate-50 border border-slate-200 text-xs">
                                <div>
                                    <div className="font-black text-slate-900">{c.full_name} <span className="text-[10px] font-extrabold text-blue-700">({c.role})</span></div>
                                    <div className="font-mono text-[11px] text-slate-700 mt-0.5">
                                        User: <b className="text-blue-800">{c.username}</b> &nbsp;|&nbsp; PW: <b className="text-emerald-700">{c.password}</b>
                                    </div>
                                </div>
                                <div className="flex gap-1.5">
                                    <button
                                        type="button"
                                        onClick={() => navigator.clipboard.writeText(shareText)}
                                        className="px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 text-[10.5px] font-extrabold text-slate-700 hover:bg-blue-50 cursor-pointer"
                                    >
                                        <FiCopy size={11} className="inline mr-1" /> Copy
                                    </button>
                                    {wa && (
                                        <a
                                            href={`https://wa.me/${wa}?text=${encodeURIComponent(shareText)}`}
                                            target="_blank"
                                            rel="noreferrer"
                                            className="px-2.5 py-1.5 rounded-lg bg-emerald-600 text-white text-[10.5px] font-extrabold"
                                        >
                                            <FiMessageCircle size={11} className="inline mr-1" /> WhatsApp
                                        </a>
                                    )}
                                </div>
                            </div>
                        );
                    })}
                </div>

                <div className="px-6 py-3.5 bg-slate-50 border-t border-slate-100 flex items-center justify-between">
                    <button
                        type="button"
                        onClick={downloadCredsCSV}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold cursor-pointer"
                    >
                        <FiDownload size={13} /> Download Credentials CSV
                    </button>
                    <button type="button" onClick={onClose} className="px-5 py-2 rounded-xl bg-slate-900 text-white text-xs font-extrabold cursor-pointer">
                        Done
                    </button>
                </div>
            </div>
        </div>
    );
}
