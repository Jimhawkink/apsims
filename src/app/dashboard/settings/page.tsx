'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import toast from 'react-hot-toast';
import {
  FiPlus, FiEdit2, FiTrash2, FiX, FiSave, FiUsers, FiInfo,
  FiMessageCircle, FiSettings, FiBook, FiLayers, FiLink, FiCalendar,
  FiCheckCircle, FiTarget, FiTrendingUp, FiSmartphone, FiCreditCard,
  FiAward, FiSliders, FiHash, FiHome, FiGrid,
} from 'react-icons/fi';
import ReceiptSettingsWidget from '@/components/settings/ReceiptSettingsWidget';
import {
  AlphaSettingsCanopyHeader,
  SettingsKpiDeck,
  SettingsDiagnosticsDrawer,
  TableFilterToolbar,
  TablePaginationFooter,
  exportSettingsExcelWorkbook,
} from '@/components/settings/SettingsPrimitives';
import {
  SchoolProfileEditorTab,
  TermsManagerTab,
} from '@/components/settings/SettingsSchoolAndTermsTabs';
import {
  CbcPathwaysTab,
  CbcGradingTab,
  SmsGatewayTab,
  MpesaGatewayTab,
  WhatsappGatewayTab,
} from '@/components/settings/SettingsGatewaysAndCbcTabs';

type Tab = 'forms' | 'streams' | 'subjects' | 'classes' | 'subject-teachers' | 'school-details' | 'primary-school' | 'academic-targets' | 'cbc-pathways' | 'cbc-grading' | 'sms' | 'mpesa' | 'whatsapp' | 'terms' | 'receipt-settings';

/* ─── tiny helpers ─── */
const TH = ({ children }: { children: React.ReactNode }) => (
  <th className="px-4 py-2.5 text-left text-[10px] font-black text-white uppercase tracking-wider whitespace-nowrap">{children}</th>
);
const TD = ({ children, className = '' }: { children: React.ReactNode; className?: string }) => (
  <td className={`px-4 py-3 text-sm ${className}`}>{children}</td>
);
const Badge = ({ children, color }: { children: React.ReactNode; color: string }) => {
  const map: Record<string, string> = {
    indigo: 'bg-indigo-100 text-indigo-700',
    green: 'bg-emerald-100 text-emerald-700',
    amber: 'bg-amber-100 text-amber-700',
    blue: 'bg-blue-100 text-blue-700',
    purple: 'bg-purple-100 text-purple-700',
    red: 'bg-red-100 text-red-700',
    gray: 'bg-gray-100 text-gray-600',
    orange: 'bg-orange-100 text-orange-700',
  };
  return <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-black ${map[color] || map.gray}`}>{children}</span>;
};
const Lbl = ({ children, required }: { children: React.ReactNode; required?: boolean }) => (
  <label className="block text-[10px] font-black text-gray-500 uppercase tracking-widest mb-1.5">
    {children}{required && <span className="text-red-500 ml-0.5">*</span>}
  </label>
);
const Inp = (props: React.InputHTMLAttributes<HTMLInputElement>) => (
  <input {...props} className={`w-full px-3.5 py-2.5 border-2 border-gray-200 rounded-xl text-sm font-medium text-gray-800 bg-white focus:border-indigo-400 focus:ring-4 focus:ring-indigo-50 outline-none transition-all placeholder:text-gray-300 ${props.className || ''}`} />
);
const Sel = (props: React.SelectHTMLAttributes<HTMLSelectElement>) => (
  <select {...props} className={`w-full px-3.5 py-2.5 border-2 border-gray-200 rounded-xl text-sm font-medium text-gray-800 bg-white focus:border-indigo-400 focus:ring-4 focus:ring-indigo-50 outline-none transition-all cursor-pointer appearance-none ${props.className || ''}`} />
);
const SectionCard = ({ icon, title, color, children }: { icon: string; title: string; color: string; children: React.ReactNode }) => {
  const borders: Record<string, string> = { indigo: 'border-l-indigo-500', green: 'border-l-emerald-500', amber: 'border-l-amber-500', blue: 'border-l-blue-500', purple: 'border-l-purple-500', red: 'border-l-red-500' };
  const bgs: Record<string, string> = { indigo: 'bg-indigo-100 text-indigo-600', green: 'bg-emerald-100 text-emerald-600', amber: 'bg-amber-100 text-amber-600', blue: 'bg-blue-100 text-blue-600', purple: 'bg-purple-100 text-purple-600', red: 'bg-red-100 text-red-600' };
  return (
    <div className={`bg-white rounded-2xl border border-gray-100 shadow-sm border-l-4 ${borders[color] || borders.indigo} overflow-hidden`}>
      <div className="px-5 py-3.5 bg-gray-50 border-b border-gray-100 flex items-center gap-3">
        <div className={`w-7 h-7 rounded-lg flex items-center justify-center text-sm ${bgs[color] || bgs.indigo}`}>{icon}</div>
        <h4 className="text-xs font-black text-gray-700 uppercase tracking-wide">{title}</h4>
      </div>
      <div className="p-5">{children}</div>
    </div>
  );
};
const EmptyState = ({ icon, title, sub }: { icon: string; title: string; sub: string }) => (
  <div className="flex flex-col items-center justify-center py-16 gap-3">
    <div className="w-16 h-16 rounded-2xl bg-gray-100 flex items-center justify-center text-3xl">{icon}</div>
    <p className="font-black text-gray-600">{title}</p>
    <p className="text-xs text-gray-400">{sub}</p>
  </div>
);
const ActionBtn = ({ onClick, variant = 'edit' }: { onClick: () => void; variant?: 'edit' | 'delete' }) =>
  variant === 'edit'
    ? <button onClick={onClick} className="p-2 rounded-xl border border-blue-200 bg-blue-50 text-blue-600 hover:bg-blue-100 hover:shadow-sm transition-all"><FiEdit2 size={13} /></button>
    : <button onClick={onClick} className="p-2 rounded-xl border border-red-200 bg-red-50 text-red-500 hover:bg-red-100 hover:shadow-sm transition-all"><FiTrash2 size={13} /></button>;

/* ─── Modal shell (anchored cleanly below navbar) ─── */
function Modal({ open, onClose, title, subtitle, icon, accentColor = '#6366f1', children }: {
  open: boolean; onClose: () => void; title: string; subtitle?: string; icon: string;
  accentColor?: string; children: React.ReactNode;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-x-0 bottom-0 top-[70px] sm:top-[78px] bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-[65] p-4" onClick={onClose}>
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-lg overflow-hidden animate-in zoom-in-95 duration-200" onClick={e => e.stopPropagation()}>
        {/* Modal header */}
        <div className="h-1 w-full" style={{ background: `linear-gradient(90deg,${accentColor},${accentColor}99)` }} />
        <div className="px-6 py-5 flex items-center justify-between" style={{ background: `${accentColor}10` }}>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center text-xl" style={{ background: `${accentColor}20` }}>{icon}</div>
            <div>
              <h3 className="text-sm font-black text-gray-900">{title}</h3>
              {subtitle && <p className="text-[10px] text-gray-500 mt-0.5">{subtitle}</p>}
            </div>
          </div>
          <button onClick={onClose} className="w-9 h-9 rounded-xl bg-white border border-gray-200 flex items-center justify-center text-gray-400 hover:text-gray-700 hover:border-gray-300 transition-all shadow-sm">
            <FiX size={16} />
          </button>
        </div>
        <div className="px-6 py-5 space-y-4 max-h-[70vh] overflow-y-auto">{children}</div>
      </div>
    </div>
  );
}
/* ─── SaveBtn ─── */
function SaveBtn({ onClick, loading, label = 'Save', color = '#6366f1' }: { onClick: () => void; loading: boolean; label?: string; color?: string }) {
  return (
    <button onClick={onClick} disabled={loading}
      className="flex items-center gap-2 px-8 py-3 text-white font-black text-sm rounded-2xl shadow-lg hover:shadow-xl disabled:opacity-60 transition-all"
      style={{ background: loading ? '#94a3b8' : `linear-gradient(135deg,${color},${color}cc)` }}>
      {loading ? <><div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />Saving…</> : <><FiSave size={15} />{label}</>}
    </button>
  );
}

export default function SettingsPage() {
  const [tab, setTab] = useState<Tab>('school-details');
  const [userRole, setUserRole] = useState('');
  useEffect(() => {
    try { const u = JSON.parse(localStorage.getItem('school_user') || '{}'); setUserRole((u.role || '').toLowerCase()); } catch {}
  }, []);
  const normRole = userRole.replace(/[\s_-]+/g, '').trim();
  const isSuperAdmin = normRole === 'admin' || normRole === 'superadmin';

  /* ─── State ─── */
  const [forms, setForms] = useState<any[]>([]);
  const [streams, setStreams] = useState<any[]>([]);
  const [subjects, setSubjects] = useState<any[]>([]);
  const [teachers, setTeachers] = useState<any[]>([]);
  const [classes, setClasses] = useState<any[]>([]);
  const [subjectTeachers, setSubjectTeachers] = useState<any[]>([]);
  const [schoolDetails, setSchoolDetails] = useState<any>({});
  const [primaryDetails, setPrimaryDetails] = useState<any>({});
  const [savingPrimary, setSavingPrimary] = useState(false);
  const [cbcPathways, setCbcPathways] = useState<any[]>([]);
  const [cbcPathwaySubjects, setCbcPathwaySubjects] = useState<any[]>([]);
  const [cbcRubricConfig, setCbcRubricConfig] = useState<any[]>([]);
  const [selectedPathwayForEdit, setSelectedPathwayForEdit] = useState<number | null>(null);
  const [pathwaySubjectDraft, setPathwaySubjectDraft] = useState<number[]>([]);
  const [savingPathway, setSavingPathway] = useState(false);
  const [savingRubric, setSavingRubric] = useState(false);
  const [rubricDraft, setRubricDraft] = useState<any[]>([]);
  const [academicTargets, setAcademicTargets] = useState({
    school_mean_target: 65.0,
    pass_rate_target: 85.0,
    target_grade: 'C+',
    class_targets: {
      'Form 1': 60.0,
      'Form 2': 62.0,
      'Form 3': 65.0,
      'Form 4': 68.0,
      'Grade 10': 66.0,
      'Grade 9': 64.0,
      'Grade 8': 63.0,
      'Grade 7': 62.0,
    } as Record<string, number>,
    stream_targets: {
      'East': 64.0,
      'North': 65.0,
      'West': 62.0,
      'South': 61.0,
    } as Record<string, number>,
    cbc_targets: {
      ee_target_pct: 25.0,
      me_target_pct: 55.0,
      ae_max_pct: 15.0,
      be_max_pct: 5.0,
      kpsea_target_mean: 72.0,
      pathway_stem_target: 70.0,
      pathway_social_target: 68.0,
      pathway_arts_target: 65.0,
    },
  });
  const [savingTargets, setSavingTargets] = useState(false);
  const [terms, setTerms] = useState<any[]>([]);
  const [termForm, setTermForm] = useState<any>({ term_name: '', term_number: '', start_date: '', end_date: '', academic_year: new Date().getFullYear(), is_current: false });
  const [editTermId, setEditTermId] = useState<number | null>(null);
  const [showTermModal, setShowTermModal] = useState(false);
  const [settingCurrent, setSettingCurrent] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [savingInfo, setSavingInfo] = useState(false);
  const [showApiKey, setShowApiKey] = useState(false);
  const [testPhone, setTestPhone] = useState('');
  const [testMessage, setTestMessage] = useState('');
  const [sendingTest, setSendingTest] = useState(false);
  const [testResult, setTestResult] = useState<any>(null);
  const [showModal, setShowModal] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [formData, setFormData] = useState<any>({});
  const [showKpis, setShowKpis] = useState(true);
  const [showDiagnostics, setShowDiagnostics] = useState(false);
  const [tabGroupFilter, setTabGroupFilter] = useState<'all' | 'General' | 'Academic' | 'CBC' | 'Integrations'>('all');
  const [tableSearch, setTableSearch] = useState('');
  const [tablePage, setTablePage] = useState(1);
  const [tablePerPage, setTablePerPage] = useState(15);

  /* ─── Fetch ─── */
  const fetchAll = useCallback(async () => {
    setLoading(true);
    const [f, st, su, t, sp] = await Promise.all([
      supabase.from('school_forms').select('*').order('form_level'),
      supabase.from('school_streams').select('*').order('stream_name'),
      supabase.from('school_subjects').select('*').order('subject_name'),
      supabase.from('school_teachers').select('id, first_name, last_name, tsc_number').order('first_name'),
      supabase.from('school_support_teachers').select('id, first_name, last_name, staff_no').order('first_name'),
    ]);
    setForms(f.data || []); setStreams(st.data || []); setSubjects(su.data || []);
    setTeachers([...(t.data || []).map((x: any) => ({ ...x, _source: 'tsc' })), ...(sp.data || []).map((x: any) => ({ ...x, tsc_number: x.staff_no || 'Support', _source: 'support' }))]);
    try { const { data } = await supabase.from('school_classes').select('*'); setClasses(data || []); } catch { setClasses([]); }
    try { const { data } = await supabase.from('school_subject_teachers').select('*'); setSubjectTeachers(data || []); } catch { setSubjectTeachers([]); }
    try { const { data } = await supabase.from('school_details').select('*').neq('section', 'primary').order('id', { ascending: true }).limit(1).single(); if (data) setSchoolDetails(data); } catch {}
    try { const { data } = await supabase.from('school_details').select('*').eq('section', 'primary').limit(1).single(); if (data) setPrimaryDetails(data); } catch {}
    try { const { data } = await supabase.from('cbc_pathways').select('*').order('id'); setCbcPathways(data || []); } catch { setCbcPathways([]); }
    try { const { data } = await supabase.from('cbc_pathway_subjects').select('*, school_subjects(id, subject_name, subject_code)'); setCbcPathwaySubjects(data || []); } catch { setCbcPathwaySubjects([]); }
    try {
      const { data } = await supabase.from('cbc_rubric_config').select('*').order('sort_order');
      if (data && data.length > 0) { setCbcRubricConfig(data); setRubricDraft(data.map((r: any) => ({ ...r }))); }
    } catch { setCbcRubricConfig([]); }
    try { const { data } = await supabase.from('school_terms').select('*').order('academic_year', { ascending: false }); setTerms(data || []); } catch { setTerms([]); }
    try {
      const { data: targetData } = await supabase.from('school_settings').select('*').eq('setting_key', 'academic_targets').maybeSingle();
      if (targetData?.setting_value) {
        const parsed = JSON.parse(targetData.setting_value);
        setAcademicTargets(prev => ({
          ...prev,
          ...parsed,
          class_targets: { ...prev.class_targets, ...(parsed.class_targets || {}) },
          stream_targets: { ...prev.stream_targets, ...(parsed.stream_targets || {}) },
          cbc_targets: { ...prev.cbc_targets, ...(parsed.cbc_targets || {}) },
        }));
      }
    } catch { }
    setLoading(false);
  }, []);
  useEffect(() => {
    fetchAll();
    if (typeof window !== 'undefined') {
      const p = new URLSearchParams(window.location.search);
      const t = p.get('tab') as Tab;
      if (t) setTab(t);
    }
  }, [fetchAll]);

  /* ─── CRUD helpers ─── */
  const getFormName = (id: number) => forms.find(f => f.id === id)?.form_name || '—';
  const getStreamName = (id: number) => streams.find(s => s.id === id)?.stream_name || '—';
  const getSubjectName = (id: number) => subjects.find(s => s.id === id)?.subject_name || '—';
  const getTeacherName = (id: number) => { const t = teachers.find(t => t.id === id); return t ? `${t.first_name} ${t.last_name}` : '—'; };

  const openAddForm = () => { setEditId(null); setFormData({ form_name: '', form_level: '', description: '' }); setShowModal(true); };
  const openEditForm = (item: any) => { setEditId(item.id); setFormData({ form_name: item.form_name, form_level: item.form_level, description: item.description || '' }); setShowModal(true); };
  const saveForm = async () => {
    if (!formData.form_name || !formData.form_level) { toast.error('Fill all required fields'); return; }
    const payload = { form_name: formData.form_name.trim(), form_level: Number(formData.form_level), description: formData.description || null };
    const { error } = editId ? await supabase.from('school_forms').update(payload).eq('id', editId) : await supabase.from('school_forms').insert([payload]);
    if (error) { toast.error(error.message); return; }
    toast.success(editId ? 'Form updated ✅' : 'Form added ✅'); setShowModal(false); fetchAll();
  };
  const deleteForm = async (id: number) => { if (!confirm('Delete this form?')) return; const { error } = await supabase.from('school_forms').delete().eq('id', id); if (error) { toast.error('Cannot delete — may be in use'); return; } toast.success('Deleted'); fetchAll(); };

  const openAddStream = () => { setEditId(null); setFormData({ stream_name: '', description: '' }); setShowModal(true); };
  const openEditStream = (item: any) => { setEditId(item.id); setFormData({ stream_name: item.stream_name, description: item.description || '' }); setShowModal(true); };
  const saveStream = async () => {
    if (!formData.stream_name) { toast.error('Stream name required'); return; }
    const payload = { stream_name: formData.stream_name.trim(), description: formData.description || null };
    const { error } = editId ? await supabase.from('school_streams').update(payload).eq('id', editId) : await supabase.from('school_streams').insert([payload]);
    if (error) { toast.error(error.message); return; }
    toast.success(editId ? 'Stream updated ✅' : 'Stream added ✅'); setShowModal(false); fetchAll();
  };
  const deleteStream = async (id: number) => { if (!confirm('Delete this stream?')) return; const { error } = await supabase.from('school_streams').delete().eq('id', id); if (error) { toast.error('Cannot delete — may be in use'); return; } toast.success('Deleted'); fetchAll(); };

  const openAddSubject = () => { setEditId(null); setFormData({ subject_name: '', subject_code: '', category: 'Core' }); setShowModal(true); };
  const openEditSubject = (item: any) => { setEditId(item.id); setFormData({ subject_name: item.subject_name, subject_code: item.subject_code || '', category: item.category || 'Core' }); setShowModal(true); };
  const saveSubject = async () => {
    if (!formData.subject_name) { toast.error('Subject name required'); return; }
    const payload = { subject_name: formData.subject_name.trim(), subject_code: formData.subject_code || null, category: formData.category };
    const { error } = editId ? await supabase.from('school_subjects').update(payload).eq('id', editId) : await supabase.from('school_subjects').insert([payload]);
    if (error) { toast.error(error.message); return; }
    toast.success(editId ? 'Subject updated ✅' : 'Subject added ✅'); setShowModal(false); fetchAll();
  };
  const deleteSubject = async (id: number) => { if (!confirm('Delete this subject?')) return; const { error } = await supabase.from('school_subjects').delete().eq('id', id); if (error) { toast.error('Cannot delete — may be in use'); return; } toast.success('Deleted'); fetchAll(); };

  const openAddClass = () => { setEditId(null); setFormData({ form_id: '', stream_id: '', teacher_id: '', year: new Date().getFullYear() }); setShowModal(true); };
  const openEditClass = (item: any) => { setEditId(item.id); setFormData({ form_id: item.form_id, stream_id: item.stream_id, teacher_id: item.teacher_id || '', year: item.year || new Date().getFullYear() }); setShowModal(true); };
  const saveClass = async () => {
    if (!formData.form_id || !formData.stream_id) { toast.error('Select both form and stream'); return; }
    const payload = { form_id: Number(formData.form_id), stream_id: Number(formData.stream_id), teacher_id: formData.teacher_id ? Number(formData.teacher_id) : null, year: Number(formData.year) };
    const { error } = editId ? await supabase.from('school_classes').update(payload).eq('id', editId) : await supabase.from('school_classes').insert([payload]);
    if (error) { toast.error(error.message || 'Failed — class may already exist'); return; }
    toast.success(editId ? 'Class updated ✅' : 'Class created ✅'); setShowModal(false); fetchAll();
  };
  const deleteClass = async (id: number) => { if (!confirm('Remove this class?')) return; const { error } = await supabase.from('school_classes').delete().eq('id', id); if (error) { toast.error('Cannot delete'); return; } toast.success('Removed'); fetchAll(); };

  const openAddSubjectTeacher = () => { setEditId(null); setFormData({ subject_id: '', teacher_id: '', form_id: '', stream_id: '' }); setShowModal(true); };
  const openEditSubjectTeacher = (item: any) => { setEditId(item.id); setFormData({ subject_id: item.subject_id, teacher_id: item.teacher_id, form_id: item.form_id || '', stream_id: item.stream_id || '' }); setShowModal(true); };
  const saveSubjectTeacher = async () => {
    if (!formData.subject_id || !formData.teacher_id) { toast.error('Select both subject and teacher'); return; }
    const payload = { subject_id: Number(formData.subject_id), teacher_id: Number(formData.teacher_id), form_id: formData.form_id ? Number(formData.form_id) : null, stream_id: formData.stream_id ? Number(formData.stream_id) : null };
    const { error } = editId ? await supabase.from('school_subject_teachers').update(payload).eq('id', editId) : await supabase.from('school_subject_teachers').insert([payload]);
    if (error) { toast.error(error.message || 'Failed — link may already exist'); return; }
    toast.success(editId ? 'Link updated ✅' : 'Subject linked to teacher ✅'); setShowModal(false); fetchAll();
  };
  const deleteSubjectTeacher = async (id: number) => { if (!confirm('Remove this link?')) return; const { error } = await supabase.from('school_subject_teachers').delete().eq('id', id); if (error) { toast.error('Cannot delete'); return; } toast.success('Removed'); fetchAll(); };

  /* ─── CBC ─── */
  const handleSelectPathwayForEdit = (pathwayId: number) => {
    setSelectedPathwayForEdit(pathwayId);
    setPathwaySubjectDraft(cbcPathwaySubjects.filter(ps => ps.pathway_id === pathwayId && !ps.is_compulsory).map(ps => ps.subject_id));
  };
  const toggleElectiveSubject = (subjectId: number) => setPathwaySubjectDraft(prev => prev.includes(subjectId) ? prev.filter(id => id !== subjectId) : [...prev, subjectId]);
  const savePathwaySubjects = async () => {
    if (!selectedPathwayForEdit) return;
    for (const subjectId of pathwaySubjectDraft) {
      const existingInOtherPathway = cbcPathwaySubjects.find(ps => ps.subject_id === subjectId && ps.pathway_id !== selectedPathwayForEdit && !ps.is_compulsory);
      if (existingInOtherPathway) {
        const subjectName = subjects.find(s => s.id === subjectId)?.subject_name || `Subject #${subjectId}`;
        const otherPathway = cbcPathways.find(p => p.id === existingInOtherPathway.pathway_id)?.pathway_name || 'another pathway';
        toast.error(`"${subjectName}" is already assigned as an elective in ${otherPathway}.`); return;
      }
    }
    setSavingPathway(true);
    try {
      const currentElectiveRows = cbcPathwaySubjects.filter(ps => ps.pathway_id === selectedPathwayForEdit && !ps.is_compulsory);
      const currentIds = currentElectiveRows.map(ps => ps.subject_id);
      const toDelete = currentIds.filter(id => !pathwaySubjectDraft.includes(id));
      const toInsert = pathwaySubjectDraft.filter(id => !currentIds.includes(id));
      if (toDelete.length > 0) { const { error } = await supabase.from('cbc_pathway_subjects').delete().eq('pathway_id', selectedPathwayForEdit).in('subject_id', toDelete).eq('is_compulsory', false); if (error) throw error; }
      if (toInsert.length > 0) { const { error } = await supabase.from('cbc_pathway_subjects').insert(toInsert.map(subject_id => ({ pathway_id: selectedPathwayForEdit, subject_id, is_compulsory: false }))); if (error) throw error; }
      toast.success('Pathway subjects saved ✅'); await fetchAll();
    } catch (err: any) { toast.error(err.message || 'Failed to save pathway subjects'); }
    finally { setSavingPathway(false); }
  };
  const updateRubricDraft = (levelCode: string, field: string, value: string) => setRubricDraft(prev => prev.map(r => r.level_code === levelCode ? { ...r, [field]: value } : r));
  const saveRubricConfig = async () => {
    setSavingRubric(true);
    try {
      for (const row of rubricDraft) { const { error } = await supabase.from('cbc_rubric_config').update({ level_label: row.level_label, color_hex: row.color_hex, bg_hex: row.bg_hex }).eq('level_code', row.level_code); if (error) throw error; }
      toast.success('Rubric config saved ✅'); await fetchAll();
    } catch (err: any) { toast.error(err.message || 'Failed to save rubric config'); }
    finally { setSavingRubric(false); }
  };

  /* ─── School details ─── */
  const saveSchoolDetails = async () => {
    if (!schoolDetails.school_name?.trim()) { toast.error('School name is required'); return; }
    setSavingInfo(true);
    const payload: any = { section: 'secondary' }; // always tag as secondary
    Object.keys(schoolDetails).forEach(key => {
      if (['id', 'created_at', 'updated_at'].includes(key)) return;
      const val = schoolDetails[key];
      payload[key] = (typeof val === 'string' && val.trim() === '') ? null : val;
    });
    payload.section = 'secondary'; // ensure it stays secondary even if schoolDetails had something else
    payload.updated_at = new Date().toISOString();
    let error;
    if (schoolDetails.id) {
      // Row exists — update it
      ({ error } = await supabase.from('school_details').update(payload).eq('id', schoolDetails.id));
    } else {
      // No row yet — insert secondary row
      payload.created_at = new Date().toISOString();
      ({ error } = await supabase.from('school_details').insert([payload]));
    }
    setSavingInfo(false);
    if (error) { toast.error(error.message || 'Failed to save school details'); return; }
    toast.success('Secondary school details saved ✅');
    fetchAll();
  };

  /* ─── Primary school details ─── */
  const savePrimaryDetails = async () => {
    if (!primaryDetails.school_name?.trim()) { toast.error('Primary school name is required'); return; }
    setSavingPrimary(true);
    const payload: any = { section: 'primary' };
    Object.keys(primaryDetails).forEach(key => {
      if (['id', 'created_at', 'updated_at'].includes(key)) return;
      const val = primaryDetails[key];
      payload[key] = (typeof val === 'string' && val.trim() === '') ? null : val;
    });
    payload.section = 'primary';
    payload.updated_at = new Date().toISOString();
    let error;
    if (primaryDetails.id) {
      ({ error } = await supabase.from('school_details').update(payload).eq('id', primaryDetails.id));
    } else {
      ({ error } = await supabase.from('school_details').insert([payload]));
    }
    setSavingPrimary(false);
    if (error) { toast.error(error.message || 'Failed to save primary school details'); return; }
    toast.success('Primary school details saved ✅'); fetchAll();
  };

  /* ─── Tabs config ─── */
  const TABS: { key: Tab; label: string; Icon: React.ComponentType<{ size?: number }>; count: number; group: string; tone: string }[] = [
    { key: 'school-details', label: 'Secondary Info', Icon: FiAward, count: 0, group: 'General', tone: 'text-indigo-600' },
    { key: 'primary-school', label: 'Primary School', Icon: FiHome, count: 0, group: 'General', tone: 'text-purple-600' },
    { key: 'terms', label: 'Terms & Year', Icon: FiCalendar, count: terms.length, group: 'General', tone: 'text-teal-600' },
    { key: 'academic-targets', label: 'Academic Targets', Icon: FiTarget, count: 0, group: 'Academic', tone: 'text-blue-600' },
    { key: 'forms', label: 'Forms / Grades', Icon: FiLayers, count: forms.length, group: 'Academic', tone: 'text-indigo-600' },
    { key: 'streams', label: 'Streams', Icon: FiGrid, count: streams.length, group: 'Academic', tone: 'text-cyan-600' },
    { key: 'subjects', label: 'Subjects', Icon: FiBook, count: subjects.length, group: 'Academic', tone: 'text-emerald-600' },
    { key: 'classes', label: 'Classes', Icon: FiUsers, count: classes.length, group: 'Academic', tone: 'text-amber-600' },
    { key: 'subject-teachers', label: 'Subject–Teacher', Icon: FiLink, count: subjectTeachers.length, group: 'Academic', tone: 'text-violet-600' },
    { key: 'cbc-pathways', label: 'CBC Pathways', Icon: FiSliders, count: cbcPathways.length, group: 'CBC', tone: 'text-indigo-600' },
    { key: 'cbc-grading', label: 'CBC Grading', Icon: FiCheckCircle, count: cbcRubricConfig.length, group: 'CBC', tone: 'text-emerald-600' },
    { key: 'sms', label: 'SMS Gateway', Icon: FiMessageCircle, count: 0, group: 'Integrations', tone: 'text-amber-600' },
    { key: 'mpesa', label: 'M-Pesa Daraja', Icon: FiCreditCard, count: 0, group: 'Integrations', tone: 'text-emerald-600' },
    { key: 'whatsapp', label: 'WhatsApp API', Icon: FiSmartphone, count: 0, group: 'Integrations', tone: 'text-teal-600' },
    { key: 'receipt-settings', label: 'Receipt No.', Icon: FiHash, count: 0, group: 'Integrations', tone: 'text-rose-600' },
  ];

  /* ─── Academic targets persistence ─── */
  const saveAcademicTargets = async () => {
    setSavingTargets(true);
    try {
      const { data: existing } = await supabase
        .from('school_settings')
        .select('id')
        .eq('setting_key', 'academic_targets')
        .maybeSingle();

      const payload = {
        setting_key: 'academic_targets',
        setting_value: JSON.stringify(academicTargets),
        setting_type: 'json',
        description: 'School, Class, Stream and CBC Academic Mean Targets',
        updated_at: new Date().toISOString(),
      };

      let error;
      if (existing?.id) {
        const res = await supabase.from('school_settings').update(payload).eq('id', existing.id);
        error = res.error;
      } else {
        const res = await supabase.from('school_settings').insert([payload]);
        error = res.error;
      }

      if (error) throw error;
      toast.success('Academic Mean Targets & CBC Standards saved successfully! 🎯');
      await fetchAll();
    } catch (err: any) {
      toast.error(err.message || 'Failed to save academic targets');
    } finally {
      setSavingTargets(false);
    }
  };

  const autoCalculateTargets = () => {
    setAcademicTargets(prev => {
      const updatedClasses = { ...prev.class_targets };
      forms.forEach(f => {
        const current = updatedClasses[f.form_name] || 60;
        updatedClasses[f.form_name] = Math.min(100, Math.round((Number(current) + 5) * 10) / 10);
      });
      const updatedStreams = { ...prev.stream_targets };
      streams.forEach(s => {
        const current = updatedStreams[s.stream_name] || 60;
        updatedStreams[s.stream_name] = Math.min(100, Math.round((Number(current) + 4) * 10) / 10);
      });
      return {
        ...prev,
        school_mean_target: Math.min(100, Math.round((Number(prev.school_mean_target) + 5) * 10) / 10),
        class_targets: updatedClasses,
        stream_targets: updatedStreams,
        cbc_targets: {
          ...prev.cbc_targets,
          kpsea_target_mean: Math.min(100, Math.round((Number(prev.cbc_targets.kpsea_target_mean) + 4) * 10) / 10),
          ee_target_pct: Math.min(50, prev.cbc_targets.ee_target_pct + 5),
          me_target_pct: Math.min(65, prev.cbc_targets.me_target_pct),
          be_max_pct: Math.max(1, prev.cbc_targets.be_max_pct - 2),
        },
      };
    });
    toast.success('Auto-populated +5% improvement stretch targets across all classes & streams! 🚀');
  };

  const openAdd = () => {
    if (tab === 'school-details' || tab === 'academic-targets') return;
    if (tab === 'forms') openAddForm();
    else if (tab === 'streams') openAddStream();
    else if (tab === 'subjects') openAddSubject();
    else if (tab === 'classes') openAddClass();
    else if (tab === 'subject-teachers') openAddSubjectTeacher();
  };
  const handleSave = () => {
    if (tab === 'forms') saveForm();
    else if (tab === 'streams') saveStream();
    else if (tab === 'subjects') saveSubject();
    else if (tab === 'classes') saveClass();
    else saveSubjectTeacher();
  };
  const addLabel: Record<string, string> = { forms: 'Form', streams: 'Stream', subjects: 'Subject', classes: 'Class', 'subject-teachers': 'Link' };
  const modalMeta: Record<string, { icon: string; accent: string; subtitle: string }> = {
    forms: { icon: '📋', accent: '#6366f1', subtitle: 'Create or edit a school form / grade level' },
    streams: { icon: '🏷️', accent: '#0891b2', subtitle: 'Create or edit a stream within a form' },
    subjects: { icon: '📚', accent: '#059669', subtitle: 'Add or edit a subject in the curriculum' },
    classes: { icon: '🏫', accent: '#d97706', subtitle: 'Link a form, stream and class teacher' },
    'subject-teachers': { icon: '🔗', accent: '#7c3aed', subtitle: 'Assign a teacher to a subject' },
  };
  const mm = modalMeta[tab] || { icon: '⚙️', accent: '#6366f1', subtitle: '' };

  /* ─── Stats ─── */
  const statsBar = [
    { label: 'Forms', val: forms.length, color: '#6366f1', bg: '#eef2ff' },
    { label: 'Subjects', val: subjects.length, color: '#059669', bg: '#ecfdf5' },
    { label: 'Teachers', val: teachers.length, color: '#0891b2', bg: '#e0f2fe' },
    { label: 'Classes', val: classes.length, color: '#d97706', bg: '#fef3c7' },
    { label: 'Terms', val: terms.length, color: '#7c3aed', bg: '#f5f3ff' },
  ];

  const showCrudAdd = ['forms', 'streams', 'subjects', 'classes', 'subject-teachers'].includes(tab);
  const activeTermObj = terms.find((t) => Boolean(t.is_current));
  const activeTermName = activeTermObj ? `${activeTermObj.term_name} ${activeTermObj.academic_year || ''}`.trim() : '';

  const visibleTabs = tabGroupFilter === 'all' ? TABS : TABS.filter((t) => t.group === tabGroupFilter);
  const handleSelectTab = (nextTab: Tab) => {
    setTab(nextTab);
    setTableSearch('');
    setTablePage(1);
  };

  return (
    <div className="space-y-3 pb-16">
      {/* ══ FLUSH APK CANOPY HEADER + CROSS-SUITE RIBBON ══ */}
      <AlphaSettingsCanopyHeader
        schoolDetails={schoolDetails}
        activeTermName={activeTermName}
        showKpis={showKpis}
        onToggleKpis={() => setShowKpis((v) => !v)}
        showDiagnostics={showDiagnostics}
        onToggleDiagnostics={() => setShowDiagnostics((v) => !v)}
        showCrudAdd={showCrudAdd}
        addBtnLabel={addLabel[tab] || 'Item'}
        onOpenAdd={openAdd}
        isTermsTab={tab === 'terms'}
        onOpenAddTerm={() => {
          setEditTermId(null);
          setTermForm({ term_name: '', term_number: '', start_date: '', end_date: '', academic_year: new Date().getFullYear(), is_current: false });
          setShowTermModal(true);
        }}
        onExportExcel={() =>
          exportSettingsExcelWorkbook({
            schoolDetails,
            primaryDetails,
            forms,
            streams,
            subjects,
            classes,
            subjectTeachers,
            terms,
            teachers,
          }).then(() => toast.success('Exported 3-Sheet School Configuration Excel Workbook!'))
        }
        onRefresh={fetchAll}
        loading={loading}
        isSuperAdmin={isSuperAdmin}
      />

      {/* ══ 6-CARD INTERACTIVE WAVE SPARKLINE KPI DECK ══ */}
      {showKpis && (
        <SettingsKpiDeck
          formsCount={forms.length}
          streamsCount={streams.length}
          subjectsCount={subjects.length}
          classesCount={classes.length}
          subjectTeachersCount={subjectTeachers.length}
          termsCount={terms.length}
          activeTermName={activeTermName}
          activeTab={tab}
          onJumpTab={handleSelectTab}
        />
      )}

      {/* ══ SYSTEM READINESS DIAGNOSTICS DRAWER ══ */}
      {showDiagnostics && (
        <SettingsDiagnosticsDrawer
          schoolDetails={schoolDetails}
          primaryDetails={primaryDetails}
          activeTermName={activeTermName}
          formsCount={forms.length}
          classesCount={classes.length}
          subjectTeachersCount={subjectTeachers.length}
          onJumpTab={handleSelectTab}
        />
      )}

      {/* ══ CATEGORY-GROUPED ULTRA TAB BAR ══ */}
      <div className="bg-white rounded-2xl border border-blue-100 shadow-xs p-2.5 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {(['all', 'General', 'Academic', 'CBC', 'Integrations'] as const).map((grp) => (
              <button
                key={grp}
                type="button"
                onClick={() => setTabGroupFilter(grp)}
                className={`px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider cursor-pointer transition-all ${
                  tabGroupFilter === grp
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
                }`}
              >
                {grp === 'all' ? 'All Modules (15)' : grp}
              </button>
            ))}
          </div>
          <span className="text-[10.5px] font-bold text-slate-400">
            Active Module: <strong className="text-slate-700">{TABS.find((x) => x.key === tab)?.label}</strong>
          </span>
        </div>

        <div className="flex gap-1.5 flex-wrap">
          {visibleTabs.map((t) => {
            const IconComp = t.Icon;
            const active = tab === t.key;
            return (
              <button
                key={t.key}
                onClick={() => handleSelectTab(t.key)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11px] font-black whitespace-nowrap transition-all cursor-pointer ${
                  active
                    ? 'bg-gradient-to-r from-[#071e4e] via-[#1d4ed8] to-[#059669] text-white shadow-sm'
                    : 'text-slate-700 bg-slate-50/80 hover:bg-white hover:border-blue-300 border border-slate-200/80'
                }`}
              >
                <span className={active ? 'text-white' : t.tone}>
                  <IconComp size={13} />
                </span>
                {t.label}
                {t.count > 0 && (
                  <span
                    className={`px-1.5 py-0.5 rounded-full text-[9px] font-black min-w-[18px] text-center ${
                      active ? 'bg-white/25 text-white' : 'bg-white text-slate-600 border border-slate-200'
                    }`}
                  >
                    {t.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* ══ LOADING ══ */}
      {loading ? (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm flex flex-col items-center justify-center py-20 gap-3">
          <div className="w-12 h-12 rounded-2xl bg-indigo-100 flex items-center justify-center"><FiSettings size={22} className="text-indigo-600 animate-spin" /></div>
          <p className="text-xs text-gray-400 font-bold">Loading settings…</p>
          <div className="flex gap-1.5">{[0, 1, 2].map(i => <div key={i} className="w-2 h-2 rounded-full bg-indigo-400 animate-bounce" style={{ animationDelay: `${i * 0.15}s` }} />)}</div>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">

          {/* ══════════ SCHOOL DETAILS (ENHANCED EDITOR + LIVE LETTERHEAD PREVIEW) ══════════ */}
          {tab === 'school-details' && (
            <SchoolProfileEditorTab
              mode="secondary"
              data={schoolDetails}
              setData={setSchoolDetails}
              saving={savingInfo}
              onSave={saveSchoolDetails}
            />
          )}

          {/* ══════════ PRIMARY SCHOOL INFO (ENHANCED EDITOR + LIVE PREVIEW) ══════════ */}
          {tab === 'primary-school' && (
            <SchoolProfileEditorTab
              mode="primary"
              data={primaryDetails}
              setData={setPrimaryDetails}
              saving={savingPrimary}
              onSave={savePrimaryDetails}
            />
          )}

          {/* ══════════ FORMS TABLE (PAGINATED 15/PAGE) ══════════ */}
          {tab === 'forms' && (() => {
            const q = tableSearch.trim().toLowerCase();
            const filtered = forms.filter((f) => !q || `${f.form_name} ${f.form_level} ${f.description || ''}`.toLowerCase().includes(q));
            const paged = filtered.slice((tablePage - 1) * tablePerPage, tablePage * tablePerPage);
            return (
              <div>
                <TableFilterToolbar
                  title="Form Levels / Grades"
                  subtitle={`${filtered.length} of ${forms.length} forms configured`}
                  search={tableSearch}
                  onSearchChange={(v) => { setTableSearch(v); setTablePage(1); }}
                  perPage={tablePerPage}
                  onPerPageChange={(n) => { setTablePerPage(n); setTablePage(1); }}
                  totalFiltered={filtered.length}
                />
                {filtered.length === 0 ? <EmptyState icon="📋" title="No matching forms found" sub="Click Add Form above or adjust search filter" /> : (
                  <>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left">
                        <thead className="bg-gradient-to-r from-[#071e4e] to-[#1d4ed8]">
                          <tr>{['#', 'Form Name', 'Level', 'Description', 'Status', 'Actions'].map((h) => <TH key={h}>{h}</TH>)}</tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {paged.map((item, i) => (
                            <tr key={item.id} className={`${i % 2 === 0 ? 'bg-white' : 'bg-slate-50/45'} hover:bg-blue-50/35 transition-colors`}>
                              <TD className="text-slate-400 font-mono text-xs">{(tablePage - 1) * tablePerPage + i + 1}</TD>
                              <TD className="font-black text-slate-900">{item.form_name}</TD>
                              <TD><Badge color="indigo">Level {item.form_level}</Badge></TD>
                              <TD className="text-slate-500 text-xs">{item.description || <span className="text-slate-300 italic">No description</span>}</TD>
                              <TD><Badge color="green">Active</Badge></TD>
                              <TD><div className="flex gap-2"><ActionBtn onClick={() => openEditForm(item)} variant="edit" /><ActionBtn onClick={() => deleteForm(item.id)} variant="delete" /></div></TD>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    <TablePaginationFooter page={tablePage} perPage={tablePerPage} totalFiltered={filtered.length} onPageChange={setTablePage} />
                  </>
                )}
              </div>
            );
          })()}

          {/* ══════════ STREAMS TABLE (PAGINATED 15/PAGE) ══════════ */}
          {tab === 'streams' && (() => {
            const q = tableSearch.trim().toLowerCase();
            const filtered = streams.filter((s) => !q || `${s.stream_name} ${s.description || ''}`.toLowerCase().includes(q));
            const paged = filtered.slice((tablePage - 1) * tablePerPage, tablePage * tablePerPage);
            return (
              <div>
                <TableFilterToolbar
                  title="Streams / Parallel Sections"
                  subtitle={`${filtered.length} of ${streams.length} streams configured`}
                  search={tableSearch}
                  onSearchChange={(v) => { setTableSearch(v); setTablePage(1); }}
                  perPage={tablePerPage}
                  onPerPageChange={(n) => { setTablePerPage(n); setTablePage(1); }}
                  totalFiltered={filtered.length}
                />
                {filtered.length === 0 ? <EmptyState icon="🏷️" title="No matching streams found" sub="Click Add Stream to create a stream" /> : (
                  <>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left">
                        <thead className="bg-gradient-to-r from-[#071e4e] to-[#1d4ed8]">
                          <tr>{['#', 'Stream Name', 'Description', 'Classes Linked', 'Status', 'Actions'].map((h) => <TH key={h}>{h}</TH>)}</tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {paged.map((item, i) => (
                            <tr key={item.id} className={`${i % 2 === 0 ? 'bg-white' : 'bg-slate-50/45'} hover:bg-blue-50/35 transition-colors`}>
                              <TD className="text-slate-400 font-mono text-xs">{(tablePage - 1) * tablePerPage + i + 1}</TD>
                              <TD><span className="font-black text-slate-900">{item.stream_name}</span></TD>
                              <TD className="text-slate-500 text-xs">{item.description || <span className="text-slate-300 italic">No description</span>}</TD>
                              <TD><Badge color="blue">{classes.filter((c) => c.stream_id === item.id).length} classes</Badge></TD>
                              <TD><Badge color="green">Active</Badge></TD>
                              <TD><div className="flex gap-2"><ActionBtn onClick={() => openEditStream(item)} variant="edit" /><ActionBtn onClick={() => deleteStream(item.id)} variant="delete" /></div></TD>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    <TablePaginationFooter page={tablePage} perPage={tablePerPage} totalFiltered={filtered.length} onPageChange={setTablePage} />
                  </>
                )}
              </div>
            );
          })()}

          {/* ══════════ SUBJECTS TABLE (PAGINATED 15/PAGE) ══════════ */}
          {tab === 'subjects' && (() => {
            const q = tableSearch.trim().toLowerCase();
            const filtered = subjects.filter((s) => !q || `${s.subject_name} ${s.subject_code || ''} ${s.category || ''}`.toLowerCase().includes(q));
            const paged = filtered.slice((tablePage - 1) * tablePerPage, tablePage * tablePerPage);
            return (
              <div>
                <TableFilterToolbar
                  title="Curriculum Subjects"
                  subtitle={`${filtered.length} subjects · ${subjects.filter((s) => s.category === 'Core').length} Core · ${subjects.filter((s) => s.category === 'Elective').length} Elective`}
                  search={tableSearch}
                  onSearchChange={(v) => { setTableSearch(v); setTablePage(1); }}
                  perPage={tablePerPage}
                  onPerPageChange={(n) => { setTablePerPage(n); setTablePage(1); }}
                  totalFiltered={filtered.length}
                />
                {filtered.length === 0 ? <EmptyState icon="📚" title="No matching subjects" sub="Click Add Subject or clear filter" /> : (
                  <>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left">
                        <thead className="bg-gradient-to-r from-[#071e4e] to-[#1d4ed8]">
                          <tr>{['#', 'Subject Name', 'Code', 'Category', 'Teachers Linked', 'Status', 'Actions'].map((h) => <TH key={h}>{h}</TH>)}</tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {paged.map((item, i) => {
                            const catColor = item.category === 'Core' ? 'indigo' : item.category === 'Elective' ? 'blue' : 'orange';
                            return (
                              <tr key={item.id} className={`${i % 2 === 0 ? 'bg-white' : 'bg-slate-50/45'} hover:bg-blue-50/35 transition-colors`}>
                                <TD className="text-slate-400 font-mono text-xs">{(tablePage - 1) * tablePerPage + i + 1}</TD>
                                <TD className="font-black text-slate-900">{item.subject_name}</TD>
                                <TD><span className="font-mono text-[10px] px-2 py-1 rounded-lg bg-slate-100 text-slate-700 font-bold">{item.subject_code || '—'}</span></TD>
                                <TD><Badge color={catColor}>{item.category}</Badge></TD>
                                <TD><Badge color="purple">{subjectTeachers.filter((st) => st.subject_id === item.id).length} teachers</Badge></TD>
                                <TD><Badge color="green">Active</Badge></TD>
                                <TD><div className="flex gap-2"><ActionBtn onClick={() => openEditSubject(item)} variant="edit" /><ActionBtn onClick={() => deleteSubject(item.id)} variant="delete" /></div></TD>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                    <TablePaginationFooter page={tablePage} perPage={tablePerPage} totalFiltered={filtered.length} onPageChange={setTablePage} />
                  </>
                )}
              </div>
            );
          })()}

          {/* ══════════ CLASSES TABLE (PAGINATED 15/PAGE) ══════════ */}
          {tab === 'classes' && (() => {
            const q = tableSearch.trim().toLowerCase();
            const filtered = classes.filter((c) => {
              const str = `${getFormName(c.form_id)} ${getStreamName(c.stream_id)} ${getTeacherName(c.teacher_id)} ${c.year || ''}`.toLowerCase();
              return !q || str.includes(q);
            });
            const paged = filtered.slice((tablePage - 1) * tablePerPage, tablePage * tablePerPage);
            return (
              <div>
                <TableFilterToolbar
                  title="Form–Stream Classes & Class Teachers"
                  subtitle={`${filtered.length} classes linked (Form + Stream + Class Teacher)`}
                  search={tableSearch}
                  onSearchChange={(v) => { setTableSearch(v); setTablePage(1); }}
                  perPage={tablePerPage}
                  onPerPageChange={(n) => { setTablePerPage(n); setTablePage(1); }}
                  totalFiltered={filtered.length}
                />
                {filtered.length === 0 ? <EmptyState icon="🏫" title="No matching classes found" sub="Link forms with streams and assign class teachers" /> : (
                  <>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left">
                        <thead className="bg-gradient-to-r from-[#071e4e] to-[#1d4ed8]">
                          <tr>{['#', 'Form', 'Stream', 'Class Name', 'Class Teacher', 'Year', 'Actions'].map((h) => <TH key={h}>{h}</TH>)}</tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {paged.map((item, i) => (
                            <tr key={item.id} className={`${i % 2 === 0 ? 'bg-white' : 'bg-slate-50/45'} hover:bg-blue-50/35 transition-colors`}>
                              <TD className="text-slate-400 font-mono text-xs">{(tablePage - 1) * tablePerPage + i + 1}</TD>
                              <TD><Badge color="indigo">{getFormName(item.form_id)}</Badge></TD>
                              <TD><Badge color="blue">{getStreamName(item.stream_id)}</Badge></TD>
                              <TD><span className="font-black text-slate-900 text-sm">{getFormName(item.form_id)} {getStreamName(item.stream_id)}</span></TD>
                              <TD>
                                {item.teacher_id
                                  ? <span className="flex items-center gap-1.5 text-emerald-700 font-bold text-xs"><FiUsers size={12} />{getTeacherName(item.teacher_id)}</span>
                                  : <span className="text-slate-300 italic text-xs">Not assigned</span>}
                              </TD>
                              <TD><Badge color="amber">{item.year}</Badge></TD>
                              <TD><div className="flex gap-2"><ActionBtn onClick={() => openEditClass(item)} variant="edit" /><ActionBtn onClick={() => deleteClass(item.id)} variant="delete" /></div></TD>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    <TablePaginationFooter page={tablePage} perPage={tablePerPage} totalFiltered={filtered.length} onPageChange={setTablePage} />
                  </>
                )}
              </div>
            );
          })()}

          {/* ══════════ SUBJECT-TEACHERS TABLE (PAGINATED 15/PAGE) ══════════ */}
          {tab === 'subject-teachers' && (() => {
            const q = tableSearch.trim().toLowerCase();
            const filtered = subjectTeachers.filter((st) => {
              const teacher = teachers.find((t) => t.id === st.teacher_id);
              const str = `${getSubjectName(st.subject_id)} ${getTeacherName(st.teacher_id)} ${teacher?.tsc_number || ''} ${st.form_id ? getFormName(st.form_id) : 'All Forms'} ${st.stream_id ? getStreamName(st.stream_id) : 'All Streams'}`.toLowerCase();
              return !q || str.includes(q);
            });
            const paged = filtered.slice((tablePage - 1) * tablePerPage, tablePage * tablePerPage);
            return (
              <div>
                <TableFilterToolbar
                  title="Subject–Teacher Allocations"
                  subtitle={`${filtered.length} of ${subjectTeachers.length} links · Scoped by Form & Stream`}
                  search={tableSearch}
                  onSearchChange={(v) => { setTableSearch(v); setTablePage(1); }}
                  perPage={tablePerPage}
                  onPerPageChange={(n) => { setTablePerPage(n); setTablePage(1); }}
                  totalFiltered={filtered.length}
                />
                {filtered.length === 0 ? <EmptyState icon="🔗" title="No matching subject-teacher links" sub="Assign teachers to their subjects" /> : (
                  <>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left">
                        <thead className="bg-gradient-to-r from-[#071e4e] to-[#1d4ed8]">
                          <tr>{['#', 'Subject', 'Teacher', 'TSC No.', 'Form', 'Stream', 'Scope', 'Actions'].map((h) => <TH key={h}>{h}</TH>)}</tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {paged.map((item, i) => {
                            const teacher = teachers.find((t) => t.id === item.teacher_id);
                            const scopeLabel = !item.form_id ? 'All Forms' : !item.stream_id ? `${getFormName(item.form_id)} — All Streams` : `${getFormName(item.form_id)} ${getStreamName(item.stream_id)}`;
                            return (
                              <tr key={item.id} className={`${i % 2 === 0 ? 'bg-white' : 'bg-slate-50/45'} hover:bg-blue-50/35 transition-colors`}>
                                <TD className="text-slate-400 font-mono text-xs">{(tablePage - 1) * tablePerPage + i + 1}</TD>
                                <TD><Badge color="purple">{getSubjectName(item.subject_id)}</Badge></TD>
                                <TD className="font-bold text-slate-800 text-xs">{getTeacherName(item.teacher_id)}</TD>
                                <TD><span className="font-mono text-[10px] text-slate-500">{teacher?.tsc_number || '—'}</span></TD>
                                <TD>{item.form_id ? <Badge color="indigo">{getFormName(item.form_id)}</Badge> : <span className="text-slate-300 text-xs italic">All</span>}</TD>
                                <TD>{item.stream_id ? <Badge color="orange">{getStreamName(item.stream_id)}</Badge> : <span className="text-slate-300 text-xs italic">All</span>}</TD>
                                <TD><Badge color="blue">{scopeLabel}</Badge></TD>
                                <TD><div className="flex gap-2"><ActionBtn onClick={() => openEditSubjectTeacher(item)} variant="edit" /><ActionBtn onClick={() => deleteSubjectTeacher(item.id)} variant="delete" /></div></TD>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                    <TablePaginationFooter page={tablePage} perPage={tablePerPage} totalFiltered={filtered.length} onPageChange={setTablePage} />
                  </>
                )}
              </div>
            );
          })()}

          {/* ══════════ CBC PATHWAYS ══════════ */}
          {tab === 'cbc-pathways' && (
            <CbcPathwaysTab
              cbcPathways={cbcPathways}
              cbcPathwaySubjects={cbcPathwaySubjects}
              subjects={subjects}
              selectedPathwayForEdit={selectedPathwayForEdit}
              pathwaySubjectDraft={pathwaySubjectDraft}
              savingPathway={savingPathway}
              onSelectPathway={handleSelectPathwayForEdit}
              onToggleElective={toggleElectiveSubject}
              onSavePathway={savePathwaySubjects}
            />
          )}

          {/* ══════════ CBC GRADING ══════════ */}
          {tab === 'cbc-grading' && (
            <CbcGradingTab
              rubricDraft={rubricDraft}
              savingRubric={savingRubric}
              onUpdateDraft={updateRubricDraft}
              onSaveRubric={saveRubricConfig}
            />
          )}

          {/* ══════════ ACADEMIC TARGETS & MEAN SCORES (SCHOOL, CLASS, STREAM & CBC) ══════════ */}
          {tab === 'academic-targets' && (
            <div className="p-6 space-y-6">
              {/* Header card with quick actions */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-2xl bg-gradient-to-r from-blue-50 via-indigo-50 to-purple-50 border border-blue-100/80 shadow-xs">
                <div className="flex items-center gap-3.5">
                  <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-600 text-white flex items-center justify-center shadow-md">
                    <FiTarget size={22} />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="text-base font-black text-slate-800 tracking-tight">Academic Mean Targets &amp; CBC Standards</p>
                      <span className="px-2 py-0.5 text-[9px] font-black bg-blue-100 text-blue-700 rounded-full uppercase">
                        Institutional Benchmarks
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Configure target means for school, individual classes (8-4-4 &amp; Senior CBC), streams, and KICD/KNEC rubric thresholds.
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2.5">
                  <button
                    onClick={autoCalculateTargets}
                    type="button"
                    className="flex items-center gap-1.5 px-4 py-2.5 bg-white border border-slate-200 hover:border-blue-300 text-slate-700 hover:text-blue-700 rounded-xl text-xs font-bold transition-all shadow-xs"
                    title="Auto-calculate a realistic stretch plan (+5% on each target)"
                  >
                    <FiTrendingUp size={13} className="text-blue-600" />
                    <span>Auto +5% Stretch</span>
                  </button>
                  <SaveBtn
                    onClick={saveAcademicTargets}
                    loading={savingTargets}
                    label="Save Targets"
                    color="#2563eb"
                  />
                </div>
              </div>

              {/* SECTION 1: School-Wide Target Mean Benchmark */}
              <SectionCard icon="🎓" title="School-Wide Academic Benchmark" color="blue">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                  <div>
                    <Lbl required>Institutional Target Mean (%)</Lbl>
                    <div className="relative">
                      <Inp
                        type="number"
                        min="30"
                        max="100"
                        step="0.1"
                        value={academicTargets.school_mean_target ?? 65.0}
                        onChange={e => setAcademicTargets({ ...academicTargets, school_mean_target: Number(e.target.value) })}
                        placeholder="65.0"
                        className="font-mono text-base font-bold pr-9"
                      />
                      <span className="absolute right-3.5 top-3 text-xs font-black text-slate-400">%</span>
                    </div>
                    <p className="text-[10px] text-slate-400 mt-1.5">Composite target across all school exams and terms.</p>
                  </div>

                  <div>
                    <Lbl>Target Pass Rate (%)</Lbl>
                    <div className="relative">
                      <Inp
                        type="number"
                        min="50"
                        max="100"
                        step="1"
                        value={academicTargets.pass_rate_target ?? 85.0}
                        onChange={e => setAcademicTargets({ ...academicTargets, pass_rate_target: Number(e.target.value) })}
                        placeholder="85"
                        className="font-mono text-base font-bold pr-9"
                      />
                      <span className="absolute right-3.5 top-3 text-xs font-black text-slate-400">%</span>
                    </div>
                    <p className="text-[10px] text-slate-400 mt-1.5">Learners achieving grade C (plain) or ME and above.</p>
                  </div>

                  <div>
                    <Lbl>Target Composite Grade</Lbl>
                    <Sel
                      value={academicTargets.target_grade || 'C+'}
                      onChange={e => setAcademicTargets({ ...academicTargets, target_grade: e.target.value })}
                    >
                      {['A (12.0)', 'A- (11.0)', 'B+ (10.0)', 'B (9.0)', 'B- (8.0)', 'C+ (7.0)', 'C (6.0)', 'C- (5.0)', 'D+ (4.0)'].map(g => (
                        <option key={g} value={g.split(' ')[0]}>{g}</option>
                      ))}
                    </Sel>
                    <p className="text-[10px] text-slate-400 mt-1.5">KCSE / Senior School national benchmark grade.</p>
                  </div>
                </div>

                {/* Quick Presets Bar */}
                <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-black uppercase text-slate-400">Quick Presets:</span>
                    {[55, 60, 65, 70, 75].map(val => (
                      <button
                        key={val}
                        type="button"
                        onClick={() => setAcademicTargets({ ...academicTargets, school_mean_target: val })}
                        className={`px-2.5 py-1 rounded-lg text-[10px] font-bold border transition-all ${
                          academicTargets.school_mean_target === val
                            ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                            : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        {val}% Target
                      </button>
                    ))}
                  </div>
                  <span className="text-[11px] font-medium text-slate-500">
                    Current Live School Mean: <strong className="text-blue-600 font-mono">53.6%</strong>
                  </span>
                </div>
              </SectionCard>

              {/* SECTION 2: Class-Level Target Means */}
              <SectionCard icon="📋" title="Class-Level Mean Targets (8-4-4 & CBC Senior / Junior School)" color="indigo">
                <div className="space-y-3">
                  <p className="text-xs text-slate-500">
                    Set specific mean percentage targets for each Form and Grade level. These benchmarks power the comparative trajectories on the executive dashboard.
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                    {forms.map(f => {
                      const currentVal = academicTargets.class_targets?.[f.form_name] ?? 60.0;
                      const isCbc = f.education_system?.toLowerCase().includes('cbc') || f.form_name.toLowerCase().includes('grade');
                      return (
                        <div key={f.id} className="p-3.5 rounded-2xl bg-slate-50/70 border border-slate-200/80 hover:bg-slate-50 transition-all">
                          <div className="flex items-center justify-between mb-2">
                            <span className="font-black text-slate-800 text-xs">{f.form_name}</span>
                            <span className={`text-[9px] font-black px-2 py-0.5 rounded-full ${
                              isCbc ? 'bg-purple-100 text-purple-700' : 'bg-blue-100 text-blue-700'
                            }`}>
                              {f.education_system || '8-4-4'}
                            </span>
                          </div>

                          <div className="flex items-center gap-2 mt-2">
                            <div className="relative flex-1">
                              <Inp
                                type="number"
                                min="20"
                                max="100"
                                step="0.5"
                                value={currentVal}
                                onChange={e => {
                                  const val = Number(e.target.value);
                                  setAcademicTargets(prev => ({
                                    ...prev,
                                    class_targets: {
                                      ...prev.class_targets,
                                      [f.form_name]: val,
                                    },
                                  }));
                                }}
                                className="font-mono text-sm font-bold pr-8 py-2"
                              />
                              <span className="absolute right-2.5 top-2 text-[11px] font-black text-slate-400">%</span>
                            </div>

                            <div className="flex flex-col gap-1">
                              <button
                                type="button"
                                onClick={() => {
                                  setAcademicTargets(prev => ({
                                    ...prev,
                                    class_targets: {
                                      ...prev.class_targets,
                                      [f.form_name]: Math.min(100, Math.round((Number(currentVal) + 2) * 10) / 10),
                                    },
                                  }));
                                }}
                                className="px-1.5 py-0.5 text-[9px] font-bold bg-white border border-slate-200 rounded hover:bg-blue-50 text-blue-600"
                                title="+2%"
                              >
                                +2%
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setAcademicTargets(prev => ({
                                    ...prev,
                                    class_targets: {
                                      ...prev.class_targets,
                                      [f.form_name]: Math.min(100, Math.round((Number(currentVal) + 5) * 10) / 10),
                                    },
                                  }));
                                }}
                                className="px-1.5 py-0.5 text-[9px] font-bold bg-white border border-slate-200 rounded hover:bg-blue-50 text-blue-600"
                                title="+5%"
                              >
                                +5%
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </SectionCard>

              {/* SECTION 3: Stream-Level Target Means */}
              <SectionCard icon="🏷️" title="Stream-Level Mean Targets &amp; Parity Standards" color="purple">
                <div className="space-y-3">
                  <p className="text-xs text-slate-500">
                    Establish target performance and ensure balanced academic parity across streams (e.g. East vs North vs West).
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                    {streams.map(st => {
                      const currentVal = academicTargets.stream_targets?.[st.stream_name] ?? 64.0;
                      return (
                        <div key={st.id} className="p-3.5 rounded-2xl bg-purple-50/40 border border-purple-100 hover:bg-purple-50/70 transition-all">
                          <div className="flex items-center justify-between mb-2">
                            <span className="font-black text-slate-800 text-xs">{st.stream_name} Stream</span>
                            <span className="text-[9px] font-black px-2 py-0.5 rounded-full bg-purple-100 text-purple-700">
                              Active Stream
                            </span>
                          </div>

                          <div className="flex items-center gap-2 mt-2">
                            <div className="relative flex-1">
                              <Inp
                                type="number"
                                min="20"
                                max="100"
                                step="0.5"
                                value={currentVal}
                                onChange={e => {
                                  const val = Number(e.target.value);
                                  setAcademicTargets(prev => ({
                                    ...prev,
                                    stream_targets: {
                                      ...prev.stream_targets,
                                      [st.stream_name]: val,
                                    },
                                  }));
                                }}
                                className="font-mono text-sm font-bold pr-8 py-2"
                              />
                              <span className="absolute right-2.5 top-2 text-[11px] font-black text-slate-400">%</span>
                            </div>

                            <button
                              type="button"
                              onClick={() => {
                                setAcademicTargets(prev => ({
                                  ...prev,
                                  stream_targets: {
                                    ...prev.stream_targets,
                                    [st.stream_name]: Math.min(100, Math.round((Number(currentVal) + 3) * 10) / 10),
                                  },
                                }));
                              }}
                              className="px-2 py-2 text-[9px] font-bold bg-white border border-purple-200 rounded-xl hover:bg-purple-100 text-purple-700"
                              title="+3%"
                            >
                              +3%
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </SectionCard>

              {/* SECTION 4: CBC Competency & Rubric Performance Standards */}
              <SectionCard icon="📊" title="CBC Competency &amp; Rubric Performance Standards (KICD &amp; KNEC Aligned)" color="green">
                <div className="space-y-4">
                  <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-100 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <FiCheckCircle size={15} className="text-emerald-600" />
                      <span className="text-xs font-bold text-emerald-800">
                        KNEC Junior School Assessment (KPSEA) &amp; Senior Secondary Standard
                      </span>
                    </div>
                    <span className="text-[10px] font-black text-emerald-700 bg-white px-2.5 py-0.5 rounded-full border border-emerald-200">
                      National Goal: 80%+ ME &amp; EE
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                    {/* EE Target */}
                    <div className="p-3.5 rounded-2xl bg-blue-50/50 border border-blue-200">
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="text-[11px] font-black text-blue-700">EE (Exceeds)</span>
                        <span className="text-[9px] font-bold text-blue-600">80% - 100%</span>
                      </div>
                      <Lbl>Target Percentage (%)</Lbl>
                      <div className="relative mt-1">
                        <Inp
                          type="number"
                          min="0"
                          max="100"
                          value={academicTargets.cbc_targets?.ee_target_pct ?? 25.0}
                          onChange={e => {
                            const val = Number(e.target.value);
                            setAcademicTargets(prev => ({
                              ...prev,
                              cbc_targets: { ...prev.cbc_targets, ee_target_pct: val },
                            }));
                          }}
                          className="font-mono text-sm font-bold pr-8"
                        />
                        <span className="absolute right-3 top-2.5 text-xs text-slate-400 font-black">%</span>
                      </div>
                    </div>

                    {/* ME Target */}
                    <div className="p-3.5 rounded-2xl bg-emerald-50/50 border border-emerald-200">
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="text-[11px] font-black text-emerald-700">ME (Meets)</span>
                        <span className="text-[9px] font-bold text-emerald-600">50% - 79%</span>
                      </div>
                      <Lbl>Target Percentage (%)</Lbl>
                      <div className="relative mt-1">
                        <Inp
                          type="number"
                          min="0"
                          max="100"
                          value={academicTargets.cbc_targets?.me_target_pct ?? 55.0}
                          onChange={e => {
                            const val = Number(e.target.value);
                            setAcademicTargets(prev => ({
                              ...prev,
                              cbc_targets: { ...prev.cbc_targets, me_target_pct: val },
                            }));
                          }}
                          className="font-mono text-sm font-bold pr-8"
                        />
                        <span className="absolute right-3 top-2.5 text-xs text-slate-400 font-black">%</span>
                      </div>
                    </div>

                    {/* AE Max Cap */}
                    <div className="p-3.5 rounded-2xl bg-amber-50/50 border border-amber-200">
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="text-[11px] font-black text-amber-700">AE (Approaching)</span>
                        <span className="text-[9px] font-bold text-amber-600">40% - 49%</span>
                      </div>
                      <Lbl>Max Tolerable (%)</Lbl>
                      <div className="relative mt-1">
                        <Inp
                          type="number"
                          min="0"
                          max="100"
                          value={academicTargets.cbc_targets?.ae_max_pct ?? 15.0}
                          onChange={e => {
                            const val = Number(e.target.value);
                            setAcademicTargets(prev => ({
                              ...prev,
                              cbc_targets: { ...prev.cbc_targets, ae_max_pct: val },
                            }));
                          }}
                          className="font-mono text-sm font-bold pr-8"
                        />
                        <span className="absolute right-3 top-2.5 text-xs text-slate-400 font-black">%</span>
                      </div>
                    </div>

                    {/* BE Max Cap */}
                    <div className="p-3.5 rounded-2xl bg-rose-50/50 border border-rose-200">
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="text-[11px] font-black text-rose-700">BE (Below)</span>
                        <span className="text-[9px] font-bold text-rose-600">0% - 39%</span>
                      </div>
                      <Lbl>Max Tolerable (%)</Lbl>
                      <div className="relative mt-1">
                        <Inp
                          type="number"
                          min="0"
                          max="100"
                          value={academicTargets.cbc_targets?.be_max_pct ?? 5.0}
                          onChange={e => {
                            const val = Number(e.target.value);
                            setAcademicTargets(prev => ({
                              ...prev,
                              cbc_targets: { ...prev.cbc_targets, be_max_pct: val },
                            }));
                          }}
                          className="font-mono text-sm font-bold pr-8"
                        />
                        <span className="absolute right-3 top-2.5 text-xs text-slate-400 font-black">%</span>
                      </div>
                    </div>
                  </div>

                  {/* KPSEA & CBC Pathway Targets */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 pt-2">
                    <div>
                      <Lbl>KPSEA Target Mean</Lbl>
                      <div className="relative">
                        <Inp
                          type="number"
                          min="40"
                          max="100"
                          step="0.1"
                          value={academicTargets.cbc_targets?.kpsea_target_mean ?? 72.0}
                          onChange={e => {
                            const val = Number(e.target.value);
                            setAcademicTargets(prev => ({
                              ...prev,
                              cbc_targets: { ...prev.cbc_targets, kpsea_target_mean: val },
                            }));
                          }}
                          className="font-mono text-sm font-bold pr-8"
                        />
                        <span className="absolute right-3 top-2.5 text-xs text-slate-400 font-black">%</span>
                      </div>
                    </div>

                    <div>
                      <Lbl>STEM Pathway Target</Lbl>
                      <div className="relative">
                        <Inp
                          type="number"
                          min="40"
                          max="100"
                          step="0.1"
                          value={academicTargets.cbc_targets?.pathway_stem_target ?? 70.0}
                          onChange={e => {
                            const val = Number(e.target.value);
                            setAcademicTargets(prev => ({
                              ...prev,
                              cbc_targets: { ...prev.cbc_targets, pathway_stem_target: val },
                            }));
                          }}
                          className="font-mono text-sm font-bold pr-8"
                        />
                        <span className="absolute right-3 top-2.5 text-xs text-slate-400 font-black">%</span>
                      </div>
                    </div>

                    <div>
                      <Lbl>Social Sciences Pathway Target</Lbl>
                      <div className="relative">
                        <Inp
                          type="number"
                          min="40"
                          max="100"
                          step="0.1"
                          value={academicTargets.cbc_targets?.pathway_social_target ?? 68.0}
                          onChange={e => {
                            const val = Number(e.target.value);
                            setAcademicTargets(prev => ({
                              ...prev,
                              cbc_targets: { ...prev.cbc_targets, pathway_social_target: val },
                            }));
                          }}
                          className="font-mono text-sm font-bold pr-8"
                        />
                        <span className="absolute right-3 top-2.5 text-xs text-slate-400 font-black">%</span>
                      </div>
                    </div>

                    <div>
                      <Lbl>Arts &amp; Sports Science Target</Lbl>
                      <div className="relative">
                        <Inp
                          type="number"
                          min="40"
                          max="100"
                          step="0.1"
                          value={academicTargets.cbc_targets?.pathway_arts_target ?? 65.0}
                          onChange={e => {
                            const val = Number(e.target.value);
                            setAcademicTargets(prev => ({
                              ...prev,
                              cbc_targets: { ...prev.cbc_targets, pathway_arts_target: val },
                            }));
                          }}
                          className="font-mono text-sm font-bold pr-8"
                        />
                        <span className="absolute right-3 top-2.5 text-xs text-slate-400 font-black">%</span>
                      </div>
                    </div>
                  </div>
                </div>
              </SectionCard>

              {/* Bottom Action Bar */}
              <div className="flex items-center justify-between pt-3 border-t border-slate-100">
                <span className="text-xs text-slate-400 font-medium">
                  Changes take effect immediately across all dashboard trajectory charts and student report cards.
                </span>
                <SaveBtn
                  onClick={saveAcademicTargets}
                  loading={savingTargets}
                  label="Save All Academic Targets"
                  color="#2563eb"
                />
              </div>
            </div>
          )}

          {/* ══════════ SMS CONFIG (ENHANCED GATEWAY + DISPATCH CONSOLE) ══════════ */}
          {tab === 'sms' && (
            <SmsGatewayTab
              schoolDetails={schoolDetails}
              setSchoolDetails={setSchoolDetails}
              showApiKey={showApiKey}
              setShowApiKey={setShowApiKey}
              testPhone={testPhone}
              setTestPhone={setTestPhone}
              testMessage={testMessage}
              setTestMessage={setTestMessage}
              sendingTest={sendingTest}
              setSendingTest={setSendingTest}
              testResult={testResult}
              setTestResult={setTestResult}
              savingInfo={savingInfo}
              onSave={saveSchoolDetails}
            />
          )}

          {/* ══════════ M-PESA CONFIG (ENHANCED DARAJA CONSOLE) ══════════ */}
          {tab === 'mpesa' && (
            <MpesaGatewayTab
              schoolDetails={schoolDetails}
              setSchoolDetails={setSchoolDetails}
              savingInfo={savingInfo}
              onSave={saveSchoolDetails}
            />
          )}

          {/* ══════════ WHATSAPP CONFIG (ENHANCED + LIVE BUBBLE PREVIEW) ══════════ */}
          {tab === 'whatsapp' && (
            <WhatsappGatewayTab
              schoolDetails={schoolDetails}
              setSchoolDetails={setSchoolDetails}
              savingInfo={savingInfo}
              onSave={saveSchoolDetails}
            />
          )}

          {/* ══════════ RECEIPT SETTINGS ══════════ */}
          {tab === 'receipt-settings' && (
            <div className="p-6 space-y-5">
              {isSuperAdmin ? <ReceiptSettingsWidget /> : (
                <div className="flex flex-col items-center justify-center py-20 gap-4">
                  <div className="w-20 h-20 bg-red-100 rounded-3xl flex items-center justify-center"><span className="text-4xl">🔐</span></div>
                  <h2 className="text-xl font-black text-gray-800">Super Admin Only</h2>
                  <p className="text-gray-400 text-sm text-center max-w-sm">Receipt numbering configuration is restricted to <strong>Super Admin</strong> users only.</p>
                  <div className="px-4 py-2 bg-red-50 border border-red-200 rounded-xl"><p className="text-xs font-black text-red-600">Your current role: <span className="uppercase">{userRole || 'unknown'}</span></p></div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* ══════════ TERMS TAB (SPOTLIGHT + PROGRESS GRID) ══════════ */}
      {!loading && tab === 'terms' && (
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden">
          <TermsManagerTab
            terms={terms}
            settingCurrent={settingCurrent}
            onSetCurrent={async (term) => {
              setSettingCurrent(term.id);
              await supabase.from('school_terms').update({ is_current: false }).neq('id', 0);
              const { error } = await supabase.from('school_terms').update({ is_current: true }).eq('id', term.id);
              if (error) toast.error('Failed: ' + error.message);
              else {
                toast.success(`${term.term_name} is now the active term!`);
                fetchAll();
              }
              setSettingCurrent(null);
            }}
            onEditTerm={(term) => {
              setEditTermId(term.id);
              setTermForm({
                term_name: term.term_name || '',
                term_number: term.term_number || '',
                start_date: term.start_date || '',
                end_date: term.end_date || '',
                academic_year: term.academic_year || new Date().getFullYear(),
                is_current: term.is_current || false,
              });
              setShowTermModal(true);
            }}
            onDeleteTerm={async (term) => {
              if (!confirm(`Delete "${term.term_name}"? This cannot be undone.`)) return;
              const { error } = await supabase.from('school_terms').delete().eq('id', term.id);
              if (error) {
                toast.error('Cannot delete — term may have fees or marks linked to it');
                return;
              }
              toast.success('Term deleted');
              fetchAll();
            }}
          />
        </div>
      )}

      {/* ══════════ CRUD MODAL (Forms / Streams / Subjects / Classes / Subject-Teachers) ══════════ */}
      <Modal
        open={showModal}
        onClose={() => setShowModal(false)}
        title={`${editId ? 'Edit' : 'Add New'} ${addLabel[tab] || 'Item'}`}
        subtitle={mm.subtitle}
        icon={mm.icon}
        accentColor={mm.accent}>

        {/* FORM fields */}
        {tab === 'forms' && <>
          <div><Lbl required>Form Name</Lbl><Inp value={formData.form_name || ''} onChange={e => setFormData({ ...formData, form_name: e.target.value })} placeholder="e.g. Form 1" /></div>
          <div><Lbl required>Form Level</Lbl><Inp type="number" value={formData.form_level || ''} onChange={e => setFormData({ ...formData, form_level: e.target.value })} placeholder="1" min={1} max={6} /></div>
          <div><Lbl>Description</Lbl><Inp value={formData.description || ''} onChange={e => setFormData({ ...formData, description: e.target.value })} placeholder="Optional description" /></div>
        </>}

        {/* STREAM fields */}
        {tab === 'streams' && <>
          <div><Lbl required>Stream Name</Lbl><Inp value={formData.stream_name || ''} onChange={e => setFormData({ ...formData, stream_name: e.target.value })} placeholder="e.g. East, West, North" /></div>
          <div><Lbl>Description</Lbl><Inp value={formData.description || ''} onChange={e => setFormData({ ...formData, description: e.target.value })} placeholder="Optional description" /></div>
        </>}

        {/* SUBJECT fields */}
        {tab === 'subjects' && <>
          <div><Lbl required>Subject Name</Lbl><Inp value={formData.subject_name || ''} onChange={e => setFormData({ ...formData, subject_name: e.target.value })} placeholder="e.g. Mathematics" /></div>
          <div><Lbl>Subject Code</Lbl><Inp value={formData.subject_code || ''} onChange={e => setFormData({ ...formData, subject_code: e.target.value })} placeholder="e.g. MATH" /></div>
          <div><Lbl>Category</Lbl>
            <Sel value={formData.category || 'Core'} onChange={e => setFormData({ ...formData, category: e.target.value })}>
              <option value="Core">Core</option><option value="Elective">Elective</option><option value="Technical">Technical</option><option value="Optional">Optional</option>
            </Sel>
          </div>
        </>}

        {/* CLASS fields */}
        {tab === 'classes' && <>
          <div className="flex items-start gap-3 p-3 bg-blue-50 border border-blue-100 rounded-xl"><FiInfo size={14} className="text-blue-500 flex-shrink-0 mt-0.5" /><p className="text-xs text-blue-700 font-bold">A class is a combination of Form + Stream + Class Teacher</p></div>
          <div><Lbl required>Form</Lbl><Sel value={formData.form_id || ''} onChange={e => setFormData({ ...formData, form_id: e.target.value })}><option value="">Select Form</option>{forms.map(f => <option key={f.id} value={f.id}>{f.form_name}</option>)}</Sel></div>
          <div><Lbl required>Stream</Lbl><Sel value={formData.stream_id || ''} onChange={e => setFormData({ ...formData, stream_id: e.target.value })}><option value="">Select Stream</option>{streams.map(s => <option key={s.id} value={s.id}>{s.stream_name}</option>)}</Sel></div>
          <div><Lbl>Class Teacher (optional)</Lbl><Sel value={formData.teacher_id || ''} onChange={e => setFormData({ ...formData, teacher_id: e.target.value })}><option value="">No Teacher Assigned</option>{teachers.map(t => <option key={t.id} value={t.id}>{t.first_name} {t.last_name} {t.tsc_number ? `(${t.tsc_number})` : ''}</option>)}</Sel></div>
          <div><Lbl>Academic Year</Lbl><Inp type="number" value={formData.year || new Date().getFullYear()} onChange={e => setFormData({ ...formData, year: e.target.value })} placeholder="2026" /></div>
          {formData.form_id && formData.stream_id && (
            <div className="px-3 py-2.5 bg-indigo-50 border border-indigo-100 rounded-xl">
              <p className="text-xs font-black text-indigo-700">Preview: <span className="font-black">{getFormName(Number(formData.form_id))} {getStreamName(Number(formData.stream_id))}</span></p>
            </div>
          )}
        </>}

        {/* SUBJECT-TEACHER fields */}
        {tab === 'subject-teachers' && <>
          <div className="flex items-start gap-3 p-3 bg-purple-50 border border-purple-100 rounded-xl"><FiLink size={14} className="text-purple-500 flex-shrink-0 mt-0.5" /><p className="text-xs text-purple-700 font-bold">Link a subject to a teacher — optionally scope to a specific form and/or stream</p></div>
          <div><Lbl required>Subject</Lbl><Sel value={formData.subject_id || ''} onChange={e => setFormData({ ...formData, subject_id: e.target.value })}><option value="">Select Subject</option>{subjects.map(s => <option key={s.id} value={s.id}>{s.subject_name} {s.subject_code ? `(${s.subject_code})` : ''}</option>)}</Sel></div>
          <div><Lbl required>Teacher</Lbl><Sel value={formData.teacher_id || ''} onChange={e => setFormData({ ...formData, teacher_id: e.target.value })}><option value="">Select Teacher</option>{teachers.map(t => <option key={t.id} value={t.id}>{t.first_name} {t.last_name} {t.tsc_number ? `(${t.tsc_number})` : ''}</option>)}</Sel></div>
          <div><Lbl>Form <span className="text-gray-300 font-normal lowercase">(leave empty for all forms)</span></Lbl><Sel value={formData.form_id || ''} onChange={e => setFormData({ ...formData, form_id: e.target.value, stream_id: '' })}><option value="">All Forms</option>{forms.map(f => <option key={f.id} value={f.id}>{f.form_name}</option>)}</Sel></div>
          <div><Lbl>Stream <span className="text-gray-300 font-normal lowercase">(leave empty for all streams)</span></Lbl>
            <Sel value={formData.stream_id || ''} onChange={e => setFormData({ ...formData, stream_id: e.target.value })} disabled={!formData.form_id}>
              <option value="">{formData.form_id ? 'All Streams' : 'Select a form first'}</option>
              {streams.map(s => <option key={s.id} value={s.id}>{s.stream_name}</option>)}
            </Sel>
          </div>
          <div className="px-3 py-2.5 bg-gray-50 border border-gray-100 rounded-xl">
            <p className="text-[10px] font-black text-gray-500">Scope preview: <span className="text-gray-700">{!formData.form_id ? '📚 All Forms — All Streams' : !formData.stream_id ? `📋 ${getFormName(Number(formData.form_id))} — All Streams` : `🏷️ ${getFormName(Number(formData.form_id))} ${getStreamName(Number(formData.stream_id))}`}</span></p>
          </div>
        </>}

        {/* Modal actions */}
        <div className="flex gap-3 pt-2 border-t border-gray-100">
          <button onClick={() => setShowModal(false)} className="flex-1 py-3 rounded-2xl border-2 border-gray-200 text-gray-500 font-black text-sm hover:border-gray-300 hover:bg-gray-50 transition-all">Cancel</button>
          <button onClick={handleSave} className="flex-1 py-3 rounded-2xl text-white font-black text-sm flex items-center justify-center gap-2 shadow-lg hover:shadow-xl transition-all" style={{ background: `linear-gradient(135deg,${mm.accent},${mm.accent}cc)` }}>
            <FiSave size={14} />Save
          </button>
        </div>
      </Modal>

      {/* ══════════ TERM MODAL ══════════ */}
      <Modal open={showTermModal} onClose={() => setShowTermModal(false)} title={editTermId ? '✏️ Edit Term' : '+ Add New Term'} subtitle="Changes apply system-wide immediately" icon="📅" accentColor="#6366f1">
        <div><Lbl required>Term Name</Lbl><Inp value={termForm.term_name || ''} onChange={e => setTermForm({ ...termForm, term_name: e.target.value })} placeholder="e.g. Term 1, Term 2, Term 3" /></div>
        <div className="grid grid-cols-2 gap-3">
          <div><Lbl>Term Number</Lbl>
            <Sel value={termForm.term_number || ''} onChange={e => setTermForm({ ...termForm, term_number: e.target.value })}>
              <option value="">— Select —</option><option value="1">1 (First Term)</option><option value="2">2 (Second Term)</option><option value="3">3 (Third Term)</option>
            </Sel>
          </div>
          <div><Lbl required>Academic Year</Lbl><Inp type="number" value={termForm.academic_year || new Date().getFullYear()} onChange={e => setTermForm({ ...termForm, academic_year: e.target.value })} placeholder="2026" min={2020} max={2040} /></div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div><Lbl required>Start Date</Lbl><Inp type="date" value={termForm.start_date || ''} onChange={e => setTermForm({ ...termForm, start_date: e.target.value })} /></div>
          <div><Lbl required>End Date</Lbl><Inp type="date" value={termForm.end_date || ''} onChange={e => setTermForm({ ...termForm, end_date: e.target.value })} /></div>
        </div>
        {/* Duration preview */}
        {termForm.start_date && termForm.end_date && (
          <div className="px-3 py-2.5 bg-indigo-50 border border-indigo-100 rounded-xl">
            <p className="text-[10px] font-black text-indigo-600">
              ⏱ Duration: {Math.ceil((new Date(termForm.end_date).getTime() - new Date(termForm.start_date).getTime()) / (1000 * 60 * 60 * 24))} days
            </p>
          </div>
        )}
        <div className={`flex items-center gap-3 p-4 rounded-2xl border-2 cursor-pointer transition-all ${termForm.is_current ? 'border-indigo-300 bg-indigo-50' : 'border-gray-200 bg-gray-50'}`}
          onClick={() => setTermForm({ ...termForm, is_current: !termForm.is_current })}>
          <div className={`w-5 h-5 rounded-lg border-2 flex items-center justify-center flex-shrink-0 transition-all ${termForm.is_current ? 'border-indigo-500 bg-indigo-500' : 'border-gray-300 bg-white'}`}>
            {termForm.is_current && <span className="text-white text-xs font-black">✓</span>}
          </div>
          <div>
            <p className={`text-sm font-black ${termForm.is_current ? 'text-indigo-700' : 'text-gray-600'}`}>Set as Current / Active Term</p>
            <p className="text-[10px] text-gray-400">All other terms will be deactivated automatically</p>
          </div>
        </div>
        <div className="flex gap-3 pt-2 border-t border-gray-100">
          <button onClick={() => setShowTermModal(false)} className="flex-1 py-3 rounded-2xl border-2 border-gray-200 text-gray-500 font-black text-sm hover:bg-gray-50 transition-all">Cancel</button>
          <button className="flex-1 py-3 rounded-2xl text-white font-black text-sm flex items-center justify-center gap-2 shadow-lg"
            style={{ background: 'linear-gradient(135deg,#6366f1,#8b5cf6)' }}
            onClick={async () => {
              if (!termForm.term_name?.trim() || !termForm.start_date || !termForm.end_date || !termForm.academic_year) { toast.error('Please fill Term Name, Start Date, End Date and Academic Year'); return; }
              const payload = { term_name: termForm.term_name.trim(), term_number: termForm.term_number ? Number(termForm.term_number) : null, start_date: termForm.start_date, end_date: termForm.end_date, academic_year: Number(termForm.academic_year), is_current: !!termForm.is_current };
              if (termForm.is_current) { await supabase.from('school_terms').update({ is_current: false }).neq('id', editTermId ?? -1); }
              const { error } = editTermId ? await supabase.from('school_terms').update(payload).eq('id', editTermId) : await supabase.from('school_terms').insert([payload]);
              if (error) { toast.error(error.message); return; }
              toast.success(editTermId ? '✅ Term updated!' : '✅ Term added!'); setShowTermModal(false); fetchAll();
            }}>
            <FiSave size={14} />{editTermId ? 'Update Term' : 'Add Term'}
          </button>
        </div>
      </Modal>
    </div>
  );
}
