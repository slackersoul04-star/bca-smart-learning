import {
  ArrowLeft,
  Bookmark,
  Check,
  ChevronLeft,
  ChevronRight,
  Cloud,
  Download,
  ExternalLink,
  HardDrive,
  Highlighter,
  Layers,
  RotateCw,
  Shuffle,
  Trash2,
  WifiOff,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useFlashcardStatuses } from '../hooks/useAcademicData';
import { supabase } from '../lib/supabase';
import { getSubjectVisual } from '../lib/subjectVisuals';
import type {
  FlashcardReviewStatus,
  HighlightedDefinition,
  OfflineNoteRecord,
  QuizAttempt,
  Subject,
  Topic,
  Unit,
} from '../types/academic';
import { stripMarkdownFormatting } from './MarkdownRenderer';
import { EmptyStateCard, LoadingListSkeleton } from './StatusViews';

type SavedTab = 'bookmarks' | 'offline' | 'highlights' | 'flashcards';
type FlashcardFilter =
  | 'all'
  | 'need_review'
  | 'highlight'
  | 'bookmark'
  | 'weak_quiz';

interface ResolvedBookmark {
  subject: Subject;
  unit: Unit;
  topic: Topic;
  summarySnippet?: string;
}

interface WeakQuizArea {
  key: string;
  subject: Subject;
  unit?: Unit;
  lastPercent: number;
  bestPercent: number;
  attemptsCount: number;
  unitTopics: Topic[];
}

interface FlashcardItem {
  id: string;
  source: 'highlight' | 'bookmark' | 'weak_quiz';
  sourceLabel: string;
  subject: Subject;
  unit?: Unit;
  topic?: Topic;
  frontTitle: string;
  frontPrompt: string;
  backAnswer: string;
}

interface SavedHubScreenProps {
  userId: string | null;
  subjects: Subject[];
  bookmarkedTopicIds: string[];
  offlineNotes: OfflineNoteRecord[];
  highlights: HighlightedDefinition[];
  quizAttempts: QuizAttempt[];
  onBack: () => void;
  onOpenTopic: (subject: Subject, unit: Unit, topic: Topic) => void;
  onOpenUnit?: (subject: Subject, unit: Unit) => void;
  onRemoveBookmark: (topicId: string) => Promise<{ error: string | null }>;
  onRemoveOfflineNote: (topicId: string) => void;
  onRemoveHighlight: (id: string) => void;
}

function formatSavedDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
    });
  } catch {
    return '';
  }
}

function summarizeMarkdownSnippet(markdown: string): string {
  const plain = stripMarkdownFormatting(markdown).replace(/\s+/g, ' ').trim();
  if (!plain) return '';
  if (plain.length <= 240) return plain;
  return `${plain.slice(0, 237).trimEnd()}...`;
}

export function SavedHubScreen({
  userId,
  subjects,
  bookmarkedTopicIds,
  offlineNotes,
  highlights,
  quizAttempts,
  onBack,
  onOpenTopic,
  onOpenUnit,
  onRemoveBookmark,
  onRemoveOfflineNote,
  onRemoveHighlight,
}: SavedHubScreenProps) {
  const [activeTab, setActiveTab] = useState<SavedTab>('bookmarks');
  const [bookmarks, setBookmarks] = useState<ResolvedBookmark[]>([]);
  const [bookmarksLoading, setBookmarksLoading] = useState(false);
  const [weakAreas, setWeakAreas] = useState<WeakQuizArea[]>([]);
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  const { statuses, setCardStatus } = useFlashcardStatuses(userId);
  const [flashcardFilter, setFlashcardFilter] =
    useState<FlashcardFilter>('all');
  const [cardIndex, setCardIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [shuffledOrder, setShuffledOrder] = useState<string[] | null>(null);

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Resolve bookmarked topics + published summary snippets for flashcards
  useEffect(() => {
    if (bookmarkedTopicIds.length === 0) {
      setBookmarks([]);
      return;
    }

    let active = true;
    setBookmarksLoading(true);

    const offlineMap = new Map(offlineNotes.map((n) => [n.topicId, n]));

    supabase
      .from('topics')
      .select('*')
      .in('id', bookmarkedTopicIds)
      .then(async ({ data: topicRows, error }) => {
        if (!active) return;

        // Offline fallback using cached offline notes when network is unavailable
        if (error || !topicRows) {
          const offlineFallback: ResolvedBookmark[] = offlineNotes
            .filter((n) => bookmarkedTopicIds.includes(n.topicId))
            .map((n) => ({
              subject: n.subject,
              unit: n.unit,
              topic: n.topic,
              summarySnippet: summarizeMarkdownSnippet(n.bodyMarkdown),
            }));
          setBookmarks(offlineFallback);
          setBookmarksLoading(false);
          return;
        }

        const typedTopics = topicRows as Topic[];
        if (typedTopics.length === 0) {
          setBookmarks([]);
          setBookmarksLoading(false);
          return;
        }

        const unitIds = Array.from(new Set(typedTopics.map((t) => t.unit_id)));
        const topicIds = typedTopics.map((t) => t.id);

        const [unitsRes, notesRes] = await Promise.all([
          supabase.from('units').select('*').in('id', unitIds),
          supabase
            .from('content_versions')
            .select('topic_id, body_markdown, version_number')
            .in('topic_id', topicIds)
            .eq('status', 'published')
            .order('version_number', { ascending: false }),
        ]);

        if (!active) return;

        const unitMap = new Map<string, Unit>(
          ((unitsRes.data as Unit[]) ?? []).map((u) => [u.id, u])
        );
        const subjectMap = new Map<string, Subject>(
          subjects.map((s) => [s.id, s])
        );

        const noteSnippetMap = new Map<string, string>();
        for (const row of (notesRes.data as Array<{
          topic_id: string;
          body_markdown: string;
        }>) ?? []) {
          if (!noteSnippetMap.has(row.topic_id) && row.body_markdown) {
            const snippet = summarizeMarkdownSnippet(row.body_markdown);
            if (snippet) noteSnippetMap.set(row.topic_id, snippet);
          }
        }

        const resolved: ResolvedBookmark[] = [];
        for (const topic of typedTopics) {
          const unit = unitMap.get(topic.unit_id);
          if (!unit) continue;
          const subject = subjectMap.get(unit.subject_id);
          if (!subject) continue;
          const cached = offlineMap.get(topic.id);
          resolved.push({
            subject,
            unit,
            topic,
            summarySnippet:
              noteSnippetMap.get(topic.id) ||
              (cached ? summarizeMarkdownSnippet(cached.bodyMarkdown) : ''),
          });
        }

        setBookmarks(resolved);
        setBookmarksLoading(false);
      });

    return () => {
      active = false;
    };
  }, [bookmarkedTopicIds, offlineNotes, subjects]);

  // Resolve weak quiz areas (< 75% on real quiz_attempts) for flashcards
  useEffect(() => {
    const lowAttempts = quizAttempts.filter(
      (a) => a.total_marks > 0 && a.score / a.total_marks < 0.75 && a.subject_id
    );
    if (lowAttempts.length === 0) {
      setWeakAreas([]);
      return;
    }

    let active = true;
    const subjectMap = new Map(subjects.map((s) => [s.id, s]));

    // Aggregate per unit_id or subject_id
    const bucketMap = new Map<
      string,
      {
        subjectId: string;
        unitId?: string;
        percents: number[];
        lastPercent: number;
      }
    >();

    for (const attempt of lowAttempts) {
      if (!attempt.subject_id || !subjectMap.has(attempt.subject_id)) continue;
      const pct = Math.round((attempt.score / attempt.total_marks) * 100);
      const key = attempt.unit_id
        ? `unit:${attempt.unit_id}`
        : `subject:${attempt.subject_id}`;
      const existing = bucketMap.get(key);
      if (existing) {
        existing.percents.push(pct);
      } else {
        bucketMap.set(key, {
          subjectId: attempt.subject_id,
          unitId: attempt.unit_id ?? undefined,
          percents: [pct],
          lastPercent: pct,
        });
      }
    }

    const unitIds = Array.from(
      new Set(
        Array.from(bucketMap.values())
          .map((b) => b.unitId)
          .filter((id): id is string => Boolean(id))
      )
    );

    const resolveWeakDetails = async () => {
      const unitMap = new Map<string, Unit>();
      const topicsByUnitMap = new Map<string, Topic[]>();

      if (unitIds.length > 0 && isOnline) {
        const [uRes, tRes] = await Promise.all([
          supabase.from('units').select('*').in('id', unitIds),
          supabase
            .from('topics')
            .select('*')
            .in('unit_id', unitIds)
            .order('order_index', { ascending: true }),
        ]);

        for (const u of (uRes.data as Unit[]) ?? []) {
          unitMap.set(u.id, u);
        }
        for (const t of (tRes.data as Topic[]) ?? []) {
          const list = topicsByUnitMap.get(t.unit_id) ?? [];
          list.push(t);
          topicsByUnitMap.set(t.unit_id, list);
        }
      }

      // Offline fallback from cached notes if needed
      for (const note of offlineNotes) {
        if (!unitMap.has(note.unit.id)) {
          unitMap.set(note.unit.id, note.unit);
        }
        const list = topicsByUnitMap.get(note.unit.id) ?? [];
        if (!list.some((t) => t.id === note.topic.id)) {
          topicsByUnitMap.set(note.unit.id, [...list, note.topic]);
        }
      }

      if (!active) return;

      const resolved: WeakQuizArea[] = [];
      bucketMap.forEach((bucket, key) => {
        const subject = subjectMap.get(bucket.subjectId);
        if (!subject) return;
        const unit = bucket.unitId ? unitMap.get(bucket.unitId) : undefined;
        const unitTopics = bucket.unitId
          ? topicsByUnitMap.get(bucket.unitId) ?? []
          : [];
        resolved.push({
          key,
          subject,
          unit,
          lastPercent: bucket.lastPercent,
          bestPercent: Math.max(...bucket.percents),
          attemptsCount: bucket.percents.length,
          unitTopics,
        });
      });

      resolved.sort((a, b) => a.lastPercent - b.lastPercent);
      setWeakAreas(resolved);
    };

    void resolveWeakDetails();

    return () => {
      active = false;
    };
  }, [isOnline, offlineNotes, quizAttempts, subjects]);

  // Generate unified flashcards deck from Highlights, Bookmarks & Weak Quiz Topics
  const allFlashcards = useMemo<FlashcardItem[]>(() => {
    const cards: FlashcardItem[] = [];

    for (const hl of highlights) {
      cards.push({
        id: `hl:${hl.id}`,
        source: 'highlight',
        sourceLabel: 'Highlighted Definition',
        subject: hl.subject,
        unit: hl.unit,
        topic: hl.topic,
        frontTitle: `${hl.subject.code} · Unit ${hl.unit.unit_number}`,
        frontPrompt: `Recall key definition from "${hl.topic.title}"`,
        backAnswer: hl.text,
      });
    }

    for (const bm of bookmarks) {
      const objectives = (bm.topic.learning_objectives ?? [])
        .map((o) => o.trim())
        .filter(Boolean);
      const backParts: string[] = [];
      if (bm.summarySnippet) {
        backParts.push(bm.summarySnippet);
      }
      if (objectives.length > 0) {
        backParts.push(`Objectives: ${objectives.slice(0, 3).join(' • ')}`);
      }
      if (backParts.length === 0) {
        backParts.push(
          `Bookmarked lesson in ${bm.subject.title} — Unit ${bm.unit.unit_number}: ${bm.unit.title}. Open lesson to review full notes and solved examples.`
        );
      }

      cards.push({
        id: `bm:${bm.topic.id}`,
        source: 'bookmark',
        sourceLabel: 'Bookmarked Topic',
        subject: bm.subject,
        unit: bm.unit,
        topic: bm.topic,
        frontTitle: `${bm.subject.code} · Unit ${bm.unit.unit_number}`,
        frontPrompt: bm.topic.title,
        backAnswer: backParts.join(' '),
      });
    }

    for (const area of weakAreas) {
      const topicTitles = area.unitTopics
        .slice(0, 4)
        .map((t) => `${t.order_index}. ${t.title}`)
        .join(' • ');
      const unitHeading = area.unit
        ? `Unit ${area.unit.unit_number}: ${area.unit.title}`
        : area.subject.title;
      const summary =
        area.unit?.summary?.trim() ||
        area.unit?.description?.trim() ||
        area.subject.description?.trim() ||
        '';
      const answerDetails = [
        summary,
        topicTitles ? `Topics to revise: ${topicTitles}` : '',
        `Quiz performance: ${area.lastPercent}% latest (best ${area.bestPercent}% across ${area.attemptsCount} ${area.attemptsCount === 1 ? 'attempt' : 'attempts'}).`,
      ]
        .filter(Boolean)
        .join(' ');

      cards.push({
        id: `wq:${area.key}`,
        source: 'weak_quiz',
        sourceLabel: 'Weak Quiz Focus',
        subject: area.subject,
        unit: area.unit,
        topic: area.unitTopics[0],
        frontTitle: `${area.subject.code} · Score ${area.lastPercent}%`,
        frontPrompt: `Revise ${unitHeading}`,
        backAnswer: answerDetails,
      });
    }

    return cards;
  }, [bookmarks, highlights, weakAreas]);

  const filteredFlashcards = useMemo(() => {
    const base = allFlashcards.filter((card) => {
      if (flashcardFilter === 'all') return true;
      if (flashcardFilter === 'need_review') {
        return statuses[card.id] === 'need_review';
      }
      return card.source === flashcardFilter;
    });

    if (!shuffledOrder) return base;
    const rank = new Map(shuffledOrder.map((id, idx) => [id, idx]));
    return [...base].sort((a, b) => {
      const ra = rank.get(a.id) ?? Number.MAX_SAFE_INTEGER;
      const rb = rank.get(b.id) ?? Number.MAX_SAFE_INTEGER;
      return ra - rb;
    });
  }, [allFlashcards, flashcardFilter, shuffledOrder, statuses]);

  useEffect(() => {
    setCardIndex(0);
    setIsFlipped(false);
  }, [flashcardFilter, shuffledOrder]);

  useEffect(() => {
    if (cardIndex >= filteredFlashcards.length && filteredFlashcards.length > 0) {
      setCardIndex(0);
      setIsFlipped(false);
    }
  }, [cardIndex, filteredFlashcards.length]);

  const activeCard = filteredFlashcards[cardIndex] ?? null;

  const deckStats = useMemo(() => {
    let gotIt = 0;
    let needReview = 0;
    for (const card of allFlashcards) {
      const st = statuses[card.id];
      if (st === 'got_it') gotIt += 1;
      if (st === 'need_review') needReview += 1;
    }
    return { gotIt, needReview, total: allFlashcards.length };
  }, [allFlashcards, statuses]);

  const handleShuffleDeck = () => {
    const ids = allFlashcards.map((c) => c.id);
    for (let i = ids.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [ids[i], ids[j]] = [ids[j], ids[i]];
    }
    setShuffledOrder(ids);
    setCardIndex(0);
    setIsFlipped(false);
  };

  const handleMarkCard = (status: FlashcardReviewStatus) => {
    if (!activeCard) return;
    setCardStatus(activeCard.id, status);
    if (filteredFlashcards.length > 1) {
      setCardIndex((prev) => (prev + 1) % filteredFlashcards.length);
      setIsFlipped(false);
    }
  };

  return (
    <div className="min-h-full bg-[#F6F8FC] dark:bg-[#0B1220] select-none">
      {/* Sticky Top Header */}
      <header className="sticky top-0 z-10 bg-[#F6F8FC]/90 dark:bg-[#0B1220]/90 backdrop-blur-md">
        <div className="max-w-xl mx-auto px-4 h-14 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={onBack}
              aria-label="Back to Home"
              className="min-h-[44px] min-w-[44px] -ml-2 rounded-xl flex items-center justify-center text-[#0F2747] dark:text-[#F1F5F9] hover:bg-white/80 dark:hover:bg-[#17243A] active:scale-95 transition-all shrink-0"
            >
              <ArrowLeft size={21} strokeWidth={2.2} />
            </button>
            <h1 className="font-display text-lg font-bold text-[#0F2747] dark:text-[#F1F5F9] tracking-tight truncate">
              Saved &amp; Revision Hub
            </h1>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {!isOnline && (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 dark:bg-amber-950/70 text-amber-800 dark:text-amber-200 px-2.5 py-1 text-[11px] font-bold">
                <WifiOff size={11} />
                <span>Offline</span>
              </span>
            )}
            <span className="rounded-full bg-[#EBF1F9] dark:bg-[#111C2E] dark:border dark:border-[#293950] text-[#0F2747] dark:text-[#73A8FF] px-3 py-1 text-xs font-semibold tabular-nums whitespace-nowrap">
              {bookmarkedTopicIds.length +
                offlineNotes.length +
                highlights.length}{' '}
              Saved
            </span>
          </div>
        </div>
      </header>

      <div className="max-w-xl mx-auto px-4 pt-1 pb-8 space-y-4">
        {/* Offline Network Indicator */}
        {!isOnline && (
          <div className="rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200/80 dark:border-amber-800/60 px-3.5 py-2.5 flex items-center gap-2.5 text-xs text-amber-900 dark:text-amber-100">
            <WifiOff size={16} className="shrink-0 text-amber-600 dark:text-amber-300" />
            <p className="leading-snug">
              You are currently offline. Device-cached Offline Notes,
              Highlights, and Flashcards remain available.
            </p>
          </div>
        )}

        {/* 4 Segmented Hub Tabs */}
        <div
          role="tablist"
          aria-label="Saved and revision collections"
          className="grid grid-cols-4 gap-1 p-1 rounded-2xl bg-slate-200/75 dark:bg-[#111C2E] dark:border dark:border-[#293950]"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'bookmarks'}
            onClick={() => setActiveTab('bookmarks')}
            className={`min-h-[44px] px-1.5 rounded-xl text-[11px] font-semibold flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1 transition-all ${
              activeTab === 'bookmarks'
                ? 'bg-white dark:bg-[#19365F] text-[#0F2747] dark:text-[#F1F5F9] shadow-xs'
                : 'text-slate-600 dark:text-[#A7B4C7] hover:text-slate-900 dark:hover:text-[#F1F5F9]'
            }`}
          >
            <Bookmark size={13} className="shrink-0" />
            <span className="tabular-nums truncate">
              Bookmarks ({bookmarkedTopicIds.length})
            </span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'offline'}
            onClick={() => setActiveTab('offline')}
            className={`min-h-[44px] px-1.5 rounded-xl text-[11px] font-semibold flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1 transition-all ${
              activeTab === 'offline'
                ? 'bg-white dark:bg-[#19365F] text-[#0F2747] dark:text-[#F1F5F9] shadow-xs'
                : 'text-slate-600 dark:text-[#A7B4C7] hover:text-slate-900 dark:hover:text-[#F1F5F9]'
            }`}
          >
            <Download size={13} className="shrink-0" />
            <span className="tabular-nums truncate">
              Offline ({offlineNotes.length})
            </span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'highlights'}
            onClick={() => setActiveTab('highlights')}
            className={`min-h-[44px] px-1.5 rounded-xl text-[11px] font-semibold flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1 transition-all ${
              activeTab === 'highlights'
                ? 'bg-white dark:bg-[#19365F] text-[#0F2747] dark:text-[#F1F5F9] shadow-xs'
                : 'text-slate-600 dark:text-[#A7B4C7] hover:text-slate-900 dark:hover:text-[#F1F5F9]'
            }`}
          >
            <Highlighter size={13} className="shrink-0" />
            <span className="tabular-nums truncate">
              Notes ({highlights.length})
            </span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'flashcards'}
            onClick={() => setActiveTab('flashcards')}
            className={`min-h-[44px] px-1.5 rounded-xl text-[11px] font-semibold flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1 transition-all ${
              activeTab === 'flashcards'
                ? 'bg-white dark:bg-[#19365F] text-[#0F2747] dark:text-[#F1F5F9] shadow-xs'
                : 'text-slate-600 dark:text-[#A7B4C7] hover:text-slate-900 dark:hover:text-[#F1F5F9]'
            }`}
          >
            <Layers size={13} className="shrink-0" />
            <span className="tabular-nums truncate">
              Cards ({allFlashcards.length})
            </span>
          </button>
        </div>

        {/* TAB 1: CLOUD BOOKMARKS */}
        {activeTab === 'bookmarks' && (
          <div role="tabpanel" className="space-y-3">
            <div className="flex items-center justify-between px-1">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-blue-700 dark:text-[#73A8FF]">
                <Cloud size={13} />
                <span>Cloud Bookmarks (Synced to your account)</span>
              </span>
              {!isOnline && (
                <span className="text-[11px] text-amber-600 dark:text-amber-300 font-medium">
                  Offline cache
                </span>
              )}
            </div>

            {bookmarksLoading ? (
              <LoadingListSkeleton count={3} />
            ) : bookmarks.length === 0 ? (
              <EmptyStateCard
                title={
                  !isOnline && bookmarkedTopicIds.length > 0
                    ? 'Bookmarks need internet unless saved offline'
                    : 'No cloud bookmarks yet'
                }
                description="Tap the Bookmark icon inside any Topic Reader screen to sync important lessons across sessions."
              />
            ) : (
              bookmarks.map(({ subject, unit, topic }) => {
                const visual = getSubjectVisual(subject);
                const Icon = visual.icon;
                return (
                  <div
                    key={topic.id}
                    className="bg-white dark:bg-[#17243A] rounded-2xl p-3.5 shadow-sm border border-slate-100 dark:border-[#293950] flex items-center gap-2"
                  >
                    <button
                      type="button"
                      onClick={() => onOpenTopic(subject, unit, topic)}
                      className="flex-1 min-w-0 text-left flex items-center gap-3 active:scale-[0.99] transition-transform"
                    >
                      <span
                        className={`h-11 w-11 rounded-xl flex items-center justify-center shrink-0 ${visual.listIconBox}`}
                      >
                        <Icon size={19} strokeWidth={2.1} />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-[11px] font-mono-code font-semibold text-slate-500 dark:text-[#A7B4C7] truncate">
                          {subject.code} · Unit {unit.unit_number}
                        </p>
                        <p className="text-sm font-bold text-slate-900 dark:text-[#F1F5F9] truncate">
                          {topic.title}
                        </p>
                      </div>
                      <ChevronRight
                        size={17}
                        className="text-slate-400 dark:text-[#A7B4C7] shrink-0"
                      />
                    </button>

                    <button
                      type="button"
                      onClick={() => void onRemoveBookmark(topic.id)}
                      aria-label={`Remove bookmark for ${topic.title}`}
                      className="min-h-[40px] min-w-[40px] rounded-xl text-slate-400 dark:text-[#A7B4C7] hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 flex items-center justify-center shrink-0 transition-colors"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* TAB 2: DOWNLOADED OFFLINE NOTES */}
        {activeTab === 'offline' && (
          <div role="tabpanel" className="space-y-3">
            <div className="flex items-center justify-between px-1">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                <HardDrive size={13} />
                <span>Downloaded Offline Notes (Stored on this device)</span>
              </span>
            </div>

            {offlineNotes.length === 0 ? (
              <EmptyStateCard
                title="No offline notes downloaded"
                description='Open any topic and tap "Save Offline" in the toolbar to cache its notes and solved examples on your device.'
              />
            ) : (
              offlineNotes.map((note) => {
                const visual = getSubjectVisual(note.subject);
                const Icon = visual.icon;
                return (
                  <div
                    key={note.topicId}
                    className="bg-white dark:bg-[#17243A] rounded-2xl p-3.5 shadow-sm border border-slate-100 dark:border-[#293950] flex items-center gap-2"
                  >
                    <button
                      type="button"
                      onClick={() =>
                        onOpenTopic(note.subject, note.unit, note.topic)
                      }
                      className="flex-1 min-w-0 text-left flex items-center gap-3 active:scale-[0.99] transition-transform"
                    >
                      <span
                        className={`h-11 w-11 rounded-xl flex items-center justify-center shrink-0 ${visual.listIconBox}`}
                      >
                        <Icon size={19} strokeWidth={2.1} />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 text-[11px] font-mono-code font-semibold text-slate-500 dark:text-[#A7B4C7]">
                          <span>
                            {note.subject.code} · Unit {note.unit.unit_number}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-300 font-sans">
                            <HardDrive size={10} />
                            <span>
                              Cached {formatSavedDate(note.savedAt)}
                            </span>
                          </span>
                        </div>
                        <p className="text-sm font-bold text-slate-900 dark:text-[#F1F5F9] truncate">
                          {note.topic.title}
                        </p>
                      </div>
                      <ChevronRight
                        size={17}
                        className="text-slate-400 dark:text-[#A7B4C7] shrink-0"
                      />
                    </button>

                    <button
                      type="button"
                      onClick={() => onRemoveOfflineNote(note.topicId)}
                      aria-label={`Delete offline copy of ${note.topic.title}`}
                      className="min-h-[40px] min-w-[40px] rounded-xl text-slate-400 dark:text-[#A7B4C7] hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 flex items-center justify-center shrink-0 transition-colors"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* TAB 3: HIGHLIGHTED DEFINITIONS */}
        {activeTab === 'highlights' && (
          <div role="tabpanel" className="space-y-3">
            {highlights.length === 0 ? (
              <EmptyStateCard
                title="No highlighted definitions yet"
                description='Inside any topic note, tap "Highlight" or select key sentences to save definitions here for rapid exam revision.'
              />
            ) : (
              highlights.map((item) => (
                <article
                  key={item.id}
                  className="bg-white dark:bg-[#17243A] rounded-2xl p-4 shadow-sm border border-slate-100 dark:border-[#293950] space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        onOpenTopic(item.subject, item.unit, item.topic)
                      }
                      className="text-left min-w-0 flex items-center gap-1.5 text-xs font-semibold text-[#0F2747] dark:text-[#73A8FF] hover:underline truncate"
                    >
                      <span className="font-mono-code">
                        {item.subject.code}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="truncate">{item.topic.title}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onRemoveHighlight(item.id)}
                      aria-label="Delete highlighted definition"
                      className="h-8 w-8 rounded-lg text-slate-400 dark:text-[#A7B4C7] hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 flex items-center justify-center shrink-0 transition-colors"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>

                  <p className="rounded-xl bg-amber-50/85 dark:bg-amber-950/35 border border-amber-200 dark:border-amber-700/60 px-3 py-2.5 text-xs sm:text-sm text-slate-800 dark:text-amber-100 leading-relaxed select-text">
                    {item.text}
                  </p>
                </article>
              ))
            )}
          </div>
        )}

        {/* TAB 4: REVISION FLASHCARDS */}
        {activeTab === 'flashcards' && (
          <div role="tabpanel" className="space-y-3.5">
            {allFlashcards.length === 0 ? (
              <EmptyStateCard
                title="No revision flashcards yet"
                description="Highlight definitions in your notes, bookmark important topics, or take quizzes (<75% triggers weak-area cards) to build your personal revision deck."
              />
            ) : (
              <>
                {/* Deck Summary & Filter Pills */}
                <div className="bg-white dark:bg-[#17243A] rounded-2xl p-3.5 border border-slate-100 dark:border-[#293950] shadow-sm space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <p className="text-xs font-bold text-[#0F2747] dark:text-[#F1F5F9]">
                        Active Revision Deck
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-[#A7B4C7] tabular-nums">
                        {deckStats.gotIt} Got It · {deckStats.needReview} Need
                        Review · {deckStats.total} Total
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleShuffleDeck}
                      className="min-h-[36px] px-3 rounded-xl bg-[#EBF1F9] dark:bg-[#111C2E] dark:border dark:border-[#293950] text-[#0F2747] dark:text-[#73A8FF] text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-blue-100 dark:hover:bg-[#19365F] active:scale-95 transition-all"
                    >
                      <Shuffle size={13} />
                      <span>Shuffle</span>
                    </button>
                  </div>

                  <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                    {(
                      [
                        { id: 'all', label: `All (${allFlashcards.length})` },
                        {
                          id: 'need_review',
                          label: `Need Review (${deckStats.needReview})`,
                        },
                        {
                          id: 'highlight',
                          label: `Highlights (${allFlashcards.filter((c) => c.source === 'highlight').length})`,
                        },
                        {
                          id: 'bookmark',
                          label: `Bookmarks (${allFlashcards.filter((c) => c.source === 'bookmark').length})`,
                        },
                        {
                          id: 'weak_quiz',
                          label: `Weak Quiz (${allFlashcards.filter((c) => c.source === 'weak_quiz').length})`,
                        },
                      ] as Array<{ id: FlashcardFilter; label: string }>
                    ).map((f) => {
                      const active = flashcardFilter === f.id;
                      return (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() => setFlashcardFilter(f.id)}
                          className={`px-3 py-1.5 rounded-full text-[11px] font-semibold whitespace-nowrap transition-colors ${
                            active
                              ? 'bg-[#0F2747] dark:bg-[#19365F] text-white dark:text-[#F1F5F9] dark:border dark:border-[#3A5A8C]'
                              : 'bg-slate-100 dark:bg-[#111C2E] text-slate-600 dark:text-[#A7B4C7] hover:bg-slate-200 dark:hover:bg-[#19365F]/60'
                          }`}
                        >
                          {f.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {!activeCard ? (
                  <EmptyStateCard
                    title="No cards match this filter"
                    description="Switch back to All cards or mark a card as Need Review to practice it here."
                  />
                ) : (
                  <div className="space-y-3">
                    {/* Interactive Flip Card */}
                    <button
                      type="button"
                      onClick={() => setIsFlipped((prev) => !prev)}
                      aria-label={
                        isFlipped
                          ? 'Flashcard showing answer. Tap to flip back to prompt.'
                          : 'Flashcard showing prompt. Tap to reveal definition or answer.'
                      }
                      className={`w-full min-h-[230px] rounded-3xl p-5 text-left transition-all shadow-sm border flex flex-col justify-between gap-4 active:scale-[0.99] ${
                        isFlipped
                          ? 'bg-gradient-to-br from-[#0F2747] to-[#1E3A8A] dark:from-[#19365F] dark:to-[#111C2E] text-white dark:text-[#F1F5F9] border-[#0F2747] dark:border-[#73A8FF]/50'
                          : 'bg-white dark:bg-[#17243A] text-slate-900 dark:text-[#F1F5F9] border-slate-200/80 dark:border-[#293950]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 w-full">
                        <span
                          className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                            isFlipped
                              ? 'bg-white/15 text-blue-100'
                              : activeCard.source === 'weak_quiz'
                                ? 'bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300'
                                : activeCard.source === 'highlight'
                                  ? 'bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300'
                                  : 'bg-blue-50 dark:bg-[#19365F] text-blue-700 dark:text-[#73A8FF]'
                          }`}
                        >
                          {activeCard.sourceLabel}
                        </span>

                        <div className="flex items-center gap-1.5">
                          {statuses[activeCard.id] && (
                            <span
                              className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                                statuses[activeCard.id] === 'got_it'
                                  ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-200'
                                  : 'bg-amber-500/20 text-amber-700 dark:text-amber-200'
                              } ${isFlipped ? 'text-white' : ''}`}
                            >
                              {statuses[activeCard.id] === 'got_it'
                                ? 'Got It'
                                : 'Need Review'}
                            </span>
                          )}
                          <span
                            className={`font-mono-code text-xs font-bold tabular-nums ${
                              isFlipped
                                ? 'text-blue-100'
                                : 'text-slate-400 dark:text-[#A7B4C7]'
                            }`}
                          >
                            {cardIndex + 1} / {filteredFlashcards.length}
                          </span>
                        </div>
                      </div>

                      <div className="space-y-2 my-auto">
                        <p
                          className={`text-[11px] font-mono-code font-semibold uppercase tracking-wide ${
                            isFlipped
                              ? 'text-blue-200 dark:text-[#73A8FF]'
                              : 'text-slate-500 dark:text-[#A7B4C7]'
                          }`}
                        >
                          {isFlipped
                            ? 'Definition / Answer'
                            : activeCard.frontTitle}
                        </p>
                        <p
                          className={`leading-relaxed ${
                            isFlipped
                              ? 'text-sm sm:text-base font-medium text-white dark:text-[#F1F5F9]'
                              : 'font-display text-lg font-bold text-[#0F2747] dark:text-[#F1F5F9]'
                          }`}
                        >
                          {isFlipped
                            ? activeCard.backAnswer
                            : activeCard.frontPrompt}
                        </p>
                      </div>

                      <div
                        className={`flex items-center justify-between text-xs font-semibold pt-2 border-t ${
                          isFlipped
                            ? 'border-white/15 text-blue-100 dark:text-[#A7B4C7]'
                            : 'border-slate-100 dark:border-[#293950] text-slate-500 dark:text-[#A7B4C7]'
                        }`}
                      >
                        <span className="inline-flex items-center gap-1.5">
                          <RotateCw size={13} />
                          <span>
                            {isFlipped
                              ? 'Tap card to show question'
                              : 'Tap card to reveal answer'}
                          </span>
                        </span>
                        <span className="font-mono-code text-[11px]">
                          {activeCard.subject.code}
                        </span>
                      </div>
                    </button>

                    {/* Need Review / Got It Mastery Controls */}
                    <div className="grid grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={() => handleMarkCard('need_review')}
                        className="min-h-[46px] rounded-2xl bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800/70 text-amber-800 dark:text-amber-200 text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 hover:bg-amber-100 dark:hover:bg-amber-900/50 active:scale-[0.98] transition-all"
                      >
                        <RotateCw size={15} />
                        <span>Need Review</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleMarkCard('got_it')}
                        className="min-h-[46px] rounded-2xl bg-emerald-600 text-white text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 hover:bg-emerald-700 active:scale-[0.98] transition-all shadow-sm"
                      >
                        <Check size={16} />
                        <span>Got It</span>
                      </button>
                    </div>

                    {/* Card Navigation & Source Topic Jump */}
                    <div className="flex items-center justify-between gap-2 pt-1">
                      <button
                        type="button"
                        disabled={filteredFlashcards.length <= 1}
                        onClick={() => {
                          setCardIndex(
                            (prev) =>
                              (prev - 1 + filteredFlashcards.length) %
                              filteredFlashcards.length
                          );
                          setIsFlipped(false);
                        }}
                        className="min-h-[42px] px-3.5 rounded-xl bg-white dark:bg-[#17243A] border border-slate-200 dark:border-[#293950] text-xs font-semibold text-slate-700 dark:text-[#F1F5F9] inline-flex items-center gap-1 disabled:opacity-40"
                      >
                        <ChevronLeft size={15} />
                        <span>Prev</span>
                      </button>

                      {activeCard.unit && activeCard.topic ? (
                        <button
                          type="button"
                          onClick={() =>
                            onOpenTopic(
                              activeCard.subject,
                              activeCard.unit!,
                              activeCard.topic!
                            )
                          }
                          className="min-h-[42px] px-3.5 rounded-xl bg-[#EBF1F9] dark:bg-[#19365F] dark:border dark:border-[#293950] text-[#0F2747] dark:text-[#73A8FF] text-xs font-semibold inline-flex items-center gap-1.5"
                        >
                          <span>Open Lesson</span>
                          <ExternalLink size={13} />
                        </button>
                      ) : activeCard.unit && onOpenUnit ? (
                        <button
                          type="button"
                          onClick={() =>
                            onOpenUnit(activeCard.subject, activeCard.unit!)
                          }
                          className="min-h-[42px] px-3.5 rounded-xl bg-[#EBF1F9] dark:bg-[#19365F] dark:border dark:border-[#293950] text-[#0F2747] dark:text-[#73A8FF] text-xs font-semibold inline-flex items-center gap-1.5"
                        >
                          <span>Open Unit</span>
                          <ExternalLink size={13} />
                        </button>
                      ) : (
                        <span />
                      )}

                      <button
                        type="button"
                        disabled={filteredFlashcards.length <= 1}
                        onClick={() => {
                          setCardIndex(
                            (prev) => (prev + 1) % filteredFlashcards.length
                          );
                          setIsFlipped(false);
                        }}
                        className="min-h-[42px] px-3.5 rounded-xl bg-white dark:bg-[#17243A] border border-slate-200 dark:border-[#293950] text-xs font-semibold text-slate-700 dark:text-[#F1F5F9] inline-flex items-center gap-1 disabled:opacity-40"
                      >
                        <span>Next</span>
                        <ChevronRight size={15} />
                      </button>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
