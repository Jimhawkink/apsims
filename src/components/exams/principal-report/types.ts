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

export interface LookupMaps {
  students: Map<number, string>;
  subjects: Map<number, string>;
  teachers: Map<number, string>;
  forms: Map<number, string>;
  streams: Map<number, string>;
  terms: Map<number, string>;
  pathways: Map<number, string>;
  learningAreas: Map<number, string>;
  strands: Map<number, string>;
  subStrands: Map<number, string>;
  schemes: Map<number, string>;
  weeks: Map<number, string>;
  suppliers: Map<number, string>;
  purchaseOrders: Map<number, string>;
  storeItems: Map<number, string>;
  voteHeads: Map<number, string>;
  expenseCategories: Map<number, string>;
  periods: Map<number, string>;
  chatRooms: Map<number, string>;
}

export function buildLookupMaps(payload?: PrincipalReportPayload | null): LookupMaps {
  const m = (): Map<number, string> => new Map();
  if (!payload) {
    return {
      students: m(), subjects: m(), teachers: m(), forms: m(), streams: m(), terms: m(),
      pathways: m(), learningAreas: m(), strands: m(), subStrands: m(), schemes: m(), weeks: m(),
      suppliers: m(), purchaseOrders: m(), storeItems: m(), voteHeads: m(), expenseCategories: m(),
      periods: m(), chatRooms: m(),
    };
  }
  const teachers = new Map<number, string>();
  (payload.teachers || []).forEach((t: any) =>
    teachers.set(Number(t.id), `${t.first_name || ''} ${t.last_name || ''}`.trim() || `Teacher #${t.id}`)
  );
  (payload.supportTeachers || []).forEach((t: any) => {
    if (!teachers.has(Number(t.id))) {
      teachers.set(Number(t.id), `${t.first_name || ''} ${t.last_name || ''} (Support)`.trim());
    }
  });
  teachers.set(-1, 'All / Unassigned');

  const learningAreas = new Map<number, string>([
    [1, 'English'], [2, 'Kiswahili'], [3, 'Mathematics'], [4, 'Integrated Science'],
    [5, 'Social Studies'], [6, 'Agriculture'], [7, 'Pre-Technical Studies'],
    [8, 'Business Studies'], [9, 'Creative Arts & Sports'],
    [10, 'Life Skills Education'], [11, 'Religious Education'],
  ]);
  (payload.jssLearningAreas || []).forEach((la: any) =>
    learningAreas.set(Number(la.id), la.name || la.area_name || `Area #${la.id}`)
  );
  (payload.schoolCbcLearningAreas || []).forEach((la: any) =>
    learningAreas.set(Number(la.id), la.area_name || la.name || `Area #${la.id}`)
  );

  const voteHeads = new Map<number, string>();
  (payload.voteHeads || []).forEach((v: any) => voteHeads.set(Number(v.id), v.name || `Vote #${v.id}`));
  (payload.budgetHeads || []).forEach((b: any) => {
    if (!voteHeads.has(Number(b.id))) voteHeads.set(Number(b.id), b.vote_head_name || `Head #${b.id}`);
  });

  return {
    students: new Map((payload.students || []).map((s: any) => [Number(s.id), `${s.first_name || ''} ${s.last_name || ''} (#${s.admission_number || s.admission_no || s.id})`.trim()])),
    subjects: new Map((payload.subjects || []).map((s: any) => [Number(s.id), s.subject_name || `Subject #${s.id}`])),
    teachers,
    forms: new Map((payload.forms || []).map((f: any) => [Number(f.id), f.form_name || `Form #${f.id}`])),
    streams: new Map((payload.streams || []).map((s: any) => [Number(s.id), s.stream_name || `Stream #${s.id}`])),
    terms: new Map((payload.terms || []).map((t: any) => [Number(t.id), `${t.term_name || 'Term'}${t.year ? ` (${t.year})` : ''}`])),
    pathways: new Map((payload.cbcPathways || []).map((p: any) => [Number(p.id), p.pathway_name || `Pathway #${p.id}`])),
    learningAreas,
    strands: new Map((payload.schoolCbcStrands || []).map((s: any) => [Number(s.id), s.strand_name || `Strand #${s.id}`])),
    subStrands: new Map((payload.schoolCbcSubStrands || []).map((s: any) => [Number(s.id), s.sub_strand_name || `Sub-Strand #${s.id}`])),
    schemes: new Map((payload.schemesOfWork || []).map((sc: any) => [Number(sc.id), `Scheme #${sc.id} (${sc.curriculum_type || 'KICD'})`])),
    weeks: new Map((payload.schemeWeeks || []).map((w: any) => [Number(w.id), w.week_title ? `Wk ${w.week_number}: ${w.week_title}` : `Week ${w.week_number || w.id}`])),
    suppliers: new Map((payload.suppliers || []).map((s: any) => [Number(s.id), s.supplier_name || `Supplier #${s.id}`])),
    purchaseOrders: new Map((payload.purchaseOrders || []).map((p: any) => [Number(p.id), p.po_number || `LPO #${p.id}`])),
    storeItems: new Map((payload.storeItems || []).map((i: any) => [Number(i.id), i.item_name || `Item #${i.id}`])),
    voteHeads,
    expenseCategories: new Map((payload.expenseCategories || []).map((c: any) => [Number(c.id), c.category_name || `Category #${c.id}`])),
    periods: new Map((payload.timetablePeriods || []).map((p: any) => [Number(p.id), p.period_name ? `${p.period_name} (${String(p.start_time || '').slice(0, 5)})` : `Period ${p.period_number || p.id}`])),
    chatRooms: new Map((payload.chatRooms || []).map((r: any) => [Number(r.id), r.room_name || `Room #${r.id}`])),
  };
}

export function formatHumanBoolean(col: string, val: boolean): { label: string; positive: boolean } {
  const c = col.toLowerCase();
  if (c === 'is_active') return { label: val ? 'Active' : 'Inactive', positive: val };
  if (c === 'is_class_teacher') return { label: val ? 'Class Teacher' : 'Subject Only', positive: val };
  if (c === 'is_compulsory') return { label: val ? 'Compulsory' : 'Elective', positive: val };
  if (c === 'is_current') return { label: val ? 'Current' : 'Past', positive: val };
  if (c === 'is_default') return { label: val ? 'Default' : 'Standard', positive: val };
  if (c === 'is_locked') return { label: val ? 'Locked' : 'Open', positive: !val };
  if (c === 'is_released') return { label: val ? 'Published' : 'Pending', positive: val };
  if (c === 'is_completed') return { label: val ? 'Completed' : 'Pending', positive: val };
  if (c === 'is_kitchen') return { label: val ? 'Kitchen Item' : 'General Store', positive: val };
  if (c === 'is_double') return { label: val ? 'Double Lesson' : 'Single', positive: val };
  if (c === 'is_combined') return { label: val ? 'Combined' : 'Single Exam', positive: val };
  if (c === 'is_holiday' || c === 'is_midterm') return { label: val ? 'Yes' : 'Regular', positive: val };
  return { label: val ? 'Yes' : 'No', positive: val };
}

export function resolveFieldDisplay(
  col: string,
  val: any,
  maps: LookupMaps,
  showRawIds = false
): {
  header: string;
  text: string;
  boolBadge?: { label: string; positive: boolean };
  statusTone?: 'emerald' | 'amber' | 'rose' | 'indigo';
  numericMoney?: number;
  linkHref?: string;
} {
  const c = col.toLowerCase();
  const niceHeader = (s: string) =>
    s.replace(/_id$/, '').replace(/_/g, ' ').replace(/\b\w/g, (ch) => ch.toUpperCase());

  if (val === null || val === undefined || val === '') {
    return { header: niceHeader(c), text: '—' };
  }

  if (typeof val === 'boolean') {
    const b = formatHumanBoolean(c, val);
    return { header: niceHeader(c), text: b.label, boolBadge: b, statusTone: b.positive ? 'emerald' : 'rose' };
  }

  const num = Number(val);
  // Always resolve foreign-key IDs into real names; append numeric ID only when showRawIds=true
  if (Number.isFinite(num)) {
    const rawSuffix = showRawIds ? ` (#${num})` : '';
    if (c === 'student_id' || c === 'linked_student_id') {
      return {
        header: 'Student',
        text: (maps.students.get(num) || `Student #${num}`) + rawSuffix,
        linkHref: num > 0 ? `/dashboard/students/${num}` : undefined,
      };
    }
    if (c === 'subject_id') {
      return {
        header: 'Subject',
        text: (maps.subjects.get(num) || `Subject #${num}`) + rawSuffix,
        linkHref: '/dashboard/subjects',
      };
    }
    if (c === 'teacher_id' || c === 'class_teacher_id' || c === 'linked_teacher_id' || c === 'flagged_by') {
      return {
        header: niceHeader(c),
        text: (maps.teachers.get(num) || `Staff #${num}`) + rawSuffix,
        linkHref: '/dashboard/teachers/performance',
      };
    }
    if (c === 'form_id' || c === 'from_form_id' || c === 'to_form_id' || c === 'form_applied_for') {
      return { header: c === 'form_id' ? 'Form / Grade' : niceHeader(c), text: (maps.forms.get(num) || `Form #${num}`) + rawSuffix };
    }
    if (c === 'stream_id' || c === 'from_stream_id' || c === 'to_stream_id') {
      return { header: niceHeader(c), text: (maps.streams.get(num) || `Stream #${num}`) + rawSuffix };
    }
    if (c === 'term_id') {
      return { header: 'Term', text: (maps.terms.get(num) || `Term #${num}`) + rawSuffix };
    }
    if (c === 'pathway_id') {
      return {
        header: 'Pathway',
        text: (maps.pathways.get(num) || `Pathway #${num}`) + rawSuffix,
        linkHref: '/dashboard/cbc/senior-school',
      };
    }
    if (c === 'learning_area_id') {
      return {
        header: 'Learning Area',
        text: (maps.learningAreas.get(num) || `Learning Area #${num}`) + rawSuffix,
        linkHref: '/dashboard/curriculum/cbc-tracking',
      };
    }
    if (c === 'strand_id') {
      return { header: 'Strand', text: (maps.strands.get(num) || `Strand #${num}`) + rawSuffix };
    }
    if (c === 'sub_strand_id') {
      return { header: 'Sub-Strand', text: (maps.subStrands.get(num) || `Sub-Strand #${num}`) + rawSuffix };
    }
    if (c === 'scheme_id') {
      return {
        header: 'Scheme',
        text: (maps.schemes.get(num) || `Scheme #${num}`) + rawSuffix,
        linkHref: '/dashboard/schemes',
      };
    }
    if (c === 'week_id') {
      return { header: 'Week', text: (maps.weeks.get(num) || `Week #${num}`) + rawSuffix };
    }
    if (c === 'supplier_id') {
      return {
        header: 'Supplier',
        text: (maps.suppliers.get(num) || `Supplier #${num}`) + rawSuffix,
        linkHref: '/dashboard/procurement',
      };
    }
    if (c === 'po_id') {
      return {
        header: 'LPO Ref',
        text: (maps.purchaseOrders.get(num) || `LPO #${num}`) + rawSuffix,
        linkHref: '/dashboard/procurement',
      };
    }
    if (c === 'item_id') {
      return {
        header: 'Store Item',
        text: (maps.storeItems.get(num) || `Item #${num}`) + rawSuffix,
        linkHref: '/dashboard/stores/ultra',
      };
    }
    if (c === 'vote_head_id' || c === 'vote_id') {
      return {
        header: 'Vote Head',
        text: (maps.voteHeads.get(num) || `Vote #${num}`) + rawSuffix,
        linkHref: '/dashboard/fees/vote-heads',
      };
    }
    if (c === 'category_id') {
      return { header: 'Category', text: (maps.expenseCategories.get(num) || `Category #${num}`) + rawSuffix };
    }
    if (c === 'period_id') {
      return {
        header: 'Period',
        text: (maps.periods.get(num) || `Period #${num}`) + rawSuffix,
        linkHref: '/dashboard/timetable',
      };
    }
    if (c === 'room_id') {
      return {
        header: 'Chat Room',
        text: (maps.chatRooms.get(num) || `Room #${num}`) + rawSuffix,
        linkHref: '/dashboard/chat',
      };
    }
  }

  // Format ISO / PostgreSQL datetime cleanly
  if (typeof val === 'string' && /^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}/.test(val)) {
    const dt = new Date(val.replace(' ', 'T'));
    if (!Number.isNaN(dt.getTime())) {
      return {
        header: niceHeader(col),
        text: dt.toLocaleDateString('en-KE', { day: '2-digit', month: 'short', year: 'numeric' }),
      };
    }
  }

  // Format plain YYYY-MM-DD date nicely
  if (typeof val === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(val)) {
    const dt = new Date(`${val}T00:00:00`);
    if (!Number.isNaN(dt.getTime())) {
      return {
        header: niceHeader(col),
        text: dt.toLocaleDateString('en-KE', { day: '2-digit', month: 'short', year: 'numeric' }),
      };
    }
  }

  // Format currency amounts nicely on known monetary fields
  if (
    Number.isFinite(num) &&
    /(amount|salary|pay|balance|total_value|total_cost|unit_price|unit_cost|gross|net_pay|paye|nhif|nssf|fee)/i.test(c) &&
    !/count|qty|quantity|percent|rate|payment_method|payment_mode|receipt/i.test(c)
  ) {
    return {
      header: niceHeader(col),
      text: `KES ${Math.round(num).toLocaleString('en-KE')}`,
      numericMoney: num,
    };
  }

  if (typeof val === 'object') {
    const j = JSON.stringify(val);
    return { header: niceHeader(col), text: j.length > 60 ? `${j.slice(0, 57)}...` : j };
  }

  const s = String(val).trim();
  // Highlight transaction receipts / M-Pesa codes / status words
  let statusTone: 'emerald' | 'amber' | 'rose' | 'indigo' | undefined;
  if (/^(active|success|completed|paid|approved|filed|resolved|good|excellent|ee|a|a-)$/i.test(s)) {
    statusTone = 'emerald';
  } else if (/^(pending|processing|draft|in progress|minor|me|b\+|b)$/i.test(s)) {
    statusTone = 'amber';
  } else if (/^(failed|cancelled|inactive|locked|open|critical|be|e|rejected)$/i.test(s)) {
    statusTone = 'rose';
  } else if (/(mpesa_receipt|receipt_number|mpesa_code|reference_no)/i.test(c) && s.length >= 4) {
    statusTone = 'indigo';
  }

  let linkHref: string | undefined;
  if (/(mpesa_receipt|mpesa_code|receipt_number|checkout_request_id)/i.test(c) && s.length >= 4) {
    linkHref = '/dashboard/fees/payments';
  }

  return { header: niceHeader(col), text: s || '—', statusTone, linkHref };
}

export function sanitizeRowForDisplay(row: any, maps?: LookupMaps): Record<string, string> {
  if (!row || typeof row !== 'object') return {};
  const skip = new Set([
    'id', 'password_hash', 'reset_token', 'sms_api_key', 'consumer_secret', 'passkey', 'smtp_pass',
    'raw_callback', 'tenant_id', 'created_at', 'updated_at', 'last_modified_at', 'entered_at',
  ]);
  const emptyMaps = maps || buildLookupMaps(null);
  const entries = Object.entries(row);
  // Prioritize informative human fields / resolved IDs before generic flags
  const sorted = [...entries].sort(([ak, av], [bk, bv]) => {
    const score = (k: string, v: any) => {
      if (/_id$/.test(k)) return 0;
      if (/name|title|subject|staff|student|receipt|mpesa|score|grade|rubric|amount|category|action/i.test(k)) return 1;
      if (typeof v === 'boolean') return 5;
      return 3;
    };
    return score(ak, av) - score(bk, bv);
  });

  const out: Record<string, string> = {};
  for (const [k, v] of sorted) {
    if (skip.has(k) || v === null || v === undefined || v === '') continue;
    if (typeof v === 'object') continue;
    const resolved = resolveFieldDisplay(k, v, emptyMaps, !maps);
    if (resolved.text === '—') continue;
    const label = resolved.header;
    out[label] = resolved.text.length > 36 ? `${resolved.text.slice(0, 33)}...` : resolved.text;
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

export function getTableAppRoute(table: string): { label: string; href: string } {
  if (table === 'school_fee_payments') return { label: 'Fee Payments', href: '/dashboard/fees/payments' };
  if (table === 'school_fee_structures') return { label: 'Fee Structures', href: '/dashboard/fees/structure' };
  if (table === 'school_fee_payment_allocations' || table === 'school_vote_heads') return { label: 'Vote Heads', href: '/dashboard/fees/vote-heads' };
  if (table === 'school_mpesa_transactions') return { label: 'M-Pesa Recon', href: '/dashboard/fees/mpesa-reconciliation' };
  if (/remedial/.test(table)) return { label: 'Remedial Hub', href: '/dashboard/remedial' };
  if (table === 'school_exam_marks' || table === 'school_exam_types') return { label: 'Marks Entry', href: '/dashboard/exams/marks' };
  if (/grading/.test(table)) return { label: 'Grading Scale', href: '/dashboard/exams/subject-grading' };
  if (table === 'school_students') return { label: 'Students Hub', href: '/dashboard/students' };
  if (table === 'student_subjects_844') return { label: 'Subject Reg', href: '/dashboard/students/subject-registration' };
  if (table === 'school_subject_teachers') return { label: 'Subject Teachers', href: '/dashboard/teacher-subjects' };
  if (/teacher/.test(table)) return { label: 'Teachers Hub', href: '/dashboard/teachers/performance' };
  if (table === 'school_subjects') return { label: 'Subjects', href: '/dashboard/subjects' };
  if (/payroll/.test(table)) return { label: 'Payroll Hub', href: '/dashboard/payroll' };
  if (/asset/.test(table)) return { label: 'Ultra Assets', href: '/dashboard/assets/ultra' };
  if (/store/.test(table)) return { label: 'Ultra Stores', href: '/dashboard/stores/ultra' };
  if (/supplier|purchase_order|po_items/.test(table)) return { label: 'Procurement', href: '/dashboard/procurement' };
  if (/library/.test(table)) return { label: 'Ultra Library', href: '/dashboard/library-inventory/ultra' };
  if (/income/.test(table)) return { label: 'Income Ledger', href: '/dashboard/stores/income' };
  if (/expense/.test(table)) return { label: 'Expenses', href: '/dashboard/expenses' };
  if (/budget/.test(table)) return { label: 'Budget Tracker', href: '/dashboard/budget' };
  if (/bank/.test(table)) return { label: 'Bank Recon', href: '/dashboard/bank-reconciliation' };
  if (/etims/.test(table)) return { label: 'KRA eTIMS', href: '/dashboard/etims' };
  if (/finance_/.test(table)) return { label: 'Annual Report', href: '/dashboard/fees/annual-report' };
  if (table === 'cbc_assessments' || table === 'cbc_mark_scores' || table === 'cbc_competency_summaries' || table === 'cbc_teacher_notes') {
    return { label: 'CBC Marks', href: '/dashboard/exams/cbc-marks' };
  }
  if (/pathway/.test(table) || table === 'cbc_student_subjects') return { label: 'Senior School', href: '/dashboard/cbc/senior-school' };
  if (table === 'cbc_rubric_config') return { label: 'Rubric Scale', href: '/dashboard/exams/cbc-marks/rubric-config' };
  if (/cbc_learning|cbc_strands|jss_learning/.test(table)) return { label: 'CBC Tracking', href: '/dashboard/curriculum/cbc-tracking' };
  if (/scheme/.test(table)) return { label: 'Schemes', href: '/dashboard/schemes' };
  if (table === 'school_topics') return { label: 'Curriculum', href: '/dashboard/curriculum' };
  if (/timetable/.test(table)) return { label: 'Timetable', href: '/dashboard/timetable' };
  if (/discipline/.test(table)) return { label: 'Discipline', href: '/dashboard/discipline' };
  if (/guidance/.test(table)) return { label: 'Guidance', href: '/dashboard/guidance' };
  if (/clinic|health/.test(table)) return { label: 'Clinic & Health', href: '/dashboard/students/clinic' };
  if (/biometric/.test(table)) return { label: 'Biometrics', href: '/dashboard/attendance/biometric' };
  if (/admission/.test(table)) return { label: 'Admissions', href: '/dashboard/admissions/applications' };
  if (/portal|chat/.test(table)) return { label: 'Portals', href: '/dashboard/portals' };
  if (/users|role/.test(table)) return { label: 'Users & Roles', href: '/dashboard/users' };
  if (table === 'school_report_card_layouts') return { label: 'Report Cards', href: '/dashboard/exams/report-cards' };
  if (table === 'school_audit_log') return { label: 'Fees Audit', href: '/dashboard/fees/audit' };
  return { label: 'Settings', href: '/dashboard/settings' };
}

export const DOMAIN_THEMES: Record<
  string,
  { cardGrad: string; headerGrad: string; accent: string; excelBanner: string; excelHeader: string }
> = {
  'Academics & Exams': {
    cardGrad: 'from-white via-indigo-50/35 to-blue-50/40',
    headerGrad: 'from-indigo-100/75 via-blue-50/80 to-white',
    accent: '#4f46e5',
    excelBanner: 'FF1E1B4B',
    excelHeader: 'FF3730A3',
  },
  'CBC & JSS / KPSEA': {
    cardGrad: 'from-white via-cyan-50/35 to-teal-50/40',
    headerGrad: 'from-cyan-100/75 via-sky-50/80 to-white',
    accent: '#0891b2',
    excelBanner: 'FF083344',
    excelHeader: 'FF0E7490',
  },
  'Fees & Digital Pay': {
    cardGrad: 'from-white via-emerald-50/35 to-green-50/40',
    headerGrad: 'from-emerald-100/75 via-teal-50/80 to-white',
    accent: '#059669',
    excelBanner: 'FF064E3B',
    excelHeader: 'FF047857',
  },
  'Accounting & Finance': {
    cardGrad: 'from-white via-blue-50/35 to-sky-50/40',
    headerGrad: 'from-blue-100/75 via-indigo-50/80 to-white',
    accent: '#2563eb',
    excelBanner: 'FF1E3A8A',
    excelHeader: 'FF1D4ED8',
  },
  'Payroll & HR': {
    cardGrad: 'from-white via-violet-50/35 to-purple-50/40',
    headerGrad: 'from-violet-100/75 via-purple-50/80 to-white',
    accent: '#7c3aed',
    excelBanner: 'FF4C1D95',
    excelHeader: 'FF6D28D9',
  },
  'Assets, Stores & Procurement': {
    cardGrad: 'from-white via-amber-50/35 to-orange-50/40',
    headerGrad: 'from-amber-100/75 via-yellow-50/80 to-white',
    accent: '#d97706',
    excelBanner: 'FF78350F',
    excelHeader: 'FFB45309',
  },
  'Students & Welfare': {
    cardGrad: 'from-white via-rose-50/35 to-pink-50/40',
    headerGrad: 'from-rose-100/75 via-pink-50/80 to-white',
    accent: '#e11d48',
    excelBanner: 'FF881337',
    excelHeader: 'FFBE123C',
  },
  'Schemes & Timetable': {
    cardGrad: 'from-white via-teal-50/35 to-emerald-50/40',
    headerGrad: 'from-teal-100/75 via-cyan-50/80 to-white',
    accent: '#0d9488',
    excelBanner: 'FF134E4A',
    excelHeader: 'FF0F766E',
  },
  'Governance & System': {
    cardGrad: 'from-white via-slate-50/50 to-indigo-50/25',
    headerGrad: 'from-slate-200/70 via-slate-100/80 to-white',
    accent: '#334155',
    excelBanner: 'FF0F172A',
    excelHeader: 'FF334155',
  },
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
