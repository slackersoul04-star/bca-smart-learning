import { AlertCircle, CheckCircle2, Flag, Loader2, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { submitContentReport } from '../hooks/useAcademicData';
import type { ContentReportIssueType, Topic } from '../types/academic';

interface ReportContentModalProps {
  open: boolean;
  subjectCode: string;
  topic: Topic;
  onClose: () => void;
  onSubmitted: () => void;
}

const ISSUE_TYPES: ContentReportIssueType[] = [
  'Incorrect Information',
  'Typo / Formatting',
  'Missing Example / Explanation',
  'Out of Syllabus',
  'Other',
];

export function ReportContentModal({
  open,
  subjectCode,
  topic,
  onClose,
  onSubmitted,
}: ReportContentModalProps) {
  const [issueType, setIssueType] = useState<ContentReportIssueType>(
    'Incorrect Information'
  );
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (!open) return;
    setIssueType('Incorrect Information');
    setDescription('');
    setError(null);
    setSubmitted(false);
  }, [open, topic.id]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !submitting) {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose, submitting]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setError(null);
    setSubmitting(true);

    const res = await submitContentReport({
      topic_id: topic.id,
      issue_type: issueType,
      description,
    });

    setSubmitting(false);
    if (res.error) {
      setError(res.error);
      return;
    }

    setSubmitted(true);
    onSubmitted();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-[#0B1220]/70 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget && !submitting) {
          onClose();
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="report-issue-modal-title"
        className="w-full max-w-md bg-white dark:bg-[#17243A] rounded-t-3xl sm:rounded-3xl p-5 shadow-2xl border border-slate-200/80 dark:border-[#293950] space-y-4"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="h-10 w-10 rounded-xl bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
              <Flag size={18} />
            </div>
            <div className="min-w-0">
              <h2
                id="report-issue-modal-title"
                className="font-display text-base font-bold text-[#0F2747] dark:text-[#F1F5F9]"
              >
                Report Content Issue
              </h2>
              <p className="text-xs text-slate-500 dark:text-[#A7B4C7] truncate">
                {subjectCode} · {topic.title}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            aria-label="Close report dialog"
            className="h-9 w-9 rounded-xl flex items-center justify-center text-slate-400 dark:text-[#A7B4C7] hover:text-slate-700 dark:hover:text-[#F1F5F9] hover:bg-slate-100 dark:hover:bg-[#111C2E] shrink-0"
          >
            <X size={18} />
          </button>
        </div>

        {submitted ? (
          <div className="py-4 text-center space-y-3">
            <div className="mx-auto h-12 w-12 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <CheckCircle2 size={24} />
            </div>
            <div className="space-y-1">
              <p className="text-sm font-bold text-slate-900 dark:text-[#F1F5F9]">
                Thank you for the feedback!
              </p>
              <p className="text-xs text-slate-500 dark:text-[#A7B4C7]">
                Your report has been saved for academic review.
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="w-full min-h-[44px] rounded-2xl bg-[#0F2747] dark:bg-[#19365F] dark:border dark:border-[#335688] text-white dark:text-[#F1F5F9] text-sm font-semibold active:scale-[0.98] transition-all"
            >
              Done
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <label className="block text-xs font-semibold text-slate-700 dark:text-[#A7B4C7]">
                Issue Type
              </label>
              <div className="flex flex-wrap gap-1.5">
                {ISSUE_TYPES.map((type) => {
                  const active = issueType === type;
                  return (
                    <button
                      key={type}
                      type="button"
                      onClick={() => setIssueType(type)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all active:scale-95 ${
                        active
                          ? 'bg-[#0F2747] dark:bg-[#19365F] text-white dark:text-[#F1F5F9] border-transparent dark:border-[#73A8FF]/50 shadow-xs'
                          : 'bg-[#F6F8FC] dark:bg-[#111C2E] text-slate-700 dark:text-[#A7B4C7] border-slate-200 dark:border-[#293950] hover:bg-slate-100 dark:hover:bg-[#19365F]/50'
                      }`}
                    >
                      {type}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <label
                  htmlFor="report-issue-description"
                  className="font-semibold text-slate-700 dark:text-[#A7B4C7]"
                >
                  Details
                </label>
                <span className="font-mono-code text-[11px] text-slate-400 dark:text-[#A7B4C7] tabular-nums">
                  {description.length}/1000
                </span>
              </div>
              <textarea
                id="report-issue-description"
                rows={4}
                maxLength={1000}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Tell us which section, formula, or definition needs correction..."
                className="w-full rounded-2xl p-3 bg-[#F6F8FC] dark:bg-[#111C2E] border border-slate-200 dark:border-[#293950] text-sm text-slate-900 dark:text-[#F1F5F9] placeholder:text-slate-400 dark:placeholder:text-[#A7B4C7]/65 focus:outline-none focus:ring-2 focus:ring-[#0F2747] dark:focus:ring-[#73A8FF] resize-none"
              />
            </div>

            {error && (
              <div
                role="alert"
                className="rounded-2xl p-3 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900 text-xs text-rose-700 dark:text-rose-300 flex items-start gap-2"
              >
                <AlertCircle size={15} className="shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <div className="flex items-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={onClose}
                disabled={submitting}
                className="flex-1 min-h-[44px] rounded-2xl border border-slate-200 dark:border-[#293950] bg-white dark:bg-[#111C2E] text-sm font-semibold text-slate-700 dark:text-[#A7B4C7] hover:bg-slate-50 dark:hover:bg-[#19365F] dark:hover:text-[#F1F5F9] active:scale-[0.98] transition-all"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting || description.trim().length < 5}
                className="flex-1 min-h-[44px] rounded-2xl bg-[#0F2747] dark:bg-[#19365F] dark:border dark:border-[#335688] text-white dark:text-[#F1F5F9] text-sm font-semibold inline-flex items-center justify-center gap-2 hover:bg-[#163661] dark:hover:bg-[#22477B] disabled:opacity-50 active:scale-[0.98] transition-all"
              >
                {submitting ? (
                  <>
                    <Loader2 size={16} className="animate-spin" />
                    <span>Sending...</span>
                  </>
                ) : (
                  <span>Submit Report</span>
                )}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
