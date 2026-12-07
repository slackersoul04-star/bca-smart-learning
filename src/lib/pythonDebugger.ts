// 100% Offline Smart Python Error Explainer, 1-Tap Auto-Fixer,
// and Beginner-Friendly Line-by-Line Code Analyzer (Zero AI / Zero API keys).

import type { LineExplanation } from '../data/bcaPythonBook';

export interface PythonAutoFix {
  label: string;
  fixedCode: string;
  summary: string;
}

export interface PythonErrorDiagnosis {
  errorType: string;
  line: number | null;
  plainExplanation: string;
  howToFix: string;
  autoFix: PythonAutoFix | null;
}

const KNOWN_PYTHON_BUILTINS = [
  'print',
  'input',
  'range',
  'len',
  'int',
  'float',
  'str',
  'bool',
  'list',
  'tuple',
  'dict',
  'set',
  'sum',
  'min',
  'max',
  'abs',
  'round',
  'sorted',
  'enumerate',
  'zip',
  'map',
  'filter',
  'open',
  'type',
  'True',
  'False',
  'None',
];

function levenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  const dp: number[][] = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
    }
  }
  return dp[m][n];
}

function detectErrorType(errorMsg: string): string {
  const known = [
    'SyntaxError',
    'IndentationError',
    'NameError',
    'TypeError',
    'IndexError',
    'KeyError',
    'ZeroDivisionError',
    'ValueError',
    'FileNotFoundError',
    'AttributeError',
    'RuntimeError',
  ];
  for (const k of known) {
    if (errorMsg.includes(k)) return k;
  }
  return 'PythonError';
}

function collectDeclaredNames(code: string): string[] {
  const names = new Set<string>(KNOWN_PYTHON_BUILTINS);
  const lines = code.split('\n');
  for (const line of lines) {
    const assign = line.match(/^\s*([A-Za-z_]\w*)\s*=/);
    if (assign) names.add(assign[1]);
    const defM = line.match(/^\s*def\s+([A-Za-z_]\w*)\s*\(([^)]*)\)/);
    if (defM) {
      names.add(defM[1]);
      defM[2]
        .split(',')
        .map((p) => p.trim().replace(/^\*+/, '').split('=')[0].trim())
        .filter(Boolean)
        .forEach((p) => names.add(p));
    }
    const forM = line.match(/^\s*for\s+([A-Za-z_]\w*)\s+in\s+/);
    if (forM) names.add(forM[1]);
  }
  return Array.from(names);
}

function tryBuildAutoFix(
  errorType: string,
  errorMsg: string,
  code: string,
  errorLine: number | null
): PythonAutoFix | null {
  const lines = code.replace(/\r\n/g, '\n').split('\n');
  const idx = errorLine && errorLine >= 1 && errorLine <= lines.length ? errorLine - 1 : -1;

  // 1. Check IndentationError fixes
  if (errorType === 'IndentationError' && idx !== -1) {
    const cur = lines[idx];
    const trimmed = cur.trim();
    const curIndent = cur.match(/^ */)?.[0].length ?? 0;

    // Case A: errorLine points to the ':' header line whose next line lacks indentation
    if (trimmed.endsWith(':')) {
      const nextNonEmptyIdx = lines.findIndex((l, i) => i > idx && l.trim().length > 0);
      if (nextNonEmptyIdx !== -1) {
        const nextLine = lines[nextNonEmptyIdx];
        const nextIndent = nextLine.match(/^ */)?.[0].length ?? 0;
        if (nextIndent <= curIndent) {
          const nextLines = [...lines];
          nextLines[nextNonEmptyIdx] = ' '.repeat(curIndent + 4) + nextLine.trim();
          return {
            label: `Auto-Fix: Indent Line ${nextNonEmptyIdx + 1} by 4 spaces`,
            fixedCode: nextLines.join('\n'),
            summary: `Added 4-space indentation inside the block after line ${idx + 1}.`,
          };
        }
      }
    }

    // Case B: errorLine points directly to the mis-indented body line
    const prevNonEmptyIdx = (() => {
      for (let p = idx - 1; p >= 0; p--) {
        if (lines[p].trim()) return p;
      }
      return -1;
    })();
    if (prevNonEmptyIdx !== -1) {
      const prev = lines[prevNonEmptyIdx];
      const prevIndent = prev.match(/^ */)?.[0].length ?? 0;
      if (prev.trim().endsWith(':') && curIndent <= prevIndent) {
        const nextLines = [...lines];
        nextLines[idx] = ' '.repeat(prevIndent + 4) + trimmed;
        return {
          label: `Auto-Fix: Indent Line ${idx + 1} by 4 spaces`,
          fixedCode: nextLines.join('\n'),
          summary: `Added 4-space indentation inside the block after line ${prevNonEmptyIdx + 1}.`,
        };
      }
      if (curIndent > prevIndent) {
        const nextLines = [...lines];
        nextLines[idx] = ' '.repeat(prevIndent) + trimmed;
        return {
          label: `Auto-Fix: Align Line ${idx + 1} indentation`,
          fixedCode: nextLines.join('\n'),
          summary: `Aligned line ${idx + 1} to match the surrounding block indentation.`,
        };
      }
    }
  }

  // 2. Check SyntaxError common mistakes
  if (errorType === 'SyntaxError') {
    const targetIdx = idx !== -1 ? idx : lines.findIndex((l) => l.trim().length > 0);
    if (targetIdx !== -1) {
      const line = lines[targetIdx];
      const trimmed = line.trim();
      const indent = line.match(/^ */)?.[0] ?? '';

      // Python 2 print without parentheses: print "hello"
      const py2Print = trimmed.match(/^print\s+([^(=].+)$/);
      if (py2Print) {
        const nextLines = [...lines];
        nextLines[targetIdx] = `${indent}print(${py2Print[1].trim()})`;
        return {
          label: `Auto-Fix: Add print(...) parentheses`,
          fixedCode: nextLines.join('\n'),
          summary: 'Converted Python 2 style print statement into Python 3 print(...) call.',
        };
      }

      // Single '=' in if / elif / while condition instead of '=='
      const condEq = trimmed.match(/^(if|elif|while)\s+(.+?)\s*=\s*([^=].*?)(:?)$/);
      if (condEq && !trimmed.includes('==') && !trimmed.includes('!=') && !trimmed.includes('<=') && !trimmed.includes('>=')) {
        const nextLines = [...lines];
        nextLines[targetIdx] = `${indent}${condEq[1]} ${condEq[2]} == ${condEq[3]}:`;
        return {
          label: `Auto-Fix: Replace '=' with '==' in condition`,
          fixedCode: nextLines.join('\n'),
          summary: `Changed assignment '=' to equality comparison '==' on line ${targetIdx + 1}.`,
        };
      }

      // Missing colon ':' at end of block header
      if (
        /^(if\s+.+|elif\s+.+|else|for\s+.+\s+in\s+.+|while\s+.+|def\s+.+\)|class\s+.+|try|except.*|finally|with\s+.+)$/.test(
          trimmed
        ) &&
        !trimmed.endsWith(':')
      ) {
        const nextLines = [...lines];
        nextLines[targetIdx] = `${indent}${trimmed}:`;
        return {
          label: `Auto-Fix: Add missing ':' at end of Line ${targetIdx + 1}`,
          fixedCode: nextLines.join('\n'),
          summary: `Appended the required colon ':' to block header on line ${targetIdx + 1}.`,
        };
      }

      // Unclosed parentheses '(' without matching ')'
      const openParens = (trimmed.match(/\(/g) ?? []).length;
      const closeParens = (trimmed.match(/\)/g) ?? []).length;
      if (openParens > closeParens) {
        const nextLines = [...lines];
        nextLines[targetIdx] = line + ')'.repeat(openParens - closeParens);
        return {
          label: `Auto-Fix: Close missing ')' on Line ${targetIdx + 1}`,
          fixedCode: nextLines.join('\n'),
          summary: `Added missing closing parenthesis ')' on line ${targetIdx + 1}.`,
        };
      }

      // Unclosed double or single quote on line
      const dqCount = (trimmed.match(/(?<!\\)"/g) ?? []).length;
      if (dqCount % 2 === 1) {
        const nextLines = [...lines];
        nextLines[targetIdx] = line + '"';
        return {
          label: `Auto-Fix: Close unclosed '"' on Line ${targetIdx + 1}`,
          fixedCode: nextLines.join('\n'),
          summary: `Closed the missing double quote on line ${targetIdx + 1}.`,
        };
      }
      const sqCount = (trimmed.match(/(?<!\\)'/g) ?? []).length;
      if (sqCount % 2 === 1) {
        const nextLines = [...lines];
        nextLines[targetIdx] = line + "'";
        return {
          label: `Auto-Fix: Close unclosed "'" on Line ${targetIdx + 1}`,
          fixedCode: nextLines.join('\n'),
          summary: `Closed the missing single quote on line ${targetIdx + 1}.`,
        };
      }
    }
  }

  // 3. NameError: typo suggestion or missing variable initialization
  if (errorType === 'NameError') {
    const nameMatch = errorMsg.match(/name '([A-Za-z_]\w*)' is not defined/);
    if (nameMatch) {
      const badName = nameMatch[1];
      const candidates = collectDeclaredNames(code).filter((c) => c !== badName);
      let bestMatch: string | null = null;
      let bestDist = 3;
      for (const c of candidates) {
        const d = levenshtein(badName.toLowerCase(), c.toLowerCase());
        if (d < bestDist) {
          bestDist = d;
          bestMatch = c;
        }
      }
      if (bestMatch && idx !== -1) {
        const nextLines = [...lines];
        nextLines[idx] = nextLines[idx].replace(
          new RegExp(`\\b${badName}\\b`, 'g'),
          bestMatch
        );
        return {
          label: `Auto-Fix: Replace '${badName}' with '${bestMatch}'`,
          fixedCode: nextLines.join('\n'),
          summary: `Corrected misspelled identifier '${badName}' to '${bestMatch}' on line ${idx + 1}.`,
        };
      }
    }
  }

  // 4. ZeroDivisionError: wrap division line with safe check
  if (errorType === 'ZeroDivisionError' && idx !== -1) {
    const line = lines[idx];
    const indent = line.match(/^ */)?.[0] ?? '';
    const divMatch = line.trim().match(/^(.+?)\s*\/\/?\s*([A-Za-z_]\w*|\d+)(.*)$/);
    if (divMatch) {
      const divisor = divMatch[2];
      const nextLines = [...lines];
      if (divisor === '0') {
        nextLines[idx] = `${indent}print("Cannot divide by zero!")`;
        return {
          label: 'Auto-Fix: Guard against division by zero',
          fixedCode: nextLines.join('\n'),
          summary: 'Replaced literal / 0 division with a safe zero-division warning.',
        };
      }
      nextLines.splice(
        idx,
        1,
        `${indent}if ${divisor} != 0:`,
        `${indent}    ${line.trim()}`,
        `${indent}else:`,
        `${indent}    print("Error: divisor ${divisor} is zero")`
      );
      return {
        label: `Auto-Fix: Add 'if ${divisor} != 0:' safety guard`,
        fixedCode: nextLines.join('\n'),
        summary: `Wrapped division on line ${idx + 1} with an 'if ${divisor} != 0:' guard.`,
      };
    }
  }

  // 5. KeyError: switch dict["key"] to dict.get("key", None)
  if (errorType === 'KeyError' && idx !== -1) {
    const line = lines[idx];
    const keyMatch = line.match(/([A-Za-z_]\w*)\[(['"][^'"]+['"])\]/);
    if (keyMatch) {
      const nextLines = [...lines];
      nextLines[idx] = line.replace(
        keyMatch[0],
        `${keyMatch[1]}.get(${keyMatch[2]}, "Not Found")`
      );
      return {
        label: `Auto-Fix: Use ${keyMatch[1]}.get(...) safely`,
        fixedCode: nextLines.join('\n'),
        summary: `Replaced unsafe bracket lookup with .get(${keyMatch[2]}, "Not Found") to prevent KeyError.`,
      };
    }
  }

  // 6. TypeError on string + number concatenation
  if (errorType === 'TypeError' && idx !== -1 && errorMsg.includes('concatenate str')) {
    const line = lines[idx];
    const concatMatch = line.match(/(['"][^'"]*['"])\s*\+\s*([A-Za-z_]\w*|\d+)/);
    if (concatMatch) {
      const nextLines = [...lines];
      nextLines[idx] = line.replace(
        concatMatch[0],
        `${concatMatch[1]} + str(${concatMatch[2]})`
      );
      return {
        label: `Auto-Fix: Wrap '${concatMatch[2]}' with str()`,
        fixedCode: nextLines.join('\n'),
        summary: `Wrapped non-string operand with str(${concatMatch[2]}) so string concatenation succeeds.`,
      };
    }
  }

  // 7. IndexError on off-by-one arr[len(arr)]
  if (errorType === 'IndexError' && idx !== -1) {
    const line = lines[idx];
    const offByOne = line.match(/([A-Za-z_]\w*)\[len\(\1\)\]/);
    if (offByOne) {
      const nextLines = [...lines];
      nextLines[idx] = line.replace(offByOne[0], `${offByOne[1]}[len(${offByOne[1]}) - 1]`);
      return {
        label: `Auto-Fix: Use len(${offByOne[1]}) - 1 for last element`,
        fixedCode: nextLines.join('\n'),
        summary: 'Adjusted index to len(list) - 1 because Python list indices start at 0.',
      };
    }
  }

  return null;
}

export function explainAndFixPythonError(
  errorMsg: string,
  code: string,
  errorLine: number | null
): PythonErrorDiagnosis {
  const errorType = detectErrorType(errorMsg);
  const autoFix = tryBuildAutoFix(errorType, errorMsg, code, errorLine);

  switch (errorType) {
    case 'SyntaxError':
      return {
        errorType,
        line: errorLine,
        plainExplanation:
          'Python could not understand the grammar on this line. Common causes are a missing colon (:) after if/for/while/def, an unclosed quote or parenthesis, or writing "=" instead of "==" inside a condition.',
        howToFix:
          'Check the highlighted line for missing colons (:), matching parentheses (), and paired quotes (" or \').',
        autoFix,
      };
    case 'IndentationError':
      return {
        errorType,
        line: errorLine,
        plainExplanation:
          'Python uses indentation (leading spaces) to group statements inside if, loops, and functions. A line here is either missing spaces after a ":" header or has extra unexpected spaces.',
        howToFix:
          'Use a consistent 4 spaces for every statement inside an if, for, while, try, or def block.',
        autoFix,
      };
    case 'NameError':
      return {
        errorType,
        line: errorLine,
        plainExplanation:
          'You tried to use a variable or function name before creating it, or spelled its name slightly differently (remember Python is case-sensitive!).',
        howToFix:
          'Check spelling and capitalization, or assign a value to the variable before referencing it.',
        autoFix,
      };
    case 'TypeError':
      return {
        errorType,
        line: errorLine,
        plainExplanation:
          'An operation or function received incompatible data types—for example, joining a string and a number with "+", or passing the wrong number of arguments to a function.',
        howToFix:
          'Convert values to matching types with str(), int(), or float(), or verify function parameter counts.',
        autoFix,
      };
    case 'IndexError':
      return {
        errorType,
        line: errorLine,
        plainExplanation:
          'You tried to access a list or string position that does not exist. Remember: a list of length N has valid indices 0 through N - 1.',
        howToFix:
          'Verify your index is smaller than len(items), or check loop bounds like range(len(items)).',
        autoFix,
      };
    case 'KeyError':
      return {
        errorType,
        line: errorLine,
        plainExplanation:
          'The dictionary does not contain the key you asked for inside square brackets [...].',
        howToFix:
          'Use my_dict.get("key", default_value) instead of my_dict["key"] when a key might be missing.',
        autoFix,
      };
    case 'ZeroDivisionError':
      return {
        errorType,
        line: errorLine,
        plainExplanation:
          'Mathematics and Python do not allow dividing a number by 0 using /, //, or %.',
        howToFix:
          'Check that the denominator is not zero using "if divisor != 0:" before dividing, or handle it in try/except ZeroDivisionError.',
        autoFix,
      };
    case 'ValueError':
      return {
        errorType,
        line: errorLine,
        plainExplanation:
          'The type was right (e.g. a string), but its content cannot be converted—such as calling int("abc") on non-numeric text.',
        howToFix:
          'Validate user input or wrap int()/float() inside a try / except ValueError block.',
        autoFix,
      };
    case 'FileNotFoundError':
      return {
        errorType,
        line: errorLine,
        plainExplanation:
          'Python tried to open a file in read mode ("r"), but that file has not been created in memory yet.',
        howToFix:
          'Create the file first using with open("filename.txt", "w") as f:, or catch FileNotFoundError.',
        autoFix,
      };
    default:
      return {
        errorType,
        line: errorLine,
        plainExplanation: errorMsg,
        howToFix: 'Review the line highlighted above and test smaller pieces with print() statements.',
        autoFix,
      };
  }
}

function explainSingleLine(trimmed: string): string {
  if (trimmed.startsWith('#')) return `Comment explaining: ${trimmed.slice(1).trim()}.`;
  if (trimmed.startsWith('import ') || trimmed.startsWith('from ')) {
    return `Imports external/standard module tools (${trimmed}).`;
  }
  if (trimmed.startsWith('def ')) {
    return `Defines a reusable function block (${trimmed.slice(4, -1)}).`;
  }
  if (trimmed.startsWith('class ')) {
    return `Defines a class blueprint (${trimmed.slice(6, -1)}).`;
  }
  if (trimmed.startsWith('if ')) {
    return `Checks condition (${trimmed.slice(3, -1)}); executes indented lines if True.`;
  }
  if (trimmed.startsWith('elif ')) {
    return `Alternative condition (${trimmed.slice(5, -1)}) checked if previous branches were False.`;
  }
  if (trimmed === 'else:') {
    return 'Fallback branch executed when all preceding conditions are False.';
  }
  if (trimmed.startsWith('for ')) {
    return `Loops through each item in the sequence (${trimmed.slice(4, -1)}).`;
  }
  if (trimmed.startsWith('while ')) {
    return `Repeats indented block as long as (${trimmed.slice(6, -1)}) remains True.`;
  }
  if (trimmed.startsWith('with ')) {
    return `Opens a managed context (${trimmed.slice(5, -1)}) and closes it automatically.`;
  }
  if (trimmed === 'try:') return 'Starts a protected block to catch runtime exceptions safely.';
  if (trimmed.startsWith('except')) return 'Handles an exception raised inside the try block.';
  if (trimmed === 'finally:') return 'Runs cleanup code unconditionally whether an error occurred or not.';
  if (trimmed.startsWith('return')) return 'Sends the computed result back to the function caller.';
  if (trimmed.startsWith('print(')) return 'Displays formatted text or variable values on the output console.';
  if (trimmed === 'break') return 'Exits the current loop immediately.';
  if (trimmed === 'continue') return 'Skips the rest of the current iteration and continues to the next cycle.';
  if (trimmed === 'pass') return 'No-operation placeholder keeping the code block syntactically valid.';
  const assign = trimmed.match(/^([A-Za-z_][\w.,\s[\]]*)\s*(\+=|-=|\*=|\/=|%=|=)\s*(.+)$/);
  if (assign) {
    return `Evaluates (${assign[3]}) and stores/updates the result in ${assign[1].trim()}.`;
  }
  return `Executes expression or function call: ${trimmed}.`;
}

export function analyzeCustomPythonCode(code: string): {
  algorithmSteps: string[];
  lineExplanations: LineExplanation[];
} {
  const rawLines = code.replace(/\r\n/g, '\n').split('\n');
  const lineExplanations: LineExplanation[] = [];
  const steps: string[] = [];

  rawLines.forEach((raw, idx) => {
    const trimmed = raw.trim();
    if (!trimmed) return;
    lineExplanations.push({
      lineNumber: idx + 1,
      code: raw,
      explanation: explainSingleLine(trimmed),
    });
  });

  if (lineExplanations.some((l) => l.code.trim().startsWith('import '))) {
    steps.push('Import the required Python library modules at the top of the script.');
  }
  if (lineExplanations.some((l) => l.code.trim().startsWith('def '))) {
    steps.push('Define modular helper functions to encapsulate reusable logic.');
  }
  if (lineExplanations.some((l) => /^\s*(for|while)\s+/.test(l.code))) {
    steps.push('Use iterative loops to process items or repeat calculations.');
  }
  if (lineExplanations.some((l) => /^\s*if\s+/.test(l.code))) {
    steps.push('Apply conditional if/elif/else branching to evaluate decisions.');
  }
  if (lineExplanations.some((l) => l.code.trim().includes('print('))) {
    steps.push('Display the computed output cleanly on the console.');
  }
  if (steps.length === 0) {
    steps.push('Initialize variables and evaluate expressions sequentially line by line.');
  }

  return { algorithmSteps: steps, lineExplanations };
}
