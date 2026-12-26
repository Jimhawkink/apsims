'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { supabase } from '@/lib/supabase';
import toast from 'react-hot-toast';
import {
    StaffMember,
    StaffType,
    StaffFormState,
    StaffHRContextData,
    SchoolProfile,
    SortField,
    SortDir,
    ColumnKey,
    DEFAULT_VISIBLE_COLS,
    emptyStaffForm,
    staffKey,
    getTableForStaffType,
    buildPayloadForStaffType,
    saveStaffWithSchemaFallback,
    evaluateCompliance,
    getStaffHireDate,
    normalizePayrollType,
} from '@/components/hr-staff/staff-types';
import {
    generateUltraStaffExcel,
    exportStaffCSV,
    printStaffDirectoryHTML,
    printIndividualStaffDossier,
} from '@/components/hr-staff/UltraStaffExcelExport';
import {
    AlphaHRCanopyHeader,
    HRKpiDeck,
    HRWorkforceAnalyticsDrawer,
} from '@/components/hr-staff/UltraStaffPrimitives';
import UltraStaffDatagrid from '@/components/hr-staff/UltraStaffDatagrid';
import {
    StaffFormModal,
    StaffDossier360Modal,
    StaffImportCSVModal,
    BulkOpsModal,
    BatchAttendanceModal,
    QuickLeaveModal,
} from '@/components/hr-staff/UltraStaffModals';

const EMPTY_HR_CONTEXT: StaffHRContextData = {
    payrollByKey: {},
    advancesByKey: {},
    loansByTeacherId: {},
    leavesByTeacherId: {},
    appraisalsByTeacherId: {},
    cpdByTeacherId: {},
    disciplineByTeacherId: {},
    todayAttendanceByKey: {},
    attendanceHistoryByKey: {},
    subjectsByTeacherId: {},
    classesByTeacherId: {},
};

export default function StaffDirectoryPage() {
    const [allStaff, setAllStaff] = useState<StaffMember[]>([]);
    const [school, setSchool] = useState<SchoolProfile>({});
    const [hrContext, setHrContext] = useState<StaffHRContextData>(EMPTY_HR_CONTEXT);
    const [loading, setLoading] = useState(true);

    // Search, filters & sorting
    const [search, setSearch] = useState('');
    const [filterType, setFilterType] = useState<'all' | StaffType>('all');
    const [filterStatus, setFilterStatus] = useState('all');
    const [filterDept, setFilterDept] = useState('all');
    const [filterCompliance, setFilterCompliance] = useState<'all' | 'complete' | 'incomplete'>('all');
    const [sortField, setSortField] = useState<SortField>('name');
    const [sortDir, setSortDir] = useState<SortDir>('asc');

    // View & layout toggles
    const [viewMode, setViewMode] = useState<'table' | 'cards'>('table');
    const [showKpis, setShowKpis] = useState(true);
    const [showAnalytics, setShowAnalytics] = useState(false);
    const [visibleCols, setVisibleCols] = useState<Record<ColumnKey, boolean>>({ ...DEFAULT_VISIBLE_COLS });

    // Pagination & selection
    const [page, setPage] = useState(1);
    const [perPage, setPerPage] = useState(15);
    const [selectedKeys, setSelectedKeys] = useState<Set<string>>(new Set());

    // Modals state
    const [showFormModal, setShowFormModal] = useState(false);
    const [editingId, setEditingId] = useState<number | null>(null);
    const [editingType, setEditingType] = useState<StaffType>('teacher');
    const [newStaffType, setNewStaffType] = useState<StaffType>('teacher');
    const [form, setForm] = useState<StaffFormState>({ ...emptyStaffForm });
    const [step, setStep] = useState(1);
    const [saving, setSaving] = useState(false);

    const [viewStaff, setViewStaff] = useState<StaffMember | null>(null);
    const [showImportModal, setShowImportModal] = useState(false);
    const [showBulkModal, setShowBulkModal] = useState(false);
    const [showBatchAttendance, setShowBatchAttendance] = useState(false);
    const [leaveTarget, setLeaveTarget] = useState<StaffMember | null>(null);

    // ── FETCH ALL STAFF + SCHOOL DETAILS + LIVE HR ECOSYSTEM DATA ─────────────
    const fetchAll = useCallback(async () => {
        setLoading(true);
        try {
            const todayIso = new Date().toISOString().slice(0, 10);
            const [
                tRes,
                sRes,
                subRes,
                schoolRes,
                payRes,
                advRes,
                loansRes,
                leavesRes,
                appRes,
                cpdRes,
                discRes,
                attRes,
                subjTeachersRes,
                subjectsRes,
                classesRes,
                formsRes,
                streamsRes,
            ] = await Promise.all([
                supabase.from('school_teachers').select('*').order('first_name'),
                supabase.from('school_support_teachers').select('*').order('first_name'),
                supabase.from('school_subordinate_staff').select('*').order('first_name'),
                supabase.from('school_details').select('*').limit(5),
                supabase.from('school_payroll').select('*').order('created_at', { ascending: false }).limit(500),
                supabase.from('school_salary_advances').select('*').order('created_at', { ascending: false }).limit(300),
                supabase.from('school_staff_loans').select('*').order('disbursed_date', { ascending: false }).limit(300),
                supabase.from('teacher_leaves').select('*').order('created_at', { ascending: false }).limit(400),
                supabase.from('teacher_appraisals').select('*').order('created_at', { ascending: false }).limit(300),
                supabase.from('teacher_cpd').select('*').order('start_date', { ascending: false }).limit(300),
                supabase.from('school_staff_discipline_cases').select('*').order('created_at', { ascending: false }).limit(300),
                supabase.from('school_staff_attendance').select('*').order('attendance_date', { ascending: false }).limit(600),
                supabase.from('school_subject_teachers').select('*').limit(500),
                supabase.from('school_subjects').select('id, subject_name'),
                supabase.from('school_classes').select('*'),
                supabase.from('school_forms').select('id, form_name'),
                supabase.from('school_streams').select('id, stream_name'),
            ]);

            const toMember = (arr: any[], type: StaffType, label: string): StaffMember[] =>
                (arr || []).map((t) => ({
                    ...t,
                    basic_salary: Number(t.basic_salary || 0),
                    gender: t.gender || 'Male',
                    status: t.status || 'Active',
                    _type: type,
                    _typeLabel: label,
                }));

            const mergedStaff: StaffMember[] = [
                ...toMember(tRes.data || [], 'teacher', 'TSC Teacher'),
                ...toMember(sRes.data || [], 'support', 'Support Teacher'),
                ...toMember(subRes.data || [], 'subordinate', 'Support Staff'),
            ];
            setAllStaff(mergedStaff);

            const prefSchool =
                (schoolRes.data || []).find((d: any) => d.section !== 'primary') ||
                (schoolRes.data || [])[0] ||
                {};
            setSchool(prefSchool);

            // Build lookup maps cleanly without assumptions
            const subjNameMap = new Map<number, string>();
            (subjectsRes.data || []).forEach((sb: any) => subjNameMap.set(sb.id, sb.subject_name));
            const formNameMap = new Map<number, string>();
            (formsRes.data || []).forEach((f: any) => formNameMap.set(f.id, f.form_name));
            const streamNameMap = new Map<number, string>();
            (streamsRes.data || []).forEach((st: any) => streamNameMap.set(st.id, st.stream_name));

            const subjectsByTeacherId: Record<number, string[]> = {};
            (subjTeachersRes.data || []).forEach((row: any) => {
                if (!row.teacher_id) return;
                const name = subjNameMap.get(row.subject_id);
                if (!name) return;
                if (!subjectsByTeacherId[row.teacher_id]) subjectsByTeacherId[row.teacher_id] = [];
                if (!subjectsByTeacherId[row.teacher_id].includes(name)) {
                    subjectsByTeacherId[row.teacher_id].push(name);
                }
            });

            const classesByTeacherId: Record<number, string[]> = {};
            (classesRes.data || []).forEach((c: any) => {
                if (!c.teacher_id) return;
                const label = `${formNameMap.get(c.form_id) || 'Form'} ${streamNameMap.get(c.stream_id) || ''}`.trim();
                if (!classesByTeacherId[c.teacher_id]) classesByTeacherId[c.teacher_id] = [];
                if (!classesByTeacherId[c.teacher_id].includes(label)) {
                    classesByTeacherId[c.teacher_id].push(label);
                }
            });

            const mapTypeKey = (rawType: string, rawId: any) => {
                const lower = String(rawType || '').toLowerCase();
                const normType: StaffType = lower.includes('sub')
                    ? 'subordinate'
                    : lower.includes('sup')
                      ? 'support'
                      : 'teacher';
                return `${normType}:${rawId}`;
            };

            const payrollByKey: Record<string, any[]> = {};
            (payRes.data || []).forEach((p: any) => {
                const k = mapTypeKey(p.staff_type, p.staff_id);
                if (!payrollByKey[k]) payrollByKey[k] = [];
                payrollByKey[k].push(p);
            });

            const advancesByKey: Record<string, any[]> = {};
            (advRes.data || []).forEach((a: any) => {
                const matchStaff = mergedStaff.find(
                    (m) => String(m.id) === String(a.staff_id) && (!a.staff_name || `${m.first_name} ${m.last_name}`.toLowerCase() === String(a.staff_name).toLowerCase())
                );
                const k = matchStaff ? staffKey(matchStaff) : `teacher:${a.staff_id}`;
                if (!advancesByKey[k]) advancesByKey[k] = [];
                advancesByKey[k].push(a);
            });

            const groupByTeacher = (rows: any[] | null) => {
                const map: Record<number, any[]> = {};
                (rows || []).forEach((r: any) => {
                    if (!r.teacher_id) return;
                    if (!map[r.teacher_id]) map[r.teacher_id] = [];
                    map[r.teacher_id].push(r);
                });
                return map;
            };

            const todayAttendanceByKey: Record<string, any> = {};
            const attendanceHistoryByKey: Record<string, any[]> = {};
            (attRes.data || []).forEach((a: any) => {
                const k = mapTypeKey(a.staff_type, a.staff_id);
                if (!attendanceHistoryByKey[k]) attendanceHistoryByKey[k] = [];
                attendanceHistoryByKey[k].push(a);
                if (a.attendance_date === todayIso && !todayAttendanceByKey[k]) {
                    todayAttendanceByKey[k] = a;
                }
            });

            setHrContext({
                payrollByKey,
                advancesByKey,
                loansByTeacherId: groupByTeacher(loansRes.data),
                leavesByTeacherId: groupByTeacher(leavesRes.data),
                appraisalsByTeacherId: groupByTeacher(appRes.data),
                cpdByTeacherId: groupByTeacher(cpdRes.data),
                disciplineByTeacherId: groupByTeacher(discRes.data),
                todayAttendanceByKey,
                attendanceHistoryByKey,
                subjectsByTeacherId,
                classesByTeacherId,
            });
        } catch (err: any) {
            toast.error(err?.message || 'Failed to load staff directory');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchAll();
    }, [fetchAll]);

    // ── DERIVED LISTS, FILTERING & SORTING ────────────────────────────────────
    const departmentsList = useMemo(() => {
        const set = new Set<string>();
        allStaff.forEach((s) => {
            if (s.department?.trim()) set.add(s.department.trim());
        });
        return Array.from(set).sort();
    }, [allStaff]);

    const incompleteCount = useMemo(
        () => allStaff.filter((s) => !evaluateCompliance(s).complete).length,
        [allStaff]
    );

    const activeCount = useMemo(() => allStaff.filter((s) => s.status === 'Active').length, [allStaff]);

    const filteredStaff = useMemo(() => {
        const q = search.trim().toLowerCase();
        const items = allStaff.filter((s) => {
            const matchSearch =
                !q ||
                [
                    s.first_name,
                    s.middle_name,
                    s.last_name,
                    `${s.first_name} ${s.last_name}`,
                    s.email,
                    s.phone,
                    s.tsc_number,
                    s.staff_no,
                    s.id_number,
                    s.department,
                    s.designation,
                    s.role,
                    s.kra_pin,
                ].some((v) => v && String(v).toLowerCase().includes(q));
            if (!matchSearch) return false;
            if (filterType !== 'all' && s._type !== filterType) return false;
            if (filterStatus !== 'all' && s.status !== filterStatus) return false;
            if (filterDept !== 'all' && (s.department || '').trim() !== filterDept) return false;
            if (filterCompliance !== 'all') {
                const ok = evaluateCompliance(s).complete;
                if (filterCompliance === 'complete' && !ok) return false;
                if (filterCompliance === 'incomplete' && ok) return false;
            }
            return true;
        });

        return [...items].sort((a, b) => {
            let cmp = 0;
            if (sortField === 'name') {
                cmp = `${a.first_name} ${a.last_name}`.localeCompare(`${b.first_name} ${b.last_name}`);
            } else if (sortField === 'type') {
                cmp = a._type.localeCompare(b._type);
            } else if (sortField === 'department') {
                cmp = (a.department || '').localeCompare(b.department || '');
            } else if (sortField === 'salary') {
                cmp = Number(a.basic_salary || 0) - Number(b.basic_salary || 0);
            } else if (sortField === 'hire_date') {
                cmp = getStaffHireDate(a).localeCompare(getStaffHireDate(b));
            } else if (sortField === 'status') {
                cmp = (a.status || '').localeCompare(b.status || '');
            } else if (sortField === 'compliance') {
                cmp = evaluateCompliance(a).score - evaluateCompliance(b).score;
            }
            return sortDir === 'asc' ? cmp : -cmp;
        });
    }, [allStaff, search, filterType, filterStatus, filterDept, filterCompliance, sortField, sortDir]);

    const totalPages = Math.max(1, Math.ceil(filteredStaff.length / perPage));
    const safePage = Math.min(page, totalPages);
    const paginatedStaff = useMemo(
        () => filteredStaff.slice((safePage - 1) * perPage, safePage * perPage),
        [filteredStaff, safePage, perPage]
    );

    const filterSummaryText = useMemo(() => {
        const parts: string[] = [];
        if (filterType !== 'all') parts.push(filterType.toUpperCase());
        if (filterDept !== 'all') parts.push(filterDept);
        if (filterStatus !== 'all') parts.push(filterStatus);
        if (filterCompliance !== 'all') parts.push(filterCompliance === 'complete' ? '100% Compliant' : 'Incomplete');
        return parts.length ? parts.join(' · ') : 'All Workforce';
    }, [filterType, filterDept, filterStatus, filterCompliance]);

    // ── CRUD HANDLERS ─────────────────────────────────────────────────────────
    const openAdd = () => {
        setForm({ ...emptyStaffForm });
        setEditingId(null);
        setNewStaffType('teacher');
        setStep(1);
        setShowFormModal(true);
    };

    const openEdit = (s: StaffMember, initialStep = 1) => {
        setForm({
            first_name: s.first_name || '',
            middle_name: s.middle_name || '',
            last_name: s.last_name || '',
            email: s.email || '',
            phone: s.phone || '',
            gender: s.gender || 'Male',
            id_number: s.id_number || '',
            qualification: s.qualification || '',
            specialization: s.specialization || '',
            department: s.department || '',
            designation: s.designation || '',
            role: s.role || '',
            basic_salary: Number(s.basic_salary || 0),
            status: s.status || 'Active',
            staff_no: s.staff_no || '',
            tsc_number: s.tsc_number || '',
            date_of_employment: getStaffHireDate(s),
            contract_type: s.contract_type || s.employment_type || 'Permanent',
            bank_name: s.bank_name || '',
            bank_account: s.bank_account || '',
            kra_pin: s.kra_pin || '',
            nhif_no: s.nhif_no || '',
            nssf_no: s.nssf_no || '',
            emergency_contact_name: s.emergency_contact_name || '',
            emergency_contact_phone: s.emergency_contact_phone || '',
            county: s.county || '',
            notes: s.notes || '',
        });
        setEditingId(s.id);
        setEditingType(s._type);
        setNewStaffType(s._type);
        setStep(initialStep);
        setShowFormModal(true);
    };

    const handleSave = async () => {
        if (!form.first_name.trim() || !form.last_name.trim()) {
            toast.error('First and Last name are required');
            setStep(1);
            return;
        }
        setSaving(true);
        try {
            const targetTable = getTableForStaffType(newStaffType);
            const payload = buildPayloadForStaffType(form, newStaffType);
            const editSameTable = editingId && editingType === newStaffType ? editingId : null;
            const res = await saveStaffWithSchemaFallback(supabase, targetTable, payload, editSameTable);
            if (res.error) throw res.error;
            toast.success(editingId ? 'Staff record updated!' : 'New staff member added!');
            setShowFormModal(false);
            await fetchAll();
        } catch (err: any) {
            toast.error(err?.message || 'Failed to save staff record');
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async (s: StaffMember) => {
        if (!confirm(`Delete ${s.first_name} ${s.last_name}? This cannot be undone.`)) return;
        const { error } = await supabase.from(getTableForStaffType(s._type)).delete().eq('id', s.id);
        if (error) toast.error(error.message);
        else {
            toast.success('Staff member deleted');
            setSelectedKeys((prev) => {
                const n = new Set(prev);
                n.delete(staffKey(s));
                return n;
            });
            fetchAll();
        }
    };

    // ── QUICK ATTENDANCE, LEAVE, ADVANCE & BULK HANDLERS ──────────────────────
    const handleQuickAttendance = async (s: StaffMember, status: 'Present' | 'Late' | 'Absent') => {
        const todayIso = new Date().toISOString().slice(0, 10);
        const timeIn = new Date().toTimeString().slice(0, 5);
        const row = {
            staff_type: s._type,
            staff_id: s.id,
            staff_name: `${s.first_name} ${s.last_name}`,
            attendance_date: todayIso,
            status,
            time_in: status === 'Absent' ? null : timeIn,
        };
        const { error } = await supabase
            .from('school_staff_attendance')
            .upsert([row], { onConflict: 'staff_type,staff_id,attendance_date' });
        if (error) {
            toast.error(error.message);
            return;
        }
        toast.success(`${s.first_name} marked ${status}`);
        fetchAll();
    };

    const handleBatchAttendance = async (entries: { member: StaffMember; status: 'Present' | 'Late' | 'Absent' }[]) => {
        const todayIso = new Date().toISOString().slice(0, 10);
        const timeIn = new Date().toTimeString().slice(0, 5);
        const payload = entries.map(({ member, status }) => ({
            staff_type: member._type,
            staff_id: member.id,
            staff_name: `${member.first_name} ${member.last_name}`,
            attendance_date: todayIso,
            status,
            time_in: status === 'Absent' ? null : timeIn,
        }));
        const { error } = await supabase
            .from('school_staff_attendance')
            .upsert(payload, { onConflict: 'staff_type,staff_id,attendance_date' });
        if (error) {
            toast.error(error.message);
            return;
        }
        toast.success(`Recorded attendance for ${entries.length} active staff!`);
        setShowBatchAttendance(false);
        fetchAll();
    };

    const handleQuickToggleStatus = async (s: StaffMember, nextStatus: string) => {
        const { error } = await supabase.from(getTableForStaffType(s._type)).update({ status: nextStatus }).eq('id', s.id);
        if (error) toast.error(error.message);
        else {
            toast.success(`${s.first_name} → ${nextStatus}`);
            fetchAll();
        }
    };

    const handleQuickLeaveSubmit = async (p: {
        leave_type: string;
        start_date: string;
        end_date: string;
        reason: string;
        markOnLeave: boolean;
    }) => {
        if (!leaveTarget || leaveTarget._type !== 'teacher') return;
        const days = Math.max(
            1,
            Math.ceil((new Date(p.end_date).getTime() - new Date(p.start_date).getTime()) / 86400000) + 1
        );
        const { error } = await supabase.from('teacher_leaves').insert([
            {
                teacher_id: leaveTarget.id,
                leave_type: p.leave_type,
                start_date: p.start_date,
                end_date: p.end_date,
                days_requested: days,
                reason: p.reason,
                status: 'Approved',
                approved_at: new Date().toISOString(),
            },
        ]);
        if (error) {
            toast.error(error.message);
            return;
        }
        if (p.markOnLeave) {
            await supabase.from('school_teachers').update({ status: 'On Leave' }).eq('id', leaveTarget.id);
        }
        toast.success(`Leave approved for ${leaveTarget.first_name}`);
        setLeaveTarget(null);
        fetchAll();
    };

    const handleQuickAdvance = async (s: StaffMember, amount: number, reason: string) => {
        const { error } = await supabase.from('school_salary_advances').insert([
            {
                staff_id: String(s.id),
                staff_name: `${s.first_name} ${s.last_name}`,
                staff_type: normalizePayrollType(s._type),
                amount,
                balance: amount,
                monthly_deduction: amount,
                reason,
                status: 'Approved',
            },
        ]);
        if (error) {
            toast.error(error.message);
            return;
        }
        toast.success(`Recorded advance of KES ${amount.toLocaleString()} for ${s.first_name}`);
        fetchAll();
    };

    // ── BULK SELECTION ACTIONS ────────────────────────────────────────────────
    const selectedMembers = useMemo(
        () => allStaff.filter((s) => selectedKeys.has(staffKey(s))),
        [allStaff, selectedKeys]
    );

    const handleBulkStatus = async (status: string) => {
        if (!selectedMembers.length) return;
        await Promise.all(
            selectedMembers.map((s) =>
                supabase.from(getTableForStaffType(s._type)).update({ status }).eq('id', s.id)
            )
        );
        toast.success(`Updated ${selectedMembers.length} staff → ${status}`);
        setSelectedKeys(new Set());
        fetchAll();
    };

    const handleApplyBulkDept = async (dept: string) => {
        await Promise.all(
            selectedMembers.map((s) =>
                saveStaffWithSchemaFallback(supabase, getTableForStaffType(s._type), { department: dept }, s.id)
            )
        );
        toast.success(`Assigned "${dept}" to ${selectedMembers.length} staff`);
        setShowBulkModal(false);
        setSelectedKeys(new Set());
        fetchAll();
    };

    const handleApplyBulkSalaryPct = async (pct: number) => {
        await Promise.all(
            selectedMembers.map((s) => {
                const updated = Math.max(0, Math.round(Number(s.basic_salary || 0) * (1 + pct / 100)));
                return supabase.from(getTableForStaffType(s._type)).update({ basic_salary: updated }).eq('id', s.id);
            })
        );
        toast.success(`Adjusted salary (${pct >= 0 ? '+' : ''}${pct}%) for ${selectedMembers.length} staff`);
        setShowBulkModal(false);
        setSelectedKeys(new Set());
        fetchAll();
    };

    const handleBulkDelete = async () => {
        if (!confirm(`Delete ${selectedMembers.length} selected staff records? This cannot be undone.`)) return;
        await Promise.all(
            selectedMembers.map((s) => supabase.from(getTableForStaffType(s._type)).delete().eq('id', s.id))
        );
        toast.success(`Deleted ${selectedMembers.length} staff records`);
        setSelectedKeys(new Set());
        fetchAll();
    };

    const handleImportCSVRows = async (rows: { type: StaffType; form: StaffFormState }[]) => {
        let ok = 0;
        for (const r of rows) {
            const res = await saveStaffWithSchemaFallback(
                supabase,
                getTableForStaffType(r.type),
                buildPayloadForStaffType(r.form, r.type)
            );
            if (!res.error) ok++;
        }
        toast.success(`Imported ${ok} of ${rows.length} staff records`);
        setShowImportModal(false);
        fetchAll();
    };

    const handleExcelExport = async (list: StaffMember[], label: string) => {
        toast.loading('Generating 3-Sheet Master Staff Workbook (.xlsx)...', { id: 'hr-xlsx' });
        try {
            await generateUltraStaffExcel(list, school, label);
            toast.success('Master Staff Excel Register Downloaded!', { id: 'hr-xlsx' });
        } catch (err: any) {
            toast.error(err?.message || 'Excel export failed', { id: 'hr-xlsx' });
        }
    };

    // ── RENDER (FLUSH PEARL CANVAS — ZERO TOP BLANK SPACE) ────────────────────
    return (
        <div
            className="-mx-3 sm:-mx-4 lg:-mx-6 -mt-3 -mb-6 px-3 sm:px-5 pt-2 pb-10 min-h-[calc(100vh-76px)]"
            style={{ background: 'linear-gradient(165deg, #ffffff 0%, #f3f8ff 45%, #eaf3fe 100%)' }}
        >
            {/* 1. APK-Style Flush Top Canopy Command Header */}
            <AlphaHRCanopyHeader
                school={school}
                totalCount={allStaff.length}
                activeCount={activeCount}
                incompleteCount={incompleteCount}
                loading={loading}
                showKpis={showKpis}
                onToggleKpis={() => setShowKpis((v) => !v)}
                showAnalytics={showAnalytics}
                onToggleAnalytics={() => setShowAnalytics((v) => !v)}
                onOpenAdd={openAdd}
                onOpenImport={() => setShowImportModal(true)}
                onOpenAttendance={() => setShowBatchAttendance(true)}
                onExportExcel={() => handleExcelExport(filteredStaff, filterSummaryText)}
                onExportCSV={() => {
                    exportStaffCSV(filteredStaff, school);
                    toast.success('Staff CSV downloaded');
                }}
                onPrintDirectory={() => printStaffDirectoryHTML(filteredStaff, school, filterSummaryText)}
                onRefresh={fetchAll}
            />

            {/* 2. Toggleable 3D Orb & Wave KPI Deck */}
            {showKpis && (
                <HRKpiDeck
                    allStaff={allStaff}
                    hrContext={hrContext}
                    filterType={filterType}
                    filterStatus={filterStatus}
                    onQuickFilterType={(t) => { setFilterType(t); setPage(1); }}
                    onQuickFilterStatus={(st) => { setFilterStatus(st); setPage(1); }}
                    onOpenComplianceAudit={() => {
                        setFilterCompliance((c) => (c === 'incomplete' ? 'all' : 'incomplete'));
                        setPage(1);
                    }}
                />
            )}

            {/* 3. Collapsible Chart.js Workforce & Compliance Analytics Drawer */}
            {showAnalytics && (
                <HRWorkforceAnalyticsDrawer
                    staff={allStaff}
                    onSelectIncomplete={(member) => setViewStaff(member)}
                />
            )}

            {/* 4. Ultra Staff DataGrid & 3D Profile Cards View */}
            <UltraStaffDatagrid
                loading={loading}
                filteredStaff={filteredStaff}
                paginatedStaff={paginatedStaff}
                totalRecords={allStaff.length}
                hrContext={hrContext}
                search={search}
                onSearchChange={(q) => { setSearch(q); setPage(1); }}
                filterType={filterType}
                onFilterTypeChange={(t) => { setFilterType(t); setPage(1); }}
                filterStatus={filterStatus}
                onFilterStatusChange={(st) => { setFilterStatus(st); setPage(1); }}
                filterDept={filterDept}
                onFilterDeptChange={(d) => { setFilterDept(d); setPage(1); }}
                filterCompliance={filterCompliance}
                onFilterComplianceChange={(c) => { setFilterCompliance(c); setPage(1); }}
                departmentsList={departmentsList}
                sortField={sortField}
                sortDir={sortDir}
                onSortChange={(f) => {
                    if (sortField === f) setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
                    else { setSortField(f); setSortDir('asc'); }
                }}
                visibleCols={visibleCols}
                onToggleCol={(col) => setVisibleCols((prev) => ({ ...prev, [col]: !prev[col] }))}
                onResetCols={() => setVisibleCols({ ...DEFAULT_VISIBLE_COLS })}
                viewMode={viewMode}
                onViewModeChange={setViewMode}
                page={safePage}
                perPage={perPage}
                totalPages={totalPages}
                onPageChange={setPage}
                onPerPageChange={(n) => { setPerPage(n); setPage(1); }}
                selectedKeys={selectedKeys}
                onToggleSelect={(k) =>
                    setSelectedKeys((prev) => {
                        const n = new Set(prev);
                        if (n.has(k)) n.delete(k);
                        else n.add(k);
                        return n;
                    })
                }
                onSelectPage={() => {
                    const allSelected = paginatedStaff.length > 0 && paginatedStaff.every((s) => selectedKeys.has(staffKey(s)));
                    setSelectedKeys((prev) => {
                        const n = new Set(prev);
                        paginatedStaff.forEach((s) => {
                            if (allSelected) n.delete(staffKey(s));
                            else n.add(staffKey(s));
                        });
                        return n;
                    });
                }}
                onClearSelection={() => setSelectedKeys(new Set())}
                onBulkStatus={handleBulkStatus}
                onBulkOpenModal={() => setShowBulkModal(true)}
                onBulkExportExcel={() => handleExcelExport(selectedMembers, `${selectedMembers.length} Selected`)}
                onBulkDelete={handleBulkDelete}
                onViewStaff={(s) => setViewStaff(s)}
                onEditStaff={(s) => openEdit(s, 1)}
                onDeleteStaff={handleDelete}
                onQuickAttendance={handleQuickAttendance}
                onQuickToggleStatus={handleQuickToggleStatus}
                onQuickLeave={(s) => setLeaveTarget(s)}
                onPrintSingle={(s) =>
                    printIndividualStaffDossier(
                        s,
                        school,
                        s._type === 'teacher' ? hrContext.subjectsByTeacherId[s.id] || s.subjects || [] : [],
                        s._type === 'teacher' ? hrContext.classesByTeacherId[s.id] || [] : []
                    )
                }
            />

            {/* ── MODALS ── */}
            {showFormModal && (
                <StaffFormModal
                    editingId={editingId}
                    staffType={newStaffType}
                    onChangeStaffType={setNewStaffType}
                    form={form}
                    onChangeField={(field, val) => setForm((f) => ({ ...f, [field]: val }))}
                    step={step}
                    onChangeStep={setStep}
                    saving={saving}
                    onSave={handleSave}
                    onClose={() => setShowFormModal(false)}
                />
            )}

            {viewStaff && (
                <StaffDossier360Modal
                    staff={viewStaff}
                    school={school}
                    hrContext={hrContext}
                    onClose={() => setViewStaff(null)}
                    onEdit={(targetStep) => {
                        const cur = viewStaff;
                        setViewStaff(null);
                        openEdit(cur, targetStep || 1);
                    }}
                    onDelete={() => {
                        const cur = viewStaff;
                        setViewStaff(null);
                        handleDelete(cur);
                    }}
                    onQuickAttendance={handleQuickAttendance}
                    onQuickLeave={(s) => { setViewStaff(null); setLeaveTarget(s); }}
                    onQuickAdvance={handleQuickAdvance}
                />
            )}

            {showImportModal && (
                <StaffImportCSVModal onClose={() => setShowImportModal(false)} onImportRows={handleImportCSVRows} />
            )}

            {showBulkModal && (
                <BulkOpsModal
                    selectedCount={selectedMembers.length}
                    onClose={() => setShowBulkModal(false)}
                    onApplyBulkDept={handleApplyBulkDept}
                    onApplyBulkSalaryPct={handleApplyBulkSalaryPct}
                />
            )}

            {showBatchAttendance && (
                <BatchAttendanceModal
                    staff={allStaff}
                    todayMap={hrContext.todayAttendanceByKey}
                    onClose={() => setShowBatchAttendance(false)}
                    onSaveBatch={handleBatchAttendance}
                />
            )}

            {leaveTarget && (
                <QuickLeaveModal
                    teacher={leaveTarget}
                    onClose={() => setLeaveTarget(null)}
                    onSubmit={handleQuickLeaveSubmit}
                />
            )}
        </div>
    );
}
