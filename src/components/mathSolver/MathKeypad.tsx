import { Delete, RotateCcw } from 'lucide-react';
import { useState } from 'react';

export type KeypadTabId =
  | 'basic'
  | 'algebra_trig'
  | 'calculus'
  | 'matrix'
  | 'logic_sets';

interface KeyDef {
  label: string;
  insert: string;
  cursorBack?: number;
  title?: string;
}

const KEYPAD_TABS: Array<{ id: KeypadTabId; label: string; keys: KeyDef[] }> = [
  {
    id: 'basic',
    label: 'Basic',
    keys: [
      { label: '7', insert: '7' },
      { label: '8', insert: '8' },
      { label: '9', insert: '9' },
      { label: '÷', insert: '/' },
      { label: '(', insert: '(' },
      { label: '4', insert: '4' },
      { label: '5', insert: '5' },
      { label: '6', insert: '6' },
      { label: '×', insert: '*' },
      { label: ')', insert: ')' },
      { label: '1', insert: '1' },
      { label: '2', insert: '2' },
      { label: '3', insert: '3' },
      { label: '−', insert: '-' },
      { label: '^', insert: '^' },
      { label: '0', insert: '0' },
      { label: '.', insert: '.' },
      { label: '=', insert: ' = ' },
      { label: '+', insert: '+' },
      { label: '√', insert: '√()', cursorBack: 1, title: 'Square root' },
    ],
  },
  {
    id: 'algebra_trig',
    label: 'Algebra/Trig',
    keys: [
      { label: 'x', insert: 'x' },
      { label: 'y', insert: 'y' },
      { label: 'z', insert: 'z' },
      { label: 'π', insert: 'π' },
      { label: 'θ', insert: 'θ' },
      { label: 'x²', insert: '^2' },
      { label: 'i', insert: 'i', title: 'Imaginary unit' },
      { label: 'e', insert: 'e' },
      { label: 'ln(', insert: 'ln()', cursorBack: 1 },
      { label: 'log₁₀(', insert: 'log10()', cursorBack: 1 },
      { label: 'sin(', insert: 'sin()', cursorBack: 1 },
      { label: 'cos(', insert: 'cos()', cursorBack: 1 },
      { label: 'tan(', insert: 'tan()', cursorBack: 1 },
      { label: 'factor(', insert: 'factor()', cursorBack: 1 },
      { label: 'expand(', insert: 'expand()', cursorBack: 1 },
      { label: 'partfrac(', insert: 'partfrac(, x)', cursorBack: 4 },
      { label: 'simplify(', insert: 'simplify()', cursorBack: 1 },
      { label: ',', insert: ', ' },
      { label: 'asin(', insert: 'asin()', cursorBack: 1 },
      { label: '|x|', insert: 'abs()', cursorBack: 1 },
    ],
  },
  {
    id: 'calculus',
    label: 'Calculus',
    keys: [
      { label: 'd/dx', insert: 'd/dx()', cursorBack: 1, title: 'Derivative w.r.t. x' },
      { label: 'diff(', insert: 'diff(, x)', cursorBack: 4, title: 'Derivative' },
      { label: '∫', insert: 'int(, x)', cursorBack: 4, title: 'Indefinite Integral' },
      { label: '∫ₐᵇ', insert: 'int(, x, 0, 1)', cursorBack: 10, title: 'Definite Integral' },
      { label: 'lim', insert: 'limit(, x, 0)', cursorBack: 7, title: 'Limit as x -> a' },
      { label: '∞', insert: '∞' },
      { label: 'exp(', insert: 'exp()', cursorBack: 1 },
      { label: 'ln(', insert: 'ln()', cursorBack: 1 },
      { label: 'sin(', insert: 'sin()', cursorBack: 1 },
      { label: 'cos(', insert: 'cos()', cursorBack: 1 },
      { label: 'sec(', insert: 'sec()', cursorBack: 1 },
      { label: '√', insert: '√()', cursorBack: 1 },
      { label: 'x²', insert: 'x^2' },
      { label: 'x³', insert: 'x^3' },
      { label: 'π', insert: 'π' },
    ],
  },
  {
    id: 'matrix',
    label: 'Matrix',
    keys: [
      { label: '2×2 [[ ]]', insert: '[[1, 2], [3, 4]]' },
      { label: '3×3 [[ ]]', insert: '[[1, 0, 0], [0, 1, 0], [0, 0, 1]]' },
      { label: 'det(', insert: 'det([[2, 1], [1, 3]])' },
      { label: 'inv(', insert: 'inv([[2, 1], [1, 3]])' },
      { label: 'T(', insert: 'transpose([[1, 2], [3, 4]])' },
      { label: 'cramer(', insert: 'cramer([[2, 1], [1, -1]], [5, 1])' },
      { label: 'rank(', insert: 'rank([[1, 2], [2, 4]])' },
      { label: 'eigen(', insert: 'eigen([[4, 1], [2, 3]])' },
      { label: 'dot(', insert: 'dot([1, 2, 3], [4, 5, 6])' },
      { label: 'cross(', insert: 'cross([1, 0, 0], [0, 1, 0])' },
      { label: '[', insert: '[' },
      { label: ']', insert: ']' },
      { label: ',', insert: ', ' },
      { label: '×', insert: ' * ' },
      { label: '+', insert: ' + ' },
    ],
  },
  {
    id: 'logic_sets',
    label: 'Logic/Sets',
    keys: [
      { label: '→', insert: ' -> ' },
      { label: '↔', insert: ' <-> ' },
      { label: '¬', insert: '~' },
      { label: '∧', insert: ' AND ' },
      { label: '∨', insert: ' OR ' },
      { label: '⊕', insert: ' XOR ' },
      { label: 'P', insert: 'P' },
      { label: 'Q', insert: 'Q' },
      { label: 'R', insert: 'R' },
      { label: "'", insert: "'" },
      { label: '∪', insert: ' ∪ ' },
      { label: '∩', insert: ' ∩ ' },
      { label: 'Δ', insert: ' Δ ' },
      { label: '{ , }', insert: '{1, 2, 3}' },
      { label: 'nCr', insert: '6C2' },
      { label: 'nPr', insert: '6P2' },
      { label: 'n!', insert: '5!' },
      { label: 'mean(', insert: 'mean(10, 20, 30)' },
      { label: 'std(', insert: 'std(10, 20, 30)' },
      { label: 'median(', insert: 'median(10, 20, 30)' },
    ],
  },
];

interface MathKeypadProps {
  onInsert: (text: string, cursorBack?: number) => void;
  onBackspace: () => void;
  onClear: () => void;
}

export function MathKeypad({
  onInsert,
  onBackspace,
  onClear,
}: MathKeypadProps) {
  const [activeTab, setActiveTab] = useState<KeypadTabId>('basic');
  const currentTab = KEYPAD_TABS.find((t) => t.id === activeTab) ?? KEYPAD_TABS[0];

  return (
    <div className="rounded-xl p-2.5 bg-[#F6F8FC] dark:bg-[#111C2E] border border-slate-200/80 dark:border-[#293950] space-y-2.5">
      {/* Keypad Category Switcher + Utility Keys */}
      <div className="flex items-center justify-between gap-2">
        <div
          role="tablist"
          aria-label="Math Keypad Categories"
          className="flex items-center gap-1 overflow-x-auto no-scrollbar"
        >
          {KEYPAD_TABS.map((tab) => {
            const active = tab.id === activeTab;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id)}
                className={`min-h-[34px] px-2.5 rounded-lg text-[11px] font-bold transition-all whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-[#0F2747] dark:bg-[#19365F] text-white dark:text-[#73A8FF]'
                    : 'bg-white dark:bg-[#17243A] text-slate-600 dark:text-[#A7B4C7] border border-slate-200/70 dark:border-[#293950]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={onBackspace}
            aria-label="Backspace"
            className="min-h-[34px] min-w-[36px] px-2 rounded-lg bg-white dark:bg-[#17243A] border border-slate-200 dark:border-[#293950] text-slate-700 dark:text-[#A7B4C7] hover:text-slate-900 dark:hover:text-[#F1F5F9] flex items-center justify-center active:scale-95 transition-all"
          >
            <Delete size={14} />
          </button>
          <button
            type="button"
            onClick={onClear}
            aria-label="Clear expression"
            className="min-h-[34px] min-w-[36px] px-2 rounded-lg bg-white dark:bg-[#17243A] border border-slate-200 dark:border-[#293950] text-slate-700 dark:text-[#A7B4C7] hover:text-rose-600 flex items-center justify-center active:scale-95 transition-all"
          >
            <RotateCcw size={13} />
          </button>
        </div>
      </div>

      {/* Tactile Key Grid */}
      <div className="grid grid-cols-5 gap-1.5">
        {currentTab.keys.map((key) => (
          <button
            key={key.label}
            type="button"
            title={key.title ?? key.label}
            onClick={() => onInsert(key.insert, key.cursorBack)}
            className="min-h-[44px] px-1.5 rounded-lg bg-white dark:bg-[#17243A] border border-slate-200/80 dark:border-[#293950] font-mono-code text-xs font-semibold text-[#0F2747] dark:text-[#73A8FF] hover:bg-blue-50/70 dark:hover:bg-[#19365F] active:scale-95 transition-all truncate"
          >
            {key.label}
          </button>
        ))}
      </div>
    </div>
  );
}
