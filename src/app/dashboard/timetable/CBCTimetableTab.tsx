'use client';

import React, { useMemo, useState } from 'react';
import {
  Compass,
  BookOpen,
  CheckCircle2,
  AlertTriangle,
  Printer,
  FileSpreadsheet,
  Users,
  Layers,
  Award,
} from 'lucide-react';
import { useTimetable } from './TimetableProvider';
import { DAYS, getSubjectColor } from './timetable-colors';
import { detectCurriculumType } from './timetable-generator';
import { CurriculumPill, Orb3D, WaveOrbKpiCard } from './MobileUltraPrimitives';
import { exportSingleGridWorkbook } from './UltraTimetableExcel';

export type CBCCategory = 'core' | 'stem' | 'social' | 'arts' | 'csl_pe';

interface CurriculumFrameworkDef {
  names: string[];
  category: CBCCategory;
  code: string;
  minHrs: number;
  pathway: string;
  dot: string;
}

const KENYA_DUAL_FRAMEWORK: CurriculumFrameworkDef[] = [
  { names: ['mathematics', 'core math', 'essential math'], category: 'core', code: 'MAT', minHrs: 5, pathway: 'Core / STEM', dot: '#2563eb' },
  { names: ['english'], category: 'core', code: 'ENG', minHrs: 5, pathway: 'Compulsory Core', dot: '#7c3aed' },
  { names: ['kiswahili'], category: 'core', code: 'KIS', minHrs: 4, pathway: 'Compulsory Core', dot: '#ea580c' },
  { names: ['integrated science', 'chemistry', 'biology', 'physics', 'general science'], category: 'stem', code: 'SCI', minHrs: 4, pathway: 'STEM Pathway', dot: '#059669' },
  { names: ['computer', 'ict', 'aviation', 'electricity', 'wood', 'metal', 'power', 'pre-technical'], category: 'stem', code: 'TECH', minHrs: 3, pathway: 'STEM Technical', dot: '#0284c7' },
  { names: ['agriculture', 'home science'], category: 'stem', code: 'AGR', minHrs: 3, pathway: 'Applied STEM', dot: '#16a34a' },
  { names: ['social studies', 'history', 'geography', 'business'], category: 'social', code: 'SST', minHrs: 3, pathway: 'Social Sciences', dot: '#ca8a04' },
  { names: ['cre', 'ire', 'hre', 'religious', 'literature', 'fasihi', 'french', 'german', 'arabic'], category: 'social', code: 'HUM', minHrs: 3, pathway: 'Humanities & Lang', dot: '#e11d48' },
  { names: ['creative arts', 'music', 'art', 'performing', 'visual'], category: 'arts', code: 'ART', minHrs: 3, pathway: 'Arts & Sports', dot: '#9333ea' },
  { names: ['pe', 'physical', 'sports', 'csl', 'community service', 'life skills'], category: 'csl_pe', code: 'CSL', minHrs: 2, pathway: 'Compulsory Activity', dot: '#0d9488' },
];

function classifyKenyaSubject(name: string): CurriculumFrameworkDef {
  const low = (name || '').toLowerCase();
  for (const d of KENYA_DUAL_FRAMEWORK) {
    if (d.names.some((k) => low.includes(k))) return d;
  }
  return {
    names: [name],
    category: 'core',
    code: 'GEN',
    minHrs: 2,
    pathway: 'General Subject',
    dot: '#64748b',
  };
}

export default function CBCTimetableTab() {
  const ctx = useTimetable();
  const {
    forms,
    streams,
    subjects,
    teachers,
    termEntries,
    allPeriodsSorted,
    activeDays,
    schoolDetails,
    bTerm,
    bYear,
    getSubjectName,
    getTeacherShort,
    getFormName,
    getStreamName,
    printTimetable,
    setTab,
  } = ctx;

  const [trackMode, setTrackMode] = useState<'ALL' | 'CBC' | '844'>('ALL');
  const [viewMode, setViewMode] = useState<'grid' | 'compliance' | 'cross'>('grid');
  const [selForm, setSelForm] = useState<number>(() => forms[0]?.id || 0);
  const [selStream, setSelStream] = useState<number>(() => streams[0]?.id || 0);

  const cbcForms = useMemo(() => forms.filter((f) => detectCurriculumType(f) === 'CBC'), [forms]);
  const eight44Forms = useMemo(() => forms.filter((f) => detectCurriculumType(f) === '844'), [forms]);

  const scopedForms = useMemo(() => {
    if (trackMode === 'CBC') return cbcForms;
    if (trackMode === '844') return eight44Forms;
    return forms;
  }, [trackMode, forms, cbcForms, eight44Forms]);

  const activeFormId = scopedForms.some((f) => f.id === selForm)
    ? selForm
    : scopedForms[0]?.id || forms[0]?.id || 0;
  const activeStreamId = selStream || streams[0]?.id || 0;
  const activeFormObj = forms.find((f) => f.id === activeFormId);
  const activeTrack = detectCurriculumType(activeFormObj);

  const classEntries = useMemo(
    () =>
      termEntries.filter(
        (e) => e.form_id === activeFormId && e.stream_id === activeStreamId
      ),
    [termEntries, activeFormId, activeStreamId]
  );

  // Compute KICD / 8-4-4 compliance rows for selected class
  const complianceRows = useMemo(() => {
    const counts = new Map<number, number>();
    classEntries.forEach((e) => {
      if (e.subject_id) counts.set(e.subject_id, (counts.get(e.subject_id) || 0) + 1);
    });
    return Array.from(counts.entries())
      .map(([sid, hrs]) => {
        const sName = getSubjectName(sid) || 'Subject';
        const def = classifyKenyaSubject(sName);
        const minReq = activeTrack === 'CBC' ? def.minHrs : Math.max(3, def.minHrs);
        return {
          subjectId: sid,
          subjectName: sName,
          code: def.code,
          pathway: def.pathway,
          dot: def.dot,
          actual: hrs,
          minReq,
          compliant: hrs >= minReq,
        };
      })
      .sort((a, b) => b.actual - a.actual);
  }, [classEntries, getSubjectName, activeTrack]);

  // Cross-curriculum shared teachers (teaching both CBC and 8-4-4 in same week)
  const crossTeachers = useMemo(() => {
    return teachers
      .map((t) => {
        const tEntries = termEntries.filter((e) => e.teacher_id === t.id);
        const cbcL = tEntries.filter((e) => detectCurriculumType(forms.find((f) => f.id === e.form_id)) === 'CBC').length;
        const kcL = tEntries.length - cbcL;
        return {
          teacher: t,
          cbcL,
          kcL,
          total: tEntries.length,
          isDual: cbcL > 0 && kcL > 0,
        };
      })
      .filter((x) => x.total > 0)
      .sort((a, b) => b.total - a.total);
  }, [teachers, termEntries, forms]);

  const dualTeacherCount = crossTeachers.filter((x) => x.isDual).length;
  const cbcEntriesTotal = termEntries.filter(
    (e) => detectCurriculumType(forms.find((f) => f.id === e.form_id)) === 'CBC'
  ).length;
  const kcEntriesTotal = termEntries.length - cbcEntriesTotal;

  const handlePrintClass = () => {
    const clsName = `${getFormName(activeFormId)} ${getStreamName(activeStreamId)}`;
    const rows = allPeriodsSorted.map((p) => ({
      period: p.period_name,
      time: `${p.start_time.slice(0, 5)} - ${p.end_time.slice(0, 5)}`,
      type: p.period_type,
      cells: activeDays.map((day) => {
        const e = classEntries.find((x) => x.day_of_week === day && x.period_id === p.id);
        const col = e?.subject_id ? getSubjectColor(e.subject_id, subjects) : undefined;
        return {
          subj: e?.subject_id ? getSubjectName(e.subject_id) : '',
          teacher: e?.teacher_id ? getTeacherShort(e.teacher_id) : '',
          room: e?.room || '',
          color: col,
          classLabel: activeTrack === 'CBC' ? 'CBC KICD' : '8-4-4 KCSE',
        };
      }),
    }));
    printTimetable(`${activeTrack} Curriculum Timetable — ${clsName}`, rows, activeDays);
  };

  const handleExportExcel = async () => {
    const clsName = `${getFormName(activeFormId)} ${getStreamName(activeStreamId)}`;
    await exportSingleGridWorkbook(
      `${activeTrack} Timetable - ${clsName}`,
      `${bTerm} ${bYear} • ${activeTrack === 'CBC' ? 'CBC KICD Pathways' : '8-4-4 KCSE Track'}`,
      activeDays,
      allPeriodsSorted,
      (day, pid) => {
        const e = classEntries.find((x) => x.day_of_week === day && x.period_id === pid);
        if (!e) return null;
        return {
          main: getSubjectName(e.subject_id),
          sub: `${getTeacherShort(e.teacher_id)}${e.room ? ` • ${e.room}` : ''}`,
          badge: e.is_double ? '2× Double' : undefined,
          subjectId: e.subject_id,
        };
      },
      subjects,
      schoolDetails
    );
  };

  return (
    <div className="space-y-5">
      {/* ── DUAL CURRICULUM BANNER ── */}
      <div
        className="rounded-3xl p-5 text-white shadow-lg"
        style={{ background: 'linear-gradient(125deg, #064e3b 0%, #047857 45%, #1d4ed8 100%)' }}
      >
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <Orb3D icon={<Compass className="w-6 h-6" />} tone="emerald" size="lg" />
            <div>
              <span className="px-2.5 py-0.5 rounded-full bg-white/15 border border-white/20 text-[10px] font-black uppercase tracking-wider text-emerald-100">
                KENYA DUAL SYSTEM · KICD CBC + KNEC 8-4-4
              </span>
              <h1 className="text-xl sm:text-2xl font-black tracking-tight mt-1">
                Dual CBC Pathways & 8-4-4 KCSE Curriculum Console
              </h1>
              <p className="text-xs text-emerald-100 mt-0.5">
                {cbcForms.length} CBC Grades (JSS/Senior Pathways) • {eight44Forms.length} 8-4-4 Forms (KCSE) • {dualTeacherCount} Dual-Track Teachers
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleExportExcel}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white text-emerald-950 text-xs font-black shadow-sm cursor-pointer"
            >
              <FileSpreadsheet className="w-4 h-4 text-emerald-700" />
              Excel (.xlsx)
            </button>
            <button
              type="button"
              onClick={handlePrintClass}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 border border-white/25 text-white text-xs font-extrabold cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              Print Grid
            </button>
          </div>
        </div>
      </div>

      {/* ── KPI CARDS ── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <WaveOrbKpiCard
          label="CBC Classes & Slots"
          value={cbcEntriesTotal}
          subtext={`${cbcForms.length} Grade levels (Grade 7–12 / JSS)`}
          icon={<Compass className="w-5 h-5" />}
          tone="emerald"
          badge="CBC"
          waveSeed={1}
        />
        <WaveOrbKpiCard
          label="8-4-4 Classes & Slots"
          value={kcEntriesTotal}
          subtext={`${eight44Forms.length} Secondary Forms (Form 1–4)`}
          icon={<BookOpen className="w-5 h-5" />}
          tone="blue"
          badge="8-4-4"
          waveSeed={2}
        />
        <WaveOrbKpiCard
          label="Cross-Track Teachers"
          value={dualTeacherCount}
          subtext="Clash-checked across CBC & 8-4-4"
          icon={<Users className="w-5 h-5" />}
          tone="purple"
          waveSeed={3}
        />
        <WaveOrbKpiCard
          label="Class Compliance"
          value={`${complianceRows.filter((c) => c.compliant).length}/${complianceRows.length || 1}`}
          subtext="Subjects meeting weekly KICD/KCSE hrs"
          icon={<Award className="w-5 h-5" />}
          tone="amber"
          waveSeed={1}
        />
      </div>

      {/* ── FILTER & MODE SWITCHER ── */}
      <div className="rounded-2xl bg-white/95 border border-slate-200/80 p-4 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex bg-slate-100 p-1 rounded-xl">
            {(['ALL', 'CBC', '844'] as const).map((trk) => (
              <button
                key={trk}
                type="button"
                onClick={() => setTrackMode(trk)}
                className={`px-3 py-1.5 rounded-lg text-xs font-extrabold cursor-pointer ${
                  trackMode === trk ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500'
                }`}
              >
                {trk === 'ALL' ? 'All Systems' : trk === 'CBC' ? 'CBC Grades' : '8-4-4 Forms'}
              </button>
            ))}
          </div>

          <select
            value={activeFormId}
            onChange={(e) => setSelForm(Number(e.target.value))}
            className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-extrabold"
          >
            {scopedForms.map((f) => (
              <option key={f.id} value={f.id}>
                {f.form_name} ({detectCurriculumType(f) === 'CBC' ? 'CBC' : '8-4-4'})
              </option>
            ))}
          </select>

          <select
            value={activeStreamId}
            onChange={(e) => setSelStream(Number(e.target.value))}
            className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-extrabold"
          >
            {streams.map((s) => (
              <option key={s.id} value={s.id}>
                {s.stream_name}
              </option>
            ))}
          </select>

          {activeFormId > 0 && <CurriculumPill track={activeTrack} size="sm" />}
        </div>

        <div className="flex bg-slate-100 p-1 rounded-xl">
          {[
            { id: 'grid', label: 'Class Grid' },
            { id: 'compliance', label: 'MoE / KICD Audit' },
            { id: 'cross', label: 'Shared Teacher Matrix' },
          ].map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setViewMode(m.id as any)}
              className={`px-3 py-1.5 rounded-lg text-xs font-extrabold cursor-pointer ${
                viewMode === m.id ? 'bg-slate-900 text-white shadow-xs' : 'text-slate-600'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      {/* ── VIEW 1: DUAL CURRICULUM GRID ── */}
      {viewMode === 'grid' && (
        <div className="rounded-3xl bg-white/95 border border-slate-200/80 p-4 shadow-sm overflow-x-auto">
          <table className="w-full min-w-[740px] border-collapse">
            <thead>
              <tr>
                <th className="p-2.5 text-left text-[11px] font-black uppercase bg-slate-100 border border-slate-200 w-36">
                  Period
                </th>
                {activeDays.map((d) => (
                  <th
                    key={d}
                    className={`p-2.5 text-center text-[11px] font-black uppercase border border-slate-200 ${
                      activeTrack === 'CBC' ? 'bg-emerald-800 text-white' : 'bg-blue-900 text-white'
                    }`}
                  >
                    {d}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {allPeriodsSorted.map((p) => {
                const isSched =
                  p.period_type === 'lesson' ||
                  p.period_type === 'remedial' ||
                  p.period_type === 'prep';
                if (!isSched) {
                  return (
                    <tr key={p.id}>
                      <td
                        colSpan={activeDays.length + 1}
                        className="p-2 text-center text-xs font-extrabold bg-amber-50 text-amber-900 border border-amber-200"
                      >
                        ☕ {p.period_name} ({p.start_time.slice(0, 5)} – {p.end_time.slice(0, 5)})
                      </td>
                    </tr>
                  );
                }
                return (
                  <tr key={p.id}>
                    <td className="p-2.5 border border-slate-200 bg-slate-50/70">
                      <div className="text-xs font-black text-slate-900">{p.period_name}</div>
                      <div className="text-[10px] font-mono text-slate-500">
                        {p.start_time.slice(0, 5)}–{p.end_time.slice(0, 5)}
                      </div>
                    </td>
                    {activeDays.map((day) => {
                      const e = classEntries.find(
                        (x) => x.day_of_week === day && x.period_id === p.id
                      );
                      if (!e || !e.subject_id) {
                        return (
                          <td
                            key={day}
                            className="p-2 border border-slate-200 text-center text-[10px] text-slate-300"
                          >
                            —
                          </td>
                        );
                      }
                      const sName = getSubjectName(e.subject_id);
                      const def = classifyKenyaSubject(sName);
                      const sc = getSubjectColor(e.subject_id, subjects);
                      return (
                        <td key={day} className="p-1.5 border border-slate-200">
                          <div
                            className="rounded-xl p-2 border"
                            style={{ backgroundColor: sc.bg, borderColor: sc.border }}
                          >
                            <div className="flex items-center justify-between gap-1">
                              <span className="text-[11px] font-black truncate" style={{ color: sc.text }}>
                                {sName}
                              </span>
                              <span className="px-1 rounded bg-white/80 text-[8.5px] font-black text-slate-700">
                                {def.code}
                              </span>
                            </div>
                            <div className="text-[10px] font-bold text-slate-600 mt-0.5 truncate">
                              {getTeacherShort(e.teacher_id) || 'Teacher'}
                            </div>
                            <div className="text-[9px] text-slate-500 mt-0.5 truncate">
                              {def.pathway} {e.room ? `• ${e.room}` : ''}
                            </div>
                          </div>
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* ── VIEW 2: COMPLIANCE AUDIT ── */}
      {viewMode === 'compliance' && (
        <div className="rounded-3xl bg-white/95 border border-slate-200/80 p-5 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-black text-slate-900">
                {getFormName(activeFormId)} {getStreamName(activeStreamId)} — {activeTrack} Weekly Lesson Compliance
              </h3>
              <p className="text-[11px] text-slate-500">
                Checks scheduled lessons against Kenya {activeTrack === 'CBC' ? 'KICD Learning Area minimums' : 'KNEC 8-4-4 subject minimums'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setTab('cards')}
              className="px-3.5 py-2 rounded-xl bg-blue-600 text-white text-xs font-extrabold cursor-pointer"
            >
              Adjust Lesson Cards →
            </button>
          </div>

          {complianceRows.length === 0 ? (
            <p className="text-xs text-slate-400 py-8 text-center">
              No lessons scheduled yet for {getFormName(activeFormId)} {getStreamName(activeStreamId)}.
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {complianceRows.map((row) => {
                const pct = Math.min(100, Math.round((row.actual / row.minReq) * 100));
                return (
                  <div
                    key={row.subjectId}
                    className="p-3.5 rounded-2xl border border-slate-200 bg-slate-50/60 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <span className="text-xs font-black text-slate-900">{row.subjectName}</span>
                        <span className="ml-2 text-[10px] font-bold text-slate-500">
                          {row.pathway}
                        </span>
                      </div>
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-black ${
                          row.compliant
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {row.compliant ? (
                          <CheckCircle2 className="w-3 h-3" />
                        ) : (
                          <AlertTriangle className="w-3 h-3" />
                        )}
                        {row.actual}/{row.minReq}L
                      </span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-slate-200 overflow-hidden">
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${pct}%`,
                          backgroundColor: row.compliant ? '#10b981' : '#f59e0b',
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ── VIEW 3: CROSS-CURRICULUM SHARED TEACHER MATRIX ── */}
      {viewMode === 'cross' && (
        <div className="rounded-3xl bg-white/95 border border-slate-200/80 p-5 shadow-sm overflow-x-auto">
          <h3 className="text-sm font-black text-slate-900 mb-1">
            Dual-Track Teacher Load Split (CBC vs 8-4-4)
          </h3>
          <p className="text-[11px] text-slate-500 mb-4">
            Ensures teachers handling both Junior/Senior CBC classes and 8-4-4 KCSE forms stay clash-free and within TSC limits
          </p>
          <table className="w-full text-xs">
            <thead className="bg-slate-900 text-white">
              <tr>
                <th className="p-3 text-left font-black">Teacher</th>
                <th className="p-3 text-center font-black">CBC Lessons</th>
                <th className="p-3 text-center font-black">8-4-4 Lessons</th>
                <th className="p-3 text-center font-black">Total /Wk</th>
                <th className="p-3 text-center font-black">Mode</th>
              </tr>
            </thead>
            <tbody>
              {crossTeachers.map((row) => (
                <tr key={row.teacher.id} className="border-t border-slate-100 hover:bg-slate-50">
                  <td className="p-3 font-black text-slate-900">
                    {row.teacher.first_name} {row.teacher.last_name}
                  </td>
                  <td className="p-3 text-center font-bold text-emerald-700">{row.cbcL}</td>
                  <td className="p-3 text-center font-bold text-blue-700">{row.kcL}</td>
                  <td className="p-3 text-center font-black">{row.total}</td>
                  <td className="p-3 text-center">
                    {row.isDual ? (
                      <span className="px-2 py-0.5 rounded-full bg-purple-100 text-purple-800 text-[10px] font-black">
                        DUAL CBC + 8-4-4
                      </span>
                    ) : row.cbcL > 0 ? (
                      <CurriculumPill track="CBC" />
                    ) : (
                      <CurriculumPill track="844" />
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
