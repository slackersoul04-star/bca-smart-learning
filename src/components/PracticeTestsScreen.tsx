import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Eye,
  EyeOff,
  FileText,
  Flag,
  GraduationCap,
  Lightbulb,
  Play,
  RotateCcw,
  Send,
  Timer,
  Trophy,
  XCircle,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useQuizzes, useUnits } from '../hooks/useAcademicData';
import {
  getSubjectVisual,
  sortSubjectsLogically,
} from '../lib/subjectVisuals';
import type {
  QuestionOptionKey,
  QuizAttempt,
  QuizCategoryType,
  QuizItem,
  Subject,
} from '../types/academic';
import { formatDurationClock } from './ExamSessionScreen';
import { MarkdownRenderer } from './MarkdownRenderer';
import {
  EmptyStateCard,
  LoadingListSkeleton,
  SupabaseErrorCard,
} from './StatusViews';

interface PracticeTestsScreenProps {
  subjects: Subject[];
  initialSubjectId?: string;
  initialUnitId?: string;
  initialMode?: QuizCategoryType;
  isGuest: boolean;
  onSaveAttempt: (input: {
    exam_mode: string;
    subject_id: string | null;
    unit_id: string | null;
    score: number;
    total_marks: number;
    time_taken_seconds: number;
  }) => Promise<{ attempt: QuizAttempt; error: string | null }>;
  onRecordStudySeconds?: (subjectId: string | null, seconds: number) => void;
  onExamActiveChange?: (active: boolean) => void;
  onBack: () => void;
}

const OPTION_KEYS: QuestionOptionKey[] = ['A', 'B', 'C', 'D'];

const PRACTICE_MODES: {
  id: QuizCategoryType;
  label: string;
  sublabel: string;
  icon: typeof ClipboardCheck;
}[] = [
  {
    id: 'unit_mcq',
    label: 'Unit MCQ Quiz',
    sublabel: 'Instant check',
    icon: ClipboardCheck,
  },
  {
    id: 'unit_test',
    label: 'Unit Test Paper',
    sublabel: 'FWU Exam style',
    icon: FileText,
  },
  {
    id: 'mock_test',
    label: 'Mock Test',
    sublabel: 'Timed Exam Mode',
    icon: Timer,
  },
];

function getQuizOptionText(item: QuizItem, key: QuestionOptionKey): string {
  switch (key) {
    case 'A':
      return item.option_a ?? '';
    case 'B':
      return item.option_b ?? '';
    case 'C':
      return item.option_c ?? '';
    case 'D':
      return item.option_d ?? '';
  }
}

export function PracticeTestsScreen({
  subjects,
  initialSubjectId,
  initialUnitId,
  initialMode = 'unit_mcq',
  isGuest,
  onSaveAttempt,
  onRecordStudySeconds,
  onExamActiveChange,
  onBack,
}: PracticeTestsScreenProps) {
  const orderedSubjects = useMemo(
    () => sortSubjectsLogically(subjects),
    [subjects]
  );

  const [mode, setMode] = useState<QuizCategoryType>(initialMode);
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>(
    initialSubjectId || orderedSubjects[0]?.id || ''
  );
  const [selectedUnitId, setSelectedUnitId] = useState<string>(
    initialUnitId || ''
  );
  const [mockAllSubjects, setMockAllSubjects] = useState(false);

  // Unit MCQ Quiz instant-feedback state
  const [mcqSelected, setMcqSelected] = useState<
    Record<string, QuestionOptionKey>
  >({});

  // Unit Test Paper model answer toggle state
  const [visibleAnswers, setVisibleAnswers] = useState<Record<string, boolean>>(
    {}
  );

  // Mock Test timed exam state
  const [examActive, setExamActive] = useState(false);
  const [examSubmitted, setExamSubmitted] = useState(false);
  const [examIndex, setExamIndex] = useState(0);
  const [examAnswers, setExamAnswers] = useState<
    Record<string, QuestionOptionKey>
  >({});
  const [markedReview, setMarkedReview] = useState<Record<string, boolean>>({});
  const [remainingSeconds, setRemainingSeconds] = useState(300);
  const [timeTakenSeconds, setTimeTakenSeconds] = useState(0);
  const [showSubmitConfirm, setShowSubmitConfirm] = useState(false);
  const [saveNotice, setSaveNotice] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  const submittedRef = useRef(false);
  const remainingRef = useRef(300);
  remainingRef.current = remainingSeconds;

  useEffect(() => {
    if (!selectedSubjectId && orderedSubjects[0]?.id) {
      setSelectedSubjectId(orderedSubjects[0].id);
    }
  }, [orderedSubjects, selectedSubjectId]);

  const { units, loading: unitsLoading } = useUnits(selectedSubjectId || null);

  useEffect(() => {
    if (units.length > 0) {
      if (!selectedUnitId || !units.some((u) => u.id === selectedUnitId)) {
        setSelectedUnitId(units[0].id);
      }
    } else {
      setSelectedUnitId('');
    }
  }, [units, selectedUnitId]);

  useEffect(() => {
    onExamActiveChange?.(examActive && !examSubmitted);
    return () => onExamActiveChange?.(false);
  }, [examActive, examSubmitted, onExamActiveChange]);

  const effectiveQuizTypeFilter: QuizCategoryType | 'all_mcqs' =
    mode === 'mock_test' ? 'all_mcqs' : mode;

  const {
    quizzes,
    loading: quizzesLoading,
    error: quizzesError,
    refetch,
  } = useQuizzes({
    subjectId:
      mode === 'mock_test' && mockAllSubjects
        ? null
        : selectedSubjectId || null,
    unitId: mode === 'mock_test' ? null : selectedUnitId || null,
    quizType: effectiveQuizTypeFilter,
    enabled:
      mode === 'mock_test'
        ? Boolean(mockAllSubjects || selectedSubjectId)
        : Boolean(selectedSubjectId && selectedUnitId),
  });

  const activeSubject = orderedSubjects.find(
    (s) => s.id === selectedSubjectId
  );
  const activeUnit = units.find((u) => u.id === selectedUnitId);
  const subjectMap = useMemo(
    () => new Map(subjects.map((s) => [s.id, s])),
    [subjects]
  );
  const unitMap = useMemo(
    () => new Map(units.map((u) => [u.id, u])),
    [units]
  );

  // Instant MCQ stats
  const mcqStats = useMemo(() => {
    let answered = 0;
    let correct = 0;
    for (const q of quizzes) {
      const chosen = mcqSelected[q.id];
      if (chosen) {
        answered += 1;
        if (q.correct_option && chosen === q.correct_option) {
          correct += 1;
        }
      }
    }
    return { answered, correct };
  }, [mcqSelected, quizzes]);

  // FWU Exam Paper groups (Group A: 1 mark, Group B: 5 marks, Group C: 10 marks)
  const testPaperGroups = useMemo(() => {
    const groupA: QuizItem[] = [];
    const groupB: QuizItem[] = [];
    const groupC: QuizItem[] = [];

    for (const q of quizzes) {
      if (q.marks <= 2) {
        groupA.push(q);
      } else if (q.marks <= 7) {
        groupB.push(q);
      } else {
        groupC.push(q);
      }
    }

    const totalMarks = quizzes.reduce((sum, q) => sum + (q.marks || 1), 0);
    return { groupA, groupB, groupC, totalMarks };
  }, [quizzes]);

  const allTestAnswersVisible =
    quizzes.length > 0 && quizzes.every((q) => Boolean(visibleAnswers[q.id]));

  const toggleAllTestAnswers = () => {
    if (allTestAnswersVisible) {
      setVisibleAnswers({});
      return;
    }
    const next: Record<string, boolean> = {};
    for (const q of quizzes) {
      next[q.id] = true;
    }
    setVisibleAnswers(next);
  };

  // Mock Exam helpers
  const mockDurationSeconds = useMemo(
    () => Math.max(300, quizzes.length * 60),
    [quizzes.length]
  );

  const startMockExam = () => {
    if (quizzes.length === 0) return;
    submittedRef.current = false;
    setExamAnswers({});
    setMarkedReview({});
    setExamIndex(0);
    setRemainingSeconds(mockDurationSeconds);
    setTimeTakenSeconds(0);
    setExamSubmitted(false);
    setShowSubmitConfirm(false);
    setSaveNotice(null);
    setSaveError(null);
    setExamActive(true);
  };

  const finalizeMockSubmit = useCallback(async () => {
    if (submittedRef.current) return;
    submittedRef.current = true;

    const elapsed = Math.max(1, mockDurationSeconds - remainingRef.current);
    setTimeTakenSeconds(elapsed);
    setExamSubmitted(true);
    setShowSubmitConfirm(false);

    let score = 0;
    const totalMarks = quizzes.length;
    for (const q of quizzes) {
      const chosen = examAnswers[q.id];
      if (chosen && q.correct_option && chosen === q.correct_option) {
        score += 1;
      }
    }

    const res = await onSaveAttempt({
      exam_mode: 'mock',
      subject_id: mockAllSubjects ? null : selectedSubjectId || null,
      unit_id: null,
      score,
      total_marks: totalMarks,
      time_taken_seconds: elapsed,
    });

    if (res.error) {
      setSaveError(res.error);
    } else {
      setSaveNotice(
        isGuest
          ? 'Attempt saved locally in Guest Preview.'
          : 'Mock Test score saved to Exam History.'
      );
    }
  }, [
    examAnswers,
    isGuest,
    mockAllSubjects,
    mockDurationSeconds,
    onSaveAttempt,
    quizzes,
    selectedSubjectId,
  ]);

  useEffect(() => {
    if (!examActive || examSubmitted) return;
    const timer = window.setInterval(() => {
      setRemainingSeconds((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          void finalizeMockSubmit();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [examActive, examSubmitted, finalizeMockSubmit]);

  // Track study time while actively taking Mock Exam
  const recordStudyRef = useRef(onRecordStudySeconds);
  recordStudyRef.current = onRecordStudySeconds;
  useEffect(() => {
    if (!examActive || examSubmitted || !recordStudyRef.current) return;
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        recordStudyRef.current?.(
          mockAllSubjects ? null : selectedSubjectId || null,
          15
        );
      }
    }, 15000);
    return () => window.clearInterval(timer);
  }, [examActive, examSubmitted, mockAllSubjects, selectedSubjectId]);

  const mockSummary = useMemo(() => {
    let correct = 0;
    let answered = 0;
    for (const q of quizzes) {
      const chosen = examAnswers[q.id];
      if (chosen) {
        answered += 1;
        if (q.correct_option && chosen === q.correct_option) {
          correct += 1;
        }
      }
    }
    const total = quizzes.length;
    const pct = total > 0 ? Math.round((correct / total) * 100) : 0;
    return {
      correct,
      answered,
      skipped: Math.max(0, total - answered),
      total,
      pct,
    };
  }, [examAnswers, quizzes]);

  // Active Mock Test Screen (Timed Exam OR Results Review)
  if (mode === 'mock_test' && examActive) {
    if (examSubmitted) {
      return (
        <div className="min-h-full bg-[#F6F8FC] dark:bg-[#0B1220]">
          <header className="sticky top-0 z-20 bg-[#F6F8FC]/95 dark:bg-[#0B1220]/95 backdrop-blur-md border-b border-slate-200/70 dark:border-[#293950] select-none">
            <div className="max-w-xl mx-auto px-4 h-14 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <button
                  type="button"
                  onClick={() => setExamActive(false)}
                  aria-label="Back to Practice & Tests"
                  className="min-h-[44px] min-w-[44px] -ml-2 rounded-xl flex items-center justify-center text-[#0F2747] dark:text-[#F1F5F9] hover:bg-white/80 dark:hover:bg-[#17243A] shrink-0"
                >
                  <ArrowLeft size={21} strokeWidth={2.2} />
                </button>
                <h1 className="font-display text-base sm:text-lg font-bold text-[#0F2747] dark:text-[#F1F5F9] truncate">
                  Mock Test Results
                </h1>
              </div>

              <button
                type="button"
                onClick={startMockExam}
                className="inline-flex items-center gap-1.5 min-h-[38px] px-3 rounded-xl bg-white dark:bg-[#17243A] border border-slate-200 dark:border-[#293950] text-xs font-semibold text-[#0F2747] dark:text-[#73A8FF] shrink-0"
              >
                <RotateCcw size={14} />
                <span>Retake</span>
              </button>
            </div>
          </header>

          <div className="max-w-xl mx-auto px-4 pt-3 pb-8 space-y-4">
            {/* Final Score Banner */}
            <section className="rounded-3xl p-5 bg-gradient-to-br from-[#0F2747] via-[#1E3A8A] to-[#312E81] dark:from-[#19365F] dark:via-[#17243A] dark:to-[#111C2E] dark:border dark:border-[#293950] text-white dark:text-[#F1F5F9] shadow-md space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1 min-w-0">
                  <p className="text-xs font-semibold text-blue-100/90 dark:text-[#73A8FF]">
                    {mockAllSubjects
                      ? 'All Sem 1 Subjects'
                      : `${activeSubject?.code ?? ''} · All Units`}{' '}
                    Mock Test
                  </p>
                  <h2 className="font-display text-2xl font-bold tabular-nums">
                    {mockSummary.correct} / {mockSummary.total} Marks
                  </h2>
                </div>
                <div className="h-12 w-12 rounded-2xl bg-white/15 dark:bg-[#111C2E]/80 flex items-center justify-center shrink-0">
                  <Trophy size={24} className="text-amber-300" />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div className="rounded-2xl bg-white/12 dark:bg-[#111C2E]/75 dark:border dark:border-[#293950] p-3 text-center">
                  <p className="font-mono-code text-lg font-bold tabular-nums">
                    {mockSummary.pct}%
                  </p>
                  <p className="text-[11px] text-blue-100/85 dark:text-[#A7B4C7]">
                    Percentage
                  </p>
                </div>
                <div className="rounded-2xl bg-white/12 dark:bg-[#111C2E]/75 dark:border dark:border-[#293950] p-3 text-center">
                  <p className="font-mono-code text-lg font-bold tabular-nums">
                    {formatDurationClock(timeTakenSeconds)}
                  </p>
                  <p className="text-[11px] text-blue-100/85 dark:text-[#A7B4C7]">
                    Time Taken
                  </p>
                </div>
                <div className="rounded-2xl bg-white/12 dark:bg-[#111C2E]/75 dark:border dark:border-[#293950] p-3 text-center">
                  <p className="font-mono-code text-lg font-bold tabular-nums">
                    {mockSummary.correct}/{mockSummary.total}
                  </p>
                  <p className="text-[11px] text-blue-100/85 dark:text-[#A7B4C7]">
                    Correct
                  </p>
                </div>
              </div>

              {saveNotice && (
                <p className="text-xs text-emerald-200 flex items-center gap-1.5">
                  <CheckCircle2 size={14} />
                  <span>{saveNotice}</span>
                </p>
              )}
              {saveError && (
                <p className="text-xs text-amber-200 flex items-center gap-1.5">
                  <AlertTriangle size={14} />
                  <span>Saved locally ({saveError})</span>
                </p>
              )}
            </section>

            {/* Full Answer Review */}
            <div className="space-y-3">
              <h3 className="font-display text-sm font-bold text-[#0F2747] dark:text-[#F1F5F9] px-1">
                Answer Review
              </h3>

              {quizzes.map((q, idx) => {
                const chosen = examAnswers[q.id];
                const isRight = Boolean(
                  chosen && q.correct_option && chosen === q.correct_option
                );
                const qSub = subjectMap.get(q.subject_id);
                const qUnit = q.unit_id ? unitMap.get(q.unit_id) : null;

                return (
                  <section
                    key={q.id}
                    className="bg-white dark:bg-[#17243A] rounded-3xl p-4 sm:p-5 border border-slate-100 dark:border-[#293950] shadow-sm space-y-3.5"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-1.5 text-slate-500 dark:text-[#A7B4C7]">
                        <span className="font-bold text-[#0F2747] dark:text-[#73A8FF]">
                          Q{idx + 1}
                        </span>
                        {qSub && (
                          <span className="font-mono-code">· {qSub.code}</span>
                        )}
                        {qUnit && <span>· Unit {qUnit.unit_number}</span>}
                      </div>

                      {isRight ? (
                        <span className="inline-flex items-center gap-1 font-bold text-emerald-700 dark:text-emerald-300">
                          <CheckCircle2 size={14} />
                          <span>Correct</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 font-bold text-rose-700 dark:text-rose-300">
                          <XCircle size={14} />
                          <span>{chosen ? 'Incorrect' : 'Skipped'}</span>
                        </span>
                      )}
                    </div>

                    <p className="text-sm sm:text-[15px] font-semibold text-slate-900 dark:text-[#F1F5F9] leading-relaxed">
                      {q.question_text}
                    </p>

                    <div className="space-y-2">
                      {OPTION_KEYS.map((key) => {
                        const text = getQuizOptionText(q, key);
                        const isSelected = chosen === key;
                        const isCorrectOpt = q.correct_option === key;

                        let rowClass =
                          'bg-[#F6F8FC] dark:bg-[#111C2E] border-slate-200/70 dark:border-[#293950] text-slate-600 dark:text-[#A7B4C7]';
                        if (isCorrectOpt) {
                          rowClass =
                            'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-500 text-emerald-950 dark:text-emerald-100 font-semibold';
                        } else if (isSelected) {
                          rowClass =
                            'bg-rose-50 dark:bg-rose-950/60 border-rose-500 text-rose-950 dark:text-rose-100';
                        }

                        return (
                          <div
                            key={key}
                            className={`rounded-2xl px-3.5 py-2.5 border text-sm flex items-center justify-between gap-2 ${rowClass}`}
                          >
                            <div className="flex items-start gap-2.5 min-w-0">
                              <span className="font-mono-code text-xs font-bold mt-0.5 shrink-0">
                                {key}.
                              </span>
                              <span className="break-words">{text}</span>
                            </div>
                            {isCorrectOpt && (
                              <span className="text-[11px] font-bold text-emerald-700 dark:text-emerald-300 shrink-0">
                                Correct
                              </span>
                            )}
                            {isSelected && !isCorrectOpt && (
                              <span className="text-[11px] font-bold text-rose-700 dark:text-rose-300 shrink-0">
                                Your Choice
                              </span>
                            )}
                          </div>
                        );
                      })}
                    </div>

                    {q.explanation && (
                      <div className="rounded-2xl p-3 bg-[#F6F8FC] dark:bg-[#111C2E] border border-slate-200/70 dark:border-[#293950] space-y-1">
                        <p className="text-xs font-bold text-[#0F2747] dark:text-[#73A8FF] flex items-center gap-1.5">
                          <Lightbulb size={13} />
                          <span>Explanation</span>
                        </p>
                        <p className="text-xs sm:text-sm text-slate-700 dark:text-[#F1F5F9] leading-relaxed">
                          {q.explanation}
                        </p>
                      </div>
                    )}
                  </section>
                );
              })}
            </div>
          </div>
        </div>
      );
    }

    // Active Timed Exam View (Answers hidden!)
    const activeQ = quizzes[examIndex];
    const answeredCount = quizzes.filter((q) => Boolean(examAnswers[q.id])).length;
    const isMarked = Boolean(markedReview[activeQ.id]);
    const isLowTime = remainingSeconds <= 60;

    return (
      <div className="min-h-full flex flex-col bg-[#F6F8FC] dark:bg-[#0B1220]">
        <header className="sticky top-0 z-20 bg-[#F6F8FC]/95 dark:bg-[#0B1220]/95 backdrop-blur-md border-b border-slate-200/70 dark:border-[#293950] select-none">
          <div className="max-w-xl mx-auto px-4 h-14 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setExamActive(false)}
              aria-label="Exit mock test"
              className="min-h-[44px] min-w-[44px] -ml-2 rounded-xl flex items-center justify-center text-[#0F2747] dark:text-[#F1F5F9] hover:bg-white/80 dark:hover:bg-[#17243A]"
            >
              <ArrowLeft size={21} strokeWidth={2.2} />
            </button>

            <div
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-mono-code text-sm font-bold tabular-nums border ${
                isLowTime
                  ? 'bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800'
                  : 'bg-white dark:bg-[#17243A] text-[#0F2747] dark:text-[#73A8FF] border-slate-200 dark:border-[#293950]'
              }`}
            >
              <Clock size={15} />
              <span>{formatDurationClock(remainingSeconds)}</span>
            </div>

            <button
              type="button"
              onClick={() => setShowSubmitConfirm(true)}
              className="min-h-[40px] px-3.5 rounded-xl bg-[#0F2747] dark:bg-[#19365F] text-white dark:border dark:border-[#335688] text-xs font-bold inline-flex items-center gap-1.5 shrink-0"
            >
              <Send size={14} />
              <span>Submit Exam</span>
            </button>
          </div>
        </header>

        <div className="flex-1 max-w-xl w-full mx-auto px-4 pt-3 pb-6 space-y-4">
          {showSubmitConfirm && (
            <div className="rounded-2xl p-4 bg-white dark:bg-[#17243A] border border-[#0F2747]/20 dark:border-[#73A8FF]/50 shadow-sm space-y-3">
              <div className="space-y-1">
                <p className="text-sm font-bold text-slate-900 dark:text-[#F1F5F9]">
                  Submit Mock Test?
                </p>
                <p className="text-xs text-slate-600 dark:text-[#A7B4C7] tabular-nums">
                  Answered {answeredCount} of {quizzes.length} questions.
                </p>
              </div>
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowSubmitConfirm(false)}
                  className="min-h-[38px] px-3 rounded-xl bg-slate-100 dark:bg-[#111C2E] text-xs font-semibold text-slate-700 dark:text-[#F1F5F9]"
                >
                  Keep Reviewing
                </button>
                <button
                  type="button"
                  onClick={() => void finalizeMockSubmit()}
                  className="min-h-[38px] px-4 rounded-xl bg-emerald-600 text-white text-xs font-bold"
                >
                  Confirm Submit
                </button>
              </div>
            </div>
          )}

          {/* Question Navigator */}
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-1">
            {quizzes.map((q, idx) => {
              const current = idx === examIndex;
              const answered = Boolean(examAnswers[q.id]);
              const marked = Boolean(markedReview[q.id]);

              let btnClass =
                'bg-white dark:bg-[#17243A] text-slate-600 dark:text-[#A7B4C7] border-slate-200 dark:border-[#293950]';
              if (marked) {
                btnClass =
                  'bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-200 border-amber-400';
              } else if (answered) {
                btnClass =
                  'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-200 border-emerald-400';
              }

              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => setExamIndex(idx)}
                  className={`min-w-[40px] h-[40px] rounded-xl border font-mono-code text-xs font-bold flex items-center justify-center shrink-0 ${btnClass} ${
                    current
                      ? 'ring-2 ring-[#0F2747] dark:ring-[#73A8FF] ring-offset-1 dark:ring-offset-[#0B1220]'
                      : ''
                  }`}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>

          {/* Question Card */}
          <section className="bg-white dark:bg-[#17243A] rounded-3xl p-5 shadow-sm border border-slate-100 dark:border-[#293950] space-y-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-[#0F2747] dark:text-[#73A8FF] tabular-nums">
                Question {examIndex + 1} of {quizzes.length}
              </span>
              <button
                type="button"
                onClick={() =>
                  setMarkedReview((prev) => ({
                    ...prev,
                    [activeQ.id]: !prev[activeQ.id],
                  }))
                }
                className={`min-h-[34px] px-2.5 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 ${
                  isMarked
                    ? 'bg-amber-50 dark:bg-amber-950/60 border-amber-300 text-amber-800 dark:text-amber-200'
                    : 'bg-slate-50 dark:bg-[#111C2E] border-slate-200 dark:border-[#293950] text-slate-600 dark:text-[#A7B4C7]'
                }`}
              >
                <Flag size={12} className={isMarked ? 'fill-current' : ''} />
                <span>{isMarked ? 'Marked' : 'Review'}</span>
              </button>
            </div>

            <h2 className="text-[15.5px] font-semibold text-slate-900 dark:text-[#F1F5F9] leading-relaxed">
              {activeQ.question_text}
            </h2>

            <div className="space-y-2.5">
              {OPTION_KEYS.map((key) => {
                const optionText = getQuizOptionText(activeQ, key);
                const selected = examAnswers[activeQ.id] === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() =>
                      setExamAnswers((prev) => ({
                        ...prev,
                        [activeQ.id]: key,
                      }))
                    }
                    className={`w-full min-h-[48px] text-left rounded-2xl px-3.5 py-3 border transition-all flex items-start gap-3 ${
                      selected
                        ? 'bg-[#EBF1F9] dark:bg-[#19365F]/85 border-[#0F2747] dark:border-[#73A8FF] text-[#0F2747] dark:text-[#F1F5F9] font-semibold'
                        : 'bg-[#F6F8FC] dark:bg-[#111C2E] border-slate-200/80 dark:border-[#293950] text-slate-800 dark:text-[#F1F5F9]'
                    }`}
                  >
                    <span
                      className={`h-7 w-7 rounded-lg font-mono-code text-xs font-bold flex items-center justify-center shrink-0 border ${
                        selected
                          ? 'bg-[#0F2747] dark:bg-[#73A8FF] text-white dark:text-[#0B1220] border-transparent'
                          : 'bg-white dark:bg-[#17243A] text-[#0F2747] dark:text-[#73A8FF] border-slate-200 dark:border-[#293950]'
                      }`}
                    >
                      {key}
                    </span>
                    <span className="text-sm leading-snug pt-0.5">
                      {optionText}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Navigation */}
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              disabled={examIndex === 0}
              onClick={() => setExamIndex((prev) => Math.max(0, prev - 1))}
              className="min-h-[48px] rounded-2xl bg-white dark:bg-[#17243A] border border-slate-200 dark:border-[#293950] text-sm font-semibold text-slate-700 dark:text-[#F1F5F9] flex items-center justify-center gap-2 disabled:opacity-45"
            >
              <ArrowLeft size={16} />
              <span>Previous</span>
            </button>

            {examIndex < quizzes.length - 1 ? (
              <button
                type="button"
                onClick={() =>
                  setExamIndex((prev) => Math.min(quizzes.length - 1, prev + 1))
                }
                className="min-h-[48px] rounded-2xl bg-[#0F2747] dark:bg-[#19365F] text-white text-sm font-semibold flex items-center justify-center gap-2"
              >
                <span>Next</span>
                <ArrowRight size={16} />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setShowSubmitConfirm(true)}
                className="min-h-[48px] rounded-2xl bg-emerald-600 text-white text-sm font-bold flex items-center justify-center gap-2"
              >
                <Send size={16} />
                <span>Submit Exam</span>
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-full bg-[#F6F8FC] dark:bg-[#0B1220]">
      {/* Sticky Top Header */}
      <header className="sticky top-0 z-10 bg-[#F6F8FC]/95 dark:bg-[#0B1220]/95 backdrop-blur-md border-b border-slate-200/70 dark:border-[#293950] select-none">
        <div className="max-w-xl mx-auto px-4 h-14 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={onBack}
              aria-label="Back"
              className="min-h-[44px] min-w-[44px] -ml-2 rounded-xl flex items-center justify-center text-[#0F2747] dark:text-[#F1F5F9] hover:bg-white/80 dark:hover:bg-[#17243A] active:scale-95 transition-all shrink-0"
            >
              <ArrowLeft size={21} strokeWidth={2.2} />
            </button>
            <h1 className="font-display text-lg font-bold text-[#0F2747] dark:text-[#F1F5F9] truncate">
              Practice &amp; Tests
            </h1>
          </div>

          {activeSubject && (
            <span className="font-mono-code text-[11px] font-bold px-2.5 py-1 rounded-full bg-[#EBF1F9] dark:bg-[#17243A] dark:border dark:border-[#293950] text-[#0F2747] dark:text-[#73A8FF] shrink-0">
              {mockAllSubjects && mode === 'mock_test'
                ? 'SEM 1'
                : activeSubject.code}
            </span>
          )}
        </div>
      </header>

      <div className="max-w-xl mx-auto px-4 py-4 pb-8 space-y-4">
        {/* 3 Mode Switcher Tabs */}
        <section className="grid grid-cols-3 gap-2 select-none">
          {PRACTICE_MODES.map((m) => {
            const Icon = m.icon;
            const active = mode === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => {
                  setMode(m.id);
                  setMcqSelected({});
                  setVisibleAnswers({});
                }}
                className={`rounded-2xl p-3 border text-left transition-all active:scale-95 flex flex-col gap-1.5 ${
                  active
                    ? 'bg-[#0F2747] dark:bg-[#19365F] text-white dark:text-[#F1F5F9] border-transparent dark:border-[#3A5A8C] shadow-sm'
                    : 'bg-white dark:bg-[#17243A] text-slate-800 dark:text-[#F1F5F9] border-slate-100 dark:border-[#293950]'
                }`}
              >
                <Icon
                  size={17}
                  className={
                    active
                      ? 'text-blue-200 dark:text-[#73A8FF]'
                      : 'text-[#0F2747] dark:text-[#73A8FF]'
                  }
                />
                <div>
                  <p className="text-xs font-bold leading-tight">{m.label}</p>
                  <p
                    className={`text-[10px] mt-0.5 ${
                      active
                        ? 'text-blue-100/85 dark:text-[#A7B4C7]'
                        : 'text-slate-500 dark:text-[#A7B4C7]'
                    }`}
                  >
                    {m.sublabel}
                  </p>
                </div>
              </button>
            );
          })}
        </section>

        {/* Subject & Unit Filter Card */}
        <section className="bg-white dark:bg-[#17243A] rounded-2xl p-4 border border-slate-100 dark:border-[#293950] shadow-xs space-y-3 select-none">
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
            {orderedSubjects.map((sub) => {
              const active =
                !(mode === 'mock_test' && mockAllSubjects) &&
                sub.id === selectedSubjectId;
              return (
                <button
                  key={sub.id}
                  type="button"
                  onClick={() => {
                    setMockAllSubjects(false);
                    setSelectedSubjectId(sub.id);
                    setSelectedUnitId('');
                    setMcqSelected({});
                    setVisibleAnswers({});
                  }}
                  className={`min-h-[36px] px-3 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 border transition-all ${
                    active
                      ? 'bg-[#0F2747] dark:bg-[#19365F] text-white border-transparent dark:border-[#3A5A8C]'
                      : 'bg-[#F6F8FC] dark:bg-[#111C2E] text-slate-700 dark:text-[#A7B4C7] border-slate-200/70 dark:border-[#293950]'
                  }`}
                >
                  {getSubjectVisual(sub).shortName}
                </button>
              );
            })}
          </div>

          {mode === 'mock_test' ? (
            <div className="flex items-center justify-between gap-2 pt-1">
              <span className="text-xs text-slate-500 dark:text-[#A7B4C7]">
                Scope:
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setMockAllSubjects(false)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold border ${
                    !mockAllSubjects
                      ? 'bg-[#EBF1F9] dark:bg-[#19365F] text-[#0F2747] dark:text-[#73A8FF] border-[#0F2747]/20 dark:border-[#3A5A8C]'
                      : 'bg-slate-50 dark:bg-[#111C2E] text-slate-600 dark:text-[#A7B4C7] border-slate-200/70 dark:border-[#293950]'
                  }`}
                >
                  {activeSubject?.code ?? 'Subject'} All Units
                </button>
                <button
                  type="button"
                  onClick={() => setMockAllSubjects(true)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold border ${
                    mockAllSubjects
                      ? 'bg-[#EBF1F9] dark:bg-[#19365F] text-[#0F2747] dark:text-[#73A8FF] border-[#0F2747]/20 dark:border-[#3A5A8C]'
                      : 'bg-slate-50 dark:bg-[#111C2E] text-slate-600 dark:text-[#A7B4C7] border-slate-200/70 dark:border-[#293950]'
                  }`}
                >
                  All 5 Subjects
                </button>
              </div>
            </div>
          ) : unitsLoading ? (
            <div className="h-10 rounded-xl bg-slate-100 dark:bg-[#111C2E] animate-pulse" />
          ) : (
            <select
              value={selectedUnitId}
              onChange={(e) => {
                setSelectedUnitId(e.target.value);
                setMcqSelected({});
                setVisibleAnswers({});
              }}
              aria-label="Select Unit"
              className="w-full h-11 px-3 rounded-xl bg-[#F6F8FC] dark:bg-[#111C2E] border border-slate-200 dark:border-[#293950] text-sm font-semibold text-slate-900 dark:text-[#F1F5F9]"
            >
              {units.length === 0 ? (
                <option value="">No units in this subject</option>
              ) : (
                units.map((u) => (
                  <option key={u.id} value={u.id}>
                    Unit {u.unit_number}: {u.title}
                  </option>
                ))
              )}
            </select>
          )}
        </section>

        {/* Main Content per Mode */}
        {quizzesLoading ? (
          <LoadingListSkeleton count={3} />
        ) : quizzesError ? (
          <SupabaseErrorCard
            error={quizzesError}
            onRetry={refetch}
            contextLabel="quizzes"
          />
        ) : mode === 'unit_mcq' ? (
          /* MODE 1: UNIT MCQ QUIZ (Instant Right/Wrong + Explanation) */
          quizzes.length === 0 ? (
            <EmptyStateCard
              title="No Unit MCQ questions yet"
              description={`No MCQs have been added for ${
                activeUnit ? `Unit ${activeUnit.unit_number}` : 'this unit'
              } yet.`}
              actionLabel="Try Mock Test"
              onAction={() => setMode('mock_test')}
            />
          ) : (
            <div className="space-y-3.5">
              {/* Live Score Bar */}
              <div className="bg-white dark:bg-[#17243A] rounded-2xl px-4 py-3 border border-slate-100 dark:border-[#293950] flex items-center justify-between gap-2">
                <div className="text-xs font-semibold text-slate-700 dark:text-[#F1F5F9] tabular-nums">
                  Score:{' '}
                  <span className="font-mono-code font-bold text-emerald-700 dark:text-emerald-300">
                    {mcqStats.correct}
                  </span>{' '}
                  / {quizzes.length}{' '}
                  <span className="text-slate-400 dark:text-[#A7B4C7]">
                    ({mcqStats.answered} answered)
                  </span>
                </div>
                {mcqStats.answered > 0 && (
                  <button
                    type="button"
                    onClick={() => setMcqSelected({})}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-100 dark:bg-[#111C2E] text-xs font-semibold text-slate-700 dark:text-[#F1F5F9]"
                  >
                    <RotateCcw size={12} />
                    <span>Reset</span>
                  </button>
                )}
              </div>

              {quizzes.map((q, idx) => {
                const chosen = mcqSelected[q.id];
                const isAnswered = Boolean(chosen);

                return (
                  <section
                    key={q.id}
                    className="bg-white dark:bg-[#17243A] rounded-3xl p-4 sm:p-5 border border-slate-100 dark:border-[#293950] shadow-xs space-y-3.5"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-bold text-[#0F2747] dark:text-[#73A8FF] tabular-nums">
                        Question {idx + 1} of {quizzes.length}
                      </span>
                      {isAnswered && (
                        <span
                          className={`inline-flex items-center gap-1 font-bold ${
                            chosen === q.correct_option
                              ? 'text-emerald-700 dark:text-emerald-300'
                              : 'text-rose-700 dark:text-rose-300'
                          }`}
                        >
                          {chosen === q.correct_option ? (
                            <>
                              <CheckCircle2 size={14} />
                              <span>Right</span>
                            </>
                          ) : (
                            <>
                              <XCircle size={14} />
                              <span>Wrong</span>
                            </>
                          )}
                        </span>
                      )}
                    </div>

                    <h2 className="text-sm sm:text-[15.5px] font-semibold text-slate-900 dark:text-[#F1F5F9] leading-relaxed">
                      {q.question_text}
                    </h2>

                    <div className="space-y-2">
                      {OPTION_KEYS.map((key) => {
                        const text = getQuizOptionText(q, key);
                        const isSelected = chosen === key;
                        const isCorrect = q.correct_option === key;

                        let styleClass =
                          'bg-[#F6F8FC] dark:bg-[#111C2E] border-slate-200/80 dark:border-[#293950] text-slate-800 dark:text-[#F1F5F9] hover:bg-slate-100 dark:hover:bg-[#19365F]/40';

                        if (isAnswered) {
                          if (isCorrect) {
                            styleClass =
                              'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-500 text-emerald-950 dark:text-emerald-100 font-semibold';
                          } else if (isSelected) {
                            styleClass =
                              'bg-rose-50 dark:bg-rose-950/60 border-rose-500 text-rose-950 dark:text-rose-100';
                          } else {
                            styleClass =
                              'bg-[#F6F8FC] dark:bg-[#111C2E] border-slate-200/60 dark:border-[#293950] text-slate-400 dark:text-[#A7B4C7]/60';
                          }
                        }

                        return (
                          <button
                            key={key}
                            type="button"
                            onClick={() =>
                              setMcqSelected((prev) => ({
                                ...prev,
                                [q.id]: key,
                              }))
                            }
                            className={`w-full min-h-[46px] text-left rounded-2xl px-3.5 py-2.5 border transition-all flex items-start gap-3 ${styleClass}`}
                          >
                            <span className="font-mono-code text-xs font-bold mt-0.5 shrink-0">
                              {key}.
                            </span>
                            <span className="text-sm leading-snug break-words flex-1">
                              {text}
                            </span>
                            {isAnswered && isCorrect && (
                              <CheckCircle2
                                size={16}
                                className="text-emerald-600 dark:text-emerald-300 shrink-0 mt-0.5"
                              />
                            )}
                            {isAnswered && isSelected && !isCorrect && (
                              <XCircle
                                size={16}
                                className="text-rose-600 dark:text-rose-300 shrink-0 mt-0.5"
                              />
                            )}
                          </button>
                        );
                      })}
                    </div>

                    {isAnswered && q.explanation && (
                      <div className="rounded-2xl p-3 bg-[#F6F8FC] dark:bg-[#111C2E] border border-slate-200/70 dark:border-[#293950] space-y-1">
                        <p className="text-xs font-bold text-[#0F2747] dark:text-[#73A8FF] flex items-center gap-1.5">
                          <Lightbulb size={13} />
                          <span>Explanation</span>
                        </p>
                        <p className="text-xs sm:text-sm text-slate-700 dark:text-[#F1F5F9] leading-relaxed">
                          {q.explanation}
                        </p>
                      </div>
                    )}
                  </section>
                );
              })}
            </div>
          )
        ) : mode === 'unit_test' ? (
          /* MODE 2: FWU-STYLE UNIT TEST PAPER (Groups A/B/C + Show Model Answer Toggle) */
          quizzes.length === 0 ? (
            <EmptyStateCard
              title="No Unit Test Paper questions yet"
              description={`No subjective exam paper questions have been uploaded for ${
                activeUnit ? `Unit ${activeUnit.unit_number}` : 'this unit'
              } yet.`}
              actionLabel="Switch to MCQ Quiz"
              onAction={() => setMode('unit_mcq')}
            />
          ) : (
            <div className="space-y-4">
              {/* FWU Exam Paper Masthead */}
              <section className="bg-white dark:bg-[#17243A] rounded-3xl p-5 border border-slate-200/80 dark:border-[#293950] shadow-xs space-y-3">
                <div className="text-center space-y-1 border-b border-slate-100 dark:border-[#293950] pb-3">
                  <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#0F2747] dark:text-[#73A8FF]">
                    <GraduationCap size={14} />
                    <span>Far Western University · BCA Sem 1</span>
                  </div>
                  <h2 className="font-display text-base font-bold text-slate-900 dark:text-[#F1F5F9]">
                    {activeSubject?.code} — {activeSubject?.title}
                  </h2>
                  {activeUnit && (
                    <p className="text-xs text-slate-600 dark:text-[#A7B4C7]">
                      Unit {activeUnit.unit_number}: {activeUnit.title}
                    </p>
                  )}
                </div>

                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-slate-600 dark:text-[#A7B4C7] tabular-nums">
                    Full Marks: {testPaperGroups.totalMarks} ·{' '}
                    {quizzes.length} Questions
                  </span>
                  <button
                    type="button"
                    onClick={toggleAllTestAnswers}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#EBF1F9] dark:bg-[#111C2E] border border-transparent dark:border-[#293950] text-xs font-bold text-[#0F2747] dark:text-[#73A8FF]"
                  >
                    {allTestAnswersVisible ? (
                      <>
                        <EyeOff size={13} />
                        <span>Hide All Answers</span>
                      </>
                    ) : (
                      <>
                        <Eye size={13} />
                        <span>Show All Answers</span>
                      </>
                    )}
                  </button>
                </div>
              </section>

              {[
                {
                  title: 'Group A — Very Short Answer Questions',
                  subtitle: '1 Mark Each',
                  items: testPaperGroups.groupA,
                },
                {
                  title: 'Group B — Short Answer Questions',
                  subtitle: '5 Marks Each',
                  items: testPaperGroups.groupB,
                },
                {
                  title: 'Group C — Long Answer Questions',
                  subtitle: '10 Marks Each',
                  items: testPaperGroups.groupC,
                },
              ]
                .filter((grp) => grp.items.length > 0)
                .map((grp) => (
                  <section key={grp.title} className="space-y-2.5">
                    <div className="flex items-center justify-between px-1">
                      <h3 className="text-xs sm:text-sm font-bold text-[#0F2747] dark:text-[#73A8FF]">
                        {grp.title}
                      </h3>
                      <span className="font-mono-code text-[11px] font-semibold text-slate-500 dark:text-[#A7B4C7]">
                        {grp.subtitle}
                      </span>
                    </div>

                    {grp.items.map((q, qIdx) => {
                      const shown = Boolean(visibleAnswers[q.id]);
                      const answerBody =
                        q.model_answer || q.explanation || '';

                      return (
                        <article
                          key={q.id}
                          className="bg-white dark:bg-[#17243A] rounded-2xl p-4 border border-slate-100 dark:border-[#293950] shadow-xs space-y-3"
                        >
                          <div className="flex items-start justify-between gap-3">
                            <p className="text-sm sm:text-[15px] font-semibold text-slate-900 dark:text-[#F1F5F9] leading-relaxed flex-1">
                              <span className="font-mono-code text-xs font-bold text-[#0F2747] dark:text-[#73A8FF] mr-2">
                                {qIdx + 1}.
                              </span>
                              {q.question_text}
                            </p>
                            <span className="font-mono-code text-[11px] font-bold px-2 py-0.5 rounded-md bg-[#F6F8FC] dark:bg-[#111C2E] text-slate-600 dark:text-[#A7B4C7] shrink-0 tabular-nums">
                              [{q.marks} {q.marks === 1 ? 'Mark' : 'Marks'}]
                            </span>
                          </div>

                          {answerBody && (
                            <div className="space-y-2.5">
                              <button
                                type="button"
                                onClick={() =>
                                  setVisibleAnswers((prev) => ({
                                    ...prev,
                                    [q.id]: !prev[q.id],
                                  }))
                                }
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#F6F8FC] dark:bg-[#111C2E] border border-slate-200/80 dark:border-[#293950] text-xs font-bold text-[#0F2747] dark:text-[#73A8FF] hover:bg-slate-100 dark:hover:bg-[#19365F]"
                              >
                                {shown ? (
                                  <>
                                    <EyeOff size={13} />
                                    <span>Hide Model Answer</span>
                                  </>
                                ) : (
                                  <>
                                    <Eye size={13} />
                                    <span>Show Model Answer</span>
                                  </>
                                )}
                              </button>

                              {shown && (
                                <div className="rounded-2xl p-3.5 bg-emerald-50/60 dark:bg-[#111C2E] border border-emerald-200/80 dark:border-[#293950] space-y-1.5">
                                  <p className="text-[11px] font-bold text-emerald-800 dark:text-emerald-300">
                                    Model Answer &amp; Key Points
                                  </p>
                                  <MarkdownRenderer markdown={answerBody} />
                                </div>
                              )}
                            </div>
                          )}
                        </article>
                      );
                    })}
                  </section>
                ))}
            </div>
          )
        ) : quizzes.length === 0 ? (
          /* MODE 3: TIMED MOCK TEST BRIEFING */
          <EmptyStateCard
            title="No Mock Test MCQs available"
            description="Upload Unit MCQ Quiz or Full Mock Test questions in Admin > Manage Quizzes & Tests to start a timed Mock Test."
          />
        ) : (
          <section className="bg-white dark:bg-[#17243A] rounded-3xl p-5 border border-slate-100 dark:border-[#293950] shadow-sm space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#EBF1F9] dark:bg-[#111C2E] text-[11px] font-bold text-[#0F2747] dark:text-[#73A8FF]">
                  <Timer size={12} />
                  <span>Timed Exam Mode</span>
                </span>
                <h2 className="font-display text-lg font-bold text-slate-900 dark:text-[#F1F5F9]">
                  {mockAllSubjects
                    ? 'Full Sem 1 Mock Test'
                    : `${activeSubject?.code ?? ''} Subject Mock Test`}
                </h2>
                <p className="text-xs text-slate-500 dark:text-[#A7B4C7] leading-relaxed">
                  Pulls MCQs across units. Answers and explanations stay hidden
                  until you click Submit Exam.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div className="rounded-2xl p-3 bg-[#F6F8FC] dark:bg-[#111C2E] text-center">
                <p className="font-mono-code text-lg font-bold text-[#0F2747] dark:text-[#73A8FF] tabular-nums">
                  {quizzes.length}
                </p>
                <p className="text-[11px] text-slate-500 dark:text-[#A7B4C7]">
                  MCQs
                </p>
              </div>
              <div className="rounded-2xl p-3 bg-[#F6F8FC] dark:bg-[#111C2E] text-center">
                <p className="font-mono-code text-lg font-bold text-[#0F2747] dark:text-[#73A8FF] tabular-nums">
                  {quizzes.length}
                </p>
                <p className="text-[11px] text-slate-500 dark:text-[#A7B4C7]">
                  Marks
                </p>
              </div>
              <div className="rounded-2xl p-3 bg-[#F6F8FC] dark:bg-[#111C2E] text-center">
                <p className="font-mono-code text-lg font-bold text-[#0F2747] dark:text-[#73A8FF] tabular-nums">
                  {Math.round(mockDurationSeconds / 60)}m
                </p>
                <p className="text-[11px] text-slate-500 dark:text-[#A7B4C7]">
                  Time Limit
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={startMockExam}
              className="w-full min-h-[50px] rounded-2xl bg-[#0F2747] dark:bg-[#19365F] text-white dark:border dark:border-[#335688] text-sm font-bold flex items-center justify-center gap-2 shadow-md shadow-[#0F2747]/15 hover:bg-[#163661] dark:hover:bg-[#22477B] active:scale-[0.98] transition-all"
            >
              <Play size={17} className="fill-current" />
              <span>Start Mock Test</span>
            </button>
          </section>
        )}
      </div>
    </div>
  );
}
