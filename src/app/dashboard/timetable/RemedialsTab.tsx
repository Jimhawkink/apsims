'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  Flame,
  Plus,
  Clock,
  Sparkles,
  Printer,
  FileSpreadsheet,
  AlertTriangle,
  CheckCircle2,
  Trash2,
  Users,
  BookOpen,
  Calendar,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { supabase } from '@/lib/supabase';
import { useTimetable } from './TimetableProvider';
import { ALL_DAYS, DAY_SHORT, getSubjectColor } from './timetable-colors';
import {
  Orb3D,
  WaveOrbKpiCard,
  CurriculumPill,
} from './MobileUltraPrimitives';
import { exportSingleGridWorkbook } from './UltraTimetableExcel';

const KENYA_REMEDIAL_BELL_PRESETS = [
  { period_number: 90, period_name: 'Dawn Remedial', start_time: '06:30', end_time: '07:30', period_type: 'remedial' },
  { period_number: 91, period_name: 'Evening Remedial', start_time: '16:15', end_time: '17:15', period_type: 'remedial' },
  { period_number: 92, period_name: 'Night Prep 1', start_time: '19:00', end_time: '20:00', period_type: 'prep' },
  { period_number: 93, period_name: 'Night Prep 2', start_time: '20:00', end_time: '21:00', period_type: 'prep' },
  { period_number: 94, period_name: 'Saturday Clinic AM', start_time: '08:30', end_time: '10:30', period_type: 'remedial' },
  { period_number: 95, period_name: 'Saturday Clinic Mid', start_time: '10:45', end_time: '12:45', period_type: 'remedial' },
];

interface LaggingSubjectAlert {
  subjectId: number;
  subjectName: string;
  lowCount: number;
  avgScore: number;
  curriculumHint: 'CBC' | '844';
}

export default function RemedialsTab() {
  const ctx = useTimetable();
  const {
    forms,
    streams,
    subjects,
    teachers,
    classrooms,
    periods,
    remedialPeriods,
    termEntries,
    remedialPrograms,
    remedialNotes,
    saveRemedialNote,
    includeSaturday,
    setIncludeSaturday,
    schoolDetails,
    bTerm,
    bYear,
    fetchAll,
    getSubjectName,
    getTeacherName,
    getTeacherShort,
    getFormName,
    getStreamName,
    getClassName,
    getCurriculumForForm,
    getTeacherForSubjectClass,
    isTeacherBusy,
    printTimetable,
  } = ctx;

  const [selFormId, setSelFormId] = useState<number>(() => forms[0]?.id || 0);
  const [selStreamId, setSelStreamId] = useState<number>(() => streams[0]?.id || 0);
  const [viewScope, setViewScope] = useState<'class' | 'school'>('class');
  const [seeding, setSeeding] = useState(false);

  // Modal state for assigning a remedial slot
  const [editModal, setEditModal] = useState<{
    day: string;
    periodId: number;
    formId: number;
    streamId: number;
  } | null>(null);
  const [mSubjectId, setMSubjectId] = useState<string>('');
  const [mTeacherId, setMTeacherId] = useState<string>('');
  const [mRoom, setMRoom] = useState<string>('');
  const [mTopic, setMTopic] = useState<string>('');
  const [savingCell, setSavingCell] = useState(false);

  // New Remedial Program modal
  const [showNewProg, setShowNewProg] = useState(false);
  const [newProg, setNewProg] = useState({
    name: '',
    subject_id: '',
    form_id: '',
    teacher_id: '',
    schedule: 'Tue & Thu 4:15 PM - 5:15 PM',
    target_score: '55',
  });

  // Live at-risk subject radar from school_exam_marks & cbc_assessments
  const [laggingSubjects, setLaggingSubjects] = useState<LaggingSubjectAlert[]>([]);
  const [loadingAlerts, setLoadingAlerts] = useState(false);

  useEffect(() => {
    if (!selFormId && forms.length > 0) setSelFormId(forms[0].id);
    if (!selStreamId && streams.length > 0) setSelStreamId(streams[0].id);
  }, [forms, streams, selFormId, selStreamId]);

  useEffect(() => {
    let active = true;
    const scanLagging = async () => {
      setLoadingAlerts(true);
      try {
        const [{ data: marksData }, { data: cbcData }] = await Promise.all([
          supabase
            .from('school_exam_marks')
            .select('subject_id, score')
            .lt('score', 50)
            .limit(800),
          supabase
            .from('cbc_assessments')
            .select('subject_id, rubric_level')
            .eq('rubric_level', 'BE')
            .limit(500),
        ]);
        if (!active) return;

        const agg = new Map<number, { count: number; sum: number; isCbc: boolean }>();
        (marksData || []).forEach((m: any) => {
          if (!m.subject_id) return;
          const cur = agg.get(m.subject_id) || { count: 0, sum: 0, isCbc: false };
          cur.count += 1;
          cur.sum += Number(m.score || 0);
          agg.set(m.subject_id, cur);
        });
        (cbcData || []).forEach((c: any) => {
          if (!c.subject_id) return;
          const cur = agg.get(c.subject_id) || { count: 0, sum: 0, isCbc: true };
          cur.count += 1;
          cur.sum += 35;
          cur.isCbc = true;
          agg.set(c.subject_id, cur);
        });

        const alerts: LaggingSubjectAlert[] = Array.from(agg.entries())
          .map(([sid, val]) => ({
            subjectId: sid,
            subjectName: getSubjectName(sid) || `Subject #${sid}`,
            lowCount: val.count,
            avgScore: Math.round(val.sum / Math.max(1, val.count)),
            curriculumHint: val.isCbc ? ('CBC' as const) : ('844' as const),
          }))
          .sort((a, b) => b.lowCount - a.lowCount)
          .slice(0, 8);

        setLaggingSubjects(alerts);
      } catch {
        // silent fallback if table empty
      } finally {
        if (active) setLoadingAlerts(false);
      }
    };
    if (subjects.length > 0) scanLagging();
    return () => {
      active = false;
    };
  }, [subjects, getSubjectName]);

  const sortedRemedialPeriods = useMemo(
    () => [...remedialPeriods].sort((a, b) => a.period_number - b.period_number),
    [remedialPeriods]
  );

  const remedialEntries = useMemo(() => {
    const remPids = new Set(remedialPeriods.map((p) => p.id));
    return termEntries.filter(
      (e) => remPids.has(e.period_id) || e.day_of_week === 'Saturday'
    );
  }, [termEntries, remedialPeriods]);

  const days = useMemo(() => [...ALL_DAYS], []);

  const seedKenyaRemedialBells = async () => {
    setSeeding(true);
    try {
      const existingNames = new Set(periods.map((p) => p.period_name.toLowerCase()));
      const existingNums = new Set(periods.map((p) => p.period_number));
      const toInsert = KENYA_REMEDIAL_BELL_PRESETS.filter(
        (pr) => !existingNames.has(pr.period_name.toLowerCase())
      ).map((pr, idx) => {
        let num = pr.period_number;
        while (existingNums.has(num)) num++;
        existingNums.add(num);
        return { ...pr, period_number: num || 90 + idx };
      });

      if (toInsert.length === 0) {
        toast('All Kenya Dawn, Evening, Prep & Saturday remedial slots already exist!', { icon: '✓' });
      } else {
        const { error } = await supabase.from('school_timetable_periods').insert(toInsert);
        if (error) throw error;
        toast.success(`Added ${toInsert.length} remedial & night prep bell slots!`);
      }
      if (!includeSaturday) setIncludeSaturday(true);
      await fetchAll();
    } catch (err: any) {
      toast.error(`Failed to seed remedial slots: ${err?.message || 'Error'}`);
    } finally {
      setSeeding(false);
    }
  };

  const openCellEditor = (day: string, periodId: number, fid: number, sid: number) => {
    const existing = termEntries.find(
      (e) =>
        e.day_of_week === day &&
        e.period_id === periodId &&
        e.form_id === fid &&
        e.stream_id === sid
    );
    const noteKey = `${day}__${periodId}__${fid}__${sid}`;
    setMSubjectId(existing?.subject_id ? String(existing.subject_id) : '');
    setMTeacherId(existing?.teacher_id ? String(existing.teacher_id) : '');
    setMRoom(existing?.room || '');
    setMTopic(remedialNotes[noteKey] || '');
    setEditModal({ day, periodId, formId: fid, streamId: sid });
  };

  const saveCellSlot = async () => {
    if (!editModal) return;
    if (!mSubjectId) {
      toast.error('Select a subject for this remedial clinic');
      return;
    }
    const subId = Number(mSubjectId);
    const tId = mTeacherId ? Number(mTeacherId) : null;

    if (tId) {
      const clash = isTeacherBusy(
        tId,
        editModal.day,
        editModal.periodId,
        editModal.formId,
        editModal.streamId
      );
      if (clash) {
        const ok = confirm(
          `${getTeacherName(tId)} is already scheduled in ${getClassName(
            clash.form_id,
            clash.stream_id
          )} during this slot. Save anyway?`
        );
        if (!ok) return;
      }
    }

    setSavingCell(true);
    try {
      await supabase
        .from('school_timetable_entries')
        .delete()
        .eq('day_of_week', editModal.day)
        .eq('period_id', editModal.periodId)
        .eq('form_id', editModal.formId)
        .eq('stream_id', editModal.streamId)
        .eq('term', bTerm)
        .eq('year', bYear);

      const { error } = await supabase.from('school_timetable_entries').insert([
        {
          day_of_week: editModal.day,
          period_id: editModal.periodId,
          form_id: editModal.formId,
          stream_id: editModal.streamId,
          subject_id: subId,
          teacher_id: tId,
          room: mRoom.trim() || null,
          is_double: false,
          term: bTerm,
          year: bYear,
        },
      ]);
      if (error) throw error;

      const noteKey = `${editModal.day}__${editModal.periodId}__${editModal.formId}__${editModal.streamId}`;
      if (mTopic.trim() || remedialNotes[noteKey]) {
        await saveRemedialNote(noteKey, mTopic.trim());
      }
      if (editModal.day === 'Saturday' && !includeSaturday) {
        setIncludeSaturday(true);
      }

      toast.success('Remedial clinic slot saved!');
      setEditModal(null);
      await fetchAll();
    } catch (err: any) {
      toast.error(`Save failed: ${err?.message || 'Unknown error'}`);
    } finally {
      setSavingCell(false);
    }
  };

  const clearCellSlot = async () => {
    if (!editModal) return;
    setSavingCell(true);
    try {
      await supabase
        .from('school_timetable_entries')
        .delete()
        .eq('day_of_week', editModal.day)
        .eq('period_id', editModal.periodId)
        .eq('form_id', editModal.formId)
        .eq('stream_id', editModal.streamId)
        .eq('term', bTerm)
        .eq('year', bYear);
      toast.success('Cleared remedial slot');
      setEditModal(null);
      await fetchAll();
    } finally {
      setSavingCell(false);
    }
  };

  const quickAutoSlotRemedial = async (
    subjectId: number,
    suggestedTeacherId: number | null,
    targetFormId?: number,
    topicHint?: string
  ) => {
    if (sortedRemedialPeriods.length === 0) {
      toast.error('Click "Setup Kenya Remedial Bell Slots" first!');
      return;
    }
    const fid = targetFormId || selFormId || forms[0]?.id;
    const sid = selStreamId || streams[0]?.id;
    if (!fid || !sid) {
      toast.error('Select a Form/Grade & Stream first');
      return;
    }

    const teacherId =
      suggestedTeacherId ?? getTeacherForSubjectClass(subjectId, fid, sid) ?? null;

    // Find first open slot across ALL_DAYS × sortedRemedialPeriods
    for (const day of ALL_DAYS) {
      for (const p of sortedRemedialPeriods) {
        const classTaken = termEntries.some(
          (e) =>
            e.day_of_week === day &&
            e.period_id === p.id &&
            e.form_id === fid &&
            e.stream_id === sid
        );
        if (classTaken) continue;
        if (teacherId && isTeacherBusy(teacherId, day, p.id, fid, sid)) continue;

        const { error } = await supabase.from('school_timetable_entries').insert([
          {
            day_of_week: day,
            period_id: p.id,
            form_id: fid,
            stream_id: sid,
            subject_id: subjectId,
            teacher_id: teacherId,
            room: null,
            is_double: false,
            term: bTerm,
            year: bYear,
          },
        ]);
        if (error) {
          toast.error(error.message);
          return;
        }
        if (topicHint) {
          await saveRemedialNote(`${day}__${p.id}__${fid}__${sid}`, topicHint);
        }
        if (day === 'Saturday' && !includeSaturday) setIncludeSaturday(true);
        toast.success(
          `Slotted ${getSubjectName(subjectId)} into ${day} ${p.period_name} for ${getClassName(fid, sid)}`
        );
        await fetchAll();
        return;
      }
    }

    toast.error(`All remedial slots for ${getClassName(fid, sid)} are already booked`);
  };

  const createProgram = async () => {
    if (!newProg.name.trim() || !newProg.subject_id) {
      toast.error('Program name and subject are required');
      return;
    }
    try {
      const { error } = await supabase.from('school_remedial_programs').insert([
        {
          name: newProg.name.trim(),
          subject_id: Number(newProg.subject_id),
          form_id: newProg.form_id ? Number(newProg.form_id) : null,
          teacher_id: newProg.teacher_id ? Number(newProg.teacher_id) : null,
          schedule: newProg.schedule,
          target_score: Number(newProg.target_score) || 55,
          status: 'active',
        },
      ]);
      if (error) throw error;
      toast.success('Created Remedial Program & synced with Timetable!');
      setShowNewProg(false);
      setNewProg({
        name: '',
        subject_id: '',
        form_id: '',
        teacher_id: '',
        schedule: 'Tue & Thu 4:15 PM - 5:15 PM',
        target_score: '55',
      });
      await fetchAll();
    } catch (err: any) {
      toast.error(`Could not create program: ${err?.message || 'Error'}`);
    }
  };

  const handleExportRemedialExcel = async () => {
    if (sortedRemedialPeriods.length === 0) {
      toast.error('No remedial periods configured yet');
      return;
    }
    const clsName = viewScope === 'class' ? getClassName(selFormId, selStreamId) : 'All_Classes';
    await exportSingleGridWorkbook(
      `Remedial & Prep Timetable - ${clsName}`,
      `${bTerm} ${bYear} • Dawn, Evening, Night Prep & Saturday Clinics`,
      days,
      sortedRemedialPeriods,
      (day, pid) => {
        if (viewScope === 'class') {
          const e = termEntries.find(
            (x) =>
              x.day_of_week === day &&
              x.period_id === pid &&
              x.form_id === selFormId &&
              x.stream_id === selStreamId
          );
          if (!e) return null;
          const note = remedialNotes[`${day}__${pid}__${selFormId}__${selStreamId}`];
          return {
            main: getSubjectName(e.subject_id),
            sub: `${getTeacherName(e.teacher_id)}${e.room ? ` • ${e.room}` : ''}`,
            badge: note || undefined,
            subjectId: e.subject_id,
          };
        }
        const daySlots = termEntries.filter((x) => x.day_of_week === day && x.period_id === pid);
        if (daySlots.length === 0) return null;
        return {
          main: daySlots.map((x) => `${getClassName(x.form_id, x.stream_id)}: ${getSubjectName(x.subject_id)}`).join('\n'),
          sub: `${daySlots.length} clinic(s) active`,
          subjectId: daySlots[0].subject_id,
        };
      },
      subjects,
      schoolDetails
    );
    toast.success('Downloaded Remedials Timetable Excel (.xlsx)!');
  };

  const handlePrintRemedials = () => {
    const clsLabel = getClassName(selFormId, selStreamId);
    const rows = sortedRemedialPeriods.map((p) => ({
      period: p.period_name,
      time: `${p.start_time.slice(0, 5)} - ${p.end_time.slice(0, 5)}`,
      type: p.period_type,
      cells: days.map((day) => {
        const e = termEntries.find(
          (x) =>
            x.day_of_week === day &&
            x.period_id === p.id &&
            x.form_id === selFormId &&
            x.stream_id === selStreamId
        );
        const col = e?.subject_id ? getSubjectColor(e.subject_id, subjects) : undefined;
        return {
          subj: e?.subject_id ? getSubjectName(e.subject_id) : '',
          teacher: e?.teacher_id ? getTeacherShort(e.teacher_id) : '',
          room: e?.room || '',
          color: col,
          classLabel: clsLabel,
        };
      }),
    }));
    printTimetable(`Remedial & Prep Schedule — ${clsLabel}`, rows, days);
  };

  return (
    <div className="space-y-5">
      {/* ── CANOPY BANNER ── */}
      <div
        className="rounded-3xl p-5 text-white shadow-lg relative overflow-hidden"
        style={{ background: 'linear-gradient(125deg, #451a03 0%, #92400e 48%, #b45309 100%)' }}
      >
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <Orb3D icon={<Flame className="w-6 h-6" />} tone="amber" size="lg" />
            <div>
              <span className="px-2.5 py-0.5 rounded-full bg-white/15 border border-white/20 text-[10px] font-black uppercase tracking-wider text-amber-100">
                KENYA EXAM & INTERVENTION ENGINE · CBC & 8-4-4
              </span>
              <h1 className="text-xl sm:text-2xl font-black tracking-tight mt-1">
                Remedials, Night Prep & Saturday Clinics Hub
              </h1>
              <p className="text-xs text-amber-100/90 mt-0.5">
                Schedule Dawn (6:30 AM), Evening (4:15 PM), Night Prep (7–9 PM) & Saturday clinics linked with exam weakness alerts
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={seeding}
              onClick={seedKenyaRemedialBells}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white text-amber-950 hover:bg-amber-50 text-xs font-black shadow-md transition-all cursor-pointer disabled:opacity-60"
            >
              <Sparkles className="w-4 h-4 text-amber-600" />
              {seeding ? 'Setting Up...' : '1-Click Kenya Remedial Bells'}
            </button>
            <button
              type="button"
              onClick={handleExportRemedialExcel}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-950/40 hover:bg-amber-950/60 border border-amber-300/30 text-white text-xs font-extrabold transition-all cursor-pointer"
            >
              <FileSpreadsheet className="w-4 h-4" />
              Excel (.xlsx)
            </button>
            <button
              type="button"
              onClick={handlePrintRemedials}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-950/40 hover:bg-amber-950/60 border border-amber-300/30 text-white text-xs font-extrabold transition-all cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              Print
            </button>
          </div>
        </div>
      </div>

      {/* ── KPI ORB CARDS ── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <WaveOrbKpiCard
          label="Remedial Bell Slots"
          value={sortedRemedialPeriods.length}
          subtext="Dawn, Evening, Prep & Sat"
          icon={<Clock className="w-5 h-5" />}
          tone="amber"
          waveSeed={1}
        />
        <WaveOrbKpiCard
          label="Scheduled Clinics"
          value={remedialEntries.length}
          subtext={`Across ${bTerm} ${bYear}`}
          icon={<Calendar className="w-5 h-5" />}
          tone="emerald"
          waveSeed={2}
        />
        <WaveOrbKpiCard
          label="Active Programs"
          value={remedialPrograms.length}
          subtext="Linked academic remedial tracks"
          icon={<BookOpen className="w-5 h-5" />}
          tone="blue"
          waveSeed={3}
        />
        <WaveOrbKpiCard
          label="At-Risk Exam Alerts"
          value={laggingSubjects.length}
          subtext={loadingAlerts ? 'Scanning marks...' : 'Subjects with <50% or BE'}
          icon={<AlertTriangle className="w-5 h-5" />}
          tone="rose"
          badge="LIVE"
          waveSeed={1}
        />
      </div>

      {/* ── FILTER & SCOPE BAR ── */}
      <div className="rounded-2xl bg-white/95 border border-slate-200/80 p-4 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center bg-slate-100 p-1 rounded-xl">
            <button
              type="button"
              onClick={() => setViewScope('class')}
              className={`px-3 py-1.5 rounded-lg text-xs font-extrabold transition-all cursor-pointer ${
                viewScope === 'class' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500'
              }`}
            >
              Class Matrix
            </button>
            <button
              type="button"
              onClick={() => setViewScope('school')}
              className={`px-3 py-1.5 rounded-lg text-xs font-extrabold transition-all cursor-pointer ${
                viewScope === 'school' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500'
              }`}
            >
              Whole-School Clinics
            </button>
          </div>

          {viewScope === 'class' && (
            <>
              <select
                value={selFormId}
                onChange={(e) => setSelFormId(Number(e.target.value))}
                className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-800"
              >
                {forms.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.form_name} ({getCurriculumForForm(f.id) === 'CBC' ? 'CBC' : '8-4-4'})
                  </option>
                ))}
              </select>
              <select
                value={selStreamId}
                onChange={(e) => setSelStreamId(Number(e.target.value))}
                className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-800"
              >
                {streams.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.stream_name}
                  </option>
                ))}
              </select>
              {selFormId > 0 && <CurriculumPill track={getCurriculumForForm(selFormId)} size="sm" />}
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => setShowNewProg((v) => !v)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-extrabold shadow-xs cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          New Remedial Program
        </button>
      </div>

      {/* ── NEW REMEDIAL PROGRAM INLINE FORM ── */}
      {showNewProg && (
        <div className="rounded-2xl bg-amber-50/70 border border-amber-200 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-black text-amber-950">Create Academic Remedial Program</h3>
            <button
              type="button"
              onClick={() => setShowNewProg(false)}
              className="text-xs font-bold text-slate-500 hover:text-slate-800 cursor-pointer"
            >
              Close ✕
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5">
            <input
              type="text"
              placeholder="Program Title (e.g. Form 4 Math Booster)"
              value={newProg.name}
              onChange={(e) => setNewProg({ ...newProg, name: e.target.value })}
              className="lg:col-span-2 px-3 py-2 rounded-xl border border-amber-200 bg-white text-xs font-semibold"
            />
            <select
              value={newProg.subject_id}
              onChange={(e) => setNewProg({ ...newProg, subject_id: e.target.value })}
              className="px-3 py-2 rounded-xl border border-amber-200 bg-white text-xs font-semibold"
            >
              <option value="">Subject *</option>
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.subject_name}
                </option>
              ))}
            </select>
            <select
              value={newProg.form_id}
              onChange={(e) => setNewProg({ ...newProg, form_id: e.target.value })}
              className="px-3 py-2 rounded-xl border border-amber-200 bg-white text-xs font-semibold"
            >
              <option value="">Target Form/Grade</option>
              {forms.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.form_name}
                </option>
              ))}
            </select>
            <select
              value={newProg.teacher_id}
              onChange={(e) => setNewProg({ ...newProg, teacher_id: e.target.value })}
              className="px-3 py-2 rounded-xl border border-amber-200 bg-white text-xs font-semibold"
            >
              <option value="">Lead Teacher</option>
              {teachers.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.first_name} {t.last_name}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={createProgram}
              className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-black cursor-pointer"
            >
              Save Program
            </button>
          </div>
        </div>
      )}

      {/* ── MAIN MON–SAT REMEDIAL TIMETABLE GRID ── */}
      <div className="rounded-3xl bg-white/95 border border-slate-200/80 p-5 shadow-sm overflow-x-auto">
        {sortedRemedialPeriods.length === 0 ? (
          <div className="text-center py-12 px-4">
            <Orb3D icon={<Clock className="w-6 h-6" />} tone="amber" size="lg" className="mx-auto" />
            <h3 className="text-base font-black text-slate-900 mt-3">
              No Remedial or Night Prep Bell Periods Configured Yet
            </h3>
            <p className="text-xs text-slate-500 max-w-md mx-auto mt-1">
              Click the button below to automatically add Dawn Remedial (06:30), Evening Remedial (16:15), Night Prep (19:00 & 20:00), and Saturday Morning Clinics.
            </p>
            <button
              type="button"
              onClick={seedKenyaRemedialBells}
              disabled={seeding}
              className="mt-4 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-black shadow-md cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              Setup Kenya Remedial & Prep Bells Now
            </button>
          </div>
        ) : (
          <table className="w-full min-w-[820px] border-collapse">
            <thead>
              <tr>
                <th className="p-3 text-left text-[11px] font-black uppercase tracking-wider text-slate-500 bg-amber-50/70 border border-slate-200 rounded-tl-xl w-44">
                  Remedial / Prep Slot
                </th>
                {days.map((day) => (
                  <th
                    key={day}
                    className={`p-3 text-center text-[11px] font-black uppercase tracking-wider border border-slate-200 ${
                      day === 'Saturday'
                        ? 'bg-teal-600 text-white'
                        : 'bg-slate-900 text-white'
                    }`}
                  >
                    {day} {day === 'Saturday' ? '(Clinic)' : ''}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {sortedRemedialPeriods.map((p) => {
                const isPrep = p.period_type === 'prep';
                return (
                  <tr key={p.id}>
                    <td className="p-3 border border-slate-200 bg-amber-50/40 align-top">
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`px-1.5 py-0.5 rounded text-[9px] font-black uppercase ${
                            isPrep ? 'bg-purple-100 text-purple-800' : 'bg-amber-200 text-amber-950'
                          }`}
                        >
                          {isPrep ? 'PREP' : 'REMEDIAL'}
                        </span>
                        <span className="text-xs font-black text-slate-900">{p.period_name}</span>
                      </div>
                      <div className="text-[11px] font-mono text-slate-500 mt-1">
                        {p.start_time.slice(0, 5)} – {p.end_time.slice(0, 5)}
                      </div>
                    </td>

                    {days.map((day) => {
                      if (viewScope === 'class') {
                        const e = termEntries.find(
                          (x) =>
                            x.day_of_week === day &&
                            x.period_id === p.id &&
                            x.form_id === selFormId &&
                            x.stream_id === selStreamId
                        );
                        const sc = e?.subject_id ? getSubjectColor(e.subject_id, subjects) : null;
                        const note = remedialNotes[`${day}__${p.id}__${selFormId}__${selStreamId}`];

                        return (
                          <td
                            key={day}
                            onClick={() => openCellEditor(day, p.id, selFormId, selStreamId)}
                            className="p-2 border border-slate-200 align-top cursor-pointer hover:bg-amber-50/50 transition-colors min-w-[130px]"
                          >
                            {e && e.subject_id ? (
                              <div
                                className="rounded-xl p-2.5 border shadow-2xs"
                                style={{
                                  backgroundColor: sc?.bg || '#fef3c7',
                                  borderColor: sc?.border || '#fcd34d',
                                }}
                              >
                                <div
                                  className="text-xs font-black leading-tight"
                                  style={{ color: sc?.text || '#92400e' }}
                                >
                                  {getSubjectName(e.subject_id)}
                                </div>
                                <div className="text-[10px] font-bold text-slate-600 mt-1 truncate">
                                  👤 {getTeacherShort(e.teacher_id) || 'Duty Teacher'}
                                </div>
                                {e.room && (
                                  <div className="text-[9px] font-semibold text-slate-500 mt-0.5">
                                    📍 {e.room}
                                  </div>
                                )}
                                {note && (
                                  <div className="mt-1 px-1.5 py-0.5 rounded bg-white/80 text-[9px] font-bold text-amber-900 truncate">
                                    Topic: {note}
                                  </div>
                                )}
                              </div>
                            ) : (
                              <div className="h-16 flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 text-slate-400 hover:border-amber-400 hover:text-amber-700 transition-colors">
                                <Plus className="w-3.5 h-3.5" />
                                <span className="text-[10px] font-bold mt-0.5">Assign</span>
                              </div>
                            )}
                          </td>
                        );
                      }

                      // Whole-school multi-class overview cell
                      const slotItems = termEntries.filter(
                        (x) => x.day_of_week === day && x.period_id === p.id
                      );
                      return (
                        <td
                          key={day}
                          className="p-2 border border-slate-200 align-top bg-white min-w-[140px]"
                        >
                          {slotItems.length === 0 ? (
                            <div className="text-center text-[10px] text-slate-300 py-5">Open</div>
                          ) : (
                            <div className="space-y-1.5">
                              {slotItems.map((si, idx) => (
                                <button
                                  key={idx}
                                  type="button"
                                  onClick={() => openCellEditor(day, p.id, si.form_id, si.stream_id)}
                                  className="w-full text-left p-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 border border-amber-200 transition-colors cursor-pointer"
                                >
                                  <div className="text-[10px] font-black text-amber-950 truncate">
                                    {getClassName(si.form_id, si.stream_id)} · {getSubjectName(si.subject_id)}
                                  </div>
                                  <div className="text-[9px] text-amber-800 truncate">
                                    {getTeacherShort(si.teacher_id) || 'Duty'} {si.room ? `@ ${si.room}` : ''}
                                  </div>
                                </button>
                              ))}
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
        )}
      </div>

      {/* ── BOTTOM INTEL: AT-RISK EXAM ALERTS + REGISTERED REMEDIAL PROGRAMS ── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Live Exam-Linked Lagging Subjects */}
        <div className="rounded-3xl bg-white/95 border border-slate-200/80 p-5 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-rose-600" />
                Auto-Detected At-Risk Subjects (&lt;50% Marks / CBC BE)
              </h3>
              <p className="text-[11px] text-slate-500">
                1-click schedules an extra Dawn/Evening/Saturday clinic for {getClassName(selFormId, selStreamId) || 'selected class'}
              </p>
            </div>
          </div>

          {laggingSubjects.length === 0 ? (
            <div className="rounded-2xl bg-emerald-50/70 border border-emerald-200 p-6 text-center">
              <CheckCircle2 className="w-6 h-6 text-emerald-600 mx-auto" />
              <p className="text-xs font-bold text-emerald-900 mt-1">
                No critical below-50% exam alerts right now — or schedule proactive revision clinics manually above!
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {laggingSubjects.map((a) => (
                <div
                  key={a.subjectId}
                  className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-rose-50/50 border border-rose-200/70"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-black text-slate-900 truncate">{a.subjectName}</span>
                      <CurriculumPill track={a.curriculumHint} />
                    </div>
                    <div className="text-[11px] text-rose-700 font-semibold mt-0.5">
                      {a.lowCount} struggling score records · Mean of flagged: {a.avgScore}%
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      quickAutoSlotRemedial(
                        a.subjectId,
                        null,
                        selFormId,
                        `Exam Booster (${a.lowCount} learners <50%)`
                      )
                    }
                    className="shrink-0 px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-extrabold shadow-xs cursor-pointer"
                  >
                    + Auto-Slot Clinic
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Registered Remedial Programs from school_remedial_programs */}
        <div className="rounded-3xl bg-white/95 border border-slate-200/80 p-5 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
                <Users className="w-4 h-4 text-amber-600" />
                Active School Remedial Programs ({remedialPrograms.length})
              </h3>
              <p className="text-[11px] text-slate-500">
                Synced with Academics Remedials registry — push directly into timetable
              </p>
            </div>
          </div>

          {remedialPrograms.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-200 p-6 text-center text-xs text-slate-500">
              No active records in <code className="font-mono">school_remedial_programs</code> yet. Use &ldquo;New Remedial Program&rdquo; above to add one!
            </div>
          ) : (
            <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
              {remedialPrograms.map((rp) => (
                <div
                  key={rp.id}
                  className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-amber-50/50 border border-amber-200/80"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-black text-slate-900 truncate">{rp.name}</span>
                      <span className="px-2 py-0.2 rounded-full bg-amber-200 text-amber-950 text-[9px] font-black uppercase">
                        {rp.status}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-600 mt-0.5 truncate">
                      {getSubjectName(rp.subject_id) || 'Subject'} ·{' '}
                      {rp.form_id ? getFormName(rp.form_id) : 'All Forms'} ·{' '}
                      {getTeacherName(rp.teacher_id) || 'Lead Teacher'} · {rp.schedule || 'Flexible'}
                    </div>
                  </div>
                  {rp.subject_id && (
                    <button
                      type="button"
                      onClick={() =>
                        quickAutoSlotRemedial(
                          rp.subject_id!,
                          rp.teacher_id,
                          rp.form_id || undefined,
                          rp.name
                        )
                      }
                      className="shrink-0 px-3 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-[11px] font-extrabold shadow-xs cursor-pointer"
                    >
                      Place in Grid
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* ── MODAL: ASSIGN / EDIT REMEDIAL CELL ── */}
      {editModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[10px] font-black uppercase">
                  {editModal.day} · {periods.find((x) => x.id === editModal.periodId)?.period_name}
                </span>
                <h3 className="text-base font-black text-slate-900 mt-1">
                  Assign Remedial Slot — {getClassName(editModal.formId, editModal.streamId)}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setEditModal(null)}
                className="text-slate-400 hover:text-slate-700 text-lg font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="text-[11px] font-bold text-slate-600 uppercase">Subject / Learning Area</label>
                <select
                  value={mSubjectId}
                  onChange={(e) => {
                    const sid = e.target.value;
                    setMSubjectId(sid);
                    if (sid && !mTeacherId) {
                      const defT = getTeacherForSubjectClass(
                        Number(sid),
                        editModal.formId,
                        editModal.streamId
                      );
                      if (defT) setMTeacherId(String(defT));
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
                <label className="text-[11px] font-bold text-slate-600 uppercase">Teacher On Duty</label>
                <select
                  value={mTeacherId}
                  onChange={(e) => setMTeacherId(e.target.value)}
                  className="mt-1 w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold"
                >
                  <option value="">Optional / Rotating Duty</option>
                  {teachers.map((t) => {
                    const busy = isTeacherBusy(
                      t.id,
                      editModal.day,
                      editModal.periodId,
                      editModal.formId,
                      editModal.streamId
                    );
                    return (
                      <option key={t.id} value={t.id}>
                        {t.first_name} {t.last_name}
                        {busy ? ` [BUSY: ${getClassName(busy.form_id, busy.stream_id)}]` : ''}
                      </option>
                    );
                  })}
                </select>
              </div>

              <div>
                <label className="text-[11px] font-bold text-slate-600 uppercase">Room / Science Lab</label>
                <select
                  value={mRoom}
                  onChange={(e) => setMRoom(e.target.value)}
                  className="mt-1 w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold"
                >
                  <option value="">Class Homeroom</option>
                  {classrooms.map((c) => (
                    <option key={c.id || c.room_name} value={c.room_name}>
                      {c.room_name} ({c.room_type})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-[11px] font-bold text-slate-600 uppercase">
                  Intervention Topic / Focus Objective
                </label>
                <input
                  type="text"
                  placeholder="e.g. Quadratic Equations & Weak Strands"
                  value={mTopic}
                  onChange={(e) => setMTopic(e.target.value)}
                  className="mt-1 w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold"
                />
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 pt-2">
              <button
                type="button"
                onClick={clearCellSlot}
                disabled={savingCell}
                className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-rose-200 text-rose-700 hover:bg-rose-50 text-xs font-extrabold cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Clear
              </button>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setEditModal(null)}
                  className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={saveCellSlot}
                  disabled={savingCell}
                  className="px-5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-black shadow-sm cursor-pointer disabled:opacity-60"
                >
                  {savingCell ? 'Saving...' : 'Save Remedial'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
