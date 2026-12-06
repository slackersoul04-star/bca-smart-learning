import {
  BookOpen,
  BookText,
  Calculator,
  Code2,
  Cpu,
  Globe,
} from 'lucide-react';
import type { Subject } from '../types/academic';

export interface SubjectVisualTheme {
  shortName: string;
  icon: typeof Calculator;
  // Home 5-pill card styles
  pillCardBg: string;
  pillIconBg: string;
  pillCodeColor: string;
  // Subjects list 48x48 icon box & code pill
  listIconBox: string;
  codePill: string;
  // Units screen & Progress box color-matched gradient
  headerGradient: string;
  headerBadge: string;
  progressFill: string;
}

const ORDERED_CODES = [
  'BCAN111',
  'BCAM112',
  'BCAC113',
  'BCAC114',
  'BCAC115',
];

export function sortSubjectsLogically(subjects: Subject[]): Subject[] {
  return subjects.slice().sort((a, b) => {
    const idxA = ORDERED_CODES.indexOf(a.code.toUpperCase());
    const idxB = ORDERED_CODES.indexOf(b.code.toUpperCase());
    if (idxA !== -1 || idxB !== -1) {
      return (idxA === -1 ? 99 : idxA) - (idxB === -1 ? 99 : idxB);
    }
    return a.code.localeCompare(b.code);
  });
}

export function getSubjectVisual(subject: Subject): SubjectVisualTheme {
  const code = subject.code.toUpperCase();
  const title = subject.title.toLowerCase();

  if (code === 'BCAN111' || title.includes('nepali')) {
    return {
      shortName: 'Nepali',
      icon: BookText,
      pillCardBg:
        'bg-rose-50/90 dark:bg-rose-950/40 border-rose-200/70 dark:border-rose-900/60 hover:bg-rose-100/70 dark:hover:bg-rose-950/60',
      pillIconBg: 'bg-rose-600 text-white',
      pillCodeColor: 'text-rose-700/80 dark:text-rose-300',
      listIconBox:
        'bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-300',
      codePill:
        'bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300',
      headerGradient: 'from-rose-600 to-pink-700',
      headerBadge: 'bg-white/20 text-white',
      progressFill: 'bg-white',
    };
  }

  if (code === 'BCAM112' || title.includes('math')) {
    return {
      shortName: 'Math',
      icon: Calculator,
      pillCardBg:
        'bg-blue-50/90 dark:bg-blue-950/40 border-blue-200/70 dark:border-blue-900/60 hover:bg-blue-100/70 dark:hover:bg-blue-950/60',
      pillIconBg: 'bg-blue-600 text-white',
      pillCodeColor: 'text-blue-700/80 dark:text-blue-300',
      listIconBox:
        'bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-300',
      codePill:
        'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300',
      headerGradient: 'from-blue-600 to-indigo-700',
      headerBadge: 'bg-white/20 text-white',
      progressFill: 'bg-white',
    };
  }

  if (code === 'BCAC113' || title.includes('information technology')) {
    return {
      shortName: 'IT',
      icon: Globe,
      pillCardBg:
        'bg-teal-50/90 dark:bg-teal-950/40 border-teal-200/70 dark:border-teal-900/60 hover:bg-teal-100/70 dark:hover:bg-teal-950/60',
      pillIconBg: 'bg-teal-600 text-white',
      pillCodeColor: 'text-teal-700/80 dark:text-teal-300',
      listIconBox:
        'bg-teal-50 dark:bg-teal-950/60 text-teal-600 dark:text-teal-300',
      codePill:
        'bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300',
      headerGradient: 'from-teal-600 to-cyan-700',
      headerBadge: 'bg-white/20 text-white',
      progressFill: 'bg-white',
    };
  }

  if (code === 'BCAC114' || title.includes('python')) {
    return {
      shortName: 'Python',
      icon: Code2,
      pillCardBg:
        'bg-amber-50/90 dark:bg-amber-950/40 border-amber-200/70 dark:border-amber-900/60 hover:bg-amber-100/70 dark:hover:bg-amber-950/60',
      pillIconBg: 'bg-amber-500 text-white',
      pillCodeColor: 'text-amber-700/80 dark:text-amber-300',
      listIconBox:
        'bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-300',
      codePill:
        'bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300',
      headerGradient: 'from-amber-500 to-orange-600',
      headerBadge: 'bg-white/20 text-white',
      progressFill: 'bg-white',
    };
  }

  if (code === 'BCAC115' || title.includes('hardware')) {
    return {
      shortName: 'Hardware',
      icon: Cpu,
      pillCardBg:
        'bg-purple-50/90 dark:bg-purple-950/40 border-purple-200/70 dark:border-purple-900/60 hover:bg-purple-100/70 dark:hover:bg-purple-950/60',
      pillIconBg: 'bg-purple-600 text-white',
      pillCodeColor: 'text-purple-700/80 dark:text-purple-300',
      listIconBox:
        'bg-purple-50 dark:bg-purple-950/60 text-purple-600 dark:text-purple-300',
      codePill:
        'bg-purple-50 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300',
      headerGradient: 'from-purple-600 to-indigo-700',
      headerBadge: 'bg-white/20 text-white',
      progressFill: 'bg-white',
    };
  }

  const fallbackWord = subject.title.split(' ')[0] || subject.code;
  return {
    shortName: fallbackWord,
    icon: BookOpen,
    pillCardBg:
      'bg-slate-100/90 dark:bg-[#17243A] border-slate-200 dark:border-[#293950] hover:bg-slate-200/70 dark:hover:bg-[#19365F]',
    pillIconBg: 'bg-[#0F2747] dark:bg-[#19365F] text-white',
    pillCodeColor: 'text-slate-600 dark:text-[#A7B4C7]',
    listIconBox:
      'bg-[#EBF1F9] dark:bg-[#111C2E] text-[#0F2747] dark:text-[#73A8FF]',
    codePill:
      'bg-[#EBF1F9] dark:bg-[#111C2E] text-[#0F2747] dark:text-[#73A8FF]',
    headerGradient: 'from-[#0F2747] to-[#1E3A70]',
    headerBadge: 'bg-white/20 text-white',
    progressFill: 'bg-white',
  };
}
