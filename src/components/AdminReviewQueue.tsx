import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Eye,
  FileEdit,
  Loader2,
  MessageSquare,
  RefreshCw,
  Send,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { logAuditAction, normalizeSupabaseError } from '../hooks/useAcademicData';
import { supabase } from '../lib/supabase';
import type {
  ContentReview,
  ContentVersion,
  Subject,
  Topic,
  Unit,
  UserProfile,
} from '../types/academic';
import { ContentVersionStatusBadge } from './ContentVersionStatusBadge';
import { MarkdownRenderer } from './MarkdownRenderer';
import { EmptyStateCard, LoadingListSkeleton } from './StatusViews';
import { publishAppNotification } from '../utils/pushNotifications';

interface AdminReviewQueueProps {
  items: ContentVersion[];
  reviewsByVersionId: Record<string, ContentReview[]>;
  loading: boolean;
  errorMessage: string | null;
  subjects: Subject[];
  units: Unit[];
  topics: Topic[];
  profiles: UserProfile[];
  userId: string | null;
  onRefresh: () => Promise<void>;
  onRefreshSyllabus: () => Promise<void>;
  onOpenTopicNotes: (subjectId: string, unitId: string, topicId: string) => void;
  onFeedback: (
    feedback: { type: 'success' | 'error'; message: string } | null
  ) => void;
}

type QueueFilter =
  | 'all'
  | 'under_review'
  | 'draft'
  | 'revision_required'
  | 'approved';

function formatShortDateTime(iso?: string | null): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function AdminReviewQueue({
  items,
  reviewsByVersionId,
  loading,
  errorMessage,
  subjects,
  units,
  topics,
  profiles,
  userId,
  onRefresh,
  onRefreshSyllabus,
  onOpenTopicNotes,
  onFeedback,
}: AdminReviewQueueProps) {
  const [filter, setFilter] = useState<QueueFilter>('all');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [commentById, setCommentById] = useState<Record<string, string>>({});
  const [actingKey, setActingKey] = useState<string | null>(null);
  const [confirmDeleteTarget, setConfirmDeleteTarget] = useState<{
    version: ContentVersion;
    topicTitle: string;
  } | null>(null);

  const subjectMap = useMemo(
    () => new Map(subjects.map((s) => [s.id, s])),
    [subjects]
  );
  const unitMap = useMemo(() => new Map(units.map((u) => [u.id, u])), [units]);
  const topicMap = useMemo(
    () => new Map(topics.map((t) => [t.id, t])),
    [topics]
  );
  const profileMap = useMemo(
    () => new Map(profiles.map((p) => [p.id, p])),
    [profiles]
  );

  const filteredItems = useMemo(() => {
    if (filter === 'all') return items;
    return items.filter((item) => item.status.toLowerCase() === filter);
  }, [filter, items]);

  const counts = useMemo(() => {
    const c = {
      all: items.length,
      under_review: 0,
      draft: 0,
      revision_required: 0,
      approved: 0,
    };
    for (const item of items) {
      const s = item.status.toLowerCase();
      if (s === 'under_review') c.under_review += 1;
      else if (s === 'draft') c.draft += 1;
      else if (s === 'revision_required') c.revision_required += 1;
      else if (s === 'approved') c.approved += 1;
    }
    return c;
  }, [items]);

  const resolveContext = (topicId: string) => {
    const topic = topicMap.get(topicId);
    const unit = topic ? unitMap.get(topic.unit_id) : undefined;
    const subject = unit ? subjectMap.get(unit.subject_id) : undefined;
    return { topic, unit, subject };
  };

  const resolvePersonName = (id?: string | null) => {
    if (!id) return 'Editor';
    const prof = profileMap.get(id);
    return prof?.full_name?.trim() || prof?.email?.split('@')[0] || 'Staff';
  };

  const handleTransition = async (
    version: ContentVersion,
    nextStatus: 'under_review' | 'approved' | 'revision_required' | 'published'
  ) => {
    const comment = (commentById[version.id] ?? '').trim();
    if (nextStatus === 'revision_required' && comment.length < 3) {
      onFeedback({
        type: 'error',
        message: 'Please enter a review comment before requesting a revision.',
      });
      return;
    }

    setActingKey(`${version.id}:${nextStatus}`);
    onFeedback(null);

    const nowIso = new Date().toISOString();
    const { topic, subject } = resolveContext(version.topic_id);

    const updatePayload: Record<string, unknown> = {
      status: nextStatus,
      reviewer_id: userId,
      updated_at: nowIso,
    };
    if (comment) {
      updatePayload.review_notes = comment;
    }
    if (nextStatus === 'published') {
      updatePayload.published_at = nowIso;
    }

    const { error: updateError } = await supabase
      .from('content_versions')
      .update(updatePayload)
      .eq('id', version.id);

    if (updateError) {
      onFeedback({
        type: 'error',
        message: normalizeSupabaseError(updateError).message,
      });
      setActingKey(null);
      return;
    }

    // Record review feedback/decision in content_reviews
    if (
      comment ||
      nextStatus === 'revision_required' ||
      nextStatus === 'approved' ||
      nextStatus === 'published'
    ) {
      const { error: revErr } = await supabase.from('content_reviews').insert({
        content_version_id: version.id,
        reviewer_id: userId,
        decision: nextStatus,
        comment:
          comment ||
          (nextStatus === 'published'
            ? 'Approved and published.'
            : nextStatus === 'approved'
              ? 'Approved for publishing.'
              : null),
      });
      if (revErr) {
        onFeedback({
          type: 'error',
          message: `Status updated, but review log failed: ${normalizeSupabaseError(revErr).message}`,
        });
      }
    }

    if (nextStatus === 'published') {
      await logAuditAction({
        actorId: userId,
        action: 'publish_note',
        targetId: version.id,
        details: {
          topic_id: version.topic_id,
          topic_title: topic?.title ?? 'Topic',
          subject_code: subject?.code ?? '',
          version_number: version.version_number,
          comment: comment || null,
        },
      });

      await publishAppNotification({
        title: `New Notes Published · ${subject?.code ?? 'BCA'}`,
        body: `${topic?.title ?? 'Topic'} (v${version.version_number}) is now live.`,
        subject_code: subject?.code ?? null,
        material_type: 'notes',
        target_route: subject?.code
          ? `/?subject=${encodeURIComponent(subject.code)}`
          : '/',
      });
    } else if (nextStatus === 'revision_required') {
      await logAuditAction({
        actorId: userId,
        action: 'request_revision',
        targetId: version.id,
        details: {
          topic_id: version.topic_id,
          topic_title: topic?.title ?? 'Topic',
          subject_code: subject?.code ?? '',
          version_number: version.version_number,
          comment,
        },
      });
    }

    setCommentById((prev) => ({ ...prev, [version.id]: '' }));
    await Promise.all([onRefresh(), onRefreshSyllabus()]);
    setActingKey(null);

    const statusText =
      nextStatus === 'published'
        ? `v${version.version_number} approved & published live.`
        : nextStatus === 'approved'
          ? `v${version.version_number} marked approved.`
          : nextStatus === 'revision_required'
            ? `Revision requested for v${version.version_number}.`
            : `v${version.version_number} moved to Under Review.`;

    onFeedback({ type: 'success', message: statusText });
  };

  const handleDeletePendingVersion = async () => {
    if (!confirmDeleteTarget) return;
    const { version } = confirmDeleteTarget;
    if (version.status.toLowerCase() === 'published') {
      setConfirmDeleteTarget(null);
      return;
    }

    setActingKey(`${version.id}:delete`);
    onFeedback(null);

    await supabase
      .from('content_reviews')
      .delete()
      .eq('content_version_id', version.id);

    const { error: deleteError } = await supabase
      .from('content_versions')
      .delete()
      .eq('id', version.id);

    if (deleteError) {
      onFeedback({
        type: 'error',
        message: normalizeSupabaseError(deleteError).message,
      });
      setActingKey(null);
      return;
    }

    if (expandedId === version.id) {
      setExpandedId(null);
    }
    setConfirmDeleteTarget(null);
    await Promise.all([onRefresh(), onRefreshSyllabus()]);
    setActingKey(null);
    onFeedback({
      type: 'success',
      message: `Deleted pending note v${version.version_number}.`,
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-slate-500 dark:text-[#A7B4C7]">
          {items.length} pending {items.length === 1 ? 'version' : 'versions'}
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

      {/* Filter Chips */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5 select-none">
        {(
          [
            { id: 'all', label: `All (${counts.all})` },
            { id: 'under_review', label: `Under Review (${counts.under_review})` },
            { id: 'draft', label: `Draft (${counts.draft})` },
            {
              id: 'revision_required',
              label: `Revision (${counts.revision_required})`,
            },
            { id: 'approved', label: `Approved (${counts.approved})` },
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
      ) : filteredItems.length === 0 ? (
        <EmptyStateCard
          title="Review queue is clear"
          description="No note versions currently match this filter."
          actionLabel="Refresh Queue"
          onAction={() => void onRefresh()}
        />
      ) : (
        <div className="space-y-3">
          {filteredItems.map((version) => {
            const { topic, unit, subject } = resolveContext(version.topic_id);
            const isExpanded = expandedId === version.id;
            const reviews = reviewsByVersionId[version.id] ?? [];
            const status = version.status.toLowerCase();
            const isActing = actingKey?.startsWith(`${version.id}:`) ?? false;

            return (
              <section
                key={version.id}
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
                      <span className="text-[#0F2747] dark:text-[#73A8FF]">
                        v{version.version_number}
                      </span>
                    </div>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-[#F1F5F9] leading-snug">
                      {topic?.title ?? 'Untitled Topic'}
                    </h3>
                    <p className="text-[11px] text-slate-400 dark:text-[#A7B4C7]">
                      By {resolvePersonName(version.author_id)} ·{' '}
                      {formatShortDateTime(
                        version.updated_at || version.created_at
                      )}
                    </p>
                  </div>

                  <ContentVersionStatusBadge status={version.status} />
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setExpandedId((prev) =>
                        prev === version.id ? null : version.id
                      )
                    }
                    className="flex-1 min-w-[130px] min-h-[38px] px-3 rounded-xl bg-[#F6F8FC] dark:bg-[#111C2E] border border-transparent dark:border-[#293950] text-xs font-semibold text-[#0F2747] dark:text-[#73A8FF] inline-flex items-center justify-center gap-1.5 hover:bg-slate-100 dark:hover:bg-[#19365F] transition-colors"
                  >
                    <Eye size={14} />
                    <span>{isExpanded ? 'Hide Content' : 'Inspect & Review'}</span>
                  </button>

                  {subject && unit && topic && (
                    <button
                      type="button"
                      onClick={() =>
                        onOpenTopicNotes(subject.id, unit.id, topic.id)
                      }
                      className="min-h-[38px] px-3 rounded-xl border border-slate-200 dark:border-[#293950] bg-white dark:bg-[#111C2E] text-xs font-semibold text-slate-700 dark:text-[#F1F5F9] inline-flex items-center gap-1.5 hover:bg-slate-50 dark:hover:bg-[#19365F]"
                    >
                      <FileEdit size={13} />
                      <span>Edit</span>
                    </button>
                  )}

                  <button
                    type="button"
                    disabled={isActing}
                    onClick={() =>
                      setConfirmDeleteTarget({
                        version,
                        topicTitle: topic?.title ?? 'Untitled Topic',
                      })
                    }
                    className="min-h-[38px] px-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-xs font-semibold text-rose-700 dark:text-rose-300 inline-flex items-center gap-1.5 hover:bg-rose-100 dark:hover:bg-rose-950 active:scale-95 transition-all disabled:opacity-50"
                  >
                    <Trash2 size={13} />
                    <span>Delete / Reject</span>
                  </button>
                </div>

                {isExpanded && (
                  <div className="pt-2 border-t border-slate-100 dark:border-[#293950] space-y-3">
                    {/* Content Preview */}
                    <div className="max-h-72 overflow-y-auto rounded-2xl p-3.5 bg-[#F6F8FC] dark:bg-[#0B1220] border border-slate-200/70 dark:border-[#293950]">
                      <MarkdownRenderer markdown={version.body_markdown} />
                    </div>

                    {/* Prior Review Comments */}
                    {reviews.length > 0 && (
                      <div className="space-y-1.5">
                        <p className="text-[11px] font-bold text-slate-500 dark:text-[#A7B4C7] flex items-center gap-1.5">
                          <MessageSquare size={12} />
                          <span>Review History ({reviews.length})</span>
                        </p>
                        <div className="space-y-1.5">
                          {reviews.map((rev) => (
                            <div
                              key={rev.id}
                              className="rounded-xl p-2.5 bg-slate-50 dark:bg-[#111C2E] border border-slate-200/60 dark:border-[#293950] text-xs space-y-0.5"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-semibold text-slate-800 dark:text-[#F1F5F9]">
                                  {resolvePersonName(rev.reviewer_id)} ·{' '}
                                  <span className="capitalize text-[#0F2747] dark:text-[#73A8FF]">
                                    {rev.decision.replace('_', ' ')}
                                  </span>
                                </span>
                                <span className="text-[10px] text-slate-400 dark:text-[#A7B4C7] tabular-nums">
                                  {formatShortDateTime(rev.created_at)}
                                </span>
                              </div>
                              {rev.comment && (
                                <p className="text-slate-600 dark:text-[#A7B4C7] leading-relaxed">
                                  {rev.comment}
                                </p>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Reviewer Comment Box */}
                    <div className="space-y-1.5">
                      <label className="block text-[11px] font-semibold text-slate-600 dark:text-[#A7B4C7]">
                        Review Comment (saved to content_reviews)
                      </label>
                      <textarea
                        rows={2}
                        value={commentById[version.id] ?? ''}
                        onChange={(e) =>
                          setCommentById((prev) => ({
                            ...prev,
                            [version.id]: e.target.value,
                          }))
                        }
                        placeholder="Add review notes or requested changes..."
                        className="w-full p-2.5 rounded-xl bg-slate-50 dark:bg-[#111C2E] border border-slate-200 dark:border-[#293950] text-xs text-slate-900 dark:text-[#F1F5F9] placeholder:text-slate-400 dark:placeholder:text-[#A7B4C7]/60 focus:outline-none focus:ring-2 focus:ring-[#0F2747] dark:focus:ring-[#73A8FF] resize-none"
                      />
                    </div>

                    {/* Lifecycle Action Buttons */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {status === 'draft' && (
                        <button
                          type="button"
                          disabled={isActing}
                          onClick={() =>
                            void handleTransition(version, 'under_review')
                          }
                          className="min-h-[40px] px-3 rounded-xl bg-blue-50 dark:bg-[#19365F]/80 border border-blue-200 dark:border-[#335688] text-xs font-bold text-blue-700 dark:text-[#73A8FF] inline-flex items-center justify-center gap-1.5 active:scale-95 disabled:opacity-50"
                        >
                          <Clock size={14} />
                          <span>Move to Under Review</span>
                        </button>
                      )}

                      {(status === 'draft' || status === 'under_review') && (
                        <button
                          type="button"
                          disabled={isActing}
                          onClick={() =>
                            void handleTransition(version, 'approved')
                          }
                          className="min-h-[40px] px-3 rounded-xl bg-teal-50 dark:bg-teal-950/60 border border-teal-200 dark:border-teal-800 text-xs font-bold text-teal-700 dark:text-teal-300 inline-flex items-center justify-center gap-1.5 active:scale-95 disabled:opacity-50"
                        >
                          <ShieldCheck size={14} />
                          <span>Mark Approved</span>
                        </button>
                      )}

                      <button
                        type="button"
                        disabled={isActing}
                        onClick={() =>
                          void handleTransition(version, 'revision_required')
                        }
                        className="min-h-[40px] px-3 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 text-xs font-bold text-rose-700 dark:text-rose-300 inline-flex items-center justify-center gap-1.5 active:scale-95 disabled:opacity-50"
                      >
                        {actingKey === `${version.id}:revision_required` ? (
                          <Loader2 size={14} className="animate-spin" />
                        ) : (
                          <AlertTriangle size={14} />
                        )}
                        <span>Request Revision</span>
                      </button>

                      <button
                        type="button"
                        disabled={isActing}
                        onClick={() =>
                          void handleTransition(version, 'published')
                        }
                        className="min-h-[40px] px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 active:scale-95 disabled:opacity-50 sm:col-span-2"
                      >
                        {actingKey === `${version.id}:published` ? (
                          <Loader2 size={14} className="animate-spin" />
                        ) : status === 'approved' ? (
                          <Send size={14} />
                        ) : (
                          <CheckCircle2 size={14} />
                        )}
                        <span>
                          {status === 'approved'
                            ? 'Publish Live Now'
                            : 'Approve & Publish'}
                        </span>
                      </button>
                    </div>
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}

      {confirmDeleteTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="review-delete-modal-title"
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="w-full max-w-sm bg-white dark:bg-[#17243A] rounded-3xl p-5 border border-slate-200 dark:border-[#293950] shadow-xl space-y-4">
            <div className="flex items-start gap-3">
              <div className="h-10 w-10 rounded-2xl bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
                <Trash2 size={19} />
              </div>
              <div className="space-y-1 min-w-0">
                <h2
                  id="review-delete-modal-title"
                  className="font-display text-base font-bold text-slate-900 dark:text-[#F1F5F9]"
                >
                  Delete / Reject Note?
                </h2>
                <p className="text-xs text-slate-600 dark:text-[#A7B4C7] leading-relaxed">
                  Permanently delete pending{' '}
                  <span className="font-mono-code font-semibold text-slate-900 dark:text-[#F1F5F9]">
                    v{confirmDeleteTarget.version.version_number}
                  </span>{' '}
                  of{' '}
                  <span className="font-semibold text-slate-900 dark:text-[#F1F5F9]">
                    &ldquo;{confirmDeleteTarget.topicTitle}&rdquo;
                  </span>{' '}
                  from Supabase before publishing?
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                disabled={actingKey === `${confirmDeleteTarget.version.id}:delete`}
                onClick={() => setConfirmDeleteTarget(null)}
                className="min-h-[42px] rounded-xl border border-slate-200 dark:border-[#293950] bg-white dark:bg-[#111C2E] text-xs font-semibold text-slate-700 dark:text-[#F1F5F9] disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={actingKey === `${confirmDeleteTarget.version.id}:delete`}
                onClick={() => void handleDeletePendingVersion()}
                className="min-h-[42px] rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold disabled:opacity-50"
              >
                {actingKey === `${confirmDeleteTarget.version.id}:delete`
                  ? 'Deleting...'
                  : 'Delete / Reject'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
