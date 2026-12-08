import type { FormulaTargetTab } from '../components/mathSolver/FormulaSheetModal';
import { BCAC113_QUESTIONS, BCAC115_QUESTIONS } from './qb/qbItAndHardware';
import { BCAC114_QUESTIONS, BCAM112_QUESTIONS } from './qb/qbMathAndPython';
import { BCAN111_QUESTIONS, LAB_VIVA_QUESTIONS } from './qb/qbNepaliAndViva';

export type QuestionSubjectCode =
  | 'ALL'
  | 'BCAN111'
  | 'BCAM112'
  | 'BCAC113'
  | 'BCAC114'
  | 'BCAC115'
  | 'VIVA';

export type ExcludeAllSubjectCode = Exclude<QuestionSubjectCode, 'ALL'>;

export type QuestionGroup =
  | 'Group A — Very Short Questions (2 Marks)'
  | 'Group B — Short Analytical / Coding Questions (5 Marks)'
  | 'Group C — Long / Comprehensive Questions (10 Marks)'
  | 'Viva — Practical Oral Questions (Quick 2-Line Answer)';

export interface FwuQuestionAnswer {
  headingOrAim: string;
  keyPointsOrFormula: string[];
  stepByStepExplanation: string[];
  finalConclusion: string;
}

export interface FwuQuestionItem {
  id: string;
  subjectCode: ExcludeAllSubjectCode;
  subjectName: string;
  unit: number;
  unitTitle: string;
  group: QuestionGroup;
  marks: 2 | 5 | 10;
  questionText: string;
  hint: string;
  answer: FwuQuestionAnswer;
  /** Optional Math Solver link for BCAM112 questions */
  solverQuery?: string;
  solverTab?: FormulaTargetTab;
  /** Optional Python Lab runnable code for BCAC114 questions */
  pythonCode?: string;
  pythonStdin?: string;
}

export interface FwuSubjectTabInfo {
  code: QuestionSubjectCode;
  shortLabel: string;
  fullLabel: string;
  subtitle: string;
  evaluationRule: string;
}

export const FWU_SUBJECT_TABS: FwuSubjectTabInfo[] = [
  {
    code: 'ALL',
    shortLabel: 'All Subjects',
    fullLabel: 'All FWU BCA Sem I Subjects',
    subtitle: 'Unified search across all 5 official FWU subjects & lab viva',
    evaluationRule: 'Official FWU BCA Semester I Pattern · Theory + Practical/Viva',
  },
  {
    code: 'BCAN111',
    shortLabel: 'BCAN 111 · नेपाली',
    fullLabel: 'BCAN 111: Compulsory Nepali (अनिवार्य नेपाली)',
    subtitle: 'एकाइ १–७: वर्णविन्यास, शब्दभण्डार, वाक्यतत्त्व, पठनबोध, व्यावहारिक लेखन, प्रतिवेदन र सूचना रूपान्तर',
    evaluationRule: 'Theory: 40% Internal + 60% Board Exam',
  },
  {
    code: 'BCAM112',
    shortLabel: 'BCAM 112 · Math I',
    fullLabel: 'BCAM 112: Basic Mathematics I',
    subtitle: 'Units I–VI: Logic & Boolean Gates, Matrices & Eigenvalues, Combinatorics, Graph Theory, Vectors & Triple Products, LPP & Gradient Descent',
    evaluationRule: 'Theory: 40% Internal + 60% Board Exam',
  },
  {
    code: 'BCAC113',
    shortLabel: 'BCAC 113 · Intro IT',
    fullLabel: 'BCAC 113: Introduction to Information Technology',
    subtitle: 'Units 1–6: Computer Fundamentals, Internet & Social Media, Office Packages, Multimedia & Interaction, AI Tools & Prompt Engineering, Cyber Security',
    evaluationRule: '40 Internal + 20 Practical/Viva + 40 Board Exam',
  },
  {
    code: 'BCAC114',
    shortLabel: 'BCAC 114 · Python',
    fullLabel: 'BCAC 114: Python Programming',
    subtitle: 'Units 1–6: Basics & Setup, Control Flow & Loops, Functions & Modules, Data Structures, Exceptions & Files (CSV/JSON), NumPy/Pandas/Matplotlib',
    evaluationRule: '40 Internal + 20 Practical/Viva + 40 Board Exam',
  },
  {
    code: 'BCAC115',
    shortLabel: 'BCAC 115 · Hardware',
    fullLabel: 'BCAC 115: Computer Hardware and Troubleshooting',
    subtitle: 'Units 1–6: ESD & Multimeter, Microprocessor & BIOS/POST, PC Assembly, Mobile Hardware & Flashing, OS BSOD/Event Viewer, POST Cards & Remote Support',
    evaluationRule: '40 Internal + 20 Practical/Viva + 40 Board Exam',
  },
  {
    code: 'VIVA',
    shortLabel: 'Lab Viva & Practicals',
    fullLabel: 'Lab Viva & Practicals (BCAC 113, BCAC 114 & BCAC 115)',
    subtitle: '20-Mark Practical Exam & Oral Viva Q&As for IT, Python & Hardware/Mobile/Support Labs',
    evaluationRule: 'Practical Evaluation: 20 Marks Internal/External Lab & Oral Viva',
  },
];

export const QUESTION_GROUPS_META: Array<{
  group: QuestionGroup;
  shortLabel: string;
  marksLabel: string;
}> = [
  {
    group: 'Group A — Very Short Questions (2 Marks)',
    shortLabel: 'Group A (2M)',
    marksLabel: '2 Marks',
  },
  {
    group: 'Group B — Short Analytical / Coding Questions (5 Marks)',
    shortLabel: 'Group B (5M)',
    marksLabel: '5 Marks',
  },
  {
    group: 'Group C — Long / Comprehensive Questions (10 Marks)',
    shortLabel: 'Group C (10M)',
    marksLabel: '10 Marks',
  },
  {
    group: 'Viva — Practical Oral Questions (Quick 2-Line Answer)',
    shortLabel: 'Lab Viva',
    marksLabel: '2M Oral',
  },
];

export const FWU_ALL_QUESTIONS: FwuQuestionItem[] = [
  ...BCAN111_QUESTIONS,
  ...BCAM112_QUESTIONS,
  ...BCAC113_QUESTIONS,
  ...BCAC114_QUESTIONS,
  ...BCAC115_QUESTIONS,
  ...LAB_VIVA_QUESTIONS,
];

export function getQuestionsBySubject(
  code: QuestionSubjectCode
): FwuQuestionItem[] {
  if (code === 'ALL') return FWU_ALL_QUESTIONS;
  return FWU_ALL_QUESTIONS.filter((item) => item.subjectCode === code);
}

export function getUnitsForQuestionSubject(
  code: QuestionSubjectCode
): Array<{ unit: number; unitTitle: string; count: number }> {
  if (code === 'ALL') return [];
  const map = new Map<number, { unitTitle: string; count: number }>();
  for (const item of FWU_ALL_QUESTIONS) {
    if (item.subjectCode !== code) continue;
    const prev = map.get(item.unit);
    if (prev) {
      prev.count += 1;
    } else {
      map.set(item.unit, { unitTitle: item.unitTitle, count: 1 });
    }
  }
  return Array.from(map.entries())
    .sort((a, b) => a[0] - b[0])
    .map(([unit, info]) => ({
      unit,
      unitTitle: info.unitTitle,
      count: info.count,
    }));
}

export function filterFwuQuestions(params: {
  subjectCode: QuestionSubjectCode;
  unit?: number | null;
  group?: QuestionGroup | 'ALL';
  searchQuery?: string;
  bookmarkedOnly?: boolean;
  bookmarkedIds?: Record<string, boolean>;
}): FwuQuestionItem[] {
  const {
    subjectCode,
    unit = null,
    group = 'ALL',
    searchQuery = '',
    bookmarkedOnly = false,
    bookmarkedIds = {},
  } = params;

  const q = searchQuery.trim().toLowerCase();

  return FWU_ALL_QUESTIONS.filter((item) => {
    if (subjectCode !== 'ALL' && item.subjectCode !== subjectCode) {
      return false;
    }
    if (unit !== null && item.unit !== unit) {
      return false;
    }
    if (group !== 'ALL' && item.group !== group) {
      return false;
    }
    if (bookmarkedOnly && !bookmarkedIds[item.id]) {
      return false;
    }
    if (!q) return true;

    const haystack = [
      item.subjectCode,
      item.subjectName,
      `unit ${item.unit}`,
      `एकाइ ${item.unit}`,
      item.unitTitle,
      item.group,
      item.questionText,
      item.hint,
      item.answer.headingOrAim,
      ...item.answer.keyPointsOrFormula,
      ...item.answer.stepByStepExplanation,
      item.answer.finalConclusion,
      item.pythonCode ?? '',
    ]
      .join(' ')
      .toLowerCase();

    return haystack.includes(q);
  });
}
