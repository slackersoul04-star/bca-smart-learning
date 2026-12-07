import { CheckCircle2, Copy } from 'lucide-react';
import { useState } from 'react';
import type { LineExplanation } from '../../data/bcaPythonBook';

export interface HandwrittenPaperSheetProps {
  unitLabel: string;
  title: string;
  problemStatement: string;
  algorithmSteps: string[];
  code: string;
  lineExplanations: LineExplanation[];
  expectedOutput: string;
  bookSource?: string;
}

export function HandwrittenPaperSheet({
  unitLabel,
  title,
  problemStatement,
  algorithmSteps,
  code,
  lineExplanations,
  expectedOutput,
  bookSource,
}: HandwrittenPaperSheetProps) {
  const [copied, setCopied] = useState(false);

  const handleCopySheet = async () => {
    const text = [
      `BCAC114: Python Lab | ${unitLabel}`,
      `Title: ${title}`,
      '',
      `1. Problem Statement / Aim:`,
      problemStatement,
      '',
      `2. Step-by-Step Algorithm / Logic:`,
      ...algorithmSteps.map((s, idx) => `   ${idx + 1}. ${s}`),
      '',
      `3. Python Program:`,
      code,
      '',
      `4. Line-by-Line Explanation:`,
      ...lineExplanations.map(
        (l) => `   Line ${l.lineNumber} (${l.code.trim()}): ${l.explanation}`
      ),
      '',
      `5. Expected Output:`,
      expectedOutput,
    ].join('\n');

    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <article
      aria-label="Clean White Paper Handwritten Answer Sheet"
      className="relative rounded-2xl bg-white text-[#0F172A] border border-slate-300 shadow-sm overflow-hidden select-text"
      style={{
        backgroundImage:
          'repeating-linear-gradient(to bottom, transparent 0px, transparent 27px, rgba(59, 130, 246, 0.16) 28px)',
        backgroundPosition: '0 14px',
      }}
    >
      {/* Red Vertical A4 Margin Line */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-0 bottom-0 left-8 sm:left-11 w-[1.5px] bg-rose-400/55"
      />

      {/* Notebook Sheet Inner Content (pushed right of red margin line) */}
      <div className="relative pl-11 sm:pl-14 pr-4 sm:pr-7 py-5 space-y-5 font-handwriting">
        {/* Top Margin Header */}
        <header className="flex flex-wrap items-start justify-between gap-2 pb-3 border-b border-blue-200/80">
          <div className="space-y-0.5 min-w-0">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-sm font-bold tracking-wide text-[#1E3A8A]">
              <span>BCAC114: Python Lab</span>
              <span aria-hidden="true" className="text-rose-500">
                /
              </span>
              <span>{unitLabel}</span>
            </div>
            <h3 className="text-xl sm:text-2xl font-bold text-[#0F172A] leading-snug">
              {title}
            </h3>
            {bookSource && (
              <p className="text-xs text-slate-600 font-sans">
                Reference: {bookSource}
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={() => void handleCopySheet()}
            className="min-h-[36px] px-3 rounded-lg bg-slate-100 hover:bg-slate-200 border border-slate-300 text-xs font-sans font-semibold text-slate-800 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 active:scale-95 transition-all"
          >
            {copied ? (
              <CheckCircle2 size={14} className="text-emerald-600" />
            ) : (
              <Copy size={14} />
            )}
            <span>{copied ? 'Copied Sheet' : 'Copy Sheet'}</span>
          </button>
        </header>

        {/* Section 1: Problem Statement / Aim */}
        <section className="space-y-1">
          <h4 className="text-base sm:text-lg font-bold text-[#1E3A8A] underline decoration-blue-300 underline-offset-4">
            1. Problem Statement / Aim:
          </h4>
          <p className="text-[17px] sm:text-lg leading-[28px] text-[#0F172A]">
            {problemStatement}
          </p>
        </section>

        {/* Section 2: Step-by-Step Algorithm / Logic */}
        <section className="space-y-1">
          <h4 className="text-base sm:text-lg font-bold text-[#1E3A8A] underline decoration-blue-300 underline-offset-4">
            2. Step-by-Step Algorithm / Logic:
          </h4>
          <ol className="list-decimal pl-5 space-y-0.5 text-[17px] sm:text-lg leading-[28px] text-[#0F172A]">
            {algorithmSteps.map((step, idx) => (
              <li key={idx}>{step}</li>
            ))}
          </ol>
        </section>

        {/* Section 3: Handwritten Python Program */}
        <section className="space-y-1.5">
          <h4 className="text-base sm:text-lg font-bold text-[#1E3A8A] underline decoration-blue-300 underline-offset-4">
            3. Handwritten Python Program:
          </h4>
          <div className="rounded-xl bg-blue-50/45 border border-blue-200/80 px-3.5 py-2.5 overflow-x-auto">
            <pre className="font-handwriting text-[17px] sm:text-[18px] leading-[26px] text-[#1E3A8A] whitespace-pre">
              {code}
            </pre>
          </div>
        </section>

        {/* Section 4: Line-by-Line Explanation */}
        <section className="space-y-1.5">
          <h4 className="text-base sm:text-lg font-bold text-[#1E3A8A] underline decoration-blue-300 underline-offset-4">
            4. Line-by-Line Explanation:
          </h4>
          <div className="space-y-1.5">
            {lineExplanations.map((item) => (
              <div
                key={`${item.lineNumber}-${item.code}`}
                className="text-[16px] sm:text-[17px] leading-[26px] text-[#0F172A] border-b border-blue-100/80 pb-1 last:border-b-0"
              >
                <span className="font-bold text-[#1E3A8A]">
                  Line {item.lineNumber}:
                </span>{' '}
                <code className="px-1.5 py-0.5 rounded bg-slate-100 text-[#1E3A8A] font-mono-code text-[12px] sm:text-[13px] align-baseline">
                  {item.code.trim()}
                </code>{' '}
                <span className="text-slate-700">— {item.explanation}</span>
              </div>
            ))}
          </div>
        </section>

        {/* Section 5: Expected Output Box */}
        <section className="space-y-1.5">
          <h4 className="text-base sm:text-lg font-bold text-[#1E3A8A] underline decoration-blue-300 underline-offset-4">
            5. Expected Output:
          </h4>
          <div className="rounded-xl bg-slate-50 border-2 border-slate-700/75 px-4 py-3 overflow-x-auto">
            <pre className="font-handwriting text-[17px] sm:text-lg leading-[26px] text-[#0F172A] whitespace-pre-wrap">
              {expectedOutput || '(No output produced)'}
            </pre>
          </div>
        </section>
      </div>
    </article>
  );
}
