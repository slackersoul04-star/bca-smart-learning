import { Sparkles } from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  solveAdvancedVectors,
  solveVectorSpaceProperties,
} from '../../lib/mathSolver/vectorSpaceSolver';
import { StepSolutionCard } from './StepSolutionCard';

type VectorMode = 'ops_triple' | 'vector_space';

function toNum(raw: string): number {
  const n = Number(raw);
  return Number.isFinite(n) ? n : 0;
}

export function VectorSpaceTab() {
  const [subMode, setSubMode] = useState<VectorMode>('ops_triple');
  const [dim, setDim] = useState<2 | 3>(3);
  const [includeThird, setIncludeThird] = useState(true);

  const [vecA, setVecA] = useState<string[]>(['1', '2', '3']);
  const [vecB, setVecB] = useState<string[]>(['4', '5', '6']);
  const [vecC, setVecC] = useState<string[]>(['1', '0', '-1']);

  const [numSpaceVecs, setNumSpaceVecs] = useState<2 | 3>(3);

  const opsResult = useMemo(
    () =>
      solveAdvancedVectors({
        dim,
        a: vecA.map(toNum),
        b: vecB.map(toNum),
        c: vecC.map(toNum),
        includeThird: dim === 3 && includeThird,
      }),
    [dim, vecA, vecB, vecC, includeThird]
  );

  const spaceResult = useMemo(() => {
    const list =
      numSpaceVecs === 2
        ? [vecA.map(toNum), vecB.map(toNum)]
        : [vecA.map(toNum), vecB.map(toNum), vecC.map(toNum)];
    return solveVectorSpaceProperties({ dim, vectors: list });
  }, [dim, numSpaceVecs, vecA, vecB, vecC]);

  const handleLoadExample = () => {
    if (subMode === 'ops_triple') {
      setDim(3);
      setIncludeThird(true);
      setVecA(['2', '-1', '3']);
      setVecB(['1', '4', '-2']);
      setVecC(['3', '2', '1']);
    } else {
      setDim(3);
      setNumSpaceVecs(3);
      setVecA(['1', '1', '0']);
      setVecB(['1', '0', '1']);
      setVecC(['0', '1', '1']);
    }
  };

  const renderVecInput = (
    label: string,
    vals: string[],
    setter: (next: string[]) => void
  ) => (
    <div className="space-y-1">
      <span className="text-xs font-semibold text-slate-700 dark:text-[#F1F5F9]">
        {label}
      </span>
      <div
        className={`grid gap-1.5 ${dim === 3 ? 'grid-cols-3' : 'grid-cols-2'}`}
      >
        {['x (î)', 'y (ĵ)', 'z (k̂)'].slice(0, dim).map((axis, idx) => (
          <div key={axis} className="space-y-0.5">
            <span className="block text-[10px] font-mono-code text-slate-400 text-center">
              {axis}
            </span>
            <input
              type="number"
              step="any"
              aria-label={`${label} ${axis}`}
              value={vals[idx] ?? '0'}
              onChange={(e) => {
                const next = [...vals];
                next[idx] = e.target.value;
                setter(next);
              }}
              className="w-full min-h-[38px] px-2 text-center rounded-lg bg-[#F6F8FC] dark:bg-[#111C2E] border border-slate-200 dark:border-[#293950] font-mono-code text-xs text-slate-900 dark:text-[#F1F5F9] tabular-nums"
            />
          </div>
        ))}
      </div>
    </div>
  );

  return (
    <div className="lg:grid lg:grid-cols-12 lg:gap-5 lg:items-start space-y-4 lg:space-y-0">
      {/* Input Column */}
      <div className="lg:col-span-5 bg-white dark:bg-[#17243A] rounded-2xl p-4 border border-slate-200/80 dark:border-[#293950] shadow-xs space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-[#F1F5F9]">
              Unit V · Vector &amp; Vector Space
            </h2>
            <p className="text-xs text-slate-500 dark:text-[#A7B4C7]">
              Projections, triple products, linear independence &amp; Gram-Schmidt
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
        <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[#F6F8FC] dark:bg-[#111C2E] border border-slate-200/70 dark:border-[#293950]">
          <button
            type="button"
            onClick={() => setSubMode('ops_triple')}
            className={`min-h-[36px] px-2 rounded-lg text-xs font-bold transition-all whitespace-nowrap ${
              subMode === 'ops_triple'
                ? 'bg-white dark:bg-[#19365F] text-[#0F2747] dark:text-[#F1F5F9] shadow-xs'
                : 'text-slate-600 dark:text-[#A7B4C7]'
            }`}
          >
            Ops &amp; Triple Products
          </button>
          <button
            type="button"
            onClick={() => setSubMode('vector_space')}
            className={`min-h-[36px] px-2 rounded-lg text-xs font-bold transition-all whitespace-nowrap ${
              subMode === 'vector_space'
                ? 'bg-white dark:bg-[#19365F] text-[#0F2747] dark:text-[#F1F5F9] shadow-xs'
                : 'text-slate-600 dark:text-[#A7B4C7]'
            }`}
          >
            Basis &amp; Gram-Schmidt
          </button>
        </div>

        {/* Dimension & Vector Count Row */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex items-center rounded-xl bg-[#F6F8FC] dark:bg-[#111C2E] border border-slate-200 dark:border-[#293950] p-0.5">
            {([2, 3] as const).map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setDim(d)}
                className={`min-h-[32px] px-3 rounded-lg text-xs font-bold transition-all ${
                  dim === d
                    ? 'bg-[#0F2747] dark:bg-[#19365F] text-white dark:text-[#73A8FF]'
                    : 'text-slate-600 dark:text-[#A7B4C7]'
                }`}
              >
                {d === 2 ? '2D (ℝ²)' : '3D (ℝ³)'}
              </button>
            ))}
          </div>

          {subMode === 'ops_triple' ? (
            dim === 3 && (
              <label className="flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-[#A7B4C7] cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeThird}
                  onChange={(e) => setIncludeThird(e.target.checked)}
                  className="rounded border-slate-300 text-[#0F2747]"
                />
                <span>Include c (Triple Products)</span>
              </label>
            )
          ) : (
            <div className="inline-flex items-center rounded-xl bg-[#F6F8FC] dark:bg-[#111C2E] border border-slate-200 dark:border-[#293950] p-0.5">
              {([2, 3] as const).map((cnt) => (
                <button
                  key={cnt}
                  type="button"
                  onClick={() => setNumSpaceVecs(cnt)}
                  className={`min-h-[32px] px-2.5 rounded-lg text-xs font-bold transition-all ${
                    numSpaceVecs === cnt
                      ? 'bg-[#0F2747] dark:bg-[#19365F] text-white dark:text-[#73A8FF]'
                      : 'text-slate-600 dark:text-[#A7B4C7]'
                  }`}
                >
                  {cnt} Vectors
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="space-y-3">
          {renderVecInput(
            subMode === 'ops_triple' ? 'Vector a' : 'Vector v₁',
            vecA,
            setVecA
          )}
          {renderVecInput(
            subMode === 'ops_triple' ? 'Vector b' : 'Vector v₂',
            vecB,
            setVecB
          )}
          {((subMode === 'ops_triple' && dim === 3 && includeThird) ||
            (subMode === 'vector_space' && numSpaceVecs === 3)) &&
            renderVecInput(
              subMode === 'ops_triple' ? 'Vector c' : 'Vector v₃',
              vecC,
              setVecC
            )}
        </div>
      </div>

      {/* Output Column */}
      <div className="lg:col-span-7">
        {subMode === 'ops_triple' ? (
          <StepSolutionCard
            outcome={opsResult}
            extraContent={
              opsResult.ok && (
                <section className="bg-white dark:bg-[#17243A] rounded-2xl p-4 border border-slate-200/80 dark:border-[#293950] shadow-xs grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="rounded-xl p-3 bg-[#F6F8FC] dark:bg-[#111C2E] border border-slate-200/70 dark:border-[#293950] space-y-0.5">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-[#A7B4C7]">
                      Vector Projection proj_b(a)
                    </p>
                    <p className="font-mono-code text-xs sm:text-sm font-bold text-[#0F2747] dark:text-[#73A8FF] break-words">
                      {opsResult.projectionOnB}
                    </p>
                  </div>
                  <div className="rounded-xl p-3 bg-[#F6F8FC] dark:bg-[#111C2E] border border-slate-200/70 dark:border-[#293950] space-y-0.5">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-[#A7B4C7]">
                      Cross Product &amp; Area
                    </p>
                    <p className="font-mono-code text-xs sm:text-sm font-bold text-[#0F2747] dark:text-[#73A8FF] break-words">
                      {opsResult.crossProduct} (Area = {opsResult.parallelogramArea})
                    </p>
                  </div>
                  {opsResult.scalarTriple && (
                    <div className="rounded-xl p-3 bg-[#F6F8FC] dark:bg-[#111C2E] border border-slate-200/70 dark:border-[#293950] space-y-0.5">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-[#A7B4C7]">
                        Scalar Triple [a b c]
                      </p>
                      <p className="font-mono-code text-xs sm:text-sm font-bold text-[#0F2747] dark:text-[#73A8FF] break-words">
                        {opsResult.scalarTriple}
                      </p>
                    </div>
                  )}
                  {opsResult.vectorTriple && (
                    <div className="rounded-xl p-3 bg-[#F6F8FC] dark:bg-[#111C2E] border border-slate-200/70 dark:border-[#293950] space-y-0.5">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-[#A7B4C7]">
                        Vector Triple a × (b × c)
                      </p>
                      <p className="font-mono-code text-xs sm:text-sm font-bold text-[#0F2747] dark:text-[#73A8FF] break-words">
                        {opsResult.vectorTriple}
                      </p>
                    </div>
                  )}
                </section>
              )
            }
          />
        ) : (
          <StepSolutionCard
            outcome={spaceResult}
            extraContent={
              spaceResult.ok && (
                <section className="bg-white dark:bg-[#17243A] rounded-2xl p-4 border border-slate-200/80 dark:border-[#293950] shadow-xs grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="rounded-xl p-3 bg-[#F6F8FC] dark:bg-[#111C2E] border border-slate-200/70 dark:border-[#293950] space-y-0.5">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-[#A7B4C7]">
                      Linear Independence &amp; Dimension
                    </p>
                    <p className="text-sm font-bold text-[#0F2747] dark:text-[#73A8FF]">
                      {spaceResult.isLinearlyIndependent
                        ? 'Linearly Independent'
                        : 'Linearly Dependent'}{' '}
                      · dim(Span) = {spaceResult.rank}
                    </p>
                  </div>
                  <div className="rounded-xl p-3 bg-[#F6F8FC] dark:bg-[#111C2E] border border-slate-200/70 dark:border-[#293950] space-y-0.5">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-[#A7B4C7]">
                      Input Pairwise Orthogonality
                    </p>
                    <p className="text-sm font-bold text-[#0F2747] dark:text-[#73A8FF]">
                      {spaceResult.pairwiseOrthogonal
                        ? 'Mutually Orthogonal'
                        : 'Not Orthogonal'}
                    </p>
                  </div>
                  <div className="sm:col-span-2 rounded-xl p-3 bg-[#F6F8FC] dark:bg-[#111C2E] border border-slate-200/70 dark:border-[#293950] space-y-1">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-[#A7B4C7]">
                      Basis &amp; Gram-Schmidt Orthonormal Basis
                    </p>
                    <p className="font-mono-code text-xs text-slate-700 dark:text-[#F1F5F9] break-words">
                      Basis: &#123;{spaceResult.basisVectors.join(', ')}&#125;
                    </p>
                    <p className="font-mono-code text-xs font-bold text-emerald-700 dark:text-emerald-300 break-words">
                      Orthonormal: &#123;{spaceResult.orthonormalBasis.join(', ')}&#125;
                    </p>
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
