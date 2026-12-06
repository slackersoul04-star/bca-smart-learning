import { ArrowLeft, BookCheck, Sparkles } from 'lucide-react';

export function PracticePlaceholderScreen({
  onBack,
  onBrowseSubjects,
}: {
  onBack: () => void;
  onBrowseSubjects: () => void;
}) {
  return (
    <div className="min-h-full bg-[#F6F8FC] dark:bg-[#0B1220] select-none">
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
            Quick Quiz
          </h1>
        </div>
      </header>

      <div className="max-w-xl mx-auto px-4 pt-1 pb-8 space-y-4">
        <div className="bg-white dark:bg-[#17243A] border border-slate-100 dark:border-[#293950] shadow-sm rounded-3xl p-6 text-center space-y-4">
          <div className="h-14 w-14 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto">
            <BookCheck size={26} />
          </div>
          <div className="space-y-1.5">
            <h2 className="text-lg font-bold text-slate-900 dark:text-[#F1F5F9]">
              Practice Sets Coming Soon
            </h2>
            <p className="text-sm text-slate-600 dark:text-[#A7B4C7] leading-relaxed">
              Topic-wise MCQs, past FWU questions, and Semester 1 lab drills
              are being prepared.
            </p>
          </div>
          <button
            type="button"
            onClick={onBrowseSubjects}
            className="w-full min-h-[48px] rounded-2xl bg-[#0F2747] dark:bg-[#19365F] dark:border dark:border-[#335688] text-white dark:text-[#F1F5F9] text-sm font-semibold hover:bg-[#163661] dark:hover:bg-[#22477B] active:scale-[0.98] transition-all"
          >
            Browse Subjects
          </button>
        </div>
      </div>
    </div>
  );
}

export function AiTutorPlaceholderScreen({
  onBack,
  onBrowseSubjects,
}: {
  onBack: () => void;
  onBrowseSubjects: () => void;
}) {
  return (
    <div className="min-h-full bg-[#F6F8FC] dark:bg-[#0B1220] select-none">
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
            AI Tutor
          </h1>
        </div>
      </header>

      <div className="max-w-xl mx-auto px-4 pt-1 pb-8 space-y-4">
        <div className="bg-white dark:bg-[#17243A] border border-slate-100 dark:border-[#293950] shadow-sm rounded-3xl p-6 text-center space-y-4">
          <div className="h-14 w-14 rounded-2xl bg-violet-50 dark:bg-violet-950/60 text-violet-600 dark:text-violet-400 flex items-center justify-center mx-auto">
            <Sparkles size={26} />
          </div>
          <div className="space-y-1.5">
            <h2 className="text-lg font-bold text-slate-900 dark:text-[#F1F5F9]">
              AI Tutor Launching Soon
            </h2>
            <p className="text-sm text-slate-600 dark:text-[#A7B4C7] leading-relaxed">
              Ask concept questions, get step-by-step Python explanations, and
              revise Semester 1 units.
            </p>
          </div>
          <button
            type="button"
            onClick={onBrowseSubjects}
            className="w-full min-h-[48px] rounded-2xl bg-[#0F2747] dark:bg-[#19365F] dark:border dark:border-[#335688] text-white dark:text-[#F1F5F9] text-sm font-semibold hover:bg-[#163661] dark:hover:bg-[#22477B] active:scale-[0.98] transition-all"
          >
            Browse Subjects
          </button>
        </div>
      </div>
    </div>
  );
}
