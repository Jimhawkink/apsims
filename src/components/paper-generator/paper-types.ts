import ExcelJS from 'exceljs';

export type CurriculumEngineId = '8-4-4' | 'CBC-PRIMARY' | 'CBC-JSS' | 'CBC-SENIOR';

export interface QuestionOption {
  key: string;
  value: string;
}

export interface PaperQuestionItem {
  id: number | string;
  subject_id?: number;
  form_id?: number | null;
  question_text: string;
  question_type: string;
  difficulty: 'easy' | 'medium' | 'hard' | string;
  marks: number;
  options?: QuestionOption[] | null;
  correct_answer?: string | null;
  explanation?: string | null;
  marking_scheme?: string | null;
  blooms_level?: string | null;
  kicd_strand?: string | null;
  sub_strand?: string | null;
  learning_outcome?: string | null;
  cognitive_level?: string | null;
  core_competency?: string | null;
  cbc_rubric_ee?: string | null;
  cbc_rubric_me?: string | null;
  cbc_rubric_ae?: string | null;
  cbc_rubric_be?: string | null;
  calculation_steps?: string | null;
  section_label?: string;
  _isAiDraft?: boolean;
}

export interface SectionBlueprint {
  id: string;
  label: string;
  instructions: string;
  question_type: string;
  count: number;
  target_marks: number;
}

export interface PaperContentMeta {
  curriculum: CurriculumEngineId;
  paper_code?: string;
  exam_series?: string;
  kicd_strand?: string;
  kicd_sub_strand?: string;
  core_competencies?: string[];
  cbc_pathway?: string;
  include_marking_lines?: boolean;
  include_cbc_rubrics?: boolean;
  sections: SectionBlueprint[];
  questions_snapshot?: PaperQuestionItem[];
}

export interface ExamPaperRecord {
  id: number;
  paper_title: string;
  subject_id: number;
  form_id: number | null;
  term_id: number | null;
  exam_type_id: number | null;
  total_marks: number;
  duration_minutes: number;
  instructions?: string | null;
  paper_content?: PaperContentMeta | null;
  paper_type: string;
  status: 'Draft' | 'Published' | 'Archived' | string;
  is_printable?: boolean;
  created_by?: string | null;
  created_at?: string;
}

export interface SchoolProfileMeta {
  school_name?: string;
  motto?: string;
  registration_number?: string;
  knec_code?: string;
  postal_address?: string;
  physical_address?: string;
  phone1?: string;
  email?: string;
  logo_url?: string;
}

export const CURRICULUM_ENGINES: Array<{
  id: CurriculumEngineId;
  label: string;
  shortLabel: string;
  badge: string;
  gradesLabel: string;
  desc: string;
  color: string;
  bg: string;
}> = [
  {
    id: '8-4-4',
    label: '8-4-4 Secondary (KNEC / KCSE)',
    shortLabel: '8-4-4 / KCSE',
    badge: 'KCSE',
    gradesLabel: 'Form 1 – Form 4',
    desc: 'Traditional KNEC Paper 1, Paper 2, CATs & Mocks with detailed Marking Schemes',
    color: '#1d4ed8',
    bg: '#eff6ff',
  },
  {
    id: 'CBC-PRIMARY',
    label: 'CBC Primary & KPSEA',
    shortLabel: 'CBC Primary',
    badge: 'KPSEA',
    gradesLabel: 'PP1 – Grade 6',
    desc: 'Lower & Upper Primary formative tasks, Strands & KPSEA summative assessments',
    color: '#059669',
    bg: '#ecfdf5',
  },
  {
    id: 'CBC-JSS',
    label: 'CBC Junior Secondary (KJSEA)',
    shortLabel: 'CBC JSS',
    badge: 'KJSEA',
    gradesLabel: 'Grade 7 – Grade 9',
    desc: 'Selected Response + Structured Scenario Tasks + EE/ME/AE/BE Rubric Matrix',
    color: '#0891b2',
    bg: '#ecfeff',
  },
  {
    id: 'CBC-SENIOR',
    label: 'CBC Senior School (KSCE 2026+)',
    shortLabel: 'CBC Senior',
    badge: 'KSCE',
    gradesLabel: 'Grade 10 – Grade 12',
    desc: 'STEM, Social Sciences & Arts Pathway inquiry assessments & project tasks',
    color: '#7c3aed',
    bg: '#f5f3ff',
  },
];

export const CBC_CORE_COMPETENCIES = [
  'Communication and Collaboration',
  'Critical Thinking and Problem Solving',
  'Creativity and Imagination',
  'Citizenship',
  'Digital Literacy',
  'Learning to Learn',
  'Self-Efficacy',
] as const;

export const CBC_PATHWAYS_LIST = [
  'STEM (Science, Technology, Engineering & Math)',
  'Social Sciences (Humanities, Business & Languages)',
  'Arts & Sports Science',
] as const;

export const BLOOMS_TAXONOMY = [
  { key: 'remember', label: 'Remember', color: '#059669' },
  { key: 'understand', label: 'Understand', color: '#0284c7' },
  { key: 'apply', label: 'Apply', color: '#4f46e5' },
  { key: 'analyze', label: 'Analyze', color: '#d97706' },
  { key: 'evaluate', label: 'Evaluate', color: '#db2777' },
  { key: 'create', label: 'Create', color: '#7c3aed' },
] as const;

export const QUESTION_TYPE_OPTIONS = [
  { value: 'multiple_choice', label: 'Multiple Choice (MCQ)' },
  { value: 'short_answer', label: 'Short Answer' },
  { value: 'structured', label: 'Structured Multi-Part' },
  { value: 'essay', label: 'Extended Essay' },
  { value: 'calculation', label: 'Calculation / Working' },
  { value: 'scenario', label: 'CBC Scenario / Case Study' },
  { value: 'data_analysis', label: 'Data / Graph Interpretation' },
  { value: 'true_false', label: 'True / False' },
  { value: 'fill_blank', label: 'Fill in Blanks' },
] as const;

export interface BlueprintTemplate {
  id: string;
  curriculum: CurriculumEngineId;
  name: string;
  durationMinutes: number;
  defaultInstructions: string;
  sections: SectionBlueprint[];
}

export const PAPER_TEMPLATES: readonly BlueprintTemplate[] = [
  {
    id: 'kcse_p1',
    curriculum: '8-4-4',
    name: 'KCSE Paper 1 (Short & Structured — 80 Marks)',
    durationMinutes: 150,
    defaultInstructions:
      'Write your Name and Admission Number in the spaces provided above. Answer ALL questions in the spaces provided. All working MUST be clearly shown where necessary.',
    sections: [
      { id: 'sec-a', label: 'SECTION A (Short Answer)', instructions: 'Answer ALL questions in this section (40 Marks).', question_type: 'short_answer', count: 10, target_marks: 40 },
      { id: 'sec-b', label: 'SECTION B (Structured)', instructions: 'Answer ALL structured questions in this section (40 Marks).', question_type: 'structured', count: 5, target_marks: 40 },
    ],
  },
  {
    id: 'kcse_p2',
    curriculum: '8-4-4',
    name: 'KCSE Paper 2 / Full End-Term (100 Marks)',
    durationMinutes: 150,
    defaultInstructions:
      'This paper consists of THREE sections: A, B and C. Answer ALL questions in Section A and B, and choose TWO questions in Section C.',
    sections: [
      { id: 'sec-a', label: 'SECTION A (Objective / MCQ)', instructions: 'Answer ALL questions in Section A (30 Marks).', question_type: 'multiple_choice', count: 15, target_marks: 30 },
      { id: 'sec-b', label: 'SECTION B (Structured)', instructions: 'Answer ALL structured questions in Section B (40 Marks).', question_type: 'structured', count: 5, target_marks: 40 },
      { id: 'sec-c', label: 'SECTION C (Essays)', instructions: 'Answer any TWO essay questions from this section (30 Marks).', question_type: 'essay', count: 3, target_marks: 30 },
    ],
  },
  {
    id: 'cat_quick',
    curriculum: '8-4-4',
    name: 'Standard CAT / Midterm (40 Marks)',
    durationMinutes: 60,
    defaultInstructions: 'Attempt ALL questions within the allocated time.',
    sections: [
      { id: 'sec-a', label: 'SECTION A', instructions: 'Answer all questions (15 Marks).', question_type: 'multiple_choice', count: 10, target_marks: 15 },
      { id: 'sec-b', label: 'SECTION B', instructions: 'Show clear working and explanations (25 Marks).', question_type: 'short_answer', count: 5, target_marks: 25 },
    ],
  },
  {
    id: 'cbc_kpsea',
    curriculum: 'CBC-PRIMARY',
    name: 'KPSEA Integrated Primary Assessment (50 Marks)',
    durationMinutes: 90,
    defaultInstructions:
      'Read each scenario carefully. Demonstrate your understanding using clear everyday examples. Learners will be rated using EE, ME, AE, BE Competency Levels.',
    sections: [
      { id: 'sec-a', label: 'TASK 1: Foundational Concepts (MCQ)', instructions: 'Circle the best answer for each question.', question_type: 'multiple_choice', count: 15, target_marks: 20 },
      { id: 'sec-b', label: 'TASK 2: Competency Scenarios', instructions: 'Read the real-life situation and respond cleanly.', question_type: 'scenario', count: 5, target_marks: 30 },
    ],
  },
  {
    id: 'cbc_kjsea',
    curriculum: 'CBC-JSS',
    name: 'KJSEA Competency Paper (60 Marks + Rubric)',
    durationMinutes: 120,
    defaultInstructions:
      'KICD Competency-Based Assessment: Answer ALL sections. Assessment evaluates Knowledge, Application, Critical Thinking and Problem Solving (EE / ME / AE / BE).',
    sections: [
      { id: 'sec-a', label: 'SECTION A: Selected Response', instructions: 'Choose the most accurate competency response.', question_type: 'multiple_choice', count: 12, target_marks: 20 },
      { id: 'sec-b', label: 'SECTION B: Real-World Scenario Tasks', instructions: 'Apply strand concepts to practical Kenyan contexts.', question_type: 'scenario', count: 4, target_marks: 25 },
      { id: 'sec-c', label: 'SECTION C: Structured / Data Analysis', instructions: 'Analyze the given data and propose justified solutions.', question_type: 'data_analysis', count: 2, target_marks: 15 },
    ],
  },
  {
    id: 'cbc_senior',
    curriculum: 'CBC-SENIOR',
    name: 'CBC Senior School Pathway Paper (80 Marks)',
    durationMinutes: 150,
    defaultInstructions:
      'Senior School Assessment (2026 Curriculum): Answer ALL tasks in Part I and Part II. Show inquiry reasoning, evidence, and ethical community application.',
    sections: [
      { id: 'sec-a', label: 'PART I: Inquiry & Applied Analysis', instructions: 'Answer all inquiry prompts with technical precision.', question_type: 'structured', count: 5, target_marks: 35 },
      { id: 'sec-b', label: 'PART II: Pathway Case Study & Design', instructions: 'Solve authentic Kenyan pathway problems with justification.', question_type: 'scenario', count: 3, target_marks: 45 },
    ],
  },
];

export function inferCurriculumFromFormName(formName?: string, explicit?: CurriculumEngineId): CurriculumEngineId {
  if (explicit) return explicit;
  const f = (formName || '').toLowerCase();
  if (/grade\s*(10|11|12)/i.test(f)) return 'CBC-SENIOR';
  if (/grade\s*[789]|jss/i.test(f)) return 'CBC-JSS';
  if (/pp\s*[12]|grade\s*[1-6]/i.test(f)) return 'CBC-PRIMARY';
  return '8-4-4';
}

export function getPaperCurriculum(paper: ExamPaperRecord, forms: any[]): CurriculumEngineId {
  const fromMeta = paper.paper_content?.curriculum;
  if (fromMeta) return fromMeta;
  const frm = forms.find((f) => f.id === paper.form_id);
  return inferCurriculumFromFormName(frm?.form_name);
}

/** Build AI System + User Prompts specifically tuned for 8-4-4 or CBC Exam Synthesis */
export function buildAiPaperSynthesisPrompt(params: {
  curriculum: CurriculumEngineId;
  subjectName: string;
  formName: string;
  paperTitle: string;
  kicdStrand: string;
  kicdSubStrand: string;
  cbcPathway: string;
  coreCompetencies: string[];
  sections: SectionBlueprint[];
  difficultyMix: { easy: number; medium: number; hard: number };
}) {
  const isCbc = params.curriculum !== '8-4-4';
  const totalQ = Math.min(25, Math.max(3, params.sections.reduce((s, x) => s + x.count, 0)));
  const totalMarks = params.sections.reduce((s, x) => s + x.target_marks, 0) || 50;

  const sectionSpec = params.sections
    .map(
      (s) =>
        `- ${s.label}: ${s.count} question(s) of type "${s.question_type}", total ${s.target_marks} marks (${s.instructions})`
    )
    .join('\n');

  const system = `You are a Master Kenyan KNEC & KICD Senior Examiner.
Generate a complete, ready-to-print exam paper strictly aligned to Kenya's curriculum (${params.curriculum}).
${
  isCbc
    ? `CBC MANDATES: Every question MUST test competency demonstration, real-world Kenyan scenario application, inquiry skills, and include EE/ME/AE/BE rubric descriptors.`
    : `8-4-4 KNEC MANDATES: Match official KCSE phrasing ("State two...", "Explain three...", "Calculate...", "Discuss..."), include strict point-by-point marking schemes.`
}
Return ONLY a valid JSON array (no markdown fences, no commentary). Each array element MUST follow this schema:
{
  "section_label": "<matching section label>",
  "question_text": "<clear printable question with (a), (b) parts if structured>",
  "question_type": "<multiple_choice|short_answer|structured|essay|calculation|scenario|data_analysis|true_false|fill_blank>",
  "difficulty": "<easy|medium|hard>",
  "marks": <integer>,
  "options": [{"key":"A","value":"..."},{"key":"B","value":"..."},{"key":"C","value":"..."},{"key":"D","value":"..."}] OR null,
  "correct_answer": "<complete model answer>",
  "marking_scheme": "<point-by-point mark award breakdown>",
  "explanation": "<teacher pedagogical note>",
  "blooms_level": "<remember|understand|apply|analyze|evaluate|create>",
  "kicd_strand": "${params.kicdStrand || 'Core Curriculum Strand'}",
  "sub_strand": "${params.kicdSubStrand || ''}",
  "learning_outcome": "<concise specific learning outcome>",
  "core_competency": "<primary core competency>",
  "cbc_rubric_ee": "<Exceeds Expectation criteria>",
  "cbc_rubric_me": "<Meets Expectation criteria>",
  "cbc_rubric_ae": "<Approaching Expectation criteria>",
  "cbc_rubric_be": "<Below Expectation criteria>"
}`;

  const user = `Generate exactly ${totalQ} cohesive examination questions totaling ~${totalMarks} marks for:
Paper Title: ${params.paperTitle || `${params.subjectName} Assessment`}
Curriculum: ${params.curriculum}
Class / Grade: ${params.formName || 'Secondary / Grade Level'}
Subject / Learning Area: ${params.subjectName}
${params.kicdStrand ? `Primary Strand / Topic: ${params.kicdStrand}` : ''}
${params.kicdSubStrand ? `Sub-Strand: ${params.kicdSubStrand}` : ''}
${params.curriculum === 'CBC-SENIOR' && params.cbcPathway ? `Senior School Pathway: ${params.cbcPathway}` : ''}
${isCbc && params.coreCompetencies.length ? `Embed Core Competencies: ${params.coreCompetencies.join(', ')}` : ''}

Target Section Distribution:
${sectionSpec}

Difficulty Split Target: Easy ~${params.difficultyMix.easy}%, Medium ~${params.difficultyMix.medium}%, Hard ~${params.difficultyMix.hard}%.
Use realistic Kenyan contexts cleanly. Output ONLY the raw JSON array.`;

  return { system, user };
}

function escapeHtml(s: any): string {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/** Generate Printable KNEC / KICD Examination Paper or Teacher Marking Scheme */
export function openPrintableExamPaper(
  paper: ExamPaperRecord,
  questions: PaperQuestionItem[],
  school: SchoolProfileMeta,
  subjectName: string,
  formName: string,
  variant: 'student_paper' | 'marking_scheme' | 'cbc_rubric'
) {
  const win = window.open('', '_blank', 'width=960,height=1050');
  if (!win) {
    throw new Error('Popup blocked — please allow popups for this site to print exam papers.');
  }

  const meta = paper.paper_content || ({} as PaperContentMeta);
  const curriculum = meta.curriculum || inferCurriculumFromFormName(formName);
  const isCbc = curriculum !== '8-4-4';
  const totalMarks = questions.reduce((s, q) => s + Number(q.marks || 1), 0) || paper.total_marks || 0;

  // Group questions cleanly by section_label preserving insertion order
  const sectionsMap = new Map<string, PaperQuestionItem[]>();
  questions.forEach((q) => {
    const label = q.section_label || 'SECTION A';
    if (!sectionsMap.has(label)) sectionsMap.set(label, []);
    sectionsMap.get(label)!.push(q);
  });

  const bannerTitle =
    variant === 'marking_scheme'
      ? 'OFFICIAL MARKING SCHEME & TEACHER SCORING GUIDE'
      : variant === 'cbc_rubric'
      ? 'KICD COMPETENCY-BASED ASSESSMENT RUBRIC MATRIX'
      : isCbc
      ? 'COMPETENCY-BASED CURRICULUM (CBC) ASSESSMENT PAPER'
      : 'KENYA SECONDARY SCHOOL EXAMINATION PAPER';

  let globalQNum = 1;
  const sectionsHtml = Array.from(sectionsMap.entries())
    .map(([secLabel, secQs]) => {
      const secMarks = secQs.reduce((s, q) => s + Number(q.marks || 1), 0);
      const secSpec = meta.sections?.find((x) => x.label === secLabel);
      const itemsHtml = secQs
        .map((q) => {
          const qNo = globalQNum++;
          const opts = Array.isArray(q.options) ? q.options : [];

          if (variant === 'cbc_rubric') {
            return `
              <div class="q-block rubric-card">
                <div class="q-head">
                  <strong>Task ${qNo} (${q.marks || 1} Marks)</strong>
                  <span>${escapeHtml(q.kicd_strand || 'Core Strand')} ${q.blooms_level ? `· ${escapeHtml(q.blooms_level.toUpperCase())}` : ''}</span>
                </div>
                <p class="q-text">${escapeHtml(q.question_text)}</p>
                <table class="rubric-tbl">
                  <thead>
                    <tr>
                      <th style="background:#dcfce7;color:#166534;">EE (Exceeds)</th>
                      <th style="background:#dbeafe;color:#1e40af;">ME (Meets)</th>
                      <th style="background:#fef3c7;color:#92400e;">AE (Approaching)</th>
                      <th style="background:#fee2e2;color:#991b1b;">BE (Below)</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td>${escapeHtml(q.cbc_rubric_ee || 'Demonstrates exceptional, independent mastery and creative Kenyan application.')}</td>
                      <td>${escapeHtml(q.cbc_rubric_me || 'Accurately demonstrates expected learning outcome competency.')}</td>
                      <td>${escapeHtml(q.cbc_rubric_ae || 'Shows partial understanding; needs minimal guided scaffolding.')}</td>
                      <td>${escapeHtml(q.cbc_rubric_be || 'Needs intensive foundational remediation on this strand.')}</td>
                    </tr>
                  </tbody>
                </table>
              </div>`;
          }

          const optionsHtml =
            opts.length > 0
              ? `<div class="opts">${opts
                  .map(
                    (o) =>
                      `<div class="opt ${variant === 'marking_scheme' && o.key === q.correct_answer ? 'opt-correct' : ''}"><strong>${escapeHtml(o.key)}.</strong> ${escapeHtml(o.value)}</div>`
                  )
                  .join('')}</div>`
              : '';

          const linesCount =
            variant === 'student_paper' && meta.include_marking_lines !== false && opts.length === 0
              ? q.question_type === 'essay'
                ? 8
                : q.question_type === 'structured'
                ? 5
                : 3
              : 0;
          const writingLinesHtml =
            linesCount > 0
              ? `<div class="lines">${Array.from({ length: linesCount }).map(() => '<div class="line"></div>').join('')}</div>`
              : '';

          const msHtml =
            variant === 'marking_scheme'
              ? `<div class="ms-box">
                   <div><strong>Model Answer:</strong> ${escapeHtml(q.correct_answer || 'See scheme')}</div>
                   ${q.marking_scheme ? `<div><strong>Mark Allocation:</strong> ${escapeHtml(q.marking_scheme)}</div>` : ''}
                   ${q.calculation_steps ? `<div><strong>Working Steps:</strong> ${escapeHtml(q.calculation_steps)}</div>` : ''}
                   ${q.explanation ? `<div><strong>Examiner Note:</strong> ${escapeHtml(q.explanation)}</div>` : ''}
                 </div>`
              : '';

          return `
            <div class="q-block">
              <div class="q-row">
                <div class="q-num">${qNo}.</div>
                <div class="q-body">
                  <div class="q-text">${escapeHtml(q.question_text).replace(/\n/g, '<br/>')} <span class="marks">(${q.marks || 1} mk${(q.marks || 1) > 1 ? 's' : ''})</span></div>
                  ${isCbc && q.kicd_strand ? `<div class="cbc-tag">Strand: ${escapeHtml(q.kicd_strand)}${q.core_competency ? ` · Competency: ${escapeHtml(q.core_competency)}` : ''}</div>` : ''}
                  ${optionsHtml}
                  ${writingLinesHtml}
                  ${msHtml}
                </div>
              </div>
            </div>`;
        })
        .join('');

      return `
        <div class="section-wrap">
          <div class="sec-hdr">
            <span>${escapeHtml(secLabel)}</span>
            <span>${secMarks} Marks</span>
          </div>
          ${secSpec?.instructions ? `<p class="sec-inst">${escapeHtml(secSpec.instructions)}</p>` : ''}
          ${itemsHtml}
        </div>`;
    })
    .join('');

  win.document.write(`<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(paper.paper_title)} — ${escapeHtml(variant.toUpperCase())}</title>
  <style>
    @page { size: A4; margin: 14mm 15mm; }
    * { box-sizing: border-box; font-family: 'Segoe UI', Arial, sans-serif; }
    body { color: #0f172a; margin: 0; font-size: 12px; line-height: 1.45; }
    .print-bar { background: #0f172a; color: #fff; padding: 10px 16px; display: flex; justify-content: space-between; align-items: center; }
    .print-bar button { background: #10b981; color: #fff; border: none; padding: 7px 14px; border-radius: 8px; font-weight: 800; cursor: pointer; }
    @media print { .print-bar { display: none; } }
    .sheet { padding: 16px; }
    .school-hdr { border: 2px solid #071e4e; border-radius: 10px; padding: 12px 16px; text-align: center; margin-bottom: 12px; }
    .school-name { font-size: 19px; font-weight: 900; text-transform: uppercase; letter-spacing: 0.4px; color: #071e4e; margin: 0; }
    .school-sub { font-size: 11px; color: #475569; margin: 2px 0 6px; }
    .exam-banner { background: #071e4e; color: #fff; font-weight: 900; font-size: 11px; padding: 5px 10px; border-radius: 6px; display: inline-block; letter-spacing: 0.8px; }
    .paper-meta { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; margin-top: 10px; text-align: left; border-top: 1px dashed #cbd5e1; padding-top: 8px; font-size: 11px; }
    .cand-box { display: grid; grid-template-columns: 2fr 1fr 1fr 1fr; gap: 10px; border: 1.5px solid #334155; border-radius: 8px; padding: 9px 12px; margin-bottom: 12px; font-size: 11px; font-weight: 700; }
    .cand-line { border-bottom: 1px dotted #64748b; display: inline-block; min-width: 90px; }
    .inst-box { background: #f8fafc; border-left: 4px solid #1d4ed8; padding: 8px 12px; margin-bottom: 14px; font-size: 11px; }
    .sec-hdr { background: #e2e8f0; padding: 6px 12px; font-weight: 900; font-size: 12px; display: flex; justify-content: space-between; border-left: 4px solid #071e4e; margin: 14px 0 6px; text-transform: uppercase; }
    .sec-inst { font-style: italic; font-size: 11px; color: #475569; margin: 0 0 8px 4px; }
    .q-block { margin-bottom: 11px; page-break-inside: avoid; }
    .q-row { display: flex; gap: 8px; }
    .q-num { font-weight: 900; min-width: 24px; }
    .q-body { flex: 1; }
    .marks { font-weight: 800; color: #1e3a8a; font-size: 11px; }
    .cbc-tag { font-size: 10px; color: #0f766e; font-weight: 700; margin-top: 2px; }
    .opts { display: grid; grid-template-columns: 1fr 1fr; gap: 4px 16px; margin-top: 5px; padding-left: 6px; }
    .opt-correct { background: #dcfce7; border-radius: 4px; padding: 2px 5px; font-weight: 800; }
    .lines { margin-top: 8px; }
    .line { border-bottom: 1px dotted #94a3b8; height: 22px; }
    .ms-box { margin-top: 6px; background: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 6px; padding: 7px 10px; font-size: 11px; color: #14532d; }
    .rubric-card { border: 1px solid #cbd5e1; border-radius: 8px; padding: 10px; }
    .q-head { display: flex; justify-content: space-between; font-size: 11px; color: #1e3a8a; margin-bottom: 4px; }
    .rubric-tbl { width: 100%; border-collapse: collapse; margin-top: 6px; font-size: 10.5px; }
    .rubric-tbl th, .rubric-tbl td { border: 1px solid #cbd5e1; padding: 6px; vertical-align: top; width: 25%; }
    .footer { margin-top: 18px; border-top: 1.5px solid #0f172a; padding-top: 6px; text-align: center; font-size: 10.5px; font-weight: 800; color: #334155; }
  </style>
</head>
<body>
  <div class="print-bar">
    <span>APSIMS Print Studio · ${escapeHtml(paper.paper_title)} (${escapeHtml(variant.replace('_', ' '))})</span>
    <button onclick="window.print()">Print / Save PDF</button>
  </div>
  <div class="sheet">
    <div class="school-hdr">
      <h1 class="school-name">${escapeHtml(school.school_name || 'APSIMS SCHOOL')}</h1>
      <p class="school-sub">
        ${school.motto ? `"${escapeHtml(school.motto)}" · ` : ''}
        ${school.postal_address ? `${escapeHtml(school.postal_address)} · ` : ''}
        ${school.knec_code ? `KNEC: ${escapeHtml(school.knec_code)}` : ''}
      </p>
      <div class="exam-banner">${bannerTitle}</div>
      <div class="paper-meta">
        <div><strong>Subject:</strong> ${escapeHtml(subjectName)}${meta.paper_code ? ` (${escapeHtml(meta.paper_code)})` : ''}</div>
        <div><strong>Class/Grade:</strong> ${escapeHtml(formName || 'All')}</div>
        <div><strong>Curriculum:</strong> ${escapeHtml(curriculum)}</div>
        <div><strong>Time:</strong> ${paper.duration_minutes || 60} mins · <strong>Total:</strong> ${totalMarks} Mks</div>
      </div>
    </div>

    ${
      variant === 'student_paper'
        ? `<div class="cand-box">
             <div>NAME: <span class="cand-line"></span></div>
             <div>ADM NO: <span class="cand-line"></span></div>
             <div>STREAM: <span class="cand-line"></span></div>
             <div>SCORE: ______ / ${totalMarks}</div>
           </div>`
        : ''
    }

    <div class="inst-box">
      <strong>Paper Title:</strong> ${escapeHtml(paper.paper_title)}<br/>
      <strong>Instructions to Candidates:</strong> ${escapeHtml(paper.instructions || 'Answer ALL questions cleanly.')}
    </div>

    ${sectionsHtml}

    <div class="footer">
      END OF EXAMINATION PAPER · ${escapeHtml(school.school_name || 'APSIMS')} · Generated via APSIMS Dual 8-4-4 &amp; CBC Engine
    </div>
  </div>
</body>
</html>`);
  win.document.close();
}

/** Export Table of Specifications & Questions to ExcelJS */
export async function exportSinglePaperSpecExcel(
  paper: ExamPaperRecord,
  questions: PaperQuestionItem[],
  subjectName: string,
  formName: string,
  schoolName = 'APSIMS School'
) {
  const wb = new ExcelJS.Workbook();
  wb.creator = 'APSIMS Exam Paper Generator';
  const hdr = {
    font: { bold: true, color: { argb: 'FFFFFFFF' }, size: 10 },
    fill: { type: 'pattern' as const, pattern: 'solid' as const, fgColor: { argb: 'FF071E4E' } },
  };

  const ws1 = wb.addWorksheet('Table of Specifications');
  ws1.addRow([`${schoolName} — ${paper.paper_title} (${subjectName} · ${formName})`]).font = { bold: true, size: 12 };
  ws1.addRow([
    '#', 'Section', 'Question', 'Type', 'Difficulty', "Bloom's Level", 'KICD Strand', 'Competency', 'Marks', 'Model Answer', 'Marking Scheme',
  ]).eachCell((c) => Object.assign(c, hdr));

  questions.forEach((q, idx) => {
    ws1.addRow([
      idx + 1,
      q.section_label || 'Section A',
      q.question_text,
      q.question_type,
      q.difficulty,
      q.blooms_level || 'apply',
      q.kicd_strand || '—',
      q.core_competency || '—',
      Number(q.marks || 1),
      q.correct_answer || '—',
      q.marking_scheme || q.explanation || '—',
    ]);
  });
  ws1.columns.forEach((c) => { c.width = 22; });
  ws1.getColumn(3).width = 48;

  const buf = await wb.xlsx.writeBuffer();
  const blob = new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `APSIMS_Spec_${paper.paper_title.replace(/[^a-z0-9]+/gi, '_')}.xlsx`;
  a.click();
  URL.revokeObjectURL(url);
}

/** Export 3-Sheet Catalog Excel for all Exam Papers */
export async function exportPapersCatalogExcel(
  papers: ExamPaperRecord[],
  subjects: any[],
  forms: any[],
  terms: any[],
  schoolName = 'APSIMS School'
) {
  const wb = new ExcelJS.Workbook();
  const hdr = {
    font: { bold: true, color: { argb: 'FFFFFFFF' }, size: 10 },
    fill: { type: 'pattern' as const, pattern: 'solid' as const, fgColor: { argb: 'FF071E4E' } },
  };
  const sMap = new Map(subjects.map((s) => [s.id, s.subject_name]));
  const fMap = new Map(forms.map((f) => [f.id, f.form_name]));
  const tMap = new Map(terms.map((t) => [t.id, t.term_name]));

  const ws1 = wb.addWorksheet('Exam Papers Registry');
  ws1.addRow([`${schoolName} — Master Exam Papers Catalog (${new Date().toLocaleDateString('en-KE')})`]).font = { bold: true, size: 12 };
  ws1.addRow(['#', 'Paper Title', 'Curriculum', 'Subject', 'Form/Grade', 'Term', 'Marks', 'Duration (min)', 'Mode', 'Status']).eachCell((c) => Object.assign(c, hdr));
  papers.forEach((p, idx) => {
    ws1.addRow([
      idx + 1,
      p.paper_title,
      getPaperCurriculum(p, forms),
      sMap.get(p.subject_id) || '—',
      p.form_id ? fMap.get(p.form_id) || '—' : 'All',
      p.term_id ? tMap.get(p.term_id) || '—' : '—',
      p.total_marks || 0,
      p.duration_minutes || 60,
      p.paper_type,
      p.status,
    ]);
  });
  ws1.columns.forEach((c) => { c.width = 22; });

  const buf = await wb.xlsx.writeBuffer();
  const blob = new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `APSIMS_Exam_Papers_Catalog_${new Date().toISOString().slice(0, 10)}.xlsx`;
  a.click();
  URL.revokeObjectURL(url);
}
