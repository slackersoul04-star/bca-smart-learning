import {
  CheckCircle2,
  FileEdit,
  Flag,
  Loader2,
  RefreshCw,
  XCircle,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { logAuditAction } from '../hooks/useAcademicData';
import type {
  ContentReport,
  ContentReportStatus,
  Subject,
  Topic,
  Unit,
} from '../types/academic';
import { EmptyStateCard, LoadingListSkeleton } from './StatusViews';

interface AdminReportsInboxProps {
  reports: ContentReport[];
  loading: boolean;
  errorMessage: string | null;
  subjects: Subject[];
  units: Unit[];
  topics: Topic[];
  userId: string | null;
  onRefresh: () => Promise<void>;
  onUpdateStatus: (
    reportId: string,
    status: ContentReportStatus
  ) => Promise<{ error: string | null }>;
  onOpenTopicNotes: (subjectId: string, unitId: string, topicId: string) => void;
  onFeedback: (
    feedback: { type: 'success' | 'error'; message: string } | null
  ) => void;
}

type ReportFilter = 'open' | 'all' | 'resolved' | 'dismissed';

function formatReportDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function AdminReportsInbox({
  reports,
  loading,
  errorMessage,
  subjects,
  units,
  topics,
  userId,
  onRefresh,
  onUpdateStatus,
  onOpenTopicNotes,
  onFeedback,
}: AdminReportsInboxProps) {
  const [filter, setFilter] = useState<ReportFilter>('open');
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const subjectMap = useMemo(
    () => new Map(subjects.map((s) => [s.id, s])),
    [subjects]
  );
  const unitMap = useMemo(() => new Map(units.map((u) => [u.id, u])), [units]);
  const topicMap = useMemo(
    () => new Map(topics.map((t) => [t.id, t])),
    [topics]
  );

  const counts = useMemo(() => {
    const c = { open: 0, resolved: 0, dismissed: 0, all: reports.length };
    for (const r of reports) {
      const s = (r.status || 'open').toLowerCase();
      if (s === 'resolved') c.resolved += 1;
      else if (s === 'dismissed') c.dismissed += 1;
      else c.open += 1;
    }
    return c;
  }, [reports]);

  const filteredReports = useMemo(() => {
    if (filter === 'all') return reports;
    return reports.filter((r) => (r.status || 'open').toLowerCase() === filter);
  }, [filter, reports]);

  const handleAction = async (
    report: ContentReport,
    nextStatus: 'resolved' | 'dismissed'
  ) => {
    setUpdatingId(`${report.id}:${nextStatus}`);
    onFeedback(null);

    const res = await onUpdateStatus(report.id, nextStatus);
    if (res.error) {
      onFeedback({ type: 'error', message: res.error });
      setUpdatingId(null);
      return;
    }

    const topic = topicMap.get(report.topic_id);
    const unit = topic ? unitMap.get(topic.unit_id) : undefined;
    const subject = unit ? subjectMap.get(unit.subject_id) : undefined;

    await logAuditAction({
      actorId: userId,
      action: 'resolve_report',
      targetId: report.id,
      details: {
        topic_id: report.topic_id,
        topic_title: topic?.title ?? 'Topic',
        subject_code: subject?.code ?? '',
        issue_type: report.issue_type,
        resolution_status: nextStatus,
      },
    });

    setUpdatingId(null);
    onFeedback({
      type: 'success',
      message:
        nextStatus === 'resolved'
          ? 'Content report marked resolved.'
          : 'Content report dismissed.',
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-slate-500 dark:text-[#A7B4C7]">
          {counts.open} open {counts.open === 1 ? 'report' : 'reports'}
        </span>
        <button
          type="button"
          onClick={() => void onRefresh()}
          className="inline-flex items-center gap-1.5 min-h-[34px] px-3 rounded-xl bg-white dark:bg-[#17243A] border border-slate-200 dark:border-[#293950] text-xs font-semibold text-[#0F2747] dark:text-[#73A8FF] active:scale-95 transition-all"
        >
          <RefreshCw size={13} />
          <span>Refresh</span>
        </button>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5 select-none">
        {(
          [
            { id: 'open', label: `Open (${counts.open})` },
            { id: 'resolved', label: `Resolved (${counts.resolved})` },
            { id: 'dismissed', label: `Dismissed (${counts.dismissed})` },
            { id: 'all', label: `All (${counts.all})` },
          ] as const
        ).map((tab) => {
          const active = filter === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`min-h-[34px] px-3 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 border transition-all ${
                active
                  ? 'bg-[#0F2747] dark:bg-[#19365F] text-white border-transparent dark:border-[#335688] shadow-xs'
                  : 'bg-white dark:bg-[#17243A] text-slate-600 dark:text-[#A7B4C7] border-slate-200/80 dark:border-[#293950]'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {errorMessage && (
        <div
          role="alert"
          className="bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900 rounded-2xl p-4 text-xs text-rose-700 dark:text-rose-300"
        >
          {errorMessage}
        </div>
      )}

      {loading ? (
        <LoadingListSkeleton count={3} />
      ) : filteredReports.length === 0 ? (
        <EmptyStateCard
          title="No reports here"
          description={
            filter === 'open'
              ? 'All student-reported content issues have been addressed.'
              : 'No reports match this status filter.'
          }
          actionLabel="Refresh"
          onAction={() => void onRefresh()}
        />
      ) : (
        <div className="space-y-3">
          {filteredReports.map((report) => {
            const topic = topicMap.get(report.topic_id);
            const unit = topic ? unitMap.get(topic.unit_id) : undefined;
            const subject = unit ? subjectMap.get(unit.subject_id) : undefined;
            const normalizedStatus = (report.status || 'open').toLowerCase();
            const isOpen = normalizedStatus === 'open';
            const isUpdating = updatingId?.startsWith(`${report.id}:`) ?? false;

            return (
              <section
                key={report.id}
                className="bg-white dark:bg-[#17243A] rounded-2xl p-4 border border-slate-100 dark:border-[#293950] shadow-sm space-y-3"
              >
                <div className="flex items-start justify-between gap-2.5">
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-mono-code font-semibold text-slate-500 dark:text-[#A7B4C7]">
                      <span>{subject?.code ?? 'BCA'}</span>
                      {unit && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>Unit {unit.unit_number}</span>
                        </>
                      )}
                      <span aria-hidden="true">·</span>
                      <span className="font-sans text-rose-600 dark:text-rose-400 font-bold">
                        {report.issue_type}
                      </span>
                    </div>

                    <h3 className="text-sm font-bold text-slate-900 dark:text-[#F1F5F9] leading-snug">
                      {topic?.title ?? 'Topic'}
                    </h3>
                  </div>

                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize shrink-0 ${
                      normalizedStatus === 'resolved'
                        ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300'
                        : normalizedStatus === 'dismissed'
                          ? 'bg-slate-100 dark:bg-[#111C2E] text-slate-600 dark:text-[#A7B4C7]'
                          : 'bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300'
                    }`}
                  >
                    {normalizedStatus}
                  </span>
                </div>

                <p className="text-xs sm:text-sm text-slate-700 dark:text-[#F1F5F9] leading-relaxed bg-[#F6F8FC] dark:bg-[#111C2E] border border-transparent dark:border-[#293950] rounded-xl p-3">
                  {report.description}
                </p>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                  <span className="inline-flex items-center gap-1 text-[11px] text-slate-400 dark:text-[#A7B4C7] tabular-nums">
                    <Flag size={11} />
                    <span>Reported {formatReportDate(report.created_at)}</span>
                  </span>

                  {subject && unit && topic && (
                    <button
                      type="button"
                      onClick={() =>
                        onOpenTopicNotes(subject.id, unit.id, topic.id)
                      }
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F2747] dark:text-[#73A8FF] hover:underline"
                    >
                      <FileEdit size={12} />
                      <span>Open Notes</span>
                    </button>
                  )}
                </div>

                {isOpen && (
                  <div className="grid grid-cols-2 gap-2 pt-1 border-t border-slate-100 dark:border-[#293950]">
                    <button
                      type="button"
                      disabled={isUpdating}
                      onClick={() => void handleAction(report, 'dismissed')}
                      className="min-h-[40px] px-3 rounded-xl border border-slate-200 dark:border-[#293950] bg-white dark:bg-[#111C2E] text-xs font-semibold text-slate-700 dark:text-[#F1F5F9] inline-flex items-center justify-center gap-1.5 hover:bg-slate-50 dark:hover:bg-[#19365F] active:scale-95 disabled:opacity-50"
                    >
                      {updatingId === `${report.id}:dismissed` ? (
                        <Loader2 size={14} className="animate-spin" />
                      ) : (
                        <XCircle size={14} />
                      )}
                      <span>Dismiss</span>
                    </button>

                    <button
                      type="button"
                      disabled={isUpdating}
                      onClick={() => void handleAction(report, 'resolved')}
                      className="min-h-[40px] px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 active:scale-95 disabled:opacity-50"
                    >
                      {updatingId === `${report.id}:resolved` ? (
                        <Loader2 size={14} className="animate-spin" />
                      ) : (
                        <CheckCircle2 size={14} />
                      )}
                      <span>Mark Resolved</span>
                    </button>
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
