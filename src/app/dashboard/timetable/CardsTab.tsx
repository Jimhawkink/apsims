'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { supabase } from '@/lib/supabase';
import toast from 'react-hot-toast';
import { useTimetable } from './TimetableProvider';
import { getSubjectColor } from './timetable-colors';
import { CurriculumPill, Orb3D } from './MobileUltraPrimitives';
import {
  Plus,
  Trash2,
  Copy,
  Zap,
  Link2,
  AlertTriangle,
  Sparkles,
  LayoutGrid,
  List,
} from 'lucide-react';

const PRESET_844_WEIGHTS: Record<string, { lessons: number; maxDay: number; double: boolean }> = {
  math: { lessons: 6, maxDay: 2, double: false },
  eng: { lessons: 6, maxDay: 2, double: false },
  kisw: { lessons: 5, maxDay: 2, double: false },
  chem: { lessons: 4, maxDay: 2, double: true },
  bio: { lessons: 4, maxDay: 2, double: true },
  phy: { lessons: 4, maxDay: 2, double: true },
  hist: { lessons: 3, maxDay: 1, double: false },
  geo: { lessons: 3, maxDay: 1, double: false },
  cre: { lessons: 3, maxDay: 1, double: false },
  ire: { lessons: 3, maxDay: 1, double: false },
  bus: { lessons: 3, maxDay: 1, double: false },
  agri: { lessons: 3, maxDay: 2, double: true },
  comp: { lessons: 3, maxDay: 2, double: true },
  home: { lessons: 3, maxDay: 2, double: true },
};

const PRESET_CBC_WEIGHTS: Record<string, { lessons: number; maxDay: number; double: boolean }> = {
  math: { lessons: 5, maxDay: 2, double: false },
  eng: { lessons: 5, maxDay: 2, double: false },
  kisw: { lessons: 4, maxDay: 2, double: false },
  'integrated science': { lessons: 5, maxDay: 2, double: true },
  'pre-technical': { lessons: 4, maxDay: 2, double: true },
  'social studies': { lessons: 3, maxDay: 1, double: false },
  'creative arts': { lessons: 4, maxDay: 2, double: true },
  'agriculture': { lessons: 4, maxDay: 2, double: true },
  cre: { lessons: 3, maxDay: 1, double: false },
  ire: { lessons: 3, maxDay: 1, double: false },
  csl: { lessons: 2, maxDay: 2, double: true },
  pe: { lessons: 2, maxDay: 1, double: false },
  physical: { lessons: 2, maxDay: 1, double: false },
};

function matchPresetWeight(subjectName: string, isCBC: boolean) {
  const low = subjectName.toLowerCase();
  const table = isCBC ? PRESET_CBC_WEIGHTS : PRESET_844_WEIGHTS;
  for (const [k, v] of Object.entries(table)) {
    if (low.includes(k)) return v;
  }
  return { lessons: 3, maxDay: 1, double: false };
}

export default function CardsTab() {
  const ctx = useTimetable();
  const {
    forms,
    streams,
    subjects,
    teachers,
    requirements,
    termEntries,
    totalAvailableSlots,
    fetchAll,
    bTerm,
    bYear,
    getSubjectName,
    getSubjectCode,
    getTeacherName,
    getFormName,
    getStreamName,
    getCurriculumForForm,
    getAssignmentsForClass,
    getTeacherForSubjectClass,
    getBlockRule,
    setBlockRule,
  } = ctx;

  const [reqForm, setReqForm] = useState(forms[0]?.id ? String(forms[0].id) : '');
  const [reqStream, setReqStream] = useState(streams[0]?.id ? String(streams[0].id) : '');
  const [autoFilling, setAutoFilling] = useState(false);
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');

  // Custom Add Card state
  const [showAddModal, setShowAddModal] = useState(false);
  const [newSubjId, setNewSubjId] = useState('');
  const [newTeachId, setNewTeachId] = useState('');
  const [newLessons, setNewLessons] = useState(4);
  const [newMaxDay, setNewMaxDay] = useState(2);
  const [newBlockSize, setNewBlockSize] = useState<1 | 2 | 3>(1);
  const [newBlocksPerWeek, setNewBlocksPerWeek] = useState(1);

  useEffect(() => {
    if (!reqForm && forms.length > 0) setReqForm(String(forms[0].id));
    if (!reqStream && streams.length > 0) setReqStream(String(streams[0].id));
  }, [forms, streams, reqForm, reqStream]);

  const fId = Number(reqForm);
  const sId = Number(reqStream);
  const track = fId ? getCurriculumForForm(fId) : '844';

  const classRequirements = useMemo(
    () =>
      requirements.filter(
        (r) => r.form_id === fId && r.stream_id === sId && r.term === bTerm && r.year === bYear
      ),
    [requirements, fId, sId, bTerm, bYear]
  );

  const totalRequiredLessons = classRequirements.reduce((sum, r) => sum + r.lessons_per_week, 0);
  const capacityPct = totalAvailableSlots
    ? Math.round((totalRequiredLessons / totalAvailableSlots) * 100)
    : 0;

  const classAssignments = getAssignmentsForClass(fId, sId);
  const missingCards = classAssignments.filter(
    (a) => !classRequirements.some((r) => r.subject_id === a.subject_id)
  );

  const handleAutoFill = async () => {
    if (classAssignments.length === 0) {
      toast.error(
        `No subject-teacher links found for ${getFormName(fId)} ${getStreamName(sId)}. Use "+ Add Card" or link teachers in Settings.`
      );
      return;
    }
    if (missingCards.length === 0) {
      toast.success('All subject-teacher links already have cards!');
      return;
    }
    if (
      !confirm(
        `Auto-create ${missingCards.length} lesson cards (using Kenyan ${track === 'CBC' ? 'CBC KICD' : '8-4-4 KCSE'} standard weekly weights) for ${getFormName(fId)} ${getStreamName(sId)}?`
      )
    )
      return;

    setAutoFilling(true);
    let created = 0;
    const seenSubjects = new Set<number>();

    for (const a of missingCards) {
      if (seenSubjects.has(a.subject_id)) continue;
      seenSubjects.add(a.subject_id);

      const { data: existing } = await supabase
        .from('school_timetable_requirements')
        .select('id')
        .eq('form_id', fId)
        .eq('stream_id', sId)
        .eq('subject_id', a.subject_id)
        .eq('term', bTerm)
        .eq('year', bYear)
        .maybeSingle();

      if (existing) {
        created++;
        continue;
      }

      const preset = matchPresetWeight(getSubjectName(a.subject_id), track === 'CBC');
      const { error } = await supabase.from('school_timetable_requirements').insert([
        {
          form_id: fId,
          stream_id: sId,
          subject_id: a.subject_id,
          teacher_id: a.teacher_id || null,
          lessons_per_week: preset.lessons,
          max_per_day: preset.maxDay,
          allow_double: preset.double,
          term: bTerm,
          year: bYear,
        },
      ]);
      if (!error || error.code === '23505') created++;
    }

    toast.success(`Auto-filled ${created} cards with ${track} weights!`);
    await fetchAll();
    setAutoFilling(false);
  };

  const applyKenyaWeightsToExisting = async () => {
    if (classRequirements.length === 0) {
      toast.error('No cards in this class to optimize');
      return;
    }
    setAutoFilling(true);
    try {
      for (const req of classRequirements) {
        const preset = matchPresetWeight(getSubjectName(req.subject_id), track === 'CBC');
        await supabase
          .from('school_timetable_requirements')
          .update({
            lessons_per_week: preset.lessons,
            max_per_day: preset.maxDay,
            allow_double: preset.double,
          })
          .eq('id', req.id);
      }
      toast.success(`Applied Kenyan ${track === 'CBC' ? 'CBC KICD' : '8-4-4 KCSE'} weekly periods & double labs!`);
      await fetchAll();
    } finally {
      setAutoFilling(false);
    }
  };

  const handleAddCustomCard = async () => {
    if (!newSubjId || !fId || !sId) {
      toast.error('Select a subject and class');
      return;
    }
    const subId = Number(newSubjId);
    const { data: ex } = await supabase
      .from('school_timetable_requirements')
      .select('id')
      .eq('form_id', fId)
      .eq('stream_id', sId)
      .eq('subject_id', subId)
      .eq('term', bTerm)
      .eq('year', bYear)
      .maybeSingle();

    if (ex) {
      toast.error(`${getSubjectName(subId)} already has a card for this class`);
      return;
    }

    const { error } = await supabase.from('school_timetable_requirements').insert([
      {
        form_id: fId,
        stream_id: sId,
        subject_id: subId,
        teacher_id: newTeachId ? Number(newTeachId) : null,
        lessons_per_week: newLessons,
        max_per_day: Math.max(newMaxDay, newBlockSize),
        allow_double: newBlockSize >= 2,
        term: bTerm,
        year: bYear,
      },
    ]);
    if (error) {
      toast.error(error.message);
      return;
    }
    await setBlockRule(fId, sId, subId, {
      blockSize: newBlockSize,
      blocksPerWeek: newBlocksPerWeek,
    });
    toast.success(`Added ${getSubjectName(subId)} (${newBlockSize === 3 ? '3× Triple' : newBlockSize === 2 ? '2× Double' : 'Single'}) card!`);
    setShowAddModal(false);
    setNewSubjId('');
    setNewTeachId('');
    await fetchAll();
  };

  const handleDeleteRequirement = async (id: number) => {
    if (!confirm('Remove this subject requirement?')) return;
    await supabase.from('school_timetable_requirements').delete().eq('id', id);
    toast.success('Removed');
    fetchAll();
  };

  const handleUpdateReqLessons = async (req: any, n: number) => {
    if (n < 1 || n > 10) return;
    await supabase.from('school_timetable_requirements').update({ lessons_per_week: n }).eq('id', req.id);
    fetchAll();
  };

  const handleUpdateMaxPerDay = async (req: any, n: number) => {
    if (n < 1 || n > 4) return;
    await supabase.from('school_timetable_requirements').update({ max_per_day: n }).eq('id', req.id);
    fetchAll();
  };

  const handleSetCardBlockMode = async (req: any, blockSize: 1 | 2 | 3, blocksPerWeek = 1) => {
    const nextMaxDay = Math.max(req.max_per_day || 1, blockSize);
    await supabase
      .from('school_timetable_requirements')
      .update({ allow_double: blockSize >= 2, max_per_day: nextMaxDay })
      .eq('id', req.id);
    await setBlockRule(req.form_id, req.stream_id, req.subject_id, {
      blockSize,
      blocksPerWeek,
    });
    fetchAll();
  };

  const handleUpdateReqTeacher = async (req: any, tid: string) => {
    await supabase
      .from('school_timetable_requirements')
      .update({ teacher_id: tid ? Number(tid) : null })
      .eq('id', req.id);
    fetchAll();
  };

  const handleCopyRequirements = async () => {
    if (
      !confirm(
        `Copy all requirements from ${getFormName(fId)} ${getStreamName(sId)} to all other streams?`
      )
    )
      return;
    if (!classRequirements.length) {
      toast.error('No requirements');
      return;
    }
    const tgt = streams.filter((s) => s.id !== sId);
    let c = 0;
    for (const s of tgt) {
      for (const r of classRequirements) {
        const teacherId = getTeacherForSubjectClass(r.subject_id, fId, s.id);
        await supabase.from('school_timetable_requirements').upsert(
          [
            {
              form_id: r.form_id,
              stream_id: s.id,
              subject_id: r.subject_id,
              teacher_id: teacherId || r.teacher_id,
              lessons_per_week: r.lessons_per_week,
              max_per_day: r.max_per_day,
              allow_double: r.allow_double,
              term: bTerm,
              year: bYear,
            },
          ],
          { onConflict: 'form_id,stream_id,subject_id,term,year' }
        );
        c++;
      }
    }
    toast.success(`Copied ${c} requirements to ${tgt.length} streams`);
    fetchAll();
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Orb3D icon={<Sparkles className="w-5 h-5" />} tone="blue" size="md" />
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-black text-slate-900">Subject Lesson Cards Studio</h1>
              {fId > 0 && <CurriculumPill track={track} size="sm" />}
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Configure weekly lessons, max/day, teacher assignment, and 2× Double Labs for CBC & 8-4-4 classes
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex bg-slate-100 p-1 rounded-xl">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              className={`p-1.5 rounded-lg cursor-pointer ${
                viewMode === 'grid' ? 'bg-white shadow-xs text-slate-900' : 'text-slate-500'
              }`}
              title="Card Grid View"
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`p-1.5 rounded-lg cursor-pointer ${
                viewMode === 'table' ? 'bg-white shadow-xs text-slate-900' : 'text-slate-500'
              }`}
              title="Compact Table View"
            >
              <List className="w-4 h-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              setNewSubjId(subjects[0]?.id ? String(subjects[0].id) : '');
              setShowAddModal(true);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-extrabold shadow-sm cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Add Subject Card
          </button>
        </div>
      </div>

      {/* Filter & Actions Bar */}
      <div className="rounded-3xl bg-white/95 border border-slate-200/80 p-4 shadow-sm flex flex-wrap items-end gap-3">
        <div>
          <label className="text-[10px] font-black text-slate-500 uppercase block mb-1">
            Form / Grade
          </label>
          <select
            value={reqForm}
            onChange={(e) => setReqForm(e.target.value)}
            className="px-3 py-2 border border-slate-200 rounded-xl text-xs font-extrabold bg-white min-w-[150px]"
          >
            {forms.map((f) => (
              <option key={f.id} value={f.id}>
                {f.form_name} ({getCurriculumForForm(f.id) === 'CBC' ? 'CBC' : '8-4-4'})
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="text-[10px] font-black text-slate-500 uppercase block mb-1">
            Stream
          </label>
          <select
            value={reqStream}
            onChange={(e) => setReqStream(e.target.value)}
            className="px-3 py-2 border border-slate-200 rounded-xl text-xs font-extrabold bg-white min-w-[130px]"
          >
            {streams.map((s) => (
              <option key={s.id} value={s.id}>
                {s.stream_name}
              </option>
            ))}
          </select>
        </div>

        {/* Capacity Ring */}
        <div className="flex items-center gap-3 px-4 py-2 bg-slate-50 rounded-2xl border border-slate-200">
          <div className="relative w-10 h-10">
            <svg viewBox="0 0 36 36" className="w-10 h-10 -rotate-90">
              <circle cx="18" cy="18" r="14" fill="none" stroke="#e2e8f0" strokeWidth="3.5" />
              <circle
                cx="18"
                cy="18"
                r="14"
                fill="none"
                stroke={capacityPct > 100 ? '#ef4444' : capacityPct > 85 ? '#f59e0b' : '#10b981'}
                strokeWidth="3.5"
                strokeDasharray={`${Math.min(capacityPct, 100) * 0.88} 88`}
                strokeLinecap="round"
              />
            </svg>
            <span className="absolute inset-0 flex items-center justify-center text-[9px] font-black text-slate-800">
              {capacityPct}%
            </span>
          </div>
          <div>
            <p className="text-xs font-black text-slate-800">
              {totalRequiredLessons}
              <span className="text-slate-400 font-semibold">/{totalAvailableSlots}</span>
            </p>
            <p className="text-[10px] text-slate-500">Weekly Capacity</p>
          </div>
        </div>

        <div className="px-3 py-2 bg-purple-50 border border-purple-200 rounded-xl text-xs font-bold text-purple-700 flex items-center gap-1.5">
          <Link2 className="w-3.5 h-3.5" /> {classAssignments.length} Settings Links
        </div>

        <div className="flex-1" />

        <button
          type="button"
          onClick={handleAutoFill}
          disabled={autoFilling || classAssignments.length === 0}
          className="px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 text-white text-xs font-black flex items-center gap-1.5 shadow-sm hover:shadow-md disabled:opacity-50 cursor-pointer"
        >
          <Zap className="w-3.5 h-3.5" /> {autoFilling ? 'Working...' : 'Auto-Fill from Settings'}
        </button>

        {classRequirements.length > 0 && (
          <>
            <button
              type="button"
              onClick={applyKenyaWeightsToExisting}
              disabled={autoFilling}
              className="px-3.5 py-2 rounded-xl bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 text-indigo-800 text-xs font-extrabold cursor-pointer"
            >
              Apply Kenya {track === 'CBC' ? 'CBC' : '8-4-4'} Standard
            </button>
            <button
              type="button"
              onClick={handleCopyRequirements}
              className="px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-extrabold flex items-center gap-1.5 cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5" /> Copy to Streams
            </button>
          </>
        )}
      </div>

      {/* Warning if empty links */}
      {classAssignments.length === 0 && classRequirements.length === 0 && (
        <div className="flex items-start gap-3 p-4 bg-amber-50 border border-amber-200 rounded-2xl">
          <AlertTriangle className="text-amber-600 mt-0.5 shrink-0 w-4 h-4" />
          <div className="text-xs text-amber-900">
            <p className="font-black">
              No subject-teacher links or cards yet for {getFormName(fId)} {getStreamName(sId)}
            </p>
            <p className="mt-0.5">
              Click <strong>&ldquo;Add Subject Card&rdquo;</strong> above to add subjects directly, or configure links under Settings → Subject-Teacher.
            </p>
          </div>
        </div>
      )}

      {/* Cards Grid or Table */}
      {classRequirements.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white/70 p-10 text-center text-xs text-slate-500">
          No cards added yet for {getFormName(fId)} {getStreamName(sId)}. Use <strong>+ Add Subject Card</strong> or <strong>Auto-Fill from Settings</strong>.
        </div>
      ) : viewMode === 'grid' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {classRequirements.map((req) => {
            const col = getSubjectColor(req.subject_id, subjects);
            const placed = termEntries.filter(
              (e) =>
                e.form_id === req.form_id &&
                e.stream_id === req.stream_id &&
                e.subject_id === req.subject_id
            ).length;
            const sName = getSubjectName(req.subject_id);
            const sCode = getSubjectCode(req.subject_id);
            const bRule = getBlockRule(req.form_id, req.stream_id, req.subject_id, req.allow_double);

            return (
              <div
                key={req.id}
                className="rounded-2xl bg-white border p-4 shadow-2xs hover:shadow-md transition-all space-y-3"
                style={{ borderColor: col.border }}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="w-10 h-10 rounded-xl flex items-center justify-center text-xs font-black shrink-0"
                      style={{ backgroundColor: col.bg, color: col.text }}
                    >
                      {sCode}
                    </span>
                    <div className="min-w-0">
                      <h3 className="text-sm font-black text-slate-900 truncate">{sName}</h3>
                      <div className="text-[11px] font-bold text-slate-500">
                        Placed: {placed}/{req.lessons_per_week} lessons
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => req.id && handleDeleteRequirement(req.id)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div className="p-2 rounded-xl bg-slate-50 border border-slate-100 text-center">
                    <div className="text-[9px] font-black uppercase text-slate-400">L / Wk</div>
                    <div className="flex items-center justify-center gap-1.5 mt-1">
                      <button
                        type="button"
                        onClick={() => handleUpdateReqLessons(req, req.lessons_per_week - 1)}
                        className="w-5 h-5 rounded bg-white border border-slate-200 text-xs font-black cursor-pointer"
                      >
                        -
                      </button>
                      <span className="text-xs font-black text-slate-900 w-4">{req.lessons_per_week}</span>
                      <button
                        type="button"
                        onClick={() => handleUpdateReqLessons(req, req.lessons_per_week + 1)}
                        className="w-5 h-5 rounded bg-white border border-slate-200 text-xs font-black cursor-pointer"
                      >
                        +
                      </button>
                    </div>
                  </div>

                  <div className="p-2 rounded-xl bg-slate-50 border border-slate-100 text-center">
                    <div className="text-[9px] font-black uppercase text-slate-400">Max / Day</div>
                    <div className="flex items-center justify-center gap-1.5 mt-1">
                      <button
                        type="button"
                        onClick={() => handleUpdateMaxPerDay(req, req.max_per_day - 1)}
                        className="w-5 h-5 rounded bg-white border border-slate-200 text-xs font-black cursor-pointer"
                      >
                        -
                      </button>
                      <span className="text-xs font-black text-slate-900 w-4">{req.max_per_day}</span>
                      <button
                        type="button"
                        onClick={() => handleUpdateMaxPerDay(req, req.max_per_day + 1)}
                        className="w-5 h-5 rounded bg-white border border-slate-200 text-xs font-black cursor-pointer"
                      >
                        +
                      </button>
                    </div>
                  </div>
                </div>

                {/* Single 1x | Double 2x | Triple 3x Segmented Pill + Blocks/Wk */}
                <div className="p-2 rounded-xl bg-slate-50/90 border border-slate-200/70 space-y-1.5">
                  <div className="flex items-center justify-between text-[9px] font-black uppercase text-slate-500">
                    <span>Lesson Block Mode</span>
                    {bRule.blockSize >= 2 && (
                      <span className="text-indigo-700">{bRule.blocksPerWeek || 1}× / wk</span>
                    )}
                  </div>
                  <div className="grid grid-cols-3 gap-1">
                    {([1, 2, 3] as const).map((sz) => (
                      <button
                        key={sz}
                        type="button"
                        onClick={() => handleSetCardBlockMode(req, sz, bRule.blocksPerWeek || 1)}
                        className={`py-1 rounded-lg text-[10px] font-black transition-all cursor-pointer ${
                          bRule.blockSize === sz
                            ? sz === 3
                              ? 'bg-purple-600 text-white shadow-xs'
                              : sz === 2
                                ? 'bg-indigo-600 text-white shadow-xs'
                                : 'bg-slate-900 text-white shadow-xs'
                            : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        {sz === 1 ? '1× Single' : sz === 2 ? '2× Double' : '3× Triple'}
                      </button>
                    ))}
                  </div>
                  {bRule.blockSize >= 2 && req.lessons_per_week >= bRule.blockSize * 2 && (
                    <div className="flex items-center justify-between pt-1">
                      <span className="text-[10px] font-bold text-slate-500">Blocks per week:</span>
                      <div className="flex gap-1">
                        {[1, 2, 3].map((cnt) => (
                          <button
                            key={cnt}
                            type="button"
                            disabled={cnt * bRule.blockSize > req.lessons_per_week}
                            onClick={() => handleSetCardBlockMode(req, bRule.blockSize, cnt)}
                            className={`px-2 py-0.5 rounded text-[10px] font-black cursor-pointer disabled:opacity-35 ${
                              (bRule.blocksPerWeek || 1) === cnt
                                ? 'bg-indigo-600 text-white'
                                : 'bg-white border border-slate-200 text-slate-600'
                            }`}
                          >
                            {cnt}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                <div>
                  <select
                    value={req.teacher_id || ''}
                    onChange={(e) => handleUpdateReqTeacher(req, e.target.value)}
                    className="w-full px-2.5 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold text-slate-800"
                  >
                    <option value="">-- Assign Teacher --</option>
                    {teachers.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.first_name} {t.last_name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="rounded-3xl bg-white border border-slate-200 overflow-x-auto shadow-sm">
          <table className="w-full text-xs">
            <thead className="bg-slate-900 text-white">
              <tr>
                <th className="p-3 text-left font-black">Subject</th>
                <th className="p-3 text-left font-black">Teacher</th>
                <th className="p-3 text-center font-black">Lessons/Wk</th>
                <th className="p-3 text-center font-black">Max/Day</th>
                <th className="p-3 text-center font-black">Double Period</th>
                <th className="p-3 text-center font-black">Placed</th>
                <th className="p-3 text-center font-black">Action</th>
              </tr>
            </thead>
            <tbody>
              {classRequirements.map((req) => {
                const placed = termEntries.filter(
                  (e) =>
                    e.form_id === req.form_id &&
                    e.stream_id === req.stream_id &&
                    e.subject_id === req.subject_id
                ).length;
                return (
                  <tr key={req.id} className="border-t border-slate-100 hover:bg-slate-50">
                    <td className="p-3 font-black text-slate-900">{getSubjectName(req.subject_id)}</td>
                    <td className="p-3">
                      <select
                        value={req.teacher_id || ''}
                        onChange={(e) => handleUpdateReqTeacher(req, e.target.value)}
                        className="px-2 py-1 rounded-lg border border-slate-200 text-xs font-semibold"
                      >
                        <option value="">Unassigned</option>
                        {teachers.map((t) => (
                          <option key={t.id} value={t.id}>
                            {t.first_name} {t.last_name}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="p-3 text-center font-black">{req.lessons_per_week}</td>
                    <td className="p-3 text-center font-bold">{req.max_per_day}</td>
                    <td className="p-3 text-center">
                      {(() => {
                        const bRule = getBlockRule(req.form_id, req.stream_id, req.subject_id, req.allow_double);
                        const nextSz: 1 | 2 | 3 = bRule.blockSize === 1 ? 2 : bRule.blockSize === 2 ? 3 : 1;
                        return (
                          <button
                            type="button"
                            onClick={() => handleSetCardBlockMode(req, nextSz, 1)}
                            className={`px-2.5 py-0.5 rounded-full text-[10px] font-black cursor-pointer ${
                              bRule.blockSize === 3
                                ? 'bg-purple-600 text-white'
                                : bRule.blockSize === 2
                                  ? 'bg-indigo-600 text-white'
                                  : 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            {bRule.blockSize === 3 ? '3× Triple' : bRule.blockSize === 2 ? '2× Double' : '1× Single'}
                          </button>
                        );
                      })()}
                    </td>
                    <td className="p-3 text-center font-mono font-bold">
                      {placed}/{req.lessons_per_week}
                    </td>
                    <td className="p-3 text-center">
                      <button
                        type="button"
                        onClick={() => req.id && handleDeleteRequirement(req.id)}
                        className="text-rose-600 hover:underline font-bold cursor-pointer"
                      >
                        Remove
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Modal: Add Custom Subject Card */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-black text-slate-900">
                Add Lesson Card — {getFormName(fId)} {getStreamName(sId)}
              </h3>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="text-slate-400 hover:text-slate-700 font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>
            <div className="space-y-3">
              <div>
                <label className="text-[11px] font-bold text-slate-600 uppercase">Subject</label>
                <select
                  value={newSubjId}
                  onChange={(e) => {
                    const sid = e.target.value;
                    setNewSubjId(sid);
                    if (sid) {
                      const preset = matchPresetWeight(getSubjectName(Number(sid)), track === 'CBC');
                      setNewLessons(preset.lessons);
                      setNewMaxDay(preset.maxDay);
                      setNewBlockSize(preset.double ? 2 : 1);
                      setNewBlocksPerWeek(1);
                      const defT = getTeacherForSubjectClass(Number(sid), fId, sId);
                      if (defT) setNewTeachId(String(defT));
                    }
                  }}
                  className="mt-1 w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold"
                >
                  <option value="">Choose Subject...</option>
                  {subjects.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.subject_name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-[11px] font-bold text-slate-600 uppercase">Assigned Teacher</label>
                <select
                  value={newTeachId}
                  onChange={(e) => setNewTeachId(e.target.value)}
                  className="mt-1 w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold"
                >
                  <option value="">Assign later...</option>
                  {teachers.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.first_name} {t.last_name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="text-[10px] font-bold text-slate-500 uppercase">Lessons/Wk</label>
                  <input
                    type="number"
                    min={1}
                    max={10}
                    value={newLessons}
                    onChange={(e) => setNewLessons(Number(e.target.value) || 1)}
                    className="mt-1 w-full px-2.5 py-2 rounded-xl border border-slate-200 text-xs font-black"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-500 uppercase">Max/Day</label>
                  <input
                    type="number"
                    min={1}
                    max={4}
                    value={newMaxDay}
                    onChange={(e) => setNewMaxDay(Number(e.target.value) || 1)}
                    className="mt-1 w-full px-2.5 py-2 rounded-xl border border-slate-200 text-xs font-black"
                  />
                </div>
              </div>

              <div>
                <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">
                  Consecutive Block Mode (Single / Double / Triple)
                </label>
                <div className="grid grid-cols-3 gap-1.5">
                  {([1, 2, 3] as const).map((sz) => (
                    <button
                      key={sz}
                      type="button"
                      onClick={() => {
                        setNewBlockSize(sz);
                        if (newLessons < sz) setNewLessons(sz);
                        if (newMaxDay < sz) setNewMaxDay(sz);
                      }}
                      className={`py-2 rounded-xl text-xs font-black border cursor-pointer ${
                        newBlockSize === sz
                          ? sz === 3
                            ? 'bg-purple-600 text-white border-purple-700'
                            : sz === 2
                              ? 'bg-indigo-600 text-white border-indigo-700'
                              : 'bg-slate-900 text-white border-slate-900'
                          : 'bg-slate-50 text-slate-700 border-slate-200'
                      }`}
                    >
                      {sz === 1 ? '1× Single' : sz === 2 ? '2× Double' : '3× Triple'}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="px-4 py-2 rounded-xl bg-slate-100 text-xs font-bold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleAddCustomCard}
                className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-black cursor-pointer"
              >
                Save Card
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
