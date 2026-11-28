export interface PrincipalReportPayload {
  meta: {
    mode: 'service_role' | 'client_anon';
    fetchedAt: string;
    totalTablesQueried: number;
    populatedTablesCount: number;
    totalRecordsCount: number;
  };
  school: any;
  allSchools: any[];
  settings: any[];
  financeSchool: any;
  financeYears: any[];
  financeBudget: any[];
  financeIncomeStatement: any[];
  financeBalanceSheet: any[];
  financeCashFlow: any[];
  financeNotes: any[];

  terms: any[];
  academicYears: any[];
  forms: any[];
  streams: any[];
  classes: any[];
  departments: any[];
  subjects: any[];
  studentSubjects844: any[];
  subjectTeachers: any[];
  teachers: any[];
  supportTeachers: any[];
  subordinateStaff: any[];
  students: any[];

  examTypes: any[];
  exams: any[];
  examSeries: any[];
  examMarks: any[];
  schoolMarks: any[];
  gradingSystem: any[];
  gradingSchemes: any[];
  marksLock: any[];
  reportReleases: any[];
  classTargets: any[];
  studentRankings: any[];
  kcseHistory: any[];
  kcseSubjectHistory: any[];

  cbcAssessments: any[];
  cbcSummaries: any[];
  cbcFlags: any[];
  cbcMarkScores: any[];
  cbcPathways: any[];
  cbcPathwaySubjects: any[];
  cbcSeniorPathways: any[];
  cbcStudentSubjects: any[];
  cbcTeacherNotes: any[];
  cbcComments: any[];
  cbcRubricConfig: any[];
  cbcSchemes: any[];
  schoolCbcLearningAreas: any[];
  schoolCbcStrands: any[];
  schoolCbcSubStrands: any[];
  jssLearningAreas: any[];
  jssLearnerProfiles: any[];
  jssMarks: any[];
  jssSatTasks: any[];
  jssSatScores: any[];
  jssTransitionReports: any[];
  kpseaScores: any[];
  kicdLessonPlans: any[];
  sbaTasks: any[];
  sbaScores: any[];
  sbaEvidence: any[];

  feePayments: any[];
  feeStructures: any[];
  feeAllocations: any[];
  feeInvoices: any[];
  feeWaivers: any[];
  bursaries: any[];
  scholarships: any[];
  voteHeads: any[];
  remedialTerms: any[];
  remedialPrograms: any[];
  remedialPayments: any[];
  mpesaTransactions: any[];
  mpesaSummary: {
    totalCount: number;
    totalAmount: number;
    completedCount: number;
    completedAmount: number;
    processingCount: number;
    failedCount: number;
  };
  auditLogTotal?: number;
  roleDefinitions?: any[];
  schoolUsers?: any[];
  kcbTransactions: any[];

  incomes: any[];
  incomeRecords: any[];
  expenses: any[];
  expenseCategories: any[];
  expenseVouchers: any[];
  paymentVouchers: any[];
  budgetHeads: any[];
  budgetVotes: any[];
  budgetAllocations: any[];
  capitation: any[];
  grants: any[];
  bankAccounts: any[];
  cheques: any[];
  cashbook: any[];
  pettyCash: any[];
  trialBalance: any[];
  plStatement: any[];
  balanceSheet: any[];
  etimsConfig: any;
  governmentReturns: any[];

  payroll: any[];
  payrollSchedule: any[];
  salaryAdvances: any[];
  staffLoans: any[];
  staffBenefits: any[];
  staffAppraisals: any[];
  teacherAppraisals: any[];
  teacherCpd: any[];
  teacherLeaves: any[];
  staffAttendance: any[];

  assets: any[];
  assetsUltra: any[];
  assetMaintenance: any[];
  libraryBooks: any[];
  libraryCheckouts: any[];
  libraryTransactions: any[];
  storeItems: any[];
  storePurchases: any[];
  storeIssuances: any[];
  storeIssuanceApprovals: any[];
  storeAuditLog: any[];
  purchaseOrders: any[];
  poItems: any[];
  suppliers: any[];
  supplierInvoices: any[];
  supplierPayments: any[];
  classrooms: any[];

  schemesOfWork: any[];
  schemeWeeks: any[];
  schemeLessons: any[];
  topics: any[];
  lessonPlans: any[];
  syllabusCoverage: any[];
  timetableEntries: any[];
  timetablePeriods: any[];
  timetableRequirements: any[];

  attendance: any[];
  dailyAttendance: any[];
  disciplineRecords: any[];
  disciplineLegacy: any[];
  guidanceReferrals: any[];
  guidanceSessions: any[];
  clinicVisits: any[];
  healthRecords: any[];
  leaveOuts: any[];
  biometricLogs: any[];
  admissions: any[];
  alumni: any[];
  hostels: any[];
  transportRoutes: any[];
  transportVehicles: any[];
  bogMeetings: any[];
  bogMembers: any[];
  bogResolutions: any[];
  academicEvents: any[];
  portalUsers: any[];
  chatRooms: any[];
  chatMessages: any[];
  auditLog: any[];
  reportCardLayouts: any[];
  documentCounters: any[];

  tableRegistry: TableRegistryEntry[];
}

export interface TableRegistryEntry {
  table: string;
  title?: string;
  domain: string;
  count: number;
  columns: string[];
  summary?: string;
  previewRows?: any[];
}

export function formatTableTitle(name: string): string {
  return name
    .replace(/^(school_|finance_)/, '')
    .replace(/_/g, ' ')
    .replace(/\b(cbc|jss|kpsea|kicd|sba|kcse|mpesa|kcb|etims|po|bog|pl)\b/gi, (m) => m.toUpperCase())
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export function sanitizeRowForDisplay(row: any): Record<string, string> {
  if (!row || typeof row !== 'object') return {};
  const skip = new Set(['id', 'password_hash', 'reset_token', 'sms_api_key', 'consumer_secret', 'passkey', 'smtp_pass', 'raw_callback', 'tenant_id', 'created_at', 'updated_at']);
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(row)) {
    if (skip.has(k) || v === null || v === undefined || v === '') continue;
    if (typeof v === 'object') continue;
    const str = String(v).trim();
    if (!str) continue;
    out[k] = str.length > 42 ? `${str.slice(0, 39)}...` : str;
    if (Object.keys(out).length >= 4) break;
  }
  return out;
}

export const DOMAIN_COLORS: Record<string, { badge: string; text: string; bg: string; border: string }> = {
  'Academics & Exams': { badge: '#4f46e5', text: '#3730a3', bg: '#eef2ff', border: '#c7d2fe' },
  'CBC & JSS / KPSEA': { badge: '#0891b2', text: '#155e75', bg: '#ecfeff', border: '#a5f3fc' },
  'Fees & Digital Pay': { badge: '#059669', text: '#065f46', bg: '#ecfdf5', border: '#a7f3d0' },
  'Accounting & Finance': { badge: '#2563eb', text: '#1e40af', bg: '#eff6ff', border: '#bfdbfe' },
  'Payroll & HR': { badge: '#7c3aed', text: '#5b21b6', bg: '#f5f3ff', border: '#ddd6fe' },
  'Assets, Stores & Procurement': { badge: '#d97706', text: '#92400e', bg: '#fffbeb', border: '#fde68a' },
  'Students & Welfare': { badge: '#e11d48', text: '#9f1239', bg: '#fff1f2', border: '#fecdd3' },
  'Schemes & Timetable': { badge: '#0d9488', text: '#115e59', bg: '#f0fdfa', border: '#99f6e4' },
  'Governance & System': { badge: '#475569', text: '#334155', bg: '#f8fafc', border: '#cbd5e1' },
};

export function classifyTableDomain(name: string): string {
  if (/^(cbc_|jss_|kpsea|kicd|sba|school_cbc|school_sba|school_kicd)/.test(name)) return 'CBC & JSS / KPSEA';
  if (/exam|marks|grading|kcse|ranking|report_|subject|question|paper|remedial|promotion|target/.test(name)) return 'Academics & Exams';
  if (/fee|bursary|scholarship|mpesa|kcb|jenga|payment_attempt|vote_head/.test(name)) return 'Fees & Digital Pay';
  if (/finance_|income|expense|cashbook|petty|bank|cheque|trial|pl_statement|balance_sheet|budget|capitation|grant|etims|government|voucher/.test(name)) return 'Accounting & Finance';
  if (/payroll|salary|teacher|staff|appraisal|cpd|leave_requests|substitution|duty/.test(name)) return 'Payroll & HR';
  if (/asset|store|purchase|supplier|po_|library|rim_paper|classroom/.test(name)) return 'Assets, Stores & Procurement';
  if (/scheme|topic|lesson|syllabus|timetable|curriculum|homework|lms/.test(name)) return 'Schemes & Timetable';
  if (/student|attendance|discipline|guidance|clinic|health|leave_out|biometric|admission|alumni|hostel|transport|club|award/.test(name)) return 'Students & Welfare';
  return 'Governance & System';
}

export const fmtKES = (n: any) =>
  `KES ${Math.round(Number(n || 0)).toLocaleString('en-KE')}`;

export const fmtKESDecimal = (n: any) =>
  `KES ${Number(n || 0).toLocaleString('en-KE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export const fmtCompactKES = (n: any) => {
  const v = Number(n || 0);
  if (Math.abs(v) >= 1_000_000) return `KES ${(v / 1_000_000).toFixed(2)}M`;
  if (Math.abs(v) >= 1_000) return `KES ${(v / 1_000).toFixed(1)}K`;
  return `KES ${Math.round(v).toLocaleString('en-KE')}`;
};

export const fmtDate = (d?: string | null) => {
  if (!d) return '—';
  const dt = new Date(d);
  if (Number.isNaN(dt.getTime())) return d;
  return dt.toLocaleDateString('en-KE', { day: '2-digit', month: 'short', year: 'numeric' });
};

export const GRADE_PALETTE: Record<string, { color: string; bg: string; border: string }> = {
  A:   { color: '#047857', bg: '#d1fae5', border: '#6ee7b7' },
  'A-':{ color: '#059669', bg: '#ecfdf5', border: '#a7f3d0' },
  'B+':{ color: '#0369a1', bg: '#e0f2fe', border: '#7dd3fc' },
  B:   { color: '#1d4ed8', bg: '#dbeafe', border: '#93c5fd' },
  'B-':{ color: '#4338ca', bg: '#e0e7ff', border: '#a5b4fc' },
  'C+':{ color: '#6d28d9', bg: '#ede9fe', border: '#c4b5fd' },
  C:   { color: '#7e22ce', bg: '#f3e8ff', border: '#d8b4fe' },
  'C-':{ color: '#b45309', bg: '#fef3c7', border: '#fcd34d' },
  'D+':{ color: '#c2410c', bg: '#ffedd5', border: '#fdba74' },
  D:   { color: '#dc2626', bg: '#fee2e2', border: '#fca5a5' },
  'D-':{ color: '#b91c1c', bg: '#ffe4e6', border: '#fda4af' },
  E:   { color: '#991b1b', bg: '#fef2f2', border: '#f87171' },
};

export const RUBRIC_PALETTE: Record<string, { color: string; bg: string; border: string; label: string }> = {
  EE: { color: '#047857', bg: '#d1fae5', border: '#6ee7b7', label: 'Exceeds Expectation' },
  ME: { color: '#1d4ed8', bg: '#dbeafe', border: '#93c5fd', label: 'Meets Expectation' },
  AE: { color: '#b45309', bg: '#fef3c7', border: '#fcd34d', label: 'Approaches Expectation' },
  BE: { color: '#b91c1c', bg: '#fee2e2', border: '#fca5a5', label: 'Below Expectation' },
};
