import type { Session, User } from '@supabase/supabase-js';
import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import type {
  AuditActionType,
  AuditLogEntry,
  ContentReport,
  ContentReportInput,
  ContentReportStatus,
  ContentReview,
  ContentVersion,
  ContinueLearningRecord,
  DifficultyFilter,
  ExamMode,
  FlashcardReviewStatus,
  HighlightedDefinition,
  OfflineNoteRecord,
  QuestionBookEntry,
  QuestionOptionKey,
  QuizAttempt,
  QuizCategoryType,
  QuizItem,
  ReaderFontSize,
  StudentSettings,
  StudyFile,
  StudyTarget,
  StudyTimeData,
  Subject,
  SupabaseQueryError,
  ThemeMode,
  Topic,
  TopicMasteryStatus,
  TopicQuestion,
  Unit,
  UserProfile,
} from '../types/academic';

const CONTINUE_PREFIX = 'bca_continue';
const VISITED_UNITS_PREFIX = 'bca_visited_units';
const OPENED_TOPICS_PREFIX = 'bca_opened_topics';
const COMPLETED_TOPICS_PREFIX = 'bca_completed_topics';
const COMPLETED_DATES_PREFIX = 'bca_completed_dates';
const COMPLETED_UNITS_PREFIX = 'bca_completed_units';
const BOOKMARKS_PREFIX = 'bca_bookmarks';
const READER_PREFS_PREFIX = 'bca_reader_prefs';
const QUIZ_ATTEMPTS_PREFIX = 'bca_quiz_attempts';
const OFFLINE_NOTES_PREFIX = 'bca_offline_notes';
const HIGHLIGHTS_PREFIX = 'bca_highlights';
const FLASHCARDS_STATUS_PREFIX = 'bca_flashcards';
const STUDY_TARGETS_PREFIX = 'bca_targets';
const STUDY_TIME_PREFIX = 'bca_study_time';
const SETTINGS_PREFIX = 'bca_settings';
const ACTIVE_THEME_CACHE_KEY = 'bca_active_theme_v1';

const LEGACY_UNSCOPED_KEYS = [
  'bca_smart_learning_continue_v1',
  'bca_smart_learning_visited_units_v1',
  'bca_smart_learning_opened_topics_v1',
  'bca_smart_learning_completed_topics_v1',
  'bca_smart_learning_completed_dates_v1',
  'bca_smart_learning_completed_units_v1',
  'bca_smart_learning_bookmarks_v1',
  'bca_smart_learning_reader_prefs_v1',
  'bca_smart_learning_quiz_attempts_v1',
  'bca_smart_learning_offline_notes_v1',
  'bca_smart_learning_highlights_v1',
  'bca_smart_learning_flashcard_status_v1',
  'bca_smart_learning_study_targets_v1',
  'bca_smart_learning_study_time_v1',
  'bca_smart_learning_settings_v1',
];

const ALL_SCOPED_PREFIXES = [
  CONTINUE_PREFIX,
  VISITED_UNITS_PREFIX,
  OPENED_TOPICS_PREFIX,
  COMPLETED_TOPICS_PREFIX,
  COMPLETED_DATES_PREFIX,
  COMPLETED_UNITS_PREFIX,
  BOOKMARKS_PREFIX,
  READER_PREFS_PREFIX,
  QUIZ_ATTEMPTS_PREFIX,
  OFFLINE_NOTES_PREFIX,
  HIGHLIGHTS_PREFIX,
  FLASHCARDS_STATUS_PREFIX,
  STUDY_TARGETS_PREFIX,
  STUDY_TIME_PREFIX,
  SETTINGS_PREFIX,
];

function scopedKey(prefix: string, userId: string | null): string {
  return `${prefix}_${userId ?? 'guest'}`;
}

export function cleanupLegacyUnscopedStorage(): void {
  try {
    for (const key of LEGACY_UNSCOPED_KEYS) {
      localStorage.removeItem(key);
    }
  } catch {
    // Ignore storage access errors
  }
}

export function clearGuestLocalStorage(): void {
  try {
    for (const prefix of ALL_SCOPED_PREFIXES) {
      localStorage.removeItem(scopedKey(prefix, null));
    }
  } catch {
    // Ignore storage access errors
  }
}

export function toLocalDateKey(dateInput: Date | string = new Date()): string {
  const d = typeof dateInput === 'string' ? new Date(dateInput) : dateInput;
  if (Number.isNaN(d.getTime())) return '';
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

const DEFAULT_SETTINGS: StudentSettings = {
  displayName: '',
  dailyGoal: 2,
  theme: 'light',
  reminderEnabled: false,
  reminderTime: '19:00',
  examDate: '',
  examReminderEnabled: false,
  examReminderDaysBefore: 7,
};

export function validateHttpUrl(rawUrl: string): string | null {
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

export function normalizeSupabaseError(err: unknown): SupabaseQueryError {
  if (err && typeof err === 'object') {
    const e = err as { message?: string; code?: string; hint?: string | null };
    return {
      message: e.message || 'Unable to load data from Supabase.',
      code: e.code,
      hint: e.hint,
    };
  }
  return { message: 'Unable to load data from Supabase.' };
}

export function useAuthSession() {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [authLoading, setAuthLoading] = useState(true);

  const loadOrSyncProfile = useCallback(async (authUser: User | null) => {
    if (!authUser) {
      setProfile(null);
      return;
    }

    const { data, error } = await supabase
      .from('user_profiles')
      .select('*')
      .eq('id', authUser.id)
      .maybeSingle();

    if (!error && data) {
      setProfile(data as UserProfile);
      return;
    }

    const metadataName =
      typeof authUser.user_metadata?.full_name === 'string'
        ? authUser.user_metadata.full_name.trim()
        : '';

    const fallbackProfile: UserProfile = {
      id: authUser.id,
      full_name: metadataName || authUser.email?.split('@')[0] || 'Student',
      email: authUser.email ?? null,
      role: 'student',
      created_at: authUser.created_at ?? new Date().toISOString(),
    };

    const { data: upserted } = await supabase
      .from('user_profiles')
      .upsert(
        {
          id: authUser.id,
          full_name: fallbackProfile.full_name,
          email: fallbackProfile.email,
          role: 'student',
        },
        { onConflict: 'id' }
      )
      .select('*')
      .maybeSingle();

    setProfile((upserted as UserProfile | null) ?? fallbackProfile);
  }, []);

  useEffect(() => {
    let active = true;

    supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      const currentSession = data.session ?? null;
      setSession(currentSession);
      setUser(currentSession?.user ?? null);
      loadOrSyncProfile(currentSession?.user ?? null).finally(() => {
        if (active) setAuthLoading(false);
      });
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!active) return;
      setSession(nextSession);
      setUser(nextSession?.user ?? null);
      loadOrSyncProfile(nextSession?.user ?? null);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [loadOrSyncProfile]);

  const updateFullName = useCallback(
    async (newName: string): Promise<{ error: string | null }> => {
      const trimmed = newName.trim();
      if (!trimmed || !user) {
        return { error: 'Please enter a valid name.' };
      }

      const { data, error: updateError } = await supabase
        .from('user_profiles')
        .update({ full_name: trimmed })
        .eq('id', user.id)
        .select('*')
        .maybeSingle();

      if (updateError) {
        return { error: normalizeSupabaseError(updateError).message };
      }

      if (data) {
        setProfile(data as UserProfile);
      } else {
        const { data: upserted, error: upsertError } = await supabase
          .from('user_profiles')
          .upsert(
            {
              id: user.id,
              full_name: trimmed,
              email: user.email ?? null,
              role: 'student',
            },
            { onConflict: 'id' }
          )
          .select('*')
          .maybeSingle();

        if (upsertError) {
          return { error: normalizeSupabaseError(upsertError).message };
        }
        if (upserted) {
          setProfile(upserted as UserProfile);
        }
      }

      await supabase.auth.updateUser({ data: { full_name: trimmed } });
      return { error: null };
    },
    [user]
  );

  const updatePassword = useCallback(
    async (newPassword: string): Promise<{ error: string | null }> => {
      if (!user) {
        return { error: 'Please sign in to change your password.' };
      }
      if (newPassword.length < 6) {
        return { error: 'Password must be at least 6 characters.' };
      }

      const { error: passwordError } = await supabase.auth.updateUser({
        password: newPassword,
      });

      if (passwordError) {
        return { error: normalizeSupabaseError(passwordError).message };
      }

      return { error: null };
    },
    [user]
  );

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
    setSession(null);
    setUser(null);
    setProfile(null);
  }, []);

  return {
    session,
    user,
    profile,
    authLoading,
    updateFullName,
    updatePassword,
    signOut,
    refreshProfile: () => loadOrSyncProfile(user),
  };
}

export function useUserProfiles(enabled = true) {
  const [profiles, setProfiles] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<SupabaseQueryError | null>(null);

  const refetch = useCallback(async () => {
    if (!enabled) return;
    setLoading(true);
    setError(null);
    const { data, error: queryError } = await supabase
      .from('user_profiles')
      .select('*')
      .order('created_at', { ascending: false });

    if (queryError) {
      setError(normalizeSupabaseError(queryError));
      setProfiles([]);
    } else {
      setProfiles((data as UserProfile[]) ?? []);
    }
    setLoading(false);
  }, [enabled]);

  useEffect(() => {
    if (enabled) {
      refetch();
    }
  }, [enabled, refetch]);

  return { profiles, loading, error, refetch };
}

export function useSubjects() {
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<SupabaseQueryError | null>(null);

  const fetchSubjects = useCallback(async () => {
    setLoading(true);
    setError(null);
    const { data, error: queryError } = await supabase
      .from('subjects')
      .select('*')
      .order('code', { ascending: true });

    if (queryError) {
      setError(normalizeSupabaseError(queryError));
      setSubjects([]);
    } else {
      setSubjects((data as Subject[]) ?? []);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchSubjects();
  }, [fetchSubjects]);

  return { subjects, loading, error, refetch: fetchSubjects };
}

export function useUnits(subjectId: string | null) {
  const [units, setUnits] = useState<Unit[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<SupabaseQueryError | null>(null);

  const fetchUnits = useCallback(async () => {
    if (!subjectId) {
      setUnits([]);
      return;
    }
    setLoading(true);
    setError(null);
    const { data, error: queryError } = await supabase
      .from('units')
      .select('*')
      .eq('subject_id', subjectId)
      .order('unit_number', { ascending: true });

    if (queryError) {
      setError(normalizeSupabaseError(queryError));
      setUnits([]);
    } else {
      setUnits((data as Unit[]) ?? []);
    }
    setLoading(false);
  }, [subjectId]);

  useEffect(() => {
    fetchUnits();
  }, [fetchUnits]);

  return { units, loading, error, refetch: fetchUnits };
}

export function useTopics(unitId: string | null) {
  const [topics, setTopics] = useState<Topic[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<SupabaseQueryError | null>(null);

  const fetchTopics = useCallback(async () => {
    if (!unitId) {
      setTopics([]);
      return;
    }
    setLoading(true);
    setError(null);
    const { data, error: queryError } = await supabase
      .from('topics')
      .select('*')
      .eq('unit_id', unitId)
      .order('order_index', { ascending: true });

    if (queryError) {
      setError(normalizeSupabaseError(queryError));
      setTopics([]);
    } else {
      setTopics((data as Topic[]) ?? []);
    }
    setLoading(false);
  }, [unitId]);

  useEffect(() => {
    fetchTopics();
  }, [fetchTopics]);

  return { topics, loading, error, refetch: fetchTopics };
}

export function usePublishedContent(topicId: string | null) {
  const [content, setContent] = useState<ContentVersion | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<SupabaseQueryError | null>(null);

  const fetchContent = useCallback(async () => {
    if (!topicId) {
      setContent(null);
      return;
    }
    setLoading(true);
    setError(null);
    const { data, error: queryError } = await supabase
      .from('content_versions')
      .select('*')
      .eq('topic_id', topicId)
      .eq('status', 'published')
      .order('version_number', { ascending: false })
      .limit(1);

    if (queryError) {
      setError(normalizeSupabaseError(queryError));
      setContent(null);
    } else {
      const rows = (data as ContentVersion[]) ?? [];
      setContent(rows[0] ?? null);
    }
    setLoading(false);
  }, [topicId]);

  useEffect(() => {
    fetchContent();
  }, [fetchContent]);

  return { content, loading, error, refetch: fetchContent };
}

export function useTopicQuestions(topicId: string | null) {
  const [questions, setQuestions] = useState<TopicQuestion[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<SupabaseQueryError | null>(null);

  const fetchQuestions = useCallback(async () => {
    if (!topicId) {
      setQuestions([]);
      return;
    }
    setLoading(true);
    setError(null);
    const { data, error: queryError } = await supabase
      .from('questions')
      .select('*')
      .eq('topic_id', topicId)
      .order('created_at', { ascending: true });

    if (queryError) {
      setError(normalizeSupabaseError(queryError));
      setQuestions([]);
    } else {
      setQuestions((data as TopicQuestion[]) ?? []);
    }
    setLoading(false);
  }, [topicId]);

  useEffect(() => {
    fetchQuestions();
  }, [fetchQuestions]);

  return { questions, loading, error, refetch: fetchQuestions };
}

export interface ExamFilterParams {
  mode: ExamMode;
  subjectId: string | null;
  unitId: string | null;
  topicId: string | null;
  difficulty: DifficultyFilter;
}

export function useExamQuestions({
  mode,
  subjectId,
  unitId,
  topicId,
  difficulty,
}: ExamFilterParams) {
  const [questions, setQuestions] = useState<TopicQuestion[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<SupabaseQueryError | null>(null);

  const isSelectionComplete =
    mode === 'mock'
      ? true
      : mode === 'subject'
        ? Boolean(subjectId)
        : mode === 'unit'
          ? Boolean(subjectId && unitId)
          : Boolean(subjectId && unitId && topicId);

  const fetchQuestions = useCallback(async () => {
    if (!isSelectionComplete) {
      setQuestions([]);
      setError(null);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    let query = supabase.from('questions').select('*');

    if (mode === 'topic' && topicId) {
      query = query.eq('topic_id', topicId);
    } else if (mode === 'unit' && unitId) {
      query = query.eq('unit_id', unitId);
    } else if (mode === 'subject' && subjectId) {
      query = query.eq('subject_id', subjectId);
    }

    if (difficulty !== 'All') {
      query = query.eq('difficulty', difficulty);
    }

    const { data, error: queryError } = await query.order('created_at', {
      ascending: true,
    });

    if (queryError) {
      setError(normalizeSupabaseError(queryError));
      setQuestions([]);
    } else {
      setQuestions((data as TopicQuestion[]) ?? []);
    }
    setLoading(false);
  }, [difficulty, isSelectionComplete, mode, subjectId, topicId, unitId]);

  useEffect(() => {
    fetchQuestions();
  }, [fetchQuestions]);

  return {
    questions,
    loading,
    error,
    isSelectionComplete,
    refetch: fetchQuestions,
  };
}

function getQuizAttemptsStorageKey(userId: string | null): string {
  return scopedKey(QUIZ_ATTEMPTS_PREFIX, userId);
}

function readLocalQuizAttempts(userId: string | null): QuizAttempt[] {
  try {
    const raw = localStorage.getItem(getQuizAttemptsStorageKey(userId));
    return raw ? (JSON.parse(raw) as QuizAttempt[]) : [];
  } catch {
    return [];
  }
}

export function useQuizAttempts(userId: string | null) {
  const [attempts, setAttempts] = useState<QuizAttempt[]>(() =>
    readLocalQuizAttempts(userId)
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<SupabaseQueryError | null>(null);

  const fetchAttempts = useCallback(async () => {
    const localCached = readLocalQuizAttempts(userId);
    setAttempts(localCached);

    if (!userId) {
      setError(null);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    const { data, error: queryError } = await supabase
      .from('quiz_attempts')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(500);

    if (queryError) {
      setError(normalizeSupabaseError(queryError));
      setAttempts(localCached);
    } else {
      const remoteRows = (data as QuizAttempt[]) ?? [];
      setAttempts(remoteRows);
      try {
        localStorage.setItem(
          getQuizAttemptsStorageKey(userId),
          JSON.stringify(remoteRows.slice(0, 100))
        );
      } catch {
        // Ignore storage quota errors
      }
    }
    setLoading(false);
  }, [userId]);

  useEffect(() => {
    fetchAttempts();
  }, [fetchAttempts]);

  const saveAttempt = useCallback(
    async (input: {
      exam_mode: string;
      subject_id: string | null;
      unit_id: string | null;
      score: number;
      total_marks: number;
      time_taken_seconds: number;
    }): Promise<{ attempt: QuizAttempt; error: string | null }> => {
      const nowIso = new Date().toISOString();
      const optimisticAttempt: QuizAttempt = {
        id: `local-${Date.now()}`,
        user_id: userId ?? 'guest',
        exam_mode: input.exam_mode,
        subject_id: input.subject_id,
        unit_id: input.unit_id,
        score: input.score,
        total_marks: input.total_marks,
        time_taken_seconds: input.time_taken_seconds,
        created_at: nowIso,
      };

      if (!userId) {
        setAttempts((prev) => {
          const next = [optimisticAttempt, ...prev];
          try {
            localStorage.setItem(
              getQuizAttemptsStorageKey(null),
              JSON.stringify(next.slice(0, 100))
            );
          } catch {
            // Ignore storage quota errors
          }
          return next;
        });
        return { attempt: optimisticAttempt, error: null };
      }

      const { data, error: insertError } = await supabase
        .from('quiz_attempts')
        .insert({
          user_id: userId,
          exam_mode: input.exam_mode,
          subject_id: input.subject_id,
          unit_id: input.unit_id,
          score: input.score,
          total_marks: input.total_marks,
          time_taken_seconds: input.time_taken_seconds,
        })
        .select('*')
        .maybeSingle();

      if (insertError) {
        setAttempts((prev) => {
          const next = [optimisticAttempt, ...prev];
          try {
            localStorage.setItem(
              getQuizAttemptsStorageKey(userId),
              JSON.stringify(next.slice(0, 100))
            );
          } catch {
            // Ignore storage quota errors
          }
          return next;
        });
        return {
          attempt: optimisticAttempt,
          error: normalizeSupabaseError(insertError).message,
        };
      }

      const savedRow = (data as QuizAttempt | null) ?? optimisticAttempt;
      setAttempts((prev) => {
        const next = [savedRow, ...prev];
        try {
          localStorage.setItem(
            getQuizAttemptsStorageKey(userId),
            JSON.stringify(next.slice(0, 100))
          );
        } catch {
          // Ignore storage quota errors
        }
        return next;
      });
      return { attempt: savedRow, error: null };
    },
    [userId]
  );

  return {
    attempts,
    loading,
    error,
    refetch: fetchAttempts,
    saveAttempt,
  };
}

export function useStudyFiles(subjectId: string | null, unitId?: string | null) {
  const [files, setFiles] = useState<StudyFile[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<SupabaseQueryError | null>(null);

  const refetch = useCallback(async () => {
    if (!subjectId) {
      setFiles([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    let query = supabase
      .from('study_files')
      .select('*')
      .eq('subject_id', subjectId);

    if (unitId) {
      query = query.eq('unit_id', unitId);
    }

    const { data, error: queryError } = await query.order('created_at', {
      ascending: false,
    });

    if (queryError) {
      setError(normalizeSupabaseError(queryError));
      setFiles([]);
    } else {
      setFiles((data as StudyFile[]) ?? []);
    }
    setLoading(false);
  }, [subjectId, unitId]);

  useEffect(() => {
    refetch();
  }, [refetch]);

  return { files, loading, error, refetch };
}

export interface SyllabusSnapshot {
  units: Unit[];
  topics: Topic[];
  publishedVersions: Pick<
    ContentVersion,
    'id' | 'topic_id' | 'version_number' | 'status'
  >[];
}

export function useSyllabusSnapshot() {
  const [snapshot, setSnapshot] = useState<SyllabusSnapshot>({
    units: [],
    topics: [],
    publishedVersions: [],
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<SupabaseQueryError | null>(null);

  const refetch = useCallback(async () => {
    setLoading(true);
    setError(null);
    const [unitsRes, topicsRes, versionsRes] = await Promise.all([
      supabase.from('units').select('*').order('unit_number', { ascending: true }),
      supabase.from('topics').select('*').order('order_index', { ascending: true }),
      supabase
        .from('content_versions')
        .select('id,topic_id,version_number,status')
        .eq('status', 'published'),
    ]);

    const firstError = unitsRes.error || topicsRes.error || versionsRes.error;
    if (firstError) {
      setError(normalizeSupabaseError(firstError));
    } else {
      setSnapshot({
        units: (unitsRes.data as Unit[]) ?? [],
        topics: (topicsRes.data as Topic[]) ?? [],
        publishedVersions:
          (versionsRes.data as Pick<
            ContentVersion,
            'id' | 'topic_id' | 'version_number' | 'status'
          >[]) ?? [],
      });
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    refetch();
  }, [refetch]);

  return { snapshot, loading, error, refetch };
}

function readJsonStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function useReadingProgress(userId: string | null) {
  const continueKey = scopedKey(CONTINUE_PREFIX, userId);
  const visitedUnitsKey = scopedKey(VISITED_UNITS_PREFIX, userId);
  const openedTopicsKey = scopedKey(OPENED_TOPICS_PREFIX, userId);
  const completedTopicsKey = scopedKey(COMPLETED_TOPICS_PREFIX, userId);
  const completedDatesKey = scopedKey(COMPLETED_DATES_PREFIX, userId);
  const completedUnitsKey = scopedKey(COMPLETED_UNITS_PREFIX, userId);
  const bookmarksKey = scopedKey(BOOKMARKS_PREFIX, userId);

  const [continueLearning, setContinueLearning] =
    useState<ContinueLearningRecord | null>(() =>
      readJsonStorage<ContinueLearningRecord | null>(continueKey, null)
    );

  const [visitedUnitIds, setVisitedUnitIds] = useState<string[]>(() =>
    readJsonStorage<string[]>(visitedUnitsKey, [])
  );

  const [openedTopicIds, setOpenedTopicIds] = useState<string[]>(() =>
    readJsonStorage<string[]>(openedTopicsKey, [])
  );

  const [completedTopicIds, setCompletedTopicIds] = useState<string[]>(() =>
    readJsonStorage<string[]>(completedTopicsKey, [])
  );

  const [completionDatesByTopic, setCompletionDatesByTopic] = useState<
    Record<string, string>
  >(() => readJsonStorage<Record<string, string>>(completedDatesKey, {}));

  const [completedUnitIds, setCompletedUnitIds] = useState<string[]>(() =>
    readJsonStorage<string[]>(completedUnitsKey, [])
  );

  const [bookmarkedTopicIds, setBookmarkedTopicIds] = useState<string[]>(() =>
    readJsonStorage<string[]>(bookmarksKey, [])
  );

  // Immediately reload user-scoped state whenever userId changes (prevents cross-account leaks)
  useEffect(() => {
    setContinueLearning(
      readJsonStorage<ContinueLearningRecord | null>(continueKey, null)
    );
    setVisitedUnitIds(readJsonStorage<string[]>(visitedUnitsKey, []));
    setOpenedTopicIds(readJsonStorage<string[]>(openedTopicsKey, []));
    setCompletedTopicIds(readJsonStorage<string[]>(completedTopicsKey, []));
    setCompletionDatesByTopic(
      readJsonStorage<Record<string, string>>(completedDatesKey, {})
    );
    setCompletedUnitIds(readJsonStorage<string[]>(completedUnitsKey, []));
    setBookmarkedTopicIds(readJsonStorage<string[]>(bookmarksKey, []));
  }, [
    bookmarksKey,
    completedDatesKey,
    completedTopicsKey,
    completedUnitsKey,
    continueKey,
    openedTopicsKey,
    visitedUnitsKey,
  ]);

  // Sync user_topic_progress and user_bookmarks from Supabase when signed in
  useEffect(() => {
    if (!userId) return;
    let active = true;

    Promise.all([
      supabase
        .from('user_topic_progress')
        .select('topic_id, completed_at')
        .eq('user_id', userId),
      supabase
        .from('user_bookmarks')
        .select('topic_id')
        .eq('user_id', userId),
    ]).then(async ([progressRes, bookmarksRes]) => {
      if (!active) return;

      if (!progressRes.error && progressRes.data) {
        const completedRows = progressRes.data.filter((r) =>
          Boolean(r.completed_at)
        );
        const remoteTopicIds = completedRows.map((r) => String(r.topic_id));
        const remoteSet = new Set(remoteTopicIds);
        const remoteDates: Record<string, string> = {};
        for (const r of completedRows) {
          if (r.completed_at) {
            remoteDates[String(r.topic_id)] = String(r.completed_at);
          }
        }
        setCompletedTopicIds(remoteTopicIds);
        setCompletionDatesByTopic(remoteDates);
        try {
          localStorage.setItem(
            completedTopicsKey,
            JSON.stringify(remoteTopicIds)
          );
          localStorage.setItem(completedDatesKey, JSON.stringify(remoteDates));
        } catch {
          // Ignore storage quota errors
        }

        if (remoteTopicIds.length > 0) {
          const { data: touchedRows } = await supabase
            .from('topics')
            .select('unit_id')
            .in('id', remoteTopicIds);

          if (active && touchedRows) {
            const candidateUnitIds = Array.from(
              new Set(touchedRows.map((t) => String(t.unit_id)))
            );

            let fullyCompletedUnitIds: string[] = [];
            if (candidateUnitIds.length > 0) {
              const { data: unitTopicRows } = await supabase
                .from('topics')
                .select('id, unit_id')
                .in('unit_id', candidateUnitIds);

              if (active && unitTopicRows) {
                const topicsByUnit = new Map<string, string[]>();
                for (const row of unitTopicRows) {
                  const uId = String(row.unit_id);
                  const list = topicsByUnit.get(uId) ?? [];
                  list.push(String(row.id));
                  topicsByUnit.set(uId, list);
                }

                fullyCompletedUnitIds = candidateUnitIds.filter((uId) => {
                  const unitTopics = topicsByUnit.get(uId) ?? [];
                  return (
                    unitTopics.length > 0 &&
                    unitTopics.every((tId) => remoteSet.has(tId))
                  );
                });
              }
            }

            if (active) {
              setCompletedUnitIds(fullyCompletedUnitIds);
              try {
                localStorage.setItem(
                  completedUnitsKey,
                  JSON.stringify(fullyCompletedUnitIds)
                );
              } catch {
                // Ignore storage quota errors
              }
            }
          }
        } else {
          setCompletedUnitIds([]);
          try {
            localStorage.setItem(completedUnitsKey, JSON.stringify([]));
          } catch {
            // Ignore storage quota errors
          }
        }
      }

      if (!bookmarksRes.error && bookmarksRes.data) {
        const remoteBookmarks = bookmarksRes.data.map((r) =>
          String(r.topic_id)
        );
        setBookmarkedTopicIds(remoteBookmarks);
        try {
          localStorage.setItem(bookmarksKey, JSON.stringify(remoteBookmarks));
        } catch {
          // Ignore storage quota errors
        }
      }
    });

    return () => {
      active = false;
    };
  }, [
    bookmarksKey,
    completedDatesKey,
    completedTopicsKey,
    completedUnitsKey,
    userId,
  ]);

  const saveContinueLearning = useCallback(
    (record: ContinueLearningRecord) => {
      setContinueLearning(record);
      try {
        localStorage.setItem(continueKey, JSON.stringify(record));
      } catch {
        // Ignore storage quota errors
      }
    },
    [continueKey]
  );

  const recordUnitVisit = useCallback(
    (subject: Subject, unit: Unit) => {
      if (!continueLearning) {
        saveContinueLearning({
          subject,
          unit,
          visitedAt: new Date().toISOString(),
        });
      }

      setVisitedUnitIds((prev) => {
        if (prev.includes(unit.id)) return prev;
        const next = [...prev, unit.id];
        try {
          localStorage.setItem(visitedUnitsKey, JSON.stringify(next));
        } catch {
          // Ignore storage quota errors
        }
        return next;
      });
    },
    [continueLearning, saveContinueLearning, visitedUnitsKey]
  );

  const recordTopicVisit = useCallback(
    (subject: Subject, unit: Unit, topic: Topic) => {
      const isCompleted = completedTopicIds.includes(topic.id);
      setOpenedTopicIds((prev) => {
        if (prev.includes(topic.id)) return prev;
        const next = [...prev, topic.id];
        try {
          localStorage.setItem(openedTopicsKey, JSON.stringify(next));
        } catch {
          // Ignore storage quota errors
        }
        return next;
      });
      saveContinueLearning({
        subject,
        unit,
        topic,
        completed: isCompleted,
        visitedAt: new Date().toISOString(),
      });
    },
    [completedTopicIds, openedTopicsKey, saveContinueLearning]
  );

  const markTopicCompleted = useCallback(
    async (
      subject: Subject,
      unit: Unit,
      topic: Topic
    ): Promise<{ error: string | null }> => {
      const completedAt = new Date().toISOString();
      const nextCompletedTopicIds = completedTopicIds.includes(topic.id)
        ? completedTopicIds
        : [...completedTopicIds, topic.id];

      // Optimistic local update
      setCompletedTopicIds(nextCompletedTopicIds);
      try {
        localStorage.setItem(
          completedTopicsKey,
          JSON.stringify(nextCompletedTopicIds)
        );
      } catch {
        // Ignore storage quota errors
      }

      setCompletionDatesByTopic((prev) => {
        const next = { ...prev, [topic.id]: completedAt };
        try {
          localStorage.setItem(completedDatesKey, JSON.stringify(next));
        } catch {
          // Ignore storage quota errors
        }
        return next;
      });

      saveContinueLearning({
        subject,
        unit,
        topic,
        completed: true,
        visitedAt: completedAt,
      });

      // Check real unit completion against all topics in this unit
      const { data: unitTopicsRows } = await supabase
        .from('topics')
        .select('id')
        .eq('unit_id', unit.id);

      if (unitTopicsRows && unitTopicsRows.length > 0) {
        const completedSet = new Set(nextCompletedTopicIds);
        const isUnitFullyDone = unitTopicsRows.every((row) =>
          completedSet.has(String(row.id))
        );
        if (isUnitFullyDone) {
          setCompletedUnitIds((prev) => {
            if (prev.includes(unit.id)) return prev;
            const next = [...prev, unit.id];
            try {
              localStorage.setItem(completedUnitsKey, JSON.stringify(next));
            } catch {
              // Ignore storage quota errors
            }
            return next;
          });
        }
      }

      if (!userId) {
        return { error: null };
      }

      const { data: existing } = await supabase
        .from('user_topic_progress')
        .select('id')
        .eq('user_id', userId)
        .eq('topic_id', topic.id)
        .maybeSingle();

      if (existing?.id) {
        const { error: updateErr } = await supabase
          .from('user_topic_progress')
          .update({ completed_at: completedAt })
          .eq('id', existing.id);
        if (updateErr) {
          return { error: normalizeSupabaseError(updateErr).message };
        }
      } else {
        const { error: insertErr } = await supabase
          .from('user_topic_progress')
          .insert({
            user_id: userId,
            topic_id: topic.id,
            completed_at: completedAt,
          });
        if (insertErr) {
          return { error: normalizeSupabaseError(insertErr).message };
        }
      }

      return { error: null };
    },
    [
      completedDatesKey,
      completedTopicIds,
      completedTopicsKey,
      completedUnitsKey,
      saveContinueLearning,
      userId,
    ]
  );

  const toggleBookmark = useCallback(
    async (topicId: string): Promise<{ error: string | null }> => {
      const currentlyBookmarked = bookmarkedTopicIds.includes(topicId);

      // Optimistic local update
      setBookmarkedTopicIds((prev) => {
        const next = currentlyBookmarked
          ? prev.filter((id) => id !== topicId)
          : [...prev, topicId];
        try {
          localStorage.setItem(bookmarksKey, JSON.stringify(next));
        } catch {
          // Ignore storage quota errors
        }
        return next;
      });

      if (!userId) {
        return { error: null };
      }

      if (currentlyBookmarked) {
        const { error: delErr } = await supabase
          .from('user_bookmarks')
          .delete()
          .eq('user_id', userId)
          .eq('topic_id', topicId);
        if (delErr) {
          return { error: normalizeSupabaseError(delErr).message };
        }
      } else {
        const { data: existing } = await supabase
          .from('user_bookmarks')
          .select('id')
          .eq('user_id', userId)
          .eq('topic_id', topicId)
          .maybeSingle();

        if (!existing) {
          const { error: insErr } = await supabase
            .from('user_bookmarks')
            .insert({
              user_id: userId,
              topic_id: topicId,
            });
          if (insErr) {
            return { error: normalizeSupabaseError(insErr).message };
          }
        }
      }

      return { error: null };
    },
    [bookmarkedTopicIds, bookmarksKey, userId]
  );

  const resetProgress = useCallback(async () => {
    setContinueLearning(null);
    setVisitedUnitIds([]);
    setOpenedTopicIds([]);
    setCompletedTopicIds([]);
    setCompletionDatesByTopic({});
    setCompletedUnitIds([]);
    try {
      localStorage.removeItem(continueKey);
      localStorage.removeItem(visitedUnitsKey);
      localStorage.removeItem(openedTopicsKey);
      localStorage.removeItem(completedTopicsKey);
      localStorage.removeItem(completedDatesKey);
      localStorage.removeItem(completedUnitsKey);
    } catch {
      // Ignore storage errors
    }

    if (userId) {
      await supabase
        .from('user_topic_progress')
        .delete()
        .eq('user_id', userId);
    }
  }, [
    completedDatesKey,
    completedTopicsKey,
    completedUnitsKey,
    continueKey,
    openedTopicsKey,
    userId,
    visitedUnitsKey,
  ]);

  const todayKey = toLocalDateKey();
  const completedTodayCount = Object.values(completionDatesByTopic).filter(
    (iso) => toLocalDateKey(iso) === todayKey
  ).length;

  return {
    continueLearning,
    visitedUnitIds,
    openedTopicIds,
    completedTopicIds,
    completionDatesByTopic,
    completedTodayCount,
    completedUnitIds,
    bookmarkedTopicIds,
    recordUnitVisit,
    recordTopicVisit,
    markTopicCompleted,
    toggleBookmark,
    resetProgress,
  };
}

export function useOfflineNotes(userId: string | null) {
  const storageKey = scopedKey(OFFLINE_NOTES_PREFIX, userId);
  const [offlineNotes, setOfflineNotes] = useState<OfflineNoteRecord[]>(() =>
    readJsonStorage<OfflineNoteRecord[]>(storageKey, [])
  );

  useEffect(() => {
    setOfflineNotes(readJsonStorage<OfflineNoteRecord[]>(storageKey, []));
  }, [storageKey]);

  const saveOfflineNote = useCallback(
    (note: Omit<OfflineNoteRecord, 'savedAt'>) => {
      const record: OfflineNoteRecord = {
        ...note,
        savedAt: new Date().toISOString(),
      };
      setOfflineNotes((prev) => {
        const filtered = prev.filter((item) => item.topicId !== note.topicId);
        const next = [record, ...filtered];
        try {
          localStorage.setItem(storageKey, JSON.stringify(next));
        } catch {
          // Ignore storage quota errors
        }
        return next;
      });
    },
    [storageKey]
  );

  const removeOfflineNote = useCallback(
    (topicId: string) => {
      setOfflineNotes((prev) => {
        const next = prev.filter((item) => item.topicId !== topicId);
        try {
          localStorage.setItem(storageKey, JSON.stringify(next));
        } catch {
          // Ignore storage quota errors
        }
        return next;
      });
    },
    [storageKey]
  );

  const getOfflineNote = useCallback(
    (topicId: string): OfflineNoteRecord | undefined =>
      offlineNotes.find((n) => n.topicId === topicId),
    [offlineNotes]
  );

  return {
    offlineNotes,
    saveOfflineNote,
    removeOfflineNote,
    getOfflineNote,
  };
}

export function useHighlightedDefinitions(userId: string | null) {
  const storageKey = scopedKey(HIGHLIGHTS_PREFIX, userId);
  const [highlights, setHighlights] = useState<HighlightedDefinition[]>(() =>
    readJsonStorage<HighlightedDefinition[]>(storageKey, [])
  );

  useEffect(() => {
    setHighlights(readJsonStorage<HighlightedDefinition[]>(storageKey, []));
  }, [storageKey]);

  const addHighlight = useCallback(
    (input: {
      topicId: string;
      subject: Subject;
      unit: Unit;
      topic: Topic;
      text: string;
    }) => {
      const cleaned = input.text.trim();
      if (!cleaned) return false;

      const duplicate = highlights.some(
        (h) =>
          h.topicId === input.topicId &&
          h.text.toLowerCase() === cleaned.toLowerCase()
      );
      if (duplicate) return false;

      const nextItem: HighlightedDefinition = {
        id: `hl-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        topicId: input.topicId,
        subject: input.subject,
        unit: input.unit,
        topic: input.topic,
        text: cleaned,
        createdAt: new Date().toISOString(),
      };

      setHighlights((prev) => {
        if (
          prev.some(
            (h) =>
              h.topicId === input.topicId &&
              h.text.toLowerCase() === cleaned.toLowerCase()
          )
        ) {
          return prev;
        }
        const next = [nextItem, ...prev];
        try {
          localStorage.setItem(storageKey, JSON.stringify(next));
        } catch {
          // Ignore storage quota errors
        }
        return next;
      });
      return true;
    },
    [highlights, storageKey]
  );

  const removeHighlight = useCallback(
    (id: string) => {
      setHighlights((prev) => {
        const next = prev.filter((item) => item.id !== id);
        try {
          localStorage.setItem(storageKey, JSON.stringify(next));
        } catch {
          // Ignore storage quota errors
        }
        return next;
      });
    },
    [storageKey]
  );

  return { highlights, addHighlight, removeHighlight };
}

export function useStudyTargets(userId: string | null) {
  const storageKey = scopedKey(STUDY_TARGETS_PREFIX, userId);
  const [targets, setTargets] = useState<StudyTarget[]>(() =>
    readJsonStorage<StudyTarget[]>(storageKey, [])
  );

  useEffect(() => {
    setTargets(readJsonStorage<StudyTarget[]>(storageKey, []));
  }, [storageKey]);

  const addTarget = useCallback(
    (title: string, subjectCode?: string) => {
      const cleaned = title.trim();
      if (!cleaned) return;
      const item: StudyTarget = {
        id: `tgt-${Date.now()}`,
        title: cleaned,
        subjectCode: subjectCode?.trim() || undefined,
        completed: false,
        createdAt: new Date().toISOString(),
      };
      setTargets((prev) => {
        const next = [item, ...prev];
        try {
          localStorage.setItem(storageKey, JSON.stringify(next));
        } catch {
          // Ignore storage quota errors
        }
        return next;
      });
    },
    [storageKey]
  );

  const toggleTarget = useCallback(
    (id: string) => {
      setTargets((prev) => {
        const next = prev.map((t) =>
          t.id === id ? { ...t, completed: !t.completed } : t
        );
        try {
          localStorage.setItem(storageKey, JSON.stringify(next));
        } catch {
          // Ignore storage quota errors
        }
        return next;
      });
    },
    [storageKey]
  );

  const removeTarget = useCallback(
    (id: string) => {
      setTargets((prev) => {
        const next = prev.filter((t) => t.id !== id);
        try {
          localStorage.setItem(storageKey, JSON.stringify(next));
        } catch {
          // Ignore storage quota errors
        }
        return next;
      });
    },
    [storageKey]
  );

  return { targets, addTarget, toggleTarget, removeTarget };
}

const EMPTY_STUDY_TIME: StudyTimeData = {
  secondsBySubject: {},
  secondsByDate: {},
};

export function useStudyTime(userId: string | null) {
  const storageKey = scopedKey(STUDY_TIME_PREFIX, userId);
  const [studyTime, setStudyTime] = useState<StudyTimeData>(() =>
    readJsonStorage<StudyTimeData>(storageKey, EMPTY_STUDY_TIME)
  );

  useEffect(() => {
    setStudyTime(readJsonStorage<StudyTimeData>(storageKey, EMPTY_STUDY_TIME));
  }, [storageKey]);

  const recordStudySeconds = useCallback(
    (subjectId: string | null | undefined, seconds: number) => {
      if (seconds <= 0) return;
      const dateKey = toLocalDateKey();
      setStudyTime((prev) => {
        const nextBySubject = { ...prev.secondsBySubject };
        if (subjectId) {
          nextBySubject[subjectId] = (nextBySubject[subjectId] ?? 0) + seconds;
        }
        const nextByDate = { ...prev.secondsByDate };
        if (dateKey) {
          nextByDate[dateKey] = (nextByDate[dateKey] ?? 0) + seconds;
        }
        const next: StudyTimeData = {
          secondsBySubject: nextBySubject,
          secondsByDate: nextByDate,
        };
        try {
          localStorage.setItem(storageKey, JSON.stringify(next));
        } catch {
          // Ignore storage quota errors
        }
        return next;
      });
    },
    [storageKey]
  );

  return { studyTime, recordStudySeconds };
}

interface ReaderPrefsState {
  fontSize: ReaderFontSize;
  readingMode: boolean;
}

function readReaderPrefs(storageKey: string): ReaderPrefsState {
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) return { fontSize: 'medium', readingMode: false };
    const parsed = JSON.parse(raw) as Partial<ReaderPrefsState>;
    const fontSize: ReaderFontSize =
      parsed.fontSize === 'small' ||
      parsed.fontSize === 'medium' ||
      parsed.fontSize === 'large'
        ? parsed.fontSize
        : 'medium';
    return {
      fontSize,
      readingMode: Boolean(parsed.readingMode),
    };
  } catch {
    return { fontSize: 'medium', readingMode: false };
  }
}

export function useReaderPreferences(userId: string | null) {
  const storageKey = scopedKey(READER_PREFS_PREFIX, userId);
  const [prefs, setPrefs] = useState<ReaderPrefsState>(() =>
    readReaderPrefs(storageKey)
  );

  useEffect(() => {
    setPrefs(readReaderPrefs(storageKey));
  }, [storageKey]);

  const setFontSize = useCallback(
    (fontSize: ReaderFontSize) => {
      setPrefs((prev) => {
        const next = { ...prev, fontSize };
        try {
          localStorage.setItem(storageKey, JSON.stringify(next));
        } catch {
          // Ignore storage quota errors
        }
        return next;
      });
    },
    [storageKey]
  );

  const setReadingMode = useCallback(
    (nextValue: boolean | ((prev: boolean) => boolean)) => {
      setPrefs((prev) => {
        const resolved =
          typeof nextValue === 'function'
            ? nextValue(prev.readingMode)
            : nextValue;
        const next = { ...prev, readingMode: resolved };
        try {
          localStorage.setItem(storageKey, JSON.stringify(next));
        } catch {
          // Ignore storage quota errors
        }
        return next;
      });
    },
    [storageKey]
  );

  return {
    fontSize: prefs.fontSize,
    setFontSize,
    readingMode: prefs.readingMode,
    setReadingMode,
  };
}

function resolveDarkFromTheme(theme: ThemeMode): boolean {
  if (theme === 'dark') return true;
  if (theme === 'light') return false;
  if (typeof window !== 'undefined' && window.matchMedia) {
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  }
  return false;
}

function readStudentSettings(storageKey: string): StudentSettings {
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<StudentSettings>;
    const resolvedTheme: ThemeMode =
      parsed.theme === 'dark' ||
      parsed.theme === 'system' ||
      parsed.theme === 'light'
        ? parsed.theme
        : 'light';
    return {
      displayName: parsed.displayName?.trim() || '',
      dailyGoal: parsed.dailyGoal || DEFAULT_SETTINGS.dailyGoal,
      theme: resolvedTheme,
      reminderEnabled: Boolean(parsed.reminderEnabled),
      reminderTime:
        typeof parsed.reminderTime === 'string' && parsed.reminderTime
          ? parsed.reminderTime
          : DEFAULT_SETTINGS.reminderTime,
      examDate: typeof parsed.examDate === 'string' ? parsed.examDate : '',
      examReminderEnabled: Boolean(parsed.examReminderEnabled),
      examReminderDaysBefore:
        typeof parsed.examReminderDaysBefore === 'number' &&
        [1, 3, 7, 14].includes(parsed.examReminderDaysBefore)
          ? parsed.examReminderDaysBefore
          : DEFAULT_SETTINGS.examReminderDaysBefore,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function useStudentSettings(userId: string | null) {
  const storageKey = scopedKey(SETTINGS_PREFIX, userId);
  const [settings, setSettings] = useState<StudentSettings>(() =>
    readStudentSettings(storageKey)
  );

  useEffect(() => {
    setSettings(readStudentSettings(storageKey));
  }, [storageKey]);

  const [resolvedDark, setResolvedDark] = useState<boolean>(() =>
    resolveDarkFromTheme(settings.theme)
  );

  useEffect(() => {
    const applyTheme = () => {
      const isDark = resolveDarkFromTheme(settings.theme);
      setResolvedDark(isDark);
      const root = document.documentElement;
      if (isDark) {
        root.classList.add('dark');
      } else {
        root.classList.remove('dark');
      }
      const themeMeta = document.querySelector('meta[name="theme-color"]');
      if (themeMeta) {
        themeMeta.setAttribute('content', isDark ? '#0B1220' : '#0F2747');
      }
    };

    applyTheme();

    try {
      localStorage.setItem(ACTIVE_THEME_CACHE_KEY, settings.theme);
    } catch {
      // Ignore storage quota errors
    }

    if (
      settings.theme === 'system' &&
      typeof window !== 'undefined' &&
      window.matchMedia
    ) {
      const media = window.matchMedia('(prefers-color-scheme: dark)');
      const handleChange = () => applyTheme();
      media.addEventListener('change', handleChange);
      return () => media.removeEventListener('change', handleChange);
    }
  }, [settings.theme]);

  const persistSettings = useCallback(
    (updater: (prev: StudentSettings) => StudentSettings) => {
      setSettings((prev) => {
        const next = updater(prev);
        try {
          localStorage.setItem(storageKey, JSON.stringify(next));
        } catch {
          // Ignore storage quota errors
        }
        return next;
      });
    },
    [storageKey]
  );

  const updateDisplayName = useCallback(
    (displayName: string) => {
      persistSettings((prev) => ({
        ...prev,
        displayName: displayName.trim(),
      }));
    },
    [persistSettings]
  );

  const updateDailyGoal = useCallback(
    (dailyGoal: number) => {
      persistSettings((prev) => ({ ...prev, dailyGoal }));
    },
    [persistSettings]
  );

  const updateTheme = useCallback(
    (theme: ThemeMode) => {
      persistSettings((prev) => ({ ...prev, theme }));
    },
    [persistSettings]
  );

  const updateReminderSettings = useCallback(
    (patch: {
      reminderEnabled?: boolean;
      reminderTime?: string;
      examDate?: string;
      examReminderEnabled?: boolean;
      examReminderDaysBefore?: number;
    }) => {
      persistSettings((prev) => ({
        ...prev,
        ...patch,
      }));
    },
    [persistSettings]
  );

  return {
    settings,
    resolvedDark,
    updateDisplayName,
    updateDailyGoal,
    updateTheme,
    updateReminderSettings,
  };
}

export function useFlashcardStatuses(userId: string | null) {
  const storageKey = scopedKey(FLASHCARDS_STATUS_PREFIX, userId);
  const [statuses, setStatuses] = useState<
    Record<string, FlashcardReviewStatus>
  >(() => readJsonStorage<Record<string, FlashcardReviewStatus>>(storageKey, {}));

  useEffect(() => {
    setStatuses(
      readJsonStorage<Record<string, FlashcardReviewStatus>>(storageKey, {})
    );
  }, [storageKey]);

  const setCardStatus = useCallback(
    (cardId: string, status: FlashcardReviewStatus) => {
      setStatuses((prev) => {
        const next = { ...prev, [cardId]: status };
        try {
          localStorage.setItem(storageKey, JSON.stringify(next));
        } catch {
          // Ignore storage quota errors
        }
        return next;
      });
    },
    [storageKey]
  );

  const resetCardStatuses = useCallback(() => {
    setStatuses({});
    try {
      localStorage.removeItem(storageKey);
    } catch {
      // Ignore storage errors
    }
  }, [storageKey]);

  return { statuses, setCardStatus, resetCardStatuses };
}

export function getTopicMasteryStatus(params: {
  topicId: string;
  unitId: string;
  subjectId: string;
  completedTopicIds: string[];
  openedTopicIds: string[];
  quizAttempts: QuizAttempt[];
}): TopicMasteryStatus {
  const {
    topicId,
    unitId,
    subjectId,
    completedTopicIds,
    openedTopicIds,
    quizAttempts,
  } = params;

  const isCompleted = completedTopicIds.includes(topicId);
  if (isCompleted) {
    const hasHighRelatedScore = quizAttempts.some((attempt) => {
      if (!attempt.total_marks || attempt.total_marks <= 0) return false;
      const pct = attempt.score / attempt.total_marks;
      if (pct < 0.8) return false;
      return (
        attempt.unit_id === unitId ||
        (!attempt.unit_id && attempt.subject_id === subjectId)
      );
    });
    return hasHighRelatedScore ? 'mastered' : 'studied';
  }

  if (openedTopicIds.includes(topicId)) {
    return 'in_progress';
  }

  return 'not_started';
}

export async function submitContentReport(
  input: ContentReportInput
): Promise<{ error: string | null }> {
  const topicId = input.topic_id.trim();
  const issueType = input.issue_type.trim();
  const description = input.description.trim();

  if (!topicId) {
    return { error: 'Topic reference is missing.' };
  }
  if (!issueType) {
    return { error: 'Please select an issue category.' };
  }
  if (description.length < 5) {
    return { error: 'Please describe the issue (at least 5 characters).' };
  }
  if (description.length > 1000) {
    return { error: 'Description must be 1000 characters or fewer.' };
  }

  const { error } = await supabase.from('content_reports').insert({
    topic_id: topicId,
    issue_type: issueType,
    description,
    status: 'open',
  });

  if (error) {
    return { error: normalizeSupabaseError(error).message };
  }

  return { error: null };
}

export async function logAuditAction(params: {
  actorId: string | null;
  action: AuditActionType;
  targetId: string | null;
  details: Record<string, unknown>;
}): Promise<{ error: string | null }> {
  const { actorId, action, targetId, details } = params;
  const { error } = await supabase.from('audit_logs').insert({
    actor_id: actorId,
    action,
    target_id: targetId,
    details,
  });

  if (error) {
    return { error: normalizeSupabaseError(error).message };
  }
  return { error: null };
}

function groupReviewsByVersion(
  reviews: ContentReview[]
): Record<string, ContentReview[]> {
  const grouped: Record<string, ContentReview[]> = {};
  for (const rev of reviews) {
    if (!grouped[rev.content_version_id]) {
      grouped[rev.content_version_id] = [];
    }
    grouped[rev.content_version_id].push(rev);
  }
  return grouped;
}

export function useTopicContentHistory(topicId: string | null) {
  const [versions, setVersions] = useState<ContentVersion[]>([]);
  const [reviewsByVersionId, setReviewsByVersionId] = useState<
    Record<string, ContentReview[]>
  >({});
  const [loadedTopicId, setLoadedTopicId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<SupabaseQueryError | null>(null);

  const refetch = useCallback(async () => {
    if (!topicId) {
      setVersions([]);
      setReviewsByVersionId({});
      setLoadedTopicId(null);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    setVersions([]);
    setReviewsByVersionId({});

    const { data, error: queryError } = await supabase
      .from('content_versions')
      .select('*')
      .eq('topic_id', topicId)
      .order('version_number', { ascending: false });

    if (queryError) {
      setError(normalizeSupabaseError(queryError));
      setVersions([]);
      setReviewsByVersionId({});
      setLoadedTopicId(topicId);
      setLoading(false);
      return;
    }

    const versionRows = (data as ContentVersion[]) ?? [];
    setVersions(versionRows);
    setLoadedTopicId(topicId);

    const versionIds = versionRows.map((v) => v.id);
    if (versionIds.length > 0) {
      const { data: reviewRows } = await supabase
        .from('content_reviews')
        .select('*')
        .in('content_version_id', versionIds)
        .order('created_at', { ascending: false });
      setReviewsByVersionId(
        groupReviewsByVersion((reviewRows as ContentReview[]) ?? [])
      );
    } else {
      setReviewsByVersionId({});
    }

    setLoading(false);
  }, [topicId]);

  useEffect(() => {
    refetch();
  }, [refetch]);

  const isSyncedTopic = Boolean(topicId && loadedTopicId === topicId);

  return {
    versions: isSyncedTopic ? versions : [],
    reviewsByVersionId: isSyncedTopic ? reviewsByVersionId : {},
    loading: loading || Boolean(topicId && loadedTopicId !== topicId),
    error,
    refetch,
  };
}

export function useReviewQueue(enabled = true) {
  const [items, setItems] = useState<ContentVersion[]>([]);
  const [reviewsByVersionId, setReviewsByVersionId] = useState<
    Record<string, ContentReview[]>
  >({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<SupabaseQueryError | null>(null);

  const refetch = useCallback(async () => {
    if (!enabled) return;
    setLoading(true);
    setError(null);

    const { data, error: queryError } = await supabase
      .from('content_versions')
      .select('*')
      .in('status', ['draft', 'under_review', 'revision_required', 'approved'])
      .order('updated_at', { ascending: false })
      .order('created_at', { ascending: false });

    if (queryError) {
      setError(normalizeSupabaseError(queryError));
      setItems([]);
      setReviewsByVersionId({});
      setLoading(false);
      return;
    }

    const versionRows = (data as ContentVersion[]) ?? [];
    setItems(versionRows);

    const versionIds = versionRows.map((v) => v.id);
    if (versionIds.length > 0) {
      const { data: reviewRows } = await supabase
        .from('content_reviews')
        .select('*')
        .in('content_version_id', versionIds)
        .order('created_at', { ascending: false });
      setReviewsByVersionId(
        groupReviewsByVersion((reviewRows as ContentReview[]) ?? [])
      );
    } else {
      setReviewsByVersionId({});
    }

    setLoading(false);
  }, [enabled]);

  useEffect(() => {
    if (enabled) {
      refetch();
    }
  }, [enabled, refetch]);

  return { items, reviewsByVersionId, loading, error, refetch };
}

export function useContentReports(enabled = true) {
  const [reports, setReports] = useState<ContentReport[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<SupabaseQueryError | null>(null);

  const refetch = useCallback(async () => {
    if (!enabled) return;
    setLoading(true);
    setError(null);

    const { data, error: queryError } = await supabase
      .from('content_reports')
      .select('*')
      .order('created_at', { ascending: false });

    if (queryError) {
      setError(normalizeSupabaseError(queryError));
      setReports([]);
    } else {
      setReports((data as ContentReport[]) ?? []);
    }
    setLoading(false);
  }, [enabled]);

  useEffect(() => {
    if (enabled) {
      refetch();
    }
  }, [enabled, refetch]);

  const updateReportStatus = useCallback(
    async (
      reportId: string,
      status: ContentReportStatus
    ): Promise<{ error: string | null }> => {
      const { error: updateError } = await supabase
        .from('content_reports')
        .update({ status })
        .eq('id', reportId);

      if (updateError) {
        return { error: normalizeSupabaseError(updateError).message };
      }

      setReports((prev) =>
        prev.map((r) => (r.id === reportId ? { ...r, status } : r))
      );
      return { error: null };
    },
    []
  );

  return { reports, loading, error, refetch, updateReportStatus };
}

export function useAuditLogs(enabled = true) {
  const [logs, setLogs] = useState<AuditLogEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<SupabaseQueryError | null>(null);

  const refetch = useCallback(async () => {
    if (!enabled) return;
    setLoading(true);
    setError(null);

    const { data, error: queryError } = await supabase
      .from('audit_logs')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(100);

    if (queryError) {
      setError(normalizeSupabaseError(queryError));
      setLogs([]);
    } else {
      setLogs((data as AuditLogEntry[]) ?? []);
    }
    setLoading(false);
  }, [enabled]);

  useEffect(() => {
    if (enabled) {
      refetch();
    }
  }, [enabled, refetch]);

  return { logs, loading, error, refetch };
}

function mapQuestionBookRow(row: Record<string, unknown>): QuestionBookEntry {
  return {
    id: String(row.id ?? ''),
    subject_id: String(row.subject_id ?? ''),
    unit_id: row.unit_id ? String(row.unit_id) : null,
    question: String(row.question ?? row.question_text ?? '').trim(),
    answer: String(
      row.answer ?? row.answer_text ?? row.model_answer ?? ''
    ).trim(),
    marks: typeof row.marks === 'number' ? row.marks : null,
    importance: typeof row.importance === 'string' ? row.importance : null,
    created_at: typeof row.created_at === 'string' ? row.created_at : null,
  };
}

export function useQuestionBook(
  subjectId: string | null,
  unitId: string | null = null
) {
  const [entries, setEntries] = useState<QuestionBookEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<SupabaseQueryError | null>(null);

  const refetch = useCallback(async () => {
    if (!subjectId) {
      setEntries([]);
      setError(null);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    let query = supabase
      .from('question_book')
      .select('*')
      .eq('subject_id', subjectId);

    if (unitId) {
      query = query.eq('unit_id', unitId);
    }

    const { data, error: queryError } = await query.order('created_at', {
      ascending: false,
    });

    if (queryError) {
      setError(normalizeSupabaseError(queryError));
      setEntries([]);
    } else {
      const mapped = ((data as Record<string, unknown>[]) ?? [])
        .map(mapQuestionBookRow)
        .filter((item) => item.id && item.question);
      setEntries(mapped);
    }

    setLoading(false);
  }, [subjectId, unitId]);

  useEffect(() => {
    refetch();
  }, [refetch]);

  return { entries, loading, error, refetch };
}

export function normalizeQuizType(raw: unknown): QuizCategoryType {
  const val = String(raw ?? '')
    .trim()
    .toLowerCase();
  if (val.includes('test') && !val.includes('mock')) {
    return 'unit_test';
  }
  if (val.includes('mock')) {
    return 'mock_test';
  }
  return 'unit_mcq';
}

function normalizeOptionKey(raw: unknown): QuestionOptionKey | null {
  const upper = String(raw ?? '')
    .trim()
    .toUpperCase();
  if (upper === 'A' || upper === 'B' || upper === 'C' || upper === 'D') {
    return upper;
  }
  return null;
}

function mapQuizRow(row: Record<string, unknown>): QuizItem {
  const rawType = row.quiz_type ?? row.type ?? row.category ?? 'unit_mcq';
  const parsedMarks = Number(row.marks);

  return {
    id: String(row.id ?? ''),
    subject_id: String(row.subject_id ?? ''),
    unit_id: row.unit_id ? String(row.unit_id) : null,
    quiz_type: normalizeQuizType(rawType),
    question_text: String(row.question_text ?? row.question ?? '').trim(),
    option_a: row.option_a != null ? String(row.option_a) : null,
    option_b: row.option_b != null ? String(row.option_b) : null,
    option_c: row.option_c != null ? String(row.option_c) : null,
    option_d: row.option_d != null ? String(row.option_d) : null,
    correct_option: normalizeOptionKey(row.correct_option),
    explanation: row.explanation != null ? String(row.explanation) : null,
    model_answer:
      row.model_answer != null
        ? String(row.model_answer)
        : row.explanation != null
          ? String(row.explanation)
          : null,
    marks:
      Number.isFinite(parsedMarks) && parsedMarks > 0 ? parsedMarks : 1,
    created_at: typeof row.created_at === 'string' ? row.created_at : null,
  };
}

export interface UseQuizzesParams {
  subjectId?: string | null;
  unitId?: string | null;
  quizType?: QuizCategoryType | 'all_mcqs' | null;
  enabled?: boolean;
}

export function useQuizzes({
  subjectId = null,
  unitId = null,
  quizType = null,
  enabled = true,
}: UseQuizzesParams) {
  const [quizzes, setQuizzes] = useState<QuizItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<SupabaseQueryError | null>(null);

  const refetch = useCallback(async () => {
    if (!enabled) {
      setQuizzes([]);
      setError(null);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    let query = supabase.from('quizzes').select('*');

    if (subjectId) {
      query = query.eq('subject_id', subjectId);
    }

    if (unitId && quizType !== 'all_mcqs' && quizType !== 'mock_test') {
      query = query.eq('unit_id', unitId);
    }

    const { data, error: queryError } = await query.order('created_at', {
      ascending: true,
    });

    if (queryError) {
      setError(normalizeSupabaseError(queryError));
      setQuizzes([]);
      setLoading(false);
      return;
    }

    const mapped = ((data as Record<string, unknown>[]) ?? [])
      .map(mapQuizRow)
      .filter((item) => item.id && item.question_text);

    const filtered = mapped.filter((item) => {
      if (quizType === 'all_mcqs') {
        return (
          item.quiz_type === 'unit_mcq' || item.quiz_type === 'mock_test'
        );
      }
      if (quizType) {
        return item.quiz_type === quizType;
      }
      return true;
    });

    setQuizzes(filtered);
    setLoading(false);
  }, [enabled, quizType, subjectId, unitId]);

  useEffect(() => {
    refetch();
  }, [refetch]);

  return { quizzes, loading, error, refetch };
}




