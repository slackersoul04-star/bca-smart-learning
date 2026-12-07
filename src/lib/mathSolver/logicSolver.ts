import type { SolverOutcome, SolverStep } from './types';

type Token =
  | { type: 'VAR'; name: string }
  | { type: 'CONST'; value: boolean }
  | { type: 'NOT' }
  | { type: 'PRIME' }
  | { type: 'AND' }
  | { type: 'OR' }
  | { type: 'XOR' }
  | { type: 'IMP' }
  | { type: 'IFF' }
  | { type: 'LPAREN' }
  | { type: 'RPAREN' };

export interface LogicSolveResult extends SolverOutcome {
  variables: string[];
  headers: string[];
  rows: string[][];
  classification: 'Tautology' | 'Contradiction' | 'Contingency';
  minterms: number[];
  maxterms: number[];
  canonicalSop: string;
  canonicalPos: string;
  simplifiedSop: string;
}

const KEYWORD_MAP: Record<string, Token['type']> = {
  NOT: 'NOT',
  AND: 'AND',
  OR: 'OR',
  XOR: 'XOR',
  IMPLIES: 'IMP',
  IFF: 'IFF',
};

function tokenizeLogic(rawExpr: string): Token[] {
  const expr = rawExpr.trim();
  const tokens: Token[] = [];
  let i = 0;

  while (i < expr.length) {
    const ch = expr[i];
    if (/\s/.test(ch)) {
      i++;
      continue;
    }

    if (ch === '(' || ch === '[' || ch === '{') {
      tokens.push({ type: 'LPAREN' });
      i++;
      continue;
    }
    if (ch === ')' || ch === ']' || ch === '}') {
      tokens.push({ type: 'RPAREN' });
      i++;
      continue;
    }

    if (expr.startsWith('<->', i) || expr.startsWith('<=>', i)) {
      tokens.push({ type: 'IFF' });
      i += 3;
      continue;
    }
    if (expr.startsWith('->', i) || expr.startsWith('=>', i)) {
      tokens.push({ type: 'IMP' });
      i += 2;
      continue;
    }
    if (expr.startsWith('&&', i)) {
      tokens.push({ type: 'AND' });
      i += 2;
      continue;
    }
    if (expr.startsWith('||', i)) {
      tokens.push({ type: 'OR' });
      i += 2;
      continue;
    }

    if (ch === '↔' || ch === '≡') {
      tokens.push({ type: 'IFF' });
      i++;
      continue;
    }
    if (ch === '→' || ch === '⇒') {
      tokens.push({ type: 'IMP' });
      i++;
      continue;
    }
    if (ch === '∧' || ch === '&' || ch === '·' || ch === '*') {
      tokens.push({ type: 'AND' });
      i++;
      continue;
    }
    if (ch === '∨' || ch === '|' || ch === '+') {
      tokens.push({ type: 'OR' });
      i++;
      continue;
    }
    if (ch === '⊕' || ch === '^') {
      tokens.push({ type: 'XOR' });
      i++;
      continue;
    }
    if (ch === '!' || ch === '~' || ch === '¬') {
      tokens.push({ type: 'NOT' });
      i++;
      continue;
    }
    if (ch === "'" || ch === '’' || ch === '′') {
      tokens.push({ type: 'PRIME' });
      i++;
      continue;
    }

    if (/[A-Za-z0-9_]/.test(ch)) {
      let word = '';
      while (i < expr.length && /[A-Za-z0-9_]/.test(expr[i])) {
        word += expr[i];
        i++;
      }
      const upper = word.toUpperCase();
      if (upper in KEYWORD_MAP) {
        const t = KEYWORD_MAP[upper];
        tokens.push({ type: t } as Token);
      } else if (upper === 'TRUE' || word === '1') {
        tokens.push({ type: 'CONST', value: true });
      } else if (upper === 'FALSE' || word === '0') {
        tokens.push({ type: 'CONST', value: false });
      } else if (
        /^[A-Za-z]{2,4}$/.test(word) &&
        upper !== 'PQ' &&
        /[A-Z]{2,}/.test(word) &&
        word === word.toUpperCase()
      ) {
        // Handle Boolean algebra juxtaposition such as AB, ABC, XY
        for (let k = 0; k < word.length; k++) {
          if (k > 0) tokens.push({ type: 'AND' });
          tokens.push({ type: 'VAR', name: word[k] });
        }
      } else {
        tokens.push({ type: 'VAR', name: word });
      }
      continue;
    }

    throw new Error(`Unsupported symbol "${ch}" in expression.`);
  }

  // Insert implicit AND between adjacent operands, e.g. A' B, (A+B)(A+C), A(B+C)
  const withImplicitAnd: Token[] = [];
  for (let idx = 0; idx < tokens.length; idx++) {
    const curr = tokens[idx];
    const prev = withImplicitAnd[withImplicitAnd.length - 1];
    const prevEndsOperand =
      prev &&
      (prev.type === 'VAR' ||
        prev.type === 'CONST' ||
        prev.type === 'RPAREN' ||
        prev.type === 'PRIME');
    const currStartsOperand =
      curr.type === 'VAR' ||
      curr.type === 'CONST' ||
      curr.type === 'LPAREN' ||
      curr.type === 'NOT';

    if (prevEndsOperand && currStartsOperand) {
      withImplicitAnd.push({ type: 'AND' });
    }
    withImplicitAnd.push(curr);
  }

  return withImplicitAnd;
}

function extractVariables(tokens: Token[]): string[] {
  const vars = new Set<string>();
  for (const tok of tokens) {
    if (tok.type === 'VAR') {
      vars.add(tok.name);
    }
  }
  return Array.from(vars).sort((a, b) => a.localeCompare(b));
}

function evaluateTokens(
  tokens: Token[],
  env: Record<string, boolean>
): boolean {
  let pos = 0;
  const peek = () => tokens[pos];
  const consume = () => tokens[pos++];

  const parseIff = (): boolean => {
    let left = parseImp();
    while (peek()?.type === 'IFF') {
      consume();
      const right = parseImp();
      left = left === right;
    }
    return left;
  };

  const parseImp = (): boolean => {
    const left = parseOr();
    if (peek()?.type === 'IMP') {
      consume();
      const right = parseImp();
      return !left || right;
    }
    return left;
  };

  const parseOr = (): boolean => {
    let left = parseXor();
    while (peek()?.type === 'OR') {
      consume();
      const right = parseXor();
      left = left || right;
    }
    return left;
  };

  const parseXor = (): boolean => {
    let left = parseAnd();
    while (peek()?.type === 'XOR') {
      consume();
      const right = parseAnd();
      left = left !== right;
    }
    return left;
  };

  const parseAnd = (): boolean => {
    let left = parseUnary();
    while (peek()?.type === 'AND') {
      consume();
      const right = parseUnary();
      left = left && right;
    }
    return left;
  };

  const parseUnary = (): boolean => {
    if (peek()?.type === 'NOT') {
      consume();
      return !parseUnary();
    }
    let val = parsePrimary();
    while (peek()?.type === 'PRIME') {
      consume();
      val = !val;
    }
    return val;
  };

  const parsePrimary = (): boolean => {
    const tok = peek();
    if (!tok) throw new Error('Unexpected end of expression.');
    if (tok.type === 'LPAREN') {
      consume();
      const inner = parseIff();
      if (peek()?.type !== 'RPAREN') {
        throw new Error('Missing closing parenthesis ")".');
      }
      consume();
      return inner;
    }
    if (tok.type === 'CONST') {
      consume();
      return tok.value;
    }
    if (tok.type === 'VAR') {
      consume();
      return Boolean(env[tok.name]);
    }
    throw new Error(`Unexpected token "${tok.type}".`);
  };

  const result = parseIff();
  if (pos !== tokens.length) {
    throw new Error('Unexpected extra symbol in expression.');
  }
  return result;
}

interface Implicant {
  bits: string; // e.g. '10-1'
  minterms: number[];
}

function countOnes(bits: string): number {
  let c = 0;
  for (const ch of bits) if (ch === '1') c++;
  return c;
}

function combineBits(a: string, b: string): string | null {
  let diff = 0;
  let out = '';
  for (let i = 0; i < a.length; i++) {
    if (a[i] === b[i]) {
      out += a[i];
    } else if (a[i] === '-' || b[i] === '-') {
      return null;
    } else {
      diff++;
      if (diff > 1) return null;
      out += '-';
    }
  }
  return diff === 1 ? out : null;
}

function formatImplicantTerm(
  bits: string,
  vars: string[],
  notation: 'boolean' | 'logic'
): string {
  const literals: string[] = [];
  for (let i = 0; i < vars.length; i++) {
    if (bits[i] === '1') {
      literals.push(vars[i]);
    } else if (bits[i] === '0') {
      literals.push(notation === 'boolean' ? `${vars[i]}'` : `¬${vars[i]}`);
    }
  }
  if (literals.length === 0) {
    return notation === 'boolean' ? '1' : 'T';
  }
  return notation === 'boolean' ? literals.join('·') : literals.join(' ∧ ');
}

function runQuineMcCluskey(
  minterms: number[],
  vars: string[]
): {
  primeImplicants: Implicant[];
  selectedImplicants: Implicant[];
  combineLogs: string[];
} {
  const n = vars.length;
  if (minterms.length === 0 || n === 0) {
    return { primeImplicants: [], selectedImplicants: [], combineLogs: [] };
  }

  let current: Implicant[] = minterms.map((m) => ({
    bits: m.toString(2).padStart(n, '0'),
    minterms: [m],
  }));

  const primeMap = new Map<string, Implicant>();
  const combineLogs: string[] = [];

  while (current.length > 0) {
    const groups = new Map<number, Implicant[]>();
    for (const imp of current) {
      const ones = countOnes(imp.bits);
      const list = groups.get(ones) ?? [];
      list.push(imp);
      groups.set(ones, list);
    }

    const used = new Set<string>();
    const nextMap = new Map<string, Implicant>();
    const weights = Array.from(groups.keys()).sort((a, b) => a - b);

    for (let wIdx = 0; wIdx < weights.length - 1; wIdx++) {
      const w1 = weights[wIdx];
      const w2 = weights[wIdx + 1];
      if (w2 !== w1 + 1) continue;
      const g1 = groups.get(w1) ?? [];
      const g2 = groups.get(w2) ?? [];

      for (const a of g1) {
        for (const b of g2) {
          const merged = combineBits(a.bits, b.bits);
          if (merged) {
            used.add(a.bits);
            used.add(b.bits);
            const mergedMinterms = Array.from(
              new Set([...a.minterms, ...b.minterms])
            ).sort((x, y) => x - y);
            if (!nextMap.has(merged)) {
              nextMap.set(merged, { bits: merged, minterms: mergedMinterms });
              combineLogs.push(
                `(${a.minterms.join(', ')}) + (${b.minterms.join(', ')}) ⇒ ${formatImplicantTerm(merged, vars, 'boolean')}`
              );
            }
          }
        }
      }
    }

    for (const imp of current) {
      if (!used.has(imp.bits) && !primeMap.has(imp.bits)) {
        primeMap.set(imp.bits, imp);
      }
    }

    current = Array.from(nextMap.values());
  }

  const primeImplicants = Array.from(primeMap.values());
  const uncovered = new Set(minterms);
  const selected: Implicant[] = [];

  // 1. Essential prime implicants
  for (const m of minterms) {
    const covering = primeImplicants.filter((p) => p.minterms.includes(m));
    if (covering.length === 1 && uncovered.has(m)) {
      const epi = covering[0];
      if (!selected.includes(epi)) {
        selected.push(epi);
        for (const cm of epi.minterms) uncovered.delete(cm);
      }
    }
  }

  // 2. Greedy cover for remaining minterms (prefers fewer literals -> more '-')
  while (uncovered.size > 0) {
    let best: Implicant | null = null;
    let bestScore = -1;
    for (const p of primeImplicants) {
      if (selected.includes(p)) continue;
      const coverCount = p.minterms.filter((m) => uncovered.has(m)).length;
      if (coverCount === 0) continue;
      const dashCount = p.bits.split('').filter((c) => c === '-').length;
      const score = coverCount * 10 + dashCount;
      if (score > bestScore) {
        bestScore = score;
        best = p;
      }
    }
    if (!best) break;
    selected.push(best);
    for (const cm of best.minterms) uncovered.delete(cm);
  }

  return { primeImplicants, selectedImplicants: selected, combineLogs };
}

export function solveLogicAndBoolean(
  expression: string,
  options?: { truthFormat?: 'TF' | '10' }
): LogicSolveResult {
  const cleaned = expression.trim();
  const emptyError = (msg: string): LogicSolveResult => ({
    ok: false,
    error: msg,
    steps: [],
    finalAnswer: '',
    variables: [],
    headers: [],
    rows: [],
    classification: 'Contingency',
    minterms: [],
    maxterms: [],
    canonicalSop: '',
    canonicalPos: '',
    simplifiedSop: '',
  });

  if (!cleaned) {
    return emptyError('Enter a propositional logic or Boolean expression.');
  }

  try {
    const tokens = tokenizeLogic(cleaned);
    const variables = extractVariables(tokens);

    if (variables.length > 5) {
      return emptyError(
        `Found ${variables.length} variables (${variables.join(', ')}). Please use at most 5 variables for truth-table generation.`
      );
    }

    const totalRows = variables.length === 0 ? 1 : 1 << variables.length;
    const tfMode = options?.truthFormat ?? 'TF';
    const rows: string[][] = [];
    const minterms: number[] = [];
    const maxterms: number[] = [];

    // Standard truth table order when TF (T->F) vs binary 0->1 when 1/0
    for (let idx = 0; idx < totalRows; idx++) {
      // Minterm index corresponds to bit pattern where variable=true is 1
      const mIndex = tfMode === 'TF' ? totalRows - 1 - idx : idx;
      const env: Record<string, boolean> = {};
      const rowCells: string[] = [];

      for (let bit = 0; bit < variables.length; bit++) {
        const val = ((mIndex >> (variables.length - 1 - bit)) & 1) === 1;
        env[variables[bit]] = val;
        rowCells.push(tfMode === 'TF' ? (val ? 'T' : 'F') : val ? '1' : '0');
      }

      const out = evaluateTokens(tokens, env);
      if (out) minterms.push(mIndex);
      else maxterms.push(mIndex);

      rowCells.push(tfMode === 'TF' ? (out ? 'T' : 'F') : out ? '1' : '0');
      rows.push(rowCells);
    }

    minterms.sort((a, b) => a - b);
    maxterms.sort((a, b) => a - b);

    const classification: LogicSolveResult['classification'] =
      minterms.length === totalRows
        ? 'Tautology'
        : minterms.length === 0
          ? 'Contradiction'
          : 'Contingency';

    const n = variables.length;
    const canonicalSopTerms = minterms.map((m) =>
      formatImplicantTerm(m.toString(2).padStart(n, '0'), variables, 'boolean')
    );
    const canonicalPosTerms = maxterms.map((m) => {
      const bits = m.toString(2).padStart(n, '0');
      const lits = variables.map((v, i) => (bits[i] === '0' ? v : `${v}'`));
      return `(${lits.join(' + ')})`;
    });

    const canonicalSop =
      canonicalSopTerms.length > 0 ? canonicalSopTerms.join(' + ') : '0';
    const canonicalPos =
      canonicalPosTerms.length > 0 ? canonicalPosTerms.join(' · ') : '1';

    let simplifiedSop = '';
    const steps: SolverStep[] = [];

    steps.push({
      title: 'Identify Variables & Truth Table Size',
      detail:
        variables.length > 0
          ? `Detected ${variables.length} variable${variables.length > 1 ? 's' : ''}: ${variables.join(', ')}. Total truth table rows = 2^${variables.length} = ${totalRows}.`
          : 'Expression contains only Boolean constants (no variables).',
      math: `Rows = 2^${variables.length} = ${totalRows}`,
    });

    if (classification === 'Tautology') {
      simplifiedSop = tfMode === '10' ? '1' : 'T (Always True)';
      steps.push({
        title: 'Classify Expression',
        detail: `All ${totalRows} rows evaluate to ${tfMode === '10' ? '1' : 'T'}, so the expression is a Tautology (logically valid).`,
        math: `Σm(${minterms.join(', ')}) ≡ 1`,
      });
    } else if (classification === 'Contradiction') {
      simplifiedSop = tfMode === '10' ? '0' : 'F (Always False)';
      steps.push({
        title: 'Classify Expression',
        detail: `All ${totalRows} rows evaluate to ${tfMode === '10' ? '0' : 'F'}, so the expression is a Contradiction (unsatisfiable).`,
        math: `Σm(∅) ≡ 0`,
      });
    } else {
      steps.push({
        title: 'Extract Minterms (True Rows) & Maxterms (False Rows)',
        detail: `Output is True in ${minterms.length} row(s) and False in ${maxterms.length} row(s), making it a Contingency.`,
        math: `Σm(${minterms.join(', ')})  |  ΠM(${maxterms.join(', ')})`,
      });

      steps.push({
        title: 'Canonical Sum of Products (SOP)',
        detail: 'Form one minterm product for every row where output = 1.',
        math: `F = ${canonicalSop}`,
      });

      const qm = runQuineMcCluskey(minterms, variables);
      if (qm.combineLogs.length > 0) {
        steps.push({
          title: 'Combine Adjacent Terms (Complement Law: X·Y + X·Y′ = X)',
          detail: qm.combineLogs.slice(0, 6).join(' ; '),
        });
      }

      simplifiedSop = qm.selectedImplicants
        .map((imp) => formatImplicantTerm(imp.bits, variables, 'boolean'))
        .join(' + ');

      steps.push({
        title: 'Minimal Simplified Expression',
        detail: `Selected ${qm.selectedImplicants.length} prime implicant(s) covering all minterms.`,
        math: `F_min = ${simplifiedSop}`,
      });
    }

    return {
      ok: true,
      formula: 'Boolean Truth Evaluation & Quine–McCluskey Minimization',
      steps,
      finalAnswer: `${classification} · Simplified: ${simplifiedSop}`,
      variables,
      headers: [...variables, cleaned],
      rows,
      classification,
      minterms,
      maxterms,
      canonicalSop,
      canonicalPos,
      simplifiedSop,
    };
  } catch (err) {
    return emptyError(
      err instanceof Error ? err.message : 'Unable to parse Boolean expression.'
    );
  }
}
