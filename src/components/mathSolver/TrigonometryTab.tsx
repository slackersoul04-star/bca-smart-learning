import { RotateCcw, Sparkles } from 'lucide-react';
import { useMemo, useState } from 'react';
import { formatMathNumber, type SolverOutcome } from '../../lib/mathSolver/types';
import { solveUniversalMath } from '../../utils/universalMathSolver';
import { StepSolutionCard } from './StepSolutionCard';

type TrigMode = 'evaluate' | 'equation' | 'right_triangle';

export function TrigonometryTab() {
  const [mode, setMode] = useState<TrigMode>('evaluate');

  // Evaluate mode
  const [angleUnit, setAngleUnit] = useState<'deg' | 'rad'>('deg');
  const [angleVal, setAngleVal] = useState('30');
  const [trigExpr, setTrigExpr] = useState('sin(30 deg)^2 + cos(30 deg)^2');

  // Equation mode
  const [eqExpr, setEqExpr] = useState('sin(x) = 1/2');

  // Right triangle mode (solve given a and b, or a and angle A)
  const [sideA, setSideA] = useState('3');
  const [sideB, setSideB] = useState('4');

  const angleMetricsOutcome = useMemo<SolverOutcome>(() => {
    const thetaNum = Number(angleVal);
    if (!Number.isFinite(thetaNum)) {
      return {
        ok: false,
        error: 'Enter a valid numeric angle.',
        steps: [],
        finalAnswer: '',
      };
    }
    const rad = angleUnit === 'deg' ? (thetaNum * Math.PI) / 180 : thetaNum;
    const deg = angleUnit === 'deg' ? thetaNum : (thetaNum * 180) / Math.PI;
    const s = Math.sin(rad);
    const c = Math.cos(rad);
    const tanDefined = Math.abs(c) > 1e-10;
    const t = tanDefined ? s / c : Infinity;

    return {
      ok: true,
      classification: `Trigonometric Ratios (${angleUnit === 'deg' ? 'Degrees' : 'Radians'})`,
      simplifiedForm: `${formatMathNumber(deg, false)}° = ${formatMathNumber(rad, false)} rad`,
      formula: 'sin²θ + cos²θ = 1,  tan θ = sin θ / cos θ',
      steps: [
        {
          title: 'Convert Angle Between Degrees & Radians',
          detail: 'θ_rad = θ_deg × (π / 180).',
          math: `${formatMathNumber(deg, false)}° = ${formatMathNumber(rad, false)} rad`,
        },
        {
          title: 'Compute Primary Trigonometric Ratios',
          detail: 'Evaluate sine, cosine, and tangent at θ.',
          math: `sin = ${formatMathNumber(s, false)}   |   cos = ${formatMathNumber(c, false)}   |   tan = ${tanDefined ? formatMathNumber(t, false) : 'Undefined'}`,
        },
        {
          title: 'Verify Pythagorean Identity',
          detail: 'Check sin²θ + cos²θ = 1.',
          math: `(${formatMathNumber(s, false)})² + (${formatMathNumber(c, false)})² = ${formatMathNumber(s * s + c * c, false)}`,
        },
      ],
      finalAnswer: `sin = ${formatMathNumber(s, false)} · cos = ${formatMathNumber(c, false)} · tan = ${tanDefined ? formatMathNumber(t, false) : 'Undefined'}`,
    };
  }, [angleVal, angleUnit]);

  const evalExprOutcome = useMemo(
    () => solveUniversalMath(trigExpr),
    [trigExpr]
  );

  const eqOutcome = useMemo(() => solveUniversalMath(eqExpr), [eqExpr]);

  const triangleOutcome = useMemo<SolverOutcome>(() => {
    const a = Number(sideA);
    const b = Number(sideB);
    if (!Number.isFinite(a) || !Number.isFinite(b) || a <= 0 || b <= 0) {
      return {
        ok: false,
        error: 'Enter positive lengths for legs a and b.',
        steps: [],
        finalAnswer: '',
      };
    }
    const c = Math.hypot(a, b);
    const alphaDeg = (Math.atan2(a, b) * 180) / Math.PI;
    const betaDeg = 90 - alphaDeg;
    const area = 0.5 * a * b;
    const perimeter = a + b + c;

    return {
      ok: true,
      classification: 'Right Triangle Solver',
      simplifiedForm: `a=${formatMathNumber(a, false)}, b=${formatMathNumber(b, false)}, c=${formatMathNumber(c, false)}`,
      formula: 'c = √(a² + b²),  tan A = a / b,  A + B = 90°',
      steps: [
        {
          title: 'Compute Hypotenuse c via Pythagoras Theorem',
          detail: 'c = √(a² + b²).',
          math: `c = √(${formatMathNumber(a, false)}² + ${formatMathNumber(b, false)}²) = √${formatMathNumber(a * a + b * b, false)} = ${formatMathNumber(c, false)}`,
        },
        {
          title: 'Compute Acute Angles A and B',
          detail: 'A = arctan(a / b) and B = 90° − A.',
          math: `A = ${formatMathNumber(alphaDeg, false)}°   |   B = ${formatMathNumber(betaDeg, false)}°   |   C = 90°`,
        },
        {
          title: 'Area & Perimeter',
          detail: 'Area = ½·a·b, Perimeter = a + b + c.',
          math: `Area = ${formatMathNumber(area, false)}   |   Perimeter = ${formatMathNumber(perimeter, false)}`,
        },
      ],
      finalAnswer: `c = ${formatMathNumber(c, false)} · A = ${formatMathNumber(alphaDeg, false)}° · B = ${formatMathNumber(betaDeg, false)}°`,
    };
  }, [sideA, sideB]);

  const handleLoadExample = () => {
    if (mode === 'evaluate') {
      setAngleUnit('deg');
      setAngleVal('45');
      setTrigExpr('sin(pi/4) * cos(pi/4)');
    } else if (mode === 'equation') {
      setEqExpr((prev) =>
        prev.includes('sin') ? '2*cos(x) - 1 = 0' : 'sin(x) = 1/2'
      );
    } else {
      setSideA('5');
      setSideB('12');
    }
  };

  return (
    <div className="lg:grid lg:grid-cols-12 lg:gap-5 lg:items-start space-y-4 lg:space-y-0">
      <div className="lg:col-span-5 bg-white dark:bg-[#17243A] rounded-2xl p-4 border border-slate-200/80 dark:border-[#293950] shadow-xs space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-[#F1F5F9]">
              Trigonometry &amp; Triangles
            </h2>
            <p className="text-xs text-slate-500 dark:text-[#A7B4C7]">
              Trig ratios, identities, equations &amp; right-triangle solver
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

        <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[#F6F8FC] dark:bg-[#111C2E] border border-slate-200/70 dark:border-[#293950]">
          {[
            { id: 'evaluate', label: 'Ratios & Eval' },
            { id: 'equation', label: 'Trig Eqns' },
            { id: 'right_triangle', label: 'Triangle' },
          ].map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setMode(m.id as TrigMode)}
              className={`min-h-[36px] rounded-lg text-xs font-bold transition-all whitespace-nowrap ${
                mode === m.id
                  ? 'bg-white dark:bg-[#19365F] text-[#0F2747] dark:text-[#F1F5F9] shadow-xs'
                  : 'text-slate-600 dark:text-[#A7B4C7]'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>

        {mode === 'evaluate' && (
          <div className="space-y-3">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="trig-angle-input"
                  className="text-xs font-semibold text-slate-700 dark:text-[#F1F5F9]"
                >
                  Angle θ Ratios
                </label>
                <div className="inline-flex items-center rounded-lg bg-[#F6F8FC] dark:bg-[#111C2E] border border-slate-200 dark:border-[#293950] p-0.5">
                  {(['deg', 'rad'] as const).map((u) => (
                    <button
                      key={u}
                      type="button"
                      onClick={() => setAngleUnit(u)}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-mono-code font-bold ${
                        angleUnit === u
                          ? 'bg-[#0F2747] dark:bg-[#19365F] text-white dark:text-[#73A8FF]'
                          : 'text-slate-500 dark:text-[#A7B4C7]'
                      }`}
                    >
                      {u.toUpperCase()}
                    </button>
                  ))}
                </div>
              </div>
              <input
                id="trig-angle-input"
                type="number"
                step="any"
                value={angleVal}
                onChange={(e) => setAngleVal(e.target.value)}
                className="w-full min-h-[42px] px-3 rounded-xl bg-[#F6F8FC] dark:bg-[#111C2E] border border-slate-200 dark:border-[#293950] font-mono-code text-sm text-slate-900 dark:text-[#F1F5F9] tabular-nums"
              />
            </div>

            <div className="space-y-1.5 pt-2 border-t border-slate-100 dark:border-[#293950]">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="trig-expr-input"
                  className="text-xs font-semibold text-slate-700 dark:text-[#F1F5F9]"
                >
                  Or Evaluate Custom Trig Expression
                </label>
                <button
                  type="button"
                  onClick={() => setTrigExpr('')}
                  className="text-[11px] font-semibold text-slate-500 dark:text-[#A7B4C7] hover:text-rose-600 inline-flex items-center gap-1"
                >
                  <RotateCcw size={11} />
                  <span>Clear</span>
                </button>
              </div>
              <input
                id="trig-expr-input"
                type="text"
                value={trigExpr}
                onChange={(e) => setTrigExpr(e.target.value)}
                placeholder="e.g. sin(pi/6) + cos(pi/3)"
                className="w-full min-h-[42px] px-3 rounded-xl bg-[#F6F8FC] dark:bg-[#111C2E] border border-slate-200 dark:border-[#293950] font-mono-code text-sm text-slate-900 dark:text-[#F1F5F9]"
              />
            </div>
          </div>
        )}

        {mode === 'equation' && (
          <div className="space-y-2">
            <label
              htmlFor="trig-eq-input"
              className="text-xs font-semibold text-slate-700 dark:text-[#F1F5F9]"
            >
              Trigonometric Equation
            </label>
            <input
              id="trig-eq-input"
              type="text"
              value={eqExpr}
              onChange={(e) => setEqExpr(e.target.value)}
              placeholder="e.g. sin(x) = 1/2"
              className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#F6F8FC] dark:bg-[#111C2E] border border-slate-200 dark:border-[#293950] font-mono-code text-sm text-slate-900 dark:text-[#F1F5F9]"
            />
            <div className="flex flex-wrap gap-1.5">
              {['sin(x) = 1/2', 'cos(x) = sqrt(3)/2', 'tan(x) = 1'].map((ex) => (
                <button
                  key={ex}
                  type="button"
                  onClick={() => setEqExpr(ex)}
                  className="min-h-[32px] px-2.5 rounded-lg bg-slate-50 dark:bg-[#111C2E] border border-slate-200/70 dark:border-[#293950] font-mono-code text-[11px] font-medium text-slate-700 dark:text-[#A7B4C7]"
                >
                  {ex}
                </button>
              ))}
            </div>
          </div>
        )}

        {mode === 'right_triangle' && (
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label
                htmlFor="tri-side-a"
                className="text-xs font-semibold text-slate-700 dark:text-[#F1F5F9]"
              >
                Leg a (Opposite)
              </label>
              <input
                id="tri-side-a"
                type="number"
                step="any"
                value={sideA}
                onChange={(e) => setSideA(e.target.value)}
                className="w-full min-h-[42px] px-3 rounded-xl bg-[#F6F8FC] dark:bg-[#111C2E] border border-slate-200 dark:border-[#293950] font-mono-code text-sm text-slate-900 dark:text-[#F1F5F9] tabular-nums"
              />
            </div>
            <div className="space-y-1">
              <label
                htmlFor="tri-side-b"
                className="text-xs font-semibold text-slate-700 dark:text-[#F1F5F9]"
              >
                Leg b (Adjacent)
              </label>
              <input
                id="tri-side-b"
                type="number"
                step="any"
                value={sideB}
                onChange={(e) => setSideB(e.target.value)}
                className="w-full min-h-[42px] px-3 rounded-xl bg-[#F6F8FC] dark:bg-[#111C2E] border border-slate-200 dark:border-[#293950] font-mono-code text-sm text-slate-900 dark:text-[#F1F5F9] tabular-nums"
              />
            </div>
          </div>
        )}
      </div>

      <div className="lg:col-span-7 space-y-4">
        {mode === 'evaluate' && (
          <>
            <StepSolutionCard outcome={angleMetricsOutcome} />
            {trigExpr.trim() && <StepSolutionCard outcome={evalExprOutcome} />}
          </>
        )}
        {mode === 'equation' && <StepSolutionCard outcome={eqOutcome} />}
        {mode === 'right_triangle' && <StepSolutionCard outcome={triangleOutcome} />}
      </div>
    </div>
  );
}
