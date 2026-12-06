import { ArrowLeft, ChevronRight } from 'lucide-react';
import {
  getSubjectVisual,
  sortSubjectsLogically,
} from '../lib/subjectVisuals';
import type { Subject, SupabaseQueryError } from '../types/academic';
import {
  EmptyStateCard,
  LoadingListSkeleton,
  SupabaseErrorCard,
} from './StatusViews';

interface SubjectsScreenProps {
  subjects: Subject[];
  loading: boolean;
  error: SupabaseQueryError | null;
  onRetry: () => void;
  onBack: () => void;
  onSelectSubject: (subject: Subject) => void;
}

export function SubjectsScreen({
  subjects,
  loading,
  error,
  onRetry,
  onBack,
  onSelectSubject,
}: SubjectsScreenProps) {
  const orderedSubjects = sortSubjectsLogically(subjects);

  return (
    <div className="min-h-full bg-[#F6F8FC] dark:bg-[#0B1220] select-none">
      {/* Sticky Top Header with Back Button */}
      <header className="sticky top-0 z-10 bg-[#F6F8FC]/90 dark:bg-[#0B1220]/90 backdrop-blur-md">
        <div className="max-w-xl mx-auto px-4 h-14 flex items-center gap-2.5">
          <button
            type="button"
            onClick={onBack}
            aria-label="Back to Home"
            className="min-h-[44px] min-w-[44px] -ml-2 rounded-xl flex items-center justify-center text-[#0F2747] dark:text-[#F1F5F9] hover:bg-white/80 dark:hover:bg-[#17243A] active:scale-95 transition-all shrink-0"
          >
            <ArrowLeft size={21} strokeWidth={2.2} />
          </button>

          <h1 className="font-display text-lg font-bold text-[#0F2747] dark:text-[#F1F5F9] tracking-tight">
            Subjects
          </h1>
        </div>
      </header>

      <div className="max-w-xl mx-auto px-4 pt-1 pb-8 space-y-4">
        {loading ? (
          <LoadingListSkeleton count={4} />
        ) : error ? (
          <SupabaseErrorCard
            error={error}
            onRetry={onRetry}
            contextLabel="subjects"
          />
        ) : orderedSubjects.length === 0 ? (
          <EmptyStateCard
            title="No subjects found"
            description="Subjects will appear here once added to Supabase."
            actionLabel="Refresh"
            onAction={onRetry}
          />
        ) : (
          <div className="space-y-3">
            {orderedSubjects.map((subject) => {
              const visual = getSubjectVisual(subject);
              const Icon = visual.icon;

              return (
                <button
                  key={subject.id}
                  type="button"
                  onClick={() => onSelectSubject(subject)}
                  className="w-full text-left bg-white dark:bg-[#17243A] rounded-2xl p-4 shadow-sm border border-slate-100 dark:border-[#293950] active:scale-[0.98] transition-all duration-150 flex items-center gap-3.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F2747] dark:focus-visible:ring-[#73A8FF]"
                >
                  {/* Left: 48x48 color-coded icon box */}
                  <div
                    className={`h-12 w-12 rounded-xl flex items-center justify-center shrink-0 ${visual.listIconBox}`}
                  >
                    <Icon size={22} strokeWidth={2.1} />
                  </div>

                  {/* Middle: Bold subject title + single course code pill */}
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <h2 className="text-[15px] font-bold text-slate-900 dark:text-[#F1F5F9] leading-snug">
                      {subject.title}
                    </h2>
                    <span
                      className={`inline-block rounded-full px-2.5 py-0.5 font-mono-code text-[11px] font-semibold ${visual.codePill}`}
                    >
                      {subject.code}
                    </span>
                  </div>

                  {/* Right: Circular chevron button */}
                  <span
                    aria-hidden="true"
                    className="h-9 w-9 rounded-full bg-slate-50 dark:bg-[#111C2E] text-slate-400 dark:text-[#A7B4C7] flex items-center justify-center shrink-0"
                  >
                    <ChevronRight size={18} />
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
