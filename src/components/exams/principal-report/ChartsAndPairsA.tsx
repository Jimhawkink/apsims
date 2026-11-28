'use client';
import React, { useState, useMemo } from 'react';
import { Bar, Doughnut } from 'react-chartjs-2';
import {
  FiAward, FiTrendingUp, FiTrendingDown, FiUsers, FiAlertTriangle,
  FiBookOpen, FiSearch, FiColumns, FiEye, FiCheckCircle, FiShield,
  FiChevronLeft, FiChevronRight, FiSliders, FiMessageSquare, FiLayers, FiTarget
} from 'react-icons/fi';
import { GRADE_ORDER } from '@/lib/knec-grading';
import { GRADE_PALETTE, RUBRIC_PALETTE, PrincipalReportPayload, fmtDate } from './types';

function GradeBadge({ grade }: { grade: string }) {
  const p = GRADE_PALETTE[grade] || { color: '#475569', bg: '#f1f5f9', border: '#cbd5e1' };
  return (
    <span
      style={{ color: p.color, background: p.bg, borderColor: p.border }}
      className="inline-flex items-center px-2 py-0.5 rounded-lg border text-[11px] font-black tracking-wide"
    >
      {grade || '—'}
    </span>
  );
}

function RubricPill({ level }: { level: string }) {
  const p = RUBRIC_PALETTE[level] || { color: '#475569', bg: '#f1f5f9', border: '#cbd5e1', label: level };
  return (
    <span
      style={{ color: p.color, background: p.bg, borderColor: p.border }}
      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg border text-[10px] font-black"
    >
      <span style={{ background: p.color }} className="w-1.5 h-1.5 rounded-full" />
      {level}
    </span>
  );
}

interface PairsProps {
  payload: PrincipalReportPayload;
  computed: any;
  showCharts: boolean;
  onSelectStudent: (studentObj: any) => void;
  onSelectSubject: (subjectStat: any) => void;
  onOpenGovernanceModal: (tab?: 'locks' | 'targets' | 'intervention') => void;
  onAction: (actionPayload: any) => Promise<void>;
}

export function AcademicAndCbcPairs({
  payload,
  computed,
  showCharts,
  onSelectStudent,
  onSelectSubject,
  onOpenGovernanceModal,
  onAction,
}: PairsProps) {
  const [meritSearch, setMeritSearch] = useState('');
  const [meritFilter, setMeritFilter] = useState<'all' | 'top' | 'pass' | 'risk'>('all');
  const [meritPage, setMeritPage] = useState(0);
  const [showColMenu, setShowColMenu] = useState(false);
  const [visibleCols, setVisibleCols] = useState<Record<string, boolean>>({
    rank: true, adm: true, name: true, formStream: true, gender: true,
    subjectsCount: true, points: true, meanGrade: true, avg: true, fees: true, action: true,
  });

  const [cbcFilterLevel, setCbcFilterLevel] = useState<string>('ALL');
  const [cbcSearch, setCbcSearch] = useState('');

  // Paginated Merit List
  const filteredMerit = useMemo(() => {
    const q = meritSearch.trim().toLowerCase();
    return (computed.studentResults || []).filter((r: any) => {
      if (meritFilter === 'top' && !['A', 'A-', 'B+', 'B'].includes(r.mean.meanGrade)) return false;
      if (meritFilter === 'pass' && r.avg < 50) return false;
      if (meritFilter === 'risk' && r.avg >= 45 && GRADE_ORDER.indexOf(r.mean.meanGrade) < 8) return false;
      if (!q) return true;
      const fullName = `${r.student.first_name || ''} ${r.student.last_name || ''}`.toLowerCase();
      const adm = String(r.student.admission_number || r.student.admission_no || '').toLowerCase();
      return fullName.includes(q) || adm.includes(q) || r.formName.toLowerCase().includes(q);
    });
  }, [computed.studentResults, meritFilter, meritSearch]);

  const PAGE_SIZE = 10;
  const totalPages = Math.max(1, Math.ceil(filteredMerit.length / PAGE_SIZE));
  const pagedMerit = filteredMerit.slice(meritPage * PAGE_SIZE, (meritPage + 1) * PAGE_SIZE);

  // CBC filtered assessments & notes
  const filteredCbcAssessments = useMemo(() => {
    const q = cbcSearch.trim().toLowerCase();
    return (payload.cbcAssessments || []).filter((a: any) => {
      if (cbcFilterLevel !== 'ALL' && String(a.rubric_level || '').toUpperCase() !== cbcFilterLevel) return false;
      if (!q) return true;
      const stu = payload.students.find((s) => s.id === a.student_id);
      const sub = payload.subjects.find((s) => s.id === a.subject_id);
      const text = `${stu?.first_name || ''} ${stu?.last_name || ''} ${sub?.subject_name || ''} ${a.strand_name || ''} ${a.notes || ''}`.toLowerCase();
      return text.includes(q);
    });
  }, [payload.cbcAssessments, payload.students, payload.subjects, cbcFilterLevel, cbcSearch]);

  const gradeChartData = useMemo(() => ({
    labels: GRADE_ORDER,
    datasets: [{
      label: 'Candidates',
      data: GRADE_ORDER.map((g) => computed.gradeDist[g] || 0),
      backgroundColor: GRADE_ORDER.map((g) => GRADE_PALETTE[g]?.color || '#64748b'),
      borderRadius: 6,
    }],
  }), [computed.gradeDist]);

  const cbcDist = useMemo(() => {
    const d = { EE: 0, ME: 0, AE: 0, BE: 0 };
    (payload.cbcAssessments || []).forEach((a: any) => {
      const l = String(a.rubric_level || '').toUpperCase() as keyof typeof d;
      if (l in d) d[l]++;
    });
    return d;
  }, [payload.cbcAssessments]);

  const cbcDoughnutData = useMemo(() => ({
    labels: ['EE (Exceeds)', 'ME (Meets)', 'AE (Approaches)', 'BE (Below)'],
    datasets: [{
      data: [cbcDist.EE, cbcDist.ME, cbcDist.AE, cbcDist.BE],
      backgroundColor: ['#059669', '#2563eb', '#d97706', '#dc2626'],
      borderWidth: 2,
      borderColor: '#ffffff',
    }],
  }), [cbcDist]);

  return (
    <div className="space-y-4">
      {/* ════════════════════════════════════════════════════════════════════════
          PAIR A (SIDE-BY-SIDE): SUBJECT BENCHMARKS vs KNEC DISTRIBUTION & STREAMS
      ════════════════════════════════════════════════════════════════════════ */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        {/* LEFT PANEL: Subject Ranking & National Variance */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden flex flex-col">
          <div className="px-4 py-3 bg-gradient-to-r from-indigo-50/90 via-blue-50/60 to-white border-b border-slate-200 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="w-7 h-7 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center shadow-2xs">
                <FiBookOpen size={14} />
              </span>
              <div>
                <h3 className="text-xs font-black text-slate-800 uppercase tracking-wider">
                  I. 8-4-4 Subject Performance & National Benchmark
                </h3>
                <p className="text-[10px] text-slate-500 font-medium">
                  Click any subject row for teacher coverage, top students & syllabus topics ({computed.subjectStats.length} active subjects)
                </p>
              </div>
            </div>
            <button
              onClick={() => onOpenGovernanceModal('targets')}
              className="px-2.5 py-1 text-[11px] font-bold bg-white hover:bg-indigo-50 text-indigo-700 border border-indigo-200 rounded-xl shadow-2xs flex items-center gap-1"
            >
              <FiTarget size={11} /> Set Targets
            </button>
          </div>

          <div className="overflow-x-auto flex-1">
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-slate-50/90 border-b border-slate-200 text-[10px] font-black uppercase text-slate-500 tracking-wider">
                  <th className="py-2 px-3 text-left">#</th>
                  <th className="py-2 px-3 text-left">Subject</th>
                  <th className="py-2 px-3 text-left">Teacher</th>
                  <th className="py-2 px-3 text-right">Entries</th>
                  <th className="py-2 px-3 text-right">Mean %</th>
                  <th className="py-2 px-3 text-center">Grade</th>
                  <th className="py-2 px-3 text-right">Pass %</th>
                  <th className="py-2 px-3 text-right">vs Nat</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {computed.subjectStats.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-8 text-center text-slate-400 italic">
                      No 8-4-4 marks recorded for the selected term/filter.
                    </td>
                  </tr>
                ) : (
                  computed.subjectStats.map((sub: any, i: number) => (
                    <tr
                      key={sub.id}
                      onClick={() => onSelectSubject(sub)}
                      className="hover:bg-blue-50/40 transition-colors cursor-pointer"
                    >
                      <td className="py-2 px-3 font-bold text-slate-400 tabular-nums">{i + 1}</td>
                      <td className="py-2 px-3">
                        <div className="font-bold text-slate-800">{sub.subject_name}</div>
                        {sub.subject_code && <div className="text-[10px] text-slate-400">{sub.subject_code}</div>}
                      </td>
                      <td className="py-2 px-3 text-[11px] text-slate-600">{sub.teacherName || 'Unassigned'}</td>
                      <td className="py-2 px-3 text-right font-semibold text-slate-600 tabular-nums">{sub.count}</td>
                      <td className="py-2 px-3 text-right font-black text-slate-900 tabular-nums">{sub.avg.toFixed(1)}%</td>
                      <td className="py-2 px-3 text-center"><GradeBadge grade={sub.grade?.grade} /></td>
                      <td className={`py-2 px-3 text-right font-bold tabular-nums ${sub.passRate >= 50 ? 'text-emerald-600' : 'text-rose-600'}`}>
                        {sub.passRate.toFixed(0)}%
                      </td>
                      <td className="py-2 px-3 text-right tabular-nums">
                        <span className={`inline-flex items-center gap-0.5 text-[10px] font-black px-1.5 py-0.5 rounded-md ${
                          sub.national?.above ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
                        }`}>
                          {sub.national?.above ? <FiTrendingUp size={10} /> : <FiTrendingDown size={10} />}
                          {sub.national?.above ? '+' : ''}{sub.national?.gap}%
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* RIGHT PANEL: Grade Spread Chart + Form & Stream Side-by-Side Leaderboards */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden flex flex-col">
          <div className="px-4 py-3 bg-gradient-to-r from-sky-50/90 via-indigo-50/60 to-white border-b border-slate-200 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="w-7 h-7 rounded-xl bg-sky-100 text-sky-700 flex items-center justify-center shadow-2xs">
                <FiAward size={14} />
              </span>
              <div>
                <h3 className="text-xs font-black text-slate-800 uppercase tracking-wider">
                  II. KNEC Mean Grade Spread, Forms & Stream Comparison
                </h3>
                <p className="text-[10px] text-slate-500 font-medium">
                  {computed.studentResults.length} candidates graded · Gender split: M {computed.genderStats.M.avg.toFixed(1)}% vs F {computed.genderStats.F.avg.toFixed(1)}%
                </p>
              </div>
            </div>
            <button
              onClick={() => onOpenGovernanceModal('locks')}
              className="px-2.5 py-1 text-[11px] font-bold bg-white hover:bg-sky-50 text-sky-700 border border-sky-200 rounded-xl shadow-2xs flex items-center gap-1"
            >
              <FiShield size={11} /> Locks & Release
            </button>
          </div>

          <div className="p-4 space-y-4 flex-1">
            {showCharts && (
              <div className="h-40 bg-slate-50/70 rounded-xl p-2 border border-slate-200/70">
                <Bar
                  data={gradeChartData}
                  options={{
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: { legend: { display: false } },
                    scales: { y: { beginAtZero: true, ticks: { precision: 0, font: { size: 10 } } }, x: { ticks: { font: { size: 10 } } } },
                  }}
                />
              </div>
            )}

            {/* Mini Side-by-Side Form & Stream Grids inside the right card */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {/* Forms Mini Leaderboard */}
              <div className="bg-gradient-to-br from-slate-50/80 to-white rounded-xl border border-slate-200/80 p-3">
                <div className="text-[10px] font-black uppercase text-slate-500 tracking-wider mb-2 flex items-center justify-between">
                  <span>Form-by-Form Roll & Mean</span>
                  <span className="text-indigo-600">{computed.formStats.length} active</span>
                </div>
                <div className="space-y-1.5">
                  {computed.formStats.length === 0 ? (
                    <p className="text-[11px] text-slate-400 italic">No form marks in selected term</p>
                  ) : computed.formStats.map((fs: any) => (
                    <div key={fs.form.id} className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-white border border-slate-200/70 text-xs">
                      <div>
                        <span className="font-bold text-slate-800">{fs.form.form_name}</span>
                        <span className="text-[10px] text-slate-400 ml-1.5">({fs.count} roll)</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="font-black text-blue-700 tabular-nums">{fs.avg.toFixed(1)}%</span>
                        <GradeBadge grade={fs.grade?.grade} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Stream + Gender Mini Leaderboard */}
              <div className="bg-gradient-to-br from-slate-50/80 to-white rounded-xl border border-slate-200/80 p-3 space-y-2.5">
                <div className="text-[10px] font-black uppercase text-slate-500 tracking-wider flex items-center justify-between">
                  <span>Stream Leaderboard & Gender Equity</span>
                  <span className="text-emerald-600">Rank</span>
                </div>
                <div className="space-y-1.5">
                  {computed.streamStats.length === 0 ? (
                    <p className="text-[11px] text-slate-400 italic">No stream marks in selected term</p>
                  ) : computed.streamStats.map((ss: any, idx: number) => (
                    <div key={ss.stream.id} className={`flex items-center justify-between px-2.5 py-1.5 rounded-lg border text-xs ${
                      idx === 0 ? 'bg-amber-50/60 border-amber-200' : 'bg-white border-slate-200/70'
                    }`}>
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs">{idx === 0 ? '🏆' : `${idx + 1}.`}</span>
                        <span className="font-bold text-slate-800">{ss.stream.stream_name}</span>
                        <span className="text-[10px] text-slate-400">({ss.count})</span>
                      </div>
                      <div className="flex items-center gap-2 tabular-nums">
                        <span className="font-black text-slate-900">{ss.avg.toFixed(1)}%</span>
                        <span className="text-[10px] text-emerald-700 font-bold">{ss.passRate.toFixed(0)}% pass</span>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Gender Side-to-Side Badges */}
                <div className="grid grid-cols-2 gap-2 pt-1 border-t border-slate-200/70">
                  <div className="p-2 rounded-lg bg-blue-50/70 border border-blue-200/70 text-center">
                    <div className="text-[9px] font-black text-blue-700 uppercase">♂ Boys ({computed.genderStats.M.students})</div>
                    <div className="text-sm font-black text-blue-900 tabular-nums">{computed.genderStats.M.avg.toFixed(1)}%</div>
                    <div className="text-[9px] text-blue-600">{computed.genderStats.M.passRate.toFixed(0)}% Pass Rate</div>
                  </div>
                  <div className="p-2 rounded-lg bg-pink-50/70 border border-pink-200/70 text-center">
                    <div className="text-[9px] font-black text-pink-700 uppercase">♀ Girls ({computed.genderStats.F.students})</div>
                    <div className="text-sm font-black text-pink-900 tabular-nums">{computed.genderStats.F.avg.toFixed(1)}%</div>
                    <div className="text-[9px] text-pink-600">{computed.genderStats.F.passRate.toFixed(0)}% Pass Rate</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ════════════════════════════════════════════════════════════════════════
          PAIR B (SIDE-BY-SIDE): FULL MERIT DATAGRID vs AT-RISK & DISCIPLINE ENGINE
      ════════════════════════════════════════════════════════════════════════ */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        {/* LEFT (7 cols): Full Merit List with Search, Filters, Column Toggle & 360 Dossier Click */}
        <div className="xl:col-span-7 bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden flex flex-col">
          <div className="px-4 py-3 bg-gradient-to-r from-emerald-50/90 via-teal-50/50 to-white border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="w-7 h-7 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shadow-2xs">
                <FiUsers size={14} />
              </span>
              <div>
                <h3 className="text-xs font-black text-slate-800 uppercase tracking-wider">
                  III. Candidate Merit List & 360° Academic Register
                </h3>
                <p className="text-[10px] text-slate-500 font-medium">
                  Click any candidate for full Academic + CBC + Fee + Discipline + Health Dossier
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 relative">
              <div className="relative">
                <FiSearch className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" size={11} />
                <input
                  value={meritSearch}
                  onChange={(e) => { setMeritSearch(e.target.value); setMeritPage(0); }}
                  placeholder="Search candidate / adm..."
                  className="pl-7 pr-2.5 py-1 text-[11px] bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-emerald-600 w-44 text-slate-800"
                />
              </div>
              <button
                type="button"
                onClick={() => setShowColMenu((v) => !v)}
                className="px-2 py-1 text-[11px] font-bold bg-white border border-slate-200 rounded-xl hover:bg-slate-50 text-slate-700 flex items-center gap-1"
              >
                <FiColumns size={11} className="text-emerald-600" /> Columns
              </button>
              {showColMenu && (
                <div className="absolute right-0 top-full mt-1 w-48 bg-white border border-slate-200 rounded-xl shadow-xl p-2.5 z-40 text-[11px] space-y-1">
                  <div className="font-black text-slate-700 pb-1 border-b border-slate-100">Visible Columns</div>
                  {Object.keys(visibleCols).map((k) => (
                    <label key={k} className="flex items-center gap-2 cursor-pointer py-0.5 text-slate-600 hover:text-slate-900">
                      <input
                        type="checkbox"
                        checked={visibleCols[k]}
                        onChange={(e) => setVisibleCols((prev) => ({ ...prev, [k]: e.target.checked }))}
                        className="rounded border-slate-300 text-emerald-600"
                      />
                      <span className="capitalize">{k}</span>
                    </label>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Filter Pills */}
          <div className="px-4 py-2 bg-slate-50/80 border-b border-slate-200/80 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1 bg-slate-200/60 p-0.5 rounded-xl">
              {[
                { k: 'all', l: `All (${computed.studentResults.length})` },
                { k: 'top', l: 'A / B Honours' },
                { k: 'pass', l: 'Pass >=50%' },
                { k: 'risk', l: 'Watchlist <45%' },
              ].map((t) => (
                <button
                  key={t.k}
                  onClick={() => { setMeritFilter(t.k as any); setMeritPage(0); }}
                  className={`px-2 py-0.5 text-[10px] font-bold rounded-lg transition-all ${
                    meritFilter === t.k ? 'bg-white text-emerald-800 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {t.l}
                </button>
              ))}
            </div>
            <div className="text-[10px] font-bold text-slate-500">
              Showing {pagedMerit.length} of {filteredMerit.length} candidates
            </div>
          </div>

          <div className="overflow-x-auto flex-1">
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[10px] font-black uppercase text-slate-500 tracking-wider">
                  {visibleCols.rank && <th className="py-2 px-2.5 text-left">Rk</th>}
                  {visibleCols.adm && <th className="py-2 px-2.5 text-left">Adm</th>}
                  {visibleCols.name && <th className="py-2 px-2.5 text-left">Candidate</th>}
                  {visibleCols.formStream && <th className="py-2 px-2.5 text-left">Class</th>}
                  {visibleCols.gender && <th className="py-2 px-2 text-center">Sex</th>}
                  {visibleCols.subjectsCount && <th className="py-2 px-2 text-right">Subj</th>}
                  {visibleCols.points && <th className="py-2 px-2 text-right">Pts</th>}
                  {visibleCols.meanGrade && <th className="py-2 px-2 text-center">Grade</th>}
                  {visibleCols.avg && <th className="py-2 px-2.5 text-right">Mean %</th>}
                  {visibleCols.fees && <th className="py-2 px-2.5 text-right">Fee Paid</th>}
                  {visibleCols.action && <th className="py-2 px-2.5 text-center">360°</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {pagedMerit.length === 0 ? (
                  <tr>
                    <td colSpan={11} className="py-8 text-center text-slate-400 italic">
                      No ranked candidates match the current filter.
                    </td>
                  </tr>
                ) : (
                  pagedMerit.map((r: any, idx: number) => {
                    const globalRank = meritPage * PAGE_SIZE + idx + 1;
                    return (
                      <tr
                        key={r.student.id}
                        onClick={() => onSelectStudent(r.student)}
                        className={`hover:bg-emerald-50/40 cursor-pointer transition-colors ${globalRank <= 3 ? 'bg-amber-50/30' : ''}`}
                      >
                        {visibleCols.rank && (
                          <td className="py-2 px-2.5 font-black tabular-nums text-slate-700">
                            {globalRank === 1 ? '🥇' : globalRank === 2 ? '🥈' : globalRank === 3 ? '🥉' : `${globalRank}`}
                          </td>
                        )}
                        {visibleCols.adm && (
                          <td className="py-2 px-2.5 text-[11px] font-mono text-slate-500">
                            {r.student.admission_number || r.student.admission_no || '—'}
                          </td>
                        )}
                        {visibleCols.name && (
                          <td className="py-2 px-2.5 font-bold text-slate-800">
                            {r.student.first_name} {r.student.last_name}
                          </td>
                        )}
                        {visibleCols.formStream && (
                          <td className="py-2 px-2.5 text-[11px] text-slate-600">{r.formName} {r.streamName}</td>
                        )}
                        {visibleCols.gender && (
                          <td className="py-2 px-2 text-center text-[10px] font-bold text-slate-500">
                            {r.student.gender ? r.student.gender[0] : '—'}
                          </td>
                        )}
                        {visibleCols.subjectsCount && (
                          <td className="py-2 px-2 text-right tabular-nums text-slate-600">{r.processed.length}</td>
                        )}
                        {visibleCols.points && (
                          <td className="py-2 px-2 text-right font-black text-indigo-700 tabular-nums">{r.mean.totalPoints}</td>
                        )}
                        {visibleCols.meanGrade && (
                          <td className="py-2 px-2 text-center"><GradeBadge grade={r.mean.meanGrade} /></td>
                        )}
                        {visibleCols.avg && (
                          <td className="py-2 px-2.5 text-right font-black text-slate-900 tabular-nums">{r.avg.toFixed(1)}%</td>
                        )}
                        {visibleCols.fees && (
                          <td className="py-2 px-2.5 text-right text-[11px] font-semibold text-emerald-700 tabular-nums">
                            {r.feePaid > 0 ? `${Math.round(r.feePaid).toLocaleString()}` : '0'}
                          </td>
                        )}
                        {visibleCols.action && (
                          <td className="py-2 px-2.5 text-center">
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                              <FiEye size={10} /> Open
                            </span>
                          </td>
                        )}
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {totalPages > 1 && (
            <div className="px-4 py-2 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-xs">
              <span className="text-[11px] text-slate-500 font-semibold">Page {meritPage + 1} of {totalPages}</span>
              <div className="flex items-center gap-1">
                <button
                  disabled={meritPage === 0}
                  onClick={() => setMeritPage((p) => Math.max(0, p - 1))}
                  className="px-2 py-1 rounded-lg bg-white border border-slate-200 disabled:opacity-40 hover:bg-slate-100"
                >
                  <FiChevronLeft size={13} />
                </button>
                <button
                  disabled={meritPage >= totalPages - 1}
                  onClick={() => setMeritPage((p) => Math.min(totalPages - 1, p + 1))}
                  className="px-2 py-1 rounded-lg bg-white border border-slate-200 disabled:opacity-40 hover:bg-slate-100"
                >
                  <FiChevronRight size={13} />
                </button>
              </div>
            </div>
          )}
        </div>

        {/* RIGHT (5 cols): Multi-Signal Early Warning, Discipline Cases & Guidance Referrals */}
        <div className="xl:col-span-5 bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden flex flex-col">
          <div className="px-4 py-3 bg-gradient-to-r from-rose-50/90 via-amber-50/60 to-white border-b border-slate-200 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="w-7 h-7 rounded-xl bg-rose-100 text-rose-700 flex items-center justify-center shadow-2xs">
                <FiAlertTriangle size={14} />
              </span>
              <div>
                <h3 className="text-xs font-black text-slate-800 uppercase tracking-wider">
                  IV. Early-Warning, Discipline & Guidance Watchlist
                </h3>
                <p className="text-[10px] text-slate-500 font-medium">
                  At-Risk Academic ({computed.atRisk.length}) · Discipline ({payload.disciplineRecords.length}) · Guidance ({payload.guidanceReferrals.length})
                </p>
              </div>
            </div>
            <button
              onClick={() => onOpenGovernanceModal('intervention')}
              className="px-2.5 py-1 text-[11px] font-bold bg-white hover:bg-rose-50 text-rose-700 border border-rose-200 rounded-xl shadow-2xs flex items-center gap-1"
            >
              + Flag Case
            </button>
          </div>

          <div className="p-3 space-y-3 overflow-y-auto max-h-[520px] flex-1">
            {/* Academic At-Risk Mini Table */}
            <div className="rounded-xl border border-rose-200/80 bg-rose-50/30 p-2.5">
              <div className="text-[10px] font-black uppercase text-rose-800 tracking-wider mb-1.5 flex justify-between">
                <span>Academic At-Risk Candidates (&lt;45% or D- / E)</span>
                <span>{computed.atRisk.length} flagged</span>
              </div>
              {computed.atRisk.length === 0 ? (
                <p className="text-[11px] text-emerald-700 font-semibold py-2">All graded candidates above 45% threshold.</p>
              ) : (
                <div className="space-y-1">
                  {computed.atRisk.slice(0, 6).map((r: any) => (
                    <div
                      key={r.student.id}
                      onClick={() => onSelectStudent(r.student)}
                      className="flex items-center justify-between px-2.5 py-1.5 bg-white rounded-lg border border-rose-200/60 hover:border-rose-400 cursor-pointer text-xs"
                    >
                      <div>
                        <span className="font-bold text-slate-800">{r.student.first_name} {r.student.last_name}</span>
                        <span className="text-[10px] text-slate-400 ml-1.5">#{r.student.admission_number || r.student.admission_no}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="font-black text-rose-600 tabular-nums">{r.avg.toFixed(1)}%</span>
                        <GradeBadge grade={r.mean.meanGrade} />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Live Discipline & Guidance Cases from DB */}
            <div className="rounded-xl border border-amber-200/80 bg-amber-50/30 p-2.5">
              <div className="text-[10px] font-black uppercase text-amber-800 tracking-wider mb-1.5 flex justify-between">
                <span>Discipline Incidents (school_discipline_records)</span>
                <span>{payload.disciplineRecords.length} live</span>
              </div>
              {payload.disciplineRecords.length === 0 ? (
                <p className="text-[11px] text-slate-400 italic">No discipline records found.</p>
              ) : (
                <div className="space-y-1.5">
                  {payload.disciplineRecords.slice(0, 6).map((d: any) => {
                    const stu = payload.students.find((s) => s.id === d.student_id);
                    return (
                      <div key={d.id} className="p-2 bg-white rounded-lg border border-amber-200/60 text-[11px]">
                        <div className="flex items-center justify-between font-bold text-slate-800">
                          <span>{stu ? `${stu.first_name} ${stu.last_name}` : `Student #${d.student_id}`}</span>
                          <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 text-[9px] font-black">
                            {d.severity || 'Minor'} · {d.status || 'Open'}
                          </span>
                        </div>
                        <div className="text-slate-600 mt-0.5 line-clamp-1">{d.category}: {d.description}</div>
                        <div className="text-[10px] text-slate-400 mt-0.5 flex justify-between">
                          <span>By {d.reported_by || 'Staff'} · {d.action_taken || 'Logged'}</span>
                          <span>{fmtDate(d.incident_date)}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Guidance & CBC Intervention Flags */}
            <div className="rounded-xl border border-purple-200/80 bg-purple-50/30 p-2.5">
              <div className="text-[10px] font-black uppercase text-purple-800 tracking-wider mb-1.5 flex justify-between">
                <span>Guidance & CBC Intervention Flags</span>
                <span>{payload.guidanceReferrals.length + payload.cbcFlags.length} active</span>
              </div>
              <div className="space-y-1.5">
                {payload.guidanceReferrals.map((g: any) => {
                  const stu = payload.students.find((s) => s.id === g.student_id);
                  return (
                    <div key={`g-${g.id}`} className="p-2 bg-white rounded-lg border border-purple-200/60 text-[11px]">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-slate-800">
                          {stu ? `${stu.first_name} ${stu.last_name}` : `Student #${g.student_id}`} · {g.concern_type}
                        </span>
                        <button
                          onClick={() => onAction({ action: 'updateGuidanceStatus', id: g.id, status: g.status === 'Resolved' ? 'In Progress' : 'Resolved' })}
                          className="px-2 py-0.5 rounded bg-purple-100 hover:bg-purple-200 text-purple-800 text-[9px] font-black"
                        >
                          {g.status === 'Resolved' ? 'Resolved ✓' : 'Mark Resolved'}
                        </button>
                      </div>
                      <div className="text-[10px] text-slate-500 mt-0.5">
                        Counselor: {g.counselor_assigned || 'Pending'} · Referred by {g.referred_by || '—'} · {g.description}
                      </div>
                    </div>
                  );
                })}
                {payload.cbcFlags.map((f: any) => {
                  const stu = payload.students.find((s) => s.id === f.student_id);
                  const sub = payload.subjects.find((s) => s.id === f.subject_id);
                  return (
                    <div key={`cf-${f.id}`} className="p-2 bg-white rounded-lg border border-rose-200/70 text-[11px] flex items-center justify-between">
                      <div>
                        <span className="font-bold text-slate-800">{stu ? `${stu.first_name} ${stu.last_name}` : `#${f.student_id}`}</span>
                        <span className="text-slate-500 ml-1">· {sub?.subject_name || `Sub #${f.subject_id}`} ({f.rubric_level_at_flag})</span>
                      </div>
                      <button
                        onClick={() => onAction({ action: 'resolveIntervention', id: f.id, status: f.status === 'Resolved' ? 'Active' : 'Resolved' })}
                        className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[9px] font-black"
                      >
                        {f.status || 'Active'}
                      </button>
                    </div>
                  );
                })}
                {payload.guidanceReferrals.length === 0 && payload.cbcFlags.length === 0 && (
                  <p className="text-[11px] text-slate-400 italic">No active guidance referrals or CBC flags.</p>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ════════════════════════════════════════════════════════════════════════
          PAIR C (SIDE-BY-SIDE): CBC PATHWAYS & CURRICULUM STRANDS vs CBC ASSESSMENTS & JSS/KPSEA
      ════════════════════════════════════════════════════════════════════════ */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        {/* LEFT PANEL: CBC Senior Pathways, Student Subject Matrix & Curriculum Strands */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden flex flex-col">
          <div className="px-4 py-3 bg-gradient-to-r from-cyan-50/90 via-sky-50/60 to-white border-b border-slate-200 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="w-7 h-7 rounded-xl bg-cyan-100 text-cyan-700 flex items-center justify-center shadow-2xs">
                <FiLayers size={14} />
              </span>
              <div>
                <h3 className="text-xs font-black text-slate-800 uppercase tracking-wider">
                  V. CBC Pathways, Subject Allocations & Curriculum Strands
                </h3>
                <p className="text-[10px] text-slate-500 font-medium">
                  {payload.cbcPathways.length} Pathways · {payload.cbcStudentSubjects.length} Learner Subject Registrations · {payload.schoolCbcStrands.length} Strands / {payload.schoolCbcSubStrands.length} Sub-Strands
                </p>
              </div>
            </div>
            <span className="px-2 py-0.5 rounded-full bg-cyan-100 text-cyan-800 text-[10px] font-black">
              Grade 10 Roll: {payload.students.filter((s) => Number(s.form_id) === 9).length}
            </span>
          </div>

          <div className="p-4 space-y-3 flex-1">
            {/* 4 CBC Pathways Mini Cards Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {payload.cbcPathways.map((pw: any) => {
                const pwSubs = payload.cbcPathwaySubjects.filter((ps) => ps.pathway_id === pw.id);
                const regCount = payload.cbcStudentSubjects.filter((ss) => ss.pathway_id === pw.id).length;
                const seniorEnrolled = payload.cbcSeniorPathways.filter((sp) => String(sp.pathway_id) === String(pw.id)).length;
                return (
                  <div
                    key={pw.id}
                    className="rounded-xl p-3 border border-slate-200/80 bg-gradient-to-br from-slate-50/90 to-white hover:shadow-xs transition-all"
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs font-black text-slate-800 flex items-center gap-1.5">
                        <span>{pw.icon || '🎓'}</span>
                        <span>{pw.pathway_name}</span>
                      </span>
                      <span
                        style={{ background: pw.color_hex || '#0891b2' }}
                        className="text-[9px] font-black text-white px-2 py-0.5 rounded-full"
                      >
                        {pw.pathway_code}
                      </span>
                    </div>
                    <p className="text-[10px] text-slate-500 line-clamp-2 mb-2">{pw.description}</p>
                    <div className="flex items-center justify-between text-[10px] font-bold pt-1.5 border-t border-slate-200/60">
                      <span className="text-slate-600">{pwSubs.length} Pathway Subjects</span>
                      <span className="text-cyan-700">{regCount} Registrations</span>
                      <span className="text-indigo-700">{seniorEnrolled} Senior</span>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Learning Areas Side-to-Side Badges (Primary/JSS/Senior) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3">
                <div className="text-[10px] font-black uppercase text-slate-600 mb-2 flex justify-between">
                  <span>CBC Learning Areas ({payload.schoolCbcLearningAreas.length})</span>
                  <span>{payload.schoolCbcStrands.length} Strands</span>
                </div>
                <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto">
                  {payload.schoolCbcLearningAreas.map((la: any) => (
                    <span key={la.id} className="px-2 py-0.5 rounded-lg bg-white border border-slate-200 text-[10px] font-bold text-slate-700">
                      {la.area_name} ({la.area_code})
                    </span>
                  ))}
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3">
                <div className="text-[10px] font-black uppercase text-slate-600 mb-2 flex justify-between">
                  <span>JSS Learning Areas ({payload.jssLearningAreas.length})</span>
                  <span>Grade 7–9 Framework</span>
                </div>
                <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto">
                  {payload.jssLearningAreas.length === 0 ? (
                    <span className="text-[10px] text-slate-400 italic">Requires Service-Role sign-in to view JSS Learning Areas</span>
                  ) : payload.jssLearningAreas.map((ja: any) => (
                    <span key={ja.id} className="px-2 py-0.5 rounded-lg bg-white border border-cyan-200 text-[10px] font-bold text-cyan-800">
                      {ja.name} ({ja.code})
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* JSS SAT / Transition / KPSEA / SBA Summary Strip */}
            <div className="grid grid-cols-4 gap-2 pt-1">
              {[
                { l: 'JSS Marks', v: payload.jssMarks.length },
                { l: 'JSS SAT Scores', v: payload.jssSatScores.length },
                { l: 'JSS Transition', v: payload.jssTransitionReports.length },
                { l: 'KPSEA / SBA', v: payload.kpseaScores.length + payload.sbaScores.length },
              ].map((m) => (
                <div key={m.l} className="rounded-xl bg-cyan-50/50 border border-cyan-200/70 p-2 text-center">
                  <div className="text-sm font-black text-cyan-900 tabular-nums">{m.v}</div>
                  <div className="text-[9px] font-bold text-cyan-700 uppercase">{m.l}</div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* RIGHT PANEL: CBC Rubric Mastery Matrix, Assessments & Teacher Notes */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden flex flex-col">
          <div className="px-4 py-3 bg-gradient-to-r from-violet-50/90 via-indigo-50/60 to-white border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="w-7 h-7 rounded-xl bg-violet-100 text-violet-700 flex items-center justify-center shadow-2xs">
                <FiCheckCircle size={14} />
              </span>
              <div>
                <h3 className="text-xs font-black text-slate-800 uppercase tracking-wider">
                  VI. CBC Rubric Assessments & Teacher Observations
                </h3>
                <p className="text-[10px] text-slate-500 font-medium">
                  {payload.cbcAssessments.length} Assessments · {payload.cbcTeacherNotes.length} Teacher Notes · {payload.cbcSummaries.length} Computed Summaries
                </p>
              </div>
            </div>
            <div className="relative">
              <FiSearch className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" size={11} />
              <input
                value={cbcSearch}
                onChange={(e) => setCbcSearch(e.target.value)}
                placeholder="Search CBC learner/subject..."
                className="pl-7 pr-2.5 py-1 text-[11px] bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-violet-600 w-44 text-slate-800"
              />
            </div>
          </div>

          <div className="p-4 space-y-3 flex-1 flex flex-col">
            {/* Rubric KPIs + Chart side by side */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
              <div className="md:col-span-7 grid grid-cols-2 sm:grid-cols-4 gap-2">
                {(['EE', 'ME', 'AE', 'BE'] as const).map((lvl) => {
                  const cfg = RUBRIC_PALETTE[lvl];
                  const active = cbcFilterLevel === lvl;
                  return (
                    <button
                      key={lvl}
                      onClick={() => setCbcFilterLevel(active ? 'ALL' : lvl)}
                      style={{
                        background: active ? cfg.bg : '#f8fafc',
                        borderColor: active ? cfg.color : '#e2e8f0',
                      }}
                      className="p-2 rounded-xl border text-center transition-all hover:shadow-2xs"
                    >
                      <div style={{ color: cfg.color }} className="text-lg font-black tabular-nums">{cbcDist[lvl]}</div>
                      <div className="text-[10px] font-black text-slate-800">{lvl}</div>
                      <div className="text-[9px] text-slate-500 truncate">{cfg.label}</div>
                    </button>
                  );
                })}
              </div>

              {showCharts && (
                <div className="md:col-span-5 h-24 flex items-center justify-center">
                  <Doughnut
                    data={cbcDoughnutData}
                    options={{
                      responsive: true,
                      maintainAspectRatio: false,
                      plugins: { legend: { position: 'right', labels: { boxWidth: 8, font: { size: 9 } } } },
                    }}
                  />
                </div>
              )}
            </div>

            {/* Recent CBC Assessments Datagrid */}
            <div className="overflow-x-auto border border-slate-200 rounded-xl flex-1 max-h-60 overflow-y-auto">
              <table className="w-full text-xs">
                <thead className="sticky top-0 bg-slate-50 border-b border-slate-200 text-[10px] font-black uppercase text-slate-500">
                  <tr>
                    <th className="py-2 px-2.5 text-left">Learner</th>
                    <th className="py-2 px-2.5 text-left">Subject</th>
                    <th className="py-2 px-2.5 text-left">Type / Strand</th>
                    <th className="py-2 px-2.5 text-right">Raw</th>
                    <th className="py-2 px-2.5 text-center">Rubric</th>
                    <th className="py-2 px-2.5 text-center">Dossier</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredCbcAssessments.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-6 text-center text-slate-400 italic">No CBC assessments match filter.</td>
                    </tr>
                  ) : filteredCbcAssessments.slice(0, 25).map((a: any) => {
                    const stu = payload.students.find((s) => s.id === a.student_id);
                    const sub = payload.subjects.find((s) => s.id === a.subject_id);
                    return (
                      <tr
                        key={a.id}
                        onClick={() => stu && onSelectStudent(stu)}
                        className="hover:bg-violet-50/40 cursor-pointer"
                      >
                        <td className="py-1.5 px-2.5 font-bold text-slate-800">
                          {stu ? `${stu.first_name} ${stu.last_name}` : `Learner #${a.student_id}`}
                        </td>
                        <td className="py-1.5 px-2.5 text-slate-600">{sub?.subject_name || `Sub #${a.subject_id}`}</td>
                        <td className="py-1.5 px-2.5 text-[10px] text-slate-500">
                          {a.assessment_type} · {a.strand_name || a.task_name || 'Core'}
                        </td>
                        <td className="py-1.5 px-2.5 text-right font-semibold tabular-nums">{a.raw_score ?? '—'}</td>
                        <td className="py-1.5 px-2.5 text-center"><RubricPill level={a.rubric_level} /></td>
                        <td className="py-1.5 px-2.5 text-center">
                          <span className="text-[10px] font-bold text-violet-700 inline-flex items-center gap-0.5">
                            <FiMessageSquare size={10} /> Note
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
