import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  FileText,
  Flag,
  Lightbulb,
  RotateCcw,
  Send,
  Trophy,
  XCircle,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type {
  ExamMode,
  QuestionOptionKey,
  Subject,
  TopicQuestion,
} from '../types/academic';

interface ExamSessionScreenProps {
  examTitle: string;
  examSubtitle: string;
  examMode: ExamMode;
  subjectId: string | null;
  unitId: string | null;
  questions: TopicQuestion[];
  subjects: Subject[];
  isGuest: boolean;
  onSaveAttempt: (input: {
    exam_mode: string;
    subject_id: string | null;
    unit_id: string | null;
    score: number;
    total_marks: number;
    time_taken_seconds: number;
  }) => Promise<{ error: string | null }>;
  onRecordStudySeconds?: (subjectId: string | null, seconds: number) => void;
  onExit: () => void;
}

const OPTION_KEYS: QuestionOptionKey[] = ['A', 'B', 'C', 'D'];

function isMcqQuestion(question: TopicQuestion): boolean {
  if (question.question_type && question.question_type.toUpperCase() !== 'MCQ') {
    return false;
  }
  return Boolean(question.correct_option && question.option_a);
}

function getOptionText(
  question: TopicQuestion,
  key: QuestionOptionKey
): string {
  switch (key) {
    case 'A':
      return question.option_a ?? '';
    case 'B':
      return question.option_b ?? '';
    case 'C':
      return question.option_c ?? '';
    case 'D':
      return question.option_d ?? '';
  }
}

function computeDurationSeconds(questions: TopicQuestion[]): number {
  let seconds = 0;
  for (const q of questions) {
    const type = (q.question_type ?? 'MCQ').toLowerCase();
    if (type === 'mcq') {
      seconds += 60;
    } else if (type === 'short answer' || type === 'numerical') {
      seconds += 180;
    } else {
      seconds += 300;
    }
  }
  return Math.max(120, seconds);
}

export function formatDurationClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function ExamSessionScreen({
  examTitle,
  examSubtitle,
  examMode,
  subjectId,
  unitId,
  questions,
  subjects,
  isGuest,
  onSaveAttempt,
  onRecordStudySeconds,
  onExit,
}: ExamSessionScreenProps) {
  const totalDurationSeconds = useMemo(
    () => computeDurationSeconds(questions),
    [questions]
  );

  const [currentIndex, setCurrentIndex] = useState(0);
  const [mcqAnswers, setMcqAnswers] = useState<Record<string, QuestionOptionKey>>(
    {}
  );
  const [textAnswers, setTextAnswers] = useState<Record<string, string>>({});
  const [markedForReview, setMarkedForReview] = useState<Record<string, boolean>>(
    {}
  );
  const [remainingSeconds, setRemainingSeconds] = useState(totalDurationSeconds);
  const [submitted, setSubmitted] = useState(false);
  const [timeTakenSeconds, setTimeTakenSeconds] = useState(0);
  const [showSubmitConfirm, setShowSubmitConfirm] = useState(false);
  const [showExitConfirm, setShowExitConfirm] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  const submittedRef = useRef(false);
  const remainingRef = useRef(totalDurationSeconds);
  remainingRef.current = remainingSeconds;

  const subjectMap = useMemo(
    () => new Map(subjects.map((s) => [s.id, s])),
    [subjects]
  );

  const isQuestionAnswered = useCallback(
    (q: TopicQuestion) => {
      if (isMcqQuestion(q)) {
        return Boolean(mcqAnswers[q.id]);
      }
      return Boolean(textAnswers[q.id]?.trim());
    },
    [mcqAnswers, textAnswers]
  );

  const finalizeSubmit = useCallback(async () => {
    if (submittedRef.current) return;
    submittedRef.current = true;

    const elapsed = Math.max(1, totalDurationSeconds - remainingRef.current);
    setTimeTakenSeconds(elapsed);
    setSubmitted(true);
    setShowSubmitConfirm(false);
    setShowExitConfirm(false);

    let mcqEarned = 0;
    let totalMarks = 0;
    for (const q of questions) {
      const marks = q.marks ?? 1;
      totalMarks += marks;
      if (isMcqQuestion(q)) {
        const chosen = mcqAnswers[q.id];
        if (
          chosen &&
          q.correct_option &&
          chosen.toUpperCase() === q.correct_option.toUpperCase()
        ) {
          mcqEarned += marks;
        }
      }
    }

    const res = await onSaveAttempt({
      exam_mode: examMode,
      subject_id: subjectId,
      unit_id: unitId,
      score: mcqEarned,
      total_marks: totalMarks,
      time_taken_seconds: elapsed,
    });

    if (res.error) {
      setSaveError(res.error);
    } else {
      setSaveMessage(
        isGuest
          ? 'Attempt saved locally in Guest Preview.'
          : 'Attempt saved to your Exam History.'
      );
    }
  }, [
    examMode,
    isGuest,
    mcqAnswers,
    onSaveAttempt,
    questions,
    subjectId,
    totalDurationSeconds,
    unitId,
  ]);

  // Countdown timer
  useEffect(() => {
    if (submitted) return;
    const timer = window.setInterval(() => {
      setRemainingSeconds((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          void finalizeSubmit();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [submitted, finalizeSubmit]);

  const recordStudyRef = useRef(onRecordStudySeconds);
  recordStudyRef.current = onRecordStudySeconds;
  const currentSubjectIdRef = useRef<string | null>(subjectId);
  currentSubjectIdRef.current =
    questions[currentIndex]?.subject_id ?? subjectId;

  useEffect(() => {
    if (submitted || !recordStudyRef.current) return;
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        recordStudyRef.current?.(currentSubjectIdRef.current, 15);
      }
    }, 15000);
    return () => window.clearInterval(timer);
  }, [submitted]);

  const handleRetake = () => {
    submittedRef.current = false;
    setMcqAnswers({});
    setTextAnswers({});
    setMarkedForReview({});
    setCurrentIndex(0);
    setRemainingSeconds(totalDurationSeconds);
    setSubmitted(false);
    setTimeTakenSeconds(0);
    setShowSubmitConfirm(false);
    setShowExitConfirm(false);
    setSaveMessage(null);
    setSaveError(null);
  };

  const answeredCount = questions.filter((q) => isQuestionAnswered(q)).length;
  const reviewCount = questions.filter((q) => markedForReview[q.id]).length;
  const unansweredCount = questions.length - answeredCount;

  // Results calculations
  const resultsSummary = useMemo(() => {
    let mcqEarned = 0;
    let mcqTotalMarks = 0;
    let mcqCorrectCount = 0;
    let mcqCount = 0;
    let subjectiveMarks = 0;
    let subjectiveCount = 0;
    let totalMarks = 0;

    for (const q of questions) {
      const marks = q.marks ?? 1;
      totalMarks += marks;
      if (isMcqQuestion(q)) {
        mcqCount += 1;
        mcqTotalMarks += marks;
        const chosen = mcqAnswers[q.id];
        if (
          chosen &&
          q.correct_option &&
          chosen.toUpperCase() === q.correct_option.toUpperCase()
        ) {
          mcqEarned += marks;
          mcqCorrectCount += 1;
        }
      } else {
        subjectiveCount += 1;
        subjectiveMarks += marks;
      }
    }

    const gradingDenominator = mcqTotalMarks > 0 ? mcqTotalMarks : totalMarks;
    const percentage =
      gradingDenominator > 0
        ? Math.round((mcqEarned / gradingDenominator) * 100)
        : 0;

    return {
      mcqEarned,
      mcqTotalMarks,
      mcqCorrectCount,
      mcqCount,
      subjectiveMarks,
      subjectiveCount,
      totalMarks,
      percentage,
    };
  }, [mcqAnswers, questions]);

  if (submitted) {
    return (
      <div className="min-h-full bg-[#F6F8FC] dark:bg-[#0B1220]">
        <header className="sticky top-0 z-20 bg-[#F6F8FC]/95 dark:bg-[#0B1220]/95 backdrop-blur-md border-b border-slate-200/70 dark:border-[#293950] select-none">
          <div className="max-w-xl mx-auto px-4 h-14 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <button
                type="button"
                onClick={onExit}
                aria-label="Back to Examination Hub"
                className="min-h-[44px] min-w-[44px] -ml-2 rounded-xl flex items-center justify-center text-[#0F2747] dark:text-[#F1F5F9] hover:bg-white/80 dark:hover:bg-[#17243A] active:scale-95 transition-all shrink-0"
              >
                <ArrowLeft size={21} strokeWidth={2.2} />
              </button>
              <h1 className="font-display text-base sm:text-lg font-bold text-[#0F2747] dark:text-[#F1F5F9] truncate">
                Exam Results
              </h1>
            </div>

            <button
              type="button"
              onClick={handleRetake}
              className="inline-flex items-center gap-1.5 min-h-[38px] px-3 rounded-xl bg-white dark:bg-[#17243A] border border-slate-200 dark:border-[#293950] text-xs font-semibold text-[#0F2747] dark:text-[#73A8FF] hover:dark:bg-[#111C2E] active:scale-95 transition-all shrink-0"
            >
              <RotateCcw size={14} />
              <span>Retake</span>
            </button>
          </div>
        </header>

        <div className="max-w-xl mx-auto px-4 pt-3 pb-8 space-y-4">
          {/* Score Summary Banner */}
          <section className="rounded-3xl p-5 bg-gradient-to-br from-[#0F2747] via-[#1E3A8A] to-[#312E81] dark:from-[#19365F] dark:via-[#17243A] dark:to-[#111C2E] dark:border dark:border-[#293950] text-white dark:text-[#F1F5F9] shadow-md space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1 min-w-0">
                <p className="text-xs font-semibold text-blue-100/90 dark:text-[#73A8FF]">
                  {examTitle} · {examSubtitle}
                </p>
                <h2 className="font-display text-2xl font-bold tracking-tight tabular-nums">
                  {resultsSummary.mcqCount > 0
                    ? `${resultsSummary.mcqEarned} / ${resultsSummary.totalMarks} Marks`
                    : `${resultsSummary.totalMarks} Practice Marks`}
                </h2>
                {resultsSummary.subjectiveCount > 0 && (
                  <p className="text-xs text-blue-100/90 dark:text-[#A7B4C7] tabular-nums">
                    Auto-graded MCQs: {resultsSummary.mcqEarned}/
                    {resultsSummary.mcqTotalMarks} · Self-review:{' '}
                    {resultsSummary.subjectiveMarks} marks
                  </p>
                )}
              </div>

              <div className="h-12 w-12 rounded-2xl bg-white/15 dark:bg-[#111C2E]/80 flex items-center justify-center shrink-0">
                <Trophy size={24} className="text-amber-300" />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div className="rounded-2xl bg-white/12 dark:bg-[#111C2E]/75 dark:border dark:border-[#293950] p-3 text-center">
                <p className="font-mono-code text-lg font-bold tabular-nums">
                  {resultsSummary.percentage}%
                </p>
                <p className="text-[11px] text-blue-100/85 dark:text-[#A7B4C7]">
                  {resultsSummary.subjectiveCount > 0 ? 'MCQ Score' : 'Percentage'}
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
                  {resultsSummary.mcqCorrectCount}/{resultsSummary.mcqCount}
                </p>
                <p className="text-[11px] text-blue-100/85 dark:text-[#A7B4C7]">
                  MCQs Correct
                </p>
              </div>
            </div>

            {saveMessage && (
              <p className="text-xs text-emerald-200 flex items-center gap-1.5">
                <CheckCircle2 size={14} />
                <span>{saveMessage}</span>
              </p>
            )}
            {saveError && (
              <p className="text-xs text-amber-200 flex items-center gap-1.5">
                <AlertTriangle size={14} />
                <span>Saved locally (sync note: {saveError})</span>
              </p>
            )}
          </section>

          {/* Question-by-Question Review */}
          <div className="space-y-3">
            <h3 className="font-display text-sm font-bold text-[#0F2747] dark:text-[#F1F5F9] px-1">
              Question-by-Question Review
            </h3>

            {questions.map((question, idx) => {
              const isMcq = isMcqQuestion(question);
              const qSubject = subjectMap.get(question.subject_id);
              const chosenOption = mcqAnswers[question.id];
              const normalizedCorrect = question.correct_option
                ? (question.correct_option.toUpperCase() as QuestionOptionKey)
                : null;
              const isMcqCorrect =
                isMcq &&
                Boolean(
                  chosenOption &&
                    normalizedCorrect &&
                    chosenOption === normalizedCorrect
                );

              return (
                <section
                  key={question.id}
                  className="bg-white dark:bg-[#17243A] rounded-3xl p-5 shadow-sm border border-slate-100 dark:border-[#293950] space-y-4"
                >
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-[#A7B4C7] tabular-nums">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="font-bold text-[#0F2747] dark:text-[#73A8FF]">
                        Q{idx + 1}
                      </span>
                      {qSubject && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono-code">{qSubject.code}</span>
                        </>
                      )}
                      <span aria-hidden="true">·</span>
                      <span>{question.question_type || 'MCQ'}</span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {question.marks ?? 1}{' '}
                        {(question.marks ?? 1) === 1 ? 'Mark' : 'Marks'}
                      </span>
                    </div>

                    {isMcq ? (
                      isMcqCorrect ? (
                        <span className="inline-flex items-center gap-1 font-bold text-emerald-700 dark:text-emerald-300 shrink-0">
                          <CheckCircle2 size={14} />
                          <span>Correct</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 font-bold text-rose-700 dark:text-rose-300 shrink-0">
                          <XCircle size={14} />
                          <span>{chosenOption ? 'Incorrect' : 'Skipped'}</span>
                        </span>
                      )
                    ) : (
                      <span className="inline-flex items-center gap-1 font-semibold text-blue-700 dark:text-[#73A8FF] shrink-0">
                        <FileText size={14} />
                        <span>Self-Review</span>
                      </span>
                    )}
                  </div>

                  <p className="text-[15px] font-semibold text-slate-900 dark:text-[#F1F5F9] leading-relaxed select-text">
                    {question.question_text}
                  </p>

                  {isMcq && normalizedCorrect ? (
                    <div className="space-y-2">
                      {OPTION_KEYS.map((key) => {
                        const text = getOptionText(question, key);
                        const isSelected = chosenOption === key;
                        const isRight = normalizedCorrect === key;

                        let rowClass =
                          'bg-[#F6F8FC] dark:bg-[#111C2E] border-slate-200/70 dark:border-[#293950] text-slate-600 dark:text-[#A7B4C7]';
                        if (isRight) {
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
                            {isRight && (
                              <span className="text-[11px] font-bold text-emerald-700 dark:text-emerald-300 shrink-0">
                                Correct Answer
                              </span>
                            )}
                            {isSelected && !isRight && (
                              <span className="text-[11px] font-bold text-rose-700 dark:text-rose-300 shrink-0">
                                Your Choice
                              </span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <div className="rounded-2xl p-3.5 bg-[#F6F8FC] dark:bg-[#111C2E] border border-slate-200/70 dark:border-[#293950] space-y-1">
                        <p className="text-xs font-bold text-slate-500 dark:text-[#A7B4C7]">
                          Your Practice Response
                        </p>
                        <p className="text-sm text-slate-800 dark:text-[#F1F5F9] whitespace-pre-wrap select-text">
                          {textAnswers[question.id]?.trim() ||
                            'No response written during the exam.'}
                        </p>
                      </div>

                      {question.model_answer && (
                        <div className="rounded-2xl p-4 bg-emerald-50/70 dark:bg-emerald-950/35 border border-emerald-200 dark:border-emerald-900 space-y-1.5">
                          <p className="text-xs font-bold text-emerald-800 dark:text-emerald-300 flex items-center gap-1.5">
                            <CheckCircle2 size={14} />
                            <span>Model Answer</span>
                          </p>
                          <p
                            className={`text-sm text-emerald-950 dark:text-emerald-100 whitespace-pre-wrap leading-relaxed select-text ${
                              question.question_type?.toLowerCase() ===
                              'practical'
                                ? 'font-mono-code text-[13px]'
                                : ''
                            }`}
                          >
                            {question.model_answer}
                          </p>
                        </div>
                      )}
                    </div>
                  )}

                  {question.explanation && (
                    <div className="rounded-2xl p-3.5 bg-[#F6F8FC] dark:bg-[#111C2E] border border-slate-200/70 dark:border-[#293950] space-y-1">
                      <p className="text-xs font-bold text-[#0F2747] dark:text-[#73A8FF] flex items-center gap-1.5">
                        <Lightbulb size={14} />
                        <span>
                          {isMcq ? 'Explanation' : 'Marking Rubric & Notes'}
                        </span>
                      </p>
                      <p className="text-xs sm:text-sm text-slate-700 dark:text-[#F1F5F9] leading-relaxed select-text">
                        {question.explanation}
                      </p>
                    </div>
                  )}
                </section>
              );
            })}
          </div>

          <button
            type="button"
            onClick={onExit}
            className="w-full min-h-[48px] rounded-2xl bg-[#0F2747] dark:bg-[#19365F] text-white dark:text-[#F1F5F9] dark:border dark:border-[#335688] text-sm font-semibold hover:bg-[#163661] dark:hover:bg-[#22477B] active:scale-[0.98] transition-all"
          >
            Back to Examination Hub
          </button>
        </div>
      </div>
    );
  }

  const activeQuestion = questions[currentIndex];
  const isActiveMcq = isMcqQuestion(activeQuestion);
  const isActiveMarked = Boolean(markedForReview[activeQuestion.id]);
  const activeSubject = subjectMap.get(activeQuestion.subject_id);
  const isLowTime = remainingSeconds <= 60;

  return (
    <div className="min-h-full flex flex-col bg-[#F6F8FC] dark:bg-[#0B1220]">
      {/* Sticky Exam Top Bar: Exit + Countdown Timer + Submit */}
      <header className="sticky top-0 z-20 bg-[#F6F8FC]/95 dark:bg-[#0B1220]/95 backdrop-blur-md border-b border-slate-200/70 dark:border-[#293950] select-none">
        <div className="max-w-xl mx-auto px-3 sm:px-4 h-14 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setShowExitConfirm(true)}
            aria-label="Exit exam"
            className="min-h-[44px] min-w-[44px] -ml-1.5 rounded-xl flex items-center justify-center text-[#0F2747] dark:text-[#F1F5F9] hover:bg-white/80 dark:hover:bg-[#17243A] active:scale-95 transition-all shrink-0"
          >
            <ArrowLeft size={21} strokeWidth={2.2} />
          </button>

          <div
            aria-live="polite"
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
            className="min-h-[40px] px-3.5 rounded-xl bg-[#0F2747] dark:bg-[#19365F] text-white dark:text-[#F1F5F9] dark:border dark:border-[#335688] text-xs font-bold inline-flex items-center gap-1.5 hover:bg-[#163661] dark:hover:bg-[#22477B] active:scale-95 transition-all whitespace-nowrap shrink-0"
          >
            <Send size={14} />
            <span>Submit</span>
          </button>
        </div>
      </header>

      <div className="flex-1 max-w-xl w-full mx-auto px-4 pt-3 pb-6 space-y-4">
        {/* Inline Exit Confirmation */}
        {showExitConfirm && (
          <div
            role="alertdialog"
            aria-label="Confirm exit exam"
            className="rounded-2xl p-4 bg-white dark:bg-[#17243A] border border-rose-200 dark:border-rose-900 shadow-sm space-y-3"
          >
            <p className="text-sm font-semibold text-slate-900 dark:text-[#F1F5F9]">
              Exit this exam? Your unsubmitted answers will be discarded.
            </p>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowExitConfirm(false)}
                className="min-h-[40px] px-3.5 rounded-xl bg-slate-100 dark:bg-[#111C2E] dark:border dark:border-[#293950] text-xs font-semibold text-slate-700 dark:text-[#F1F5F9]"
              >
                Continue Exam
              </button>
              <button
                type="button"
                onClick={onExit}
                className="min-h-[40px] px-3.5 rounded-xl bg-rose-600 text-white text-xs font-semibold"
              >
                Exit Exam
              </button>
            </div>
          </div>
        )}

        {/* Inline Submit Confirmation */}
        {showSubmitConfirm && (
          <div
            role="alertdialog"
            aria-label="Confirm submit exam"
            className="rounded-2xl p-4 bg-white dark:bg-[#17243A] border border-[#0F2747]/20 dark:border-[#73A8FF]/50 shadow-sm space-y-3"
          >
            <div className="space-y-1">
              <p className="text-sm font-bold text-slate-900 dark:text-[#F1F5F9]">
                Submit Exam Now?
              </p>
              <p className="text-xs text-slate-600 dark:text-[#A7B4C7] tabular-nums">
                Answered: {answeredCount} · Unanswered: {unansweredCount} ·
                Marked for Review: {reviewCount}
              </p>
            </div>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowSubmitConfirm(false)}
                className="min-h-[40px] px-3.5 rounded-xl bg-slate-100 dark:bg-[#111C2E] dark:border dark:border-[#293950] text-xs font-semibold text-slate-700 dark:text-[#F1F5F9]"
              >
                Review Questions
              </button>
              <button
                type="button"
                onClick={() => void finalizeSubmit()}
                className="min-h-[40px] px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold"
              >
                Confirm Submit
              </button>
            </div>
          </div>
        )}

        {/* Horizontal Scrollable Question Navigator */}
        <section aria-label="Question navigator" className="space-y-2 select-none">
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-1 px-0.5">
            {questions.map((q, idx) => {
              const isCurrent = idx === currentIndex;
              const isMarked = Boolean(markedForReview[q.id]);
              const isAnswered = isQuestionAnswered(q);

              let btnStyle =
                'bg-white dark:bg-[#17243A] text-slate-600 dark:text-[#A7B4C7] border-slate-200 dark:border-[#293950]';

              if (isMarked) {
                btnStyle =
                  'bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-200 border-amber-400 dark:border-amber-600';
              } else if (isAnswered) {
                btnStyle =
                  'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-200 border-emerald-400 dark:border-emerald-600';
              }

              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => setCurrentIndex(idx)}
                  aria-label={`Question ${idx + 1}${
                    isMarked ? ', marked for review' : isAnswered ? ', answered' : ', unanswered'
                  }`}
                  aria-current={isCurrent ? 'step' : undefined}
                  className={`relative min-w-[42px] h-[42px] rounded-xl border font-mono-code text-xs font-bold flex items-center justify-center shrink-0 transition-all active:scale-95 tabular-nums ${btnStyle} ${
                    isCurrent
                      ? 'ring-2 ring-[#0F2747] dark:ring-[#73A8FF] ring-offset-1 dark:ring-offset-[#0B1220]'
                      : ''
                  }`}
                >
                  <span>{idx + 1}</span>
                  {isMarked && (
                    <Flag
                      size={9}
                      className="absolute top-1 right-1 fill-amber-500 text-amber-600 dark:text-amber-300"
                    />
                  )}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-4 text-[11px] font-medium text-slate-500 dark:text-[#A7B4C7] px-0.5">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-emerald-400" />
              <span>Answered ({answeredCount})</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-slate-300 dark:bg-[#293950]" />
              <span>Unanswered ({unansweredCount})</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Flag size={11} className="text-amber-600 fill-amber-500" />
              <span>Review ({reviewCount})</span>
            </span>
          </div>
        </section>

        {/* Active Question Card */}
        <section className="bg-white dark:bg-[#17243A] rounded-3xl p-5 shadow-sm border border-slate-100 dark:border-[#293950] space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-[#A7B4C7] tabular-nums flex-wrap">
              <span className="font-bold text-[#0F2747] dark:text-[#73A8FF]">
                Q{currentIndex + 1} of {questions.length}
              </span>
              {activeSubject && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono-code">{activeSubject.code}</span>
                </>
              )}
              <span aria-hidden="true">·</span>
              <span>{activeQuestion.question_type || 'MCQ'}</span>
              {activeQuestion.difficulty && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{activeQuestion.difficulty}</span>
                </>
              )}
              <span aria-hidden="true">·</span>
              <span>
                {activeQuestion.marks ?? 1}{' '}
                {(activeQuestion.marks ?? 1) === 1 ? 'Mark' : 'Marks'}
              </span>
            </div>

            <button
              type="button"
              onClick={() =>
                setMarkedForReview((prev) => ({
                  ...prev,
                  [activeQuestion.id]: !prev[activeQuestion.id],
                }))
              }
              aria-pressed={isActiveMarked}
              className={`min-h-[36px] px-2.5 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 transition-all active:scale-95 ${
                isActiveMarked
                  ? 'bg-amber-50 dark:bg-amber-950/60 border-amber-300 dark:border-amber-700 text-amber-800 dark:text-amber-200'
                  : 'bg-slate-50 dark:bg-[#111C2E] border-slate-200 dark:border-[#293950] text-slate-600 dark:text-[#A7B4C7]'
              }`}
            >
              <Flag
                size={13}
                className={isActiveMarked ? 'fill-current' : ''}
              />
              <span>{isActiveMarked ? 'Marked' : 'Review'}</span>
            </button>
          </div>

          <h2 className="text-[15.5px] sm:text-base font-semibold text-slate-900 dark:text-[#F1F5F9] leading-relaxed select-text">
            {activeQuestion.question_text}
          </h2>

          {isActiveMcq ? (
            <div className="space-y-2.5">
              {OPTION_KEYS.map((key) => {
                const optionText = getOptionText(activeQuestion, key);
                const isSelected = mcqAnswers[activeQuestion.id] === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() =>
                      setMcqAnswers((prev) => ({
                        ...prev,
                        [activeQuestion.id]: key,
                      }))
                    }
                    className={`w-full min-h-[48px] text-left rounded-2xl px-3.5 py-3 border transition-all duration-150 flex items-start gap-3 active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F2747] dark:focus-visible:ring-[#73A8FF] ${
                      isSelected
                        ? 'bg-[#EBF1F9] dark:bg-[#19365F]/85 border-[#0F2747] dark:border-[#73A8FF] text-[#0F2747] dark:text-[#F1F5F9] font-semibold'
                        : 'bg-[#F6F8FC] dark:bg-[#111C2E] border-slate-200/80 dark:border-[#293950] text-slate-800 dark:text-[#F1F5F9] hover:bg-slate-100 dark:hover:bg-[#19365F]/40'
                    }`}
                  >
                    <span
                      className={`h-7 w-7 rounded-lg font-mono-code text-xs font-bold flex items-center justify-center shrink-0 mt-0.5 border ${
                        isSelected
                          ? 'bg-[#0F2747] dark:bg-[#73A8FF] text-white dark:text-[#0B1220] border-transparent'
                          : 'bg-white dark:bg-[#17243A] text-[#0F2747] dark:text-[#73A8FF] border-slate-200 dark:border-[#293950]'
                      }`}
                    >
                      {key}
                    </span>
                    <span className="text-sm sm:text-[15px] leading-snug break-words pt-0.5">
                      {optionText}
                    </span>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="space-y-2">
              <label
                htmlFor={`answer-${activeQuestion.id}`}
                className="block text-xs font-semibold text-slate-600 dark:text-[#A7B4C7]"
              >
                Write your {activeQuestion.question_type || 'practice'} answer
                (self-practice — model answer &amp; rubric unlock after Submit)
              </label>
              <textarea
                id={`answer-${activeQuestion.id}`}
                value={textAnswers[activeQuestion.id] ?? ''}
                onChange={(e) =>
                  setTextAnswers((prev) => ({
                    ...prev,
                    [activeQuestion.id]: e.target.value,
                  }))
                }
                rows={6}
                placeholder={
                  activeQuestion.question_type?.toLowerCase() === 'practical'
                    ? 'Write your Python code or step-by-step lab solution here...'
                    : 'Write your step-by-step solution or key points here...'
                }
                className={`w-full p-3.5 rounded-2xl bg-[#F6F8FC] dark:bg-[#111C2E] border border-slate-200 dark:border-[#293950] text-slate-900 dark:text-[#F1F5F9] placeholder:text-slate-400 dark:placeholder:text-[#A7B4C7]/65 focus:outline-none focus:ring-2 focus:ring-[#0F2747] dark:focus:ring-[#73A8FF] ${
                  activeQuestion.question_type?.toLowerCase() === 'practical'
                    ? 'font-mono-code text-[13px]'
                    : 'text-sm'
                }`}
              />
            </div>
          )}
        </section>

        {/* Bottom Prev / Next Navigation */}
        <div className="grid grid-cols-2 gap-3 select-none">
          <button
            type="button"
            disabled={currentIndex === 0}
            onClick={() => setCurrentIndex((prev) => Math.max(0, prev - 1))}
            className="min-h-[48px] rounded-2xl bg-white dark:bg-[#17243A] border border-slate-200 dark:border-[#293950] text-sm font-semibold text-slate-700 dark:text-[#F1F5F9] flex items-center justify-center gap-2 hover:dark:bg-[#111C2E] disabled:opacity-45 active:scale-[0.98] transition-all"
          >
            <ArrowLeft size={16} />
            <span>Previous</span>
          </button>

          {currentIndex < questions.length - 1 ? (
            <button
              type="button"
              onClick={() =>
                setCurrentIndex((prev) =>
                  Math.min(questions.length - 1, prev + 1)
                )
              }
              className="min-h-[48px] rounded-2xl bg-[#0F2747] dark:bg-[#19365F] text-white dark:text-[#F1F5F9] dark:border dark:border-[#335688] text-sm font-semibold flex items-center justify-center gap-2 hover:bg-[#163661] dark:hover:bg-[#22477B] active:scale-[0.98] transition-all"
            >
              <span>Next</span>
              <ArrowRight size={16} />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setShowSubmitConfirm(true)}
              className="min-h-[48px] rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-bold flex items-center justify-center gap-2 active:scale-[0.98] transition-all"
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
