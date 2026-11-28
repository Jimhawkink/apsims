import ExcelJS from 'exceljs';
import { PrincipalReportPayload } from './types';

function styleHeaderRow(row: ExcelJS.Row, fillHex: string) {
  row.height = 24;
  row.eachCell((cell) => {
    cell.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 10, name: 'Calibri' };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: fillHex } };
    cell.alignment = { vertical: 'middle', horizontal: 'left', wrapText: true };
    cell.border = {
      top: { style: 'thin', color: { argb: 'FFCBD5E1' } },
      bottom: { style: 'thin', color: { argb: 'FFCBD5E1' } },
      left: { style: 'thin', color: { argb: 'FFCBD5E1' } },
      right: { style: 'thin', color: { argb: 'FFCBD5E1' } },
    };
  });
}

function addBanner(ws: ExcelJS.Worksheet, title: string, subtitle: string, colsCount: number, fillHex: string) {
  const r1 = ws.addRow([title]);
  ws.mergeCells(r1.number, 1, r1.number, colsCount);
  r1.height = 28;
  r1.getCell(1).font = { bold: true, size: 13, color: { argb: 'FF1E293B' }, name: 'Calibri' };
  r1.getCell(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: fillHex } };
  r1.getCell(1).alignment = { vertical: 'middle', horizontal: 'left' };

  const r2 = ws.addRow([subtitle]);
  ws.mergeCells(r2.number, 1, r2.number, colsCount);
  r2.height = 18;
  r2.getCell(1).font = { italic: true, size: 9, color: { argb: 'FF475569' }, name: 'Calibri' };
  ws.addRow([]);
}

export async function exportPrincipalMasterExcel(params: {
  payload: PrincipalReportPayload;
  computed: any;
  termLabel: string;
  formLabel: string;
  examLabel: string;
}) {
  const { payload, computed, termLabel, formLabel, examLabel } = params;
  const wb = new ExcelJS.Workbook();
  wb.creator = payload.school?.school_name || 'APSIMS Principal Office';
  wb.created = new Date();

  // 1. Executive Summary
  const wsExec = wb.addWorksheet('1. Executive Summary');
  wsExec.columns = [{ width: 32 }, { width: 22 }, { width: 42 }];
  addBanner(
    wsExec,
    `${payload.school?.school_name || 'APSIMS INSTITUTION'} — PRINCIPAL EXECUTIVE BRIEF`,
    `Scope: ${termLabel} | ${formLabel} | Series: ${examLabel} | Generated: ${new Date().toLocaleString('en-KE')}`,
    3,
    'FFE0E7FF'
  );
  styleHeaderRow(wsExec.addRow(['Institutional Domain / Metric', 'Live Value', 'Database Notes / Breakdown']), 'FF312E81');
  const execRows = [
    ['School Name', payload.school?.school_name || '—', `County: ${payload.school?.county || '—'} · Principal: ${payload.school?.principal_name || '—'}`],
    ['Active Student Roll', payload.students.length, `Matched in current scope: ${computed.studentResults.length} ranked candidates`],
    ['8-4-4 Mean Score & Grade', `${computed.schoolAvg.toFixed(1)}% (${computed.meanGrade})`, `Entries: ${computed.totalEntries} · Pass Rate (>=50%): ${computed.passRate.toFixed(1)}%`],
    ['CBC Assessments & Mastery', payload.cbcAssessments.length, `Student-Subjects: ${payload.cbcStudentSubjects.length} · Notes: ${payload.cbcTeacherNotes.length}`],
    ['Fee Collections (Filtered)', `KES ${Math.round(computed.fin.totalFees).toLocaleString()}`, `All-Time Receipts: ${payload.feePayments.length} · Remedial: KES ${Math.round(computed.fin.totalRemedial).toLocaleString()}`],
    ['M-Pesa Gateway Telemetry', `${payload.mpesaSummary.totalCount} txns`, `KES ${Math.round(payload.mpesaSummary.totalAmount).toLocaleString()} (${payload.mpesaSummary.completedCount} completed/ok)`],
    ['Other Income + Approved Expenses', `Income KES ${Math.round(computed.fin.otherIncome).toLocaleString()}`, `Expenses KES ${Math.round(computed.fin.totalExpenses).toLocaleString()} · Net Ops: KES ${Math.round(computed.fin.netOperating).toLocaleString()}`],
    ['Payroll & Staff Register', `Gross KES ${Math.round(computed.payrollTotals.gross).toLocaleString()}`, `Net Paid: KES ${Math.round(computed.payrollTotals.net).toLocaleString()} · Teachers: ${payload.teachers.length} + Support: ${payload.supportTeachers.length}`],
    ['Fixed Assets & Store Stock', `Assets KES ${Math.round(computed.assetTotals.currentValue).toLocaleString()}`, `Store Value: KES ${Math.round(computed.storeTotals.stockValue).toLocaleString()} · Supplier Debt: KES ${Math.round(computed.storeTotals.supplierDebt).toLocaleString()}`],
    ['Welfare, Discipline & Schemes', `${payload.disciplineRecords.length} Discipline`, `Guidance: ${payload.guidanceReferrals.length} · Schemes: ${payload.schemesOfWork.length} · Topics: ${payload.topics.length}`],
    ['Live DB Tables Populated', `${payload.meta.populatedTablesCount} / ${payload.meta.totalTablesQueried}`, `Total DB records loaded: ${payload.meta.totalRecordsCount}`],
  ];
  execRows.forEach((r) => wsExec.addRow(r));

  // 2. Subject & Form Analysis
  const wsSubj = wb.addWorksheet('2. Subject & Form Analysis');
  wsSubj.columns = [{ width: 8 }, { width: 26 }, { width: 12 }, { width: 14 }, { width: 12 }, { width: 14 }, { width: 14 }, { width: 14 }, { width: 24 }];
  addBanner(wsSubj, 'SUBJECT PERFORMANCE & KNEC NATIONAL BENCHMARK', `${termLabel} · ${formLabel} · ${examLabel}`, 9, 'FFDBEAFE');
  styleHeaderRow(wsSubj.addRow(['Rank', 'Subject Name', 'Entries', 'School Mean %', 'KNEC Grade', 'Pass Rate %', 'National %', 'Variance', 'Subject Teacher']), 'FF1E3A8A');
  computed.subjectStats.forEach((s: any, i: number) => {
    wsSubj.addRow([
      i + 1,
      s.subject_name,
      s.count,
      Number(s.avg.toFixed(1)),
      s.grade?.grade || '—',
      Number(s.passRate.toFixed(1)),
      s.national?.national ?? 50,
      Number(s.national?.gap ?? 0),
      s.teacherName || 'Unassigned',
    ]);
  });

  // 3. Candidate Merit List
  const wsMerit = wb.addWorksheet('3. Candidate Merit List');
  wsMerit.columns = [{ width: 8 }, { width: 14 }, { width: 28 }, { width: 14 }, { width: 12 }, { width: 10 }, { width: 12 }, { width: 12 }, { width: 14 }];
  addBanner(wsMerit, 'STUDENT MERIT RANKING (KNEC BEST-7)', `${termLabel} · ${formLabel}`, 9, 'FFDCFCE7');
  styleHeaderRow(wsMerit.addRow(['Rank', 'Adm No', 'Full Name', 'Form', 'Stream', 'Gender', 'Best-7 Pts', 'Mean Grade', 'Average %']), 'FF065F46');
  computed.studentResults.forEach((r: any, idx: number) => {
    wsMerit.addRow([
      idx + 1,
      r.student.admission_number || r.student.admission_no || '',
      `${r.student.first_name || ''} ${r.student.last_name || ''}`.trim(),
      r.formName,
      r.streamName,
      r.student.gender || '—',
      r.mean.totalPoints,
      r.mean.meanGrade,
      Number(r.avg.toFixed(1)),
    ]);
  });

  // 4. CBC & Pathways
  const wsCbc = wb.addWorksheet('4. CBC Assessments & Pathways');
  wsCbc.columns = [{ width: 24 }, { width: 24 }, { width: 16 }, { width: 14 }, { width: 12 }, { width: 24 }, { width: 28 }];
  addBanner(wsCbc, 'CBC SENIOR SCHOOL & JSS ASSESSMENTS REGISTER', `${payload.cbcAssessments.length} Assessments · ${payload.cbcStudentSubjects.length} Enrollments`, 7, 'FFE0F2FE');
  styleHeaderRow(wsCbc.addRow(['Student', 'Subject', 'Type', 'Rubric Level', 'Raw Score', 'Strand / Task', 'Teacher Note']), 'FF0E7490');
  payload.cbcAssessments.forEach((a: any) => {
    const stu = payload.students.find((s) => s.id === a.student_id);
    const sub = payload.subjects.find((s) => s.id === a.subject_id);
    wsCbc.addRow([
      stu ? `${stu.first_name} ${stu.last_name}` : `Student #${a.student_id}`,
      sub?.subject_name || `Subject #${a.subject_id}`,
      a.assessment_type || 'Summative',
      a.rubric_level || '—',
      a.raw_score ?? '—',
      a.strand_name || a.task_name || '—',
      a.notes || '',
    ]);
  });

  // 5. Fees & M-Pesa
  const wsFees = wb.addWorksheet('5. Fees & M-Pesa Ledger');
  wsFees.columns = [{ width: 14 }, { width: 24 }, { width: 14 }, { width: 16 }, { width: 16 }, { width: 20 }];
  addBanner(wsFees, 'FEE COLLECTIONS & RECEIPT REGISTER', `${payload.feePayments.length} Receipts`, 6, 'FFD1FAE5');
  styleHeaderRow(wsFees.addRow(['Date', 'Student', 'Amount (KES)', 'Method', 'Reference / M-Pesa', 'Receipt No']), 'FF047857');
  payload.feePayments.slice(0, 500).forEach((p: any) => {
    const stu = payload.students.find((s) => s.id === p.student_id);
    wsFees.addRow([
      p.payment_date || '—',
      stu ? `${stu.first_name} ${stu.last_name}` : `Student #${p.student_id}`,
      Number(p.amount || 0),
      p.payment_method || 'Cash',
      p.mpesa_receipt || p.mpesa_code || p.reference_number || p.reference_no || '—',
      p.receipt_number || '—',
    ]);
  });

  // 6. Income, Expenses, Payroll & Assets
  const wsFin = wb.addWorksheet('6. Finance, Payroll & Assets');
  wsFin.columns = [{ width: 22 }, { width: 28 }, { width: 18 }, { width: 16 }, { width: 28 }];
  addBanner(wsFin, 'CONSOLIDATED PAYROLL, ASSETS, STORES, INCOME & EXPENDITURE', 'Live Finance & Resource Register', 5, 'FFFEF3C7');
  styleHeaderRow(wsFin.addRow(['Category', 'Item / Description', 'Amount / Value (KES)', 'Status / Qty', 'Metadata']), 'FF92400E');
  payload.incomes.forEach((inc: any) =>
    wsFin.addRow(['Other Income', inc.income_name || inc.category || 'Income', Number(inc.amount || 0), inc.income_date || '', inc.notes || ''])
  );
  payload.expenses.forEach((exp: any) =>
    wsFin.addRow(['Expense', exp.title || exp.description || 'Expense', Number(exp.amount || 0), exp.status || 'approved', exp.reference_number || exp.expense_date || ''])
  );
  payload.payroll.forEach((pr: any) =>
    wsFin.addRow(['Payroll', `${pr.staff_name} (${pr.pay_period})`, Number(pr.net_pay || 0), `Gross ${Number(pr.gross_pay || 0).toLocaleString()} · ${pr.status}`, `PAYE ${pr.paye} · NHIF ${pr.nhif} · NSSF ${pr.nssf}`])
  );
  payload.assets.forEach((a: any) =>
    wsFin.addRow(['Fixed Asset', `${a.asset_name} (${a.asset_code})`, Number(a.current_value || a.purchase_price || 0) * Number(a.quantity || 1), `Qty ${a.quantity} · ${a.condition}`, `Location: ${a.location} · Supplier: ${a.supplier || '—'}`])
  );
  payload.storeItems.forEach((si: any) =>
    wsFin.addRow(['Store Inventory', si.item_name, Number(si.unit_price || 0) * Number(si.quantity || 0), `${si.quantity} ${si.unit || ''}`, `Location: ${si.location} · Reorder <= ${si.reorder_level}`])
  );
  payload.supplierInvoices.forEach((inv: any) =>
    wsFin.addRow(['Supplier Payable', inv.invoice_number, Number(inv.balance || inv.total_amount || 0), inv.status || 'Pending', `Due ${inv.due_date || '—'} · Total ${Number(inv.total_amount || 0).toLocaleString()}`])
  );

  // 7. Full Database Table Registry
  const wsReg = wb.addWorksheet('7. All DB Tables Registry');
  wsReg.columns = [{ width: 34 }, { width: 26 }, { width: 12 }, { width: 55 }];
  addBanner(wsReg, 'COMPLETE SUPABASE TABLE REGISTRY CONNECTED TO REPORT', `${payload.meta.totalTablesQueried} APSIMS Tables Inspected`, 4, 'FFF1F5F9');
  styleHeaderRow(wsReg.addRow(['Table Name', 'Functional Domain', 'Row Count', 'Schema Columns']), 'FF334155');
  payload.tableRegistry.forEach((t) => {
    wsReg.addRow([t.table, t.domain, t.count, t.columns.slice(0, 12).join(', ')]);
  });

  const buffer = await wb.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `Principal_Ultra_Report_${new Date().toISOString().slice(0, 10)}.xlsx`;
  a.click();
  URL.revokeObjectURL(a.href);
}
