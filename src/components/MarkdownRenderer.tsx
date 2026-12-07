import { Check, Copy } from 'lucide-react';
import { Fragment, useState } from 'react';
import type { ReactNode } from 'react';
import type { ReaderFontSize } from '../types/academic';

interface MarkdownRendererProps {
  markdown: string;
  fontSize?: ReaderFontSize;
  readingMode?: boolean;
  searchQuery?: string;
  highlightedTexts?: string[];
  highlightMode?: boolean;
  onHighlightText?: (plainText: string) => void;
}

export function stripMarkdownFormatting(text: string): string {
  return text
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .trim();
}

export function countMarkdownMatches(markdown: string, query: string): number {
  const q = query.trim().toLowerCase();
  if (!q) return 0;
  const plain = stripMarkdownFormatting(markdown).toLowerCase();
  let count = 0;
  let pos = 0;
  while (true) {
    const idx = plain.indexOf(q, pos);
    if (idx === -1) break;
    count++;
    pos = idx + q.length;
  }
  return count;
}

type Block =
  | { type: 'heading'; level: 1 | 2 | 3 | 4; text: string }
  | { type: 'code'; language: string; code: string }
  | { type: 'table'; headers: string[]; rows: string[][] }
  | { type: 'blockquote'; lines: string[] }
  | { type: 'hr' }
  | { type: 'ul'; items: string[] }
  | { type: 'ol'; items: string[] }
  | { type: 'paragraph'; text: string };

const EXAMPLE_HEADING_REGEX =
  /(example|examples|उदाहरण|worked|solved|lab\s*check|practical\s*check|sample\s*code|illustration)/i;

const TABLE_SEPARATOR_REGEX =
  /^\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)+\|?\s*$/;

function parseTableRow(line: string): string[] {
  const trimmed = line.trim().replace(/^\|/, '').replace(/\|$/, '');
  return trimmed.split('|').map((cell) => cell.trim());
}

export function splitTopicMarkdown(markdown: string): {
  notesMarkdown: string;
  examplesMarkdown: string;
} {
  const normalized = markdown.replace(/\r\n/g, '\n').trim();
  if (!normalized) {
    return { notesMarkdown: '', examplesMarkdown: '' };
  }

  const lines = normalized.split('\n');
  const noteSections: string[] = [];
  const exampleSections: string[] = [];

  let currentTarget: 'notes' | 'examples' = 'notes';
  let currentBuffer: string[] = [];
  let inCodeFence = false;

  const flushBuffer = () => {
    const content = currentBuffer.join('\n').trim();
    if (!content) return;
    if (currentTarget === 'examples') {
      exampleSections.push(content);
    } else {
      noteSections.push(content);
    }
  };

  for (const line of lines) {
    const trimmed = line.trim();
    if (trimmed.startsWith('```')) {
      inCodeFence = !inCodeFence;
      currentBuffer.push(line);
      continue;
    }

    if (!inCodeFence) {
      const headingMatch = trimmed.match(/^(#{1,3})\s+(.+)$/);
      if (headingMatch) {
        flushBuffer();
        currentBuffer = [line];
        currentTarget = EXAMPLE_HEADING_REGEX.test(headingMatch[2])
          ? 'examples'
          : 'notes';
        continue;
      }
    }

    currentBuffer.push(line);
  }

  flushBuffer();

  return {
    notesMarkdown: noteSections.join('\n\n').trim(),
    examplesMarkdown: exampleSections.join('\n\n').trim(),
  };
}

export function normalizeMarkdownCodeFences(markdown: string): string {
  const lines = markdown.replace(/\r\n/g, '\n').split('\n');
  const out: string[] = [];
  let inFence = false;
  let fenceChar = '`';
  let fenceLen = 3;

  for (const rawLine of lines) {
    if (!inFence) {
      // Check for an opening fence (optionally preceded by text on the same line)
      const openMatch = rawLine.match(/^(\s*)(`{3,}|~{3,})(.*)$/);
      if (openMatch) {
        const marker = openMatch[2];
        const rest = openMatch[3];
        const char = marker[0];
        const len = marker.length;

        // Single-line fenced block e.g. ```python x = 1 ```
        const closeSameLineIdx = rest.lastIndexOf(char.repeat(len));
        if (closeSameLineIdx > 0) {
          const inner = rest.slice(0, closeSameLineIdx).trim();
          const afterClose = rest.slice(closeSameLineIdx + len).trim();
          out.push(marker);
          if (inner) out.push(inner);
          out.push(marker);
          if (afterClose) out.push(afterClose);
          continue;
        }

        inFence = true;
        fenceChar = char;
        fenceLen = len;
        out.push(`${marker}${rest.trimEnd()}`);
        continue;
      }

      // Opening fence embedded after prose on the same line e.g. "Example: ```python"
      const embeddedMatch = rawLine.match(/^(.*?\S)\s+(`{3,}|~{3,})(.*)$/);
      if (embeddedMatch && !embeddedMatch[1].includes('`')) {
        const before = embeddedMatch[1].trimEnd();
        const marker = embeddedMatch[2];
        const rest = embeddedMatch[3];
        if (before) out.push(before);
        inFence = true;
        fenceChar = marker[0];
        fenceLen = marker.length;
        out.push(`${marker}${rest.trimEnd()}`);
        continue;
      }

      out.push(rawLine);
    } else {
      const closingRegex = new RegExp(
        `^\\s*(${fenceChar === '~' ? '~' : '`'}{${fenceLen},})\\s*(.*)$`
      );
      const closeMatch = rawLine.match(closingRegex);
      if (closeMatch) {
        inFence = false;
        out.push(fenceChar.repeat(fenceLen));
        const trailingText = closeMatch[2].trim();
        if (trailingText) {
          out.push(trailingText);
        }
        continue;
      }

      // Closing fence accidentally appended at end of code line e.g. `print("hi") ```
      const trailingFenceRegex = new RegExp(
        `^(.*\\S)\\s*(${fenceChar === '~' ? '~' : '`'}{${fenceLen},})\\s*$`
      );
      const trailingMatch = rawLine.match(trailingFenceRegex);
      if (trailingMatch) {
        out.push(trailingMatch[1]);
        out.push(fenceChar.repeat(fenceLen));
        inFence = false;
        continue;
      }

      // Keep code lines (including `# comments`) verbatim inside the fence
      out.push(rawLine);
    }
  }

  if (inFence) {
    out.push(fenceChar.repeat(fenceLen));
  }

  return out.join('\n');
}

function parseMarkdownBlocks(markdown: string): Block[] {
  const lines = normalizeMarkdownCodeFences(markdown).split('\n');
  const blocks: Block[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      i++;
      continue;
    }

    if (trimmed.startsWith('```') || trimmed.startsWith('~~~')) {
      const marker = trimmed.startsWith('~~~') ? '~~~' : '```';
      const language = trimmed.slice(3).trim() || 'code';
      const codeLines: string[] = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith(marker)) {
        codeLines.push(lines[i]);
        i++;
      }
      i++;
      blocks.push({
        type: 'code',
        language,
        code: codeLines.join('\n'),
      });
      continue;
    }

    if (/^([-*_])\1{2,}$/.test(trimmed)) {
      blocks.push({ type: 'hr' });
      i++;
      continue;
    }

    const headingMatch = trimmed.match(/^(#{1,4})\s+(.+)$/);
    if (headingMatch) {
      const level = headingMatch[1].length as 1 | 2 | 3 | 4;
      blocks.push({
        type: 'heading',
        level,
        text: headingMatch[2].trim(),
      });
      i++;
      continue;
    }

    // Markdown table: header line with pipe + separator line
    if (
      trimmed.includes('|') &&
      i + 1 < lines.length &&
      TABLE_SEPARATOR_REGEX.test(lines[i + 1].trim())
    ) {
      const headers = parseTableRow(trimmed);
      const rows: string[][] = [];
      i += 2;
      while (
        i < lines.length &&
        lines[i].trim().includes('|') &&
        !lines[i].trim().startsWith('```')
      ) {
        const parsedRow = parseTableRow(lines[i]);
        if (parsedRow.some((cell) => cell.length > 0)) {
          rows.push(parsedRow);
        }
        i++;
      }
      blocks.push({ type: 'table', headers, rows });
      continue;
    }

    if (/^>\s?/.test(trimmed)) {
      const quoteLines: string[] = [];
      while (i < lines.length && /^\s*>\s?/.test(lines[i])) {
        const cleaned = lines[i].replace(/^\s*>\s?/, '').trim();
        if (cleaned) quoteLines.push(cleaned);
        i++;
      }
      if (quoteLines.length > 0) {
        blocks.push({ type: 'blockquote', lines: quoteLines });
      }
      continue;
    }

    if (/^[-*]\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*[-*]\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*[-*]\s+/, '').trim());
        i++;
      }
      blocks.push({ type: 'ul', items });
      continue;
    }

    if (/^\d+\.\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*\d+\.\s+/, '').trim());
        i++;
      }
      blocks.push({ type: 'ol', items });
      continue;
    }

    const paragraphLines: string[] = [trimmed];
    i++;
    while (i < lines.length) {
      const nextTrimmed = lines[i].trim();
      if (
        !nextTrimmed ||
        nextTrimmed.startsWith('```') ||
        /^([-*_])\1{2,}$/.test(nextTrimmed) ||
        /^#{1,4}\s+/.test(nextTrimmed) ||
        /^>\s?/.test(nextTrimmed) ||
        /^[-*]\s+/.test(nextTrimmed) ||
        /^\d+\.\s+/.test(nextTrimmed) ||
        (nextTrimmed.includes('|') &&
          i + 1 < lines.length &&
          TABLE_SEPARATOR_REGEX.test(lines[i + 1].trim()))
      ) {
        break;
      }
      paragraphLines.push(nextTrimmed);
      i++;
    }
    blocks.push({
      type: 'paragraph',
      text: paragraphLines.join(' '),
    });
  }

  return blocks;
}

export interface MarkdownHeadingItem {
  id: string;
  level: 1 | 2 | 3 | 4;
  text: string;
}

export function buildMarkdownHeadingId(index: number, rawText: string): string {
  const plain = stripMarkdownFormatting(rawText);
  const slug =
    plain
      .toLowerCase()
      .replace(/[^a-z0-9\u0900-\u097f]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 48) || 'section';
  return `md-h-${index}-${slug}`;
}

export function extractMarkdownHeadings(
  markdown: string
): MarkdownHeadingItem[] {
  if (!markdown.trim()) return [];
  const blocks = parseMarkdownBlocks(markdown);
  const headings: MarkdownHeadingItem[] = [];
  blocks.forEach((block, index) => {
    if (block.type === 'heading') {
      headings.push({
        id: buildMarkdownHeadingId(index, block.text),
        level: block.level,
        text: stripMarkdownFormatting(block.text),
      });
    }
  });
  return headings;
}

function renderSearchHighlightedText(
  text: string,
  searchQuery: string
): ReactNode {
  const trimmed = searchQuery.trim();
  if (!trimmed) return text;

  const escaped = trimmed.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const regex = new RegExp(`(${escaped})`, 'gi');
  const segments = text.split(regex);
  if (segments.length <= 1) return text;

  const lowerTarget = trimmed.toLowerCase();
  return segments.map((seg, i) =>
    seg.toLowerCase() === lowerTarget ? (
      <mark
        key={i}
        className="bg-amber-200/90 dark:bg-amber-500/40 text-slate-900 dark:text-amber-100 rounded px-0.5"
      >
        {seg}
      </mark>
    ) : (
      <Fragment key={i}>{seg}</Fragment>
    )
  );
}

function renderInlineMarkdown(text: string, searchQuery = ''): ReactNode[] {
  const tokenRegex = /(`[^`]+`|\*\*[^*]+\*\*|\*[^*]+\*)/g;
  const parts = text.split(tokenRegex);

  return parts.map((part, idx) => {
    if (!part) return null;

    if (part.startsWith('`') && part.endsWith('`') && part.length >= 2) {
      return (
        <code
          key={idx}
          className="font-mono-code text-[0.88em] bg-slate-100 dark:bg-[#111C2E] text-[#0F2747] dark:text-[#73A8FF] px-1.5 py-0.5 rounded-md border border-slate-200/70 dark:border-[#293950]"
        >
          {renderSearchHighlightedText(part.slice(1, -1), searchQuery)}
        </code>
      );
    }

    if (part.startsWith('**') && part.endsWith('**') && part.length >= 4) {
      return (
        <strong
          key={idx}
          className="font-semibold text-slate-900 dark:text-[#F1F5F9]"
        >
          {renderInlineMarkdown(part.slice(2, -2), searchQuery)}
        </strong>
      );
    }

    if (part.startsWith('*') && part.endsWith('*') && part.length >= 2) {
      return (
        <em key={idx} className="italic text-slate-800 dark:text-[#A7B4C7]">
          {renderInlineMarkdown(part.slice(1, -1), searchQuery)}
        </em>
      );
    }

    return (
      <Fragment key={idx}>
        {renderSearchHighlightedText(part, searchQuery)}
      </Fragment>
    );
  });
}

function CodeBlock({ language, code }: { language: string; code: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // Ignore clipboard failures in restricted frames
    }
  };

  return (
    <div className="w-full max-w-full min-w-0 rounded-2xl overflow-hidden border border-slate-800/80 dark:border-[#293950] bg-[#0B172A] dark:bg-[#0B1220] text-[#F1F5F9] shadow-sm my-1">
      <div className="flex items-center justify-between px-3.5 py-2 bg-[#11223D] dark:bg-[#111C2E] border-b border-white/10 dark:border-[#293950] select-none">
        <span className="font-mono-code text-[11px] font-medium text-blue-200 dark:text-[#73A8FF] lowercase">
          {language}
        </span>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1.5 min-h-[28px] px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/15 dark:bg-[#19365F]/80 dark:hover:bg-[#19365F] text-[11px] font-medium text-[#F1F5F9] active:scale-95 transition-all"
        >
          {copied ? (
            <>
              <Check size={12} className="text-emerald-400" />
              <span>Copied</span>
            </>
          ) : (
            <>
              <Copy size={12} />
              <span>Copy</span>
            </>
          )}
        </button>
      </div>
      <pre className="w-full max-w-full p-4 overflow-x-auto text-[13px] leading-relaxed font-mono-code text-[#F1F5F9] select-text">
        <code className="block w-max min-w-full whitespace-pre">{code}</code>
      </pre>
    </div>
  );
}

export function MarkdownRenderer({
  markdown,
  fontSize = 'medium',
  readingMode = false,
  searchQuery = '',
  highlightedTexts = [],
  highlightMode = false,
  onHighlightText,
}: MarkdownRendererProps) {
  const blocks = parseMarkdownBlocks(markdown);
  const normalizedHighlights = new Set(
    highlightedTexts.map((h) => h.trim().toLowerCase())
  );

  const sizeClass =
    fontSize === 'small'
      ? 'text-[13.5px] sm:text-sm'
      : fontSize === 'large'
        ? 'text-[17px] sm:text-lg'
        : 'text-[15px] sm:text-base';

  const leadingClass = readingMode ? 'leading-[1.85]' : 'leading-[1.7]';

  const isSavedHighlight = (raw: string) => {
    const plain = stripMarkdownFormatting(raw).toLowerCase();
    return normalizedHighlights.has(plain);
  };

  return (
    <div
      className={`space-y-4 text-slate-700 dark:text-[#F1F5F9] select-text ${sizeClass} ${leadingClass}`}
    >
      {blocks.map((block, index) => {
        switch (block.type) {
          case 'heading': {
            const headingId = buildMarkdownHeadingId(index, block.text);
            if (block.level === 1) {
              return (
                <h2
                  key={index}
                  id={headingId}
                  className="scroll-mt-16 font-display text-xl font-bold text-[#0F2747] dark:text-[#73A8FF] pt-2 tracking-tight"
                >
                  {renderInlineMarkdown(block.text, searchQuery)}
                </h2>
              );
            }
            if (block.level === 2) {
              return (
                <h3
                  key={index}
                  id={headingId}
                  className="scroll-mt-16 font-display text-lg font-bold text-[#0F2747] dark:text-[#73A8FF] pt-2 tracking-tight"
                >
                  {renderInlineMarkdown(block.text, searchQuery)}
                </h3>
              );
            }
            return (
              <h4
                key={index}
                id={headingId}
                className="scroll-mt-16 font-display text-base font-bold text-[#0F2747] dark:text-[#73A8FF] pt-1.5 tracking-tight"
              >
                {renderInlineMarkdown(block.text, searchQuery)}
              </h4>
            );
          }

          case 'paragraph': {
            const saved = isSavedHighlight(block.text);
            if (highlightMode && onHighlightText) {
              return (
                <button
                  key={index}
                  type="button"
                  onClick={() =>
                    onHighlightText(stripMarkdownFormatting(block.text))
                  }
                  className={`w-full text-left rounded-xl p-2.5 -mx-2.5 transition-colors border ${
                    saved
                      ? 'bg-amber-50 dark:bg-amber-950/50 border-amber-300 dark:border-amber-700 text-slate-900 dark:text-amber-100'
                      : 'bg-transparent border-dashed border-slate-200 dark:border-[#293950] hover:bg-amber-50/50 dark:hover:bg-amber-950/30'
                  }`}
                >
                  {renderInlineMarkdown(block.text, searchQuery)}
                </button>
              );
            }
            return (
              <p
                key={index}
                className={`text-slate-700 dark:text-[#F1F5F9] ${
                  saved
                    ? 'bg-amber-50/90 dark:bg-amber-950/40 rounded-lg px-2 py-1 -mx-2'
                    : ''
                }`}
              >
                {renderInlineMarkdown(block.text, searchQuery)}
              </p>
            );
          }

          case 'ul':
            return (
              <ul
                key={index}
                className="space-y-2 pl-5 list-disc marker:text-[#0F2747]/70 dark:marker:text-[#73A8FF]"
              >
                {block.items.map((item, idx) => {
                  const saved = isSavedHighlight(item);
                  return (
                    <li
                      key={idx}
                      onClick={() => {
                        if (highlightMode && onHighlightText) {
                          onHighlightText(stripMarkdownFormatting(item));
                        }
                      }}
                      className={`pl-1 rounded-lg transition-colors ${
                        highlightMode ? 'cursor-pointer py-1 px-1.5 -ml-1.5 border border-dashed border-slate-200 dark:border-[#293950] hover:bg-amber-50/50 dark:hover:bg-amber-950/30' : ''
                      } ${
                        saved
                          ? 'bg-amber-50 dark:bg-amber-950/50 text-slate-900 dark:text-amber-100'
                          : ''
                      }`}
                    >
                      {renderInlineMarkdown(item, searchQuery)}
                    </li>
                  );
                })}
              </ul>
            );

          case 'ol':
            return (
              <ol
                key={index}
                className="space-y-2 pl-5 list-decimal marker:font-semibold marker:text-[#0F2747] dark:marker:text-[#73A8FF]"
              >
                {block.items.map((item, idx) => {
                  const saved = isSavedHighlight(item);
                  return (
                    <li
                      key={idx}
                      onClick={() => {
                        if (highlightMode && onHighlightText) {
                          onHighlightText(stripMarkdownFormatting(item));
                        }
                      }}
                      className={`pl-1 rounded-lg transition-colors ${
                        highlightMode ? 'cursor-pointer py-1 px-1.5 -ml-1.5 border border-dashed border-slate-200 dark:border-[#293950] hover:bg-amber-50/50 dark:hover:bg-amber-950/30' : ''
                      } ${
                        saved
                          ? 'bg-amber-50 dark:bg-amber-950/50 text-slate-900 dark:text-amber-100'
                          : ''
                      }`}
                    >
                      {renderInlineMarkdown(item, searchQuery)}
                    </li>
                  );
                })}
              </ol>
            );

          case 'code':
            return (
              <CodeBlock
                key={index}
                language={block.language}
                code={block.code}
              />
            );

          case 'table':
            return (
              <div
                key={index}
                className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-[#293950] shadow-xs my-1"
              >
                <table className="w-full text-left border-collapse text-xs sm:text-sm">
                  <thead className="bg-[#0F2747] dark:bg-[#19365F] text-white dark:text-[#F1F5F9]">
                    <tr>
                      {block.headers.map((header, hIdx) => (
                        <th
                          key={hIdx}
                          className="px-3.5 py-2.5 font-display font-bold whitespace-nowrap border-b border-slate-200/20 dark:border-[#293950]"
                        >
                          {renderInlineMarkdown(header, searchQuery)}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-[#293950]">
                    {block.rows.map((row, rIdx) => (
                      <tr
                        key={rIdx}
                        className={
                          rIdx % 2 === 0
                            ? 'bg-white dark:bg-[#111C2E]'
                            : 'bg-[#F8FAFC] dark:bg-[#17243A]'
                        }
                      >
                        {block.headers.map((_, cIdx) => (
                          <td
                            key={cIdx}
                            className="px-3.5 py-2.5 text-slate-700 dark:text-[#F1F5F9] align-top"
                          >
                            {renderInlineMarkdown(
                              row[cIdx] ?? '',
                              searchQuery
                            )}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            );

          case 'blockquote':
            return (
              <blockquote
                key={index}
                className="rounded-2xl px-4 py-3 bg-[#F6F8FC] dark:bg-[#111C2E] border border-slate-200/80 dark:border-[#293950] text-slate-700 dark:text-[#F1F5F9] space-y-1.5"
              >
                {block.lines.map((qLine, qIdx) => (
                  <p key={qIdx} className="leading-relaxed">
                    {renderInlineMarkdown(qLine, searchQuery)}
                  </p>
                ))}
              </blockquote>
            );

          case 'hr':
            return (
              <hr
                key={index}
                className="border-0 border-t border-slate-200/80 dark:border-[#293950] my-2"
              />
            );
        }
      })}
    </div>
  );
}
