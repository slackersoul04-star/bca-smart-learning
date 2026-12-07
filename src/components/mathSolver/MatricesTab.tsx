import { Sparkles } from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  solveMatrixOperation,
  type MatrixOperation,
} from '../../lib/mathSolver/matrixSolver';
import { StepSolutionCard } from './StepSolutionCard';

const OPERATIONS: Array<{ id: MatrixOperation; label: string }> = [
  { id: 'add', label: 'Add (A + B)' },
  { id: 'subtract', label: 'Subtract (A − B)' },
  { id: 'multiply', label: 'Multiply (A × B)' },
  { id: 'determinant', label: 'Determinant' },
  { id: 'inverse', label: 'Inverse (A⁻¹)' },
  { id: 'transpose', label: 'Transpose (Aᵀ)' },
  { id: 'rank', label: 'Rank' },
  { id: 'linear_system', label: 'Gaussian AX = B' },
  { id: 'cramers_rule', label: "Cramer's Rule" },
  { id: 'eigen', label: '2×2 Eigen' },
];

const DEFAULT_A_3X3 = [
  [2, 1, -1],
  [-3, -1, 2],
  [-2, 1, 2],
];

const DEFAULT_B_3X3 = [
  [1, 0, 2],
  [2, 1, 0],
  [0, 1, 1],
];

const DEFAULT_VEC_B = [8, -11, -3];

function toNum(raw: string): number {
  const n = Number(raw);
  return Number.isFinite(n) ? n : 0;
}

export function MatricesTab() {
  const [size, setSize] = useState<2 | 3>(3);
  const [operation, setOperation] = useState<MatrixOperation>('determinant');
  const [matrixA, setMatrixA] = useState<string[][]>(
    DEFAULT_A_3X3.map((r) => r.map(String))
  );
  const [matrixB, setMatrixB] = useState<string[][]>(
    DEFAULT_B_3X3.map((r) => r.map(String))
  );
  const [vectorB, setVectorB] = useState<string[]>(DEFAULT_VEC_B.map(String));

  const effectiveSize: 2 | 3 = operation === 'eigen' ? 2 : size;

  const result = useMemo(
    () =>
      solveMatrixOperation({
        operation,
        size: effectiveSize,
        matrixA: matrixA.map((r) => r.map(toNum)),
        matrixB: matrixB.map((r) => r.map(toNum)),
        vectorB: vectorB.map(toNum),
      }),
    [operation, effectiveSize, matrixA, matrixB, vectorB]
  );

  const handleLoadExample = () => {
    if (operation === 'eigen') {
      setSize(2);
      setMatrixA([
        ['4', '1', '0'],
        ['2', '3', '0'],
        ['0', '0', '1'],
      ]);
      return;
    }
    if (operation === 'linear_system' || operation === 'cramers_rule') {
      setSize(3);
      setMatrixA([
        ['2', '1', '-1'],
        ['-3', '-1', '2'],
        ['-2', '1', '2'],
      ]);
      setVectorB(['8', '-11', '-3']);
      return;
    }
    setMatrixA([
      ['3', '1', '2'],
      ['2', '-3', '-1'],
      ['1', '2', '1'],
    ]);
    setMatrixB([
      ['1', '2', '0'],
      ['0', '1', '3'],
      ['2', '-1', '1'],
    ]);
  };

  const updateCell = (
    setter: React.Dispatch<React.SetStateAction<string[][]>>,
    r: number,
    c: number,
    val: string
  ) => {
    setter((prev) =>
      prev.map((row, rIdx) =>
        rIdx === r ? row.map((cell, cIdx) => (cIdx === c ? val : cell)) : row
      )
    );
  };

  return (
    <div className="lg:grid lg:grid-cols-12 lg:gap-5 lg:items-start space-y-4 lg:space-y-0">
      {/* Input Column */}
      <div className="lg:col-span-5 bg-white dark:bg-[#17243A] rounded-2xl p-4 border border-slate-200/80 dark:border-[#293950] shadow-xs space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-[#F1F5F9]">
              Linear Algebra &amp; Matrices
            </h2>
            <p className="text-xs text-slate-500 dark:text-[#A7B4C7]">
              2×2 &amp; 3×3 matrix ops, Gaussian elimination &amp; eigen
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

        {/* Size Toggle */}
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold text-slate-700 dark:text-[#F1F5F9]">
            Matrix Size
          </span>
          <div className="inline-flex items-center rounded-xl bg-[#F6F8FC] dark:bg-[#111C2E] border border-slate-200 dark:border-[#293950] p-0.5">
            {([2, 3] as const).map((dim) => (
              <button
                key={dim}
                type="button"
                disabled={operation === 'eigen' && dim === 3}
                onClick={() => setSize(dim)}
                className={`min-h-[34px] px-3 rounded-lg font-mono-code text-xs font-bold transition-all disabled:opacity-40 ${
                  effectiveSize === dim
                    ? 'bg-[#0F2747] dark:bg-[#19365F] text-white dark:text-[#73A8FF]'
                    : 'text-slate-600 dark:text-[#A7B4C7]'
                }`}
              >
                {dim}×{dim}
              </button>
            ))}
          </div>
        </div>

        {/* Operation Picker */}
        <div className="flex flex-wrap gap-1.5">
          {OPERATIONS.map((op) => (
            <button
              key={op.id}
              type="button"
              onClick={() => setOperation(op.id)}
              className={`min-h-[36px] px-2.5 rounded-xl text-xs font-semibold border transition-all whitespace-nowrap shrink-0 ${
                operation === op.id
                  ? 'bg-[#0F2747] dark:bg-[#19365F] border-transparent dark:border-[#73A8FF]/50 text-white dark:text-[#F1F5F9]'
                  : 'bg-[#F6F8FC] dark:bg-[#111C2E] border-slate-200/80 dark:border-[#293950] text-slate-700 dark:text-[#A7B4C7] hover:text-slate-900 dark:hover:text-[#F1F5F9]'
              }`}
            >
              {op.label}
            </button>
          ))}
        </div>

        {/* Matrix A Grid */}
        <div className="space-y-1.5">
          <span className="text-xs font-bold text-[#0F2747] dark:text-[#73A8FF]">
            Matrix A ({effectiveSize}×{effectiveSize})
          </span>
          <div
            className="grid gap-1.5"
            style={{
              gridTemplateColumns: `repeat(${effectiveSize}, minmax(0, 1fr))`,
            }}
          >
            {Array.from({ length: effectiveSize }, (_, r) =>
              Array.from({ length: effectiveSize }, (_, c) => (
                <input
                  key={`a-${r}-${c}`}
                  type="number"
                  step="any"
                  inputMode="decimal"
                  aria-label={`Matrix A row ${r + 1} column ${c + 1}`}
                  value={matrixA[r][c]}
                  onChange={(e) => updateCell(setMatrixA, r, c, e.target.value)}
                  className="w-full min-h-[42px] px-2 text-center rounded-xl bg-[#F6F8FC] dark:bg-[#111C2E] border border-slate-200 dark:border-[#293950] font-mono-code text-sm font-semibold text-slate-900 dark:text-[#F1F5F9] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#0F2747] dark:focus:ring-[#73A8FF]"
                />
              ))
            )}
          </div>
        </div>

        {/* Optional Matrix B for Add/Subtract/Multiply */}
        {(operation === 'multiply' ||
          operation === 'add' ||
          operation === 'subtract') && (
          <div className="space-y-1.5">
            <span className="text-xs font-bold text-[#0F2747] dark:text-[#73A8FF]">
              Matrix B ({effectiveSize}×{effectiveSize})
            </span>
            <div
              className="grid gap-1.5"
              style={{
                gridTemplateColumns: `repeat(${effectiveSize}, minmax(0, 1fr))`,
              }}
            >
              {Array.from({ length: effectiveSize }, (_, r) =>
                Array.from({ length: effectiveSize }, (_, c) => (
                  <input
                    key={`b-${r}-${c}`}
                    type="number"
                    step="any"
                    inputMode="decimal"
                    aria-label={`Matrix B row ${r + 1} column ${c + 1}`}
                    value={matrixB[r][c]}
                    onChange={(e) =>
                      updateCell(setMatrixB, r, c, e.target.value)
                    }
                    className="w-full min-h-[42px] px-2 text-center rounded-xl bg-[#F6F8FC] dark:bg-[#111C2E] border border-slate-200 dark:border-[#293950] font-mono-code text-sm font-semibold text-slate-900 dark:text-[#F1F5F9] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#0F2747] dark:focus:ring-[#73A8FF]"
                  />
                ))
              )}
            </div>
          </div>
        )}

        {/* Optional Vector B for AX = B / Cramer's Rule */}
        {(operation === 'linear_system' || operation === 'cramers_rule') && (
          <div className="space-y-1.5">
            <span className="text-xs font-bold text-[#0F2747] dark:text-[#73A8FF]">
              Constants Vector B (AX = B)
            </span>
            <div
              className="grid gap-1.5"
              style={{
                gridTemplateColumns: `repeat(${effectiveSize}, minmax(0, 1fr))`,
              }}
            >
              {Array.from({ length: effectiveSize }, (_, r) => (
                <input
                  key={`vec-${r}`}
                  type="number"
                  step="any"
                  inputMode="decimal"
                  aria-label={`Constant b${r + 1}`}
                  value={vectorB[r]}
                  onChange={(e) => {
                    const val = e.target.value;
                    setVectorB((prev) =>
                      prev.map((item, idx) => (idx === r ? val : item))
                    );
                  }}
                  className="w-full min-h-[42px] px-2 text-center rounded-xl bg-[#F6F8FC] dark:bg-[#111C2E] border border-slate-200 dark:border-[#293950] font-mono-code text-sm font-semibold text-slate-900 dark:text-[#F1F5F9] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#0F2747] dark:focus:ring-[#73A8FF]"
                />
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Output Column */}
      <div className="lg:col-span-7">
        <StepSolutionCard
          outcome={result}
          extraContent={
            result.ok &&
            result.resultMatrix && (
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
            )
          }
        />
      </div>
    </div>
  );
}
