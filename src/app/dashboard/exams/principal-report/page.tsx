'use client';
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import toast, { Toaster } from 'react-hot-toast';
import {
  Chart as ChartJS, CategoryScale, LinearScale, RadialLinearScale, BarElement, LineElement,
  PointElement, ArcElement, Title, Tooltip, Legend, Filler
} from 'chart.js';
import {
  FiRefreshCw, FiDownload, FiPrinter, FiEye, FiEyeOff, FiShield,
  FiSliders, FiDatabase, FiUsers, FiAward, FiTrendingUp, FiDollarSign,
  FiSmartphone, FiPackage, FiBook, FiAlertTriangle, FiLayers, FiBarChart2, FiLock, FiCheckCircle
} from 'react-icons/fi';
import {
  processStudentAllMarks, computeKNECMeanGrade, getSubjectGrade, vsNational, GRADE_ORDER
} from '@/lib/knec-grading';
import {
  PrincipalReportPayload, fmtKES, fmtCompactKES
} from '@/components/exams/principal-report/types';
import { fetchClientPrincipalFallback } from '@/components/exams/principal-report/fetchClientFallback';
import { exportPrincipalMasterExcel } from '@/components/exams/principal-report/ExcelWorkbookExport';
import { AcademicAndCbcPairs } from '@/components/exams/principal-report/ChartsAndPairsA';
import { FinanceAndOpsPairs } from '@/components/exams/principal-report/FinanceAndOpsPairs';
import { TeacherAndComparativeWorkbench } from '@/components/exams/principal-report/TeacherAndComparativeWorkbench';
import {
  AllDatabaseTablesExplorer,
  TableInspectorModal,
  StudentDossierModal,
  SubjectDetailModal,
  GovernanceActionModal,
} from '@/components/exams/principal-report/DatabaseExplorerAndModals';

ChartJS.register(CategoryScale, LinearScale, RadialLinearScale, BarElement, LineElement, PointElement, ArcElement, Title, Tooltip, Legend, Filler);

type LensKey = 'master' | 'teachers' | 'academics' | 'fees' | 'finance' | 'hr' | 'ops' | 'database';

export default function PrincipalReportPage() {
  const [payload, setPayload] = useState<PrincipalReportPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Filters
  const [selTerm, setSelTerm] = useState<string>('ALL');
  const [selForm, setSelForm] = useState<string>('');
  const [selStream, setSelStream] = useState<string>('');
  const [selExamType, setSelExamType] = useState<string>('ALL');
  const [activeLens, setActiveLens] = useState<LensKey>('master');

  // Toggles
  const [showKpis, setShowKpis] = useState(true);
  const [showCharts, setShowCharts] = useState(true);
  const [exporting, setExporting] = useState(false);

  // Modals
  const [inspectTableName, setInspectTableName] = useState<string | null>(null);
  const [selectedStudent, setSelectedStudent] = useState<any | null>(null);
  const [selectedSubject, setSelectedSubject] = useState<any | null>(null);
  const [governanceTab, setGovernanceTab] = useState<'locks' | 'targets' | 'intervention' | null>(null);

  const loadAll = useCallback(async (isManual = false) => {
    if (isManual) setRefreshing(true);
    else setLoading(true);
    try {
      const res = await fetch('/api/exams/principal-report', { credentials: 'include', cache: 'no-store' });
      let data: PrincipalReportPayload;
      if (res.ok) {
        data = await res.json();
      } else {
        data = await fetchClientPrincipalFallback();
      }
      setPayload(data);

      // Smart initial term: choose ALL if current term has fewer marks, else default to current term
      setSelTerm((prev) => {
        if (prev && (prev === 'ALL' || data.terms.some((t) => String(t.id) === prev))) return prev;
        const cur = data.terms.find((t) => t.is_current) || data.terms[0];
        return cur ? String(cur.id) : 'ALL';
      });
    } catch (err: any) {
      toast.error(err?.message || 'Failed to load database report');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadAll(false);
  }, [loadAll]);

  const handleAction = useCallback(async (actionPayload: any) => {
    try {
      const res = await fetch('/api/exams/principal-report', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(actionPayload),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(json?.error || `Action requires Admin/Principal session (${res.status})`);
        return;
      }
      toast.success('Updated & synced to database');
      await loadAll(true);
    } catch (err: any) {
      toast.error(err?.message || 'Failed to execute action');
    }
  }, [loadAll]);

  // Distinct Exam Types from DB
  const examTypeOptions = useMemo(() => {
    if (!payload) return [];
    const set = new Set<string>();
    payload.examTypes.forEach((et) => et.exam_name && set.add(et.exam_name));
    payload.examMarks.forEach((m) => m.exam_type && set.add(m.exam_type));
    return Array.from(set);
  }, [payload]);

  // Full Computed Analytics across Academics, CBC, Fees, Payroll, Assets, Stores & Operations
  const computed = useMemo(() => {
    if (!payload) return null;

    const {
      students, subjects, examMarks, gradingSystem, forms, streams, teachers, subjectTeachers,
      feePayments, feeStructures, remedialPayments, feeWaivers, bursaries,
      incomes, incomeRecords, expenses, payroll, assets, storeItems, storeIssuances, purchaseOrders, supplierInvoices, libraryBooks,
    } = payload;

    const studentMap = new Map<number, any>(students.map((s) => [s.id, s]));
    const formMap = new Map<number, any>(forms.map((f) => [f.id, f]));
    const streamMap = new Map<number, any>(streams.map((st) => [st.id, st]));
    const teacherMap = new Map<number, any>(teachers.map((t) => [t.id, t]));

    const filteredStudents = students.filter((s) => {
      if (selForm && String(s.form_id) !== selForm) return false;
      if (selStream && String(s.stream_id) !== selStream) return false;
      return true;
    });

    const allowedStudentIds = new Set(filteredStudents.map((s) => s.id));

    const filteredMarks = examMarks.filter((m) => {
      if (selTerm !== 'ALL' && String(m.term_id) !== selTerm) return false;
      if (selExamType !== 'ALL' && m.exam_type !== selExamType) return false;
      if (!allowedStudentIds.has(m.student_id)) return false;
      return true;
    });

    // Fee map per student (all-time and filtered)
    const feeAllByStudent = new Map<number, number>();
    feePayments.forEach((fp) => {
      feeAllByStudent.set(fp.student_id, (feeAllByStudent.get(fp.student_id) || 0) + Number(fp.amount || 0));
    });

    // Student ranking (weighted KNEC Best-7)
    const studentResults = filteredStudents
      .map((student) => {
        const sm = filteredMarks.filter((m) => m.student_id === student.id);
        if (!sm.length) return null;
        const processed = processStudentAllMarks(sm, subjects, gradingSystem);
        const mean = computeKNECMeanGrade(processed);
        const avg = processed.reduce((a, r) => a + r.score, 0) / (processed.length || 1);
        return {
          student,
          processed,
          mean,
          avg,
          formName: formMap.get(student.form_id)?.form_name || '—',
          streamName: streamMap.get(student.stream_id)?.stream_name || '—',
          feePaid: feeAllByStudent.get(student.id) || 0,
        };
      })
      .filter(Boolean)
      .sort((a: any, b: any) => {
        const ai = GRADE_ORDER.indexOf(a.mean.meanGrade);
        const bi = GRADE_ORDER.indexOf(b.mean.meanGrade);
        return ai - bi || b.mean.totalPoints - a.mean.totalPoints || b.avg - a.avg;
      }) as any[];

    const allScores = filteredMarks.map((m) => Number(m.score || 0));
    const schoolAvg = allScores.length ? allScores.reduce((a, b) => a + b, 0) / allScores.length : 0;
    const meanGrade = getSubjectGrade(schoolAvg, gradingSystem).grade;
    const passCount = allScores.filter((s) => s >= 50).length;
    const passRate = allScores.length ? (passCount / allScores.length) * 100 : 0;
    const aCount = allScores.filter((s) => s >= 75).length;
    const eCount = allScores.filter((s) => s < 25).length;

    const gradeDist: Record<string, number> = {};
    GRADE_ORDER.forEach((g) => { gradeDist[g] = 0; });
    studentResults.forEach((r) => {
      if (r.mean.meanGrade) gradeDist[r.mean.meanGrade] = (gradeDist[r.mean.meanGrade] || 0) + 1;
    });

    // Subject analysis
    const subjectStats = subjects
      .map((sub) => {
        const sm = filteredMarks.filter((m) => m.subject_id === sub.id);
        if (!sm.length) return null;
        const scores = sm.map((m) => Number(m.score || 0));
        const avg = scores.reduce((a, b) => a + b, 0) / scores.length;
        const pass = scores.filter((s) => s >= 50).length;
        const link = subjectTeachers.find((st) => st.subject_id === sub.id && (!selForm || !st.form_id || String(st.form_id) === selForm));
        const teacherObj = link ? teacherMap.get(link.teacher_id) : null;
        return {
          ...sub,
          avg,
          passRate: (pass / scores.length) * 100,
          count: scores.length,
          national: vsNational(sub.subject_name, avg),
          grade: getSubjectGrade(avg, gradingSystem),
          teacherName: teacherObj ? `${teacherObj.first_name} ${teacherObj.last_name}` : (sm[0]?.entered_by_name || ''),
        };
      })
      .filter(Boolean)
      .sort((a: any, b: any) => b.avg - a.avg) as any[];

    const atRisk = studentResults.filter((r) => r.avg < 45 || GRADE_ORDER.indexOf(r.mean.meanGrade) >= 8);

    // Form stats
    const formStats = forms
      .map((form) => {
        const fs = filteredStudents.filter((s) => s.form_id === form.id);
        const fm = filteredMarks.filter((m) => fs.some((s) => s.id === m.student_id));
        if (!fm.length) return null;
        const scores = fm.map((m) => Number(m.score || 0));
        const avg = scores.reduce((a, b) => a + b, 0) / scores.length;
        const pass = scores.filter((s) => s >= 50).length;
        return { form, avg, passRate: (pass / scores.length) * 100, count: fs.length, grade: getSubjectGrade(avg, gradingSystem) };
      })
      .filter(Boolean) as any[];

    // Stream stats
    const streamStats = streams
      .map((stream) => {
        const ss = filteredStudents.filter((s) => s.stream_id === stream.id);
        const sm2 = filteredMarks.filter((m) => ss.some((s) => s.id === m.student_id));
        if (!sm2.length) return null;
        const scores = sm2.map((m) => Number(m.score || 0));
        const avg = scores.reduce((a, b) => a + b, 0) / scores.length;
        const pass = scores.filter((s) => s >= 50).length;
        return { stream, avg, passRate: (pass / scores.length) * 100, count: ss.length };
      })
      .filter(Boolean)
      .sort((a: any, b: any) => b.avg - a.avg) as any[];

    // Gender split
    const calcGender = (isFem: boolean) => {
      const gs = filteredStudents.filter((s) => (isFem ? /f/i.test(String(s.gender || '')) : !/f/i.test(String(s.gender || ''))));
      const gm = filteredMarks.filter((m) => gs.some((s) => s.id === m.student_id));
      const sc = gm.map((m) => Number(m.score || 0));
      const avg = sc.length ? sc.reduce((a, b) => a + b, 0) / sc.length : 0;
      const passRate = sc.length ? (sc.filter((v) => v >= 50).length / sc.length) * 100 : 0;
      return { students: gs.length, avg, passRate };
    };
    const genderStats = { M: calcGender(false), F: calcGender(true) };

    // Finance Calculations
    const filteredFeePayments = feePayments.filter((p) => {
      if (selTerm !== 'ALL' && p.term_id && String(p.term_id) !== selTerm) return false;
      if ((selForm || selStream) && !allowedStudentIds.has(p.student_id)) return false;
      return true;
    });

    const totalFees = filteredFeePayments.reduce((s, p) => s + Number(p.amount || 0), 0);
    const allTimeFees = feePayments.reduce((s, p) => s + Number(p.amount || 0), 0);
    const totalRemedial = remedialPayments.reduce((s, p) => s + Number(p.amount || 0), 0);
    const otherIncome =
      incomes.reduce((s, i) => s + Number(i.amount || 0), 0) +
      incomeRecords.reduce((s, i) => s + Number(i.amount || 0), 0);
    const totalExpenses = expenses.reduce((s, e) => s + Number(e.amount || 0), 0);
    const waiversTotal = feeWaivers.reduce((s, w) => s + Number(w.amount || 0), 0);
    const bursariesTotal = bursaries.reduce((s, b) => s + Number(b.disbursed_amount || b.approved_amount || b.amount || 0), 0);

    // Expected fee benchmark across configured structures
    const feePerFormTerm = new Map<string, number>();
    feeStructures.forEach((fs) => {
      const k = `${fs.form_id}-${fs.term_id}`;
      feePerFormTerm.set(k, (feePerFormTerm.get(k) || 0) + Number(fs.amount || 0));
    });
    let expectedTermTarget = 0;
    filteredStudents.forEach((stu) => {
      feePerFormTerm.forEach((amt, key) => {
        const [fId, tId] = key.split('-');
        if (String(stu.form_id) === fId && (selTerm === 'ALL' || tId === selTerm)) {
          expectedTermTarget += amt;
        }
      });
    });

    // Payroll Totals
    const payrollTotals = {
      gross: payroll.reduce((s, p) => s + Number(p.gross_pay || 0), 0),
      deductions: payroll.reduce((s, p) => s + Number(p.total_deductions || 0), 0),
      net: payroll.reduce((s, p) => s + Number(p.net_pay || 0), 0),
    };

    // Assets & Library Totals
    const assetTotals = {
      purchaseValue: assets.reduce((s, a) => s + Number(a.purchase_price || 0) * Number(a.quantity || 1), 0),
      currentValue: assets.reduce((s, a) => s + Number(a.current_value || a.purchase_price || 0) * Number(a.quantity || 1), 0),
      libraryCopies: libraryBooks.reduce((s, b) => s + Number(b.total_copies || 0), 0),
    };

    // Stores & Procurement Totals
    const storeTotals = {
      stockValue: storeItems.reduce((s, si) => s + Number(si.quantity || 0) * Number(si.unit_price || 0), 0),
      issuedValue: storeIssuances.reduce((s, iss) => s + Number(iss.total_value || 0), 0),
      lpoTotal: purchaseOrders.reduce((s, po) => s + Number(po.grand_total || po.total_amount || 0), 0),
      supplierDebt: supplierInvoices.reduce((s, inv) => s + Number(inv.balance || 0), 0),
    };

    const totalInflowsAllTime = allTimeFees + totalRemedial + otherIncome;
    const netOperating = totalFees + totalRemedial + otherIncome - totalExpenses - payrollTotals.gross;
    const netAllTimePosition = totalInflowsAllTime - totalExpenses - payrollTotals.gross - storeTotals.supplierDebt;

    // CBC Quick Stat
    const cbcPassCount = payload.cbcAssessments.filter((a) => ['EE', 'ME'].includes(String(a.rubric_level || '').toUpperCase())).length;
    const cbcMasteryPct = payload.cbcAssessments.length ? (cbcPassCount / payload.cbcAssessments.length) * 100 : 0;

    return {
      studentMap,
      filteredStudents,
      filteredMarks,
      studentResults,
      schoolAvg,
      meanGrade,
      passRate,
      passCount,
      aCount,
      eCount,
      gradeDist,
      subjectStats,
      atRisk,
      formStats,
      streamStats,
      genderStats,
      totalStudents: filteredStudents.length,
      totalEntries: filteredMarks.length,
      filteredFeePayments,
      fin: {
        totalFees,
        allTimeFees,
        totalRemedial,
        otherIncome,
        totalExpenses,
        waiversTotal,
        bursariesTotal,
        expectedTermTarget,
        netOperating,
        totalInflowsAllTime,
        netAllTimePosition,
      },
      payrollTotals,
      assetTotals,
      storeTotals,
      cbcMasteryPct,
    };
  }, [payload, selTerm, selForm, selStream, selExamType]);

  const termLabel = selTerm === 'ALL'
    ? 'All Terms Combined'
    : (payload?.terms.find((t) => String(t.id) === selTerm)?.term_name || `Term ${selTerm}`);
  const formLabel = selForm
    ? (payload?.forms.find((f) => String(f.id) === selForm)?.form_name || 'Selected Form')
    : 'All Forms & Grades';
  const examLabel = selExamType === 'ALL' ? 'All Weighted Series' : selExamType;

  const handleExportExcel = async () => {
    if (!payload || !computed) return;
    setExporting(true);
    try {
      await exportPrincipalMasterExcel({ payload, computed, termLabel, formLabel, examLabel });
      toast.success('Master Executive Excel Workbook downloaded!');
    } catch (err: any) {
      toast.error(err?.message || 'Excel export failed');
    } finally {
      setExporting(false);
    }
  };

  if (loading || !payload || !computed) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-8 gap-3">
        <div className="animate-spin w-10 h-10 border-4 border-indigo-600 border-t-transparent rounded-full" />
        <div className="text-sm font-black text-slate-800">Compiling Executive Principal Dossier...</div>
        <div className="text-xs text-slate-500">Connecting Academics, CBC, Fees, M-Pesa, Payroll, Assets, Stores & Financial Statements</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/30 to-indigo-50/20 p-3 sm:p-5 space-y-4">
      <Toaster position="top-right" />
      <style>{`
        @media print {
          .no-print { display: none !important; }
          body { background: #ffffff !important; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
        }
      `}</style>

      {/* ════════════════════════════════════════════════════════════════════════
          1. BRIGHT EXECUTIVE HEADER & INSTITUTIONAL COMMAND BAR
      ════════════════════════════════════════════════════════════════════════ */}
      <div className="bg-gradient-to-r from-white via-indigo-50/70 to-sky-50/80 border border-slate-200 rounded-2xl p-4 sm:p-5 shadow-2xs space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-indigo-600 to-blue-700 text-white flex items-center justify-center shadow-md shrink-0 text-xl font-black">
              🏛️
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-full bg-indigo-100 text-indigo-800 border border-indigo-200 text-[10px] font-black uppercase tracking-wider">
                  Ministry of Education · APSIMS Executive Suite
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200 text-[10px] font-black">
                  ● {payload.meta.populatedTablesCount} Live Tables · {payload.meta.totalRecordsCount.toLocaleString()} Records
                </span>
                <span className="text-[10px] text-slate-500 font-semibold">
                  Principal: <strong>{payload.school?.principal_name || payload.financeSchool?.principal_name || 'Office of the Principal'}</strong>
                </span>
              </div>
              <h1 className="text-lg sm:text-xl font-black text-slate-900 mt-1">
                {payload.school?.school_name || 'PRINCIPAL\'S COMPLETE INSTITUTIONAL & ACADEMIC REPORT'}
              </h1>
              <p className="text-xs text-slate-500 font-medium">
                {payload.school?.motto ? `"${payload.school.motto}" · ` : ''}
                {payload.school?.county || 'Bomet'} County ({payload.school?.sub_county || 'Central'}) · Reg: {payload.school?.registration_number || '—'} · TSC: {payload.school?.tsc_code || '—'} · KNEC: {payload.school?.knec_code || '—'}
              </p>
            </div>
          </div>

          {/* Primary Action Buttons */}
          <div className="flex flex-wrap items-center gap-2 no-print">
            <button
              onClick={() => loadAll(true)}
              disabled={refreshing}
              className="px-3 py-2 text-xs font-bold bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 rounded-xl shadow-2xs flex items-center gap-1.5"
            >
              <FiRefreshCw size={13} className={refreshing ? 'animate-spin text-indigo-600' : 'text-indigo-600'} />
              <span>Sync DB</span>
            </button>

            <button
              onClick={() => setGovernanceTab('locks')}
              className="px-3 py-2 text-xs font-bold bg-white hover:bg-purple-50 text-purple-800 border border-purple-200 rounded-xl shadow-2xs flex items-center gap-1.5"
            >
              <FiLock size={13} />
              <span>Locks &amp; Targets</span>
            </button>

            <button
              onClick={handleExportExcel}
              disabled={exporting}
              className="px-3.5 py-2 text-xs font-bold bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white rounded-xl shadow-sm flex items-center gap-1.5 disabled:opacity-50"
            >
              <FiDownload size={13} />
              <span>{exporting ? 'Building Workbook...' : 'Export Excel (7 Sheets)'}</span>
            </button>

            <button
              onClick={() => window.print()}
              className="px-3.5 py-2 text-xs font-bold bg-gradient-to-r from-blue-600 to-indigo-700 hover:from-blue-700 hover:to-indigo-800 text-white rounded-xl shadow-sm flex items-center gap-1.5"
            >
              <FiPrinter size={13} />
              <span>Print Official Dossier</span>
            </button>
          </div>
        </div>

        {/* Interactive Filter Controls + Toggle Switches */}
        <div className="pt-3 border-t border-slate-200/80 grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-2.5 no-print">
          <div>
            <label className="text-[10px] font-black uppercase text-slate-500 block mb-1">Academic Term</label>
            <select
              value={selTerm}
              onChange={(e) => setSelTerm(e.target.value)}
              className="w-full px-2.5 py-1.5 text-xs font-bold bg-white border border-slate-200 rounded-xl text-slate-800"
            >
              <option value="ALL">All Terms Combined (2026)</option>
              {payload.terms.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.term_name} {t.year} {t.is_current ? '(Current)' : ''}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-[10px] font-black uppercase text-slate-500 block mb-1">Form / Grade Level</label>
            <select
              value={selForm}
              onChange={(e) => setSelForm(e.target.value)}
              className="w-full px-2.5 py-1.5 text-xs font-bold bg-white border border-slate-200 rounded-xl text-slate-800"
            >
              <option value="">All Forms &amp; Grades ({payload.students.length})</option>
              {payload.forms.map((f) => {
                const cnt = payload.students.filter((s) => s.form_id === f.id).length;
                return (
                  <option key={f.id} value={f.id}>
                    {f.form_name} ({cnt}) · {f.education_system}
                  </option>
                );
              })}
            </select>
          </div>

          <div>
            <label className="text-[10px] font-black uppercase text-slate-500 block mb-1">Stream Filter</label>
            <select
              value={selStream}
              onChange={(e) => setSelStream(e.target.value)}
              className="w-full px-2.5 py-1.5 text-xs font-bold bg-white border border-slate-200 rounded-xl text-slate-800"
            >
              <option value="">All Streams</option>
              {payload.streams.map((st) => (
                <option key={st.id} value={st.id}>{st.stream_name}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-[10px] font-black uppercase text-slate-500 block mb-1">Exam Series</label>
            <select
              value={selExamType}
              onChange={(e) => setSelExamType(e.target.value)}
              className="w-full px-2.5 py-1.5 text-xs font-bold bg-white border border-slate-200 rounded-xl text-slate-800"
            >
              <option value="ALL">All Weighted Series</option>
              {examTypeOptions.map((ex) => (
                <option key={ex} value={ex}>{ex}</option>
              ))}
            </select>
          </div>

          <div className="flex items-end">
            <button
              onClick={() => setShowKpis((v) => !v)}
              className={`w-full py-1.5 px-3 text-xs font-bold rounded-xl border flex items-center justify-center gap-1.5 ${
                showKpis ? 'bg-indigo-100 text-indigo-900 border-indigo-200' : 'bg-white text-slate-600 border-slate-200'
              }`}
            >
              {showKpis ? <FiEye size={12} /> : <FiEyeOff size={12} />}
              <span>KPI HUD: {showKpis ? 'ON' : 'OFF'}</span>
            </button>
          </div>

          <div className="flex items-end">
            <button
              onClick={() => setShowCharts((v) => !v)}
              className={`w-full py-1.5 px-3 text-xs font-bold rounded-xl border flex items-center justify-center gap-1.5 ${
                showCharts ? 'bg-sky-100 text-sky-900 border-sky-200' : 'bg-white text-slate-600 border-slate-200'
              }`}
            >
              <FiBarChart2 size={12} />
              <span>Charts: {showCharts ? 'ON' : 'OFF'}</span>
            </button>
          </div>
        </div>

        {/* Lens Switcher Pills */}
        <div className="flex flex-wrap items-center gap-1.5 pt-1 no-print">
          {[
            { k: 'master', l: 'Full Master Dossier (All Sections)', badge: `${payload.meta.populatedTablesCount} DB` },
            { k: 'teachers', l: 'Teacher, Linear & Stream Analytics', badge: `${payload.teachers.length} Staff` },
            { k: 'academics', l: 'Exams, Merit, CBC & JSS', badge: `${computed.totalEntries + payload.cbcAssessments.length}` },
            { k: 'fees', l: 'Fees & M-Pesa Telemetry', badge: `${payload.feePayments.length} + ${payload.mpesaSummary.totalCount}` },
            { k: 'finance', l: 'Income, Expenses, Banks & P&L', badge: fmtCompactKES(computed.fin.netAllTimePosition) },
            { k: 'hr', l: 'Payroll, Staff, Assets & Stores', badge: `${payload.teachers.length + payload.assets.length + payload.storeItems.length}` },
            { k: 'ops', l: 'Schemes, Welfare & Audit', badge: `${payload.topics.length + payload.auditLog.length}` },
            { k: 'database', l: 'All Database Tables Explorer', badge: `${payload.tableRegistry.length}` },
          ].map((pill) => (
            <button
              key={pill.k}
              onClick={() => setActiveLens(pill.k as LensKey)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all flex items-center gap-1.5 ${
                activeLens === pill.k
                  ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-indigo-50/50'
              }`}
            >
              <span>{pill.l}</span>
              <span className={`text-[9px] px-1.5 py-0.5 rounded-full font-black ${
                activeLens === pill.k ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
              }`}>
                {pill.badge}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* ════════════════════════════════════════════════════════════════════════
          2. 12-CARD PASTEL EXECUTIVE KPI HUD RIBBON
      ════════════════════════════════════════════════════════════════════════ */}
      {showKpis && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          {[
            {
              title: 'Student Roll', value: computed.totalStudents,
              sub: `${computed.genderStats.M.students}M · ${computed.genderStats.F.students}F · ${payload.admissions.length} App`,
              bg: 'from-indigo-50/90 via-blue-50/40 to-white border-indigo-200/80 text-indigo-900', icon: <FiUsers className="text-indigo-600" />,
            },
            {
              title: '8-4-4 Mean', value: `${computed.schoolAvg.toFixed(1)}% (${computed.meanGrade})`,
              sub: `${computed.totalEntries} marks · Pass ${computed.passRate.toFixed(0)}%`,
              bg: 'from-sky-50/90 via-blue-50/40 to-white border-sky-200/80 text-sky-900', icon: <FiAward className="text-sky-600" />,
            },
            {
              title: 'CBC Mastery', value: `${computed.cbcMasteryPct.toFixed(0)}% EE/ME`,
              sub: `${payload.cbcAssessments.length} scores · ${payload.cbcStudentSubjects.length} reg`,
              bg: 'from-cyan-50/90 via-teal-50/40 to-white border-cyan-200/80 text-cyan-900', icon: <FiLayers className="text-cyan-600" />,
            },
            {
              title: 'Fee Collections', value: fmtCompactKES(computed.fin.allTimeFees),
              sub: `Scope: ${fmtCompactKES(computed.fin.totalFees)} · Rem ${fmtCompactKES(computed.fin.totalRemedial)}`,
              bg: 'from-emerald-50/90 via-green-50/40 to-white border-emerald-200/80 text-emerald-900', icon: <FiDollarSign className="text-emerald-600" />,
            },
            {
              title: 'M-Pesa Confirmed', value: fmtCompactKES(payload.mpesaSummary.completedAmount),
              sub: `${payload.mpesaSummary.completedCount.toLocaleString()} paid / ${payload.mpesaSummary.totalCount.toLocaleString()} total (${fmtCompactKES(payload.mpesaSummary.totalAmount)})`,
              bg: 'from-green-50/90 via-emerald-50/40 to-white border-green-200/80 text-green-900', icon: <FiSmartphone className="text-green-600" />,
            },
            {
              title: 'Income & Surplus', value: fmtCompactKES(computed.fin.netAllTimePosition),
              sub: `Inc ${fmtCompactKES(computed.fin.otherIncome)} · Exp ${fmtCompactKES(computed.fin.totalExpenses)}`,
              bg: 'from-blue-50/90 via-indigo-50/40 to-white border-blue-200/80 text-blue-900', icon: <FiTrendingUp className="text-blue-600" />,
            },
            {
              title: 'Staff Payroll', value: fmtCompactKES(computed.payrollTotals.gross),
              sub: `Net ${fmtCompactKES(computed.payrollTotals.net)} · ${payload.teachers.length}+${payload.supportTeachers.length} staff`,
              bg: 'from-violet-50/90 via-purple-50/40 to-white border-violet-200/80 text-violet-900', icon: <FiCheckCircle className="text-violet-600" />,
            },
            {
              title: 'Assets & Library', value: fmtCompactKES(computed.assetTotals.currentValue),
              sub: `${payload.assets.length} asset rows · ${computed.assetTotals.libraryCopies} books`,
              bg: 'from-amber-50/90 via-yellow-50/40 to-white border-amber-200/80 text-amber-900', icon: <FiPackage className="text-amber-600" />,
            },
            {
              title: 'Store & LPO Debt', value: fmtCompactKES(computed.storeTotals.stockValue),
              sub: `LPO ${fmtCompactKES(computed.storeTotals.lpoTotal)} · Unpaid ${fmtCompactKES(computed.storeTotals.supplierDebt)}`,
              bg: 'from-orange-50/90 via-amber-50/40 to-white border-orange-200/80 text-orange-900', icon: <FiBook className="text-orange-600" />,
            },
            {
              title: 'Budget & Banks', value: `${payload.bankAccounts.length} Bank A/Cs`,
              sub: `${payload.budgetHeads.length} vote heads · eTIMS ${payload.etimsConfig?.vscu_status || 'Active'}`,
              bg: 'from-slate-50/90 via-indigo-50/40 to-white border-slate-200/80 text-slate-900', icon: <FiShield className="text-slate-600" />,
            },
            {
              title: 'Schemes & Topics', value: `${payload.topics.length} Topics`,
              sub: `${payload.schemesOfWork.length} schemes · ${payload.schemeLessons.length} lessons`,
              bg: 'from-teal-50/90 via-cyan-50/40 to-white border-teal-200/80 text-teal-900', icon: <FiSliders className="text-teal-600" />,
            },
            {
              title: 'Welfare & Audit', value: `${payload.disciplineRecords.length + payload.guidanceReferrals.length + payload.clinicVisits.length} Alerts`,
              sub: `${payload.leaveOuts.length} leave-outs · ${payload.auditLogTotal ?? payload.auditLog.length} logs`,
              bg: 'from-rose-50/90 via-pink-50/40 to-white border-rose-200/80 text-rose-900', icon: <FiAlertTriangle className="text-rose-600" />,
            },
          ].map((c) => (
            <div key={c.title} className={`bg-gradient-to-br ${c.bg} border rounded-2xl p-3 shadow-2xs`}>
              <div className="flex items-center justify-between mb-1">
                <span className="text-[10px] font-black uppercase tracking-wider opacity-75">{c.title}</span>
                <span className="text-sm">{c.icon}</span>
              </div>
              <div className="text-sm sm:text-base font-black tabular-nums leading-tight">{c.value}</div>
              <div className="text-[10px] font-medium opacity-75 mt-1 truncate">{c.sub}</div>
            </div>
          ))}
        </div>
      )}

      {/* ════════════════════════════════════════════════════════════════════════
          3. LENS SECTIONS (SIDE-BY-SIDE MINI REPORTS & GRIDS)
      ════════════════════════════════════════════════════════════════════════ */}
      {(activeLens === 'master' || activeLens === 'academics') && (
        <AcademicAndCbcPairs
          payload={payload}
          computed={computed}
          showCharts={showCharts}
          onSelectStudent={(s) => setSelectedStudent(s)}
          onSelectSubject={(sub) => setSelectedSubject(sub)}
          onOpenGovernanceModal={(t) => setGovernanceTab(t || 'locks')}
          onAction={handleAction}
        />
      )}

      {(activeLens === 'master' || activeLens === 'teachers' || activeLens === 'academics' || activeLens === 'hr') && (
        <TeacherAndComparativeWorkbench
          payload={payload}
          computed={computed}
          filters={{ selTerm, selForm, selStream, selExamType }}
          showCharts={showCharts}
          onInspectTable={(tb) => setInspectTableName(tb)}
        />
      )}

      {(activeLens === 'master' || activeLens === 'fees' || activeLens === 'finance' || activeLens === 'hr' || activeLens === 'ops') && (
        <FinanceAndOpsPairs
          payload={payload}
          computed={computed}
          showCharts={showCharts}
          activeLens={activeLens}
          onAction={handleAction}
          onOpenGovernanceModal={(t) => setGovernanceTab(t || 'locks')}
          onInspectTable={(tb) => setInspectTableName(tb)}
        />
      )}

      {(activeLens === 'master' || activeLens === 'database') && (
        <AllDatabaseTablesExplorer
          registry={payload.tableRegistry}
          mode={payload.meta.mode}
          payload={payload}
          onInspectTable={(tb) => setInspectTableName(tb)}
        />
      )}

      {/* ════════════════════════════════════════════════════════════════════════
          4. OFFICIAL PRINTABLE SIGN-OFF BLOCK
      ════════════════════════════════════════════════════════════════════════ */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-2xs grid grid-cols-1 sm:grid-cols-3 gap-6 text-center">
        {[
          { role: 'Director of Studies / Exams', name: 'Academics Office' },
          { role: 'Senior Bursar / Accounts', name: 'Finance & Payroll Office' },
          { role: 'The Principal', name: payload.school?.principal_name || 'Principal Signature & Stamp' },
        ].map((sig) => (
          <div key={sig.role} className="pt-10 border-t-2 border-slate-800/80">
            <div className="text-xs font-black text-slate-900 uppercase tracking-wider">{sig.role}</div>
            <div className="text-[11px] text-slate-600 mt-1">{sig.name}</div>
            <div className="text-[10px] text-slate-400 mt-1">Sign: _________________ · Date: ___________</div>
          </div>
        ))}
      </div>

      {/* ════════════════════════════════════════════════════════════════════════
          5. EXECUTIVE DRILL-DOWN & ACTION MODALS
      ════════════════════════════════════════════════════════════════════════ */}
      <TableInspectorModal tableName={inspectTableName} payload={payload} onClose={() => setInspectTableName(null)} />
      <StudentDossierModal
        student={selectedStudent}
        payload={payload}
        selTerm={selTerm === 'ALL' ? '' : selTerm}
        onClose={() => setSelectedStudent(null)}
        onAction={handleAction}
      />
      <SubjectDetailModal subjectStat={selectedSubject} payload={payload} onClose={() => setSelectedSubject(null)} />
      <GovernanceActionModal
        openTab={governanceTab}
        payload={payload}
        selTerm={selTerm === 'ALL' ? '' : selTerm}
        onClose={() => setGovernanceTab(null)}
        onAction={handleAction}
      />
    </div>
  );
}
