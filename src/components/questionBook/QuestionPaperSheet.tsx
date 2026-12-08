import { CheckCircle2, Copy } from 'lucide-react';
import { useState } from 'react';
import type { FwuQuestionItem } from '../../data/fwuQuestionBook';

interface QuestionPaperSheetProps {
  item: FwuQuestionItem;
}

function isPreformattedBlock(text: string): boolean {
  if (!text.includes('\n')) return false;
  return (
    text.includes('|') ||
    text.includes('+--') ||
    text.includes('---') ||
    text.includes('def ') ||
    text.includes('  ')
  );
}

export function QuestionPaperSheet({ item }: QuestionPaperSheetProps) {
  const [copied, setCopied] = useState(false);
  const isNepali = item.subjectCode === 'BCAN111';

  const handleCopyAnswer = async () => {
    const lines: string[] = [
      `${item.subjectCode} — ${isNepali ? 'एकाइ' : 'Unit'} ${item.unit}: ${item.unitTitle}`,
      `${item.group} (${item.marks} ${isNepali ? 'अङ्क' : 'Marks'})`,
      `${isNepali ? 'प्रश्न' : 'Q'}: ${item.questionText}`,
      '',
      `${isNepali ? 'शीर्षक / उद्देश्य' : 'Heading / Aim'}: ${item.answer.headingOrAim}`,
      '',
      `${isNepali ? 'मुख्य बुँदा / सूत्र' : 'Key Points / Formula'}:`,
      ...item.answer.keyPointsOrFormula.map((kp) => `• ${kp}`),
      '',
      `${isNepali ? 'विस्तृत उत्तर' : 'Step-by-Step Explanation'}:`,
      ...item.answer.stepByStepExplanation.map((step, i) => `${i + 1}. ${step}`),
    ];

    if (item.pythonCode) {
      lines.push('', 'Python Program:', item.pythonCode);
    }

    lines.push(
      '',
      `${isNepali ? 'निष्कर्ष' : 'Final Conclusion'}: ${item.answer.finalConclusion}`
    );

    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <article
      aria-label="Handwritten Exam Answer Sheet"
      className="relative rounded-2xl bg-white text-[#0F172A] border border-slate-300 shadow-sm overflow-hidden select-text"
      style={{
        backgroundImage:
          'repeating-linear-gradient(to bottom, transparent 0px, transparent 27px, rgba(59, 130, 246, 0.16) 28px)',
        backgroundPosition: '0 14px',
      }}
    >
      {/* Red Vertical A4 Notebook Margin Line */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-0 bottom-0 left-8 sm:left-11 w-[1.5px] bg-rose-400/55"
      />

      {/* Sheet Content */}
      <div className="relative pl-11 sm:pl-14 pr-4 sm:pr-7 py-5 space-y-4 font-handwriting">
        {/* Sheet Header */}
        <header className="flex flex-wrap items-start justify-between gap-2 pb-2.5 border-b border-blue-200/80">
          <div className="space-y-0.5 min-w-0">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-sm font-bold text-[#1E3A8A]">
              <span>{item.subjectCode}</span>
              <span aria-hidden="true" className="text-rose-500">
                /
              </span>
              <span>
                {isNepali ? 'एकाइ' : 'Unit'} {item.unit}: {item.unitTitle}
              </span>
              <span aria-hidden="true" className="text-rose-500">
                ·
              </span>
              <span className="text-rose-700">
                {item.marks} {isNepali ? 'अङ्क' : 'Marks'}
              </span>
            </div>
            <h4 className="text-xl sm:text-2xl font-bold text-[#0F172A] leading-snug">
              {isNepali ? 'उत्तर' : 'Ans'}: {item.answer.headingOrAim}
            </h4>
          </div>

          <button
            type="button"
            onClick={() => void handleCopyAnswer()}
            className="min-h-[36px] px-3 rounded-lg bg-slate-100 hover:bg-slate-200 border border-slate-300 text-xs font-sans font-semibold text-slate-800 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 active:scale-95 transition-all"
          >
            {copied ? (
              <CheckCircle2 size={14} className="text-emerald-600" />
            ) : (
              <Copy size={14} />
            )}
            <span>{copied ? 'Copied Answer' : 'Copy Answer'}</span>
          </button>
        </header>

        {/* Key Points / Formula */}
        <section className="space-y-1">
          <h5 className="text-base sm:text-lg font-bold text-[#1E3A8A] underline decoration-blue-300 underline-offset-4">
            {isNepali ? 'मुख्य बुँदा / नियम:' : 'Key Points / Formula:'}
          </h5>
          <ul className="list-disc pl-5 space-y-0.5 text-[16.5px] sm:text-[17.5px] leading-[28px] text-[#1E3A8A]">
            {item.answer.keyPointsOrFormula.map((point, idx) => (
              <li key={idx} className="whitespace-pre-wrap">
                {point}
              </li>
            ))}
          </ul>
        </section>

        {/* Step-by-Step Explanation */}
        <section className="space-y-1.5">
          <h5 className="text-base sm:text-lg font-bold text-[#1E3A8A] underline decoration-blue-300 underline-offset-4">
            {isNepali ? 'परीक्षा उपयोगी उत्तर:' : 'Exam Answer Working:'}
          </h5>
          <div className="space-y-2">
            {item.answer.stepByStepExplanation.map((step, idx) =>
              isPreformattedBlock(step) ? (
                <div
                  key={idx}
                  className="rounded-xl bg-blue-50/45 border border-blue-200/80 px-3.5 py-2.5 overflow-x-auto"
                >
                  <pre className="font-handwriting text-[16px] sm:text-[17px] leading-[25px] text-[#0F172A] whitespace-pre">
                    {step}
                  </pre>
                </div>
              ) : (
                <p
                  key={idx}
                  className="text-[16.5px] sm:text-[17.5px] leading-[28px] text-[#0F172A] whitespace-pre-wrap"
                >
                  {step}
                </p>
              )
            )}
          </div>
        </section>

        {/* Handwritten Python Code Block (if present on BCAC114) */}
        {item.pythonCode && (
          <section className="space-y-1.5">
            <h5 className="text-base sm:text-lg font-bold text-[#1E3A8A] underline decoration-blue-300 underline-offset-4">
              Python Program Code:
            </h5>
            <div className="rounded-xl bg-blue-50/45 border border-blue-200/80 px-3.5 py-2.5 overflow-x-auto">
              <pre className="font-handwriting text-[17px] sm:text-[18px] leading-[26px] text-[#1E3A8A] whitespace-pre">
                {item.pythonCode}
              </pre>
            </div>
          </section>
        )}

        {/* Final Conclusion Box */}
        <section className="pt-1">
          <div className="rounded-xl bg-slate-50 border-2 border-slate-700/70 px-3.5 py-2.5">
            <span className="text-sm sm:text-base font-bold uppercase tracking-wide text-[#1E3A8A] block">
              {isNepali ? 'निष्कर्ष / सारांश:' : 'Conclusion / Final Note:'}
            </span>
            <p className="text-[16.5px] sm:text-[17.5px] leading-[28px] text-[#0F172A] mt-0.5">
              {item.answer.finalConclusion}
            </p>
          </div>
        </section>
      </div>
    </article>
  );
}
