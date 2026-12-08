import { Edit3, Plus, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { normalizeSupabaseError } from '../hooks/useAcademicData';
import { getSubjectVisual } from '../lib/subjectVisuals';
import { supabase } from '../lib/supabase';
import type {
  QuestionOptionKey,
  QuestionType,
  Subject,
  Topic,
  TopicQuestion,
  Unit,
} from '../types/academic';
import { publishAppNotification } from '../utils/pushNotifications';

interface AdminQuestionManagerProps {
  orderedSubjects: Subject[];
  units: Unit[];
  topics: Topic[];
  onFeedback: (
    feedback: { type: 'success' | 'error'; message: string } | null
  ) => void;
}

const QUESTION_TYPES: QuestionType[] = [
  'MCQ',
  'Numerical',
  'Short Answer',
  'Long Answer',
  'Practical',
];

const DIFFICULTIES = ['Easy', 'Medium', 'Difficult'] as const;
const OPTION_KEYS: QuestionOptionKey[] = ['A', 'B', 'C', 'D'];

function defaultMarksForType(type: QuestionType): string {
  switch (type) {
    case 'MCQ':
      return '1';
    case 'Numerical':
    case 'Short Answer':
      return '2';
    case 'Practical':
      return '4';
    case 'Long Answer':
      return '5';
  }
}

export function AdminQuestionManager({
  orderedSubjects,
  units,
  topics,
  onFeedback,
}: AdminQuestionManagerProps) {
  const [subjectId, setSubjectId] = useState<string>(
    orderedSubjects[0]?.id ?? ''
  );
  const [unitId, setUnitId] = useState<string>('');
  const [topicId, setTopicId] = useState<string>('');

  const [editingId, setEditingId] = useState<string | null>(null);
  const [questionType, setQuestionType] = useState<QuestionType>('MCQ');
  const [difficulty, setDifficulty] =
    useState<(typeof DIFFICULTIES)[number]>('Easy');
  const [marks, setMarks] = useState('1');
  const [questionText, setQuestionText] = useState('');
  const [optionA, setOptionA] = useState('');
  const [optionB, setOptionB] = useState('');
  const [optionC, setOptionC] = useState('');
  const [optionD, setOptionD] = useState('');
  const [correctOption, setCorrectOption] = useState<QuestionOptionKey>('A');
  const [modelAnswer, setModelAnswer] = useState('');
  const [explanation, setExplanation] = useState('');

  const [existingQuestions, setExistingQuestions] = useState<TopicQuestion[]>(
    []
  );
  const [loadingList, setLoadingList] = useState(false);
  const [saving, setSaving] = useState(false);

  const subjectUnits = units.filter((u) => u.subject_id === subjectId);
  const unitTopics = topics.filter((t) => t.unit_id === unitId);

  useEffect(() => {
    if (!subjectId && orderedSubjects[0]?.id) {
      setSubjectId(orderedSubjects[0].id);
    }
  }, [orderedSubjects, subjectId]);

  useEffect(() => {
    if (subjectUnits.length > 0) {
      if (!subjectUnits.some((u) => u.id === unitId)) {
        setUnitId(subjectUnits[0].id);
      }
    } else {
      setUnitId('');
    }
  }, [subjectId, subjectUnits, unitId]);

  useEffect(() => {
    if (topicId && !unitTopics.some((t) => t.id === topicId)) {
      setTopicId('');
    }
  }, [unitId, unitTopics, topicId]);

  const fetchSubjectQuestions = useCallback(async () => {
    if (!subjectId) {
      setExistingQuestions([]);
      return;
    }
    setLoadingList(true);
    const { data } = await supabase
      .from('questions')
      .select('*')
      .eq('subject_id', subjectId)
      .order('created_at', { ascending: false });
    setExistingQuestions((data as TopicQuestion[]) ?? []);
    setLoadingList(false);
  }, [subjectId]);

  useEffect(() => {
    fetchSubjectQuestions();
  }, [fetchSubjectQuestions]);

  const resetForm = () => {
    setEditingId(null);
    setQuestionText('');
    setOptionA('');
    setOptionB('');
    setOptionC('');
    setOptionD('');
    setCorrectOption('A');
    setModelAnswer('');
    setExplanation('');
    setMarks(defaultMarksForType(questionType));
  };

  const handleTypeChange = (nextType: QuestionType) => {
    setQuestionType(nextType);
    if (!editingId) {
      setMarks(defaultMarksForType(nextType));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subjectId || !questionText.trim()) return;

    if (
      questionType === 'MCQ' &&
      (!optionA.trim() || !optionB.trim() || !optionC.trim() || !optionD.trim())
    ) {
      onFeedback({
        type: 'error',
        message: 'Please fill in all four options (A–D) for an MCQ question.',
      });
      return;
    }

    if (questionType !== 'MCQ' && !modelAnswer.trim()) {
      onFeedback({
        type: 'error',
        message: 'Please enter a Model Answer for this question.',
      });
      return;
    }

    setSaving(true);
    onFeedback(null);

    const parsedMarks = Math.max(1, Number(marks) || 1);
    const isMcq = questionType === 'MCQ';

    const payload = {
      subject_id: subjectId,
      unit_id: unitId || null,
      topic_id: topicId || null,
      question_type: questionType,
      difficulty,
      marks: parsedMarks,
      question_text: questionText.trim(),
      option_a: isMcq ? optionA.trim() : null,
      option_b: isMcq ? optionB.trim() : null,
      option_c: isMcq ? optionC.trim() : null,
      option_d: isMcq ? optionD.trim() : null,
      correct_option: isMcq ? correctOption : null,
      model_answer: !isMcq ? modelAnswer.trim() : null,
      explanation: explanation.trim() || null,
    };

    const result = editingId
      ? await supabase.from('questions').update(payload).eq('id', editingId)
      : await supabase.from('questions').insert(payload);

    if (result.error) {
      onFeedback({
        type: 'error',
        message: normalizeSupabaseError(result.error).message,
      });
    } else {
      if (!editingId) {
        const subject = orderedSubjects.find((s) => s.id === subjectId);
        const unit = units.find((u) => u.id === unitId);
        const snippet = questionText.trim().slice(0, 110);
        await publishAppNotification({
          title: `New ${questionType} Question · ${subject?.code ?? 'BCA'}`,
          body: unit ? `Unit ${unit.unit_number}: ${snippet}` : snippet,
          subject_code: subject?.code ?? null,
          material_type: 'question_bank',
          target_route: '/?overlay=practice',
        });
      }
      onFeedback({
        type: 'success',
        message: editingId
          ? 'Question updated in Supabase.'
          : 'Question added and students notified.',
      });
      resetForm();
      await fetchSubjectQuestions();
    }
    setSaving(false);
  };

  const handleEdit = (q: TopicQuestion) => {
    setEditingId(q.id);
    if (q.unit_id) setUnitId(q.unit_id);
    setTopicId(q.topic_id ?? '');
    const resolvedType = QUESTION_TYPES.includes(q.question_type as QuestionType)
      ? (q.question_type as QuestionType)
      : 'MCQ';
    setQuestionType(resolvedType);
    const resolvedDiff = DIFFICULTIES.includes(
      q.difficulty as (typeof DIFFICULTIES)[number]
    )
      ? (q.difficulty as (typeof DIFFICULTIES)[number])
      : 'Easy';
    setDifficulty(resolvedDiff);
    setMarks(String(q.marks ?? 1));
    setQuestionText(q.question_text);
    setOptionA(q.option_a ?? '');
    setOptionB(q.option_b ?? '');
    setOptionC(q.option_c ?? '');
    setOptionD(q.option_d ?? '');
    setCorrectOption((q.correct_option as QuestionOptionKey) ?? 'A');
    setModelAnswer(q.model_answer ?? '');
    setExplanation(q.explanation ?? '');
    onFeedback(null);
  };

  const handleDelete = async (id: string) => {
    setSaving(true);
    const { error } = await supabase.from('questions').delete().eq('id', id);
    if (error) {
      onFeedback({
        type: 'error',
        message: normalizeSupabaseError(error).message,
      });
    } else {
      if (editingId === id) resetForm();
      onFeedback({ type: 'success', message: 'Question deleted.' });
      await fetchSubjectQuestions();
    }
    setSaving(false);
  };

  return (
    <div className="space-y-4">
      <form
        onSubmit={handleSubmit}
        className="bg-white dark:bg-[#17243A] rounded-2xl p-4 shadow-sm border border-slate-100 dark:border-[#293950] space-y-3"
      >
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-slate-900 dark:text-[#F1F5F9]">
            {editingId ? 'Edit Question' : 'Add Question to Bank'}
          </h2>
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

        {/* Subject + Unit */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <div className="space-y-1">
            <label className="text-[11px] font-semibold text-slate-500 dark:text-[#A7B4C7]">
              Subject
            </label>
            <select
              value={subjectId}
              onChange={(e) => setSubjectId(e.target.value)}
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
              onChange={(e) => setUnitId(e.target.value)}
              className="w-full h-11 px-3 rounded-xl bg-slate-50 dark:bg-[#111C2E] border border-slate-200 dark:border-[#293950] text-sm text-slate-900 dark:text-[#F1F5F9]"
            >
              <option value="">Subject-level (No unit)</option>
              {subjectUnits.map((u) => (
                <option key={u.id} value={u.id}>
                  Unit {u.unit_number}: {u.title}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Optional Topic */}
        <div className="space-y-1">
          <label className="text-[11px] font-semibold text-slate-500 dark:text-[#A7B4C7]">
            Topic (Optional — links to Topic Reader &amp; Topic Quiz)
          </label>
          <select
            value={topicId}
            onChange={(e) => setTopicId(e.target.value)}
            className="w-full h-11 px-3 rounded-xl bg-slate-50 dark:bg-[#111C2E] border border-slate-200 dark:border-[#293950] text-sm text-slate-900 dark:text-[#F1F5F9]"
          >
            <option value="">Unit-level question (All topics)</option>
            {unitTopics.map((t) => (
              <option key={t.id} value={t.id}>
                {t.order_index}. {t.title}
              </option>
            ))}
          </select>
        </div>

        {/* Question Type */}
        <div className="space-y-1">
          <label className="text-[11px] font-semibold text-slate-500 dark:text-[#A7B4C7]">
            Question Type
          </label>
          <div className="flex flex-wrap gap-1.5">
            {QUESTION_TYPES.map((type) => {
              const active = questionType === type;
              return (
                <button
                  key={type}
                  type="button"
                  onClick={() => handleTypeChange(type)}
                  className={`min-h-[34px] px-3 rounded-xl text-xs font-semibold border transition-all ${
                    active
                      ? 'bg-[#0F2747] dark:bg-[#19365F] text-white border-transparent dark:border-[#335688]'
                      : 'bg-slate-100 dark:bg-[#111C2E] text-slate-700 dark:text-[#A7B4C7] border-transparent dark:border-[#293950]'
                  }`}
                >
                  {type}
                </button>
              );
            })}
          </div>
        </div>

        {/* Difficulty + Marks */}
        <div className="grid grid-cols-3 gap-2.5">
          <div className="col-span-2 space-y-1">
            <label className="text-[11px] font-semibold text-slate-500 dark:text-[#A7B4C7]">
              Difficulty
            </label>
            <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-slate-100 dark:bg-[#111C2E] border border-transparent dark:border-[#293950]">
              {DIFFICULTIES.map((d) => {
                const active = difficulty === d;
                return (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setDifficulty(d)}
                    className={`min-h-[34px] rounded-lg text-xs font-semibold transition-all ${
                      active
                        ? 'bg-white dark:bg-[#19365F] text-[#0F2747] dark:text-[#F1F5F9] shadow-xs'
                        : 'text-slate-600 dark:text-[#A7B4C7]'
                    }`}
                  >
                    {d}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-[11px] font-semibold text-slate-500 dark:text-[#A7B4C7]">
              Marks
            </label>
            <input
              type="number"
              min={1}
              max={20}
              required
              value={marks}
              onChange={(e) => setMarks(e.target.value)}
              className="w-full h-11 px-3 rounded-xl bg-slate-50 dark:bg-[#111C2E] border border-slate-200 dark:border-[#293950] text-sm font-mono-code text-slate-900 dark:text-[#F1F5F9]"
            />
          </div>
        </div>

        {/* Question Prompt */}
        <div className="space-y-1">
          <label className="text-[11px] font-semibold text-slate-500 dark:text-[#A7B4C7]">
            Question Text
          </label>
          <textarea
            rows={3}
            required
            value={questionText}
            onChange={(e) => setQuestionText(e.target.value)}
            placeholder="Enter the question prompt..."
            className="w-full p-3 rounded-xl bg-slate-50 dark:bg-[#111C2E] border border-slate-200 dark:border-[#293950] text-sm text-slate-900 dark:text-[#F1F5F9] placeholder:text-slate-400 dark:placeholder:text-[#A7B4C7]/60"
          />
        </div>

        {/* Options (MCQ) OR Model Answer (Subjective / Numerical / Practical) */}
        {questionType === 'MCQ' ? (
          <div className="space-y-2.5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input
                type="text"
                required
                value={optionA}
                onChange={(e) => setOptionA(e.target.value)}
                placeholder="Option A"
                aria-label="Option A"
                className="h-10 px-3 rounded-xl bg-slate-50 dark:bg-[#111C2E] border border-slate-200 dark:border-[#293950] text-sm text-slate-900 dark:text-[#F1F5F9] placeholder:text-slate-400 dark:placeholder:text-[#A7B4C7]/60"
              />
              <input
                type="text"
                required
                value={optionB}
                onChange={(e) => setOptionB(e.target.value)}
                placeholder="Option B"
                aria-label="Option B"
                className="h-10 px-3 rounded-xl bg-slate-50 dark:bg-[#111C2E] border border-slate-200 dark:border-[#293950] text-sm text-slate-900 dark:text-[#F1F5F9] placeholder:text-slate-400 dark:placeholder:text-[#A7B4C7]/60"
              />
              <input
                type="text"
                required
                value={optionC}
                onChange={(e) => setOptionC(e.target.value)}
                placeholder="Option C"
                aria-label="Option C"
                className="h-10 px-3 rounded-xl bg-slate-50 dark:bg-[#111C2E] border border-slate-200 dark:border-[#293950] text-sm text-slate-900 dark:text-[#F1F5F9] placeholder:text-slate-400 dark:placeholder:text-[#A7B4C7]/60"
              />
              <input
                type="text"
                required
                value={optionD}
                onChange={(e) => setOptionD(e.target.value)}
                placeholder="Option D"
                aria-label="Option D"
                className="h-10 px-3 rounded-xl bg-slate-50 dark:bg-[#111C2E] border border-slate-200 dark:border-[#293950] text-sm text-slate-900 dark:text-[#F1F5F9] placeholder:text-slate-400 dark:placeholder:text-[#A7B4C7]/60"
              />
            </div>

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
                    className={`min-h-[38px] rounded-xl font-mono-code text-xs font-bold border transition-all ${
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
          </div>
        ) : (
          <div className="space-y-1">
            <label className="text-[11px] font-semibold text-slate-500 dark:text-[#A7B4C7]">
              Model Answer
            </label>
            <textarea
              rows={4}
              required
              value={modelAnswer}
              onChange={(e) => setModelAnswer(e.target.value)}
              placeholder={
                questionType === 'Practical'
                  ? 'Enter model Python code or lab steps...'
                  : 'Enter the step-by-step model answer...'
              }
              className={`w-full p-3 rounded-xl bg-slate-50 dark:bg-[#111C2E] border border-slate-200 dark:border-[#293950] text-slate-900 dark:text-[#F1F5F9] placeholder:text-slate-400 dark:placeholder:text-[#A7B4C7]/60 ${
                questionType === 'Practical'
                  ? 'font-mono-code text-[13px]'
                  : 'text-sm'
              }`}
            />
          </div>
        )}

        {/* Explanation / Rubric */}
        <div className="space-y-1">
          <label className="text-[11px] font-semibold text-slate-500 dark:text-[#A7B4C7]">
            {questionType === 'MCQ'
              ? 'Explanation'
              : 'Marking Rubric & Explanation'}
          </label>
          <textarea
            rows={2}
            value={explanation}
            onChange={(e) => setExplanation(e.target.value)}
            placeholder="Explain why the answer is correct or list marking points..."
            className="w-full p-3 rounded-xl bg-slate-50 dark:bg-[#111C2E] border border-slate-200 dark:border-[#293950] text-sm text-slate-900 dark:text-[#F1F5F9] placeholder:text-slate-400 dark:placeholder:text-[#A7B4C7]/60"
          />
        </div>

        <button
          type="submit"
          disabled={saving || !subjectId}
          className="w-full min-h-[46px] rounded-2xl bg-[#0F2747] dark:bg-[#19365F] border border-transparent dark:border-[#335688] text-white text-sm font-semibold flex items-center justify-center gap-2 hover:bg-[#163661] dark:hover:bg-[#22477B] disabled:opacity-60 active:scale-[0.98] transition-all"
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

      {/* Existing Questions List for Selected Subject */}
      <div className="space-y-2">
        <div className="flex items-center justify-between px-1">
          <span className="text-xs font-semibold text-slate-500 dark:text-[#A7B4C7] tabular-nums">
            Existing Questions ({existingQuestions.length})
          </span>
        </div>

        {loadingList ? (
          <div className="h-20 rounded-2xl bg-white dark:bg-[#17243A] animate-pulse" />
        ) : existingQuestions.length === 0 ? (
          <div className="bg-white dark:bg-[#17243A] rounded-2xl p-4 border border-slate-100 dark:border-[#293950] text-xs text-slate-500 dark:text-[#A7B4C7] text-center">
            No questions added for this subject yet.
          </div>
        ) : (
          existingQuestions.map((q) => (
            <div
              key={q.id}
              className="bg-white dark:bg-[#17243A] rounded-2xl p-3.5 border border-slate-100 dark:border-[#293950] shadow-xs flex items-start justify-between gap-3"
            >
              <div className="min-w-0 flex-1 space-y-1">
                <p className="text-[11px] font-semibold text-slate-500 dark:text-[#A7B4C7] tabular-nums">
                  {q.question_type || 'MCQ'} · {q.difficulty || 'Easy'} ·{' '}
                  {q.marks ?? 1} {(q.marks ?? 1) === 1 ? 'Mark' : 'Marks'}
                </p>
                <p className="text-sm font-semibold text-slate-900 dark:text-[#F1F5F9] line-clamp-2">
                  {q.question_text}
                </p>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => handleEdit(q)}
                  aria-label="Edit question"
                  className="h-9 w-9 rounded-xl bg-slate-100 dark:bg-[#111C2E] border border-transparent dark:border-[#293950] text-slate-600 dark:text-[#A7B4C7] flex items-center justify-center hover:text-[#0F2747] dark:hover:text-[#73A8FF]"
                >
                  <Edit3 size={15} />
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => handleDelete(q.id)}
                  aria-label="Delete question"
                  className="h-9 w-9 rounded-xl bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 flex items-center justify-center"
                >
                  <Trash2 size={15} />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
