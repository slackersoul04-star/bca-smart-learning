import {
  ArrowRight,
  Award,
  BarChart3,
  CheckCircle2,
  ChevronDown,
  Clock,
  Compass,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { toLocalDateKey, useSyllabusSnapshot } from '../hooks/useAcademicData';
import {
  getSubjectVisual,
  sortSubjectsLogically,
} from '../lib/subjectVisuals';
import type {
  QuizAttempt,
  StudyTimeData,
  Subject,
  Unit,
} from '../types/academic';
import {
  PRACTICE_SYNC_EVENT,
  readOfflinePracticeSummary,
  type OfflinePracticeSummary,
} from '../utils/offlinePracticeSync';
import { LoadingListSkeleton, SupabaseErrorCard } from './StatusViews';

interface ProgressScreenProps {
  subjects: Subject[];
  attempts: QuizAttempt[];
  attemptsLoading: boolean;
  completedTopicIds: string[];
  completionDatesByTopic: Record<string, string>;
  completedUnitIds: string[];
  dailyGoal: number;
  studyTime: StudyTimeData;
  onSelectSubject: (subject: Subject) => void;
  onStartRevision: (subject: Subject, unit?: Unit) => void;
  onOpenPractice: () => void;
}

type ActivityRange = 'weekly' | 'monthly';

function CircularRing({
  percent,
  size = 64,
  stroke = 6,
  trackClass = 'stroke-white/25',
  fillClass = 'stroke-white',
  textClass = 'text-white',
}: {
  percent: number;
  size?: number;
  stroke?: number;
  trackClass?: string;
  fillClass?: string;
  textClass?: string;
}) {
  const clamped = Math.max(0, Math.min(100, percent));
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;

  return (
    <div
      className="relative inline-flex items-center justify-center shrink-0"
      style={{ width: size, height: size }}
    >
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          strokeWidth={stroke}
          className={trackClass}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          strokeWidth={stroke}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          className={`${fillClass} transition-all duration-500`}
        />
      </svg>
      <span
        className={`absolute font-mono-code text-xs font-bold tabular-nums ${textClass}`}
      >
        {clamped}%
      </span>
    </div>
  );
}

function formatStudyMinutes(seconds: number): string {
  if (seconds <= 0) return '0m';
  const mins = Math.round(seconds / 60);
  if (mins === 0) return '< 1m';
  if (mins < 60) return `${mins}m`;
  const hrs = Math.floor(mins / 60);
  const rem = mins % 60;
  return rem > 0 ? `${hrs}h ${rem}m` : `${hrs}h`;
}

const WEEKDAY_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

function getCurrentWeekDays(): {
  label: string;
  dateKey: string;
  isToday: boolean;
}[] {
  const now = new Date();
  const day = now.getDay(); // 0 = Sun, 1 = Mon ... 6 = Sat
  const diffToMonday = day === 0 ? -6 : 1 - day;
  const monday = new Date(now);
  monday.setHours(0, 0, 0, 0);
  monday.setDate(now.getDate() + diffToMonday);

  const todayKey = toLocalDateKey(now);

  return WEEKDAY_LABELS.map((label, idx) => {
    const d = new Date(monday);
    d.setDate(monday.getDate() + idx);
    const dateKey = toLocalDateKey(d);
    return {
      label,
      dateKey,
      isToday: dateKey === todayKey,
    };
  });
}

function getTrailing30Days(): {
  label: string;
  shortNum: string;
  dateKey: string;
  isToday: boolean;
}[] {
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  const todayKey = toLocalDateKey(now);
  const days: {
    label: string;
    shortNum: string;
    dateKey: string;
    isToday: boolean;
  }[] = [];

  for (let offset = 29; offset >= 0; offset -= 1) {
    const d = new Date(now);
    d.setDate(now.getDate() - offset);
    const dateKey = toLocalDateKey(d);
    days.push({
      label: d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      shortNum: String(d.getDate()),
      dateKey,
      isToday: dateKey === todayKey,
    });
  }
  return days;
}

export function ProgressScreen({
  subjects,
  attempts,
  attemptsLoading,
  completedTopicIds,
  completionDatesByTopic,
  completedUnitIds,
  dailyGoal,
  studyTime,
  onSelectSubject,
  onStartRevision,
  onOpenPractice,
}: ProgressScreenProps) {
  const { snapshot, loading, error, refetch } = useSyllabusSnapshot();
  const [activityRange, setActivityRange] = useState<ActivityRange>('weekly');
  const [selectedMonthDayKey, setSelectedMonthDayKey] = useState<string | null>(
    null
  );
  const [expandedSubjectIds, setExpandedSubjectIds] = useState<
    Record<string, boolean>
  >({});
  const [offlinePractice, setOfflinePractice] =
    useState<OfflinePracticeSummary>(() => readOfflinePracticeSummary());

  useEffect(() => {
    const sync = () => setOfflinePractice(readOfflinePracticeSummary());
    sync();
    window.addEventListener(PRACTICE_SYNC_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(PRACTICE_SYNC_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  const orderedSubjects = useMemo(
    () => sortSubjectsLogically(subjects),
    [subjects]
  );

  const totalTopics = snapshot.topics.length;
  const totalCompletedTopics = snapshot.topics.filter((t) =>
    completedTopicIds.includes(t.id)
  ).length;
  const totalUnits = snapshot.units.length;
  const totalCompletedUnits = snapshot.units.filter((u) =>
    completedUnitIds.includes(u.id)
  ).length;

  const overallPercent =
    totalTopics > 0
      ? Math.round((totalCompletedTopics / totalTopics) * 100)
      : totalUnits > 0
        ? Math.round((totalCompletedUnits / totalUnits) * 100)
        : 0;

  // Per-unit quiz averages from real quiz_attempts
  const unitQuizStats = useMemo(() => {
    const map = new Map<
      string,
      { attemptsCount: number; averagePercent: number }
    >();
    const buckets = new Map<string, number[]>();

    for (const a of attempts) {
      if (!a.unit_id || !a.total_marks || a.total_marks <= 0) continue;
      const pct = Math.round((a.score / a.total_marks) * 100);
      const list = buckets.get(a.unit_id) ?? [];
      list.push(pct);
      buckets.set(a.unit_id, list);
    }

    buckets.forEach((vals, unitId) => {
      const avg = Math.round(
        vals.reduce((sum, v) => sum + v, 0) / vals.length
      );
      map.set(unitId, { attemptsCount: vals.length, averagePercent: avg });
    });

    return map;
  }, [attempts]);

  // Per-subject & unit-wise completion analytics
  const subjectStats = useMemo(() => {
    return orderedSubjects.map((subject) => {
      const subjectUnits = snapshot.units
        .filter((u) => u.subject_id === subject.id)
        .sort((a, b) => a.unit_number - b.unit_number);
      const subjectUnitIds = new Set(subjectUnits.map((u) => u.id));
      const subjectTopics = snapshot.topics.filter((t) =>
        subjectUnitIds.has(t.unit_id)
      );

      const completedSubjectTopics = subjectTopics.filter((t) =>
        completedTopicIds.includes(t.id)
      );

      const unitDetails = subjectUnits.map((u) => {
        const topicsInUnit = subjectTopics.filter((t) => t.unit_id === u.id);
        const completedInUnit = topicsInUnit.filter((t) =>
          completedTopicIds.includes(t.id)
        ).length;
        const isUnitComplete =
          topicsInUnit.length > 0
            ? completedInUnit === topicsInUnit.length
            : completedUnitIds.includes(u.id);
        const unitPercent =
          topicsInUnit.length > 0
            ? Math.round((completedInUnit / topicsInUnit.length) * 100)
            : isUnitComplete
              ? 100
              : 0;
        const quizInfo = unitQuizStats.get(u.id) ?? null;

        return {
          unit: u,
          topicsCount: topicsInUnit.length,
          completedTopicsCount: completedInUnit,
          isComplete: isUnitComplete,
          percent: unitPercent,
          quizInfo,
        };
      });

      const completedSubjectUnitsCount = unitDetails.filter(
        (ud) => ud.isComplete
      ).length;

      const percent =
        subjectTopics.length > 0
          ? Math.round(
              (completedSubjectTopics.length / subjectTopics.length) * 100
            )
          : subjectUnits.length > 0
            ? Math.round(
                (completedSubjectUnitsCount / subjectUnits.length) * 100
              )
            : 0;

      const firstIncompleteUnit =
        subjectUnits.find((u) => {
          const topicsInUnit = subjectTopics.filter((t) => t.unit_id === u.id);
          if (topicsInUnit.length === 0) {
            return !completedUnitIds.includes(u.id);
          }
          return topicsInUnit.some((t) => !completedTopicIds.includes(t.id));
        }) ?? subjectUnits[0];

      const seconds = studyTime.secondsBySubject[subject.id] ?? 0;

      return {
        subject,
        unitsCount: subjectUnits.length,
        completedUnitsCount: completedSubjectUnitsCount,
        topicsCount: subjectTopics.length,
        completedTopicsCount: completedSubjectTopics.length,
        percent,
        firstIncompleteUnit,
        seconds,
        unitDetails,
      };
    });
  }, [
    completedTopicIds,
    completedUnitIds,
    orderedSubjects,
    snapshot.topics,
    snapshot.units,
    studyTime.secondsBySubject,
    unitQuizStats,
  ]);

  // Quiz Average & Best Score + per-subject average for weak-topic detection
  const quizAnalytics = useMemo(() => {
    if (attempts.length === 0) {
      return {
        averagePercent: null as number | null,
        bestPercent: null as number | null,
        totalAttempts: 0,
        subjectAverages: new Map<string, number>(),
      };
    }

    const percentages: number[] = [];
    const perSubjectBuckets = new Map<string, number[]>();

    for (const a of attempts) {
      const pct =
        a.total_marks > 0 ? Math.round((a.score / a.total_marks) * 100) : 0;
      percentages.push(pct);
      if (a.subject_id) {
        const list = perSubjectBuckets.get(a.subject_id) ?? [];
        list.push(pct);
        perSubjectBuckets.set(a.subject_id, list);
      }
    }

    const avg = Math.round(
      percentages.reduce((sum, v) => sum + v, 0) / percentages.length
    );
    const best = Math.max(...percentages);

    const subjectAverages = new Map<string, number>();
    perSubjectBuckets.forEach((vals, subId) => {
      const subAvg = Math.round(
        vals.reduce((sum, v) => sum + v, 0) / vals.length
      );
      subjectAverages.set(subId, subAvg);
    });

    return {
      averagePercent: avg,
      bestPercent: best,
      totalAttempts: attempts.length,
      subjectAverages,
    };
  }, [attempts]);

  // Study Time by Subject
  const totalStudySeconds = useMemo(
    () =>
      Object.values(studyTime.secondsBySubject).reduce(
        (sum, sec) => sum + sec,
        0
      ),
    [studyTime.secondsBySubject]
  );

  const maxSubjectSeconds = useMemo(
    () => Math.max(60, ...subjectStats.map((s) => s.seconds)),
    [subjectStats]
  );

  // Weekly & Monthly (30-Day) Activity from real study time, topic completions & quiz attempts
  const { weeklyActivity, monthlyActivity } = useMemo(() => {
    const topicCountByDate = new Map<string, number>();
    Object.values(completionDatesByTopic).forEach((iso) => {
      const key = toLocalDateKey(iso);
      if (key) {
        topicCountByDate.set(key, (topicCountByDate.get(key) ?? 0) + 1);
      }
    });

    const quizCountByDate = new Map<string, number>();
    attempts.forEach((a) => {
      const key = toLocalDateKey(a.created_at);
      if (key) {
        quizCountByDate.set(key, (quizCountByDate.get(key) ?? 0) + 1);
      }
    });

    const buildRows = <
      T extends { label: string; dateKey: string; isToday: boolean },
    >(
      days: T[]
    ) => {
      const rows = days.map((d) => {
        const minutes = Math.round(
          (studyTime.secondsByDate[d.dateKey] ?? 0) / 60
        );
        const topicsDone = topicCountByDate.get(d.dateKey) ?? 0;
        const quizzesDone = quizCountByDate.get(d.dateKey) ?? 0;
        const score = minutes + topicsDone * 8 + quizzesDone * 10;
        return {
          ...d,
          minutes,
          topicsDone,
          quizzesDone,
          score,
        };
      });

      const maxScore = Math.max(10, ...rows.map((r) => r.score));
      const totalMinutes = rows.reduce((sum, r) => sum + r.minutes, 0);
      const totalTopicsDone = rows.reduce((sum, r) => sum + r.topicsDone, 0);
      const totalQuizzesDone = rows.reduce((sum, r) => sum + r.quizzesDone, 0);
      const activeDays = rows.filter((r) => r.score > 0).length;

      return {
        rows,
        maxScore,
        totalMinutes,
        totalTopicsDone,
        totalQuizzesDone,
        activeDays,
      };
    };

    return {
      weeklyActivity: buildRows(getCurrentWeekDays()),
      monthlyActivity: buildRows(getTrailing30Days()),
    };
  }, [attempts, completionDatesByTopic, studyTime.secondsByDate]);

  const activeMonthDay = useMemo(() => {
    if (!selectedMonthDayKey) return null;
    return (
      monthlyActivity.rows.find((r) => r.dateKey === selectedMonthDayKey) ??
      null
    );
  }, [monthlyActivity.rows, selectedMonthDayKey]);

  // Weak-Topic / Recommended Next Step Advisor
  const recommendation = useMemo(() => {
    if (subjectStats.length === 0) return null;

    let weakestQuizEntry: {
      stat: (typeof subjectStats)[number];
      avg: number;
    } | null = null;

    for (const stat of subjectStats) {
      const avg = quizAnalytics.subjectAverages.get(stat.subject.id);
      if (avg !== undefined && avg < 75) {
        if (!weakestQuizEntry || avg < weakestQuizEntry.avg) {
          weakestQuizEntry = { stat, avg };
        }
      }
    }

    if (weakestQuizEntry) {
      const { stat, avg } = weakestQuizEntry;
      const unitLabel = stat.firstIncompleteUnit
        ? `Unit ${stat.firstIncompleteUnit.unit_number}: ${stat.firstIncompleteUnit.title}`
        : 'Core Concepts';
      return {
        subject: stat.subject,
        unit: stat.firstIncompleteUnit,
        badge: 'Weak-Topic Focus',
        title: `Revise ${stat.subject.code} · ${stat.subject.title}`,
        reason: `Your quiz average in ${getSubjectVisual(stat.subject).shortName} is ${avg}%. Revisit ${unitLabel} and try a quick practice quiz.`,
      };
    }

    const incompleteSubjects = subjectStats.filter((s) => s.percent < 100);
    const targetStat =
      incompleteSubjects.length > 0
        ? [...incompleteSubjects].sort((a, b) => a.percent - b.percent)[0]
        : subjectStats[0];

    const unitLabel = targetStat.firstIncompleteUnit
      ? `Unit ${targetStat.firstIncompleteUnit.unit_number} (${targetStat.firstIncompleteUnit.title})`
      : 'the next module';

    return {
      subject: targetStat.subject,
      unit: targetStat.firstIncompleteUnit,
      badge:
        targetStat.percent === 100 ? 'Exam Revision' : 'Recommended Next Step',
      title:
        targetStat.percent === 100
          ? `Final Review: ${targetStat.subject.code}`
          : `Continue ${targetStat.subject.code} · ${getSubjectVisual(targetStat.subject).shortName}`,
      reason:
        targetStat.percent === 100
          ? `All Semester 1 units look strong! Take a Mock Exam or review ${targetStat.subject.title}.`
          : `${getSubjectVisual(targetStat.subject).shortName} is at ${targetStat.percent}% completion. Tackle ${unitLabel} next to balance your Semester 1 progress.`,
    };
  }, [quizAnalytics.subjectAverages, subjectStats]);

  const toggleSubjectExpand = (subjectId: string) => {
    setExpandedSubjectIds((prev) => ({
      ...prev,
      [subjectId]: !prev[subjectId],
    }));
  };

  return (
    <div className="min-h-full bg-[#F6F8FC] dark:bg-[#0B1220] select-none">
      {/* Sticky Top Header */}
      <header className="sticky top-0 z-10 bg-[#F6F8FC]/90 dark:bg-[#0B1220]/90 backdrop-blur-md">
        <div className="max-w-xl mx-auto px-4 h-14 flex items-center justify-between">
          <h1 className="font-display text-xl font-bold text-[#0F2747] dark:text-[#F1F5F9] tracking-tight">
            Your Progress
          </h1>
          <span className="rounded-full bg-[#EBF1F9] dark:bg-[#17243A] dark:border dark:border-[#293950] text-[#0F2747] dark:text-[#73A8FF] px-3 py-1 text-xs font-semibold tabular-nums">
            Goal: {dailyGoal}/day
          </span>
        </div>
      </header>

      <div className="max-w-xl mx-auto px-4 pt-1 pb-8 space-y-4">
        {/* 1. Overall Syllabus Completion Card with Bold Percentage Bar */}
        <section className="rounded-3xl p-5 bg-gradient-to-br from-[#0F2747] via-[#1E3A8A] to-[#312E81] dark:from-[#19365F] dark:via-[#17243A] dark:to-[#111C2E] dark:border dark:border-[#293950] text-white dark:text-[#F1F5F9] shadow-md space-y-4">
          <div className="flex items-center justify-between gap-4">
            <div className="space-y-1 min-w-0">
              <span className="inline-block rounded-full bg-white/15 dark:bg-[#111C2E]/80 dark:border dark:border-[#293950] px-2.5 py-0.5 text-[11px] font-semibold text-blue-100 dark:text-[#73A8FF]">
                FWU BCA Semester 1
              </span>
              <h2 className="text-xl font-bold tracking-tight">
                Overall Syllabus Completion
              </h2>
              <p className="text-xs sm:text-sm text-blue-100/90 dark:text-[#A7B4C7] tabular-nums">
                {loading
                  ? 'Calculating syllabus progress...'
                  : `${totalCompletedTopics} of ${totalTopics} Topics · ${totalCompletedUnits} of ${totalUnits} Units`}
              </p>
            </div>

            <CircularRing percent={overallPercent} size={66} stroke={6} />
          </div>

          <div className="space-y-1.5">
            <div className="h-3 w-full rounded-full bg-white/20 dark:bg-[#0B1220]/70 overflow-hidden">
              <div
                className="h-full rounded-full bg-emerald-400 transition-all duration-500"
                style={{ width: `${overallPercent}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-[11px] text-blue-100/85 dark:text-[#A7B4C7] tabular-nums">
              <span>
                {orderedSubjects.length}{' '}
                {orderedSubjects.length === 1 ? 'Subject' : 'Subjects'}
              </span>
              <span className="font-mono-code font-bold dark:text-[#F1F5F9]">
                {overallPercent}% Complete
              </span>
            </div>
          </div>
        </section>

        {/* 2. Quiz Average & Best Score Summary */}
        <section
          aria-label="Quiz performance"
          className="grid grid-cols-2 gap-3"
        >
          <div className="bg-white dark:bg-[#17243A] rounded-2xl p-4 border border-slate-100 dark:border-[#293950] shadow-sm space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500 dark:text-[#A7B4C7]">
                Quiz Average
              </span>
              <span className="h-8 w-8 rounded-xl bg-blue-50 dark:bg-[#111C2E] text-blue-600 dark:text-[#73A8FF] flex items-center justify-center">
                <TrendingUp size={16} />
              </span>
            </div>
            <p className="font-mono-code text-2xl font-bold text-[#0F2747] dark:text-[#F1F5F9] tabular-nums">
              {attemptsLoading
                ? '...'
                : quizAnalytics.averagePercent !== null
                  ? `${quizAnalytics.averagePercent}%`
                  : '—'}
            </p>
            <p className="text-[11px] text-slate-500 dark:text-[#A7B4C7] tabular-nums">
              {quizAnalytics.totalAttempts === 0
                ? 'No attempts yet'
                : `Across ${quizAnalytics.totalAttempts} ${
                    quizAnalytics.totalAttempts === 1 ? 'attempt' : 'attempts'
                  }`}
            </p>
          </div>

          <div className="bg-white dark:bg-[#17243A] rounded-2xl p-4 border border-slate-100 dark:border-[#293950] shadow-sm space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500 dark:text-[#A7B4C7]">
                Best Score
              </span>
              <span className="h-8 w-8 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-300 flex items-center justify-center">
                <Award size={16} />
              </span>
            </div>
            <p className="font-mono-code text-2xl font-bold text-emerald-700 dark:text-emerald-300 tabular-nums">
              {attemptsLoading
                ? '...'
                : quizAnalytics.bestPercent !== null
                  ? `${quizAnalytics.bestPercent}%`
                  : '—'}
            </p>
            <button
              type="button"
              onClick={onOpenPractice}
              className="text-[11px] font-bold text-[#0F2747] dark:text-[#73A8FF] hover:underline inline-flex items-center gap-1"
            >
              <span>
                {quizAnalytics.totalAttempts === 0
                  ? 'Take Quick Quiz'
                  : 'Practice Again'}
              </span>
              <ArrowRight size={11} />
            </button>
          </div>
        </section>

        {/* 2b. Offline Question Bank & Quick Quiz Solved Tracker */}
        <section
          aria-label="Offline practice progress"
          className="bg-white dark:bg-[#17243A] rounded-2xl p-4 border border-slate-100 dark:border-[#293950] shadow-sm space-y-3"
        >
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-display text-sm font-bold text-[#0F2747] dark:text-[#F1F5F9]">
              Question Book &amp; Quick Quiz Sync
            </h3>
            <span className="font-mono-code text-xs font-bold text-emerald-700 dark:text-emerald-300 tabular-nums">
              {offlinePractice.combinedSolvedCount}/
              {offlinePractice.combinedTotalCount} Solved
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="rounded-xl bg-[#F6F8FC] dark:bg-[#111C2E] border border-transparent dark:border-[#293950] px-2.5 py-2">
              <p className="font-mono-code text-sm font-bold text-[#0F2747] dark:text-[#73A8FF] tabular-nums">
                {offlinePractice.qbSolvedCount}/{offlinePractice.qbTotalCount}
              </p>
              <p className="text-[10px] font-semibold text-slate-500 dark:text-[#A7B4C7]">
                QB Solved
              </p>
            </div>
            <div className="rounded-xl bg-[#F6F8FC] dark:bg-[#111C2E] border border-transparent dark:border-[#293950] px-2.5 py-2">
              <p className="font-mono-code text-sm font-bold text-emerald-700 dark:text-emerald-300 tabular-nums">
                {offlinePractice.quizMasteredCount}/
                {offlinePractice.quizTotalCount}
              </p>
              <p className="text-[10px] font-semibold text-slate-500 dark:text-[#A7B4C7]">
                MCQs Solved
              </p>
            </div>
            <div className="rounded-xl bg-[#F6F8FC] dark:bg-[#111C2E] border border-transparent dark:border-[#293950] px-2.5 py-2">
              <p className="font-mono-code text-sm font-bold text-amber-700 dark:text-amber-300 tabular-nums">
                {offlinePractice.sprintStreak}d ·{' '}
                {offlinePractice.quizMistakesCount}
              </p>
              <p className="text-[10px] font-semibold text-slate-500 dark:text-[#A7B4C7]">
                Streak · Mistakes
              </p>
            </div>
          </div>
        </section>

        {loading ? (
          <LoadingListSkeleton count={4} />
        ) : error ? (
          <SupabaseErrorCard
            error={error}
            onRetry={refetch}
            contextLabel="progress data"
          />
        ) : (
          <>
            {/* 3. Subject-Wise Completion Bars with Expandable Unit Breakdown */}
            <section className="bg-white dark:bg-[#17243A] rounded-2xl p-4 border border-slate-100 dark:border-[#293950] shadow-sm space-y-3.5">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-sm font-bold text-[#0F2747] dark:text-[#F1F5F9]">
                  Subject &amp; Unit Breakdown
                </h3>
                <span className="text-[11px] font-semibold text-slate-500 dark:text-[#A7B4C7]">
                  Expand units
                </span>
              </div>

              <div className="space-y-3">
                {subjectStats.map(
                  ({
                    subject,
                    unitsCount,
                    completedUnitsCount,
                    topicsCount,
                    completedTopicsCount,
                    percent,
                    unitDetails,
                  }) => {
                    const visual = getSubjectVisual(subject);
                    const Icon = visual.icon;
                    const isExpanded = Boolean(expandedSubjectIds[subject.id]);
                    const subjectQuizAvg = quizAnalytics.subjectAverages.get(
                      subject.id
                    );

                    return (
                      <div
                        key={subject.id}
                        className="rounded-2xl border border-slate-100 dark:border-[#293950] bg-[#F6F8FC]/60 dark:bg-[#111C2E] overflow-hidden"
                      >
                        <div className="p-3 space-y-2.5">
                          <div className="flex items-center justify-between gap-2">
                            <button
                              type="button"
                              onClick={() => onSelectSubject(subject)}
                              className="flex items-center gap-2.5 min-w-0 flex-1 text-left active:scale-[0.99] transition-transform"
                            >
                              <span
                                className={`h-8 w-8 rounded-lg flex items-center justify-center shrink-0 ${visual.listIconBox}`}
                              >
                                <Icon size={16} strokeWidth={2.1} />
                              </span>
                              <div className="min-w-0">
                                <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-[#F1F5F9] truncate">
                                  {subject.code} · {visual.shortName}
                                </p>
                                <p className="text-[11px] text-slate-500 dark:text-[#A7B4C7] tabular-nums">
                                  {completedTopicsCount}/{topicsCount} Topics ·{' '}
                                  {completedUnitsCount}/{unitsCount} Units
                                  {subjectQuizAvg !== undefined
                                    ? ` · Quiz ${subjectQuizAvg}%`
                                    : ''}
                                </p>
                              </div>
                            </button>

                            <div className="flex items-center gap-1.5 shrink-0">
                              <span className="font-mono-code text-xs font-bold text-[#0F2747] dark:text-[#73A8FF] tabular-nums">
                                {percent}%
                              </span>
                              <button
                                type="button"
                                onClick={() => toggleSubjectExpand(subject.id)}
                                aria-expanded={isExpanded}
                                aria-label={`Toggle unit-wise breakdown for ${subject.title}`}
                                className="h-8 w-8 rounded-lg bg-white dark:bg-[#17243A] border border-slate-200/80 dark:border-[#293950] text-slate-500 dark:text-[#A7B4C7] flex items-center justify-center hover:text-[#0F2747] dark:hover:text-[#F1F5F9] transition-colors"
                              >
                                <ChevronDown
                                  size={15}
                                  className={`transition-transform duration-150 ${
                                    isExpanded ? 'rotate-180' : ''
                                  }`}
                                />
                              </button>
                            </div>
                          </div>

                          <div className="h-2 w-full rounded-full bg-slate-200/75 dark:bg-[#17243A] overflow-hidden">
                            <div
                              className={`h-full rounded-full bg-gradient-to-r ${visual.headerGradient} transition-all duration-500`}
                              style={{ width: `${percent}%` }}
                            />
                          </div>
                        </div>

                        {isExpanded && (
                          <div className="border-t border-slate-200/70 dark:border-[#293950] bg-white dark:bg-[#17243A] px-3 py-2.5 space-y-2">
                            {unitDetails.length === 0 ? (
                              <p className="text-xs text-slate-500 dark:text-[#A7B4C7] py-1">
                                No units published for this subject yet.
                              </p>
                            ) : (
                              unitDetails.map((ud) => (
                                <button
                                  key={ud.unit.id}
                                  type="button"
                                  onClick={() =>
                                    onStartRevision(subject, ud.unit)
                                  }
                                  className="w-full text-left rounded-xl px-2.5 py-2 hover:bg-[#F6F8FC] dark:hover:bg-[#111C2E] transition-colors flex items-center justify-between gap-2"
                                >
                                  <div className="min-w-0 flex-1 space-y-1">
                                    <div className="flex items-center gap-1.5 min-w-0">
                                      {ud.isComplete && (
                                        <CheckCircle2
                                          size={13}
                                          className="text-emerald-600 dark:text-emerald-400 shrink-0"
                                        />
                                      )}
                                      <p className="text-xs font-semibold text-slate-800 dark:text-[#F1F5F9] truncate">
                                        Unit {ud.unit.unit_number}:{' '}
                                        {ud.unit.title}
                                      </p>
                                    </div>
                                    <div className="flex items-center gap-2 text-[10px] text-slate-500 dark:text-[#A7B4C7] tabular-nums">
                                      <span>
                                        {ud.completedTopicsCount}/
                                        {ud.topicsCount} topics
                                      </span>
                                      {ud.quizInfo && (
                                        <>
                                          <span aria-hidden="true">·</span>
                                          <span
                                            className={`font-semibold ${
                                              ud.quizInfo.averagePercent >= 75
                                                ? 'text-emerald-600 dark:text-emerald-400'
                                                : 'text-amber-600 dark:text-amber-400'
                                            }`}
                                          >
                                            Quiz avg {ud.quizInfo.averagePercent}%
                                            ({ud.quizInfo.attemptsCount})
                                          </span>
                                        </>
                                      )}
                                    </div>
                                  </div>

                                  <span className="font-mono-code text-[11px] font-bold text-[#0F2747] dark:text-[#73A8FF] tabular-nums shrink-0">
                                    {ud.percent}%
                                  </span>
                                </button>
                              ))
                            )}
                          </div>
                        )}
                      </div>
                    );
                  }
                )}
              </div>
            </section>

            {/* 4. Weekly / Monthly Activity Chart */}
            <section className="bg-white dark:bg-[#17243A] rounded-2xl p-4 border border-slate-100 dark:border-[#293950] shadow-sm space-y-3.5">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-2">
                  <BarChart3
                    size={16}
                    className="text-[#0F2747] dark:text-[#73A8FF]"
                  />
                  <h3 className="font-display text-sm font-bold text-[#0F2747] dark:text-[#F1F5F9]">
                    {activityRange === 'weekly'
                      ? 'Weekly Activity (Mon–Sun)'
                      : 'Monthly Activity (Last 30 Days)'}
                  </h3>
                </div>

                {/* Weekly / Monthly Toggle */}
                <div
                  role="group"
                  aria-label="Activity chart range"
                  className="inline-flex p-0.5 rounded-xl bg-slate-100 dark:bg-[#111C2E] border border-transparent dark:border-[#293950]"
                >
                  <button
                    type="button"
                    onClick={() => setActivityRange('weekly')}
                    aria-pressed={activityRange === 'weekly'}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors ${
                      activityRange === 'weekly'
                        ? 'bg-white dark:bg-[#19365F] text-[#0F2747] dark:text-[#F1F5F9] shadow-xs'
                        : 'text-slate-500 dark:text-[#A7B4C7] hover:dark:text-[#F1F5F9]'
                    }`}
                  >
                    Weekly
                  </button>
                  <button
                    type="button"
                    onClick={() => setActivityRange('monthly')}
                    aria-pressed={activityRange === 'monthly'}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors ${
                      activityRange === 'monthly'
                        ? 'bg-white dark:bg-[#19365F] text-[#0F2747] dark:text-[#F1F5F9] shadow-xs'
                        : 'text-slate-500 dark:text-[#A7B4C7] hover:dark:text-[#F1F5F9]'
                    }`}
                  >
                    Monthly
                  </button>
                </div>
              </div>

              {activityRange === 'weekly' ? (
                <>
                  <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500 dark:text-[#A7B4C7] tabular-nums">
                    <span>
                      {weeklyActivity.activeDays} active{' '}
                      {weeklyActivity.activeDays === 1 ? 'day' : 'days'} this
                      week
                    </span>
                    <span>
                      {weeklyActivity.totalMinutes}m ·{' '}
                      {weeklyActivity.totalTopicsDone} topics ·{' '}
                      {weeklyActivity.totalQuizzesDone} quizzes
                    </span>
                  </div>

                  <div className="grid grid-cols-7 gap-1.5 items-end h-32 pt-4 pb-1 px-1">
                    {weeklyActivity.rows.map((day) => {
                      const barPct =
                        day.score > 0
                          ? Math.max(
                              14,
                              Math.round(
                                (day.score / weeklyActivity.maxScore) * 100
                              )
                            )
                          : 6;
                      const totalMilestones = day.topicsDone + day.quizzesDone;

                      return (
                        <div
                          key={day.dateKey}
                          className="flex flex-col items-center justify-end h-full gap-1.5"
                        >
                          <span className="font-mono-code text-[10px] font-semibold text-slate-500 dark:text-[#A7B4C7] tabular-nums h-3.5">
                            {day.minutes > 0
                              ? `${day.minutes}m`
                              : totalMilestones > 0
                                ? `${totalMilestones}`
                                : ''}
                          </span>

                          <div className="w-full flex-1 flex items-end justify-center">
                            <div
                              title={`${day.label}: ${day.minutes}m study, ${day.topicsDone} topics, ${day.quizzesDone} quizzes`}
                              className={`w-full max-w-[26px] rounded-t-lg transition-all duration-300 ${
                                day.score === 0
                                  ? 'bg-slate-100 dark:bg-[#111C2E]'
                                  : day.isToday
                                    ? 'bg-[#0F2747] dark:bg-[#73A8FF]'
                                    : 'bg-blue-400/80 dark:bg-[#3B6CB7]'
                              }`}
                              style={{ height: `${barPct}%` }}
                            />
                          </div>

                          <span
                            className={`text-[11px] font-semibold ${
                              day.isToday
                                ? 'text-[#0F2747] dark:text-[#73A8FF] font-bold'
                                : 'text-slate-500 dark:text-[#A7B4C7]'
                            }`}
                          >
                            {day.label}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </>
              ) : (
                <div className="space-y-3">
                  <div className="grid grid-cols-3 gap-2">
                    <div className="rounded-xl bg-[#F6F8FC] dark:bg-[#111C2E] border border-transparent dark:border-[#293950] px-2.5 py-2 text-center">
                      <p className="font-mono-code text-sm font-bold text-[#0F2747] dark:text-[#F1F5F9] tabular-nums">
                        {monthlyActivity.totalMinutes}m
                      </p>
                      <p className="text-[10px] text-slate-500 dark:text-[#A7B4C7] font-semibold">
                        Study Time
                      </p>
                    </div>
                    <div className="rounded-xl bg-[#F6F8FC] dark:bg-[#111C2E] border border-transparent dark:border-[#293950] px-2.5 py-2 text-center">
                      <p className="font-mono-code text-sm font-bold text-[#0F2747] dark:text-[#F1F5F9] tabular-nums">
                        {monthlyActivity.totalTopicsDone}
                      </p>
                      <p className="text-[10px] text-slate-500 dark:text-[#A7B4C7] font-semibold">
                        Topics Done
                      </p>
                    </div>
                    <div className="rounded-xl bg-[#F6F8FC] dark:bg-[#111C2E] border border-transparent dark:border-[#293950] px-2.5 py-2 text-center">
                      <p className="font-mono-code text-sm font-bold text-[#0F2747] dark:text-[#F1F5F9] tabular-nums">
                        {monthlyActivity.activeDays}/30
                      </p>
                      <p className="text-[10px] text-slate-500 dark:text-[#A7B4C7] font-semibold">
                        Active Days
                      </p>
                    </div>
                  </div>

                  {/* 30-day compact bar chart */}
                  <div className="grid grid-cols-[repeat(30,minmax(0,1fr))] gap-0.5 items-end h-28 pt-2 pb-1">
                    {monthlyActivity.rows.map((day) => {
                      const barPct =
                        day.score > 0
                          ? Math.max(
                              14,
                              Math.round(
                                (day.score / monthlyActivity.maxScore) * 100
                              )
                            )
                          : 8;
                      const isSelected = selectedMonthDayKey === day.dateKey;

                      return (
                        <button
                          key={day.dateKey}
                          type="button"
                          onClick={() =>
                            setSelectedMonthDayKey((prev) =>
                              prev === day.dateKey ? null : day.dateKey
                            )
                          }
                          title={`${day.label}: ${day.minutes}m study, ${day.topicsDone} topics, ${day.quizzesDone} quizzes`}
                          aria-label={`${day.label}: ${day.minutes}m study, ${day.topicsDone} topics`}
                          className="h-full flex items-end justify-center group focus:outline-none"
                        >
                          <span
                            className={`w-full rounded-t transition-all duration-200 ${
                              isSelected
                                ? 'bg-amber-500 dark:bg-amber-400'
                                : day.score === 0
                                  ? 'bg-slate-100 dark:bg-[#111C2E] group-hover:bg-slate-200 dark:group-hover:bg-[#19365F]/50'
                                  : day.isToday
                                    ? 'bg-[#0F2747] dark:bg-[#73A8FF]'
                                    : 'bg-blue-400/85 dark:bg-[#3B6CB7]'
                            }`}
                            style={{ height: `${barPct}%` }}
                          />
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex items-center justify-between text-[10px] text-slate-400 dark:text-[#A7B4C7] font-mono-code">
                    <span>{monthlyActivity.rows[0]?.label}</span>
                    <span>
                      {activeMonthDay
                        ? `${activeMonthDay.label}: ${activeMonthDay.minutes}m · ${activeMonthDay.topicsDone} topics · ${activeMonthDay.quizzesDone} quizzes`
                        : 'Tap any bar to inspect day'}
                    </span>
                    <span>Today</span>
                  </div>
                </div>
              )}
            </section>

            {/* 5. Study Time by Subject */}
            <section className="bg-white dark:bg-[#17243A] rounded-2xl p-4 border border-slate-100 dark:border-[#293950] shadow-sm space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Clock
                    size={16}
                    className="text-[#0F2747] dark:text-[#73A8FF]"
                  />
                  <h3 className="font-display text-sm font-bold text-[#0F2747] dark:text-[#F1F5F9]">
                    Study Time by Subject
                  </h3>
                </div>
                <span className="font-mono-code text-xs font-bold text-[#0F2747] dark:text-[#73A8FF] tabular-nums">
                  Total: {formatStudyMinutes(totalStudySeconds)}
                </span>
              </div>

              <div className="space-y-2.5">
                {subjectStats.map(({ subject, seconds }) => {
                  const visual = getSubjectVisual(subject);
                  const widthPct =
                    seconds > 0
                      ? Math.max(
                          8,
                          Math.round((seconds / maxSubjectSeconds) * 100)
                        )
                      : 0;
                  return (
                    <div key={subject.id} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-slate-700 dark:text-[#F1F5F9]">
                          {subject.code} · {visual.shortName}
                        </span>
                        <span className="font-mono-code font-bold text-slate-600 dark:text-[#A7B4C7] tabular-nums">
                          {formatStudyMinutes(seconds)}
                        </span>
                      </div>
                      <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-[#111C2E] overflow-hidden">
                        <div
                          className={`h-full rounded-full bg-gradient-to-r ${visual.headerGradient} transition-all duration-300`}
                          style={{ width: `${widthPct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* 6. Recommended Next Step / Weak-Topic Revision Card */}
            {recommendation && (
              <section className="rounded-3xl p-5 bg-gradient-to-br from-amber-50 via-white to-blue-50 dark:from-[#19365F]/80 dark:via-[#17243A] dark:to-[#111C2E] border border-amber-200/80 dark:border-[#293950] shadow-sm space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 dark:bg-amber-950/70 text-amber-800 dark:text-amber-200 px-3 py-1 text-[11px] font-bold">
                    <Sparkles size={12} />
                    <span>{recommendation.badge}</span>
                  </span>
                  <Compass
                    size={18}
                    className="text-[#0F2747] dark:text-[#73A8FF]"
                  />
                </div>

                <div className="space-y-1">
                  <h3 className="font-display text-base font-bold text-[#0F2747] dark:text-[#F1F5F9]">
                    {recommendation.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-[#A7B4C7] leading-relaxed">
                    {recommendation.reason}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    onStartRevision(recommendation.subject, recommendation.unit)
                  }
                  className="w-full min-h-[46px] rounded-2xl bg-[#0F2747] dark:bg-[#19365F] text-white dark:text-[#F1F5F9] dark:border dark:border-[#335688] text-sm font-bold flex items-center justify-center gap-2 hover:bg-[#163661] dark:hover:bg-[#22477B] active:scale-[0.98] transition-all shadow-sm"
                >
                  <span>Revise Now</span>
                  <ArrowRight size={16} />
                </button>
              </section>
            )}
          </>
        )}
      </div>
    </div>
  );
}
