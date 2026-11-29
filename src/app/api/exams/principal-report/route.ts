export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { getSession, auditLog } from '@/lib/auth';
import { classifyTableDomain, formatTableTitle, sanitizeRowForDisplay, buildLookupMaps } from '@/components/exams/principal-report/types';

function getServiceClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
}

const APSIMS_TABLE_REGEX =
  /^(school_|cbc_|jss_|kpsea|kicd|finance_|exam|teacher_|student_|sba|sms_outbox)/;

async function safeSelect(
  supabase: any,
  table: string,
  opts?: { orderCol?: string; ascending?: boolean; limit?: number; select?: string }
): Promise<any[]> {
  try {
    let q = supabase.from(table).select(opts?.select || '*');
    if (opts?.orderCol) q = q.order(opts.orderCol, { ascending: opts.ascending ?? false });
    if (opts?.limit) q = q.limit(opts.limit);
    const { data, error } = await q;
    if (error) return [];
    return data || [];
  } catch {
    return [];
  }
}

async function fetchOpenApiCatalog(): Promise<{ name: string; columns: string[] }[]> {
  try {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!url || !key) return [];
    const res = await fetch(`${url}/rest/v1/`, {
      headers: { apikey: key, Authorization: `Bearer ${key}` },
      cache: 'no-store',
    });
    if (!res.ok) return [];
    const spec = await res.json();
    const defs = spec?.definitions || {};
    return Object.keys(defs)
      .filter((n) => APSIMS_TABLE_REGEX.test(n))
      .sort()
      .map((name) => ({
        name,
        columns: Object.keys(defs[name]?.properties || {}),
      }));
  } catch {
    return [];
  }
}

async function getTableExactCount(table: string): Promise<number> {
  try {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!url || !key) return 0;
    const r = await fetch(`${url}/rest/v1/${table}?select=*&limit=1`, {
      headers: {
        apikey: key,
        Authorization: `Bearer ${key}`,
        Prefer: 'count=exact',
      },
      cache: 'no-store',
    });
    if (!r.ok) return 0;
    const cr = r.headers.get('content-range') || '';
    const n = Number(cr.split('/').pop() || '0');
    return Number.isFinite(n) ? n : 0;
  } catch {
    return 0;
  }
}

export async function GET(req: NextRequest) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized: please sign in' }, { status: 401 });
  }

  const supabase = getServiceClient();
  const { searchParams } = new URL(req.url);
  const action = searchParams.get('action');

  // Dynamic Table Inspector for ANY table in APSIMS Supabase database
  if (action === 'inspectTable') {
    const table = searchParams.get('table') || '';
    if (!APSIMS_TABLE_REGEX.test(table)) {
      return NextResponse.json({ error: 'Invalid or restricted table name' }, { status: 400 });
    }
    const page = Math.max(0, Number(searchParams.get('page') || 0));
    const limit = Math.min(100, Math.max(10, Number(searchParams.get('limit') || 25)));
    const from = page * limit;
    const to = from + limit - 1;

    const { data, count, error } = await supabase
      .from(table)
      .select('*', { count: 'exact' })
      .range(from, to);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    const sanitizedRows = (data || []).map((row: any) => {
      if (!row || typeof row !== 'object') return row;
      const copy = { ...row };
      delete copy.password_hash;
      delete copy.reset_token;
      delete copy.sms_api_key;
      delete copy.consumer_secret;
      delete copy.passkey;
      delete copy.smtp_pass;
      return copy;
    });
    return NextResponse.json({
      table,
      total: count ?? sanitizedRows.length,
      page,
      limit,
      rows: sanitizedRows,
    });
  }

  // Focused Single-Record Inspector for strict 1-transaction / 1-action deep linking
  if (action === 'inspectRecord') {
    const table = searchParams.get('table') || '';
    const idVal = searchParams.get('id') || '';
    const col = searchParams.get('col') || 'id';
    if (!APSIMS_TABLE_REGEX.test(table) || !/^[a-zA-Z0-9_]+$/.test(col) || !idVal) {
      return NextResponse.json({ error: 'Invalid table, column, or record ID' }, { status: 400 });
    }

    const eqVal: string | number = /^\d+$/.test(idVal) ? Number(idVal) : idVal;
    const { data: row, error } = await supabase
      .from(table)
      .select('*')
      .eq(col, eqVal)
      .limit(1)
      .maybeSingle();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    if (!row) {
      return NextResponse.json({ error: 'Selected record was not found' }, { status: 404 });
    }

    const cleanRow = { ...row };
    delete cleanRow.password_hash;
    delete cleanRow.reset_token;
    delete cleanRow.sms_api_key;
    delete cleanRow.consumer_secret;
    delete cleanRow.passkey;
    delete cleanRow.smtp_pass;

    // Fetch minimal linked metadata for human-readable FK names
    const lookups: Record<string, any> = {};
    const tasks: Promise<void>[] = [];
    const stuId = cleanRow.student_id || cleanRow.linked_student_id || (table === 'school_students' ? cleanRow.id : null);
    if (stuId) {
      tasks.push(
        Promise.resolve(
          supabase.from('school_students').select('id, first_name, last_name, admission_number, admission_no').eq('id', stuId).maybeSingle()
        ).then(({ data }) => { if (data) lookups.student = data; })
      );
    }
    if (cleanRow.subject_id) {
      tasks.push(
        Promise.resolve(
          supabase.from('school_subjects').select('id, subject_name, subject_code').eq('id', cleanRow.subject_id).maybeSingle()
        ).then(({ data }) => { if (data) lookups.subject = data; })
      );
    }
    const tchId = cleanRow.teacher_id || cleanRow.class_teacher_id || cleanRow.linked_teacher_id;
    if (tchId) {
      tasks.push(
        Promise.resolve(
          supabase.from('school_teachers').select('id, full_name, first_name, last_name').eq('id', tchId).maybeSingle()
        ).then(({ data }) => { if (data) lookups.teacher = data; })
      );
    }
    if (cleanRow.form_id) {
      tasks.push(
        Promise.resolve(
          supabase.from('school_forms').select('id, form_name').eq('id', cleanRow.form_id).maybeSingle()
        ).then(({ data }) => { if (data) lookups.form = data; })
      );
    }
    if (cleanRow.stream_id) {
      tasks.push(
        Promise.resolve(
          supabase.from('school_streams').select('id, stream_name').eq('id', cleanRow.stream_id).maybeSingle()
        ).then(({ data }) => { if (data) lookups.stream = data; })
      );
    }
    if (cleanRow.term_id) {
      tasks.push(
        Promise.resolve(
          supabase.from('school_terms').select('id, term_name, year').eq('id', cleanRow.term_id).maybeSingle()
        ).then(({ data }) => { if (data) lookups.term = data; })
      );
    }
    if (cleanRow.vote_head_id || cleanRow.vote_id) {
      tasks.push(
        Promise.resolve(
          supabase.from('school_vote_heads').select('id, name, vote_name').eq('id', cleanRow.vote_head_id || cleanRow.vote_id).maybeSingle()
        ).then(({ data }) => { if (data) lookups.voteHead = data; })
      );
    }
    await Promise.all(tasks);

    return NextResponse.json({ table, row: cleanRow, lookups });
  }

  // Dynamic full DB catalog with live counts
  if (action === 'catalog') {
    const catalog = await fetchOpenApiCatalog();
    const out: { table: string; domain: string; count: number; columns: string[] }[] = [];
    for (let i = 0; i < catalog.length; i += 25) {
      const batch = catalog.slice(i, i + 25);
      const counts = await Promise.all(batch.map((c) => getTableExactCount(c.name)));
      batch.forEach((c, idx) => {
        out.push({
          table: c.name,
          domain: classifyTableDomain(c.name),
          count: counts[idx],
          columns: c.columns,
        });
      });
    }
    return NextResponse.json({ tables: out });
  }

  // Primary Full Executive Snapshot across ALL APSIMS domains in parallel
  const [
    allSchools,
    settings,
    financeSchools,
    financeYears,
    financeBudget,
    financeIncomeStatement,
    financeBalanceSheet,
    financeCashFlow,
    financeNotes,

    terms,
    academicYears,
    forms,
    streams,
    classes,
    departments,
    subjects,
    studentSubjects844,
    subjectTeachers,
    teachers,
    supportTeachers,
    subordinateStaff,
    students,

    examTypes,
    exams,
    examSeries,
    examMarks,
    schoolMarks,
    gradingSystem,
    gradingSchemes,
    marksLock,
    reportReleases,
    classTargets,
    studentRankings,
    kcseHistory,
    kcseSubjectHistory,

    cbcAssessments,
    cbcSummaries,
    cbcFlags,
    cbcMarkScores,
    cbcPathways,
    cbcPathwaySubjects,
    cbcSeniorPathways,
    cbcStudentSubjects,
    cbcTeacherNotes,
    cbcComments,
    cbcRubricConfig,
    cbcSchemes,
    schoolCbcLearningAreas,
    schoolCbcStrands,
    schoolCbcSubStrands,
    jssLearningAreas,
    jssLearnerProfiles,
    jssMarks,
    jssSatTasks,
    jssSatScores,
    jssTransitionReports,
    kpseaScores,
    kicdLessonPlans,
    sbaTasks,
    sbaScores,
    sbaEvidence,

    feePayments,
    feeStructures,
    feeAllocations,
    feeInvoices,
    feeWaivers,
    bursaries,
    scholarships,
    voteHeads,
    remedialTerms,
    remedialPrograms,
    remedialPayments,
    mpesaRecent,
    kcbTransactions,

    incomes,
    incomeRecords,
    expenses,
    expenseCategories,
    expenseVouchers,
    paymentVouchers,
    budgetHeads,
    budgetVotes,
    budgetAllocations,
    capitation,
    grants,
    bankAccounts,
    cheques,
    cashbook,
    pettyCash,
    trialBalance,
    plStatement,
    balanceSheet,
    etimsConfigs,
    governmentReturns,

    payroll,
    payrollSchedule,
    salaryAdvances,
    staffLoans,
    staffBenefits,
    staffAppraisals,
    teacherAppraisals,
    teacherCpd,
    teacherLeaves,
    staffAttendance,

    assets,
    assetsUltra,
    assetMaintenance,
    libraryBooks,
    libraryCheckouts,
    libraryTransactions,
    storeItems,
    storePurchases,
    storeIssuances,
    storeIssuanceApprovals,
    storeAuditLog,
    purchaseOrders,
    poItems,
    suppliers,
    supplierInvoices,
    supplierPayments,
    classrooms,

    schemesOfWork,
    schemeWeeks,
    schemeLessons,
    topics,
    lessonPlans,
    syllabusCoverage,
    timetableEntries,
    timetablePeriods,
    timetableRequirements,

    attendance,
    dailyAttendance,
    disciplineRecords,
    disciplineLegacy,
    guidanceReferrals,
    guidanceSessions,
    clinicVisits,
    healthRecords,
    leaveOuts,
    biometricLogs,
    admissions,
    alumni,
    hostels,
    transportRoutes,
    transportVehicles,
    bogMeetings,
    bogMembers,
    bogResolutions,
    academicEvents,
    portalUsers,
    chatRooms,
    chatMessages,
    auditLogData,
    reportCardLayouts,
    documentCounters,
    mpesaCountRes,
    auditCountRes,
    roleDefinitions,
    schoolUsers,
    openApiCatalog,
    teacherSubjectStreams,
  ] = await Promise.all([
    safeSelect(supabase, 'school_details', { orderCol: 'id', ascending: true }),
    safeSelect(supabase, 'school_settings', { orderCol: 'id', ascending: true }),
    safeSelect(supabase, 'finance_schools', { limit: 10 }),
    safeSelect(supabase, 'finance_financial_years', { limit: 20 }),
    safeSelect(supabase, 'finance_budget', { orderCol: 'sort_order', ascending: true }),
    safeSelect(supabase, 'finance_income_statement', { orderCol: 'sort_order', ascending: true }),
    safeSelect(supabase, 'finance_balance_sheet', { orderCol: 'sort_order', ascending: true }),
    safeSelect(supabase, 'finance_cash_flow', { orderCol: 'sort_order', ascending: true }),
    safeSelect(supabase, 'finance_notes', { orderCol: 'sort_order', ascending: true }),

    safeSelect(supabase, 'school_terms', { orderCol: 'id', ascending: false }),
    safeSelect(supabase, 'school_academic_years', { orderCol: 'id', ascending: false }),
    safeSelect(supabase, 'school_forms', { orderCol: 'form_level', ascending: true }),
    safeSelect(supabase, 'school_streams', { orderCol: 'id', ascending: true }),
    safeSelect(supabase, 'school_classes', { orderCol: 'id', ascending: true }),
    safeSelect(supabase, 'school_departments', { orderCol: 'id', ascending: true }),
    safeSelect(supabase, 'school_subjects', { orderCol: 'subject_name', ascending: true }),
    safeSelect(supabase, 'student_subjects_844', { limit: 2000 }),
    safeSelect(supabase, 'school_subject_teachers', { limit: 500 }),
    safeSelect(supabase, 'school_teachers', { orderCol: 'first_name', ascending: true }),
    safeSelect(supabase, 'school_support_teachers', { orderCol: 'first_name', ascending: true }),
    safeSelect(supabase, 'school_subordinate_staff', { orderCol: 'first_name', ascending: true }),
    safeSelect(supabase, 'school_students', { orderCol: 'first_name', ascending: true, limit: 3000 }),

    safeSelect(supabase, 'school_exam_types', { orderCol: 'id', ascending: true }),
    safeSelect(supabase, 'school_exams', { orderCol: 'id', ascending: false }),
    safeSelect(supabase, 'school_exam_series', { orderCol: 'id', ascending: false }),
    safeSelect(supabase, 'school_exam_marks', { limit: 10000 }),
    safeSelect(supabase, 'school_marks', { limit: 2000 }),
    safeSelect(supabase, 'school_grading_system', { orderCol: 'points', ascending: false }),
    safeSelect(supabase, 'school_grading_schemes', { limit: 50 }),
    safeSelect(supabase, 'school_marks_lock', { orderCol: 'created_at', ascending: false }),
    safeSelect(supabase, 'school_report_releases', { orderCol: 'created_at', ascending: false }),
    safeSelect(supabase, 'school_class_targets', { orderCol: 'id', ascending: false }),
    safeSelect(supabase, 'school_student_rankings', { orderCol: 'id', ascending: true, limit: 2000 }),
    safeSelect(supabase, 'school_kcse_history', { orderCol: 'year', ascending: false }),
    safeSelect(supabase, 'school_kcse_subject_history', { orderCol: 'year', ascending: false }),

    safeSelect(supabase, 'cbc_assessments', { limit: 5000 }),
    safeSelect(supabase, 'cbc_competency_summaries', { limit: 5000 }),
    safeSelect(supabase, 'cbc_intervention_flags', { orderCol: 'created_at', ascending: false }),
    safeSelect(supabase, 'cbc_mark_scores', { limit: 2000 }),
    safeSelect(supabase, 'cbc_pathways', { orderCol: 'id', ascending: true }),
    safeSelect(supabase, 'cbc_pathway_subjects', { orderCol: 'sort_order', ascending: true }),
    safeSelect(supabase, 'cbc_senior_pathways', { limit: 1000 }),
    safeSelect(supabase, 'cbc_student_subjects', { limit: 3000 }),
    safeSelect(supabase, 'cbc_teacher_notes', { limit: 2000 }),
    safeSelect(supabase, 'cbc_report_card_comments', { limit: 2000 }),
    safeSelect(supabase, 'cbc_rubric_config', { orderCol: 'sort_order', ascending: true }),
    safeSelect(supabase, 'cbc_schemes', { orderCol: 'created_at', ascending: false, limit: 500 }),
    safeSelect(supabase, 'school_cbc_learning_areas', { orderCol: 'sort_order', ascending: true }),
    safeSelect(supabase, 'school_cbc_strands', { orderCol: 'sort_order', ascending: true }),
    safeSelect(supabase, 'school_cbc_sub_strands', { orderCol: 'sort_order', ascending: true }),
    safeSelect(supabase, 'jss_learning_areas', { orderCol: 'sort_order', ascending: true }),
    safeSelect(supabase, 'jss_learner_profiles', { limit: 1000 }),
    safeSelect(supabase, 'jss_marks', { limit: 2000 }),
    safeSelect(supabase, 'jss_sat_tasks', { limit: 500 }),
    safeSelect(supabase, 'jss_sat_scores', { limit: 2000 }),
    safeSelect(supabase, 'jss_transition_reports', { limit: 1000 }),
    safeSelect(supabase, 'kpsea_scores', { limit: 2000 }),
    safeSelect(supabase, 'kicd_lesson_plans', { limit: 500 }),
    safeSelect(supabase, 'school_sba_tasks', { limit: 500 }),
    safeSelect(supabase, 'school_sba_scores', { limit: 2000 }),
    safeSelect(supabase, 'sba_evidence', { limit: 500 }),

    safeSelect(supabase, 'school_fee_payments', { orderCol: 'payment_date', ascending: false, limit: 3000 }),
    safeSelect(supabase, 'school_fee_structures', { orderCol: 'form_id', ascending: true }),
    safeSelect(supabase, 'school_fee_payment_allocations', { limit: 2000 }),
    safeSelect(supabase, 'school_fee_invoices', { orderCol: 'created_at', ascending: false, limit: 1000 }),
    safeSelect(supabase, 'school_fee_waivers', { orderCol: 'created_at', ascending: false }),
    safeSelect(supabase, 'school_bursary_records', { orderCol: 'created_at', ascending: false }),
    safeSelect(supabase, 'school_scholarships', { orderCol: 'created_at', ascending: false }),
    safeSelect(supabase, 'school_vote_heads', { orderCol: 'sort_order', ascending: true }),
    safeSelect(supabase, 'school_remedial_terms', { orderCol: 'id', ascending: false }),
    safeSelect(supabase, 'school_remedial_programs', { orderCol: 'id', ascending: false }),
    safeSelect(supabase, 'school_remedial_payments', { orderCol: 'payment_date', ascending: false }),
    safeSelect(supabase, 'school_mpesa_transactions', { orderCol: 'id', ascending: false, limit: 120 }),
    safeSelect(supabase, 'school_kcb_transactions', { orderCol: 'id', ascending: false, limit: 200 }),

    safeSelect(supabase, 'school_income', { orderCol: 'income_date', ascending: false }),
    safeSelect(supabase, 'school_income_records', { orderCol: 'income_date', ascending: false }),
    safeSelect(supabase, 'school_expenses', { orderCol: 'expense_date', ascending: false }),
    safeSelect(supabase, 'school_expense_categories', { orderCol: 'id', ascending: true }),
    safeSelect(supabase, 'school_expense_vouchers', { orderCol: 'created_at', ascending: false }),
    safeSelect(supabase, 'school_payment_vouchers', { orderCol: 'created_at', ascending: false }),
    safeSelect(supabase, 'school_budget_heads', { orderCol: 'id', ascending: true }),
    safeSelect(supabase, 'school_budget_votes', { orderCol: 'id', ascending: true }),
    safeSelect(supabase, 'school_budget_allocations', { orderCol: 'id', ascending: true }),
    safeSelect(supabase, 'school_capitation', { orderCol: 'created_at', ascending: false }),
    safeSelect(supabase, 'school_grants', { orderCol: 'created_at', ascending: false }),
    safeSelect(supabase, 'school_bank_accounts', { orderCol: 'id', ascending: true }),
    safeSelect(supabase, 'school_cheques', { orderCol: 'issue_date', ascending: false }),
    safeSelect(supabase, 'school_cashbook', { orderCol: 'date', ascending: false, limit: 500 }),
    safeSelect(supabase, 'school_petty_cash', { orderCol: 'date', ascending: false, limit: 500 }),
    safeSelect(supabase, 'school_trial_balance', { orderCol: 'account_code', ascending: true }),
    safeSelect(supabase, 'school_pl_statement', { orderCol: 'id', ascending: true }),
    safeSelect(supabase, 'school_balance_sheet', { orderCol: 'id', ascending: true }),
    safeSelect(supabase, 'school_etims_config', { limit: 5 }),
    safeSelect(supabase, 'school_government_returns', { orderCol: 'due_date', ascending: false }),

    safeSelect(supabase, 'school_payroll', { orderCol: 'id', ascending: false }),
    safeSelect(supabase, 'school_payroll_schedule', { orderCol: 'id', ascending: false }),
    safeSelect(supabase, 'school_salary_advances', { orderCol: 'id', ascending: false }),
    safeSelect(supabase, 'school_staff_loans', { orderCol: 'id', ascending: false }),
    safeSelect(supabase, 'school_staff_benefits', { orderCol: 'id', ascending: false }),
    safeSelect(supabase, 'school_staff_appraisals', { orderCol: 'id', ascending: false }),
    safeSelect(supabase, 'teacher_appraisals', { orderCol: 'id', ascending: false }),
    safeSelect(supabase, 'teacher_cpd', { orderCol: 'id', ascending: false }),
    safeSelect(supabase, 'teacher_leaves', { orderCol: 'id', ascending: false }),
    safeSelect(supabase, 'school_staff_attendance', { orderCol: 'attendance_date', ascending: false, limit: 500 }),

    safeSelect(supabase, 'school_assets', { orderCol: 'id', ascending: false }),
    safeSelect(supabase, 'school_assets_ultra', { orderCol: 'id', ascending: false }),
    safeSelect(supabase, 'school_asset_maintenance', { orderCol: 'id', ascending: false }),
    safeSelect(supabase, 'school_library_books', { orderCol: 'id', ascending: false }),
    safeSelect(supabase, 'school_library_checkouts', { orderCol: 'id', ascending: false, limit: 200 }),
    safeSelect(supabase, 'school_library_transactions', { orderCol: 'id', ascending: false, limit: 200 }),
    safeSelect(supabase, 'school_store_items', { orderCol: 'id', ascending: true }),
    safeSelect(supabase, 'school_store_purchases', { orderCol: 'id', ascending: false }),
    safeSelect(supabase, 'school_store_issuances', { orderCol: 'id', ascending: false }),
    safeSelect(supabase, 'school_store_issuance_approvals', { orderCol: 'id', ascending: false }),
    safeSelect(supabase, 'school_store_audit_log', { orderCol: 'id', ascending: false, limit: 50 }),
    safeSelect(supabase, 'school_purchase_orders', { orderCol: 'id', ascending: false }),
    safeSelect(supabase, 'school_po_items', { orderCol: 'id', ascending: false }),
    safeSelect(supabase, 'school_suppliers', { orderCol: 'id', ascending: true }),
    safeSelect(supabase, 'school_supplier_invoices', { orderCol: 'id', ascending: false }),
    safeSelect(supabase, 'school_supplier_payments', { orderCol: 'id', ascending: false }),
    safeSelect(supabase, 'school_classrooms', { orderCol: 'id', ascending: true }),

    safeSelect(supabase, 'school_schemes_of_work', { orderCol: 'id', ascending: false }),
    safeSelect(supabase, 'school_scheme_weeks', { orderCol: 'id', ascending: true }),
    safeSelect(supabase, 'school_scheme_lessons', { orderCol: 'id', ascending: false, limit: 200 }),
    safeSelect(supabase, 'school_topics', { select: 'id,subject_id,form_id,topic_name,is_completed,is_active', limit: 2000 }),
    safeSelect(supabase, 'school_lesson_plans', { orderCol: 'id', ascending: false, limit: 200 }),
    safeSelect(supabase, 'school_syllabus_coverage', { orderCol: 'id', ascending: false }),
    safeSelect(supabase, 'school_timetable_entries', { orderCol: 'id', ascending: true }),
    safeSelect(supabase, 'school_timetable_periods', { orderCol: 'id', ascending: true }),
    safeSelect(supabase, 'school_timetable_requirements', { orderCol: 'id', ascending: true }),

    safeSelect(supabase, 'school_attendance', { orderCol: 'attendance_date', ascending: false, limit: 500 }),
    safeSelect(supabase, 'school_daily_attendance', { orderCol: 'attendance_date', ascending: false, limit: 500 }),
    safeSelect(supabase, 'school_discipline_records', { orderCol: 'incident_date', ascending: false }),
    safeSelect(supabase, 'school_discipline', { orderCol: 'incident_date', ascending: false }),
    safeSelect(supabase, 'school_guidance_referrals', { orderCol: 'referral_date', ascending: false }),
    safeSelect(supabase, 'school_guidance_sessions', { orderCol: 'session_date', ascending: false }),
    safeSelect(supabase, 'school_clinic_visits', { orderCol: 'visit_date', ascending: false }),
    safeSelect(supabase, 'school_health_records', { orderCol: 'id', ascending: false }),
    safeSelect(supabase, 'school_leave_outs', { orderCol: 'time_left', ascending: false }),
    safeSelect(supabase, 'school_biometric_logs', { orderCol: 'punch_time', ascending: false, limit: 100 }),
    safeSelect(supabase, 'school_admission_applications', { orderCol: 'id', ascending: false }),
    safeSelect(supabase, 'school_alumni', { orderCol: 'id', ascending: false, limit: 200 }),
    safeSelect(supabase, 'school_hostels', { orderCol: 'id', ascending: true }),
    safeSelect(supabase, 'school_transport_routes', { orderCol: 'id', ascending: true }),
    safeSelect(supabase, 'school_transport_vehicles', { orderCol: 'id', ascending: true }),
    safeSelect(supabase, 'school_bog_meetings', { orderCol: 'meeting_date', ascending: false }),
    safeSelect(supabase, 'school_bog_members', { orderCol: 'id', ascending: true }),
    safeSelect(supabase, 'school_bog_resolutions', { orderCol: 'id', ascending: false }),
    safeSelect(supabase, 'school_academic_events', { orderCol: 'start_date', ascending: false }),
    safeSelect(supabase, 'school_portal_users', { select: 'id,user_type,linked_student_id,linked_teacher_id,username,full_name,is_active,last_login,login_count', limit: 200 }),
    safeSelect(supabase, 'school_chat_rooms', { orderCol: 'id', ascending: false }),
    safeSelect(supabase, 'school_chat_messages', { select: 'id,room_id,sender_name,created_at', orderCol: 'id', ascending: false, limit: 100 }),
    safeSelect(supabase, 'school_audit_log', { orderCol: 'id', ascending: false, limit: 80 }),
    safeSelect(supabase, 'school_report_card_layouts', { orderCol: 'id', ascending: true }),
    safeSelect(supabase, 'school_document_counters', { orderCol: 'id', ascending: true }),
    supabase.from('school_mpesa_transactions').select('id', { count: 'exact', head: true }),
    supabase.from('school_audit_log').select('id', { count: 'exact', head: true }),
    safeSelect(supabase, 'school_role_definitions', { orderCol: 'id', ascending: true }),
    safeSelect(supabase, 'school_users', { select: 'id,username,full_name,email,role,user_type,is_active,last_login,school_section', orderCol: 'id', ascending: true }),
    fetchOpenApiCatalog(),
    safeSelect(supabase, 'teacher_subject_streams', { limit: 500 }),
  ]);

  const mpesaExactTotal = (mpesaCountRes as any)?.count ?? 0;
  const auditExactTotal = (auditCountRes as any)?.count ?? auditLogData.length;

  // Paginate M-Pesa rows in 1000-row batches so totals across 3,278+ rows are 100% accurate
  const mpesaAllRows: any[] = [];
  const totalPagesToFetch = Math.max(1, Math.min(10, Math.ceil((mpesaExactTotal || 1000) / 1000)));
  const pageBatches = await Promise.all(
    Array.from({ length: totalPagesToFetch }, (_, idx) =>
      supabase
        .from('school_mpesa_transactions')
        .select('amount,status,mpesa_receipt')
        .range(idx * 1000, idx * 1000 + 999)
    )
  );
  pageBatches.forEach((b: any) => {
    if (b?.data?.length) mpesaAllRows.push(...b.data);
  });

  const mpesaSummary = {
    totalCount: mpesaExactTotal || mpesaAllRows.length,
    totalAmount: mpesaAllRows.reduce((s: number, r: any) => s + Number(r.amount || 0), 0),
    completedCount: mpesaAllRows.filter(
      (r: any) => /success|completed|paid/i.test(String(r.status || '')) || !!r.mpesa_receipt
    ).length,
    completedAmount: mpesaAllRows
      .filter((r: any) => /success|completed|paid/i.test(String(r.status || '')) || !!r.mpesa_receipt)
      .reduce((s: number, r: any) => s + Number(r.amount || 0), 0),
    processingCount: mpesaAllRows.filter((r: any) => /processing|pending/i.test(String(r.status || ''))).length,
    failedCount: mpesaAllRows.filter((r: any) => /fail|cancel|timeout/i.test(String(r.status || ''))).length,
  };

  // Build quick registry counts map from already-fetched slices + exact counts for populated checks
  const knownCounts: Record<string, number> = {
    school_details: allSchools.length,
    school_settings: settings.length,
    finance_schools: financeSchools.length,
    finance_financial_years: financeYears.length,
    finance_budget: financeBudget.length,
    finance_income_statement: financeIncomeStatement.length,
    finance_balance_sheet: financeBalanceSheet.length,
    finance_cash_flow: financeCashFlow.length,
    finance_notes: financeNotes.length,
    school_terms: terms.length,
    school_academic_years: academicYears.length,
    school_forms: forms.length,
    school_streams: streams.length,
    school_classes: classes.length,
    school_departments: departments.length,
    school_subjects: subjects.length,
    student_subjects_844: studentSubjects844.length,
    school_subject_teachers: subjectTeachers.length,
    school_teachers: teachers.length,
    school_support_teachers: supportTeachers.length,
    school_subordinate_staff: subordinateStaff.length,
    school_students: students.length,
    school_exam_types: examTypes.length,
    school_exams: exams.length,
    school_exam_series: examSeries.length,
    school_exam_marks: examMarks.length,
    school_marks: schoolMarks.length,
    school_grading_system: gradingSystem.length,
    school_grading_schemes: gradingSchemes.length,
    school_marks_lock: marksLock.length,
    school_report_releases: reportReleases.length,
    school_class_targets: classTargets.length,
    school_student_rankings: studentRankings.length,
    school_kcse_history: kcseHistory.length,
    school_kcse_subject_history: kcseSubjectHistory.length,
    cbc_assessments: cbcAssessments.length,
    cbc_competency_summaries: cbcSummaries.length,
    cbc_intervention_flags: cbcFlags.length,
    cbc_mark_scores: cbcMarkScores.length,
    cbc_pathways: cbcPathways.length,
    cbc_pathway_subjects: cbcPathwaySubjects.length,
    cbc_senior_pathways: cbcSeniorPathways.length,
    cbc_student_subjects: cbcStudentSubjects.length,
    cbc_teacher_notes: cbcTeacherNotes.length,
    cbc_report_card_comments: cbcComments.length,
    cbc_rubric_config: cbcRubricConfig.length,
    cbc_schemes: cbcSchemes.length,
    school_cbc_learning_areas: schoolCbcLearningAreas.length,
    school_cbc_strands: schoolCbcStrands.length,
    school_cbc_sub_strands: schoolCbcSubStrands.length,
    jss_learning_areas: jssLearningAreas.length,
    jss_learner_profiles: jssLearnerProfiles.length,
    jss_marks: jssMarks.length,
    jss_sat_tasks: jssSatTasks.length,
    jss_sat_scores: jssSatScores.length,
    jss_transition_reports: jssTransitionReports.length,
    kpsea_scores: kpseaScores.length,
    kicd_lesson_plans: kicdLessonPlans.length,
    school_sba_tasks: sbaTasks.length,
    school_sba_scores: sbaScores.length,
    sba_evidence: sbaEvidence.length,
    school_fee_payments: feePayments.length,
    school_fee_structures: feeStructures.length,
    school_fee_payment_allocations: feeAllocations.length,
    school_fee_invoices: feeInvoices.length,
    school_fee_waivers: feeWaivers.length,
    school_bursary_records: bursaries.length,
    school_scholarships: scholarships.length,
    school_vote_heads: voteHeads.length,
    school_remedial_terms: remedialTerms.length,
    school_remedial_programs: remedialPrograms.length,
    school_remedial_payments: remedialPayments.length,
    school_mpesa_transactions: mpesaSummary.totalCount,
    school_kcb_transactions: kcbTransactions.length,
    school_income: incomes.length,
    school_income_records: incomeRecords.length,
    school_expenses: expenses.length,
    school_expense_categories: expenseCategories.length,
    school_expense_vouchers: expenseVouchers.length,
    school_payment_vouchers: paymentVouchers.length,
    school_budget_heads: budgetHeads.length,
    school_budget_votes: budgetVotes.length,
    school_budget_allocations: budgetAllocations.length,
    school_capitation: capitation.length,
    school_grants: grants.length,
    school_bank_accounts: bankAccounts.length,
    school_cheques: cheques.length,
    school_cashbook: cashbook.length,
    school_petty_cash: pettyCash.length,
    school_trial_balance: trialBalance.length,
    school_pl_statement: plStatement.length,
    school_balance_sheet: balanceSheet.length,
    school_etims_config: etimsConfigs.length,
    school_government_returns: governmentReturns.length,
    school_payroll: payroll.length,
    school_payroll_schedule: payrollSchedule.length,
    school_salary_advances: salaryAdvances.length,
    school_staff_loans: staffLoans.length,
    school_staff_benefits: staffBenefits.length,
    school_staff_appraisals: staffAppraisals.length,
    teacher_appraisals: teacherAppraisals.length,
    teacher_cpd: teacherCpd.length,
    teacher_leaves: teacherLeaves.length,
    school_staff_attendance: staffAttendance.length,
    school_assets: assets.length,
    school_assets_ultra: assetsUltra.length,
    school_asset_maintenance: assetMaintenance.length,
    school_library_books: libraryBooks.length,
    school_library_checkouts: libraryCheckouts.length,
    school_library_transactions: libraryTransactions.length,
    school_store_items: storeItems.length,
    school_store_purchases: storePurchases.length,
    school_store_issuances: storeIssuances.length,
    school_store_issuance_approvals: storeIssuanceApprovals.length,
    school_store_audit_log: storeAuditLog.length,
    school_purchase_orders: purchaseOrders.length,
    school_po_items: poItems.length,
    school_suppliers: suppliers.length,
    school_supplier_invoices: supplierInvoices.length,
    school_supplier_payments: supplierPayments.length,
    school_classrooms: classrooms.length,
    school_schemes_of_work: schemesOfWork.length,
    school_scheme_weeks: schemeWeeks.length,
    school_scheme_lessons: schemeLessons.length,
    school_topics: topics.length,
    school_lesson_plans: lessonPlans.length,
    school_syllabus_coverage: syllabusCoverage.length,
    school_timetable_entries: timetableEntries.length,
    school_timetable_periods: timetablePeriods.length,
    school_timetable_requirements: timetableRequirements.length,
    school_attendance: attendance.length,
    school_daily_attendance: dailyAttendance.length,
    school_discipline_records: disciplineRecords.length,
    school_discipline: disciplineLegacy.length,
    school_guidance_referrals: guidanceReferrals.length,
    school_guidance_sessions: guidanceSessions.length,
    school_clinic_visits: clinicVisits.length,
    school_health_records: healthRecords.length,
    school_leave_outs: leaveOuts.length,
    school_biometric_logs: biometricLogs.length,
    school_admission_applications: admissions.length,
    school_alumni: alumni.length,
    school_hostels: hostels.length,
    school_transport_routes: transportRoutes.length,
    school_transport_vehicles: transportVehicles.length,
    school_bog_meetings: bogMeetings.length,
    school_bog_members: bogMembers.length,
    school_bog_resolutions: bogResolutions.length,
    school_academic_events: academicEvents.length,
    school_portal_users: portalUsers.length,
    school_chat_rooms: chatRooms.length,
    school_chat_messages: chatMessages.length,
    school_audit_log: auditExactTotal,
    school_report_card_layouts: reportCardLayouts.length,
    school_document_counters: documentCounters.length,
    school_role_definitions: roleDefinitions.length,
    school_users: schoolUsers.length,
  };

  const datasetByTable: Record<string, any[]> = {
    school_details: allSchools, school_settings: settings,
    finance_schools: financeSchools, finance_financial_years: financeYears, finance_budget: financeBudget,
    finance_income_statement: financeIncomeStatement, finance_balance_sheet: financeBalanceSheet,
    finance_cash_flow: financeCashFlow, finance_notes: financeNotes,
    school_terms: terms, school_academic_years: academicYears, school_forms: forms, school_streams: streams,
    school_classes: classes, school_departments: departments, school_subjects: subjects,
    student_subjects_844: studentSubjects844, school_subject_teachers: subjectTeachers,
    school_teachers: teachers, school_support_teachers: supportTeachers, school_subordinate_staff: subordinateStaff,
    school_students: students, school_exam_types: examTypes, school_exams: exams, school_exam_series: examSeries,
    school_exam_marks: examMarks, school_marks: schoolMarks, school_grading_system: gradingSystem,
    school_grading_schemes: gradingSchemes, school_marks_lock: marksLock, school_report_releases: reportReleases,
    school_class_targets: classTargets, school_student_rankings: studentRankings,
    school_kcse_history: kcseHistory, school_kcse_subject_history: kcseSubjectHistory,
    cbc_assessments: cbcAssessments, cbc_competency_summaries: cbcSummaries, cbc_intervention_flags: cbcFlags,
    cbc_mark_scores: cbcMarkScores, cbc_pathways: cbcPathways, cbc_pathway_subjects: cbcPathwaySubjects,
    cbc_senior_pathways: cbcSeniorPathways, cbc_student_subjects: cbcStudentSubjects,
    cbc_teacher_notes: cbcTeacherNotes, cbc_report_card_comments: cbcComments,
    cbc_rubric_config: cbcRubricConfig, cbc_schemes: cbcSchemes,
    school_cbc_learning_areas: schoolCbcLearningAreas, school_cbc_strands: schoolCbcStrands,
    school_cbc_sub_strands: schoolCbcSubStrands, jss_learning_areas: jssLearningAreas,
    jss_learner_profiles: jssLearnerProfiles, jss_marks: jssMarks, jss_sat_tasks: jssSatTasks,
    jss_sat_scores: jssSatScores, jss_transition_reports: jssTransitionReports,
    kpsea_scores: kpseaScores, kicd_lesson_plans: kicdLessonPlans,
    school_sba_tasks: sbaTasks, school_sba_scores: sbaScores, sba_evidence: sbaEvidence,
    school_fee_payments: feePayments, school_fee_structures: feeStructures,
    school_fee_payment_allocations: feeAllocations, school_fee_invoices: feeInvoices,
    school_fee_waivers: feeWaivers, school_bursary_records: bursaries,
    school_scholarships: scholarships, school_vote_heads: voteHeads,
    school_remedial_terms: remedialTerms, school_remedial_programs: remedialPrograms,
    school_remedial_payments: remedialPayments, school_mpesa_transactions: mpesaRecent,
    school_kcb_transactions: kcbTransactions, school_income: incomes, school_income_records: incomeRecords,
    school_expenses: expenses, school_expense_categories: expenseCategories,
    school_expense_vouchers: expenseVouchers, school_payment_vouchers: paymentVouchers,
    school_budget_heads: budgetHeads, school_budget_votes: budgetVotes,
    school_budget_allocations: budgetAllocations, school_capitation: capitation,
    school_grants: grants, school_bank_accounts: bankAccounts, school_cheques: cheques,
    school_cashbook: cashbook, school_petty_cash: pettyCash, school_trial_balance: trialBalance,
    school_pl_statement: plStatement, school_balance_sheet: balanceSheet,
    school_etims_config: etimsConfigs, school_government_returns: governmentReturns,
    school_payroll: payroll, school_payroll_schedule: payrollSchedule, school_salary_advances: salaryAdvances,
    school_staff_loans: staffLoans, school_staff_benefits: staffBenefits,
    school_staff_appraisals: staffAppraisals, teacher_appraisals: teacherAppraisals,
    teacher_cpd: teacherCpd, teacher_leaves: teacherLeaves, school_staff_attendance: staffAttendance,
    school_assets: assets, school_assets_ultra: assetsUltra, school_asset_maintenance: assetMaintenance,
    school_library_books: libraryBooks, school_library_checkouts: libraryCheckouts,
    school_library_transactions: libraryTransactions, school_store_items: storeItems,
    school_store_purchases: storePurchases, school_store_issuances: storeIssuances,
    school_store_issuance_approvals: storeIssuanceApprovals, school_store_audit_log: storeAuditLog,
    school_purchase_orders: purchaseOrders, school_po_items: poItems,
    school_suppliers: suppliers, school_supplier_invoices: supplierInvoices,
    school_supplier_payments: supplierPayments, school_classrooms: classrooms,
    school_schemes_of_work: schemesOfWork, school_scheme_weeks: schemeWeeks,
    school_scheme_lessons: schemeLessons, school_topics: topics, school_lesson_plans: lessonPlans,
    school_syllabus_coverage: syllabusCoverage, school_timetable_entries: timetableEntries,
    school_timetable_periods: timetablePeriods, school_timetable_requirements: timetableRequirements,
    school_attendance: attendance, school_daily_attendance: dailyAttendance,
    school_discipline_records: disciplineRecords, school_discipline: disciplineLegacy,
    school_guidance_referrals: guidanceReferrals, school_guidance_sessions: guidanceSessions,
    school_clinic_visits: clinicVisits, school_health_records: healthRecords,
    school_leave_outs: leaveOuts, school_biometric_logs: biometricLogs,
    school_admission_applications: admissions, school_alumni: alumni, school_hostels: hostels,
    school_transport_routes: transportRoutes, school_transport_vehicles: transportVehicles,
    school_bog_meetings: bogMeetings, school_bog_members: bogMembers, school_bog_resolutions: bogResolutions,
    school_academic_events: academicEvents, school_portal_users: portalUsers,
    school_chat_rooms: chatRooms, school_chat_messages: chatMessages, school_audit_log: auditLogData,
    school_report_card_layouts: reportCardLayouts, school_document_counters: documentCounters,
    school_role_definitions: roleDefinitions, school_users: schoolUsers,
  };

  const lookupMaps = buildLookupMaps({
    students, subjects, teachers, supportTeachers, forms, streams, terms,
    cbcPathways, jssLearningAreas, schoolCbcLearningAreas, schoolCbcStrands,
    schoolCbcSubStrands, schemesOfWork, schemeWeeks, suppliers, purchaseOrders,
    storeItems, voteHeads, budgetHeads, expenseCategories, timetablePeriods, chatRooms,
  } as any);

  const tableRegistry = openApiCatalog.map((c) => {
    const sampleArr = datasetByTable[c.name] || [];
    return {
      table: c.name,
      title: formatTableTitle(c.name),
      domain: classifyTableDomain(c.name),
      count: knownCounts[c.name] ?? 0,
      columns: c.columns,
      previewRows: sampleArr.slice(0, 2).map((row) => sanitizeRowForDisplay(row, lookupMaps)),
    };
  });

  const primarySchool =
    allSchools.find((s: any) => /secondary/i.test(String(s.section || '')) && s.curriculum) ||
    allSchools.find((s: any) => s.principal_name) ||
    allSchools[0] ||
    {};

  const totalRecordsCount = Object.values(knownCounts).reduce((a, b) => a + b, 0);
  const populatedTablesCount = Object.values(knownCounts).filter((v) => v > 0).length;

  return NextResponse.json({
    meta: {
      mode: 'service_role',
      fetchedAt: new Date().toISOString(),
      totalTablesQueried: tableRegistry.length || Object.keys(knownCounts).length,
      populatedTablesCount,
      totalRecordsCount,
    },
    school: primarySchool,
    allSchools,
    settings,
    financeSchool: financeSchools[0] || null,
    financeYears,
    financeBudget,
    financeIncomeStatement,
    financeBalanceSheet,
    financeCashFlow,
    financeNotes,
    terms,
    academicYears,
    forms,
    streams,
    classes,
    departments,
    subjects,
    studentSubjects844,
    subjectTeachers,
    teacherSubjectStreams,
    teachers,
    supportTeachers,
    subordinateStaff,
    students,
    examTypes,
    exams,
    examSeries,
    examMarks,
    schoolMarks,
    gradingSystem,
    gradingSchemes,
    marksLock,
    reportReleases,
    classTargets,
    studentRankings,
    kcseHistory,
    kcseSubjectHistory,
    cbcAssessments,
    cbcSummaries,
    cbcFlags,
    cbcMarkScores,
    cbcPathways,
    cbcPathwaySubjects,
    cbcSeniorPathways,
    cbcStudentSubjects,
    cbcTeacherNotes,
    cbcComments,
    cbcRubricConfig,
    cbcSchemes,
    schoolCbcLearningAreas,
    schoolCbcStrands,
    schoolCbcSubStrands,
    jssLearningAreas,
    jssLearnerProfiles,
    jssMarks,
    jssSatTasks,
    jssSatScores,
    jssTransitionReports,
    kpseaScores,
    kicdLessonPlans,
    sbaTasks,
    sbaScores,
    sbaEvidence,
    feePayments,
    feeStructures,
    feeAllocations,
    feeInvoices,
    feeWaivers,
    bursaries,
    scholarships,
    voteHeads,
    remedialTerms,
    remedialPrograms,
    remedialPayments,
    mpesaTransactions: mpesaRecent,
    mpesaSummary,
    kcbTransactions,
    incomes,
    incomeRecords,
    expenses,
    expenseCategories,
    expenseVouchers,
    paymentVouchers,
    budgetHeads,
    budgetVotes,
    budgetAllocations,
    capitation,
    grants,
    bankAccounts,
    cheques,
    cashbook,
    pettyCash,
    trialBalance,
    plStatement,
    balanceSheet,
    etimsConfig: etimsConfigs[0] || null,
    governmentReturns,
    payroll,
    payrollSchedule,
    salaryAdvances,
    staffLoans,
    staffBenefits,
    staffAppraisals,
    teacherAppraisals,
    teacherCpd,
    teacherLeaves,
    staffAttendance,
    assets,
    assetsUltra,
    assetMaintenance,
    libraryBooks,
    libraryCheckouts,
    libraryTransactions,
    storeItems,
    storePurchases,
    storeIssuances,
    storeIssuanceApprovals,
    storeAuditLog,
    purchaseOrders,
    poItems,
    suppliers,
    supplierInvoices,
    supplierPayments,
    classrooms,
    schemesOfWork,
    schemeWeeks,
    schemeLessons,
    topics,
    lessonPlans,
    syllabusCoverage,
    timetableEntries,
    timetablePeriods,
    timetableRequirements,
    attendance,
    dailyAttendance,
    disciplineRecords,
    disciplineLegacy,
    guidanceReferrals,
    guidanceSessions,
    clinicVisits,
    healthRecords,
    leaveOuts,
    biometricLogs,
    admissions,
    alumni,
    hostels,
    transportRoutes,
    transportVehicles,
    bogMeetings,
    bogMembers,
    bogResolutions,
    academicEvents,
    portalUsers,
    chatRooms,
    chatMessages,
    auditLog: auditLogData,
    auditLogTotal: auditExactTotal,
    roleDefinitions,
    schoolUsers,
    reportCardLayouts,
    documentCounters,
    tableRegistry,
  });
}

// POST: Principal Executive Actions (persisted directly to DB with audit trail)
export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const roleLower = (session.role || '').toLowerCase();
  if (!['admin', 'principal', 'deputy', 'dos', 'hod', 'bursar'].includes(roleLower)) {
    return NextResponse.json({ error: 'Forbidden: Administrative/Principal privilege required' }, { status: 403 });
  }

  let body: any;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const supabase = getServiceClient();
  const actorName = session.full_name || session.username || 'Principal';
  const nowIso = new Date().toISOString();

  try {
    switch (body.action) {
      case 'toggleLock': {
        const { term_id, form_id, exam_type, is_locked, notes } = body;
        if (!term_id || !form_id || !exam_type) {
          return NextResponse.json({ error: 'term_id, form_id, exam_type required' }, { status: 400 });
        }
        const { data: existing } = await supabase
          .from('school_marks_lock')
          .select('id')
          .eq('term_id', Number(term_id))
          .eq('form_id', Number(form_id))
          .eq('exam_type', String(exam_type))
          .maybeSingle();

        const payload = is_locked
          ? { is_locked: true, locked_by: actorName, locked_at: nowIso, notes: notes || 'Locked by Principal' }
          : { is_locked: false, unlocked_by: actorName, unlocked_at: nowIso, notes: notes || 'Unlocked by Principal' };

        if (existing?.id) {
          const { error } = await supabase.from('school_marks_lock').update(payload).eq('id', existing.id);
          if (error) throw error;
        } else {
          const { error } = await supabase
            .from('school_marks_lock')
            .insert([{ term_id: Number(term_id), form_id: Number(form_id), exam_type: String(exam_type), ...payload }]);
          if (error) throw error;
        }
        await auditLog({
          action: is_locked ? 'principal_lock_marks' : 'principal_unlock_marks',
          actor_id: session.id,
          actor_name: actorName,
          actor_role: session.role,
          details: { term_id, form_id, exam_type },
        });
        return NextResponse.json({ success: true });
      }

      case 'toggleRelease': {
        const { term_id, form_id, exam_type, is_released, release_message } = body;
        if (!term_id || !form_id || !exam_type) {
          return NextResponse.json({ error: 'term_id, form_id, exam_type required' }, { status: 400 });
        }
        const { data: existing } = await supabase
          .from('school_report_releases')
          .select('id')
          .eq('term_id', Number(term_id))
          .eq('form_id', Number(form_id))
          .eq('exam_type', String(exam_type))
          .maybeSingle();

        const payload = {
          is_released: !!is_released,
          released_by: actorName,
          released_at: is_released ? nowIso : null,
          release_message: release_message || 'Official results released by Principal Office',
          release_type: 'Portal & SMS',
        };
        if (existing?.id) {
          const { error } = await supabase.from('school_report_releases').update(payload).eq('id', existing.id);
          if (error) throw error;
        } else {
          const { error } = await supabase
            .from('school_report_releases')
            .insert([{ term_id: Number(term_id), form_id: Number(form_id), exam_type: String(exam_type), ...payload }]);
          if (error) throw error;
        }
        await auditLog({
          action: is_released ? 'principal_release_results' : 'principal_hold_results',
          actor_id: session.id,
          actor_name: actorName,
          actor_role: session.role,
          details: { term_id, form_id, exam_type },
        });
        return NextResponse.json({ success: true });
      }

      case 'savePrincipalComment': {
        const { student_id, term_id, principal_comment, class_teacher_comment } = body;
        if (!student_id || !term_id) {
          return NextResponse.json({ error: 'student_id and term_id required' }, { status: 400 });
        }
        const { data: existing } = await supabase
          .from('cbc_report_card_comments')
          .select('id')
          .eq('student_id', Number(student_id))
          .eq('term_id', Number(term_id))
          .maybeSingle();
        if (existing?.id) {
          const { error } = await supabase
            .from('cbc_report_card_comments')
            .update({
              principal_comment: principal_comment ?? null,
              class_teacher_comment: class_teacher_comment ?? null,
              updated_at: nowIso,
            })
            .eq('id', existing.id);
          if (error) throw error;
        } else {
          const { error } = await supabase.from('cbc_report_card_comments').insert([{
            student_id: Number(student_id),
            term_id: Number(term_id),
            principal_comment: principal_comment || '',
            class_teacher_comment: class_teacher_comment || '',
          }]);
          if (error) throw error;
        }
        return NextResponse.json({ success: true });
      }

      case 'flagIntervention': {
        const { student_id, subject_id, term_id, rubric_level_at_flag, raw_score_at_flag } = body;
        if (!student_id || !subject_id || !term_id) {
          return NextResponse.json({ error: 'student_id, subject_id, term_id required' }, { status: 400 });
        }
        const { error } = await supabase.from('cbc_intervention_flags').insert([{
          student_id: Number(student_id),
          subject_id: Number(subject_id),
          term_id: Number(term_id),
          flagged_by: session.teacher_id || session.id || null,
          rubric_level_at_flag: rubric_level_at_flag || 'BE',
          raw_score_at_flag: raw_score_at_flag !== undefined ? Number(raw_score_at_flag) : null,
          status: 'Active',
        }]);
        if (error) throw error;
        return NextResponse.json({ success: true });
      }

      case 'resolveIntervention': {
        const { id, status } = body;
        if (!id) return NextResponse.json({ error: 'id required' }, { status: 400 });
        const { error } = await supabase
          .from('cbc_intervention_flags')
          .update({ status: status || 'Resolved', updated_at: nowIso })
          .eq('id', Number(id));
        if (error) throw error;
        return NextResponse.json({ success: true });
      }

      case 'approveScheme': {
        const { id, hod_status, hod_comments } = body;
        if (!id) return NextResponse.json({ error: 'id required' }, { status: 400 });
        const { error } = await supabase
          .from('school_schemes_of_work')
          .update({
            hod_status: hod_status || 'approved',
            status: hod_status === 'rejected' ? 'Rejected' : 'Approved',
            hod_comments: hod_comments || `Approved by ${actorName}`,
            approved_by: actorName,
            approved_at: nowIso,
            updated_at: nowIso,
          })
          .eq('id', Number(id));
        if (error) throw error;
        return NextResponse.json({ success: true });
      }

      case 'upsertClassTarget': {
        const { form_id, stream_id, term_id, subject_id, target_mean, target_grade } = body;
        if (!form_id || !term_id || target_mean === undefined) {
          return NextResponse.json({ error: 'form_id, term_id, target_mean required' }, { status: 400 });
        }
        const { error } = await supabase.from('school_class_targets').insert([{
          form_id: Number(form_id),
          stream_id: stream_id ? Number(stream_id) : null,
          term_id: Number(term_id),
          subject_id: subject_id ? Number(subject_id) : null,
          target_mean: Number(target_mean),
          target_grade: target_grade || 'B+',
          set_by: actorName,
        }]);
        if (error) throw error;
        return NextResponse.json({ success: true });
      }

      case 'updateGuidanceStatus': {
        const { id, status, notes } = body;
        if (!id) return NextResponse.json({ error: 'id required' }, { status: 400 });
        const { error } = await supabase
          .from('school_guidance_referrals')
          .update({
            status: status || 'Resolved',
            notes: notes ?? undefined,
            resolved_at: status === 'Resolved' ? nowIso : null,
            updated_at: nowIso,
          })
          .eq('id', Number(id));
        if (error) throw error;
        return NextResponse.json({ success: true });
      }

      default:
        return NextResponse.json({ error: `Unknown action: ${body.action}` }, { status: 400 });
    }
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Action failed' }, { status: 500 });
  }
}
