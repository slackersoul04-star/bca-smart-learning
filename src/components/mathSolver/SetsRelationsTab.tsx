import { Check, Sparkles, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  solveFunctionProperties,
  solveRelationProperties,
  solveSetOperations,
} from '../../lib/mathSolver/setsRelationsSolver';
import { StepSolutionCard } from './StepSolutionCard';

export function SetsRelationsTab() {
  const [subMode, setSubMode] = useState<'sets' | 'relations' | 'functions'>(
    'sets'
  );

  // Set Ops state
  const [setA, setSetA] = useState('1, 2, 3, 4');
  const [setB, setSetB] = useState('3, 4, 5, 6');
  const [universal, setUniversal] = useState('1, 2, 3, 4, 5, 6, 7, 8');

  // Relation Checker state
  const [relSet, setRelSet] = useState('1, 2, 3');
  const [relPairs, setRelPairs] = useState(
    '(1,1), (2,2), (3,3), (1,2), (2,1)'
  );

  // Function Checker state
  const [fnDomainA, setFnDomainA] = useState('1, 2, 3');
  const [fnCodomainB, setFnCodomainB] = useState('a, b, c');
  const [fnMappings, setFnMappings] = useState('(1,a), (2,b), (3,c)');

  const setResult = useMemo(
    () => solveSetOperations(setA, setB, universal),
    [setA, setB, universal]
  );

  const relResult = useMemo(
    () => solveRelationProperties(relSet, relPairs),
    [relSet, relPairs]
  );

  const fnResult = useMemo(
    () => solveFunctionProperties(fnDomainA, fnCodomainB, fnMappings),
    [fnDomainA, fnCodomainB, fnMappings]
  );

  const handleLoadExample = () => {
    if (subMode === 'sets') {
      setSetA('a, b, c, d');
      setSetB('c, d, e, f');
      setUniversal('a, b, c, d, e, f, g');
    } else if (subMode === 'relations') {
      setRelSet('1, 2, 3, 4');
      setRelPairs('(1,1), (2,2), (3,3), (4,4), (1,2), (2,3), (1,3)');
    } else {
      setFnDomainA('1, 2, 3');
      setFnCodomainB('a, b, c, d');
      setFnMappings('(1,a), (2,b), (3,c)');
    }
  };

  return (
    <div className="lg:grid lg:grid-cols-12 lg:gap-5 lg:items-start space-y-4 lg:space-y-0">
      {/* Input Column */}
      <div className="lg:col-span-5 bg-white dark:bg-[#17243A] rounded-2xl p-4 border border-slate-200/80 dark:border-[#293950] shadow-xs space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-[#F1F5F9]">
              Sets, Relations &amp; Functions
            </h2>
            <p className="text-xs text-slate-500 dark:text-[#A7B4C7]">
              Set algebra, power sets &amp; relation properties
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
        <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[#F6F8FC] dark:bg-[#111C2E] border border-slate-200/70 dark:border-[#293950]">
          <button
            type="button"
            onClick={() => setSubMode('sets')}
            className={`min-h-[38px] rounded-lg text-xs font-bold transition-all whitespace-nowrap ${
              subMode === 'sets'
                ? 'bg-white dark:bg-[#19365F] text-[#0F2747] dark:text-[#F1F5F9] shadow-xs'
                : 'text-slate-600 dark:text-[#A7B4C7]'
            }`}
          >
            Sets
          </button>
          <button
            type="button"
            onClick={() => setSubMode('relations')}
            className={`min-h-[38px] rounded-lg text-xs font-bold transition-all whitespace-nowrap ${
              subMode === 'relations'
                ? 'bg-white dark:bg-[#19365F] text-[#0F2747] dark:text-[#F1F5F9] shadow-xs'
                : 'text-slate-600 dark:text-[#A7B4C7]'
            }`}
          >
            Relations
          </button>
          <button
            type="button"
            onClick={() => setSubMode('functions')}
            className={`min-h-[38px] rounded-lg text-xs font-bold transition-all whitespace-nowrap ${
              subMode === 'functions'
                ? 'bg-white dark:bg-[#19365F] text-[#0F2747] dark:text-[#F1F5F9] shadow-xs'
                : 'text-slate-600 dark:text-[#A7B4C7]'
            }`}
          >
            Functions
          </button>
        </div>

        {subMode === 'sets' && (
          <div className="space-y-3">
            <div className="space-y-1">
              <label
                htmlFor="set-a-input"
                className="text-xs font-semibold text-slate-700 dark:text-[#F1F5F9]"
              >
                Set A (comma-separated)
              </label>
              <input
                id="set-a-input"
                type="text"
                value={setA}
                onChange={(e) => setSetA(e.target.value)}
                placeholder="e.g. 1, 2, 3, 4"
                className="w-full min-h-[42px] px-3 rounded-xl bg-[#F6F8FC] dark:bg-[#111C2E] border border-slate-200 dark:border-[#293950] font-mono-code text-sm text-slate-900 dark:text-[#F1F5F9] focus:outline-none focus:ring-2 focus:ring-[#0F2747] dark:focus:ring-[#73A8FF] select-text"
              />
            </div>

            <div className="space-y-1">
              <label
                htmlFor="set-b-input"
                className="text-xs font-semibold text-slate-700 dark:text-[#F1F5F9]"
              >
                Set B (comma-separated)
              </label>
              <input
                id="set-b-input"
                type="text"
                value={setB}
                onChange={(e) => setSetB(e.target.value)}
                placeholder="e.g. 3, 4, 5, 6"
                className="w-full min-h-[42px] px-3 rounded-xl bg-[#F6F8FC] dark:bg-[#111C2E] border border-slate-200 dark:border-[#293950] font-mono-code text-sm text-slate-900 dark:text-[#F1F5F9] focus:outline-none focus:ring-2 focus:ring-[#0F2747] dark:focus:ring-[#73A8FF] select-text"
              />
            </div>

            <div className="space-y-1">
              <label
                htmlFor="set-u-input"
                className="text-xs font-semibold text-slate-700 dark:text-[#F1F5F9]"
              >
                Universal Set U (optional, for A′)
              </label>
              <input
                id="set-u-input"
                type="text"
                value={universal}
                onChange={(e) => setUniversal(e.target.value)}
                placeholder="e.g. 1, 2, 3, 4, 5, 6, 7, 8"
                className="w-full min-h-[42px] px-3 rounded-xl bg-[#F6F8FC] dark:bg-[#111C2E] border border-slate-200 dark:border-[#293950] font-mono-code text-sm text-slate-900 dark:text-[#F1F5F9] focus:outline-none focus:ring-2 focus:ring-[#0F2747] dark:focus:ring-[#73A8FF] select-text"
              />
            </div>
          </div>
        )}

        {subMode === 'relations' && (
          <div className="space-y-3">
            <div className="space-y-1">
              <label
                htmlFor="rel-set-input"
                className="text-xs font-semibold text-slate-700 dark:text-[#F1F5F9]"
              >
                Base Set S
              </label>
              <input
                id="rel-set-input"
                type="text"
                value={relSet}
                onChange={(e) => setRelSet(e.target.value)}
                placeholder="e.g. 1, 2, 3"
                className="w-full min-h-[42px] px-3 rounded-xl bg-[#F6F8FC] dark:bg-[#111C2E] border border-slate-200 dark:border-[#293950] font-mono-code text-sm text-slate-900 dark:text-[#F1F5F9] focus:outline-none focus:ring-2 focus:ring-[#0F2747] dark:focus:ring-[#73A8FF] select-text"
              />
            </div>

            <div className="space-y-1">
              <label
                htmlFor="rel-pairs-input"
                className="text-xs font-semibold text-slate-700 dark:text-[#F1F5F9]"
              >
                Ordered Pairs R
              </label>
              <textarea
                id="rel-pairs-input"
                rows={3}
                value={relPairs}
                onChange={(e) => setRelPairs(e.target.value)}
                placeholder="(1,1), (1,2), (2,1), (2,2), (3,3)"
                className="w-full p-3 rounded-xl bg-[#F6F8FC] dark:bg-[#111C2E] border border-slate-200 dark:border-[#293950] font-mono-code text-sm text-slate-900 dark:text-[#F1F5F9] focus:outline-none focus:ring-2 focus:ring-[#0F2747] dark:focus:ring-[#73A8FF] select-text"
              />
            </div>
          </div>
        )}

        {subMode === 'functions' && (
          <div className="space-y-3">
            <div className="space-y-1">
              <label
                htmlFor="fn-domain-a"
                className="text-xs font-semibold text-slate-700 dark:text-[#F1F5F9]"
              >
                Domain A
              </label>
              <input
                id="fn-domain-a"
                type="text"
                value={fnDomainA}
                onChange={(e) => setFnDomainA(e.target.value)}
                placeholder="e.g. 1, 2, 3"
                className="w-full min-h-[42px] px-3 rounded-xl bg-[#F6F8FC] dark:bg-[#111C2E] border border-slate-200 dark:border-[#293950] font-mono-code text-sm text-slate-900 dark:text-[#F1F5F9]"
              />
            </div>
            <div className="space-y-1">
              <label
                htmlFor="fn-codomain-b"
                className="text-xs font-semibold text-slate-700 dark:text-[#F1F5F9]"
              >
                Codomain B
              </label>
              <input
                id="fn-codomain-b"
                type="text"
                value={fnCodomainB}
                onChange={(e) => setFnCodomainB(e.target.value)}
                placeholder="e.g. a, b, c"
                className="w-full min-h-[42px] px-3 rounded-xl bg-[#F6F8FC] dark:bg-[#111C2E] border border-slate-200 dark:border-[#293950] font-mono-code text-sm text-slate-900 dark:text-[#F1F5F9]"
              />
            </div>
            <div className="space-y-1">
              <label
                htmlFor="fn-pairs"
                className="text-xs font-semibold text-slate-700 dark:text-[#F1F5F9]"
              >
                Function Mapping Pairs f: A → B
              </label>
              <textarea
                id="fn-pairs"
                rows={3}
                value={fnMappings}
                onChange={(e) => setFnMappings(e.target.value)}
                placeholder="(1,a), (2,b), (3,c)"
                className="w-full p-3 rounded-xl bg-[#F6F8FC] dark:bg-[#111C2E] border border-slate-200 dark:border-[#293950] font-mono-code text-sm text-slate-900 dark:text-[#F1F5F9]"
              />
            </div>
          </div>
        )}
      </div>

      {/* Output Column */}
      <div className="lg:col-span-7">
        {subMode === 'sets' && (
          <StepSolutionCard
            outcome={setResult}
            extraContent={
              setResult.ok && (
                <div className="space-y-3.5">
                  <section className="bg-white dark:bg-[#17243A] rounded-2xl p-4 border border-slate-200/80 dark:border-[#293950] shadow-xs grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                    {[
                      {
                        label: 'Union (A ∪ B)',
                        val: setResult.union.length
                          ? `{${setResult.union.join(', ')}}`
                          : '∅',
                      },
                      {
                        label: 'Intersection (A ∩ B)',
                        val: setResult.intersection.length
                          ? `{${setResult.intersection.join(', ')}}`
                          : '∅',
                      },
                      {
                        label: 'Difference (A − B)',
                        val: setResult.diffAB.length
                          ? `{${setResult.diffAB.join(', ')}}`
                          : '∅',
                      },
                      {
                        label: 'Symmetric Diff (A Δ B)',
                        val: setResult.symDiff.length
                          ? `{${setResult.symDiff.join(', ')}}`
                          : '∅',
                      },
                      {
                        label: '|P(A)| Power Set',
                        val: `2^${setResult.setA.length} = ${setResult.powerSetSizeA}`,
                      },
                      {
                        label: '|A × B| Cartesian',
                        val: String(setResult.cartesianCount),
                      },
                    ].map((item) => (
                      <div
                        key={item.label}
                        className="rounded-xl p-2.5 bg-[#F6F8FC] dark:bg-[#111C2E] border border-slate-200/70 dark:border-[#293950] space-y-0.5"
                      >
                        <p className="text-[10px] font-bold uppercase tracking-wide text-slate-500 dark:text-[#A7B4C7]">
                          {item.label}
                        </p>
                        <p className="font-mono-code text-xs font-bold text-[#0F2747] dark:text-[#73A8FF] break-words tabular-nums">
                          {item.val}
                        </p>
                      </div>
                    ))}
                  </section>

                  {setResult.cartesianPairs && (
                    <section className="bg-white dark:bg-[#17243A] rounded-2xl p-4 border border-slate-200/80 dark:border-[#293950] shadow-xs space-y-1.5">
                      <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-[#A7B4C7]">
                        Cartesian Product (A × B)
                      </p>
                      <p className="font-mono-code text-xs text-[#0F2747] dark:text-[#73A8FF] break-words">
                        {`{ ${setResult.cartesianPairs.join(', ')} }`}
                      </p>
                    </section>
                  )}
                </div>
              )
            }
          />
        )}

        {subMode === 'relations' && (
          <StepSolutionCard
            outcome={relResult}
            extraContent={
              relResult.ok && (
                <section className="bg-white dark:bg-[#17243A] rounded-2xl p-4 border border-slate-200/80 dark:border-[#293950] shadow-xs grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {[
                    { label: 'Reflexive', holds: relResult.reflexive },
                    { label: 'Irreflexive', holds: relResult.irreflexive },
                    { label: 'Symmetric', holds: relResult.symmetric },
                    { label: 'Antisymmetric', holds: relResult.antisymmetric },
                    { label: 'Transitive', holds: relResult.transitive },
                    { label: 'Equivalence', holds: relResult.isEquivalence },
                  ].map((prop) => (
                    <div
                      key={prop.label}
                      className={`rounded-xl px-3 py-2 border flex items-center justify-between gap-2 text-xs font-bold ${
                        prop.holds
                          ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200'
                          : 'bg-slate-50 dark:bg-[#111C2E] border-slate-200/70 dark:border-[#293950] text-slate-500 dark:text-[#A7B4C7]'
                      }`}
                    >
                      <span>{prop.label}</span>
                      {prop.holds ? (
                        <Check size={14} className="shrink-0" />
                      ) : (
                        <X size={14} className="shrink-0 opacity-60" />
                      )}
                    </div>
                  ))}
                </section>
              )
            }
          />
        )}

        {subMode === 'functions' && (
          <StepSolutionCard
            outcome={fnResult}
            extraContent={
              fnResult.ok && (
                <section className="bg-white dark:bg-[#17243A] rounded-2xl p-4 border border-slate-200/80 dark:border-[#293950] shadow-xs grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {[
                    { label: 'Valid Function', holds: fnResult.isValidFunction },
                    { label: 'Injective (1-1)', holds: fnResult.injective },
                    { label: 'Surjective (Onto)', holds: fnResult.surjective },
                    { label: 'Bijective', holds: fnResult.bijective },
                  ].map((prop) => (
                    <div
                      key={prop.label}
                      className={`rounded-xl px-3 py-2 border flex items-center justify-between gap-2 text-xs font-bold ${
                        prop.holds
                          ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200'
                          : 'bg-slate-50 dark:bg-[#111C2E] border-slate-200/70 dark:border-[#293950] text-slate-500 dark:text-[#A7B4C7]'
                      }`}
                    >
                      <span>{prop.label}</span>
                      {prop.holds ? (
                        <Check size={14} className="shrink-0" />
                      ) : (
                        <X size={14} className="shrink-0 opacity-60" />
                      )}
                    </div>
                  ))}
                </section>
              )
            }
          />
        )}
      </div>
    </div>
  );
}
