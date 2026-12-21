'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  Lock,
  Unlock,
  Undo2,
  ArrowLeftRight,
  Trash2,
  GripVertical,
  Sparkles,
  Plus,
  Building2,
  Clock,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { supabase } from '@/lib/supabase';
import { useTimetable } from './TimetableProvider';
import { getSubjectColor } from './timetable-colors';
import { CurriculumPill, Orb3D } from './MobileUltraPrimitives';
import type { Entry } from './timetable-types';

interface DragPayload {
  kind: 'card' | 'slot';
  subjectId: number | null;
  teacherId: number | null;
  room: string | null;
  isDouble: boolean;
  sourceDay?: string;
  sourcePeriodId?: number;
}

interface UndoAction {
  label: string;
  formId: number;
  streamId: number;
  snapshot: Entry[];
}

export default function EditorTab() {
  const ctx = useTimetable();
  const {
    forms,
    streams,
    subjects,
    teachers,
    classrooms,
    termEntries,
    termReqs,
    allPeriodsSorted,
    activeDays,
    includeSaturday,
    setIncludeSaturday,
    pinnedKeys,
    isPinnedCell,
    togglePinCell,
    bTerm,
    bYear,
    fetchAll,
    getSubjectCode,
    getSubjectName,
    getTeacherShort,
    getTeacherName,
    getFormName,
    getStreamName,
    getClassName,
    getCurriculumForForm,
    isTeacherBusy,
    isAvailable,
    getTeacherForSubjectClass,
  } = ctx;

  const [selFormId, setSelFormId] = useState<number>(() => forms[0]?.id || 0);
  const [selStreamId, setSelStreamId] = useState<number>(() => streams[0]?.id || 0);
  const [showRemedialRows, setShowRemedialRows] = useState<boolean>(true);
  const [dragging, setDragging] = useState<DragPayload | null>(null);
  const [swapSource, setSwapSource] = useState<{ day: string; periodId: number } | null>(null);
  const [swapMode, setSwapMode] = useState<boolean>(false);
  const [undoStack, setUndoStack] = useState<UndoAction[]>([]);
  const [busySaving, setBusySaving] = useState(false);

  // Modal state for clicking any grid cell directly
  const [cellModal, setCellModal] = useState<{ day: string; periodId: number } | null>(null);
  const [mSubjId, setMSubjId] = useState<string>('');
  const [mTeachId, setMTeachId] = useState<string>('');
  const [mRoom, setMRoom] = useState<string>('');
  const [mIsDouble, setMIsDouble] = useState<boolean>(false);

  useEffect(() => {
    if (!selFormId && forms.length > 0) setSelFormId(forms[0].id);
    if (!selStreamId && streams.length > 0) setSelStreamId(streams[0].id);
  }, [forms, streams, selFormId, selStreamId]);

  const classEntries = useMemo(
    () =>
      termEntries.filter((e) => e.form_id === selFormId && e.stream_id === selStreamId),
    [termEntries, selFormId, selStreamId]
  );

  const classReqs = useMemo(
    () => termReqs.filter((r) => r.form_id === selFormId && r.stream_id === selStreamId),
    [termReqs, selFormId, selStreamId]
  );

  const displayPeriods = useMemo(
    () =>
      allPeriodsSorted.filter((p) =>
        showRemedialRows
          ? true
          : p.period_type !== 'remedial' && p.period_type !== 'prep'
      ),
    [allPeriodsSorted, showRemedialRows]
  );

  // Card Dock items: compare class requirements against placed count
  const dockCards = useMemo(() => {
    const placedCounts = new Map<number, number>();
    classEntries.forEach((e) => {
      if (e.subject_id) placedCounts.set(e.subject_id, (placedCounts.get(e.subject_id) || 0) + 1);
    });

    if (classReqs.length > 0) {
      return classReqs.map((r) => {
        const placed = placedCounts.get(r.subject_id) || 0;
        return {
          subjectId: r.subject_id,
          teacherId: r.teacher_id ?? getTeacherForSubjectClass(r.subject_id, selFormId, selStreamId),
          required: r.lessons_per_week,
          placed,
          remaining: Math.max(0, r.lessons_per_week - placed),
          allowDouble: r.allow_double,
        };
      });
    }

    // Fallback when no requirements configured yet: show all active subjects
    return subjects.slice(0, 14).map((s) => {
      const placed = placedCounts.get(s.id) || 0;
      return {
        subjectId: s.id,
        teacherId: getTeacherForSubjectClass(s.id, selFormId, selStreamId),
        required: 5,
        placed,
        remaining: Math.max(0, 5 - placed),
        allowDouble: false,
      };
    });
  }, [classEntries, classReqs, subjects, selFormId, selStreamId, getTeacherForSubjectClass]);

  const pushUndo = (label: string) => {
    setUndoStack((prev) => [
      { label, formId: selFormId, streamId: selStreamId, snapshot: classEntries.map((e) => ({ ...e })) },
      ...prev.slice(0, 14),
    ]);
  };

  const handleUndo = async () => {
    const last = undoStack[0];
    if (!last) return;
    setBusySaving(true);
    try {
      await supabase
        .from('school_timetable_entries')
        .delete()
        .eq('form_id', last.formId)
        .eq('stream_id', last.streamId)
        .eq('term', bTerm)
        .eq('year', bYear);

      if (last.snapshot.length > 0) {
        const payload = last.snapshot.map((e) => ({
          day_of_week: e.day_of_week,
          period_id: e.period_id,
          form_id: e.form_id,
          stream_id: e.stream_id,
          subject_id: e.subject_id,
          teacher_id: e.teacher_id,
          room: e.room,
          is_double: e.is_double,
          term: e.term,
          year: e.year,
        }));
        await supabase.from('school_timetable_entries').insert(payload);
      }
      setUndoStack((prev) => prev.slice(1));
      toast.success(`Undid: ${last.label}`);
      await fetchAll();
    } finally {
      setBusySaving(false);
    }
  };

  // Real-time Traffic-Light Heatmap evaluator while dragging or swapping
  const evaluateSlotHealth = (
    day: string,
    periodId: number,
    candidateTeacherId: number | null,
    candidateRoom: string | null
  ): { tone: 'green' | 'amber' | 'red' | 'locked' | 'neutral'; reason: string } => {
    if (isPinnedCell(day, periodId, selFormId, selStreamId)) {
      return { tone: 'locked', reason: 'Pinned / locked slot — unpin to modify' };
    }
    if (candidateTeacherId) {
      const busyElsewhere = isTeacherBusy(
        candidateTeacherId,
        day,
        periodId,
        selFormId,
        selStreamId
      );
      if (busyElsewhere) {
        return {
          tone: 'red',
          reason: `Teacher clash: ${getTeacherShort(candidateTeacherId)} is in ${getClassName(
            busyElsewhere.form_id,
            busyElsewhere.stream_id
          )}`,
        };
      }
      if (!isAvailable(candidateTeacherId, day, periodId)) {
        return {
          tone: 'red',
          reason: `${getTeacherShort(candidateTeacherId)} marked unavailable`,
        };
      }
      const dayLoad = termEntries.filter(
        (e) => e.teacher_id === candidateTeacherId && e.day_of_week === day
      ).length;
      if (dayLoad >= 6) {
        return {
          tone: 'amber',
          reason: `Heavy day (${dayLoad} lessons already on ${day})`,
        };
      }
    }
    if (candidateRoom && candidateRoom.trim()) {
      const roomUsed = termEntries.find(
        (e) =>
          (e.room || '').trim().toLowerCase() === candidateRoom.trim().toLowerCase() &&
          e.day_of_week === day &&
          e.period_id === periodId &&
          !(e.form_id === selFormId && e.stream_id === selStreamId)
      );
      if (roomUsed) {
        return {
          tone: 'red',
          reason: `Room ${candidateRoom} occupied by ${getClassName(roomUsed.form_id, roomUsed.stream_id)}`,
        };
      }
    }
    return { tone: 'green', reason: 'Optimal clash-free slot' };
  };

  const placeIntoSlot = async (
    day: string,
    periodId: number,
    payload: {
      subjectId: number | null;
      teacherId: number | null;
      room: string | null;
      isDouble: boolean;
      sourceDay?: string;
      sourcePeriodId?: number;
    }
  ) => {
    if (isPinnedCell(day, periodId, selFormId, selStreamId)) {
      toast.error('Destination slot is pinned/locked 🔒');
      return;
    }
    if (
      payload.sourceDay &&
      payload.sourcePeriodId &&
      isPinnedCell(payload.sourceDay, payload.sourcePeriodId, selFormId, selStreamId)
    ) {
      toast.error('Source slot is pinned/locked 🔒');
      return;
    }

    const health = evaluateSlotHealth(day, periodId, payload.teacherId, payload.room);
    if (health.tone === 'red') {
      const force = confirm(`Conflict Warning: ${health.reason}\n\nProceed anyway?`);
      if (!force) return;
    }

    setBusySaving(true);
    try {
      pushUndo(
        payload.sourceDay
          ? `Move ${getSubjectCode(payload.subjectId)} to ${day}`
          : `Place ${getSubjectCode(payload.subjectId)} on ${day}`
      );

      const destExisting = classEntries.find(
        (e) => e.day_of_week === day && e.period_id === periodId
      );

      // Remove destination existing
      await supabase
        .from('school_timetable_entries')
        .delete()
        .eq('day_of_week', day)
        .eq('period_id', periodId)
        .eq('form_id', selFormId)
        .eq('stream_id', selStreamId)
        .eq('term', bTerm)
        .eq('year', bYear);

      // If dragged from another slot inside this grid, clear source & swap if destination had an item
      if (payload.sourceDay && payload.sourcePeriodId) {
        await supabase
          .from('school_timetable_entries')
          .delete()
          .eq('day_of_week', payload.sourceDay)
          .eq('period_id', payload.sourcePeriodId)
          .eq('form_id', selFormId)
          .eq('stream_id', selStreamId)
          .eq('term', bTerm)
          .eq('year', bYear);

        if (destExisting && destExisting.subject_id) {
          await supabase.from('school_timetable_entries').insert([
            {
              day_of_week: payload.sourceDay,
              period_id: payload.sourcePeriodId,
              form_id: selFormId,
              stream_id: selStreamId,
              subject_id: destExisting.subject_id,
              teacher_id: destExisting.teacher_id,
              room: destExisting.room,
              is_double: destExisting.is_double,
              term: bTerm,
              year: bYear,
            },
          ]);
        }
      }

      if (payload.subjectId) {
        const { error } = await supabase.from('school_timetable_entries').insert([
          {
            day_of_week: day,
            period_id: periodId,
            form_id: selFormId,
            stream_id: selStreamId,
            subject_id: payload.subjectId,
            teacher_id: payload.teacherId,
            room: payload.room,
            is_double: payload.isDouble,
            term: bTerm,
            year: bYear,
          },
        ]);
        if (error) throw error;
      }

      toast.success(
        payload.sourceDay ? 'Slot moved / swapped!' : `Placed ${getSubjectName(payload.subjectId)}`
      );
      await fetchAll();
    } catch (err: any) {
      toast.error(err?.message || 'Save error');
    } finally {
      setBusySaving(false);
    }
  };

  const handleCellClick = async (day: string, periodId: number) => {
    // If swapMode active: 2-click swap
    if (swapMode) {
      if (!swapSource) {
        const src = classEntries.find((e) => e.day_of_week === day && e.period_id === periodId);
        if (!src || !src.subject_id) {
          toast('Select a non-empty lesson first to swap', { icon: 'ℹ️' });
          return;
        }
        setSwapSource({ day, periodId });
        toast('Now click target slot to swap with', { icon: '🔀' });
        return;
      }
      if (swapSource.day === day && swapSource.periodId === periodId) {
        setSwapSource(null);
        return;
      }
      const srcEntry = classEntries.find(
        (e) => e.day_of_week === swapSource.day && e.period_id === swapSource.periodId
      );
      setSwapSource(null);
      if (srcEntry) {
        await placeIntoSlot(day, periodId, {
          subjectId: srcEntry.subject_id,
          teacherId: srcEntry.teacher_id,
          room: srcEntry.room,
          isDouble: srcEntry.is_double,
          sourceDay: srcEntry.day_of_week,
          sourcePeriodId: srcEntry.period_id,
        });
      }
      return;
    }

    // Open direct cell editor modal
    const existing = classEntries.find((e) => e.day_of_week === day && e.period_id === periodId);
    setMSubjId(existing?.subject_id ? String(existing.subject_id) : '');
    setMTeachId(existing?.teacher_id ? String(existing.teacher_id) : '');
    setMRoom(existing?.room || '');
    setMIsDouble(Boolean(existing?.is_double));
    setCellModal({ day, periodId });
  };

  const handleSaveModal = async () => {
    if (!cellModal) return;
    if (!mSubjId) {
      toast.error('Please pick a subject');
      return;
    }
    await placeIntoSlot(cellModal.day, cellModal.periodId, {
      subjectId: Number(mSubjId),
      teacherId: mTeachId ? Number(mTeachId) : null,
      room: mRoom.trim() || null,
      isDouble: mIsDouble,
    });
    setCellModal(null);
  };

  const handleDeleteCell = async (day: string, periodId: number) => {
    if (isPinnedCell(day, periodId, selFormId, selStreamId)) {
      toast.error('Unpin this cell first before clearing 🔒');
      return;
    }
    setBusySaving(true);
    try {
      pushUndo(`Clear ${day} P${periodId}`);
      await supabase
        .from('school_timetable_entries')
        .delete()
        .eq('day_of_week', day)
        .eq('period_id', periodId)
        .eq('form_id', selFormId)
        .eq('stream_id', selStreamId)
        .eq('term', bTerm)
        .eq('year', bYear);
      toast.success('Slot cleared');
      setCellModal(null);
      await fetchAll();
    } finally {
      setBusySaving(false);
    }
  };

  const activeTrack = selFormId ? getCurriculumForForm(selFormId) : '844';

  return (
    <div className="space-y-4">
      {/* ── EDITOR TOOLBAR ── */}
      <div className="rounded-3xl bg-white/95 border border-slate-200/80 p-4 shadow-sm flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <Orb3D icon={<Sparkles className="w-5 h-5" />} tone="indigo" size="sm" />
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-black text-slate-900">
                ASc Pro Interactive Drag & Drop Editor
              </h2>
              {selFormId > 0 && <CurriculumPill track={activeTrack} size="sm" />}
            </div>
            <p className="text-[11px] text-slate-500">
              Drag cards from Dock to any slot, swap lessons, lock pinned cells 🔒, or hover to inspect teacher clash heatmap
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={selFormId}
            onChange={(e) => {
              setSelFormId(Number(e.target.value));
              setSwapSource(null);
            }}
            className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-extrabold text-slate-800"
          >
            {forms.map((f) => (
              <option key={f.id} value={f.id}>
                {f.form_name} ({getCurriculumForForm(f.id) === 'CBC' ? 'CBC' : '8-4-4'})
              </option>
            ))}
          </select>

          <select
            value={selStreamId}
            onChange={(e) => {
              setSelStreamId(Number(e.target.value));
              setSwapSource(null);
            }}
            className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-extrabold text-slate-800"
          >
            {streams.map((s) => (
              <option key={s.id} value={s.id}>
                {s.stream_name}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => {
              setSwapMode((v) => !v);
              setSwapSource(null);
            }}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-extrabold transition-all cursor-pointer ${
              swapMode
                ? 'bg-indigo-600 text-white border-indigo-700 shadow-sm'
                : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
            }`}
          >
            <ArrowLeftRight className="w-3.5 h-3.5" />
            {swapMode ? (swapSource ? 'Pick Destination...' : 'Swap Mode ON') : 'Swap Slots'}
          </button>

          <button
            type="button"
            onClick={() => setShowRemedialRows((v) => !v)}
            className={`px-3 py-2 rounded-xl border text-xs font-extrabold cursor-pointer ${
              showRemedialRows
                ? 'bg-amber-50 text-amber-800 border-amber-300'
                : 'bg-slate-50 text-slate-600 border-slate-200'
            }`}
          >
            {showRemedialRows ? '✓ Remedials Shown' : 'Regular Only'}
          </button>

          <button
            type="button"
            onClick={() => setIncludeSaturday(!includeSaturday)}
            className={`px-3 py-2 rounded-xl border text-xs font-extrabold cursor-pointer ${
              includeSaturday
                ? 'bg-teal-600 text-white border-teal-700'
                : 'bg-slate-50 text-slate-600 border-slate-200'
            }`}
          >
            {includeSaturday ? '✓ Sat' : '+ Sat'}
          </button>

          <button
            type="button"
            disabled={undoStack.length === 0 || busySaving}
            onClick={handleUndo}
            className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-extrabold text-slate-700 disabled:opacity-40 cursor-pointer"
          >
            <Undo2 className="w-3.5 h-3.5" />
            Undo ({undoStack.length})
          </button>
        </div>
      </div>

      {/* ── MAIN WORKSPACE: LEFT CARDS DOCK + RIGHT HEATMAP TIMETABLE GRID ── */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
        {/* LEFT: DRAGGABLE LESSON CARDS DOCK */}
        <div className="xl:col-span-3 rounded-3xl bg-white/95 border border-slate-200/80 p-4 shadow-sm xl:sticky xl:top-4">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h3 className="text-xs font-black uppercase tracking-wider text-slate-800">
                Lesson Cards Dock
              </h3>
              <p className="text-[11px] text-slate-500">
                Drag any card onto the grid →
              </p>
            </div>
            <span className="px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 text-[10px] font-black">
              {dockCards.reduce((a, c) => a + c.placed, 0)}/{dockCards.reduce((a, c) => a + c.required, 0)}
            </span>
          </div>

          <div className="space-y-2 max-h-[600px] overflow-y-auto pr-1">
            {dockCards.map((card) => {
              const col = getSubjectColor(card.subjectId, subjects);
              const done = card.remaining === 0 && card.placed >= card.required;
              return (
                <div
                  key={card.subjectId}
                  draggable
                  onDragStart={() =>
                    setDragging({
                      kind: 'card',
                      subjectId: card.subjectId,
                      teacherId: card.teacherId,
                      room: null,
                      isDouble: card.allowDouble,
                    })
                  }
                  onDragEnd={() => setDragging(null)}
                  className="group flex items-center gap-2 p-2.5 rounded-2xl border cursor-grab active:cursor-grabbing transition-all hover:shadow-sm"
                  style={{
                    backgroundColor: done ? '#f8fafc' : col.bg,
                    borderColor: done ? '#e2e8f0' : col.border,
                    opacity: done ? 0.72 : 1,
                  }}
                >
                  <GripVertical className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1">
                      <span
                        className="text-xs font-black truncate"
                        style={{ color: done ? '#475569' : col.text }}
                      >
                        {getSubjectName(card.subjectId)}
                      </span>
                      <span
                        className={`shrink-0 px-1.5 py-0.2 rounded-full text-[9px] font-black ${
                          done
                            ? 'bg-emerald-100 text-emerald-700'
                            : 'bg-white/90 text-slate-800 border border-slate-200'
                        }`}
                      >
                        {card.placed}/{card.required}
                      </span>
                    </div>
                    <div className="text-[10px] font-semibold text-slate-600 truncate mt-0.5">
                      👤 {card.teacherId ? getTeacherShort(card.teacherId) : 'Assign Teacher'}
                      {card.allowDouble ? ' · 2× Lab' : ''}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* RIGHT: HEATMAP INTERACTIVE TIMETABLE MATRIX */}
        <div className="xl:col-span-9 rounded-3xl bg-white/95 border border-slate-200/80 p-4 shadow-sm overflow-x-auto">
          {dragging && (
            <div className="mb-3 px-3.5 py-2 rounded-2xl bg-indigo-50 border border-indigo-200 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-extrabold text-indigo-900">
                Dragging: {getSubjectName(dragging.subjectId)}{' '}
                {dragging.teacherId ? `(${getTeacherShort(dragging.teacherId)})` : ''}
              </span>
              <div className="flex items-center gap-3 text-[11px] font-bold">
                <span className="inline-flex items-center gap-1 text-emerald-700">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" /> Free Optimal
                </span>
                <span className="inline-flex items-center gap-1 text-amber-700">
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-400" /> Busy Day
                </span>
                <span className="inline-flex items-center gap-1 text-rose-700">
                  <span className="w-2.5 h-2.5 rounded-full bg-rose-500" /> Teacher/Room Clash
                </span>
              </div>
            </div>
          )}

          <table className="w-full min-w-[760px] border-collapse">
            <thead>
              <tr>
                <th className="p-2.5 text-left text-[11px] font-black uppercase tracking-wider text-slate-600 bg-slate-100 border border-slate-200 w-36">
                  Period & Time
                </th>
                {activeDays.map((day) => (
                  <th
                    key={day}
                    className={`p-2.5 text-center text-[11px] font-black uppercase tracking-wider border border-slate-200 ${
                      day === 'Saturday'
                        ? 'bg-teal-700 text-white'
                        : 'bg-slate-900 text-white'
                    }`}
                  >
                    {day}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {displayPeriods.map((p) => {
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
                        className="p-2 text-center text-xs font-extrabold bg-amber-50/90 text-amber-900 border border-amber-200"
                      >
                        ☕ {p.period_name} ({p.start_time.slice(0, 5)} – {p.end_time.slice(0, 5)})
                      </td>
                    </tr>
                  );
                }

                return (
                  <tr key={p.id}>
                    <td
                      className={`p-2.5 border border-slate-200 align-middle ${
                        isRem ? 'bg-amber-50/60' : 'bg-slate-50/80'
                      }`}
                    >
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-black text-slate-900">{p.period_name}</span>
                        {isRem && (
                          <span className="px-1.5 py-0.2 rounded bg-amber-200 text-amber-950 text-[9px] font-black uppercase">
                            {p.period_type}
                          </span>
                        )}
                      </div>
                      <div className="text-[10px] font-mono text-slate-500 mt-0.5">
                        {p.start_time.slice(0, 5)} – {p.end_time.slice(0, 5)}
                      </div>
                    </td>

                    {activeDays.map((day) => {
                      const entry = classEntries.find(
                        (e) => e.day_of_week === day && e.period_id === p.id
                      );
                      const pinned = isPinnedCell(day, p.id, selFormId, selStreamId);
                      const isSwapSrc =
                        swapSource?.day === day && swapSource?.periodId === p.id;

                      const heat = dragging
                        ? evaluateSlotHealth(day, p.id, dragging.teacherId, dragging.room)
                        : null;

                      const heatRing =
                        heat?.tone === 'green'
                          ? 'ring-2 ring-emerald-400 bg-emerald-50/50'
                          : heat?.tone === 'amber'
                            ? 'ring-2 ring-amber-400 bg-amber-50/60'
                            : heat?.tone === 'red' || heat?.tone === 'locked'
                              ? 'ring-2 ring-rose-400 bg-rose-50/60'
                              : '';

                      const sc = entry?.subject_id
                        ? getSubjectColor(entry.subject_id, subjects)
                        : null;

                      return (
                        <td
                          key={day}
                          title={heat?.reason || 'Click to edit or drop a card here'}
                          onDragOver={(ev) => ev.preventDefault()}
                          onDrop={async (ev) => {
                            ev.preventDefault();
                            if (!dragging) return;
                            const pld = dragging;
                            setDragging(null);
                            await placeIntoSlot(day, p.id, pld);
                          }}
                          onClick={() => handleCellClick(day, p.id)}
                          className={`p-1.5 border border-slate-200 align-top cursor-pointer transition-all relative ${heatRing} ${
                            isSwapSrc ? 'ring-2 ring-indigo-600 bg-indigo-50' : ''
                          }`}
                        >
                          {entry && entry.subject_id ? (
                            <div
                              draggable={!pinned}
                              onDragStart={(ev) => {
                                ev.stopPropagation();
                                setDragging({
                                  kind: 'slot',
                                  subjectId: entry.subject_id,
                                  teacherId: entry.teacher_id,
                                  room: entry.room,
                                  isDouble: entry.is_double,
                                  sourceDay: day,
                                  sourcePeriodId: p.id,
                                });
                              }}
                              onDragEnd={() => setDragging(null)}
                              className="group relative rounded-xl p-2 border shadow-2xs transition-transform hover:-translate-y-0.5"
                              style={{
                                backgroundColor: sc?.bg || '#dbeafe',
                                borderColor: pinned ? '#0f172a' : sc?.border || '#93c5fd',
                              }}
                            >
                              {/* Pin Toggle Button */}
                              <button
                                type="button"
                                title={pinned ? 'Unpin cell' : 'Pin & lock against Auto-Gen'}
                                onClick={(ev) => {
                                  ev.stopPropagation();
                                  togglePinCell(day, p.id, selFormId, selStreamId);
                                }}
                                className={`absolute top-1 right-1 p-1 rounded-md transition-opacity cursor-pointer ${
                                  pinned
                                    ? 'bg-slate-900 text-white opacity-100'
                                    : 'bg-white/80 text-slate-500 opacity-0 group-hover:opacity-100 hover:text-slate-900'
                                }`}
                              >
                                {pinned ? (
                                  <Lock className="w-2.5 h-2.5" />
                                ) : (
                                  <Unlock className="w-2.5 h-2.5" />
                                )}
                              </button>

                              <div
                                className="text-[11px] font-black pr-5 leading-tight truncate"
                                style={{ color: sc?.text || '#1e40af' }}
                              >
                                {getSubjectName(entry.subject_id)}
                              </div>
                              <div className="text-[10px] font-bold text-slate-700 truncate mt-0.5">
                                {entry.teacher_id ? getTeacherShort(entry.teacher_id) : 'No Teacher'}
                              </div>
                              <div className="flex flex-wrap items-center gap-1 mt-1">
                                {entry.room && (
                                  <span className="px-1.5 py-0.2 rounded bg-white/85 text-[9px] font-bold text-slate-700">
                                    📍 {entry.room}
                                  </span>
                                )}
                                {entry.is_double && (
                                  <span className="px-1.5 py-0.2 rounded bg-indigo-600 text-white text-[8.5px] font-black">
                                    2×
                                  </span>
                                )}
                              </div>
                            </div>
                          ) : (
                            <div className="h-14 flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 text-slate-400 hover:border-blue-400 hover:text-blue-600 transition-colors">
                              <Plus className="w-3.5 h-3.5" />
                              {heat && (
                                <span
                                  className={`text-[8.5px] font-bold mt-0.5 ${
                                    heat.tone === 'red'
                                      ? 'text-rose-600'
                                      : heat.tone === 'amber'
                                        ? 'text-amber-700'
                                        : 'text-emerald-700'
                                  }`}
                                >
                                  {heat.tone === 'red'
                                    ? 'Clash'
                                    : heat.tone === 'amber'
                                      ? 'Busy'
                                      : 'Drop'}
                                </span>
                              )}
                            </div>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* ── MODAL: DIRECT CELL EDITOR ── */}
      {cellModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <span className="px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 text-[10px] font-black uppercase">
                  {cellModal.day} · {allPeriodsSorted.find((p) => p.id === cellModal.periodId)?.period_name}
                </span>
                <h3 className="text-base font-black text-slate-900 mt-1">
                  {getClassName(selFormId, selStreamId)} — Edit Slot
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setCellModal(null)}
                className="text-slate-400 hover:text-slate-700 text-lg font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="text-[11px] font-bold text-slate-600 uppercase">Subject</label>
                <select
                  value={mSubjId}
                  onChange={(e) => {
                    const v = e.target.value;
                    setMSubjId(v);
                    if (v) {
                      const defT = getTeacherForSubjectClass(Number(v), selFormId, selStreamId);
                      if (defT) setMTeachId(String(defT));
                    }
                  }}
                  className="mt-1 w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold"
                >
                  <option value="">Select Subject...</option>
                  {subjects.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.subject_name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-[11px] font-bold text-slate-600 uppercase">Teacher (Live Conflict Check)</label>
                <select
                  value={mTeachId}
                  onChange={(e) => setMTeachId(e.target.value)}
                  className="mt-1 w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold"
                >
                  <option value="">Unassigned</option>
                  {teachers.map((t) => {
                    const busy = isTeacherBusy(
                      t.id,
                      cellModal.day,
                      cellModal.periodId,
                      selFormId,
                      selStreamId
                    );
                    const unavail = !isAvailable(t.id, cellModal.day, cellModal.periodId);
                    return (
                      <option key={t.id} value={t.id}>
                        {t.first_name} {t.last_name}
                        {busy
                          ? ` ⛔ CLASH (${getClassName(busy.form_id, busy.stream_id)})`
                          : unavail
                            ? ' ⚠️ Unavailable'
                            : ' ✓ Free'}
                      </option>
                    );
                  })}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-bold text-slate-600 uppercase">Room / Lab</label>
                  <select
                    value={mRoom}
                    onChange={(e) => setMRoom(e.target.value)}
                    className="mt-1 w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold"
                  >
                    <option value="">Homeroom</option>
                    {classrooms.map((r) => (
                      <option key={r.id || r.room_name} value={r.room_name}>
                        {r.room_name} ({r.room_type})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex items-end pb-1">
                  <label className="flex items-center gap-2 px-3 py-2 rounded-xl border border-slate-200 w-full cursor-pointer">
                    <input
                      type="checkbox"
                      checked={mIsDouble}
                      onChange={(e) => setMIsDouble(e.target.checked)}
                      className="rounded border-slate-300"
                    />
                    <span className="text-xs font-bold text-slate-800">2× Double Lab</span>
                  </label>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 pt-2">
              <button
                type="button"
                onClick={() => handleDeleteCell(cellModal.day, cellModal.periodId)}
                className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-rose-200 text-rose-700 hover:bg-rose-50 text-xs font-extrabold cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Clear
              </button>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setCellModal(null)}
                  className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={busySaving}
                  onClick={handleSaveModal}
                  className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-black shadow-sm cursor-pointer disabled:opacity-60"
                >
                  Save Slot
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
