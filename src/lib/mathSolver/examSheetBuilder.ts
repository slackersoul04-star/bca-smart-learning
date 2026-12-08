import { BCA_MATH_BOOK, type BcaBookTopic } from '../../data/bcaMathBook';
import { formatTextbookMathString } from '../../components/mathSolver/TextbookMath';
import type { SolverOutcome } from './types';

export interface ExamSheetStep {
  numberLabel: string;
  title: string;
  explanation: string;
  lines: string[];
}

export interface ExamAnswerSheet {
  given: string[];
  formulaTheorem: string;
  steps: ExamSheetStep[];
  verification: string[];
  conclusion: string;
  examTip: string;
  bookTopic: BcaBookTopic | null;
}

export function findMatchingBookTopic(
  outcome: SolverOutcome,
  activeTab?: string
): BcaBookTopic | null {
  if (outcome.bookTopicId) {
    const exact = BCA_MATH_BOOK.find((t) => t.id === outcome.bookTopicId);
    if (exact) return exact;
  }

  const haystack = [
    outcome.classification ?? '',
    outcome.formula ?? '',
    outcome.finalAnswer ?? '',
    outcome.simplifiedForm ?? '',
    ...outcome.steps.map((s) => `${s.title} ${s.detail}`),
  ]
    .join(' ')
    .toLowerCase();

  let bestTopic: BcaBookTopic | null = null;
  let bestScore = 0;

  for (const topic of BCA_MATH_BOOK) {
    let score = 0;
    if (activeTab && topic.unit === activeTab) {
      score += 2;
    }
    for (const kw of topic.keywords) {
      if (haystack.includes(kw.toLowerCase())) {
        score += kw.length >= 6 ? 4 : 3;
      }
    }
    if (score > bestScore) {
      bestScore = score;
      bestTopic = topic;
    }
  }

  // Require at least one keyword hit (or unit match + keyword hit)
  if (bestScore >= 3) return bestTopic;

  // Fallback to first topic of the active FWU unit tab if user is on unit1-unit6
  if (activeTab && /^unit[1-6]$/.test(activeTab)) {
    return BCA_MATH_BOOK.find((t) => t.unit === activeTab) ?? null;
  }

  return null;
}

function deriveGivenLines(
  outcome: SolverOutcome,
  bookTopic: BcaBookTopic | null
): string[] {
  if (outcome.given && outcome.given.length > 0) {
    return outcome.given.map((g) => formatTextbookMathString(g));
  }

  const lines: string[] = [];
  if (outcome.classification) {
    lines.push(`Problem Type: ${outcome.classification}`);
  }
  if (outcome.simplifiedForm) {
    lines.push(`Given Expression / Form: ${formatTextbookMathString(outcome.simplifiedForm)}`);
  }

  const firstStep = outcome.steps[0];
  if (firstStep) {
    if (firstStep.math) {
      const splitFirst = firstStep.math
        .split(/\s*\|\s*|\s{3,}|\n+/)
        .map((x) => x.trim())
        .filter(Boolean);
      for (const item of splitFirst.slice(0, 3)) {
        const formatted = formatTextbookMathString(item);
        if (!lines.includes(formatted)) {
          lines.push(formatted);
        }
      }
    } else if (firstStep.detail) {
      lines.push(formatTextbookMathString(firstStep.detail));
    }
  }

  if (lines.length === 0 && bookTopic) {
    lines.push(`Topic: ${bookTopic.topicTitle}`);
  }

  return lines;
}

function addTeacherConnector(detail: string, idx: number, total: number): string {
  const cleaned = formatTextbookMathString(detail).trim();
  if (!cleaned) return '';

  // Avoid double connectors if already starting with one
  if (/^(first|now|next|substituting|simplifying|finally|therefore|thus|hence|let|counterexample|for\s+every|every|write|multiply|compute|subtract|assume|check)\b/i.test(cleaned)) {
    return cleaned;
  }

  const loweredFirst =
    cleaned.length > 1 && /[A-Z][a-z]/.test(cleaned.slice(0, 2))
      ? cleaned[0].toLowerCase() + cleaned.slice(1)
      : cleaned;

  if (idx === 0) {
    return `Let us begin: ${loweredFirst}`;
  }
  if (idx === total - 1 && total > 1) {
    return `Finally, ${loweredFirst}`;
  }
  const connectors = [
    'Now,',
    'Substituting the values,',
    'Simplifying further,',
    'Next,',
  ];
  const prefix = connectors[(idx - 1) % connectors.length];
  return `${prefix} ${loweredFirst}`;
}

function buildConclusionSentence(outcome: SolverOutcome): string {
  if (outcome.conclusion) {
    const c = formatTextbookMathString(outcome.conclusion.trim());
    if (/^Therefore\s*\(∴\)/i.test(c)) {
      return c;
    }
    if (c.startsWith('∴')) {
      return `Therefore (∴), ${c.slice(1).trim()}`;
    }
    return `Therefore (∴), ${c}`;
  }
  const ans = formatTextbookMathString(outcome.finalAnswer);
  const cls = outcome.classification?.toLowerCase() ?? '';

  if (cls.includes('quadratic')) {
    return `Therefore (∴), the required roots of the given quadratic equation are ${ans}.`;
  }
  if (cls.includes('linear equation')) {
    return `Therefore (∴), the solution of the linear equation is ${ans}.`;
  }
  if (cls.includes('derivative')) {
    return `Therefore (∴), the required derivative is ${ans}.`;
  }
  if (cls.includes('integral')) {
    return `Therefore (∴), the evaluated integral is ${ans}.`;
  }
  if (cls.includes('limit')) {
    return `Therefore (∴), the limiting value is ${ans}.`;
  }
  if (cls.includes('determinant') || cls.includes('inverse') || cls.includes('eigen')) {
    return `Therefore (∴), the required matrix result is ${ans}.`;
  }
  if (cls.includes('simplex') || cls.includes('lpp') || cls.includes('gradient')) {
    return `Therefore (∴), the optimal solution is ${ans}.`;
  }
  return `Therefore (∴), the required final answer is ${ans}.`;
}

export function buildExamAnswerSheet(
  outcome: SolverOutcome,
  activeTab?: string
): ExamAnswerSheet {
  const bookTopic = findMatchingBookTopic(outcome, activeTab);
  const given = deriveGivenLines(outcome, bookTopic);

  const rawFormula =
    outcome.theorem ??
    outcome.formula ??
    bookTopic?.definitionAndTheorem ??
    'Standard algebraic and analytical identities.';
  const formulaTheorem = formatTextbookMathString(rawFormula);

  const totalSteps = outcome.steps.length;
  const steps: ExamSheetStep[] = outcome.steps.map((s, idx) => {
    const rawLines = s.math
      ? s.math
          .split(/\s*\|\s*|\s{3,}|\n+/)
          .map((line) => line.trim())
          .filter(Boolean)
      : [];

    return {
      numberLabel: `Step ${idx + 1}`,
      title: formatTextbookMathString(s.title),
      explanation: addTeacherConnector(s.detail, idx, totalSteps),
      lines: rawLines,
    };
  });

  const conclusion = buildConclusionSentence(outcome);

  const examTip =
    outcome.examTip ??
    bookTopic?.examTip ??
    'Write every intermediate substitution clearly and double-check signs before concluding with ∴.';

  const rawVerif = (outcome as SolverOutcome & { verificationLines?: string[] })
    .verificationLines;
  const verification = Array.isArray(rawVerif)
    ? rawVerif.map((v) => formatTextbookMathString(v))
    : [];

  return {
    given,
    formulaTheorem,
    steps,
    verification,
    conclusion,
    examTip,
    bookTopic,
  };
}
