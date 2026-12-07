import { Fragment, type ReactNode } from 'react';

const SUP_MAP: Record<string, string> = {
  '0': '⁰',
  '1': '¹',
  '2': '²',
  '3': '³',
  '4': '⁴',
  '5': '⁵',
  '6': '⁶',
  '7': '⁷',
  '8': '⁸',
  '9': '⁹',
  '+': '⁺',
  '-': '⁻',
  '−': '⁻',
  n: 'ⁿ',
  k: 'ᵏ',
  i: 'ⁱ',
  x: 'ˣ',
  y: 'ʸ',
  T: 'ᵀ',
};

function toUnicodeSup(exp: string): string {
  const clean = exp.trim();
  let out = '';
  for (const ch of clean) {
    if (!SUP_MAP[ch]) return `^(${clean})`;
    out += SUP_MAP[ch];
  }
  return out;
}

/**
 * Converts raw CAS/code math syntax (*, ^2, sqrt(...), <=, ->, etc.)
 * into clean textbook mathematical notation for plain strings.
 */
export function formatTextbookMathString(raw: string): string {
  if (!raw) return '';
  let s = raw;

  // Logical & relational operators
  s = s
    .replace(/<->|<=>/g, ' ↔ ')
    .replace(/->/g, ' → ')
    .replace(/=>/g, ' ⇒ ')
    .replace(/<=/g, ' ≤ ')
    .replace(/>=/g, ' ≥ ')
    .replace(/!=/g, ' ≠ ')
    .replace(/\bpi\b/g, 'π');

  // sqrt(...) -> √... or √(...)
  for (let pass = 0; pass < 3; pass++) {
    s = s.replace(/\bsqrt\s*\(([^()]+)\)/gi, (_m, inner: string) => {
      const trimmed = inner.trim();
      if (/^-?[A-Za-z0-9]+$/.test(trimmed)) {
        return `√${trimmed}`;
      }
      return `√(${trimmed})`;
    });
  }

  // Exponents: ^(expr) or ^token -> superscripts where clean
  s = s.replace(/\^\(([^()]+)\)/g, (_m, inner: string) => {
    const sup = toUnicodeSup(inner);
    return sup.startsWith('^(') ? `^(${inner})` : sup;
  });
  s = s.replace(/\^(-?[0-9]+|[nkixyT])/g, (_m, tok: string) => {
    const sup = toUnicodeSup(tok);
    return sup.startsWith('^(') ? `^${tok}` : sup;
  });

  // Clean multiplication asterisks:
  // 2*x -> 2x, a*c -> a·c, 3 * 4 -> 3 × 4
  s = s
    .replace(/(\d)\s*\*\s*([A-Za-z(])/g, '$1$2')
    .replace(/\)\s*\*\s*\(/g, ')(')
    .replace(/\)\s*\*\s*([A-Za-z0-9])/g, ')·$1')
    .replace(/([A-Za-z])\s*\*\s*([A-Za-z(])/g, '$1·$2')
    .replace(/\s*\*\s*/g, ' × ');

  // Clean double spaces while keeping intentional triple-space separators intact
  s = s.replace(/ {2}(?! )/g, ' ');
  return s.trim();
}

function parseMatrixGrid(literal: string): string[][] | null {
  const inner = literal.trim().slice(1, -1).trim();
  if (!inner.startsWith('[')) return null;

  // Case 1: [[a, b], [c, d]] or [[a, b]; [c, d]]
  const rowMatches = inner.match(/\[[^\]]+\]/g);
  if (rowMatches && rowMatches.length >= 1) {
    const rows = rowMatches.map((r) =>
      r
        .slice(1, -1)
        .split(',')
        .map((cell) => formatTextbookMathString(cell.trim()))
    );
    const colCount = rows[0]?.length ?? 0;
    if (colCount >= 1 && rows.every((r) => r.length === colCount)) {
      return rows;
    }
  }
  return null;
}

function MatrixGridInline({ rows }: { rows: string[][] }) {
  const cols = rows[0]?.length ?? 1;
  return (
    <span className="inline-flex items-stretch align-middle mx-1 my-0.5 select-text">
      <span
        aria-hidden="true"
        className="w-1.5 border-l-2 border-t-2 border-b-2 border-[#0F2747] dark:border-[#73A8FF] rounded-l-[2px]"
      />
      <span
        className="inline-grid gap-x-2.5 gap-y-0.5 px-1.5 py-0.5 text-center font-mono-code text-xs font-semibold tabular-nums"
        style={{ gridTemplateColumns: `repeat(${cols}, minmax(18px, auto))` }}
      >
        {rows.flatMap((row, rIdx) =>
          row.map((cell, cIdx) => (
            <span key={`${rIdx}-${cIdx}`}>{cell}</span>
          ))
        )}
      </span>
      <span
        aria-hidden="true"
        className="w-1.5 border-r-2 border-t-2 border-b-2 border-[#0F2747] dark:border-[#73A8FF] rounded-r-[2px]"
      />
    </span>
  );
}

function renderSuperscriptsAndFractions(
  segment: string,
  keyPrefix: string,
  enableStackedFractions: boolean
): ReactNode[] {
  // Handle remaining ^(expr) or ^token via clean <sup> tags
  const parts = segment.split(/(\^\([^()]+\)|\^-?[A-Za-z0-9]+)/g);
  const nodes: ReactNode[] = [];

  parts.forEach((part, idx) => {
    if (!part) return;
    if (part.startsWith('^')) {
      const exp = part.startsWith('^(') ? part.slice(2, -1) : part.slice(1);
      nodes.push(
        <sup key={`${keyPrefix}-sup-${idx}`} className="text-[0.72em] leading-none">
          {exp}
        </sup>
      );
      return;
    }

    if (!enableStackedFractions) {
      nodes.push(<Fragment key={`${keyPrefix}-txt-${idx}`}>{part}</Fragment>);
      return;
    }

    // Render pure integer/numeric fractions like 89/41 or -7/10 cleanly as stacked fractions
    const fracSplit = part.split(/(?<![A-Za-z0-9_])(-?\d+\/\d+)(?![A-Za-z0-9_])/g);
    fracSplit.forEach((fPart, fIdx) => {
      const fm = fPart.match(/^(-?\d+)\/(\d+)$/);
      if (fm && fm[2] !== '0') {
        const isNeg = fm[1].startsWith('-');
        const numAbs = isNeg ? fm[1].slice(1) : fm[1];
        nodes.push(
          <span
            key={`${keyPrefix}-frac-${idx}-${fIdx}`}
            className="inline-flex items-center align-middle mx-0.5 font-mono-code tabular-nums"
          >
            {isNeg && <span className="mr-0.5">−</span>}
            <span className="inline-flex flex-col items-center leading-none text-[0.82em]">
              <span className="px-0.5 border-b border-current pb-[1px]">{numAbs}</span>
              <span className="px-0.5 pt-[1px]">{fm[2]}</span>
            </span>
          </span>
        );
      } else if (fPart) {
        nodes.push(
          <Fragment key={`${keyPrefix}-seg-${idx}-${fIdx}`}>{fPart}</Fragment>
        );
      }
    });
  });

  return nodes;
}

interface TextbookMathTextProps {
  text: string;
  stackedFractions?: boolean;
  className?: string;
}

/**
 * Renders mathematical text cleanly:
 * - Converts *, ^, sqrt, <=, -> into proper math notation
 * - Renders inline 2D matrices [[a,b],[c,d]] with tall square brackets
 * - Optionally renders clean stacked fractions
 */
export function TextbookMathText({
  text,
  stackedFractions = true,
  className = '',
}: TextbookMathTextProps) {
  if (!text) return null;

  // Match nested 2D matrices like [[2, 1], [1, -1]] or [[-1, -1]; [3, 2]]
  const matrixRegex = /(\[\s*\[[^\]]+\](?:\s*[,;]\s*\[[^\]]+\])*\s*\])/g;
  const segments = text.split(matrixRegex);

  return (
    <span className={className}>
      {segments.map((seg, idx) => {
        if (seg.startsWith('[')) {
          const grid = parseMatrixGrid(seg);
          if (grid) {
            return <MatrixGridInline key={`mat-${idx}`} rows={grid} />;
          }
        }
        const cleaned = formatTextbookMathString(seg);
        return (
          <Fragment key={`txt-${idx}`}>
            {renderSuperscriptsAndFractions(cleaned, `k-${idx}`, stackedFractions)}
          </Fragment>
        );
      })}
    </span>
  );
}
