'use client';

import React, { useMemo, useState } from 'react';
import { supabase } from '@/lib/supabase';
import toast from 'react-hot-toast';
import { useTimetable } from './TimetableProvider';
import { ALL_DAYS, DAYS, ROOM_TYPE_COLORS } from './timetable-colors';
import { autoSuggestSubstitute } from './timetable-generator';
import { Plus, Trash2, Save, MapPin, Repeat, Sparkles, CheckCircle2 } from 'lucide-react';
import { Orb3D } from './MobileUltraPrimitives';

export function ClassroomsTab() {
  const ctx = useTimetable();
  const { classrooms, termEntries, schedulablePeriods, activeDays, fetchAll } = ctx;
  const [showAdd, setShowAdd] = useState(false);
  const [newRoom, setNewRoom] = useState<any>({
    room_name: '',
    room_code: '',
    room_type: 'classroom',
    capacity: 40,
    is_active: true,
  });

  const weeklyCap = Math.max(1, schedulablePeriods.length * activeDays.length);

  const handleAdd = async () => {
    if (!newRoom.room_name) {
      toast.error('Enter room name');
      return;
    }
    const { error } = await supabase.from('school_classrooms').insert([newRoom]);
    if (error) toast.error(error.message);
    else {
      toast.success('Room added');
      setShowAdd(false);
      setNewRoom({
        room_name: '',
        room_code: '',
        room_type: 'classroom',
        capacity: 40,
        is_active: true,
      });
      fetchAll();
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Delete this room?')) return;
    await supabase.from('school_classrooms').delete().eq('id', id);
    toast.success('Deleted');
    fetchAll();
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Orb3D icon={<MapPin className="w-5 h-5" />} tone="teal" size="md" />
          <div>
            <h1 className="text-xl font-black text-slate-900">Classrooms, Labs & Special Venues</h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Used automatically by the v3.0 solver to book Science Labs, ICT Labs & Workshops without clashes
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setShowAdd(true)}
          className="px-4 py-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-xl text-xs font-black flex items-center gap-1.5 shadow-md cursor-pointer"
        >
          <Plus className="w-4 h-4" /> Add Room / Lab
        </button>
      </div>

      {showAdd && (
        <div className="bg-white rounded-3xl border border-blue-200 p-5 shadow-lg space-y-4">
          <h4 className="font-black text-sm text-slate-900">Add Physical Room / Laboratory</h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <label className="text-[10px] font-black text-slate-500 uppercase block mb-1">
                Room Name *
              </label>
              <input
                value={newRoom.room_name}
                onChange={(e) => setNewRoom({ ...newRoom, room_name: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs font-bold"
                placeholder="e.g., Chemistry Lab 1"
              />
            </div>
            <div>
              <label className="text-[10px] font-black text-slate-500 uppercase block mb-1">
                Code
              </label>
              <input
                value={newRoom.room_code}
                onChange={(e) => setNewRoom({ ...newRoom, room_code: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs font-bold"
                placeholder="e.g., CLAB1"
              />
            </div>
            <div>
              <label className="text-[10px] font-black text-slate-500 uppercase block mb-1">
                Venue Type
              </label>
              <select
                value={newRoom.room_type}
                onChange={(e) => setNewRoom({ ...newRoom, room_type: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs font-bold"
              >
                <option value="classroom">Classroom</option>
                <option value="lab">Science Lab</option>
                <option value="computer_lab">Computer Lab</option>
                <option value="library">Library</option>
                <option value="gym">Gym / Field</option>
                <option value="hall">Assembly Hall</option>
                <option value="workshop">Workshop</option>
              </select>
            </div>
            <div>
              <label className="text-[10px] font-black text-slate-500 uppercase block mb-1">
                Capacity
              </label>
              <input
                type="number"
                value={newRoom.capacity}
                onChange={(e) => setNewRoom({ ...newRoom, capacity: Number(e.target.value) })}
                className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs font-bold"
              />
            </div>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={handleAdd}
              className="px-5 py-2 bg-blue-600 text-white rounded-xl text-xs font-black flex items-center gap-1.5 cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" /> Save Room
            </button>
            <button
              type="button"
              onClick={() => setShowAdd(false)}
              className="px-5 py-2 bg-slate-100 text-slate-700 rounded-xl text-xs font-bold cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {classrooms.map((room) => {
          const rc = ROOM_TYPE_COLORS[room.room_type] || ROOM_TYPE_COLORS.classroom;
          const bookedCount = termEntries.filter(
            (e) => (e.room || '').trim().toLowerCase() === room.room_name.trim().toLowerCase()
          ).length;
          const utilPct = Math.min(100, Math.round((bookedCount / weeklyCap) * 100));

          return (
            <div
              key={room.id}
              className="bg-white/95 rounded-3xl border border-slate-200/80 p-5 hover:shadow-lg transition-all group"
            >
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-3">
                  <div
                    className={`w-11 h-11 rounded-2xl bg-gradient-to-br ${rc.gradient} flex items-center justify-center text-lg shadow-md`}
                  >
                    {rc.icon}
                  </div>
                  <div>
                    <h4 className="font-black text-sm text-slate-900">{room.room_name}</h4>
                    {room.room_code && (
                      <p className="text-[10px] text-slate-500 font-bold">{room.room_code}</p>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => room.id && handleDelete(room.id)}
                  className="opacity-0 group-hover:opacity-100 text-slate-400 hover:text-rose-600 p-1.5 rounded-lg hover:bg-rose-50 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="flex items-center justify-between gap-2 text-xs mb-2">
                <span
                  className="px-2.5 py-0.5 rounded-full text-[10px] font-black"
                  style={{ backgroundColor: rc.bg, color: rc.text }}
                >
                  {room.room_type}
                </span>
                <span className="text-[11px] text-slate-600 font-bold">
                  👥 {room.capacity} seats · <strong>{bookedCount}L</strong> ({utilPct}%)
                </span>
              </div>
              <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full bg-gradient-to-r ${rc.gradient}`}
                  style={{ width: `${utilPct}%` }}
                />
              </div>
            </div>
          );
        })}
        {classrooms.length === 0 && (
          <div className="col-span-3 text-center py-14 rounded-3xl border border-dashed border-slate-300 bg-white">
            <MapPin className="w-10 h-10 mx-auto mb-2 text-slate-300" />
            <p className="font-bold text-slate-600">No Rooms Defined Yet</p>
            <p className="text-xs text-slate-400 mt-0.5">Click &ldquo;Add Room / Lab&rdquo; above</p>
          </div>
        )}
      </div>
    </div>
  );
}

export function SubstitutionsTab() {
  const ctx = useTimetable();
  const {
    teachers,
    forms,
    streams,
    subjects,
    substitutions,
    termEntries,
    availabilities,
    schedulablePeriods,
    periods,
    fetchAll,
    getTeacherName,
    getFormName,
    getStreamName,
  } = ctx;

  const [showAdd, setShowAdd] = useState(false);
  const [newSub, setNewSub] = useState<any>({
    substitution_date: new Date().toISOString().split('T')[0],
    status: 'pending',
  });

  const dayNameForDate = useMemo(() => {
    const dt = newSub.substitution_date ? new Date(newSub.substitution_date) : new Date();
    return ALL_DAYS[Math.max(0, Math.min(5, dt.getDay() - 1))] || 'Monday';
  }, [newSub.substitution_date]);

  // Smart Substitute Suggestions ranked by free slot, matching subject, and light load
  const suggestions = useMemo(() => {
    if (!newSub.absent_teacher_id || !newSub.period_id) return [];
    const matchedLesson = termEntries.find(
      (e) =>
        e.teacher_id === Number(newSub.absent_teacher_id) &&
        e.day_of_week === dayNameForDate &&
        e.period_id === Number(newSub.period_id)
    );
    return autoSuggestSubstitute(
      termEntries,
      teachers,
      availabilities,
      subjects,
      dayNameForDate,
      Number(newSub.period_id),
      Number(newSub.absent_teacher_id),
      matchedLesson?.subject_id || null
    ).slice(0, 6);
  }, [newSub.absent_teacher_id, newSub.period_id, dayNameForDate, termEntries, teachers, availabilities, subjects]);

  const handleAdd = async () => {
    if (!newSub.absent_teacher_id || !newSub.period_id || !newSub.form_id || !newSub.stream_id) {
      toast.error('Fill all required fields');
      return;
    }
    const payload = {
      ...newSub,
      status: newSub.substitute_teacher_id ? 'assigned' : newSub.status || 'pending',
    };
    const { error } = await supabase.from('school_substitutions').insert([payload]);
    if (error) toast.error(error.message);
    else {
      toast.success('Substitution recorded');
      setShowAdd(false);
      setNewSub({ substitution_date: new Date().toISOString().split('T')[0], status: 'pending' });
      fetchAll();
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Remove?')) return;
    await supabase.from('school_substitutions').delete().eq('id', id);
    toast.success('Removed');
    fetchAll();
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Orb3D icon={<Repeat className="w-5 h-5" />} tone="purple" size="md" />
          <div>
            <h1 className="text-xl font-black text-slate-900">Smart Relief & Substitutions</h1>
            <p className="text-xs text-slate-500 mt-0.5">
              AI ranks free teachers by subject specialty and lightest daily load when an absent teacher is picked
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setShowAdd(true)}
          className="px-4 py-2.5 bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-xl text-xs font-black flex items-center gap-1.5 shadow-md cursor-pointer"
        >
          <Plus className="w-4 h-4" /> New Substitution
        </button>
      </div>

      {showAdd && (
        <div className="bg-white rounded-3xl border border-indigo-200 p-5 shadow-lg space-y-4">
          <h4 className="font-black text-sm text-slate-900">
            Assign Substitute Teacher ({dayNameForDate})
          </h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            <div>
              <label className="text-[10px] font-black text-slate-500 uppercase block mb-1">Date</label>
              <input
                type="date"
                value={newSub.substitution_date}
                onChange={(e) => setNewSub({ ...newSub, substitution_date: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs font-bold"
              />
            </div>
            <div>
              <label className="text-[10px] font-black text-slate-500 uppercase block mb-1">
                Absent Teacher *
              </label>
              <select
                value={newSub.absent_teacher_id || ''}
                onChange={(e) => setNewSub({ ...newSub, absent_teacher_id: Number(e.target.value) })}
                className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs font-bold"
              >
                <option value="">— Select —</option>
                {teachers.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.first_name} {t.last_name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-[10px] font-black text-slate-500 uppercase block mb-1">
                Period *
              </label>
              <select
                value={newSub.period_id || ''}
                onChange={(e) => {
                  const pid = Number(e.target.value);
                  const found = termEntries.find(
                    (x) =>
                      x.teacher_id === Number(newSub.absent_teacher_id) &&
                      x.day_of_week === dayNameForDate &&
                      x.period_id === pid
                  );
                  setNewSub({
                    ...newSub,
                    period_id: pid,
                    form_id: found ? found.form_id : newSub.form_id,
                    stream_id: found ? found.stream_id : newSub.stream_id,
                    subject_id: found ? found.subject_id : newSub.subject_id,
                  });
                }}
                className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs font-bold"
              >
                <option value="">— Select —</option>
                {schedulablePeriods.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.period_name} ({p.start_time.slice(0, 5)})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-[10px] font-black text-slate-500 uppercase block mb-1">Form *</label>
              <select
                value={newSub.form_id || ''}
                onChange={(e) => setNewSub({ ...newSub, form_id: Number(e.target.value) })}
                className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs font-bold"
              >
                <option value="">— Select —</option>
                {forms.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.form_name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-[10px] font-black text-slate-500 uppercase block mb-1">Stream *</label>
              <select
                value={newSub.stream_id || ''}
                onChange={(e) => setNewSub({ ...newSub, stream_id: Number(e.target.value) })}
                className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs font-bold"
              >
                <option value="">— Select —</option>
                {streams.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.stream_name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-[10px] font-black text-slate-500 uppercase block mb-1">
                Substitute Teacher
              </label>
              <select
                value={newSub.substitute_teacher_id || ''}
                onChange={(e) =>
                  setNewSub({ ...newSub, substitute_teacher_id: Number(e.target.value) || null })
                }
                className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs font-bold"
              >
                <option value="">— Pending / Pick below —</option>
                {teachers.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.first_name} {t.last_name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {suggestions.length > 0 && (
            <div className="p-3.5 rounded-2xl bg-indigo-50/70 border border-indigo-200 space-y-2">
              <div className="text-[11px] font-black text-indigo-900 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
                Smart Free Relief Finder ({suggestions.length} free right now):
              </div>
              <div className="flex flex-wrap gap-2">
                {suggestions.map((sg) => {
                  const chosen = newSub.substitute_teacher_id === sg.teacher.id;
                  return (
                    <button
                      key={sg.teacher.id}
                      type="button"
                      onClick={() =>
                        setNewSub({ ...newSub, substitute_teacher_id: sg.teacher.id })
                      }
                      className={`px-3 py-1.5 rounded-xl border text-left text-xs transition-all cursor-pointer ${
                        chosen
                          ? 'bg-indigo-600 text-white border-indigo-700'
                          : 'bg-white text-slate-800 border-indigo-200 hover:bg-indigo-50'
                      }`}
                    >
                      <div className="font-black flex items-center gap-1">
                        {sg.teacher.first_name} {sg.teacher.last_name}
                        {sg.exactSubjMatch && (
                          <CheckCircle2 className="w-3 h-3 text-emerald-500" />
                        )}
                      </div>
                      <div className={`text-[10px] ${chosen ? 'text-indigo-100' : 'text-slate-500'}`}>
                        {sg.reason}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div>
            <label className="text-[10px] font-black text-slate-500 uppercase block mb-1">Reason / Notes</label>
            <input
              value={newSub.reason || ''}
              onChange={(e) => setNewSub({ ...newSub, reason: e.target.value })}
              placeholder="e.g., Official KICD Workshop / Sick Leave"
              className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs font-semibold"
            />
          </div>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={handleAdd}
              className="px-5 py-2 bg-indigo-600 text-white rounded-xl text-xs font-black flex items-center gap-1.5 cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" /> Save Substitution
            </button>
            <button
              type="button"
              onClick={() => setShowAdd(false)}
              className="px-5 py-2 bg-slate-100 text-slate-700 rounded-xl text-xs font-bold cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      <div className="bg-white/95 rounded-3xl border border-slate-200/80 overflow-hidden shadow-sm">
        <table className="w-full text-xs">
          <thead>
            <tr className="bg-slate-900 text-white">
              {['Date', 'Absent Teacher', 'Relief Substitute', 'Period', 'Class', 'Reason', 'Status', ''].map(
                (h) => (
                  <th key={h} className="px-4 py-3 font-black uppercase text-left">
                    {h}
                  </th>
                )
              )}
            </tr>
          </thead>
          <tbody>
            {substitutions.length === 0 ? (
              <tr>
                <td colSpan={8} className="text-center py-12 text-slate-400">
                  No substitutions recorded yet.
                </td>
              </tr>
            ) : (
              substitutions.map((sub) => (
                <tr key={sub.id} className="border-t border-slate-100 hover:bg-slate-50">
                  <td className="px-4 py-3 font-bold text-slate-800">{sub.substitution_date}</td>
                  <td className="px-4 py-3 font-bold text-rose-600">
                    {getTeacherName(sub.absent_teacher_id)}
                  </td>
                  <td className="px-4 py-3 font-bold text-emerald-700">
                    {sub.substitute_teacher_id ? getTeacherName(sub.substitute_teacher_id) : '— Pending —'}
                  </td>
                  <td className="px-4 py-3">{periods.find((p) => p.id === sub.period_id)?.period_name || ''}</td>
                  <td className="px-4 py-3 font-bold">
                    {getFormName(sub.form_id)} {getStreamName(sub.stream_id)}
                  </td>
                  <td className="px-4 py-3 text-slate-500">{sub.reason || '—'}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase ${
                        sub.status === 'assigned'
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {sub.status}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => sub.id && handleDelete(sub.id)}
                      className="text-slate-400 hover:text-rose-600 p-1 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
