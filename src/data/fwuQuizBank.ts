import {
  BCAC113_QUIZZES,
  BCAC114_QUIZZES,
  BCAC115_QUIZZES,
} from './quiz/quizItPythonHardware';
import { BCAM112_QUIZZES, BCAN111_QUIZZES } from './quiz/quizNepaliAndMath';

export type QuizSubjectCode =
  | 'ALL'
  | 'BCAN111'
  | 'BCAM112'
  | 'BCAC113'
  | 'BCAC114'
  | 'BCAC115';

export type ExcludeAllQuizSubjectCode = Exclude<QuizSubjectCode, 'ALL'>;

export type QuizOptionKey = 'A' | 'B' | 'C' | 'D';

export interface FwuQuizQuestion {
  id: string;
  subjectCode: ExcludeAllQuizSubjectCode;
  subjectName: string;
  unit: number;
  unitTitle: string;
  questionText: string;
  options: Record<QuizOptionKey, string>;
  correctOption: QuizOptionKey;
  explanation: string;
}

export interface FwuQuizSubjectMeta {
  code: QuizSubjectCode;
  shortLabel: string;
  fullLabel: string;
  subtitle: string;
  evaluationRule: string;
}

export const FWU_QUIZ_SUBJECTS: FwuQuizSubjectMeta[] = [
  {
    code: 'ALL',
    shortLabel: 'All 5 Subjects',
    fullLabel: 'All FWU BCA Sem I Subjects',
    subtitle: 'Mixed MCQs across Nepali, Math I, Intro IT, Python & Hardware',
    evaluationRule: 'Official FWU BCA Sem I · 100% Offline Practice & Board Prep',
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
    subtitle: 'Units I–VI: Logic, Matrices, Combinatorics, Graph Theory, Vectors & Triple Products, Optimization',
    evaluationRule: 'Theory: 40% Internal + 60% Board Exam',
  },
  {
    code: 'BCAC113',
    shortLabel: 'BCAC 113 · Intro IT',
    fullLabel: 'BCAC 113: Introduction to Information Technology',
    subtitle: 'Units 1–6: Fundamentals, Internet & Social Media, Office Packages, Multimedia, AI & Prompts, Cyber Security',
    evaluationRule: '40 Internal + 20 Practical/Viva + 40 Board Exam',
  },
  {
    code: 'BCAC114',
    shortLabel: 'BCAC 114 · Python',
    fullLabel: 'BCAC 114: Python Programming',
    subtitle: 'Units 1–6: Basics, Loops, Functions, Data Structures, Exceptions & CSV/JSON Files, NumPy/Pandas/Matplotlib',
    evaluationRule: '40 Internal + 20 Practical/Viva + 40 Board Exam',
  },
  {
    code: 'BCAC115',
    shortLabel: 'BCAC 115 · Hardware',
    fullLabel: 'BCAC 115: Computer Hardware and Troubleshooting',
    subtitle: 'Units 1–6: ESD/Multimeter, BIOS/POST, PC Assembly, Mobile Hardware & Flashing, OS BSOD/Event Viewer, Remote Support',
    evaluationRule: '40 Internal + 20 Practical/Viva + 40 Board Exam',
  },
];

export const FWU_ALL_QUIZZES: FwuQuizQuestion[] = [
  ...BCAN111_QUIZZES,
  ...BCAM112_QUIZZES,
  ...BCAC113_QUIZZES,
  ...BCAC114_QUIZZES,
  ...BCAC115_QUIZZES,
];

export function getQuizUnitsForSubject(
  code: QuizSubjectCode
): Array<{ unit: number; unitTitle: string; count: number }> {
  if (code === 'ALL') return [];
  const map = new Map<number, { unitTitle: string; count: number }>();
  for (const item of FWU_ALL_QUIZZES) {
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

export function filterQuizQuestions(params: {
  subjectCode: QuizSubjectCode;
  unit?: number | null;
  mistakeIds?: Record<string, boolean>;
  mistakesOnly?: boolean;
}): FwuQuizQuestion[] {
  const {
    subjectCode,
    unit = null,
    mistakeIds = {},
    mistakesOnly = false,
  } = params;

  return FWU_ALL_QUIZZES.filter((item) => {
    if (subjectCode !== 'ALL' && item.subjectCode !== subjectCode) {
      return false;
    }
    if (unit !== null && item.unit !== unit) {
      return false;
    }
    if (mistakesOnly && !mistakeIds[item.id]) {
      return false;
    }
    return true;
  });
}
