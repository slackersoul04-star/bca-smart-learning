import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  FileText,
  LayoutGrid,
  Lightbulb,
  Play,
} from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { buildExamAnswerSheet } from '../../lib/mathSolver/examSheetBuilder';
import type { SolverOutcome } from '../../lib/mathSolver/types';
import { useMathSolverContext } from './MathSolverContext';
import { TextbookMathText } from './TextbookMath';

interface StepSolutionCardProps {
  outcome: SolverOutcome;
  extraContent?: ReactNode;
}

export function StepSolutionCard({
  outcome,
  extraContent,
}: StepSolutionCardProps) {
  const { activeTab, tryTextbookExample } = useMathSolverContext();
  const [viewMode, setViewMode] = useState<'card' | 'paper'>('card');
  const [examplesOpen, setExamplesOpen] = useState(false);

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

  const sheet = buildExamAnswerSheet(outcome, activeTab);
  const bookTopic = sheet.bookTopic;

  return (
    <div className="space-y-3.5">
      {/* Final Answer Card */}
      <section className="rounded-2xl p-4 bg-emerald-50/90 dark:bg-emerald-950/45 border border-emerald-200 dark:border-emerald-800/80 space-y-1.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
            <CheckCircle2 size={14} className="shrink-0" />
            <span>Final Answer</span>
          </div>

          {/* Card View vs Clean Exam Paper View Toggle */}
          <div
            role="group"
            aria-label="Solution Display View"
            className="inline-flex items-center rounded-xl bg-white/90 dark:bg-[#111C2E] border border-emerald-200/80 dark:border-[#293950] p-0.5"
          >
            <button
              type="button"
              onClick={() => setViewMode('card')}
              aria-pressed={viewMode === 'card'}
              className={`min-h-[32px] px-2.5 rounded-lg text-[11px] font-bold inline-flex items-center gap-1.5 transition-all whitespace-nowrap shrink-0 ${
                viewMode === 'card'
                  ? 'bg-[#0F2747] dark:bg-[#19365F] text-white dark:text-[#F1F5F9]'
                  : 'text-slate-600 dark:text-[#A7B4C7] hover:text-slate-900 dark:hover:text-[#F1F5F9]'
              }`}
            >
              <LayoutGrid size={12} />
              <span>Card View</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('paper')}
              aria-pressed={viewMode === 'paper'}
              className={`min-h-[32px] px-2.5 rounded-lg text-[11px] font-bold inline-flex items-center gap-1.5 transition-all whitespace-nowrap shrink-0 ${
                viewMode === 'paper'
                  ? 'bg-[#0F2747] dark:bg-[#19365F] text-white dark:text-[#F1F5F9]'
                  : 'text-slate-600 dark:text-[#A7B4C7] hover:text-slate-900 dark:hover:text-[#F1F5F9]'
              }`}
            >
              <FileText size={12} />
              <span>Clean Exam Paper View</span>
            </button>
          </div>
        </div>

        <div className="font-mono-code text-sm sm:text-[15px] font-bold text-emerald-950 dark:text-emerald-100 break-words tabular-nums select-text">
          <TextbookMathText text={outcome.finalAnswer} />
        </div>

        {outcome.formula && (
          <p className="text-xs text-emerald-800/85 dark:text-emerald-200/80 select-text">
            Method:{' '}
            <TextbookMathText
              text={outcome.formula}
              stackedFractions={false}
              className="font-mono-code"
            />
          </p>
        )}
      </section>

      {/* Classification Card (preserved across views) */}
      {(outcome.classification || outcome.simplifiedForm) && (
        <section className="bg-white dark:bg-[#17243A] rounded-2xl p-4 border border-slate-200/80 dark:border-[#293950] shadow-xs grid grid-cols-1 sm:grid-cols-2 gap-3">
          {outcome.classification && (
            <div className="rounded-xl p-3 bg-[#F6F8FC] dark:bg-[#111C2E] border border-slate-200/70 dark:border-[#293950] space-y-0.5">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-[#A7B4C7]">
                Classification
              </p>
              <p className="text-sm font-bold text-[#0F2747] dark:text-[#73A8FF]">
                {outcome.classification}
              </p>
            </div>
          )}
          {outcome.simplifiedForm && (
            <div className="rounded-xl p-3 bg-[#F6F8FC] dark:bg-[#111C2E] border border-slate-200/70 dark:border-[#293950] space-y-0.5">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-[#A7B4C7]">
                Canonical / Simplified Form
              </p>
              <div className="font-mono-code text-sm font-bold text-[#0F2747] dark:text-[#73A8FF] break-words">
                <TextbookMathText text={outcome.simplifiedForm} />
              </div>
            </div>
          )}
        </section>
      )}

      {extraContent}

      {viewMode === 'card' ? (
        /* ==================== CARD VIEW (SECTIONS A-E) ==================== */
        <div className="space-y-3.5">
          {/* Section A — Given & Section B — Formula / Theorem */}
          <section className="bg-white dark:bg-[#17243A] rounded-2xl p-4 border border-slate-200/80 dark:border-[#293950] shadow-xs space-y-3">
            <div className="space-y-1.5">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#0F2747] dark:text-[#73A8FF]">
                A. Given
              </h3>
              <ul className="space-y-1 text-xs sm:text-sm text-slate-700 dark:text-[#F1F5F9] select-text">
                {sheet.given.map((line, i) => (
                  <li key={i} className="leading-relaxed">
                    • <TextbookMathText text={line} />
                  </li>
                ))}
              </ul>
            </div>

            <div className="pt-3 border-t border-slate-100 dark:border-[#293950] space-y-1.5">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#0F2747] dark:text-[#73A8FF]">
                B. Formula / Theorem
              </h3>
              <div className="rounded-xl p-3 bg-[#EBF1F9]/75 dark:bg-[#111C2E] border border-blue-200/70 dark:border-[#293950] overflow-x-auto">
                <div className="font-mono-code text-xs sm:text-sm font-semibold text-[#0F2747] dark:text-[#73A8FF] select-text">
                  <TextbookMathText text={sheet.formulaTheorem} />
                </div>
              </div>
            </div>
          </section>

          {/* Section C — Numbered Step-by-Step Working */}
          {sheet.steps.length > 0 && (
            <section className="bg-white dark:bg-[#17243A] rounded-2xl p-4 border border-slate-200/80 dark:border-[#293950] shadow-xs space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#0F2747] dark:text-[#73A8FF]">
                C. Step-by-Step Working
              </h3>

              <ol className="space-y-2.5">
                {sheet.steps.map((step, idx) => (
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
                          <TextbookMathText
                            text={step.title}
                            stackedFractions={false}
                          />
                        </p>
                        <p className="text-xs text-slate-600 dark:text-[#A7B4C7] leading-relaxed select-text">
                          <TextbookMathText
                            text={step.explanation}
                            stackedFractions={false}
                          />
                        </p>
                      </div>
                    </div>

                    {step.lines.length > 0 && (
                      <div className="ml-7 rounded-lg px-3 py-2 bg-white dark:bg-[#17243A] border border-slate-200/80 dark:border-[#293950] overflow-x-auto space-y-1">
                        {step.lines.map((line, lIdx) => (
                          <div
                            key={lIdx}
                            className="font-mono-code text-xs text-[#0F2747] dark:text-[#73A8FF] whitespace-nowrap tabular-nums select-text"
                          >
                            <TextbookMathText text={line} />
                          </div>
                        ))}
                      </div>
                    )}
                  </li>
                ))}
              </ol>

              {/* Section D — Conclusion & Section E — Exam Tip */}
              <div className="pt-2 space-y-2.5 border-t border-slate-100 dark:border-[#293950]">
                <div className="rounded-xl p-3 bg-emerald-50/75 dark:bg-emerald-950/35 border border-emerald-200/80 dark:border-emerald-800/60 space-y-1">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                    D. Conclusion
                  </p>
                  <p className="text-xs sm:text-sm font-semibold text-emerald-950 dark:text-emerald-100 select-text">
                    <TextbookMathText text={sheet.conclusion} />
                  </p>
                </div>

                <div className="rounded-xl p-3 bg-amber-50/75 dark:bg-amber-950/25 border border-amber-200/80 dark:border-amber-800/50 flex items-start gap-2">
                  <Lightbulb
                    size={15}
                    className="text-amber-600 dark:text-amber-300 shrink-0 mt-0.5"
                  />
                  <p className="text-xs text-amber-950 dark:text-amber-100 leading-relaxed">
                    <span className="font-bold">Exam Tip: </span>
                    {sheet.examTip}
                  </p>
                </div>
              </div>
            </section>
          )}
        </div>
      ) : (
        /* ==================== CLEAN EXAM PAPER VIEW ==================== */
        <section
          aria-label="Clean Exam Answer Sheet"
          className="rounded-2xl border border-slate-300/90 dark:border-[#293950] shadow-xs overflow-hidden bg-[#FFFEFA] dark:bg-[#0F172A]"
        >
          {/* Paper Header */}
          <div className="px-4 py-2.5 bg-[#F6F3E8] dark:bg-[#17243A] border-b border-slate-300/80 dark:border-[#293950] flex items-center justify-between gap-2 text-xs">
            <span className="font-bold text-[#0F2747] dark:text-[#F1F5F9]">
              Exam Answer Sheet Layout
            </span>
            <span className="text-[11px] text-slate-600 dark:text-[#A7B4C7]">
              FWU BCAM112 Paper Format
            </span>
          </div>

          {/* Ruled Notebook Paper Body */}
          <div
            className="p-4 sm:p-6 space-y-4 text-slate-900 dark:text-[#F1F5F9] select-text"
            style={{
              backgroundImage:
                'repeating-linear-gradient(to bottom, transparent, transparent 31px, rgba(148, 163, 184, 0.16) 31px, rgba(148, 163, 184, 0.16) 32px)',
            }}
          >
            {/* A. Given */}
            <div className="space-y-1">
              <p className="text-xs font-bold underline underline-offset-4 text-[#0F2747] dark:text-[#73A8FF]">
                Given:
              </p>
              <div className="pl-3 space-y-1 text-xs sm:text-sm leading-7">
                {sheet.given.map((g, i) => (
                  <p key={i}>
                    <TextbookMathText text={g} />
                  </p>
                ))}
              </div>
            </div>

            {/* B. Formula / Theorem */}
            <div className="space-y-1">
              <p className="text-xs font-bold underline underline-offset-4 text-[#0F2747] dark:text-[#73A8FF]">
                Formula / Theorem:
              </p>
              <p className="pl-3 text-xs sm:text-sm font-semibold leading-7 text-[#0F2747] dark:text-[#73A8FF]">
                <TextbookMathText text={sheet.formulaTheorem} />
              </p>
            </div>

            {/* C. Step-by-Step Solution */}
            <div className="space-y-2.5">
              <p className="text-xs font-bold underline underline-offset-4 text-[#0F2747] dark:text-[#73A8FF]">
                Step-by-Step Solution:
              </p>
              <div className="pl-3 space-y-3">
                {sheet.steps.map((step, idx) => (
                  <div key={idx} className="space-y-1">
                    <p className="text-xs sm:text-sm leading-relaxed">
                      <span className="font-bold text-[#0F2747] dark:text-[#73A8FF]">
                        {step.numberLabel} ({step.title}):{' '}
                      </span>
                      <TextbookMathText
                        text={step.explanation}
                        stackedFractions={false}
                      />
                    </p>
                    {step.lines.map((line, lIdx) => (
                      <p
                        key={lIdx}
                        className="pl-4 font-mono-code text-xs sm:text-sm font-semibold text-slate-900 dark:text-[#E2E8F0] overflow-x-auto whitespace-nowrap leading-7"
                      >
                        ⇒ <TextbookMathText text={line} />
                      </p>
                    ))}
                  </div>
                ))}
              </div>
            </div>

            {/* D. Conclusion */}
            <div className="pt-2 border-t border-slate-300/70 dark:border-[#293950] space-y-1">
              <p className="text-xs font-bold underline underline-offset-4 text-emerald-700 dark:text-emerald-300">
                Conclusion:
              </p>
              <p className="pl-3 text-xs sm:text-sm font-bold text-emerald-900 dark:text-emerald-100 leading-7">
                <TextbookMathText text={sheet.conclusion} />
              </p>
            </div>

            {/* E. Exam Tip */}
            <div className="pt-1 flex items-start gap-2 text-xs text-amber-900 dark:text-amber-200">
              <Lightbulb size={14} className="shrink-0 mt-0.5" />
              <p>
                <span className="font-bold">Exam Tip: </span>
                {sheet.examTip}
              </p>
            </div>
          </div>
        </section>
      )}

      {/* ==================== TEXTBOOK RULE & SOLVED EXAMPLES (FROM bcaMathBook.ts) ==================== */}
      {bookTopic && (
        <div className="space-y-3.5">
          {/* Textbook Rule & Method Card */}
          <section className="bg-white dark:bg-[#17243A] rounded-2xl p-4 border border-slate-200/80 dark:border-[#293950] shadow-xs space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-start gap-2.5 min-w-0">
                <div className="h-8 w-8 rounded-xl bg-[#EBF1F9] dark:bg-[#19365F] text-[#0F2747] dark:text-[#73A8FF] flex items-center justify-center shrink-0">
                  <BookOpen size={15} />
                </div>
                <div className="min-w-0">
                  <p className="text-[11px] font-medium text-slate-500 dark:text-[#A7B4C7] truncate">
                    {bookTopic.unitLabel} · {bookTopic.bookSource}
                  </p>
                  <h3 className="text-sm font-bold text-[#0F2747] dark:text-[#F1F5F9]">
                    Textbook Rule &amp; Method: {bookTopic.topicTitle}
                  </h3>
                </div>
              </div>
            </div>

            <div className="rounded-xl p-3 bg-[#F6F8FC] dark:bg-[#111C2E] border border-slate-200/70 dark:border-[#293950] text-xs text-slate-700 dark:text-[#F1F5F9] leading-relaxed">
              <TextbookMathText
                text={bookTopic.definitionAndTheorem}
                stackedFractions={false}
              />
            </div>

            <div className="space-y-1.5">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-[#A7B4C7]">
                Paper-Solving Steps (Teacher Guide)
              </p>
              <ol className="space-y-1 text-xs text-slate-700 dark:text-[#A7B4C7]">
                {bookTopic.paperSolvingSteps.map((ps, i) => (
                  <li key={i} className="leading-relaxed">
                    <span className="font-bold text-[#0F2747] dark:text-[#73A8FF]">
                      {i + 1}.{' '}
                    </span>
                    <TextbookMathText text={ps} stackedFractions={false} />
                  </li>
                ))}
              </ol>
            </div>
          </section>

          {/* Textbook Solved Examples Drawer / Accordion */}
          <section className="bg-white dark:bg-[#17243A] rounded-2xl border border-slate-200/80 dark:border-[#293950] shadow-xs overflow-hidden">
            <button
              type="button"
              onClick={() => setExamplesOpen((prev) => !prev)}
              aria-expanded={examplesOpen}
              className="w-full min-h-[48px] px-4 py-3 flex items-center justify-between gap-2 text-left hover:bg-[#F6F8FC] dark:hover:bg-[#111C2E] transition-colors"
            >
              <div className="min-w-0">
                <p className="text-xs sm:text-sm font-bold text-[#0F2747] dark:text-[#F1F5F9]">
                  Textbook Solved Examples ({bookTopic.workedExamples.length})
                </p>
                <p className="text-[11px] text-slate-500 dark:text-[#A7B4C7]">
                  Worked step-by-step examples from {bookTopic.bookSource}
                </p>
              </div>
              <span className="text-slate-500 dark:text-[#A7B4C7] shrink-0">
                {examplesOpen ? (
                  <ChevronUp size={17} />
                ) : (
                  <ChevronDown size={17} />
                )}
              </span>
            </button>

            {examplesOpen && (
              <div className="p-4 pt-2 border-t border-slate-100 dark:border-[#293950] space-y-3">
                {bookTopic.workedExamples.map((ex, idx) => (
                  <article
                    key={ex.id}
                    className="rounded-xl p-3.5 bg-[#F6F8FC] dark:bg-[#111C2E] border border-slate-200/70 dark:border-[#293950] space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-[11px] font-bold text-[#0F2747] dark:text-[#73A8FF]">
                          Example {idx + 1} · {ex.title}
                        </p>
                        <p className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-[#F1F5F9]">
                          <TextbookMathText
                            text={ex.problemStatement}
                            stackedFractions={false}
                          />
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => tryTextbookExample(ex)}
                        className="min-h-[36px] px-3 rounded-xl bg-[#0F2747] dark:bg-[#19365F] text-white dark:text-[#73A8FF] text-xs font-bold inline-flex items-center gap-1.5 hover:opacity-95 active:scale-95 transition-all whitespace-nowrap shrink-0"
                      >
                        <Play size={12} />
                        <span>Try in Solver</span>
                      </button>
                    </div>

                    <div className="text-xs text-slate-600 dark:text-[#A7B4C7] space-y-1">
                      <p>
                        <span className="font-bold text-slate-800 dark:text-[#F1F5F9]">
                          Given:{' '}
                        </span>
                        <TextbookMathText
                          text={ex.given.join('  |  ')}
                          stackedFractions={false}
                        />
                      </p>
                      <p>
                        <span className="font-bold text-slate-800 dark:text-[#F1F5F9]">
                          Formula:{' '}
                        </span>
                        <TextbookMathText
                          text={ex.formula}
                          stackedFractions={false}
                          className="font-mono-code text-[#0F2747] dark:text-[#73A8FF]"
                        />
                      </p>
                    </div>

                    <ol className="space-y-1.5 pl-1">
                      {ex.steps.map((st, sIdx) => (
                        <li
                          key={sIdx}
                          className="text-xs text-slate-700 dark:text-[#F1F5F9] space-y-0.5"
                        >
                          <p>
                            <span className="font-bold text-[#0F2747] dark:text-[#73A8FF]">
                              Step {sIdx + 1}:{' '}
                            </span>
                            <TextbookMathText
                              text={st.explanation}
                              stackedFractions={false}
                            />
                          </p>
                          <p className="pl-4 font-mono-code text-[#0F2747] dark:text-[#73A8FF] overflow-x-auto whitespace-nowrap">
                            ⇒ <TextbookMathText text={st.math} />
                          </p>
                        </li>
                      ))}
                    </ol>

                    <p className="text-xs font-bold text-emerald-700 dark:text-emerald-300 pt-1 border-t border-slate-200/70 dark:border-[#293950]">
                      <TextbookMathText text={ex.conclusion} />
                    </p>
                  </article>
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
