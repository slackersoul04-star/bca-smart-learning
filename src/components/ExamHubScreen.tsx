import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  ClipboardCheck,
  Clock,
  Filter,
  GraduationCap,
  History,
  Layers,
  Play,
  SlidersHorizontal,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import {
  useExamQuestions,
  useTopics,
  useUnits,
} from '../hooks/useAcademicData';
import {
  getSubjectVisual,
  sortSubjectsLogically,
} from '../lib/subjectVisuals';
import type {
  DifficultyFilter,
  ExamMode,
  QuizAttempt,
  Subject,
  SupabaseQueryError,
} from '../types/academic';
import { ExamSessionScreen, formatDurationClock } from './ExamSessionScreen';
import {
  EmptyStateCard,
  LoadingListSkeleton,
  SupabaseErrorCard,
} from './StatusViews';

interface ExamHubScreenProps {
  subjects: Subject[];
  isGuest: boolean;
  attempts: QuizAttempt[];
  attemptsLoading: boolean;
  attemptsError: SupabaseQueryError | null;
  onRefetchAttempts: () => Promise<void>;
  onSaveAttempt: (input: {
    exam_mode: string;
    subject_id: string | null;
    unit_id: string | null;
    score: number;
    total_marks: number;
    time_taken_seconds: number;
  }) => Promise<{ attempt: QuizAttempt; error: string | null }>;
  onBack: () => void;
  onOpenPracticeTests?: () => void;
  onExamActiveChange?: (active: boolean) => void;
  onRecordStudySeconds?: (subjectId: string | null, seconds: number) => void;
}

const EXAM_MODES: {
  id: ExamMode;
  label: string;
  sublabel: string;
  icon: typeof BookOpen;
}[] = [
  {
    id: 'topic',
    label: 'Topic Quiz',
    sublabel: 'Subject → Unit → Topic',
    icon: BookOpen,
  },
  {
    id: 'unit',
    label: 'Unit Test',
    sublabel: 'Subject → Unit',
    icon: Layers,
  },
  {
    id: 'subject',
    label: 'Subject Test',
    sublabel: 'All units in subject',
    icon: GraduationCap,
  },
  {
    id: 'mock',
    label: 'Mock Exam',
    sublabel: 'All Sem 1 subjects',
    icon: ClipboardCheck,
  },
];

const DIFFICULTIES: DifficultyFilter[] = ['All', 'Easy', 'Medium', 'Difficult'];

function getModeDisplayLabel(mode: string): string {
  switch (mode.toLowerCase()) {
    case 'topic':
      return 'Topic Quiz';
    case 'unit':
      return 'Unit Test';
    case 'subject':
      return 'Subject Test';
    case 'mock':
      return 'Mock Exam';
    default:
      return mode;
  }
}

function formatAttemptDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

export function ExamHubScreen({
  subjects,
  isGuest,
  attempts,
  attemptsLoading,
  attemptsError,
  onRefetchAttempts,
  onSaveAttempt,
  onBack,
  onOpenPracticeTests,
  onExamActiveChange,
  onRecordStudySeconds,
}: ExamHubScreenProps) {
  const orderedSubjects = useMemo(
    () => sortSubjectsLogically(subjects),
    [subjects]
  );

  const [mode, setMode] = useState<ExamMode>('mock');
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>(
    orderedSubjects[0]?.id ?? ''
  );
  const [selectedUnitId, setSelectedUnitId] = useState<string>('');
  const [selectedTopicId, setSelectedTopicId] = useState<string>('');
  const [difficulty, setDifficulty] = useState<DifficultyFilter>('All');
  const [activeExam, setActiveExam] = useState(false);

  // Sync default subject when subjects load
  useEffect(() => {
    if (!selectedSubjectId && orderedSubjects.length > 0) {
      setSelectedSubjectId(orderedSubjects[0].id);
    }
  }, [orderedSubjects, selectedSubjectId]);

  const needsSubject = mode !== 'mock';
  const needsUnit = mode === 'unit' || mode === 'topic';
  const needsTopic = mode === 'topic';

  const {
    units,
    loading: unitsLoading,
    error: unitsError,
  } = useUnits(needsSubject ? selectedSubjectId || null : null);

  useEffect(() => {
    if (!needsUnit) {
      setSelectedUnitId('');
      return;
    }
    if (units.length > 0) {
      if (!units.some((u) => u.id === selectedUnitId)) {
        setSelectedUnitId(units[0].id);
      }
    } else {
      setSelectedUnitId('');
    }
  }, [needsUnit, units, selectedUnitId]);

  const {
    topics,
    loading: topicsLoading,
    error: topicsError,
  } = useTopics(needsTopic ? selectedUnitId || null : null);

  useEffect(() => {
    if (!needsTopic) {
      setSelectedTopicId('');
      return;
    }
    if (topics.length > 0) {
      if (!topics.some((t) => t.id === selectedTopicId)) {
        setSelectedTopicId(topics[0].id);
      }
    } else {
      setSelectedTopicId('');
    }
  }, [needsTopic, topics, selectedTopicId]);

  const {
    questions,
    loading: questionsLoading,
    error: questionsError,
    isSelectionComplete,
    refetch: refetchQuestions,
  } = useExamQuestions({
    mode,
    subjectId: needsSubject ? selectedSubjectId || null : null,
    unitId: needsUnit ? selectedUnitId || null : null,
    topicId: needsTopic ? selectedTopicId || null : null,
    difficulty,
  });

  useEffect(() => {
    onExamActiveChange?.(activeExam);
    return () => onExamActiveChange?.(false);
  }, [activeExam, onExamActiveChange]);

  const selectedSubject = orderedSubjects.find(
    (s) => s.id === selectedSubjectId
  );
  const selectedUnit = units.find((u) => u.id === selectedUnitId);
  const selectedTopic = topics.find((t) => t.id === selectedTopicId);

  const subjectMap = useMemo(
    () => new Map(subjects.map((s) => [s.id, s])),
    [subjects]
  );

  const summaryStats = useMemo(() => {
    let totalMarks = 0;
    let mcqCount = 0;
    let subjectiveCount = 0;
    let durationSeconds = 0;

    for (const q of questions) {
      totalMarks += q.marks ?? 1;
      const type = (q.question_type ?? 'MCQ').toLowerCase();
      if (type === 'mcq') {
        mcqCount += 1;
        durationSeconds += 60;
      } else if (type === 'short answer' || type === 'numerical') {
        subjectiveCount += 1;
        durationSeconds += 180;
      } else {
        subjectiveCount += 1;
        durationSeconds += 300;
      }
    }

    const minutes = Math.max(2, Math.ceil(durationSeconds / 60));
    return { totalMarks, mcqCount, subjectiveCount, minutes };
  }, [questions]);

  const examSubtitle = useMemo(() => {
    if (mode === 'mock') {
      return `All ${orderedSubjects.length || ''} Sem 1 Subjects`.replace(
        '  ',
        ' '
      );
    }
    if (mode === 'subject') {
      return selectedSubject ? selectedSubject.code : 'Subject';
    }
    if (mode === 'unit') {
      return `${selectedSubject?.code ?? ''} · Unit ${selectedUnit?.unit_number ?? ''}`;
    }
    return `${selectedSubject?.code ?? ''} · ${selectedTopic?.title ?? 'Topic'}`;
  }, [mode, orderedSubjects.length, selectedSubject, selectedTopic, selectedUnit]);

  if (activeExam && questions.length > 0) {
    return (
      <ExamSessionScreen
        examTitle={getModeDisplayLabel(mode)}
        examSubtitle={examSubtitle}
        examMode={mode}
        subjectId={needsSubject ? selectedSubjectId || null : null}
        unitId={needsUnit ? selectedUnitId || null : null}
        questions={questions}
        subjects={subjects}
        isGuest={isGuest}
        onSaveAttempt={onSaveAttempt}
        onRecordStudySeconds={onRecordStudySeconds}
        onExit={() => {
          setActiveExam(false);
          void onRefetchAttempts();
        }}
      />
    );
  }

  return (
    <div className="min-h-full bg-[#F6F8FC] dark:bg-[#0B1220] select-none">
      {/* Sticky Top Header */}
      <header className="sticky top-0 z-10 bg-[#F6F8FC]/90 dark:bg-[#0B1220]/90 backdrop-blur-md">
        <div className="max-w-xl mx-auto px-4 h-14 flex items-center gap-2.5">
          <button
            type="button"
            onClick={onBack}
            aria-label="Back to Home"
            className="min-h-[44px] min-w-[44px] -ml-2 rounded-xl flex items-center justify-center text-[#0F2747] dark:text-[#F1F5F9] hover:bg-white/80 dark:hover:bg-[#17243A] active:scale-95 transition-all shrink-0"
          >
            <ArrowLeft size={21} strokeWidth={2.2} />
          </button>
          <h1 className="font-display text-lg font-bold text-[#0F2747] dark:text-[#F1F5F9] tracking-tight">
            Examination Hub
          </h1>
        </div>
      </header>

      <div className="max-w-xl mx-auto px-4 pt-1 pb-8 space-y-4">
        {onOpenPracticeTests && (
          <button
            type="button"
            onClick={onOpenPracticeTests}
            className="w-full text-left rounded-2xl p-4 bg-gradient-to-r from-[#0F2747] to-[#19365F] dark:from-[#19365F] dark:to-[#111C2E] border border-transparent dark:border-[#335688] text-white shadow-sm flex items-center justify-between gap-3 active:scale-[0.98] transition-all"
          >
            <div className="flex items-center gap-3 min-w-0">
              <span className="h-10 w-10 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
                <ClipboardCheck size={19} className="text-emerald-300" />
              </span>
              <div className="min-w-0">
                <p className="text-sm font-bold truncate">
                  Practice &amp; Tests
                </p>
                <p className="text-xs text-blue-100/85 truncate">
                  Unit MCQ Quizzes, FWU Test Papers &amp; Timed Mock Tests
                </p>
              </div>
            </div>
            <ChevronRight size={18} className="text-blue-100 shrink-0" />
          </button>
        )}

        {/* 1. 4 Clear Exam Modes */}
        <section aria-label="Exam modes" className="grid grid-cols-2 gap-2.5">
          {EXAM_MODES.map((item) => {
            const Icon = item.icon;
            const active = mode === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setMode(item.id)}
                aria-pressed={active}
                className={`text-left rounded-2xl p-3.5 border transition-all duration-150 active:scale-[0.98] flex items-start gap-3 ${
                  active
                    ? 'bg-[#0F2747] dark:bg-[#19365F] text-white dark:text-[#F1F5F9] border-transparent dark:border-[#73A8FF]/50 shadow-sm'
                    : 'bg-white dark:bg-[#17243A] text-slate-900 dark:text-[#F1F5F9] border-slate-100 dark:border-[#293950] shadow-xs hover:border-slate-200 dark:hover:border-[#73A8FF]/40'
                }`}
              >
                <span
                  className={`h-9 w-9 rounded-xl flex items-center justify-center shrink-0 ${
                    active
                      ? 'bg-white/15 text-white dark:text-[#73A8FF]'
                      : 'bg-[#EBF1F9] dark:bg-[#111C2E] text-[#0F2747] dark:text-[#73A8FF]'
                  }`}
                >
                  <Icon size={18} />
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-bold leading-tight whitespace-nowrap truncate">
                    {item.label}
                  </p>
                  <p
                    className={`text-[11px] mt-0.5 truncate ${
                      active
                        ? 'text-blue-100/90 dark:text-[#A7B4C7]'
                        : 'text-slate-500 dark:text-[#A7B4C7]'
                    }`}
                  >
                    {item.sublabel}
                  </p>
                </div>
              </button>
            );
          })}
        </section>

        {/* 2. Scope Pickers + Difficulty Filter */}
        <section className="bg-white dark:bg-[#17243A] rounded-3xl p-4 sm:p-5 shadow-sm border border-slate-100 dark:border-[#293950] space-y-4">
          {mode === 'mock' ? (
            <div className="rounded-2xl p-3.5 bg-[#F6F8FC] dark:bg-[#111C2E] border border-transparent dark:border-[#293950] space-y-1">
              <p className="text-xs font-bold text-[#0F2747] dark:text-[#73A8FF]">
                Full Semester 1 Mock Exam
              </p>
              <p className="text-xs text-slate-600 dark:text-[#A7B4C7] leading-relaxed">
                Covers mixed MCQs, Numericals, Short/Long Answers, and
                Practical problems across all 5 subjects (BCAN111 – BCAC115).
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {/* Subject Picker */}
              <div className="space-y-1.5">
                <label
                  htmlFor="exam-subject"
                  className="text-xs font-bold text-slate-600 dark:text-[#A7B4C7] flex items-center gap-1.5"
                >
                  <SlidersHorizontal size={13} />
                  <span>Select Subject</span>
                </label>
                <div className="grid grid-cols-5 gap-1.5">
                  {orderedSubjects.map((sub) => {
                    const active = sub.id === selectedSubjectId;
                    const visual = getSubjectVisual(sub);
                    return (
                      <button
                        key={sub.id}
                        type="button"
                        onClick={() => setSelectedSubjectId(sub.id)}
                        className={`min-h-[48px] rounded-xl px-1 py-2 border text-center transition-all active:scale-95 ${
                          active
                            ? 'bg-[#0F2747] dark:bg-[#19365F] text-white dark:text-[#F1F5F9] border-transparent dark:border-[#73A8FF]/50 shadow-xs'
                            : 'bg-[#F6F8FC] dark:bg-[#111C2E] text-slate-700 dark:text-[#F1F5F9] border-slate-200/70 dark:border-[#293950]'
                        }`}
                      >
                        <p className="text-[11px] font-bold truncate">
                          {visual.shortName}
                        </p>
                        <p
                          className={`font-mono-code text-[9.5px] truncate ${
                            active
                              ? 'text-blue-100 dark:text-[#73A8FF]'
                              : 'text-slate-500 dark:text-[#A7B4C7]'
                          }`}
                        >
                          {sub.code}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Unit Picker */}
              {needsUnit && (
                <div className="space-y-1.5">
                  <label
                    htmlFor="exam-unit"
                    className="text-xs font-bold text-slate-600 dark:text-[#A7B4C7]"
                  >
                    Select Unit
                  </label>
                  {unitsLoading ? (
                    <div className="h-11 rounded-xl bg-slate-100 dark:bg-[#111C2E] animate-pulse" />
                  ) : unitsError ? (
                    <p className="text-xs text-rose-600 dark:text-rose-400">
                      {unitsError.message}
                    </p>
                  ) : units.length === 0 ? (
                    <p className="text-xs text-slate-500 dark:text-[#A7B4C7]">
                      No units published for this subject yet.
                    </p>
                  ) : (
                    <select
                      id="exam-unit"
                      value={selectedUnitId}
                      onChange={(e) => setSelectedUnitId(e.target.value)}
                      className="w-full min-h-[44px] px-3 rounded-xl bg-[#F6F8FC] dark:bg-[#111C2E] border border-slate-200 dark:border-[#293950] text-sm font-semibold text-slate-900 dark:text-[#F1F5F9] focus:outline-none focus:ring-2 focus:ring-[#0F2747] dark:focus:ring-[#73A8FF]"
                    >
                      {units.map((u) => (
                        <option key={u.id} value={u.id}>
                          Unit {u.unit_number}: {u.title}
                        </option>
                      ))}
                    </select>
                  )}
                </div>
              )}

              {/* Topic Picker */}
              {needsTopic && (
                <div className="space-y-1.5">
                  <label
                    htmlFor="exam-topic"
                    className="text-xs font-bold text-slate-600 dark:text-[#A7B4C7]"
                  >
                    Select Topic
                  </label>
                  {topicsLoading ? (
                    <div className="h-11 rounded-xl bg-slate-100 dark:bg-[#111C2E] animate-pulse" />
                  ) : topicsError ? (
                    <p className="text-xs text-rose-600 dark:text-rose-400">
                      {topicsError.message}
                    </p>
                  ) : topics.length === 0 ? (
                    <p className="text-xs text-slate-500 dark:text-[#A7B4C7]">
                      No topics added in this unit yet. Try Unit Test or Subject
                      Test instead.
                    </p>
                  ) : (
                    <select
                      id="exam-topic"
                      value={selectedTopicId}
                      onChange={(e) => setSelectedTopicId(e.target.value)}
                      className="w-full min-h-[44px] px-3 rounded-xl bg-[#F6F8FC] dark:bg-[#111C2E] border border-slate-200 dark:border-[#293950] text-sm font-semibold text-slate-900 dark:text-[#F1F5F9] focus:outline-none focus:ring-2 focus:ring-[#0F2747] dark:focus:ring-[#73A8FF]"
                    >
                      {topics.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.order_index}. {t.title}
                        </option>
                      ))}
                    </select>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Difficulty Filter */}
          <div className="space-y-1.5">
            <span className="text-xs font-bold text-slate-600 dark:text-[#A7B4C7] flex items-center gap-1.5">
              <Filter size={13} />
              <span>Difficulty Filter</span>
            </span>
            <div
              role="group"
              aria-label="Difficulty filter"
              className="grid grid-cols-4 gap-1 p-1 rounded-xl bg-[#F6F8FC] dark:bg-[#111C2E] border border-transparent dark:border-[#293950]"
            >
              {DIFFICULTIES.map((diff) => {
                const active = difficulty === diff;
                return (
                  <button
                    key={diff}
                    type="button"
                    onClick={() => setDifficulty(diff)}
                    aria-pressed={active}
                    className={`min-h-[38px] px-2 rounded-lg text-xs font-semibold transition-all whitespace-nowrap ${
                      active
                        ? 'bg-white dark:bg-[#19365F] text-[#0F2747] dark:text-[#F1F5F9] shadow-xs'
                        : 'text-slate-600 dark:text-[#A7B4C7] hover:text-slate-900 dark:hover:text-[#F1F5F9]'
                    }`}
                  >
                    {diff}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Matching Question Count & Start Exam */}
          {questionsError ? (
            <SupabaseErrorCard
              error={questionsError}
              onRetry={refetchQuestions}
              contextLabel="exam questions"
            />
          ) : (
            <div className="pt-1 space-y-3">
              <div className="rounded-2xl p-3.5 bg-[#F6F8FC] dark:bg-[#111C2E] border border-transparent dark:border-[#293950] flex items-center justify-between gap-3">
                <div className="min-w-0 space-y-0.5">
                  <p className="text-sm font-bold text-[#0F2747] dark:text-[#F1F5F9] tabular-nums">
                    {questionsLoading
                      ? 'Checking question bank...'
                      : !isSelectionComplete
                        ? 'Select a unit/topic above'
                        : `${questions.length} ${
                            questions.length === 1 ? 'Question' : 'Questions'
                          } Match`}
                  </p>
                  {!questionsLoading && questions.length > 0 && (
                    <p className="text-xs text-slate-500 dark:text-[#A7B4C7] tabular-nums">
                      {summaryStats.mcqCount} MCQ
                      {summaryStats.subjectiveCount > 0
                        ? ` · ${summaryStats.subjectiveCount} Subjective/Practical`
                        : ''}{' '}
                      · {summaryStats.totalMarks} Marks · ~{summaryStats.minutes}{' '}
                      Min
                    </p>
                  )}
                </div>

                <span className="h-10 w-10 rounded-xl bg-white dark:bg-[#17243A] text-[#0F2747] dark:text-[#73A8FF] border border-slate-200/70 dark:border-[#293950] flex items-center justify-center shrink-0">
                  <Clock size={18} />
                </span>
              </div>

              {!questionsLoading &&
                isSelectionComplete &&
                questions.length === 0 && (
                  <p className="text-xs text-slate-500 dark:text-[#A7B4C7] text-center">
                    No questions match this filter yet. Try setting Difficulty
                    to All or switch to Subject Test / Mock Exam.
                  </p>
                )}

              <button
                type="button"
                disabled={questionsLoading || questions.length === 0}
                onClick={() => setActiveExam(true)}
                className="w-full min-h-[50px] rounded-2xl bg-[#0F2747] dark:bg-[#19365F] text-white dark:text-[#F1F5F9] dark:border dark:border-[#335688] text-sm font-bold flex items-center justify-center gap-2 shadow-md shadow-[#0F2747]/15 hover:bg-[#163661] dark:hover:bg-[#22477B] active:scale-[0.98] transition-all disabled:opacity-45 disabled:active:scale-100"
              >
                <Play size={17} className="fill-current" />
                <span>Start {getModeDisplayLabel(mode)}</span>
              </button>
            </div>
          )}
        </section>

        {/* 3. Recent Exam History */}
        <section aria-label="Recent exam history" className="space-y-3">
          <div className="flex items-center justify-between px-1">
            <div className="flex items-center gap-2 text-sm font-bold text-[#0F2747] dark:text-[#F1F5F9]">
              <History size={16} className="dark:text-[#73A8FF]" />
              <h2>Recent Exam History</h2>
            </div>
            {attempts.length > 0 && (
              <span className="text-xs font-medium text-slate-500 dark:text-[#A7B4C7] tabular-nums">
                {attempts.length} {attempts.length === 1 ? 'attempt' : 'attempts'}
              </span>
            )}
          </div>

          {attemptsLoading ? (
            <LoadingListSkeleton count={2} />
          ) : attemptsError && attempts.length === 0 ? (
            <SupabaseErrorCard
              error={attemptsError}
              onRetry={onRefetchAttempts}
              contextLabel="exam history"
            />
          ) : attempts.length === 0 ? (
            <EmptyStateCard
              title="No exams completed yet"
              description="Complete a Topic Quiz, Unit Test, Subject Test, or Mock Exam above to track your scores and time here."
            />
          ) : (
            <div className="space-y-2.5">
              {attempts.slice(0, 20).map((attempt) => {
                const sub = attempt.subject_id
                  ? subjectMap.get(attempt.subject_id)
                  : undefined;
                const pct =
                  attempt.total_marks > 0
                    ? Math.round((attempt.score / attempt.total_marks) * 100)
                    : 0;

                return (
                  <div
                    key={attempt.id}
                    className="bg-white dark:bg-[#17243A] rounded-2xl p-4 shadow-sm border border-slate-100 dark:border-[#293950] flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="h-10 w-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 flex items-center justify-center shrink-0">
                        <CheckCircle2 size={18} />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-slate-900 dark:text-[#F1F5F9] truncate">
                          {getModeDisplayLabel(attempt.exam_mode)}
                          {sub ? ` · ${sub.code}` : ''}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-[#A7B4C7] tabular-nums">
                          {formatAttemptDate(attempt.created_at)} ·{' '}
                          {formatDurationClock(attempt.time_taken_seconds)}
                        </p>
                      </div>
                    </div>

                    <div className="text-right shrink-0 tabular-nums">
                      <p className="font-mono-code text-sm font-bold text-[#0F2747] dark:text-[#73A8FF]">
                        {attempt.score}/{attempt.total_marks}
                      </p>
                      <p className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                        {pct}%
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
