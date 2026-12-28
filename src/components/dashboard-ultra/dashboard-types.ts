'use client';

export type DashboardTabKey =
  | 'overview'
  | 'trends'
  | 'finance'
  | 'academics'
  | 'staff'
  | 'stores'
  | 'portals';

export type DateRangeKey = 'today' | 'week' | 'month' | 'term' | 'year' | 'custom';

export interface DashboardSchoolInfo {
  school_name: string;
  motto?: string;
  registration_number?: string;
  knec_code?: string;
  county?: string;
  postal_address?: string;
  phone1?: string;
  email?: string;
  logo_url?: string;
}

export interface AlJazeeraHeadline {
  id: string;
  category: 'FINANCE' | 'ACADEMICS' | 'CBC / KICD' | 'ATTENDANCE' | 'TIMETABLE' | 'SECURITY' | 'OPERATIONS';
  priority: 'live' | 'alert' | 'up' | 'info';
  text: string;
  metricBadge?: string;
  href: string;
}

export interface StudentDefaulterRow {
  studentId: number;
  name: string;
  admNo: string;
  formName: string;
  formId: number | null;
  phone: string;
  expected: number;
  paid: number;
  balance: number;
  pctPaid: number;
}

export interface ExamPaperBrief {
  id: number;
  paper_title: string;
  subject_name: string;
  form_name: string;
  total_marks: number;
  duration_minutes: number;
  status: string;
  paper_type: string;
  curriculum: string;
  created_at?: string;
}

export interface AuditTrailRow {
  id: number;
  action?: string;
  module?: string;
  details?: string;
  username?: string;
  user_role?: string;
  created_at?: string;
}

export interface HubShortcutItem {
  label: string;
  href: string;
  desc: string;
  category: 'Finance & KNEC' | 'CBC & JSS' | 'Exams & AI' | 'Staffing & Biometrics' | 'Portals & Security' | 'Facilities & Welfare';
  color: string;
  bg: string;
  badge?: string;
}

export const fmtKes = (n: number) =>
  new Intl.NumberFormat('en-KE', {
    style: 'currency',
    currency: 'KES',
    maximumFractionDigits: 0,
  }).format(n || 0);

export const fmtShortKes = (n: number) => {
  const v = Math.abs(n || 0);
  const sign = n < 0 ? '-' : '';
  if (v >= 1_000_000) return `${sign}KES ${(v / 1_000_000).toFixed(2)}M`;
  if (v >= 1_000) return `${sign}KES ${(v / 1_000).toFixed(1)}K`;
  return `${sign}KES ${Math.round(v)}`;
};

export const fmtNum = (n: number) => new Intl.NumberFormat('en-KE').format(n || 0);

export const calcPct = (a: number, b: number) => (b > 0 ? Math.round((a / b) * 100) : 0);

/** Official Kenyan 12-point KCSE Grade Conversion */
export function scoreToKnecGrade(score: number): { grade: string; points: number; color: string; bg: string } {
  const s = Number(score || 0);
  if (s >= 80) return { grade: 'A', points: 12, color: '#059669', bg: '#d1fae5' };
  if (s >= 75) return { grade: 'A-', points: 11, color: '#10b981', bg: '#ecfdf5' };
  if (s >= 70) return { grade: 'B+', points: 10, color: '#1d4ed8', bg: '#dbeafe' };
  if (s >= 65) return { grade: 'B', points: 9, color: '#2563eb', bg: '#eff6ff' };
  if (s >= 60) return { grade: 'B-', points: 8, color: '#0284c7', bg: '#e0f2fe' };
  if (s >= 55) return { grade: 'C+', points: 7, color: '#0891b2', bg: '#cffafe' };
  if (s >= 50) return { grade: 'C', points: 6, color: '#d97706', bg: '#fef3c7' };
  if (s >= 45) return { grade: 'C-', points: 5, color: '#ea580c', bg: '#ffedd5' };
  if (s >= 40) return { grade: 'D+', points: 4, color: '#f97316', bg: '#fff7ed' };
  if (s >= 35) return { grade: 'D', points: 3, color: '#dc2626', bg: '#fee2e2' };
  if (s >= 30) return { grade: 'D-', points: 2, color: '#b91c1c', bg: '#fee2e2' };
  return { grade: 'E', points: 1, color: '#991b1b', bg: '#fecaca' };
}

export function scoreToCbcRubric(score: number): { code: 'EE' | 'ME' | 'AE' | 'BE'; label: string; color: string } {
  const s = Number(score || 0);
  if (s >= 80) return { code: 'EE', label: 'Exceeding Expectations', color: '#059669' };
  if (s >= 50) return { code: 'ME', label: 'Meeting Expectations', color: '#2563eb' };
  if (s >= 40) return { code: 'AE', label: 'Approaching Expectations', color: '#d97706' };
  return { code: 'BE', label: 'Below Expectations', color: '#dc2626' };
}

export const COMMAND_HUB_SHORTCUTS: HubShortcutItem[] = [
  // Finance & KNEC
  { label: 'Collect Fee Payment', href: '/dashboard/fees/collect', desc: 'Instant receipting & M-Pesa STK', category: 'Finance & KNEC', color: '#059669', bg: '#ecfdf5', badge: 'LIVE' },
  { label: 'M-Pesa Reconciliation', href: '/dashboard/fees/mpesa-reconciliation', desc: 'Paybill & Till auto-match ledger', category: 'Finance & KNEC', color: '#10b981', bg: '#f0fdf4' },
  { label: 'P&L Statement & Cashbook', href: '/dashboard/fees/reports/pl', desc: 'IPSAS surplus, burn rate & income', category: 'Finance & KNEC', color: '#0d9488', bg: '#f0fdfa' },
  { label: 'Fee Analytics Studio', href: '/dashboard/fees/analytics', desc: 'Vote-head & arrears telemetry', category: 'Finance & KNEC', color: '#0891b2', bg: '#ecfeff' },
  { label: 'Demand Letters & SMS', href: '/dashboard/fees/bulk-reminders', desc: 'Automated parent balance alerts', category: 'Finance & KNEC', color: '#7c3aed', bg: '#f5f3ff' },
  { label: 'Capitation & Grants', href: '/dashboard/capitation', desc: 'MoE tranche & bursary tracking', category: 'Finance & KNEC', color: '#1d4ed8', bg: '#eff6ff' },

  // CBC & JSS
  { label: 'CBC Command Centre', href: '/dashboard/cbc/command-centre', desc: 'School-wide KICD oversight', category: 'CBC & JSS', color: '#059669', bg: '#ecfdf5', badge: 'CBC' },
  { label: 'CBC & JSS Mark Entry', href: '/dashboard/exams/cbc-marks', desc: 'EE/ME/AE/BE rubric capture', category: 'CBC & JSS', color: '#0891b2', bg: '#ecfeff' },
  { label: 'CBC Reports Hub', href: '/dashboard/exams/cbc-reports', desc: 'Strand DNA & intervention flags', category: 'CBC & JSS', color: '#0284c7', bg: '#e0f2fe' },
  { label: 'JSS Pathways & Transition', href: '/dashboard/jss/transition', desc: 'Grade 9 -> Grade 10 STEM/Arts', category: 'CBC & JSS', color: '#7c3aed', bg: '#f5f3ff' },
  { label: 'KPSEA Grade 6 Hub', href: '/dashboard/exams/kpsea', desc: 'National SBA & CBA compliance', category: 'CBC & JSS', color: '#d97706', bg: '#fffbeb' },
  { label: 'Senior School Tracks', href: '/dashboard/cbc/senior-school', desc: 'Grade 10–12 pathway readiness', category: 'CBC & JSS', color: '#4f46e5', bg: '#eef2ff' },

  // Exams & AI
  { label: '8-4-4 Ultra Marks Entry', href: '/dashboard/exams/marks', desc: 'Forms 1–4 15-row pro datagrid', category: 'Exams & AI', color: '#1d4ed8', bg: '#eff6ff', badge: '8-4-4' },
  { label: 'AI Paper Generator', href: '/dashboard/exams/paper-generator', desc: 'Dual 8-4-4 & CBC exam synthesis', category: 'Exams & AI', color: '#4338ca', bg: '#eef2ff', badge: 'AI' },
  { label: 'Broadsheet & Merit List', href: '/dashboard/exams/broadsheet', desc: 'Class/stream KNEC rankings', category: 'Exams & AI', color: '#d97706', bg: '#fef3c7' },
  { label: 'Report Cards Engine', href: '/dashboard/exams/report-cards', desc: 'Print, QR verify & WhatsApp send', category: 'Exams & AI', color: '#2563eb', bg: '#eff6ff' },
  { label: 'KCSE Predictor & VA', href: '/dashboard/exams/kcse-prediction', desc: 'Value-added mean grade forecast', category: 'Exams & AI', color: '#7c3aed', bg: '#f5f3ff' },
  { label: 'Exam Integrity Shield', href: '/dashboard/exams/exam-integrity', desc: 'Anti-tamper anomaly detection', category: 'Exams & AI', color: '#dc2626', bg: '#fef2f2' },

  // Staffing & Biometrics
  { label: 'Dual Timetable Command', href: '/dashboard/timetable', desc: '8-4-4, CBC & Saturday remedials', category: 'Staffing & Biometrics', color: '#059669', bg: '#ecfdf5', badge: 'ASc+' },
  { label: 'HR & Staff Directory', href: '/dashboard/hr-payroll/staff', desc: 'TSC registry, contracts & leave', category: 'Staffing & Biometrics', color: '#2563eb', bg: '#eff6ff' },
  { label: 'Monthly Payroll Run', href: '/dashboard/hr-payroll/payroll', desc: 'PAYE, NSSF, SHIF & M-Pesa pay', category: 'Staffing & Biometrics', color: '#0891b2', bg: '#e0f2fe' },
  { label: 'ZKTeco Live Biometrics', href: '/dashboard/attendance/biometric-live', desc: 'Real-time gate punch telemetry', category: 'Staffing & Biometrics', color: '#7c3aed', bg: '#f5f3ff' },

  // Portals & Security
  { label: '5-Role Portals & APK Sync', href: '/dashboard/portals', desc: 'Parents, Teachers, Bursar, Admin', category: 'Portals & Security', color: '#1d4ed8', bg: '#eff6ff', badge: 'APK' },
  { label: 'Database Switch & Vault', href: '/dashboard/super-admin/database', desc: 'Zero-loss DB failover & backup', category: 'Portals & Security', color: '#059669', bg: '#ecfdf5' },
  { label: 'Super Admin RBAC Matrix', href: '/dashboard/super-admin', desc: 'Role permissions & audit forensics', category: 'Portals & Security', color: '#dc2626', bg: '#fef2f2' },
  { label: 'NEMIS & KNEC Exports', href: '/dashboard/nemis', desc: 'UPI validation & national files', category: 'Portals & Security', color: '#d97706', bg: '#fffbeb' },

  // Facilities & Welfare
  { label: 'Stores & Inventory Ultra', href: '/dashboard/stores/ultra', desc: 'Issuances, vouchers & low stock', category: 'Facilities & Welfare', color: '#0d9488', bg: '#f0fdfa' },
  { label: 'Library & Book Lending', href: '/dashboard/library-inventory/ultra', desc: 'Circulation, overdue & ISBN catalog', category: 'Facilities & Welfare', color: '#b45309', bg: '#fef3c7' },
  { label: 'Student Discipline & Leave', href: '/dashboard/discipline', desc: 'Cases, counselling & gate passes', category: 'Facilities & Welfare', color: '#e11d48', bg: '#fff1f2' },
  { label: 'Health Clinic & Boarding', href: '/dashboard/students/clinic', desc: 'Sickbay visits, allergies & hostels', category: 'Facilities & Welfare', color: '#db2777', bg: '#fdf2f8' },
];
