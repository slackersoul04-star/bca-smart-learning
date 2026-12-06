import {
  AlertCircle,
  ArrowLeft,
  BookOpenCheck,
  Calculator,
  CheckCircle2,
  Code2,
  Loader2,
  Send,
  ShieldCheck,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useTopics, useUnits } from '../hooks/useAcademicData';
import { sortSubjectsLogically } from '../lib/subjectVisuals';
import { supabase } from '../lib/supabase';
import type { TruthTableData } from '../lib/mathVerifier';
import type {
  ContentVersion,
  Subject,
  TutorLaunchContext,
} from '../types/academic';
import { MarkdownRenderer } from './MarkdownRenderer';

type AiMode = 'tutor' | 'math';

interface TutorMessage {
  id: string;
  role: 'user' | 'model';
  mode: AiMode;
  text: string;
  // Tutor structured fields
  includesBeyondSyllabus?: boolean;
  beyondSyllabusSummary?: string;
  csExample?: string;
  followUpSuggestions?: string[];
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

const TUTOR_QUICK_CHIPS = [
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
    label: 'Generate 3 Practice Questions',
    prompt:
      'Generate 3 exam-oriented practice questions (with answers and short explanations) on this topic.',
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

  const { units } = useUnits(selectedSubjectId || null);
  const { topics } = useTopics(selectedUnitId || null);

  const [syllabusNotes, setSyllabusNotes] = useState<string>('');
  const [notesCount, setNotesCount] = useState<number>(0);
  const [notesLoading, setNotesLoading] = useState<boolean>(false);

  const [messages, setMessages] = useState<TutorMessage[]>([]);
  const [inputText, setInputText] = useState<string>(
    initialContext?.initialPrompt ?? ''
  );
  const [sending, setSending] = useState<boolean>(false);
  const [requestError, setRequestError] = useState<string | null>(null);

  const bottomRef = useRef<HTMLDivElement>(null);

  // Sync initialContext if launched from Topic Reader or BCAM112
  useEffect(() => {
    if (!initialContext) return;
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
    if (initialContext.initialPrompt !== undefined) {
      setInputText(initialContext.initialPrompt);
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
          setSyllabusNotes('');
          setNotesCount(0);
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
  }, [selectedTopicId, selectedUnitId, topics]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, sending]);

  const selectedSubject = orderedSubjects.find(
    (s) => s.id === selectedSubjectId
  );
  const selectedUnit = units.find((u) => u.id === selectedUnitId);
  const selectedTopic = topics.find((t) => t.id === selectedTopicId);

  const handleModeSwitch = (nextMode: AiMode) => {
    setMode(nextMode);
    setRequestError(null);
    if (nextMode === 'math' && mathSubject && !selectedSubjectId) {
      setSelectedSubjectId(mathSubject.id);
    }
  };

  const sendPrompt = async (promptText: string) => {
    const cleaned = promptText.trim();
    if (!cleaned || sending) return;

    setRequestError(null);
    const userMsg: TutorMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      mode,
      text: cleaned,
    };

    const nextHistory = [...messages, userMsg]
      .filter((m) => m.mode === mode)
      .slice(-6)
      .map((m) => ({
        role: m.role,
        text: m.role === 'user' ? m.text : m.finalAnswer || m.text,
      }));

    setMessages((prev) => [...prev, userMsg]);
    setInputText('');
    setSending(true);

    try {
      const response = await fetch('/api/ai/tutor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: cleaned,
          mode,
          subjectCode: selectedSubject?.code ?? (mode === 'math' ? 'BCAM112' : ''),
          subjectTitle:
            selectedSubject?.title ??
            (mode === 'math' ? 'Basic Mathematics I' : ''),
          unitTitle: selectedUnit
            ? `Unit ${selectedUnit.unit_number}: ${selectedUnit.title}`
            : '',
          topicTitle: selectedTopic?.title ?? '',
          syllabusNotes,
          history: nextHistory.slice(0, -1),
        }),
      });

      const data = (await response.json()) as {
        error?: string;
        mode?: AiMode;
        answerMarkdown?: string;
        includesBeyondSyllabus?: boolean;
        beyondSyllabusSummary?: string;
        csExample?: string;
        followUpSuggestions?: string[];
        topicCategory?: string;
        given?: string;
        formulaOrConcept?: string;
        steps?: string[];
        finalAnswer?: string;
        verification?: TutorMessage['verification'];
      };

      if (!response.ok || data.error) {
        setRequestError(data.error || 'Could not reach AI Tutor right now.');
        setSending(false);
        return;
      }

      if (mode === 'math') {
        const mathMsg: TutorMessage = {
          id: `m-${Date.now()}`,
          role: 'model',
          mode: 'math',
          text: data.finalAnswer || '',
          includesBeyondSyllabus: data.includesBeyondSyllabus,
          topicCategory: data.topicCategory,
          given: data.given,
          formulaOrConcept: data.formulaOrConcept,
          steps: data.steps,
          finalAnswer: data.finalAnswer,
          verification: data.verification,
        };
        setMessages((prev) => [...prev, mathMsg]);
      } else {
        const tutorMsg: TutorMessage = {
          id: `m-${Date.now()}`,
          role: 'model',
          mode: 'tutor',
          text: data.answerMarkdown || '',
          includesBeyondSyllabus: data.includesBeyondSyllabus,
          beyondSyllabusSummary: data.beyondSyllabusSummary,
          csExample: data.csExample,
          followUpSuggestions: data.followUpSuggestions,
        };
        setMessages((prev) => [...prev, tutorMsg]);
      }
    } catch {
      setRequestError(
        'Network error while contacting the AI Tutor. Please verify your connection.'
      );
    } finally {
      setSending(false);
    }
  };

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
              onClick={() => setMessages([])}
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
                    void sendPrompt(chip.prompt);
                  }
                }}
                className="min-h-[36px] px-3 rounded-full bg-white dark:bg-[#17243A] border border-slate-200 dark:border-[#293950] text-xs font-semibold text-[#0F2747] dark:text-[#73A8FF] hover:bg-blue-50 dark:hover:bg-[#19365F]/70 active:scale-95 transition-all whitespace-nowrap shrink-0 disabled:opacity-50"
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
        <div className="flex-1 space-y-3">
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
                  ? 'Solve Truth Tables, Sets, Matrices, Determinants, Vectors, and Combinatorics with structured steps and deterministic mathjs verification.'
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

            // Math Solver Structured Card
            if (msg.mode === 'math') {
              const isVerified = Boolean(msg.verification?.verified);
              return (
                <article
                  key={msg.id}
                  className="bg-white dark:bg-[#17243A] rounded-3xl p-4 sm:p-5 border border-slate-100 dark:border-[#293950] shadow-sm space-y-3.5"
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

            // Syllabus-Grounded AI Tutor Message Card
            return (
              <article
                key={msg.id}
                className="bg-white dark:bg-[#17243A] rounded-3xl p-4 sm:p-5 border border-slate-100 dark:border-[#293950] shadow-sm space-y-3"
              >
                {/* Grounding Badge */}
                <div className="flex items-center flex-wrap gap-1.5">
                  {msg.includesBeyondSyllabus ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-200 border border-amber-200 dark:border-amber-800 px-2.5 py-0.5 text-[11px] font-bold">
                      <AlertCircle size={12} />
                      <span>Beyond Syllabus / Supplementary</span>
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 px-2.5 py-0.5 text-[11px] font-bold">
                      <BookOpenCheck size={12} />
                      <span>Aligned with FWU Syllabus</span>
                    </span>
                  )}
                </div>

                {msg.includesBeyondSyllabus && msg.beyondSyllabusSummary && (
                  <p className="text-[11px] text-amber-800 dark:text-amber-300 bg-amber-50/70 dark:bg-amber-950/30 rounded-xl px-3 py-1.5">
                    {msg.beyondSyllabusSummary}
                  </p>
                )}

                <MarkdownRenderer markdown={msg.text} fontSize="small" />

                {msg.csExample && (
                  <div className="rounded-2xl p-3.5 bg-[#F6F8FC] dark:bg-[#111C2E] border border-slate-200/70 dark:border-[#293950] space-y-1.5">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-[#0F2747] dark:text-[#73A8FF]">
                      <Code2 size={14} />
                      <span>Computer Science Connection</span>
                    </div>
                    <MarkdownRenderer
                      markdown={msg.csExample}
                      fontSize="small"
                    />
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

          {sending && (
            <div className="bg-white dark:bg-[#17243A] rounded-2xl p-4 border border-slate-100 dark:border-[#293950] shadow-xs flex items-center gap-2.5 text-xs font-semibold text-slate-600 dark:text-[#A7B4C7]">
              <Loader2
                size={16}
                className="animate-spin text-[#0F2747] dark:text-[#73A8FF]"
              />
              <span>
                {mode === 'math'
                  ? 'Solving & verifying with mathjs...'
                  : 'Consulting FWU syllabus notes...'}
              </span>
            </div>
          )}

          {requestError && (
            <div
              role="alert"
              className="rounded-2xl p-3.5 bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300"
            >
              {requestError}
            </div>
          )}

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
