import {
  AlertTriangle,
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  Code2,
  Copy,
  Eraser,
  Info,
  Loader2,
  Play,
  RotateCcw,
  Sparkles,
  Terminal,
  Wrench,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { runFallbackPython } from '../lib/pythonFallback';

type LabTab = 'exercises' | 'playground';

interface GuidedExercise {
  id: string;
  unitLabel: string;
  title: string;
  description: string;
  expectedOutput: string;
  starterCode: string;
  sampleInput?: string;
}

const BCAC114_EXERCISES: GuidedExercise[] = [
  {
    id: 'u1-temp',
    unitLabel: 'Unit 1 · Basics & I/O',
    title: 'Celsius to Fahrenheit Converter',
    description:
      'Practice variables, arithmetic operators, and formatted f-string output.',
    expectedOutput: '25°C = 77.0°F',
    starterCode: `# Unit 1: Variables and Arithmetic
celsius = 25
fahrenheit = (celsius * 9 / 5) + 32
print(f"{celsius}°C = {fahrenheit:.1f}°F")`,
  },
  {
    id: 'u2-prime',
    unitLabel: 'Unit 2 · Control Flow',
    title: 'Prime Number Checker',
    description:
      'Use a for loop and conditional branching to test if a number is prime.',
    expectedOutput: '17 is a prime number',
    starterCode: `# Unit 2: Loops & Conditionals
num = 17
is_prime = True

if num <= 1:
    is_prime = False
else:
    for i in range(2, num):
        if num % i == 0:
            is_prime = False
            break

if is_prime:
    print(f"{num} is a prime number")
else:
    print(f"{num} is not prime")`,
  },
  {
    id: 'u2-fib',
    unitLabel: 'Unit 2 · Loops',
    title: 'Fibonacci Sequence (First 7 Terms)',
    description:
      'Generate the classic Fibonacci sequence using iterative variable swapping.',
    expectedOutput: 'Fibonacci: 0 1 1 2 3 5 8',
    starterCode: `# Unit 2: Iterative Fibonacci
a, b = 0, 1
terms = []
for _ in range(7):
    terms.append(str(a))
    a, b = b, a + b

print("Fibonacci:", " ".join(terms))`,
  },
  {
    id: 'u3-fact',
    unitLabel: 'Unit 3 · Functions & Recursion',
    title: 'Recursive Factorial Function',
    description:
      'Define a recursive function factorial(n) with a base case and recursive step.',
    expectedOutput: '5! = 120',
    starterCode: `# Unit 3: Functions & Recursion
def factorial(n):
    if n <= 1:
        return 1
    return n * factorial(n - 1)

result = factorial(5)
print(f"5! = {result}")`,
  },
  {
    id: 'u4-string',
    unitLabel: 'Unit 4 · Strings & Lists',
    title: 'Palindrome & Vowel Counter',
    description:
      'Inspect string indexing/slicing and count vowels inside a word.',
    expectedOutput: 'madam is a palindrome | Vowels: 2',
    starterCode: `# Unit 4: Strings & Slicing
word = "madam"
vowels = "aeiou"
vowel_count = 0

for ch in word.lower():
    if ch in vowels:
        vowel_count += 1

status = "is a palindrome" if word == word[::-1] else "is not a palindrome"
print(f"{word} {status} | Vowels: {vowel_count}")`,
  },
  {
    id: 'u4-dict',
    unitLabel: 'Unit 4 · Dictionaries',
    title: 'Student Marks & Average Calculator',
    description:
      'Store BCA subject marks in a dictionary and compute the average score.',
    expectedOutput: 'Average Marks: 83.25',
    starterCode: `# Unit 4: Dictionaries & Built-ins
marks = {
    "BCAM112": 82,
    "BCAC113": 79,
    "BCAC114": 91,
    "BCAC115": 81
}

total = sum(marks.values())
avg = total / len(marks)
print(f"Average Marks: {avg:.2f}")`,
  },
  {
    id: 'u5-except',
    unitLabel: 'Unit 5 · Exception Handling',
    title: 'Safe Division with try / except',
    description:
      'Handle ZeroDivisionError cleanly without crashing the program.',
    expectedOutput: 'Result: 5.0\nError caught: Cannot divide by zero!',
    starterCode: `# Unit 5: Exception Handling
def safe_divide(a, b):
    try:
        return f"Result: {a / b}"
    except ZeroDivisionError:
        return "Error caught: Cannot divide by zero!"

print(safe_divide(10, 2))
print(safe_divide(10, 0))`,
  },
  {
    id: 'u6-oop',
    unitLabel: 'Unit 6 · OOP & Modules',
    title: 'Student Class & math Module',
    description:
      'Create a Python class with __init__ and methods, plus use the math module.',
    expectedOutput: 'Aarav (BCAC114) — Circle Area: 78.54',
    starterCode: `# Unit 6: OOP & Modules
import math

class Student:
    def __init__(self, name, course):
        self.name = name
        self.course = course

    def summary(self, radius):
        area = math.pi * (radius ** 2)
        return f"{self.name} ({self.course}) — Circle Area: {area:.2f}"

s = Student("Aarav", "BCAC114")
print(s.summary(5))`,
  },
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

interface AiErrorExplanation {
  whatWentWrong: string;
  howToFix: string;
  correctedCode: string;
  conceptTip: string;
}

interface PythonLabScreenProps {
  onBack: () => void;
}

export function PythonLabScreen({ onBack }: PythonLabScreenProps) {
  const [activeTab, setActiveTab] = useState<LabTab>('exercises');
  const [activeExercise, setActiveExercise] = useState<GuidedExercise>(
    BCAC114_EXERCISES[0]
  );
  const [code, setCode] = useState<string>(BCAC114_EXERCISES[0].starterCode);
  const [stdinText, setStdinText] = useState<string>('');
  const [showStdin, setShowStdin] = useState<boolean>(false);

  const [running, setRunning] = useState<boolean>(false);
  const [pyodideStatus, setPyodideStatus] = useState<
    'idle' | 'loading' | 'ready' | 'fallback'
  >('idle');
  const [stdout, setStdout] = useState<string>('');
  const [runError, setRunError] = useState<string | null>(null);
  const [errorLine, setErrorLine] = useState<number | null>(null);
  const [lastEngine, setLastEngine] = useState<'pyodide' | 'offline-fallback' | null>(
    null
  );
  const [copiedCode, setCopiedCode] = useState(false);

  const [explaining, setExplaining] = useState(false);
  const [explainError, setExplainError] = useState<string | null>(null);
  const [aiExplanation, setAiExplanation] = useState<AiErrorExplanation | null>(
    null
  );

  // Preload Pyodide gently when entering Playground if online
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

  const loadExercise = (exercise: GuidedExercise) => {
    setActiveExercise(exercise);
    setCode(exercise.starterCode);
    setStdinText(exercise.sampleInput ?? '');
    setStdout('');
    setRunError(null);
    setErrorLine(null);
    setAiExplanation(null);
    setExplainError(null);
    setActiveTab('playground');
  };

  const handleRunCode = async () => {
    if (running) return;
    setRunning(true);
    setStdout('');
    setRunError(null);
    setErrorLine(null);
    setAiExplanation(null);
    setExplainError(null);

    const canTryPyodide =
      typeof navigator === 'undefined' ? true : navigator.onLine;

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

        // Provide non-blocking stdin lines for input() calls in browser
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
        await pyodide.runPythonAsync(code);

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
        // If the error is a Python syntax/runtime traceback from Pyodide, display it!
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
        // Otherwise CDN/Wasm was unavailable — fall back cleanly to offline interpreter
        setPyodideStatus('fallback');
      }
    }

    const fallback = runFallbackPython(code, stdinText);
    setStdout(fallback.stdout);
    setRunError(fallback.error);
    setErrorLine(fallback.errorLine);
    setLastEngine('offline-fallback');
    setRunning(false);
  };

  const handleExplainErrorWithAi = async () => {
    if (!runError || explaining) return;
    setExplaining(true);
    setExplainError(null);

    try {
      const response = await fetch('/api/ai/explain-python-error', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code,
          errorMessage: runError,
          exerciseTitle: activeExercise?.title,
        }),
      });

      const rawBody = await response.text().catch(() => '');
      let data: Partial<AiErrorExplanation> & { error?: string } = {};
      try {
        data = JSON.parse(rawBody) as Partial<AiErrorExplanation> & {
          error?: string;
        };
      } catch {
        // Non-JSON response
      }

      if (!response.ok || data.error) {
        const errText =
          data.error ||
          rawBody.trim().replace(/\s+/g, ' ').slice(0, 220) ||
          'Could not generate an AI explanation right now.';
        setExplainError(
          /^HTTP \d{3}\b/.test(errText)
            ? errText
            : `HTTP ${response.status}: ${errText}`
        );
      } else {
        setAiExplanation({
          whatWentWrong: data.whatWentWrong || '',
          howToFix: data.howToFix || '',
          correctedCode: data.correctedCode || code,
          conceptTip: data.conceptTip || '',
        });
      }
    } catch (err) {
      setExplainError(
        err instanceof Error
          ? err.message
          : 'Network error while requesting AI explanation. Ensure you are online.'
      );
    } finally {
      setExplaining(false);
    }
  };

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(true);
      window.setTimeout(() => setCopiedCode(false), 1600);
    } catch {
      // Ignore clipboard failures
    }
  };

  const codeLines = code.split('\n');

  return (
    <div className="min-h-full bg-[#F6F8FC] dark:bg-[#0B1220] select-none">
      {/* Sticky Top Header */}
      <header className="sticky top-0 z-20 bg-[#F6F8FC]/95 dark:bg-[#0B1220]/95 backdrop-blur-md border-b border-slate-200/70 dark:border-[#293950]">
        <div className="max-w-xl mx-auto px-3 sm:px-4 h-14 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={onBack}
              aria-label="Back"
              className="min-h-[44px] min-w-[44px] -ml-1.5 rounded-xl flex items-center justify-center text-[#0F2747] dark:text-[#F1F5F9] hover:bg-white/80 dark:hover:bg-[#17243A] active:scale-95 transition-all shrink-0"
            >
              <ArrowLeft size={21} strokeWidth={2.2} />
            </button>
            <h1 className="font-display text-base sm:text-lg font-bold text-[#0F2747] dark:text-[#F1F5F9] truncate">
              Python Lab · BCAC114
            </h1>
          </div>

          <span
            className={`rounded-full px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap shrink-0 ${
              pyodideStatus === 'ready'
                ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300'
                : pyodideStatus === 'loading'
                  ? 'bg-blue-50 dark:bg-[#19365F] text-blue-700 dark:text-[#73A8FF]'
                  : 'bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300'
            }`}
          >
            {pyodideStatus === 'ready'
              ? 'Pyodide Wasm'
              : pyodideStatus === 'loading'
                ? 'Loading Python...'
                : pyodideStatus === 'fallback'
                  ? 'Offline Engine'
                  : 'Python 3 Ready'}
          </span>
        </div>
      </header>

      <div className="max-w-xl mx-auto px-4 pt-3 pb-8 space-y-4">
        {/* 2 Clean Tabs: Guided Lab Exercises vs Code Playground */}
        <div
          role="tablist"
          aria-label="Python Lab Sections"
          className="grid grid-cols-2 gap-1 p-1 rounded-2xl bg-slate-200/75 dark:bg-[#111C2E] border border-transparent dark:border-[#293950]"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'exercises'}
            onClick={() => setActiveTab('exercises')}
            className={`min-h-[44px] px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
              activeTab === 'exercises'
                ? 'bg-white dark:bg-[#19365F] text-[#0F2747] dark:text-[#F1F5F9] shadow-xs'
                : 'text-slate-600 dark:text-[#A7B4C7] hover:text-slate-900 dark:hover:text-[#F1F5F9]'
            }`}
          >
            <BookOpen size={15} />
            <span>Guided Lab Exercises</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'playground'}
            onClick={() => setActiveTab('playground')}
            className={`min-h-[44px] px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
              activeTab === 'playground'
                ? 'bg-white dark:bg-[#19365F] text-[#0F2747] dark:text-[#F1F5F9] shadow-xs'
                : 'text-slate-600 dark:text-[#A7B4C7] hover:text-slate-900 dark:hover:text-[#F1F5F9]'
            }`}
          >
            <Terminal size={15} />
            <span>Code Playground</span>
          </button>
        </div>

        {/* TAB 1: GUIDED LAB EXERCISES (BCAC114 UNITS 1-6) */}
        {activeTab === 'exercises' && (
          <div role="tabpanel" className="space-y-3">
            <div className="rounded-3xl p-4 bg-gradient-to-br from-amber-500 to-orange-600 dark:from-[#19365F] dark:via-[#17243A] dark:to-[#111C2E] dark:border dark:border-[#293950] text-white dark:text-[#F1F5F9] shadow-sm space-y-1">
              <p className="font-mono-code text-[11px] font-bold uppercase tracking-wider text-amber-100 dark:text-[#73A8FF]">
                BCAC114 · Units 1–6
              </p>
              <h2 className="font-display text-lg font-bold">
                Guided Python Practicals
              </h2>
              <p className="text-xs text-amber-50/95 dark:text-[#A7B4C7]">
                Tap any lab task below to load its starter code into the
                interactive Code Playground and verify the expected output.
              </p>
            </div>

            {BCAC114_EXERCISES.map((ex) => (
              <article
                key={ex.id}
                className="bg-white dark:bg-[#17243A] rounded-2xl p-4 border border-slate-100 dark:border-[#293950] shadow-sm space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="space-y-1">
                    <span className="inline-block rounded-full bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 px-2.5 py-0.5 text-[11px] font-bold">
                      {ex.unitLabel}
                    </span>
                    <h3 className="text-sm sm:text-[15px] font-bold text-slate-900 dark:text-[#F1F5F9]">
                      {ex.title}
                    </h3>
                  </div>
                </div>

                <p className="text-xs sm:text-sm text-slate-600 dark:text-[#A7B4C7] leading-relaxed">
                  {ex.description}
                </p>

                <div className="rounded-xl p-2.5 bg-[#F6F8FC] dark:bg-[#111C2E] border border-slate-200/70 dark:border-[#293950]">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-[#A7B4C7] mb-1">
                    Expected Output
                  </p>
                  <pre className="font-mono-code text-xs text-emerald-700 dark:text-emerald-300 whitespace-pre-wrap select-text">
                    {ex.expectedOutput}
                  </pre>
                </div>

                <button
                  type="button"
                  onClick={() => loadExercise(ex)}
                  className="w-full min-h-[42px] rounded-xl bg-[#0F2747] dark:bg-[#19365F] text-white dark:text-[#F1F5F9] dark:border dark:border-[#335688] text-xs font-bold flex items-center justify-center gap-1.5 hover:bg-[#163661] dark:hover:bg-[#22477B] active:scale-[0.98] transition-all"
                >
                  <Code2 size={15} />
                  <span>Open in Code Playground</span>
                </button>
              </article>
            ))}
          </div>
        )}

        {/* TAB 2: INTERACTIVE CODE PLAYGROUND */}
        {activeTab === 'playground' && (
          <div role="tabpanel" className="space-y-3.5">
            {/* Active Exercise Selector + Toolbar */}
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <select
                aria-label="Load lab exercise"
                value={activeExercise.id}
                onChange={(e) => {
                  const found = BCAC114_EXERCISES.find(
                    (ex) => ex.id === e.target.value
                  );
                  if (found) loadExercise(found);
                }}
                className="flex-1 min-w-[180px] min-h-[40px] px-3 rounded-xl bg-white dark:bg-[#17243A] border border-slate-200 dark:border-[#293950] text-xs font-semibold text-slate-800 dark:text-[#F1F5F9] focus:outline-none focus:ring-2 focus:ring-[#0F2747] dark:focus:ring-[#73A8FF]"
              >
                {BCAC114_EXERCISES.map((ex) => (
                  <option key={ex.id} value={ex.id}>
                    {ex.unitLabel} — {ex.title}
                  </option>
                ))}
              </select>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => void handleCopyCode()}
                  className="min-h-[40px] px-2.5 rounded-xl bg-white dark:bg-[#17243A] border border-slate-200 dark:border-[#293950] text-xs font-semibold text-slate-700 dark:text-[#F1F5F9] hover:dark:bg-[#111C2E] inline-flex items-center gap-1 active:scale-95"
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
                  onClick={() => loadExercise(activeExercise)}
                  aria-label="Reset code to starter"
                  className="min-h-[40px] px-2.5 rounded-xl bg-white dark:bg-[#17243A] border border-slate-200 dark:border-[#293950] text-xs font-semibold text-slate-700 dark:text-[#F1F5F9] hover:dark:bg-[#111C2E] inline-flex items-center gap-1 active:scale-95"
                >
                  <RotateCcw size={14} />
                  <span>Reset</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setCode('');
                    setStdout('');
                    setRunError(null);
                    setErrorLine(null);
                  }}
                  aria-label="Clear editor"
                  className="min-h-[40px] px-2.5 rounded-xl bg-white dark:bg-[#17243A] border border-slate-200 dark:border-[#293950] text-xs font-semibold text-slate-700 dark:text-[#F1F5F9] hover:dark:bg-[#111C2E] inline-flex items-center gap-1 active:scale-95"
                >
                  <Eraser size={14} />
                  <span>Clear</span>
                </button>
              </div>
            </div>

            {/* Browser Sandbox Limitations Info Banner */}
            <div
              role="note"
              className="rounded-2xl px-3.5 py-2.5 bg-blue-50/75 dark:bg-[#111C2E] border border-blue-200/70 dark:border-[#293950] flex items-start gap-2.5 text-[11px] sm:text-xs text-slate-600 dark:text-[#A7B4C7] leading-relaxed"
            >
              <Info
                size={15}
                className="text-[#0F2747] dark:text-[#73A8FF] shrink-0 mt-0.5"
              />
              <span>
                <strong className="font-semibold text-[#0F2747] dark:text-[#F1F5F9]">
                  Browser Sandbox:
                </strong>{' '}
                Python executes safely in isolated browser memory without running
                arbitrary OS or server commands or accessing server files.
              </span>
            </div>

            {/* Code Editor Card */}
            <section className="rounded-2xl overflow-hidden border border-slate-800/90 dark:border-[#293950] bg-[#0B1220] text-[#F1F5F9] shadow-sm">
              <div className="flex items-center justify-between px-3.5 py-2 bg-[#111C2E] border-b border-[#293950]">
                <span className="font-mono-code text-[11px] font-semibold text-[#73A8FF]">
                  main.py
                </span>
                <button
                  type="button"
                  onClick={() => setShowStdin((prev) => !prev)}
                  className="text-[11px] font-semibold text-amber-300 hover:underline"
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
                    placeholder="e.g. 25"
                    className="w-full p-2 rounded-lg bg-[#0B1220] border border-[#293950] font-mono-code text-xs text-[#F1F5F9] placeholder:text-[#A7B4C7]/60 focus:outline-none focus:ring-1 focus:ring-[#73A8FF]"
                  />
                </div>
              )}

              <div className="flex">
                {/* Line Numbers Gutter with Syntax Error Line Highlight */}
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
                  rows={Math.max(8, Math.min(18, codeLines.length + 1))}
                  aria-label="Python code editor"
                  placeholder="# Write your Python 3 code here..."
                  className="flex-1 min-w-0 p-3 bg-transparent font-mono-code text-[13px] leading-[1.6] text-[#F1F5F9] placeholder:text-[#A7B4C7]/55 focus:outline-none resize-y select-text"
                />
              </div>
            </section>

            {/* Run Code Button */}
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

            {/* Live Console Output */}
            <section className="bg-white dark:bg-[#17243A] rounded-2xl border border-slate-200/80 dark:border-[#293950] shadow-xs overflow-hidden">
              <div className="px-4 py-2.5 bg-[#F6F8FC] dark:bg-[#111C2E] border-b border-slate-100 dark:border-[#293950] flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-[#0F2747] dark:text-[#F1F5F9] flex items-center gap-1.5">
                  <Terminal size={14} className="dark:text-[#73A8FF]" />
                  <span>Console Output (stdout)</span>
                </span>
                {lastEngine && (
                  <span className="font-mono-code text-[10px] font-semibold text-slate-500 dark:text-[#A7B4C7]">
                    {lastEngine === 'pyodide'
                      ? 'Pyodide WebAssembly'
                      : 'Offline Fallback'}
                  </span>
                )}
              </div>

              <pre className="p-4 font-mono-code text-xs sm:text-[13px] leading-relaxed text-slate-800 dark:text-emerald-300 whitespace-pre-wrap min-h-[76px] select-text">
                {stdout
                  ? stdout
                  : runError
                    ? 'Execution halted with an error below.'
                    : 'Tap "Run Code" to see Python output here.'}
              </pre>
            </section>

            {/* Syntax / Runtime Error Panel + "Explain Error with AI" */}
            {runError && (
              <section
                role="alert"
                className="rounded-2xl p-4 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-bold text-rose-800 dark:text-rose-200">
                    <AlertTriangle size={16} className="shrink-0" />
                    <span>
                      Python Error
                      {errorLine ? ` (Line ${errorLine})` : ''}
                    </span>
                  </div>
                </div>

                {errorLine && codeLines[errorLine - 1] !== undefined && (
                  <div className="rounded-xl px-3 py-2 bg-rose-100/80 dark:bg-rose-900/40 font-mono-code text-xs text-rose-900 dark:text-rose-100 overflow-x-auto">
                    Line {errorLine}: {codeLines[errorLine - 1]}
                  </div>
                )}

                <pre className="font-mono-code text-xs text-rose-700 dark:text-rose-200 whitespace-pre-wrap break-words select-text">
                  {runError}
                </pre>

                <button
                  type="button"
                  disabled={explaining}
                  onClick={() => void handleExplainErrorWithAi()}
                  className="w-full min-h-[44px] rounded-xl bg-[#0F2747] dark:bg-[#19365F] text-white dark:text-[#F1F5F9] dark:border dark:border-[#335688] text-xs font-bold flex items-center justify-center gap-2 hover:bg-[#163661] dark:hover:bg-[#22477B] active:scale-[0.98] transition-all disabled:opacity-55"
                >
                  {explaining ? (
                    <Loader2 size={15} className="animate-spin" />
                  ) : (
                    <Sparkles size={15} />
                  )}
                  <span>
                    {explaining
                      ? 'Analyzing Error with AI...'
                      : 'Explain Error with AI'}
                  </span>
                </button>

                {explainError && (
                  <p className="text-xs text-rose-700 dark:text-rose-300">
                    {explainError}
                  </p>
                )}

                {aiExplanation && (
                  <div className="rounded-2xl p-4 bg-white dark:bg-[#17243A] border border-slate-200 dark:border-[#293950] space-y-3">
                    <div className="space-y-1">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-rose-600 dark:text-rose-400">
                        What Went Wrong
                      </p>
                      <p className="text-xs sm:text-sm text-slate-700 dark:text-[#F1F5F9] leading-relaxed">
                        {aiExplanation.whatWentWrong}
                      </p>
                    </div>

                    {aiExplanation.howToFix && (
                      <div className="space-y-1">
                        <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                          How to Fix
                        </p>
                        <p className="text-xs sm:text-sm text-slate-700 dark:text-[#F1F5F9] leading-relaxed">
                          {aiExplanation.howToFix}
                        </p>
                      </div>
                    )}

                    {aiExplanation.conceptTip && (
                      <p className="rounded-xl p-2.5 bg-[#F6F8FC] dark:bg-[#111C2E] border border-transparent dark:border-[#293950] text-xs text-slate-600 dark:text-[#A7B4C7]">
                        <strong className="text-[#0F2747] dark:text-[#73A8FF]">
                          Tip:{' '}
                        </strong>
                        {aiExplanation.conceptTip}
                      </p>
                    )}

                    {aiExplanation.correctedCode && (
                      <button
                        type="button"
                        onClick={() => {
                          setCode(aiExplanation.correctedCode);
                          setRunError(null);
                          setErrorLine(null);
                          setAiExplanation(null);
                        }}
                        className="w-full min-h-[42px] rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center justify-center gap-1.5 active:scale-[0.98]"
                      >
                        <Wrench size={14} />
                        <span>Apply Fix to Editor</span>
                      </button>
                    )}
                  </div>
                )}
              </section>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
