import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  BookOpenCheck,
  Calculator,
  CheckCircle2,
  ExternalLink,
  Eye,
  Globe,
  Layers,
  Lightbulb,
  ListChecks,
  Loader2,
  RotateCcw,
  Send,
  ShieldCheck,
  Sparkles,
  Trash2,
  XCircle,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useTopics, useUnits } from '../hooks/useAcademicData';
import { sortSubjectsLogically } from '../lib/subjectVisuals';
import { supabase } from '../lib/supabase';
import type { TruthTableData } from '../lib/mathVerifier';
import type {
  AiStudyPreset,
  ContentVersion,
  Subject,
  TutorLaunchContext,
} from '../types/academic';
import { AiMarkdownRenderer } from './MarkdownRenderer';

type AiMode = 'tutor' | 'math';

interface AiQuizQuestionItem {
  question: string;
  optionA: string;
  optionB: string;
  optionC: string;
  optionD: string;
  correctOption: string;
  explanation: string;
}

interface AiFlashcardItem {
  front: string;
  back: string;
  hint?: string;
}

interface GroundingSource {
  title: string;
  uri: string;
}

interface RetryRequestPayload {
  promptText: string;
  studyPreset?: AiStudyPreset;
  overrideNotes?: string;
  mode: AiMode;
}

interface TutorMessage {
  id: string;
  role: 'user' | 'model';
  mode: AiMode;
  studyPreset?: AiStudyPreset;
  text: string;
  isStreaming?: boolean;
  error?: string;
  modelUsed?: string;
  sources?: GroundingSource[];
  retryPayload?: RetryRequestPayload;
  // Tutor structured fields
  includesBeyondSyllabus?: boolean;
  beyondSyllabusSummary?: string;
  followUpSuggestions?: string[];
  quizQuestions?: AiQuizQuestionItem[];
  flashcards?: AiFlashcardItem[];
  // Math solver structured fields
  topicCategory?: string;
  given?: string;
  formulaOrConcept?: string;
  steps?: string[];
  finalAnswer?: string;
  verification?: {
    verified: boolean;
    method: 'mathjs' | 'set-engine' | 'truth-table-engine' | 'symbolic';
    computedValue: string;
    truthTable?: TruthTableData;
  };
}

interface AiTutorScreenProps {
  subjects: Subject[];
  initialContext?: TutorLaunchContext;
  onBack: () => void;
}

const TUTOR_QUICK_CHIPS: {
  label: string;
  prompt: string;
  preset?: AiStudyPreset;
  prefillOnly?: boolean;
}[] = [
  {
    label: 'Smart Notes',
    prompt:
      'Generate structured, exam-ready Smart Notes for this topic with definitions, comparison table, and common pitfalls.',
    preset: 'smart_notes',
  },
  {
    label: '5-Question Quiz',
    prompt:
      'Generate a 5-question exam-oriented MCQ quiz (with answers and explanations) on this topic.',
    preset: 'quiz_5',
  },
  {
    label: 'Flashcards',
    prompt:
      'Create 6 active-recall flashcards covering key definitions, formulas, and exam edge cases for this topic.',
    preset: 'flashcards',
  },
  {
    label: 'Question Bank',
    prompt:
      'Generate an FWU exam Question Bank grouped by 1-2 mark, 5 mark, and 10 mark questions for this topic.',
    preset: 'question_bank',
  },
  {
    label: 'Explain Simply',
    prompt:
      'Explain the core concepts of this topic simply step-by-step for a 1st semester BCA student.',
  },
  {
    label: 'Give CS Example',
    prompt:
      'Give me a clear Computer Science or Python programming example demonstrating this concept.',
  },
  {
    label: 'Explain My Mistake',
    prompt:
      'What are the most common mistakes students make in this topic, and how can I avoid them? (Or help me check my own attempt below:)',
    prefillOnly: true,
  },
];

const MATH_PRESETS: { label: string; prompt: string }[] = [
  {
    label: 'Truth Table',
    prompt:
      'Construct a truth table and check whether (P -> Q) <-> (~Q -> ~P) is a tautology.',
  },
  {
    label: 'Sets',
    prompt:
      'Given Set A = {1, 2, 3, 4, 5} and Set B = {4, 5, 6, 7}, find A ∪ B, A ∩ B, and A - B.',
  },
  {
    label: 'Determinant',
    prompt:
      'Find the determinant of matrix A = [[2, 3, 1], [0, 4, 2], [1, 5, 3]] step-by-step.',
  },
  {
    label: 'Matrices',
    prompt:
      'Multiply matrices A = [[1, 2], [3, 4]] and B = [[2, 0], [1, 5]] step-by-step.',
  },
  {
    label: 'Vectors',
    prompt:
      'Given vectors u = [2, -1, 3] and v = [1, 4, -2], find the dot product u · v and cross product u × v.',
  },
  {
    label: 'Combinatorics',
    prompt:
      'In how many ways can a committee of 3 students be chosen from 8 BCA students? Calculate C(8, 3).',
  },
];

function AiQuizBlock({ questions }: { questions: AiQuizQuestionItem[] }) {
  const [answers, setAnswers] = useState<Record<number, 'A' | 'B' | 'C' | 'D'>>(
    {}
  );

  const answeredCount = Object.keys(answers).length;
  const correctCount = questions.filter(
    (q, idx) =>
      answers[idx] &&
      answers[idx].toUpperCase() === (q.correctOption || 'A').toUpperCase()
  ).length;

  return (
    <div className="space-y-3 pt-1">
      <div className="flex items-center justify-between gap-2 rounded-2xl px-3.5 py-2.5 bg-[#F6F8FC] dark:bg-[#111C2E] border border-slate-200/80 dark:border-[#293950]">
        <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0F2747] dark:text-[#73A8FF]">
          <ListChecks size={15} />
          <span>Interactive 5-Question Quiz</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="font-mono-code text-[11px] font-bold text-slate-600 dark:text-[#A7B4C7] tabular-nums">
            {answeredCount > 0
              ? `${correctCount}/${questions.length} Correct`
              : `${questions.length} MCQs`}
          </span>
          {answeredCount > 0 && (
            <button
              type="button"
              onClick={() => setAnswers({})}
              className="inline-flex items-center gap-1 min-h-[28px] px-2 rounded-lg bg-white dark:bg-[#17243A] border border-slate-200 dark:border-[#293950] text-[11px] font-semibold text-slate-600 dark:text-[#A7B4C7] hover:text-slate-900 dark:hover:text-[#F1F5F9] active:scale-95 transition-all whitespace-nowrap shrink-0"
            >
              <RotateCcw size={11} />
              <span>Retry</span>
            </button>
          )}
        </div>
      </div>

      {questions.map((q, qIdx) => {
        const chosen = answers[qIdx];
        const isAnswered = Boolean(chosen);
        const normalizedCorrect = (q.correctOption || 'A')
          .trim()
          .toUpperCase() as 'A' | 'B' | 'C' | 'D';

        const opts: { key: 'A' | 'B' | 'C' | 'D'; text: string }[] = [
          { key: 'A', text: q.optionA },
          { key: 'B', text: q.optionB },
          { key: 'C', text: q.optionC },
          { key: 'D', text: q.optionD },
        ];

        return (
          <div
            key={qIdx}
            className="rounded-2xl p-3.5 bg-[#F6F8FC] dark:bg-[#111C2E] border border-slate-200/80 dark:border-[#293950] space-y-2.5"
          >
            <p className="text-xs font-bold text-[#0F2747] dark:text-[#73A8FF] tabular-nums">
              Question {qIdx + 1} of {questions.length}
            </p>
            <p className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-[#F1F5F9] leading-relaxed select-text">
              {q.question}
            </p>

            <div className="space-y-1.5">
              {opts.map((opt) => {
                const isSelected = chosen === opt.key;
                const isCorrect = normalizedCorrect === opt.key;

                let btnStyle =
                  'bg-white dark:bg-[#17243A] border-slate-200/90 dark:border-[#293950] text-slate-800 dark:text-[#F1F5F9] hover:bg-slate-50 dark:hover:bg-[#19365F]/70';
                let badgeStyle =
                  'bg-[#F6F8FC] dark:bg-[#111C2E] text-[#0F2747] dark:text-[#73A8FF] border border-slate-200 dark:border-[#293950]';

                if (isAnswered) {
                  if (isCorrect) {
                    btnStyle =
                      'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-500 text-emerald-950 dark:text-emerald-100';
                    badgeStyle =
                      'bg-emerald-600 text-white border-emerald-600';
                  } else if (isSelected) {
                    btnStyle =
                      'bg-rose-50 dark:bg-rose-950/60 border-rose-500 text-rose-950 dark:text-rose-100';
                    badgeStyle = 'bg-rose-600 text-white border-rose-600';
                  } else {
                    btnStyle =
                      'bg-white/60 dark:bg-[#17243A]/50 border-slate-200/60 dark:border-[#293950]/70 text-slate-500 dark:text-[#A7B4C7] opacity-70';
                  }
                }

                return (
                  <button
                    key={opt.key}
                    type="button"
                    disabled={isAnswered}
                    onClick={() =>
                      setAnswers((prev) =>
                        prev[qIdx] ? prev : { ...prev, [qIdx]: opt.key }
                      )
                    }
                    className={`w-full min-h-[42px] text-left rounded-xl px-3 py-2 border transition-all flex items-center justify-between gap-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F2747] dark:focus-visible:ring-[#73A8FF] ${btnStyle}`}
                  >
                    <div className="flex items-start gap-2.5 min-w-0 flex-1">
                      <span
                        className={`h-6 w-6 rounded-lg font-mono-code text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5 ${badgeStyle}`}
                      >
                        {opt.key}
                      </span>
                      <span className="text-xs sm:text-sm leading-snug break-words">
                        {opt.text}
                      </span>
                    </div>

                    {isAnswered && isCorrect && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-300 whitespace-nowrap shrink-0">
                        <CheckCircle2 size={14} />
                        <span>Correct</span>
                      </span>
                    )}
                    {isAnswered && isSelected && !isCorrect && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold text-rose-700 dark:text-rose-300 whitespace-nowrap shrink-0">
                        <XCircle size={14} />
                        <span>Incorrect</span>
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {isAnswered && q.explanation && (
              <div className="rounded-xl p-3 bg-white dark:bg-[#17243A] border border-slate-200/80 dark:border-[#293950] space-y-1">
                <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#0F2747] dark:text-[#73A8FF]">
                  <Lightbulb size={12} />
                  <span>Explanation</span>
                </div>
                <p className="text-xs text-slate-700 dark:text-[#F1F5F9] leading-relaxed select-text">
                  {q.explanation}
                </p>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

function AiFlashcardDeck({ cards }: { cards: AiFlashcardItem[] }) {
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [viewAll, setViewAll] = useState(false);

  const safeIndex = Math.min(index, Math.max(0, cards.length - 1));
  const currentCard = cards[safeIndex];

  const goToCard = (nextIndex: number) => {
    setIndex(nextIndex);
    setFlipped(false);
    setShowHint(false);
  };

  if (!currentCard) return null;

  return (
    <div className="space-y-3 pt-1">
      <div className="flex items-center justify-between gap-2 rounded-2xl px-3.5 py-2.5 bg-[#F6F8FC] dark:bg-[#111C2E] border border-slate-200/80 dark:border-[#293950]">
        <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0F2747] dark:text-[#73A8FF]">
          <Layers size={15} />
          <span>Active Recall Flashcards</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="font-mono-code text-[11px] font-bold text-slate-600 dark:text-[#A7B4C7] tabular-nums">
            {safeIndex + 1} / {cards.length}
          </span>
          <button
            type="button"
            onClick={() => setViewAll((prev) => !prev)}
            className="inline-flex items-center gap-1 min-h-[28px] px-2.5 rounded-lg bg-white dark:bg-[#17243A] border border-slate-200 dark:border-[#293950] text-[11px] font-semibold text-[#0F2747] dark:text-[#73A8FF] hover:bg-slate-50 dark:hover:bg-[#19365F] active:scale-95 transition-all whitespace-nowrap shrink-0"
          >
            <Eye size={11} />
            <span>{viewAll ? 'Deck View' : 'Show All'}</span>
          </button>
        </div>
      </div>

      {viewAll ? (
        <div className="space-y-2">
          {cards.map((card, cIdx) => (
            <div
              key={cIdx}
              className="rounded-2xl p-3.5 bg-[#F6F8FC] dark:bg-[#111C2E] border border-slate-200/80 dark:border-[#293950] space-y-2"
            >
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-[#A7B4C7]">
                Card {cIdx + 1} · Front
              </p>
              <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-[#F1F5F9] select-text">
                {card.front}
              </p>
              <div className="pt-1.5 border-t border-slate-200/70 dark:border-[#293950]">
                <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300 mb-0.5">
                  Answer
                </p>
                <p className="text-xs sm:text-sm text-slate-700 dark:text-[#F1F5F9] leading-relaxed select-text">
                  {card.back}
                </p>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="space-y-2.5">
          <button
            type="button"
            onClick={() => setFlipped((prev) => !prev)}
            className={`w-full min-h-[164px] rounded-2xl p-4 sm:p-5 border text-left flex flex-col justify-between gap-3 transition-all active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F2747] dark:focus-visible:ring-[#73A8FF] ${
              flipped
                ? 'bg-emerald-50/70 dark:bg-[#111C2E] border-emerald-300 dark:border-emerald-700/80'
                : 'bg-[#F6F8FC] dark:bg-[#111C2E] border-slate-200 dark:border-[#293950] hover:border-[#0F2747]/40 dark:hover:border-[#73A8FF]/50'
            }`}
          >
            <div className="flex items-center justify-between gap-2 w-full">
              <span
                className={`text-[11px] font-bold uppercase tracking-wider ${
                  flipped
                    ? 'text-emerald-700 dark:text-emerald-300'
                    : 'text-[#0F2747] dark:text-[#73A8FF]'
                }`}
              >
                {flipped ? 'Back · Answer' : 'Front · Question'}
              </span>
              <span className="text-[11px] font-medium text-slate-400 dark:text-[#A7B4C7]">
                Tap card to flip
              </span>
            </div>

            <p className="text-sm sm:text-base font-semibold text-slate-900 dark:text-[#F1F5F9] leading-relaxed select-text">
              {flipped ? currentCard.back : currentCard.front}
            </p>

            {!flipped && currentCard.hint && (
              <div className="text-[11px] text-slate-500 dark:text-[#A7B4C7]">
                {showHint ? (
                  <span className="font-medium text-amber-700 dark:text-amber-300">
                    Hint: {currentCard.hint}
                  </span>
                ) : (
                  <span
                    role="button"
                    tabIndex={0}
                    onClick={(e) => {
                      e.stopPropagation();
                      setShowHint(true);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.stopPropagation();
                        e.preventDefault();
                        setShowHint(true);
                      }
                    }}
                    className="font-semibold text-[#0F2747] dark:text-[#73A8FF] underline underline-offset-2"
                  >
                    Show hint
                  </span>
                )}
              </div>
            )}
          </button>

          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              disabled={safeIndex === 0}
              onClick={() => goToCard(safeIndex - 1)}
              className="min-h-[40px] px-3.5 rounded-xl bg-[#F6F8FC] dark:bg-[#111C2E] border border-slate-200 dark:border-[#293950] text-xs font-semibold text-[#0F2747] dark:text-[#F1F5F9] inline-flex items-center gap-1.5 disabled:opacity-40 active:scale-95 transition-all"
            >
              <ArrowLeft size={14} />
              <span>Previous</span>
            </button>

            <button
              type="button"
              onClick={() => setFlipped((prev) => !prev)}
              className="min-h-[40px] px-4 rounded-xl bg-[#0F2747] dark:bg-[#19365F] text-white dark:text-[#F1F5F9] text-xs font-bold active:scale-95 transition-all"
            >
              {flipped ? 'Show Question' : 'Flip Answer'}
            </button>

            <button
              type="button"
              disabled={safeIndex >= cards.length - 1}
              onClick={() => goToCard(safeIndex + 1)}
              className="min-h-[40px] px-3.5 rounded-xl bg-[#F6F8FC] dark:bg-[#111C2E] border border-slate-200 dark:border-[#293950] text-xs font-semibold text-[#0F2747] dark:text-[#F1F5F9] inline-flex items-center gap-1.5 disabled:opacity-40 active:scale-95 transition-all"
            >
              <span>Next</span>
              <ArrowRight size={14} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export function AiTutorScreen({
  subjects,
  initialContext,
  onBack,
}: AiTutorScreenProps) {
  const orderedSubjects = useMemo(
    () => sortSubjectsLogically(subjects),
    [subjects]
  );

  const mathSubject = useMemo(
    () =>
      orderedSubjects.find(
        (s) =>
          s.code.toUpperCase() === 'BCAM112' ||
          s.title.toLowerCase().includes('mathematics')
      ),
    [orderedSubjects]
  );

  const [mode, setMode] = useState<AiMode>(initialContext?.mode ?? 'tutor');
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>(
    initialContext?.subjectId ??
      (initialContext?.mode === 'math' ? mathSubject?.id ?? '' : '')
  );
  const [selectedUnitId, setSelectedUnitId] = useState<string>(
    initialContext?.unitId ?? ''
  );
  const [selectedTopicId, setSelectedTopicId] = useState<string>(
    initialContext?.topicId ?? ''
  );

  const { units, loading: unitsLoading } = useUnits(selectedSubjectId || null);
  const { topics, loading: topicsLoading } = useTopics(selectedUnitId || null);

  const [syllabusNotes, setSyllabusNotes] = useState<string>(
    initialContext?.prefetchedSyllabusNotes ?? ''
  );
  const [notesCount, setNotesCount] = useState<number>(
    initialContext?.prefetchedSyllabusNotes ? 1 : 0
  );
  const [notesLoading, setNotesLoading] = useState<boolean>(false);

  const [messagesByMode, setMessagesByMode] = useState<
    Record<AiMode, TutorMessage[]>
  >({
    tutor: [],
    math: [],
  });
  const [inputByMode, setInputByMode] = useState<Record<AiMode, string>>(() => {
    const startMode: AiMode = initialContext?.mode ?? 'tutor';
    const initialPrompt =
      !initialContext?.autoSend && initialContext?.initialPrompt
        ? initialContext.initialPrompt
        : '';
    return {
      tutor: startMode === 'tutor' ? initialPrompt : '',
      math: startMode === 'math' ? initialPrompt : '',
    };
  });
  const [sendingByMode, setSendingByMode] = useState<Record<AiMode, boolean>>({
    tutor: false,
    math: false,
  });

  const messages = messagesByMode[mode];
  const inputText = inputByMode[mode];
  const sending = sendingByMode[mode];
  const setInputText = (value: string) => {
    setInputByMode((prev) => ({ ...prev, [mode]: value }));
  };

  const bottomRef = useRef<HTMLDivElement>(null);
  const autoSentKeyRef = useRef<string | null>(null);

  // Sync initialContext if launched from Topic Reader or BCAM112
  useEffect(() => {
    if (!initialContext) return;
    const targetMode: AiMode = initialContext.mode ?? 'tutor';
    if (initialContext.mode) setMode(initialContext.mode);
    if (initialContext.subjectId !== undefined) {
      setSelectedSubjectId(initialContext.subjectId);
    } else if (initialContext.mode === 'math' && mathSubject?.id) {
      setSelectedSubjectId(mathSubject.id);
    }
    if (initialContext.unitId !== undefined) {
      setSelectedUnitId(initialContext.unitId);
    }
    if (initialContext.topicId !== undefined) {
      setSelectedTopicId(initialContext.topicId);
    }
    if (initialContext.prefetchedSyllabusNotes) {
      setSyllabusNotes(initialContext.prefetchedSyllabusNotes.slice(0, 11500));
      setNotesCount(1);
    }
    if (initialContext.initialPrompt !== undefined && !initialContext.autoSend) {
      const nextPrompt = initialContext.initialPrompt;
      setInputByMode((prev) => ({ ...prev, [targetMode]: nextPrompt }));
    }
  }, [initialContext, mathSubject?.id]);

  // Reset unit/topic when subject changes manually and unit doesn't belong
  useEffect(() => {
    if (!selectedSubjectId) {
      setSelectedUnitId('');
      setSelectedTopicId('');
      return;
    }
    if (
      selectedUnitId &&
      units.length > 0 &&
      !units.some((u) => u.id === selectedUnitId)
    ) {
      setSelectedUnitId('');
      setSelectedTopicId('');
    }
  }, [selectedSubjectId, selectedUnitId, units]);

  useEffect(() => {
    if (!selectedUnitId) {
      setSelectedTopicId('');
      return;
    }
    if (
      selectedTopicId &&
      topics.length > 0 &&
      !topics.some((t) => t.id === selectedTopicId)
    ) {
      setSelectedTopicId('');
    }
  }, [selectedUnitId, selectedTopicId, topics]);

  // Fetch published notes from Supabase content_versions for the chosen topic or unit
  useEffect(() => {
    const topicIdsToFetch = selectedTopicId
      ? [selectedTopicId]
      : selectedUnitId && topics.length > 0
        ? topics.map((t) => t.id)
        : [];

    if (topicIdsToFetch.length === 0) {
      setSyllabusNotes('');
      setNotesCount(0);
      setNotesLoading(false);
      return;
    }

    let active = true;
    setNotesLoading(true);

    supabase
      .from('content_versions')
      .select('topic_id, body_markdown, status, version_number')
      .in('topic_id', topicIdsToFetch)
      .eq('status', 'published')
      .order('version_number', { ascending: false })
      .then(({ data, error }) => {
        if (!active) return;
        if (error || !data || data.length === 0) {
          if (
            initialContext?.prefetchedSyllabusNotes &&
            selectedTopicId === initialContext.topicId
          ) {
            setSyllabusNotes(
              initialContext.prefetchedSyllabusNotes.slice(0, 11500)
            );
            setNotesCount(1);
          } else {
            setSyllabusNotes('');
            setNotesCount(0);
          }
          setNotesLoading(false);
          return;
        }

        const latestByTopic = new Map<string, string>();
        for (const row of data as Pick<
          ContentVersion,
          'topic_id' | 'body_markdown'
        >[]) {
          if (!latestByTopic.has(row.topic_id) && row.body_markdown) {
            latestByTopic.set(row.topic_id, row.body_markdown);
          }
        }

        const combinedParts: string[] = [];
        for (const tid of topicIdsToFetch) {
          const md = latestByTopic.get(tid);
          if (!md) continue;
          const tObj = topics.find((t) => t.id === tid);
          const objectives =
            tObj?.learning_objectives && tObj.learning_objectives.length > 0
              ? `Learning Objectives: ${tObj.learning_objectives.join('; ')}\n`
              : '';
          combinedParts.push(
            `### ${tObj?.title ?? 'Topic Notes'}\n${objectives}${md}`
          );
        }

        setNotesCount(combinedParts.length);
        setSyllabusNotes(combinedParts.join('\n\n').slice(0, 11500));
        setNotesLoading(false);
      });

    return () => {
      active = false;
    };
  }, [
    selectedTopicId,
    selectedUnitId,
    topics,
    initialContext?.prefetchedSyllabusNotes,
    initialContext?.topicId,
  ]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, sending, mode]);

  const selectedSubject = orderedSubjects.find(
    (s) => s.id === selectedSubjectId
  );
  const selectedUnit = units.find((u) => u.id === selectedUnitId);
  const selectedTopic = topics.find((t) => t.id === selectedTopicId);

  const handleModeSwitch = (nextMode: AiMode) => {
    setMode(nextMode);
    if (nextMode === 'math' && mathSubject && !selectedSubjectId) {
      setSelectedSubjectId(mathSubject.id);
    }
  };

  const updateAssistantMessage = (
    targetMode: AiMode,
    messageId: string,
    updater: (prev: TutorMessage) => TutorMessage
  ) => {
    setMessagesByMode((prev) => ({
      ...prev,
      [targetMode]: prev[targetMode].map((m) =>
        m.id === messageId ? updater(m) : m
      ),
    }));
  };

  const streamTutorResponse = async (
    targetMessageId: string,
    request: RetryRequestPayload,
    historyForRequest: { role: 'user' | 'model'; text: string }[]
  ) => {
    const activeSyllabusNotes = (request.overrideNotes || syllabusNotes || '')
      .trim()
      .slice(0, 11500);

    try {
      const response = await fetch('/api/ai/tutor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: request.promptText,
          mode: request.mode,
          studyPreset: request.studyPreset,
          subjectCode:
            selectedSubject?.code ??
            (request.mode === 'math' ? 'BCAM112' : ''),
          subjectTitle:
            selectedSubject?.title ??
            (request.mode === 'math' ? 'Basic Mathematics I' : ''),
          unitTitle: selectedUnit
            ? `Unit ${selectedUnit.unit_number}: ${selectedUnit.title}`
            : '',
          topicTitle: selectedTopic?.title ?? '',
          syllabusNotes: activeSyllabusNotes,
          history: historyForRequest,
        }),
      });

      const contentType = response.headers.get('content-type') || '';

      if (
        !response.ok ||
        contentType.includes('application/json') ||
        !contentType.includes('text/event-stream')
      ) {
        const rawBody = await response.text().catch(() => '');
        let parsedError = '';
        try {
          const errJson = JSON.parse(rawBody) as {
            error?: string;
            message?: string;
            detail?: string;
          };
          parsedError = (
            errJson.error ||
            errJson.message ||
            errJson.detail ||
            ''
          ).trim();
        } catch {
          // Non-JSON response body
        }

        const statusPrefix = `HTTP ${response.status}${response.statusText ? ` ${response.statusText}` : ''}`;
        let errorMessage: string;
        if (parsedError) {
          errorMessage = /^HTTP \d{3}\b/.test(parsedError)
            ? parsedError
            : `${statusPrefix}: ${parsedError}`;
        } else if (contentType.includes('text/html')) {
          errorMessage = `${statusPrefix}: /api/ai/tutor returned HTML instead of an AI stream. Verify the backend server is running and VITE_GEMINI_API_KEY or GEMINI_API_KEY is configured.`;
        } else {
          const snippet = rawBody.trim().replace(/\s+/g, ' ').slice(0, 240);
          errorMessage = snippet
            ? `${statusPrefix}: ${snippet}`
            : `${statusPrefix}: Empty response from AI service.`;
        }

        updateAssistantMessage(request.mode, targetMessageId, (m) => ({
          ...m,
          isStreaming: false,
          error: errorMessage,
        }));
        return;
      }

      if (!response.body) {
        updateAssistantMessage(request.mode, targetMessageId, (m) => ({
          ...m,
          isStreaming: false,
          error: `HTTP ${response.status}: Streaming response body was unavailable. Please retry.`,
        }));
        return;
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let sseBuffer = '';
      let rawUnexpectedText = '';
      let streamErrorReceived = false;
      let streamDoneReceived = false;
      let receivedContent = false;

      const handleSsePayload = (rawEvent: string) => {
        const lines = rawEvent
          .split('\n')
          .filter((l) => l.startsWith('data:'))
          .map((l) => l.slice(5).trimStart());
        if (lines.length === 0) {
          const plain = rawEvent.trim();
          if (plain && !plain.startsWith(':') && rawUnexpectedText.length < 300) {
            rawUnexpectedText += (rawUnexpectedText ? ' ' : '') + plain;
          }
          return;
        }

        const jsonStr = lines.join('\n');
        let evt: {
          type?: string;
          status?: number;
          text?: string;
          error?: string;
          model?: string;
          sources?: GroundingSource[];
          payload?: {
            mode?: AiMode;
            studyPreset?: AiStudyPreset;
            answerMarkdown?: string;
            includesBeyondSyllabus?: boolean;
            beyondSyllabusSummary?: string;
            followUpSuggestions?: string[];
            quizQuestions?: AiQuizQuestionItem[];
            flashcards?: AiFlashcardItem[];
            topicCategory?: string;
            given?: string;
            formulaOrConcept?: string;
            steps?: string[];
            finalAnswer?: string;
            verification?: TutorMessage['verification'];
          };
        };

        try {
          evt = JSON.parse(jsonStr);
        } catch {
          if (rawUnexpectedText.length < 300) {
            rawUnexpectedText += (rawUnexpectedText ? ' ' : '') + jsonStr;
          }
          return;
        }

        if (evt.type === 'delta' && typeof evt.text === 'string') {
          receivedContent = true;
          const delta = evt.text;
          updateAssistantMessage(request.mode, targetMessageId, (m) => ({
            ...m,
            text: m.text + delta,
            isStreaming: true,
            error: undefined,
          }));
        } else if (evt.type === 'sources' && Array.isArray(evt.sources)) {
          const sources = evt.sources;
          updateAssistantMessage(request.mode, targetMessageId, (m) => ({
            ...m,
            sources,
          }));
        } else if (evt.type === 'structured' && evt.payload) {
          receivedContent = true;
          const payload = evt.payload;
          updateAssistantMessage(request.mode, targetMessageId, (m) => {
            if (payload.mode === 'math') {
              return {
                ...m,
                mode: 'math',
                text: payload.finalAnswer || '',
                includesBeyondSyllabus: payload.includesBeyondSyllabus,
                topicCategory: payload.topicCategory,
                given: payload.given,
                formulaOrConcept: payload.formulaOrConcept,
                steps: payload.steps,
                finalAnswer: payload.finalAnswer,
                verification: payload.verification,
              };
            }
            return {
              ...m,
              mode: 'tutor',
              studyPreset: payload.studyPreset ?? m.studyPreset,
              text: payload.answerMarkdown || '',
              includesBeyondSyllabus: payload.includesBeyondSyllabus,
              beyondSyllabusSummary: payload.beyondSyllabusSummary,
              followUpSuggestions: payload.followUpSuggestions,
              quizQuestions: payload.quizQuestions,
              flashcards: payload.flashcards,
            };
          });
        } else if (evt.type === 'error') {
          streamErrorReceived = true;
          const rawErr = (evt.error || 'AI service returned an error.').trim();
          const formattedErr =
            evt.status && !/^HTTP \d{3}\b/.test(rawErr)
              ? `HTTP ${evt.status}: ${rawErr}`
              : rawErr;
          updateAssistantMessage(request.mode, targetMessageId, (m) => ({
            ...m,
            isStreaming: false,
            error: formattedErr,
          }));
        } else if (evt.type === 'done') {
          streamDoneReceived = true;
          updateAssistantMessage(request.mode, targetMessageId, (m) => ({
            ...m,
            isStreaming: false,
            modelUsed: evt.model || m.modelUsed,
            sources:
              Array.isArray(evt.sources) && evt.sources.length > 0
                ? evt.sources
                : m.sources,
          }));
        }
      };

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        sseBuffer += decoder.decode(value, { stream: true }).replace(/\r\n/g, '\n');

        let boundaryIdx = sseBuffer.indexOf('\n\n');
        while (boundaryIdx !== -1) {
          const rawEvent = sseBuffer.slice(0, boundaryIdx);
          sseBuffer = sseBuffer.slice(boundaryIdx + 2);
          if (rawEvent.trim()) {
            handleSsePayload(rawEvent);
          }
          boundaryIdx = sseBuffer.indexOf('\n\n');
        }
      }

      const trailing = sseBuffer.trim();
      if (trailing) {
        handleSsePayload(trailing);
      }

      if (!streamDoneReceived && !streamErrorReceived) {
        const statusPrefix = `HTTP ${response.status}${response.statusText ? ` ${response.statusText}` : ''}`;
        const unexpectedSnippet = rawUnexpectedText
          .trim()
          .replace(/\s+/g, ' ')
          .slice(0, 240);
        const detail = unexpectedSnippet
          ? unexpectedSnippet
          : 'AI stream closed before completing (check Gemini API key, quota limit, or model availability).';
        updateAssistantMessage(request.mode, targetMessageId, (m) => ({
          ...m,
          isStreaming: false,
          error: receivedContent ? m.error : `${statusPrefix}: ${detail}`,
        }));
      }
    } catch (err) {
      const errorMessage =
        err instanceof Error
          ? err.message
          : 'Network error while contacting the AI Tutor. Please verify your connection.';
      updateAssistantMessage(request.mode, targetMessageId, (m) => ({
        ...m,
        isStreaming: false,
        error: errorMessage,
      }));
    } finally {
      setSendingByMode((prev) => ({ ...prev, [request.mode]: false }));
    }
  };

  const sendPrompt = async (
    promptText: string,
    studyPreset?: AiStudyPreset,
    overrideNotes?: string,
    explicitMode?: AiMode
  ) => {
    const targetMode = explicitMode ?? mode;
    const cleaned = promptText.trim();
    if (!cleaned || sendingByMode[targetMode]) return;

    const now = Date.now();
    const userMsg: TutorMessage = {
      id: `u-${now}`,
      role: 'user',
      mode: targetMode,
      studyPreset,
      text: cleaned,
    };

    const retryPayload: RetryRequestPayload = {
      promptText: cleaned,
      studyPreset,
      overrideNotes,
      mode: targetMode,
    };

    const assistantId = `m-${now + 1}`;
    const placeholderMsg: TutorMessage = {
      id: assistantId,
      role: 'model',
      mode: targetMode,
      studyPreset,
      text: '',
      isStreaming: true,
      sources: [],
      retryPayload,
    };

    const historyForRequest = messagesByMode[targetMode]
      .filter((m) => m.mode === targetMode && !m.error && (m.finalAnswer || m.text))
      .slice(-6)
      .map((m) => ({
        role: m.role,
        text: m.role === 'user' ? m.text : m.finalAnswer || m.text,
      }));

    setMessagesByMode((prev) => ({
      ...prev,
      [targetMode]: [...prev[targetMode], userMsg, placeholderMsg],
    }));
    setInputByMode((prev) => ({ ...prev, [targetMode]: '' }));
    setSendingByMode((prev) => ({ ...prev, [targetMode]: true }));

    await streamTutorResponse(assistantId, retryPayload, historyForRequest);
  };

  const handleRetryMessage = async (failedMsg: TutorMessage) => {
    const targetMode = failedMsg.mode;
    if (sendingByMode[targetMode] || !failedMsg.retryPayload) return;

    const modeMessages = messagesByMode[targetMode];
    const msgIndex = modeMessages.findIndex((m) => m.id === failedMsg.id);
    const priorMessages = msgIndex >= 0 ? modeMessages.slice(0, msgIndex) : modeMessages;
    const historyForRequest = priorMessages
      .filter(
        (m) =>
          m.mode === targetMode &&
          !m.error &&
          (m.finalAnswer || m.text)
      )
      .slice(0, -1) // exclude the matching user turn that triggered this bubble
      .slice(-6)
      .map((m) => ({
        role: m.role,
        text: m.role === 'user' ? m.text : m.finalAnswer || m.text,
      }));

    setSendingByMode((prev) => ({ ...prev, [targetMode]: true }));
    updateAssistantMessage(targetMode, failedMsg.id, (m) => ({
      ...m,
      text: '',
      isStreaming: true,
      error: undefined,
      sources: [],
      quizQuestions: undefined,
      flashcards: undefined,
      followUpSuggestions: undefined,
      given: undefined,
      formulaOrConcept: undefined,
      steps: undefined,
      finalAnswer: undefined,
      verification: undefined,
    }));

    await streamTutorResponse(
      failedMsg.id,
      failedMsg.retryPayload,
      historyForRequest
    );
  };

  // Auto-run one-tap study kit actions launched from Topic Reader once context settles
  useEffect(() => {
    if (!initialContext?.autoSend || !initialContext.initialPrompt) return;
    const launchKey = `${initialContext.topicId ?? ''}|${initialContext.studyPreset ?? ''}|${initialContext.initialPrompt}`;
    if (autoSentKeyRef.current === launchKey) return;
    if (unitsLoading || topicsLoading) return;
    if (!initialContext.prefetchedSyllabusNotes && notesLoading) return;

    autoSentKeyRef.current = launchKey;
    void sendPrompt(
      initialContext.initialPrompt,
      initialContext.studyPreset,
      initialContext.prefetchedSyllabusNotes,
      initialContext.mode ?? 'tutor'
    );
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void sendPrompt(inputText);
  };

  return (
    <div className="min-h-full flex flex-col bg-[#F6F8FC] dark:bg-[#0B1220]">
      {/* Sticky Top Header */}
      <header className="sticky top-0 z-20 bg-[#F6F8FC]/95 dark:bg-[#0B1220]/95 backdrop-blur-md border-b border-slate-200/70 dark:border-[#293950] select-none">
        <div className="max-w-xl mx-auto px-3 sm:px-4 h-14 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={onBack}
              aria-label="Back"
              className="min-h-[44px] min-w-[44px] -ml-1.5 rounded-xl flex items-center justify-center text-[#0F2747] dark:text-[#F1F5F9] hover:bg-white/80 dark:hover:bg-[#17243A] active:scale-95 transition-all shrink-0"
            >
              <ArrowLeft size={21} strokeWidth={2.2} />
            </button>
            <h1 className="font-display text-base sm:text-lg font-bold text-[#0F2747] dark:text-[#F1F5F9] truncate">
              {mode === 'math' ? 'Verified Math Solver' : 'AI Syllabus Tutor'}
            </h1>
          </div>

          {messages.length > 0 && (
            <button
              type="button"
              onClick={() =>
                setMessagesByMode((prev) => ({ ...prev, [mode]: [] }))
              }
              aria-label="Clear chat"
              className="min-h-[36px] px-2.5 rounded-xl bg-white dark:bg-[#17243A] border border-slate-200 dark:border-[#293950] text-xs font-semibold text-slate-600 dark:text-[#A7B4C7] hover:dark:text-[#F1F5F9] hover:dark:bg-[#111C2E] inline-flex items-center gap-1 active:scale-95 shrink-0"
            >
              <Trash2 size={13} />
              <span>Clear</span>
            </button>
          )}
        </div>
      </header>

      <div className="flex-1 max-w-xl w-full mx-auto px-4 pt-3 pb-4 flex flex-col gap-3">
        {/* Mode Switcher: Syllabus Tutor vs BCAM112 Math Solver */}
        <div
          role="tablist"
          aria-label="AI Learning Mode"
          className="grid grid-cols-2 gap-1 p-1 rounded-2xl bg-slate-200/75 dark:bg-[#111C2E] border border-transparent dark:border-[#293950] select-none"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'tutor'}
            onClick={() => handleModeSwitch('tutor')}
            className={`min-h-[42px] px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
              mode === 'tutor'
                ? 'bg-white dark:bg-[#19365F] text-[#0F2747] dark:text-[#F1F5F9] shadow-xs'
                : 'text-slate-600 dark:text-[#A7B4C7] hover:text-slate-900 dark:hover:text-[#F1F5F9]'
            }`}
          >
            <Sparkles size={14} />
            <span>Syllabus Tutor</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={mode === 'math'}
            onClick={() => handleModeSwitch('math')}
            className={`min-h-[42px] px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
              mode === 'math'
                ? 'bg-white dark:bg-[#19365F] text-[#0F2747] dark:text-[#F1F5F9] shadow-xs'
                : 'text-slate-600 dark:text-[#A7B4C7] hover:text-slate-900 dark:hover:text-[#F1F5F9]'
            }`}
          >
            <Calculator size={14} />
            <span>Math Solver (BCAM112)</span>
          </button>
        </div>

        {/* Subject / Unit / Topic Context Selector */}
        <section className="bg-white dark:bg-[#17243A] rounded-2xl p-3.5 border border-slate-100 dark:border-[#293950] shadow-xs space-y-2.5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <div>
              <label
                htmlFor="ai-subject-select"
                className="block text-[11px] font-bold text-slate-500 dark:text-[#A7B4C7] mb-1"
              >
                Subject Context
              </label>
              <select
                id="ai-subject-select"
                value={selectedSubjectId}
                onChange={(e) => {
                  setSelectedSubjectId(e.target.value);
                  setSelectedUnitId('');
                  setSelectedTopicId('');
                }}
                className="w-full min-h-[40px] px-2.5 rounded-xl bg-[#F6F8FC] dark:bg-[#111C2E] border border-slate-200 dark:border-[#293950] text-xs font-semibold text-slate-900 dark:text-[#F1F5F9] focus:outline-none focus:ring-2 focus:ring-[#0F2747] dark:focus:ring-[#73A8FF]"
              >
                <option value="">All Sem 1 Subjects (General)</option>
                {orderedSubjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.code} · {s.title}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="ai-unit-select"
                className="block text-[11px] font-bold text-slate-500 dark:text-[#A7B4C7] mb-1"
              >
                Unit (Optional)
              </label>
              <select
                id="ai-unit-select"
                disabled={!selectedSubjectId || units.length === 0}
                value={selectedUnitId}
                onChange={(e) => {
                  setSelectedUnitId(e.target.value);
                  setSelectedTopicId('');
                }}
                className="w-full min-h-[40px] px-2.5 rounded-xl bg-[#F6F8FC] dark:bg-[#111C2E] border border-slate-200 dark:border-[#293950] text-xs font-semibold text-slate-900 dark:text-[#F1F5F9] disabled:opacity-50 focus:outline-none focus:ring-2 focus:ring-[#0F2747] dark:focus:ring-[#73A8FF]"
              >
                <option value="">
                  {selectedSubjectId ? 'All Units' : 'Select a subject first'}
                </option>
                {units.map((u) => (
                  <option key={u.id} value={u.id}>
                    Unit {u.unit_number}: {u.title}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {selectedUnitId && topics.length > 0 && (
            <div>
              <label
                htmlFor="ai-topic-select"
                className="block text-[11px] font-bold text-slate-500 dark:text-[#A7B4C7] mb-1"
              >
                Specific Topic (Optional)
              </label>
              <select
                id="ai-topic-select"
                value={selectedTopicId}
                onChange={(e) => setSelectedTopicId(e.target.value)}
                className="w-full min-h-[40px] px-2.5 rounded-xl bg-[#F6F8FC] dark:bg-[#111C2E] border border-slate-200 dark:border-[#293950] text-xs font-semibold text-slate-900 dark:text-[#F1F5F9] focus:outline-none focus:ring-2 focus:ring-[#0F2747] dark:focus:ring-[#73A8FF]"
              >
                <option value="">All Topics in Unit ({topics.length})</option>
                {topics.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.order_index}. {t.title}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Grounding Status Indicator */}
          <div className="flex items-center justify-between gap-2 text-[11px] pt-0.5">
            {notesLoading ? (
              <span className="inline-flex items-center gap-1.5 text-slate-500 dark:text-[#A7B4C7]">
                <Loader2 size={12} className="animate-spin" />
                <span>Loading approved FWU syllabus notes...</span>
              </span>
            ) : notesCount > 0 ? (
              <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-700 dark:text-emerald-300">
                <BookOpenCheck size={13} />
                <span>
                  Syllabus Grounded · {notesCount} published{' '}
                  {notesCount === 1 ? 'note' : 'notes'} attached
                </span>
              </span>
            ) : (
              <span className="text-slate-500 dark:text-[#A7B4C7]">
                {selectedUnitId
                  ? 'No published notes found in this unit — supplementary explanations will be badged.'
                  : 'Select a Subject & Unit to ground answers in published FWU notes.'}
              </span>
            )}
          </div>
        </section>

        {/* Quick-Action Chips */}
        {mode === 'tutor' ? (
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5 select-none">
            {TUTOR_QUICK_CHIPS.map((chip) => (
              <button
                key={chip.label}
                type="button"
                disabled={sending}
                onClick={() => {
                  if (chip.prefillOnly) {
                    setInputText(chip.prompt + ' ');
                  } else {
                    void sendPrompt(chip.prompt, chip.preset);
                  }
                }}
                className="min-h-[36px] px-3 rounded-xl bg-white dark:bg-[#17243A] border border-slate-200 dark:border-[#293950] text-xs font-semibold text-[#0F2747] dark:text-[#73A8FF] hover:bg-blue-50 dark:hover:bg-[#19365F]/70 active:scale-95 transition-all whitespace-nowrap shrink-0 disabled:opacity-50"
              >
                {chip.label}
              </button>
            ))}
          </div>
        ) : (
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5 select-none">
            {MATH_PRESETS.map((preset) => (
              <button
                key={preset.label}
                type="button"
                disabled={sending}
                onClick={() => void sendPrompt(preset.prompt)}
                className="min-h-[36px] px-3 rounded-full bg-white dark:bg-[#17243A] border border-blue-200 dark:border-[#293950] text-xs font-semibold text-blue-700 dark:text-[#73A8FF] hover:bg-blue-50 dark:hover:bg-[#19365F]/70 active:scale-95 transition-all whitespace-nowrap shrink-0 disabled:opacity-50"
              >
                {preset.label}
              </button>
            ))}
          </div>
        )}

        {/* Conversation Feed */}
        <div className="flex-1 min-w-0 space-y-3">
          {messages.length === 0 && !sending && (
            <div className="bg-white dark:bg-[#17243A] rounded-3xl p-5 border border-slate-100 dark:border-[#293950] shadow-xs text-center space-y-2.5">
              <div
                className={`h-12 w-12 rounded-2xl mx-auto flex items-center justify-center ${
                  mode === 'math'
                    ? 'bg-blue-50 dark:bg-[#111C2E] text-blue-600 dark:text-[#73A8FF]'
                    : 'bg-violet-50 dark:bg-[#111C2E] text-violet-600 dark:text-[#73A8FF]'
                }`}
              >
                {mode === 'math' ? (
                  <Calculator size={22} />
                ) : (
                  <Sparkles size={22} />
                )}
              </div>
              <h2 className="font-display text-base font-bold text-slate-900 dark:text-[#F1F5F9]">
                {mode === 'math'
                  ? 'BCAM112 Step-by-Step Math Solver'
                  : 'Ask Your FWU BCA Syllabus Tutor'}
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-[#A7B4C7] leading-relaxed max-w-md mx-auto">
                {mode === 'math'
                  ? 'Solve Truth Tables, Sets, Matrices, Determinants, Vectors, and Combinatorics with structured steps, formula explanations, and deterministic verification.'
                  : 'Ask any question across BCAN111–BCAC115. Responses prioritize your approved syllabus notes and clearly mark any supplementary material.'}
              </p>
            </div>
          )}

          {messages.map((msg) => {
            if (msg.role === 'user') {
              return (
                <div key={msg.id} className="flex justify-end">
                  <div className="max-w-[85%] rounded-2xl rounded-br-sm px-4 py-3 bg-[#0F2747] dark:bg-[#19365F] dark:border dark:border-[#335688] text-white dark:text-[#F1F5F9] text-sm leading-relaxed shadow-xs select-text">
                    {msg.text}
                  </div>
                </div>
              );
            }

            // Math Solver Card (supports both streamed conceptual Markdown & structured verified output)
            if (msg.mode === 'math') {
              const hasStructuredPayload = Boolean(
                msg.given ||
                  msg.finalAnswer ||
                  (msg.steps && msg.steps.length > 0)
              );

              if (msg.isStreaming && !hasStructuredPayload && !msg.text && !msg.error) {
                return (
                  <article
                    key={msg.id}
                    className="bg-white dark:bg-[#17243A] rounded-3xl p-4 sm:p-5 border border-slate-100 dark:border-[#293950] shadow-sm flex items-center gap-2.5 text-xs font-semibold text-slate-600 dark:text-[#A7B4C7]"
                  >
                    <Loader2
                      size={16}
                      className="animate-spin text-[#0F2747] dark:text-[#73A8FF] shrink-0"
                    />
                    <span>Solving step-by-step...</span>
                  </article>
                );
              }

              if (!hasStructuredPayload) {
                return (
                  <article
                    key={msg.id}
                    className="min-w-0 max-w-full overflow-hidden bg-white dark:bg-[#17243A] rounded-3xl p-4 sm:p-5 border border-slate-100 dark:border-[#293950] shadow-sm space-y-3"
                  >
                    {!msg.error && (
                      <div className="flex items-center justify-between flex-wrap gap-1.5">
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#EBF1F9] dark:bg-[#19365F] text-[#0F2747] dark:text-[#73A8FF] px-2.5 py-0.5 text-[11px] font-bold">
                          <Calculator size={12} />
                          <span>Math Mentor (BCAM112)</span>
                        </span>
                        {msg.isStreaming && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-400 dark:text-[#A7B4C7]">
                            <Loader2 size={11} className="animate-spin" />
                            <span>Streaming</span>
                          </span>
                        )}
                      </div>
                    )}

                    {msg.text && <AiMarkdownRenderer markdown={msg.text} />}

                    {msg.error && (
                      <div
                        role="alert"
                        className="rounded-2xl p-3.5 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 space-y-2.5"
                      >
                        <div className="flex items-start gap-2.5 text-xs sm:text-sm text-rose-700 dark:text-rose-200">
                          <AlertCircle size={16} className="shrink-0 mt-0.5" />
                          <p className="leading-relaxed select-text break-words">
                            {msg.error}
                          </p>
                        </div>
                        {msg.retryPayload && (
                          <button
                            type="button"
                            disabled={sending}
                            onClick={() => void handleRetryMessage(msg)}
                            className="inline-flex items-center gap-1.5 min-h-[36px] px-3.5 rounded-xl bg-white dark:bg-[#17243A] border border-rose-200 dark:border-rose-700 text-xs font-bold text-rose-700 dark:text-rose-200 hover:bg-rose-100/70 dark:hover:bg-rose-900/40 active:scale-95 transition-all disabled:opacity-50"
                          >
                            <RotateCcw size={13} />
                            <span>Retry</span>
                          </button>
                        )}
                      </div>
                    )}
                  </article>
                );
              }

              if (msg.error) {
                return (
                  <article
                    key={msg.id}
                    role="alert"
                    className="bg-white dark:bg-[#17243A] rounded-3xl p-4 sm:p-5 border border-rose-200 dark:border-rose-800/70 shadow-sm space-y-3"
                  >
                    <div className="flex items-start gap-2.5 text-xs sm:text-sm text-rose-700 dark:text-rose-300">
                      <AlertCircle size={16} className="shrink-0 mt-0.5" />
                      <p className="leading-relaxed select-text break-words">
                        {msg.error}
                      </p>
                    </div>
                    {msg.retryPayload && (
                      <button
                        type="button"
                        disabled={sending}
                        onClick={() => void handleRetryMessage(msg)}
                        className="inline-flex items-center gap-1.5 min-h-[36px] px-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 text-xs font-bold text-rose-700 dark:text-rose-200 hover:bg-rose-100 dark:hover:bg-rose-950 active:scale-95 transition-all disabled:opacity-50"
                      >
                        <RotateCcw size={13} />
                        <span>Retry</span>
                      </button>
                    )}
                  </article>
                );
              }

              const isVerified = Boolean(msg.verification?.verified);
              return (
                <article
                  key={msg.id}
                  className="min-w-0 max-w-full overflow-hidden bg-white dark:bg-[#17243A] rounded-3xl p-4 sm:p-5 border border-slate-100 dark:border-[#293950] shadow-sm space-y-3.5"
                >
                  {/* Badges Row */}
                  <div className="flex items-center flex-wrap gap-1.5">
                    {msg.topicCategory && (
                      <span className="rounded-full bg-[#EBF1F9] dark:bg-[#19365F] text-[#0F2747] dark:text-[#73A8FF] px-2.5 py-0.5 text-[11px] font-bold">
                        {msg.topicCategory}
                      </span>
                    )}
                    {isVerified && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 px-2.5 py-0.5 text-[11px] font-bold">
                        <ShieldCheck size={12} />
                        <span>
                          Verified by {msg.verification?.method}
                        </span>
                      </span>
                    )}
                    {msg.includesBeyondSyllabus && (
                      <span className="rounded-full bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-200 border border-amber-200 dark:border-amber-800 px-2.5 py-0.5 text-[11px] font-semibold">
                        Beyond Syllabus / Supplementary
                      </span>
                    )}
                  </div>

                  {/* 1. Given */}
                  <div className="rounded-2xl p-3 bg-[#F6F8FC] dark:bg-[#111C2E] border border-transparent dark:border-[#293950] space-y-1">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-[#A7B4C7]">
                      Given
                    </p>
                    <p className="text-xs sm:text-sm text-slate-800 dark:text-[#F1F5F9] select-text">
                      {msg.given}
                    </p>
                  </div>

                  {/* 2. Formula / Concept */}
                  {msg.formulaOrConcept && (
                    <div className="rounded-2xl p-3 bg-blue-50/70 dark:bg-[#111C2E] border border-blue-100 dark:border-[#293950] space-y-1">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-blue-700 dark:text-[#73A8FF]">
                        Formula / Concept
                      </p>
                      <p className="text-xs sm:text-sm text-slate-800 dark:text-[#F1F5F9] select-text">
                        {msg.formulaOrConcept}
                      </p>
                    </div>
                  )}

                  {/* 3. Step-by-Step Working */}
                  {msg.steps && msg.steps.length > 0 && (
                    <div className="space-y-2">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-[#A7B4C7]">
                        Step-by-Step Working
                      </p>
                      <ol className="space-y-2">
                        {msg.steps.map((step, idx) => (
                          <li
                            key={idx}
                            className="flex items-start gap-2.5 text-xs sm:text-sm text-slate-700 dark:text-[#F1F5F9] leading-relaxed select-text"
                          >
                            <span className="h-5 w-5 rounded-md bg-[#EBF1F9] dark:bg-[#19365F] text-[#0F2747] dark:text-[#73A8FF] font-mono-code text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                              {idx + 1}
                            </span>
                            <span className="flex-1">{step}</span>
                          </li>
                        ))}
                      </ol>
                    </div>
                  )}

                  {/* Deterministic Truth Table Preview if available */}
                  {msg.verification?.truthTable && (
                    <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-[#293950]">
                      <table className="w-full text-center font-mono-code text-xs">
                        <thead className="bg-[#0F2747] dark:bg-[#19365F] text-white dark:text-[#F1F5F9]">
                          <tr>
                            {msg.verification.truthTable.headers.map(
                              (h, i) => (
                                <th key={i} className="px-3 py-2 font-bold">
                                  {h}
                                </th>
                              )
                            )}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-[#293950]">
                          {msg.verification.truthTable.rows.map((row, rIdx) => (
                            <tr
                              key={rIdx}
                              className={
                                rIdx % 2 === 0
                                  ? 'bg-white dark:bg-[#111C2E]'
                                  : 'bg-slate-50/50 dark:bg-[#17243A]'
                              }
                            >
                              {row.map((cell, cIdx) => (
                                <td
                                  key={cIdx}
                                  className={`px-3 py-1.5 font-semibold ${
                                    cIdx === row.length - 1
                                      ? cell === 'T'
                                        ? 'text-emerald-700 dark:text-emerald-300 bg-emerald-50/50 dark:bg-emerald-950/50'
                                        : 'text-rose-700 dark:text-rose-300 bg-rose-50/50 dark:bg-rose-950/50'
                                      : 'text-slate-700 dark:text-[#F1F5F9]'
                                  }`}
                                >
                                  {cell}
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}

                  {/* 4. Verified Final Answer */}
                  <div
                    className={`rounded-2xl p-3.5 border space-y-1 ${
                      isVerified
                        ? 'bg-emerald-50/80 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800'
                        : 'bg-[#F6F8FC] dark:bg-[#111C2E] border-slate-200 dark:border-[#293950]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p
                        className={`text-[11px] font-bold uppercase tracking-wider flex items-center gap-1 ${
                          isVerified
                            ? 'text-emerald-800 dark:text-emerald-300'
                            : 'text-[#0F2747] dark:text-[#73A8FF]'
                        }`}
                      >
                        {isVerified && <CheckCircle2 size={13} />}
                        <span>
                          {isVerified
                            ? 'Verified Final Answer'
                            : 'Final Answer'}
                        </span>
                      </p>
                      {isVerified && msg.verification?.computedValue && (
                        <span className="font-mono-code text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
                          {msg.verification.computedValue}
                        </span>
                      )}
                    </div>
                    <p className="font-mono-code text-sm font-bold text-slate-900 dark:text-[#F1F5F9] select-text">
                      {msg.finalAnswer}
                    </p>
                  </div>
                </article>
              );
            }

            // Streaming / ChatGPT-style AI Tutor Message Card
            return (
              <article
                key={msg.id}
                className="min-w-0 max-w-full overflow-hidden bg-white dark:bg-[#17243A] rounded-3xl p-4 sm:p-5 border border-slate-100 dark:border-[#293950] shadow-sm space-y-3"
              >
                {/* Grounding / Context Header */}
                {!msg.error && (
                  <div className="flex items-center justify-between flex-wrap gap-1.5">
                    {msg.includesBeyondSyllabus ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-200 border border-amber-200 dark:border-amber-800 px-2.5 py-0.5 text-[11px] font-bold">
                        <AlertCircle size={12} />
                        <span>Beyond Syllabus / Supplementary</span>
                      </span>
                    ) : notesCount > 0 ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 px-2.5 py-0.5 text-[11px] font-bold">
                        <BookOpenCheck size={12} />
                        <span>Aligned with FWU Syllabus</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#EBF1F9] dark:bg-[#19365F] text-[#0F2747] dark:text-[#73A8FF] px-2.5 py-0.5 text-[11px] font-bold">
                        <Sparkles size={12} />
                        <span>Smart Learning AI</span>
                      </span>
                    )}

                    {msg.isStreaming && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-400 dark:text-[#A7B4C7]">
                        <Loader2 size={11} className="animate-spin" />
                        <span>Streaming</span>
                      </span>
                    )}
                  </div>
                )}

                {msg.includesBeyondSyllabus && msg.beyondSyllabusSummary && (
                  <p className="text-[11px] text-amber-800 dark:text-amber-300 bg-amber-50/70 dark:bg-amber-950/30 rounded-xl px-3 py-1.5">
                    {msg.beyondSyllabusSummary}
                  </p>
                )}

                {msg.isStreaming && !msg.text && !msg.error && (
                  <div className="flex items-center gap-2.5 py-1 text-xs font-medium text-slate-500 dark:text-[#A7B4C7]">
                    <Loader2
                      size={15}
                      className="animate-spin text-[#0F2747] dark:text-[#73A8FF]"
                    />
                    <span>
                      {msg.studyPreset === 'quiz_5'
                        ? 'Building 5-question quiz...'
                        : msg.studyPreset === 'flashcards'
                          ? 'Preparing active-recall flashcards...'
                          : 'Searching web & drafting exam-ready answer...'}
                    </span>
                  </div>
                )}

                {msg.text && <AiMarkdownRenderer markdown={msg.text} />}

                {msg.error && (
                  <div
                    role="alert"
                    className="rounded-2xl p-3.5 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 space-y-2.5"
                  >
                    <div className="flex items-start gap-2 text-xs sm:text-sm text-rose-700 dark:text-rose-200">
                      <AlertCircle size={16} className="shrink-0 mt-0.5" />
                      <p className="leading-relaxed select-text break-words">
                        {msg.error}
                      </p>
                    </div>
                    {msg.retryPayload && (
                      <button
                        type="button"
                        disabled={sending}
                        onClick={() => void handleRetryMessage(msg)}
                        className="inline-flex items-center gap-1.5 min-h-[36px] px-3.5 rounded-xl bg-white dark:bg-[#17243A] border border-rose-200 dark:border-rose-700 text-xs font-bold text-rose-700 dark:text-rose-200 hover:bg-rose-100/70 dark:hover:bg-rose-900/40 active:scale-95 transition-all disabled:opacity-50"
                      >
                        <RotateCcw size={13} />
                        <span>Retry</span>
                      </button>
                    )}
                  </div>
                )}

                {msg.quizQuestions && msg.quizQuestions.length > 0 && (
                  <AiQuizBlock questions={msg.quizQuestions} />
                )}

                {msg.flashcards && msg.flashcards.length > 0 && (
                  <AiFlashcardDeck cards={msg.flashcards} />
                )}

                {msg.sources && msg.sources.length > 0 && (
                  <div className="pt-2.5 border-t border-slate-100 dark:border-[#293950] space-y-2">
                    <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-[#A7B4C7]">
                      <Globe size={12} className="text-[#0F2747] dark:text-[#73A8FF]" />
                      <span>Sources</span>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {msg.sources.map((src, srcIdx) => (
                        <a
                          key={src.uri || srcIdx}
                          href={src.uri}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 max-w-full rounded-xl px-2.5 py-1.5 bg-[#F6F8FC] dark:bg-[#111C2E] hover:bg-blue-50 dark:hover:bg-[#19365F] border border-slate-200/80 dark:border-[#293950] text-[11px] font-semibold text-[#0F2747] dark:text-[#73A8FF] transition-colors"
                        >
                          <span className="truncate max-w-[200px] sm:max-w-[240px]">
                            {src.title}
                          </span>
                          <ExternalLink size={11} className="shrink-0 opacity-75" />
                        </a>
                      ))}
                    </div>
                  </div>
                )}

                {msg.followUpSuggestions &&
                  msg.followUpSuggestions.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {msg.followUpSuggestions.map((sug, sIdx) => (
                        <button
                          key={sIdx}
                          type="button"
                          disabled={sending}
                          onClick={() => void sendPrompt(sug)}
                          className="text-left rounded-xl px-2.5 py-1.5 bg-[#F6F8FC] dark:bg-[#111C2E] hover:bg-blue-50 dark:hover:bg-[#19365F] text-[11px] font-semibold text-[#0F2747] dark:text-[#73A8FF] border border-slate-200/70 dark:border-[#293950] transition-colors"
                        >
                          {sug}
                        </button>
                      ))}
                    </div>
                  )}
              </article>
            );
          })}

          <div ref={bottomRef} />
        </div>

        {/* Sticky Bottom Prompt Input */}
        <form
          onSubmit={handleSubmit}
          className="sticky bottom-2 z-10 bg-white dark:bg-[#17243A] rounded-2xl p-2 border border-slate-200/90 dark:border-[#293950] shadow-md flex items-end gap-2"
        >
          <textarea
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                void sendPrompt(inputText);
              }
            }}
            rows={2}
            placeholder={
              mode === 'math'
                ? 'Enter a truth table, matrix, determinant, vector, set, or combinatorics problem...'
                : 'Ask anything about this unit or paste a mistake to check...'
            }
            aria-label="Ask AI Tutor"
            className="flex-1 min-w-0 px-2.5 py-2 bg-transparent text-sm text-slate-900 dark:text-[#F1F5F9] placeholder:text-slate-400 dark:placeholder:text-[#A7B4C7]/65 resize-none focus:outline-none"
          />
          <button
            type="submit"
            disabled={sending || !inputText.trim()}
            aria-label="Send message"
            className="min-h-[44px] min-w-[44px] rounded-xl bg-[#0F2747] dark:bg-[#19365F] text-white dark:text-[#F1F5F9] flex items-center justify-center hover:bg-[#163661] dark:hover:bg-[#22477B] active:scale-95 transition-all disabled:opacity-45 shrink-0"
          >
            <Send size={17} />
          </button>
        </form>
      </div>
    </div>
  );
}
