import {
  ArrowLeft,
  Award,
  CheckCircle2,
  ChevronRight,
  ClipboardCheck,
} from 'lucide-react';
import {
  getTopicMasteryStatus,
  useStudyFiles,
  useTopics,
} from '../hooks/useAcademicData';
import { getSubjectVisual } from '../lib/subjectVisuals';
import type { QuizAttempt, Subject, Topic, Unit } from '../types/academic';
import {
  EmptyStateCard,
  LoadingListSkeleton,
  SupabaseErrorCard,
} from './StatusViews';
import { StudyMaterialsSection } from './StudyMaterialsSection';
import { TopicStatusBadge } from './TopicStatusBadge';

interface UnitReaderScreenProps {
  subject: Subject;
  unit: Unit;
  completedTopicIds: string[];
  openedTopicIds: string[];
  quizAttempts: QuizAttempt[];
  onBack: () => void;
  onSelectTopic: (topic: Topic, allTopics: Topic[]) => void;
  onOpenPracticeTests?: () => void;
}

export function UnitReaderScreen({
  subject,
  unit,
  completedTopicIds,
  openedTopicIds,
  quizAttempts,
  onBack,
  onSelectTopic,
  onOpenPracticeTests,
}: UnitReaderScreenProps) {
  const { topics, loading, error, refetch } = useTopics(unit.id);
  const {
    files: studyFiles,
    loading: filesLoading,
    error: filesError,
  } = useStudyFiles(subject.id, unit.id);
  const visual = getSubjectVisual(subject);

  return (
    <div className="min-h-full bg-[#F6F8FC] dark:bg-[#0B1220] select-none">
      {/* Sticky Top Header */}
      <header className="sticky top-0 z-10 bg-[#F6F8FC]/90 dark:bg-[#0B1220]/90 backdrop-blur-md">
        <div className="max-w-xl mx-auto px-4 h-14 flex items-center gap-2.5">
          <button
            type="button"
            onClick={onBack}
            aria-label="Back to units"
            className="min-h-[44px] min-w-[44px] -ml-2 rounded-xl flex items-center justify-center text-[#0F2747] dark:text-[#F1F5F9] hover:bg-white/80 dark:hover:bg-[#17243A] active:scale-95 transition-all shrink-0"
          >
            <ArrowLeft size={21} strokeWidth={2.2} />
          </button>

          <h1 className="font-display text-lg font-bold text-[#0F2747] dark:text-[#F1F5F9] truncate">
            Unit {unit.unit_number}
          </h1>
        </div>
      </header>

      <div className="max-w-xl mx-auto px-4 pt-1 pb-8 space-y-4">
        {/* Clean Unit Summary Card */}
        <section className="bg-white dark:bg-[#17243A] rounded-2xl p-4 shadow-sm border border-slate-100 dark:border-[#293950] space-y-1.5">
          <span
            className={`inline-block rounded-full px-2.5 py-0.5 font-mono-code text-[11px] font-semibold ${visual.codePill}`}
          >
            {subject.code}
          </span>
          <h2 className="text-base font-bold text-slate-900 dark:text-[#F1F5F9] leading-snug">
            {unit.title}
          </h2>
        </section>

        {onOpenPracticeTests && (
          <button
            type="button"
            onClick={onOpenPracticeTests}
            className="w-full min-h-[54px] rounded-2xl px-4 py-3 bg-white dark:bg-[#17243A] border border-emerald-200/80 dark:border-[#293950] shadow-sm flex items-center justify-between gap-3 active:scale-[0.98] transition-all"
          >
            <div className="flex items-center gap-3 min-w-0 text-left">
              <span className="h-10 w-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-300 flex items-center justify-center shrink-0">
                <ClipboardCheck size={19} />
              </span>
              <div className="min-w-0">
                <p className="text-sm font-bold text-slate-900 dark:text-[#F1F5F9] truncate">
                  Practice &amp; Tests
                </p>
                <p className="text-xs text-slate-500 dark:text-[#A7B4C7] truncate">
                  Unit MCQ Quiz, Test Paper &amp; Mock Test
                </p>
              </div>
            </div>
            <ChevronRight
              size={18}
              className="text-slate-400 dark:text-[#A7B4C7] shrink-0"
            />
          </button>
        )}

        {/* Topics Ordered by order_index */}
        {loading ? (
          <LoadingListSkeleton count={3} />
        ) : error ? (
          <SupabaseErrorCard
            error={error}
            onRetry={refetch}
            contextLabel="unit topics"
          />
        ) : topics.length === 0 ? (
          <EmptyStateCard
            title="Notes coming soon"
            description={`Topics for Unit ${unit.unit_number} (${unit.title}) are being prepared.`}
            actionLabel="Back to Units"
            onAction={onBack}
          />
        ) : (
          <div className="space-y-3">
            {topics.map((topic) => {
              const status = getTopicMasteryStatus({
                topicId: topic.id,
                unitId: unit.id,
                subjectId: subject.id,
                completedTopicIds,
                openedTopicIds,
                quizAttempts,
              });
              const isMastered = status === 'mastered';
              const isStudied = status === 'studied';

              return (
                <button
                  key={topic.id}
                  type="button"
                  onClick={() => onSelectTopic(topic, topics)}
                  className="w-full text-left bg-white dark:bg-[#17243A] rounded-2xl p-4 shadow-sm border border-slate-100 dark:border-[#293950] active:scale-[0.98] transition-all duration-150 flex items-center justify-between gap-3.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F2747] dark:focus-visible:ring-[#73A8FF]"
                >
                  <div className="flex items-center gap-3.5 min-w-0 flex-1">
                    <span
                      className={`h-11 w-11 rounded-xl font-mono-code text-sm font-bold flex items-center justify-center shrink-0 tabular-nums ${
                        isMastered
                          ? 'bg-amber-500 text-white'
                          : isStudied
                            ? 'bg-emerald-600 text-white'
                            : visual.listIconBox
                      }`}
                    >
                      {isMastered ? (
                        <Award size={19} />
                      ) : isStudied ? (
                        <CheckCircle2 size={19} />
                      ) : (
                        String(topic.order_index).padStart(2, '0')
                      )}
                    </span>

                    <div className="min-w-0 flex-1 space-y-1.5">
                      <h3 className="text-[15px] font-semibold text-slate-900 dark:text-[#F1F5F9] leading-snug">
                        {topic.title}
                      </h3>
                      <div>
                        <TopicStatusBadge status={status} compact />
                      </div>
                    </div>
                  </div>

                  <ChevronRight
                    size={18}
                    className="text-slate-400 dark:text-[#A7B4C7] shrink-0"
                  />
                </button>
              );
            })}
          </div>
        )}

        {/* Unit-Specific Downloadable Materials */}
        <StudyMaterialsSection
          title="Unit Study Materials"
          files={studyFiles}
          loading={filesLoading}
          error={filesError}
        />
      </div>
    </div>
  );
}
