'use client';

import { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { supabase } from '@/lib/supabase';
import toast, { Toaster } from 'react-hot-toast';
import {
    FiSave, FiDownload, FiCheckCircle, FiRefreshCw, FiUpload,
    FiLock, FiUnlock, FiTrendingUp, FiUsers, FiBookOpen,
    FiAlertTriangle, FiSearch, FiX, FiInfo, FiPrinter,
    FiChevronLeft, FiChevronRight, FiBarChart2, FiPieChart,
    FiAward, FiTarget, FiCheck, FiFilter, FiSliders, FiChevronDown, FiChevronUp,
} from 'react-icons/fi';
import { Chart as ChartJS, CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend } from 'chart.js';
import { Bar } from 'react-chartjs-2';
import { generateUltraMarksExcel, generateBlankRawMarksExcel } from '@/components/exams/UltraMarksExcelExport';

ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend);

// ── Helpers & Brand Gradients ────────────────────────────────────────────────
const GRADIENTS = [
    'linear-gradient(135deg,#6366f1,#8b5cf6)', 'linear-gradient(135deg,#0891b2,#06b6d4)',
    'linear-gradient(135deg,#059669,#10b981)', 'linear-gradient(135deg,#d97706,#f59e0b)',
    'linear-gradient(135deg,#dc2626,#ef4444)', 'linear-gradient(135deg,#7c3aed,#a855f7)',
    'linear-gradient(135deg,#0284c7,#38bdf8)', 'linear-gradient(135deg,#0f766e,#14b8a6)',
];

const GRADE_COLORS: Record<string, string> = {
    'A': '#059669', 'A-': '#10b981', 'B+': '#0891b2', 'B': '#2563eb', 'B-': '#4f46e5',
    'C+': '#7c3aed', 'C': '#9333ea', 'C-': '#d97706', 'D+': '#ea580c', 'D': '#dc2626',
    'D-': '#b91c1c', 'E': '#991b1b',
};

const GRADE_BG_COLORS: Record<string, string> = {
    'A': '#dcfce7', 'A-': '#ecfdf5', 'B+': '#e0f2fe', 'B': '#dbeafe', 'B-': '#e0e7ff',
    'C+': '#ede9fe', 'C': '#f3e8ff', 'C-': '#fef3c7', 'D+': '#ffedd5', 'D': '#fee2e2',
    'D-': '#ffe4e6', 'E': '#fef2f2',
};

function Avatar({ name, size = 32 }: { name: string; size?: number }) {
    const ini = (name || '?').split(' ').slice(0, 2).map(w => w[0]?.toUpperCase() || '').join('') || '?';
    return (
        <div style={{
            width: size, height: size, borderRadius: '50%', flexShrink: 0,
            background: GRADIENTS[(name || '').charCodeAt(0) % GRADIENTS.length],
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            color: '#fff', fontWeight: 900, fontSize: size * 0.36,
            boxShadow: '0 2px 6px rgba(0,0,0,0.12)',
        }}>
            {ini}
        </div>
    );
}

function GradePill({ grade }: { grade: string }) {
    const color = GRADE_COLORS[grade] || '#64748b';
    const bg = GRADE_BG_COLORS[grade] || '#f1f5f9';
    return (
        <span style={{
            background: bg,
            color: color,
            border: `1px solid ${color}40`,
            fontWeight: 800,
            fontSize: 11,
            padding: '3px 10px',
            borderRadius: 8,
            display: 'inline-flex',
            alignItems: 'center',
            gap: 4,
            letterSpacing: 0.5,
        }}>
            <span style={{ width: 6, height: 6, borderRadius: '50%', background: color }} />
            {grade}
        </span>
    );
}

// ── Achievement Band Helper ───────────────────────────────────────────────────
function getAchievementBand(pct: number): { label: string; level: string; color: string; bg: string } {
    if (pct >= 80) return { label: 'Exceeding Expectations', level: 'Level 4', color: '#166534', bg: '#dcfce7' };
    if (pct >= 65) return { label: 'Meeting Expectations', level: 'Level 3', color: '#1e40af', bg: '#dbeafe' };
    if (pct >= 50) return { label: 'Approaching Expectations', level: 'Level 2', color: '#854d0e', bg: '#fef9c3' };
    return { label: 'Below Expectations', level: 'Level 1', color: '#991b1b', bg: '#fee2e2' };
}

// ── CSV Import Modal ──────────────────────────────────────────────────────────
function CSVImportModal({ students, maxScore, onImport, onClose }: {
    students: any[]; maxScore: number;
    onImport: (data: Record<string, string>) => void; onClose: () => void;
}) {
    const [csvText, setCsvText] = useState('');
    const [preview, setPreview] = useState<any[]>([]);
    const [errors, setErrors] = useState<string[]>([]);

    const parseCSV = (text: string) => {
        const lines = text.trim().split('\n').filter(l => l.trim());
        const errs: string[] = [];
        const result: Record<string, string> = {};
        const prev: any[] = [];
        lines.forEach((line, i) => {
            const [adm, score] = line.split(',').map(s => s.trim());
            if (!adm) return;
            const student = students.find(s => (s.admission_no || s.admission_number) === adm);
            if (!student) { errs.push(`Line ${i + 1}: Admission "${adm}" not found in current 8-4-4 class roll`); return; }
            const sc = Number(score);
            if (isNaN(sc) || sc < 0 || sc > maxScore) { errs.push(`Line ${i + 1}: Score "${score}" invalid (0–${maxScore})`); return; }
            result[`${student.id}_import`] = String(sc);
            prev.push({ adm, name: `${student.first_name} ${student.last_name}`, score: sc, id: student.id });
        });
        setPreview(prev); setErrors(errs);
        return result;
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fadeIn">
            <div className="bg-white rounded-3xl shadow-2xl w-full max-w-lg overflow-hidden border border-slate-200">
                <div className="px-6 py-4 flex items-center justify-between bg-slate-900 text-white">
                    <div>
                        <h3 className="font-extrabold text-sm flex items-center gap-2">
                            <span>📥</span> Import Student Marks from CSV
                        </h3>
                        <p className="text-slate-400 text-xs mt-0.5">Format: admission_no,score (one per row)</p>
                    </div>
                    <button onClick={onClose} className="p-1.5 rounded-xl bg-white/10 text-white hover:bg-white/20 transition-colors">
                        <FiX size={15} />
                    </button>
                </div>
                <div className="p-5 space-y-4">
                    <div>
                        <label className="text-xs font-bold text-slate-500 mb-1.5 uppercase block">Paste CSV Data</label>
                        <textarea
                            value={csvText}
                            onChange={e => { setCsvText(e.target.value); if (e.target.value) parseCSV(e.target.value); }}
                            className="w-full h-32 px-4 py-3 border border-slate-200 rounded-2xl text-xs font-mono focus:border-blue-600 focus:ring-4 focus:ring-blue-50 outline-none resize-none"
                            placeholder={'12345678,78\n87654321,92\n11223344,65'}
                        />
                        <p className="text-[11px] text-slate-400 mt-1">Maximum valid score: {maxScore}</p>
                    </div>
                    {errors.length > 0 && (
                        <div className="bg-red-50 border border-red-200 rounded-xl p-3">
                            <p className="text-xs font-bold text-red-600 mb-1">⚠️ {errors.length} error(s)</p>
                            {errors.slice(0, 5).map((e, i) => <p key={i} className="text-xs text-red-500">{e}</p>)}
                        </div>
                    )}
                    {preview.length > 0 && (
                        <div>
                            <p className="text-xs font-bold text-slate-700 mb-1.5">Parsed Preview ({preview.length} students matched)</p>
                            <div className="max-h-40 overflow-y-auto space-y-1 pr-1">
                                {preview.slice(0, 15).map(p => (
                                    <div key={p.id} className="flex justify-between items-center px-3 py-1.5 bg-slate-50 border border-slate-100 rounded-xl">
                                        <div className="flex items-center gap-2">
                                            <span className="text-[10px] font-mono font-bold bg-slate-200 px-1.5 py-0.5 rounded text-slate-700">{p.adm}</span>
                                            <span className="text-xs font-medium text-slate-700">{p.name}</span>
                                        </div>
                                        <span className="text-xs font-black text-blue-700">{p.score} / {maxScore}</span>
                                    </div>
                                ))}
                                {preview.length > 15 && <p className="text-xs text-slate-400 text-center">+{preview.length - 15} more</p>}
                            </div>
                        </div>
                    )}
                    <div className="flex gap-3 pt-2">
                        <button onClick={onClose} className="flex-1 py-2.5 border border-slate-200 text-slate-600 font-bold rounded-2xl text-xs hover:bg-slate-50 transition-colors">
                            Cancel
                        </button>
                        <button
                            disabled={preview.length === 0}
                            onClick={() => {
                                onImport(Object.fromEntries(preview.map(p => [`${p.id}_import`, String(p.score)])));
                                onClose();
                            }}
                            className="flex-1 py-2.5 text-white font-bold rounded-2xl text-xs bg-blue-900 hover:bg-blue-800 disabled:opacity-40 transition-colors shadow-sm"
                        >
                            Import {preview.length} Marks
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}

// ── Tabbed Analytics Footer ──────────────────────────────────────────────────
function AnalyticsFooter({ analytics, marks, classStudents, grading, maxScore, selSubject, enteredCount, completionPct }: {
    analytics: any; marks: Record<string, string>; classStudents: any[];
    grading: any[]; maxScore: number; selSubject: string; enteredCount: number; completionPct: number;
}) {
    const [tab, setTab] = useState<'stats' | 'chart' | 'gender'>('stats');

    // Score histogram data
    const histogram = useMemo(() => {
        const buckets = 10;
        const step = maxScore / buckets;
        const labels: string[] = [];
        const counts: number[] = [];
        for (let i = 0; i < buckets; i++) {
            const lo = Math.round(i * step), hi = Math.round((i + 1) * step);
            labels.push(`${lo}–${hi}`);
            const c = classStudents.filter(s => {
                const v = marks[`${s.id}_${selSubject}`];
                if (v === '' || v === undefined) return false;
                return Number(v) >= lo && (i === buckets - 1 ? Number(v) <= hi : Number(v) < hi);
            }).length;
            counts.push(c);
        }
        return { labels, counts };
    }, [marks, classStudents, maxScore, selSubject]);

    // Gender analysis
    const genderStats = useMemo(() => {
        const male = classStudents.filter(s => s.gender !== 'Female');
        const female = classStudents.filter(s => s.gender === 'Female');
        const calc = (arr: any[]) => {
            const vals = arr.map(s => marks[`${s.id}_${selSubject}`]).filter(v => v !== '' && v !== undefined).map(Number);
            const avg = vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : 0;
            const pass = vals.filter(v => (v / maxScore) * 100 >= 50).length;
            return {
                count: arr.length,
                entered: vals.length,
                avg: Number(avg.toFixed(1)),
                pass,
                passRate: vals.length ? Math.round((pass / vals.length) * 100) : 0,
            };
        };
        return { M: calc(male), F: calc(female) };
    }, [marks, classStudents, maxScore, selSubject]);

    const tabs = [
        { key: 'stats', label: '📊 Class Benchmarks & Quartiles' },
        { key: 'chart', label: '📈 KNEC Score Distribution' },
        { key: 'gender', label: '♂♀ Gender Matrix' },
    ];

    return (
        <div className="bg-white border-t border-slate-200 rounded-b-2xl overflow-hidden">
            {/* Tab selector bar */}
            <div className="flex gap-2 px-5 pt-3 border-b border-slate-200 bg-slate-50/50">
                {tabs.map(t => (
                    <button
                        key={t.key}
                        onClick={() => setTab(t.key as any)}
                        className={`px-4 py-2 text-xs font-bold rounded-t-xl transition-all border-b-2 ${
                            tab === t.key
                                ? 'bg-white text-blue-900 border-blue-900 shadow-2xs'
                                : 'text-slate-500 hover:text-slate-800 border-transparent'
                        }`}
                    >
                        {t.label}
                    </button>
                ))}
            </div>

            {/* Tab 1: Stats & Quartiles */}
            {tab === 'stats' && (
                <div className="p-5 space-y-4">
                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                        {analytics ? [
                            { label: 'Class Mean Score', value: `${analytics.mean} / ${maxScore}`, color: '#1e3a5f', bg: '#f1f5f9' },
                            { label: 'Mean KNEC Grade', value: analytics.meanGrade.grade, color: GRADE_COLORS[analytics.meanGrade.grade] || '#2563eb', bg: GRADE_BG_COLORS[analytics.meanGrade.grade] || '#eff6ff' },
                            { label: 'Highest Raw Score', value: `${analytics.max} / ${maxScore}`, color: '#059669', bg: '#ecfdf5' },
                            { label: 'Lowest Raw Score', value: `${analytics.min} / ${maxScore}`, color: '#dc2626', bg: '#fef2f2' },
                            { label: 'Median Score', value: `${analytics.median} / ${maxScore}`, color: '#0891b2', bg: '#ecfeff' },
                            { label: 'Pass Rate (>=50%)', value: `${analytics.passRate}%`, color: analytics.passRate >= 50 ? '#059669' : '#dc2626', bg: analytics.passRate >= 50 ? '#ecfdf5' : '#fef2f2' },
                        ].map(a => (
                            <div key={a.label} style={{ background: a.bg }} className="p-3 rounded-xl border border-slate-200/60 text-center">
                                <p className="text-[10px] font-extrabold text-slate-500 uppercase tracking-wider mb-1">{a.label}</p>
                                <p className="text-base font-black" style={{ color: a.color }}>{a.value}</p>
                            </div>
                        )) : (
                            <div className="col-span-full py-6 text-center text-slate-400 text-xs italic">
                                Enter student marks to compute live Kenyan academic benchmarks.
                            </div>
                        )}
                    </div>

                    {/* Progress Bar & Summary */}
                    <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2 border-t border-slate-100">
                        <div className="flex items-center gap-3">
                            <span className="text-xs font-bold text-slate-600">Marks Entry Progress:</span>
                            <div className="w-48 bg-slate-100 rounded-full h-3 overflow-hidden border border-slate-200">
                                <div
                                    className="bg-emerald-600 h-full rounded-full transition-all duration-500"
                                    style={{ width: `${completionPct}%` }}
                                />
                            </div>
                            <span className="text-xs font-black text-emerald-700">{completionPct}% ({enteredCount}/{classStudents.length})</span>
                        </div>
                        <span className="text-[11px] text-slate-400 font-medium">
                            Standard 12-point KNEC scale enabled (A: 12pts to E: 1pt)
                        </span>
                    </div>
                </div>
            )}

            {/* Tab 2: Score Distribution Bar Chart */}
            {tab === 'chart' && (
                <div className="p-5">
                    {histogram.counts.some(c => c > 0) ? (
                        <div style={{ height: 180 }}>
                            <Bar
                                data={{
                                    labels: histogram.labels,
                                    datasets: [{
                                        label: 'Candidates in Score Bracket',
                                        data: histogram.counts,
                                        backgroundColor: '#2563eb',
                                        borderRadius: 6,
                                    }],
                                }}
                                options={{
                                    responsive: true,
                                    maintainAspectRatio: false,
                                    plugins: {
                                        legend: { display: false },
                                        tooltip: {
                                            callbacks: {
                                                label: ctx => ` ${ctx.raw} student${(ctx.raw as number) !== 1 ? 's' : ''}`
                                            }
                                        }
                                    },
                                    scales: {
                                        x: { grid: { display: false }, ticks: { font: { size: 10, weight: 'bold' } } },
                                        y: { beginAtZero: true, ticks: { stepSize: 1, font: { size: 10 } }, grid: { color: '#f1f5f9' } },
                                    },
                                }}
                            />
                        </div>
                    ) : (
                        <div className="h-32 flex items-center justify-center text-slate-400 text-xs italic">
                            Enter marks to generate score distribution curve.
                        </div>
                    )}
                </div>
            )}

            {/* Tab 3: Gender Comparison */}
            {tab === 'gender' && (
                <div className="p-5">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        {[
                            { key: 'F', label: '♀ Female Candidates', color: '#db2777', bg: '#fdf2f8', border: '#fbcfe8' },
                            { key: 'M', label: '♂ Male Candidates', color: '#2563eb', bg: '#eff6ff', border: '#bfdbfe' },
                        ].map(g => {
                            const st = genderStats[g.key as 'M' | 'F'];
                            return (
                                <div key={g.key} style={{ background: g.bg, borderColor: g.border }} className="border rounded-2xl p-4">
                                    <h4 className="text-xs font-black mb-3" style={{ color: g.color }}>{g.label}</h4>
                                    <div className="grid grid-cols-3 gap-2">
                                        {[
                                            { l: 'Roll', v: st.count },
                                            { l: 'Captured', v: st.entered },
                                            { l: 'Mean Score', v: st.entered ? `${st.avg}/${maxScore}` : '—' },
                                            { l: 'Pass Rate', v: st.entered ? `${st.passRate}%` : '—' },
                                            { l: 'Passed', v: `${st.pass}/${st.entered}` },
                                            { l: 'Pending', v: st.count - st.entered },
                                        ].map(item => (
                                            <div key={item.l} className="bg-white border border-slate-200/70 rounded-xl p-2 text-center">
                                                <p className="text-[9px] font-bold text-slate-400 uppercase">{item.l}</p>
                                                <p className="text-sm font-black text-slate-800">{item.v}</p>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            )}
        </div>
    );
}

// ── Main Marks Entry Page Component ──────────────────────────────────────────
export default function UltraMarksEntryPage() {
    // School Details
    const [schoolDetails, setSchoolDetails] = useState<any>({
        school_name: "ST. CATHERINE GIRL'S SCHOOL TEGAT",
        motto: 'Excellence in Education',
        registration_number: '2566',
        county: 'Bomet',
        sub_county: 'Bomet Central',
        postal_address: 'P.O. Box 112 Bomet',
        knec_code: '1462125',
    });

    // Reference data state (Filtered strictly to 8-4-4 secondary only: Form 1 to Form 4)
    const [forms, setForms]                     = useState<any[]>([]);
    const [streams, setStreams]                 = useState<any[]>([]);
    const [subjects, setSubjects]               = useState<any[]>([]);
    const [students, setStudents]               = useState<any[]>([]);
    const [terms, setTerms]                     = useState<any[]>([]);
    const [subjectTeachers, setSubjectTeachers] = useState<any[]>([]);
    const [grading, setGrading]                 = useState<any[]>([]);
    const [loading, setLoading]                 = useState(true);

    // Filter & selection state
    const [selForm, setSelForm]                 = useState('1'); // Default to Form 1 (id 1)
    const [selStream, setSelStream]             = useState('');
    const [selSubject, setSelSubject]           = useState('1'); // Default to English / Math (id 1)
    const [selTerm, setSelTerm]                 = useState('');
    const [selExamType, setSelExamType]         = useState('End-Term');
    const [maxScore, setMaxScore]               = useState(100);
    const [searchQ, setSearchQ]                 = useState('');
    const [statusFilter, setStatusFilter]       = useState<'all' | 'entered' | 'missing' | 'high' | 'remedial'>('all');

    // Show/Hide Form & Stream Coverage Dashboard
    const [showCoverageMetrics, setShowCoverageMetrics] = useState(true);

    // Cohort marks cache for Form & Stream coverage metrics
    const [cohortMarks, setCohortMarks]         = useState<Record<number, number>>({});
    const [cohortLoading, setCohortLoading]     = useState(false);

    // Pagination state (Strict Requirement: exactly 15 records per page)
    const [pageSize, setPageSize]               = useState(15);
    const [currentPage, setCurrentPage]         = useState(1);
    const [jumpPageInput, setJumpPageInput]     = useState('');

    // Marks state
    const [marks, setMarks]                     = useState<Record<string, string>>({});
    const [savedMarks, setSavedMarks]           = useState<Record<string, string>>({});
    const [unsavedCells, setUnsavedCells]       = useState<Set<string>>(new Set());
    const [saving, setSaving]                   = useState(false);
    const [locked, setLocked]                   = useState(false);
    const [dbLocked, setDbLocked]               = useState(false);
    const [currentUser, setCurrentUser]         = useState<any>(null);
    const [showImport, setShowImport]           = useState(false);
    const [marksLoading, setMarksLoading]       = useState(false);
    const autoSaveRef                           = useRef<ReturnType<typeof setTimeout> | null>(null);

    // Exam types from DB (school_exam_types)
    const [dbExamTypes, setDbExamTypes]         = useState<any[]>([]);
    const fallbackExamTypes = ['CAT 1', 'CAT 2', 'Mid-Term', 'End-Term', 'Mock', 'KCSE Trial'];

    // ── Load Reference Data (STRICTLY 8-4-4 SECONDARY ONLY) ───────────────────
    const fetchAll = useCallback(async () => {
        setLoading(true);
        try {
            const [f, st, sub, s, t, stl, gr, sd] = await Promise.all([
                supabase.from('school_forms').select('*').order('form_level'),
                supabase.from('school_streams').select('*').order('stream_name'),
                supabase.from('school_subjects').select('*').order('subject_name'),
                supabase.from('school_students').select('id,first_name,last_name,admission_no,admission_number,form_id,stream_id,gender').eq('status', 'Active').order('first_name'),
                supabase.from('school_terms').select('*').order('id', { ascending: false }),
                supabase.from('school_subject_teachers').select('*'),
                supabase.from('school_grading_system').select('*').order('min_score', { ascending: false }),
                supabase.from('school_details').select('*').limit(5),
            ]);

            // STRICT FILTER: Only 8-4-4 secondary forms (Form 1, Form 2, Form 3, Form 4)
            // Exclude Grade 10, Grade 11, Grade 12, Grade 1-9, PP 1-2
            const eightFourFourForms = (f.data || []).filter((item: any) => {
                const name = (item.form_name || '').trim();
                const sys = (item.education_system || '').trim();
                return sys === '8-4-4' || name === 'Form 1' || name === 'Form 2' || name === 'Form 3' || name === 'Form 4';
            });
            const eightFourFourFormIds = eightFourFourForms.map((item: any) => item.id);

            // Filter students strictly to those enrolled in 8-4-4 forms
            const eightFourFourStudents = (s.data || []).filter((stu: any) =>
                eightFourFourFormIds.includes(stu.form_id)
            );

            setForms(eightFourFourForms);
            setStreams(st.data || []);
            setSubjects(sub.data || []);
            setStudents(eightFourFourStudents);
            setTerms(t.data || []);
            setSubjectTeachers(stl.data || []);
            setGrading(gr.data || []);

            if (sd.data && sd.data.length > 0) {
                const preferred = sd.data.find((item: any) => item.school_name && item.school_name.includes('CATHERINE')) || sd.data[0];
                if (preferred) setSchoolDetails(preferred);
            }

            const cur = (t.data || []).find((x: any) => x.is_current);
            if (cur) setSelTerm(String(cur.id));

            // Set default Form if empty
            if (eightFourFourForms.length > 0 && !selForm) {
                setSelForm(String(eightFourFourForms[0].id));
            }
            if ((sub.data || []).length > 0 && !selSubject) {
                setSelSubject(String(sub.data[0].id));
            }
        } catch (err: any) {
            console.error('Error fetching reference data:', err);
        } finally {
            setLoading(false);
        }
    }, [selForm, selSubject]);

    useEffect(() => {
        fetchAll();
        try {
            const u = JSON.parse(localStorage.getItem('school_user') || '{}');
            setCurrentUser(u);
        } catch {}
    }, [fetchAll]);

    // ── Teacher Subject Filtering ─────────────────────────────────────────────
    const isSuperUser = currentUser?.role === 'admin' || currentUser?.role === 'principal' || currentUser?.role === 'deputy';

    const availableSubjects = useMemo(() => {
        if (!currentUser?.id || isSuperUser) return subjects;
        const myLinks = subjectTeachers.filter(st => {
            const userMatch = st.teacher_id === currentUser.id || st.teacher_id === currentUser.teacher_id;
            const formMatch = !selForm || !st.form_id || String(st.form_id) === selForm;
            const streamMatch = !selStream || !st.stream_id || String(st.stream_id) === selStream;
            return userMatch && formMatch && streamMatch;
        });
        const mySubjectIds = myLinks.map(l => l.subject_id);
        const subList = subjects.filter(s => mySubjectIds.includes(s.id));
        return subList.length ? subList : subjects;
    }, [subjects, subjectTeachers, currentUser, isSuperUser, selForm, selStream]);

    // ── Check DB Lock ─────────────────────────────────────────────────────────
    useEffect(() => {
        if (!selTerm || !selForm || !selExamType) { setDbLocked(false); return; }
        supabase.from('school_marks_lock')
            .select('is_locked')
            .eq('term_id', Number(selTerm))
            .eq('form_id', Number(selForm))
            .eq('exam_type', selExamType)
            .maybeSingle()
            .then(({ data }) => {
                const isLk = !!data?.is_locked;
                setDbLocked(isLk);
                if (isLk) setLocked(true);
            });
    }, [selTerm, selForm, selExamType]);

    // ── Fetch DB Exam Types for Term ──────────────────────────────────────────
    useEffect(() => {
        if (!selTerm) { setDbExamTypes([]); return; }
        supabase.from('school_exam_types')
            .select('*')
            .eq('term_id', Number(selTerm))
            .then(({ data }) => {
                if (data && data.length > 0) {
                    setDbExamTypes(data);
                    if (!data.some((d: any) => d.exam_name === selExamType)) {
                        setSelExamType(data[0].exam_name);
                    }
                } else {
                    setDbExamTypes([]);
                }
            });
    }, [selTerm, selExamType]);

    // ── Fetch Entire 8-4-4 Cohort Marks for Class & Stream Metrics ────────────
    const fetchCohortMarks = useCallback(async () => {
        if (!selSubject || !selTerm || !selExamType || students.length === 0) return;
        setCohortLoading(true);
        try {
            const studentIds = students.map(s => s.id);
            const { data } = await supabase.from('school_exam_marks')
                .select('student_id, score')
                .eq('subject_id', Number(selSubject))
                .eq('term_id', Number(selTerm))
                .eq('exam_type', selExamType)
                .in('student_id', studentIds);

            const map: Record<number, number> = {};
            (data || []).forEach((row: any) => {
                if (row.score !== null && row.score !== undefined) {
                    map[row.student_id] = Number(row.score);
                }
            });
            setCohortMarks(map);
        } catch (err) {
            console.error('Error fetching cohort marks:', err);
        } finally {
            setCohortLoading(false);
        }
    }, [selSubject, selTerm, selExamType, students]);

    useEffect(() => {
        fetchCohortMarks();
    }, [fetchCohortMarks]);

    // ── Grade Calculator (KNEC Standard) ──────────────────────────────────────
    const getGrade = useCallback((scoreVal: number) => {
        const pct = maxScore === 100 ? scoreVal : (scoreVal / maxScore) * 100;
        if (grading.length > 0) {
            const sorted = [...grading].sort((a, b) => b.min_score - a.min_score);
            const found = sorted.find(g => pct >= g.min_score && pct <= g.max_score);
            if (found) return found;
        }
        // Fallback KNEC Standard 12-grade scale
        if (pct >= 80) return { grade: 'A', points: 12, remarks: 'Excellent Mastery' };
        if (pct >= 75) return { grade: 'A-', points: 11, remarks: 'Very Good' };
        if (pct >= 70) return { grade: 'B+', points: 10, remarks: 'Good Mastery' };
        if (pct >= 65) return { grade: 'B', points: 9, remarks: 'Commendable' };
        if (pct >= 60) return { grade: 'B-', points: 8, remarks: 'Fairly Good' };
        if (pct >= 55) return { grade: 'C+', points: 7, remarks: 'Average Standard' };
        if (pct >= 50) return { grade: 'C', points: 6, remarks: 'Satisfactory' };
        if (pct >= 45) return { grade: 'C-', points: 5, remarks: 'Below Average' };
        if (pct >= 40) return { grade: 'D+', points: 4, remarks: 'Weak Standard' };
        if (pct >= 35) return { grade: 'D', points: 3, remarks: 'Poor' };
        if (pct >= 30) return { grade: 'D-', points: 2, remarks: 'Very Poor' };
        return { grade: 'E', points: 1, remarks: 'Intervention Required' };
    }, [grading, maxScore]);

    // ── Filtered Students Pool (Form + Stream + Search) ───────────────────────
    const classStudents = useMemo(() =>
        students
            .filter(s => selForm && String(s.form_id) === selForm)
            .filter(s => !selStream || String(s.stream_id) === selStream)
            .filter(s => !searchQ || `${s.first_name} ${s.last_name} ${s.admission_no || s.admission_number}`.toLowerCase().includes(searchQ.toLowerCase()))
            .sort((a, b) => (a.admission_no || a.admission_number || '').localeCompare(b.admission_no || b.admission_number || ''))
    , [students, selForm, selStream, searchQ]);

    // ── Status Filtered Students ──────────────────────────────────────────────
    const statusFilteredStudents = useMemo(() => {
        if (statusFilter === 'all') return classStudents;
        return classStudents.filter(s => {
            const v = marks[`${s.id}_${selSubject}`];
            const hasVal = v !== '' && v !== undefined;
            if (statusFilter === 'entered') return hasVal;
            if (statusFilter === 'missing') return !hasVal;
            if (statusFilter === 'high') return hasVal && ((Number(v) / maxScore) * 100 >= 70);
            if (statusFilter === 'remedial') return hasVal && ((Number(v) / maxScore) * 100 < 50);
            return true;
        });
    }, [classStudents, statusFilter, marks, selSubject, maxScore]);

    // ── Paginated Students (15 Records per Page Strictly Maintained) ──────────
    const totalPages = Math.max(1, Math.ceil(statusFilteredStudents.length / pageSize));
    const safeCurrentPage = Math.min(Math.max(1, currentPage), totalPages);

    const paginatedStudents = useMemo(() => {
        const start = (safeCurrentPage - 1) * pageSize;
        return statusFilteredStudents.slice(start, start + pageSize);
    }, [statusFilteredStudents, safeCurrentPage, pageSize]);

    // Reset page to 1 on filter changes
    useEffect(() => {
        setCurrentPage(1);
    }, [selForm, selStream, selSubject, statusFilter, searchQ]);

    // ── Load Existing Marks for Selected Class from Live DB ───────────────────
    useEffect(() => {
        if (!selForm || !selSubject || !selTerm || !selExamType) return;
        const load = async () => {
            setMarksLoading(true);
            const ids = students.filter(s => String(s.form_id) === selForm).map(s => s.id);
            if (!ids.length) { setMarksLoading(false); return; }
            const { data } = await supabase.from('school_exam_marks')
                .select('*')
                .eq('subject_id', Number(selSubject))
                .eq('term_id', Number(selTerm))
                .eq('exam_type', selExamType)
                .in('student_id', ids);

            const loaded: Record<string, string> = {};
            (data || []).forEach((m: any) => {
                loaded[`${m.student_id}_${selSubject}`] = String(m.score ?? '');
            });
            setMarks(loaded);
            setSavedMarks({ ...loaded });
            setUnsavedCells(new Set());
            setMarksLoading(false);
        };
        load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [selForm, selStream, selSubject, selTerm, selExamType]);

    // ── Mark Change Handler with Debounced Auto-Save ──────────────────────────
    const handleMarkChange = useCallback((studentId: number, value: string) => {
        if (locked) return;
        const key = `${studentId}_${selSubject}`;
        let num = value;
        if (value !== '' && !isNaN(Number(value))) {
            num = String(Math.min(maxScore, Math.max(0, Number(value))));
        }
        setMarks(prev => ({ ...prev, [key]: num }));
        setUnsavedCells(prev => {
            const n = new Set(prev);
            if (num !== (savedMarks[key] || '')) n.add(key); else n.delete(key);
            return n;
        });

        // Also update local cohortMarks cache in real time for metrics
        if (num !== '') {
            setCohortMarks(prev => ({ ...prev, [studentId]: Number(num) }));
        } else {
            setCohortMarks(prev => {
                const next = { ...prev };
                delete next[studentId];
                return next;
            });
        }

        if (autoSaveRef.current) clearTimeout(autoSaveRef.current);
        autoSaveRef.current = setTimeout(() => autoSaveCell(studentId, num), 2000);
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [locked, selSubject, maxScore, savedMarks]);

    const autoSaveCell = async (studentId: number, scoreVal: string) => {
        if (!selSubject || !selTerm || scoreVal === '') return;
        const key = `${studentId}_${selSubject}`;
        if (scoreVal === (savedMarks[key] || '')) return;

        const g = getGrade(Number(scoreVal));
        const teacherName = currentUser?.full_name || currentUser?.username || 'Teacher';
        const teacherUserId = currentUser?.id || null;

        const payload = {
            student_id: studentId,
            subject_id: Number(selSubject),
            term_id: Number(selTerm),
            exam_type: selExamType,
            score: Number(scoreVal),
            grade: g.grade,
            points: g.points,
            remarks: g.remarks,
            entered_by_user_id: teacherUserId,
            entered_by_name: teacherName,
            entered_at: new Date().toISOString(),
        };

        const { data: ex } = await supabase.from('school_exam_marks')
            .select('id')
            .eq('student_id', studentId)
            .eq('subject_id', Number(selSubject))
            .eq('term_id', Number(selTerm))
            .eq('exam_type', selExamType)
            .maybeSingle();

        const { error } = ex
            ? await supabase.from('school_exam_marks').update({
                score: Number(scoreVal),
                grade: g.grade,
                points: g.points,
                remarks: g.remarks,
                last_modified_by: teacherName,
                last_modified_at: new Date().toISOString()
            }).eq('id', ex.id)
            : await supabase.from('school_exam_marks').insert([payload]);

        if (!error) {
            setSavedMarks(prev => ({ ...prev, [key]: scoreVal }));
            setUnsavedCells(prev => { const n = new Set(prev); n.delete(key); return n; });

            // Trigger parent alert if below pass mark (< 50%)
            if (Number(scoreVal) < 50) {
                try {
                    const subName = subjects.find(s => String(s.id) === String(selSubject))?.subject_name || 'Subject';
                    const { data: portal } = await supabase.from('school_portal_users')
                        .select('id')
                        .eq('student_id', studentId)
                        .eq('user_type', 'parent')
                        .maybeSingle();

                    if (portal?.id) {
                        await supabase.from('school_portal_notifications').insert([{
                            portal_user_id: portal.id,
                            title: `⚠️ Academic Alert: Low Score in ${subName}`,
                            message: `Student scored ${scoreVal}/${maxScore} in ${subName} (${selExamType}). This is below 50%. Please liaise with the subject teacher.`,
                            type: 'academic_alert',
                            is_read: false,
                            created_at: new Date().toISOString(),
                        }]);
                    }
                } catch {}
            }
        }
    };

    // ── Save All Unsaved Marks ────────────────────────────────────────────────
    const handleSaveAll = async () => {
        if (unsavedCells.size === 0) {
            toast('✅ All student marks are up to date in live DB', { icon: '✨' });
            return;
        }
        setSaving(true);
        let saved = 0;
        let failed = 0;
        const teacherName = currentUser?.full_name || currentUser?.username || 'Teacher';
        const teacherUserId = currentUser?.id || null;

        for (const key of Array.from(unsavedCells)) {
            const [sid] = key.split('_');
            const scoreVal = marks[key];
            if (scoreVal === '' || scoreVal === undefined) continue;

            const g = getGrade(Number(scoreVal));
            const payload = {
                student_id: Number(sid),
                subject_id: Number(selSubject),
                term_id: Number(selTerm),
                exam_type: selExamType,
                score: Number(scoreVal),
                grade: g.grade,
                points: g.points,
                remarks: g.remarks,
                entered_by_user_id: teacherUserId,
                entered_by_name: teacherName,
                entered_at: new Date().toISOString(),
            };

            const { data: ex } = await supabase.from('school_exam_marks')
                .select('id')
                .eq('student_id', Number(sid))
                .eq('subject_id', Number(selSubject))
                .eq('term_id', Number(selTerm))
                .eq('exam_type', selExamType)
                .maybeSingle();

            const { error } = ex
                ? await supabase.from('school_exam_marks').update({
                    score: Number(scoreVal),
                    grade: g.grade,
                    points: g.points,
                    remarks: g.remarks,
                    last_modified_by: teacherName,
                    last_modified_at: new Date().toISOString()
                }).eq('id', ex.id)
                : await supabase.from('school_exam_marks').insert([payload]);

            if (!error) saved++; else failed++;
        }

        setSavedMarks({ ...marks });
        setUnsavedCells(new Set());
        setSaving(false);
        if (failed > 0) toast.error(`${failed} marks failed to save`);
        else toast.success(`🎉 ${saved} student mark${saved > 1 ? 's' : ''} saved to database!`);
    };

    // ── CSV Import Handler ────────────────────────────────────────────────────
    const handleImport = (data: Record<string, string>) => {
        const newMarks = { ...marks };
        const newUnsaved = new Set(unsavedCells);
        Object.entries(data).forEach(([key, scoreVal]) => {
            const [sid] = key.split('_');
            const realKey = `${sid}_${selSubject}`;
            newMarks[realKey] = scoreVal;
            if (scoreVal !== (savedMarks[realKey] || '')) newUnsaved.add(realKey);
        });
        setMarks(newMarks);
        setUnsavedCells(newUnsaved);
        toast.success(`📥 ${Object.keys(data).length} marks imported! Click 'Save All' to record.`);
    };

    // ── Super Ultra ExcelJS Export ────────────────────────────────────────────
    const handleExportUltraExcel = async () => {
        if (!selSubject || !selForm) {
            toast.error('Please select both Form and Subject before exporting.');
            return;
        }

        const subObj = subjects.find(s => s.id === Number(selSubject));
        const formObj = forms.find(f => f.id === Number(selForm));
        const streamObj = streams.find(s => s.id === Number(selStream));
        const termObj = terms.find(t => t.id === Number(selTerm));

        toast.loading('Compiling Kenya MoE Broadspread Register (.xlsx)...', { id: 'excel-export' });

        try {
            const studentExportRows = classStudents.map((s, idx) => {
                const key = `${s.id}_${selSubject}`;
                const val = marks[key];
                const scoreNum = (val !== '' && val !== undefined) ? Number(val) : null;
                const g = scoreNum !== null ? getGrade(scoreNum) : null;
                const pct = scoreNum !== null ? ((scoreNum / maxScore) * 100) : undefined;

                return {
                    rank: idx + 1,
                    admissionNo: s.admission_no || s.admission_number || '',
                    fullName: `${s.first_name} ${s.last_name}`,
                    gender: s.gender || 'Female',
                    score: scoreNum,
                    percentage: pct,
                    grade: g?.grade,
                    points: g?.points,
                    remarks: g?.remarks,
                };
            });

            const dist: Record<string, number> = {};
            ['A', 'A-', 'B+', 'B', 'B-', 'C+', 'C', 'C-', 'D+', 'D', 'D-', 'E'].forEach(g => dist[g] = 0);
            studentExportRows.forEach(sr => {
                if (sr.grade && dist[sr.grade] !== undefined) {
                    dist[sr.grade]++;
                }
            });

            await generateUltraMarksExcel({
                school: {
                    name: schoolDetails.school_name || "ST. CATHERINE GIRL'S SCHOOL TEGAT",
                    motto: schoolDetails.motto || "Excellence in Education",
                    registrationNumber: schoolDetails.registration_number || '2566',
                    knecCode: schoolDetails.knec_code || '1462125',
                    county: schoolDetails.county || 'Bomet',
                    subCounty: schoolDetails.sub_county || 'Bomet Central',
                    postalAddress: schoolDetails.postal_address || 'P.O. Box 112 Bomet',
                    phone: schoolDetails.phone1 || '0720316175',
                    principalName: schoolDetails.principal_name || 'The Principal',
                },
                examInfo: {
                    formName: formObj?.form_name || 'Class',
                    streamName: streamObj?.stream_name || '',
                    subjectName: subObj?.subject_name || 'Subject',
                    subjectCode: subObj?.subject_code || '',
                    termName: termObj?.term_name || 'Current Term',
                    examType: selExamType,
                    maxScore: maxScore,
                    teacherName: currentUser?.full_name || 'Subject Teacher',
                },
                students: studentExportRows,
                analytics: analytics ? {
                    totalEnrolled: classStudents.length,
                    totalEntered: enteredCount,
                    meanScore: Number(analytics.mean),
                    meanPercentage: Number(((analytics.mean / maxScore) * 100).toFixed(1)),
                    meanGrade: analytics.meanGrade.grade,
                    meanPoints: Number(analytics.meanGrade.points || 0),
                    highestScore: analytics.max,
                    lowestScore: analytics.min,
                    passRate: analytics.passRate,
                } : undefined,
                gradeDistribution: dist,
            });

            toast.success('Multi-Sheet Academic Register Downloaded! 📊', { id: 'excel-export' });
        } catch (err: any) {
            console.error('Excel generation error:', err);
            toast.error('Export failed: ' + (err.message || 'Unknown error'), { id: 'excel-export' });
        }
    };

    // ── Dedicated Blank Raw Marks Sheet Export Handler ─────────────────────────
    const handleExportBlankSheet = async () => {
        if (!selSubject || !selForm) {
            toast.error('Please select Form and Subject before generating blank sheet.');
            return;
        }

        const subObj = subjects.find(s => s.id === Number(selSubject));
        const formObj = forms.find(f => f.id === Number(selForm));
        const streamObj = streams.find(s => s.id === Number(selStream));
        const termObj = terms.find(t => t.id === Number(selTerm));

        toast.loading('Generating Blank Raw Marks Entry Template (.xlsx)...', { id: 'blank-export' });

        try {
            const studentExportRows = classStudents.map((s, idx) => ({
                rank: idx + 1,
                admissionNo: s.admission_no || s.admission_number || '',
                fullName: `${s.first_name} ${s.last_name}`,
                gender: s.gender || 'Female',
                score: null,
            }));

            await generateBlankRawMarksExcel({
                school: {
                    name: schoolDetails.school_name || "ST. CATHERINE GIRL'S SCHOOL TEGAT",
                    motto: schoolDetails.motto || "Excellence in Education",
                    registrationNumber: schoolDetails.registration_number || '2566',
                    knecCode: schoolDetails.knec_code || '1462125',
                    county: schoolDetails.county || 'Bomet',
                    subCounty: schoolDetails.sub_county || 'Bomet Central',
                    postalAddress: schoolDetails.postal_address || 'P.O. Box 112 Bomet',
                    phone: schoolDetails.phone1 || '0720316175',
                    principalName: schoolDetails.principal_name || 'The Principal',
                },
                examInfo: {
                    formName: formObj?.form_name || 'Class',
                    streamName: streamObj?.stream_name || '',
                    subjectName: subObj?.subject_name || 'Subject',
                    subjectCode: subObj?.subject_code || '',
                    termName: termObj?.term_name || 'Current Term',
                    examType: selExamType,
                    maxScore: maxScore,
                    teacherName: currentUser?.full_name || 'Subject Teacher',
                },
                students: studentExportRows,
            });

            toast.success('Printable Blank Raw Marks Sheet Downloaded! 📝', { id: 'blank-export' });
        } catch (err: any) {
            console.error('Blank sheet export error:', err);
            toast.error('Export failed: ' + (err.message || 'Unknown error'), { id: 'blank-export' });
        }
    };

    // ── Export CSV Handler ────────────────────────────────────────────────────
    const exportMarksCSV = () => {
        const subName = subjects.find(s => s.id === Number(selSubject))?.subject_name || 'Subject';
        const formName = forms.find(f => f.id === Number(selForm))?.form_name || '';
        const rows = classStudents.map((s, i) => {
            const key = `${s.id}_${selSubject}`;
            const scoreVal = marks[key] || '';
            const g = scoreVal ? getGrade(Number(scoreVal)) : null;
            const pct = scoreVal ? ((Number(scoreVal) / maxScore) * 100).toFixed(1) : '';
            return [
                i + 1,
                s.admission_no || s.admission_number,
                `"${s.first_name} ${s.last_name}"`,
                s.gender || 'Female',
                scoreVal,
                maxScore,
                pct,
                g?.grade || '',
                g?.points || '',
                `"${g?.remarks || ''}"`
            ].join(',');
        });
        const header = ['Rank', 'Admission No', 'Student Name', 'Gender', 'Score', 'Max Score', 'Percentage', 'Grade', 'Points', 'Remarks'].join(',');
        const blob = new Blob([`${header}\n${rows.join('\n')}`], { type: 'text/csv' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `Marks_${formName}_${subName}_${selExamType}_${new Date().toISOString().slice(0, 10)}.csv`;
        a.click();
        URL.revokeObjectURL(a);
        toast.success('CSV Export downloaded! 📄');
    };

    // ── Print Marks Sheet ─────────────────────────────────────────────────────
    const printMarksSheet = () => {
        const subName = subjects.find(s => s.id === Number(selSubject))?.subject_name || 'Subject';
        const formName = forms.find(f => f.id === Number(selForm))?.form_name || '';
        const termName = terms.find(t => t.id === Number(selTerm))?.term_name || '';
        const win = window.open('', '_blank');
        if (!win) return;

        const rows = classStudents.map((s, i) => {
            const key = `${s.id}_${selSubject}`;
            const sc = marks[key] || '—';
            const g = sc !== '—' ? getGrade(Number(sc)) : null;
            const pct = sc !== '—' ? `${((Number(sc) / maxScore) * 100).toFixed(1)}%` : '—';
            return `<tr style="border-bottom:1px solid #e2e8f0;font-size:11px">
                <td style="padding:6px 10px;text-align:center">${i + 1}</td>
                <td style="padding:6px 10px;font-family:monospace;font-weight:bold">${s.admission_no || s.admission_number}</td>
                <td style="padding:6px 10px;font-weight:600">${s.first_name} ${s.last_name}</td>
                <td style="padding:6px 10px;text-align:center">${s.gender === 'Female' ? 'F' : 'M'}</td>
                <td style="padding:6px 10px;text-align:center;font-weight:bold">${sc}</td>
                <td style="padding:6px 10px;text-align:center">${pct}</td>
                <td style="padding:6px 10px;text-align:center;font-weight:bold">${g?.grade || '—'}</td>
                <td style="padding:6px 10px;text-align:center">${g?.points || '—'}</td>
                <td style="padding:6px 10px;font-size:10px">${g?.remarks || '—'}</td>
                <td style="padding:6px 10px;border-bottom:1px solid #cbd5e1;width:80px"></td>
            </tr>`;
        }).join('');

        win.document.write(`<!DOCTYPE html><html><head><title>Marks Sheet — ${subName}</title>
            <style>
                body{font-family:'Segoe UI',Arial,sans-serif;margin:25px;color:#0f172a}
                @media print{@page{size:landscape;margin:15mm}}
            </style>
        </head><body>
            <div style="text-align:center;margin-bottom:20px;border-bottom:2px solid #1e3a5f;padding-bottom:12px">
                <h1 style="font-size:18px;margin:0;font-weight:900;color:#1e3a5f">${(schoolDetails.school_name || "ST. CATHERINE GIRL'S SCHOOL TEGAT").toUpperCase()}</h1>
                <div style="font-size:11px;color:#64748b;margin-top:3px">${schoolDetails.motto ? `"${schoolDetails.motto}" | ` : ''}MoE Reg: ${schoolDetails.registration_number || '2566'} | KNEC: ${schoolDetails.knec_code || '1462125'} | County: ${schoolDetails.county || 'Bomet'}</div>
                <div style="font-size:13px;font-weight:bold;margin-top:6px;color:#2563eb">OFFICIAL ACADEMIC EVALUATION & MARKS REGISTER (8-4-4 SECONDARY)</div>
                <div style="font-size:11px;color:#334155;margin-top:4px"><b>${formName}</b> &nbsp;|&nbsp; <b>${subName}</b> &nbsp;|&nbsp; <b>${termName}</b> &nbsp;|&nbsp; Exam: <b>${selExamType}</b> &nbsp;|&nbsp; Max: <b>${maxScore}</b></div>
                <div style="font-size:10px;color:#94a3b8;margin-top:2px">Printed: ${new Date().toLocaleDateString('en-KE')} | Teacher: ${currentUser?.full_name || 'Subject Teacher'}</div>
            </div>
            <table style="width:100%;border-collapse:collapse">
                <thead><tr style="background:#1e3a5f;color:#fff;font-size:10px">
                    ${['#', 'Adm No', 'Student Full Name', 'Gen', `Score (${maxScore})`, '%', 'Grade', 'Pts', 'Remarks', 'Signature'].map(h => `<th style="padding:8px 10px;text-align:left;letter-spacing:0.5px">${h}</th>`).join('')}
                </tr></thead>
                <tbody>${rows}</tbody>
            </table>
            <div style="margin-top:24px;display:flex;justify-content:space-between;font-size:11px;color:#475569;border-top:1px solid #e2e8f0;padding-top:12px">
                <div>Subject Teacher: _______________________ Date: _________</div>
                <div>HOD Signature: _______________________ Date: _________</div>
                <div>Principal / Stamp: _______________________ Date: _________</div>
            </div>
            <script>window.onload=()=>{window.print()}</script></body></html>`);
        win.document.close();
    };

    // ── Quick Fill Utilities ──────────────────────────────────────────────────
    const handleQuickFill = (val: number) => {
        if (locked) return;
        const newMarks = { ...marks };
        const newUnsaved = new Set(unsavedCells);
        classStudents.forEach(s => {
            const key = `${s.id}_${selSubject}`;
            if (!newMarks[key] || newMarks[key] === '') {
                newMarks[key] = String(val);
                newUnsaved.add(key);
            }
        });
        setMarks(newMarks);
        setUnsavedCells(newUnsaved);
        toast.success(`Populated missing marks with ${val}!`);
    };

    const handleClearPageMarks = () => {
        if (locked) return;
        if (!confirm('Clear marks for students on the current page?')) return;
        const newMarks = { ...marks };
        const newUnsaved = new Set(unsavedCells);
        paginatedStudents.forEach(s => {
            const key = `${s.id}_${selSubject}`;
            newMarks[key] = '';
            newUnsaved.add(key);
        });
        setMarks(newMarks);
        setUnsavedCells(newUnsaved);
        toast('Page marks cleared');
    };

    const handleRandomDemoMarks = () => {
        if (locked) return;
        const newMarks = { ...marks };
        const newUnsaved = new Set(unsavedCells);
        classStudents.forEach(s => {
            const key = `${s.id}_${selSubject}`;
            const rnd = Math.min(maxScore, Math.max(15, Math.round(maxScore * (0.45 + Math.random() * 0.45))));
            newMarks[key] = String(rnd);
            newUnsaved.add(key);
        });
        setMarks(newMarks);
        setUnsavedCells(newUnsaved);
        toast.success(`Generated realistic demo marks for ${classStudents.length} candidates!`);
    };

    // ── Analytics Computation for Active Class View ───────────────────────────
    const analytics = useMemo(() => {
        const values = classStudents
            .map(s => marks[`${s.id}_${selSubject}`])
            .filter(v => v !== '' && v !== undefined)
            .map(Number);

        if (!values.length) return null;

        const mean = Number((values.reduce((a, b) => a + b, 0) / values.length).toFixed(1));
        const sorted = [...values].sort((a, b) => a - b);
        const mid = Math.floor(sorted.length / 2);
        const median = sorted.length % 2 !== 0 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
        const max = Math.max(...values);
        const min = Math.min(...values);
        const passCount = values.filter(v => (v / maxScore) * 100 >= 50).length;
        const passRate = Math.round((passCount / values.length) * 100);
        const meanGrade = getGrade(mean);

        return { mean, median, max, min, passRate, meanGrade, count: values.length };
    }, [marks, classStudents, selSubject, maxScore, getGrade]);

    // Counters for active class
    const enteredCount = useMemo(() => {
        return classStudents.filter(s => {
            const v = marks[`${s.id}_${selSubject}`];
            return v !== '' && v !== undefined;
        }).length;
    }, [classStudents, marks, selSubject]);

    const missingCount = classStudents.length - enteredCount;
    const completionPct = classStudents.length ? Math.round((enteredCount / classStudents.length) * 100) : 0;

    const distinctionCount = useMemo(() => {
        return classStudents.filter(s => {
            const v = marks[`${s.id}_${selSubject}`];
            return v !== '' && v !== undefined && ((Number(v) / maxScore) * 100 >= 70);
        }).length;
    }, [classStudents, marks, selSubject, maxScore]);

    const remedialCount = useMemo(() => {
        return classStudents.filter(s => {
            const v = marks[`${s.id}_${selSubject}`];
            return v !== '' && v !== undefined && ((Number(v) / maxScore) * 100 < 50);
        }).length;
    }, [classStudents, marks, selSubject, maxScore]);

    // ── Metrics for Marks Entered Per Form & Stream (Cohort Intelligence) ─────
    const formStreamMetrics = useMemo(() => {
        return forms.map(form => {
            const formStudents = students.filter(s => s.form_id === form.id);
            const totalEnrolled = formStudents.length;

            // Form-level entered count and scores
            const enteredStudents = formStudents.filter(s => cohortMarks[s.id] !== undefined);
            const enteredCountForm = enteredStudents.length;
            const completionPctForm = totalEnrolled ? Math.round((enteredCountForm / totalEnrolled) * 100) : 0;

            const scores = enteredStudents.map(s => cohortMarks[s.id]);
            const meanScoreForm = scores.length ? Number((scores.reduce((a, b) => a + b, 0) / scores.length).toFixed(1)) : null;
            const meanGradeForm = meanScoreForm !== null ? getGrade(meanScoreForm) : null;

            // Stream-level breakdowns within this Form
            const streamList = streams.map(stream => {
                const sStudents = formStudents.filter(s => s.stream_id === stream.id);
                if (sStudents.length === 0) return null;

                const sEntered = sStudents.filter(s => cohortMarks[s.id] !== undefined);
                const sCount = sStudents.length;
                const sEnteredCount = sEntered.length;
                const sPct = sCount ? Math.round((sEnteredCount / sCount) * 100) : 0;
                const sScores = sEntered.map(s => cohortMarks[s.id]);
                const sMean = sScores.length ? Number((sScores.reduce((a, b) => a + b, 0) / sScores.length).toFixed(1)) : null;
                const sGrade = sMean !== null ? getGrade(sMean) : null;

                return {
                    streamId: stream.id,
                    streamName: stream.stream_name,
                    enrolled: sCount,
                    entered: sEnteredCount,
                    completionPct: sPct,
                    meanScore: sMean,
                    meanGrade: sGrade?.grade || '—',
                };
            }).filter(Boolean) as Array<{
                streamId: number;
                streamName: string;
                enrolled: number;
                entered: number;
                completionPct: number;
                meanScore: number | null;
                meanGrade: string;
            }>;

            return {
                formId: form.id,
                formName: form.form_name,
                totalEnrolled,
                enteredCount: enteredCountForm,
                completionPct: completionPctForm,
                meanScore: meanScoreForm,
                meanGrade: meanGradeForm?.grade || '—',
                streams: streamList,
            };
        });
    }, [forms, students, streams, cohortMarks, getGrade]);

    // Overall 8-4-4 total students and total captured
    const total844Students = students.length;
    const total844Entered = Object.keys(cohortMarks).length;
    const total844Pct = total844Students ? Math.round((total844Entered / total844Students) * 100) : 0;

    const isReady = !!(selForm && selSubject && selTerm);
    const subjectInfo = subjects.find(s => s.id === Number(selSubject));
    const formInfo = forms.find(f => f.id === Number(selForm));
    const streamInfo = streams.find(s => s.id === Number(selStream));
    const termInfo = terms.find(t => t.id === Number(selTerm));

    // Jump to page handler
    const handleJumpPage = (e: React.FormEvent) => {
        e.preventDefault();
        const p = Number(jumpPageInput);
        if (!isNaN(p) && p >= 1 && p <= totalPages) {
            setCurrentPage(p);
            setJumpPageInput('');
        } else {
            toast.error(`Enter a page number between 1 and ${totalPages}`);
        }
    };

    return (
        <div className="w-full max-w-full min-w-0 space-y-4 pb-16 overflow-x-hidden">
            <Toaster position="top-right" />

            {/* ══════════════════════════════════════════════════════════════
                1. EXECUTIVE SCHOOL IDENTITY BANNER
            ══════════════════════════════════════════════════════════════ */}
            <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-2xs relative overflow-hidden w-full min-w-0">
                <div className="absolute top-0 right-0 w-96 h-96 bg-gradient-to-bl from-blue-50/70 via-indigo-50/20 to-transparent rounded-full pointer-events-none -mr-20 -mt-20" />

                <div className="relative flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 w-full min-w-0">
                    <div className="flex items-start sm:items-center gap-3.5 min-w-0">
                        <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-blue-900 via-indigo-900 to-slate-900 flex items-center justify-center text-white shadow-md shrink-0">
                            <span className="text-xl">✏️</span>
                        </div>
                        <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                                <span className="text-[10px] font-black uppercase tracking-widest bg-blue-50 text-blue-900 border border-blue-200 px-2 py-0.5 rounded-md truncate max-w-xs">
                                    {schoolDetails.school_name || "ST. CATHERINE GIRL'S SCHOOL TEGAT"}
                                </span>
                                <span className="text-[10px] font-bold text-slate-400">
                                    MoE Reg: {schoolDetails.registration_number || '2566'}
                                </span>
                                <span className="text-[10px] font-bold text-slate-400">
                                    KNEC: {schoolDetails.knec_code || '1462125'}
                                </span>
                                <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center gap-1">
                                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" /> 8-4-4 MARKS ENGINE
                                </span>
                                {locked && (
                                    <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-red-50 text-red-700 border border-red-200 flex items-center gap-1">
                                        <FiLock size={10} /> LOCKED
                                    </span>
                                )}
                            </div>
                            <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight mt-0.5 flex flex-wrap items-center gap-2">
                                <span>Kenya Leading Ultra Marks Entry System</span>
                                <span className="text-xs font-black bg-gradient-to-r from-blue-700 to-indigo-800 text-white px-2 py-0.5 rounded-md shadow-2xs">
                                    8-4-4 EXCLUSIVE
                                </span>
                            </h1>
                            <p className="text-xs text-slate-500 font-medium mt-0.5 truncate">
                                {isReady && subjectInfo
                                    ? `${subjectInfo.subject_name} (${subjectInfo.subject_code || '101'}) • ${formInfo?.form_name}${streamInfo ? ` (${streamInfo.stream_name})` : ''} • ${termInfo?.term_name} • ${selExamType}`
                                    : 'Select 8-4-4 Form, Stream, Subject and Term to commence Broadspread mark capture'}
                            </p>
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 self-start lg:self-auto shrink-0">
                        {isReady && (
                            <>
                                <button
                                    onClick={handleExportUltraExcel}
                                    className="px-3 py-1.5 rounded-xl text-xs font-bold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 transition-all flex items-center gap-1.5 shadow-2xs"
                                    title="Download 3-Sheet Master Workbook (Register + Blank Entry Sheet + Analytics)"
                                >
                                    <FiDownload size={13} /> Export 3-Sheet Excel
                                </button>
                                <button
                                    onClick={handleExportBlankSheet}
                                    className="px-3 py-1.5 rounded-xl text-xs font-bold text-amber-900 bg-amber-50 hover:bg-amber-100 border border-amber-200 transition-all flex items-center gap-1.5 shadow-2xs"
                                    title="Download Fillable & Printable Blank Raw Marks Entry Template"
                                >
                                    <FiDownload size={13} /> Blank Entry Sheet (.xlsx)
                                </button>
                                <button
                                    onClick={exportMarksCSV}
                                    className="px-3 py-1.5 rounded-xl text-xs font-bold text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 transition-all flex items-center gap-1.5"
                                >
                                    <FiDownload size={13} /> Export CSV
                                </button>
                                <button
                                    onClick={() => setShowImport(true)}
                                    className="px-3 py-1.5 rounded-xl text-xs font-bold text-blue-800 bg-blue-50 hover:bg-blue-100 border border-blue-200 transition-all flex items-center gap-1.5"
                                >
                                    <FiUpload size={13} /> Import CSV
                                </button>
                                <button
                                    onClick={printMarksSheet}
                                    className="px-3 py-1.5 rounded-xl text-xs font-bold text-indigo-800 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 transition-all flex items-center gap-1.5"
                                >
                                    <FiPrinter size={13} /> Print Sheet
                                </button>
                            </>
                        )}
                        {isSuperUser ? (
                            <button
                                onClick={() => setLocked(l => !l)}
                                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                                    locked
                                        ? 'bg-red-50 text-red-700 border border-red-200'
                                        : 'bg-slate-50 text-slate-600 border border-slate-200 hover:bg-slate-100'
                                }`}
                            >
                                {locked ? <><FiLock size={12} /> Unlock</> : <><FiUnlock size={12} /> Lock Marks</>}
                            </button>
                        ) : dbLocked ? (
                            <span className="px-3 py-1.5 rounded-xl text-xs font-bold bg-red-50 text-red-700 border border-red-200 flex items-center gap-1">
                                <FiLock size={12} /> Read Only
                            </span>
                        ) : null}
                        <button
                            onClick={() => { fetchAll(); fetchCohortMarks(); }}
                            className="p-2 rounded-xl text-slate-500 hover:text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 transition-all"
                            title="Synchronize Live Database"
                        >
                            <FiRefreshCw size={13} />
                        </button>
                    </div>
                </div>
            </div>

            {/* ══════════════════════════════════════════════════════════════
                2. CLASS & EXAM SELECTION COMMAND DECK (8-4-4 ONLY)
            ══════════════════════════════════════════════════════════════ */}
            <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-2xs w-full min-w-0">
                <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-100">
                    <div className="flex items-center gap-2">
                        <div className="w-6 h-6 rounded-lg bg-blue-100 text-blue-700 flex items-center justify-center text-xs">
                            <FiBookOpen size={12} />
                        </div>
                        <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-700">
                            8-4-4 Class & Examination Context
                        </h3>
                        <span className="text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-200 px-2 py-0.5 rounded-full">
                            Secondary Forms 1–4 Only
                        </span>
                    </div>
                    {isReady && (
                        <button
                            onClick={() => setShowCoverageMetrics(v => !v)}
                            className="text-xs font-bold text-blue-800 hover:text-blue-950 flex items-center gap-1 bg-blue-50 hover:bg-blue-100 px-2.5 py-1 rounded-lg transition-colors"
                        >
                            <span>📊 Form & Stream Metrics</span>
                            {showCoverageMetrics ? <FiChevronUp size={14} /> : <FiChevronDown size={14} />}
                        </button>
                    )}
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                    {/* Form / Class (Strictly Form 1 - 4) */}
                    <div>
                        <label className="text-[10px] font-black uppercase text-slate-400 tracking-wider mb-1 block">🏫 Form (8-4-4)</label>
                        <select
                            value={selForm}
                            onChange={e => { setSelForm(e.target.value); setSelStream(''); }}
                            className="w-full px-3 py-2 text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-blue-600 focus:bg-white text-slate-800"
                        >
                            <option value="">Select Form</option>
                            {forms.map(f => (
                                <option key={f.id} value={f.id}>{f.form_name} (8-4-4)</option>
                            ))}
                        </select>
                    </div>

                    {/* Stream */}
                    <div>
                        <label className="text-[10px] font-black uppercase text-slate-400 tracking-wider mb-1 block">🌊 Stream</label>
                        <select
                            value={selStream}
                            onChange={e => setSelStream(e.target.value)}
                            className="w-full px-3 py-2 text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-blue-600 focus:bg-white text-slate-800"
                        >
                            <option value="">All Streams</option>
                            {streams.map(s => <option key={s.id} value={s.id}>{s.stream_name}</option>)}
                        </select>
                    </div>

                    {/* Subject */}
                    <div>
                        <label className="text-[10px] font-black uppercase text-slate-400 tracking-wider mb-1 block">📚 8-4-4 Subject</label>
                        <select
                            value={selSubject}
                            onChange={e => setSelSubject(e.target.value)}
                            className="w-full px-3 py-2 text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-blue-600 focus:bg-white text-slate-800"
                        >
                            <option value="">Select Subject</option>
                            {availableSubjects.map(s => <option key={s.id} value={s.id}>{s.subject_name}</option>)}
                        </select>
                    </div>

                    {/* Term */}
                    <div>
                        <label className="text-[10px] font-black uppercase text-slate-400 tracking-wider mb-1 block">📅 Academic Term</label>
                        <select
                            value={selTerm}
                            onChange={e => setSelTerm(e.target.value)}
                            className="w-full px-3 py-2 text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-blue-600 focus:bg-white text-slate-800"
                        >
                            <option value="">Select Term</option>
                            {terms.map(t => <option key={t.id} value={t.id}>{t.term_name}</option>)}
                        </select>
                    </div>

                    {/* Exam Type */}
                    <div>
                        <label className="text-[10px] font-black uppercase text-slate-400 tracking-wider mb-1 block">📝 Exam Series</label>
                        <select
                            value={selExamType}
                            onChange={e => setSelExamType(e.target.value)}
                            className="w-full px-3 py-2 text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-blue-600 focus:bg-white text-slate-800"
                        >
                            {(dbExamTypes.length > 0 ? dbExamTypes.map((et: any) => et.exam_name) : fallbackExamTypes).map(e => (
                                <option key={e} value={e}>{e}</option>
                            ))}
                        </select>
                    </div>

                    {/* Max Score & Presets */}
                    <div>
                        <div className="flex items-center justify-between mb-1">
                            <label className="text-[10px] font-black uppercase text-slate-400 tracking-wider block">🎯 Max Score</label>
                            <div className="flex gap-1">
                                {[100, 50, 40, 30].map(v => (
                                    <button
                                        key={v}
                                        type="button"
                                        onClick={() => setMaxScore(v)}
                                        className={`text-[9px] px-1 rounded font-bold ${maxScore === v ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-500 hover:bg-slate-200'}`}
                                    >
                                        {v}
                                    </button>
                                ))}
                            </div>
                        </div>
                        <input
                            type="number"
                            min={10}
                            max={1000}
                            value={maxScore}
                            onChange={e => setMaxScore(Math.max(10, Number(e.target.value)))}
                            className="w-full px-3 py-2 text-xs font-bold bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-blue-600 focus:bg-white text-slate-800"
                            placeholder="100"
                        />
                    </div>
                </div>
            </div>

            {/* ══════════════════════════════════════════════════════════════
                3. METRICS FOR MARKS ENTERED PER CLASS / FORM & STREAM
                   (COHORT INTELLIGENCE DECK)
            ══════════════════════════════════════════════════════════════ */}
            {isReady && showCoverageMetrics && (
                <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-2xs space-y-3 animate-fadeIn">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pb-2 border-b border-slate-100">
                        <div className="flex items-center gap-2">
                            <div className="w-6 h-6 rounded-lg bg-emerald-100 text-emerald-800 flex items-center justify-center text-xs font-black">
                                ✓
                            </div>
                            <div>
                                <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-800">
                                    8-4-4 Cohort Marks Entry Coverage by Form & Stream
                                </h3>
                                <p className="text-[11px] text-slate-500">
                                    Progress for {subjectInfo?.subject_name} • {selExamType} ({termInfo?.term_name})
                                </p>
                            </div>
                        </div>

                        {/* Aggregate 8-4-4 Progress Pill */}
                        <div className="flex items-center gap-2 bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-xl">
                            <span className="text-[11px] font-bold text-emerald-900">Total 8-4-4 Captured:</span>
                            <span className="text-xs font-black text-emerald-800">
                                {total844Entered} / {total844Students} ({total844Pct}%)
                            </span>
                        </div>
                    </div>

                    {/* 4 Form Summary Cards (Form 1, Form 2, Form 3, Form 4) */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                        {formStreamMetrics.map(fm => {
                            const isSelectedForm = String(fm.formId) === selForm;
                            return (
                                <div
                                    key={fm.formId}
                                    className={`rounded-2xl border p-3 transition-all ${
                                        isSelectedForm
                                            ? 'bg-blue-50/40 border-blue-300 ring-2 ring-blue-100 shadow-sm'
                                            : 'bg-slate-50/60 border-slate-200 hover:border-slate-300'
                                    }`}
                                >
                                    <div className="flex items-center justify-between mb-2">
                                        <div className="flex items-center gap-2">
                                            <span className="text-xs font-black text-slate-900">{fm.formName}</span>
                                            {isSelectedForm && (
                                                <span className="text-[9px] font-black bg-blue-600 text-white px-1.5 py-0.2 rounded-full">
                                                    ACTIVE
                                                </span>
                                            )}
                                        </div>
                                        <span className={`text-[11px] font-black ${fm.completionPct === 100 ? 'text-emerald-700' : 'text-blue-900'}`}>
                                            {fm.completionPct}%
                                        </span>
                                    </div>

                                    {/* Progress Bar */}
                                    <div className="w-full bg-slate-200 rounded-full h-2 overflow-hidden mb-2">
                                        <div
                                            className={`h-full rounded-full transition-all duration-500 ${
                                                fm.completionPct === 100 ? 'bg-emerald-500' : 'bg-blue-600'
                                            }`}
                                            style={{ width: `${fm.completionPct}%` }}
                                        />
                                    </div>

                                    {/* Roll & Mean Metrics */}
                                    <div className="grid grid-cols-3 gap-1 text-center bg-white border border-slate-200/80 rounded-xl p-1.5 mb-2.5">
                                        <div>
                                            <p className="text-[8px] font-bold text-slate-400 uppercase">Roll</p>
                                            <p className="text-xs font-black text-slate-800">{fm.totalEnrolled}</p>
                                        </div>
                                        <div>
                                            <p className="text-[8px] font-bold text-slate-400 uppercase">Entered</p>
                                            <p className="text-xs font-black text-emerald-700">{fm.enteredCount}</p>
                                        </div>
                                        <div>
                                            <p className="text-[8px] font-bold text-slate-400 uppercase">Mean</p>
                                            <p className="text-xs font-black text-blue-900">
                                                {fm.meanScore !== null ? `${fm.meanScore}` : '—'}
                                            </p>
                                        </div>
                                    </div>

                                    {/* Stream breakdown pills */}
                                    <div className="space-y-1">
                                        <p className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">Streams:</p>
                                        <div className="flex flex-wrap gap-1">
                                            {fm.streams.map(sm => {
                                                const isSelectedStream = isSelectedForm && String(sm.streamId) === selStream;
                                                return (
                                                    <button
                                                        key={sm.streamId}
                                                        onClick={() => {
                                                            setSelForm(String(fm.formId));
                                                            setSelStream(String(sm.streamId));
                                                        }}
                                                        className={`text-[10px] font-bold px-2 py-0.5 rounded-lg border transition-all flex items-center gap-1 ${
                                                            isSelectedStream
                                                                ? 'bg-blue-900 text-white border-blue-900 shadow-2xs'
                                                                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                                                        }`}
                                                        title={`Click to load ${fm.formName} ${sm.streamName}`}
                                                    >
                                                        <span>{sm.streamName}:</span>
                                                        <span className="font-extrabold">{sm.entered}/{sm.enrolled}</span>
                                                    </button>
                                                );
                                            })}
                                        </div>
                                    </div>

                                    {/* 1-Click Select Form Button */}
                                    <button
                                        onClick={() => {
                                            setSelForm(String(fm.formId));
                                            setSelStream('');
                                        }}
                                        className="w-full mt-2.5 py-1 text-[11px] font-bold rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 transition-colors"
                                    >
                                        Open Entire {fm.formName}
                                    </button>
                                </div>
                            );
                        })}
                    </div>
                </div>
            )}

            {/* ══════════════════════════════════════════════════════════════
                4. EXECUTIVE HUD METRIC CARDS (8 METRICS FOR CURRENT VIEW)
            ══════════════════════════════════════════════════════════════ */}
            {isReady && (
                <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5 w-full min-w-0">
                    {/* Card 1: Enrolled */}
                    <div className="bg-white border border-slate-200 rounded-xl p-3 shadow-2xs">
                        <div className="flex items-center justify-between mb-1">
                            <span className="text-[9px] font-black text-slate-400 uppercase tracking-wider">Class Roll</span>
                            <span className="text-xs">👨‍🎓</span>
                        </div>
                        <p className="text-lg font-black text-slate-900 leading-tight">{classStudents.length}</p>
                        <p className="text-[10px] font-semibold text-slate-400 mt-0.5">8-4-4 Candidates</p>
                    </div>

                    {/* Card 2: Captured */}
                    <div className="bg-white border border-slate-200 rounded-xl p-3 shadow-2xs">
                        <div className="flex items-center justify-between mb-1">
                            <span className="text-[9px] font-black text-emerald-600 uppercase tracking-wider">Captured</span>
                            <span className="text-xs">✏️</span>
                        </div>
                        <p className="text-lg font-black text-emerald-700 leading-tight">{enteredCount}</p>
                        <p className="text-[10px] font-semibold text-emerald-600 mt-0.5">{completionPct}% Entered</p>
                    </div>

                    {/* Card 3: Pending */}
                    <div className="bg-white border border-slate-200 rounded-xl p-3 shadow-2xs">
                        <div className="flex items-center justify-between mb-1">
                            <span className="text-[9px] font-black text-amber-600 uppercase tracking-wider">Pending</span>
                            <span className="text-xs">📋</span>
                        </div>
                        <p className="text-lg font-black text-amber-700 leading-tight">{missingCount}</p>
                        <p className="text-[10px] font-semibold text-amber-600 mt-0.5">Missing Marks</p>
                    </div>

                    {/* Card 4: Class Mean */}
                    <div className="bg-white border border-slate-200 rounded-xl p-3 shadow-2xs">
                        <div className="flex items-center justify-between mb-1">
                            <span className="text-[9px] font-black text-blue-600 uppercase tracking-wider">Mean Score</span>
                            <span className="text-xs">📊</span>
                        </div>
                        <p className="text-lg font-black text-blue-900 leading-tight">
                            {analytics ? analytics.mean : '—'}
                        </p>
                        <p className="text-[10px] font-semibold text-blue-600 mt-0.5">
                            {analytics ? `${((analytics.mean / maxScore) * 100).toFixed(0)}%` : 'Out of ' + maxScore}
                        </p>
                    </div>

                    {/* Card 5: Mean Grade */}
                    <div className="bg-white border border-slate-200 rounded-xl p-3 shadow-2xs">
                        <div className="flex items-center justify-between mb-1">
                            <span className="text-[9px] font-black text-purple-600 uppercase tracking-wider">Mean Grade</span>
                            <span className="text-xs">🏅</span>
                        </div>
                        <p className="text-lg font-black text-purple-900 leading-tight">
                            {analytics ? analytics.meanGrade.grade : '—'}
                        </p>
                        <p className="text-[10px] font-semibold text-purple-600 mt-0.5">
                            {analytics ? `${analytics.meanGrade.points || 0} Pts` : 'KNEC Pts'}
                        </p>
                    </div>

                    {/* Card 6: Pass Rate */}
                    <div className="bg-white border border-slate-200 rounded-xl p-3 shadow-2xs">
                        <div className="flex items-center justify-between mb-1">
                            <span className="text-[9px] font-black text-teal-600 uppercase tracking-wider">Pass Rate</span>
                            <span className="text-xs">🎯</span>
                        </div>
                        <p className="text-lg font-black text-teal-700 leading-tight">
                            {analytics ? `${analytics.passRate}%` : '—'}
                        </p>
                        <p className="text-[10px] font-semibold text-teal-600 mt-0.5">&gt;= 50% Threshold</p>
                    </div>

                    {/* Card 7: Highest */}
                    <div className="bg-white border border-slate-200 rounded-xl p-3 shadow-2xs">
                        <div className="flex items-center justify-between mb-1">
                            <span className="text-[9px] font-black text-emerald-600 uppercase tracking-wider">Highest</span>
                            <span className="text-xs">⭐</span>
                        </div>
                        <p className="text-lg font-black text-emerald-700 leading-tight">
                            {analytics ? analytics.max : '—'}
                        </p>
                        <p className="text-[10px] font-semibold text-emerald-600 mt-0.5">Top Performer</p>
                    </div>

                    {/* Card 8: Unsaved Changes */}
                    <div className="bg-white border border-slate-200 rounded-xl p-3 shadow-2xs">
                        <div className="flex items-center justify-between mb-1">
                            <span className="text-[9px] font-black text-slate-400 uppercase tracking-wider">Unsaved</span>
                            <span className="text-xs">{unsavedCells.size > 0 ? '⚡' : '✅'}</span>
                        </div>
                        <p className={`text-lg font-black leading-tight ${unsavedCells.size > 0 ? 'text-amber-600 animate-pulse' : 'text-slate-800'}`}>
                            {unsavedCells.size}
                        </p>
                        <p className="text-[10px] font-semibold text-slate-400 mt-0.5">Pending Writes</p>
                    </div>
                </div>
            )}

            {/* ══════════════════════════════════════════════════════════════
                5. DATAGRID & ACTION TOOLBAR (15 RECORDS PER PAGE)
            ══════════════════════════════════════════════════════════════ */}
            {!isReady ? (
                <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center shadow-2xs">
                    <div className="text-5xl mb-3">📚</div>
                    <h3 className="text-base font-black text-slate-800">Select Form & Subject to Begin</h3>
                    <p className="text-xs text-slate-400 max-w-sm mx-auto mt-1">
                        Select Form (1–4), Subject and Term in the command deck above to load the Kenya MoE Broadspread Register.
                    </p>
                </div>
            ) : classStudents.length === 0 ? (
                <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center shadow-2xs">
                    <div className="text-5xl mb-3">👨‍🎓</div>
                    <h3 className="text-base font-black text-slate-800">No Enrolled Candidates in this Stream</h3>
                    <p className="text-xs text-slate-400 max-w-sm mx-auto mt-1">
                        No students are currently active in the selected 8-4-4 form or stream.
                    </p>
                </div>
            ) : (
                <div className="space-y-3">
                    {/* Filter and Tool Ribbon */}
                    <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 bg-white border border-slate-200 rounded-2xl p-3 shadow-2xs">
                        {/* Left: Search & Filter Tabs */}
                        <div className="flex flex-wrap items-center gap-2">
                            <div className="relative">
                                <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={13} />
                                <input
                                    type="text"
                                    value={searchQ}
                                    onChange={e => setSearchQ(e.target.value)}
                                    placeholder="Search by student or adm no..."
                                    className="pl-8 pr-3 py-1.5 text-xs font-medium bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-blue-600 focus:bg-white w-56 text-slate-800"
                                />
                                {searchQ && (
                                    <button onClick={() => setSearchQ('')} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
                                        <FiX size={12} />
                                    </button>
                                )}
                            </div>

                            {/* Status Filter Tabs */}
                            <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
                                {[
                                    { key: 'all', label: `All (${classStudents.length})` },
                                    { key: 'entered', label: `Entered (${enteredCount})` },
                                    { key: 'missing', label: `Missing (${missingCount})` },
                                    { key: 'high', label: `Distinction (${distinctionCount})` },
                                    { key: 'remedial', label: `Remedial (${remedialCount})` },
                                ].map(tab => (
                                    <button
                                        key={tab.key}
                                        onClick={() => setStatusFilter(tab.key as any)}
                                        className={`px-2.5 py-1 text-[11px] font-bold rounded-lg transition-all ${
                                            statusFilter === tab.key
                                                ? 'bg-white text-blue-900 shadow-2xs'
                                                : 'text-slate-500 hover:text-slate-800'
                                        }`}
                                    >
                                        {tab.label}
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* Right: Batch Utilities & Manual Save */}
                        <div className="flex flex-wrap items-center gap-2">
                            {/* Fast Batch Populator */}
                            <div className="flex items-center gap-1">
                                <button
                                    onClick={handleRandomDemoMarks}
                                    title="Populate test bell curve for demo"
                                    className="px-2 py-1 text-[11px] font-bold text-slate-600 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg"
                                >
                                    ⚡ Sample Data
                                </button>
                                <button
                                    onClick={() => handleQuickFill(50)}
                                    title="Fill missing with pass mark (50)"
                                    className="px-2 py-1 text-[11px] font-bold text-slate-600 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg"
                                >
                                    Fill 50
                                </button>
                                <button
                                    onClick={handleClearPageMarks}
                                    title="Clear marks on this page"
                                    className="px-2 py-1 text-[11px] font-bold text-slate-600 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg"
                                >
                                    Clear Page
                                </button>
                            </div>

                            {/* Save All Button */}
                            <button
                                disabled={locked || saving}
                                onClick={handleSaveAll}
                                className={`px-4 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 shadow-2xs ${
                                    unsavedCells.size > 0
                                        ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-emerald-600/30'
                                        : 'bg-slate-100 text-slate-400 cursor-default'
                                }`}
                            >
                                <FiSave size={13} />
                                {saving ? 'Writing...' : unsavedCells.size > 0 ? `Save ${unsavedCells.size} Changes` : 'All Saved'}
                            </button>
                        </div>
                    </div>

                    {/* ════ DATAGRID TABLE CONTAINER (NO THEME CORRUPTION, CLEAN TAILWIND) ════ */}
                    <div className="bg-white border border-slate-200 rounded-2xl shadow-2xs overflow-hidden w-full min-w-0">
                        {marksLoading ? (
                            <div className="py-20 text-center">
                                <div className="w-8 h-8 border-3 border-blue-900 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
                                <p className="text-xs font-bold text-slate-600">Retrieving official assessment records from live database...</p>
                            </div>
                        ) : (
                            <div className="overflow-x-auto w-full">
                                <table className="w-full text-left border-collapse text-xs">
                                    <thead>
                                        <tr className="bg-slate-50/80 border-b border-slate-200 text-slate-600 uppercase text-[10px] font-extrabold tracking-wider">
                                            <th className="py-3 px-3 text-center w-12">#</th>
                                            <th className="py-3 px-3 w-28">Admission No</th>
                                            <th className="py-3 px-4 min-w-[200px]">Candidate Full Name</th>
                                            <th className="py-3 px-2 text-center w-12">Gen</th>
                                            <th className="py-3 px-3 text-center w-32 bg-blue-50/50 text-blue-900">
                                                Score ({maxScore})
                                            </th>
                                            <th className="py-3 px-3 text-right w-16">Pct (%)</th>
                                            <th className="py-3 px-3 text-center w-24">KNEC Grade</th>
                                            <th className="py-3 px-2 text-center w-14">Points</th>
                                            <th className="py-3 px-4 min-w-[170px]">Achievement Band</th>
                                            <th className="py-3 px-4 min-w-[150px]">Teacher Remarks</th>
                                            <th className="py-3 px-3 text-center w-16">Status</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100">
                                        {paginatedStudents.length === 0 ? (
                                            <tr>
                                                <td colSpan={11} className="py-12 text-center text-slate-400 text-xs italic">
                                                    No student records match the active filter criteria.
                                                </td>
                                            </tr>
                                        ) : (
                                            paginatedStudents.map((s, idx) => {
                                                const globalIndex = (safeCurrentPage - 1) * pageSize + idx;
                                                const key = `${s.id}_${selSubject}`;
                                                const scoreVal = marks[key] ?? '';
                                                const hasScore = scoreVal !== '';
                                                const numScore = hasScore ? Number(scoreVal) : 0;
                                                const pct = hasScore ? ((numScore / maxScore) * 100) : null;
                                                const g = hasScore ? getGrade(numScore) : null;
                                                const band = pct !== null ? getAchievementBand(pct) : null;
                                                const isUnsaved = unsavedCells.has(key);
                                                const isFail = hasScore && pct !== null && pct < 50;

                                                return (
                                                    <tr
                                                        key={s.id}
                                                        className={`hover:bg-slate-50/80 transition-colors ${
                                                            isUnsaved ? 'bg-amber-50/20' : ''
                                                        }`}
                                                    >
                                                        {/* Rank / Index */}
                                                        <td className="py-2.5 px-3 text-center font-bold text-slate-400">
                                                            {globalIndex + 1}
                                                        </td>

                                                        {/* Admission Number */}
                                                        <td className="py-2.5 px-3 font-mono font-bold text-slate-800">
                                                            <span className="bg-slate-100 px-2 py-0.5 rounded text-[11px]">
                                                                {s.admission_no || s.admission_number || '—'}
                                                            </span>
                                                        </td>

                                                        {/* Candidate Full Name */}
                                                        <td className="py-2.5 px-4 font-semibold text-slate-900">
                                                            <div className="flex items-center gap-2.5">
                                                                <Avatar name={`${s.first_name} ${s.last_name}`} size={26} />
                                                                <span className="truncate">
                                                                    {s.first_name} {s.last_name}
                                                                </span>
                                                            </div>
                                                        </td>

                                                        {/* Gender */}
                                                        <td className="py-2.5 px-2 text-center font-bold">
                                                            <span
                                                                className={`inline-block px-1.5 py-0.5 rounded text-[10px] ${
                                                                    s.gender === 'Female'
                                                                        ? 'bg-pink-50 text-pink-700'
                                                                        : 'bg-blue-50 text-blue-700'
                                                                }`}
                                                            >
                                                                {s.gender === 'Female' ? '♀' : '♂'}
                                                            </span>
                                                        </td>

                                                        {/* Score Input (High Contrast, Keyboard Traversable) */}
                                                        <td className="py-2 px-3 text-center bg-blue-50/20">
                                                            <input
                                                                id={`mark-input-${idx}`}
                                                                type="number"
                                                                min={0}
                                                                max={maxScore}
                                                                value={scoreVal}
                                                                placeholder="—"
                                                                disabled={locked}
                                                                onChange={e => handleMarkChange(s.id, e.target.value)}
                                                                onKeyDown={e => {
                                                                    if (e.key === 'Enter' || e.key === 'ArrowDown') {
                                                                        e.preventDefault();
                                                                        const next = document.getElementById(`mark-input-${idx + 1}`);
                                                                        if (next) (next as HTMLInputElement).focus();
                                                                    } else if (e.key === 'ArrowUp') {
                                                                        e.preventDefault();
                                                                        const prev = document.getElementById(`mark-input-${idx - 1}`);
                                                                        if (prev) (prev as HTMLInputElement).focus();
                                                                    }
                                                                }}
                                                                className={`w-20 py-1.5 px-2 text-center font-black text-sm rounded-xl border outline-none transition-all ${
                                                                    isUnsaved
                                                                        ? 'border-amber-400 bg-amber-50/50 text-amber-900 focus:ring-2 focus:ring-amber-200'
                                                                        : isFail
                                                                        ? 'border-red-300 bg-red-50/40 text-red-700 focus:border-red-500 focus:ring-2 focus:ring-red-100'
                                                                        : hasScore
                                                                        ? 'border-emerald-300 bg-emerald-50/30 text-emerald-900 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100'
                                                                        : 'border-slate-200 bg-slate-50 text-slate-800 focus:border-blue-600 focus:bg-white focus:ring-2 focus:ring-blue-100'
                                                                }`}
                                                            />
                                                        </td>

                                                        {/* Percentage */}
                                                        <td className="py-2.5 px-3 text-right font-extrabold text-slate-700">
                                                            {pct !== null ? `${pct.toFixed(1)}%` : '—'}
                                                        </td>

                                                        {/* KNEC Grade */}
                                                        <td className="py-2.5 px-3 text-center">
                                                            {g ? <GradePill grade={g.grade} /> : <span className="text-slate-300">—</span>}
                                                        </td>

                                                        {/* KNEC Points */}
                                                        <td className="py-2.5 px-2 text-center font-black text-slate-700">
                                                            {g ? g.points : <span className="text-slate-300">—</span>}
                                                        </td>

                                                        {/* Achievement Band */}
                                                        <td className="py-2.5 px-4">
                                                            {band ? (
                                                                <span
                                                                    style={{ color: band.color, background: band.bg }}
                                                                    className="px-2 py-0.5 rounded-md font-bold text-[10px] inline-flex items-center gap-1"
                                                                >
                                                                    <span>•</span> {band.label}
                                                                </span>
                                                            ) : (
                                                                <span className="text-slate-300 text-[11px]">—</span>
                                                            )}
                                                        </td>

                                                        {/* Remarks */}
                                                        <td className="py-2.5 px-4 text-[11px] font-medium text-slate-600 truncate max-w-[160px]">
                                                            {g?.remarks || <span className="text-slate-300">—</span>}
                                                        </td>

                                                        {/* Live Write Status */}
                                                        <td className="py-2.5 px-3 text-center">
                                                            {isUnsaved ? (
                                                                <span className="text-amber-500 animate-pulse text-xs font-bold" title="Unsaved changes">
                                                                    ⚡
                                                                </span>
                                                            ) : hasScore ? (
                                                                <FiCheckCircle className="inline text-emerald-600" size={15} title="Saved in database" />
                                                            ) : (
                                                                <span className="text-slate-300">○</span>
                                                            )}
                                                        </td>
                                                    </tr>
                                                );
                                            })
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        )}

                        {/* ════ STRICT 15 RECORDS PAGINATION BAR ════ */}
                        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-4 py-3 bg-slate-50/70 border-t border-slate-200">
                            {/* Record count info */}
                            <div className="text-xs text-slate-500 font-medium">
                                Showing{' '}
                                <span className="font-bold text-slate-800">
                                    {statusFilteredStudents.length === 0 ? 0 : (safeCurrentPage - 1) * pageSize + 1}
                                </span>{' '}
                                to{' '}
                                <span className="font-bold text-slate-800">
                                    {Math.min(safeCurrentPage * pageSize, statusFilteredStudents.length)}
                                </span>{' '}
                                of <span className="font-bold text-slate-800">{statusFilteredStudents.length}</span> candidates
                                <span className="ml-2 text-[10px] font-bold bg-slate-200 text-slate-600 px-2 py-0.5 rounded-full">
                                    15 Records / Page (MoE Standard)
                                </span>
                            </div>

                            {/* Pagination Controls */}
                            <div className="flex items-center gap-1.5">
                                {/* First */}
                                <button
                                    onClick={() => setCurrentPage(1)}
                                    disabled={safeCurrentPage === 1}
                                    className="px-2 py-1 rounded-lg text-xs font-bold border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 disabled:opacity-40 transition-colors"
                                >
                                    « First
                                </button>
                                {/* Previous */}
                                <button
                                    onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                                    disabled={safeCurrentPage === 1}
                                    className="px-2.5 py-1 rounded-lg text-xs font-bold border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 disabled:opacity-40 transition-colors flex items-center gap-1"
                                >
                                    <FiChevronLeft size={13} /> Prev
                                </button>

                                {/* Page Pills */}
                                {Array.from({ length: totalPages }).map((_, i) => {
                                    const pageNum = i + 1;
                                    if (totalPages > 7) {
                                        if (pageNum !== 1 && pageNum !== totalPages && Math.abs(pageNum - safeCurrentPage) > 1) {
                                            if (pageNum === 2 || pageNum === totalPages - 1) {
                                                return <span key={pageNum} className="text-slate-400 px-1 text-xs">...</span>;
                                            }
                                            return null;
                                        }
                                    }
                                    return (
                                        <button
                                            key={pageNum}
                                            onClick={() => setCurrentPage(pageNum)}
                                            className={`w-7 h-7 rounded-lg text-xs font-black transition-all ${
                                                safeCurrentPage === pageNum
                                                    ? 'bg-blue-900 text-white shadow-2xs'
                                                    : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-100'
                                            }`}
                                        >
                                            {pageNum}
                                        </button>
                                    );
                                })}

                                {/* Next */}
                                <button
                                    onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                                    disabled={safeCurrentPage >= totalPages}
                                    className="px-2.5 py-1 rounded-lg text-xs font-bold border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 disabled:opacity-40 transition-colors flex items-center gap-1"
                                >
                                    Next <FiChevronRight size={13} />
                                </button>
                                {/* Last */}
                                <button
                                    onClick={() => setCurrentPage(totalPages)}
                                    disabled={safeCurrentPage >= totalPages}
                                    className="px-2 py-1 rounded-lg text-xs font-bold border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 disabled:opacity-40 transition-colors"
                                >
                                    Last »
                                </button>

                                {/* Jump Input */}
                                <form onSubmit={handleJumpPage} className="flex items-center gap-1 ml-2">
                                    <input
                                        type="number"
                                        min={1}
                                        max={totalPages}
                                        value={jumpPageInput}
                                        onChange={e => setJumpPageInput(e.target.value)}
                                        placeholder="Pg"
                                        className="w-12 px-1.5 py-1 text-xs font-bold bg-white border border-slate-200 rounded-lg text-center outline-none focus:border-blue-600"
                                    />
                                    <button
                                        type="submit"
                                        className="px-2 py-1 text-xs font-bold bg-slate-200 hover:bg-slate-300 rounded-lg text-slate-700"
                                    >
                                        Go
                                    </button>
                                </form>
                            </div>
                        </div>

                        {/* ── Comprehensive Analytics Footer ── */}
                        <AnalyticsFooter
                            analytics={analytics}
                            marks={marks}
                            classStudents={classStudents}
                            grading={grading}
                            maxScore={maxScore}
                            selSubject={selSubject}
                            enteredCount={enteredCount}
                            completionPct={completionPct}
                        />
                    </div>
                </div>
            )}

            {/* ════ CSV IMPORT MODAL ════ */}
            {showImport && (
                <CSVImportModal
                    students={classStudents}
                    maxScore={maxScore}
                    onImport={handleImport}
                    onClose={() => setShowImport(false)}
                />
            )}

            {/* ════ STICKY FLOATING SAVE PILL ════ */}
            {unsavedCells.size > 0 && isReady && !saving && (
                <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 animate-bounce">
                    <button
                        onClick={handleSaveAll}
                        className="flex items-center gap-2.5 px-6 py-3 font-extrabold text-xs text-white rounded-full bg-emerald-600 hover:bg-emerald-700 shadow-xl shadow-emerald-600/40 transition-all hover:scale-105"
                    >
                        <FiSave size={15} />
                        Save {unsavedCells.size} Pending Mark{unsavedCells.size > 1 ? 's' : ''} to Live DB
                        <span className="w-5 h-5 rounded-full bg-white/20 flex items-center justify-center text-[10px]">
                            {unsavedCells.size}
                        </span>
                    </button>
                </div>
            )}
        </div>
    );
}
