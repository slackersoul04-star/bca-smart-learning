import {
  BookOpen,
  ChevronRight,
  FileText,
  Layers,
  Loader2,
  Search,
  WifiOff,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { supabase } from '../lib/supabase';
import {
  getSubjectVisual,
  sortSubjectsLogically,
} from '../lib/subjectVisuals';
import type {
  ContentVersion,
  OfflineNoteRecord,
  Subject,
  Topic,
  Unit,
} from '../types/academic';
import { stripMarkdownFormatting } from './MarkdownRenderer';

interface GlobalSearchModalProps {
  open: boolean;
  subjects: Subject[];
  offlineNotes: OfflineNoteRecord[];
  onClose: () => void;
  onSelectSubject: (subject: Subject) => void;
  onSelectUnit: (subject: Subject, unit: Unit) => void;
  onSelectTopic: (subject: Subject, unit: Unit, topic: Topic) => void;
}

function buildSnippet(markdown: string, query: string): string | null {
  const plain = stripMarkdownFormatting(markdown).replace(/\s+/g, ' ').trim();
  if (!plain) return null;
  const idx = plain.toLowerCase().indexOf(query.toLowerCase());
  if (idx === -1) return null;
  const start = Math.max(0, idx - 36);
  const end = Math.min(plain.length, idx + query.length + 72);
  const prefix = start > 0 ? '...' : '';
  const suffix = end < plain.length ? '...' : '';
  return `${prefix}${plain.slice(start, end)}${suffix}`;
}

export function GlobalSearchModal({
  open,
  subjects,
  offlineNotes,
  onClose,
  onSelectSubject,
  onSelectUnit,
  onSelectTopic,
}: GlobalSearchModalProps) {
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [offlineFallbackMode, setOfflineFallbackMode] = useState(false);
  const [units, setUnits] = useState<Unit[]>([]);
  const [topics, setTopics] = useState<Topic[]>([]);
  const [publishedNotes, setPublishedNotes] = useState<
    Record<string, string>
  >({});

  useEffect(() => {
    if (!open) return;

    let active = true;
    setLoading(true);
    setOfflineFallbackMode(false);

    Promise.all([
      supabase
        .from('units')
        .select('*')
        .order('unit_number', { ascending: true }),
      supabase
        .from('topics')
        .select('*')
        .order('order_index', { ascending: true }),
      supabase
        .from('content_versions')
        .select('id, topic_id, version_number, body_markdown, status')
        .eq('status', 'published')
        .order('version_number', { ascending: false }),
    ])
      .then(([unitsRes, topicsRes, contentRes]) => {
        if (!active) return;

        if (unitsRes.error || topicsRes.error || contentRes.error) {
          setOfflineFallbackMode(true);
          setLoading(false);
          return;
        }

        setUnits((unitsRes.data as Unit[]) ?? []);
        setTopics((topicsRes.data as Topic[]) ?? []);

        const noteMap: Record<string, string> = {};
        for (const row of (contentRes.data as Pick<
          ContentVersion,
          'topic_id' | 'body_markdown'
        >[]) ?? []) {
          if (!noteMap[row.topic_id] && row.body_markdown) {
            noteMap[row.topic_id] = row.body_markdown;
          }
        }
        setPublishedNotes(noteMap);
        setLoading(false);
      })
      .catch(() => {
        if (!active) return;
        setOfflineFallbackMode(true);
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  const orderedSubjects = useMemo(
    () => sortSubjectsLogically(subjects),
    [subjects]
  );

  // Merge Supabase index with locally cached offline notes
  const { mergedUnits, mergedTopics, mergedNoteBodyByTopic, offlineTopicIds } =
    useMemo(() => {
      const unitMap = new Map<string, Unit>(units.map((u) => [u.id, u]));
      const topicMap = new Map<string, Topic>(topics.map((t) => [t.id, t]));
      const noteBody: Record<string, string> = { ...publishedNotes };
      const offlineIds = new Set<string>();

      for (const note of offlineNotes) {
        offlineIds.add(note.topicId);
        if (!unitMap.has(note.unit.id)) {
          unitMap.set(note.unit.id, note.unit);
        }
        if (!topicMap.has(note.topic.id)) {
          topicMap.set(note.topic.id, note.topic);
        }
        if (!noteBody[note.topicId] && note.bodyMarkdown) {
          noteBody[note.topicId] = note.bodyMarkdown;
        }
      }

      return {
        mergedUnits: Array.from(unitMap.values()),
        mergedTopics: Array.from(topicMap.values()),
        mergedNoteBodyByTopic: noteBody,
        offlineTopicIds: offlineIds,
      };
    }, [offlineNotes, publishedNotes, topics, units]);

  const subjectMap = useMemo(
    () => new Map(orderedSubjects.map((s) => [s.id, s])),
    [orderedSubjects]
  );
  const unitMap = useMemo(
    () => new Map(mergedUnits.map((u) => [u.id, u])),
    [mergedUnits]
  );

  const trimmedQuery = query.trim().toLowerCase();

  const results = useMemo(() => {
    if (!trimmedQuery) {
      return {
        subjects: [] as Subject[],
        units: [] as { subject: Subject; unit: Unit }[],
        topics: [] as {
          subject: Subject;
          unit: Unit;
          topic: Topic;
          snippet: string | null;
          isOffline: boolean;
        }[],
      };
    }

    const matchedSubjects = orderedSubjects.filter((s) => {
      const hay = `${s.code} ${s.title} ${s.description ?? ''}`.toLowerCase();
      return hay.includes(trimmedQuery);
    });

    const matchedUnits: { subject: Subject; unit: Unit }[] = [];
    for (const unit of mergedUnits) {
      const subject = subjectMap.get(unit.subject_id);
      if (!subject) continue;
      const hay =
        `unit ${unit.unit_number} ${unit.title} ${unit.description ?? ''} ${unit.summary ?? ''}`.toLowerCase();
      if (hay.includes(trimmedQuery)) {
        matchedUnits.push({ subject, unit });
      }
    }

    const matchedTopics: {
      subject: Subject;
      unit: Unit;
      topic: Topic;
      snippet: string | null;
      isOffline: boolean;
    }[] = [];

    for (const topic of mergedTopics) {
      const unit = unitMap.get(topic.unit_id);
      if (!unit) continue;
      const subject = subjectMap.get(unit.subject_id);
      if (!subject) continue;

      const titleMatch = topic.title.toLowerCase().includes(trimmedQuery);
      const objMatch = (topic.learning_objectives ?? [])
        .join(' ')
        .toLowerCase()
        .includes(trimmedQuery);
      const body = mergedNoteBodyByTopic[topic.id] ?? '';
      const snippet = body ? buildSnippet(body, trimmedQuery) : null;

      if (titleMatch || objMatch || snippet) {
        matchedTopics.push({
          subject,
          unit,
          topic,
          snippet,
          isOffline: offlineTopicIds.has(topic.id),
        });
      }
    }

    return {
      subjects: matchedSubjects.slice(0, 5),
      units: matchedUnits.slice(0, 8),
      topics: matchedTopics.slice(0, 18),
    };
  }, [
    mergedNoteBodyByTopic,
    mergedTopics,
    mergedUnits,
    offlineTopicIds,
    orderedSubjects,
    subjectMap,
    trimmedQuery,
    unitMap,
  ]);

  if (!open) return null;

  const totalMatches =
    results.subjects.length + results.units.length + results.topics.length;

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col bg-[#0B1220]/70 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Global syllabus search"
        className="w-full max-w-xl mx-auto bg-[#F6F8FC] dark:bg-[#0B1220] h-[92dvh] sm:h-[85dvh] sm:mt-8 rounded-b-3xl sm:rounded-3xl shadow-2xl border border-slate-200/80 dark:border-[#293950] flex flex-col overflow-hidden"
      >
        {/* Search Header */}
        <div className="p-3.5 bg-white dark:bg-[#17243A] border-b border-slate-200/70 dark:border-[#293950] flex items-center gap-2">
          <div className="flex-1 min-w-0 flex items-center gap-2.5 bg-[#F6F8FC] dark:bg-[#111C2E] border border-slate-200/80 dark:border-[#293950] rounded-2xl px-3.5 h-11">
            <Search size={17} className="text-slate-400 dark:text-[#A7B4C7] shrink-0" />
            <input
              type="search"
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search subjects, units, topics, or notes..."
              aria-label="Search subjects, units, topics, and notes"
              className="flex-1 min-w-0 bg-transparent text-sm text-slate-900 dark:text-[#F1F5F9] placeholder:text-slate-400 dark:placeholder:text-[#A7B4C7]/65 focus:outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear search query"
                className="h-6 w-6 rounded-full bg-slate-200/80 dark:bg-[#19365F] text-slate-600 dark:text-[#F1F5F9] flex items-center justify-center shrink-0"
              >
                <X size={13} />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] px-3 rounded-xl text-xs font-bold text-[#0F2747] dark:text-[#73A8FF] hover:bg-slate-100 dark:hover:bg-[#111C2E] shrink-0"
          >
            Close
          </button>
        </div>

        {/* Results Body */}
        <div className="flex-1 overflow-y-auto p-4 space-y-5">
          {offlineFallbackMode && (
            <div className="rounded-2xl px-3.5 py-2.5 bg-blue-50 dark:bg-[#111C2E] border border-blue-200 dark:border-[#293950] text-xs font-semibold text-blue-800 dark:text-[#73A8FF] flex items-center gap-2">
              <WifiOff size={14} className="shrink-0" />
              <span>
                Searching locally cached subjects &amp; offline notes.
              </span>
            </div>
          )}

          {loading && !trimmedQuery && (
            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-[#A7B4C7]">
              <Loader2 size={14} className="animate-spin dark:text-[#73A8FF]" />
              <span>Indexing syllabus &amp; published notes...</span>
            </div>
          )}

          {!trimmedQuery ? (
            <div className="space-y-4">
              <div className="space-y-2">
                <p className="text-xs font-semibold text-slate-500 dark:text-[#A7B4C7] px-0.5">
                  Try Searching
                </p>
                <div className="flex flex-wrap gap-2">
                  {[
                    'Truth Table',
                    'Python',
                    'CPU',
                    'Algorithm',
                    'Matrix',
                    'व्याकरण',
                  ].map((chip) => (
                    <button
                      key={chip}
                      type="button"
                      onClick={() => setQuery(chip)}
                      className="px-3 py-1.5 rounded-xl bg-white dark:bg-[#17243A] border border-slate-200/80 dark:border-[#293950] text-xs font-semibold text-slate-700 dark:text-[#F1F5F9] hover:bg-slate-50 dark:hover:bg-[#19365F] active:scale-95 transition-all"
                    >
                      {chip}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-semibold text-slate-500 dark:text-[#A7B4C7] px-0.5">
                  Browse Subjects
                </p>
                <div className="space-y-2">
                  {orderedSubjects.map((subject) => {
                    const visual = getSubjectVisual(subject);
                    const Icon = visual.icon;
                    return (
                      <button
                        key={subject.id}
                        type="button"
                        onClick={() => {
                          onClose();
                          onSelectSubject(subject);
                        }}
                        className="w-full text-left bg-white dark:bg-[#17243A] rounded-2xl p-3.5 border border-slate-100 dark:border-[#293950] shadow-xs flex items-center justify-between gap-3 active:scale-[0.99] transition-all"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span
                            className={`h-10 w-10 rounded-xl flex items-center justify-center shrink-0 ${visual.listIconBox}`}
                          >
                            <Icon size={18} />
                          </span>
                          <div className="min-w-0">
                            <p className="font-mono-code text-[11px] font-semibold text-slate-500 dark:text-[#A7B4C7]">
                              {subject.code}
                            </p>
                            <p className="text-sm font-bold text-slate-900 dark:text-[#F1F5F9] truncate">
                              {subject.title}
                            </p>
                          </div>
                        </div>
                        <ChevronRight
                          size={16}
                          className="text-slate-400 dark:text-[#A7B4C7] shrink-0"
                        />
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          ) : loading && totalMatches === 0 ? (
            <div className="py-10 flex flex-col items-center gap-2 text-xs text-slate-500 dark:text-[#A7B4C7]">
              <Loader2 size={20} className="animate-spin text-[#0F2747] dark:text-[#73A8FF]" />
              <span>Searching syllabus...</span>
            </div>
          ) : totalMatches === 0 ? (
            <div className="bg-white dark:bg-[#17243A] rounded-2xl p-6 border border-slate-100 dark:border-[#293950] text-center space-y-1.5">
              <p className="text-sm font-bold text-slate-900 dark:text-[#F1F5F9]">
                No matches for “{query.trim()}”
              </p>
              <p className="text-xs text-slate-500 dark:text-[#A7B4C7]">
                Try another keyword, subject code (like BCAM112), or unit title.
              </p>
            </div>
          ) : (
            <>
              {/* Group 1: Subjects */}
              {results.subjects.length > 0 && (
                <section className="space-y-2">
                  <h2 className="text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-[#A7B4C7] flex items-center gap-1.5 px-0.5">
                    <BookOpen size={13} className="dark:text-[#73A8FF]" />
                    <span>Subjects ({results.subjects.length})</span>
                  </h2>
                  <div className="space-y-2">
                    {results.subjects.map((subject) => {
                      const visual = getSubjectVisual(subject);
                      const Icon = visual.icon;
                      return (
                        <button
                          key={subject.id}
                          type="button"
                          onClick={() => {
                            onClose();
                            onSelectSubject(subject);
                          }}
                          className="w-full text-left bg-white dark:bg-[#17243A] rounded-2xl p-3.5 border border-slate-100 dark:border-[#293950] shadow-xs flex items-center justify-between gap-3 active:scale-[0.99] transition-all"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <span
                              className={`h-10 w-10 rounded-xl flex items-center justify-center shrink-0 ${visual.listIconBox}`}
                            >
                              <Icon size={18} />
                            </span>
                            <div className="min-w-0">
                              <p className="font-mono-code text-[11px] font-semibold text-slate-500 dark:text-[#A7B4C7]">
                                {subject.code}
                              </p>
                              <p className="text-sm font-bold text-slate-900 dark:text-[#F1F5F9] truncate">
                                {subject.title}
                              </p>
                            </div>
                          </div>
                          <ChevronRight
                            size={16}
                            className="text-slate-400 dark:text-[#A7B4C7] shrink-0"
                          />
                        </button>
                      );
                    })}
                  </div>
                </section>
              )}

              {/* Group 2: Units */}
              {results.units.length > 0 && (
                <section className="space-y-2">
                  <h2 className="text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-[#A7B4C7] flex items-center gap-1.5 px-0.5">
                    <Layers size={13} className="dark:text-[#73A8FF]" />
                    <span>Units ({results.units.length})</span>
                  </h2>
                  <div className="space-y-2">
                    {results.units.map(({ subject, unit }) => (
                      <button
                        key={unit.id}
                        type="button"
                        onClick={() => {
                          onClose();
                          onSelectUnit(subject, unit);
                        }}
                        className="w-full text-left bg-white dark:bg-[#17243A] rounded-2xl p-3.5 border border-slate-100 dark:border-[#293950] shadow-xs flex items-center justify-between gap-3 active:scale-[0.99] transition-all"
                      >
                        <div className="min-w-0">
                          <p className="font-mono-code text-[11px] font-semibold text-slate-500 dark:text-[#A7B4C7]">
                            {subject.code} · Unit {unit.unit_number}
                          </p>
                          <p className="text-sm font-bold text-slate-900 dark:text-[#F1F5F9] truncate">
                            {unit.title}
                          </p>
                        </div>
                        <ChevronRight
                          size={16}
                          className="text-slate-400 dark:text-[#A7B4C7] shrink-0"
                        />
                      </button>
                    ))}
                  </div>
                </section>
              )}

              {/* Group 3: Topics & Published Notes */}
              {results.topics.length > 0 && (
                <section className="space-y-2">
                  <h2 className="text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-[#A7B4C7] flex items-center gap-1.5 px-0.5">
                    <FileText size={13} className="dark:text-[#73A8FF]" />
                    <span>Topics &amp; Notes ({results.topics.length})</span>
                  </h2>
                  <div className="space-y-2">
                    {results.topics.map(
                      ({ subject, unit, topic, snippet, isOffline }) => (
                        <button
                          key={topic.id}
                          type="button"
                          onClick={() => {
                            onClose();
                            onSelectTopic(subject, unit, topic);
                          }}
                          className="w-full text-left bg-white dark:bg-[#17243A] rounded-2xl p-3.5 border border-slate-100 dark:border-[#293950] shadow-xs flex items-center justify-between gap-3 active:scale-[0.99] transition-all"
                        >
                          <div className="min-w-0 flex-1 space-y-1">
                            <div className="flex items-center gap-1.5 text-[11px] font-mono-code font-semibold text-slate-500 dark:text-[#A7B4C7]">
                              <span>
                                {subject.code} · Unit {unit.unit_number}
                              </span>
                              {isOffline && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span className="font-sans text-emerald-700 dark:text-emerald-300 inline-flex items-center gap-0.5">
                                    <WifiOff size={10} />
                                    <span>Offline</span>
                                  </span>
                                </>
                              )}
                            </div>
                            <p className="text-sm font-bold text-slate-900 dark:text-[#F1F5F9] truncate">
                              {topic.title}
                            </p>
                            {snippet && (
                              <p className="text-xs text-slate-500 dark:text-[#A7B4C7] line-clamp-2 leading-relaxed">
                                {snippet}
                              </p>
                            )}
                          </div>
                          <ChevronRight
                            size={16}
                            className="text-slate-400 dark:text-[#A7B4C7] shrink-0"
                          />
                        </button>
                      )
                    )}
                  </div>
                </section>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
