import {
  ArrowLeft,
  BookOpenCheck,
  ChevronDown,
  ChevronUp,
  Search,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useQuestionBook, useUnits } from '../hooks/useAcademicData';
import {
  getSubjectVisual,
  sortSubjectsLogically,
} from '../lib/subjectVisuals';
import type { Subject } from '../types/academic';
import { MarkdownRenderer } from './MarkdownRenderer';
import {
  EmptyStateCard,
  LoadingListSkeleton,
  SupabaseErrorCard,
} from './StatusViews';

interface QuestionBookScreenProps {
  subjects: Subject[];
  onBack: () => void;
}

export function QuestionBookScreen({
  subjects,
  onBack,
}: QuestionBookScreenProps) {
  const orderedSubjects = useMemo(
    () => sortSubjectsLogically(subjects),
    [subjects]
  );

  const [selectedSubjectId, setSelectedSubjectId] = useState<string>(
    orderedSubjects[0]?.id ?? ''
  );
  const [selectedUnitId, setSelectedUnitId] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (!selectedSubjectId && orderedSubjects[0]?.id) {
      setSelectedSubjectId(orderedSubjects[0].id);
    }
  }, [orderedSubjects, selectedSubjectId]);

  const { units, loading: unitsLoading } = useUnits(selectedSubjectId || null);
  const {
    entries,
    loading: entriesLoading,
    error,
    refetch,
  } = useQuestionBook(selectedSubjectId || null, selectedUnitId || null);

  const unitMap = useMemo(
    () => new Map(units.map((u) => [u.id, u])),
    [units]
  );

  const filteredEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return entries;
    return entries.filter(
      (item) =>
        item.question.toLowerCase().includes(q) ||
        item.answer.toLowerCase().includes(q)
    );
  }, [entries, searchQuery]);

  const allExpanded =
    filteredEntries.length > 0 &&
    filteredEntries.every((item) => Boolean(expandedIds[item.id]));

  const handleSelectSubject = (nextSubjectId: string) => {
    setSelectedSubjectId(nextSubjectId);
    setSelectedUnitId('');
    setExpandedIds({});
  };

  const handleSelectUnit = (nextUnitId: string) => {
    setSelectedUnitId(nextUnitId);
    setExpandedIds({});
  };

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const toggleExpandAll = () => {
    if (allExpanded) {
      setExpandedIds({});
      return;
    }
    const next: Record<string, boolean> = {};
    for (const item of filteredEntries) {
      next[item.id] = true;
    }
    setExpandedIds(next);
  };

  const activeSubject = orderedSubjects.find((s) => s.id === selectedSubjectId);

  return (
    <div className="min-h-full bg-[#F6F8FC] dark:bg-[#0B1220]">
      {/* Sticky Header */}
      <header className="sticky top-0 z-10 bg-[#F6F8FC]/95 dark:bg-[#0B1220]/95 backdrop-blur-md border-b border-slate-200/70 dark:border-[#293950] select-none">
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
            <div className="min-w-0">
              <h1 className="font-display text-lg font-bold text-[#0F2747] dark:text-[#F1F5F9] truncate">
                Question Book
              </h1>
            </div>
          </div>

          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EBF1F9] dark:bg-[#17243A] dark:border dark:border-[#293950] text-[#0F2747] dark:text-[#73A8FF] px-3 py-1 text-xs font-semibold tabular-nums shrink-0">
            <BookOpenCheck size={14} />
            <span>
              {entriesLoading ? '—' : `${filteredEntries.length} Q&A`}
            </span>
          </span>
        </div>
      </header>

      <div className="max-w-xl mx-auto px-4 py-4 pb-8 space-y-4">
        {/* Subject Selector */}
        <section className="space-y-2 select-none">
          <div className="flex items-center justify-between px-0.5">
            <span className="text-xs font-semibold text-slate-500 dark:text-[#A7B4C7]">
              Subject
            </span>
            {activeSubject && (
              <span className="text-xs font-semibold text-[#0F2747] dark:text-[#73A8FF] truncate max-w-[220px]">
                {activeSubject.title}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
            {orderedSubjects.map((subject) => {
              const visual = getSubjectVisual(subject);
              const active = subject.id === selectedSubjectId;
              return (
                <button
                  key={subject.id}
                  type="button"
                  onClick={() => handleSelectSubject(subject.id)}
                  className={`min-h-[40px] px-3.5 rounded-2xl text-xs font-bold whitespace-nowrap shrink-0 border transition-all active:scale-95 ${
                    active
                      ? 'bg-[#0F2747] dark:bg-[#19365F] text-white dark:text-[#F1F5F9] border-transparent dark:border-[#3A5A8C] shadow-xs'
                      : 'bg-white dark:bg-[#17243A] text-slate-700 dark:text-[#A7B4C7] border-slate-200/80 dark:border-[#293950]'
                  }`}
                >
                  <span>{visual.shortName}</span>
                  <span
                    className={`ml-1.5 font-mono-code text-[10px] ${
                      active
                        ? 'text-blue-200 dark:text-[#73A8FF]'
                        : 'text-slate-400 dark:text-[#A7B4C7]/75'
                    }`}
                  >
                    {subject.code}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Unit Filter */}
        <section className="space-y-2 select-none">
          <span className="text-xs font-semibold text-slate-500 dark:text-[#A7B4C7] px-0.5">
            Unit
          </span>

          {unitsLoading ? (
            <div className="h-9 w-48 rounded-xl bg-white dark:bg-[#17243A] animate-pulse" />
          ) : (
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
              <button
                type="button"
                onClick={() => handleSelectUnit('')}
                className={`min-h-[36px] px-3 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 border transition-all ${
                  selectedUnitId === ''
                    ? 'bg-[#EBF1F9] dark:bg-[#19365F] text-[#0F2747] dark:text-[#73A8FF] border-[#0F2747]/20 dark:border-[#3A5A8C]'
                    : 'bg-white dark:bg-[#17243A] text-slate-600 dark:text-[#A7B4C7] border-slate-200/70 dark:border-[#293950]'
                }`}
              >
                All Units
              </button>

              {units.map((unit) => {
                const active = selectedUnitId === unit.id;
                return (
                  <button
                    key={unit.id}
                    type="button"
                    onClick={() => handleSelectUnit(unit.id)}
                    className={`min-h-[36px] px-3 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 border transition-all ${
                      active
                        ? 'bg-[#EBF1F9] dark:bg-[#19365F] text-[#0F2747] dark:text-[#73A8FF] border-[#0F2747]/20 dark:border-[#3A5A8C]'
                        : 'bg-white dark:bg-[#17243A] text-slate-600 dark:text-[#A7B4C7] border-slate-200/70 dark:border-[#293950]'
                    }`}
                  >
                    Unit {unit.unit_number}: {unit.title}
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* Search + Expand All Row */}
        <div className="flex items-center gap-2">
          <div className="relative flex-1 min-w-0">
            <Search
              size={15}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 dark:text-[#A7B4C7]"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter questions or answers..."
              aria-label="Filter questions or answers"
              className="w-full h-10 pl-9 pr-8 rounded-xl bg-white dark:bg-[#17243A] border border-slate-200/80 dark:border-[#293950] text-xs sm:text-sm text-slate-900 dark:text-[#F1F5F9] placeholder:text-slate-400 dark:placeholder:text-[#A7B4C7]/60 focus:outline-none focus:ring-2 focus:ring-[#0F2747] dark:focus:ring-[#73A8FF]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear filter"
                className="absolute right-2 top-1/2 -translate-y-1/2 h-6 w-6 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-600 dark:text-[#A7B4C7]"
              >
                <X size={14} />
              </button>
            )}
          </div>

          {filteredEntries.length > 1 && (
            <button
              type="button"
              onClick={toggleExpandAll}
              className="h-10 px-3 rounded-xl bg-white dark:bg-[#17243A] border border-slate-200/80 dark:border-[#293950] text-xs font-semibold text-[#0F2747] dark:text-[#73A8FF] whitespace-nowrap shrink-0"
            >
              {allExpanded ? 'Collapse All' : 'Expand All'}
            </button>
          )}
        </div>

        {/* Q&A Accordion List */}
        {entriesLoading ? (
          <LoadingListSkeleton count={4} />
        ) : error ? (
          <SupabaseErrorCard
            error={error}
            onRetry={refetch}
            contextLabel="Question Book"
          />
        ) : filteredEntries.length === 0 ? (
          <EmptyStateCard
            title={
              searchQuery.trim()
                ? 'No matching questions'
                : 'No exam questions yet'
            }
            description={
              searchQuery.trim()
                ? 'Try clearing the search filter or switching to All Units.'
                : 'Important exam Q&As uploaded for this unit will appear here.'
            }
            actionLabel={searchQuery.trim() ? 'Clear Filter' : 'Back to Home'}
            onAction={
              searchQuery.trim() ? () => setSearchQuery('') : onBack
            }
          />
        ) : (
          <div className="space-y-3">
            {filteredEntries.map((entry, idx) => {
              const isOpen = Boolean(expandedIds[entry.id]);
              const unitObj = entry.unit_id ? unitMap.get(entry.unit_id) : null;

              return (
                <article
                  key={entry.id}
                  className="bg-white dark:bg-[#17243A] rounded-2xl border border-slate-100 dark:border-[#293950] shadow-xs overflow-hidden transition-colors"
                >
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => toggleExpand(entry.id)}
                    className="w-full p-4 text-left flex items-start justify-between gap-3 hover:bg-slate-50/70 dark:hover:bg-[#19365F]/35 transition-colors"
                  >
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono-code text-[11px] font-bold px-2 py-0.5 rounded-md bg-[#EBF1F9] dark:bg-[#111C2E] text-[#0F2747] dark:text-[#73A8FF] tabular-nums">
                          Q{idx + 1}
                        </span>
                        {unitObj && (
                          <span className="text-[11px] font-semibold text-slate-500 dark:text-[#A7B4C7] truncate">
                            Unit {unitObj.unit_number} · {unitObj.title}
                          </span>
                        )}
                      </div>

                      <h2 className="text-sm sm:text-[15px] font-bold text-slate-900 dark:text-[#F1F5F9] leading-snug">
                        {entry.question}
                      </h2>
                    </div>

                    <span className="h-8 w-8 rounded-xl bg-slate-100 dark:bg-[#111C2E] border border-transparent dark:border-[#293950] text-slate-600 dark:text-[#A7B4C7] flex items-center justify-center shrink-0 mt-0.5">
                      {isOpen ? (
                        <ChevronUp size={16} />
                      ) : (
                        <ChevronDown size={16} />
                      )}
                    </span>
                  </button>

                  {isOpen && (
                    <div className="px-4 pb-4 pt-3 border-t border-slate-100 dark:border-[#293950] bg-[#FAFBFD] dark:bg-[#111C2E]/65 space-y-2">
                      <div className="text-[11px] font-bold uppercase tracking-wider text-[#0F2747] dark:text-[#73A8FF]">
                        Answer
                      </div>
                      <MarkdownRenderer markdown={entry.answer} />
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
