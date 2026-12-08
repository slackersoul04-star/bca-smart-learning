import {
  CheckCircle2,
  ClipboardList,
  Code2,
  Edit3,
  FileText,
  Layers,
  Plus,
  Trash2,
  Upload,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import {
  normalizeSupabaseError,
  useQuizzes,
} from '../hooks/useAcademicData';
import { getSubjectVisual } from '../lib/subjectVisuals';
import { supabase } from '../lib/supabase';
import type {
  QuestionOptionKey,
  QuizCategoryType,
  QuizItem,
  Subject,
  Unit,
} from '../types/academic';
import { publishAppNotification } from '../utils/pushNotifications';

interface AdminQuizManagerProps {
  orderedSubjects: Subject[];
  units: Unit[];
  onFeedback: (
    feedback: { type: 'success' | 'error'; message: string } | null
  ) => void;
}

const QUIZ_TYPES: {
  id: QuizCategoryType;
  label: string;
  shortDesc: string;
}[] = [
  { id: 'unit_mcq', label: 'Unit MCQ Quiz', shortDesc: 'Unit A/B/C/D' },
  { id: 'unit_test', label: 'Unit Test Paper', shortDesc: '1 / 5 / 10 Marks' },
  { id: 'mock_test', label: 'Full Mock Test', shortDesc: 'All Units MCQ' },
];

const OPTION_KEYS: QuestionOptionKey[] = ['A', 'B', 'C', 'D'];
const TEST_PAPER_MARKS = [1, 5, 10] as const;

const SAMPLE_MCQ_JSON = `[
  {
    "question_text": "Which register holds the address of the next instruction to be executed?",
    "option_a": "Accumulator (AC)",
    "option_b": "Program Counter (PC)",
    "option_c": "Memory Data Register (MDR)",
    "option_d": "Instruction Register (IR)",
    "correct_option": "B",
    "explanation": "The Program Counter (PC) automatically increments to point to the next instruction address."
  },
  {
    "question_text": "What is the 2's complement of binary 0101?",
    "option_a": "1010",
    "option_b": "1011",
    "option_c": "1100",
    "option_d": "0110",
    "correct_option": "B",
    "explanation": "Invert 0101 to get 1010, then add 1 to obtain 1011."
  }
]`;

const SAMPLE_TEST_PAPER_JSON = `[
  {
    "question_text": "Define primary memory with two examples.",
    "marks": 1,
    "model_answer": "Primary memory is the main internal memory directly accessible by the CPU (e.g., RAM and ROM)."
  },
  {
    "question_text": "Differentiate between RISC and CISC architecture.",
    "marks": 5,
    "model_answer": "RISC uses a small set of simple fixed-length instructions executed in a single cycle, whereas CISC uses complex variable-length instructions requiring multiple clock cycles."
  }
]`;

interface ParsedBulkResult {
  rows: Record<string, unknown>[];
  error: string | null;
}

function parseBulkJson(
  rawJson: string,
  subjectId: string,
  unitId: string | null,
  quizType: QuizCategoryType
): ParsedBulkResult {
  const trimmed = rawJson.trim();
  if (!trimmed) {
    return { rows: [], error: null };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(trimmed);
  } catch (err) {
    return {
      rows: [],
      error:
        err instanceof Error
          ? `Invalid JSON syntax: ${err.message}`
          : 'Invalid JSON format.',
    };
  }

  if (!Array.isArray(parsed)) {
    return {
      rows: [],
      error: 'JSON must be an array [...] of question objects.',
    };
  }

  if (parsed.length === 0) {
    return { rows: [], error: 'JSON array is empty.' };
  }

  const rows: Record<string, unknown>[] = [];
  for (let i = 0; i < parsed.length; i += 1) {
    const item = parsed[i];
    if (!item || typeof item !== 'object') {
      return { rows: [], error: `Item #${i + 1} must be a JSON object.` };
    }

    const rec = item as Record<string, unknown>;
    const qText = String(rec.question_text ?? rec.question ?? '').trim();
    if (!qText) {
      return {
        rows: [],
        error: `Item #${i + 1} is missing "question_text" (or "question").`,
      };
    }

    if (quizType === 'unit_test') {
      const rawMarks = Number(rec.marks ?? 5);
      const validMarks =
        rawMarks === 1 || rawMarks === 5 || rawMarks === 10
          ? rawMarks
          : rawMarks <= 2
            ? 1
            : rawMarks >= 8
              ? 10
              : 5;
      const modelAns = String(
        rec.model_answer ?? rec.answer ?? rec.explanation ?? ''
      ).trim();

      if (!modelAns) {
        return {
          rows: [],
          error: `Item #${i + 1} is missing "model_answer".`,
        };
      }

      rows.push({
        subject_id: subjectId,
        unit_id: unitId,
        quiz_type: 'unit_test',
        question_text: qText,
        option_a: null,
        option_b: null,
        option_c: null,
        option_d: null,
        correct_option: null,
        marks: validMarks,
        model_answer: modelAns,
        explanation: modelAns,
      });
    } else {
      const optsArr = Array.isArray(rec.options) ? rec.options : [];
      const optA = String(
        rec.option_a ?? rec.a ?? optsArr[0] ?? ''
      ).trim();
      const optB = String(
        rec.option_b ?? rec.b ?? optsArr[1] ?? ''
      ).trim();
      const optC = String(
        rec.option_c ?? rec.c ?? optsArr[2] ?? ''
      ).trim();
      const optD = String(
        rec.option_d ?? rec.d ?? optsArr[3] ?? ''
      ).trim();
      const correctRaw = String(
        rec.correct_option ?? rec.correct ?? rec.answer ?? ''
      )
        .trim()
        .toUpperCase();

      if (!optA || !optB || !optC || !optD) {
        return {
          rows: [],
          error: `Item #${i + 1} must include option_a, option_b, option_c, and option_d.`,
        };
      }

      if (!['A', 'B', 'C', 'D'].includes(correctRaw)) {
        return {
          rows: [],
          error: `Item #${i + 1} must have correct_option as A, B, C, or D.`,
        };
      }

      const explanation = rec.explanation
        ? String(rec.explanation).trim()
        : null;

      rows.push({
        subject_id: subjectId,
        unit_id: quizType === 'mock_test' ? unitId || null : unitId,
        quiz_type: quizType,
        question_text: qText,
        option_a: optA,
        option_b: optB,
        option_c: optC,
        option_d: optD,
        correct_option: correctRaw,
        marks: 1,
        explanation,
        model_answer: null,
      });
    }
  }

  return { rows, error: null };
}

export function AdminQuizManager({
  orderedSubjects,
  units,
  onFeedback,
}: AdminQuizManagerProps) {
  const [subjectId, setSubjectId] = useState<string>(
    orderedSubjects[0]?.id ?? ''
  );
  const [unitId, setUnitId] = useState<string>('');
  const [quizType, setQuizType] = useState<QuizCategoryType>('unit_mcq');
  const [bulkMode, setBulkMode] = useState(false);

  // Single form state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [questionText, setQuestionText] = useState('');
  const [optionA, setOptionA] = useState('');
  const [optionB, setOptionB] = useState('');
  const [optionC, setOptionC] = useState('');
  const [optionD, setOptionD] = useState('');
  const [correctOption, setCorrectOption] = useState<QuestionOptionKey>('A');
  const [explanation, setExplanation] = useState('');
  const [marks, setMarks] = useState<1 | 5 | 10>(5);
  const [modelAnswer, setModelAnswer] = useState('');

  // Bulk JSON state
  const [bulkJson, setBulkJson] = useState('');
  const [saving, setSaving] = useState(false);

  const subjectUnits = useMemo(
    () =>
      units
        .filter((u) => u.subject_id === subjectId)
        .sort((a, b) => a.unit_number - b.unit_number),
    [units, subjectId]
  );

  const unitMap = useMemo(
    () => new Map(subjectUnits.map((u) => [u.id, u])),
    [subjectUnits]
  );

  useEffect(() => {
    if (!subjectId && orderedSubjects[0]?.id) {
      setSubjectId(orderedSubjects[0].id);
    }
  }, [orderedSubjects, subjectId]);

  useEffect(() => {
    if (quizType === 'mock_test') {
      // Allow "All Units" ('') or a specific unit
      if (unitId && !subjectUnits.some((u) => u.id === unitId)) {
        setUnitId('');
      }
      return;
    }

    if (subjectUnits.length > 0) {
      if (!subjectUnits.some((u) => u.id === unitId)) {
        setUnitId(subjectUnits[0].id);
      }
    } else {
      setUnitId('');
    }
  }, [quizType, subjectId, subjectUnits, unitId]);

  const {
    quizzes,
    loading: loadingList,
    error: listError,
    refetch,
  } = useQuizzes({
    subjectId: subjectId || null,
    unitId: quizType === 'mock_test' ? null : unitId || null,
    quizType,
    enabled: Boolean(subjectId),
  });

  const resetForm = () => {
    setEditingId(null);
    setQuestionText('');
    setOptionA('');
    setOptionB('');
    setOptionC('');
    setOptionD('');
    setCorrectOption('A');
    setExplanation('');
    setModelAnswer('');
  };

  const handleSubjectChange = (nextSubjectId: string) => {
    setSubjectId(nextSubjectId);
    setUnitId('');
    resetForm();
    onFeedback(null);
  };

  const handleUnitChange = (nextUnitId: string) => {
    setUnitId(nextUnitId);
    if (nextUnitId === '') {
      setQuizType('mock_test');
    }
    resetForm();
    onFeedback(null);
  };

  const handleTypeChange = (nextType: QuizCategoryType) => {
    setQuizType(nextType);
    if (nextType === 'mock_test') {
      setUnitId('');
    } else if (!unitId && subjectUnits[0]?.id) {
      setUnitId(subjectUnits[0].id);
    }
    resetForm();
    onFeedback(null);
  };

  const parsedBulk = useMemo(
    () =>
      parseBulkJson(
        bulkJson,
        subjectId,
        quizType === 'mock_test' ? unitId || null : unitId || null,
        quizType
      ),
    [bulkJson, quizType, subjectId, unitId]
  );

  const handleSingleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subjectId || !questionText.trim()) return;

    if (quizType !== 'mock_test' && !unitId) {
      onFeedback({
        type: 'error',
        message: 'Please select a Unit for this Unit Quiz or Test Paper.',
      });
      return;
    }

    if (quizType === 'unit_test') {
      if (!modelAnswer.trim()) {
        onFeedback({
          type: 'error',
          message: 'Please enter the Model Answer / Notes for this test question.',
        });
        return;
      }
    } else {
      if (
        !optionA.trim() ||
        !optionB.trim() ||
        !optionC.trim() ||
        !optionD.trim()
      ) {
        onFeedback({
          type: 'error',
          message: 'Please fill in all four options (A, B, C, and D).',
        });
        return;
      }
    }

    setSaving(true);
    onFeedback(null);

    const isTestPaper = quizType === 'unit_test';
    const payload = {
      subject_id: subjectId,
      unit_id: quizType === 'mock_test' ? unitId || null : unitId,
      quiz_type: quizType,
      question_text: questionText.trim(),
      option_a: isTestPaper ? null : optionA.trim(),
      option_b: isTestPaper ? null : optionB.trim(),
      option_c: isTestPaper ? null : optionC.trim(),
      option_d: isTestPaper ? null : optionD.trim(),
      correct_option: isTestPaper ? null : correctOption,
      explanation: isTestPaper
        ? modelAnswer.trim()
        : explanation.trim() || null,
      model_answer: isTestPaper ? modelAnswer.trim() : null,
      marks: isTestPaper ? marks : 1,
    };

    const result = editingId
      ? await supabase.from('quizzes').update(payload).eq('id', editingId)
      : await supabase.from('quizzes').insert(payload);

    if (result.error) {
      onFeedback({
        type: 'error',
        message: normalizeSupabaseError(result.error).message,
      });
    } else {
      if (!editingId) {
        const subject = orderedSubjects.find((s) => s.id === subjectId);
        const unit = units.find((u) => u.id === unitId);
        const quizLabel =
          quizType === 'unit_test'
            ? 'Unit Test Paper'
            : quizType === 'mock_test'
              ? 'Full Mock Test'
              : 'Quick Quiz';
        await publishAppNotification({
          title: `New ${quizLabel} · ${subject?.code ?? 'BCA'}`,
          body: unit
            ? `Unit ${unit.unit_number}: ${questionText.trim().slice(0, 100)}`
            : questionText.trim().slice(0, 110),
          subject_code: subject?.code ?? null,
          material_type: 'quiz',
          target_route: subject?.code
            ? `/?overlay=quick-quiz&subject=${encodeURIComponent(subject.code)}`
            : '/?overlay=quick-quiz',
        });
      }
      onFeedback({
        type: 'success',
        message: editingId
          ? 'Quiz item updated in Supabase.'
          : 'Question saved and students notified.',
      });
      resetForm();
      await refetch();
    }

    setSaving(false);
  };

  const handleBulkSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subjectId) return;
    if (quizType !== 'mock_test' && !unitId) {
      onFeedback({
        type: 'error',
        message: 'Please select a Unit before uploading bulk questions.',
      });
      return;
    }

    if (parsedBulk.error || parsedBulk.rows.length === 0) {
      onFeedback({
        type: 'error',
        message:
          parsedBulk.error || 'Paste a valid JSON array of questions first.',
      });
      return;
    }

    setSaving(true);
    onFeedback(null);

    const { error } = await supabase.from('quizzes').insert(parsedBulk.rows);

    if (error) {
      onFeedback({
        type: 'error',
        message: normalizeSupabaseError(error).message,
      });
    } else {
      const subject = orderedSubjects.find((s) => s.id === subjectId);
      const unit = units.find((u) => u.id === unitId);
      await publishAppNotification({
        title: `New Quiz Set · ${subject?.code ?? 'BCA'}`,
        body: unit
          ? `${parsedBulk.rows.length} new questions added to Unit ${unit.unit_number}.`
          : `${parsedBulk.rows.length} new quiz questions added.`,
        subject_code: subject?.code ?? null,
        material_type: 'quiz',
        target_route: subject?.code
          ? `/?overlay=quick-quiz&subject=${encodeURIComponent(subject.code)}`
          : '/?overlay=quick-quiz',
      });
      onFeedback({
        type: 'success',
        message: `Uploaded ${parsedBulk.rows.length} questions and notified students.`,
      });
      setBulkJson('');
      await refetch();
    }

    setSaving(false);
  };

  const handleEdit = (item: QuizItem) => {
    setBulkMode(false);
    setEditingId(item.id);
    setQuizType(item.quiz_type);
    if (item.unit_id) {
      setUnitId(item.unit_id);
    } else if (item.quiz_type === 'mock_test') {
      setUnitId('');
    }
    setQuestionText(item.question_text);
    setOptionA(item.option_a ?? '');
    setOptionB(item.option_b ?? '');
    setOptionC(item.option_c ?? '');
    setOptionD(item.option_d ?? '');
    setCorrectOption(item.correct_option ?? 'A');
    setExplanation(item.explanation ?? '');
    setModelAnswer(item.model_answer ?? item.explanation ?? '');
    setMarks(
      item.marks === 1 || item.marks === 5 || item.marks === 10
        ? item.marks
        : 5
    );
    onFeedback(null);
  };

  const handleDelete = async (id: string) => {
    setSaving(true);
    onFeedback(null);
    const { error } = await supabase.from('quizzes').delete().eq('id', id);
    if (error) {
      onFeedback({
        type: 'error',
        message: normalizeSupabaseError(error).message,
      });
    } else {
      if (editingId === id) resetForm();
      onFeedback({
        type: 'success',
        message: 'Question deleted from quizzes table.',
      });
      await refetch();
    }
    setSaving(false);
  };

  const isTestPaper = quizType === 'unit_test';

  return (
    <div className="space-y-4">
      {/* Scope & Type Selector Card */}
      <div className="bg-white dark:bg-[#17243A] rounded-2xl p-4 shadow-sm border border-slate-100 dark:border-[#293950] space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <ClipboardList
              size={17}
              className="text-[#0F2747] dark:text-[#73A8FF]"
            />
            <h2 className="text-sm font-bold text-slate-900 dark:text-[#F1F5F9]">
              Quiz &amp; Test Target
            </h2>
          </div>

          <button
            type="button"
            onClick={() => {
              setBulkMode((prev) => !prev);
              setEditingId(null);
              onFeedback(null);
            }}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition-all ${
              bulkMode
                ? 'bg-[#0F2747] dark:bg-[#19365F] text-white border-transparent dark:border-[#3A5A8C]'
                : 'bg-[#EBF1F9] dark:bg-[#111C2E] text-[#0F2747] dark:text-[#73A8FF] border-transparent dark:border-[#293950]'
            }`}
          >
            <Code2 size={13} />
            <span>{bulkMode ? 'Single Question' : 'Bulk Paste JSON'}</span>
          </button>
        </div>

        {/* Subject + Unit */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <div className="space-y-1">
            <label className="text-[11px] font-semibold text-slate-500 dark:text-[#A7B4C7]">
              Subject
            </label>
            <select
              value={subjectId}
              onChange={(e) => handleSubjectChange(e.target.value)}
              className="w-full h-11 px-3 rounded-xl bg-slate-50 dark:bg-[#111C2E] border border-slate-200 dark:border-[#293950] text-sm text-slate-900 dark:text-[#F1F5F9]"
            >
              {orderedSubjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {getSubjectVisual(s).shortName} ({s.code})
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-[11px] font-semibold text-slate-500 dark:text-[#A7B4C7]">
              Unit
            </label>
            <select
              value={unitId}
              onChange={(e) => handleUnitChange(e.target.value)}
              className="w-full h-11 px-3 rounded-xl bg-slate-50 dark:bg-[#111C2E] border border-slate-200 dark:border-[#293950] text-sm text-slate-900 dark:text-[#F1F5F9]"
            >
              <option value="">All Units (Full Mock Test)</option>
              {subjectUnits.map((u) => (
                <option key={u.id} value={u.id}>
                  Unit {u.unit_number}: {u.title}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Quiz Type Selector */}
        <div className="space-y-1">
          <label className="text-[11px] font-semibold text-slate-500 dark:text-[#A7B4C7]">
            Type
          </label>
          <div className="grid grid-cols-3 gap-1.5">
            {QUIZ_TYPES.map((t) => {
              const active = quizType === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => handleTypeChange(t.id)}
                  className={`p-2 rounded-xl border text-center transition-all active:scale-95 ${
                    active
                      ? 'bg-[#0F2747] dark:bg-[#19365F] text-white dark:text-[#F1F5F9] border-transparent dark:border-[#3A5A8C] shadow-xs'
                      : 'bg-slate-50 dark:bg-[#111C2E] text-slate-700 dark:text-[#A7B4C7] border-slate-200/70 dark:border-[#293950]'
                  }`}
                >
                  <p className="text-[11.5px] font-bold leading-tight">
                    {t.label}
                  </p>
                  <p
                    className={`text-[10px] mt-0.5 ${
                      active
                        ? 'text-blue-200 dark:text-[#73A8FF]'
                        : 'text-slate-400 dark:text-[#A7B4C7]/75'
                    }`}
                  >
                    {t.shortDesc}
                  </p>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Form: Bulk Paste JSON OR Single Question */}
      {bulkMode ? (
        <form
          onSubmit={handleBulkSubmit}
          className="bg-white dark:bg-[#17243A] rounded-2xl p-4 shadow-sm border border-slate-100 dark:border-[#293950] space-y-3"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="space-y-0.5">
              <h3 className="text-sm font-bold text-slate-900 dark:text-[#F1F5F9]">
                Bulk Paste JSON ({QUIZ_TYPES.find((q) => q.id === quizType)?.label})
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-[#A7B4C7]">
                Paste 10–20 questions as a JSON array to upload in one tap.
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                setBulkJson(
                  isTestPaper ? SAMPLE_TEST_PAPER_JSON : SAMPLE_MCQ_JSON
                )
              }
              className="px-2.5 py-1.5 rounded-lg bg-[#EBF1F9] dark:bg-[#111C2E] border border-transparent dark:border-[#293950] text-[11px] font-bold text-[#0F2747] dark:text-[#73A8FF] shrink-0"
            >
              Insert Sample
            </button>
          </div>

          <textarea
            rows={9}
            value={bulkJson}
            onChange={(e) => setBulkJson(e.target.value)}
            placeholder={isTestPaper ? SAMPLE_TEST_PAPER_JSON : SAMPLE_MCQ_JSON}
            className="w-full p-3 rounded-xl bg-slate-50 dark:bg-[#111C2E] border border-slate-200 dark:border-[#293950] text-xs font-mono-code text-slate-900 dark:text-[#F1F5F9] placeholder:text-slate-400 dark:placeholder:text-[#A7B4C7]/50 leading-relaxed"
          />

          {bulkJson.trim() && (
            <div
              className={`rounded-xl p-2.5 text-xs font-semibold flex items-center gap-2 ${
                parsedBulk.error
                  ? 'bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-900'
                  : 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-900'
              }`}
            >
              {parsedBulk.error ? (
                <span>{parsedBulk.error}</span>
              ) : (
                <>
                  <CheckCircle2 size={15} className="shrink-0" />
                  <span>
                    Ready to upload {parsedBulk.rows.length}{' '}
                    {parsedBulk.rows.length === 1 ? 'question' : 'questions'}.
                  </span>
                </>
              )}
            </div>
          )}

          <button
            type="submit"
            disabled={
              saving ||
              !subjectId ||
              (quizType !== 'mock_test' && !unitId) ||
              Boolean(parsedBulk.error) ||
              parsedBulk.rows.length === 0
            }
            className="w-full min-h-[46px] rounded-2xl bg-[#0F2747] dark:bg-[#19365F] border border-transparent dark:border-[#335688] text-white text-sm font-semibold flex items-center justify-center gap-2 hover:bg-[#163661] dark:hover:bg-[#22477B] disabled:opacity-50 active:scale-[0.98] transition-all"
          >
            <Upload size={16} />
            <span>
              {saving
                ? 'Uploading...'
                : `Upload ${parsedBulk.rows.length || ''} Questions`}
            </span>
          </button>
        </form>
      ) : (
        <form
          onSubmit={handleSingleSubmit}
          className="bg-white dark:bg-[#17243A] rounded-2xl p-4 shadow-sm border border-slate-100 dark:border-[#293950] space-y-3"
        >
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-slate-900 dark:text-[#F1F5F9]">
              {editingId
                ? 'Edit Question'
                : isTestPaper
                  ? 'Add Test Paper Question'
                  : quizType === 'mock_test'
                    ? 'Add Full Mock Test MCQ'
                    : 'Add Unit MCQ Question'}
            </h3>
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="text-xs font-semibold text-slate-500 dark:text-[#A7B4C7] hover:text-slate-800 dark:hover:text-[#F1F5F9]"
              >
                Cancel Edit
              </button>
            )}
          </div>

          {/* Question Text */}
          <div className="space-y-1">
            <label className="text-[11px] font-semibold text-slate-500 dark:text-[#A7B4C7]">
              Question Text
            </label>
            <textarea
              rows={3}
              required
              value={questionText}
              onChange={(e) => setQuestionText(e.target.value)}
              placeholder={
                isTestPaper
                  ? 'Enter FWU-style exam question...'
                  : 'Enter MCQ question prompt...'
              }
              className="w-full p-3 rounded-xl bg-slate-50 dark:bg-[#111C2E] border border-slate-200 dark:border-[#293950] text-sm text-slate-900 dark:text-[#F1F5F9] placeholder:text-slate-400 dark:placeholder:text-[#A7B4C7]/60"
            />
          </div>

          {isTestPaper ? (
            <>
              {/* Marks selector: 1, 5, or 10 */}
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-500 dark:text-[#A7B4C7]">
                  Marks (FWU Exam Group)
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {TEST_PAPER_MARKS.map((m) => {
                    const active = marks === m;
                    const groupLabel =
                      m === 1
                        ? 'Group A · Very Short'
                        : m === 5
                          ? 'Group B · Short'
                          : 'Group C · Long';
                    return (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setMarks(m)}
                        className={`p-2 rounded-xl border text-center transition-all ${
                          active
                            ? 'bg-[#0F2747] dark:bg-[#19365F] text-white border-transparent dark:border-[#3A5A8C]'
                            : 'bg-slate-50 dark:bg-[#111C2E] text-slate-700 dark:text-[#A7B4C7] border-slate-200/70 dark:border-[#293950]'
                        }`}
                      >
                        <p className="font-mono-code text-xs font-bold">
                          {m} {m === 1 ? 'Mark' : 'Marks'}
                        </p>
                        <p
                          className={`text-[9.5px] mt-0.5 ${
                            active
                              ? 'text-blue-200 dark:text-[#73A8FF]'
                              : 'text-slate-400 dark:text-[#A7B4C7]/75'
                          }`}
                        >
                          {groupLabel}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Model Answer / Notes */}
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-500 dark:text-[#A7B4C7]">
                  Model Answer / Notes (Markdown supported)
                </label>
                <textarea
                  rows={4}
                  required
                  value={modelAnswer}
                  onChange={(e) => setModelAnswer(e.target.value)}
                  placeholder="Enter complete model answer, key points, or marking scheme..."
                  className="w-full p-3 rounded-xl bg-slate-50 dark:bg-[#111C2E] border border-slate-200 dark:border-[#293950] text-sm text-slate-900 dark:text-[#F1F5F9] placeholder:text-slate-400 dark:placeholder:text-[#A7B4C7]/60"
                />
              </div>
            </>
          ) : (
            <>
              {/* Options A, B, C, D */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input
                  type="text"
                  required
                  value={optionA}
                  onChange={(e) => setOptionA(e.target.value)}
                  placeholder="Option A"
                  aria-label="Option A"
                  className="h-11 px-3 rounded-xl bg-slate-50 dark:bg-[#111C2E] border border-slate-200 dark:border-[#293950] text-sm text-slate-900 dark:text-[#F1F5F9] placeholder:text-slate-400 dark:placeholder:text-[#A7B4C7]/60"
                />
                <input
                  type="text"
                  required
                  value={optionB}
                  onChange={(e) => setOptionB(e.target.value)}
                  placeholder="Option B"
                  aria-label="Option B"
                  className="h-11 px-3 rounded-xl bg-slate-50 dark:bg-[#111C2E] border border-slate-200 dark:border-[#293950] text-sm text-slate-900 dark:text-[#F1F5F9] placeholder:text-slate-400 dark:placeholder:text-[#A7B4C7]/60"
                />
                <input
                  type="text"
                  required
                  value={optionC}
                  onChange={(e) => setOptionC(e.target.value)}
                  placeholder="Option C"
                  aria-label="Option C"
                  className="h-11 px-3 rounded-xl bg-slate-50 dark:bg-[#111C2E] border border-slate-200 dark:border-[#293950] text-sm text-slate-900 dark:text-[#F1F5F9] placeholder:text-slate-400 dark:placeholder:text-[#A7B4C7]/60"
                />
                <input
                  type="text"
                  required
                  value={optionD}
                  onChange={(e) => setOptionD(e.target.value)}
                  placeholder="Option D"
                  aria-label="Option D"
                  className="h-11 px-3 rounded-xl bg-slate-50 dark:bg-[#111C2E] border border-slate-200 dark:border-[#293950] text-sm text-slate-900 dark:text-[#F1F5F9] placeholder:text-slate-400 dark:placeholder:text-[#A7B4C7]/60"
                />
              </div>

              {/* Correct Option Selector */}
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-500 dark:text-[#A7B4C7]">
                  Correct Option
                </label>
                <div className="grid grid-cols-4 gap-1.5">
                  {OPTION_KEYS.map((key) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setCorrectOption(key)}
                      className={`min-h-[40px] rounded-xl font-mono-code text-xs font-bold border transition-all ${
                        correctOption === key
                          ? 'bg-emerald-600 text-white border-transparent'
                          : 'bg-slate-100 dark:bg-[#111C2E] text-slate-700 dark:text-[#A7B4C7] border-transparent dark:border-[#293950]'
                      }`}
                    >
                      Option {key}
                    </button>
                  ))}
                </div>
              </div>

              {/* Short Explanation */}
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-500 dark:text-[#A7B4C7]">
                  Short Explanation (Optional)
                </label>
                <textarea
                  rows={2}
                  value={explanation}
                  onChange={(e) => setExplanation(e.target.value)}
                  placeholder="Explain briefly why the answer is correct..."
                  className="w-full p-3 rounded-xl bg-slate-50 dark:bg-[#111C2E] border border-slate-200 dark:border-[#293950] text-sm text-slate-900 dark:text-[#F1F5F9] placeholder:text-slate-400 dark:placeholder:text-[#A7B4C7]/60"
                />
              </div>
            </>
          )}

          <button
            type="submit"
            disabled={
              saving ||
              !subjectId ||
              (quizType !== 'mock_test' && !unitId) ||
              !questionText.trim()
            }
            className="w-full min-h-[46px] rounded-2xl bg-[#0F2747] dark:bg-[#19365F] border border-transparent dark:border-[#335688] text-white text-sm font-semibold flex items-center justify-center gap-2 hover:bg-[#163661] dark:hover:bg-[#22477B] disabled:opacity-50 active:scale-[0.98] transition-all"
          >
            <Plus size={17} />
            <span>
              {saving
                ? 'Saving...'
                : editingId
                  ? 'Update Question'
                  : 'Save Question'}
            </span>
          </button>
        </form>
      )}

      {/* Existing Quizzes List */}
      <div className="space-y-2">
        <div className="flex items-center justify-between px-1">
          <span className="text-xs font-semibold text-slate-500 dark:text-[#A7B4C7] tabular-nums">
            Saved {QUIZ_TYPES.find((q) => q.id === quizType)?.label} Items (
            {quizzes.length})
          </span>
        </div>

        {loadingList ? (
          <div className="h-20 rounded-2xl bg-white dark:bg-[#17243A] animate-pulse" />
        ) : listError ? (
          <div className="bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 rounded-2xl p-3.5 text-xs text-rose-700 dark:text-rose-300 space-y-1">
            <p className="font-semibold">Could not load quizzes table</p>
            <p>{listError.message}</p>
          </div>
        ) : quizzes.length === 0 ? (
          <div className="bg-white dark:bg-[#17243A] rounded-2xl p-4 border border-slate-100 dark:border-[#293950] text-xs text-slate-500 dark:text-[#A7B4C7] text-center">
            No items added for this selection yet.
          </div>
        ) : (
          quizzes.map((item, idx) => {
            const unitObj = item.unit_id ? unitMap.get(item.unit_id) : null;
            return (
              <div
                key={item.id}
                className="bg-white dark:bg-[#17243A] rounded-2xl p-3.5 border border-slate-100 dark:border-[#293950] shadow-xs flex items-start justify-between gap-3"
              >
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center gap-1.5 flex-wrap text-[11px] font-semibold text-slate-500 dark:text-[#A7B4C7]">
                    <span className="font-mono-code font-bold text-[#0F2747] dark:text-[#73A8FF]">
                      Q{idx + 1}
                    </span>
                    <span>·</span>
                    <span>
                      {unitObj ? `Unit ${unitObj.unit_number}` : 'All Units'}
                    </span>
                    <span>·</span>
                    {item.quiz_type === 'unit_test' ? (
                      <span className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-300">
                        <FileText size={11} />
                        <span>
                          {item.marks} {item.marks === 1 ? 'Mark' : 'Marks'}
                        </span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-300">
                        <Layers size={11} />
                        <span>Ans: {item.correct_option ?? '—'}</span>
                      </span>
                    )}
                  </div>

                  <p className="text-sm font-semibold text-slate-900 dark:text-[#F1F5F9] line-clamp-2">
                    {item.question_text}
                  </p>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleEdit(item)}
                    aria-label="Edit quiz item"
                    className="h-9 w-9 rounded-xl bg-slate-100 dark:bg-[#111C2E] border border-transparent dark:border-[#293950] text-slate-600 dark:text-[#A7B4C7] flex items-center justify-center hover:text-[#0F2747] dark:hover:text-[#73A8FF]"
                  >
                    <Edit3 size={15} />
                  </button>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => handleDelete(item.id)}
                    aria-label="Delete quiz item"
                    className="h-9 w-9 rounded-xl bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 flex items-center justify-center"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
