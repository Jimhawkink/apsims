// ─── APSIMS ULTRA — Colors, Constants & Utilities ──────────────────
import type { Entry, Period, Subject } from './timetable-types';

export const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'] as const;
export const ALL_DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] as const;
export const DAY_SHORT: Record<string, string> = {
  Monday: 'Mon', Tuesday: 'Tue', Wednesday: 'Wed', Thursday: 'Thu', Friday: 'Fri', Saturday: 'Sat'
};
export const DAY_EMOJI: Record<string, string> = {
  Monday: '🔵', Tuesday: '🟢', Wednesday: '🟡', Thursday: '🟠', Friday: '🔴', Saturday: '🟣'
};
export const DAY_COLORS: Record<string, string> = {
  Monday: '#2563eb',
  Tuesday: '#059669',
  Wednesday: '#d97706',
  Thursday: '#ea580c',
  Friday: '#7c3aed',
  Saturday: '#0d9488',
};

// Premium 24-color palette for subjects — vibrant, accessible, distinct
export const SUBJECT_COLORS = [
  { bg: '#dbeafe', text: '#1e40af', border: '#93c5fd', gradient: 'from-blue-100 to-blue-50' },
  { bg: '#dcfce7', text: '#166534', border: '#86efac', gradient: 'from-green-100 to-green-50' },
  { bg: '#fef3c7', text: '#92400e', border: '#fcd34d', gradient: 'from-amber-100 to-amber-50' },
  { bg: '#fce7f3', text: '#9d174d', border: '#f9a8d4', gradient: 'from-pink-100 to-pink-50' },
  { bg: '#e0e7ff', text: '#3730a3', border: '#a5b4fc', gradient: 'from-indigo-100 to-indigo-50' },
  { bg: '#fed7d7', text: '#9b2c2c', border: '#feb2b2', gradient: 'from-red-100 to-red-50' },
  { bg: '#d1fae5', text: '#065f46', border: '#6ee7b7', gradient: 'from-emerald-100 to-emerald-50' },
  { bg: '#ede9fe', text: '#5b21b6', border: '#c4b5fd', gradient: 'from-violet-100 to-violet-50' },
  { bg: '#ffedd5', text: '#9a3412', border: '#fdba74', gradient: 'from-orange-100 to-orange-50' },
  { bg: '#cffafe', text: '#155e75', border: '#67e8f9', gradient: 'from-cyan-100 to-cyan-50' },
  { bg: '#fef9c3', text: '#854d0e', border: '#fde047', gradient: 'from-yellow-100 to-yellow-50' },
  { bg: '#f3e8ff', text: '#7e22ce', border: '#d8b4fe', gradient: 'from-purple-100 to-purple-50' },
  { bg: '#e0f2fe', text: '#075985', border: '#7dd3fc', gradient: 'from-sky-100 to-sky-50' },
  { bg: '#fce4ec', text: '#880e4f', border: '#f48fb1', gradient: 'from-rose-100 to-rose-50' },
  { bg: '#e8f5e9', text: '#2e7d32', border: '#a5d6a7', gradient: 'from-green-100 to-emerald-50' },
  { bg: '#fff3e0', text: '#e65100', border: '#ffb74d', gradient: 'from-orange-100 to-amber-50' },
  { bg: '#f1f8e9', text: '#558b2f', border: '#aed581', gradient: 'from-lime-100 to-lime-50' },
  { bg: '#e8eaf6', text: '#283593', border: '#9fa8da', gradient: 'from-indigo-100 to-blue-50' },
  { bg: '#fbe9e7', text: '#bf360c', border: '#ffab91', gradient: 'from-orange-100 to-red-50' },
  { bg: '#e1f5fe', text: '#01579b', border: '#81d4fa', gradient: 'from-sky-100 to-blue-50' },
  { bg: '#f9fbe7', text: '#827717', border: '#e6ee9c', gradient: 'from-lime-100 to-yellow-50' },
  { bg: '#ede7f6', text: '#4a148c', border: '#b39ddb', gradient: 'from-purple-100 to-violet-50' },
  { bg: '#e0f7fa', text: '#006064', border: '#80deea', gradient: 'from-cyan-100 to-teal-50' },
  { bg: '#fce4ec', text: '#ad1457', border: '#f48fb1', gradient: 'from-pink-100 to-rose-50' },
];

export function getSubjectColor(subjectId: number, subjects: Subject[]) {
  const idx = subjects.findIndex(s => s.id === subjectId);
  const safeIdx = idx >= 0 ? idx : Math.abs(Number(subjectId) || 0);
  return SUBJECT_COLORS[safeIdx % SUBJECT_COLORS.length] || SUBJECT_COLORS[0];
}

export const ROOM_TYPE_COLORS: Record<string, { bg: string; text: string; icon: string; gradient: string }> = {
  classroom:    { bg: '#dbeafe', text: '#1e40af', icon: '🏫', gradient: 'from-blue-500 to-indigo-600' },
  lab:          { bg: '#dcfce7', text: '#166534', icon: '🔬', gradient: 'from-green-500 to-emerald-600' },
  computer_lab: { bg: '#e0e7ff', text: '#3730a3', icon: '💻', gradient: 'from-indigo-500 to-purple-600' },
  library:      { bg: '#fef3c7', text: '#92400e', icon: '📚', gradient: 'from-amber-500 to-orange-600' },
  gym:          { bg: '#fce7f3', text: '#9d174d', icon: '🏃', gradient: 'from-pink-500 to-rose-600' },
  hall:         { bg: '#ede9fe', text: '#5b21b6', icon: '🎭', gradient: 'from-violet-500 to-purple-600' },
  workshop:     { bg: '#ffedd5', text: '#9a3412', icon: '🔧', gradient: 'from-orange-500 to-red-600' },
  field:        { bg: '#d1fae5', text: '#065f46', icon: '⚽', gradient: 'from-emerald-500 to-green-600' },
};

// Kenya MoE Subject Categories for CBC & 8-4-4
export const SUBJECT_CATEGORIES: Record<string, { label: string; icon: string; color: string }> = {
  core:       { label: 'Core', icon: '📖', color: '#3b82f6' },
  sciences:   { label: 'Sciences', icon: '🔬', color: '#10b981' },
  humanities:  { label: 'Humanities', icon: '🌍', color: '#f59e0b' },
  technical:  { label: 'Technical', icon: '⚙️', color: '#8b5cf6' },
  languages:  { label: 'Languages', icon: '🗣️', color: '#ec4899' },
  arts:       { label: 'Creative Arts', icon: '🎨', color: '#ef4444' },
  pe:         { label: 'PE & Sports', icon: '🏃', color: '#06b6d4' },
  cbc_learning: { label: 'CBC Learning Areas', icon: '📘', color: '#6366f1' },
};

// Period type styling
export const PERIOD_TYPE_STYLES: Record<string, { bg: string; text: string; icon: string; label: string }> = {
  lesson:   { bg: 'bg-blue-50', text: 'text-blue-700', icon: '📖', label: 'Lesson' },
  remedial: { bg: 'bg-amber-50', text: 'text-amber-800', icon: '⚡', label: 'Remedial' },
  prep:     { bg: 'bg-purple-50', text: 'text-purple-700', icon: '🌙', label: 'Night Prep' },
  break:    { bg: 'bg-orange-50', text: 'text-orange-700', icon: '☕', label: 'Break' },
  assembly: { bg: 'bg-sky-50', text: 'text-sky-700', icon: '🎤', label: 'Assembly' },
  games:    { bg: 'bg-emerald-50', text: 'text-emerald-700', icon: '⚽', label: 'Games' },
  lunch:    { bg: 'bg-rose-50', text: 'text-rose-700', icon: '🍽️', label: 'Lunch' },
  csl:      { bg: 'bg-teal-50', text: 'text-teal-700', icon: '🤝', label: 'CSL / CLP' },
  clubs:    { bg: 'bg-indigo-50', text: 'text-indigo-700', icon: '🎯', label: 'Clubs' },
};

export function makePinKey(day: string, periodId: number, formId: number, streamId: number): string {
  return `${day}__${periodId}__${formId}__${streamId}`;
}

export function makeBlockRuleKey(formId: number, streamId: number, subjectId: number): string {
  return `${formId}__${streamId}__${subjectId}`;
}

function parseHHMM(t?: string): number {
  if (!t) return -1;
  const [h, m] = t.slice(0, 5).split(':').map(Number);
  return Number.isFinite(h) && Number.isFinite(m) ? h * 60 + m : -1;
}

/** Sort periods chronologically using start_time (fallback period_number). */
export function sortPeriodsChronologically(periods: Period[]): Period[] {
  return [...periods].sort((a, b) => {
    const am = parseHHMM(a.start_time);
    const bm = parseHHMM(b.start_time);
    if (am >= 0 && bm >= 0 && am !== bm) return am - bm;
    return a.period_number - b.period_number;
  });
}

/** True iff p1 immediately precedes p2 without any Break, Lunch, Assembly or Games in between. */
export function arePeriodsContiguous(p1: Period, p2: Period, allPeriods: Period[]): boolean {
  const chrono = sortPeriodsChronologically(allPeriods);
  const i1 = chrono.findIndex((p) => p.id === p1.id);
  const i2 = chrono.findIndex((p) => p.id === p2.id);
  if (i1 < 0 || i2 !== i1 + 1) return false;
  if (p1.period_type !== p2.period_type) return false;
  const end1 = parseHHMM(p1.end_time);
  const start2 = parseHHMM(p2.start_time);
  if (end1 >= 0 && start2 >= 0 && start2 - end1 > 12) return false;
  return true;
}

/** Returns `count` (1, 2, or 3) contiguous periods starting at `startPeriodId`, or [] if interrupted by a break or end of day. */
export function findContiguousBlockPeriods(
  startPeriodId: number,
  count: number,
  schedPeriods: Period[],
  allPeriods: Period[]
): Period[] {
  const sortedSched = sortPeriodsChronologically(schedPeriods);
  const idx = sortedSched.findIndex((p) => p.id === startPeriodId);
  if (idx < 0 || idx + count > sortedSched.length) return [];
  const block: Period[] = [sortedSched[idx]];
  for (let offset = 1; offset < count; offset++) {
    const prev = block[block.length - 1];
    const next = sortedSched[idx + offset];
    if (!arePeriodsContiguous(prev, next, allPeriods)) return [];
    block.push(next);
  }
  return block;
}

/** Measures contiguous run length (1 = Single, 2 = Double, 3 = Triple) for an entry on that same day & class. */
export function getEntryBlockSpan(
  target: Entry,
  dayClassEntries: Entry[],
  allPeriods: Period[]
): number {
  if (!target.subject_id) return 1;
  const chronoSched = sortPeriodsChronologically(
    allPeriods.filter(
      (p) => p.period_type === 'lesson' || p.period_type === 'remedial' || p.period_type === 'prep'
    )
  );
  const pos = chronoSched.findIndex((p) => p.id === target.period_id);
  if (pos < 0) return target.is_double ? 2 : 1;

  const sameAt = (idx: number) => {
    const per = chronoSched[idx];
    if (!per) return null;
    return dayClassEntries.find(
      (e) =>
        e.day_of_week === target.day_of_week &&
        e.period_id === per.id &&
        e.form_id === target.form_id &&
        e.stream_id === target.stream_id &&
        e.subject_id === target.subject_id
    );
  };

  let left = pos;
  while (
    left > 0 &&
    arePeriodsContiguous(chronoSched[left - 1], chronoSched[left], allPeriods) &&
    sameAt(left - 1)
  ) {
    left--;
  }
  let right = pos;
  while (
    right < chronoSched.length - 1 &&
    arePeriodsContiguous(chronoSched[right], chronoSched[right + 1], allPeriods) &&
    sameAt(right + 1)
  ) {
    right++;
  }
  const run = right - left + 1;
  if (run >= 3) return run;
  if (run === 2 || target.is_double) return Math.max(run, 2);
  return 1;
}
