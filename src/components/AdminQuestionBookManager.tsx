import {
  BookOpenCheck,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Code2,
  Edit3,
  Eye,
  Plus,
  Trash2,
  Upload,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import {
  normalizeSupabaseError,
  useQuestionBook,
} from '../hooks/useAcademicData';
import { getSubjectVisual } from '../lib/subjectVisuals';
import { supabase } from '../lib/supabase';
import type { QuestionBookEntry, Subject, Unit } from '../types/academic';
import { MarkdownRenderer } from './MarkdownRenderer';
import { publishAppNotification } from '../utils/pushNotifications';

interface AdminQuestionBookManagerProps {
  orderedSubjects: Subject[];
  units: Unit[];
  onFeedback: (
    feedback: { type: 'success' | 'error'; message: string } | null
  ) => void;
}

const SAMPLE_QUESTION_BOOK_JSON = `[
  {
    "question": "Explain Von Neumann architecture with a neat block diagram and state the functions of ALU and Control Unit.",
    "answer": "### Von Neumann Architecture\\nThe **Von Neumann architecture** stores both program instructions and data in the same memory unit.\\n\\n- **ALU:** Performs arithmetic and logical operations.\\n- **Control Unit:** Fetches, decodes, and coordinates instruction execution.",
    "is_important": true
  },
  {
    "question": "Differentiate between RAM and ROM.",
    "answer": "| Feature | RAM | ROM |\\n| :--- | :--- | :--- |\\n| Volatility | Volatile | Non-volatile |\\n| Usage | Temporary working memory | Permanent firmware storage |",
    "is_important": false
  }
]`;

interface ParsedBulkQuestionBookResult {
  rows: {
    subject_id: string;
    unit_id: string;
    question: string;
    answer: string;
    is_important: boolean;
  }[];
  error: string | null;
}

function parseBulkQuestionBookJson(
  rawJson: string,
  subjectId: string,
  unitId: string
): ParsedBulkQuestionBookResult {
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

  const rows: ParsedBulkQuestionBookResult['rows'] = [];
  for (let i = 0; i < parsed.length; i += 1) {
    const item = parsed[i];
    if (!item || typeof item !== 'object' || Array.isArray(item)) {
      return { rows: [], error: `Item #${i + 1} must be a JSON object.` };
    }

    const rec = item as Record<string, unknown>;
    const qText = String(rec.question ?? rec.question_text ?? '').trim();
    if (!qText) {
      return {
        rows: [],
        error: `Item #${i + 1} is missing "question".`,
      };
    }

    const aText = String(
      rec.answer ?? rec.answer_text ?? rec.model_answer ?? ''
    ).trim();
    if (!aText) {
      return {
        rows: [],
        error: `Item #${i + 1} is missing "answer".`,
      };
    }

    if (
      rec.is_important !== undefined &&
      typeof rec.is_important !== 'boolean'
    ) {
      return {
        rows: [],
        error: `Item #${i + 1} must have "is_important" as true or false.`,
      };
    }

    rows.push({
      subject_id: subjectId,
      unit_id: unitId,
      question: qText,
      answer: aText,
      is_important:
        typeof rec.is_important === 'boolean' ? rec.is_important : false,
    });
  }

  return { rows, error: null };
}

export function AdminQuestionBookManager({
  orderedSubjects,
  units,
  onFeedback,
}: AdminQuestionBookManagerProps) {
  const [subjectId, setSubjectId] = useState<string>(
    orderedSubjects[0]?.id ?? ''
  );
  const [unitId, setUnitId] = useState<string>('');
  const [bulkMode, setBulkMode] = useState(false);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [questionText, setQuestionText] = useState('');
  const [answerText, setAnswerText] = useState('');
  const [previewAnswer, setPreviewAnswer] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);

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
    if (subjectUnits.length > 0) {
      if (!subjectUnits.some((u) => u.id === unitId)) {
        setUnitId(subjectUnits[0].id);
      }
    } else {
      setUnitId('');
    }
  }, [subjectId, subjectUnits, unitId]);

  const {
    entries,
    loading: loadingList,
    error: listError,
    refetch,
  } = useQuestionBook(subjectId || null, null);

  const filteredEntries = unitId
    ? entries.filter((item) => item.unit_id === unitId)
    : entries;

  const parsedBulk = useMemo(
    () => parseBulkQuestionBookJson(bulkJson, subjectId, unitId),
    [bulkJson, subjectId, unitId]
  );

  const resetForm = () => {
    setEditingId(null);
    setQuestionText('');
    setAnswerText('');
    setPreviewAnswer(false);
  };

  const handleSubjectChange = (nextSubjectId: string) => {
    setSubjectId(nextSubjectId);
    setUnitId('');
    resetForm();
    onFeedback(null);
  };

  const handleUnitChange = (nextUnitId: string) => {
    setUnitId(nextUnitId);
    if (editingId) {
      resetForm();
    }
    onFeedback(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subjectId || !unitId || !questionText.trim() || !answerText.trim()) {
      onFeedback({
        type: 'error',
        message:
          'Please select a Subject and Unit, then enter both a Question and Answer.',
      });
      return;
    }

    setSaving(true);
    onFeedback(null);

    const payload = {
      subject_id: subjectId,
      unit_id: unitId,
      question: questionText.trim(),
      answer: answerText.trim(),
    };

    const result = editingId
      ? await supabase.from('question_book').update(payload).eq('id', editingId)
      : await supabase.from('question_book').insert(payload);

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
          title: `New Question Book Q&A · ${subject?.code ?? 'BCA'}`,
          body: unit ? `Unit ${unit.unit_number}: ${snippet}` : snippet,
          subject_code: subject?.code ?? null,
          material_type: 'question_book',
          target_route: '/?overlay=question-book',
        });
      }
      onFeedback({
        type: 'success',
        message: editingId
          ? 'Question Book entry updated in Supabase.'
          : 'Question & Answer uploaded and students notified.',
      });
      resetForm();
      await refetch();
    }

    setSaving(false);
  };

  const handleBulkSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subjectId || !unitId) {
      onFeedback({
        type: 'error',
        message: 'Please select a Subject and Unit before uploading bulk questions.',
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

    const { error } = await supabase
      .from('question_book')
      .insert(parsedBulk.rows);

    if (error) {
      onFeedback({
        type: 'error',
        message: normalizeSupabaseError(error).message,
      });
    } else {
      const subject = orderedSubjects.find((s) => s.id === subjectId);
      const unit = units.find((u) => u.id === unitId);
      await publishAppNotification({
        title: `New Question Book Set · ${subject?.code ?? 'BCA'}`,
        body: unit
          ? `${parsedBulk.rows.length} new Q&As added to Unit ${unit.unit_number}.`
          : `${parsedBulk.rows.length} new Q&As added to Question Book.`,
        subject_code: subject?.code ?? null,
        material_type: 'question_book',
        target_route: '/?overlay=question-book',
      });
      onFeedback({
        type: 'success',
        message: `Uploaded ${parsedBulk.rows.length} ${
          parsedBulk.rows.length === 1 ? 'question' : 'questions'
        } and notified students.`,
      });
      setBulkJson('');
      await refetch();
    }

    setSaving(false);
  };

  const handleEdit = (entry: QuestionBookEntry) => {
    setBulkMode(false);
    setEditingId(entry.id);
    if (entry.unit_id) {
      setUnitId(entry.unit_id);
    }
    setQuestionText(entry.question);
    setAnswerText(entry.answer);
    setPreviewAnswer(false);
    onFeedback(null);
  };

  const handleDelete = async (id: string) => {
    setSaving(true);
    onFeedback(null);
    const { error } = await supabase.from('question_book').delete().eq('id', id);
    if (error) {
      onFeedback({
        type: 'error',
        message: normalizeSupabaseError(error).message,
      });
    } else {
      if (editingId === id) resetForm();
      onFeedback({
        type: 'success',
        message: 'Question removed from Question Book.',
      });
      await refetch();
    }
    setSaving(false);
  };

  return (
    <div className="space-y-4">
      {/* Scope & Mode Toggle Card */}
      <div className="bg-white dark:bg-[#17243A] rounded-2xl p-4 shadow-sm border border-slate-100 dark:border-[#293950] space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <BookOpenCheck
              size={17}
              className="text-[#0F2747] dark:text-[#73A8FF]"
            />
            <h2 className="text-sm font-bold text-slate-900 dark:text-[#F1F5F9]">
              Question Book Target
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
              {subjectUnits.length === 0 ? (
                <option value="">No units in this subject</option>
              ) : (
                subjectUnits.map((u) => (
                  <option key={u.id} value={u.id}>
                    Unit {u.unit_number}: {u.title}
                  </option>
                ))
              )}
            </select>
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
                Bulk Paste JSON (Question Book)
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-[#A7B4C7]">
                Paste Q&amp;As as a JSON array to upload in one tap.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setBulkJson(SAMPLE_QUESTION_BOOK_JSON)}
              className="px-2.5 py-1.5 rounded-lg bg-[#EBF1F9] dark:bg-[#111C2E] border border-transparent dark:border-[#293950] text-[11px] font-bold text-[#0F2747] dark:text-[#73A8FF] shrink-0"
            >
              Insert Sample
            </button>
          </div>

          <textarea
            rows={9}
            value={bulkJson}
            onChange={(e) => setBulkJson(e.target.value)}
            placeholder={SAMPLE_QUESTION_BOOK_JSON}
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
              !unitId ||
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
          onSubmit={handleSubmit}
          className="bg-white dark:bg-[#17243A] rounded-2xl p-4 shadow-sm border border-slate-100 dark:border-[#293950] space-y-3"
        >
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-slate-900 dark:text-[#F1F5F9]">
              {editingId ? 'Edit Q&A Entry' : 'Upload Exam Q&A'}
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

          {/* Question */}
          <div className="space-y-1">
            <label className="text-[11px] font-semibold text-slate-500 dark:text-[#A7B4C7]">
              Important Exam Question
            </label>
            <textarea
              rows={3}
              required
              value={questionText}
              onChange={(e) => setQuestionText(e.target.value)}
              placeholder="e.g. Explain Von Neumann architecture with a neat block diagram and state the functions of ALU and Control Unit."
              className="w-full p-3 rounded-xl bg-slate-50 dark:bg-[#111C2E] border border-slate-200 dark:border-[#293950] text-sm text-slate-900 dark:text-[#F1F5F9] placeholder:text-slate-400 dark:placeholder:text-[#A7B4C7]/60"
            />
          </div>

          {/* Answer with Preview */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label className="text-[11px] font-semibold text-slate-500 dark:text-[#A7B4C7]">
                Answer (Markdown supported)
              </label>
              <button
                type="button"
                onClick={() => setPreviewAnswer((prev) => !prev)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#EBF1F9] dark:bg-[#111C2E] border border-transparent dark:border-[#293950] text-[11px] font-semibold text-[#0F2747] dark:text-[#73A8FF]"
              >
                <Eye size={12} />
                <span>{previewAnswer ? 'Edit' : 'Preview'}</span>
              </button>
            </div>

            {previewAnswer ? (
              <div className="p-3 rounded-xl bg-[#F6F8FC] dark:bg-[#0B1220] border border-slate-200/70 dark:border-[#293950] min-h-[120px]">
                {answerText.trim() ? (
                  <MarkdownRenderer markdown={answerText} />
                ) : (
                  <p className="text-xs text-slate-400 dark:text-[#A7B4C7]">
                    Nothing to preview yet.
                  </p>
                )}
              </div>
            ) : (
              <textarea
                rows={5}
                required
                value={answerText}
                onChange={(e) => setAnswerText(e.target.value)}
                placeholder="Write the complete exam-ready answer with headings, bullet points, formulas, or code..."
                className="w-full p-3 rounded-xl bg-slate-50 dark:bg-[#111C2E] border border-slate-200 dark:border-[#293950] text-sm font-mono-code text-slate-900 dark:text-[#F1F5F9] placeholder:text-slate-400 dark:placeholder:text-[#A7B4C7]/60 leading-relaxed"
              />
            )}
          </div>

          <button
            type="submit"
            disabled={
              saving ||
              !subjectId ||
              !unitId ||
              !questionText.trim() ||
              !answerText.trim()
            }
            className="w-full min-h-[46px] rounded-2xl bg-[#0F2747] dark:bg-[#19365F] border border-transparent dark:border-[#335688] text-white text-sm font-semibold flex items-center justify-center gap-2 hover:bg-[#163661] dark:hover:bg-[#22477B] disabled:opacity-50 active:scale-[0.98] transition-all"
          >
            <Plus size={17} />
            <span>
              {saving
                ? 'Saving...'
                : editingId
                  ? 'Update Question Book Entry'
                  : 'Upload to Question Book'}
            </span>
          </button>
        </form>
      )}

      {/* Existing Question Book Entries */}
      <div className="space-y-2">
        <div className="flex items-center justify-between px-1">
          <span className="text-xs font-semibold text-slate-500 dark:text-[#A7B4C7] tabular-nums">
            Saved Questions in Unit ({filteredEntries.length})
          </span>
          {entries.length !== filteredEntries.length && (
            <span className="text-[11px] text-slate-400 dark:text-[#A7B4C7] tabular-nums">
              {entries.length} total in subject
            </span>
          )}
        </div>

        {loadingList ? (
          <div className="h-20 rounded-2xl bg-white dark:bg-[#17243A] animate-pulse" />
        ) : listError ? (
          <div className="bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 rounded-2xl p-3.5 text-xs text-rose-700 dark:text-rose-300 space-y-1">
            <p className="font-semibold">
              Could not load question_book table
            </p>
            <p>{listError.message}</p>
          </div>
        ) : filteredEntries.length === 0 ? (
          <div className="bg-white dark:bg-[#17243A] rounded-2xl p-4 border border-slate-100 dark:border-[#293950] text-xs text-slate-500 dark:text-[#A7B4C7] text-center">
            No Question Book entries uploaded for this unit yet.
          </div>
        ) : (
          filteredEntries.map((entry, idx) => {
            const unitObj = entry.unit_id ? unitMap.get(entry.unit_id) : null;
            const isExpanded = expandedId === entry.id;
            return (
              <div
                key={entry.id}
                className="bg-white dark:bg-[#17243A] rounded-2xl p-3.5 border border-slate-100 dark:border-[#293950] shadow-xs space-y-2.5"
              >
                <div className="flex items-start justify-between gap-2.5">
                  <button
                    type="button"
                    onClick={() =>
                      setExpandedId((prev) =>
                        prev === entry.id ? null : entry.id
                      )
                    }
                    className="flex-1 min-w-0 text-left space-y-1"
                  >
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="font-mono-code text-[11px] font-bold text-[#0F2747] dark:text-[#73A8FF]">
                        Q{idx + 1}
                      </span>
                      {unitObj && (
                        <span className="px-2 py-0.5 rounded-full bg-[#EBF1F9] dark:bg-[#111C2E] text-[10px] font-semibold text-[#0F2747] dark:text-[#73A8FF]">
                          Unit {unitObj.unit_number}
                        </span>
                      )}
                    </div>
                    <p className="text-sm font-semibold text-slate-900 dark:text-[#F1F5F9]">
                      {entry.question}
                    </p>
                  </button>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedId((prev) =>
                          prev === entry.id ? null : entry.id
                        )
                      }
                      aria-label={isExpanded ? 'Collapse answer' : 'Expand answer'}
                      className="h-9 w-9 rounded-xl bg-slate-100 dark:bg-[#111C2E] border border-transparent dark:border-[#293950] text-slate-600 dark:text-[#A7B4C7] flex items-center justify-center"
                    >
                      {isExpanded ? (
                        <ChevronUp size={15} />
                      ) : (
                        <ChevronDown size={15} />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleEdit(entry)}
                      aria-label="Edit Q&A entry"
                      className="h-9 w-9 rounded-xl bg-slate-100 dark:bg-[#111C2E] border border-transparent dark:border-[#293950] text-slate-600 dark:text-[#A7B4C7] flex items-center justify-center hover:text-[#0F2747] dark:hover:text-[#73A8FF]"
                    >
                      <Edit3 size={15} />
                    </button>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => handleDelete(entry.id)}
                      aria-label="Delete Q&A entry"
                      className="h-9 w-9 rounded-xl bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 flex items-center justify-center"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>

                {isExpanded && (
                  <div className="pt-2 border-t border-slate-100 dark:border-[#293950]">
                    <p className="text-[11px] font-bold text-slate-500 dark:text-[#A7B4C7] mb-1">
                      Answer
                    </p>
                    <MarkdownRenderer markdown={entry.answer} />
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
