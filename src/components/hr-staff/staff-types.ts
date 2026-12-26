'use client';

export type StaffType = 'teacher' | 'support' | 'subordinate';

export interface StaffMember {
    id: number;
    staff_no?: string;
    tsc_number?: string;
    first_name: string;
    middle_name?: string;
    last_name: string;
    email?: string;
    phone?: string;
    gender: string;
    id_number?: string;
    qualification?: string;
    specialization?: string;
    department?: string;
    departments?: string[];
    subjects?: string[];
    designation?: string;
    role?: string;
    basic_salary: number;
    status: string;
    date_of_employment?: string;
    date_hired?: string;
    employment_date?: string;
    employment_type?: string;
    contract_type?: string;
    bank_name?: string;
    bank_account?: string;
    kra_pin?: string;
    nhif_no?: string;
    nssf_no?: string;
    emergency_contact_name?: string;
    emergency_contact_phone?: string;
    county?: string;
    sub_county?: string;
    nationality?: string;
    date_of_birth?: string;
    card_number?: string;
    card_status?: string;
    notes?: string;
    created_at: string;
    _type: StaffType;
    _typeLabel: string;
}

export interface StaffFormState {
    first_name: string;
    middle_name: string;
    last_name: string;
    email: string;
    phone: string;
    gender: string;
    id_number: string;
    qualification: string;
    specialization: string;
    department: string;
    designation: string;
    role: string;
    basic_salary: number;
    status: string;
    staff_no: string;
    tsc_number: string;
    date_of_employment: string;
    contract_type: string;
    bank_name: string;
    bank_account: string;
    kra_pin: string;
    nhif_no: string;
    nssf_no: string;
    emergency_contact_name: string;
    emergency_contact_phone: string;
    county: string;
    notes: string;
}

export interface SchoolProfile {
    school_name?: string;
    motto?: string;
    registration_number?: string;
    knec_code?: string;
    county?: string;
    sub_county?: string;
    postal_address?: string;
    phone1?: string;
    phone?: string;
    email?: string;
    principal_name?: string;
}

export interface StaffHRContextData {
    payrollByKey: Record<string, any[]>;
    advancesByKey: Record<string, any[]>;
    loansByTeacherId: Record<number, any[]>;
    leavesByTeacherId: Record<number, any[]>;
    appraisalsByTeacherId: Record<number, any[]>;
    cpdByTeacherId: Record<number, any[]>;
    disciplineByTeacherId: Record<number, any[]>;
    todayAttendanceByKey: Record<string, any>;
    attendanceHistoryByKey: Record<string, any[]>;
    subjectsByTeacherId: Record<number, string[]>;
    classesByTeacherId: Record<number, string[]>;
}

export type SortField = 'name' | 'type' | 'department' | 'salary' | 'hire_date' | 'status' | 'compliance';
export type SortDir = 'asc' | 'desc';

export type ColumnKey =
    | 'staff_id'
    | 'type'
    | 'department'
    | 'contact'
    | 'salary'
    | 'statutory'
    | 'attendance'
    | 'tenure'
    | 'status';

export const DEFAULT_VISIBLE_COLS: Record<ColumnKey, boolean> = {
    staff_id: true,
    type: true,
    department: true,
    contact: true,
    salary: true,
    statutory: true,
    attendance: true,
    tenure: false,
    status: true,
};

export const COLUMN_LABELS: Record<ColumnKey, string> = {
    staff_id: 'Staff / TSC ID',
    type: 'Category',
    department: 'Dept / Role / Subjects',
    contact: 'Phone & Email',
    salary: 'Basic & Est. Net',
    statutory: 'KRA / Bank Readiness',
    attendance: 'Today & HR Signals',
    tenure: 'Hire Date & Tenure',
    status: 'Duty Status',
};

export const emptyStaffForm: StaffFormState = {
    first_name: '',
    middle_name: '',
    last_name: '',
    email: '',
    phone: '',
    gender: 'Male',
    id_number: '',
    qualification: '',
    specialization: '',
    department: '',
    designation: '',
    role: '',
    basic_salary: 0,
    status: 'Active',
    staff_no: '',
    tsc_number: '',
    date_of_employment: '',
    contract_type: 'Permanent',
    bank_name: '',
    bank_account: '',
    kra_pin: '',
    nhif_no: '',
    nssf_no: '',
    emergency_contact_name: '',
    emergency_contact_phone: '',
    county: '',
    notes: '',
};

export const TYPE_CONFIG: Record<
    StaffType,
    { label: string; short: string; color: string; bg: string; border: string; orbTone: 'indigo' | 'cyan' | 'emerald' }
> = {
    teacher: {
        label: 'TSC Teacher',
        short: 'TSC',
        color: '#3730a3',
        bg: '#eef2ff',
        border: '#c7d2fe',
        orbTone: 'indigo',
    },
    support: {
        label: 'Support Teacher',
        short: 'BOM',
        color: '#0369a1',
        bg: '#e0f2fe',
        border: '#bae6fd',
        orbTone: 'cyan',
    },
    subordinate: {
        label: 'Support Staff',
        short: 'SUPPORT',
        color: '#047857',
        bg: '#d1fae5',
        border: '#a7f3d0',
        orbTone: 'emerald',
    },
};

export const DEPARTMENT_PRESETS = [
    'Mathematics',
    'Sciences (Bio / Chem / Phy)',
    'Languages (Eng / Kisw)',
    'Humanities (Hist / Geo / CRE)',
    'Technical & Creative Arts',
    'ICT & Computer Studies',
    'Administration & Bursar',
    'Boarding & Catering',
    'Security & Maintenance',
    'Library & Laboratories',
    'Guidance & Counselling',
];

export const STATUS_OPTIONS = ['Active', 'On Leave', 'Inactive', 'Terminated'];

export const fmtKES = (n: number) =>
    new Intl.NumberFormat('en-KE', { style: 'currency', currency: 'KES', maximumFractionDigits: 0 }).format(n || 0);

export const fmtShortKES = (n: number) => {
    if (!n) return 'KES 0';
    if (n >= 1_000_000) return `KES ${(n / 1_000_000).toFixed(2)}M`;
    if (n >= 1_000) return `KES ${(n / 1_000).toFixed(1)}K`;
    return fmtKES(n);
};

export const staffKey = (s: Pick<StaffMember, '_type' | 'id'> | { _type: StaffType; id: number }) =>
    `${s._type}:${s.id}`;

export const normalizePayrollType = (t: StaffType) =>
    t === 'teacher' ? 'TSC Teacher' : t === 'support' ? 'Support Teacher' : 'Subordinate';

export function getStaffHireDate(s: StaffMember): string {
    return s.employment_date || s.date_of_employment || s.date_hired || '';
}

export function calcTenureLabel(dateStr: string): string {
    if (!dateStr) return '—';
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return '—';
    const diffMs = Date.now() - d.getTime();
    if (diffMs < 0) return 'Upcoming';
    const years = Math.floor(diffMs / (365.25 * 86400000));
    const months = Math.floor((diffMs % (365.25 * 86400000)) / (30.44 * 86400000));
    if (years > 0) return `${years}y ${months}m`;
    return `${Math.max(1, months)}m`;
}

// ── Kenya 2025/2026 KRA Statutory Calculator (matches hr-payroll/payroll engine) ──
const KE_PAYE_BANDS = [
    { max: 24000, rate: 0.1 },
    { max: 32333, rate: 0.25 },
    { max: 500000, rate: 0.3 },
    { max: 800000, rate: 0.325 },
    { max: Infinity, rate: 0.35 },
];

export interface KenyaStatutoryEstimate {
    grossPay: number;
    nssf: number;
    shif: number;
    housingLevy: number;
    paye: number;
    totalDeductions: number;
    netPay: number;
}

export function calcKenyaPayrollEstimate(grossPay: number): KenyaStatutoryEstimate {
    const gross = Math.max(0, Number(grossPay) || 0);
    if (gross === 0) {
        return { grossPay: 0, nssf: 0, shif: 0, housingLevy: 0, paye: 0, totalDeductions: 0, netPay: 0 };
    }
    const tier1 = Math.round(Math.min(gross, 7000) * 0.06);
    const tier2 = Math.round(Math.max(0, Math.min(gross, 36000) - 7000) * 0.06);
    const nssf = tier1 + tier2;
    const shif = Math.round(gross * 0.0275);
    const insuranceRelief = Math.min(Math.round(shif * 0.15), 5000);
    const housingLevy = Math.round(gross * 0.015);

    let taxable = Math.max(0, gross - nssf);
    let rawTax = 0;
    let prev = 0;
    for (const b of KE_PAYE_BANDS) {
        if (taxable <= 0) break;
        const slice = Math.min(taxable, b.max - prev);
        rawTax += slice * b.rate;
        prev = b.max;
        taxable -= slice;
    }
    const paye = Math.max(0, Math.round(rawTax - 2400 - insuranceRelief));
    const totalDeductions = paye + shif + nssf + housingLevy;
    const netPay = Math.max(0, gross - totalDeductions);
    return { grossPay: gross, nssf, shif, housingLevy, paye, totalDeductions, netPay };
}

// ── Compliance & Data Completeness Evaluator ──
export interface ComplianceReport {
    score: number;
    missing: string[];
    complete: boolean;
}

export function evaluateCompliance(s: StaffMember): ComplianceReport {
    const checks: [string, boolean][] = [
        ['Phone', Boolean(s.phone?.trim())],
        ['National ID', Boolean(s.id_number?.trim())],
        ['KRA PIN', Boolean(s.kra_pin?.trim())],
        ['SHIF/NHIF', Boolean(s.nhif_no?.trim())],
        ['NSSF', Boolean(s.nssf_no?.trim())],
        ['Bank Account', Boolean(s.bank_name?.trim() && s.bank_account?.trim())],
        ['Salary > 0', Number(s.basic_salary) > 0],
        ['Emergency Contact', Boolean(s.emergency_contact_phone?.trim())],
    ];
    if (s._type === 'teacher') {
        checks.push(['TSC No.', Boolean(s.tsc_number?.trim())]);
    }
    const passed = checks.filter(([, ok]) => ok).length;
    const missing = checks.filter(([, ok]) => !ok).map(([label]) => label);
    return {
        score: Math.round((passed / checks.length) * 100),
        missing,
        complete: missing.length === 0,
    };
}

export const getTableForStaffType = (t: StaffType) =>
    t === 'teacher'
        ? 'school_teachers'
        : t === 'support'
          ? 'school_support_teachers'
          : 'school_subordinate_staff';

export function buildPayloadForStaffType(form: StaffFormState, t: StaffType): Record<string, any> {
    const base: Record<string, any> = {
        first_name: form.first_name.trim(),
        last_name: form.last_name.trim(),
        phone: form.phone.trim() || null,
        gender: form.gender || 'Male',
        status: form.status || 'Active',
        basic_salary: Number(form.basic_salary) || 0,
        staff_no: form.staff_no.trim() || null,
        id_number: form.id_number.trim() || null,
        email: form.email.trim() || null,
        qualification: form.qualification.trim() || null,
        notes: form.notes.trim() || null,
        emergency_contact_name: form.emergency_contact_name.trim() || null,
        emergency_contact_phone: form.emergency_contact_phone.trim() || null,
        bank_name: form.bank_name.trim() || null,
        bank_account: form.bank_account.trim() || null,
        kra_pin: form.kra_pin.trim() || null,
        nhif_no: form.nhif_no.trim() || null,
        nssf_no: form.nssf_no.trim() || null,
    };

    if (t === 'teacher') {
        base.tsc_number = form.tsc_number.trim() || null;
        base.middle_name = form.middle_name.trim() || null;
        base.department = form.department.trim() || null;
        base.designation = form.designation.trim() || null;
        base.specialization = form.specialization.trim() || null;
        base.county = form.county.trim() || null;
        base.employment_type = form.contract_type || 'Permanent';
        base.employment_date = form.date_of_employment || null;
        base.date_of_employment = form.date_of_employment || null;
    } else if (t === 'support') {
        base.contract_type = form.contract_type || 'Contract';
        base.date_hired = form.date_of_employment || null;
        base.department = form.department.trim() || null;
        base.designation = form.designation.trim() || null;
    } else {
        base.role = form.role.trim() || form.designation.trim() || 'Support Staff';
        base.department = form.department.trim() || null;
        base.date_hired = form.date_of_employment || null;
    }
    return base;
}

/**
 * Schema-resilient Supabase writer: if an optional column does not exist on
 * school_support_teachers or school_subordinate_staff in the target DB,
 * strips that exact PostgREST unknown column and retries automatically.
 */
export async function saveStaffWithSchemaFallback(
    supabaseClient: any,
    table: string,
    payload: Record<string, any>,
    editingId?: number | null
) {
    const working = { ...payload };
    for (let attempt = 0; attempt < 15; attempt++) {
        const res = editingId
            ? await supabaseClient.from(table).update(working).eq('id', editingId)
            : await supabaseClient.from(table).insert([working]);

        if (!res.error) return res;
        const msg: string = res.error?.message || '';
        const match = msg.match(/Could not find the '([^']+)' column/);
        if (match && match[1] && match[1] in working) {
            delete working[match[1]];
            continue;
        }
        return res;
    }
    return { error: { message: 'Exceeded schema fallback retries while saving staff record.' } };
}
