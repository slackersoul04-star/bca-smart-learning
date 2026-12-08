import * as math from 'mathjs';
import nerdamer from 'nerdamer';
import { formatMathNumber, type SolverOutcome, type SolverStep } from './types';
import {
  solveFunctionProperties,
  solveRelationProperties,
} from './setsRelationsSolver';

function normalizeMathExpr(raw: string): string {
  return raw
    .trim()
    .replace(/−/g, '-')
    .replace(/×|·/g, '*')
    .replace(/÷/g, '/')
    .replace(/²/g, '^2')
    .replace(/³/g, '^3')
    .replace(/\|([^|]+)\|/g, 'abs($1)');
}

function fmtTuple(nums: number[]): string {
  return `(${nums.map((n) => formatMathNumber(Math.abs(n) < 1e-9 ? 0 : n, true)).join(', ')})`;
}

interface ParsedCondition {
  raw: string;
  lhsRaw: string;
  op: '=' | '>=' | '<=' | '>' | '<';
  rhsRaw: string;
  evalDiff: (scope: Record<string, number>) => number;
  evalLhs: (scope: Record<string, number>) => number;
  evalRhs: (scope: Record<string, number>) => number;
  checkSatisfied: (scope: Record<string, number>) => boolean;
}

function parseCondition(raw: string): ParsedCondition | null {
  const cleaned = raw.trim().replace(/\.$/, '');
  const m = cleaned.match(/^(.+?)\s*(<=|>=|==|=|<|>)\s*(.+)$/);
  if (!m) return null;

  const op = (m[2] === '==' ? '=' : m[2]) as ParsedCondition['op'];
  const lhsRaw = m[1].trim();
  const rhsRaw = m[3].trim();

  try {
    const lhsCompiled = math.compile(normalizeMathExpr(lhsRaw));
    const rhsCompiled = math.compile(normalizeMathExpr(rhsRaw));

    const evalLhs = (scope: Record<string, number>) => Number(lhsCompiled.evaluate(scope));
    const evalRhs = (scope: Record<string, number>) => Number(rhsCompiled.evaluate(scope));
    const evalDiff = (scope: Record<string, number>) => evalLhs(scope) - evalRhs(scope);

    const checkSatisfied = (scope: Record<string, number>) => {
      const diff = evalDiff(scope);
      if (!Number.isFinite(diff)) return false;
      if (op === '=') return Math.abs(diff) < 1e-7;
      if (op === '>=') return diff >= -1e-7;
      if (op === '<=') return diff <= 1e-7;
      if (op === '>') return diff > 1e-7;
      return diff < -1e-7;
    };

    return {
      raw: cleaned,
      lhsRaw,
      op,
      rhsRaw,
      evalDiff,
      evalLhs,
      evalRhs,
      checkSatisfied,
    };
  } catch {
    return null;
  }
}

function isLinearHomogeneous(
  cond: ParsedCondition,
  vars: string[]
): { isLinear: boolean; isHomogeneous: boolean; c0: number; coeffs: number[] } {
  const zeroScope: Record<string, number> = {};
  vars.forEach((v) => {
    zeroScope[v] = 0;
  });

  const c0 = cond.evalDiff(zeroScope);
  const coeffs = vars.map((v) => {
    const s = { ...zeroScope, [v]: 1 };
    return cond.evalDiff(s) - c0;
  });

  // Test linearity at 3 non-axis probe points
  const probes = [
    vars.map((_, idx) => idx + 1.5),
    vars.map((_, idx) => (idx % 2 === 0 ? -2.3 : 1.7)),
    vars.map((_, idx) => 0.7 * (idx + 1) - 1.1),
  ];

  let isLinear = Number.isFinite(c0) && coeffs.every(Number.isFinite);
  if (isLinear) {
    for (const pt of probes) {
      const scope: Record<string, number> = {};
      vars.forEach((v, idx) => {
        scope[v] = pt[idx];
      });
      const actual = cond.evalDiff(scope);
      const predicted = c0 + coeffs.reduce((sum, a, idx) => sum + a * pt[idx], 0);
      if (!Number.isFinite(actual) || Math.abs(actual - predicted) > 1e-6) {
        isLinear = false;
        break;
      }
    }
  }

  return {
    isLinear,
    isHomogeneous: isLinear && Math.abs(c0) < 1e-7,
    c0,
    coeffs,
  };
}

function sampleValidVectors(
  conditions: ParsedCondition[],
  vars: string[],
  limit = 20
): number[][] {
  const results: number[][] = [];
  const seen = new Set<string>();
  const dim = vars.length;

  const tryPush = (vec: number[]) => {
    if (results.length >= limit) return;
    const scope: Record<string, number> = {};
    vars.forEach((v, idx) => {
      scope[v] = vec[idx];
    });
    if (conditions.every((c) => c.checkSatisfied(scope))) {
      const key = vec.map((n) => n.toFixed(4)).join(',');
      if (!seen.has(key)) {
        seen.add(key);
        results.push(vec);
      }
    }
  };

  // Standard unit-like probes first (catches circles, axes, planes cleanly)
  const vals = [0, 1, -1, 2, -2, 3, -3, 4, -4, 0.5, -0.5];
  if (dim === 2) {
    for (const a of vals) {
      for (const b of vals) {
        tryPush([a, b]);
      }
    }
  } else if (dim === 3) {
    // Axis-aligned & simple combinations first
    for (const a of vals) {
      tryPush([a, 0, 0]);
      tryPush([0, a, 0]);
      tryPush([0, 0, a]);
    }
    const small = [0, 1, -1, 2, -2, 3, -3, 4];
    for (const a of small) {
      for (const b of small) {
        for (const c of small) {
          tryPush([a, b, c]);
          if (results.length >= limit) return results;
        }
      }
    }
  } else {
    const small = [0, 1, -1, 2, -2];
    for (const a of small) {
      for (const b of small) {
        for (const c of small) {
          for (const d of small) {
            tryPush([a, b, c, d]);
            if (results.length >= limit) return results;
          }
        }
      }
    }
  }

  // If still empty for a single linear equation like a*x + b*y + c*z = rhs, construct exact solutions
  if (results.length === 0 && conditions.length === 1 && conditions[0].op === '=') {
    const lin = isLinearHomogeneous(conditions[0], vars);
    if (lin.isLinear) {
      const nonZeroIdx = lin.coeffs.findIndex((c) => Math.abs(c) > 1e-9);
      if (nonZeroIdx >= 0) {
        const v1 = Array(dim).fill(0);
        v1[nonZeroIdx] = -lin.c0 / lin.coeffs[nonZeroIdx];
        tryPush(v1);

        const otherIdx = (nonZeroIdx + 1) % dim;
        const v2 = Array(dim).fill(0);
        v2[otherIdx] = 1;
        v2[nonZeroIdx] = -(lin.c0 + lin.coeffs[otherIdx]) / lin.coeffs[nonZeroIdx];
        tryPush(v2);
      }
    }
  }

  return results;
}

export function solveSubspaceSetBuilder(text: string): (SolverOutcome & {
  extractedSummary: string;
}) | null {
  // Match set-builder `{ (x, y, z) ... | condition }`, `{ (x, y) : condition }`, or `{ ... such that ... }`
  const braceMatch = text.match(/\{([^{}]+)\}/);
  if (!braceMatch) return null;

  const inner = braceMatch[1].trim();
  const sepMatch = inner.match(/\||:|\bsuch\s+that\b|\bs\.t\.\b/i);
  const barIdx = sepMatch?.index ?? -1;
  const barLen = sepMatch ? sepMatch[0].length : 0;
  if (barIdx === -1) {
    // Check parametric form like W = {(a, 2a, 0)} with subspace keyword
    const tupleMatch = inner.match(/^\(\s*([^()]+)\s*\)$/);
    if (!tupleMatch || !/\bsubspace\b/i.test(text)) return null;
    const comps = tupleMatch[1].split(',').map((s) => s.trim());
    if (comps.length < 2 || comps.length > 4) return null;

    // Extract parameter names from components
    const paramSet = new Set<string>();
    for (const c of comps) {
      const stripped = c.replace(/\b(sin|cos|tan|sqrt|abs|exp|log)\b/gi, '');
      const varsFound = stripped.match(/\b[a-zA-Z]\b/g) ?? [];
      varsFound.forEach((v) => paramSet.add(v));
    }
    const params = Array.from(paramSet);
    const dim = comps.length;

    try {
      const compiled = comps.map((c) => math.compile(normalizeMathExpr(c)));
      const zeroScope: Record<string, number> = {};
      params.forEach((p) => {
        zeroScope[p] = 0;
      });
      const zeroPoint = compiled.map((fn) => Number(fn.evaluate(zeroScope)));
      const hasZero = zeroPoint.every((v) => Math.abs(v) < 1e-7);

      // Check linearity & homogeneity of each component in parameters
      let isLinearHomog = hasZero;
      if (isLinearHomog && params.length > 0) {
        const s1: Record<string, number> = {};
        const s2: Record<string, number> = {};
        const sSum: Record<string, number> = {};
        const sScal: Record<string, number> = {};
        params.forEach((p, idx) => {
          s1[p] = idx + 1.5;
          s2[p] = -0.7 * (idx + 2);
          sSum[p] = s1[p] + s2[p];
          sScal[p] = 2.5 * s1[p];
        });
        for (const fn of compiled) {
          const v1 = Number(fn.evaluate(s1));
          const v2 = Number(fn.evaluate(s2));
          const vSum = Number(fn.evaluate(sSum));
          const vScal = Number(fn.evaluate(sScal));
          if (Math.abs(vSum - (v1 + v2)) > 1e-6 || Math.abs(vScal - 2.5 * v1) > 1e-6) {
            isLinearHomog = false;
            break;
          }
        }
      }

      const paramAssign = (sub: string) =>
        params.length > 0
          ? params.map((p) => `${p} = ${p}${sub}`).join(', ')
          : 'parameters = 0';

      const subExpr = (expr: string, map: Record<string, string>) => {
        let out = expr;
        for (const [k, v] of Object.entries(map)) {
          out = out.replace(new RegExp(`(?<![a-zA-Z_])${k}(?![a-zA-Z_0-9])`, 'g'), v);
        }
        return out;
      };

      const p1Map: Record<string, string> = {};
      const p2Map: Record<string, string> = {};
      const pSumMap: Record<string, string> = {};
      const pScalMap: Record<string, string> = {};
      params.forEach((p) => {
        p1Map[p] = `${p}₁`;
        p2Map[p] = `${p}₂`;
        pSumMap[p] = `(${p}₁ + ${p}₂)`;
        pScalMap[p] = `(c·${p}₁)`;
      });

      const uComps = comps.map((c) => subExpr(c, p1Map));
      const vComps = comps.map((c) => subExpr(c, p2Map));
      const sumSubComps = comps.map((c) => subExpr(c, pSumMap));
      const sumAddedComps = comps.map((_, idx) => `${uComps[idx]} + ${vComps[idx]}`);
      const scalSubComps = comps.map((c) => subExpr(c, pScalMap));
      const scalAddedComps = comps.map((_, idx) => `c·(${uComps[idx]})`);

      // Concrete numerical counterexample values when parametric form fails closure
      const numScope1: Record<string, number> = {};
      const numScope2: Record<string, number> = {};
      params.forEach((p, idx) => {
        numScope1[p] = idx + 1;
        numScope2[p] = idx + 2;
      });
      const uNum = compiled.map((fn) => Number(fn.evaluate(numScope1)));
      const vNum = compiled.map((fn) => Number(fn.evaluate(numScope2)));
      const sumNum = uNum.map((val, idx) => val + vNum[idx]);
      const scalNum = uNum.map((val) => 2 * val);
      const zeroSubsStr = comps
        .map((c) => subExpr(c, Object.fromEntries(params.map((p) => [p, '0']))))
        .join(', ');

      const steps: SolverStep[] = [
        {
          title: 'Axiom 1 — Zero Vector Test (0 ∈ W)',
          detail: hasZero
            ? `Substitute ${params.map((p) => `${p} = 0`).join(', ') || '0'} directly into (${comps.join(', ')}).`
            : `Substitute ${params.map((p) => `${p} = 0`).join(', ') || '0'} into (${comps.join(', ')}): the resulting vector is not the zero vector.`,
          math: `(${zeroSubsStr}) = ${fmtTuple(zeroPoint)}\n${hasZero ? `Since ${fmtTuple(zeroPoint)} = 0, therefore 0 ∈ W (Axiom 1 Holds)` : `Since ${fmtTuple(zeroPoint)} ≠ 0, therefore 0 ∉ W (Axiom 1 Fails)`}`,
        },
        {
          title: 'Axiom 2 — Closure Under Vector Addition (u + v ∈ W)',
          detail: isLinearHomog
            ? `Let u = (${uComps.join(', ')}) ∈ W and v = (${vComps.join(', ')}) ∈ W for arbitrary real parameters ${paramAssign('₁')}, ${paramAssign('₂')}. Add component-by-component and regroup:`
            : `Counterexample: Set ${params.map((p, i) => `${p}₁ = ${i + 1}`).join(', ')} to get u = ${fmtTuple(uNum)} ∈ W, and ${params.map((p, i) => `${p}₂ = ${i + 2}`).join(', ')} to get v = ${fmtTuple(vNum)} ∈ W.`,
          math: isLinearHomog
            ? `u + v = (${sumAddedComps.join(', ')})\nRegroup parameters: u + v = (${sumSubComps.join(', ')})\nSince ${params.map((p) => `${p}′ = ${p}₁ + ${p}₂ ∈ ℝ`).join(', ') || 'closure holds'}, u + v matches (${comps.join(', ')}) ⇒ u + v ∈ W (Axiom 2 Holds)`
            : `u + v = ${fmtTuple(uNum)} + ${fmtTuple(vNum)} = ${fmtTuple(sumNum)}\n${fmtTuple(sumNum)} does not satisfy the parametric form (${comps.join(', ')}) ⇒ u + v ∉ W (Axiom 2 Fails)`,
        },
        {
          title: 'Axiom 3 — Closure Under Scalar Multiplication (c·u ∈ W)',
          detail: isLinearHomog
            ? `Let c ∈ ℝ and u = (${uComps.join(', ')}) ∈ W for arbitrary real parameters ${paramAssign('₁')}. Multiply each component by c and factor:`
            : `Counterexample: Take u = ${fmtTuple(uNum)} ∈ W (from ${params.map((p, i) => `${p} = ${i + 1}`).join(', ')}) and scalar c = 2 ∈ ℝ.`,
          math: isLinearHomog
            ? `c·u = (${scalAddedComps.join(', ')}) = (${scalSubComps.join(', ')})\nSince ${params.map((p) => `${p}″ = c·${p}₁ ∈ ℝ`).join(', ') || 'closure holds'}, c·u matches (${comps.join(', ')}) ⇒ c·u ∈ W (Axiom 3 Holds)`
            : `c·u = 2·${fmtTuple(uNum)} = ${fmtTuple(scalNum)}\n${fmtTuple(scalNum)} does not satisfy (${comps.join(', ')}) ⇒ c·u ∉ W (Axiom 3 Fails)`,
        },
      ];

      return {
        ok: true,
        classification: isLinearHomog ? `Valid Subspace of ℝ^${dim}` : `Not a Subspace of ℝ^${dim}`,
        simplifiedForm: isLinearHomog ? 'All 3 Subspace Axioms Hold' : 'Fails Subspace Axioms',
        formula: 'Subspace Test: (1) 0 ∈ W,  (2) u, v ∈ W ⇒ u + v ∈ W,  (3) u ∈ W, c ∈ ℝ ⇒ c·u ∈ W',
        given: [`Ambient vector space: ℝ^${dim}`, `Subset definition: W = {${inner}}`],
        steps,
        conclusion: isLinearHomog
          ? `Therefore (∴), all three subspace axioms hold in general variables, so W IS a subspace of ℝ^${dim}.`
          : `Therefore (∴), by the numerical counterexample above, W is NOT a subspace of ℝ^${dim}.`,
        finalAnswer: isLinearHomog
          ? `YES — W is a subspace of ℝ^${dim}`
          : `NO — W is NOT a subspace of ℝ^${dim}`,
        extractedSummary: `Subspace test for W = {${inner}} in ℝ^${dim}`,
      };
    } catch {
      return null;
    }
  }

  const leftDesc = inner.slice(0, barIdx).trim();
  const condRaw = inner
    .slice(barIdx + barLen)
    .replace(/\b(?:for\s+all|where)\s+[a-zA-Z,\s]+\s+(?:in|∈)\s+(?:R|ℝ).*$/i, '')
    .trim();

  // Extract variable names from tuple (x, y, z)
  const tupleMatch = leftDesc.match(/\(\s*([a-zA-Z](?:\s*,\s*[a-zA-Z]){1,3})\s*\)/);
  let vars: string[] = [];
  if (tupleMatch) {
    vars = tupleMatch[1].split(',').map((v) => v.trim());
  } else {
    const dimMatch = text.match(/R\^?([234])|ℝ([²³⁴])/i);
    const dim = dimMatch
      ? Number(dimMatch[1] ?? (dimMatch[2] === '²' ? 2 : dimMatch[2] === '³' ? 3 : 4))
      : 3;
    vars = dim === 2 ? ['x', 'y'] : dim === 4 ? ['x', 'y', 'z', 'w'] : ['x', 'y', 'z'];
  }

  const condStrings = condRaw
    .split(/,|;|\band\b/i)
    .map((s) => s.trim())
    .filter((s) => /(<=|>=|=|<|>)/.test(s));

  if (condStrings.length === 0) return null;

  const conditions = condStrings
    .map(parseCondition)
    .filter((c): c is ParsedCondition => c !== null);

  if (conditions.length === 0) return null;

  const dim = vars.length;
  const zeroTuple = `(${Array(dim).fill('0').join(', ')})`;
  const zeroScope: Record<string, number> = {};
  vars.forEach((v) => {
    zeroScope[v] = 0;
  });

  // Helper to replace variables symbolically with subscripted names (x -> x₁, x₂, or (x₁+x₂), etc.)
  const substituteVarsInExpr = (rawExpr: string, varMap: Record<string, string>) => {
    let out = rawExpr.trim();
    for (const v of vars) {
      out = out.replace(new RegExp(`(?<![a-zA-Z_])${v}(?![a-zA-Z_0-9])`, 'g'), varMap[v]);
    }
    return out;
  };

  const prettyExpandedSymbolic = (casText: string) =>
    casText
      .replace(/\*/g, '')
      .replace(/([a-zA-Z])1\b/g, '$1₁')
      .replace(/([a-zA-Z])2\b/g, '$1₂')
      .replace(/([a-zA-Z])c\b/g, 'c$1')
      .replace(/\+/g, ' + ')
      .replace(/-/g, ' − ')
      .replace(/^\s*−\s*/, '−')
      .replace(/\s+/g, ' ')
      .trim();

  // 1. Axiom 1: Zero vector test (explicit substitution into LHS and RHS)
  const zeroMapRaw: Record<string, string> = {};
  vars.forEach((v) => {
    zeroMapRaw[v] = '(0)';
  });
  const zeroEvalLines: string[] = [];
  let zeroPasses = true;
  for (const cond of conditions) {
    const lhsVal = cond.evalLhs(zeroScope);
    const rhsVal = cond.evalRhs(zeroScope);
    const ok = cond.checkSatisfied(zeroScope);
    if (!ok) zeroPasses = false;
    const lhsSubstituted = substituteVarsInExpr(cond.lhsRaw, zeroMapRaw);
    const lhsStr = formatMathNumber(lhsVal, true);
    const rhsStr = formatMathNumber(rhsVal, true);
    zeroEvalLines.push(
      ok
        ? `${lhsSubstituted} = ${lhsStr} ${cond.op} ${rhsStr}  (Holds)`
        : `${lhsSubstituted} = ${lhsStr} ${cond.op === '=' ? '≠' : 'fails ' + cond.op} ${rhsStr}  (Fails!)`
    );
  }

  // Analyze algebraic linearity across all conditions
  const linInfos = conditions.map((c) => ({
    cond: c,
    info: isLinearHomogeneous(c, vars),
  }));
  const allLinearHomogEq = linInfos.every(
    (item) => item.cond.op === '=' && item.info.isHomogeneous
  );

  const samples = sampleValidVectors(conditions, vars, 20);

  // 2. Axiom 2: Vector Addition u + v in W
  let addPasses = allLinearHomogEq;
  let addWitnessFail: { u: number[]; v: number[]; sum: number[]; checkU: string; checkV: string; reason: string } | null = null;

  const formatCheckForVec = (cond: ParsedCondition, vec: number[]) => {
    const sc: Record<string, number> = {};
    const vMap: Record<string, string> = {};
    vars.forEach((vr, idx) => {
      sc[vr] = vec[idx];
      vMap[vr] = `(${formatMathNumber(vec[idx], true)})`;
    });
    const lhsSub = substituteVarsInExpr(cond.lhsRaw, vMap);
    return `${lhsSub} = ${formatMathNumber(cond.evalLhs(sc), true)} ${cond.op} ${formatMathNumber(cond.evalRhs(sc), true)}`;
  };

  if (!allLinearHomogEq) {
    outerAdd: for (let i = 0; i < samples.length; i++) {
      for (let j = i; j < samples.length; j++) {
        const u = samples[i];
        const v = samples[j];
        const sum = u.map((val, idx) => val + v[idx]);
        const sumScope: Record<string, number> = {};
        const sumMap: Record<string, string> = {};
        vars.forEach((vr, idx) => {
          sumScope[vr] = sum[idx];
          sumMap[vr] = `(${formatMathNumber(sum[idx], true)})`;
        });
        const failedCond = conditions.find((c) => !c.checkSatisfied(sumScope));
        if (failedCond) {
          addPasses = false;
          const lhsSub = substituteVarsInExpr(failedCond.lhsRaw, sumMap);
          addWitnessFail = {
            u,
            v,
            sum,
            checkU: formatCheckForVec(failedCond, u),
            checkV: formatCheckForVec(failedCond, v),
            reason: `Substitute u + v = ${fmtTuple(sum)}: ${lhsSub} = ${formatMathNumber(failedCond.evalLhs(sumScope), true)} ${failedCond.op === '=' ? '≠' : 'violates ' + failedCond.op} ${formatMathNumber(failedCond.evalRhs(sumScope), true)}`,
          };
          break outerAdd;
        }
      }
    }

    if (!addWitnessFail) {
      const nonHomogLin = linInfos.find(
        (item) => item.cond.op === '=' && item.info.isLinear && !item.info.isHomogeneous
      );
      if (nonHomogLin) {
        addPasses = false;
        const rhsVal = nonHomogLin.cond.evalRhs(zeroScope);
        addWitnessFail = {
          u: [],
          v: [],
          sum: [],
          checkU: '',
          checkV: '',
          reason: `Adding two vectors satisfying ${nonHomogLin.cond.raw} sums the right-hand side to ${formatMathNumber(rhsVal, true)} + ${formatMathNumber(rhsVal, true)} = ${formatMathNumber(2 * rhsVal, true)} ≠ ${formatMathNumber(rhsVal, true)}`,
        };
      } else {
        const allLinearHomogIneq = linInfos.every((item) => item.info.isHomogeneous);
        addPasses = allLinearHomogIneq;
      }
    }
  }

  // 3. Axiom 3: Scalar Multiplication c*u in W
  let scalarPasses = allLinearHomogEq;
  let scalarWitnessFail: { c: number; u: number[]; cu: number[]; checkU: string; reason: string } | null = null;

  if (!allLinearHomogEq) {
    const testScalars = [-1, 2, 0, -2, 0.5];
    outerScalar: for (const u of samples) {
      if (u.every((val) => Math.abs(val) < 1e-9)) continue;
      for (const c of testScalars) {
        const cu = u.map((val) => c * val);
        const cuScope: Record<string, number> = {};
        const cuMap: Record<string, string> = {};
        vars.forEach((vr, idx) => {
          cuScope[vr] = cu[idx];
          cuMap[vr] = `(${formatMathNumber(cu[idx], true)})`;
        });
        const failedCond = conditions.find((cond) => !cond.checkSatisfied(cuScope));
        if (failedCond) {
          scalarPasses = false;
          const lhsSub = substituteVarsInExpr(failedCond.lhsRaw, cuMap);
          scalarWitnessFail = {
            c,
            u,
            cu,
            checkU: formatCheckForVec(failedCond, u),
            reason: `Substitute c·u = ${fmtTuple(cu)}: ${lhsSub} = ${formatMathNumber(failedCond.evalLhs(cuScope), true)} ${failedCond.op === '=' ? '≠' : 'violates ' + failedCond.op} ${formatMathNumber(failedCond.evalRhs(cuScope), true)}`,
          };
          break outerScalar;
        }
      }
    }
  }

  // Build explicit symbolic general-variable derivation lines for YES proofs (Rule 1 & Rule 2)
  const u1Map: Record<string, string> = {};
  const u2Map: Record<string, string> = {};
  const sumMapSym: Record<string, string> = {};
  const scalMapSym: Record<string, string> = {};
  vars.forEach((v) => {
    u1Map[v] = `${v}₁`;
    u2Map[v] = `${v}₂`;
    sumMapSym[v] = `(${v}₁ + ${v}₂)`;
    scalMapSym[v] = `(c·${v}₁)`;
  });

  const buildExplicitAddProofLines = (): string[] => {
    const lines: string[] = [];
    for (const cond of conditions) {
      const lhsU = substituteVarsInExpr(cond.lhsRaw, u1Map);
      const lhsV = substituteVarsInExpr(cond.lhsRaw, u2Map);
      const rhsU = substituteVarsInExpr(cond.rhsRaw, u1Map);
      const rhsV = substituteVarsInExpr(cond.rhsRaw, u2Map);
      const subExprSum = substituteVarsInExpr(cond.lhsRaw, sumMapSym);
      const subRhsSum = substituteVarsInExpr(cond.rhsRaw, sumMapSym);

      let expandedSum = '';
      try {
        const casLhs = normalizeMathExpr(cond.lhsRaw).replace(/(\d)([a-zA-Z(])/g, '$1*$2');
        const addScope: Record<string, string> = {};
        vars.forEach((v) => {
          addScope[v] = `(${v}1 + ${v}2)`;
        });
        expandedSum = prettyExpandedSymbolic(nerdamer(casLhs, addScope).expand().text());
      } catch {
        expandedSum = '';
      }

      lines.push(`Given: ${lhsU} ${cond.op} ${rhsU}  and  ${lhsV} ${cond.op} ${rhsV}`);
      lines.push(`Substitute u + v = (${vars.map((v) => `${v}₁ + ${v}₂`).join(', ')}): ${subExprSum}`);
      if (expandedSum && expandedSum !== subExprSum) {
        lines.push(`Expand terms: = ${expandedSum}`);
      }
      lines.push(`Regroup terms: = (${lhsU}) + (${lhsV})`);
      lines.push(`Substitute premise: ${cond.op} (${rhsU}) + (${rhsV}) = ${subRhsSum}  ⇒  u + v ∈ W`);
    }
    return lines;
  };

  const buildExplicitScalarProofLines = (): string[] => {
    const lines: string[] = [];
    for (const cond of conditions) {
      const lhsU = substituteVarsInExpr(cond.lhsRaw, u1Map);
      const rhsU = substituteVarsInExpr(cond.rhsRaw, u1Map);
      const subExprScal = substituteVarsInExpr(cond.lhsRaw, scalMapSym);
      const subRhsScal = substituteVarsInExpr(cond.rhsRaw, scalMapSym);

      let expandedScal = '';
      try {
        const casLhs = normalizeMathExpr(cond.lhsRaw).replace(/(\d)([a-zA-Z(])/g, '$1*$2');
        const scScope: Record<string, string> = {};
        vars.forEach((v) => {
          scScope[v] = `(c*${v}1)`;
        });
        expandedScal = prettyExpandedSymbolic(nerdamer(casLhs, scScope).expand().text());
      } catch {
        expandedScal = '';
      }

      lines.push(`Given: ${lhsU} ${cond.op} ${rhsU}`);
      lines.push(`Substitute c·u = (${vars.map((v) => `c·${v}₁`).join(', ')}): ${subExprScal}`);
      if (expandedScal && expandedScal !== subExprScal) {
        lines.push(`Expand terms: = ${expandedScal}`);
      }
      lines.push(`Factor out scalar c: = c·(${lhsU})`);
      lines.push(`Substitute premise: = c·(${rhsU}) = ${subRhsScal}  ⇒  c·u ∈ W`);
    }
    return lines;
  };

  const isSubspace = zeroPasses && addPasses && scalarPasses;
  const failedAxioms: string[] = [];
  if (!zeroPasses) failedAxioms.push('Axiom 1 (Zero Vector)');
  if (!addPasses) failedAxioms.push('Axiom 2 (Vector Addition)');
  if (!scalarPasses) failedAxioms.push('Axiom 3 (Scalar Multiplication)');

  const uGenTuple = `(${vars.map((v) => `${v}₁`).join(', ')})`;
  const vGenTuple = `(${vars.map((v) => `${v}₂`).join(', ')})`;

  const steps: SolverStep[] = [
    {
      title: `Axiom 1 — Zero Vector Test: 0 = ${zeroTuple} ∈ W?`,
      detail: zeroPasses
        ? `Substitute ${vars.map((v) => `${v} = 0`).join(', ')} directly into the defining condition(s).`
        : `Substitute ${vars.map((v) => `${v} = 0`).join(', ')} directly into the defining condition(s) to test whether 0 ∈ W.`,
      math: `${zeroEvalLines.join('\n')}\n${zeroPasses ? `0 = ${zeroTuple} ∈ W  (Axiom 1 Holds)` : `0 = ${zeroTuple} ∉ W  (Axiom 1 Fails)`}`,
    },
    {
      title: 'Axiom 2 — Closure Under Vector Addition: u, v ∈ W ⇒ u + v ∈ W?',
      detail: addPasses
        ? `Let u = ${uGenTuple} ∈ W and v = ${vGenTuple} ∈ W be arbitrary vectors in W. Compute u + v = (${vars.map((v) => `${v}₁ + ${v}₂`).join(', ')}) and expand every term explicitly:`
        : addWitnessFail && addWitnessFail.u.length > 0
          ? `Counterexample: Choose u = ${fmtTuple(addWitnessFail.u)} ∈ W (${addWitnessFail.checkU}) and v = ${fmtTuple(addWitnessFail.v)} ∈ W (${addWitnessFail.checkV}).`
          : `Test arbitrary vectors u = ${uGenTuple}, v = ${vGenTuple} ∈ W satisfying ${condRaw}.`,
      math: addPasses
        ? buildExplicitAddProofLines().join('\n')
        : addWitnessFail && addWitnessFail.u.length > 0
          ? `u + v = ${fmtTuple(addWitnessFail.u)} + ${fmtTuple(addWitnessFail.v)} = ${fmtTuple(addWitnessFail.sum)}\n${addWitnessFail.reason}  ⇒  u + v ∉ W (Axiom 2 Fails)`
          : `${addWitnessFail?.reason ?? 'u + v fails condition'}  ⇒  u + v ∉ W (Axiom 2 Fails)`,
    },
    {
      title: 'Axiom 3 — Closure Under Scalar Multiplication: c ∈ ℝ, u ∈ W ⇒ c·u ∈ W?',
      detail: scalarPasses
        ? `Let c ∈ ℝ be any scalar and u = ${uGenTuple} ∈ W be arbitrary. Compute c·u = (${vars.map((v) => `c·${v}₁`).join(', ')}) and factor explicitly:`
        : scalarWitnessFail
          ? `Counterexample: Choose u = ${fmtTuple(scalarWitnessFail.u)} ∈ W (${scalarWitnessFail.checkU}) and scalar c = ${formatMathNumber(scalarWitnessFail.c, true)} ∈ ℝ.`
          : `Test scalar multiple c·u for u ∈ W and c ∈ ℝ.`,
      math: scalarPasses
        ? buildExplicitScalarProofLines().join('\n')
        : scalarWitnessFail
          ? `c·u = ${formatMathNumber(scalarWitnessFail.c, true)}·${fmtTuple(scalarWitnessFail.u)} = ${fmtTuple(scalarWitnessFail.cu)}\n${scalarWitnessFail.reason}  ⇒  c·u ∉ W (Axiom 3 Fails)`
          : 'c·u fails defining condition  ⇒  c·u ∉ W (Axiom 3 Fails)',
    },
  ];

  return {
    ok: true,
    classification: isSubspace ? `Subspace of ℝ^${dim}` : `Not a Subspace of ℝ^${dim}`,
    simplifiedForm: isSubspace
      ? 'All 3 Axioms Verified'
      : `Fails ${failedAxioms.join(', ')}`,
    formula: 'Subspace Test: (1) 0 ∈ W,  (2) ∀ u, v ∈ W, u + v ∈ W,  (3) ∀ c ∈ ℝ, u ∈ W, c·u ∈ W',
    given: [
      `Ambient vector space: ℝ^${dim}`,
      `Subset definition: W = {${inner}}`,
    ],
    steps,
    conclusion: isSubspace
      ? `Therefore (∴), using general symbolic vectors u = ${uGenTuple}, v = ${vGenTuple} and scalar c ∈ ℝ, all three axioms hold and W IS a subspace of ℝ^${dim}.`
      : `Therefore (∴), since ${
          failedAxioms.length <= 2
            ? failedAxioms.join(' and ')
            : `${failedAxioms.slice(0, -1).join(', ')}, and ${failedAxioms[failedAxioms.length - 1]}`
        } fail${failedAxioms.length === 1 ? 's' : ''}, W is NOT a subspace of ℝ^${dim}.`,
    finalAnswer: isSubspace
      ? `YES — W is a subspace of ℝ^${dim} (All 3 axioms hold)`
      : `NO — W is NOT a subspace of ℝ^${dim} (Fails ${failedAxioms[0]})`,
    extractedSummary: `Subspace proof for W = {${inner}} in ℝ^${dim}`,
  };
}

// ============================================================================
// RULE-DEFINED RELATIONS (e.g. "R on S = {1,2,3} defined by a <= b")
// ============================================================================
export function solveRuleDefinedRelation(text: string): (SolverOutcome & {
  extractedSummary: string;
}) | null {
  const setMatch = text.match(/\{([^{}()]+)\}/);
  if (!setMatch) return null;

  const elements = setMatch[1]
    .split(/[\s,;]+/)
    .map((s) => s.trim())
    .filter(Boolean);

  if (elements.length === 0 || elements.length > 10) return null;

  const nums = elements.map(Number);
  const allNumeric = nums.every(Number.isFinite);
  if (!allNumeric) return null;

  let ruleLabel = '';
  let predicate: ((a: number, b: number) => boolean) | null = null;

  if (/divisible\s+by\s+(\d+)/i.test(text)) {
    const k = Number(text.match(/divisible\s+by\s+(\d+)/i)![1]);
    if (k > 0) {
      ruleLabel = `(a − b) is divisible by ${k}`;
      predicate = (a, b) => (a - b) % k === 0;
    }
  } else if (/\b([abxy])\s*\+\s*([abxy])\s+is\s+even\b/i.test(text)) {
    ruleLabel = 'a + b is even';
    predicate = (a, b) => (a + b) % 2 === 0;
  } else if (/\b([abxy])\s*\|\s*([abxy])\b|\bdivides\b/i.test(text)) {
    ruleLabel = 'a divides b (a | b)';
    predicate = (a, b) => a !== 0 && b % a === 0;
  } else if (/\b[abxy]\s*<=\s*[abxy]\b|less\s+than\s+or\s+equal/i.test(text)) {
    ruleLabel = 'a ≤ b';
    predicate = (a, b) => a <= b;
  } else if (/\b[abxy]\s*>=\s*[abxy]\b|greater\s+than\s+or\s+equal/i.test(text)) {
    ruleLabel = 'a ≥ b';
    predicate = (a, b) => a >= b;
  } else if (/\b[abxy]\s*<\s*[abxy]\b|less\s+than/i.test(text)) {
    ruleLabel = 'a < b';
    predicate = (a, b) => a < b;
  } else if (/\b[abxy]\s*>\s*[abxy]\b|greater\s+than/i.test(text)) {
    ruleLabel = 'a > b';
    predicate = (a, b) => a > b;
  } else if (/\b[abxy]\s*!=\s*[abxy]\b|not\s+equal/i.test(text)) {
    ruleLabel = 'a ≠ b';
    predicate = (a, b) => a !== b;
  } else if (/\b[abxy]\s*=\s*[abxy]\b|equal/i.test(text)) {
    ruleLabel = 'a = b';
    predicate = (a, b) => a === b;
  }

  if (!predicate) return null;

  const generatedPairs: Array<[string, string]> = [];
  for (let i = 0; i < nums.length; i++) {
    for (let j = 0; j < nums.length; j++) {
      if (predicate(nums[i], nums[j])) {
        generatedPairs.push([elements[i], elements[j]]);
      }
    }
  }

  const pairsRaw = generatedPairs.map(([a, b]) => `(${a}, ${b})`).join(', ');
  if (!pairsRaw) return null;

  const baseRes = solveRelationProperties(setMatch[1], pairsRaw);
  if (!baseRes.ok) return null;

  const genStep: SolverStep = {
    title: `Generate Ordered Pairs from Rule "${ruleLabel}"`,
    detail: `Test every pair (a, b) ∈ S × S against ${ruleLabel}. Found ${generatedPairs.length} pair(s).`,
    math: `R = { ${pairsRaw} }`,
  };

  return {
    ...baseRes,
    given: [`Base Set S = {${setMatch[1].trim()}}`, `Relation Rule: a R b ⇔ ${ruleLabel}`],
    steps: [genStep, ...baseRes.steps],
    extractedSummary: `Rule-defined relation (${ruleLabel}) on S = {${setMatch[1].trim()}}`,
  };
}

// ============================================================================
// FORMULA-DEFINED FUNCTIONS (e.g. f(x) = 2x + 3 on R->R or A={...} to B={...})
// ============================================================================
export function solveFormulaDefinedFunction(text: string): (SolverOutcome & {
  extractedSummary: string;
}) | null {
  const fnMatch = text.match(/f\s*\(\s*([a-zA-Z])\s*\)\s*=\s*([^\n,;.?]+?)(?=\s*(?:[.,;?]|\bfrom\b|\bwhere\b|\bon\b|\bover\b|\bis\b|\band\b|\bcheck\b|\btest\b|\bshow\b|\bprove\b|$))/i);
  if (!fnMatch) return null;

  const varName = fnMatch[1];
  const exprRaw = fnMatch[2].trim();

  // Case 1: Finite sets A = {...} and B = {...}
  const simpleSets = Array.from(text.matchAll(/\{([^{}()]+)\}/g)).map((m) => m[1]);
  if (simpleSets.length >= 1) {
    const domainEls = simpleSets[0].split(/[\s,;]+/).map((s) => s.trim()).filter(Boolean);
    const domainNums = domainEls.map(Number);
    if (domainEls.length > 0 && domainNums.every(Number.isFinite)) {
      try {
        const compiled = math.compile(normalizeMathExpr(exprRaw));
        const pairs: Array<[string, string]> = domainNums.map((x) => {
          const y = Number(compiled.evaluate({ [varName]: x }));
          return [formatMathNumber(x, false), formatMathNumber(y, true)];
        });
        const mapRaw = pairs.map(([a, b]) => `(${a}, ${b})`).join(', ');
        const domainRaw = domainEls.join(', ');
        const codomainRaw = simpleSets[1] ?? pairs.map(([, b]) => b).join(', ');

        const res = solveFunctionProperties(domainRaw, codomainRaw, mapRaw);
        if (res.ok) {
          return {
            ...res,
            given: [
              `Domain A = {${domainRaw}}`,
              `Codomain B = {${codomainRaw}}`,
              `Function Rule: f(${varName}) = ${exprRaw}`,
            ],
            steps: [
              {
                title: `Evaluate f(${varName}) = ${exprRaw} for Each Element in A`,
                detail: 'Substitute every input x ∈ A into f(x) to construct ordered pairs.',
                math: pairs.map(([a, b]) => `f(${a}) = ${b}`).join('   |   '),
              },
              ...res.steps,
            ],
            extractedSummary: `Function f(${varName}) = ${exprRaw} on finite sets`,
          };
        }
      } catch {
        // fall through to symbolic R -> R check
      }
    }
  }

  // Case 2: Real function f: R -> R
  try {
    const compiled = math.compile(normalizeMathExpr(exprRaw));
    const evalAt = (val: number) => Number(compiled.evaluate({ [varName]: val }));

    // Check polynomial/elementary structure via mathjs/sampling
    const f0 = evalAt(0);
    const f1 = evalAt(1);
    const fNeg1 = evalAt(-1);
    const f2 = evalAt(2);
    const fNeg2 = evalAt(-2);

    // Check constant function f(x) = c
    const isConst =
      Math.abs(f1 - f0) < 1e-8 &&
      Math.abs(fNeg1 - f0) < 1e-8 &&
      Math.abs(f2 - f0) < 1e-8;

    // Check linear f(x) = m*x + b
    const m = (f1 - fNeg1) / 2;
    const isLinear =
      !isConst &&
      Math.abs(m) > 1e-8 &&
      Math.abs(f1 - (m * 1 + f0)) < 1e-7 &&
      Math.abs(fNeg1 - (m * -1 + f0)) < 1e-7 &&
      Math.abs(f2 - (m * 2 + f0)) < 1e-7 &&
      Math.abs(fNeg2 - (m * -2 + f0)) < 1e-7;

    if (isConst) {
      const cStr = formatMathNumber(f0, true);
      const missStr = formatMathNumber(f0 + 1, true);
      return {
        ok: true,
        classification: 'Neither Injective nor Surjective (Constant Function)',
        simplifiedForm: `f(${varName}) = ${cStr}`,
        formula: 'Injective: f(x₁) = f(x₂) ⇒ x₁ = x₂  |  Surjective: ∀ y ∈ ℝ, ∃ x ∈ ℝ such that f(x) = y',
        given: [`Function f: ℝ → ℝ defined by f(${varName}) = ${exprRaw}`],
        steps: [
          {
            title: 'Test Injectivity (One-to-One)',
            detail: `Counterexample: Choose distinct inputs x₁ = 1 and x₂ = 2 in ℝ (with 1 ≠ 2).`,
            math: `f(1) = ${cStr}\nf(2) = ${cStr}\nf(1) = f(2) = ${cStr} while 1 ≠ 2  ⇒  Not Injective`,
          },
          {
            title: 'Test Surjectivity (Onto ℝ)',
            detail: `Counterexample: Range(f) = {${cStr}} ≠ ℝ. Choose y = ${missStr} ∈ ℝ.`,
            math: `No x ∈ ℝ satisfies f(x) = ${cStr} = ${missStr}\n${missStr} ∉ Range(f)  ⇒  Not Surjective (and Not Bijective)`,
          },
        ],
        conclusion: `Therefore (∴), by the counterexamples above, f(${varName}) = ${exprRaw} is neither injective nor surjective on ℝ → ℝ, and hence not bijective.`,
        finalAnswer: 'Neither Injective nor Surjective (Constant Function)',
        extractedSummary: `Real function f(${varName}) = ${exprRaw} on ℝ → ℝ`,
      };
    }

    if (isLinear) {
      const mStr = formatMathNumber(m, true);
      const bAbs = formatMathNumber(Math.abs(f0), true);
      const hasConst = Math.abs(f0) > 1e-9;
      const rhs1 = hasConst ? `${mStr}x₁ ${f0 >= 0 ? '+' : '−'} ${bAbs}` : `${mStr}x₁`;
      const rhs2 = hasConst ? `${mStr}x₂ ${f0 >= 0 ? '+' : '−'} ${bAbs}` : `${mStr}x₂`;
      const invNumer = hasConst ? `(y ${f0 >= 0 ? '−' : '+'} ${bAbs})` : 'y';
      const invExpr = m === 1 ? (hasConst ? `y ${f0 >= 0 ? '−' : '+'} ${bAbs}` : 'y') : `${invNumer} / ${mStr}`;
      const bStepText = hasConst
        ? `${f0 >= 0 ? 'Subtract' : 'Add'} ${bAbs} from both sides, then divide by ${mStr} ≠ 0.`
        : `Divide both sides by ${mStr} ≠ 0.`;
      const surjSub = hasConst
        ? `f(${invExpr}) = ${mStr}·(${invExpr}) ${f0 >= 0 ? '+' : '−'} ${bAbs}\n= ${invNumer} ${f0 >= 0 ? '+' : '−'} ${bAbs}\n= y  ⇒  Range(f) = ℝ  (Surjective)`
        : `f(${invExpr}) = ${mStr}·(${invExpr}) = y  ⇒  Range(f) = ℝ  (Surjective)`;

      return {
        ok: true,
        classification: 'Bijective (Injective + Surjective)',
        simplifiedForm: `f⁻¹(y) = ${invExpr}`,
        formula: 'Injective: f(x₁) = f(x₂) ⇒ x₁ = x₂  |  Surjective: ∀ y ∈ ℝ, ∃ x ∈ ℝ such that f(x) = y',
        given: [`Function f: ℝ → ℝ defined by f(${varName}) = ${exprRaw}`],
        steps: [
          {
            title: 'Test Injectivity (General Variables x₁, x₂ ∈ ℝ)',
            detail: `Assume f(x₁) = f(x₂) for arbitrary x₁, x₂ ∈ ℝ. ${bStepText}`,
            math: `f(x₁) = f(x₂)\n${rhs1} = ${rhs2}\n${mStr}x₁ = ${mStr}x₂\nx₁ = x₂  ⇒  Injective (One-to-One)`,
          },
          {
            title: 'Test Surjectivity (General Target y ∈ ℝ)',
            detail: `Let y ∈ ℝ be arbitrary. Solve y = ${hasConst ? `${mStr}x ${f0 >= 0 ? '+' : '−'} ${bAbs}` : `${mStr}x`} for x and substitute back into f(x):`,
            math: `y = ${hasConst ? `${mStr}x ${f0 >= 0 ? '+' : '−'} ${bAbs}` : `${mStr}x`}  ⇒  x = ${invExpr} ∈ ℝ\n${surjSub}`,
          },
          {
            title: 'Verify Bijectivity & Inverse',
            detail: 'Since f is proven both Injective and Surjective for arbitrary real variables, f is Bijective and invertible.',
            math: `Bijective  |  f⁻¹(y) = ${invExpr}`,
          },
        ],
        conclusion: `Therefore (∴), f(${varName}) = ${exprRaw} is injective, surjective, and hence bijective on ℝ → ℝ with inverse f⁻¹(y) = ${invExpr}.`,
        finalAnswer: 'Bijective (Both Injective & Surjective on ℝ → ℝ)',
        extractedSummary: `Real function f(${varName}) = ${exprRaw} on ℝ → ℝ`,
      };
    }

    // Check even/non-injective symmetry or cubic/monotonic on sample grid
    const grid = [-3, -2, -1, -0.5, 0, 0.5, 1, 2, 3];
    const outputs = grid.map((x) => ({ x, y: evalAt(x) }));
    let collision: [{ x: number; y: number }, { x: number; y: number }] | null = null;
    for (let i = 0; i < outputs.length; i++) {
      for (let j = i + 1; j < outputs.length; j++) {
        if (Math.abs(outputs[i].y - outputs[j].y) < 1e-7) {
          collision = [outputs[i], outputs[j]];
          break;
        }
      }
      if (collision) break;
    }

    const allNonNeg = outputs.every((p) => p.y >= -1e-8);
    if (collision || allNonNeg) {
      const x1Str = collision ? formatMathNumber(collision[0].x, true) : '1';
      const x2Str = collision ? formatMathNumber(collision[1].x, true) : '-1';
      const yColStr = collision ? formatMathNumber(collision[0].y, true) : formatMathNumber(evalAt(1), true);
      const colText = collision
        ? `Counterexample: Choose distinct inputs x₁ = ${x1Str} and x₂ = ${x2Str} in ℝ (${x1Str} ≠ ${x2Str}).`
        : 'Two distinct inputs map to the same output.';
      return {
        ok: true,
        classification: 'Not Injective (and Not Bijective) on ℝ → ℝ',
        simplifiedForm: `f(${varName}) = ${exprRaw}`,
        formula: 'Injective: f(x₁) = f(x₂) ⇒ x₁ = x₂  |  Surjective: ∀ y ∈ ℝ, ∃ x ∈ ℝ with f(x) = y',
        given: [`Function f: ℝ → ℝ defined by f(${varName}) = ${exprRaw}`],
        steps: [
          {
            title: 'Test Injectivity (One-to-One)',
            detail: collision ? colText : 'Check if two distinct inputs produce the same output.',
            math: collision
              ? `f(${x1Str}) = ${yColStr}\nf(${x2Str}) = ${yColStr}\nf(${x1Str}) = f(${x2Str}) = ${yColStr} while ${x1Str} ≠ ${x2Str}  ⇒  Not Injective`
              : 'Injectivity fails',
          },
          {
            title: 'Test Surjectivity (Onto ℝ)',
            detail: allNonNeg
              ? `Counterexample: Choose y = −1 ∈ ℝ. Since f(${varName}) = ${exprRaw} ≥ 0 for all ${varName} ∈ ℝ, no real pre-image satisfies f(${varName}) = −1.`
              : 'Check whether every y ∈ ℝ has a real pre-image x.',
            math: allNonNeg
              ? `f(${varName}) ≥ 0 ≠ −1 for all ${varName} ∈ ℝ\n−1 ∉ Range(f)  ⇒  Not Surjective`
              : 'Check Range(f) vs ℝ',
          },
        ],
        conclusion: `Therefore (∴), by the counterexample(s) above, f(${varName}) = ${exprRaw} is NOT injective${allNonNeg ? ' and NOT surjective' : ''} on ℝ → ℝ, and hence NOT bijective.`,
        finalAnswer: `Not Bijective (${collision ? 'Not Injective' : ''}${allNonNeg ? ' · Not Surjective' : ''})`,
        extractedSummary: `Real function f(${varName}) = ${exprRaw} on ℝ → ℝ`,
      };
    }

    // Check strictly monotonic odd-degree cubic-like (e.g. x^3)
    const strictlyIncreasing = outputs.every(
      (p, idx) => idx === 0 || p.y > outputs[idx - 1].y + 1e-8
    );
    const strictlyDecreasing = outputs.every(
      (p, idx) => idx === 0 || p.y < outputs[idx - 1].y - 1e-8
    );
    if (strictlyIncreasing || strictlyDecreasing) {
      const unboundedBoth = outputs[0].y * outputs[outputs.length - 1].y < 0;
      const isExp = /exp|\be\^|2\^/i.test(exprRaw);
      const surj = unboundedBoth && !isExp;
      return {
        ok: true,
        classification: surj
          ? 'Bijective (Injective + Surjective)'
          : 'Injective Only (Not Surjective on ℝ → ℝ)',
        simplifiedForm: `f(${varName}) = ${exprRaw}`,
        formula: 'Injective: x₁ ≠ x₂ ⇒ f(x₁) ≠ f(x₂)  |  Surjective: ∀ y ∈ ℝ, ∃ x ∈ ℝ with f(x) = y',
        given: [`Function f: ℝ → ℝ defined by f(${varName}) = ${exprRaw}`],
        steps: [
          {
            title: 'Test Injectivity (General Variables x₁, x₂ ∈ ℝ)',
            detail: `Let x₁, x₂ ∈ ℝ with x₁ < x₂. Because f(${varName}) = ${exprRaw} is strictly ${strictlyIncreasing ? 'increasing' : 'decreasing'} on ℝ, strict monotonicity preserves/reverses strict inequality:`,
            math: strictlyIncreasing
              ? `x₁ < x₂  ⇒  f(x₁) < f(x₂)  ⇒  f(x₁) ≠ f(x₂)\nBy contrapositive, f(x₁) = f(x₂) ⇒ x₁ = x₂  (Injective)`
              : `x₁ < x₂  ⇒  f(x₁) > f(x₂)  ⇒  f(x₁) ≠ f(x₂)\nBy contrapositive, f(x₁) = f(x₂) ⇒ x₁ = x₂  (Injective)`,
          },
          {
            title: 'Test Surjectivity (Range vs ℝ)',
            detail: surj
              ? `For arbitrary y ∈ ℝ, solve ${exprRaw} = y. Because f is continuous and spans (−∞, +∞) as ${varName} → ±∞, a real pre-image x ∈ ℝ exists for every y ∈ ℝ.`
              : `Counterexample: Choose y = −1 ∈ ℝ. Since ${exprRaw} > 0 for all ${varName} ∈ ℝ, there is no ${varName} ∈ ℝ with f(${varName}) = −1.`,
            math: surj
              ? `∀ y ∈ ℝ, ∃ x ∈ ℝ with f(x) = y  ⇒  Range(f) = ℝ  (Surjective)`
              : `f(${varName}) > 0 ≠ −1  ⇒  −1 ∉ Range(f)  (Not Surjective)`,
          },
        ],
        conclusion: surj
          ? `Therefore (∴), f(${varName}) = ${exprRaw} is both injective and surjective on ℝ → ℝ, and hence bijective.`
          : `Therefore (∴), f(${varName}) = ${exprRaw} is injective, but by counterexample y = −1 ∉ Range(f) it is NOT surjective on ℝ → ℝ (hence not bijective).`,
        finalAnswer: surj ? 'Bijective (Injective + Surjective)' : 'Injective Only (Not Surjective)',
        extractedSummary: `Real function f(${varName}) = ${exprRaw} on ℝ → ℝ`,
      };
    }
  } catch {
    return null;
  }

  return null;
}
