import {
  AlertCircle,
  ArrowLeft,
  BookText,
  Calculator,
  CheckCircle2,
  Clock,
  Code2,
  Cpu,
  Flame,
  Globe,
  Layers,
  Play,
  RotateCcw,
  Save,
  Sparkles,
  Trash2,
  Trophy,
  XCircle,
  Zap,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  filterQuizQuestions,
  FWU_ALL_QUIZZES,
  FWU_QUIZ_SUBJECTS,
  getQuizUnitsForSubject,
  type FwuQuizQuestion,
  type QuizOptionKey,
  type QuizSubjectCode,
} from '../data/fwuQuizBank';
import type { QuizAttempt, Subject } from '../types/academic';
import {
  emitPracticeSync,
  loadDailySprintRecord,
  MASTERY_STORAGE_KEY,
  MISTAKES_STORAGE_KEY,
  recordDailySprintCompletion,
  resolveSubjectIdByCode,
  type DailySprintRecord,
} from '../utils/offlinePracticeSync';

type QuizScreenMode = 'sprint' | 'practice' | 'mock' | 'mistakes';

const SUBJECT_TAB_ICONS: Record<QuizSubjectCode, typeof Layers> = {
  ALL: Layers,
  BCAN111: BookText,
  BCAM112: Calculator,
  BCAC113: Globe,
  BCAC114: Code2,
  BCAC115: Cpu,
};

const OPTION_KEYS: QuizOptionKey[] = ['A', 'B', 'C', 'D'];
const SPRINT_DURATION_SECONDS = 300; // 5-Min Sprint
const SPRINT_QUESTION_TARGET = 10;

function loadBoolMap(storageKey: string): Record<string, boolean> {
  try {
    const raw = window.localStorage.getItem(storageKey);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return {};
    }
    const clean: Record<string, boolean> = {};
    for (const [k, v] of Object.entries(parsed as Record<string, unknown>)) {
      if (v === true) clean[k] = true;
    }
    return clean;
  } catch {
    return {};
  }
}

function shuffleQuestions(items: FwuQuizQuestion[]): FwuQuizQuestion[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  return copy;
}

function formatTimer(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

interface QuickQuizScreenProps {
  initialSubjectCode?: string;
  subjects?: Subject[];
  onSaveAttempt?: (input: {
    exam_mode: string;
    subject_id: string | null;
    unit_id: string | null;
    score: number;
    total_marks: number;
    time_taken_seconds: number;
  }) => Promise<{ attempt: QuizAttempt; error: string | null }>;
  onRecordStudySeconds?: (subjectId: string, seconds: number) => void;
  onBack: () => void;
  onOpenExamHub?: () => void;
}

export function QuickQuizScreen({
  initialSubjectCode,
  subjects = [],
  onSaveAttempt,
  onRecordStudySeconds,
  onBack,
  onOpenExamHub,
}: QuickQuizScreenProps) {
  const resolvedInitialSubject: QuizSubjectCode = useMemo(() => {
    const found = FWU_QUIZ_SUBJECTS.find((s) => s.code === initialSubjectCode);
    return found ? found.code : 'ALL';
  }, [initialSubjectCode]);

  const [selectedSubject, setSelectedSubject] = useState<QuizSubjectCode>(
    resolvedInitialSubject
  );
  const [selectedUnit, setSelectedUnit] = useState<number | null>(null);
  const [mode, setMode] = useState<QuizScreenMode>('practice');

  // Persistent localStorage maps
  const [mistakeIds, setMistakeIds] = useState<Record<string, boolean>>(() =>
    loadBoolMap(MISTAKES_STORAGE_KEY)
  );
  const [masteredIds, setMasteredIds] = useState<Record<string, boolean>>(() =>
    loadBoolMap(MASTERY_STORAGE_KEY)
  );
  const [sprintRecord, setSprintRecord] = useState<DailySprintRecord>(() =>
    loadDailySprintRecord()
  );

  // Practice / Mistake Review per-session selections
  const [selectedAnswers, setSelectedAnswers] = useState<
    Record<string, QuizOptionKey>
  >({});
  const [practiceSavedBanner, setPracticeSavedBanner] = useState<string | null>(
    null
  );
  const [sessionMistakeSnapshotIds, setSessionMistakeSnapshotIds] = useState<
    Record<string, boolean>
  >({});

  // Daily 5-Min Sprint runner state
  const [sprintQueue, setSprintQueue] = useState<FwuQuizQuestion[]>([]);
  const [sprintIndex, setSprintIndex] = useState(0);
  const [sprintAnswers, setSprintAnswers] = useState<
    Record<string, QuizOptionKey>
  >({});
  const [sprintStatus, setSprintStatus] = useState<
    'setup' | 'running' | 'finished'
  >('setup');
  const [sprintSecondsLeft, setSprintSecondsLeft] = useState(
    SPRINT_DURATION_SECONDS
  );
  const sprintSyncedRef = useRef(false);

  // Timed FWU Mock Exam runner state
  const [mockCountOption, setMockCountOption] = useState<number>(20);
  const [mockQueue, setMockQueue] = useState<FwuQuizQuestion[]>([]);
  const [mockIndex, setMockIndex] = useState(0);
  const [mockAnswers, setMockAnswers] = useState<
    Record<string, QuizOptionKey>
  >({});
  const [mockStatus, setMockStatus] = useState<
    'setup' | 'running' | 'finished'
  >('setup');
  const [mockTotalDuration, setMockTotalDuration] = useState(0);
  const [mockSecondsLeft, setMockSecondsLeft] = useState(0);
  const mockSyncedRef = useRef(false);

  const [syncToast, setSyncToast] = useState<string | null>(null);

  // Persist mistakes + broadcast sync
  useEffect(() => {
    try {
      window.localStorage.setItem(
        MISTAKES_STORAGE_KEY,
        JSON.stringify(mistakeIds)
      );
      emitPracticeSync();
    } catch {
      // Ignore storage quota errors
    }
  }, [mistakeIds]);

  // Persist mastered MCQs + broadcast sync
  useEffect(() => {
    try {
      window.localStorage.setItem(
        MASTERY_STORAGE_KEY,
        JSON.stringify(masteredIds)
      );
      emitPracticeSync();
    } catch {
      // Ignore storage quota errors
    }
  }, [masteredIds]);

  useEffect(() => {
    if (!syncToast) return;
    const t = window.setTimeout(() => setSyncToast(null), 3500);
    return () => window.clearTimeout(t);
  }, [syncToast]);

  // Active study timer for Practice & Mistake Review (flushes every 15s & on exit)
  const pendingStudySecRef = useRef(0);
  const activeSubjectId = useMemo(
    () => resolveSubjectIdByCode(subjects, selectedSubject),
    [subjects, selectedSubject]
  );

  const flushPracticeStudyTime = useCallback(() => {
    if (
      pendingStudySecRef.current >= 5 &&
      onRecordStudySeconds &&
      activeSubjectId
    ) {
      const toSend = pendingStudySecRef.current;
      pendingStudySecRef.current = 0;
      onRecordStudySeconds(activeSubjectId, toSend);
    }
  }, [activeSubjectId, onRecordStudySeconds]);

  useEffect(() => {
    if (mode !== 'practice' && mode !== 'mistakes') return;
    const timer = window.setInterval(() => {
      pendingStudySecRef.current += 1;
      if (pendingStudySecRef.current >= 15) {
        flushPracticeStudyTime();
      }
    }, 1000);
    return () => {
      window.clearInterval(timer);
      flushPracticeStudyTime();
    };
  }, [mode, flushPracticeStudyTime]);

  const activeSubjectInfo = useMemo(
    () =>
      FWU_QUIZ_SUBJECTS.find((s) => s.code === selectedSubject) ??
      FWU_QUIZ_SUBJECTS[0],
    [selectedSubject]
  );

  const subjectUnits = useMemo(
    () => getQuizUnitsForSubject(selectedSubject),
    [selectedSubject]
  );

  const scopePool = useMemo(
    () =>
      filterQuizQuestions({
        subjectCode: selectedSubject,
        unit: selectedUnit,
      }),
    [selectedSubject, selectedUnit]
  );

  const totalMistakesCount = useMemo(
    () => Object.keys(mistakeIds).length,
    [mistakeIds]
  );

  const scopedMistakesCount = useMemo(
    () => scopePool.filter((q) => mistakeIds[q.id]).length,
    [scopePool, mistakeIds]
  );

  const displayedQuestions = useMemo(() => {
    if (mode === 'mistakes') {
      return scopePool.filter(
        (q) => mistakeIds[q.id] || sessionMistakeSnapshotIds[q.id]
      );
    }
    return scopePool;
  }, [mode, scopePool, mistakeIds, sessionMistakeSnapshotIds]);

  const masterySummary = useMemo(() => {
    const total = scopePool.length;
    const mastered = scopePool.filter((q) => masteredIds[q.id]).length;
    const pct = total > 0 ? Math.round((mastered / total) * 100) : 0;
    return { total, mastered, pct };
  }, [scopePool, masteredIds]);

  const practiceSessionStats = useMemo(() => {
    let answered = 0;
    let correct = 0;
    for (const q of displayedQuestions) {
      const pick = selectedAnswers[q.id];
      if (!pick) continue;
      answered += 1;
      if (pick === q.correctOption) correct += 1;
    }
    return { answered, correct, total: displayedQuestions.length };
  }, [displayedQuestions, selectedAnswers]);

  const sprintSummary = useMemo(() => {
    let correct = 0;
    const missed: Array<{
      question: FwuQuizQuestion;
      userAnswer: QuizOptionKey | undefined;
    }> = [];
    for (const q of sprintQueue) {
      const ans = sprintAnswers[q.id];
      if (ans === q.correctOption) {
        correct += 1;
      } else {
        missed.push({ question: q, userAnswer: ans });
      }
    }
    const pct =
      sprintQueue.length > 0
        ? Math.round((correct / sprintQueue.length) * 100)
        : 0;
    return { correct, total: sprintQueue.length, pct, missed };
  }, [sprintQueue, sprintAnswers]);

  const mockSummary = useMemo(() => {
    let correct = 0;
    const missed: Array<{
      question: FwuQuizQuestion;
      userAnswer: QuizOptionKey | undefined;
    }> = [];
    for (const q of mockQueue) {
      const ans = mockAnswers[q.id];
      if (ans === q.correctOption) {
        correct += 1;
      } else {
        missed.push({ question: q, userAnswer: ans });
      }
    }
    const pct =
      mockQueue.length > 0
        ? Math.round((correct / mockQueue.length) * 100)
        : 0;
    return { correct, total: mockQueue.length, pct, missed };
  }, [mockQueue, mockAnswers]);

  // Helper to sync completed quiz scores & study time to Profile/Progress
  const syncCompletedRun = useCallback(
    async (params: {
      examMode: string;
      score: number;
      totalMarks: number;
      elapsedSeconds: number;
      label: string;
    }) => {
      const elapsed = Math.max(5, params.elapsedSeconds);
      if (onRecordStudySeconds && activeSubjectId) {
        onRecordStudySeconds(activeSubjectId, elapsed);
      }
      if (onSaveAttempt) {
        await onSaveAttempt({
          exam_mode: params.examMode,
          subject_id: activeSubjectId,
          unit_id: null,
          score: params.score,
          total_marks: params.totalMarks,
          time_taken_seconds: elapsed,
        });
        setSyncToast(
          `${params.label} synced to Profile & Progress (${params.score}/${params.totalMarks})`
        );
      }
    },
    [activeSubjectId, onRecordStudySeconds, onSaveAttempt]
  );

  // Sprint countdown clock
  useEffect(() => {
    if (mode !== 'sprint' || sprintStatus !== 'running') return;
    const id = window.setInterval(() => {
      setSprintSecondsLeft((prev) => {
        if (prev <= 1) {
          setSprintStatus('finished');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [mode, sprintStatus]);

  // Auto-sync when Sprint finishes
  useEffect(() => {
    if (sprintStatus !== 'finished' || sprintSyncedRef.current) return;
    if (sprintQueue.length === 0) return;
    sprintSyncedRef.current = true;

    const updated = recordDailySprintCompletion(sprintSummary.pct);
    setSprintRecord(updated);
    const elapsed = Math.max(10, SPRINT_DURATION_SECONDS - sprintSecondsLeft);
    void syncCompletedRun({
      examMode: 'daily_sprint',
      score: sprintSummary.correct,
      totalMarks: sprintSummary.total,
      elapsedSeconds: elapsed,
      label: 'Daily 5-Min Sprint',
    });
  }, [
    sprintStatus,
    sprintQueue.length,
    sprintSummary,
    sprintSecondsLeft,
    syncCompletedRun,
  ]);

  // Mock Exam countdown clock
  useEffect(() => {
    if (mode !== 'mock' || mockStatus !== 'running') return;
    const id = window.setInterval(() => {
      setMockSecondsLeft((prev) => {
        if (prev <= 1) {
          setMockStatus('finished');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [mode, mockStatus]);

  // Auto-sync when Mock Exam finishes
  useEffect(() => {
    if (mockStatus !== 'finished' || mockSyncedRef.current) return;
    if (mockQueue.length === 0) return;
    mockSyncedRef.current = true;

    const elapsed = Math.max(15, mockTotalDuration - mockSecondsLeft);
    void syncCompletedRun({
      examMode: 'fwu_mock_quiz',
      score: mockSummary.correct,
      totalMarks: mockSummary.total,
      elapsedSeconds: elapsed,
      label: 'FWU Mock Exam',
    });
  }, [
    mockStatus,
    mockQueue.length,
    mockSummary,
    mockTotalDuration,
    mockSecondsLeft,
    syncCompletedRun,
  ]);

  const handleSelectSubject = (code: QuizSubjectCode) => {
    flushPracticeStudyTime();
    setSelectedSubject(code);
    setSelectedUnit(null);
    setPracticeSavedBanner(null);
    if (mode === 'sprint' && sprintStatus !== 'setup') {
      setSprintStatus('setup');
      setSprintQueue([]);
      setSprintAnswers({});
    }
    if (mode === 'mock' && mockStatus !== 'setup') {
      setMockStatus('setup');
      setMockQueue([]);
      setMockAnswers({});
    }
  };

  const handleSelectMode = (nextMode: QuizScreenMode) => {
    setMode(nextMode);
    setPracticeSavedBanner(null);
    if (nextMode === 'mistakes') {
      const snap: Record<string, boolean> = {};
      for (const q of scopePool) {
        if (mistakeIds[q.id]) snap[q.id] = true;
      }
      setSessionMistakeSnapshotIds(snap);
    } else {
      setSessionMistakeSnapshotIds({});
    }
  };

  const recordOutcome = (q: FwuQuizQuestion, option: QuizOptionKey) => {
    if (option === q.correctOption) {
      setMasteredIds((prev) => ({ ...prev, [q.id]: true }));
      if (mistakeIds[q.id]) {
        setMistakeIds((prev) => {
          const next = { ...prev };
          delete next[q.id];
          return next;
        });
      }
    } else {
      setMistakeIds((prev) => ({ ...prev, [q.id]: true }));
    }
  };

  const handlePickOption = (q: FwuQuizQuestion, option: QuizOptionKey) => {
    if (selectedAnswers[q.id]) return;
    setSelectedAnswers((prev) => ({ ...prev, [q.id]: option }));
    setPracticeSavedBanner(null);
    recordOutcome(q, option);
  };

  const handleSavePracticeSessionToProgress = async () => {
    if (practiceSessionStats.answered === 0 || !onSaveAttempt) return;
    flushPracticeStudyTime();
    await syncCompletedRun({
      examMode: 'unit_practice',
      score: practiceSessionStats.correct,
      totalMarks: practiceSessionStats.answered,
      elapsedSeconds: Math.max(20, practiceSessionStats.answered * 15),
      label: 'Practice Score',
    });
    setPracticeSavedBanner(
      `Saved ${practiceSessionStats.correct}/${practiceSessionStats.answered} to Profile & Progress!`
    );
  };

  const handleResetPracticeSession = () => {
    setSelectedAnswers((prev) => {
      const next = { ...prev };
      for (const q of displayedQuestions) {
        delete next[q.id];
      }
      return next;
    });
    setPracticeSavedBanner(null);
    if (mode === 'mistakes') {
      const snap: Record<string, boolean> = {};
      for (const q of scopePool) {
        if (mistakeIds[q.id]) snap[q.id] = true;
      }
      setSessionMistakeSnapshotIds(snap);
    }
  };

  const handleClearAllMistakes = () => {
    setMistakeIds({});
    setSessionMistakeSnapshotIds({});
    setSelectedAnswers({});
  };

  const handleResetMastery = () => {
    setMasteredIds({});
  };

  // Start Daily 5-Min Sprint
  const handleStartSprint = () => {
    const pool = scopePool.length >= 5 ? scopePool : FWU_ALL_QUIZZES;
    const count = Math.min(SPRINT_QUESTION_TARGET, pool.length);
    const picked = shuffleQuestions(pool).slice(0, count);
    sprintSyncedRef.current = false;
    setSprintQueue(picked);
    setSprintIndex(0);
    setSprintAnswers({});
    setSprintSecondsLeft(SPRINT_DURATION_SECONDS);
    setSprintStatus('running');
  };

  const handlePickSprintOption = (
    q: FwuQuizQuestion,
    option: QuizOptionKey
  ) => {
    if (sprintAnswers[q.id]) return;
    setSprintAnswers((prev) => ({ ...prev, [q.id]: option }));
    recordOutcome(q, option);
  };

  // Start Timed FWU Mock Exam
  const handleStartMockExam = () => {
    if (scopePool.length === 0) return;
    const count = Math.min(mockCountOption, scopePool.length);
    const duration = count * 45; // 45s per MCQ -> 15m for 20 Qs, 26m for 35 Qs
    const picked = shuffleQuestions(scopePool).slice(0, count);
    mockSyncedRef.current = false;
    setMockQueue(picked);
    setMockIndex(0);
    setMockAnswers({});
    setMockTotalDuration(duration);
    setMockSecondsLeft(duration);
    setMockStatus('running');
  };

  const handlePickMockOption = (q: FwuQuizQuestion, option: QuizOptionKey) => {
    if (mockAnswers[q.id]) return;
    setMockAnswers((prev) => ({ ...prev, [q.id]: option }));
    recordOutcome(q, option);
  };

  const activeSprintQuestion = sprintQueue[sprintIndex] ?? null;
  const activeMockQuestion = mockQueue[mockIndex] ?? null;

  return (
    <div className="min-h-full bg-[#F6F8FC] dark:bg-[#0B1220] select-none">
      {/* Sticky Top Header */}
      <header className="sticky top-0 z-20 bg-[#F6F8FC]/95 dark:bg-[#0B1220]/95 backdrop-blur-md border-b border-slate-200/70 dark:border-[#293950]">
        <div className="max-w-3xl mx-auto px-3 sm:px-4 h-14 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => {
                flushPracticeStudyTime();
                onBack();
              }}
              aria-label="Back to Home"
              className="min-h-[44px] min-w-[44px] -ml-1.5 rounded-xl flex items-center justify-center text-[#0F2747] dark:text-[#F1F5F9] hover:bg-white/80 dark:hover:bg-[#17243A] active:scale-95 transition-all shrink-0"
            >
              <ArrowLeft size={21} strokeWidth={2.2} />
            </button>
            <div className="h-8 w-8 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-300 flex items-center justify-center shrink-0">
              <Zap size={17} strokeWidth={2.2} />
            </div>
            <div className="min-w-0">
              <h1 className="font-display text-base sm:text-lg font-bold text-[#0F2747] dark:text-[#F1F5F9] truncate leading-tight">
                FWU Quick Quiz
              </h1>
              <p className="text-[11px] font-medium text-slate-500 dark:text-[#A7B4C7] truncate">
                100% Offline Sem I MCQs · {FWU_ALL_QUIZZES.length} Questions
              </p>
            </div>
          </div>

          {onOpenExamHub && (
            <button
              type="button"
              onClick={onOpenExamHub}
              className="min-h-[38px] px-3 rounded-xl bg-white dark:bg-[#17243A] border border-slate-200/80 dark:border-[#293950] text-xs font-bold text-[#0F2747] dark:text-[#F1F5F9] hover:border-[#0F2747]/40 dark:hover:border-[#73A8FF]/50 active:scale-95 transition-all whitespace-nowrap shrink-0"
            >
              Exam Hub
            </button>
          )}
        </div>
      </header>

      <div className="max-w-3xl mx-auto px-4 pt-3.5 pb-12 space-y-4">
        {/* Sync Confirmation Banner */}
        {syncToast && (
          <div
            role="status"
            className="rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-300 dark:border-emerald-700 px-3.5 py-2.5 text-xs font-semibold text-emerald-800 dark:text-emerald-200 flex items-center gap-2"
          >
            <CheckCircle2 size={15} className="shrink-0" />
            <span>{syncToast}</span>
          </div>
        )}

        {/* Subject Selector Tabs */}
        <div
          role="tablist"
          aria-label="FWU BCA 1st Semester Quiz Subjects"
          className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1"
        >
          {FWU_QUIZ_SUBJECTS.map((tab) => {
            const Icon = SUBJECT_TAB_ICONS[tab.code];
            const active = selectedSubject === tab.code;
            return (
              <button
                key={tab.code}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => handleSelectSubject(tab.code)}
                className={`min-h-[44px] px-3.5 rounded-2xl border text-xs font-bold inline-flex items-center gap-2 transition-all active:scale-95 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F2747] dark:focus-visible:ring-[#73A8FF] ${
                  active
                    ? 'bg-[#0F2747] dark:bg-[#19365F] border-transparent dark:border-[#73A8FF]/50 text-white dark:text-[#F1F5F9] shadow-xs'
                    : 'bg-white dark:bg-[#17243A] border-slate-200/80 dark:border-[#293950] text-slate-600 dark:text-[#A7B4C7] hover:text-slate-900 dark:hover:text-[#F1F5F9]'
                }`}
              >
                <Icon size={15} className="shrink-0" />
                <span>{tab.shortLabel}</span>
              </button>
            );
          })}
        </div>

        {/* Active Subject Banner & Mastery Summary */}
        <section className="bg-white dark:bg-[#17243A] rounded-2xl p-4 border border-slate-200/80 dark:border-[#293950] shadow-xs space-y-3">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-bold text-[#0F2747] dark:text-[#F1F5F9]">
                {activeSubjectInfo.fullLabel}
              </h2>
              <p className="text-xs text-slate-500 dark:text-[#A7B4C7]">
                {activeSubjectInfo.subtitle}
              </p>
              <p className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 mt-1">
                Evaluation: {activeSubjectInfo.evaluationRule}
              </p>
            </div>
            <div className="text-right shrink-0">
              <p className="text-xs font-bold text-[#0F2747] dark:text-[#73A8FF] tabular-nums">
                {masterySummary.mastered}/{masterySummary.total} Solved (
                {masterySummary.pct}%)
              </p>
              <p className="text-[11px] font-medium text-slate-500 dark:text-[#A7B4C7] tabular-nums">
                {totalMistakesCount} in Mistake Review · Sprint Streak:{' '}
                {sprintRecord.streakCount}d
              </p>
            </div>
          </div>

          <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-[#1E2E4A] overflow-hidden">
            <div
              className="h-full rounded-full bg-emerald-500 transition-all duration-300"
              style={{ width: `${masterySummary.pct}%` }}
            />
          </div>

          {Object.keys(masteredIds).length > 0 && (
            <div className="flex justify-end">
              <button
                type="button"
                onClick={handleResetMastery}
                className="text-[11px] font-semibold text-slate-500 dark:text-[#A7B4C7] hover:text-[#0F2747] dark:hover:text-[#73A8FF] inline-flex items-center gap-1"
              >
                <RotateCcw size={11} />
                <span>Reset Solved Counter</span>
              </button>
            </div>
          )}
        </section>

        {/* 4-Mode Selector & Unit Filter */}
        <section className="bg-white dark:bg-[#17243A] rounded-2xl p-3.5 border border-slate-200/80 dark:border-[#293950] shadow-xs space-y-3">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <button
              type="button"
              onClick={() => handleSelectMode('sprint')}
              className={`min-h-[44px] px-2.5 rounded-xl border text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-all active:scale-95 whitespace-nowrap ${
                mode === 'sprint'
                  ? 'bg-amber-600 text-white border-transparent shadow-xs'
                  : 'bg-slate-50 dark:bg-[#0B1220] border-slate-200/80 dark:border-[#293950] text-slate-700 dark:text-[#A7B4C7]'
              }`}
            >
              <Flame size={14} className="shrink-0" />
              <span>Daily 5-Min Sprint</span>
            </button>

            <button
              type="button"
              onClick={() => handleSelectMode('practice')}
              className={`min-h-[44px] px-2.5 rounded-xl border text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-all active:scale-95 whitespace-nowrap ${
                mode === 'practice'
                  ? 'bg-[#0F2747] dark:bg-[#19365F] text-white dark:text-[#F1F5F9] border-transparent shadow-xs'
                  : 'bg-slate-50 dark:bg-[#0B1220] border-slate-200/80 dark:border-[#293950] text-slate-700 dark:text-[#A7B4C7]'
              }`}
            >
              <Sparkles size={14} className="shrink-0" />
              <span>Subject &amp; Unit</span>
            </button>

            <button
              type="button"
              onClick={() => handleSelectMode('mock')}
              className={`min-h-[44px] px-2.5 rounded-xl border text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-all active:scale-95 whitespace-nowrap ${
                mode === 'mock'
                  ? 'bg-emerald-600 text-white border-transparent shadow-xs'
                  : 'bg-slate-50 dark:bg-[#0B1220] border-slate-200/80 dark:border-[#293950] text-slate-700 dark:text-[#A7B4C7]'
              }`}
            >
              <Clock size={14} className="shrink-0" />
              <span>Timed Mock Exam</span>
            </button>

            <button
              type="button"
              onClick={() => handleSelectMode('mistakes')}
              className={`min-h-[44px] px-2.5 rounded-xl border text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-all active:scale-95 whitespace-nowrap ${
                mode === 'mistakes'
                  ? 'bg-rose-600 text-white border-transparent shadow-xs'
                  : 'bg-slate-50 dark:bg-[#0B1220] border-slate-200/80 dark:border-[#293950] text-slate-700 dark:text-[#A7B4C7]'
              }`}
            >
              <AlertCircle size={14} className="shrink-0" />
              <span>Mistakes ({scopedMistakesCount})</span>
            </button>
          </div>

          {/* Unit Filter Pills when a single subject is active */}
          {subjectUnits.length > 0 && (
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-0.5">
              <button
                type="button"
                onClick={() => {
                  setSelectedUnit(null);
                  if (mode === 'sprint' && sprintStatus === 'setup') return;
                  if (mode === 'mock') setMockStatus('setup');
                }}
                className={`min-h-[36px] px-3 rounded-xl border text-xs font-bold whitespace-nowrap shrink-0 transition-all ${
                  selectedUnit === null
                    ? 'bg-emerald-600 text-white border-transparent'
                    : 'bg-slate-50 dark:bg-[#0B1220] border-slate-200/80 dark:border-[#293950] text-slate-600 dark:text-[#A7B4C7]'
                }`}
              >
                {selectedSubject === 'BCAN111' ? 'सबै एकाइ' : 'All Units'}
              </button>
              {subjectUnits.map((u) => {
                const active = selectedUnit === u.unit;
                return (
                  <button
                    key={u.unit}
                    type="button"
                    onClick={() => {
                      setSelectedUnit(u.unit);
                      if (mode === 'mock') setMockStatus('setup');
                    }}
                    title={u.unitTitle}
                    className={`min-h-[36px] px-3 rounded-xl border text-xs font-bold whitespace-nowrap shrink-0 transition-all ${
                      active
                        ? 'bg-emerald-600 text-white border-transparent'
                        : 'bg-slate-50 dark:bg-[#0B1220] border-slate-200/80 dark:border-[#293950] text-slate-600 dark:text-[#A7B4C7]'
                    }`}
                  >
                    {selectedSubject === 'BCAN111' ? 'एकाइ' : 'Unit'} {u.unit}
                    : {u.unitTitle} ({u.count})
                  </button>
                );
              })}
            </div>
          )}

          {/* Session Score Strip for Subject & Unit Practice and Review Mistakes */}
          {(mode === 'practice' || mode === 'mistakes') && (
            <div className="space-y-2 pt-1">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 dark:text-[#A7B4C7]">
                <span className="tabular-nums">
                  Showing{' '}
                  <strong className="text-slate-900 dark:text-[#F1F5F9]">
                    {practiceSessionStats.total}
                  </strong>{' '}
                  MCQs · Session Score:{' '}
                  <strong className="text-emerald-600 dark:text-emerald-400">
                    {practiceSessionStats.correct}/
                    {practiceSessionStats.answered}
                  </strong>
                </span>

                <div className="flex flex-wrap items-center gap-3">
                  {practiceSessionStats.answered > 0 && onSaveAttempt && (
                    <button
                      type="button"
                      onClick={() => void handleSavePracticeSessionToProgress()}
                      className="inline-flex items-center gap-1 font-bold text-emerald-700 dark:text-emerald-300 hover:underline whitespace-nowrap"
                    >
                      <Save size={12} />
                      <span>Sync Score to Progress</span>
                    </button>
                  )}
                  {practiceSessionStats.answered > 0 && (
                    <button
                      type="button"
                      onClick={handleResetPracticeSession}
                      className="inline-flex items-center gap-1 font-bold text-[#0F2747] dark:text-[#73A8FF] hover:underline whitespace-nowrap"
                    >
                      <RotateCcw size={12} />
                      <span>Clear Checks</span>
                    </button>
                  )}
                  {mode === 'mistakes' && totalMistakesCount > 0 && (
                    <button
                      type="button"
                      onClick={handleClearAllMistakes}
                      className="inline-flex items-center gap-1 font-bold text-rose-600 dark:text-rose-400 hover:underline whitespace-nowrap"
                    >
                      <Trash2 size={12} />
                      <span>Clear Mistake Bank</span>
                    </button>
                  )}
                </div>
              </div>

              {practiceSavedBanner && (
                <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                  {practiceSavedBanner}
                </p>
              )}
            </div>
          )}
        </section>

        {/* MODE 1: DAILY 5-MIN SPRINT */}
        {mode === 'sprint' && (
          <>
            {sprintStatus === 'setup' && (
              <section className="bg-white dark:bg-[#17243A] rounded-2xl p-5 border border-slate-200/80 dark:border-[#293950] shadow-xs space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1">
                    <h3 className="text-base font-bold text-[#0F2747] dark:text-[#F1F5F9]">
                      Daily 5-Min Sprint (10 Rapid MCQs)
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-[#A7B4C7] leading-relaxed">
                      Solve 10 high-yield FWU Semester I questions in 5 minutes
                      with instant 2-line textbook explanations. Scores, solved
                      counts, and study minutes automatically sync to your
                      Profile &amp; Progress tabs.
                    </p>
                  </div>
                  <div className="rounded-xl bg-amber-50 dark:bg-amber-950/50 border border-amber-200/80 dark:border-amber-800/60 px-3 py-2 text-center shrink-0">
                    <p className="font-mono-code text-lg font-bold text-amber-700 dark:text-amber-300 tabular-nums">
                      {sprintRecord.streakCount}d
                    </p>
                    <p className="text-[10px] font-bold text-amber-800 dark:text-amber-200">
                      Sprint Streak
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="rounded-xl bg-slate-50 dark:bg-[#0B1220] border border-slate-200/70 dark:border-[#293950] p-2.5">
                    <p className="text-xs font-bold text-[#0F2747] dark:text-[#F1F5F9] tabular-nums">
                      10 MCQs
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-[#A7B4C7]">
                      5:00 Timer
                    </p>
                  </div>
                  <div className="rounded-xl bg-slate-50 dark:bg-[#0B1220] border border-slate-200/70 dark:border-[#293950] p-2.5">
                    <p className="text-xs font-bold text-[#0F2747] dark:text-[#F1F5F9] tabular-nums">
                      {sprintRecord.totalSprintsCompleted}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-[#A7B4C7]">
                      Sprints Done
                    </p>
                  </div>
                  <div className="rounded-xl bg-slate-50 dark:bg-[#0B1220] border border-slate-200/70 dark:border-[#293950] p-2.5">
                    <p className="text-xs font-bold text-emerald-700 dark:text-emerald-300 tabular-nums">
                      {sprintRecord.lastScorePercent !== null
                        ? `${sprintRecord.lastScorePercent}%`
                        : 'Ready'}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-[#A7B4C7]">
                      Last Sprint
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleStartSprint}
                  className="w-full min-h-[48px] rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-sm font-bold inline-flex items-center justify-center gap-2 active:scale-[0.99] transition-all"
                >
                  <Flame size={16} />
                  <span>
                    Start Daily 5-Min Sprint ({activeSubjectInfo.shortLabel})
                  </span>
                </button>
              </section>
            )}

            {sprintStatus === 'running' && activeSprintQuestion && (
              <div className="space-y-4">
                <div className="bg-white dark:bg-[#17243A] rounded-2xl px-4 py-3 border border-slate-200/80 dark:border-[#293950] flex items-center justify-between gap-3">
                  <div className="text-xs font-bold text-[#0F2747] dark:text-[#73A8FF] tabular-nums">
                    Daily Sprint · Q{sprintIndex + 1} / {sprintQueue.length}
                  </div>
                  <div
                    className={`inline-flex items-center gap-1.5 text-xs font-bold tabular-nums ${
                      sprintSecondsLeft <= 45
                        ? 'text-rose-600 dark:text-rose-400'
                        : 'text-slate-700 dark:text-[#F1F5F9]'
                    }`}
                  >
                    <Clock size={14} />
                    <span>{formatTimer(sprintSecondsLeft)}</span>
                  </div>
                </div>

                <QuizQuestionCard
                  index={sprintIndex + 1}
                  question={activeSprintQuestion}
                  pickedOption={sprintAnswers[activeSprintQuestion.id]}
                  isInMistakeBank={Boolean(
                    mistakeIds[activeSprintQuestion.id]
                  )}
                  isMistakeReviewMode={false}
                  onSelectOption={(opt) =>
                    handlePickSprintOption(activeSprintQuestion, opt)
                  }
                />

                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setSprintStatus('finished')}
                    className="min-h-[44px] px-4 rounded-xl bg-white dark:bg-[#17243A] border border-slate-200/80 dark:border-[#293950] text-xs font-bold text-slate-600 dark:text-[#A7B4C7]"
                  >
                    Finish &amp; Sync
                  </button>

                  {sprintIndex < sprintQueue.length - 1 ? (
                    <button
                      type="button"
                      onClick={() => setSprintIndex((i) => i + 1)}
                      className="min-h-[44px] px-5 rounded-xl bg-[#0F2747] dark:bg-[#19365F] text-white text-xs font-bold"
                    >
                      Next Question
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setSprintStatus('finished')}
                      className="min-h-[44px] px-5 rounded-xl bg-emerald-600 text-white text-xs font-bold"
                    >
                      Complete Sprint &amp; Sync Score
                    </button>
                  )}
                </div>
              </div>
            )}

            {sprintStatus === 'finished' && (
              <TimedResultSummary
                title={`Daily 5-Min Sprint Complete — ${sprintSummary.correct}/${sprintSummary.total} (${sprintSummary.pct}%)`}
                missed={sprintSummary.missed}
                onRetry={handleStartSprint}
                onChangeSetup={() => setSprintStatus('setup')}
              />
            )}
          </>
        )}

        {/* MODE 2 & 4: SUBJECT & UNIT PRACTICE OR REVIEW MISTAKES */}
        {(mode === 'practice' || mode === 'mistakes') && (
          <>
            {displayedQuestions.length === 0 ? (
              <div className="bg-white dark:bg-[#17243A] rounded-2xl p-8 border border-slate-200/80 dark:border-[#293950] text-center space-y-3">
                <div className="h-12 w-12 rounded-2xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-300 flex items-center justify-center mx-auto">
                  <CheckCircle2 size={24} />
                </div>
                <p className="text-sm font-bold text-slate-900 dark:text-[#F1F5F9]">
                  {mode === 'mistakes'
                    ? 'Zero mistakes in this filter!'
                    : 'No questions found'}
                </p>
                <p className="text-xs text-slate-500 dark:text-[#A7B4C7] max-w-sm mx-auto leading-relaxed">
                  {mode === 'mistakes'
                    ? 'Any wrong MCQ in Sprint, Practice, or Mock Exam is saved offline here so you can drill weak topics until mastered.'
                    : 'Try switching subject or unit filters.'}
                </p>
                {mode === 'mistakes' && (
                  <button
                    type="button"
                    onClick={() => handleSelectMode('practice')}
                    className="min-h-[44px] px-4 rounded-xl bg-[#0F2747] dark:bg-[#19365F] text-white text-xs font-bold inline-flex items-center gap-1.5"
                  >
                    <Sparkles size={14} />
                    <span>Practice Subject &amp; Unit MCQs</span>
                  </button>
                )}
              </div>
            ) : (
              <div className="space-y-4">
                {displayedQuestions.map((q, idx) => (
                  <QuizQuestionCard
                    key={q.id}
                    index={idx + 1}
                    question={q}
                    pickedOption={selectedAnswers[q.id]}
                    isInMistakeBank={Boolean(mistakeIds[q.id])}
                    isMistakeReviewMode={mode === 'mistakes'}
                    onSelectOption={(opt) => handlePickOption(q, opt)}
                  />
                ))}
              </div>
            )}
          </>
        )}

        {/* MODE 3: TIMED FWU MOCK EXAM */}
        {mode === 'mock' && (
          <>
            {mockStatus === 'setup' && (
              <section className="bg-white dark:bg-[#17243A] rounded-2xl p-5 border border-slate-200/80 dark:border-[#293950] shadow-xs space-y-4">
                <div className="space-y-1">
                  <h3 className="text-base font-bold text-[#0F2747] dark:text-[#F1F5F9]">
                    Timed FWU Mock Exam
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-[#A7B4C7]">
                    Pool: {scopePool.length} questions from{' '}
                    <strong className="text-slate-800 dark:text-[#F1F5F9]">
                      {activeSubjectInfo.shortLabel}
                    </strong>
                    {selectedUnit !== null
                      ? ` · ${selectedSubject === 'BCAN111' ? 'एकाइ' : 'Unit'} ${selectedUnit}`
                      : ' · All Units'}
                    . Final score &amp; time automatically sync with Profile &amp;
                    Progress.
                  </p>
                </div>

                <div className="space-y-2">
                  <p className="text-xs font-bold text-slate-700 dark:text-[#CBD5E1]">
                    Mock Exam Length
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {[10, 20, 35, 50].map((count) => {
                      const disabled = scopePool.length < count && count > 10;
                      const active = mockCountOption === count;
                      return (
                        <button
                          key={count}
                          type="button"
                          disabled={disabled}
                          onClick={() => setMockCountOption(count)}
                          className={`min-h-[44px] px-4 rounded-xl border text-xs font-bold transition-all tabular-nums ${
                            disabled
                              ? 'opacity-40 cursor-not-allowed bg-slate-100 dark:bg-[#0B1220] border-slate-200 dark:border-[#293950] text-slate-400'
                              : active
                                ? 'bg-[#0F2747] dark:bg-[#19365F] text-white border-transparent'
                                : 'bg-slate-50 dark:bg-[#0B1220] border-slate-200/80 dark:border-[#293950] text-slate-700 dark:text-[#F1F5F9]'
                          }`}
                        >
                          {count} Qs ({formatTimer(count * 45)})
                        </button>
                      );
                    })}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleStartMockExam}
                  disabled={scopePool.length === 0}
                  className="w-full min-h-[48px] rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold inline-flex items-center justify-center gap-2 active:scale-[0.99] transition-all"
                >
                  <Play size={16} />
                  <span>
                    Start {Math.min(mockCountOption, scopePool.length)}-Question
                    FWU Mock Exam
                  </span>
                </button>
              </section>
            )}

            {mockStatus === 'running' && activeMockQuestion && (
              <div className="space-y-4">
                <div className="bg-white dark:bg-[#17243A] rounded-2xl px-4 py-3 border border-slate-200/80 dark:border-[#293950] flex items-center justify-between gap-3">
                  <div className="text-xs font-bold text-[#0F2747] dark:text-[#73A8FF] tabular-nums">
                    FWU Mock · Q{mockIndex + 1} / {mockQueue.length}
                  </div>
                  <div
                    className={`inline-flex items-center gap-1.5 text-xs font-bold tabular-nums ${
                      mockSecondsLeft <= 60
                        ? 'text-rose-600 dark:text-rose-400'
                        : 'text-slate-700 dark:text-[#F1F5F9]'
                    }`}
                  >
                    <Clock size={14} />
                    <span>{formatTimer(mockSecondsLeft)}</span>
                  </div>
                </div>

                {/* Compact Question Navigator */}
                <div className="flex flex-wrap gap-1.5">
                  {mockQueue.map((mq, idx) => {
                    const ans = mockAnswers[mq.id];
                    const isCurrent = idx === mockIndex;
                    return (
                      <button
                        key={mq.id}
                        type="button"
                        onClick={() => setMockIndex(idx)}
                        className={`h-8 w-8 rounded-lg border text-xs font-bold tabular-nums transition-all ${
                          isCurrent
                            ? 'bg-[#0F2747] dark:bg-[#19365F] text-white border-transparent'
                            : ans
                              ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-300 dark:border-emerald-700 text-emerald-700 dark:text-emerald-300'
                              : 'bg-white dark:bg-[#17243A] border-slate-200/80 dark:border-[#293950] text-slate-600 dark:text-[#A7B4C7]'
                        }`}
                      >
                        {idx + 1}
                      </button>
                    );
                  })}
                </div>

                <QuizQuestionCard
                  index={mockIndex + 1}
                  question={activeMockQuestion}
                  pickedOption={mockAnswers[activeMockQuestion.id]}
                  isInMistakeBank={Boolean(mistakeIds[activeMockQuestion.id])}
                  isMistakeReviewMode={false}
                  onSelectOption={(opt) =>
                    handlePickMockOption(activeMockQuestion, opt)
                  }
                />

                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setMockStatus('finished')}
                    className="min-h-[44px] px-4 rounded-xl bg-white dark:bg-[#17243A] border border-slate-200/80 dark:border-[#293950] text-xs font-bold text-slate-600 dark:text-[#A7B4C7]"
                  >
                    Submit Early
                  </button>

                  {mockIndex < mockQueue.length - 1 ? (
                    <button
                      type="button"
                      onClick={() => setMockIndex((i) => i + 1)}
                      className="min-h-[44px] px-5 rounded-xl bg-[#0F2747] dark:bg-[#19365F] text-white text-xs font-bold"
                    >
                      Next Question
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setMockStatus('finished')}
                      className="min-h-[44px] px-5 rounded-xl bg-emerald-600 text-white text-xs font-bold"
                    >
                      Submit &amp; Sync Exam Score
                    </button>
                  )}
                </div>
              </div>
            )}

            {mockStatus === 'finished' && (
              <TimedResultSummary
                title={`FWU Mock Exam Complete — ${mockSummary.correct}/${mockSummary.total} (${mockSummary.pct}%)`}
                missed={mockSummary.missed}
                onRetry={handleStartMockExam}
                onChangeSetup={() => setMockStatus('setup')}
              />
            )}
          </>
        )}
      </div>
    </div>
  );
}

interface TimedResultSummaryProps {
  title: string;
  missed: Array<{
    question: FwuQuizQuestion;
    userAnswer: QuizOptionKey | undefined;
  }>;
  onRetry: () => void;
  onChangeSetup: () => void;
}

function TimedResultSummary({
  title,
  missed,
  onRetry,
  onChangeSetup,
}: TimedResultSummaryProps) {
  return (
    <div className="space-y-4">
      <section className="bg-white dark:bg-[#17243A] rounded-2xl p-5 border border-slate-200/80 dark:border-[#293950] shadow-xs space-y-4">
        <div className="flex items-center gap-3">
          <div className="h-12 w-12 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-300 flex items-center justify-center shrink-0">
            <Trophy size={24} />
          </div>
          <div>
            <h3 className="text-base font-bold text-[#0F2747] dark:text-[#F1F5F9]">
              {title}
            </h3>
            <p className="text-xs text-slate-500 dark:text-[#A7B4C7]">
              {missed.length === 0
                ? 'Flawless run! Zero mistakes — synced with Profile & Progress.'
                : `${missed.length} missed question${
                    missed.length === 1 ? '' : 's'
                  } saved to Review Mistakes below.`}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={onRetry}
            className="min-h-[44px] px-4 rounded-xl bg-[#0F2747] dark:bg-[#19365F] text-white text-xs font-bold inline-flex items-center gap-1.5"
          >
            <RotateCcw size={14} />
            <span>Retry New Shuffle</span>
          </button>
          <button
            type="button"
            onClick={onChangeSetup}
            className="min-h-[44px] px-4 rounded-xl bg-slate-100 dark:bg-[#0B1220] border border-slate-200/80 dark:border-[#293950] text-xs font-bold text-slate-700 dark:text-[#F1F5F9]"
          >
            Change Settings
          </button>
        </div>
      </section>

      {missed.length > 0 && (
        <section className="space-y-3">
          <h4 className="text-sm font-bold text-rose-700 dark:text-rose-300 flex items-center gap-1.5">
            <AlertCircle size={16} />
            <span>Mistake Review ({missed.length} Missed)</span>
          </h4>
          {missed.map(({ question, userAnswer }, idx) => (
            <article
              key={question.id}
              className="bg-white dark:bg-[#17243A] rounded-2xl p-4 border border-rose-200 dark:border-rose-900/60 space-y-2.5"
            >
              <p className="text-[11px] font-bold text-[#0F2747] dark:text-[#73A8FF]">
                Mistake {idx + 1} · {question.subjectCode} ·{' '}
                {question.subjectCode === 'BCAN111' ? 'एकाइ' : 'Unit'}{' '}
                {question.unit} ({question.unitTitle})
              </p>
              <p className="text-sm font-bold text-slate-900 dark:text-[#F1F5F9] leading-relaxed">
                {question.questionText}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                <div className="rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60 px-3 py-2 text-rose-800 dark:text-rose-200">
                  <strong className="font-bold">Your Answer: </strong>
                  {userAnswer
                    ? `${userAnswer}. ${question.options[userAnswer]}`
                    : 'Unanswered (Time expired)'}
                </div>
                <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 px-3 py-2 text-emerald-800 dark:text-emerald-200">
                  <strong className="font-bold">Correct Answer: </strong>
                  {question.correctOption}.{' '}
                  {question.options[question.correctOption]}
                </div>
              </div>
              <div className="rounded-xl bg-slate-50 dark:bg-[#0F1A2E] border border-slate-200/70 dark:border-[#293950] px-3 py-2.5 text-xs text-slate-700 dark:text-[#CBD5E1] leading-relaxed whitespace-pre-line">
                <strong className="font-bold text-[#0F2747] dark:text-[#73A8FF]">
                  Explanation:{' '}
                </strong>
                {question.explanation}
              </div>
            </article>
          ))}
        </section>
      )}
    </div>
  );
}

interface QuizQuestionCardProps {
  index: number;
  question: FwuQuizQuestion;
  pickedOption?: QuizOptionKey;
  isInMistakeBank: boolean;
  isMistakeReviewMode: boolean;
  onSelectOption: (option: QuizOptionKey) => void;
}

function QuizQuestionCard({
  index,
  question,
  pickedOption,
  isInMistakeBank,
  isMistakeReviewMode,
  onSelectOption,
}: QuizQuestionCardProps) {
  const isAnswered = Boolean(pickedOption);
  const isCorrect = pickedOption === question.correctOption;
  const isNepali = question.subjectCode === 'BCAN111';

  return (
    <article className="bg-white dark:bg-[#17243A] rounded-2xl p-4 sm:p-5 border border-slate-200/80 dark:border-[#293950] shadow-xs space-y-3.5">
      {/* Unboxed Clean Metadata Header */}
      <div className="flex items-start justify-between gap-2">
        <p className="text-[11px] sm:text-xs font-bold text-[#0F2747] dark:text-[#73A8FF] leading-snug">
          Q{index} · {question.subjectCode} · {isNepali ? 'एकाइ' : 'Unit'}{' '}
          {question.unit} ({question.unitTitle})
        </p>
        {isInMistakeBank && !isAnswered && (
          <span className="text-[11px] font-bold text-rose-600 dark:text-rose-300 shrink-0 inline-flex items-center gap-1">
            <AlertCircle size={12} />
            <span>Needs Review</span>
          </span>
        )}
      </div>

      {/* Question Text */}
      <h3 className="text-[15px] sm:text-base font-bold text-slate-900 dark:text-[#F1F5F9] leading-relaxed select-text">
        {question.questionText}
      </h3>

      {/* 4 MCQ Options */}
      <div className="space-y-2">
        {OPTION_KEYS.map((key) => {
          const isPicked = pickedOption === key;
          const isRightOption = question.correctOption === key;

          let containerClass =
            'bg-slate-50 dark:bg-[#0B1220] border-slate-200/80 dark:border-[#293950] text-slate-800 dark:text-[#F1F5F9] hover:border-[#0F2747]/50 dark:hover:border-[#73A8FF]/60';
          let badgeClass =
            'bg-white dark:bg-[#17243A] border-slate-200 dark:border-[#293950] text-slate-700 dark:text-[#CBD5E1]';
          let statusLabel: string | null = null;

          if (isAnswered) {
            if (isRightOption) {
              containerClass =
                'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-400 dark:border-emerald-700 text-emerald-950 dark:text-emerald-100';
              badgeClass = 'bg-emerald-600 border-emerald-600 text-white';
              statusLabel = 'Correct';
            } else if (isPicked) {
              containerClass =
                'bg-rose-50 dark:bg-rose-950/40 border-rose-400 dark:border-rose-700 text-rose-950 dark:text-rose-100';
              badgeClass = 'bg-rose-600 border-rose-600 text-white';
              statusLabel = 'Incorrect';
            } else {
              containerClass =
                'bg-slate-50/60 dark:bg-[#0B1220]/60 border-slate-200/60 dark:border-[#293950]/60 text-slate-500 dark:text-[#8E9DB3]';
            }
          }

          return (
            <button
              key={key}
              type="button"
              disabled={isAnswered}
              onClick={() => onSelectOption(key)}
              className={`w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border text-left text-sm font-medium flex items-center justify-between gap-3 transition-all ${
                !isAnswered ? 'active:scale-[0.99] cursor-pointer' : 'cursor-default'
              } ${containerClass}`}
            >
              <span className="flex items-start gap-2.5 min-w-0">
                <span
                  className={`h-6 w-6 rounded-lg border text-xs font-bold flex items-center justify-center shrink-0 mt-0.5 ${badgeClass}`}
                >
                  {key}
                </span>
                <span className="leading-relaxed select-text">
                  {question.options[key]}
                </span>
              </span>

              {statusLabel === 'Correct' && (
                <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 dark:text-emerald-300 shrink-0">
                  <CheckCircle2 size={15} />
                  <span>Correct</span>
                </span>
              )}
              {statusLabel === 'Incorrect' && (
                <span className="inline-flex items-center gap-1 text-xs font-bold text-rose-700 dark:text-rose-300 shrink-0">
                  <XCircle size={15} />
                  <span>Incorrect</span>
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Instant 2-Line Textbook Explanation Panel */}
      {isAnswered && (
        <div
          className={`rounded-xl border px-3.5 py-3 text-xs sm:text-sm leading-relaxed space-y-1.5 ${
            isCorrect
              ? 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800/60 text-emerald-950 dark:text-emerald-100'
              : 'bg-rose-50/70 dark:bg-rose-950/30 border-rose-200 dark:border-rose-800/60 text-rose-950 dark:text-rose-100'
          }`}
        >
          <p className="font-bold flex items-center gap-1.5">
            {isCorrect ? (
              <>
                <CheckCircle2 size={15} className="shrink-0" />
                <span>
                  {isMistakeReviewMode
                    ? 'Correct! Cleared from Mistake Review.'
                    : isNepali
                      ? 'सही उत्तर!'
                      : 'Correct Answer!'}
                </span>
              </>
            ) : (
              <>
                <XCircle size={15} className="shrink-0" />
                <span>
                  {isNepali
                    ? `गलत उत्तर — सही विकल्प ${question.correctOption} हो। (Mistake Review मा सुरक्षित गरियो)`
                    : `Incorrect — Correct option is ${question.correctOption}. (Saved to Mistake Review)`}
                </span>
              </>
            )}
          </p>
          <p className="text-slate-700 dark:text-[#E2E8F0] select-text whitespace-pre-line">
            <strong className="font-bold">
              {isNepali ? 'व्याख्या: ' : 'Explanation: '}
            </strong>
            {question.explanation}
          </p>
        </div>
      )}
    </article>
  );
}
