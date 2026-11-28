'use client';
import React, { useMemo, useState } from 'react';
import { Bar, Doughnut } from 'react-chartjs-2';
import {
  FiDollarSign, FiSmartphone, FiTrendingUp, FiShield, FiUsers,
  FiPackage, FiArchive, FiBook, FiActivity, FiCheckCircle, FiLock, FiUnlock,
  FiClock, FiHeart, FiFileText, FiAward
} from 'react-icons/fi';
import { PrincipalReportPayload, fmtKES, fmtKESDecimal, fmtCompactKES, fmtDate } from './types';

interface FinanceOpsProps {
  payload: PrincipalReportPayload;
  computed: any;
  showCharts: boolean;
  activeLens: string;
  onAction: (actionPayload: any) => Promise<void>;
  onOpenGovernanceModal: (tab?: 'locks' | 'targets' | 'intervention') => void;
  onInspectTable: (tableName: string) => void;
}

export function FinanceAndOpsPairs({
  payload,
  computed,
  showCharts,
  activeLens,
  onAction,
  onOpenGovernanceModal,
  onInspectTable,
}: FinanceOpsProps) {
  const [finSearch, setFinSearch] = useState('');
  const [opsTab, setOpsTab] = useState<'health' | 'leaveouts' | 'biometrics' | 'audit'>('health');

  // Fee method breakdown
  const feeMethodBreakdown = useMemo(() => {
    const map: Record<string, { count: number; amount: number }> = {};
    (computed.filteredFeePayments || []).forEach((p: any) => {
      const m = p.payment_method || 'Cash';
      if (!map[m]) map[m] = { count: 0, amount: 0 };
      map[m].count += 1;
      map[m].amount += Number(p.amount || 0);
    });
    return Object.entries(map).sort((a, b) => b[1].amount - a[1].amount);
  }, [computed.filteredFeePayments]);

  const feeChartData = useMemo(() => ({
    labels: feeMethodBreakdown.map(([k]) => k),
    datasets: [{
      data: feeMethodBreakdown.map(([, v]) => v.amount),
      backgroundColor: ['#059669', '#2563eb', '#7c3aed', '#d97706', '#0891b2'],
      borderColor: '#ffffff',
      borderWidth: 2,
    }],
  }), [feeMethodBreakdown]);

  const cashflowChartData = useMemo(() => ({
    labels: ['Fee Receipts', 'Remedial Fees', 'Other Income', 'Expenses', 'Payroll Gross'],
    datasets: [{
      label: 'KES Amount',
      data: [
        computed.fin.totalFees,
        computed.fin.totalRemedial,
        computed.fin.otherIncome,
        computed.fin.totalExpenses,
        computed.payrollTotals.gross,
      ],
      backgroundColor: ['#10b981', '#06b6d4', '#3b82f6', '#f97316', '#8b5cf6'],
      borderRadius: 6,
    }],
  }), [computed.fin, computed.payrollTotals]);

  const recentFeeReceipts = useMemo(() => {
    const q = finSearch.trim().toLowerCase();
    return (computed.filteredFeePayments || [])
      .filter((p: any) => {
        if (!q) return true;
        const stu = payload.students.find((s) => s.id === p.student_id);
        const text = `${stu?.first_name || ''} ${stu?.last_name || ''} ${p.payment_method || ''} ${p.mpesa_receipt || ''} ${p.receipt_number || ''}`.toLowerCase();
        return text.includes(q);
      })
      .slice(0, 10);
  }, [computed.filteredFeePayments, payload.students, finSearch]);

  const showPairD = activeLens === 'master' || activeLens === 'fees';
  const showPairE = activeLens === 'master' || activeLens === 'finance';
  const showPairFG = activeLens === 'master' || activeLens === 'hr';
  const showPairH = activeLens === 'master' || activeLens === 'ops';

  return (
    <div className="space-y-4">
      {/* ════════════════════════════════════════════════════════════════════════
          PAIR D (SIDE-BY-SIDE): FEE COLLECTIONS & STRUCTURES vs M-PESA & KCB TELEMETRY
      ════════════════════════════════════════════════════════════════════════ */}
      {showPairD && <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        {/* LEFT PANEL: Fee Payments, Structures, Allocations & Remedial */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden flex flex-col">
          <div className="px-4 py-3 bg-gradient-to-r from-emerald-50/90 via-teal-50/50 to-white border-b border-slate-200 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="w-7 h-7 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shadow-2xs">
                <FiDollarSign size={14} />
              </span>
              <div>
                <h3 className="text-xs font-black text-slate-800 uppercase tracking-wider">
                  VII. School Fee Collections, Vote-Heads & Remedial Revenue
                </h3>
                <p className="text-[10px] text-slate-500 font-medium">
                  {payload.feePayments.length} Total Fee Receipts · {payload.feeStructures.length} Fee Structures · {payload.remedialPayments.length} Remedial Receipts
                </p>
              </div>
            </div>
            <button
              onClick={() => onInspectTable('school_fee_payments')}
              className="px-2.5 py-1 text-[11px] font-bold bg-white hover:bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-xl shadow-2xs"
            >
              Inspect Ledger
            </button>
          </div>

          <div className="p-4 space-y-3 flex-1">
            {/* Top Mini KPI Row */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <div className="p-2.5 rounded-xl bg-emerald-50/80 border border-emerald-200/70">
                <div className="text-[9px] font-black text-emerald-700 uppercase">Scope Collected</div>
                <div className="text-sm font-black text-emerald-900 tabular-nums">{fmtKES(computed.fin.totalFees)}</div>
                <div className="text-[9px] text-emerald-600">{computed.filteredFeePayments.length} receipts</div>
              </div>
              <div className="p-2.5 rounded-xl bg-teal-50/80 border border-teal-200/70">
                <div className="text-[9px] font-black text-teal-700 uppercase">Remedial Fees</div>
                <div className="text-sm font-black text-teal-900 tabular-nums">{fmtKES(computed.fin.totalRemedial)}</div>
                <div className="text-[9px] text-teal-600">{payload.remedialPayments.length} payments</div>
              </div>
              <div className="p-2.5 rounded-xl bg-blue-50/80 border border-blue-200/70">
                <div className="text-[9px] font-black text-blue-700 uppercase">Annual Expected</div>
                <div className="text-sm font-black text-blue-900 tabular-nums">{fmtCompactKES(computed.fin.expectedTermTarget)}</div>
                <div className="text-[9px] text-blue-600">{payload.feeStructures.length} structure rows</div>
              </div>
              <div className="p-2.5 rounded-xl bg-amber-50/80 border border-amber-200/70">
                <div className="text-[9px] font-black text-amber-700 uppercase">Waivers / Bursary</div>
                <div className="text-sm font-black text-amber-900 tabular-nums">
                  {fmtCompactKES(computed.fin.waiversTotal + computed.fin.bursariesTotal)}
                </div>
                <div className="text-[9px] text-amber-600">
                  {payload.feeWaivers.length}w · {payload.bursaries.length}b · {payload.scholarships.length}s
                </div>
              </div>
            </div>

            {/* Chart + Payment Methods & Vote Heads Side-by-Side */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
              {showCharts && feeMethodBreakdown.length > 0 && (
                <div className="md:col-span-5 h-32">
                  <Doughnut
                    data={feeChartData}
                    options={{
                      responsive: true,
                      maintainAspectRatio: false,
                      plugins: { legend: { position: 'right', labels: { boxWidth: 8, font: { size: 9 } } } },
                    }}
                  />
                </div>
              )}

              <div className={showCharts && feeMethodBreakdown.length > 0 ? 'md:col-span-7 space-y-1.5' : 'md:col-span-12 space-y-1.5'}>
                <div className="text-[10px] font-black uppercase text-slate-500">Vote Heads & Payment Channels</div>
                <div className="flex flex-wrap gap-1.5">
                  {payload.voteHeads.map((vh: any) => (
                    <span
                      key={vh.id}
                      style={{ borderColor: `${vh.color || '#cbd5e1'}55`, color: vh.color || '#334155' }}
                      className="px-2 py-0.5 rounded-lg bg-slate-50 border text-[10px] font-bold"
                    >
                      {vh.name} ({vh.code})
                    </span>
                  ))}
                </div>
                <div className="grid grid-cols-2 gap-1.5 pt-1">
                  {feeMethodBreakdown.map(([method, info]) => (
                    <div key={method} className="flex items-center justify-between px-2 py-1 rounded-lg bg-slate-50 border border-slate-200/70 text-[11px]">
                      <span className="font-bold text-slate-700">{method} ({info.count})</span>
                      <span className="font-black text-emerald-700 tabular-nums">{fmtKES(info.amount)}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Filterable Fee Receipts Mini Grid */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-black uppercase text-slate-500">Latest Fee Receipts</span>
                <input
                  value={finSearch}
                  onChange={(e) => setFinSearch(e.target.value)}
                  placeholder="Filter receipt / student..."
                  className="px-2.5 py-1 text-[11px] bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-emerald-500 w-44"
                />
              </div>
              <div className="overflow-x-auto border border-slate-200 rounded-xl max-h-48 overflow-y-auto">
                <table className="w-full text-[11px]">
                  <thead className="sticky top-0 bg-slate-50 border-b border-slate-200 text-[9px] font-black uppercase text-slate-500">
                    <tr>
                      <th className="py-1.5 px-2.5 text-left">Date</th>
                      <th className="py-1.5 px-2.5 text-left">Student</th>
                      <th className="py-1.5 px-2.5 text-left">Method</th>
                      <th className="py-1.5 px-2.5 text-left">Ref</th>
                      <th className="py-1.5 px-2.5 text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {recentFeeReceipts.map((p: any) => {
                      const stu = payload.students.find((s) => s.id === p.student_id);
                      return (
                        <tr key={p.id} className="hover:bg-emerald-50/40">
                          <td className="py-1.5 px-2.5 text-slate-500 whitespace-nowrap">{fmtDate(p.payment_date)}</td>
                          <td className="py-1.5 px-2.5 font-bold text-slate-800">{stu ? `${stu.first_name} ${stu.last_name}` : `#${p.student_id}`}</td>
                          <td className="py-1.5 px-2.5 text-slate-600">{p.payment_method || 'Cash'}</td>
                          <td className="py-1.5 px-2.5 font-mono text-[10px] text-slate-500">{p.mpesa_receipt || p.receipt_number || p.reference_number || '—'}</td>
                          <td className="py-1.5 px-2.5 text-right font-black text-emerald-700 tabular-nums">{fmtKES(p.amount)}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT PANEL: Live M-Pesa & KCB STK Digital Collection Gateway */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden flex flex-col">
          <div className="px-4 py-3 bg-gradient-to-r from-green-50/90 via-emerald-50/60 to-white border-b border-slate-200 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="w-7 h-7 rounded-xl bg-green-100 text-green-700 flex items-center justify-center shadow-2xs">
                <FiSmartphone size={14} />
              </span>
              <div>
                <h3 className="text-xs font-black text-slate-800 uppercase tracking-wider">
                  VIII. M-Pesa & Bank Gateway Telemetry
                </h3>
                <p className="text-[10px] text-slate-500 font-medium">
                  Confirmed Mobile Receipts ({payload.mpesaSummary.totalCount.toLocaleString()} total gateway attempts · {payload.kcbTransactions.length} KCB bank logs)
                </p>
              </div>
            </div>
            <button
              onClick={() => onInspectTable('school_mpesa_transactions')}
              className="px-2.5 py-1 text-[11px] font-bold bg-white hover:bg-green-50 text-green-700 border border-green-200 rounded-xl shadow-2xs"
            >
              View Ledger ({payload.mpesaSummary.totalCount.toLocaleString()})
            </button>
          </div>

          <div className="p-4 space-y-3 flex-1 flex flex-col">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <div className="p-2.5 rounded-xl bg-emerald-50/80 border border-emerald-200/70">
                <div className="text-[9px] font-black text-emerald-700 uppercase">Confirmed Paid</div>
                <div className="text-sm font-black text-emerald-900 tabular-nums">{fmtKES(payload.mpesaSummary.completedAmount)}</div>
                <div className="text-[9px] text-emerald-600">{payload.mpesaSummary.completedCount.toLocaleString()} receipts verified</div>
              </div>
              <div className="p-2.5 rounded-xl bg-green-50/80 border border-green-200/70">
                <div className="text-[9px] font-black text-green-700 uppercase">Gateway Total</div>
                <div className="text-sm font-black text-green-900 tabular-nums">{payload.mpesaSummary.totalCount.toLocaleString()} txns</div>
                <div className="text-[9px] text-green-600">{fmtKES(payload.mpesaSummary.totalAmount)} initiated</div>
              </div>
              <div className="p-2.5 rounded-xl bg-amber-50/80 border border-amber-200/70">
                <div className="text-[9px] font-black text-amber-700 uppercase">Processing</div>
                <div className="text-sm font-black text-amber-900 tabular-nums">{payload.mpesaSummary.processingCount.toLocaleString()}</div>
                <div className="text-[9px] text-amber-600">Awaiting Callback</div>
              </div>
              <div className="p-2.5 rounded-xl bg-rose-50/80 border border-rose-200/70">
                <div className="text-[9px] font-black text-rose-700 uppercase">Cancelled / Fail</div>
                <div className="text-sm font-black text-rose-900 tabular-nums">{payload.mpesaSummary.failedCount.toLocaleString()}</div>
                <div className="text-[9px] text-rose-600">User Timeout</div>
              </div>
            </div>

            <div className="overflow-x-auto border border-slate-200 rounded-xl flex-1 max-h-64 overflow-y-auto">
              <table className="w-full text-[11px]">
                <thead className="sticky top-0 bg-slate-50 border-b border-slate-200 text-[9px] font-black uppercase text-slate-500">
                  <tr>
                    <th className="py-1.5 px-2.5 text-left">Account / Student</th>
                    <th className="py-1.5 px-2.5 text-left">Phone</th>
                    <th className="py-1.5 px-2.5 text-right">Amount</th>
                    <th className="py-1.5 px-2.5 text-left">Receipt / Desc</th>
                    <th className="py-1.5 px-2.5 text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {payload.mpesaTransactions.slice(0, 15).map((tx: any) => (
                    <tr key={tx.id} className="hover:bg-green-50/30">
                      <td className="py-1.5 px-2.5 font-bold text-slate-800">{tx.account_reference || `STU-${tx.student_id || '—'}`}</td>
                      <td className="py-1.5 px-2.5 font-mono text-[10px] text-slate-600">{tx.phone_number || '—'}</td>
                      <td className="py-1.5 px-2.5 text-right font-black text-slate-900 tabular-nums">{fmtKES(tx.amount)}</td>
                      <td className="py-1.5 px-2.5 text-[10px] text-slate-500 truncate max-w-[140px]">
                        {tx.mpesa_receipt || tx.result_desc || '—'}
                      </td>
                      <td className="py-1.5 px-2.5 text-center">
                        <span className={`px-1.5 py-0.5 rounded-md text-[9px] font-black ${
                          /complete|success|paid/i.test(String(tx.status || ''))
                            ? 'bg-emerald-100 text-emerald-800'
                            : /process|pend/i.test(String(tx.status || ''))
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-slate-100 text-slate-600'
                        }`}>
                          {tx.status || '—'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>}

      {/* ════════════════════════════════════════════════════════════════════════
          PAIR E (SIDE-BY-SIDE): INCOMES, EXPENSES & BUDGETS vs BANKS, P&L & eTIMS
      ════════════════════════════════════════════════════════════════════════ */}
      {showPairE && <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        {/* LEFT PANEL: Other Income, Approved Expenses & Budget Execution */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden flex flex-col">
          <div className="px-4 py-3 bg-gradient-to-r from-blue-50/90 via-indigo-50/60 to-white border-b border-slate-200 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="w-7 h-7 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center shadow-2xs">
                <FiTrendingUp size={14} />
              </span>
              <div>
                <h3 className="text-xs font-black text-slate-800 uppercase tracking-wider">
                  IX. Institutional Incomes, Expenditure & Budget Execution
                </h3>
                <p className="text-[10px] text-slate-500 font-medium">
                  Non-Fee Incomes, Operating Expenses &amp; Vote Utilization ({payload.budgetHeads.length} Active Vote Heads)
                </p>
              </div>
            </div>
            <button
              onClick={() => onInspectTable('school_budget_votes')}
              className="px-2.5 py-1 text-[11px] font-bold bg-white hover:bg-blue-50 text-blue-700 border border-blue-200 rounded-xl shadow-2xs"
            >
              Inspect Budget
            </button>
          </div>

          <div className="p-4 space-y-3 flex-1">
            {showCharts && (
              <div className="h-36 bg-slate-50/70 rounded-xl p-2 border border-slate-200/70">
                <Bar
                  data={cashflowChartData}
                  options={{
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: { legend: { display: false } },
                    scales: { y: { beginAtZero: true, ticks: { font: { size: 9 } } }, x: { ticks: { font: { size: 9 } } } },
                  }}
                />
              </div>
            )}

            {/* Income vs Expense Side-to-Side Lists */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="rounded-xl border border-emerald-200/70 bg-emerald-50/30 p-3">
                <div className="text-[10px] font-black uppercase text-emerald-800 mb-2 flex justify-between">
                  <span>Non-Fee Incomes & Capitation</span>
                  <span>{fmtKES(computed.fin.otherIncome)}</span>
                </div>
                <div className="space-y-1.5 max-h-36 overflow-y-auto">
                  {payload.incomes.length === 0 && payload.incomeRecords.length === 0 ? (
                    <p className="text-[11px] text-slate-400 italic">No non-fee income records.</p>
                  ) : (
                    [...payload.incomes, ...payload.incomeRecords].map((inc: any, i: number) => (
                      <div key={inc.id || i} className="p-2 rounded-lg bg-white border border-emerald-200/60 text-[11px]">
                        <div className="flex justify-between font-bold text-slate-800">
                          <span>{inc.income_name || inc.category || inc.income_type || 'Income'}</span>
                          <span className="text-emerald-700 tabular-nums">{fmtKES(inc.amount)}</span>
                        </div>
                        <div className="text-[10px] text-slate-500 mt-0.5 line-clamp-1">{inc.notes || inc.description || inc.received_by}</div>
                      </div>
                    ))
                  )}
                </div>
              </div>

              <div className="rounded-xl border border-orange-200/70 bg-orange-50/30 p-3">
                <div className="text-[10px] font-black uppercase text-orange-800 mb-2 flex justify-between">
                  <span>Approved Expenditure Register</span>
                  <span>{fmtKES(computed.fin.totalExpenses)}</span>
                </div>
                <div className="space-y-1.5 max-h-36 overflow-y-auto">
                  {payload.expenses.length === 0 ? (
                    <p className="text-[11px] text-slate-400 italic">No expense entries recorded.</p>
                  ) : (
                    payload.expenses.map((exp: any) => (
                      <div key={exp.id} className="p-2 rounded-lg bg-white border border-orange-200/60 text-[11px]">
                        <div className="flex justify-between font-bold text-slate-800">
                          <span>{exp.title || 'Expense'} ({exp.reference_number || 'PV'})</span>
                          <span className="text-orange-700 tabular-nums">{fmtKES(exp.amount)}</span>
                        </div>
                        <div className="text-[10px] text-slate-500 mt-0.5 flex justify-between">
                          <span className="truncate max-w-[140px]">{exp.description || '—'}</span>
                          <span>By {exp.approved_by || 'Admin'}</span>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>

            {/* Budget Votes Utilization */}
            <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3 space-y-2">
              <div className="flex items-center justify-between text-[10px] font-black uppercase text-slate-600">
                <span>Budget Vote Utilization Summary</span>
                <span>{payload.budgetHeads.length} Active Vote Heads Configured</span>
              </div>
              {payload.budgetVotes.map((bv: any) => {
                const budgetAmt = Number(bv.budget_amount || bv.allocated_amount || 0);
                const actualAmt = Number(bv.actual_amount || bv.spent_amount || 0);
                const pct = budgetAmt > 0 ? Math.min(100, Math.round((actualAmt / budgetAmt) * 100)) : 0;
                return (
                  <div key={bv.id} className="bg-white p-2 rounded-lg border border-slate-200/70">
                    <div className="flex justify-between text-xs font-bold text-slate-800 mb-1">
                      <span>{bv.vote_name} ({bv.category} · {bv.academic_year})</span>
                      <span className="tabular-nums">{fmtKES(actualAmt)} / {fmtKES(budgetAmt)} ({pct}%)</span>
                    </div>
                    <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full ${pct >= 90 ? 'bg-amber-500' : 'bg-blue-600'}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* RIGHT PANEL: Consolidated Financial Statement, Bank Accounts, Finance Notes & eTIMS */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden flex flex-col">
          <div className="px-4 py-3 bg-gradient-to-r from-indigo-50/90 via-slate-50/60 to-white border-b border-slate-200 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="w-7 h-7 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center shadow-2xs">
                <FiFileText size={14} />
              </span>
              <div>
                <h3 className="text-xs font-black text-slate-800 uppercase tracking-wider">
                  X. Financial Statements, Bank Accounts & KRA eTIMS Compliance
                </h3>
                <p className="text-[10px] text-slate-500 font-medium">
                  {payload.bankAccounts.length} Active Bank Accounts · IPSAS Financial Notes ({payload.financeNotes.length}) · KRA eTIMS Compliance
                </p>
              </div>
            </div>
            <button
              onClick={() => onInspectTable('finance_notes')}
              className="px-2.5 py-1 text-[11px] font-bold bg-white hover:bg-indigo-50 text-indigo-700 border border-indigo-200 rounded-xl shadow-2xs"
            >
              Inspect Finance
            </button>
          </div>

          <div className="p-4 space-y-3 flex-1">
            {/* Live Computed Income & Expenditure Executive Statement */}
            <div className="rounded-xl border border-indigo-200/80 bg-gradient-to-br from-indigo-50/40 to-white p-3">
              <div className="flex items-center justify-between text-[10px] font-black uppercase text-indigo-800 mb-2">
                <span>Consolidated Operational Financial Summary (P&amp;L)</span>
                {payload.financeYears[0] && (
                  <span className="px-2 py-0.5 rounded bg-indigo-100 text-indigo-800">FY {payload.financeYears[0].year_label}</span>
                )}
              </div>
              <div className="divide-y divide-slate-200/70 text-xs">
                {[
                  { label: 'Total School Fee Receipts (All Methods)', val: computed.fin.allTimeFees, cls: 'text-emerald-700' },
                  { label: 'Remedial & Holiday Tuition Receipts', val: computed.fin.totalRemedial, cls: 'text-emerald-700' },
                  { label: 'Other Institutional Income (Bus Hire / Misc)', val: computed.fin.otherIncome, cls: 'text-blue-700' },
                  { label: 'Total Recognized Cash Inflows', val: computed.fin.totalInflowsAllTime, cls: 'text-slate-900 font-black', bold: true },
                  { label: 'Less: Approved Operating Expenses', val: -computed.fin.totalExpenses, cls: 'text-orange-700' },
                  { label: 'Less: Gross Staff Payroll Cost', val: -computed.payrollTotals.gross, cls: 'text-purple-700' },
                  { label: 'Less: Unpaid Supplier Invoices (Payables)', val: -computed.storeTotals.supplierDebt, cls: 'text-rose-700' },
                  { label: 'Net Institutional Operating Balance', val: computed.fin.netAllTimePosition, cls: computed.fin.netAllTimePosition >= 0 ? 'text-emerald-800 font-black' : 'text-rose-700 font-black', bold: true },
                ].map((row) => (
                  <div key={row.label} className={`py-1.5 flex justify-between ${row.bold ? 'bg-indigo-50/40 px-2 rounded' : 'px-1'}`}>
                    <span className={row.bold ? 'font-black text-slate-800' : 'text-slate-600'}>{row.label}</span>
                    <span className={`tabular-nums ${row.cls}`}>{fmtKES(row.val)}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Bank Accounts + KRA eTIMS Side-by-Side */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-2.5">
                <div className="text-[10px] font-black uppercase text-slate-600 mb-1.5">
                  School Bank Accounts ({payload.bankAccounts.length})
                </div>
                <div className="space-y-1.5 max-h-32 overflow-y-auto">
                  {payload.bankAccounts.map((b: any) => (
                    <div key={b.id} className="p-2 rounded-lg bg-white border border-slate-200/70 text-[11px]">
                      <div className="flex justify-between font-bold text-slate-800">
                        <span>{b.bank_name} · {b.account_name}</span>
                        <span className="text-[9px] px-1.5 py-0.5 rounded bg-amber-100 text-amber-800">{b.reconciliation_status || 'Pending'}</span>
                      </div>
                      <div className="flex justify-between text-[10px] text-slate-500 mt-0.5 tabular-nums">
                        <span>A/C: {b.account_number}</span>
                        <span>Bank: {fmtKES(b.bank_balance)}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-2.5 space-y-2">
                <div className="text-[10px] font-black uppercase text-slate-600">KRA eTIMS & Statutory Returns</div>
                {payload.etimsConfig ? (
                  <div className="p-2 rounded-lg bg-white border border-slate-200 text-[11px] space-y-1">
                    <div className="flex justify-between">
                      <span className="text-slate-500">VSCU Status:</span>
                      <span className="font-black text-emerald-700">{payload.etimsConfig.vscu_status || 'Active'}</span>
                    </div>
                    <div className="grid grid-cols-3 gap-1 pt-1 text-center text-[9px] font-black">
                      <div className="p-1 rounded bg-emerald-50 text-emerald-800">PAYE: {payload.etimsConfig.paye_status}</div>
                      <div className="p-1 rounded bg-blue-50 text-blue-800">NSSF: {payload.etimsConfig.nssf_status}</div>
                      <div className="p-1 rounded bg-purple-50 text-purple-800">SHA: {payload.etimsConfig.nhif_sha_status}</div>
                    </div>
                  </div>
                ) : (
                  <p className="text-[11px] text-slate-400 italic">No eTIMS record</p>
                )}
                {payload.financeNotes.length > 0 && (
                  <div className="text-[10px] text-slate-600 bg-white p-2 rounded-lg border border-slate-200">
                    <div className="font-black text-slate-700 mb-0.5">IPSAS / Finance Notes ({payload.financeNotes.length})</div>
                    {payload.financeNotes.slice(0, 3).map((fn: any) => (
                      <div key={fn.id} className="flex justify-between">
                        <span>Note {fn.note_number}: {fn.row_label}</span>
                        <span className="font-bold tabular-nums">{fmtKES(fn.current_amount)}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>}

      {/* ════════════════════════════════════════════════════════════════════════
          PAIR F (SIDE-BY-SIDE): PAYROLL & STATUTORY vs HUMAN CAPITAL & SUBJECT STAFF
      ════════════════════════════════════════════════════════════════════════ */}
      {showPairFG && <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        {/* LEFT PANEL: Payroll & Statutory Register */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden flex flex-col">
          <div className="px-4 py-3 bg-gradient-to-r from-violet-50/90 via-purple-50/50 to-white border-b border-slate-200 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="w-7 h-7 rounded-xl bg-violet-100 text-violet-700 flex items-center justify-center shadow-2xs">
                <FiUsers size={14} />
              </span>
              <div>
                <h3 className="text-xs font-black text-slate-800 uppercase tracking-wider">
                  XI. Payroll Register & Statutory Deductions
                </h3>
                <p className="text-[10px] text-slate-500 font-medium">
                  {payload.payroll.length} Processed Payroll Entries · PAYE, NHIF/SHA, NSSF &amp; Net Pay Register
                </p>
              </div>
            </div>
            <button
              onClick={() => onInspectTable('school_payroll')}
              className="px-2.5 py-1 text-[11px] font-bold bg-white hover:bg-violet-50 text-violet-700 border border-violet-200 rounded-xl shadow-2xs"
            >
              Inspect Payroll
            </button>
          </div>

          <div className="p-4 space-y-3 flex-1">
            <div className="grid grid-cols-3 gap-2">
              <div className="p-2.5 rounded-xl bg-violet-50/80 border border-violet-200/70">
                <div className="text-[9px] font-black text-violet-700 uppercase">Gross Payroll</div>
                <div className="text-sm font-black text-violet-900 tabular-nums">{fmtKES(computed.payrollTotals.gross)}</div>
              </div>
              <div className="p-2.5 rounded-xl bg-amber-50/80 border border-amber-200/70">
                <div className="text-[9px] font-black text-amber-700 uppercase">Total Deductions</div>
                <div className="text-sm font-black text-amber-900 tabular-nums">{fmtKESDecimal(computed.payrollTotals.deductions)}</div>
              </div>
              <div className="p-2.5 rounded-xl bg-emerald-50/80 border border-emerald-200/70">
                <div className="text-[9px] font-black text-emerald-700 uppercase">Net Disbursed</div>
                <div className="text-sm font-black text-emerald-900 tabular-nums">{fmtKESDecimal(computed.payrollTotals.net)}</div>
              </div>
            </div>

            <div className="overflow-x-auto border border-slate-200 rounded-xl">
              <table className="w-full text-[11px]">
                <thead className="bg-slate-50 border-b border-slate-200 text-[9px] font-black uppercase text-slate-500">
                  <tr>
                    <th className="py-2 px-2.5 text-left">Staff Member</th>
                    <th className="py-2 px-2.5 text-left">Period</th>
                    <th className="py-2 px-2.5 text-right">Gross</th>
                    <th className="py-2 px-2.5 text-right">PAYE</th>
                    <th className="py-2 px-2.5 text-right">NHIF</th>
                    <th className="py-2 px-2.5 text-right">NSSF</th>
                    <th className="py-2 px-2.5 text-right">Net Pay</th>
                    <th className="py-2 px-2.5 text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {payload.payroll.length === 0 ? (
                    <tr><td colSpan={8} className="py-6 text-center text-slate-400 italic">No payroll runs recorded.</td></tr>
                  ) : payload.payroll.map((pr: any) => (
                    <tr key={pr.id} className="hover:bg-violet-50/40">
                      <td className="py-2 px-2.5 font-bold text-slate-800">
                        <div>{pr.staff_name}</div>
                        <div className="text-[9px] text-slate-400">{pr.staff_type}</div>
                      </td>
                      <td className="py-2 px-2.5 text-slate-600">{pr.pay_period}</td>
                      <td className="py-2 px-2.5 text-right tabular-nums">{fmtKES(pr.gross_pay)}</td>
                      <td className="py-2 px-2.5 text-right tabular-nums text-amber-700">{Number(pr.paye || 0).toLocaleString()}</td>
                      <td className="py-2 px-2.5 text-right tabular-nums text-slate-600">{Number(pr.nhif || 0).toLocaleString()}</td>
                      <td className="py-2 px-2.5 text-right tabular-nums text-slate-600">{Number(pr.nssf || 0).toLocaleString()}</td>
                      <td className="py-2 px-2.5 text-right font-black text-emerald-700 tabular-nums">{Number(pr.net_pay || 0).toLocaleString()}</td>
                      <td className="py-2 px-2.5 text-center">
                        <span className="px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[9px] font-black">{pr.status}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* RIGHT PANEL: Teachers, Support Staff & Subject Allocations */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden flex flex-col">
          <div className="px-4 py-3 bg-gradient-to-r from-sky-50/90 via-blue-50/50 to-white border-b border-slate-200 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="w-7 h-7 rounded-xl bg-sky-100 text-sky-700 flex items-center justify-center shadow-2xs">
                <FiAward size={14} />
              </span>
              <div>
                <h3 className="text-xs font-black text-slate-800 uppercase tracking-wider">
                  XII. Human Capital, Teaching Faculty & Subject Load
                </h3>
                <p className="text-[10px] text-slate-500 font-medium">
                  {payload.teachers.length} TSC/Regular Teachers · {payload.supportTeachers.length} Support Teachers · {payload.subjectTeachers.length} Subject Allocations
                </p>
              </div>
            </div>
            <button
              onClick={() => onInspectTable('school_teachers')}
              className="px-2.5 py-1 text-[11px] font-bold bg-white hover:bg-sky-50 text-sky-700 border border-sky-200 rounded-xl shadow-2xs"
            >
              Staff Roster
            </button>
          </div>

          <div className="p-4 space-y-2.5 flex-1">
            <div className="overflow-x-auto border border-slate-200 rounded-xl max-h-60 overflow-y-auto">
              <table className="w-full text-[11px]">
                <thead className="sticky top-0 bg-slate-50 border-b border-slate-200 text-[9px] font-black uppercase text-slate-500">
                  <tr>
                    <th className="py-1.5 px-2.5 text-left">Name</th>
                    <th className="py-1.5 px-2.5 text-left">TSC / ID</th>
                    <th className="py-1.5 px-2.5 text-left">Specialization</th>
                    <th className="py-1.5 px-2.5 text-center">Assigned Subj</th>
                    <th className="py-1.5 px-2.5 text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {payload.teachers.map((t: any) => {
                    const assignedCount = payload.subjectTeachers.filter((st) => st.teacher_id === t.id && st.is_active !== false).length;
                    return (
                      <tr key={`t-${t.id}`} className="hover:bg-sky-50/40">
                        <td className="py-1.5 px-2.5 font-bold text-slate-800">{t.first_name} {t.last_name}</td>
                        <td className="py-1.5 px-2.5 font-mono text-[10px] text-slate-500">{t.tsc_number || t.staff_no || '—'}</td>
                        <td className="py-1.5 px-2.5 text-slate-600">{t.specialization || t.qualification || '—'}</td>
                        <td className="py-1.5 px-2.5 text-center font-black text-indigo-700">{assignedCount}</td>
                        <td className="py-1.5 px-2.5 text-center">
                          <span className="px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[9px] font-black">{t.status || 'Active'}</span>
                        </td>
                      </tr>
                    );
                  })}
                  {payload.supportTeachers.map((st: any) => (
                    <tr key={`st-${st.id}`} className="bg-amber-50/20 hover:bg-amber-50/40">
                      <td className="py-1.5 px-2.5 font-bold text-slate-800">{st.first_name} {st.last_name} <span className="text-[9px] text-amber-700">(Support)</span></td>
                      <td className="py-1.5 px-2.5 font-mono text-[10px] text-slate-500">{st.staff_no || '—'}</td>
                      <td className="py-1.5 px-2.5 text-slate-600">{st.qualification || st.contract_type} · Base {fmtKES(st.basic_salary)}</td>
                      <td className="py-1.5 px-2.5 text-center text-slate-400">—</td>
                      <td className="py-1.5 px-2.5 text-center">
                        <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 text-[9px] font-black">{st.status || 'Active'}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>}

      {/* ════════════════════════════════════════════════════════════════════════
          PAIR G (SIDE-BY-SIDE): FIXED ASSETS & LIBRARY vs STORES, STOCK & LPO PAYABLES
      ════════════════════════════════════════════════════════════════════════ */}
      {showPairFG && <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        {/* LEFT PANEL: Fixed Assets, Classrooms & Library Catalog */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden flex flex-col">
          <div className="px-4 py-3 bg-gradient-to-r from-amber-50/90 via-yellow-50/50 to-white border-b border-slate-200 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="w-7 h-7 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shadow-2xs">
                <FiPackage size={14} />
              </span>
              <div>
                <h3 className="text-xs font-black text-slate-800 uppercase tracking-wider">
                  XIII. Fixed Assets, Library Holdings & Physical Facilities
                </h3>
                <p className="text-[10px] text-slate-500 font-medium">
                  {payload.assets.length} Fixed Assets · {payload.libraryBooks.length} Library Titles · {payload.classrooms.length} Rooms &amp; Labs
                </p>
              </div>
            </div>
            <button
              onClick={() => onInspectTable('school_assets')}
              className="px-2.5 py-1 text-[11px] font-bold bg-white hover:bg-amber-50 text-amber-700 border border-amber-200 rounded-xl shadow-2xs"
            >
              Assets Registry
            </button>
          </div>

          <div className="p-4 space-y-3 flex-1">
            <div className="grid grid-cols-3 gap-2">
              <div className="p-2.5 rounded-xl bg-amber-50/80 border border-amber-200/70">
                <div className="text-[9px] font-black text-amber-700 uppercase">Current Valuation</div>
                <div className="text-sm font-black text-amber-900 tabular-nums">{fmtKES(computed.assetTotals.currentValue)}</div>
                <div className="text-[9px] text-amber-600">Orig Cost: {fmtKES(computed.assetTotals.purchaseValue)}</div>
              </div>
              <div className="p-2.5 rounded-xl bg-purple-50/80 border border-purple-200/70">
                <div className="text-[9px] font-black text-purple-700 uppercase">Library Copies</div>
                <div className="text-sm font-black text-purple-900 tabular-nums">{computed.assetTotals.libraryCopies} Books</div>
                <div className="text-[9px] text-purple-600">{payload.libraryBooks.length} Catalog Titles</div>
              </div>
              <div className="p-2.5 rounded-xl bg-sky-50/80 border border-sky-200/70">
                <div className="text-[9px] font-black text-sky-700 uppercase">Rooms / Labs</div>
                <div className="text-sm font-black text-sky-900 tabular-nums">{payload.classrooms.length} Spaces</div>
                <div className="text-[9px] text-sky-600">Capacity {payload.classrooms.reduce((s, c) => s + Number(c.capacity || 0), 0)} seats</div>
              </div>
            </div>

            <div className="overflow-x-auto border border-slate-200 rounded-xl">
              <table className="w-full text-[11px]">
                <thead className="bg-slate-50 border-b border-slate-200 text-[9px] font-black uppercase text-slate-500">
                  <tr>
                    <th className="py-1.5 px-2.5 text-left">Type / Item</th>
                    <th className="py-1.5 px-2.5 text-left">Location / Code</th>
                    <th className="py-1.5 px-2.5 text-right">Qty / Cap</th>
                    <th className="py-1.5 px-2.5 text-right">Unit / Current</th>
                    <th className="py-1.5 px-2.5 text-center">Condition</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {payload.assets.map((a: any) => (
                    <tr key={`ast-${a.id}`} className="hover:bg-amber-50/30">
                      <td className="py-1.5 px-2.5 font-bold text-slate-800">{a.asset_name} <span className="text-[9px] text-amber-700">(Asset)</span></td>
                      <td className="py-1.5 px-2.5 text-slate-500">{a.location} · {a.asset_code}</td>
                      <td className="py-1.5 px-2.5 text-right font-bold">{a.quantity || 1}</td>
                      <td className="py-1.5 px-2.5 text-right font-black text-amber-800 tabular-nums">{fmtKES(Number(a.current_value || 0) * Number(a.quantity || 1))}</td>
                      <td className="py-1.5 px-2.5 text-center"><span className="px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[9px] font-black">{a.condition}</span></td>
                    </tr>
                  ))}
                  {payload.libraryBooks.map((b: any) => (
                    <tr key={`lib-${b.id}`} className="hover:bg-purple-50/30">
                      <td className="py-1.5 px-2.5 font-bold text-slate-800">{b.title} <span className="text-[9px] text-purple-700">(Library)</span></td>
                      <td className="py-1.5 px-2.5 text-slate-500">Shelf {b.shelf_location} · {b.isbn}</td>
                      <td className="py-1.5 px-2.5 text-right font-bold">{b.available_copies}/{b.total_copies}</td>
                      <td className="py-1.5 px-2.5 text-right text-slate-500">{b.author}</td>
                      <td className="py-1.5 px-2.5 text-center"><span className="px-1.5 py-0.5 rounded bg-purple-100 text-purple-800 text-[9px] font-black">{b.condition}</span></td>
                    </tr>
                  ))}
                  {payload.classrooms.slice(0, 4).map((c: any) => (
                    <tr key={`rm-${c.id}`} className="hover:bg-sky-50/30">
                      <td className="py-1.5 px-2.5 font-bold text-slate-800">{c.room_name} <span className="text-[9px] text-sky-700">(Facility)</span></td>
                      <td className="py-1.5 px-2.5 text-slate-500">{c.room_code} · {c.room_type}</td>
                      <td className="py-1.5 px-2.5 text-right font-bold">{c.capacity} seats</td>
                      <td className="py-1.5 px-2.5 text-right text-slate-500">Floor {c.floor ?? 0}</td>
                      <td className="py-1.5 px-2.5 text-center"><span className="px-1.5 py-0.5 rounded bg-sky-100 text-sky-800 text-[9px] font-black">Active</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* RIGHT PANEL: Store Inventory, Issuances, LPOs & Supplier Payables */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden flex flex-col">
          <div className="px-4 py-3 bg-gradient-to-r from-orange-50/90 via-amber-50/50 to-white border-b border-slate-200 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="w-7 h-7 rounded-xl bg-orange-100 text-orange-700 flex items-center justify-center shadow-2xs">
                <FiArchive size={14} />
              </span>
              <div>
                <h3 className="text-xs font-black text-slate-800 uppercase tracking-wider">
                  XIV. Store Stock Inventory, Issuances & Supplier Payables
                </h3>
                <p className="text-[10px] text-slate-500 font-medium">
                  {payload.storeItems.length} Stock Items · {payload.storeIssuances.length} Issuances · {payload.purchaseOrders.length} Purchase Orders · {payload.supplierInvoices.length} Invoices
                </p>
              </div>
            </div>
            <button
              onClick={() => onInspectTable('school_store_issuances')}
              className="px-2.5 py-1 text-[11px] font-bold bg-white hover:bg-orange-50 text-orange-700 border border-orange-200 rounded-xl shadow-2xs"
            >
              Inspect Stores
            </button>
          </div>

          <div className="p-4 space-y-3 flex-1">
            <div className="grid grid-cols-3 gap-2">
              <div className="p-2.5 rounded-xl bg-orange-50/80 border border-orange-200/70">
                <div className="text-[9px] font-black text-orange-700 uppercase">Store Valuation</div>
                <div className="text-sm font-black text-orange-900 tabular-nums">{fmtKES(computed.storeTotals.stockValue)}</div>
              </div>
              <div className="p-2.5 rounded-xl bg-blue-50/80 border border-blue-200/70">
                <div className="text-[9px] font-black text-blue-700 uppercase">LPO Volume</div>
                <div className="text-sm font-black text-blue-900 tabular-nums">{fmtKES(computed.storeTotals.lpoTotal)}</div>
              </div>
              <div className="p-2.5 rounded-xl bg-rose-50/80 border border-rose-200/70">
                <div className="text-[9px] font-black text-rose-700 uppercase">Supplier Unpaid</div>
                <div className="text-sm font-black text-rose-900 tabular-nums">{fmtKES(computed.storeTotals.supplierDebt)}</div>
              </div>
            </div>

            <div className="overflow-x-auto border border-slate-200 rounded-xl max-h-56 overflow-y-auto">
              <table className="w-full text-[11px]">
                <thead className="sticky top-0 bg-slate-50 border-b border-slate-200 text-[9px] font-black uppercase text-slate-500">
                  <tr>
                    <th className="py-1.5 px-2.5 text-left">Record</th>
                    <th className="py-1.5 px-2.5 text-left">Ref / Store Location</th>
                    <th className="py-1.5 px-2.5 text-right">Qty / Balance</th>
                    <th className="py-1.5 px-2.5 text-right">Value / Amount</th>
                    <th className="py-1.5 px-2.5 text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {payload.storeItems.map((si: any) => (
                    <tr key={`si-${si.id}`} className="hover:bg-orange-50/30">
                      <td className="py-1.5 px-2.5 font-bold text-slate-800">{si.item_name} <span className="text-[9px] text-orange-700">(Stock)</span></td>
                      <td className="py-1.5 px-2.5 text-slate-500">{si.location} · {si.supplier}</td>
                      <td className="py-1.5 px-2.5 text-right font-bold">{si.quantity} {si.unit}</td>
                      <td className="py-1.5 px-2.5 text-right font-black text-slate-900 tabular-nums">{fmtKES(Number(si.quantity || 0) * Number(si.unit_price || 0))}</td>
                      <td className="py-1.5 px-2.5 text-center">
                        <span className={`px-1.5 py-0.5 rounded text-[9px] font-black ${
                          Number(si.quantity) <= Number(si.reorder_level || 0) ? 'bg-rose-100 text-rose-800' : 'bg-emerald-100 text-emerald-800'
                        }`}>
                          {Number(si.quantity) <= Number(si.reorder_level || 0) ? 'Reorder' : 'In Stock'}
                        </span>
                      </td>
                    </tr>
                  ))}
                  {payload.storeIssuances.map((iss: any) => (
                    <tr key={`iss-${iss.id}`} className="hover:bg-amber-50/30">
                      <td className="py-1.5 px-2.5 font-bold text-slate-800">{iss.item_name} <span className="text-[9px] text-blue-700">(Issued)</span></td>
                      <td className="py-1.5 px-2.5 text-slate-500">{iss.issuance_number} · To {iss.issued_to} ({iss.department})</td>
                      <td className="py-1.5 px-2.5 text-right">{iss.quantity} {iss.unit}</td>
                      <td className="py-1.5 px-2.5 text-right font-bold tabular-nums">{fmtKES(iss.total_value)}</td>
                      <td className="py-1.5 px-2.5 text-center"><span className="px-1.5 py-0.5 rounded bg-blue-100 text-blue-800 text-[9px] font-black">{iss.status || 'Issued'}</span></td>
                    </tr>
                  ))}
                  {payload.supplierInvoices.map((inv: any) => (
                    <tr key={`inv-${inv.id}`} className="bg-rose-50/20">
                      <td className="py-1.5 px-2.5 font-bold text-slate-800">{inv.invoice_number} <span className="text-[9px] text-rose-700">(Payable)</span></td>
                      <td className="py-1.5 px-2.5 text-slate-500">Due {fmtDate(inv.due_date)}</td>
                      <td className="py-1.5 px-2.5 text-right text-slate-500">VAT {fmtKES(inv.vat_amount)}</td>
                      <td className="py-1.5 px-2.5 text-right font-black text-rose-700 tabular-nums">{fmtKES(inv.balance)}</td>
                      <td className="py-1.5 px-2.5 text-center"><span className="px-1.5 py-0.5 rounded bg-rose-100 text-rose-800 text-[9px] font-black">{inv.status}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>}

      {/* ════════════════════════════════════════════════════════════════════════
          PAIR H (SIDE-BY-SIDE): SCHEMES, TOPICS & TIMETABLE vs WELFARE, HEALTH, BIOMETRICS & AUDIT
      ════════════════════════════════════════════════════════════════════════ */}
      {showPairH && <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        {/* LEFT PANEL: Curriculum Schemes, 471 Topics, Timetable & Lock/Release Status */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden flex flex-col">
          <div className="px-4 py-3 bg-gradient-to-r from-teal-50/90 via-cyan-50/50 to-white border-b border-slate-200 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="w-7 h-7 rounded-xl bg-teal-100 text-teal-700 flex items-center justify-center shadow-2xs">
                <FiBook size={14} />
              </span>
              <div>
                <h3 className="text-xs font-black text-slate-800 uppercase tracking-wider">
                  XV. Curriculum Schemes, Syllabus Coverage & Exam Governance
                </h3>
                <p className="text-[10px] text-slate-500 font-medium">
                  {payload.schemesOfWork.length} Schemes · {payload.schemeWeeks.length} Weeks · {payload.schemeLessons.length} Lessons · {payload.topics.length} Topics · {payload.timetableEntries.length} Timetable Slots
                </p>
              </div>
            </div>
            <button
              onClick={() => onOpenGovernanceModal('locks')}
              className="px-2.5 py-1 text-[11px] font-bold bg-white hover:bg-teal-50 text-teal-700 border border-teal-200 rounded-xl shadow-2xs flex items-center gap-1"
            >
              <FiLock size={11} /> Governance
            </button>
          </div>

          <div className="p-4 space-y-3 flex-1">
            <div className="grid grid-cols-4 gap-2">
              <div className="p-2 rounded-xl bg-teal-50/70 border border-teal-200/70 text-center">
                <div className="text-sm font-black text-teal-900 tabular-nums">{payload.topics.length}</div>
                <div className="text-[9px] font-bold text-teal-700 uppercase">KICD Topics</div>
              </div>
              <div className="p-2 rounded-xl bg-blue-50/70 border border-blue-200/70 text-center">
                <div className="text-sm font-black text-blue-900 tabular-nums">{payload.schemeLessons.length}</div>
                <div className="text-[9px] font-bold text-blue-700 uppercase">Scheme Lessons</div>
              </div>
              <div className="p-2 rounded-xl bg-indigo-50/70 border border-indigo-200/70 text-center">
                <div className="text-sm font-black text-indigo-900 tabular-nums">{payload.timetableEntries.length}</div>
                <div className="text-[9px] font-bold text-indigo-700 uppercase">Timetable Slots</div>
              </div>
              <div className="p-2 rounded-xl bg-emerald-50/70 border border-emerald-200/70 text-center">
                <div className="text-sm font-black text-emerald-900 tabular-nums">{payload.reportCardLayouts.length}</div>
                <div className="text-[9px] font-bold text-emerald-700 uppercase">Report Layouts</div>
              </div>
            </div>

            {/* Schemes of Work + 1-click Approve */}
            <div className="space-y-1.5">
              <div className="text-[10px] font-black uppercase text-slate-500">Schemes of Work Approval Queue</div>
              {payload.schemesOfWork.map((sch: any) => {
                const sub = payload.subjects.find((s) => s.id === sch.subject_id);
                const frm = payload.forms.find((f) => f.id === sch.form_id);
                const tch = payload.teachers.find((t) => t.id === sch.teacher_id);
                const isApproved = /approved/i.test(String(sch.status || '')) || /approved/i.test(String(sch.hod_status || ''));
                return (
                  <div key={sch.id} className="flex items-center justify-between p-2 rounded-xl border border-slate-200 bg-slate-50/50 text-xs">
                    <div>
                      <span className="font-bold text-slate-800">{sub?.subject_name || `Subject #${sch.subject_id}`}</span>
                      <span className="text-[10px] text-slate-500 ml-1.5">
                        {frm?.form_name || `Form #${sch.form_id}`} · {tch ? `${tch.first_name} ${tch.last_name}` : 'Staff'} · {sch.total_weeks || 0} wks / {sch.total_lessons || 0} lsn
                      </span>
                    </div>
                    {isApproved ? (
                      <span className="px-2 py-0.5 rounded-lg bg-emerald-100 text-emerald-800 text-[10px] font-black flex items-center gap-1">
                        <FiCheckCircle size={10} /> Approved
                      </span>
                    ) : (
                      <button
                        onClick={() => onAction({ action: 'approveScheme', id: sch.id, hod_status: 'approved' })}
                        className="px-2.5 py-1 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-[10px] font-bold"
                      >
                        Approve Scheme
                      </button>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Active Exam Locks & Releases Status Strip */}
            <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-2.5 text-[11px]">
              <div className="flex items-center justify-between font-black text-[10px] uppercase text-slate-600 mb-1">
                <span>Marks Locks & Portal Result Releases</span>
                <span>{payload.marksLock.length} locks · {payload.reportReleases.length} releases</span>
              </div>
              {payload.marksLock.length === 0 && payload.reportReleases.length === 0 ? (
                <p className="text-slate-500">No form/exam locks set yet. Use <strong>Governance</strong> button to lock or publish results.</p>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {payload.marksLock.slice(0, 4).map((lk: any) => (
                    <span key={lk.id} className="px-2 py-0.5 rounded bg-white border border-slate-200 font-bold text-[10px]">
                      {lk.is_locked ? <FiLock className="inline mr-1 text-rose-600" size={9} /> : <FiUnlock className="inline mr-1 text-emerald-600" size={9} />}
                      Form #{lk.form_id} · {lk.exam_type}
                    </span>
                  ))}
                  {payload.reportReleases.slice(0, 4).map((rel: any) => (
                    <span key={rel.id} className="px-2 py-0.5 rounded bg-emerald-50 border border-emerald-200 font-bold text-[10px] text-emerald-800">
                      Released: Form #{rel.form_id} · {rel.exam_type}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* RIGHT PANEL: Student Health, Clinic, Leave-Outs, Biometrics, Admissions & Audit Log */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden flex flex-col">
          <div className="px-4 py-3 bg-gradient-to-r from-pink-50/90 via-rose-50/50 to-white border-b border-slate-200 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="w-7 h-7 rounded-xl bg-pink-100 text-pink-700 flex items-center justify-center shadow-2xs">
                <FiHeart size={14} />
              </span>
              <div>
                <h3 className="text-xs font-black text-slate-800 uppercase tracking-wider">
                  XVI. Student Welfare, Clinic, Leave-Outs, Biometrics & Audit Log
                </h3>
                <p className="text-[10px] text-slate-500 font-medium">
                  Clinic ({payload.clinicVisits.length}) · Health ({payload.healthRecords.length}) · Leave-Outs ({payload.leaveOuts.length}) · Admissions ({payload.admissions.length}) · Audit ({payload.auditLog.length})
                </p>
              </div>
            </div>
          </div>

          <div className="p-3 space-y-2.5 flex-1 flex flex-col">
            {/* Compact Tab Bar */}
            <div className="flex flex-wrap gap-1 bg-slate-100 p-1 rounded-xl">
              {[
                { k: 'health', l: `Clinic & Health (${payload.clinicVisits.length + payload.healthRecords.length})` },
                { k: 'leaveouts', l: `Leave-Outs (${payload.leaveOuts.length})` },
                { k: 'biometrics', l: `Biometric & Admissions (${payload.biometricLogs.length + payload.admissions.length})` },
                { k: 'audit', l: `Audit & Portal (${payload.auditLog.length})` },
              ].map((t) => (
                <button
                  key={t.k}
                  onClick={() => setOpsTab(t.k as any)}
                  className={`px-2.5 py-1 text-[10px] font-bold rounded-lg transition-all ${
                    opsTab === t.k ? 'bg-white text-pink-800 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {t.l}
                </button>
              ))}
            </div>

            <div className="overflow-y-auto max-h-56 space-y-1.5 flex-1">
              {opsTab === 'health' && (
                <>
                  {payload.clinicVisits.map((cv: any) => {
                    const stu = payload.students.find((s) => s.id === cv.student_id);
                    return (
                      <div key={`cv-${cv.id}`} className="p-2 rounded-xl border border-pink-200/70 bg-pink-50/20 text-[11px]">
                        <div className="flex justify-between font-bold text-slate-800">
                          <span>🏥 {stu ? `${stu.first_name} ${stu.last_name}` : `Student #${cv.student_id}`} — {cv.diagnosis || cv.complaint}</span>
                          <span className="text-[10px] text-slate-500">{fmtDate(cv.visit_date)}</span>
                        </div>
                        <div className="text-[10px] text-slate-600 mt-0.5">
                          Rx: {cv.treatment || cv.medication_given || 'Observation'} · Attended by {cv.attended_by || 'Nurse'}
                        </div>
                      </div>
                    );
                  })}
                  {payload.healthRecords.map((hr: any) => {
                    const stu = payload.students.find((s) => s.id === hr.student_id);
                    return (
                      <div key={`hr-${hr.id}`} className="p-2 rounded-xl border border-slate-200 bg-white text-[11px] flex justify-between">
                        <div>
                          <span className="font-bold text-slate-800">{stu ? `${stu.first_name} ${stu.last_name}` : `Student #${hr.student_id}`}</span>
                          <span className="text-slate-500 ml-1.5">Blood: {hr.blood_group || '—'} · Allergy: {hr.allergies || 'None'}</span>
                        </div>
                        <span className="text-[10px] font-bold text-rose-700">{hr.current_medications || hr.chronic_conditions || 'Cleared'}</span>
                      </div>
                    );
                  })}
                </>
              )}

              {opsTab === 'leaveouts' && (
                payload.leaveOuts.map((lo: any) => {
                  const stu = payload.students.find((s) => s.id === lo.student_id);
                  return (
                    <div key={lo.id} className="p-2 rounded-xl border border-slate-200 bg-white text-[11px]">
                      <div className="flex justify-between font-bold text-slate-800">
                        <span>{stu ? `${stu.first_name} ${stu.last_name}` : `Student #${lo.student_id}`} ({lo.reason})</span>
                        <span className={`px-1.5 py-0.5 rounded text-[9px] font-black ${
                          lo.status === 'Out' ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'
                        }`}>{lo.status || 'Out'}</span>
                      </div>
                      <div className="text-[10px] text-slate-500 mt-0.5">
                        QR: {lo.qr_code || '—'} · Authorized by {lo.teacher_name || 'Teacher'} · {fmtDate(lo.time_left)}
                      </div>
                    </div>
                  );
                })
              )}

              {opsTab === 'biometrics' && (
                <>
                  {payload.admissions.map((ad: any) => (
                    <div key={`ad-${ad.id}`} className="p-2 rounded-xl border border-indigo-200 bg-indigo-50/30 text-[11px]">
                      <div className="flex justify-between font-bold text-slate-800">
                        <span>📝 Admission {ad.reference_number}: {ad.student_first_name} {ad.student_last_name}</span>
                        <span className="text-indigo-700">{ad.county} / {ad.previous_school}</span>
                      </div>
                    </div>
                  ))}
                  {payload.biometricLogs.map((bl: any) => (
                    <div key={`bl-${bl.id}`} className="p-2 rounded-xl border border-slate-200 bg-white text-[11px] flex justify-between">
                      <span className="font-bold text-slate-800">{bl.matched_name || bl.verify_label || 'Terminal Ping'} ({bl.punch_direction})</span>
                      <span className="text-[10px] text-slate-500">{fmtDate(bl.punch_time)}</span>
                    </div>
                  ))}
                </>
              )}

              {opsTab === 'audit' && (
                payload.auditLog.slice(0, 20).map((al: any) => (
                  <div key={al.id} className="p-2 rounded-xl border border-slate-200 bg-white text-[11px] flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <span className="font-bold text-slate-800">{al.action}</span>
                      <span className="text-slate-500 ml-1.5">by {al.actor_name || 'System'} ({al.actor_role || 'user'})</span>
                    </div>
                    <span className="text-[10px] text-slate-400 whitespace-nowrap">{fmtDate(al.created_at)}</span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>}

      {/* ════════════════════════════════════════════════════════════════════════
          PAIR I (SIDE-BY-SIDE): FORM FEE STRUCTURE VS ARREARS & KCSE REGISTRATIONS
      ════════════════════════════════════════════════════════════════════════ */}
      {(showPairD || showPairE) && (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
          {/* LEFT: Form-by-Form Fee Expectations vs Collections */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden flex flex-col">
            <div className="px-4 py-3 bg-gradient-to-r from-emerald-50/90 via-cyan-50/50 to-white border-b border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="w-7 h-7 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shadow-2xs">
                  <FiDollarSign size={14} />
                </span>
                <div>
                  <h3 className="text-xs font-black text-slate-800 uppercase tracking-wider">
                    XVII. Class-by-Class Fee Billing, Collections &amp; Balances
                  </h3>
                  <p className="text-[10px] text-slate-500 font-medium">
                    Annual Fee Structures across Active Classes · Actual Payments vs Expected Revenue
                  </p>
                </div>
              </div>
            </div>
            <div className="p-4 overflow-x-auto flex-1">
              <table className="w-full text-[11px]">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-[9px] font-black uppercase text-slate-500">
                    <th className="py-2 px-2.5 text-left">Form / Grade</th>
                    <th className="py-2 px-2.5 text-right">Roll</th>
                    <th className="py-2 px-2.5 text-right">Fee / Yr</th>
                    <th className="py-2 px-2.5 text-right">Expected</th>
                    <th className="py-2 px-2.5 text-right">Collected</th>
                    <th className="py-2 px-2.5 text-right">Balance</th>
                    <th className="py-2 px-2.5 text-right">Rate</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {payload.forms
                    .map((frm: any) => {
                      const stuInForm = payload.students.filter((s) => s.form_id === frm.id);
                      const structAmt = payload.feeStructures
                        .filter((fs) => fs.form_id === frm.id)
                        .reduce((s, fs) => s + Number(fs.amount || 0), 0);
                      if (stuInForm.length === 0 && structAmt === 0) return null;
                      const expected = structAmt * stuInForm.length;
                      const stuIds = new Set(stuInForm.map((s) => s.id));
                      const collected = payload.feePayments
                        .filter((fp) => stuIds.has(fp.student_id))
                        .reduce((s, fp) => s + Number(fp.amount || 0), 0);
                      const balance = Math.max(0, expected - collected);
                      const pct = expected > 0 ? Math.min(100, (collected / expected) * 100) : 0;
                      return (
                        <tr key={frm.id} className="hover:bg-emerald-50/30">
                          <td className="py-2 px-2.5 font-bold text-slate-800">{frm.form_name}</td>
                          <td className="py-2 px-2.5 text-right tabular-nums">{stuInForm.length}</td>
                          <td className="py-2 px-2.5 text-right tabular-nums text-slate-600">{fmtKES(structAmt)}</td>
                          <td className="py-2 px-2.5 text-right tabular-nums font-semibold">{fmtKES(expected)}</td>
                          <td className="py-2 px-2.5 text-right tabular-nums font-black text-emerald-700">{fmtKES(collected)}</td>
                          <td className="py-2 px-2.5 text-right tabular-nums font-bold text-rose-700">{fmtKES(balance)}</td>
                          <td className="py-2 px-2.5 text-right font-black tabular-nums">{pct.toFixed(1)}%</td>
                        </tr>
                      );
                    })
                    .filter(Boolean)}
                </tbody>
              </table>
            </div>
          </div>

          {/* RIGHT: 8-4-4 KNEC Subject Registrations & Official Report Templates */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden flex flex-col">
            <div className="px-4 py-3 bg-gradient-to-r from-indigo-50/90 via-purple-50/50 to-white border-b border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="w-7 h-7 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center shadow-2xs">
                  <FiCheckCircle size={14} />
                </span>
                <div>
                  <h3 className="text-xs font-black text-slate-800 uppercase tracking-wider">
                    XVIII. KNEC 8-4-4 Registrations, Expenses Categories &amp; Report Formats
                  </h3>
                  <p className="text-[10px] text-slate-500 font-medium">
                    {payload.studentSubjects844.length} Registered KNEC Subjects · {payload.reportCardLayouts.length} Official Report Layouts · {payload.expenseCategories.length} Expense Vote Categories
                  </p>
                </div>
              </div>
            </div>
            <div className="p-4 space-y-3 flex-1">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3">
                  <div className="text-[10px] font-black uppercase text-slate-600 mb-2">
                    8-4-4 KNEC Candidates Registered Subjects ({payload.studentSubjects844.length})
                  </div>
                  <div className="space-y-1 max-h-36 overflow-y-auto text-[11px]">
                    {Object.entries(
                      payload.studentSubjects844.reduce((acc: Record<string, number>, row: any) => {
                        const k = `${row.kcse_name || 'Subject'} (${row.kcse_code || '—'})`;
                        acc[k] = (acc[k] || 0) + 1;
                        return acc;
                      }, {})
                    ).map(([label, cnt]) => (
                      <div key={label} className="flex justify-between px-2 py-1 rounded bg-white border border-slate-200/70">
                        <span className="font-semibold text-slate-700">{label}</span>
                        <span className="font-black text-indigo-700">{cnt as number} std</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3 space-y-2">
                  <div className="text-[10px] font-black uppercase text-slate-600">
                    Active Report Card Layouts ({payload.reportCardLayouts.length})
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {payload.reportCardLayouts.map((ly: any) => (
                      <span
                        key={ly.id}
                        className={`px-2 py-0.5 rounded-lg border text-[10px] font-bold ${
                          ly.is_default ? 'bg-indigo-100 border-indigo-300 text-indigo-900' : 'bg-white border-slate-200 text-slate-700'
                        }`}
                      >
                        {ly.layout_name} {ly.is_default ? '★' : ''}
                      </span>
                    ))}
                  </div>
                  <div className="text-[10px] font-black uppercase text-slate-600 pt-1">
                    Chart of Expense Categories ({payload.expenseCategories.length})
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {payload.expenseCategories.map((ec: any) => (
                      <span key={ec.id} className="px-2 py-0.5 rounded bg-orange-50 border border-orange-200 text-orange-900 text-[10px] font-semibold">
                        {ec.icon || '📌'} {ec.category_name}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ════════════════════════════════════════════════════════════════════════
          PAIR J (SIDE-BY-SIDE): TIMETABLE SCHEDULE & TOPICS COVERAGE vs GOVERNANCE, ROLES & VOUCHERS
      ════════════════════════════════════════════════════════════════════════ */}
      {(showPairFG || showPairH) && (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
          {/* LEFT: Weekly Timetable Allocation & Curriculum Topics Coverage */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden flex flex-col">
            <div className="px-4 py-3 bg-gradient-to-r from-cyan-50/90 via-teal-50/50 to-white border-b border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="w-7 h-7 rounded-xl bg-cyan-100 text-cyan-700 flex items-center justify-center shadow-2xs">
                  <FiClock size={14} />
                </span>
                <div>
                  <h3 className="text-xs font-black text-slate-800 uppercase tracking-wider">
                    XIX. Weekly Master Timetable &amp; KICD Topics Bank
                  </h3>
                  <p className="text-[10px] text-slate-500 font-medium">
                    {payload.timetableEntries.length} Scheduled Lessons · {payload.timetablePeriods.length} Bell Periods · {payload.topics.length} Approved Syllabus Topics
                  </p>
                </div>
              </div>
            </div>
            <div className="p-4 space-y-3 flex-1">
              <div className="overflow-x-auto border border-slate-200 rounded-xl max-h-52 overflow-y-auto">
                <table className="w-full text-[11px]">
                  <thead className="sticky top-0 bg-slate-50 border-b border-slate-200 text-[9px] font-black uppercase text-slate-500">
                    <tr>
                      <th className="py-1.5 px-2.5 text-left">Day</th>
                      <th className="py-1.5 px-2.5 text-left">Form / Stream</th>
                      <th className="py-1.5 px-2.5 text-left">Subject</th>
                      <th className="py-1.5 px-2.5 text-left">Teacher</th>
                      <th className="py-1.5 px-2.5 text-center">Room</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {payload.timetableEntries.length === 0 ? (
                      <tr><td colSpan={5} className="py-4 text-center text-slate-400 italic">No timetable entries scheduled yet.</td></tr>
                    ) : payload.timetableEntries.map((tt: any) => {
                      const frm = payload.forms.find((f) => f.id === tt.form_id)?.form_name || `Form #${tt.form_id}`;
                      const strm = payload.streams.find((s) => s.id === tt.stream_id)?.stream_name || '';
                      const sub = payload.subjects.find((s) => s.id === tt.subject_id)?.subject_name || `Sub #${tt.subject_id}`;
                      const tch = payload.teachers.find((t) => t.id === tt.teacher_id);
                      return (
                        <tr key={tt.id} className="hover:bg-cyan-50/30">
                          <td className="py-1.5 px-2.5 font-bold text-slate-800">{tt.day_of_week} (P{tt.period_id})</td>
                          <td className="py-1.5 px-2.5 text-slate-600">{frm} {strm}</td>
                          <td className="py-1.5 px-2.5 font-semibold text-cyan-800">{sub}</td>
                          <td className="py-1.5 px-2.5 text-slate-600">{tch ? `${tch.first_name} ${tch.last_name}` : `Staff #${tt.teacher_id}`}</td>
                          <td className="py-1.5 px-2.5 text-center font-mono text-[10px]">{tt.room || '—'}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* RIGHT: System Users, Role Permissions, Portal Access & Document Numbering */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden flex flex-col">
            <div className="px-4 py-3 bg-gradient-to-r from-slate-50 via-indigo-50/50 to-white border-b border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="w-7 h-7 rounded-xl bg-slate-200 text-slate-700 flex items-center justify-center shadow-2xs">
                  <FiShield size={14} />
                </span>
                <div>
                  <h3 className="text-xs font-black text-slate-800 uppercase tracking-wider">
                    XX. Administration Accounts, Roles, Portal &amp; Voucher Series
                  </h3>
                  <p className="text-[10px] text-slate-500 font-medium">
                    {(payload.schoolUsers || []).length} Admin/Staff Logins · {payload.portalUsers.length} Parent/Student Portal Users · {payload.auditLogTotal ?? payload.auditLog.length} Total Audit Events
                  </p>
                </div>
              </div>
            </div>
            <div className="p-4 space-y-3 flex-1">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3">
                  <div className="text-[10px] font-black uppercase text-slate-600 mb-1.5">
                    Official Document Sequence Counters ({payload.documentCounters.length})
                  </div>
                  <div className="space-y-1 max-h-36 overflow-y-auto text-[11px]">
                    {payload.documentCounters.map((dc: any) => (
                      <div key={dc.id} className="flex justify-between px-2 py-1 rounded bg-white border border-slate-200/70">
                        <span className="font-semibold text-slate-700">{dc.doc_icon || '📄'} {dc.doc_label}</span>
                        <span className="font-mono font-black text-indigo-700">{dc.doc_prefix}{dc.counter}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3 space-y-2">
                  <div className="text-[10px] font-black uppercase text-slate-600">
                    Active Staff &amp; Portal Accounts
                  </div>
                  <div className="space-y-1 max-h-24 overflow-y-auto text-[11px]">
                    {(payload.schoolUsers || []).map((u: any) => (
                      <div key={u.id} className="flex justify-between px-2 py-1 rounded bg-white border border-slate-200/70">
                        <span className="font-bold text-slate-800">{u.full_name}</span>
                        <span className="px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-800 text-[9px] font-black uppercase">{u.role}</span>
                      </div>
                    ))}
                  </div>
                  <div className="text-[10px] font-bold text-slate-600 pt-1 border-t border-slate-200">
                    Portal Channels: <strong>{payload.chatRooms.length} Chat Rooms</strong> · <strong>{payload.portalUsers.length} Parent/Student Logins</strong> · <strong>{(payload.roleDefinitions || []).length} Role Profiles</strong>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
