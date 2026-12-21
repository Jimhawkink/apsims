'use client';

import React, { useMemo, useState } from 'react';
import {
  Zap,
  Sliders,
  Eye,
  AlertTriangle,
  CheckCircle2,
  Cpu,
  ShieldCheck,
  Sparkles,
  Lock,
  Flame,
  Compass,
} from 'lucide-react';
import { useTimetable } from './TimetableProvider';
import { getSubjectColor } from './timetable-colors';
import type { GenSettings, UnplacedCard, Entry, TimetableQualityBreakdown } from './timetable-types';
import {
  APSIMSToggleSwitch,
  CurriculumPill,
  Orb3D,
  WaveOrbKpiCard,
} from './MobileUltraPrimitives';

export default function GenerateTab() {
  const ctx = useTimetable();
  const {
    termReqs,
    termEntries,
    lessonPeriods,
    remedialPeriods,
    subjects,
    forms,
    pinnedKeys,
    qualityBreakdown,
    setTab,
    handleGenerate,
    bTerm,
    bYear,
    getSubjectName,
    getFormName,
    getStreamName,
    getCurriculumForForm,
  } = ctx;

  const [generating, setGenerating] = useState(false);
  const [genProgress, setGenProgress] = useState(0);
  const [progressMsg, setProgressMsg] = useState('');
  const [genResults, setGenResults] = useState<{
    placed: Entry[];
    unplaced: UnplacedCard[];
    swapsMade?: number;
    passWon?: number;
    quality?: TimetableQualityBreakdown;
  } | null>(null);
  const [showSettings, setShowSettings] = useState(true);
  const [settings, setSettings] = useState<GenSettings>({
    maxConsecutiveSameSubject: 1,
    spreadEvenly: true,
    avoidLastPeriod: ['Mathematics', 'Chemistry', 'Physics'],
    maxTeacherLessonsPerDay: 6,
    maxWeeklyTeacherLessons: 27,
    enableRoomTypeMatching: true,
    minimizeTeacherGaps: true,
    lockLunchPeriods: true,
    cbcPathwayMode: true,
    enableSplitClass: false,
    solverPasses: 8,
    preservePinned: true,
    enableRemedialScheduling: false,
    includeSaturdayRemedials: false,
    targetCurriculum: 'ALL',
  });

  const scopedReqs = useMemo(() => {
    const trk = settings.targetCurriculum || 'ALL';
    if (trk === 'ALL') return termReqs;
    return termReqs.filter((r) => getCurriculumForForm(r.form_id) === trk);
  }, [termReqs, settings.targetCurriculum, getCurriculumForForm]);

  const totalLessons = scopedReqs.reduce((s, r) => s + r.lessons_per_week, 0);
  const totalClasses = new Set(scopedReqs.map((r) => `${r.form_id}-${r.stream_id}`)).size;
  const slotsPerClass = lessonPeriods.length * 5;

  const cbcCardCount = termReqs.filter((r) => getCurriculumForForm(r.form_id) === 'CBC').length;
  const kc844CardCount = termReqs.filter((r) => getCurriculumForForm(r.form_id) === '844').length;

  const doGenerate = async () => {
    setGenerating(true);
    setGenProgress(4);
    setProgressMsg('Initializing APSIMS v3.0 Multi-Pass Constraint Solver...');
    setGenResults(null);
    const result = await handleGenerate(settings, (pct, msg) => {
      setGenProgress(pct);
      setProgressMsg(msg);
    });
    if (result) setGenResults(result);
    setGenProgress(100);
    setGenerating(false);
  };

  // Fixed clash scanner using day_of_week & period_id accurately
  const clashesFound = useMemo(() => {
    if (!genResults) return 0;
    const seen = new Set<string>();
    let count = 0;
    genResults.placed.forEach((e) => {
      if (!e.teacher_id) return;
      const k = `${e.teacher_id}__${e.day_of_week}__${e.period_id}`;
      if (seen.has(k)) count++;
      else seen.add(k);
    });
    return count;
  }, [genResults]);

  const qualityShown = genResults?.quality || qualityBreakdown;

  return (
    <div className="space-y-5">
      {/* ── CANOPY AI SOLVER HERO ── */}
      <div
        className="relative overflow-hidden rounded-3xl p-6 text-white shadow-xl"
        style={{
          background: 'linear-gradient(125deg, #0b1e38 0%, #1e3a8a 46%, #047857 100%)',
        }}
      >
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <Orb3D icon={<Cpu className="w-6 h-6" />} tone="cyan" size="lg" />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-full bg-white/15 border border-white/20 text-[10px] font-black uppercase tracking-wider text-emerald-200">
                  APSIMS ENGINE v3.0 · DEFEATING ASc TIMETABLES
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-amber-400/20 border border-amber-300/30 text-[10px] font-black uppercase text-amber-200">
                  {settings.solverPasses || 8}-Pass + Kempe Swap + Remedials
                </span>
              </div>
              <h1 className="text-xl sm:text-2xl font-black tracking-tight mt-1">
                Dual-Curriculum Auto-Generate Engine
              </h1>
              <p className="text-xs text-sky-100/90 mt-0.5">
                {bTerm} {bYear} • {cbcCardCount} CBC Cards · {kc844CardCount} 8-4-4 Cards · {pinnedKeys.size} Pinned Cell Locks
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => setShowSettings((v) => !v)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/12 hover:bg-white/20 border border-white/20 text-xs font-extrabold cursor-pointer transition-all"
            >
              <Sliders className="w-4 h-4" />
              {showSettings ? 'Hide Constraints' : 'Configure Constraints'}
            </button>

            <button
              type="button"
              disabled={generating || scopedReqs.length === 0 || lessonPeriods.length === 0}
              onClick={doGenerate}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-white text-slate-900 hover:bg-emerald-50 text-xs font-black shadow-lg hover:-translate-y-0.5 transition-all disabled:opacity-50 cursor-pointer"
            >
              {generating ? (
                <>
                  <span className="w-4 h-4 border-2 border-blue-200 border-t-blue-700 rounded-full animate-spin" />
                  Optimizing ({genProgress}%)...
                </>
              ) : (
                <>
                  <Zap className="w-4 h-4 text-blue-600" />
                  Run {settings.solverPasses || 8}-Pass Solver Now
                </>
              )}
            </button>
          </div>
        </div>

        {/* Scope Selector & Metrics Strip */}
        <div className="relative z-10 grid grid-cols-2 sm:grid-cols-5 gap-3 mt-5">
          <div className="rounded-2xl bg-white/10 border border-white/15 p-3">
            <div className="text-[10px] font-bold uppercase text-sky-200">Target Track</div>
            <div className="flex gap-1 mt-1.5">
              {(['ALL', 'CBC', '844'] as const).map((trk) => (
                <button
                  key={trk}
                  type="button"
                  onClick={() => setSettings((s) => ({ ...s, targetCurriculum: trk }))}
                  className={`flex-1 py-1 rounded-lg text-[10px] font-black transition-all cursor-pointer ${
                    (settings.targetCurriculum || 'ALL') === trk
                      ? 'bg-white text-slate-900'
                      : 'bg-white/10 text-white hover:bg-white/20'
                  }`}
                >
                  {trk === '844' ? '8-4-4' : trk}
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-2xl bg-white/10 border border-white/15 p-3 text-center">
            <div className="text-xl font-black">{scopedReqs.length}</div>
            <div className="text-[10px] font-bold uppercase text-sky-200">Active Subject Cards</div>
          </div>
          <div className="rounded-2xl bg-white/10 border border-white/15 p-3 text-center">
            <div className="text-xl font-black">{totalLessons}</div>
            <div className="text-[10px] font-bold uppercase text-sky-200">Lessons to Place</div>
          </div>
          <div className="rounded-2xl bg-white/10 border border-white/15 p-3 text-center">
            <div className="text-xl font-black">{totalClasses}</div>
            <div className="text-[10px] font-bold uppercase text-sky-200">Classes / Streams</div>
          </div>
          <div className="rounded-2xl bg-white/10 border border-white/15 p-3 text-center">
            <div className="text-xl font-black">
              {slotsPerClass} <span className="text-xs font-bold text-amber-200">+{remedialPeriods.length * 6}R</span>
            </div>
            <div className="text-[10px] font-bold uppercase text-sky-200">Regular + Rem Capacity</div>
          </div>
        </div>

        {/* Live Progress Bar */}
        {generating && (
          <div className="relative z-10 mt-4 rounded-2xl bg-slate-950/35 p-3 border border-white/15">
            <div className="flex items-center justify-between text-xs font-bold mb-1.5">
              <span>{progressMsg || 'Optimizing schedule...'}</span>
              <span className="font-mono">{genProgress}%</span>
            </div>
            <div className="h-2.5 w-full rounded-full bg-white/15 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-emerald-300 via-cyan-300 to-white transition-all duration-300"
                style={{ width: `${genProgress}%` }}
              />
            </div>
          </div>
        )}
      </div>

      {/* Missing setup warning */}
      {(scopedReqs.length === 0 || lessonPeriods.length === 0) && (
        <div className="rounded-2xl bg-amber-50 border border-amber-200 p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0" />
            <div className="text-xs text-amber-950">
              <span className="font-black">Setup Required:</span>{' '}
              {lessonPeriods.length === 0
                ? 'Configure school bell periods in Setup first.'
                : 'Add or Auto-Fill Subject Cards before running the solver.'}
            </div>
          </div>
          <button
            type="button"
            onClick={() => setTab(lessonPeriods.length === 0 ? 'setup' : 'cards')}
            className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-black cursor-pointer"
          >
            Open {lessonPeriods.length === 0 ? 'Bell Setup' : 'Lesson Cards'} →
          </button>
        </div>
      )}

      {/* ── CONSTRAINTS STUDIO ── */}
      {showSettings && (
        <div className="rounded-3xl bg-white/95 border border-slate-200/80 p-5 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-black text-slate-900">
                Solver Constraint Rules & Kenyan MoE Policy Controls
              </h2>
              <p className="text-[11px] text-slate-500">
                Fine-tune TSC weekly caps, double science lab blocks, CBC KICD rules, pinned locks, and remedial overflow
              </p>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-700 text-[10px] font-black">
              {pinnedKeys.size} Pinned Slots Active
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            <APSIMSToggleSwitch
              checked={settings.preservePinned !== false}
              onChange={(v) => setSettings((s) => ({ ...s, preservePinned: v }))}
              label={`Preserve Pinned Locks (${pinnedKeys.size})`}
              description="Keep locked cells intact when regenerating or re-optimizing"
              tone="blue"
            />
            <APSIMSToggleSwitch
              checked={settings.spreadEvenly}
              onChange={(v) => setSettings((s) => ({ ...s, spreadEvenly: v }))}
              label="Spread Subjects Across Week"
              description="Distribute Mathematics, English & sciences evenly Mon–Fri"
              tone="emerald"
            />
            <APSIMSToggleSwitch
              checked={settings.enableRoomTypeMatching}
              onChange={(v) => setSettings((s) => ({ ...s, enableRoomTypeMatching: v }))}
              label="Auto-Match Labs & Computer Rooms"
              description="Book Science Labs for Bio/Chem/Phy & ICT Labs for Computer"
              tone="blue"
            />
            <APSIMSToggleSwitch
              checked={settings.minimizeTeacherGaps}
              onChange={(v) => setSettings((s) => ({ ...s, minimizeTeacherGaps: v }))}
              label="Minimize Teacher Free-Period Gaps"
              description="Compact each teacher's daily lessons together like ASc Pro"
              tone="purple"
            />
            <APSIMSToggleSwitch
              checked={settings.cbcPathwayMode}
              onChange={(v) => setSettings((s) => ({ ...s, cbcPathwayMode: v }))}
              label="CBC KICD & Senior Pathway Rules"
              description="CSL Fri afternoon, PE Mon/Thu, morning STEM concentration"
              tone="emerald"
            />
            <APSIMSToggleSwitch
              checked={Boolean(settings.enableRemedialScheduling)}
              onChange={(v) => setSettings((s) => ({ ...s, enableRemedialScheduling: v }))}
              label="Remedial Overflow Scheduling"
              description="Place any unplaced tight slots into Dawn/Evening/Prep bells"
              tone="amber"
            />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-slate-100">
            <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200/70">
              <label className="text-[10px] font-black uppercase text-slate-500">
                Multi-Pass Search Depth
              </label>
              <select
                value={settings.solverPasses || 8}
                onChange={(e) => setSettings((s) => ({ ...s, solverPasses: Number(e.target.value) }))}
                className="mt-1 w-full px-2.5 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-extrabold"
              >
                <option value={3}>3 Passes (Fast)</option>
                <option value={6}>6 Passes (Balanced)</option>
                <option value={8}>8 Passes (Pro Recommended)</option>
                <option value={12}>12 Passes (Maximum Quality)</option>
              </select>
            </div>

            <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200/70">
              <label className="text-[10px] font-black uppercase text-slate-500">
                Max Teacher / Week (TSC)
              </label>
              <input
                type="number"
                min={10}
                max={45}
                value={settings.maxWeeklyTeacherLessons}
                onChange={(e) =>
                  setSettings((s) => ({ ...s, maxWeeklyTeacherLessons: Number(e.target.value) || 27 }))
                }
                className="mt-1 w-full px-2.5 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-extrabold"
              />
            </div>

            <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200/70">
              <label className="text-[10px] font-black uppercase text-slate-500">
                Max Teacher / Day
              </label>
              <input
                type="number"
                min={3}
                max={10}
                value={settings.maxTeacherLessonsPerDay}
                onChange={(e) =>
                  setSettings((s) => ({ ...s, maxTeacherLessonsPerDay: Number(e.target.value) || 6 }))
                }
                className="mt-1 w-full px-2.5 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-extrabold"
              />
            </div>

            <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200/70">
              <label className="text-[10px] font-black uppercase text-slate-500">
                Saturday Clinics
              </label>
              <button
                type="button"
                onClick={() =>
                  setSettings((s) => ({
                    ...s,
                    includeSaturdayRemedials: !s.includeSaturdayRemedials,
                  }))
                }
                className={`mt-1 w-full px-2.5 py-1.5 rounded-xl border text-xs font-extrabold cursor-pointer ${
                  settings.includeSaturdayRemedials
                    ? 'bg-teal-600 text-white border-teal-700'
                    : 'bg-white text-slate-700 border-slate-200'
                }`}
              >
                {settings.includeSaturdayRemedials ? '✓ Saturday Enabled' : 'Mon–Fri Only'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── SOLVER QUALITY SCORECARD & RESULTS ── */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        <WaveOrbKpiCard
          label="Overall Quality"
          value={`${qualityShown.overallScore}%`}
          subtext={genResults?.passWon ? `Won on Pass #${genResults.passWon}` : 'Live term score'}
          icon={<Sparkles className="w-5 h-5" />}
          tone="blue"
          progress={qualityShown.overallScore}
          waveSeed={1}
        />
        <WaveOrbKpiCard
          label="Placement Rate"
          value={`${qualityShown.placementRate}%`}
          subtext={`${genResults ? genResults.placed.length : termEntries.length} total slots`}
          icon={<CheckCircle2 className="w-5 h-5" />}
          tone="emerald"
          progress={qualityShown.placementRate}
          waveSeed={2}
        />
        <WaveOrbKpiCard
          label="Clash-Free Health"
          value={`${qualityShown.clashFreeScore}%`}
          subtext={genResults ? `${clashesFound} clashes found` : 'Zero overlapping slots'}
          icon={<ShieldCheck className="w-5 h-5" />}
          tone="purple"
          waveSeed={3}
        />
        <WaveOrbKpiCard
          label="Kempe Swaps"
          value={genResults?.swapsMade ?? 0}
          subtext="Backtrack conflict resolves"
          icon={<Lock className="w-5 h-5" />}
          tone="indigo"
          waveSeed={1}
        />
        <WaveOrbKpiCard
          label="Remedial Slots"
          value={qualityShown.remedialCoverageCount}
          subtext={`${qualityShown.cbcCount} CBC · ${qualityShown.eight44Count} 8-4-4`}
          icon={<Flame className="w-5 h-5" />}
          tone="amber"
          waveSeed={2}
        />
      </div>

      {/* Results Banner & Unplaced List */}
      {genResults && (
        <div className="rounded-3xl bg-white/95 border border-slate-200/80 p-5 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-black text-slate-900">
                Generation Summary — {genResults.placed.length} Lessons Placed
              </h3>
              <p className="text-xs text-slate-500">
                {genResults.unplaced.length === 0
                  ? 'All lesson cards placed cleanly! Open Class View, Master View, or Drag-Drop Editor to inspect.'
                  : `${genResults.unplaced.reduce((a, u) => a + u.remaining, 0)} tight card(s) could not fit without violating hard constraints — place via Drag-Drop Editor or enable Remedial Overflow.`}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setTab('editor')}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-extrabold cursor-pointer"
              >
                <Eye className="w-3.5 h-3.5" />
                Open Drag-Drop Editor
              </button>
              <button
                type="button"
                onClick={() => setTab('verify')}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-extrabold cursor-pointer"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                Run 14-Point Verifier
              </button>
            </div>
          </div>

          {genResults.unplaced.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {genResults.unplaced.map((u, idx) => {
                const col = getSubjectColor(u.req.subject_id, subjects);
                return (
                  <div
                    key={idx}
                    className="p-3 rounded-2xl border border-amber-200 bg-amber-50/70 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-black truncate" style={{ color: col.text }}>
                          {getSubjectName(u.req.subject_id)}
                        </span>
                        <CurriculumPill track={getCurriculumForForm(u.req.form_id)} />
                      </div>
                      <div className="text-[11px] font-bold text-slate-700">
                        {getFormName(u.req.form_id)} {getStreamName(u.req.stream_id)} · {u.remaining} missing
                      </div>
                      <div className="text-[10px] text-amber-800 truncate">{u.reason}</div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
