'use client';

import React, { useState } from 'react';
import { supabase } from '@/lib/supabase';
import toast from 'react-hot-toast';
import { useTimetable } from './TimetableProvider';
import { ALL_DAYS, DAYS, PERIOD_TYPE_STYLES } from './timetable-colors';
import { Plus, Edit3, Trash2, Check, X, Sparkles, Clock } from 'lucide-react';
import { Orb3D } from './MobileUltraPrimitives';

const KENYA_STANDARD_BELL_SCHEDULE = [
  { period_number: 1, period_name: 'Dawn Remedial', start_time: '06:30', end_time: '07:30', period_type: 'remedial' },
  { period_number: 2, period_name: 'Morning Assembly', start_time: '07:35', end_time: '08:00', period_type: 'assembly' },
  { period_number: 3, period_name: 'Lesson 1', start_time: '08:00', end_time: '08:40', period_type: 'lesson' },
  { period_number: 4, period_name: 'Lesson 2', start_time: '08:40', end_time: '09:20', period_type: 'lesson' },
  { period_number: 5, period_name: 'Short Break', start_time: '09:20', end_time: '09:35', period_type: 'break' },
  { period_number: 6, period_name: 'Lesson 3', start_time: '09:35', end_time: '10:15', period_type: 'lesson' },
  { period_number: 7, period_name: 'Lesson 4', start_time: '10:15', end_time: '10:55', period_type: 'lesson' },
  { period_number: 8, period_name: 'Tea Break', start_time: '10:55', end_time: '11:20', period_type: 'break' },
  { period_number: 9, period_name: 'Lesson 5', start_time: '11:20', end_time: '12:00', period_type: 'lesson' },
  { period_number: 10, period_name: 'Lesson 6', start_time: '12:00', end_time: '12:40', period_type: 'lesson' },
  { period_number: 11, period_name: 'Lunch Break', start_time: '12:40', end_time: '13:45', period_type: 'lunch' },
  { period_number: 12, period_name: 'Lesson 7', start_time: '13:45', end_time: '14:25', period_type: 'lesson' },
  { period_number: 13, period_name: 'Lesson 8', start_time: '14:25', end_time: '15:05', period_type: 'lesson' },
  { period_number: 14, period_name: 'Games & Clubs', start_time: '15:10', end_time: '16:10', period_type: 'games' },
  { period_number: 15, period_name: 'Evening Remedial', start_time: '16:15', end_time: '17:15', period_type: 'remedial' },
  { period_number: 16, period_name: 'Night Prep 1', start_time: '19:00', end_time: '20:00', period_type: 'prep' },
  { period_number: 17, period_name: 'Night Prep 2', start_time: '20:00', end_time: '21:00', period_type: 'prep' },
];

export function SetupTab() {
  const ctx = useTimetable();
  const { periods, allPeriodsSorted, fetchAll } = ctx;
  const [editPeriod, setEditPeriod] = useState<any>(null);
  const [newPeriod, setNewPeriod] = useState({
    period_number: 0,
    period_name: '',
    start_time: '',
    end_time: '',
    period_type: 'lesson',
  });
  const [seeding, setSeeding] = useState(false);

  const handleSavePeriod = async (p: any) => {
    const { error } = await supabase
      .from('school_timetable_periods')
      .update({
        period_name: p.period_name,
        start_time: p.start_time,
        end_time: p.end_time,
        period_type: p.period_type,
      })
      .eq('id', p.id);
    if (error) toast.error(error.message);
    else {
      toast.success('Bell slot updated');
      setEditPeriod(null);
      fetchAll();
    }
  };

  const handleAddPeriod = async () => {
    if (!newPeriod.period_name || !newPeriod.start_time || !newPeriod.end_time) {
      toast.error('Fill period name, start time, and end time');
      return;
    }
    const num = periods.length ? Math.max(...periods.map((p) => p.period_number)) + 1 : 1;
    const { error } = await supabase
      .from('school_timetable_periods')
      .insert([{ ...newPeriod, period_number: num }]);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success('Bell period added');
    setNewPeriod({
      period_number: 0,
      period_name: '',
      start_time: '',
      end_time: '',
      period_type: 'lesson',
    });
    fetchAll();
  };

  const handleDeletePeriod = async (id: number) => {
    if (!confirm('Delete this period? Associated timetable entries on this slot will also be removed.'))
      return;
    await supabase.from('school_timetable_entries').delete().eq('period_id', id);
    await supabase.from('school_timetable_periods').delete().eq('id', id);
    toast.success('Deleted');
    fetchAll();
  };

  const seedFullKenyaSchedule = async () => {
    setSeeding(true);
    try {
      const existingNames = new Set(periods.map((p) => p.period_name.toLowerCase()));
      const existingNums = new Set(periods.map((p) => p.period_number));
      const toAdd = KENYA_STANDARD_BELL_SCHEDULE.filter(
        (p) => !existingNames.has(p.period_name.toLowerCase())
      ).map((p) => {
        let n = p.period_number;
        while (existingNums.has(n)) n++;
        existingNums.add(n);
        return { ...p, period_number: n };
      });
      if (toAdd.length === 0) {
        toast('All standard Kenya CBC/8-4-4 + Remedial periods already exist!', { icon: '✓' });
      } else {
        const { error } = await supabase.from('school_timetable_periods').insert(toAdd);
        if (error) throw error;
        toast.success(`Added ${toAdd.length} Kenyan school bell periods (inc. Dawn, Evening & Night Prep)!`);
        await fetchAll();
      }
    } catch (err: any) {
      toast.error(err?.message || 'Seed error');
    } finally {
      setSeeding(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Orb3D icon={<Clock className="w-5 h-5" />} tone="blue" size="md" />
          <div>
            <h1 className="text-xl font-black text-slate-900">
              Kenya Bell Schedule & Period Types Setup
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Supports Regular Lessons, Dawn/Evening Remedials, Night Prep, CBC CSL, Clubs, Breaks & Lunch
            </p>
          </div>
        </div>

        <button
          type="button"
          disabled={seeding}
          onClick={seedFullKenyaSchedule}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-emerald-600 text-white text-xs font-black shadow-md cursor-pointer disabled:opacity-60"
        >
          <Sparkles className="w-4 h-4" />
          {seeding ? 'Applying Preset...' : '1-Click Kenya Full Bell + Remedial Schedule'}
        </button>
      </div>

      <div className="bg-white/95 rounded-3xl border border-slate-200/80 overflow-hidden shadow-sm">
        <table className="w-full text-xs">
          <thead>
            <tr className="bg-slate-900 text-white">
              {['#', 'Period Name', 'Start Time', 'End Time', 'Category / Type', 'Actions'].map((h) => (
                <th key={h} className="px-4 py-3 text-left font-black uppercase">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {allPeriodsSorted.map((p) => {
              const style = PERIOD_TYPE_STYLES[p.period_type] || PERIOD_TYPE_STYLES.lesson;
              return (
                <tr key={p.id} className="border-t border-slate-100 hover:bg-slate-50/80">
                  <td className="px-4 py-3 text-slate-400 font-black">{p.period_number}</td>
                  {editPeriod?.id === p.id ? (
                    <>
                      <td className="px-4 py-2">
                        <input
                          value={editPeriod.period_name}
                          onChange={(e) => setEditPeriod({ ...editPeriod, period_name: e.target.value })}
                          className="w-full px-2.5 py-1.5 border border-blue-300 rounded-xl text-xs font-bold"
                        />
                      </td>
                      <td className="px-4 py-2">
                        <input
                          type="time"
                          value={editPeriod.start_time}
                          onChange={(e) => setEditPeriod({ ...editPeriod, start_time: e.target.value })}
                          className="px-2.5 py-1.5 border border-blue-300 rounded-xl text-xs"
                        />
                      </td>
                      <td className="px-4 py-2">
                        <input
                          type="time"
                          value={editPeriod.end_time}
                          onChange={(e) => setEditPeriod({ ...editPeriod, end_time: e.target.value })}
                          className="px-2.5 py-1.5 border border-blue-300 rounded-xl text-xs"
                        />
                      </td>
                      <td className="px-4 py-2">
                        <select
                          value={editPeriod.period_type}
                          onChange={(e) => setEditPeriod({ ...editPeriod, period_type: e.target.value })}
                          className="px-2.5 py-1.5 border border-blue-300 rounded-xl text-xs font-bold"
                        >
                          <option value="lesson">Regular Lesson</option>
                          <option value="remedial">Remedial Clinic</option>
                          <option value="prep">Night / Supervised Prep</option>
                          <option value="csl">CBC CSL / CLP</option>
                          <option value="break">Tea / Short Break</option>
                          <option value="assembly">Assembly</option>
                          <option value="lunch">Lunch</option>
                          <option value="games">Games & Sports</option>
                          <option value="clubs">Clubs & Societies</option>
                        </select>
                      </td>
                      <td className="px-4 py-2 flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleSavePeriod(editPeriod)}
                          className="px-2.5 py-1.5 bg-emerald-600 text-white rounded-xl cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditPeriod(null)}
                          className="px-2.5 py-1.5 bg-slate-200 rounded-xl cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </>
                  ) : (
                    <>
                      <td className="px-4 py-3 font-black text-slate-900">
                        {style.icon} {p.period_name}
                      </td>
                      <td className="px-4 py-3 font-mono font-bold text-slate-600">
                        {p.start_time?.substring(0, 5)}
                      </td>
                      <td className="px-4 py-3 font-mono font-bold text-slate-600">
                        {p.end_time?.substring(0, 5)}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`px-2.5 py-1 rounded-full text-[10px] font-black ${style.bg} ${style.text}`}
                        >
                          {style.label}
                        </span>
                      </td>
                      <td className="px-4 py-3 flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => setEditPeriod({ ...p })}
                          className="px-2.5 py-1.5 bg-blue-50 text-blue-700 rounded-xl font-bold hover:bg-blue-100 cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeletePeriod(p.id)}
                          className="px-2.5 py-1.5 bg-rose-50 text-rose-600 rounded-xl font-bold hover:bg-rose-100 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>

        <div className="p-5 border-t border-slate-100 bg-slate-50/70">
          <p className="text-[10px] font-black text-slate-500 uppercase mb-2.5">
            Add Custom Bell / Remedial Period
          </p>
          <div className="flex gap-2 items-end flex-wrap">
            <input
              placeholder="Period Name (e.g. Dawn Remedial)"
              value={newPeriod.period_name}
              onChange={(e) => setNewPeriod({ ...newPeriod, period_name: e.target.value })}
              className="px-3 py-2 border border-slate-200 rounded-xl text-xs w-52 font-bold bg-white"
            />
            <input
              type="time"
              value={newPeriod.start_time}
              onChange={(e) => setNewPeriod({ ...newPeriod, start_time: e.target.value })}
              className="px-3 py-2 border border-slate-200 rounded-xl text-xs bg-white"
            />
            <input
              type="time"
              value={newPeriod.end_time}
              onChange={(e) => setNewPeriod({ ...newPeriod, end_time: e.target.value })}
              className="px-3 py-2 border border-slate-200 rounded-xl text-xs bg-white"
            />
            <select
              value={newPeriod.period_type}
              onChange={(e) => setNewPeriod({ ...newPeriod, period_type: e.target.value })}
              className="px-3 py-2 border border-slate-200 rounded-xl text-xs font-bold bg-white"
            >
              <option value="lesson">Regular Lesson</option>
              <option value="remedial">Remedial Clinic</option>
              <option value="prep">Night Prep</option>
              <option value="csl">CBC CSL / CLP</option>
              <option value="break">Break</option>
              <option value="assembly">Assembly</option>
              <option value="lunch">Lunch</option>
              <option value="games">Games</option>
              <option value="clubs">Clubs</option>
            </select>
            <button
              type="button"
              onClick={handleAddPeriod}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-black flex items-center gap-1 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Add Period
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function AvailabilityTab() {
  const ctx = useTimetable();
  const {
    teachers,
    schedulablePeriods,
    activeDays,
    bTerm,
    bYear,
    fetchAll,
    toggleAvailability,
    isAvailable,
    getTeacherName,
  } = ctx;

  const [avlTeacher, setAvlTeacher] = useState(() => (teachers[0]?.id ? String(teachers[0].id) : ''));

  const handleBulkClear = async () => {
    if (!avlTeacher) return;
    await supabase
      .from('school_teacher_availability')
      .delete()
      .eq('teacher_id', Number(avlTeacher))
      .eq('term', bTerm)
      .eq('year', bYear);
    toast.success('Teacher set to 100% Available across all slots');
    fetchAll();
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-black text-slate-900">Teacher Availability & Duty Matrix</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Mark off-periods, BOM/PTA study blocks, or remedial duty constraints — click any cell to toggle
          </p>
        </div>

        <div className="flex items-center gap-2">
          <select
            value={avlTeacher}
            onChange={(e) => setAvlTeacher(e.target.value)}
            className="px-3 py-2 border border-slate-200 bg-white rounded-xl text-xs font-extrabold min-w-[230px]"
          >
            <option value="">— Select Teacher —</option>
            {teachers.map((t) => (
              <option key={t.id} value={t.id}>
                {t.first_name} {t.last_name}
              </option>
            ))}
          </select>

          {avlTeacher && (
            <button
              type="button"
              onClick={handleBulkClear}
              className="px-3.5 py-2 rounded-xl bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-extrabold cursor-pointer"
            >
              Set 100% Free
            </button>
          )}
        </div>
      </div>

      {avlTeacher && (
        <div className="bg-white/95 rounded-3xl border border-slate-200/80 overflow-hidden shadow-sm">
          <div className="p-4 border-b border-slate-100 bg-slate-50/70 flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-black text-sm text-slate-900">
              {getTeacherName(Number(avlTeacher))} — Availability Grid ({bTerm} {bYear})
            </h3>
            <div className="flex items-center gap-4 text-xs font-bold">
              <span className="flex items-center gap-1.5 text-emerald-700">
                <span className="w-4 h-4 rounded bg-emerald-100 border border-emerald-300 inline-block" /> Available
              </span>
              <span className="flex items-center gap-1.5 text-rose-700">
                <span className="w-4 h-4 rounded bg-rose-100 border border-rose-300 inline-block" /> Unavailable
              </span>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr>
                  <th className="bg-slate-900 text-white px-3 py-3 text-left font-black">Period</th>
                  <th className="bg-slate-900 text-white px-2 py-3 text-left font-black">Time</th>
                  {(activeDays.length ? activeDays : [...ALL_DAYS]).map((d) => (
                    <th key={d} className="bg-indigo-900 text-white px-3 py-3 text-center font-black">
                      {d}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {schedulablePeriods.map((p) => (
                  <tr key={p.id}>
                    <td className="bg-slate-50 px-3 py-2.5 font-black border border-slate-200">
                      {p.period_name}
                    </td>
                    <td className="bg-slate-50 px-2 py-2.5 text-[10px] font-mono text-slate-500 border border-slate-200">
                      {p.start_time?.substring(0, 5)}-{p.end_time?.substring(0, 5)}
                    </td>
                    {activeDays.map((day) => {
                      const avail = isAvailable(Number(avlTeacher), day, p.id);
                      return (
                        <td
                          key={day}
                          onClick={() => toggleAvailability(Number(avlTeacher), day, p.id)}
                          className={`border border-slate-200 text-center p-2.5 cursor-pointer transition-colors ${
                            avail ? 'bg-emerald-50 hover:bg-emerald-100' : 'bg-rose-50 hover:bg-rose-100'
                          }`}
                        >
                          {avail ? (
                            <Check className="mx-auto text-emerald-600 w-4 h-4" />
                          ) : (
                            <X className="mx-auto text-rose-600 w-4 h-4" />
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
