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
  | { type: 'ul'; items: string[] }
  | { type: 'ol'; items: string[] }
  | { type: 'paragraph'; text: string };

const EXAMPLE_HEADING_REGEX =
  /(example|examples|उदाहरण|worked|solved|lab\s*check|practical\s*check|sample\s*code|illustration)/i;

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

function parseMarkdownBlocks(markdown: string): Block[] {
  const lines = markdown.replace(/\r\n/g, '\n').split('\n');
  const blocks: Block[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      i++;
      continue;
    }

    if (trimmed.startsWith('```')) {
      const language = trimmed.slice(3).trim() || 'code';
      const codeLines: string[] = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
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
        /^#{1,4}\s+/.test(nextTrimmed) ||
        /^[-*]\s+/.test(nextTrimmed) ||
        /^\d+\.\s+/.test(nextTrimmed)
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
    <div className="rounded-2xl overflow-hidden border border-slate-800/80 dark:border-[#293950] bg-[#0B172A] dark:bg-[#0B1220] text-[#F1F5F9] shadow-sm my-1">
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
      <pre className="p-4 overflow-x-auto text-[13px] leading-relaxed font-mono-code text-[#F1F5F9] select-text">
        <code>{code}</code>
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
        }
      })}
    </div>
  );
}
