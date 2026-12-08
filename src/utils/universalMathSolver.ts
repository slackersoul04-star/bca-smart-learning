import { all, create } from 'mathjs';
import nerdamer from 'nerdamer';
import { solvePermutationCombination } from '../lib/mathSolver/combinatoricsSolver';
import { solveSymbolicDerivative } from '../lib/mathSolver/calculusLppSolver';
import { solveLogicAndBoolean } from '../lib/mathSolver/logicSolver';
import {
  solveMatrixOperation,
  type MatrixOperation,
} from '../lib/mathSolver/matrixSolver';
import { solveSetOperations } from '../lib/mathSolver/setsRelationsSolver';
import {
  formatMathNumber,
  type SolverOutcome,
  type SolverStep,
} from '../lib/mathSolver/types';

const math = create(all);

export interface UniversalMathResult extends SolverOutcome {
  detectedCategory?: string;
  truthTable?: {
    headers: string[];
    rows: string[][];
  };
  resultMatrix?: string[][];
  statsSummary?: Array<{ label: string; value: string }>;
}

/**
 * Splits a comma-separated list only at top level (ignoring commas inside (), [], {}).
 */
function splitTopLevel(input: string, sep = ','): string[] {
  const parts: string[] = [];
  let depthParen = 0;
  let depthBracket = 0;
  let depthBrace = 0;
  let start = 0;

  for (let i = 0; i < input.length; i++) {
    const ch = input[i];
    if (ch === '(') depthParen++;
    else if (ch === ')') depthParen = Math.max(0, depthParen - 1);
    else if (ch === '[') depthBracket++;
    else if (ch === ']') depthBracket = Math.max(0, depthBracket - 1);
    else if (ch === '{') depthBrace++;
    else if (ch === '}') depthBrace = Math.max(0, depthBrace - 1);
    else if (
      ch === sep &&
      depthParen === 0 &&
      depthBracket === 0 &&
      depthBrace === 0
    ) {
      parts.push(input.slice(start, i).trim());
      start = i + 1;
    }
  }
  const tail = input.slice(start).trim();
  if (tail) parts.push(tail);
  return parts;
}

/**
 * Normalize pretty Unicode symbols into engine-friendly ASCII math.
 */
export function normalizeMathSymbols(raw: string): string {
  let s = raw.trim();
  s = s
    .replace(/−|–|—/g, '-')
    .replace(/×|·/g, '*')
    .replace(/÷/g, '/')
    .replace(/π/g, 'pi')
    .replace(/θ/g, 'theta')
    .replace(/∞/g, 'Infinity')
    .replace(/²/g, '^2')
    .replace(/³/g, '^3')
    .replace(/⁴/g, '^4')
    .replace(/√\s*\(/g, 'sqrt(')
    .replace(/√([A-Za-z0-9]+)/g, 'sqrt($1)')
    .replace(/\bcosec\s*\(/gi, 'csc(')
    .replace(/\barcsin\s*\(/gi, 'asin(')
    .replace(/\barccos\s*\(/gi, 'acos(')
    .replace(/\barctan\s*\(/gi, 'atan(');
  return s;
}

/**
 * Insert explicit '*' for implicit multiplication like 2x, 3(x+1), (x+1)(x-1), 2sin(x)
 * while preserving function calls like sin(x), log10(100), sqrt(2), d/dx(x^2).
 */
function toCasSyntax(raw: string): string {
  let s = normalizeMathSymbols(raw);
  // nerdamer uses log() as natural log ln()
  s = s.replace(/\bln\s*\(/gi, 'log(');
  // log_2(x) -> log(x)/log(2)
  s = s.replace(/\blog2\s*\(([^()]+)\)/gi, '(log($1)/log(2))');
  // Absolute value |expr| -> abs(expr) when paired simply
  s = s.replace(/\|([^|]+)\|/g, 'abs($1)');

  const reservedFuncs = new Set([
    'sin',
    'cos',
    'tan',
    'csc',
    'sec',
    'cot',
    'asin',
    'acos',
    'atan',
    'sinh',
    'cosh',
    'tanh',
    'log',
    'log10',
    'exp',
    'sqrt',
    'abs',
    'diff',
    'integrate',
    'defint',
    'limit',
    'factor',
    'expand',
    'partfrac',
    'simplify',
    'determinant',
    'invert',
    'transpose',
    'matrix',
  ]);

  // Number followed by variable or '(' -> insert * (e.g. 2x -> 2*x, 3(x) -> 3*(x))
  s = s.replace(/(\d)([A-Za-z(])/g, '$1*$2');
  // ')' followed by '(' or letter/digit -> insert *
  s = s.replace(/\)(\s*)([A-Za-z0-9(])/g, ')*$2');
  // Single variable before '(' when not a reserved function name (e.g. x(x+1) -> x*(x+1))
  s = s.replace(/\b([A-Za-z]+)\s*\(/g, (full, name: string) => {
    if (reservedFuncs.has(name.toLowerCase())) return `${name}(`;
    if (name.length === 1) return `${name}*(`;
    return full;
  });
  return s;
}

/**
 * Format CAS text cleanly for display (natural log log -> ln, remove messy * before variables when obvious).
 */
function prettyCas(expr: string): string {
  return expr
    .replace(/\blog\(/g, 'ln(')
    .replace(/\bpi\b/g, 'π')
    .replace(/\bInfinity\b/g, '∞')
    .replace(/\s+/g, ' ')
    .trim();
}

function tryEvalNumeric(expr: string): string | null {
  try {
    const val = math.evaluate(expr);
    if (typeof val === 'number' && Number.isFinite(val)) {
      return formatMathNumber(val, false);
    }
    if (val && typeof val === 'object' && 're' in val && 'im' in val) {
      const c = val as { re: number; im: number };
      if (Math.abs(c.im) < 1e-10) return formatMathNumber(c.re, false);
      const reStr = Math.abs(c.re) < 1e-10 ? '' : formatMathNumber(c.re, false);
      const imAbs = formatMathNumber(Math.abs(c.im), false);
      const imUnit = imAbs === '1' ? 'i' : `${imAbs}i`;
      if (!reStr) return c.im < 0 ? `-${imUnit}` : imUnit;
      return `${reStr} ${c.im < 0 ? '−' : '+'} ${imUnit}`;
    }
    return null;
  } catch {
    return null;
  }
}

function detectMainVariable(expr: string): string {
  // Strip known function & constant tokens, then look for a single-letter variable
  const stripped = expr
    .replace(
      /\b(sin|cos|tan|csc|sec|cot|asin|acos|atan|sinh|cosh|tanh|log10|log|ln|exp|sqrt|abs|pi|Infinity|inf|e|i)\b/gi,
      ' '
    );
  const matches: string[] = stripped.match(/\b[a-zA-Z]+\b/g) ?? [];
  if (matches.includes('x')) return 'x';
  if (matches.includes('t')) return 't';
  if (matches.includes('theta')) return 'theta';
  return matches[0] ?? 'x';
}

function failResult(msg: string): UniversalMathResult {
  return {
    ok: false,
    error: msg,
    steps: [],
    finalAnswer: '',
  };
}

// --- 1. Logic & Boolean Detection ---
function looksLikeLogic(raw: string): boolean {
  const s = raw.trim();
  if (/[→↔∧∨¬⊕]|<->|<=>|->|=>|&&|\|\|/.test(s)) {
    // Make sure it's not a limit like "limit(..., x -> 0)" or "lim_{x->0}"
    if (/^\s*(lim|limit)\b/i.test(s)) return false;
    return true;
  }
  if (/\b(AND|OR|XOR|NOT|IMPLIES|IFF)\b/.test(s)) return true;
  if (/~[a-zA-Z(]/.test(s)) return true;
  // Boolean SOP like A'B + AB' (contains apostrophe ' and uppercase letters)
  if (/[A-Z]'/.test(s) && !/=/.test(s)) return true;
  return false;
}

// --- 2. Set Operations Detection ---
function trySolveSetExpression(raw: string): UniversalMathResult | null {
  const s = raw.trim();
  // Match two brace sets separated by union/intersection/difference/symdiff
  const m = s.match(
    /^\s*(\{[^}]*\})\s*(∪|\\union\b|\bunion\b|\||∩|\\cap\b|\bintersect\b|-|\\|Δ|\\triangle\b)\s*(\{[^}]*\})\s*$/i
  );
  if (!m) return null;

  const setA = m[1];
  const opRaw = m[2];
  const setB = m[3];
  const res = solveSetOperations(setA, setB);
  if (!res.ok) return { ...res, detectedCategory: 'Sets' };

  let focused = res.finalAnswer;
  if (opRaw === '∪' || /union|\|/i.test(opRaw)) {
    focused = `A ∪ B = ${res.union.length ? `{${res.union.join(', ')}}` : '∅'}`;
  } else if (opRaw === '∩' || /cap|intersect/i.test(opRaw)) {
    focused = `A ∩ B = ${res.intersection.length ? `{${res.intersection.join(', ')}}` : '∅'}`;
  } else if (opRaw === '-' || opRaw === '\\') {
    focused = `A − B = ${res.diffAB.length ? `{${res.diffAB.join(', ')}}` : '∅'}`;
  } else if (opRaw === 'Δ' || /triangle/i.test(opRaw)) {
    focused = `A Δ B = ${res.symDiff.length ? `{${res.symDiff.join(', ')}}` : '∅'}`;
  }

  return {
    ok: true,
    detectedCategory: 'Sets & Relations',
    classification: 'Set Algebra Operation',
    simplifiedForm: `|A| = ${res.setA.length}, |B| = ${res.setB.length}`,
    formula: res.formula,
    steps: res.steps,
    finalAnswer: focused,
  };
}

// --- 3. Combinatorics (nPr, nCr, Factorial) ---
function trySolveCombinatorics(raw: string): UniversalMathResult | null {
  const s = normalizeMathSymbols(raw);

  // Match nPr / nCr / P(n,r) / C(n,r)
  let m = s.match(/^(\d+)\s*([PC])\s*(\d+)$/i);
  if (m) {
    const mode = m[2].toUpperCase() === 'P' ? 'npr' : 'ncr';
    const res = solvePermutationCombination(mode, Number(m[1]), Number(m[3]));
    return {
      ...res,
      detectedCategory: 'Combinatorics',
      classification: mode === 'npr' ? 'Permutation (nPr)' : 'Combination (nCr)',
      simplifiedForm: `${m[1]}${m[2].toUpperCase()}${m[3]}`,
    };
  }

  m = s.match(/^(?:npr|ncr|P|C)\s*\(\s*(\d+)\s*,\s*(\d+)\s*\)$/i);
  if (m) {
    const isPerm = /^npr|^p/i.test(s);
    const res = solvePermutationCombination(
      isPerm ? 'npr' : 'ncr',
      Number(m[1]),
      Number(m[2])
    );
    return {
      ...res,
      detectedCategory: 'Combinatorics',
      classification: isPerm ? 'Permutation (nPr)' : 'Combination (nCr)',
      simplifiedForm: `${m[1]}${isPerm ? 'P' : 'C'}${m[2]}`,
    };
  }

  // Standalone integer factorial e.g. 6!
  m = s.match(/^(\d+)\s*!$/);
  if (m) {
    const res = solvePermutationCombination('factorial', Number(m[1]), 0);
    return {
      ...res,
      detectedCategory: 'Combinatorics',
      classification: 'Factorial (n!)',
      simplifiedForm: `${m[1]}!`,
    };
  }

  return null;
}

// --- 4. Statistics ---
export function solveStatisticsList(
  nums: number[],
  requestedOp?: 'mean' | 'median' | 'mode' | 'variance' | 'std' | 'all'
): UniversalMathResult {
  if (nums.length === 0) {
    return failResult('Enter at least one number for statistical analysis.');
  }

  const n = nums.length;
  const sorted = [...nums].sort((a, b) => a - b);
  const sum = nums.reduce((acc, v) => acc + v, 0);
  const mean = sum / n;

  const median =
    n % 2 === 1
      ? sorted[(n - 1) / 2]
      : (sorted[n / 2 - 1] + sorted[n / 2]) / 2;

  const freq = new Map<number, number>();
  let maxFreq = 0;
  for (const v of nums) {
    const c = (freq.get(v) ?? 0) + 1;
    freq.set(v, c);
    if (c > maxFreq) maxFreq = c;
  }
  const modes = Array.from(freq.entries())
    .filter(([, count]) => count === maxFreq && maxFreq > 1)
    .map(([val]) => formatMathNumber(val, false));
  const modeStr = modes.length > 0 ? modes.join(', ') : 'No repeated mode';

  const sqDiffs = nums.map((v) => Math.pow(v - mean, 2));
  const sse = sqDiffs.reduce((acc, v) => acc + v, 0);
  const popVar = sse / n;
  const sampleVar = n > 1 ? sse / (n - 1) : 0;
  const popStd = Math.sqrt(popVar);
  const sampleStd = Math.sqrt(sampleVar);
  const range = sorted[n - 1] - sorted[0];

  const steps: SolverStep[] = [
    {
      title: 'Order Dataset & Sum Values',
      detail: `Count n = ${n}. Sort observations in ascending order.`,
      math: `Sorted = [${sorted.map((v) => formatMathNumber(v, false)).join(', ')}]   |   Σx = ${formatMathNumber(sum, false)}`,
    },
    {
      title: 'Compute Arithmetic Mean (x̄) & Median',
      detail: `Mean x̄ = Σx / n = ${formatMathNumber(sum, false)} / ${n}. Median is the ${n % 2 === 1 ? 'middle' : 'average of two middle'} sorted value(s).`,
      math: `x̄ = ${formatMathNumber(mean, false)}   |   Median = ${formatMathNumber(median, false)}   |   Range = ${formatMathNumber(range, false)}`,
    },
    {
      title: 'Sum of Squared Deviations Σ(xᵢ − x̄)²',
      detail: 'Measure squared distance of each value from the mean x̄.',
      math: `Σ(xᵢ − x̄)² = ${formatMathNumber(sse, false)}`,
    },
    {
      title: 'Compute Variance & Standard Deviation',
      detail:
        n > 1
          ? `Population (÷ n = ${n}) vs Sample (÷ n−1 = ${n - 1}) variance & standard deviation.`
          : 'Single observation has zero variance.',
      math: `σ² = ${formatMathNumber(popVar, false)},  σ = ${formatMathNumber(popStd, false)}   |   s² = ${formatMathNumber(sampleVar, false)},  s = ${formatMathNumber(sampleStd, false)}`,
    },
  ];

  let finalAnswer = `Mean = ${formatMathNumber(mean, false)} · Median = ${formatMathNumber(median, false)} · σ = ${formatMathNumber(popStd, false)} (s = ${formatMathNumber(sampleStd, false)})`;
  if (requestedOp === 'mean') finalAnswer = `Mean (x̄) = ${formatMathNumber(mean, false)}`;
  else if (requestedOp === 'median') finalAnswer = `Median = ${formatMathNumber(median, false)}`;
  else if (requestedOp === 'mode') finalAnswer = `Mode = ${modeStr}`;
  else if (requestedOp === 'variance') {
    finalAnswer = `Population σ² = ${formatMathNumber(popVar, false)} · Sample s² = ${formatMathNumber(sampleVar, false)}`;
  } else if (requestedOp === 'std') {
    finalAnswer = `Population σ = ${formatMathNumber(popStd, false)} · Sample s = ${formatMathNumber(sampleStd, false)}`;
  }

  return {
    ok: true,
    detectedCategory: 'Statistics',
    classification: 'Descriptive Statistics',
    simplifiedForm: `n = ${n}, Σx = ${formatMathNumber(sum, false)}`,
    formula: 'x̄ = Σx/n,  σ² = Σ(xᵢ − x̄)²/n,  s² = Σ(xᵢ − x̄)²/(n − 1)',
    steps,
    finalAnswer,
    statsSummary: [
      { label: 'Count (n)', value: String(n) },
      { label: 'Sum (Σx)', value: formatMathNumber(sum, false) },
      { label: 'Mean (x̄)', value: formatMathNumber(mean, false) },
      { label: 'Median', value: formatMathNumber(median, false) },
      { label: 'Mode', value: modeStr },
      { label: 'Range', value: formatMathNumber(range, false) },
      { label: 'Pop. Variance (σ²)', value: formatMathNumber(popVar, false) },
      { label: 'Pop. Std Dev (σ)', value: formatMathNumber(popStd, false) },
      { label: 'Sample Variance (s²)', value: formatMathNumber(sampleVar, false) },
      { label: 'Sample Std Dev (s)', value: formatMathNumber(sampleStd, false) },
    ],
  };
}

function trySolveStatistics(raw: string): UniversalMathResult | null {
  const s = normalizeMathSymbols(raw);
  const m = s.match(
    /^(mean|avg|average|median|mode|variance|var|std|stdev|stats|range)\s*\(\s*(.+)\s*\)$/i
  );
  if (!m) return null;

  const cmd = m[1].toLowerCase();
  const inner = m[2].replace(/^\[|\]$/g, '');
  const nums = splitTopLevel(inner, ',')
    .map((tok) => {
      try {
        const val = math.evaluate(tok);
        return typeof val === 'number' && Number.isFinite(val) ? val : NaN;
      } catch {
        return NaN;
      }
    });

  if (nums.length === 0 || nums.some((v) => Number.isNaN(v))) {
    return failResult(`All entries inside ${cmd}(...) must evaluate to real numbers.`);
  }

  const opMap: Record<string, 'mean' | 'median' | 'mode' | 'variance' | 'std' | 'all'> = {
    mean: 'mean',
    avg: 'mean',
    average: 'mean',
    median: 'median',
    mode: 'mode',
    variance: 'variance',
    var: 'variance',
    std: 'std',
    stdev: 'std',
    stats: 'all',
    range: 'all',
  };
  return solveStatisticsList(nums, opMap[cmd] ?? 'all');
}

// --- 5. Matrices & Vectors ---
function parseNumericMatrix(raw: string): number[][] | null {
  try {
    const val = math.evaluate(raw);
    const arr =
      val && typeof val === 'object' && 'toArray' in val
        ? (val as { toArray: () => unknown }).toArray()
        : val;
    if (!Array.isArray(arr) || arr.length === 0) return null;
    if (!Array.isArray(arr[0])) return null;
    const rows = arr.map((r) => {
      if (!Array.isArray(r)) throw new Error('Not 2D');
      return r.map((cell) => {
        if (typeof cell !== 'number' || !Number.isFinite(cell)) {
          throw new Error('Non-numeric');
        }
        return cell;
      });
    });
    const cols = rows[0].length;
    if (rows.some((r) => r.length !== cols)) return null;
    return rows;
  } catch {
    return null;
  }
}

function parseNumericVector(raw: string): number[] | null {
  try {
    const val = math.evaluate(raw);
    const arr =
      val && typeof val === 'object' && 'toArray' in val
        ? (val as { toArray: () => unknown }).toArray()
        : val;
    if (!Array.isArray(arr) || arr.length === 0 || Array.isArray(arr[0])) {
      return null;
    }
    const nums = arr.map((v) => {
      if (typeof v !== 'number' || !Number.isFinite(v)) throw new Error('bad');
      return v;
    });
    return nums;
  } catch {
    return null;
  }
}

function trySolveMatrixOrVector(raw: string): UniversalMathResult | null {
  const s = normalizeMathSymbols(raw);

  // Vector dot / cross
  const vecMatch = s.match(/^(dot|cross)\s*\((.+)\)$/i);
  if (vecMatch) {
    const op = vecMatch[1].toLowerCase();
    const args = splitTopLevel(vecMatch[2], ',');
    if (args.length !== 2) {
      return failResult(`Use ${op}([a1, a2, ...], [b1, b2, ...]).`);
    }
    const u = parseNumericVector(args[0]);
    const v = parseNumericVector(args[1]);
    if (!u || !v) return failResult('Invalid numeric vectors.');
    if (u.length !== v.length) {
      return failResult(`Vectors must have the same length (got ${u.length} and ${v.length}).`);
    }

    if (op === 'dot') {
      const sum = u.reduce((acc, val, i) => acc + val * v[i], 0);
      const terms = u.map(
        (val, i) => `(${formatMathNumber(val, false)})(${formatMathNumber(v[i], false)})`
      );
      return {
        ok: true,
        detectedCategory: 'Vectors',
        classification: `${u.length}D Vector Dot Product`,
        simplifiedForm: `u · v`,
        formula: 'u · v = Σ uᵢvᵢ',
        steps: [
          {
            title: 'Multiply Corresponding Components & Sum',
            detail: 'Compute component-wise products and add them.',
            math: `u · v = ${terms.join(' + ')} = ${formatMathNumber(sum, false)}`,
          },
        ],
        finalAnswer: `u · v = ${formatMathNumber(sum, false)}`,
      };
    } else {
      if (u.length !== 3) {
        return failResult('Cross product is defined for 3D vectors [x, y, z].');
      }
      const cx = u[1] * v[2] - u[2] * v[1];
      const cy = -(u[0] * v[2] - u[2] * v[0]);
      const cz = u[0] * v[1] - u[1] * v[0];
      return {
        ok: true,
        detectedCategory: 'Vectors',
        classification: '3D Vector Cross Product',
        simplifiedForm: 'u × v',
        formula: 'u × v = (u₂v₃ − u₃v₂)i − (u₁v₃ − u₃v₁)j + (u₁v₂ − u₂v₁)k',
        steps: [
          {
            title: 'Expand 3×3 Determinant Along Unit Vectors i, j, k',
            detail: 'Compute i, j, k minor determinants.',
            math: `i(${formatMathNumber(u[1] * v[2], false)} − ${formatMathNumber(u[2] * v[1], false)}) − j(${formatMathNumber(u[0] * v[2], false)} − ${formatMathNumber(u[2] * v[0], false)}) + k(${formatMathNumber(u[0] * v[1], false)} − ${formatMathNumber(u[1] * v[0], false)})`,
          },
        ],
        finalAnswer: `u × v = [${formatMathNumber(cx, false)}, ${formatMathNumber(cy, false)}, ${formatMathNumber(cz, false)}]`,
      };
    }
  }

  // Matrix function commands: det(...), inv(...), transpose(...), rank(...), eigen(...), cramer(A, b)
  const cmdMatch = s.match(
    /^(det|determinant|inv|inverse|transpose|T|rank|eigen|cramer)\s*\((.+)\)$/i
  );
  if (cmdMatch) {
    const cmd = cmdMatch[1].toLowerCase();
    const args = splitTopLevel(cmdMatch[2], ',');

    if (cmd === 'cramer') {
      if (args.length !== 2) {
        return failResult('Use cramer([[a11,a12],[a21,a22]], [b1, b2]).');
      }
      const A = parseNumericMatrix(args[0]);
      const b = parseNumericVector(args[1]);
      if (!A || !b || A.length !== A[0].length || (A.length !== 2 && A.length !== 3) || b.length !== A.length) {
        return failResult("Cramer's Rule expects a 2×2 or 3×3 matrix A and matching vector B.");
      }
      const res = solveMatrixOperation({
        operation: 'cramers_rule',
        size: A.length as 2 | 3,
        matrixA: A,
        vectorB: b,
      });
      return {
        ...res,
        detectedCategory: 'Matrices',
        classification: res.classification ?? `${A.length}×${A.length} Cramer's Rule`,
      };
    }

    const mat = parseNumericMatrix(args[0]);
    if (!mat) {
      return failResult('Enter a valid numeric matrix like [[2, 1], [1, 3]].');
    }
    const rows = mat.length;
    const cols = mat[0].length;
    const isSquare2or3 = rows === cols && (rows === 2 || rows === 3);

    const opMap: Record<string, MatrixOperation> = {
      det: 'determinant',
      determinant: 'determinant',
      inv: 'inverse',
      inverse: 'inverse',
      transpose: 'transpose',
      t: 'transpose',
      rank: 'rank',
      eigen: 'eigen',
    };
    const mappedOp = opMap[cmd];

    if (mappedOp && isSquare2or3) {
      const res = solveMatrixOperation({
        operation: mappedOp,
        size: rows as 2 | 3,
        matrixA: mat,
      });
      return {
        ...res,
        detectedCategory: 'Matrices',
        classification: `${rows}×${cols} Matrix ${mappedOp.charAt(0).toUpperCase() + mappedOp.slice(1)}`,
      };
    }

    // Fallback for 4x4 or rectangular matrices using mathjs
    try {
      if (cmd === 'det' || cmd === 'determinant') {
        const d = math.det(mat);
        return {
          ok: true,
          detectedCategory: 'Matrices',
          classification: `${rows}×${cols} Matrix Determinant`,
          formula: 'det(A)',
          steps: [
            {
              title: 'Evaluate Square Matrix Determinant',
              detail: `Compute determinant of ${rows}×${cols} matrix A.`,
              math: `|A| = ${formatMathNumber(Number(d), false)}`,
            },
          ],
          finalAnswer: `|A| = ${formatMathNumber(Number(d), false)}`,
        };
      }
      if (cmd === 'inv' || cmd === 'inverse') {
        const inv = math.inv(mat) as number[][];
        const strMat = inv.map((r) => r.map((v) => formatMathNumber(v, true)));
        return {
          ok: true,
          detectedCategory: 'Matrices',
          classification: `${rows}×${cols} Matrix Inverse`,
          formula: 'A⁻¹ · A = I',
          steps: [
            {
              title: 'Compute Matrix Inverse',
              detail: `Invert ${rows}×${cols} non-singular matrix A.`,
            },
          ],
          finalAnswer: `A⁻¹ = [[${strMat.map((r) => r.join(', ')).join('], [')}]]`,
          resultMatrix: strMat,
        };
      }
      if (cmd === 'transpose' || cmd === 't') {
        const tr = math.transpose(mat) as number[][];
        const strMat = tr.map((r) => r.map((v) => formatMathNumber(v, false)));
        return {
          ok: true,
          detectedCategory: 'Matrices',
          classification: `${rows}×${cols} Matrix Transpose`,
          formula: '(Aᵀ)ᵢⱼ = Aⱼᵢ',
          steps: [
            {
              title: 'Swap Rows and Columns',
              detail: `Result is a ${cols}×${rows} matrix.`,
            },
          ],
          finalAnswer: `Aᵀ = [[${strMat.map((r) => r.join(', ')).join('], [')}]]`,
          resultMatrix: strMat,
        };
      }
    } catch (err) {
      return failResult(
        err instanceof Error ? err.message : 'Unable to evaluate matrix operation.'
      );
    }
  }

  // Raw matrix expression like [[1,2],[3,4]] * [[5,6],[7,8]] or single matrix [[2,1],[1,3]]
  if (s.includes('[[') && !/=/.test(s)) {
    // Check two matrices A * B
    const mulMatch = s.match(/^(\[\[[\s\S]+\]\])\s*\*\s*(\[\[[\s\S]+\]\])$/);
    if (mulMatch) {
      const A = parseNumericMatrix(mulMatch[1]);
      const B = parseNumericMatrix(mulMatch[2]);
      if (
        A &&
        B &&
        A.length === A[0].length &&
        B.length === B[0].length &&
        A.length === B.length &&
        (A.length === 2 || A.length === 3)
      ) {
        const res = solveMatrixOperation({
          operation: 'multiply',
          size: A.length as 2 | 3,
          matrixA: A,
          matrixB: B,
        });
        return {
          ...res,
          detectedCategory: 'Matrices',
          classification: `${A.length}×${A.length} Matrix Multiplication`,
        };
      }
    }

    try {
      const evalMat = parseNumericMatrix(s);
      if (evalMat) {
        const rows = evalMat.length;
        const cols = evalMat[0].length;
        const strMat = evalMat.map((r) => r.map((v) => formatMathNumber(v, true)));
        const steps: SolverStep[] = [
          {
            title: `Evaluate ${rows}×${cols} Matrix Expression`,
            detail: 'Compute matrix entries element-by-element.',
          },
        ];
        let extraInfo = '';
        if (rows === cols) {
          const d = Number(math.det(evalMat));
          extraInfo = ` · det = ${formatMathNumber(d, false)}`;
          steps.push({
            title: 'Square Matrix Determinant',
            detail: `Because matrix is square (${rows}×${cols}), its determinant is |A| = ${formatMathNumber(d, false)}.`,
            math: `det(A) = ${formatMathNumber(d, false)}`,
          });
        }
        return {
          ok: true,
          detectedCategory: 'Matrices',
          classification: `${rows}×${cols} Matrix Evaluation`,
          simplifiedForm: `${rows}×${cols}${extraInfo}`,
          formula: 'Matrix Algebra',
          steps,
          finalAnswer: `[[${strMat.map((r) => r.join(', ')).join('], [')}]]`,
          resultMatrix: strMat,
        };
      }
    } catch {
      // fall through
    }
  }

  return null;
}

// --- 6. Calculus (Derivatives, Integrals, Limits) ---
function trySolveCalculus(raw: string): UniversalMathResult | null {
  const s = normalizeMathSymbols(raw);

  // A. Derivative: d/dx(expr) or d/d<v>(expr) or diff(expr [, v [, order]])
  const ddxMatch = s.match(/^d\s*\/\s*d([a-zA-Z])\s*\(([\s\S]+)\)$/);
  const diffMatch = !ddxMatch ? s.match(/^diff\s*\(([\s\S]+)\)$/i) : null;

  if (ddxMatch || diffMatch) {
    let exprRaw = '';
    let variable = 'x';
    let order = 1;

    if (ddxMatch) {
      variable = ddxMatch[1];
      exprRaw = ddxMatch[2].trim();
    } else if (diffMatch) {
      const args = splitTopLevel(diffMatch[1], ',');
      exprRaw = args[0] ?? '';
      if (args[1] && /^[a-zA-Z]+$/.test(args[1])) variable = args[1];
      if (args[2] && /^\d+$/.test(args[2])) order = Number(args[2]);
    }

    if (!exprRaw) return failResult('Provide an expression to differentiate.');

    // If 1st-order derivative in x, try our AST rule-tracer first for rich rule breakdown
    if (order === 1 && variable === 'x') {
      const astAttempt = solveSymbolicDerivative(exprRaw);
      if (astAttempt.ok) {
        return {
          ...astAttempt,
          detectedCategory: 'Calculus',
          classification: 'First-Order Derivative (d/dx)',
          simplifiedForm: astAttempt.finalAnswer,
        };
      }
    }

    try {
      const casExpr = toCasSyntax(exprRaw);
      let deriv = nerdamer(`diff(${casExpr}, ${variable})`);
      for (let k = 1; k < order; k++) {
        deriv = nerdamer(`diff(${deriv.text()}, ${variable})`);
      }
      const resultText = prettyCas(deriv.text());
      const opPrefix =
        order === 1 ? `d/d${variable}` : `d^${order}/d${variable}^${order}`;

      return {
        ok: true,
        detectedCategory: 'Calculus',
        classification:
          order === 1 ? `Symbolic Derivative (${opPrefix})` : `Order-${order} Derivative`,
        simplifiedForm: `${opPrefix}[f(${variable})] = ${resultText}`,
        formula: 'Power, Product, Quotient, Chain & Elementary Derivative Rules',
        steps: [
          {
            title: 'Identify Function & Differentiation Variable',
            detail: `Differentiate with respect to ${variable}${order > 1 ? ` (${order} times)` : ''}.`,
            math: `f(${variable}) = ${exprRaw}`,
          },
          {
            title: `Apply ${opPrefix} Differentiation Rules`,
            detail:
              'Apply linearity along with Power, Product, Quotient, Exponential, Trig, and Chain Rules.',
            math: `${opPrefix}[${exprRaw}] = ${resultText}`,
          },
        ],
        finalAnswer: resultText,
      };
    } catch (err) {
      return failResult(
        err instanceof Error ? err.message : 'Unable to differentiate expression.'
      );
    }
  }

  // B. Integral: int(expr [, var [, a, b]]), integrate(...), defint(...), or ∫...dx / ∫_a^b ... dx
  const intCmdMatch = s.match(/^(?:int|integrate|defint)\s*\(([\s\S]+)\)$/i);
  const unicodeIntMatch = !intCmdMatch
    ? s.match(
        /^∫(?:\s*_\{?([^}^\s]+)\}?\s*\^\{?([^\s(]+)\}?)?\s*\(?([\s\S]+?)\)?(?:\s*d([a-zA-Z]))?$/
      )
    : null;

  if (intCmdMatch || unicodeIntMatch) {
    let exprRaw = '';
    let variable = 'x';
    let lowerBound: string | undefined;
    let upperBound: string | undefined;

    if (intCmdMatch) {
      const args = splitTopLevel(intCmdMatch[1], ',');
      exprRaw = args[0] ?? '';
      if (args.length === 2) {
        if (/^[a-zA-Z]+$/.test(args[1])) variable = args[1];
      } else if (args.length === 3) {
        variable = detectMainVariable(exprRaw);
        lowerBound = args[1];
        upperBound = args[2];
      } else if (args.length >= 4) {
        variable = args[1];
        lowerBound = args[2];
        upperBound = args[3];
      } else {
        variable = detectMainVariable(exprRaw);
      }
    } else if (unicodeIntMatch) {
      lowerBound = unicodeIntMatch[1];
      upperBound = unicodeIntMatch[2];
      exprRaw = (unicodeIntMatch[3] ?? '').trim();
      variable = unicodeIntMatch[4] ?? detectMainVariable(exprRaw);
      // Support ∫(expr, x) or ∫(expr, x, a, b) inside parentheses
      if (exprRaw.includes(',')) {
        const innerArgs = splitTopLevel(exprRaw, ',');
        exprRaw = innerArgs[0] ?? '';
        if (innerArgs[1]) variable = innerArgs[1];
        if (innerArgs[2]) lowerBound = innerArgs[2];
        if (innerArgs[3]) upperBound = innerArgs[3];
      }
    }

    if (!exprRaw) return failResult('Enter an integrand expression, e.g. int(x^2 + cos(x), x).');

    try {
      const casExpr = toCasSyntax(exprRaw);
      const antideriv = nerdamer(`integrate(${casExpr}, ${variable})`);
      const antiText = prettyCas(antideriv.text());

      const ruleHints: string[] = [];
      if (/\^/.test(exprRaw) || /\b[a-zA-Z]\b/.test(exprRaw)) {
        ruleHints.push('Power Rule: ∫xⁿ dx = xⁿ⁺¹/(n+1) (n ≠ −1)');
      }
      if (/1\s*\/\s*[a-zA-Z]/.test(exprRaw)) {
        ruleHints.push('Reciprocal Rule: ∫(1/x) dx = ln|x|');
      }
      if (/sin|cos|tan|sec/.test(exprRaw)) {
        ruleHints.push('Trigonometric Antiderivative Rules');
      }
      if (/exp|e\^/.test(exprRaw)) {
        ruleHints.push('Exponential Rule: ∫e^(kx) dx = (1/k)e^(kx)');
      }

      if (lowerBound !== undefined && upperBound !== undefined) {
        const aCas = toCasSyntax(lowerBound);
        const bCas = toCasSyntax(upperBound);
        const defVal = nerdamer(`defint(${casExpr}, ${variable}, ${aCas}, ${bCas})`);
        const defText = prettyCas(defVal.text());
        const numericVal = tryEvalNumeric(defVal.text());

        const upperEval = prettyCas(
          nerdamer(antideriv.text(), { [variable]: bCas }).evaluate().text()
        );
        const lowerEval = prettyCas(
          nerdamer(antideriv.text(), { [variable]: aCas }).evaluate().text()
        );

        const steps: SolverStep[] = [
          {
            title: 'Find Indefinite Antiderivative F(' + variable + ')',
            detail:
              ruleHints.length > 0
                ? ruleHints.join('  |  ')
                : 'Apply standard symbolic integration rules.',
            math: `F(${variable}) = ${antiText}`,
          },
          {
            title: 'Apply Fundamental Theorem of Calculus: F(b) − F(a)',
            detail: `Evaluate antiderivative at upper limit ${upperBound} and lower limit ${lowerBound}.`,
            math: `F(${upperBound}) − F(${lowerBound}) = (${upperEval}) − (${lowerEval}) = ${defText}`,
          },
        ];

        const finalAns =
          numericVal && numericVal !== defText
            ? `${defText} ≈ ${numericVal}`
            : defText;

        return {
          ok: true,
          detectedCategory: 'Calculus',
          classification: 'Definite Integral',
          simplifiedForm: `F(${variable}) = ${antiText}`,
          formula: `∫_${lowerBound}^${upperBound} f(${variable}) d${variable} = F(${upperBound}) − F(${lowerBound})`,
          steps,
          finalAnswer: finalAns,
        };
      }

      return {
        ok: true,
        detectedCategory: 'Calculus',
        classification: 'Indefinite Integral',
        simplifiedForm: `${antiText} + C`,
        formula: '∫ f(x) dx = F(x) + C',
        steps: [
          {
            title: 'Identify Integrand & Integration Variable',
            detail: `Integrate with respect to ${variable}.`,
            math: `∫ (${exprRaw}) d${variable}`,
          },
          {
            title: 'Apply Antiderivative Rules',
            detail:
              ruleHints.length > 0
                ? ruleHints.join('  |  ')
                : 'Apply linearity and elementary antiderivative rules.',
            math: `F(${variable}) = ${antiText} + C`,
          },
        ],
        finalAnswer: `${antiText} + C`,
      };
    } catch (err) {
      return failResult(
        err instanceof Error ? err.message : 'Unable to integrate expression.'
      );
    }
  }

  // C. Limit: limit(expr, x, a) or lim(expr, x -> a)
  const limitMatch = s.match(/^(?:limit|lim)\s*\(([\s\S]+)\)$/i);
  if (limitMatch) {
    const args = splitTopLevel(limitMatch[1], ',');
    let exprRaw = args[0] ?? '';
    let variable = 'x';
    let target = '0';

    if (args.length === 2 && /->|→/.test(args[1])) {
      const [v, t] = args[1].split(/->|→/);
      variable = v.trim() || 'x';
      target = t.trim() || '0';
    } else if (args.length >= 3) {
      variable = args[1].trim() || 'x';
      target = args[2].trim() || '0';
    } else {
      return failResult('Use limit(expression, x, target), e.g. limit((x^2-1)/(x-1), x, 1).');
    }

    try {
      const casExpr = toCasSyntax(exprRaw);
      const casTarget = toCasSyntax(target).replace(/\binf\b/gi, 'Infinity');
      const lim = nerdamer(`limit(${casExpr}, ${variable}, ${casTarget})`);
      const limText = prettyCas(lim.text());
      const numericLim = tryEvalNumeric(lim.text());

      // Check direct substitution behavior
      let directNote = `Substitute ${variable} = ${target} directly.`;
      if (!/Infinity/i.test(casTarget)) {
        try {
          const directVal = nerdamer(casExpr, { [variable]: casTarget }).evaluate().text();
          directNote = `Direct substitution gives ${prettyCas(directVal)}.`;
        } catch {
          directNote = `Direct substitution at ${variable} = ${target} yields an indeterminate form (such as 0/0); simplify or apply L'Hôpital's / series expansion.`;
        }
      } else {
        directNote = `Divide numerator and denominator by dominant power of ${variable} as ${variable} → ${target}.`;
      }

      const finalAns =
        numericLim && numericLim !== limText
          ? `${limText} ≈ ${numericLim}`
          : limText;

      return {
        ok: true,
        detectedCategory: 'Calculus',
        classification: 'Limit Evaluation',
        simplifiedForm: `lim_{${variable}→${prettyCas(casTarget)}} = ${limText}`,
        formula: `lim_{${variable} → ${prettyCas(casTarget)}} f(${variable})`,
        steps: [
          {
            title: 'Inspect Direct Substitution / Limit Behavior',
            detail: directNote,
            math: `lim_{${variable} → ${prettyCas(casTarget)}} (${exprRaw})`,
          },
          {
            title: 'Evaluate Exact Limiting Value',
            detail: 'Cancel common factors or evaluate dominant asymptotic behavior.',
            math: `Result = ${finalAns}`,
          },
        ],
        finalAnswer: finalAns,
      };
    } catch (err) {
      return failResult(
        err instanceof Error ? err.message : 'Unable to evaluate limit.'
      );
    }
  }

  return null;
}

// --- 7. Algebra Commands (factor, expand, partfrac, simplify) ---
function trySolveAlgebraCommand(raw: string): UniversalMathResult | null {
  const s = normalizeMathSymbols(raw);
  const m = s.match(/^(factor|expand|partfrac|simplify)\s*\(([\s\S]+)\)$/i);
  if (!m) return null;

  const cmd = m[1].toLowerCase();
  const args = splitTopLevel(m[2], ',');
  const exprRaw = args[0] ?? '';
  if (!exprRaw) return failResult(`Enter an expression inside ${cmd}(...).`);

  try {
    const casExpr = toCasSyntax(exprRaw);
    if (cmd === 'factor') {
      const out = nerdamer(`factor(${casExpr})`).text();
      const pretty = prettyCas(out);
      return {
        ok: true,
        detectedCategory: 'Algebra',
        classification: 'Polynomial / Algebraic Factorization',
        simplifiedForm: pretty,
        formula: 'Factorization (Common Factors, Identities & Roots)',
        steps: [
          {
            title: 'Original Expression',
            detail: 'Identify degree, coefficients, and common factors.',
            math: exprRaw,
          },
          {
            title: 'Factor into Irreducible Factors',
            detail: 'Split into linear/quadratic product factors.',
            math: `${exprRaw} = ${pretty}`,
          },
        ],
        finalAnswer: pretty,
      };
    }

    if (cmd === 'expand') {
      const out = nerdamer(`expand(${casExpr})`).text();
      const pretty = prettyCas(out);
      return {
        ok: true,
        detectedCategory: 'Algebra',
        classification: 'Algebraic Expansion',
        simplifiedForm: pretty,
        formula: 'Distributive Property & Binomial Expansion',
        steps: [
          {
            title: 'Multiply Out Brackets & Powers',
            detail: 'Apply distributive law and collect like powers.',
            math: `${exprRaw} = ${pretty}`,
          },
        ],
        finalAnswer: pretty,
      };
    }

    if (cmd === 'partfrac') {
      const variable = args[1]?.trim() || detectMainVariable(exprRaw);
      const out = nerdamer(`partfrac(${casExpr}, ${variable})`).text();
      const pretty = prettyCas(out);
      return {
        ok: true,
        detectedCategory: 'Algebra',
        classification: 'Partial Fraction Decomposition',
        simplifiedForm: pretty,
        formula: `P(${variable})/Q(${variable}) = Σ Aᵢ/(${variable} − rᵢ)`,
        steps: [
          {
            title: 'Factor Denominator & Split into Simple Fractions',
            detail: `Decompose rational function with respect to ${variable}.`,
            math: `${exprRaw} = ${pretty}`,
          },
        ],
        finalAnswer: pretty,
      };
    }

    // simplify
    let simpStr = '';
    try {
      simpStr = math.simplify(exprRaw).toString();
    } catch {
      simpStr = prettyCas(nerdamer(casExpr).expand().text());
    }
    const casSimp = prettyCas(nerdamer(casExpr).text());
    const chosen = casSimp.length <= simpStr.length ? casSimp : simpStr;
    return {
      ok: true,
      detectedCategory: 'Algebra',
      classification: 'Algebraic Simplification',
      simplifiedForm: chosen,
      formula: 'Combine Like Terms & Symbolic Reduction',
      steps: [
        {
          title: 'Reduce Expression to Canonical Form',
          detail: 'Cancel common factors and combine like terms.',
          math: `${exprRaw} = ${chosen}`,
        },
      ],
      finalAnswer: chosen,
    };
  } catch (err) {
    return failResult(
      err instanceof Error ? err.message : `Unable to ${cmd} expression.`
    );
  }
}

// --- 8. Equations & Systems of Equations ---
function trySolveEquations(raw: string): UniversalMathResult | null {
  const s = normalizeMathSymbols(raw);
  if (!s.includes('=')) return null;

  // Split multiple equations by ';', newline, or top-level ','
  const eqParts = s
    .split(/[\n;]+/)
    .flatMap((chunk) => splitTopLevel(chunk, ','))
    .map((p) => p.trim())
    .filter(Boolean);

  if (eqParts.some((eq) => !eq.includes('='))) {
    return failResult('Each equation in a system must contain an "=" sign.');
  }

  // System of >= 2 equations
  if (eqParts.length >= 2) {
    try {
      const casEqs = eqParts.map((eq) => {
        const [l, r] = eq.split('=');
        return `${toCasSyntax(l)} = ${toCasSyntax(r)}`;
      });
      const solRaw = nerdamer.solveEquations(casEqs).text();
      // Format e.g. "[{x => 2, y => 1}]" -> "x = 2, y = 1"
      const inner = solRaw.replace(/^\[?\{?|\}?\]?$/g, '');
      const pairs = inner
        .split(',')
        .map((item) => {
          const [v, val] = item.split('=>').map((t) => t.trim());
          if (!v || !val) return item.trim();
          const num = tryEvalNumeric(val);
          const pVal = prettyCas(val);
          return num && num !== pVal ? `${v} = ${pVal} (≈ ${num})` : `${v} = ${pVal}`;
        })
        .filter(Boolean);

      return {
        ok: true,
        detectedCategory: 'Algebra',
        classification: `System of ${eqParts.length} Equations`,
        simplifiedForm: pairs.join(', '),
        formula: 'Simultaneous Elimination & Substitution',
        steps: [
          {
            title: 'Form System of Simultaneous Equations',
            detail: `Solve ${eqParts.length} coupled equations simultaneously.`,
            math: eqParts.join('   |   '),
          },
          {
            title: 'Eliminate Variables & Back-Substitute',
            detail: 'Isolate each unknown and substitute into remaining equations.',
            math: pairs.join(',  '),
          },
        ],
        finalAnswer: pairs.join(', '),
      };
    } catch (err) {
      return failResult(
        err instanceof Error ? err.message : 'Unable to solve system of equations.'
      );
    }
  }

  // Single equation LHS = RHS
  const eq = eqParts[0];
  const eqSides = eq.split('=');
  if (eqSides.length !== 2 || !eqSides[0].trim() || !eqSides[1].trim()) {
    return failResult('Write equation with left and right sides, e.g. x^2 - 5x + 6 = 0.');
  }

  const lhsRaw = eqSides[0].trim();
  const rhsRaw = eqSides[1].trim();
  const casLhs = toCasSyntax(lhsRaw);
  const casRhs = toCasSyntax(rhsRaw);
  const variable = detectMainVariable(`${casLhs} ${casRhs}`);

  try {
    const diffExpr = nerdamer(`(${casLhs}) - (${casRhs})`).expand();
    const diffText = prettyCas(diffExpr.text());

    // Detect Trig equation vs Polynomial
    const isTrig = /\b(sin|cos|tan|csc|sec|cot)\s*\(/i.test(eq);
    const steps: SolverStep[] = [
      {
        title: 'Move All Terms to Left-Hand Side (f(' + variable + ') = 0)',
        detail: 'Subtract RHS from both sides and collect like terms.',
        math: `${diffText} = 0`,
      },
    ];

    let classification = 'Algebraic Equation';
    let formula = 'Symbolic Equation Solving';
    let givenLines: string[] = [`Given equation: ${lhsRaw} = ${rhsRaw}`];
    let examTip: string | undefined;

    if (isTrig) {
      classification = 'Trigonometric Equation';
      formula = 'Inverse Trig + Periodic Family (+ 2nπ)';
      examTip =
        'Remember trigonometric functions are periodic: include + 2nπ (or + nπ for tan) when writing the general solution.';
    } else {
      // Inspect polynomial degree via nerdamer coeffs if polynomial
      try {
        const coeffsVec = nerdamer(`coeffs(${diffExpr.text()}, ${variable})`).text();
        const coeffList = coeffsVec
          .replace(/^\[|\]$/g, '')
          .split(',')
          .map((c) => c.trim());
        const deg = coeffList.length - 1;

        if (deg === 1) {
          classification = 'Linear Equation (Degree 1)';
          formula = `a${variable} + b = 0  ⇒  ${variable} = −b / a`;
          const b = coeffList[0];
          const a = coeffList[1];
          const bNum = Number(math.evaluate(b));
          const aNum = Number(math.evaluate(a));
          if (Number.isFinite(aNum) && Number.isFinite(bNum) && Math.abs(aNum) > 1e-12) {
            givenLines = [
              `Given linear equation: ${lhsRaw} = ${rhsRaw}`,
              `Standard form a${variable} + b = 0: a = ${formatMathNumber(aNum, false)}, b = ${formatMathNumber(bNum, false)}`,
            ];
            const negB = -bNum;
            const rootVal = negB / aNum;
            steps.push({
              title: `Transpose Constant Term and Divide by Coefficient of ${variable}`,
              detail: `Move ${formatMathNumber(bNum, false)} to the right-hand side and divide both sides by ${formatMathNumber(aNum, false)}.`,
              math: `${formatMathNumber(aNum, false)}${variable} = ${formatMathNumber(negB, false)}  ⇒  ${variable} = (${formatMathNumber(negB, false)}) / (${formatMathNumber(aNum, false)}) = ${formatMathNumber(rootVal, true)}`,
            });
          } else {
            steps.push({
              title: `Isolate Variable ${variable}`,
              detail: `Standard form (${prettyCas(a)})${variable} + (${prettyCas(b)}) = 0.`,
              math: `(${prettyCas(a)})${variable} = −(${prettyCas(b)})  ⇒  ${variable} = −(${prettyCas(b)}) / (${prettyCas(a)})`,
            });
          }
          examTip =
            'Always verify your linear root by substituting it back into both LHS and RHS of the original equation.';
        } else if (deg === 2) {
          classification = 'Quadratic Equation (Degree 2)';
          formula = `${variable} = (−b ± √(b² − 4ac)) / (2a)`;
          const cVal = Number(math.evaluate(coeffList[0]));
          const bVal = Number(math.evaluate(coeffList[1]));
          const aVal = Number(math.evaluate(coeffList[2]));
          if ([aVal, bVal, cVal].every(Number.isFinite)) {
            const bSq = bVal * bVal;
            const fourAC = 4 * aVal * cVal;
            const disc = bSq - fourAC;
            const twoA = 2 * aVal;
            const aStr = formatMathNumber(aVal, false);
            const bStr = formatMathNumber(bVal, false);
            const cStr = formatMathNumber(cVal, false);

            givenLines = [
              `Given quadratic equation: ${lhsRaw} = ${rhsRaw}`,
              `Comparing with a${variable}² + b${variable} + c = 0: a = ${aStr}, b = ${bStr}, c = ${cStr}`,
            ];

            const nature =
              disc > 1e-9
                ? 'Two distinct real roots (Δ > 0)'
                : Math.abs(disc) <= 1e-9
                  ? 'One repeated real root (Δ = 0)'
                  : 'Two complex conjugate roots (Δ < 0)';
            steps.push({
              title: 'Compute Discriminant Δ = b² − 4ac',
              detail: `Substitute a = ${aStr}, b = ${bStr}, c = ${cStr} into Δ = b² − 4ac. ${nature}.`,
              math: `Δ = (${bStr})² − 4(${aStr})(${cStr}) = ${formatMathNumber(bSq, false)} − (${formatMathNumber(fourAC, false)}) = ${formatMathNumber(disc, false)}`,
            });
            steps.push({
              title: 'Substitute into Quadratic Formula',
              detail: `Apply ${variable} = (−b ± √Δ) / (2a) with −b = ${formatMathNumber(-bVal, false)} and 2a = ${formatMathNumber(twoA, false)}.`,
              math: `${variable} = (${formatMathNumber(-bVal, false)} ± √(${formatMathNumber(disc, false)})) / ${formatMathNumber(twoA, false)}`,
            });

            if (disc >= 0) {
              const sqrtD = Math.sqrt(disc);
              const numPlus = -bVal + sqrtD;
              const numMinus = -bVal - sqrtD;
              const r1 = numPlus / twoA;
              const r2 = numMinus / twoA;
              steps.push({
                title: 'Split Into Positive (+) and Negative (−) Cases',
                detail: `Evaluate √(${formatMathNumber(disc, false)}) = ${formatMathNumber(sqrtD, false)} and divide each numerator by ${formatMathNumber(twoA, false)}.`,
                math: `${variable}₁ = (${formatMathNumber(-bVal, false)} + ${formatMathNumber(sqrtD, false)}) / ${formatMathNumber(twoA, false)} = ${formatMathNumber(numPlus, false)} / ${formatMathNumber(twoA, false)} = ${formatMathNumber(r1, true)}   |   ${variable}₂ = (${formatMathNumber(-bVal, false)} − ${formatMathNumber(sqrtD, false)}) / ${formatMathNumber(twoA, false)} = ${formatMathNumber(numMinus, false)} / ${formatMathNumber(twoA, false)} = ${formatMathNumber(r2, true)}`,
              });
            }
          }
          examTip =
            'Check signs carefully on −b and −4ac, and verify your roots with Vieta checks: x₁ + x₂ = −b/a and x₁·x₂ = c/a.';
        } else if (deg === 3) {
          classification = 'Cubic Equation (Degree 3)';
          formula = 'Factorization / Rational Root & Cardano Method';
          givenLines = [`Given cubic equation: ${lhsRaw} = ${rhsRaw}`, `Standard form: ${diffText} = 0`];
          try {
            const factored = prettyCas(nerdamer(`factor(${diffExpr.text()})`).text());
            steps.push({
              title: 'Factor Cubic Polynomial',
              detail: 'Express cubic polynomial as a product of lower-degree factors.',
              math: `${factored} = 0`,
            });
          } catch {
            // optional
          }
        } else if (deg > 3) {
          classification = `Polynomial Equation (Degree ${deg})`;
        }
      } catch {
        // non-polynomial e.g. exponential/log/rational
        if (/\b(log|ln|exp)\b|e\^/i.test(eq)) {
          classification = 'Logarithmic / Exponential Equation';
        }
      }
    }

    const solVec = nerdamer.solve(`${casLhs} = ${casRhs}`, variable).text();
    const rawSolutions = splitTopLevel(solVec.replace(/^\{|\}$/g, ''), ',');
    if (rawSolutions.length === 0 || (rawSolutions.length === 1 && !rawSolutions[0])) {
      return {
        ok: true,
        detectedCategory: isTrig ? 'Trigonometry' : 'Algebra',
        classification,
        formula,
        given: givenLines,
        examTip,
        steps,
        finalAnswer: 'No symbolic solution found',
      };
    }

    const formattedRoots = rawSolutions.map((sol) => {
      const pSol = prettyCas(sol).replace(/_n/g, 'n');
      if (pSol.includes('n')) return pSol;
      const num = tryEvalNumeric(sol);
      return num && num !== pSol ? `${pSol} (≈ ${num})` : pSol;
    });

    steps.push({
      title: `Verify Solution Set for ${variable}`,
      detail: isTrig
        ? 'Where n ∈ ℤ represents any integer multiple of the period.'
        : `Exact root(s) satisfying ${lhsRaw} = ${rhsRaw}.`,
      math: `${variable} = ${formattedRoots.join('  ,  ')}`,
    });

    const joinedRoots = formattedRoots.join(' and ');
    const conclusion = isTrig
      ? `∴ The general solution of the trigonometric equation is ${variable} = ${joinedRoots}.`
      : classification.includes('Quadratic')
        ? `∴ The required roots of the given quadratic equation are ${variable} = ${joinedRoots}.`
        : `∴ The required solution of the given equation is ${variable} = ${joinedRoots}.`;

    return {
      ok: true,
      detectedCategory: isTrig ? 'Trigonometry' : 'Algebra',
      classification,
      simplifiedForm: `${diffText} = 0`,
      formula,
      given: givenLines,
      conclusion,
      examTip,
      steps,
      finalAnswer: `${variable} = ${formattedRoots.join(', ')}`,
    };
  } catch (err) {
    return failResult(
      err instanceof Error ? err.message : 'Unable to solve equation.'
    );
  }
}

// --- 9. General Expression Evaluator (Arithmetic, Complex, Logs, Trig, Fractions) ---
function solveGeneralExpression(raw: string): UniversalMathResult {
  const s = normalizeMathSymbols(raw);
  const casExpr = toCasSyntax(raw);

  // Detect category for Classification card
  const isComplex = /(\d|\b)i\b/.test(s);
  const isTrig = /\b(sin|cos|tan|csc|sec|cot|asin|acos|atan|deg)\b/i.test(s);
  const isLog = /\b(log|log10|ln|exp)\b/i.test(s);
  const hasVar = /[a-zA-Z]/.test(
    s
      .replace(/\b(sin|cos|tan|csc|sec|cot|asin|acos|atan|log10|log|ln|exp|sqrt|abs|pi|e|deg|rad)\b/gi, '')
      .replace(/(\d|\b)i\b/g, '')
  );

  // Try mathjs first for numeric / complex / unit-angle (e.g. sin(30 deg)) expressions
  let mathValStr: string | null = null;
  let complexExtra: string | null = null;
  if (!hasVar) {
    try {
      const evaluated = math.evaluate(s.replace(/\bln\(/gi, 'log('));
      if (typeof evaluated === 'number' && Number.isFinite(evaluated)) {
        mathValStr = formatMathNumber(evaluated, false);
      } else if (
        evaluated &&
        typeof evaluated === 'object' &&
        're' in evaluated &&
        'im' in evaluated
      ) {
        const c = evaluated as { re: number; im: number };
        const mag = Math.hypot(c.re, c.im);
        const argDeg = (Math.atan2(c.im, c.re) * 180) / Math.PI;
        mathValStr = tryEvalNumeric(s.replace(/\bln\(/gi, 'log('));
        complexExtra = `|z| = ${formatMathNumber(mag, false)},  arg(z) = ${formatMathNumber(argDeg, false)}°`;
      } else if (evaluated !== undefined && evaluated !== null) {
        mathValStr = String(evaluated);
      }
    } catch {
      // ignore; try nerdamer
    }
  }

  let casExactStr: string | null = null;
  try {
    casExactStr = prettyCas(nerdamer(casExpr).expand().text());
  } catch {
    casExactStr = null;
  }

  // Exact rational check via mathjs fraction when expression looks fractional/rational
  let fractionStr: string | null = null;
  if (!hasVar && !isComplex && !isTrig && !isLog && /[/.]/.test(s)) {
    try {
      const f = math.fraction(s);
      fractionStr = f.toFraction(false);
    } catch {
      fractionStr = null;
    }
  }

  const knownTokens =
    /^(sin|cos|tan|csc|sec|cot|asin|acos|atan|sinh|cosh|tanh|log10|log|ln|exp|sqrt|abs|pi|e|deg|rad|Infinity|inf)$/i;
  const unknownWords = (s.match(/\b[a-zA-Z]{2,}\b/g) ?? []).filter(
    (w) => !knownTokens.test(w)
  );
  if (unknownWords.length >= 2) {
    return failResult(
      'Could not parse expression automatically. Check the matched syllabus concept below or include exact mathematical notation.'
    );
  }

  if (!mathValStr && !casExactStr) {
    return failResult(
      'Could not parse expression. Try examples like "2x^2 - 5x + 2 = 0", "d/dx(x^3*sin(x))", "int(x^2, x, 0, 3)", or "det([[2,1],[1,3]])".'
    );
  }

  const primary =
    fractionStr && mathValStr && fractionStr !== mathValStr
      ? `${fractionStr} (≈ ${mathValStr})`
      : casExactStr && mathValStr && casExactStr !== mathValStr && !/^\d+(\.\d+)?$/.test(casExactStr)
        ? `${casExactStr} (≈ ${mathValStr})`
        : mathValStr ?? casExactStr ?? '';

  const classification = isComplex
    ? 'Complex Number Arithmetic'
    : isTrig
      ? 'Trigonometric Expression'
      : isLog
        ? 'Logarithmic / Exponential Expression'
        : hasVar
          ? 'Symbolic Algebraic Expression'
          : fractionStr
            ? 'Exact Rational / Fraction Arithmetic'
            : 'Arithmetic Evaluation';

  const steps: SolverStep[] = [
    {
      title: 'Parse & Simplify Expression',
      detail: 'Apply order of operations (PEMDAS/BODMAS) and exact symbolic identities.',
      math: `${raw.trim()} = ${casExactStr ?? primary}`,
    },
  ];

  if (complexExtra) {
    steps.push({
      title: 'Compute Complex Modulus & Argument',
      detail: 'Evaluate |z| = √(a² + b²) and polar angle θ = atan2(b, a).',
      math: complexExtra,
    });
  } else if (mathValStr && casExactStr && mathValStr !== casExactStr) {
    steps.push({
      title: 'Decimal Approximation',
      detail: 'Evaluate exact symbolic expression numerically.',
      math: `${casExactStr} ≈ ${mathValStr}`,
    });
  }

  return {
    ok: true,
    detectedCategory: isComplex
      ? 'Algebra'
      : isTrig
        ? 'Trigonometry'
        : hasVar
          ? 'Algebra'
          : 'Arithmetic',
    classification,
    simplifiedForm: casExactStr ?? primary,
    formula: isComplex
      ? 'Complex Arithmetic (i² = −1)'
      : isTrig
        ? 'Trigonometric Evaluation'
        : 'Exact Symbolic & Numeric Evaluation',
    steps,
    finalAnswer: primary,
  };
}

function preprocessUniversalInput(raw: string): string {
  let s = raw.trim();
  // Strip common leading exam framing phrases
  s = s
    .replace(
      /^(?:please\s+)?(?:let\s+[^.]+?\s+be\s+[^.]+\.\s*)?(?:determine\s+whether|show\s+that|prove\s+that|check\s+(?:whether|if)|verify\s+(?:that|whether)|solve\s+(?:the\s+(?:following\s+)?(?:equation|system)\s*)?|find\s+(?:the\s+(?:roots\s+of|value\s+of|solution\s+(?:of|to))?\s*)?|evaluate\s+(?:the\s*)?|compute\s+(?:the\s*)?|calculate\s+(?:the\s*)?)\s*/i,
      ''
    )
    .replace(/\s+(?:for\s+[a-zA-Z]|using\s+truth\s+table)\s*[.?!]*$/i, '')
    .replace(/[.?!]+$/, '')
    .trim();

  // Truth table framing: "truth table for (p -> q)"
  const ttMatch = s.match(/^(?:construct\s+(?:a\s+)?)?truth\s+table\s+(?:for|of)\s+(.+)$/i);
  if (ttMatch) return ttMatch[1].trim();

  // Calculus prose conversions
  let m = s.match(
    /^(?:the\s+)?(?:derivative\s+of|differentiate)\s+(.+?)(?:\s+(?:with\s+respect\s+to|w\.r\.t\.?)\s+([a-zA-Z]))?$/i
  );
  if (m) return `diff(${m[1].trim()}, ${m[2] ?? 'x'})`;

  m = s.match(/^integrate\s+(.+?)\s+from\s+([^\s]+)\s+to\s+([^\s.]+)/i);
  if (m) return `int(${m[1].trim()}, x, ${m[2]}, ${m[3]})`;

  m = s.match(/^(?:the\s+)?(?:integral\s+of|integrate)\s+(.+)$/i);
  if (m) return `int(${m[1].trim()}, x)`;

  m = s.match(
    /^(?:the\s+)?limit\s+of\s+(.+?)\s+as\s+([a-zA-Z])\s*(?:->|→|approaches)\s*([^\s.?]+)/i
  );
  if (m) return `limit(${m[1].trim()}, ${m[2]}, ${m[3]})`;

  return s || raw.trim();
}

/**
 * Automatic Expression Router — 100% offline Universal Math Engine.
 */
export function solveUniversalMath(rawInput: string): UniversalMathResult {
  const rawTrimmed = rawInput.trim();
  if (!rawTrimmed) {
    return failResult(
      'Enter any math problem — equation, derivative, integral, limit, matrix, logic formula, set, or calculation.'
    );
  }

  const trimmed = preprocessUniversalInput(rawTrimmed);

  // 1. Logic & Boolean expressions
  if (looksLikeLogic(trimmed)) {
    const logicRes = solveLogicAndBoolean(trimmed);
    if (logicRes.ok) {
      return {
        ok: true,
        detectedCategory: 'Logic & Boolean',
        classification: logicRes.classification,
        simplifiedForm: logicRes.simplifiedSop,
        formula: logicRes.formula,
        steps: logicRes.steps,
        finalAnswer: logicRes.finalAnswer,
        truthTable: {
          headers: logicRes.headers,
          rows: logicRes.rows,
        },
      };
    }
  }

  // 2. Set Operations ({...} ∪ {...})
  const setAttempt = trySolveSetExpression(trimmed);
  if (setAttempt) return setAttempt;

  // 3. Combinatorics (nPr, nCr, n!)
  const combAttempt = trySolveCombinatorics(trimmed);
  if (combAttempt) return combAttempt;

  // 4. Statistics commands
  const statsAttempt = trySolveStatistics(trimmed);
  if (statsAttempt) return statsAttempt;

  // 5. Matrices & Vectors
  const matrixAttempt = trySolveMatrixOrVector(trimmed);
  if (matrixAttempt) return matrixAttempt;

  // 6. Calculus (d/dx, diff, int, ∫, limit)
  const calcAttempt = trySolveCalculus(trimmed);
  if (calcAttempt) return calcAttempt;

  // 7. Explicit Algebra commands (factor, expand, partfrac, simplify)
  const algCmdAttempt = trySolveAlgebraCommand(trimmed);
  if (algCmdAttempt) return algCmdAttempt;

  // 8. Equations & Systems of Equations (=)
  const eqAttempt = trySolveEquations(trimmed);
  if (eqAttempt) return eqAttempt;

  // 9. General Expression / Arithmetic / Complex / Trig / Logs
  return solveGeneralExpression(trimmed);
}
