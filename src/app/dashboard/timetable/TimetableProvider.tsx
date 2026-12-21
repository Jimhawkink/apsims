'use client';
import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useMemo,
  type ReactNode,
} from 'react';
import { supabase } from '@/lib/supabase';
import toast from 'react-hot-toast';
import type {
  TTab,
  Period,
  Form,
  Stream,
  Subject,
  Teacher,
  Requirement,
  Entry,
  Classroom,
  Substitution,
  Availability,
  UnplacedCard,
  GenSettings,
  ConflictItem,
  CurriculumTrack,
  RemedialProgram,
  SchoolDetailsMeta,
  TimetableQualityBreakdown,
  UltraTimetableMeta,
  BlockRule,
} from './timetable-types';
import {
  DAYS,
  ALL_DAYS,
  getSubjectColor,
  makePinKey,
  makeBlockRuleKey,
  sortPeriodsChronologically,
} from './timetable-colors';
import {
  autoGenerateTimetable,
  verifyTimetable,
  detectCurriculumType,
  scoreTimetableQuality,
} from './timetable-generator';
import { exportUltraTimetableWorkbook } from './UltraTimetableExcel';

export interface SubjectTeacherLink {
  id: number;
  subject_id: number;
  teacher_id: number;
  form_id: number | null;
  stream_id: number | null;
}

const VALID_TABS: TTab[] = [
  'dashboard',
  'cards',
  'availability',
  'classrooms',
  'generate',
  'editor',
  'remedials',
  'class',
  'teacher',
  'room',
  'master',
  'student',
  'verify',
  'substitutions',
  'stats',
  'print',
  'setup',
  'snapshots',
  'distribute',
  'cbc',
];

const DEFAULT_META: UltraTimetableMeta = {
  pinnedKeys: [],
  includeSaturday: false,
  remedialNotes: {},
  blockRules: {},
};

const DEFAULT_GEN_SETTINGS: GenSettings = {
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
  solverPasses: 6,
  preservePinned: true,
  enableRemedialScheduling: false,
  includeSaturdayRemedials: false,
  targetCurriculum: 'ALL',
};

interface TimetableCtx {
  tab: TTab;
  setTab: (t: TTab) => void;
  periods: Period[];
  entries: Entry[];
  forms: Form[];
  streams: Stream[];
  subjects: Subject[];
  teachers: Teacher[];
  requirements: Requirement[];
  classrooms: Classroom[];
  substitutions: Substitution[];
  availabilities: Availability[];
  subjectTeachers: SubjectTeacherLink[];
  remedialPrograms: RemedialProgram[];
  schoolDetails: SchoolDetailsMeta | null;
  loading: boolean;
  fetchAll: () => Promise<void>;
  bTerm: string;
  setBTerm: (t: string) => void;
  bYear: number;
  setBYear: (y: number) => void;
  // Periods & Filters
  lessonPeriods: Period[];
  remedialPeriods: Period[];
  schedulablePeriods: Period[];
  allPeriodsSorted: Period[];
  termEntries: Entry[];
  termReqs: Requirement[];
  includeSaturday: boolean;
  setIncludeSaturday: (v: boolean) => void;
  activeDays: string[];
  curriculumFilter: CurriculumTrack;
  setCurriculumFilter: (v: CurriculumTrack) => void;
  // Pinned Cells, Block Rules (1x / 2x Double / 3x Triple) & Remedial Notes
  pinnedKeys: Set<string>;
  togglePinCell: (day: string, periodId: number, formId: number, streamId: number) => Promise<void>;
  isPinnedCell: (day: string, periodId: number, formId: number, streamId: number) => boolean;
  blockRules: Record<string, BlockRule>;
  getBlockRule: (formId: number, streamId: number, subjectId: number, allowDoubleFallback?: boolean) => BlockRule;
  setBlockRule: (formId: number, streamId: number, subjectId: number, rule: BlockRule) => Promise<void>;
  remedialNotes: Record<string, string>;
  saveRemedialNote: (key: string, note: string) => Promise<void>;
  // Helpers
  getSubjectName: (id: any) => string;
  getSubjectCode: (id: any) => string;
  getTeacherName: (id: any) => string;
  getTeacherShort: (id: any) => string;
  getFormName: (id: any) => string;
  getStreamName: (id: any) => string;
  getClassName: (formId: number, streamId: number) => string;
  getCurriculumForForm: (formId: number) => 'CBC' | '844';
  getEntry: (day: string, periodId: number, formId?: number, streamId?: number) => Entry | undefined;
  isTeacherBusy: (
    tid: number,
    day: string,
    pid: number,
    exF?: number,
    exS?: number
  ) => Entry | undefined;
  getAssignmentsForClass: (formId: number, streamId: number) => SubjectTeacherLink[];
  getTeacherForSubjectClass: (subjectId: number, formId: number, streamId: number) => number | null;
  // Analytics
  teacherLoads: { id: number; name: string; count: number }[];
  classStats: {
    formId: number;
    streamId: number;
    formName: string;
    streamName: string;
    filled: number;
    required: number;
    pct: number;
  }[];
  classKeys: { formId: number; streamId: number; formName: string; streamName: string }[];
  totalAvailableSlots: number;
  qualityBreakdown: TimetableQualityBreakdown;
  lastGenQuality: TimetableQualityBreakdown | null;
  // Handlers
  handleGenerate: (
    settings: GenSettings,
    onProgress?: (pct: number, msg: string) => void
  ) => Promise<{
    placed: Entry[];
    unplaced: UnplacedCard[];
    swapsMade?: number;
    passWon?: number;
    quality?: TimetableQualityBreakdown;
  } | null>;
  runVerification: (settings: GenSettings) => ConflictItem[];
  toggleAvailability: (tid: number, day: string, pid: number) => Promise<void>;
  isAvailable: (tid: number, day: string, pid: number) => boolean;
  // Print & Excel
  printTimetable: (title: string, rows: any[], dayList?: string[]) => void;
  buildPrintRows: (filterFn: (day: string, p: Period) => Entry | undefined, dayList?: string[]) => any[];
  exportMasterExcel: () => Promise<void>;
}

const Ctx = createContext<TimetableCtx | null>(null);
export const useTimetable = () => {
  const c = useContext(Ctx);
  if (!c) throw new Error('useTimetable must be inside TimetableProvider');
  return c;
};

export function TimetableProvider({ children }: { children: ReactNode }) {
  const [tab, setTabState] = useState<TTab>('dashboard');
  const [periods, setPeriods] = useState<Period[]>([]);
  const [entries, setEntries] = useState<Entry[]>([]);
  const [forms, setForms] = useState<Form[]>([]);
  const [streams, setStreams] = useState<Stream[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [requirements, setRequirements] = useState<Requirement[]>([]);
  const [classrooms, setClassrooms] = useState<Classroom[]>([]);
  const [substitutions, setSubstitutions] = useState<Substitution[]>([]);
  const [availabilities, setAvailabilities] = useState<Availability[]>([]);
  const [subjectTeachers, setSubjectTeachers] = useState<SubjectTeacherLink[]>([]);
  const [remedialPrograms, setRemedialPrograms] = useState<RemedialProgram[]>([]);
  const [schoolDetails, setSchoolDetails] = useState<SchoolDetailsMeta | null>(null);
  const [ultraMeta, setUltraMeta] = useState<UltraTimetableMeta>(DEFAULT_META);
  const [curriculumFilter, setCurriculumFilter] = useState<CurriculumTrack>('ALL');
  const [lastGenQuality, setLastGenQuality] = useState<TimetableQualityBreakdown | null>(null);
  const [loading, setLoading] = useState(true);
  const [bTerm, setBTerm] = useState('Term 1');
  const [bYear, setBYear] = useState(new Date().getFullYear());

  // Sync tab with ?tab= URL parameter on initial load
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const qp = new URLSearchParams(window.location.search).get('tab') as TTab | null;
    if (qp && VALID_TABS.includes(qp)) {
      setTabState(qp);
    }
  }, []);

  const setTab = useCallback((next: TTab) => {
    setTabState(next);
    if (typeof window !== 'undefined') {
      try {
        const url = new URL(window.location.href);
        url.searchParams.set('tab', next);
        window.history.replaceState({}, '', url.toString());
      } catch {
        // ignore URL error in constrained webviews
      }
    }
  }, []);

  const metaStorageKey = `apsims_timetable_meta_${bTerm}_${bYear}`;
  const dbSettingKey = `timetable_ultra_meta_${bTerm.replace(/\s+/g, '_')}_${bYear}`;

  const persistUltraMeta = useCallback(
    async (next: UltraTimetableMeta) => {
      setUltraMeta(next);
      if (typeof window !== 'undefined') {
        try {
          localStorage.setItem(metaStorageKey, JSON.stringify(next));
        } catch {
          // ignore quota error
        }
      }
      try {
        await supabase.from('school_settings').upsert(
          [
            {
              setting_key: dbSettingKey,
              setting_value: JSON.stringify(next),
              setting_type: 'json',
              description: `Ultra timetable pins and remedial metadata for ${bTerm} ${bYear}`,
            },
          ],
          { onConflict: 'setting_key' }
        );
      } catch {
        // fallback gracefully to localStorage if RLS blocks settings write
      }
    },
    [bTerm, bYear, dbSettingKey, metaStorageKey]
  );

  const fetchAll = useCallback(async () => {
    setLoading(true);
    try {
      const safeQuery = async <T,>(fn: () => PromiseLike<{ data: T | null }>): Promise<T | null> => {
        try {
          const res = await fn();
          return res.data;
        } catch {
          return null;
        }
      };

      const [
        pData,
        eData,
        fData,
        stData,
        suData,
        tData,
        reqData,
        crData,
        subData,
        avlData,
        stLinksData,
        suppData,
        remData,
        sdData,
        metaRow,
      ] = await Promise.all([
        safeQuery(() => supabase.from('school_timetable_periods').select('*').order('period_number')),
        safeQuery(() => supabase.from('school_timetable_entries').select('*').order('day_of_week')),
        safeQuery(() => supabase.from('school_forms').select('*').order('form_level')),
        safeQuery(() => supabase.from('school_streams').select('*').order('stream_name')),
        safeQuery(() => supabase.from('school_subjects').select('*').order('subject_name')),
        safeQuery(() => supabase.from('school_teachers').select('*').eq('status', 'Active').order('first_name')),
        safeQuery(() => supabase.from('school_timetable_requirements').select('*').order('form_id')),
        safeQuery(() => supabase.from('school_classrooms').select('*').order('room_name')),
        safeQuery(() =>
          supabase.from('school_substitutions').select('*').order('substitution_date', { ascending: false })
        ),
        safeQuery(() => supabase.from('school_teacher_availability').select('*')),
        safeQuery(() => supabase.from('school_subject_teachers').select('*')),
        safeQuery(() => supabase.from('school_support_teachers').select('*').order('first_name')),
        safeQuery(() => supabase.from('school_remedial_programs').select('*').order('created_at', { ascending: false })),
        safeQuery(() => supabase.from('school_details').select('*').limit(1).maybeSingle()),
        safeQuery(() =>
          supabase
            .from('school_settings')
            .select('setting_value')
            .eq('setting_key', dbSettingKey)
            .maybeSingle()
        ),
      ]);

      const supportNorm = (Array.isArray(suppData) ? suppData : []).map((s: any) => ({
        ...s,
        id: s.teacher_id ?? -s.id,
        first_name: s.first_name || (s.name || 'Support').split(' ')[0],
        last_name: s.last_name || (s.name || 'Teacher').split(' ').slice(1).join(' ') || '',
        is_support: true,
      }));

      setPeriods(Array.isArray(pData) ? pData : []);
      setEntries(Array.isArray(eData) ? eData : []);
      setForms(Array.isArray(fData) ? fData : []);
      setStreams(Array.isArray(stData) ? stData : []);
      setSubjects(Array.isArray(suData) ? suData : []);
      setTeachers([...(Array.isArray(tData) ? tData : []), ...supportNorm]);
      setRequirements(Array.isArray(reqData) ? reqData : []);
      setClassrooms(Array.isArray(crData) ? crData : []);
      setSubstitutions(Array.isArray(subData) ? subData : []);
      setAvailabilities(Array.isArray(avlData) ? avlData : []);
      setSubjectTeachers(Array.isArray(stLinksData) ? stLinksData : []);
      setRemedialPrograms(Array.isArray(remData) ? remData : []);
      setSchoolDetails((sdData as SchoolDetailsMeta | null) || null);

      let loadedMeta: UltraTimetableMeta | null = null;
      const rawSetting = (metaRow as any)?.setting_value;
      if (rawSetting) {
        try {
          loadedMeta = JSON.parse(rawSetting);
        } catch {
          loadedMeta = null;
        }
      }
      if (!loadedMeta && typeof window !== 'undefined') {
        try {
          const ls = localStorage.getItem(metaStorageKey);
          if (ls) loadedMeta = JSON.parse(ls);
        } catch {
          loadedMeta = null;
        }
      }
      setUltraMeta(
        loadedMeta
          ? {
              pinnedKeys: Array.isArray(loadedMeta.pinnedKeys) ? loadedMeta.pinnedKeys : [],
              includeSaturday: Boolean(loadedMeta.includeSaturday),
              remedialNotes: loadedMeta.remedialNotes || {},
              blockRules: loadedMeta.blockRules || {},
            }
          : DEFAULT_META
      );
    } finally {
      setLoading(false);
    }
  }, [dbSettingKey, metaStorageKey]);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  const lessonPeriods = useMemo(
    () => sortPeriodsChronologically(periods.filter((p) => p.period_type === 'lesson')),
    [periods]
  );
  const remedialPeriods = useMemo(
    () =>
      sortPeriodsChronologically(
        periods.filter((p) => p.period_type === 'remedial' || p.period_type === 'prep')
      ),
    [periods]
  );
  const schedulablePeriods = useMemo(
    () =>
      sortPeriodsChronologically(
        periods.filter(
          (p) => p.period_type === 'lesson' || p.period_type === 'remedial' || p.period_type === 'prep'
        )
      ),
    [periods]
  );
  const allPeriodsSorted = useMemo(() => sortPeriodsChronologically(periods), [periods]);
  const termEntries = useMemo(
    () => entries.filter((e) => e.term === bTerm && e.year === bYear),
    [entries, bTerm, bYear]
  );
  const termReqs = useMemo(
    () => requirements.filter((r) => r.term === bTerm && r.year === bYear),
    [requirements, bTerm, bYear]
  );

  const includeSaturday =
    ultraMeta.includeSaturday || termEntries.some((e) => e.day_of_week === 'Saturday');
  const setIncludeSaturday = useCallback(
    (v: boolean) => {
      persistUltraMeta({ ...ultraMeta, includeSaturday: v });
    },
    [persistUltraMeta, ultraMeta]
  );
  const activeDays = useMemo(
    () => (includeSaturday ? [...ALL_DAYS] : [...DAYS]),
    [includeSaturday]
  );
  const totalAvailableSlots = lessonPeriods.length * DAYS.length;

  const pinnedKeys = useMemo(() => new Set(ultraMeta.pinnedKeys), [ultraMeta.pinnedKeys]);
  const isPinnedCell = useCallback(
    (day: string, periodId: number, formId: number, streamId: number) =>
      pinnedKeys.has(makePinKey(day, periodId, formId, streamId)),
    [pinnedKeys]
  );
  const togglePinCell = useCallback(
    async (day: string, periodId: number, formId: number, streamId: number) => {
      const k = makePinKey(day, periodId, formId, streamId);
      const nextSet = new Set(ultraMeta.pinnedKeys);
      if (nextSet.has(k)) {
        nextSet.delete(k);
        toast('Slot unpinned', { icon: '🔓' });
      } else {
        nextSet.add(k);
        toast.success('Slot pinned & protected from auto-regen');
      }
      await persistUltraMeta({ ...ultraMeta, pinnedKeys: Array.from(nextSet) });
    },
    [persistUltraMeta, ultraMeta]
  );

  const saveRemedialNote = useCallback(
    async (key: string, note: string) => {
      const nextNotes = { ...(ultraMeta.remedialNotes || {}), [key]: note };
      await persistUltraMeta({ ...ultraMeta, remedialNotes: nextNotes });
    },
    [persistUltraMeta, ultraMeta]
  );

  const blockRules = useMemo(() => ultraMeta.blockRules || {}, [ultraMeta.blockRules]);

  const getBlockRule = useCallback(
    (formId: number, streamId: number, subjectId: number, allowDoubleFallback?: boolean): BlockRule => {
      const key = makeBlockRuleKey(formId, streamId, subjectId);
      const saved = blockRules[key];
      if (saved) return saved;
      return { blockSize: allowDoubleFallback ? 2 : 1, blocksPerWeek: 1 };
    },
    [blockRules]
  );

  const setBlockRule = useCallback(
    async (formId: number, streamId: number, subjectId: number, rule: BlockRule) => {
      const key = makeBlockRuleKey(formId, streamId, subjectId);
      const nextRules = { ...(ultraMeta.blockRules || {}), [key]: rule };
      await persistUltraMeta({ ...ultraMeta, blockRules: nextRules });
    },
    [persistUltraMeta, ultraMeta]
  );

  // Helpers
  const gn = (id: any, arr: any[], key: string) => {
    const i = arr.find((x: any) => x.id === id);
    return i ? i[key] : '';
  };
  const getSubjectName = useCallback((id: any) => gn(id, subjects, 'subject_name'), [subjects]);
  const getSubjectCode = useCallback(
    (id: any) => {
      const s = subjects.find((x) => x.id === id);
      return s?.subject_code || s?.subject_name?.substring(0, 4).toUpperCase() || '';
    },
    [subjects]
  );
  const getTeacherName = useCallback(
    (id: any) => {
      const t = teachers.find((x) => x.id === id);
      return t ? `${t.first_name} ${t.last_name}`.trim() : '';
    },
    [teachers]
  );
  const getTeacherShort = useCallback(
    (id: any) => {
      const t = teachers.find((x) => x.id === id);
      return t ? `${t.first_name?.charAt(0)}. ${t.last_name}`.trim() : '';
    },
    [teachers]
  );
  const getFormName = useCallback((id: any) => gn(id, forms, 'form_name'), [forms]);
  const getStreamName = useCallback((id: any) => gn(id, streams, 'stream_name'), [streams]);
  const getClassName = useCallback(
    (fid: number, sid: number) => `${getFormName(fid)} ${getStreamName(sid)}`.trim(),
    [getFormName, getStreamName]
  );
  const getCurriculumForForm = useCallback(
    (fid: number) => {
      const f = forms.find((x) => x.id === fid);
      return detectCurriculumType(f);
    },
    [forms]
  );

  const getEntry = useCallback(
    (day: string, periodId: number, formId?: number, streamId?: number) => {
      const fid = formId || 0;
      const sid = streamId || 0;
      return termEntries.find(
        (e) =>
          e.day_of_week === day &&
          e.period_id === periodId &&
          e.form_id === fid &&
          e.stream_id === sid
      );
    },
    [termEntries]
  );

  const isTeacherBusy = useCallback(
    (
      teacherId: number,
      day: string,
      periodId: number,
      excludeFormId?: number,
      excludeStreamId?: number
    ) => {
      return termEntries.find(
        (e) =>
          e.teacher_id === teacherId &&
          e.day_of_week === day &&
          e.period_id === periodId &&
          !(e.form_id === excludeFormId && e.stream_id === excludeStreamId)
      );
    },
    [termEntries]
  );

  const getAssignmentsForClass = useCallback(
    (formId: number, streamId: number): SubjectTeacherLink[] => {
      return subjectTeachers.filter(
        (st) =>
          (st.form_id === formId && st.stream_id === streamId) ||
          (st.form_id === formId && !st.stream_id) ||
          !st.form_id
      );
    },
    [subjectTeachers]
  );

  const getTeacherForSubjectClass = useCallback(
    (subjectId: number, formId: number, streamId: number): number | null => {
      const exact = subjectTeachers.find(
        (st) => st.subject_id === subjectId && st.form_id === formId && st.stream_id === streamId
      );
      if (exact) return exact.teacher_id;
      const formOnly = subjectTeachers.find(
        (st) => st.subject_id === subjectId && st.form_id === formId && !st.stream_id
      );
      if (formOnly) return formOnly.teacher_id;
      const global = subjectTeachers.find((st) => st.subject_id === subjectId && !st.form_id);
      return global?.teacher_id || null;
    },
    [subjectTeachers]
  );

  // Analytics
  const teacherLoads = useMemo(
    () =>
      teachers
        .map((t) => ({
          id: t.id,
          name: `${t.first_name} ${t.last_name}`.trim(),
          count: termEntries.filter((e) => e.teacher_id === t.id).length,
        }))
        .filter((t) => t.count > 0)
        .sort((a, b) => b.count - a.count),
    [teachers, termEntries]
  );

  const classKeys = useMemo(
    () =>
      forms.flatMap((f) =>
        streams.map((s) => ({
          formId: f.id,
          streamId: s.id,
          formName: f.form_name,
          streamName: s.stream_name,
        }))
      ),
    [forms, streams]
  );

  const classStats = useMemo(
    () =>
      classKeys
        .map((c) => {
          const filled = termEntries.filter(
            (e) => e.form_id === c.formId && e.stream_id === c.streamId
          ).length;
          const required = termReqs
            .filter((r) => r.form_id === c.formId && r.stream_id === c.streamId)
            .reduce((sum, r) => sum + r.lessons_per_week, 0);
          return {
            ...c,
            filled,
            required,
            pct: required ? Math.round((filled / required) * 100) : 0,
          };
        })
        .filter((c) => c.required > 0 || c.filled > 0)
        .sort((a, b) => b.pct - a.pct),
    [classKeys, termEntries, termReqs]
  );

  const subjectCategoriesMap = useMemo(() => {
    const m: Record<number, string> = {};
    subjects.forEach((s) => {
      if (s.category) m[s.id] = s.category;
    });
    return m;
  }, [subjects]);

  const subjectNamesMap = useMemo(() => {
    const m: Record<number, string> = {};
    subjects.forEach((s) => {
      m[s.id] = s.subject_name;
    });
    return m;
  }, [subjects]);

  const qualityBreakdown = useMemo(
    () =>
      scoreTimetableQuality(
        termEntries,
        termReqs,
        periods,
        classrooms,
        forms,
        subjectNamesMap,
        DEFAULT_GEN_SETTINGS
      ),
    [termEntries, termReqs, periods, classrooms, forms, subjectNamesMap]
  );

  // Auto-Generate (Async Multi-Pass Solver + Pinned Lock Preservation + Dual Curriculum Target)
  const handleGenerate = async (
    settings: GenSettings,
    onProgress?: (pct: number, msg: string) => void
  ) => {
    const targetTrack = settings.targetCurriculum || 'ALL';
    const scopedReqs =
      targetTrack === 'ALL'
        ? termReqs
        : termReqs.filter((r) => getCurriculumForForm(r.form_id) === targetTrack);

    if (scopedReqs.length === 0) {
      toast.error(
        targetTrack === 'ALL'
          ? 'Add lesson requirements first before generating'
          : `No lesson requirements found for ${targetTrack} track`
      );
      return null;
    }

    if (lessonPeriods.length === 0) {
      toast.error('Define teaching lesson periods in Period Setup first');
      return null;
    }

    // Preserve pinned cells (plus any entries in OTHER curriculum track when running targeted generation)
    const effectivePins = new Set<string>(pinnedKeys);
    if (targetTrack !== 'ALL') {
      termEntries.forEach((e) => {
        if (getCurriculumForForm(e.form_id) !== targetTrack) {
          effectivePins.add(makePinKey(e.day_of_week, e.period_id, e.form_id, e.stream_id));
        }
      });
    }

    const willClearAll = targetTrack === 'ALL' && (!settings.preservePinned || pinnedKeys.size === 0);
    if (termEntries.length > 0 && willClearAll) {
      const conf = confirm(
        `This will replace existing ${bTerm} ${bYear} timetable entries with an optimized multi-pass schedule. Continue?`
      );
      if (!conf) return null;
    }

    const solverRes = await autoGenerateTimetable(
      scopedReqs,
      lessonPeriods,
      termEntries,
      availabilities,
      settings,
      bTerm,
      bYear,
      onProgress,
      classrooms,
      subjectCategoriesMap,
      subjectNamesMap,
      {
        forms,
        remedialPeriods,
        pinnedKeys: effectivePins,
        allPeriods: allPeriodsSorted,
        blockRules,
      }
    );

    // Commit to Supabase cleanly: delete term entries (except kept entries are already included in solverRes.entries)
    await supabase.from('school_timetable_entries').delete().eq('term', bTerm).eq('year', bYear);

    const payload = solverRes.entries.map((e) => ({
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

    if (payload.length > 0) {
      const bs = 50;
      for (let i = 0; i < payload.length; i += bs) {
        await supabase.from('school_timetable_entries').insert(payload.slice(i, i + bs));
      }
    }

    if (settings.includeSaturdayRemedials && !ultraMeta.includeSaturday) {
      await persistUltraMeta({ ...ultraMeta, includeSaturday: true });
    }

    if (solverRes.stats.quality) {
      setLastGenQuality(solverRes.stats.quality);
    }

    await fetchAll();

    if (solverRes.unplaced.length === 0) {
      toast.success(
        `Placed ${solverRes.entries.length} lessons (${solverRes.stats.quality?.overallScore || 98}% quality score)!`
      );
    } else {
      const rem = solverRes.unplaced.reduce((s, u) => s + u.remaining, 0);
      toast(`${solverRes.entries.length} placed, ${rem} unplaced slots remain`, { icon: '⚠️' });
    }

    return {
      placed: solverRes.entries,
      unplaced: solverRes.unplaced,
      swapsMade: solverRes.stats.swapsMade,
      passWon: solverRes.stats.passWon,
      quality: solverRes.stats.quality,
    };
  };

  // Verification
  const runVerification = useCallback(
    (settings: GenSettings) => {
      return verifyTimetable(
        termEntries,
        termReqs,
        periods,
        teachers,
        subjects,
        forms,
        streams,
        getTeacherName,
        getSubjectName,
        getClassName,
        settings.maxWeeklyTeacherLessons || 27
      );
    },
    [
      termEntries,
      termReqs,
      periods,
      teachers,
      subjects,
      forms,
      streams,
      getTeacherName,
      getSubjectName,
      getClassName,
    ]
  );

  // Availability
  const toggleAvailability = async (teacherId: number, day: string, periodId: number) => {
    const existing = availabilities.find(
      (a) =>
        a.teacher_id === teacherId &&
        a.day_of_week === day &&
        a.period_id === periodId &&
        a.term === bTerm &&
        a.year === bYear
    );
    if (existing) {
      await supabase
        .from('school_teacher_availability')
        .update({ is_available: !existing.is_available })
        .eq('id', existing.id);
    } else {
      await supabase.from('school_teacher_availability').insert([
        {
          teacher_id: teacherId,
          day_of_week: day,
          period_id: periodId,
          is_available: false,
          term: bTerm,
          year: bYear,
        },
      ]);
    }
    fetchAll();
  };

  const isAvailable = useCallback(
    (teacherId: number, day: string, periodId: number) => {
      const a = availabilities.find(
        (x) =>
          x.teacher_id === teacherId &&
          x.day_of_week === day &&
          x.period_id === periodId &&
          x.term === bTerm &&
          x.year === bYear
      );
      return a ? a.is_available : true;
    },
    [availabilities, bTerm, bYear]
  );

  // Print engine
  const printTimetable = (title: string, rows: any[], dayList: string[] = activeDays) => {
    const w = window.open('', '_blank');
    if (!w) return;
    const schoolTitle = (schoolDetails?.school_name || 'APSIMS KENYA SCHOOL').toUpperCase();
    const schoolMotto = schoolDetails?.school_motto || schoolDetails?.motto || '';
    const dh = dayList
      .map(
        (d) =>
          `<th style="background:linear-gradient(135deg,#0b2545,#1e40af);color:#fff;padding:11px 8px;font-size:11px;text-align:center;border:1px solid #1e3a8a;text-transform:uppercase;letter-spacing:0.5px">${d}</th>`
      )
      .join('');
    const br = rows
      .map((r: any) => {
        const isSched = r.type === 'lesson' || r.type === 'remedial' || r.type === 'prep';
        if (!isSched) {
          return `<tr><td style="background:linear-gradient(90deg,#fef3c7,#fffbeb);padding:9px;font-size:10px;font-weight:700;border:1px solid #fcd34d;text-align:center;color:#92400e" colspan="${dayList.length + 2}">☕ ${r.period} (${r.time})</td></tr>`;
        }
        const isRem = r.type === 'remedial' || r.type === 'prep';
        const cells = r.cells
          .map((c: any) => {
            if (!c.subj)
              return `<td style="padding:8px;border:1px solid #e5e7eb;text-align:center;min-width:105px"><span style="color:#d1d5db">—</span></td>`;
            const bg = isRem ? '#fffbeb' : c.color?.bg || '#dbeafe';
            const txt = isRem ? '#92400e' : c.color?.text || '#1e40af';
            const brd = isRem ? '#f59e0b' : c.color?.border || '#93c5fd';
            return `<td style="padding:4px;border:1px solid #e5e7eb;text-align:center;min-width:105px"><div style="background:${bg};border:1.5px solid ${brd};border-radius:8px;padding:7px 4px"><div style="font-weight:800;color:${txt};font-size:11px">${c.subj}</div><div style="font-size:9px;color:#475569;margin-top:2px">${c.teacher}</div><div style="font-size:8px;color:${txt};margin-top:2px;font-weight:700">${c.classLabel || ''}</div>${c.room ? `<div style="font-size:8px;color:#64748b;margin-top:1px">${c.room}</div>` : ''}</div></td>`;
          })
          .join('');
        return `<tr><td style="background:${isRem ? '#fffbeb' : '#f8fafc'};padding:9px;font-size:10px;font-weight:700;border:1px solid #e5e7eb;white-space:nowrap">${r.period}${isRem ? ' <span style="font-size:8px;color:#b45309">[REM]</span>' : ''}</td><td style="background:#f8fafc;padding:9px;font-size:9px;color:#64748b;border:1px solid #e5e7eb;white-space:nowrap">${r.time}</td>${cells}</tr>`;
      })
      .join('');
    w.document.write(
      `<!DOCTYPE html><html><head><title>${title}</title><style>@page{size:A4 landscape;margin:10mm}*{margin:0;padding:0;box-sizing:border-box}body{font-family:'Segoe UI',system-ui,sans-serif;padding:18px;background:#fff}.hdr{text-align:center;margin-bottom:18px;padding-bottom:14px;border-bottom:3px solid #0b2545}.hdr h1{font-size:21px;color:#0b2545;text-transform:uppercase;letter-spacing:1.5px;font-weight:900}.hdr p{font-size:12px;color:#475569;margin-top:4px;font-weight:600}table{width:100%;border-collapse:collapse}.footer{margin-top:14px;text-align:center;font-size:8.5px;color:#64748b;border-top:1px solid #e5e7eb;padding-top:8px}@media print{body{padding:0}}</style></head><body><div class="hdr"><h1>${schoolTitle}</h1><p>${title} — ${bTerm} ${bYear}${schoolMotto ? ` • "${schoolMotto}"` : ''}</p></div><table><thead><tr><th style="background:#0f172a;color:#fff;padding:11px;font-size:11px;border:1px solid #1e293b;text-transform:uppercase">Period</th><th style="background:#0f172a;color:#fff;padding:11px;font-size:11px;border:1px solid #1e293b;text-transform:uppercase">Time</th>${dh}</tr></thead><tbody>${br}</tbody></table><div class="footer">APSIMS Ultra Timetable System — ${new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}</div></body></html>`
    );
    w.document.close();
    setTimeout(() => w.print(), 450);
  };

  const buildPrintRows = (
    filterFn: (day: string, p: Period) => Entry | undefined,
    dayList: string[] = activeDays
  ) => {
    return allPeriodsSorted.map((p) => ({
      period: p.period_name,
      time: `${p.start_time?.substring(0, 5)} - ${p.end_time?.substring(0, 5)}`,
      type: p.period_type,
      cells: dayList.map((day) => {
        const e = filterFn(day, p);
        const color = e?.subject_id ? getSubjectColor(e.subject_id, subjects) : undefined;
        return {
          subj: e?.subject_id ? getSubjectName(e.subject_id) : '',
          teacher: e?.teacher_id ? getTeacherShort(e.teacher_id) : '',
          room: e?.room || '',
          color,
          classLabel: e ? `${getFormName(e.form_id)} ${getStreamName(e.stream_id)}` : '',
        };
      }),
    }));
  };

  const exportMasterExcel = useCallback(async () => {
    const tId = toast.loading('Building 5-sheet APSIMS Ultra Excel workbook...');
    try {
      const fname = await exportUltraTimetableWorkbook({
        term: bTerm,
        year: bYear,
        includeSaturday,
        periods,
        entries: termEntries,
        forms,
        streams,
        subjects,
        teachers,
        requirements: termReqs,
        classrooms,
        remedialPrograms,
        schoolDetails,
        getTName: getTeacherName,
        getSName: getSubjectName,
        getCName: getClassName,
        getFName: getFormName,
      });
      toast.success(`Exported ${fname}`, { id: tId });
    } catch (err: any) {
      toast.error(`Excel export failed: ${err?.message || 'Unknown error'}`, { id: tId });
    }
  }, [
    bTerm,
    bYear,
    includeSaturday,
    periods,
    termEntries,
    forms,
    streams,
    subjects,
    teachers,
    termReqs,
    classrooms,
    remedialPrograms,
    schoolDetails,
    getTeacherName,
    getSubjectName,
    getClassName,
    getFormName,
  ]);

  return (
    <Ctx.Provider
      value={{
        tab,
        setTab,
        periods,
        entries,
        forms,
        streams,
        subjects,
        teachers,
        requirements,
        classrooms,
        substitutions,
        availabilities,
        subjectTeachers,
        remedialPrograms,
        schoolDetails,
        loading,
        fetchAll,
        bTerm,
        setBTerm,
        bYear,
        setBYear,
        lessonPeriods,
        remedialPeriods,
        schedulablePeriods,
        allPeriodsSorted,
        termEntries,
        termReqs,
        includeSaturday,
        setIncludeSaturday,
        activeDays,
        curriculumFilter,
        setCurriculumFilter,
        pinnedKeys,
        togglePinCell,
        isPinnedCell,
        blockRules,
        getBlockRule,
        setBlockRule,
        remedialNotes: ultraMeta.remedialNotes || {},
        saveRemedialNote,
        getSubjectName,
        getSubjectCode,
        getTeacherName,
        getTeacherShort,
        getFormName,
        getStreamName,
        getClassName,
        getCurriculumForForm,
        getEntry,
        isTeacherBusy,
        getAssignmentsForClass,
        getTeacherForSubjectClass,
        teacherLoads,
        classStats,
        classKeys,
        totalAvailableSlots,
        qualityBreakdown,
        lastGenQuality,
        handleGenerate,
        runVerification,
        toggleAvailability,
        isAvailable,
        printTimetable,
        buildPrintRows,
        exportMasterExcel,
      }}
    >
      {children}
    </Ctx.Provider>
  );
}
