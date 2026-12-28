'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import toast from 'react-hot-toast';
import { supabase } from '@/lib/supabase';
import {
  FiActivity,
  FiAlertCircle,
  FiAward,
  FiBarChart2,
  FiBookOpen,
  FiCheck,
  FiCheckCircle,
  FiChevronDown,
  FiChevronLeft,
  FiChevronRight,
  FiChevronUp,
  FiFilter,
  FiGrid,
  FiInfo,
  FiLayers,
  FiSearch,
  FiSliders,
  FiStar,
  FiUsers,
  FiZap,
} from 'react-icons/fi';
import {
  avgNums,
  CBC_RUBRIC_META,
  DEFAULT_KNEC_GRADING,
  openPrintableBroadsheet,
  pctFmt,
  scoreToCbc,
  type BroadsheetForm,
  type BroadsheetMark,
  type BroadsheetStream,
  type BroadsheetStudent,
  type BroadsheetSubject,
  type BroadsheetTerm,
  type GradeEntry,
  type SchoolMeta,
  type StudentBroadsheetRow,
  type SubjectBroadsheetStat,
} from '@/components/broadsheet/broadsheet-types';
import { exportUltraBroadsheetExcel } from '@/components/broadsheet/broadsheet-excel-export';
import {
  BroadsheetAnalyticsDrawer,
  BroadsheetCanopyHeader,
  BroadsheetWaveOrbDeck,
  GradeBadge,
  GradeDistBar,
  StudentBroadsheetDossierModal,
} from '@/components/broadsheet/BroadsheetPrimitives';

type TabKey = 'broadsheet' | 'subject' | 'class' | 'stream' | 'form' | 'school';

const TABS: Array<{ key: TabKey; label: string; icon: any }> = [
  { key: 'broadsheet', label: 'Broadsheet Matrix', icon: FiGrid },
  { key: 'subject', label: 'Subject Analysis', icon: FiBookOpen },
  { key: 'class', label: 'Class Breakdown', icon: FiBarChart2 },
  { key: 'stream', label: 'Stream Battle', icon: FiLayers },
  { key: 'form', label: 'Form Comparison', icon: FiUsers },
  { key: 'school', label: 'School Overview', icon: FiActivity },
];

async function safeQuery<T = any>(promise: PromiseLike<{ data: T[] | null; error: any }>): Promise<T[]> {
  try {
    const res = await promise;
    if (res.error) return [];
    return (res.data || []) as T[];
  } catch {
    return [];
  }
}

export default function UltraBroadsheetPage() {
  const [school, setSchool] = useState<SchoolMeta>({ school_name: 'APSIMS School' });
  const [forms, setForms] = useState<BroadsheetForm[]>([]);
  const [streams, setStreams] = useState<BroadsheetStream[]>([]);
  const [subjects, setSubjects] = useState<BroadsheetSubject[]>([]);
  const [students, setStudents] = useState<BroadsheetStudent[]>([]);
  const [terms, setTerms] = useState<BroadsheetTerm[]>([]);
  const [grading, setGrading] = useState<GradeEntry[]>(DEFAULT_KNEC_GRADING);
  const [marks, setMarks] = useState<BroadsheetMark[]>([]);
  const [allMarks, setAllMarks] = useState<BroadsheetMark[]>([]);
  const [dbExamTypes, setDbExamTypes] = useState<any[]>([]);
  const fallbackExamTypes = ['CAT 1', 'CAT 2', 'Mid-Term', 'End-Term', 'Mock', 'KCSE Trial'];

  const [loading, setLoading] = useState(true);
  const [loadingMarks, setLoadingMarks] = useState(false);

  // Filters & Mode
  const [curriculumMode, setCurriculumMode] = useState<'844' | 'cbc'>('844');
  const [showDualCbcOverlay, setShowDualCbcOverlay] = useState(false);
  const [selForm, setSelForm] = useState('');
  const [selStream, setSelStream] = useState('');
  const [selTerm, setSelTerm] = useState('');
  const [selExamType, setSelExamType] = useState('End-Term');
  const [genderFilter, setGenderFilter] = useState('');
  const [sortBy, setSortBy] = useState<'rank' | 'name' | 'total' | 'avg' | `sub_${number}`>('rank');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const [showTopN, setShowTopN] = useState(0);
  const [searchQ, setSearchQ] = useState('');

  // CBC real data
  const [cbcLAs, setCbcLAs] = useState<any[]>([]);
  const [cbcMarks, setCbcMarks] = useState<any[]>([]);
  const [loadingCBC, setLoadingCBC] = useState(false);

  // UI toggles & DataGrid pagination (15 records default)
  const [activeTab, setActiveTab] = useState<TabKey>('broadsheet');
  const [showKpis, setShowKpis] = useState(true);
  const [showAnalytics, setShowAnalytics] = useState(false);
  const [perPage, setPerPage] = useState<number>(15);
  const [page, setPage] = useState<number>(1);
  const [colMenuOpen, setColMenuOpen] = useState(false);
  const [hiddenMetaCols, setHiddenMetaCols] = useState<Record<string, boolean>>({});
  const [hiddenSubIds, setHiddenSubIds] = useState<Record<number, boolean>>({});
  const [dossierRow, setDossierRow] = useState<StudentBroadsheetRow | null>(null);

  const fetchBase = useCallback(async () => {
    setLoading(true);
    try {
      const [schRes, fData, stData, subData, sData, tData, grData] = await Promise.all([
        supabase.from('school_details').select('*').limit(1).maybeSingle(),
        safeQuery<BroadsheetForm>(supabase.from('school_forms').select('*').order('form_level')),
        safeQuery<BroadsheetStream>(supabase.from('school_streams').select('*').order('stream_name')),
        safeQuery<BroadsheetSubject>(supabase.from('school_subjects').select('*').eq('is_active', true).order('subject_name')),
        safeQuery<BroadsheetStudent>(supabase.from('school_students').select('*').eq('status', 'Active').order('first_name')),
        safeQuery<BroadsheetTerm>(supabase.from('school_terms').select('*').order('id', { ascending: false })),
        safeQuery<GradeEntry>(supabase.from('school_grading_system').select('*').order('points', { ascending: false })),
      ]);

      if (schRes.data) {
        setSchool({
          school_name: schRes.data.school_name || 'APSIMS School',
          motto: schRes.data.motto || '',
          registration_number: schRes.data.registration_number || '',
          knec_code: schRes.data.knec_code || '',
          postal_address: schRes.data.postal_address || '',
          phone1: schRes.data.phone1 || '',
          email: schRes.data.email || '',
          logo_url: schRes.data.logo_url || '',
        });
      }

      setForms(fData);
      setStreams(stData);
      setSubjects(subData);
      setStudents(sData);
      setTerms(tData);
      setGrading(grData.length > 0 ? grData : DEFAULT_KNEC_GRADING);

      const curTerm = tData.find((x) => x.is_current) || tData[0];
      if (curTerm) setSelTerm((prev) => prev || String(curTerm.id));

      // Auto-select first form with students so the broadsheet renders immediately
      const formWithStudents = fData.find((f) => sData.some((st) => st.form_id === f.id)) || fData[0];
      if (formWithStudents) setSelForm((prev) => prev || String(formWithStudents.id));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchBase();
  }, [fetchBase]);

  // Load exam types for term
  useEffect(() => {
    if (!selTerm) {
      setDbExamTypes([]);
      return;
    }
    (async () => {
      const types = await safeQuery<any>(
        supabase
          .from('school_exam_types')
          .select('*')
          .eq('term_id', Number(selTerm))
          .eq('is_active', true)
          .order('id')
      );
      setDbExamTypes(types);
      if (types.length > 0 && !types.some((t) => t.exam_name === selExamType)) {
        setSelExamType(types[0].exam_name);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selTerm]);

  // Load CBC marks & learning areas safely when in CBC mode
  useEffect(() => {
    if (curriculumMode !== 'cbc' || !selTerm || !selForm) {
      setCbcMarks([]);
      setCbcLAs([]);
      return;
    }
    const studentIds = students.filter((s) => String(s.form_id) === selForm).map((s) => s.id);
    if (studentIds.length === 0) return;

    (async () => {
      setLoadingCBC(true);
      try {
        const [las, jssMs, cbcScoreMs, summaries] = await Promise.all([
          safeQuery(supabase.from('jss_learning_areas').select('*').eq('is_active', true).order('sort_order')),
          safeQuery(supabase.from('jss_marks').select('*').eq('term_id', Number(selTerm)).in('student_id', studentIds)),
          safeQuery(supabase.from('cbc_mark_scores').select('*').eq('term_id', Number(selTerm)).in('student_id', studentIds)),
          safeQuery(supabase.from('cbc_competency_summaries').select('*').eq('term_id', Number(selTerm)).in('student_id', studentIds)),
        ]);

        setCbcLAs(las.length > 0 ? las : subjects.map((s) => ({ id: s.id, code: s.subject_code || s.subject_name.slice(0, 4).toUpperCase(), name: s.subject_name })));

        // Merge whichever CBC source has entries cleanly
        const normalized: any[] = [];
        jssMs.forEach((m: any) =>
          normalized.push({
            student_id: m.student_id,
            subject_id: m.learning_area_id,
            level: m.competency_level,
          })
        );
        cbcScoreMs.forEach((m: any) =>
          normalized.push({
            student_id: m.student_id,
            subject_id: m.subject_id,
            level: m.rubric_level,
            score: Number(m.raw_score),
          })
        );
        summaries.forEach((m: any) =>
          normalized.push({
            student_id: m.student_id,
            subject_id: m.subject_id,
            level: m.overall_level || m.summative_level || m.formative_level,
          })
        );
        setCbcMarks(normalized);
      } finally {
        setLoadingCBC(false);
      }
    })();
  }, [curriculumMode, selTerm, selForm, students, subjects]);

  const getGrade = useCallback(
    (score: number): GradeEntry => {
      const sortedGr = [...grading].sort((a, b) => b.min_score - a.min_score);
      return (
        sortedGr.find((g) => score >= g.min_score && score <= g.max_score) ||
        sortedGr[sortedGr.length - 1] ||
        DEFAULT_KNEC_GRADING[DEFAULT_KNEC_GRADING.length - 1]
      );
    },
    [grading]
  );

  const streamMap = useMemo(() => {
    const m = new Map<number, string>();
    streams.forEach((s) => m.set(s.id, s.stream_name));
    return m;
  }, [streams]);

  const classStudents = useMemo(
    () =>
      students
        .filter((s) => selForm && String(s.form_id) === selForm)
        .filter((s) => !selStream || String(s.stream_id) === selStream)
        .filter((s) => !genderFilter || s.gender === genderFilter),
    [students, selForm, selStream, genderFilter]
  );

  // Load 8-4-4 class marks
  useEffect(() => {
    if (!selForm || !selTerm || !selExamType) {
      setMarks([]);
      return;
    }
    const ids = students
      .filter((s) => String(s.form_id) === selForm)
      .filter((s) => !selStream || String(s.stream_id) === selStream)
      .map((s) => s.id);
    if (ids.length === 0) {
      setMarks([]);
      return;
    }
    (async () => {
      setLoadingMarks(true);
      const data = await safeQuery<BroadsheetMark>(
        supabase
          .from('school_exam_marks')
          .select('*')
          .eq('term_id', Number(selTerm))
          .eq('exam_type', selExamType)
          .in('student_id', ids)
      );
      setMarks(data);
      setLoadingMarks(false);
    })();
  }, [selForm, selStream, selTerm, selExamType, students]);

  // Load school-wide marks for cross-form/stream comparison
  useEffect(() => {
    if (!selTerm || !selExamType) {
      setAllMarks([]);
      return;
    }
    (async () => {
      const data = await safeQuery<BroadsheetMark>(
        supabase
          .from('school_exam_marks')
          .select('*')
          .eq('term_id', Number(selTerm))
          .eq('exam_type', selExamType)
      );
      setAllMarks(data);
    })();
  }, [selTerm, selExamType]);

  // Build rows with rank computation
  const broadsheetData: StudentBroadsheetRow[] = useMemo(() => {
    const base = classStudents.map((student) => {
      const stMarks = marks.filter((m) => m.student_id === student.id);
      const subjectScores: StudentBroadsheetRow['subjectScores'] = {};
      let totalScore = 0;
      let totalPoints = 0;
      let subjectCount = 0;

      subjects.forEach((sub) => {
        const m = stMarks.find((x) => x.subject_id === sub.id);
        if (m && m.score != null) {
          const val = Number(m.score);
          const g = getGrade(val);
          subjectScores[sub.id] = {
            score: val,
            grade: g.grade,
            points: g.points,
            cbc: scoreToCbc(val),
          };
          totalScore += val;
          totalPoints += g.points;
          subjectCount += 1;
        }
      });

      const avgScore = subjectCount > 0 ? totalScore / subjectCount : 0;
      const meanPoints = subjectCount > 0 ? totalPoints / subjectCount : 0;
      return {
        student,
        streamName: student.stream_id ? streamMap.get(student.stream_id) || '' : '',
        subjectScores,
        totalScore,
        totalPoints,
        subjectCount,
        avgScore,
        meanPoints,
        meanGrade: getGrade(avgScore),
        cbcOverall: subjectCount > 0 ? scoreToCbc(avgScore) : null,
        rank: 0,
      };
    });

    // Standard KNEC dense-tie ranking by totalPoints then totalScore
    const rankSorted = [...base].sort((a, b) => b.totalPoints - a.totalPoints || b.totalScore - a.totalScore);
    rankSorted.forEach((row, idx) => {
      if (idx === 0) row.rank = 1;
      else if (row.totalPoints === rankSorted[idx - 1].totalPoints && row.totalScore === rankSorted[idx - 1].totalScore) {
        row.rank = rankSorted[idx - 1].rank;
      } else {
        row.rank = idx + 1;
      }
    });
    return rankSorted;
  }, [classStudents, marks, subjects, getGrade, streamMap]);

  const sortedRows = useMemo(() => {
    let arr = [...broadsheetData];
    if (searchQ.trim()) {
      const q = searchQ.toLowerCase();
      arr = arr.filter(
        (r) =>
          `${r.student.first_name} ${r.student.last_name}`.toLowerCase().includes(q) ||
          (r.student.admission_no || r.student.admission_number || '').toLowerCase().includes(q) ||
          r.streamName.toLowerCase().includes(q)
      );
    }

    arr.sort((a, b) => {
      let cmp = 0;
      if (sortBy === 'name') cmp = a.student.first_name.localeCompare(b.student.first_name);
      else if (sortBy === 'total') cmp = a.totalScore - b.totalScore;
      else if (sortBy === 'avg') cmp = a.avgScore - b.avgScore;
      else if (sortBy.startsWith('sub_')) {
        const sid = Number(sortBy.slice(4));
        cmp = (a.subjectScores[sid]?.score ?? -1) - (b.subjectScores[sid]?.score ?? -1);
      } else {
        cmp = a.rank - b.rank;
      }
      if (sortBy === 'rank') return sortDir === 'desc' ? -cmp : cmp;
      if (sortBy === 'name') return sortDir === 'desc' ? -cmp : cmp;
      return sortDir === 'asc' ? -cmp : cmp; // numbers default desc when toggled
    });

    if (showTopN > 0) arr = arr.slice(0, showTopN);
    return arr;
  }, [broadsheetData, searchQ, sortBy, sortDir, showTopN]);

  const activeSubjects = useMemo(
    () => subjects.filter((sub) => marks.some((m) => m.subject_id === sub.id)),
    [subjects, marks]
  );

  const visibleSubjects = useMemo(
    () => activeSubjects.filter((s) => !hiddenSubIds[s.id]),
    [activeSubjects, hiddenSubIds]
  );

  const totalPages = perPage <= 0 ? 1 : Math.max(1, Math.ceil(sortedRows.length / perPage));
  const safePage = Math.min(page, totalPages);
  const pagedRows = useMemo(() => {
    if (perPage <= 0) return sortedRows;
    const start = (safePage - 1) * perPage;
    return sortedRows.slice(start, start + perPage);
  }, [sortedRows, perPage, safePage]);

  const isReady = Boolean(selForm && selTerm && selExamType);

  // Analytics & Derived Metrics
  const scoredRows = useMemo(() => sortedRows.filter((r) => r.avgScore > 0), [sortedRows]);
  const classAvg = useMemo(() => avgNums(scoredRows.map((r) => r.avgScore)), [scoredRows]);
  const classAvgGrade = useMemo(() => getGrade(classAvg), [classAvg, getGrade]);
  const passCount = useMemo(() => scoredRows.filter((r) => r.avgScore >= 50).length, [scoredRows]);
  const failCount = useMemo(() => scoredRows.filter((r) => r.avgScore < 50).length, [scoredRows]);
  const absentCount = useMemo(() => sortedRows.filter((r) => r.avgScore === 0).length, [sortedRows]);
  const passRate = scoredRows.length > 0 ? (passCount / scoredRows.length) * 100 : 0;

  const classGradeDist = useMemo(() => {
    const dist: Record<string, number> = {};
    scoredRows.forEach((r) => {
      const g = r.meanGrade.grade;
      dist[g] = (dist[g] || 0) + 1;
    });
    return dist;
  }, [scoredRows]);

  const subjectStats: SubjectBroadsheetStat[] = useMemo(
    () =>
      activeSubjects.map((sub) => {
        const scores = sortedRows.map((r) => r.subjectScores[sub.id]?.score).filter((x) => x !== undefined) as number[];
        const avgSc = avgNums(scores);
        const g = getGrade(avgSc);
        const dist: Record<string, number> = {};
        sortedRows.forEach((r) => {
          const item = r.subjectScores[sub.id];
          if (item) dist[item.grade] = (dist[item.grade] || 0) + 1;
        });
        const passes = scores.filter((s) => s >= 50).length;
        return {
          subject: sub,
          avg: avgSc,
          grade: g,
          dist,
          passes,
          total: scores.length,
          highest: scores.length ? Math.max(...scores) : 0,
          lowest: scores.length ? Math.min(...scores) : 0,
          passRate: scores.length > 0 ? (passes / scores.length) * 100 : 0,
          scores,
        };
      }),
    [activeSubjects, sortedRows, getGrade]
  );

  const genderStats = useMemo(() => {
    const boys = sortedRows.filter((r) => r.student.gender === 'Male' || r.student.gender === 'M');
    const girls = sortedRows.filter((r) => r.student.gender === 'Female' || r.student.gender === 'F');
    return {
      boys: { count: boys.length, avg: avgNums(boys.filter((r) => r.avgScore > 0).map((r) => r.avgScore)) },
      girls: { count: girls.length, avg: avgNums(girls.filter((r) => r.avgScore > 0).map((r) => r.avgScore)) },
    };
  }, [sortedRows]);

  const streamStats = useMemo(() => {
    return streams
      .map((stream) => {
        const stList = students.filter((s) => String(s.form_id) === selForm && String(s.stream_id) === String(stream.id));
        if (stList.length === 0) return null;
        const stMarks = allMarks.filter((m) => stList.some((s) => s.id === m.student_id));
        const avgScores = stList
          .map((st) => {
            const sm = stMarks.filter((m) => m.student_id === st.id);
            return sm.length ? avgNums(sm.map((x) => Number(x.score))) : 0;
          })
          .filter((v) => v > 0);
        const sAvg = avgNums(avgScores);
        const g = getGrade(sAvg);
        return { stream, streamName: stream.stream_name, count: stList.length, avg: sAvg, grade: g };
      })
      .filter(Boolean) as Array<{ stream: BroadsheetStream; streamName: string; count: number; avg: number; grade: GradeEntry }>;
  }, [streams, students, allMarks, selForm, getGrade]);

  const formStats = useMemo(() => {
    return forms
      .map((form) => {
        const fList = students.filter((s) => String(s.form_id) === String(form.id));
        if (fList.length === 0) return null;
        const fMarks = allMarks.filter((m) => fList.some((s) => s.id === m.student_id));
        const avgScores = fList
          .map((st) => {
            const sm = fMarks.filter((m) => m.student_id === st.id);
            return sm.length ? avgNums(sm.map((x) => Number(x.score))) : 0;
          })
          .filter((v) => v > 0);
        const fAvg = avgNums(avgScores);
        return {
          form,
          count: fList.length,
          avg: fAvg,
          grade: getGrade(fAvg),
          passes: avgScores.filter((v) => v >= 50).length,
          scored: avgScores.length,
        };
      })
      .filter(Boolean) as Array<{ form: BroadsheetForm; count: number; avg: number; grade: GradeEntry; passes: number; scored: number }>;
  }, [forms, students, allMarks, getGrade]);

  const schoolSubjectStats = useMemo(() => {
    return subjects
      .map((sub) => {
        const subMarks = allMarks.filter((m) => m.subject_id === sub.id).map((m) => Number(m.score));
        if (subMarks.length === 0) return null;
        const avgSc = avgNums(subMarks);
        const passes = subMarks.filter((s) => s >= 50).length;
        return {
          subject: sub,
          avg: avgSc,
          grade: getGrade(avgSc),
          passes,
          total: subMarks.length,
          passRate: (passes / subMarks.length) * 100,
        };
      })
      .filter(Boolean)
      .sort((a: any, b: any) => b.avg - a.avg);
  }, [subjects, allMarks, getGrade]);

  const schoolAvg = useMemo(() => avgNums(allMarks.map((m) => Number(m.score)).filter((s) => s > 0)), [allMarks]);

  const formName = forms.find((f) => String(f.id) === selForm)?.form_name || 'Class';
  const streamName = streams.find((s) => String(s.id) === selStream)?.stream_name || '';
  const termName = terms.find((t) => String(t.id) === selTerm)?.term_name || 'Term';

  const handleSortCol = (key: typeof sortBy) => {
    if (sortBy === key) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortBy(key);
      setSortDir(key === 'rank' || key === 'name' ? 'asc' : 'desc');
    }
    setPage(1);
  };

  const handleExportExcel = async () => {
    const tid = toast.loading('Building 4-Sheet Ultra Broadsheet Excel...');
    try {
      await exportUltraBroadsheetExcel({
        school,
        formName,
        streamName,
        termName,
        examType: selExamType,
        rows: sortedRows,
        subjects: visibleSubjects,
        subjectStats,
        streamStats: streamStats.map((s) => ({
          streamName: s.streamName,
          count: s.count,
          avg: s.avg,
          grade: s.grade.grade,
        })),
        classAvg,
        classGrade: classAvgGrade.grade,
        passRate,
      });
      toast.success('4-Sheet Broadsheet Excel downloaded!', { id: tid });
    } catch (e: any) {
      toast.error(e?.message || 'Export failed', { id: tid });
    }
  };

  const handleExportCSV = () => {
    const headers = [
      'Rank',
      'Adm No',
      'Name',
      'Stream',
      'Gender',
      ...visibleSubjects.map((s) => s.subject_code || s.subject_name),
      'Total',
      'Avg',
      'Grade',
      'Points',
      'CBC',
    ];
    const csvRows = sortedRows.map((row) => [
      row.rank,
      row.student.admission_no || row.student.admission_number || '',
      `"${row.student.first_name} ${row.student.last_name}"`,
      row.streamName || '-',
      row.student.gender || '',
      ...visibleSubjects.map((sub) => {
        const s = row.subjectScores[sub.id];
        return s ? `${s.score}(${s.grade})` : '-';
      }),
      row.totalScore || '-',
      row.avgScore > 0 ? row.avgScore.toFixed(1) : '-',
      row.meanGrade.grade,
      row.totalPoints,
      row.cbcOverall || '-',
    ]);
    const csv = [headers.join(','), ...csvRows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `APSIMS_Broadsheet_${formName}_${termName}_${selExamType}.csv`;
    a.click();
    toast.success('Broadsheet CSV exported!');
  };

  const handlePrint = () => {
    openPrintableBroadsheet({
      school,
      formName,
      streamName,
      termName,
      examType: selExamType,
      rows: sortedRows,
      subjects: visibleSubjects,
      subjectStats,
      classAvg,
      classGrade: classAvgGrade.grade,
      passRate,
    });
  };

  const insights = useMemo(() => {
    const list: Array<{ type: 'good' | 'warn' | 'bad' | 'info'; text: string }> = [];
    if (sortedRows.length === 0) return list;
    if (passRate >= 80) list.push({ type: 'good', text: `Outstanding cohort pass rate at ${passRate.toFixed(0)}% (≥50% benchmark).` });
    else if (passRate >= 60) list.push({ type: 'info', text: `${passRate.toFixed(0)}% pass rate — targeted subject clinics can push cohort above 80%.` });
    else if (scoredRows.length > 0) list.push({ type: 'bad', text: `Urgent Intervention: Only ${passRate.toFixed(0)}% of candidates scored ≥50%.` });

    if (genderStats.boys.count > 0 && genderStats.girls.count > 0) {
      const diff = Math.abs(genderStats.boys.avg - genderStats.girls.avg);
      if (diff >= 8) {
        const leader = genderStats.boys.avg > genderStats.girls.avg ? 'Boys' : 'Girls';
        list.push({ type: 'warn', text: `Gender gap of ${diff.toFixed(1)}% detected (${leader} leading).` });
      }
    }
    const weakSubs = subjectStats.filter((s) => s.avg < 40 && s.total > 0);
    if (weakSubs.length > 0) {
      list.push({ type: 'bad', text: `Subject Watchlist (<40% mean): ${weakSubs.map((s) => s.subject.subject_name).join(', ')}.` });
    }
    if (absentCount > 0) {
      list.push({ type: 'warn', text: `${absentCount} active student(s) missing exam marks — verify absenteeism or incomplete entry.` });
    }
    return list;
  }, [sortedRows.length, passRate, scoredRows.length, genderStats, subjectStats, absentCount]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-[65vh] gap-3">
        <div
          className="w-12 h-12 rounded-2xl flex items-center justify-center text-white shadow-lg"
          style={{ background: 'linear-gradient(135deg, #059669, #1d4ed8)' }}
        >
          <FiGrid size={22} className="animate-pulse" />
        </div>
        <p className="text-xs font-extrabold text-slate-600">Loading Ultra Broadsheet Engine…</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/20 to-emerald-50/20 p-3 sm:p-5 space-y-3.5">
      {/* 1. Signature Canopy Header + Curriculum Toggle */}
      <BroadsheetCanopyHeader
        school={school}
        curriculumMode={curriculumMode}
        onChangeCurriculumMode={setCurriculumMode}
        showDualCbcOverlay={showDualCbcOverlay}
        onToggleDualCbcOverlay={() => setShowDualCbcOverlay((v) => !v)}
        isReady={isReady}
        hasRows={sortedRows.length > 0}
        candidateCount={sortedRows.length}
        classAvg={classAvg}
        classGrade={classAvgGrade.grade}
        showKpis={showKpis}
        onToggleKpis={() => setShowKpis((v) => !v)}
        showAnalytics={showAnalytics}
        onToggleAnalytics={() => setShowAnalytics((v) => !v)}
        onExportExcel={handleExportExcel}
        onExportCSV={handleExportCSV}
        onPrintBroadsheet={handlePrint}
        onRefresh={fetchBase}
        loading={loading || loadingMarks}
      />

      {/* 2. Interactive Filter Control Strip */}
      <div className="rounded-2xl border border-slate-200/85 bg-white p-3.5 shadow-xs">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          <div>
            <label className="block text-[10px] font-black uppercase tracking-wider text-slate-500 mb-1">
              Class / Form *
            </label>
            <select
              value={selForm}
              onChange={(e) => {
                setSelForm(e.target.value);
                setSelStream('');
                setPage(1);
              }}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50/70 text-[12.5px] font-bold text-slate-800 outline-none focus:border-blue-500"
            >
              <option value="">Select Class / Form</option>
              {forms.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.form_name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[10px] font-black uppercase tracking-wider text-slate-500 mb-1">
              Stream
            </label>
            <select
              value={selStream}
              onChange={(e) => {
                setSelStream(e.target.value);
                setPage(1);
              }}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50/70 text-[12.5px] font-bold text-slate-800 outline-none focus:border-blue-500"
            >
              <option value="">All Streams</option>
              {streams.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.stream_name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[10px] font-black uppercase tracking-wider text-slate-500 mb-1">
              Academic Term *
            </label>
            <select
              value={selTerm}
              onChange={(e) => {
                setSelTerm(e.target.value);
                setPage(1);
              }}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50/70 text-[12.5px] font-bold text-slate-800 outline-none focus:border-blue-500"
            >
              <option value="">Select Term</option>
              {terms.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.term_name} {t.is_current ? '(Current)' : ''}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[10px] font-black uppercase tracking-wider text-slate-500 mb-1">
              Exam Series *
            </label>
            <select
              value={selExamType}
              onChange={(e) => {
                setSelExamType(e.target.value);
                setPage(1);
              }}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50/70 text-[12.5px] font-bold text-slate-800 outline-none focus:border-blue-500"
            >
              {(dbExamTypes.length > 0 ? dbExamTypes.map((et) => et.exam_name) : fallbackExamTypes).map((et) => (
                <option key={et} value={et}>
                  {et}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[10px] font-black uppercase tracking-wider text-slate-500 mb-1">
              Gender Filter
            </label>
            <select
              value={genderFilter}
              onChange={(e) => {
                setGenderFilter(e.target.value);
                setPage(1);
              }}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50/70 text-[12.5px] font-bold text-slate-800 outline-none focus:border-blue-500"
            >
              <option value="">All Genders</option>
              <option value="Male">Boys Only</option>
              <option value="Female">Girls Only</option>
            </select>
          </div>

          <div>
            <label className="block text-[10px] font-black uppercase tracking-wider text-slate-500 mb-1">
              Rank Scope
            </label>
            <select
              value={showTopN}
              onChange={(e) => {
                setShowTopN(Number(e.target.value));
                setPage(1);
              }}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50/70 text-[12.5px] font-bold text-slate-800 outline-none focus:border-blue-500"
            >
              <option value={0}>All Candidates</option>
              <option value={5}>Top 5 Merit</option>
              <option value={10}>Top 10 Merit</option>
              <option value={20}>Top 20 Merit</option>
            </select>
          </div>
        </div>
      </div>

      {/* 3. CBC BROADSHEET MATRIX (when CBC Mode active) */}
      {curriculumMode === 'cbc' && isReady && (
        <div className="rounded-2xl border border-violet-200/85 bg-white shadow-sm overflow-hidden">
          <div
            className="px-4 py-3 text-white flex flex-wrap items-center justify-between gap-2"
            style={{ background: 'linear-gradient(135deg, #4338ca 0%, #7c3aed 60%, #059669 100%)' }}
          >
            <div className="flex items-center gap-2">
              <FiZap size={15} className="text-amber-300" />
              <span className="text-xs font-black uppercase tracking-wider">
                CBC Competency Broadsheet — {formName} ({termName})
              </span>
              {loadingCBC && <span className="text-[10px] text-purple-100 animate-pulse">Syncing…</span>}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {(['EE', 'ME', 'AE', 'BE'] as const).map((code) => (
                <span
                  key={code}
                  className="px-2 py-0.5 rounded-full text-[10px] font-black"
                  style={{ backgroundColor: CBC_RUBRIC_META[code].bg, color: CBC_RUBRIC_META[code].color }}
                >
                  {code} · {CBC_RUBRIC_META[code].label.split(' ')[0]}
                </span>
              ))}
            </div>
          </div>

          <div className="p-4">
            {cbcMarks.length === 0 && !loadingCBC ? (
              <div className="py-12 text-center bg-gradient-to-b from-white to-violet-50/40 rounded-2xl border border-violet-100">
                <p className="text-sm font-extrabold text-slate-800">
                  No direct CBC rubric entries found for {formName} in {termName}
                </p>
                <p className="text-xs text-slate-500 mt-1 mb-4">
                  Enter CBC rubrics in CBC Mark Entry, or toggle <strong>&ldquo;+ CBC Tags&rdquo;</strong> in 8-4-4 mode to see converted EE/ME/AE/BE tags.
                </p>
                <Link
                  href="/dashboard/exams/cbc-marks"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-xs font-black"
                >
                  Open CBC Mark Entry
                </Link>
              </div>
            ) : (
              <>
              <div className="overflow-x-auto rounded-xl border border-slate-200">
                <table className="w-full text-xs border-collapse">
                  <thead>
                    <tr className="bg-gradient-to-r from-violet-50 to-indigo-50 border-b border-slate-200 text-[10.5px] font-black uppercase text-slate-600">
                      <th className="py-2.5 px-3 text-left sticky left-0 bg-violet-50 z-10 min-w-[180px]"># Student</th>
                      {cbcLAs.slice(0, 12).map((la: any) => (
                        <th key={la.id || la.code} className="py-2.5 px-2 text-center min-w-[72px]">
                          <div>{la.code}</div>
                          <div className="text-[9px] font-semibold text-slate-400 truncate max-w-[68px] mx-auto">{la.name}</div>
                        </th>
                      ))}
                      <th className="py-2.5 px-3 text-center">Overall</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {classStudents.slice((safePage - 1) * (perPage || classStudents.length), (perPage || classStudents.length) * safePage).map((student, idx) => {
                      const stCbc = cbcMarks.filter((m) => m.student_id === student.id);
                      const lvls = stCbc.map((m) => m.level).filter((x): x is 'EE' | 'ME' | 'AE' | 'BE' => Boolean(x && CBC_RUBRIC_META[x as 'EE']));
                      const ptsMap: Record<string, number> = { EE: 4, ME: 3, AE: 2, BE: 1 };
                      const avgP = lvls.length ? lvls.reduce((a, b) => a + ptsMap[b], 0) / lvls.length : 0;
                      const overall: 'EE' | 'ME' | 'AE' | 'BE' | null =
                        avgP >= 3.5 ? 'EE' : avgP >= 2.5 ? 'ME' : avgP >= 1.5 ? 'AE' : lvls.length > 0 ? 'BE' : null;
                      return (
                        <tr key={student.id} className="hover:bg-violet-50/30">
                          <td className="py-2 px-3 sticky left-0 bg-white z-10 font-bold text-slate-800">
                            {(safePage - 1) * (perPage || classStudents.length) + idx + 1}. {student.first_name} {student.last_name}
                          </td>
                          {cbcLAs.slice(0, 12).map((la: any) => {
                            const found = stCbc.find((x) => x.subject_id === la.id);
                            const lvl = found?.level as 'EE' | 'ME' | 'AE' | 'BE' | undefined;
                            return (
                              <td key={la.id || la.code} className="py-2 px-1 text-center">
                                {lvl && CBC_RUBRIC_META[lvl] ? (
                                  <span
                                    className="inline-flex items-center justify-center px-2 py-0.5 rounded-lg text-[10px] font-black border"
                                    style={{
                                      backgroundColor: CBC_RUBRIC_META[lvl].bg,
                                      color: CBC_RUBRIC_META[lvl].color,
                                      borderColor: CBC_RUBRIC_META[lvl].border,
                                    }}
                                  >
                                    {lvl}
                                  </span>
                                ) : (
                                  <span className="text-slate-300">—</span>
                                )}
                              </td>
                            );
                          })}
                          <td className="py-2 px-3 text-center">
                            {overall ? (
                              <span
                                className="inline-flex items-center justify-center px-2.5 py-0.5 rounded-lg text-[10.5px] font-black"
                                style={{ backgroundColor: CBC_RUBRIC_META[overall].bg, color: CBC_RUBRIC_META[overall].color }}
                              >
                                {overall}
                              </span>
                            ) : (
                              '—'
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              {classStudents.length > 0 && (
                <div className="mt-3 pt-2.5 border-t border-slate-200 flex items-center justify-between text-xs text-slate-600">
                  <span>
                    Showing{' '}
                    <strong>
                      {(Math.min(page, Math.max(1, Math.ceil(classStudents.length / (perPage || classStudents.length)))) - 1) * (perPage || classStudents.length) + 1}–
                      {Math.min(
                        Math.min(page, Math.max(1, Math.ceil(classStudents.length / (perPage || classStudents.length)))) * (perPage || classStudents.length),
                        classStudents.length
                      )}
                    </strong>{' '}
                    of <strong>{classStudents.length}</strong> CBC learners
                  </span>
                  {perPage > 0 && classStudents.length > perPage && (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={page <= 1}
                        onClick={() => setPage((p) => Math.max(1, p - 1))}
                        className="px-2.5 py-1 rounded-xl border border-slate-200 bg-white font-bold disabled:opacity-40 cursor-pointer"
                      >
                        Prev
                      </button>
                      <button
                        type="button"
                        disabled={page >= Math.ceil(classStudents.length / perPage)}
                        onClick={() => setPage((p) => Math.min(Math.ceil(classStudents.length / perPage), p + 1))}
                        className="px-2.5 py-1 rounded-xl border border-slate-200 bg-white font-bold disabled:opacity-40 cursor-pointer"
                      >
                        Next
                      </button>
                    </div>
                  )}
                </div>
              )}
              </>
            )}
          </div>
        </div>
      )}

      {/* 4. UNIFIED KPI DECK & ANALYTICS */}
      {isReady && curriculumMode === '844' && (
        <>
          {showKpis && (
            <BroadsheetWaveOrbDeck
              totalCandidates={sortedRows.length}
              activeSubjectsCount={activeSubjects.length}
              classAvg={classAvg}
              classAvgGrade={classAvgGrade}
              passRate={passRate}
              passCount={passCount}
              failCount={failCount}
              topRow={broadsheetData[0]}
              boysAvg={genderStats.boys.avg}
              boysCount={genderStats.boys.count}
              girlsAvg={genderStats.girls.avg}
              girlsCount={genderStats.girls.count}
              onSelectTab={setActiveTab}
            />
          )}

          {showAnalytics && (
            <BroadsheetAnalyticsDrawer
              classGradeDist={classGradeDist}
              subjectStats={subjectStats}
              streamStats={streamStats}
            />
          )}

          {/* Actionable Alerts */}
          {insights.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-2">
              {insights.map((ins, i) => (
                <div
                  key={i}
                  className={`flex items-center gap-2 px-3 py-2 rounded-xl border text-[11.5px] font-bold ${
                    ins.type === 'good'
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                      : ins.type === 'bad'
                      ? 'bg-rose-50 border-rose-200 text-rose-800'
                      : ins.type === 'warn'
                      ? 'bg-amber-50 border-amber-200 text-amber-800'
                      : 'bg-blue-50 border-blue-200 text-blue-800'
                  }`}
                >
                  {ins.type === 'good' ? <FiCheckCircle size={13} /> : ins.type === 'bad' || ins.type === 'warn' ? <FiAlertCircle size={13} /> : <FiInfo size={13} />}
                  <span className="truncate">{ins.text}</span>
                </div>
              ))}
            </div>
          )}

          {/* 5. TABBED BROADSHEET WORKSPACE */}
          <div className="rounded-2xl border border-slate-200/85 bg-white shadow-[0_4px_24px_rgba(15,23,42,0.05)] overflow-hidden">
            {/* Sub-Tabs Strip */}
            <div className="px-3 py-2 border-b border-slate-200/80 bg-gradient-to-r from-slate-50 via-blue-50/40 to-emerald-50/35 flex items-center gap-1.5 overflow-x-auto">
              {TABS.map((t) => {
                const Icon = t.icon;
                const active = activeTab === t.key;
                return (
                  <button
                    key={t.key}
                    type="button"
                    onClick={() => setActiveTab(t.key)}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-[12px] font-extrabold transition-all shrink-0 cursor-pointer border ${
                      active
                        ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                        : 'bg-white text-slate-600 border-slate-200 hover:text-blue-700 hover:bg-blue-50/40'
                    }`}
                  >
                    <Icon size={13} />
                    <span>{t.label}</span>
                  </button>
                );
              })}
            </div>

            {/* TAB 1: BROADSHEET MATRIX (15-row Paginated Pro Grid) */}
            {activeTab === 'broadsheet' && (
              <div>
                {/* DataGrid Toolbar */}
                <div className="p-3.5 border-b border-slate-200/80 bg-slate-50/60 flex flex-wrap items-center justify-between gap-2.5">
                  <div className="relative flex-1 min-w-[210px] max-w-md">
                    <FiSearch size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      value={searchQ}
                      onChange={(e) => {
                        setSearchQ(e.target.value);
                        setPage(1);
                      }}
                      placeholder="Search candidate name, admission number or stream..."
                      className="w-full pl-8 pr-3 py-1.5 rounded-xl border border-slate-200 bg-white text-[12.5px] font-medium outline-none focus:border-blue-500"
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <div className="flex items-center gap-1 bg-white border border-slate-200 rounded-xl px-2.5 py-1.5 text-[11.5px] font-bold text-slate-700">
                      <span className="text-slate-400 text-[10px] uppercase">Rows:</span>
                      <select
                        value={perPage}
                        onChange={(e) => {
                          setPerPage(Number(e.target.value));
                          setPage(1);
                        }}
                        className="bg-transparent font-extrabold text-slate-800 outline-none cursor-pointer"
                      >
                        <option value={10}>10</option>
                        <option value={15}>15 (Default)</option>
                        <option value={30}>30</option>
                        <option value={50}>50</option>
                        <option value={0}>All</option>
                      </select>
                    </div>

                    {/* Show/Hide Columns & Subjects Menu */}
                    <div className="relative">
                      <button
                        type="button"
                        onClick={() => setColMenuOpen((v) => !v)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-[11.5px] font-bold text-slate-700 cursor-pointer"
                      >
                        <FiSliders size={12} className="text-indigo-600" />
                        <span>Columns ({visibleSubjects.length}/{activeSubjects.length} Subjects)</span>
                      </button>
                      {colMenuOpen && (
                        <>
                          <div className="fixed inset-0 z-20" onClick={() => setColMenuOpen(false)} />
                          <div className="absolute right-0 mt-1.5 w-64 max-h-80 overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-xl z-30 p-2.5 space-y-1">
                            <div className="text-[10px] font-black uppercase text-slate-400 px-2 pb-1">
                              Summary Columns
                            </div>
                            {[
                              { key: 'stream', label: 'Stream' },
                              { key: 'gender', label: 'Gender' },
                              { key: 'total', label: 'Total Marks' },
                              { key: 'avg', label: 'Mean %' },
                              { key: 'grade', label: 'KNEC Grade' },
                              { key: 'points', label: 'Points' },
                              { key: 'remarks', label: 'Remarks' },
                            ].map((mc) => {
                              const vis = !hiddenMetaCols[mc.key];
                              return (
                                <button
                                  key={mc.key}
                                  type="button"
                                  onClick={() => setHiddenMetaCols((p) => ({ ...p, [mc.key]: !p[mc.key] }))}
                                  className="w-full flex items-center justify-between px-2 py-1 rounded-lg text-[11.5px] font-semibold hover:bg-slate-50 text-slate-700 cursor-pointer"
                                >
                                  <span>{mc.label}</span>
                                  <span className={`w-4 h-4 rounded flex items-center justify-center border ${vis ? 'bg-blue-600 border-blue-600 text-white' : 'border-slate-300'}`}>
                                    {vis && <FiCheck size={11} />}
                                  </span>
                                </button>
                              );
                            })}
                            {activeSubjects.length > 0 && (
                              <>
                                <div className="text-[10px] font-black uppercase text-slate-400 px-2 pt-2 pb-1 border-t border-slate-100">
                                  Subject Columns
                                </div>
                                {activeSubjects.map((sub) => {
                                  const vis = !hiddenSubIds[sub.id];
                                  return (
                                    <button
                                      key={sub.id}
                                      type="button"
                                      onClick={() => setHiddenSubIds((p) => ({ ...p, [sub.id]: !p[sub.id] }))}
                                      className="w-full flex items-center justify-between px-2 py-1 rounded-lg text-[11.5px] font-semibold hover:bg-slate-50 text-slate-700 cursor-pointer"
                                    >
                                      <span className="truncate">{sub.subject_name}</span>
                                      <span className={`w-4 h-4 rounded flex items-center justify-center border ${vis ? 'bg-emerald-600 border-emerald-600 text-white' : 'border-slate-300'}`}>
                                        {vis && <FiCheck size={11} />}
                                      </span>
                                    </button>
                                  );
                                })}
                              </>
                            )}
                          </div>
                        </>
                      )}
                    </div>

                    <span className="px-2.5 py-1 rounded-xl bg-blue-50 text-blue-800 border border-blue-200/80 text-[11px] font-extrabold">
                      Click any student row for Dossier · Click any column to sort
                    </span>
                  </div>
                </div>

                {loadingMarks ? (
                  <div className="py-16 text-center text-slate-500 text-xs font-bold">Loading exam scores…</div>
                ) : sortedRows.length === 0 ? (
                  <div className="py-16 text-center text-slate-400">
                    <FiBarChart2 size={34} className="mx-auto mb-2 text-slate-300" />
                    <p className="text-sm font-bold text-slate-600">No students or marks found for this filter</p>
                    <p className="text-xs mt-1">Record marks in 8-4-4 Marks Entry or change Form / Exam Series.</p>
                  </div>
                ) : (
                  <>
                    <div className="overflow-x-auto">
                      <table className="w-full border-collapse text-xs">
                        <thead>
                          <tr className="bg-gradient-to-r from-slate-50 via-blue-50/70 to-indigo-50/60 border-b-2 border-slate-200 text-[10.5px] font-black uppercase text-slate-600">
                            <th
                              onClick={() => handleSortCol('rank')}
                              className="px-2.5 py-3 text-center sticky left-0 bg-slate-50 z-10 w-11 cursor-pointer hover:text-blue-700"
                            >
                              Pos
                            </th>
                            <th className="px-2.5 py-3 text-left sticky left-11 bg-slate-50 z-10 w-20">Adm</th>
                            <th
                              onClick={() => handleSortCol('name')}
                              className="px-3 py-3 text-left sticky left-[124px] bg-slate-50 z-10 min-w-[165px] cursor-pointer hover:text-blue-700"
                            >
                              Candidate Name
                            </th>
                            {!hiddenMetaCols.stream && <th className="px-2 py-3 text-center">Stream</th>}
                            {!hiddenMetaCols.gender && <th className="px-1.5 py-3 text-center">Sex</th>}
                            {visibleSubjects.map((sub) => (
                              <th
                                key={sub.id}
                                onClick={() => handleSortCol(`sub_${sub.id}`)}
                                title={`Click to sort by ${sub.subject_name}`}
                                className={`px-2 py-3 text-center min-w-[58px] cursor-pointer hover:bg-blue-100/60 transition-colors ${
                                  sortBy === `sub_${sub.id}` ? 'bg-blue-100 text-blue-900' : ''
                                }`}
                              >
                                {sub.subject_code || sub.subject_name.slice(0, 4)}
                              </th>
                            ))}
                            {!hiddenMetaCols.total && (
                              <th
                                onClick={() => handleSortCol('total')}
                                className="px-2.5 py-3 text-center bg-blue-50/70 text-blue-800 cursor-pointer"
                              >
                                Tot
                              </th>
                            )}
                            {!hiddenMetaCols.avg && (
                              <th
                                onClick={() => handleSortCol('avg')}
                                className="px-2.5 py-3 text-center bg-indigo-50/70 text-indigo-800 cursor-pointer"
                              >
                                Avg%
                              </th>
                            )}
                            {!hiddenMetaCols.grade && (
                              <th className="px-2.5 py-3 text-center bg-emerald-50/70 text-emerald-800">Grd</th>
                            )}
                            {!hiddenMetaCols.points && (
                              <th className="px-2.5 py-3 text-center bg-amber-50/70 text-amber-800">Pts</th>
                            )}
                            {!hiddenMetaCols.remarks && <th className="px-2.5 py-3 text-center">Remark</th>}
                          </tr>
                        </thead>

                        <tbody className="divide-y divide-slate-100">
                          {pagedRows.map((row, idx) => (
                            <tr
                              key={row.student.id}
                              onClick={() => setDossierRow(row)}
                              className={`cursor-pointer transition-colors ${
                                row.rank === 1
                                  ? 'bg-amber-50/55 hover:bg-amber-100/50'
                                  : idx % 2 === 0
                                  ? 'bg-white hover:bg-blue-50/40'
                                  : 'bg-slate-50/45 hover:bg-blue-50/40'
                              }`}
                            >
                              <td className="px-2.5 py-2 text-center sticky left-0 bg-inherit z-10">
                                <span
                                  className={`inline-flex items-center justify-center w-6 h-6 rounded-full text-[11px] font-black ${
                                    row.rank === 1
                                      ? 'bg-amber-400 text-slate-950'
                                      : row.rank === 2
                                      ? 'bg-slate-400 text-white'
                                      : row.rank === 3
                                      ? 'bg-orange-400 text-white'
                                      : 'bg-slate-100 text-slate-700'
                                  }`}
                                >
                                  {row.rank}
                                </span>
                              </td>
                              <td className="px-2.5 py-2 font-mono text-[11px] font-bold text-blue-700 sticky left-11 bg-inherit z-10">
                                {row.student.admission_no || row.student.admission_number || '—'}
                              </td>
                              <td className="px-3 py-2 font-bold text-slate-900 sticky left-[124px] bg-inherit z-10 whitespace-nowrap">
                                {row.student.first_name} {row.student.last_name}
                              </td>
                              {!hiddenMetaCols.stream && (
                                <td className="px-2 py-2 text-center text-[11px] font-semibold text-slate-600">
                                  {row.streamName || '—'}
                                </td>
                              )}
                              {!hiddenMetaCols.gender && (
                                <td className="px-1.5 py-2 text-center text-[11px] font-bold text-slate-500">
                                  {(row.student.gender || '')[0] || '—'}
                                </td>
                              )}
                              {visibleSubjects.map((sub) => {
                                const sc = row.subjectScores[sub.id];
                                return (
                                  <td key={sub.id} className="px-1.5 py-2 text-center">
                                    {sc ? (
                                      <div className="flex flex-col items-center gap-0.5">
                                        <span className="font-extrabold text-slate-900 text-[12px]">{sc.score}</span>
                                        <div className="flex items-center gap-0.5">
                                          <GradeBadge grade={sc.grade} small />
                                          {showDualCbcOverlay && (
                                            <span
                                              className="px-1 rounded text-[8.5px] font-black"
                                              style={{ backgroundColor: CBC_RUBRIC_META[sc.cbc].bg, color: CBC_RUBRIC_META[sc.cbc].color }}
                                            >
                                              {sc.cbc}
                                            </span>
                                          )}
                                        </div>
                                      </div>
                                    ) : (
                                      <span className="text-slate-300">—</span>
                                    )}
                                  </td>
                                );
                              })}
                              {!hiddenMetaCols.total && (
                                <td className="px-2.5 py-2 text-center font-black text-blue-800 bg-blue-50/40">
                                  {row.totalScore || '—'}
                                </td>
                              )}
                              {!hiddenMetaCols.avg && (
                                <td className="px-2.5 py-2 text-center font-black text-indigo-800 bg-indigo-50/40">
                                  {row.avgScore > 0 ? row.avgScore.toFixed(1) : '—'}
                                </td>
                              )}
                              {!hiddenMetaCols.grade && (
                                <td className="px-2.5 py-2 text-center bg-emerald-50/40">
                                  {row.avgScore > 0 ? <GradeBadge grade={row.meanGrade.grade} /> : '—'}
                                </td>
                              )}
                              {!hiddenMetaCols.points && (
                                <td className="px-2.5 py-2 text-center font-black text-amber-800 bg-amber-50/40">
                                  {row.totalPoints || '—'}
                                </td>
                              )}
                              {!hiddenMetaCols.remarks && (
                                <td className="px-2.5 py-2 text-center text-[10.5px] font-semibold text-slate-600">
                                  {row.avgScore > 0 ? row.meanGrade.remarks?.split(' ')[0] : '—'}
                                </td>
                              )}
                            </tr>
                          ))}
                        </tbody>

                        <tfoot>
                          <tr className="bg-slate-100/90 border-t-2 border-slate-300 font-black">
                            <td colSpan={3 + (!hiddenMetaCols.stream ? 1 : 0) + (!hiddenMetaCols.gender ? 1 : 0)} className="px-3 py-2.5 text-slate-800 sticky left-0 bg-slate-100 z-10">
                              CLASS SUBJECT MEAN
                            </td>
                            {visibleSubjects.map((sub) => {
                              const ss = subjectStats.find((x) => x.subject.id === sub.id);
                              return (
                                <td key={sub.id} className="px-1.5 py-2.5 text-center">
                                  <div className="flex flex-col items-center gap-0.5">
                                    <span className="text-[11px] font-black text-slate-800">{ss && ss.avg > 0 ? ss.avg.toFixed(1) : '—'}</span>
                                    {ss && ss.avg > 0 && <GradeBadge grade={ss.grade.grade} small />}
                                  </div>
                                </td>
                              );
                            })}
                            {!hiddenMetaCols.total && <td className="px-2.5 py-2.5 text-center">—</td>}
                            {!hiddenMetaCols.avg && (
                              <td className="px-2.5 py-2.5 text-center text-indigo-800">
                                {classAvg > 0 ? classAvg.toFixed(1) : '—'}
                              </td>
                            )}
                            {!hiddenMetaCols.grade && (
                              <td className="px-2.5 py-2.5 text-center">
                                {classAvg > 0 ? <GradeBadge grade={classAvgGrade.grade} /> : '—'}
                              </td>
                            )}
                            {!hiddenMetaCols.points && <td className="px-2.5 py-2.5 text-center">—</td>}
                            {!hiddenMetaCols.remarks && <td className="px-2.5 py-2.5 text-center" />}
                          </tr>
                        </tfoot>
                      </table>
                    </div>

                    {/* 15-Record Pagination Footer */}
                    <div className="px-4 py-3 border-t border-slate-200 bg-slate-50/70 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs">
                      <div className="text-slate-600 font-semibold">
                        {perPage <= 0 ? (
                          <>Showing all <strong>{sortedRows.length}</strong> candidates</>
                        ) : (
                          <>
                            Showing{' '}
                            <strong>
                              {(safePage - 1) * perPage + 1}–{Math.min(safePage * perPage, sortedRows.length)}
                            </strong>{' '}
                            of <strong>{sortedRows.length}</strong> candidates
                          </>
                        )}
                      </div>
                      {perPage > 0 && totalPages > 1 && (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            disabled={safePage <= 1}
                            onClick={() => setPage((p) => Math.max(1, p - 1))}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl border border-slate-200 bg-white font-bold disabled:opacity-40 cursor-pointer"
                          >
                            <FiChevronLeft size={13} /> Prev
                          </button>
                          {Array.from({ length: totalPages }, (_, i) => i + 1)
                            .filter((n) => n === 1 || n === totalPages || Math.abs(n - safePage) <= 1)
                            .map((n, i, arr) => {
                              const prev = arr[i - 1];
                              return (
                                <React.Fragment key={n}>
                                  {prev && n - prev > 1 && <span className="px-1 text-slate-400">…</span>}
                                  <button
                                    type="button"
                                    onClick={() => setPage(n)}
                                    className={`w-7 h-7 rounded-xl font-extrabold border cursor-pointer ${
                                      safePage === n ? 'bg-blue-600 border-blue-600 text-white' : 'bg-white border-slate-200 text-slate-700'
                                    }`}
                                  >
                                    {n}
                                  </button>
                                </React.Fragment>
                              );
                            })}
                          <button
                            type="button"
                            disabled={safePage >= totalPages}
                            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl border border-slate-200 bg-white font-bold disabled:opacity-40 cursor-pointer"
                          >
                            Next <FiChevronRight size={13} />
                          </button>
                        </div>
                      )}
                    </div>

                    {/* Class Grade Distribution Summary Bar */}
                    <div className="p-4 border-t border-slate-200 bg-gradient-to-r from-slate-50 to-blue-50/40">
                      <p className="text-[10.5px] font-black uppercase tracking-wider text-slate-600 mb-2">
                        Cohort Mean Grade Distribution ({scoredRows.length} scored candidates)
                      </p>
                      <GradeDistBar data={classGradeDist} total={scoredRows.length} />
                    </div>
                  </>
                )}
              </div>
            )}

            {/* TAB 2: SUBJECT ANALYSIS */}
            {activeTab === 'subject' && (
              <div className="p-4 space-y-5">
                {subjectStats.length === 0 ? (
                  <div className="py-14 text-center text-slate-400 text-sm">No subject scores recorded yet for {formName}.</div>
                ) : (
                  <>
                    <div className="overflow-x-auto rounded-2xl border border-slate-200">
                      <table className="w-full text-xs">
                        <thead>
                          <tr className="bg-gradient-to-r from-blue-50 to-indigo-50 border-b border-slate-200 text-[10.5px] font-black uppercase text-slate-600">
                            <th className="px-3 py-3 text-left">Subject</th>
                            <th className="px-3 py-3 text-center">Sat</th>
                            <th className="px-3 py-3 text-center">Mean %</th>
                            <th className="px-3 py-3 text-center">Grade</th>
                            <th className="px-3 py-3 text-center">Highest</th>
                            <th className="px-3 py-3 text-center">Lowest</th>
                            <th className="px-3 py-3 text-center">Pass Rate</th>
                            <th className="px-3 py-3 text-left min-w-[200px]">Grade Spread</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {[...subjectStats]
                            .sort((a, b) => b.avg - a.avg)
                            .map((ss) => (
                              <tr key={ss.subject.id} className="hover:bg-blue-50/30">
                                <td className="px-3 py-2.5 font-bold text-slate-800">
                                  {ss.subject.subject_name}{' '}
                                  {ss.subject.subject_code && <span className="text-[10px] font-mono text-slate-400">({ss.subject.subject_code})</span>}
                                </td>
                                <td className="px-3 py-2.5 text-center font-semibold">{ss.total}</td>
                                <td className="px-3 py-2.5 text-center font-black text-slate-900">{ss.avg.toFixed(1)}%</td>
                                <td className="px-3 py-2.5 text-center"><GradeBadge grade={ss.grade.grade} /></td>
                                <td className="px-3 py-2.5 text-center font-bold text-emerald-700">{ss.highest}</td>
                                <td className="px-3 py-2.5 text-center font-bold text-rose-600">{ss.lowest}</td>
                                <td className="px-3 py-2.5 text-center font-extrabold text-blue-700">{pctFmt(ss.passRate)}</td>
                                <td className="px-3 py-2.5"><GradeDistBar data={ss.dist} total={ss.total} /></td>
                              </tr>
                            ))}
                        </tbody>
                      </table>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                      {subjectStats.map((ss) => {
                        const valid = sortedRows.filter((r) => r.subjectScores[ss.subject.id]);
                        const top3 = [...valid].sort((a, b) => (b.subjectScores[ss.subject.id]?.score || 0) - (a.subjectScores[ss.subject.id]?.score || 0)).slice(0, 3);
                        const low3 = [...valid].sort((a, b) => (a.subjectScores[ss.subject.id]?.score || 0) - (b.subjectScores[ss.subject.id]?.score || 0)).slice(0, 3);
                        return (
                          <div key={ss.subject.id} className="rounded-2xl border border-slate-200 bg-gradient-to-br from-white to-slate-50/70 p-3.5">
                            <div className="flex items-center justify-between mb-2">
                              <span className="font-black text-xs text-slate-900 truncate">{ss.subject.subject_name}</span>
                              <GradeBadge grade={ss.grade.grade} small />
                            </div>
                            <div className="grid grid-cols-2 gap-2 text-[11px]">
                              <div className="rounded-xl bg-emerald-50/70 border border-emerald-200/70 p-2">
                                <div className="text-[9.5px] font-black text-emerald-700 uppercase mb-1">Top 3</div>
                                {top3.map((r) => (
                                  <div key={r.student.id} className="flex justify-between">
                                    <span className="truncate pr-1 font-semibold text-slate-700">{r.student.first_name}</span>
                                    <span className="font-black text-emerald-700">{r.subjectScores[ss.subject.id]?.score}</span>
                                  </div>
                                ))}
                              </div>
                              <div className="rounded-xl bg-rose-50/70 border border-rose-200/70 p-2">
                                <div className="text-[9.5px] font-black text-rose-700 uppercase mb-1">Need Support</div>
                                {low3.map((r) => (
                                  <div key={r.student.id} className="flex justify-between">
                                    <span className="truncate pr-1 font-semibold text-slate-700">{r.student.first_name}</span>
                                    <span className="font-black text-rose-700">{r.subjectScores[ss.subject.id]?.score}</span>
                                  </div>
                                ))}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </>
                )}
              </div>
            )}

            {/* TAB 3: CLASS BREAKDOWN */}
            {activeTab === 'class' && (
              <div className="p-4 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {[
                    { label: 'Distinction (A / A-)', count: scoredRows.filter((r) => ['A', 'A-'].includes(r.meanGrade.grade)).length, bg: 'from-white to-emerald-50 border-emerald-200', txt: 'text-emerald-700' },
                    { label: 'Credit (B+ / B / B-)', count: scoredRows.filter((r) => ['B+', 'B', 'B-'].includes(r.meanGrade.grade)).length, bg: 'from-white to-blue-50 border-blue-200', txt: 'text-blue-700' },
                    { label: 'Pass (C+ / C / C-)', count: scoredRows.filter((r) => ['C+', 'C', 'C-'].includes(r.meanGrade.grade)).length, bg: 'from-white to-amber-50 border-amber-200', txt: 'text-amber-700' },
                    { label: 'Intervention (D+ – E)', count: scoredRows.filter((r) => ['D+', 'D', 'D-', 'E'].includes(r.meanGrade.grade)).length, bg: 'from-white to-rose-50 border-rose-200', txt: 'text-rose-700' },
                  ].map((t) => (
                    <div key={t.label} className={`rounded-2xl border bg-gradient-to-br p-4 ${t.bg}`}>
                      <p className="text-[11px] font-bold text-slate-500">{t.label}</p>
                      <p className={`text-2xl font-black mt-1 ${t.txt}`}>{t.count}</p>
                      <p className="text-[10.5px] font-semibold text-slate-500 mt-1">
                        {scoredRows.length > 0 ? pctFmt((t.count / scoredRows.length) * 100) : '0%'} of cohort
                      </p>
                    </div>
                  ))}
                </div>

                <div className="rounded-2xl border border-rose-200 bg-rose-50/60 p-4">
                  <h3 className="text-xs font-black uppercase tracking-wider text-rose-800 mb-2">
                    Remedial Focus List (&lt;50% Mean Score)
                  </h3>
                  {scoredRows.filter((r) => r.avgScore < 50).length === 0 ? (
                    <p className="text-xs font-bold text-emerald-700">All scored candidates achieved ≥50%!</p>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                      {scoredRows
                        .filter((r) => r.avgScore < 50)
                        .map((r) => (
                          <button
                            key={r.student.id}
                            type="button"
                            onClick={() => setDossierRow(r)}
                            className="flex items-center justify-between px-3 py-2 rounded-xl bg-white border border-rose-200/70 hover:border-rose-400 text-xs cursor-pointer"
                          >
                            <span className="font-bold text-slate-800 truncate">{r.student.first_name} {r.student.last_name}</span>
                            <span className="flex items-center gap-1.5 shrink-0">
                              <span className="font-black text-rose-600">{r.avgScore.toFixed(1)}%</span>
                              <GradeBadge grade={r.meanGrade.grade} small />
                            </span>
                          </button>
                        ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* TAB 4: STREAM BATTLE */}
            {activeTab === 'stream' && (
              <div className="p-4 space-y-4">
                {streamStats.length === 0 ? (
                  <div className="py-12 text-center text-xs text-slate-400">No stream-level comparison data available.</div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                    {[...streamStats]
                      .sort((a, b) => b.avg - a.avg)
                      .map((ss, idx) => (
                        <div key={ss.stream.id} className="rounded-2xl border border-slate-200 bg-gradient-to-br from-white to-blue-50/40 p-4 shadow-2xs">
                          <div className="flex items-center justify-between mb-2">
                            <div>
                              <span className="text-[10px] font-black text-blue-700 uppercase">#{idx + 1} Stream</span>
                              <h3 className="text-sm font-black text-slate-900">{ss.streamName}</h3>
                              <p className="text-[11px] text-slate-500">{ss.count} active candidates</p>
                            </div>
                            <GradeBadge grade={ss.grade.grade} />
                          </div>
                          <div className="text-xl font-black text-slate-900">{pctFmt(ss.avg)}</div>
                          <div className="mt-2 h-2 rounded-full bg-slate-200/80 overflow-hidden">
                            <div className="h-full bg-blue-600 rounded-full" style={{ width: `${Math.min(100, ss.avg)}%` }} />
                          </div>
                        </div>
                      ))}
                  </div>
                )}
              </div>
            )}

            {/* TAB 5: FORM COMPARISON */}
            {activeTab === 'form' && (
              <div className="p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                {formStats.map((fs) => (
                  <button
                    key={fs.form.id}
                    type="button"
                    onClick={() => {
                      setSelForm(String(fs.form.id));
                      setPage(1);
                      setActiveTab('broadsheet');
                    }}
                    className={`text-left rounded-2xl border p-4 transition-all cursor-pointer ${
                      String(fs.form.id) === selForm
                        ? 'border-blue-500 bg-blue-50/60 shadow-sm'
                        : 'border-slate-200 bg-white hover:border-blue-300'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="font-black text-sm text-slate-900">{fs.form.form_name}</span>
                      {fs.avg > 0 && <GradeBadge grade={fs.grade.grade} />}
                    </div>
                    <div className="text-2xl font-black text-blue-700">{fs.avg > 0 ? pctFmt(fs.avg) : '—'}</div>
                    <p className="text-[11px] text-slate-500 mt-1">
                      {fs.scored}/{fs.count} sat · {fs.scored > 0 ? pctFmt((fs.passes / fs.scored) * 100) : '0%'} pass
                    </p>
                  </button>
                ))}
              </div>
            )}

            {/* TAB 6: SCHOOL OVERVIEW */}
            {activeTab === 'school' && (
              <div className="p-4 space-y-4">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="rounded-2xl border border-blue-200 bg-gradient-to-br from-white to-blue-50 p-3.5">
                    <div className="text-[10px] font-black uppercase text-blue-600">School-Wide Mean</div>
                    <div className="text-xl font-black text-slate-900 mt-1">{schoolAvg > 0 ? pctFmt(schoolAvg) : '—'}</div>
                  </div>
                  <div className="rounded-2xl border border-emerald-200 bg-gradient-to-br from-white to-emerald-50 p-3.5">
                    <div className="text-[10px] font-black uppercase text-emerald-700">Mean Grade</div>
                    <div className="text-xl font-black text-slate-900 mt-1">{schoolAvg > 0 ? getGrade(schoolAvg).grade : '—'}</div>
                  </div>
                  <div className="rounded-2xl border border-indigo-200 bg-gradient-to-br from-white to-indigo-50 p-3.5">
                    <div className="text-[10px] font-black uppercase text-indigo-700">Total Marks Logged</div>
                    <div className="text-xl font-black text-slate-900 mt-1">{allMarks.length}</div>
                  </div>
                  <div className="rounded-2xl border border-amber-200 bg-gradient-to-br from-white to-amber-50 p-3.5">
                    <div className="text-[10px] font-black uppercase text-amber-700">Active Students</div>
                    <div className="text-xl font-black text-slate-900 mt-1">{students.length}</div>
                  </div>
                </div>

                <div className="overflow-x-auto rounded-2xl border border-slate-200">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-[10.5px] font-black uppercase text-slate-500">
                        <th className="px-3 py-2.5 text-left">School-Wide Subject Ranking</th>
                        <th className="px-3 py-2.5 text-center">Entries</th>
                        <th className="px-3 py-2.5 text-center">Mean %</th>
                        <th className="px-3 py-2.5 text-center">Grade</th>
                        <th className="px-3 py-2.5 text-center">Pass Rate</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {(schoolSubjectStats as any[]).map((ss: any) => (
                        <tr key={ss.subject.id} className="hover:bg-slate-50">
                          <td className="px-3 py-2 font-bold text-slate-800">{ss.subject.subject_name}</td>
                          <td className="px-3 py-2 text-center">{ss.total}</td>
                          <td className="px-3 py-2 text-center font-black">{ss.avg.toFixed(1)}%</td>
                          <td className="px-3 py-2 text-center"><GradeBadge grade={ss.grade.grade} small /></td>
                          <td className="px-3 py-2 text-center font-bold text-blue-700">{pctFmt(ss.passRate)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        </>
      )}

      {!isReady && (
        <div className="rounded-2xl border border-slate-200 bg-white py-20 text-center text-slate-400">
          <FiFilter size={32} className="mx-auto mb-2 text-slate-300" />
          <p className="text-sm font-bold text-slate-600">Select Class / Form, Term &amp; Exam Series above to render the Broadsheet</p>
        </div>
      )}

      {/* Click-to-Inspect Student Broadsheet Academic Dossier Modal */}
      <StudentBroadsheetDossierModal
        row={dossierRow}
        subjects={activeSubjects}
        subjectStats={subjectStats}
        onClose={() => setDossierRow(null)}
      />
    </div>
  );
}
