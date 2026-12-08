import {
  Bookmark,
  BookOpen,
  Camera,
  ChevronDown,
  ChevronUp,
  Keyboard,
  PenTool,
  Play,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  BCAM112_SYLLABUS_EXAM_BANK,
  type BcamExamQuestionItem,
  type BcamUnitId,
} from '../../data/bcam112ExamBank';
import {
  deleteNotebookEntry,
  loadSavedNotebooks,
  normalizeAndRepairMathInput,
  readAndSolveUniversalMath,
  saveNotebookEntry,
  type ApexMathReadResult,
  type SavedNotebookEntry,
} from '../../utils/universalMathReader';
import { DrawMathCanvas } from './DrawMathCanvas';
import { ExamWorkspaceView } from './ExamWorkspaceView';
import { MathKeypad } from './MathKeypad';
import { PhotoScanPanel } from './PhotoScanPanel';

const UNIVERSAL_EXAMPLES = [
  'Find the eigenvalues and eigenvectors of matrix A = [[4, 1], [2, 3]].',
  'Check whether relation R = {(1,1), (2,2), (3,3), (1,2), (2,1)} on S = {1, 2, 3} is reflexive, symmetric, antisymmetric, transitive, and an equivalence relation.',
  'Maximize Z = 3x + 5y subject to x + 2y <= 10, 2x + y <= 12, x >= 0, y >= 0 using graphical method.',
  'Perform BFS traversal starting from vertex A on graph V = {A, B, C, D, E, F} with edges A-B, A-C, B-D, B-E, C-F.',
  'Solve the recurrence relation a_n = 5a_{n-1} - 6a_{n-2} with a_0 = 1, a_1 = 4.',
  'Compute the cross product a x b and area of parallelogram for a = 2i - j + 3k and b = i + 4j - 2k.',
  'Perform 4 iterations of Gradient Descent on f(x) = x^2 - 6x + 10 starting at x0 = 0 with learning rate alpha = 0.2.',
  'int(x^2 + cos(x), x, 0, pi)',
];

const UNIT_FILTERS: Array<{ id: 'all' | Exclude<BcamUnitId, 'general'>; label: string }> = [
  { id: 'all', label: 'All Units (66)' },
  { id: 'unit1', label: 'Unit I · Logic & Sets' },
  { id: 'unit2', label: 'Unit II · Linear Algebra' },
  { id: 'unit3', label: 'Unit III · Combinatorics' },
  { id: 'unit4', label: 'Unit IV · Graph Theory' },
  { id: 'unit5', label: 'Unit V · Vector Space' },
  { id: 'unit6', label: 'Unit VI · Optimization' },
];

type InputToolMode = 'none' | 'keypad' | 'photo' | 'draw' | 'notebooks';

interface UniversalSolverTabProps {
  expression: string;
  onChangeExpression: (next: string) => void;
  onOpenFormulas: () => void;
  onOpenUnitTab?: (unitTab: Exclude<BcamUnitId, 'general'>) => void;
  autoSolveSignal?: number;
}

export function UniversalSolverTab({
  expression,
  onChangeExpression,
  onOpenFormulas,
  onOpenUnitTab,
  autoSolveSignal = 0,
}: UniversalSolverTabProps) {
  const [exampleIdx, setExampleIdx] = useState(0);
  const [activeTool, setActiveTool] = useState<InputToolMode>('none');
  const [isSolvedView, setIsSolvedView] = useState(autoSolveSignal > 0);
  const [solvedQuestion, setSolvedQuestion] = useState(expression);
  const [solvedResult, setSolvedResult] = useState<ApexMathReadResult | null>(() =>
    autoSolveSignal > 0 && expression.trim()
      ? readAndSolveUniversalMath(expression)
      : null
  );
  const [savedNotebooks, setSavedNotebooks] = useState<SavedNotebookEntry[]>(() =>
    loadSavedNotebooks()
  );

  // Syllabus Question Bank state
  const [unitFilter, setUnitFilter] = useState<'all' | Exclude<BcamUnitId, 'general'>>('all');
  const [bankSearch, setBankSearch] = useState('');
  const [bankExpanded, setBankExpanded] = useState(true);

  const inputRef = useRef<HTMLTextAreaElement | null>(null);
  const lastSignalRef = useRef(autoSolveSignal);

  useEffect(() => {
    if (autoSolveSignal > 0 && autoSolveSignal !== lastSignalRef.current) {
      lastSignalRef.current = autoSolveSignal;
      const q = expression.trim();
      if (q) {
        setSolvedQuestion(q);
        setSolvedResult(readAndSolveUniversalMath(q));
        setActiveTool('none');
        setIsSolvedView(true);
      }
    }
  }, [autoSolveSignal, expression]);

  const liveRepair = useMemo(
    () => normalizeAndRepairMathInput(expression),
    [expression]
  );

  const filteredQuestions = useMemo(() => {
    const qLower = bankSearch.trim().toLowerCase();
    return BCAM112_SYLLABUS_EXAM_BANK.filter((item) => {
      if (unitFilter !== 'all' && item.unitId !== unitFilter) return false;
      if (!qLower) return true;
      return (
        item.title.toLowerCase().includes(qLower) ||
        item.subtopic.toLowerCase().includes(qLower) ||
        item.questionText.toLowerCase().includes(qLower)
      );
    });
  }, [unitFilter, bankSearch]);

  const executeSolve = (textToSolve: string, preferredMethodId?: string) => {
    const trimmed = textToSolve.trim();
    const res = readAndSolveUniversalMath(trimmed, preferredMethodId);
    setSolvedQuestion(trimmed || expression);
    setSolvedResult(res);
    setActiveTool('none');
    setIsSolvedView(true);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleLoadExample = () => {
    const nextIdx = (exampleIdx + 1) % UNIVERSAL_EXAMPLES.length;
    setExampleIdx(nextIdx);
    onChangeExpression(UNIVERSAL_EXAMPLES[nextIdx]);
  };

  const handlePickBankQuestion = (item: BcamExamQuestionItem) => {
    onChangeExpression(item.questionText);
    executeSolve(item.questionText);
  };

  const handleEditQuestion = (openKeypad = false) => {
    setIsSolvedView(false);
    setActiveTool(openKeypad ? 'keypad' : 'none');
    requestAnimationFrame(() => {
      inputRef.current?.focus();
    });
  };

  const handleNewProblem = () => {
    onChangeExpression('');
    setSolvedResult(null);
    setIsSolvedView(false);
    setActiveTool('none');
    requestAnimationFrame(() => {
      inputRef.current?.focus();
    });
  };

  const handleSaveCurrentNotebook = () => {
    if (!solvedResult || !solvedResult.ok) return;
    const next = saveNotebookEntry({
      question: solvedQuestion,
      finalAnswer: solvedResult.finalAnswer,
      unitLabel: solvedResult.conceptExplainer.unitLabel,
      subtopicLabel: solvedResult.subtopicLabel,
    });
    setSavedNotebooks(next);
  };

  const isCurrentSaved = useMemo(
    () => savedNotebooks.some((item) => item.question === solvedQuestion),
    [savedNotebooks, solvedQuestion]
  );

  const handleInsert = (token: string, cursorBack = 0) => {
    const el = inputRef.current;
    if (!el) {
      onChangeExpression(`${expression}${token}`);
      return;
    }
    const start = el.selectionStart ?? expression.length;
    const end = el.selectionEnd ?? expression.length;
    const next = expression.slice(0, start) + token + expression.slice(end);
    onChangeExpression(next);

    const nextCaret = Math.max(0, start + token.length - cursorBack);
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(nextCaret, nextCaret);
    });
  };

  const handleBackspace = () => {
    const el = inputRef.current;
    if (!el) {
      onChangeExpression(expression.slice(0, -1));
      return;
    }
    const start = el.selectionStart ?? expression.length;
    const end = el.selectionEnd ?? expression.length;
    if (start !== end) {
      const next = expression.slice(0, start) + expression.slice(end);
      onChangeExpression(next);
      requestAnimationFrame(() => {
        el.focus();
        el.setSelectionRange(start, start);
      });
      return;
    }
    if (start === 0) return;
    const next = expression.slice(0, start - 1) + expression.slice(start);
    onChangeExpression(next);
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(start - 1, start - 1);
    });
  };

  const toggleTool = (tool: Exclude<InputToolMode, 'none'>) => {
    setActiveTool((prev) => (prev === tool ? 'none' : tool));
  };

  if (isSolvedView && solvedResult) {
    return (
      <ExamWorkspaceView
        questionText={solvedQuestion}
        result={solvedResult}
        onEditQuestion={handleEditQuestion}
        onNewProblem={handleNewProblem}
        onOpenUnitTab={onOpenUnitTab}
        onSwitchMethod={(methodId) => executeSolve(solvedQuestion, methodId)}
        onSaveNotebook={handleSaveCurrentNotebook}
        isSavedInNotebook={isCurrentSaved}
        onTrySamplePrompt={(samplePrompt) => {
          onChangeExpression(samplePrompt);
          executeSolve(samplePrompt);
        }}
      />
    );
  }

  return (
    <div className="space-y-4">
      {/* Multi-Modal Apex Math Solver Input Card */}
      <section className="bg-white dark:bg-[#17243A] rounded-2xl p-4 sm:p-5 border border-slate-200/80 dark:border-[#293950] shadow-xs space-y-3.5">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0">
            <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-[#F1F5F9]">
              Apex Math Solver &amp; Handwritten Tutor
            </h2>
            <p className="text-xs text-slate-500 dark:text-[#A7B4C7]">
              Type English/LaTeX/Nepali digits (०-९), scan a photo, or draw equations — 100% offline across Units I–VI
            </p>
          </div>

          <button
            type="button"
            onClick={onOpenFormulas}
            className="min-h-[38px] px-3 rounded-xl bg-[#F6F8FC] dark:bg-[#111C2E] border border-slate-200/80 dark:border-[#293950] text-[#0F2747] dark:text-[#73A8FF] text-xs font-bold inline-flex items-center gap-1.5 hover:bg-slate-100 dark:hover:bg-[#19365F] whitespace-nowrap shrink-0"
          >
            <BookOpen size={13} />
            <span>All Formulas</span>
          </button>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="universal-math-input"
            className="text-xs font-semibold text-slate-700 dark:text-[#F1F5F9]"
          >
            Exam Problem / LaTeX / Equation
          </label>
          <textarea
            ref={inputRef}
            id="universal-math-input"
            rows={3}
            value={expression}
            onChange={(e) => onChangeExpression(e.target.value)}
            onKeyDown={(e) => {
              if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
                e.preventDefault();
                executeSolve(expression);
              }
            }}
            placeholder="Paste or type any FWU exam question, LaTeX (e.g. \frac{x^2-4}{x-2}), or Nepali numerals (x^2 - ५x + ६ = ०)..."
            className="w-full px-3.5 py-3 rounded-xl bg-[#F6F8FC] dark:bg-[#111C2E] border border-slate-200 dark:border-[#293950] text-sm text-slate-900 dark:text-[#F1F5F9] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0F2747] dark:focus:ring-[#73A8FF] select-text resize-y leading-relaxed"
          />
          {liveRepair.repairsApplied.length > 0 && (
            <p className="text-[11px] font-medium text-amber-700 dark:text-amber-300">
              Smart Auto-Repair ready ({liveRepair.repairsApplied.join(', ')}):{' '}
              <span className="font-mono-code font-semibold">{liveRepair.cleaned}</span>
            </p>
          )}
        </div>

        {/* Multi-Modal Action Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => executeSolve(expression)}
              className="min-h-[44px] px-4 rounded-xl bg-[#0F2747] dark:bg-[#19365F] text-white dark:text-[#F1F5F9] text-xs sm:text-sm font-bold inline-flex items-center gap-2 hover:opacity-95 active:scale-95 transition-all whitespace-nowrap shrink-0 shadow-xs"
            >
              <Play size={14} fill="currentColor" />
              <span>Solve Step-by-Step</span>
            </button>

            <button
              type="button"
              onClick={() => toggleTool('photo')}
              aria-expanded={activeTool === 'photo'}
              className={`min-h-[44px] px-3.5 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 transition-all whitespace-nowrap shrink-0 ${
                activeTool === 'photo'
                  ? 'bg-[#EBF1F9] dark:bg-[#19365F] border-blue-200 dark:border-[#73A8FF]/40 text-[#0F2747] dark:text-[#73A8FF]'
                  : 'bg-[#F6F8FC] dark:bg-[#111C2E] border-slate-200/80 dark:border-[#293950] text-slate-700 dark:text-[#A7B4C7]'
              }`}
            >
              <Camera size={14} />
              <span>Scan Photo</span>
            </button>

            <button
              type="button"
              onClick={() => toggleTool('draw')}
              aria-expanded={activeTool === 'draw'}
              className={`min-h-[44px] px-3.5 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 transition-all whitespace-nowrap shrink-0 ${
                activeTool === 'draw'
                  ? 'bg-[#EBF1F9] dark:bg-[#19365F] border-blue-200 dark:border-[#73A8FF]/40 text-[#0F2747] dark:text-[#73A8FF]'
                  : 'bg-[#F6F8FC] dark:bg-[#111C2E] border-slate-200/80 dark:border-[#293950] text-slate-700 dark:text-[#A7B4C7]'
              }`}
            >
              <PenTool size={14} />
              <span>Draw Equation</span>
            </button>

            <button
              type="button"
              onClick={() => toggleTool('keypad')}
              aria-expanded={activeTool === 'keypad'}
              className={`min-h-[44px] px-3.5 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 transition-all whitespace-nowrap shrink-0 ${
                activeTool === 'keypad'
                  ? 'bg-[#EBF1F9] dark:bg-[#19365F] border-blue-200 dark:border-[#73A8FF]/40 text-[#0F2747] dark:text-[#73A8FF]'
                  : 'bg-[#F6F8FC] dark:bg-[#111C2E] border-slate-200/80 dark:border-[#293950] text-slate-700 dark:text-[#A7B4C7]'
              }`}
            >
              <Keyboard size={14} />
              <span>Keypad</span>
            </button>

            <button
              type="button"
              onClick={() => toggleTool('notebooks')}
              aria-expanded={activeTool === 'notebooks'}
              className={`min-h-[44px] px-3.5 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 transition-all whitespace-nowrap shrink-0 ${
                activeTool === 'notebooks'
                  ? 'bg-[#EBF1F9] dark:bg-[#19365F] border-blue-200 dark:border-[#73A8FF]/40 text-[#0F2747] dark:text-[#73A8FF]'
                  : 'bg-[#F6F8FC] dark:bg-[#111C2E] border-slate-200/80 dark:border-[#293950] text-slate-700 dark:text-[#A7B4C7]'
              }`}
            >
              <Bookmark size={14} />
              <span>Notebooks ({savedNotebooks.length})</span>
            </button>

            <button
              type="button"
              onClick={handleLoadExample}
              className="min-h-[44px] px-3.5 rounded-xl bg-[#F6F8FC] dark:bg-[#111C2E] border border-slate-200/80 dark:border-[#293950] text-[#0F2747] dark:text-[#73A8FF] text-xs font-bold inline-flex items-center gap-1.5 hover:bg-slate-100 dark:hover:bg-[#19365F] active:scale-95 transition-all whitespace-nowrap shrink-0"
            >
              <Sparkles size={13} />
              <span>Example</span>
            </button>
          </div>

          <span className="text-[11px] text-slate-500 dark:text-[#A7B4C7] hidden sm:inline">
            Ctrl + Enter to solve
          </span>
        </div>

        {/* Auxiliary Multi-Modal Panels */}
        {activeTool === 'photo' && (
          <div className="pt-1">
            <PhotoScanPanel
              onApplyToEditor={(text) => {
                onChangeExpression(text);
                setActiveTool('none');
              }}
              onApplyAndSolve={(text) => {
                onChangeExpression(text);
                executeSolve(text);
              }}
            />
          </div>
        )}

        {activeTool === 'draw' && (
          <div className="pt-1">
            <DrawMathCanvas
              onInsertToken={handleInsert}
              onRecognizedText={(text) => {
                onChangeExpression(text);
              }}
            />
          </div>
        )}

        {activeTool === 'keypad' && (
          <div className="pt-1">
            <MathKeypad
              onInsert={handleInsert}
              onBackspace={handleBackspace}
              onClear={() => onChangeExpression('')}
            />
          </div>
        )}

        {activeTool === 'notebooks' && (
          <div className="rounded-xl p-3.5 bg-[#F6F8FC] dark:bg-[#111C2E] border border-slate-200/80 dark:border-[#293950] space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-bold text-[#0F2747] dark:text-[#73A8FF]">
                Saved Math Notebooks (Offline Local Storage)
              </p>
              <span className="text-[11px] text-slate-500 dark:text-[#A7B4C7] tabular-nums">
                {savedNotebooks.length} saved
              </span>
            </div>

            {savedNotebooks.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-[#A7B4C7] py-2">
                No saved problems yet. Solve any problem and tap "Save" in the sticky bar to keep it here for offline revision.
              </p>
            ) : (
              <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                {savedNotebooks.map((entry) => (
                  <div
                    key={entry.id}
                    className="rounded-xl p-2.5 bg-white dark:bg-[#17243A] border border-slate-200/80 dark:border-[#293950] flex items-center justify-between gap-2"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        onChangeExpression(entry.question);
                        executeSolve(entry.question);
                      }}
                      className="min-w-0 flex-1 text-left space-y-0.5"
                    >
                      <p className="text-[11px] font-bold text-[#0F2747] dark:text-[#73A8FF] truncate">
                        {entry.unitLabel} · {entry.subtopicLabel} · {entry.savedAt}
                      </p>
                      <p className="text-xs font-semibold text-slate-900 dark:text-[#F1F5F9] truncate">
                        {entry.question}
                      </p>
                      <p className="text-[11px] font-mono-code text-emerald-700 dark:text-emerald-300 truncate">
                        {entry.finalAnswer}
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={() => setSavedNotebooks(deleteNotebookEntry(entry.id))}
                      aria-label="Delete saved notebook problem"
                      className="min-h-[36px] min-w-[36px] rounded-lg flex items-center justify-center text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 shrink-0"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </section>

      {/* Syllabus Question Bank (66 Official FWU Exam Questions) */}
      <section className="bg-white dark:bg-[#17243A] rounded-2xl border border-slate-200/80 dark:border-[#293950] shadow-xs overflow-hidden">
        <button
          type="button"
          onClick={() => setBankExpanded((prev) => !prev)}
          aria-expanded={bankExpanded}
          className="w-full min-h-[52px] px-4 py-3 bg-[#F6F8FC] dark:bg-[#111C2E] border-b border-slate-200/80 dark:border-[#293950] flex items-center justify-between gap-2 text-left"
        >
          <div className="min-w-0">
            <p className="text-xs sm:text-sm font-bold text-[#0F2747] dark:text-[#F1F5F9]">
              Syllabus Question Bank ({BCAM112_SYLLABUS_EXAM_BANK.length} Exam Questions)
            </p>
            <p className="text-[11px] text-slate-500 dark:text-[#A7B4C7]">
              Official FWU BCAM 112 Units I–VI — tap any question to parse &amp; solve step-by-step
            </p>
          </div>
          <span className="text-slate-500 dark:text-[#A7B4C7] shrink-0">
            {bankExpanded ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
          </span>
        </button>

        {bankExpanded && (
          <div className="p-4 space-y-3">
            {/* Unit Selector & Search */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <div
                role="tablist"
                aria-label="Filter Exam Questions by Unit"
                className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1"
              >
                {UNIT_FILTERS.map((u) => {
                  const active = unitFilter === u.id;
                  return (
                    <button
                      key={u.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setUnitFilter(u.id)}
                      className={`min-h-[36px] px-3 rounded-xl border text-xs font-bold transition-all whitespace-nowrap shrink-0 ${
                        active
                          ? 'bg-[#0F2747] dark:bg-[#19365F] border-transparent text-white dark:text-[#73A8FF]'
                          : 'bg-[#F6F8FC] dark:bg-[#111C2E] border-slate-200/80 dark:border-[#293950] text-slate-600 dark:text-[#A7B4C7] hover:text-slate-900 dark:hover:text-[#F1F5F9]'
                      }`}
                    >
                      {u.label}
                    </button>
                  );
                })}
              </div>

              <div className="relative sm:w-56 shrink-0">
                <Search
                  size={14}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                />
                <input
                  type="search"
                  value={bankSearch}
                  onChange={(e) => setBankSearch(e.target.value)}
                  placeholder="Filter topic (e.g. eigen, BFS)..."
                  className="w-full min-h-[38px] pl-8 pr-3 rounded-xl bg-[#F6F8FC] dark:bg-[#111C2E] border border-slate-200 dark:border-[#293950] text-xs text-slate-900 dark:text-[#F1F5F9] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0F2747] dark:focus:ring-[#73A8FF]"
                />
              </div>
            </div>

            {/* Question List */}
            {filteredQuestions.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-[#A7B4C7] py-4 text-center">
                No syllabus questions match "{bankSearch}".
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-[420px] overflow-y-auto pr-1">
                {filteredQuestions.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handlePickBankQuestion(item)}
                    className="text-left rounded-xl p-3 bg-[#F6F8FC] dark:bg-[#111C2E] border border-slate-200/75 dark:border-[#293950] hover:border-[#0F2747]/50 dark:hover:border-[#73A8FF]/50 hover:bg-[#EBF1F9]/60 dark:hover:bg-[#19365F]/45 transition-all space-y-1 group active:scale-[0.99]"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold text-[#0F2747] dark:text-[#73A8FF] truncate">
                        {item.unitShort} · {item.subtopic}
                      </span>
                      <span className="text-[11px] font-bold text-slate-400 group-hover:text-[#0F2747] dark:group-hover:text-[#73A8FF] shrink-0">
                        Solve →
                      </span>
                    </div>
                    <p className="text-xs font-bold text-slate-900 dark:text-[#F1F5F9] line-clamp-1">
                      {item.title}
                    </p>
                    <p className="text-[11px] text-slate-600 dark:text-[#A7B4C7] line-clamp-2 leading-relaxed">
                      {item.questionText}
                    </p>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
