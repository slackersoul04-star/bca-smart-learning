import {
  AlertTriangle,
  Bell,
  BellRing,
  Bookmark,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  Download,
  Edit3,
  Eye,
  EyeOff,
  KeyRound,
  LogIn,
  LogOut,
  Monitor,
  Moon,
  RotateCcw,
  Sun,
  Target,
  Type,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { supabase } from '../lib/supabase';
import type {
  ContinueLearningRecord,
  HighlightedDefinition,
  OfflineNoteRecord,
  QuizAttempt,
  ReaderFontSize,
  StudentSettings,
  StudyTarget,
  StudyTimeData,
  Subject,
  ThemeMode,
  Topic,
  Unit,
  UserProfile,
} from '../types/academic';
import { PWAInstallButton } from './PWAControls';
import {
  PRACTICE_SYNC_EVENT,
  readOfflinePracticeSummary,
  type OfflinePracticeSummary,
} from '../utils/offlinePracticeSync';

interface BookmarkedItem {
  subject: Subject;
  unit: Unit;
  topic: Topic;
}

export interface LearningExportPayload {
  completedTopicIds: string[];
  openedTopicIds: string[];
  completedUnitIds: string[];
  completionDatesByTopic: Record<string, string>;
  continueLearning: ContinueLearningRecord | null;
  bookmarkedTopicIds: string[];
  offlineNotes: OfflineNoteRecord[];
  highlights: HighlightedDefinition[];
  studyTargets: StudyTarget[];
  studyTime: StudyTimeData;
  quizAttempts: QuizAttempt[];
}

interface ProfileScreenProps {
  settings: StudentSettings;
  resolvedDark: boolean;
  fontSize: ReaderFontSize;
  readingMode: boolean;
  subjects: Subject[];
  userEmail: string | null;
  profile: UserProfile | null;
  isGuest: boolean;
  completedTopicsCount: number;
  completedUnitsCount: number;
  quizAttemptsCount: number;
  totalStudySeconds: number;
  bookmarkedTopicIds: string[];
  offlineCount: number;
  highlightsCount: number;
  exportData: LearningExportPayload;
  onUpdateDisplayName: (name: string) => void;
  onUpdateAccountFullName: (name: string) => Promise<{ error: string | null }>;
  onUpdatePassword: (newPassword: string) => Promise<{ error: string | null }>;
  onUpdateDailyGoal: (goal: number) => void;
  onUpdateTheme: (theme: ThemeMode) => void;
  onChangeFontSize: (size: ReaderFontSize) => void;
  onChangeReadingMode: (readingMode: boolean) => void;
  onUpdateReminderSettings: (patch: {
    reminderEnabled?: boolean;
    reminderTime?: string;
    examDate?: string;
    examReminderEnabled?: boolean;
    examReminderDaysBefore?: number;
  }) => void;
  onOpenBookmarkedTopic: (subject: Subject, unit: Unit, topic: Topic) => void;
  onOpenSavedHub: () => void;
  onResetProgress: () => Promise<void> | void;
  onSignOut: () => void;
  onRequestSignIn: () => void;
  pushSupported: boolean;
  pushPermission: NotificationPermission | 'unsupported';
  pushSubscribed: boolean;
  pushBusy: boolean;
  pushFeedback: { type: 'success' | 'error'; message: string } | null;
  onTogglePhoneAlerts: () => void;
}

const DAILY_GOALS = [1, 2, 3, 5];
const EXAM_REMINDER_DAYS = [1, 3, 7, 14];

const THEME_OPTIONS: Array<{
  value: ThemeMode;
  label: string;
  icon: typeof Sun;
}> = [
  { value: 'light', label: 'Light', icon: Sun },
  { value: 'dark', label: 'Dark', icon: Moon },
  { value: 'system', label: 'System', icon: Monitor },
];

const FONT_SIZE_OPTIONS: Array<{ value: ReaderFontSize; label: string }> = [
  { value: 'small', label: 'Small' },
  { value: 'medium', label: 'Medium' },
  { value: 'large', label: 'Large' },
];

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'ST';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function getDaysUntilExam(examDate: string): number | null {
  if (!examDate) return null;
  const parts = examDate.split('-').map((n) => Number(n));
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) return null;
  const target = new Date(parts[0], parts[1] - 1, parts[2]);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  target.setHours(0, 0, 0, 0);
  return Math.round((target.getTime() - today.getTime()) / 86_400_000);
}

function formatStudyDuration(totalSeconds: number): string {
  const totalMinutes = Math.floor(totalSeconds / 60);
  if (totalMinutes < 60) {
    return `${totalMinutes}m`;
  }
  const hours = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
}

export function ProfileScreen({
  settings,
  resolvedDark,
  fontSize,
  readingMode,
  subjects,
  userEmail,
  profile,
  isGuest,
  completedTopicsCount,
  completedUnitsCount,
  quizAttemptsCount,
  totalStudySeconds,
  bookmarkedTopicIds,
  offlineCount,
  highlightsCount,
  exportData,
  onUpdateDisplayName,
  onUpdateAccountFullName,
  onUpdatePassword,
  onUpdateDailyGoal,
  onUpdateTheme,
  onChangeFontSize,
  onChangeReadingMode,
  onUpdateReminderSettings,
  onOpenBookmarkedTopic,
  onOpenSavedHub,
  onResetProgress,
  onSignOut,
  onRequestSignIn,
  pushSupported,
  pushPermission,
  pushSubscribed,
  pushBusy,
  pushFeedback,
  onTogglePhoneAlerts,
}: ProfileScreenProps) {
  const activeFullName = isGuest
    ? settings.displayName?.trim() || 'Guest User'
    : profile?.full_name?.trim() ||
      settings.displayName?.trim() ||
      userEmail?.split('@')[0] ||
      'Student';

  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState(activeFullName);

  useEffect(() => {
    if (!editingName) {
      setNameDraft(activeFullName);
    }
  }, [activeFullName, editingName]);
  const [nameSaving, setNameSaving] = useState(false);
  const [nameError, setNameError] = useState<string | null>(null);

  const [bookmarksExpanded, setBookmarksExpanded] = useState(false);
  const [bookmarkedItems, setBookmarkedItems] = useState<BookmarkedItem[]>([]);
  const [bookmarksLoading, setBookmarksLoading] = useState(false);

  // Account & Privacy states
  const [passwordPanelOpen, setPasswordPanelOpen] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPasswords, setShowPasswords] = useState(false);
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [passwordFeedback, setPasswordFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const [exportNotice, setExportNotice] = useState<string | null>(null);

  // Strict Reset Progress dialog
  const [resetModalOpen, setResetModalOpen] = useState(false);
  const [resetConfirmText, setResetConfirmText] = useState('');
  const [resetting, setResetting] = useState(false);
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

  const daysUntilExam = useMemo(
    () => getDaysUntilExam(settings.examDate),
    [settings.examDate]
  );

  useEffect(() => {
    if (!exportNotice) return;
    const t = window.setTimeout(() => setExportNotice(null), 3200);
    return () => window.clearTimeout(t);
  }, [exportNotice]);

  useEffect(() => {
    if (!resetModalOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !resetting) {
        setResetModalOpen(false);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [resetModalOpen, resetting]);

  useEffect(() => {
    if (!bookmarksExpanded || bookmarkedTopicIds.length === 0) {
      if (bookmarkedTopicIds.length === 0) setBookmarkedItems([]);
      return;
    }

    let active = true;
    setBookmarksLoading(true);

    supabase
      .from('topics')
      .select('*')
      .in('id', bookmarkedTopicIds)
      .then(async ({ data: topicRows }) => {
        if (!active || !topicRows || topicRows.length === 0) {
          if (active) {
            setBookmarkedItems([]);
            setBookmarksLoading(false);
          }
          return;
        }

        const typedTopics = topicRows as Topic[];
        const unitIds = Array.from(new Set(typedTopics.map((t) => t.unit_id)));
        const { data: unitRows } = await supabase
          .from('units')
          .select('*')
          .in('id', unitIds);

        if (!active) return;

        const unitMap = new Map<string, Unit>(
          ((unitRows as Unit[]) ?? []).map((u) => [u.id, u])
        );
        const subjectMap = new Map<string, Subject>(
          subjects.map((s) => [s.id, s])
        );

        const resolved: BookmarkedItem[] = [];
        for (const topic of typedTopics) {
          const unit = unitMap.get(topic.unit_id);
          if (!unit) continue;
          const subject = subjectMap.get(unit.subject_id);
          if (!subject) continue;
          resolved.push({ subject, unit, topic });
        }

        setBookmarkedItems(resolved);
        setBookmarksLoading(false);
      });

    return () => {
      active = false;
    };
  }, [bookmarksExpanded, bookmarkedTopicIds, subjects]);

  const handleSaveName = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = nameDraft.trim();
    if (!trimmed) return;
    setNameError(null);

    if (isGuest) {
      onUpdateDisplayName(trimmed);
      setEditingName(false);
      return;
    }

    setNameSaving(true);
    const { error } = await onUpdateAccountFullName(trimmed);
    setNameSaving(false);

    if (error) {
      setNameError(error);
    } else {
      onUpdateDisplayName(trimmed);
      setEditingName(false);
    }
  };

  const handleSubmitPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordFeedback(null);

    if (newPassword.length < 6) {
      setPasswordFeedback({
        type: 'error',
        message: 'New password must be at least 6 characters.',
      });
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordFeedback({
        type: 'error',
        message: 'Passwords do not match.',
      });
      return;
    }

    setPasswordSaving(true);
    const { error } = await onUpdatePassword(newPassword);
    setPasswordSaving(false);

    if (error) {
      setPasswordFeedback({ type: 'error', message: error });
    } else {
      setPasswordFeedback({
        type: 'success',
        message: 'Password updated successfully.',
      });
      setNewPassword('');
      setConfirmPassword('');
    }
  };

  const handleExportLearningData = () => {
    const payload = {
      app: 'BCA Smart Learning — FWU Semester 1',
      exportedAt: new Date().toISOString(),
      account: {
        displayName: activeFullName,
        email: isGuest ? null : userEmail || profile?.email || null,
        mode: isGuest ? 'guest' : 'authenticated',
      },
      preferences: {
        ...settings,
        readerFontSize: fontSize,
        readerFocusMode: readingMode,
      },
      learningData: exportData,
    };

    const json = JSON.stringify(payload, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const dateStamp = new Date().toISOString().slice(0, 10);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `bca-learning-backup-${dateStamp}.json`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);

    const kb = Math.max(1, Math.round(blob.size / 1024));
    setExportNotice(`Exported JSON backup (${kb} KB)`);
  };

  const handleConfirmStrictReset = async () => {
    if (resetConfirmText.trim().toUpperCase() !== 'RESET' || resetting) return;
    setResetting(true);
    await onResetProgress();
    setResetting(false);
    setResetConfirmText('');
    setResetModalOpen(false);
  };

  const appearanceLabel =
    settings.theme === 'system'
      ? `System (${resolvedDark ? 'Deep Navy Dark' : 'Light'})`
      : settings.theme === 'dark'
        ? 'Deep Navy Dark'
        : 'Light Theme';

  const avatarInitials = getInitials(activeFullName);
  const canConfirmReset = resetConfirmText.trim().toUpperCase() === 'RESET';

  return (
    <div className="min-h-full bg-[#F6F8FC] dark:bg-[#0B1220] select-none">
      {/* Sticky Top Header */}
      <header className="sticky top-0 z-10 bg-[#F6F8FC]/90 dark:bg-[#0B1220]/90 backdrop-blur-md">
        <div className="max-w-xl mx-auto px-4 h-14 flex items-center">
          <h1 className="font-display text-xl font-bold text-[#0F2747] dark:text-[#F1F5F9] tracking-tight">
            Profile
          </h1>
        </div>
      </header>

      <div className="max-w-xl mx-auto px-4 pt-1 pb-10 space-y-6">
        {/* 1. Student Profile & Learning Summary (including Completed Units) */}
        <section className="bg-white dark:bg-[#17243A] rounded-3xl p-5 shadow-sm border border-slate-100 dark:border-[#293950] space-y-4">
          <div className="flex items-start gap-3.5">
            <div className="h-14 w-14 rounded-2xl bg-[#0F2747] dark:bg-[#19365F] dark:border dark:border-[#335688] text-white dark:text-[#73A8FF] font-display text-lg font-bold flex items-center justify-center shrink-0">
              {avatarInitials}
            </div>

            <div className="min-w-0 flex-1 space-y-1">
              {editingName ? (
                <form onSubmit={handleSaveName} className="space-y-1.5">
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={nameDraft}
                      onChange={(e) => setNameDraft(e.target.value)}
                      autoFocus
                      maxLength={48}
                      aria-label="Full Name"
                      className="h-9 w-full px-3 rounded-xl bg-slate-50 dark:bg-[#111C2E] border border-slate-200 dark:border-[#293950] text-sm font-semibold text-slate-900 dark:text-[#F1F5F9] focus:outline-none focus:ring-2 focus:ring-[#0F2747] dark:focus:ring-[#73A8FF]"
                    />
                    <button
                      type="submit"
                      disabled={nameSaving}
                      className="h-9 px-3 rounded-xl bg-[#0F2747] dark:bg-[#19365F] text-white dark:text-[#F1F5F9] dark:border dark:border-[#335688] text-xs font-semibold shrink-0 hover:dark:bg-[#22477B] disabled:opacity-60"
                    >
                      {nameSaving ? '...' : 'Save'}
                    </button>
                  </div>
                  {nameError && (
                    <p className="text-[11px] text-rose-600 dark:text-rose-400">
                      {nameError}
                    </p>
                  )}
                </form>
              ) : (
                <div className="flex items-center gap-2">
                  <h2 className="font-display text-lg font-bold text-slate-900 dark:text-[#F1F5F9] truncate">
                    {activeFullName}
                  </h2>
                  <button
                    type="button"
                    onClick={() => {
                      setNameDraft(activeFullName);
                      setNameError(null);
                      setEditingName(true);
                    }}
                    aria-label="Edit full name"
                    className="h-8 w-8 rounded-lg text-slate-400 dark:text-[#A7B4C7] hover:text-[#0F2747] dark:hover:text-[#73A8FF] hover:bg-slate-100 dark:hover:bg-[#111C2E] flex items-center justify-center shrink-0"
                  >
                    <Edit3 size={15} />
                  </button>
                </div>
              )}

              <p className="text-xs text-slate-500 dark:text-[#A7B4C7] truncate">
                {isGuest
                  ? 'Guest Preview Mode'
                  : userEmail || profile?.email || 'Registered Student'}
              </p>

              <p className="text-xs font-medium text-[#0F2747] dark:text-[#73A8FF]">
                Far Western University · BCA Semester 1
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1">
            <div className="rounded-2xl bg-[#F6F8FC] dark:bg-[#111C2E] border border-transparent dark:border-[#293950] p-3 text-center">
              <p className="font-mono-code text-xl font-bold text-[#0F2747] dark:text-[#73A8FF] tabular-nums">
                {completedTopicsCount}
              </p>
              <p className="text-[11px] font-semibold text-slate-500 dark:text-[#A7B4C7]">
                Completed Topics
              </p>
            </div>

            <div className="rounded-2xl bg-[#F6F8FC] dark:bg-[#111C2E] border border-transparent dark:border-[#293950] p-3 text-center">
              <p className="font-mono-code text-xl font-bold text-[#0F2747] dark:text-[#73A8FF] tabular-nums">
                {completedUnitsCount}
              </p>
              <p className="text-[11px] font-semibold text-slate-500 dark:text-[#A7B4C7]">
                Completed Units
              </p>
            </div>

            <div className="rounded-2xl bg-[#F6F8FC] dark:bg-[#111C2E] border border-transparent dark:border-[#293950] p-3 text-center">
              <p className="font-mono-code text-xl font-bold text-[#0F2747] dark:text-[#73A8FF] tabular-nums">
                {quizAttemptsCount}
              </p>
              <p className="text-[11px] font-semibold text-slate-500 dark:text-[#A7B4C7]">
                Quizzes Taken
              </p>
            </div>

            <div className="rounded-2xl bg-[#F6F8FC] dark:bg-[#111C2E] border border-transparent dark:border-[#293950] p-3 text-center">
              <p className="font-mono-code text-xl font-bold text-[#0F2747] dark:text-[#73A8FF] tabular-nums">
                {formatStudyDuration(totalStudySeconds)}
              </p>
              <p className="text-[11px] font-semibold text-slate-500 dark:text-[#A7B4C7]">
                Study Time
              </p>
            </div>
          </div>

          <div className="rounded-2xl bg-[#F6F8FC] dark:bg-[#111C2E] border border-transparent dark:border-[#293950] px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-slate-600 dark:text-[#A7B4C7] tabular-nums">
              Offline Practice:{' '}
              <strong className="text-[#0F2747] dark:text-[#F1F5F9]">
                {offlinePractice.qbSolvedCount}/{offlinePractice.qbTotalCount}
              </strong>{' '}
              QB Solved ·{' '}
              <strong className="text-emerald-700 dark:text-emerald-300">
                {offlinePractice.quizMasteredCount}/
                {offlinePractice.quizTotalCount}
              </strong>{' '}
              MCQs Solved
            </span>
            <span className="font-mono-code font-bold text-amber-700 dark:text-amber-300 tabular-nums">
              Sprint Streak: {offlinePractice.sprintStreak}d
            </span>
          </div>
        </section>

        {/* 2. Study Preferences */}
        <div className="space-y-2.5">
          <h3 className="px-1 text-xs font-bold tracking-wide text-slate-500 dark:text-[#A7B4C7]">
            Study Preferences
          </h3>

          <section className="bg-white dark:bg-[#17243A] rounded-2xl shadow-sm border border-slate-100 dark:border-[#293950] divide-y divide-slate-100 dark:divide-[#293950] overflow-hidden">
            {/* Daily Study Goal */}
            <div className="p-4 space-y-3">
              <div className="flex items-center gap-3">
                <div className="h-9 w-9 rounded-xl bg-blue-50 dark:bg-[#111C2E] text-blue-600 dark:text-[#73A8FF] flex items-center justify-center shrink-0">
                  <Target size={18} />
                </div>
                <div>
                  <p className="text-sm font-bold text-slate-900 dark:text-[#F1F5F9]">
                    Daily Study Goal
                  </p>
                  <p className="text-xs text-slate-500 dark:text-[#A7B4C7]">
                    Target topics to complete each day
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-4 gap-2">
                {DAILY_GOALS.map((goal) => {
                  const active = settings.dailyGoal === goal;
                  return (
                    <button
                      key={goal}
                      type="button"
                      onClick={() => onUpdateDailyGoal(goal)}
                      aria-pressed={active}
                      className={`min-h-[44px] rounded-xl font-mono-code text-xs font-bold transition-all active:scale-95 whitespace-nowrap ${
                        active
                          ? 'bg-[#0F2747] dark:bg-[#19365F] text-white dark:text-[#F1F5F9] dark:border dark:border-[#73A8FF]/50 shadow-sm'
                          : 'bg-slate-100 dark:bg-[#111C2E] text-slate-700 dark:text-[#A7B4C7] dark:border dark:border-[#293950] hover:bg-slate-200/70 dark:hover:bg-[#19365F]/50 dark:hover:text-[#F1F5F9]'
                      }`}
                    >
                      {goal}/day
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Appearance (Light / Dark / System) */}
            <div className="p-4 space-y-3">
              <div className="flex items-center gap-3">
                <div className="h-9 w-9 rounded-xl bg-amber-50 dark:bg-[#111C2E] text-amber-600 dark:text-[#73A8FF] flex items-center justify-center shrink-0">
                  {settings.theme === 'system' ? (
                    <Monitor size={18} />
                  ) : resolvedDark ? (
                    <Moon size={18} />
                  ) : (
                    <Sun size={18} />
                  )}
                </div>
                <div>
                  <p className="text-sm font-bold text-slate-900 dark:text-[#F1F5F9]">
                    Appearance
                  </p>
                  <p className="text-xs text-slate-500 dark:text-[#A7B4C7]">
                    {appearanceLabel}
                  </p>
                </div>
              </div>

              <div
                role="radiogroup"
                aria-label="Theme appearance"
                className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-slate-100 dark:bg-[#111C2E] border border-transparent dark:border-[#293950]"
              >
                {THEME_OPTIONS.map((opt) => {
                  const Icon = opt.icon;
                  const active = settings.theme === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => onUpdateTheme(opt.value)}
                      className={`min-h-[44px] px-2 rounded-lg text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-all whitespace-nowrap ${
                        active
                          ? 'bg-[#0F2747] dark:bg-[#19365F] text-white dark:text-[#F1F5F9] shadow-xs'
                          : 'text-slate-600 dark:text-[#A7B4C7] hover:text-slate-900 dark:hover:text-[#F1F5F9]'
                      }`}
                    >
                      <Icon size={14} className="shrink-0" />
                      <span>{opt.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Reading Preferences (Default Font Size & Reading Mode) */}
            <div className="p-4 space-y-3.5">
              <div className="flex items-center gap-3">
                <div className="h-9 w-9 rounded-xl bg-blue-50 dark:bg-[#111C2E] text-blue-600 dark:text-[#73A8FF] flex items-center justify-center shrink-0">
                  <Type size={18} />
                </div>
                <div>
                  <p className="text-sm font-bold text-slate-900 dark:text-[#F1F5F9]">
                    Reading Preferences
                  </p>
                  <p className="text-xs text-slate-500 dark:text-[#A7B4C7]">
                    Default text size and reader layout
                  </p>
                </div>
              </div>

              <div className="space-y-1.5">
                <span className="block text-[11px] font-semibold text-slate-500 dark:text-[#A7B4C7]">
                  Default Font Size
                </span>
                <div className="grid grid-cols-3 gap-2">
                  {FONT_SIZE_OPTIONS.map((opt) => {
                    const active = fontSize === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => onChangeFontSize(opt.value)}
                        aria-pressed={active}
                        className={`min-h-[44px] rounded-xl text-xs font-bold transition-all active:scale-95 whitespace-nowrap ${
                          active
                            ? 'bg-[#0F2747] dark:bg-[#19365F] text-white dark:text-[#F1F5F9] dark:border dark:border-[#73A8FF]/50 shadow-sm'
                            : 'bg-slate-100 dark:bg-[#111C2E] text-slate-700 dark:text-[#A7B4C7] dark:border dark:border-[#293950] hover:bg-slate-200/70 dark:hover:bg-[#19365F]/50 dark:hover:text-[#F1F5F9]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-1.5">
                <span className="block text-[11px] font-semibold text-slate-500 dark:text-[#A7B4C7]">
                  Default Reading Mode
                </span>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => onChangeReadingMode(false)}
                    aria-pressed={!readingMode}
                    className={`min-h-[44px] px-3 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-all active:scale-95 whitespace-nowrap ${
                      !readingMode
                        ? 'bg-[#0F2747] dark:bg-[#19365F] text-white dark:text-[#F1F5F9] dark:border dark:border-[#73A8FF]/50 shadow-sm'
                        : 'bg-slate-100 dark:bg-[#111C2E] text-slate-700 dark:text-[#A7B4C7] dark:border dark:border-[#293950] hover:bg-slate-200/70 dark:hover:bg-[#19365F]/50 dark:hover:text-[#F1F5F9]'
                    }`}
                  >
                    <BookOpen size={14} className="shrink-0" />
                    <span>Standard View</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onChangeReadingMode(true)}
                    aria-pressed={readingMode}
                    className={`min-h-[44px] px-3 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-all active:scale-95 whitespace-nowrap ${
                      readingMode
                        ? 'bg-[#0F2747] dark:bg-[#19365F] text-white dark:text-[#F1F5F9] dark:border dark:border-[#73A8FF]/50 shadow-sm'
                        : 'bg-slate-100 dark:bg-[#111C2E] text-slate-700 dark:text-[#A7B4C7] dark:border dark:border-[#293950] hover:bg-slate-200/70 dark:hover:bg-[#19365F]/50 dark:hover:text-[#F1F5F9]'
                    }`}
                  >
                    <BookOpen size={14} className="shrink-0" />
                    <span>Focus Mode</span>
                  </button>
                </div>
              </div>
            </div>
          </section>
        </div>

        {/* 3. Notifications & Reminders + Saved & Offline Quick Link */}
        <div className="space-y-2.5">
          <h3 className="px-1 text-xs font-bold tracking-wide text-slate-500 dark:text-[#A7B4C7]">
            Notifications &amp; Reminders
          </h3>

          <section className="bg-white dark:bg-[#17243A] rounded-2xl shadow-sm border border-slate-100 dark:border-[#293950] divide-y divide-slate-100 dark:divide-[#293950] overflow-hidden">
            {/* Background Push Phone Alerts */}
            <div className="p-4 space-y-2.5">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`h-9 w-9 rounded-xl flex items-center justify-center shrink-0 ${
                      pushSubscribed
                        ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-300'
                        : 'bg-[#EBF1F9] dark:bg-[#111C2E] text-[#0F2747] dark:text-[#73A8FF]'
                    }`}
                  >
                    <BellRing size={18} />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-slate-900 dark:text-[#F1F5F9]">
                      Enable Phone Alerts
                    </p>
                    <p className="text-xs text-slate-500 dark:text-[#A7B4C7] leading-snug">
                      {!pushSupported
                        ? 'Install app to Home Screen in Chrome to enable background push'
                        : pushSubscribed
                          ? 'Active · Receives study updates even when Chrome is closed'
                          : pushPermission === 'denied'
                            ? 'Blocked in browser site settings'
                            : 'Get instant alerts for new notes, PDFs, & quizzes'}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  role="switch"
                  aria-checked={pushSubscribed}
                  aria-label="Enable Phone Alerts"
                  disabled={!pushSupported || pushBusy}
                  onClick={onTogglePhoneAlerts}
                  className={`relative inline-flex h-8 w-14 shrink-0 items-center rounded-full transition-colors duration-200 p-1 disabled:opacity-50 ${
                    pushSubscribed
                      ? 'bg-emerald-600 dark:bg-emerald-500'
                      : 'bg-slate-200 dark:bg-[#111C2E] dark:border dark:border-[#293950]'
                  }`}
                >
                  <span
                    className={`inline-block h-6 w-6 rounded-full bg-white shadow-sm transition-transform duration-200 ${
                      pushSubscribed ? 'translate-x-6' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>

              {pushFeedback && (
                <p
                  className={`text-[11px] font-semibold px-2.5 py-2 rounded-xl ${
                    pushFeedback.type === 'success'
                      ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300'
                      : 'bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300'
                  }`}
                >
                  {pushFeedback.message}
                </p>
              )}
            </div>

            {/* Study Reminders */}
            <div className="p-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="h-9 w-9 rounded-xl bg-indigo-50 dark:bg-[#111C2E] text-indigo-600 dark:text-[#73A8FF] flex items-center justify-center shrink-0">
                  <Bell size={18} />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-slate-900 dark:text-[#F1F5F9]">
                    Study Reminders
                  </p>
                  <p className="text-xs text-slate-500 dark:text-[#A7B4C7] truncate">
                    {settings.reminderEnabled
                      ? `Daily reminder at ${settings.reminderTime}`
                      : 'Set a daily revision schedule'}
                  </p>
                </div>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={settings.reminderEnabled}
                aria-label="Toggle study reminders"
                onClick={() =>
                  onUpdateReminderSettings({
                    reminderEnabled: !settings.reminderEnabled,
                  })
                }
                className={`relative inline-flex h-8 w-14 shrink-0 items-center rounded-full transition-colors duration-200 p-1 ${
                  settings.reminderEnabled
                    ? 'bg-[#0F2747] dark:bg-[#19365F] dark:ring-1 dark:ring-[#73A8FF]/50'
                    : 'bg-slate-200 dark:bg-[#111C2E] dark:border dark:border-[#293950]'
                }`}
              >
                <span
                  className={`inline-block h-6 w-6 rounded-full bg-white shadow-sm transition-transform duration-200 ${
                    settings.reminderEnabled ? 'translate-x-6' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            {settings.reminderEnabled && (
              <div className="px-4 py-3 flex items-center justify-between gap-3 flex-wrap bg-[#F6F8FC]/60 dark:bg-[#111C2E]">
                <label
                  htmlFor="study-reminder-time"
                  className="text-xs font-semibold text-slate-600 dark:text-[#A7B4C7]"
                >
                  Preferred Study Time
                </label>
                <input
                  id="study-reminder-time"
                  type="time"
                  value={settings.reminderTime}
                  onChange={(e) =>
                    onUpdateReminderSettings({ reminderTime: e.target.value })
                  }
                  className="h-9 px-2.5 rounded-xl bg-white dark:bg-[#17243A] border border-slate-200 dark:border-[#293950] text-xs font-mono-code font-bold text-slate-900 dark:text-[#F1F5F9]"
                />
              </div>
            )}

            {/* Exam Reminders */}
            <div className="p-4 space-y-3">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="h-9 w-9 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-300 flex items-center justify-center shrink-0">
                    <CalendarDays size={18} />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-slate-900 dark:text-[#F1F5F9]">
                      Exam Reminders
                    </p>
                    <p className="text-xs text-slate-500 dark:text-[#A7B4C7]">
                      {daysUntilExam === null
                        ? 'Track Semester 1 exam date'
                        : daysUntilExam > 0
                          ? `${daysUntilExam} ${daysUntilExam === 1 ? 'day' : 'days'} until exam`
                          : daysUntilExam === 0
                            ? 'Exam day is today'
                            : `Exam passed ${Math.abs(daysUntilExam)} days ago`}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  role="switch"
                  aria-checked={settings.examReminderEnabled}
                  aria-label="Toggle exam reminders"
                  onClick={() =>
                    onUpdateReminderSettings({
                      examReminderEnabled: !settings.examReminderEnabled,
                    })
                  }
                  className={`relative inline-flex h-8 w-14 shrink-0 items-center rounded-full transition-colors duration-200 p-1 ${
                    settings.examReminderEnabled
                      ? 'bg-[#0F2747] dark:bg-[#19365F] dark:ring-1 dark:ring-[#73A8FF]/50'
                      : 'bg-slate-200 dark:bg-[#111C2E] dark:border dark:border-[#293950]'
                  }`}
                >
                  <span
                    className={`inline-block h-6 w-6 rounded-full bg-white shadow-sm transition-transform duration-200 ${
                      settings.examReminderEnabled
                        ? 'translate-x-6'
                        : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pt-0.5">
                <label
                  htmlFor="target-exam-date"
                  className="text-xs font-semibold text-slate-600 dark:text-[#A7B4C7]"
                >
                  Target Exam Date
                </label>
                <div className="flex items-center gap-2">
                  <input
                    id="target-exam-date"
                    type="date"
                    value={settings.examDate}
                    onChange={(e) =>
                      onUpdateReminderSettings({ examDate: e.target.value })
                    }
                    className="h-9 px-2.5 rounded-xl bg-slate-50 dark:bg-[#111C2E] border border-slate-200 dark:border-[#293950] text-xs font-mono-code font-semibold text-slate-900 dark:text-[#F1F5F9]"
                  />
                  {settings.examDate && (
                    <button
                      type="button"
                      onClick={() => onUpdateReminderSettings({ examDate: '' })}
                      className="min-h-[36px] px-2 text-[11px] font-semibold text-slate-500 dark:text-[#A7B4C7] hover:text-rose-600 dark:hover:text-rose-400"
                    >
                      Clear
                    </button>
                  )}
                </div>
              </div>

              {settings.examReminderEnabled && (
                <div className="space-y-1.5 pt-1">
                  <span className="block text-[11px] font-semibold text-slate-500 dark:text-[#A7B4C7]">
                    Notify Ahead of Exam
                  </span>
                  <div className="grid grid-cols-4 gap-2">
                    {EXAM_REMINDER_DAYS.map((days) => {
                      const active = settings.examReminderDaysBefore === days;
                      return (
                        <button
                          key={days}
                          type="button"
                          onClick={() =>
                            onUpdateReminderSettings({
                              examReminderDaysBefore: days,
                            })
                          }
                          aria-pressed={active}
                          className={`min-h-[40px] rounded-xl font-mono-code text-xs font-bold transition-all whitespace-nowrap ${
                            active
                              ? 'bg-[#0F2747] dark:bg-[#19365F] text-white dark:text-[#F1F5F9] dark:border dark:border-[#73A8FF]/50'
                              : 'bg-slate-100 dark:bg-[#111C2E] text-slate-700 dark:text-[#A7B4C7] dark:border dark:border-[#293950]'
                          }`}
                        >
                          {days}d before
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Quick Link to Saved & Offline */}
            <button
              type="button"
              onClick={onOpenSavedHub}
              className="w-full p-4 flex items-center justify-between gap-3 text-left hover:bg-slate-50 dark:hover:bg-[#111C2E] active:scale-[0.99] transition-all"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="h-9 w-9 rounded-xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-300 flex items-center justify-center shrink-0">
                  <Bookmark size={18} />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-slate-900 dark:text-[#F1F5F9]">
                    Saved &amp; Offline
                  </p>
                  <p className="text-xs text-slate-500 dark:text-[#A7B4C7] tabular-nums truncate">
                    {bookmarkedTopicIds.length} Bookmarks · {offlineCount}{' '}
                    Offline · {highlightsCount} Highlights
                  </p>
                </div>
              </div>
              <ChevronRight
                size={18}
                className="text-slate-400 dark:text-[#A7B4C7] shrink-0"
              />
            </button>

            {/* Expandable Quick Bookmarks Drawer */}
            <div>
              <button
                type="button"
                onClick={() => setBookmarksExpanded((prev) => !prev)}
                aria-expanded={bookmarksExpanded}
                className="w-full px-4 py-3 flex items-center justify-between gap-3 text-left text-xs font-semibold text-slate-600 dark:text-[#A7B4C7] active:bg-slate-50 dark:active:bg-[#111C2E] transition-colors"
              >
                <span>Quick Bookmarks List ({bookmarkedTopicIds.length})</span>
                <ChevronRight
                  size={15}
                  className={`text-slate-400 dark:text-[#A7B4C7] shrink-0 transition-transform duration-150 ${
                    bookmarksExpanded ? 'rotate-90' : ''
                  }`}
                />
              </button>

              {bookmarksExpanded && (
                <div className="px-4 pb-4 pt-1 border-t border-slate-100 dark:border-[#293950] space-y-2">
                  {bookmarkedTopicIds.length === 0 ? (
                    <p className="text-xs text-slate-500 dark:text-[#A7B4C7] py-2">
                      Tap the bookmark icon while reading any topic to save it
                      here.
                    </p>
                  ) : bookmarksLoading ? (
                    <p className="text-xs text-slate-500 dark:text-[#A7B4C7] py-2">
                      Loading saved topics...
                    </p>
                  ) : bookmarkedItems.length === 0 ? (
                    <p className="text-xs text-slate-500 dark:text-[#A7B4C7] py-2">
                      No matching saved topics found.
                    </p>
                  ) : (
                    bookmarkedItems.map(({ subject, unit, topic }) => (
                      <button
                        key={topic.id}
                        type="button"
                        onClick={() =>
                          onOpenBookmarkedTopic(subject, unit, topic)
                        }
                        className="w-full min-h-[46px] text-left rounded-xl px-3 py-2.5 bg-[#F6F8FC] dark:bg-[#111C2E] border border-transparent dark:border-[#293950] hover:bg-slate-100 dark:hover:bg-[#19365F]/50 active:scale-[0.99] transition-all flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-mono-code font-semibold text-slate-500 dark:text-[#73A8FF]">
                            {subject.code} · Unit {unit.unit_number}
                          </p>
                          <p className="text-sm font-semibold text-slate-900 dark:text-[#F1F5F9] truncate">
                            {topic.title}
                          </p>
                        </div>
                        <ChevronRight
                          size={16}
                          className="text-slate-400 dark:text-[#A7B4C7] shrink-0"
                        />
                      </button>
                    ))
                  )}
                </div>
              )}
            </div>
          </section>
        </div>

        {/* 4. Account & Privacy */}
        <div className="space-y-2.5">
          <h3 className="px-1 text-xs font-bold tracking-wide text-slate-500 dark:text-[#A7B4C7]">
            Account &amp; Privacy
          </h3>

          <section className="bg-white dark:bg-[#17243A] rounded-2xl shadow-sm border border-slate-100 dark:border-[#293950] divide-y divide-slate-100 dark:divide-[#293950] overflow-hidden">
            {/* Install App (PWA) */}
            <PWAInstallButton variant="row" />

            {/* Security & Password */}
            <div>
              <button
                type="button"
                onClick={() => {
                  setPasswordFeedback(null);
                  setPasswordPanelOpen((prev) => !prev);
                }}
                aria-expanded={passwordPanelOpen}
                className="w-full p-4 flex items-center justify-between gap-3 text-left hover:bg-slate-50 dark:hover:bg-[#111C2E] transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="h-9 w-9 rounded-xl bg-blue-50 dark:bg-[#111C2E] text-blue-600 dark:text-[#73A8FF] flex items-center justify-center shrink-0">
                    <KeyRound size={18} />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-slate-900 dark:text-[#F1F5F9]">
                      Security &amp; Password
                    </p>
                    <p className="text-xs text-slate-500 dark:text-[#A7B4C7] truncate">
                      {isGuest
                        ? 'Sign in to set or change your password'
                        : 'Update your account password'}
                    </p>
                  </div>
                </div>
                <ChevronRight
                  size={18}
                  className={`text-slate-400 dark:text-[#A7B4C7] shrink-0 transition-transform duration-150 ${
                    passwordPanelOpen ? 'rotate-90' : ''
                  }`}
                />
              </button>

              {passwordPanelOpen && (
                <div className="px-4 pb-4 pt-2 bg-[#F6F8FC]/60 dark:bg-[#111C2E] border-t border-slate-100 dark:border-[#293950]">
                  {isGuest ? (
                    <div className="space-y-2.5 py-1">
                      <p className="text-xs text-slate-600 dark:text-[#A7B4C7] leading-relaxed">
                        You are browsing in Guest Preview Mode. Sign in with an
                        account to manage password security and cloud sync.
                      </p>
                      <button
                        type="button"
                        onClick={onRequestSignIn}
                        className="min-h-[40px] px-4 rounded-xl bg-[#0F2747] dark:bg-[#19365F] text-white dark:text-[#F1F5F9] dark:border dark:border-[#335688] text-xs font-semibold inline-flex items-center gap-1.5"
                      >
                        <LogIn size={14} />
                        <span>Sign In</span>
                      </button>
                    </div>
                  ) : (
                    <form onSubmit={handleSubmitPassword} className="space-y-3">
                      <div className="space-y-1.5">
                        <label
                          htmlFor="new-password-input"
                          className="block text-[11px] font-semibold text-slate-600 dark:text-[#A7B4C7]"
                        >
                          New Password
                        </label>
                        <div className="relative">
                          <input
                            id="new-password-input"
                            type={showPasswords ? 'text' : 'password'}
                            required
                            minLength={6}
                            value={newPassword}
                            onChange={(e) => setNewPassword(e.target.value)}
                            placeholder="Minimum 6 characters"
                            autoComplete="new-password"
                            className="w-full h-11 pl-3 pr-11 rounded-xl bg-white dark:bg-[#17243A] border border-slate-200 dark:border-[#293950] text-sm text-slate-900 dark:text-[#F1F5F9] placeholder:text-slate-400 dark:placeholder:text-[#A7B4C7]/60 focus:outline-none focus:ring-2 focus:ring-[#0F2747] dark:focus:ring-[#73A8FF]"
                          />
                          <button
                            type="button"
                            onClick={() => setShowPasswords((prev) => !prev)}
                            aria-label={
                              showPasswords ? 'Hide password' : 'Show password'
                            }
                            className="absolute right-1 top-1/2 -translate-y-1/2 h-9 w-9 rounded-lg flex items-center justify-center text-slate-400 dark:text-[#A7B4C7] hover:text-slate-700 dark:hover:text-[#F1F5F9]"
                          >
                            {showPasswords ? (
                              <EyeOff size={16} />
                            ) : (
                              <Eye size={16} />
                            )}
                          </button>
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <label
                          htmlFor="confirm-password-input"
                          className="block text-[11px] font-semibold text-slate-600 dark:text-[#A7B4C7]"
                        >
                          Confirm New Password
                        </label>
                        <input
                          id="confirm-password-input"
                          type={showPasswords ? 'text' : 'password'}
                          required
                          minLength={6}
                          value={confirmPassword}
                          onChange={(e) => setConfirmPassword(e.target.value)}
                          placeholder="Re-enter new password"
                          autoComplete="new-password"
                          className="w-full h-11 px-3 rounded-xl bg-white dark:bg-[#17243A] border border-slate-200 dark:border-[#293950] text-sm text-slate-900 dark:text-[#F1F5F9] placeholder:text-slate-400 dark:placeholder:text-[#A7B4C7]/60 focus:outline-none focus:ring-2 focus:ring-[#0F2747] dark:focus:ring-[#73A8FF]"
                        />
                      </div>

                      {passwordFeedback && (
                        <div
                          role="alert"
                          className={`rounded-xl px-3 py-2 text-xs font-medium flex items-center gap-2 ${
                            passwordFeedback.type === 'success'
                              ? 'bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300'
                              : 'bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300'
                          }`}
                        >
                          {passwordFeedback.type === 'success' ? (
                            <CheckCircle2 size={14} className="shrink-0" />
                          ) : (
                            <AlertTriangle size={14} className="shrink-0" />
                          )}
                          <span>{passwordFeedback.message}</span>
                        </div>
                      )}

                      <button
                        type="submit"
                        disabled={passwordSaving}
                        className="w-full min-h-[44px] rounded-xl bg-[#0F2747] dark:bg-[#19365F] border border-transparent dark:border-[#335688] text-white dark:text-[#F1F5F9] text-xs font-bold hover:bg-[#163661] dark:hover:bg-[#22477B] disabled:opacity-60 active:scale-[0.98] transition-all"
                      >
                        {passwordSaving ? 'Updating Password...' : 'Update Password'}
                      </button>
                    </form>
                  )}
                </div>
              )}
            </div>

            {/* Export My Learning Data */}
            <button
              type="button"
              onClick={handleExportLearningData}
              className="w-full p-4 flex items-center justify-between gap-3 text-left hover:bg-slate-50 dark:hover:bg-[#111C2E] active:scale-[0.99] transition-all"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="h-9 w-9 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-300 flex items-center justify-center shrink-0">
                  <Download size={18} />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-slate-900 dark:text-[#F1F5F9]">
                    Export My Learning Data
                  </p>
                  <p className="text-xs text-slate-500 dark:text-[#A7B4C7] truncate">
                    {exportNotice || 'Download JSON backup of progress & bookmarks'}
                  </p>
                </div>
              </div>
              <span className="text-xs font-bold text-[#0F2747] dark:text-[#73A8FF] whitespace-nowrap shrink-0">
                JSON
              </span>
            </button>

            {/* Reset Learning Progress (Protected by Strict Confirmation Dialog) */}
            <div className="p-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="h-9 w-9 rounded-xl bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
                  <RotateCcw size={18} />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-slate-900 dark:text-[#F1F5F9]">
                    Reset Learning Progress
                  </p>
                  <p className="text-xs text-slate-500 dark:text-[#A7B4C7]">
                    Clear completed topics, units &amp; study history
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setResetConfirmText('');
                  setResetModalOpen(true);
                }}
                className="min-h-[40px] px-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200/80 dark:border-rose-900/70 text-rose-700 dark:text-rose-300 text-xs font-bold hover:bg-rose-100 dark:hover:bg-rose-950 active:scale-95 transition-all whitespace-nowrap shrink-0"
              >
                Reset
              </button>
            </div>
          </section>
        </div>

        {/* Sign Out / Sign In Action at the bottom */}
        {isGuest ? (
          <button
            type="button"
            onClick={onRequestSignIn}
            className="w-full min-h-[48px] rounded-2xl bg-[#0F2747] dark:bg-[#19365F] text-white dark:text-[#F1F5F9] dark:border dark:border-[#335688] text-sm font-semibold flex items-center justify-center gap-2 hover:bg-[#163661] dark:hover:bg-[#22477B] active:scale-[0.98] transition-all shadow-sm"
          >
            <LogIn size={18} />
            <span>Sign In or Create Account</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={onSignOut}
            className="w-full min-h-[48px] rounded-2xl bg-white dark:bg-[#17243A] border border-rose-200 dark:border-rose-900/60 text-rose-600 dark:text-rose-400 text-sm font-semibold flex items-center justify-center gap-2 hover:bg-rose-50 dark:hover:bg-rose-950/40 active:scale-[0.98] transition-all shadow-sm"
          >
            <LogOut size={18} />
            <span>Sign Out</span>
          </button>
        )}
      </div>

      {/* Strict Reset Confirmation Dialog */}
      {resetModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="reset-dialog-title"
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4 bg-[#0B1220]/70 backdrop-blur-sm"
          onClick={() => {
            if (!resetting) setResetModalOpen(false);
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-3xl bg-white dark:bg-[#17243A] border border-slate-200 dark:border-[#293950] shadow-2xl p-5 space-y-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-xl bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
                  <AlertTriangle size={20} />
                </div>
                <div>
                  <h2
                    id="reset-dialog-title"
                    className="font-display text-base font-bold text-slate-900 dark:text-[#F1F5F9]"
                  >
                    Reset Learning Progress?
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-[#A7B4C7]">
                    This action cannot be undone
                  </p>
                </div>
              </div>

              <button
                type="button"
                disabled={resetting}
                onClick={() => setResetModalOpen(false)}
                aria-label="Close dialog"
                className="h-9 w-9 rounded-xl flex items-center justify-center text-slate-400 dark:text-[#A7B4C7] hover:bg-slate-100 dark:hover:bg-[#111C2E] disabled:opacity-50"
              >
                <X size={18} />
              </button>
            </div>

            <div className="rounded-2xl p-3.5 bg-rose-50/70 dark:bg-rose-950/35 border border-rose-200/70 dark:border-rose-900/60 text-xs text-rose-900 dark:text-rose-200 leading-relaxed space-y-1.5">
              <p className="font-semibold">
                Resetting will permanently erase:
              </p>
              <p>
                • {completedTopicsCount} completed{' '}
                {completedTopicsCount === 1 ? 'topic' : 'topics'} and{' '}
                {completedUnitsCount} completed{' '}
                {completedUnitsCount === 1 ? 'unit' : 'units'}
              </p>
              <p>• Your Resume Study position and synced topic progress</p>
              <p className="text-rose-700 dark:text-rose-300/90 pt-0.5">
                Bookmarks, offline notes, and theme settings will be kept.
              </p>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="confirm-reset-input"
                className="block text-xs font-semibold text-slate-700 dark:text-[#F1F5F9]"
              >
                Type <span className="font-mono-code font-bold text-rose-600 dark:text-rose-400">RESET</span> to confirm
              </label>
              <input
                id="confirm-reset-input"
                type="text"
                value={resetConfirmText}
                onChange={(e) => setResetConfirmText(e.target.value)}
                placeholder="RESET"
                autoFocus
                autoComplete="off"
                className="w-full h-11 px-3 rounded-xl bg-slate-50 dark:bg-[#111C2E] border border-slate-200 dark:border-[#293950] font-mono-code text-sm font-bold text-slate-900 dark:text-[#F1F5F9] placeholder:text-slate-400 dark:placeholder:text-[#A7B4C7]/50 focus:outline-none focus:ring-2 focus:ring-rose-500"
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                disabled={resetting}
                onClick={() => setResetModalOpen(false)}
                className="min-h-[44px] rounded-xl bg-slate-100 dark:bg-[#111C2E] border border-transparent dark:border-[#293950] text-xs font-bold text-slate-700 dark:text-[#F1F5F9] hover:bg-slate-200/80 dark:hover:bg-[#19365F]/60 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={!canConfirmReset || resetting}
                onClick={() => void handleConfirmStrictReset()}
                className="min-h-[44px] rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold disabled:opacity-40 active:scale-[0.98] transition-all"
              >
                {resetting ? 'Resetting...' : 'Permanently Reset'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
