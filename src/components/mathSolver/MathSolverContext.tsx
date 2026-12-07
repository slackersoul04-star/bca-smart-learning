import { createContext, useContext } from 'react';
import type { BcaWorkedExample } from '../../data/bcaMathBook';

interface MathSolverContextValue {
  activeTab: string;
  tryTextbookExample: (example: BcaWorkedExample) => void;
}

const MathSolverContext = createContext<MathSolverContextValue>({
  activeTab: 'universal',
  tryTextbookExample: () => {},
});

export const MathSolverProvider = MathSolverContext.Provider;

export function useMathSolverContext(): MathSolverContextValue {
  return useContext(MathSolverContext);
}
