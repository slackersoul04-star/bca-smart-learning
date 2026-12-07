import { RotateCcw, Sparkles } from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  solveLogicAndBoolean,
  solvePredicateLogic,
} from '../../lib/mathSolver/logicSolver';
import { StepSolutionCard } from './StepSolutionCard';

type LogicMode = 'propositional' | 'predicate';
type QuantifierKind = 'forall' | 'exists' | 'forall_exists' | 'exists_forall';

const LOGIC_EXAMPLES = [
  { label: 'Contrapositive (Tautology)', expr: '(P -> Q) <-> (~Q -> ~P)' },
  { label: 'Boolean SOP Simplify', expr: "A'B'C + A'BC + AB'C + ABC" },
  { label: 'De Morgan Check', expr: '!(P && Q) <-> (!P || !Q)' },
  { label: 'XOR Implication', expr: '(P ^ Q) -> (P || Q)' },
];

const OPERATOR_BUTTONS = ['AND', 'OR', 'NOT', 'XOR', '->', '<->', "'", '(', ')'];

export function LogicTab() {
  const [subMode, setSubMode] = useState<LogicMode>('propositional');

  // Propositional state
  const [expression, setExpression] = useState(LOGIC_EXAMPLES[0].expr);
  const [truthFormat, setTruthFormat] = useState<'TF' | '10'>('TF');
  const [exampleIdx, setExampleIdx] = useState(0);

  // Predicate state
  const [quantifier, setQuantifier] = useState<QuantifierKind>('forall');
  const [domainInput, setDomainInput] = useState('1, 2, 3, 4, 5');
  const [predicateExpr, setPredicateExpr] = useState('x^2 < 30');

  const result = useMemo(
    () => solveLogicAndBoolean(expression, { truthFormat }),
    [expression, truthFormat]
  );

  const predicateResult = useMemo(
    () =>
      solvePredicateLogic({
        quantifier,
        rawDomain: domainInput,
        predicate: predicateExpr,
      }),
    [quantifier, domainInput, predicateExpr]
  );

  const handleLoadExample = () => {
    if (subMode === 'propositional') {
      const nextIdx = (exampleIdx + 1) % LOGIC_EXAMPLES.length;
      setExampleIdx(nextIdx);
      setExpression(LOGIC_EXAMPLES[nextIdx].expr);
    } else {
      if (quantifier === 'forall') {
        setQuantifier('exists');
        setDomainInput('2, 4, 6, 7, 8');
        setPredicateExpr('prime(x) AND x > 5');
      } else if (quantifier === 'exists') {
        setQuantifier('forall_exists');
        setDomainInput('1, 2, 3, 4');
        setPredicateExpr('x + y = 5');
      } else {
        setQuantifier('forall');
        setDomainInput('-2, -1, 0, 1, 2');
        setPredicateExpr('x^2 <= 4');
      }
    }
  };

  const appendToken = (tok: string) => {
    setExpression((prev) => {
      const trimmed = prev.trimEnd();
      if (!trimmed) return tok;
      if (tok === "'" || tok === ')') return `${trimmed}${tok}`;
      if (trimmed.endsWith('(')) return `${trimmed}${tok}`;
      return `${trimmed} ${tok}`;
    });
  };

  return (
    <div className="lg:grid lg:grid-cols-12 lg:gap-5 lg:items-start space-y-4 lg:space-y-0">
      {/* Input Column */}
      <div className="lg:col-span-5 bg-white dark:bg-[#17243A] rounded-2xl p-4 border border-slate-200/80 dark:border-[#293950] shadow-xs space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-[#F1F5F9]">
              Logic &amp; Boolean Algebra
            </h2>
            <p className="text-xs text-slate-500 dark:text-[#A7B4C7]">
              Truth tables, Boolean simplification &amp; Predicate quantifiers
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

        {/* Mode Switch */}
        <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[#F6F8FC] dark:bg-[#111C2E] border border-slate-200/70 dark:border-[#293950]">
          <button
            type="button"
            onClick={() => setSubMode('propositional')}
            className={`min-h-[36px] rounded-lg text-xs font-bold transition-all ${
              subMode === 'propositional'
                ? 'bg-white dark:bg-[#19365F] text-[#0F2747] dark:text-[#F1F5F9] shadow-xs'
                : 'text-slate-600 dark:text-[#A7B4C7]'
            }`}
          >
            Propositional / Boolean
          </button>
          <button
            type="button"
            onClick={() => setSubMode('predicate')}
            className={`min-h-[36px] rounded-lg text-xs font-bold transition-all ${
              subMode === 'predicate'
                ? 'bg-white dark:bg-[#19365F] text-[#0F2747] dark:text-[#F1F5F9] shadow-xs'
                : 'text-slate-600 dark:text-[#A7B4C7]'
            }`}
          >
            Predicate (∀ / ∃)
          </button>
        </div>

        {subMode === 'propositional' ? (
          <>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="logic-expr-input"
              className="text-xs font-semibold text-slate-700 dark:text-[#F1F5F9]"
            >
              Expression
            </label>
            <div className="inline-flex items-center rounded-lg bg-[#F6F8FC] dark:bg-[#111C2E] border border-slate-200 dark:border-[#293950] p-0.5">
              {(['TF', '10'] as const).map((fmt) => (
                <button
                  key={fmt}
                  type="button"
                  onClick={() => setTruthFormat(fmt)}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-mono-code font-bold transition-colors ${
                    truthFormat === fmt
                      ? 'bg-[#0F2747] dark:bg-[#19365F] text-white dark:text-[#73A8FF]'
                      : 'text-slate-500 dark:text-[#A7B4C7]'
                  }`}
                >
                  {fmt === 'TF' ? 'T / F' : '1 / 0'}
                </button>
              ))}
            </div>
          </div>

          <input
            id="logic-expr-input"
            type="text"
            value={expression}
            onChange={(e) => setExpression(e.target.value)}
            placeholder="e.g. (P -> Q) <-> (~Q -> ~P) or A'B + AB'"
            className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#F6F8FC] dark:bg-[#111C2E] border border-slate-200 dark:border-[#293950] font-mono-code text-sm text-slate-900 dark:text-[#F1F5F9] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0F2747] dark:focus:ring-[#73A8FF] select-text"
          />
        </div>

        {/* Quick Operator Keypad */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-slate-500 dark:text-[#A7B4C7]">
              Quick Operators
            </span>
            <button
              type="button"
              onClick={() => setExpression('')}
              className="text-[11px] font-semibold text-slate-500 dark:text-[#A7B4C7] hover:text-rose-600 inline-flex items-center gap-1"
            >
              <RotateCcw size={11} />
              <span>Clear</span>
            </button>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {OPERATOR_BUTTONS.map((op) => (
              <button
                key={op}
                type="button"
                onClick={() => appendToken(op)}
                className="min-h-[34px] px-2.5 rounded-lg bg-[#F6F8FC] dark:bg-[#111C2E] border border-slate-200/80 dark:border-[#293950] font-mono-code text-xs font-semibold text-[#0F2747] dark:text-[#73A8FF] hover:bg-slate-100 dark:hover:bg-[#19365F] active:scale-95 transition-all"
              >
                {op}
              </button>
            ))}
          </div>
        </div>

        {/* Quick Presets */}
        <div className="pt-1 border-t border-slate-100 dark:border-[#293950] flex flex-wrap gap-1.5">
          {LOGIC_EXAMPLES.map((ex, i) => (
            <button
              key={ex.label}
              type="button"
              onClick={() => {
                setExampleIdx(i);
                setExpression(ex.expr);
              }}
              className="min-h-[32px] px-2.5 rounded-lg bg-slate-50 dark:bg-[#111C2E] border border-slate-200/70 dark:border-[#293950] text-[11px] font-medium text-slate-700 dark:text-[#A7B4C7] hover:text-[#0F2747] dark:hover:text-[#F1F5F9] whitespace-nowrap"
            >
              {ex.label}
            </button>
          ))}
        </div>
          </>
        ) : (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-1.5">
              {[
                { id: 'forall', label: '∀x P(x)' },
                { id: 'exists', label: '∃x P(x)' },
                { id: 'forall_exists', label: '∀x ∃y P(x,y)' },
                { id: 'exists_forall', label: '∃x ∀y P(x,y)' },
              ].map((q) => (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => setQuantifier(q.id as QuantifierKind)}
                  className={`min-h-[36px] px-2.5 rounded-xl font-mono-code text-xs font-bold border transition-all ${
                    quantifier === q.id
                      ? 'bg-[#0F2747] dark:bg-[#19365F] border-transparent text-white dark:text-[#73A8FF]'
                      : 'bg-[#F6F8FC] dark:bg-[#111C2E] border-slate-200 dark:border-[#293950] text-slate-700 dark:text-[#A7B4C7]'
                  }`}
                >
                  {q.label}
                </button>
              ))}
            </div>

            <div className="space-y-1">
              <label
                htmlFor="pred-domain"
                className="text-xs font-semibold text-slate-700 dark:text-[#F1F5F9]"
              >
                Universe of Discourse D (numbers)
              </label>
              <input
                id="pred-domain"
                type="text"
                value={domainInput}
                onChange={(e) => setDomainInput(e.target.value)}
                placeholder="1, 2, 3, 4, 5"
                className="w-full min-h-[42px] px-3 rounded-xl bg-[#F6F8FC] dark:bg-[#111C2E] border border-slate-200 dark:border-[#293950] font-mono-code text-sm text-slate-900 dark:text-[#F1F5F9]"
              />
            </div>

            <div className="space-y-1">
              <label
                htmlFor="pred-expr"
                className="text-xs font-semibold text-slate-700 dark:text-[#F1F5F9]"
              >
                Predicate P(x{quantifier.includes('_') ? ', y' : ''})
              </label>
              <input
                id="pred-expr"
                type="text"
                value={predicateExpr}
                onChange={(e) => setPredicateExpr(e.target.value)}
                placeholder="e.g. x^2 < 30 or even(x) -> x > 0"
                className="w-full min-h-[42px] px-3 rounded-xl bg-[#F6F8FC] dark:bg-[#111C2E] border border-slate-200 dark:border-[#293950] font-mono-code text-sm text-slate-900 dark:text-[#F1F5F9]"
              />
              <p className="text-[11px] text-slate-500 dark:text-[#A7B4C7]">
                Supports =, !=, &lt;, &lt;=, &gt;, &gt;=, AND, OR, -&gt;, even(x), odd(x), prime(x).
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Output Column */}
      <div className="lg:col-span-7">
        {subMode === 'propositional' ? (
          <StepSolutionCard
            outcome={result}
          extraContent={
            result.ok && (
              <div className="space-y-3.5">
                {/* Summary Strip */}
                <section className="bg-white dark:bg-[#17243A] rounded-2xl p-4 border border-slate-200/80 dark:border-[#293950] shadow-xs grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="rounded-xl p-3 bg-[#F6F8FC] dark:bg-[#111C2E] border border-slate-200/70 dark:border-[#293950] space-y-0.5">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-[#A7B4C7]">
                      Classification
                    </p>
                    <p className="text-sm font-bold text-[#0F2747] dark:text-[#73A8FF]">
                      {result.classification}
                    </p>
                  </div>
                  <div className="rounded-xl p-3 bg-[#F6F8FC] dark:bg-[#111C2E] border border-slate-200/70 dark:border-[#293950] space-y-0.5">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-[#A7B4C7]">
                      Simplified Boolean Form
                    </p>
                    <p className="font-mono-code text-sm font-bold text-[#0F2747] dark:text-[#73A8FF] break-words">
                      {result.simplifiedSop}
                    </p>
                  </div>
                </section>

                {/* Truth Table */}
                <section className="bg-white dark:bg-[#17243A] rounded-2xl border border-slate-200/80 dark:border-[#293950] shadow-xs overflow-hidden">
                  <div className="px-4 py-2.5 bg-[#F6F8FC] dark:bg-[#111C2E] border-b border-slate-200/70 dark:border-[#293950] flex items-center justify-between gap-2 text-xs">
                    <span className="font-bold text-[#0F2747] dark:text-[#F1F5F9]">
                      Truth Table
                    </span>
                    <span className="font-mono-code text-slate-500 dark:text-[#A7B4C7] tabular-nums">
                      {result.rows.length} rows
                    </span>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-center border-collapse font-mono-code text-xs tabular-nums">
                      <thead className="bg-[#0F2747] dark:bg-[#19365F] text-white">
                        <tr>
                          {result.headers.map((h, i) => (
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
                        {result.rows.map((row, rIdx) => {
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
              </div>
            )
          }
          />
        ) : (
          <StepSolutionCard
            outcome={predicateResult}
            extraContent={
              predicateResult.ok &&
              predicateResult.rows.length > 0 && (
                <section className="bg-white dark:bg-[#17243A] rounded-2xl border border-slate-200/80 dark:border-[#293950] shadow-xs overflow-hidden">
                  <div className="px-4 py-2.5 bg-[#F6F8FC] dark:bg-[#111C2E] border-b border-slate-200/70 dark:border-[#293950] flex items-center justify-between gap-2 text-xs">
                    <span className="font-bold text-[#0F2747] dark:text-[#F1F5F9]">
                      Domain Evaluation Table
                    </span>
                    <span className="font-mono-code text-slate-500 dark:text-[#A7B4C7] tabular-nums">
                      {predicateResult.rows.length} elements
                    </span>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse font-mono-code text-xs tabular-nums">
                      <thead className="bg-[#0F2747] dark:bg-[#19365F] text-white">
                        <tr>
                          <th className="px-3 py-2">x</th>
                          <th className="px-3 py-2">Evaluation</th>
                          <th className="px-3 py-2 text-center">Truth</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-[#293950]">
                        {predicateResult.rows.map((r, idx) => (
                          <tr
                            key={idx}
                            className={
                              idx % 2 === 0
                                ? 'bg-white dark:bg-[#111C2E]'
                                : 'bg-[#F8FAFC] dark:bg-[#17243A]'
                            }
                          >
                            <td className="px-3 py-2 font-bold text-[#0F2747] dark:text-[#73A8FF]">
                              {r.xValue}
                            </td>
                            <td className="px-3 py-2 text-slate-600 dark:text-[#A7B4C7]">
                              {r.evaluationNote}
                            </td>
                            <td
                              className={`px-3 py-2 text-center font-bold ${
                                r.satisfied
                                  ? 'text-emerald-700 dark:text-emerald-300 bg-emerald-50/60 dark:bg-emerald-950/30'
                                  : 'text-rose-700 dark:text-rose-300 bg-rose-50/40 dark:bg-rose-950/20'
                              }`}
                            >
                              {r.satisfied ? 'T' : 'F'}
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
