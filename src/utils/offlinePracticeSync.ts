import { FWU_ALL_QUESTIONS } from '../data/fwuQuestionBook';
import { FWU_ALL_QUIZZES, type QuizSubjectCode } from '../data/fwuQuizBank';
import { toLocalDateKey } from '../hooks/useAcademicData';
import type { Subject } from '../types/academic';

export const QB_STORAGE_KEY = 'fwu_qb_progress_v1';
export const MISTAKES_STORAGE_KEY = 'fwu_quick_quiz_mistakes_v1';
export const MASTERY_STORAGE_KEY = 'fwu_quick_quiz_stats_v1';
export const DAILY_SPRINT_STORAGE_KEY = 'fwu_daily_sprint_v1';
export const PRACTICE_SYNC_EVENT = 'fwu-practice-sync';

export interface DailySprintRecord {
  lastCompletedDate: string | null;
  streakCount: number;
  totalSprintsCompleted: number;
  lastScorePercent: number | null;
}

export interface OfflinePracticeSummary {
  qbSolvedCount: number;
  qbTotalCount: number;
  qbBookmarkedCount: number;
  quizMasteredCount: number;
  quizTotalCount: number;
  quizMistakesCount: number;
  sprintCompletedToday: boolean;
  sprintStreak: number;
  totalSprintsCompleted: number;
  lastSprintPercent: number | null;
  combinedSolvedCount: number;
  combinedTotalCount: number;
}

function countTrueEntries(obj: unknown): number {
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return 0;
  let count = 0;
  for (const val of Object.values(obj as Record<string, unknown>)) {
    if (val === true) count += 1;
  }
  return count;
}

export function loadDailySprintRecord(): DailySprintRecord {
  try {
    const raw = window.localStorage.getItem(DAILY_SPRINT_STORAGE_KEY);
    if (!raw) {
      return {
        lastCompletedDate: null,
        streakCount: 0,
        totalSprintsCompleted: 0,
        lastScorePercent: null,
      };
    }
    const parsed = JSON.parse(raw) as Partial<DailySprintRecord>;
    return {
      lastCompletedDate:
        typeof parsed.lastCompletedDate === 'string'
          ? parsed.lastCompletedDate
          : null,
      streakCount:
        typeof parsed.streakCount === 'number' ? parsed.streakCount : 0,
      totalSprintsCompleted:
        typeof parsed.totalSprintsCompleted === 'number'
          ? parsed.totalSprintsCompleted
          : 0,
      lastScorePercent:
        typeof parsed.lastScorePercent === 'number'
          ? parsed.lastScorePercent
          : null,
    };
  } catch {
    return {
      lastCompletedDate: null,
      streakCount: 0,
      totalSprintsCompleted: 0,
      lastScorePercent: null,
    };
  }
}

export function recordDailySprintCompletion(
  scorePercent: number
): DailySprintRecord {
  const prev = loadDailySprintRecord();
  const today = toLocalDateKey(new Date());
  const yesterdayDate = new Date();
  yesterdayDate.setDate(yesterdayDate.getDate() - 1);
  const yesterday = toLocalDateKey(yesterdayDate);

  let nextStreak = prev.streakCount;
  if (prev.lastCompletedDate === today) {
    nextStreak = Math.max(1, prev.streakCount);
  } else if (prev.lastCompletedDate === yesterday) {
    nextStreak = prev.streakCount + 1;
  } else {
    nextStreak = 1;
  }

  const next: DailySprintRecord = {
    lastCompletedDate: today,
    streakCount: nextStreak,
    totalSprintsCompleted: prev.totalSprintsCompleted + 1,
    lastScorePercent: scorePercent,
  };

  try {
    window.localStorage.setItem(DAILY_SPRINT_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore quota errors
  }
  emitPracticeSync();
  return next;
}

export function readOfflinePracticeSummary(): OfflinePracticeSummary {
  let qbSolvedCount = 0;
  let qbBookmarkedCount = 0;
  let quizMasteredCount = 0;
  let quizMistakesCount = 0;

  try {
    const qbRaw = window.localStorage.getItem(QB_STORAGE_KEY);
    if (qbRaw) {
      const parsed = JSON.parse(qbRaw) as {
        solvedIds?: unknown;
        bookmarkedIds?: unknown;
      };
      qbSolvedCount = countTrueEntries(parsed.solvedIds);
      qbBookmarkedCount = countTrueEntries(parsed.bookmarkedIds);
    }
  } catch {
    // Ignore parse errors
  }

  try {
    const masteredRaw = window.localStorage.getItem(MASTERY_STORAGE_KEY);
    if (masteredRaw) {
      quizMasteredCount = countTrueEntries(JSON.parse(masteredRaw));
    }
  } catch {
    // Ignore parse errors
  }

  try {
    const mistakesRaw = window.localStorage.getItem(MISTAKES_STORAGE_KEY);
    if (mistakesRaw) {
      quizMistakesCount = countTrueEntries(JSON.parse(mistakesRaw));
    }
  } catch {
    // Ignore parse errors
  }

  const sprint = loadDailySprintRecord();
  const today = toLocalDateKey(new Date());

  const qbTotalCount = FWU_ALL_QUESTIONS.length;
  const quizTotalCount = FWU_ALL_QUIZZES.length;

  return {
    qbSolvedCount,
    qbTotalCount,
    qbBookmarkedCount,
    quizMasteredCount,
    quizTotalCount,
    quizMistakesCount,
    sprintCompletedToday: sprint.lastCompletedDate === today,
    sprintStreak: sprint.streakCount,
    totalSprintsCompleted: sprint.totalSprintsCompleted,
    lastSprintPercent: sprint.lastScorePercent,
    combinedSolvedCount: qbSolvedCount + quizMasteredCount,
    combinedTotalCount: qbTotalCount + quizTotalCount,
  };
}

export function emitPracticeSync(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(PRACTICE_SYNC_EVENT));
  }
}

export function resolveSubjectIdByCode(
  subjects: Subject[],
  code: QuizSubjectCode
): string | null {
  if (subjects.length === 0) return null;
  if (code === 'ALL') return subjects[0].id;
  const normalized = code.replace(/\s+/g, '').toUpperCase();
  const exact = subjects.find(
    (s) => s.code.replace(/\s+/g, '').toUpperCase() === normalized
  );
  if (exact) return exact.id;
  // Secondary match if subject codes differ slightly in DB (e.g., Nepali/Math)
  if (normalized === 'BCAN111') {
    return (
      subjects.find(
        (s) =>
          s.title.toLowerCase().includes('nepali') ||
          s.code.toUpperCase().includes('111')
      )?.id ?? subjects[0].id
    );
  }
  return subjects[0].id;
}
