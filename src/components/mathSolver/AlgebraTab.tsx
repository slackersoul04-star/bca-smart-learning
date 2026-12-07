import { RotateCcw, Sparkles } from 'lucide-react';
import { useMemo, useState } from 'react';
import { solveUniversalMath } from '../../utils/universalMathSolver';
import { StepSolutionCard } from './StepSolutionCard';

type AlgebraMode = 'equation' | 'system' | 'poly_ops' | 'log_complex';

const ALGEBRA_EXAMPLES: Record<AlgebraMode, Array<{ label: string; expr: string }>> = {
  equation: [
    { label: 'Quadratic (x²−5x+6=0)', expr: 'x^2 - 5x + 6 = 0' },
    { label: 'Linear (3x−7=14)', expr: '3x - 7 = 14' },
    { label: 'Cubic (x³−6x²+11x−6=0)', expr: 'x^3 - 6x^2 + 11x - 6 = 0' },
  ],
  system: [
    { label: '2×2 Linear System', expr: '2x + y = 5, x - y = 1' },
    { label: '3×3 Linear System', expr: 'x + y + z = 6, 2x - y + z = 3, x + 2y - z = 2' },
  ],
  poly_ops: [
    { label: 'Factor Polynomial', expr: 'factor(x^3 - 8)' },
    { label: 'Expand Binomial', expr: 'expand((2x - 3)^3)' },
    { label: 'Partial Fractions', expr: 'partfrac((2x + 3)/(x^2 - 1), x)' },
    { label: 'Simplify Rational', expr: 'simplify((x^2 - 9)/(x - 3))' },
  ],
  log_complex: [
    { label: 'Complex Multiply', expr: '(3 + 4i) * (1 - 2i)' },
    { label: 'Logarithms', expr: 'log10(1000) + ln(e^2)' },
    { label: 'Exact Fractions', expr: '3/4 + 5/6 - 1/3' },
  ],
};

const QUICK_OPS = ['x', 'y', '=', '^', '(', ')', '+', '-', '*', '/', 'i', '√('];

export function AlgebraTab() {
  const [mode, setMode] = useState<AlgebraMode>('equation');
  const [expr, setExpr] = useState(ALGEBRA_EXAMPLES.equation[0].expr);
  const [exIdx, setExIdx] = useState(0);

  const result = useMemo(() => solveUniversalMath(expr), [expr]);

  const handleModeChange = (next: AlgebraMode) => {
    setMode(next);
    setExIdx(0);
    setExpr(ALGEBRA_EXAMPLES[next][0].expr);
  };

  const handleLoadExample = () => {
    const list = ALGEBRA_EXAMPLES[mode];
    const nextIdx = (exIdx + 1) % list.length;
    setExIdx(nextIdx);
    setExpr(list[nextIdx].expr);
  };

  const appendToken = (tok: string) => {
    setExpr((prev) => `${prev}${tok}`);
  };

  return (
    <div className="lg:grid lg:grid-cols-12 lg:gap-5 lg:items-start space-y-4 lg:space-y-0">
      <div className="lg:col-span-5 bg-white dark:bg-[#17243A] rounded-2xl p-4 border border-slate-200/80 dark:border-[#293950] shadow-xs space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-[#F1F5F9]">
              Algebra &amp; Equations
            </h2>
            <p className="text-xs text-slate-500 dark:text-[#A7B4C7]">
              Equations, systems, factor, expand, partial fractions &amp; complex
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

        {/* Mode Switcher */}
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-2 gap-1 p-1 rounded-xl bg-[#F6F8FC] dark:bg-[#111C2E] border border-slate-200/70 dark:border-[#293950]">
          {[
            { id: 'equation', label: 'Equations' },
            { id: 'system', label: 'Systems' },
            { id: 'poly_ops', label: 'Factor / PartFrac' },
            { id: 'log_complex', label: 'Log & Complex' },
          ].map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => handleModeChange(m.id as AlgebraMode)}
              className={`min-h-[36px] px-2 rounded-lg text-xs font-bold transition-all whitespace-nowrap ${
                mode === m.id
                  ? 'bg-white dark:bg-[#19365F] text-[#0F2747] dark:text-[#F1F5F9] shadow-xs'
                  : 'text-slate-600 dark:text-[#A7B4C7]'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label
              htmlFor="algebra-expr-input"
              className="text-xs font-semibold text-slate-700 dark:text-[#F1F5F9]"
            >
              Expression or Equation(s)
            </label>
            <button
              type="button"
              onClick={() => setExpr('')}
              className="text-[11px] font-semibold text-slate-500 dark:text-[#A7B4C7] hover:text-rose-600 inline-flex items-center gap-1"
            >
              <RotateCcw size={11} />
              <span>Clear</span>
            </button>
          </div>
          <input
            id="algebra-expr-input"
            type="text"
            value={expr}
            onChange={(e) => setExpr(e.target.value)}
            placeholder="e.g. x^2 - 5x + 6 = 0 or factor(x^3 - 8)"
            className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#F6F8FC] dark:bg-[#111C2E] border border-slate-200 dark:border-[#293950] font-mono-code text-sm text-slate-900 dark:text-[#F1F5F9] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0F2747] dark:focus:ring-[#73A8FF] select-text"
          />
        </div>

        <div className="flex flex-wrap gap-1.5">
          {QUICK_OPS.map((op) => (
            <button
              key={op}
              type="button"
              onClick={() => appendToken(op)}
              className="min-h-[36px] min-w-[36px] px-2.5 rounded-lg bg-[#F6F8FC] dark:bg-[#111C2E] border border-slate-200/80 dark:border-[#293950] font-mono-code text-xs font-semibold text-[#0F2747] dark:text-[#73A8FF] hover:bg-slate-100 dark:hover:bg-[#19365F] active:scale-95 transition-all"
            >
              {op}
            </button>
          ))}
        </div>

        <div className="pt-1 border-t border-slate-100 dark:border-[#293950] flex flex-wrap gap-1.5">
          {ALGEBRA_EXAMPLES[mode].map((ex, i) => (
            <button
              key={ex.label}
              type="button"
              onClick={() => {
                setExIdx(i);
                setExpr(ex.expr);
              }}
              className="min-h-[32px] px-2.5 rounded-lg bg-slate-50 dark:bg-[#111C2E] border border-slate-200/70 dark:border-[#293950] text-[11px] font-medium text-slate-700 dark:text-[#A7B4C7] hover:text-[#0F2747] dark:hover:text-[#F1F5F9] whitespace-nowrap"
            >
              {ex.label}
            </button>
          ))}
        </div>
      </div>

      <div className="lg:col-span-7">
        <StepSolutionCard outcome={result} />
      </div>
    </div>
  );
}
