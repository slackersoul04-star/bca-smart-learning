import * as math from 'mathjs';
import {
  BCAM112_CONCEPT_EXPLAINERS,
  BCAM112_SYLLABUS_EXAM_BANK,
  type Bcam112ConceptExplainer,
  type BcamUnitId,
} from '../data/bcam112ExamBank';
import { solveCriticalPoints, solveLppCornerPoint, type LppConstraint } from '../lib/mathSolver/calculusLppSolver';
import {
  solveBinomialExpansion,
  solveCircularAndRepetitionPermutations,
  solvePermutationCombination,
  solveRecurrenceRelation,
} from '../lib/mathSolver/combinatoricsSolver';
import {
  parseGraphInputs,
  solveDijkstraShortestPath,
  solveGraphAdjacencyAndCycles,
  solveGraphDegrees,
  solveGraphTraversal,
  type TraversalTraceRow,
} from '../lib/mathSolver/graphVectorSolver';
import { solveLogicAndBoolean, solvePredicateLogic } from '../lib/mathSolver/logicSolver';
import { solveMatrixOperation, type MatrixOperation } from '../lib/mathSolver/matrixSolver';
import {
  solveGradientDescent,
  solveSimplexLpp,
  type GradientStepRow,
  type SimplexConstraintInput,
  type SimplexTableauSnapshot,
} from '../lib/mathSolver/optimizationSolver';
import {
  solveFunctionProperties,
  solveRelationProperties,
  solveSetOperations,
} from '../lib/mathSolver/setsRelationsSolver';
import {
  solveFormulaDefinedFunction,
  solveRuleDefinedRelation,
  solveSubspaceSetBuilder,
} from '../lib/mathSolver/subspaceProofSolver';
import { formatMathNumber, type SolverStep } from '../lib/mathSolver/types';
import {
  solveAdvancedVectors,
  solveVectorSpaceProperties,
} from '../lib/mathSolver/vectorSpaceSolver';
import { solveUniversalMath, type UniversalMathResult } from './universalMathSolver';

export interface ExamMathSolutionResult extends UniversalMathResult {
  unitId: BcamUnitId;
  subtopicLabel: string;
  extractedSummary: string;
  conceptExplainer: Bcam112ConceptExplainer;
  fallbackUnitTab?: Exclude<BcamUnitId, 'general'>;
  fallbackUnitLabel?: string;
  matchedSamplePrompt?: string;
  adjacencyTable?: {
    vertices: string[];
    matrix: number[][];
  };
  traversalTrace?: {
    mode: 'bfs' | 'dfs';
    order: string[];
    rows: TraversalTraceRow[];
  };
  simplexTableaus?: SimplexTableauSnapshot[];
  gradientRows?: GradientStepRow[];
  gradientVarName?: string;
}

function explainer(id: keyof typeof BCAM112_CONCEPT_EXPLAINERS): Bcam112ConceptExplainer {
  return BCAM112_CONCEPT_EXPLAINERS[id] ?? BCAM112_CONCEPT_EXPLAINERS.algebra_calculus_general;
}

function buildResult(
  base: UniversalMathResult,
  meta: {
    explainerId: keyof typeof BCAM112_CONCEPT_EXPLAINERS;
    extractedSummary: string;
    fallbackUnitTab?: Exclude<BcamUnitId, 'general'>;
    fallbackUnitLabel?: string;
    matchedSamplePrompt?: string;
    adjacencyTable?: ExamMathSolutionResult['adjacencyTable'];
    traversalTrace?: ExamMathSolutionResult['traversalTrace'];
    simplexTableaus?: SimplexTableauSnapshot[];
    gradientRows?: GradientStepRow[];
    gradientVarName?: string;
  }
): ExamMathSolutionResult {
  const exp = explainer(meta.explainerId);
  const unitTab =
    meta.fallbackUnitTab ??
    (exp.unitId !== 'general' ? exp.unitId : undefined);
  return {
    ...base,
    unitId: exp.unitId,
    subtopicLabel: exp.subtopicLabel,
    extractedSummary: meta.extractedSummary,
    conceptExplainer: exp,
    fallbackUnitTab: unitTab,
    fallbackUnitLabel: meta.fallbackUnitLabel ?? (unitTab ? exp.unitLabel : undefined),
    matchedSamplePrompt: meta.matchedSamplePrompt,
    adjacencyTable: meta.adjacencyTable,
    traversalTrace: meta.traversalTrace,
    simplexTableaus: meta.simplexTableaus,
    gradientRows: meta.gradientRows,
    gradientVarName: meta.gradientVarName,
  };
}

function preNormalizeText(raw: string): string {
  return raw
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/−/g, '-')
    .replace(/×/g, '*')
    .replace(/≤/g, '<=')
    .replace(/≥/g, '>=')
    .replace(/≠/g, '!=')
    .trim();
}

function stripExamFraming(raw: string): string {
  return raw
    .replace(
      /^(?:please\s+)?(?:(?:let|consider|suppose|given(?:\s+that)?)\s+(?:V\s*=\s*(?:R\^?[234]|ℝ[²³⁴])[^.?!;]*[.;]|(?:the\s+)?(?:standard\s+)?(?:vector\s+space|set|graph|matrix)\s+[^.?!;]*[.;])\s*)+/gi,
      ''
    )
    .replace(
      /^(?:determine\s+whether|show\s+that|prove\s+that|check\s+(?:whether|if)|verify\s+(?:that|whether)|find\s+(?:the\s+(?:value\s+of|roots\s+of|solution\s+(?:of|to))?\s*)?|evaluate\s+(?:the\s*)?|compute\s+(?:the\s*)?|calculate\s+(?:the\s*)?|solve\s+(?:the\s+(?:following\s+)?(?:equation|system|recurrence(?:\s+relation)?)?\s*)?)\s*/i,
      ''
    )
    .trim();
}

function detectIncompleteMatrix(text: string): string | null {
  const m = text.match(/\[\s*\[[^\]]+\]\s*,\s*\]/);
  if (m) {
    return `Matrix literal "${m[0]}" is incomplete (a row is missing after the comma). Complete the matrix rows—for example [[4, 1], [2, 3]]—or open Unit II to enter the matrix cells directly.`;
  }
  return null;
}

function extractMatrixLiterals(text: string): number[][][] {
  const matrices: number[][][] = [];

  const tryPush = (candidate: string) => {
    try {
      const evaluated = math.evaluate(candidate);
      const arr =
        evaluated && typeof evaluated === 'object' && 'toArray' in evaluated
          ? (evaluated as { toArray: () => unknown }).toArray()
          : evaluated;
      if (
        Array.isArray(arr) &&
        arr.length > 0 &&
        Array.isArray(arr[0]) &&
        arr.every(
          (row) =>
            Array.isArray(row) &&
            row.length === (arr[0] as unknown[]).length &&
            row.every((c) => typeof c === 'number' && Number.isFinite(c))
        )
      ) {
        matrices.push(arr as number[][]);
      }
    } catch {
      // ignore invalid
    }
  };

  // 1. Nested bracket matrices [[a, b], [c, d]] or [[a, b]; [c, d]]
  const nestedMatches = text.match(/\[\s*\[[^\]]+\](?:\s*[,;]\s*\[[^\]]+\])*\s*\]/g);
  if (nestedMatches) {
    for (const m of nestedMatches) {
      const normalized = m.replace(/\]\s*;\s*\[/g, '], [');
      tryPush(normalized);
    }
  }

  // 2. MATLAB / semicolon matrices [a, b; c, d] or [a b; c d]
  if (matrices.length === 0) {
    const semiMatches = text.match(/\[[^\[\]]+;[^\[\]]+\]/g);
    if (semiMatches) {
      for (const m of semiMatches) {
        const inner = m.slice(1, -1);
        const rows = inner.split(';').map((r) =>
          r
            .trim()
            .split(/[\s,]+/)
            .filter(Boolean)
            .join(', ')
        );
        if (rows.length >= 2) {
          tryPush(`[[${rows.join('], [')}]]`);
        }
      }
    }
  }

  return matrices;
}

function formatMatrixStr(M: number[][], frac = true): string {
  return `[[${M.map((r) => r.map((v) => formatMathNumber(v, frac)).join(', ')).join('], [')}]]`;
}

// ============================================================================
// UNIT VI — OPTIMIZATION (LPP, Graphical, Simplex, Gradient Descent, ML MSE)
// ============================================================================
function parseLinearCoeffs2D(expr: string): { c1: number; c2: number } | null {
  const clean = expr
    .replace(/\s+/g, '')
    .replace(/([+-]?)(\d*\.?\d*)x_?1/gi, '$1$2x')
    .replace(/([+-]?)(\d*\.?\d*)x_?2/gi, '$1$2y');
  let c1 = 0;
  let c2 = 0;
  const termRegex = /([+-]?\d*\.?\d*)([xy])/gi;
  let matched = false;
  let m: RegExpExecArray | null;
  while ((m = termRegex.exec(clean)) !== null) {
    matched = true;
    const rawNum = m[1];
    const v = m[2].toLowerCase();
    const num =
      rawNum === '' || rawNum === '+'
        ? 1
        : rawNum === '-'
          ? -1
          : Number(rawNum);
    if (!Number.isFinite(num)) return null;
    if (v === 'x') c1 += num;
    else c2 += num;
  }
  return matched ? { c1, c2 } : null;
}

function parseLinearCoeffsND(expr: string, numVars: 2 | 3): number[] | null {
  const clean = expr.replace(/\s+/g, '');
  const out = Array(numVars).fill(0);
  let matched = false;

  // Check x1, x2, x3 notation first
  if (/x_?[123]/i.test(clean)) {
    const termRegex = /([+-]?\d*\.?\d*)\*?x_?([123])/gi;
    let m: RegExpExecArray | null;
    while ((m = termRegex.exec(clean)) !== null) {
      matched = true;
      const rawNum = m[1];
      const idx = Number(m[2]) - 1;
      if (idx >= numVars) continue;
      const num =
        rawNum === '' || rawNum === '+'
          ? 1
          : rawNum === '-'
            ? -1
            : Number(rawNum);
      if (!Number.isFinite(num)) return null;
      out[idx] += num;
    }
    return matched ? out : null;
  }

  // Fallback x, y, z notation
  const varMap: Record<string, number> = { x: 0, y: 1, z: 2 };
  const xyzRegex = /([+-]?\d*\.?\d*)\*?([xyz])/gi;
  let m: RegExpExecArray | null;
  while ((m = xyzRegex.exec(clean)) !== null) {
    matched = true;
    const rawNum = m[1];
    const idx = varMap[m[2].toLowerCase()];
    if (idx === undefined || idx >= numVars) continue;
    const num =
      rawNum === '' || rawNum === '+'
        ? 1
        : rawNum === '-'
          ? -1
          : Number(rawNum);
    if (!Number.isFinite(num)) return null;
    out[idx] += num;
  }
  return matched ? out : null;
}

function tryUnit6Optimization(text: string): ExamMathSolutionResult | null {
  const lower = text.toLowerCase();

  // 1. ML Dataset MSE Loss: (x=1, y=2), (x=2, y=4), ...
  if (
    (/\bmse\b|mean squared error|data\s*points|model\s+y_?hat/i.test(text) &&
      /\(\s*x\s*=\s*-?\d/i.test(text))
  ) {
    const pairMatches = Array.from(
      text.matchAll(/\(\s*x\s*=\s*(-?\d*\.?\d+)\s*,\s*y\s*=\s*(-?\d*\.?\d+)\s*\)/gi)
    );
    if (pairMatches.length >= 2) {
      const pts = pairMatches.map((m) => ({
        x: Number(m[1]),
        y: Number(m[2]),
      }));
      const n = pts.length;
      const sumX2 = pts.reduce((s, p) => s + p.x * p.x, 0);
      const sumXY = pts.reduce((s, p) => s + p.x * p.y, 0);
      const sumY2 = pts.reduce((s, p) => s + p.y * p.y, 0);

      const A = sumX2 / n;
      const B = (-2 * sumXY) / n;
      const C = sumY2 / n;

      const w0Match = text.match(/(?:w_?0|x_?0|starting at|initial)\s*=?\s*(-?\d*\.?\d+)/i);
      const alphaMatch = text.match(/(?:alpha|α|learning rate)\s*=?\s*(-?\d*\.?\d+)/i);
      const iterMatch = text.match(/(\d+)\s*(?:iterations?|steps?|epochs?)/i);

      const w0 = w0Match ? Number(w0Match[1]) : 0;
      const alpha = alphaMatch ? Number(alphaMatch[1]) : 0.1;
      const iterations = iterMatch ? Number(iterMatch[1]) : 3;

      const exprInX = `${A}*x^2 + (${B})*x + (${C})`;
      const gd = solveGradientDescent({ exprRaw: exprInX, x0: w0, alpha, iterations });

      if (gd.ok) {
        const jFormula = `${formatMathNumber(A, true)}w² ${B < 0 ? '−' : '+'} ${formatMathNumber(Math.abs(B), true)}w + ${formatMathNumber(C, true)}`;
        const dJFormula = `${formatMathNumber(2 * A, true)}w ${B < 0 ? '−' : '+'} ${formatMathNumber(Math.abs(B), true)}`;
        const customSteps: SolverStep[] = [
          {
            title: 'Formulate Mean Squared Error (MSE) Cost Function J(w)',
            detail: `Over n = ${n} training points ${pts.map((p) => `(${p.x}, ${p.y})`).join(', ')} with ŷ = w·x, J(w) = (1/${n}) Σ (yᵢ − w·xᵢ)².`,
            math: `J(w) = ${jFormula}`,
          },
          {
            title: 'Compute Weight Gradient dJ/dw',
            detail: 'Differentiate J(w) with respect to model weight w.',
            math: `dJ/dw = ${dJFormula}`,
          },
          ...gd.rows.map((r) => ({
            title: `Iteration k = ${r.k}: Weight Update w_${r.k + 1} = w_${r.k} − α·J′(w_${r.k})`,
            detail: `At w_${r.k} = ${r.x}, Loss J = ${r.fx}, Gradient = ${r.grad}.`,
            math: `w_${r.k + 1} = ${r.x} − (${formatMathNumber(alpha, true)})(${r.grad}) = ${r.nextX}`,
          })),
        ];

        const lastRow = gd.rows[gd.rows.length - 1];
        const optW = Math.abs(B) > 1e-12 || A > 0 ? -B / (2 * A) : 0;

        return buildResult(
          {
            ok: true,
            detectedCategory: 'Unit VI · ML Optimization',
            classification: 'ML MSE Loss Gradient Descent',
            simplifiedForm: `J(w) = ${jFormula}`,
            formula: 'J(w) = (1/n) Σ (yᵢ − w·xᵢ)²,   w_{k+1} = w_k − α·(dJ/dw)',
            given: [
              `Training data (${n} samples): ${pts.map((p) => `(x=${p.x}, y=${p.y})`).join(', ')}`,
              `Model: ŷ = w·x,  w₀ = ${w0},  α = ${alpha},  Iterations = ${iterations}`,
            ],
            steps: customSteps,
            conclusion: `∴ After ${iterations} step(s), w_${gd.rows.length} = ${lastRow.nextX} (converging toward exact analytical minimum w* = ${formatMathNumber(optW, true)}).`,
            finalAnswer: `w_${gd.rows.length} = ${lastRow.nextX} · Exact Minimum w* = ${formatMathNumber(optW, true)}`,
          },
          {
            explainerId: 'ml_loss',
            extractedSummary: `MSE on ${n} samples (ŷ = wx) · w₀=${w0}, α=${alpha}, ${iterations} steps`,
            gradientRows: gd.rows,
            gradientVarName: 'w',
          }
        );
      }
    }
  }

  // 2. Gradient Descent on f(x) or J(w)
  if (
    /gradient\s*descent|learning\s*rate|cost\s*function|loss\s*(?:function|j\()/i.test(text) &&
    /[fwJ]\s*\(\s*[xw]\s*\)\s*=/i.test(text)
  ) {
    const fnMatch = text.match(
      /(?:[fJg]\s*\(\s*([xw])\s*\)\s*=)\s*([^.,\n]+?)(?=\s*(?:[.,]|\bstarting\b|\bwith\b|\bfor\b|\bat\b|\bfrom\b|\bwhere\b|\balpha\b|α|\blearning\b|$))/i
    );
    if (fnMatch) {
      const varName = fnMatch[1].toLowerCase();
      const rawExpr = fnMatch[2].trim();
      const exprForSolver = varName === 'w' ? rawExpr.replace(/\bw\b/g, 'x') : rawExpr;

      const x0Match = text.match(/(?:x_?0|w_?0|starting\s+(?:at|from))\s*=?\s*(-?\d*\.?\d+)/i);
      const alphaMatch = text.match(/(?:alpha|α|learning\s*rate(?:\s*alpha)?)\s*=?\s*(-?\d*\.?\d+)/i);
      const iterMatch = text.match(/(\d+)\s*(?:iterations?|steps?|epochs?)/i);

      const x0 = x0Match ? Number(x0Match[1]) : 0;
      const alpha = alphaMatch ? Number(alphaMatch[1]) : 0.1;
      const iterations = iterMatch ? Number(iterMatch[1]) : 4;

      const gd = solveGradientDescent({
        exprRaw: exprForSolver,
        x0,
        alpha,
        iterations,
      });

      if (gd.ok) {
        const isMl = /machine learning|cost|loss|mse|j\s*\(/i.test(text);
        const renameVar = (s: string) =>
          varName === 'w' ? s.replace(/\bx\b/g, 'w').replace(/f\(/g, 'J(').replace(/f′\(/g, 'J′(') : s;

        const steps = gd.steps.map((st) => ({
          ...st,
          title: renameVar(st.title),
          detail: renameVar(st.detail),
          math: st.math ? renameVar(st.math) : undefined,
        }));

        // Add explicit per-iteration step details so clean paper sheet shows every step
        gd.rows.forEach((row) => {
          steps.push({
            title: `Iteration k = ${row.k}`,
            detail: `${varName}_${row.k} = ${row.x},  ${varName === 'w' ? 'J' : 'f'}(${row.x}) = ${row.fx},  grad = ${row.grad}`,
            math: `${varName}_${row.k + 1} = ${row.x} − (${formatMathNumber(alpha, true)})·(${row.grad}) = ${row.nextX}`,
          });
        });

        return buildResult(
          {
            ...gd,
            detectedCategory: isMl ? 'Unit VI · ML Cost Minimization' : 'Unit VI · Gradient Descent',
            formula: renameVar(gd.formula ?? ''),
            finalAnswer: renameVar(gd.finalAnswer),
            given: [
              `Objective ${varName === 'w' ? 'J(w)' : 'f(x)'} = ${rawExpr}`,
              `Start ${varName}₀ = ${x0},  Learning rate α = ${alpha},  Steps = ${iterations}`,
            ],
            steps,
          },
          {
            explainerId: isMl ? 'ml_loss' : 'gradient_descent',
            extractedSummary: `${varName === 'w' ? 'J(w)' : 'f(x)'} = ${rawExpr} · ${varName}₀=${x0}, α=${alpha}`,
            gradientRows: gd.rows,
            gradientVarName: varName,
          }
        );
      }
    }
  }

  // 3. Critical points / local extrema
  if (
    /critical\s*point|local\s*(?:extrema|min|max)|stationary\s*point|second\s*derivative\s*test/i.test(
      text
    ) &&
    /f\s*\(\s*x\s*\)\s*=/.test(text)
  ) {
    const fnMatch = text.match(/f\s*\(\s*x\s*\)\s*=\s*([^\n.?]+)/i);
    if (fnMatch) {
      const res = solveCriticalPoints(fnMatch[1].trim());
      if (res.ok) {
        return buildResult(
          {
            ...res,
            detectedCategory: 'Unit VI · Optimization / Calculus',
            classification: 'Critical Points & Second Derivative Test',
            given: [`Given function: f(x) = ${fnMatch[1].trim()}`],
          },
          {
            explainerId: 'gradient_descent',
            extractedSummary: `Critical Points of f(x) = ${fnMatch[1].trim()}`,
          }
        );
      }
    }
  }

  // 4. Linear Programming (LPP: Graphical / Simplex / Formulation)
  if (
    /\b(maximize|minimize|max|min)\b/i.test(text) &&
    (/(?:<=|>=)/i.test(text) || /subject\s*to|simplex|graphical|lpp/i.test(text))
  ) {
    const sense: 'max' | 'min' = /\bmin(?:imize)?\b/i.test(text) ? 'min' : 'max';
    const objMatch = text.match(
      /(?:maximize|minimize|max|min)\s*(?:profit\s*)?(?:Z\s*=)?\s*([^,\n]+?)(?=\s*(?:subject\s*to|s\.t\.|constraint|where|using|$))/i
    );

    const is3Var = /x_?3/i.test(text) || /\bz\b/i.test(objMatch?.[1] ?? '');
    const forceSimplex = /simplex/i.test(text) || is3Var || /x_?[123]/i.test(text);

    if (objMatch) {
      const objStr = objMatch[1].trim();
      // Grab constraints segment after "subject to" or after objective
      const afterObj = text.slice((objMatch.index ?? 0) + objMatch[0].length);
      const consRawChunks = afterObj
        .replace(/subject\s*to|s\.t\.|using\s+(?:the\s+)?(?:simplex|graphical).*$/gi, '')
        .replace(/using\s+(?:the\s+)?(?:simplex|graphical|corner[- ]point).*$/gi, '')
        .split(/[\n,;]+/)
        .map((c) => c.trim())
        .filter((c) => /(<=|>=|=)/.test(c));

      if (forceSimplex) {
        const numVars: 2 | 3 = is3Var ? 3 : 2;
        const objCoeffs = parseLinearCoeffsND(objStr, numVars);
        const parsedCons: SimplexConstraintInput[] = [];

        for (const chunk of consRawChunks) {
          // Skip non-negativity like x1 >= 0, x2 >= 0, x >= 0, y >= 0
          if (/^\s*(?:x_?[123]|[xyz])(?:\s*,\s*(?:x_?[123]|[xyz]))*\s*>=\s*0\s*$/i.test(chunk)) {
            continue;
          }
          const m = chunk.match(/^(.+?)\s*(<=|>=|=)\s*(-?\d*\.?\d+)\s*$/);
          if (!m) continue;
          const coeffs = parseLinearCoeffsND(m[1], numVars);
          const rhs = Number(m[3]);
          if (coeffs && Number.isFinite(rhs)) {
            parsedCons.push({
              coeffs,
              op: m[2] as '<=' | '>=' | '=',
              rhs,
            });
          }
        }

        if (objCoeffs && parsedCons.length > 0) {
          const simplex = solveSimplexLpp({
            sense,
            numVars,
            objectiveCoeffs: objCoeffs,
            constraints: parsedCons,
          });
          if (simplex.ok) {
            return buildResult(
              {
                ...simplex,
                detectedCategory: 'Unit VI · Simplex Method',
                given: [
                  `${sense === 'max' ? 'Maximize' : 'Minimize'} Z = ${objStr}`,
                  `Constraints (${parsedCons.length}): ${parsedCons
                    .map(
                      (c) =>
                        `${c.coeffs.map((v, i) => `${formatMathNumber(v, false)}x${i + 1}`).join(' + ')} ${c.op} ${c.rhs}`
                    )
                    .join(', ')}`,
                ],
              },
              {
                explainerId: 'lpp_simplex',
                extractedSummary: `${sense.toUpperCase()} Z (${numVars} vars, ${parsedCons.length} constraints) · Simplex Method`,
                simplexTableaus: simplex.tableaus,
              }
            );
          }
        }
      } else {
        // 2-variable Graphical Corner-Point LPP
        const obj2 = parseLinearCoeffs2D(objStr);
        const cons2: LppConstraint[] = [];
        for (const chunk of consRawChunks) {
          if (/^\s*[xy](?:\s*,\s*[xy])*\s*>=\s*0\s*$/i.test(chunk)) continue;
          const m = chunk.match(/^(.+?)\s*(<=|>=|=)\s*(-?\d*\.?\d+)\s*$/);
          if (!m) continue;
          const c2 = parseLinearCoeffs2D(m[1]);
          const rhs = Number(m[3]);
          if (c2 && Number.isFinite(rhs)) {
            cons2.push({
              a: c2.c1,
              b: c2.c2,
              op: m[2] as '<=' | '>=' | '=',
              rhs,
            });
          }
        }

        if (obj2 && cons2.length > 0) {
          const lpp = solveLppCornerPoint({
            sense,
            c1: obj2.c1,
            c2: obj2.c2,
            constraints: cons2,
            nonNegative: true,
          });
          if (lpp.ok) {
            return buildResult(
              {
                ...lpp,
                detectedCategory: 'Unit VI · Graphical LPP',
                classification: `${sense === 'max' ? 'Maximization' : 'Minimization'} LPP (Graphical Corner-Point Method)`,
                given: [
                  `${sense === 'max' ? 'Maximize' : 'Minimize'} Z = ${obj2.c1}x + ${obj2.c2}y`,
                  `Subject to: ${cons2
                    .map((c) => `${c.a}x + ${c.b}y ${c.op} ${c.rhs}`)
                    .join(', ')}, x ≥ 0, y ≥ 0`,
                ],
              },
              {
                explainerId: 'lpp_graphical',
                extractedSummary: `${sense.toUpperCase()} Z = ${obj2.c1}x + ${obj2.c2}y · ${cons2.length} constraints`,
              }
            );
          }
        }
      }
    }
  }

  // Suppress unused warning for lower
  void lower;
  return null;
}

// ============================================================================
// UNIT I — PREDICATES, RELATIONS, FUNCTIONS, SETS, LOGIC & BOOLEAN
// ============================================================================
function tryUnit1Discrete(text: string): ExamMathSolutionResult | null {
  // 1. Predicate Logic (∀ / ∃)
  if (
    /[∀∃]|\b(forall|for all|there exists|predicate)\b/i.test(text) &&
    /\{[^}]+\}/.test(text)
  ) {
    const domMatch = text.match(/\{([^}]+)\}/);
    const hasForAll = /∀|\b(forall|for all|every)\b/i.test(text);
    const hasExists = /∃|\b(exists|there exists|some)\b/i.test(text);
    let quantifier: 'forall' | 'exists' | 'forall_exists' | 'exists_forall' = hasForAll
      ? 'forall'
      : 'exists';
    if (hasForAll && hasExists) {
      const idxAll = text.search(/∀|for\s*all/i);
      const idxEx = text.search(/∃|exists/i);
      quantifier = idxAll < idxEx ? 'forall_exists' : 'exists_forall';
    }

    if (domMatch) {
      const afterDom = text.slice((domMatch.index ?? 0) + domMatch[0].length);
      const predRaw = afterDom
        .replace(/^[\s,:]+/, '')
        .replace(/\b(?:is\s+true(?:\s+or\s+false)?|is\s+false|holds?)\b[.?!]*$/i, '')
        .replace(/[.?!]+$/, '')
        .trim();

      if (predRaw) {
        const res = solvePredicateLogic({
          quantifier,
          rawDomain: domMatch[1],
          predicate: predRaw,
        });
        if (res.ok) {
          return buildResult(
            {
              ...res,
              detectedCategory: 'Unit I · Predicate Logic',
              given: [`Domain D = {${domMatch[1].trim()}}`, `Predicate P(x): ${predRaw}`],
            },
            {
              explainerId: 'predicate_logic',
              extractedSummary: `${quantifier === 'forall' ? '∀x' : '∃x'} ∈ {${domMatch[1].trim()}}, ${predRaw}`,
            }
          );
        }
      }
    }
  }

  // 2. Relations: R = {(1,1), (2,2), ...} (skip set-builder {(a,b) | rule} so 2b handles it)
  const isSetBuilderRelation =
    /\{\s*\(\s*[a-zA-Z]\s*,\s*[a-zA-Z]\s*\)\s*(?:\||:|such\s+that|where)/i.test(text);
  if (
    !isSetBuilderRelation &&
    /\brelation\b|\breflexive\b|\bsymmetric\b|\bantisymmetric\b|\btransitive\b|\bequivalence\b|\bpartial\s*order/i.test(
      text
    ) &&
    /\(\s*[^,()]+\s*,\s*[^,()]+\s*\)/.test(text)
  ) {
    // Extract ordered pairs (a, b)
    const pairMatches = Array.from(
      text.matchAll(/\(\s*([A-Za-z0-9_-]+)\s*,\s*([A-Za-z0-9_-]+)\s*\)/g)
    );
    const pairsRaw = pairMatches.map((m) => `(${m[1]}, ${m[2]})`).join(', ');
    // Base set S or A = {...} without ordered pairs inside
    const setMatches = Array.from(text.matchAll(/\{([^{}()]+)\}/g));
    let baseSetRaw = setMatches.map((m) => m[1]).join(', ');
    if (!baseSetRaw) {
      const inferred = Array.from(
        new Set(pairMatches.flatMap((m) => [m[1], m[2]]))
      );
      baseSetRaw = inferred.join(', ');
    }

    if (pairMatches.length > 0 && baseSetRaw) {
      const res = solveRelationProperties(baseSetRaw, pairsRaw);
      if (res.ok) {
        return buildResult(
          {
            ...res,
            detectedCategory: 'Unit I · Relations',
            given: [`Base Set S = {${baseSetRaw}}`, `Relation R = {${pairsRaw}}`],
          },
          {
            explainerId: 'relations',
            extractedSummary: `Relation R (${pairMatches.length} pairs) on S = {${baseSetRaw}}`,
          }
        );
      }
    }
  }

  // 2b. Rule-defined Relations without explicit ordered pairs (e.g. "R on A = {1, 2, 3} defined by a <= b")
  if (
    /\brelation\b|\breflexive\b|\bsymmetric\b|\bantisymmetric\b|\btransitive\b|\bequivalence\b|\bpartial\s*order/i.test(
      text
    ) &&
    /\{[^{}()]*\}/.test(text)
  ) {
    const ruleRel = solveRuleDefinedRelation(text);
    if (ruleRel && ruleRel.ok) {
      return buildResult(
        {
          ...ruleRel,
          detectedCategory: 'Unit I · Relations',
        },
        {
          explainerId: 'relations',
          extractedSummary: ruleRel.extractedSummary,
        }
      );
    }
  }

  // 3. Functions: f = {(1, a), (2, b), ...} with A = {...}, B = {...}
  if (
    (/\bfunction\b|\binjective\b|\bsurjective\b|\bbijective\b|\bone-to-one\b|\bonto\b/i.test(
      text
    ) &&
      /\(\s*[^,()]+\s*,\s*[^,()]+\s*\)/.test(text))
  ) {
    const pairMatches = Array.from(
      text.matchAll(/\(\s*([A-Za-z0-9_-]+)\s*,\s*([A-Za-z0-9_-]+)\s*\)/g)
    );
    const domMatch = text.match(/(?:domain\s*)?[AD]\s*=\s*\{([^{}()]+)\}/i);
    const codMatch = text.match(/(?:codomain\s*)?[BC]\s*=\s*\{([^{}()]+)\}/i);
    const allSimpleSets = Array.from(text.matchAll(/\{([^{}()]+)\}/g)).map((m) => m[1]);

    const domainRaw =
      domMatch?.[1] ??
      allSimpleSets[0] ??
      Array.from(new Set(pairMatches.map((m) => m[1]))).join(', ');
    const codomainRaw =
      codMatch?.[1] ??
      allSimpleSets[1] ??
      Array.from(new Set(pairMatches.map((m) => m[2]))).join(', ');
    const mapRaw = pairMatches.map((m) => `(${m[1]}, ${m[2]})`).join(', ');

    if (pairMatches.length > 0) {
      const res = solveFunctionProperties(domainRaw, codomainRaw, mapRaw);
      if (res.ok) {
        return buildResult(
          {
            ...res,
            detectedCategory: 'Unit I · Functions',
            given: [
              `Domain A = {${domainRaw}}`,
              `Codomain B = {${codomainRaw}}`,
              `Mapping f = {${mapRaw}}`,
            ],
          },
          {
            explainerId: 'functions',
            extractedSummary: `Function f: {${domainRaw}} → {${codomainRaw}}`,
          }
        );
      }
    }
  }

  // 3b. Formula-defined Functions: f(x) = 2x + 3 (over finite sets or R -> R)
  if (
    /\b(function|injective|surjective|bijective|one-to-one|onto)\b/i.test(text) &&
    /f\s*\(\s*[a-zA-Z]\s*\)\s*=/.test(text)
  ) {
    const fnRes = solveFormulaDefinedFunction(text);
    if (fnRes && fnRes.ok) {
      return buildResult(
        {
          ...fnRes,
          detectedCategory: 'Unit I · Functions',
        },
        {
          explainerId: 'functions',
          extractedSummary: fnRes.extractedSummary,
        }
      );
    }
  }

  // 4. Set Operations (A = {...}, B = {...} with natural language)
  if (
    (/\b(set|union|intersection|power\s*set|cartesian|symmetric\s*difference|difference)\b/i.test(
      text
    ) ||
      /[∪∩Δ]/.test(text)) &&
    /\{[^{}()]*\}/.test(text)
  ) {
    const simpleSets = Array.from(text.matchAll(/\{([^{}()]+)\}/g)).map((m) => m[1]);
    if (simpleSets.length >= 2) {
      const res = solveSetOperations(simpleSets[0], simpleSets[1]);
      if (res.ok) {
        return buildResult(
          {
            ...res,
            detectedCategory: 'Unit I · Sets',
            given: [`Set A = {${simpleSets[0]}}`, `Set B = {${simpleSets[1]}}`],
          },
          {
            explainerId: 'sets',
            extractedSummary: `A = {${simpleSets[0]}}, B = {${simpleSets[1]}}`,
          }
        );
      }
    } else if (simpleSets.length === 1 && /power\s*set/i.test(text)) {
      const res = solveSetOperations(simpleSets[0], '');
      if (res.ok) {
        const pSet = res.powerSetA ?? [];
        return buildResult(
          {
            ...res,
            detectedCategory: 'Unit I · Power Set',
            finalAnswer: `P(A) = {${pSet.join(', ')}} (|P(A)| = ${pSet.length})`,
          },
          {
            explainerId: 'sets',
            extractedSummary: `Power Set P(A) for A = {${simpleSets[0]}}`,
          }
        );
      }
    }
  }

  // 5. Propositional Logic & Boolean Simplification
  const hasLogicCue =
    /\b(truth\s*table|tautology|contradiction|contingency|boolean|minterm|sop|logic|proposition|equivalent)\b/i.test(
      text
    ) || /(->|<->|↔|→|∧|∨|¬|\bAND\b|\bOR\b|\bXOR\b|\bIMPLIES\b|\bIFF\b)/i.test(text);

  if (hasLogicCue) {
    let candidate = text;
    // Handle "A is logically equivalent to B" / "verify equivalence between A and B"
    const equivPhrase = text.match(
      /(?:verify|prove|show|check)?\s*(?:that|whether)?\s*(.+?)\s+(?:is\s+)?(?:logically\s+)?equivalent\s+to\s+(.+?)(?:\s+using\s+truth\s+table|\s+by\s+truth\s+table|[.?]|$)/i
    );
    if (equivPhrase?.[1] && equivPhrase?.[2]) {
      candidate = `(${equivPhrase[1].trim()}) <-> (${equivPhrase[2].trim()})`;
    } else {
      // Try extracting the actual formula from natural-language phrasing
      const phrasePatterns = [
        /(?:truth\s*table\s*(?:for|of)|whether|check\s*if|verify(?:\s+by\s+truth\s*table)?(?:\s+whether)?|classify(?:\s+the\s+proposition)?|simplify(?:\s+the)?(?:\s+boolean\s+expression)?)\s+(.+?)(?=\s+(?:is\s+a\s+tautology|and\s+(?:classify|build|generate)|$))/i,
        /(?:boolean\s+expression|proposition|formula)\s+(.+?)(?=\s+(?:and|is|$))/i,
      ];
      for (const pat of phrasePatterns) {
        const m = text.match(pat);
        if (m?.[1]?.trim()) {
          candidate = m[1].trim();
          break;
        }
      }
    }
    candidate = candidate
      .replace(/^(?:for|of|whether|if|that)\s+/i, '')
      .replace(/\s+(?:is\s+a\s+tautology.*|and\s+classify.*|and\s+build.*|and\s+generate.*)$/i, '')
      .replace(/[.?!]+$/, '')
      .trim();

    const isBooleanMode =
      /\bboolean\b|'|\bSOP\b/i.test(text) && !/(->|<->|→|↔|\bimplies\b|\biff\b)/i.test(candidate);
    const logic = solveLogicAndBoolean(candidate, {
      truthFormat: isBooleanMode ? '10' : 'TF',
    });

    if (logic.ok) {
      return buildResult(
        {
          ok: true,
          detectedCategory: isBooleanMode
            ? 'Unit I · Boolean Algebra'
            : 'Unit I · Propositional Logic',
          classification: logic.classification,
          simplifiedForm: logic.simplifiedSop,
          formula: logic.formula,
          given: [`Expression: ${candidate}`, `Variables: ${logic.variables.join(', ')}`],
          steps: logic.steps,
          finalAnswer: logic.finalAnswer,
          truthTable: {
            headers: logic.headers,
            rows: logic.rows,
          },
        },
        {
          explainerId: isBooleanMode ? 'boolean_gates' : 'propositional_logic',
          extractedSummary: `${isBooleanMode ? 'Boolean' : 'Proposition'}: ${candidate}`,
        }
      );
    }
  }

  return null;
}

// ============================================================================
// UNIT IV — GRAPH THEORY (Degrees, Handshaking, K_n, Bipartite, Matrix, BFS/DFS, Dijkstra)
// ============================================================================
function extractGraphFields(text: string): {
  verticesRaw: string;
  edgesRaw: string;
  directed: boolean;
  startVertex: string;
  targetVertex: string;
} {
  const vMatch = text.match(/\bV\s*=\s*\{([^}]+)\}/i);
  const verticesRaw = vMatch ? vMatch[1].replace(/,/g, ' ') : '';

  const directed = /->|directed|digraph|in-degree|out-degree/i.test(text);

  // Extract explicit edge tokens A-B, A->B, A-B:5 everywhere in text
  const edgeMatches = Array.from(
    text.matchAll(/\b([A-Za-z0-9_]+)\s*(->|--|-)\s*([A-Za-z0-9_]+)(?:\s*[:=]\s*(-?\d*\.?\d+))?\b/g)
  ).filter((m) => {
    // Exclude subtraction inside phrases or negative numbers unless clearly graph context
    const pair = `${m[1]}${m[2]}${m[3]}`;
    return !/^\d+-\d+$/.test(pair) || /edges|graph|V\s*=|E\s*=|->/i.test(text);
  });

  let edgesRaw = edgeMatches
    .map((m) => `${m[1]}${m[2] === '->' ? '->' : '-'}${m[3]}${m[4] ? `:${m[4]}` : ''}`)
    .join(', ');

  // Also support ordered-pair edge lists e.g. E = {(A, B), (B, C)} or (A, B, 5)
  if (!edgesRaw) {
    const pairEdges = Array.from(
      text.matchAll(/\(\s*([A-Za-z0-9_]+)\s*,\s*([A-Za-z0-9_]+)(?:\s*,\s*(-?\d*\.?\d+))?\s*\)/g)
    ).filter((m) => !(m[1] === 'V' && m[2] === 'E'));
    if (pairEdges.length > 0) {
      edgesRaw = pairEdges
        .map((m) => `${m[1]}${directed ? '->' : '-'}${m[2]}${m[3] ? `:${m[3]}` : ''}`)
        .join(', ');
    }
  }

  const startMatch = text.match(
    /(?:starting\s*(?:from|at)|from\s+vertex|from)\s+([A-Za-z0-9_]+)\b/i
  );
  const toMatch = text.match(/\bto\s+(?:vertex\s+)?([A-Za-z0-9_]+)\b/i);

  return {
    verticesRaw,
    edgesRaw,
    directed,
    startVertex: startMatch?.[1] ?? '',
    targetVertex: toMatch?.[1] ?? '',
  };
}

function tryUnit4Graph(text: string): ExamMathSolutionResult | null {
  // 1. Complete Graph K_n (e.g. K_6, K5)
  const knMatch = text.match(/\bcomplete\s+graph\s*K_?(\d+)\b|\bK_(\d+)\b/i);
  if (knMatch && /graph|edges|degree|handshaking/i.test(text)) {
    const n = Number(knMatch[1] ?? knMatch[2]);
    if (Number.isInteger(n) && n >= 1 && n <= 30) {
      const edgesCount = (n * (n - 1)) / 2;
      const degEach = n - 1;
      const sumDeg = n * degEach;
      const steps: SolverStep[] = [
        {
          title: `Identify Complete Graph K_${n}`,
          detail: `Every vertex among |V| = ${n} vertices connects to all other ${n - 1} vertices.`,
          math: `|V| = ${n},   deg(v) = n − 1 = ${degEach}`,
        },
        {
          title: 'Compute Edge Count |E|',
          detail: 'Use |E| = C(n, 2) = n(n − 1) / 2.',
          math: `|E| = ${n}(${n} − 1) / 2 = ${edgesCount}`,
        },
        {
          title: 'Verify Handshaking Theorem',
          detail: `Sum of all degrees equals n · (n − 1) = ${sumDeg}.`,
          math: `Σ deg(v) = ${n} × ${degEach} = ${sumDeg} = 2 × ${edgesCount} = 2|E|`,
        },
      ];

      let adjTable: ExamMathSolutionResult['adjacencyTable'];
      if (n <= 6) {
        const verts = Array.from({ length: n }, (_, i) => `v${i + 1}`);
        const mat = Array.from({ length: n }, (_, i) =>
          Array.from({ length: n }, (__, j) => (i === j ? 0 : 1))
        );
        adjTable = { vertices: verts, matrix: mat };
      }

      return buildResult(
        {
          ok: true,
          detectedCategory: 'Unit IV · Complete Graph',
          classification: `Complete Graph K_${n} (${n}-Regular)`,
          simplifiedForm: `|V| = ${n}, |E| = ${edgesCount}, deg = ${degEach}`,
          formula: '|E| = n(n − 1)/2,   deg(v) = n − 1,   Σ deg(v) = 2|E|',
          given: [`Complete simple undirected graph K_${n} with n = ${n} vertices`],
          steps,
          finalAnswer: `|E| = ${edgesCount} edges · Each vertex deg = ${degEach} · Σdeg = ${sumDeg} = 2|E|`,
        },
        {
          explainerId: 'graph_types',
          extractedSummary: `Complete Graph K_${n} (n = ${n})`,
          adjacencyTable: adjTable,
        }
      );
    }
  }

  const hasGraphWords =
    /\b(graph|digraph|vertex|vertices|edges|degree|in-degree|out-degree|handshaking|adjacency\s*matrix|bipartite|bfs|dfs|breadth-first|depth-first|dijkstra|shortest\s*path)\b/i.test(
      text
    );
  if (!hasGraphWords) return null;

  const { verticesRaw, edgesRaw, directed, startVertex, targetVertex } = extractGraphFields(text);
  if (!edgesRaw) return null;

  // 2. Bipartite Check (BFS 2-coloring)
  if (/\bbipartite\b|2-color/i.test(text)) {
    const parsed = parseGraphInputs(verticesRaw, edgesRaw);
    if (!parsed.error) {
      const { vertices, edges } = parsed;
      const adj = new Map<string, string[]>();
      for (const v of vertices) adj.set(v, []);
      for (const e of edges) {
        adj.get(e.u)!.push(e.v);
        if (e.u !== e.v) adj.get(e.v)!.push(e.u);
      }
      const color = new Map<string, 0 | 1>();
      let isBip = true;
      let conflict = '';

      for (const v of vertices) {
        if (color.has(v)) continue;
        color.set(v, 0);
        const q = [v];
        while (q.length > 0 && isBip) {
          const u = q.shift()!;
          const c = color.get(u)!;
          for (const w of adj.get(u) ?? []) {
            if (!color.has(w)) {
              color.set(w, c === 0 ? 1 : 0);
              q.push(w);
            } else if (color.get(w) === c) {
              isBip = false;
              conflict = `Edge (${u}, ${w}) connects two same-partition vertices`;
              break;
            }
          }
        }
      }

      const partU = vertices.filter((v) => color.get(v) === 0);
      const partW = vertices.filter((v) => color.get(v) === 1);

      return buildResult(
        {
          ok: true,
          detectedCategory: 'Unit IV · Bipartite Graph',
          classification: isBip ? 'Bipartite Graph (2-Colorable)' : 'Not Bipartite (Odd Cycle Present)',
          simplifiedForm: isBip ? `U = {${partU.join(', ')}}, W = {${partW.join(', ')}}` : 'Odd cycle detected',
          formula: 'Graph is Bipartite ⇔ 2-Colorable (No odd-length cycles)',
          given: [`V = {${vertices.join(', ')}}`, `Edges: ${edgesRaw}`],
          steps: [
            {
              title: 'Run BFS 2-Coloring Across Graph',
              detail: 'Assign alternating colors U (0) and W (1) starting from each component.',
              math: `U = {${partU.join(', ')}}   |   W = {${partW.join(', ')}}`,
            },
            {
              title: 'Check All Edges Cross Between U and W',
              detail: isBip
                ? 'Every edge connects a vertex in U to a vertex in W with zero conflicts.'
                : conflict,
              math: isBip ? 'Valid Bipartition Confirmed' : '2-Coloring Conflict Found',
            },
          ],
          finalAnswer: isBip
            ? `Yes, Bipartite · Partitions U = {${partU.join(', ')}} and W = {${partW.join(', ')}}`
            : `Not Bipartite (${conflict})`,
        },
        {
          explainerId: 'graph_types',
          extractedSummary: `Bipartite check on |V|=${vertices.length}, |E|=${edges.length}`,
        }
      );
    }
  }

  // 3. BFS / DFS Traversal
  if (/\b(bfs|breadth-first)\b/i.test(text) || /\b(dfs|depth-first)\b/i.test(text)) {
    const mode: 'bfs' | 'dfs' = /\b(dfs|depth-first)\b/i.test(text) ? 'dfs' : 'bfs';
    const res = solveGraphTraversal({
      rawVertices: verticesRaw,
      rawEdges: edgesRaw,
      directed,
      startVertex,
      mode,
    });
    if (res.ok) {
      return buildResult(
        {
          ...res,
          detectedCategory: `Unit IV · ${mode.toUpperCase()} Traversal`,
          given: [`Edges: ${edgesRaw}`, `Start vertex: ${startVertex || 'First vertex'}`],
        },
        {
          explainerId: 'graph_traversal',
          extractedSummary: `${mode.toUpperCase()} traversal (${directed ? 'Directed' : 'Undirected'})`,
          traversalTrace: {
            mode,
            order: res.order,
            rows: res.traceRows,
          },
        }
      );
    }
  }

  // 4. Shortest Path (Dijkstra)
  if (/shortest\s*path|dijkstra/i.test(text)) {
    const parsed = parseGraphInputs(verticesRaw, edgesRaw);
    if (!parsed.error && parsed.vertices.length >= 2) {
      const src = parsed.vertices.includes(startVertex) ? startVertex : parsed.vertices[0];
      const dst = parsed.vertices.includes(targetVertex)
        ? targetVertex
        : parsed.vertices[parsed.vertices.length - 1];
      const res = solveDijkstraShortestPath({
        rawVertices: verticesRaw,
        rawEdges: edgesRaw,
        source: src,
        target: dst,
        directed,
      });
      if (res.ok) {
        return buildResult(
          {
            ...res,
            detectedCategory: 'Unit IV · Shortest Path',
            classification: "Dijkstra's Shortest Path",
            given: [`Weighted Edges: ${edgesRaw}`, `Source = ${src}, Target = ${dst}`],
          },
          {
            explainerId: 'graph_traversal',
            extractedSummary: `Shortest path ${src} → ${dst} over ${parsed.edges.length} weighted edges`,
          }
        );
      }
    }
  }

  // 5. Adjacency Matrix & Cycle / Path Check
  if (/adjacency\s*matrix|\bcycle\b|\breachab|\bpath\s+from\b/i.test(text)) {
    const res = solveGraphAdjacencyAndCycles({
      rawVertices: verticesRaw,
      rawEdges: edgesRaw,
      directed,
      source: startVertex,
      target: targetVertex,
    });
    if (res.ok) {
      const isAdjFocus = /adjacency/i.test(text);
      return buildResult(
        {
          ...res,
          detectedCategory: isAdjFocus ? 'Unit IV · Adjacency Matrix' : 'Unit IV · Cycles & Paths',
          resultMatrix: res.adjacencyMatrix.map((row) => row.map(String)),
          finalAnswer: isAdjFocus
            ? `${res.vertices.length}×${res.vertices.length} Adjacency Matrix constructed (${res.hasCycle ? 'Cyclic' : 'Acyclic'})`
            : res.finalAnswer,
          given: [`V = {${res.vertices.join(', ')}}`, `Edges: ${edgesRaw}`],
        },
        {
          explainerId: isAdjFocus ? 'adjacency_matrix' : 'graph_degree',
          extractedSummary: `${directed ? 'Directed' : 'Undirected'} graph over V={${res.vertices.join(', ')}}`,
          adjacencyTable: {
            vertices: res.vertices,
            matrix: res.adjacencyMatrix,
          },
        }
      );
    }
  }

  // 6. General Graph Degrees & Handshaking Theorem
  const degRes = solveGraphDegrees(verticesRaw, edgesRaw, directed);
  if (degRes.ok) {
    return buildResult(
      {
        ...degRes,
        detectedCategory: 'Unit IV · Graph Degrees & Handshaking',
        classification: `${directed ? 'Directed' : 'Undirected'} Graph Analysis`,
        given: [`V = {${degRes.vertices.join(', ')}}`, `Edges (${degRes.edges.length}): ${edgesRaw}`],
      },
      {
        explainerId: 'graph_degree',
        extractedSummary: `|V|=${degRes.vertices.length}, |E|=${degRes.edges.length} (${directed ? 'Directed' : 'Undirected'})`,
      }
    );
  }

  return null;
}

// ============================================================================
// UNIT III — COMBINATORICS & RECURRENCE RELATIONS
// ============================================================================
function tryUnit3Combinatorics(text: string): ExamMathSolutionResult | null {
  // 1. Tower of Hanoi recurrence
  if (/tower\s+of\s+hanoi|T\s*\(\s*n\s*\)\s*=\s*2\s*\*?\s*T\s*\(\s*n\s*-\s*1\s*\)/i.test(text)) {
    const nMatch = text.match(/n\s*=\s*(\d+)/i) ?? text.match(/(\d+)\s*disks/i);
    const n = nMatch ? Math.max(1, Math.min(20, Number(nMatch[1]))) : 5;
    const moves = Math.pow(2, n) - 1;
    const seq = Array.from({ length: Math.min(n, 8) }, (_, i) => `T(${i + 1})=${Math.pow(2, i + 1) - 1}`);

    const steps: SolverStep[] = [
      {
        title: 'Write Tower of Hanoi Recurrence & Base Case',
        detail: 'To move n disks, move n−1 disks to auxiliary peg, move bottom disk (1 step), and move n−1 disks back.',
        math: 'T(n) = 2T(n − 1) + 1,   T(1) = 1',
      },
      {
        title: 'Unroll Recurrence / Solve Closed Form',
        detail: 'Iterative substitution gives geometric series 1 + 2 + 4 + … + 2^(n−1) = 2ⁿ − 1.',
        math: `T(n) = 2ⁿ − 1   |   Sequence: ${seq.join(', ')}`,
      },
      {
        title: `Evaluate for n = ${n} Disks`,
        detail: `Substitute n = ${n} into closed form T(n) = 2ⁿ − 1.`,
        math: `T(${n}) = 2^${n} − 1 = ${Math.pow(2, n)} − 1 = ${moves}`,
      },
    ];

    return buildResult(
      {
        ok: true,
        detectedCategory: 'Unit III · Recurrence Relations',
        classification: 'Tower of Hanoi Recurrence T(n) = 2ⁿ − 1',
        simplifiedForm: `T(n) = 2ⁿ − 1`,
        formula: 'T(n) = 2T(n − 1) + 1  ⇒  T(n) = 2ⁿ − 1',
        given: [`Recurrence: T(n) = 2T(n−1) + 1`, `Base condition: T(1) = 1`, `Disks n = ${n}`],
        steps,
        finalAnswer: `T(${n}) = ${moves} moves (Closed Form: T(n) = 2ⁿ − 1)`,
      },
      {
        explainerId: 'recurrence',
        extractedSummary: `Tower of Hanoi Recurrence for n = ${n} disks`,
      }
    );
  }

  // 2. Linear Recurrence Relations (Fibonacci or 1st/2nd order a_n = c1 a_{n-1} + c2 a_{n-2} or LHS = 0)
  if (
    /recurrence|fibonacci|a_?n\s*=|a\(n\)\s*=|a_?n\s*[+-]/i.test(text) &&
    /(a_?\{?n-?1\}?|a\(n-1\))/i.test(text)
  ) {
    const normalized = text.replace(/[{}]/g, '');
    let c1 = 0;
    let c2 = 0;
    let constantD = 0;

    const eqMatch = normalized.match(
      /a_?\(?n\)?\s*=\s*([^\n,.;]+?)(?=\s*(?:[,;.]|\bwith\b|\bfor\b|\bwhere\b|\bgiven\b|$))/i
    );
    if (eqMatch) {
      const rhs = eqMatch[1];
      const m1 = rhs.match(/([+-]?\s*\d*\.?\d*)\s*\*?\s*a_?\(?n-1\)?/i);
      if (m1) {
        const tok = m1[1].replace(/\s+/g, '');
        c1 = tok === '' || tok === '+' ? 1 : tok === '-' ? -1 : Number(tok);
      }
      const m2 = rhs.match(/([+-]?\s*\d*\.?\d*)\s*\*?\s*a_?\(?n-2\)?/i);
      if (m2) {
        const tok = m2[1].replace(/\s+/g, '');
        c2 = tok === '' || tok === '+' ? 1 : tok === '-' ? -1 : Number(tok);
      }

      const stripped = rhs
        .replace(/([+-]?\s*\d*\.?\d*)\s*\*?\s*a_?\(?n-[12]\)?/gi, '')
        .trim();
      if (/^[+-]?\s*\d+(\.\d+)?$/.test(stripped)) {
        constantD = Number(stripped.replace(/\s+/g, ''));
      }
    } else {
      // Support homogeneous LHS form: a_n - 5a_{n-1} + 6a_{n-2} = 0
      const lhsMatch = normalized.match(/a_?\(?n\)?\s*([^\n=]+)=\s*(-?\d*\.?\d+)/i);
      if (lhsMatch) {
        const lhsRest = lhsMatch[1];
        const m1 = lhsRest.match(/([+-]?\s*\d*\.?\d*)\s*\*?\s*a_?\(?n-1\)?/i);
        if (m1) {
          const tok = m1[1].replace(/\s+/g, '');
          const lhsC1 = tok === '' || tok === '+' ? 1 : tok === '-' ? -1 : Number(tok);
          c1 = -lhsC1;
        }
        const m2 = lhsRest.match(/([+-]?\s*\d*\.?\d*)\s*\*?\s*a_?\(?n-2\)?/i);
        if (m2) {
          const tok = m2[1].replace(/\s+/g, '');
          const lhsC2 = tok === '' || tok === '+' ? 1 : tok === '-' ? -1 : Number(tok);
          c2 = -lhsC2;
        }
        constantD = Number(lhsMatch[2]) || 0;
      }
    }

    const a0Match = normalized.match(/a_?\(?0\)?\s*=\s*(-?\d*\.?\d+)/i);
    const a1Match = normalized.match(/a_?\(?1\)?\s*=\s*(-?\d*\.?\d+)/i);
    const termsMatch = normalized.match(/(\d+)\s*terms/i);

    const a0 = a0Match ? Number(a0Match[1]) : 0;
    const a1 = a1Match
      ? Number(a1Match[1])
      : Math.abs(c2) < 1e-9
        ? c1 * a0 + constantD
        : 1;
    const numTerms = termsMatch ? Number(termsMatch[1]) : 8;

    const rec = solveRecurrenceRelation({ c1, c2, constantD, a0, a1, numTerms });
    if (rec.ok) {
      return buildResult(
        {
          ...rec,
          detectedCategory: 'Unit III · Recurrence Relations',
          classification: 'Linear Recurrence Relation',
          given: [
            `Recurrence: aₙ = ${c1}aₙ₋₁${c2 !== 0 ? ` + (${c2})aₙ₋₂` : ''}${constantD ? ` + ${constantD}` : ''}`,
            c2 !== 0
              ? `Initial Conditions: a₀ = ${a0}, a₁ = ${a1}`
              : `Initial Condition: a₀ = ${a0}`,
          ],
          finalAnswer: `${rec.closedForm} · Terms: ${rec.terms.map((t) => t.value).join(', ')}`,
        },
        {
          explainerId: 'recurrence',
          extractedSummary: `Recurrence aₙ = ${c1}aₙ₋₁${c2 !== 0 ? ` + ${c2}aₙ₋₂` : ''}${constantD ? ` + ${constantD}` : ''} (a₀=${a0}${c2 !== 0 ? `, a₁=${a1}` : ''})`,
        }
      );
    }
  }

  // 3. Binomial Theorem expansion: (ax + b)^n
  if (/binomial|expand/i.test(text)) {
    const binMatch = text.match(/\(\s*([^()+]+)\s*([+-])\s*([^()]+)\s*\)\s*\^\s*(\d+)/);
    if (binMatch) {
      const termA = binMatch[1].trim();
      const termB = binMatch[2] === '-' ? `-${binMatch[3].trim()}` : binMatch[3].trim();
      const n = Number(binMatch[4]);
      const res = solveBinomialExpansion(termA, termB, n);
      if (res.ok) {
        return buildResult(
          {
            ...res,
            detectedCategory: 'Unit III · Binomial Theorem',
            classification: `Binomial Expansion (${binMatch[0]})`,
            given: [`Expression: (${termA} + ${termB})^${n}`],
          },
          {
            explainerId: 'combinations',
            extractedSummary: `Binomial Expansion of (${termA} ${binMatch[2]} ${binMatch[3].trim()})^${n}`,
          }
        );
      }
    }
  }

  // 4. Word permutations with repetition (e.g. MISSISSIPPI)
  if (/permutation|arrange|letters/i.test(text) && /\bword\s+([A-Z]{3,})\b/i.test(text)) {
    const wordMatch = text.match(/\bword\s+([A-Z]{3,})\b/);
    if (wordMatch) {
      const word = wordMatch[1].toUpperCase();
      const freq = new Map<string, number>();
      for (const ch of word) freq.set(ch, (freq.get(ch) ?? 0) + 1);
      const repeated = Array.from(freq.entries()).filter(([, c]) => c > 1);
      const res = solveCircularAndRepetitionPermutations({
        mode: 'rep_multiset',
        n: word.length,
        repeatCountsRaw:
          repeated.length > 0 ? repeated.map(([, c]) => c).join(', ') : '1',
      });
      if (res.ok) {
        return buildResult(
          {
            ...res,
            detectedCategory: 'Unit III · Permutations with Repetition',
            given: [
              `Word: ${word} (total letters n = ${word.length})`,
              `Letter frequencies: ${Array.from(freq.entries())
                .map(([ch, c]) => `${ch}:${c}`)
                .join(', ')}`,
            ],
          },
          {
            explainerId: 'permutations',
            extractedSummary: `Distinct permutations of "${word}" (n = ${word.length})`,
          }
        );
      }
    }
  }

  // 5. Circular Permutations
  if (/circular|round\s*table|circle/i.test(text)) {
    const nMatch = text.match(/(\d+)\s*(?:people|persons|students|guests|items|beads)/i) ?? text.match(/n\s*=\s*(\d+)/i);
    if (nMatch) {
      const n = Number(nMatch[1]);
      const res = solveCircularAndRepetitionPermutations({ mode: 'circular', n });
      if (res.ok) {
        return buildResult(
          {
            ...res,
            detectedCategory: 'Unit III · Circular Permutations',
            given: [`Number of objects in circle: n = ${n}`],
          },
          {
            explainerId: 'permutations',
            extractedSummary: `Circular arrangements of n = ${n} objects`,
          }
        );
      }
    }
  }

  // 6. Counting Principles (Digits / PIN with vs without repetition)
  if (/counting\s*principle|pin\s*code|digits?.*repetition/i.test(text)) {
    const rMatch = text.match(/(\d+)-digit/i);
    const digitsMatch = text.match(/(\d+)\s*digits/i) ?? text.match(/\{([^}]+)\}/);
    let n = 0;
    if (digitsMatch) {
      n = digitsMatch[1].includes(',')
        ? digitsMatch[1].split(',').filter(Boolean).length
        : Number(digitsMatch[1]);
    }
    const r = rMatch ? Number(rMatch[1]) : 3;
    if (n >= r && r >= 1) {
      const withRep = Math.pow(n, r);
      const withoutRep = solvePermutationCombination('npr', n, r);
      return buildResult(
        {
          ok: true,
          detectedCategory: 'Unit III · Counting Principles',
          classification: 'Fundamental Counting Principle (Product Rule)',
          simplifiedForm: `With rep: ${n}^${r} · Without rep: ${n}P${r}`,
          formula: 'Product Rule: n₁ × n₂ × … × nᵣ',
          given: [`Available digits n = ${n}`, `Code length r = ${r}`],
          steps: [
            {
              title: 'Case 1: Repetition Allowed',
              detail: `Each of the ${r} positions has ${n} independent choices.`,
              math: `${Array(r).fill(n).join(' × ')} = ${n}^${r} = ${withRep}`,
            },
            {
              title: 'Case 2: Repetition NOT Allowed',
              detail: `Choices decrease by 1 at each slot: P(${n}, ${r}).`,
              math: `${Array.from({ length: r }, (_, i) => n - i).join(' × ')} = ${withoutRep.finalAnswer}`,
            },
          ],
          finalAnswer: `With repetition: ${withRep} · Without repetition: ${withoutRep.finalAnswer}`,
        },
        {
          explainerId: 'counting',
          extractedSummary: `${r}-slot codes from ${n} distinct digits (Product Rule)`,
        }
      );
    }
  }

  // 7. Mixed Committee Selection: "3 boys and 2 girls ... from 6 boys and 5 girls"
  const mixedMatch = text.match(
    /(\d+)\s+(\w+)\s+and\s+(\d+)\s+(\w+).+?from\s+(\d+)\s+\w+\s+and\s+(\d+)\s+\w+/i
  );
  if (mixedMatch) {
    const r1 = Number(mixedMatch[1]);
    const g1 = mixedMatch[2];
    const r2 = Number(mixedMatch[3]);
    const g2 = mixedMatch[4];
    const n1 = Number(mixedMatch[5]);
    const n2 = Number(mixedMatch[6]);
    const c1 = solvePermutationCombination('ncr', n1, r1);
    const c2 = solvePermutationCombination('ncr', n2, r2);
    if (c1.ok && c2.ok) {
      const val1 = c1.finalAnswer.split('=').pop()?.trim() ?? '0';
      const val2 = c2.finalAnswer.split('=').pop()?.trim() ?? '0';
      const total = BigInt(val1) * BigInt(val2);
      return buildResult(
        {
          ok: true,
          detectedCategory: 'Unit III · Combinations + Product Rule',
          classification: 'Compound Committee Selection C(n₁,r₁) × C(n₂,r₂)',
          simplifiedForm: `${n1}C${r1} × ${n2}C${r2}`,
          formula: 'Total Ways = C(n₁, r₁) × C(n₂, r₂)',
          given: [`Select ${r1} ${g1} from ${n1}`, `Select ${r2} ${g2} from ${n2}`],
          steps: [
            {
              title: `Select ${r1} ${g1} from ${n1}`,
              detail: `Apply C(${n1}, ${r1}) = ${n1}! / (${r1}!(${n1}−${r1})!).`,
              math: `C(${n1}, ${r1}) = ${c1.finalAnswer}`,
            },
            {
              title: `Select ${r2} ${g2} from ${n2}`,
              detail: `Apply C(${n2}, ${r2}) = ${n2}! / (${r2}!(${n2}−${r2})!).`,
              math: `C(${n2}, ${r2}) = ${c2.finalAnswer}`,
            },
            {
              title: 'Multiply Independent Selections (Product Rule)',
              detail: 'Multiply the two subgroup counts.',
              math: `${c1.finalAnswer} × ${c2.finalAnswer} = ${total.toString()}`,
            },
          ],
          finalAnswer: total.toString(),
        },
        {
          explainerId: 'combinations',
          extractedSummary: `C(${n1}, ${r1}) × C(${n2}, ${r2})`,
        }
      );
    }
  }

  // 8. Explicit P(n, r), C(n, r), nPr, nCr, or word problems selecting/arranging r from n
  const pcExplicit =
    text.match(/\b([PC])\s*\(\s*(\d+)\s*,\s*(\d+)\s*\)/i) ??
    text.match(/\b(\d+)\s*([PC])\s*(\d+)\b/i);
  if (pcExplicit) {
    const isFirstLetter = /^[PC]$/i.test(pcExplicit[1]);
    const isPerm = (isFirstLetter ? pcExplicit[1] : pcExplicit[2]).toUpperCase() === 'P';
    const n = Number(isFirstLetter ? pcExplicit[2] : pcExplicit[1]);
    const r = Number(pcExplicit[3]);
    const res = solvePermutationCombination(isPerm ? 'npr' : 'ncr', n, r);
    if (res.ok) {
      return buildResult(
        {
          ...res,
          detectedCategory: isPerm ? 'Unit III · Permutations' : 'Unit III · Combinations',
          classification: isPerm ? `Permutation P(${n}, ${r})` : `Combination C(${n}, ${r})`,
          given: [`Total items n = ${n}`, `Chosen items r = ${r}`],
        },
        {
          explainerId: isPerm ? 'permutations' : 'combinations',
          extractedSummary: `${isPerm ? 'P' : 'C'}(${n}, ${r})`,
        }
      );
    }
  }

  // Natural-language select/choose/arrange r out of n
  const wordPC = text.match(
    /\b(select|choose|pick|committee\s+of|team\s+of|arrange|permut\w*|order)\b[^.\n]*?\b(\d+)\b[^.\n]*?\b(?:from|out\s+of|among)\s+(?:a\s+(?:group|set|pool)\s+of\s+)?(\d+)\b/i
  );
  if (wordPC) {
    const isPerm = /\b(arrange|permut|order|row|line)\b/i.test(text);
    const r = Number(wordPC[2]);
    const n = Number(wordPC[3]);
    if (n >= r && r >= 0) {
      const res = solvePermutationCombination(isPerm ? 'npr' : 'ncr', n, r);
      if (res.ok) {
        return buildResult(
          {
            ...res,
            detectedCategory: isPerm ? 'Unit III · Permutations' : 'Unit III · Combinations',
            classification: isPerm ? `Permutation P(${n}, ${r})` : `Combination C(${n}, ${r})`,
            given: [`Total available n = ${n}`, `Items selected/arranged r = ${r}`],
          },
          {
            explainerId: isPerm ? 'permutations' : 'combinations',
            extractedSummary: `${isPerm ? 'P' : 'C'}(${n}, ${r})`,
          }
        );
      }
    }
  }

  return null;
}

// ============================================================================
// UNIT V — VECTORS & VECTOR SPACES
// ============================================================================
function parseVectorString(raw: string): number[] | null {
  const s = raw.trim();
  // Case 1: Tuple (1, 2, 3) or <1, 2, 3> or [1, 2, 3]
  if (/^[(\[<].*[)\]>]$/.test(s)) {
    const inner = s.slice(1, -1);
    const parts = inner.split(',').map((p) => {
      try {
        return Number(math.evaluate(p.trim()));
      } catch {
        return NaN;
      }
    });
    if (parts.length >= 2 && parts.length <= 3 && parts.every(Number.isFinite)) {
      return parts;
    }
  }

  // Case 2: i, j, k notation e.g. 2i + 3j - k
  if (/[ijk]/.test(s)) {
    const clean = s.replace(/î|î/g, 'i').replace(/ĵ|ĵ/g, 'j').replace(/k̂/g, 'k').replace(/\s+/g, '');
    const vec = [0, 0, 0];
    let found = false;
    const regex = /([+-]?\d*\.?\d*)([ijk])/g;
    let m: RegExpExecArray | null;
    while ((m = regex.exec(clean)) !== null) {
      found = true;
      const rawC = m[1];
      const coeff = rawC === '' || rawC === '+' ? 1 : rawC === '-' ? -1 : Number(rawC);
      if (!Number.isFinite(coeff)) return null;
      if (m[2] === 'i') vec[0] = coeff;
      else if (m[2] === 'j') vec[1] = coeff;
      else vec[2] = coeff;
    }
    return found ? vec : null;
  }

  return null;
}

function extractVectorsFromText(text: string): number[][] {
  const vectors: number[][] = [];
  // Match named or unnamed i,j,k expressions: e.g. a = 2i + 3j - k
  const ijkMatches = Array.from(
    text.matchAll(/(?:[a-zA-Z]\d*\s*=\s*)([+-]?\s*\d*\.?\d*\s*[ijk]̂?(?:\s*[+-]\s*\d*\.?\d*\s*[ijk]̂?)*)/g)
  );
  if (ijkMatches.length > 0) {
    for (const m of ijkMatches) {
      const v = parseVectorString(m[1]);
      if (v) vectors.push(v);
    }
  }

  if (vectors.length === 0) {
    // Match tuples (a, b) or (a, b, c) or [a, b, c]
    const tupleMatches = Array.from(
      text.matchAll(/(\(\s*-?\d+(?:\.\d+)?\s*(?:,\s*-?\d+(?:\.\d+)?\s*){1,2}\)|\[\s*-?\d+(?:\.\d+)?\s*(?:,\s*-?\d+(?:\.\d+)?\s*){1,2}\])/g)
    );
    for (const m of tupleMatches) {
      const v = parseVectorString(m[1]);
      if (v) vectors.push(v);
    }
  }
  return vectors;
}

function tryUnit5Vectors(text: string): ExamMathSolutionResult | null {
  // 0. Set-builder Subspace & Vector Space Axioms Proof: e.g. {(x, y, z) in R^3 | x + y + z = 4}
  const hasRelationOrFnCue =
    /\b(relation|reflexive|symmetric|antisymmetric|transitive|equivalence|partial\s*order|function|injective|surjective|bijective|one-to-one|onto)\b/i.test(
      text
    );
  if (
    !hasRelationOrFnCue &&
    /subspace|vector\s*space|\bR\^[234]\b|ℝ[²³⁴]/i.test(text) &&
    /\{[^{}]+\}/.test(text)
  ) {
    const subRes = solveSubspaceSetBuilder(text);
    if (subRes && subRes.ok) {
      return buildResult(
        {
          ...subRes,
          detectedCategory: 'Unit V · Subspace & Vector Space Proof',
        },
        {
          explainerId: 'vector_space_basis',
          extractedSummary: subRes.extractedSummary,
        }
      );
    }
  }

  if (/\[\s*\[|\bmatrix\b|\bdet(?:erminant)?\b|\beigen/i.test(text) && !/\bvector\b/i.test(text)) {
    return null;
  }

  const hasVectorCue =
    /\b(vector|vectors|dot\s*product|cross\s*product|orthogonal|perpendicular|projection|parallelepiped|coplanar|scalar\s*triple|vector\s*triple|linearly\s*indep|linearly\s*dep|basis|dimension|subspace|span|gram-schmidt|orthonormal|unit\s*vector|position\s*vector)\b/i.test(
      text
    ) || (/\b[a-zA-Z]\d*\s*=\s*[^=]*\b\d*[ijk]̂?(?:\s*[+-])/.test(text) && !/\bsin|complex/i.test(text));

  if (!hasVectorCue) return null;

  const vecs = extractVectorsFromText(text);
  if (vecs.length === 0) return null;

  const dim: 2 | 3 = vecs.some((v) => v.length === 3) ? 3 : 2;
  const padded = vecs.map((v) =>
    Array.from({ length: dim }, (_, i) => v[i] ?? 0)
  );

  // 1. Vector Space: Linear Independence, Span, Basis, Dimension, Gram-Schmidt
  if (
    /\b(linearly\s*indep|linearly\s*dep|basis|dimension|subspace|span|gram-schmidt|orthonormal)\b/i.test(
      text
    )
  ) {
    const vs = solveVectorSpaceProperties({ dim, vectors: padded });
    if (vs.ok) {
      return buildResult(
        {
          ...vs,
          detectedCategory: 'Unit V · Vector Space & Basis',
          given: padded.map((v, i) => `v_${i + 1} = (${v.join(', ')})`),
        },
        {
          explainerId: 'vector_space_basis',
          extractedSummary: `${padded.length} vectors in ℝ${dim === 2 ? '²' : '³'} · Basis/Rank/Gram-Schmidt`,
        }
      );
    }
  }

  // 2. Position Vector PQ from P(...) to Q(...)
  if (/position\s*vector/i.test(text) && padded.length >= 2) {
    const P = padded[0];
    const Q = padded[1];
    const PQ = P.map((p, i) => Q[i] - p);
    const mag = Math.hypot(...PQ);
    const unit = mag > 1e-9 ? PQ.map((v) => v / mag) : PQ;
    return buildResult(
      {
        ok: true,
        detectedCategory: 'Unit V · Position Vector',
        classification: 'Position Vector & Magnitude',
        simplifiedForm: `PQ = (${PQ.map((v) => formatMathNumber(v, true)).join(', ')})`,
        formula: 'PQ = Q − P = (x₂ − x₁, y₂ − y₁, z₂ − z₁),   ‖PQ‖ = √(Δx² + Δy² + Δz²)',
        given: [`Initial point P = (${P.join(', ')})`, `Terminal point Q = (${Q.join(', ')})`],
        steps: [
          {
            title: 'Subtract Initial Coordinates from Terminal Coordinates',
            detail: 'Compute displacement vector PQ = Q − P component-by-component.',
            math: `PQ = (${Q.map((q, i) => `${q} − (${P[i]})`).join(', ')}) = (${PQ.join(', ')})`,
          },
          {
            title: 'Compute Magnitude ‖PQ‖ & Unit Vector',
            detail: 'Apply 3D Euclidean distance formula and normalize by ‖PQ‖.',
            math: `‖PQ‖ = ${formatMathNumber(mag, false)}   |   Unit = (${unit.map((u) => formatMathNumber(u, true)).join(', ')})`,
          },
        ],
        finalAnswer: `PQ = (${PQ.join(', ')}) · ‖PQ‖ = ${formatMathNumber(mag, false)}`,
      },
      {
        explainerId: 'vector_types',
        extractedSummary: `Position vector from P(${P.join(', ')}) to Q(${Q.join(', ')})`,
      }
    );
  }

  // 3. Single vector classification / unit vector
  if (padded.length === 1) {
    const v = padded[0];
    const mag = Math.hypot(...v);
    const isZero = mag < 1e-9;
    const isUnit = Math.abs(mag - 1) < 1e-7;
    const typeLabel = isZero
      ? 'Zero (Null) Vector'
      : isUnit
        ? 'Unit Vector (‖v‖ = 1)'
        : `${dim}D Free / Position Vector`;
    const unitVec = !isZero ? v.map((c) => c / mag) : v;

    return buildResult(
      {
        ok: true,
        detectedCategory: 'Unit V · Vector Types & Unit Vector',
        classification: typeLabel,
        simplifiedForm: `‖v‖ = ${formatMathNumber(mag, false)}`,
        formula: '‖v‖ = √(v₁² + v₂² + v₃²),   v̂ = v / ‖v‖',
        given: [`Vector v = (${v.join(', ')})`],
        steps: [
          {
            title: 'Compute Magnitude ‖v‖ & Classify Type',
            detail: `Square and sum components: ${v.map((c) => `(${c})²`).join(' + ')} = ${formatMathNumber(mag * mag, false)}.`,
            math: `‖v‖ = ${formatMathNumber(mag, false)}  ⇒  ${typeLabel}`,
          },
          {
            title: 'Compute Unit Vector v̂ = v / ‖v‖',
            detail: isZero
              ? 'Zero vector has magnitude 0 and no defined unit vector.'
              : `Divide each component by ‖v‖ = ${formatMathNumber(mag, false)}.`,
            math: isZero
              ? 'Undefined for zero vector'
              : `v̂ = (${unitVec.map((u) => formatMathNumber(u, true)).join(', ')})`,
          },
        ],
        finalAnswer: isZero
          ? 'Zero Vector (‖v‖ = 0)'
          : `‖v‖ = ${formatMathNumber(mag, false)} · Type: ${typeLabel} · Unit Vector v̂ = (${unitVec.map((u) => formatMathNumber(u, true)).join(', ')})`,
      },
      {
        explainerId: 'vector_types',
        extractedSummary: `Single vector v = (${v.join(', ')}) in ℝ${dim === 2 ? '²' : '³'}`,
      }
    );
  }

  // 4. Two or Three Vectors: Dot, Cross, Angle, Projection, Triple Products
  const includeThird = padded.length >= 3;
  const adv = solveAdvancedVectors({
    dim: includeThird ? 3 : dim,
    a: padded[0],
    b: padded[1],
    c: padded[2],
    includeThird,
  });

  if (adv.ok) {
    return buildResult(
      {
        ...adv,
        detectedCategory: includeThird ? 'Unit V · Triple Products' : 'Unit V · Vector Products',
        given: padded.slice(0, 3).map((v, i) => `${['a', 'b', 'c'][i]} = (${v.join(', ')})`),
      },
      {
        explainerId: includeThird ? 'triple_products' : 'vector_products',
        extractedSummary: includeThird
          ? `3 vectors in ℝ³: a, b, c (Triple Products & Coplanarity)`
          : `2 vectors in ℝ${dim === 2 ? '²' : '³'}: Dot, Cross, Angle & Projection`,
      }
    );
  }

  return null;
}

// ============================================================================
// UNIT II — LINEAR ALGEBRA & MATRICES (Ops, Det, Inverse, Rank, Systems, Eigen)
// ============================================================================
function tryUnit2LinearAlgebra(text: string): ExamMathSolutionResult | null {
  const matrices = extractMatrixLiterals(text);

  // 1. Two matrices A and B
  if (matrices.length >= 2) {
    const A = matrices[0];
    const B = matrices[1];
    const isAdd = /\b(add|sum|addition)\b|\+\s*\[\[/i.test(text) || /\]\]\s*\+\s*\[\[/i.test(text);
    const isSub = /\b(subtract|difference)\b|\]\]\s*-\s*\[\[/i.test(text);

    if (isAdd || isSub) {
      if (A.length === B.length && A[0].length === B[0].length) {
        const sign = isSub ? -1 : 1;
        const C = A.map((row, r) => row.map((v, c) => v + sign * B[r][c]));
        return buildResult(
          {
            ok: true,
            detectedCategory: 'Unit II · Matrix Algebra',
            classification: isSub ? 'Matrix Subtraction (A − B)' : 'Matrix Addition (A + B)',
            formula: isSub ? '(A − B)ᵢⱼ = Aᵢⱼ − Bᵢⱼ' : '(A + B)ᵢⱼ = Aᵢⱼ + Bᵢⱼ',
            given: [`A = ${formatMatrixStr(A, false)}`, `B = ${formatMatrixStr(B, false)}`],
            steps: [
              {
                title: isSub ? 'Subtract Corresponding Entries' : 'Add Corresponding Entries',
                detail: `Combine matching positions (i, j) across both ${A.length}×${A[0].length} matrices.`,
                math: `${isSub ? 'A − B' : 'A + B'} = ${formatMatrixStr(C, false)}`,
              },
            ],
            finalAnswer: `${isSub ? 'A − B' : 'A + B'} = ${formatMatrixStr(C, false)}`,
            resultMatrix: C.map((r) => r.map((v) => formatMathNumber(v, false))),
          },
          {
            explainerId: 'matrix_ops',
            extractedSummary: `${A.length}×${A[0].length} Matrix ${isSub ? 'Subtraction' : 'Addition'}`,
          }
        );
      }
    }

    // Multiplication A * B
    if (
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
      if (res.ok) {
        return buildResult(
          {
            ...res,
            detectedCategory: 'Unit II · Matrix Multiplication',
            classification: `${A.length}×${A.length} Matrix Multiplication`,
            given: [`A = ${formatMatrixStr(A, false)}`, `B = ${formatMatrixStr(B, false)}`],
          },
          {
            explainerId: 'matrix_ops',
            extractedSummary: `${A.length}×${A.length} Matrix Product A × B`,
          }
        );
      }
    }
  }

  // 2. Single matrix with Unit II operation keywords
  if (matrices.length === 1) {
    const A = matrices[0];
    const rows = A.length;
    const cols = A[0].length;
    const isSquare2or3 = rows === cols && (rows === 2 || rows === 3);

    let op: MatrixOperation | null = null;
    let expId: keyof typeof BCAM112_CONCEPT_EXPLAINERS = 'matrix_ops';
    if (/\beigen/i.test(text)) {
      op = 'eigen';
      expId = 'eigen';
    } else if (/\brank\b|row\s*echelon|\bref\b/i.test(text)) {
      op = 'rank';
      expId = 'rank';
    } else if (/\binverse\b|\binv\b|adjoint|a\s*\^\s*-1/i.test(text)) {
      op = 'inverse';
      expId = 'inverse';
    } else if (/\btranspose\b|a\s*\^\s*t\b/i.test(text)) {
      op = 'transpose';
      expId = 'matrix_ops';
    } else if (/\bdet(?:erminant)?\b|\bsingular\b/i.test(text)) {
      op = 'determinant';
      expId = 'determinant';
    }

    if (op && isSquare2or3) {
      const res = solveMatrixOperation({
        operation: op,
        size: rows as 2 | 3,
        matrixA: A,
      });
      if (res.ok) {
        return buildResult(
          {
            ...res,
            detectedCategory: 'Unit II · Linear Algebra',
            classification: `${rows}×${cols} Matrix ${op.charAt(0).toUpperCase() + op.slice(1)}`,
            given: [`Matrix A = ${formatMatrixStr(A, false)}`],
          },
          {
            explainerId: expId,
            extractedSummary: `${rows}×${cols} Matrix ${op}`,
          }
        );
      }
    }
  }

  // 3. Linear Systems with Gaussian Elimination or Cramer's Rule
  if (
    (/gaussian|cramer|system\s+of\s+linear\s+equations/i.test(text) ||
      (text.match(/=/g)?.length ?? 0) >= 2) &&
    !/[<>]=/.test(text)
  ) {
    const isCramer = /cramer/i.test(text);
    const stripped = text
      .replace(/^.*?:/, '')
      .replace(/using\s+(?:the\s+)?(?:gaussian\s+elimination|cramer'?s\s+rule)\.?$/i, '')
      .replace(/^.*?\b(?:solve(?:\s+(?:the\s+)?system(?:\s+of\s+(?:linear\s+)?equations)?)?|find\s+[^,]*?\bif)\b\s*/i, '');

    const eqChunks = stripped
      .split(/[\n,;]+|\band\b/i)
      .map((s) => s.replace(/^(?:where|given|if)\s+/i, '').trim())
      .filter((s) => s.includes('='));

    if (eqChunks.length === 2 || eqChunks.length === 3) {
      const n = eqChunks.length as 2 | 3;
      const hasZ = n === 3 || eqChunks.some((e) => /\bz\b/i.test(e));
      const A: number[][] = [];
      const b: number[] = [];
      let valid = true;

      for (const eq of eqChunks) {
        const [lhs, rhs] = eq.split('=');
        const coeffs = parseLinearCoeffsND(lhs, hasZ ? 3 : 2);
        const rhsVal = Number(rhs?.trim());
        if (!coeffs || !Number.isFinite(rhsVal)) {
          valid = false;
          break;
        }
        A.push(coeffs.slice(0, n));
        b.push(rhsVal);
      }

      if (valid && A.length === n) {
        const res = solveMatrixOperation({
          operation: isCramer ? 'cramers_rule' : 'linear_system',
          size: n,
          matrixA: A,
          vectorB: b,
        });
        if (res.ok) {
          return buildResult(
            {
              ...res,
              detectedCategory: isCramer ? "Unit II · Cramer's Rule" : 'Unit II · Gaussian Elimination',
              classification: isCramer
                ? `${n}×${n} Linear System (Cramer's Rule)`
                : `${n}×${n} Linear System (Gaussian Elimination)`,
              given: eqChunks.map((eq, i) => `Eq (${i + 1}): ${eq}`),
            },
            {
              explainerId: 'linear_system',
              extractedSummary: `${n}×${n} linear system via ${isCramer ? "Cramer's Rule" : 'Gaussian Elimination'}`,
            }
          );
        }
      }
    }
  }

  return null;
}

// ============================================================================
// GENERAL / FALLBACK UNIVERSAL ENGINE CLEANER
// ============================================================================
function mapUniversalExplainerId(res: UniversalMathResult): keyof typeof BCAM112_CONCEPT_EXPLAINERS {
  const cat = `${res.detectedCategory} ${res.classification ?? ''}`.toLowerCase();
  if (/logic|tautology|contradiction|contingency/.test(cat)) return 'propositional_logic';
  if (/boolean/.test(cat)) return 'boolean_gates';
  if (/set/.test(cat)) return 'sets';
  if (/determinant/.test(cat)) return 'determinant';
  if (/inverse/.test(cat)) return 'inverse';
  if (/rank/.test(cat)) return 'rank';
  if (/eigen/.test(cat)) return 'eigen';
  if (/cramer|system/.test(cat)) return 'linear_system';
  if (/matrix/.test(cat)) return 'matrix_ops';
  if (/permutation|factorial/.test(cat)) return 'permutations';
  if (/combination/.test(cat)) return 'combinations';
  if (/vector/.test(cat)) return 'vector_products';
  return 'algebra_calculus_general';
}

function cleanProseForUniversalFallback(text: string): string {
  let s = text.trim();
  // Convert "Find the derivative of X" / "Differentiate X"
  let m = s.match(/(?:derivative\s+of|differentiate)\s+(.+?)(?:\s+with\s+respect\s+to\s+([a-zA-Z]))?$/i);
  if (m) return `diff(${m[1].trim()}, ${m[2] ?? 'x'})`;

  // Convert "Integrate X from a to b"
  m = s.match(/integrate\s+(.+?)\s+from\s+([^\s]+)\s+to\s+([^\s.]+)/i);
  if (m) return `int(${m[1].trim()}, x, ${m[2]}, ${m[3]})`;

  m = s.match(/(?:integral\s+of|integrate)\s+(.+)/i);
  if (m) return `int(${m[1].replace(/\.$/, '').trim()}, x)`;

  // Convert "Limit of X as x approaches a"
  m = s.match(/limit\s+of\s+(.+?)\s+as\s+([a-zA-Z])\s*(?:->|→|approaches)\s*([^\s.?]+)/i);
  if (m) return `limit(${m[1].trim()}, ${m[2]}, ${m[3]})`;

  // Convert "mean/std/median of 1, 2, 3"
  m = s.match(/\b(mean|average|median|mode|variance|std|standard deviation)\b.*?([-+]?\d+(?:\.\d+)?(?:\s*,\s*[-+]?\d+(?:\.\d+)?)+)/i);
  if (m) {
    const fn = /standard|std/i.test(m[1]) ? 'std' : m[1].toLowerCase() === 'average' ? 'mean' : m[1].toLowerCase();
    return `${fn}(${m[2]})`;
  }

  // Strip common leading imperatives: "Solve the equation", "Find", "Evaluate", "Simplify", "Factor"
  s = s
    .replace(/^(?:please\s+)?(?:solve(?:\s+the\s+equation)?|find(?:\s+the\s+roots\s+of)?|evaluate|compute|calculate)\s+/i, '')
    .replace(/^(?:factor)\s+(.+)$/i, 'factor($1)')
    .replace(/^(?:simplify)\s+(.+)$/i, 'simplify($1)')
    .replace(/^(?:expand)\s+(.+)$/i, 'expand($1)')
    .replace(/[.?!]+$/, '')
    .trim();

  return s;
}

const UNIT_LABELS_MAP: Record<Exclude<BcamUnitId, 'general'>, string> = {
  unit1: 'Unit I · Logic & Discrete',
  unit2: 'Unit II · Linear Algebra',
  unit3: 'Unit III · Combinatorics',
  unit4: 'Unit IV · Graph Theory',
  unit5: 'Unit V · Vector Space',
  unit6: 'Unit VI · Optimization',
};

function detectSmartFallbackUnit(raw: string): {
  explainerId: keyof typeof BCAM112_CONCEPT_EXPLAINERS;
  unitTab: Exclude<BcamUnitId, 'general'>;
  unitLabel: string;
  samplePrompt?: string;
} {
  const lower = raw.toLowerCase();

  const rules: Array<{
    pattern: RegExp;
    explainerId: keyof typeof BCAM112_CONCEPT_EXPLAINERS;
  }> = [
    { pattern: /subspace|vector\s*space|linearly\s*indep|basis|dimension|gram-schmidt|orthonormal|span\b/, explainerId: 'vector_space_basis' },
    { pattern: /triple\s*product|coplanar|parallelepiped/, explainerId: 'triple_products' },
    { pattern: /dot\s*product|cross\s*product|projection|orthogonal|unit\s*vector|position\s*vector|vector/, explainerId: 'vector_products' },
    { pattern: /simplex|tableau|slack|big-m/, explainerId: 'lpp_simplex' },
    { pattern: /mse|mean\s*squared|loss|cost\s*function|j\(w\)/, explainerId: 'ml_loss' },
    { pattern: /gradient\s*descent|learning\s*rate|alpha/, explainerId: 'gradient_descent' },
    { pattern: /lpp|maximize|minimize|graphical|corner\s*point|linear\s*program/, explainerId: 'lpp_graphical' },
    { pattern: /bfs|dfs|breadth|depth|dijkstra|shortest\s*path|traversal/, explainerId: 'graph_traversal' },
    { pattern: /adjacency\s*matrix/, explainerId: 'adjacency_matrix' },
    { pattern: /bipartite|complete\s*graph|k_\d+/, explainerId: 'graph_types' },
    { pattern: /graph|digraph|vertex|vertices|edge|degree|handshaking|cycle/, explainerId: 'graph_degree' },
    { pattern: /eigen|characteristic/, explainerId: 'eigen' },
    { pattern: /rank|row\s*echelon|ref\b/, explainerId: 'rank' },
    { pattern: /gaussian|cramer|system\s*of\s*linear|simultaneous/, explainerId: 'linear_system' },
    { pattern: /inverse|adjoint|adjugate/, explainerId: 'inverse' },
    { pattern: /determinant|det\(|singular/, explainerId: 'determinant' },
    { pattern: /matrix|matrices|transpose/, explainerId: 'matrix_ops' },
    { pattern: /recurrence|fibonacci|hanoi|a_n|t\(n\)/, explainerId: 'recurrence' },
    { pattern: /combination|binomial|committee|ncr|c\(/, explainerId: 'combinations' },
    { pattern: /permutation|arrange|circular|npr|p\(|factorial|counting|pin/, explainerId: 'permutations' },
    { pattern: /relation|reflexive|symmetric|antisymmetric|transitive|equivalence|partial\s*order/, explainerId: 'relations' },
    { pattern: /function|injective|surjective|bijective|one-to-one|onto/, explainerId: 'functions' },
    { pattern: /predicate|quantifier|forall|exists|∀|∃/, explainerId: 'predicate_logic' },
    { pattern: /boolean|minterm|sop|k-map|gate/, explainerId: 'boolean_gates' },
    { pattern: /set|union|intersection|power\s*set|cartesian|difference/, explainerId: 'sets' },
    { pattern: /logic|truth\s*table|tautology|contradiction|contingency|proposition/, explainerId: 'propositional_logic' },
  ];

  for (const r of rules) {
    if (r.pattern.test(lower)) {
      const exp = BCAM112_CONCEPT_EXPLAINERS[r.explainerId];
      const unitTab: Exclude<BcamUnitId, 'general'> =
        exp.unitId === 'general' ? 'unit1' : exp.unitId;
      const sample = BCAM112_SYLLABUS_EXAM_BANK.find((q) => q.unitId === unitTab)?.questionText;
      return {
        explainerId: r.explainerId,
        unitTab,
        unitLabel: UNIT_LABELS_MAP[unitTab],
        samplePrompt: sample,
      };
    }
  }

  return {
    explainerId: 'algebra_calculus_general',
    unitTab: 'unit2',
    unitLabel: UNIT_LABELS_MAP.unit2,
    samplePrompt: BCAM112_SYLLABUS_EXAM_BANK[0]?.questionText,
  };
}

/**
 * Main Entrypoint: 2-Stage Alphanumeric Exam Question Parser & Solver (100% Offline)
 * Stage 1: Deep Structural & Intent Extraction (scans entire input, strips framing)
 * Stage 2: 8-Priority Structural Routing (Subspace -> Graph -> Recurrence/Comb -> Matrices -> Vectors -> Relations/Functions/Sets/Logic -> Optimization -> Universal CAS)
 */
export function parseAndSolveExamMath(rawInput: string): ExamMathSolutionResult {
  const raw = rawInput.trim();
  if (!raw) {
    return buildResult(
      {
        ok: false,
        detectedCategory: 'General',
        error:
          'Paste or type any FWU BCAM 112 exam question — equations, matrices, subspaces, logic, sets, relations, combinatorics, recurrences, graphs, vectors, LPP, or gradient descent.',
        steps: [],
        finalAnswer: '',
      },
      {
        explainerId: 'algebra_calculus_general',
        extractedSummary: 'Awaiting exam problem input',
      }
    );
  }

  const normalized = preNormalizeText(raw);
  const framingStripped = stripExamFraming(normalized);

  // Stage 2 · Priority 1: Set-Builder & Subspace Proof ({ ... | ... } or subspace keyword)
  const hasRelationOrFnWord =
    /\b(relation|reflexive|symmetric|antisymmetric|transitive|equivalence|partial\s*order|function|injective|surjective|bijective|one-to-one|onto)\b/i.test(
      normalized
    );
  if (
    !hasRelationOrFnWord &&
    /subspace|vector\s*space|\bR\^[234]\b|ℝ[²³⁴]/i.test(normalized) &&
    /\{[^{}]+\}/.test(normalized)
  ) {
    const subProof = solveSubspaceSetBuilder(normalized);
    if (subProof && subProof.ok) {
      return buildResult(
        {
          ...subProof,
          detectedCategory: 'Unit V · Subspace & Vector Space Proof',
        },
        {
          explainerId: 'vector_space_basis',
          extractedSummary: subProof.extractedSummary,
        }
      );
    }
  }

  // Stage 2 · Priority 2: Graph Traversal & Properties (BFS, DFS, adjacency, degree, path, cycle)
  const unit4 = tryUnit4Graph(normalized);
  if (unit4) return unit4;

  // Stage 2 · Priority 3: Recurrence Relations & Combinatorics (a_n =, T(n) =, binomial, nPr, nCr)
  const unit3 = tryUnit3Combinatorics(normalized);
  if (unit3) return unit3;

  // Stage 2 · Priority 4: Matrices & Linear Systems (det, inverse, rank, gaussian, cramer, eigen)
  const unit2 = tryUnit2LinearAlgebra(normalized);
  if (unit2) return unit2;

  // Guard incomplete matrix literal like A = [[4, 1],] with clear Unit II guidance
  const incompleteMatrixMsg = detectIncompleteMatrix(normalized);
  if (incompleteMatrixMsg) {
    const matched = detectSmartFallbackUnit(normalized);
    return buildResult(
      {
        ok: false,
        detectedCategory: 'Unit II · Linear Algebra',
        steps: [],
        finalAnswer: '',
        error: incompleteMatrixMsg,
      },
      {
        explainerId: matched.explainerId,
        extractedSummary: 'Incomplete matrix literal detected',
        fallbackUnitTab: 'unit2',
        fallbackUnitLabel: UNIT_LABELS_MAP.unit2,
        matchedSamplePrompt: 'Find the eigenvalues and eigenvectors of matrix A = [[4, 1], [2, 3]].',
      }
    );
  }

  // Stage 2 · Priority 5: Vectors & Vector Spaces (dot, cross, triple product, LI, basis, Gram-Schmidt)
  const unit5 = tryUnit5Vectors(normalized);
  if (unit5) return unit5;

  // Stage 2 · Priority 6: Relations, Functions, Sets, Predicates & Propositional/Boolean Logic
  const unit1 = tryUnit1Discrete(normalized);
  if (unit1) return unit1;

  // Stage 2 · Priority 7: Optimization (Graphical LPP, Simplex, Gradient Descent, ML MSE, Critical Points)
  const unit6 = tryUnit6Optimization(normalized);
  if (unit6) return unit6;

  // Stage 2 · Priority 8: Calculus, Logic & Algebraic Equations via Universal CAS (Nerdamer + MathJS)
  const knownMathWords =
    /^(sin|cos|tan|csc|sec|cot|asin|acos|atan|sinh|cosh|tanh|log|ln|exp|sqrt|abs|diff|int|limit|factor|expand|simplify|mean|average|median|mode|variance|std|det|pi|inf|infinity)$/i;
  const proseWords = (s: string) =>
    (s.match(/\b[a-zA-Z]{2,}\b/g) ?? []).filter((w) => !knownMathWords.test(w));

  const trySafeUniversal = (candidate: string): UniversalMathResult | null => {
    const res = solveUniversalMath(candidate);
    if (!res.ok) return null;
    if (
      res.classification === 'Symbolic Algebraic Expression' &&
      proseWords(candidate).length >= 2
    ) {
      return null;
    }
    return res;
  };

  let fallback: UniversalMathResult | null = null;
  const hasUnparsedSyllabusWord =
    /\b(eigen\w*|matrix|matrices|rank|determinant|inverse|gaussian|cramer|subspace|vector\s*space|basis|dimension|relation|reflexive|symmetric|antisymmetric|transitive|equivalence|injective|surjective|bijective|tautology|boolean|recurrence|bipartite|dijkstra|bfs|dfs|adjacency|simplex|gradient\s*descent)\b/i.test(
      normalized
    );

  if (!hasUnparsedSyllabusWord) {
    const candidates = [
      framingStripped,
      normalized,
      cleanProseForUniversalFallback(framingStripped),
      cleanProseForUniversalFallback(normalized),
    ].filter((c, i, arr) => Boolean(c) && arr.indexOf(c) === i);

    for (const cand of candidates) {
      const attempt = trySafeUniversal(cand);
      if (attempt) {
        fallback = attempt;
        break;
      }
    }
  }

  if (fallback && fallback.ok) {
    const expId = mapUniversalExplainerId(fallback);
    return buildResult(fallback, {
      explainerId: expId,
      extractedSummary: `${fallback.detectedCategory} · ${fallback.classification ?? 'Evaluated'}`,
    });
  }

  // Smart Concept & Interactive Template Fallback (never a dead-end red error)
  const matched = detectSmartFallbackUnit(normalized);
  return buildResult(
    {
      ok: false,
      detectedCategory: matched.unitLabel,
      steps: [],
      finalAnswer: '',
      error:
        'This wording could not be auto-solved as a numeric expression. Review the matched BCAM 112 concept & formula sheet below or open the interactive unit template.',
    },
    {
      explainerId: matched.explainerId,
      extractedSummary: `Matched Syllabus Concept · ${matched.unitLabel}`,
      fallbackUnitTab: matched.unitTab,
      fallbackUnitLabel: matched.unitLabel,
      matchedSamplePrompt: matched.samplePrompt,
    }
  );
}
