import ExcelJS from 'exceljs';

export interface PermissionItem {
  key: string;
  label: string;
  desc: string;
}

export interface PermissionGroup {
  group: string;
  items: PermissionItem[];
}

export interface RoleMeta {
  key: string;
  label: string;
  icon: string;
  color: string;
}

export type SuperAdminTab = 'users' | 'roles' | 'permissions' | 'audit';
export type UserColKey =
  | 'user'
  | 'username'
  | 'role'
  | 'section'
  | 'teacherLink'
  | 'contact'
  | 'status'
  | 'lastLogin'
  | 'permissions';

export const USER_COL_LABELS: Record<UserColKey, string> = {
  user: 'User Identity',
  username: 'Username',
  role: 'Role Badge',
  section: 'Campus Scope',
  teacherLink: 'Linked Teacher',
  contact: 'Email & Phone',
  status: 'Account Status',
  lastLogin: 'Login Telemetry',
  permissions: 'Page Access',
};

export const DEFAULT_USER_COLS: Record<UserColKey, boolean> = {
  user: true,
  username: true,
  role: true,
  section: true,
  teacherLink: true,
  contact: true,
  status: true,
  lastLogin: true,
  permissions: true,
};

export const PAGE_PERMISSIONS: PermissionGroup[] = [
  {
    group: '🏠 Core',
    items: [
      { key: 'dashboard', label: 'Dashboard / Home', desc: 'Main dashboard page' },
      { key: 'students', label: 'Students — Full Access', desc: 'Student list, profiles, CRUD' },
      { key: 'students_health', label: 'Students — Health/Clinic', desc: 'Clinic, health records' },
      { key: 'admissions', label: 'Admissions', desc: 'Applications, enrolment' },
      { key: 'attendance', label: 'Attendance', desc: 'Take/view attendance' },
      { key: 'attendance_biometric', label: 'Attendance — Biometric', desc: 'ZKTeco, scanner' },
      { key: 'discipline', label: 'Discipline', desc: 'Discipline records' },
      { key: 'guidance', label: 'Guidance & Counselling', desc: 'Guidance module' },
      { key: 'visitors', label: 'Visitors', desc: 'Visitor log' },
    ],
  },
  {
    group: '📚 Exams & Results',
    items: [
      { key: 'exams_marks', label: 'Marks Entry (8-4-4)', desc: 'Enter exam marks — own subjects only if teacher' },
      { key: 'exams_cbc_marks', label: 'CBC Marks Entry', desc: 'Enter CBC competency marks' },
      { key: 'exams_manage', label: 'Exam Management', desc: 'Create exams, set up terms' },
      { key: 'exams_report_cards', label: 'Report Cards', desc: 'View/print report cards' },
      { key: 'exams_cbc_report_cards', label: 'CBC Report Cards', desc: 'CBC report cards' },
      { key: 'exams_analysis', label: 'Analysis — Full', desc: 'All 12-tab analytics' },
      { key: 'exams_principal_report', label: 'Principal Report', desc: 'Term executive report' },
      { key: 'exams_marks_completion', label: 'Marks Completion Dashboard', desc: 'Track missing marks' },
      { key: 'exams_student_passport', label: 'Student Academic Passport', desc: 'Full student journey' },
      { key: 'exams_class_teacher', label: 'Class Teacher Dashboard', desc: 'Per-class overview' },
      { key: 'exams_cohort_tracker', label: 'Cohort Tracker', desc: '8-4-4 + CBC tracking' },
      { key: 'exams_digital_delivery', label: 'Digital Report Delivery', desc: 'Email/SMS report cards' },
      { key: 'exams_release_results', label: 'Release Results to Mobile', desc: 'Publish to parent APK' },
      { key: 'exams_subject_grading', label: 'Subject Grading Config', desc: 'Grade boundaries per subject' },
      { key: 'exams_broadsheet', label: 'Broadsheet', desc: 'Class broadsheet' },
      { key: 'exams_merit_list', label: 'Merit List', desc: 'Term ranking' },
      { key: 'exams_ai_insights', label: 'AI Insights Engine', desc: 'AI-powered analysis' },
      { key: 'exams_sba', label: 'SBA Manager', desc: 'School-based assessments' },
      { key: 'exams_question_bank', label: 'Question Bank', desc: 'Exam questions' },
    ],
  },
  {
    group: '💰 Finance & Fees',
    items: [
      { key: 'fees', label: 'Fees — Full Access', desc: 'All fee management' },
      { key: 'fees_collect', label: 'Fees — Collect Payments', desc: 'Record payments, receipts' },
      { key: 'fees_structure', label: 'Fees — Structure', desc: 'Set fee structures' },
      { key: 'fees_reports', label: 'Fees — Reports', desc: 'Financial reports' },
      { key: 'fees_mpesa', label: 'Fees — M-Pesa Reconciliation', desc: 'M-Pesa matching' },
      { key: 'expenses', label: 'Expenses', desc: 'Record expenses' },
      { key: 'income', label: 'Income', desc: 'Record income' },
      { key: 'payroll', label: 'Payroll', desc: 'Staff payroll' },
      { key: 'budget', label: 'Budget', desc: 'Budget management' },
      { key: 'capitation', label: 'Capitation', desc: 'Govt capitation funds' },
      { key: 'procurement', label: 'Procurement', desc: 'Purchase orders, GRN' },
      { key: 'stores', label: 'Stores / Inventory', desc: 'Stock management (Base)' },
      { key: 'stores_add_item', label: 'Stores — Add Item', desc: 'Can add new items' },
      { key: 'stores_receive_stock', label: 'Stores — Receive Stock', desc: 'Can receive GRN/Stock' },
      { key: 'stores_audit', label: 'Stores — Audit Trail', desc: 'Can view audit logs' },
      { key: 'finance_analytics', label: 'Finance Analytics', desc: 'Finance dashboards' },
    ],
  },
  {
    group: '👩‍🏫 Staff & HR',
    items: [
      { key: 'staff', label: 'Staff Management', desc: 'HR, staff records' },
      { key: 'teachers', label: 'Teachers', desc: 'Teacher management' },
      { key: 'teachers_appraisal', label: 'Teacher Appraisal', desc: 'Performance appraisal' },
      { key: 'teachers_cpd', label: 'Teacher CPD', desc: 'Professional development' },
      { key: 'teachers_leave', label: 'Teacher Leave', desc: 'Leave management' },
      { key: 'hr_payroll', label: 'HR & Payroll', desc: 'Full HR module' },
    ],
  },
  {
    group: '📡 Communication',
    items: [
      { key: 'communication', label: 'Communication Hub', desc: 'Bulk SMS, email, WhatsApp' },
      { key: 'communication_whatsapp', label: 'WhatsApp Business', desc: 'WhatsApp API messages' },
      { key: 'portals', label: 'Parent Portals', desc: 'Parent/student portal users' },
    ],
  },
  {
    group: '📖 Academic',
    items: [
      { key: 'curriculum', label: 'Curriculum', desc: 'Lesson plans, schemes' },
      { key: 'timetable', label: 'Timetable', desc: 'Class timetable' },
      { key: 'library', label: 'Library', desc: 'Library catalog, checkout' },
      { key: 'learning', label: 'E-Learning / LMS', desc: 'Videos, learning content' },
      { key: 'cbc_command', label: 'CBC Command Centre', desc: 'CBC management hub' },
      { key: 'jss', label: 'JSS (Junior Secondary)', desc: 'JSS pathways, reports' },
      { key: 'remedial', label: 'Remedial', desc: 'Remedial classes' },
    ],
  },
  {
    group: '🏠 Other Modules',
    items: [
      { key: 'hostel', label: 'Hostel', desc: 'Hostel management' },
      { key: 'transport', label: 'Transport', desc: 'Bus management' },
      { key: 'assets', label: 'Assets', desc: 'School assets' },
      { key: 'nemis', label: 'NEMIS', desc: 'NEMIS export' },
      { key: 'knec_compliance', label: 'KNEC Compliance', desc: 'KCSE compliance' },
      { key: 'ptm', label: 'Parent-Teacher Meetings', desc: 'PTM management' },
      { key: 'multi_campus', label: 'Multi-Campus', desc: 'Multi-branch management' },
      { key: 'website_builder', label: 'Website Builder', desc: 'School website' },
      { key: 'academic_calendar', label: 'Academic Calendar', desc: 'Events, holidays' },
      { key: 'leave_out', label: 'Leave Out', desc: 'Student leave passes' },
      { key: 'reports', label: 'Reports', desc: 'Government/general reports' },
      { key: 'analytics', label: 'Analytics Dashboard', desc: 'School analytics hub' },
    ],
  },
  {
    group: '⚙️ Admin Only',
    items: [
      { key: 'settings', label: 'Settings', desc: 'System settings' },
      { key: 'users', label: 'User Management', desc: 'SUPER ADMIN ONLY' },
      { key: 'super_admin', label: 'Super Admin Panel', desc: 'SUPER ADMIN ONLY' },
      { key: 'backup', label: 'Backup & Restore', desc: 'SUPER ADMIN ONLY' },
      { key: 'assign_roles', label: 'Assign User Roles', desc: 'Principal + Admin' },
    ],
  },
];

export const ALL_PERMISSION_KEYS = PAGE_PERMISSIONS.flatMap((g) => g.items.map((i) => i.key));

export const ROLE_PRESETS: Record<string, string[]> = {
  admin: ALL_PERMISSION_KEYS,
  principal: ALL_PERMISSION_KEYS.filter((k) => !['users', 'super_admin', 'backup'].includes(k)).concat(['assign_roles']),
  deputy: [
    'dashboard', 'students', 'exams_marks', 'exams_cbc_marks', 'exams_manage',
    'exams_report_cards', 'exams_cbc_report_cards', 'exams_analysis', 'exams_principal_report',
    'exams_marks_completion', 'exams_student_passport', 'exams_class_teacher', 'exams_cohort_tracker',
    'exams_broadsheet', 'exams_merit_list', 'exams_sba', 'attendance', 'attendance_biometric',
    'discipline', 'guidance', 'communication', 'curriculum', 'timetable', 'academic_calendar',
    'staff', 'teachers', 'teachers_appraisal', 'teachers_cpd', 'teachers_leave', 'hr_payroll',
    'reports', 'analytics',
  ],
  hod: [
    'dashboard', 'exams_marks', 'exams_cbc_marks', 'exams_manage', 'exams_report_cards',
    'exams_cbc_report_cards', 'exams_analysis', 'exams_marks_completion', 'exams_student_passport',
    'exams_class_teacher', 'exams_cohort_tracker', 'exams_broadsheet', 'exams_merit_list', 'exams_sba',
    'exams_question_bank', 'exams_release_results', 'exams_subject_grading', 'exams_ai_insights',
    'attendance', 'students', 'discipline', 'curriculum', 'timetable', 'reports',
  ],
  teacher: ['dashboard', 'exams_marks', 'exams_cbc_marks', 'exams_report_cards', 'exams_cbc_report_cards', 'attendance'],
  bursar: [
    'dashboard', 'fees', 'fees_collect', 'fees_structure', 'fees_reports', 'fees_mpesa',
    'expenses', 'income', 'payroll', 'budget', 'capitation', 'procurement', 'stores',
    'stores_add_item', 'stores_receive_stock', 'stores_audit', 'finance_analytics', 'reports',
  ],
  accountant: ['dashboard', 'fees', 'fees_reports', 'expenses', 'income', 'finance_analytics', 'reports'],
  storekeeper: ['dashboard', 'stores'],
  librarian: ['dashboard', 'library'],
  nurse: ['dashboard', 'students_health'],
  receptionist: ['dashboard', 'students', 'admissions', 'visitors', 'attendance'],
  hostel: ['dashboard', 'hostel'],
};

export const ROLES_META: RoleMeta[] = [
  { key: 'admin', label: 'Super Admin', icon: '👑', color: '#dc2626' },
  { key: 'principal', label: 'Principal', icon: '🏛️', color: '#7c3aed' },
  { key: 'deputy', label: 'Deputy Principal', icon: '🎓', color: '#4f46e5' },
  { key: 'hod', label: 'Head of Dept', icon: '📚', color: '#0891b2' },
  { key: 'teacher', label: 'Teacher', icon: '👩‍🏫', color: '#059669' },
  { key: 'bursar', label: 'Bursar', icon: '💰', color: '#d97706' },
  { key: 'accountant', label: 'Accountant', icon: '📊', color: '#f59e0b' },
  { key: 'storekeeper', label: 'Store Keeper', icon: '📦', color: '#10b981' },
  { key: 'librarian', label: 'Librarian', icon: '📖', color: '#6366f1' },
  { key: 'nurse', label: 'Nurse', icon: '🏥', color: '#ec4899' },
  { key: 'receptionist', label: 'Receptionist', icon: '🤝', color: '#0d9488' },
  { key: 'hostel', label: 'Hostel Warden', icon: '🏠', color: '#8b5cf6' },
];

export function isSuperAdminAccount(u: { role?: string | null; user_type?: string | null }): boolean {
  const norm = (s?: string | null) => String(s || '').toLowerCase().replace(/[\s_-]+/g, '').trim();
  const r = norm(u?.role);
  const t = norm(u?.user_type);
  return r === 'admin' || r === 'superadmin' || t === 'admin' || t === 'superadmin';
}

export function getRoleMeta(role?: string | null): RoleMeta {
  const raw = String(role || '').trim();
  const norm = raw.toLowerCase().replace(/[\s_-]+/g, '');
  if (norm === 'superadmin' || norm === 'admin') {
    return ROLES_META[0];
  }
  return (
    ROLES_META.find((r) => r.key === raw.toLowerCase()) || {
      key: raw || 'user',
      label: raw || 'User',
      icon: '👤',
      color: '#64748b',
    }
  );
}

export function generateStrongPassword(length = 12): string {
  const upper = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const lower = 'abcdefghijkmnopqrstuvwxyz';
  const digits = '23456789';
  const symbols = '@#$!%*';
  const all = upper + lower + digits + symbols;
  let pw = [
    upper[Math.floor(Math.random() * upper.length)],
    lower[Math.floor(Math.random() * lower.length)],
    digits[Math.floor(Math.random() * digits.length)],
    symbols[Math.floor(Math.random() * symbols.length)],
  ];
  for (let i = pw.length; i < length; i++) {
    pw.push(all[Math.floor(Math.random() * all.length)]);
  }
  return pw.sort(() => Math.random() - 0.5).join('');
}

export function exportUsersCSV(users: any[], teachers: any[]) {
  const headers = [
    'ID',
    'Full Name',
    'Username',
    'Role',
    'Campus Section',
    'Email',
    'Phone',
    'Linked Teacher',
    'Active',
    'Must Change Pass',
    'Can Assign Roles',
    'Permissions Count',
    'Last Login',
    'Login Count',
  ];
  const esc = (v: any) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const rows = users.map((u) => {
    const t = teachers.find((x) => x.id === u.teacher_id);
    const permCount = Object.values(u.page_permissions || u.permissions || {}).filter(Boolean).length;
    return [
      u.id,
      u.full_name,
      u.username,
      getRoleMeta(u.role).label,
      u.school_section || 'secondary',
      u.email || '',
      u.phone || '',
      t ? `${t.first_name} ${t.last_name}` : '',
      u.is_active !== false ? 'Yes' : 'No',
      u.must_change_pass ? 'Yes' : 'No',
      u.can_assign_roles ? 'Yes' : 'No',
      `${permCount}/${ALL_PERMISSION_KEYS.length}`,
      u.last_login ? new Date(u.last_login).toLocaleString('en-KE') : 'Never',
      u.login_count || 0,
    ]
      .map(esc)
      .join(',');
  });
  const blob = new Blob([[headers.join(','), ...rows].join('\n')], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `APSIMS_SuperAdmin_Users_${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export async function exportSuperAdminExcel(
  users: any[],
  teachers: any[],
  auditLogs: any[],
  schoolName = 'APSIMS School Management'
) {
  const wb = new ExcelJS.Workbook();
  wb.creator = 'APSIMS Super Admin Command';
  wb.created = new Date();

  const headerStyle = {
    font: { bold: true, color: { argb: 'FFFFFFFF' }, size: 10 },
    fill: { type: 'pattern' as const, pattern: 'solid' as const, fgColor: { argb: 'FF071E4E' } },
    alignment: { vertical: 'middle' as const, horizontal: 'left' as const },
  };

  // Sheet 1: Users Registry & Telemetry
  const ws1 = wb.addWorksheet('System Users & Access');
  ws1.mergeCells('A1:K1');
  const title1 = ws1.getCell('A1');
  title1.value = `${schoolName} — Super Admin User & Security Registry (${new Date().toLocaleDateString('en-KE')})`;
  title1.font = { bold: true, size: 13, color: { argb: 'FFFFFFFF' } };
  title1.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF059669' } };
  title1.alignment = { horizontal: 'left', vertical: 'middle' };
  ws1.getRow(1).height = 28;

  const h1 = ws1.addRow([
    '#',
    'Full Name',
    'Username',
    'Role',
    'Section',
    'Linked Teacher',
    'Email',
    'Phone',
    'Status',
    'Permissions Count',
    'Last Login',
  ]);
  h1.eachCell((c) => Object.assign(c, headerStyle));
  ws1.getRow(2).height = 22;

  users.forEach((u, i) => {
    const t = teachers.find((x) => x.id === u.teacher_id);
    const permCount = Object.values(u.page_permissions || u.permissions || {}).filter(Boolean).length;
    ws1.addRow([
      i + 1,
      u.full_name,
      u.username,
      getRoleMeta(u.role).label,
      (u.school_section || 'secondary').toUpperCase(),
      t ? `${t.first_name} ${t.last_name}` : '—',
      u.email || '—',
      u.phone || '—',
      u.is_active !== false ? 'Active' : 'Inactive',
      `${permCount}/${ALL_PERMISSION_KEYS.length}`,
      u.last_login ? new Date(u.last_login).toLocaleString('en-KE') : 'Never',
    ]);
  });
  ws1.columns.forEach((col) => { col.width = 20; });
  ws1.getColumn(1).width = 6;

  // Sheet 2: Role Permission Presets Matrix
  const ws2 = wb.addWorksheet('Role Presets Matrix');
  const h2 = ws2.addRow(['Permission Key', 'Label', 'Module Group', ...ROLES_META.map((r) => r.label)]);
  h2.eachCell((c) => Object.assign(c, headerStyle));
  ws2.getRow(1).height = 22;

  PAGE_PERMISSIONS.forEach((g) => {
    g.items.forEach((item) => {
      ws2.addRow([
        item.key,
        item.label,
        g.group,
        ...ROLES_META.map((r) => ((ROLE_PRESETS[r.key] || []).includes(item.key) ? '✓' : '—')),
      ]);
    });
  });
  ws2.columns.forEach((col) => { col.width = 20; });

  // Sheet 3: Security Audit Log
  const ws3 = wb.addWorksheet('Security Audit Log');
  const h3 = ws3.addRow(['ID', 'Action', 'Actor', 'Role', 'Target', 'IP Address', 'Timestamp']);
  h3.eachCell((c) => Object.assign(c, headerStyle));
  ws3.getRow(1).height = 22;

  auditLogs.forEach((log) => {
    ws3.addRow([
      log.id,
      log.action,
      log.actor_name || '—',
      log.actor_role || '—',
      log.target_id || log.target_type || '—',
      log.ip_address || '—',
      log.created_at ? new Date(log.created_at).toLocaleString('en-KE') : '—',
    ]);
  });
  ws3.columns.forEach((col) => { col.width = 22; });

  const buf = await wb.xlsx.writeBuffer();
  const blob = new Blob([buf], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `APSIMS_SuperAdmin_Master_${new Date().toISOString().slice(0, 10)}.xlsx`;
  a.click();
  URL.revokeObjectURL(url);
}
