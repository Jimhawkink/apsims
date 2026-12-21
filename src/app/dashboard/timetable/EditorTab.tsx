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
  Search,
  ShieldCheck,
  ShieldAlert,
  Paintbrush,
  Zap,
  AlertTriangle,
  FileSpreadsheet,
  Printer,
  CheckCircle2,
  Layers,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { supabase } from '@/lib/supabase';
import { useTimetable } from './TimetableProvider';
import {
  getSubjectColor,
  findContiguousBlockPeriods,
  getEntryBlockSpan,
} from './timetable-colors';
import {
  CurriculumPill,
  Orb3D,
  APSIMSToggleSwitch,
} from './MobileUltraPrimitives';
import type { Entry, Period } from './timetable-types';

interface DragPayload {
  kind: 'card' | 'slot';
  subjectId: number | null;
  teacherId: number | null;
  room: string | null;
  blockSize: 1 | 2 | 3;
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
    schedulablePeriods,
    activeDays,
    includeSaturday,
    setIncludeSaturday,
    isPinnedCell,
    togglePinCell,
    getBlockRule,
    setBlockRule,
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
    getAssignmentsForClass,
    exportMasterExcel,
    printTimetable,
    buildPrintRows,
  } = ctx;

  const [selFormId, setSelFormId] = useState<number>(() => forms[0]?.id || 0);
  const [selStreamId, setSelStreamId] = useState<number>(() => streams[0]?.id || 0);
  const [showRemedialRows, setShowRemedialRows] = useState<boolean>(true);

  // Ultra Pro Controls
  const [strictGuard, setStrictGuard] = useState<boolean>(true);
  const [activeBlockSize, setActiveBlockSize] = useState<1 | 2 | 3>(1);
  const [paintCard, setPaintCard] = useState<{
    subjectId: number;
    teacherId: number | null;
    blockSize: 1 | 2 | 3;
  } | null>(null);
  const [dragging, setDragging] = useState<DragPayload | null>(null);
  const [swapSource, setSwapSource] = useState<{ day: string; periodId: number } | null>(null);
  const [swapMode, setSwapMode] = useState<boolean>(false);
  const [undoStack, setUndoStack] = useState<UndoAction[]>([]);
  const [busySaving, setBusySaving] = useState(false);

  // Dock Search & Filter
  const [dockSearch, setDockSearch] = useState('');
  const [dockFilter, setDockFilter] = useState<'all' | 'remaining' | 'linked'>('all');
  const [showClashDrawer, setShowClashDrawer] = useState(false);

  // Direct Cell Modal
  const [cellModal, setCellModal] = useState<{ day: string; periodId: number } | null>(null);
  const [mSubjId, setMSubjId] = useState<string>('');
  const [mTeachId, setMTeachId] = useState<string>('');
  const [mRoom, setMRoom] = useState<string>('');
  const [mBlockSize, setMBlockSize] = useState<1 | 2 | 3>(1);
  const [freeTeachersOnly, setFreeTeachersOnly] = useState<boolean>(true);

  useEffect(() => {
    if (!selFormId && forms.length > 0) setSelFormId(forms[0].id);
    if (!selStreamId && streams.length > 0) setSelStreamId(streams[0].id);
  }, [forms, streams, selFormId, selStreamId]);

  const classEntries = useMemo(
    () => termEntries.filter((e) => e.form_id === selFormId && e.stream_id === selStreamId),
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

  // Real-time School-Wide Conflict Scanner (Teacher Double-Books + Room Double-Books + Unavail)
  const schoolClashes = useMemo(() => {
    const tMap = new Map<string, Entry[]>();
    const rMap = new Map<string, Entry[]>();
    termEntries.forEach((e) => {
      if (e.teacher_id) {
        const tk = `${e.teacher_id}__${e.day_of_week}__${e.period_id}`;
        if (!tMap.has(tk)) tMap.set(tk, []);
        tMap.get(tk)!.push(e);
      }
      if (e.room && e.room.trim()) {
        const rk = `${e.room.trim().toLowerCase()}__${e.day_of_week}__${e.period_id}`;
        if (!rMap.has(rk)) rMap.set(rk, []);
        rMap.get(rk)!.push(e);
      }
    });

    const list: {
      kind: 'teacher' | 'room';
      label: string;
      detail: string;
      day: string;
      periodId: number;
      entries: Entry[];
    }[] = [];

    tMap.forEach((arr) => {
      if (arr.length > 1) {
        const e0 = arr[0];
        const per = allPeriodsSorted.find((p) => p.id === e0.period_id);
        list.push({
          kind: 'teacher',
          label: `${getTeacherName(e0.teacher_id)} double-booked`,
          detail: `${e0.day_of_week} · ${per?.period_name || ''} — ${arr
            .map((x) => `${getClassName(x.form_id, x.stream_id)} (${getSubjectCode(x.subject_id)})`)
            .join(' vs ')}`,
          day: e0.day_of_week,
          periodId: e0.period_id,
          entries: arr,
        });
      }
    });

    rMap.forEach((arr) => {
      if (arr.length > 1) {
        const e0 = arr[0];
        const per = allPeriodsSorted.find((p) => p.id === e0.period_id);
        list.push({
          kind: 'room',
          label: `Room ${e0.room} conflict`,
          detail: `${e0.day_of_week} · ${per?.period_name || ''} — ${arr
            .map((x) => getClassName(x.form_id, x.stream_id))
            .join(' vs ')}`,
          day: e0.day_of_week,
          periodId: e0.period_id,
          entries: arr,
        });
      }
    });

    return list;
  }, [termEntries, allPeriodsSorted, getTeacherName, getClassName, getSubjectCode]);

  const classClashCellKeys = useMemo(() => {
    const s = new Set<string>();
    schoolClashes.forEach((c) => {
      c.entries.forEach((e) => {
        if (e.form_id === selFormId && e.stream_id === selStreamId) {
          s.add(`${e.day_of_week}__${e.period_id}`);
        }
      });
    });
    return s;
  }, [schoolClashes, selFormId, selStreamId]);

  // Build Dock Cards prioritizing Requirements -> Subject-Teacher links -> Other Subjects
  const dockCards = useMemo(() => {
    const placedCounts = new Map<number, number>();
    classEntries.forEach((e) => {
      if (e.subject_id) placedCounts.set(e.subject_id, (placedCounts.get(e.subject_id) || 0) + 1);
    });

    const classLinks = selFormId && selStreamId ? getAssignmentsForClass(selFormId, selStreamId) : [];
    const linkedSubjectIds = new Set(classLinks.map((l) => l.subject_id));
    const reqMap = new Map<number, (typeof classReqs)[number]>();
    classReqs.forEach((r) => reqMap.set(r.subject_id, r));

    const items = subjects.map((s) => {
      const req = reqMap.get(s.id);
      const tId = req?.teacher_id ?? getTeacherForSubjectClass(s.id, selFormId, selStreamId);
      const placed = placedCounts.get(s.id) || 0;
      const required = req ? req.lessons_per_week : linkedSubjectIds.has(s.id) ? 4 : 5;
      const rule = getBlockRule(selFormId, selStreamId, s.id, req?.allow_double);
      return {
        subjectId: s.id,
        subjectName: s.subject_name,
        subjectCode: s.subject_code || s.subject_name.slice(0, 4).toUpperCase(),
        teacherId: tId,
        required,
        placed,
        remaining: Math.max(0, required - placed),
        blockSize: rule.blockSize,
        hasReq: Boolean(req),
        hasLink: linkedSubjectIds.has(s.id) || Boolean(tId),
      };
    });

    // Sort: Requirements & Class-linked subjects first, then alphabetical
    items.sort((a, b) => {
      if (a.hasReq !== b.hasReq) return a.hasReq ? -1 : 1;
      if (a.hasLink !== b.hasLink) return a.hasLink ? -1 : 1;
      return a.subjectName.localeCompare(b.subjectName);
    });

    return items.filter((it) => {
      if (dockFilter === 'remaining' && it.remaining === 0) return false;
      if (dockFilter === 'linked' && !it.hasReq && !it.hasLink) return false;
      if (dockSearch.trim()) {
        const q = dockSearch.toLowerCase();
        const tName = it.teacherId ? getTeacherName(it.teacherId).toLowerCase() : '';
        return (
          it.subjectName.toLowerCase().includes(q) ||
          it.subjectCode.toLowerCase().includes(q) ||
          tName.includes(q)
        );
      }
      return true;
    });
  }, [
    classEntries,
    classReqs,
    subjects,
    selFormId,
    selStreamId,
    dockFilter,
    dockSearch,
    getAssignmentsForClass,
    getTeacherForSubjectClass,
    getBlockRule,
    getTeacherName,
  ]);

  const totalDockReq = dockCards.reduce((a, c) => a + (c.hasReq || c.hasLink ? c.required : 0), 0) || classEntries.length;
  const classCompletionPct =
    classReqs.length > 0
      ? Math.min(
          100,
          Math.round(
            (classEntries.length /
              Math.max(
                1,
                classReqs.reduce((a, r) => a + r.lessons_per_week, 0)
              )) *
              100
          )
        )
      : classEntries.length > 0
        ? 100
        : 0;

  const pushUndo = (label: string) => {
    setUndoStack((prev) => [
      {
        label,
        formId: selFormId,
        streamId: selStreamId,
        snapshot: classEntries.map((e) => ({ ...e })),
      },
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

  /**
   * Multi-Period Conflict Evaluator (Checks ALL `blockSize` contiguous slots, break crossings,
   * Pinned Locks, Teacher Busy across ALL classes, Teacher Unavailability, and Room Clashes).
   */
  const evaluateBlockHealth = (
    day: string,
    startPeriodId: number,
    blockSize: 1 | 2 | 3,
    candidateTeacherId: number | null,
    candidateRoom: string | null
  ): {
    tone: 'green' | 'amber' | 'red' | 'locked';
    reason: string;
    targetPeriods: Period[];
  } => {
    const seq = findContiguousBlockPeriods(
      startPeriodId,
      blockSize,
      schedulablePeriods,
      allPeriodsSorted
    );

    if (seq.length < blockSize) {
      return {
        tone: 'red',
        reason: `Cannot fit a ${blockSize}× block here (crosses Break/Lunch or end of day)`,
        targetPeriods: [],
      };
    }

    for (const per of seq) {
      if (isPinnedCell(day, per.id, selFormId, selStreamId)) {
        return {
          tone: 'locked',
          reason: `${per.period_name} is Pinned/Locked 🔒 — unpin first`,
          targetPeriods: seq,
        };
      }
    }

    if (candidateTeacherId) {
      for (const per of seq) {
        const busyElsewhere = isTeacherBusy(
          candidateTeacherId,
          day,
          per.id,
          selFormId,
          selStreamId
        );
        if (busyElsewhere) {
          return {
            tone: 'red',
            reason: `CONFLICT in ${per.period_name}: ${getTeacherShort(
              candidateTeacherId
            )} already in ${getClassName(busyElsewhere.form_id, busyElsewhere.stream_id)}`,
            targetPeriods: seq,
          };
        }
        if (!isAvailable(candidateTeacherId, day, per.id)) {
          return {
            tone: 'red',
            reason: `${getTeacherShort(candidateTeacherId)} marked Unavailable in ${per.period_name}`,
            targetPeriods: seq,
          };
        }
      }

      const dayLoad = termEntries.filter(
        (e) => e.teacher_id === candidateTeacherId && e.day_of_week === day
      ).length;
      if (dayLoad + blockSize > 7) {
        return {
          tone: 'amber',
          reason: `Heavy day warning: ${dayLoad + blockSize} lessons on ${day}`,
          targetPeriods: seq,
        };
      }
    }

    if (candidateRoom && candidateRoom.trim()) {
      for (const per of seq) {
        const roomUsed = termEntries.find(
          (e) =>
            (e.room || '').trim().toLowerCase() === candidateRoom.trim().toLowerCase() &&
            e.day_of_week === day &&
            e.period_id === per.id &&
            !(e.form_id === selFormId && e.stream_id === selStreamId)
        );
        if (roomUsed) {
          return {
            tone: 'red',
            reason: `Room ${candidateRoom} occupied in ${per.period_name} by ${getClassName(
              roomUsed.form_id,
              roomUsed.stream_id
            )}`,
            targetPeriods: seq,
          };
        }
      }
    }

    // Warn if destination overwrites an existing class slot during block placement
    const occupiedInClass = seq.filter((per) =>
      classEntries.some((e) => e.day_of_week === day && e.period_id === per.id)
    );
    if (occupiedInClass.length > 0 && blockSize > 1) {
      return {
        tone: 'amber',
        reason: `Will replace ${occupiedInClass.map((x) => x.period_name).join(', ')} with ${blockSize}× block`,
        targetPeriods: seq,
      };
    }

    return {
      tone: 'green',
      reason:
        blockSize > 1
          ? `Clean ${blockSize}× block: ${seq.map((x) => x.period_name).join(' + ')}`
          : 'Clean zero-conflict slot ✓',
      targetPeriods: seq,
    };
  };

  const placeBlockIntoSlots = async (
    day: string,
    startPeriodId: number,
    payload: {
      subjectId: number | null;
      teacherId: number | null;
      room: string | null;
      blockSize: 1 | 2 | 3;
      sourceDay?: string;
      sourcePeriodId?: number;
    }
  ) => {
    const health = evaluateBlockHealth(
      day,
      startPeriodId,
      payload.blockSize,
      payload.teacherId,
      payload.room
    );

    if (health.tone === 'locked' || health.targetPeriods.length === 0) {
      toast.error(health.reason);
      return false;
    }

    if (
      payload.sourceDay &&
      payload.sourcePeriodId &&
      isPinnedCell(payload.sourceDay, payload.sourcePeriodId, selFormId, selStreamId)
    ) {
      toast.error('Source slot is Pinned/Locked 🔒');
      return false;
    }

    if (health.tone === 'red') {
      if (strictGuard) {
        toast.error(`Strict Guard blocked placement: ${health.reason}`);
        return false;
      }
      const force = confirm(`Conflict Warning:\n${health.reason}\n\nOverride & place anyway?`);
      if (!force) return false;
    }

    setBusySaving(true);
    try {
      const labelPrefix = payload.blockSize === 3 ? '3× Triple' : payload.blockSize === 2 ? '2× Double' : '1×';
      pushUndo(
        `${labelPrefix} ${getSubjectCode(payload.subjectId)} on ${day}`
      );

      const destPeriodIds = health.targetPeriods.map((p) => p.id);
      const destExistingFirst = classEntries.find(
        (e) => e.day_of_week === day && e.period_id === startPeriodId
      );

      // Clear target periods in this class
      for (const pid of destPeriodIds) {
        await supabase
          .from('school_timetable_entries')
          .delete()
          .eq('day_of_week', day)
          .eq('period_id', pid)
          .eq('form_id', selFormId)
          .eq('stream_id', selStreamId)
          .eq('term', bTerm)
          .eq('year', bYear);
      }

      // If dragged from another single slot on grid, clear source & perform clean swap if single->single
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

        if (payload.blockSize === 1 && destExistingFirst && destExistingFirst.subject_id) {
          // Verify swapped card won't clash at source
          const swapClash =
            strictGuard &&
            destExistingFirst.teacher_id &&
            isTeacherBusy(
              destExistingFirst.teacher_id,
              payload.sourceDay,
              payload.sourcePeriodId,
              selFormId,
              selStreamId
            );
          if (swapClash) {
            toast.error(
              `Cannot swap: ${getTeacherShort(destExistingFirst.teacher_id)} is busy on ${payload.sourceDay} — moved instead.`
            );
          } else {
            await supabase.from('school_timetable_entries').insert([
              {
                day_of_week: payload.sourceDay,
                period_id: payload.sourcePeriodId,
                form_id: selFormId,
                stream_id: selStreamId,
                subject_id: destExistingFirst.subject_id,
                teacher_id: destExistingFirst.teacher_id,
                room: destExistingFirst.room,
                is_double: destExistingFirst.is_double,
                term: bTerm,
                year: bYear,
              },
            ]);
          }
        }
      }

      if (payload.subjectId) {
        const rows = health.targetPeriods.map((per) => ({
          day_of_week: day,
          period_id: per.id,
          form_id: selFormId,
          stream_id: selStreamId,
          subject_id: payload.subjectId,
          teacher_id: payload.teacherId,
          room: payload.room,
          is_double: payload.blockSize >= 2,
          term: bTerm,
          year: bYear,
        }));
        const { error } = await supabase.from('school_timetable_entries').insert(rows);
        if (error) throw error;
      }

      toast.success(
        `${labelPrefix} ${getSubjectName(payload.subjectId)} placed (${health.targetPeriods
          .map((p) => p.period_name)
          .join(' + ')})`
      );
      await fetchAll();
      return true;
    } catch (err: any) {
      toast.error(err?.message || 'Save error');
      return false;
    } finally {
      setBusySaving(false);
    }
  };

  // 1-Click Smart Auto-Place from Subject Dock Card (Zero Conflict Guaranteed!)
  const handleSmartAutoPlaceCard = async (card: {
    subjectId: number;
    teacherId: number | null;
    blockSize: 1 | 2 | 3;
  }) => {
    const bSize = activeBlockSize > 1 ? activeBlockSize : card.blockSize;
    const regulars = schedulablePeriods.filter((p) => p.period_type === 'lesson');

    for (const day of activeDays) {
      // Avoid placing same subject twice in 1 day unless no other day free
      const alreadyToday = classEntries.some(
        (e) => e.day_of_week === day && e.subject_id === card.subjectId
      );
      if (alreadyToday) continue;

      for (const p of regulars) {
        const occupied = classEntries.some((e) => e.day_of_week === day && e.period_id === p.id);
        if (occupied) continue;
        const h = evaluateBlockHealth(day, p.id, bSize, card.teacherId, null);
        if (
          h.tone === 'green' &&
          h.targetPeriods.every(
            (tp) => !classEntries.some((e) => e.day_of_week === day && e.period_id === tp.id)
          )
        ) {
          await placeBlockIntoSlots(day, p.id, {
            subjectId: card.subjectId,
            teacherId: card.teacherId,
            room: null,
            blockSize: bSize,
          });
          return;
        }
      }
    }

    toast.error(`No conflict-free empty ${bSize}× slot available for ${getSubjectName(card.subjectId)}`);
  };

  const handleCellClick = async (day: string, periodId: number) => {
    // 1. Paint Brush Stamp Mode!
    if (paintCard) {
      const bSize = activeBlockSize > 1 ? activeBlockSize : paintCard.blockSize;
      await placeBlockIntoSlots(day, periodId, {
        subjectId: paintCard.subjectId,
        teacherId: paintCard.teacherId,
        room: null,
        blockSize: bSize,
      });
      return;
    }

    // 2. Swap Mode (2-click)
    if (swapMode) {
      if (!swapSource) {
        const src = classEntries.find((e) => e.day_of_week === day && e.period_id === periodId);
        if (!src || !src.subject_id) {
          toast('Select an occupied slot first to swap', { icon: 'ℹ️' });
          return;
        }
        setSwapSource({ day, periodId });
        toast('Now click target slot to swap cleanly', { icon: '🔀' });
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
        await placeBlockIntoSlots(day, periodId, {
          subjectId: srcEntry.subject_id,
          teacherId: srcEntry.teacher_id,
          room: srcEntry.room,
          blockSize: 1,
          sourceDay: srcEntry.day_of_week,
          sourcePeriodId: srcEntry.period_id,
        });
      }
      return;
    }

    // 3. Direct Slot Editor Modal
    const existing = classEntries.find((e) => e.day_of_week === day && e.period_id === periodId);
    const span = existing ? getEntryBlockSpan(existing, classEntries, allPeriodsSorted) : 1;
    setMSubjId(existing?.subject_id ? String(existing.subject_id) : '');
    setMTeachId(existing?.teacher_id ? String(existing.teacher_id) : '');
    setMRoom(existing?.room || '');
    setMBlockSize(span >= 3 ? 3 : span === 2 ? 2 : activeBlockSize);
    setCellModal({ day, periodId });
  };

  const handleSaveModal = async () => {
    if (!cellModal) return;
    if (!mSubjId) {
      toast.error('Select a subject first');
      return;
    }
    const ok = await placeBlockIntoSlots(cellModal.day, cellModal.periodId, {
      subjectId: Number(mSubjId),
      teacherId: mTeachId ? Number(mTeachId) : null,
      room: mRoom.trim() || null,
      blockSize: mBlockSize,
    });
    if (ok) setCellModal(null);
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
  const activeInteraction = dragging
    ? {
        teacherId: dragging.teacherId,
        room: dragging.room,
        blockSize: dragging.blockSize,
        label: `${getSubjectName(dragging.subjectId)} (${dragging.blockSize}×)`,
      }
    : paintCard
      ? {
          teacherId: paintCard.teacherId,
          room: null,
          blockSize: activeBlockSize > 1 ? activeBlockSize : paintCard.blockSize,
          label: `Paint Stamp: ${getSubjectName(paintCard.subjectId)} (${
            activeBlockSize > 1 ? activeBlockSize : paintCard.blockSize
          }×)`,
        }
      : null;

  return (
    <div className="space-y-3">
      {/* ══ 1. COMPACT LIGHT PEARL STUDIO BAR (ZERO BULKY BANNER) ══ */}
      <div
        className="rounded-2xl px-4 py-2.5 border border-slate-200/90 shadow-2xs flex flex-wrap items-center justify-between gap-3"
        style={{
          background: 'linear-gradient(95deg, #ffffff 0%, #f0f7ff 55%, #ecfdf5 100%)',
        }}
      >
        <div className="flex items-center gap-3 min-w-0">
          <Orb3D icon={<Sparkles className="w-4 h-4" />} tone="blue" size="sm" />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-sm sm:text-base font-black text-slate-900 tracking-tight truncate">
                {getClassName(selFormId, selStreamId) || 'Class Timetable'} — Subject Block Editor
              </h1>
              {selFormId > 0 && <CurriculumPill track={activeTrack} />}
              <button
                type="button"
                onClick={() => setShowClashDrawer((v) => !v)}
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-black border cursor-pointer transition-all ${
                  schoolClashes.length === 0
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : 'bg-rose-600 text-white border-rose-700 animate-pulse'
                }`}
              >
                {schoolClashes.length === 0 ? (
                  <>
                    <CheckCircle2 className="w-3 h-3" /> 0 Clashes ✓
                  </>
                ) : (
                  <>
                    <AlertTriangle className="w-3 h-3" /> {schoolClashes.length} Clash(es)
                  </>
                )}
              </button>
            </div>
            <p className="text-[11px] text-slate-500 truncate">
              Single (1×), Double (2× Lab) & Triple (3× Practical) • Drag from Dock, Paint-Click, or ⚡ Auto-Place
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() =>
              printTimetable(
                `Class Timetable — ${getClassName(selFormId, selStreamId)}`,
                buildPrintRows(
                  (d, p) => classEntries.find((e) => e.day_of_week === d && e.period_id === p.id),
                  activeDays
                ),
                activeDays
              )
            }
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-xs font-extrabold cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" /> Print
          </button>
          <button
            type="button"
            onClick={exportMasterExcel}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black shadow-xs cursor-pointer"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" /> Excel (.xlsx)
          </button>
        </div>
      </div>

      {/* Expandable School Clash Inspector Drawer */}
      {showClashDrawer && schoolClashes.length > 0 && (
        <div className="rounded-2xl bg-rose-50 border border-rose-200 p-4 space-y-2">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-black text-rose-900 uppercase tracking-wider flex items-center gap-1.5">
              <ShieldAlert className="w-4 h-4 text-rose-600" />
              Active Term Conflicts ({schoolClashes.length})
            </h3>
            <button
              type="button"
              onClick={() => setShowClashDrawer(false)}
              className="text-xs font-bold text-rose-700 cursor-pointer"
            >
              Hide ✕
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            {schoolClashes.map((c, idx) => (
              <div
                key={idx}
                className="p-2.5 rounded-xl bg-white border border-rose-200 flex items-center justify-between gap-2 text-xs"
              >
                <div className="min-w-0">
                  <div className="font-black text-rose-800">{c.label}</div>
                  <div className="text-[11px] text-slate-600 truncate">{c.detail}</div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const e0 = c.entries[0];
                    setSelFormId(e0.form_id);
                    setSelStreamId(e0.stream_id);
                    setShowClashDrawer(false);
                  }}
                  className="shrink-0 px-2.5 py-1 rounded-lg bg-rose-600 text-white text-[10px] font-black cursor-pointer"
                >
                  Jump to Class
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ══ 2. SUPER ULTRA CONTROLS RIBBON ══ */}
      <div className="rounded-3xl bg-white/95 border border-slate-200/80 p-3.5 shadow-sm flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={selFormId}
            onChange={(e) => {
              setSelFormId(Number(e.target.value));
              setSwapSource(null);
            }}
            className="px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-extrabold text-slate-900"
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
            className="px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-extrabold text-slate-900"
          >
            {streams.map((s) => (
              <option key={s.id} value={s.id}>
                {s.stream_name}
              </option>
            ))}
          </select>

          {/* Block Brush Segmented Pill: Single 1x | Double 2x | Triple 3x */}
          <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200">
            <span className="px-2 text-[10px] font-black uppercase text-slate-500 hidden sm:inline">
              Block:
            </span>
            {([1, 2, 3] as const).map((sz) => (
              <button
                key={sz}
                type="button"
                onClick={() => setActiveBlockSize(sz)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-black transition-all cursor-pointer ${
                  activeBlockSize === sz
                    ? sz === 3
                      ? 'bg-purple-600 text-white shadow-xs'
                      : sz === 2
                        ? 'bg-indigo-600 text-white shadow-xs'
                        : 'bg-slate-900 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {sz === 1 ? '1× Single' : sz === 2 ? '2× Double' : '3× Triple'}
              </button>
            ))}
          </div>

          {paintCard && (
            <button
              type="button"
              onClick={() => setPaintCard(null)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-100 text-amber-900 border border-amber-300 text-xs font-black cursor-pointer animate-pulse"
            >
              <Paintbrush className="w-3.5 h-3.5" />
              Painting: {getSubjectCode(paintCard.subjectId)} ✕
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Strict Zero-Conflict Guard */}
          <button
            type="button"
            onClick={() => setStrictGuard((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-extrabold cursor-pointer transition-all ${
              strictGuard
                ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                : 'bg-rose-50 text-rose-700 border-rose-200'
            }`}
            title="Prevents dropping into teacher clashes, break crossings, or locked slots"
          >
            {strictGuard ? (
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
            ) : (
              <ShieldAlert className="w-3.5 h-3.5 text-rose-600" />
            )}
            {strictGuard ? 'Zero-Conflict Guard: ON' : 'Guard: Warn Only'}
          </button>

          <button
            type="button"
            onClick={() => {
              setSwapMode((v) => !v);
              setPaintCard(null);
              setSwapSource(null);
            }}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-extrabold cursor-pointer ${
              swapMode
                ? 'bg-indigo-600 text-white border-indigo-700 shadow-xs'
                : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
            }`}
          >
            <ArrowLeftRight className="w-3.5 h-3.5" />
            {swapMode ? (swapSource ? 'Pick Dest...' : 'Swap ON') : 'Swap'}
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
            {showRemedialRows ? '✓ Remedials' : 'Regular'}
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

      {/* ══ 3. MAIN WORKSPACE: SEARCHABLE SUBJECT DOCK + ZERO-CONFLICT HEATMAP MATRIX ══ */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
        {/* LEFT: ULTRA SUBJECT & BLOCK DOCK */}
        <div className="xl:col-span-3 rounded-3xl bg-white/95 border border-slate-200/80 p-4 shadow-sm xl:sticky xl:top-4 space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-xs font-black uppercase tracking-wider text-slate-900">
                Subject & Block Dock
              </h3>
              <p className="text-[10.5px] text-slate-500">
                Drag onto grid, click to Paint, or press ⚡ Auto
              </p>
            </div>
            <span className="px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200 text-[10px] font-black">
              {classCompletionPct}%
            </span>
          </div>

          {/* Search Bar */}
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={dockSearch}
              onChange={(e) => setDockSearch(e.target.value)}
              placeholder="Search subject or teacher..."
              className="w-full pl-8 pr-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold focus:bg-white focus:border-blue-400 outline-none"
            />
          </div>

          {/* Filter Pills */}
          <div className="grid grid-cols-3 gap-1 bg-slate-100 p-1 rounded-xl text-[10px] font-black">
            {[
              { id: 'all', label: 'All' },
              { id: 'linked', label: 'Class Links' },
              { id: 'remaining', label: 'Remaining' },
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setDockFilter(f.id as any)}
                className={`py-1 rounded-lg cursor-pointer ${
                  dockFilter === f.id ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {/* Cards List */}
          <div className="space-y-2 max-h-[540px] overflow-y-auto pr-1">
            {dockCards.map((card) => {
              const col = getSubjectColor(card.subjectId, subjects);
              const done = card.remaining === 0 && card.placed >= card.required;
              const isPaintingThis = paintCard?.subjectId === card.subjectId;
              const effectiveBlock: 1 | 2 | 3 =
                activeBlockSize > 1 ? activeBlockSize : card.blockSize;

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
                      blockSize: effectiveBlock,
                    })
                  }
                  onDragEnd={() => setDragging(null)}
                  onClick={() => {
                    setSwapMode(false);
                    setPaintCard(
                      isPaintingThis
                        ? null
                        : {
                            subjectId: card.subjectId,
                            teacherId: card.teacherId,
                            blockSize: card.blockSize,
                          }
                    );
                  }}
                  className={`group flex flex-col gap-1.5 p-2.5 rounded-2xl border cursor-grab active:cursor-grabbing transition-all ${
                    isPaintingThis
                      ? 'ring-2 ring-blue-600 shadow-md scale-[1.01]'
                      : 'hover:shadow-sm'
                  }`}
                  style={{
                    backgroundColor: done ? '#f8fafc' : col.bg,
                    borderColor: isPaintingThis ? '#2563eb' : done ? '#e2e8f0' : col.border,
                    opacity: done ? 0.78 : 1,
                  }}
                >
                  <div className="flex items-center gap-2">
                    <GripVertical className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1">
                        <span
                          className="text-xs font-black truncate"
                          style={{ color: done ? '#475569' : col.text }}
                        >
                          {card.subjectName}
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
                      <div className="flex items-center justify-between gap-1 mt-0.5">
                        <span className="text-[10px] font-semibold text-slate-600 truncate">
                          {card.teacherId ? `👤 ${getTeacherShort(card.teacherId)}` : '⚠️ No Teacher'}
                        </span>
                        <div className="flex items-center gap-1 shrink-0">
                          {effectiveBlock >= 2 && (
                            <span
                              className={`px-1.5 py-0.2 rounded text-[8.5px] font-black text-white ${
                                effectiveBlock === 3 ? 'bg-purple-600' : 'bg-indigo-600'
                              }`}
                            >
                              {effectiveBlock}×
                            </span>
                          )}
                          <button
                            type="button"
                            title={`1-Click Smart Auto-Place zero-conflict ${effectiveBlock}× slot`}
                            onClick={(ev) => {
                              ev.stopPropagation();
                              handleSmartAutoPlaceCard({
                                subjectId: card.subjectId,
                                teacherId: card.teacherId,
                                blockSize: effectiveBlock,
                              });
                            }}
                            className="p-1 rounded-lg bg-white/90 hover:bg-blue-600 text-blue-700 hover:text-white border border-blue-200 transition-colors cursor-pointer"
                          >
                            <Zap className="w-2.5 h-2.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
            {dockCards.length === 0 && (
              <p className="text-center text-xs text-slate-400 py-8">
                No matching subjects for &ldquo;{dockSearch}&rdquo;.
              </p>
            )}
          </div>
        </div>

        {/* RIGHT: ZERO-CONFLICT HEATMAP MATRIX */}
        <div className="xl:col-span-9 rounded-3xl bg-white/95 border border-slate-200/80 p-4 shadow-sm overflow-x-auto">
          {activeInteraction && (
            <div className="mb-3 px-4 py-2.5 rounded-2xl bg-gradient-to-r from-indigo-50 to-blue-50 border border-indigo-200 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2 font-black text-indigo-950">
                <Layers className="w-4 h-4 text-indigo-600" />
                <span>{activeInteraction.label}</span>
                {activeInteraction.teacherId && (
                  <span className="text-indigo-700 font-bold">
                    · 👤 {getTeacherShort(activeInteraction.teacherId)}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-3 text-[11px] font-bold">
                <span className="inline-flex items-center gap-1 text-emerald-700">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" /> Clean Fit
                </span>
                <span className="inline-flex items-center gap-1 text-amber-700">
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-400" /> Warning / Replace
                </span>
                <span className="inline-flex items-center gap-1 text-rose-700">
                  <span className="w-2.5 h-2.5 rounded-full bg-rose-500" /> Clash / Break Cross
                </span>
              </div>
            </div>
          )}

          <table className="w-full min-w-[780px] border-collapse">
            <thead>
              <tr>
                <th className="p-2.5 text-left text-[11px] font-black uppercase tracking-wider text-slate-600 bg-slate-100 border border-slate-200 w-36 rounded-tl-xl">
                  Period & Time
                </th>
                {activeDays.map((day) => (
                  <th
                    key={day}
                    className={`p-2.5 text-center text-[11px] font-black uppercase tracking-wider border border-slate-200 ${
                      day === 'Saturday'
                        ? 'bg-teal-700 text-white'
                        : 'bg-[#0b1e38] text-white'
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
                        className="p-2 text-center text-xs font-extrabold bg-gradient-to-r from-amber-50 via-yellow-50 to-amber-50 text-amber-900 border border-amber-200"
                      >
                        ☕ {p.period_name} ({p.start_time.slice(0, 5)} – {p.end_time.slice(0, 5)}) — Block Boundary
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
                          <span className="px-1.5 py-0.2 rounded bg-amber-200 text-amber-950 text-[8.5px] font-black uppercase">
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
                      const hasLiveClash = classClashCellKeys.has(`${day}__${p.id}`);
                      const isSwapSrc =
                        swapSource?.day === day && swapSource?.periodId === p.id;
                      const span = entry
                        ? getEntryBlockSpan(entry, classEntries, allPeriodsSorted)
                        : 1;

                      const heat = activeInteraction
                        ? evaluateBlockHealth(
                            day,
                            p.id,
                            activeInteraction.blockSize,
                            activeInteraction.teacherId,
                            activeInteraction.room
                          )
                        : null;

                      const heatRing =
                        heat?.tone === 'green'
                          ? 'ring-2 ring-emerald-400 bg-emerald-50/55'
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
                          title={
                            hasLiveClash
                              ? '⚠️ Conflict detected on this slot — click to fix'
                              : heat?.reason || 'Drop a card, click to Paint, or click to edit'
                          }
                          onDragOver={(ev) => ev.preventDefault()}
                          onDrop={async (ev) => {
                            ev.preventDefault();
                            if (!dragging) return;
                            const pld = dragging;
                            setDragging(null);
                            await placeBlockIntoSlots(day, p.id, pld);
                          }}
                          onClick={() => handleCellClick(day, p.id)}
                          className={`p-1.5 border border-slate-200 align-top cursor-pointer transition-all relative ${heatRing} ${
                            isSwapSrc ? 'ring-2 ring-indigo-600 bg-indigo-50' : ''
                          } ${hasLiveClash ? 'bg-rose-50 ring-2 ring-rose-500' : ''}`}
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
                                  blockSize: 1,
                                  sourceDay: day,
                                  sourcePeriodId: p.id,
                                });
                              }}
                              onDragEnd={() => setDragging(null)}
                              className="group relative rounded-xl p-2 border shadow-2xs transition-transform hover:-translate-y-0.5"
                              style={{
                                backgroundColor: hasLiveClash ? '#fff1f2' : sc?.bg || '#dbeafe',
                                borderColor: hasLiveClash
                                  ? '#e11d48'
                                  : pinned
                                    ? '#0f172a'
                                    : sc?.border || '#93c5fd',
                              }}
                            >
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
                                style={{ color: hasLiveClash ? '#be123c' : sc?.text || '#1e40af' }}
                              >
                                {getSubjectName(entry.subject_id)}
                              </div>
                              <div className="text-[10px] font-bold text-slate-700 truncate mt-0.5">
                                {entry.teacher_id
                                  ? getTeacherShort(entry.teacher_id)
                                  : 'Assign Teacher'}
                              </div>
                              <div className="flex flex-wrap items-center gap-1 mt-1">
                                {entry.room && (
                                  <span className="px-1.5 py-0.2 rounded bg-white/85 text-[9px] font-bold text-slate-700">
                                    📍 {entry.room}
                                  </span>
                                )}
                                {span >= 3 ? (
                                  <span className="px-1.5 py-0.2 rounded bg-purple-600 text-white text-[8.5px] font-black">
                                    3× TRIPLE
                                  </span>
                                ) : span === 2 ? (
                                  <span className="px-1.5 py-0.2 rounded bg-indigo-600 text-white text-[8.5px] font-black">
                                    2× DOUBLE
                                  </span>
                                ) : null}
                                {hasLiveClash && (
                                  <span className="px-1.5 py-0.2 rounded bg-rose-600 text-white text-[8.5px] font-black">
                                    CLASH
                                  </span>
                                )}
                              </div>
                            </div>
                          ) : (
                            <div className="h-14 flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 text-slate-400 hover:border-blue-400 hover:text-blue-600 transition-colors">
                              <Plus className="w-3.5 h-3.5" />
                              {heat && (
                                <span
                                  className={`text-[8.5px] font-bold mt-0.5 text-center px-1 truncate max-w-full ${
                                    heat.tone === 'red'
                                      ? 'text-rose-600'
                                      : heat.tone === 'amber'
                                        ? 'text-amber-700'
                                        : 'text-emerald-700'
                                  }`}
                                >
                                  {heat.tone === 'red'
                                    ? 'Blocked'
                                    : heat.tone === 'amber'
                                      ? 'Caution'
                                      : `${activeInteraction?.blockSize || 1}× Fit`}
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

      {/* ══ 4. ULTRA DIRECT SLOT MODAL WITH 1× / 2× / 3× & FREE TEACHER FILTER ══ */}
      {cellModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/55 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <span className="px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 text-[10px] font-black uppercase">
                  {cellModal.day} ·{' '}
                  {allPeriodsSorted.find((p) => p.id === cellModal.periodId)?.period_name}
                </span>
                <h3 className="text-base font-black text-slate-900 mt-1">
                  {getClassName(selFormId, selStreamId)} — Edit Slot Block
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
              {/* Block Size Picker inside Modal with Live Contiguity Validation */}
              <div>
                <label className="text-[11px] font-black text-slate-600 uppercase block mb-1">
                  Block Span (Auto-checks Breaks & Lunch)
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {([1, 2, 3] as const).map((sz) => {
                    const seq = findContiguousBlockPeriods(
                      cellModal.periodId,
                      sz,
                      schedulablePeriods,
                      allPeriodsSorted
                    );
                    const fits = seq.length === sz;
                    return (
                      <button
                        key={sz}
                        type="button"
                        disabled={!fits}
                        onClick={() => setMBlockSize(sz)}
                        className={`p-2 rounded-xl border text-center transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                          mBlockSize === sz
                            ? sz === 3
                              ? 'bg-purple-600 text-white border-purple-700'
                              : sz === 2
                                ? 'bg-indigo-600 text-white border-indigo-700'
                                : 'bg-slate-900 text-white border-slate-900'
                            : 'bg-slate-50 text-slate-700 border-slate-200'
                        }`}
                      >
                        <div className="text-xs font-black">
                          {sz === 1 ? '1× Single' : sz === 2 ? '2× Double' : '3× Triple'}
                        </div>
                        <div className="text-[9px] opacity-80 mt-0.5 truncate">
                          {fits ? seq.map((x) => `P${x.period_number}`).join('+') : 'Hits Break/End'}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="text-[11px] font-black text-slate-600 uppercase">Subject</label>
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
                <div className="flex items-center justify-between">
                  <label className="text-[11px] font-black text-slate-600 uppercase">
                    Teacher (Conflict-Checked Across All {mBlockSize} Slot{mBlockSize > 1 ? 's' : ''})
                  </label>
                  <label className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={freeTeachersOnly}
                      onChange={(e) => setFreeTeachersOnly(e.target.checked)}
                    />
                    Free Only
                  </label>
                </div>
                <select
                  value={mTeachId}
                  onChange={(e) => setMTeachId(e.target.value)}
                  className="mt-1 w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold"
                >
                  <option value="">Unassigned</option>
                  {teachers
                    .map((t) => {
                      const h = evaluateBlockHealth(
                        cellModal.day,
                        cellModal.periodId,
                        mBlockSize,
                        t.id,
                        null
                      );
                      const isFree = h.tone !== 'red';
                      return { t, isFree, reason: h.reason };
                    })
                    .filter((item) => !freeTeachersOnly || item.isFree || String(item.t.id) === mTeachId)
                    .map(({ t, isFree, reason }) => (
                      <option key={t.id} value={t.id}>
                        {t.first_name} {t.last_name} {isFree ? '✓ Free' : `⛔ ${reason}`}
                      </option>
                    ))}
                </select>
              </div>

              <div>
                <label className="text-[11px] font-black text-slate-600 uppercase">
                  Room / Science Lab (Conflict-Checked)
                </label>
                <select
                  value={mRoom}
                  onChange={(e) => setMRoom(e.target.value)}
                  className="mt-1 w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold"
                >
                  <option value="">Homeroom</option>
                  {classrooms.map((r) => {
                    const h = evaluateBlockHealth(
                      cellModal.day,
                      cellModal.periodId,
                      mBlockSize,
                      null,
                      r.room_name
                    );
                    return (
                      <option key={r.id || r.room_name} value={r.room_name}>
                        {r.room_name} ({r.room_type}) {h.tone === 'red' ? '⛔ OCCUPIED' : '✓ Free'}
                      </option>
                    );
                  })}
                </select>
              </div>

              {/* Live Health Banner before Save */}
              {(() => {
                const preview = evaluateBlockHealth(
                  cellModal.day,
                  cellModal.periodId,
                  mBlockSize,
                  mTeachId ? Number(mTeachId) : null,
                  mRoom || null
                );
                return (
                  <div
                    className={`p-3 rounded-2xl border text-xs font-bold flex items-center gap-2 ${
                      preview.tone === 'green'
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                        : preview.tone === 'amber'
                          ? 'bg-amber-50 border-amber-200 text-amber-800'
                          : 'bg-rose-50 border-rose-200 text-rose-800'
                    }`}
                  >
                    {preview.tone === 'green' ? (
                      <ShieldCheck className="w-4 h-4 shrink-0" />
                    ) : (
                      <ShieldAlert className="w-4 h-4 shrink-0" />
                    )}
                    <span>{preview.reason}</span>
                  </div>
                );
              })()}
            </div>

            <div className="flex items-center justify-between gap-2 pt-2">
              <button
                type="button"
                onClick={() => handleDeleteCell(cellModal.day, cellModal.periodId)}
                className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-rose-200 text-rose-700 hover:bg-rose-50 text-xs font-extrabold cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Clear Slot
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
                  {busySaving
                    ? 'Saving...'
                    : `Save ${mBlockSize === 3 ? '3× Triple' : mBlockSize === 2 ? '2× Double' : 'Slot'}`}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
