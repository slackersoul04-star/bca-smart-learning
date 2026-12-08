import {
  AlertTriangle,
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  Code2,
  Copy,
  Eraser,
  FileText,
  Info,
  Loader2,
  Play,
  RotateCcw,
  Search,
  Sparkles,
  Terminal,
  Wrench,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import {
  BCAC114_LAB_PROGRAMS,
  BCAC114_UNIT_GUIDES,
  searchPythonPrograms,
  type BCAC114UnitId,
  type PythonLabProgram,
} from '../data/bcaPythonBook';
import {
  analyzeCustomPythonCode,
  explainAndFixPythonError,
} from '../lib/pythonDebugger';
import { runFallbackPython, type PythonChartData } from '../lib/pythonFallback';
import { HandwrittenPaperSheet } from './pythonLab/HandwrittenPaperSheet';

type LabTab = 'solver' | 'playground' | 'book';
type SolutionViewMode = 'code' | 'paper';

const POPULAR_SEARCH_TAGS = [
  'palindrome',
  'prime number',
  'factorial recursion',
  'file word count',
  'matrix addition',
  'pandas dataframe filter',
];

interface PyodideInstance {
  runPythonAsync: (code: string) => Promise<unknown>;
  setStdout: (opts: { batched: (text: string) => void }) => void;
  setStderr: (opts: { batched: (text: string) => void }) => void;
}

let pyodideSingletonPromise: Promise<PyodideInstance> | null = null;

async function getPyodideRuntime(): Promise<PyodideInstance> {
  if (pyodideSingletonPromise) {
    return pyodideSingletonPromise;
  }

  pyodideSingletonPromise = new Promise<PyodideInstance>((resolve, reject) => {
    const win = window as unknown as {
      loadPyodide?: (opts: { indexURL: string }) => Promise<PyodideInstance>;
    };

    const init = () => {
      if (!win.loadPyodide) {
        pyodideSingletonPromise = null;
        reject(new Error('Pyodide loader unavailable'));
        return;
      }
      win
        .loadPyodide({
          indexURL: 'https://cdn.jsdelivr.net/pyodide/v0.27.4/full/',
        })
        .then(resolve)
        .catch((err) => {
          pyodideSingletonPromise = null;
          reject(err);
        });
    };

    if (win.loadPyodide) {
      init();
      return;
    }

    const existing = document.querySelector<HTMLScriptElement>(
      'script[data-pyodide-cdn="true"]'
    );
    if (existing) {
      existing.addEventListener('load', init, { once: true });
      existing.addEventListener(
        'error',
        () => {
          pyodideSingletonPromise = null;
          reject(new Error('Failed to load Pyodide CDN'));
        },
        { once: true }
      );
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://cdn.jsdelivr.net/pyodide/v0.27.4/full/pyodide.js';
    script.async = true;
    script.dataset.pyodideCdn = 'true';
    script.onload = init;
    script.onerror = () => {
      pyodideSingletonPromise = null;
      reject(new Error('Offline or Pyodide CDN unreachable'));
    };
    document.head.appendChild(script);
  });

  return pyodideSingletonPromise;
}

function extractLineNumber(errorText: string): number | null {
  const matches = Array.from(errorText.matchAll(/line\s+(\d+)/gi));
  if (matches.length === 0) return null;
  const last = Number(matches[matches.length - 1][1]);
  return Number.isFinite(last) ? last : null;
}

function OfflineMatplotlibPreview({ chart }: { chart: PythonChartData }) {
  const width = 360;
  const height = 180;
  const padL = 40;
  const padR = 16;
  const padT = 24;
  const padB = 34;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  const vals = chart.yValues.length > 0 ? chart.yValues : [0];
  const minVal = Math.min(0, ...vals);
  const maxVal = Math.max(1, ...vals);
  const span = maxVal - minVal || 1;

  const getX = (idx: number, count: number) => {
    if (chart.kind === 'bar') {
      const band = plotW / Math.max(1, count);
      return padL + band * idx + band / 2;
    }
    if (count <= 1) return padL + plotW / 2;
    return padL + (idx / (count - 1)) * plotW;
  };

  const getY = (val: number) =>
    padT + plotH - ((val - minVal) / span) * plotH;

  const pointsAttr = vals
    .map((v, i) => `${getX(i, vals.length)},${getY(v)}`)
    .join(' ');

  return (
    <div className="rounded-xl bg-white dark:bg-[#0B1220] border border-slate-200 dark:border-[#293950] p-3 space-y-2">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-bold text-[#0F2747] dark:text-[#F1F5F9] truncate">
          {chart.title || 'Matplotlib Figure'}
        </p>
        <span className="font-mono-code text-[10px] font-semibold text-slate-500 dark:text-[#A7B4C7] uppercase">
          {chart.kind}
        </span>
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-auto max-h-48 overflow-visible"
        role="img"
        aria-label={chart.title || 'Matplotlib Chart'}
      >
        {/* Grid & Axes */}
        <line
          x1={padL}
          y1={padT}
          x2={padL}
          y2={padT + plotH}
          stroke="currentColor"
          className="text-slate-300 dark:text-slate-600"
          strokeWidth="1.2"
        />
        <line
          x1={padL}
          y1={padT + plotH}
          x2={padL + plotW}
          y2={padT + plotH}
          stroke="currentColor"
          className="text-slate-300 dark:text-slate-600"
          strokeWidth="1.2"
        />

        {chart.kind === 'bar' &&
          vals.map((v, i) => {
            const band = plotW / Math.max(1, vals.length);
            const barW = Math.max(14, band * 0.56);
            const x = getX(i, vals.length) - barW / 2;
            const y = getY(v);
            const barH = Math.max(2, padT + plotH - y);
            return (
              <rect
                key={i}
                x={x}
                y={y}
                width={barW}
                height={barH}
                rx={4}
                className="fill-[#0F2747] dark:fill-[#73A8FF]"
              />
            );
          })}

        {chart.kind === 'line' && (
          <>
            <polyline
              fill="none"
              stroke="currentColor"
              className="text-[#0F2747] dark:text-[#73A8FF]"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              points={pointsAttr}
            />
            {vals.map((v, i) => (
              <circle
                key={i}
                cx={getX(i, vals.length)}
                cy={getY(v)}
                r="4"
                className="fill-emerald-500 stroke-white dark:stroke-[#0B1220]"
                strokeWidth="1.5"
              />
            ))}
          </>
        )}

        {chart.kind === 'scatter' &&
          vals.map((v, i) => (
            <circle
              key={i}
              cx={getX(i, vals.length)}
              cy={getY(v)}
              r="5"
              className="fill-[#0F2747] dark:fill-[#73A8FF] stroke-white dark:stroke-[#0B1220]"
              strokeWidth="1.5"
            />
          ))}

        {/* X Axis Labels */}
        {chart.xLabels.map((lbl, i) => (
          <text
            key={i}
            x={getX(i, chart.xLabels.length)}
            y={padT + plotH + 16}
            textAnchor="middle"
            className="fill-slate-600 dark:fill-[#A7B4C7] text-[10px] font-mono-code"
          >
            {lbl}
          </text>
        ))}

        {/* Y Max & Min Labels */}
        <text
          x={padL - 6}
          y={padT + 4}
          textAnchor="end"
          className="fill-slate-500 dark:fill-[#A7B4C7] text-[10px] font-mono-code"
        >
          {maxVal}
        </text>
        <text
          x={padL - 6}
          y={padT + plotH}
          textAnchor="end"
          className="fill-slate-500 dark:fill-[#A7B4C7] text-[10px] font-mono-code"
        >
          {minVal}
        </text>
      </svg>
    </div>
  );
}

interface PythonLabScreenProps {
  onBack: () => void;
  initialCode?: string;
  initialStdin?: string;
  initialTitle?: string;
}

export function PythonLabScreen({
  onBack,
  initialCode,
  initialStdin,
  initialTitle,
}: PythonLabScreenProps) {
  const [activeTab, setActiveTab] = useState<LabTab>(
    initialCode ? 'playground' : 'solver'
  );

  // Solver & Library filter state
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [unitFilter, setUnitFilter] = useState<BCAC114UnitId | 'all'>('all');
  const [selectedProgram, setSelectedProgram] = useState<PythonLabProgram>(
    BCAC114_LAB_PROGRAMS[0]
  );
  const [solverViewMode, setSolverViewMode] =
    useState<SolutionViewMode>('code');
  const [copiedSolverCode, setCopiedSolverCode] = useState(false);

  // Playground state
  const [activeProgram, setActiveProgram] = useState<PythonLabProgram>(() =>
    initialCode
      ? {
          ...BCAC114_LAB_PROGRAMS[0],
          id: 'qb-crosslink-program',
          title: initialTitle ?? 'Question Book Python Program',
          code: initialCode,
          sampleInput: initialStdin ?? '',
        }
      : BCAC114_LAB_PROGRAMS[0]
  );
  const [code, setCode] = useState<string>(
    initialCode ?? BCAC114_LAB_PROGRAMS[0].code
  );
  const [stdinText, setStdinText] = useState<string>(
    initialStdin ?? BCAC114_LAB_PROGRAMS[0].sampleInput ?? ''
  );
  const [showStdin, setShowStdin] = useState<boolean>(Boolean(initialStdin));
  const [playgroundViewMode, setPlaygroundViewMode] =
    useState<SolutionViewMode>('code');

  const [running, setRunning] = useState<boolean>(false);
  const [pyodideStatus, setPyodideStatus] = useState<
    'idle' | 'loading' | 'ready' | 'fallback'
  >('idle');
  const [stdout, setStdout] = useState<string>('');
  const [charts, setCharts] = useState<PythonChartData[]>([]);
  const [runError, setRunError] = useState<string | null>(null);
  const [errorLine, setErrorLine] = useState<number | null>(null);
  const [lastEngine, setLastEngine] = useState<
    'pyodide' | 'offline-fallback' | null
  >(null);
  const [copiedCode, setCopiedCode] = useState(false);
  const [autoFixBanner, setAutoFixBanner] = useState<string | null>(null);

  const filteredPrograms = useMemo(
    () => searchPythonPrograms(searchQuery, unitFilter),
    [searchQuery, unitFilter]
  );

  // Keep selectedProgram valid when filters narrow results
  useEffect(() => {
    if (
      filteredPrograms.length > 0 &&
      !filteredPrograms.some((p) => p.id === selectedProgram.id)
    ) {
      setSelectedProgram(filteredPrograms[0]);
    }
  }, [filteredPrograms, selectedProgram.id]);

  // Auto-run initialCode on mount when launched from Question Book
  useEffect(() => {
    if (!initialCode) return;
    const res = runFallbackPython(initialCode, initialStdin ?? '');
    setStdout(res.stdout);
    setCharts(res.charts ?? []);
    setRunError(res.error);
    setErrorLine(res.errorLine);
    setLastEngine('offline-fallback');
  }, [initialCode, initialStdin]);

  // Gently check Pyodide when entering Playground if online; instant offline engine otherwise
  useEffect(() => {
    if (activeTab !== 'playground' || pyodideStatus !== 'idle') return;
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setPyodideStatus('fallback');
      return;
    }

    let active = true;
    setPyodideStatus('loading');
    getPyodideRuntime()
      .then(() => {
        if (active) setPyodideStatus('ready');
      })
      .catch(() => {
        if (active) setPyodideStatus('fallback');
      });
    return () => {
      active = false;
    };
  }, [activeTab, pyodideStatus]);

  const openInPlayground = (prog: PythonLabProgram, autoRun = false) => {
    setActiveProgram(prog);
    setCode(prog.code);
    setStdinText(prog.sampleInput ?? '');
    setStdout('');
    setCharts([]);
    setRunError(null);
    setErrorLine(null);
    setAutoFixBanner(null);
    setPlaygroundViewMode('code');
    setActiveTab('playground');
    if (autoRun) {
      const res = runFallbackPython(prog.code, prog.sampleInput ?? '');
      setStdout(res.stdout);
      setCharts(res.charts ?? []);
      setRunError(res.error);
      setErrorLine(res.errorLine);
      setLastEngine('offline-fallback');
    }
  };

  const handleRunCode = async (overrideCode?: string) => {
    const source = overrideCode ?? code;
    if (running) return;
    setRunning(true);
    setStdout('');
    setCharts([]);
    setRunError(null);
    setErrorLine(null);
    setAutoFixBanner(null);

    // Check if code uses Matplotlib/NumPy/Pandas or virtual files; offline engine handles them natively with instant SVG charts!
    const usesShimLibraries =
      /\bimport\s+(numpy|pandas|matplotlib\.pyplot)\b/.test(source);

    const canTryPyodide =
      !usesShimLibraries &&
      (typeof navigator === 'undefined' ? true : navigator.onLine);

    if (canTryPyodide) {
      try {
        if (pyodideStatus === 'idle') setPyodideStatus('loading');
        const pyodide = await getPyodideRuntime();
        setPyodideStatus('ready');

        const outBuffer: string[] = [];
        const errBuffer: string[] = [];

        pyodide.setStdout({
          batched: (text) => outBuffer.push(text),
        });
        pyodide.setStderr({
          batched: (text) => errBuffer.push(text),
        });

        const escapedStdin = JSON.stringify(stdinText);
        const setupStdin = `
import builtins
_bca_stdin_lines = ${escapedStdin}.splitlines()
_bca_stdin_idx = 0
def _bca_input(prompt=""):
    global _bca_stdin_idx
    if prompt:
        print(prompt, end="")
    val = _bca_stdin_lines[_bca_stdin_idx] if _bca_stdin_idx < len(_bca_stdin_lines) else ""
    _bca_stdin_idx += 1
    if prompt:
        print(val)
    return val
builtins.input = _bca_input
`;
        await pyodide.runPythonAsync(setupStdin);
        await pyodide.runPythonAsync(source);

        setStdout(outBuffer.join('\n'));
        if (errBuffer.length > 0) {
          const errStr = errBuffer.join('\n');
          setRunError(errStr);
          setErrorLine(extractLineNumber(errStr));
        }
        setLastEngine('pyodide');
        setRunning(false);
        return;
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        if (
          msg.includes('PythonError') ||
          msg.includes('Traceback') ||
          msg.includes('SyntaxError') ||
          msg.includes('IndentationError') ||
          msg.includes('Error:')
        ) {
          const cleaned = msg.replace(/^PythonError:\s*/i, '').trim();
          setRunError(cleaned);
          setErrorLine(extractLineNumber(cleaned));
          setLastEngine('pyodide');
          setRunning(false);
          return;
        }
        setPyodideStatus('fallback');
      }
    }

    const fallback = runFallbackPython(source, stdinText);
    setStdout(fallback.stdout);
    setCharts(fallback.charts ?? []);
    setRunError(fallback.error);
    setErrorLine(fallback.errorLine);
    setLastEngine('offline-fallback');
    setRunning(false);
  };

  const handleCopyText = async (
    value: string,
    setter: (v: boolean) => void
  ) => {
    try {
      await navigator.clipboard.writeText(value);
      setter(true);
      window.setTimeout(() => setter(false), 1600);
    } catch {
      // Ignore clipboard failures
    }
  };

  const loadSampleBug = () => {
    const buggySnippet = `# Test Smart Debugger & 1-Tap Auto-Fix
marks = 85
if marks >= 80
    print("Distinction!")`;
    setCode(buggySnippet);
    setStdout('');
    setCharts([]);
    setAutoFixBanner(null);
    setPlaygroundViewMode('code');
    const res = runFallbackPython(buggySnippet, '');
    setRunError(res.error);
    setErrorLine(res.errorLine);
    setLastEngine('offline-fallback');
  };

  const diagnosis = useMemo(() => {
    if (!runError) return null;
    return explainAndFixPythonError(runError, code, errorLine);
  }, [runError, code, errorLine]);

  const applyAutoFix = () => {
    if (!diagnosis?.autoFix) return;
    const fixed = diagnosis.autoFix.fixedCode;
    const summary = diagnosis.autoFix.summary;
    setCode(fixed);
    setRunError(null);
    setErrorLine(null);
    setAutoFixBanner(summary);
    const res = runFallbackPython(fixed, stdinText);
    setStdout(res.stdout);
    setCharts(res.charts ?? []);
    setRunError(res.error);
    setErrorLine(res.errorLine);
    setLastEngine('offline-fallback');
  };

  // Determine Handwritten Sheet props for current Playground code
  const playgroundSheetProps = useMemo(() => {
    const isExactMatch = code.trim() === activeProgram.code.trim();
    if (isExactMatch) {
      return {
        unitLabel: activeProgram.unitLabel,
        title: activeProgram.title,
        problemStatement: activeProgram.problemStatement,
        algorithmSteps: activeProgram.algorithmSteps,
        code: activeProgram.code,
        lineExplanations: activeProgram.lineExplanations,
        expectedOutput: stdout.trim() ? stdout : activeProgram.expectedOutput,
        bookSource: activeProgram.bookSource,
      };
    }
    const analyzed = analyzeCustomPythonCode(code);
    return {
      unitLabel: 'Playground Script',
      title: activeProgram.title
        ? `${activeProgram.title} (Edited)`
        : 'Custom Python Script',
      problemStatement:
        'Execute custom Python logic in the BCAC114 offline lab sandbox and inspect the resulting output.',
      algorithmSteps: analyzed.algorithmSteps,
      code,
      lineExplanations: analyzed.lineExplanations,
      expectedOutput: stdout.trim()
        ? stdout
        : runError
          ? `Error: ${runError}`
          : 'Tap "Run Code" in Code Editor View to capture output.',
    };
  }, [code, activeProgram, stdout, runError]);

  const codeLines = code.split('\n');

  return (
    <div className="min-h-full bg-[#F6F8FC] dark:bg-[#0B1220] select-none">
      {/* Sticky Top Header */}
      <header className="sticky top-0 z-20 bg-[#F6F8FC]/95 dark:bg-[#0B1220]/95 backdrop-blur-md border-b border-slate-200/70 dark:border-[#293950]">
        <div className="max-w-xl lg:max-w-5xl mx-auto px-3 sm:px-4 h-14 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={onBack}
              aria-label="Back"
              className="min-h-[44px] min-w-[44px] -ml-1.5 rounded-xl flex items-center justify-center text-[#0F2747] dark:text-[#F1F5F9] hover:bg-white/80 dark:hover:bg-[#17243A] active:scale-95 transition-all shrink-0"
            >
              <ArrowLeft size={21} strokeWidth={2.2} />
            </button>
            <div className="min-w-0">
              <h1 className="font-display text-base sm:text-lg font-bold text-[#0F2747] dark:text-[#F1F5F9] truncate">
                Python Lab · BCAC114
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-[#A7B4C7] whitespace-nowrap shrink-0">
            <span
              className={`w-2 h-2 rounded-full ${
                pyodideStatus === 'ready'
                  ? 'bg-emerald-500'
                  : pyodideStatus === 'loading'
                    ? 'bg-blue-500 animate-pulse'
                    : 'bg-emerald-500'
              }`}
            />
            <span>
              {pyodideStatus === 'ready'
                ? 'Pyodide + Offline'
                : pyodideStatus === 'loading'
                  ? 'Offline Ready (Loading Wasm...)'
                  : '100% Offline Engine'}
            </span>
          </div>
        </div>
      </header>

      <div className="max-w-xl lg:max-w-5xl mx-auto px-3 sm:px-4 pt-3 pb-10 space-y-4">
        {/* 3 Primary Workspace Tabs */}
        <div
          role="tablist"
          aria-label="Python Lab Modes"
          className="grid grid-cols-3 gap-1 p-1 rounded-2xl bg-slate-200/75 dark:bg-[#111C2E] border border-transparent dark:border-[#293950]"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'solver'}
            onClick={() => setActiveTab('solver')}
            className={`min-h-[44px] px-2 sm:px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 transition-all ${
              activeTab === 'solver'
                ? 'bg-white dark:bg-[#19365F] text-[#0F2747] dark:text-[#F1F5F9] shadow-xs'
                : 'text-slate-600 dark:text-[#A7B4C7] hover:text-slate-900 dark:hover:text-[#F1F5F9]'
            }`}
          >
            <Search size={15} />
            <span>Lab Solver ({BCAC114_LAB_PROGRAMS.length})</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'playground'}
            onClick={() => setActiveTab('playground')}
            className={`min-h-[44px] px-2 sm:px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 transition-all ${
              activeTab === 'playground'
                ? 'bg-white dark:bg-[#19365F] text-[#0F2747] dark:text-[#F1F5F9] shadow-xs'
                : 'text-slate-600 dark:text-[#A7B4C7] hover:text-slate-900 dark:hover:text-[#F1F5F9]'
            }`}
          >
            <Terminal size={15} />
            <span>Playground</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'book'}
            onClick={() => setActiveTab('book')}
            className={`min-h-[44px] px-2 sm:px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 transition-all ${
              activeTab === 'book'
                ? 'bg-white dark:bg-[#19365F] text-[#0F2747] dark:text-[#F1F5F9] shadow-xs'
                : 'text-slate-600 dark:text-[#A7B4C7] hover:text-slate-900 dark:hover:text-[#F1F5F9]'
            }`}
          >
            <BookOpen size={15} />
            <span>BCAC114 Book</span>
          </button>
        </div>

        {/* ============================================================
            TAB 1: LAB PROBLEM SOLVER & 51 SOLVED PROGRAMS LIBRARY
           ============================================================ */}
        {activeTab === 'solver' && (
          <div role="tabpanel" className="space-y-4">
            {/* Search & Quick Problem Finder */}
            <section className="rounded-2xl p-4 bg-white dark:bg-[#17243A] border border-slate-200/80 dark:border-[#293950] shadow-xs space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1">
                <h2 className="font-display text-base font-bold text-[#0F2747] dark:text-[#F1F5F9]">
                  Offline Lab Problem Solver
                </h2>
                <p className="text-xs text-slate-500 dark:text-[#A7B4C7]">
                  FWU BCAC114 · Units 1–6 · Zero AI / Zero Internet Required
                </p>
              </div>

              <div className="relative">
                <Search
                  size={16}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-[#A7B4C7] pointer-events-none"
                />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder='Search any BCA Python problem (e.g., "palindrome", "prime number", "matrix addition")...'
                  aria-label="Search solved Python lab problems"
                  className="w-full min-h-[44px] pl-10 pr-9 rounded-xl bg-[#F6F8FC] dark:bg-[#111C2E] border border-slate-200 dark:border-[#293950] text-sm text-slate-900 dark:text-[#F1F5F9] placeholder:text-slate-400 dark:placeholder:text-[#A7B4C7]/60 focus:outline-none focus:ring-2 focus:ring-[#0F2747] dark:focus:ring-[#73A8FF]"
                />
                {searchQuery && (
                  <button
                    type="button"
                    aria-label="Clear search"
                    onClick={() => setSearchQuery('')}
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-[#F1F5F9]"
                  >
                    <X size={15} />
                  </button>
                )}
              </div>

              {/* Popular Quick-Search Action Chips */}
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                <span className="text-[11px] font-semibold text-slate-500 dark:text-[#A7B4C7] whitespace-nowrap shrink-0 mr-1">
                  Try:
                </span>
                {POPULAR_SEARCH_TAGS.map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => setSearchQuery(tag)}
                    className="min-h-[32px] px-2.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-[#111C2E] dark:hover:bg-[#19365F] border border-slate-200/80 dark:border-[#293950] text-[11px] font-semibold text-[#0F2747] dark:text-[#73A8FF] whitespace-nowrap shrink-0 transition-colors"
                  >
                    {tag}
                  </button>
                ))}
              </div>

              {/* Unit 1-6 Filter Buttons */}
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-1 border-t border-slate-100 dark:border-[#293950]">
                <button
                  type="button"
                  onClick={() => setUnitFilter('all')}
                  className={`min-h-[36px] px-3 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 transition-all ${
                    unitFilter === 'all'
                      ? 'bg-[#0F2747] dark:bg-[#19365F] text-white dark:text-[#F1F5F9]'
                      : 'bg-slate-100 dark:bg-[#111C2E] text-slate-600 dark:text-[#A7B4C7] hover:text-slate-900 dark:hover:text-[#F1F5F9]'
                  }`}
                >
                  All Units ({BCAC114_LAB_PROGRAMS.length})
                </button>
                {BCAC114_UNIT_GUIDES.map((u) => (
                  <button
                    key={u.unit}
                    type="button"
                    onClick={() => setUnitFilter(u.unit)}
                    className={`min-h-[36px] px-3 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 transition-all ${
                      unitFilter === u.unit
                        ? 'bg-[#0F2747] dark:bg-[#19365F] text-white dark:text-[#F1F5F9]'
                        : 'bg-slate-100 dark:bg-[#111C2E] text-slate-600 dark:text-[#A7B4C7] hover:text-slate-900 dark:hover:text-[#F1F5F9]'
                    }`}
                  >
                    Unit {u.unit}
                  </button>
                ))}
              </div>
            </section>

            {filteredPrograms.length === 0 ? (
              <div className="rounded-2xl p-8 bg-white dark:bg-[#17243A] border border-slate-200 dark:border-[#293950] text-center space-y-2">
                <p className="text-sm font-bold text-slate-800 dark:text-[#F1F5F9]">
                  No matching lab programs found for "{searchQuery}"
                </p>
                <p className="text-xs text-slate-500 dark:text-[#A7B4C7]">
                  Try keywords like "palindrome", "prime", "recursion", "csv",
                  "numpy", or reset the unit filter.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setUnitFilter('all');
                  }}
                  className="mt-2 min-h-[40px] px-4 rounded-xl bg-[#0F2747] dark:bg-[#19365F] text-white text-xs font-bold whitespace-nowrap"
                >
                  Reset Filters
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
                {/* Left Column: Matching Solved Problems List */}
                <div className="lg:col-span-5 space-y-2 lg:max-h-[760px] lg:overflow-y-auto lg:pr-1">
                  {filteredPrograms.map((prog) => {
                    const isSelected = selectedProgram.id === prog.id;
                    return (
                      <button
                        key={prog.id}
                        type="button"
                        onClick={() => setSelectedProgram(prog)}
                        className={`w-full text-left rounded-2xl p-3.5 border transition-all space-y-1.5 ${
                          isSelected
                            ? 'bg-white dark:bg-[#19365F] border-[#0F2747] dark:border-[#73A8FF] shadow-sm'
                            : 'bg-white dark:bg-[#17243A] border-slate-200/80 dark:border-[#293950] hover:border-slate-300 dark:hover:border-[#335688]'
                        }`}
                      >
                        <p className="font-mono-code text-[11px] font-semibold text-amber-700 dark:text-[#73A8FF]">
                          {prog.unitLabel} · {prog.bookSource}
                        </p>
                        <h3 className="text-sm font-bold text-slate-900 dark:text-[#F1F5F9] leading-snug">
                          {prog.title}
                        </h3>
                        <p className="text-xs text-slate-600 dark:text-[#A7B4C7] line-clamp-2">
                          {prog.problemStatement}
                        </p>
                      </button>
                    );
                  })}
                </div>

                {/* Right Column: Active Problem Solution Viewer + Handwritten Paper Toggle */}
                <div className="lg:col-span-7 space-y-3">
                  {/* View Switcher + Open in Playground Bar */}
                  <div className="rounded-2xl p-3 bg-white dark:bg-[#17243A] border border-slate-200/80 dark:border-[#293950] flex flex-wrap items-center justify-between gap-2">
                    <div
                      role="group"
                      aria-label="Solution View Mode"
                      className="inline-flex p-1 rounded-xl bg-slate-100 dark:bg-[#111C2E] border border-slate-200/60 dark:border-[#293950]"
                    >
                      <button
                        type="button"
                        onClick={() => setSolverViewMode('code')}
                        className={`min-h-[38px] px-3 rounded-lg text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-all ${
                          solverViewMode === 'code'
                            ? 'bg-white dark:bg-[#19365F] text-[#0F2747] dark:text-[#F1F5F9] shadow-xs'
                            : 'text-slate-600 dark:text-[#A7B4C7]'
                        }`}
                      >
                        <Code2 size={14} />
                        <span>Code Editor View</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setSolverViewMode('paper')}
                        className={`min-h-[38px] px-3 rounded-lg text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-all ${
                          solverViewMode === 'paper'
                            ? 'bg-white dark:bg-[#19365F] text-[#0F2747] dark:text-[#F1F5F9] shadow-xs'
                            : 'text-slate-600 dark:text-[#A7B4C7]'
                        }`}
                      >
                        <FileText size={14} />
                        <span>Handwritten Paper Sheet View</span>
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => openInPlayground(selectedProgram, true)}
                      className="min-h-[40px] px-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 active:scale-95 transition-all"
                    >
                      <Play size={14} className="fill-current" />
                      <span>Run in Playground</span>
                    </button>
                  </div>

                  {solverViewMode === 'paper' ? (
                    <HandwrittenPaperSheet
                      unitLabel={selectedProgram.unitLabel}
                      title={selectedProgram.title}
                      problemStatement={selectedProgram.problemStatement}
                      algorithmSteps={selectedProgram.algorithmSteps}
                      code={selectedProgram.code}
                      lineExplanations={selectedProgram.lineExplanations}
                      expectedOutput={selectedProgram.expectedOutput}
                      bookSource={selectedProgram.bookSource}
                    />
                  ) : (
                    <div className="rounded-2xl p-4 bg-white dark:bg-[#17243A] border border-slate-200/80 dark:border-[#293950] shadow-xs space-y-4">
                      <div className="space-y-1">
                        <p className="font-mono-code text-xs font-semibold text-amber-700 dark:text-[#73A8FF]">
                          {selectedProgram.unitLabel} ·{' '}
                          {selectedProgram.bookSource}
                        </p>
                        <h3 className="font-display text-base sm:text-lg font-bold text-slate-900 dark:text-[#F1F5F9]">
                          {selectedProgram.title}
                        </h3>
                        <p className="text-xs sm:text-sm text-slate-600 dark:text-[#A7B4C7] leading-relaxed">
                          {selectedProgram.problemStatement}
                        </p>
                      </div>

                      <div className="rounded-xl overflow-hidden border border-slate-800 dark:border-[#293950] bg-[#0B1220] text-[#F1F5F9]">
                        <div className="flex items-center justify-between px-3.5 py-2 bg-[#111C2E] border-b border-[#293950]">
                          <span className="font-mono-code text-[11px] font-semibold text-[#73A8FF]">
                            solution.py
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              void handleCopyText(
                                selectedProgram.code,
                                setCopiedSolverCode
                              )
                            }
                            className="text-[11px] font-semibold text-slate-300 hover:text-white inline-flex items-center gap-1"
                          >
                            {copiedSolverCode ? (
                              <CheckCircle2
                                size={13}
                                className="text-emerald-400"
                              />
                            ) : (
                              <Copy size={13} />
                            )}
                            <span>{copiedSolverCode ? 'Copied' : 'Copy'}</span>
                          </button>
                        </div>
                        <pre className="p-3.5 font-mono-code text-xs sm:text-[13px] leading-relaxed overflow-x-auto select-text">
                          {selectedProgram.code}
                        </pre>
                      </div>

                      <div className="rounded-xl p-3 bg-[#F6F8FC] dark:bg-[#111C2E] border border-slate-200/70 dark:border-[#293950] space-y-1.5">
                        <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-[#A7B4C7]">
                          Step-by-Step Algorithm
                        </p>
                        <ol className="list-decimal pl-4 space-y-1 text-xs sm:text-sm text-slate-700 dark:text-[#F1F5F9]">
                          {selectedProgram.algorithmSteps.map((step, idx) => (
                            <li key={idx}>{step}</li>
                          ))}
                        </ol>
                      </div>

                      <div className="rounded-xl p-3 bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200/80 dark:border-emerald-800/60 space-y-1">
                        <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-800 dark:text-emerald-300">
                          Expected Output
                        </p>
                        <pre className="font-mono-code text-xs sm:text-[13px] text-emerald-900 dark:text-emerald-200 whitespace-pre-wrap select-text">
                          {selectedProgram.expectedOutput}
                        </pre>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* ============================================================
            TAB 2: INTERACTIVE PLAYGROUND & SMART ERROR DEBUGGER
           ============================================================ */}
        {activeTab === 'playground' && (
          <div role="tabpanel" className="space-y-3.5">
            {/* Active Program Selector + Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <select
                aria-label="Load lab exercise into playground"
                value={activeProgram.id}
                onChange={(e) => {
                  const found = BCAC114_LAB_PROGRAMS.find(
                    (p) => p.id === e.target.value
                  );
                  if (found) openInPlayground(found, false);
                }}
                className="flex-1 min-w-[200px] min-h-[42px] px-3 rounded-xl bg-white dark:bg-[#17243A] border border-slate-200 dark:border-[#293950] text-xs font-semibold text-slate-800 dark:text-[#F1F5F9] focus:outline-none focus:ring-2 focus:ring-[#0F2747] dark:focus:ring-[#73A8FF]"
              >
                {BCAC114_LAB_PROGRAMS.map((prog) => (
                  <option key={prog.id} value={prog.id}>
                    {prog.unitLabel} — {prog.title}
                  </option>
                ))}
              </select>

              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => void handleCopyText(code, setCopiedCode)}
                  className="min-h-[40px] px-2.5 rounded-xl bg-white dark:bg-[#17243A] border border-slate-200 dark:border-[#293950] text-xs font-semibold text-slate-700 dark:text-[#F1F5F9] hover:dark:bg-[#111C2E] inline-flex items-center gap-1 whitespace-nowrap shrink-0 active:scale-95"
                >
                  {copiedCode ? (
                    <CheckCircle2 size={14} className="text-emerald-500" />
                  ) : (
                    <Copy size={14} />
                  )}
                  <span>{copiedCode ? 'Copied' : 'Copy'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => openInPlayground(activeProgram, false)}
                  className="min-h-[40px] px-2.5 rounded-xl bg-white dark:bg-[#17243A] border border-slate-200 dark:border-[#293950] text-xs font-semibold text-slate-700 dark:text-[#F1F5F9] hover:dark:bg-[#111C2E] inline-flex items-center gap-1 whitespace-nowrap shrink-0 active:scale-95"
                >
                  <RotateCcw size={14} />
                  <span>Reset</span>
                </button>

                <button
                  type="button"
                  onClick={loadSampleBug}
                  className="min-h-[40px] px-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/70 text-xs font-semibold text-amber-800 dark:text-amber-300 inline-flex items-center gap-1 whitespace-nowrap shrink-0 active:scale-95"
                >
                  <Wrench size={13} />
                  <span>Test Debugger</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setCode('');
                    setStdout('');
                    setCharts([]);
                    setRunError(null);
                    setErrorLine(null);
                    setAutoFixBanner(null);
                  }}
                  className="min-h-[40px] px-2.5 rounded-xl bg-white dark:bg-[#17243A] border border-slate-200 dark:border-[#293950] text-xs font-semibold text-slate-700 dark:text-[#F1F5F9] hover:dark:bg-[#111C2E] inline-flex items-center gap-1 whitespace-nowrap shrink-0 active:scale-95"
                >
                  <Eraser size={14} />
                  <span>Clear</span>
                </button>
              </div>
            </div>

            {/* Playground View Toggle: Code Editor View vs Handwritten Paper Sheet View */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div
                role="group"
                aria-label="Playground View Mode"
                className="inline-flex p-1 rounded-xl bg-slate-200/75 dark:bg-[#111C2E] border border-transparent dark:border-[#293950]"
              >
                <button
                  type="button"
                  onClick={() => setPlaygroundViewMode('code')}
                  className={`min-h-[38px] px-3 rounded-lg text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-all ${
                    playgroundViewMode === 'code'
                      ? 'bg-white dark:bg-[#19365F] text-[#0F2747] dark:text-[#F1F5F9] shadow-xs'
                      : 'text-slate-600 dark:text-[#A7B4C7]'
                  }`}
                >
                  <Code2 size={14} />
                  <span>Code Editor View</span>
                </button>

                <button
                  type="button"
                  onClick={() => setPlaygroundViewMode('paper')}
                  className={`min-h-[38px] px-3 rounded-lg text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-all ${
                    playgroundViewMode === 'paper'
                      ? 'bg-white dark:bg-[#19365F] text-[#0F2747] dark:text-[#F1F5F9] shadow-xs'
                      : 'text-slate-600 dark:text-[#A7B4C7]'
                  }`}
                >
                  <FileText size={14} />
                  <span>Handwritten Paper Sheet View</span>
                </button>
              </div>

              <div className="text-[11px] text-slate-500 dark:text-[#A7B4C7] flex items-center gap-1.5">
                <Info
                  size={14}
                  className="text-[#0F2747] dark:text-[#73A8FF] shrink-0"
                />
                <span>
                  Offline Virtual Files (sample.txt, students.csv, data.json) &amp;
                  NumPy/Pandas/Matplotlib ready
                </span>
              </div>
            </div>

            {playgroundViewMode === 'paper' ? (
              <HandwrittenPaperSheet {...playgroundSheetProps} />
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
                {/* Left Column: Editor + Run Button */}
                <div className="lg:col-span-7 space-y-3">
                  <section className="rounded-2xl overflow-hidden border border-slate-800/90 dark:border-[#293950] bg-[#0B1220] text-[#F1F5F9] shadow-sm">
                    <div className="flex items-center justify-between px-3.5 py-2 bg-[#111C2E] border-b border-[#293950]">
                      <span className="font-mono-code text-[11px] font-semibold text-[#73A8FF]">
                        main.py
                      </span>
                      <button
                        type="button"
                        onClick={() => setShowStdin((prev) => !prev)}
                        className="text-[11px] font-semibold text-amber-300 hover:underline whitespace-nowrap"
                      >
                        {showStdin ? 'Hide Inputs' : '+ Program Inputs (stdin)'}
                      </button>
                    </div>

                    {showStdin && (
                      <div className="px-3.5 py-2.5 bg-[#111C2E]/85 border-b border-[#293950] space-y-1">
                        <label
                          htmlFor="python-stdin"
                          className="block text-[10px] font-bold uppercase tracking-wider text-[#73A8FF]"
                        >
                          Input lines for input() calls (one per line)
                        </label>
                        <textarea
                          id="python-stdin"
                          value={stdinText}
                          onChange={(e) => setStdinText(e.target.value)}
                          rows={2}
                          placeholder="e.g. 14"
                          className="w-full p-2 rounded-lg bg-[#0B1220] border border-[#293950] font-mono-code text-xs text-[#F1F5F9] placeholder:text-[#A7B4C7]/60 focus:outline-none focus:ring-1 focus:ring-[#73A8FF]"
                        />
                      </div>
                    )}

                    <div className="flex">
                      <div
                        aria-hidden="true"
                        className="py-3 px-2.5 bg-[#0B1220] text-right font-mono-code text-xs leading-[1.6] select-none border-r border-[#293950]"
                      >
                        {codeLines.map((_, idx) => {
                          const ln = idx + 1;
                          const isErr = errorLine === ln;
                          return (
                            <div
                              key={ln}
                              className={
                                isErr
                                  ? 'text-rose-400 font-bold bg-rose-950/60 px-1 rounded'
                                  : 'text-[#A7B4C7]/60'
                              }
                            >
                              {ln}
                            </div>
                          );
                        })}
                      </div>

                      <textarea
                        value={code}
                        onChange={(e) => setCode(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Tab') {
                            e.preventDefault();
                            const el = e.currentTarget;
                            const start = el.selectionStart;
                            const end = el.selectionEnd;
                            const next =
                              code.slice(0, start) + '    ' + code.slice(end);
                            setCode(next);
                            requestAnimationFrame(() => {
                              el.selectionStart = el.selectionEnd = start + 4;
                            });
                          }
                        }}
                        spellCheck={false}
                        autoCapitalize="off"
                        autoCorrect="off"
                        rows={Math.max(9, Math.min(20, codeLines.length + 1))}
                        aria-label="Python code editor"
                        placeholder="# Write your Python 3 code here..."
                        className="flex-1 min-w-0 p-3 bg-transparent font-mono-code text-[13px] leading-[1.6] text-[#F1F5F9] placeholder:text-[#A7B4C7]/55 focus:outline-none resize-y select-text"
                      />
                    </div>
                  </section>

                  <button
                    type="button"
                    disabled={running || !code.trim()}
                    onClick={() => void handleRunCode()}
                    className="w-full min-h-[50px] rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-bold flex items-center justify-center gap-2 shadow-md shadow-emerald-700/20 active:scale-[0.98] transition-all disabled:opacity-50"
                  >
                    {running ? (
                      <Loader2 size={18} className="animate-spin" />
                    ) : (
                      <Play size={17} className="fill-current" />
                    )}
                    <span>{running ? 'Running Python...' : 'Run Code'}</span>
                  </button>
                </div>

                {/* Right Column: Console Output, Charts, and Smart Debugger */}
                <div className="lg:col-span-5 space-y-3">
                  {autoFixBanner && (
                    <div className="rounded-2xl p-3 bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-800 dark:text-emerald-200 flex items-start gap-2">
                      <CheckCircle2 size={15} className="shrink-0 mt-0.5" />
                      <span>
                        <strong>Auto-Fix Applied:</strong> {autoFixBanner}
                      </span>
                    </div>
                  )}

                  <section className="bg-white dark:bg-[#17243A] rounded-2xl border border-slate-200/80 dark:border-[#293950] shadow-xs overflow-hidden">
                    <div className="px-4 py-2.5 bg-[#F6F8FC] dark:bg-[#111C2E] border-b border-slate-100 dark:border-[#293950] flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[#0F2747] dark:text-[#F1F5F9] flex items-center gap-1.5">
                        <Terminal size={14} className="dark:text-[#73A8FF]" />
                        <span>Console Output (stdout)</span>
                      </span>
                      {lastEngine && (
                        <span className="font-mono-code text-[10px] font-semibold text-slate-500 dark:text-[#A7B4C7]">
                          {lastEngine === 'pyodide'
                            ? 'Pyodide Wasm'
                            : 'Offline Engine'}
                        </span>
                      )}
                    </div>

                    <pre className="p-4 font-mono-code text-xs sm:text-[13px] leading-relaxed text-slate-800 dark:text-emerald-300 whitespace-pre-wrap min-h-[96px] overflow-x-auto select-text">
                      {stdout
                        ? stdout
                        : runError
                          ? 'Execution halted — see Smart Error Explainer below.'
                          : 'Tap "Run Code" to see Python output here.'}
                    </pre>
                  </section>

                  {charts.length > 0 && (
                    <div className="space-y-2.5">
                      {charts.map((ch, idx) => (
                        <OfflineMatplotlibPreview key={idx} chart={ch} />
                      ))}
                    </div>
                  )}

                  {/* Smart Error Explainer & 1-Tap Auto-Fixer */}
                  {diagnosis && runError && (
                    <section
                      role="alert"
                      className="rounded-2xl p-4 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 space-y-3"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2 text-xs font-bold text-rose-800 dark:text-rose-200">
                          <AlertTriangle size={16} className="shrink-0" />
                          <span>
                            {diagnosis.errorType}
                            {diagnosis.line ? ` · Line ${diagnosis.line}` : ''}
                          </span>
                        </div>
                      </div>

                      {diagnosis.line &&
                        codeLines[diagnosis.line - 1] !== undefined && (
                          <div className="rounded-xl px-3 py-2 bg-rose-100/80 dark:bg-rose-900/40 font-mono-code text-xs text-rose-900 dark:text-rose-100 overflow-x-auto">
                            Line {diagnosis.line}:{' '}
                            {codeLines[diagnosis.line - 1]}
                          </div>
                        )}

                      <div className="space-y-1.5 text-xs text-rose-900 dark:text-rose-100">
                        <p className="font-bold">Why this happened:</p>
                        <p className="leading-relaxed text-rose-800 dark:text-rose-200">
                          {diagnosis.plainExplanation}
                        </p>
                        <p className="font-bold pt-1">How to fix it:</p>
                        <p className="leading-relaxed text-rose-800 dark:text-rose-200">
                          {diagnosis.howToFix}
                        </p>
                      </div>

                      {diagnosis.autoFix && (
                        <button
                          type="button"
                          onClick={applyAutoFix}
                          className="w-full min-h-[42px] px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm active:scale-[0.98] transition-all"
                        >
                          <Sparkles size={15} />
                          <span>{diagnosis.autoFix.label}</span>
                        </button>
                      )}

                      <details className="text-[11px] text-rose-700 dark:text-rose-300">
                        <summary className="cursor-pointer font-semibold">
                          Raw Traceback
                        </summary>
                        <pre className="mt-1.5 font-mono-code whitespace-pre-wrap break-words select-text">
                          {runError}
                        </pre>
                      </details>
                    </section>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* ============================================================
            TAB 3: FWU BCAC114 OFFLINE TEXTBOOK KNOWLEDGE BASE
           ============================================================ */}
        {activeTab === 'book' && (
          <div role="tabpanel" className="space-y-4">
            <div className="rounded-2xl p-4 bg-white dark:bg-[#17243A] border border-slate-200/80 dark:border-[#293950] space-y-1">
              <p className="font-mono-code text-[11px] font-bold uppercase tracking-wider text-amber-700 dark:text-[#73A8FF]">
                FWU BCA 1st Semester · BCAC114 Reference
              </p>
              <h2 className="font-display text-lg font-bold text-[#0F2747] dark:text-[#F1F5F9]">
                Python Programming Syllabus &amp; Textbook Notes
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-[#A7B4C7]">
                Grounded in <em>Python Crash Course</em> (Eric Matthes),{' '}
                <em>Think Python</em> (Allen B. Downey), and{' '}
                <em>Python for Data Analysis</em> (Wes McKinney).
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {BCAC114_UNIT_GUIDES.map((unit) => {
                const count = BCAC114_LAB_PROGRAMS.filter(
                  (p) => p.unit === unit.unit
                ).length;
                return (
                  <article
                    key={unit.unit}
                    className="rounded-2xl p-4 bg-white dark:bg-[#17243A] border border-slate-200/80 dark:border-[#293950] shadow-xs flex flex-col justify-between gap-3"
                  >
                    <div className="space-y-3">
                      <div className="space-y-1">
                        <p className="font-mono-code text-[11px] font-semibold text-amber-700 dark:text-[#73A8FF]">
                          {unit.textbookRef}
                        </p>
                        <h3 className="font-display text-base font-bold text-slate-900 dark:text-[#F1F5F9]">
                          {unit.title}
                        </h3>
                        <p className="text-xs sm:text-sm text-slate-600 dark:text-[#A7B4C7] leading-relaxed">
                          {unit.summary}
                        </p>
                      </div>

                      <div className="space-y-1">
                        <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-[#A7B4C7]">
                          Key Exam Concepts
                        </p>
                        <ul className="list-disc pl-4 space-y-1 text-xs text-slate-700 dark:text-[#F1F5F9]">
                          {unit.keyConcepts.map((kc, i) => (
                            <li key={i}>{kc}</li>
                          ))}
                        </ul>
                      </div>

                      <div className="space-y-1.5">
                        <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-[#A7B4C7]">
                          Syntax Quick Reference
                        </p>
                        <div className="space-y-1.5">
                          {unit.syntaxQuickRef.map((syn, idx) => (
                            <div
                              key={idx}
                              className="rounded-xl p-2.5 bg-[#F6F8FC] dark:bg-[#111C2E] border border-slate-200/70 dark:border-[#293950] space-y-0.5"
                            >
                              <code className="block font-mono-code text-xs font-semibold text-[#0F2747] dark:text-[#73A8FF]">
                                {syn.syntax}
                              </code>
                              <p className="text-[11px] text-slate-600 dark:text-[#A7B4C7]">
                                {syn.meaning} ·{' '}
                                <span className="font-mono-code">
                                  {syn.example}
                                </span>
                              </p>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setUnitFilter(unit.unit);
                        setSearchQuery('');
                        setActiveTab('solver');
                      }}
                      className="w-full min-h-[42px] rounded-xl bg-[#0F2747] dark:bg-[#19365F] text-white dark:text-[#F1F5F9] dark:border dark:border-[#335688] text-xs font-bold flex items-center justify-center gap-1.5 hover:bg-[#163661] dark:hover:bg-[#22477B] whitespace-nowrap active:scale-[0.98] transition-all"
                    >
                      <Code2 size={15} />
                      <span>View {count} Solved Unit {unit.unit} Programs</span>
                    </button>
                  </article>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
