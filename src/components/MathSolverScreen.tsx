import {
  ArrowLeft,
  Binary,
  Calculator,
  GitBranch,
  Grid3X3,
  Layers,
  Sigma,
  TrendingUp,
} from 'lucide-react';
import { useState } from 'react';
import { CalculusLppTab } from './mathSolver/CalculusLppTab';
import { CombinatoricsTab } from './mathSolver/CombinatoricsTab';
import { GraphVectorsTab } from './mathSolver/GraphVectorsTab';
import { LogicTab } from './mathSolver/LogicTab';
import { MatricesTab } from './mathSolver/MatricesTab';
import { SetsRelationsTab } from './mathSolver/SetsRelationsTab';

type MathTabId =
  | 'logic'
  | 'sets'
  | 'matrices'
  | 'combinatorics'
  | 'graphs'
  | 'calculus';

const MATH_TABS: Array<{
  id: MathTabId;
  label: string;
  icon: typeof Binary;
}> = [
  { id: 'logic', label: 'Logic & Boolean', icon: Binary },
  { id: 'sets', label: 'Sets & Relations', icon: Layers },
  { id: 'matrices', label: 'Matrices', icon: Grid3X3 },
  { id: 'combinatorics', label: 'Combinatorics', icon: Sigma },
  { id: 'graphs', label: 'Graphs & Vectors', icon: GitBranch },
  { id: 'calculus', label: 'Calculus & LPP', icon: TrendingUp },
];

interface MathSolverScreenProps {
  onBack: () => void;
}

export function MathSolverScreen({ onBack }: MathSolverScreenProps) {
  const [activeTab, setActiveTab] = useState<MathTabId>('logic');

  return (
    <div className="min-h-full bg-[#F6F8FC] dark:bg-[#0B1220] select-none">
      {/* Sticky Top Header */}
      <header className="sticky top-0 z-20 bg-[#F6F8FC]/95 dark:bg-[#0B1220]/95 backdrop-blur-md border-b border-slate-200/70 dark:border-[#293950]">
        <div className="max-w-xl lg:max-w-4xl mx-auto px-3 sm:px-4 h-14 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={onBack}
              aria-label="Back to Home"
              className="min-h-[44px] min-w-[44px] -ml-1.5 rounded-xl flex items-center justify-center text-[#0F2747] dark:text-[#F1F5F9] hover:bg-white/80 dark:hover:bg-[#17243A] active:scale-95 transition-all shrink-0"
            >
              <ArrowLeft size={21} strokeWidth={2.2} />
            </button>
            <div className="h-8 w-8 rounded-xl bg-blue-50 dark:bg-[#19365F] text-blue-600 dark:text-[#73A8FF] flex items-center justify-center shrink-0">
              <Calculator size={17} strokeWidth={2.2} />
            </div>
            <div className="min-w-0">
              <h1 className="font-display text-base sm:text-lg font-bold text-[#0F2747] dark:text-[#F1F5F9] truncate leading-tight">
                Math Solver
              </h1>
              <p className="text-[11px] font-medium text-slate-500 dark:text-[#A7B4C7] truncate">
                BCAM112 · Offline Step-by-Step
              </p>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-xl lg:max-w-4xl mx-auto px-4 pt-3 pb-10 space-y-4">
        {/* Scrollable 6-Tab Interactive Strip */}
        <div
          role="tablist"
          aria-label="BCAM112 Math Solver Topics"
          className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1"
        >
          {MATH_TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id)}
                className={`min-h-[44px] px-3.5 rounded-2xl border text-xs font-bold inline-flex items-center gap-2 transition-all active:scale-95 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F2747] dark:focus-visible:ring-[#73A8FF] ${
                  active
                    ? 'bg-[#0F2747] dark:bg-[#19365F] border-transparent dark:border-[#73A8FF]/50 text-white dark:text-[#F1F5F9] shadow-xs'
                    : 'bg-white dark:bg-[#17243A] border-slate-200/80 dark:border-[#293950] text-slate-600 dark:text-[#A7B4C7] hover:text-slate-900 dark:hover:text-[#F1F5F9]'
                }`}
              >
                <Icon size={15} className="shrink-0" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Active Solver Workspace */}
        <div role="tabpanel">
          {activeTab === 'logic' && <LogicTab />}
          {activeTab === 'sets' && <SetsRelationsTab />}
          {activeTab === 'matrices' && <MatricesTab />}
          {activeTab === 'combinatorics' && <CombinatoricsTab />}
          {activeTab === 'graphs' && <GraphVectorsTab />}
          {activeTab === 'calculus' && <CalculusLppTab />}
        </div>
      </div>
    </div>
  );
}
