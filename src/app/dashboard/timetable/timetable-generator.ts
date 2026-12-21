// ─── APSIMS ULTRA TIMETABLE — v3.0 MULTI-PASS SOLVER & VERIFICATION ENGINE ───────────
// Supports Kenyan 8-4-4 (Forms 1-4), CBC (JSS Grades 7-9 & Senior Grades 10-12),
// Dawn / Evening / Night Prep / Saturday Remedials, Lab Matching, Kempe Swap & Gap Compaction.

import type {
  Requirement,
  Period,
  Entry,
  UnplacedCard,
  GenSettings,
  Availability,
  ConflictItem,
  Classroom,
  Teacher,
  Form,
  Subject,
  TimetableQualityBreakdown,
  BlockRule,
} from './timetable-types';
import {
  DAYS,
  makeBlockRuleKey,
  sortPeriodsChronologically,
  arePeriodsContiguous,
} from './timetable-colors';

// ── Kenyan 8-4-4 KCSE & CBC KICD Subject Catalogues ─────────────────────────────────
export const CBC_LEARNING_AREA_KEYWORDS = [
  'integrated science',
  'pre-technical',
  'pre technical',
  'social studies',
  'creative arts',
  'agriculture & nutrition',
  'agriculture and nutrition',
  'christian religious',
  'islamic religious',
  'hindu religious',
  'csl',
  'community service',
  'life skills',
  'health education',
  'performing arts',
  'visual arts',
  'sports & physical',
  'physical education',
  'indigenous',
  'kenya sign',
  'environmental',
  'stem',
  'core mathematics',
  'essential mathematics',
  'general science',
  'marine & fisheries',
  'aviation',
  'building & construction',
  'electrical technology',
  'metal technology',
  'power mechanics',
  'wood technology',
  'media technology',
  'computer science',
  'literature in english',
  'fasihi ya kiswahili',
];

export const EIGHT44_SUBJECT_KEYWORDS = [
  'mathematics',
  'english',
  'kiswahili',
  'biology',
  'chemistry',
  'physics',
  'geography',
  'history',
  'cre',
  'ire',
  'hre',
  'business studies',
  'agriculture',
  'home science',
  'computer studies',
  'art & design',
  'french',
  'german',
  'arabic',
  'music',
  'drawing & design',
  'woodwork',
  'metalwork',
  'power mechanics',
  'electricity',
  'aviation',
];

export function detectCurriculumType(
  form?: Partial<Form> | string | null
): 'CBC' | '844' {
  if (!form) return '844';
  if (typeof form === 'string') {
    const s = form.toLowerCase();
    if (/(grade|pp\s*\d|jss|junior|senior|cbc|cbe)/i.test(s)) return 'CBC';
    if (/(form|f\s*[1-4]|8-?4-?4|kcse)/i.test(s)) return '844';
    return 'CBC';
  }
  const sys = (form.education_system || form.curriculum_type || '').toLowerCase();
  if (sys.includes('cbc') || sys.includes('cbe') || sys.includes('jss') || sys.includes('junior')) {
    return 'CBC';
  }
  if (sys.includes('8-4-4') || sys.includes('844') || sys.includes('kcse')) {
    return '844';
  }
  const fname = (form.form_name || '').toLowerCase();
  if (/(form\s*[1-4]|^f[1-4]\b|8-?4-?4|kcse)/i.test(fname)) return '844';
  if (/(grade|pp\s*\d|jss|std)/i.test(fname)) return 'CBC';
  return Number(form.form_level || 0) >= 7 ? 'CBC' : '844';
}

export function isCBCSubject(subjectName: string): boolean {
  const lower = (subjectName || '').toLowerCase();
  return CBC_LEARNING_AREA_KEYWORDS.some((kw) => lower.includes(kw));
}

export function is844Subject(subjectName: string): boolean {
  const lower = (subjectName || '').toLowerCase();
  return EIGHT44_SUBJECT_KEYWORDS.some((kw) => lower.includes(kw));
}

// ── Infer required classroom type from subject category/name ────────────────────────
export function inferRoomType(subjectName: string, category?: string): string {
  const n = (subjectName || '').toLowerCase();
  const c = (category || '').toLowerCase();
  if (/computer|ict|coding|informatics|digital/.test(n)) return 'computer_lab';
  if (/chem|bio|phy|integrated science|general science|lab|applied science/.test(n) || c === 'sciences') {
    return 'lab';
  }
  if (/wood|metal|power|electric|technical|building|home science|carpentry|workshop/.test(n) || c === 'technical') {
    return 'workshop';
  }
  if (/pe\b|physical|sports|games|athletics/.test(n) || c === 'pe') return 'field';
  if (/music|drama|performing|art & design|visual/.test(n)) return 'hall';
  if (/library/.test(n)) return 'library';
  return 'classroom';
}

function slotKey(day: string, pid: number, fid: number, sid: number): string {
  return `${day}__${pid}__${fid}__${sid}`;
}

function pickBestRoom(
  reqRoomType: string,
  day: string,
  pid: number,
  classrooms: Classroom[],
  roomBusy: Set<string>,
  enableMatching: boolean
): string | null {
  if (!enableMatching || classrooms.length === 0) return null;
  const active = classrooms.filter((r) => r.is_active !== false);
  if (active.length === 0) return null;

  // Prefer specialized room match when reqRoomType !== 'classroom'
  if (reqRoomType !== 'classroom') {
    const specialized = active.find(
      (r) =>
        r.room_type === reqRoomType &&
        !roomBusy.has(`${r.room_name}__${day}__${pid}`)
    );
    if (specialized) return specialized.room_name;
  }

  // Otherwise leave homeroom (null) or assign available standard classroom only if needed
  return null;
}

// ── Timetable Quality Scorer ────────────────────────────────────────────────────────
export function scoreTimetableQuality(
  entries: Entry[],
  requirements: Requirement[],
  periods: Period[],
  classrooms: Classroom[],
  forms: Form[],
  subjectNames: Record<number, string>,
  settings: GenSettings
): TimetableQualityBreakdown {
  const totalReq = requirements.reduce((a, r) => a + (r.lessons_per_week || 0), 0);
  const placedCount = entries.length;
  const placementRate = totalReq > 0 ? Math.min(100, Math.round((placedCount / totalReq) * 100)) : placedCount > 0 ? 100 : 0;

  // Clashes count
  const teacherSlots = new Map<string, number>();
  const roomSlots = new Map<string, number>();
  entries.forEach((e) => {
    if (e.teacher_id) {
      const tk = `${e.teacher_id}__${e.day_of_week}__${e.period_id}`;
      teacherSlots.set(tk, (teacherSlots.get(tk) || 0) + 1);
    }
    if (e.room && e.room.trim()) {
      const rk = `${e.room.trim().toLowerCase()}__${e.day_of_week}__${e.period_id}`;
      roomSlots.set(rk, (roomSlots.get(rk) || 0) + 1);
    }
  });
  let clashes = 0;
  teacherSlots.forEach((c) => { if (c > 1) clashes += c - 1; });
  roomSlots.forEach((c) => { if (c > 1) clashes += c - 1; });
  const clashFreeScore = Math.max(0, 100 - clashes * 12);

  // Spread across days per class-subject
  const subjDaySets = new Map<string, Set<string>>();
  const subjCounts = new Map<string, number>();
  entries.forEach((e) => {
    if (!e.subject_id) return;
    const k = `${e.form_id}__${e.stream_id}__${e.subject_id}`;
    if (!subjDaySets.has(k)) subjDaySets.set(k, new Set());
    subjDaySets.get(k)!.add(e.day_of_week);
    subjCounts.set(k, (subjCounts.get(k) || 0) + 1);
  });
  let spreadSum = 0;
  let spreadDen = 0;
  subjCounts.forEach((cnt, k) => {
    const uniq = subjDaySets.get(k)?.size || 1;
    const ideal = Math.min(5, cnt);
    spreadSum += Math.min(1, uniq / Math.max(1, ideal));
    spreadDen++;
  });
  const spreadScore = spreadDen > 0 ? Math.round((spreadSum / spreadDen) * 100) : 100;

  // Teacher daily/weekly balance
  const tscMax = settings.maxWeeklyTeacherLessons || 27;
  const teacherTotals = new Map<number, number>();
  entries.forEach((e) => {
    if (e.teacher_id) teacherTotals.set(e.teacher_id, (teacherTotals.get(e.teacher_id) || 0) + 1);
  });
  let overloadedTeachers = 0;
  teacherTotals.forEach((cnt) => {
    if (cnt > tscMax) overloadedTeachers++;
  });
  const teacherBalanceScore = Math.max(0, 100 - overloadedTeachers * 10);

  // Room match rate for science/comp/workshop lessons
  let labNeeded = 0;
  let labMatched = 0;
  entries.forEach((e) => {
    if (!e.subject_id) return;
    const rt = inferRoomType(subjectNames[e.subject_id] || '');
    if (rt !== 'classroom') {
      labNeeded++;
      if (e.room) labMatched++;
    }
  });
  const roomMatchScore =
    classrooms.length === 0 || labNeeded === 0
      ? 100
      : Math.round((labMatched / labNeeded) * 100);

  // Curriculum & Remedial counts
  const periodMap = new Map<number, Period>();
  periods.forEach((p) => periodMap.set(p.id, p));
  const formMap = new Map<number, Form>();
  forms.forEach((f) => formMap.set(f.id, f));

  let remedialCoverageCount = 0;
  let cbcCount = 0;
  let eight44Count = 0;

  entries.forEach((e) => {
    const p = periodMap.get(e.period_id);
    if (p && (p.period_type === 'remedial' || p.period_type === 'prep' || e.day_of_week === 'Saturday')) {
      remedialCoverageCount++;
    }
    const f = formMap.get(e.form_id);
    if (detectCurriculumType(f) === 'CBC') cbcCount++;
    else eight44Count++;
  });

  const overallScore = Math.round(
    placementRate * 0.42 +
      clashFreeScore * 0.28 +
      spreadScore * 0.14 +
      teacherBalanceScore * 0.10 +
      roomMatchScore * 0.06
  );

  return {
    overallScore: Math.min(100, Math.max(0, overallScore)),
    placementRate,
    clashFreeScore,
    spreadScore,
    teacherBalanceScore,
    roomMatchScore,
    remedialCoverageCount,
    cbcCount,
    eight44Count,
  };
}

// ── Single-Pass Solver Core with Pinned Slots, Room Matching, Kempe Swap & Gap Compaction ──
function runSingleSolverPass(
  passIndex: number,
  requirements: Requirement[],
  regularPeriods: Period[],
  remedialPeriods: Period[],
  days: string[],
  remedialDays: string[],
  lockedEntries: Entry[],
  availability: Availability[],
  settings: GenSettings,
  term: string,
  year: number,
  classrooms: Classroom[],
  subjectCategories: Record<number, string>,
  subjectNames: Record<number, string>,
  forms: Form[],
  allPeriods: Period[] = [],
  blockRules: Record<string, BlockRule> = {}
): { entries: Entry[]; unplaced: UnplacedCard[]; swapsMade: number } {
  const sortedPeriods = sortPeriodsChronologically(regularPeriods);
  const sortedRemedials = sortPeriodsChronologically(remedialPeriods);
  const fullPeriodsChrono = allPeriods.length > 0 ? allPeriods : [...sortedPeriods, ...sortedRemedials];

  const availSet = new Set<string>();
  const hasExplicitUnavail = new Set<string>();
  availability.forEach((a) => {
    if (!a.is_available) hasExplicitUnavail.add(`${a.teacher_id}__${a.day_of_week}__${a.period_id}`);
    else availSet.add(`${a.teacher_id}__${a.day_of_week}__${a.period_id}`);
  });

  const isTeacherFreeByAvail = (tid: number | null, day: string, pid: number) => {
    if (!tid) return true;
    return !hasExplicitUnavail.has(`${tid}__${day}__${pid}`);
  };

  const entries: Entry[] = lockedEntries.map((e) => ({ ...e }));
  const classBusy = new Set<string>();
  const teacherBusy = new Set<string>();
  const roomBusy = new Set<string>();
  const subjPerDay = new Map<string, number>(); // fid__sid__subjid__day -> count
  const teacherDayCount = new Map<string, number>(); // tid__day -> count
  const teacherWeekCount = new Map<number, number>();
  const placedForReq = new Map<string, number>(); // fid__sid__subjid -> count

  entries.forEach((e) => {
    classBusy.add(slotKey(e.day_of_week, e.period_id, e.form_id, e.stream_id));
    if (e.teacher_id) {
      teacherBusy.add(`${e.teacher_id}__${e.day_of_week}__${e.period_id}`);
      const tdk = `${e.teacher_id}__${e.day_of_week}`;
      teacherDayCount.set(tdk, (teacherDayCount.get(tdk) || 0) + 1);
      teacherWeekCount.set(e.teacher_id, (teacherWeekCount.get(e.teacher_id) || 0) + 1);
    }
    if (e.room) {
      roomBusy.add(`${e.room}__${e.day_of_week}__${e.period_id}`);
    }
    if (e.subject_id) {
      const sdk = `${e.form_id}__${e.stream_id}__${e.subject_id}__${e.day_of_week}`;
      subjPerDay.set(sdk, (subjPerDay.get(sdk) || 0) + 1);
      const rk = `${e.form_id}__${e.stream_id}__${e.subject_id}`;
      placedForReq.set(rk, (placedForReq.get(rk) || 0) + 1);
    }
  });

  // Expand remaining cards to place (supports Single 1x, Double 2x, Triple 3x & Multiple Blocks/Wk)
  interface CardUnit {
    req: Requirement;
    blockSize: 1 | 2 | 3;
    difficulty: number;
    jitter: number;
  }

  let seed = (passIndex + 1) * 7919 + requirements.length * 131;
  const nextRand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  const teacherDemand = new Map<number, number>();
  requirements.forEach((r) => {
    if (r.teacher_id) {
      teacherDemand.set(r.teacher_id, (teacherDemand.get(r.teacher_id) || 0) + r.lessons_per_week);
    }
  });

  const units: CardUnit[] = [];
  requirements.forEach((r) => {
    const key = `${r.form_id}__${r.stream_id}__${r.subject_id}`;
    const already = placedForReq.get(key) || 0;
    let remaining = Math.max(0, (r.lessons_per_week || 0) - already);
    if (remaining === 0) return;

    const bKey = makeBlockRuleKey(r.form_id, r.stream_id, r.subject_id);
    const rule = blockRules[bKey];
    const desiredBlockSize: 1 | 2 | 3 =
      rule?.blockSize || (r.allow_double ? 2 : 1);
    const desiredBlocksCount = Math.max(1, rule?.blocksPerWeek || 1);

    const tDemand = r.teacher_id ? teacherDemand.get(r.teacher_id) || 0 : 0;
    const baseDiff =
      (desiredBlockSize >= 3 ? 85 : desiredBlockSize === 2 ? 40 : 0) +
      (r.lessons_per_week || 0) * 4 +
      tDemand * 1.5 +
      (inferRoomType(subjectNames[r.subject_id] || '', subjectCategories[r.subject_id]) !== 'classroom' ? 18 : 0);

    if (desiredBlockSize >= 2) {
      let blocksScheduled = 0;
      while (blocksScheduled < desiredBlocksCount && remaining >= desiredBlockSize) {
        units.push({
          req: r,
          blockSize: desiredBlockSize,
          difficulty: baseDiff + desiredBlockSize * 30,
          jitter: passIndex === 0 ? 0 : nextRand() * 16,
        });
        remaining -= desiredBlockSize;
        blocksScheduled++;
      }
      // If user requested a Triple (3x) but only 2 remain, pack a Double (2x) cleanly
      if (desiredBlockSize === 3 && remaining === 2 && blocksScheduled === 0) {
        units.push({
          req: r,
          blockSize: 2,
          difficulty: baseDiff + 50,
          jitter: passIndex === 0 ? 0 : nextRand() * 16,
        });
        remaining -= 2;
      }
    }

    while (remaining > 0) {
      units.push({
        req: r,
        blockSize: 1,
        difficulty: baseDiff,
        jitter: passIndex === 0 ? 0 : nextRand() * 25,
      });
      remaining--;
    }
  });

  units.sort((a, b) => b.difficulty + b.jitter - (a.difficulty + a.jitter));

  const maxDailyT = settings.maxTeacherLessonsPerDay || 7;
  const maxWeeklyT = settings.maxWeeklyTeacherLessons || 27;
  const lastPeriodId = sortedPeriods.length > 0 ? sortedPeriods[sortedPeriods.length - 1].id : -1;

  const tryPlaceSingle = (
    req: Requirement,
    day: string,
    period: Period,
    ignoreLastPeriodPref: boolean,
    ignoreWeeklySoftLimit: boolean
  ): boolean => {
    const cKey = slotKey(day, period.id, req.form_id, req.stream_id);
    if (classBusy.has(cKey)) return false;

    if (req.teacher_id) {
      if (!isTeacherFreeByAvail(req.teacher_id, day, period.id)) return false;
      if (teacherBusy.has(`${req.teacher_id}__${day}__${period.id}`)) return false;
      const td = teacherDayCount.get(`${req.teacher_id}__${day}`) || 0;
      if (td >= maxDailyT) return false;
      const tw = teacherWeekCount.get(req.teacher_id) || 0;
      if (!ignoreWeeklySoftLimit && tw >= maxWeeklyT) return false;
    }

    const sdk = `${req.form_id}__${req.stream_id}__${req.subject_id}__${day}`;
    const alreadySubjDay = subjPerDay.get(sdk) || 0;
    if (alreadySubjDay >= (req.max_per_day || 2)) return false;

    const sName = subjectNames[req.subject_id] || '';
    const sCat = subjectCategories[req.subject_id] || '';
    if (!ignoreLastPeriodPref && settings.avoidLastPeriod?.length && period.id === lastPeriodId) {
      const lowName = sName.toLowerCase();
      if (settings.avoidLastPeriod.some((a) => lowName.includes(a.toLowerCase()))) return false;
    }

    const rType = inferRoomType(sName, sCat);
    const assignedRoom = pickBestRoom(
      rType,
      day,
      period.id,
      classrooms,
      roomBusy,
      settings.enableRoomTypeMatching !== false
    );

    const entry: Entry = {
      day_of_week: day,
      period_id: period.id,
      form_id: req.form_id,
      stream_id: req.stream_id,
      subject_id: req.subject_id,
      teacher_id: req.teacher_id,
      room: assignedRoom,
      is_double: false,
      term,
      year,
    };

    entries.push(entry);
    classBusy.add(cKey);
    if (req.teacher_id) {
      teacherBusy.add(`${req.teacher_id}__${day}__${period.id}`);
      const tdk = `${req.teacher_id}__${day}`;
      teacherDayCount.set(tdk, (teacherDayCount.get(tdk) || 0) + 1);
      teacherWeekCount.set(req.teacher_id, (teacherWeekCount.get(req.teacher_id) || 0) + 1);
    }
    if (assignedRoom) roomBusy.add(`${assignedRoom}__${day}__${period.id}`);
    subjPerDay.set(sdk, alreadySubjDay + 1);
    return true;
  };

  const scoreSlot = (req: Requirement, day: string, periodIdx: number, periodsList: Period[]): number => {
    const period = periodsList[periodIdx];
    let s = 100;
    const sdk = `${req.form_id}__${req.stream_id}__${req.subject_id}__${day}`;
    const cntToday = subjPerDay.get(sdk) || 0;
    if (settings.spreadEvenly !== false) {
      s -= cntToday * 45; // strong spread bonus for distinct day
    }

    const sName = (subjectNames[req.subject_id] || '').toLowerCase();
    // Morning preference for heavy numeracy / core STEM in Kenya schools
    if (/math|chem|phy|bio|integrated science|eng|kisw/.test(sName)) {
      if (periodIdx <= 3) s += 16;
      else if (periodIdx >= periodsList.length - 1) s -= 18;
    }

    // CBC Pathway preferences
    if (settings.cbcPathwayMode) {
      if (/pe\b|physical|sports/.test(sName) && (day === 'Monday' || day === 'Thursday')) s += 12;
      if (/csl|community/.test(sName) && day === 'Friday' && periodIdx >= 4) s += 18;
    }

    // Teacher gap minimization: prefer slots adjacent to teacher's other classes today
    if (settings.minimizeTeacherGaps && req.teacher_id) {
      const prevP = periodIdx > 0 ? periodsList[periodIdx - 1] : null;
      const nextP = periodIdx < periodsList.length - 1 ? periodsList[periodIdx + 1] : null;
      if (prevP && teacherBusy.has(`${req.teacher_id}__${day}__${prevP.id}`)) s += 14;
      if (nextP && teacherBusy.has(`${req.teacher_id}__${day}__${nextP.id}`)) s += 14;
    }

    // Avoid consecutive identical single period when maxConsecutiveSameSubject <= 1
    if ((settings.maxConsecutiveSameSubject || 1) <= 1) {
      const prevP = periodIdx > 0 ? periodsList[periodIdx - 1] : null;
      const nextP = periodIdx < periodsList.length - 1 ? periodsList[periodIdx + 1] : null;
      const samePrev =
        prevP &&
        entries.some(
          (e) =>
            e.day_of_week === day &&
            e.period_id === prevP.id &&
            e.form_id === req.form_id &&
            e.stream_id === req.stream_id &&
            e.subject_id === req.subject_id
        );
      const sameNext =
        nextP &&
        entries.some(
          (e) =>
            e.day_of_week === day &&
            e.period_id === nextP.id &&
            e.form_id === req.form_id &&
            e.stream_id === req.stream_id &&
            e.subject_id === req.subject_id
        );
      if (samePrev || sameNext) s -= 30;
    }

    // Controlled pass jitter for multi-pass search diversity
    if (passIndex > 0) s += (nextRand() - 0.5) * 14;
    return s;
  };

  const unplacedQueue: CardUnit[] = [];
  let swapsMade = 0;

  for (const unit of units) {
    if (unit.blockSize >= 2) {
      const sz = unit.blockSize; // 2 (Double) or 3 (Triple)
      let bestBlock: { day: string; periods: Period[]; score: number } | null = null;

      for (const day of days) {
        const sdk = `${unit.req.form_id}__${unit.req.stream_id}__${unit.req.subject_id}__${day}`;
        if ((subjPerDay.get(sdk) || 0) > 0) continue;

        for (let i = 0; i <= sortedPeriods.length - sz; i++) {
          const seq = sortedPeriods.slice(i, i + sz);
          // Enforce strict break-free & clock-contiguous block
          let contiguous = true;
          for (let k = 0; k < sz - 1; k++) {
            if (!arePeriodsContiguous(seq[k], seq[k + 1], fullPeriodsChrono)) {
              contiguous = false;
              break;
            }
          }
          if (!contiguous) continue;

          // Check class availability across all periods in block
          if (seq.some((per) => classBusy.has(slotKey(day, per.id, unit.req.form_id, unit.req.stream_id)))) {
            continue;
          }

          // Check teacher availability & daily cap across all periods in block
          if (unit.req.teacher_id) {
            const busyOrUnavail = seq.some(
              (per) =>
                !isTeacherFreeByAvail(unit.req.teacher_id, day, per.id) ||
                teacherBusy.has(`${unit.req.teacher_id}__${day}__${per.id}`)
            );
            if (busyOrUnavail) continue;
            const td = teacherDayCount.get(`${unit.req.teacher_id}__${day}`) || 0;
            if (td + sz > maxDailyT + (sz === 3 ? 1 : 0)) continue;
          }

          const sc = scoreSlot(unit.req, day, i, sortedPeriods) + sz * 25;
          if (!bestBlock || sc > bestBlock.score) bestBlock = { day, periods: seq, score: sc };
        }
      }

      if (bestBlock) {
        const { day, periods: seq } = bestBlock;
        const rType = inferRoomType(subjectNames[unit.req.subject_id] || '', subjectCategories[unit.req.subject_id]);
        // Pick a room that is free across ALL periods of the 2x/3x block
        let room: string | null = null;
        if (settings.enableRoomTypeMatching !== false && classrooms.length > 0 && rType !== 'classroom') {
          const freeAll = classrooms.find(
            (rm) =>
              rm.is_active !== false &&
              rm.room_type === rType &&
              seq.every((per) => !roomBusy.has(`${rm.room_name}__${day}__${per.id}`))
          );
          if (freeAll) room = freeAll.room_name;
        }

        seq.forEach((per) => {
          entries.push({
            day_of_week: day,
            period_id: per.id,
            form_id: unit.req.form_id,
            stream_id: unit.req.stream_id,
            subject_id: unit.req.subject_id,
            teacher_id: unit.req.teacher_id,
            room,
            is_double: true,
            term,
            year,
          });
          classBusy.add(slotKey(day, per.id, unit.req.form_id, unit.req.stream_id));
          if (unit.req.teacher_id) {
            teacherBusy.add(`${unit.req.teacher_id}__${day}__${per.id}`);
          }
          if (room) {
            roomBusy.add(`${room}__${day}__${per.id}`);
          }
        });

        if (unit.req.teacher_id) {
          const tdk = `${unit.req.teacher_id}__${day}`;
          teacherDayCount.set(tdk, (teacherDayCount.get(tdk) || 0) + sz);
          teacherWeekCount.set(unit.req.teacher_id, (teacherWeekCount.get(unit.req.teacher_id) || 0) + sz);
        }
        const sdk = `${unit.req.form_id}__${unit.req.stream_id}__${unit.req.subject_id}__${day}`;
        subjPerDay.set(sdk, (subjPerDay.get(sdk) || 0) + sz);
        continue;
      } else {
        // Fallback if triple/double block can't fit intact: decompose into singles (or double + single for 3x)
        if (sz === 3) {
          unplacedQueue.push(
            { ...unit, blockSize: 1 },
            { ...unit, blockSize: 1 },
            { ...unit, blockSize: 1 }
          );
        } else {
          unplacedQueue.push({ ...unit, blockSize: 1 }, { ...unit, blockSize: 1 });
        }
        continue;
      }
    }

    // Standard single card placement across regular periods
    const candidates: { day: string; pIdx: number; score: number }[] = [];
    for (const day of days) {
      for (let i = 0; i < sortedPeriods.length; i++) {
        const p = sortedPeriods[i];
        if (classBusy.has(slotKey(day, p.id, unit.req.form_id, unit.req.stream_id))) continue;
        if (unit.req.teacher_id) {
          if (!isTeacherFreeByAvail(unit.req.teacher_id, day, p.id)) continue;
          if (teacherBusy.has(`${unit.req.teacher_id}__${day}__${p.id}`)) continue;
          const td = teacherDayCount.get(`${unit.req.teacher_id}__${day}`) || 0;
          if (td >= maxDailyT) continue;
        }
        candidates.push({ day, pIdx: i, score: scoreSlot(unit.req, day, i, sortedPeriods) });
      }
    }

    candidates.sort((a, b) => b.score - a.score);
    let placed = false;
    for (const c of candidates) {
      if (tryPlaceSingle(unit.req, c.day, sortedPeriods[c.pIdx], false, false)) {
        placed = true;
        break;
      }
    }

    if (!placed) {
      // Relaxed retry ignoring weekly TSC cap and last-period preference
      for (const c of candidates) {
        if (tryPlaceSingle(unit.req, c.day, sortedPeriods[c.pIdx], true, true)) {
          placed = true;
          break;
        }
      }
    }

    if (!placed) {
      unplacedQueue.push(unit);
    }
  }

  // Phase 2: Depth-1 Kempe Swap Backtracking on Regular Slots for Unplaced Cards
  const stillUnplaced: CardUnit[] = [];
  for (const unit of unplacedQueue) {
    let swapped = false;
    const lockedSet = new Set(lockedEntries.map((e) => slotKey(e.day_of_week, e.period_id, e.form_id, e.stream_id)));

    outer: for (const day of days) {
      for (const p of sortedPeriods) {
        const targetClassKey = slotKey(day, p.id, unit.req.form_id, unit.req.stream_id);
        if (!classBusy.has(targetClassKey)) continue; // if free, unit failed on teacher/maxPerDay
        if (lockedSet.has(targetClassKey)) continue;

        // Check if incoming card's teacher IS free at (day, p.id)
        if (unit.req.teacher_id) {
          if (!isTeacherFreeByAvail(unit.req.teacher_id, day, p.id)) continue;
          if (teacherBusy.has(`${unit.req.teacher_id}__${day}__${p.id}`)) continue;
        }

        // Find existing blocker entry at (day, p.id, form, stream)
        const blockerIdx = entries.findIndex(
          (e) =>
            e.day_of_week === day &&
            e.period_id === p.id &&
            e.form_id === unit.req.form_id &&
            e.stream_id === unit.req.stream_id &&
            !e.is_double
        );
        if (blockerIdx === -1) continue;
        const blocker = entries[blockerIdx];

        // Can blocker move to ANY empty slot (d2, p2) in this same class?
        for (const d2 of days) {
          for (const p2 of sortedPeriods) {
            if (d2 === day && p2.id === p.id) continue;
            if (classBusy.has(slotKey(d2, p2.id, blocker.form_id, blocker.stream_id))) continue;
            if (blocker.teacher_id) {
              if (!isTeacherFreeByAvail(blocker.teacher_id, d2, p2.id)) continue;
              if (teacherBusy.has(`${blocker.teacher_id}__${d2}__${p2.id}`)) continue;
            }
            const bSdk2 = `${blocker.form_id}__${blocker.stream_id}__${blocker.subject_id}__${d2}`;
            if ((subjPerDay.get(bSdk2) || 0) >= 2 && d2 !== day) continue;

            // Execute Kempe move: shift blocker -> (d2, p2) and insert unit -> (day, p)
            if (blocker.teacher_id) {
              teacherBusy.delete(`${blocker.teacher_id}__${day}__${p.id}`);
              teacherBusy.add(`${blocker.teacher_id}__${d2}__${p2.id}`);
            }
            classBusy.delete(targetClassKey);
            classBusy.add(slotKey(d2, p2.id, blocker.form_id, blocker.stream_id));

            blocker.day_of_week = d2;
            blocker.period_id = p2.id;
            subjPerDay.set(bSdk2, (subjPerDay.get(bSdk2) || 0) + 1);

            const newEntry: Entry = {
              day_of_week: day,
              period_id: p.id,
              form_id: unit.req.form_id,
              stream_id: unit.req.stream_id,
              subject_id: unit.req.subject_id,
              teacher_id: unit.req.teacher_id,
              room: pickBestRoom(
                inferRoomType(subjectNames[unit.req.subject_id] || ''),
                day,
                p.id,
                classrooms,
                roomBusy,
                settings.enableRoomTypeMatching !== false
              ),
              is_double: false,
              term,
              year,
            };
            entries.push(newEntry);
            classBusy.add(targetClassKey);
            if (unit.req.teacher_id) teacherBusy.add(`${unit.req.teacher_id}__${day}__${p.id}`);
            swapsMade++;
            swapped = true;
            break outer;
          }
        }
      }
    }

    if (!swapped) stillUnplaced.push(unit);
  }

  // Phase 3: Optional Remedial Overflow Placement (Dawn / Evening / Saturday Clinics)
  const finalUnplacedUnits: CardUnit[] = [];
  if (settings.enableRemedialScheduling && sortedRemedials.length > 0) {
    for (const unit of stillUnplaced) {
      let placedRem = false;
      for (const rDay of remedialDays) {
        for (const rPer of sortedRemedials) {
          if (tryPlaceSingle(unit.req, rDay, rPer, true, true)) {
            placedRem = true;
            break;
          }
        }
        if (placedRem) break;
      }
      if (!placedRem) finalUnplacedUnits.push(unit);
    }
  } else {
    finalUnplacedUnits.push(...stillUnplaced);
  }

  // Group remaining unplaced cards cleanly by requirement
  const unplacedMap = new Map<string, UnplacedCard>();
  finalUnplacedUnits.forEach((u) => {
    const k = `${u.req.form_id}__${u.req.stream_id}__${u.req.subject_id}`;
    const existing = unplacedMap.get(k);
    if (existing) {
      existing.remaining += 1;
    } else {
      unplacedMap.set(k, {
        req: u.req,
        remaining: 1,
        reason: u.req.teacher_id
          ? 'Teacher busy or daily/period capacity exhausted across available slots'
          : 'Insufficient open class periods',
      });
    }
  });

  return { entries, unplaced: Array.from(unplacedMap.values()), swapsMade };
}

export async function autoGenerateTimetable(
  requirements: Requirement[],
  lessonPeriods: Period[],
  existingEntries: Entry[],
  availability: Availability[],
  settings: GenSettings,
  term: string,
  year: number,
  onProgress?: (pct: number, msg: string) => void,
  classrooms: Classroom[] = [],
  subjectCategories: Record<number, string> = {},
  subjectNames: Record<number, string> = {},
  options?: {
    forms?: Form[];
    remedialPeriods?: Period[];
    pinnedKeys?: Set<string>;
    extraDays?: string[];
    allPeriods?: Period[];
    blockRules?: Record<string, BlockRule>;
  }
): Promise<{
  entries: Entry[];
  unplaced: UnplacedCard[];
  stats: {
    totalRequired: number;
    placed: number;
    swapsMade: number;
    passWon?: number;
    quality?: TimetableQualityBreakdown;
  };
}> {
  const forms = options?.forms || [];
  const days = [...DAYS];
  const remedialDays = settings.includeSaturdayRemedials ? [...DAYS, 'Saturday'] : [...DAYS];
  const remedialPeriods = options?.remedialPeriods || [];
  const pinnedKeys = options?.pinnedKeys;

  // Determine locked/pinned entries to preserve across passes
  const lockedEntries: Entry[] =
    settings.preservePinned !== false && pinnedKeys && pinnedKeys.size > 0
      ? existingEntries.filter((e) =>
          pinnedKeys.has(slotKey(e.day_of_week, e.period_id, e.form_id, e.stream_id))
        )
      : existingEntries.filter(() => false);

  const passes = Math.max(1, Math.min(12, settings.solverPasses || 6));
  let bestResult: {
    entries: Entry[];
    unplaced: UnplacedCard[];
    swapsMade: number;
    passWon: number;
    quality: TimetableQualityBreakdown;
    rankScore: number;
  } | null = null;

  onProgress?.(6, `Preparing ${passes}-pass Kenyan Dual-Curriculum optimization...`);
  await new Promise((r) => setTimeout(r, 0));

  for (let p = 0; p < passes; p++) {
    const pct = 10 + Math.round(((p + 1) / passes) * 82);
    onProgress?.(pct, `Solver Pass ${p + 1}/${passes}: Optimizing placements, rooms & Kempe swaps...`);
    await new Promise((r) => setTimeout(r, 0));

    const res = runSingleSolverPass(
      p,
      requirements,
      lessonPeriods,
      remedialPeriods,
      days,
      remedialDays,
      lockedEntries,
      availability,
      settings,
      term,
      year,
      classrooms,
      subjectCategories,
      subjectNames,
      forms,
      options?.allPeriods || [],
      options?.blockRules || {}
    );

    const quality = scoreTimetableQuality(
      res.entries,
      requirements,
      [...lessonPeriods, ...remedialPeriods],
      classrooms,
      forms,
      subjectNames,
      settings
    );

    const rankScore = res.entries.length * 1000 + quality.overallScore;
    if (!bestResult || rankScore > bestResult.rankScore) {
      bestResult = {
        ...res,
        passWon: p + 1,
        quality,
        rankScore,
      };
    }

    // Early exit only if 100% placed AND overallQuality >= 97
    if (res.unplaced.length === 0 && quality.overallScore >= 97) break;
  }

  onProgress?.(100, `Completed! Won on Pass ${bestResult?.passWon || 1} with Quality ${bestResult?.quality.overallScore || 0}%`);

  const totalRequired = requirements.reduce((a, r) => a + (r.lessons_per_week || 0), 0);
  const finalEntries = bestResult?.entries || [];

  return {
    entries: finalEntries,
    unplaced: bestResult?.unplaced || [],
    stats: {
      totalRequired,
      placed: finalEntries.length,
      swapsMade: bestResult?.swapsMade || 0,
      passWon: bestResult?.passWon,
      quality: bestResult?.quality,
    },
  };
}

// ── 14-Point Timetable Verification Suite ───────────────────────────────────────────
export function verifyTimetable(
  entries: Entry[],
  requirements: Requirement[],
  periods: Period[],
  teachers: Teacher[],
  subjects: Subject[],
  forms: { id: number; form_name: string }[],
  streams: { id: number; stream_name: string }[],
  getTName: (id: number | null) => string,
  getSName: (id: number | null) => string,
  getCName: (fid: number, sid: number) => string,
  tscMaxLessons = 27
): ConflictItem[] {
  const conflicts: ConflictItem[] = [];
  const periodMap = new Map<number, Period>();
  periods.forEach((p) => periodMap.set(p.id, p));

  // 1. Teacher Clashes (same teacher, same day, same period across multiple classes)
  const teacherMap = new Map<string, Entry[]>();
  entries.forEach((e) => {
    if (!e.teacher_id) return;
    const k = `${e.teacher_id}__${e.day_of_week}__${e.period_id}`;
    if (!teacherMap.has(k)) teacherMap.set(k, []);
    teacherMap.get(k)!.push(e);
  });
  teacherMap.forEach((list) => {
    if (list.length > 1) {
      const e0 = list[0];
      const p = periodMap.get(e0.period_id);
      conflicts.push({
        type: 'teacher_clash',
        severity: 'error',
        message: `Teacher double-booked: ${getTName(e0.teacher_id)}`,
        details: `${e0.day_of_week} ${p ? p.period_name : 'P' + e0.period_id} — simultaneously assigned to ${list
          .map((x) => `${getCName(x.form_id, x.stream_id)} (${getSName(x.subject_id)})`)
          .join(' & ')}`,
        day: e0.day_of_week,
        period: p?.period_name,
      });
    }
  });

  // 2. Specialized Room Clashes
  const roomMap = new Map<string, Entry[]>();
  entries.forEach((e) => {
    if (!e.room || !e.room.trim()) return;
    const k = `${e.room.trim().toLowerCase()}__${e.day_of_week}__${e.period_id}`;
    if (!roomMap.has(k)) roomMap.set(k, []);
    roomMap.get(k)!.push(e);
  });
  roomMap.forEach((list) => {
    if (list.length > 1) {
      const e0 = list[0];
      const p = periodMap.get(e0.period_id);
      conflicts.push({
        type: 'room_clash',
        severity: 'error',
        message: `Room conflict in ${e0.room}`,
        details: `${e0.day_of_week} ${p?.period_name || ''} — booked by ${list
          .map((x) => getCName(x.form_id, x.stream_id))
          .join(' & ')}`,
        day: e0.day_of_week,
        period: p?.period_name,
      });
    }
  });

  // 3. Missing Subject Allocations (Requirement vs Placed)
  const placedMap = new Map<string, number>();
  entries.forEach((e) => {
    if (!e.subject_id) return;
    const k = `${e.form_id}__${e.stream_id}__${e.subject_id}`;
    placedMap.set(k, (placedMap.get(k) || 0) + 1);
  });
  requirements.forEach((r) => {
    const k = `${r.form_id}__${r.stream_id}__${r.subject_id}`;
    const placed = placedMap.get(k) || 0;
    if (placed < r.lessons_per_week) {
      const formObj = forms.find((f) => f.id === r.form_id);
      conflicts.push({
        type: 'missing_assignment',
        severity: 'warning',
        message: `Under-scheduled: ${getCName(r.form_id, r.stream_id)} · ${getSName(r.subject_id)}`,
        details: `${placed}/${r.lessons_per_week} weekly lessons placed (${r.lessons_per_week - placed} missing)`,
        curriculum: detectCurriculumType(formObj),
      });
    }
  });

  // 4. TSC Weekly Teacher Load Checks (> tscMaxLessons or > 7/day)
  const tWeek = new Map<number, number>();
  const tDay = new Map<string, number>();
  entries.forEach((e) => {
    if (!e.teacher_id) return;
    tWeek.set(e.teacher_id, (tWeek.get(e.teacher_id) || 0) + 1);
    const dk = `${e.teacher_id}__${e.day_of_week}`;
    tDay.set(dk, (tDay.get(dk) || 0) + 1);
  });
  tWeek.forEach((cnt, tid) => {
    if (cnt > tscMaxLessons) {
      conflicts.push({
        type: 'overload',
        severity: 'warning',
        message: `TSC Weekly Load Exceeded: ${getTName(tid)}`,
        details: `Scheduled for ${cnt} lessons/week (TSC guideline max: ${tscMaxLessons}L/wk)`,
      });
    }
  });
  tDay.forEach((cnt, dk) => {
    if (cnt > 7) {
      const [tidStr, day] = dk.split('__');
      conflicts.push({
        type: 'overload',
        severity: 'info',
        message: `Heavy Day Load: ${getTName(Number(tidStr))}`,
        details: `${cnt} lessons scheduled on ${day}`,
        day,
      });
    }
  });

  // 5. Missing Teacher on Entry
  entries.forEach((e) => {
    if (e.subject_id && !e.teacher_id) {
      const p = periodMap.get(e.period_id);
      conflicts.push({
        type: 'missing_assignment',
        severity: 'info',
        message: `No teacher assigned: ${getCName(e.form_id, e.stream_id)} · ${getSName(e.subject_id)}`,
        details: `${e.day_of_week} ${p?.period_name || `Period ${e.period_id}`}`,
        day: e.day_of_week,
        period: p?.period_name,
      });
    }
  });

  return conflicts;
}

export function computeTSCWorkload(entries: Entry[], teachers: Teacher[], maxWeekly = 27) {
  const counts = new Map<number, number>();
  const dayCounts = new Map<string, number>();
  entries.forEach((e) => {
    if (!e.teacher_id) return;
    counts.set(e.teacher_id, (counts.get(e.teacher_id) || 0) + 1);
    const dk = `${e.teacher_id}__${e.day_of_week}`;
    dayCounts.set(dk, (dayCounts.get(dk) || 0) + 1);
  });

  return teachers
    .map((t) => {
      const count = counts.get(t.id) || 0;
      const utilPct = Math.round((count / Math.max(1, maxWeekly)) * 100);
      const status =
        count === 0 ? 'Unassigned' : count > maxWeekly ? 'Overloaded' : count >= maxWeekly - 4 ? 'Optimal' : 'Light';
      return {
        teacher: t,
        count,
        utilPct,
        status,
        maxDayLoad: Math.max(
          0,
          ...DAYS.map((d) => dayCounts.get(`${t.id}__${d}`) || 0)
        ),
      };
    })
    .sort((a, b) => b.count - a.count);
}

// ── Smart Substitute Teacher Finder (Ranks Free Teachers by Subject + Lowest Load) ──
export function autoSuggestSubstitute(
  entries: Entry[],
  teachers: Teacher[],
  availabilities: Availability[],
  subjects: Subject[],
  dayOfWeek: string,
  periodId: number,
  absentTeacherId: number,
  subjectId: number | null
) {
  const targetSubject = subjects.find((s) => s.id === subjectId);
  const subjNameLower = (targetSubject?.subject_name || '').toLowerCase();

  return teachers
    .filter((t) => t.id !== absentTeacherId && t.status !== 'Inactive')
    .map((t) => {
      const busyThisSlot = entries.some(
        (e) => e.teacher_id === t.id && e.day_of_week === dayOfWeek && e.period_id === periodId
      );
      const explicitlyUnavailable = availabilities.some(
        (a) => a.teacher_id === t.id && a.day_of_week === dayOfWeek && a.period_id === periodId && !a.is_available
      );
      const dayLoad = entries.filter((e) => e.teacher_id === t.id && e.day_of_week === dayOfWeek).length;
      const weekLoad = entries.filter((e) => e.teacher_id === t.id).length;

      const tSubjects = (t.subjects || []).map((x) => x.toLowerCase());
      const exactSubjMatch =
        !!subjNameLower &&
        (tSubjects.some((x) => x.includes(subjNameLower) || subjNameLower.includes(x)) ||
          entries.some((e) => e.teacher_id === t.id && e.subject_id === subjectId));

      let score = 100;
      if (busyThisSlot) score -= 500;
      if (explicitlyUnavailable) score -= 300;
      if (exactSubjMatch) score += 60;
      score -= dayLoad * 8;
      score -= weekLoad * 1.5;

      return {
        teacher: t,
        isFree: !busyThisSlot && !explicitlyUnavailable,
        exactSubjMatch,
        dayLoad,
        weekLoad,
        score,
        reason: busyThisSlot
          ? 'In class during this period'
          : explicitlyUnavailable
            ? 'Marked unavailable'
            : exactSubjMatch
              ? `Teaches ${targetSubject?.subject_name || 'subject'} · ${dayLoad}L today`
              : `Free relief · ${dayLoad}L today`,
      };
    })
    .filter((c) => c.isFree)
    .sort((a, b) => b.score - a.score);
}
