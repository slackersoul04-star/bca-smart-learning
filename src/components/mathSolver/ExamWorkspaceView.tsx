import {
  AlertTriangle,
  ArrowRight,
  Bookmark,
  BookmarkCheck,
  BookOpen,
  CheckCircle2,
  Compass,
  Edit3,
  Eye,
  FileText,
  HelpCircle,
  Keyboard,
  LayoutGrid,
  Lightbulb,
  RefreshCw,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import type { BcamUnitId } from '../../data/bcam112ExamBank';
import { buildExamAnswerSheet } from '../../lib/mathSolver/examSheetBuilder';
import { formatMathNumber } from '../../lib/mathSolver/types';
import {
  explainStepWhy,
  generateSimilarProblem,
  gradeStudentAttempt,
  type ApexMathReadResult,
} from '../../utils/universalMathReader';
import { InteractiveMathVisualizer } from './InteractiveMathVisualizer';
import { TextbookMathText } from './TextbookMath';

interface ExamWorkspaceViewProps {
  questionText: string;
  result: ApexMathReadResult;
  onEditQuestion: (openKeypad?: boolean) => void;
  onNewProblem: () => void;
  onOpenUnitTab?: (unitTab: Exclude<BcamUnitId, 'general'>) => void;
  onTrySamplePrompt?: (prompt: string) => void;
  onSwitchMethod?: (methodId: string) => void;
  onSaveNotebook?: () => void;
  isSavedInNotebook?: boolean;
}

function renderDiffHighlightedLine(
  line: string,
  prevLine: string | null,
  variant: 'paper' | 'dark'
) {
  if (!prevLine || prevLine.trim() === line.trim()) {
    return <TextbookMathText text={line} />;
  }

  // Highlight changed/newly evaluated RHS expression after '=' or '⇒' or '→'
  const sepMatch = line.match(/^(.*?(?:=|⇒|→))\s*([^=⇒→]+)$/);
  if (!sepMatch) {
    return (
      <span
        className={
          variant === 'paper'
            ? 'border-b-2 border-amber-400/80 bg-amber-50/80 px-1 rounded-xs'
            : 'border-b border-emerald-400/70 bg-emerald-950/45 px-1 rounded-xs text-emerald-200'
        }
      >
        <TextbookMathText text={line} />
      </span>
    );
  }

  const lhs = sepMatch[1];
  const rhs = sepMatch[2];
  return (
    <>
      <TextbookMathText text={`${lhs} `} />
      <span
        className={
          variant === 'paper'
            ? 'bg-amber-100/85 text-[#0F2747] border-b-2 border-amber-500/80 px-1 rounded-xs'
            : 'bg-emerald-900/45 text-emerald-200 border-b border-emerald-400/80 px-1 rounded-xs'
        }
      >
        <TextbookMathText text={rhs} />
      </span>
    </>
  );
}

export function ExamWorkspaceView({
  questionText,
  result,
  onEditQuestion,
  onNewProblem,
  onOpenUnitTab,
  onTrySamplePrompt,
  onSwitchMethod,
  onSaveNotebook,
  isSavedInNotebook = false,
}: ExamWorkspaceViewProps) {
  const [paperMode, setPaperMode] = useState<'paper' | 'cards'>('paper');
  const [stepRevealMode, setStepRevealMode] = useState(false);
  const [revealedCount, setRevealedCount] = useState(1);
  const [openWhySteps, setOpenWhySteps] = useState<Record<number, boolean>>({});
  const [attemptInput, setAttemptInput] = useState('');
  const [attemptFeedback, setAttemptFeedback] = useState<{
    matched: boolean;
    feedback: string;
  } | null>(null);

  useEffect(() => {
    setStepRevealMode(false);
    setRevealedCount(1);
    setOpenWhySteps({});
    setAttemptInput('');
    setAttemptFeedback(null);
  }, [questionText, result.activeMethodId]);

  const sheet = result.ok ? buildExamAnswerSheet(result, result.unitId) : null;
  const explainer = result.conceptExplainer;
  const isPaper = paperMode === 'paper';

  const visibleSteps =
    sheet && stepRevealMode
      ? sheet.steps.slice(0, Math.min(revealedCount, sheet.steps.length))
      : sheet?.steps ?? [];

  const toggleWhyStep = (idx: number) => {
    setOpenWhySteps((prev) => ({ ...prev, [idx]: !prev[idx] }));
  };

  const handleGradeAttempt = () => {
    setAttemptFeedback(gradeStudentAttempt(attemptInput, result));
  };

  const hasSupportingVisuals = Boolean(
    result.resultMatrix ||
      result.truthTable ||
      result.adjacencyTable ||
      result.traversalTrace ||
      (result.simplexTableaus && result.simplexTableaus.length > 0) ||
      (result.gradientRows && result.gradientRows.length > 0) ||
      result.statsSummary
  );

  return (
    <div className="space-y-4">
      {/* Compact Sticky "Edit Question / Save / New Problem" Action Bar */}
      <div className="sticky top-14 z-10 rounded-2xl px-3.5 py-2.5 bg-white/95 dark:bg-[#17243A]/95 backdrop-blur-md border border-slate-200/90 dark:border-[#293950] shadow-xs flex flex-wrap items-center justify-between gap-2.5">
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-semibold text-slate-500 dark:text-[#A7B4C7] truncate">
            {explainer.unitLabel} · {result.subtopicLabel}
          </p>
          <p className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-[#F1F5F9] truncate">
            {questionText}
          </p>
          {result.repairsApplied && result.repairsApplied.length > 0 && (
            <p className="text-[11px] text-amber-700 dark:text-amber-300 truncate">
              Auto-repaired: {result.repairsApplied.join(' · ')}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
          {onSaveNotebook && result.ok && (
            <button
              type="button"
              onClick={onSaveNotebook}
              className={`min-h-[38px] px-2.5 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 active:scale-95 transition-all whitespace-nowrap shrink-0 ${
                isSavedInNotebook
                  ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-700 text-emerald-700 dark:text-emerald-300'
                  : 'bg-[#F6F8FC] dark:bg-[#111C2E] border-slate-200 dark:border-[#293950] text-slate-700 dark:text-[#A7B4C7] hover:text-[#0F2747] dark:hover:text-[#F1F5F9]'
              }`}
            >
              {isSavedInNotebook ? <BookmarkCheck size={14} /> : <Bookmark size={14} />}
              <span className="hidden sm:inline">{isSavedInNotebook ? 'Saved' : 'Save'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => onEditQuestion(true)}
            title="Edit question with math keypad"
            className="min-h-[38px] px-2.5 rounded-xl bg-[#F6F8FC] dark:bg-[#111C2E] border border-slate-200 dark:border-[#293950] text-slate-700 dark:text-[#A7B4C7] hover:text-[#0F2747] dark:hover:text-[#F1F5F9] text-xs font-bold inline-flex items-center gap-1.5 active:scale-95 transition-all whitespace-nowrap shrink-0"
          >
            <Keyboard size={14} />
            <span className="hidden sm:inline">Keypad</span>
          </button>

          <button
            type="button"
            onClick={() => onEditQuestion(false)}
            className="min-h-[38px] px-3 rounded-xl bg-[#0F2747] dark:bg-[#19365F] text-white dark:text-[#73A8FF] text-xs font-bold inline-flex items-center gap-1.5 hover:opacity-95 active:scale-95 transition-all whitespace-nowrap shrink-0"
          >
            <Edit3 size={13} />
            <span>Edit Question</span>
          </button>

          <button
            type="button"
            onClick={onNewProblem}
            className="min-h-[38px] px-3 rounded-xl bg-[#EBF1F9] dark:bg-[#111C2E] border border-blue-200/70 dark:border-[#293950] text-[#0F2747] dark:text-[#F1F5F9] text-xs font-bold inline-flex items-center gap-1.5 hover:bg-blue-100/70 dark:hover:bg-[#19365F] active:scale-95 transition-all whitespace-nowrap shrink-0"
          >
            <Sparkles size={13} />
            <span>New Problem</span>
          </button>
        </div>
      </div>

      {/* Smart Syllabus Concept & Interactive Template Fallback (when wording couldn't auto-parse) */}
      {!result.ok ? (
        <section
          aria-label="Matched Syllabus Concept and Interactive Template"
          className="bg-white dark:bg-[#17243A] rounded-2xl border border-amber-300/80 dark:border-amber-700/60 shadow-xs overflow-hidden"
        >
          <div className="px-4 py-3.5 bg-amber-50/90 dark:bg-amber-950/35 border-b border-amber-200/80 dark:border-amber-800/60 flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-start gap-2.5 min-w-0 flex-1">
              <div className="h-8 w-8 rounded-xl bg-amber-600/15 dark:bg-amber-500/20 text-amber-800 dark:text-amber-300 flex items-center justify-center shrink-0 mt-0.5">
                <BookOpen size={16} />
              </div>
              <div className="min-w-0 space-y-0.5">
                <p className="text-xs sm:text-sm font-bold text-amber-950 dark:text-amber-100">
                  Matched BCAM 112 Concept &amp; Interactive Unit Helper
                </p>
                <p className="text-xs text-amber-900/90 dark:text-amber-200/90 leading-relaxed">
                  {result.error ??
                    'Review the matched syllabus formula sheet below or open the dedicated unit template to enter your values directly.'}
                </p>
              </div>
            </div>
          </div>

          <div className="p-4 sm:p-5 space-y-4">
            {/* Action Buttons: 1-tap Interactive Unit Template + Try Example + Edit */}
            <div className="flex flex-wrap items-center gap-2">
              {result.fallbackUnitTab && onOpenUnitTab && (
                <button
                  type="button"
                  onClick={() => onOpenUnitTab(result.fallbackUnitTab!)}
                  className="min-h-[44px] px-4 rounded-xl bg-[#0F2747] dark:bg-[#19365F] text-white dark:text-[#F1F5F9] text-xs sm:text-sm font-bold inline-flex items-center gap-2 hover:opacity-95 active:scale-95 transition-all whitespace-nowrap shrink-0 shadow-xs"
                >
                  <span>
                    Open {result.fallbackUnitLabel ?? 'Unit'} Interactive Template
                  </span>
                  <ArrowRight size={15} />
                </button>
              )}

              {result.matchedSamplePrompt && onTrySamplePrompt && (
                <button
                  type="button"
                  onClick={() => onTrySamplePrompt(result.matchedSamplePrompt!)}
                  className="min-h-[44px] px-3.5 rounded-xl bg-[#EBF1F9] dark:bg-[#111C2E] border border-blue-200/80 dark:border-[#293950] text-[#0F2747] dark:text-[#73A8FF] text-xs font-bold inline-flex items-center gap-1.5 hover:bg-blue-100/70 dark:hover:bg-[#19365F] active:scale-95 transition-all whitespace-nowrap shrink-0"
                >
                  <Sparkles size={14} />
                  <span>Solve Matched Sample Problem</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => onEditQuestion(false)}
                className="min-h-[44px] px-3.5 rounded-xl bg-[#F6F8FC] dark:bg-[#111C2E] border border-slate-200/90 dark:border-[#293950] text-slate-700 dark:text-[#F1F5F9] text-xs font-bold inline-flex items-center gap-1.5 hover:bg-slate-100 dark:hover:bg-[#19365F] active:scale-95 transition-all whitespace-nowrap shrink-0"
              >
                <Edit3 size={14} />
                <span>Reword Question</span>
              </button>
            </div>

            {/* Matched Concept & Formula Sheet */}
            <div className="space-y-3 pt-1">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#0F2747] dark:text-[#73A8FF]">
                  {explainer.unitLabel} · {explainer.subtopicLabel}
                </p>
                <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-[#F1F5F9]">
                  {explainer.title}
                </h3>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="rounded-xl p-3.5 bg-[#F6F8FC] dark:bg-[#111C2E] border border-slate-200/70 dark:border-[#293950] space-y-1.5">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#0F2747] dark:text-[#73A8FF] flex items-center gap-1.5">
                    <BookOpen size={13} />
                    <span>Definition &amp; Rule</span>
                  </p>
                  <p className="text-xs sm:text-[13px] text-slate-700 dark:text-[#E2E8F0] leading-relaxed select-text">
                    {explainer.definition}
                  </p>
                </div>

                <div className="rounded-xl p-3.5 bg-[#F6F8FC] dark:bg-[#111C2E] border border-slate-200/70 dark:border-[#293950] space-y-1.5">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#0F2747] dark:text-[#73A8FF] flex items-center gap-1.5">
                    <Lightbulb size={13} />
                    <span>Key Method / Theorem</span>
                  </p>
                  <p className="text-xs sm:text-[13px] text-slate-700 dark:text-[#E2E8F0] leading-relaxed select-text">
                    {explainer.whyItWorks}
                  </p>
                </div>

                <div className="rounded-xl p-3.5 bg-[#F6F8FC] dark:bg-[#111C2E] border border-slate-200/70 dark:border-[#293950] space-y-1.5">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#0F2747] dark:text-[#73A8FF] flex items-center gap-1.5">
                    <Compass size={13} />
                    <span>How to Format for Auto-Solve</span>
                  </p>
                  <p className="text-xs sm:text-[13px] text-slate-700 dark:text-[#E2E8F0] leading-relaxed select-text">
                    {explainer.howToRecognize}
                  </p>
                </div>

                <div className="rounded-xl p-3.5 bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200/80 dark:border-amber-800/50 space-y-1.5">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-amber-800 dark:text-amber-300 flex items-center gap-1.5">
                    <AlertTriangle size={13} />
                    <span>Exam Mistakes to Avoid</span>
                  </p>
                  <ul className="space-y-1 text-xs sm:text-[13px] text-amber-950 dark:text-amber-100 leading-relaxed select-text">
                    {explainer.commonMistakes.map((mistake, idx) => (
                      <li key={idx} className="flex items-start gap-1.5">
                        <span className="font-bold text-amber-700 dark:text-amber-300">•</span>
                        <span>{mistake}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </section>
      ) : (
        <>
          {/* Final Answer Highlight Banner */}
          <section className="rounded-2xl p-4 sm:p-5 bg-emerald-50/90 dark:bg-emerald-950/45 border border-emerald-200 dark:border-emerald-800/80 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                <CheckCircle2 size={15} className="shrink-0" />
                <span>Final Answer</span>
              </div>
              <p className="text-[11px] font-semibold text-emerald-800/80 dark:text-emerald-200/80">
                {result.extractedSummary}
              </p>
            </div>

            <div className="font-mono-code text-sm sm:text-base font-bold text-emerald-950 dark:text-emerald-100 break-words tabular-nums select-text">
              <TextbookMathText text={result.finalAnswer} />
            </div>

            {(result.classification || result.simplifiedForm) && (
              <p className="text-xs text-emerald-900/80 dark:text-emerald-200/85 pt-1 border-t border-emerald-200/70 dark:border-emerald-800/60 select-text">
                {result.classification}
                {result.simplifiedForm && (
                  <>
                    {' · '}
                    <TextbookMathText
                      text={result.simplifiedForm}
                      stackedFractions={false}
                      className="font-mono-code font-semibold"
                    />
                  </>
                )}
              </p>
            )}

            {/* Alternative Method Switcher & Practice Similar Problem */}
            {(result.alternativeMethods.length >= 2 || onTrySamplePrompt) && (
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-emerald-200/70 dark:border-emerald-800/60">
                {result.alternativeMethods.length >= 2 ? (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[11px] font-bold text-emerald-900/80 dark:text-emerald-200/85 mr-1">
                      Method:
                    </span>
                    {result.alternativeMethods.map((m) => {
                      const active = m.id === result.activeMethodId;
                      return (
                        <button
                          key={m.id}
                          type="button"
                          aria-pressed={active}
                          onClick={() => onSwitchMethod?.(m.id)}
                          className={`min-h-[34px] px-2.5 rounded-lg border text-[11px] font-bold transition-all whitespace-nowrap shrink-0 ${
                            active
                              ? 'bg-[#0F2747] dark:bg-[#19365F] border-transparent text-white dark:text-[#73A8FF]'
                              : 'bg-white dark:bg-[#111C2E] border-emerald-300/80 dark:border-[#293950] text-emerald-900 dark:text-[#E2E8F0] hover:bg-emerald-100/60'
                          }`}
                        >
                          {m.label}
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <span />
                )}

                {onTrySamplePrompt && (
                  <button
                    type="button"
                    onClick={() => onTrySamplePrompt(generateSimilarProblem(result))}
                    className="min-h-[34px] px-3 rounded-lg bg-white dark:bg-[#111C2E] border border-emerald-300 dark:border-emerald-700/70 text-emerald-900 dark:text-emerald-200 text-[11px] font-bold inline-flex items-center gap-1.5 hover:bg-emerald-100/60 dark:hover:bg-emerald-900/40 active:scale-95 transition-all whitespace-nowrap shrink-0"
                  >
                    <RefreshCw size={12} />
                    <span>Practice Similar Problem</span>
                  </button>
                )}
              </div>
            )}
          </section>

          {/* ==================== SECTION 1: STUDENT ANSWER SHEET ==================== */}
          <section
            aria-label="Section 1: Exam Answer Sheet"
            className={`rounded-2xl border shadow-xs overflow-hidden ${
              isPaper
                ? 'bg-white border-slate-300/90 dark:border-slate-700'
                : 'bg-[#0F172A] border-[#293950]'
            }`}
          >
            {/* Workspace Mode Switch Header */}
            <div
              className={`px-4 py-3 border-b flex flex-wrap items-center justify-between gap-2 ${
                isPaper
                  ? 'bg-[#F8FAFC] dark:bg-[#111C2E] border-slate-200/90 dark:border-[#293950]'
                  : 'bg-[#111C2E] border-[#293950]'
              }`}
            >
              <div>
                <p
                  className={`text-[11px] font-bold uppercase tracking-wider ${
                    isPaper
                      ? 'text-[#0F2747] dark:text-[#73A8FF]'
                      : 'text-[#73A8FF]'
                  }`}
                >
                  Section 1 · Exam Answer Sheet
                </p>
                <p
                  className={`text-xs ${
                    isPaper
                      ? 'text-slate-600 dark:text-[#A7B4C7]'
                      : 'text-[#A7B4C7]'
                  }`}
                >
                  {isPaper
                    ? 'Handwritten ruled notebook sheet · step diffs highlighted'
                    : 'Structured dark-mode step cards · step diffs highlighted'}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {sheet && sheet.steps.length > 1 && (
                  <button
                    type="button"
                    onClick={() => {
                      setStepRevealMode((prev) => !prev);
                      setRevealedCount(1);
                    }}
                    aria-pressed={stepRevealMode}
                    className={`min-h-[34px] px-2.5 rounded-xl border text-[11px] font-bold inline-flex items-center gap-1.5 transition-all whitespace-nowrap shrink-0 ${
                      stepRevealMode
                        ? 'bg-amber-100 dark:bg-amber-950/50 border-amber-300 dark:border-amber-700 text-amber-900 dark:text-amber-200'
                        : isPaper
                          ? 'bg-white dark:bg-[#17243A] border-slate-200/80 dark:border-[#293950] text-slate-700 dark:text-[#A7B4C7]'
                          : 'bg-[#17243A] border-[#293950] text-[#A7B4C7]'
                    }`}
                  >
                    <Eye size={12} />
                    <span>{stepRevealMode ? 'Show All Steps' : 'Reveal Step-by-Step'}</span>
                  </button>
                )}

                <div
                  role="group"
                  aria-label="Solution View Mode"
                  className={`inline-flex items-center rounded-xl border p-0.5 ${
                    isPaper
                      ? 'bg-white dark:bg-[#17243A] border-slate-200/80 dark:border-[#293950]'
                      : 'bg-[#17243A] border-[#293950]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setPaperMode('paper')}
                    aria-pressed={isPaper}
                    className={`min-h-[34px] px-2.5 rounded-lg text-[11px] font-bold inline-flex items-center gap-1.5 transition-all whitespace-nowrap shrink-0 ${
                      isPaper
                        ? 'bg-[#0F2747] dark:bg-[#19365F] text-white dark:text-[#F1F5F9]'
                        : 'text-[#A7B4C7] hover:text-[#F1F5F9]'
                    }`}
                  >
                    <FileText size={12} />
                    <span>Handwritten Paper View</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaperMode('cards')}
                    aria-pressed={!isPaper}
                    className={`min-h-[34px] px-2.5 rounded-lg text-[11px] font-bold inline-flex items-center gap-1.5 transition-all whitespace-nowrap shrink-0 ${
                      !isPaper
                        ? 'bg-[#19365F] text-[#F1F5F9] border border-[#73A8FF]/35'
                        : 'text-slate-600 dark:text-[#A7B4C7] hover:text-slate-900 dark:hover:text-[#F1F5F9]'
                    }`}
                  >
                    <LayoutGrid size={12} />
                    <span>Dark Card View</span>
                  </button>
                </div>
              </div>
            </div>

            {sheet && isPaper ? (
              /* ==================== HANDWRITTEN RULED EXAM PAPER ==================== */
              <div className="relative bg-[#FFFFFF] text-[#1E3A8A] select-text">
                {/* Classic Double Red Vertical Left Margin Line */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute top-0 bottom-0 left-9 sm:left-12 w-[1.5px] bg-rose-400/80"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute top-0 bottom-0 left-[39px] sm:left-[51px] w-[1px] bg-rose-300/60"
                />

                {/* Top Margin Header (Subject + Unit / Topic) */}
                <div className="relative pl-12 sm:pl-16 pr-4 sm:pr-7 pt-3.5 pb-2.5 border-b-2 border-rose-400/75 bg-[#FFFFFF] font-handwriting">
                  <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                    <p className="text-[17px] sm:text-[19px] font-bold tracking-wide text-[#1E3A8A]">
                      Subject: BCAM 112 (Basic Mathematics I)
                    </p>
                    <p className="text-[15px] sm:text-[17px] font-semibold text-[#1E3A8A]/85">
                      {explainer.unitLabel} · {result.subtopicLabel}
                    </p>
                  </div>
                </div>

                {/* Ruled Paper Writing Area (32px light blue horizontal lines) */}
                <div
                  className="relative pl-12 sm:pl-16 pr-4 sm:pr-7 py-4 space-y-5 font-handwriting text-[#1E3A8A]"
                  style={{
                    backgroundColor: '#FFFFFF',
                    backgroundImage:
                      'repeating-linear-gradient(to bottom, transparent, transparent 31px, rgba(59, 130, 246, 0.22) 31px, rgba(59, 130, 246, 0.22) 32px)',
                  }}
                >
                  {/* Given */}
                  <div className="space-y-1">
                    <p className="text-[19px] sm:text-[21px] font-bold leading-8 underline decoration-[#1E3A8A]/65 underline-offset-4">
                      Given:
                    </p>
                    <div className="pl-2 sm:pl-3 space-y-0.5 text-[17px] sm:text-[19px] leading-8">
                      {sheet.given.map((g, i) => (
                        <p key={i} className="break-words">
                          <TextbookMathText text={g} />
                        </p>
                      ))}
                    </div>
                  </div>

                  {/* Formula / Definition (Boxed Rule) */}
                  <div className="space-y-1.5">
                    <p className="text-[19px] sm:text-[21px] font-bold leading-8 underline decoration-[#1E3A8A]/65 underline-offset-4">
                      Formula / Definition:
                    </p>
                    <div className="ml-1 sm:ml-2 inline-block max-w-full rounded-lg border-[1.5px] border-[#1E3A8A]/75 bg-[#EFF6FF]/65 px-3.5 py-2 text-[17px] sm:text-[19px] leading-7 font-semibold text-[#1E3A8A]">
                      <TextbookMathText text={sheet.formulaTheorem} />
                    </div>
                  </div>

                  {/* Step-by-Step Solution (Line-by-line steps with Photomath diffs + Why This Step) */}
                  <div className="space-y-3">
                    <p className="text-[19px] sm:text-[21px] font-bold leading-8 underline decoration-[#1E3A8A]/65 underline-offset-4">
                      Step-by-Step Solution:
                    </p>
                    <div className="pl-1 sm:pl-2 space-y-3.5">
                      {visibleSteps.map((step, idx) => {
                        const prevStepLastLine =
                          idx > 0 && visibleSteps[idx - 1].lines.length > 0
                            ? visibleSteps[idx - 1].lines[visibleSteps[idx - 1].lines.length - 1]
                            : null;
                        const isWhyOpen = Boolean(openWhySteps[idx]);
                        return (
                          <div key={idx} className="space-y-1">
                            <div className="flex flex-wrap items-baseline justify-between gap-2">
                              <p className="text-[17px] sm:text-[19px] leading-8 break-words">
                                <span className="font-bold underline decoration-[#1E3A8A]/45 underline-offset-2 mr-1.5">
                                  {step.numberLabel} ({step.title}):
                                </span>
                                <TextbookMathText
                                  text={step.explanation}
                                  stackedFractions={false}
                                />
                              </p>
                              <button
                                type="button"
                                onClick={() => toggleWhyStep(idx)}
                                className="font-sans text-[11px] font-bold text-[#0F2747] bg-[#EFF6FF] hover:bg-blue-100 border border-blue-200 px-2 py-0.5 rounded-md inline-flex items-center gap-1 shrink-0"
                              >
                                <HelpCircle size={11} />
                                <span>{isWhyOpen ? 'Hide Why' : 'Why this step?'}</span>
                              </button>
                            </div>

                            {isWhyOpen && (
                              <p className="font-sans text-xs text-slate-700 bg-blue-50/90 border border-blue-200/80 rounded-lg px-3 py-2 leading-relaxed">
                                {explainStepWhy(step.title, step.explanation, result)}
                              </p>
                            )}

                            {step.lines.map((line, lIdx) => {
                              const prevLine =
                                lIdx > 0 ? step.lines[lIdx - 1] : prevStepLastLine;
                              return (
                                <div
                                  key={lIdx}
                                  className="pl-3 sm:pl-5 text-[17px] sm:text-[19px] font-semibold leading-8 overflow-x-auto whitespace-nowrap"
                                >
                                  <span className="mr-1.5">⇒</span>
                                  {renderDiffHighlightedLine(line, prevLine, 'paper')}
                                </div>
                              );
                            })}
                          </div>
                        );
                      })}
                    </div>

                    {stepRevealMode && revealedCount < sheet.steps.length && (
                      <div className="font-sans flex flex-wrap items-center gap-2 pt-2">
                        <button
                          type="button"
                          onClick={() => setRevealedCount((c) => Math.min(sheet.steps.length, c + 1))}
                          className="min-h-[38px] px-3.5 rounded-xl bg-[#0F2747] text-white text-xs font-bold inline-flex items-center gap-1.5 hover:opacity-95"
                        >
                          <Eye size={13} />
                          <span>
                            Reveal Next Step ({revealedCount}/{sheet.steps.length})
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setStepRevealMode(false)}
                          className="min-h-[38px] px-3 rounded-xl bg-blue-50 border border-blue-200 text-[#0F2747] text-xs font-bold"
                        >
                          Show All Steps
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Verification / Cross-Check */}
                  {sheet.verification.length > 0 && (
                    <div className="pt-1 space-y-1">
                      <p className="text-[19px] sm:text-[21px] font-bold leading-8 underline decoration-emerald-700/60 underline-offset-4 text-emerald-900">
                        Verification / Cross-Check:
                      </p>
                      <div className="pl-2 sm:pl-3 space-y-0.5 text-[16px] sm:text-[18px] leading-8 text-emerald-900">
                        {sheet.verification.map((v, i) => (
                          <p key={i} className="break-words">
                            <TextbookMathText text={v} />
                          </p>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Conclusion (Underlined Therefore (∴) at bottom) */}
                  <div className="pt-2 border-t border-blue-300/60 space-y-1">
                    <p className="text-[19px] sm:text-[21px] font-bold leading-8 underline decoration-[#1E3A8A]/65 underline-offset-4">
                      Conclusion:
                    </p>
                    <p className="pl-2 sm:pl-3 text-[18px] sm:text-[20px] leading-8 font-bold break-words">
                      <span className="border-b-2 border-[#1E3A8A] pb-0.5">
                        <TextbookMathText text={sheet.conclusion} />
                      </span>
                    </p>
                  </div>
                </div>
              </div>
            ) : (
              /* ==================== DARK CARD VIEW ==================== */
              sheet && (
                <div className="p-4 space-y-3.5 bg-[#0F172A] text-[#F1F5F9] select-text">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="rounded-xl p-3 bg-[#111C2E] border border-[#293950] space-y-1">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-[#73A8FF]">
                        Given:
                      </p>
                      <ul className="space-y-1 text-xs text-[#E2E8F0]">
                        {sheet.given.map((line, i) => (
                          <li key={i}>
                            • <TextbookMathText text={line} />
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div className="rounded-xl p-3 bg-[#111C2E] border border-[#73A8FF]/30 space-y-1">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-[#73A8FF]">
                        Formula / Definition:
                      </p>
                      <div className="font-mono-code text-xs font-semibold text-[#73A8FF]">
                        <TextbookMathText text={sheet.formulaTheorem} />
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#73A8FF]">
                      Step-by-Step Solution:
                    </p>
                    <ol className="space-y-2.5">
                      {visibleSteps.map((step, idx) => {
                        const prevStepLastLine =
                          idx > 0 && visibleSteps[idx - 1].lines.length > 0
                            ? visibleSteps[idx - 1].lines[visibleSteps[idx - 1].lines.length - 1]
                            : null;
                        const isWhyOpen = Boolean(openWhySteps[idx]);
                        return (
                          <li
                            key={idx}
                            className="rounded-xl p-3 bg-[#111C2E] border border-[#293950] space-y-1.5"
                          >
                            <div className="flex items-start justify-between gap-2.5">
                              <div className="flex items-start gap-2.5 min-w-0 flex-1">
                                <span className="h-5 w-5 rounded-md bg-[#19365F] text-[#73A8FF] font-mono-code text-[10px] font-bold flex items-center justify-center shrink-0 mt-0.5 tabular-nums">
                                  {String(idx + 1).padStart(2, '0')}
                                </span>
                                <div className="min-w-0 flex-1 space-y-1">
                                  <p className="text-xs sm:text-sm font-bold text-[#F1F5F9]">
                                    <TextbookMathText text={step.title} stackedFractions={false} />
                                  </p>
                                  <p className="text-xs text-[#A7B4C7] leading-relaxed">
                                    <TextbookMathText text={step.explanation} stackedFractions={false} />
                                  </p>
                                </div>
                              </div>

                              <button
                                type="button"
                                onClick={() => toggleWhyStep(idx)}
                                className="px-2 py-1 rounded-lg bg-[#17243A] border border-[#293950] text-[#73A8FF] text-[10px] font-bold inline-flex items-center gap-1 shrink-0 hover:bg-[#19365F]"
                              >
                                <HelpCircle size={11} />
                                <span>{isWhyOpen ? 'Hide Why' : 'Why?'}</span>
                              </button>
                            </div>

                            {isWhyOpen && (
                              <p className="ml-7 rounded-lg px-3 py-2 bg-[#17243A] border border-[#73A8FF]/30 text-xs text-[#E2E8F0] leading-relaxed">
                                {explainStepWhy(step.title, step.explanation, result)}
                              </p>
                            )}

                            {step.lines.length > 0 && (
                              <div className="ml-7 rounded-lg px-3 py-2 bg-[#17243A] border border-[#293950] overflow-x-auto space-y-1">
                                {step.lines.map((line, lIdx) => {
                                  const prevLine =
                                    lIdx > 0 ? step.lines[lIdx - 1] : prevStepLastLine;
                                  return (
                                    <div
                                      key={lIdx}
                                      className="font-mono-code text-xs text-[#73A8FF] whitespace-nowrap tabular-nums"
                                    >
                                      {renderDiffHighlightedLine(line, prevLine, 'dark')}
                                    </div>
                                  );
                                })}
                              </div>
                            )}
                          </li>
                        );
                      })}
                    </ol>

                    {stepRevealMode && revealedCount < sheet.steps.length && (
                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => setRevealedCount((c) => Math.min(sheet.steps.length, c + 1))}
                          className="min-h-[38px] px-3.5 rounded-xl bg-[#19365F] text-[#F1F5F9] border border-[#73A8FF]/40 text-xs font-bold inline-flex items-center gap-1.5"
                        >
                          <Eye size={13} />
                          <span>
                            Reveal Next Step ({revealedCount}/{sheet.steps.length})
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setStepRevealMode(false)}
                          className="min-h-[38px] px-3 rounded-xl bg-[#111C2E] border border-[#293950] text-[#A7B4C7] text-xs font-bold"
                        >
                          Show All Steps
                        </button>
                      </div>
                    )}
                  </div>

                  {sheet.verification.length > 0 && (
                    <div className="rounded-xl p-3 bg-[#111C2E] border border-emerald-700/50 space-y-1">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-300 flex items-center gap-1.5">
                        <ShieldCheck size={13} />
                        <span>Verification / Cross-Check:</span>
                      </p>
                      <ul className="space-y-1 text-xs text-emerald-100/90">
                        {sheet.verification.map((v, i) => (
                          <li key={i}>
                            <TextbookMathText text={v} />
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  <div className="rounded-xl p-3 bg-emerald-950/45 border border-emerald-700/70 space-y-1">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-300">
                      Conclusion:
                    </p>
                    <p className="text-xs sm:text-sm font-bold text-emerald-100">
                      <TextbookMathText text={sheet.conclusion} />
                    </p>
                  </div>
                </div>
              )
            )}

            {/* Supporting Matrices, Tables & Traces inside Section 1 */}
            {hasSupportingVisuals && (
              <div
                className={`p-4 border-t space-y-4 ${
                  isPaper
                    ? 'bg-[#F8FAFF] border-blue-200/80 text-[#1E3A8A]'
                    : 'bg-[#111C2E] border-[#293950] text-[#F1F5F9]'
                }`}
              >
                {/* Matrix with proper square brackets */}
                {result.resultMatrix && (
                  <div className="space-y-2">
                    <p
                      className={`text-xs font-bold uppercase tracking-wider ${
                        isPaper ? 'text-[#1E3A8A]/80' : 'text-[#A7B4C7]'
                      }`}
                    >
                      Result Matrix
                    </p>
                    <div className="overflow-x-auto">
                      <div
                        className={`inline-flex items-stretch p-2 rounded-xl border ${
                          isPaper
                            ? 'bg-white border-blue-200 text-[#1E3A8A]'
                            : 'bg-[#17243A] border-[#293950] text-[#73A8FF]'
                        }`}
                      >
                        <span
                          aria-hidden="true"
                          className="w-2 border-l-2 border-t-2 border-b-2 border-current rounded-l-xs"
                        />
                        <div
                          className="grid gap-x-3 gap-y-1.5 px-2.5 py-1 text-center font-mono-code text-xs sm:text-sm font-bold tabular-nums"
                          style={{
                            gridTemplateColumns: `repeat(${result.resultMatrix[0]?.length ?? 2}, minmax(38px, auto))`,
                          }}
                        >
                          {result.resultMatrix.flatMap((row, r) =>
                            row.map((cell, c) => (
                              <span key={`${r}-${c}`}>
                                <TextbookMathText text={cell} />
                              </span>
                            ))
                          )}
                        </div>
                        <span
                          aria-hidden="true"
                          className="w-2 border-r-2 border-t-2 border-b-2 border-current rounded-r-xs"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {/* Truth Table */}
                {result.truthTable && (
                  <div
                    className={`rounded-xl border overflow-hidden ${
                      isPaper
                        ? 'border-blue-200 bg-white'
                        : 'border-[#293950] bg-[#17243A]'
                    }`}
                  >
                    <div
                      className={`px-3.5 py-2 border-b flex items-center justify-between text-xs ${
                        isPaper
                          ? 'border-blue-100 text-[#1E3A8A]'
                          : 'border-[#293950] text-[#F1F5F9]'
                      }`}
                    >
                      <span className="font-bold">Truth Table</span>
                      <span className="font-mono-code opacity-80">
                        {result.truthTable.rows.length} rows
                      </span>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-center border-collapse font-mono-code text-xs tabular-nums">
                        <thead
                          className={
                            isPaper ? 'bg-[#1E3A8A] text-white' : 'bg-[#19365F] text-white'
                          }
                        >
                          <tr>
                            {result.truthTable.headers.map((h, i) => (
                              <th key={i} className="px-3 py-2 font-bold whitespace-nowrap">
                                {h}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody
                          className={
                            isPaper
                              ? 'divide-y divide-blue-100'
                              : 'divide-y divide-[#293950]'
                          }
                        >
                          {result.truthTable.rows.map((row, rIdx) => {
                            const lastIdx = row.length - 1;
                            return (
                              <tr key={rIdx}>
                                {row.map((cell, cIdx) => {
                                  const isOut = cIdx === lastIdx;
                                  const isTrue = cell === 'T' || cell === '1';
                                  return (
                                    <td
                                      key={cIdx}
                                      className={`px-3 py-2 ${
                                        isOut
                                          ? isTrue
                                            ? isPaper
                                              ? 'font-bold text-emerald-700 bg-emerald-50/75'
                                              : 'font-bold text-emerald-300 bg-emerald-950/35'
                                            : isPaper
                                              ? 'font-bold text-rose-700 bg-rose-50/60'
                                              : 'font-bold text-rose-300 bg-rose-950/25'
                                          : isPaper
                                            ? 'text-[#1E3A8A]'
                                            : 'text-[#F1F5F9]'
                                      }`}
                                    >
                                      {cell}
                                    </td>
                                  );
                                })}
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {/* Adjacency Matrix Table */}
                {result.adjacencyTable && (
                  <div
                    className={`rounded-xl border overflow-hidden ${
                      isPaper
                        ? 'border-blue-200 bg-white'
                        : 'border-[#293950] bg-[#17243A]'
                    }`}
                  >
                    <div
                      className={`px-3.5 py-2 border-b text-xs font-bold ${
                        isPaper
                          ? 'border-blue-100 text-[#1E3A8A]'
                          : 'border-[#293950] text-[#F1F5F9]'
                      }`}
                    >
                      Adjacency Matrix A[i][j]
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-center border-collapse font-mono-code text-xs tabular-nums">
                        <thead
                          className={
                            isPaper ? 'bg-[#1E3A8A] text-white' : 'bg-[#19365F] text-white'
                          }
                        >
                          <tr>
                            <th className="px-3 py-2">Vertex</th>
                            {result.adjacencyTable.vertices.map((v) => (
                              <th key={v} className="px-3 py-2 font-bold">
                                {v}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody
                          className={
                            isPaper
                              ? 'divide-y divide-blue-100'
                              : 'divide-y divide-[#293950]'
                          }
                        >
                          {result.adjacencyTable.matrix.map((row, rIdx) => (
                            <tr key={rIdx}>
                              <td
                                className={`px-3 py-2 font-bold ${
                                  isPaper
                                    ? 'text-[#1E3A8A] bg-blue-50/70'
                                    : 'text-[#73A8FF] bg-[#111C2E]'
                                }`}
                              >
                                {result.adjacencyTable!.vertices[rIdx]}
                              </td>
                              {row.map((val, cIdx) => (
                                <td
                                  key={cIdx}
                                  className={`px-3 py-2 ${
                                    val > 0
                                      ? isPaper
                                        ? 'font-bold text-emerald-700'
                                        : 'font-bold text-emerald-300'
                                      : isPaper
                                        ? 'text-slate-400'
                                        : 'text-slate-500'
                                  }`}
                                >
                                  {val}
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {/* BFS / DFS Traversal Trace */}
                {result.traversalTrace && (
                  <div
                    className={`rounded-xl border overflow-hidden ${
                      isPaper
                        ? 'border-blue-200 bg-white'
                        : 'border-[#293950] bg-[#17243A]'
                    }`}
                  >
                    <div
                      className={`px-3.5 py-2 border-b flex items-center justify-between text-xs ${
                        isPaper
                          ? 'border-blue-100 text-[#1E3A8A]'
                          : 'border-[#293950] text-[#F1F5F9]'
                      }`}
                    >
                      <span className="font-bold">
                        {result.traversalTrace.mode.toUpperCase()} Step-by-Step Trace
                      </span>
                      <span
                        className={`font-mono-code font-bold ${
                          isPaper ? 'text-emerald-700' : 'text-emerald-300'
                        }`}
                      >
                        {result.traversalTrace.order.join(' → ')}
                      </span>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead
                          className={`${
                            isPaper ? 'bg-[#1E3A8A]' : 'bg-[#19365F]'
                          } text-white font-mono-code`}
                        >
                          <tr>
                            <th className="px-3 py-2">Step</th>
                            <th className="px-3 py-2">Current</th>
                            <th className="px-3 py-2">Action</th>
                            <th className="px-3 py-2">
                              {result.traversalTrace.mode === 'bfs' ? 'Queue' : 'Stack'}
                            </th>
                            <th className="px-3 py-2">Visited</th>
                          </tr>
                        </thead>
                        <tbody
                          className={`font-mono-code ${
                            isPaper
                              ? 'divide-y divide-blue-100'
                              : 'divide-y divide-[#293950]'
                          }`}
                        >
                          {result.traversalTrace.rows.map((r) => (
                            <tr key={r.step}>
                              <td className="px-3 py-2 opacity-75">{r.step}</td>
                              <td
                                className={`px-3 py-2 font-bold ${
                                  isPaper ? 'text-[#1E3A8A]' : 'text-[#73A8FF]'
                                }`}
                              >
                                {r.current}
                              </td>
                              <td
                                className={`px-3 py-2 font-sans ${
                                  isPaper ? 'text-[#1E3A8A]' : 'text-[#F1F5F9]'
                                }`}
                              >
                                {r.action}
                              </td>
                              <td className="px-3 py-2 opacity-85">{r.containerState}</td>
                              <td
                                className={`px-3 py-2 font-semibold ${
                                  isPaper ? 'text-emerald-700' : 'text-emerald-300'
                                }`}
                              >
                                {r.visitedOrder}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {/* Simplex Tableaus */}
                {result.simplexTableaus && result.simplexTableaus.length > 0 && (
                  <div className="space-y-2.5">
                    <p
                      className={`text-xs font-bold uppercase tracking-wider ${
                        isPaper ? 'text-[#1E3A8A]/80' : 'text-[#A7B4C7]'
                      }`}
                    >
                      Simplex Iteration Tableaus
                    </p>
                    {result.simplexTableaus.map((tab) => (
                      <div
                        key={tab.iteration}
                        className={`rounded-xl border overflow-hidden ${
                          isPaper
                            ? 'border-blue-200 bg-white'
                            : 'border-[#293950] bg-[#17243A]'
                        }`}
                      >
                        <div
                          className={`px-3.5 py-2 border-b text-xs font-bold ${
                            isPaper
                              ? 'border-blue-100 text-[#1E3A8A]'
                              : 'border-[#293950] text-[#F1F5F9]'
                          }`}
                        >
                          {tab.title}
                        </div>
                        <div className="overflow-x-auto">
                          <table className="w-full text-center border-collapse font-mono-code text-xs tabular-nums">
                            <thead
                              className={
                                isPaper
                                  ? 'bg-[#1E3A8A] text-white'
                                  : 'bg-[#19365F] text-white'
                              }
                            >
                              <tr>
                                <th className="px-2.5 py-1.5">Basic</th>
                                {tab.colHeaders.map((h) => (
                                  <th key={h} className="px-2.5 py-1.5">
                                    {h}
                                  </th>
                                ))}
                                <th className="px-2.5 py-1.5">RHS</th>
                              </tr>
                            </thead>
                            <tbody
                              className={
                                isPaper
                                  ? 'divide-y divide-blue-100'
                                  : 'divide-y divide-[#293950]'
                              }
                            >
                              {tab.rows.map((row, rIdx) => (
                                <tr key={rIdx}>
                                  <td
                                    className={`px-2.5 py-1.5 font-bold ${
                                      isPaper ? 'text-[#1E3A8A]' : 'text-[#73A8FF]'
                                    }`}
                                  >
                                    {tab.basicVars[rIdx]}
                                  </td>
                                  {row.map((val, cIdx) => (
                                    <td
                                      key={cIdx}
                                      className={`px-2.5 py-1.5 ${
                                        tab.pivotRow === rIdx && tab.pivotCol === cIdx
                                          ? isPaper
                                            ? 'font-bold bg-amber-100 text-amber-900'
                                            : 'font-bold bg-amber-900/40 text-amber-200'
                                          : isPaper
                                            ? 'text-[#1E3A8A]'
                                            : 'text-[#F1F5F9]'
                                      }`}
                                    >
                                      {formatMathNumber(val, true)}
                                    </td>
                                  ))}
                                  <td className="px-2.5 py-1.5 font-semibold">
                                    {formatMathNumber(tab.rhs[rIdx], true)}
                                  </td>
                                </tr>
                              ))}
                              <tr
                                className={`font-bold ${
                                  isPaper ? 'bg-blue-50/75' : 'bg-[#111C2E]'
                                }`}
                              >
                                <td
                                  className={`px-2.5 py-1.5 ${
                                    isPaper ? 'text-[#1E3A8A]' : 'text-[#73A8FF]'
                                  }`}
                                >
                                  Z
                                </td>
                                {tab.zRow.map((val, cIdx) => (
                                  <td key={cIdx} className="px-2.5 py-1.5">
                                    {formatMathNumber(val, true)}
                                  </td>
                                ))}
                                <td
                                  className={`px-2.5 py-1.5 ${
                                    isPaper ? 'text-emerald-700' : 'text-emerald-300'
                                  }`}
                                >
                                  {formatMathNumber(tab.zRhs, true)}
                                </td>
                              </tr>
                            </tbody>
                          </table>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Gradient Descent Iterations Table */}
                {result.gradientRows && result.gradientRows.length > 0 && (
                  <div
                    className={`rounded-xl border overflow-hidden ${
                      isPaper
                        ? 'border-blue-200 bg-white'
                        : 'border-[#293950] bg-[#17243A]'
                    }`}
                  >
                    <div
                      className={`px-3.5 py-2 border-b text-xs font-bold ${
                        isPaper
                          ? 'border-blue-100 text-[#1E3A8A]'
                          : 'border-[#293950] text-[#F1F5F9]'
                      }`}
                    >
                      Gradient Descent Update Trajectory
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-center border-collapse font-mono-code text-xs tabular-nums">
                        <thead
                          className={
                            isPaper ? 'bg-[#1E3A8A] text-white' : 'bg-[#19365F] text-white'
                          }
                        >
                          <tr>
                            <th className="px-3 py-2">k</th>
                            <th className="px-3 py-2">{result.gradientVarName ?? 'x'}_k</th>
                            <th className="px-3 py-2">Loss / Value</th>
                            <th className="px-3 py-2">Gradient</th>
                            <th className="px-3 py-2">
                              {result.gradientVarName ?? 'x'}_(k+1)
                            </th>
                          </tr>
                        </thead>
                        <tbody
                          className={
                            isPaper
                              ? 'divide-y divide-blue-100'
                              : 'divide-y divide-[#293950]'
                          }
                        >
                          {result.gradientRows.map((row) => (
                            <tr key={row.k}>
                              <td className="px-3 py-2 opacity-75">{row.k}</td>
                              <td className="px-3 py-2">{row.x}</td>
                              <td className="px-3 py-2 opacity-85">{row.fx}</td>
                              <td className="px-3 py-2 opacity-85">{row.grad}</td>
                              <td
                                className={`px-3 py-2 font-bold ${
                                  isPaper ? 'text-emerald-700' : 'text-emerald-300'
                                }`}
                              >
                                {row.nextX}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {/* Statistical Summary Grid */}
                {result.statsSummary && (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {result.statsSummary.map((item) => (
                      <div
                        key={item.label}
                        className={`rounded-xl p-2.5 border ${
                          isPaper
                            ? 'bg-white border-blue-200 text-[#1E3A8A]'
                            : 'bg-[#17243A] border-[#293950]'
                        }`}
                      >
                        <p
                          className={`text-[11px] font-medium ${
                            isPaper ? 'text-[#1E3A8A]/75' : 'text-[#A7B4C7]'
                          }`}
                        >
                          {item.label}
                        </p>
                        <p
                          className={`font-mono-code text-xs sm:text-sm font-bold tabular-nums ${
                            isPaper ? 'text-[#1E3A8A]' : 'text-[#73A8FF]'
                          }`}
                        >
                          {item.value}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </section>

          {/* ==================== INTERACTIVE GRAPH & PARAMETER SIMULATOR ==================== */}
          {result.visualModel && (
            <section
              aria-label="Interactive Graph and Parameter Simulator"
              className="bg-white dark:bg-[#17243A] rounded-2xl p-4 sm:p-5 border border-slate-200/90 dark:border-[#293950] shadow-xs"
            >
              <InteractiveMathVisualizer model={result.visualModel} />
            </section>
          )}

          {/* ==================== CHECK MY ANSWER & PRACTICE SIMILAR ==================== */}
          <section
            aria-label="Check My Answer and Practice Similar Problem"
            className="bg-white dark:bg-[#17243A] rounded-2xl p-4 sm:p-5 border border-slate-200/90 dark:border-[#293950] shadow-xs space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-xs sm:text-sm font-bold text-[#0F2747] dark:text-[#F1F5F9]">
                  Check My Answer
                </p>
                <p className="text-[11px] text-slate-500 dark:text-[#A7B4C7]">
                  Enter your own computed value or verdict to verify offline
                </p>
              </div>
              {onTrySamplePrompt && (
                <button
                  type="button"
                  onClick={() => onTrySamplePrompt(generateSimilarProblem(result))}
                  className="min-h-[38px] px-3 rounded-xl bg-[#EBF1F9] dark:bg-[#111C2E] border border-blue-200/80 dark:border-[#293950] text-[#0F2747] dark:text-[#73A8FF] text-xs font-bold inline-flex items-center gap-1.5 hover:bg-blue-100/70 dark:hover:bg-[#19365F] active:scale-95 transition-all whitespace-nowrap shrink-0"
                >
                  <RefreshCw size={13} />
                  <span>Practice Similar Problem</span>
                </button>
              )}
            </div>

            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={attemptInput}
                onChange={(e) => {
                  setAttemptInput(e.target.value);
                  if (attemptFeedback) setAttemptFeedback(null);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleGradeAttempt();
                  }
                }}
                placeholder="Type your answer (e.g. x = 2, 3 or Yes or 14)..."
                className="flex-1 min-h-[44px] px-3.5 rounded-xl bg-[#F6F8FC] dark:bg-[#111C2E] border border-slate-200 dark:border-[#293950] text-xs sm:text-sm text-slate-900 dark:text-[#F1F5F9] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0F2747] dark:focus:ring-[#73A8FF]"
              />
              <button
                type="button"
                onClick={handleGradeAttempt}
                className="min-h-[44px] px-4 rounded-xl bg-[#0F2747] dark:bg-[#19365F] text-white dark:text-[#F1F5F9] text-xs font-bold inline-flex items-center justify-center gap-1.5 hover:opacity-95 active:scale-95 transition-all whitespace-nowrap shrink-0"
              >
                <CheckCircle2 size={14} />
                <span>Check Answer</span>
              </button>
            </div>

            {attemptFeedback && (
              <div
                className={`rounded-xl px-3.5 py-2.5 border text-xs font-semibold leading-relaxed ${
                  attemptFeedback.matched
                    ? 'bg-emerald-50/90 dark:bg-emerald-950/35 border-emerald-200 dark:border-emerald-800/70 text-emerald-900 dark:text-emerald-200'
                    : 'bg-amber-50/90 dark:bg-amber-950/35 border-amber-200 dark:border-amber-800/70 text-amber-900 dark:text-amber-200'
                }`}
              >
                {attemptFeedback.feedback}
              </div>
            )}
          </section>

          {/* ==================== SECTION 2: CONCEPT & EXAM TIP EXPLAINER ==================== */}
          <section
            aria-label="Section 2: Concept and Exam Tip Explainer"
            className="bg-white dark:bg-[#17243A] rounded-2xl border border-slate-200/90 dark:border-[#293950] shadow-xs overflow-hidden"
          >
            <div className="px-4 py-3 bg-[#EBF1F9]/75 dark:bg-[#111C2E] border-b border-slate-200/80 dark:border-[#293950] flex items-start gap-2.5">
              <div className="h-8 w-8 rounded-xl bg-[#0F2747] dark:bg-[#19365F] text-white dark:text-[#73A8FF] flex items-center justify-center shrink-0 mt-0.5">
                <BookOpen size={15} />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#0F2747] dark:text-[#73A8FF]">
                  Section 2 · Concept &amp; Exam Tip Explainer
                </p>
                <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-[#F1F5F9]">
                  {explainer.title}
                </h3>
                <p className="text-[11px] font-medium text-slate-600 dark:text-[#A7B4C7]">
                  {explainer.unitLabel} · {explainer.subtopicLabel}
                </p>
              </div>
            </div>

            <div className="p-4 sm:p-5 space-y-3.5">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {/* Definition */}
                <div className="rounded-xl p-3.5 bg-[#F6F8FC] dark:bg-[#111C2E] border border-slate-200/70 dark:border-[#293950] space-y-1.5">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#0F2747] dark:text-[#73A8FF] flex items-center gap-1.5">
                    <BookOpen size={13} />
                    <span>Definition</span>
                  </p>
                  <p className="text-xs sm:text-[13px] text-slate-700 dark:text-[#E2E8F0] leading-relaxed select-text">
                    {explainer.definition}
                  </p>
                </div>

                {/* Why It Works */}
                <div className="rounded-xl p-3.5 bg-[#F6F8FC] dark:bg-[#111C2E] border border-slate-200/70 dark:border-[#293950] space-y-1.5">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#0F2747] dark:text-[#73A8FF] flex items-center gap-1.5">
                    <Lightbulb size={13} />
                    <span>Why It Works</span>
                  </p>
                  <p className="text-xs sm:text-[13px] text-slate-700 dark:text-[#E2E8F0] leading-relaxed select-text">
                    {explainer.whyItWorks}
                  </p>
                </div>

                {/* How to Recognize in FWU Exams */}
                <div className="rounded-xl p-3.5 bg-[#F6F8FC] dark:bg-[#111C2E] border border-slate-200/70 dark:border-[#293950] space-y-1.5">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#0F2747] dark:text-[#73A8FF] flex items-center gap-1.5">
                    <Compass size={13} />
                    <span>How to Recognize This Question in FWU Exams</span>
                  </p>
                  <p className="text-xs sm:text-[13px] text-slate-700 dark:text-[#E2E8F0] leading-relaxed select-text">
                    {explainer.howToRecognize}
                  </p>
                </div>

                {/* Common Exam Mistakes */}
                <div className="rounded-xl p-3.5 bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200/80 dark:border-amber-800/50 space-y-1.5">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-amber-800 dark:text-amber-300 flex items-center gap-1.5">
                    <AlertTriangle size={13} />
                    <span>Common Exam Mistakes to Avoid</span>
                  </p>
                  <ul className="space-y-1.5 text-xs sm:text-[13px] text-amber-950 dark:text-amber-100 leading-relaxed select-text">
                    {explainer.commonMistakes.map((mistake, idx) => (
                      <li key={idx} className="flex items-start gap-1.5">
                        <span className="font-bold text-amber-700 dark:text-amber-300">•</span>
                        <span>{mistake}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {sheet?.examTip && (
                <div className="rounded-xl p-3.5 bg-[#EBF1F9]/70 dark:bg-[#111C2E] border border-blue-200/80 dark:border-[#293950] flex items-start gap-2.5">
                  <Lightbulb
                    size={15}
                    className="text-[#0F2747] dark:text-[#73A8FF] shrink-0 mt-0.5"
                  />
                  <div className="space-y-0.5 text-xs sm:text-[13px] text-slate-800 dark:text-[#E2E8F0] select-text">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#0F2747] dark:text-[#73A8FF]">
                      FWU Exam Writing Tip
                    </p>
                    <p className="leading-relaxed">{sheet.examTip}</p>
                  </div>
                </div>
              )}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
