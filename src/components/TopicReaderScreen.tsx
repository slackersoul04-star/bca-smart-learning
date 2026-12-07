import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  BookOpen,
  BookOpenCheck,
  BookOpenText,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ClipboardCheck,
  Clock,
  Download,
  Flag,
  Highlighter,
  Layers,
  Lightbulb,
  ListChecks,
  ListTree,
  RotateCcw,
  Search,
  Share2,
  Sparkles,
  WifiOff,
  X,
  XCircle,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  usePublishedContent,
  useTopicQuestions,
} from '../hooks/useAcademicData';
import type {
  AiStudyPreset,
  OfflineNoteRecord,
  QuestionOptionKey,
  ReaderFontSize,
  Subject,
  Topic,
  TopicMasteryStatus,
  TopicQuestion,
  Unit,
} from '../types/academic';
import {
  countMarkdownMatches,
  extractMarkdownHeadings,
  MarkdownRenderer,
  splitTopicMarkdown,
  stripMarkdownFormatting,
} from './MarkdownRenderer';
import { ReportContentModal } from './ReportContentModal';
import {
  EmptyStateCard,
  LoadingListSkeleton,
  SupabaseErrorCard,
} from './StatusViews';
import { TopicStatusBadge } from './TopicStatusBadge';

type ReaderTab = 'notes' | 'examples' | 'questions';

interface TopicReaderScreenProps {
  subject: Subject;
  unit: Unit;
  topic: Topic;
  prevTopic: Topic | null;
  nextTopic: Topic | null;
  isCompleted: boolean;
  topicStatus: TopicMasteryStatus;
  isBookmarked: boolean;
  offlineNote?: OfflineNoteRecord;
  highlightedTexts: string[];
  fontSize: ReaderFontSize;
  readingMode: boolean;
  onChangeFontSize: (size: ReaderFontSize) => void;
  onToggleReadingMode: () => void;
  onBack: () => void;
  onToggleBookmark: () => Promise<{ error: string | null }>;
  onSaveOfflineNote: (bodyMarkdown: string) => void;
  onRemoveOfflineNote: () => void;
  onAddHighlight: (text: string) => boolean;
  onRecordStudySeconds: (seconds: number) => void;
  onAskAi: (
    selectedSnippet?: string,
    options?: {
      studyPreset?: AiStudyPreset;
      autoSend?: boolean;
      prefetchedSyllabusNotes?: string;
    }
  ) => void;
  onMarkCompleted: () => Promise<{ error: string | null }>;
  onOpenPrevTopic: (topic: Topic) => void;
  onOpenNextTopic: (topic: Topic) => void;
}

const FONT_SIZE_OPTIONS: {
  id: ReaderFontSize;
  shortLabel: string;
  ariaLabel: string;
}[] = [
  { id: 'small', shortLabel: 'S', ariaLabel: 'Small font size' },
  { id: 'medium', shortLabel: 'M', ariaLabel: 'Medium font size' },
  { id: 'large', shortLabel: 'L', ariaLabel: 'Large font size' },
];

const OPTION_KEYS: QuestionOptionKey[] = ['A', 'B', 'C', 'D'];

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

export function TopicReaderScreen({
  subject,
  unit,
  topic,
  prevTopic,
  nextTopic,
  isCompleted,
  topicStatus,
  isBookmarked,
  offlineNote,
  highlightedTexts,
  fontSize,
  readingMode,
  onChangeFontSize,
  onToggleReadingMode,
  onBack,
  onToggleBookmark,
  onSaveOfflineNote,
  onRemoveOfflineNote,
  onAddHighlight,
  onRecordStudySeconds,
  onAskAi,
  onMarkCompleted,
  onOpenPrevTopic,
  onOpenNextTopic,
}: TopicReaderScreenProps) {
  const { content, loading, error, refetch } = usePublishedContent(topic.id);
  const {
    questions,
    loading: questionsLoading,
    error: questionsError,
    refetch: refetchQuestions,
  } = useTopicQuestions(topic.id);

  const [activeTab, setActiveTab] = useState<ReaderTab>('notes');
  const [selectedAnswers, setSelectedAnswers] = useState<
    Record<string, QuestionOptionKey>
  >({});
  const [actionError, setActionError] = useState<string | null>(null);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [completing, setCompleting] = useState(false);

  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [highlightMode, setHighlightMode] = useState(false);
  const [selectedTextDraft, setSelectedTextDraft] = useState<string | null>(
    null
  );
  const [tocOpen, setTocOpen] = useState(false);
  const [reportModalOpen, setReportModalOpen] = useState(false);

  const topAnchorRef = useRef<HTMLDivElement>(null);
  const recordStudyRef = useRef(onRecordStudySeconds);
  recordStudyRef.current = onRecordStudySeconds;

  useEffect(() => {
    setActiveTab('notes');
    setSelectedAnswers({});
    setActionError(null);
    setStatusNotice(null);
    setSearchOpen(false);
    setSearchQuery('');
    setHighlightMode(false);
    setSelectedTextDraft(null);
    setTocOpen(false);
    setReportModalOpen(false);
  }, [topic.id]);

  // Track active reading time in 15-second increments while tab is visible
  useEffect(() => {
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        recordStudyRef.current(15);
      }
    }, 15000);
    return () => window.clearInterval(timer);
  }, [topic.id]);

  // Clear transient status notices
  useEffect(() => {
    if (!statusNotice) return;
    const t = window.setTimeout(() => setStatusNotice(null), 2600);
    return () => window.clearTimeout(t);
  }, [statusNotice]);

  const resolvedMarkdown =
    content?.body_markdown || offlineNote?.bodyMarkdown || '';
  const isOfflineSaved = Boolean(offlineNote);
  const isUsingOfflineFallback = Boolean(
    (!content?.body_markdown || error) && offlineNote?.bodyMarkdown
  );

  const { notesMarkdown, examplesMarkdown } = useMemo(() => {
    if (!resolvedMarkdown) {
      return { notesMarkdown: '', examplesMarkdown: '' };
    }
    return splitTopicMarkdown(resolvedMarkdown);
  }, [resolvedMarkdown]);

  const effectiveNotesMarkdown = notesMarkdown || resolvedMarkdown;

  const noteHeadings = useMemo(
    () => extractMarkdownHeadings(effectiveNotesMarkdown),
    [effectiveNotesMarkdown]
  );

  const readingTimeMinutes = useMemo(() => {
    if (!resolvedMarkdown) return 1;
    const words = stripMarkdownFormatting(resolvedMarkdown)
      .split(/\s+/)
      .filter(Boolean).length;
    return Math.max(1, Math.ceil(words / 180));
  }, [resolvedMarkdown]);

  const lastUpdatedLabel = useMemo(() => {
    const raw = content?.published_at || content?.created_at;
    if (!raw) return null;
    const d = new Date(raw);
    if (Number.isNaN(d.getTime())) return null;
    return d.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  }, [content?.created_at, content?.published_at]);

  const totalSearchMatches = useMemo(() => {
    if (!searchQuery.trim() || !resolvedMarkdown) return 0;
    return (
      countMarkdownMatches(effectiveNotesMarkdown, searchQuery) +
      countMarkdownMatches(examplesMarkdown, searchQuery)
    );
  }, [effectiveNotesMarkdown, examplesMarkdown, resolvedMarkdown, searchQuery]);

  const mcqQuestions = useMemo(
    () => questions.filter((q) => Boolean(q.correct_option && q.option_a)),
    [questions]
  );

  const answeredCount = mcqQuestions.filter((q) =>
    Boolean(selectedAnswers[q.id])
  ).length;
  const correctCount = mcqQuestions.filter(
    (q) =>
      q.correct_option &&
      selectedAnswers[q.id] &&
      selectedAnswers[q.id].toUpperCase() === q.correct_option.toUpperCase()
  ).length;

  const switchTab = (tab: ReaderTab) => {
    setActiveTab(tab);
    setSelectedTextDraft(null);
    topAnchorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleSelectOption = (questionId: string, option: QuestionOptionKey) => {
    setSelectedAnswers((prev) => {
      if (prev[questionId]) return prev;
      return { ...prev, [questionId]: option };
    });
  };

  const handleBookmarkClick = async () => {
    setActionError(null);
    const res = await onToggleBookmark();
    if (res.error) {
      setActionError(res.error);
    } else {
      setStatusNotice(
        isBookmarked ? 'Removed from bookmarks' : 'Topic bookmarked'
      );
    }
  };

  const handleToggleOffline = () => {
    if (isOfflineSaved) {
      onRemoveOfflineNote();
      setStatusNotice('Removed from offline storage');
      return;
    }
    if (!resolvedMarkdown) {
      setActionError('Notes are not loaded yet to save offline.');
      return;
    }
    onSaveOfflineNote(resolvedMarkdown);
    setStatusNotice('Saved for offline reading');
  };

  const handleShareNote = async () => {
    setActionError(null);
    const plainPreview = resolvedMarkdown
      ? stripMarkdownFormatting(effectiveNotesMarkdown).slice(0, 420)
      : '';
    const shareTitle = `${subject.code} · Unit ${unit.unit_number}: ${topic.title}`;
    const shareBody = `${shareTitle}\n\n${plainPreview}${
      plainPreview.length >= 420 ? '...' : ''
    }\n\n— Shared from BCA Smart Learning (FWU Sem 1)`;

    try {
      if (typeof navigator !== 'undefined' && navigator.share) {
        await navigator.share({
          title: shareTitle,
          text: shareBody,
        });
        setStatusNotice('Note shared');
        return;
      }
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        return;
      }
    }

    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard) {
        await navigator.clipboard.writeText(shareBody);
        setStatusNotice('Note summary copied to clipboard');
      } else {
        setActionError('Sharing is not supported in this browser.');
      }
    } catch {
      setActionError('Could not copy note to clipboard.');
    }
  };

  const handleSaveHighlightText = (rawText: string) => {
    const cleaned = rawText.trim();
    if (cleaned.length < 4) return;
    const added = onAddHighlight(cleaned);
    setStatusNotice(
      added
        ? 'Saved to Highlighted Definitions'
        : 'Already in Highlighted Definitions'
    );
    setSelectedTextDraft(null);
    window.getSelection()?.removeAllRanges();
  };

  const handleSelectionCapture = () => {
    if (highlightMode) return;
    const selection = window.getSelection()?.toString().trim() ?? '';
    if (selection.length >= 3 && selection.length <= 800) {
      setSelectedTextDraft(selection);
    } else if (!selection) {
      setSelectedTextDraft(null);
    }
  };

  const handleAskAiAboutSelection = (snippet: string) => {
    const cleaned = snippet.trim();
    if (!cleaned) return;
    setSelectedTextDraft(null);
    window.getSelection()?.removeAllRanges();
    onAskAi(`Explain this excerpt from the notes:\n"${cleaned}"`);
  };

  const handleScrollToHeading = (headingId: string) => {
    document
      .getElementById(headingId)
      ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleMarkCompletedClick = async () => {
    if (isCompleted || completing) return;
    setActionError(null);
    setCompleting(true);
    const res = await onMarkCompleted();
    setCompleting(false);
    if (res.error) {
      setActionError(res.error);
    }
  };

  const questionTextSizeClass =
    fontSize === 'small'
      ? 'text-sm'
      : fontSize === 'large'
        ? 'text-[17px]'
        : 'text-[15px]';

  return (
    <div
      ref={topAnchorRef}
      className={`min-h-full flex flex-col transition-colors duration-200 ${
        readingMode
          ? 'bg-[#FBF8F1] dark:bg-[#0B1220]'
          : 'bg-[#F6F8FC] dark:bg-[#0B1220]'
      }`}
    >
      {/* Compact Single-Row Sticky Top Bar */}
      <header
        className={`sticky top-0 z-20 backdrop-blur-md border-b border-slate-200/60 dark:border-[#293950] select-none transition-colors duration-200 ${
          readingMode
            ? 'bg-[#FBF8F1]/95 dark:bg-[#0B1220]/95'
            : 'bg-[#F6F8FC]/95 dark:bg-[#0B1220]/95'
        }`}
      >
        <div className="max-w-xl mx-auto px-3 sm:px-4 h-14 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 min-w-0 flex-1">
            <button
              type="button"
              onClick={onBack}
              aria-label="Back to topics"
              className="min-h-[44px] min-w-[44px] -ml-1.5 rounded-xl flex items-center justify-center text-[#0F2747] dark:text-[#F1F5F9] hover:bg-white/80 dark:hover:bg-[#17243A] active:scale-95 transition-all shrink-0"
            >
              <ArrowLeft size={21} strokeWidth={2.2} />
            </button>

            <h1 className="font-display text-sm sm:text-base font-bold text-[#0F2747] dark:text-[#F1F5F9] truncate">
              {topic.title}
            </h1>
          </div>

          {/* Top Bar Controls: S/M/L Font Size + Reading Mode + Bookmark */}
          <div className="flex items-center gap-1.5 shrink-0">
            <div
              role="group"
              aria-label="Font size"
              className="inline-flex items-center p-0.5 rounded-xl bg-white/90 dark:bg-[#111C2E] border border-slate-200/80 dark:border-[#293950] shadow-xs"
            >
              {FONT_SIZE_OPTIONS.map((opt) => {
                const active = fontSize === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onChangeFontSize(opt.id)}
                    aria-label={opt.ariaLabel}
                    aria-pressed={active}
                    className={`min-h-[34px] min-w-[28px] px-1.5 rounded-lg text-[11px] font-bold transition-all whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-[#0F2747] dark:bg-[#19365F] text-white dark:text-[#F1F5F9] shadow-xs'
                        : 'text-slate-600 dark:text-[#A7B4C7] hover:text-slate-900 dark:hover:text-[#F1F5F9]'
                    }`}
                  >
                    {opt.shortLabel}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={onToggleReadingMode}
              aria-pressed={readingMode}
              aria-label="Distraction-free reading mode"
              title="Distraction-free reading mode"
              className={`min-h-[40px] min-w-[40px] px-2 sm:px-2.5 rounded-xl flex items-center justify-center gap-1.5 text-xs font-semibold border transition-all active:scale-95 whitespace-nowrap shrink-0 ${
                readingMode
                  ? 'bg-[#0F2747] dark:bg-[#19365F] text-white dark:text-[#F1F5F9] border-transparent dark:border-[#73A8FF]/50 shadow-xs'
                  : 'bg-white/90 dark:bg-[#17243A] text-slate-700 dark:text-[#F1F5F9] border-slate-200/80 dark:border-[#293950]'
              }`}
            >
              <BookOpen size={16} />
              <span className="hidden sm:inline">
                {readingMode ? 'Focus On' : 'Focus'}
              </span>
            </button>

            <button
              type="button"
              onClick={handleBookmarkClick}
              aria-label={isBookmarked ? 'Remove bookmark' : 'Bookmark topic'}
              aria-pressed={isBookmarked}
              title={isBookmarked ? 'Saved to bookmarks' : 'Save bookmark'}
              className={`min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center border transition-all active:scale-95 shrink-0 ${
                isBookmarked
                  ? 'bg-amber-100 dark:bg-amber-950/70 text-amber-600 dark:text-amber-300 border-amber-200 dark:border-amber-800'
                  : 'bg-white/90 dark:bg-[#17243A] text-slate-600 dark:text-[#A7B4C7] border-slate-200/80 dark:border-[#293950]'
              }`}
            >
              <Bookmark
                size={17}
                className={isBookmarked ? 'fill-current' : ''}
              />
            </button>
          </div>
        </div>
      </header>

      <article className="flex-1 max-w-xl w-full mx-auto px-4 pt-3 pb-6 space-y-3.5">
        {actionError && (
          <div
            role="alert"
            className="rounded-2xl p-3 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900 text-xs text-rose-700 dark:text-rose-300"
          >
            {actionError}
          </div>
        )}

        {statusNotice && (
          <div
            role="status"
            className="rounded-2xl px-3.5 py-2.5 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-xs font-semibold text-emerald-800 dark:text-emerald-200 flex items-center gap-2"
          >
            <CheckCircle2 size={14} className="shrink-0" />
            <span>{statusNotice}</span>
          </div>
        )}

        {/* Topic Title & Unboxed Metadata */}
        <div className="space-y-1.5">
          {!readingMode && (
            <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-[#A7B4C7]">
              <div className="flex items-center gap-1.5 font-mono-code font-semibold">
                <span>{subject.code}</span>
                <span aria-hidden="true">·</span>
                <span>Unit {unit.unit_number}</span>
              </div>

              <div className="flex items-center gap-2">
                {isUsingOfflineFallback && (
                  <span className="inline-flex items-center gap-1 font-semibold text-blue-700 dark:text-[#73A8FF]">
                    <WifiOff size={12} />
                    <span>Offline</span>
                  </span>
                )}
                <TopicStatusBadge status={topicStatus} compact />
              </div>
            </div>
          )}

          <h2 className="font-display text-lg sm:text-xl font-bold text-slate-900 dark:text-[#F1F5F9] leading-snug text-balance">
            {topic.title}
          </h2>
        </div>

        {/* Phase 4 Reader Action Bar: Offline Save, Share Note, Inline Search, Highlight Definitions */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5 select-none">
          <button
            type="button"
            onClick={handleToggleOffline}
            disabled={!resolvedMarkdown && !isOfflineSaved}
            aria-pressed={isOfflineSaved}
            className={`min-h-[38px] px-3 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 transition-all active:scale-95 whitespace-nowrap shrink-0 disabled:opacity-50 ${
              isOfflineSaved
                ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300'
                : 'bg-white dark:bg-[#17243A] border-slate-200/80 dark:border-[#293950] text-slate-700 dark:text-[#F1F5F9] hover:bg-slate-50 dark:hover:bg-[#19365F]'
            }`}
          >
            {isOfflineSaved ? <Check size={14} /> : <Download size={14} />}
            <span>{isOfflineSaved ? 'Offline Saved' : 'Save Offline'}</span>
          </button>

          <button
            type="button"
            onClick={() => void handleShareNote()}
            className="min-h-[38px] px-3 rounded-xl border bg-white dark:bg-[#17243A] border-slate-200/80 dark:border-[#293950] text-xs font-semibold text-slate-700 dark:text-[#F1F5F9] hover:bg-slate-50 dark:hover:bg-[#19365F] inline-flex items-center gap-1.5 transition-all active:scale-95 whitespace-nowrap shrink-0"
          >
            <Share2 size={14} />
            <span>Share</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setSearchOpen((prev) => {
                if (prev) setSearchQuery('');
                return !prev;
              });
            }}
            aria-pressed={searchOpen}
            className={`min-h-[38px] px-3 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 transition-all active:scale-95 whitespace-nowrap shrink-0 ${
              searchOpen
                ? 'bg-[#0F2747] dark:bg-[#19365F] border-transparent dark:border-[#73A8FF]/50 text-white dark:text-[#F1F5F9] shadow-xs'
                : 'bg-white dark:bg-[#17243A] border-slate-200/80 dark:border-[#293950] text-slate-700 dark:text-[#F1F5F9] hover:bg-slate-50 dark:hover:bg-[#19365F]'
            }`}
          >
            <Search size={14} />
            <span>Search</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setHighlightMode((prev) => !prev);
              setSelectedTextDraft(null);
            }}
            aria-pressed={highlightMode}
            className={`min-h-[38px] px-3 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 transition-all active:scale-95 whitespace-nowrap shrink-0 ${
              highlightMode
                ? 'bg-amber-500 border-transparent text-white shadow-xs'
                : 'bg-white dark:bg-[#17243A] border-slate-200/80 dark:border-[#293950] text-slate-700 dark:text-[#F1F5F9] hover:bg-slate-50 dark:hover:bg-[#19365F]'
            }`}
          >
            <Highlighter size={14} />
            <span>{highlightMode ? 'Tap to Save' : 'Highlight'}</span>
          </button>

          <button
            type="button"
            onClick={() => onAskAi()}
            className="min-h-[38px] px-3 rounded-xl border bg-violet-50 dark:bg-[#19365F] border-violet-200 dark:border-[#293950] text-xs font-semibold text-violet-700 dark:text-[#73A8FF] hover:bg-violet-100 dark:hover:bg-[#22477B] inline-flex items-center gap-1.5 transition-all active:scale-95 whitespace-nowrap shrink-0"
          >
            <Sparkles size={14} />
            <span>Ask AI</span>
          </button>
        </div>

        {/* One-Tap AI Study Kit: Smart Notes, 5-Question Quiz, Flashcards, Question Bank */}
        {!readingMode && (
          <section
            aria-label="One-tap AI study tools"
            className="rounded-2xl p-2.5 bg-white dark:bg-[#17243A] border border-slate-200/80 dark:border-[#293950] shadow-xs space-y-2 select-none"
          >
            <div className="flex items-center justify-between px-1">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#0F2747] dark:text-[#73A8FF]">
                <Sparkles size={12} />
                <span>One-Tap AI Study Kit</span>
              </span>
              <span className="text-[11px] font-medium text-slate-400 dark:text-[#A7B4C7]">
                Grounded in this topic
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
              <button
                type="button"
                onClick={() =>
                  onAskAi(
                    `Generate Smart Notes for "${topic.title}" (${subject.code} · Unit ${unit.unit_number}).`,
                    {
                      studyPreset: 'smart_notes',
                      autoSend: true,
                      prefetchedSyllabusNotes: resolvedMarkdown || undefined,
                    }
                  )
                }
                className="min-h-[40px] px-2.5 rounded-xl bg-[#F6F8FC] dark:bg-[#111C2E] border border-slate-200/80 dark:border-[#293950] hover:bg-blue-50 dark:hover:bg-[#19365F] text-xs font-semibold text-[#0F2747] dark:text-[#F1F5F9] inline-flex items-center justify-center gap-1.5 transition-all active:scale-95 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F2747] dark:focus-visible:ring-[#73A8FF]"
              >
                <Sparkles
                  size={14}
                  className="text-blue-600 dark:text-[#73A8FF] shrink-0"
                />
                <span>Smart Notes</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  onAskAi(
                    `Generate a 5-question MCQ quiz on "${topic.title}" (${subject.code} · Unit ${unit.unit_number}).`,
                    {
                      studyPreset: 'quiz_5',
                      autoSend: true,
                      prefetchedSyllabusNotes: resolvedMarkdown || undefined,
                    }
                  )
                }
                className="min-h-[40px] px-2.5 rounded-xl bg-[#F6F8FC] dark:bg-[#111C2E] border border-slate-200/80 dark:border-[#293950] hover:bg-emerald-50 dark:hover:bg-[#19365F] text-xs font-semibold text-[#0F2747] dark:text-[#F1F5F9] inline-flex items-center justify-center gap-1.5 transition-all active:scale-95 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F2747] dark:focus-visible:ring-[#73A8FF]"
              >
                <ListChecks
                  size={14}
                  className="text-emerald-600 dark:text-emerald-400 shrink-0"
                />
                <span>5-Question Quiz</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  onAskAi(
                    `Create active-recall flashcards for "${topic.title}" (${subject.code} · Unit ${unit.unit_number}).`,
                    {
                      studyPreset: 'flashcards',
                      autoSend: true,
                      prefetchedSyllabusNotes: resolvedMarkdown || undefined,
                    }
                  )
                }
                className="min-h-[40px] px-2.5 rounded-xl bg-[#F6F8FC] dark:bg-[#111C2E] border border-slate-200/80 dark:border-[#293950] hover:bg-amber-50 dark:hover:bg-[#19365F] text-xs font-semibold text-[#0F2747] dark:text-[#F1F5F9] inline-flex items-center justify-center gap-1.5 transition-all active:scale-95 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F2747] dark:focus-visible:ring-[#73A8FF]"
              >
                <Layers
                  size={14}
                  className="text-amber-600 dark:text-amber-400 shrink-0"
                />
                <span>Flashcards</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  onAskAi(
                    `Generate an FWU exam Question Bank (1, 5, and 10 marks) for "${topic.title}" (${subject.code} · Unit ${unit.unit_number}).`,
                    {
                      studyPreset: 'question_bank',
                      autoSend: true,
                      prefetchedSyllabusNotes: resolvedMarkdown || undefined,
                    }
                  )
                }
                className="min-h-[40px] px-2.5 rounded-xl bg-[#F6F8FC] dark:bg-[#111C2E] border border-slate-200/80 dark:border-[#293950] hover:bg-violet-50 dark:hover:bg-[#19365F] text-xs font-semibold text-[#0F2747] dark:text-[#F1F5F9] inline-flex items-center justify-center gap-1.5 transition-all active:scale-95 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F2747] dark:focus-visible:ring-[#73A8FF]"
              >
                <BookOpenCheck
                  size={14}
                  className="text-violet-600 dark:text-[#73A8FF] shrink-0"
                />
                <span>Question Bank</span>
              </button>
            </div>
          </section>
        )}

        {/* Inline Search Bar */}
        {searchOpen && (
          <div className="rounded-2xl p-2.5 bg-white dark:bg-[#17243A] border border-slate-200/80 dark:border-[#293950] shadow-xs flex items-center gap-2">
            <Search size={15} className="text-slate-400 dark:text-[#A7B4C7] ml-1.5 shrink-0" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search inside this note..."
              autoFocus
              aria-label="Search inside topic note"
              className="flex-1 min-w-0 bg-transparent text-sm text-slate-900 dark:text-[#F1F5F9] placeholder:text-slate-400 dark:placeholder:text-[#A7B4C7]/65 focus:outline-none"
            />
            {searchQuery.trim() && (
              <span className="font-mono-code text-[11px] font-semibold text-slate-500 dark:text-[#A7B4C7] tabular-nums whitespace-nowrap shrink-0">
                {totalSearchMatches}{' '}
                {totalSearchMatches === 1 ? 'match' : 'matches'}
              </span>
            )}
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSearchOpen(false);
              }}
              aria-label="Close search"
              className="h-8 w-8 rounded-lg flex items-center justify-center text-slate-400 dark:text-[#A7B4C7] hover:text-slate-700 dark:hover:text-[#F1F5F9] hover:bg-slate-100 dark:hover:bg-[#111C2E] shrink-0"
            >
              <X size={15} />
            </button>
          </div>
        )}

        {/* Highlight Mode Guidance Banner */}
        {highlightMode && (
          <div className="rounded-2xl px-3.5 py-2.5 bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 flex items-center justify-between gap-2 text-xs text-amber-900 dark:text-amber-200">
            <div className="flex items-center gap-2 min-w-0">
              <Highlighter size={14} className="shrink-0" />
              <span>
                Tap any paragraph or bullet point below to save it as a
                Highlighted Definition.
              </span>
            </div>
            <button
              type="button"
              onClick={() => setHighlightMode(false)}
              className="font-bold text-amber-800 dark:text-amber-100 whitespace-nowrap shrink-0"
            >
              Done
            </button>
          </div>
        )}

        {/* Selection-Based Floating Ask AI + Save Highlight Bar */}
        {selectedTextDraft && !highlightMode && (
          <div className="fixed bottom-20 left-1/2 -translate-x-1/2 w-[calc(100%-2rem)] max-w-lg z-30 rounded-2xl p-3 bg-white/95 dark:bg-[#17243A]/95 backdrop-blur-md border border-slate-200 dark:border-[#293950] shadow-xl shadow-slate-900/15 space-y-2.5">
            <div className="flex items-start justify-between gap-2">
              <p className="text-xs text-slate-700 dark:text-[#F1F5F9] line-clamp-2 flex-1 min-w-0 italic">
                “{selectedTextDraft}”
              </p>
              <button
                type="button"
                onClick={() => setSelectedTextDraft(null)}
                aria-label="Dismiss selection actions"
                className="h-7 w-7 rounded-lg flex items-center justify-center text-slate-400 dark:text-[#A7B4C7] hover:text-slate-700 dark:hover:text-[#F1F5F9] hover:bg-slate-100 dark:hover:bg-[#111C2E] shrink-0"
              >
                <X size={14} />
              </button>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleAskAiAboutSelection(selectedTextDraft)}
                className="flex-1 min-h-[36px] px-3 rounded-xl bg-violet-600 hover:bg-violet-700 dark:bg-[#19365F] dark:hover:bg-[#22477B] dark:border dark:border-[#3A5A8C] text-white dark:text-[#73A8FF] text-xs font-bold inline-flex items-center justify-center gap-1.5 active:scale-95 transition-all"
              >
                <Sparkles size={13} />
                <span>Ask AI</span>
              </button>
              <button
                type="button"
                onClick={() => handleSaveHighlightText(selectedTextDraft)}
                className="flex-1 min-h-[36px] px-3 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 active:scale-95 transition-all"
              >
                <Highlighter size={13} />
                <span>Save Highlight</span>
              </button>
            </div>
          </div>
        )}

        {/* 3 Interactive Reader Chain Tabs: Notes -> Examples -> Questions */}
        <div
          role="tablist"
          aria-label="Topic study sections"
          className="grid grid-cols-3 gap-1 p-1 rounded-2xl bg-slate-200/75 dark:bg-[#111C2E] dark:border dark:border-[#293950] select-none"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'notes'}
            onClick={() => switchTab('notes')}
            className={`min-h-[44px] px-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-all whitespace-nowrap shrink-0 ${
              activeTab === 'notes'
                ? 'bg-white dark:bg-[#19365F] text-[#0F2747] dark:text-[#F1F5F9] shadow-xs'
                : 'text-slate-600 dark:text-[#A7B4C7] hover:text-slate-900 dark:hover:text-[#F1F5F9]'
            }`}
          >
            <BookOpenText size={15} className="shrink-0" />
            <span>Notes</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'examples'}
            onClick={() => switchTab('examples')}
            className={`min-h-[44px] px-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-all whitespace-nowrap shrink-0 ${
              activeTab === 'examples'
                ? 'bg-white dark:bg-[#19365F] text-[#0F2747] dark:text-[#F1F5F9] shadow-xs'
                : 'text-slate-600 dark:text-[#A7B4C7] hover:text-slate-900 dark:hover:text-[#F1F5F9]'
            }`}
          >
            <Lightbulb size={15} className="shrink-0" />
            <span>Examples</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'questions'}
            onClick={() => switchTab('questions')}
            className={`min-h-[44px] px-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-all whitespace-nowrap shrink-0 ${
              activeTab === 'questions'
                ? 'bg-white dark:bg-[#19365F] text-[#0F2747] dark:text-[#F1F5F9] shadow-xs'
                : 'text-slate-600 dark:text-[#A7B4C7] hover:text-slate-900 dark:hover:text-[#F1F5F9]'
            }`}
          >
            <ClipboardCheck size={15} className="shrink-0" />
            <span className="tabular-nums">
              Questions{questions.length > 0 ? ` (${questions.length})` : ''}
            </span>
          </button>
        </div>

        {/* TAB 1: NOTES & DEFINITIONS */}
        {activeTab === 'notes' && (
          <div
            role="tabpanel"
            onMouseUp={handleSelectionCapture}
            onTouchEnd={handleSelectionCapture}
            className="space-y-4"
          >
            {loading && !isUsingOfflineFallback ? (
              <LoadingListSkeleton count={2} />
            ) : error && !isUsingOfflineFallback ? (
              <SupabaseErrorCard
                error={error}
                onRetry={refetch}
                contextLabel="topic notes"
              />
            ) : !resolvedMarkdown ? (
              <EmptyStateCard
                title="Notes coming soon"
                description={`Published study notes for "${topic.title}" are not available yet.`}
                actionLabel={
                  questions.length > 0
                    ? 'Try Practice Questions'
                    : 'Back to Topics'
                }
                onAction={() =>
                  questions.length > 0 ? switchTab('questions') : onBack()
                }
              />
            ) : (
              <section
                className={`rounded-3xl p-5 shadow-sm border space-y-5 transition-colors duration-200 ${
                  readingMode
                    ? 'bg-[#FFFDF8] dark:bg-[#17243A] border-amber-200/50 dark:border-[#293950]'
                    : 'bg-white dark:bg-[#17243A] border-slate-100 dark:border-[#293950]'
                }`}
              >
                {/* Notes Metadata: Reading Time & Last Updated Date */}
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-[#293950] text-xs text-slate-500 dark:text-[#A7B4C7]">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#F6F8FC] dark:bg-[#111C2E] dark:border dark:border-[#293950] font-semibold text-[#0F2747] dark:text-[#73A8FF] tabular-nums">
                    <Clock size={13} />
                    <span>{readingTimeMinutes} min read</span>
                  </span>
                  {lastUpdatedLabel && (
                    <span className="inline-flex items-center gap-1.5 font-medium tabular-nums">
                      <Calendar size={13} />
                      <span>Updated {lastUpdatedLabel}</span>
                    </span>
                  )}
                </div>

                {/* Collapsible Table of Contents */}
                {noteHeadings.length > 0 && (
                  <div className="rounded-2xl bg-[#F6F8FC] dark:bg-[#111C2E] border border-slate-200/70 dark:border-[#293950] overflow-hidden select-none">
                    <button
                      type="button"
                      onClick={() => setTocOpen((prev) => !prev)}
                      aria-expanded={tocOpen}
                      className="w-full px-4 py-3 flex items-center justify-between gap-2 text-xs font-bold text-[#0F2747] dark:text-[#73A8FF] hover:bg-slate-100/80 dark:hover:bg-[#19365F]/60 transition-colors"
                    >
                      <span className="inline-flex items-center gap-2">
                        <ListTree size={15} />
                        <span>Table of Contents</span>
                        <span className="px-1.5 py-0.5 rounded-md bg-white dark:bg-[#17243A] text-[10px] font-mono-code text-slate-500 dark:text-[#A7B4C7] tabular-nums">
                          {noteHeadings.length}
                        </span>
                      </span>
                      {tocOpen ? (
                        <ChevronUp size={16} className="text-slate-400 dark:text-[#A7B4C7]" />
                      ) : (
                        <ChevronDown size={16} className="text-slate-400 dark:text-[#A7B4C7]" />
                      )}
                    </button>

                    {tocOpen && (
                      <nav
                        aria-label="Notes table of contents"
                        className="px-3 pb-3 pt-1 border-t border-slate-200/60 dark:border-[#293950] space-y-1"
                      >
                        {noteHeadings.map((heading) => (
                          <button
                            key={heading.id}
                            type="button"
                            onClick={() => handleScrollToHeading(heading.id)}
                            className={`w-full text-left py-1.5 px-2.5 rounded-xl text-xs font-medium text-slate-700 dark:text-[#F1F5F9] hover:bg-white dark:hover:bg-[#17243A] hover:text-[#0F2747] dark:hover:text-[#73A8FF] transition-colors flex items-center gap-2 ${
                              heading.level >= 3 ? 'pl-6' : ''
                            }`}
                          >
                            <span
                              aria-hidden="true"
                              className="h-1.5 w-1.5 rounded-full bg-[#0F2747]/40 dark:bg-[#73A8FF]/70 shrink-0"
                            />
                            <span className="truncate">{heading.text}</span>
                          </button>
                        ))}
                      </nav>
                    )}
                  </div>
                )}

                <div className="space-y-3">
                  <div className="flex items-center gap-2 text-xs font-bold text-slate-500 dark:text-[#A7B4C7]">
                    <BookOpenText size={14} />
                    <span>Notes &amp; Definitions</span>
                  </div>

                  <MarkdownRenderer
                    markdown={effectiveNotesMarkdown}
                    fontSize={fontSize}
                    readingMode={readingMode}
                    searchQuery={searchQuery}
                    highlightedTexts={highlightedTexts}
                    highlightMode={highlightMode}
                    onHighlightText={handleSaveHighlightText}
                  />
                </div>
              </section>
            )}

            {(!loading || isUsingOfflineFallback) &&
              (!error || isUsingOfflineFallback) && (
                <button
                  type="button"
                  onClick={() => switchTab('examples')}
                  className="w-full min-h-[48px] rounded-2xl px-4 py-3 bg-white dark:bg-[#17243A] border border-slate-200/80 dark:border-[#293950] shadow-xs text-[#0F2747] dark:text-[#73A8FF] hover:bg-slate-50 dark:hover:bg-[#19365F] active:scale-[0.98] transition-all flex items-center justify-between gap-3 text-sm font-semibold select-none"
                >
                  <span>Next: Solved Examples</span>
                  <ArrowRight size={17} className="shrink-0" />
                </button>
              )}
          </div>
        )}

        {/* TAB 2: SOLVED EXAMPLES */}
        {activeTab === 'examples' && (
          <div
            role="tabpanel"
            onMouseUp={handleSelectionCapture}
            onTouchEnd={handleSelectionCapture}
            className="space-y-4"
          >
            {loading && !isUsingOfflineFallback ? (
              <LoadingListSkeleton count={2} />
            ) : error && !isUsingOfflineFallback ? (
              <SupabaseErrorCard
                error={error}
                onRetry={refetch}
                contextLabel="solved examples"
              />
            ) : !resolvedMarkdown ? (
              <EmptyStateCard
                title="Examples coming soon"
                description={`Solved examples for "${topic.title}" have not been published yet.`}
                actionLabel={
                  questions.length > 0
                    ? 'Go to Practice Questions'
                    : 'Back to Notes'
                }
                onAction={() =>
                  switchTab(questions.length > 0 ? 'questions' : 'notes')
                }
              />
            ) : !examplesMarkdown ? (
              <EmptyStateCard
                title="No solved examples yet"
                description="This topic currently covers definitions and core notes. Practice with topic questions next."
                actionLabel="Go to Practice Questions"
                onAction={() => switchTab('questions')}
              />
            ) : (
              <section
                className={`rounded-3xl p-5 shadow-sm border space-y-4 transition-colors duration-200 ${
                  readingMode
                    ? 'bg-[#FFFDF8] dark:bg-[#17243A] border-amber-200/50 dark:border-[#293950]'
                    : 'bg-white dark:bg-[#17243A] border-slate-100 dark:border-[#293950]'
                }`}
              >
                <div className="flex items-center gap-2 text-xs font-bold text-amber-700 dark:text-amber-300">
                  <Lightbulb size={15} />
                  <span>Solved Examples</span>
                </div>

                <MarkdownRenderer
                  markdown={examplesMarkdown}
                  fontSize={fontSize}
                  readingMode={readingMode}
                  searchQuery={searchQuery}
                  highlightedTexts={highlightedTexts}
                  highlightMode={highlightMode}
                  onHighlightText={handleSaveHighlightText}
                />
              </section>
            )}

            {(!loading || isUsingOfflineFallback) &&
              (!error || isUsingOfflineFallback) && (
                <button
                  type="button"
                  onClick={() => switchTab('questions')}
                  className="w-full min-h-[48px] rounded-2xl px-4 py-3 bg-white dark:bg-[#17243A] border border-slate-200/80 dark:border-[#293950] shadow-xs text-[#0F2747] dark:text-[#73A8FF] hover:bg-slate-50 dark:hover:bg-[#19365F] active:scale-[0.98] transition-all flex items-center justify-between gap-3 text-sm font-semibold select-none"
                >
                  <span>
                    Next: Topic Practice Questions
                    {questions.length > 0 ? ` (${questions.length})` : ''}
                  </span>
                  <ArrowRight size={17} className="shrink-0" />
                </button>
              )}
          </div>
        )}

        {/* TAB 3: TOPIC PRACTICE QUESTIONS */}
        {activeTab === 'questions' && (
          <div role="tabpanel" className="space-y-4">
            {questionsLoading ? (
              <LoadingListSkeleton count={2} />
            ) : questionsError ? (
              <SupabaseErrorCard
                error={questionsError}
                onRetry={refetchQuestions}
                contextLabel="practice questions"
              />
            ) : questions.length === 0 ? (
              <EmptyStateCard
                title="No practice questions yet"
                description={`Topic practice MCQs for "${topic.title}" are being prepared.`}
                actionLabel="Back to Notes"
                onAction={() => switchTab('notes')}
              />
            ) : (
              <>
                {answeredCount > 0 && (
                  <div className="rounded-2xl px-4 py-3 bg-white dark:bg-[#17243A] border border-slate-200/80 dark:border-[#293950] flex items-center justify-between gap-3">
                    <div className="text-xs font-semibold text-slate-700 dark:text-[#F1F5F9] tabular-nums">
                      Score: {correctCount} / {questions.length} Correct
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedAnswers({})}
                      className="inline-flex items-center gap-1.5 min-h-[36px] px-3 rounded-xl bg-slate-100 dark:bg-[#111C2E] dark:border dark:border-[#293950] text-xs font-semibold text-slate-700 dark:text-[#F1F5F9] hover:bg-slate-200 dark:hover:bg-[#19365F] active:scale-95 transition-all"
                    >
                      <RotateCcw size={13} />
                      <span>Reset</span>
                    </button>
                  </div>
                )}

                {mcqQuestions.map((question, qIdx) => {
                  const chosenOption = selectedAnswers[question.id];
                  const isAnswered = Boolean(chosenOption);
                  const normalizedCorrect = (
                    question.correct_option ?? 'A'
                  ).toUpperCase() as QuestionOptionKey;

                  return (
                    <section
                      key={question.id}
                      className={`rounded-3xl p-5 shadow-sm border space-y-4 ${
                        readingMode
                          ? 'bg-[#FFFDF8] dark:bg-[#17243A] border-amber-200/50 dark:border-[#293950]'
                          : 'bg-white dark:bg-[#17243A] border-slate-100 dark:border-[#293950]'
                      }`}
                    >
                      {/* Clean Unboxed Question Metadata */}
                      <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-[#A7B4C7] tabular-nums">
                        <span className="font-semibold text-[#0F2747] dark:text-[#73A8FF]">
                          Question {qIdx + 1} of {mcqQuestions.length}
                        </span>
                        <div className="flex items-center gap-1.5">
                          {question.difficulty && (
                            <span>{question.difficulty}</span>
                          )}
                          {question.difficulty && question.marks != null && (
                            <span aria-hidden="true">·</span>
                          )}
                          {question.marks != null && (
                            <span>
                              {question.marks}{' '}
                              {question.marks === 1 ? 'Mark' : 'Marks'}
                            </span>
                          )}
                        </div>
                      </div>

                      <h3
                        className={`font-semibold text-slate-900 dark:text-[#F1F5F9] leading-relaxed select-text ${questionTextSizeClass}`}
                      >
                        {question.question_text}
                      </h3>

                      {/* Options A - D */}
                      <div className="space-y-2.5">
                        {OPTION_KEYS.map((key) => {
                          const optionText = getOptionText(question, key);
                          const isSelected = chosenOption === key;
                          const isCorrectOption = normalizedCorrect === key;

                          let containerStyle =
                            'bg-[#F6F8FC] dark:bg-[#111C2E] border-slate-200/80 dark:border-[#293950] text-slate-800 dark:text-[#F1F5F9] hover:bg-slate-100 dark:hover:bg-[#19365F]/65';
                          let letterStyle =
                            'bg-white dark:bg-[#17243A] text-[#0F2747] dark:text-[#73A8FF] border border-slate-200 dark:border-[#293950]';

                          if (isAnswered) {
                            if (isCorrectOption) {
                              containerStyle =
                                'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-500 dark:border-emerald-500 text-emerald-950 dark:text-emerald-100';
                              letterStyle =
                                'bg-emerald-600 text-white border-emerald-600';
                            } else if (isSelected) {
                              containerStyle =
                                'bg-rose-50 dark:bg-rose-950/60 border-rose-500 dark:border-rose-500 text-rose-950 dark:text-rose-100';
                              letterStyle =
                                'bg-rose-600 text-white border-rose-600';
                            } else {
                              containerStyle =
                                'bg-[#F6F8FC]/60 dark:bg-[#111C2E]/50 border-slate-200/60 dark:border-[#293950]/70 text-slate-500 dark:text-[#A7B4C7] opacity-70';
                            }
                          }

                          return (
                            <button
                              key={key}
                              type="button"
                              disabled={isAnswered}
                              onClick={() =>
                                handleSelectOption(question.id, key)
                              }
                              className={`w-full min-h-[48px] text-left rounded-2xl px-3.5 py-3 border transition-all duration-150 flex items-center justify-between gap-3 active:scale-[0.99] disabled:active:scale-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F2747] dark:focus-visible:ring-[#73A8FF] ${containerStyle}`}
                            >
                              <div className="flex items-start gap-3 min-w-0 flex-1">
                                <span
                                  className={`h-7 w-7 rounded-lg font-mono-code text-xs font-bold flex items-center justify-center shrink-0 mt-0.5 ${letterStyle}`}
                                >
                                  {key}
                                </span>
                                <span
                                  className={`leading-snug break-words ${questionTextSizeClass}`}
                                >
                                  {optionText}
                                </span>
                              </div>

                              {isAnswered && isCorrectOption && (
                                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-300 shrink-0 whitespace-nowrap">
                                  <CheckCircle2 size={16} />
                                  <span>Correct</span>
                                </span>
                              )}
                              {isAnswered && isSelected && !isCorrectOption && (
                                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-rose-700 dark:text-rose-300 shrink-0 whitespace-nowrap">
                                  <XCircle size={16} />
                                  <span>Incorrect</span>
                                </span>
                              )}
                            </button>
                          );
                        })}
                      </div>

                      {/* Immediate Explanation Reveal */}
                      {isAnswered && (
                        <div className="rounded-2xl p-4 bg-[#F6F8FC] dark:bg-[#111C2E] border border-slate-200/70 dark:border-[#293950] space-y-1.5">
                          <div className="flex items-center gap-1.5 text-xs font-bold text-[#0F2747] dark:text-[#73A8FF]">
                            <Lightbulb size={14} />
                            <span>Explanation</span>
                          </div>
                          <p className="text-xs sm:text-sm text-slate-700 dark:text-[#F1F5F9] leading-relaxed select-text">
                            {question.explanation ||
                              `The correct option is ${normalizedCorrect}.`}
                          </p>
                        </div>
                      )}
                    </section>
                  );
                })}
              </>
            )}
          </div>
        )}

        {/* Subtle Report Issue Action */}
        {!readingMode && (
          <div className="flex items-center justify-between gap-3 px-1 pt-1 select-none">
            <span className="text-xs text-slate-400 dark:text-[#A7B4C7]">
              Spot an error or missing example?
            </span>
            <button
              type="button"
              onClick={() => setReportModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold text-slate-500 dark:text-[#A7B4C7] hover:text-rose-600 dark:hover:text-rose-400 hover:bg-white dark:hover:bg-[#17243A] transition-colors"
            >
              <Flag size={13} />
              <span>Report Issue</span>
            </button>
          </div>
        )}

        {/* Previous & Next Topic Navigation */}
        {(!loading || isUsingOfflineFallback) &&
          (!error || isUsingOfflineFallback) &&
          !readingMode &&
          (prevTopic || nextTopic) && (
            <div
              className={`grid gap-2.5 select-none ${
                prevTopic && nextTopic ? 'grid-cols-2' : 'grid-cols-1'
              }`}
            >
              {prevTopic && (
                <button
                  type="button"
                  onClick={() => onOpenPrevTopic(prevTopic)}
                  className="min-h-[54px] rounded-2xl px-3.5 py-2.5 bg-white dark:bg-[#17243A] border border-slate-100 dark:border-[#293950] shadow-sm text-left hover:bg-slate-50 dark:hover:bg-[#19365F] active:scale-[0.98] transition-all flex items-center gap-2.5 min-w-0"
                >
                  <ArrowLeft
                    size={16}
                    className="text-[#0F2747] dark:text-[#73A8FF] shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400 dark:text-[#A7B4C7]">
                      Previous Topic
                    </p>
                    <p className="text-xs sm:text-sm font-semibold text-slate-800 dark:text-[#F1F5F9] truncate">
                      {prevTopic.title}
                    </p>
                  </div>
                </button>
              )}

              {nextTopic && (
                <button
                  type="button"
                  onClick={() => onOpenNextTopic(nextTopic)}
                  className="min-h-[54px] rounded-2xl px-3.5 py-2.5 bg-white dark:bg-[#17243A] border border-slate-100 dark:border-[#293950] shadow-sm text-right hover:bg-slate-50 dark:hover:bg-[#19365F] active:scale-[0.98] transition-all flex items-center justify-end gap-2.5 min-w-0"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400 dark:text-[#A7B4C7]">
                      Next Topic
                    </p>
                    <p className="text-xs sm:text-sm font-semibold text-slate-800 dark:text-[#F1F5F9] truncate">
                      {nextTopic.title}
                    </p>
                  </div>
                  <ArrowRight
                    size={16}
                    className="text-[#0F2747] dark:text-[#73A8FF] shrink-0"
                  />
                </button>
              )}
            </div>
          )}
      </article>

      {/* Pinned Bottom "Mark Topic Completed" Bar */}
      {(!loading || isUsingOfflineFallback) &&
        (!error || isUsingOfflineFallback) && (
          <div
            className={`sticky bottom-0 z-10 bg-gradient-to-t pt-3 pb-4 px-4 select-none ${
              readingMode
                ? 'from-[#FBF8F1] via-[#FBF8F1]/95 to-transparent dark:from-[#0B1220] dark:via-[#0B1220]/95'
                : 'from-[#F6F8FC] via-[#F6F8FC]/95 to-transparent dark:from-[#0B1220] dark:via-[#0B1220]/95'
            }`}
          >
            <div className="max-w-xl mx-auto">
              <button
                type="button"
                onClick={handleMarkCompletedClick}
                disabled={isCompleted || completing}
                className={`w-full min-h-[50px] rounded-2xl px-5 py-3 flex items-center justify-center gap-2 text-sm sm:text-base font-semibold transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F2747] dark:focus-visible:ring-[#73A8FF] ${
                  isCompleted
                    ? 'bg-emerald-600 text-white shadow-sm cursor-default'
                    : 'bg-[#0F2747] dark:bg-[#19365F] dark:border dark:border-[#335688] text-white dark:text-[#F1F5F9] hover:bg-[#163661] dark:hover:bg-[#22477B] shadow-md shadow-[#0F2747]/20 active:scale-[0.98]'
                }`}
              >
                <CheckCircle2 size={19} />
                <span>
                  {completing
                    ? 'Saving...'
                    : isCompleted
                      ? 'Topic Completed'
                      : 'Mark Topic Completed'}
                </span>
              </button>
            </div>
          </div>
        )}

      <ReportContentModal
        open={reportModalOpen}
        subjectCode={subject.code}
        topic={topic}
        onClose={() => setReportModalOpen(false)}
        onSubmitted={() =>
          setStatusNotice('Report submitted. Thank you for helping improve these notes!')
        }
      />
    </div>
  );
}
