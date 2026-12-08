import { formatMathNumber, type SolverOutcome, type SolverStep } from './types';

function fmtVec(v: number[]): string {
  return `(${v.map((n) => formatMathNumber(Math.abs(n) < 1e-9 ? 0 : n, true)).join(', ')})`;
}

function fmtIJK(v: [number, number, number]): string {
  const parts: string[] = [];
  const labels = ['î', 'ĵ', 'k̂'];
  for (let idx = 0; idx < 3; idx++) {
    const val = Math.abs(v[idx]) < 1e-9 ? 0 : v[idx];
    const absStr = formatMathNumber(Math.abs(val), true);
    if (parts.length === 0) {
      parts.push(`${val < 0 ? '−' : ''}${absStr}${labels[idx]}`);
    } else {
      parts.push(` ${val < 0 ? '−' : '+'} ${absStr}${labels[idx]}`);
    }
  }
  return parts.join('');
}

function dotVec(a: number[], b: number[]): number {
  return a.reduce((sum, val, i) => sum + val * (b[i] ?? 0), 0);
}

function normVec(a: number[]): number {
  return Math.sqrt(dotVec(a, a));
}

function cross3(
  a: [number, number, number],
  b: [number, number, number]
): [number, number, number] {
  return [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
}

export interface VectorAdvancedResult extends SolverOutcome {
  dim: 2 | 3;
  dotProduct: string;
  angleDeg: string;
  projectionOnB: string;
  crossProduct: string;
  parallelogramArea: string;
  scalarTriple?: string;
  vectorTriple?: string;
  coplanar?: boolean;
}

export function solveAdvancedVectors(params: {
  dim: 2 | 3;
  a: number[];
  b: number[];
  c?: number[];
  includeThird?: boolean;
}): VectorAdvancedResult {
  const { dim, includeThird = false } = params;
  const va = params.a.slice(0, dim).map((n) => (Number.isFinite(n) ? n : 0));
  const vb = params.b.slice(0, dim).map((n) => (Number.isFinite(n) ? n : 0));
  const vc = (params.c ?? [0, 0, 0])
    .slice(0, dim)
    .map((n) => (Number.isFinite(n) ? n : 0));

  const magA = normVec(va);
  const magB = normVec(vb);
  const dotAB = dotVec(va, vb);

  const dotProducts = va.map((x, idx) => `(${formatMathNumber(x, true)})(${formatMathNumber(vb[idx] ?? 0, true)})`).join(' + ');
  const dotTerms = va.map((x, idx) => formatMathNumber(x * (vb[idx] ?? 0), true)).join(' + ');
  const sqTermsA = va.map((x) => `(${formatMathNumber(x, true)})²`).join(' + ');
  const sqSumA = formatMathNumber(dotVec(va, va), true);
  const sqTermsB = vb.map((x) => `(${formatMathNumber(x, true)})²`).join(' + ');
  const sqSumB = formatMathNumber(dotVec(vb, vb), true);

  const steps: SolverStep[] = [
    {
      title: 'Dot Product (a · b) & Magnitudes ‖a‖, ‖b‖',
      detail: `Multiply corresponding components of a = ${fmtVec(va)} and b = ${fmtVec(vb)}, then compute Euclidean norms.`,
      math: `a · b = ${dotProducts} = ${dotTerms} = ${formatMathNumber(dotAB, true)}${Math.abs(dotAB) < 1e-9 ? '  (Orthogonal)' : ''}\n‖a‖ = √(${sqTermsA}) = √${sqSumA} = ${formatMathNumber(magA, true)}\n‖b‖ = √(${sqTermsB}) = √${sqSumB} = ${formatMathNumber(magB, true)}`,
    },
  ];

  let angleStr = 'Undefined (zero vector)';
  if (magA > 1e-9 && magB > 1e-9) {
    const cosT = Math.max(-1, Math.min(1, dotAB / (magA * magB)));
    const rad = Math.acos(cosT);
    const deg = (rad * 180) / Math.PI;
    angleStr = `${formatMathNumber(deg, true)}° (${formatMathNumber(rad, true)} rad)`;
    steps.push({
      title: 'Angle Between Vectors (θ) & Unit Vector â',
      detail: 'Substitute a · b, ‖a‖, and ‖b‖ into cos θ = (a · b) / (‖a‖ · ‖b‖).',
      math: `cos θ = (${formatMathNumber(dotAB, true)}) / (${formatMathNumber(magA, true)} × ${formatMathNumber(magB, true)}) = ${formatMathNumber(cosT, true)}\nθ = arccos(${formatMathNumber(cosT, true)}) = ${angleStr}\nâ = a / ‖a‖ = ${fmtVec(va)} / ${formatMathNumber(magA, true)} = ${fmtVec(va.map((x) => x / magA))}`,
    });
  }

  let projStr = 'Undefined (b = 0)';
  if (magB > 1e-9) {
    const scale = dotAB / (magB * magB);
    const projVec = vb.map((x) => scale * x);
    const scalarComp = dotAB / magB;
    projStr = fmtVec(projVec);
    steps.push({
      title: 'Scalar & Vector Projection of a onto b',
      detail: 'Substitute a · b and ‖b‖² into comp_b(a) and proj_b(a).',
      math: `comp_b(a) = (a · b) / ‖b‖ = ${formatMathNumber(dotAB, true)} / ${formatMathNumber(magB, true)} = ${formatMathNumber(scalarComp, true)}\nproj_b(a) = ((a · b) / ‖b‖²)·b = (${formatMathNumber(dotAB, true)} / ${sqSumB})·${fmtVec(vb)} = ${projStr}`,
    });
  }

  const a3: [number, number, number] = [va[0] ?? 0, va[1] ?? 0, dim === 3 ? (va[2] ?? 0) : 0];
  const b3: [number, number, number] = [vb[0] ?? 0, vb[1] ?? 0, dim === 3 ? (vb[2] ?? 0) : 0];
  const axb = cross3(a3, b3);
  const paraArea = normVec(axb);
  const crossStr = dim === 3 ? `${fmtVec(axb)}  =  ${fmtIJK(axb)}` : `(${formatMathNumber(axb[2], true)})k̂`;
  const minorI = `(${formatMathNumber(a3[1], true)})(${formatMathNumber(b3[2], true)}) − (${formatMathNumber(a3[2], true)})(${formatMathNumber(b3[1], true)})`;
  const minorJ = `(${formatMathNumber(a3[0], true)})(${formatMathNumber(b3[2], true)}) − (${formatMathNumber(a3[2], true)})(${formatMathNumber(b3[0], true)})`;
  const minorK = `(${formatMathNumber(a3[0], true)})(${formatMathNumber(b3[1], true)}) − (${formatMathNumber(a3[1], true)})(${formatMathNumber(b3[0], true)})`;

  steps.push({
    title: dim === 3 ? 'Cross Product (a × b) & Area of Parallelogram' : '2D Cross Product & Parallelogram Area',
    detail: 'Expand the 3×3 determinant along the first row [î, ĵ, k̂] explicitly.',
    math: `a × b = î[${minorI}] − ĵ[${minorJ}] + k̂[${minorK}]\na × b = ${crossStr}\nArea(Parallelogram) = ‖a × b‖ = ${formatMathNumber(paraArea, true)}  |  Area(Triangle) = ${formatMathNumber(paraArea / 2, true)}`,
  });

  let scalarTripleStr: string | undefined;
  let vectorTripleStr: string | undefined;
  let coplanar: boolean | undefined;

  if (dim === 3 && includeThird) {
    const c3: [number, number, number] = [vc[0] ?? 0, vc[1] ?? 0, vc[2] ?? 0];
    const bxc = cross3(b3, c3);
    const stp = dotVec(a3, bxc);
    coplanar = Math.abs(stp) < 1e-8;
    scalarTripleStr = `${formatMathNumber(stp, true)} (Volume = ${formatMathNumber(Math.abs(stp), true)}, ${coplanar ? 'Coplanar' : 'Non-coplanar'})`;
    const stpDotTerms = a3.map((x, idx) => `(${formatMathNumber(x, true)})(${formatMathNumber(bxc[idx], true)})`).join(' + ');

    steps.push({
      title: 'Scalar Triple Product [a b c] = a · (b × c)',
      detail: `First compute b × c = ${fmtVec(bxc)}, then expand the dot product with a = ${fmtVec(a3)}.`,
      math: `b × c = ${fmtVec(bxc)}\n[a b c] = a · (b × c) = ${stpDotTerms} = ${formatMathNumber(stp, true)}\n${coplanar ? '[a b c] = 0 ⇒ Vectors are Coplanar' : `Volume of parallelepiped = |${formatMathNumber(stp, true)}| = ${formatMathNumber(Math.abs(stp), true)} cubic units`}`,
    });

    const vtp = cross3(a3, bxc);
    const ac = dotVec(a3, c3);
    const ab = dotVec(a3, b3);
    const bacCab = b3.map((bi, i) => ac * bi - ab * c3[i]);
    vectorTripleStr = fmtVec(vtp);

    steps.push({
      title: 'Vector Triple Product a × (b × c) via BAC-CAB Rule',
      detail: 'Compute a · c and a · b explicitly, then substitute into (a · c)b − (a · b)c.',
      math: `a · c = ${formatMathNumber(ac, true)}  |  a · b = ${formatMathNumber(ab, true)}\na × (b × c) = (${formatMathNumber(ac, true)})${fmtVec(b3)} − (${formatMathNumber(ab, true)})${fmtVec(c3)} = ${fmtVec(vtp)}\nMatches BAC-CAB result: ${fmtVec(bacCab)}`,
    });
  }

  const givenList = [
    `Vector a = ${fmtVec(va)} ∈ ℝ^${dim}`,
    `Vector b = ${fmtVec(vb)} ∈ ℝ^${dim}`,
  ];
  if (dim === 3 && includeThird) {
    givenList.push(`Vector c = ${fmtVec(vc)} ∈ ℝ^3`);
  }

  return {
    ok: true,
    classification: dim === 3 && includeThird ? '3D Vectors & Triple Products' : `${dim}D Vector Operations`,
    simplifiedForm: `a·b = ${formatMathNumber(dotAB, true)}`,
    formula:
      dim === 3 && includeThird
        ? 'a·b = Σ aᵢbᵢ,   [a b c] = a·(b×c),   a×(b×c) = (a·c)b − (a·b)c'
        : 'a·b = Σ aᵢbᵢ,   cos θ = (a·b)/(‖a‖‖b‖),   proj_b(a) = ((a·b)/‖b‖²)b,   Area = ‖a × b‖',
    given: givenList,
    steps,
    conclusion:
      dim === 3 && includeThird
        ? `Therefore (∴), a · b = ${formatMathNumber(dotAB, true)}, a × b = ${crossStr}, [a b c] = ${scalarTripleStr}, and a × (b × c) = ${vectorTripleStr}.`
        : `Therefore (∴), a · b = ${formatMathNumber(dotAB, true)}, θ = ${angleStr}, proj_b(a) = ${projStr}, and a × b = ${crossStr} with parallelogram area ${formatMathNumber(paraArea, true)}.`,
    finalAnswer:
      dim === 3 && includeThird
        ? `a·b = ${formatMathNumber(dotAB, true)} · [a b c] = ${scalarTripleStr} · a×(b×c) = ${vectorTripleStr}`
        : `a·b = ${formatMathNumber(dotAB, true)} · θ = ${angleStr} · ‖a×b‖ = ${formatMathNumber(paraArea, true)}`,
    dim,
    dotProduct: formatMathNumber(dotAB, true),
    angleDeg: angleStr,
    projectionOnB: projStr,
    crossProduct: crossStr,
    parallelogramArea: formatMathNumber(paraArea, true),
    scalarTriple: scalarTripleStr,
    vectorTriple: vectorTripleStr,
    coplanar,
  };
}

export interface VectorSpaceResult extends SolverOutcome {
  dim: 2 | 3;
  rank: number;
  isLinearlyIndependent: boolean;
  basisVectors: string[];
  pairwiseOrthogonal: boolean;
  orthogonalBasis: string[];
  orthonormalBasis: string[];
}

export function solveVectorSpaceProperties(params: {
  dim: 2 | 3;
  vectors: number[][];
}): VectorSpaceResult {
  const { dim } = params;
  const vecs = params.vectors.map((v) =>
    Array.from({ length: dim }, (_, i) => (Number.isFinite(v[i]) ? v[i] : 0))
  );
  const k = vecs.length;

  // Build matrix M of size dim x k (columns are vectors)
  const M: number[][] = Array.from({ length: dim }, (_, r) =>
    Array.from({ length: k }, (_, c) => vecs[c][r])
  );

  // Row reduction to find pivots & rank
  const R = M.map((row) => [...row]);
  const pivotCols: number[] = [];
  let pivotRow = 0;
  const rrefNotes: string[] = [];

  for (let col = 0; col < k && pivotRow < dim; col++) {
    let bestRow = pivotRow;
    let bestVal = Math.abs(R[pivotRow][col]);
    for (let r = pivotRow + 1; r < dim; r++) {
      if (Math.abs(R[r][col]) > bestVal) {
        bestVal = Math.abs(R[r][col]);
        bestRow = r;
      }
    }
    if (bestVal < 1e-8) continue;

    if (bestRow !== pivotRow) {
      [R[pivotRow], R[bestRow]] = [R[bestRow], R[pivotRow]];
      rrefNotes.push(`Swap R${pivotRow + 1} ↔ R${bestRow + 1}`);
    }

    const pv = R[pivotRow][col];
    for (let c = col; c < k; c++) R[pivotRow][c] /= pv;

    for (let r = pivotRow + 1; r < dim; r++) {
      const factor = R[r][col];
      if (Math.abs(factor) > 1e-9) {
        for (let c = col; c < k; c++) {
          R[r][c] -= factor * R[pivotRow][c];
        }
        rrefNotes.push(`R${r + 1} ← R${r + 1} − (${formatMathNumber(factor, true)})R${pivotRow + 1}`);
      }
    }
    pivotCols.push(col);
    pivotRow++;
  }

  const rank = pivotCols.length;
  const isLI = rank === k;
  const basisVectors = pivotCols.map((idx) => `v${idx + 1} = ${fmtVec(vecs[idx])}`);
  const linComboLHS = vecs.map((v, idx) => `c${idx + 1}${fmtVec(v)}`).join(' + ');
  const scalarEqs = Array.from({ length: dim }, (_, r) => {
    const terms = vecs.map((v, idx) => `(${formatMathNumber(v[r], true)})c${idx + 1}`).join(' + ');
    return `${terms} = 0`;
  }).join('\n');

  const steps: SolverStep[] = [
    {
      title: 'Set Up Homogeneous System c₁v₁ + c₂v₂ + ... = 0 & Row Reduce',
      detail:
        rrefNotes.length > 0
          ? `Write ${linComboLHS} = 0 as component equations and reduce column matrix M to Row Echelon Form (${rrefNotes.join('; ')}).`
          : `Write ${linComboLHS} = 0 as component equations. The column matrix M is already in Row Echelon Form.`,
      math: `${scalarEqs}\nPivot columns: {${pivotCols.map((c) => `v${c + 1}`).join(', ') || 'None'}}  ⇒  rank(M) = ${rank}`,
    },
    {
      title: 'Determine Linear Independence, Basis & Dimension',
      detail: isLI
        ? `Because rank(M) = ${rank} equals the number of vectors (${k}), the only solution is c₁ = ... = c${k} = 0.`
        : `Because rank(M) = ${rank} < ${k}, there is at least one free variable giving a nontrivial solution c₁v₁ + ... + c${k}v${k} = 0.`,
      math: `${isLI ? 'Linearly Independent' : 'Linearly Dependent'}  |  dim(Span) = ${rank}\nBasis = { ${basisVectors.join(', ') || '∅'} }`,
    },
  ];

  // Check pairwise orthogonality of original vectors
  const dotPairs: string[] = [];
  let pairwiseOrthogonal = true;
  for (let i = 0; i < k; i++) {
    for (let j = i + 1; j < k; j++) {
      const d = dotVec(vecs[i], vecs[j]);
      if (Math.abs(d) > 1e-7) pairwiseOrthogonal = false;
      const dotExp = vecs[i]
        .map((x, idx) => `(${formatMathNumber(x, true)})(${formatMathNumber(vecs[j][idx], true)})`)
        .join(' + ');
      dotPairs.push(`v${i + 1}·v${j + 1} = ${dotExp} = ${formatMathNumber(d, true)}`);
    }
  }

  steps.push({
    title: 'Check Pairwise Orthogonality (vᵢ · vⱼ = 0)',
    detail: pairwiseOrthogonal
      ? 'Compute every dot product vᵢ · vⱼ explicitly; all equal 0, so vectors are mutually orthogonal.'
      : 'Compute every dot product vᵢ · vⱼ explicitly; at least one non-zero dot product proves non-orthogonality.',
    math: dotPairs.join('\n') || 'Single vector',
  });

  // Gram-Schmidt Orthogonalization
  const orthoList: number[][] = [];
  const gsLogs: string[] = [];

  for (let i = 0; i < k; i++) {
    let u = [...vecs[i]];
    const projTerms: string[] = [];
    for (let j = 0; j < orthoList.length; j++) {
      const uj = orthoList[j];
      const denom = dotVec(uj, uj);
      if (denom > 1e-10) {
        const numer = dotVec(vecs[i], uj);
        const coeff = numer / denom;
        if (Math.abs(coeff) > 1e-9) {
          projTerms.push(`(${formatMathNumber(numer, true)} / ${formatMathNumber(denom, true)})u${j + 1}`);
        }
        u = u.map((val, r) => val - coeff * uj[r]);
      }
    }
    const magU = normVec(u);
    if (magU > 1e-7) {
      orthoList.push(u);
      gsLogs.push(
        `u${orthoList.length} = v${i + 1}${projTerms.length > 0 ? ` − ${projTerms.join(' − ')}` : ''} = ${fmtVec(u)}`
      );
    } else {
      gsLogs.push(`v${i + 1} reduces to 0 (linearly dependent — skipped)`);
    }
  }

  const orthogonalBasis = orthoList.map((u, idx) => `u${idx + 1} = ${fmtVec(u)}`);
  const orthonormalBasis = orthoList.map((u, idx) => {
    const m = normVec(u);
    return `e${idx + 1} = ${fmtVec(u)} / ${formatMathNumber(m, true)} = ${fmtVec(u.map((x) => x / m))}`;
  });

  steps.push({
    title: 'Gram-Schmidt Orthogonalization & Normalization',
    detail: 'Subtract orthogonal projections iteratively and divide each uₖ by ‖uₖ‖.',
    math: [
      ...gsLogs,
      orthonormalBasis.length > 0
        ? `Orthonormal Basis: ${orthonormalBasis.join('  |  ')}`
        : 'Zero subspace {0}',
    ].join('\n'),
  });

  return {
    ok: true,
    classification: `${isLI ? 'Linearly Independent' : 'Linearly Dependent'} · dim = ${rank}`,
    simplifiedForm: `Span dim = ${rank} in ℝ^${dim}`,
    formula: 'c₁v₁ + ... + cₖvₖ = 0;   uₖ = vₖ − Σ ((vₖ·uⱼ)/(uⱼ·uⱼ))uⱼ,   eₖ = uₖ/‖uₖ‖',
    given: vecs.map((v, idx) => `Vector v${idx + 1} = ${fmtVec(v)} ∈ ℝ^${dim}`),
    steps,
    conclusion: `Therefore (∴), the vectors are ${
      isLI ? 'Linearly Independent' : 'Linearly Dependent'
    } with dim(Span) = ${rank}, basis {${basisVectors.join(', ') || '∅'}}, and Gram-Schmidt orthogonal basis {${orthogonalBasis.join(', ') || '∅'}}.`,
    finalAnswer: `${isLI ? 'Linearly Independent' : 'Linearly Dependent'} · dim(Span) = ${rank} · Orthogonal Basis: {${orthogonalBasis.join(', ')}}`,
    dim,
    rank,
    isLinearlyIndependent: isLI,
    basisVectors,
    pairwiseOrthogonal,
    orthogonalBasis,
    orthonormalBasis,
  };
}
