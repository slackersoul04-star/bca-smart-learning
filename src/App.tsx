/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { GraduationCap } from 'lucide-react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { AdminScreen } from './components/AdminScreen';
import { AiTutorScreen } from './components/AiTutorScreen';
import { AuthScreen } from './components/AuthScreen';
import { BottomNav } from './components/BottomNav';
import { ExamHubScreen } from './components/ExamHubScreen';
import { GlobalSearchModal } from './components/GlobalSearchModal';
import { HomeScreen } from './components/HomeScreen';
import { ProfileScreen } from './components/ProfileScreen';
import { ProgressScreen } from './components/ProgressScreen';
import { PythonLabScreen } from './components/PythonLabScreen';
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
import type {
  HomeOverlayView,
  Subject,
  TabId,
  Topic,
  TutorLaunchContext,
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

  const handleOpenHomeOverlay = (
    type: 'subjects' | 'practice' | 'tutor' | 'python-lab' | 'saved',
    context?: TutorLaunchContext
  ) => {
    setActiveTab('home');
    if (type === 'tutor') {
      setHomeOverlay({ type: 'tutor', context });
    } else {
      setHomeOverlay({ type });
    }
    setSelectedSubject(null);
    setSelectedUnit(null);
    setSelectedTopic(null);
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
    setHomeOverlay({ type: 'none' });
    setSelectedSubject(null);
    setSelectedUnit(null);
    setSelectedTopic(null);
    setActiveTab('home');
  };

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
          onAskAi={(selectedSnippet) =>
            handleOpenHomeOverlay('tutor', {
              mode: 'tutor',
              subjectId: selectedSubject.id,
              unitId: selectedUnit.id,
              topicId: selectedTopic.id,
              initialPrompt: selectedSnippet,
            })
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
          onOpenMathSolver={() =>
            handleOpenHomeOverlay('tutor', {
              mode: 'math',
              subjectId: selectedSubject.id,
            })
          }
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
              onExamActiveChange={setIsExamActive}
              onRecordStudySeconds={recordStudySeconds}
            />
          );
        case 'tutor':
          return (
            <AiTutorScreen
              subjects={subjects}
              initialContext={homeOverlay.context}
              onBack={handleBackToHome}
            />
          );
        case 'python-lab':
          return <PythonLabScreen onBack={handleBackToHome} />;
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
            onOpenSubjects={() => handleOpenHomeOverlay('subjects')}
            onOpenPractice={() => handleOpenHomeOverlay('practice')}
            onOpenTutor={() => handleOpenHomeOverlay('tutor')}
            onOpenPythonLab={handleOpenPythonLab}
            onOpenSavedHub={() => handleOpenHomeOverlay('saved')}
            onOpenSearch={() => setSearchOpen(true)}
            onAddTarget={addTarget}
            onToggleTarget={toggleTarget}
            onRemoveTarget={removeTarget}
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
            onOpenPractice={() => handleOpenHomeOverlay('practice')}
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
