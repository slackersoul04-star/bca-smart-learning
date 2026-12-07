import { AlertCircle, CheckCircle2 } from 'lucide-react';
import type { ReactNode } from 'react';
import type { SolverOutcome } from '../../lib/mathSolver/types';

interface StepSolutionCardProps {
  outcome: SolverOutcome;
  extraContent?: ReactNode;
}

export function StepSolutionCard({ outcome, extraContent }: StepSolutionCardProps) {
  if (!outcome.ok && outcome.error) {
    return (
      <div
        role="alert"
        className="rounded-2xl p-4 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 flex items-start gap-2.5 text-xs sm:text-sm text-rose-800 dark:text-rose-200"
      >
        <AlertCircle size={17} className="shrink-0 mt-0.5" />
        <span>{outcome.error}</span>
      </div>
    );
  }

  return (
    <div className="space-y-3.5">
      {/* Final Answer Card */}
      <section className="rounded-2xl p-4 bg-emerald-50/90 dark:bg-emerald-950/45 border border-emerald-200 dark:border-emerald-800/80 space-y-1.5">
        <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
          <CheckCircle2 size={14} className="shrink-0" />
          <span>Final Answer</span>
        </div>
        <p className="font-mono-code text-sm sm:text-[15px] font-bold text-emerald-950 dark:text-emerald-100 break-words tabular-nums select-text">
          {outcome.finalAnswer}
        </p>
        {outcome.formula && (
          <p className="text-xs text-emerald-800/85 dark:text-emerald-200/80 select-text">
            Method: <span className="font-mono-code">{outcome.formula}</span>
          </p>
        )}
      </section>

      {extraContent}

      {/* Numbered Step-by-Step Working */}
      {outcome.steps.length > 0 && (
        <section className="bg-white dark:bg-[#17243A] rounded-2xl p-4 border border-slate-200/80 dark:border-[#293950] shadow-xs space-y-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-[#0F2747] dark:text-[#73A8FF]">
            Step-by-Step Working
          </h3>

          <ol className="space-y-2.5">
            {outcome.steps.map((step, idx) => (
              <li
                key={idx}
                className="rounded-xl p-3 bg-[#F6F8FC] dark:bg-[#111C2E] border border-slate-200/70 dark:border-[#293950] space-y-1.5"
              >
                <div className="flex items-start gap-2.5">
                  <span className="h-5 w-5 rounded-md bg-[#0F2747] dark:bg-[#19365F] text-white dark:text-[#73A8FF] font-mono-code text-[10px] font-bold flex items-center justify-center shrink-0 mt-0.5 tabular-nums">
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <div className="min-w-0 flex-1 space-y-1">
                    <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-[#F1F5F9]">
                      {step.title}
                    </p>
                    <p className="text-xs text-slate-600 dark:text-[#A7B4C7] leading-relaxed select-text">
                      {step.detail}
                    </p>
                  </div>
                </div>

                {step.math && (
                  <div className="ml-7 rounded-lg px-2.5 py-1.5 bg-white dark:bg-[#17243A] border border-slate-200/80 dark:border-[#293950] overflow-x-auto">
                    <code className="font-mono-code text-xs text-[#0F2747] dark:text-[#73A8FF] whitespace-nowrap tabular-nums select-text">
                      {step.math}
                    </code>
                  </div>
                )}
              </li>
            ))}
          </ol>
        </section>
      )}
    </div>
  );
}
