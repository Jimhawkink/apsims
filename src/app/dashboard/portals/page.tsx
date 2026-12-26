'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { supabase } from '@/lib/supabase';
import toast from 'react-hot-toast';
import {
    FiUsers,
    FiBell,
    FiActivity,
    FiZap,
    FiSearch,
    FiCheck,
    FiTrash2,
    FiChevronLeft,
    FiChevronRight,
    FiUserPlus,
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
    PortalSortField,
    SortDir,
    PortalColumnKey,
    DEFAULT_PORTAL_COLS,
    PORTAL_ROLE_CONFIG,
    NOTIF_TYPE_CFG,
    generateStrongPassword,
    formatRelativeDate,
} from '@/components/portals/portal-types';
import {
    generateUltraPortalsExcel,
    exportPortalUsersCSV,
    printPortalAccessCards,
} from '@/components/portals/UltraPortalsExcelExport';
import {
    AlphaPortalsCanopyHeader,
    PortalsKpiDeck,
    PortalsAnalyticsDrawer,
} from '@/components/portals/UltraPortalsPrimitives';
import UltraPortalsDatagrid from '@/components/portals/UltraPortalsDatagrid';
import {
    PortalUserFormModal,
    PortalDossier360Modal,
    ApkBrandingPreviewModal,
    NotificationDispatchModal,
    GeneratedCredentialsModal,
    PortalUserFormState,
    GeneratedCredentialItem,
} from '@/components/portals/UltraPortalsModals';

const emptyUserForm: PortalUserFormState = {
    user_type: 'parent',
    linked_student_id: 0,
    linked_teacher_id: 0,
    username: '',
    full_name: '',
    email: '',
    phone: '',
    is_active: true,
    password: '',
    auto_password: true,
};

export default function PortalsPage() {
    const [loading, setLoading] = useState(true);
    const [portalUsers, setPortalUsers] = useState<PortalUser[]>([]);
    const [notifications, setNotifications] = useState<PortalNotification[]>([]);
    const [activityLogs, setActivityLogs] = useState<PortalActivityLog[]>([]);
    const [parentLinks, setParentLinks] = useState<ParentStudentLink[]>([]);
    const [students, setStudents] = useState<PortalStudentLite[]>([]);
    const [teachers, setTeachers] = useState<PortalTeacherLite[]>([]);
    const [school, setSchool] = useState<SchoolBrandInfo>({});

    // Top Navigation Tab inside Portals Command
    const [activeTab, setActiveTab] = useState<'users' | 'notifications' | 'activity' | 'provisioning'>('users');
    const [showKpis, setShowKpis] = useState(true);
    const [showAnalytics, setShowAnalytics] = useState(false);

    // DataGrid state (matching Staff Page UX)
    const [search, setSearch] = useState('');
    const [filterRole, setFilterRole] = useState<'all' | PortalUserType>('all');
    const [filterStatus, setFilterStatus] = useState<'all' | 'active' | 'inactive'>('all');
    const [filterLoginState, setFilterLoginState] = useState<'all' | 'logged_in' | 'never'>('all');
    const [sortField, setSortField] = useState<PortalSortField>('created_at');
    const [sortDir, setSortDir] = useState<SortDir>('desc');
    const [visibleCols, setVisibleCols] = useState<Record<PortalColumnKey, boolean>>({ ...DEFAULT_PORTAL_COLS });
    const [viewMode, setViewMode] = useState<'table' | 'cards'>('table');
    const [page, setPage] = useState(1);
    const [perPage, setPerPage] = useState(15);
    const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());

    // Notifications sub-tab state
    const [notifSearch, setNotifSearch] = useState('');
    const [notifTypeFilter, setNotifTypeFilter] = useState('all');
    const [notifPage, setNotifPage] = useState(1);

    // Activity & Provisioning sub-tabs pagination
    const [activityPage, setActivityPage] = useState(1);
    const [provRole, setProvRole] = useState<'parent' | 'student' | 'teacher'>('parent');
    const [provPage, setProvPage] = useState(1);
    const [provSelected, setProvSelected] = useState<Set<number>>(new Set());
    const [provBusy, setProvBusy] = useState(false);

    // Modals state
    const [showUserModal, setShowUserModal] = useState(false);
    const [editUser, setEditUser] = useState<PortalUser | null>(null);
    const [uForm, setUForm] = useState<PortalUserFormState>({ ...emptyUserForm });
    const [savingUser, setSavingUser] = useState(false);

    const [dossierUser, setDossierUser] = useState<PortalUser | null>(null);
    const [showApkPreview, setShowApkPreview] = useState(false);
    const [showNotifModal, setShowNotifModal] = useState(false);
    const [notifInitialTarget, setNotifInitialTarget] = useState(0);
    const [generatedCreds, setGeneratedCreds] = useState<GeneratedCredentialItem[] | null>(null);
    const [hashingBusy, setHashingBusy] = useState(false);

    // ── FETCH ALL PORTAL ECOSYSTEM DATA ───────────────────────────────────────
    const fetchAll = useCallback(async () => {
        setLoading(true);
        try {
            const fetchAllStudents = async (): Promise<PortalStudentLite[]> => {
                const acc: PortalStudentLite[] = [];
                let from = 0;
                const size = 1000;
                while (true) {
                    const { data, error } = await supabase
                        .from('school_students')
                        .select('id,first_name,last_name,admission_number,form_id,guardian_name,guardian_phone,guardian_email,school_forms(form_name)')
                        .eq('status', 'Active')
                        .order('last_name')
                        .range(from, from + size - 1);
                    if (error || !data || data.length === 0) break;
                    acc.push(...(data as any[]));
                    if (data.length < size) break;
                    from += size;
                }
                return acc;
            };

            const [usersJson, notifsRes, logsRes, linksRes, studList, teachersRes, schoolRes] = await Promise.all([
                fetch('/api/portal-users').then((r) => r.json()).then((j) => j.data || []).catch(() => []),
                supabase.from('school_portal_notifications').select('*').order('created_at', { ascending: false }).limit(250),
                supabase.from('school_portal_activity_logs').select('*').order('created_at', { ascending: false }).limit(250),
                supabase.from('school_parent_students').select('*, school_students(id,first_name,last_name,admission_number,school_forms(form_name))').limit(500),
                fetchAllStudents(),
                supabase.from('school_teachers').select('id,first_name,last_name,tsc_number,phone,email,department').order('last_name').limit(500),
                supabase.from('school_details').select('*').limit(5),
            ]);

            setPortalUsers(usersJson);
            setNotifications((notifsRes.data as any[]) || []);
            setActivityLogs((logsRes.data as any[]) || []);
            setParentLinks((linksRes.data as any[]) || []);
            setStudents(studList);
            setTeachers((teachersRes.data as any[]) || []);

            const prefSchool =
                (schoolRes.data || []).find((d: any) => d.section !== 'primary') ||
                (schoolRes.data || [])[0] ||
                {};
            setSchool(prefSchool);
        } catch (err: any) {
            toast.error(err?.message || 'Failed to load portal data');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchAll();
    }, [fetchAll]);

    // ── COMPUTED UNPROVISIONED COUNTS ─────────────────────────────────────────
    const unprovisionedStudentsParent = useMemo(() => {
        const linkedPrimary = new Set(portalUsers.filter((u) => u.user_type === 'parent' && u.linked_student_id).map((u) => u.linked_student_id!));
        const linkedExtra = new Set(parentLinks.map((l) => l.student_id));
        return students.filter((s) => !linkedPrimary.has(s.id) && !linkedExtra.has(s.id));
    }, [students, portalUsers, parentLinks]);

    const unprovisionedStudentsSelf = useMemo(() => {
        const linked = new Set(portalUsers.filter((u) => u.user_type === 'student' && u.linked_student_id).map((u) => u.linked_student_id!));
        return students.filter((s) => !linked.has(s.id));
    }, [students, portalUsers]);

    const unprovisionedTeachers = useMemo(() => {
        const linked = new Set(portalUsers.filter((u) => u.user_type === 'teacher' && u.linked_teacher_id).map((u) => u.linked_teacher_id!));
        return teachers.filter((t) => !linked.has(t.id));
    }, [teachers, portalUsers]);

    const unreadByUserId = useMemo(() => {
        const map: Record<number, number> = {};
        notifications.forEach((n) => {
            if (!n.is_read && n.portal_user_id) {
                map[n.portal_user_id] = (map[n.portal_user_id] || 0) + 1;
            }
        });
        return map;
    }, [notifications]);

    // ── FILTER & SORT PORTAL USERS ────────────────────────────────────────────
    const filteredUsers = useMemo(() => {
        const q = search.trim().toLowerCase();
        const items = portalUsers.filter((u) => {
            const matchQ =
                !q ||
                [
                    u.username,
                    u.full_name,
                    u.phone,
                    u.email,
                    u.school_students?.first_name,
                    u.school_students?.last_name,
                    u.school_students?.admission_number,
                    u.school_teachers?.first_name,
                    u.school_teachers?.last_name,
                    u.school_teachers?.tsc_number,
                ].some((v) => v && String(v).toLowerCase().includes(q));
            if (!matchQ) return false;
            if (filterRole !== 'all' && u.user_type !== filterRole) return false;
            if (filterStatus === 'active' && !u.is_active) return false;
            if (filterStatus === 'inactive' && u.is_active) return false;
            if (filterLoginState === 'logged_in' && !u.last_login && Number(u.login_count || 0) === 0) return false;
            if (filterLoginState === 'never' && (Boolean(u.last_login) || Number(u.login_count || 0) > 0)) return false;
            return true;
        });

        return [...items].sort((a, b) => {
            let cmp = 0;
            if (sortField === 'name') cmp = (a.full_name || a.username).localeCompare(b.full_name || b.username);
            else if (sortField === 'username') cmp = a.username.localeCompare(b.username);
            else if (sortField === 'type') cmp = a.user_type.localeCompare(b.user_type);
            else if (sortField === 'status') cmp = Number(b.is_active) - Number(a.is_active);
            else if (sortField === 'logins') cmp = Number(a.login_count || 0) - Number(b.login_count || 0);
            else if (sortField === 'last_login') cmp = (a.last_login || '').localeCompare(b.last_login || '');
            else cmp = (a.created_at || '').localeCompare(b.created_at || '');
            return sortDir === 'asc' ? cmp : -cmp;
        });
    }, [portalUsers, search, filterRole, filterStatus, filterLoginState, sortField, sortDir]);

    const totalPages = Math.max(1, Math.ceil(filteredUsers.length / perPage));
    const safePage = Math.min(page, totalPages);
    const pagedUsers = useMemo(
        () => filteredUsers.slice((safePage - 1) * perPage, safePage * perPage),
        [filteredUsers, safePage, perPage]
    );

    // ── FILTERED NOTIFICATIONS ────────────────────────────────────────────────
    const filteredNotifs = useMemo(() => {
        const q = notifSearch.trim().toLowerCase();
        return notifications.filter((n) => {
            if (notifTypeFilter !== 'all' && n.type !== notifTypeFilter) return false;
            if (!q) return true;
            return [n.title, n.message].some((v) => v && v.toLowerCase().includes(q));
        });
    }, [notifications, notifSearch, notifTypeFilter]);

    const notifTotalPages = Math.max(1, Math.ceil(filteredNotifs.length / 15));
    const pagedNotifs = filteredNotifs.slice((Math.min(notifPage, notifTotalPages) - 1) * 15, Math.min(notifPage, notifTotalPages) * 15);

    const activityTotalPages = Math.max(1, Math.ceil(activityLogs.length / 15));
    const pagedLogs = activityLogs.slice((Math.min(activityPage, activityTotalPages) - 1) * 15, Math.min(activityPage, activityTotalPages) * 15);

    const provPool = provRole === 'parent' ? unprovisionedStudentsParent : provRole === 'student' ? unprovisionedStudentsSelf : unprovisionedTeachers;
    const provTotalPages = Math.max(1, Math.ceil(provPool.length / 15));
    const pagedProv = provPool.slice((Math.min(provPage, provTotalPages) - 1) * 15, Math.min(provPage, provTotalPages) * 15);

    const userByIdMap = useMemo(() => {
        const m = new Map<number, PortalUser>();
        portalUsers.forEach((u) => m.set(u.id, u));
        return m;
    }, [portalUsers]);

    // ── USER CREATE / UPDATE / TOGGLE / RESET / DELETE ────────────────────────
    const openCreateModal = () => {
        setEditUser(null);
        setUForm({ ...emptyUserForm });
        setShowUserModal(true);
    };

    const openEditModal = (u: PortalUser) => {
        setEditUser(u);
        setUForm({
            user_type: u.user_type,
            linked_student_id: u.linked_student_id || 0,
            linked_teacher_id: u.linked_teacher_id || 0,
            username: u.username,
            full_name: u.full_name || '',
            email: u.email || '',
            phone: u.phone || '',
            is_active: u.is_active,
            password: '',
            auto_password: false, // On edit default to manual blank (unchanged unless filled)
        });
        setShowUserModal(true);
    };

    const handleSaveUser = async () => {
        if (!uForm.username.trim()) return toast.error('Username is required');
        if (uForm.user_type === 'teacher' && !uForm.linked_teacher_id) return toast.error('Select a teacher to link');
        if ((uForm.user_type === 'parent' || uForm.user_type === 'student') && !uForm.linked_student_id) {
            return toast.error('Select a student to link');
        }
        setSavingUser(true);
        try {
            const pw = uForm.auto_password ? generateStrongPassword(10) : uForm.password.trim();
            if (!pw && !editUser?.id) {
                setSavingUser(false);
                return toast.error('Password is required for new users');
            }
            const payload: any = {
                user_type: uForm.user_type,
                linked_student_id: uForm.user_type === 'parent' || uForm.user_type === 'student' ? uForm.linked_student_id : null,
                linked_teacher_id: uForm.user_type === 'teacher' ? uForm.linked_teacher_id : null,
                username: uForm.username.trim(),
                full_name: uForm.full_name.trim() || null,
                email: uForm.email.trim() || null,
                phone: uForm.phone.trim() || null,
                is_active: uForm.is_active,
                password: pw || undefined,
            };

            const res = await fetch('/api/portal-users', {
                method: editUser?.id ? 'PUT' : 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(editUser?.id ? { ...payload, id: editUser.id } : payload),
            });
            const json = await res.json();
            if (!res.ok) throw new Error(json.error || 'Failed to save portal user');

            setShowUserModal(false);
            if (pw) {
                setGeneratedCreds([
                    {
                        username: uForm.username.trim(),
                        password: pw,
                        full_name: uForm.full_name.trim() || uForm.username.trim(),
                        role: uForm.user_type,
                        phone: uForm.phone.trim(),
                    },
                ]);
            }
            toast.success(editUser?.id ? 'Portal user updated!' : 'Portal user created!');
            await fetchAll();
        } catch (err: any) {
            toast.error(err?.message || 'Save failed');
        } finally {
            setSavingUser(false);
        }
    };

    const handleToggleStatus = async (u: PortalUser) => {
        const res = await fetch('/api/portal-users/toggle', {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ id: u.id, is_active: !u.is_active }),
        });
        if (res.ok) {
            toast.success(u.is_active ? `Suspended @${u.username}` : `Activated @${u.username}`);
            fetchAll();
        } else {
            toast.error('Failed to update status');
        }
    };

    const handleResetPassword = async (u: PortalUser, suppliedPw?: string) => {
        const newPw = suppliedPw || generateStrongPassword(10);
        const res = await fetch('/api/portal-users', {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                id: u.id,
                user_type: u.user_type,
                linked_student_id: u.linked_student_id || null,
                linked_teacher_id: u.linked_teacher_id || null,
                username: u.username,
                full_name: u.full_name || null,
                email: u.email || null,
                phone: u.phone || null,
                is_active: u.is_active,
                password: newPw,
            }),
        });
        if (!res.ok) {
            const j = await res.json().catch(() => ({}));
            toast.error(j.error || 'Password reset failed');
            return;
        }
        setGeneratedCreds([
            {
                username: u.username,
                password: newPw,
                full_name: u.full_name || u.username,
                role: u.user_type,
                phone: u.phone,
            },
        ]);
        toast.success(`Password reset for @${u.username}`);
    };

    const handleDeleteUser = async (u: PortalUser) => {
        if (!confirm(`Delete portal user @${u.username} permanently?`)) return;
        const res = await fetch(`/api/portal-users?id=${u.id}`, { method: 'DELETE' });
        if (res.ok) {
            toast.success(`Deleted @${u.username}`);
            setSelectedIds((prev) => { const n = new Set(prev); n.delete(u.id); return n; });
            if (dossierUser?.id === u.id) setDossierUser(null);
            fetchAll();
        }
    };

    // ── BULK ACTIONS ──────────────────────────────────────────────────────────
    const selectedUsers = useMemo(() => portalUsers.filter((u) => selectedIds.has(u.id)), [portalUsers, selectedIds]);

    const handleBulkActiveState = async (is_active: boolean) => {
        await Promise.all(
            selectedUsers.map((u) =>
                fetch('/api/portal-users/toggle', {
                    method: 'PATCH',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ id: u.id, is_active }),
                })
            )
        );
        toast.success(`${is_active ? 'Activated' : 'Suspended'} ${selectedUsers.length} accounts`);
        setSelectedIds(new Set());
        fetchAll();
    };

    const handleBulkDelete = async () => {
        if (!confirm(`Delete ${selectedUsers.length} selected portal accounts permanently?`)) return;
        await Promise.all(selectedUsers.map((u) => fetch(`/api/portal-users?id=${u.id}`, { method: 'DELETE' })));
        toast.success(`Deleted ${selectedUsers.length} accounts`);
        setSelectedIds(new Set());
        fetchAll();
    };

    // ── BULK AUTO-PROVISION MISSING ACCOUNTS ──────────────────────────────────
    const handleBulkProvision = async (items: any[]) => {
        if (!items.length) return;
        setProvBusy(true);
        const created: GeneratedCredentialItem[] = [];
        let failCount = 0;

        for (const item of items) {
            const pw = generateStrongPassword(10);
            let payload: any;
            let phone: string | null = null;
            let fullName = '';
            let username = '';

            if (provRole === 'teacher') {
                const t: PortalTeacherLite = item;
                fullName = `${t.first_name} ${t.last_name}`;
                username = `${t.first_name}.${t.last_name}.${t.id}`.toLowerCase().replace(/[^a-z0-9.]/g, '');
                phone = t.phone || null;
                payload = {
                    user_type: 'teacher',
                    linked_teacher_id: t.id,
                    username,
                    full_name: fullName,
                    phone,
                    email: t.email || null,
                    is_active: true,
                    password: pw,
                };
            } else {
                const s: PortalStudentLite = item;
                const admSlug = (s.admission_number || String(s.id)).toLowerCase().replace(/[^a-z0-9]/g, '');
                username = `${provRole}.${admSlug}`;
                fullName = provRole === 'parent' ? s.guardian_name || `Parent of ${s.first_name} ${s.last_name}` : `${s.first_name} ${s.last_name}`;
                phone = s.guardian_phone || null;
                payload = {
                    user_type: provRole,
                    linked_student_id: s.id,
                    username,
                    full_name: fullName,
                    phone,
                    email: s.guardian_email || null,
                    is_active: true,
                    password: pw,
                };
            }

            try {
                const res = await fetch('/api/portal-users', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(payload),
                });
                if (res.ok) {
                    created.push({ username, password: pw, full_name: fullName, role: provRole, phone });
                } else {
                    failCount++;
                }
            } catch {
                failCount++;
            }
        }

        setProvBusy(false);
        setProvSelected(new Set());
        if (created.length > 0) {
            toast.success(`Created ${created.length} portal accounts!${failCount ? ` (${failCount} skipped)` : ''}`);
            setGeneratedCreds(created);
            fetchAll();
        } else {
            toast.error('No accounts could be created (check duplicate usernames)');
        }
    };

    // ── NOTIFICATIONS & MULTI-CHILD HANDLERS ──────────────────────────────────
    const handleSendNotifications = async (opts: {
        mode: 'single' | 'broadcast' | 'selected' | 'role';
        portalUserId: number;
        roleTarget: PortalUserType;
        title: string;
        type: string;
        message: string;
    }) => {
        let rows: any[] = [];
        if (opts.mode === 'broadcast') {
            rows = [{ portal_user_id: null, title: opts.title, type: opts.type, message: opts.message || null }];
        } else if (opts.mode === 'single') {
            if (!opts.portalUserId) {
                toast.error('Select a target user');
                return;
            }
            const target = userByIdMap.get(opts.portalUserId);
            rows = [{ portal_user_id: opts.portalUserId, student_id: target?.linked_student_id || null, title: opts.title, type: opts.type, message: opts.message || null }];
        } else if (opts.mode === 'selected') {
            rows = selectedUsers.map((u) => ({ portal_user_id: u.id, student_id: u.linked_student_id || null, title: opts.title, type: opts.type, message: opts.message || null }));
        } else {
            rows = portalUsers
                .filter((u) => u.is_active && u.user_type === opts.roleTarget)
                .map((u) => ({ portal_user_id: u.id, student_id: u.linked_student_id || null, title: opts.title, type: opts.type, message: opts.message || null }));
        }

        if (!rows.length) {
            toast.error('No active target accounts matched');
            return;
        }
        const { error } = await supabase.from('school_portal_notifications').insert(rows);
        if (error) {
            toast.error(error.message);
            return;
        }
        toast.success(`Dispatched ${rows.length} notification${rows.length > 1 ? 's' : ''}!`);
        setShowNotifModal(false);
        fetchAll();
    };

    const handleAddChildLink = async (portalUserId: number, studentId: number, relationship: string) => {
        const { error } = await supabase.from('school_parent_students').insert([{ portal_user_id: portalUserId, student_id: studentId, relationship }]);
        if (error) toast.error(error.message);
        else { toast.success('Attached additional student to Parent!'); fetchAll(); }
    };

    const handleRemoveChildLink = async (linkId: number) => {
        const { error } = await supabase.from('school_parent_students').delete().eq('id', linkId);
        if (error) toast.error(error.message);
        else { toast.success('Removed child link'); fetchAll(); }
    };

    const handleHashLegacy = async () => {
        setHashingBusy(true);
        try {
            const res = await fetch('/api/portal-users/hash-existing', { method: 'POST' });
            const j = await res.json();
            if (!res.ok) throw new Error(j.error || 'Failed');
            toast.success(`Security scan done: ${j.upgraded || 0} upgraded, ${j.skipped || 0} already bcrypt.`);
        } catch (err: any) {
            toast.error(err?.message || 'Security scan error');
        } finally {
            setHashingBusy(false);
        }
    };

    // ── RENDER (FLUSH PEARL CANVAS + APK SCHOOL IMAGE CANOPY HEADER) ──────────
    return (
        <div
            className="-mx-3 sm:-mx-4 lg:-mx-6 -mt-3 -mb-6 px-3 sm:px-5 pt-2 pb-10 min-h-[calc(100vh-76px)]"
            style={{ background: 'linear-gradient(165deg, #ffffff 0%, #f3f8ff 45%, #eaf3fe 100%)' }}
        >
            {/* 1. APK-Style School Campus Canopy Hero Header */}
            <AlphaPortalsCanopyHeader
                school={school}
                totalUsers={portalUsers.length}
                activeUsers={portalUsers.filter((u) => u.is_active).length}
                unreadAlerts={notifications.filter((n) => !n.is_read).length}
                unprovisionedStudentsCount={unprovisionedStudentsParent.length}
                loading={loading}
                showKpis={showKpis}
                onToggleKpis={() => setShowKpis((v) => !v)}
                showAnalytics={showAnalytics}
                onToggleAnalytics={() => setShowAnalytics((v) => !v)}
                onOpenAddUser={openCreateModal}
                onOpenSendNotif={() => { setNotifInitialTarget(0); setShowNotifModal(true); }}
                onOpenProvisioning={() => setActiveTab('provisioning')}
                onOpenApkPreview={() => setShowApkPreview(true)}
                onExportExcel={() => {
                    toast.loading('Compiling 3-Sheet Portal Workbook...', { id: 'ptl-xlsx' });
                    generateUltraPortalsExcel(filteredUsers, notifications, school, filterRole === 'all' ? 'All Roles' : filterRole.toUpperCase())
                        .then(() => toast.success('Portal Excel Workbook Downloaded!', { id: 'ptl-xlsx' }))
                        .catch((e) => toast.error(e.message || 'Export failed', { id: 'ptl-xlsx' }));
                }}
                onExportCSV={() => { exportPortalUsersCSV(filteredUsers, school); toast.success('Portal accounts CSV downloaded'); }}
                onPrintCards={() => printPortalAccessCards(selectedUsers.length ? selectedUsers : pagedUsers, school)}
                onRefresh={fetchAll}
                onSwitchTab={(t) => setActiveTab(t)}
            />

            {/* 2. Toggleable 3D Orb & Wave KPI Deck */}
            {showKpis && (
                <PortalsKpiDeck
                    users={portalUsers}
                    notifications={notifications}
                    filterRole={filterRole}
                    filterStatus={filterStatus}
                    onQuickFilterRole={(r) => { setActiveTab('users'); setFilterRole(r); setPage(1); }}
                    onQuickFilterStatus={(s) => { setActiveTab('users'); setFilterStatus(s); setPage(1); }}
                    onSwitchTab={(t) => setActiveTab(t)}
                />
            )}

            {/* 3. Collapsible Analytics & Bcrypt Security Drawer */}
            {showAnalytics && (
                <PortalsAnalyticsDrawer
                    users={portalUsers}
                    notifications={notifications}
                    onHashLegacyPasswords={handleHashLegacy}
                    hashingBusy={hashingBusy}
                />
            )}

            {/* 4. Sub-Module Navigation Tabs */}
            <div className="bg-white/90 border border-blue-200/75 rounded-2xl p-1.5 mb-3 flex flex-wrap items-center gap-1.5 w-fit shadow-2xs">
                {[
                    { key: 'users', label: `Portal Users (${portalUsers.length})`, icon: FiUsers },
                    { key: 'notifications', label: `Notifications (${notifications.length})`, icon: FiBell },
                    { key: 'activity', label: `Login Audit (${activityLogs.length})`, icon: FiActivity },
                    { key: 'provisioning', label: `Missing Accounts (+${unprovisionedStudentsParent.length})`, icon: FiZap },
                ].map((t) => (
                    <button
                        key={t.key}
                        type="button"
                        onClick={() => setActiveTab(t.key as any)}
                        className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-extrabold transition-all cursor-pointer ${
                            activeTab === t.key
                                ? 'bg-gradient-to-r from-blue-700 to-indigo-700 text-white shadow-xs'
                                : 'text-slate-600 hover:bg-slate-100'
                        }`}
                    >
                        <t.icon size={13} /> {t.label}
                    </button>
                ))}
            </div>

            {/* ══ TAB 1: PREMIUM PORTAL USERS DATAGRID + PAGINATION ══ */}
            {activeTab === 'users' && (
                <UltraPortalsDatagrid
                    loading={loading}
                    filteredUsers={filteredUsers}
                    pagedUsers={pagedUsers}
                    totalUsers={portalUsers.length}
                    unreadByUserId={unreadByUserId}
                    search={search}
                    onSearchChange={(q) => { setSearch(q); setPage(1); }}
                    filterRole={filterRole}
                    onFilterRoleChange={(r) => { setFilterRole(r); setPage(1); }}
                    filterStatus={filterStatus}
                    onFilterStatusChange={(s) => { setFilterStatus(s); setPage(1); }}
                    filterLoginState={filterLoginState}
                    onFilterLoginStateChange={(l) => { setFilterLoginState(l); setPage(1); }}
                    sortField={sortField}
                    sortDir={sortDir}
                    onSortChange={(f) => {
                        if (sortField === f) setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
                        else { setSortField(f); setSortDir('asc'); }
                    }}
                    visibleCols={visibleCols}
                    onToggleCol={(k) => setVisibleCols((prev) => ({ ...prev, [k]: !prev[k] }))}
                    onResetCols={() => setVisibleCols({ ...DEFAULT_PORTAL_COLS })}
                    viewMode={viewMode}
                    onViewModeChange={setViewMode}
                    page={safePage}
                    perPage={perPage}
                    totalPages={totalPages}
                    onPageChange={setPage}
                    onPerPageChange={(n) => { setPerPage(n); setPage(1); }}
                    selectedIds={selectedIds}
                    onToggleSelect={(id) =>
                        setSelectedIds((prev) => {
                            const n = new Set(prev);
                            if (n.has(id)) n.delete(id);
                            else n.add(id);
                            return n;
                        })
                    }
                    onSelectPage={() => {
                        const allSel = pagedUsers.length > 0 && pagedUsers.every((u) => selectedIds.has(u.id));
                        setSelectedIds((prev) => {
                            const n = new Set(prev);
                            pagedUsers.forEach((u) => (allSel ? n.delete(u.id) : n.add(u.id)));
                            return n;
                        });
                    }}
                    onClearSelection={() => setSelectedIds(new Set())}
                    onBulkActivate={() => handleBulkActiveState(true)}
                    onBulkDisable={() => handleBulkActiveState(false)}
                    onBulkNotify={() => { setNotifInitialTarget(0); setShowNotifModal(true); }}
                    onBulkExportExcel={() => generateUltraPortalsExcel(selectedUsers, notifications, school, `${selectedUsers.length} Selected`)}
                    onBulkDelete={handleBulkDelete}
                    onViewDossier={(u) => setDossierUser(u)}
                    onEditUser={openEditModal}
                    onToggleUserStatus={handleToggleStatus}
                    onQuickResetPassword={(u) => {
                        if (confirm(`Generate & apply a new 10-character password for @${u.username}?`)) {
                            handleResetPassword(u);
                        }
                    }}
                    onNotifyUser={(u) => { setNotifInitialTarget(u.id); setShowNotifModal(true); }}
                    onPrintSinglePass={(u) => printPortalAccessCards([u], school)}
                    onDeleteUser={handleDeleteUser}
                />
            )}

            {/* ══ TAB 2: NOTIFICATIONS & BROADCASTS (PAGINATED DATAGRID) ══ */}
            {activeTab === 'notifications' && (
                <div className="space-y-2.5">
                    <div className="bg-white border border-blue-200/75 rounded-2xl p-3 flex flex-wrap items-center justify-between gap-2 shadow-2xs">
                        <div className="flex flex-wrap items-center gap-2 flex-1">
                            <div className="relative flex-1 min-w-[200px]">
                                <FiSearch size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                                <input
                                    value={notifSearch}
                                    onChange={(e) => { setNotifSearch(e.target.value); setNotifPage(1); }}
                                    placeholder="Search notification title or message..."
                                    className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold outline-none focus:border-blue-500"
                                />
                            </div>
                            <select
                                value={notifTypeFilter}
                                onChange={(e) => { setNotifTypeFilter(e.target.value); setNotifPage(1); }}
                                className="px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-700"
                            >
                                <option value="all">All Categories</option>
                                {Object.keys(NOTIF_TYPE_CFG).map((t) => (
                                    <option key={t} value={t}>{NOTIF_TYPE_CFG[t].label}</option>
                                ))}
                            </select>
                        </div>
                        <button
                            type="button"
                            onClick={() => { setNotifInitialTarget(0); setShowNotifModal(true); }}
                            className="px-3.5 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-extrabold cursor-pointer"
                        >
                            + Compose Alert
                        </button>
                    </div>

                    <div className="bg-white border border-blue-200/80 rounded-2xl shadow-2xs overflow-hidden">
                        <div className="overflow-x-auto">
                            <table className="w-full border-collapse">
                                <thead>
                                    <tr className="bg-gradient-to-r from-[#eff5ff] to-[#ecfdf5] border-b border-blue-200">
                                        {['Sent', 'Category', 'Title', 'Message', 'Recipient', 'Read', 'Action'].map((h) => (
                                            <th key={h} className="py-3 px-3.5 text-left text-[10px] font-black uppercase tracking-wider text-slate-600">{h}</th>
                                        ))}
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100 text-xs">
                                    {pagedNotifs.map((n) => {
                                        const cfg = NOTIF_TYPE_CFG[n.type] || NOTIF_TYPE_CFG.info;
                                        const targetUser = n.portal_user_id ? userByIdMap.get(n.portal_user_id) : null;
                                        return (
                                            <tr key={n.id} className="hover:bg-blue-50/40">
                                                <td className="py-2.5 px-3.5 whitespace-nowrap font-semibold text-slate-500">
                                                    {new Date(n.created_at).toLocaleDateString('en-KE')}
                                                </td>
                                                <td className="py-2.5 px-3.5 whitespace-nowrap">
                                                    <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold border" style={{ background: cfg.bg, color: cfg.color, borderColor: cfg.border }}>
                                                        {cfg.emoji} {cfg.label}
                                                    </span>
                                                </td>
                                                <td className="py-2.5 px-3.5 font-bold text-slate-900">{n.title}</td>
                                                <td className="py-2.5 px-3.5 text-slate-600 max-w-xs truncate">{n.message || '—'}</td>
                                                <td className="py-2.5 px-3.5 whitespace-nowrap font-semibold text-slate-700">
                                                    {targetUser ? `${targetUser.full_name || targetUser.username}` : '📢 School Broadcast'}
                                                </td>
                                                <td className="py-2.5 px-3.5 whitespace-nowrap">
                                                    {n.is_read ? (
                                                        <span className="text-emerald-700 font-bold inline-flex items-center gap-1"><FiCheck size={12} /> Read</span>
                                                    ) : (
                                                        <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-black">Unread</span>
                                                    )}
                                                </td>
                                                <td className="py-2.5 px-3.5">
                                                    <button
                                                        type="button"
                                                        onClick={async () => {
                                                            await supabase.from('school_portal_notifications').delete().eq('id', n.id);
                                                            toast.success('Notification removed');
                                                            fetchAll();
                                                        }}
                                                        className="p-1.5 rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-100 cursor-pointer"
                                                    >
                                                        <FiTrash2 size={12} />
                                                    </button>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                        {notifTotalPages > 1 && (
                            <div className="px-4 py-2.5 bg-slate-50 border-t border-slate-100 flex items-center justify-between text-xs font-bold text-slate-600">
                                <span>Page {Math.min(notifPage, notifTotalPages)} of {notifTotalPages}</span>
                                <div className="flex gap-1">
                                    <button type="button" disabled={notifPage <= 1} onClick={() => setNotifPage((p) => p - 1)} className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 disabled:opacity-40 cursor-pointer">
                                        <FiChevronLeft size={13} />
                                    </button>
                                    <button type="button" disabled={notifPage >= notifTotalPages} onClick={() => setNotifPage((p) => p + 1)} className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 disabled:opacity-40 cursor-pointer">
                                        <FiChevronRight size={13} />
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* ══ TAB 3: LIVE LOGIN AUDIT FEED ══ */}
            {activeTab === 'activity' && (
                <div className="bg-white border border-blue-200/80 rounded-2xl shadow-2xs overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full border-collapse">
                            <thead>
                                <tr className="bg-gradient-to-r from-[#eff5ff] to-[#ecfdf5] border-b border-blue-200">
                                    {['Timestamp', 'Account', 'Role', 'Action', 'Details', 'IP Address'].map((h) => (
                                        <th key={h} className="py-3 px-3.5 text-left text-[10px] font-black uppercase tracking-wider text-slate-600">{h}</th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 text-xs">
                                {pagedLogs.length === 0 ? (
                                    <tr>
                                        <td colSpan={6} className="py-12 text-center text-slate-400 font-semibold">No portal login logs recorded yet.</td>
                                    </tr>
                                ) : (
                                    pagedLogs.map((log) => {
                                        const u = userByIdMap.get(log.portal_user_id);
                                        const cfg = u ? PORTAL_ROLE_CONFIG[u.user_type] : null;
                                        return (
                                            <tr key={log.id} className="hover:bg-blue-50/40">
                                                <td className="py-2.5 px-3.5 whitespace-nowrap font-semibold text-slate-600">
                                                    {new Date(log.created_at).toLocaleString('en-KE')} ({formatRelativeDate(log.created_at)})
                                                </td>
                                                <td className="py-2.5 px-3.5 font-bold text-slate-900">
                                                    {u ? `${u.full_name || u.username} (@${u.username})` : `User #${log.portal_user_id}`}
                                                </td>
                                                <td className="py-2.5 px-3.5">
                                                    {cfg ? (
                                                        <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold border" style={{ background: cfg.bg, color: cfg.color, borderColor: cfg.border }}>
                                                            {cfg.label}
                                                        </span>
                                                    ) : '—'}
                                                </td>
                                                <td className="py-2.5 px-3.5 font-mono font-bold text-blue-700">{log.action || 'login'}</td>
                                                <td className="py-2.5 px-3.5 text-slate-500 max-w-xs truncate">
                                                    {log.details ? JSON.stringify(log.details) : '—'}
                                                </td>
                                                <td className="py-2.5 px-3.5 font-mono text-slate-500">{log.ip_address || '—'}</td>
                                            </tr>
                                        );
                                    })
                                )}
                            </tbody>
                        </table>
                    </div>
                    {activityTotalPages > 1 && (
                        <div className="px-4 py-2.5 bg-slate-50 border-t border-slate-100 flex items-center justify-between text-xs font-bold text-slate-600">
                            <span>Page {Math.min(activityPage, activityTotalPages)} of {activityTotalPages}</span>
                            <div className="flex gap-1">
                                <button type="button" disabled={activityPage <= 1} onClick={() => setActivityPage((p) => p - 1)} className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 disabled:opacity-40 cursor-pointer"><FiChevronLeft size={13} /></button>
                                <button type="button" disabled={activityPage >= activityTotalPages} onClick={() => setActivityPage((p) => p + 1)} className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 disabled:opacity-40 cursor-pointer"><FiChevronRight size={13} /></button>
                            </div>
                        </div>
                    )}
                </div>
            )}

            {/* ══ TAB 4: BULK AUTO-PROVISION MISSING ACCOUNTS ══ */}
            {activeTab === 'provisioning' && (
                <div className="space-y-2.5">
                    <div className="bg-white border border-blue-200/80 rounded-2xl p-3.5 flex flex-wrap items-center justify-between gap-2 shadow-2xs">
                        <div className="flex flex-wrap items-center gap-1.5">
                            {[
                                { k: 'parent', l: `Students Missing Parent Account (${unprovisionedStudentsParent.length})` },
                                { k: 'student', l: `Students Missing Student Account (${unprovisionedStudentsSelf.length})` },
                                { k: 'teacher', l: `Teachers Missing Account (${unprovisionedTeachers.length})` },
                            ].map((opt) => (
                                <button
                                    key={opt.k}
                                    type="button"
                                    onClick={() => { setProvRole(opt.k as any); setProvPage(1); setProvSelected(new Set()); }}
                                    className={`px-3 py-1.5 rounded-xl text-xs font-extrabold border cursor-pointer ${
                                        provRole === opt.k ? 'bg-blue-700 text-white border-blue-800' : 'bg-slate-50 text-slate-600 border-slate-200'
                                    }`}
                                >
                                    {opt.l}
                                </button>
                            ))}
                        </div>
                        <button
                            type="button"
                            disabled={provBusy || (provSelected.size === 0 && pagedProv.length === 0)}
                            onClick={() => {
                                const targets = provSelected.size > 0
                                    ? provPool.filter((x: any) => provSelected.has(x.id))
                                    : pagedProv;
                                handleBulkProvision(targets);
                            }}
                            className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold cursor-pointer disabled:opacity-50"
                        >
                            <FiUserPlus size={13} className="inline mr-1" />
                            {provBusy
                                ? 'Creating Accounts...'
                                : provSelected.size > 0
                                  ? `Auto-Create ${provSelected.size} Selected`
                                  : `Auto-Create Page (${pagedProv.length})`}
                        </button>
                    </div>

                    <div className="bg-white border border-blue-200/80 rounded-2xl shadow-2xs overflow-hidden">
                        <div className="overflow-x-auto">
                            <table className="w-full border-collapse">
                                <thead>
                                    <tr className="bg-gradient-to-r from-[#eff5ff] to-[#ecfdf5] border-b border-blue-200">
                                        <th className="py-3 px-3 w-10 text-center">
                                            <input
                                                type="checkbox"
                                                checked={pagedProv.length > 0 && pagedProv.every((r: any) => provSelected.has(r.id))}
                                                onChange={() => {
                                                    const allSel = pagedProv.length > 0 && pagedProv.every((r: any) => provSelected.has(r.id));
                                                    setProvSelected((prev) => {
                                                        const n = new Set(prev);
                                                        pagedProv.forEach((r: any) => (allSel ? n.delete(r.id) : n.add(r.id)));
                                                        return n;
                                                    });
                                                }}
                                            />
                                        </th>
                                        {['Name', 'Adm / TSC No', 'Class / Dept', 'Contact / Guardian', 'Proposed Username', 'Action'].map((h) => (
                                            <th key={h} className="py-3 px-3 text-left text-[10px] font-black uppercase tracking-wider text-slate-600">{h}</th>
                                        ))}
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100 text-xs">
                                    {pagedProv.length === 0 ? (
                                        <tr>
                                            <td colSpan={7} className="py-12 text-center text-emerald-700 font-extrabold">
                                                All active records already have {provRole} portal accounts!
                                            </td>
                                        </tr>
                                    ) : (
                                        pagedProv.map((row: any) => {
                                            const isTeacher = provRole === 'teacher';
                                            const proposed = isTeacher
                                                ? `${row.first_name}.${row.last_name}.${row.id}`.toLowerCase().replace(/[^a-z0-9.]/g, '')
                                                : `${provRole}.${(row.admission_number || String(row.id)).toLowerCase().replace(/[^a-z0-9]/g, '')}`;
                                            return (
                                                <tr key={row.id} className="hover:bg-blue-50/40">
                                                    <td className="py-2.5 px-3 text-center">
                                                        <input
                                                            type="checkbox"
                                                            checked={provSelected.has(row.id)}
                                                            onChange={() =>
                                                                setProvSelected((prev) => {
                                                                    const n = new Set(prev);
                                                                    if (n.has(row.id)) n.delete(row.id);
                                                                    else n.add(row.id);
                                                                    return n;
                                                                })
                                                            }
                                                        />
                                                    </td>
                                                    <td className="py-2.5 px-3 font-bold text-slate-900">{row.last_name}, {row.first_name}</td>
                                                    <td className="py-2.5 px-3 font-mono text-slate-700">{isTeacher ? row.tsc_number || `#${row.id}` : row.admission_number}</td>
                                                    <td className="py-2.5 px-3 text-slate-600">{isTeacher ? row.department || 'Teaching Staff' : row.school_forms?.form_name || '—'}</td>
                                                    <td className="py-2.5 px-3 text-slate-600">{isTeacher ? row.phone || '—' : `${row.guardian_name || 'Parent'} (${row.guardian_phone || 'No phone'})`}</td>
                                                    <td className="py-2.5 px-3 font-mono font-bold text-blue-700">@{proposed}</td>
                                                    <td className="py-2.5 px-3">
                                                        <button
                                                            type="button"
                                                            disabled={provBusy}
                                                            onClick={() => handleBulkProvision([row])}
                                                            className="px-3 py-1 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-800 border border-blue-200 text-[11px] font-extrabold cursor-pointer"
                                                        >
                                                            + Create Now
                                                        </button>
                                                    </td>
                                                </tr>
                                            );
                                        })
                                    )}
                                </tbody>
                            </table>
                        </div>
                        {provTotalPages > 1 && (
                            <div className="px-4 py-2.5 bg-slate-50 border-t border-slate-100 flex items-center justify-between text-xs font-bold text-slate-600">
                                <span>Page {Math.min(provPage, provTotalPages)} of {provTotalPages} ({provPool.length} pending)</span>
                                <div className="flex gap-1">
                                    <button type="button" disabled={provPage <= 1} onClick={() => setProvPage((p) => p - 1)} className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 disabled:opacity-40 cursor-pointer"><FiChevronLeft size={13} /></button>
                                    <button type="button" disabled={provPage >= provTotalPages} onClick={() => setProvPage((p) => p + 1)} className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 disabled:opacity-40 cursor-pointer"><FiChevronRight size={13} /></button>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* ── MODALS ── */}
            {showUserModal && (
                <PortalUserFormModal
                    editItem={editUser}
                    form={uForm}
                    onChange={(patch) => setUForm((prev) => ({ ...prev, ...patch }))}
                    students={students}
                    teachers={teachers}
                    saving={savingUser}
                    onSave={handleSaveUser}
                    onClose={() => setShowUserModal(false)}
                />
            )}

            {dossierUser && (
                <PortalDossier360Modal
                    user={dossierUser}
                    school={school}
                    students={students}
                    parentLinks={parentLinks.filter((l) => l.portal_user_id === dossierUser.id)}
                    activityLogs={activityLogs.filter((l) => l.portal_user_id === dossierUser.id)}
                    userNotifications={notifications.filter((n) => n.portal_user_id === dossierUser.id)}
                    onClose={() => setDossierUser(null)}
                    onEdit={() => {
                        const target = dossierUser;
                        setDossierUser(null);
                        openEditModal(target);
                    }}
                    onToggleStatus={() => handleToggleStatus(dossierUser)}
                    onResetPassword={handleResetPassword}
                    onAddChildLink={handleAddChildLink}
                    onRemoveChildLink={handleRemoveChildLink}
                    onSendDirectNotification={(u) => {
                        setDossierUser(null);
                        setNotifInitialTarget(u.id);
                        setShowNotifModal(true);
                    }}
                />
            )}

            {showApkPreview && (
                <ApkBrandingPreviewModal school={school} onClose={() => setShowApkPreview(false)} />
            )}

            {showNotifModal && (
                <NotificationDispatchModal
                    users={portalUsers}
                    initialTargetId={notifInitialTarget}
                    selectedUserIds={Array.from(selectedIds)}
                    onClose={() => setShowNotifModal(false)}
                    onSend={handleSendNotifications}
                />
            )}

            {generatedCreds && (
                <GeneratedCredentialsModal
                    credentials={generatedCreds}
                    school={school}
                    onClose={() => setGeneratedCreds(null)}
                />
            )}
        </div>
    );
}
