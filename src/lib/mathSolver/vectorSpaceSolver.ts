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

  const steps: SolverStep[] = [
    {
      title: 'Dot Product (a · b) & Magnitudes',
      detail: `a = ${fmtVec(va)},  b = ${fmtVec(vb)}. Compute Σ aᵢbᵢ and Euclidean norms √(Σ aᵢ²).`,
      math: `a · b = ${formatMathNumber(dotAB, true)}   |   ‖a‖ = ${formatMathNumber(magA, true)}   |   ‖b‖ = ${formatMathNumber(magB, true)}${Math.abs(dotAB) < 1e-9 ? '  (Orthogonal!)' : ''}`,
    },
  ];

  let angleStr = 'Undefined (zero vector)';
  if (magA > 1e-9 && magB > 1e-9) {
    const cosT = Math.max(-1, Math.min(1, dotAB / (magA * magB)));
    const rad = Math.acos(cosT);
    const deg = (rad * 180) / Math.PI;
    angleStr = `${formatMathNumber(deg, true)}° (${formatMathNumber(rad, true)} rad)`;
    steps.push({
      title: 'Angle Between Vectors & Unit Vector â',
      detail: `cos θ = (a·b) / (‖a‖·‖b‖) = ${formatMathNumber(cosT, true)};  â = a / ‖a‖.`,
      math: `θ = ${angleStr}   |   â = ${fmtVec(va.map((x) => x / magA))}`,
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
      detail: `comp_b(a) = (a·b)/‖b‖ = ${formatMathNumber(scalarComp, true)};  proj_b(a) = ((a·b)/‖b‖²)·b.`,
      math: `proj_b(a) = ${formatMathNumber(scale, true)} · ${fmtVec(vb)} = ${projStr}`,
    });
  }

  const a3: [number, number, number] = [va[0] ?? 0, va[1] ?? 0, dim === 3 ? (va[2] ?? 0) : 0];
  const b3: [number, number, number] = [vb[0] ?? 0, vb[1] ?? 0, dim === 3 ? (vb[2] ?? 0) : 0];
  const axb = cross3(a3, b3);
  const paraArea = normVec(axb);
  const crossStr = dim === 3 ? `${fmtVec(axb)}  =  ${fmtIJK(axb)}` : `(${formatMathNumber(axb[2], true)})k̂`;

  steps.push({
    title: dim === 3 ? 'Cross Product (a × b) & Area of Parallelogram' : '2D Cross Product & Parallelogram Area',
    detail: `Area of parallelogram = ‖a × b‖ = ${formatMathNumber(paraArea, true)};  Triangle area = ½‖a × b‖ = ${formatMathNumber(paraArea / 2, true)}.`,
    math: `a × b = ${crossStr}   |   Area = ${formatMathNumber(paraArea, true)}`,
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

    steps.push({
      title: 'Scalar Triple Product [a b c] = a · (b × c)',
      detail: `First compute b × c = ${fmtVec(bxc)}, then take dot product with a = ${fmtVec(a3)}. Volume of parallelepiped = |[a b c]|.`,
      math: `[a b c] = ${formatMathNumber(stp, true)}  ⇒  ${coplanar ? 'Vectors are Coplanar ([a b c] = 0)' : `Volume = ${formatMathNumber(Math.abs(stp), true)} cubic units`}`,
    });

    const vtp = cross3(a3, bxc);
    const ac = dotVec(a3, c3);
    const ab = dotVec(a3, b3);
    const bacCab = b3.map((bi, i) => ac * bi - ab * c3[i]);
    vectorTripleStr = fmtVec(vtp);

    steps.push({
      title: 'Vector Triple Product a × (b × c) via BAC-CAB Rule',
      detail: `a × (b × c) = (a·c)b − (a·b)c = (${formatMathNumber(ac, true)})·b − (${formatMathNumber(ab, true)})·c.`,
      math: `a × (b × c) = ${fmtVec(vtp)}  (Matches BAC-CAB: ${fmtVec(bacCab)})`,
    });
  }

  return {
    ok: true,
    classification: dim === 3 && includeThird ? '3D Vectors & Triple Products' : `${dim}D Vector Operations`,
    simplifiedForm: `a·b = ${formatMathNumber(dotAB, true)}`,
    formula:
      dim === 3 && includeThird
        ? '[a b c] = a·(b×c),   a×(b×c) = (a·c)b − (a·b)c'
        : 'proj_b(a) = ((a·b)/‖b‖²)b,   Area = ‖a × b‖',
    steps,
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

  const steps: SolverStep[] = [
    {
      title: 'Form Column Matrix & Reduce to Row Echelon Form (REF)',
      detail:
        rrefNotes.length > 0
          ? `Operations: ${rrefNotes.join('  |  ')}`
          : 'Matrix is already in Row Echelon Form.',
      math: `Pivot columns: {${pivotCols.map((c) => `v${c + 1}`).join(', ') || 'None'}}  ⇒  rank(M) = ${rank}`,
    },
    {
      title: 'Test Linear Independence & Find Basis / Dimension',
      detail: isLI
        ? `All ${k} vector(s) are pivot columns (rank = ${rank} = ${k}), so no nontrivial linear combination equals 0.`
        : `rank = ${rank} < ${k} vectors, so at least one vector is a linear combination of earlier vectors.`,
      math: `${isLI ? 'Linearly Independent' : 'Linearly Dependent'}  |  dim(Span) = ${rank}  |  Basis = {${basisVectors.join(', ') || '∅'}}`,
    },
  ];

  // Check pairwise orthogonality of original vectors
  const dotPairs: string[] = [];
  let pairwiseOrthogonal = true;
  for (let i = 0; i < k; i++) {
    for (let j = i + 1; j < k; j++) {
      const d = dotVec(vecs[i], vecs[j]);
      if (Math.abs(d) > 1e-7) pairwiseOrthogonal = false;
      dotPairs.push(`v${i + 1}·v${j + 1} = ${formatMathNumber(d, true)}`);
    }
  }

  steps.push({
    title: 'Check Pairwise Orthogonality',
    detail: pairwiseOrthogonal
      ? 'Every pair of vectors has dot product 0 — the input vectors are mutually orthogonal.'
      : 'Non-zero dot product(s) found — vectors are not mutually orthogonal.',
    math: dotPairs.join('   |   ') || 'Single vector',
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
        const coeff = dotVec(vecs[i], uj) / denom;
        if (Math.abs(coeff) > 1e-9) {
          projTerms.push(`(${formatMathNumber(coeff, true)})u${j + 1}`);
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
      gsLogs.push(`v${i + 1} reduces to 0 (dependent — skipped)`);
    }
  }

  const orthogonalBasis = orthoList.map((u, idx) => `u${idx + 1} = ${fmtVec(u)}`);
  const orthonormalBasis = orthoList.map((u, idx) => {
    const m = normVec(u);
    return `e${idx + 1} = ${fmtVec(u.map((x) => x / m))}`;
  });

  steps.push({
    title: 'Gram-Schmidt Orthogonalization & Normalization',
    detail: gsLogs.join('  |  '),
    math:
      orthonormalBasis.length > 0
        ? `Orthonormal Basis: { ${orthonormalBasis.join(',  ')} }`
        : 'Zero subspace {0}',
  });

  return {
    ok: true,
    classification: `${isLI ? 'Linearly Independent' : 'Linearly Dependent'} · dim = ${rank}`,
    simplifiedForm: `Span dim = ${rank} in ℝ${dim === 2 ? '²' : '³'}`,
    formula: 'uₖ = vₖ − Σ ((vₖ·uⱼ)/(uⱼ·uⱼ)) uⱼ,   eₖ = uₖ / ‖uₖ‖',
    steps,
    finalAnswer: `${isLI ? 'Linearly Independent' : 'Linearly Dependent'} · dim(Span) = ${rank} · Orthonormal Basis: {${orthonormalBasis.join(', ')}}`,
    dim,
    rank,
    isLinearlyIndependent: isLI,
    basisVectors,
    pairwiseOrthogonal,
    orthogonalBasis,
    orthonormalBasis,
  };
}
