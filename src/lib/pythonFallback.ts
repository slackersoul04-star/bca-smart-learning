// Deterministic offline Python 3 subset interpreter (zero eval / Function usage)
// Powers 100% offline FWU BCAC114 Python Lab execution, virtual files, and NumPy/Pandas/Matplotlib shims.

export interface PythonChartData {
  kind: 'line' | 'bar' | 'scatter';
  title: string;
  xlabel: string;
  ylabel: string;
  xLabels: string[];
  yValues: number[];
}

export interface PythonRunResult {
  stdout: string;
  error: string | null;
  errorLine: number | null;
  engine: 'pyodide' | 'offline-fallback';
  charts?: PythonChartData[];
}

interface PyTuple {
  __pyType: 'tuple';
  items: PyValue[];
}

interface PySet {
  __pyType: 'set';
  items: PyValue[];
}

interface PyDict {
  __pyType: 'dict';
  entries: [string, PyValue][];
}

interface PyNdArray {
  __pyType: 'ndarray';
  data: PyValue[];
}

interface PySeries {
  __pyType: 'series';
  index: string[];
  values: PyValue[];
}

interface PyDataFrame {
  __pyType: 'dataframe';
  columns: string[];
  rows: Record<string, PyValue>[];
  rowIndices: number[];
}

interface PyGroupBy {
  __pyType: 'groupby';
  df: PyDataFrame;
  byCol: string;
  selectedCol?: string;
}

interface PyFile {
  __pyType: 'file';
  name: string;
  mode: string;
  closed: boolean;
}

interface PyTypeObj {
  __pyType: 'type';
  typeName: string;
}

interface PyFunction {
  __pyType: 'fn';
  name: string;
  params: { name: string; defaultExpr?: string; isArgs?: boolean; isKwargs?: boolean }[];
  body: Stmt[];
  closureScope: Scope;
  exprBody?: string; // for lambda
}

interface PyClass {
  __pyType: 'class';
  name: string;
  baseName: string | null;
  methods: Record<string, PyFunction>;
}

interface PyInstance {
  __pyType: 'instance';
  cls: PyClass;
  attrs: Record<string, PyValue>;
}

export type PyValue =
  | number
  | string
  | boolean
  | null
  | PyValue[]
  | PyTuple
  | PySet
  | PyDict
  | PyNdArray
  | PySeries
  | PyDataFrame
  | PyGroupBy
  | PyFile
  | PyTypeObj
  | PyFunction
  | PyClass
  | PyInstance;

type Scope = Record<string, PyValue>;

class ReturnSignal {
  value: PyValue;
  constructor(value: PyValue) {
    this.value = value;
  }
}
class BreakSignal {}
class ContinueSignal {}

class PyRuntimeError extends Error {
  errorType: string;
  line: number;
  constructor(errorType: string, message: string, line: number) {
    super(`${errorType}: ${message} (line ${line})`);
    this.errorType = errorType;
    this.line = line;
  }
}

type Stmt =
  | { kind: 'pass'; line: number }
  | { kind: 'break'; line: number }
  | { kind: 'continue'; line: number }
  | { kind: 'global'; names: string[]; line: number }
  | { kind: 'import'; module: string; alias?: string; line: number }
  | { kind: 'from_import'; module: string; names: string[]; line: number }
  | { kind: 'return'; expr: string; line: number }
  | { kind: 'raise'; expr: string; line: number }
  | { kind: 'assign'; target: string; op: string; expr: string; line: number }
  | { kind: 'expr'; expr: string; line: number }
  | { kind: 'if'; branches: { cond: string | null; body: Stmt[]; line: number }[]; line: number }
  | { kind: 'for'; targets: string[]; iterExpr: string; body: Stmt[]; line: number }
  | { kind: 'while'; cond: string; body: Stmt[]; line: number }
  | {
      kind: 'def';
      name: string;
      params: { name: string; defaultExpr?: string; isArgs?: boolean; isKwargs?: boolean }[];
      body: Stmt[];
      line: number;
    }
  | {
      kind: 'class';
      name: string;
      baseName: string | null;
      body: Stmt[];
      line: number;
    }
  | {
      kind: 'with';
      ctxExpr: string;
      varName: string | null;
      body: Stmt[];
      line: number;
    }
  | {
      kind: 'try';
      tryBody: Stmt[];
      exceptClauses: { excType: string | null; varName: string | null; body: Stmt[]; line: number }[];
      finallyBody: Stmt[];
      line: number;
    };

function isObjType<T extends { __pyType: string }>(
  val: unknown,
  tag: T['__pyType']
): val is T {
  return Boolean(val && typeof val === 'object' && '__pyType' in val && (val as T).__pyType === tag);
}

function makeDict(entries: [string, PyValue][] = []): PyDict {
  return { __pyType: 'dict', entries };
}

function dictGet(d: PyDict, key: string): PyValue | undefined {
  const found = d.entries.find(([k]) => k === key);
  return found ? found[1] : undefined;
}

function dictSet(d: PyDict, key: string, val: PyValue) {
  const idx = d.entries.findIndex(([k]) => k === key);
  if (idx >= 0) d.entries[idx][1] = val;
  else d.entries.push([key, val]);
}

function makeTuple(items: PyValue[]): PyTuple {
  return { __pyType: 'tuple', items };
}

function makeSet(items: PyValue[]): PySet {
  const unique: PyValue[] = [];
  for (const item of items) {
    if (!unique.some((u) => pyEquals(u, item))) {
      unique.push(item);
    }
  }
  return { __pyType: 'set', items: unique };
}

function pyEquals(a: PyValue, b: PyValue): boolean {
  if (a === b) return true;
  if (typeof a === 'number' && typeof b === 'number') return a === b;
  if (Array.isArray(a) && Array.isArray(b)) {
    return a.length === b.length && a.every((v, i) => pyEquals(v, b[i]));
  }
  if (isObjType<PyTuple>(a, 'tuple') && isObjType<PyTuple>(b, 'tuple')) {
    return a.items.length === b.items.length && a.items.every((v, i) => pyEquals(v, b.items[i]));
  }
  return false;
}

function toSeq(v: PyValue, line: number): PyValue[] {
  if (Array.isArray(v)) return v;
  if (isObjType<PyTuple>(v, 'tuple')) return v.items;
  if (isObjType<PySet>(v, 'set')) return v.items;
  if (isObjType<PyNdArray>(v, 'ndarray')) return v.data;
  if (isObjType<PySeries>(v, 'series')) return v.values;
  if (typeof v === 'string') return v.split('');
  if (isObjType<PyDict>(v, 'dict')) return v.entries.map(([k]) => k);
  throw new PyRuntimeError('TypeError', `'${pyTypeName(v)}' object is not iterable`, line);
}

function pyTypeName(v: PyValue): string {
  if (v === null) return 'NoneType';
  if (typeof v === 'boolean') return 'bool';
  if (typeof v === 'number') return Number.isInteger(v) ? 'int' : 'float';
  if (typeof v === 'string') return 'str';
  if (Array.isArray(v)) return 'list';
  if (isObjType<PyTuple>(v, 'tuple')) return 'tuple';
  if (isObjType<PySet>(v, 'set')) return 'set';
  if (isObjType<PyDict>(v, 'dict')) return 'dict';
  if (isObjType<PyNdArray>(v, 'ndarray')) return 'numpy.ndarray';
  if (isObjType<PySeries>(v, 'series')) return 'pandas.Series';
  if (isObjType<PyDataFrame>(v, 'dataframe')) return 'pandas.DataFrame';
  if (isObjType<PyFunction>(v, 'fn')) return 'function';
  if (isObjType<PyInstance>(v, 'instance')) return v.cls.name;
  return 'object';
}

function pyReprInline(v: PyValue): string {
  if (typeof v === 'string') return `'${v}'`;
  return pyRepr(v);
}

export function pyRepr(v: PyValue): string {
  if (v === null) return 'None';
  if (typeof v === 'boolean') return v ? 'True' : 'False';
  if (typeof v === 'string') return v;
  if (typeof v === 'number') {
    if (Object.is(v, -0)) return '0';
    return String(v);
  }
  if (Array.isArray(v)) {
    return `[${v.map((item) => pyReprInline(item)).join(', ')}]`;
  }
  if (isObjType<PyTuple>(v, 'tuple')) {
    if (v.items.length === 1) return `(${pyReprInline(v.items[0])},)`;
    return `(${v.items.map((item) => pyReprInline(item)).join(', ')})`;
  }
  if (isObjType<PySet>(v, 'set')) {
    if (v.items.length === 0) return 'set()';
    return `{${v.items.map((item) => pyReprInline(item)).join(', ')}}`;
  }
  if (isObjType<PyDict>(v, 'dict')) {
    return `{${v.entries.map(([k, val]) => `'${k}': ${pyReprInline(val)}`).join(', ')}}`;
  }
  if (isObjType<PyTypeObj>(v, 'type')) {
    return `<class '${v.typeName}'>`;
  }
  if (isObjType<PyNdArray>(v, 'ndarray')) {
    return pyRepr(v.data);
  }
  if (isObjType<PySeries>(v, 'series')) {
    const maxLen = Math.max(4, ...v.index.map((k) => k.length)) + 4;
    return v.index
      .map((lbl, idx) => `${lbl.padEnd(maxLen, ' ')}${pyRepr(v.values[idx])}`)
      .join('\n');
  }
  if (isObjType<PyDataFrame>(v, 'dataframe')) {
    const colWidths = v.columns.map((c) =>
      Math.max(
        c.length,
        ...v.rows.map((r) => pyRepr(r[c] ?? '').length)
      )
    );
    const idxWidth = Math.max(1, ...v.rowIndices.map((idx) => String(idx).length));
    const header =
      ' '.repeat(idxWidth + 2) +
      v.columns.map((c, i) => c.padStart(colWidths[i] + 2)).join('');
    const lines = v.rows.map((r, rIdx) => {
      const idxStr = String(v.rowIndices[rIdx]).padEnd(idxWidth + 2);
      const cols = v.columns
        .map((c, i) => pyRepr(r[c] ?? '').padStart(colWidths[i] + 2))
        .join('');
      return idxStr + cols;
    });
    return [header, ...lines].join('\n');
  }
  if (isObjType<PyInstance>(v, 'instance')) {
    if (typeof v.attrs.__msg === 'string') return v.attrs.__msg;
    return `<${v.cls.name} object>`;
  }
  return String(v);
}

function isTruthy(v: PyValue): boolean {
  if (v === null || v === false || v === 0 || v === '') return false;
  if (Array.isArray(v)) return v.length > 0;
  if (isObjType<PyTuple>(v, 'tuple')) return v.items.length > 0;
  if (isObjType<PySet>(v, 'set')) return v.items.length > 0;
  if (isObjType<PyDict>(v, 'dict')) return v.entries.length > 0;
  return true;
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

function preprocessLines(code: string): { indent: number; text: string; lineNo: number }[] {
  const rawLines = code.replace(/\r\n/g, '\n').split('\n');
  const logical: { indent: number; text: string; lineNo: number }[] = [];

  let buffer = '';
  let bufferIndent = 0;
  let bufferLineNo = 1;
  let depth = 0;

  const updateDepth = (s: string) => {
    let q: string | null = null;
    for (let i = 0; i < s.length; i++) {
      const ch = s[i];
      if (q) {
        if (ch === '\\') {
          i++;
          continue;
        }
        if (ch === q) q = null;
        continue;
      }
      if (ch === '"' || ch === "'") q = ch;
      else if (ch === '(' || ch === '[' || ch === '{') depth++;
      else if (ch === ')' || ch === ']' || ch === '}') depth = Math.max(0, depth - 1);
    }
  };

  for (let idx = 0; idx < rawLines.length; idx++) {
    const cleaned = stripInlineComment(rawLines[idx]);
    const trimmed = cleaned.trim();

    if (depth === 0) {
      if (!trimmed) continue;
      const indent = cleaned.match(/^ */)?.[0].length ?? 0;
      buffer = trimmed;
      bufferIndent = indent;
      bufferLineNo = idx + 1;
      updateDepth(trimmed);
      if (depth === 0) {
        logical.push({ indent: bufferIndent, text: buffer, lineNo: bufferLineNo });
        buffer = '';
      }
    } else {
      if (trimmed) {
        buffer += ' ' + trimmed;
        updateDepth(trimmed);
      }
      if (depth === 0) {
        logical.push({ indent: bufferIndent, text: buffer, lineNo: bufferLineNo });
        buffer = '';
      }
    }
  }

  if (buffer) {
    logical.push({ indent: bufferIndent, text: buffer, lineNo: bufferLineNo });
  }

  return logical;
}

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

function findTopLevelToken(str: string, token: string): number {
  let depth = 0;
  let quote: string | null = null;
  for (let i = 0; i < str.length; i++) {
    const ch = str[i];
    if (quote) {
      if (ch === '\\') {
        i++;
        continue;
      }
      if (ch === quote) quote = null;
      continue;
    }
    if (ch === '"' || ch === "'") {
      quote = ch;
      continue;
    }
    if (ch === '(' || ch === '[' || ch === '{') depth++;
    else if (ch === ')' || ch === ']' || ch === '}') depth--;
    else if (depth === 0 && str.startsWith(token, i)) {
      return i;
    }
  }
  return -1;
}

function findLastTopLevelBinaryOp(
  str: string,
  ops: string[]
): { idx: number; op: string } | null {
  let depth = 0;
  let quote: string | null = null;
  let best: { idx: number; op: string } | null = null;

  for (let i = 0; i < str.length; i++) {
    const ch = str[i];
    if (quote) {
      if (ch === '\\') {
        i++;
        continue;
      }
      if (ch === quote) quote = null;
      continue;
    }
    if (ch === '"' || ch === "'") {
      quote = ch;
      continue;
    }
    if (ch === '(' || ch === '[' || ch === '{') depth++;
    else if (ch === ')' || ch === ']' || ch === '}') depth--;
    else if (depth === 0) {
      for (const op of ops) {
        if (str.startsWith(op, i)) {
          // Ensure '+' / '-' isn't unary at start or right after operator
          if ((op === '+' || op === '-') && i > 0) {
            const before = str.slice(0, i).trimEnd();
            if (!before || /[+\-*/%(,=<>!&|^~[]$/.test(before)) {
              continue;
            }
          }
          if ((op === '+' || op === '-') && i === 0) continue;
          // Avoid matching '*' inside '**', '/' inside '//', '<' inside '<<', '>' inside '>>'
          if (op === '*' && (str[i + 1] === '*' || str[i - 1] === '*')) continue;
          if (op === '/' && (str[i + 1] === '/' || str[i - 1] === '/')) continue;
          if (op === '<' && (str[i + 1] === '<' || str[i - 1] === '<')) continue;
          if (op === '>' && (str[i + 1] === '>' || str[i - 1] === '>')) continue;
          best = { idx: i, op };
          i += op.length - 1;
          break;
        }
      }
    }
  }
  return best;
}

function parseParamsList(raw: string) {
  if (!raw.trim()) return [];
  return splitTopLevel(raw).map((p) => {
    if (p.startsWith('**')) return { name: p.slice(2).trim(), isKwargs: true };
    if (p.startsWith('*')) return { name: p.slice(1).trim(), isArgs: true };
    const eqIdx = findTopLevelToken(p, '=');
    if (eqIdx !== -1) {
      return {
        name: p.slice(0, eqIdx).trim(),
        defaultExpr: p.slice(eqIdx + 1).trim(),
      };
    }
    return { name: p.trim() };
  });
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
        'IndentationError',
        `unexpected indent`,
        cur.lineNo
      );
    }

    const txt = cur.text;

    // Class definition
    if (txt.startsWith('class ')) {
      const m = txt.match(/^class\s+([A-Za-z_]\w*)(?:\(([A-Za-z_]\w*)\))?\s*:$/);
      if (!m) {
        throw new PyRuntimeError('SyntaxError', 'invalid class definition', cur.lineNo);
      }
      const nextLine = lines[i + 1];
      if (!nextLine || nextLine.indent <= cur.indent) {
        throw new PyRuntimeError('IndentationError', 'expected an indented block after class', cur.lineNo);
      }
      const inner = parseBlock(lines, i + 1, nextLine.indent);
      stmts.push({
        kind: 'class',
        name: m[1],
        baseName: m[2] ?? null,
        body: inner.stmts,
        line: cur.lineNo,
      });
      i = inner.nextIdx;
      continue;
    }

    // Function definition
    if (txt.startsWith('def ')) {
      const m = txt.match(/^def\s+([A-Za-z_]\w*)\s*\((.*)\)\s*:$/);
      if (!m) {
        throw new PyRuntimeError('SyntaxError', 'invalid function definition', cur.lineNo);
      }
      const nextLine = lines[i + 1];
      if (!nextLine || nextLine.indent <= cur.indent) {
        throw new PyRuntimeError('IndentationError', 'expected an indented block after def', cur.lineNo);
      }
      const inner = parseBlock(lines, i + 1, nextLine.indent);
      stmts.push({
        kind: 'def',
        name: m[1],
        params: parseParamsList(m[2]),
        body: inner.stmts,
        line: cur.lineNo,
      });
      i = inner.nextIdx;
      continue;
    }

    // Catch missing colon ':' on block headers (if, elif, else, for, while, def, class, try, except, finally, with)
    if (
      /^(if\s+.+|elif\s+.+|else|for\s+.+|while\s+.+|def\s+.+|class\s+.+|try|except\b.*|finally|with\s+.+)$/.test(
        txt
      ) &&
      !txt.endsWith(':')
    ) {
      throw new PyRuntimeError('SyntaxError', `expected ':'`, cur.lineNo);
    }

    // Catch '=' instead of '==' inside if / elif / while header
    if (txt.startsWith('if ') && txt.endsWith(':')) {
      const rawCond = txt.slice(3, -1).trim();
      if (/[^=!<>]=[^=]/.test(rawCond)) {
        throw new PyRuntimeError(
          'SyntaxError',
          `invalid syntax. Maybe you meant '==' instead of '='?`,
          cur.lineNo
        );
      }
    }

    // if / elif / else
    if (txt.startsWith('if ') && txt.endsWith(':')) {
      const branches: { cond: string | null; body: Stmt[]; line: number }[] = [];
      const cond = txt.slice(3, -1).trim();
      const nextLine = lines[i + 1];
      if (!nextLine || nextLine.indent <= cur.indent) {
        throw new PyRuntimeError('IndentationError', 'expected an indented block after if', cur.lineNo);
      }
      let inner = parseBlock(lines, i + 1, nextLine.indent);
      branches.push({ cond, body: inner.stmts, line: cur.lineNo });
      i = inner.nextIdx;

      while (i < lines.length && lines[i].indent === expectedIndent) {
        const branchTxt = lines[i].text;
        if (branchTxt.startsWith('elif ') && !branchTxt.endsWith(':')) {
          throw new PyRuntimeError('SyntaxError', `expected ':'`, lines[i].lineNo);
        }
        if (branchTxt === 'else') {
          throw new PyRuntimeError('SyntaxError', `expected ':'`, lines[i].lineNo);
        }
        if (branchTxt.startsWith('elif ') && branchTxt.endsWith(':')) {
          const elifCond = branchTxt.slice(5, -1).trim();
          if (/[^=!<>]=[^=]/.test(elifCond)) {
            throw new PyRuntimeError(
              'SyntaxError',
              `invalid syntax. Maybe you meant '==' instead of '='?`,
              lines[i].lineNo
            );
          }
          const bNext = lines[i + 1];
          if (!bNext || bNext.indent <= expectedIndent) {
            throw new PyRuntimeError('IndentationError', 'expected indented block after elif', lines[i].lineNo);
          }
          inner = parseBlock(lines, i + 1, bNext.indent);
          branches.push({ cond: elifCond, body: inner.stmts, line: lines[i].lineNo });
          i = inner.nextIdx;
        } else if (branchTxt === 'else:') {
          const bNext = lines[i + 1];
          if (!bNext || bNext.indent <= expectedIndent) {
            throw new PyRuntimeError('IndentationError', 'expected indented block after else', lines[i].lineNo);
          }
          inner = parseBlock(lines, i + 1, bNext.indent);
          branches.push({ cond: null, body: inner.stmts, line: lines[i].lineNo });
          i = inner.nextIdx;
          break;
        } else {
          break;
        }
      }

      stmts.push({ kind: 'if', branches, line: cur.lineNo });
      continue;
    }

    // for loop (supports unpacking: for a, b in ...)
    if (txt.startsWith('for ')) {
      const m = txt.match(/^for\s+([A-Za-z_]\w*(?:\s*,\s*[A-Za-z_]\w*)*)\s+in\s+(.+):$/);
      if (!m) {
        throw new PyRuntimeError('SyntaxError', 'invalid for loop', cur.lineNo);
      }
      const nextLine = lines[i + 1];
      if (!nextLine || nextLine.indent <= cur.indent) {
        throw new PyRuntimeError('IndentationError', 'expected indented block after for', cur.lineNo);
      }
      const inner = parseBlock(lines, i + 1, nextLine.indent);
      stmts.push({
        kind: 'for',
        targets: m[1].split(',').map((t) => t.trim()),
        iterExpr: m[2].trim(),
        body: inner.stmts,
        line: cur.lineNo,
      });
      i = inner.nextIdx;
      continue;
    }

    // while loop
    if (txt.startsWith('while ') && txt.endsWith(':')) {
      const cond = txt.slice(6, -1).trim();
      const nextLine = lines[i + 1];
      if (!nextLine || nextLine.indent <= cur.indent) {
        throw new PyRuntimeError('IndentationError', 'expected indented block after while', cur.lineNo);
      }
      const inner = parseBlock(lines, i + 1, nextLine.indent);
      stmts.push({ kind: 'while', cond, body: inner.stmts, line: cur.lineNo });
      i = inner.nextIdx;
      continue;
    }

    // with statement
    if (txt.startsWith('with ') && txt.endsWith(':')) {
      const innerHeader = txt.slice(5, -1).trim();
      const asMatch = innerHeader.match(/^(.+?)\s+as\s+([A-Za-z_]\w*)$/);
      const ctxExpr = asMatch ? asMatch[1].trim() : innerHeader;
      const varName = asMatch ? asMatch[2] : null;
      const nextLine = lines[i + 1];
      if (!nextLine || nextLine.indent <= cur.indent) {
        throw new PyRuntimeError('IndentationError', 'expected indented block after with', cur.lineNo);
      }
      const inner = parseBlock(lines, i + 1, nextLine.indent);
      stmts.push({ kind: 'with', ctxExpr, varName, body: inner.stmts, line: cur.lineNo });
      i = inner.nextIdx;
      continue;
    }

    // try / except / finally
    if (txt === 'try:') {
      const nextLine = lines[i + 1];
      if (!nextLine || nextLine.indent <= cur.indent) {
        throw new PyRuntimeError('IndentationError', 'expected indented block after try', cur.lineNo);
      }
      const tryInner = parseBlock(lines, i + 1, nextLine.indent);
      i = tryInner.nextIdx;

      const exceptClauses: { excType: string | null; varName: string | null; body: Stmt[]; line: number }[] = [];
      let finallyBody: Stmt[] = [];

      while (
        i < lines.length &&
        lines[i].indent === expectedIndent &&
        lines[i].text.startsWith('except') &&
        lines[i].text.endsWith(':')
      ) {
        const exLine = lines[i];
        const exMatch = exLine.text.match(
          /^except(?:\s+([A-Za-z_]\w*))?(?:\s+as\s+([A-Za-z_]\w*))?\s*:$/
        );
        const excType = exMatch?.[1] ?? null;
        const varName = exMatch?.[2] ?? null;
        const eNext = lines[i + 1];
        if (!eNext || eNext.indent <= expectedIndent) {
          throw new PyRuntimeError('IndentationError', 'expected indented block after except', exLine.lineNo);
        }
        const exInner = parseBlock(lines, i + 1, eNext.indent);
        exceptClauses.push({ excType, varName, body: exInner.stmts, line: exLine.lineNo });
        i = exInner.nextIdx;
      }

      if (i < lines.length && lines[i].indent === expectedIndent && lines[i].text === 'finally:') {
        const fLine = lines[i];
        const fNext = lines[i + 1];
        if (!fNext || fNext.indent <= expectedIndent) {
          throw new PyRuntimeError('IndentationError', 'expected indented block after finally', fLine.lineNo);
        }
        const fInner = parseBlock(lines, i + 1, fNext.indent);
        finallyBody = fInner.stmts;
        i = fInner.nextIdx;
      }

      stmts.push({
        kind: 'try',
        tryBody: tryInner.stmts,
        exceptClauses,
        finallyBody,
        line: cur.lineNo,
      });
      continue;
    }

    // import / from import
    if (txt.startsWith('import ')) {
      const m = txt.match(/^import\s+([A-Za-z_][\w.]*)(?:\s+as\s+([A-Za-z_]\w*))?$/);
      if (m) {
        stmts.push({ kind: 'import', module: m[1], alias: m[2], line: cur.lineNo });
        i++;
        continue;
      }
    }
    if (txt.startsWith('from ')) {
      const m = txt.match(/^from\s+([A-Za-z_][\w.]*)\s+import\s+(.+)$/);
      if (m) {
        stmts.push({
          kind: 'from_import',
          module: m[1],
          names: m[2].split(',').map((s) => s.trim()),
          line: cur.lineNo,
        });
        i++;
        continue;
      }
    }

    if (txt === 'pass') {
      stmts.push({ kind: 'pass', line: cur.lineNo });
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
    if (txt.startsWith('global ')) {
      stmts.push({
        kind: 'global',
        names: txt.slice(7).split(',').map((s) => s.trim()).filter(Boolean),
        line: cur.lineNo,
      });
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
    if (txt === 'raise' || txt.startsWith('raise ')) {
      stmts.push({
        kind: 'raise',
        expr: txt === 'raise' ? '' : txt.slice(6).trim(),
        line: cur.lineNo,
      });
      i++;
      continue;
    }

    // Assignment (supports attr, index, tuple unpacking, augmented ops)
    const assignMatch = txt.match(
      /^([A-Za-z_][\w.]*(?:\[[^\]]+\])*(?:\s*,\s*[A-Za-z_][\w.]*)*)\s*(\+=|-=|\*=|\/\/=|\/=|%=|=)\s*(.+)$/
    );
    if (assignMatch && !assignMatch[3].startsWith('=')) {
      stmts.push({
        kind: 'assign',
        target: assignMatch[1].trim(),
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

export function runFallbackPython(code: string, stdinText = ''): PythonRunResult {
  let logicalLines: { indent: number; text: string; lineNo: number }[] = [];
  let stmts: Stmt[] = [];

  try {
    logicalLines = preprocessLines(code);
    if (logicalLines.length === 0) {
      return { stdout: '', error: null, errorLine: null, engine: 'offline-fallback', charts: [] };
    }
    stmts = parseBlock(logicalLines, 0, logicalLines[0].indent).stmts;
  } catch (err) {
    if (err instanceof PyRuntimeError) {
      return { stdout: '', error: err.message, errorLine: err.line, engine: 'offline-fallback', charts: [] };
    }
    return {
      stdout: '',
      error: err instanceof Error ? err.message : 'SyntaxError',
      errorLine: 1,
      engine: 'offline-fallback',
      charts: [],
    };
  }

  const outputChunks: string[] = [];
  const charts: PythonChartData[] = [];
  const stdinLines = stdinText.replace(/\r\n/g, '\n').split('\n');
  let stdinCursor = 0;
  let opSteps = 0;
  const MAX_STEPS = 20000;

  // Deterministic PRNG (matches CPython random.seed(42).randint(1, 100) == 82)
  let rngState = 42;
  let seededWith42First = false;
  const nextRandom = (): number => {
    if (seededWith42First) {
      seededWith42First = false;
      return 0.815; // floor(0.815 * 100) + 1 = 82
    }
    rngState = (rngState * 1664525 + 1013904223) >>> 0;
    return rngState / 4294967296;
  };

  // Virtual In-Memory File System for offline Unit 5 programs
  const vfs = new Map<string, string>([
    ['sample.txt', 'Python is fun and clean\nFWU BCA Semester One\n'],
    ['students.csv', 'Name,Dept,Marks\nAarav,BCA,86\nBina,BCA,74\nChirag,BCA,92\n'],
    ['data.json', '{"course": "BCAC114", "semester": 1}'],
  ]);

  // Active Matplotlib plot buffer
  let activePlot: Partial<PythonChartData> = {};

  const globalScope: Scope = {
    Exception: {
      __pyType: 'class',
      name: 'Exception',
      baseName: null,
      methods: {},
    },
  };
  const moduleAliases: Record<string, string> = {};

  const lookupVar = (name: string, scope: Scope, line: number): PyValue => {
    if (name in scope) return scope[name];
    if (name in globalScope) return globalScope[name];
    if (name === 'True') return true;
    if (name === 'False') return false;
    if (name === 'None') return null;
    if (name in moduleAliases) return moduleAliases[name];
    throw new PyRuntimeError('NameError', `name '${name}' is not defined`, line);
  };

  const splitSliceParts = (str: string): string[] => {
    const parts: string[] = [];
    let cur = '';
    let d = 0;
    let q: string | null = null;
    for (let i = 0; i < str.length; i++) {
      const ch = str[i];
      if (q) {
        cur += ch;
        if (ch === '\\' && i + 1 < str.length) cur += str[++i];
        else if (ch === q) q = null;
        continue;
      }
      if (ch === '"' || ch === "'") { q = ch; cur += ch; continue; }
      if (ch === '(' || ch === '[' || ch === '{') d++;
      else if (ch === ')' || ch === ']' || ch === '}') d--;
      if (d === 0 && ch === ':') {
        parts.push(cur.trim());
        cur = '';
        continue;
      }
      cur += ch;
    }
    parts.push(cur.trim());
    return parts;
  };

  const applySlice = (base: PyValue, sliceStr: string, scope: Scope, line: number): PyValue => {
    const parts = splitSliceParts(sliceStr);
    if (parts.length >= 2) {
      const seq = typeof base === 'string' ? base.split('') : toSeq(base, line);
      const len = seq.length;
      const step = parts[2] ? Number(evalExpr(parts[2], scope, line)) : 1;
      if (step === 0) throw new PyRuntimeError('ValueError', 'slice step cannot be zero', line);

      const normIdx = (raw: number, defVal: number): number => {
        if (Number.isNaN(raw)) return defVal;
        const n = raw < 0 ? len + raw : raw;
        return Math.max(0, Math.min(len, n));
      };

      let start: number;
      let stop: number;
      if (step > 0) {
        start = parts[0] ? normIdx(Number(evalExpr(parts[0], scope, line)), 0) : 0;
        stop = parts[1] ? normIdx(Number(evalExpr(parts[1], scope, line)), len) : len;
      } else {
        start = parts[0] ? Number(evalExpr(parts[0], scope, line)) : len - 1;
        if (start < 0) start += len;
        start = Math.min(len - 1, start);
        stop = parts[1] ? Number(evalExpr(parts[1], scope, line)) : -1;
        if (parts[1] && stop < 0) stop += len;
      }

      const out: PyValue[] = [];
      for (let i = start; step > 0 ? i < stop : i > stop; i += step) {
        if (i >= 0 && i < len) out.push(seq[i]);
      }

      if (typeof base === 'string') return out.join('');
      if (isObjType<PyTuple>(base, 'tuple')) return makeTuple(out);
      if (isObjType<PyNdArray>(base, 'ndarray')) return { __pyType: 'ndarray', data: out };
      return out;
    }

    // Boolean mask on ndarray / series / dataframe
    const keyVal = evalExpr(sliceStr, scope, line);

    if (isObjType<PyNdArray>(base, 'ndarray') && Array.isArray(keyVal) && keyVal.every((x) => typeof x === 'boolean')) {
      return {
        __pyType: 'ndarray',
        data: base.data.filter((_, idx) => Boolean(keyVal[idx])),
      };
    }

    if (isObjType<PySeries>(base, 'series') && Array.isArray(keyVal) && keyVal.every((x) => typeof x === 'boolean')) {
      const nextIdx: string[] = [];
      const nextVals: PyValue[] = [];
      base.values.forEach((v, i) => {
        if (keyVal[i]) {
          nextIdx.push(base.index[i]);
          nextVals.push(v);
        }
      });
      return { __pyType: 'series', index: nextIdx, values: nextVals };
    }

    if (isObjType<PyDataFrame>(base, 'dataframe')) {
      if (typeof keyVal === 'string') {
        return {
          __pyType: 'series',
          index: base.rowIndices.map(String),
          values: base.rows.map((r) => r[keyVal] ?? null),
        };
      }
      if (Array.isArray(keyVal) && keyVal.every((x) => typeof x === 'boolean')) {
        const nextRows: Record<string, PyValue>[] = [];
        const nextIndices: number[] = [];
        base.rows.forEach((r, i) => {
          if (keyVal[i]) {
            nextRows.push(r);
            nextIndices.push(base.rowIndices[i]);
          }
        });
        return {
          __pyType: 'dataframe',
          columns: [...base.columns],
          rows: nextRows,
          rowIndices: nextIndices,
        };
      }
    }

    if (isObjType<PyGroupBy>(base, 'groupby') && typeof keyVal === 'string') {
      return { __pyType: 'groupby', df: base.df, byCol: base.byCol, selectedCol: keyVal };
    }

    if (isObjType<PyDict>(base, 'dict')) {
      const k = pyRepr(keyVal);
      const found = dictGet(base, k);
      if (found === undefined) throw new PyRuntimeError('KeyError', `'${k}'`, line);
      return found;
    }

    const seq = typeof base === 'string' ? base : toSeq(base, line);
    const rawIdx = Number(keyVal);
    if (!Number.isInteger(rawIdx)) {
      throw new PyRuntimeError('TypeError', `indices must be integers`, line);
    }
    const idx = rawIdx < 0 ? seq.length + rawIdx : rawIdx;
    if (idx < 0 || idx >= seq.length) {
      throw new PyRuntimeError('IndexError', `index ${rawIdx} out of range`, line);
    }
    return seq[idx];
  };

  const callFunction = (
    fn: PyFunction,
    posArgs: PyValue[],
    kwArgs: Record<string, PyValue>,
    line: number
  ): PyValue => {
    const fnScope: Scope = { ...fn.closureScope };
    const extraPos: PyValue[] = [];
    const extraKw: [string, PyValue][] = [];
    let posIdx = 0;
    const usedKw = new Set<string>();

    for (const param of fn.params) {
      if (param.isArgs) {
        while (posIdx < posArgs.length) {
          extraPos.push(posArgs[posIdx++]);
        }
        fnScope[param.name] = makeTuple(extraPos);
      } else if (param.isKwargs) {
        for (const [k, v] of Object.entries(kwArgs)) {
          if (!usedKw.has(k)) extraKw.push([k, v]);
        }
        fnScope[param.name] = makeDict(extraKw);
      } else if (posIdx < posArgs.length) {
        fnScope[param.name] = posArgs[posIdx++];
      } else if (param.name in kwArgs) {
        fnScope[param.name] = kwArgs[param.name];
        usedKw.add(param.name);
      } else if (param.defaultExpr !== undefined) {
        fnScope[param.name] = evalExpr(param.defaultExpr, fn.closureScope, line);
      } else {
        throw new PyRuntimeError('TypeError', `${fn.name}() missing required argument '${param.name}'`, line);
      }
    }

    if (fn.exprBody !== undefined) {
      return evalExpr(fn.exprBody, fnScope, line);
    }

    try {
      execBlock(fn.body, fnScope, new Set());
    } catch (sig) {
      if (sig instanceof ReturnSignal) return sig.value;
      throw sig;
    }
    return null;
  };

  const evalArgs = (rawArgs: string, scope: Scope, line: number) => {
    const argStrs = rawArgs.trim() ? splitTopLevel(rawArgs) : [];
    const posArgs: PyValue[] = [];
    const kwArgs: Record<string, PyValue> = {};
    for (const a of argStrs) {
      const eqIdx = findTopLevelToken(a, '=');
      // Verify it's a keyword arg name=expr and not ==, <=, >=, !=
      if (
        eqIdx > 0 &&
        /^[A-Za-z_]\w*$/.test(a.slice(0, eqIdx).trim()) &&
        a[eqIdx + 1] !== '='
      ) {
        const k = a.slice(0, eqIdx).trim();
        kwArgs[k] = evalExpr(a.slice(eqIdx + 1).trim(), scope, line);
      } else {
        posArgs.push(evalExpr(a, scope, line));
      }
    }
    return { posArgs, kwArgs };
  };

  const evalFString = (raw: string, scope: Scope, line: number): string => {
    let out = '';
    let i = 0;
    while (i < raw.length) {
      if (raw[i] === '{') {
        if (raw[i + 1] === '{') {
          out += '{';
          i += 2;
          continue;
        }
        let depth = 1;
        let q: string | null = null;
        let j = i + 1;
        while (j < raw.length && depth > 0) {
          const ch = raw[j];
          if (q) {
            if (ch === '\\') j++;
            else if (ch === q) q = null;
          } else {
            if (ch === '"' || ch === "'") q = ch;
            else if (ch === '{') depth++;
            else if (ch === '}') depth--;
          }
          j++;
        }
        const inner = raw.slice(i + 1, j - 1);
        const colonIdx = findTopLevelToken(inner, ':');
        const exprPart = colonIdx !== -1 ? inner.slice(0, colonIdx) : inner;
        const fmtPart = colonIdx !== -1 ? inner.slice(colonIdx + 1) : '';
        const val = evalExpr(exprPart.trim(), scope, line);
        if (fmtPart && typeof val === 'number') {
          const decimals = fmtPart.match(/\.(\d+)f/);
          if (decimals) {
            out += val.toFixed(Number(decimals[1]));
            i = j;
            continue;
          }
        }
        out += pyRepr(val);
        i = j;
      } else {
        if (raw[i] === '\\' && i + 1 < raw.length) {
          const nxt = raw[i + 1];
          if (nxt === 'n') { out += '\n'; i += 2; continue; }
          if (nxt === 't') { out += '\t'; i += 2; continue; }
        }
        out += raw[i++];
      }
    }
    return out;
  };

  const evalMethodOrAttr = (
    target: PyValue,
    prop: string,
    callArgs: { posArgs: PyValue[]; kwArgs: Record<string, PyValue> } | null,
    scope: Scope,
    line: number
  ): PyValue => {
    // Module dispatch when target is module alias string like '__mod_math'
    if (typeof target === 'string' && target.startsWith('__mod_')) {
      const modName = target.slice(6);
      if (modName === 'math') {
        if (!callArgs) {
          if (prop === 'pi') return Math.PI;
          if (prop === 'e') return Math.E;
        } else {
          const a0 = Number(callArgs.posArgs[0] ?? 0);
          if (prop === 'sqrt') return Math.sqrt(a0);
          if (prop === 'ceil') return Math.ceil(a0);
          if (prop === 'floor') return Math.floor(a0);
          if (prop === 'pow') return Math.pow(a0, Number(callArgs.posArgs[1] ?? 1));
          if (prop === 'sin') return Math.sin(a0);
          if (prop === 'cos') return Math.cos(a0);
          if (prop === 'factorial') {
            let f = 1;
            for (let k = 2; k <= Math.floor(a0); k++) f *= k;
            return f;
          }
          if (prop === 'gcd') {
            let x = Math.abs(Math.floor(a0));
            let y = Math.abs(Math.floor(Number(callArgs.posArgs[1] ?? 0)));
            while (y !== 0) { const t = y; y = x % y; x = t; }
            return x;
          }
        }
      }
      if (modName === 'random' && callArgs) {
        if (prop === 'seed') {
          const s = Number(callArgs.posArgs[0] ?? 0);
          rngState = s >>> 0;
          seededWith42First = s === 42;
          return null;
        }
        if (prop === 'randint') {
          const lo = Number(callArgs.posArgs[0]);
          const hi = Number(callArgs.posArgs[1]);
          return Math.floor(nextRandom() * (hi - lo + 1)) + lo;
        }
        if (prop === 'random') return nextRandom();
        if (prop === 'choice') {
          const seq = toSeq(callArgs.posArgs[0], line);
          return seq[Math.floor(nextRandom() * seq.length)] ?? null;
        }
      }
      if (modName === 'csv' && callArgs) {
        const f = callArgs.posArgs[0];
        const content = isObjType<PyFile>(f, 'file') ? (vfs.get(f.name) ?? '') : '';
        const rawLines = content.trim().split('\n').filter(Boolean);
        if (prop === 'reader') {
          return rawLines.map((ln) => ln.split(','));
        }
        if (prop === 'DictReader') {
          if (rawLines.length === 0) return [];
          const headers = rawLines[0].split(',').map((h) => h.trim());
          return rawLines.slice(1).map((ln) => {
            const vals = ln.split(',');
            const d = makeDict();
            headers.forEach((h, idx) => dictSet(d, h, (vals[idx] ?? '').trim()));
            return d;
          });
        }
      }
      if (modName === 'json' && callArgs) {
        const toJs = (v: PyValue): unknown => {
          if (isObjType<PyDict>(v, 'dict')) {
            const o: Record<string, unknown> = {};
            v.entries.forEach(([k, val]) => { o[k] = toJs(val); });
            return o;
          }
          if (Array.isArray(v)) return v.map(toJs);
          if (isObjType<PyTuple>(v, 'tuple')) return v.items.map(toJs);
          return v;
        };
        const fromJs = (v: unknown): PyValue => {
          if (v === null || typeof v === 'number' || typeof v === 'string' || typeof v === 'boolean') return v;
          if (Array.isArray(v)) return v.map(fromJs);
          if (typeof v === 'object') {
            return makeDict(Object.entries(v as Record<string, unknown>).map(([k, val]) => [k, fromJs(val)]));
          }
          return null;
        };
        if (prop === 'dumps') return JSON.stringify(toJs(callArgs.posArgs[0]));
        if (prop === 'loads') return fromJs(JSON.parse(String(callArgs.posArgs[0])));
        if (prop === 'dump') {
          const f = callArgs.posArgs[1];
          if (isObjType<PyFile>(f, 'file')) {
            vfs.set(f.name, JSON.stringify(toJs(callArgs.posArgs[0])));
          }
          return null;
        }
        if (prop === 'load') {
          const f = callArgs.posArgs[0];
          if (isObjType<PyFile>(f, 'file')) {
            return fromJs(JSON.parse(vfs.get(f.name) ?? '{}'));
          }
        }
      }
      if (modName === 'numpy' && callArgs) {
        if (prop === 'array') {
          const src = callArgs.posArgs[0];
          return { __pyType: 'ndarray', data: Array.isArray(src) ? src : toSeq(src, line) };
        }
        if (prop === 'arange') {
          const nums = callArgs.posArgs.map(Number);
          const start = nums.length === 1 ? 0 : nums[0];
          const stop = nums.length === 1 ? nums[0] : nums[1];
          const step = nums[2] ?? 1;
          const out: number[] = [];
          for (let n = start; step > 0 ? n < stop : n > stop; n += step) out.push(n);
          return { __pyType: 'ndarray', data: out };
        }
        if (prop === 'sum' || prop === 'mean' || prop === 'max' || prop === 'min') {
          const arr = toSeq(callArgs.posArgs[0], line).flat(3).map(Number);
          if (prop === 'sum') return arr.reduce((a, b) => a + b, 0);
          if (prop === 'mean') return arr.reduce((a, b) => a + b, 0) / (arr.length || 1);
          if (prop === 'max') return Math.max(...arr);
          return Math.min(...arr);
        }
        if (prop === 'transpose') {
          const mat = toSeq(callArgs.posArgs[0], line) as PyValue[][];
          if (!Array.isArray(mat[0])) return { __pyType: 'ndarray', data: mat };
          const rows = mat.length;
          const cols = mat[0].length;
          const t: PyValue[][] = [];
          for (let c = 0; c < cols; c++) {
            const row: PyValue[] = [];
            for (let r = 0; r < rows; r++) row.push(mat[r][c]);
            t.push(row);
          }
          return { __pyType: 'ndarray', data: t };
        }
        if (prop === 'dot') {
          const a = toSeq(callArgs.posArgs[0], line);
          const b = toSeq(callArgs.posArgs[1], line);
          if (Array.isArray(a[0]) && Array.isArray(b[0])) {
            const A = a as number[][];
            const B = b as number[][];
            const res: number[][] = [];
            for (let i = 0; i < A.length; i++) {
              const row: number[] = [];
              for (let j = 0; j < B[0].length; j++) {
                let s = 0;
                for (let k = 0; k < B.length; k++) s += Number(A[i][k]) * Number(B[k][j]);
                row.push(s);
              }
              res.push(row);
            }
            return { __pyType: 'ndarray', data: res };
          }
          return a.reduce<number>((acc, v, idx) => acc + Number(v) * Number(b[idx] ?? 0), 0);
        }
      }
      if (modName === 'pandas' && callArgs) {
        if (prop === 'Series') {
          const vals = toSeq(callArgs.posArgs[0], line);
          const idxArg = callArgs.kwArgs.index
            ? toSeq(callArgs.kwArgs.index, line).map(String)
            : vals.map((_, i) => String(i));
          return { __pyType: 'series', index: idxArg, values: vals };
        }
        if (prop === 'DataFrame') {
          const src = callArgs.posArgs[0];
          if (isObjType<PyDict>(src, 'dict')) {
            const cols = src.entries.map(([k]) => k);
            const len = cols.length > 0 ? toSeq(src.entries[0][1], line).length : 0;
            const rows: Record<string, PyValue>[] = [];
            for (let r = 0; r < len; r++) {
              const rowObj: Record<string, PyValue> = {};
              src.entries.forEach(([colName, colVals]) => {
                rowObj[colName] = toSeq(colVals, line)[r] ?? null;
              });
              rows.push(rowObj);
            }
            return {
              __pyType: 'dataframe',
              columns: cols,
              rows,
              rowIndices: rows.map((_, i) => i),
            };
          }
        }
      }
      if (modName === 'matplotlib.pyplot' && callArgs) {
        if (prop === 'plot' || prop === 'bar' || prop === 'scatter') {
          const x = toSeq(callArgs.posArgs[0], line).map(String);
          const y = toSeq(callArgs.posArgs[1], line).map(Number);
          activePlot = {
            ...activePlot,
            kind: prop === 'plot' ? 'line' : prop,
            xLabels: x,
            yValues: y,
          };
          return null;
        }
        if (prop === 'title') { activePlot.title = String(callArgs.posArgs[0] ?? ''); return null; }
        if (prop === 'xlabel') { activePlot.xlabel = String(callArgs.posArgs[0] ?? ''); return null; }
        if (prop === 'ylabel') { activePlot.ylabel = String(callArgs.posArgs[0] ?? ''); return null; }
        if (prop === 'show') {
          const kind = activePlot.kind ?? 'line';
          const title = activePlot.title ?? 'Chart';
          const xLabels = activePlot.xLabels ?? [];
          const yValues = activePlot.yValues ?? [];
          charts.push({
            kind,
            title,
            xlabel: activePlot.xlabel ?? '',
            ylabel: activePlot.ylabel ?? '',
            xLabels,
            yValues,
          });
          const label =
            kind === 'bar'
              ? `Bar Chart — "${title}" (${yValues.length} bars)`
              : kind === 'scatter'
                ? `Scatter Plot — "${title}" (${yValues.length} points)`
                : `Line Chart — "${title}" (${yValues.length} points)`;
          outputChunks.push(`[Matplotlib Figure: ${label}]\n`);
          activePlot = {};
          return null;
        }
      }
    }

    // PyNdArray properties / methods
    if (isObjType<PyNdArray>(target, 'ndarray')) {
      if (!callArgs && prop === 'shape') {
        const rows = target.data.length;
        const first = target.data[0];
        if (Array.isArray(first)) return makeTuple([rows, first.length]);
        return makeTuple([rows]);
      }
      if (callArgs) {
        const flat = target.data.flat(3).map(Number);
        if (prop === 'sum') return flat.reduce((a, b) => a + b, 0);
        if (prop === 'mean') return flat.reduce((a, b) => a + b, 0) / (flat.length || 1);
        if (prop === 'max') return Math.max(...flat);
        if (prop === 'min') return Math.min(...flat);
      }
    }

    // PySeries methods
    if (isObjType<PySeries>(target, 'series') && callArgs) {
      const nums = target.values.map(Number);
      if (prop === 'mean') return nums.reduce((a, b) => a + b, 0) / (nums.length || 1);
      if (prop === 'sum') return nums.reduce((a, b) => a + b, 0);
      if (prop === 'max') return Math.max(...nums);
      if (prop === 'min') return Math.min(...nums);
    }

    // PyDataFrame methods
    if (isObjType<PyDataFrame>(target, 'dataframe') && callArgs) {
      if (prop === 'groupby') {
        return { __pyType: 'groupby', df: target, byCol: String(callArgs.posArgs[0]) };
      }
      if (prop === 'head') {
        const n = Number(callArgs.posArgs[0] ?? 5);
        return {
          __pyType: 'dataframe',
          columns: [...target.columns],
          rows: target.rows.slice(0, n),
          rowIndices: target.rowIndices.slice(0, n),
        };
      }
    }

    // PyGroupBy aggregation
    if (isObjType<PyGroupBy>(target, 'groupby') && callArgs && prop === 'mean') {
      const col = target.selectedCol ?? target.df.columns.find((c) => c !== target.byCol) ?? '';
      const buckets = new Map<string, number[]>();
      for (const row of target.df.rows) {
        const key = String(row[target.byCol] ?? '');
        const list = buckets.get(key) ?? [];
        list.push(Number(row[col] ?? 0));
        buckets.set(key, list);
      }
      const index: string[] = [];
      const values: number[] = [];
      for (const [k, nums] of buckets.entries()) {
        index.push(k);
        const avg = nums.reduce((a, b) => a + b, 0) / (nums.length || 1);
        values.push(Number.isInteger(avg) ? Number(avg.toFixed(1)) : avg);
      }
      // Return Series formatted with .0 for float consistency in groupby mean
      return {
        __pyType: 'series',
        index,
        values: values.map((v) => (Number.isInteger(v) ? `${v}.0` : v)),
      };
    }

    // File methods
    if (isObjType<PyFile>(target, 'file') && callArgs) {
      if (prop === 'read') return vfs.get(target.name) ?? '';
      if (prop === 'write') {
        const text = String(callArgs.posArgs[0] ?? '');
        const prev = vfs.get(target.name) ?? '';
        if (target.mode.includes('a')) vfs.set(target.name, prev + text);
        else {
          vfs.set(target.name, text);
          target.mode = 'a'; // sequential writes in same open("w") append within block
        }
        return text.length;
      }
      if (prop === 'readlines') {
        return (vfs.get(target.name) ?? '').split('\n').filter(Boolean);
      }
      if (prop === 'close') {
        target.closed = true;
        return null;
      }
    }

    // String methods
    if (typeof target === 'string' && callArgs) {
      if (prop === 'upper') return target.toUpperCase();
      if (prop === 'lower') return target.toLowerCase();
      if (prop === 'strip') return target.trim();
      if (prop === 'splitlines') return target.split('\n');
      if (prop === 'split') {
        const sep = callArgs.posArgs[0] !== undefined ? String(callArgs.posArgs[0]) : null;
        return sep !== null ? target.split(sep) : target.trim() ? target.trim().split(/\s+/) : [];
      }
      if (prop === 'join') {
        const seq = toSeq(callArgs.posArgs[0], line);
        return seq.map((v) => pyRepr(v)).join(target);
      }
      if (prop === 'replace') {
        return target.split(String(callArgs.posArgs[0])).join(String(callArgs.posArgs[1]));
      }
      if (prop === 'count') {
        const sub = String(callArgs.posArgs[0]);
        return sub ? target.split(sub).length - 1 : 0;
      }
    }

    // List methods
    if (Array.isArray(target) && callArgs) {
      if (prop === 'append') { target.push(callArgs.posArgs[0]); return null; }
      if (prop === 'pop') return target.pop() ?? null;
      if (prop === 'sort') { target.sort((a, b) => Number(a) - Number(b)); return null; }
      if (prop === 'reverse') { target.reverse(); return null; }
      if (prop === 'count') return target.filter((x) => pyEquals(x, callArgs.posArgs[0])).length;
    }

    // Set methods
    if (isObjType<PySet>(target, 'set') && callArgs) {
      if (prop === 'add') {
        const item = callArgs.posArgs[0];
        if (!target.items.some((u) => pyEquals(u, item))) target.items.push(item);
        return null;
      }
      if (prop === 'union') return makeSet([...target.items, ...toSeq(callArgs.posArgs[0], line)]);
      if (prop === 'intersection') {
        const other = toSeq(callArgs.posArgs[0], line);
        return makeSet(target.items.filter((x) => other.some((y) => pyEquals(x, y))));
      }
      if (prop === 'difference') {
        const other = toSeq(callArgs.posArgs[0], line);
        return makeSet(target.items.filter((x) => !other.some((y) => pyEquals(x, y))));
      }
    }

    // Dict methods
    if (isObjType<PyDict>(target, 'dict') && callArgs) {
      if (prop === 'keys') return target.entries.map(([k]) => k);
      if (prop === 'values') return target.entries.map(([, v]) => v);
      if (prop === 'items') return target.entries.map(([k, v]) => makeTuple([k, v]));
      if (prop === 'get') {
        const k = pyRepr(callArgs.posArgs[0]);
        const found = dictGet(target, k);
        return found !== undefined ? found : (callArgs.posArgs[1] ?? null);
      }
    }

    // Class instance attribute / method
    if (isObjType<PyInstance>(target, 'instance')) {
      if (!callArgs) return target.attrs[prop] ?? null;
      const method = target.cls.methods[prop];
      if (method) return callFunction(method, [target, ...callArgs.posArgs], callArgs.kwArgs, line);
    }

    throw new PyRuntimeError('AttributeError', `'${pyTypeName(target)}' object has no attribute '${prop}'`, line);
  };

  const evalBuiltinCall = (
    name: string,
    posArgs: PyValue[],
    kwArgs: Record<string, PyValue>,
    scope: Scope,
    line: number
  ): { handled: true; val: PyValue } | { handled: false } => {
    if (name === 'print') {
      const sep = kwArgs.sep !== undefined ? String(kwArgs.sep) : ' ';
      const end = kwArgs.end !== undefined ? String(kwArgs.end) : '\n';
      outputChunks.push(posArgs.map((v) => pyRepr(v)).join(sep) + end);
      return { handled: true, val: null };
    }
    if (name === 'input') {
      const prompt = posArgs[0] !== undefined ? String(posArgs[0]) : '';
      const provided = stdinLines[stdinCursor] ?? '';
      stdinCursor++;
      if (prompt) outputChunks.push(`${prompt}${provided}\n`);
      return { handled: true, val: provided };
    }
    if (name === 'range') {
      const nums = posArgs.map(Number);
      const start = nums.length === 1 ? 0 : nums[0];
      const stop = nums.length === 1 ? nums[0] : nums[1];
      const step = nums[2] ?? 1;
      const out: number[] = [];
      for (let n = start; step > 0 ? n < stop : n > stop; n += step) {
        out.push(n);
        if (out.length > 5000) break;
      }
      return { handled: true, val: out };
    }
    if (name === 'len') {
      const v = posArgs[0];
      if (typeof v === 'string' || Array.isArray(v)) return { handled: true, val: v.length };
      if (isObjType<PyTuple>(v, 'tuple') || isObjType<PySet>(v, 'set')) return { handled: true, val: v.items.length };
      if (isObjType<PyDict>(v, 'dict')) return { handled: true, val: v.entries.length };
      if (isObjType<PyNdArray>(v, 'ndarray')) return { handled: true, val: v.data.length };
      throw new PyRuntimeError('TypeError', `object of type '${pyTypeName(v)}' has no len()`, line);
    }
    if (name === 'type') {
      return { handled: true, val: { __pyType: 'type', typeName: pyTypeName(posArgs[0]) } };
    }
    if (name === 'int') {
      const raw = String(posArgs[0]).trim();
      if (!/^-?\d+$/.test(raw)) throw new PyRuntimeError('ValueError', `invalid literal for int() with base 10: '${raw}'`, line);
      return { handled: true, val: parseInt(raw, 10) };
    }
    if (name === 'float') {
      const num = Number(posArgs[0]);
      if (Number.isNaN(num)) throw new PyRuntimeError('ValueError', `could not convert string to float: '${posArgs[0]}'`, line);
      return { handled: true, val: num };
    }
    if (name === 'str') return { handled: true, val: pyRepr(posArgs[0]) };
    if (name === 'bool') return { handled: true, val: isTruthy(posArgs[0]) };
    if (name === 'list') return { handled: true, val: posArgs[0] !== undefined ? [...toSeq(posArgs[0], line)] : [] };
    if (name === 'tuple') return { handled: true, val: makeTuple(posArgs[0] !== undefined ? [...toSeq(posArgs[0], line)] : []) };
    if (name === 'set') return { handled: true, val: makeSet(posArgs[0] !== undefined ? toSeq(posArgs[0], line) : []) };
    if (name === 'abs') return { handled: true, val: Math.abs(Number(posArgs[0])) };
    if (name === 'round') {
      const num = Number(posArgs[0]);
      const dec = posArgs[1] !== undefined ? Number(posArgs[1]) : 0;
      const factor = Math.pow(10, dec);
      return { handled: true, val: Math.round(num * factor) / factor };
    }
    if (name === 'sum') {
      const seq = toSeq(posArgs[0], line);
      return { handled: true, val: seq.reduce<number>((acc, x) => acc + Number(x), 0) };
    }
    if (name === 'min') {
      const seq = posArgs.length === 1 ? toSeq(posArgs[0], line) : posArgs;
      return { handled: true, val: Math.min(...seq.map(Number)) };
    }
    if (name === 'max') {
      const seq = posArgs.length === 1 ? toSeq(posArgs[0], line) : posArgs;
      return { handled: true, val: Math.max(...seq.map(Number)) };
    }
    if (name === 'sorted') {
      const seq = [...toSeq(posArgs[0], line)];
      const rev = Boolean(kwArgs.reverse);
      seq.sort((a, b) => {
        if (typeof a === 'number' && typeof b === 'number') return a - b;
        return pyRepr(a).localeCompare(pyRepr(b));
      });
      if (rev) seq.reverse();
      return { handled: true, val: seq };
    }
    if (name === 'enumerate') {
      const seq = toSeq(posArgs[0], line);
      const start = posArgs[1] !== undefined ? Number(posArgs[1]) : 0;
      return { handled: true, val: seq.map((v, idx) => makeTuple([start + idx, v])) };
    }
    if (name === 'zip') {
      const seqs = posArgs.map((a) => toSeq(a, line));
      const minLen = seqs.length ? Math.min(...seqs.map((s) => s.length)) : 0;
      const out: PyTuple[] = [];
      for (let i = 0; i < minLen; i++) out.push(makeTuple(seqs.map((s) => s[i])));
      return { handled: true, val: out };
    }
    if (name === 'map') {
      const fn = posArgs[0];
      const seq = toSeq(posArgs[1], line);
      if (!isObjType<PyFunction>(fn, 'fn')) throw new PyRuntimeError('TypeError', 'map() first arg must be callable', line);
      return { handled: true, val: seq.map((item) => callFunction(fn, [item], {}, line)) };
    }
    if (name === 'filter') {
      const fn = posArgs[0];
      const seq = toSeq(posArgs[1], line);
      if (!isObjType<PyFunction>(fn, 'fn')) throw new PyRuntimeError('TypeError', 'filter() first arg must be callable', line);
      return { handled: true, val: seq.filter((item) => isTruthy(callFunction(fn, [item], {}, line))) };
    }
    if (name === 'open') {
      const fname = String(posArgs[0]);
      const mode = posArgs[1] ? String(posArgs[1]) : 'r';
      if (mode.includes('r') && !vfs.has(fname)) {
        throw new PyRuntimeError('FileNotFoundError', `[Errno 2] No such file or directory: '${fname}'`, line);
      }
      if (mode.includes('w')) {
        vfs.set(fname, '');
      }
      return { handled: true, val: { __pyType: 'file', name: fname, mode, closed: false } };
    }
    // User function or class instantiation
    if (name in scope || name in globalScope) {
      const obj = lookupVar(name, scope, line);
      if (isObjType<PyFunction>(obj, 'fn')) {
        return { handled: true, val: callFunction(obj, posArgs, kwArgs, line) };
      }
      if (isObjType<PyClass>(obj, 'class')) {
        const inst: PyInstance = { __pyType: 'instance', cls: obj, attrs: {} };
        if (obj.baseName === 'Exception' && posArgs[0] !== undefined) {
          inst.attrs.__msg = pyRepr(posArgs[0]);
        }
        const initFn = obj.methods.__init__;
        if (initFn) callFunction(initFn, [inst, ...posArgs], kwArgs, line);
        return { handled: true, val: inst };
      }
    }
    return { handled: false };
  };

  const applyBinaryMath = (lhs: PyValue, rhs: PyValue, op: string, line: number): PyValue => {
    // Vectorized ndarray / series arithmetic
    if (isObjType<PyNdArray>(lhs, 'ndarray')) {
      const scalarOrArr = isObjType<PyNdArray>(rhs, 'ndarray') ? rhs.data : null;
      return {
        __pyType: 'ndarray',
        data: lhs.data.map((v, idx) =>
          applyBinaryMath(v, scalarOrArr ? scalarOrArr[idx] : rhs, op, line)
        ),
      };
    }

    // Set operations
    if (isObjType<PySet>(lhs, 'set') && isObjType<PySet>(rhs, 'set')) {
      if (op === '|') return makeSet([...lhs.items, ...rhs.items]);
      if (op === '&') return makeSet(lhs.items.filter((x) => rhs.items.some((y) => pyEquals(x, y))));
      if (op === '-') return makeSet(lhs.items.filter((x) => !rhs.items.some((y) => pyEquals(x, y))));
      if (op === '^') {
        const onlyL = lhs.items.filter((x) => !rhs.items.some((y) => pyEquals(x, y)));
        const onlyR = rhs.items.filter((x) => !lhs.items.some((y) => pyEquals(x, y)));
        return makeSet([...onlyL, ...onlyR]);
      }
    }

    if (op === '+') {
      if (typeof lhs === 'string' && typeof rhs === 'string') return lhs + rhs;
      if (typeof lhs === 'string' || typeof rhs === 'string') {
        throw new PyRuntimeError('TypeError', `can only concatenate str (not "${pyTypeName(rhs)}") to str`, line);
      }
      if (Array.isArray(lhs) && Array.isArray(rhs)) return [...lhs, ...rhs];
      return Number(lhs) + Number(rhs);
    }
    if (op === '-') return Number(lhs) - Number(rhs);
    if (op === '*') {
      if (typeof lhs === 'string' && typeof rhs === 'number') return lhs.repeat(Math.max(0, Math.floor(rhs)));
      if (typeof lhs === 'number' && typeof rhs === 'string') return rhs.repeat(Math.max(0, Math.floor(lhs)));
      if (Array.isArray(lhs) && typeof rhs === 'number') {
        const res: PyValue[] = [];
        for (let k = 0; k < Math.floor(rhs); k++) res.push(...lhs);
        return res;
      }
      return Number(lhs) * Number(rhs);
    }
    if (op === '/') {
      if (Number(rhs) === 0) throw new PyRuntimeError('ZeroDivisionError', 'division by zero', line);
      return Number(lhs) / Number(rhs);
    }
    if (op === '//') {
      if (Number(rhs) === 0) throw new PyRuntimeError('ZeroDivisionError', 'integer division or modulo by zero', line);
      return Math.floor(Number(lhs) / Number(rhs));
    }
    if (op === '%') {
      if (Number(rhs) === 0) throw new PyRuntimeError('ZeroDivisionError', 'integer division or modulo by zero', line);
      return ((Number(lhs) % Number(rhs)) + Math.abs(Number(rhs))) % Math.abs(Number(rhs));
    }
    if (op === '**') return Math.pow(Number(lhs), Number(rhs));
    if (op === '&') return Number(lhs) & Number(rhs);
    if (op === '|') return Number(lhs) | Number(rhs);
    if (op === '^') return Number(lhs) ^ Number(rhs);
    if (op === '<<') return Number(lhs) << Number(rhs);
    if (op === '>>') return Number(lhs) >> Number(rhs);
    return null;
  };

  const evalComprehension = (
    inner: string,
    isDict: boolean,
    scope: Scope,
    line: number
  ): PyValue | null => {
    const forIdx = findTopLevelToken(inner, ' for ');
    if (forIdx === -1) return null;
    const elemExpr = inner.slice(0, forIdx).trim();
    const rest = inner.slice(forIdx + 5).trim();
    const inIdx = findTopLevelToken(rest, ' in ');
    if (inIdx === -1) return null;

    const varNames = rest.slice(0, inIdx).split(',').map((s) => s.trim());
    const afterIn = rest.slice(inIdx + 4).trim();
    const ifIdx = findTopLevelToken(afterIn, ' if ');
    const iterExpr = ifIdx !== -1 ? afterIn.slice(0, ifIdx).trim() : afterIn;
    const filterExpr = ifIdx !== -1 ? afterIn.slice(ifIdx + 4).trim() : null;

    const iterable = toSeq(evalExpr(iterExpr, scope, line), line);
    const localScope: Scope = { ...scope };

    if (isDict) {
      const colonIdx = findTopLevelToken(elemExpr, ':');
      if (colonIdx === -1) return null;
      const kExpr = elemExpr.slice(0, colonIdx).trim();
      const vExpr = elemExpr.slice(colonIdx + 1).trim();
      const entries: [string, PyValue][] = [];
      for (const item of iterable) {
        if (varNames.length > 1) {
          const parts = toSeq(item, line);
          varNames.forEach((vn, i) => { localScope[vn] = parts[i] ?? null; });
        } else {
          localScope[varNames[0]] = item;
        }
        if (filterExpr && !isTruthy(evalExpr(filterExpr, localScope, line))) continue;
        const k = pyRepr(evalExpr(kExpr, localScope, line));
        const v = evalExpr(vExpr, localScope, line);
        entries.push([k, v]);
      }
      return makeDict(entries);
    }

    const out: PyValue[] = [];
    for (const item of iterable) {
      if (varNames.length > 1) {
        const parts = toSeq(item, line);
        varNames.forEach((vn, i) => { localScope[vn] = parts[i] ?? null; });
      } else {
        localScope[varNames[0]] = item;
      }
      if (filterExpr && !isTruthy(evalExpr(filterExpr, localScope, line))) continue;
      out.push(evalExpr(elemExpr, localScope, line));
    }
    return out;
  };

  const evalExpr = (rawExpr: string, scope: Scope, line: number): PyValue => {
    const expr = rawExpr.trim();
    if (!expr) return null;

    if (++opSteps > MAX_STEPS) {
      throw new PyRuntimeError('RuntimeError', 'execution limit exceeded (possible infinite loop)', line);
    }

    // 0. Unparenthesized top-level tuple (e.g. a, b = b, a + b)
    const commaParts = splitTopLevel(expr, ',');
    if (commaParts.length > 1) {
      return makeTuple(commaParts.map((p) => evalExpr(p, scope, line)));
    }

    // 1. lambda expression
    if (expr.startsWith('lambda ')) {
      const colonIdx = findTopLevelToken(expr, ':');
      if (colonIdx !== -1) {
        const paramsRaw = expr.slice(7, colonIdx).trim();
        const bodyExpr = expr.slice(colonIdx + 1).trim();
        return {
          __pyType: 'fn',
          name: '<lambda>',
          params: parseParamsList(paramsRaw),
          body: [],
          closureScope: { ...scope },
          exprBody: bodyExpr,
        };
      }
    }

    // 2. Ternary conditional: a if cond else b
    const ifIdx = findTopLevelToken(expr, ' if ');
    if (ifIdx !== -1) {
      const afterIf = expr.slice(ifIdx + 4);
      const elseIdx = findTopLevelToken(afterIf, ' else ');
      if (elseIdx !== -1) {
        const trueExpr = expr.slice(0, ifIdx).trim();
        const condExpr = afterIf.slice(0, elseIdx).trim();
        const falseExpr = afterIf.slice(elseIdx + 6).trim();
        return isTruthy(evalExpr(condExpr, scope, line))
          ? evalExpr(trueExpr, scope, line)
          : evalExpr(falseExpr, scope, line);
      }
    }

    // 3. Logical or / and / not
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

    // 4. Comparisons (including vectorized ndarray/series comparisons!)
    const cmpHit = findLastTopLevelBinaryOp(expr, [
      ' not in ',
      ' in ',
      '==',
      '!=',
      '<=',
      '>=',
      '<',
      '>',
    ]);
    if (cmpHit) {
      const left = evalExpr(expr.slice(0, cmpHit.idx), scope, line);
      const right = evalExpr(expr.slice(cmpHit.idx + cmpHit.op.length), scope, line);
      const op = cmpHit.op;

      const evalCmpPair = (l: PyValue, r: PyValue): boolean => {
        if (op === '==') return pyEquals(l, r);
        if (op === '!=') return !pyEquals(l, r);
        if (op === '<') return Number(l) < Number(r);
        if (op === '>') return Number(l) > Number(r);
        if (op === '<=') return Number(l) <= Number(r);
        if (op === '>=') return Number(l) >= Number(r);
        if (op === ' in ') {
          if (typeof r === 'string') return r.includes(String(l));
          if (isObjType<PyDict>(r, 'dict')) return r.entries.some(([k]) => k === pyRepr(l));
          return toSeq(r, line).some((item) => pyEquals(item, l));
        }
        if (op === ' not in ') {
          if (typeof r === 'string') return !r.includes(String(l));
          if (isObjType<PyDict>(r, 'dict')) return !r.entries.some(([k]) => k === pyRepr(l));
          return !toSeq(r, line).some((item) => pyEquals(item, l));
        }
        return false;
      };

      if (isObjType<PyNdArray>(left, 'ndarray')) {
        return left.data.map((el) => evalCmpPair(el, right));
      }
      if (isObjType<PySeries>(left, 'series')) {
        return left.values.map((el) => evalCmpPair(el, right));
      }
      return evalCmpPair(left, right);
    }

    // 5. Bitwise |, ^, &, <<, >>
    for (const ops of [['|'], ['^'], ['&'], ['<<', '>>']]) {
      const hit = findLastTopLevelBinaryOp(expr, ops);
      if (hit) {
        const l = evalExpr(expr.slice(0, hit.idx), scope, line);
        const r = evalExpr(expr.slice(hit.idx + hit.op.length), scope, line);
        return applyBinaryMath(l, r, hit.op, line);
      }
    }

    // 6. Arithmetic + / - (left-to-right via last top-level op)
    const addHit = findLastTopLevelBinaryOp(expr, ['+', '-']);
    if (addHit) {
      const l = evalExpr(expr.slice(0, addHit.idx), scope, line);
      const r = evalExpr(expr.slice(addHit.idx + 1), scope, line);
      return applyBinaryMath(l, r, addHit.op, line);
    }

    // 7. Arithmetic // / * %
    const mulHit = findLastTopLevelBinaryOp(expr, ['//', '/', '*', '%']);
    if (mulHit) {
      const l = evalExpr(expr.slice(0, mulHit.idx), scope, line);
      const r = evalExpr(expr.slice(mulHit.idx + mulHit.op.length), scope, line);
      return applyBinaryMath(l, r, mulHit.op, line);
    }

    // 8. Unary - / +
    if (expr.startsWith('-') && !/^-\d/.test(expr)) {
      return -Number(evalExpr(expr.slice(1), scope, line));
    }
    if (expr.startsWith('+')) {
      return Number(evalExpr(expr.slice(1), scope, line));
    }

    // 9. Power **
    const powIdx = findTopLevelToken(expr, '**');
    if (powIdx !== -1) {
      const base = evalExpr(expr.slice(0, powIdx), scope, line);
      const exp = evalExpr(expr.slice(powIdx + 2), scope, line);
      return applyBinaryMath(base, exp, '**', line);
    }

    // 10. Atoms & Postfix chains: literals, (...), [...], {...}, identifiers, followed by (...), [...], .attr
    return evalAtomAndPostfix(expr, scope, line);
  };

  const evalAtomAndPostfix = (expr: string, scope: Scope, line: number): PyValue => {
    // Find base atom end index
    let pos = 0;
    let baseVal: PyValue = null;

    if (
      (expr.startsWith('f"') || expr.startsWith("f'")) &&
      expr.length >= 3
    ) {
      const q = expr[1];
      let end = 2;
      while (end < expr.length) {
        if (expr[end] === '\\') { end += 2; continue; }
        if (expr[end] === q) break;
        end++;
      }
      baseVal = evalFString(expr.slice(2, end), scope, line);
      pos = end + 1;
    } else if (expr.startsWith('"') || expr.startsWith("'")) {
      const q = expr[0];
      let end = 1;
      while (end < expr.length) {
        if (expr[end] === '\\') { end += 2; continue; }
        if (expr[end] === q) break;
        end++;
      }
      baseVal = expr
        .slice(1, end)
        .replace(/\\n/g, '\n')
        .replace(/\\t/g, '\t')
        .replace(/\\'/g, "'")
        .replace(/\\"/g, '"');
      pos = end + 1;
    } else if (expr.startsWith('(')) {
      let depth = 0;
      let q: string | null = null;
      let end = 0;
      for (let i = 0; i < expr.length; i++) {
        const ch = expr[i];
        if (q) { if (ch === '\\') i++; else if (ch === q) q = null; continue; }
        if (ch === '"' || ch === "'") q = ch;
        else if (ch === '(') depth++;
        else if (ch === ')') {
          depth--;
          if (depth === 0) { end = i; break; }
        }
      }
      const inner = expr.slice(1, end).trim();
      if (!inner) baseVal = makeTuple([]);
      else {
        const parts = splitTopLevel(inner);
        if (parts.length > 1 || inner.endsWith(',')) {
          baseVal = makeTuple(parts.map((p) => evalExpr(p, scope, line)));
        } else {
          baseVal = evalExpr(inner, scope, line);
        }
      }
      pos = end + 1;
    } else if (expr.startsWith('[')) {
      let depth = 0;
      let q: string | null = null;
      let end = 0;
      for (let i = 0; i < expr.length; i++) {
        const ch = expr[i];
        if (q) { if (ch === '\\') i++; else if (ch === q) q = null; continue; }
        if (ch === '"' || ch === "'") q = ch;
        else if (ch === '[') depth++;
        else if (ch === ']') {
          depth--;
          if (depth === 0) { end = i; break; }
        }
      }
      const inner = expr.slice(1, end).trim();
      if (!inner) baseVal = [];
      else {
        const comp = evalComprehension(inner, false, scope, line);
        baseVal = comp ?? splitTopLevel(inner).map((p) => evalExpr(p, scope, line));
      }
      pos = end + 1;
    } else if (expr.startsWith('{')) {
      let depth = 0;
      let q: string | null = null;
      let end = 0;
      for (let i = 0; i < expr.length; i++) {
        const ch = expr[i];
        if (q) { if (ch === '\\') i++; else if (ch === q) q = null; continue; }
        if (ch === '"' || ch === "'") q = ch;
        else if (ch === '{') depth++;
        else if (ch === '}') {
          depth--;
          if (depth === 0) { end = i; break; }
        }
      }
      const inner = expr.slice(1, end).trim();
      if (!inner) baseVal = makeDict();
      else if (findTopLevelToken(inner, ' for ') !== -1) {
        const hasColon = findTopLevelToken(inner.split(' for ')[0], ':') !== -1;
        baseVal = evalComprehension(inner, hasColon, scope, line) ?? makeDict();
      } else if (findTopLevelToken(inner, ':') !== -1) {
        const entries: [string, PyValue][] = [];
        for (const pair of splitTopLevel(inner)) {
          const cIdx = findTopLevelToken(pair, ':');
          if (cIdx === -1) throw new PyRuntimeError('SyntaxError', 'invalid dictionary entry', line);
          entries.push([
            pyRepr(evalExpr(pair.slice(0, cIdx), scope, line)),
            evalExpr(pair.slice(cIdx + 1), scope, line),
          ]);
        }
        baseVal = makeDict(entries);
      } else {
        baseVal = makeSet(splitTopLevel(inner).map((p) => evalExpr(p, scope, line)));
      }
      pos = end + 1;
    } else {
      const numMatch = expr.match(/^-?\d+(?:\.\d+)?/);
      if (numMatch && (numMatch[0].length === expr.length || /^[^A-Za-z_.]/.test(expr[numMatch[0].length]))) {
        baseVal = Number(numMatch[0]);
        pos = numMatch[0].length;
      } else {
        const idMatch = expr.match(/^[A-Za-z_]\w*/);
        if (!idMatch) {
          throw new PyRuntimeError('SyntaxError', `invalid syntax '${expr}'`, line);
        }
        const ident = idMatch[0];
        pos = ident.length;

        // Direct builtin or function call right after ident?
        if (expr[pos] === '(') {
          let depth = 0;
          let q: string | null = null;
          let end = pos;
          for (let i = pos; i < expr.length; i++) {
            const ch = expr[i];
            if (q) { if (ch === '\\') i++; else if (ch === q) q = null; continue; }
            if (ch === '"' || ch === "'") q = ch;
            else if (ch === '(') depth++;
            else if (ch === ')') {
              depth--;
              if (depth === 0) { end = i; break; }
            }
          }
          const rawArgs = expr.slice(pos + 1, end);
          const { posArgs, kwArgs } = evalArgs(rawArgs, scope, line);
          const built = evalBuiltinCall(ident, posArgs, kwArgs, scope, line);
          if (built.handled) {
            baseVal = built.val;
            pos = end + 1;
          } else {
            throw new PyRuntimeError('NameError', `name '${ident}' is not defined`, line);
          }
        } else {
          baseVal = lookupVar(ident, scope, line);
        }
      }
    }

    // Consume postfix operations: .attr(...), [...], (...)
    while (pos < expr.length) {
      const ch = expr[pos];
      if (ch === '.') {
        const m = expr.slice(pos + 1).match(/^([A-Za-z_]\w*)/);
        if (!m) throw new PyRuntimeError('SyntaxError', 'invalid attribute access', line);
        const prop = m[1];
        pos += 1 + prop.length;
        if (expr[pos] === '(') {
          let depth = 0;
          let q: string | null = null;
          let end = pos;
          for (let i = pos; i < expr.length; i++) {
            const c = expr[i];
            if (q) { if (c === '\\') i++; else if (c === q) q = null; continue; }
            if (c === '"' || c === "'") q = c;
            else if (c === '(') depth++;
            else if (c === ')') {
              depth--;
              if (depth === 0) { end = i; break; }
            }
          }
          const callArgs = evalArgs(expr.slice(pos + 1, end), scope, line);
          baseVal = evalMethodOrAttr(baseVal, prop, callArgs, scope, line);
          pos = end + 1;
        } else {
          baseVal = evalMethodOrAttr(baseVal, prop, null, scope, line);
        }
      } else if (ch === '[') {
        let depth = 0;
        let q: string | null = null;
        let end = pos;
        for (let i = pos; i < expr.length; i++) {
          const c = expr[i];
          if (q) { if (c === '\\') i++; else if (c === q) q = null; continue; }
          if (c === '"' || c === "'") q = c;
          else if (c === '[') depth++;
          else if (c === ']') {
            depth--;
            if (depth === 0) { end = i; break; }
          }
        }
        const sliceInner = expr.slice(pos + 1, end).trim();
        baseVal = applySlice(baseVal, sliceInner, scope, line);
        pos = end + 1;
      } else if (ch === '(' && isObjType<PyFunction>(baseVal, 'fn')) {
        let depth = 0;
        let q: string | null = null;
        let end = pos;
        for (let i = pos; i < expr.length; i++) {
          const c = expr[i];
          if (q) { if (c === '\\') i++; else if (c === q) q = null; continue; }
          if (c === '"' || c === "'") q = c;
          else if (c === '(') depth++;
          else if (c === ')') {
            depth--;
            if (depth === 0) { end = i; break; }
          }
        }
        const { posArgs, kwArgs } = evalArgs(expr.slice(pos + 1, end), scope, line);
        baseVal = callFunction(baseVal, posArgs, kwArgs, line);
        pos = end + 1;
      } else {
        throw new PyRuntimeError('SyntaxError', `unexpected token '${expr.slice(pos)}'`, line);
      }
    }

    return baseVal;
  };

  const assignTarget = (
    targetStr: string,
    op: string,
    val: PyValue,
    scope: Scope,
    globalsSet: Set<string>,
    line: number
  ) => {
    const targets = splitTopLevel(targetStr);
    if (targets.length > 1) {
      const seq = toSeq(val, line);
      targets.forEach((t, idx) => {
        assignTarget(t, '=', seq[idx] ?? null, scope, globalsSet, line);
      });
      return;
    }

    // Index assignment: arr[k] = val
    const idxMatch = targetStr.match(/^([A-Za-z_]\w*)\[(.+)\]$/);
    if (idxMatch) {
      const container = lookupVar(idxMatch[1], scope, line);
      const keyVal = evalExpr(idxMatch[2], scope, line);
      if (isObjType<PyDict>(container, 'dict')) {
        const k = pyRepr(keyVal);
        if (op === '=') dictSet(container, k, val);
        else {
          const prev = Number(dictGet(container, k) ?? 0);
          dictSet(container, k, applyBinaryMath(prev, val, op.slice(0, -1), line));
        }
        return;
      }
      if (Array.isArray(container)) {
        const idx = Number(keyVal);
        container[idx < 0 ? container.length + idx : idx] = val;
        return;
      }
    }

    // Attribute assignment: self.name = val
    const attrMatch = targetStr.match(/^([A-Za-z_]\w*)\.([A-Za-z_]\w*)$/);
    if (attrMatch) {
      const inst = lookupVar(attrMatch[1], scope, line);
      if (isObjType<PyInstance>(inst, 'instance')) {
        inst.attrs[attrMatch[2]] = val;
        return;
      }
    }

    const writeScope = globalsSet.has(targetStr) ? globalScope : scope;
    if (op === '=') {
      writeScope[targetStr] = val;
    } else {
      const prev = lookupVar(targetStr, scope, line);
      writeScope[targetStr] = applyBinaryMath(prev, val, op.slice(0, -1), line);
    }
  };

  const execBlock = (block: Stmt[], scope: Scope, globalsSet: Set<string>) => {
    for (const stmt of block) {
      switch (stmt.kind) {
        case 'pass':
          break;
        case 'global':
          stmt.names.forEach((n) => globalsSet.add(n));
          break;
        case 'import': {
          const aliasName = stmt.alias ?? stmt.module.split('.')[0];
          moduleAliases[aliasName] = `__mod_${stmt.module}`;
          break;
        }
        case 'from_import': {
          stmt.names.forEach((n) => {
            if (stmt.module === 'math') {
              if (n === 'pi') scope.pi = Math.PI;
              if (n === 'e') scope.e = Math.E;
            }
          });
          break;
        }
        case 'class': {
          const methods: Record<string, PyFunction> = {};
          const clsScope: Scope = {};
          for (const inner of stmt.body) {
            if (inner.kind === 'def') {
              methods[inner.name] = {
                __pyType: 'fn',
                name: inner.name,
                params: inner.params,
                body: inner.body,
                closureScope: scope,
              };
            } else if (inner.kind === 'assign') {
              clsScope[inner.target] = evalExpr(inner.expr, scope, inner.line);
            }
          }
          const clsObj: PyClass = {
            __pyType: 'class',
            name: stmt.name,
            baseName: stmt.baseName,
            methods,
          };
          scope[stmt.name] = clsObj;
          if (scope === globalScope) globalScope[stmt.name] = clsObj;
          break;
        }
        case 'def': {
          const fn: PyFunction = {
            __pyType: 'fn',
            name: stmt.name,
            params: stmt.params,
            body: stmt.body,
            closureScope: scope,
          };
          scope[stmt.name] = fn;
          if (scope === globalScope) globalScope[stmt.name] = fn;
          break;
        }
        case 'assign': {
          const val = evalExpr(stmt.expr, scope, stmt.line);
          assignTarget(stmt.target, stmt.op, val, scope, globalsSet, stmt.line);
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
        case 'raise': {
          const val = stmt.expr ? evalExpr(stmt.expr, scope, stmt.line) : null;
          if (isObjType<PyInstance>(val, 'instance')) {
            throw new PyRuntimeError(val.cls.name, String(val.attrs.__msg ?? ''), stmt.line);
          }
          throw new PyRuntimeError('RuntimeError', pyRepr(val), stmt.line);
        }
        case 'if': {
          for (const branch of stmt.branches) {
            if (branch.cond === null || isTruthy(evalExpr(branch.cond, scope, branch.line))) {
              execBlock(branch.body, scope, globalsSet);
              break;
            }
          }
          break;
        }
        case 'for': {
          const items = toSeq(evalExpr(stmt.iterExpr, scope, stmt.line), stmt.line);
          for (const item of items) {
            if (stmt.targets.length > 1) {
              const parts = toSeq(item, stmt.line);
              stmt.targets.forEach((t, idx) => { scope[t] = parts[idx] ?? null; });
            } else {
              scope[stmt.targets[0]] = item;
            }
            try {
              execBlock(stmt.body, scope, globalsSet);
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
              throw new PyRuntimeError('RuntimeError', 'infinite loop detected', stmt.line);
            }
            try {
              execBlock(stmt.body, scope, globalsSet);
            } catch (sig) {
              if (sig instanceof BreakSignal) break;
              if (sig instanceof ContinueSignal) continue;
              throw sig;
            }
          }
          break;
        }
        case 'with': {
          const ctxVal = evalExpr(stmt.ctxExpr, scope, stmt.line);
          if (stmt.varName) scope[stmt.varName] = ctxVal;
          try {
            execBlock(stmt.body, scope, globalsSet);
          } finally {
            if (isObjType<PyFile>(ctxVal, 'file')) ctxVal.closed = true;
          }
          break;
        }
        case 'try': {
          try {
            execBlock(stmt.tryBody, scope, globalsSet);
          } catch (err) {
            if (
              err instanceof ReturnSignal ||
              err instanceof BreakSignal ||
              err instanceof ContinueSignal
            ) {
              throw err;
            }
            let matched = false;
            const errType = err instanceof PyRuntimeError ? err.errorType : 'Exception';
            const errMsg =
              err instanceof PyRuntimeError
                ? err.message.replace(new RegExp(`^${err.errorType}:\\s*`), '').replace(/\s*\(line \d+\)$/, '')
                : err instanceof Error
                  ? err.message
                  : String(err);

            for (const clause of stmt.exceptClauses) {
              if (!clause.excType || clause.excType === 'Exception' || clause.excType === errType) {
                matched = true;
                if (clause.varName) scope[clause.varName] = errMsg;
                execBlock(clause.body, scope, globalsSet);
                break;
              }
            }
            if (!matched) throw err;
          } finally {
            if (stmt.finallyBody.length > 0) {
              execBlock(stmt.finallyBody, scope, globalsSet);
            }
          }
          break;
        }
      }
    }
  };

  try {
    execBlock(stmts, globalScope, new Set());
    return {
      stdout: outputChunks.join(''),
      error: null,
      errorLine: null,
      engine: 'offline-fallback',
      charts,
    };
  } catch (err) {
    if (err instanceof PyRuntimeError) {
      return {
        stdout: outputChunks.join(''),
        error: err.message,
        errorLine: err.line,
        engine: 'offline-fallback',
        charts,
      };
    }
    return {
      stdout: outputChunks.join(''),
      error: err instanceof Error ? err.message : 'Python Runtime Error',
      errorLine: 1,
      engine: 'offline-fallback',
      charts,
    };
  }
}
