'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { useTheme } from '@/contexts/ThemeContext';
import AppHub from '@/components/AppHub';
import { useSearchParams } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import Link from 'next/link';
import toast from 'react-hot-toast';
import {
  FiActivity,
  FiBarChart2,
  FiBook,
  FiCpu,
  FiRefreshCw,
  FiShield,
} from 'react-icons/fi';
import {
  HiCreditCard,
  HiUserPlus,
  HiCheckBadge,
  HiDocumentText,
  HiEnvelope,
  HiChartBar,
  HiWallet,
  HiUserGroup,
  HiDocumentCheck,
  HiSquares2X2,
  HiBolt,
  HiArrowRight,
  HiCalendarDays,
  HiSparkles,
} from 'react-icons/hi2';

import DashboardTabs, { TabKey } from './components/DashboardTabs';
import UltraMiddleSection from './components/UltraMiddleSection';
import UltraActivityRow from './components/UltraActivityRow';
import CBCIntelligenceConsole from './components/CBCIntelligenceConsole';
import ExecutiveBottomBar from './components/ExecutiveBottomBar';
import FeeAnalyticsSection from './components/FeeAnalyticsSection';
import FinancePanel from './components/FinancePanel';
import AcademicsPanel from './components/AcademicsPanel';
import StaffPanel from './components/StaffPanel';
import StoresPanel from './components/StoresPanel';
import PortalsPanel from './components/PortalsPanel';
import AIInsightsWidget from './components/AIInsightsWidget';
import TimetablePulseWidget from '@/components/dashboard/TimetablePulseWidget';
import './components/ultra-dashboard.css';

import {
  calcPct,
  COMMAND_HUB_SHORTCUTS,
  fmtKes,
  fmtNum,
  fmtShortKes,
  scoreToCbcRubric,
  scoreToKnecGrade,
  type AlJazeeraHeadline,
  type AuditTrailRow,
  type DashboardSchoolInfo,
  type DateRangeKey,
  type ExamPaperBrief,
  type StudentDefaulterRow,
} from '@/components/dashboard-ultra/dashboard-types';
import { exportExecutiveBoardPackExcel } from '@/components/dashboard-ultra/dashboard-excel-export';
import {
  AlJazeeraLiveTickerRibbon,
  AlJazeeraTelemetryStudio,
  AlphaDashboardCanopyHero,
} from '@/components/dashboard-ultra/AlJazeeraBroadcastDeck';
import { ExecutiveWaveOrbDeck } from '@/components/dashboard-ultra/ExecutiveWaveOrbDeck';
import { WorldLeadingTrendsLab } from '@/components/dashboard-ultra/WorldLeadingTrendsLab';
import { ExecutiveTabbedDatagrid } from '@/components/dashboard-ultra/ExecutiveTabbedDatagrid';

async function safeSelect<T = any>(promise: PromiseLike<{ data: T[] | null; error: any }>): Promise<T[]> {
  try {
    const res = await promise;
    if (res.error) return [];
    return (res.data || []) as T[];
  } catch {
    return [];
  }
}

export default function DashboardPage() {
  const { theme } = useTheme();
  const searchParams = useSearchParams();
  const accessDenied = searchParams.get('access_denied') === '1';

  const [activeTab, setActiveTab] = useState<TabKey>('overview');
  const [dateRange, setDateRange] = useState<DateRangeKey>('term');
  const [customFrom, setCustomFrom] = useState('');
  const [customTo, setCustomTo] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);
  const [showKpis, setShowKpis] = useState(true);
  const [showStudio, setShowStudio] = useState(true);
  const [hubCategory, setHubCategory] = useState<string>('ALL');

  const [userName, setUserName] = useState('Admin');
  const [userRole, setUserRole] = useState('');
  const [liveTime, setLiveTime] = useState('');

  // Core Institutional Datasets
  const [school, setSchool] = useState<DashboardSchoolInfo>({ school_name: 'APSIMS School' });
  const [students, setStudents] = useState<any[]>([]);
  const [forms, setForms] = useState<any[]>([]);
  const [streams, setStreams] = useState<any[]>([]);
  const [staff, setStaff] = useState<any[]>([]);
  const [payments, setPayments] = useState<any[]>([]);
  const [feeStructures, setFeeStructures] = useState<any[]>([]);
  const [income, setIncome] = useState<any[]>([]);
  const [expenses, setExpenses] = useState<any[]>([]);
  const [currentTerm, setCurrentTerm] = useState<any>(null);
  const [subjects, setSubjects] = useState<any[]>([]);
  const [marks, setMarks] = useState<any[]>([]);
  const [attendanceRows, setAttendanceRows] = useState<any[]>([]);
  const [disciplineCount, setDisciplineCount] = useState(0);
  const [openIssues, setOpenIssues] = useState(0);
  const [pendingStoreIssues, setPendingStoreIssues] = useState(0);
  const [examPapers, setExamPapers] = useState<ExamPaperBrief[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditTrailRow[]>([]);
  const [academicTargets, setAcademicTargets] = useState<any>(null);

  // CBC & KJSEA/KPSEA telemetry
  const [cbcSchemesCount, setCbcSchemesCount] = useState(0);
  const [cbcSchemesApproved, setCbcSchemesApproved] = useState(0);
  const [kicdPlansCount, setKicdPlansCount] = useState(0);
  const [kicdPlansApproved, setKicdPlansApproved] = useState(0);
  const [openInterventions, setOpenInterventions] = useState(0);
  const [kpseaMeanScore, setKpseaMeanScore] = useState(0);

  const currentYear = Math.max(2027, new Date().getFullYear());
  const today = new Date().toISOString().split('T')[0];

  useEffect(() => {
    const tick = () =>
      setLiveTime(
        new Date().toLocaleTimeString('en-KE', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        })
      );
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      try {
        const raw = localStorage.getItem('school_user');
        if (raw) {
          const parsed = JSON.parse(raw);
          setUserName(parsed.full_name || parsed.username || 'Admin');
          setUserRole(parsed.role || '');
        }
      } catch {
        // ignore parse errors
      }
    }
  }, []);

  const fetchAll = useCallback(async () => {
    setLoading(true);
    try {
      const fourteenDaysAgo = new Date(Date.now() - 13 * 86400000).toISOString().split('T')[0];
      const yearStart = `${currentYear}-01-01`;

      const [
        schoolRes,
        allStudents,
        formData,
        streamData,
        teacherData,
        payData,
        structData,
        incData,
        expData,
        termRes,
        discRecords,
        discLegacy,
        issueData,
        marksData,
        subjectData,
        cbcSchemesData,
        kicdPlansData,
        interventionData,
        kpseaScoresData,
        settingsData,
        attPrimary,
        attFallback,
        papersData,
        auditData,
        storePendingRes,
      ] = await Promise.all([
        supabase.from('school_details').select('*').limit(1).maybeSingle(),
        safeSelect(supabase.from('school_students').select('id,first_name,last_name,gender,form_id,stream_id,status,admission_date,created_at,admission_no,admission_number,guardian_phone').order('created_at', { ascending: false })),
        safeSelect(supabase.from('school_forms').select('*').order('form_level')),
        safeSelect(supabase.from('school_streams').select('*').order('id')),
        safeSelect(supabase.from('school_teachers').select('id,full_name,first_name,last_name,staff_type,status,subject_id').eq('status', 'Active')),
        safeSelect(supabase.from('school_fee_payments').select('id,student_id,amount,payment_date,payment_method,form_id,term_id').order('payment_date', { ascending: false })),
        safeSelect(supabase.from('school_fee_structures').select('form_id,amount,term_id,year')),
        safeSelect(supabase.from('school_income').select('amount,income_date,source').eq('year', currentYear)),
        safeSelect(supabase.from('school_expenses').select('amount,expense_date,category,status').eq('year', currentYear)),
        supabase.from('school_terms').select('*').eq('is_current', true).maybeSingle(),
        safeSelect(supabase.from('school_discipline_records').select('id,created_at').gte('created_at', yearStart)),
        safeSelect(supabase.from('school_discipline').select('id,created_at').gte('created_at', yearStart)),
        safeSelect(supabase.from('school_issues').select('id,status').eq('status', 'Open')),
        safeSelect(supabase.from('school_exam_marks').select('student_id,subject_id,score,term_id').order('created_at', { ascending: false }).limit(2500)),
        safeSelect(supabase.from('school_subjects').select('id,subject_name')),
        safeSelect(supabase.from('cbc_schemes').select('id,hod_status').limit(250)),
        safeSelect(supabase.from('kicd_lesson_plans').select('id,status').limit(250)),
        safeSelect(supabase.from('cbc_intervention_flags').select('id,status').eq('status', 'open')),
        safeSelect(supabase.from('kpsea_scores').select('id,score').limit(250)),
        safeSelect(supabase.from('school_settings').select('setting_key,setting_value')),
        safeSelect(supabase.from('school_attendance').select('status,attendance_date,student_id').gte('attendance_date', fourteenDaysAgo)),
        safeSelect(supabase.from('school_daily_attendance').select('status,attendance_date,student_id').gte('attendance_date', fourteenDaysAgo)),
        safeSelect(supabase.from('school_exam_papers').select('id,paper_title,subject_id,form_id,total_marks,duration_minutes,status,paper_type,paper_content,created_at').order('created_at', { ascending: false }).limit(80)),
        safeSelect(supabase.from('school_audit_log').select('id,action,module,details,username,user_role,created_at').order('created_at', { ascending: false }).limit(80)),
        supabase.from('school_store_issuances').select('id', { count: 'exact', head: true }).in('status', ['Pending', 'Verified']),
      ]);

      if (schoolRes.data) {
        setSchool({
          school_name: schoolRes.data.school_name || 'APSIMS School',
          motto: schoolRes.data.motto || '',
          registration_number: schoolRes.data.registration_number || '',
          knec_code: schoolRes.data.knec_code || '',
          county: schoolRes.data.county || '',
          postal_address: schoolRes.data.postal_address || '',
          phone1: schoolRes.data.phone1 || '',
          email: schoolRes.data.email || '',
          logo_url: schoolRes.data.logo_url || '',
        });
      }

      setStudents(allStudents);
      setForms(formData);
      setStreams(streamData);
      setStaff(teacherData);
      setPayments(payData);
      setFeeStructures(structData);
      setIncome(incData);
      setExpenses(expData);
      setCurrentTerm(termRes.data || null);
      setDisciplineCount(discRecords.length > 0 ? discRecords.length : discLegacy.length);
      setOpenIssues(issueData.length);
      setPendingStoreIssues(storePendingRes.count || 0);
      setSubjects(subjectData);
      setMarks(marksData);
      setAttendanceRows(attPrimary.length > 0 ? attPrimary : attFallback);
      setAuditLogs(auditData);

      setCbcSchemesCount(cbcSchemesData.length);
      setCbcSchemesApproved(cbcSchemesData.filter((s: any) => s.hod_status === 'approved').length);
      setKicdPlansCount(kicdPlansData.length);
      setKicdPlansApproved(kicdPlansData.filter((p: any) => p.status === 'approved').length);
      setOpenInterventions(interventionData.length);

      if (kpseaScoresData.length > 0) {
        const kpMean = kpseaScoresData.reduce((s: number, x: any) => s + Number(x.score || 0), 0) / kpseaScoresData.length;
        setKpseaMeanScore(Math.round(kpMean * 10) / 10);
      } else {
        setKpseaMeanScore(0);
      }

      const targetSetting = settingsData.find((s: any) => s.setting_key === 'academic_targets');
      if (targetSetting?.setting_value) {
        try {
          setAcademicTargets(JSON.parse(targetSetting.setting_value));
        } catch {
          // ignore
        }
      }

      const sMap = new Map(subjectData.map((s: any) => [s.id, s.subject_name]));
      const fMap = new Map(formData.map((f: any) => [f.id, f.form_name]));
      setExamPapers(
        papersData.map((ep: any) => ({
          id: ep.id,
          paper_title: ep.paper_title,
          subject_name: sMap.get(ep.subject_id) || 'Subject',
          form_name: ep.form_id ? fMap.get(ep.form_id) || 'All Forms' : 'All Forms',
          total_marks: Number(ep.total_marks || 0),
          duration_minutes: Number(ep.duration_minutes || 60),
          status: ep.status || 'Draft',
          paper_type: ep.paper_type || 'teacher_created',
          curriculum: ep.paper_content?.curriculum || '8-4-4',
          created_at: ep.created_at,
        }))
      );
    } catch (e) {
      console.error('Executive Dashboard load error:', e);
    } finally {
      setLoading(false);
    }
  }, [currentYear]);

  useEffect(() => {
    fetchAll();
  }, [fetchAll, refreshKey]);

  // Real-time refresh listener on key operational tables
  useEffect(() => {
    const ch = supabase
      .channel('dashboard-ultra-realtime')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'school_fee_payments' }, () => setRefreshKey((k) => k + 1))
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'school_store_issuances' }, () => setRefreshKey((k) => k + 1))
      .subscribe();
    return () => {
      supabase.removeChannel(ch);
    };
  }, []);

  // ── Period Filter Window ────────────────────────────────────────────────────
  const dateWindow = useMemo(() => {
    const now = new Date();
    const tStr = today;
    if (dateRange === 'today') return { start: tStr, end: tStr };
    if (dateRange === 'week') {
      const s = new Date(now.getTime() - 6 * 86400000).toISOString().split('T')[0];
      return { start: s, end: tStr };
    }
    if (dateRange === 'month') {
      return { start: `${currentYear}-${String(now.getMonth() + 1).padStart(2, '0')}-01`, end: tStr };
    }
    if (dateRange === 'term' && currentTerm?.start_date) {
      return {
        start: String(currentTerm.start_date).slice(0, 10),
        end: String(currentTerm.end_date || tStr).slice(0, 10),
      };
    }
    if (dateRange === 'custom' && customFrom && customTo) {
      return { start: customFrom, end: customTo };
    }
    return { start: `${currentYear}-01-01`, end: '2099-12-31' };
  }, [dateRange, today, currentYear, currentTerm, customFrom, customTo]);

  const inRange = useCallback(
    (dateVal?: string) => {
      if (!dateVal) return dateRange === 'year' || dateRange === 'term';
      const d = String(dateVal).slice(0, 10);
      return d >= dateWindow.start && d <= dateWindow.end;
    },
    [dateWindow, dateRange]
  );

  // ── Aggregated Live Domain Metrics ──────────────────────────────────────────
  const activeStudents = useMemo(
    () => students.filter((s) => s.status === 'Active'),
    [students]
  );
  const maleCount = useMemo(() => activeStudents.filter((s) => s.gender === 'Male').length, [activeStudents]);
  const femaleCount = useMemo(() => activeStudents.filter((s) => s.gender === 'Female').length, [activeStudents]);
  const newEnrollments = useMemo(
    () => students.filter((s) => s.admission_date && new Date(s.admission_date).getFullYear() === currentYear).length,
    [students, currentYear]
  );

  const periodPayments = useMemo(
    () => payments.filter((p) => inRange(p.payment_date)),
    [payments, inRange]
  );
  const todayFees = useMemo(
    () =>
      payments
        .filter((p) => String(p.payment_date || '').slice(0, 10) === today)
        .reduce((s, p) => s + Number(p.amount || 0), 0),
    [payments, today]
  );

  // Accurate per-form expected fees & defaulter watchlist
  const { feesExpected, feesCollectedAll, feesDue, defaulters } = useMemo(() => {
    const yearStructs = feeStructures.filter((fs) => !fs.year || Number(fs.year) === currentYear);
    const activeStructs = yearStructs.length > 0 ? yearStructs : feeStructures;

    const perFormFee = new Map<number, number>();
    let globalFee = 0;
    activeStructs.forEach((fs) => {
      if (fs.form_id) {
        perFormFee.set(fs.form_id, (perFormFee.get(fs.form_id) || 0) + Number(fs.amount || 0));
      } else {
        globalFee += Number(fs.amount || 0);
      }
    });

    const paidByStudent = new Map<number, number>();
    payments.forEach((p) => {
      paidByStudent.set(p.student_id, (paidByStudent.get(p.student_id) || 0) + Number(p.amount || 0));
    });

    const formMap = new Map(forms.map((f) => [f.id, f.form_name]));
    let expSum = 0;
    let totalCollected = 0;
    const defList: StudentDefaulterRow[] = [];

    activeStudents.forEach((st) => {
      const expected = (st.form_id ? perFormFee.get(st.form_id) || 0 : 0) + globalFee;
      const paid = paidByStudent.get(st.id) || 0;
      expSum += expected;
      totalCollected += paid;
      const bal = Math.max(0, expected - paid);
      if (bal > 0) {
        defList.push({
          studentId: st.id,
          name: `${st.first_name} ${st.last_name}`,
          admNo: st.admission_no || st.admission_number || `#${st.id}`,
          formName: st.form_id ? formMap.get(st.form_id) || 'Class' : 'Class',
          formId: st.form_id || null,
          phone: st.guardian_phone || '',
          expected,
          paid,
          balance: bal,
          pctPaid: calcPct(paid, expected),
        });
      }
    });

    // Ensure collected includes any payments by former/unlinked students if higher
    const rawPaidAll = payments.reduce((s, p) => s + Number(p.amount || 0), 0);
    const colFinal = Math.max(totalCollected, rawPaidAll);
    defList.sort((a, b) => b.balance - a.balance);

    return {
      feesExpected: expSum,
      feesCollectedAll: colFinal,
      feesDue: Math.max(0, expSum - colFinal),
      defaulters: defList,
    };
  }, [feeStructures, currentYear, payments, forms, activeStudents]);

  const feesCollectedDisplay =
    dateRange === 'year'
      ? feesCollectedAll
      : periodPayments.reduce((s, p) => s + Number(p.amount || 0), 0);

  const otherIncome = useMemo(
    () => income.filter((i) => inRange(i.income_date)).reduce((s, i) => s + Number(i.amount || 0), 0),
    [income, inRange]
  );
  const approvedExpenses = useMemo(
    () =>
      expenses
        .filter((e) => (e.status || 'approved') === 'approved' && inRange(e.expense_date))
        .reduce((s, e) => s + Number(e.amount || 0), 0),
    [expenses, inRange]
  );

  // Payment Channels Split
  const paymentChannels = useMemo(() => {
    const groups: Record<string, { amount: number; count: number }> = {};
    payments.forEach((p) => {
      const raw = (p.payment_method || 'Cash').trim();
      const norm = raw.toLowerCase().includes('pesa')
        ? 'M-Pesa'
        : raw.toLowerCase().includes('bank')
        ? 'Bank Transfer'
        : raw.toLowerCase().includes('cheq')
        ? 'Cheque'
        : 'Cash';
      if (!groups[norm]) groups[norm] = { amount: 0, count: 0 };
      groups[norm].amount += Number(p.amount || 0);
      groups[norm].count += 1;
    });
    const palette: Record<string, string> = {
      'M-Pesa': '#059669',
      'Bank Transfer': '#2563eb',
      Cash: '#f59e0b',
      Cheque: '#7c3aed',
    };
    return Object.entries(groups)
      .map(([method, v]) => ({ method, amount: v.amount, count: v.count, color: palette[method] || '#64748b' }))
      .sort((a, b) => b.amount - a.amount);
  }, [payments]);

  // Attendance Today + 14-day Trend
  const { todayPre, todayAbs, todayLat, attRate, attendanceTrend } = useMemo(() => {
    const todayRecs = attendanceRows.filter((a) => String(a.attendance_date || '').slice(0, 10) === today);
    const pre = todayRecs.filter((a) => a.status === 'Present').length;
    const abs = todayRecs.filter((a) => a.status === 'Absent').length;
    const lat = todayRecs.filter((a) => a.status === 'Late').length;
    const rt = calcPct(pre, todayRecs.length);

    const trend: Array<{ label: string; pct: number; present: number; total: number }> = [];
    for (let i = 13; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const ds = d.toISOString().split('T')[0];
      const dayRecs = attendanceRows.filter((a) => String(a.attendance_date || '').slice(0, 10) === ds);
      const dp = dayRecs.filter((a) => a.status === 'Present').length;
      trend.push({
        label: d.toLocaleDateString('en-KE', { weekday: 'short', day: 'numeric' }),
        pct: calcPct(dp, dayRecs.length),
        present: dp,
        total: dayRecs.length,
      });
    }
    return { todayPre: pre, todayAbs: abs, todayLat: lat, attRate: rt, attendanceTrend: trend };
  }, [attendanceRows, today]);

  // 12-Month Cashflow Series
  const monthlyFees = useMemo(() => {
    const arr: Array<{ month: string; fees: number; expenses: number }> = [];
    for (let i = 11; i >= 0; i--) {
      const d = new Date();
      d.setMonth(d.getMonth() - i);
      const label = d.toLocaleString('en', { month: 'short', year: '2-digit' });
      const y = d.getFullYear();
      const m = d.getMonth();
      const f = payments
        .filter((p) => {
          const pd = new Date(p.payment_date);
          return pd.getFullYear() === y && pd.getMonth() === m;
        })
        .reduce((s, p) => s + Number(p.amount || 0), 0);
      const e = expenses
        .filter((ex) => {
          const ed = new Date(ex.expense_date);
          return ed.getFullYear() === y && ed.getMonth() === m;
        })
        .reduce((s, ex) => s + Number(ex.amount || 0), 0);
      arr.push({ month: label, fees: f, expenses: e });
    }
    return arr;
  }, [payments, expenses]);

  // Academic Rankings, Curves & Competency Breakdown
  const {
    formPerf,
    subjectPerf,
    topStudents,
    classCurves,
    streamCurves,
    schoolMeanTrajectory,
    competencyStats,
    overallMeanScore,
  } = useMemo(() => {
    const stFormMap = new Map(students.map((s) => [s.id, s.form_id]));
    const fp = forms
      .map((f) => {
        const fm = marks.filter((m) => stFormMap.get(m.student_id) === f.id && m.score != null);
        const avg = fm.length > 0 ? fm.reduce((s, m) => s + Number(m.score || 0), 0) / fm.length : 0;
        return { form: f.form_name, avg: Math.round(avg * 10) / 10, count: fm.length };
      })
      .filter((x) => x.count > 0);

    const sp = subjects
      .map((s) => {
        const sm = marks.filter((m) => m.subject_id === s.id && m.score != null);
        const avg = sm.length > 0 ? sm.reduce((sum, m) => sum + Number(m.score || 0), 0) / sm.length : 0;
        return { name: s.subject_name, avg: Math.round(avg * 10) / 10, count: sm.length };
      })
      .filter((s) => s.count > 0)
      .sort((a, b) => b.avg - a.avg);

    const smMap: Record<number, number[]> = {};
    marks.forEach((m) => {
      if (m.score != null) {
        if (!smMap[m.student_id]) smMap[m.student_id] = [];
        smMap[m.student_id].push(Number(m.score));
      }
    });
    const topS = Object.entries(smMap)
      .map(([id, arr]) => ({ id: Number(id), avg: arr.reduce((s, n) => s + n, 0) / arr.length }))
      .sort((a, b) => b.avg - a.avg)
      .slice(0, 5)
      .map(({ id, avg }, idx) => {
        const st = students.find((s) => s.id === id);
        const fName = forms.find((f) => f.id === st?.form_id)?.form_name || '-';
        const full = st ? `${st.first_name} ${st.last_name}` : `Student #${id}`;
        const parts = full.trim().split(' ');
        const initials = parts.length >= 2 ? `${parts[0][0]}${parts[1][0]}` : full.slice(0, 2).toUpperCase();
        return {
          rank: idx + 1,
          initials: initials || 'ST',
          name: full,
          form: fName,
          score: Math.round(avg * 10) / 10,
          avg: Math.round(avg * 10) / 10,
        };
      });

    const colors = ['#3b82f6', '#6366f1', '#8b5cf6', '#10b981', '#f59e0b', '#ec4899'];
    const curves = forms
      .filter((f) => students.some((s) => s.form_id === f.id))
      .map((f, i) => {
        const formStIds = new Set(students.filter((s) => s.form_id === f.id).map((s) => s.id));
        const formMarks = marks.filter((m) => formStIds.has(m.student_id));
        const tAvg = (tid: number) => {
          const tm = formMarks.filter((m) => m.term_id === tid && m.score != null);
          return tm.length > 0 ? Math.round((tm.reduce((s, m) => s + Number(m.score), 0) / tm.length) * 10) / 10 : 0;
        };
        return { name: f.form_name, t1: tAvg(1), t2: tAvg(2), t3: tAvg(3), color: colors[i % colors.length] };
      })
      .filter((c) => c.t1 > 0 || c.t2 > 0 || c.t3 > 0);

    const getSchoolTermAvg = (tid: number) => {
      const tm = marks.filter((m) => m.term_id === tid && m.score != null);
      return tm.length > 0 ? Math.round((tm.reduce((s, m) => s + Number(m.score), 0) / tm.length) * 10) / 10 : 0;
    };

    const sColors = ['#8b5cf6', '#06b6d4', '#10b981', '#f59e0b'];
    const sCurves = streams
      .map((st, i) => {
        const stIds = new Set(students.filter((s) => s.stream_id === st.id).map((s) => s.id));
        const stMarks = marks.filter((m) => stIds.has(m.student_id));
        const sAvg = (tid: number) => {
          const tm = stMarks.filter((m) => m.term_id === tid && m.score != null);
          return tm.length > 0 ? Math.round((tm.reduce((s, m) => s + Number(m.score), 0) / tm.length) * 10) / 10 : 0;
        };
        return { name: `${st.stream_name} Stream`, t1: sAvg(1), t2: sAvg(2), t3: sAvg(3), color: sColors[i % sColors.length] };
      })
      .filter((c) => c.t1 > 0 || c.t2 > 0 || c.t3 > 0);

    let ee = 0, me = 0, ae = 0, be = 0;
    marks.forEach((m) => {
      const c = scoreToCbcRubric(Number(m.score || 0)).code;
      if (c === 'EE') ee++;
      else if (c === 'ME') me++;
      else if (c === 'AE') ae++;
      else be++;
    });
    const totM = marks.length || 1;
    const meanScore =
      marks.length > 0
        ? Math.round((marks.reduce((s, m) => s + Number(m.score || 0), 0) / marks.length) * 10) / 10
        : fp.length > 0
        ? Math.round((fp.reduce((s, f) => s + f.avg, 0) / fp.length) * 10) / 10
        : 0;

    return {
      formPerf: fp,
      subjectPerf: sp,
      topStudents: topS,
      classCurves: curves,
      streamCurves: sCurves,
      schoolMeanTrajectory: {
        t1: getSchoolTermAvg(1) || meanScore,
        t2: getSchoolTermAvg(2) || meanScore,
        t3: getSchoolTermAvg(3) || meanScore,
      },
      competencyStats: {
        ee: { count: ee, pct: Math.round((ee / totM) * 100) },
        me: { count: me, pct: Math.round((me / totM) * 100) },
        ae: { count: ae, pct: Math.round((ae / totM) * 100) },
        be: { count: be, pct: Math.round((be / totM) * 100) },
        total: marks.length,
      },
      overallMeanScore: meanScore,
    };
  }, [students, forms, subjects, marks, streams]);

  // Derived Composite Scores & Alerts
  const collRate = calcPct(feesCollectedAll, feesExpected);
  const healthScore = useMemo(() => {
    const fWeight = collRate * 0.4;
    const aWeight = attRate * 0.3;
    const acWeight = Math.min(100, overallMeanScore) * 0.3;
    return Math.round(fWeight + aWeight + acWeight);
  }, [collRate, attRate, overallMeanScore]);

  const alerts = useMemo(() => {
    const list: Array<{ type: string; msg: string; level: 'warn' | 'error' | 'info' }> = [];
    if (feesExpected > 0 && collRate < 50) {
      list.push({ type: 'fees', msg: `Fee collection at ${collRate}% — ${fmtShortKes(feesDue)} arrears`, level: 'error' });
    } else if (feesDue > 0) {
      list.push({ type: 'fees', msg: `${defaulters.length} students owe ${fmtShortKes(feesDue)}`, level: 'warn' });
    }
    if (attendanceTrend[13]?.total > 0 && attRate < 85) {
      list.push({ type: 'att', msg: `Today attendance at ${attRate}% (${todayAbs} absent)`, level: 'warn' });
    }
    if (openInterventions > 0) {
      list.push({ type: 'cbc', msg: `${openInterventions} CBC learners flagged for remedial follow-up`, level: 'warn' });
    }
    if (pendingStoreIssues > 0) {
      list.push({ type: 'stores', msg: `${pendingStoreIssues} pending store requisition approvals`, level: 'info' });
    }
    if (openIssues > 0) {
      list.push({ type: 'issues', msg: `${openIssues} open campus maintenance tickets`, level: 'info' });
    }
    return list;
  }, [feesExpected, collRate, feesDue, defaulters.length, attendanceTrend, attRate, todayAbs, openInterventions, pendingStoreIssues, openIssues]);

  // Live Al Jazeera Headlines
  const alJazeeraHeadlines: AlJazeeraHeadline[] = useMemo(() => {
    const topSub = subjectPerf[0];
    const knec = scoreToKnecGrade(overallMeanScore);
    const list: AlJazeeraHeadline[] = [
      {
        id: 'fin',
        category: 'FINANCE',
        priority: feesDue > feesCollectedAll ? 'alert' : 'up',
        text: `Treasury Desk: ${fmtKes(todayFees)} settled today · Total collected ${fmtShortKes(feesCollectedAll)} (${collRate}% of term target).`,
        metricBadge: `${fmtShortKes(feesDue)} Arrears`,
        href: '/dashboard/fees/analytics',
      },
      {
        id: 'acad',
        category: 'ACADEMICS',
        priority: 'up',
        text: `KNEC Projection: Institutional mean at ${overallMeanScore}% (Projected Grade ${knec.grade}, ${knec.points} pts)${topSub ? ` — ${topSub.name} leads at ${topSub.avg}%` : ''}.`,
        metricBadge: `Grade ${knec.grade}`,
        href: '/dashboard/exams/kcse-prediction',
      },
      {
        id: 'cbc',
        category: 'CBC / KICD',
        priority: openInterventions > 0 ? 'alert' : 'live',
        text: `CBC Competency Monitor: ${competencyStats.ee.pct + competencyStats.me.pct}% meeting/exceeding expectations · ${cbcSchemesApproved}/${cbcSchemesCount} HOD schemes approved.`,
        metricBadge: `${openInterventions} Interventions`,
        href: '/dashboard/cbc/command-centre',
      },
      {
        id: 'att',
        category: 'ATTENDANCE',
        priority: attRate >= 85 ? 'up' : 'alert',
        text: `Campus Attendance Pulse: ${attRate}% recorded today (${todayPre} Present, ${todayAbs} Absent, ${todayLat} Late across ${forms.length} classes).`,
        metricBadge: `${attRate}% Today`,
        href: '/dashboard/attendance',
      },
      {
        id: 'tt',
        category: 'TIMETABLE',
        priority: 'live',
        text: `Dual 8-4-4, CBC & Saturday Remedials scheduler active across ${staff.length} active teachers and ${activeStudents.length} students.`,
        metricBadge: `${examPapers.length} Exam Papers`,
        href: '/dashboard/timetable',
      },
    ];
    return list;
  }, [subjectPerf, overallMeanScore, feesDue, feesCollectedAll, todayFees, collRate, openInterventions, competencyStats, cbcSchemesApproved, cbcSchemesCount, attRate, todayPre, todayAbs, todayLat, forms.length, staff.length, activeStudents.length, examPapers.length]);

  // Activity feed & term milestones for UltraActivityRow
  const recentActivities = useMemo(() => {
    const out: Array<{ text: string; time: string; dotColor: string }> = [];
    students.slice(0, 2).forEach((s) => {
      const fn = forms.find((f) => f.id === s.form_id)?.form_name || 'Class';
      out.push({
        text: `Enrolled ${s.first_name} ${s.last_name} (${fn})`,
        time: s.admission_date || (s.created_at ? new Date(s.created_at).toLocaleDateString('en-KE', { day: 'numeric', month: 'short' }) : 'recent'),
        dotColor: '#2563eb',
      });
    });
    payments.slice(0, 3).forEach((p) => {
      const st = students.find((s) => s.id === p.student_id);
      out.push({
        text: `${st ? `${st.first_name} ${st.last_name}` : `Student #${p.student_id}`} paid ${fmtKes(Number(p.amount))} (${p.payment_method || 'Cash'})`,
        time: p.payment_date ? new Date(p.payment_date).toLocaleDateString('en-KE', { day: 'numeric', month: 'short' }) : 'recent',
        dotColor: '#059669',
      });
    });
    return out;
  }, [students, payments, forms]);

  const upcomingEvents = useMemo(() => {
    const evts: Array<{ day: string; month: string; title: string; time: string; category: 'Meeting' | 'Exam' | 'Event' | 'Holiday' }> = [];
    if (currentTerm?.end_date) {
      const ed = new Date(currentTerm.end_date);
      evts.push({
        day: String(ed.getDate()),
        month: ed.toLocaleDateString('en-KE', { month: 'short' }),
        title: `${currentTerm.term_name || 'Current Term'} Closing & Clearance`,
        time: '8:00 AM – 4:00 PM',
        category: 'Event',
      });
      const examDate = new Date(ed.getTime() - 7 * 86400000);
      evts.push({
        day: String(examDate.getDate()),
        month: examDate.toLocaleDateString('en-KE', { month: 'short' }),
        title: `${currentTerm.term_name || 'Term'} End-Term Examinations`,
        time: '8:00 AM – 5:00 PM',
        category: 'Exam',
      });
    }
    return evts;
  }, [currentTerm]);

  const daysRemaining = currentTerm?.end_date
    ? Math.max(0, Math.ceil((new Date(currentTerm.end_date).getTime() - Date.now()) / 86400000))
    : 0;
  const termPct =
    currentTerm?.start_date && currentTerm?.end_date
      ? Math.min(
          100,
          Math.max(
            0,
            Math.round(
              ((Date.now() - new Date(currentTerm.start_date).getTime()) /
                Math.max(1, new Date(currentTerm.end_date).getTime() - new Date(currentTerm.start_date).getTime())) *
                100
            )
          )
        )
      : 0;

  const handleExportBoardPack = async () => {
    const tid = toast.loading('Compiling 5-Sheet Executive Board Pack Excel...');
    try {
      await exportExecutiveBoardPackExcel({
        school,
        termName: currentTerm?.term_name || 'Current Term',
        year: currentYear,
        metrics: {
          activeStudents: activeStudents.length,
          maleCount,
          femaleCount,
          newEnrollments,
          totalStaff: staff.length,
          teachingStaff: staff.filter((t) => t.staff_type === 'Teaching').length,
          feesCollected: feesCollectedAll,
          feesExpected,
          feesDue,
          todayFees,
          otherIncome,
          approvedExpenses,
          attRate,
          attPresent: todayPre,
          attAbsent: todayAbs,
          attLate: todayLat,
          meanScore: overallMeanScore,
          healthScore,
          openInterventions,
          disciplineCount,
        },
        formPerf,
        subjectPerf,
        monthlyFees,
        defaulters,
        recentPayments: payments.slice(0, 100).map((p) => {
          const st = students.find((s) => s.id === p.student_id);
          return {
            studentName: st ? `${st.first_name} ${st.last_name}` : `Student #${p.student_id}`,
            method: p.payment_method || 'Cash',
            date: p.payment_date || '',
            amount: Number(p.amount || 0),
          };
        }),
      });
      toast.success('Executive Board Pack (.xlsx) downloaded!', { id: tid });
    } catch (e: any) {
      toast.error(e?.message || 'Excel export failed', { id: tid });
    }
  };

  const hubCategories = ['ALL', 'Finance & KNEC', 'CBC & JSS', 'Exams & AI', 'Staffing & Biometrics', 'Portals & Security', 'Facilities & Welfare'];
  const visibleHubs = useMemo(
    () =>
      hubCategory === 'ALL'
        ? COMMAND_HUB_SHORTCUTS
        : COMMAND_HUB_SHORTCUTS.filter((h) => h.category === hubCategory),
    [hubCategory]
  );

  if (theme === 'light-soft' || theme === 'full-system') return <AppHub />;

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-[70vh] gap-3">
        <div
          className="w-14 h-14 rounded-2xl flex items-center justify-center shadow-xl"
          style={{ background: 'linear-gradient(135deg,#059669,#1d4ed8)' }}
        >
          <FiBarChart2 className="text-white animate-pulse" size={24} />
        </div>
        <p className="text-xs font-black text-slate-700">Synchronizing APSIMS Executive Broadcast Command…</p>
      </div>
    );
  }

  const netPos = feesCollectedAll + otherIncome - approvedExpenses;
  const teachingRatio = staff.length > 0 ? (activeStudents.length / staff.length).toFixed(1) : '0';

  return (
    <div className="space-y-3.5 ultra-animate pb-8">
      {/* ── Role & Permission Notices ── */}
      {userRole.toLowerCase() === 'auditor' && (
        <div className="flex items-center gap-3 px-4 py-2 rounded-xl border border-amber-200 bg-amber-50">
          <span>🔍</span>
          <p className="text-xs font-bold text-amber-800 flex-1">Auditor Read-Only Access — write operations are restricted.</p>
          <span className="text-[9px] font-black px-2 py-0.5 bg-amber-200 text-amber-700 rounded-full">READ ONLY</span>
        </div>
      )}
      {accessDenied && (
        <div className="flex items-center gap-3 px-4 py-2 rounded-xl border border-rose-200 bg-rose-50">
          <FiShield size={16} className="text-rose-500" />
          <p className="text-xs font-bold text-rose-800">Access Denied — insufficient role permission for that route.</p>
        </div>
      )}

      {/* ── 1. FLUSH CANOPY HERO + UNOBSTRUCTED CAMPUS IDENTITY ── */}
      <AlphaDashboardCanopyHero
        school={school}
        userName={userName}
        userRole={userRole}
        liveTime={liveTime}
        currentTermName={currentTerm?.term_name || 'Current Term'}
        daysRemaining={daysRemaining}
        termPct={termPct}
        year={currentYear}
        dateRange={dateRange}
        onChangeDateRange={setDateRange}
        customFrom={customFrom}
        customTo={customTo}
        onChangeCustomFrom={setCustomFrom}
        onChangeCustomTo={setCustomTo}
        showKpis={showKpis}
        onToggleKpis={() => setShowKpis((v) => !v)}
        showStudio={showStudio}
        onToggleStudio={() => setShowStudio((v) => !v)}
        onExportBoardPack={handleExportBoardPack}
        onPrintBrief={() => window.print()}
        onRefresh={() => setRefreshKey((k) => k + 1)}
        loading={loading}
        healthScore={healthScore}
        meanScore={overallMeanScore}
        attRate={attRate}
        collRate={collRate}
      />

      {/* ── 2. AL JAZEERA LIVE BREAKING INSTITUTIONAL TICKER ── */}
      <AlJazeeraLiveTickerRibbon headlines={alJazeeraHeadlines} />

      {/* ── 3. UNIFIED 6-CARD 3D WAVE ORB KPI DECK ── */}
      {showKpis && (
        <ExecutiveWaveOrbDeck
          activeStudents={activeStudents.length}
          maleCount={maleCount}
          femaleCount={femaleCount}
          newEnrollments={newEnrollments}
          feesCollected={feesCollectedDisplay}
          feesExpected={feesExpected}
          feesDue={feesDue}
          todayFees={todayFees}
          attRate={attRate}
          todayPre={todayPre}
          todayAbs={todayAbs}
          meanScore={overallMeanScore}
          cbcMasteryPct={competencyStats.ee.pct + competencyStats.me.pct}
          riskAlertsCount={pendingStoreIssues + openInterventions + disciplineCount + openIssues}
          pendingStoreIssues={pendingStoreIssues}
          openInterventions={openInterventions}
          onSelectTab={(tab) => setActiveTab(tab)}
        />
      )}

      {/* ── 4. BROADCAST NAVIGATION TABS (Overview + Trends Lab + 5 Domain Consoles) ── */}
      <DashboardTabs activeTab={activeTab} onTabChange={setActiveTab} />

      {/* ══════════════════════════════════════════════════════════════
          TAB 1: BROADCAST OVERVIEW COMMAND
      ══════════════════════════════════════════════════════════════ */}
      {activeTab === 'overview' && (
        <div className="space-y-4">
          {/* Quick Actions 12-Squircle Action Deck */}
          <div className="bg-white/90 backdrop-blur-xl border border-slate-200/80 shadow-xs rounded-[22px] px-4 py-3">
            <div className="flex items-center justify-between mb-2.5">
              <div className="flex items-center gap-2">
                <HiBolt size={15} className="text-blue-600" />
                <h2 className="text-xs font-black text-slate-800 tracking-tight uppercase">
                  Rapid Institutional Operations
                </h2>
              </div>
              <Link
                href="/dashboard/tools"
                className="text-[11px] font-bold text-blue-600 hover:text-blue-700 flex items-center gap-1"
              >
                <span>All Utilities</span>
                <HiArrowRight size={12} />
              </Link>
            </div>

            <div className="grid grid-cols-3 sm:grid-cols-6 lg:grid-cols-12 gap-2">
              {[
                { label: 'Collect Fee', href: '/dashboard/fees/collect', icon: HiCreditCard, color: '#059669', bg: '#ecfdf5', border: '#a7f3d0' },
                { label: 'Admissions', href: '/dashboard/students/admissions', icon: HiUserPlus, color: '#2563eb', bg: '#eff6ff', border: '#bfdbfe' },
                { label: 'Attendance', href: '/dashboard/attendance', icon: HiCheckBadge, color: '#0891b2', bg: '#ecfeff', border: '#a5f3fc' },
                { label: '8-4-4 Marks', href: '/dashboard/exams/marks', icon: HiDocumentText, color: '#d97706', bg: '#fffbeb', border: '#fde68a' },
                { label: 'CBC Marks', href: '/dashboard/exams/cbc-marks', icon: HiSparkles, color: '#059669', bg: '#f0fdf4', border: '#bbf7d0' },
                { label: 'AI Papers', href: '/dashboard/exams/paper-generator', icon: HiDocumentCheck, color: '#4f46e5', bg: '#eef2ff', border: '#c7d2fe' },
                { label: 'Timetable', href: '/dashboard/timetable', icon: HiCalendarDays, color: '#0284c7', bg: '#e0f2fe', border: '#bae6fd' },
                { label: 'Bulk SMS', href: '/dashboard/fees/bulk-reminders', icon: HiEnvelope, color: '#7c3aed', bg: '#f5f3ff', border: '#ddd6fe' },
                { label: 'P&L Report', href: '/dashboard/fees/reports/pl', icon: HiChartBar, color: '#0d9488', bg: '#f0fdfa', border: '#99f6e4' },
                { label: 'Expenses', href: '/dashboard/expenses', icon: HiWallet, color: '#ea580c', bg: '#fff7ed', border: '#fed7aa' },
                { label: 'Payroll', href: '/dashboard/hr-payroll/payroll', icon: HiUserGroup, color: '#1d4ed8', bg: '#eff6ff', border: '#93c5fd' },
                { label: 'Reports', href: '/dashboard/exams/report-cards', icon: HiSquares2X2, color: '#be123c', bg: '#fff1f2', border: '#fecdd3' },
              ].map((btn, i) => {
                const Icon = btn.icon;
                return (
                  <Link
                    key={i}
                    href={btn.href}
                    className="group/btn flex flex-col items-center justify-center p-2.5 rounded-2xl transition-all duration-150 hover:-translate-y-0.5 hover:shadow-sm text-center"
                    style={{ background: btn.bg, border: `1px solid ${btn.border}` }}
                  >
                    <Icon size={20} style={{ color: btn.color }} className="mb-1 group-hover/btn:scale-110 transition-transform" />
                    <span className="text-[10px] font-black text-slate-800 whitespace-nowrap leading-tight">
                      {btn.label}
                    </span>
                  </Link>
                );
              })}
            </div>
          </div>

          {/* Al Jazeera 4-Pod Telemetry Matrix (Toggleable) */}
          {showStudio && (
            <AlJazeeraTelemetryStudio
              feesCollected={feesCollectedAll}
              feesExpected={feesExpected}
              todayFees={todayFees}
              otherIncome={otherIncome}
              approvedExpenses={approvedExpenses}
              paymentChannels={paymentChannels}
              meanScore={overallMeanScore}
              competencyStats={competencyStats}
              schemesApproved={cbcSchemesApproved}
              schemesCount={cbcSchemesCount}
              lessonPlansApproved={kicdPlansApproved}
              lessonPlansCount={kicdPlansCount}
              kpseaMean={kpseaMeanScore}
              healthScore={healthScore}
              attRate={attRate}
              todayPre={todayPre}
              todayAbs={todayAbs}
              todayLat={todayLat}
              teachingRatio={teachingRatio}
              activeStaff={staff.length}
              openInterventions={openInterventions}
              disciplineCount={disciplineCount}
              openIssues={openIssues}
              subjectPerf={subjectPerf}
              alerts={alerts}
            />
          )}

          {/* Middle Section (Spline + Performance + Collection Gauge) with authentic real totals */}
          <UltraMiddleSection
            totalCollected={feesCollectedAll}
            totalOutstanding={feesDue}
            totalExpected={feesExpected}
            collectionRate={collRate}
            attendanceRate={attRate}
            passRate={overallMeanScore > 0 ? Math.min(99, Math.round(overallMeanScore * 1.15)) : 0}
            classProgress={termPct}
            disciplineRate={disciplineCount <= 2 ? 100 : Math.max(70, 100 - disciplineCount * 2)}
            monthlyData={monthlyFees.slice(-5).map((m) => ({ month: m.month, amount: m.fees }))}
          />

          {/* Live Timetable, Dual CBC/8-4-4 & Remedials Pulse */}
          <TimetablePulseWidget />

          {/* Live Activity Feed, Term Milestones & Merit Leaderboard */}
          <UltraActivityRow
            activities={recentActivities}
            events={upcomingEvents}
            topStudents={topStudents}
          />

          {/* Real 15-Record Tabbed Intelligence DataGrid (Payments / Defaulters / Students / Exam Papers / Audit) */}
          <ExecutiveTabbedDatagrid
            payments={payments}
            defaulters={defaulters}
            students={students}
            forms={forms}
            streams={streams}
            examPapers={examPapers}
            auditLogs={auditLogs}
            onExportBoardPack={handleExportBoardPack}
          />

          {/* AI Insights + Dual Curriculum Trajectory Console */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-3.5">
            <AIInsightsWidget />
            <div className="lg:col-span-2 bg-white/90 backdrop-blur-xl rounded-[22px] border border-slate-200/80 p-4 shadow-xs">
              <div className="flex items-center justify-between mb-3">
                <div>
                  <h3 className="text-xs font-black text-slate-800 uppercase tracking-wide flex items-center gap-1.5">
                    <FiBook className="text-blue-600" /> Active Enrollment Parity Across Forms &amp; Grades
                  </h3>
                  <p className="text-[10.5px] text-slate-500">
                    {fmtNum(activeStudents.length)} active learners ({maleCount} boys · {femaleCount} girls) · Net Treasury: {fmtShortKes(netPos)}
                  </p>
                </div>
                <Link href="/dashboard/students" className="text-[11px] font-bold text-blue-600 hover:underline">
                  Manage Students →
                </Link>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
                {forms.map((f) => {
                  const inForm = activeStudents.filter((s) => s.form_id === f.id);
                  const boys = inForm.filter((s) => s.gender === 'Male').length;
                  const girls = inForm.filter((s) => s.gender === 'Female').length;
                  const maxF = Math.max(...forms.map((fm) => activeStudents.filter((s) => s.form_id === fm.id).length), 1);
                  return (
                    <div key={f.id} className="rounded-xl p-2.5 border border-slate-200/80 bg-gradient-to-br from-slate-50/70 to-blue-50/40 hover:border-blue-300 transition-all">
                      <p className="text-[11px] font-black text-slate-700 truncate">{f.form_name}</p>
                      <p className="text-lg font-black text-slate-900 leading-tight mt-0.5">{inForm.length}</p>
                      <div className="flex gap-2 text-[9.5px] font-bold mt-0.5">
                        <span className="text-blue-600">♂ {boys}</span>
                        <span className="text-pink-600">♀ {girls}</span>
                      </div>
                      <div className="mt-1.5 h-1.5 bg-slate-200/80 rounded-full overflow-hidden flex gap-0.5">
                        <div className="bg-blue-500 h-full" style={{ width: `${calcPct(boys, maxF)}%` }} />
                        <div className="bg-pink-500 h-full" style={{ width: `${calcPct(girls, maxF)}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* CBC Intelligence Console + Form/Stream Linear Splines */}
          <CBCIntelligenceConsole
            schemesCount={cbcSchemesCount}
            schemesApproved={cbcSchemesApproved}
            lessonPlansCount={kicdPlansCount}
            lessonPlansApproved={kicdPlansApproved}
            openInterventions={openInterventions}
            kpseaMean={kpseaMeanScore}
            formPerformance={formPerf}
            classCurves={classCurves}
            streamCurves={streamCurves}
            schoolMeanTrajectory={schoolMeanTrajectory}
            academicTargets={academicTargets}
            competencyStats={competencyStats}
          />

          {/* Side-by-Side Fee Analytics Class Breakdown */}
          <FeeAnalyticsSection />

          {/* Category-Filterable 30-Hub Institutional Command Center */}
          <div className="bg-white rounded-[22px] border border-slate-200/80 shadow-xs overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-200/80 bg-gradient-to-r from-slate-50 via-blue-50/40 to-emerald-50/35 flex flex-col md:flex-row md:items-center md:justify-between gap-2.5">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-xs">
                  <FiCpu size={15} />
                </div>
                <div>
                  <p className="text-xs font-black text-slate-900 uppercase tracking-wide">
                    APSIMS 30-Hub Institutional Command Directory
                  </p>
                  <p className="text-[10.5px] text-slate-500 font-medium">
                    Every KNEC, CBC KICD, Treasury, Biometrics, Timetable &amp; Super-Admin hub on one screen
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1">
                {hubCategories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setHubCategory(cat)}
                    className={`px-2.5 py-1 rounded-full text-[10.5px] font-bold border transition-all cursor-pointer ${
                      hubCategory === cat
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {cat === 'ALL' ? `All Hubs (${COMMAND_HUB_SHORTCUTS.length})` : cat}
                  </button>
                ))}
              </div>
            </div>

            <div className="p-3.5 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 xl:grid-cols-6 gap-2.5">
              {visibleHubs.map((hub) => (
                <Link
                  key={hub.href + hub.label}
                  href={hub.href}
                  className="rounded-xl p-2.5 border border-slate-200/80 hover:border-blue-400 hover:shadow-sm transition-all group flex flex-col justify-between"
                  style={{ background: hub.bg, borderLeftWidth: 3.5, borderLeftColor: hub.color }}
                >
                  <div className="flex items-start justify-between gap-1">
                    <p className="text-[11.5px] font-extrabold text-slate-900 group-hover:text-blue-700 leading-tight">
                      {hub.label}
                    </p>
                    {hub.badge && (
                      <span
                        className="px-1.5 py-0.2 rounded text-[8.5px] font-black text-white shrink-0"
                        style={{ backgroundColor: hub.color }}
                      >
                        {hub.badge}
                      </span>
                    )}
                  </div>
                  <p className="text-[10px] text-slate-500 mt-1 leading-tight">{hub.desc}</p>
                </Link>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════
          TAB 2: AL JAZEERA BROADCAST TRENDS LAB
      ══════════════════════════════════════════════════════════════ */}
      {activeTab === 'trends' && (
        <WorldLeadingTrendsLab
          monthlyFees={monthlyFees}
          paymentChannels={paymentChannels}
          marks={marks}
          attendanceTrend={attendanceTrend}
          forms={forms}
          students={students}
          formPerf={formPerf}
          subjectPerf={subjectPerf}
        />
      )}

      {/* ── DOMAIN SUB-PANELS (Preserved Intact) ── */}
      {activeTab === 'finance' && <FinancePanel />}
      {activeTab === 'academics' && <AcademicsPanel />}
      {activeTab === 'staff' && <StaffPanel />}
      {activeTab === 'stores' && <StoresPanel />}
      {activeTab === 'portals' && <PortalsPanel />}

      {/* ── EXECUTIVE BOTTOM BAR (Wired to Real Excel Board Pack) ── */}
      <ExecutiveBottomBar
        currentPage={1}
        totalPages={Math.max(1, Math.ceil(payments.length / 15))}
        pageSize={15}
        onExportExcel={handleExportBoardPack}
      />

      {/* ── FOOTER ── */}
      <div className="text-center py-2 border-t border-slate-200/80">
        <p className="text-[9.5px] text-slate-400 font-bold tracking-wider uppercase">
          APSIMS Enterprise Broadcast Command · {school.school_name || 'Kenya National School ERP'} · © {currentYear}
        </p>
      </div>
    </div>
  );
}
