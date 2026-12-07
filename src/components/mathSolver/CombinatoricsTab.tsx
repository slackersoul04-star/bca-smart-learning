import { Sparkles } from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  solveBinomialExpansion,
  solveCircularAndRepetitionPermutations,
  solvePermutationCombination,
  solveRecurrenceRelation,
} from '../../lib/mathSolver/combinatoricsSolver';
import { StepSolutionCard } from './StepSolutionCard';

type CombSubMode = 'counting' | 'binomial' | 'recurrence';
type CountingOp =
  | 'ncr'
  | 'npr'
  | 'factorial'
  | 'circular'
  | 'rep_power'
  | 'rep_multiset';

export function CombinatoricsTab() {
  const [subMode, setSubMode] = useState<CombSubMode>('counting');

  // Counting state
  const [countOp, setCountOp] = useState<CountingOp>('ncr');
  const [nVal, setNVal] = useState('8');
  const [rVal, setRVal] = useState('3');
  const [repeatCounts, setRepeatCounts] = useState('2, 2, 1');

  // Binomial state
  const [termA, setTermA] = useState('2x');
  const [termB, setTermB] = useState('-3');
  const [binomN, setBinomN] = useState('4');

  // Recurrence state: a_n = c1*a_{n-1} + c2*a_{n-2} + d
  const [c1, setC1] = useState('5');
  const [c2, setC2] = useState('-6');
  const [constantD, setConstantD] = useState('0');
  const [a0, setA0] = useState('1');
  const [a1, setA1] = useState('4');
  const [numTerms, setNumTerms] = useState('8');

  const countResult = useMemo(() => {
    const n = Number(nVal || 0);
    const r = Number(rVal || 0);
    if (
      countOp === 'circular' ||
      countOp === 'rep_power' ||
      countOp === 'rep_multiset'
    ) {
      return solveCircularAndRepetitionPermutations({
        mode: countOp,
        n,
        r,
        repeatCountsRaw: repeatCounts,
      });
    }
    return solvePermutationCombination(countOp, n, r);
  }, [countOp, nVal, rVal, repeatCounts]);

  const binomResult = useMemo(
    () => solveBinomialExpansion(termA, termB, Number(binomN || 0)),
    [termA, termB, binomN]
  );

  const recResult = useMemo(
    () =>
      solveRecurrenceRelation({
        c1: Number(c1 || 0),
        c2: Number(c2 || 0),
        constantD: Number(constantD || 0),
        a0: Number(a0 || 0),
        a1: Number(a1 || 0),
        numTerms: Number(numTerms || 8),
      }),
    [c1, c2, constantD, a0, a1, numTerms]
  );

  const handleLoadExample = () => {
    if (subMode === 'counting') {
      setCountOp('ncr');
      setNVal('10');
      setRVal('4');
    } else if (subMode === 'binomial') {
      setTermA('x');
      setTermB('2y');
      setBinomN('5');
    } else {
      // Classic Fibonacci or repeated root
      setC1('1');
      setC2('1');
      setConstantD('0');
      setA0('0');
      setA1('1');
      setNumTerms('9');
    }
  };

  return (
    <div className="lg:grid lg:grid-cols-12 lg:gap-5 lg:items-start space-y-4 lg:space-y-0">
      {/* Input Column */}
      <div className="lg:col-span-5 bg-white dark:bg-[#17243A] rounded-2xl p-4 border border-slate-200/80 dark:border-[#293950] shadow-xs space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-[#F1F5F9]">
              Combinatorics &amp; Recurrence
            </h2>
            <p className="text-xs text-slate-500 dark:text-[#A7B4C7]">
              ⁿPᵣ, ⁿCᵣ, Binomial expansion &amp; recurrence relations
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
            { id: 'counting', label: 'ⁿPᵣ / ⁿCᵣ' },
            { id: 'binomial', label: 'Binomial' },
            { id: 'recurrence', label: 'Recurrence' },
          ].map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setSubMode(m.id as CombSubMode)}
              className={`min-h-[38px] rounded-lg text-xs font-bold transition-all whitespace-nowrap ${
                subMode === m.id
                  ? 'bg-white dark:bg-[#19365F] text-[#0F2747] dark:text-[#F1F5F9] shadow-xs'
                  : 'text-slate-600 dark:text-[#A7B4C7]'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>

        {subMode === 'counting' && (
          <div className="space-y-3">
            <div className="grid grid-cols-3 gap-1.5">
              {[
                { id: 'ncr', label: 'ⁿCᵣ (Choose)' },
                { id: 'npr', label: 'ⁿPᵣ (Permute)' },
                { id: 'factorial', label: 'n! (Fact)' },
                { id: 'circular', label: '(n−1)! Circ.' },
                { id: 'rep_power', label: 'nʳ Repeat' },
                { id: 'rep_multiset', label: 'n!/Πrᵢ!' },
              ].map((op) => (
                <button
                  key={op.id}
                  type="button"
                  onClick={() => setCountOp(op.id as CountingOp)}
                  className={`min-h-[36px] px-2 rounded-xl text-xs font-semibold border transition-all whitespace-nowrap ${
                    countOp === op.id
                      ? 'bg-[#0F2747] dark:bg-[#19365F] border-transparent text-white dark:text-[#73A8FF]'
                      : 'bg-[#F6F8FC] dark:bg-[#111C2E] border-slate-200 dark:border-[#293950] text-slate-700 dark:text-[#A7B4C7]'
                  }`}
                >
                  {op.label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div className="space-y-1">
                <label
                  htmlFor="comb-n"
                  className="text-xs font-semibold text-slate-700 dark:text-[#F1F5F9]"
                >
                  n (Total items)
                </label>
                <input
                  id="comb-n"
                  type="number"
                  min={0}
                  max={100}
                  inputMode="numeric"
                  value={nVal}
                  onChange={(e) => setNVal(e.target.value)}
                  className="w-full min-h-[42px] px-3 rounded-xl bg-[#F6F8FC] dark:bg-[#111C2E] border border-slate-200 dark:border-[#293950] font-mono-code text-sm text-slate-900 dark:text-[#F1F5F9] tabular-nums"
                />
              </div>

              {(countOp === 'ncr' ||
                countOp === 'npr' ||
                countOp === 'rep_power') && (
                <div className="space-y-1">
                  <label
                    htmlFor="comb-r"
                    className="text-xs font-semibold text-slate-700 dark:text-[#F1F5F9]"
                  >
                    r (Selection)
                  </label>
                  <input
                    id="comb-r"
                    type="number"
                    min={0}
                    max={100}
                    inputMode="numeric"
                    value={rVal}
                    onChange={(e) => setRVal(e.target.value)}
                    className="w-full min-h-[42px] px-3 rounded-xl bg-[#F6F8FC] dark:bg-[#111C2E] border border-slate-200 dark:border-[#293950] font-mono-code text-sm text-slate-900 dark:text-[#F1F5F9] tabular-nums"
                  />
                </div>
              )}

              {countOp === 'rep_multiset' && (
                <div className="space-y-1">
                  <label
                    htmlFor="comb-rep"
                    className="text-xs font-semibold text-slate-700 dark:text-[#F1F5F9]"
                  >
                    Repeat Counts r₁, r₂…
                  </label>
                  <input
                    id="comb-rep"
                    type="text"
                    value={repeatCounts}
                    onChange={(e) => setRepeatCounts(e.target.value)}
                    placeholder="2, 2, 1"
                    className="w-full min-h-[42px] px-3 rounded-xl bg-[#F6F8FC] dark:bg-[#111C2E] border border-slate-200 dark:border-[#293950] font-mono-code text-sm text-slate-900 dark:text-[#F1F5F9]"
                  />
                </div>
              )}
            </div>
          </div>
        )}

        {subMode === 'binomial' && (
          <div className="space-y-3">
            <p className="text-xs text-slate-500 dark:text-[#A7B4C7]">
              Expand <span className="font-mono-code font-bold">(a + b)ⁿ</span>
            </p>
            <div className="grid grid-cols-3 gap-2">
              <div className="space-y-1">
                <label
                  htmlFor="binom-a"
                  className="text-xs font-semibold text-slate-700 dark:text-[#F1F5F9]"
                >
                  Term a
                </label>
                <input
                  id="binom-a"
                  type="text"
                  value={termA}
                  onChange={(e) => setTermA(e.target.value)}
                  placeholder="2x"
                  className="w-full min-h-[42px] px-3 rounded-xl bg-[#F6F8FC] dark:bg-[#111C2E] border border-slate-200 dark:border-[#293950] font-mono-code text-sm text-slate-900 dark:text-[#F1F5F9]"
                />
              </div>
              <div className="space-y-1">
                <label
                  htmlFor="binom-b"
                  className="text-xs font-semibold text-slate-700 dark:text-[#F1F5F9]"
                >
                  Term b
                </label>
                <input
                  id="binom-b"
                  type="text"
                  value={termB}
                  onChange={(e) => setTermB(e.target.value)}
                  placeholder="-3"
                  className="w-full min-h-[42px] px-3 rounded-xl bg-[#F6F8FC] dark:bg-[#111C2E] border border-slate-200 dark:border-[#293950] font-mono-code text-sm text-slate-900 dark:text-[#F1F5F9]"
                />
              </div>
              <div className="space-y-1">
                <label
                  htmlFor="binom-n"
                  className="text-xs font-semibold text-slate-700 dark:text-[#F1F5F9]"
                >
                  Power n
                </label>
                <input
                  id="binom-n"
                  type="number"
                  min={0}
                  max={10}
                  inputMode="numeric"
                  value={binomN}
                  onChange={(e) => setBinomN(e.target.value)}
                  className="w-full min-h-[42px] px-3 rounded-xl bg-[#F6F8FC] dark:bg-[#111C2E] border border-slate-200 dark:border-[#293950] font-mono-code text-sm text-slate-900 dark:text-[#F1F5F9] tabular-nums"
                />
              </div>
            </div>
          </div>
        )}

        {subMode === 'recurrence' && (
          <div className="space-y-3">
            <p className="font-mono-code text-xs font-semibold text-[#0F2747] dark:text-[#73A8FF]">
              aₙ = c₁·aₙ₋₁ + c₂·aₙ₋₂ + d
            </p>
            <div className="grid grid-cols-3 gap-2">
              <div className="space-y-1">
                <label
                  htmlFor="rec-c1"
                  className="text-xs font-semibold text-slate-700 dark:text-[#F1F5F9]"
                >
                  c₁
                </label>
                <input
                  id="rec-c1"
                  type="number"
                  step="any"
                  value={c1}
                  onChange={(e) => setC1(e.target.value)}
                  className="w-full min-h-[40px] px-2.5 rounded-xl bg-[#F6F8FC] dark:bg-[#111C2E] border border-slate-200 dark:border-[#293950] font-mono-code text-sm text-slate-900 dark:text-[#F1F5F9] tabular-nums"
                />
              </div>
              <div className="space-y-1">
                <label
                  htmlFor="rec-c2"
                  className="text-xs font-semibold text-slate-700 dark:text-[#F1F5F9]"
                >
                  c₂
                </label>
                <input
                  id="rec-c2"
                  type="number"
                  step="any"
                  value={c2}
                  onChange={(e) => setC2(e.target.value)}
                  className="w-full min-h-[40px] px-2.5 rounded-xl bg-[#F6F8FC] dark:bg-[#111C2E] border border-slate-200 dark:border-[#293950] font-mono-code text-sm text-slate-900 dark:text-[#F1F5F9] tabular-nums"
                />
              </div>
              <div className="space-y-1">
                <label
                  htmlFor="rec-d"
                  className="text-xs font-semibold text-slate-700 dark:text-[#F1F5F9]"
                >
                  d (const)
                </label>
                <input
                  id="rec-d"
                  type="number"
                  step="any"
                  value={constantD}
                  onChange={(e) => setConstantD(e.target.value)}
                  className="w-full min-h-[40px] px-2.5 rounded-xl bg-[#F6F8FC] dark:bg-[#111C2E] border border-slate-200 dark:border-[#293950] font-mono-code text-sm text-slate-900 dark:text-[#F1F5F9] tabular-nums"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div className="space-y-1">
                <label
                  htmlFor="rec-a0"
                  className="text-xs font-semibold text-slate-700 dark:text-[#F1F5F9]"
                >
                  Initial a₀
                </label>
                <input
                  id="rec-a0"
                  type="number"
                  step="any"
                  value={a0}
                  onChange={(e) => setA0(e.target.value)}
                  className="w-full min-h-[40px] px-2.5 rounded-xl bg-[#F6F8FC] dark:bg-[#111C2E] border border-slate-200 dark:border-[#293950] font-mono-code text-sm text-slate-900 dark:text-[#F1F5F9] tabular-nums"
                />
              </div>
              <div className="space-y-1">
                <label
                  htmlFor="rec-a1"
                  className="text-xs font-semibold text-slate-700 dark:text-[#F1F5F9]"
                >
                  Initial a₁
                </label>
                <input
                  id="rec-a1"
                  type="number"
                  step="any"
                  value={a1}
                  onChange={(e) => setA1(e.target.value)}
                  className="w-full min-h-[40px] px-2.5 rounded-xl bg-[#F6F8FC] dark:bg-[#111C2E] border border-slate-200 dark:border-[#293950] font-mono-code text-sm text-slate-900 dark:text-[#F1F5F9] tabular-nums"
                />
              </div>
              <div className="space-y-1">
                <label
                  htmlFor="rec-terms"
                  className="text-xs font-semibold text-slate-700 dark:text-[#F1F5F9]"
                >
                  Terms (3–16)
                </label>
                <input
                  id="rec-terms"
                  type="number"
                  min={3}
                  max={16}
                  value={numTerms}
                  onChange={(e) => setNumTerms(e.target.value)}
                  className="w-full min-h-[40px] px-2.5 rounded-xl bg-[#F6F8FC] dark:bg-[#111C2E] border border-slate-200 dark:border-[#293950] font-mono-code text-sm text-slate-900 dark:text-[#F1F5F9] tabular-nums"
                />
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Output Column */}
      <div className="lg:col-span-7">
        {subMode === 'counting' && <StepSolutionCard outcome={countResult} />}
        {subMode === 'binomial' && <StepSolutionCard outcome={binomResult} />}
        {subMode === 'recurrence' && (
          <StepSolutionCard
            outcome={recResult}
            extraContent={
              recResult.ok && (
                <section className="bg-white dark:bg-[#17243A] rounded-2xl p-4 border border-slate-200/80 dark:border-[#293950] shadow-xs space-y-2.5">
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-[#A7B4C7]">
                    Generated Sequence Terms
                  </p>
                  <div className="grid grid-cols-4 sm:grid-cols-5 gap-1.5">
                    {recResult.terms.map((t) => (
                      <div
                        key={t.index}
                        className="rounded-xl px-2 py-1.5 bg-[#F6F8FC] dark:bg-[#111C2E] border border-slate-200/70 dark:border-[#293950] text-center"
                      >
                        <p className="font-mono-code text-[10px] text-slate-500 dark:text-[#A7B4C7]">
                          a_{t.index}
                        </p>
                        <p className="font-mono-code text-xs font-bold text-[#0F2747] dark:text-[#73A8FF] tabular-nums truncate">
                          {t.value}
                        </p>
                      </div>
                    ))}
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
