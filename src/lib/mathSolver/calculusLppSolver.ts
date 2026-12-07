import { formatMathNumber, type SolverOutcome, type SolverStep } from './types';

// --- Symbolic Expression AST for Single-Variable Differentiation (x) ---
type Expr =
  | { kind: 'num'; value: number }
  | { kind: 'var' }
  | { kind: 'neg'; arg: Expr }
  | { kind: 'add'; left: Expr; right: Expr }
  | { kind: 'sub'; left: Expr; right: Expr }
  | { kind: 'mul'; left: Expr; right: Expr }
  | { kind: 'div'; left: Expr; right: Expr }
  | { kind: 'pow'; base: Expr; exp: Expr }
  | { kind: 'fn'; name: 'sin' | 'cos' | 'tan' | 'ln' | 'exp' | 'sqrt'; arg: Expr };

type Tok =
  | { type: 'NUM'; value: number }
  | { type: 'VAR' }
  | { type: 'FN'; name: 'sin' | 'cos' | 'tan' | 'ln' | 'exp' | 'sqrt' }
  | { type: 'OP'; op: '+' | '-' | '*' | '/' | '^' }
  | { type: 'LPAREN' }
  | { type: 'RPAREN' };

function tokenizeExpr(raw: string): Tok[] {
  const s = raw.trim();
  const tokens: Tok[] = [];
  let i = 0;

  while (i < s.length) {
    const ch = s[i];
    if (/\s/.test(ch)) {
      i++;
      continue;
    }
    if (ch === '(') {
      tokens.push({ type: 'LPAREN' });
      i++;
      continue;
    }
    if (ch === ')') {
      tokens.push({ type: 'RPAREN' });
      i++;
      continue;
    }
    if (ch === '+' || ch === '-' || ch === '*' || ch === '/' || ch === '^') {
      tokens.push({ type: 'OP', op: ch });
      i++;
      continue;
    }
    if (ch === '−') {
      tokens.push({ type: 'OP', op: '-' });
      i++;
      continue;
    }

    if (/\d|\./.test(ch)) {
      let numStr = '';
      while (i < s.length && /[\d.]/.test(s[i])) {
        numStr += s[i];
        i++;
      }
      const val = Number(numStr);
      if (!Number.isFinite(val)) throw new Error(`Invalid number "${numStr}".`);
      tokens.push({ type: 'NUM', value: val });
      continue;
    }

    if (/[A-Za-z]/.test(ch)) {
      let word = '';
      while (i < s.length && /[A-Za-z]/.test(s[i])) {
        word += s[i];
        i++;
      }
      const lower = word.toLowerCase();
      if (lower === 'x') tokens.push({ type: 'VAR' });
      else if (lower === 'e') tokens.push({ type: 'NUM', value: Math.E });
      else if (lower === 'pi') tokens.push({ type: 'NUM', value: Math.PI });
      else if (lower === 'sin' || lower === 'cos' || lower === 'tan' || lower === 'ln' || lower === 'exp' || lower === 'sqrt') {
        tokens.push({ type: 'FN', name: lower });
      } else if (lower === 'log') {
        tokens.push({ type: 'FN', name: 'ln' });
      } else {
        throw new Error(`Unsupported symbol "${word}". Use variable x and standard functions (sin, cos, tan, ln, exp, sqrt).`);
      }
      continue;
    }

    throw new Error(`Unsupported character "${ch}".`);
  }

  // Insert implicit multiplication (e.g. 2x, 3(x+1), x sin(x), (x+1)(x-1))
  const out: Tok[] = [];
  for (const tok of tokens) {
    const prev = out[out.length - 1];
    const prevAtom =
      prev &&
      (prev.type === 'NUM' || prev.type === 'VAR' || prev.type === 'RPAREN');
    const currAtom =
      tok.type === 'VAR' ||
      tok.type === 'FN' ||
      tok.type === 'LPAREN' ||
      (tok.type === 'NUM' && prev?.type === 'RPAREN');
    if (prevAtom && currAtom) {
      out.push({ type: 'OP', op: '*' });
    }
    out.push(tok);
  }
  return out;
}

function parseExpr(raw: string): Expr {
  const tokens = tokenizeExpr(raw);
  let pos = 0;
  const peek = () => tokens[pos];
  const consume = () => tokens[pos++];

  const parseAdd = (): Expr => {
    let left = parseMul();
    while (
      peek()?.type === 'OP' &&
      ((peek() as { type: 'OP'; op: string }).op === '+' ||
        (peek() as { type: 'OP'; op: string }).op === '-')
    ) {
      const op = (consume() as { type: 'OP'; op: '+' | '-' }).op;
      const right = parseMul();
      left = op === '+' ? { kind: 'add', left, right } : { kind: 'sub', left, right };
    }
    return left;
  };

  const parseMul = (): Expr => {
    let left = parseUnary();
    while (
      peek()?.type === 'OP' &&
      ((peek() as { type: 'OP'; op: string }).op === '*' ||
        (peek() as { type: 'OP'; op: string }).op === '/')
    ) {
      const op = (consume() as { type: 'OP'; op: '*' | '/' }).op;
      const right = parseUnary();
      left = op === '*' ? { kind: 'mul', left, right } : { kind: 'div', left, right };
    }
    return left;
  };

  const parseUnary = (): Expr => {
    if (peek()?.type === 'OP' && (peek() as { type: 'OP'; op: string }).op === '-') {
      consume();
      return { kind: 'neg', arg: parseUnary() };
    }
    if (peek()?.type === 'OP' && (peek() as { type: 'OP'; op: string }).op === '+') {
      consume();
      return parseUnary();
    }
    return parsePow();
  };

  const parsePow = (): Expr => {
    const base = parsePrimary();
    if (peek()?.type === 'OP' && (peek() as { type: 'OP'; op: string }).op === '^') {
      consume();
      const exp = parseUnary();
      return { kind: 'pow', base, exp };
    }
    return base;
  };

  const parsePrimary = (): Expr => {
    const tok = peek();
    if (!tok) throw new Error('Unexpected end of expression.');
    if (tok.type === 'NUM') {
      consume();
      return { kind: 'num', value: tok.value };
    }
    if (tok.type === 'VAR') {
      consume();
      return { kind: 'var' };
    }
    if (tok.type === 'FN') {
      consume();
      if (peek()?.type !== 'LPAREN') {
        throw new Error(`Expected "(" after function ${tok.name}.`);
      }
      consume();
      const arg = parseAdd();
      if (peek()?.type !== 'RPAREN') {
        throw new Error(`Missing ")" after ${tok.name}(...).`);
      }
      consume();
      return { kind: 'fn', name: tok.name, arg };
    }
    if (tok.type === 'LPAREN') {
      consume();
      const inner = parseAdd();
      if (peek()?.type !== 'RPAREN') {
        throw new Error('Missing closing parenthesis ")".');
      }
      consume();
      return inner;
    }
    throw new Error('Invalid syntax in expression.');
  };

  const ast = parseAdd();
  if (pos !== tokens.length) {
    throw new Error('Unexpected extra tokens in expression.');
  }
  return ast;
}

function evalAst(e: Expr, x: number): number {
  switch (e.kind) {
    case 'num':
      return e.value;
    case 'var':
      return x;
    case 'neg':
      return -evalAst(e.arg, x);
    case 'add':
      return evalAst(e.left, x) + evalAst(e.right, x);
    case 'sub':
      return evalAst(e.left, x) - evalAst(e.right, x);
    case 'mul':
      return evalAst(e.left, x) * evalAst(e.right, x);
    case 'div':
      return evalAst(e.left, x) / evalAst(e.right, x);
    case 'pow':
      return Math.pow(evalAst(e.base, x), evalAst(e.exp, x));
    case 'fn': {
      const a = evalAst(e.arg, x);
      switch (e.name) {
        case 'sin':
          return Math.sin(a);
        case 'cos':
          return Math.cos(a);
        case 'tan':
          return Math.tan(a);
        case 'ln':
          return Math.log(a);
        case 'exp':
          return Math.exp(a);
        case 'sqrt':
          return Math.sqrt(a);
      }
    }
  }
}

function isZero(e: Expr): boolean {
  return e.kind === 'num' && Math.abs(e.value) < 1e-10;
}
function isOne(e: Expr): boolean {
  return e.kind === 'num' && Math.abs(e.value - 1) < 1e-10;
}
function isEConstant(e: Expr): boolean {
  return e.kind === 'num' && Math.abs(e.value - Math.E) < 1e-9;
}

function simplifyAst(e: Expr): Expr {
  switch (e.kind) {
    case 'num':
    case 'var':
      return e;
    case 'neg': {
      const a = simplifyAst(e.arg);
      if (a.kind === 'num') return { kind: 'num', value: -a.value };
      if (a.kind === 'neg') return a.arg;
      return { kind: 'neg', arg: a };
    }
    case 'add': {
      const l = simplifyAst(e.left);
      const r = simplifyAst(e.right);
      if (isZero(l)) return r;
      if (isZero(r)) return l;
      if (l.kind === 'num' && r.kind === 'num') {
        return { kind: 'num', value: l.value + r.value };
      }
      if (r.kind === 'neg') return simplifyAst({ kind: 'sub', left: l, right: r.arg });
      if (r.kind === 'num' && r.value < 0) {
        return { kind: 'sub', left: l, right: { kind: 'num', value: -r.value } };
      }
      return { kind: 'add', left: l, right: r };
    }
    case 'sub': {
      const l = simplifyAst(e.left);
      const r = simplifyAst(e.right);
      if (isZero(r)) return l;
      if (isZero(l)) return simplifyAst({ kind: 'neg', arg: r });
      if (l.kind === 'num' && r.kind === 'num') {
        return { kind: 'num', value: l.value - r.value };
      }
      return { kind: 'sub', left: l, right: r };
    }
    case 'mul': {
      const l = simplifyAst(e.left);
      const r = simplifyAst(e.right);
      if (isZero(l) || isZero(r)) return { kind: 'num', value: 0 };
      if (isOne(l)) return r;
      if (isOne(r)) return l;
      if (l.kind === 'num' && r.kind === 'num') {
        return { kind: 'num', value: l.value * r.value };
      }
      // Put constant on the left for cleaner formatting like 6*x
      if (r.kind === 'num' && l.kind !== 'num') {
        return simplifyAst({ kind: 'mul', left: r, right: l });
      }
      // Combine c1 * (c2 * rest)
      if (l.kind === 'num' && r.kind === 'mul' && r.left.kind === 'num') {
        return simplifyAst({
          kind: 'mul',
          left: { kind: 'num', value: l.value * r.left.value },
          right: r.right,
        });
      }
      return { kind: 'mul', left: l, right: r };
    }
    case 'div': {
      const l = simplifyAst(e.left);
      const r = simplifyAst(e.right);
      if (isZero(l)) return { kind: 'num', value: 0 };
      if (isOne(r)) return l;
      if (l.kind === 'num' && r.kind === 'num' && Math.abs(r.value) > 1e-10) {
        return { kind: 'num', value: l.value / r.value };
      }
      return { kind: 'div', left: l, right: r };
    }
    case 'pow': {
      const b = simplifyAst(e.base);
      const ex = simplifyAst(e.exp);
      if (isZero(ex)) return { kind: 'num', value: 1 };
      if (isOne(ex)) return b;
      if (isZero(b)) return { kind: 'num', value: 0 };
      if (b.kind === 'num' && ex.kind === 'num') {
        return { kind: 'num', value: Math.pow(b.value, ex.value) };
      }
      return { kind: 'pow', base: b, exp: ex };
    }
    case 'fn':
      return { kind: 'fn', name: e.name, arg: simplifyAst(e.arg) };
  }
}

function formatAst(e: Expr, parentPrec = 0): string {
  switch (e.kind) {
    case 'num':
      if (isEConstant(e)) return 'e';
      if (Math.abs(e.value - Math.PI) < 1e-9) return 'π';
      return formatMathNumber(e.value, false);
    case 'var':
      return 'x';
    case 'neg': {
      const inner = formatAst(e.arg, 3);
      const out = `-${inner}`;
      return parentPrec > 3 ? `(${out})` : out;
    }
    case 'add': {
      const out = `${formatAst(e.left, 1)} + ${formatAst(e.right, 1)}`;
      return parentPrec > 1 ? `(${out})` : out;
    }
    case 'sub': {
      const out = `${formatAst(e.left, 1)} - ${formatAst(e.right, 2)}`;
      return parentPrec > 1 ? `(${out})` : out;
    }
    case 'mul': {
      const lStr = formatAst(e.left, 2);
      const rStr = formatAst(e.right, 2);
      const omitDot =
        e.left.kind === 'num' &&
        !isEConstant(e.left) &&
        (e.right.kind === 'var' ||
          e.right.kind === 'fn' ||
          e.right.kind === 'pow');
      const out = omitDot ? `${lStr}${rStr}` : `${lStr}·${rStr}`;
      return parentPrec > 2 ? `(${out})` : out;
    }
    case 'div': {
      const out = `${formatAst(e.left, 2)} / ${formatAst(e.right, 3)}`;
      return parentPrec > 2 ? `(${out})` : out;
    }
    case 'pow': {
      const baseNeedParens =
        e.base.kind === 'add' ||
        e.base.kind === 'sub' ||
        e.base.kind === 'mul' ||
        e.base.kind === 'div' ||
        e.base.kind === 'neg';
      const bStr = baseNeedParens ? `(${formatAst(e.base)})` : formatAst(e.base, 4);
      const eStr =
        e.exp.kind === 'add' ||
        e.exp.kind === 'sub' ||
        e.exp.kind === 'mul' ||
        e.exp.kind === 'div'
          ? `(${formatAst(e.exp)})`
          : formatAst(e.exp, 4);
      const out = `${bStr}^${eStr}`;
      return parentPrec > 4 ? `(${out})` : out;
    }
    case 'fn':
      return `${e.name}(${formatAst(e.arg)})`;
  }
}

function containsVar(e: Expr): boolean {
  switch (e.kind) {
    case 'num':
      return false;
    case 'var':
      return true;
    case 'neg':
    case 'fn':
      return containsVar(e.arg);
    case 'add':
    case 'sub':
    case 'mul':
    case 'div':
      return containsVar(e.left) || containsVar(e.right);
    case 'pow':
      return containsVar(e.base) || containsVar(e.exp);
  }
}

function differentiateAst(e: Expr, ruleLogs: string[]): Expr {
  switch (e.kind) {
    case 'num':
      return { kind: 'num', value: 0 };
    case 'var':
      return { kind: 'num', value: 1 };
    case 'neg':
      return { kind: 'neg', arg: differentiateAst(e.arg, ruleLogs) };
    case 'add':
      ruleLogs.push('Sum Rule: d/dx[u + v] = u′ + v′');
      return {
        kind: 'add',
        left: differentiateAst(e.left, ruleLogs),
        right: differentiateAst(e.right, ruleLogs),
      };
    case 'sub':
      ruleLogs.push('Difference Rule: d/dx[u − v] = u′ − v′');
      return {
        kind: 'sub',
        left: differentiateAst(e.left, ruleLogs),
        right: differentiateAst(e.right, ruleLogs),
      };
    case 'mul': {
      if (!containsVar(e.left)) {
        ruleLogs.push(
          `Constant Multiple Rule: d/dx[${formatAst(e.left)}·v] = ${formatAst(e.left)}·v′`
        );
        return {
          kind: 'mul',
          left: e.left,
          right: differentiateAst(e.right, ruleLogs),
        };
      }
      if (!containsVar(e.right)) {
        ruleLogs.push(
          `Constant Multiple Rule: d/dx[u·${formatAst(e.right)}] = ${formatAst(e.right)}·u′`
        );
        return {
          kind: 'mul',
          left: e.right,
          right: differentiateAst(e.left, ruleLogs),
        };
      }
      ruleLogs.push(
        `Product Rule: d/dx[(${formatAst(e.left)})(${formatAst(e.right)})] = u′v + uv′`
      );
      return {
        kind: 'add',
        left: {
          kind: 'mul',
          left: differentiateAst(e.left, ruleLogs),
          right: e.right,
        },
        right: {
          kind: 'mul',
          left: e.left,
          right: differentiateAst(e.right, ruleLogs),
        },
      };
    }
    case 'div': {
      if (!containsVar(e.right)) {
        return {
          kind: 'div',
          left: differentiateAst(e.left, ruleLogs),
          right: e.right,
        };
      }
      ruleLogs.push(
        `Quotient Rule: d/dx[(${formatAst(e.left)}) / (${formatAst(e.right)})] = (u′v − uv′) / v²`
      );
      return {
        kind: 'div',
        left: {
          kind: 'sub',
          left: {
            kind: 'mul',
            left: differentiateAst(e.left, ruleLogs),
            right: e.right,
          },
          right: {
            kind: 'mul',
            left: e.left,
            right: differentiateAst(e.right, ruleLogs),
          },
        },
        right: { kind: 'pow', base: e.right, exp: { kind: 'num', value: 2 } },
      };
    }
    case 'pow': {
      const bHasX = containsVar(e.base);
      const eHasX = containsVar(e.exp);
      if (!bHasX && !eHasX) return { kind: 'num', value: 0 };

      if (bHasX && !eHasX) {
        // Power + Chain rule: n * u^(n-1) * u'
        ruleLogs.push(
          `Power${e.base.kind !== 'var' ? ' & Chain' : ''} Rule: d/dx[${formatAst(e.base)}^${formatAst(e.exp)}] = ${formatAst(e.exp)}·${formatAst(e.base)}^(${formatAst(e.exp)}−1)`
        );
        return {
          kind: 'mul',
          left: {
            kind: 'mul',
            left: e.exp,
            right: {
              kind: 'pow',
              base: e.base,
              exp: { kind: 'sub', left: e.exp, right: { kind: 'num', value: 1 } },
            },
          },
          right: differentiateAst(e.base, ruleLogs),
        };
      }

      if (!bHasX && eHasX) {
        if (isEConstant(e.base)) {
          ruleLogs.push(`Exponential Rule: d/dx[e^u] = e^u · u′`);
          return {
            kind: 'mul',
            left: e,
            right: differentiateAst(e.exp, ruleLogs),
          };
        }
        ruleLogs.push(
          `Exponential Rule: d/dx[${formatAst(e.base)}^u] = ${formatAst(e.base)}^u · ln(${formatAst(e.base)}) · u′`
        );
        return {
          kind: 'mul',
          left: {
            kind: 'mul',
            left: e,
            right: { kind: 'fn', name: 'ln', arg: e.base },
          },
          right: differentiateAst(e.exp, ruleLogs),
        };
      }

      // General f(x)^g(x) = f^g * (g' ln f + g f'/f)
      ruleLogs.push('Logarithmic Differentiation for u(x)^v(x)');
      return {
        kind: 'mul',
        left: e,
        right: {
          kind: 'add',
          left: {
            kind: 'mul',
            left: differentiateAst(e.exp, ruleLogs),
            right: { kind: 'fn', name: 'ln', arg: e.base },
          },
          right: {
            kind: 'div',
            left: {
              kind: 'mul',
              left: e.exp,
              right: differentiateAst(e.base, ruleLogs),
            },
            right: e.base,
          },
        },
      };
    }
    case 'fn': {
      const innerDeriv = differentiateAst(e.arg, ruleLogs);
      const isChain = e.arg.kind !== 'var';
      let outer: Expr;
      switch (e.name) {
        case 'sin':
          ruleLogs.push(
            `Trig${isChain ? ' + Chain' : ''} Rule: d/dx[sin(u)] = cos(u)${isChain ? '·u′' : ''}`
          );
          outer = { kind: 'fn', name: 'cos', arg: e.arg };
          break;
        case 'cos':
          ruleLogs.push(
            `Trig${isChain ? ' + Chain' : ''} Rule: d/dx[cos(u)] = −sin(u)${isChain ? '·u′' : ''}`
          );
          outer = { kind: 'neg', arg: { kind: 'fn', name: 'sin', arg: e.arg } };
          break;
        case 'tan':
          ruleLogs.push(
            `Trig${isChain ? ' + Chain' : ''} Rule: d/dx[tan(u)] = 1 / cos²(u)${isChain ? '·u′' : ''}`
          );
          outer = {
            kind: 'div',
            left: { kind: 'num', value: 1 },
            right: {
              kind: 'pow',
              base: { kind: 'fn', name: 'cos', arg: e.arg },
              exp: { kind: 'num', value: 2 },
            },
          };
          break;
        case 'ln':
          ruleLogs.push(
            `Logarithm${isChain ? ' + Chain' : ''} Rule: d/dx[ln(u)] = u′ / u`
          );
          return { kind: 'div', left: innerDeriv, right: e.arg };
        case 'exp':
          ruleLogs.push(`Exponential Rule: d/dx[exp(u)] = exp(u)·u′`);
          outer = e;
          break;
        case 'sqrt':
          ruleLogs.push(`Square Root Rule: d/dx[√u] = u′ / (2√u)`);
          return {
            kind: 'div',
            left: innerDeriv,
            right: { kind: 'mul', left: { kind: 'num', value: 2 }, right: e },
          };
      }
      return { kind: 'mul', left: outer, right: innerDeriv };
    }
  }
}

export function solveSymbolicDerivative(
  rawExpr: string,
  evalAtX?: string
): SolverOutcome {
  if (!rawExpr.trim()) {
    return {
      ok: false,
      error: 'Enter an expression in x (e.g. 3x^3 - 5x^2 + 2x - 7 or x^2 * sin(x)).',
      steps: [],
      finalAnswer: '',
    };
  }

  try {
    const ast = simplifyAst(parseExpr(rawExpr));
    const ruleLogs: string[] = [];
    const rawDeriv = differentiateAst(ast, ruleLogs);
    const deriv = simplifyAst(rawDeriv);

    const uniqueRules = Array.from(new Set(ruleLogs));
    const derivText = formatAst(deriv);

    const steps: SolverStep[] = [
      {
        title: 'Parse Function f(x)',
        detail: 'Identify terms and outer/inner composite structure.',
        math: `f(x) = ${formatAst(ast)}`,
      },
      {
        title: 'Apply Differentiation Rules',
        detail:
          uniqueRules.length > 0
            ? uniqueRules.join('  |  ')
            : 'Constant / Identity Rule applied.',
        math: `d/dx [${formatAst(ast)}] = ${formatAst(rawDeriv)}`,
      },
      {
        title: 'Simplify Derivative Expression',
        detail: 'Combine constants and remove zero/identity factors.',
        math: `f′(x) = ${derivText}`,
      },
    ];

    let finalAnswer = `f′(x) = ${derivText}`;

    const xStr = evalAtX?.trim() ?? '';
    if (xStr !== '') {
      const x0 = Number(xStr);
      if (Number.isFinite(x0)) {
        const fx0 = evalAst(ast, x0);
        const fpx0 = evalAst(deriv, x0);
        steps.push({
          title: `Evaluate at x = ${formatMathNumber(x0, false)}`,
          detail: `Substitute x = ${formatMathNumber(x0, false)} into f(x) and f′(x).`,
          math: `f(${formatMathNumber(x0, false)}) = ${formatMathNumber(fx0, false)}   |   f′(${formatMathNumber(x0, false)}) = ${formatMathNumber(fpx0, false)}`,
        });
        finalAnswer += `  (at x = ${formatMathNumber(x0, false)}: f′ = ${formatMathNumber(fpx0, false)})`;
      }
    }

    return {
      ok: true,
      formula: 'Symbolic Differentiation (Power, Product, Quotient & Chain Rules)',
      steps,
      finalAnswer,
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Unable to parse expression.',
      steps: [],
      finalAnswer: '',
    };
  }
}

// --- Critical Points & Local Extrema (Polynomial up to Degree 4) ---
function extractPolyCoeffs(e: Expr): number[] | null {
  // Returns [c0, c1, c2, c3, c4] for sum c_k x^k, or null if non-polynomial / deg > 4
  const addArr = (a: number[], b: number[], sign = 1) => {
    const len = Math.max(a.length, b.length);
    return Array.from({ length: len }, (_, i) => (a[i] ?? 0) + sign * (b[i] ?? 0));
  };
  const mulArr = (a: number[], b: number[]) => {
    const res = Array(a.length + b.length - 1).fill(0);
    for (let i = 0; i < a.length; i++) {
      for (let j = 0; j < b.length; j++) {
        res[i + j] += a[i] * b[j];
      }
    }
    return res;
  };

  switch (e.kind) {
    case 'num':
      return [e.value];
    case 'var':
      return [0, 1];
    case 'neg': {
      const inner = extractPolyCoeffs(e.arg);
      return inner ? inner.map((v) => -v) : null;
    }
    case 'add': {
      const l = extractPolyCoeffs(e.left);
      const r = extractPolyCoeffs(e.right);
      return l && r ? addArr(l, r, 1) : null;
    }
    case 'sub': {
      const l = extractPolyCoeffs(e.left);
      const r = extractPolyCoeffs(e.right);
      return l && r ? addArr(l, r, -1) : null;
    }
    case 'mul': {
      const l = extractPolyCoeffs(e.left);
      const r = extractPolyCoeffs(e.right);
      return l && r ? mulArr(l, r) : null;
    }
    case 'div': {
      const l = extractPolyCoeffs(e.left);
      if (l && e.right.kind === 'num' && Math.abs(e.right.value) > 1e-10) {
        const divisor = e.right.value;
        return l.map((v) => v / divisor);
      }
      return null;
    }
    case 'pow': {
      if (
        e.exp.kind === 'num' &&
        Number.isInteger(e.exp.value) &&
        e.exp.value >= 0 &&
        e.exp.value <= 4
      ) {
        const base = extractPolyCoeffs(e.base);
        if (!base) return null;
        let acc = [1];
        for (let k = 0; k < e.exp.value; k++) {
          acc = mulArr(acc, base);
        }
        return acc;
      }
      return null;
    }
    case 'fn':
      return null;
  }
}

function trimPoly(c: number[]): number[] {
  const copy = [...c];
  while (copy.length > 1 && Math.abs(copy[copy.length - 1]) < 1e-10) {
    copy.pop();
  }
  return copy;
}

function evalPoly(c: number[], x: number): number {
  let acc = 0;
  for (let i = c.length - 1; i >= 0; i--) {
    acc = acc * x + c[i];
  }
  return acc;
}

function derivPoly(c: number[]): number[] {
  if (c.length <= 1) return [0];
  return trimPoly(c.slice(1).map((val, idx) => val * (idx + 1)));
}

function formatPoly(c: number[]): string {
  const parts: string[] = [];
  for (let deg = c.length - 1; deg >= 0; deg--) {
    const coeff = c[deg];
    if (Math.abs(coeff) < 1e-10) continue;
    const abs = Math.abs(coeff);
    const sign = coeff < 0 ? (parts.length === 0 ? '−' : ' − ') : parts.length === 0 ? '' : ' + ';
    const numStr = deg > 0 && Math.abs(abs - 1) < 1e-9 ? '' : formatMathNumber(abs, false);
    const xStr = deg === 0 ? '' : deg === 1 ? 'x' : `x^${deg}`;
    parts.push(`${sign}${numStr}${xStr}`);
  }
  return parts.length > 0 ? parts.join('') : '0';
}

function findRealRootsDegUpTo3(p: number[]): number[] {
  const c = trimPoly(p);
  const deg = c.length - 1;
  if (deg <= 0) return [];
  if (deg === 1) {
    return [-c[0] / c[1]];
  }
  if (deg === 2) {
    const [C, B, A] = c;
    const disc = B * B - 4 * A * C;
    if (disc < -1e-9) return [];
    if (Math.abs(disc) <= 1e-9) return [-B / (2 * A)];
    const s = Math.sqrt(disc);
    return [(-B - s) / (2 * A), (-B + s) / (2 * A)].sort((x, y) => x - y);
  }
  // Degree 3: Cardano / trig formula for real roots of a3*x^3 + a2*x^2 + a1*x + a0 = 0
  const [d, cc, b, a] = c;
  const p0 = (3 * a * cc - b * b) / (3 * a * a);
  const q0 =
    (2 * b * b * b - 9 * a * b * cc + 27 * a * a * d) / (27 * a * a * a);
  const shift = -b / (3 * a);
  const disc = (q0 * q0) / 4 + (p0 * p0 * p0) / 27;

  const roots: number[] = [];
  if (disc > 1e-10) {
    const s = Math.sqrt(disc);
    const t = Math.cbrt(-q0 / 2 + s) + Math.cbrt(-q0 / 2 - s);
    roots.push(t + shift);
  } else if (Math.abs(disc) <= 1e-10) {
    if (Math.abs(q0) < 1e-10) {
      roots.push(shift);
    } else {
      const u = Math.cbrt(-q0 / 2);
      roots.push(2 * u + shift, -u + shift);
    }
  } else {
    const r = 2 * Math.sqrt(-p0 / 3);
    const phi = Math.acos(
      Math.max(-1, Math.min(1, (3 * q0) / (p0 * r)))
    );
    for (let k = 0; k < 3; k++) {
      roots.push(r * Math.cos((phi - 2 * Math.PI * k) / 3) + shift);
    }
  }

  roots.sort((x, y) => x - y);
  const deduped: number[] = [];
  for (const r of roots) {
    if (deduped.length === 0 || Math.abs(r - deduped[deduped.length - 1]) > 1e-6) {
      deduped.push(r);
    }
  }
  return deduped;
}

export interface CriticalPointRow {
  x: string;
  fx: string;
  fDoublePrime: string;
  classification: 'Local Minimum' | 'Local Maximum' | 'Inflection / Saddle';
}

export interface CriticalPointsResult extends SolverOutcome {
  points: CriticalPointRow[];
}

export function solveCriticalPoints(rawExpr: string): CriticalPointsResult {
  const emptyFail = (msg: string): CriticalPointsResult => ({
    ok: false,
    error: msg,
    steps: [],
    finalAnswer: '',
    points: [],
  });

  if (!rawExpr.trim()) {
    return emptyFail('Enter a polynomial function f(x) up to degree 4 (e.g. 2x^3 - 3x^2 - 12x + 5).');
  }

  try {
    const ast = simplifyAst(parseExpr(rawExpr));
    const poly = extractPolyCoeffs(ast);
    if (!poly) {
      return emptyFail(
        'Critical points finder supports polynomial functions up to degree 4 (e.g. 2x^3 - 3x^2 - 12x + 5).'
      );
    }
    const trimmed = trimPoly(poly);
    if (trimmed.length - 1 > 4) {
      return emptyFail('Please enter a polynomial of degree 4 or less.');
    }

    const d1 = derivPoly(trimmed);
    const d2 = derivPoly(d1);

    const steps: SolverStep[] = [
      {
        title: 'Compute First & Second Derivatives',
        detail: 'Differentiate f(x) twice with respect to x.',
        math: `f′(x) = ${formatPoly(d1)}   |   f″(x) = ${formatPoly(d2)}`,
      },
    ];

    if (d1.length <= 1) {
      steps.push({
        title: 'Solve f′(x) = 0',
        detail:
          Math.abs(d1[0]) < 1e-9
            ? 'f(x) is constant; every point is stationary.'
            : `f′(x) = ${formatMathNumber(d1[0], false)} ≠ 0, so there are no critical points.`,
      });
      return {
        ok: true,
        formula: 'f′(x) = 0 and Second Derivative Test f″(c)',
        steps,
        finalAnswer: 'No isolated critical points',
        points: [],
      };
    }

    const roots = findRealRootsDegUpTo3(d1);
    steps.push({
      title: 'Find Critical Points by Solving f′(x) = 0',
      detail:
        roots.length > 0
          ? `Real solution(s): x = ${roots.map((r) => formatMathNumber(r, true)).join(', ')}.`
          : 'f′(x) = 0 has no real roots, so f(x) is strictly monotonic with no local extrema.',
      math:
        roots.length > 0
          ? `${formatPoly(d1)} = 0  ⇒  x ∈ { ${roots.map((r) => formatMathNumber(r, true)).join(', ')} }`
          : undefined,
    });

    const points: CriticalPointRow[] = [];
    for (const c of roots) {
      const fc = evalPoly(trimmed, c);
      const f2c = evalPoly(d2, c);
      let cls: CriticalPointRow['classification'];
      if (f2c > 1e-7) {
        cls = 'Local Minimum';
      } else if (f2c < -1e-7) {
        cls = 'Local Maximum';
      } else {
        const leftSlope = evalPoly(d1, c - 0.05);
        const rightSlope = evalPoly(d1, c + 0.05);
        if (leftSlope < 0 && rightSlope > 0) cls = 'Local Minimum';
        else if (leftSlope > 0 && rightSlope < 0) cls = 'Local Maximum';
        else cls = 'Inflection / Saddle';
      }

      points.push({
        x: formatMathNumber(c, true),
        fx: formatMathNumber(fc, true),
        fDoublePrime: formatMathNumber(f2c, true),
        classification: cls,
      });
    }

    if (points.length > 0) {
      steps.push({
        title: 'Classify via Second Derivative Test f″(c)',
        detail: points
          .map(
            (p) =>
              `At x = ${p.x}: f(${p.x}) = ${p.fx}, f″(${p.x}) = ${p.fDoublePrime} ⇒ ${p.classification}`
          )
          .join('  |  '),
      });
    }

    return {
      ok: true,
      formula: 'f′(c) = 0;  f″(c) > 0 ⇒ Min,  f″(c) < 0 ⇒ Max',
      steps,
      finalAnswer:
        points.length > 0
          ? points.map((p) => `${p.classification} at (${p.x}, ${p.fx})`).join(' · ')
          : 'No real critical points',
      points,
    };
  } catch (err) {
    return emptyFail(
      err instanceof Error ? err.message : 'Unable to analyze function.'
    );
  }
}

// --- 2-Variable Linear Programming (Corner-Point Method) ---
export interface LppConstraint {
  a: number;
  b: number;
  op: '<=' | '>=' | '=';
  rhs: number;
}

export interface LppVertexRow {
  x: number;
  y: number;
  xLabel: string;
  yLabel: string;
  zLabel: string;
  zValue: number;
  isOptimal: boolean;
}

export interface LppSolveResult extends SolverOutcome {
  vertices: LppVertexRow[];
  optimalZ?: string;
  optimalPoint?: string;
}

export function solveLppCornerPoint(params: {
  sense: 'max' | 'min';
  c1: number;
  c2: number;
  constraints: LppConstraint[];
  nonNegative: boolean;
}): LppSolveResult {
  const { sense, c1, c2, constraints, nonNegative } = params;
  const fail = (msg: string): LppSolveResult => ({
    ok: false,
    error: msg,
    steps: [],
    finalAnswer: '',
    vertices: [],
  });

  if (constraints.length === 0) {
    return fail('Add at least one linear constraint.');
  }

  const allConstraints: LppConstraint[] = [...constraints];
  if (nonNegative) {
    allConstraints.push({ a: 1, b: 0, op: '>=', rhs: 0 }); // x >= 0
    allConstraints.push({ a: 0, b: 1, op: '>=', rhs: 0 }); // y >= 0
  }

  const eps = 1e-7;
  const satisfies = (x: number, y: number, con: LppConstraint): boolean => {
    const lhs = con.a * x + con.b * y;
    if (con.op === '<=') return lhs <= con.rhs + eps;
    if (con.op === '>=') return lhs >= con.rhs - eps;
    return Math.abs(lhs - con.rhs) <= eps;
  };

  // Compute all pairwise intersections between boundary lines a*x + b*y = rhs
  const candidates: Array<{ x: number; y: number; from: string }> = [];
  for (let i = 0; i < allConstraints.length; i++) {
    for (let j = i + 1; j < allConstraints.length; j++) {
      const L1 = allConstraints[i];
      const L2 = allConstraints[j];
      const det = L1.a * L2.b - L2.a * L1.b;
      if (Math.abs(det) < 1e-9) continue; // Parallel lines
      const x = (L1.rhs * L2.b - L2.rhs * L1.b) / det;
      const y = (L1.a * L2.rhs - L2.a * L1.rhs) / det;
      candidates.push({
        x: Math.abs(x) < 1e-9 ? 0 : x,
        y: Math.abs(y) < 1e-9 ? 0 : y,
        from: `L${i + 1} ∩ L${j + 1}`,
      });
    }
  }

  const feasiblePoints: Array<{ x: number; y: number }> = [];
  for (const pt of candidates) {
    if (allConstraints.every((c) => satisfies(pt.x, pt.y, c))) {
      const dup = feasiblePoints.some(
        (existing) =>
          Math.abs(existing.x - pt.x) < 1e-6 &&
          Math.abs(existing.y - pt.y) < 1e-6
      );
      if (!dup) feasiblePoints.push({ x: pt.x, y: pt.y });
    }
  }

  const steps: SolverStep[] = [
    {
      title: 'Objective Function & Constraints',
      detail: `${sense === 'max' ? 'Maximize' : 'Minimize'} Z = ${formatMathNumber(c1, false)}x + ${formatMathNumber(c2, false)}y subject to ${constraints.length} constraint(s)${nonNegative ? ' and x ≥ 0, y ≥ 0' : ''}.`,
      math: constraints
        .map(
          (con, i) =>
            `L${i + 1}: ${formatMathNumber(con.a, false)}x + ${formatMathNumber(con.b, false)}y ${con.op === '<=' ? '≤' : con.op === '>=' ? '≥' : '='} ${formatMathNumber(con.rhs, false)}`
        )
        .join('  |  '),
    },
  ];

  if (feasiblePoints.length === 0) {
    steps.push({
      title: 'Feasible Region Check',
      detail: 'No intersection point satisfies all constraints simultaneously — the feasible region is empty (Infeasible LPP).',
    });
    return {
      ok: true,
      formula: 'Corner-Point Theorem (Fundamental Theorem of LPP)',
      steps,
      finalAnswer: 'Infeasible Solution (No common feasible region)',
      vertices: [],
    };
  }

  // Check if feasible region is unbounded in objective direction by testing a ray from a feasible vertex
  const testPoint = feasiblePoints[0];
  const rayDirs: Array<[number, number]> = [
    [1, 0],
    [0, 1],
    [1, 1],
    [1, 2],
    [2, 1],
    [-1, 0],
    [0, -1],
    [-1, -1],
  ];
  let isUnboundedInObjective = false;
  const BIG = 1e4;
  for (const [dx, dy] of rayDirs) {
    const farX = testPoint.x + dx * BIG;
    const farY = testPoint.y + dy * BIG;
    if (allConstraints.every((c) => satisfies(farX, farY, c))) {
      const dz = c1 * dx + c2 * dy;
      if ((sense === 'max' && dz > 1e-7) || (sense === 'min' && dz < -1e-7)) {
        isUnboundedInObjective = true;
        break;
      }
    }
  }

  let bestZ = sense === 'max' ? -Infinity : Infinity;
  for (const pt of feasiblePoints) {
    const z = c1 * pt.x + c2 * pt.y;
    if (sense === 'max' && z > bestZ) bestZ = z;
    if (sense === 'min' && z < bestZ) bestZ = z;
  }

  const rows: LppVertexRow[] = feasiblePoints.map((pt) => {
    const z = c1 * pt.x + c2 * pt.y;
    return {
      x: pt.x,
      y: pt.y,
      xLabel: formatMathNumber(pt.x, true),
      yLabel: formatMathNumber(pt.y, true),
      zValue: z,
      zLabel: formatMathNumber(z, true),
      isOptimal: !isUnboundedInObjective && Math.abs(z - bestZ) < 1e-6,
    };
  });

  steps.push({
    title: 'Find Feasible Corner Points (Boundary Intersections)',
    detail: `Found ${rows.length} feasible vertex/vertices satisfying every constraint.`,
    math: rows.map((r) => `(${r.xLabel}, ${r.yLabel})`).join(',  '),
  });

  steps.push({
    title: 'Evaluate Objective Z = c₁x + c₂y at Every Corner Point',
    detail: rows
      .map((r) => `At (${r.xLabel}, ${r.yLabel}): Z = ${r.zLabel}`)
      .join('  |  '),
  });

  if (isUnboundedInObjective) {
    steps.push({
      title: 'Unbounded Optimal Direction',
      detail: `The feasible region extends indefinitely in a direction that improves Z, so Z is Unbounded for ${sense === 'max' ? 'maximization' : 'minimization'}.`,
    });
    return {
      ok: true,
      formula: 'Corner-Point Method (2-Variable LPP)',
      steps,
      finalAnswer: `Unbounded (${sense === 'max' ? 'No finite maximum' : 'No finite minimum'})`,
      vertices: rows,
    };
  }

  const optVertices = rows.filter((r) => r.isOptimal);
  const optPointLabel = optVertices
    .map((v) => `(${v.xLabel}, ${v.yLabel})`)
    .join(' and ');
  const optZLabel = formatMathNumber(bestZ, true);

  steps.push({
    title: `Select Optimal ${sense === 'max' ? 'Maximum' : 'Minimum'} Value`,
    detail: `Optimal objective Z* = ${optZLabel} occurs at ${optPointLabel}.`,
    math: `Z* = ${optZLabel} at (x*, y*) = ${optPointLabel}`,
  });

  return {
    ok: true,
    formula: 'Optimal value of Z = c₁x + c₂y occurs at a feasible corner point',
    steps,
    finalAnswer: `${sense === 'max' ? 'Max' : 'Min'} Z* = ${optZLabel} at ${optPointLabel}`,
    vertices: rows,
    optimalZ: optZLabel,
    optimalPoint: optPointLabel,
  };
}
