import { useState } from 'react';
import { LogicTab } from './LogicTab';
import { SetsRelationsTab } from './SetsRelationsTab';

type Unit1Section = 'logic' | 'sets_rel_fn';

export function Unit1DiscreteTab() {
  const [section, setSection] = useState<Unit1Section>('logic');

  return (
    <div className="space-y-3.5">
      <div className="inline-flex items-center gap-1 p-1 rounded-2xl bg-white dark:bg-[#17243A] border border-slate-200/80 dark:border-[#293950] shadow-xs">
        <button
          type="button"
          onClick={() => setSection('logic')}
          className={`min-h-[38px] px-3.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
            section === 'logic'
              ? 'bg-[#0F2747] dark:bg-[#19365F] text-white dark:text-[#F1F5F9]'
              : 'text-slate-600 dark:text-[#A7B4C7] hover:text-slate-900 dark:hover:text-[#F1F5F9]'
          }`}
        >
          Propositional, Boolean &amp; Predicate (∀ / ∃)
        </button>
        <button
          type="button"
          onClick={() => setSection('sets_rel_fn')}
          className={`min-h-[38px] px-3.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
            section === 'sets_rel_fn'
              ? 'bg-[#0F2747] dark:bg-[#19365F] text-white dark:text-[#F1F5F9]'
              : 'text-slate-600 dark:text-[#A7B4C7] hover:text-slate-900 dark:hover:text-[#F1F5F9]'
          }`}
        >
          Sets, Relations &amp; Functions
        </button>
      </div>

      {section === 'logic' ? <LogicTab /> : <SetsRelationsTab />}
    </div>
  );
}
