import {
  ArrowLeft,
  Calculator,
  CheckCircle2,
  ChevronRight,
  ClipboardCheck,
  Terminal,
} from 'lucide-react';
import { useStudyFiles, useUnits } from '../hooks/useAcademicData';
import { getSubjectVisual } from '../lib/subjectVisuals';
import type { Subject, Unit } from '../types/academic';
import {
  EmptyStateCard,
  LoadingListSkeleton,
  SupabaseErrorCard,
} from './StatusViews';
import { StudyMaterialsSection } from './StudyMaterialsSection';

interface SubjectDetailScreenProps {
  subject: Subject;
  completedUnitIds: string[];
  onBack: () => void;
  onSelectUnit: (unit: Unit) => void;
  onOpenMathSolver?: () => void;
  onOpenPythonLab?: () => void;
  onOpenPracticeTests?: () => void;
}

export function SubjectDetailScreen({
  subject,
  completedUnitIds,
  onBack,
  onSelectUnit,
  onOpenMathSolver,
  onOpenPythonLab,
  onOpenPracticeTests,
}: SubjectDetailScreenProps) {
  const { units, loading, error, refetch } = useUnits(subject.id);
  const {
    files: studyFiles,
    loading: filesLoading,
    error: filesError,
  } = useStudyFiles(subject.id);
  const visual = getSubjectVisual(subject);
  const Icon = visual.icon;

  const totalUnits = units.length;
  const completedCount = units.filter((u) =>
    completedUnitIds.includes(u.id)
  ).length;
  const progressPercent =
    totalUnits > 0 ? Math.round((completedCount / totalUnits) * 100) : 0;

  return (
    <div className="min-h-full bg-[#F6F8FC] dark:bg-[#0B1220] select-none">
      {/* Sticky Top Header */}
      <header className="sticky top-0 z-10 bg-[#F6F8FC]/90 dark:bg-[#0B1220]/90 backdrop-blur-md">
        <div className="max-w-xl mx-auto px-4 h-14 flex items-center gap-2.5">
          <button
            type="button"
            onClick={onBack}
            aria-label="Back"
            className="min-h-[44px] min-w-[44px] -ml-2 rounded-xl flex items-center justify-center text-[#0F2747] dark:text-[#F1F5F9] hover:bg-white/80 dark:hover:bg-[#17243A] active:scale-95 transition-all shrink-0"
          >
            <ArrowLeft size={21} strokeWidth={2.2} />
          </button>

          <h1 className="font-display text-lg font-bold text-[#0F2747] dark:text-[#F1F5F9] truncate">
            {visual.shortName} Units
          </h1>
        </div>
      </header>

      <div className="max-w-xl mx-auto px-4 pt-1 pb-8 space-y-4">
        {/* Color-Matched Header Card with Progress Bar */}
        <section
          className={`rounded-3xl p-5 text-white bg-gradient-to-br shadow-sm space-y-4 ${visual.headerGradient}`}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 space-y-1.5">
              <span
                className={`inline-block rounded-full px-2.5 py-0.5 font-mono-code text-[11px] font-semibold ${visual.headerBadge}`}
              >
                {subject.code}
              </span>
              <h2 className="text-lg font-bold leading-snug text-balance">
                {subject.title}
              </h2>
            </div>

            <div className="h-11 w-11 rounded-2xl bg-white/18 flex items-center justify-center shrink-0">
              <Icon size={22} />
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs font-medium text-white/90 tabular-nums">
              <span>
                {loading
                  ? 'Loading progress...'
                  : `${completedCount} of ${totalUnits} ${totalUnits === 1 ? 'Unit' : 'Units'} Completed`}
              </span>
              {!loading && totalUnits > 0 && <span>{progressPercent}%</span>}
            </div>
            <div className="h-2 w-full rounded-full bg-white/25 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-300 ${visual.progressFill}`}
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>
        </section>

        {subject.code.toUpperCase() === 'BCAM112' && onOpenMathSolver && (
          <button
            type="button"
            onClick={onOpenMathSolver}
            className="w-full min-h-[54px] rounded-2xl px-4 py-3 bg-white dark:bg-[#17243A] border border-blue-200/80 dark:border-[#293950] shadow-sm flex items-center justify-between gap-3 active:scale-[0.98] transition-all"
          >
            <div className="flex items-center gap-3 min-w-0 text-left">
              <span className="h-10 w-10 rounded-xl bg-blue-50 dark:bg-[#111C2E] text-blue-600 dark:text-[#73A8FF] flex items-center justify-center shrink-0">
                <Calculator size={19} />
              </span>
              <div className="min-w-0">
                <p className="text-sm font-bold text-slate-900 dark:text-[#F1F5F9] truncate">
                  Offline Math Solver
                </p>
                <p className="text-xs text-slate-500 dark:text-[#A7B4C7] truncate">
                  Logic, sets, matrices, combinatorics, graphs &amp; calculus
                </p>
              </div>
            </div>
            <ChevronRight size={18} className="text-slate-400 dark:text-[#A7B4C7] shrink-0" />
          </button>
        )}

        {subject.code.toUpperCase() === 'BCAC114' && onOpenPythonLab && (
          <button
            type="button"
            onClick={onOpenPythonLab}
            className="w-full min-h-[54px] rounded-2xl px-4 py-3 bg-white dark:bg-[#17243A] border border-amber-200/80 dark:border-[#293950] shadow-sm flex items-center justify-between gap-3 active:scale-[0.98] transition-all"
          >
            <div className="flex items-center gap-3 min-w-0 text-left">
              <span className="h-10 w-10 rounded-xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-300 flex items-center justify-center shrink-0">
                <Terminal size={19} />
              </span>
              <div className="min-w-0">
                <p className="text-sm font-bold text-slate-900 dark:text-[#F1F5F9] truncate">
                  Interactive Python Lab
                </p>
                <p className="text-xs text-slate-500 dark:text-[#A7B4C7] truncate">
                  Units 1–6 guided exercises &amp; live code playground
                </p>
              </div>
            </div>
            <ChevronRight size={18} className="text-slate-400 dark:text-[#A7B4C7] shrink-0" />
          </button>
        )}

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
                  Unit MCQ Quizzes, FWU Test Papers &amp; Mock Tests
                </p>
              </div>
            </div>
            <ChevronRight
              size={18}
              className="text-slate-400 dark:text-[#A7B4C7] shrink-0"
            />
          </button>
        )}

        {/* Units Numbered Step Cards */}
        {loading ? (
          <LoadingListSkeleton count={4} />
        ) : error ? (
          <SupabaseErrorCard
            error={error}
            onRetry={refetch}
            contextLabel="course units"
          />
        ) : units.length === 0 ? (
          <EmptyStateCard
            title="No units added yet"
            description="Units for this subject haven't been published yet."
            actionLabel="Go Back"
            onAction={onBack}
          />
        ) : (
          <div className="space-y-3">
            {units.map((unit) => {
              const isCompleted = completedUnitIds.includes(unit.id);
              return (
                <button
                  key={unit.id}
                  type="button"
                  onClick={() => onSelectUnit(unit)}
                  className="w-full text-left bg-white dark:bg-[#17243A] rounded-2xl p-4 shadow-sm border border-slate-100 dark:border-[#293950] active:scale-[0.98] transition-all duration-150 flex items-center justify-between gap-3.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F2747] dark:focus-visible:ring-[#73A8FF]"
                >
                  <div className="flex items-center gap-3.5 min-w-0 flex-1">
                    <span
                      className={`h-11 w-11 rounded-xl font-mono-code text-sm font-bold flex items-center justify-center shrink-0 tabular-nums ${
                        isCompleted
                          ? 'bg-emerald-600 text-white'
                          : visual.listIconBox
                      }`}
                    >
                      {isCompleted ? (
                        <CheckCircle2 size={19} />
                      ) : (
                        String(unit.unit_number).padStart(2, '0')
                      )}
                    </span>

                    <h3 className="text-[15px] font-semibold text-slate-900 dark:text-[#F1F5F9] leading-snug">
                      {unit.title}
                    </h3>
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

        {/* Downloadable Study Materials (PDFs, Images, Resource Links) */}
        <StudyMaterialsSection
          title="Study Materials & Downloads"
          files={studyFiles}
          loading={filesLoading}
          error={filesError}
          units={units}
        />
      </div>
    </div>
  );
}
