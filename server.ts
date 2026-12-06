import 'dotenv/config';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { verifyMathSolution } from './src/lib/mathVerifier.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 3000;

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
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

function getReadableGeminiError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  const lower = raw.toLowerCase();

  if (lower.includes('api_key_invalid') || lower.includes('permission_denied')) {
    return {
      status: 403,
      message:
        'Gemini API key is missing or invalid. Check GEMINI_API_KEY in Settings > Secrets.',
    };
  }
  if (lower.includes('resource_exhausted') || lower.includes('429')) {
    return {
      status: 429,
      message:
        'AI request quota reached temporarily. Please wait a moment and try again.',
    };
  }
  return {
    status: 500,
    message: raw || 'Unable to generate AI response right now.',
  };
}

interface TutorTurn {
  role: 'user' | 'model';
  text: string;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  // Syllabus-Grounded AI Tutor + Step-by-Step Math Solver
  app.post('/api/ai/tutor', async (req, res) => {
    const ai = getGeminiClient();
    if (!ai) {
      return res.status(503).json({
        error:
          'GEMINI_API_KEY is not configured. Add it in Settings > Secrets to use the AI Tutor.',
      });
    }

    const body = req.body as {
      question?: unknown;
      mode?: unknown;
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

    try {
      if (mode === 'math') {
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
2. Always populate verificationCheck accurately so the server can double-check arithmetic, matrix operations, determinants, vectors, combinatorics, set operations, or truth tables deterministically:
   - For arithmetic, matrix operations, determinants, vectors, or combinatorics: set verificationCheck.kind to one of 'determinant' | 'matrix_add' | 'matrix_sub' | 'matrix_mul' | 'matrix_transpose' | 'vector_dot' | 'vector_cross' | 'vector_mag' | 'combinatorics_ncr' | 'combinatorics_npr' | 'factorial' | 'expression', and provide an exact mathjs-compatible expression in verificationCheck.expression (examples: "det([[2,3],[1,4]])", "multiply([[1,2],[3,4]], [[2,0],[1,5]])", "dot([2,-1,3],[1,4,-2])", "cross([1,0,2],[0,3,1])", "norm([3,4])", "combinations(8,3)", "permutations(6,2)", "factorial(5)").
   - For set operations: set verificationCheck.kind = 'set_ops', provide string arrays setA and setB, and setOp in 'union' | 'intersection' | 'difference_ab' | 'difference_ba' | 'sym_diff'.
   - For truth tables / propositional logic: set verificationCheck.kind = 'truth_table', provide truthVars (e.g. ["P", "Q"]) and truthExpr using standard operators (!, &&, ||, ->, <->, ^), e.g. "(P -> Q) <-> (!Q -> !P)".
   - Only use verificationCheck.kind = 'none' for purely conceptual or proof problems with no numeric/matrix/set/truth-table computation.
3. Set includesBeyondSyllabus = true ONLY if the solution relies on concepts outside the provided approved syllabus notes (or if no approved notes were attached).`;

        const response = await ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: question,
          config: {
            systemInstruction: mathSystemInstruction,
            thinkingConfig: { thinkingLevel: ThinkingLevel.HIGH },
            responseMimeType: 'application/json',
            responseSchema: {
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
            },
          },
        });

        const rawJson = (response.text ?? '{}').trim();
        const parsed = JSON.parse(rawJson) as {
          topicCategory?: string;
          given?: string;
          formulaOrConcept?: string;
          steps?: string[];
          finalAnswer?: string;
          includesBeyondSyllabus?: boolean;
          verificationCheck?: {
            kind: string;
            expression?: string;
            expectedResult?: string;
            setA?: string[];
            setB?: string[];
            setOp?: string;
            truthVars?: string[];
            truthExpr?: string;
          };
        };

        const finalAnswer = parsed.finalAnswer ?? '';
        const verification = verifyMathSolution(
          parsed.verificationCheck,
          finalAnswer
        );

        return res.json({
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
        });
      }

      // Syllabus-Grounded AI Tutor Mode
      const tutorSystemInstruction = `You are the Syllabus-Grounded AI Tutor for Far Western University (FWU) BCA 1st Semester students ("BCA Smart Learning").

${contextHeader}
${
  syllabusNotes
    ? `\nApproved FWU Syllabus Notes (PRIMARY CONTEXT — prioritize this above all else):\n"""\n${syllabusNotes}\n"""`
    : '\nNo published FWU syllabus notes were found for this specific selection yet. Use accurate FWU BCA 1st Semester academic knowledge and mark includesBeyondSyllabus = true.'
}

Strict Teaching Rules:
1. Prioritize the approved FWU syllabus notes first whenever answering.
2. Whenever you introduce concepts, formulas, terminology, or details outside the approved syllabus notes above (or when no notes were provided), set includesBeyondSyllabus = true and briefly state what supplementary material was added in beyondSyllabusSummary. If your answer stays strictly grounded in the approved notes, set includesBeyondSyllabus = false and beyondSyllabusSummary = "".
3. Explain difficult concepts step-by-step in simple, encouraging language for 1st-semester undergraduate students.
4. Always connect concepts to practical Computer Science examples (using Python, binary/logic, memory, or IT systems when relevant) in csExample or inside answerMarkdown.
5. Format answerMarkdown cleanly with short headings, bullet points, bold key terms, and fenced code blocks where helpful.`;

      const historyText =
        rawHistory.length > 0
          ? `Recent Conversation:\n${rawHistory
              .map(
                (t) =>
                  `${t.role === 'user' ? 'Student' : 'Tutor'}: ${t.text.slice(0, 800)}`
              )
              .join('\n')}\n\n`
          : '';

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `${historyText}Student Request:\n${question}`,
        config: {
          systemInstruction: tutorSystemInstruction,
          thinkingConfig: { thinkingLevel: ThinkingLevel.MEDIUM },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              answerMarkdown: { type: Type.STRING },
              includesBeyondSyllabus: { type: Type.BOOLEAN },
              beyondSyllabusSummary: { type: Type.STRING },
              csExample: { type: Type.STRING },
              followUpSuggestions: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
            },
            required: [
              'answerMarkdown',
              'includesBeyondSyllabus',
              'beyondSyllabusSummary',
              'csExample',
              'followUpSuggestions',
            ],
          },
        },
      });

      const rawJson = (response.text ?? '{}').trim();
      const parsed = JSON.parse(rawJson) as {
        answerMarkdown?: string;
        includesBeyondSyllabus?: boolean;
        beyondSyllabusSummary?: string;
        csExample?: string;
        followUpSuggestions?: string[];
      };

      return res.json({
        mode: 'tutor',
        answerMarkdown: parsed.answerMarkdown || 'No response generated.',
        includesBeyondSyllabus: Boolean(parsed.includesBeyondSyllabus),
        beyondSyllabusSummary: parsed.beyondSyllabusSummary || '',
        csExample: parsed.csExample || '',
        followUpSuggestions: Array.isArray(parsed.followUpSuggestions)
          ? parsed.followUpSuggestions.slice(0, 3)
          : [],
      });
    } catch (err) {
      const readable = getReadableGeminiError(err);
      return res.status(readable.status).json({ error: readable.message });
    }
  });

  // Python Lab AI Error Explainer
  app.post('/api/ai/explain-python-error', async (req, res) => {
    const ai = getGeminiClient();
    if (!ai) {
      return res.status(503).json({
        error:
          'GEMINI_API_KEY is not configured. Add it in Settings > Secrets to use AI error explanations.',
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

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `${exerciseTitle ? `Lab Exercise: ${exerciseTitle}\n` : ''}Python Code:\n\`\`\`python\n${code}\n\`\`\`\n\nError Output:\n${errorMessage}`,
        config: {
          systemInstruction: `You are a friendly Python Programming (BCAC114) lab mentor for Far Western University BCA 1st Semester students.
Explain why the Python error happened in simple beginner-friendly terms, show how to fix it, and provide the complete corrected Python code.`,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              whatWentWrong: { type: Type.STRING },
              howToFix: { type: Type.STRING },
              correctedCode: { type: Type.STRING },
              conceptTip: { type: Type.STRING },
            },
            required: ['whatWentWrong', 'howToFix', 'correctedCode', 'conceptTip'],
          },
        },
      });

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
      server: { middlewareMode: true },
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

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`BCA Smart Learning server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
