import { Plus, Sparkles, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  solveCriticalPoints,
  solveLppCornerPoint,
  solveSymbolicDerivative,
  type LppConstraint,
} from '../../lib/mathSolver/calculusLppSolver';
import { solveUniversalMath } from '../../utils/universalMathSolver';
import { StepSolutionCard } from './StepSolutionCard';

type CalcMode = 'derivative' | 'integral' | 'limit' | 'extrema' | 'lpp';

interface ConstraintDraft {
  id: string;
  a: string;
  b: string;
  op: '<=' | '>=' | '=';
  rhs: string;
}

const DEFAULT_CONSTRAINTS: ConstraintDraft[] = [
  { id: 'c1', a: '2', b: '1', op: '<=', rhs: '20' },
  { id: 'c2', a: '1', b: '2', op: '<=', rhs: '16' },
];

function toNum(raw: string): number {
  const n = Number(raw);
  return Number.isFinite(n) ? n : 0;
}

export function CalculusLppTab() {
  const [subMode, setSubMode] = useState<CalcMode>('derivative');

  // Derivative state
  const [derivExpr, setDerivExpr] = useState('x^3 - 4*x^2 + sin(2*x)');
  const [evalPoint, setEvalPoint] = useState('0');

  // Critical points state
  const [extremaExpr, setExtremaExpr] = useState('2x^3 - 3x^2 - 12x + 5');

  // Integral state
  const [intExpr, setIntExpr] = useState('3x^2 + cos(x)');
  const [intLower, setIntLower] = useState('');
  const [intUpper, setIntUpper] = useState('');

  // Limit state
  const [limExpr, setLimExpr] = useState('(x^2 - 1) / (x - 1)');
  const [limTarget, setLimTarget] = useState('1');

  // LPP state
  const [sense, setSense] = useState<'max' | 'min'>('max');
  const [c1, setC1] = useState('40');
  const [c2, setC2] = useState('30');
  const [nonNegative, setNonNegative] = useState(true);
  const [constraints, setConstraints] =
    useState<ConstraintDraft[]>(DEFAULT_CONSTRAINTS);

  const derivResult = useMemo(
    () => solveSymbolicDerivative(derivExpr, evalPoint),
    [derivExpr, evalPoint]
  );

  const integralResult = useMemo(() => {
    const e = intExpr.trim();
    if (!e) return solveUniversalMath('');
    const a = intLower.trim();
    const b = intUpper.trim();
    if (a && b) return solveUniversalMath(`int(${e}, x, ${a}, ${b})`);
    return solveUniversalMath(`int(${e}, x)`);
  }, [intExpr, intLower, intUpper]);

  const limitResult = useMemo(() => {
    const e = limExpr.trim();
    if (!e) return solveUniversalMath('');
    return solveUniversalMath(`limit(${e}, x, ${limTarget.trim() || '0'})`);
  }, [limExpr, limTarget]);

  const extremaResult = useMemo(
    () => solveCriticalPoints(extremaExpr),
    [extremaExpr]
  );

  const lppResult = useMemo(() => {
    const parsed: LppConstraint[] = constraints.map((c) => ({
      a: toNum(c.a),
      b: toNum(c.b),
      op: c.op,
      rhs: toNum(c.rhs),
    }));
    return solveLppCornerPoint({
      sense,
      c1: toNum(c1),
      c2: toNum(c2),
      constraints: parsed,
      nonNegative,
    });
  }, [sense, c1, c2, constraints, nonNegative]);

  const handleLoadExample = () => {
    if (subMode === 'derivative') {
      setDerivExpr('(x^2 + 1) * exp(x)');
      setEvalPoint('1');
    } else if (subMode === 'integral') {
      setIntExpr('x^2 + sin(x)');
      setIntLower('0');
      setIntUpper('pi');
    } else if (subMode === 'limit') {
      setLimExpr('sin(x) / x');
      setLimTarget('0');
    } else if (subMode === 'extrema') {
      setExtremaExpr('x^4 - 4x^3 + 10');
    } else {
      setSense('min');
      setC1('20');
      setC2('10');
      setNonNegative(true);
      setConstraints([
        { id: 'ex1', a: '1', b: '2', op: '<=', rhs: '40' },
        { id: 'ex2', a: '3', b: '1', op: '>=', rhs: '30' },
        { id: 'ex3', a: '4', b: '3', op: '>=', rhs: '60' },
      ]);
    }
  };

  const handleAddConstraint = () => {
    setConstraints((prev) => [
      ...prev,
      {
        id: `c-${Date.now()}`,
        a: '1',
        b: '1',
        op: '<=',
        rhs: '10',
      },
    ]);
  };

  return (
    <div className="lg:grid lg:grid-cols-12 lg:gap-5 lg:items-start space-y-4 lg:space-y-0">
      {/* Input Column */}
      <div className="lg:col-span-5 bg-white dark:bg-[#17243A] rounded-2xl p-4 border border-slate-200/80 dark:border-[#293950] shadow-xs space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-[#F1F5F9]">
              Calculus &amp; Optimization
            </h2>
            <p className="text-xs text-slate-500 dark:text-[#A7B4C7]">
              Derivatives, extrema &amp; 2-variable LPP corner-point solver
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

        {/* Sub-Mode Switch */}
        <div className="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-3 gap-1 p-1 rounded-xl bg-[#F6F8FC] dark:bg-[#111C2E] border border-slate-200/70 dark:border-[#293950]">
          {[
            { id: 'derivative', label: 'd/dx Deriv' },
            { id: 'integral', label: '∫ Integral' },
            { id: 'limit', label: 'lim Limit' },
            { id: 'extrema', label: 'Extrema' },
            { id: 'lpp', label: '2-Var LPP' },
          ].map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setSubMode(m.id as CalcMode)}
              className={`min-h-[36px] px-2 rounded-lg text-xs font-bold transition-all whitespace-nowrap ${
                subMode === m.id
                  ? 'bg-white dark:bg-[#19365F] text-[#0F2747] dark:text-[#F1F5F9] shadow-xs'
                  : 'text-slate-600 dark:text-[#A7B4C7]'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>

        {subMode === 'derivative' && (
          <div className="space-y-3">
            <div className="space-y-1">
              <label
                htmlFor="calc-deriv-expr"
                className="text-xs font-semibold text-slate-700 dark:text-[#F1F5F9]"
              >
                Function f(x)
              </label>
              <input
                id="calc-deriv-expr"
                type="text"
                value={derivExpr}
                onChange={(e) => setDerivExpr(e.target.value)}
                placeholder="e.g. 3x^3 - 5x^2 + sin(2x) + ln(x)"
                className="w-full min-h-[42px] px-3 rounded-xl bg-[#F6F8FC] dark:bg-[#111C2E] border border-slate-200 dark:border-[#293950] font-mono-code text-sm text-slate-900 dark:text-[#F1F5F9] select-text"
              />
              <p className="text-[11px] text-slate-500 dark:text-[#A7B4C7]">
                Supports polynomials, sin, cos, tan, ln, exp, sqrt, and ^.
              </p>
            </div>

            <div className="space-y-1">
              <label
                htmlFor="calc-eval-x"
                className="text-xs font-semibold text-slate-700 dark:text-[#F1F5F9]"
              >
                Evaluate at x = (optional)
              </label>
              <input
                id="calc-eval-x"
                type="number"
                step="any"
                value={evalPoint}
                onChange={(e) => setEvalPoint(e.target.value)}
                placeholder="Leave blank for symbolic only"
                className="w-full min-h-[40px] px-3 rounded-xl bg-[#F6F8FC] dark:bg-[#111C2E] border border-slate-200 dark:border-[#293950] font-mono-code text-sm text-slate-900 dark:text-[#F1F5F9] tabular-nums"
              />
            </div>
          </div>
        )}

        {subMode === 'integral' && (
          <div className="space-y-3">
            <div className="space-y-1">
              <label
                htmlFor="calc-int-expr"
                className="text-xs font-semibold text-slate-700 dark:text-[#F1F5F9]"
              >
                Integrand ∫ f(x) dx
              </label>
              <input
                id="calc-int-expr"
                type="text"
                value={intExpr}
                onChange={(e) => setIntExpr(e.target.value)}
                placeholder="e.g. 3x^2 + cos(x)"
                className="w-full min-h-[42px] px-3 rounded-xl bg-[#F6F8FC] dark:bg-[#111C2E] border border-slate-200 dark:border-[#293950] font-mono-code text-sm text-slate-900 dark:text-[#F1F5F9] select-text"
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div className="space-y-1">
                <label
                  htmlFor="calc-int-a"
                  className="text-xs font-semibold text-slate-700 dark:text-[#F1F5F9]"
                >
                  Lower Limit a (optional)
                </label>
                <input
                  id="calc-int-a"
                  type="text"
                  value={intLower}
                  onChange={(e) => setIntLower(e.target.value)}
                  placeholder="e.g. 0"
                  className="w-full min-h-[40px] px-3 rounded-xl bg-[#F6F8FC] dark:bg-[#111C2E] border border-slate-200 dark:border-[#293950] font-mono-code text-sm text-slate-900 dark:text-[#F1F5F9]"
                />
              </div>
              <div className="space-y-1">
                <label
                  htmlFor="calc-int-b"
                  className="text-xs font-semibold text-slate-700 dark:text-[#F1F5F9]"
                >
                  Upper Limit b (optional)
                </label>
                <input
                  id="calc-int-b"
                  type="text"
                  value={intUpper}
                  onChange={(e) => setIntUpper(e.target.value)}
                  placeholder="e.g. 3 or pi"
                  className="w-full min-h-[40px] px-3 rounded-xl bg-[#F6F8FC] dark:bg-[#111C2E] border border-slate-200 dark:border-[#293950] font-mono-code text-sm text-slate-900 dark:text-[#F1F5F9]"
                />
              </div>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-[#A7B4C7]">
              Leave limits blank for Indefinite Integral (+ C), or fill both a &amp; b for Definite Integral.
            </p>
          </div>
        )}

        {subMode === 'limit' && (
          <div className="space-y-3">
            <div className="space-y-1">
              <label
                htmlFor="calc-lim-expr"
                className="text-xs font-semibold text-slate-700 dark:text-[#F1F5F9]"
              >
                Expression f(x)
              </label>
              <input
                id="calc-lim-expr"
                type="text"
                value={limExpr}
                onChange={(e) => setLimExpr(e.target.value)}
                placeholder="e.g. (x^2 - 1)/(x - 1) or sin(x)/x"
                className="w-full min-h-[42px] px-3 rounded-xl bg-[#F6F8FC] dark:bg-[#111C2E] border border-slate-200 dark:border-[#293950] font-mono-code text-sm text-slate-900 dark:text-[#F1F5F9] select-text"
              />
            </div>

            <div className="space-y-1">
              <label
                htmlFor="calc-lim-target"
                className="text-xs font-semibold text-slate-700 dark:text-[#F1F5F9]"
              >
                As x → (number or Infinity)
              </label>
              <input
                id="calc-lim-target"
                type="text"
                value={limTarget}
                onChange={(e) => setLimTarget(e.target.value)}
                placeholder="e.g. 1, 0, Infinity"
                className="w-full min-h-[40px] px-3 rounded-xl bg-[#F6F8FC] dark:bg-[#111C2E] border border-slate-200 dark:border-[#293950] font-mono-code text-sm text-slate-900 dark:text-[#F1F5F9]"
              />
            </div>
          </div>
        )}

        {subMode === 'extrema' && (
          <div className="space-y-2">
            <label
              htmlFor="calc-extrema-expr"
              className="text-xs font-semibold text-slate-700 dark:text-[#F1F5F9]"
            >
              Polynomial Function f(x) (up to degree 4)
            </label>
            <input
              id="calc-extrema-expr"
              type="text"
              value={extremaExpr}
              onChange={(e) => setExtremaExpr(e.target.value)}
              placeholder="e.g. 2x^3 - 3x^2 - 12x + 5"
              className="w-full min-h-[42px] px-3 rounded-xl bg-[#F6F8FC] dark:bg-[#111C2E] border border-slate-200 dark:border-[#293950] font-mono-code text-sm text-slate-900 dark:text-[#F1F5F9]"
            />
            <p className="text-[11px] text-slate-500 dark:text-[#A7B4C7]">
              Finds roots of f′(x) = 0 and applies the Second Derivative Test.
            </p>
          </div>
        )}

        {subMode === 'lpp' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-700 dark:text-[#F1F5F9]">
                Objective
              </span>
              <div className="inline-flex items-center rounded-xl bg-[#F6F8FC] dark:bg-[#111C2E] border border-slate-200 dark:border-[#293950] p-0.5">
                {(['max', 'min'] as const).map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setSense(s)}
                    className={`min-h-[32px] px-3 rounded-lg text-xs font-bold ${
                      sense === s
                        ? 'bg-[#0F2747] dark:bg-[#19365F] text-white dark:text-[#73A8FF]'
                        : 'text-slate-600 dark:text-[#A7B4C7]'
                    }`}
                  >
                    {s === 'max' ? 'Maximize' : 'Minimize'}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-1.5 font-mono-code text-xs">
              <span className="font-bold text-[#0F2747] dark:text-[#73A8FF] shrink-0">
                Z =
              </span>
              <input
                type="number"
                step="any"
                aria-label="Objective coefficient c1"
                value={c1}
                onChange={(e) => setC1(e.target.value)}
                className="w-20 min-h-[38px] px-2 text-center rounded-lg bg-[#F6F8FC] dark:bg-[#111C2E] border border-slate-200 dark:border-[#293950] tabular-nums"
              />
              <span>x +</span>
              <input
                type="number"
                step="any"
                aria-label="Objective coefficient c2"
                value={c2}
                onChange={(e) => setC2(e.target.value)}
                className="w-20 min-h-[38px] px-2 text-center rounded-lg bg-[#F6F8FC] dark:bg-[#111C2E] border border-slate-200 dark:border-[#293950] tabular-nums"
              />
              <span>y</span>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-700 dark:text-[#F1F5F9]">
                  Subject to Constraints
                </span>
                <button
                  type="button"
                  onClick={handleAddConstraint}
                  className="min-h-[30px] px-2 rounded-lg bg-[#EBF1F9] dark:bg-[#19365F] text-[#0F2747] dark:text-[#73A8FF] text-[11px] font-bold inline-flex items-center gap-1"
                >
                  <Plus size={12} />
                  <span>Add</span>
                </button>
              </div>

              {constraints.map((con, idx) => (
                <div
                  key={con.id}
                  className="flex items-center gap-1 font-mono-code text-xs"
                >
                  <input
                    type="number"
                    step="any"
                    aria-label={`Constraint ${idx + 1} x coefficient`}
                    value={con.a}
                    onChange={(e) =>
                      setConstraints((prev) =>
                        prev.map((item) =>
                          item.id === con.id
                            ? { ...item, a: e.target.value }
                            : item
                        )
                      )
                    }
                    className="w-14 min-h-[36px] px-1.5 text-center rounded-lg bg-[#F6F8FC] dark:bg-[#111C2E] border border-slate-200 dark:border-[#293950] tabular-nums"
                  />
                  <span>x+</span>
                  <input
                    type="number"
                    step="any"
                    aria-label={`Constraint ${idx + 1} y coefficient`}
                    value={con.b}
                    onChange={(e) =>
                      setConstraints((prev) =>
                        prev.map((item) =>
                          item.id === con.id
                            ? { ...item, b: e.target.value }
                            : item
                        )
                      )
                    }
                    className="w-14 min-h-[36px] px-1.5 text-center rounded-lg bg-[#F6F8FC] dark:bg-[#111C2E] border border-slate-200 dark:border-[#293950] tabular-nums"
                  />
                  <span>y</span>
                  <select
                    aria-label={`Constraint ${idx + 1} operator`}
                    value={con.op}
                    onChange={(e) =>
                      setConstraints((prev) =>
                        prev.map((item) =>
                          item.id === con.id
                            ? {
                                ...item,
                                op: e.target.value as ConstraintDraft['op'],
                              }
                            : item
                        )
                      )
                    }
                    className="min-h-[36px] px-1.5 rounded-lg bg-[#F6F8FC] dark:bg-[#111C2E] border border-slate-200 dark:border-[#293950]"
                  >
                    <option value="<=">≤</option>
                    <option value=">=">≥</option>
                    <option value="=">=</option>
                  </select>
                  <input
                    type="number"
                    step="any"
                    aria-label={`Constraint ${idx + 1} RHS`}
                    value={con.rhs}
                    onChange={(e) =>
                      setConstraints((prev) =>
                        prev.map((item) =>
                          item.id === con.id
                            ? { ...item, rhs: e.target.value }
                            : item
                        )
                      )
                    }
                    className="w-14 min-h-[36px] px-1.5 text-center rounded-lg bg-[#F6F8FC] dark:bg-[#111C2E] border border-slate-200 dark:border-[#293950] tabular-nums"
                  />
                  {constraints.length > 1 && (
                    <button
                      type="button"
                      onClick={() =>
                        setConstraints((prev) =>
                          prev.filter((item) => item.id !== con.id)
                        )
                      }
                      aria-label="Remove constraint"
                      className="h-8 w-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-rose-600 shrink-0"
                    >
                      <Trash2 size={13} />
                    </button>
                  )}
                </div>
              ))}

              <label className="flex items-center gap-2 pt-1 text-xs font-medium text-slate-700 dark:text-[#A7B4C7] cursor-pointer">
                <input
                  type="checkbox"
                  checked={nonNegative}
                  onChange={(e) => setNonNegative(e.target.checked)}
                  className="rounded border-slate-300 text-[#0F2747]"
                />
                <span>Include non-negativity (x ≥ 0, y ≥ 0)</span>
              </label>
            </div>
          </div>
        )}
      </div>

      {/* Output Column */}
      <div className="lg:col-span-7">
        {subMode === 'derivative' && <StepSolutionCard outcome={derivResult} />}
        {subMode === 'integral' && <StepSolutionCard outcome={integralResult} />}
        {subMode === 'limit' && <StepSolutionCard outcome={limitResult} />}

        {subMode === 'extrema' && (
          <StepSolutionCard
            outcome={extremaResult}
            extraContent={
              extremaResult.ok &&
              extremaResult.points.length > 0 && (
                <section className="bg-white dark:bg-[#17243A] rounded-2xl border border-slate-200/80 dark:border-[#293950] shadow-xs overflow-hidden">
                  <div className="px-4 py-2.5 bg-[#F6F8FC] dark:bg-[#111C2E] border-b border-slate-200/70 dark:border-[#293950] text-xs font-bold text-[#0F2747] dark:text-[#F1F5F9]">
                    Critical Points Classification
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse font-mono-code text-xs tabular-nums">
                      <thead className="bg-[#0F2747] dark:bg-[#19365F] text-white">
                        <tr>
                          <th className="px-3 py-2">x</th>
                          <th className="px-3 py-2">f(x)</th>
                          <th className="px-3 py-2">f″(x)</th>
                          <th className="px-3 py-2 font-sans">Nature</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-[#293950]">
                        {extremaResult.points.map((pt, idx) => (
                          <tr
                            key={idx}
                            className={
                              idx % 2 === 0
                                ? 'bg-white dark:bg-[#111C2E]'
                                : 'bg-[#F8FAFC] dark:bg-[#17243A]'
                            }
                          >
                            <td className="px-3 py-2 font-bold text-[#0F2747] dark:text-[#73A8FF]">
                              {pt.x}
                            </td>
                            <td className="px-3 py-2">{pt.fx}</td>
                            <td className="px-3 py-2">{pt.fDoublePrime}</td>
                            <td className="px-3 py-2 font-sans font-semibold text-emerald-700 dark:text-emerald-300">
                              {pt.classification}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>
              )
            }
          />
        )}

        {subMode === 'lpp' && (
          <StepSolutionCard
            outcome={lppResult}
            extraContent={
              lppResult.ok &&
              lppResult.vertices.length > 0 && (
                <section className="bg-white dark:bg-[#17243A] rounded-2xl border border-slate-200/80 dark:border-[#293950] shadow-xs overflow-hidden">
                  <div className="px-4 py-2.5 bg-[#F6F8FC] dark:bg-[#111C2E] border-b border-slate-200/70 dark:border-[#293950] text-xs font-bold text-[#0F2747] dark:text-[#F1F5F9]">
                    Feasible Corner-Point Table
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse font-mono-code text-xs tabular-nums">
                      <thead className="bg-[#0F2747] dark:bg-[#19365F] text-white">
                        <tr>
                          <th className="px-3 py-2">Corner (x, y)</th>
                          <th className="px-3 py-2">Z = c₁x + c₂y</th>
                          <th className="px-3 py-2 font-sans">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-[#293950]">
                        {lppResult.vertices.map((v, idx) => (
                          <tr
                            key={idx}
                            className={
                              v.isOptimal
                                ? 'bg-emerald-50/80 dark:bg-emerald-950/40 font-bold text-emerald-900 dark:text-emerald-100'
                                : idx % 2 === 0
                                  ? 'bg-white dark:bg-[#111C2E]'
                                  : 'bg-[#F8FAFC] dark:bg-[#17243A]'
                            }
                          >
                            <td className="px-3 py-2">
                              ({v.xLabel}, {v.yLabel})
                            </td>
                            <td className="px-3 py-2">{v.zLabel}</td>
                            <td className="px-3 py-2 font-sans">
                              {v.isOptimal ? 'Optimal' : 'Feasible'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>
              )
            }
          />
        )}
      </div>
    </div>
  );
}
