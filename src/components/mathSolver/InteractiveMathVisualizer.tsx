import * as math from 'mathjs';
import {
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  RotateCcw,
  SlidersHorizontal,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { formatMathNumber } from '../../lib/mathSolver/types';
import type { InteractiveVisualModel } from '../../utils/universalMathReader';

interface InteractiveMathVisualizerProps {
  model: InteractiveVisualModel;
}

export function InteractiveMathVisualizer({ model }: InteractiveMathVisualizerProps) {
  if (model.kind === 'function') return <FunctionPlotterView model={model} />;
  if (model.kind === 'vector2d') return <Vector2DPlotterView model={model} />;
  if (model.kind === 'graph') return <GraphTopologyView model={model} />;
  if (model.kind === 'logic_gates') return <LogicGateSimulatorView model={model} />;
  if (model.kind === 'lpp') return <LppFeasiblePlotterView model={model} />;
  return <GradientDescentPlotterView model={model} />;
}

// ============================================================================
// 1. INTERACTIVE FUNCTION PLOTTER (Quadratic Sliders / General Shift & Scale)
// ============================================================================
function FunctionPlotterView({
  model,
}: {
  model: Extract<InteractiveVisualModel, { kind: 'function' }>;
}) {
  const [a, setA] = useState(model.aCoeff ?? 1);
  const [b, setB] = useState(model.bCoeff ?? 0);
  const [c, setC] = useState(model.cCoeff ?? 0);
  const [scaleK, setScaleK] = useState(1);
  const [shiftY, setShiftY] = useState(0);

  useEffect(() => {
    setA(model.aCoeff ?? 1);
    setB(model.bCoeff ?? 0);
    setC(model.cCoeff ?? 0);
    setScaleK(1);
    setShiftY(0);
  }, [model]);

  const W = 440;
  const H = 250;
  const xMin = -6;
  const xMax = 6;

  const evalFn = useMemo(() => {
    if (model.isQuadratic) {
      return (x: number) => a * x * x + b * x + c;
    }
    try {
      const compiled = math.compile(model.expr);
      return (x: number) => {
        const y = Number(compiled.evaluate({ [model.varName]: x }));
        return Number.isFinite(y) ? scaleK * y + shiftY : NaN;
      };
    } catch {
      return (x: number) => x;
    }
  }, [model, a, b, c, scaleK, shiftY]);

  const samples = useMemo(() => {
    const pts: Array<{ x: number; y: number }> = [];
    for (let i = 0; i <= 120; i++) {
      const x = xMin + (i / 120) * (xMax - xMin);
      const y = evalFn(x);
      if (Number.isFinite(y) && Math.abs(y) < 50) {
        pts.push({ x, y });
      }
    }
    return pts;
  }, [evalFn]);

  const yVals = samples.map((p) => p.y);
  const rawMin = yVals.length ? Math.min(-2, ...yVals) : -5;
  const rawMax = yVals.length ? Math.max(2, ...yVals) : 5;
  const ySpan = Math.max(4, rawMax - rawMin);
  const yMin = rawMin - ySpan * 0.1;
  const yMax = rawMax + ySpan * 0.1;

  const toPxX = (x: number) => ((x - xMin) / (xMax - xMin)) * (W - 48) + 28;
  const toPxY = (y: number) => H - 24 - ((y - yMin) / (yMax - yMin)) * (H - 44);

  const pathD = samples
    .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${toPxX(p.x).toFixed(1)} ${toPxY(p.y).toFixed(1)}`)
    .join(' ');

  const liveRoots = useMemo(() => {
    if (model.isQuadratic && Math.abs(a) > 1e-8) {
      const disc = b * b - 4 * a * c;
      if (disc < 0) return [];
      const s = Math.sqrt(disc);
      return [(-b + s) / (2 * a), (-b - s) / (2 * a)].filter((r) => r >= xMin && r <= xMax);
    }
    return (model.roots ?? []).filter((r) => r >= xMin && r <= xMax);
  }, [model, a, b, c]);

  const vertex =
    model.isQuadratic && Math.abs(a) > 1e-8
      ? { x: -b / (2 * a), y: evalFn(-b / (2 * a)) }
      : null;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-bold text-[#0F2747] dark:text-[#73A8FF] flex items-center gap-1.5">
          <SlidersHorizontal size={14} />
          <span>{model.title}</span>
        </p>
        <span className="font-mono-code text-[11px] font-semibold text-slate-600 dark:text-[#A7B4C7] tabular-nums">
          {model.isQuadratic
            ? `f(x) = ${formatMathNumber(a, true)}x² + ${formatMathNumber(b, true)}x + ${formatMathNumber(c, true)}`
            : `f(${model.varName}) = ${scaleK !== 1 ? `${scaleK}·(` : ''}${model.expr}${scaleK !== 1 ? ')' : ''}${shiftY !== 0 ? ` ${shiftY > 0 ? '+' : '−'} ${Math.abs(shiftY)}` : ''}`}
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 items-stretch">
        <div className="lg:col-span-2 rounded-xl border border-slate-200 dark:border-[#293950] bg-white dark:bg-[#0B1220] p-2">
          <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-56 block" role="img" aria-label={model.title}>
            {/* Grid */}
            {[-4, -2, 0, 2, 4].map((gx) => (
              <line
                key={`gx-${gx}`}
                x1={toPxX(gx)}
                y1={16}
                x2={toPxX(gx)}
                y2={H - 22}
                stroke={gx === 0 ? '#64748B' : 'rgba(148,163,184,0.28)'}
                strokeWidth={gx === 0 ? 1.5 : 1}
              />
            ))}
            {yMin <= 0 && yMax >= 0 && (
              <line
                x1={24}
                y1={toPxY(0)}
                x2={W - 16}
                y2={toPxY(0)}
                stroke="#64748B"
                strokeWidth={1.5}
              />
            )}
            {/* Curve */}
            {pathD && (
              <path
                d={pathD}
                fill="none"
                stroke="#2563EB"
                strokeWidth={2.5}
                strokeLinecap="round"
              />
            )}
            {/* Roots */}
            {liveRoots.map((r, i) => (
              <g key={`r-${i}`}>
                <circle cx={toPxX(r)} cy={toPxY(0)} r={4.5} fill="#059669" stroke="#FFFFFF" strokeWidth={1.5} />
                <text
                  x={toPxX(r)}
                  y={toPxY(0) - 9}
                  textAnchor="middle"
                  className="text-[10px] font-bold fill-emerald-600 dark:fill-emerald-400"
                >
                  x={formatMathNumber(r, true)}
                </text>
              </g>
            ))}
            {/* Vertex */}
            {vertex && vertex.x >= xMin && vertex.x <= xMax && (
              <g>
                <circle cx={toPxX(vertex.x)} cy={toPxY(vertex.y)} r={4.5} fill="#D97706" stroke="#FFFFFF" strokeWidth={1.5} />
                <text
                  x={toPxX(vertex.x)}
                  y={toPxY(vertex.y) + 14}
                  textAnchor="middle"
                  className="text-[10px] font-bold fill-amber-600 dark:fill-amber-400"
                >
                  ({formatMathNumber(vertex.x, true)}, {formatMathNumber(vertex.y, true)})
                </text>
              </g>
            )}
          </svg>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-[#293950] bg-[#F6F8FC] dark:bg-[#111C2E] p-3 space-y-3">
          {model.isQuadratic ? (
            <>
              <SliderControl label="Coefficient a" value={a} min={-4} max={4} step={0.5} onChange={setA} />
              <SliderControl label="Coefficient b" value={b} min={-10} max={10} step={0.5} onChange={setB} />
              <SliderControl label="Constant c" value={c} min={-10} max={10} step={0.5} onChange={setC} />
            </>
          ) : (
            <>
              <SliderControl label="Vertical Scale k" value={scaleK} min={-3} max={3} step={0.25} onChange={setScaleK} />
              <SliderControl label="Vertical Shift d" value={shiftY} min={-6} max={6} step={0.5} onChange={setShiftY} />
            </>
          )}
          <div className="pt-1 border-t border-slate-200 dark:border-[#293950] text-[11px] font-mono-code tabular-nums text-slate-700 dark:text-[#E2E8F0]">
            {model.isQuadratic
              ? liveRoots.length > 0
                ? `Roots: ${liveRoots.map((r) => formatMathNumber(r, true)).join(', ')}`
                : 'No real x-intercepts (Complex roots)'
              : 'Drag sliders to inspect transformations live'}
          </div>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// 2. INTERACTIVE 2D VECTOR PLANE
// ============================================================================
function Vector2DPlotterView({
  model,
}: {
  model: Extract<InteractiveVisualModel, { kind: 'vector2d' }>;
}) {
  const [ax, setAx] = useState(model.ax);
  const [ay, setAy] = useState(model.ay);
  const [bx, setBx] = useState(model.bx);
  const [by, setBy] = useState(model.by);

  useEffect(() => {
    setAx(model.ax);
    setAy(model.ay);
    setBx(model.bx);
    setBy(model.by);
  }, [model]);

  const W = 400;
  const H = 250;
  const maxAbs = Math.max(5, Math.abs(ax) + 1, Math.abs(ay) + 1, Math.abs(bx) + 1, Math.abs(by) + 1);
  const cx = W / 2;
  const cy = H / 2;
  const scale = Math.min((W - 60) / (2 * maxAbs), (H - 40) / (2 * maxAbs));
  const px = (x: number) => cx + x * scale;
  const py = (y: number) => cy - y * scale;

  const dot = ax * bx + ay * by;
  const magA = Math.hypot(ax, ay);
  const magB = Math.hypot(bx, by);
  const angleDeg =
    magA > 1e-8 && magB > 1e-8
      ? (Math.acos(Math.max(-1, Math.min(1, dot / (magA * magB)))) * 180) / Math.PI
      : 0;
  const projScale = magB > 1e-8 ? dot / (magB * magB) : 0;
  const projX = projScale * bx;
  const projY = projScale * by;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-bold text-[#0F2747] dark:text-[#73A8FF] flex items-center gap-1.5">
          <SlidersHorizontal size={14} />
          <span>{model.title}</span>
        </p>
        <span className="font-mono-code text-[11px] font-semibold text-slate-600 dark:text-[#A7B4C7] tabular-nums">
          a·b = {formatMathNumber(dot, true)} · θ = {formatMathNumber(angleDeg, false)}°
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 items-stretch">
        <div className="lg:col-span-2 rounded-xl border border-slate-200 dark:border-[#293950] bg-white dark:bg-[#0B1220] p-2">
          <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-56 block" role="img" aria-label={model.title}>
            <line x1={16} y1={cy} x2={W - 16} y2={cy} stroke="rgba(100,116,139,0.5)" strokeWidth={1.2} />
            <line x1={cx} y1={14} x2={cx} y2={H - 14} stroke="rgba(100,116,139,0.5)" strokeWidth={1.2} />
            {/* Projection dashed segment */}
            <line x1={px(ax)} y1={py(ay)} x2={px(projX)} y2={py(projY)} stroke="#94A3B8" strokeDasharray="4 3" strokeWidth={1.2} />
            <line x1={cx} y1={cy} x2={px(projX)} y2={py(projY)} stroke="#D97706" strokeWidth={2} />
            {/* Vector a */}
            <line x1={cx} y1={cy} x2={px(ax)} y2={py(ay)} stroke="#2563EB" strokeWidth={2.5} />
            <circle cx={px(ax)} cy={py(ay)} r={4.5} fill="#2563EB" />
            <text x={px(ax) + 6} y={py(ay) - 6} className="text-[11px] font-bold fill-blue-600 dark:fill-blue-400">
              a({ax},{ay})
            </text>
            {/* Vector b */}
            <line x1={cx} y1={cy} x2={px(bx)} y2={py(by)} stroke="#059669" strokeWidth={2.5} />
            <circle cx={px(bx)} cy={py(by)} r={4.5} fill="#059669" />
            <text x={px(bx) + 6} y={py(by) + 12} className="text-[11px] font-bold fill-emerald-600 dark:fill-emerald-400">
              b({bx},{by})
            </text>
          </svg>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-[#293950] bg-[#F6F8FC] dark:bg-[#111C2E] p-3 space-y-2.5">
          <SliderControl label="aₓ" value={ax} min={-6} max={6} step={1} onChange={setAx} />
          <SliderControl label="aᵧ" value={ay} min={-6} max={6} step={1} onChange={setAy} />
          <SliderControl label="bₓ" value={bx} min={-6} max={6} step={1} onChange={setBx} />
          <SliderControl label="bᵧ" value={by} min={-6} max={6} step={1} onChange={setBy} />
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// 3. INTERACTIVE GRAPH TOPOLOGY & BFS/DFS STEP PLAYER
// ============================================================================
function GraphTopologyView({
  model,
}: {
  model: Extract<InteractiveVisualModel, { kind: 'graph' }>;
}) {
  const order = model.traversalOrder ?? [];
  const [stepIdx, setStepIdx] = useState(order.length > 0 ? order.length - 1 : 0);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    setStepIdx(order.length > 0 ? order.length - 1 : 0);
    setPlaying(false);
  }, [model, order.length]);

  useEffect(() => {
    if (!playing || order.length === 0) return;
    const timer = window.setInterval(() => {
      setStepIdx((prev) => {
        if (prev + 1 >= order.length) {
          setPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, 800);
    return () => window.clearInterval(timer);
  }, [playing, order.length]);

  const W = 420;
  const H = 240;
  const cx = W / 2;
  const cy = H / 2;
  const radius = 84;

  const positions = useMemo(() => {
    const map = new Map<string, { x: number; y: number }>();
    const n = model.vertices.length;
    model.vertices.forEach((v, i) => {
      const ang = -Math.PI / 2 + (2 * Math.PI * i) / Math.max(n, 1);
      map.set(v, {
        x: cx + radius * Math.cos(ang),
        y: cy + radius * Math.sin(ang),
      });
    });
    return map;
  }, [model.vertices]);

  const visitedSet = new Set(order.slice(0, stepIdx + 1));
  const currentVertex = order[stepIdx];

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-bold text-[#0F2747] dark:text-[#73A8FF]">
          {model.title}
        </p>
        {order.length > 0 && (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                setPlaying(false);
                setStepIdx((s) => Math.max(0, s - 1));
              }}
              className="min-h-[32px] px-2 rounded-lg bg-[#F6F8FC] dark:bg-[#111C2E] border border-slate-200 dark:border-[#293950] text-xs font-bold"
              aria-label="Previous traversal step"
            >
              <ChevronLeft size={14} />
            </button>
            <button
              type="button"
              onClick={() => {
                if (stepIdx >= order.length - 1) setStepIdx(0);
                setPlaying((p) => !p);
              }}
              className="min-h-[32px] px-2.5 rounded-lg bg-[#0F2747] dark:bg-[#19365F] text-white text-[11px] font-bold inline-flex items-center gap-1"
            >
              {playing ? <Pause size={12} /> : <Play size={12} />}
              <span>{playing ? 'Pause' : 'Play'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setPlaying(false);
                setStepIdx((s) => Math.min(order.length - 1, s + 1));
              }}
              className="min-h-[32px] px-2 rounded-lg bg-[#F6F8FC] dark:bg-[#111C2E] border border-slate-200 dark:border-[#293950] text-xs font-bold"
              aria-label="Next traversal step"
            >
              <ChevronRight size={14} />
            </button>
          </div>
        )}
      </div>

      <div className="rounded-xl border border-slate-200 dark:border-[#293950] bg-white dark:bg-[#0B1220] p-2">
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-56 block" role="img" aria-label={model.title}>
          <defs>
            <marker id="graph-arrow" markerWidth="8" markerHeight="8" refX="20" refY="3" orient="auto">
              <path d="M0,0 L0,6 L7,3 z" fill="#64748B" />
            </marker>
          </defs>
          {model.edges.map((e, i) => {
            const p1 = positions.get(e.u);
            const p2 = positions.get(e.v);
            if (!p1 || !p2) return null;
            const bothVisited = visitedSet.has(e.u) && visitedSet.has(e.v);
            return (
              <g key={`e-${i}`}>
                <line
                  x1={p1.x}
                  y1={p1.y}
                  x2={p2.x}
                  y2={p2.y}
                  stroke={bothVisited ? '#059669' : '#94A3B8'}
                  strokeWidth={bothVisited ? 2.4 : 1.5}
                  markerEnd={model.directed ? 'url(#graph-arrow)' : undefined}
                />
                {e.weight !== undefined && (
                  <text
                    x={(p1.x + p2.x) / 2}
                    y={(p1.y + p2.y) / 2 - 4}
                    textAnchor="middle"
                    className="text-[10px] font-bold fill-amber-600 dark:fill-amber-400"
                  >
                    {e.weight}
                  </text>
                )}
              </g>
            );
          })}
          {model.vertices.map((v) => {
            const p = positions.get(v);
            if (!p) return null;
            const isCurr = currentVertex === v;
            const isVis = visitedSet.has(v);
            return (
              <g key={v}>
                <circle
                  cx={p.x}
                  cy={p.y}
                  r={17}
                  fill={isCurr ? '#D97706' : isVis ? '#059669' : '#1E3A8A'}
                  stroke="#FFFFFF"
                  strokeWidth={2}
                />
                <text
                  x={p.x}
                  y={p.y + 4}
                  textAnchor="middle"
                  className="text-xs font-bold fill-white"
                >
                  {v}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {order.length > 0 && (
        <p className="text-[11px] font-mono-code text-slate-600 dark:text-[#A7B4C7] tabular-nums">
          Visited Order ({stepIdx + 1}/{order.length}): {order.slice(0, stepIdx + 1).join(' → ')}
        </p>
      )}
    </div>
  );
}

// ============================================================================
// 4. INTERACTIVE LOGIC GATE & SIGNAL SIMULATOR
// ============================================================================
function evalBooleanSafe(expr: string, env: Record<string, boolean>): boolean {
  const normalized = expr
    .replace(/([A-Za-z])'/g, '!$1')
    .replace(/¬|~/g, '!')
    .replace(/\bNOT\b/gi, '!')
    .replace(/\bAND\b|∧/gi, '&&')
    .replace(/\bOR\b|∨/gi, '||')
    .replace(/\bXOR\b|⊕/gi, '^')
    .replace(/<->|↔|\bIFF\b/gi, '<->')
    .replace(/->|→|\bIMPLIES\b/gi, '->');

  const tokens: string[] = [];
  let i = 0;
  while (i < normalized.length) {
    const ch = normalized[i];
    if (/\s/.test(ch)) {
      i++;
      continue;
    }
    if (normalized.startsWith('<->', i)) {
      tokens.push('<->');
      i += 3;
      continue;
    }
    if (normalized.startsWith('->', i) || normalized.startsWith('&&', i) || normalized.startsWith('||', i)) {
      tokens.push(normalized.slice(i, i + 2));
      i += 2;
      continue;
    }
    if ('()!^'.includes(ch)) {
      tokens.push(ch);
      i++;
      continue;
    }
    if (/[A-Za-z0-9_]/.test(ch)) {
      let tok = '';
      while (i < normalized.length && /[A-Za-z0-9_]/.test(normalized[i])) {
        tok += normalized[i++];
      }
      tokens.push(tok);
      continue;
    }
    i++;
  }

  let pos = 0;
  const peek = () => tokens[pos];
  const consume = () => tokens[pos++];

  // Precedence (lowest to highest): <->, ->, || / ^, &&, !, atom
  function parseIff(): boolean {
    let left = parseImp();
    while (peek() === '<->') {
      consume();
      const right = parseImp();
      left = left === right;
    }
    return left;
  }

  function parseImp(): boolean {
    const left = parseOr();
    if (peek() === '->') {
      consume();
      const right = parseImp(); // right-associative
      return !left || right;
    }
    return left;
  }

  function parseOr(): boolean {
    let left = parseAnd();
    while (peek() === '||' || peek() === '^') {
      const op = consume();
      const right = parseAnd();
      left = op === '^' ? left !== right : left || right;
    }
    return left;
  }

  function parseAnd(): boolean {
    let left = parseNot();
    while (peek() === '&&') {
      consume();
      const right = parseNot();
      left = left && right;
    }
    return left;
  }

  function parseNot(): boolean {
    if (peek() === '!') {
      consume();
      return !parseNot();
    }
    return parseAtom();
  }

  function parseAtom(): boolean {
    const tok = peek();
    if (!tok) return false;
    if (tok === '(') {
      consume();
      const val = parseIff();
      if (peek() === ')') consume();
      return val;
    }
    consume();
    const low = tok.toLowerCase();
    if (low === 'true' || low === '1' || low === 't') return true;
    if (low === 'false' || low === '0' || low === 'f') return false;
    return Boolean(env[tok.toUpperCase()] ?? env[tok] ?? false);
  }

  try {
    return parseIff();
  } catch {
    return false;
  }
}

function LogicGateSimulatorView({
  model,
}: {
  model: Extract<InteractiveVisualModel, { kind: 'logic_gates' }>;
}) {
  const [inputs, setInputs] = useState<Record<string, boolean>>(() => {
    const init: Record<string, boolean> = {};
    model.variables.forEach((v, idx) => {
      init[v] = idx === 0;
    });
    return init;
  });

  useEffect(() => {
    const init: Record<string, boolean> = {};
    model.variables.forEach((v, idx) => {
      init[v] = idx === 0;
    });
    setInputs(init);
  }, [model]);

  const outVal = useMemo(() => evalBooleanSafe(model.expr, inputs), [model.expr, inputs]);
  const vars = model.variables;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-bold text-[#0F2747] dark:text-[#73A8FF]">
          {model.title}
        </p>
        <span className="font-mono-code text-[11px] font-bold text-slate-600 dark:text-[#A7B4C7]">
          Output: {outVal ? '1 (TRUE)' : '0 (FALSE)'}
        </span>
      </div>

      <div className="rounded-xl border border-slate-200 dark:border-[#293950] bg-white dark:bg-[#0B1220] p-3 space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          {vars.map((v) => {
            const on = Boolean(inputs[v]);
            return (
              <button
                key={v}
                type="button"
                onClick={() => setInputs((prev) => ({ ...prev, [v]: !prev[v] }))}
                className={`min-h-[38px] px-3 rounded-lg border font-mono-code text-xs font-bold transition-all whitespace-nowrap shrink-0 ${
                  on
                    ? 'bg-emerald-600 border-emerald-700 text-white'
                    : 'bg-[#F6F8FC] dark:bg-[#17243A] border-slate-300 dark:border-[#293950] text-slate-700 dark:text-[#F1F5F9]'
                }`}
              >
                {v} = {on ? '1 (T)' : '0 (F)'}
              </button>
            );
          })}
        </div>

        {/* SVG Gate Signal Path */}
        <svg viewBox="0 0 420 140" className="w-full h-36 block" role="img" aria-label="Logic gate signal diagram">
          {vars.map((v, idx) => {
            const y = 26 + idx * 28;
            const on = Boolean(inputs[v]);
            return (
              <g key={v}>
                <circle cx={34} cy={y} r={12} fill={on ? '#059669' : '#475569'} />
                <text x={34} y={y + 4} textAnchor="middle" className="text-[11px] font-bold fill-white">
                  {v}:{on ? '1' : '0'}
                </text>
                <line
                  x1={46}
                  y1={y}
                  x2={175}
                  y2={70}
                  stroke={on ? '#059669' : '#94A3B8'}
                  strokeWidth={2.2}
                />
              </g>
            );
          })}
          {/* Gate Block */}
          <rect
            x={175}
            y={36}
            width={118}
            height={68}
            rx={10}
            fill="#1E3A8A"
            stroke="#73A8FF"
            strokeWidth={1.8}
          />
          <text x={234} y={66} textAnchor="middle" className="text-[11px] font-bold fill-white">
            Logic Evaluator
          </text>
          <text x={234} y={84} textAnchor="middle" className="text-[10px] font-mono fill-blue-200">
            {model.expr.slice(0, 18)}
          </text>
          <line
            x1={293}
            y1={70}
            x2={365}
            y2={70}
            stroke={outVal ? '#059669' : '#DC2626'}
            strokeWidth={2.8}
          />
          <circle cx={382} cy={70} r={16} fill={outVal ? '#059669' : '#DC2626'} />
          <text x={382} y={74} textAnchor="middle" className="text-xs font-bold fill-white">
            {outVal ? '1' : '0'}
          </text>
        </svg>
      </div>
    </div>
  );
}

// ============================================================================
// 5. INTERACTIVE LPP FEASIBLE REGION & OBJECTIVE SLIDERS
// ============================================================================
function LppFeasiblePlotterView({
  model,
}: {
  model: Extract<InteractiveVisualModel, { kind: 'lpp' }>;
}) {
  const [c1, setC1] = useState(model.c1);
  const [c2, setC2] = useState(model.c2);

  useEffect(() => {
    setC1(model.c1);
    setC2(model.c2);
  }, [model]);

  const corners = useMemo(() => {
    const lines = [
      ...model.constraints.map((c) => ({ a: c.a, b: c.b, rhs: c.rhs })),
      { a: 1, b: 0, rhs: 0 },
      { a: 0, b: 1, rhs: 0 },
    ];
    const pts: Array<{ x: number; y: number }> = [];
    for (let i = 0; i < lines.length; i++) {
      for (let j = i + 1; j < lines.length; j++) {
        const det = lines[i].a * lines[j].b - lines[i].b * lines[j].a;
        if (Math.abs(det) < 1e-8) continue;
        const x = (lines[i].rhs * lines[j].b - lines[i].b * lines[j].rhs) / det;
        const y = (lines[i].a * lines[j].rhs - lines[i].rhs * lines[j].a) / det;
        if (x < -1e-6 || y < -1e-6) continue;
        const ok = model.constraints.every((c) => {
          const val = c.a * x + c.b * y;
          return c.op === '<=' ? val <= c.rhs + 1e-6 : val >= c.rhs - 1e-6;
        });
        if (ok && !pts.some((p) => Math.hypot(p.x - x, p.y - y) < 1e-5)) {
          pts.push({ x: Math.max(0, x), y: Math.max(0, y) });
        }
      }
    }
    const cx = pts.reduce((s, p) => s + p.x, 0) / Math.max(pts.length, 1);
    const cy = pts.reduce((s, p) => s + p.y, 0) / Math.max(pts.length, 1);
    pts.sort((p1, p2) => Math.atan2(p1.y - cy, p1.x - cx) - Math.atan2(p2.y - cy, p2.x - cx));
    return pts;
  }, [model]);

  const evaluated = corners.map((p) => ({
    ...p,
    z: c1 * p.x + c2 * p.y,
  }));
  const optimal =
    evaluated.length > 0
      ? evaluated.reduce((best, cur) =>
          model.sense === 'max' ? (cur.z > best.z ? cur : best) : cur.z < best.z ? cur : best
        )
      : null;

  const W = 400;
  const H = 240;
  const maxCoord = Math.max(8, ...(corners.length > 0 ? corners.map((p) => Math.max(p.x, p.y) + 2) : [10]));
  const px = (x: number) => 36 + (x / maxCoord) * (W - 60);
  const py = (y: number) => H - 28 - (y / maxCoord) * (H - 48);

  const polyPoints = corners.map((p) => `${px(p.x).toFixed(1)},${py(p.y).toFixed(1)}`).join(' ');

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-bold text-[#0F2747] dark:text-[#73A8FF] flex items-center gap-1.5">
          <SlidersHorizontal size={14} />
          <span>{model.title}</span>
        </p>
        {optimal && (
          <span className="font-mono-code text-[11px] font-bold text-emerald-700 dark:text-emerald-300 tabular-nums">
            {model.sense === 'max' ? 'Max' : 'Min'} Z* = {formatMathNumber(optimal.z, true)} at ({formatMathNumber(optimal.x, true)}, {formatMathNumber(optimal.y, true)})
          </span>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 items-stretch">
        <div className="lg:col-span-2 rounded-xl border border-slate-200 dark:border-[#293950] bg-white dark:bg-[#0B1220] p-2">
          <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-56 block" role="img" aria-label={model.title}>
            <line x1={36} y1={H - 28} x2={W - 16} y2={H - 28} stroke="#64748B" strokeWidth={1.5} />
            <line x1={36} y1={16} x2={36} y2={H - 28} stroke="#64748B" strokeWidth={1.5} />
            {polyPoints && (
              <polygon
                points={polyPoints}
                fill="rgba(37, 99, 235, 0.18)"
                stroke="#2563EB"
                strokeWidth={2}
              />
            )}
            {evaluated.map((pt, i) => {
              const isOpt = optimal && Math.hypot(pt.x - optimal.x, pt.y - optimal.y) < 1e-5;
              return (
                <g key={i}>
                  <circle
                    cx={px(pt.x)}
                    cy={py(pt.y)}
                    r={isOpt ? 5.5 : 4}
                    fill={isOpt ? '#059669' : '#1E3A8A'}
                    stroke="#FFFFFF"
                    strokeWidth={1.5}
                  />
                  <text
                    x={px(pt.x) + 6}
                    y={py(pt.y) - 6}
                    className={`text-[10px] font-bold ${isOpt ? 'fill-emerald-600 dark:fill-emerald-400' : 'fill-slate-600 dark:fill-slate-300'}`}
                  >
                    ({formatMathNumber(pt.x, true)},{formatMathNumber(pt.y, true)})
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-[#293950] bg-[#F6F8FC] dark:bg-[#111C2E] p-3 space-y-3">
          <SliderControl label="Objective c₁ (x)" value={c1} min={1} max={12} step={1} onChange={setC1} />
          <SliderControl label="Objective c₂ (y)" value={c2} min={1} max={12} step={1} onChange={setC2} />
          <p className="text-[11px] font-mono-code text-slate-600 dark:text-[#A7B4C7] tabular-nums">
            Z = {c1}x + {c2}y
          </p>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// 6. INTERACTIVE GRADIENT DESCENT CURVE & LEARNING RATE SIMULATOR
// ============================================================================
function GradientDescentPlotterView({
  model,
}: {
  model: Extract<InteractiveVisualModel, { kind: 'gradient_descent' }>;
}) {
  const [alpha, setAlpha] = useState(model.alpha);
  const [x0, setX0] = useState(model.x0);

  useEffect(() => {
    setAlpha(model.alpha);
    setX0(model.x0);
  }, [model]);

  const { pts, curveSamples, diverging } = useMemo(() => {
    const compiled = math.compile(model.expr.replace(/(\d)([a-zA-Z(])/g, '$1*$2'));
    const deriv = math.derivative(model.expr.replace(/(\d)([a-zA-Z(])/g, '$1*$2'), 'x');
    const trajectory: Array<{ x: number; fx: number }> = [];
    let cur = x0;
    let div = false;

    for (let k = 0; k <= Math.max(model.iterations, 6); k++) {
      const fx = Number(compiled.evaluate({ x: cur }));
      const grad = Number(deriv.evaluate({ x: cur }));
      if (!Number.isFinite(fx) || Math.abs(cur) > 50) {
        div = true;
        break;
      }
      trajectory.push({ x: cur, fx });
      cur = cur - alpha * grad;
    }

    const xs = trajectory.map((t) => t.x);
    const minX = Math.min(-3, ...xs) - 1;
    const maxX = Math.max(6, ...xs) + 1;
    const curve: Array<{ x: number; y: number }> = [];
    for (let i = 0; i <= 80; i++) {
      const x = minX + (i / 80) * (maxX - minX);
      const y = Number(compiled.evaluate({ x }));
      if (Number.isFinite(y)) curve.push({ x, y });
    }
    if (trajectory.length >= 3) {
      const lastJump = Math.abs(trajectory[trajectory.length - 1].x - trajectory[trajectory.length - 2].x);
      const firstJump = Math.abs(trajectory[1].x - trajectory[0].x);
      if (lastJump > firstJump * 1.15) div = true;
    }

    return { pts: trajectory, curveSamples: curve, diverging: div };
  }, [model, alpha, x0]);

  const W = 420;
  const H = 230;
  const xMin = curveSamples.length ? curveSamples[0].x : -4;
  const xMax = curveSamples.length ? curveSamples[curveSamples.length - 1].x : 8;
  const ys = curveSamples.map((p) => p.y);
  const yMin = ys.length ? Math.min(0, ...ys) : 0;
  const yMax = ys.length ? Math.max(10, ...ys) : 20;
  const px = (x: number) => 28 + ((x - xMin) / Math.max(xMax - xMin, 1)) * (W - 48);
  const py = (y: number) => H - 24 - ((y - yMin) / Math.max(yMax - yMin, 1)) * (H - 44);
  const curveD = curveSamples
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${px(p.x).toFixed(1)} ${py(p.y).toFixed(1)}`)
    .join(' ');

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-bold text-[#0F2747] dark:text-[#73A8FF] flex items-center gap-1.5">
          <SlidersHorizontal size={14} />
          <span>{model.title}</span>
        </p>
        <span
          className={`text-[11px] font-bold ${
            diverging ? 'text-rose-700 dark:text-rose-300' : 'text-emerald-700 dark:text-emerald-300'
          }`}
        >
          {diverging ? '▲ DIVERGING / OVERSHOOTING' : '● CONVERGING'}
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 items-stretch">
        <div className="lg:col-span-2 rounded-xl border border-slate-200 dark:border-[#293950] bg-white dark:bg-[#0B1220] p-2">
          <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-56 block" role="img" aria-label={model.title}>
            {curveD && <path d={curveD} fill="none" stroke="#2563EB" strokeWidth={2.2} />}
            {pts.map((pt, i) => {
              const next = pts[i + 1];
              return (
                <g key={i}>
                  {next && (
                    <line
                      x1={px(pt.x)}
                      y1={py(pt.fx)}
                      x2={px(next.x)}
                      y2={py(next.fx)}
                      stroke="#D97706"
                      strokeDasharray="3 2"
                      strokeWidth={1.6}
                    />
                  )}
                  <circle cx={px(pt.x)} cy={py(pt.fx)} r={4} fill={i === 0 ? '#1E3A8A' : '#D97706'} />
                </g>
              );
            })}
          </svg>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-[#293950] bg-[#F6F8FC] dark:bg-[#111C2E] p-3 space-y-3">
          <SliderControl label="Learning Rate α" value={alpha} min={0.05} max={1.15} step={0.05} onChange={setAlpha} />
          <SliderControl label={`Start ${model.varName}₀`} value={x0} min={-4} max={6} step={0.5} onChange={setX0} />
          <button
            type="button"
            onClick={() => {
              setAlpha(model.alpha);
              setX0(model.x0);
            }}
            className="min-h-[34px] px-2.5 rounded-lg bg-white dark:bg-[#17243A] border border-slate-200 dark:border-[#293950] text-[11px] font-bold inline-flex items-center gap-1"
          >
            <RotateCcw size={12} />
            <span>Reset α &amp; {model.varName}₀</span>
          </button>
        </div>
      </div>
    </div>
  );
}

function SliderControl({
  label,
  value,
  min,
  max,
  step,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (next: number) => void;
}) {
  return (
    <label className="block space-y-1">
      <div className="flex items-center justify-between text-[11px] font-semibold text-slate-700 dark:text-[#E2E8F0] tabular-nums">
        <span>{label}</span>
        <span className="font-mono-code font-bold text-[#0F2747] dark:text-[#73A8FF]">
          {formatMathNumber(value, false)}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full accent-[#0F2747] dark:accent-[#73A8FF] cursor-pointer"
      />
    </label>
  );
}
