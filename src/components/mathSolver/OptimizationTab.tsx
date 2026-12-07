import { Plus, Sparkles, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  solveLppCornerPoint,
  type LppConstraint,
} from '../../lib/mathSolver/calculusLppSolver';
import {
  solveGradientDescent,
  solveSimplexLpp,
  type SimplexConstraintInput,
} from '../../lib/mathSolver/optimizationSolver';
import { formatMathNumber } from '../../lib/mathSolver/types';
import { StepSolutionCard } from './StepSolutionCard';

type OptMode = 'simplex' | 'graphical' | 'gradient';

interface ConstraintDraft {
  id: string;
  c1: string;
  c2: string;
  c3: string;
  op: '<=' | '>=' | '=';
  rhs: string;
}

const DEFAULT_SIMPLEX_CONS: ConstraintDraft[] = [
  { id: 's1', c1: '2', c2: '1', c3: '1', op: '<=', rhs: '20' },
  { id: 's2', c1: '1', c2: '2', c3: '1', op: '<=', rhs: '16' },
];

function toNum(raw: string): number {
  const n = Number(raw);
  return Number.isFinite(n) ? n : 0;
}

export function OptimizationTab() {
  const [subMode, setSubMode] = useState<OptMode>('simplex');

  // LPP shared state
  const [sense, setSense] = useState<'max' | 'min'>('max');
  const [numVars, setNumVars] = useState<2 | 3>(2);
  const [obj1, setObj1] = useState('40');
  const [obj2, setObj2] = useState('30');
  const [obj3, setObj3] = useState('20');
  const [nonNegative, setNonNegative] = useState(true);
  const [constraints, setConstraints] =
    useState<ConstraintDraft[]>(DEFAULT_SIMPLEX_CONS);

  // Gradient Descent state
  const [gdExpr, setGdExpr] = useState('x^2 - 4*x + 5');
  const [gdX0, setGdX0] = useState('0');
  const [gdAlpha, setGdAlpha] = useState('0.2');
  const [gdIters, setGdIters] = useState('8');

  const simplexResult = useMemo(() => {
    const parsed: SimplexConstraintInput[] = constraints.map((c) => ({
      coeffs:
        numVars === 2
          ? [toNum(c.c1), toNum(c.c2)]
          : [toNum(c.c1), toNum(c.c2), toNum(c.c3)],
      op: c.op,
      rhs: toNum(c.rhs),
    }));
    return solveSimplexLpp({
      sense,
      numVars,
      objectiveCoeffs:
        numVars === 2
          ? [toNum(obj1), toNum(obj2)]
          : [toNum(obj1), toNum(obj2), toNum(obj3)],
      constraints: parsed,
    });
  }, [sense, numVars, obj1, obj2, obj3, constraints]);

  const graphicalResult = useMemo(() => {
    const parsed: LppConstraint[] = constraints.map((c) => ({
      a: toNum(c.c1),
      b: toNum(c.c2),
      op: c.op,
      rhs: toNum(c.rhs),
    }));
    return solveLppCornerPoint({
      sense,
      c1: toNum(obj1),
      c2: toNum(obj2),
      constraints: parsed,
      nonNegative,
    });
  }, [sense, obj1, obj2, constraints, nonNegative]);

  const gdResult = useMemo(
    () =>
      solveGradientDescent({
        exprRaw: gdExpr,
        x0: toNum(gdX0),
        alpha: toNum(gdAlpha),
        iterations: toNum(gdIters),
      }),
    [gdExpr, gdX0, gdAlpha, gdIters]
  );

  const handleLoadExample = () => {
    if (subMode === 'simplex') {
      setSense('max');
      setNumVars(3);
      setObj1('3');
      setObj2('5');
      setObj3('4');
      setConstraints([
        { id: 'ex1', c1: '2', c2: '3', c3: '0', op: '<=', rhs: '8' },
        { id: 'ex2', c1: '0', c2: '2', c3: '5', op: '<=', rhs: '10' },
        { id: 'ex3', c1: '3', c2: '2', c3: '4', op: '<=', rhs: '15' },
      ]);
    } else if (subMode === 'graphical') {
      setSense('min');
      setNumVars(2);
      setObj1('20');
      setObj2('10');
      setNonNegative(true);
      setConstraints([
        { id: 'g1', c1: '1', c2: '2', c3: '0', op: '<=', rhs: '40' },
        { id: 'g2', c1: '3', c2: '1', c3: '0', op: '>=', rhs: '30' },
        { id: 'g3', c1: '4', c2: '3', c3: '0', op: '>=', rhs: '60' },
      ]);
    } else {
      setGdExpr('x^4 - 3*x^3 + 2');
      setGdX0('3.5');
      setGdAlpha('0.04');
      setGdIters('10');
    }
  };

  const handleAddConstraint = () => {
    setConstraints((prev) => [
      ...prev,
      {
        id: `c-${Date.now()}`,
        c1: '1',
        c2: '1',
        c3: '1',
        op: '<=',
        rhs: '10',
      },
    ]);
  };

  const activeVars = subMode === 'graphical' ? 2 : numVars;

  return (
    <div className="lg:grid lg:grid-cols-12 lg:gap-5 lg:items-start space-y-4 lg:space-y-0">
      {/* Input Column */}
      <div className="lg:col-span-5 bg-white dark:bg-[#17243A] rounded-2xl p-4 border border-slate-200/80 dark:border-[#293950] shadow-xs space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-[#F1F5F9]">
              Unit VI · Optimization
            </h2>
            <p className="text-xs text-slate-500 dark:text-[#A7B4C7]">
              Simplex tableau, graphical LPP &amp; gradient descent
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
        <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[#F6F8FC] dark:bg-[#111C2E] border border-slate-200/70 dark:border-[#293950]">
          {[
            { id: 'simplex', label: 'Simplex' },
            { id: 'graphical', label: 'Graphical' },
            { id: 'gradient', label: 'Grad Descent' },
          ].map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setSubMode(m.id as OptMode)}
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

        {subMode !== 'gradient' ? (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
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

              {subMode === 'simplex' && (
                <div className="inline-flex items-center rounded-xl bg-[#F6F8FC] dark:bg-[#111C2E] border border-slate-200 dark:border-[#293950] p-0.5">
                  {([2, 3] as const).map((nv) => (
                    <button
                      key={nv}
                      type="button"
                      onClick={() => setNumVars(nv)}
                      className={`min-h-[32px] px-2.5 rounded-lg text-xs font-bold ${
                        numVars === nv
                          ? 'bg-[#0F2747] dark:bg-[#19365F] text-white dark:text-[#73A8FF]'
                          : 'text-slate-600 dark:text-[#A7B4C7]'
                      }`}
                    >
                      {nv} Vars
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Objective Row */}
            <div className="flex flex-wrap items-center gap-1.5 font-mono-code text-xs">
              <span className="font-bold text-[#0F2747] dark:text-[#73A8FF] shrink-0">
                Z =
              </span>
              <input
                type="number"
                step="any"
                aria-label="Objective x1"
                value={obj1}
                onChange={(e) => setObj1(e.target.value)}
                className="w-16 min-h-[38px] px-2 text-center rounded-lg bg-[#F6F8FC] dark:bg-[#111C2E] border border-slate-200 dark:border-[#293950] tabular-nums"
              />
              <span>x₁ +</span>
              <input
                type="number"
                step="any"
                aria-label="Objective x2"
                value={obj2}
                onChange={(e) => setObj2(e.target.value)}
                className="w-16 min-h-[38px] px-2 text-center rounded-lg bg-[#F6F8FC] dark:bg-[#111C2E] border border-slate-200 dark:border-[#293950] tabular-nums"
              />
              <span>x₂</span>
              {activeVars === 3 && (
                <>
                  <span>+</span>
                  <input
                    type="number"
                    step="any"
                    aria-label="Objective x3"
                    value={obj3}
                    onChange={(e) => setObj3(e.target.value)}
                    className="w-16 min-h-[38px] px-2 text-center rounded-lg bg-[#F6F8FC] dark:bg-[#111C2E] border border-slate-200 dark:border-[#293950] tabular-nums"
                  />
                  <span>x₃</span>
                </>
              )}
            </div>

            {/* Constraints */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-700 dark:text-[#F1F5F9]">
                  Subject to Constraints (xᵢ ≥ 0)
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
                  className="flex flex-wrap items-center gap-1 font-mono-code text-xs"
                >
                  <input
                    type="number"
                    step="any"
                    aria-label={`Constraint ${idx + 1} x1`}
                    value={con.c1}
                    onChange={(e) =>
                      setConstraints((prev) =>
                        prev.map((item) =>
                          item.id === con.id
                            ? { ...item, c1: e.target.value }
                            : item
                        )
                      )
                    }
                    className="w-12 min-h-[36px] px-1 text-center rounded-lg bg-[#F6F8FC] dark:bg-[#111C2E] border border-slate-200 dark:border-[#293950] tabular-nums"
                  />
                  <span>x₁+</span>
                  <input
                    type="number"
                    step="any"
                    aria-label={`Constraint ${idx + 1} x2`}
                    value={con.c2}
                    onChange={(e) =>
                      setConstraints((prev) =>
                        prev.map((item) =>
                          item.id === con.id
                            ? { ...item, c2: e.target.value }
                            : item
                        )
                      )
                    }
                    className="w-12 min-h-[36px] px-1 text-center rounded-lg bg-[#F6F8FC] dark:bg-[#111C2E] border border-slate-200 dark:border-[#293950] tabular-nums"
                  />
                  <span>x₂</span>
                  {activeVars === 3 && (
                    <>
                      <span>+</span>
                      <input
                        type="number"
                        step="any"
                        aria-label={`Constraint ${idx + 1} x3`}
                        value={con.c3}
                        onChange={(e) =>
                          setConstraints((prev) =>
                            prev.map((item) =>
                              item.id === con.id
                                ? { ...item, c3: e.target.value }
                                : item
                            )
                          )
                        }
                        className="w-12 min-h-[36px] px-1 text-center rounded-lg bg-[#F6F8FC] dark:bg-[#111C2E] border border-slate-200 dark:border-[#293950] tabular-nums"
                      />
                      <span>x₃</span>
                    </>
                  )}
                  <select
                    aria-label={`Constraint ${idx + 1} op`}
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

              {subMode === 'graphical' && (
                <label className="flex items-center gap-2 pt-1 text-xs font-medium text-slate-700 dark:text-[#A7B4C7] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={nonNegative}
                    onChange={(e) => setNonNegative(e.target.checked)}
                    className="rounded border-slate-300 text-[#0F2747]"
                  />
                  <span>Include non-negativity (x₁ ≥ 0, x₂ ≥ 0)</span>
                </label>
              )}
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="space-y-1">
              <label
                htmlFor="gd-expr"
                className="text-xs font-semibold text-slate-700 dark:text-[#F1F5F9]"
              >
                Differentiable Function f(x)
              </label>
              <input
                id="gd-expr"
                type="text"
                value={gdExpr}
                onChange={(e) => setGdExpr(e.target.value)}
                placeholder="e.g. x^2 - 4*x + 5"
                className="w-full min-h-[42px] px-3 rounded-xl bg-[#F6F8FC] dark:bg-[#111C2E] border border-slate-200 dark:border-[#293950] font-mono-code text-sm text-slate-900 dark:text-[#F1F5F9]"
              />
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div className="space-y-1">
                <label
                  htmlFor="gd-x0"
                  className="text-xs font-semibold text-slate-700 dark:text-[#F1F5F9]"
                >
                  Start x₀
                </label>
                <input
                  id="gd-x0"
                  type="number"
                  step="any"
                  value={gdX0}
                  onChange={(e) => setGdX0(e.target.value)}
                  className="w-full min-h-[40px] px-2.5 rounded-xl bg-[#F6F8FC] dark:bg-[#111C2E] border border-slate-200 dark:border-[#293950] font-mono-code text-sm tabular-nums"
                />
              </div>
              <div className="space-y-1">
                <label
                  htmlFor="gd-alpha"
                  className="text-xs font-semibold text-slate-700 dark:text-[#F1F5F9]"
                >
                  Rate α
                </label>
                <input
                  id="gd-alpha"
                  type="number"
                  step="any"
                  value={gdAlpha}
                  onChange={(e) => setGdAlpha(e.target.value)}
                  className="w-full min-h-[40px] px-2.5 rounded-xl bg-[#F6F8FC] dark:bg-[#111C2E] border border-slate-200 dark:border-[#293950] font-mono-code text-sm tabular-nums"
                />
              </div>
              <div className="space-y-1">
                <label
                  htmlFor="gd-iters"
                  className="text-xs font-semibold text-slate-700 dark:text-[#F1F5F9]"
                >
                  Steps
                </label>
                <input
                  id="gd-iters"
                  type="number"
                  min={1}
                  max={25}
                  value={gdIters}
                  onChange={(e) => setGdIters(e.target.value)}
                  className="w-full min-h-[40px] px-2.5 rounded-xl bg-[#F6F8FC] dark:bg-[#111C2E] border border-slate-200 dark:border-[#293950] font-mono-code text-sm tabular-nums"
                />
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Output Column */}
      <div className="lg:col-span-7">
        {subMode === 'simplex' && (
          <StepSolutionCard
            outcome={simplexResult}
            extraContent={
              simplexResult.ok &&
              simplexResult.tableaus.length > 0 && (
                <div className="space-y-3.5">
                  {simplexResult.tableaus.map((tab) => (
                    <section
                      key={tab.iteration}
                      className="bg-white dark:bg-[#17243A] rounded-2xl border border-slate-200/80 dark:border-[#293950] shadow-xs overflow-hidden"
                    >
                      <div className="px-4 py-2.5 bg-[#F6F8FC] dark:bg-[#111C2E] border-b border-slate-200/70 dark:border-[#293950] flex items-center justify-between gap-2 text-xs">
                        <span className="font-bold text-[#0F2747] dark:text-[#F1F5F9]">
                          {tab.title}
                        </span>
                        {tab.enteringVar && tab.leavingVar && (
                          <span className="font-mono-code text-slate-500 dark:text-[#A7B4C7]">
                            {tab.enteringVar} ↕ {tab.leavingVar}
                          </span>
                        )}
                      </div>
                      <div className="overflow-x-auto">
                        <table className="w-full text-center border-collapse font-mono-code text-xs tabular-nums">
                          <thead className="bg-[#0F2747] dark:bg-[#19365F] text-white">
                            <tr>
                              <th className="px-2.5 py-2">Basic</th>
                              {tab.colHeaders.map((h, ci) => (
                                <th
                                  key={h}
                                  className={`px-2.5 py-2 ${
                                    tab.pivotCol === ci
                                      ? 'bg-amber-600/40 text-amber-200'
                                      : ''
                                  }`}
                                >
                                  {h}
                                </th>
                              ))}
                              <th className="px-2.5 py-2">RHS</th>
                              {tab.ratios && <th className="px-2.5 py-2">Ratio</th>}
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 dark:divide-[#293950]">
                            {tab.rows.map((row, ri) => (
                              <tr
                                key={ri}
                                className={
                                  tab.pivotRow === ri
                                    ? 'bg-amber-50/80 dark:bg-amber-950/30'
                                    : ri % 2 === 0
                                      ? 'bg-white dark:bg-[#111C2E]'
                                      : 'bg-[#F8FAFC] dark:bg-[#17243A]'
                                }
                              >
                                <td className="px-2.5 py-2 font-bold text-[#0F2747] dark:text-[#73A8FF]">
                                  {tab.basicVars[ri]}
                                </td>
                                {row.map((cell, ci) => {
                                  const isPivot =
                                    tab.pivotRow === ri && tab.pivotCol === ci;
                                  return (
                                    <td
                                      key={ci}
                                      className={`px-2.5 py-2 ${
                                        isPivot
                                          ? 'font-bold bg-amber-200/70 dark:bg-amber-500/30 text-amber-950 dark:text-amber-100'
                                          : ''
                                      }`}
                                    >
                                      {formatMathNumber(
                                        Math.abs(cell) < 1e-9 ? 0 : cell,
                                        true
                                      )}
                                    </td>
                                  );
                                })}
                                <td className="px-2.5 py-2 font-semibold">
                                  {formatMathNumber(
                                    Math.abs(tab.rhs[ri]) < 1e-9 ? 0 : tab.rhs[ri],
                                    true
                                  )}
                                </td>
                                {tab.ratios && (
                                  <td className="px-2.5 py-2 text-slate-500 dark:text-[#A7B4C7]">
                                    {tab.ratios[ri]}
                                  </td>
                                )}
                              </tr>
                            ))}
                            {/* Z-row */}
                            <tr className="bg-slate-100 dark:bg-[#19365F]/40 font-bold">
                              <td className="px-2.5 py-2 text-[#0F2747] dark:text-[#73A8FF]">
                                Z
                              </td>
                              {tab.zRow.map((val, ci) => (
                                <td key={ci} className="px-2.5 py-2">
                                  {formatMathNumber(
                                    Math.abs(val) < 1e-9 ? 0 : val,
                                    true
                                  )}
                                </td>
                              ))}
                              <td className="px-2.5 py-2 text-emerald-700 dark:text-emerald-300">
                                {formatMathNumber(
                                  Math.abs(tab.zRhs) < 1e-9 ? 0 : tab.zRhs,
                                  true
                                )}
                              </td>
                              {tab.ratios && <td className="px-2.5 py-2">—</td>}
                            </tr>
                          </tbody>
                        </table>
                      </div>
                    </section>
                  ))}
                </div>
              )
            }
          />
        )}

        {subMode === 'graphical' && (
          <StepSolutionCard
            outcome={graphicalResult}
            extraContent={
              graphicalResult.ok &&
              graphicalResult.vertices.length > 0 && (
                <section className="bg-white dark:bg-[#17243A] rounded-2xl border border-slate-200/80 dark:border-[#293950] shadow-xs overflow-hidden">
                  <div className="px-4 py-2.5 bg-[#F6F8FC] dark:bg-[#111C2E] border-b border-slate-200/70 dark:border-[#293950] text-xs font-bold text-[#0F2747] dark:text-[#F1F5F9]">
                    Feasible Corner-Point Table
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse font-mono-code text-xs tabular-nums">
                      <thead className="bg-[#0F2747] dark:bg-[#19365F] text-white">
                        <tr>
                          <th className="px-3 py-2">Corner (x₁, x₂)</th>
                          <th className="px-3 py-2">Z = c₁x₁ + c₂x₂</th>
                          <th className="px-3 py-2 font-sans">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-[#293950]">
                        {graphicalResult.vertices.map((v, idx) => (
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

        {subMode === 'gradient' && (
          <StepSolutionCard
            outcome={gdResult}
            extraContent={
              gdResult.ok &&
              gdResult.rows.length > 0 && (
                <section className="bg-white dark:bg-[#17243A] rounded-2xl border border-slate-200/80 dark:border-[#293950] shadow-xs overflow-hidden">
                  <div className="px-4 py-2.5 bg-[#F6F8FC] dark:bg-[#111C2E] border-b border-slate-200/70 dark:border-[#293950] flex items-center justify-between gap-2 text-xs">
                    <span className="font-bold text-[#0F2747] dark:text-[#F1F5F9]">
                      Gradient Descent Iterations
                    </span>
                    <span className="font-mono-code text-slate-500 dark:text-[#A7B4C7]">
                      f′(x) = {gdResult.derivativeExpr}
                    </span>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse font-mono-code text-xs tabular-nums">
                      <thead className="bg-[#0F2747] dark:bg-[#19365F] text-white">
                        <tr>
                          <th className="px-3 py-2">k</th>
                          <th className="px-3 py-2">x_k</th>
                          <th className="px-3 py-2">f(x_k)</th>
                          <th className="px-3 py-2">f′(x_k)</th>
                          <th className="px-3 py-2">x_{'{k+1}'}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-[#293950]">
                        {gdResult.rows.map((r, idx) => (
                          <tr
                            key={r.k}
                            className={
                              idx % 2 === 0
                                ? 'bg-white dark:bg-[#111C2E]'
                                : 'bg-[#F8FAFC] dark:bg-[#17243A]'
                            }
                          >
                            <td className="px-3 py-2 font-bold text-[#0F2747] dark:text-[#73A8FF]">
                              {r.k}
                            </td>
                            <td className="px-3 py-2">{r.x}</td>
                            <td className="px-3 py-2">{r.fx}</td>
                            <td className="px-3 py-2">{r.grad}</td>
                            <td className="px-3 py-2 font-semibold text-emerald-700 dark:text-emerald-300">
                              {r.nextX}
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
