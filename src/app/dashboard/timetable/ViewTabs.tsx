'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { FileSpreadsheet, Printer, LayoutGrid, Smartphone } from 'lucide-react';
import { useTimetable } from './TimetableProvider';
import { DAY_SHORT, DAY_COLORS, getSubjectColor, getEntryBlockSpan } from './timetable-colors';
import type { Entry } from './timetable-types';
import { printPremiumTeacherReport, exportTimetableToCSV } from './ExportUtils';
import { exportSingleGridWorkbook } from './UltraTimetableExcel';
import {
  CurriculumPill,
  MobileLessonCard,
  TimelineDayPill,
} from './MobileUltraPrimitives';

export function UltraGrid({
  getCell,
  viewMode,
}: {
  getCell: (day: string, periodId: number) => Entry | undefined;
  viewMode?: 'class' | 'teacher' | 'room';
}) {
  const {
    allPeriodsSorted,
    activeDays,
    subjects,
    termEntries,
    getSubjectCode,
    getTeacherShort,
    getFormName,
    getStreamName,
  } = useTimetable();

  const renderCell = (e: Entry | undefined, isRem: boolean) => {
    if (!e || !e.subject_id) return <span className="text-slate-300">—</span>;
    const color = getSubjectColor(e.subject_id, subjects);
    const subj = getSubjectCode(e.subject_id);
    const span = getEntryBlockSpan(e, termEntries, allPeriodsSorted);
    const sub =
      viewMode === 'teacher'
        ? `${getFormName(e.form_id)} ${getStreamName(e.stream_id)}`
        : viewMode === 'room'
          ? `${getFormName(e.form_id)} ${getStreamName(e.stream_id)} • ${getTeacherShort(e.teacher_id)}`
          : e.teacher_id
            ? getTeacherShort(e.teacher_id)
            : 'No Teacher';

    return (
      <div
        className="rounded-xl px-2 py-1.5 text-center border transition-transform hover:scale-[1.02]"
        style={{
          backgroundColor: isRem ? '#fffbeb' : color.bg,
          borderColor: isRem ? '#f59e0b' : color.border,
          color: isRem ? '#92400e' : color.text,
        }}
      >
        <div className="font-black text-[11px] leading-tight">{subj}</div>
        <div className="text-[10px] font-semibold opacity-80 truncate mt-0.5">{sub}</div>
        <div className="flex items-center justify-center gap-1 mt-0.5">
          {e.room && (
            <span className="px-1 rounded bg-white/80 text-[8.5px] font-bold text-slate-700">
              {e.room}
            </span>
          )}
          {span >= 3 ? (
            <span className="px-1 rounded bg-purple-600 text-white text-[8px] font-black">3×</span>
          ) : span === 2 ? (
            <span className="px-1 rounded bg-indigo-600 text-white text-[8px] font-black">2×</span>
          ) : null}
        </div>
      </div>
    );
  };

  return (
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
              <tr key={p.id} className="hover:bg-slate-50/60">
                <td
                  className={`p-2.5 border border-slate-200 ${
                    isRem ? 'bg-amber-50/50' : 'bg-slate-50/80'
                  }`}
                >
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-black text-slate-900">{p.period_name}</span>
                    {isRem && (
                      <span className="px-1.5 rounded bg-amber-200 text-amber-950 text-[8.5px] font-black uppercase">
                        {p.period_type}
                      </span>
                    )}
                  </div>
                  <div className="text-[10px] font-mono text-slate-500">
                    {p.start_time.slice(0, 5)} – {p.end_time.slice(0, 5)}
                  </div>
                </td>
                {activeDays.map((day) => (
                  <td key={day} className="p-1.5 border border-slate-200 align-middle">
                    {renderCell(getCell(day, p.id), isRem)}
                  </td>
                ))}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export function ClassViewTab() {
  const ctx = useTimetable();
  const {
    forms,
    streams,
    subjects,
    termEntries,
    allPeriodsSorted,
    activeDays,
    schoolDetails,
    bTerm,
    bYear,
    getFormName,
    getStreamName,
    getSubjectName,
    getTeacherShort,
    getCurriculumForForm,
    printTimetable,
    buildPrintRows,
  } = ctx;

  const [cForm, setCForm] = useState(forms[0]?.id ? String(forms[0].id) : '');
  const [cStream, setCStream] = useState(streams[0]?.id ? String(streams[0].id) : '');

  useEffect(() => {
    if (!cForm && forms[0]?.id) setCForm(String(forms[0].id));
    if (!cStream && streams[0]?.id) setCStream(String(streams[0].id));
  }, [forms, streams, cForm, cStream]);

  const fid = Number(cForm);
  const sid = Number(cStream);
  const clsName = `${getFormName(fid)} ${getStreamName(sid)}`;
  const getCell = (day: string, pid: number) =>
    termEntries.find(
      (e) => e.day_of_week === day && e.period_id === pid && e.form_id === fid && e.stream_id === sid
    );

  return (
    <div className="space-y-4">
      <div className="rounded-2xl bg-white/95 border border-slate-200/80 p-4 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={cForm}
            onChange={(e) => setCForm(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-extrabold"
          >
            {forms.map((f) => (
              <option key={f.id} value={f.id}>
                {f.form_name}
              </option>
            ))}
          </select>
          <select
            value={cStream}
            onChange={(e) => setCStream(e.target.value)}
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

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() =>
              exportSingleGridWorkbook(
                `Class Timetable - ${clsName}`,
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
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-50 text-emerald-800 border border-emerald-300 text-xs font-extrabold cursor-pointer"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            Excel (.xlsx)
          </button>
          <button
            type="button"
            onClick={() =>
              printTimetable(`Class Timetable — ${clsName}`, buildPrintRows((d, p) => getCell(d, p.id), activeDays), activeDays)
            }
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 text-white text-xs font-extrabold cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            Print
          </button>
        </div>
      </div>

      <UltraGrid getCell={getCell} viewMode="class" />
    </div>
  );
}

export function TeacherViewTab() {
  const ctx = useTimetable();
  const {
    teachers,
    termEntries,
    activeDays,
    schoolDetails,
    bTerm,
    bYear,
    getTeacherName,
    getSubjectName,
    getSubjectCode,
    getFormName,
    getStreamName,
    getCurriculumForForm,
    printTimetable,
    allPeriodsSorted,
    subjects,
  } = ctx;

  const [tTeacher, setTTeacher] = useState(() => (teachers[0]?.id ? String(teachers[0].id) : ''));
  const [mode, setMode] = useState<'grid' | 'mobile'>('grid');
  const [mobileDay, setMobileDay] = useState<string>(activeDays[0] || 'Monday');

  useEffect(() => {
    if (!tTeacher && teachers[0]?.id) setTTeacher(String(teachers[0].id));
  }, [teachers, tTeacher]);

  const tid = Number(tTeacher);
  const tEntries = useMemo(
    () => termEntries.filter((e) => e.teacher_id === tid),
    [termEntries, tid]
  );

  const getCell = (day: string, pid: number) =>
    tEntries.find((e) => e.day_of_week === day && e.period_id === pid);

  const tName = getTeacherName(tid) || 'Teacher';

  const dayTimelineEntries = useMemo(() => {
    return allPeriodsSorted
      .map((p) => {
        const entry = getCell(mobileDay, p.id);
        return { period: p, entry };
      })
      .filter((x) => x.entry && x.entry.subject_id);
  }, [allPeriodsSorted, mobileDay, tEntries]);

  return (
    <div className="space-y-4">
      <div className="rounded-2xl bg-white/95 border border-slate-200/80 p-4 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={tTeacher}
            onChange={(e) => setTTeacher(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-extrabold min-w-[200px]"
          >
            {teachers.map((t) => {
              const cnt = termEntries.filter((e) => e.teacher_id === t.id).length;
              return (
                <option key={t.id} value={t.id}>
                  {t.first_name} {t.last_name} ({cnt}L/wk)
                </option>
              );
            })}
          </select>

          <span className="px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-700 text-xs font-black">
            {tEntries.length} Lessons / Week (TSC Cap 27)
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex bg-slate-100 p-1 rounded-xl">
            <button
              type="button"
              onClick={() => setMode('grid')}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold cursor-pointer ${
                mode === 'grid' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" /> Weekly Grid
            </button>
            <button
              type="button"
              onClick={() => setMode('mobile')}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold cursor-pointer ${
                mode === 'mobile' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500'
              }`}
            >
              <Smartphone className="w-3.5 h-3.5" /> Mobile Timeline
            </button>
          </div>

          <button
            type="button"
            onClick={() =>
              exportSingleGridWorkbook(
                `Teacher Timetable - ${tName}`,
                `${bTerm} ${bYear} • ${tEntries.length} Lessons/Week`,
                activeDays,
                allPeriodsSorted,
                (d, pid) => {
                  const e = getCell(d, pid);
                  if (!e) return null;
                  return {
                    main: getSubjectName(e.subject_id),
                    sub: `${getFormName(e.form_id)} ${getStreamName(e.stream_id)}${e.room ? ` • ${e.room}` : ''}`,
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
                `Teacher_${tName}`,
                tEntries,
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
              printPremiumTeacherReport({
                teacherName: tName,
                tscNumber: teachers.find((t) => t.id === tid)?.tsc_number,
                term: bTerm,
                year: bYear,
                schoolName: schoolDetails?.school_name,
                entries: tEntries,
                periods: allPeriodsSorted,
                getSubjectName,
                getFormName,
                getStreamName,
              })
            }
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-900 text-white text-xs font-extrabold cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" /> Teacher Report
          </button>
        </div>
      </div>

      {mode === 'grid' ? (
        <UltraGrid getCell={getCell} viewMode="teacher" />
      ) : (
        <div className="rounded-3xl bg-white/95 border border-slate-200/80 p-5 shadow-sm space-y-4">
          <div className="flex gap-2 overflow-x-auto pb-1">
            {activeDays.map((d) => (
              <TimelineDayPill
                key={d}
                day={d}
                shortLabel={DAY_SHORT[d] || d}
                count={tEntries.filter((e) => e.day_of_week === d).length}
                active={mobileDay === d}
                colorHex={DAY_COLORS[d] || '#2563eb'}
                onClick={() => setMobileDay(d)}
              />
            ))}
          </div>

          {dayTimelineEntries.length === 0 ? (
            <p className="text-center text-xs text-slate-400 py-10">
              No lessons scheduled for {tName} on {mobileDay}.
            </p>
          ) : (
            <div className="space-y-2.5">
              {dayTimelineEntries.map(({ period, entry }) => {
                if (!entry) return null;
                const sc = getSubjectColor(entry.subject_id || 0, subjects);
                const isRem =
                  period.period_type === 'remedial' ||
                  period.period_type === 'prep' ||
                  mobileDay === 'Saturday';
                return (
                  <MobileLessonCard
                    key={`${period.id}`}
                    periodNumber={period.period_number}
                    periodName={period.period_name}
                    startTime={period.start_time}
                    endTime={period.end_time}
                    subjectName={getSubjectName(entry.subject_id)}
                    subjectCode={getSubjectCode(entry.subject_id)}
                    classNameLabel={`${getFormName(entry.form_id)} ${getStreamName(entry.stream_id)}`}
                    roomName={entry.room || undefined}
                    curriculum={
                      isRem
                        ? period.period_type === 'prep'
                          ? 'PREP'
                          : 'REMEDIAL'
                        : getCurriculumForForm(entry.form_id)
                    }
                    isDouble={entry.is_double}
                    blockSpan={getEntryBlockSpan(entry, termEntries, allPeriodsSorted)}
                    isRemedial={isRem}
                    accentHex={sc.text}
                    bgHex={sc.bg}
                  />
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export function RoomViewTab() {
  const { classrooms, termEntries } = useTimetable();
  const [viewRoom, setViewRoom] = useState(() => classrooms[0]?.room_name || '');

  useEffect(() => {
    if (!viewRoom && classrooms[0]?.room_name) setViewRoom(classrooms[0].room_name);
  }, [classrooms, viewRoom]);

  const getCell = (day: string, pid: number) =>
    termEntries.find(
      (e) =>
        e.day_of_week === day &&
        e.period_id === pid &&
        (e.room || '').trim().toLowerCase() === viewRoom.trim().toLowerCase()
    );

  return (
    <div className="space-y-4">
      <div className="rounded-2xl bg-white/95 border border-slate-200/80 p-4 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <select
            value={viewRoom}
            onChange={(e) => setViewRoom(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-extrabold min-w-[200px]"
          >
            {classrooms.map((c) => (
              <option key={c.id || c.room_name} value={c.room_name}>
                {c.room_name} ({c.room_type} · cap {c.capacity})
              </option>
            ))}
          </select>
        </div>
      </div>

      <UltraGrid getCell={getCell} viewMode="room" />
    </div>
  );
}

export function MasterViewTab() {
  const ctx = useTimetable();
  const {
    termEntries,
    allPeriodsSorted,
    activeDays,
    subjects,
    classKeys,
    exportMasterExcel,
    getSubjectCode,
    getTeacherShort,
    getFormName,
    getStreamName,
  } = ctx;

  const [masterDay, setMasterDay] = useState<string>(activeDays[0] || 'Monday');
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 15;

  const schedPeriods = useMemo(
    () =>
      allPeriodsSorted.filter(
        (p) => p.period_type === 'lesson' || p.period_type === 'remedial' || p.period_type === 'prep'
      ),
    [allPeriodsSorted]
  );

  const totalPages = Math.max(1, Math.ceil(classKeys.length / PAGE_SIZE));
  const pagedClasses = classKeys.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  return (
    <div className="space-y-4">
      <div className="rounded-2xl bg-white/95 border border-slate-200/80 p-4 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-1.5 overflow-x-auto pb-1">
          {activeDays.map((d) => (
            <TimelineDayPill
              key={d}
              day={d}
              shortLabel={DAY_SHORT[d] || d}
              count={termEntries.filter((e) => e.day_of_week === d).length}
              active={masterDay === d}
              colorHex={DAY_COLORS[d] || '#2563eb'}
              onClick={() => setMasterDay(d)}
            />
          ))}
        </div>

        <button
          type="button"
          onClick={exportMasterExcel}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black shadow-xs cursor-pointer"
        >
          <FileSpreadsheet className="w-4 h-4" />
          Export 5-Sheet Master (.xlsx)
        </button>
      </div>

      <div className="rounded-3xl bg-white/95 border border-slate-200/80 p-4 shadow-sm overflow-x-auto">
        <table className="w-full min-w-[760px] border-collapse text-xs">
          <thead>
            <tr>
              <th className="p-2.5 bg-slate-900 text-white text-left font-black border border-slate-800">
                Class / Stream
              </th>
              {schedPeriods.map((p) => {
                const isRem = p.period_type === 'remedial' || p.period_type === 'prep';
                return (
                  <th
                    key={p.id}
                    className={`p-2 text-center font-black border ${
                      isRem
                        ? 'bg-amber-700 text-white border-amber-800'
                        : 'bg-slate-900 text-white border-slate-800'
                    }`}
                  >
                    <div>{p.period_name}</div>
                    <div className="text-[9px] font-mono font-normal opacity-80">
                      {p.start_time.slice(0, 5)}
                    </div>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {pagedClasses.map((ck) => (
              <tr key={`${ck.formId}_${ck.streamId}`} className="hover:bg-slate-50">
                <td className="p-2.5 font-black text-slate-900 border border-slate-200 whitespace-nowrap bg-slate-50">
                  {ck.formName} {ck.streamName}
                </td>
                {schedPeriods.map((p) => {
                  const e = termEntries.find(
                    (x) =>
                      x.day_of_week === masterDay &&
                      x.period_id === p.id &&
                      x.form_id === ck.formId &&
                      x.stream_id === ck.streamId
                  );
                  if (!e || !e.subject_id) {
                    return (
                      <td
                        key={p.id}
                        className="p-2 text-center text-slate-300 border border-slate-200"
                      >
                        —
                      </td>
                    );
                  }
                  const col = getSubjectColor(e.subject_id, subjects);
                  return (
                    <td key={p.id} className="p-1 border border-slate-200">
                      <div
                        className="rounded-lg p-1.5 text-center border"
                        style={{
                          backgroundColor: col.bg,
                          borderColor: col.border,
                          color: col.text,
                        }}
                      >
                        <div className="font-black text-[10px]">{getSubjectCode(e.subject_id)}</div>
                        <div className="text-[9px] font-semibold truncate">
                          {getTeacherShort(e.teacher_id) || 'Duty'}
                        </div>
                      </div>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>

        {totalPages > 1 && (
          <div className="flex items-center justify-between pt-3 text-xs">
            <span className="text-slate-500 font-semibold">
              Showing page {page} of {totalPages} ({classKeys.length} classes)
            </span>
            <div className="flex gap-1.5">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
                className="px-3 py-1 rounded-lg border border-slate-200 font-bold disabled:opacity-40 cursor-pointer"
              >
                Prev
              </button>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="px-3 py-1 rounded-lg border border-slate-200 font-bold disabled:opacity-40 cursor-pointer"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
