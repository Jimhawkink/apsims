import { createClient, SupabaseClient } from '@supabase/supabase-js';
import AsyncStorage from '@react-native-async-storage/async-storage';

// ============================================================
// ULTRA APSIMS MOBILE APP â€” SUPABASE CONFIGURATION
// Same Supabase instance as the AlphaSchool web app
// ============================================================

const SUPABASE_URL = 'https://zkamuhvrmazozhudbtuw.supabase.co';
const SUPABASE_ANON_KEY =
    'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InprYW11aHZybWF6b3podWRidHV3Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODQyNDE3OTYsImV4cCI6MjA5OTgxNzc5Nn0.Y6gkKQDWuLxcmhlYTZvKase7MzDO_Ehymitef6OE5JU';

// AlphaSchool Web API â€” for KCB STK Push
const SCHOOL_API_BASE = 'https://apsims.vercel.app';

const MOBILE_DB_STORAGE_KEY = 'apsims_mobile_db_config_v1';

export interface MobileDbConfig {
    url: string;
    anonKey: string;
    projectName: string;
    version: number;
    switchedAt?: string;
    apiBase?: string;
}

let activeDbConfig: MobileDbConfig = {
    url: SUPABASE_URL,
    anonKey: SUPABASE_ANON_KEY,
    projectName: 'APSIMS Primary',
    version: 1,
    apiBase: SCHOOL_API_BASE,
};

let _supabaseClient: SupabaseClient<any, 'public', any> | null = null;
let _dbInitPromise: Promise<MobileDbConfig> | null = null;

function applyActiveDbConfig(next: MobileDbConfig) {
    const cleanUrl = (next.url || SUPABASE_URL).trim().replace(/\/+$/, '');
    const cleanKey = (next.anonKey || SUPABASE_ANON_KEY).trim();
    const changed = cleanUrl !== activeDbConfig.url || cleanKey !== activeDbConfig.anonKey;
    activeDbConfig = {
        ...next,
        url: cleanUrl,
        anonKey: cleanKey,
        apiBase: (next.apiBase || activeDbConfig.apiBase || SCHOOL_API_BASE).trim().replace(/\/+$/, ''),
    };
    if (changed || !_supabaseClient) {
        _supabaseClient = createClient<any>(cleanUrl, cleanKey);
    }
}

export function getActiveMobileDbConfig(): MobileDbConfig {
    return { ...activeDbConfig };
}

export async function refreshDatabaseConfigFromWeb(apiBaseOverride?: string): Promise<MobileDbConfig> {
    const base = (apiBaseOverride || activeDbConfig.apiBase || SCHOOL_API_BASE).trim().replace(/\/+$/, '');
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = controller ? setTimeout(() => controller.abort(), 4500) : null;

    try {
        const res = await fetch(`${base}/api/system/db-config`, {
            headers: { 'Cache-Control': 'no-cache' },
            ...(controller ? { signal: controller.signal } : {}),
        });
        if (res.ok) {
            const json = await res.json();
            if (json?.url && json?.anonKey) {
                const nextCfg: MobileDbConfig = {
                    url: String(json.url).trim().replace(/\/+$/, ''),
                    anonKey: String(json.anonKey).trim(),
                    projectName: json.projectName || 'APSIMS Active Database',
                    version: Number(json.version) || 1,
                    switchedAt: json.switchedAt,
                    apiBase: base,
                };
                applyActiveDbConfig(nextCfg);
                await AsyncStorage.setItem(MOBILE_DB_STORAGE_KEY, JSON.stringify(nextCfg)).catch(() => {});
                return nextCfg;
            }
        }
    } catch {
        // Offline or unreachable — retain cached or bundled default safely
    } finally {
        if (timer) clearTimeout(timer);
    }
    return getActiveMobileDbConfig();
}

export async function initializeMobileDatabase(): Promise<MobileDbConfig> {
    if (_dbInitPromise) return _dbInitPromise;
    _dbInitPromise = (async () => {
        try {
            const raw = await AsyncStorage.getItem(MOBILE_DB_STORAGE_KEY);
            if (raw) {
                const parsed = JSON.parse(raw);
                if (parsed?.url && parsed?.anonKey) {
                    applyActiveDbConfig({
                        url: parsed.url,
                        anonKey: parsed.anonKey,
                        projectName: parsed.projectName || 'Cached Supabase Project',
                        version: Number(parsed.version) || 1,
                        switchedAt: parsed.switchedAt,
                        apiBase: parsed.apiBase || SCHOOL_API_BASE,
                    });
                }
            }
        } catch {
            // Ignore cache read error
        }
        return refreshDatabaseConfigFromWeb();
    })();
    return _dbInitPromise;
}

export async function setCustomMobileDatabaseConfig(
    url: string,
    anonKey: string,
    projectName = 'Custom Server',
    apiBase?: string
): Promise<MobileDbConfig> {
    const nextCfg: MobileDbConfig = {
        url: url.trim().replace(/\/+$/, ''),
        anonKey: anonKey.trim(),
        projectName,
        version: Date.now(),
        switchedAt: new Date().toISOString(),
        apiBase: apiBase || activeDbConfig.apiBase || SCHOOL_API_BASE,
    };
    applyActiveDbConfig(nextCfg);
    await AsyncStorage.setItem(MOBILE_DB_STORAGE_KEY, JSON.stringify(nextCfg)).catch(() => {});
    return nextCfg;
}

export async function resetMobileDatabaseConfig(): Promise<MobileDbConfig> {
    await AsyncStorage.removeItem(MOBILE_DB_STORAGE_KEY).catch(() => {});
    const def: MobileDbConfig = {
        url: SUPABASE_URL,
        anonKey: SUPABASE_ANON_KEY,
        projectName: 'APSIMS Primary',
        version: 1,
        apiBase: SCHOOL_API_BASE,
    };
    applyActiveDbConfig(def);
    return def;
}

export const supabase: SupabaseClient<any, 'public', any> = new Proxy(
    {} as SupabaseClient<any, 'public', any>,
    {
        get(_, prop) {
            if (!_supabaseClient) {
                _supabaseClient = createClient<any>(activeDbConfig.url, activeDbConfig.anonKey);
            }
            const val = (_supabaseClient as any)[prop as string];
            return typeof val === 'function' ? val.bind(_supabaseClient) : val;
        },
    }
);

// ============================================================
// TYPES
// ============================================================

export interface UserSession {
    portal_user_id: number;
    username: string;
    full_name: string;
    user_type: 'teacher' | 'parent' | 'student' | 'principal' | 'bursar';
    linked_teacher_id: number | null;
    linked_student_id: number | null;
    student_name?: string;
    student_admission?: string;
    student_form?: string;
    student_form_id?: number;
    student_stream_id?: number;
    student_stream_name?: string;
    student_form_level?: number;
    teacher_name?: string;
    teacher_tsc?: string;
    loggedInAt: number;
}

export interface SubjectCard {
    subject_id: number;
    subject_name: string;
    form_id: number;
    form_name: string;
    stream_id: number;
    stream_name: string;
    total_students: number;
    marks_entered: number;
    percentage: number;
}

export interface TimetableEntry {
    id: number;
    day_of_week: string;
    period_id: number;
    period_name: string;
    start_time: string;
    end_time: string;
    period_type: string;
    subject_name: string | null;
    form_name: string | null;
    stream_name: string | null;
    room: string | null;
    is_double: boolean;
    form_level?: number | null;        // to determine CBC vs 8-4-4
    curriculum_type?: 'CBC' | '8-4-4' | null;
    teacher_weekly_total?: number;     // injected client-side
}

export interface ExamMark {
    id: number;
    student_id: number;
    student_name: string;
    admission_number: string;
    subject_id: number;
    exam_type: string;
    score: number | null;
    grade: string | null;
    term_id: number;
}

export interface FeePayment {
    id: number;
    student_id: number;
    amount: number;
    payment_date: string;
    payment_method: string;
    mpesa_code: string | null;
    reference_number: string | null;
    receipt_number: string | null;
    created_at: string;
}

export interface DisciplineRecord {
    id: number;
    student_id: number;
    description: string;
    category: string;
    severity: string;
    action_taken: string;
    status: string;
    incident_date: string;
    created_at: string;
}

export interface HomeworkItem {
    id: number;
    title: string;
    description: string;
    subject_name: string;
    due_date: string;
    teacher_name: string;
    status: string;
    created_at: string;
}

// ============================================================
// AUTH â€” Username + Password Login
// ============================================================

export async function loginUser(username: string, password: string): Promise<UserSession | null> {
    try {
        // Fetch portal user WITHOUT joins (new DB has no FK constraints defined)
        const { data, error } = await supabase
            .from('school_portal_users')
            .select('id, username, full_name, user_type, password_hash, linked_student_id, linked_teacher_id, is_active')
            .ilike('username', username.trim())
            .eq('is_active', true)
            .single();

        if (error || !data) return null;

        // Password verification
        const storedHash = data.password_hash || '';
        const isBcrypt = storedHash.startsWith('$2');

        if (isBcrypt) {
            // Call server-side validation (bcrypt not available in React Native)
            try {
                const res = await fetch(`${SCHOOL_API_BASE}/api/auth/portal-login`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ username: username.trim(), password }),
                });
                const result = await res.json();
                if (!res.ok || !result.success) return null;
            } catch {
                return null;
            }
        } else {
            if (password !== storedHash) return null;
        }

        // Fetch student separately (no joins)
        let student: any = null;
        let studentForm: any = null;
        let studentStream: any = null;
        if (data.linked_student_id) {
            const { data: sd } = await supabase
                .from('school_students')
                .select('id, first_name, last_name, admission_number, form_id, stream_id')
                .eq('id', data.linked_student_id)
                .single();
            student = sd;
            // Fetch form name separately
            if (sd?.form_id) {
                const { data: fd } = await supabase
                    .from('school_forms')
                    .select('id, form_name, form_level')
                    .eq('id', sd.form_id)
                    .single();
                studentForm = fd;
            }
            // Fetch stream name separately
            if (sd?.stream_id) {
                const { data: strd } = await supabase
                    .from('school_streams')
                    .select('id, stream_name')
                    .eq('id', sd.stream_id)
                    .single();
                studentStream = strd;
            }
        }

        // Fetch teacher separately (no joins)
        let teacher: any = null;
        if (data.linked_teacher_id) {
            const { data: td } = await supabase
                .from('school_teachers')
                .select('id, first_name, last_name, tsc_number')
                .eq('id', data.linked_teacher_id)
                .single();
            teacher = td;
        }

        return {
            portal_user_id: data.id,
            username: data.username,
            full_name: data.full_name || data.username,
            user_type: data.user_type as 'teacher' | 'parent' | 'student' | 'principal' | 'bursar',
            linked_teacher_id: data.linked_teacher_id,
            linked_student_id: data.linked_student_id,
            student_name: student ? `${student.first_name} ${student.last_name}` : undefined,
            student_admission: student?.admission_number,
            student_form: studentForm?.form_name,
            student_form_id: student?.form_id,
            student_stream_id: student?.stream_id,
            student_stream_name: studentStream?.stream_name,
            student_form_level: studentForm?.form_level,
            teacher_name: teacher ? `${teacher.first_name} ${teacher.last_name}` : undefined,
            teacher_tsc: teacher?.tsc_number,
            loggedInAt: Date.now(),
        };
    } catch (err: any) {
        console.error('loginUser exception:', err);
        return null;
    }
}

// ============================================================
// TEACHER â€” Subject Cards (marks status)
// ============================================================

export async function getTeacherSubjectCards(teacherId: number): Promise<SubjectCard[]> {
    try {
        // ── Reads from canonical school_subject_teachers (used by web + mobile) ──
        // Now includes learning_area_id for CBC/JSS assignments (added by migration)
        const { data: allAssignments, error: assignErr } = await supabase
            .from('school_subject_teachers')
            .select('id, subject_id, learning_area_id, teacher_id, form_id, stream_id, is_active')
            .eq('teacher_id', teacherId);

        if (assignErr || !allAssignments || allAssignments.length === 0) return [];

        // Split into 8-4-4 (subject_id set) and CBC (learning_area_id set)
        const subjectAssignments = allAssignments.filter((a: any) => a.subject_id && !a.learning_area_id);
        const cbcAssignments     = allAssignments.filter((a: any) => a.learning_area_id);

        // Fetch lookup tables in parallel
        const [subjectsRes, formsRes] = await Promise.all([
            supabase.from('school_subjects').select('id, subject_name'),
            supabase.from('school_forms').select('id, form_name'),
        ]);
        const allSubjects = subjectsRes.data || [];
        const allForms    = formsRes.data    || [];

        // Get current term once
        const term   = await getCurrentTerm();
        const termId = term?.id || 0;

        const cards: SubjectCard[] = [];

        // ── 8-4-4 subject assignments ─────────────────────────────────────────
        for (const a of subjectAssignments) {
            const subj = allSubjects.find((s: any) => s.id === a.subject_id);
            if (!subj) continue;

            const assignmentStreamId: number | null = (a as any).stream_id || null;

            const formIds: number[] = a.form_id ? [a.form_id] : [];
            if (formIds.length === 0) {
                const { data: formStudents } = await supabase
                    .from('school_students').select('form_id').eq('status', 'Active');
                const uniqueFormIds = [...new Set((formStudents || []).map((s: any) => s.form_id).filter(Boolean))];
                formIds.push(...uniqueFormIds);
            }

            for (const fid of formIds) {
                const foundForm = allForms.find((f: any) => f.id === fid);
                let formName = foundForm?.form_name || '';
                if (!formName) {
                    const { data: fData } = await supabase
                        .from('school_forms').select('form_name').eq('id', fid).single();
                    formName = fData?.form_name || 'Unknown';
                }

                if (assignmentStreamId) {
                    const { data: students } = await supabase
                        .from('school_students').select('id')
                        .eq('form_id', fid).eq('stream_id', assignmentStreamId).eq('status', 'Active');
                    const studentIds = (students || []).map((s: any) => s.id);
                    const total = studentIds.length;
                    let entered = 0;
                    if (studentIds.length > 0 && termId > 0) {
                        const { data: marksData } = await supabase
                            .from('school_exam_marks').select('student_id')
                            .eq('subject_id', a.subject_id).eq('term_id', termId).in('student_id', studentIds);
                        entered = new Set((marksData || []).map((m: any) => m.student_id)).size;
                    }
                    const { data: streamData } = await supabase
                        .from('school_streams').select('stream_name').eq('id', assignmentStreamId).single();
                    cards.push({
                        subject_id: a.subject_id, subject_name: subj.subject_name,
                        form_id: fid, form_name: formName,
                        stream_id: assignmentStreamId, stream_name: streamData?.stream_name || 'Unknown',
                        total_students: total, marks_entered: entered,
                        percentage: total > 0 ? Math.round((entered / total) * 100) : 0,
                    });
                } else {
                    const { data: students } = await supabase
                        .from('school_students').select('id').eq('form_id', fid).eq('status', 'Active');
                    const studentIds = (students || []).map((s: any) => s.id);
                    const total = studentIds.length;
                    let entered = 0;
                    if (studentIds.length > 0 && termId > 0) {
                        const { data: marksData } = await supabase
                            .from('school_exam_marks').select('student_id')
                            .eq('subject_id', a.subject_id).eq('term_id', termId).in('student_id', studentIds);
                        entered = new Set((marksData || []).map((m: any) => m.student_id)).size;
                    }
                    cards.push({
                        subject_id: a.subject_id, subject_name: subj.subject_name,
                        form_id: fid, form_name: formName,
                        stream_id: 0, stream_name: 'All Streams',
                        total_students: total, marks_entered: entered,
                        percentage: total > 0 ? Math.round((entered / total) * 100) : 0,
                    });
                }
            }
        }

        // ── CBC / JSS learning area assignments ───────────────────────────────
        const LA_NAMES: Record<number, string> = {
            1: 'English', 2: 'Kiswahili', 3: 'Mathematics',
            4: 'Integrated Science', 5: 'Social Studies', 6: 'Agriculture',
            7: 'Pre-Technical Studies', 8: 'Business Studies',
            9: 'Creative Arts & Sports', 10: 'Life Skills Education',
            11: 'Religious Education',
        };

        for (const a of cbcAssignments) {
            const laName = LA_NAMES[a.learning_area_id] || `Learning Area ${a.learning_area_id}`;
            const assignmentStreamId: number | null = (a as any).stream_id || null;
            const formIds: number[] = a.form_id ? [a.form_id] : [];

            for (const fid of formIds) {
                const foundForm = allForms.find((f: any) => f.id === fid);
                const formName = foundForm?.form_name || 'Unknown';

                let studQ = supabase.from('school_students').select('id')
                    .eq('form_id', fid).eq('status', 'Active');
                if (assignmentStreamId) studQ = studQ.eq('stream_id', assignmentStreamId);
                const { data: students } = await studQ;
                const studentIds = (students || []).map((s: any) => s.id);
                const total = studentIds.length;

                let entered = 0;
                if (studentIds.length > 0 && termId > 0) {
                    try {
                        const { data: cbcMarks } = await supabase
                            .from('school_cbc_marks').select('student_id')
                            .eq('learning_area_id', a.learning_area_id)
                            .eq('term_id', termId).in('student_id', studentIds);
                        entered = new Set((cbcMarks || []).map((m: any) => m.student_id)).size;
                    } catch { /* table may not exist yet */ }
                }

                let streamName = 'All Streams';
                if (assignmentStreamId) {
                    const { data: sd } = await supabase
                        .from('school_streams').select('stream_name').eq('id', assignmentStreamId).single();
                    streamName = sd?.stream_name || 'Unknown';
                }

                cards.push({
                    subject_id: a.learning_area_id,
                    subject_name: `\uD83D\uDCD7 ${laName}`,
                    form_id: fid, form_name: formName,
                    stream_id: assignmentStreamId || 0, stream_name: streamName,
                    total_students: total, marks_entered: entered,
                    percentage: total > 0 ? Math.round((entered / total) * 100) : 0,
                });
            }
        }

        return cards;
    } catch (err: any) {
        console.error('getTeacherSubjectCards error:', err.message);
        return [];
    }
}

// ============================================================
// TEACHER â€” Timetable
// ============================================================

export async function getTeacherTimetable(teacherId: number): Promise<TimetableEntry[]> {
    try {
        // Step 1: Flat select â€” no joins (avoids FK dependency issues)
        const { data: entries, error } = await supabase
            .from('school_timetable_entries')
            .select('*')
            .eq('teacher_id', teacherId)
            .order('day_of_week')
            .order('period_id');

        if (error || !entries || entries.length === 0) return [];

        // Step 2: Fetch all lookup tables in parallel
        const [periodsRes, subjectsRes, formsRes, streamsRes] = await Promise.all([
            supabase.from('school_timetable_periods').select('id, period_name, start_time, end_time, period_type'),
            supabase.from('school_subjects').select('id, subject_name'),
            supabase.from('school_forms').select('id, form_name'),
            supabase.from('school_streams').select('id, stream_name'),
        ]);

        const periods  = periodsRes.data  || [];
        const subjects = subjectsRes.data || [];
        const forms    = formsRes.data    || [];
        const streams  = streamsRes.data  || [];

        // Step 3: Map entries with resolved names
        return entries.map((e: any) => {
            const period  = periods.find((p: any)  => p.id === e.period_id);
            const subject = subjects.find((s: any) => s.id === e.subject_id);
            const form    = forms.find((f: any)    => f.id === e.form_id);
            const stream  = streams.find((s: any)  => s.id === e.stream_id);
            return {
                id:           e.id,
                day_of_week:  e.day_of_week,
                period_id:    e.period_id,
                period_name:  period?.period_name  || `Period ${e.period_id}`,
                start_time:   period?.start_time   || '',
                end_time:     period?.end_time     || '',
                period_type:  period?.period_type  || 'lesson',
                subject_name: subject?.subject_name || null,
                form_name:    form?.form_name       || null,
                stream_name:  stream?.stream_name   || null,
                room:         e.room,
                is_double:    e.is_double,
                term:         e.term,
                year:         e.year,
            };
        });
    } catch (err: any) {
        console.error('getTeacherTimetable error:', err.message);
        return [];
    }
}

// ============================================================
// TEACHER â€” Marks Entry (get students + marks for a subject)
// ============================================================

export async function getStudentsForMarksEntry(
    subjectId: number, formId: number, streamId: number
): Promise<ExamMark[]> {
    try {
        // Build query â€” if streamId is 0 or falsy, load ALL streams for this form
        let query = supabase
            .from('school_students')
            .select('id, first_name, last_name, admission_number, stream_id')
            .eq('form_id', formId)
            .eq('status', 'Active')
            .order('first_name');

        if (streamId && streamId > 0) {
            query = query.eq('stream_id', streamId);
        }

        const { data: students } = await query;
        if (!students || students.length === 0) return [];

        // Get existing marks for these students + subject (all exam types â€” we'll filter by exam type in the screen)
        const studentIds = students.map(s => s.id);
        const { data: marks } = await supabase
            .from('school_exam_marks')
            .select('*')
            .eq('subject_id', subjectId)
            .in('student_id', studentIds);

        // Use the most recent mark per student as default display
        const marksMap = new Map<number, any>();
        (marks || []).forEach((m: any) => {
            const existing = marksMap.get(m.student_id);
            if (!existing || m.id > existing.id) {
                marksMap.set(m.student_id, m);
            }
        });

        return students.map(s => {
            const mark = marksMap.get(s.id);
            return {
                id: mark?.id || 0,
                student_id: s.id,
                student_name: `${s.first_name} ${s.last_name}`,
                admission_number: s.admission_number || '',
                subject_id: subjectId,
                exam_type: mark?.exam_type || '',
                score: null, // scores are loaded per exam type in the screen
                grade: mark?.grade || null,
                term_id: mark?.term_id || 0,
            };
        });
    } catch (err: any) {
        console.error('getStudentsForMarksEntry error:', err.message);
        return [];
    }
}

export async function saveMarks(marks: {
    student_id: number;
    subject_id: number;
    score: number;
    exam_type: string;
    term_id: number;
    grade: string;
}[]): Promise<{ success: boolean; error?: string }> {
    try {
        for (const mark of marks) {
            // Use maybeSingle() â€” returns null (not an error) when no row exists
            const { data: existing, error: fetchErr } = await supabase
                .from('school_exam_marks')
                .select('id')
                .eq('student_id', mark.student_id)
                .eq('subject_id', mark.subject_id)
                .eq('exam_type', mark.exam_type)
                .eq('term_id', mark.term_id)
                .maybeSingle();

            if (fetchErr) {
                console.error('saveMarks fetch error:', fetchErr.message);
                return { success: false, error: fetchErr.message };
            }

            if (existing) {
                const { error: updateErr } = await supabase
                    .from('school_exam_marks')
                    .update({ score: mark.score, grade: mark.grade, updated_at: new Date().toISOString() })
                    .eq('id', existing.id);
                if (updateErr) {
                    console.error('saveMarks update error:', updateErr.message);
                    return { success: false, error: updateErr.message };
                }
            } else {
                const { error: insertErr } = await supabase
                    .from('school_exam_marks')
                    .insert([{
                        student_id: mark.student_id,
                        subject_id: mark.subject_id,
                        score: mark.score,
                        exam_type: mark.exam_type,
                        term_id: mark.term_id,
                        grade: mark.grade,
                    }]);
                if (insertErr) {
                    console.error('saveMarks insert error:', insertErr.message);
                    return { success: false, error: insertErr.message };
                }
            }
        }
        return { success: true };
    } catch (err: any) {
        console.error('saveMarks error:', err.message);
        return { success: false, error: err.message };
    }
}

// ============================================================
// PARENT â€” Fees
// ============================================================

export async function getStudentFeePayments(studentId: number): Promise<FeePayment[]> {
    try {
        const { data, error } = await supabase
            .from('school_fee_payments')
            .select('*')
            .eq('student_id', studentId)
            .order('created_at', { ascending: false });

        if (error) throw error;
        return data || [];
    } catch (err: any) {
        console.error('getStudentFeePayments error:', err.message);
        return [];
    }
}

export async function getStudentFeeStructures(formId: number): Promise<any[]> {
    try {
        const currentYear = new Date().getFullYear();
        // Try current year first
        const { data, error } = await supabase
            .from('school_fee_structures')
            .select('*')
            .eq('form_id', formId)
            .eq('year', currentYear);
        if (error) throw error;

        // If no data for current year, fall back to any year for this form
        if (!data || data.length === 0) {
            const { data: fallback } = await supabase
                .from('school_fee_structures')
                .select('*')
                .eq('form_id', formId)
                .order('year', { ascending: false })
                .limit(20);
            return fallback || [];
        }

        return data;
    } catch (err: any) {
        console.error('getStudentFeeStructures error:', err.message);
        return [];
    }
}

// ============================================================
// PARENT â€” Discipline
// ============================================================

export async function getStudentDiscipline(studentId: number): Promise<DisciplineRecord[]> {
    try {
        const { data, error } = await supabase
            .from('school_discipline_records')
            .select('*')
            .eq('student_id', studentId)
            .order('created_at', { ascending: false });

        if (error) throw error;
        return data || [];
    } catch (err: any) {
        console.error('getStudentDiscipline error:', err.message);
        return [];
    }
}

// ============================================================
// PARENT â€” Academics (exam results)
// ============================================================

export async function getStudentResults(studentId: number): Promise<any[]> {
    try {
        const { data, error } = await supabase
            .from('school_exam_marks')
            .select('*, school_subjects(subject_name)')
            .eq('student_id', studentId)
            .order('id', { ascending: false })
            .limit(100);

        if (error) throw error;
        return data || [];
    } catch (err: any) {
        console.error('getStudentResults error:', err.message);
        return [];
    }
}

// ============================================================
// STUDENT â€” Assignments/Homework
// ============================================================

export async function getStudentHomework(formId: number): Promise<HomeworkItem[]> {
    try {
        const { data, error } = await supabase
            .from('school_homework')
            .select(`
                id, title, description, due_date, status, created_at,
                school_subjects(subject_name),
                school_teachers(first_name, last_name)
            `)
            .eq('form_id', formId)
            .order('created_at', { ascending: false })
            .limit(50);

        if (error) throw error;

        return (data || []).map((h: any) => ({
            id: h.id,
            title: h.title || 'Untitled',
            description: h.description || '',
            subject_name: h.school_subjects?.subject_name || 'General',
            due_date: h.due_date || '',
            teacher_name: h.school_teachers
                ? `${h.school_teachers.first_name} ${h.school_teachers.last_name}`
                : 'Teacher',
            status: h.status || 'Active',
            created_at: h.created_at,
        }));
    } catch (err: any) {
        console.error('getStudentHomework error:', err.message);
        return [];
    }
}

// ============================================================
// STUDENT â€” Past Papers
// ============================================================

export async function getPastPapers(): Promise<any[]> {
    try {
        const { data, error } = await supabase
            .from('school_exam_papers')
            .select('*, school_subjects(subject_name)')
            .eq('status', 'Published')
            .order('created_at', { ascending: false })
            .limit(50);

        if (error) throw error;
        return data || [];
    } catch (err: any) {
        console.error('getPastPapers error:', err.message);
        return [];
    }
}

// ============================================================
// ============================================================
// PARENT â€” KCB Buni STK Push Payment
// Mobile â†’ apsims.vercel.app/api/payments/kcb-stk â†’ KCB Buni
// ============================================================

export async function initiateKCBSTKPush(params: {
    phone: string;
    amount: number;
    studentId: number;
    studentName: string;
    description: string;
}): Promise<{ checkoutRequestId: string | null; error: string | null }> {
    try {
        // Normalize phone: 0712345678 â†’ 254712345678
        const normalized = params.phone.startsWith('0')
            ? '254' + params.phone.slice(1)
            : params.phone.startsWith('+')
            ? params.phone.slice(1)
            : params.phone;

        if (!normalized || normalized.length < 10) {
            return { checkoutRequestId: null, error: 'Invalid phone number. Use format: 0712345678' };
        }

        // Call web app API â€” web app holds KCB credentials securely
        const response = await fetch(`${SCHOOL_API_BASE}/api/payments/kcb-stk`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                phone:       normalized,
                amount:      Math.round(params.amount),
                studentId:   params.studentId,
                description: params.description || 'School Fee Payment',
            }),
        });

        const result = await response.json();

        if (!response.ok || result.error) {
            return { checkoutRequestId: null, error: result.error || 'KCB STK Push failed' };
        }

        return {
            checkoutRequestId: result.checkoutRequestId || null,
            error: null,
        };
    } catch (err: any) {
        return { checkoutRequestId: null, error: 'Network error â€” check your internet connection' };
    }
}

// Poll KCB payment status via web app
export async function pollKCBStatus(checkoutRequestId: string): Promise<{
    status: 'Pending' | 'Success' | 'Failed';
    receipt?: string;
    amount?: number;
}> {
    try {
        const res = await fetch(
            `${SCHOOL_API_BASE}/api/payments/kcb-status?checkoutRequestId=${encodeURIComponent(checkoutRequestId)}`
        );
        if (!res.ok) return { status: 'Pending' };
        const data = await res.json();
        return {
            status:  data.status === 'Success' ? 'Success' : data.status === 'Failed' ? 'Failed' : 'Pending',
            receipt: data.receipt || '',
            amount:  data.amount  || 0,
        };
    } catch {
        return { status: 'Pending' };
    }
}

// ============================================================
// TERMS
// ============================================================

export async function getCurrentTerm(): Promise<{ id: number; term_name: string } | null> {
    try {
        // First try: is_current flag
        const { data: current } = await supabase
            .from('school_terms')
            .select('id, term_name')
            .eq('is_current', true)
            .limit(1)
            .single();
        if (current) return current;

        // Second try: date range
        const today = new Date().toISOString().split('T')[0];
        const { data: byDate } = await supabase
            .from('school_terms')
            .select('id, term_name, start_date, end_date')
            .lte('start_date', today)
            .gte('end_date', today)
            .limit(1)
            .single();
        if (byDate) return byDate;

        // Fallback: most recent term
        const { data: latest } = await supabase
            .from('school_terms')
            .select('id, term_name')
            .order('id', { ascending: false })
            .limit(1)
            .single();
        return latest || null;
    } catch {
        // Last resort
        const { data } = await supabase
            .from('school_terms')
            .select('id, term_name')
            .order('id', { ascending: false })
            .limit(1)
            .single();
        return data || null;
    }
}

// ============================================================
// HELPERS
// ============================================================

export function normalizePhone(phone: string): string | null {
    const cleaned = phone.replace(/\s+/g, '').replace(/[^0-9+]/g, '');
    if (cleaned.startsWith('254') && cleaned.length === 12) return cleaned;
    if (cleaned.startsWith('0') && cleaned.length === 10) return '254' + cleaned.slice(1);
    if (cleaned.startsWith('+254') && cleaned.length === 13) return cleaned.slice(1);
    return null;
}

export function formatKES(amount: number): string {
    return `KES ${(amount || 0).toLocaleString('en-KE', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`;
}

export function formatDate(iso: string): string {
    if (!iso) return '';
    try {
        return new Date(iso).toLocaleDateString('en-KE', {
            day: 'numeric', month: 'short', year: 'numeric',
        });
    } catch { return iso; }
}

export function getGrade(score: number): string {
    if (score >= 80) return 'A';
    if (score >= 70) return 'B';
    if (score >= 60) return 'C';
    if (score >= 50) return 'D';
    return 'E';
}

// ============================================================
// PHASE 1 ULTRA â€” NEW TYPES
// ============================================================

// Attendance
export interface AttendanceRecord {
    id: number;
    student_id: number;
    attendance_date: string;
    status: 'Present' | 'Absent' | 'Late';
    term_id: number;
    term_name?: string;
    recorded_by?: string | null;
    notes?: string | null;
}

export interface AttendanceInput {
    student_id: number;
    attendance_date: string;
    status: 'Present' | 'Absent' | 'Late';
    term_id: number;
    recorded_by?: string;
    notes?: string | null;
}

// CBC
export type CBCLevel = 'EE' | 'ME' | 'AE' | 'BE';

export interface CBCAssessmentResult {
    id: number;
    student_id: number;
    subject_id: number;
    subject_name: string;
    term_id: number;
    assessment_type: 'Formative' | 'Summative';
    task_name: string;
    rubric_level: CBCLevel;
    teacher_id: number | null;
    notes: string | null;
    assessed_at: string;
}

export interface CBCMarkInput {
    student_id: number;
    subject_id: number;
    term_id: number;
    assessment_type: 'Formative' | 'Summative';
    task_name: string;
    rubric_level: CBCLevel;
    teacher_id: number;
}

export interface CBCCompetencySummary {
    id: number;
    student_id: number;
    subject_id: number;
    subject_name: string;
    term_id: number;
    formative_level: CBCLevel | null;
    summative_level: CBCLevel | null;
    overall_level: CBCLevel | null;
    formative_count: number;
    last_computed_at: string;
}

export interface CBCReportCard {
    student_id: number;
    term_id: number;
    term_name: string;
    subjects: CBCCompetencySummary[];
}

// Health
export interface HealthRecord {
    id: number;
    student_id: number;
    blood_group: string | null;
    genotype: string | null;
    height_cm: number | null;
    weight_kg: number | null;
    vision_left: string | null;
    vision_right: string | null;
    hearing: string | null;
    dental_notes: string | null;
    allergies: string | null;
    chronic_conditions: string | null;
    current_medications: string | null;
    immunization_status: string | null;
    disability_notes: string | null;
    created_at: string | null;
    updated_at: string | null;
}

export interface HealthAllergy {
    id: number;
    student_id: number;
    allergen: string;
    severity: string;
    reaction: string;
    management_plan: string | null;
}

export interface ClinicVisit {
    id: number;
    student_id: number;
    visit_date: string;
    complaint: string | null;
    diagnosis: string | null;
    treatment: string | null;
    medication_given: string | null;
    temperature: number | null;
    blood_pressure: string | null;
    referred_to: string | null;
    discharged: boolean | null;
    discharge_time: string | null;
    attended_by: string | null;
    notes: string | null;
    term_id: string | null;
    created_at: string | null;
}

// Leave Outs
export interface LeaveOutRecord {
    id: number;
    student_id: number;
    reason: string;
    reason_details: string | null;
    teacher_name: string | null;
    class_teacher_id: number | null;
    time_left: string;
    time_returned: string | null;
    status: string;
    sms_sent: boolean;
    sms_phone: string | null;
    qr_code: string | null;
    created_at: string | null;
    created_by: string | null;
    leave_days: number | null;
    expected_return: string | null;
    authorized_by: string | null;
}

// Notifications
export interface PortalNotification {
    id: number;
    portal_user_id: number;
    title: string;
    message: string;
    type: string;
    is_read: boolean;
    action_url: string | null;
    student_id: number | null;
    created_at: string;
}

// Homework with submission
export interface HomeworkWithSubmission {
    id: number;
    title: string;
    description: string;
    subject_name: string;
    due_date: string;
    teacher_name: string;
    status: string;
    submission_id: number | null;
    submitted_at: string | null;
    submission_status: 'Submitted' | 'Not Submitted';
    acknowledged_by_parent: boolean;
    remarks?: string | null;
}

export interface HomeworkInput {
    subject_id: number;
    form_id: number;
    stream_id?: number | null;
    teacher_id: number;
    title: string;
    description?: string;
    due_date: string;
    term_id: number;
}

// Report card delivery
export interface ReportCardDelivery {
    id: number;
    student_id: number;
    term_id: number;
    pdf_url: string | null;
    parent_viewed: boolean;
    parent_viewed_at: string | null;
    delivery_status: string;
}

// Announcements
export interface AnnouncementInput {
    title: string;
    message: string;
    audience: 'all' | 'parents' | 'students' | 'teachers';
    published_by_portal_user_id: number;
}

// NEMIS / KCSE Export
export interface NEMISStudent {
    admission_number: string;
    first_name: string;
    last_name: string;
    date_of_birth: string | null;
    gender: string | null;
    nemis_no: string | null;
    birth_cert_no: string | null;
    form_name: string;
    stream_name: string;
}

export interface KCSEMarkRow {
    admission_number: string;
    student_name: string;
    subject_name: string;
    score: number | null;
    grade: string | null;
}

// M-Pesa STK Push
export interface STKPushParams {
    phone: string;
    amount: number;
    studentId: number;
    studentName: string;
    description: string;
}

// Student detail for teacher profile view
export interface StudentDetail {
    id: number;
    admission_number: string;
    first_name: string;
    last_name: string;
    gender: string;
    photo_url: string | null;
    form_name: string;
    stream_name: string;
    guardian_name: string | null;
    guardian_phone: string | null;
    form_id: number;
}

// Exam type for export selector
export interface ExamType {
    id: number;
    exam_name: string;
    exam_code: string | null;
    year: number;
}

// ============================================================
// PHASE 1 ULTRA â€” ATTENDANCE FUNCTIONS
// ============================================================

export async function getStudentAttendance(
    studentId: number,
    month?: number,
    year?: number
): Promise<AttendanceRecord[]> {
    try {
        let query = supabase
            .from('school_attendance')
            .select('*, school_terms(term_name)')
            .eq('student_id', studentId)
            .order('attendance_date', { ascending: false })
            .limit(500);

        if (month && year) {
            const startDate = `${year}-${String(month).padStart(2, '0')}-01`;
            const endDate = new Date(year, month, 0).toISOString().split('T')[0];
            query = query.gte('attendance_date', startDate).lte('attendance_date', endDate);
        } else if (year) {
            query = query.gte('attendance_date', `${year}-01-01`).lte('attendance_date', `${year}-12-31`);
        }

        const { data, error } = await query;
        if (error) throw error;

        return (data || []).map((r: any) => ({
            id: r.id,
            student_id: r.student_id,
            attendance_date: r.attendance_date,
            status: r.status as 'Present' | 'Absent' | 'Late',
            term_id: r.term_id,
            term_name: r.school_terms?.term_name || '',
            recorded_by: r.recorded_by,
            notes: r.notes,
        }));
    } catch (err: any) {
        console.error('getStudentAttendance error:', err.message);
        return [];
    }
}

export async function saveAttendance(
    records: AttendanceInput[]
): Promise<{ success: boolean; error?: string }> {
    try {
        for (const record of records) {
            const payload: Record<string, any> = {
                student_id: record.student_id,
                attendance_date: record.attendance_date,
                status: record.status,
                term_id: record.term_id || null,
                recorded_by: record.recorded_by || null,
            };
            if (record.notes !== undefined) {
                payload.notes = record.notes;
            }
            const { error } = await supabase
                .from('school_attendance')
                .upsert(payload, { onConflict: 'student_id,attendance_date' });
            if (error) return { success: false, error: error.message };
        }
        return { success: true };
    } catch (err: any) {
        console.error('saveAttendance error:', err.message);
        return { success: false, error: err.message };
    }
}

export async function saveAttendanceNote(
    studentId: number,
    attendanceDate: string,
    notes: string,
    fallbackStatus: 'Present' | 'Absent' | 'Late' = 'Absent',
    recordedBy?: string
): Promise<{ success: boolean; error?: string }> {
    try {
        const { data: existing } = await supabase
            .from('school_attendance')
            .select('id')
            .eq('student_id', studentId)
            .eq('attendance_date', attendanceDate)
            .maybeSingle();

        if (existing?.id) {
            const { error } = await supabase
                .from('school_attendance')
                .update({ notes: notes.trim() || null })
                .eq('id', existing.id);
            if (error) return { success: false, error: error.message };
            return { success: true };
        }

        const term = await getCurrentTerm();
        const { error } = await supabase
            .from('school_attendance')
            .insert([
                {
                    student_id: studentId,
                    attendance_date: attendanceDate,
                    status: fallbackStatus,
                    term_id: term?.id || null,
                    recorded_by: recordedBy || null,
                    notes: notes.trim() || null,
                },
            ]);
        if (error) return { success: false, error: error.message };
        return { success: true };
    } catch (err: any) {
        console.error('saveAttendanceNote error:', err.message);
        return { success: false, error: err.message };
    }
}

export async function getClassAttendance(
    formId: number,
    streamId: number,
    date: string
): Promise<AttendanceRecord[]> {
    try {
        const { data: students } = await supabase
            .from('school_students')
            .select('id')
            .eq('form_id', formId)
            .eq('stream_id', streamId)
            .eq('status', 'Active');

        if (!students || students.length === 0) return [];
        const studentIds = students.map((s: any) => s.id);

        const { data, error } = await supabase
            .from('school_attendance')
            .select('*')
            .in('student_id', studentIds)
            .eq('attendance_date', date);

        if (error) throw error;
        return (data || []).map((r: any) => ({
            id: r.id,
            student_id: r.student_id,
            attendance_date: r.attendance_date,
            status: r.status as 'Present' | 'Absent' | 'Late',
            term_id: r.term_id,
            recorded_by: r.recorded_by,
            notes: r.notes,
        }));
    } catch (err: any) {
        console.error('getClassAttendance error:', err.message);
        return [];
    }
}

// ============================================================
// PHASE 1 ULTRA â€” CBC FUNCTIONS
// ============================================================

export async function getCBCAssessments(
    studentId: number,
    termId: number
): Promise<CBCAssessmentResult[]> {
    try {
        const { data, error } = await supabase
            .from('cbc_assessments')
            .select('*, school_subjects(subject_name)')
            .eq('student_id', studentId)
            .eq('term_id', termId)
            .order('assessed_at', { ascending: false })
            .limit(100);

        if (error) throw error;
        return (data || []).map((r: any) => ({
            id: r.id,
            student_id: r.student_id,
            subject_id: r.subject_id,
            subject_name: r.school_subjects?.subject_name || '',
            term_id: r.term_id,
            assessment_type: r.assessment_type as 'Formative' | 'Summative',
            task_name: r.task_name || '',
            rubric_level: r.rubric_level as CBCLevel,
            teacher_id: r.teacher_id,
            notes: r.notes,
            assessed_at: r.assessed_at,
        }));
    } catch (err: any) {
        console.error('getCBCAssessments error:', err.message);
        return [];
    }
}

export async function getCBCCompetencySummaries(
    studentId: number,
    termId: number
): Promise<CBCCompetencySummary[]> {
    try {
        // Query the REAL marks table (same as web app cbc-report-cards page)
        const { data, error } = await supabase
            .from('cbc_mark_scores')
            .select('*, school_subjects(id, subject_name)')
            .eq('student_id', studentId)
            .eq('term_id', termId);

        if (error) throw error;
        const rows = data || [];

        // Group by subject_id (same logic as web app)
        const grouped: Record<number, any[]> = {};
        for (const row of rows) {
            const sid = row.subject_id;
            if (!grouped[sid]) grouped[sid] = [];
            grouped[sid].push(row);
        }

        const LEVELS = ['EE', 'ME', 'AE', 'BE'] as const;
        const WEIGHTS: Record<string, number> = { EE: 4, ME: 3, AE: 2, BE: 1 };
        const NUM_TO_LEVEL: Record<number, CBCLevel> = { 4: 'EE', 3: 'ME', 2: 'AE', 1: 'BE' };

        // Compute mode of rubric levels for formative/summative
        const modeLevel = (items: any[]): CBCLevel | null => {
            if (!items.length) return null;
            const counts: Record<string, number> = {};
            items.forEach(i => { if (i.rubric_level) counts[i.rubric_level] = (counts[i.rubric_level] || 0) + 1; });
            let best: string | null = null, bestC = 0;
            for (const lvl of LEVELS) {
                if ((counts[lvl] || 0) > bestC) { best = lvl; bestC = counts[lvl] || 0; }
            }
            return best as CBCLevel | null;
        };

        let idx = 1;
        return Object.entries(grouped).map(([subjectIdStr, group]) => {
            const subjectId = Number(subjectIdStr);
            const subjectName = group[0]?.school_subjects?.subject_name || '';
            const formative = group.filter((g: any) => g.assessment_type === 'Formative' && g.rubric_level);
            const summative = group.filter((g: any) => g.assessment_type === 'Summative' && g.rubric_level);

            const fLevel = modeLevel(formative);
            const sLevel = modeLevel(summative);

            // Overall: 60% summative + 40% formative (same as web)
            let overall: CBCLevel | null = null;
            if (fLevel && sLevel) {
                const w = Math.round((WEIGHTS[sLevel] || 0) * 0.6 + (WEIGHTS[fLevel] || 0) * 0.4);
                overall = NUM_TO_LEVEL[Math.max(1, Math.min(4, w))] || 'BE';
            } else {
                overall = sLevel || fLevel;
            }

            return {
                id: idx++,
                student_id: studentId,
                subject_id: subjectId,
                subject_name: subjectName,
                term_id: termId,
                formative_level: fLevel,
                summative_level: sLevel,
                overall_level: overall,
                formative_count: formative.length,
                last_computed_at: new Date().toISOString(),
            };
        });
    } catch (err: any) {
        console.error('getCBCCompetencySummaries error:', err.message);
        return [];
    }
}


export async function saveCBCMarks(
    records: CBCMarkInput[]
): Promise<{ success: boolean; error?: string }> {
    try {
        for (const record of records) {
            const { error } = await supabase
                .from('cbc_assessments')
                .upsert(
                    {
                        student_id: record.student_id,
                        subject_id: record.subject_id,
                        term_id: record.term_id,
                        assessment_type: record.assessment_type,
                        task_name: record.task_name,
                        rubric_level: record.rubric_level,
                        teacher_id: record.teacher_id,
                        assessed_at: new Date().toISOString(),
                    },
                    { onConflict: 'student_id,subject_id,term_id,assessment_type,task_name' }
                );
            if (error) return { success: false, error: error.message };
        }
        return { success: true };
    } catch (err: any) {
        console.error('saveCBCMarks error:', err.message);
        return { success: false, error: err.message };
    }
}

export async function getCBCReportCard(
    studentId: number,
    termId: number
): Promise<CBCReportCard | null> {
    try {
        const [summaries, termData] = await Promise.all([
            getCBCCompetencySummaries(studentId, termId),
            supabase.from('school_terms').select('term_name').eq('id', termId).single(),
        ]);
        return {
            student_id: studentId,
            term_id: termId,
            term_name: termData.data?.term_name || '',
            subjects: summaries,
        };
    } catch (err: any) {
        console.error('getCBCReportCard error:', err.message);
        return null;
    }
}

export async function getCBCStudentsForSubject(
    subjectId: number,
    formId: number,
    streamId: number,
    termId: number
): Promise<{ student_id: number; student_name: string; admission_number: string; current_level: CBCLevel | null }[]> {
    try {
        let query = supabase
            .from('school_students')
            .select('id, first_name, last_name, admission_number')
            .eq('form_id', formId)
            .eq('status', 'Active')
            .order('first_name');

        if (streamId > 0) query = query.eq('stream_id', streamId);

        const { data: students } = await query;
        if (!students || students.length === 0) return [];

        const studentIds = students.map((s: any) => s.id);
        const { data: existing } = await supabase
            .from('cbc_assessments')
            .select('student_id, rubric_level, assessment_type')
            .eq('subject_id', subjectId)
            .eq('term_id', termId)
            .in('student_id', studentIds)
            .order('assessed_at', { ascending: false });

        const latestMap = new Map<number, CBCLevel>();
        (existing || []).forEach((r: any) => {
            if (!latestMap.has(r.student_id)) {
                latestMap.set(r.student_id, r.rubric_level as CBCLevel);
            }
        });

        return students.map((s: any) => ({
            student_id: s.id,
            student_name: `${s.first_name} ${s.last_name}`,
            admission_number: s.admission_number || '',
            current_level: latestMap.get(s.id) || null,
        }));
    } catch (err: any) {
        console.error('getCBCStudentsForSubject error:', err.message);
        return [];
    }
}

// ============================================================
// PHASE 1 ULTRA â€” HEALTH & LEAVE-OUT FUNCTIONS
// ============================================================

export async function getStudentHealthRecord(
    studentId: number
): Promise<{ record: HealthRecord | null; allergies: HealthAllergy[]; clinicVisits: ClinicVisit[] }> {
    try {
        const [recordRes, clinicRes] = await Promise.all([
            supabase
                .from('school_health_records')
                .select('*')
                .eq('student_id', studentId)
                .maybeSingle(),
            supabase
                .from('school_clinic_visits')
                .select('*')
                .eq('student_id', studentId)
                .order('visit_date', { ascending: false })
                .limit(50),
        ]);

        // school_health_allergies may not exist â€” skip silently
        let allergies: HealthAllergy[] = [];
        try {
            const allergiesRes = await supabase
                .from('school_health_allergies')
                .select('*')
                .eq('student_id', studentId)
                .order('id');
            allergies = (allergiesRes.data || []) as HealthAllergy[];
        } catch { /* table may not exist */ }

        return {
            record: recordRes.data as HealthRecord | null,
            allergies,
            clinicVisits: (clinicRes.data || []) as ClinicVisit[],
        };
    } catch (err: any) {
        console.error('getStudentHealthRecord error:', err.message);
        return { record: null, allergies: [], clinicVisits: [] };
    }
}

export async function getStudentLeaveOuts(
    studentId: number
): Promise<LeaveOutRecord[]> {
    try {
        const { data, error } = await supabase
            .from('school_leave_outs')
            .select('*')
            .eq('student_id', studentId)
            .order('time_left', { ascending: false })
            .limit(100);

        if (error) throw error;
        return (data || []).map((r: any) => ({
            id: r.id,
            student_id: r.student_id,
            reason: r.reason || '',
            reason_details: r.reason_details,
            teacher_name: r.teacher_name || null,
            class_teacher_id: r.class_teacher_id || null,
            time_left: r.time_left,
            time_returned: r.time_returned,
            status: r.status || 'Pending',
            sms_sent: r.sms_sent || false,
            sms_phone: r.sms_phone || null,
            qr_code: r.qr_code,
            created_at: r.created_at,
            created_by: r.created_by || null,
            leave_days: r.leave_days ? Number(r.leave_days) : null,
            expected_return: r.expected_return || null,
            authorized_by: r.authorized_by || null,
        }));
    } catch (err: any) {
        console.error('getStudentLeaveOuts error:', err.message);
        return [];
    }
}

// ============================================================
// PHASE 1 ULTRA â€” NOTIFICATION FUNCTIONS
// ============================================================

export async function getPortalNotifications(
    portalUserId: number
): Promise<PortalNotification[]> {
    try {
        const { data, error } = await supabase
            .from('school_portal_notifications')
            .select('*')
            .eq('portal_user_id', portalUserId)
            .order('created_at', { ascending: false })
            .limit(100);

        if (error) throw error;
        return (data || []) as PortalNotification[];
    } catch (err: any) {
        console.error('getPortalNotifications error:', err.message);
        return [];
    }
}

export async function getUnreadNotificationCount(
    portalUserId: number
): Promise<number> {
    try {
        const { count, error } = await supabase
            .from('school_portal_notifications')
            .select('id', { count: 'exact', head: true })
            .eq('portal_user_id', portalUserId)
            .eq('is_read', false);

        if (error) throw error;
        return count || 0;
    } catch (err: any) {
        console.error('getUnreadNotificationCount error:', err.message);
        return 0;
    }
}

export async function markNotificationRead(
    notificationId: number
): Promise<void> {
    try {
        await supabase
            .from('school_portal_notifications')
            .update({ is_read: true })
            .eq('id', notificationId);
    } catch (err: any) {
        console.error('markNotificationRead error:', err.message);
    }
}

export async function markAllNotificationsRead(
    portalUserId: number
): Promise<void> {
    try {
        await supabase
            .from('school_portal_notifications')
            .update({ is_read: true })
            .eq('portal_user_id', portalUserId)
            .eq('is_read', false);
    } catch (err: any) {
        console.error('markAllNotificationsRead error:', err.message);
    }
}

// ============================================================
// PHASE 1 ULTRA â€” HOMEWORK FUNCTIONS
// ============================================================

export async function getHomeworkWithSubmissions(
    formId: number,
    studentId: number
): Promise<HomeworkWithSubmission[]> {
    try {
        let hwQuery = supabase
            .from('school_homework')
            .select(`
                id, title, description, due_date, status, created_at,
                school_subjects(subject_name),
                school_teachers(first_name, last_name)
            `)
            .order('due_date', { ascending: true })
            .limit(100);

        if (formId > 0) {
            hwQuery = hwQuery.eq('form_id', formId);
        }

        const [{ data, error }, subRes] = await Promise.all([
            hwQuery,
            studentId > 0
                ? supabase
                      .from('school_homework_submissions')
                      .select('id, homework_id, student_id, submitted_at, status, remarks, acknowledged_by_parent')
                      .eq('student_id', studentId)
                : Promise.resolve({ data: [], error: null }),
        ]);

        if (error) throw error;

        const subMap = new Map<number, any>();
        ((subRes as any)?.data || []).forEach((s: any) => {
            subMap.set(Number(s.homework_id), s);
        });

        const today = new Date().toISOString().split('T')[0];

        return (data || []).map((h: any) => {
            const submission = subMap.get(Number(h.id)) || null;
            const isOverdue = h.due_date && h.due_date < today && !submission;

            return {
                id: h.id,
                title: h.title || 'Untitled',
                description: h.description || '',
                subject_name: h.school_subjects?.subject_name || 'General',
                due_date: h.due_date || '',
                teacher_name: h.school_teachers
                    ? `${h.school_teachers.first_name} ${h.school_teachers.last_name}`
                    : 'Teacher',
                status: isOverdue ? 'Overdue' : h.status || 'Active',
                submission_id: submission?.id || null,
                submitted_at: submission?.submitted_at || null,
                submission_status: submission ? 'Submitted' : 'Not Submitted',
                acknowledged_by_parent: Boolean(submission?.acknowledged_by_parent),
                remarks: submission?.remarks || null,
            };
        });
    } catch (err: any) {
        console.error('getHomeworkWithSubmissions error:', err.message);
        return [];
    }
}

export async function submitHomeworkCompletion(
    homeworkId: number,
    studentId: number,
    remarks?: string
): Promise<{ success: boolean; submissionId?: number; error?: string }> {
    try {
        const nowIso = new Date().toISOString();
        const { data, error } = await supabase
            .from('school_homework_submissions')
            .upsert(
                {
                    homework_id: homeworkId,
                    student_id: studentId,
                    status: 'Submitted',
                    submitted_at: nowIso,
                    remarks: remarks?.trim() || null,
                },
                { onConflict: 'homework_id,student_id' }
            )
            .select('id')
            .single();

        if (error) return { success: false, error: error.message };
        return { success: true, submissionId: data?.id };
    } catch (err: any) {
        console.error('submitHomeworkCompletion error:', err.message);
        return { success: false, error: err.message };
    }
}

export async function acknowledgeHomework(
    submissionId: number
): Promise<{ success: boolean; error?: string }> {
    try {
        const { error } = await supabase
            .from('school_homework_submissions')
            .update({ acknowledged_by_parent: true })
            .eq('id', submissionId);
        if (error) return { success: false, error: error.message };
        return { success: true };
    } catch (err: any) {
        console.error('acknowledgeHomework error:', err.message);
        return { success: false, error: err.message };
    }
}

export async function createHomework(
    data: HomeworkInput
): Promise<{ success: boolean; error?: string }> {
    try {
        const { error } = await supabase
            .from('school_homework')
            .insert([{
                subject_id: data.subject_id,
                form_id: data.form_id,
                stream_id: data.stream_id || null,
                teacher_id: data.teacher_id,
                title: data.title,
                description: data.description || null,
                due_date: data.due_date,
                term_id: data.term_id,
                status: 'Active',
            }]);

        if (error) return { success: false, error: error.message };
        return { success: true };
    } catch (err: any) {
        console.error('createHomework error:', err.message);
        return { success: false, error: err.message };
    }
}

export async function getTeacherHomework(
    teacherId: number
): Promise<any[]> {
    try {
        const { data, error } = await supabase
            .from('school_homework')
            .select('*, school_subjects(subject_name), school_forms(form_name)')
            .eq('teacher_id', teacherId)
            .order('created_at', { ascending: false })
            .limit(10);

        if (error) throw error;
        return data || [];
    } catch (err: any) {
        console.error('getTeacherHomework error:', err.message);
        return [];
    }
}

// ============================================================
// PHASE 1 ULTRA â€” TIMETABLE, REPORT CARD, ANNOUNCEMENTS, EXPORTS, M-PESA
// ============================================================

export async function getStudentTimetable(
    formId: number,
    streamId: number
): Promise<TimetableEntry[]> {
    try {
        // Build query â€” fetch entries for this form+stream, OR entries with no stream (shared)
        let query = supabase
            .from('school_timetable_entries')
            .select(`
                id, day_of_week, period_id, room, is_double, stream_id,
                school_timetable_periods(id, period_name, start_time, end_time, period_type),
                school_subjects(id, subject_name),
                school_teachers(id, first_name, last_name)
            `)
            .eq('form_id', formId)
            .order('day_of_week')
            .order('period_id');

        // If student has a stream, fetch their stream entries + any null-stream (whole-class) entries
        if (streamId) {
            query = query.or(`stream_id.eq.${streamId},stream_id.is.null`);
        }

        const { data, error } = await query;

        if (error) throw error;

        return (data || []).map((e: any) => ({
            id: e.id,
            day_of_week: e.day_of_week,
            period_id: e.period_id,
            period_name: e.school_timetable_periods?.period_name || '',
            start_time: e.school_timetable_periods?.start_time || '',
            end_time: e.school_timetable_periods?.end_time || '',
            period_type: e.school_timetable_periods?.period_type || 'lesson',
            subject_name: e.school_subjects?.subject_name || null,
            form_name: null,
            stream_name: null,
            room: e.room,
            is_double: e.is_double,
            teacher_name: e.school_teachers
                ? `${e.school_teachers.first_name} ${e.school_teachers.last_name}`
                : null,
        }));
    } catch (err: any) {
        console.error('getStudentTimetable error:', err.message);
        return [];
    }
}

export async function getReportCardDelivery(
    studentId: number,
    termId: number
): Promise<ReportCardDelivery | null> {
    try {
        const { data, error } = await supabase
            .from('school_report_card_deliveries')
            .select('*')
            .eq('student_id', studentId)
            .eq('term_id', termId)
            .limit(1)
            .maybeSingle();

        if (error) throw error;
        return data as ReportCardDelivery | null;
    } catch (err: any) {
        console.error('getReportCardDelivery error:', err.message);
        return null;
    }
}

export async function markReportCardViewed(
    studentId: number,
    termId: number
): Promise<void> {
    try {
        await supabase
            .from('school_report_card_deliveries')
            .update({
                parent_viewed: true,
                parent_viewed_at: new Date().toISOString(),
            })
            .eq('student_id', studentId)
            .eq('term_id', termId);
    } catch (err: any) {
        console.error('markReportCardViewed error:', err.message);
    }
}

// â”€â”€ Release Gate â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
// Checks school_report_releases to see if HOD/Principal released results
// for a given term, exam type, and optionally a specific form
export async function isResultsReleased(
    termId: number,
    examType: string,
    formId?: number
): Promise<{ released: boolean; message: string }> {
    try {
        // Check global release (form_id IS NULL) OR per-form release
        let query = supabase
            .from('school_report_releases')
            .select('is_released, release_message')
            .eq('term_id', termId)
            .eq('exam_type', examType)
            .eq('is_released', true);

        if (formId) {
            // Match either global (form_id null) or this specific form
            query = query.or(`form_id.is.null,form_id.eq.${formId}`);
        } else {
            query = query.is('form_id', null);
        }

        const { data } = await query.limit(1).maybeSingle();
        if (data) {
            return { released: true, message: data.release_message || '' };
        }
        return { released: false, message: 'Results have not been released yet. Please wait for the school to publish results.' };
    } catch (err: any) {
        console.error('isResultsReleased error:', err.message);
        // Fail-open: if network error, allow viewing
        return { released: true, message: '' };
    }
}

export async function getStudentDetail(
    studentId: number
): Promise<StudentDetail | null> {
    try {
        const { data, error } = await supabase
            .from('school_students')
            .select(`
                id, admission_number, first_name, last_name, gender, photo_url,
                form_id, guardian_name, guardian_phone,
                school_forms(form_name),
                school_streams(stream_name)
            `)
            .eq('id', studentId)
            .single();

        if (error) throw error;
        return {
            id: data.id,
            admission_number: data.admission_number,
            first_name: data.first_name,
            last_name: data.last_name,
            gender: data.gender,
            photo_url: data.photo_url,
            form_name: (data as any).school_forms?.form_name || '',
            stream_name: (data as any).school_streams?.stream_name || '',
            guardian_name: data.guardian_name,
            guardian_phone: data.guardian_phone,
            form_id: data.form_id,
        };
    } catch (err: any) {
        console.error('getStudentDetail error:', err.message);
        return null;
    }
}

export async function getExamTypes(): Promise<ExamType[]> {
    try {
        const { data, error } = await supabase
            .from('school_exam_types')
            .select('id, exam_name, exam_code, year')
            .eq('is_active', true)
            .order('year', { ascending: false })
            .limit(50);

        if (error) throw error;
        return (data || []) as ExamType[];
    } catch (err: any) {
        console.error('getExamTypes error:', err.message);
        return [];
    }
}

export async function publishAnnouncement(
    data: AnnouncementInput
): Promise<{ success: boolean; count: number; error?: string }> {
    try {
        let query = supabase
            .from('school_portal_users')
            .select('id')
            .eq('is_active', true);

        // Filter by audience â€” 'all' means parents + students + teachers
        if (data.audience === 'parents') {
            query = query.eq('user_type', 'parent');
        } else if (data.audience === 'students') {
            query = query.eq('user_type', 'student');
        } else if (data.audience === 'teachers') {
            query = query.eq('user_type', 'teacher');
        }
        // 'all' = no user_type filter â†’ sends to everyone

        const { data: users, error: usersError } = await query;
        if (usersError) return { success: false, count: 0, error: usersError.message };
        if (!users || users.length === 0) return { success: true, count: 0 };

        const notifications = users.map((u: any) => ({
            portal_user_id: u.id,
            title: data.title,
            message: data.message,
            type: 'announcement',
            is_read: false,
        }));

        // Insert in batches of 100
        const batchSize = 100;
        for (let i = 0; i < notifications.length; i += batchSize) {
            const batch = notifications.slice(i, i + batchSize);
            const { error: insertError } = await supabase
                .from('school_portal_notifications')
                .insert(batch);
            if (insertError) return { success: false, count: 0, error: insertError.message };
        }

        return { success: true, count: notifications.length };
    } catch (err: any) {
        console.error('publishAnnouncement error:', err.message);
        return { success: false, count: 0, error: err.message };
    }
}

export async function exportNEMISData(): Promise<NEMISStudent[]> {
    try {
        const { data, error } = await supabase
            .from('school_students')
            .select(`
                admission_number, first_name, last_name, date_of_birth, gender,
                nemis_no, birth_cert_no,
                school_forms(form_name),
                school_streams(stream_name)
            `)
            .eq('status', 'Active')
            .order('form_id')
            .order('last_name');

        if (error) throw error;
        return (data || []).map((s: any) => ({
            admission_number: s.admission_number || '',
            first_name: s.first_name || '',
            last_name: s.last_name || '',
            date_of_birth: s.date_of_birth,
            gender: s.gender,
            nemis_no: s.nemis_no,
            birth_cert_no: s.birth_cert_no,
            form_name: s.school_forms?.form_name || '',
            stream_name: s.school_streams?.stream_name || '',
        }));
    } catch (err: any) {
        console.error('exportNEMISData error:', err.message);
        return [];
    }
}

export async function exportKCSEMarks(
    formId: number,
    examTypeId: number
): Promise<KCSEMarkRow[]> {
    try {
        const { data: examType } = await supabase
            .from('school_exam_types')
            .select('exam_name, exam_code')
            .eq('id', examTypeId)
            .single();

        const { data, error } = await supabase
            .from('school_exam_marks')
            .select(`
                score, grade,
                school_students!inner(admission_number, first_name, last_name, form_id),
                school_subjects(subject_name)
            `)
            .eq('school_students.form_id', formId)
            .eq('exam_type', examType?.exam_code || examType?.exam_name || '')
            .order('school_students.last_name');

        if (error) throw error;
        return (data || []).map((r: any) => ({
            admission_number: r.school_students?.admission_number || '',
            student_name: r.school_students
                ? `${r.school_students.first_name} ${r.school_students.last_name}`
                : '',
            subject_name: r.school_subjects?.subject_name || '',
            score: r.score,
            grade: r.grade,
        }));
    } catch (err: any) {
        console.error('exportKCSEMarks error:', err.message);
        return [];
    }
}

export async function initiateSTKPush(
    params: STKPushParams
): Promise<{ checkoutRequestId: string | null; error: string | null }> {
    try {
        const normalized = normalizePhone(params.phone);
        if (!normalized) return { checkoutRequestId: null, error: 'Invalid phone number' };

        const payload = {
            phone: normalized,
            amount: Math.round(params.amount),
            accountReference: `APSIMS-${params.studentId}`,
            transactionDesc: params.description || 'School Fee Payment',
            studentId: params.studentId,
        };

        const response = await fetch(`${SCHOOL_API_BASE}/api/payments/mpesa-stk`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
        });

        const result = await response.json();
        if (!response.ok || result.error) {
            return { checkoutRequestId: null, error: result.error || 'STK Push failed' };
        }

        return {
            checkoutRequestId: result.checkoutRequestId || result.CheckoutRequestID || null,
            error: null,
        };
    } catch (err: any) {
        return { checkoutRequestId: null, error: 'Network error â€” please try again' };
    }
}

export async function pollSTKStatus(
    checkoutRequestId: string
): Promise<{ status: string; receipt?: string }> {
    try {
        // Use server API â€” avoids RLS which blocks anon reads on school_mpesa_transactions
        const res = await fetch(
            `${SCHOOL_API_BASE}/api/mpesa/stk-status?checkoutId=${encodeURIComponent(checkoutRequestId)}`
        );
        if (!res.ok) return { status: 'pending' };
        const data = await res.json();

        if (data.ResultCode === '0') {
            // Trigger record-mpesa directly to guarantee fee is saved
            await fetch(`${SCHOOL_API_BASE}/api/payments/record-mpesa`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ checkoutId: checkoutRequestId })
            });
            return { status: 'success', receipt: data.MpesaReceiptNumber || undefined };
        }
        if (data.ResultCode && data.ResultCode !== '0') return { status: 'failed' };
        return { status: data.status || 'pending' };
    } catch {
        return { status: 'pending' };
    }
}

export async function getClassPerformance(
    subjectId: number,
    formId: number,
    streamId: number
): Promise<{ studentId: number; studentName: string; score: number; grade: string }[]> {
    try {
        const term = await getCurrentTerm();
        if (!term) return [];

        let studentQuery = supabase
            .from('school_students')
            .select('id, first_name, last_name')
            .eq('form_id', formId)
            .eq('status', 'Active');

        if (streamId > 0) studentQuery = studentQuery.eq('stream_id', streamId);

        const { data: students } = await studentQuery;
        if (!students || students.length === 0) return [];

        const studentIds = students.map((s: any) => s.id);
        const { data: marks } = await supabase
            .from('school_exam_marks')
            .select('student_id, score, grade')
            .eq('subject_id', subjectId)
            .eq('term_id', term.id)
            .in('student_id', studentIds);

        const marksMap = new Map<number, { score: number; grade: string }>();
        (marks || []).forEach((m: any) => {
            if (!marksMap.has(m.student_id)) {
                marksMap.set(m.student_id, { score: Number(m.score || 0), grade: m.grade || '' });
            }
        });

        return students
            .filter((s: any) => marksMap.has(s.id))
            .map((s: any) => ({
                studentId: s.id,
                studentName: `${s.first_name} ${s.last_name}`,
                score: marksMap.get(s.id)!.score,
                grade: marksMap.get(s.id)!.grade,
            }))
            .sort((a, b) => b.score - a.score);
    } catch (err: any) {
        console.error('getClassPerformance error:', err.message);
        return [];
    }
}

// ============================================================
// PRINCIPAL DASHBOARD â€” DATA FUNCTIONS
// Ultra-robust reports for fees, academic, stores, library
// ============================================================

export interface PrincipalKPIs {
    totalStudents: number;
    totalTeachers: number;
    totalFeeExpected: number;
    totalFeeCollected: number;
    feeCollectionRate: number;
    attendanceRate: number;
    totalAttendanceToday: number;
    presentToday: number;
    avgAcademicScore: number;
    passRate: number;
    totalForms: number;
    totalStreams: number;
}

export async function getPrincipalDashboardKPIs(): Promise<PrincipalKPIs> {
    try {
        const term = await getCurrentTerm();
        const termId = term?.id || 0;
        const today = new Date().toISOString().split('T')[0];
        const currentYear = new Date().getFullYear();

        // Parallel queries for speed
        const [studentsRes, teachersRes, formsRes, streamsRes, feeStructRes, feePayRes, attendanceRes, marksRes] = await Promise.all([
            supabase.from('school_students').select('id', { count: 'exact', head: true }).eq('status', 'Active'),
            supabase.from('school_teachers').select('id, status'),
            supabase.from('school_forms').select('id', { count: 'exact', head: true }).eq('is_active', true),
            supabase.from('school_streams').select('id', { count: 'exact', head: true }).eq('is_active', true),
            supabase.from('school_fee_structures').select('amount').eq('year', currentYear),
            supabase.from('school_fee_payments').select('amount'),
            supabase.from('school_attendance').select('id, status').eq('attendance_date', today),
            supabase.from('school_exam_marks').select('score').eq('term_id', termId).not('score', 'is', null),
        ]);

        const totalStudents = studentsRes.count || 0;
        const totalTeachers = (teachersRes.data || []).filter(
            (t: any) => !t.status || String(t.status).toLowerCase() === 'active'
        ).length;
        const totalForms = formsRes.count || 0;
        const totalStreams = streamsRes.count || 0;

        // Fee calculations
        const feeStructures = feeStructRes.data || [];
        const totalFeeExpected = feeStructures.reduce((s: number, f: any) => s + (f.amount || 0), 0) * totalStudents / Math.max(feeStructures.length, 1);
        const feePayments = feePayRes.data || [];
        const totalFeeCollected = feePayments.reduce((s: number, p: any) => s + (p.amount || 0), 0);
        const feeCollectionRate = totalFeeExpected > 0 ? Math.round((totalFeeCollected / totalFeeExpected) * 100) : 0;

        // Attendance
        const attendanceRecords = attendanceRes.data || [];
        const totalAttendanceToday = attendanceRecords.length;
        const presentToday = attendanceRecords.filter((a: any) => a.status === 'Present' || a.status === 'Late').length;
        const attendanceRate = totalAttendanceToday > 0 ? Math.round((presentToday / totalAttendanceToday) * 100) : 0;

        // Academic
        const marks = marksRes.data || [];
        const scores = marks.map((m: any) => m.score).filter((s: any) => s != null);
        const avgAcademicScore = scores.length > 0 ? Math.round(scores.reduce((a: number, b: number) => a + b, 0) / scores.length) : 0;
        const passRate = scores.length > 0 ? Math.round((scores.filter((s: number) => s >= 50).length / scores.length) * 100) : 0;

        return {
            totalStudents, totalTeachers, totalFeeExpected, totalFeeCollected,
            feeCollectionRate, attendanceRate, totalAttendanceToday, presentToday,
            avgAcademicScore, passRate, totalForms, totalStreams,
        };
    } catch (err: any) {
        console.error('getPrincipalDashboardKPIs error:', err.message);
        return { totalStudents: 0, totalTeachers: 0, totalFeeExpected: 0, totalFeeCollected: 0, feeCollectionRate: 0, attendanceRate: 0, totalAttendanceToday: 0, presentToday: 0, avgAcademicScore: 0, passRate: 0, totalForms: 0, totalStreams: 0 };
    }
}

// â”€â”€ Finance Reports â”€â”€

export interface FeeCollectionByForm {
    formId: number;
    formName: string;
    studentCount: number;
    totalExpected: number;
    totalPaid: number;
    collectionRate: number;
}

export async function getFeeCollectionByForm(): Promise<FeeCollectionByForm[]> {
    try {
        const currentYear = new Date().getFullYear();
        const { data: forms } = await supabase.from('school_forms').select('id, form_name').eq('is_active', true).order('form_level');
        if (!forms) return [];

        const results: FeeCollectionByForm[] = [];
        for (const form of forms) {
            const { data: students } = await supabase.from('school_students').select('id').eq('form_id', form.id).eq('status', 'Active');
            const studentIds = (students || []).map((s: any) => s.id);
            if (studentIds.length === 0) { results.push({ formId: form.id, formName: form.form_name, studentCount: 0, totalExpected: 0, totalPaid: 0, collectionRate: 0 }); continue; }

            const { data: structures } = await supabase.from('school_fee_structures').select('amount').eq('form_id', form.id).eq('year', currentYear);
            const totalPerStudent = (structures || []).reduce((s: number, f: any) => s + (f.amount || 0), 0);
            const totalExpected = totalPerStudent * studentIds.length;

            const { data: payments } = await supabase.from('school_fee_payments').select('amount').in('student_id', studentIds);
            const totalPaid = (payments || []).reduce((s: number, p: any) => s + (p.amount || 0), 0);

            results.push({
                formId: form.id, formName: form.form_name, studentCount: studentIds.length,
                totalExpected, totalPaid, collectionRate: totalExpected > 0 ? Math.round((totalPaid / totalExpected) * 100) : 0,
            });
        }
        return results;
    } catch (err: any) { console.error('getFeeCollectionByForm error:', err.message); return []; }
}

export async function getRecentPayments(limit = 50): Promise<any[]> {
    try {
        const { data } = await supabase.from('school_fee_payments').select('*, school_students(first_name, last_name, admission_number)').order('payment_date', { ascending: false }).limit(limit);
        return (data || []).map((p: any) => ({
            ...p,
            student_name: p.school_students ? `${p.school_students.first_name} ${p.school_students.last_name}` : 'Unknown',
            admission_number: p.school_students?.admission_number || '',
        }));
    } catch { return []; }
}

export async function getTopDefaulters(limit = 20): Promise<any[]> {
    try {
        const currentYear = new Date().getFullYear();
        const { data: students } = await supabase.from('school_students').select('id, first_name, last_name, admission_number, form_id, school_forms(form_name)').eq('status', 'Active');
        if (!students) return [];

        const defaulters: any[] = [];
        for (const s of students) {
            const { data: structures } = await supabase.from('school_fee_structures').select('amount').eq('form_id', s.form_id).eq('year', currentYear);
            const expected = (structures || []).reduce((sum: number, f: any) => sum + (f.amount || 0), 0);
            const { data: payments } = await supabase.from('school_fee_payments').select('amount').eq('student_id', s.id);
            const paid = (payments || []).reduce((sum: number, p: any) => sum + (p.amount || 0), 0);
            const balance = expected - paid;
            if (balance > 0) {
                defaulters.push({
                    studentId: s.id, studentName: `${s.first_name} ${s.last_name}`,
                    admissionNumber: s.admission_number, formName: (s as any).school_forms?.form_name || '',
                    expected, paid, balance,
                });
            }
        }
        return defaulters.sort((a, b) => b.balance - a.balance).slice(0, limit);
    } catch { return []; }
}

export async function getPaymentMethodBreakdown(): Promise<{ method: string; total: number; count: number }[]> {
    try {
        const { data } = await supabase.from('school_fee_payments').select('payment_method, amount');
        if (!data) return [];
        const map = new Map<string, { total: number; count: number }>();
        data.forEach((p: any) => {
            const method = p.payment_method || 'Cash';
            const existing = map.get(method) || { total: 0, count: 0 };
            map.set(method, { total: existing.total + (p.amount || 0), count: existing.count + 1 });
        });
        return Array.from(map.entries()).map(([method, v]) => ({ method, ...v })).sort((a, b) => b.total - a.total);
    } catch { return []; }
}

// â”€â”€ Academic Reports â”€â”€

export interface SubjectMeanScore {
    subjectId: number;
    subjectName: string;
    meanScore: number;
    studentCount: number;
    passRate: number;
    gradeDistribution: { grade: string; count: number }[];
}

export async function getSubjectMeanScores(formId: number, termId: number): Promise<SubjectMeanScore[]> {
    try {
        const { data: students } = await supabase.from('school_students').select('id').eq('form_id', formId).eq('status', 'Active');
        if (!students || students.length === 0) return [];
        const studentIds = students.map((s: any) => s.id);

        const { data: marks } = await supabase.from('school_exam_marks').select('subject_id, score, grade, school_subjects(subject_name)').eq('term_id', termId).in('student_id', studentIds).not('score', 'is', null);
        if (!marks || marks.length === 0) return [];

        const subjectMap = new Map<number, { name: string; scores: number[]; grades: string[] }>();
        marks.forEach((m: any) => {
            const existing: { name: string; scores: number[]; grades: string[] } =
                subjectMap.get(m.subject_id) || { name: (m as any).school_subjects?.subject_name || 'Unknown', scores: [] as number[], grades: [] as string[] };
            existing.scores.push(m.score as number);
            if (m.grade) existing.grades.push(m.grade as string);
            subjectMap.set(m.subject_id, existing);
        });

        return Array.from(subjectMap.entries()).map(([subjectId, data]) => {
            const meanScore = Math.round(data.scores.reduce((a, b) => a + b, 0) / data.scores.length);
            const passRate = Math.round((data.scores.filter(s => s >= 50).length / data.scores.length) * 100);
            const gradeCount = new Map<string, number>();
            data.grades.forEach(g => gradeCount.set(g, (gradeCount.get(g) || 0) + 1));
            const gradeDistribution = Array.from(gradeCount.entries()).map(([grade, count]) => ({ grade, count })).sort((a, b) => a.grade.localeCompare(b.grade));
            return { subjectId, subjectName: data.name, meanScore, studentCount: data.scores.length, passRate, gradeDistribution };
        }).sort((a, b) => b.meanScore - a.meanScore);
    } catch (err: any) { console.error('getSubjectMeanScores error:', err.message); return []; }
}

export async function getCBCOverview(termId: number): Promise<{ subjectName: string; ee: number; me: number; ae: number; be: number; total: number }[]> {
    try {
        const { data } = await supabase.from('cbc_mark_scores').select('subject_id, rubric_level, school_subjects(subject_name)').eq('term_id', termId);
        if (!data) return [];
        const map = new Map<number, { name: string; ee: number; me: number; ae: number; be: number; total: number }>();
        data.forEach((r: any) => {
            const existing: { name: string; ee: number; me: number; ae: number; be: number; total: number } =
                map.get(r.subject_id) || { name: (r as any).school_subjects?.subject_name || 'Unknown', ee: 0, me: 0, ae: 0, be: 0, total: 0 };
            existing.total++;
            if (r.rubric_level === 'EE') existing.ee++;
            else if (r.rubric_level === 'ME') existing.me++;
            else if (r.rubric_level === 'AE') existing.ae++;
            else if (r.rubric_level === 'BE') existing.be++;
            map.set(r.subject_id, existing);
        });
        return Array.from(map.values())
            .map(v => ({ subjectName: v.name, ee: v.ee, me: v.me, ae: v.ae, be: v.be, total: v.total }))
            .sort((a, b) => a.subjectName.localeCompare(b.subjectName));
    } catch { return []; }
}

export async function getFormMeanScores(termId: number): Promise<{ formId: number; formName: string; meanScore: number; studentCount: number }[]> {
    try {
        const { data: forms } = await supabase.from('school_forms').select('id, form_name').eq('is_active', true).order('form_level');
        if (!forms) return [];
        const results: any[] = [];
        for (const form of forms) {
            const { data: students } = await supabase.from('school_students').select('id').eq('form_id', form.id).eq('status', 'Active');
            if (!students || students.length === 0) continue;
            const studentIds = students.map((s: any) => s.id);
            const { data: marks } = await supabase.from('school_exam_marks').select('score').eq('term_id', termId).in('student_id', studentIds).not('score', 'is', null);
            const scores = (marks || []).map((m: any) => m.score);
            if (scores.length > 0) {
                results.push({ formId: form.id, formName: form.form_name, meanScore: Math.round(scores.reduce((a: number, b: number) => a + b, 0) / scores.length), studentCount: scores.length });
            }
        }
        return results;
    } catch { return []; }
}

export async function getMarksEntryProgress(): Promise<{ teacherName: string; subjectName: string; formName: string; total: number; entered: number; percentage: number }[]> {
    try {
        const term = await getCurrentTerm();
        const termId = term?.id || 0;
        const { data: assignments } = await supabase.from('school_subject_teachers').select('subject_id, form_id, stream_id, school_subjects(subject_name), school_forms(form_name), school_teachers(first_name, last_name)');
        if (!assignments) return [];

        const results: any[] = [];
        for (const a of assignments) {
            const teacher = (a as any).school_teachers;
            const subject = (a as any).school_subjects;
            const form = (a as any).school_forms;
            if (!teacher || !subject || !form) continue;

            let studentQuery = supabase.from('school_students').select('id').eq('form_id', a.form_id).eq('status', 'Active');
            if (a.stream_id) studentQuery = studentQuery.eq('stream_id', a.stream_id);
            const { data: students } = await studentQuery;
            const total = (students || []).length;
            if (total === 0) continue;

            const studentIds = (students || []).map((s: any) => s.id);
            const { data: marks } = await supabase.from('school_exam_marks').select('student_id').eq('subject_id', a.subject_id).eq('term_id', termId).in('student_id', studentIds);
            const entered = new Set((marks || []).map((m: any) => m.student_id)).size;

            results.push({
                teacherName: `${teacher.first_name} ${teacher.last_name}`,
                subjectName: subject.subject_name, formName: form.form_name,
                total, entered, percentage: Math.round((entered / total) * 100),
            });
        }
        return results.sort((a, b) => a.percentage - b.percentage);
    } catch { return []; }
}

// â”€â”€ Stores Reports â”€â”€

export async function getStoresOverview(): Promise<{ totalItems: number; totalValue: number; lowStockCount: number; categories: { name: string; count: number; value: number }[] }> {
    try {
        const { data } = await supabase.from('school_store_items').select('*');
        if (!data) return { totalItems: 0, totalValue: 0, lowStockCount: 0, categories: [] };
        const totalItems = data.length;
        const totalValue = data.reduce((s: number, i: any) => s + ((i.quantity || 0) * (i.unit_price || 0)), 0);
        const lowStockCount = data.filter((i: any) => (i.quantity || 0) <= (i.reorder_level || 5)).length;
        const catMap = new Map<string, { count: number; value: number }>();
        data.forEach((i: any) => {
            const cat = i.category || 'General';
            const existing = catMap.get(cat) || { count: 0, value: 0 };
            catMap.set(cat, { count: existing.count + 1, value: existing.value + ((i.quantity || 0) * (i.unit_price || 0)) });
        });
        const categories = Array.from(catMap.entries()).map(([name, v]) => ({ name, ...v })).sort((a, b) => b.value - a.value);
        return { totalItems, totalValue, lowStockCount, categories };
    } catch { return { totalItems: 0, totalValue: 0, lowStockCount: 0, categories: [] }; }
}

export async function getLowStockItems(): Promise<any[]> {
    try {
        const { data } = await supabase.from('school_store_items').select('*').order('quantity', { ascending: true }).limit(30);
        return (data || []).filter((i: any) => (i.quantity || 0) <= (i.reorder_level || 5));
    } catch { return []; }
}

export async function getRecentStoreMovements(limit = 30): Promise<any[]> {
    try {
        const { data } = await supabase.from('school_store_transactions').select('*, school_store_items(item_name, category)').order('created_at', { ascending: false }).limit(limit);
        return data || [];
    } catch { return []; }
}

// â”€â”€ Library Reports â”€â”€

export async function getLibraryOverview(): Promise<{ totalBooks: number; checkedOut: number; available: number; overdueCount: number; categories: { name: string; count: number }[] }> {
    try {
        const { data: books } = await supabase.from('school_library_books').select('*');
        if (!books) return { totalBooks: 0, checkedOut: 0, available: 0, overdueCount: 0, categories: [] };
        const totalBooks = books.length;
        const checkedOut = books.filter((b: any) => b.status === 'Checked Out' || b.is_borrowed === true).length;
        const available = totalBooks - checkedOut;
        const { count: overdueCount } = await supabase.from('school_library_transactions').select('id', { count: 'exact', head: true }).eq('status', 'Overdue');
        const catMap = new Map<string, number>();
        books.forEach((b: any) => { const cat = b.category || b.genre || 'General'; catMap.set(cat, (catMap.get(cat) || 0) + 1); });
        const categories = Array.from(catMap.entries()).map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count);
        return { totalBooks, checkedOut, available, overdueCount: overdueCount || 0, categories };
    } catch { return { totalBooks: 0, checkedOut: 0, available: 0, overdueCount: 0, categories: [] }; }
}

export async function getOverdueBooks(limit = 30): Promise<any[]> {
    try {
        const { data } = await supabase.from('school_library_transactions').select('*, school_students(first_name, last_name, admission_number), school_library_books(title, author)').eq('status', 'Overdue').order('due_date', { ascending: true }).limit(limit);
        return data || [];
    } catch { return []; }
}

export async function getRecentLibraryTransactions(limit = 30): Promise<any[]> {
    try {
        const { data } = await supabase.from('school_library_transactions').select('*, school_students(first_name, last_name), school_library_books(title, author)').order('created_at', { ascending: false }).limit(limit);
        return data || [];
    } catch { return []; }
}

// ============================================================
// PRINCIPAL â€” INCOME, EXPENSES, EVENTS & TEACHER PERFORMANCE
// ============================================================

export async function getSchoolExpenses(limit = 50): Promise<any[]> {
    try {
        // Try school_expenses first, fallback to expenses table
        let data: any[] = [];
        const { data: schoolExp } = await supabase.from('school_expenses').select('*').order('expense_date', { ascending: false }).limit(limit);
        if (schoolExp && schoolExp.length > 0) { data = schoolExp; }
        else {
            const { data: genExp } = await supabase.from('expenses').select('*').order('expense_date', { ascending: false }).limit(limit);
            data = genExp || [];
        }
        return data;
    } catch { return []; }
}

export async function getExpenseSummary(): Promise<{ totalExpenses: number; byCategory: { category: string; total: number; count: number }[]; monthlyTrend: { month: string; total: number }[] }> {
    try {
        let data: any[] = [];
        const { data: schoolExp } = await supabase.from('school_expenses').select('*');
        if (schoolExp && schoolExp.length > 0) { data = schoolExp; }
        else {
            const { data: genExp } = await supabase.from('expenses').select('*');
            data = genExp || [];
        }

        const totalExpenses = data.reduce((s: number, e: any) => s + (e.amount || 0), 0);

        // By category
        const catMap = new Map<string, { total: number; count: number }>();
        data.forEach((e: any) => {
            const cat = e.category || e.expense_type || 'General';
            const existing = catMap.get(cat) || { total: 0, count: 0 };
            catMap.set(cat, { total: existing.total + (e.amount || 0), count: existing.count + 1 });
        });
        const byCategory = Array.from(catMap.entries()).map(([category, v]) => ({ category, ...v })).sort((a, b) => b.total - a.total);

        // Monthly trend (last 6 months)
        const monthMap = new Map<string, number>();
        data.forEach((e: any) => {
            const d = new Date(e.expense_date || e.created_at);
            if (!isNaN(d.getTime())) {
                const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
                monthMap.set(key, (monthMap.get(key) || 0) + (e.amount || 0));
            }
        });
        const monthlyTrend = Array.from(monthMap.entries())
            .map(([month, total]) => ({ month, total }))
            .sort((a, b) => a.month.localeCompare(b.month))
            .slice(-6);

        return { totalExpenses, byCategory, monthlyTrend };
    } catch { return { totalExpenses: 0, byCategory: [], monthlyTrend: [] }; }
}

export async function getIncomeVsExpenses(): Promise<{ totalIncome: number; totalExpenses: number; netProfit: number }> {
    try {
        // Income from fee payments
        const { data: payments } = await supabase.from('school_fee_payments').select('amount');
        const totalIncome = (payments || []).reduce((s: number, p: any) => s + (p.amount || 0), 0);

        // Expenses
        let expData: any[] = [];
        const { data: schoolExp } = await supabase.from('school_expenses').select('amount');
        if (schoolExp && schoolExp.length > 0) { expData = schoolExp; }
        else {
            const { data: genExp } = await supabase.from('expenses').select('amount');
            expData = genExp || [];
        }
        const totalExpenses = expData.reduce((s: number, e: any) => s + (e.amount || 0), 0);

        return { totalIncome, totalExpenses, netProfit: totalIncome - totalExpenses };
    } catch { return { totalIncome: 0, totalExpenses: 0, netProfit: 0 }; }
}

// â”€â”€ Upcoming Events â”€â”€

export async function getUpcomingEvents(limit = 10): Promise<any[]> {
    try {
        const today = new Date().toISOString().split('T')[0];
        // Try school_events table
        const { data } = await supabase.from('school_events')
            .select('*')
            .gte('event_date', today)
            .order('event_date', { ascending: true })
            .limit(limit);
        return data || [];
    } catch { return []; }
}

// â”€â”€ Teacher Performance â”€â”€

export interface TeacherPerformance {
    teacherId: number;
    teacherName: string;
    subjectsAssigned: number;
    totalStudents: number;
    marksEntered: number;
    entryRate: number;
    avgStudentScore: number;
}

export async function getTeacherPerformanceReport(): Promise<TeacherPerformance[]> {
    try {
        const term = await getCurrentTerm();
        const termId = term?.id || 0;

        const { data: rawTeachers } = await supabase.from('school_teachers').select('id, first_name, last_name, status');
        const teachers = (rawTeachers || []).filter((t: any) => !t.status || String(t.status).toLowerCase() === 'active');
        if (teachers.length === 0) return [];

        const results: TeacherPerformance[] = [];

        for (const t of teachers) {
            const { data: assignments } = await supabase.from('school_subject_teachers')
                .select('subject_id, form_id, stream_id')
                .eq('teacher_id', t.id);

            if (!assignments || assignments.length === 0) continue;

            let totalStudents = 0;
            let totalMarksEntered = 0;
            let allScores: number[] = [];

            for (const a of assignments) {
                let studentQuery = supabase.from('school_students').select('id').eq('form_id', a.form_id).eq('status', 'Active');
                if (a.stream_id) studentQuery = studentQuery.eq('stream_id', a.stream_id);
                const { data: students } = await studentQuery;
                const sids = (students || []).map((s: any) => s.id);
                totalStudents += sids.length;

                if (sids.length > 0 && termId > 0) {
                    const { data: marks } = await supabase.from('school_exam_marks')
                        .select('student_id, score')
                        .eq('subject_id', a.subject_id)
                        .eq('term_id', termId)
                        .in('student_id', sids);
                    const uniqueStudents = new Set((marks || []).map((m: any) => m.student_id));
                    totalMarksEntered += uniqueStudents.size;
                    (marks || []).forEach((m: any) => { if (m.score != null) allScores.push(m.score); });
                }
            }

            const entryRate = totalStudents > 0 ? Math.round((totalMarksEntered / totalStudents) * 100) : 0;
            const avgStudentScore = allScores.length > 0 ? Math.round(allScores.reduce((a, b) => a + b, 0) / allScores.length) : 0;

            results.push({
                teacherId: t.id,
                teacherName: `${t.first_name} ${t.last_name}`,
                subjectsAssigned: assignments.length,
                totalStudents, marksEntered: totalMarksEntered,
                entryRate, avgStudentScore,
            });
        }

        return results.sort((a, b) => b.entryRate - a.entryRate);
    } catch (err: any) { console.error('getTeacherPerformanceReport error:', err.message); return []; }
}


export interface LinkedChildSummary {
    id: number;
    full_name: string;
    admission_number: string;
    form_id: number;
    form_name: string;
    stream_id: number;
    stream_name: string;
}

export async function getParentLinkedChildren(
    session: UserSession | null
): Promise<LinkedChildSummary[]> {
    if (!session) return [];
    const results: LinkedChildSummary[] = [];
    const seen = new Set<number>();

    const appendStudent = async (s: any) => {
        if (!s || seen.has(Number(s.id))) return;
        seen.add(Number(s.id));
        const [{ data: frm }, { data: strm }] = await Promise.all([
            s.form_id
                ? supabase.from('school_forms').select('form_name').eq('id', s.form_id).maybeSingle()
                : Promise.resolve({ data: null }),
            s.stream_id
                ? supabase.from('school_streams').select('stream_name').eq('id', s.stream_id).maybeSingle()
                : Promise.resolve({ data: null }),
        ]);
        results.push({
            id: Number(s.id),
            full_name: `${s.first_name || ''} ${s.last_name || ''}`.trim() || session.student_name || 'Student',
            admission_number: s.admission_number || '',
            form_id: Number(s.form_id || 0),
            form_name: frm?.form_name || '',
            stream_id: Number(s.stream_id || 0),
            stream_name: strm?.stream_name || '',
        });
    };

    try {
        if (session.portal_user_id) {
            try {
                const { data: links } = await supabase
                    .from('school_parent_students')
                    .select('student_id')
                    .eq('portal_user_id', session.portal_user_id);
                const ids = (links || []).map((l: any) => l.student_id).filter(Boolean);
                if (ids.length > 0) {
                    const { data: studs } = await supabase
                        .from('school_students')
                        .select('id, first_name, last_name, admission_number, form_id, stream_id')
                        .in('id', ids);
                    for (const s of studs || []) await appendStudent(s);
                }
            } catch {
                /* Table optional if single-child */
            }
        }

        if (session.linked_student_id && !seen.has(Number(session.linked_student_id))) {
            const { data: single } = await supabase
                .from('school_students')
                .select('id, first_name, last_name, admission_number, form_id, stream_id')
                .eq('id', session.linked_student_id)
                .maybeSingle();
            if (single) {
                await appendStudent(single);
            } else if (session.student_name) {
                seen.add(Number(session.linked_student_id));
                results.push({
                    id: Number(session.linked_student_id),
                    full_name: session.student_name,
                    admission_number: session.student_admission || '',
                    form_id: Number(session.student_form_id || 0),
                    form_name: session.student_form || '',
                    stream_id: Number(session.student_stream_id || 0),
                    stream_name: session.student_stream_name || '',
                });
            }
        }
    } catch (err: any) {
        console.error('getParentLinkedChildren error:', err.message);
    }

    return results;
}
