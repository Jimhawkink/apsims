'use client';

import React, { useMemo, useState } from 'react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  PointElement,
  LineElement,
  ArcElement,
  Tooltip,
  Legend,
  Filler,
} from 'chart.js';
import { Bar, Doughnut } from 'react-chartjs-2';
import {
  Calendar,
  Sparkles,
  Flame,
  Users,
  BookOpen,
  ShieldCheck,
  Printer,
  FileSpreadsheet,
  Sliders,
  Compass,
  Clock,
  Layers,
  Award,
  CheckCircle2,
  Building2,
  Send,
} from 'lucide-react';
import { useTimetable } from './TimetableProvider';
import { DAYS, ALL_DAYS, DAY_SHORT, DAY_COLORS, getSubjectColor } from './timetable-colors';
import {
  LiveBellRadarBar,
  WaveOrbKpiCard,
  SquircleActionBtn,
  CurriculumPill,
  TimelineDayPill,
  MobileLessonCard,
  Orb3D,
} from './MobileUltraPrimitives';

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  PointElement,
  LineElement,
  ArcElement,
  Tooltip,
  Legend,
  Filler
);

function findCurrentPeriodId(periods: { id: number; start_time: string; end_time: string }[]): number | null {
  const now = new Date();
  const mins = now.getHours() * 60 + now.getMinutes();
  for (const p of periods) {
    const [sh, sm] = (p.start_time || '').split(':').map(Number);
    const [eh, em] = (p.end_time || '').split(':').map(Number);
    if (Number.isFinite(sh) && Number.isFinite(eh)) {
      const s = sh * 60 + (sm || 0);
      const e = eh * 60 + (em || 0);
      if (mins >= s && mins < e) return p.id;
    }
  }
  return periods[0]?.id ?? null;
}

export default function DashboardTab() {
  const ctx = useTimetable();
  const {
    termEntries,
    termReqs,
    teacherLoads,
    classStats,
    setTab,
    bTerm,
    bYear,
    forms,
    subjects,
    teachers,
    classrooms,
    remedialPrograms,
    schoolDetails,
    lessonPeriods,
    remedialPeriods,
    schedulablePeriods,
    allPeriodsSorted,
    activeDays,
    includeSaturday,
    setIncludeSaturday,
    qualityBreakdown,
    pinnedKeys,
    getSubjectName,
    getSubjectCode,
    getTeacherShort,
    getTeacherName,
    getFormName,
    getStreamName,
    getCurriculumForForm,
    exportMasterExcel,
  } = ctx;

  const todayName = useMemo(() => {
    const idx = new Date().getDay();
    const map = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const nm = map[idx];
    return activeDays.includes(nm) ? nm : 'Monday';
  }, [activeDays]);

  const [selectedDay, setSelectedDay] = useState<string>(todayName);
  const [inspectPeriodId, setInspectPeriodId] = useState<number | null>(() =>
    findCurrentPeriodId(schedulablePeriods)
  );
  const [liveTrackFilter, setLiveTrackFilter] = useState<'ALL' | 'CBC' | '844' | 'REMEDIAL'>('ALL');

  const activePeriodId = inspectPeriodId ?? schedulablePeriods[0]?.id ?? null;
  const periodMap = useMemo(() => {
    const m = new Map<number, (typeof allPeriodsSorted)[number]>();
    allPeriodsSorted.forEach((p) => m.set(p.id, p));
    return m;
  }, [allPeriodsSorted]);

  const totalRequired = useMemo(
    () => termReqs.reduce((s, r) => s + r.lessons_per_week, 0),
    [termReqs]
  );

  const cbcEntries = useMemo(
    () => termEntries.filter((e) => getCurriculumForForm(e.form_id) === 'CBC'),
    [termEntries, getCurriculumForForm]
  );
  const eight44Entries = useMemo(
    () => termEntries.filter((e) => getCurriculumForForm(e.form_id) === '844'),
    [termEntries, getCurriculumForForm]
  );
  const remedialEntries = useMemo(
    () =>
      termEntries.filter((e) => {
        const p = periodMap.get(e.period_id);
        return (
          e.day_of_week === 'Saturday' ||
          p?.period_type === 'remedial' ||
          p?.period_type === 'prep'
        );
      }),
    [termEntries, periodMap]
  );

  const todayEntries = useMemo(
    () => termEntries.filter((e) => e.day_of_week === selectedDay),
    [termEntries, selectedDay]
  );

  const todayRemedialCount = useMemo(
    () =>
      todayEntries.filter((e) => {
        const p = periodMap.get(e.period_id);
        return e.day_of_week === 'Saturday' || p?.period_type === 'remedial' || p?.period_type === 'prep';
      }).length,
    [todayEntries, periodMap]
  );

  const liveInspectLessons = useMemo(() => {
    return todayEntries
      .filter((e) => (!activePeriodId ? true : e.period_id === activePeriodId))
      .filter((e) => {
        if (liveTrackFilter === 'ALL') return true;
        if (liveTrackFilter === 'REMEDIAL') {
          const p = periodMap.get(e.period_id);
          return e.day_of_week === 'Saturday' || p?.period_type === 'remedial' || p?.period_type === 'prep';
        }
        return getCurriculumForForm(e.form_id) === liveTrackFilter;
      });
  }, [todayEntries, activePeriodId, liveTrackFilter, periodMap, getCurriculumForForm]);

  // Weekly Chart Data: CBC vs 8-4-4 vs Remedials across Days
  const weeklyBarData = useMemo(() => {
    const daysToChart = includeSaturday ? [...ALL_DAYS] : [...DAYS];
    return {
      labels: daysToChart.map((d) => DAY_SHORT[d] || d),
      datasets: [
        {
          label: 'CBC (KICD)',
          data: daysToChart.map(
            (d) =>
              cbcEntries.filter((e) => {
                const p = periodMap.get(e.period_id);
                return e.day_of_week === d && p?.period_type !== 'remedial' && p?.period_type !== 'prep';
              }).length
          ),
          backgroundColor: 'rgba(16, 185, 129, 0.85)',
          borderRadius: 6,
        },
        {
          label: '8-4-4 (KCSE)',
          data: daysToChart.map(
            (d) =>
              eight44Entries.filter((e) => {
                const p = periodMap.get(e.period_id);
                return e.day_of_week === d && p?.period_type !== 'remedial' && p?.period_type !== 'prep';
              }).length
          ),
          backgroundColor: 'rgba(59, 130, 246, 0.85)',
          borderRadius: 6,
        },
        {
          label: 'Remedials & Prep',
          data: daysToChart.map(
            (d) => remedialEntries.filter((e) => e.day_of_week === d).length
          ),
          backgroundColor: 'rgba(245, 158, 11, 0.90)',
          borderRadius: 6,
        },
      ],
    };
  }, [includeSaturday, cbcEntries, eight44Entries, remedialEntries, periodMap]);

  const curriculumMixData = useMemo(() => {
    return {
      labels: ['8-4-4 Regular', 'CBC Pathways', 'Remedials & Prep'],
      datasets: [
        {
          data: [
            Math.max(0, eight44Entries.length - remedialEntries.filter((e) => getCurriculumForForm(e.form_id) === '844').length),
            Math.max(0, cbcEntries.length - remedialEntries.filter((e) => getCurriculumForForm(e.form_id) === 'CBC').length),
            remedialEntries.length,
          ],
          backgroundColor: ['#3b82f6', '#10b981', '#f59e0b'],
          borderWidth: 2,
          borderColor: '#ffffff',
        },
      ],
    };
  }, [eight44Entries, cbcEntries, remedialEntries, getCurriculumForForm]);

  // Top subjects distribution
  const topSubjects = useMemo(() => {
    const counts = new Map<number, number>();
    termEntries.forEach((e) => {
      if (e.subject_id) counts.set(e.subject_id, (counts.get(e.subject_id) || 0) + 1);
    });
    return Array.from(counts.entries())
      .map(([id, count]) => ({ id, name: getSubjectName(id) || 'Subject', count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 8);
  }, [termEntries, getSubjectName]);

  const inspectedPeriod = activePeriodId ? periodMap.get(activePeriodId) : null;

  return (
    <div className="space-y-5">
      {/* ── 1. APSIMS CANOPY + LIVE BELL COUNTDOWN RADAR ── */}
      <LiveBellRadarBar
        periods={allPeriodsSorted}
        activeDayName={selectedDay}
        totalSlotsToday={todayEntries.length}
        remedialCountToday={todayRemedialCount}
        onOpenPeriod={(pid) => setInspectPeriodId(pid)}
      />

      {/* ── 2. EXECUTIVE HEADER & MASTER ACTION RIBBON ── */}
      <div className="rounded-3xl bg-white/95 border border-slate-200/80 p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <Orb3D icon={<Calendar className="w-6 h-6" />} tone="blue" size="lg" />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200 text-[10px] font-black uppercase tracking-wider">
                  {schoolDetails?.school_name || 'APSIMS KENYA SCHOOL'}
                  {schoolDetails?.knec_code ? ` · KNEC ${schoolDetails.knec_code}` : ''}
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-black uppercase tracking-wider">
                  Dual CBC + 8-4-4 + Remedials · Solver v3.0
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 text-[10px] font-black uppercase tracking-wider">
                  Quality Score: {qualityBreakdown.overallScore}%
                </span>
              </div>
              <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight mt-1">
                Timetable Intelligence Command Center
              </h1>
              <p className="text-xs text-slate-500 font-medium mt-0.5">
                {bTerm} {bYear} • {forms.length} Forms/Grades • {teachers.length} Teachers • {classrooms.length} Rooms/Labs • {pinnedKeys.size} Pinned Locks
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setIncludeSaturday(!includeSaturday)}
              className={`px-3.5 py-2 rounded-xl text-xs font-extrabold border transition-all cursor-pointer ${
                includeSaturday
                  ? 'bg-teal-600 text-white border-teal-700 shadow-sm'
                  : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
              }`}
            >
              {includeSaturday ? '✓ Saturday Clinics On' : '+ Show Saturday'}
            </button>

            <button
              type="button"
              onClick={exportMasterExcel}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-extrabold bg-emerald-50 text-emerald-800 border border-emerald-300 hover:bg-emerald-100 transition-all cursor-pointer shadow-xs"
            >
              <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
              Export 5-Sheet Excel (.xlsx)
            </button>

            <button
              type="button"
              onClick={() => setTab('generate')}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-extrabold text-white shadow-md hover:shadow-lg transition-all cursor-pointer"
              style={{ background: 'linear-gradient(95deg, #1d4ed8 0%, #059669 100%)' }}
            >
              <Sparkles className="w-4 h-4" />
              Auto-Generate Timetable
            </button>
          </div>
        </div>
      </div>

      {/* ── 3. EIGHT 3D ORB + WAVE KPI CARDS (APSIMS MOBILE STYLE) ── */}
      <div className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-8 gap-3">
        <WaveOrbKpiCard
          label="Quality Index"
          value={`${qualityBreakdown.overallScore}%`}
          subtext={`Clash-free ${qualityBreakdown.clashFreeScore}%`}
          icon={<Award className="w-5 h-5" />}
          tone="blue"
          badge="ASc+"
          progress={qualityBreakdown.overallScore}
          waveSeed={1}
          onClick={() => setTab('verify')}
        />
        <WaveOrbKpiCard
          label="Placed Slots"
          value={termEntries.length}
          subtext={totalRequired > 0 ? `of ${totalRequired} req (${qualityBreakdown.placementRate}%)` : 'Ready to assign'}
          icon={<Layers className="w-5 h-5" />}
          tone="indigo"
          badge={`${qualityBreakdown.placementRate}%`}
          progress={qualityBreakdown.placementRate}
          waveSeed={2}
          onClick={() => setTab('master')}
        />
        <WaveOrbKpiCard
          label="CBC Slots"
          value={cbcEntries.length}
          subtext="JSS & Senior Pathways"
          icon={<Compass className="w-5 h-5" />}
          tone="emerald"
          badge="CBC"
          waveSeed={3}
          onClick={() => setTab('cbc')}
        />
        <WaveOrbKpiCard
          label="8-4-4 Slots"
          value={eight44Entries.length}
          subtext="KCSE Forms 1–4"
          icon={<BookOpen className="w-5 h-5" />}
          tone="cyan"
          badge="8-4-4"
          waveSeed={1}
          onClick={() => setTab('class')}
        />
        <WaveOrbKpiCard
          label="Remedials & Prep"
          value={remedialEntries.length}
          subtext={`${remedialPrograms.length} programs • ${remedialPeriods.length} slots`}
          icon={<Flame className="w-5 h-5" />}
          tone="amber"
          badge="HOT"
          waveSeed={2}
          onClick={() => setTab('remedials')}
        />
        <WaveOrbKpiCard
          label="Active Teachers"
          value={teacherLoads.length}
          subtext={`of ${teachers.length} • ${qualityBreakdown.teacherBalanceScore}% balanced`}
          icon={<Users className="w-5 h-5" />}
          tone="purple"
          waveSeed={3}
          onClick={() => setTab('teacher')}
        />
        <WaveOrbKpiCard
          label="Rooms & Labs"
          value={classrooms.length}
          subtext={`Match rate ${qualityBreakdown.roomMatchScore}%`}
          icon={<Building2 className="w-5 h-5" />}
          tone="teal"
          waveSeed={1}
          onClick={() => setTab('classrooms')}
        />
        <WaveOrbKpiCard
          label="Classes Ready"
          value={classStats.length}
          subtext={`${pinnedKeys.size} locked pins`}
          icon={<CheckCircle2 className="w-5 h-5" />}
          tone="rose"
          waveSeed={2}
          onClick={() => setTab('cards')}
        />
      </div>

      {/* ── 4. SQUIRCLE QUICK ACTION LAUNCHPAD ── */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
        <SquircleActionBtn
          title="Drag & Drop Editor"
          subtitle="Heatmap, swap & pin slots"
          icon={<Sliders className="w-4 h-4" />}
          tone="blue"
          badge="PRO"
          onClick={() => setTab('editor')}
        />
        <SquircleActionBtn
          title="Remedials & Prep"
          subtitle="Dawn, Evening & Sat clinics"
          icon={<Flame className="w-4 h-4" />}
          tone="amber"
          badge="NEW"
          onClick={() => setTab('remedials')}
        />
        <SquircleActionBtn
          title="Dual CBC / 8-4-4"
          subtitle="Pathways & KCSE audits"
          icon={<Compass className="w-4 h-4" />}
          tone="emerald"
          onClick={() => setTab('cbc')}
        />
        <SquircleActionBtn
          title="14-Point Verifier"
          subtitle="Clashes, TSC caps & gaps"
          icon={<ShieldCheck className="w-4 h-4" />}
          tone="purple"
          onClick={() => setTab('verify')}
        />
        <SquircleActionBtn
          title="Print & Distribute"
          subtitle="WhatsApp, SMS & PDFs"
          icon={<Send className="w-4 h-4" />}
          tone="cyan"
          onClick={() => setTab('print')}
        />
      </div>

      {/* ── 5. HAPPENING RIGHT NOW / MOBILE-STYLE LIVE TIMELINE INSPECTOR ── */}
      <div className="rounded-3xl bg-white/95 border border-slate-200/80 p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
          <div>
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-blue-600" />
              <h2 className="text-base font-black text-slate-900">
                Campus Live Period Inspector ({selectedDay})
              </h2>
              {inspectedPeriod && (
                <span className="px-2.5 py-0.5 rounded-full bg-slate-900 text-white text-[10px] font-bold">
                  {inspectedPeriod.period_name} • {inspectedPeriod.start_time.slice(0, 5)}–{inspectedPeriod.end_time.slice(0, 5)}
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Tap any day pill or bell slot below to inspect active classes, CBC pathways & remedial clinics
            </p>
          </div>

          <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl">
            {(['ALL', 'CBC', '844', 'REMEDIAL'] as const).map((trk) => (
              <button
                key={trk}
                type="button"
                onClick={() => setLiveTrackFilter(trk)}
                className={`px-3 py-1 rounded-lg text-[11px] font-extrabold transition-all cursor-pointer ${
                  liveTrackFilter === trk
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                {trk === '844' ? '8-4-4' : trk === 'ALL' ? 'All Tracks' : trk}
              </button>
            ))}
          </div>
        </div>

        {/* APSIMS Mobile Day Pills */}
        <div className="flex items-center gap-2 overflow-x-auto py-3">
          {activeDays.map((d) => {
            const cnt = termEntries.filter((e) => e.day_of_week === d).length;
            return (
              <TimelineDayPill
                key={d}
                day={d}
                shortLabel={DAY_SHORT[d] || d}
                count={cnt}
                active={selectedDay === d}
                isToday={d === todayName}
                colorHex={DAY_COLORS[d] || '#2563eb'}
                onClick={() => setSelectedDay(d)}
              />
            );
          })}
        </div>

        {/* Selectable Period Strip */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-3">
          {schedulablePeriods.map((p) => {
            const isSel = activePeriodId === p.id;
            const isRem = p.period_type === 'remedial' || p.period_type === 'prep';
            const slotCnt = todayEntries.filter((e) => e.period_id === p.id).length;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => setInspectPeriodId(p.id)}
                className={`shrink-0 px-3 py-1.5 rounded-xl border text-left transition-all cursor-pointer ${
                  isSel
                    ? isRem
                      ? 'bg-amber-600 text-white border-amber-700 shadow-sm'
                      : 'bg-blue-600 text-white border-blue-700 shadow-sm'
                    : isRem
                      ? 'bg-amber-50/80 text-amber-900 border-amber-200 hover:bg-amber-100'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                <div className="text-[11px] font-black flex items-center gap-1.5">
                  <span>{p.period_name}</span>
                  <span
                    className={`px-1.5 rounded text-[9px] font-bold ${
                      isSel ? 'bg-white/20 text-white' : 'bg-white text-slate-600'
                    }`}
                  >
                    {slotCnt}
                  </span>
                </div>
                <div className={`text-[9px] font-mono ${isSel ? 'text-white/80' : 'text-slate-400'}`}>
                  {p.start_time.slice(0, 5)}–{p.end_time.slice(0, 5)}
                </div>
              </button>
            );
          })}
        </div>

        {/* Mobile-style Lesson Cards Grid for Active Period */}
        {liveInspectLessons.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 p-8 text-center">
            <p className="text-sm font-bold text-slate-600">
              No lessons scheduled for {selectedDay} {inspectedPeriod ? `during ${inspectedPeriod.period_name}` : ''}
            </p>
            <p className="text-xs text-slate-400 mt-1">
              Use Auto-Generate, Drag & Drop Editor, or Remedials Hub to populate this slot.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3 mt-1">
            {liveInspectLessons.map((e, i) => {
              const p = periodMap.get(e.period_id);
              const isRem = p?.period_type === 'remedial' || p?.period_type === 'prep' || e.day_of_week === 'Saturday';
              const sc = getSubjectColor(e.subject_id || 0, subjects);
              const cTrack = getCurriculumForForm(e.form_id);
              return (
                <MobileLessonCard
                  key={`${e.form_id}_${e.stream_id}_${e.period_id}_${i}`}
                  periodNumber={p?.period_number || 0}
                  periodName={p?.period_name}
                  startTime={p?.start_time || '08:00'}
                  endTime={p?.end_time || '08:40'}
                  subjectName={getSubjectName(e.subject_id) || 'Subject'}
                  subjectCode={getSubjectCode(e.subject_id)}
                  teacherName={getTeacherName(e.teacher_id) || 'Unassigned Teacher'}
                  classNameLabel={`${getFormName(e.form_id)} ${getStreamName(e.stream_id)}`}
                  roomName={e.room || undefined}
                  curriculum={isRem ? (p?.period_type === 'prep' ? 'PREP' : 'REMEDIAL') : cTrack}
                  isDouble={e.is_double}
                  isRemedial={isRem}
                  accentHex={sc.text}
                  bgHex={sc.bg}
                  onClick={() => setTab(isRem ? 'remedials' : 'editor')}
                />
              );
            })}
          </div>
        )}
      </div>

      {/* ── 6. ANALYTICS CHARTS: DUAL CURRICULUM WEEKLY BAR + DOUGHNUT + CLASS PROGRESS ── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 rounded-3xl bg-white/95 border border-slate-200/80 p-5 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h3 className="text-sm font-black text-slate-900">
                Weekly Lesson Density: CBC vs 8-4-4 vs Remedials
              </h3>
              <p className="text-[11px] text-slate-500">
                Balanced distribution across {includeSaturday ? 'Mon–Sat (with Saturday Clinics)' : 'Mon–Fri'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setTab('stats')}
              className="text-xs font-bold text-blue-600 hover:underline cursor-pointer"
            >
              Deep Analytics →
            </button>
          </div>
          <div className="h-64">
            <Bar
              data={weeklyBarData}
              options={{
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                  legend: { position: 'top', labels: { boxWidth: 10, font: { size: 11, weight: 'bold' } } },
                },
                scales: {
                  x: { stacked: true, grid: { display: false } },
                  y: { stacked: true, beginAtZero: true },
                },
              }}
            />
          </div>
        </div>

        <div className="lg:col-span-5 rounded-3xl bg-white/95 border border-slate-200/80 p-5 shadow-sm flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-black text-slate-900">Curriculum & Quality Telemetry</h3>
            <p className="text-[11px] text-slate-500 mb-3">
              Share of scheduled lessons across Kenya school tracks
            </p>
          </div>
          <div className="h-44 flex items-center justify-center">
            <Doughnut
              data={curriculumMixData}
              options={{
                responsive: true,
                maintainAspectRatio: false,
                cutout: '64%',
                plugins: {
                  legend: { position: 'bottom', labels: { boxWidth: 10, font: { size: 11, weight: 'bold' } } },
                },
              }}
            />
          </div>
          <div className="grid grid-cols-3 gap-2 pt-3 border-t border-slate-100 mt-3 text-center">
            <div className="p-2 rounded-xl bg-blue-50/70">
              <div className="text-sm font-black text-blue-800">{qualityBreakdown.spreadScore}%</div>
              <div className="text-[10px] font-bold text-blue-600">Day Spread</div>
            </div>
            <div className="p-2 rounded-xl bg-emerald-50/70">
              <div className="text-sm font-black text-emerald-800">{qualityBreakdown.teacherBalanceScore}%</div>
              <div className="text-[10px] font-bold text-emerald-600">TSC Balance</div>
            </div>
            <div className="p-2 rounded-xl bg-amber-50/70">
              <div className="text-sm font-black text-amber-800">{qualityBreakdown.roomMatchScore}%</div>
              <div className="text-[10px] font-bold text-amber-700">Lab Matching</div>
            </div>
          </div>
        </div>
      </div>

      {/* ── 7. CLASS COMPLETION, TEACHER TSC WORKLOAD & TOP SUBJECTS ── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Class Completion */}
        <div className="rounded-3xl bg-white/95 border border-slate-200/80 p-5 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-black text-slate-900">Class Completion Matrix</h3>
            <button
              type="button"
              onClick={() => setTab('class')}
              className="text-[11px] font-bold text-blue-600 hover:underline cursor-pointer"
            >
              View Grids
            </button>
          </div>
          <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
            {classStats.length === 0 ? (
              <p className="text-xs text-slate-400 py-6 text-center">No class requirements added yet.</p>
            ) : (
              classStats.slice(0, 8).map((c) => {
                const track = getCurriculumForForm(c.formId);
                return (
                  <div key={`${c.formId}_${c.streamId}`} className="p-2.5 rounded-xl bg-slate-50/80 border border-slate-100">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-1.5 font-extrabold text-slate-800">
                        <span>{c.formName} {c.streamName}</span>
                        <CurriculumPill track={track} />
                      </div>
                      <span className="font-mono font-black text-slate-700">
                        {c.filled}/{c.required || c.filled} ({c.pct}%)
                      </span>
                    </div>
                    <div className="h-1.5 w-full bg-slate-200 rounded-full overflow-hidden mt-1.5">
                      <div
                        className="h-full rounded-full transition-all"
                        style={{
                          width: `${Math.min(100, c.pct)}%`,
                          background:
                            track === 'CBC'
                              ? 'linear-gradient(90deg, #10b981, #059669)'
                              : 'linear-gradient(90deg, #3b82f6, #1d4ed8)',
                        }}
                      />
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Teacher TSC Workload */}
        <div className="rounded-3xl bg-white/95 border border-slate-200/80 p-5 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-black text-slate-900">TSC Teacher Workload (Max 27L)</h3>
            <button
              type="button"
              onClick={() => setTab('teacher')}
              className="text-[11px] font-bold text-blue-600 hover:underline cursor-pointer"
            >
              Teacher Timetables
            </button>
          </div>
          <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
            {teacherLoads.length === 0 ? (
              <p className="text-xs text-slate-400 py-6 text-center">No teacher lessons assigned yet.</p>
            ) : (
              teacherLoads.slice(0, 8).map((t) => {
                const over = t.count > 27;
                const pct = Math.min(100, Math.round((t.count / 27) * 100));
                return (
                  <div key={t.id} className="p-2.5 rounded-xl bg-slate-50/80 border border-slate-100">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-slate-800 truncate">{t.name}</span>
                      <span
                        className={`font-black px-2 py-0.5 rounded-full text-[10px] ${
                          over ? 'bg-red-100 text-red-700' : 'bg-blue-100 text-blue-700'
                        }`}
                      >
                        {t.count} / 27L
                      </span>
                    </div>
                    <div className="h-1.5 w-full bg-slate-200 rounded-full overflow-hidden mt-1.5">
                      <div
                        className={`h-full rounded-full ${over ? 'bg-red-500' : 'bg-indigo-600'}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Active Remedials & Top Subjects */}
        <div className="rounded-3xl bg-white/95 border border-slate-200/80 p-5 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-black text-slate-900">Remedial Programs & Top Subjects</h3>
            <button
              type="button"
              onClick={() => setTab('remedials')}
              className="text-[11px] font-bold text-amber-700 hover:underline cursor-pointer"
            >
              Manage Remedials →
            </button>
          </div>
          {remedialPrograms.length > 0 && (
            <div className="space-y-2 mb-3">
              {remedialPrograms.slice(0, 3).map((rp) => (
                <div
                  key={rp.id}
                  className="p-2.5 rounded-xl bg-gradient-to-r from-amber-50 to-orange-50/60 border border-amber-200/70 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-black text-amber-950 truncate">{rp.name}</div>
                    <div className="text-[10px] font-semibold text-amber-800 truncate">
                      {getSubjectName(rp.subject_id) || 'Intervention'} • {rp.schedule || 'Remedial Clinic'}
                    </div>
                  </div>
                  <span className="shrink-0 px-2 py-0.5 rounded-full bg-amber-200/80 text-amber-950 text-[9px] font-black uppercase">
                    {rp.status}
                  </span>
                </div>
              ))}
            </div>
          )}

          <div className="flex flex-wrap gap-1.5">
            {topSubjects.map((s) => {
              const col = getSubjectColor(s.id, subjects);
              return (
                <span
                  key={s.id}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-[11px] font-bold border"
                  style={{ backgroundColor: col.bg, color: col.text, borderColor: col.border }}
                >
                  <span>{s.name}</span>
                  <span className="px-1.5 py-0.2 rounded-full bg-white/75 text-[10px] font-black">
                    {s.count}
                  </span>
                </span>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
