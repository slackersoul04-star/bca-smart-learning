export interface SolverStep {
  title: string;
  detail: string;
  math?: string;
}

export interface SolverOutcome {
  ok: boolean;
  error?: string;
  formula?: string;
  classification?: string;
  simplifiedForm?: string;
  given?: string[];
  theorem?: string;
  conclusion?: string;
  examTip?: string;
  bookTopicId?: string;
  steps: SolverStep[];
  finalAnswer: string;
}

export function gcdInt(a: number, b: number): number {
  let x = Math.abs(Math.round(a));
  let y = Math.abs(Math.round(b));
  while (y !== 0) {
    const t = x % y;
    x = y;
    y = t;
  }
  return x || 1;
}

export function formatMathNumber(value: number, preferFraction = true): string {
  if (!Number.isFinite(value)) return String(value);
  const cleaned = Math.abs(value) < 1e-10 ? 0 : value;
  const nearestInt = Math.round(cleaned);
  if (Math.abs(cleaned - nearestInt) < 1e-9) {
    return String(nearestInt);
  }

  if (preferFraction) {
    // Check rational approximation with small denominator <= 100
    for (let den = 2; den <= 100; den++) {
      const num = Math.round(cleaned * den);
      if (Math.abs(cleaned - num / den) < 1e-9) {
        const divisor = gcdInt(num, den);
        const n = num / divisor;
        const d = den / divisor;
        if (d === 1) return String(n);
        return `${n}/${d}`;
      }
    }
  }

  return String(Number(cleaned.toFixed(4)));
}
