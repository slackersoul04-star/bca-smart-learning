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

export interface PredicateRow {
  xValue: string;
  yWitness?: string;
  satisfied: boolean;
  evaluationNote: string;
}

export interface PredicateSolveResult extends SolverOutcome {
  truthValue: boolean;
  rows: PredicateRow[];
  quantifierLabel: string;
}

function isPrimeInt(n: number): boolean {
  if (!Number.isInteger(n) || n < 2) return false;
  for (let d = 2; d * d <= n; d++) {
    if (n % d === 0) return false;
  }
  return true;
}

function evalPredicateExpr(
  rawPredicate: string,
  env: Record<string, number>
): { ok: true; value: boolean; note: string } | { ok: false; error: string } {
  const expr = rawPredicate.trim();
  if (!expr) return { ok: false, error: 'Enter a predicate expression such as x^2 > 4 or even(x).' };

  // Split logical connectives at top level: <->, ->, || / OR, && / AND
  const splitLogical = (s: string, ops: string[]): [string, string, string] | null => {
    let depth = 0;
    for (let i = 0; i < s.length; i++) {
      const ch = s[i];
      if (ch === '(') depth++;
      else if (ch === ')') depth = Math.max(0, depth - 1);
      if (depth !== 0) continue;
      for (const op of ops) {
        if (s.slice(i, i + op.length).toUpperCase() === op) {
          // Ensure word boundary for word ops
          if (/^[A-Z]+$/.test(op)) {
            const before = i === 0 || /\s|\)/.test(s[i - 1]);
            const after = i + op.length >= s.length || /\s|\(/.test(s[i + op.length]);
            if (!before || !after) continue;
          }
          return [s.slice(0, i).trim(), op, s.slice(i + op.length).trim()];
        }
      }
    }
    return null;
  };

  const evaluateAtom = (atomRaw: string): { ok: true; value: boolean } | { ok: false; error: string } => {
    let s = atomRaw.trim();
    while (s.startsWith('(') && s.endsWith(')')) {
      // Check balanced outer parens
      let d = 0;
      let balancedOuter = true;
      for (let i = 0; i < s.length - 1; i++) {
        if (s[i] === '(') d++;
        else if (s[i] === ')') d--;
        if (d === 0) {
          balancedOuter = false;
          break;
        }
      }
      if (!balancedOuter) break;
      s = s.slice(1, -1).trim();
    }

    if (/^(~|!|¬|NOT\s+)/i.test(s)) {
      const inner = s.replace(/^(~|!|¬|NOT\s+)/i, '').trim();
      const sub = evalPredicateExpr(inner, env);
      if (!sub.ok) return sub;
      return { ok: true, value: !sub.value };
    }

    const iff = splitLogical(s, ['<->', '↔', '<=>']);
    if (iff) {
      const l = evalPredicateExpr(iff[0], env);
      const r = evalPredicateExpr(iff[2], env);
      if (!l.ok) return l;
      if (!r.ok) return r;
      return { ok: true, value: l.value === r.value };
    }

    const imp = splitLogical(s, ['->', '→', '=>']);
    if (imp) {
      const l = evalPredicateExpr(imp[0], env);
      const r = evalPredicateExpr(imp[2], env);
      if (!l.ok) return l;
      if (!r.ok) return r;
      return { ok: true, value: !l.value || r.value };
    }

    const orSplit = splitLogical(s, ['||', '∨', 'OR']);
    if (orSplit) {
      const l = evalPredicateExpr(orSplit[0], env);
      const r = evalPredicateExpr(orSplit[2], env);
      if (!l.ok) return l;
      if (!r.ok) return r;
      return { ok: true, value: l.value || r.value };
    }

    const andSplit = splitLogical(s, ['&&', '∧', 'AND']);
    if (andSplit) {
      const l = evalPredicateExpr(andSplit[0], env);
      const r = evalPredicateExpr(andSplit[2], env);
      if (!l.ok) return l;
      if (!r.ok) return r;
      return { ok: true, value: l.value && r.value };
    }

    const evalArith = (arithRaw: string): number => {
      let a = arithRaw
        .trim()
        .replace(/−/g, '-')
        .replace(/×|·/g, '*')
        .replace(/÷/g, '/')
        .replace(/\^/g, '**');
      // Implicit mult like 2x or 3y
      a = a.replace(/(\d)([a-zA-Z(])/g, '$1*$2');
      for (const [k, v] of Object.entries(env)) {
        a = a.replace(new RegExp(`\\b${k}\\b`, 'g'), `(${v})`);
      }
      if (!/^[0-9+\-*/%().\s*]+$/.test(a)) {
        throw new Error(`Unsupported arithmetic expression "${arithRaw}".`);
      }
      // Safe finite evaluation via Function over purely numeric sanitized tokens
      const res = Function(`"use strict"; return (${a});`)() as unknown;
      if (typeof res !== 'number' || !Number.isFinite(res)) {
        throw new Error(`Invalid numeric result in "${arithRaw}".`);
      }
      return res;
    };

    // Built-in named predicates: even(x), odd(x), prime(x), positive(x), negative(x)
    const fnMatch = s.match(/^(even|odd|prime|positive|negative)\s*\(([^()]+)\)$/i);
    if (fnMatch) {
      try {
        const val = evalArith(fnMatch[2]);
        const name = fnMatch[1].toLowerCase();
        if (name === 'even') return { ok: true, value: Number.isInteger(val) && Math.abs(val % 2) === 0 };
        if (name === 'odd') return { ok: true, value: Number.isInteger(val) && Math.abs(val % 2) === 1 };
        if (name === 'prime') return { ok: true, value: isPrimeInt(val) };
        if (name === 'positive') return { ok: true, value: val > 0 };
        if (name === 'negative') return { ok: true, value: val < 0 };
      } catch (err) {
        return { ok: false, error: err instanceof Error ? err.message : 'Invalid predicate.' };
      }
    }

    // Relational comparison: <=, >=, !=, ==, =, <, >
    const relMatch = s.match(/^(.+?)\s*(<=|>=|!=|≠|==|=|<|>|≤|≥)\s*(.+)$/);
    if (!relMatch) {
      return {
        ok: false,
        error: `Predicate "${s}" must be a comparison (e.g. x^2 < 20, x + 1 = 5) or even(x)/odd(x)/prime(x).`,
      };
    }

    try {
      const lhs = evalArith(relMatch[1]);
      const rhs = evalArith(relMatch[3]);
      const op = relMatch[2];
      let holds = false;
      if (op === '=' || op === '==') holds = Math.abs(lhs - rhs) < 1e-9;
      else if (op === '!=' || op === '≠') holds = Math.abs(lhs - rhs) >= 1e-9;
      else if (op === '<') holds = lhs < rhs - 1e-9;
      else if (op === '<=' || op === '≤') holds = lhs <= rhs + 1e-9;
      else if (op === '>') holds = lhs > rhs + 1e-9;
      else if (op === '>=' || op === '≥') holds = lhs >= rhs - 1e-9;
      return { ok: true, value: holds };
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : 'Unable to evaluate predicate comparison.',
      };
    }
  };

  const out = evaluateAtom(expr);
  if (!out.ok) return out;
  const subText = Object.entries(env)
    .map(([k, v]) => `${k}=${v}`)
    .join(', ');
  return {
    ok: true,
    value: out.value,
    note: `(${subText}) ⇒ ${out.value ? 'True' : 'False'}`,
  };
}

export function solvePredicateLogic(params: {
  quantifier: 'forall' | 'exists' | 'forall_exists' | 'exists_forall';
  rawDomain: string;
  predicate: string;
}): PredicateSolveResult {
  const { quantifier, rawDomain, predicate } = params;
  const fail = (msg: string): PredicateSolveResult => ({
    ok: false,
    error: msg,
    steps: [],
    finalAnswer: '',
    truthValue: false,
    rows: [],
    quantifierLabel: '',
  });

  const domainTokens = rawDomain
    .replace(/^\{|\}$/g, '')
    .split(/[\s,;]+/)
    .map((t) => t.trim())
    .filter(Boolean);

  if (domainTokens.length === 0) {
    return fail('Enter domain values separated by commas, e.g. 1, 2, 3, 4, 5.');
  }

  const domain = domainTokens.map(Number);
  if (domain.some((n) => !Number.isFinite(n))) {
    return fail('Predicate domain values must be real numbers (e.g. -2, -1, 0, 1, 2).');
  }

  if (domain.length > 25) {
    return fail('Use at most 25 domain elements for finite quantifier evaluation.');
  }

  const isNested = quantifier === 'forall_exists' || quantifier === 'exists_forall';
  const rows: PredicateRow[] = [];

  if (!isNested) {
    for (const x of domain) {
      const evalRes = evalPredicateExpr(predicate, { x });
      if (!evalRes.ok) return fail(evalRes.error);
      rows.push({
        xValue: String(x),
        satisfied: evalRes.value,
        evaluationNote: evalRes.note,
      });
    }

    const trueCount = rows.filter((r) => r.satisfied).length;
    const isForAll = quantifier === 'forall';
    const truthValue = isForAll ? trueCount === rows.length : trueCount > 0;
    const qSymbol = isForAll ? `∀x ∈ D, P(x)` : `∃x ∈ D, P(x)`;

    const witnessOrCounter = isForAll
      ? rows.find((r) => !r.satisfied)?.xValue
      : rows.find((r) => r.satisfied)?.xValue;

    const steps: SolverStep[] = [
      {
        title: 'Define Finite Universe of Discourse D',
        detail: `Evaluate predicate P(x): "${predicate.trim()}" over |D| = ${domain.length} elements.`,
        math: `D = {${domain.join(', ')}}`,
      },
      {
        title: 'Test P(x) on Every Element x ∈ D',
        detail: `${trueCount} of ${domain.length} element(s) satisfy P(x).`,
        math: rows
          .slice(0, 8)
          .map((r) => `P(${r.xValue})=${r.satisfied ? 'T' : 'F'}`)
          .join('  |  '),
      },
      {
        title: isForAll
          ? 'Apply Universal Quantifier Rule (∀x)'
          : 'Apply Existential Quantifier Rule (∃x)',
        detail: isForAll
          ? truthValue
            ? 'Every element in D makes P(x) True.'
            : `Counterexample found at x = ${witnessOrCounter} where P(${witnessOrCounter}) is False.`
          : truthValue
            ? `Witness found at x = ${witnessOrCounter} where P(${witnessOrCounter}) is True.`
            : 'No element in D satisfies P(x).',
        math: `${qSymbol} ≡ ${truthValue ? 'TRUE' : 'FALSE'}`,
      },
    ];

    return {
      ok: true,
      classification: isForAll ? 'Universal Quantifier (∀)' : 'Existential Quantifier (∃)',
      simplifiedForm: `${qSymbol} (${truthValue ? 'True' : 'False'})`,
      formula: isForAll
        ? '∀x P(x) ≡ P(x₁) ∧ P(x₂) ∧ … ∧ P(xₙ)'
        : '∃x P(x) ≡ P(x₁) ∨ P(x₂) ∨ … ∨ P(xₙ)',
      steps,
      finalAnswer: `${truthValue ? 'TRUE' : 'FALSE'} — ${
        isForAll
          ? truthValue
            ? 'Holds for all x ∈ D'
            : `False (Counterexample: x = ${witnessOrCounter})`
          : truthValue
            ? `True (Witness: x = ${witnessOrCounter})`
            : 'False (No witness in D)'
      }`,
      truthValue,
      rows,
      quantifierLabel: qSymbol,
    };
  }

  // Nested quantifier: ∀x ∃y P(x,y) or ∃x ∀y P(x,y)
  for (const x of domain) {
    let xPass = quantifier === 'forall_exists' ? false : true;
    let witnessY: string | undefined;

    for (const y of domain) {
      const res = evalPredicateExpr(predicate, { x, y });
      if (!res.ok) return fail(res.error);
      if (quantifier === 'forall_exists' && res.value) {
        xPass = true;
        witnessY = String(y);
        break;
      }
      if (quantifier === 'exists_forall' && !res.value) {
        xPass = false;
        witnessY = String(y);
        break;
      }
    }

    rows.push({
      xValue: String(x),
      yWitness: witnessY,
      satisfied: xPass,
      evaluationNote:
        quantifier === 'forall_exists'
          ? xPass
            ? `∃y=${witnessY} satisfies P(${x},${witnessY})`
            : `No y ∈ D satisfies P(${x}, y)`
          : xPass
            ? `Holds for all y ∈ D when x=${x}`
            : `Counterexample y=${witnessY} fails P(${x},${witnessY})`,
    });
  }

  const truthValue =
    quantifier === 'forall_exists'
      ? rows.every((r) => r.satisfied)
      : rows.some((r) => r.satisfied);
  const qSymbol =
    quantifier === 'forall_exists' ? '∀x ∃y, P(x, y)' : '∃x ∀y, P(x, y)';

  const steps: SolverStep[] = [
    {
      title: 'Define Domain D for Nested Quantifiers',
      detail: `Test "${predicate.trim()}" over D × D (${domain.length} × ${domain.length} = ${domain.length * domain.length} pairs).`,
      math: `D = {${domain.join(', ')}}`,
    },
    {
      title: 'Evaluate Inner Quantifier for Each x ∈ D',
      detail: rows.map((r) => `x=${r.xValue}: ${r.satisfied ? 'True' : 'False'}`).join('  |  '),
    },
    {
      title: 'Determine Outer Quantifier Truth Value',
      detail:
        quantifier === 'forall_exists'
          ? truthValue
            ? 'Every x ∈ D has at least one matching y ∈ D.'
            : `Failed for x = ${rows.find((r) => !r.satisfied)?.xValue}.`
          : truthValue
            ? `Witness x = ${rows.find((r) => r.satisfied)?.xValue} works for every y ∈ D.`
            : 'No single x ∈ D works for every y ∈ D.',
      math: `${qSymbol} ≡ ${truthValue ? 'TRUE' : 'FALSE'}`,
    },
  ];

  return {
    ok: true,
    classification:
      quantifier === 'forall_exists'
        ? 'Nested Quantifier (∀x ∃y)'
        : 'Nested Quantifier (∃x ∀y)',
    simplifiedForm: `${qSymbol} (${truthValue ? 'True' : 'False'})`,
    formula:
      quantifier === 'forall_exists'
        ? '∀x ∃y P(x, y): for every x there exists a y'
        : '∃x ∀y P(x, y): there exists one fixed x for all y',
    steps,
    finalAnswer: `${truthValue ? 'TRUE' : 'FALSE'} (${qSymbol})`,
    truthValue,
    rows,
    quantifierLabel: qSymbol,
  };
}
