import { BookOpen, Sparkles } from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import { solveUniversalMath } from '../../utils/universalMathSolver';
import { MathKeypad } from './MathKeypad';
import { StepSolutionCard } from './StepSolutionCard';

const UNIVERSAL_EXAMPLES = [
  { label: 'Quadratic', expr: 'x^2 - 5x + 6 = 0' },
  { label: 'System 2×2', expr: '2x + y = 5, x - y = 1' },
  { label: 'Derivative', expr: 'd/dx(x^3 * sin(2x))' },
  { label: 'Def. Integral', expr: 'int(x^2 + cos(x), x, 0, pi)' },
  { label: 'Limit', expr: 'limit((x^2 - 1)/(x - 1), x, 1)' },
  { label: 'Cramer 2×2', expr: 'cramer([[2, 1], [1, -1]], [5, 1])' },
  { label: 'Factor', expr: 'factor(x^3 - 8)' },
  { label: 'Truth Table', expr: '(P -> Q) <-> (~Q -> ~P)' },
  { label: 'Statistics', expr: 'mean(12, 15, 18, 22, 23)' },
];

interface UniversalSolverTabProps {
  expression: string;
  onChangeExpression: (next: string) => void;
  onOpenFormulas: () => void;
}

export function UniversalSolverTab({
  expression,
  onChangeExpression,
  onOpenFormulas,
}: UniversalSolverTabProps) {
  const [exampleIdx, setExampleIdx] = useState(0);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);

  const result = useMemo(() => solveUniversalMath(expression), [expression]);

  const handleLoadExample = () => {
    const nextIdx = (exampleIdx + 1) % UNIVERSAL_EXAMPLES.length;
    setExampleIdx(nextIdx);
    onChangeExpression(UNIVERSAL_EXAMPLES[nextIdx].expr);
  };

  const handleInsert = (token: string, cursorBack = 0) => {
    const el = inputRef.current;
    if (!el) {
      onChangeExpression(`${expression}${token}`);
      return;
    }
    const start = el.selectionStart ?? expression.length;
    const end = el.selectionEnd ?? expression.length;
    const next =
      expression.slice(0, start) + token + expression.slice(end);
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

  return (
    <div className="lg:grid lg:grid-cols-12 lg:gap-5 lg:items-start space-y-4 lg:space-y-0">
      {/* Input Column */}
      <div className="lg:col-span-5 bg-white dark:bg-[#17243A] rounded-2xl p-4 border border-slate-200/80 dark:border-[#293950] shadow-xs space-y-3.5">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h2 className="text-sm font-bold text-slate-900 dark:text-[#F1F5F9]">
              All-in-One Universal Solver
            </h2>
            <p className="text-xs text-slate-500 dark:text-[#A7B4C7]">
              Auto-detects equations, calculus, matrices, logic, sets &amp; stats
            </p>
          </div>
          <button
            type="button"
            onClick={handleLoadExample}
            className="min-h-[38px] px-3 rounded-xl bg-[#EBF1F9] dark:bg-[#19365F] text-[#0F2747] dark:text-[#73A8FF] text-xs font-bold inline-flex items-center gap-1.5 hover:bg-blue-100 dark:hover:bg-[#22477B] active:scale-95 transition-all whitespace-nowrap shrink-0"
          >
            <Sparkles size={13} />
            <span>Load Example</span>
          </button>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="universal-math-input"
              className="text-xs font-semibold text-slate-700 dark:text-[#F1F5F9]"
            >
              Math Expression / Problem
            </label>
            <button
              type="button"
              onClick={onOpenFormulas}
              className="text-[11px] font-bold text-[#0F2747] dark:text-[#73A8FF] hover:underline inline-flex items-center gap-1 whitespace-nowrap"
            >
              <BookOpen size={12} />
              <span>All Formulas</span>
            </button>
          </div>

          <textarea
            ref={inputRef}
            id="universal-math-input"
            rows={2}
            value={expression}
            onChange={(e) => onChangeExpression(e.target.value)}
            placeholder="e.g. x^2 - 5x + 6 = 0, d/dx(x^3*sin(x)), int(x^2, x, 0, 3), det([[2,1],[1,3]])"
            className="w-full px-3.5 py-2.5 rounded-xl bg-[#F6F8FC] dark:bg-[#111C2E] border border-slate-200 dark:border-[#293950] font-mono-code text-sm text-slate-900 dark:text-[#F1F5F9] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0F2747] dark:focus:ring-[#73A8FF] select-text resize-y"
          />
        </div>

        {/* Rich On-Screen Math Keypad */}
        <MathKeypad
          onInsert={handleInsert}
          onBackspace={handleBackspace}
          onClear={() => onChangeExpression('')}
        />

        {/* Quick Examples Strip */}
        <div className="pt-1 border-t border-slate-100 dark:border-[#293950] flex flex-wrap gap-1.5">
          {UNIVERSAL_EXAMPLES.map((ex, idx) => (
            <button
              key={ex.label}
              type="button"
              onClick={() => {
                setExampleIdx(idx);
                onChangeExpression(ex.expr);
              }}
              className="min-h-[32px] px-2.5 rounded-lg bg-slate-50 dark:bg-[#111C2E] border border-slate-200/70 dark:border-[#293950] text-[11px] font-medium text-slate-700 dark:text-[#A7B4C7] hover:text-[#0F2747] dark:hover:text-[#F1F5F9] whitespace-nowrap"
            >
              {ex.label}
            </button>
          ))}
        </div>
      </div>

      {/* Output Column */}
      <div className="lg:col-span-7">
        <StepSolutionCard
          outcome={result}
          extraContent={
            result.ok && (
              <>
                {result.truthTable && (
                  <section className="bg-white dark:bg-[#17243A] rounded-2xl border border-slate-200/80 dark:border-[#293950] shadow-xs overflow-hidden">
                    <div className="px-4 py-2.5 bg-[#F6F8FC] dark:bg-[#111C2E] border-b border-slate-200/70 dark:border-[#293950] flex items-center justify-between gap-2 text-xs">
                      <span className="font-bold text-[#0F2747] dark:text-[#F1F5F9]">
                        Truth Table
                      </span>
                      <span className="font-mono-code text-slate-500 dark:text-[#A7B4C7] tabular-nums">
                        {result.truthTable.rows.length} rows
                      </span>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-center border-collapse font-mono-code text-xs tabular-nums">
                        <thead className="bg-[#0F2747] dark:bg-[#19365F] text-white">
                          <tr>
                            {result.truthTable.headers.map((h, i) => (
                              <th
                                key={i}
                                className="px-3 py-2 font-bold whitespace-nowrap border-b border-white/10"
                              >
                                {h}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-[#293950]">
                          {result.truthTable.rows.map((row, rIdx) => {
                            const lastIdx = row.length - 1;
                            return (
                              <tr
                                key={rIdx}
                                className={
                                  rIdx % 2 === 0
                                    ? 'bg-white dark:bg-[#111C2E]'
                                    : 'bg-[#F8FAFC] dark:bg-[#17243A]'
                                }
                              >
                                {row.map((cell, cIdx) => {
                                  const isOutput = cIdx === lastIdx;
                                  const isTrue = cell === 'T' || cell === '1';
                                  return (
                                    <td
                                      key={cIdx}
                                      className={`px-3 py-2 ${
                                        isOutput
                                          ? isTrue
                                            ? 'font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-50/60 dark:bg-emerald-950/30'
                                            : 'font-bold text-rose-700 dark:text-rose-300 bg-rose-50/40 dark:bg-rose-950/20'
                                          : 'text-slate-700 dark:text-[#F1F5F9]'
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
                  </section>
                )}

                {result.resultMatrix && (
                  <section className="bg-white dark:bg-[#17243A] rounded-2xl p-4 border border-slate-200/80 dark:border-[#293950] shadow-xs space-y-2">
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-[#A7B4C7]">
                      Resulting Matrix
                    </p>
                    <div className="overflow-x-auto">
                      <div
                        className="inline-grid gap-1.5 p-2.5 rounded-xl bg-[#F6F8FC] dark:bg-[#111C2E] border border-slate-200/70 dark:border-[#293950]"
                        style={{
                          gridTemplateColumns: `repeat(${result.resultMatrix[0]?.length ?? 2}, minmax(56px, auto))`,
                        }}
                      >
                        {result.resultMatrix.flatMap((row, r) =>
                          row.map((cell, c) => (
                            <div
                              key={`${r}-${c}`}
                              className="min-h-[36px] px-2.5 flex items-center justify-center rounded-lg bg-white dark:bg-[#17243A] border border-slate-200/70 dark:border-[#293950] font-mono-code text-xs sm:text-sm font-bold text-[#0F2747] dark:text-[#73A8FF] tabular-nums"
                            >
                              {cell}
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  </section>
                )}

                {result.statsSummary && (
                  <section className="bg-white dark:bg-[#17243A] rounded-2xl p-4 border border-slate-200/80 dark:border-[#293950] shadow-xs space-y-2.5">
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-[#A7B4C7]">
                      Statistical Summary
                    </p>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                      {result.statsSummary.map((item) => (
                        <div
                          key={item.label}
                          className="rounded-xl p-2.5 bg-[#F6F8FC] dark:bg-[#111C2E] border border-slate-200/70 dark:border-[#293950]"
                        >
                          <p className="text-[11px] font-medium text-slate-500 dark:text-[#A7B4C7]">
                            {item.label}
                          </p>
                          <p className="font-mono-code text-xs sm:text-sm font-bold text-[#0F2747] dark:text-[#73A8FF] tabular-nums">
                            {item.value}
                          </p>
                        </div>
                      ))}
                    </div>
                  </section>
                )}
              </>
            )
          }
        />
      </div>
    </div>
  );
}
