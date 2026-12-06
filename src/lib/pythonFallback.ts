// Deterministic offline Python 3 subset interpreter (zero eval / Function usage)
// Used automatically when the browser is offline or WebAssembly Pyodide cannot be reached.

export interface PythonRunResult {
  stdout: string;
  error: string | null;
  errorLine: number | null;
  engine: 'pyodide' | 'offline-fallback';
}

type PyValue =
  | number
  | string
  | boolean
  | null
  | PyValue[]
  | Record<string, unknown>;

interface PyFunction {
  __isPyFn: true;
  name: string;
  params: string[];
  body: Stmt[];
}

class ReturnSignal {
  value: PyValue;
  constructor(value: PyValue) {
    this.value = value;
  }
}
class BreakSignal {}
class ContinueSignal {}

class PyRuntimeError extends Error {
  line: number;
  constructor(message: string, line: number) {
    super(message);
    this.line = line;
  }
}

type Stmt =
  | { kind: 'assign'; target: string; op: string; expr: string; line: number }
  | { kind: 'expr'; expr: string; line: number }
  | { kind: 'return'; expr: string; line: number }
  | { kind: 'break'; line: number }
  | { kind: 'continue'; line: number }
  | { kind: 'import'; module: string; line: number }
  | {
      kind: 'if';
      branches: { cond: string | null; body: Stmt[]; line: number }[];
      line: number;
    }
  | { kind: 'for'; varName: string; iterExpr: string; body: Stmt[]; line: number }
  | { kind: 'while'; cond: string; body: Stmt[]; line: number }
  | { kind: 'def'; name: string; params: string[]; body: Stmt[]; line: number }
  | {
      kind: 'try';
      tryBody: Stmt[];
      exceptBody: Stmt[];
      exceptVar?: string;
      line: number;
    };

function splitTopLevel(str: string, delimiter = ','): string[] {
  const parts: string[] = [];
  let current = '';
  let depth = 0;
  let quote: string | null = null;

  for (let i = 0; i < str.length; i++) {
    const ch = str[i];
    if (quote) {
      current += ch;
      if (ch === '\\' && i + 1 < str.length) {
        current += str[++i];
        continue;
      }
      if (ch === quote) quote = null;
      continue;
    }
    if (ch === '"' || ch === "'") {
      quote = ch;
      current += ch;
      continue;
    }
    if (ch === '(' || ch === '[' || ch === '{') depth++;
    if (ch === ')' || ch === ']' || ch === '}') depth--;

    if (depth === 0 && str.startsWith(delimiter, i)) {
      parts.push(current.trim());
      current = '';
      i += delimiter.length - 1;
      continue;
    }
    current += ch;
  }
  if (current.trim() !== '') {
    parts.push(current.trim());
  }
  return parts;
}

function stripInlineComment(line: string): string {
  let quote: string | null = null;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (quote) {
      if (ch === '\\') {
        i++;
        continue;
      }
      if (ch === quote) quote = null;
      continue;
    }
    if (ch === '"' || ch === "'") quote = ch;
    else if (ch === '#') return line.slice(0, i);
  }
  return line;
}

function parseBlock(
  lines: { indent: number; text: string; lineNo: number }[],
  startIdx: number,
  expectedIndent: number
): { stmts: Stmt[]; nextIdx: number } {
  const stmts: Stmt[] = [];
  let i = startIdx;

  while (i < lines.length) {
    const cur = lines[i];
    if (cur.indent < expectedIndent) break;
    if (cur.indent > expectedIndent) {
      throw new PyRuntimeError(
        `IndentationError: unexpected indent on line ${cur.lineNo}`,
        cur.lineNo
      );
    }

    const txt = cur.text;

    if (txt.startsWith('def ')) {
      const m = txt.match(/^def\s+([A-Za-z_]\w*)\s*\(([^)]*)\)\s*:$/);
      if (!m) {
        throw new PyRuntimeError(
          `SyntaxError: invalid function definition on line ${cur.lineNo}`,
          cur.lineNo
        );
      }
      const params = m[2]
        .split(',')
        .map((p) => p.trim().split('=')[0].trim())
        .filter(Boolean);
      const nextLine = lines[i + 1];
      if (!nextLine || nextLine.indent <= cur.indent) {
        throw new PyRuntimeError(
          `IndentationError: expected an indented block after line ${cur.lineNo}`,
          cur.lineNo
        );
      }
      const inner = parseBlock(lines, i + 1, nextLine.indent);
      stmts.push({
        kind: 'def',
        name: m[1],
        params,
        body: inner.stmts,
        line: cur.lineNo,
      });
      i = inner.nextIdx;
      continue;
    }

    if (txt.startsWith('if ') && txt.endsWith(':')) {
      const branches: { cond: string | null; body: Stmt[]; line: number }[] = [];
      const cond = txt.slice(3, -1).trim();
      const nextLine = lines[i + 1];
      if (!nextLine || nextLine.indent <= cur.indent) {
        throw new PyRuntimeError(
          `IndentationError: expected an indented block after if on line ${cur.lineNo}`,
          cur.lineNo
        );
      }
      let inner = parseBlock(lines, i + 1, nextLine.indent);
      branches.push({ cond, body: inner.stmts, line: cur.lineNo });
      i = inner.nextIdx;

      while (i < lines.length && lines[i].indent === expectedIndent) {
        const branchTxt = lines[i].text;
        if (branchTxt.startsWith('elif ') && branchTxt.endsWith(':')) {
          const elifCond = branchTxt.slice(5, -1).trim();
          const bNext = lines[i + 1];
          if (!bNext || bNext.indent <= expectedIndent) {
            throw new PyRuntimeError(
              `IndentationError: expected indented block after elif on line ${lines[i].lineNo}`,
              lines[i].lineNo
            );
          }
          inner = parseBlock(lines, i + 1, bNext.indent);
          branches.push({
            cond: elifCond,
            body: inner.stmts,
            line: lines[i].lineNo,
          });
          i = inner.nextIdx;
        } else if (branchTxt === 'else:') {
          const bNext = lines[i + 1];
          if (!bNext || bNext.indent <= expectedIndent) {
            throw new PyRuntimeError(
              `IndentationError: expected indented block after else on line ${lines[i].lineNo}`,
              lines[i].lineNo
            );
          }
          inner = parseBlock(lines, i + 1, bNext.indent);
          branches.push({
            cond: null,
            body: inner.stmts,
            line: lines[i].lineNo,
          });
          i = inner.nextIdx;
          break;
        } else {
          break;
        }
      }

      stmts.push({ kind: 'if', branches, line: cur.lineNo });
      continue;
    }

    if (txt.startsWith('for ')) {
      const m = txt.match(/^for\s+([A-Za-z_]\w*)\s+in\s+(.+):$/);
      if (!m) {
        throw new PyRuntimeError(
          `SyntaxError: invalid for loop on line ${cur.lineNo}`,
          cur.lineNo
        );
      }
      const nextLine = lines[i + 1];
      if (!nextLine || nextLine.indent <= cur.indent) {
        throw new PyRuntimeError(
          `IndentationError: expected indented block after for on line ${cur.lineNo}`,
          cur.lineNo
        );
      }
      const inner = parseBlock(lines, i + 1, nextLine.indent);
      stmts.push({
        kind: 'for',
        varName: m[1],
        iterExpr: m[2].trim(),
        body: inner.stmts,
        line: cur.lineNo,
      });
      i = inner.nextIdx;
      continue;
    }

    if (txt.startsWith('while ') && txt.endsWith(':')) {
      const cond = txt.slice(6, -1).trim();
      const nextLine = lines[i + 1];
      if (!nextLine || nextLine.indent <= cur.indent) {
        throw new PyRuntimeError(
          `IndentationError: expected indented block after while on line ${cur.lineNo}`,
          cur.lineNo
        );
      }
      const inner = parseBlock(lines, i + 1, nextLine.indent);
      stmts.push({
        kind: 'while',
        cond,
        body: inner.stmts,
        line: cur.lineNo,
      });
      i = inner.nextIdx;
      continue;
    }

    if (txt === 'try:') {
      const nextLine = lines[i + 1];
      if (!nextLine || nextLine.indent <= cur.indent) {
        throw new PyRuntimeError(
          `IndentationError: expected indented block after try on line ${cur.lineNo}`,
          cur.lineNo
        );
      }
      const tryInner = parseBlock(lines, i + 1, nextLine.indent);
      i = tryInner.nextIdx;
      let exceptBody: Stmt[] = [];
      let exceptVar: string | undefined;
      if (
        i < lines.length &&
        lines[i].indent === expectedIndent &&
        lines[i].text.startsWith('except') &&
        lines[i].text.endsWith(':')
      ) {
        const exMatch = lines[i].text.match(/^except(?:\s+[^:]+?\s+as\s+([A-Za-z_]\w*))?.*:$/);
        if (exMatch && exMatch[1]) exceptVar = exMatch[1];
        const eNext = lines[i + 1];
        if (!eNext || eNext.indent <= expectedIndent) {
          throw new PyRuntimeError(
            `IndentationError: expected indented block after except on line ${lines[i].lineNo}`,
            lines[i].lineNo
          );
        }
        const exInner = parseBlock(lines, i + 1, eNext.indent);
        exceptBody = exInner.stmts;
        i = exInner.nextIdx;
      }
      stmts.push({
        kind: 'try',
        tryBody: tryInner.stmts,
        exceptBody,
        exceptVar,
        line: cur.lineNo,
      });
      continue;
    }

    if (txt.startsWith('import ')) {
      stmts.push({
        kind: 'import',
        module: txt.slice(7).trim(),
        line: cur.lineNo,
      });
      i++;
      continue;
    }

    if (txt === 'break') {
      stmts.push({ kind: 'break', line: cur.lineNo });
      i++;
      continue;
    }
    if (txt === 'continue') {
      stmts.push({ kind: 'continue', line: cur.lineNo });
      i++;
      continue;
    }
    if (txt === 'return' || txt.startsWith('return ')) {
      stmts.push({
        kind: 'return',
        expr: txt === 'return' ? 'None' : txt.slice(7).trim(),
        line: cur.lineNo,
      });
      i++;
      continue;
    }

    const assignMatch = txt.match(
      /^([A-Za-z_]\w*(?:\s*,\s*[A-Za-z_]\w*)*)\s*(\+=|-=|\*=|\/=|%=|=)\s*(.+)$/
    );
    if (assignMatch && !txt.includes('==')) {
      stmts.push({
        kind: 'assign',
        target: assignMatch[1],
        op: assignMatch[2],
        expr: assignMatch[3].trim(),
        line: cur.lineNo,
      });
      i++;
      continue;
    }

    stmts.push({ kind: 'expr', expr: txt, line: cur.lineNo });
    i++;
  }

  return { stmts, nextIdx: i };
}

function pyRepr(v: PyValue): string {
  if (v === null) return 'None';
  if (typeof v === 'boolean') return v ? 'True' : 'False';
  if (typeof v === 'string') return v;
  if (typeof v === 'number') return String(v);
  if (Array.isArray(v)) {
    return `[${v
      .map((item) => (typeof item === 'string' ? `'${item}'` : pyRepr(item)))
      .join(', ')}]`;
  }
  if (typeof v === 'object') {
    const entries = Object.entries(v).map(([k, val]) =>
      `'${k}': ${typeof val === 'string' ? `'${val}'` : pyRepr(val as PyValue)}`
    );
    return `{${entries.join(', ')}}`;
  }
  return String(v);
}

function isTruthy(v: PyValue): boolean {
  if (v === null || v === false || v === 0 || v === '') return false;
  if (Array.isArray(v)) return v.length > 0;
  if (typeof v === 'object') return Object.keys(v).length > 0;
  return true;
}

export function runFallbackPython(
  code: string,
  stdinText = ''
): PythonRunResult {
  const rawLines = code.replace(/\r\n/g, '\n').split('\n');
  const parsedLines: { indent: number; text: string; lineNo: number }[] = [];

  for (let idx = 0; idx < rawLines.length; idx++) {
    const cleaned = stripInlineComment(rawLines[idx]);
    if (!cleaned.trim()) continue;
    const indent = cleaned.match(/^ */)?.[0].length ?? 0;
    parsedLines.push({
      indent,
      text: cleaned.trim(),
      lineNo: idx + 1,
    });
  }

  if (parsedLines.length === 0) {
    return {
      stdout: '',
      error: null,
      errorLine: null,
      engine: 'offline-fallback',
    };
  }

  let stmts: Stmt[] = [];
  try {
    stmts = parseBlock(parsedLines, 0, parsedLines[0].indent).stmts;
  } catch (err) {
    if (err instanceof PyRuntimeError) {
      return {
        stdout: '',
        error: err.message,
        errorLine: err.line,
        engine: 'offline-fallback',
      };
    }
    return {
      stdout: '',
      error: err instanceof Error ? err.message : 'SyntaxError',
      errorLine: 1,
      engine: 'offline-fallback',
    };
  }

  const outputChunks: string[] = [];
  const stdinLines = stdinText.replace(/\r\n/g, '\n').split('\n');
  let stdinCursor = 0;
  let opSteps = 0;
  const MAX_STEPS = 12000;

  const globalScope: Record<string, PyValue | PyFunction> = {};

  const lookupVar = (
    name: string,
    localScope: Record<string, PyValue | PyFunction>,
    line: number
  ): PyValue | PyFunction => {
    if (name in localScope) return localScope[name];
    if (name in globalScope) return globalScope[name];
    if (name === 'True') return true;
    if (name === 'False') return false;
    if (name === 'None') return null;
    throw new PyRuntimeError(
      `NameError: name '${name}' is not defined (line ${line})`,
      line
    );
  };

  const evalFString = (
    raw: string,
    scope: Record<string, PyValue | PyFunction>,
    line: number
  ): string => {
    return raw.replace(/\{([^}]+)\}/g, (_m, inner: string) => {
      const colonIdx = inner.indexOf(':');
      const exprPart = colonIdx !== -1 ? inner.slice(0, colonIdx) : inner;
      const fmtPart = colonIdx !== -1 ? inner.slice(colonIdx + 1) : '';
      const val = evalExpr(exprPart.trim(), scope, line);
      if (fmtPart && typeof val === 'number') {
        const decimals = fmtPart.match(/\.(\d+)f/);
        if (decimals) {
          return val.toFixed(Number(decimals[1]));
        }
      }
      return pyRepr(val);
    });
  };

  const evalExpr = (
    rawExpr: string,
    scope: Record<string, PyValue | PyFunction>,
    line: number
  ): PyValue => {
    const expr = rawExpr.trim();
    if (!expr) return null;

    if (++opSteps > MAX_STEPS) {
      throw new PyRuntimeError(
        `RuntimeError: execution limit exceeded (possible infinite loop near line ${line})`,
        line
      );
    }

    // f-string
    if (
      (expr.startsWith('f"') && expr.endsWith('"')) ||
      (expr.startsWith("f'") && expr.endsWith("'"))
    ) {
      return evalFString(expr.slice(2, -1), scope, line);
    }

    // string literal
    if (
      (expr.startsWith('"') && expr.endsWith('"') && expr.indexOf('"', 1) === expr.length - 1) ||
      (expr.startsWith("'") && expr.endsWith("'") && expr.indexOf("'", 1) === expr.length - 1)
    ) {
      return expr.slice(1, -1).replace(/\\n/g, '\n').replace(/\\t/g, '\t');
    }

    // boolean / None / numeric literal
    if (expr === 'True') return true;
    if (expr === 'False') return false;
    if (expr === 'None') return null;
    if (/^-?\d+(?:\.\d+)?$/.test(expr)) return Number(expr);

    // list literal
    if (expr.startsWith('[') && expr.endsWith(']')) {
      const inner = expr.slice(1, -1).trim();
      if (!inner) return [];
      return splitTopLevel(inner).map((item) => evalExpr(item, scope, line));
    }

    // dict literal
    if (expr.startsWith('{') && expr.endsWith('}')) {
      const inner = expr.slice(1, -1).trim();
      if (!inner) return {};
      const out: Record<string, unknown> = {};
      for (const pair of splitTopLevel(inner)) {
        const colonIdx = pair.indexOf(':');
        if (colonIdx === -1) {
          throw new PyRuntimeError(
            `SyntaxError: invalid dictionary entry on line ${line}`,
            line
          );
        }
        const k = pyRepr(evalExpr(pair.slice(0, colonIdx), scope, line));
        const v = evalExpr(pair.slice(colonIdx + 1), scope, line);
        out[k] = v;
      }
      return out;
    }

    // outer parentheses
    if (expr.startsWith('(') && expr.endsWith(')')) {
      let d = 0;
      let wrapsAll = true;
      let q: string | null = null;
      for (let i = 0; i < expr.length; i++) {
        const ch = expr[i];
        if (q) {
          if (ch === '\\') i++;
          else if (ch === q) q = null;
          continue;
        }
        if (ch === '"' || ch === "'") q = ch;
        else if (ch === '(') d++;
        else if (ch === ')') {
          d--;
          if (d === 0 && i < expr.length - 1) {
            wrapsAll = false;
            break;
          }
        }
      }
      if (wrapsAll) {
        const inner = expr.slice(1, -1).trim();
        const tupleParts = splitTopLevel(inner);
        if (tupleParts.length > 1) {
          return tupleParts.map((p) => evalExpr(p, scope, line));
        }
        return evalExpr(inner, scope, line);
      }
    }

    // logical or / and / not
    const orParts = splitTopLevel(expr, ' or ');
    if (orParts.length > 1) {
      for (const p of orParts) {
        const v = evalExpr(p, scope, line);
        if (isTruthy(v)) return v;
      }
      return false;
    }

    const andParts = splitTopLevel(expr, ' and ');
    if (andParts.length > 1) {
      let last: PyValue = true;
      for (const p of andParts) {
        last = evalExpr(p, scope, line);
        if (!isTruthy(last)) return last;
      }
      return last;
    }

    if (expr.startsWith('not ')) {
      return !isTruthy(evalExpr(expr.slice(4), scope, line));
    }

    // comparisons
    for (const op of ['==', '!=', '<=', '>=', ' not in ', ' in ', '<', '>']) {
      const parts = splitTopLevel(expr, op);
      if (parts.length === 2) {
        const left = evalExpr(parts[0], scope, line);
        const right = evalExpr(parts[1], scope, line);
        if (op === '==') return left === right;
        if (op === '!=') return left !== right;
        if (op === '<') return Number(left) < Number(right);
        if (op === '>') return Number(left) > Number(right);
        if (op === '<=') return Number(left) <= Number(right);
        if (op === '>=') return Number(left) >= Number(right);
        if (op === ' in ') {
          if (typeof right === 'string') return right.includes(String(left));
          if (Array.isArray(right)) return right.includes(left);
          if (right && typeof right === 'object') {
            return String(left) in right;
          }
          return false;
        }
        if (op === ' not in ') {
          if (typeof right === 'string') return !right.includes(String(left));
          if (Array.isArray(right)) return !right.includes(left);
          if (right && typeof right === 'object') {
            return !(String(left) in right);
          }
          return true;
        }
      }
    }

    // arithmetic binary ops (+, -, *, //, /, %, **)
    for (const op of ['+', '-']) {
      const parts = splitTopLevel(expr, ` ${op} `);
      if (parts.length > 1) {
        let acc = evalExpr(parts[0], scope, line);
        for (let k = 1; k < parts.length; k++) {
          const rhs = evalExpr(parts[k], scope, line);
          if (op === '+') {
            if (typeof acc === 'string' || typeof rhs === 'string') {
              acc = String(acc) + String(rhs);
            } else if (Array.isArray(acc) && Array.isArray(rhs)) {
              acc = [...acc, ...rhs];
            } else {
              acc = Number(acc) + Number(rhs);
            }
          } else {
            acc = Number(acc) - Number(rhs);
          }
        }
        return acc;
      }
    }

    for (const op of ['//', '/', '*', '%']) {
      const parts = splitTopLevel(expr, ` ${op} `);
      if (parts.length > 1) {
        let acc = evalExpr(parts[0], scope, line);
        for (let k = 1; k < parts.length; k++) {
          const rhs = evalExpr(parts[k], scope, line);
          if (op === '*') {
            if (typeof acc === 'string' && typeof rhs === 'number') {
              acc = acc.repeat(Math.max(0, Math.floor(rhs)));
            } else {
              acc = Number(acc) * Number(rhs);
            }
          } else if (op === '/') {
            if (Number(rhs) === 0) {
              throw new PyRuntimeError(
                `ZeroDivisionError: division by zero (line ${line})`,
                line
              );
            }
            acc = Number(acc) / Number(rhs);
          } else if (op === '//') {
            if (Number(rhs) === 0) {
              throw new PyRuntimeError(
                `ZeroDivisionError: integer division by zero (line ${line})`,
                line
              );
            }
            acc = Math.floor(Number(acc) / Number(rhs));
          } else {
            acc = Number(acc) % Number(rhs);
          }
        }
        return acc;
      }
    }

    // power **
    const powParts = splitTopLevel(expr, '**');
    if (powParts.length === 2) {
      return Math.pow(
        Number(evalExpr(powParts[0], scope, line)),
        Number(evalExpr(powParts[1], scope, line))
      );
    }

    // unary minus
    if (expr.startsWith('-')) {
      return -Number(evalExpr(expr.slice(1), scope, line));
    }

    // function or method call: name(...) or obj.method(...)
    const callMatch = expr.match(/^([A-Za-z_]\w*(?:\.[A-Za-z_]\w*)?)\((.*)\)$/);
    if (callMatch) {
      const fnName = callMatch[1];
      const rawArgs = callMatch[2].trim();
      const args = rawArgs ? splitTopLevel(rawArgs) : [];

      if (fnName === 'print') {
        let sep = ' ';
        let end = '\n';
        const values: string[] = [];
        for (const a of args) {
          if (a.startsWith('sep=')) {
            sep = String(evalExpr(a.slice(4), scope, line));
          } else if (a.startsWith('end=')) {
            end = String(evalExpr(a.slice(4), scope, line));
          } else {
            values.push(pyRepr(evalExpr(a, scope, line)));
          }
        }
        outputChunks.push(values.join(sep) + end);
        return null;
      }

      if (fnName === 'input') {
        const prompt = args[0] ? String(evalExpr(args[0], scope, line)) : '';
        const provided = stdinLines[stdinCursor] ?? '';
        stdinCursor++;
        if (prompt) outputChunks.push(`${prompt}${provided}\n`);
        return provided;
      }

      if (fnName === 'range') {
        const nums = args.map((a) => Number(evalExpr(a, scope, line)));
        let start = 0;
        let stop = 0;
        let step = 1;
        if (nums.length === 1) stop = nums[0];
        else if (nums.length === 2) {
          start = nums[0];
          stop = nums[1];
        } else if (nums.length >= 3) {
          start = nums[0];
          stop = nums[1];
          step = nums[2] || 1;
        }
        const out: number[] = [];
        for (
          let n = start;
          step > 0 ? n < stop : n > stop;
          n += step
        ) {
          out.push(n);
          if (out.length > 5000) break;
        }
        return out;
      }

      if (fnName === 'len') {
        const v = evalExpr(args[0], scope, line);
        if (typeof v === 'string' || Array.isArray(v)) return v.length;
        if (v && typeof v === 'object') return Object.keys(v).length;
        throw new PyRuntimeError(`TypeError: object has no len() (line ${line})`, line);
      }

      if (fnName === 'int') return parseInt(String(evalExpr(args[0], scope, line)), 10);
      if (fnName === 'float') return parseFloat(String(evalExpr(args[0], scope, line)));
      if (fnName === 'str') return pyRepr(evalExpr(args[0], scope, line));
      if (fnName === 'bool') return isTruthy(evalExpr(args[0], scope, line));
      if (fnName === 'abs') return Math.abs(Number(evalExpr(args[0], scope, line)));
      if (fnName === 'round') {
        const num = Number(evalExpr(args[0], scope, line));
        const dec = args[1] ? Number(evalExpr(args[1], scope, line)) : 0;
        const factor = Math.pow(10, dec);
        return Math.round(num * factor) / factor;
      }
      if (fnName === 'sum') {
        const arr = evalExpr(args[0], scope, line);
        if (!Array.isArray(arr)) return 0;
        return arr.reduce<number>((acc, v) => acc + Number(v), 0);
      }
      if (fnName === 'min') {
        const arr =
          args.length === 1
            ? (evalExpr(args[0], scope, line) as PyValue[])
            : args.map((a) => evalExpr(a, scope, line));
        return Math.min(...arr.map(Number));
      }
      if (fnName === 'max') {
        const arr =
          args.length === 1
            ? (evalExpr(args[0], scope, line) as PyValue[])
            : args.map((a) => evalExpr(a, scope, line));
        return Math.max(...arr.map(Number));
      }
      if (fnName === 'sorted') {
        const arr = evalExpr(args[0], scope, line);
        if (!Array.isArray(arr)) return [];
        return [...arr].sort((a, b) => Number(a) - Number(b));
      }

      // math.*
      if (fnName.startsWith('math.')) {
        const method = fnName.slice(5);
        const a0 = args[0] ? Number(evalExpr(args[0], scope, line)) : 0;
        if (method === 'sqrt') return Math.sqrt(a0);
        if (method === 'ceil') return Math.ceil(a0);
        if (method === 'floor') return Math.floor(a0);
        if (method === 'pow') {
          const a1 = Number(evalExpr(args[1], scope, line));
          return Math.pow(a0, a1);
        }
        if (method === 'factorial') {
          let f = 1;
          for (let k = 2; k <= Math.floor(a0); k++) f *= k;
          return f;
        }
      }

      // object method calls (list/str/dict)
      if (fnName.includes('.')) {
        const [objName, method] = fnName.split('.');
        const target = lookupVar(objName, scope, line);
        if (typeof target === 'string') {
          if (method === 'upper') return target.toUpperCase();
          if (method === 'lower') return target.toLowerCase();
          if (method === 'strip') return target.trim();
          if (method === 'split') {
            const sep = args[0] ? String(evalExpr(args[0], scope, line)) : undefined;
            return sep ? target.split(sep) : target.trim().split(/\s+/);
          }
        }
        if (Array.isArray(target)) {
          if (method === 'append') {
            target.push(evalExpr(args[0], scope, line));
            return null;
          }
          if (method === 'pop') return target.pop() ?? null;
          if (method === 'sort') {
            target.sort((a, b) => Number(a) - Number(b));
            return null;
          }
          if (method === 'reverse') {
            target.reverse();
            return null;
          }
        }
        if (target && typeof target === 'object' && !Array.isArray(target)) {
          if (method === 'keys') return Object.keys(target);
          if (method === 'values') return Object.values(target) as PyValue[];
          if (method === 'items') {
            return Object.entries(target).map(([k, v]) => [k, v as PyValue]);
          }
        }
      }

      // user-defined function
      const userFn = lookupVar(fnName, scope, line);
      if (
        userFn &&
        typeof userFn === 'object' &&
        '__isPyFn' in userFn
      ) {
        const fn = userFn as PyFunction;
        const fnScope: Record<string, PyValue | PyFunction> = {};
        fn.params.forEach((p, idx) => {
          fnScope[p] = args[idx] ? evalExpr(args[idx], scope, line) : null;
        });
        try {
          execBlock(fn.body, fnScope);
        } catch (sig) {
          if (sig instanceof ReturnSignal) return sig.value;
          throw sig;
        }
        return null;
      }
    }

    // math constants
    if (expr === 'math.pi') return Math.PI;
    if (expr === 'math.e') return Math.E;

    // indexing / slicing (e.g. s[::-1] or arr[0])
    const indexMatch = expr.match(/^([A-Za-z_]\w*)\[(.+)\]$/);
    if (indexMatch) {
      const base = lookupVar(indexMatch[1], scope, line);
      const sliceText = indexMatch[2].trim();
      if (sliceText === '::-1') {
        if (typeof base === 'string') return base.split('').reverse().join('');
        if (Array.isArray(base)) return [...base].reverse();
      }
      const keyVal = evalExpr(sliceText, scope, line);
      if (typeof base === 'string' && typeof keyVal === 'number') {
        const i = keyVal < 0 ? base.length + keyVal : keyVal;
        return base[i] ?? '';
      }
      if (Array.isArray(base) && typeof keyVal === 'number') {
        const i = keyVal < 0 ? base.length + keyVal : keyVal;
        return base[i] ?? null;
      }
      if (base && typeof base === 'object' && !Array.isArray(base)) {
        return ((base as Record<string, unknown>)[String(keyVal)] as PyValue) ?? null;
      }
    }

    // identifier
    if (/^[A-Za-z_]\w*$/.test(expr)) {
      const val = lookupVar(expr, scope, line);
      if (val && typeof val === 'object' && '__isPyFn' in val) return null;
      return val as PyValue;
    }

    throw new PyRuntimeError(
      `SyntaxError: unsupported expression '${expr}' on line ${line}`,
      line
    );
  };

  const execBlock = (
    block: Stmt[],
    scope: Record<string, PyValue | PyFunction>
  ) => {
    for (const stmt of block) {
      switch (stmt.kind) {
        case 'import':
          break;
        case 'def': {
          const fn: PyFunction = {
            __isPyFn: true,
            name: stmt.name,
            params: stmt.params,
            body: stmt.body,
          };
          scope[stmt.name] = fn;
          if (scope === globalScope) {
            globalScope[stmt.name] = fn;
          }
          break;
        }
        case 'assign': {
          const val = evalExpr(stmt.expr, scope, stmt.line);
          const targets = stmt.target.split(',').map((t) => t.trim());
          if (targets.length > 1 && Array.isArray(val)) {
            targets.forEach((t, idx) => {
              scope[t] = val[idx] ?? null;
            });
          } else if (stmt.op === '=') {
            scope[stmt.target] = val;
          } else {
            const prev = Number(lookupVar(stmt.target, scope, stmt.line));
            const numVal = Number(val);
            if (stmt.op === '+=') scope[stmt.target] = prev + numVal;
            else if (stmt.op === '-=') scope[stmt.target] = prev - numVal;
            else if (stmt.op === '*=') scope[stmt.target] = prev * numVal;
            else if (stmt.op === '/=') scope[stmt.target] = prev / numVal;
            else if (stmt.op === '%=') scope[stmt.target] = prev % numVal;
          }
          break;
        }
        case 'expr':
          evalExpr(stmt.expr, scope, stmt.line);
          break;
        case 'return':
          throw new ReturnSignal(evalExpr(stmt.expr, scope, stmt.line));
        case 'break':
          throw new BreakSignal();
        case 'continue':
          throw new ContinueSignal();
        case 'if': {
          for (const branch of stmt.branches) {
            if (
              branch.cond === null ||
              isTruthy(evalExpr(branch.cond, scope, branch.line))
            ) {
              execBlock(branch.body, scope);
              break;
            }
          }
          break;
        }
        case 'for': {
          const iterable = evalExpr(stmt.iterExpr, scope, stmt.line);
          const items: PyValue[] =
            typeof iterable === 'string'
              ? iterable.split('')
              : Array.isArray(iterable)
                ? iterable
                : [];
          for (const item of items) {
            scope[stmt.varName] = item;
            try {
              execBlock(stmt.body, scope);
            } catch (sig) {
              if (sig instanceof BreakSignal) break;
              if (sig instanceof ContinueSignal) continue;
              throw sig;
            }
          }
          break;
        }
        case 'while': {
          let guard = 0;
          while (isTruthy(evalExpr(stmt.cond, scope, stmt.line))) {
            if (++guard > 3000) {
              throw new PyRuntimeError(
                `RuntimeError: infinite loop detected near line ${stmt.line}`,
                stmt.line
              );
            }
            try {
              execBlock(stmt.body, scope);
            } catch (sig) {
              if (sig instanceof BreakSignal) break;
              if (sig instanceof ContinueSignal) continue;
              throw sig;
            }
          }
          break;
        }
        case 'try': {
          try {
            execBlock(stmt.tryBody, scope);
          } catch (err) {
            if (
              err instanceof ReturnSignal ||
              err instanceof BreakSignal ||
              err instanceof ContinueSignal
            ) {
              throw err;
            }
            if (stmt.exceptVar) {
              scope[stmt.exceptVar] =
                err instanceof Error ? err.message : String(err);
            }
            execBlock(stmt.exceptBody, scope);
          }
          break;
        }
      }
    }
  };

  try {
    execBlock(stmts, globalScope);
    return {
      stdout: outputChunks.join(''),
      error: null,
      errorLine: null,
      engine: 'offline-fallback',
    };
  } catch (err) {
    if (err instanceof PyRuntimeError) {
      return {
        stdout: outputChunks.join(''),
        error: err.message,
        errorLine: err.line,
        engine: 'offline-fallback',
      };
    }
    return {
      stdout: outputChunks.join(''),
      error: err instanceof Error ? err.message : 'Python Runtime Error',
      errorLine: 1,
      engine: 'offline-fallback',
    };
  }
}
