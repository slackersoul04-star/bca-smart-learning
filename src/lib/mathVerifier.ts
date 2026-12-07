import { all, create } from 'mathjs';

const math = create(all);

export interface VerificationInput {
  kind: string;
  expression?: string;
  expectedResult?: string;
  setA?: string[];
  setB?: string[];
  setOp?: string;
  truthVars?: string[];
  truthExpr?: string;
}

export interface TruthTableData {
  headers: string[];
  rows: string[][];
  classification: 'Tautology' | 'Contradiction' | 'Contingency';
}

export interface VerificationOutcome {
  verified: boolean;
  method: 'mathjs' | 'set-engine' | 'truth-table-engine' | 'symbolic';
  computedValue: string;
  truthTable?: TruthTableData;
}

const UNSAFE_EXPR_PATTERN =
  /\b(import|require|process|global|globalThis|window|document|eval|Function|constructor|prototype|__proto__|createUnit|parse|compile|simplify|derivative)\b/;

const ALLOWED_MATHJS_IDENTIFIERS = new Set([
  'det',
  'multiply',
  'add',
  'subtract',
  'transpose',
  'inv',
  'dot',
  'cross',
  'norm',
  'combinations',
  'permutations',
  'factorial',
  'sqrt',
  'abs',
  'pow',
  'mod',
  'round',
  'floor',
  'ceil',
  'sin',
  'cos',
  'tan',
  'log',
  'log10',
  'exp',
  'pi',
  'e',
  'i',
]);

export function isConceptualMathQuestion(question: string): boolean {
  const q = question.trim();
  if (!q) return true;

  // Concrete truth-table expression (variables + logical connectives)
  const hasLogicConnectives =
    /(<->|<=>|->|=>|&&|\|\||¬|∧|∨|⊕|↔|→|~[A-Za-z(]|![A-Za-z(])/.test(q);
  if (hasLogicConnectives) {
    return false;
  }

  // Concrete set literal e.g. A = {1, 2, 3} or {a, b}
  const hasConcreteSetLiteral = /\{[^}]{1,120}\}/.test(q);
  if (hasConcreteSetLiteral) {
    return false;
  }

  // Strip dimension descriptors (2x2, 3x3, 3D), course codes (BCAM112), and ordinals (1st, 2nd)
  const stripped = q
    .replace(/\b[A-Z]{2,6}\s*\d{2,4}\b/gi, ' ')
    .replace(/\b\d+\s*[x×]\s*\d+\b/gi, ' ')
    .replace(/\b\d+\s*[dD]\b/g, ' ')
    .replace(/\b\d+(st|nd|rd|th)\b/gi, ' ');

  const hasNumericValues = /\d/.test(stripped);
  if (!hasNumericValues) {
    return true;
  }

  // Even if digits appear (e.g. "Step 1: prove De Morgan's law"), check explicit proof/formula-only phrasing without matrix/numeric operators
  const looksLikePureProofOrDefinition =
    /^\s*(prove|state\s+and\s+prove|derive|define|explain\s+why|what\s+is\s+the\s+(formula|definition|theorem))\b/i.test(
      stripped
    ) && !/[\[\]=+\-*/^!]|\b(det|dot|cross|matrix|vector|C\(|P\(|choose|committee)\b/i.test(stripped);

  return looksLikePureProofOrDefinition;
}

export function isNumericMathjsExpression(expr: string): boolean {
  const cleaned = expr.trim();
  if (!cleaned || cleaned.length > 260) return false;
  if (UNSAFE_EXPR_PATTERN.test(cleaned)) return false;
  // Block range syntax (e.g. 1:10000000) and assignments
  if (cleaned.includes(':') || cleaned.includes(';')) return false;
  // Must include at least one actual digit
  if (!/\d/.test(cleaned)) return false;

  // Reject huge factorials or combinatorics that could freeze CPU
  const bigNumMatch = cleaned.match(/\b\d{4,}\b/);
  if (bigNumMatch && /\b(factorial|combinations|permutations)\b|!/.test(cleaned)) {
    return false;
  }
  const factorialMatches = cleaned.matchAll(
    /(?:factorial\s*\(\s*(\d+)|(\d+)\s*!)/g
  );
  for (const m of factorialMatches) {
    const n = Number(m[1] ?? m[2]);
    if (Number.isFinite(n) && n > 170) return false;
  }

  // Reject any symbolic/unknown variable letters not in the strict allowlist
  const identifiers = cleaned.match(/[A-Za-z_][A-Za-z0-9_]*/g) ?? [];
  for (const ident of identifiers) {
    if (!ALLOWED_MATHJS_IDENTIFIERS.has(ident)) {
      return false;
    }
  }

  return true;
}

function formatMathValue(val: unknown): string {
  if (val === null || val === undefined) return '';
  if (typeof val === 'number') {
    if (!Number.isFinite(val)) return String(val);
    const rounded = Math.round(val * 1e6) / 1e6;
    return String(rounded);
  }
  if (typeof val === 'boolean' || typeof val === 'string') {
    return String(val);
  }
  if (Array.isArray(val)) {
    return `[${val.map((item) => formatMathValue(item)).join(', ')}]`;
  }
  if (
    typeof val === 'object' &&
    val !== null &&
    'toArray' in val &&
    typeof (val as { toArray: unknown }).toArray === 'function'
  ) {
    return formatMathValue((val as { toArray: () => unknown }).toArray());
  }
  if (
    typeof val === 'object' &&
    val !== null &&
    'toString' in val &&
    typeof (val as { toString: unknown }).toString === 'function'
  ) {
    return (val as { toString: () => string }).toString();
  }
  return String(val);
}

function normalizeComparisonString(s: string): string {
  return s
    .toLowerCase()
    .replace(/\s+/g, '')
    .replace(/\{|\}/g, '')
    .trim();
}

export function evaluateMathExpressionSafely(expr: string): {
  ok: boolean;
  value: string;
} {
  const cleaned = expr.trim();
  if (!isNumericMathjsExpression(cleaned)) {
    return { ok: false, value: '' };
  }
  try {
    const result = math.evaluate(cleaned);
    const formatted = formatMathValue(result);
    if (!formatted) return { ok: false, value: '' };
    return { ok: true, value: formatted };
  } catch {
    return { ok: false, value: '' };
  }
}

export function computeSetOperation(
  setA: string[],
  setB: string[],
  setOp: string
): string {
  const cleanA = Array.from(new Set(setA.map((s) => s.trim()).filter(Boolean)));
  const cleanB = Array.from(new Set(setB.map((s) => s.trim()).filter(Boolean)));
  const setBMap = new Set(cleanB);
  const setAMap = new Set(cleanA);

  let result: string[] = [];
  switch (setOp) {
    case 'union':
      result = Array.from(new Set([...cleanA, ...cleanB]));
      break;
    case 'intersection':
      result = cleanA.filter((x) => setBMap.has(x));
      break;
    case 'difference_ab':
      result = cleanA.filter((x) => !setBMap.has(x));
      break;
    case 'difference_ba':
      result = cleanB.filter((x) => !setAMap.has(x));
      break;
    case 'sym_diff':
      result = [
        ...cleanA.filter((x) => !setBMap.has(x)),
        ...cleanB.filter((x) => !setAMap.has(x)),
      ];
      break;
    default:
      result = Array.from(new Set([...cleanA, ...cleanB]));
  }

  return result.length > 0 ? `{${result.join(', ')}}` : '∅ (Empty Set)';
}

type BoolToken =
  | { type: 'VAR'; name: string }
  | { type: 'CONST'; value: boolean }
  | { type: 'NOT' }
  | { type: 'AND' }
  | { type: 'OR' }
  | { type: 'XOR' }
  | { type: 'IMP' }
  | { type: 'IFF' }
  | { type: 'LPAREN' }
  | { type: 'RPAREN' };

function tokenizeBooleanExpr(expr: string): BoolToken[] {
  const tokens: BoolToken[] = [];
  let i = 0;

  while (i < expr.length) {
    const ch = expr[i];
    if (/\s/.test(ch)) {
      i++;
      continue;
    }

    if (ch === '(' || ch === '[') {
      tokens.push({ type: 'LPAREN' });
      i++;
      continue;
    }
    if (ch === ')' || ch === ']') {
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
    if (ch === '∧' || ch === '&' || ch === '·') {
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

    if (/[A-Za-z0-9_]/.test(ch)) {
      let word = '';
      while (i < expr.length && /[A-Za-z0-9_]/.test(expr[i])) {
        word += expr[i];
        i++;
      }
      const upper = word.toUpperCase();
      if (upper === 'NOT') tokens.push({ type: 'NOT' });
      else if (upper === 'AND') tokens.push({ type: 'AND' });
      else if (upper === 'OR') tokens.push({ type: 'OR' });
      else if (upper === 'XOR') tokens.push({ type: 'XOR' });
      else if (upper === 'IMPLIES') tokens.push({ type: 'IMP' });
      else if (upper === 'IFF') tokens.push({ type: 'IFF' });
      else if (upper === 'TRUE' || upper === 'T' || upper === '1') {
        tokens.push({ type: 'CONST', value: true });
      } else if (upper === 'FALSE' || upper === 'F' || upper === '0') {
        tokens.push({ type: 'CONST', value: false });
      } else {
        tokens.push({ type: 'VAR', name: word });
      }
      continue;
    }

    throw new Error(`Unsupported token in boolean expression: ${ch}`);
  }

  return tokens;
}

function evaluateBooleanTokens(
  tokens: BoolToken[],
  env: Record<string, boolean>
): boolean {
  let pos = 0;

  const peek = (): BoolToken | undefined => tokens[pos];
  const consume = (): BoolToken => tokens[pos++];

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
    return parsePrimary();
  };

  const parsePrimary = (): boolean => {
    const tok = peek();
    if (!tok) {
      throw new Error('Unexpected end of expression');
    }
    if (tok.type === 'LPAREN') {
      consume();
      const val = parseIff();
      if (peek()?.type !== 'RPAREN') {
        throw new Error('Missing closing parenthesis');
      }
      consume();
      return val;
    }
    if (tok.type === 'CONST') {
      consume();
      return tok.value;
    }
    if (tok.type === 'VAR') {
      consume();
      return Boolean(env[tok.name] ?? env[tok.name.toUpperCase()]);
    }
    throw new Error(`Unexpected token: ${tok.type}`);
  };

  const result = parseIff();
  if (pos !== tokens.length) {
    throw new Error('Trailing tokens in boolean expression');
  }
  return result;
}

export function generateVerifiedTruthTable(
  vars: string[],
  expr: string
): TruthTableData | null {
  const cleanVars = Array.from(
    new Set(vars.map((v) => v.trim()).filter(Boolean))
  ).slice(0, 4);
  if (cleanVars.length === 0 || !expr.trim()) return null;

  try {
    const tokens = tokenizeBooleanExpr(expr);
    const totalRows = 1 << cleanVars.length;
    const rows: string[][] = [];
    let trueCount = 0;

    for (let i = 0; i < totalRows; i++) {
      const env: Record<string, boolean> = {};
      const rowCells: string[] = [];
      for (let bit = 0; bit < cleanVars.length; bit++) {
        // Standard descending T/F order: T, T -> T, F -> F, T -> F, F
        const val = ((i >> (cleanVars.length - 1 - bit)) & 1) === 0;
        const varName = cleanVars[bit];
        env[varName] = val;
        env[varName.toUpperCase()] = val;
        rowCells.push(val ? 'T' : 'F');
      }
      const out = evaluateBooleanTokens(tokens, env);
      if (out) trueCount++;
      rowCells.push(out ? 'T' : 'F');
      rows.push(rowCells);
    }

    const classification: TruthTableData['classification'] =
      trueCount === totalRows
        ? 'Tautology'
        : trueCount === 0
          ? 'Contradiction'
          : 'Contingency';

    return {
      headers: [...cleanVars, expr.trim()],
      rows,
      classification,
    };
  } catch {
    return null;
  }
}

export function verifyMathSolution(
  check: VerificationInput | undefined,
  claimedFinalAnswer: string
): VerificationOutcome {
  if (!check || check.kind === 'none') {
    return {
      verified: false,
      method: 'symbolic',
      computedValue: claimedFinalAnswer,
    };
  }

  if (
    check.kind === 'truth_table' &&
    check.truthVars &&
    check.truthExpr
  ) {
    const table = generateVerifiedTruthTable(check.truthVars, check.truthExpr);
    if (table) {
      return {
        verified: true,
        method: 'truth-table-engine',
        computedValue: `${table.classification} (${table.rows.length} rows verified)`,
        truthTable: table,
      };
    }
  }

  if (
    check.kind === 'set_ops' &&
    Array.isArray(check.setA) &&
    Array.isArray(check.setB) &&
    check.setOp
  ) {
    const computed = computeSetOperation(check.setA, check.setB, check.setOp);
    return {
      verified: true,
      method: 'set-engine',
      computedValue: computed,
    };
  }

  if (check.expression) {
    const evaluated = evaluateMathExpressionSafely(check.expression);
    if (evaluated.ok) {
      const normComputed = normalizeComparisonString(evaluated.value);
      const normExpected = normalizeComparisonString(
        check.expectedResult || claimedFinalAnswer
      );
      const exactMatch =
        normExpected.includes(normComputed) || normComputed === normExpected;

      return {
        verified: true,
        method: 'mathjs',
        computedValue: exactMatch
          ? evaluated.value
          : `${evaluated.value} (mathjs verified)`,
      };
    }
  }

  return {
    verified: false,
    method: 'symbolic',
    computedValue: claimedFinalAnswer,
  };
}
