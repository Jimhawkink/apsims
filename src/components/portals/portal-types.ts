'use client';

export type PortalUserType = 'parent' | 'student' | 'teacher' | 'principal' | 'bursar';

export interface PortalStudentLite {
    id: number;
    first_name: string;
    last_name: string;
    admission_number: string;
    form_id?: number;
    guardian_name?: string;
    guardian_phone?: string;
    guardian_email?: string;
    school_forms?: { form_name?: string };
    school_streams?: { stream_name?: string };
}

export interface PortalTeacherLite {
    id: number;
    first_name: string;
    last_name: string;
    tsc_number?: string;
    phone?: string;
    email?: string;
    department?: string;
}

export interface PortalUser {
    id: number;
    user_type: PortalUserType;
    linked_student_id?: number | null;
    linked_teacher_id?: number | null;
    username: string;
    full_name?: string | null;
    email?: string | null;
    phone?: string | null;
    avatar_url?: string | null;
    is_active: boolean;
    last_login?: string | null;
    login_count?: number | null;
    created_at?: string;
    school_students?: { id: number; first_name: string; last_name: string; admission_number: string } | null;
    school_teachers?: { id: number; first_name: string; last_name: string; tsc_number?: string } | null;
}

export interface PortalNotification {
    id: number;
    portal_user_id?: number | null;
    title: string;
    message?: string | null;
    type: string;
    is_read: boolean;
    student_id?: number | null;
    created_at: string;
}

export interface PortalActivityLog {
    id: number;
    portal_user_id: number;
    action?: string;
    details?: any;
    ip_address?: string;
    created_at: string;
}

export interface ParentStudentLink {
    id: number;
    portal_user_id: number;
    student_id: number;
    relationship?: string;
    school_students?: {
        id: number;
        first_name: string;
        last_name: string;
        admission_number: string;
        school_forms?: { form_name?: string };
    };
}

export interface SchoolBrandInfo {
    school_name?: string;
    motto?: string;
    school_motto?: string;
    registration_number?: string;
    knec_code?: string;
    county?: string;
    postal_address?: string;
    phone1?: string;
    phone?: string;
    phone_number?: string;
    email?: string;
    logo_url?: string;
}

export type PortalSortField = 'name' | 'username' | 'type' | 'status' | 'last_login' | 'logins' | 'created_at';
export type SortDir = 'asc' | 'desc';

export type PortalColumnKey =
    | 'username'
    | 'type'
    | 'linked_entity'
    | 'contact'
    | 'engagement'
    | 'last_login'
    | 'status';

export const DEFAULT_PORTAL_COLS: Record<PortalColumnKey, boolean> = {
    username: true,
    type: true,
    linked_entity: true,
    contact: true,
    engagement: true,
    last_login: true,
    status: true,
};

export const PORTAL_COL_LABELS: Record<PortalColumnKey, string> = {
    username: 'Username & Created',
    type: 'Portal Role',
    linked_entity: 'Linked Student / Teacher',
    contact: 'Phone & Email',
    engagement: 'Login Hits & Alerts',
    last_login: 'Last Active',
    status: 'Account Access',
};

export const PORTAL_ROLE_CONFIG: Record<
    PortalUserType,
    {
        label: string;
        short: string;
        badge: string;
        color: string;
        bg: string;
        border: string;
        gradient: string;
        apkPortal: string;
    }
> = {
    parent: {
        label: 'Parent',
        short: 'PARENT',
        badge: '👨‍👩‍👧 Parent',
        color: '#1d4ed8',
        bg: '#eff6ff',
        border: '#bfdbfe',
        gradient: 'linear-gradient(135deg, #2563eb, #1d4ed8)',
        apkPortal: 'Parent Portal (Fees · M-Pesa · Report Cards)',
    },
    student: {
        label: 'Student',
        short: 'STUDENT',
        badge: '👨‍🎓 Student',
        color: '#7c3aed',
        bg: '#f5f3ff',
        border: '#ddd6fe',
        gradient: 'linear-gradient(135deg, #7c3aed, #6d28d9)',
        apkPortal: 'Student Portal (Timetable · Results · CBC)',
    },
    teacher: {
        label: 'Teacher',
        short: 'TEACHER',
        badge: '👨‍🏫 Teacher',
        color: '#b45309',
        bg: '#fffbeb',
        border: '#fde68a',
        gradient: 'linear-gradient(135deg, #f59e0b, #d97706)',
        apkPortal: 'Teacher Portal (Marks · Roll Call · Timetable)',
    },
    principal: {
        label: 'Principal',
        short: 'PRINCIPAL',
        badge: '👑 Principal',
        color: '#b91c1c',
        bg: '#fef2f2',
        border: '#fecaca',
        gradient: 'linear-gradient(135deg, #dc2626, #b91c1c)',
        apkPortal: 'Executive Command (Analytics · Approvals)',
    },
    bursar: {
        label: 'Bursar',
        short: 'BURSAR',
        badge: '🏦 Bursar',
        color: '#0e7490',
        bg: '#ecfeff',
        border: '#a5f3fc',
        gradient: 'linear-gradient(135deg, #0891b2, #0e7490)',
        apkPortal: 'Finance & Stores (Fees · KCB Buni · P&L)',
    },
};

export const NOTIF_TYPE_CFG: Record<string, { label: string; emoji: string; bg: string; color: string; border: string }> = {
    info: { label: 'Info', emoji: '📢', bg: '#eff6ff', color: '#1d4ed8', border: '#bfdbfe' },
    fee: { label: 'Fee Alert', emoji: '💰', bg: '#fffbeb', color: '#b45309', border: '#fde68a' },
    result: { label: 'Exam Result', emoji: '📊', bg: '#ecfdf5', color: '#047857', border: '#a7f3d0' },
    attendance: { label: 'Attendance', emoji: '📋', bg: '#ecfeff', color: '#0e7490', border: '#a5f3fc' },
    health: { label: 'Clinic / Health', emoji: '🏥', bg: '#fef2f2', color: '#b91c1c', border: '#fecaca' },
    general: { label: 'General', emoji: '🔔', bg: '#f5f3ff', color: '#6d28d9', border: '#ddd6fe' },
};

export function generateStrongPassword(length = 10): string {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789@#';
    let pw = '';
    for (let i = 0; i < length; i++) {
        pw += chars[Math.floor(Math.random() * chars.length)];
    }
    return pw;
}

export function formatKenyanWA(phone?: string | null): string {
    if (!phone) return '';
    const digits = phone.replace(/\D/g, '');
    if (!digits) return '';
    if (digits.startsWith('0')) return '254' + digits.slice(1);
    if (digits.startsWith('254')) return digits;
    if (digits.length === 9 && (digits.startsWith('7') || digits.startsWith('1'))) return '254' + digits;
    return digits;
}

export function formatRelativeDate(iso?: string | null): string {
    if (!iso) return 'Never';
    const d = new Date(iso);
    if (isNaN(d.getTime())) return 'Never';
    const diffMins = Math.floor((Date.now() - d.getTime()) / 60000);
    if (diffMins < 2) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return `${diffHours}h ago`;
    const diffDays = Math.floor(diffHours / 24);
    if (diffDays < 7) return `${diffDays}d ago`;
    return d.toLocaleDateString('en-KE', { day: '2-digit', month: 'short', year: 'numeric' });
}
