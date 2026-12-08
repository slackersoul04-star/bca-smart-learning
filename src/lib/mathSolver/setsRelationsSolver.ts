import type { SolverOutcome, SolverStep } from './types';

export interface SetOpsResult extends SolverOutcome {
  setA: string[];
  setB: string[];
  union: string[];
  intersection: string[];
  diffAB: string[];
  diffBA: string[];
  symDiff: string[];
  powerSetSizeA: number;
  powerSetSizeB: number;
  cartesianCount: number;
  cartesianPairs?: string[];
  powerSetA?: string[];
  complementA?: string[];
}

export interface RelationCheckResult extends SolverOutcome {
  domain: string[];
  pairs: Array<[string, string]>;
  reflexive: boolean;
  irreflexive: boolean;
  symmetric: boolean;
  antisymmetric: boolean;
  transitive: boolean;
  isEquivalence: boolean;
  isPartialOrder: boolean;
  equivalenceClasses?: string[];
}

export function parseSetInput(raw: string): string[] {
  const cleaned = raw.replace(/^\{|\}$/g, '').trim();
  if (!cleaned) return [];
  return Array.from(
    new Set(
      cleaned
        .split(/[\s,;]+/)
        .map((s) => s.trim())
        .filter(Boolean)
    )
  );
}

function formatSet(items: string[]): string {
  return items.length > 0 ? `{${items.join(', ')}}` : '∅';
}

export function solveSetOperations(
  rawA: string,
  rawB: string,
  rawUniversal = ''
): SetOpsResult {
  const setA = parseSetInput(rawA);
  const setB = parseSetInput(rawB);
  const universal = parseSetInput(rawUniversal);

  if (setA.length === 0 && setB.length === 0) {
    return {
      ok: false,
      error: 'Enter elements for at least one set (e.g. 1, 2, 3, 4).',
      steps: [],
      finalAnswer: '',
      setA: [],
      setB: [],
      union: [],
      intersection: [],
      diffAB: [],
      diffBA: [],
      symDiff: [],
      powerSetSizeA: 1,
      powerSetSizeB: 1,
      cartesianCount: 0,
    };
  }

  const mapA = new Set(setA);
  const mapB = new Set(setB);

  const union = Array.from(new Set([...setA, ...setB]));
  const intersection = setA.filter((x) => mapB.has(x));
  const diffAB = setA.filter((x) => !mapB.has(x));
  const diffBA = setB.filter((x) => !mapA.has(x));
  const symDiff = [...diffAB, ...diffBA];
  const powerSetSizeA = Math.pow(2, setA.length);
  const powerSetSizeB = Math.pow(2, setB.length);
  const cartesianCount = setA.length * setB.length;

  let powerSetA: string[] | undefined;
  if (setA.length <= 4) {
    powerSetA = [];
    const total = 1 << setA.length;
    for (let mask = 0; mask < total; mask++) {
      const subset: string[] = [];
      for (let i = 0; i < setA.length; i++) {
        if ((mask >> i) & 1) subset.push(setA[i]);
      }
      powerSetA.push(formatSet(subset));
    }
  }

  const complementA =
    universal.length > 0
      ? universal.filter((x) => !mapA.has(x))
      : undefined;

  let cartesianPairs: string[] | undefined;
  if (cartesianCount > 0 && cartesianCount <= 36) {
    cartesianPairs = [];
    for (const a of setA) {
      for (const b of setB) {
        cartesianPairs.push(`(${a}, ${b})`);
      }
    }
  }

  const steps: SolverStep[] = [
    {
      title: 'Normalize Input Sets (Remove Duplicates)',
      detail: `|A| = ${setA.length}, |B| = ${setB.length}${universal.length > 0 ? `, |U| = ${universal.length}` : ''}.`,
      math: `A = ${formatSet(setA)}   |   B = ${formatSet(setB)}`,
    },
    {
      title: 'Union (A ∪ B)',
      detail: 'All distinct elements belonging to A or B (or both).',
      math: `A ∪ B = ${formatSet(union)}  (|A ∪ B| = ${union.length})`,
    },
    {
      title: 'Intersection (A ∩ B)',
      detail: 'Elements present in both A and B.',
      math: `A ∩ B = ${formatSet(intersection)}  (|A ∩ B| = ${intersection.length})`,
    },
    {
      title: 'Set Differences (A − B and B − A)',
      detail: 'Elements in one set that do not belong to the other.',
      math: `A − B = ${formatSet(diffAB)}   |   B − A = ${formatSet(diffBA)}`,
    },
    {
      title: 'Symmetric Difference (A Δ B)',
      detail: 'Elements in either A or B, but not in both: (A − B) ∪ (B − A).',
      math: `A Δ B = ${formatSet(symDiff)}`,
    },
    {
      title: 'Power Set Size & Cartesian Product Cardinality',
      detail: `|P(A)| = 2^|A| = 2^${setA.length} = ${powerSetSizeA}; |P(B)| = 2^${setB.length} = ${powerSetSizeB}; |A × B| = |A| × |B| = ${cartesianCount}.`,
      math: powerSetA
        ? `P(A) = { ${powerSetA.join(', ')} }`
        : `|P(A)| = ${powerSetSizeA}, |A × B| = ${cartesianCount}`,
    },
  ];

  if (complementA) {
    steps.push({
      title: 'Complement of A (A′ = U − A)',
      detail: 'Elements in Universal Set U not in A.',
      math: `A′ = ${formatSet(complementA)}`,
    });
  }

  return {
    ok: true,
    formula: 'Set Algebra: A ∪ B, A ∩ B, A − B, A Δ B, |P(A)| = 2ⁿ',
    given: [
      `Set A = ${formatSet(setA)}`,
      `Set B = ${formatSet(setB)}`,
      ...(universal.length > 0 ? [`Universal Set U = ${formatSet(universal)}`] : []),
    ],
    steps,
    conclusion: `Therefore (∴), A ∪ B = ${formatSet(union)}, A ∩ B = ${formatSet(intersection)}, A − B = ${formatSet(diffAB)}, A Δ B = ${formatSet(symDiff)}, and |P(A)| = ${powerSetSizeA}.`,
    finalAnswer: `A ∪ B = ${formatSet(union)} · A ∩ B = ${formatSet(intersection)} · |P(A)| = ${powerSetSizeA}`,
    setA,
    setB,
    union,
    intersection,
    diffAB,
    diffBA,
    symDiff,
    powerSetSizeA,
    powerSetSizeB,
    cartesianCount,
    cartesianPairs,
    powerSetA,
    complementA,
  };
}

export function parseOrderedPairs(raw: string): Array<[string, string]> {
  const pairs: Array<[string, string]> = [];
  const matches = Array.from(
    raw.matchAll(/\(\s*([^(),;\s]+)\s*,\s*([^(),;\s]+)\s*\)/g)
  );
  for (const m of matches) {
    pairs.push([m[1].trim(), m[2].trim()]);
  }
  return pairs;
}

export function solveRelationProperties(
  rawSetS: string,
  rawPairs: string
): RelationCheckResult {
  const pairs = parseOrderedPairs(rawPairs);
  if (pairs.length === 0 && !rawPairs.trim()) {
    return {
      ok: false,
      error:
        'Enter ordered pairs like (1,1), (1,2), (2,1), (2,2) to check relation properties.',
      steps: [],
      finalAnswer: '',
      domain: [],
      pairs: [],
      reflexive: false,
      irreflexive: false,
      symmetric: false,
      antisymmetric: false,
      transitive: false,
      isEquivalence: false,
      isPartialOrder: false,
    };
  }

  if (rawPairs.trim() && pairs.length === 0) {
    return {
      ok: false,
      error:
        'Could not find valid ordered pairs. Format pairs as (a, b), e.g. (1,1), (1,2), (2,2).',
      steps: [],
      finalAnswer: '',
      domain: [],
      pairs: [],
      reflexive: false,
      irreflexive: false,
      symmetric: false,
      antisymmetric: false,
      transitive: false,
      isEquivalence: false,
      isPartialOrder: false,
    };
  }

  const parsedSet = parseSetInput(rawSetS);
  const inferredElements = Array.from(
    new Set(pairs.flatMap(([a, b]) => [a, b]))
  );
  const domain =
    parsedSet.length > 0
      ? Array.from(new Set([...parsedSet, ...inferredElements]))
      : inferredElements;

  // Deduplicate pairs
  const pairSet = new Set<string>();
  const uniquePairs: Array<[string, string]> = [];
  for (const [a, b] of pairs) {
    const key = `${a}:::${b}`;
    if (!pairSet.has(key)) {
      pairSet.add(key);
      uniquePairs.push([a, b]);
    }
  }
  const hasPair = (a: string, b: string) => pairSet.has(`${a}:::${b}`);

  // 1. Reflexive & Irreflexive
  const missingReflexive = domain.filter((x) => !hasPair(x, x));
  const presentSelfPairs = domain.filter((x) => hasPair(x, x));
  const reflexive = domain.length > 0 && missingReflexive.length === 0;
  const irreflexive = presentSelfPairs.length === 0;

  // 2. Symmetric
  const missingSymmetric: string[] = [];
  for (const [a, b] of uniquePairs) {
    if (!hasPair(b, a)) {
      missingSymmetric.push(`(${a},${b}) ∈ R but (${b},${a}) ∉ R`);
    }
  }
  const symmetric = missingSymmetric.length === 0;

  // 3. Antisymmetric
  const antisymViolations: string[] = [];
  for (const [a, b] of uniquePairs) {
    if (a !== b && hasPair(b, a)) {
      antisymViolations.push(`(${a},${b}) and (${b},${a}) both in R with ${a} ≠ ${b}`);
    }
  }
  const antisymmetric = antisymViolations.length === 0;

  // 4. Transitive
  const missingTransitive: string[] = [];
  for (const [a, b] of uniquePairs) {
    for (const [b2, c] of uniquePairs) {
      if (b === b2 && !hasPair(a, c)) {
        missingTransitive.push(`(${a},${b}),(${b},${c}) ∈ R ⇒ (${a},${c}) missing`);
      }
    }
  }
  const transitive = missingTransitive.length === 0;

  const isEquivalence = reflexive && symmetric && transitive;
  const isPartialOrder = reflexive && antisymmetric && transitive;

  let equivalenceClasses: string[] | undefined;
  if (isEquivalence) {
    const seen = new Set<string>();
    equivalenceClasses = [];
    for (const x of domain) {
      if (seen.has(x)) continue;
      const cls = domain.filter((y) => hasPair(x, y));
      for (const y of cls) seen.add(y);
      equivalenceClasses.push(`[${x}] = ${formatSet(cls)}`);
    }
  }

  const symPairsChecked = uniquePairs
    .filter(([a, b]) => hasPair(b, a))
    .slice(0, 6)
    .map(([a, b]) => `(${a},${b}) ∈ R ⇒ (${b},${a}) ∈ R`);

  const steps: SolverStep[] = [
    {
      title: 'Base Set S and Relation R',
      detail: `Checking properties on S = ${formatSet(domain)} with |R| = ${uniquePairs.length} ordered pair(s).`,
      math: `R = { ${uniquePairs.map(([a, b]) => `(${a},${b})`).join(', ')} }`,
    },
    {
      title: `Reflexive: ${reflexive ? 'Yes' : 'No'} | Irreflexive: ${irreflexive ? 'Yes' : 'No'}`,
      detail: reflexive
        ? `Every element x ∈ S satisfies (x, x) ∈ R.`
        : `Counterexample: ${missingReflexive[0]} ∈ S, yet (${missingReflexive[0]}, ${missingReflexive[0]}) ∉ R. ${irreflexive ? 'No self-pairs (x,x) exist in R, so R is Irreflexive.' : `Contains self-pair(s) ${presentSelfPairs.map((x) => `(${x},${x})`).join(', ')}, so R is neither reflexive nor irreflexive.`}`,
      math: reflexive
        ? `Checked ∀ x ∈ S: ${domain.map((x) => `(${x},${x}) ∈ R`).join(', ')}  ⇒  Reflexive Holds`
        : `Missing self-pair(s): ${missingReflexive.map((x) => `(${x},${x}) ∉ R`).join(', ')}`,
    },
    {
      title: `Symmetric: ${symmetric ? 'Yes' : 'No'}`,
      detail: symmetric
        ? 'For every (a, b) ∈ R, the reverse pair (b, a) is also in R.'
        : `Counterexample: ${missingSymmetric[0]}.`,
      math: symmetric
        ? `${symPairsChecked.join(', ') || 'Vacuously true'}  ⇒  Symmetric Holds`
        : `${missingSymmetric[0]}  ⇒  Symmetric Fails`,
    },
    {
      title: `Antisymmetric: ${antisymmetric ? 'Yes' : 'No'}`,
      detail: antisymmetric
        ? 'No distinct elements a ≠ b have both (a, b) ∈ R and (b, a) ∈ R.'
        : `Counterexample: ${antisymViolations[0]}.`,
      math: antisymmetric
        ? '∀ a ≠ b in S, not both (a,b) ∈ R and (b,a) ∈ R  ⇒  Antisymmetric Holds'
        : `${antisymViolations[0]}  ⇒  Antisymmetric Fails`,
    },
    {
      title: `Transitive: ${transitive ? 'Yes' : 'No'}`,
      detail: transitive
        ? 'Whenever (a, b) ∈ R and (b, c) ∈ R, the shortcut pair (a, c) is also in R.'
        : `Counterexample: ${missingTransitive[0]}.`,
      math: transitive
        ? 'All chains (a,b), (b,c) ∈ R satisfy (a,c) ∈ R  ⇒  Transitive Holds'
        : `${missingTransitive[0]}  ⇒  Transitive Fails`,
    },
  ];

  if (equivalenceClasses) {
    steps.push({
      title: 'Equivalence Relation & Partition Classes',
      detail: 'R is Reflexive, Symmetric, and Transitive — therefore an Equivalence Relation.',
      math: equivalenceClasses.join('\n'),
    });
  } else if (isPartialOrder) {
    steps.push({
      title: 'Partial Order Relation (Poset)',
      detail: 'R is Reflexive, Antisymmetric, and Transitive — therefore a Partial Order on S.',
    });
  }

  const tags: string[] = [];
  if (reflexive) tags.push('Reflexive');
  if (irreflexive) tags.push('Irreflexive');
  if (symmetric) tags.push('Symmetric');
  if (antisymmetric) tags.push('Antisymmetric');
  if (transitive) tags.push('Transitive');

  const summaryClass = isEquivalence
    ? 'Equivalence Relation'
    : isPartialOrder
      ? 'Partial Order'
      : tags.length > 0
        ? tags.join(', ')
        : 'None of R/S/A/T hold';

  return {
    ok: true,
    formula: 'Reflexive: ∀x∈S, (x,x)∈R;  Symmetric: (a,b)∈R ⇒ (b,a)∈R;  Antisymmetric: (a,b),(b,a)∈R ⇒ a=b;  Transitive: (a,b),(b,c)∈R ⇒ (a,c)∈R',
    given: [
      `Base Set S = ${formatSet(domain)}`,
      `Relation R = { ${uniquePairs.map(([a, b]) => `(${a},${b})`).join(', ')} }`,
    ],
    steps,
    conclusion: `Therefore (∴), R is ${summaryClass} (${[
      `Reflexive: ${reflexive ? 'Yes' : 'No'}`,
      `Symmetric: ${symmetric ? 'Yes' : 'No'}`,
      `Antisymmetric: ${antisymmetric ? 'Yes' : 'No'}`,
      `Transitive: ${transitive ? 'Yes' : 'No'}`,
    ].join(', ')}).`,
    finalAnswer: summaryClass,
    domain,
    pairs: uniquePairs,
    reflexive,
    irreflexive,
    symmetric,
    antisymmetric,
    transitive,
    isEquivalence,
    isPartialOrder,
    equivalenceClasses,
  };
}

export interface FunctionCheckResult extends SolverOutcome {
  domain: string[];
  codomain: string[];
  range: string[];
  pairs: Array<[string, string]>;
  isValidFunction: boolean;
  injective: boolean;
  surjective: boolean;
  bijective: boolean;
}

export function solveFunctionProperties(
  rawDomainA: string,
  rawCodomainB: string,
  rawMappings: string
): FunctionCheckResult {
  const emptyFail = (msg: string): FunctionCheckResult => ({
    ok: false,
    error: msg,
    steps: [],
    finalAnswer: '',
    domain: [],
    codomain: [],
    range: [],
    pairs: [],
    isValidFunction: false,
    injective: false,
    surjective: false,
    bijective: false,
  });

  const pairs = parseOrderedPairs(rawMappings);
  if (pairs.length === 0) {
    return emptyFail(
      'Enter mapping pairs f = {(a, b), ...}, e.g. (1,a), (2,b), (3,c).'
    );
  }

  const parsedA = parseSetInput(rawDomainA);
  const parsedB = parseSetInput(rawCodomainB);
  const domain =
    parsedA.length > 0
      ? parsedA
      : Array.from(new Set(pairs.map(([a]) => a)));
  const codomain =
    parsedB.length > 0
      ? parsedB
      : Array.from(new Set(pairs.map(([, b]) => b)));

  const domainSet = new Set(domain);
  const codomainSet = new Set(codomain);

  // Check well-definedness of f: A -> B
  const outputsByInput = new Map<string, string[]>();
  const invalidMembership: string[] = [];
  for (const [x, y] of pairs) {
    if (!domainSet.has(x)) invalidMembership.push(`${x} ∉ A`);
    if (!codomainSet.has(y)) invalidMembership.push(`${y} ∉ B`);
    const list = outputsByInput.get(x) ?? [];
    if (!list.includes(y)) list.push(y);
    outputsByInput.set(x, list);
  }

  const unmappedInputs = domain.filter((x) => !outputsByInput.has(x));
  const multiMappedInputs = Array.from(outputsByInput.entries()).filter(
    ([, outs]) => outs.length > 1
  );

  const isValidFunction =
    invalidMembership.length === 0 &&
    unmappedInputs.length === 0 &&
    multiMappedInputs.length === 0;

  const steps: SolverStep[] = [
    {
      title: 'Verify Well-Defined Function f: A → B',
      detail: isValidFunction
        ? `Every element in A = ${formatSet(domain)} maps to a unique element in B = ${formatSet(codomain)}.`
        : [
            invalidMembership.length > 0
              ? `Out-of-set element(s): ${invalidMembership.join(', ')}.`
              : '',
            unmappedInputs.length > 0
              ? `Unmapped domain element(s): ${unmappedInputs.join(', ')}.`
              : '',
            multiMappedInputs.length > 0
              ? `Multiple outputs for: ${multiMappedInputs.map(([k, v]) => `${k}→{${v.join(',')}}`).join(', ')}.`
              : '',
          ]
            .filter(Boolean)
            .join(' '),
      math: `f = { ${pairs.map(([a, b]) => `(${a}, ${b})`).join(', ')} }`,
    },
  ];

  if (!isValidFunction) {
    return {
      ok: true,
      classification: 'Not a Valid Function',
      simplifiedForm: 'Fails function definition',
      formula: 'Every x ∈ A must map to exactly one y ∈ B',
      steps,
      finalAnswer: 'Not a valid function from A to B',
      domain,
      codomain,
      range: Array.from(new Set(pairs.map(([, b]) => b))),
      pairs,
      isValidFunction: false,
      injective: false,
      surjective: false,
      bijective: false,
    };
  }

  // Check Injective (One-to-One)
  const inputsByOutput = new Map<string, string[]>();
  for (const x of domain) {
    const y = (outputsByInput.get(x) ?? [])[0];
    const list = inputsByOutput.get(y) ?? [];
    list.push(x);
    inputsByOutput.set(y, list);
  }

  const collisions = Array.from(inputsByOutput.entries()).filter(
    ([, ins]) => ins.length > 1
  );
  const injective = collisions.length === 0;

  const range = Array.from(inputsByOutput.keys());
  const rangeSet = new Set(range);
  const unreachedCodomain = codomain.filter((b) => !rangeSet.has(b));
  const surjective = unreachedCodomain.length === 0;
  const bijective = injective && surjective;

  steps.push({
    title: `Injective (One-to-One): ${injective ? 'Yes' : 'No'}`,
    detail: injective
      ? 'Distinct inputs in A map to distinct outputs in B (no output repeats).'
      : `Counterexample: ${collisions.map(([y, ins]) => `f(${ins.join(') = f(')}) = ${y} while ${ins[0]} ≠ ${ins[1]}`).join('; ')}.`,
    math: injective
      ? `${domain.map((x) => `f(${x})=${(outputsByInput.get(x) ?? [])[0]}`).join(', ')} (all distinct outputs)  ⇒  Injective Holds`
      : `${collisions.map(([y, ins]) => `f(${ins[0]}) = f(${ins[1]}) = ${y}`).join('; ')}  ⇒  Not Injective`,
  });

  steps.push({
    title: `Surjective (Onto): ${surjective ? 'Yes' : 'No'}`,
    detail: surjective
      ? `Every element y ∈ B has a pre-image x ∈ A, so Range(f) = Codomain B.`
      : `Counterexample: Element(s) ${unreachedCodomain.join(', ')} ∈ B have no pre-image in A.`,
    math: `Range(f) = ${formatSet(range)} ${surjective ? '=' : '≠'} B = ${formatSet(codomain)}  ⇒  ${surjective ? 'Surjective Holds' : 'Not Surjective'}`,
  });

  steps.push({
    title: `Bijective (One-to-One & Onto): ${bijective ? 'Yes' : 'No'}`,
    detail: bijective
      ? 'Both Injective and Surjective hold, so f is a Bijection (invertible f⁻¹ exists).'
      : 'A bijection requires both Injective and Surjective properties to hold.',
  });

  const label = bijective
    ? 'Bijective (Injective + Surjective)'
    : injective
      ? 'Injective Only (One-to-One, Into)'
      : surjective
        ? 'Surjective Only (Many-to-One, Onto)'
        : 'Neither Injective nor Surjective (Many-to-One, Into)';

  return {
    ok: true,
    classification: label,
    simplifiedForm: `|A|=${domain.length}, |B|=${codomain.length}, |Range|=${range.length}`,
    formula: 'Injective (1-1) + Surjective (Onto) ⇔ Bijective',
    given: [
      `Domain A = ${formatSet(domain)}`,
      `Codomain B = ${formatSet(codomain)}`,
      `Mapping f = { ${pairs.map(([a, b]) => `(${a}, ${b})`).join(', ')} }`,
    ],
    steps,
    conclusion: `Therefore (∴), f is ${label}.`,
    finalAnswer: label,
    domain,
    codomain,
    range,
    pairs,
    isValidFunction: true,
    injective,
    surjective,
    bijective,
  };
}
