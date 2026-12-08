import { formatMathNumber, type SolverOutcome, type SolverStep } from './types';

function factorialBig(n: number): bigint {
  let res = 1n;
  for (let i = 2n; i <= BigInt(n); i++) {
    res *= i;
  }
  return res;
}

function nPrBig(n: number, r: number): bigint {
  let res = 1n;
  for (let i = 0; i < r; i++) {
    res *= BigInt(n - i);
  }
  return res;
}

function nCrBig(n: number, r: number): bigint {
  const k = Math.min(r, n - r);
  let num = 1n;
  let den = 1n;
  for (let i = 1; i <= k; i++) {
    num *= BigInt(n - k + i);
    den *= BigInt(i);
  }
  return num / den;
}

export function solvePermutationCombination(
  mode: 'npr' | 'ncr' | 'factorial',
  n: number,
  r: number
): SolverOutcome {
  if (!Number.isInteger(n) || n < 0 || n > 100) {
    return {
      ok: false,
      error: 'Enter an integer n between 0 and 100.',
      steps: [],
      finalAnswer: '',
    };
  }

  if (mode === 'factorial') {
    const val = factorialBig(n);
    const previewFactors =
      n <= 1
        ? '1'
        : n <= 7
          ? Array.from({ length: n }, (_, i) => n - i).join(' × ')
          : `${n} × ${n - 1} × ${n - 2} × ... × 2 × 1`;

    return {
      ok: true,
      formula: 'n! = n × (n − 1) × ... × 2 × 1  (with 0! = 1)',
      steps: [
        {
          title: 'Expand Factorial Product',
          detail: `Multiply all positive integers from ${n} down to 1.`,
          math: `${n}! = ${previewFactors}`,
        },
      ],
      finalAnswer: `${n}! = ${val.toString()}`,
    };
  }

  if (!Number.isInteger(r) || r < 0 || r > n) {
    return {
      ok: false,
      error: `Enter an integer r with 0 ≤ r ≤ n (0 ≤ r ≤ ${n}).`,
      steps: [],
      finalAnswer: '',
    };
  }

  if (mode === 'npr') {
    const ans = nPrBig(n, r);
    const factors =
      r === 0
        ? '1'
        : r <= 6
          ? Array.from({ length: r }, (_, i) => n - i).join(' × ')
          : `${n} × ${n - 1} × ... × ${n - r + 1}`;

    return {
      ok: true,
      formula: 'ⁿPᵣ = n! / (n − r)!',
      steps: [
        {
          title: 'Substitute n and r into Permutation Formula',
          detail: `n = ${n}, r = ${r}, so n − r = ${n - r}.`,
          math: `${n}P${r} = ${n}! / (${n} − ${r})! = ${n}! / ${n - r}!`,
        },
        {
          title: 'Cancel Common Factorial Terms',
          detail: `Cancel ${n - r}! from numerator and denominator.`,
          math: `${n}P${r} = ${factors} = ${ans.toString()}`,
        },
      ],
      finalAnswer: `${n}P${r} = ${ans.toString()}`,
    };
  }

  const ans = nCrBig(n, r);
  const k = Math.min(r, n - r);
  return {
    ok: true,
    formula: 'ⁿCᵣ = n! / [r! · (n − r)!]',
    steps: [
      {
        title: 'Substitute n and r into Combination Formula',
        detail: `Using symmetry ⁿCᵣ = ⁿC_(n−r), choose k = min(${r}, ${n - r}) = ${k}.`,
        math: `${n}C${r} = ${n}! / (${r}! × ${n - r}!)`,
      },
      {
        title: 'Evaluate Simplified Ratio',
        detail: `Compute product of top ${k} factor(s) divided by ${k}!.`,
        math: `${n}C${r} = ${ans.toString()}`,
      },
    ],
    finalAnswer: `${n}C${r} = ${ans.toString()}`,
  };
}

export function solveCircularAndRepetitionPermutations(params: {
  mode: 'circular' | 'rep_power' | 'rep_multiset';
  n: number;
  r?: number;
  repeatCountsRaw?: string;
}): SolverOutcome {
  const { mode, n, r = 0, repeatCountsRaw = '' } = params;
  if (!Number.isInteger(n) || n < 1 || n > 60) {
    return {
      ok: false,
      error: 'Enter an integer n between 1 and 60.',
      steps: [],
      finalAnswer: '',
    };
  }

  if (mode === 'circular') {
    const val = factorialBig(n - 1);
    return {
      ok: true,
      classification: 'Circular Permutation',
      simplifiedForm: `(${n} − 1)! = ${n - 1}!`,
      formula: 'P_circular(n) = (n − 1)!',
      steps: [
        {
          title: 'Fix One Reference Position on the Circle',
          detail: `Fixing 1 of the ${n} items eliminates rotational duplicates, leaving ${n - 1} items to permute linearly.`,
          math: `P_circular(${n}) = (${n} − 1)! = ${n - 1}! = ${val.toString()}`,
        },
      ],
      finalAnswer: `(${n} − 1)! = ${val.toString()}`,
    };
  }

  if (mode === 'rep_power') {
    if (!Number.isInteger(r) || r < 0 || r > 30) {
      return {
        ok: false,
        error: 'Enter integer length r between 0 and 30.',
        steps: [],
        finalAnswer: '',
      };
    }
    const val = BigInt(n) ** BigInt(r);
    return {
      ok: true,
      classification: 'Permutation with Repetition Allowed',
      simplifiedForm: `${n}^${r}`,
      formula: 'n^r (r selections from n distinct choices with replacement)',
      steps: [
        {
          title: 'Apply Multiplication Principle with Replacement',
          detail: `Each of the ${r} position(s) has ${n} independent choices.`,
          math: `${n}^${r} = ${val.toString()}`,
        },
      ],
      finalAnswer: `${n}^${r} = ${val.toString()}`,
    };
  }

  // rep_multiset: n! / (r1! * r2! * ...)
  const counts = repeatCountsRaw
    .split(/[\s,;]+/)
    .map((s) => s.trim())
    .filter(Boolean)
    .map(Number);

  if (counts.length === 0 || counts.some((c) => !Number.isInteger(c) || c < 1)) {
    return {
      ok: false,
      error: 'Enter positive integer repetition counts (e.g. 2, 2, 1 for APPLE).',
      steps: [],
      finalAnswer: '',
    };
  }

  const sumCounts = counts.reduce((acc, c) => acc + c, 0);
  if (sumCounts > n) {
    return {
      ok: false,
      error: `Sum of repetition counts (${sumCounts}) cannot exceed total items n (${n}).`,
      steps: [],
      finalAnswer: '',
    };
  }

  const num = factorialBig(n);
  let den = 1n;
  for (const c of counts) den *= factorialBig(c);
  const ans = num / den;

  return {
    ok: true,
    classification: 'Permutations of Multiset (Identical Objects)',
    simplifiedForm: `${n}! / (${counts.map((c) => `${c}!`).join('·')})`,
    formula: 'n! / (r₁! · r₂! · … · rₖ!)',
    steps: [
      {
        title: 'Compute Numerator n! and Repetition Denominator',
        detail: `Divide total ${n}! arrangements by identical-item permutations (${counts.map((c) => `${c}!`).join(' × ')}).`,
        math: `${n}! / (${counts.map((c) => `${c}!`).join(' · ')}) = ${num.toString()} / ${den.toString()}`,
      },
    ],
    finalAnswer: ans.toString(),
  };
}

interface ParsedMonomial {
  coeff: number;
  varName: string;
  power: number;
}

function parseSimpleMonomial(raw: string): ParsedMonomial | null {
  const s = raw.replace(/\s+/g, '');
  if (!s) return null;
  // Matches e.g. 2x, -3y^2, x, -x, 5, 1.5a^3
  const m = s.match(/^([+-]?\d*\.?\d*)([A-Za-z])?(?:\^(\d+))?$/);
  if (!m) return null;
  const [, rawCoeff, varName, rawPow] = m;
  let coeff = 1;
  if (rawCoeff === '' || rawCoeff === '+') coeff = 1;
  else if (rawCoeff === '-') coeff = -1;
  else coeff = Number(rawCoeff);
  if (!Number.isFinite(coeff)) return null;

  const power = varName ? (rawPow ? Number(rawPow) : 1) : 0;
  return {
    coeff,
    varName: varName || '',
    power,
  };
}

function formatMonomialTerm(
  coeff: number,
  vars: Array<{ name: string; power: number }>,
  isFirst: boolean
): string {
  const absCoeff = Math.abs(coeff);
  const sign = coeff < 0 ? (isFirst ? '−' : ' − ') : isFirst ? '' : ' + ';
  const varStr = vars
    .filter((v) => v.name && v.power > 0)
    .map((v) => (v.power === 1 ? v.name : `${v.name}^${v.power}`))
    .join('');

  const coeffStr =
    varStr && Math.abs(absCoeff - 1) < 1e-9
      ? ''
      : formatMathNumber(absCoeff, false);

  return `${sign}${coeffStr}${varStr || (!coeffStr ? '1' : '')}`;
}

export function solveBinomialExpansion(
  termA: string,
  termB: string,
  n: number
): SolverOutcome {
  if (!Number.isInteger(n) || n < 0 || n > 10) {
    return {
      ok: false,
      error: 'Enter an integer exponent n between 0 and 10.',
      steps: [],
      finalAnswer: '',
    };
  }

  const cleanA = termA.trim();
  const cleanB = termB.trim();
  if (!cleanA || !cleanB) {
    return {
      ok: false,
      error: 'Enter both terms a and b for (a + b)^n.',
      steps: [],
      finalAnswer: '',
    };
  }

  const parsedA = parseSimpleMonomial(cleanA);
  const parsedB = parseSimpleMonomial(cleanB);

  const termSteps: string[] = [];
  const simplifiedTerms: string[] = [];

  for (let k = 0; k <= n; k++) {
    const comb = Number(nCrBig(n, k));
    const pA = n - k;
    const pB = k;

    if (parsedA && parsedB) {
      const numCoeff =
        comb * Math.pow(parsedA.coeff, pA) * Math.pow(parsedB.coeff, pB);
      const varList: Array<{ name: string; power: number }> = [];

      if (parsedA.varName && pA > 0) {
        varList.push({ name: parsedA.varName, power: parsedA.power * pA });
      }
      if (parsedB.varName && pB > 0) {
        const existing = varList.find((v) => v.name === parsedB.varName);
        if (existing) {
          existing.power += parsedB.power * pB;
        } else {
          varList.push({ name: parsedB.varName, power: parsedB.power * pB });
        }
      }

      const termText = formatMonomialTerm(
        numCoeff,
        varList,
        simplifiedTerms.length === 0
      );
      if (Math.abs(numCoeff) > 1e-9) {
        simplifiedTerms.push(termText);
      }
      termSteps.push(
        `k=${k}: ${n}C${k}·(${cleanA})^${pA}·(${cleanB})^${pB} = ${comb}·(${formatMathNumber(Math.pow(parsedA.coeff, pA), false)})·(${formatMathNumber(Math.pow(parsedB.coeff, pB), false)})... = ${formatMonomialTerm(numCoeff, varList, true)}`
      );
    } else {
      const partA = pA === 0 ? '' : pA === 1 ? `(${cleanA})` : `(${cleanA})^${pA}`;
      const partB = pB === 0 ? '' : pB === 1 ? `(${cleanB})` : `(${cleanB})^${pB}`;
      const combStr = comb === 1 && (partA || partB) ? '' : String(comb);
      const combined = [combStr, partA, partB].filter(Boolean).join('·') || '1';
      simplifiedTerms.push(
        simplifiedTerms.length === 0 ? combined : ` + ${combined}`
      );
      termSteps.push(`k=${k}: ${n}C${k}·(${cleanA})^${pA}·(${cleanB})^${pB} = ${combined}`);
    }
  }

  const expansion = simplifiedTerms.join('') || '0';

  return {
    ok: true,
    formula: '(a + b)ⁿ = Σ_{k=0..n} ⁿCₖ · aⁿ⁻ᵏ · bᵏ',
    steps: [
      {
        title: 'Write Binomial Theorem General Term',
        detail: `T_{k+1} = ${n}Cₖ · (${cleanA})^(${n}−k) · (${cleanB})^k for k = 0, 1, …, ${n}.`,
      },
      {
        title: 'Evaluate Each Term k = 0 to ' + n,
        detail: termSteps.join('  |  '),
      },
      {
        title: 'Combine Expanded Terms',
        detail: 'Sum all evaluated terms in descending order.',
        math: `(${cleanA} + ${cleanB})^${n} = ${expansion}`,
      },
    ],
    finalAnswer: expansion,
  };
}

export interface RecurrenceResult extends SolverOutcome {
  terms: Array<{ index: number; value: string }>;
  closedForm: string;
}

export function solveRecurrenceRelation(params: {
  c1: number;
  c2: number;
  constantD?: number;
  a0: number;
  a1: number;
  numTerms: number;
}): RecurrenceResult {
  const { c1, c2, constantD = 0, a0, a1, numTerms } = params;
  const count = Math.max(3, Math.min(16, Math.round(numTerms)));

  const seq: number[] = [a0, a1];
  const termLogs: string[] = [];

  for (let n = 2; n < count; n++) {
    const val = c1 * seq[n - 1] + c2 * seq[n - 2] + constantD;
    seq.push(val);
    if (n <= 6) {
      termLogs.push(
        `a_${n} = (${formatMathNumber(c1, false)})(${formatMathNumber(seq[n - 1], false)}) + (${formatMathNumber(c2, false)})(${formatMathNumber(seq[n - 2], false)})${constantD !== 0 ? ` + ${formatMathNumber(constantD, false)}` : ''} = ${formatMathNumber(val, false)}`
      );
    }
  }

  const steps: SolverStep[] = [
    {
      title: `Generate First ${count} Sequence Terms`,
      detail: termLogs.join('  |  '),
      math: seq.map((v) => formatMathNumber(v, false)).join(', '),
    },
  ];

  let closedForm = '';

  if (Math.abs(c2) < 1e-9 && Math.abs(constantD) > 1e-9) {
    if (Math.abs(c1 - 1) < 1e-9) {
      closedForm = `aₙ = ${formatMathNumber(a0, true)} + (${formatMathNumber(constantD, true)})·n`;
      steps.push({
        title: 'First-Order Arithmetic Recurrence Closed Form',
        detail: `Since c₁ = 1 and d = ${formatMathNumber(constantD, true)}, each step adds ${formatMathNumber(constantD, true)} starting from a₀ = ${formatMathNumber(a0, true)}.`,
        math: closedForm,
      });
    } else {
      const p = constantD / (1 - c1);
      const alpha = a0 - p;
      closedForm = `aₙ = (${formatMathNumber(alpha, true)})·(${formatMathNumber(c1, true)})ⁿ ${p >= 0 ? '+' : '−'} ${formatMathNumber(Math.abs(p), true)}`;
      steps.push({
        title: 'Find Fixed-Point Particular Solution p = d / (1 − c₁)',
        detail: `Solve p = ${formatMathNumber(c1, true)}p + ${formatMathNumber(constantD, true)} ⇒ p = ${formatMathNumber(p, true)}.`,
        math: `p = ${formatMathNumber(constantD, true)} / (1 − ${formatMathNumber(c1, true)}) = ${formatMathNumber(p, true)}`,
      });
      steps.push({
        title: 'Solve Initial Constant α = a₀ − p for Closed Form',
        detail: `Write aₙ = α·(${formatMathNumber(c1, true)})ⁿ + p and substitute n = 0: α = ${formatMathNumber(a0, true)} − (${formatMathNumber(p, true)}) = ${formatMathNumber(alpha, true)}.`,
        math: closedForm,
      });
    }
  } else if (Math.abs(constantD) > 1e-9) {
    closedForm = 'Term sequence generated (non-homogeneous constant d ≠ 0)';
    steps.push({
      title: 'Non-Homogeneous Recurrence Note',
      detail: `Because d = ${formatMathNumber(constantD, false)} ≠ 0, the step-by-step sequence above gives exact terms a₀ through a_${count - 1}.`,
    });
  } else if (Math.abs(c2) < 1e-9) {
    // First-order homogeneous a_n = c1 * a_{n-1}
    closedForm = `aₙ = ${formatMathNumber(a0, true)} · (${formatMathNumber(c1, true)})ⁿ`;
    steps.push({
      title: 'First-Order Homogeneous Closed Form',
      detail: `With c₂ = 0, aₙ = c₁·aₙ₋₁ is geometric with ratio r = ${formatMathNumber(c1, true)}.`,
      math: closedForm,
    });
  } else {
    // Characteristic equation: r^2 - c1*r - c2 = 0
    const disc = c1 * c1 + 4 * c2;
    steps.push({
      title: 'Form Characteristic Equation',
      detail: 'Substitute aₙ = rⁿ into aₙ − c₁aₙ₋₁ − c₂aₙ₋₂ = 0.',
      math: `r² − (${formatMathNumber(c1, false)})r − (${formatMathNumber(c2, false)}) = 0  (Δ = ${formatMathNumber(disc, false)})`,
    });

    if (disc > 1e-9) {
      const sqrtD = Math.sqrt(disc);
      const r1 = (c1 + sqrtD) / 2;
      const r2 = (c1 - sqrtD) / 2;
      // Solve alpha + beta = a0, alpha*r1 + beta*r2 = a1
      const alpha = (a1 - a0 * r2) / (r1 - r2);
      const beta = a0 - alpha;

      closedForm = `aₙ = (${formatMathNumber(alpha, true)})·(${formatMathNumber(r1, true)})ⁿ + (${formatMathNumber(beta, true)})·(${formatMathNumber(r2, true)})ⁿ`;
      steps.push({
        title: 'Distinct Real Roots & Initial Constants',
        detail: `Roots r₁ = ${formatMathNumber(r1, true)}, r₂ = ${formatMathNumber(r2, true)}. Solving α + β = ${formatMathNumber(a0, false)} and αr₁ + βr₂ = ${formatMathNumber(a1, false)} gives α = ${formatMathNumber(alpha, true)}, β = ${formatMathNumber(beta, true)}.`,
        math: closedForm,
      });
    } else if (Math.abs(disc) <= 1e-9) {
      const r = c1 / 2;
      const alpha = a0;
      const beta = Math.abs(r) > 1e-9 ? a1 / r - a0 : 0;
      closedForm = `aₙ = (${formatMathNumber(alpha, true)} + ${formatMathNumber(beta, true)}n)·(${formatMathNumber(r, true)})ⁿ`;
      steps.push({
        title: 'Repeated Characteristic Root',
        detail: `Repeated root r = ${formatMathNumber(r, true)}. General form aₙ = (α + βn)rⁿ gives α = ${formatMathNumber(alpha, true)}, β = ${formatMathNumber(beta, true)}.`,
        math: closedForm,
      });
    } else {
      const real = c1 / 2;
      const imag = Math.sqrt(Math.abs(disc)) / 2;
      const mag = Math.hypot(real, imag);
      const theta = Math.atan2(imag, real);
      const A = a0;
      const B = (a1 - A * real) / imag;
      closedForm = `aₙ = (${formatMathNumber(mag, false)})ⁿ · [${formatMathNumber(A, true)}·cos(${formatMathNumber(theta, false)}n) + ${formatMathNumber(B, true)}·sin(${formatMathNumber(theta, false)}n)]`;
      steps.push({
        title: 'Complex Characteristic Roots',
        detail: `Roots r = ${formatMathNumber(real, true)} ± ${formatMathNumber(imag, false)}i with modulus R = ${formatMathNumber(mag, false)}, θ = ${formatMathNumber(theta, false)} rad.`,
        math: closedForm,
      });
    }
  }

  return {
    ok: true,
    formula: 'aₙ = c₁·aₙ₋₁ + c₂·aₙ₋₂ (Characteristic Root Method)',
    steps,
    finalAnswer: closedForm,
    terms: seq.map((v, index) => ({
      index,
      value: formatMathNumber(v, false),
    })),
    closedForm,
  };
}
