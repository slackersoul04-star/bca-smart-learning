import {
  ArrowRight,
  Bell,
  BellRing,
  Bookmark,
  BookOpenCheck,
  Calculator,
  CalendarCheck2,
  Check,
  CheckCircle2,
  ChevronRight,
  ClipboardCheck,
  GraduationCap,
  Play,
  Plus,
  Search,
  Target,
  Terminal,
  Trash2,
  X,
} from 'lucide-react';
import { useState } from 'react';
import {
  getSubjectVisual,
  sortSubjectsLogically,
} from '../lib/subjectVisuals';
import type {
  AppNotification,
  ContinueLearningRecord,
  StudyTarget,
  Subject,
  SupabaseQueryError,
} from '../types/academic';
import { NotificationsBellDrawer } from './NotificationsBellDrawer';
import { PWAInstallButton } from './PWAControls';
import { SupabaseErrorCard } from './StatusViews';

interface HomeScreenProps {
  subjects: Subject[];
  loading: boolean;
  error: SupabaseQueryError | null;
  onRetry: () => void;
  continueLearning: ContinueLearningRecord | null;
  dailyGoal: number;
  completedTodayCount: number;
  savedHubCount: number;
  targets: StudyTarget[];
  onSelectSubject: (subject: Subject) => void;
  onResumeStudy: () => void;
  onOpenQuestionBook: () => void;
  onOpenPractice: () => void;
  onOpenMathSolver: () => void;
  onOpenPythonLab: () => void;
  onOpenSavedHub: () => void;
  onOpenSearch: () => void;
  onAddTarget: (title: string, subjectCode?: string) => void;
  onToggleTarget: (id: string) => void;
  onRemoveTarget: (id: string) => void;
  pushSupported: boolean;
  pushSubscribed: boolean;
  pushBusy: boolean;
  pushFeedback: { type: 'success' | 'error'; message: string } | null;
  onClearPushFeedback: () => void;
  onTogglePhoneAlerts: () => void;
  notifications: AppNotification[];
  notificationsLoading: boolean;
  notificationsError: string | null;
  readNotificationIds: string[];
  unreadNotificationsCount: number;
  onRefreshNotifications: () => void;
  onMarkNotificationRead: (id: string) => void;
  onMarkAllNotificationsRead: () => void;
  onNavigateFromNotification: (item: AppNotification) => void;
}

export function HomeScreen({
  subjects,
  loading,
  error,
  onRetry,
  continueLearning,
  dailyGoal,
  completedTodayCount,
  savedHubCount,
  targets,
  onSelectSubject,
  onResumeStudy,
  onOpenQuestionBook,
  onOpenPractice,
  onOpenMathSolver,
  onOpenPythonLab,
  onOpenSavedHub,
  onOpenSearch,
  onAddTarget,
  onToggleTarget,
  onRemoveTarget,
  pushSupported,
  pushSubscribed,
  pushBusy,
  pushFeedback,
  onClearPushFeedback,
  onTogglePhoneAlerts,
  notifications,
  notificationsLoading,
  notificationsError,
  readNotificationIds,
  unreadNotificationsCount,
  onRefreshNotifications,
  onMarkNotificationRead,
  onMarkAllNotificationsRead,
  onNavigateFromNotification,
}: HomeScreenProps) {
  const orderedSubjects = sortSubjectsLogically(subjects).slice(0, 5);
  const resumeTag = continueLearning
    ? `${getSubjectVisual(continueLearning.subject).shortName} · Unit ${continueLearning.unit.unit_number}`
    : 'Start Here';

  const isCompletedTopic = Boolean(continueLearning?.completed);

  const [addingTarget, setAddingTarget] = useState(false);
  const [targetTitle, setTargetTitle] = useState('');
  const [targetSubjectCode, setTargetSubjectCode] = useState('');
  const [notificationsOpen, setNotificationsOpen] = useState(false);

  const goalSafe = Math.max(1, dailyGoal);
  const goalPercent = Math.min(
    100,
    Math.round((completedTodayCount / goalSafe) * 100)
  );
  const goalMet = completedTodayCount >= goalSafe;

  const handleSaveTarget = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = targetTitle.trim();
    if (!cleaned) return;
    onAddTarget(cleaned, targetSubjectCode || undefined);
    setTargetTitle('');
    setTargetSubjectCode('');
    setAddingTarget(false);
  };

  const actionTiles = [
    {
      id: 'question-book',
      title: 'Question Book',
      icon: BookOpenCheck,
      circleClass:
        'bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-300',
      onClick: onOpenQuestionBook,
    },
    {
      id: 'quick-quiz',
      title: 'Quick Quiz',
      icon: ClipboardCheck,
      circleClass:
        'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-300',
      onClick: onOpenPractice,
    },
    {
      id: 'math-solver',
      title: 'Math Solver',
      icon: Calculator,
      circleClass:
        'bg-violet-50 dark:bg-violet-950/60 text-violet-600 dark:text-violet-300',
      onClick: onOpenMathSolver,
    },
    {
      id: 'python-lab',
      title: 'Python Lab',
      icon: Terminal,
      circleClass:
        'bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-300',
      onClick: onOpenPythonLab,
    },
  ] as const;

  return (
    <div className="min-h-full bg-[#F6F8FC] dark:bg-[#0B1220] select-none">
      {/* 1. Minimal Sticky Top Bar */}
      <header className="sticky top-0 z-10 bg-[#F6F8FC]/90 dark:bg-[#0B1220]/90 backdrop-blur-md">
        <div className="max-w-xl mx-auto px-4 h-14 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="h-9 w-9 rounded-xl bg-[#0F2747] dark:bg-[#19365F] dark:border dark:border-[#293950] text-white dark:text-[#F1F5F9] flex items-center justify-center shadow-sm shrink-0">
              <GraduationCap size={19} strokeWidth={2.2} />
            </div>
            <span className="font-display text-lg font-bold text-[#0F2747] dark:text-[#F1F5F9] tracking-tight whitespace-nowrap">
              BCA Smart
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {pushSupported && (
              <button
                type="button"
                onClick={onTogglePhoneAlerts}
                disabled={pushBusy}
                aria-label={
                  pushSubscribed ? 'Phone alerts enabled' : 'Enable phone alerts'
                }
                title={
                  pushSubscribed
                    ? 'Background phone alerts active'
                    : 'Enable background phone alerts'
                }
                className={`h-9 px-2.5 rounded-xl border text-[11px] font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 active:scale-95 transition-all disabled:opacity-60 ${
                  pushSubscribed
                    ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300'
                    : 'bg-[#0F2747] dark:bg-[#19365F] border-transparent dark:border-[#335688] text-white'
                }`}
              >
                <BellRing size={14} strokeWidth={2.2} />
                <span>
                  {pushBusy
                    ? 'Enabling...'
                    : pushSubscribed
                      ? 'Alerts On'
                      : 'Enable Phone Alerts'}
                </span>
              </button>
            )}

            <PWAInstallButton variant="header" />

            <button
              type="button"
              onClick={() => {
                setNotificationsOpen((prev) => !prev);
                if (!notificationsOpen) {
                  onRefreshNotifications();
                }
              }}
              aria-label="Open notifications feed"
              title="Notifications"
              className="relative h-9 w-9 rounded-xl bg-white dark:bg-[#17243A] border border-slate-200/80 dark:border-[#293950] text-[#0F2747] dark:text-[#73A8FF] flex items-center justify-center shadow-xs hover:bg-slate-50 dark:hover:bg-[#19365F] active:scale-95 transition-all"
            >
              <Bell size={17} strokeWidth={2.2} />
              {unreadNotificationsCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-600 text-white text-[10px] font-bold font-mono-code flex items-center justify-center shadow-sm tabular-nums">
                  {unreadNotificationsCount > 9 ? '9+' : unreadNotificationsCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={onOpenSearch}
              aria-label="Global search"
              title="Search syllabus & notes"
              className="h-9 w-9 rounded-xl bg-white dark:bg-[#17243A] border border-slate-200/80 dark:border-[#293950] text-[#0F2747] dark:text-[#73A8FF] flex items-center justify-center shadow-xs hover:bg-slate-50 dark:hover:bg-[#19365F] active:scale-95 transition-all"
            >
              <Search size={17} strokeWidth={2.2} />
            </button>
          </div>
        </div>
      </header>

      <div className="max-w-xl mx-auto px-4 pt-1 pb-7 space-y-4">
        {pushFeedback && (
          <div
            role="status"
            className={`rounded-2xl px-3.5 py-2.5 text-xs font-semibold flex items-center justify-between gap-2 border ${
              pushFeedback.type === 'success'
                ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200'
                : 'bg-rose-50 dark:bg-rose-950/60 border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200'
            }`}
          >
            <span className="leading-snug">{pushFeedback.message}</span>
            <button
              type="button"
              onClick={onClearPushFeedback}
              aria-label="Dismiss notification status"
              className="h-7 w-7 rounded-lg flex items-center justify-center shrink-0 hover:bg-black/5 dark:hover:bg-white/10"
            >
              <X size={14} />
            </button>
          </div>
        )}
        {/* 2. Smart Resume Card (Hero Button) */}
        <button
          type="button"
          onClick={onResumeStudy}
          className="relative w-full text-left overflow-hidden rounded-3xl p-5 bg-gradient-to-br from-[#0F2747] via-[#153162] to-[#1E2E6E] dark:from-[#19365F] dark:via-[#17243A] dark:to-[#111C2E] dark:border dark:border-[#293950] text-white dark:text-[#F1F5F9] shadow-[0_12px_28px_-8px_rgba(15,39,71,0.45)] active:scale-[0.98] transition-transform duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F2747] dark:focus-visible:ring-[#73A8FF] focus-visible:ring-offset-2"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-8 -top-8 h-32 w-32 rounded-full bg-indigo-400/20 blur-2xl"
          />

          <div className="relative flex items-center justify-between gap-4">
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="h-12 w-12 rounded-2xl bg-white/14 backdrop-blur-sm flex items-center justify-center shrink-0">
                {isCompletedTopic ? (
                  <CheckCircle2 size={22} className="text-emerald-300" />
                ) : (
                  <Play size={20} className="fill-white text-white ml-0.5" />
                )}
              </div>

              <div className="min-w-0 space-y-1">
                <h1 className="text-lg font-bold tracking-tight leading-tight">
                  Resume Study
                </h1>
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="inline-block rounded-full bg-white/14 px-2.5 py-0.5 text-[11px] font-semibold text-blue-100 tabular-nums whitespace-nowrap">
                    {resumeTag}
                  </span>
                  {isCompletedTopic && (
                    <span className="inline-block rounded-full bg-emerald-400/20 px-2 py-0.5 text-[11px] font-semibold text-emerald-200 whitespace-nowrap">
                      Done
                    </span>
                  )}
                </div>
                {continueLearning?.topic && (
                  <p className="text-xs text-blue-100/85 truncate max-w-[200px] sm:max-w-[280px]">
                    {continueLearning.topic.title}
                  </p>
                )}
              </div>
            </div>

            <span
              aria-hidden="true"
              className="h-11 w-11 rounded-full bg-white text-[#0F2747] flex items-center justify-center shadow-sm shrink-0"
            >
              <ArrowRight size={19} strokeWidth={2.4} />
            </span>
          </div>
        </button>

        {/* 3. 1-Tap Subject Pills (All 5 Subjects) */}
        <section aria-label="Subjects">
          {loading ? (
            <div className="grid grid-cols-5 gap-1.5 sm:gap-2" aria-busy="true">
              {Array.from({ length: 5 }).map((_, idx) => (
                <div
                  key={idx}
                  className="h-[96px] rounded-2xl bg-white dark:bg-[#17243A] border border-slate-100 dark:border-[#293950] p-2 flex flex-col items-center justify-center gap-2 animate-pulse"
                >
                  <div className="h-9 w-9 rounded-xl bg-slate-200 dark:bg-[#19365F]" />
                  <div className="h-2.5 w-9 rounded bg-slate-200 dark:bg-[#19365F]" />
                  <div className="h-2 w-11 rounded bg-slate-100 dark:bg-[#111C2E]" />
                </div>
              ))}
            </div>
          ) : error ? (
            <SupabaseErrorCard
              error={error}
              onRetry={onRetry}
              contextLabel="subjects"
            />
          ) : (
            <div className="grid grid-cols-5 gap-1.5 sm:gap-2">
              {orderedSubjects.map((subject) => {
                const visual = getSubjectVisual(subject);
                const Icon = visual.icon;
                return (
                  <button
                    key={subject.id}
                    type="button"
                    onClick={() => onSelectSubject(subject)}
                    className={`border rounded-2xl px-1 py-2.5 min-h-[96px] flex flex-col items-center justify-center gap-1.5 active:scale-95 transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F2747] dark:focus-visible:ring-[#73A8FF] ${visual.pillCardBg}`}
                  >
                    <span
                      className={`h-9 w-9 rounded-xl flex items-center justify-center shadow-xs shrink-0 ${visual.pillIconBg}`}
                    >
                      <Icon size={17} strokeWidth={2.2} />
                    </span>
                    <span className="text-[11px] font-bold text-slate-900 dark:text-[#F1F5F9] leading-tight tracking-tight truncate max-w-full">
                      {visual.shortName}
                    </span>
                    <span
                      className={`font-mono-code text-[9.5px] font-semibold leading-none tracking-tight truncate max-w-full ${visual.pillCodeColor}`}
                    >
                      {subject.code}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* 4. 2x2 Interactive Action Grid */}
        <section aria-label="Quick actions" className="grid grid-cols-2 gap-3">
          {actionTiles.map((tile) => {
            const Icon = tile.icon;
            return (
              <button
                key={tile.id}
                type="button"
                onClick={tile.onClick}
                className="aspect-[1.2/1] bg-white dark:bg-[#17243A] border border-slate-100 dark:border-[#293950] rounded-3xl p-4 flex flex-col items-center justify-center gap-3 shadow-sm hover:border-slate-200 dark:hover:border-[#3A5A8C] active:scale-95 transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F2747] dark:focus-visible:ring-[#73A8FF]"
              >
                <span
                  className={`h-13 w-13 rounded-full flex items-center justify-center shrink-0 ${tile.circleClass}`}
                >
                  <Icon size={25} strokeWidth={2.1} />
                </span>
                <span className="font-display text-sm font-bold text-slate-900 dark:text-[#F1F5F9] whitespace-nowrap">
                  {tile.title}
                </span>
              </button>
            );
          })}
        </section>

        {/* 5. Saved & Offline Hub Shortcut */}
        <button
          type="button"
          onClick={onOpenSavedHub}
          className="w-full min-h-[58px] bg-white dark:bg-[#17243A] border border-slate-100 dark:border-[#293950] rounded-2xl px-4 py-3 shadow-sm flex items-center justify-between gap-3 active:scale-[0.98] transition-all"
        >
          <div className="flex items-center gap-3 min-w-0">
            <span className="h-10 w-10 rounded-xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-300 flex items-center justify-center shrink-0">
              <Bookmark size={18} />
            </span>
            <div className="min-w-0 text-left">
              <p className="text-sm font-bold text-slate-900 dark:text-[#F1F5F9] truncate">
                Saved &amp; Offline
              </p>
              <p className="text-xs text-slate-500 dark:text-[#A7B4C7] tabular-nums truncate">
                {savedHubCount === 0
                  ? 'Bookmarks, offline notes & highlights'
                  : `${savedHubCount} saved ${
                      savedHubCount === 1 ? 'item' : 'items'
                    } ready`}
              </p>
            </div>
          </div>

          <ChevronRight size={18} className="text-slate-400 dark:text-[#A7B4C7] shrink-0" />
        </button>

        {/* 6. Today's Study Goal Progress Card */}
        <section
          aria-label="Today's study goal"
          className="bg-white dark:bg-[#17243A] border border-slate-100 dark:border-[#293950] rounded-2xl p-4 shadow-sm space-y-2.5"
        >
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <span
                className={`h-9 w-9 rounded-xl flex items-center justify-center shrink-0 ${
                  goalMet
                    ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-300'
                    : 'bg-blue-50 dark:bg-[#111C2E] text-blue-600 dark:text-[#73A8FF]'
                }`}
              >
                <Target size={18} />
              </span>
              <div className="min-w-0">
                <p className="text-sm font-bold text-slate-900 dark:text-[#F1F5F9]">
                  Today&apos;s Study Goal
                </p>
                <p className="text-xs text-slate-500 dark:text-[#A7B4C7] tabular-nums">
                  {completedTodayCount} of {goalSafe}{' '}
                  {goalSafe === 1 ? 'Topic' : 'Topics'} Done
                </p>
              </div>
            </div>

            <span
              className={`font-mono-code text-xs font-bold px-2.5 py-1 rounded-full tabular-nums whitespace-nowrap shrink-0 ${
                goalMet
                  ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300'
                  : 'bg-[#EBF1F9] dark:bg-[#111C2E] dark:border dark:border-[#293950] text-[#0F2747] dark:text-[#73A8FF]'
              }`}
            >
              {goalPercent}%
            </span>
          </div>

          <div
            role="progressbar"
            aria-valuenow={goalPercent}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Today's study goal progress"
            className="h-2.5 w-full rounded-full bg-slate-100 dark:bg-[#111C2E] overflow-hidden"
          >
            <div
              className={`h-full rounded-full transition-all duration-300 ${
                goalMet
                  ? 'bg-emerald-500'
                  : 'bg-[#0F2747] dark:bg-[#73A8FF]'
              }`}
              style={{ width: `${goalPercent}%` }}
            />
          </div>
        </section>

        {/* 7. Upcoming Study Targets Card */}
        <section
          aria-label="Upcoming study targets"
          className="bg-white dark:bg-[#17243A] border border-slate-100 dark:border-[#293950] rounded-2xl p-4 shadow-sm space-y-3"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="h-9 w-9 rounded-xl bg-violet-50 dark:bg-violet-950/60 text-violet-600 dark:text-violet-300 flex items-center justify-center shrink-0">
                <CalendarCheck2 size={18} />
              </span>
              <div className="min-w-0">
                <h2 className="text-sm font-bold text-slate-900 dark:text-[#F1F5F9]">
                  Upcoming Study Targets
                </h2>
                <p className="text-xs text-slate-500 dark:text-[#A7B4C7]">
                  Exam &amp; assignment checklist
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setAddingTarget((prev) => !prev)}
              className="min-h-[36px] px-3 rounded-xl bg-[#EBF1F9] dark:bg-[#19365F] dark:border dark:border-[#293950] text-[#0F2747] dark:text-[#73A8FF] text-xs font-bold inline-flex items-center gap-1 active:scale-95 transition-all shrink-0"
            >
              {addingTarget ? <X size={14} /> : <Plus size={14} />}
              <span>{addingTarget ? 'Cancel' : 'Add'}</span>
            </button>
          </div>

          {addingTarget && (
            <form
              onSubmit={handleSaveTarget}
              className="rounded-xl p-3 bg-[#F6F8FC] dark:bg-[#111C2E] dark:border dark:border-[#293950] space-y-2.5"
            >
              <input
                type="text"
                value={targetTitle}
                onChange={(e) => setTargetTitle(e.target.value)}
                placeholder="e.g. Revise BCAM112 Unit 1 Logic"
                maxLength={80}
                autoFocus
                aria-label="Study target title"
                className="w-full min-h-[42px] px-3 rounded-xl bg-white dark:bg-[#17243A] border border-slate-200 dark:border-[#293950] text-sm text-slate-900 dark:text-[#F1F5F9] placeholder:text-slate-400 dark:placeholder:text-[#A7B4C7]/65 focus:outline-none focus:ring-2 focus:ring-[#0F2747] dark:focus:ring-[#73A8FF]"
              />
              <div className="flex items-center gap-2">
                <select
                  value={targetSubjectCode}
                  onChange={(e) => setTargetSubjectCode(e.target.value)}
                  aria-label="Optional subject"
                  className="flex-1 min-h-[40px] px-2.5 rounded-xl bg-white dark:bg-[#17243A] border border-slate-200 dark:border-[#293950] text-xs font-semibold text-slate-700 dark:text-[#F1F5F9]"
                >
                  <option value="">General Target</option>
                  {orderedSubjects.map((s) => (
                    <option key={s.id} value={s.code}>
                      {s.code} · {getSubjectVisual(s).shortName}
                    </option>
                  ))}
                </select>
                <button
                  type="submit"
                  disabled={!targetTitle.trim()}
                  className="min-h-[40px] px-4 rounded-xl bg-[#0F2747] dark:bg-[#19365F] dark:border dark:border-[#335688] text-white dark:text-[#F1F5F9] text-xs font-bold disabled:opacity-45 shrink-0"
                >
                  Save Target
                </button>
              </div>
            </form>
          )}

          {targets.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-[#A7B4C7] py-1">
              No study targets added yet
            </p>
          ) : (
            <div className="space-y-2">
              {targets.map((target) => (
                <div
                  key={target.id}
                  className="rounded-xl px-3 py-2 bg-[#F6F8FC] dark:bg-[#111C2E] dark:border dark:border-[#293950] flex items-center justify-between gap-2.5"
                >
                  <button
                    type="button"
                    onClick={() => onToggleTarget(target.id)}
                    className="flex-1 min-w-0 text-left flex items-center gap-2.5 min-h-[36px]"
                  >
                    <span
                      className={`h-5 w-5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                        target.completed
                          ? 'bg-emerald-600 border-emerald-600 text-white'
                          : 'bg-white dark:bg-[#17243A] border-slate-300 dark:border-[#293950]'
                      }`}
                    >
                      {target.completed && <Check size={13} strokeWidth={2.5} />}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p
                        className={`text-xs sm:text-sm font-semibold truncate ${
                          target.completed
                            ? 'line-through text-slate-400 dark:text-[#A7B4C7]/60'
                            : 'text-slate-800 dark:text-[#F1F5F9]'
                        }`}
                      >
                        {target.title}
                      </p>
                      {target.subjectCode && (
                        <span className="font-mono-code text-[10px] font-semibold text-slate-500 dark:text-[#A7B4C7]">
                          {target.subjectCode}
                        </span>
                      )}
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => onRemoveTarget(target.id)}
                    aria-label={`Remove target ${target.title}`}
                    className="h-8 w-8 rounded-lg text-slate-400 dark:text-[#A7B4C7] hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 flex items-center justify-center shrink-0"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      <NotificationsBellDrawer
        open={notificationsOpen}
        notifications={notifications}
        loading={notificationsLoading}
        error={notificationsError}
        readIds={readNotificationIds}
        unreadCount={unreadNotificationsCount}
        onClose={() => setNotificationsOpen(false)}
        onRefresh={onRefreshNotifications}
        onMarkRead={onMarkNotificationRead}
        onMarkAllRead={onMarkAllNotificationsRead}
        onSelectNotification={(item) => {
          setNotificationsOpen(false);
          onNavigateFromNotification(item);
        }}
      />
    </div>
  );
}
