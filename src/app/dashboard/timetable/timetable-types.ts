// ─── APSIMS ULTRA TIMETABLE — TYPE DEFINITIONS ───────────────────
// Kenya Secondary School Timetable Engine — Defeating Zeraki & ASC

export type TTab =
  | 'dashboard' | 'cards' | 'availability' | 'classrooms'
  | 'generate' | 'editor' | 'remedials'
  | 'class' | 'teacher' | 'room' | 'master' | 'student'
  | 'verify' | 'substitutions' | 'stats' | 'print' | 'setup'
  | 'snapshots' | 'distribute' | 'cbc';

export type CurriculumTrack = 'ALL' | 'CBC' | '844' | 'REMEDIAL';


export interface Period {
  id: number; period_number: number; period_name: string;
  start_time: string; end_time: string; period_type: string;
}

export interface Form {
  id: number;
  form_name: string;
  form_level: number;
  curriculum_type?: 'CBC' | '844' | 'mixed';
  education_system?: string;
}
export interface Stream { id: number; stream_name: string; pathway_type?: 'STEM' | 'Arts' | 'Social' | 'mixed'; }
export interface Subject { id: number; subject_name: string; subject_code?: string; category?: string; cbc_subject_type?: 'Core' | 'Pathway' | 'CSL' | 'PE' | 'Practical' | 'Languages'; }
export interface Teacher { id: number; first_name: string; last_name: string; tsc_number?: string; status: string; subjects?: string[]; }

export interface Requirement {
  id?: number; form_id: number; stream_id: number; subject_id: number;
  teacher_id: number | null; lessons_per_week: number; max_per_day: number;
  allow_double: boolean; term: string; year: number;
}

export interface Entry {
  id?: number; day_of_week: string; period_id: number;
  form_id: number; stream_id: number;
  subject_id: number | null; teacher_id: number | null;
  room: string | null; is_double: boolean; term: string; year: number;
}

export interface Classroom {
  id?: number; room_name: string; room_code?: string;
  room_type: string; building?: string; floor_number?: number;
  capacity: number; has_projector?: boolean; is_active: boolean; notes?: string;
}

export interface Substitution {
  id?: number; substitution_date: string;
  absent_teacher_id: number; substitute_teacher_id: number | null;
  period_id: number; form_id: number; stream_id: number;
  subject_id: number | null; reason?: string; status: string; notes?: string;
}

export interface Availability {
  id?: number; teacher_id: number; day_of_week: string;
  period_id: number; is_available: boolean; term: string; year: number;
}

export interface UnplacedCard { req: Requirement; remaining: number; reason: string; }

export interface GenSettings {
  maxConsecutiveSameSubject: number; spreadEvenly: boolean;
  avoidLastPeriod: string[]; maxTeacherLessonsPerDay: number;
  maxWeeklyTeacherLessons: number;   // TSC Kenya limit — default 27
  enableRoomTypeMatching: boolean;   // auto-assign room by subject type
  minimizeTeacherGaps: boolean;      // penalise free-period gaps for teachers
  lockLunchPeriods: boolean;         // never schedule during break/lunch
  cbcPathwayMode: boolean;           // CBC: STEM→lab, CSL→Fri PM, PE→Mon+Thu
  enableSplitClass: boolean;         // allow class to be split into subgroups
  solverPasses?: number;             // multi-pass optimization passes (default 8)
  preservePinned?: boolean;          // keep manually pinned cells locked
  enableRemedialScheduling?: boolean;// place overflow/target cards into remedial periods
  includeSaturdayRemedials?: boolean;// allow Saturday morning clinics
  targetCurriculum?: 'ALL' | 'CBC' | '844';
}

export interface RemedialProgram {
  id: number;
  name: string;
  subject_id: number | null;
  form_id: number | null;
  term_id: number | null;
  teacher_id: number | null;
  start_date: string | null;
  end_date: string | null;
  schedule: string | null;
  target_score: number | null;
  max_students: number | null;
  description: string | null;
  status: string;
}

export interface BlockRule {
  blockSize: 1 | 2 | 3; // 1 = Single, 2 = Double (2 consecutive), 3 = Triple (3 consecutive)
  blocksPerWeek?: number; // how many 2x or 3x blocks per week (default 1)
}

export interface UltraTimetableMeta {
  pinnedKeys: string[]; // `${day_of_week}__${period_id}__${form_id}__${stream_id}`
  includeSaturday: boolean;
  remedialNotes: Record<string, string>;
  blockRules?: Record<string, BlockRule>; // `${form_id}__${stream_id}__${subject_id}`
}

export interface SchoolDetailsMeta {
  school_name?: string;
  school_motto?: string;
  motto?: string;
  registration_number?: string;
  knec_code?: string;
  county?: string;
  postal_address?: string;
  phone1?: string;
}

export interface TimetableQualityBreakdown {
  overallScore: number;
  placementRate: number;
  clashFreeScore: number;
  spreadScore: number;
  teacherBalanceScore: number;
  roomMatchScore: number;
  remedialCoverageCount: number;
  cbcCount: number;
  eight44Count: number;
}

export interface ConflictItem {
  type: 'teacher_clash' | 'room_clash' | 'missing_assignment' | 'overload' | 'gap' | 'curriculum_conflict' | 'cbc_missing' | 'pathway_conflict';
  severity: 'error' | 'warning' | 'info';
  message: string;
  details: string;
  day?: string;
  period?: string;
  curriculum?: 'CBC' | '844';
}

// ─── ULTRA Analytics Types ──────────────────────────────────────
export interface TeacherLoadData {
  id: number;
  name: string;
  count: number;
  subjects: string[];
  classes: string[];
  freePeriodsPerDay: Record<string, number>;
  avgLoadPerDay: number;
  maxDayLoad: number;
}

export interface ClassCompletionData {
  formId: number;
  streamId: number;
  formName: string;
  streamName: string;
  filled: number;
  required: number;
  pct: number;
  subjectBreakdown: { subject: string; placed: number; required: number }[];
}

export interface HeatmapCell {
  day: string;
  periodId: number;
  value: number;
  label: string;
}
