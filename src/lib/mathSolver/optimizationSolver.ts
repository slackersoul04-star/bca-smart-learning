import { compile } from 'mathjs';
import nerdamer from 'nerdamer';
import { formatMathNumber, type SolverOutcome, type SolverStep } from './types';

export interface SimplexConstraintInput {
  coeffs: number[];
  op: '<=' | '>=' | '=';
  rhs: number;
}

export interface SimplexTableauSnapshot {
  iteration: number;
  title: string;
  colHeaders: string[];
  basicVars: string[];
  rows: number[][];
  rhs: number[];
  zRow: number[];
  zRhs: number;
  pivotRow?: number;
  pivotCol?: number;
  enteringVar?: string;
  leavingVar?: string;
  ratios?: Array<string>;
}

export interface SimplexResult extends SolverOutcome {
  tableaus: SimplexTableauSnapshot[];
  status: 'optimal' | 'unbounded' | 'infeasible';
  variableValues: Array<{ name: string; value: string }>;
  optimalZ: string;
}

export function solveSimplexLpp(params: {
  sense: 'max' | 'min';
  numVars: 2 | 3;
  objectiveCoeffs: number[];
  constraints: SimplexConstraintInput[];
}): SimplexResult {
  const { sense, numVars, objectiveCoeffs, constraints } = params;
  const fail = (msg: string): SimplexResult => ({
    ok: false,
    error: msg,
    steps: [],
    finalAnswer: '',
    tableaus: [],
    status: 'infeasible',
    variableValues: [],
    optimalZ: '',
  });

  if (constraints.length === 0) {
    return fail('Add at least one linear constraint.');
  }

  // Normalize constraints so RHS >= 0
  const normCons = constraints.map((c) => {
    const coeffs = Array.from({ length: numVars }, (_, i) =>
      Number.isFinite(c.coeffs[i]) ? c.coeffs[i] : 0
    );
    const rhs = Number.isFinite(c.rhs) ? c.rhs : 0;
    if (rhs < 0) {
      return {
        coeffs: coeffs.map((v) => -v),
        op: (c.op === '<=' ? '>=' : c.op === '>=' ? '<=' : '=') as '<=' | '>=' | '=',
        rhs: -rhs,
      };
    }
    return { coeffs, op: c.op, rhs };
  });

  const BIG_M = 10000;
  const varNames: string[] = [];
  for (let i = 0; i < numVars; i++) varNames.push(`x${i + 1}`);

  // Determine slack (s), surplus (e), artificial (A) columns
  const extraSpecs: Array<{
    rowIdx: number;
    kind: 'slack' | 'surplus' | 'artificial';
    name: string;
  }> = [];

  let sCount = 0;
  let eCount = 0;
  let aCount = 0;

  normCons.forEach((con, rIdx) => {
    if (con.op === '<=') {
      sCount++;
      const name = `s${sCount}`;
      varNames.push(name);
      extraSpecs.push({ rowIdx: rIdx, kind: 'slack', name });
    } else if (con.op === '>=') {
      eCount++;
      const eName = `e${eCount}`;
      varNames.push(eName);
      extraSpecs.push({ rowIdx: rIdx, kind: 'surplus', name: eName });

      aCount++;
      const aName = `A${aCount}`;
      varNames.push(aName);
      extraSpecs.push({ rowIdx: rIdx, kind: 'artificial', name: aName });
    } else {
      aCount++;
      const aName = `A${aCount}`;
      varNames.push(aName);
      extraSpecs.push({ rowIdx: rIdx, kind: 'artificial', name: aName });
    }
  });

  const m = normCons.length;
  const totalVars = varNames.length;
  const A: number[][] = Array.from({ length: m }, () => Array(totalVars).fill(0));
  const rhs: number[] = normCons.map((c) => c.rhs);
  const basicVarIdx: number[] = Array(m).fill(-1);

  for (let r = 0; r < m; r++) {
    for (let j = 0; j < numVars; j++) {
      A[r][j] = normCons[r].coeffs[j];
    }
  }

  for (const spec of extraSpecs) {
    const col = varNames.indexOf(spec.name);
    if (spec.kind === 'slack') {
      A[spec.rowIdx][col] = 1;
      basicVarIdx[spec.rowIdx] = col;
    } else if (spec.kind === 'surplus') {
      A[spec.rowIdx][col] = -1;
    } else {
      A[spec.rowIdx][col] = 1;
      basicVarIdx[spec.rowIdx] = col;
    }
  }

  // Objective coefficients for Max Z' (where Z' = Z if max, Z' = -Z if min)
  const sign = sense === 'max' ? 1 : -1;
  const cObj = Array(totalVars).fill(0);
  for (let j = 0; j < numVars; j++) {
    cObj[j] = sign * (Number.isFinite(objectiveCoeffs[j]) ? objectiveCoeffs[j] : 0);
  }
  const artificialIndices = new Set<number>();
  varNames.forEach((name, idx) => {
    if (name.startsWith('A')) {
      cObj[idx] = -BIG_M;
      artificialIndices.add(idx);
    }
  });

  // Objective row represents: Z' - sum(c_j x_j) = 0 -> reduced costs r_j = -c_j initially
  const zRow = cObj.map((c) => -c);
  let zRhs = 0;

  // Eliminate basic artificial variables from zRow (Big-M initialization)
  for (let r = 0; r < m; r++) {
    const bCol = basicVarIdx[r];
    const coeffInZ = zRow[bCol];
    if (Math.abs(coeffInZ) > 1e-9) {
      for (let j = 0; j < totalVars; j++) {
        zRow[j] -= coeffInZ * A[r][j];
      }
      zRhs -= coeffInZ * rhs[r];
    }
  }

  const steps: SolverStep[] = [
    {
      title: 'Convert to Standard Simplex Form',
      detail: `${sense === 'max' ? 'Maximize' : 'Minimize (convert to Max −Z)'} Z = ${Array.from({ length: numVars }, (_, i) => `${formatMathNumber(objectiveCoeffs[i] ?? 0, false)}x${i + 1}`).join(' + ')}. Added ${sCount} slack, ${eCount} surplus, and ${aCount} artificial variable(s).`,
      math: `Decision & Auxiliary Variables: [${varNames.join(', ')}]`,
    },
  ];

  const tableaus: SimplexTableauSnapshot[] = [];
  const MAX_ITER = 20;

  for (let iter = 0; iter < MAX_ITER; iter++) {
    // Find entering variable: most negative entry in zRow
    let pivotCol = -1;
    let minZ = -1e-7;
    for (let j = 0; j < totalVars; j++) {
      if (zRow[j] < minZ) {
        minZ = zRow[j];
        pivotCol = j;
      }
    }

    if (pivotCol === -1) {
      // Optimal tableau reached
      tableaus.push({
        iteration: iter,
        title: `Tableau ${iter} (Optimal Solution Reached)`,
        colHeaders: varNames,
        basicVars: basicVarIdx.map((idx) => varNames[idx]),
        rows: A.map((row) => [...row]),
        rhs: [...rhs],
        zRow: [...zRow],
        zRhs,
      });

      // Check infeasibility (any artificial variable > 0 in basis)
      for (let r = 0; r < m; r++) {
        if (artificialIndices.has(basicVarIdx[r]) && rhs[r] > 1e-5) {
          steps.push({
            title: 'Infeasibility Detected (Artificial Variable > 0)',
            detail: `Artificial variable ${varNames[basicVarIdx[r]]} = ${formatMathNumber(rhs[r], true)} > 0 at optimality, so no feasible solution exists.`,
          });
          return {
            ok: true,
            classification: 'Infeasible LPP (Big-M Simplex)',
            formula: 'Simplex Algorithm with Artificial Variables',
            steps,
            finalAnswer: 'Infeasible Solution (No common feasible region)',
            tableaus,
            status: 'infeasible',
            variableValues: [],
            optimalZ: 'Infeasible',
          };
        }
      }

      const finalVars: Array<{ name: string; value: string }> = [];
      for (let j = 0; j < numVars; j++) {
        const bRow = basicVarIdx.indexOf(j);
        const val = bRow >= 0 ? rhs[bRow] : 0;
        finalVars.push({
          name: `x${j + 1}`,
          value: formatMathNumber(Math.abs(val) < 1e-9 ? 0 : val, true),
        });
      }
      const trueZ = sign * zRhs;
      const optZStr = formatMathNumber(Math.abs(trueZ) < 1e-9 ? 0 : trueZ, true);

      steps.push({
        title: 'Optimality Condition Satisfied',
        detail: `All coefficients in the Z-row are ≥ 0. Read basic variable values directly from RHS.`,
        math: `${finalVars.map((v) => `${v.name} = ${v.value}`).join(',  ')}   |   ${sense === 'max' ? 'Max' : 'Min'} Z* = ${optZStr}`,
      });

      return {
        ok: true,
        classification: `Simplex Optimal (${sense === 'max' ? 'Maximization' : 'Minimization'})`,
        simplifiedForm: `${iter} pivot iteration(s)`,
        formula: 'Simplex Tableau Row Operations & Minimum Ratio Test',
        steps,
        finalAnswer: `${sense === 'max' ? 'Max' : 'Min'} Z* = ${optZStr} at (${finalVars.map((v) => `${v.name}=${v.value}`).join(', ')})`,
        tableaus,
        status: 'optimal',
        variableValues: finalVars,
        optimalZ: optZStr,
      };
    }

    // Minimum Ratio Test
    let pivotRow = -1;
    let bestRatio = Infinity;
    const ratios: string[] = [];
    for (let r = 0; r < m; r++) {
      const aVal = A[r][pivotCol];
      if (aVal > 1e-8) {
        const ratio = rhs[r] / aVal;
        ratios.push(formatMathNumber(ratio, true));
        if (ratio < bestRatio - 1e-9) {
          bestRatio = ratio;
          pivotRow = r;
        }
      } else {
        ratios.push('—');
      }
    }

    if (pivotRow === -1) {
      tableaus.push({
        iteration: iter,
        title: `Tableau ${iter} (Unbounded in ${varNames[pivotCol]})`,
        colHeaders: varNames,
        basicVars: basicVarIdx.map((idx) => varNames[idx]),
        rows: A.map((row) => [...row]),
        rhs: [...rhs],
        zRow: [...zRow],
        zRhs,
        pivotCol,
        enteringVar: varNames[pivotCol],
        ratios,
      });

      steps.push({
        title: 'Unbounded Solution Detected',
        detail: `Entering variable ${varNames[pivotCol]} has no positive entries in its column, so Z can grow indefinitely.`,
      });

      return {
        ok: true,
        classification: 'Unbounded LPP',
        formula: 'Minimum Ratio Test Fails (No Leaving Variable)',
        steps,
        finalAnswer: 'Unbounded Solution (No finite optimum)',
        tableaus,
        status: 'unbounded',
        variableValues: [],
        optimalZ: 'Unbounded',
      };
    }

    const entering = varNames[pivotCol];
    const leaving = varNames[basicVarIdx[pivotRow]];

    tableaus.push({
      iteration: iter,
      title: `Tableau ${iter} — Pivot on (${leaving} out, ${entering} in)`,
      colHeaders: varNames,
      basicVars: basicVarIdx.map((idx) => varNames[idx]),
      rows: A.map((row) => [...row]),
      rhs: [...rhs],
      zRow: [...zRow],
      zRhs,
      pivotRow,
      pivotCol,
      enteringVar: entering,
      leavingVar: leaving,
      ratios,
    });

    const pivotVal = A[pivotRow][pivotCol];
    steps.push({
      title: `Iteration ${iter + 1}: Enter ${entering}, Leave ${leaving}`,
      detail: `Most negative Z-row entry is ${formatMathNumber(zRow[pivotCol], true)} (${entering}). Min positive ratio = ${formatMathNumber(bestRatio, true)} at row ${pivotRow + 1} (${leaving}). Pivot element = ${formatMathNumber(pivotVal, true)}.`,
      math: `R${pivotRow + 1} ← R${pivotRow + 1} / ${formatMathNumber(pivotVal, true)}, then eliminate column ${entering}`,
    });

    // Pivot operation
    for (let j = 0; j < totalVars; j++) A[pivotRow][j] /= pivotVal;
    rhs[pivotRow] /= pivotVal;

    for (let r = 0; r < m; r++) {
      if (r === pivotRow) continue;
      const factor = A[r][pivotCol];
      if (Math.abs(factor) > 1e-11) {
        for (let j = 0; j < totalVars; j++) {
          A[r][j] -= factor * A[pivotRow][j];
        }
        rhs[r] -= factor * rhs[pivotRow];
      }
    }

    const zFactor = zRow[pivotCol];
    if (Math.abs(zFactor) > 1e-11) {
      for (let j = 0; j < totalVars; j++) {
        zRow[j] -= zFactor * A[pivotRow][j];
      }
      zRhs -= zFactor * rhs[pivotRow];
    }

    basicVarIdx[pivotRow] = pivotCol;
  }

  return fail('Simplex exceeded maximum iterations (possible cycling).');
}

export interface GradientStepRow {
  k: number;
  x: string;
  fx: string;
  grad: string;
  nextX: string;
}

export interface GradientDescentResult extends SolverOutcome {
  derivativeExpr: string;
  rows: GradientStepRow[];
  converged: boolean;
}

export function solveGradientDescent(params: {
  exprRaw: string;
  x0: number;
  alpha: number;
  iterations: number;
}): GradientDescentResult {
  const { exprRaw, x0, alpha, iterations } = params;
  const fail = (msg: string): GradientDescentResult => ({
    ok: false,
    error: msg,
    steps: [],
    finalAnswer: '',
    derivativeExpr: '',
    rows: [],
    converged: false,
  });

  if (!exprRaw.trim()) {
    return fail('Enter a differentiable single-variable function f(x), e.g. x^2 - 4x + 5.');
  }
  if (!Number.isFinite(x0) || !Number.isFinite(alpha) || alpha <= 0) {
    return fail('Initial x₀ must be finite and learning rate α must be > 0.');
  }
  const maxSteps = Math.max(1, Math.min(25, Math.floor(iterations)));

  try {
    // Normalize ln( -> log( for nerdamer, then format nicely
    const normalizedForNerdamer = exprRaw
      .trim()
      .replace(/\bln\s*\(/gi, 'log(')
      .replace(/−/g, '-');

    const derivCas = nerdamer(`diff(${normalizedForNerdamer}, x)`).toString();
    const derivDisplay = derivCas.replace(/\blog\s*\(/g, 'ln(');

    // Compile f(x) and f'(x) with mathjs (mathjs log(x) is natural log ln(x))
    const fCompiled = compile(normalizedForNerdamer);
    const gCompiled = compile(derivCas);

    const rows: GradientStepRow[] = [];
    let currX = x0;
    let diverged = false;
    let converged = false;

    for (let k = 0; k < maxSteps; k++) {
      const fxVal = Number(fCompiled.evaluate({ x: currX }));
      const gradVal = Number(gCompiled.evaluate({ x: currX }));
      if (!Number.isFinite(fxVal) || !Number.isFinite(gradVal)) {
        diverged = true;
        break;
      }
      const nextX = currX - alpha * gradVal;
      rows.push({
        k,
        x: formatMathNumber(currX, true),
        fx: formatMathNumber(fxVal, true),
        grad: formatMathNumber(gradVal, true),
        nextX: Number.isFinite(nextX) ? formatMathNumber(nextX, true) : 'Diverged',
      });

      if (!Number.isFinite(nextX) || Math.abs(nextX) > 1e12) {
        diverged = true;
        break;
      }
      if (Math.abs(gradVal) < 1e-8) {
        converged = true;
        currX = nextX;
        break;
      }
      currX = nextX;
    }

    if (rows.length === 0) {
      return fail('Could not evaluate f(x) or f′(x) at the starting point x₀.');
    }

    const finalFx = Number(fCompiled.evaluate({ x: currX }));
    const finalXStr = formatMathNumber(currX, true);
    const finalFxStr = Number.isFinite(finalFx) ? formatMathNumber(finalFx, true) : 'Undefined';

    const steps: SolverStep[] = [
      {
        title: 'Compute Symbolic Gradient f′(x)',
        detail: `Differentiate f(x) = ${exprRaw.trim()} with respect to x.`,
        math: `f′(x) = ${derivDisplay}`,
      },
      {
        title: 'Apply Gradient Descent Update Rule',
        detail: `Starting from x₀ = ${formatMathNumber(x0, true)} with step size α = ${formatMathNumber(alpha, true)}, repeat x_{k+1} = x_k − α · f′(x_k).`,
        math: `x₁ = ${rows[0].x} − (${formatMathNumber(alpha, true)})·(${rows[0].grad}) = ${rows[0].nextX}`,
      },
      {
        title: diverged ? 'Step Size Too Large (Divergence)' : 'Iterative Trajectory Summary',
        detail: diverged
          ? 'Values grew beyond numerical bounds — reduce learning rate α.'
          : converged
            ? `Gradient reached ≈ 0 at x* ≈ ${finalXStr}.`
            : `After ${rows.length} iteration(s), reached x_${rows.length} = ${finalXStr} with f(x) = ${finalFxStr}.`,
        math: diverged ? 'Try smaller α (e.g. 0.05 or 0.1)' : `x* ≈ ${finalXStr},  f(x*) ≈ ${finalFxStr}`,
      },
    ];

    return {
      ok: true,
      classification: diverged ? 'Gradient Descent (Diverged)' : 'Gradient Descent Optimization',
      simplifiedForm: `α = ${formatMathNumber(alpha, true)}, ${rows.length} step(s)`,
      formula: 'x_{k+1} = x_k − α · f′(x_k)',
      steps,
      finalAnswer: diverged
        ? 'Diverged — decrease learning rate α'
        : `x_${rows.length} = ${finalXStr}  (f = ${finalFxStr})`,
      derivativeExpr: derivDisplay,
      rows,
      converged,
    };
  } catch (err) {
    return fail(err instanceof Error ? err.message : 'Unable to run gradient descent.');
  }
}
