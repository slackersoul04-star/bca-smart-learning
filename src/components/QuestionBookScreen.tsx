import {
  ArrowLeft,
  Bookmark,
  BookOpenCheck,
  BookText,
  Calculator,
  CheckCircle2,
  Circle,
  Code2,
  Cpu,
  Eye,
  EyeOff,
  Globe,
  Layers,
  Lightbulb,
  Mic,
  Play,
  RotateCcw,
  Search,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import {
  filterFwuQuestions,
  FWU_ALL_QUESTIONS,
  FWU_SUBJECT_TABS,
  getUnitsForQuestionSubject,
  QUESTION_GROUPS_META,
  type ExcludeAllSubjectCode,
  type FwuQuestionItem,
  type QuestionGroup,
  type QuestionSubjectCode,
} from '../data/fwuQuestionBook';
import type { Subject } from '../types/academic';
import { emitPracticeSync } from '../utils/offlinePracticeSync';
import { QuestionPaperSheet } from './questionBook/QuestionPaperSheet';

const QB_STORAGE_KEY = 'fwu_qb_progress_v1';

interface StoredQbProgress {
  solvedIds: Record<string, boolean>;
  bookmarkedIds: Record<string, boolean>;
}

function loadQbProgress(): StoredQbProgress {
  try {
    const raw = window.localStorage.getItem(QB_STORAGE_KEY);
    if (!raw) return { solvedIds: {}, bookmarkedIds: {} };
    const parsed = JSON.parse(raw) as Partial<StoredQbProgress>;
    return {
      solvedIds:
        parsed.solvedIds && typeof parsed.solvedIds === 'object'
          ? parsed.solvedIds
          : {},
      bookmarkedIds:
        parsed.bookmarkedIds && typeof parsed.bookmarkedIds === 'object'
          ? parsed.bookmarkedIds
          : {},
    };
  } catch {
    return { solvedIds: {}, bookmarkedIds: {} };
  }
}

const SUBJECT_TAB_ICONS: Record<QuestionSubjectCode, typeof Layers> = {
  ALL: Layers,
  BCAN111: BookText,
  BCAM112: Calculator,
  BCAC113: Globe,
  BCAC114: Code2,
  BCAC115: Cpu,
  VIVA: Mic,
};

interface QuestionBookScreenProps {
  subjects?: Subject[];
  onBack: () => void;
  onOpenMathSolver?: (opts?: { query?: string; tab?: string }) => void;
  onOpenPythonLab?: (opts?: {
    code?: string;
    stdin?: string;
    title?: string;
  }) => void;
}

export function QuestionBookScreen({
  onBack,
  onOpenMathSolver,
  onOpenPythonLab,
}: QuestionBookScreenProps) {
  const [selectedSubject, setSelectedSubject] =
    useState<QuestionSubjectCode>('ALL');
  const [selectedUnit, setSelectedUnit] = useState<number | null>(null);
  const [selectedGroup, setSelectedGroup] = useState<QuestionGroup | 'ALL'>(
    'ALL'
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [bookmarkedOnly, setBookmarkedOnly] = useState(false);

  // Self-Test Mode: ON by default (answers hidden until user taps "Reveal Answer")
  const [selfTestMode, setSelfTestMode] = useState(true);
  const [revealedIds, setRevealedIds] = useState<Record<string, boolean>>({});
  const [hintIds, setHintIds] = useState<Record<string, boolean>>({});

  // Offline localStorage Solved & Bookmarked state
  const [progress, setProgress] = useState<StoredQbProgress>(() =>
    loadQbProgress()
  );

  useEffect(() => {
    try {
      window.localStorage.setItem(QB_STORAGE_KEY, JSON.stringify(progress));
      emitPracticeSync();
    } catch {
      // Ignore storage quota errors
    }
  }, [progress]);

  const activeSubjectInfo = useMemo(
    () =>
      FWU_SUBJECT_TABS.find((t) => t.code === selectedSubject) ??
      FWU_SUBJECT_TABS[0],
    [selectedSubject]
  );

  const subjectUnits = useMemo(
    () => getUnitsForQuestionSubject(selectedSubject),
    [selectedSubject]
  );

  const filteredQuestions = useMemo(
    () =>
      filterFwuQuestions({
        subjectCode: selectedSubject,
        unit: selectedUnit,
        group: selectedGroup,
        searchQuery,
        bookmarkedOnly,
        bookmarkedIds: progress.bookmarkedIds,
      }),
    [
      selectedSubject,
      selectedUnit,
      selectedGroup,
      searchQuery,
      bookmarkedOnly,
      progress.bookmarkedIds,
    ]
  );

  // Subject progress summary map
  const subjectStats = useMemo(() => {
    const counts: Record<
      ExcludeAllSubjectCode,
      { total: number; solved: number; bookmarked: number }
    > = {
      BCAN111: { total: 0, solved: 0, bookmarked: 0 },
      BCAM112: { total: 0, solved: 0, bookmarked: 0 },
      BCAC113: { total: 0, solved: 0, bookmarked: 0 },
      BCAC114: { total: 0, solved: 0, bookmarked: 0 },
      BCAC115: { total: 0, solved: 0, bookmarked: 0 },
      VIVA: { total: 0, solved: 0, bookmarked: 0 },
    };

    for (const q of FWU_ALL_QUESTIONS) {
      const bucket = counts[q.subjectCode];
      bucket.total += 1;
      if (progress.solvedIds[q.id]) bucket.solved += 1;
      if (progress.bookmarkedIds[q.id]) bucket.bookmarked += 1;
    }

    const totalAll = FWU_ALL_QUESTIONS.length;
    const solvedAll = Object.values(counts).reduce((s, c) => s + c.solved, 0);
    const bookmarkedAll = Object.values(counts).reduce(
      (s, c) => s + c.bookmarked,
      0
    );

    return {
      bySubject: counts,
      totalAll,
      solvedAll,
      bookmarkedAll,
    };
  }, [progress]);

  const activeProgressSummary = useMemo(() => {
    if (selectedSubject === 'ALL') {
      const pct =
        subjectStats.totalAll > 0
          ? Math.round((subjectStats.solvedAll / subjectStats.totalAll) * 100)
          : 0;
      return {
        label: 'All Sem I Subjects',
        solved: subjectStats.solvedAll,
        total: subjectStats.totalAll,
        bookmarked: subjectStats.bookmarkedAll,
        pct,
      };
    }
    const s = subjectStats.bySubject[selectedSubject];
    const pct = s.total > 0 ? Math.round((s.solved / s.total) * 100) : 0;
    return {
      label: selectedSubject === 'VIVA' ? 'Lab Viva' : selectedSubject,
      solved: s.solved,
      total: s.total,
      bookmarked: s.bookmarked,
      pct,
    };
  }, [selectedSubject, subjectStats]);

  const handleSelectSubject = (code: QuestionSubjectCode) => {
    setSelectedSubject(code);
    setSelectedUnit(null);
    if (code === 'VIVA') {
      setSelectedGroup('ALL');
    }
  };

  const toggleSolved = (id: string) => {
    setProgress((prev) => {
      const next = { ...prev.solvedIds };
      if (next[id]) {
        delete next[id];
      } else {
        next[id] = true;
      }
      return { ...prev, solvedIds: next };
    });
  };

  const toggleBookmarked = (id: string) => {
    setProgress((prev) => {
      const next = { ...prev.bookmarkedIds };
      if (next[id]) {
        delete next[id];
      } else {
        next[id] = true;
      }
      return { ...prev, bookmarkedIds: next };
    });
  };

  const toggleReveal = (id: string) => {
    setRevealedIds((prev) => {
      const currentlyVisible = selfTestMode
        ? Boolean(prev[id])
        : prev[id] !== false;
      return { ...prev, [id]: !currentlyVisible };
    });
  };

  const toggleHint = (id: string) => {
    setHintIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleToggleSelfTestMode = () => {
    setSelfTestMode((prev) => !prev);
    setRevealedIds({});
  };

  const handleClearFilters = () => {
    setSelectedUnit(null);
    setSelectedGroup('ALL');
    setSearchQuery('');
    setBookmarkedOnly(false);
  };

  const hasActiveFilters =
    selectedUnit !== null ||
    selectedGroup !== 'ALL' ||
    searchQuery.trim().length > 0 ||
    bookmarkedOnly;

  return (
    <div className="min-h-full bg-[#F6F8FC] dark:bg-[#0B1220] select-none">
      {/* Sticky Top Header */}
      <header className="sticky top-0 z-20 bg-[#F6F8FC]/95 dark:bg-[#0B1220]/95 backdrop-blur-md border-b border-slate-200/70 dark:border-[#293950]">
        <div className="max-w-3xl mx-auto px-3 sm:px-4 h-14 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={onBack}
              aria-label="Back to Home"
              className="min-h-[44px] min-w-[44px] -ml-1.5 rounded-xl flex items-center justify-center text-[#0F2747] dark:text-[#F1F5F9] hover:bg-white/80 dark:hover:bg-[#17243A] active:scale-95 transition-all shrink-0"
            >
              <ArrowLeft size={21} strokeWidth={2.2} />
            </button>
            <div className="h-8 w-8 rounded-xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-300 flex items-center justify-center shrink-0">
              <BookOpenCheck size={17} strokeWidth={2.2} />
            </div>
            <div className="min-w-0">
              <h1 className="font-display text-base sm:text-lg font-bold text-[#0F2747] dark:text-[#F1F5F9] truncate leading-tight">
                FWU BCA Question Bank
              </h1>
              <p className="text-[11px] font-medium text-slate-500 dark:text-[#A7B4C7] truncate">
                100% Offline Sem I Exam Bank · {FWU_ALL_QUESTIONS.length}{' '}
                Solved Questions
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleToggleSelfTestMode}
            className={`min-h-[38px] px-3 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 transition-all active:scale-95 whitespace-nowrap shrink-0 ${
              selfTestMode
                ? 'bg-[#0F2747] dark:bg-[#19365F] border-transparent dark:border-[#73A8FF]/50 text-white dark:text-[#F1F5F9]'
                : 'bg-white dark:bg-[#17243A] border-slate-200/80 dark:border-[#293950] text-slate-700 dark:text-[#F1F5F9]'
            }`}
          >
            {selfTestMode ? <EyeOff size={14} /> : <Eye size={14} />}
            <span>{selfTestMode ? 'Self-Test ON' : 'All Answers Open'}</span>
          </button>
        </div>
      </header>

      <div className="max-w-3xl mx-auto px-4 pt-3.5 pb-12 space-y-4">
        {/* Subject Selector Tabs */}
        <div
          role="tablist"
          aria-label="FWU BCA 1st Semester Subjects"
          className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1"
        >
          {FWU_SUBJECT_TABS.map((tab) => {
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

        {/* Active Subject Banner & Offline Progress Tracker */}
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
                {activeProgressSummary.label}: {activeProgressSummary.solved}/
                {activeProgressSummary.total} Solved
              </p>
              <p className="text-[11px] font-medium text-slate-500 dark:text-[#A7B4C7] tabular-nums">
                {activeProgressSummary.pct}% Complete ·{' '}
                {activeProgressSummary.bookmarked} Bookmarked
              </p>
            </div>
          </div>

          {/* Progress Bar */}
          <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-[#1E2E4A] overflow-hidden">
            <div
              className="h-full rounded-full bg-emerald-500 transition-all duration-300"
              style={{ width: `${activeProgressSummary.pct}%` }}
            />
          </div>

          {/* Per-Subject Mini Progress Grid when viewing All Subjects */}
          {selectedSubject === 'ALL' && (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-1">
              {(
                [
                  'BCAN111',
                  'BCAM112',
                  'BCAC113',
                  'BCAC114',
                  'BCAC115',
                  'VIVA',
                ] as ExcludeAllSubjectCode[]
              ).map((code) => {
                const stat = subjectStats.bySubject[code];
                const pct =
                  stat.total > 0
                    ? Math.round((stat.solved / stat.total) * 100)
                    : 0;
                return (
                  <button
                    key={code}
                    type="button"
                    onClick={() => handleSelectSubject(code)}
                    className="text-left rounded-xl px-2.5 py-2 bg-slate-50/80 dark:bg-[#0F1A2E] border border-slate-200/70 dark:border-[#293950] hover:border-[#0F2747]/40 dark:hover:border-[#73A8FF]/50 transition-all active:scale-[0.98]"
                  >
                    <div className="flex items-center justify-between gap-1 text-[11px] font-bold text-slate-800 dark:text-[#F1F5F9]">
                      <span>{code === 'VIVA' ? 'Lab Viva' : code}</span>
                      <span className="tabular-nums text-[#0F2747] dark:text-[#73A8FF]">
                        {stat.solved}/{stat.total}
                      </span>
                    </div>
                    <div className="mt-1 h-1.5 w-full rounded-full bg-slate-200/80 dark:bg-[#1E2E4A] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#0F2747] dark:bg-[#73A8FF] transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* Search + Group + Unit Filters */}
        <section className="bg-white dark:bg-[#17243A] rounded-2xl p-3.5 border border-slate-200/80 dark:border-[#293950] shadow-xs space-y-3">
          {/* Search Input & Bookmarked Filter */}
          <div className="flex flex-col sm:flex-row gap-2">
            <div className="relative flex-1">
              <Search
                size={16}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-[#A7B4C7]"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search नेपाली व्याकरण, Matrix, Number System, Python code, Hardware, or Viva..."
                className="w-full min-h-[44px] pl-10 pr-9 rounded-xl bg-slate-50 dark:bg-[#0B1220] border border-slate-200/80 dark:border-[#293950] text-sm text-slate-900 dark:text-[#F1F5F9] placeholder:text-slate-400 focus:outline-none focus:border-[#0F2747] dark:focus:border-[#73A8FF]"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                >
                  <X size={15} />
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => setBookmarkedOnly((prev) => !prev)}
              className={`min-h-[44px] px-3.5 rounded-xl border text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-all active:scale-95 whitespace-nowrap shrink-0 ${
                bookmarkedOnly
                  ? 'bg-amber-500 text-white border-transparent'
                  : 'bg-slate-50 dark:bg-[#0B1220] border-slate-200/80 dark:border-[#293950] text-slate-700 dark:text-[#F1F5F9]'
              }`}
            >
              <Bookmark
                size={14}
                fill={bookmarkedOnly ? 'currentColor' : 'none'}
              />
              <span>Bookmarked ({activeProgressSummary.bookmarked})</span>
            </button>
          </div>

          {/* FWU Board Group Filter (2M / 5M / 10M / Viva) */}
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
            <button
              type="button"
              onClick={() => setSelectedGroup('ALL')}
              className={`min-h-[36px] px-3 rounded-xl border text-xs font-bold whitespace-nowrap shrink-0 transition-all ${
                selectedGroup === 'ALL'
                  ? 'bg-[#0F2747] dark:bg-[#19365F] text-white dark:text-[#F1F5F9] border-transparent'
                  : 'bg-slate-50 dark:bg-[#0B1220] border-slate-200/80 dark:border-[#293950] text-slate-600 dark:text-[#A7B4C7]'
              }`}
            >
              All Groups
            </button>
            {QUESTION_GROUPS_META.map((meta) => {
              const active = selectedGroup === meta.group;
              return (
                <button
                  key={meta.group}
                  type="button"
                  onClick={() => setSelectedGroup(meta.group)}
                  className={`min-h-[36px] px-3 rounded-xl border text-xs font-bold whitespace-nowrap shrink-0 transition-all ${
                    active
                      ? 'bg-[#0F2747] dark:bg-[#19365F] text-white dark:text-[#F1F5F9] border-transparent'
                      : 'bg-slate-50 dark:bg-[#0B1220] border-slate-200/80 dark:border-[#293950] text-slate-600 dark:text-[#A7B4C7]'
                  }`}
                >
                  {meta.shortLabel}
                </button>
              );
            })}
          </div>

          {/* Unit Filter Pills when a single subject is active */}
          {subjectUnits.length > 0 && (
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-0.5">
              <button
                type="button"
                onClick={() => setSelectedUnit(null)}
                className={`min-h-[36px] px-3 rounded-xl border text-xs font-bold whitespace-nowrap shrink-0 transition-all ${
                  selectedUnit === null
                    ? 'bg-emerald-600 text-white border-transparent'
                    : 'bg-slate-50 dark:bg-[#0B1220] border-slate-200/80 dark:border-[#293950] text-slate-600 dark:text-[#A7B4C7]'
                }`}
              >
                All Units
              </button>
              {subjectUnits.map((u) => {
                const active = selectedUnit === u.unit;
                return (
                  <button
                    key={u.unit}
                    type="button"
                    onClick={() => setSelectedUnit(u.unit)}
                    title={u.unitTitle}
                    className={`min-h-[36px] px-3 rounded-xl border text-xs font-bold whitespace-nowrap shrink-0 transition-all ${
                      active
                        ? 'bg-emerald-600 text-white border-transparent'
                        : 'bg-slate-50 dark:bg-[#0B1220] border-slate-200/80 dark:border-[#293950] text-slate-600 dark:text-[#A7B4C7]'
                    }`}
                  >
                    {selectedSubject === 'BCAN111' ? 'एकाइ' : 'Unit'}{' '}
                    {u.unit}: {u.unitTitle} ({u.count})
                  </button>
                );
              })}
            </div>
          )}

          {/* Results Count & Clear Filters */}
          <div className="flex items-center justify-between gap-2 pt-1 text-xs text-slate-500 dark:text-[#A7B4C7]">
            <span>
              Showing{' '}
              <strong className="text-slate-800 dark:text-[#F1F5F9]">
                {filteredQuestions.length}
              </strong>{' '}
              question{filteredQuestions.length === 1 ? '' : 's'}
            </span>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleClearFilters}
                className="inline-flex items-center gap-1 font-bold text-[#0F2747] dark:text-[#73A8FF] hover:underline whitespace-nowrap"
              >
                <RotateCcw size={12} />
                <span>Reset Filters</span>
              </button>
            )}
          </div>
        </section>

        {/* Questions List */}
        {filteredQuestions.length === 0 ? (
          <div className="bg-white dark:bg-[#17243A] rounded-2xl p-8 border border-slate-200/80 dark:border-[#293950] text-center space-y-3">
            <p className="text-sm font-bold text-slate-800 dark:text-[#F1F5F9]">
              No matching exam questions found
            </p>
            <p className="text-xs text-slate-500 dark:text-[#A7B4C7]">
              Try clearing your search keyword, switching subject tabs, or
              resetting group/unit filters.
            </p>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleClearFilters}
                className="min-h-[40px] px-4 rounded-xl bg-[#0F2747] dark:bg-[#19365F] text-white text-xs font-bold inline-flex items-center gap-1.5"
              >
                <RotateCcw size={14} />
                <span>Show All Questions</span>
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            {filteredQuestions.map((item, idx) => (
              <QuestionBankCard
                key={item.id}
                index={idx + 1}
                item={item}
                isSolved={Boolean(progress.solvedIds[item.id])}
                isBookmarked={Boolean(progress.bookmarkedIds[item.id])}
                isHintShown={Boolean(hintIds[item.id])}
                isAnswerVisible={
                  selfTestMode
                    ? Boolean(revealedIds[item.id])
                    : revealedIds[item.id] !== false
                }
                onToggleSolved={() => toggleSolved(item.id)}
                onToggleBookmarked={() => toggleBookmarked(item.id)}
                onToggleHint={() => toggleHint(item.id)}
                onToggleReveal={() => toggleReveal(item.id)}
                onOpenMathSolver={onOpenMathSolver}
                onOpenPythonLab={onOpenPythonLab}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

interface QuestionBankCardProps {
  index: number;
  item: FwuQuestionItem;
  isSolved: boolean;
  isBookmarked: boolean;
  isHintShown: boolean;
  isAnswerVisible: boolean;
  onToggleSolved: () => void;
  onToggleBookmarked: () => void;
  onToggleHint: () => void;
  onToggleReveal: () => void;
  onOpenMathSolver?: (opts?: { query?: string; tab?: string }) => void;
  onOpenPythonLab?: (opts?: {
    code?: string;
    stdin?: string;
    title?: string;
  }) => void;
}

function QuestionBankCard({
  index,
  item,
  isSolved,
  isBookmarked,
  isHintShown,
  isAnswerVisible,
  onToggleSolved,
  onToggleBookmarked,
  onToggleHint,
  onToggleReveal,
  onOpenMathSolver,
  onOpenPythonLab,
}: QuestionBankCardProps) {
  return (
    <article className="bg-white dark:bg-[#17243A] rounded-2xl p-4 sm:p-5 border border-slate-200/80 dark:border-[#293950] shadow-xs space-y-3.5">
      {/* Unboxed Clean Metadata Header + Solved/Bookmark Toggles */}
      <div className="flex items-start justify-between gap-2">
        <p className="text-[11px] sm:text-xs font-bold text-[#0F2747] dark:text-[#73A8FF] leading-snug">
          Q{index} · {item.subjectCode === 'VIVA' ? 'Lab Viva' : item.subjectCode}{' '}
          · {item.subjectCode === 'BCAN111' ? 'एकाइ' : 'Unit'} {item.unit} (
          {item.unitTitle}) · {item.marks}{' '}
          {item.subjectCode === 'BCAN111' ? 'अङ्क' : 'Marks'}
        </p>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onToggleBookmarked}
            aria-label={isBookmarked ? 'Remove bookmark' : 'Bookmark question'}
            title={isBookmarked ? 'Bookmarked' : 'Bookmark'}
            className={`min-h-[36px] min-w-[36px] rounded-xl border flex items-center justify-center transition-all active:scale-95 ${
              isBookmarked
                ? 'bg-amber-50 dark:bg-amber-950/50 border-amber-300 dark:border-amber-700 text-amber-600 dark:text-amber-300'
                : 'bg-slate-50 dark:bg-[#0B1220] border-slate-200/80 dark:border-[#293950] text-slate-400 dark:text-[#A7B4C7] hover:text-amber-500'
            }`}
          >
            <Bookmark
              size={15}
              fill={isBookmarked ? 'currentColor' : 'none'}
            />
          </button>

          <button
            type="button"
            onClick={onToggleSolved}
            className={`min-h-[36px] px-2.5 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 transition-all active:scale-95 whitespace-nowrap ${
              isSolved
                ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-300 dark:border-emerald-700 text-emerald-700 dark:text-emerald-300'
                : 'bg-slate-50 dark:bg-[#0B1220] border-slate-200/80 dark:border-[#293950] text-slate-600 dark:text-[#A7B4C7] hover:text-slate-900 dark:hover:text-[#F1F5F9]'
            }`}
          >
            {isSolved ? <CheckCircle2 size={14} /> : <Circle size={14} />}
            <span>{isSolved ? 'Solved' : 'Mark Solved'}</span>
          </button>
        </div>
      </div>

      {/* Group label */}
      <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-[#A7B4C7] -mt-2">
        {item.group}
      </p>

      {/* Question Text */}
      <h3 className="text-[15px] sm:text-base font-bold text-slate-900 dark:text-[#F1F5F9] leading-relaxed select-text">
        {item.questionText}
      </h3>

      {/* Interactive Self-Test & Cross-Link Controls */}
      <div className="flex flex-wrap items-center gap-2 pt-0.5">
        <button
          type="button"
          onClick={onToggleHint}
          className={`min-h-[40px] px-3.5 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 transition-all active:scale-95 whitespace-nowrap ${
            isHintShown
              ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-300 dark:border-amber-700 text-amber-800 dark:text-amber-300'
              : 'bg-slate-50 dark:bg-[#0B1220] border-slate-200/80 dark:border-[#293950] text-slate-700 dark:text-[#F1F5F9]'
          }`}
        >
          <Lightbulb size={14} />
          <span>{isHintShown ? 'Hide Hint' : 'Show Hint'}</span>
        </button>

        <button
          type="button"
          onClick={onToggleReveal}
          className="min-h-[40px] px-3.5 rounded-xl bg-[#0F2747] dark:bg-[#19365F] text-white dark:text-[#F1F5F9] text-xs font-bold inline-flex items-center gap-1.5 hover:opacity-95 active:scale-95 transition-all whitespace-nowrap"
        >
          {isAnswerVisible ? <EyeOff size={14} /> : <Eye size={14} />}
          <span>{isAnswerVisible ? 'Hide Answer' : 'Reveal Answer'}</span>
        </button>

        {/* Smart Cross-Link: BCAM112 -> Open in Math Solver */}
        {item.subjectCode === 'BCAM112' && onOpenMathSolver && (
          <button
            type="button"
            onClick={() =>
              onOpenMathSolver({
                query: item.solverQuery,
                tab: item.solverTab,
              })
            }
            className="min-h-[40px] px-3.5 rounded-xl bg-blue-50 dark:bg-[#19365F]/70 border border-blue-200 dark:border-[#73A8FF]/40 text-[#0F2747] dark:text-[#73A8FF] text-xs font-bold inline-flex items-center gap-1.5 hover:bg-blue-100 dark:hover:bg-[#19365F] active:scale-95 transition-all whitespace-nowrap"
          >
            <Calculator size={14} />
            <span>Open in Math Solver</span>
          </button>
        )}

        {/* Smart Cross-Link: BCAC114 -> Run in Python Lab */}
        {item.subjectCode === 'BCAC114' &&
          item.pythonCode &&
          onOpenPythonLab && (
            <button
              type="button"
              onClick={() =>
                onOpenPythonLab({
                  code: item.pythonCode,
                  stdin: item.pythonStdin,
                  title: item.answer.headingOrAim,
                })
              }
              className="min-h-[40px] px-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-700/60 text-emerald-800 dark:text-emerald-300 text-xs font-bold inline-flex items-center gap-1.5 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 active:scale-95 transition-all whitespace-nowrap"
            >
              <Play size={14} />
              <span>Run in Python Lab</span>
            </button>
          )}
      </div>

      {/* Inline Hint Box */}
      {isHintShown && (
        <div className="rounded-xl bg-amber-50/80 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-800/50 px-3.5 py-2.5 text-xs sm:text-sm text-amber-900 dark:text-amber-200 leading-relaxed">
          <strong className="font-bold">Exam Hint: </strong>
          {item.hint}
        </div>
      )}

      {/* Clean White Ruled-Paper Handwritten Answer Sheet */}
      {isAnswerVisible && <QuestionPaperSheet item={item} />}
    </article>
  );
}
