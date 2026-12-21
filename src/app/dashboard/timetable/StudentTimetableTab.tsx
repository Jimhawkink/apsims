'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { FileSpreadsheet, Printer, LayoutGrid, Smartphone } from 'lucide-react';
import { useTimetable } from './TimetableProvider';
import { DAY_SHORT, DAY_COLORS, getSubjectColor, getEntryBlockSpan } from './timetable-colors';
import { exportTimetableToCSV } from './ExportUtils';
import { exportSingleGridWorkbook } from './UltraTimetableExcel';
import {
  CurriculumPill,
  MobileLessonCard,
  TimelineDayPill,
} from './MobileUltraPrimitives';

export function StudentTimetableTab() {
  const ctx = useTimetable();
  const {
    forms,
    streams,
    termEntries,
    allPeriodsSorted,
    activeDays,
    schoolDetails,
    subjects,
    bTerm,
    bYear,
    getSubjectName,
    getSubjectCode,
    getTeacherName,
    getTeacherShort,
    getFormName,
    getStreamName,
    getCurriculumForForm,
    printTimetable,
    buildPrintRows,
  } = ctx;

  const [selForm, setSelForm] = useState(forms[0]?.id ? String(forms[0].id) : '');
  const [selStream, setSelStream] = useState(streams[0]?.id ? String(streams[0].id) : '');
  const [viewMode, setViewMode] = useState<'grid' | 'daily'>('grid');
  const [selDay, setSelDay] = useState<string>(activeDays[0] || 'Monday');

  useEffect(() => {
    if (!selForm && forms[0]?.id) setSelForm(String(forms[0].id));
    if (!selStream && streams[0]?.id) setSelStream(String(streams[0].id));
  }, [forms, streams, selForm, selStream]);

  const fid = Number(selForm);
  const sid = Number(selStream);
  const clsName = `${getFormName(fid)} ${getStreamName(sid)}`;
  const classEntries = useMemo(
    () => termEntries.filter((e) => e.form_id === fid && e.stream_id === sid),
    [termEntries, fid, sid]
  );
  const getCell = (day: string, pid: number) =>
    classEntries.find((e) => e.day_of_week === day && e.period_id === pid);

  return (
    <div className="space-y-4">
      <div className="rounded-2xl bg-white/95 border border-slate-200/80 p-4 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={selForm}
            onChange={(e) => setSelForm(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-extrabold"
          >
            {forms.map((f) => (
              <option key={f.id} value={f.id}>
                {f.form_name}
              </option>
            ))}
          </select>
          <select
            value={selStream}
            onChange={(e) => setSelStream(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-extrabold"
          >
            {streams.map((s) => (
              <option key={s.id} value={s.id}>
                {s.stream_name}
              </option>
            ))}
          </select>
          {fid > 0 && <CurriculumPill track={getCurriculumForForm(fid)} size="sm" />}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex bg-slate-100 p-1 rounded-xl">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold cursor-pointer ${
                viewMode === 'grid' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" /> Full Week
            </button>
            <button
              type="button"
              onClick={() => setViewMode('daily')}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold cursor-pointer ${
                viewMode === 'daily' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500'
              }`}
            >
              <Smartphone className="w-3.5 h-3.5" /> APSIMS Mobile Timeline
            </button>
          </div>

          <button
            type="button"
            onClick={() =>
              exportSingleGridWorkbook(
                `Student Timetable - ${clsName}`,
                `${bTerm} ${bYear}`,
                activeDays,
                allPeriodsSorted,
                (d, pid) => {
                  const e = getCell(d, pid);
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
              )
            }
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-50 text-emerald-800 border border-emerald-300 text-xs font-extrabold cursor-pointer"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" /> Excel (.xlsx)
          </button>

          <button
            type="button"
            onClick={() =>
              exportTimetableToCSV(
                `Student_${clsName}`,
                classEntries,
                allPeriodsSorted,
                getSubjectName,
                getTeacherName,
                getFormName,
                getStreamName,
                undefined,
                activeDays
              )
            }
            className="px-3 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold cursor-pointer"
          >
            CSV
          </button>

          <button
            type="button"
            onClick={() =>
              printTimetable(`Student Class Timetable — ${clsName}`, buildPrintRows((d, p) => getCell(d, p.id), activeDays), activeDays)
            }
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-900 text-white text-xs font-extrabold cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" /> Print
          </button>
        </div>
      </div>

      {viewMode === 'grid' ? (
        <div className="rounded-3xl bg-white/95 border border-slate-200/80 shadow-sm overflow-x-auto">
          <table className="w-full min-w-[740px] border-collapse">
            <thead>
              <tr>
                <th className="p-3 bg-slate-900 text-white text-[11px] font-black uppercase text-left border border-slate-800 w-36">
                  Period
                </th>
                {activeDays.map((d) => (
                  <th
                    key={d}
                    className={`p-3 text-[11px] font-black uppercase text-center border ${
                      d === 'Saturday'
                        ? 'bg-teal-700 text-white border-teal-800'
                        : 'bg-slate-900 text-white border-slate-800'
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
                const isRem = p.period_type === 'remedial' || p.period_type === 'prep';
                if (!isSched) {
                  return (
                    <tr key={p.id}>
                      <td
                        colSpan={activeDays.length + 1}
                        className="p-2 bg-amber-50 text-amber-900 text-xs font-extrabold text-center border border-amber-200"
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
                    {activeDays.map((d) => {
                      const e = getCell(d, p.id);
                      if (!e || !e.subject_id) {
                        return (
                          <td
                            key={d}
                            className="p-2 border border-slate-200 text-center text-[10px] text-slate-300"
                          >
                            —
                          </td>
                        );
                      }
                      const col = getSubjectColor(e.subject_id, subjects);
                      const span = getEntryBlockSpan(e, classEntries, allPeriodsSorted);
                      return (
                        <td key={d} className="p-1.5 border border-slate-200">
                          <div
                            className="rounded-xl p-2 text-center border"
                            style={{
                              backgroundColor: isRem ? '#fffbeb' : col.bg,
                              borderColor: isRem ? '#f59e0b' : col.border,
                              color: isRem ? '#92400e' : col.text,
                            }}
                          >
                            <div className="text-[11px] font-black">
                              {getSubjectName(e.subject_id)}
                            </div>
                            <div className="text-[10px] font-semibold opacity-80">
                              {getTeacherShort(e.teacher_id) || 'Teacher'}
                            </div>
                            <div className="flex items-center justify-center gap-1 mt-0.5">
                              {e.room && (
                                <span className="text-[9px] font-bold opacity-75">
                                  📍 {e.room}
                                </span>
                              )}
                              {span >= 3 ? (
                                <span className="px-1 rounded bg-purple-600 text-white text-[8px] font-black">3×</span>
                              ) : span === 2 ? (
                                <span className="px-1 rounded bg-indigo-600 text-white text-[8px] font-black">2×</span>
                              ) : null}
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
      ) : (
        <div className="rounded-3xl bg-white/95 border border-slate-200/80 p-5 shadow-sm space-y-4">
          <div className="flex gap-2 overflow-x-auto pb-1">
            {activeDays.map((d) => (
              <TimelineDayPill
                key={d}
                day={d}
                shortLabel={DAY_SHORT[d] || d}
                count={classEntries.filter((e) => e.day_of_week === d).length}
                active={selDay === d}
                colorHex={DAY_COLORS[d] || '#2563eb'}
                onClick={() => setSelDay(d)}
              />
            ))}
          </div>

          <div className="space-y-2.5">
            {allPeriodsSorted
              .filter(
                (p) =>
                  p.period_type === 'lesson' ||
                  p.period_type === 'remedial' ||
                  p.period_type === 'prep'
              )
              .map((p) => {
                const entry = getCell(selDay, p.id);
                if (!entry || !entry.subject_id) return null;
                const sc = getSubjectColor(entry.subject_id, subjects);
                const isRem =
                  p.period_type === 'remedial' || p.period_type === 'prep' || selDay === 'Saturday';
                return (
                  <MobileLessonCard
                    key={p.id}
                    periodNumber={p.period_number}
                    periodName={p.period_name}
                    startTime={p.start_time}
                    endTime={p.end_time}
                    subjectName={getSubjectName(entry.subject_id)}
                    subjectCode={getSubjectCode(entry.subject_id)}
                    teacherName={getTeacherName(entry.teacher_id) || 'Teacher'}
                    roomName={entry.room || undefined}
                    curriculum={
                      isRem
                        ? p.period_type === 'prep'
                          ? 'PREP'
                          : 'REMEDIAL'
                        : getCurriculumForForm(fid)
                    }
                    isDouble={entry.is_double}
                    blockSpan={getEntryBlockSpan(entry, classEntries, allPeriodsSorted)}
                    isRemedial={isRem}
                    accentHex={sc.text}
                    bgHex={sc.bg}
                  />
                );
              })}
          </div>
        </div>
      )}
    </div>
  );
}
