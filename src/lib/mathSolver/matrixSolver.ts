import { formatMathNumber, type SolverOutcome, type SolverStep } from './types';

export type MatrixOperation =
  | 'add'
  | 'subtract'
  | 'determinant'
  | 'transpose'
  | 'multiply'
  | 'inverse'
  | 'rank'
  | 'linear_system'
  | 'cramers_rule'
  | 'eigen';

export interface MatrixSolveResult extends SolverOutcome {
  resultMatrix?: string[][];
  resultVector?: string[];
  scalarValue?: string;
}

function fmtMatrix(mat: number[][], preferFraction = true): string[][] {
  return mat.map((row) =>
    row.map((v) => formatMathNumber(v, preferFraction))
  );
}

function matrixInline(mat: number[][], preferFraction = true): string {
  return (
    '[' +
    mat
      .map((r) => '[' + r.map((v) => formatMathNumber(v, preferFraction)).join(', ') + ']')
      .join('; ') +
    ']'
  );
}

function det2x2(m: number[][]): number {
  return m[0][0] * m[1][1] - m[0][1] * m[1][0];
}

function det3x3(m: number[][]): number {
  const m00 = m[1][1] * m[2][2] - m[1][2] * m[2][1];
  const m01 = m[1][0] * m[2][2] - m[1][2] * m[2][0];
  const m02 = m[1][0] * m[2][1] - m[1][1] * m[2][0];
  return m[0][0] * m00 - m[0][1] * m01 + m[0][2] * m02;
}

function computeDet(m: number[][]): number {
  return m.length === 2 ? det2x2(m) : det3x3(m);
}

function cloneMatrix(m: number[][]): number[][] {
  return m.map((r) => [...r]);
}

function minor2x2(m: number[][], skipRow: number, skipCol: number): number[][] {
  const sub: number[][] = [];
  for (let r = 0; r < m.length; r++) {
    if (r === skipRow) continue;
    const row: number[] = [];
    for (let c = 0; c < m[r].length; c++) {
      if (c === skipCol) continue;
      row.push(m[r][c]);
    }
    sub.push(row);
  }
  return sub;
}

export function solveMatrixOperation(params: {
  operation: MatrixOperation;
  size: 2 | 3;
  matrixA: number[][];
  matrixB?: number[][];
  vectorB?: number[];
}): MatrixSolveResult {
  const { operation, size, matrixA, matrixB, vectorB } = params;

  const A = matrixA.slice(0, size).map((r) => r.slice(0, size));
  const B = matrixB
    ? matrixB.slice(0, size).map((r) => r.slice(0, size))
    : undefined;
  const bVec = vectorB ? vectorB.slice(0, size) : undefined;

  if (operation === 'add' || operation === 'subtract') {
    if (!B) {
      return {
        ok: false,
        error: `Matrix B is required for A ${operation === 'add' ? '+' : '−'} B.`,
        steps: [],
        finalAnswer: '',
      };
    }
    const sign = operation === 'add' ? 1 : -1;
    const opSym = operation === 'add' ? '+' : '−';
    const C: number[][] = Array.from({ length: size }, (_, i) =>
      Array.from({ length: size }, (_, j) => A[i][j] + sign * B[i][j])
    );
    const cellLogs: string[] = [];
    for (let i = 0; i < size; i++) {
      for (let j = 0; j < size; j++) {
        cellLogs.push(
          `c${i + 1}${j + 1} = ${formatMathNumber(A[i][j], false)} ${opSym} (${formatMathNumber(B[i][j], false)}) = ${formatMathNumber(C[i][j], false)}`
        );
      }
    }
    return {
      ok: true,
      classification: `${size}×${size} Matrix ${operation === 'add' ? 'Addition' : 'Subtraction'}`,
      formula: `(A ${opSym} B)ᵢⱼ = Aᵢⱼ ${opSym} Bᵢⱼ`,
      steps: [
        {
          title: `Add/Subtract Corresponding Entries (A ${opSym} B)`,
          detail: `Combine matching positions (i, j) across ${size}×${size} matrices.`,
          math: cellLogs.join('  |  '),
        },
      ],
      finalAnswer: `A ${opSym} B = ${matrixInline(C, false)}`,
      resultMatrix: fmtMatrix(C, false),
    };
  }

  if (operation === 'determinant') {
    const steps: SolverStep[] = [];
    let detVal = 0;

    if (size === 2) {
      const [[a, b], [c, d]] = A;
      detVal = a * d - b * c;
      steps.push({
        title: 'Apply 2×2 Determinant Formula',
        detail: 'Multiply main diagonal and subtract anti-diagonal product.',
        math: `|A| = (${formatMathNumber(a)})(${formatMathNumber(d)}) − (${formatMathNumber(b)})(${formatMathNumber(c)}) = ${formatMathNumber(a * d)} − ${formatMathNumber(b * c)} = ${formatMathNumber(detVal)}`,
      });
    } else {
      const m00 = minor2x2(A, 0, 0);
      const m01 = minor2x2(A, 0, 1);
      const m02 = minor2x2(A, 0, 2);
      const d00 = det2x2(m00);
      const d01 = det2x2(m01);
      const d02 = det2x2(m02);
      detVal = A[0][0] * d00 - A[0][1] * d01 + A[0][2] * d02;

      steps.push({
        title: 'Cofactor Expansion Along Row 1',
        detail: 'Compute each 2×2 minor determinant with alternating signs (+, −, +).',
        math: `M₁₁ = ${formatMathNumber(d00)},  M₁₂ = ${formatMathNumber(d01)},  M₁₃ = ${formatMathNumber(d02)}`,
      });
      steps.push({
        title: 'Sum Cofactor Products',
        detail: 'Evaluate a₁₁M₁₁ − a₁₂M₁₂ + a₁₃M₁₃.',
        math: `|A| = (${formatMathNumber(A[0][0])})(${formatMathNumber(d00)}) − (${formatMathNumber(A[0][1])})(${formatMathNumber(d01)}) + (${formatMathNumber(A[0][2])})(${formatMathNumber(d02)}) = ${formatMathNumber(detVal)}`,
      });
    }

    const ans = formatMathNumber(detVal, false);
    return {
      ok: true,
      formula: size === 2 ? '|A| = ad − bc' : '|A| = a₁₁M₁₁ − a₁₂M₁₂ + a₁₃M₁₃',
      steps,
      finalAnswer: `|A| = ${ans} (${Math.abs(detVal) < 1e-9 ? 'Singular' : 'Non-Singular'})`,
      scalarValue: ans,
    };
  }

  if (operation === 'transpose') {
    const T: number[][] = Array.from({ length: size }, (_, i) =>
      Array.from({ length: size }, (_, j) => A[j][i])
    );

    return {
      ok: true,
      formula: '(Aᵀ)ᵢⱼ = Aⱼᵢ (Swap rows and columns)',
      steps: [
        {
          title: 'Interchange Rows and Columns',
          detail: 'Row 1 becomes Column 1, Row 2 becomes Column 2, and so on.',
          math: `A = ${matrixInline(A, false)}  ⇒  Aᵀ = ${matrixInline(T, false)}`,
        },
      ],
      finalAnswer: `Aᵀ = ${matrixInline(T, false)}`,
      resultMatrix: fmtMatrix(T, false),
    };
  }

  if (operation === 'multiply') {
    if (!B) {
      return {
        ok: false,
        error: 'Matrix B is required for A × B multiplication.',
        steps: [],
        finalAnswer: '',
      };
    }

    const C: number[][] = Array.from({ length: size }, () =>
      Array(size).fill(0)
    );
    const dotDetails: string[] = [];

    for (let i = 0; i < size; i++) {
      for (let j = 0; j < size; j++) {
        let sum = 0;
        const terms: string[] = [];
        for (let k = 0; k < size; k++) {
          sum += A[i][k] * B[k][j];
          terms.push(
            `(${formatMathNumber(A[i][k], false)}·${formatMathNumber(B[k][j], false)})`
          );
        }
        C[i][j] = sum;
        dotDetails.push(
          `c${i + 1}${j + 1} = ${terms.join(' + ')} = ${formatMathNumber(sum, false)}`
        );
      }
    }

    return {
      ok: true,
      formula: '(A × B)ᵢⱼ = Σₖ Aᵢₖ · Bₖⱼ',
      steps: [
        {
          title: 'Row-by-Column Dot Products',
          detail: 'Multiply each row of A by each column of B.',
          math: dotDetails.join('  |  '),
        },
      ],
      finalAnswer: `A × B = ${matrixInline(C, false)}`,
      resultMatrix: fmtMatrix(C, false),
    };
  }

  if (operation === 'inverse') {
    const detVal = computeDet(A);
    const steps: SolverStep[] = [
      {
        title: 'Check Determinant |A| ≠ 0',
        detail:
          Math.abs(detVal) < 1e-9
            ? 'The determinant is 0, meaning the matrix is singular and has no inverse.'
            : `Determinant |A| = ${formatMathNumber(detVal, false)} ≠ 0, so A⁻¹ exists.`,
        math: `|A| = ${formatMathNumber(detVal, false)}`,
      },
    ];

    if (Math.abs(detVal) < 1e-9) {
      return {
        ok: false,
        error: 'Matrix is singular (|A| = 0), so its inverse does not exist.',
        steps,
        finalAnswer: 'Does not exist (Singular matrix)',
      };
    }

    let adj: number[][];
    if (size === 2) {
      const [[a, b], [c, d]] = A;
      adj = [
        [d, -b],
        [-c, a],
      ];
      steps.push({
        title: 'Form Adjugate Matrix adj(A)',
        detail: 'Swap main diagonal elements (a, d) and negate off-diagonal elements (-b, -c).',
        math: `adj(A) = ${matrixInline(adj, false)}`,
      });
    } else {
      const cofactors: number[][] = Array.from({ length: 3 }, (_, r) =>
        Array.from({ length: 3 }, (_, c) => {
          const sign = (r + c) % 2 === 0 ? 1 : -1;
          return sign * det2x2(minor2x2(A, r, c));
        })
      );
      adj = Array.from({ length: 3 }, (_, r) =>
        Array.from({ length: 3 }, (_, c) => cofactors[c][r])
      );

      steps.push({
        title: 'Compute 3×3 Cofactor Matrix C',
        detail: 'Calculate Cᵢⱼ = (−1)^(i+j) · det(Minorᵢⱼ) for all 9 entries.',
        math: `C = ${matrixInline(cofactors, false)}`,
      });
      steps.push({
        title: 'Transpose Cofactor Matrix to Obtain adj(A) = Cᵀ',
        detail: 'Interchange rows and columns of the cofactor matrix.',
        math: `adj(A) = ${matrixInline(adj, false)}`,
      });
    }

    const inv = adj.map((row) => row.map((v) => v / detVal));
    steps.push({
      title: 'Divide Adjugate by |A|',
      detail: `Multiply every entry of adj(A) by 1 / (${formatMathNumber(detVal, false)}).`,
      math: `A⁻¹ = ${matrixInline(inv, true)}`,
    });

    return {
      ok: true,
      formula: 'A⁻¹ = (1 / |A|) · adj(A)',
      steps,
      finalAnswer: `A⁻¹ = ${matrixInline(inv, true)}`,
      resultMatrix: fmtMatrix(inv, true),
    };
  }

  if (operation === 'rank') {
    const M = cloneMatrix(A);
    const steps: SolverStep[] = [
      {
        title: 'Initial Matrix A',
        detail: `Start Gaussian row reduction on ${size}×${size} matrix.`,
        math: matrixInline(M, true),
      },
    ];

    let pivotRow = 0;
    for (let col = 0; col < size && pivotRow < size; col++) {
      let maxRow = pivotRow;
      for (let r = pivotRow + 1; r < size; r++) {
        if (Math.abs(M[r][col]) > Math.abs(M[maxRow][col])) {
          maxRow = r;
        }
      }
      if (Math.abs(M[maxRow][col]) < 1e-9) continue;

      if (maxRow !== pivotRow) {
        [M[pivotRow], M[maxRow]] = [M[maxRow], M[pivotRow]];
        steps.push({
          title: `Swap R${pivotRow + 1} ↔ R${maxRow + 1}`,
          detail: 'Bring non-zero pivot into position.',
          math: matrixInline(M, true),
        });
      }

      const pivotVal = M[pivotRow][col];
      for (let r = pivotRow + 1; r < size; r++) {
        if (Math.abs(M[r][col]) < 1e-9) continue;
        const factor = M[r][col] / pivotVal;
        for (let c = col; c < size; c++) {
          M[r][c] -= factor * M[pivotRow][c];
          if (Math.abs(M[r][c]) < 1e-9) M[r][c] = 0;
        }
        steps.push({
          title: `Eliminate Entry Below Pivot in Row ${r + 1}`,
          detail: `R${r + 1} ← R${r + 1} − (${formatMathNumber(factor, true)})·R${pivotRow + 1}`,
          math: matrixInline(M, true),
        });
      }
      pivotRow++;
    }

    const nonZeroRows = M.filter((row) =>
      row.some((v) => Math.abs(v) > 1e-8)
    ).length;

    steps.push({
      title: 'Count Non-Zero Rows in Row Echelon Form',
      detail: `${nonZeroRows} non-zero row(s) remain in echelon form.`,
      math: `rank(A) = ${nonZeroRows}`,
    });

    return {
      ok: true,
      formula: 'rank(A) = Number of non-zero pivot rows in Row Echelon Form',
      steps,
      finalAnswer: `rank(A) = ${nonZeroRows}`,
      resultMatrix: fmtMatrix(M, true),
      scalarValue: String(nonZeroRows),
    };
  }

  if (operation === 'linear_system') {
    const rhs = bVec ?? Array(size).fill(0);
    const aug: number[][] = A.map((row, idx) => [...row, rhs[idx] ?? 0]);
    const steps: SolverStep[] = [
      {
        title: 'Form Augmented Matrix [A | B]',
        detail: 'Combine coefficient matrix A and constants vector B.',
        math: matrixInline(aug, true),
      },
    ];

    let pivotRow = 0;
    for (let col = 0; col < size && pivotRow < size; col++) {
      let maxRow = pivotRow;
      for (let r = pivotRow + 1; r < size; r++) {
        if (Math.abs(aug[r][col]) > Math.abs(aug[maxRow][col])) {
          maxRow = r;
        }
      }
      if (Math.abs(aug[maxRow][col]) < 1e-9) continue;

      if (maxRow !== pivotRow) {
        [aug[pivotRow], aug[maxRow]] = [aug[maxRow], aug[pivotRow]];
        steps.push({
          title: `Row Swap R${pivotRow + 1} ↔ R${maxRow + 1}`,
          detail: 'Ensure largest pivot element.',
          math: matrixInline(aug, true),
        });
      }

      const pivotVal = aug[pivotRow][col];
      for (let r = pivotRow + 1; r < size; r++) {
        if (Math.abs(aug[r][col]) < 1e-9) continue;
        const factor = aug[r][col] / pivotVal;
        for (let c = col; c <= size; c++) {
          aug[r][c] -= factor * aug[pivotRow][c];
          if (Math.abs(aug[r][c]) < 1e-9) aug[r][c] = 0;
        }
        steps.push({
          title: `Row Operation on R${r + 1}`,
          detail: `R${r + 1} ← R${r + 1} − (${formatMathNumber(factor, true)})·R${pivotRow + 1}`,
          math: matrixInline(aug, true),
        });
      }
      pivotRow++;
    }

    // Check inconsistency
    for (let r = 0; r < size; r++) {
      const coeffZero = aug[r].slice(0, size).every((v) => Math.abs(v) < 1e-8);
      const rhsNonZero = Math.abs(aug[r][size]) > 1e-8;
      if (coeffZero && rhsNonZero) {
        steps.push({
          title: 'Inconsistency Detected',
          detail: `Row ${r + 1} reduces to 0 = ${formatMathNumber(aug[r][size], true)}, which is impossible.`,
        });
        return {
          ok: true,
          formula: 'Gaussian Elimination on [A | B]',
          steps,
          finalAnswer: 'No Solution (Inconsistent System)',
          resultMatrix: fmtMatrix(aug, true),
        };
      }
    }

    const rankA = aug.filter((r) =>
      r.slice(0, size).some((v) => Math.abs(v) > 1e-8)
    ).length;

    if (rankA < size) {
      steps.push({
        title: 'Underdetermined Consistent System',
        detail: `rank(A) = rank([A|B]) = ${rankA} < ${size}, so there are infinitely many solutions (${size - rankA} free variable(s)).`,
      });
      return {
        ok: true,
        formula: 'Gaussian Elimination on [A | B]',
        steps,
        finalAnswer: 'Infinitely Many Solutions',
        resultMatrix: fmtMatrix(aug, true),
      };
    }

    // Back-substitution
    const varNames = size === 2 ? ['x', 'y'] : ['x', 'y', 'z'];
    const sol = Array(size).fill(0);
    const backSteps: string[] = [];

    for (let r = size - 1; r >= 0; r--) {
      let sum = aug[r][size];
      for (let c = r + 1; c < size; c++) {
        sum -= aug[r][c] * sol[c];
      }
      sol[r] = sum / aug[r][r];
      backSteps.push(`${varNames[r]} = ${formatMathNumber(sol[r], true)}`);
    }

    steps.push({
      title: 'Back-Substitution',
      detail: 'Solve from the bottom row upward for each variable.',
      math: backSteps.reverse().join('  |  '),
    });

    const formattedSol = sol.map((v) => formatMathNumber(v, true));
    const labeled = varNames
      .map((name, idx) => `${name} = ${formattedSol[idx]}`)
      .join(', ');

    return {
      ok: true,
      formula: 'Gaussian Elimination + Back-Substitution (AX = B)',
      steps,
      finalAnswer: labeled,
      resultVector: formattedSol,
    };
  }

  if (operation === 'cramers_rule') {
    const rhs = bVec ?? Array(size).fill(0);
    const varNames = size === 2 ? ['x', 'y'] : ['x', 'y', 'z'];
    const D = computeDet(A);

    const steps: SolverStep[] = [
      {
        title: 'Compute Main Coefficient Determinant D = |A|',
        detail: 'Find the determinant of coefficient matrix A.',
        math: `D = |${matrixInline(A, false)}| = ${formatMathNumber(D, true)}`,
      },
    ];

    const colDets: number[] = [];
    for (let col = 0; col < size; col++) {
      const replaced = A.map((row, rIdx) =>
        row.map((val, cIdx) => (cIdx === col ? rhs[rIdx] ?? 0 : val))
      );
      const di = computeDet(replaced);
      colDets.push(di);
      steps.push({
        title: `Compute D_${varNames[col]} (Replace Column ${col + 1} with B)`,
        detail: `Substitute constants B = [${rhs.map((v) => formatMathNumber(v, true)).join(', ')}]ᵀ into column ${col + 1}.`,
        math: `D_${varNames[col]} = |${matrixInline(replaced, false)}| = ${formatMathNumber(di, true)}`,
      });
    }

    if (Math.abs(D) < 1e-9) {
      const allZero = colDets.every((v) => Math.abs(v) < 1e-9);
      steps.push({
        title: 'Analyze Singular Determinant D = 0',
        detail: allZero
          ? 'D = 0 and all numerator determinants Dᵢ = 0, so equations are dependent (infinitely many solutions or degenerate).'
          : 'D = 0 while at least one Dᵢ ≠ 0, so the system is inconsistent (no solution).',
      });
      return {
        ok: true,
        formula: "Cramer's Rule: xᵢ = Dᵢ / D",
        classification: allZero ? 'Dependent System (D = 0)' : 'Inconsistent System (D = 0)',
        steps,
        finalAnswer: allZero
          ? 'Infinitely Many Solutions (or Dependent, D = 0)'
          : 'No Solution (Inconsistent System, D = 0)',
      };
    }

    const sol = colDets.map((di) => di / D);
    const formattedSol = sol.map((v) => formatMathNumber(v, true));
    steps.push({
      title: 'Divide Each Dᵢ by Main Determinant D',
      detail: 'Apply xᵢ = Dᵢ / D for every unknown variable.',
      math: varNames
        .map(
          (name, idx) =>
            `${name} = ${formatMathNumber(colDets[idx], true)} / ${formatMathNumber(D, true)} = ${formattedSol[idx]}`
        )
        .join('   |   '),
    });

    const labeled = varNames
      .map((name, idx) => `${name} = ${formattedSol[idx]}`)
      .join(', ');

    return {
      ok: true,
      formula: "Cramer's Rule: xᵢ = Dᵢ / D",
      classification: 'Unique Solution (D ≠ 0)',
      steps,
      finalAnswer: labeled,
      resultVector: formattedSol,
    };
  }

  // Eigenvalues & Eigenvectors (2x2)
  const [[a, b], [c, d]] = A;
  const trace = a + d;
  const det = a * d - b * c;
  const disc = trace * trace - 4 * det;

  const steps: SolverStep[] = [
    {
      title: 'Compute Trace and Determinant',
      detail: 'For a 2×2 matrix A, characteristic polynomial is λ² − tr(A)·λ + det(A) = 0.',
      math: `tr(A) = ${formatMathNumber(a)} + ${formatMathNumber(d)} = ${formatMathNumber(trace)}   |   det(A) = ${formatMathNumber(det)}`,
    },
    {
      title: 'Form Characteristic Equation |A − λI| = 0',
      detail: 'Substitute trace and determinant into λ² − tr(A)λ + det(A) = 0.',
      math: `λ² − (${formatMathNumber(trace)})λ + (${formatMathNumber(det)}) = 0`,
    },
  ];

  if (disc < -1e-9) {
    const realPart = trace / 2;
    const imagPart = Math.sqrt(Math.abs(disc)) / 2;
    const lam1 = `${formatMathNumber(realPart, true)} + ${formatMathNumber(imagPart, false)}i`;
    const lam2 = `${formatMathNumber(realPart, true)} − ${formatMathNumber(imagPart, false)}i`;
    steps.push({
      title: 'Discriminant Δ < 0 (Complex Conjugate Eigenvalues)',
      detail: `Discriminant = (${formatMathNumber(trace)})² − 4(${formatMathNumber(det)}) = ${formatMathNumber(disc)} < 0.`,
      math: `λ₁ = ${lam1}   |   λ₂ = ${lam2}`,
    });

    return {
      ok: true,
      formula: 'λ² − tr(A)λ + det(A) = 0',
      steps,
      finalAnswer: `λ₁ = ${lam1},  λ₂ = ${lam2}`,
    };
  }

  const sqrtDisc = Math.sqrt(Math.max(0, disc));
  const l1 = (trace + sqrtDisc) / 2;
  const l2 = (trace - sqrtDisc) / 2;

  const findEigenvector = (lam: number): string => {
    const m00 = a - lam;
    const m01 = b;
    const m10 = c;
    const m11 = d - lam;

    if (Math.abs(m00) > 1e-8 || Math.abs(m01) > 1e-8) {
      if (Math.abs(m01) > 1e-8) {
        return `[1, ${formatMathNumber(-m00 / m01, true)}]ᵀ`;
      }
      return '[0, 1]ᵀ';
    }
    if (Math.abs(m10) > 1e-8 || Math.abs(m11) > 1e-8) {
      if (Math.abs(m11) > 1e-8) {
        return `[1, ${formatMathNumber(-m10 / m11, true)}]ᵀ`;
      }
      return '[0, 1]ᵀ';
    }
    return '[1, 0]ᵀ, [0, 1]ᵀ';
  };

  steps.push({
    title: 'Solve Quadratic Characteristic Roots',
    detail: `Discriminant = ${formatMathNumber(disc, false)} ≥ 0 ⇒ λ = (tr(A) ± √Δ) / 2.`,
    math: `λ₁ = ${formatMathNumber(l1, true)},  λ₂ = ${formatMathNumber(l2, true)}`,
  });

  const v1 = findEigenvector(l1);
  const v2 = findEigenvector(l2);

  steps.push({
    title: 'Find Eigenvectors from (A − λI)v = 0',
    detail: 'Substitute each eigenvalue back into (A − λI)v = 0 to find a non-zero null-space vector.',
    math: `For λ₁ = ${formatMathNumber(l1, true)} ⇒ v₁ = ${v1}   |   For λ₂ = ${formatMathNumber(l2, true)} ⇒ v₂ = ${v2}`,
  });

  return {
    ok: true,
    formula: '|A − λI| = 0  and  (A − λI)v = 0',
    steps,
    finalAnswer: `λ₁ = ${formatMathNumber(l1, true)} (v₁ = ${v1}),  λ₂ = ${formatMathNumber(l2, true)} (v₂ = ${v2})`,
  };
}
