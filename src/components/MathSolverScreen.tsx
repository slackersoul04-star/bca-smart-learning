import {
  ArrowLeft,
  BarChart3,
  Binary,
  BookOpen,
  Calculator,
  Compass,
  FunctionSquare,
  GitBranch,
  Grid3X3,
  Move3D,
  Sigma,
  SlidersHorizontal,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { useState } from 'react';
import type { BcaWorkedExample } from '../data/bcaMathBook';
import { AlgebraTab } from './mathSolver/AlgebraTab';
import { CalculusLppTab } from './mathSolver/CalculusLppTab';
import { CombinatoricsTab } from './mathSolver/CombinatoricsTab';
import {
  FormulaSheetModal,
  type FormulaTargetTab,
} from './mathSolver/FormulaSheetModal';
import { GraphTheoryTab } from './mathSolver/GraphTheoryTab';
import { MathSolverProvider } from './mathSolver/MathSolverContext';
import { MatricesTab } from './mathSolver/MatricesTab';
import { OptimizationTab } from './mathSolver/OptimizationTab';
import { StatisticsTab } from './mathSolver/StatisticsTab';
import { TrigonometryTab } from './mathSolver/TrigonometryTab';
import { Unit1DiscreteTab } from './mathSolver/Unit1DiscreteTab';
import { UniversalSolverTab } from './mathSolver/UniversalSolverTab';
import { VectorSpaceTab } from './mathSolver/VectorSpaceTab';

type MathTabId = FormulaTargetTab;

const MATH_TABS: Array<{
  id: MathTabId;
  label: string;
  icon: typeof Binary;
}> = [
  { id: 'universal', label: 'All-in-One Universal', icon: Sparkles },
  { id: 'unit1', label: 'Unit I · Logic & Discrete', icon: Binary },
  { id: 'unit2', label: 'Unit II · Linear Algebra', icon: Grid3X3 },
  { id: 'unit3', label: 'Unit III · Combinatorics', icon: Sigma },
  { id: 'unit4', label: 'Unit IV · Graph Theory', icon: GitBranch },
  { id: 'unit5', label: 'Unit V · Vector Space', icon: Move3D },
  { id: 'unit6', label: 'Unit VI · Optimization', icon: SlidersHorizontal },
  { id: 'algebra', label: 'Algebra', icon: FunctionSquare },
  { id: 'calculus', label: 'Calculus', icon: TrendingUp },
  { id: 'trigonometry', label: 'Trigonometry', icon: Compass },
  { id: 'statistics', label: 'Statistics', icon: BarChart3 },
];

interface MathSolverScreenProps {
  onBack: () => void;
  initialQuery?: string;
  initialTab?: string;
}

const VALID_MATH_TABS = new Set<MathTabId>(MATH_TABS.map((t) => t.id));

export function MathSolverScreen({
  onBack,
  initialQuery,
  initialTab,
}: MathSolverScreenProps) {
  const resolvedInitialTab: MathTabId =
    initialTab && VALID_MATH_TABS.has(initialTab as MathTabId)
      ? (initialTab as MathTabId)
      : 'universal';

  const [activeTab, setActiveTab] = useState<MathTabId>(
    initialQuery ? 'universal' : resolvedInitialTab
  );
  const [universalExpr, setUniversalExpr] = useState(
    initialQuery ?? 'x^2 - 5x + 6 = 0'
  );
  const [autoSolveSignal, setAutoSolveSignal] = useState(initialQuery ? 1 : 0);
  const [formulasOpen, setFormulasOpen] = useState(false);

  const handleSelectFormula = ({
    exampleQuery,
    targetTab,
  }: {
    exampleQuery: string;
    targetTab: FormulaTargetTab;
  }) => {
    if (targetTab === 'universal') {
      setUniversalExpr(exampleQuery);
      setAutoSolveSignal((n) => n + 1);
    }
    setActiveTab(targetTab);
  };

  const handleTryTextbookExample = (example: BcaWorkedExample) => {
    if (example.solverQuery) {
      setUniversalExpr(example.solverQuery);
      setAutoSolveSignal((n) => n + 1);
      setActiveTab('universal');
    } else {
      setActiveTab(example.targetTab);
    }
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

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
                FWU BCAM112 (Units I–VI) &amp; Universal Offline Engine
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setFormulasOpen(true)}
            className="min-h-[38px] px-3 rounded-xl bg-white dark:bg-[#17243A] border border-slate-200/80 dark:border-[#293950] text-[#0F2747] dark:text-[#73A8FF] text-xs font-bold inline-flex items-center gap-1.5 hover:bg-slate-50 dark:hover:bg-[#19365F] active:scale-95 transition-all whitespace-nowrap shrink-0"
          >
            <BookOpen size={14} />
            <span>All Formulas</span>
          </button>
        </div>
      </header>

      <div className="max-w-xl lg:max-w-4xl mx-auto px-4 pt-3 pb-10 space-y-4">
        {/* Scrollable Category Tabs */}
        <div
          role="tablist"
          aria-label="Math Solver Topics"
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
        <MathSolverProvider
          value={{ activeTab, tryTextbookExample: handleTryTextbookExample }}
        >
          <div role="tabpanel">
            {activeTab === 'universal' && (
              <UniversalSolverTab
                expression={universalExpr}
                onChangeExpression={setUniversalExpr}
                onOpenFormulas={() => setFormulasOpen(true)}
                onOpenUnitTab={(unitTab) => setActiveTab(unitTab)}
                autoSolveSignal={autoSolveSignal}
              />
            )}
            {activeTab === 'unit1' && <Unit1DiscreteTab />}
            {activeTab === 'unit2' && <MatricesTab />}
            {activeTab === 'unit3' && <CombinatoricsTab />}
            {activeTab === 'unit4' && <GraphTheoryTab />}
            {activeTab === 'unit5' && <VectorSpaceTab />}
            {activeTab === 'unit6' && <OptimizationTab />}
            {activeTab === 'algebra' && <AlgebraTab />}
            {activeTab === 'calculus' && <CalculusLppTab />}
            {activeTab === 'trigonometry' && <TrigonometryTab />}
            {activeTab === 'statistics' && <StatisticsTab />}
          </div>
        </MathSolverProvider>
      </div>

      <FormulaSheetModal
        open={formulasOpen}
        onClose={() => setFormulasOpen(false)}
        onSelectFormula={handleSelectFormula}
      />
    </div>
  );
}
