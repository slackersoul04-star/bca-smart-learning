import { RotateCcw, Sparkles } from 'lucide-react';
import { useMemo, useState } from 'react';
import { solveStatisticsList } from '../../utils/universalMathSolver';
import { StepSolutionCard } from './StepSolutionCard';

const STATS_EXAMPLES = [
  { label: 'Exam Scores', data: '72, 85, 90, 78, 85, 92, 88' },
  { label: 'Even Sample', data: '10, 14, 18, 22, 26, 30' },
  { label: 'Skewed Dataset', data: '4, 5, 5, 7, 9, 12, 28' },
];

export function StatisticsTab() {
  const [rawData, setRawData] = useState(STATS_EXAMPLES[0].data);
  const [exIdx, setExIdx] = useState(0);

  const result = useMemo(() => {
    const tokens = rawData
      .split(/[\s,;]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (tokens.length === 0) {
      return solveStatisticsList([]);
    }
    const nums = tokens.map(Number);
    if (nums.some((n) => !Number.isFinite(n))) {
      return {
        ok: false,
        error: 'Enter valid numbers separated by commas or spaces (e.g. 12, 15, 18, 22).',
        steps: [],
        finalAnswer: '',
      };
    }
    return solveStatisticsList(nums, 'all');
  }, [rawData]);

  const handleLoadExample = () => {
    const nextIdx = (exIdx + 1) % STATS_EXAMPLES.length;
    setExIdx(nextIdx);
    setRawData(STATS_EXAMPLES[nextIdx].data);
  };

  return (
    <div className="lg:grid lg:grid-cols-12 lg:gap-5 lg:items-start space-y-4 lg:space-y-0">
      <div className="lg:col-span-5 bg-white dark:bg-[#17243A] rounded-2xl p-4 border border-slate-200/80 dark:border-[#293950] shadow-xs space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-[#F1F5F9]">
              Descriptive Statistics
            </h2>
            <p className="text-xs text-slate-500 dark:text-[#A7B4C7]">
              Mean, median, mode, variance &amp; standard deviation
            </p>
          </div>
          <button
            type="button"
            onClick={handleLoadExample}
            className="min-h-[38px] px-3 rounded-xl bg-[#EBF1F9] dark:bg-[#19365F] text-[#0F2747] dark:text-[#73A8FF] text-xs font-bold inline-flex items-center gap-1.5 hover:bg-blue-100 dark:hover:bg-[#22477B] active:scale-95 transition-all whitespace-nowrap shrink-0"
          >
            <Sparkles size={13} />
            <span>Load Example</span>
          </button>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label
              htmlFor="stats-data-input"
              className="text-xs font-semibold text-slate-700 dark:text-[#F1F5F9]"
            >
              Dataset Values (comma or space separated)
            </label>
            <button
              type="button"
              onClick={() => setRawData('')}
              className="text-[11px] font-semibold text-slate-500 dark:text-[#A7B4C7] hover:text-rose-600 inline-flex items-center gap-1"
            >
              <RotateCcw size={11} />
              <span>Clear</span>
            </button>
          </div>
          <textarea
            id="stats-data-input"
            rows={3}
            value={rawData}
            onChange={(e) => setRawData(e.target.value)}
            placeholder="e.g. 12, 15, 18, 22, 23"
            className="w-full px-3.5 py-2.5 rounded-xl bg-[#F6F8FC] dark:bg-[#111C2E] border border-slate-200 dark:border-[#293950] font-mono-code text-sm text-slate-900 dark:text-[#F1F5F9] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0F2747] dark:focus:ring-[#73A8FF] select-text resize-none"
          />
        </div>

        <div className="pt-1 border-t border-slate-100 dark:border-[#293950] flex flex-wrap gap-1.5">
          {STATS_EXAMPLES.map((ex, i) => (
            <button
              key={ex.label}
              type="button"
              onClick={() => {
                setExIdx(i);
                setRawData(ex.data);
              }}
              className="min-h-[32px] px-2.5 rounded-lg bg-slate-50 dark:bg-[#111C2E] border border-slate-200/70 dark:border-[#293950] text-[11px] font-medium text-slate-700 dark:text-[#A7B4C7] hover:text-[#0F2747] dark:hover:text-[#F1F5F9] whitespace-nowrap"
            >
              {ex.label}
            </button>
          ))}
        </div>
      </div>

      <div className="lg:col-span-7">
        <StepSolutionCard
          outcome={result}
          extraContent={
            result.ok &&
            'statsSummary' in result &&
            result.statsSummary && (
              <section className="bg-white dark:bg-[#17243A] rounded-2xl p-4 border border-slate-200/80 dark:border-[#293950] shadow-xs space-y-2.5">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-[#A7B4C7]">
                  Statistical Summary
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {result.statsSummary.map((item) => (
                    <div
                      key={item.label}
                      className="rounded-xl p-2.5 bg-[#F6F8FC] dark:bg-[#111C2E] border border-slate-200/70 dark:border-[#293950]"
                    >
                      <p className="text-[11px] font-medium text-slate-500 dark:text-[#A7B4C7]">
                        {item.label}
                      </p>
                      <p className="font-mono-code text-xs sm:text-sm font-bold text-[#0F2747] dark:text-[#73A8FF] tabular-nums">
                        {item.value}
                      </p>
                    </div>
                  ))}
                </div>
              </section>
            )
          }
        />
      </div>
    </div>
  );
}
