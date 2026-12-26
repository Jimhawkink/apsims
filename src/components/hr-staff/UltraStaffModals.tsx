'use client';

import React, { useState, useMemo } from 'react';
import {
    FiX,
    FiUserPlus,
    FiSave,
    FiEdit2,
    FiTrash2,
    FiPhone,
    FiMail,
    FiPrinter,
    FiDollarSign,
    FiShield,
    FiCalendar,
    FiClock,
    FiAward,
    FiBookOpen,
    FiUpload,
    FiDownload,
    FiCheckCircle,
    FiAlertTriangle,
    FiMessageCircle,
    FiUsers,
    FiSliders,
} from 'react-icons/fi';
import {
    StaffMember,
    StaffType,
    StaffFormState,
    StaffHRContextData,
    SchoolProfile,
    TYPE_CONFIG,
    DEPARTMENT_PRESETS,
    STATUS_OPTIONS,
    fmtKES,
    calcKenyaPayrollEstimate,
    evaluateCompliance,
    getStaffHireDate,
    calcTenureLabel,
    staffKey,
    emptyStaffForm,
} from './staff-types';
import { downloadBlankStaffTemplateCSV, printIndividualStaffDossier } from './UltraStaffExcelExport';

const inputCls =
    'w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 placeholder:text-slate-400 focus:border-blue-500 outline-none shadow-2xs';
const labelCls = 'block text-[10px] font-extrabold uppercase tracking-wider text-slate-500 mb-1';

/* ══════════════════════════════════════════════════════════════════════════════
   1. ENHANCED 3-STEP ADD / EDIT STAFF WIZARD MODAL
══════════════════════════════════════════════════════════════════════════════ */
export function StaffFormModal({
    editingId,
    staffType,
    onChangeStaffType,
    form,
    onChangeField,
    step,
    onChangeStep,
    saving,
    onSave,
    onClose,
}: {
    editingId: number | null;
    staffType: StaffType;
    onChangeStaffType: (t: StaffType) => void;
    form: StaffFormState;
    onChangeField: (field: keyof StaffFormState, value: string | number) => void;
    step: number;
    onChangeStep: (s: number) => void;
    saving: boolean;
    onSave: () => void;
    onClose: () => void;
}) {
    const est = calcKenyaPayrollEstimate(form.basic_salary);

    return (
        <div className="fixed inset-x-0 top-[70px] sm:top-[78px] bottom-0 z-[65] bg-slate-900/55 backdrop-blur-xs flex items-start sm:items-center justify-center p-3 sm:p-4 overflow-y-auto">
            <div className="bg-white rounded-3xl w-full max-w-2xl max-h-[calc(100vh-108px)] flex flex-col overflow-hidden shadow-2xl border border-blue-100">
                {/* APK Canopy Modal Header */}
                <div
                    className="px-6 py-4 text-white flex items-center justify-between shrink-0"
                    style={{ background: 'linear-gradient(95deg, #047857 0%, #071e4e 52%, #1d4ed8 100%)' }}
                >
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-white/15 border border-white/25 flex items-center justify-center">
                            <FiUserPlus size={18} />
                        </div>
                        <div>
                            <h2 className="text-base font-black tracking-tight">
                                {editingId ? 'Update Staff Record' : 'Register New Staff Member'}
                            </h2>
                            <p className="text-[11px] text-emerald-100 font-semibold">
                                Step {step} of 3 — {step === 1 ? 'Personal Identity' : step === 2 ? 'Employment & Compensation' : 'Statutory, Banking & Emergency'}
                            </p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="w-8 h-8 rounded-xl bg-white/15 hover:bg-white/25 flex items-center justify-center cursor-pointer"
                    >
                        <FiX size={16} />
                    </button>
                </div>

                {/* Progress Strip */}
                <div className="px-6 pt-3 pb-1 grid grid-cols-3 gap-2 bg-slate-50/70">
                    {[
                        { n: 1, title: '1. Identity' },
                        { n: 2, title: '2. Employment & Pay' },
                        { n: 3, title: '3. KRA & Banking' },
                    ].map((it) => (
                        <button
                            key={it.n}
                            type="button"
                            onClick={() => onChangeStep(it.n)}
                            className={`text-left py-1.5 px-2.5 rounded-xl border text-[11px] font-extrabold transition-all cursor-pointer ${
                                step === it.n
                                    ? 'bg-blue-600 text-white border-blue-700 shadow-2xs'
                                    : it.n < step
                                      ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                      : 'bg-white text-slate-500 border-slate-200'
                            }`}
                        >
                            {it.title}
                        </button>
                    ))}
                </div>

                {/* Scrollable Body */}
                <div className="p-6 overflow-y-auto space-y-4 flex-1">
                    {!editingId && (
                        <div>
                            <label className={labelCls}>Staff Category</label>
                            <div className="grid grid-cols-3 gap-2">
                                {(['teacher', 'support', 'subordinate'] as StaffType[]).map((t) => {
                                    const cfg = TYPE_CONFIG[t];
                                    const active = staffType === t;
                                    return (
                                        <button
                                            key={t}
                                            type="button"
                                            onClick={() => onChangeStaffType(t)}
                                            className="py-2.5 px-3 rounded-xl text-xs font-extrabold border-2 transition-all cursor-pointer"
                                            style={{
                                                borderColor: active ? cfg.color : '#e2e8f0',
                                                background: active ? cfg.bg : '#f8fafc',
                                                color: active ? cfg.color : '#64748b',
                                            }}
                                        >
                                            {cfg.label}
                                        </button>
                                    );
                                })}
                            </div>
                        </div>
                    )}

                    {step === 1 && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                            <div>
                                <label className={labelCls}>First Name *</label>
                                <input className={inputCls} value={form.first_name} onChange={(e) => onChangeField('first_name', e.target.value)} placeholder="e.g. Grace" />
                            </div>
                            <div>
                                <label className={labelCls}>Middle Name</label>
                                <input className={inputCls} value={form.middle_name} onChange={(e) => onChangeField('middle_name', e.target.value)} placeholder="Optional" />
                            </div>
                            <div>
                                <label className={labelCls}>Last Name *</label>
                                <input className={inputCls} value={form.last_name} onChange={(e) => onChangeField('last_name', e.target.value)} placeholder="e.g. Chebet" />
                            </div>
                            <div>
                                <label className={labelCls}>Gender</label>
                                <select className={inputCls} value={form.gender} onChange={(e) => onChangeField('gender', e.target.value)}>
                                    <option>Male</option>
                                    <option>Female</option>
                                    <option>Other</option>
                                </select>
                            </div>
                            <div>
                                <label className={labelCls}>Phone Number</label>
                                <input className={inputCls} value={form.phone} onChange={(e) => onChangeField('phone', e.target.value)} placeholder="07XX XXX XXX" />
                            </div>
                            <div>
                                <label className={labelCls}>Email Address</label>
                                <input className={inputCls} type="email" value={form.email} onChange={(e) => onChangeField('email', e.target.value)} placeholder="name@school.ac.ke" />
                            </div>
                            <div>
                                <label className={labelCls}>National ID No.</label>
                                <input className={inputCls} value={form.id_number} onChange={(e) => onChangeField('id_number', e.target.value)} placeholder="12345678" />
                            </div>
                            <div>
                                <label className={labelCls}>Staff No.</label>
                                <input className={inputCls} value={form.staff_no} onChange={(e) => onChangeField('staff_no', e.target.value)} placeholder="STF-001" />
                            </div>
                            <div>
                                <label className={labelCls}>Highest Qualification</label>
                                <input className={inputCls} value={form.qualification} onChange={(e) => onChangeField('qualification', e.target.value)} placeholder="B.Ed / M.Ed / Diploma" />
                            </div>
                            <div>
                                <label className={labelCls}>Home County</label>
                                <input className={inputCls} value={form.county} onChange={(e) => onChangeField('county', e.target.value)} placeholder="e.g. Bomet" />
                            </div>
                        </div>
                    )}

                    {step === 2 && (
                        <div className="space-y-4">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                                {staffType === 'teacher' && (
                                    <div>
                                        <label className={labelCls}>TSC Number</label>
                                        <input className={inputCls} value={form.tsc_number} onChange={(e) => onChangeField('tsc_number', e.target.value)} placeholder="TSC/123456" />
                                    </div>
                                )}
                                <div>
                                    <label className={labelCls}>Department</label>
                                    <input
                                        className={inputCls}
                                        list="hr-dept-presets"
                                        value={form.department}
                                        onChange={(e) => onChangeField('department', e.target.value)}
                                        placeholder="e.g. Mathematics"
                                    />
                                    <datalist id="hr-dept-presets">
                                        {DEPARTMENT_PRESETS.map((d) => (
                                            <option key={d} value={d} />
                                        ))}
                                    </datalist>
                                </div>
                                <div>
                                    <label className={labelCls}>Designation</label>
                                    <input className={inputCls} value={form.designation} onChange={(e) => onChangeField('designation', e.target.value)} placeholder="HOD / Senior Teacher" />
                                </div>
                                {staffType === 'teacher' && (
                                    <div>
                                        <label className={labelCls}>Teaching Specialization</label>
                                        <input className={inputCls} value={form.specialization} onChange={(e) => onChangeField('specialization', e.target.value)} placeholder="Math / Physics" />
                                    </div>
                                )}
                                {staffType === 'subordinate' && (
                                    <div>
                                        <label className={labelCls}>Support Role</label>
                                        <input className={inputCls} value={form.role} onChange={(e) => onChangeField('role', e.target.value)} placeholder="Cook / Security / Driver" />
                                    </div>
                                )}
                                <div>
                                    <label className={labelCls}>Contract Type</label>
                                    <select className={inputCls} value={form.contract_type} onChange={(e) => onChangeField('contract_type', e.target.value)}>
                                        <option>Permanent</option>
                                        <option>Contract</option>
                                        <option>Part-Time</option>
                                        <option>Casual</option>
                                        <option>Intern / TP</option>
                                    </select>
                                </div>
                                <div>
                                    <label className={labelCls}>Date of Employment</label>
                                    <input className={inputCls} type="date" value={form.date_of_employment} onChange={(e) => onChangeField('date_of_employment', e.target.value)} />
                                </div>
                                <div>
                                    <label className={labelCls}>Basic Monthly Salary (KES)</label>
                                    <input
                                        className={inputCls}
                                        type="number"
                                        value={form.basic_salary}
                                        onChange={(e) => onChangeField('basic_salary', Number(e.target.value))}
                                        placeholder="45000"
                                    />
                                </div>
                                <div>
                                    <label className={labelCls}>Duty Status</label>
                                    <select className={inputCls} value={form.status} onChange={(e) => onChangeField('status', e.target.value)}>
                                        {STATUS_OPTIONS.map((st) => (
                                            <option key={st}>{st}</option>
                                        ))}
                                    </select>
                                </div>
                            </div>

                            {/* Live KRA 2025/2026 Compensation Preview */}
                            <div className="rounded-2xl bg-gradient-to-r from-emerald-50 via-teal-50 to-blue-50 border border-emerald-200 p-3.5">
                                <div className="flex items-center justify-between mb-2">
                                    <span className="text-[10px] font-black uppercase tracking-wider text-emerald-800">
                                        Live KRA 2025/26 Statutory &amp; Net Pay Estimator
                                    </span>
                                    <span className="text-xs font-black text-emerald-700">Est. Net: {fmtKES(est.netPay)}</span>
                                </div>
                                <div className="grid grid-cols-4 gap-2 text-center">
                                    <div className="bg-white/85 rounded-xl py-1.5 px-2 border border-emerald-100">
                                        <div className="text-[9px] font-bold text-slate-500">PAYE</div>
                                        <div className="text-[11px] font-black text-slate-800">{fmtKES(est.paye)}</div>
                                    </div>
                                    <div className="bg-white/85 rounded-xl py-1.5 px-2 border border-emerald-100">
                                        <div className="text-[9px] font-bold text-slate-500">SHIF 2.75%</div>
                                        <div className="text-[11px] font-black text-slate-800">{fmtKES(est.shif)}</div>
                                    </div>
                                    <div className="bg-white/85 rounded-xl py-1.5 px-2 border border-emerald-100">
                                        <div className="text-[9px] font-bold text-slate-500">NSSF</div>
                                        <div className="text-[11px] font-black text-slate-800">{fmtKES(est.nssf)}</div>
                                    </div>
                                    <div className="bg-white/85 rounded-xl py-1.5 px-2 border border-emerald-100">
                                        <div className="text-[9px] font-bold text-slate-500">Housing 1.5%</div>
                                        <div className="text-[11px] font-black text-slate-800">{fmtKES(est.housingLevy)}</div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}

                    {step === 3 && (
                        <div className="space-y-3.5">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                                <div>
                                    <label className={labelCls}>Bank Name</label>
                                    <input className={inputCls} value={form.bank_name} onChange={(e) => onChangeField('bank_name', e.target.value)} placeholder="KCB / Equity / Co-op" />
                                </div>
                                <div>
                                    <label className={labelCls}>Bank Account No.</label>
                                    <input className={inputCls} value={form.bank_account} onChange={(e) => onChangeField('bank_account', e.target.value)} placeholder="0123456789" />
                                </div>
                                <div>
                                    <label className={labelCls}>KRA PIN</label>
                                    <input className={inputCls} value={form.kra_pin} onChange={(e) => onChangeField('kra_pin', e.target.value.toUpperCase())} placeholder="A012345678B" />
                                </div>
                                <div>
                                    <label className={labelCls}>SHIF / NHIF No.</label>
                                    <input className={inputCls} value={form.nhif_no} onChange={(e) => onChangeField('nhif_no', e.target.value)} placeholder="SHIF/NHIF No" />
                                </div>
                                <div>
                                    <label className={labelCls}>NSSF No.</label>
                                    <input className={inputCls} value={form.nssf_no} onChange={(e) => onChangeField('nssf_no', e.target.value)} placeholder="NSSF No" />
                                </div>
                                <div>
                                    <label className={labelCls}>Emergency Contact Name</label>
                                    <input className={inputCls} value={form.emergency_contact_name} onChange={(e) => onChangeField('emergency_contact_name', e.target.value)} placeholder="Next of kin" />
                                </div>
                                <div className="sm:col-span-2">
                                    <label className={labelCls}>Emergency Contact Phone</label>
                                    <input className={inputCls} value={form.emergency_contact_phone} onChange={(e) => onChangeField('emergency_contact_phone', e.target.value)} placeholder="07XX XXX XXX" />
                                </div>
                            </div>
                            <div>
                                <label className={labelCls}>HR Notes / Remarks</label>
                                <textarea
                                    className={`${inputCls} min-h-[74px]`}
                                    value={form.notes}
                                    onChange={(e) => onChangeField('notes', e.target.value)}
                                    placeholder="Additional employment remarks, duties, allowances notes..."
                                />
                            </div>
                        </div>
                    )}
                </div>

                {/* Footer */}
                <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex items-center justify-between gap-3 shrink-0">
                    <button
                        type="button"
                        onClick={() => (step > 1 ? onChangeStep(step - 1) : onClose())}
                        className="px-4 py-2 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
                    >
                        {step > 1 ? '← Back' : 'Cancel'}
                    </button>
                    <div className="flex items-center gap-2">
                        {editingId && (
                            <button
                                type="button"
                                onClick={onSave}
                                disabled={saving}
                                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold cursor-pointer disabled:opacity-50"
                            >
                                <FiSave size={12} className="inline mr-1" />
                                {saving ? 'Saving...' : 'Save Now'}
                            </button>
                        )}
                        {step < 3 ? (
                            <button
                                type="button"
                                onClick={() => onChangeStep(step + 1)}
                                className="px-5 py-2 rounded-xl text-xs font-extrabold text-white cursor-pointer"
                                style={{ background: 'linear-gradient(135deg, #1d4ed8, #4f46e5)' }}
                            >
                                Next Step →
                            </button>
                        ) : (
                            <button
                                type="button"
                                onClick={onSave}
                                disabled={saving}
                                className="px-5 py-2 rounded-xl text-xs font-extrabold text-white flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                                style={{ background: 'linear-gradient(135deg, #047857, #1d4ed8)' }}
                            >
                                <FiSave size={13} />
                                {saving ? 'Saving...' : editingId ? 'Update Staff' : 'Save Staff Member'}
                            </button>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}

/* ══════════════════════════════════════════════════════════════════════════════
   2. 360° STAFF DOSSIER MODAL (5 TABS + LIVE ACTIONS)
══════════════════════════════════════════════════════════════════════════════ */
export function StaffDossier360Modal({
    staff,
    school,
    hrContext,
    onClose,
    onEdit,
    onDelete,
    onQuickAttendance,
    onQuickLeave,
    onQuickAdvance,
}: {
    staff: StaffMember;
    school: SchoolProfile;
    hrContext: StaffHRContextData;
    onClose: () => void;
    onEdit: (step?: number) => void;
    onDelete: () => void;
    onQuickAttendance: (s: StaffMember, status: 'Present' | 'Late' | 'Absent') => void;
    onQuickLeave: (s: StaffMember) => void;
    onQuickAdvance: (s: StaffMember, amount: number, reason: string) => Promise<void>;
}) {
    const [activeTab, setActiveTab] = useState<'overview' | 'payroll' | 'workload' | 'leave' | 'compliance'>('overview');
    const [advAmt, setAdvAmt] = useState('');
    const [advReason, setAdvReason] = useState('');
    const [advSaving, setAdvSaving] = useState(false);

    const key = staffKey(staff);
    const est = calcKenyaPayrollEstimate(staff.basic_salary);
    const comp = evaluateCompliance(staff);
    const hireDate = getStaffHireDate(staff);
    const payrolls = hrContext.payrollByKey[key] || [];
    const advances = hrContext.advancesByKey[key] || [];
    const loans = staff._type === 'teacher' ? hrContext.loansByTeacherId[staff.id] || [] : [];
    const leaves = staff._type === 'teacher' ? hrContext.leavesByTeacherId[staff.id] || [] : [];
    const appraisals = staff._type === 'teacher' ? hrContext.appraisalsByTeacherId[staff.id] || [] : [];
    const cpds = staff._type === 'teacher' ? hrContext.cpdByTeacherId[staff.id] || [] : [];
    const discipline = staff._type === 'teacher' ? hrContext.disciplineByTeacherId[staff.id] || [] : [];
    const attToday = hrContext.todayAttendanceByKey[key];
    const attHist = hrContext.attendanceHistoryByKey[key] || [];
    const subjects = staff._type === 'teacher' ? hrContext.subjectsByTeacherId[staff.id] || staff.subjects || [] : [];
    const classes = staff._type === 'teacher' ? hrContext.classesByTeacherId[staff.id] || [] : [];
    const waPhone = staff.phone ? staff.phone.replace(/\D/g, '').replace(/^0/, '254') : '';

    const handleAdvanceSubmit = async () => {
        const amt = Number(advAmt);
        if (!amt || amt <= 0) return;
        setAdvSaving(true);
        await onQuickAdvance(staff, amt, advReason || 'Salary Advance');
        setAdvAmt('');
        setAdvReason('');
        setAdvSaving(false);
    };

    return (
        <div className="fixed inset-x-0 top-[70px] sm:top-[78px] bottom-0 z-[65] bg-slate-900/55 backdrop-blur-xs flex items-start sm:items-center justify-center p-3 sm:p-4 overflow-y-auto">
            <div className="bg-white rounded-3xl w-full max-w-3xl max-h-[calc(100vh-108px)] flex flex-col overflow-hidden shadow-2xl border border-blue-200">
                {/* APK Canopy Header */}
                <div
                    className="px-6 py-5 text-white relative shrink-0"
                    style={{ background: 'linear-gradient(105deg, #047857 0%, #071e4e 48%, #1d4ed8 100%)' }}
                >
                    <button
                        type="button"
                        onClick={onClose}
                        className="absolute top-4 right-4 w-8 h-8 rounded-xl bg-white/15 hover:bg-white/25 flex items-center justify-center cursor-pointer"
                    >
                        <FiX size={16} />
                    </button>

                    <div className="flex flex-wrap items-center gap-4">
                        <div className="w-16 h-16 rounded-2xl bg-white/20 border-2 border-white/40 flex items-center justify-center text-2xl font-black shadow-lg">
                            {(staff.first_name[0] || '') + (staff.last_name[0] || '')}
                        </div>
                        <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                                <h2 className="text-xl font-black tracking-tight">
                                    {staff.first_name} {staff.middle_name || ''} {staff.last_name}
                                </h2>
                                <span className="px-2.5 py-0.5 rounded-full bg-white/20 border border-white/30 text-[10px] font-black uppercase">
                                    {TYPE_CONFIG[staff._type].label}
                                </span>
                                <span className="px-2.5 py-0.5 rounded-full bg-emerald-400/25 border border-emerald-200/40 text-[10px] font-black">
                                    {staff.status}
                                </span>
                            </div>
                            <p className="text-xs text-blue-100 mt-1 font-medium">
                                {staff.tsc_number ? `TSC ${staff.tsc_number} · ` : staff.staff_no ? `${staff.staff_no} · ` : ''}
                                {staff.department || 'General'} · {staff.designation || staff.role || 'Staff Member'}
                                {hireDate ? ` · Tenure: ${calcTenureLabel(hireDate)}` : ''}
                            </p>

                            {/* Quick Contact & Print Strip */}
                            <div className="flex flex-wrap items-center gap-1.5 mt-3">
                                {staff.phone && (
                                    <a
                                        href={`tel:${staff.phone}`}
                                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/15 hover:bg-white/25 text-[11px] font-bold"
                                    >
                                        <FiPhone size={11} /> Call
                                    </a>
                                )}
                                {waPhone && (
                                    <a
                                        href={`https://wa.me/${waPhone}`}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-500/35 hover:bg-emerald-500/50 text-[11px] font-bold"
                                    >
                                        <FiMessageCircle size={11} /> WhatsApp
                                    </a>
                                )}
                                {staff.email && (
                                    <a
                                        href={`mailto:${staff.email}`}
                                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/15 hover:bg-white/25 text-[11px] font-bold"
                                    >
                                        <FiMail size={11} /> Email
                                    </a>
                                )}
                                <button
                                    type="button"
                                    onClick={() => printIndividualStaffDossier(staff, school, subjects, classes)}
                                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white text-slate-900 hover:bg-blue-50 text-[11px] font-extrabold cursor-pointer"
                                >
                                    <FiPrinter size={11} /> Print Official Dossier
                                </button>
                            </div>
                        </div>
                    </div>
                </div>

                {/* 5-Tab Bar */}
                <div className="px-5 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center gap-1.5 overflow-x-auto shrink-0">
                    {[
                        { id: 'overview', label: '1. Bio & Profile', icon: FiUsers },
                        { id: 'payroll', label: `2. Payroll & KRA (${payrolls.length})`, icon: FiDollarSign },
                        { id: 'workload', label: `3. Subjects & Attendance`, icon: FiBookOpen },
                        { id: 'leave', label: `4. Leave & Appraisal`, icon: FiAward },
                        { id: 'compliance', label: `5. Compliance (${comp.score}%)`, icon: FiShield },
                    ].map((t) => (
                        <button
                            key={t.id}
                            type="button"
                            onClick={() => setActiveTab(t.id as any)}
                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11px] font-extrabold transition-all shrink-0 cursor-pointer ${
                                activeTab === t.id
                                    ? 'bg-blue-700 text-white shadow-xs'
                                    : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
                            }`}
                        >
                            <t.icon size={12} /> {t.label}
                        </button>
                    ))}
                </div>

                {/* Tab Body */}
                <div className="p-6 overflow-y-auto flex-1 space-y-4">
                    {activeTab === 'overview' && (
                        <>
                            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                                {[
                                    ['National ID', staff.id_number],
                                    ['Gender', staff.gender],
                                    ['Qualification', staff.qualification],
                                    ['Specialization', staff.specialization],
                                    ['Contract', staff.contract_type || staff.employment_type || 'Permanent'],
                                    ['Hire Date', hireDate || '—'],
                                    ['Phone', staff.phone],
                                    ['Email', staff.email],
                                    ['County', staff.county],
                                    ['Staff ID Card', staff.card_number ? `${staff.card_number} (${staff.card_status || 'Issued'})` : staff.card_status],
                                    ['Emergency Name', staff.emergency_contact_name],
                                    ['Emergency Phone', staff.emergency_contact_phone],
                                ].map(([k, v]) => (
                                    <div key={String(k)} className="bg-slate-50 border border-slate-200/70 rounded-xl p-2.5">
                                        <div className="text-[9.5px] font-extrabold uppercase text-slate-400">{k}</div>
                                        <div className="text-xs font-bold text-slate-900 mt-0.5 truncate">{v || '—'}</div>
                                    </div>
                                ))}
                            </div>
                            {staff.notes && (
                                <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200">
                                    <div className="text-[10px] font-black uppercase text-amber-800 mb-1">HR Notes</div>
                                    <p className="text-xs text-amber-950 font-medium">{staff.notes}</p>
                                </div>
                            )}
                        </>
                    )}

                    {activeTab === 'payroll' && (
                        <div className="space-y-4">
                            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                                <div className="bg-indigo-50 border border-indigo-200 rounded-xl p-2.5 text-center">
                                    <div className="text-[9px] font-extrabold text-indigo-600 uppercase">Basic Pay</div>
                                    <div className="text-sm font-black text-indigo-950">{fmtKES(est.grossPay)}</div>
                                </div>
                                <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-2.5 text-center">
                                    <div className="text-[9px] font-extrabold text-emerald-700 uppercase">Est. Net</div>
                                    <div className="text-sm font-black text-emerald-950">{fmtKES(est.netPay)}</div>
                                </div>
                                <div className="bg-white border border-slate-200 rounded-xl p-2.5 text-center">
                                    <div className="text-[9px] font-bold text-slate-500 uppercase">PAYE</div>
                                    <div className="text-xs font-black text-slate-800">{fmtKES(est.paye)}</div>
                                </div>
                                <div className="bg-white border border-slate-200 rounded-xl p-2.5 text-center">
                                    <div className="text-[9px] font-bold text-slate-500 uppercase">SHIF + Housing</div>
                                    <div className="text-xs font-black text-slate-800">{fmtKES(est.shif + est.housingLevy)}</div>
                                </div>
                                <div className="bg-white border border-slate-200 rounded-xl p-2.5 text-center">
                                    <div className="text-[9px] font-bold text-slate-500 uppercase">NSSF</div>
                                    <div className="text-xs font-black text-slate-800">{fmtKES(est.nssf)}</div>
                                </div>
                            </div>

                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                                <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200">
                                    <div className="text-[9px] font-bold text-slate-400 uppercase">Bank</div>
                                    <div className="font-bold text-slate-800">{staff.bank_name || '—'}</div>
                                </div>
                                <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200">
                                    <div className="text-[9px] font-bold text-slate-400 uppercase">Account No.</div>
                                    <div className="font-bold text-slate-800">{staff.bank_account || '—'}</div>
                                </div>
                                <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200">
                                    <div className="text-[9px] font-bold text-slate-400 uppercase">KRA PIN</div>
                                    <div className="font-bold text-slate-800">{staff.kra_pin || '—'}</div>
                                </div>
                                <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200">
                                    <div className="text-[9px] font-bold text-slate-400 uppercase">SHIF / NSSF</div>
                                    <div className="font-bold text-slate-800">{staff.nhif_no || '—'} / {staff.nssf_no || '—'}</div>
                                </div>
                            </div>

                            {/* Quick Record Salary Advance */}
                            <div className="bg-blue-50/70 border border-blue-200 rounded-2xl p-3">
                                <div className="text-[10px] font-black uppercase text-blue-900 mb-2">
                                    Quick Issue Salary Advance (Writes to school_salary_advances)
                                </div>
                                <div className="flex flex-wrap gap-2">
                                    <input
                                        type="number"
                                        placeholder="Amount (KES)"
                                        value={advAmt}
                                        onChange={(e) => setAdvAmt(e.target.value)}
                                        className="w-36 px-3 py-1.5 rounded-xl bg-white border border-blue-200 text-xs font-bold outline-none"
                                    />
                                    <input
                                        placeholder="Reason (e.g. Medical / Emergency)"
                                        value={advReason}
                                        onChange={(e) => setAdvReason(e.target.value)}
                                        className="flex-1 min-w-[180px] px-3 py-1.5 rounded-xl bg-white border border-blue-200 text-xs font-semibold outline-none"
                                    />
                                    <button
                                        type="button"
                                        disabled={advSaving || !advAmt}
                                        onClick={handleAdvanceSubmit}
                                        className="px-3.5 py-1.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-extrabold disabled:opacity-50 cursor-pointer"
                                    >
                                        {advSaving ? 'Saving...' : '+ Record Advance'}
                                    </button>
                                </div>
                            </div>

                            <div>
                                <div className="text-[10px] font-black uppercase text-slate-500 mb-1.5">
                                    Recent Payroll Slips ({payrolls.length}) · Advances ({advances.length}) · Loans ({loans.length})
                                </div>
                                {payrolls.length === 0 ? (
                                    <p className="text-xs text-slate-400 py-3">No processed payslips found yet for this staff member.</p>
                                ) : (
                                    <div className="space-y-1.5">
                                        {payrolls.slice(0, 5).map((p: any) => (
                                            <div key={p.id} className="flex items-center justify-between px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs">
                                                <span className="font-bold text-slate-800">{p.pay_period}</span>
                                                <span className="text-slate-600">Gross: {fmtKES(p.gross_pay)}</span>
                                                <span className="font-black text-emerald-700">Net: {fmtKES(p.net_pay)}</span>
                                                <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-extrabold">{p.status}</span>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>
                    )}

                    {activeTab === 'workload' && (
                        <div className="space-y-4">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <div className="p-3.5 rounded-2xl bg-indigo-50/60 border border-indigo-200">
                                    <div className="text-[10px] font-black uppercase text-indigo-800 mb-1.5">Assigned Subjects</div>
                                    {subjects.length > 0 ? (
                                        <div className="flex flex-wrap gap-1.5">
                                            {subjects.map((sub, i) => (
                                                <span key={i} className="px-2.5 py-0.5 rounded-full bg-white border border-indigo-200 text-[11px] font-bold text-indigo-900">
                                                    {sub}
                                                </span>
                                            ))}
                                        </div>
                                    ) : (
                                        <p className="text-xs text-slate-500">No timetable subjects linked yet.</p>
                                    )}
                                </div>
                                <div className="p-3.5 rounded-2xl bg-cyan-50/60 border border-cyan-200">
                                    <div className="text-[10px] font-black uppercase text-cyan-800 mb-1.5">Assigned Class Teacher Streams</div>
                                    {classes.length > 0 ? (
                                        <div className="flex flex-wrap gap-1.5">
                                            {classes.map((cl, i) => (
                                                <span key={i} className="px-2.5 py-0.5 rounded-full bg-white border border-cyan-200 text-[11px] font-bold text-cyan-900">
                                                    {cl}
                                                </span>
                                            ))}
                                        </div>
                                    ) : (
                                        <p className="text-xs text-slate-500">Not assigned as form/stream class teacher.</p>
                                    )}
                                </div>
                            </div>

                            <div className="p-3.5 rounded-2xl bg-emerald-50/50 border border-emerald-200 flex flex-wrap items-center justify-between gap-2">
                                <div>
                                    <div className="text-[10px] font-black uppercase text-emerald-800">Today&apos;s Roll Call Status</div>
                                    <div className="text-xs font-bold text-slate-800 mt-0.5">
                                        {attToday ? `${attToday.status}${attToday.time_in ? ` at ${attToday.time_in}` : ''}` : 'Not yet marked today'}
                                    </div>
                                </div>
                                <div className="flex gap-1.5">
                                    {(['Present', 'Late', 'Absent'] as const).map((st) => (
                                        <button
                                            key={st}
                                            type="button"
                                            onClick={() => onQuickAttendance(staff, st)}
                                            className={`px-3 py-1.5 rounded-xl text-xs font-extrabold cursor-pointer ${
                                                attToday?.status === st
                                                    ? 'bg-emerald-600 text-white'
                                                    : 'bg-white border border-slate-200 text-slate-700 hover:bg-emerald-100'
                                            }`}
                                        >
                                            {st}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            <div>
                                <div className="text-[10px] font-black uppercase text-slate-500 mb-1.5">Recent Attendance History ({attHist.length})</div>
                                <div className="space-y-1">
                                    {attHist.slice(0, 6).map((a: any) => (
                                        <div key={a.id} className="flex justify-between px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-100 text-xs">
                                            <span className="font-bold text-slate-700">{a.attendance_date}</span>
                                            <span className="text-slate-500">{a.time_in || '—'}</span>
                                            <span className="font-extrabold text-emerald-700">{a.status}</span>
                                        </div>
                                    ))}
                                    {attHist.length === 0 && <p className="text-xs text-slate-400">No recent attendance logs recorded.</p>}
                                </div>
                            </div>
                        </div>
                    )}

                    {activeTab === 'leave' && (
                        <div className="space-y-4">
                            {staff._type !== 'teacher' ? (
                                <p className="text-xs text-slate-500">Leave, Appraisal &amp; CPD records apply specifically to TSC Teachers linked via `teacher_id`.</p>
                            ) : (
                                <>
                                    <div className="flex items-center justify-between">
                                        <span className="text-xs font-black text-slate-800">Leave Applications ({leaves.length})</span>
                                        <button
                                            type="button"
                                            onClick={() => onQuickLeave(staff)}
                                            className="px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-extrabold cursor-pointer"
                                        >
                                            + Grant Leave
                                        </button>
                                    </div>
                                    <div className="space-y-1.5">
                                        {leaves.slice(0, 5).map((l: any) => (
                                            <div key={l.id} className="flex items-center justify-between px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs">
                                                <span className="font-bold text-slate-800">{l.leave_type} ({l.days_requested}d)</span>
                                                <span className="text-slate-500">{l.start_date} → {l.end_date}</span>
                                                <span className="px-2 py-0.5 rounded-full bg-blue-100 text-blue-800 font-bold text-[10px]">{l.status}</span>
                                            </div>
                                        ))}
                                        {leaves.length === 0 && <p className="text-xs text-slate-400">No leave history on file.</p>}
                                    </div>

                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                                        <div className="p-3 rounded-2xl bg-purple-50/60 border border-purple-200">
                                            <div className="text-[10px] font-black uppercase text-purple-800 mb-1.5">P1/P2 Appraisals ({appraisals.length})</div>
                                            {appraisals.slice(0, 3).map((ap: any) => (
                                                <div key={ap.id} className="text-xs py-1 flex justify-between border-b border-purple-100 last:border-0">
                                                    <span className="font-bold">{ap.form_type} · {ap.academic_year}</span>
                                                    <span className="font-black text-purple-700">{ap.overall_rating || '—'}/5 ({ap.status})</span>
                                                </div>
                                            ))}
                                            {appraisals.length === 0 && <p className="text-xs text-slate-400">No appraisals recorded.</p>}
                                        </div>
                                        <div className="p-3 rounded-2xl bg-cyan-50/60 border border-cyan-200">
                                            <div className="text-[10px] font-black uppercase text-cyan-800 mb-1.5">Teacher CPD Courses ({cpds.length})</div>
                                            {cpds.slice(0, 3).map((c: any) => (
                                                <div key={c.id} className="text-xs py-1 flex justify-between border-b border-cyan-100 last:border-0">
                                                    <span className="font-bold truncate max-w-[170px]">{c.title || c.course_name || 'Training'}</span>
                                                    <span className="font-black text-cyan-700">{c.hours || c.cpd_points || 'Logged'}</span>
                                                </div>
                                            ))}
                                            {cpds.length === 0 && <p className="text-xs text-slate-400">No CPD courses recorded.</p>}
                                        </div>
                                    </div>
                                </>
                            )}
                        </div>
                    )}

                    {activeTab === 'compliance' && (
                        <div className="space-y-4">
                            <div className="p-4 rounded-2xl bg-gradient-to-r from-slate-50 to-blue-50 border border-blue-200 flex items-center justify-between">
                                <div>
                                    <div className="text-xs font-black text-slate-800">HR &amp; Statutory Data Completeness</div>
                                    <p className="text-[11px] text-slate-600 mt-0.5">
                                        {comp.complete ? 'All required statutory & emergency details are complete!' : `Missing: ${comp.missing.join(', ')}`}
                                    </p>
                                </div>
                                <div className="text-2xl font-black text-blue-700">{comp.score}%</div>
                            </div>

                            {!comp.complete && (
                                <button
                                    type="button"
                                    onClick={() => onEdit(3)}
                                    className="w-full py-2.5 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-300 text-amber-900 text-xs font-extrabold cursor-pointer"
                                >
                                    Complete Missing KRA / Bank / Statutory Fields →
                                </button>
                            )}

                            <div>
                                <div className="text-[10px] font-black uppercase text-slate-500 mb-1.5">Discipline Case History ({discipline.length})</div>
                                {discipline.length === 0 ? (
                                    <p className="text-xs text-emerald-700 font-bold bg-emerald-50 border border-emerald-200 rounded-xl p-3">
                                        Clean Conduct Record — Zero discipline cases logged.
                                    </p>
                                ) : (
                                    <div className="space-y-1.5">
                                        {discipline.map((d: any) => (
                                            <div key={d.id} className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-xs flex justify-between">
                                                <span className="font-bold text-rose-900">{d.offence_category || d.category || 'Case'}</span>
                                                <span className="font-extrabold text-rose-700">{d.severity} · {d.status}</span>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>
                    )}
                </div>

                {/* Footer */}
                <div className="px-6 py-3.5 bg-slate-50 border-t border-slate-100 flex items-center justify-between gap-2 shrink-0">
                    <button
                        type="button"
                        onClick={onDelete}
                        className="px-4 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 text-xs font-extrabold cursor-pointer"
                    >
                        <FiTrash2 size={12} className="inline mr-1" /> Delete
                    </button>
                    <div className="flex gap-2">
                        <button
                            type="button"
                            onClick={() => onEdit(1)}
                            className="px-4 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-800 text-xs font-extrabold cursor-pointer"
                        >
                            <FiEdit2 size={12} className="inline mr-1" /> Edit Record
                        </button>
                        <button
                            type="button"
                            onClick={onClose}
                            className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-extrabold cursor-pointer"
                        >
                            Close
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}

/* ══════════════════════════════════════════════════════════════════════════════
   3. BULK CSV STAFF IMPORT MODAL
══════════════════════════════════════════════════════════════════════════════ */
export function StaffImportCSVModal({
    onClose,
    onImportRows,
}: {
    onClose: () => void;
    onImportRows: (rows: { type: StaffType; form: StaffFormState }[]) => Promise<void>;
}) {
    const [rawCsv, setRawCsv] = useState('');
    const [importing, setImporting] = useState(false);

    const parsed = useMemo(() => {
        const lines = rawCsv
            .split(/\r?\n/)
            .map((l) => l.trim())
            .filter(Boolean);
        if (lines.length < 2) return [];
        const headers = lines[0].split(',').map((h) => h.trim().toLowerCase().replace(/^"|"$/g, ''));
        return lines.slice(1).map((line) => {
            const cols = line.split(',').map((c) => c.trim().replace(/^"|"$/g, ''));
            const get = (k: string) => {
                const idx = headers.indexOf(k);
                return idx >= 0 ? cols[idx] || '' : '';
            };
            const rawType = get('staff_type').toLowerCase();
            const type: StaffType =
                rawType.includes('sub') ? 'subordinate' : rawType.includes('sup') ? 'support' : 'teacher';
            const form: StaffFormState = {
                ...emptyStaffForm,
                first_name: get('first_name'),
                last_name: get('last_name'),
                staff_no: get('staff_no'),
                tsc_number: get('tsc_number'),
                gender: get('gender') || 'Male',
                phone: get('phone'),
                email: get('email'),
                id_number: get('id_number'),
                qualification: get('qualification'),
                department: get('department'),
                designation: get('designation'),
                basic_salary: Number(get('basic_salary')) || 0,
                date_of_employment: get('date_of_employment'),
                bank_name: get('bank_name'),
                bank_account: get('bank_account'),
                kra_pin: get('kra_pin'),
                nhif_no: get('nhif_no'),
                nssf_no: get('nssf_no'),
                status: get('status') || 'Active',
            };
            return { type, form };
        }).filter((r) => r.form.first_name && r.form.last_name);
    }, [rawCsv]);

    const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
        const f = e.target.files?.[0];
        if (!f) return;
        const reader = new FileReader();
        reader.onload = () => setRawCsv(String(reader.result || ''));
        reader.readAsText(f);
    };

    const runImport = async () => {
        if (!parsed.length) return;
        setImporting(true);
        await onImportRows(parsed);
        setImporting(false);
    };

    return (
        <div className="fixed inset-x-0 top-[70px] sm:top-[78px] bottom-0 z-[65] bg-slate-900/55 backdrop-blur-xs flex items-start sm:items-center justify-center p-3 sm:p-4 overflow-y-auto">
            <div className="bg-white rounded-3xl w-full max-w-2xl overflow-hidden shadow-2xl border border-blue-100">
                <div
                    className="px-6 py-4 text-white flex items-center justify-between"
                    style={{ background: 'linear-gradient(95deg, #047857, #1d4ed8)' }}
                >
                    <div className="flex items-center gap-2.5">
                        <FiUpload size={18} />
                        <div>
                            <h3 className="text-base font-black">Bulk CSV Staff Onboarding</h3>
                            <p className="text-[11px] text-emerald-100">Upload TSC teachers, BOM teachers &amp; support staff in seconds</p>
                        </div>
                    </div>
                    <button type="button" onClick={onClose} className="w-8 h-8 rounded-xl bg-white/15 flex items-center justify-center cursor-pointer">
                        <FiX size={16} />
                    </button>
                </div>

                <div className="p-6 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2 bg-blue-50 border border-blue-200 rounded-2xl p-3">
                        <div className="text-xs font-bold text-blue-950">Step 1: Download the formatted CSV template, fill staff rows, and upload.</div>
                        <button
                            type="button"
                            onClick={downloadBlankStaffTemplateCSV}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-blue-300 text-blue-800 text-xs font-extrabold hover:bg-blue-100 cursor-pointer"
                        >
                            <FiDownload size={12} /> Download Template CSV
                        </button>
                    </div>

                    <div>
                        <label className={labelCls}>Upload .CSV File or Paste Below</label>
                        <input type="file" accept=".csv,text/csv" onChange={handleFile} className="mb-2 text-xs font-semibold text-slate-700" />
                        <textarea
                            value={rawCsv}
                            onChange={(e) => setRawCsv(e.target.value)}
                            placeholder="staff_type,staff_no,tsc_number,first_name,last_name,gender,phone..."
                            className={`${inputCls} min-h-[120px] font-mono text-[11px]`}
                        />
                    </div>

                    <div className="text-xs font-bold text-slate-700">
                        Parsed Valid Staff Rows: <span className="text-emerald-700 font-black">{parsed.length}</span>
                    </div>
                </div>

                <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex justify-end gap-2">
                    <button type="button" onClick={onClose} className="px-4 py-2 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-600 cursor-pointer">
                        Cancel
                    </button>
                    <button
                        type="button"
                        disabled={importing || parsed.length === 0}
                        onClick={runImport}
                        className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold disabled:opacity-50 cursor-pointer"
                    >
                        {importing ? 'Importing...' : `Import ${parsed.length} Staff`}
                    </button>
                </div>
            </div>
        </div>
    );
}

/* ══════════════════════════════════════════════════════════════════════════════
   4. BULK DEPT / SALARY ADJUSTMENT MODAL
══════════════════════════════════════════════════════════════════════════════ */
export function BulkOpsModal({
    selectedCount,
    onClose,
    onApplyBulkDept,
    onApplyBulkSalaryPct,
}: {
    selectedCount: number;
    onClose: () => void;
    onApplyBulkDept: (dept: string) => Promise<void>;
    onApplyBulkSalaryPct: (pct: number) => Promise<void>;
}) {
    const [dept, setDept] = useState(DEPARTMENT_PRESETS[0]);
    const [pct, setPct] = useState('5');
    const [busy, setBusy] = useState(false);

    return (
        <div className="fixed inset-x-0 top-[70px] sm:top-[78px] bottom-0 z-[65] bg-slate-900/55 backdrop-blur-xs flex items-start sm:items-center justify-center p-3 sm:p-4 overflow-y-auto">
            <div className="bg-white rounded-3xl w-full max-w-md overflow-hidden shadow-2xl border border-blue-100">
                <div className="px-5 py-4 text-white flex items-center justify-between" style={{ background: 'linear-gradient(95deg, #071e4e, #1d4ed8)' }}>
                    <div className="flex items-center gap-2">
                        <FiSliders size={16} />
                        <h3 className="text-sm font-black">Bulk Update ({selectedCount} Selected Staff)</h3>
                    </div>
                    <button type="button" onClick={onClose} className="w-7 h-7 rounded-lg bg-white/15 flex items-center justify-center cursor-pointer">
                        <FiX size={14} />
                    </button>
                </div>
                <div className="p-5 space-y-4">
                    <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                        <label className={labelCls}>Reassign Department</label>
                        <input className={inputCls} list="bulk-dept-list" value={dept} onChange={(e) => setDept(e.target.value)} />
                        <datalist id="bulk-dept-list">
                            {DEPARTMENT_PRESETS.map((d) => <option key={d} value={d} />)}
                        </datalist>
                        <button
                            type="button"
                            disabled={busy || !dept.trim()}
                            onClick={async () => { setBusy(true); await onApplyBulkDept(dept.trim()); setBusy(false); }}
                            className="w-full py-2 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-extrabold cursor-pointer"
                        >
                            Apply Department to {selectedCount} Staff
                        </button>
                    </div>

                    <div className="p-3.5 rounded-2xl bg-emerald-50/70 border border-emerald-200 space-y-2">
                        <label className={labelCls}>Salary Review Increment / Adjustment (%)</label>
                        <input type="number" className={inputCls} value={pct} onChange={(e) => setPct(e.target.value)} placeholder="e.g. 5 or -5" />
                        <button
                            type="button"
                            disabled={busy || isNaN(Number(pct))}
                            onClick={async () => { setBusy(true); await onApplyBulkSalaryPct(Number(pct)); setBusy(false); }}
                            className="w-full py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold cursor-pointer"
                        >
                            Adjust Basic Pay by {Number(pct) >= 0 ? `+${pct}%` : `${pct}%`}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}

/* ══════════════════════════════════════════════════════════════════════════════
   5. BATCH DAILY STAFF ATTENDANCE ROLL-CALL MODAL
══════════════════════════════════════════════════════════════════════════════ */
export function BatchAttendanceModal({
    staff,
    todayMap,
    onClose,
    onSaveBatch,
}: {
    staff: StaffMember[];
    todayMap: Record<string, any>;
    onClose: () => void;
    onSaveBatch: (entries: { member: StaffMember; status: 'Present' | 'Late' | 'Absent' }[]) => Promise<void>;
}) {
    const activeStaff = useMemo(() => staff.filter((s) => s.status === 'Active'), [staff]);
    const [statusMap, setStatusMap] = useState<Record<string, 'Present' | 'Late' | 'Absent'>>(() => {
        const init: Record<string, 'Present' | 'Late' | 'Absent'> = {};
        activeStaff.forEach((s) => {
            const k = staffKey(s);
            const cur = todayMap[k]?.status;
            init[k] = cur === 'Late' || cur === 'Absent' ? cur : 'Present';
        });
        return init;
    });
    const [saving, setSaving] = useState(false);

    const setAll = (st: 'Present' | 'Late' | 'Absent') => {
        const next: Record<string, 'Present' | 'Late' | 'Absent'> = {};
        activeStaff.forEach((s) => { next[staffKey(s)] = st; });
        setStatusMap(next);
    };

    const submit = async () => {
        setSaving(true);
        await onSaveBatch(activeStaff.map((m) => ({ member: m, status: statusMap[staffKey(m)] || 'Present' })));
        setSaving(false);
    };

    return (
        <div className="fixed inset-x-0 top-[70px] sm:top-[78px] bottom-0 z-[65] bg-slate-900/55 backdrop-blur-xs flex items-start sm:items-center justify-center p-3 sm:p-4 overflow-y-auto">
            <div className="bg-white rounded-3xl w-full max-w-2xl max-h-[calc(100vh-108px)] flex flex-col overflow-hidden shadow-2xl border border-emerald-200">
                <div className="px-6 py-4 text-white flex items-center justify-between" style={{ background: 'linear-gradient(95deg, #047857, #0f294a)' }}>
                    <div className="flex items-center gap-2.5">
                        <FiClock size={18} />
                        <div>
                            <h3 className="text-base font-black">Daily Staff Roll Call ({new Date().toISOString().slice(0, 10)})</h3>
                            <p className="text-[11px] text-emerald-100">Writes live to `school_staff_attendance` for {activeStaff.length} active staff</p>
                        </div>
                    </div>
                    <button type="button" onClick={onClose} className="w-8 h-8 rounded-xl bg-white/15 flex items-center justify-center cursor-pointer">
                        <FiX size={16} />
                    </button>
                </div>

                <div className="px-6 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-600">Quick Set All:</span>
                    <div className="flex gap-1.5">
                        <button type="button" onClick={() => setAll('Present')} className="px-3 py-1 rounded-lg bg-emerald-100 text-emerald-800 text-[11px] font-extrabold cursor-pointer">All Present</button>
                        <button type="button" onClick={() => setAll('Late')} className="px-3 py-1 rounded-lg bg-amber-100 text-amber-800 text-[11px] font-extrabold cursor-pointer">All Late</button>
                    </div>
                </div>

                <div className="p-4 overflow-y-auto flex-1 space-y-1.5">
                    {activeStaff.map((s) => {
                        const k = staffKey(s);
                        const cur = statusMap[k] || 'Present';
                        return (
                            <div key={k} className="flex items-center justify-between px-3 py-2 rounded-xl bg-slate-50 border border-slate-200">
                                <div>
                                    <div className="text-xs font-black text-slate-900">{s.first_name} {s.last_name}</div>
                                    <div className="text-[10px] text-slate-500">{TYPE_CONFIG[s._type].label} · {s.department || 'General'}</div>
                                </div>
                                <div className="flex gap-1">
                                    {(['Present', 'Late', 'Absent'] as const).map((opt) => (
                                        <button
                                            key={opt}
                                            type="button"
                                            onClick={() => setStatusMap((prev) => ({ ...prev, [k]: opt }))}
                                            className={`px-2.5 py-1 rounded-lg text-[10.5px] font-extrabold border cursor-pointer ${
                                                cur === opt
                                                    ? opt === 'Present'
                                                        ? 'bg-emerald-600 text-white border-emerald-700'
                                                        : opt === 'Late'
                                                          ? 'bg-amber-500 text-white border-amber-600'
                                                          : 'bg-rose-600 text-white border-rose-700'
                                                    : 'bg-white text-slate-600 border-slate-200'
                                            }`}
                                        >
                                            {opt}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        );
                    })}
                </div>

                <div className="px-6 py-3.5 bg-slate-50 border-t border-slate-100 flex justify-end gap-2">
                    <button type="button" onClick={onClose} className="px-4 py-2 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-600 cursor-pointer">
                        Cancel
                    </button>
                    <button
                        type="button"
                        disabled={saving || activeStaff.length === 0}
                        onClick={submit}
                        className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold cursor-pointer disabled:opacity-50"
                    >
                        {saving ? 'Recording...' : `Save Attendance (${activeStaff.length})`}
                    </button>
                </div>
            </div>
        </div>
    );
}

/* ══════════════════════════════════════════════════════════════════════════════
   6. QUICK GRANT TEACHER LEAVE MODAL
══════════════════════════════════════════════════════════════════════════════ */
export function QuickLeaveModal({
    teacher,
    onClose,
    onSubmit,
}: {
    teacher: StaffMember;
    onClose: () => void;
    onSubmit: (payload: { leave_type: string; start_date: string; end_date: string; reason: string; markOnLeave: boolean }) => Promise<void>;
}) {
    const todayIso = new Date().toISOString().slice(0, 10);
    const [leaveType, setLeaveType] = useState('Annual');
    const [startDate, setStartDate] = useState(todayIso);
    const [endDate, setEndDate] = useState(todayIso);
    const [reason, setReason] = useState('');
    const [markOnLeave, setMarkOnLeave] = useState(true);
    const [saving, setSaving] = useState(false);

    return (
        <div className="fixed inset-x-0 top-[70px] sm:top-[78px] bottom-0 z-[65] bg-slate-900/55 backdrop-blur-xs flex items-start sm:items-center justify-center p-3 sm:p-4 overflow-y-auto">
            <div className="bg-white rounded-3xl w-full max-w-md overflow-hidden shadow-2xl border border-cyan-200">
                <div className="px-5 py-4 text-white flex items-center justify-between" style={{ background: 'linear-gradient(95deg, #0891b2, #1d4ed8)' }}>
                    <div className="flex items-center gap-2">
                        <FiCalendar size={16} />
                        <h3 className="text-sm font-black">Grant Leave — {teacher.first_name} {teacher.last_name}</h3>
                    </div>
                    <button type="button" onClick={onClose} className="w-7 h-7 rounded-lg bg-white/15 flex items-center justify-center cursor-pointer">
                        <FiX size={14} />
                    </button>
                </div>

                <div className="p-5 space-y-3">
                    <div>
                        <label className={labelCls}>Leave Category</label>
                        <select className={inputCls} value={leaveType} onChange={(e) => setLeaveType(e.target.value)}>
                            {['Annual', 'Sick', 'Maternity', 'Paternity', 'Compassionate', 'Study', 'Emergency', 'Unpaid'].map((t) => (
                                <option key={t}>{t}</option>
                            ))}
                        </select>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <label className={labelCls}>Start Date</label>
                            <input type="date" className={inputCls} value={startDate} onChange={(e) => setStartDate(e.target.value)} />
                        </div>
                        <div>
                            <label className={labelCls}>End Date</label>
                            <input type="date" className={inputCls} value={endDate} onChange={(e) => setEndDate(e.target.value)} />
                        </div>
                    </div>
                    <div>
                        <label className={labelCls}>Reason / Notes</label>
                        <textarea className={`${inputCls} min-h-[70px]`} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Official reason for leave..." />
                    </div>
                    <label className="flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
                        <input type="checkbox" checked={markOnLeave} onChange={(e) => setMarkOnLeave(e.target.checked)} className="rounded text-blue-600" />
                        Update teacher status to &ldquo;On Leave&rdquo; immediately
                    </label>
                </div>

                <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-100 flex justify-end gap-2">
                    <button type="button" onClick={onClose} className="px-4 py-2 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-600 cursor-pointer">Cancel</button>
                    <button
                        type="button"
                        disabled={saving}
                        onClick={async () => {
                            setSaving(true);
                            await onSubmit({ leave_type: leaveType, start_date: startDate, end_date: endDate, reason: reason || 'Approved Leave', markOnLeave });
                            setSaving(false);
                        }}
                        className="px-4 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-extrabold cursor-pointer disabled:opacity-50"
                    >
                        {saving ? 'Granting...' : 'Approve & Grant Leave'}
                    </button>
                </div>
            </div>
        </div>
    );
}
