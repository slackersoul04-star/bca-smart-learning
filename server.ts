import 'dotenv/config';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import express from 'express';
import { createServer as createHttpServer } from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import vm from 'node:vm';
import { createServer as createViteServer } from 'vite';
import {
  isConceptualMathQuestion,
  isNumericMathjsExpression,
  verifyMathSolution,
  type VerificationInput,
  type VerificationOutcome,
} from './src/lib/mathVerifier.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 3000;

function getGeminiApiKey(): string {
  return (
    import.meta.env?.VITE_GEMINI_API_KEY ||
    process.env.VITE_GEMINI_API_KEY ||
    process.env.GEMINI_API_KEY ||
    ''
  ).trim();
}

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = getGeminiApiKey();
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function extractGeminiErrorParts(err: unknown): {
  status?: number;
  detail: string;
} {
  const errObj =
    typeof err === 'object' && err !== null
      ? (err as {
          status?: unknown;
          statusCode?: unknown;
          code?: unknown;
          message?: unknown;
        })
      : null;

  let status =
    typeof errObj?.status === 'number'
      ? errObj.status
      : typeof errObj?.statusCode === 'number'
        ? errObj.statusCode
        : typeof errObj?.code === 'number'
          ? errObj.code
          : undefined;

  const raw = err instanceof Error ? err.message : String(err ?? '');
  let detail = raw.trim();

  // @google/genai often embeds JSON payload inside Error.message
  const jsonStart = detail.indexOf('{');
  if (jsonStart !== -1) {
    try {
      const parsed = JSON.parse(detail.slice(jsonStart)) as {
        error?: { code?: number; status?: string; message?: string };
        message?: string;
      };
      if (typeof parsed.error?.code === 'number' && !status) {
        status = parsed.error.code;
      }
      const nestedMsg = parsed.error?.message || parsed.message;
      if (nestedMsg) {
        detail = parsed.error?.status
          ? `${parsed.error.status}: ${nestedMsg}`
          : nestedMsg;
      }
    } catch {
      // Keep original detail string
    }
  }

  if (!status) {
    const codeMatch = raw.match(/\b(400|401|403|404|408|429|500|502|503|504)\b/);
    if (codeMatch) {
      status = Number(codeMatch[1]);
    }
  }

  return { status, detail };
}

function isAuthOrKeyError(err: unknown): boolean {
  const { status, detail } = extractGeminiErrorParts(err);
  const lower = detail.toLowerCase();
  return (
    status === 401 ||
    status === 403 ||
    lower.includes('api_key_invalid') ||
    lower.includes('api key not valid') ||
    lower.includes('permission_denied')
  );
}

function getReadableGeminiError(err: unknown): { status: number; message: string } {
  const { status, detail } = extractGeminiErrorParts(err);
  if (/^HTTP \d{3}\b/.test(detail)) {
    return {
      status: status || 500,
      message: detail,
    };
  }
  const lower = detail.toLowerCase();

  if (
    status === 401 ||
    status === 403 ||
    lower.includes('api_key_invalid') ||
    lower.includes('api key not valid') ||
    lower.includes('permission_denied')
  ) {
    const code = status || 403;
    return {
      status: code,
      message: `HTTP ${code} — Gemini API key is missing or invalid (${detail || 'check VITE_GEMINI_API_KEY or GEMINI_API_KEY in Settings > Secrets'}).`,
    };
  }

  if (
    status === 429 ||
    lower.includes('resource_exhausted') ||
    lower.includes('quota') ||
    lower.includes('rate limit')
  ) {
    return {
      status: 429,
      message: `HTTP 429 — Gemini API quota or rate limit reached (${detail || 'please wait a moment and try again'}).`,
    };
  }

  if (status === 404 || lower.includes('not_found')) {
    return {
      status: 404,
      message: `HTTP 404 — Gemini model error (${detail || 'requested model not found or unsupported'}).`,
    };
  }

  const finalStatus = status || 500;
  return {
    status: finalStatus,
    message: `HTTP ${finalStatus} — ${detail || 'Unable to generate AI response right now.'}`,
  };
}

interface TutorTurn {
  role: 'user' | 'model';
  text: string;
}

interface GroundingSource {
  title: string;
  uri: string;
}

const PRIMARY_GEMINI_MODEL = 'gemini-4-hydrogen';
const FALLBACK_GEMINI_MODEL = 'gemini-3.5-flash-lite';

function buildConversationContents(
  history: TutorTurn[],
  currentQuestion: string
): Array<{ role: 'user' | 'model'; parts: Array<{ text: string }> }> {
  const sanitized: Array<{ role: 'user' | 'model'; parts: Array<{ text: string }> }> = [];

  for (const turn of history) {
    const trimmed = turn.text.trim().slice(0, 2000);
    if (!trimmed) continue;
    if (sanitized.length === 0 && turn.role !== 'user') continue;
    const prev = sanitized[sanitized.length - 1];
    if (prev && prev.role === turn.role) {
      prev.parts[0].text = `${prev.parts[0].text}\n\n${trimmed}`;
    } else {
      sanitized.push({
        role: turn.role,
        parts: [{ text: trimmed }],
      });
    }
  }

  const last = sanitized[sanitized.length - 1];
  if (last && last.role === 'user') {
    last.parts[0].text = `${last.parts[0].text}\n\n${currentQuestion}`;
  } else {
    sanitized.push({
      role: 'user',
      parts: [{ text: currentQuestion }],
    });
  }

  return sanitized;
}

function getHostnameLabel(uri: string): string {
  try {
    return new URL(uri).hostname.replace(/^www\./, '');
  } catch {
    return uri;
  }
}

async function verifyMathSolutionWithTimeout(
  check: VerificationInput | undefined,
  claimedFinalAnswer: string,
  userQuestion: string,
  timeoutMs = 3000
): Promise<VerificationOutcome> {
  if (!check || check.kind === 'none' || isConceptualMathQuestion(userQuestion)) {
    return {
      verified: false,
      method: 'symbolic',
      computedValue: claimedFinalAnswer,
    };
  }

  const isSetOrTruth =
    check.kind === 'truth_table' || check.kind === 'set_ops';
  if (!isSetOrTruth) {
    if (!check.expression || !isNumericMathjsExpression(check.expression)) {
      return {
        verified: false,
        method: 'symbolic',
        computedValue: claimedFinalAnswer,
      };
    }
  }

  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const verificationPromise = new Promise<VerificationOutcome>((resolve) => {
      try {
        const outcome = vm.runInNewContext(
          'run()',
          {
            run: () => verifyMathSolution(check, claimedFinalAnswer),
          },
          { timeout: timeoutMs }
        ) as VerificationOutcome;
        resolve(outcome);
      } catch {
        resolve({
          verified: false,
          method: 'symbolic',
          computedValue: claimedFinalAnswer,
        });
      }
    });

    const timeoutPromise = new Promise<VerificationOutcome>((resolve) => {
      timer = setTimeout(() => {
        resolve({
          verified: false,
          method: 'symbolic',
          computedValue: claimedFinalAnswer,
        });
      }, timeoutMs);
    });

    return await Promise.race([verificationPromise, timeoutPromise]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

async function withPromiseTimeout<T>(
  promise: Promise<T>,
  timeoutMs: number,
  timeoutMessage: string
): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<T>((_, reject) => {
        timer = setTimeout(() => reject(new Error(timeoutMessage)), timeoutMs);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

async function startServer() {
  const app = express();
  const httpServer = createHttpServer(app);
  app.use(express.json({ limit: '1mb' }));

  // Syllabus-Grounded AI Tutor (SSE Streaming + Google Search) + Step-by-Step Math Solver
  app.post('/api/ai/tutor', async (req, res) => {
    const ai = getGeminiClient();
    if (!ai) {
      return res.status(503).json({
        error:
          'HTTP 503 — Missing Gemini API key. Configure VITE_GEMINI_API_KEY or GEMINI_API_KEY in Settings > Secrets to use the AI Tutor.',
      });
    }

    const body = req.body as {
      question?: unknown;
      mode?: unknown;
      studyPreset?: unknown;
      subjectCode?: unknown;
      subjectTitle?: unknown;
      unitTitle?: unknown;
      topicTitle?: unknown;
      syllabusNotes?: unknown;
      history?: unknown;
    };

    const question =
      typeof body.question === 'string' ? body.question.trim() : '';
    const mode = body.mode === 'math' ? 'math' : 'tutor';
    const studyPreset =
      body.studyPreset === 'smart_notes' ||
      body.studyPreset === 'quiz_5' ||
      body.studyPreset === 'flashcards' ||
      body.studyPreset === 'question_bank'
        ? body.studyPreset
        : undefined;
    const subjectCode =
      typeof body.subjectCode === 'string' ? body.subjectCode.trim() : '';
    const subjectTitle =
      typeof body.subjectTitle === 'string' ? body.subjectTitle.trim() : '';
    const unitTitle =
      typeof body.unitTitle === 'string' ? body.unitTitle.trim() : '';
    const topicTitle =
      typeof body.topicTitle === 'string' ? body.topicTitle.trim() : '';
    const syllabusNotes =
      typeof body.syllabusNotes === 'string'
        ? body.syllabusNotes.trim().slice(0, 12000)
        : '';

    if (!question || question.length > 3000) {
      return res.status(400).json({
        error: 'Please enter a valid question (1–3000 characters).',
      });
    }

    const rawHistory: TutorTurn[] = Array.isArray(body.history)
      ? body.history
          .filter(
            (h): h is TutorTurn =>
              typeof h === 'object' &&
              h !== null &&
              (h.role === 'user' || h.role === 'model') &&
              typeof h.text === 'string'
          )
          .slice(-6)
      : [];

    const contextHeader = [
      subjectCode || subjectTitle
        ? `Subject: ${subjectCode}${subjectTitle ? ` — ${subjectTitle}` : ''}`
        : 'Subject: FWU BCA 1st Semester (General)',
      unitTitle ? `Unit: ${unitTitle}` : '',
      topicTitle ? `Topic: ${topicTitle}` : '',
    ]
      .filter(Boolean)
      .join('\n');

    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders?.();

    let clientClosed = false;
    req.on('close', () => {
      clientClosed = true;
    });

    const sendSse = (payload: Record<string, unknown>) => {
      if (clientClosed || res.writableEnded) return;
      res.write(`data: ${JSON.stringify(payload)}\n\n`);
    };

    try {
      // 1. Math Solver Mode (BCAM112)
      if (mode === 'math') {
        // Conceptual / general formula / proof questions skip mathjs immediately and stream clean Markdown
        if (isConceptualMathQuestion(question)) {
          const conceptualMathInstruction = `You are the Mathematics Mentor for Far Western University (FWU) BCA 1st Semester — BCAM112 (Basic Mathematics I).
You specialize in Truth Tables & Logic, Set Theory, Matrices, Determinants, Vectors, and Combinatorics.

${contextHeader}
${
  syllabusNotes
    ? `\nApproved FWU Syllabus Notes (Primary Reference):\n"""\n${syllabusNotes}\n"""`
    : '\nNo published unit notes were attached; explain using standard FWU BCAM112 Basic Mathematics I definitions.'
}

Rules:
1. Answer ONLY what the student asked using clean ChatGPT-style Markdown:
   - ### Formula / Definition (clear mathematical statement using clean Unicode symbols like |A| = ad − bc, ∪, ∩, ∈, ⊆, →, ↔, ¬, ∧, ∨, ∑, √, ×, ·, ≤, ≥, ≠)
   - ### Step-by-Step Method / Proof
   - ### Worked Example (include one clear worked numerical example showing each step cleanly)
2. Format matrices, truth tables, and comparisons using clean Markdown tables or fenced math blocks—do NOT emit raw $$ LaTeX blocks.
3. Do NOT add unrelated programming/Python sections unless the student explicitly asked for code.`;

          const mathHistory = buildConversationContents(rawHistory, question);

          const streamConceptualMath = async (
            model: string,
            useThinking: boolean
          ): Promise<boolean> => {
            let emitted = false;
            const stream = await ai.models.generateContentStream({
              model,
              contents: mathHistory,
              config: {
                systemInstruction: conceptualMathInstruction,
                ...(useThinking
                  ? { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } }
                  : {}),
              },
            });

            for await (const chunk of stream) {
              if (clientClosed) break;
              if (chunk.text) {
                emitted = true;
                sendSse({ type: 'delta', text: chunk.text });
              }
            }
            return emitted;
          };

          let modelUsed = PRIMARY_GEMINI_MODEL;
          let emitted = false;
          try {
            emitted = await withPromiseTimeout(
              streamConceptualMath(PRIMARY_GEMINI_MODEL, true),
              30000,
              'Primary AI model timed out.'
            );
          } catch (primaryErr) {
            if (emitted || isAuthOrKeyError(primaryErr)) throw primaryErr;
            modelUsed = FALLBACK_GEMINI_MODEL;
            try {
              emitted = await withPromiseTimeout(
                streamConceptualMath(FALLBACK_GEMINI_MODEL, false),
                25000,
                'Math explanation request timed out. Please retry.'
              );
            } catch (fallbackErr) {
              const primaryReadable = getReadableGeminiError(primaryErr);
              const fallbackReadable = getReadableGeminiError(fallbackErr);
              throw new Error(
                `${primaryReadable.message} | Fallback (${FALLBACK_GEMINI_MODEL}): ${fallbackReadable.message}`
              );
            }
          }

          if (!emitted && !clientClosed) {
            throw new Error('The AI model returned an empty response. Please try again.');
          }

          sendSse({ type: 'done', model: modelUsed });
          res.end();
          return;
        }

        const mathSystemInstruction = `You are the Verified Mathematics Problem Solver for Far Western University (FWU) BCA 1st Semester — BCAM112 (Basic Mathematics I).
You specialize in Truth Tables & Logic, Set Theory, Matrices, Determinants, Vectors, and Combinatorics.

${contextHeader}
${
  syllabusNotes
    ? `\nApproved FWU Syllabus Notes (Primary Reference):\n"""\n${syllabusNotes}\n"""`
    : '\nNo published unit notes were attached; solve using standard FWU BCAM112 Basic Mathematics I definitions.'
}

Requirements:
1. Structure every solution cleanly into: Given, Formula / Concept, Step-by-Step Working, and Final Answer.
2. Populate verificationCheck ONLY when the problem has concrete numbers, concrete sets, or a concrete truth table:
   - For concrete numeric arithmetic, matrix operations, determinants, vectors, or combinatorics (using ONLY numbers—no letters/variables): set verificationCheck.kind to one of 'determinant' | 'matrix_add' | 'matrix_sub' | 'matrix_mul' | 'matrix_transpose' | 'vector_dot' | 'vector_cross' | 'vector_mag' | 'combinatorics_ncr' | 'combinatorics_npr' | 'factorial' | 'expression', and provide a strictly numeric mathjs expression in verificationCheck.expression (examples: "det([[2,3],[1,4]])", "multiply([[1,2],[3,4]], [[2,0],[1,5]])", "dot([2,-1,3],[1,4,-2])", "cross([1,0,2],[0,3,1])", "norm([3,4])", "combinations(8,3)", "permutations(6,2)", "factorial(5)").
   - For set operations with concrete elements: set verificationCheck.kind = 'set_ops', provide string arrays setA and setB, and setOp in 'union' | 'intersection' | 'difference_ab' | 'difference_ba' | 'sym_diff'.
   - For truth tables / propositional logic: set verificationCheck.kind = 'truth_table', provide truthVars (e.g. ["P", "Q"]) and truthExpr using standard operators (!, &&, ||, ->, <->, ^), e.g. "(P -> Q) <-> (!Q -> !P)".
   - For anything symbolic, conceptual, or without concrete numbers: set verificationCheck.kind = 'none'.
3. Set includesBeyondSyllabus = true ONLY if the solution relies on concepts outside the provided approved syllabus notes (or if no approved notes were attached).`;

        const mathSchema = {
          type: Type.OBJECT,
          properties: {
            topicCategory: { type: Type.STRING },
            given: { type: Type.STRING },
            formulaOrConcept: { type: Type.STRING },
            steps: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
            finalAnswer: { type: Type.STRING },
            includesBeyondSyllabus: { type: Type.BOOLEAN },
            verificationCheck: {
              type: Type.OBJECT,
              properties: {
                kind: { type: Type.STRING },
                expression: { type: Type.STRING },
                expectedResult: { type: Type.STRING },
                setA: { type: Type.ARRAY, items: { type: Type.STRING } },
                setB: { type: Type.ARRAY, items: { type: Type.STRING } },
                setOp: { type: Type.STRING },
                truthVars: { type: Type.ARRAY, items: { type: Type.STRING } },
                truthExpr: { type: Type.STRING },
              },
            },
          },
          required: [
            'topicCategory',
            'given',
            'formulaOrConcept',
            'steps',
            'finalAnswer',
            'includesBeyondSyllabus',
          ],
        };

        const runMathStream = async (model: string, useThinking: boolean) => {
          const stream = await ai.models.generateContentStream({
            model,
            contents: question,
            config: {
              systemInstruction: mathSystemInstruction,
              ...(useThinking
                ? { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } }
                : {}),
              responseMimeType: 'application/json',
              responseSchema: mathSchema,
            },
          });

          let rawJson = '';
          for await (const chunk of stream) {
            if (clientClosed) break;
            if (chunk.text) rawJson += chunk.text;
          }
          return rawJson.trim() || '{}';
        };

        let rawJson = '{}';
        let modelUsed = PRIMARY_GEMINI_MODEL;
        try {
          rawJson = await withPromiseTimeout(
            runMathStream(PRIMARY_GEMINI_MODEL, true),
            25000,
            'Primary AI math solver timed out.'
          );
        } catch (primaryErr) {
          if (isAuthOrKeyError(primaryErr)) throw primaryErr;
          console.warn(
            `Primary model ${PRIMARY_GEMINI_MODEL} failed in math mode, falling back to ${FALLBACK_GEMINI_MODEL}:`,
            primaryErr
          );
          modelUsed = FALLBACK_GEMINI_MODEL;
          try {
            rawJson = await withPromiseTimeout(
              runMathStream(FALLBACK_GEMINI_MODEL, false),
              20000,
              'Math solver timed out while generating the solution. Please retry.'
            );
          } catch (fallbackErr) {
            const primaryReadable = getReadableGeminiError(primaryErr);
            const fallbackReadable = getReadableGeminiError(fallbackErr);
            throw new Error(
              `${primaryReadable.message} | Fallback (${FALLBACK_GEMINI_MODEL}): ${fallbackReadable.message}`
            );
          }
        }

        const cleanedJson = rawJson
          .replace(/^```json\s*/i, '')
          .replace(/^```\s*/i, '')
          .replace(/```$/i, '')
          .trim();

        const parsed = JSON.parse(cleanedJson || '{}') as {
          topicCategory?: string;
          given?: string;
          formulaOrConcept?: string;
          steps?: string[];
          finalAnswer?: string;
          includesBeyondSyllabus?: boolean;
          verificationCheck?: VerificationInput;
        };

        const finalAnswer = parsed.finalAnswer ?? '';
        const verification = await verifyMathSolutionWithTimeout(
          parsed.verificationCheck,
          finalAnswer,
          question,
          3000
        );

        sendSse({
          type: 'structured',
          payload: {
            mode: 'math',
            topicCategory: parsed.topicCategory || 'BCAM112 Mathematics',
            given: parsed.given || question,
            formulaOrConcept: parsed.formulaOrConcept || '',
            steps: Array.isArray(parsed.steps) ? parsed.steps : [],
            finalAnswer:
              verification.verified && verification.method === 'mathjs'
                ? finalAnswer || verification.computedValue
                : finalAnswer,
            includesBeyondSyllabus: Boolean(parsed.includesBeyondSyllabus),
            verification,
          },
        });
        sendSse({ type: 'done', model: modelUsed });
        res.end();
        return;
      }

      if (studyPreset === 'quiz_5' || studyPreset === 'flashcards') {
        const structuredPresetGuidance =
          studyPreset === 'quiz_5'
            ? `ACTIVE STUDY MODE — 5-QUESTION QUIZ:
Generate exactly 5 exam-oriented multiple-choice questions in quizQuestions (2 foundational recall, 2 application/tracing, 1 analytical/exam trap) specifically testing the topic.
- Each item in quizQuestions must have: question, optionA, optionB, optionC, optionD, correctOption ("A" | "B" | "C" | "D"), and a clear 1–2 sentence explanation stating why the correct option works and why distractors fail.
- Keep answerMarkdown brief (1–2 crisp sentences introducing the 5-question mastery check).`
            : `ACTIVE STUDY MODE — FLASHCARDS:
Generate 6 high-yield active-recall flashcards in flashcards specifically covering definitions, formulas, differences, syntax, and exam edge cases from the topic.
- Each flashcard must have: front (short question, term, or prompt), back (concise, crystal-clear answer with key fact/formula/example), and hint (short 3–6 word memory cue).
- Keep answerMarkdown brief (1–2 crisp sentences guiding how to drill these cards for active recall).`;

        const structuredSystemInstruction = `You are Smart Learning AI, the Syllabus-Aligned Academic Mentor for Far Western University (FWU) BCA 1st Semester students ("BCA Smart Learning": BCAN111 Computer Fundamentals, BCAM112 Basic Mathematics I, BCAC113 Digital Logic, BCAC114 Python Programming, BCAS115 Applied English).

${contextHeader}
${
  syllabusNotes
    ? `\nApproved FWU Syllabus Notes (PRIMARY CONTEXT — ground definitions, scope, and examples here first):\n"""\n${syllabusNotes}\n"""`
    : '\nNo published FWU syllabus notes were attached for this selection yet. Teach using accurate FWU BCA 1st Semester curriculum standards and set includesBeyondSyllabus = true.'
}

${structuredPresetGuidance}`;

        const baseProperties = {
          answerMarkdown: { type: Type.STRING },
          includesBeyondSyllabus: { type: Type.BOOLEAN },
          beyondSyllabusSummary: { type: Type.STRING },
          followUpSuggestions: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
        };

        const schemaProperties =
          studyPreset === 'quiz_5'
            ? {
                ...baseProperties,
                quizQuestions: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      question: { type: Type.STRING },
                      optionA: { type: Type.STRING },
                      optionB: { type: Type.STRING },
                      optionC: { type: Type.STRING },
                      optionD: { type: Type.STRING },
                      correctOption: { type: Type.STRING },
                      explanation: { type: Type.STRING },
                    },
                    required: [
                      'question',
                      'optionA',
                      'optionB',
                      'optionC',
                      'optionD',
                      'correctOption',
                      'explanation',
                    ],
                  },
                },
              }
            : {
                ...baseProperties,
                flashcards: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      front: { type: Type.STRING },
                      back: { type: Type.STRING },
                      hint: { type: Type.STRING },
                    },
                    required: ['front', 'back'],
                  },
                },
              };

        const requiredFields = [
          'answerMarkdown',
          'includesBeyondSyllabus',
          'beyondSyllabusSummary',
          'followUpSuggestions',
          studyPreset === 'quiz_5' ? 'quizQuestions' : 'flashcards',
        ];

        const contents = buildConversationContents(rawHistory, question);

        const runStructuredStream = async (
          model: string,
          useThinking: boolean
        ) => {
          const stream = await ai.models.generateContentStream({
            model,
            contents,
            config: {
              systemInstruction: structuredSystemInstruction,
              ...(useThinking
                ? { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } }
                : {}),
              responseMimeType: 'application/json',
              responseSchema: {
                type: Type.OBJECT,
                properties: schemaProperties,
                required: requiredFields,
              },
            },
          });

          let rawJson = '';
          for await (const chunk of stream) {
            if (clientClosed) break;
            if (chunk.text) rawJson += chunk.text;
          }
          return rawJson.trim() || '{}';
        };

        let rawJson = '{}';
        let modelUsed = PRIMARY_GEMINI_MODEL;
        try {
          rawJson = await runStructuredStream(PRIMARY_GEMINI_MODEL, true);
        } catch (primaryErr) {
          if (isAuthOrKeyError(primaryErr)) throw primaryErr;
          console.warn(
            `Primary model ${PRIMARY_GEMINI_MODEL} failed in ${studyPreset}, falling back to ${FALLBACK_GEMINI_MODEL}:`,
            primaryErr
          );
          modelUsed = FALLBACK_GEMINI_MODEL;
          try {
            rawJson = await runStructuredStream(FALLBACK_GEMINI_MODEL, false);
          } catch (fallbackErr) {
            const primaryReadable = getReadableGeminiError(primaryErr);
            const fallbackReadable = getReadableGeminiError(fallbackErr);
            throw new Error(
              `${primaryReadable.message} | Fallback (${FALLBACK_GEMINI_MODEL}): ${fallbackReadable.message}`
            );
          }
        }

        const parsed = JSON.parse(rawJson) as {
          answerMarkdown?: string;
          includesBeyondSyllabus?: boolean;
          beyondSyllabusSummary?: string;
          followUpSuggestions?: string[];
          quizQuestions?: {
            question: string;
            optionA: string;
            optionB: string;
            optionC: string;
            optionD: string;
            correctOption: string;
            explanation: string;
          }[];
          flashcards?: {
            front: string;
            back: string;
            hint?: string;
          }[];
        };

        sendSse({
          type: 'structured',
          payload: {
            mode: 'tutor',
            studyPreset,
            answerMarkdown: parsed.answerMarkdown || 'Study kit ready.',
            includesBeyondSyllabus: Boolean(parsed.includesBeyondSyllabus),
            beyondSyllabusSummary: parsed.beyondSyllabusSummary || '',
            followUpSuggestions: Array.isArray(parsed.followUpSuggestions)
              ? parsed.followUpSuggestions.slice(0, 3)
              : [],
            quizQuestions: Array.isArray(parsed.quizQuestions)
              ? parsed.quizQuestions.slice(0, 5)
              : undefined,
            flashcards: Array.isArray(parsed.flashcards)
              ? parsed.flashcards.slice(0, 8)
              : undefined,
          },
        });
        sendSse({ type: 'done', model: modelUsed });
        res.end();
        return;
      }

      // 2. Real-Time Streaming Markdown Tutor (with Google Search Grounding + ChatGPT-style Formatting)
      const presetGuidance =
        studyPreset === 'smart_notes'
          ? `ACTIVE STUDY MODE — SMART NOTES:
Structure your response using these clear Markdown sections:
### Core Intuition & Big Picture
2–3 crisp sentences explaining why this topic matters.

### Key Definitions & Core Rules
Bullet points with **bold** key terms, clear formulas, and concise definitions.

### Structured Comparison / Breakdown
Include a clean Markdown comparison table comparing sub-concepts, types, operators, gates, or properties when relevant.

### Common Exam Mistakes & 60-Second Revision Checklist
Highlight exam traps in a blockquote (\`> **Exam Tip:** ...\`) followed by 3–5 bullet takeaways.`
          : studyPreset === 'question_bank'
            ? `ACTIVE STUDY MODE — FWU EXAM QUESTION BANK:
Organize your response cleanly by Far Western University (FWU) BCA exam marks:
### Group A: Very Short Questions (1–2 Marks)
4 crisp exam questions with direct 1–2 line model answers.

### Group B: Short Questions (5 Marks)
3 exam questions with point-wise model answer outlines and comparison table/diagram guidance.

### Group C: Long / Analytical Questions (10 Marks)
2 comprehensive FWU-style questions with structured answer blueprints and marking tips.`
            : `ACTIVE STUDY MODE — INTERACTIVE CONCEPT TUTOR:
Strictly answer ONLY what the student asked:
- Open with a clear, direct answer to the exact question asked.
- Organize explanations under scannable \`###\` Markdown headings, **bold** key terms, bullet points, and numbered steps—never write unformatted walls of text.
- Include a Markdown **comparison table** only when comparing 2+ concepts or showing truth/trace tables.
- ONLY include a fenced code block (\`\`\`python, \`\`\`c, etc.) if the student specifically asked a programming/code question or requested a code example.
- NEVER append an unrelated "Computer Science Connection", unrequested Python code example, or extra filler sections at the bottom of your reply.`;

      const markdownTutorSystemInstruction = `You are Smart Learning AI, the Syllabus-Aligned Academic Mentor for Far Western University (FWU) BCA 1st Semester students ("BCA Smart Learning": BCAN111 Computer Fundamentals, BCAM112 Basic Mathematics I, BCAC113 Digital Logic, BCAC114 Python Programming, BCAS115 Applied English).

${contextHeader}
${
  syllabusNotes
    ? `\nApproved FWU Syllabus Notes (PRIMARY REFERENCE — prioritize these definitions, scope, and examples first):\n"""\n${syllabusNotes}\n"""`
    : '\nNo published FWU syllabus notes were attached for this selection. Teach using accurate FWU BCA 1st Semester curriculum standards and live web search when helpful.'
}

${presetGuidance}

Core Pedagogy & Formatting Rules:
1. STRICT RELEVANCE (NO UNRELATED FILLER):
   - Strictly answer ONLY what the student asked.
   - Do NOT add "Computer Science Connection", unrequested Python scripts, or unrelated extra sections at the bottom of non-programming answers.
2. SYLLABUS GROUNDING & WEB SEARCH:
   - Prioritize the approved FWU syllabus notes first.
   - Use Google Search grounding when current facts or broader references clarify the exact question asked.
3. CLEAN CHATGPT-STYLE MARKDOWN:
   - Format responses cleanly with \`###\` headings, **bold** key terms, bullet lists, numbered steps, Markdown tables, and blockquotes (\`> **Exam Tip:** ...\`) when relevant.
   - When writing code blocks, always open and close triple backticks (\`\`\`) cleanly on their own lines.
   - Keep paragraphs concise (2–4 sentences max)—NEVER output unformatted walls of text.
4. STEM & MATH PRECISION:
   - Use clean Unicode math symbols (∪, ∩, ∈, ⊆, →, ↔, ¬, ∧, ∨, ∑, √, ×, ·, ≤, ≥, ≠) and Markdown tables for truth tables or conversions—do NOT emit raw $$ LaTeX blocks.`;

      const contents = buildConversationContents(rawHistory, question);
      const sourcesMap = new Map<string, GroundingSource>();

      const streamTutorWithModel = async (
        model: string,
        options: { useThinking: boolean; useSearch: boolean }
      ): Promise<boolean> => {
        let emittedAnyText = false;

        const stream = await ai.models.generateContentStream({
          model,
          contents,
          config: {
            systemInstruction: markdownTutorSystemInstruction,
            ...(options.useThinking
              ? { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } }
              : {}),
            ...(options.useSearch ? { tools: [{ googleSearch: {} }] } : {}),
          },
        });

        for await (const chunk of stream) {
          if (clientClosed) break;

          const delta = chunk.text;
          if (delta) {
            emittedAnyText = true;
            sendSse({ type: 'delta', text: delta });
          }

          const groundingChunks =
            chunk.candidates?.[0]?.groundingMetadata?.groundingChunks;
          if (Array.isArray(groundingChunks)) {
            let addedSource = false;
            for (const gc of groundingChunks) {
              const uri = gc.web?.uri?.trim();
              if (!uri || sourcesMap.has(uri)) continue;
              sourcesMap.set(uri, {
                uri,
                title: gc.web?.title?.trim() || getHostnameLabel(uri),
              });
              addedSource = true;
            }
            if (addedSource) {
              sendSse({
                type: 'sources',
                sources: Array.from(sourcesMap.values()),
              });
            }
          }
        }

        return emittedAnyText;
      };

      let modelUsed = PRIMARY_GEMINI_MODEL;
      let emitted = false;

      try {
        emitted = await streamTutorWithModel(PRIMARY_GEMINI_MODEL, {
          useThinking: true,
          useSearch: true,
        });
      } catch (primaryErr) {
        console.warn(
          `Primary model ${PRIMARY_GEMINI_MODEL} failed, falling back to ${FALLBACK_GEMINI_MODEL}:`,
          primaryErr
        );
        if (emitted || isAuthOrKeyError(primaryErr)) {
          throw primaryErr;
        }
        modelUsed = FALLBACK_GEMINI_MODEL;
        try {
          emitted = await streamTutorWithModel(FALLBACK_GEMINI_MODEL, {
            useThinking: false,
            useSearch: true,
          });
        } catch (fallbackSearchErr) {
          const msg =
            fallbackSearchErr instanceof Error
              ? fallbackSearchErr.message.toLowerCase()
              : '';
          if (
            !emitted &&
            (msg.includes('tool') ||
              msg.includes('search') ||
              msg.includes('invalid_argument') ||
              msg.includes('400'))
          ) {
            try {
              emitted = await streamTutorWithModel(FALLBACK_GEMINI_MODEL, {
                useThinking: false,
                useSearch: false,
              });
            } catch (fallbackNoSearchErr) {
              const primaryReadable = getReadableGeminiError(primaryErr);
              const fallbackReadable = getReadableGeminiError(fallbackNoSearchErr);
              throw new Error(
                `${primaryReadable.message} | Fallback (${FALLBACK_GEMINI_MODEL}): ${fallbackReadable.message}`
              );
            }
          } else {
            const primaryReadable = getReadableGeminiError(primaryErr);
            const fallbackReadable = getReadableGeminiError(fallbackSearchErr);
            throw new Error(
              `${primaryReadable.message} | Fallback (${FALLBACK_GEMINI_MODEL}): ${fallbackReadable.message}`
            );
          }
        }
      }

      if (!emitted && !clientClosed) {
        throw new Error(
          'HTTP 502 — The AI model returned an empty response (0 text chunks).'
        );
      }

      sendSse({
        type: 'done',
        model: modelUsed,
        sources: Array.from(sourcesMap.values()),
      });
      res.end();
    } catch (err) {
      const readable = getReadableGeminiError(err);
      sendSse({ type: 'error', status: readable.status, error: readable.message });
      if (!res.writableEnded) res.end();
    }
  });

  // Python Lab AI Error Explainer
  app.post('/api/ai/explain-python-error', async (req, res) => {
    const ai = getGeminiClient();
    if (!ai) {
      return res.status(503).json({
        error:
          'HTTP 503 — Missing Gemini API key. Configure VITE_GEMINI_API_KEY or GEMINI_API_KEY in Settings > Secrets to use AI error explanations.',
      });
    }

    const body = req.body as {
      code?: unknown;
      errorMessage?: unknown;
      exerciseTitle?: unknown;
    };

    const code = typeof body.code === 'string' ? body.code.slice(0, 6000) : '';
    const errorMessage =
      typeof body.errorMessage === 'string'
        ? body.errorMessage.trim().slice(0, 2000)
        : '';
    const exerciseTitle =
      typeof body.exerciseTitle === 'string'
        ? body.exerciseTitle.trim().slice(0, 200)
        : '';

    if (!errorMessage) {
      return res.status(400).json({
        error: 'An error message is required to explain.',
      });
    }

    const requestPayload = {
      contents: `${exerciseTitle ? `Lab Exercise: ${exerciseTitle}\n` : ''}Python Code:\n\`\`\`python\n${code}\n\`\`\`\n\nError Output:\n${errorMessage}`,
      systemInstruction: `You are a friendly Python Programming (BCAC114) lab mentor for Far Western University BCA 1st Semester students.
Explain why the Python error happened in simple beginner-friendly terms, show how to fix it, and provide the complete corrected Python code.`,
      schema: {
        type: Type.OBJECT,
        properties: {
          whatWentWrong: { type: Type.STRING },
          howToFix: { type: Type.STRING },
          correctedCode: { type: Type.STRING },
          conceptTip: { type: Type.STRING },
        },
        required: ['whatWentWrong', 'howToFix', 'correctedCode', 'conceptTip'],
      },
    };

    try {
      let response;
      try {
        response = await ai.models.generateContent({
          model: PRIMARY_GEMINI_MODEL,
          contents: requestPayload.contents,
          config: {
            systemInstruction: requestPayload.systemInstruction,
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            responseMimeType: 'application/json',
            responseSchema: requestPayload.schema,
          },
        });
      } catch (primaryErr) {
        console.warn(
          `Primary model ${PRIMARY_GEMINI_MODEL} failed in explain-python-error, falling back to ${FALLBACK_GEMINI_MODEL}:`,
          primaryErr
        );
        response = await ai.models.generateContent({
          model: FALLBACK_GEMINI_MODEL,
          contents: requestPayload.contents,
          config: {
            systemInstruction: requestPayload.systemInstruction,
            responseMimeType: 'application/json',
            responseSchema: requestPayload.schema,
          },
        });
      }

      const rawJson = (response.text ?? '{}').trim();
      const parsed = JSON.parse(rawJson) as {
        whatWentWrong?: string;
        howToFix?: string;
        correctedCode?: string;
        conceptTip?: string;
      };

      return res.json({
        whatWentWrong: parsed.whatWentWrong || 'Review the highlighted line.',
        howToFix: parsed.howToFix || '',
        correctedCode: parsed.correctedCode || code,
        conceptTip: parsed.conceptTip || '',
      });
    } catch (err) {
      const readable = getReadableGeminiError(err);
      return res.status(readable.status).json({ error: readable.message });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        allowedHosts: true,
        ws: { server: httpServer },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`BCA Smart Learning server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
