'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Calendar,
  Flame,
  Compass,
  Zap,
  Edit3,
  Clock,
  ArrowUpRight,
  BookOpen,
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import {
  LiveBellRadarBar,
  WaveOrbKpiCard,
  MobileLessonCard,
  CurriculumPill,
} from '@/app/dashboard/timetable/MobileUltraPrimitives';
import { detectCurriculumType } from '@/app/dashboard/timetable/timetable-generator';
import { getSubjectColor } from '@/app/dashboard/timetable/timetable-colors';
import type { Period, Entry, Form, Subject, Teacher, Stream } from '@/app/dashboard/timetable/timetable-types';

export default function TimetablePulseWidget() {
  const [periods, setPeriods] = useState<Period[]>([]);
  const [entries, setEntries] = useState<Entry[]>([]);
  const [forms, setForms] = useState<Form[]>([]);
  const [streams, setStreams] = useState<Stream[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [remedialCount, setRemedialCount] = useState<number>(0);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let active = true;
    const loadPulse = async () => {
      try {
        const year = new Date().getFullYear();
        const [pRes, eRes, fRes, sRes, subRes, tRes, remRes] = await Promise.all([
          supabase.from('school_timetable_periods').select('*').order('period_number'),
          supabase.from('school_timetable_entries').select('*').eq('year', year).limit(1500),
          supabase.from('school_forms').select('*').order('form_level'),
          supabase.from('school_streams').select('*').order('stream_name'),
          supabase.from('school_subjects').select('*').order('subject_name'),
          supabase.from('school_teachers').select('id,first_name,last_name,status').eq('status', 'Active'),
          supabase.from('school_remedial_programs').select('id').eq('status', 'active'),
        ]);
        if (!active) return;
        setPeriods((pRes.data as Period[]) || []);
        setEntries((eRes.data as Entry[]) || []);
        setForms((fRes.data as Form[]) || []);
        setStreams((sRes.data as Stream[]) || []);
        setSubjects((subRes.data as Subject[]) || []);
        setTeachers((tRes.data as Teacher[]) || []);
        setRemedialCount((remRes.data || []).length);
      } catch {
        // graceful empty state if tables empty
      } finally {
        if (active) setLoaded(true);
      }
    };
    loadPulse();
    return () => {
      active = false;
    };
  }, []);

  const todayName = useMemo(() => {
    const names = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const n = names[new Date().getDay()];
    return n === 'Sunday' ? 'Monday' : n;
  }, []);

  const periodMap = useMemo(() => {
    const m = new Map<number, Period>();
    periods.forEach((p) => m.set(p.id, p));
    return m;
  }, [periods]);

  const formMap = useMemo(() => {
    const m = new Map<number, Form>();
    forms.forEach((f) => m.set(f.id, f));
    return m;
  }, [forms]);

  const metrics = useMemo(() => {
    let cbc = 0;
    let kc844 = 0;
    let remSlots = 0;
    const todayItems: Entry[] = [];

    entries.forEach((e) => {
      const f = formMap.get(e.form_id);
      if (detectCurriculumType(f) === 'CBC') cbc++;
      else kc844++;

      const p = periodMap.get(e.period_id);
      if (
        e.day_of_week === 'Saturday' ||
        p?.period_type === 'remedial' ||
        p?.period_type === 'prep'
      ) {
        remSlots++;
      }
      if (e.day_of_week === todayName) todayItems.push(e);
    });

    const todayRem = todayItems.filter((e) => {
      const p = periodMap.get(e.period_id);
      return e.day_of_week === 'Saturday' || p?.period_type === 'remedial' || p?.period_type === 'prep';
    }).length;

    return {
      total: entries.length,
      cbc,
      kc844,
      remSlots,
      todayCount: todayItems.length,
      todayRem,
      sampleToday: todayItems.slice(0, 3),
    };
  }, [entries, formMap, periodMap, todayName]);

  const getS = (id: number | null) => subjects.find((s) => s.id === id)?.subject_name || 'Lesson';
  const getCode = (id: number | null) => subjects.find((s) => s.id === id)?.subject_code || '';
  const getT = (id: number | null) => {
    const t = teachers.find((x) => x.id === id);
    return t ? `${t.first_name} ${t.last_name}` : 'Duty Teacher';
  };
  const getC = (fid: number, sid: number) => {
    const f = formMap.get(fid)?.form_name || '';
    const s = streams.find((x) => x.id === sid)?.stream_name || '';
    return `${f} ${s}`.trim();
  };

  return (
    <section
      className="rounded-3xl border border-slate-200/80 p-4 sm:p-5 shadow-sm space-y-4"
      style={{
        background: 'linear-gradient(165deg, #ffffff 0%, #f4f9ff 55%, #edf5fe 100%)',
      }}
    >
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div
            className="w-10 h-10 rounded-2xl flex items-center justify-center text-white shadow-md"
            style={{
              background: 'linear-gradient(135deg, #1d4ed8 0%, #059669 100%)',
            }}
          >
            <Calendar className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-sm sm:text-base font-black text-slate-900">
                Ultra Timetable, Dual CBC/8-4-4 & Remedials Pulse
              </h2>
              <span className="hidden sm:inline-flex px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[9.5px] font-black uppercase">
                Live Engine
              </span>
            </div>
            <p className="text-[11px] text-slate-500 font-medium">
              Real-time campus bell radar, CBC pathways, 8-4-4 KCSE lessons & remedial catch-up slots
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <Link
            href="/dashboard/timetable?tab=remedials"
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-800 text-[11px] font-extrabold transition-colors"
          >
            <Flame className="w-3.5 h-3.5" /> Remedials
          </Link>
          <Link
            href="/dashboard/timetable?tab=cbc"
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-800 text-[11px] font-extrabold transition-colors"
          >
            <Compass className="w-3.5 h-3.5" /> CBC & 8-4-4
          </Link>
          <Link
            href="/dashboard/timetable?tab=editor"
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 text-indigo-800 text-[11px] font-extrabold transition-colors"
          >
            <Edit3 className="w-3.5 h-3.5" /> Editor
          </Link>
          <Link
            href="/dashboard/timetable"
            className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-xl text-white text-[11px] font-black shadow-sm hover:opacity-95 transition-opacity"
            style={{ background: 'linear-gradient(95deg, #1d4ed8, #059669)' }}
          >
            Open Command Hub <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      {/* Live Bell Radar */}
      <LiveBellRadarBar
        periods={periods}
        activeDayName={todayName}
        totalSlotsToday={metrics.todayCount}
        remedialCountToday={metrics.todayRem}
      />

      {/* 4 Mini 3D Orb Metric Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Link href="/dashboard/timetable?tab=master" className="block">
          <WaveOrbKpiCard
            label="Weekly Slots Active"
            value={loaded ? metrics.total : '…'}
            subtext={`${metrics.todayCount} scheduled for ${todayName}`}
            icon={<Clock className="w-5 h-5" />}
            tone="blue"
            waveSeed={1}
          />
        </Link>
        <Link href="/dashboard/timetable?tab=cbc" className="block">
          <WaveOrbKpiCard
            label="CBC Pathway Slots"
            value={loaded ? metrics.cbc : '…'}
            subtext="JSS Grades 7–9 & Senior"
            icon={<Compass className="w-5 h-5" />}
            tone="emerald"
            badge="CBC"
            waveSeed={2}
          />
        </Link>
        <Link href="/dashboard/timetable?tab=class" className="block">
          <WaveOrbKpiCard
            label="8-4-4 KCSE Slots"
            value={loaded ? metrics.kc844 : '…'}
            subtext="Forms 1–4 Secondary Track"
            icon={<BookOpen className="w-5 h-5" />}
            tone="indigo"
            badge="8-4-4"
            waveSeed={3}
          />
        </Link>
        <Link href="/dashboard/timetable?tab=remedials" className="block">
          <WaveOrbKpiCard
            label="Remedials & Clinics"
            value={loaded ? metrics.remSlots : '…'}
            subtext={`${remedialCount} active intervention programs`}
            icon={<Zap className="w-5 h-5" />}
            tone="amber"
            badge="HOT"
            waveSeed={1}
          />
        </Link>
      </div>

      {/* Live Snapshot Cards of Today's Classes */}
      {metrics.sampleToday.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {metrics.sampleToday.map((e, i) => {
            const p = periodMap.get(e.period_id);
            const f = formMap.get(e.form_id);
            const track = detectCurriculumType(f);
            const isRem =
              p?.period_type === 'remedial' || p?.period_type === 'prep' || e.day_of_week === 'Saturday';
            const sc = getSubjectColor(e.subject_id || 0, subjects);
            return (
              <Link key={i} href="/dashboard/timetable" className="block">
                <MobileLessonCard
                  periodNumber={p?.period_number || i + 1}
                  periodName={p?.period_name}
                  startTime={p?.start_time || '08:00'}
                  endTime={p?.end_time || '08:40'}
                  subjectName={getS(e.subject_id)}
                  subjectCode={getCode(e.subject_id)}
                  teacherName={getT(e.teacher_id)}
                  classNameLabel={getC(e.form_id, e.stream_id)}
                  roomName={e.room || undefined}
                  curriculum={isRem ? 'REMEDIAL' : track}
                  isDouble={e.is_double}
                  isRemedial={isRem}
                  accentHex={sc.text}
                  bgHex={sc.bg}
                />
              </Link>
            );
          })}
        </div>
      )}
    </section>
  );
}
