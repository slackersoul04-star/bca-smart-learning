/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { GraduationCap } from 'lucide-react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AdminScreen } from './components/AdminScreen';
import { AuthScreen } from './components/AuthScreen';
import { BottomNav } from './components/BottomNav';
import { ExamHubScreen } from './components/ExamHubScreen';
import { GlobalSearchModal } from './components/GlobalSearchModal';
import { HomeScreen } from './components/HomeScreen';
import { MathSolverScreen } from './components/MathSolverScreen';
import { ProfileScreen } from './components/ProfileScreen';
import { ProgressScreen } from './components/ProgressScreen';
import { OfflineIndicator } from './components/PWAControls';
import { PracticeTestsScreen } from './components/PracticeTestsScreen';
import { PythonLabScreen } from './components/PythonLabScreen';
import { QuestionBookScreen } from './components/QuestionBookScreen';
import { QuickQuizScreen } from './components/QuickQuizScreen';
import { SavedHubScreen } from './components/SavedHubScreen';
import { SubjectDetailScreen } from './components/SubjectDetailScreen';
import { SubjectsScreen } from './components/SubjectsScreen';
import { TopicReaderScreen } from './components/TopicReaderScreen';
import { UnitReaderScreen } from './components/UnitReaderScreen';
import {
  cleanupLegacyUnscopedStorage,
  clearGuestLocalStorage,
  getTopicMasteryStatus,
  useAuthSession,
  useHighlightedDefinitions,
  useOfflineNotes,
  useQuizAttempts,
  useReaderPreferences,
  useReadingProgress,
  useStudentSettings,
  useStudyTargets,
  useStudyTime,
  useSubjects,
  useTopics,
} from './hooks/useAcademicData';
import {
  useAppNotifications,
  usePushAlerts,
} from './hooks/useNotifications';
import type {
  AppNotification,
  HomeOverlayView,
  QuizCategoryType,
  Subject,
  TabId,
  Topic,
  Unit,
} from './types/academic';

export default function App() {
  const {
    session,
    user,
    profile,
    authLoading,
    updateFullName,
    updatePassword,
    signOut,
  } = useAuthSession();

  const [guestMode, setGuestMode] = useState(false);
  const [activeTab, setActiveTab] = useState<TabId>('home');
  const [homeOverlay, setHomeOverlay] = useState<HomeOverlayView>({
    type: 'none',
  });
  const [selectedSubject, setSelectedSubject] = useState<Subject | null>(null);
  const [selectedUnit, setSelectedUnit] = useState<Unit | null>(null);
  const [selectedTopic, setSelectedTopic] = useState<Topic | null>(null);
  const [unitTopicsList, setUnitTopicsList] = useState<Topic[]>([]);
  const [practiceReturnTarget, setPracticeReturnTarget] = useState<{
    subject?: Subject | null;
    unit?: Unit | null;
    fromExamHub?: boolean;
  } | null>(null);
  const [isExamActive, setIsExamActive] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    cleanupLegacyUnscopedStorage();
  }, []);

  const currentUserId = user?.id ?? null;

  const { subjects, loading, error, refetch } = useSubjects();
  const {
    continueLearning,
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
  } = useReadingProgress(currentUserId);

  const {
    attempts: quizAttempts,
    loading: quizAttemptsLoading,
    error: quizAttemptsError,
    refetch: refetchQuizAttempts,
    saveAttempt: saveQuizAttempt,
  } = useQuizAttempts(currentUserId);

  const {
    offlineNotes,
    saveOfflineNote,
    removeOfflineNote,
    getOfflineNote,
  } = useOfflineNotes(currentUserId);

  const { highlights, addHighlight, removeHighlight } =
    useHighlightedDefinitions(currentUserId);

  const { targets, addTarget, toggleTarget, removeTarget } =
    useStudyTargets(currentUserId);

  const { studyTime, recordStudySeconds } = useStudyTime(currentUserId);

  const {
    settings,
    resolvedDark,
    updateDisplayName,
    updateDailyGoal,
    updateTheme,
    updateReminderSettings,
  } = useStudentSettings(currentUserId);

  const { fontSize, setFontSize, readingMode, setReadingMode } =
    useReaderPreferences(currentUserId);
  const { topics: unitTopicsFallback } = useTopics(selectedUnit?.id ?? null);

  const pushAlerts = usePushAlerts(currentUserId);
  const appNotifications = useAppNotifications(currentUserId);
  const initialRouteHandledRef = useRef(false);

  const userRole = profile?.role?.toLowerCase() ?? 'student';
  const canAccessAdmin = Boolean(
    session && (userRole === 'admin' || userRole === 'reviewer')
  );

  useEffect(() => {
    if (activeTab === 'admin' && !canAccessAdmin) {
      setActiveTab('home');
    }
  }, [activeTab, canAccessAdmin]);

  const viewKey = selectedTopic
    ? `topic-${selectedTopic.id}`
    : selectedUnit
      ? `unit-${selectedUnit.id}`
      : selectedSubject
        ? `subject-${selectedSubject.id}`
        : homeOverlay.type !== 'none'
          ? `overlay-${homeOverlay.type}`
          : `tab-${activeTab}`;

  useEffect(() => {
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTop = 0;
    }
  }, [viewKey]);

  const handleSelectTab = (tab: TabId) => {
    setActiveTab(tab);
    setHomeOverlay({ type: 'none' });
    setSelectedSubject(null);
    setSelectedUnit(null);
    setSelectedTopic(null);
  };

  const [overlayReturnToQuestionBook, setOverlayReturnToQuestionBook] =
    useState(false);

  const handleOpenHomeOverlay = (
    type:
      | 'subjects'
      | 'question-book'
      | 'practice-tests'
      | 'practice'
      | 'quick-quiz'
      | 'math-solver'
      | 'python-lab'
      | 'saved'
  ) => {
    setActiveTab('home');
    setPracticeReturnTarget(null);
    setOverlayReturnToQuestionBook(false);
    if (type === 'practice-tests') {
      setHomeOverlay({ type: 'practice-tests' });
    } else {
      setHomeOverlay({ type });
    }
    setSelectedSubject(null);
    setSelectedUnit(null);
    setSelectedTopic(null);
  };

  const handleOpenMathSolverFromQB = (opts?: {
    query?: string;
    tab?: string;
  }) => {
    setActiveTab('home');
    setOverlayReturnToQuestionBook(true);
    setHomeOverlay({
      type: 'math-solver',
      initialQuery: opts?.query,
      initialTab: opts?.tab,
    });
  };

  const handleOpenPythonLabFromQB = (opts?: {
    code?: string;
    stdin?: string;
    title?: string;
  }) => {
    setActiveTab('home');
    setOverlayReturnToQuestionBook(true);
    setHomeOverlay({
      type: 'python-lab',
      initialCode: opts?.code,
      initialStdin: opts?.stdin,
      initialTitle: opts?.title,
    });
  };

  const handleBackFromToolOverlay = () => {
    if (overlayReturnToQuestionBook) {
      setOverlayReturnToQuestionBook(false);
      setHomeOverlay({ type: 'question-book' });
      return;
    }
    setHomeOverlay({ type: 'none' });
    setSelectedSubject(null);
    setSelectedUnit(null);
    setSelectedTopic(null);
    setActiveTab('home');
  };

  const handleOpenPracticeTests = (opts?: {
    subjectId?: string;
    unitId?: string;
    initialMode?: QuizCategoryType;
    returnSubject?: Subject | null;
    returnUnit?: Unit | null;
    fromExamHub?: boolean;
  }) => {
    setActiveTab('home');
    setPracticeReturnTarget({
      subject: opts?.returnSubject ?? null,
      unit: opts?.returnUnit ?? null,
      fromExamHub: Boolean(opts?.fromExamHub),
    });
    setHomeOverlay({
      type: 'practice-tests',
      subjectId: opts?.subjectId,
      unitId: opts?.unitId,
      initialMode: opts?.initialMode,
    });
    setSelectedSubject(null);
    setSelectedUnit(null);
    setSelectedTopic(null);
  };

  const handleBackFromPracticeTests = () => {
    const ret = practiceReturnTarget;
    setPracticeReturnTarget(null);
    if (ret?.subject) {
      setHomeOverlay({ type: 'none' });
      setSelectedSubject(ret.subject);
      setSelectedUnit(ret.unit ?? null);
      setSelectedTopic(null);
      return;
    }
    if (ret?.fromExamHub) {
      setHomeOverlay({ type: 'practice' });
      return;
    }
    setHomeOverlay({ type: 'none' });
    setActiveTab('home');
  };

  const handleOpenSubject = (subject: Subject) => {
    setSelectedSubject(subject);
    setSelectedUnit(null);
    setSelectedTopic(null);
  };

  const handleOpenUnit = (subject: Subject, unit: Unit) => {
    setSelectedSubject(subject);
    setSelectedUnit(unit);
    setSelectedTopic(null);
    recordUnitVisit(subject, unit);
  };

  const handleStartRevision = (subject: Subject, unit?: Unit) => {
    if (unit) {
      handleOpenUnit(subject, unit);
    } else {
      handleOpenSubject(subject);
    }
  };

  const handleOpenTopic = (
    subject: Subject,
    unit: Unit,
    topic: Topic,
    allTopics: Topic[]
  ) => {
    setSelectedSubject(subject);
    setSelectedUnit(unit);
    setSelectedTopic(topic);
    setUnitTopicsList(allTopics);
    recordTopicVisit(subject, unit, topic);
  };

  const handleResumeStudy = () => {
    if (continueLearning) {
      if (continueLearning.topic) {
        handleOpenTopic(
          continueLearning.subject,
          continueLearning.unit,
          continueLearning.topic,
          []
        );
      } else {
        setSelectedSubject(continueLearning.subject);
        setSelectedUnit(continueLearning.unit);
        setSelectedTopic(null);
      }
      return;
    }
    handleOpenHomeOverlay('subjects');
  };

  const handleOpenPythonLab = () => {
    handleOpenHomeOverlay('python-lab');
  };

  const handleBackFromTopic = () => {
    setSelectedTopic(null);
  };

  const handleBackFromUnit = () => {
    setSelectedUnit(null);
    setSelectedTopic(null);
  };

  const handleBackFromSubject = () => {
    setSelectedSubject(null);
    setSelectedUnit(null);
    setSelectedTopic(null);
  };

  const handleBackToHome = () => {
    setOverlayReturnToQuestionBook(false);
    setHomeOverlay({ type: 'none' });
    setSelectedSubject(null);
    setSelectedUnit(null);
    setSelectedTopic(null);
    setActiveTab('home');
  };

  const navigateFromTargetRoute = useCallback(
    (targetRoute?: string | null, fallbackSubjectCode?: string | null) => {
      const raw = (targetRoute ?? '/').trim();
      let url: URL;
      try {
        url = new URL(raw, window.location.origin);
      } catch {
        url = new URL('/', window.location.origin);
      }

      const overlayParam = url.searchParams.get('overlay');
      const subjectParam =
        url.searchParams.get('subject') || fallbackSubjectCode || null;

      if (
        overlayParam === 'question-book' ||
        overlayParam === 'quick-quiz' ||
        overlayParam === 'practice' ||
        overlayParam === 'practice-tests' ||
        overlayParam === 'math-solver' ||
        overlayParam === 'python-lab' ||
        overlayParam === 'subjects' ||
        overlayParam === 'saved'
      ) {
        setActiveTab('home');
        setSelectedSubject(null);
        setSelectedUnit(null);
        setSelectedTopic(null);
        if (overlayParam === 'quick-quiz' && subjectParam) {
          setHomeOverlay({
            type: 'quick-quiz',
            initialSubjectCode: subjectParam,
          });
        } else {
          setHomeOverlay({ type: overlayParam } as HomeOverlayView);
        }
        return;
      }

      if (subjectParam && subjects.length > 0) {
        const normalized = subjectParam.replace(/[^a-zA-Z0-9]/g, '').toLowerCase();
        const matched = subjects.find(
          (s) =>
            s.code.replace(/[^a-zA-Z0-9]/g, '').toLowerCase() === normalized ||
            s.id === subjectParam
        );
        if (matched) {
          setActiveTab('home');
          setHomeOverlay({ type: 'none' });
          setSelectedSubject(matched);
          setSelectedUnit(null);
          setSelectedTopic(null);
          return;
        }
      }

      setActiveTab('home');
      setHomeOverlay({ type: 'none' });
      setSelectedSubject(null);
      setSelectedUnit(null);
      setSelectedTopic(null);
    },
    [subjects]
  );

  useEffect(() => {
    if (initialRouteHandledRef.current) return;
    const search = window.location.search;
    if (!search || (!search.includes('subject=') && !search.includes('overlay='))) {
      initialRouteHandledRef.current = true;
      return;
    }
    if (subjects.length === 0) return;
    initialRouteHandledRef.current = true;
    navigateFromTargetRoute(`${window.location.pathname}${search}`);
    window.history.replaceState({}, '', window.location.pathname);
  }, [subjects, navigateFromTargetRoute]);

  useEffect(() => {
    if (!('serviceWorker' in navigator)) return;
    const handleMessage = (event: MessageEvent) => {
      if (event.data?.type === 'PUSH_NAVIGATE' && typeof event.data.url === 'string') {
        navigateFromTargetRoute(event.data.url);
      }
    };
    navigator.serviceWorker.addEventListener('message', handleMessage);
    return () => {
      navigator.serviceWorker.removeEventListener('message', handleMessage);
    };
  }, [navigateFromTargetRoute]);

  const handleSignOut = async () => {
    await signOut();
    clearGuestLocalStorage();
    setGuestMode(false);
    handleBackToHome();
  };

  const handleEnterGuestMode = () => {
    clearGuestLocalStorage();
    setGuestMode(true);
  };

  if (authLoading) {
    return (
      <div className="h-[100dvh] w-full flex flex-col items-center justify-center bg-[#F6F8FC] dark:bg-[#0B1220] gap-3 select-none">
        <div className="h-14 w-14 rounded-2xl bg-[#0F2747] dark:bg-[#19365F] dark:border dark:border-[#293950] text-white dark:text-[#F1F5F9] flex items-center justify-center shadow-md animate-pulse">
          <GraduationCap size={28} />
        </div>
        <p className="font-display text-sm font-semibold text-[#0F2747] dark:text-[#F1F5F9]">
          BCA Smart Learning
        </p>
      </div>
    );
  }

  if (!session && !guestMode) {
    return <AuthScreen onContinueAsGuest={handleEnterGuestMode} />;
  }

  const effectiveTopicsList =
    unitTopicsList.length > 0 ? unitTopicsList : unitTopicsFallback;

  const currentTopicIndex =
    selectedTopic && effectiveTopicsList.length > 0
      ? effectiveTopicsList.findIndex((t) => t.id === selectedTopic.id)
      : -1;

  const prevTopic =
    currentTopicIndex > 0 ? effectiveTopicsList[currentTopicIndex - 1] : null;

  const nextTopic =
    currentTopicIndex >= 0 && currentTopicIndex < effectiveTopicsList.length - 1
      ? effectiveTopicsList[currentTopicIndex + 1]
      : null;

  const isDistractionFree = Boolean(
    (selectedSubject && selectedUnit && selectedTopic && readingMode) ||
      isExamActive
  );

  const renderContent = () => {
    if (selectedSubject && selectedUnit && selectedTopic) {
      const topicStatus = getTopicMasteryStatus({
        topicId: selectedTopic.id,
        unitId: selectedUnit.id,
        subjectId: selectedSubject.id,
        completedTopicIds,
        openedTopicIds,
        quizAttempts,
      });

      return (
        <TopicReaderScreen
          subject={selectedSubject}
          unit={selectedUnit}
          topic={selectedTopic}
          prevTopic={prevTopic}
          nextTopic={nextTopic}
          isCompleted={completedTopicIds.includes(selectedTopic.id)}
          topicStatus={topicStatus}
          isBookmarked={bookmarkedTopicIds.includes(selectedTopic.id)}
          offlineNote={getOfflineNote(selectedTopic.id)}
          highlightedTexts={highlights
            .filter((h) => h.topicId === selectedTopic.id)
            .map((h) => h.text)}
          fontSize={fontSize}
          readingMode={readingMode}
          onChangeFontSize={setFontSize}
          onToggleReadingMode={() => setReadingMode((prev) => !prev)}
          onBack={handleBackFromTopic}
          onToggleBookmark={() => toggleBookmark(selectedTopic.id)}
          onSaveOfflineNote={(bodyMarkdown) =>
            saveOfflineNote({
              topicId: selectedTopic.id,
              subject: selectedSubject,
              unit: selectedUnit,
              topic: selectedTopic,
              bodyMarkdown,
            })
          }
          onRemoveOfflineNote={() => removeOfflineNote(selectedTopic.id)}
          onAddHighlight={(text) =>
            addHighlight({
              topicId: selectedTopic.id,
              subject: selectedSubject,
              unit: selectedUnit,
              topic: selectedTopic,
              text,
            })
          }
          onRecordStudySeconds={(seconds) =>
            recordStudySeconds(selectedSubject.id, seconds)
          }
          onMarkCompleted={() =>
            markTopicCompleted(selectedSubject, selectedUnit, selectedTopic)
          }
          onOpenPrevTopic={(topic) =>
            handleOpenTopic(
              selectedSubject,
              selectedUnit,
              topic,
              effectiveTopicsList
            )
          }
          onOpenNextTopic={(topic) =>
            handleOpenTopic(
              selectedSubject,
              selectedUnit,
              topic,
              effectiveTopicsList
            )
          }
        />
      );
    }

    if (selectedSubject && selectedUnit) {
      return (
        <UnitReaderScreen
          subject={selectedSubject}
          unit={selectedUnit}
          completedTopicIds={completedTopicIds}
          openedTopicIds={openedTopicIds}
          quizAttempts={quizAttempts}
          onBack={handleBackFromUnit}
          onSelectTopic={(topic, allTopics) =>
            handleOpenTopic(selectedSubject, selectedUnit, topic, allTopics)
          }
          onOpenPracticeTests={() =>
            handleOpenPracticeTests({
              subjectId: selectedSubject.id,
              unitId: selectedUnit.id,
              initialMode: 'unit_mcq',
              returnSubject: selectedSubject,
              returnUnit: selectedUnit,
            })
          }
        />
      );
    }

    if (selectedSubject) {
      return (
        <SubjectDetailScreen
          subject={selectedSubject}
          completedUnitIds={completedUnitIds}
          onBack={handleBackFromSubject}
          onSelectUnit={(unit) => handleOpenUnit(selectedSubject, unit)}
          onOpenPracticeTests={() =>
            handleOpenPracticeTests({
              subjectId: selectedSubject.id,
              initialMode: 'unit_mcq',
              returnSubject: selectedSubject,
            })
          }
          onOpenMathSolver={() => handleOpenHomeOverlay('math-solver')}
          onOpenPythonLab={handleOpenPythonLab}
        />
      );
    }

    if (activeTab === 'home' && homeOverlay.type !== 'none') {
      switch (homeOverlay.type) {
        case 'subjects':
          return (
            <SubjectsScreen
              subjects={subjects}
              loading={loading}
              error={error}
              onRetry={refetch}
              onBack={handleBackToHome}
              onSelectSubject={handleOpenSubject}
            />
          );
        case 'question-book':
          return (
            <QuestionBookScreen
              subjects={subjects}
              onBack={handleBackToHome}
              onOpenMathSolver={handleOpenMathSolverFromQB}
              onOpenPythonLab={handleOpenPythonLabFromQB}
            />
          );
        case 'practice-tests':
          return (
            <PracticeTestsScreen
              subjects={subjects}
              initialSubjectId={homeOverlay.subjectId}
              initialUnitId={homeOverlay.unitId}
              initialMode={homeOverlay.initialMode}
              isGuest={!session && guestMode}
              onSaveAttempt={saveQuizAttempt}
              onRecordStudySeconds={recordStudySeconds}
              onExamActiveChange={setIsExamActive}
              onBack={handleBackFromPracticeTests}
            />
          );
        case 'practice':
          return (
            <ExamHubScreen
              subjects={subjects}
              isGuest={!session && guestMode}
              attempts={quizAttempts}
              attemptsLoading={quizAttemptsLoading}
              attemptsError={quizAttemptsError}
              onRefetchAttempts={refetchQuizAttempts}
              onSaveAttempt={saveQuizAttempt}
              onBack={handleBackToHome}
              onOpenPracticeTests={() =>
                handleOpenPracticeTests({ fromExamHub: true })
              }
              onExamActiveChange={setIsExamActive}
              onRecordStudySeconds={recordStudySeconds}
            />
          );
        case 'quick-quiz':
          return (
            <QuickQuizScreen
              initialSubjectCode={homeOverlay.initialSubjectCode}
              subjects={subjects}
              onSaveAttempt={saveQuizAttempt}
              onRecordStudySeconds={recordStudySeconds}
              onBack={handleBackToHome}
              onOpenExamHub={() => handleOpenHomeOverlay('practice')}
            />
          );
        case 'math-solver':
          return (
            <MathSolverScreen
              onBack={handleBackFromToolOverlay}
              initialQuery={homeOverlay.initialQuery}
              initialTab={homeOverlay.initialTab}
            />
          );
        case 'python-lab':
          return (
            <PythonLabScreen
              onBack={handleBackFromToolOverlay}
              initialCode={homeOverlay.initialCode}
              initialStdin={homeOverlay.initialStdin}
              initialTitle={homeOverlay.initialTitle}
            />
          );
        case 'saved':
          return (
            <SavedHubScreen
              userId={user?.id ?? null}
              subjects={subjects}
              bookmarkedTopicIds={bookmarkedTopicIds}
              offlineNotes={offlineNotes}
              highlights={highlights}
              quizAttempts={quizAttempts}
              onBack={handleBackToHome}
              onOpenTopic={(subject, unit, topic) =>
                handleOpenTopic(subject, unit, topic, [])
              }
              onOpenUnit={handleOpenUnit}
              onRemoveBookmark={toggleBookmark}
              onRemoveOfflineNote={removeOfflineNote}
              onRemoveHighlight={removeHighlight}
            />
          );
      }
    }

    switch (activeTab) {
      case 'home':
        return (
          <HomeScreen
            subjects={subjects}
            loading={loading}
            error={error}
            onRetry={refetch}
            continueLearning={continueLearning}
            dailyGoal={settings.dailyGoal}
            completedTodayCount={completedTodayCount}
            savedHubCount={
              bookmarkedTopicIds.length +
              offlineNotes.length +
              highlights.length
            }
            targets={targets}
            onSelectSubject={handleOpenSubject}
            onResumeStudy={handleResumeStudy}
            onOpenQuestionBook={() => handleOpenHomeOverlay('question-book')}
            onOpenPractice={() => handleOpenHomeOverlay('quick-quiz')}
            onOpenMathSolver={() => handleOpenHomeOverlay('math-solver')}
            onOpenPythonLab={handleOpenPythonLab}
            onOpenSavedHub={() => handleOpenHomeOverlay('saved')}
            onOpenSearch={() => setSearchOpen(true)}
            onAddTarget={addTarget}
            onToggleTarget={toggleTarget}
            onRemoveTarget={removeTarget}
            pushSupported={pushAlerts.supported}
            pushSubscribed={pushAlerts.subscribed}
            pushBusy={pushAlerts.busy}
            pushFeedback={pushAlerts.feedback}
            onClearPushFeedback={pushAlerts.clearFeedback}
            onTogglePhoneAlerts={() => {
              void pushAlerts.togglePhoneAlerts();
            }}
            notifications={appNotifications.notifications}
            notificationsLoading={appNotifications.loading}
            notificationsError={appNotifications.error}
            readNotificationIds={Array.from(appNotifications.readIds)}
            unreadNotificationsCount={appNotifications.unreadCount}
            onRefreshNotifications={() => {
              void appNotifications.refetch();
            }}
            onMarkNotificationRead={appNotifications.markAsRead}
            onMarkAllNotificationsRead={appNotifications.markAllAsRead}
            onNavigateFromNotification={(item: AppNotification) =>
              navigateFromTargetRoute(item.target_route, item.subject_code)
            }
          />
        );
      case 'progress':
        return (
          <ProgressScreen
            subjects={subjects}
            attempts={quizAttempts}
            attemptsLoading={quizAttemptsLoading}
            completedTopicIds={completedTopicIds}
            completionDatesByTopic={completionDatesByTopic}
            completedUnitIds={completedUnitIds}
            dailyGoal={settings.dailyGoal}
            studyTime={studyTime}
            onSelectSubject={handleOpenSubject}
            onStartRevision={handleStartRevision}
            onOpenPractice={() => handleOpenHomeOverlay('quick-quiz')}
          />
        );
      case 'admin':
        if (!canAccessAdmin) {
          return null;
        }
        return (
          <AdminScreen
            subjects={subjects}
            userRole={profile?.role ?? 'admin'}
            userId={user?.id ?? null}
            onRefreshSubjects={refetch}
          />
        );
      case 'profile':
        return (
          <ProfileScreen
            settings={settings}
            resolvedDark={resolvedDark}
            fontSize={fontSize}
            readingMode={readingMode}
            subjects={subjects}
            userEmail={user?.email ?? null}
            profile={profile}
            isGuest={!session && guestMode}
            completedTopicsCount={completedTopicIds.length}
            completedUnitsCount={completedUnitIds.length}
            quizAttemptsCount={quizAttempts.length}
            totalStudySeconds={Object.values(studyTime.secondsBySubject).reduce(
              (sum, s) => sum + s,
              0
            )}
            bookmarkedTopicIds={bookmarkedTopicIds}
            offlineCount={offlineNotes.length}
            highlightsCount={highlights.length}
            exportData={{
              completedTopicIds,
              openedTopicIds,
              completedUnitIds,
              completionDatesByTopic,
              continueLearning,
              bookmarkedTopicIds,
              offlineNotes,
              highlights,
              studyTargets: targets,
              studyTime,
              quizAttempts,
            }}
            onUpdateDisplayName={updateDisplayName}
            onUpdateAccountFullName={updateFullName}
            onUpdatePassword={updatePassword}
            onUpdateDailyGoal={updateDailyGoal}
            onUpdateTheme={updateTheme}
            onChangeFontSize={setFontSize}
            onChangeReadingMode={setReadingMode}
            onUpdateReminderSettings={updateReminderSettings}
            onOpenBookmarkedTopic={(subject, unit, topic) =>
              handleOpenTopic(subject, unit, topic, [])
            }
            onOpenSavedHub={() => handleOpenHomeOverlay('saved')}
            onResetProgress={resetProgress}
            onSignOut={handleSignOut}
            onRequestSignIn={() => setGuestMode(false)}
            pushSupported={pushAlerts.supported}
            pushPermission={pushAlerts.permission}
            pushSubscribed={pushAlerts.subscribed}
            pushBusy={pushAlerts.busy}
            pushFeedback={pushAlerts.feedback}
            onTogglePhoneAlerts={() => {
              void pushAlerts.togglePhoneAlerts();
            }}
          />
        );
    }
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="h-[100dvh] w-full flex flex-col overflow-hidden bg-[#F6F8FC] dark:bg-[#0B1220] text-[#0F172A] dark:text-[#F1F5F9]">
        <main
          ref={scrollContainerRef}
          className="flex-1 overflow-y-auto overscroll-y-contain no-scrollbar"
        >
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={viewKey}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{
                duration: 0.16,
                ease: [0.16, 1, 0.3, 1],
              }}
              className="min-h-full"
            >
              {renderContent()}
            </motion.div>
          </AnimatePresence>
        </main>

        {!isDistractionFree && (
          <BottomNav
            activeTab={activeTab}
            showAdmin={canAccessAdmin}
            onSelectTab={handleSelectTab}
          />
        )}

        <OfflineIndicator />

        <GlobalSearchModal
          open={searchOpen}
          subjects={subjects}
          offlineNotes={offlineNotes}
          onClose={() => setSearchOpen(false)}
          onSelectSubject={handleOpenSubject}
          onSelectUnit={handleOpenUnit}
          onSelectTopic={(subject, unit, topic) =>
            handleOpenTopic(subject, unit, topic, [])
          }
        />
      </div>
    </MotionConfig>
  );
}
