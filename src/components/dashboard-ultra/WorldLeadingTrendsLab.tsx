'use client';

import React, { useMemo } from 'react';
import Link from 'next/link';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  PointElement,
  LineElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
  Filler,
} from 'chart.js';
import { Bar, Line, Doughnut } from 'react-chartjs-2';
import {
  FiTrendingUp,
  FiBarChart2,
  FiUsers,
  FiAward,
  FiDollarSign,
  FiActivity,
  FiArrowUpRight,
} from 'react-icons/fi';
import {
  fmtKes,
  fmtShortKes,
  scoreToKnecGrade,
} from './dashboard-types';

ChartJS.register(CategoryScale, LinearScale, BarElement, PointElement, LineElement, ArcElement, Title, Tooltip, Legend, Filler);

const KNEC_GRADES = ['A', 'A-', 'B+', 'B', 'B-', 'C+', 'C', 'C-', 'D+', 'D', 'D-', 'E'] as const;

export function WorldLeadingTrendsLab({
  monthlyFees,
  paymentChannels,
  marks,
  attendanceTrend,
  forms,
  students,
  formPerf,
  subjectPerf,
}: {
  monthlyFees: Array<{ month: string; fees: number; expenses: number }>;
  paymentChannels: Array<{ method: string; amount: number; count: number; color: string }>;
  marks: any[];
  attendanceTrend: Array<{ label: string; pct: number; present: number; total: number }>;
  forms: any[];
  students: any[];
  formPerf: Array<{ form: string; avg: number; count: number }>;
  subjectPerf: Array<{ name: string; avg: number; count: number }>;
}) {
  const activeStudents = useMemo(
    () => students.filter((s) => s.status === 'Active'),
    [students]
  );

  // 1. Official KNEC Grade Distribution Bell Curve from real marks
  const knecHistogram = useMemo(() => {
    const counts: Record<string, number> = {};
    KNEC_GRADES.forEach((g) => (counts[g] = 0));
    marks.forEach((m) => {
      if (m.score == null) return;
      const g = scoreToKnecGrade(Number(m.score)).grade;
      counts[g] = (counts[g] || 0) + 1;
    });
    return KNEC_GRADES.map((g) => ({
      grade: g,
      count: counts[g] || 0,
    }));
  }, [marks]);

  // 2. Enrollment Gender Parity across forms
  const parityData = useMemo(() => {
    return forms.map((f) => {
      const inForm = activeStudents.filter((s) => s.form_id === f.id);
      return {
        label: f.form_name,
        boys: inForm.filter((s) => s.gender === 'Male').length,
        girls: inForm.filter((s) => s.gender === 'Female').length,
      };
    });
  }, [forms, activeStudents]);

  // 3. Monthly net cashflow cumulative line
  const cashflowCumulative = useMemo(() => {
    let run = 0;
    return monthlyFees.map((m) => {
      run += m.fees - m.expenses;
      return run;
    });
  }, [monthlyFees]);

  const commonOpts = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        labels: { boxWidth: 10, font: { size: 10, weight: 'bold' as const } },
      },
      tooltip: {
        backgroundColor: 'rgba(15, 23, 42, 0.94)',
        padding: 8,
        cornerRadius: 8,
      },
    },
  };

  return (
    <div className="space-y-4">
      {/* Studio Header Banner */}
      <div
        className="rounded-2xl border border-blue-200/85 p-4 flex flex-wrap items-center justify-between gap-3"
        style={{ background: 'linear-gradient(135deg, #071e4e 0%, #1d4ed8 55%, #047857 100%)' }}
      >
        <div className="text-white">
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 rounded-md bg-emerald-400/25 border border-emerald-200/40 text-[10px] font-black uppercase tracking-wider">
              BROADCAST LAB
            </span>
            <h2 className="text-sm sm:text-base font-black tracking-tight">
              Al Jazeera Institutional Trends, Distributions &amp; Forecasting Matrix
            </h2>
          </div>
          <p className="text-[11.5px] text-blue-100 mt-0.5">
            Multi-axis treasury cashflow, KNEC 12-point grade curves, M-Pesa channel telemetry, gender parity &amp; 14-day attendance velocity
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/dashboard/exams/analytics-hub"
            className="px-3 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 border border-white/25 text-white text-[11px] font-extrabold inline-flex items-center gap-1"
          >
            Exam Analytics Hub <FiArrowUpRight size={12} />
          </Link>
          <Link
            href="/dashboard/fees/analytics"
            className="px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-[11px] font-extrabold inline-flex items-center gap-1"
          >
            Treasury Deep-Dive <FiArrowUpRight size={12} />
          </Link>
        </div>
      </div>

      {/* Row 1: 12M Cashflow vs Expenses + Channel Split */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3.5">
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h3 className="text-xs font-black text-slate-800 flex items-center gap-1.5">
                <FiDollarSign className="text-emerald-600" />
                12-Month Treasury Cashflow vs Approved Expenses
              </h3>
              <p className="text-[10.5px] text-slate-500">Monthly revenue collections compared against school expenditure &amp; net trajectory</p>
            </div>
            <span className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10.5px] font-black">
              Net Run: {fmtShortKes(cashflowCumulative[cashflowCumulative.length - 1] || 0)}
            </span>
          </div>
          <div className="h-60">
            <Bar
              data={{
                labels: monthlyFees.map((m) => m.month),
                datasets: [
                  {
                    label: 'Fee Collections (KES)',
                    data: monthlyFees.map((m) => m.fees),
                    backgroundColor: '#2563eb',
                    borderRadius: 6,
                  },
                  {
                    label: 'Approved Expenses (KES)',
                    data: monthlyFees.map((m) => m.expenses),
                    backgroundColor: '#f43f5e',
                    borderRadius: 6,
                  },
                ],
              }}
              options={{
                ...commonOpts,
                scales: {
                  y: {
                    beginAtZero: true,
                    ticks: { callback: (v: any) => fmtShortKes(Number(v)), font: { size: 10 } },
                  },
                  x: { grid: { display: false }, ticks: { font: { size: 10 } } },
                },
              }}
            />
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs flex flex-col justify-between">
          <div>
            <h3 className="text-xs font-black text-slate-800 flex items-center gap-1.5">
              <FiBarChart2 className="text-blue-600" />
              Payment Channels Share
            </h3>
            <p className="text-[10.5px] text-slate-500 mb-3">M-Pesa Paybill/STK vs Bank vs Cash settlement mix</p>
          </div>
          <div className="h-44">
            {paymentChannels.length > 0 ? (
              <Doughnut
                data={{
                  labels: paymentChannels.map((c) => c.method),
                  datasets: [
                    {
                      data: paymentChannels.map((c) => c.amount),
                      backgroundColor: paymentChannels.map((c) => c.color),
                      borderWidth: 2,
                      borderColor: '#ffffff',
                    },
                  ],
                }}
                options={{
                  ...commonOpts,
                  cutout: '66%',
                }}
              />
            ) : (
              <div className="h-full flex items-center justify-center text-xs text-slate-400">
                No payment transactions recorded
              </div>
            )}
          </div>
          <div className="mt-3 pt-2 border-t border-slate-100 space-y-1">
            {paymentChannels.slice(0, 4).map((c) => (
              <div key={c.method} className="flex justify-between text-[11px] font-semibold text-slate-700">
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: c.color }} />
                  {c.method} ({c.count})
                </span>
                <span className="font-black text-slate-900">{fmtKes(c.amount)}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Row 2: KNEC Grade Bell Curve + 14-Day Attendance Velocity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h3 className="text-xs font-black text-slate-800 flex items-center gap-1.5">
                <FiAward className="text-indigo-600" />
                Official KNEC Grade Distribution Bell Curve (A to E)
              </h3>
              <p className="text-[10.5px] text-slate-500">Live grade frequencies across {marks.length} exam score entries</p>
            </div>
            <Link href="/dashboard/exams/grade-distribution" className="text-[10.5px] font-extrabold text-indigo-600 hover:underline">
              Details →
            </Link>
          </div>
          <div className="h-56">
            <Bar
              data={{
                labels: knecHistogram.map((k) => k.grade),
                datasets: [
                  {
                    label: 'Score Frequency',
                    data: knecHistogram.map((k) => k.count),
                    backgroundColor: knecHistogram.map((_, idx) =>
                      idx <= 2 ? '#059669' : idx <= 5 ? '#2563eb' : idx <= 8 ? '#f59e0b' : '#ef4444'
                    ),
                    borderRadius: 6,
                  },
                ],
              }}
              options={{
                ...commonOpts,
                plugins: { ...commonOpts.plugins, legend: { display: false } },
                scales: {
                  y: { beginAtZero: true, ticks: { font: { size: 10 } } },
                  x: { grid: { display: false }, ticks: { font: { size: 10, weight: 'bold' as const } } },
                },
              }}
            />
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h3 className="text-xs font-black text-slate-800 flex items-center gap-1.5">
                <FiActivity className="text-cyan-600" />
                14-Day Campus Attendance Velocity
              </h3>
              <p className="text-[10.5px] text-slate-500">Daily biometric &amp; roll-call presence trend across active classes</p>
            </div>
            <Link href="/dashboard/attendance" className="text-[10.5px] font-extrabold text-cyan-700 hover:underline">
              Roll Call →
            </Link>
          </div>
          <div className="h-56">
            <Line
              data={{
                labels: attendanceTrend.map((d) => d.label),
                datasets: [
                  {
                    label: 'Attendance %',
                    data: attendanceTrend.map((d) => d.pct),
                    borderColor: '#0891b2',
                    backgroundColor: 'rgba(6, 182, 212, 0.14)',
                    fill: true,
                    tension: 0.35,
                    borderWidth: 2.5,
                    pointRadius: 3.5,
                    pointBackgroundColor: '#0891b2',
                  },
                ],
              }}
              options={{
                ...commonOpts,
                scales: {
                  y: { beginAtZero: true, max: 100, ticks: { callback: (v: any) => `${v}%`, font: { size: 10 } } },
                  x: { grid: { display: false }, ticks: { font: { size: 10 } } },
                },
              }}
            />
          </div>
        </div>
      </div>

      {/* Row 3: Gender Parity Across Forms + Subject Mastery Leaderboard */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h3 className="text-xs font-black text-slate-800 flex items-center gap-1.5">
                <FiUsers className="text-blue-600" />
                Gender Parity &amp; Cohort Distribution by Class
              </h3>
              <p className="text-[10.5px] text-slate-500">Active boys vs girls distribution per Form / Grade</p>
            </div>
            <span className="text-[10.5px] font-black text-slate-600">{activeStudents.length} Active</span>
          </div>
          <div className="h-56">
            <Bar
              data={{
                labels: parityData.map((p) => p.label),
                datasets: [
                  { label: 'Boys', data: parityData.map((p) => p.boys), backgroundColor: '#2563eb', borderRadius: 5 },
                  { label: 'Girls', data: parityData.map((p) => p.girls), backgroundColor: '#ec4899', borderRadius: 5 },
                ],
              }}
              options={{
                ...commonOpts,
                scales: {
                  y: { beginAtZero: true, ticks: { font: { size: 10 } } },
                  x: { grid: { display: false }, ticks: { font: { size: 10 } } },
                },
              }}
            />
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h3 className="text-xs font-black text-slate-800 flex items-center gap-1.5">
                <FiTrendingUp className="text-emerald-600" />
                Subject Proficiency Variance ({subjectPerf.length} Subjects)
              </h3>
              <p className="text-[10.5px] text-slate-500">Mean percentage comparison across Forms &amp; Subjects</p>
            </div>
            <Link href="/dashboard/exams/stream-battle" className="text-[10.5px] font-extrabold text-emerald-700 hover:underline">
              Stream Battle →
            </Link>
          </div>
          <div className="h-56">
            <Bar
              data={{
                labels: (subjectPerf.length > 0 ? subjectPerf : formPerf.map((f) => ({ name: f.form, avg: f.avg }))).slice(0, 10).map((x) => x.name),
                datasets: [
                  {
                    label: 'Mean Score (%)',
                    data: (subjectPerf.length > 0 ? subjectPerf : formPerf.map((f) => ({ name: f.form, avg: f.avg }))).slice(0, 10).map((x) => x.avg),
                    backgroundColor: '#10b981',
                    borderRadius: 6,
                  },
                ],
              }}
              options={{
                ...commonOpts,
                plugins: { ...commonOpts.plugins, legend: { display: false } },
                scales: {
                  y: { beginAtZero: true, max: 100, ticks: { callback: (v: any) => `${v}%`, font: { size: 10 } } },
                  x: { grid: { display: false }, ticks: { font: { size: 9.5 } } },
                },
              }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
