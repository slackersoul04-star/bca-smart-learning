import {
  AlertCircle,
  ArrowLeft,
  BellRing,
  BookOpen,
  BookOpenCheck,
  Calendar,
  CheckCircle2,
  ClipboardList,
  Clock,
  Database,
  Eye,
  FileEdit,
  Flag,
  FolderUp,
  GraduationCap,
  History,
  Layers,
  MessageSquare,
  Plus,
  RefreshCw,
  RotateCcw,
  Send,
  ShieldCheck,
  Trash2,
  Users,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import {
  logAuditAction,
  normalizeSupabaseError,
  useAuditLogs,
  useContentReports,
  useReviewQueue,
  useSyllabusSnapshot,
  useTopicContentHistory,
  useUserProfiles,
} from '../hooks/useAcademicData';
import { supabase } from '../lib/supabase';
import {
  getSubjectVisual,
  sortSubjectsLogically,
} from '../lib/subjectVisuals';
import type { Subject, Topic, Unit, UserProfile } from '../types/academic';
import { AdminAuditLogs } from './AdminAuditLogs';
import { AdminFileManager } from './AdminFileManager';
import { AdminQuestionBookManager } from './AdminQuestionBookManager';
import { AdminQuestionManager } from './AdminQuestionManager';
import { AdminQuizManager } from './AdminQuizManager';
import { AdminReportsInbox } from './AdminReportsInbox';
import { AdminReviewQueue } from './AdminReviewQueue';
import { ContentVersionStatusBadge } from './ContentVersionStatusBadge';
import { MarkdownRenderer } from './MarkdownRenderer';
import { EmptyStateCard, LoadingListSkeleton } from './StatusViews';
import {
  publishAppNotification,
  type PublishAppNotificationInput,
} from '../utils/pushNotifications';

interface AdminScreenProps {
  subjects: Subject[];
  userRole: string;
  userId: string | null;
  onRefreshSubjects: () => void;
}

type AdminView =
  | 'menu'
  | 'review_queue'
  | 'reports'
  | 'audit'
  | 'students'
  | 'structure'
  | 'notes'
  | 'questions'
  | 'quizzes'
  | 'question_book'
  | 'files'
  | 'alerts'
  | 'overview';

function formatJoinedDate(isoDate: string): string {
  try {
    return new Date(isoDate).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  } catch {
    return isoDate;
  }
}

export function AdminScreen({
  subjects,
  userRole,
  userId,
  onRefreshSubjects,
}: AdminScreenProps) {
  const [view, setView] = useState<AdminView>('menu');

  const { snapshot, loading, error, refetch } = useSyllabusSnapshot();
  const {
    profiles,
    loading: profilesLoading,
    error: profilesError,
    refetch: refetchProfiles,
  } = useUserProfiles(true);
  const {
    items: reviewQueueItems,
    reviewsByVersionId: queueReviews,
    loading: queueLoading,
    error: queueError,
    refetch: refetchQueue,
  } = useReviewQueue(true);
  const {
    reports,
    loading: reportsLoading,
    error: reportsError,
    refetch: refetchReports,
    updateReportStatus,
  } = useContentReports(true);
  const {
    logs: auditLogs,
    loading: auditLoading,
    error: auditError,
    refetch: refetchAudit,
  } = useAuditLogs(view === 'audit');

  const orderedSubjects = sortSubjectsLogically(subjects);
  const isFullAdmin = userRole.toLowerCase() === 'admin';
  const openReportsCount = useMemo(
    () =>
      reports.filter((r) => (r.status || 'open').toLowerCase() === 'open')
        .length,
    [reports]
  );
  const profileMap = useMemo(
    () => new Map(profiles.map((p) => [p.id, p])),
    [profiles]
  );

  // Add/Edit Units & Topics state
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>(
    orderedSubjects[0]?.id ?? ''
  );
  const [structureMode, setStructureMode] = useState<'unit' | 'topic'>('unit');
  const [editingUnitId, setEditingUnitId] = useState<string | null>(null);
  const [unitNumber, setUnitNumber] = useState('1');
  const [unitTitle, setUnitTitle] = useState('');

  const [selectedUnitId, setSelectedUnitId] = useState<string>('');
  const [editingTopicId, setEditingTopicId] = useState<string | null>(null);
  const [topicOrderIndex, setTopicOrderIndex] = useState('1');
  const [topicTitle, setTopicTitle] = useState('');
  const [topicObjectives, setTopicObjectives] = useState('');

  // Write / Versioned Notes state
  const [notesTopicId, setNotesTopicId] = useState<string>('');
  const [notesMarkdown, setNotesMarkdown] = useState('');
  const [notesPreview, setNotesPreview] = useState(false);
  const [previewHistoryVersionId, setPreviewHistoryVersionId] = useState<
    string | null
  >(null);
  const [addingInlineTopic, setAddingInlineTopic] = useState(false);
  const [inlineTopicTitle, setInlineTopicTitle] = useState('');

  // Custom Alert Composer state
  const [alertTitle, setAlertTitle] = useState('');
  const [alertBody, setAlertBody] = useState('');
  const [alertSubjectCode, setAlertSubjectCode] = useState('');
  const [alertMaterialType, setAlertMaterialType] =
    useState<PublishAppNotificationInput['material_type']>('custom');
  const [alertTargetRoute, setAlertTargetRoute] = useState('/');
  const [sendingAlert, setSendingAlert] = useState(false);
  const [creatingInlineTopic, setCreatingInlineTopic] = useState(false);
  const [updatingRoleId, setUpdatingRoleId] = useState<string | null>(null);
  const [confirmDeleteTopic, setConfirmDeleteTopic] = useState<Topic | null>(
    null
  );
  const [deletingTopic, setDeletingTopic] = useState(false);
  const [confirmDeleteVersion, setConfirmDeleteVersion] = useState<{
    id: string;
    versionNumber: number;
  } | null>(null);
  const [deletingVersion, setDeletingVersion] = useState(false);

  const {
    versions: topicVersions,
    reviewsByVersionId: topicReviews,
    loading: loadingNotes,
    refetch: refetchTopicHistory,
  } = useTopicContentHistory(view === 'notes' ? notesTopicId || null : null);

  // Mutation status
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  useEffect(() => {
    if (!selectedSubjectId && orderedSubjects[0]?.id) {
      setSelectedSubjectId(orderedSubjects[0].id);
    }
  }, [orderedSubjects, selectedSubjectId]);

  const subjectUnits = useMemo(
    () =>
      snapshot.units
        .filter((u) => u.subject_id === selectedSubjectId)
        .sort((a, b) => a.unit_number - b.unit_number),
    [snapshot.units, selectedSubjectId]
  );

  useEffect(() => {
    if (subjectUnits.length > 0) {
      const stillExists = subjectUnits.some((u) => u.id === selectedUnitId);
      if (!stillExists) {
        setSelectedUnitId(subjectUnits[0].id);
        setNotesTopicId('');
        setNotesMarkdown('');
        setPreviewHistoryVersionId(null);
      }
    } else {
      setSelectedUnitId('');
      setNotesTopicId('');
      setNotesMarkdown('');
      setPreviewHistoryVersionId(null);
    }
  }, [selectedSubjectId, subjectUnits, selectedUnitId]);

  const unitTopics = useMemo(
    () =>
      snapshot.topics
        .filter((t) => t.unit_id === selectedUnitId)
        .sort((a, b) => a.order_index - b.order_index),
    [snapshot.topics, selectedUnitId]
  );

  useEffect(() => {
    if (unitTopics.length > 0) {
      const stillExists = unitTopics.some((t) => t.id === notesTopicId);
      if (!stillExists) {
        setNotesTopicId(unitTopics[0].id);
        setNotesMarkdown('');
        setPreviewHistoryVersionId(null);
      }
    } else {
      setNotesTopicId('');
      setNotesMarkdown('');
      setPreviewHistoryVersionId(null);
    }
  }, [selectedUnitId, unitTopics, notesTopicId]);

  useEffect(() => {
    if (view !== 'notes') {
      return;
    }
    if (!notesTopicId) {
      setNotesMarkdown('');
      setPreviewHistoryVersionId(null);
      return;
    }
    if (loadingNotes) {
      return;
    }
    const latest = topicVersions[0];
    if (latest && latest.topic_id === notesTopicId) {
      setNotesMarkdown(latest.body_markdown ?? '');
    } else {
      setNotesMarkdown('');
    }
    setPreviewHistoryVersionId(null);
  }, [view, notesTopicId, loadingNotes, topicVersions]);

  const handleNotesSubjectChange = (nextSubjectId: string) => {
    setSelectedSubjectId(nextSubjectId);
    setSelectedUnitId('');
    setNotesTopicId('');
    setNotesMarkdown('');
    setNotesPreview(false);
    setPreviewHistoryVersionId(null);
    setAddingInlineTopic(false);
    setInlineTopicTitle('');
    setFeedback(null);
  };

  const handleNotesUnitChange = (nextUnitId: string) => {
    setSelectedUnitId(nextUnitId);
    setNotesTopicId('');
    setNotesMarkdown('');
    setNotesPreview(false);
    setPreviewHistoryVersionId(null);
    setAddingInlineTopic(false);
    setInlineTopicTitle('');
    setFeedback(null);
  };

  const handleNotesTopicChange = (nextTopicId: string) => {
    setNotesTopicId(nextTopicId);
    setNotesMarkdown('');
    setNotesPreview(false);
    setPreviewHistoryVersionId(null);
    setFeedback(null);
  };

  const handleCreateInlineTopic = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = inlineTopicTitle.trim();
    if (!selectedUnitId || !cleanTitle || creatingInlineTopic) return;

    setCreatingInlineTopic(true);
    setFeedback(null);

    const nextOrder =
      unitTopics.reduce(
        (maxOrder, t) => Math.max(maxOrder, Number(t.order_index) || 0),
        0
      ) + 1;

    const { data: created, error: insertErr } = await supabase
      .from('topics')
      .insert({
        unit_id: selectedUnitId,
        order_index: nextOrder,
        title: cleanTitle,
      })
      .select('*')
      .single();

    if (insertErr || !created) {
      setFeedback({
        type: 'error',
        message: insertErr
          ? normalizeSupabaseError(insertErr).message
          : 'Could not create topic.',
      });
      setCreatingInlineTopic(false);
      return;
    }

    const createdTopic = created as Topic;
    await refetch();
    setNotesTopicId(createdTopic.id);
    setNotesMarkdown('');
    setPreviewHistoryVersionId(null);
    setInlineTopicTitle('');
    setAddingInlineTopic(false);
    setCreatingInlineTopic(false);
    setFeedback({
      type: 'success',
      message: `Topic "${createdTopic.title}" added and selected.`,
    });
  };

  const handleConfirmDeleteTopic = async () => {
    if (!confirmDeleteTopic || deletingTopic) return;
    const targetTopic = confirmDeleteTopic;
    setDeletingTopic(true);
    setFeedback(null);

    let { error: delErr } = await supabase
      .from('topics')
      .delete()
      .eq('id', targetTopic.id);

    // If foreign key constraints block direct delete, clean up dependent records first
    if (delErr && delErr.code === '23503') {
      const { data: vers } = await supabase
        .from('content_versions')
        .select('id')
        .eq('topic_id', targetTopic.id);
      const verIds = ((vers as { id: string }[] | null) ?? []).map((v) => v.id);
      if (verIds.length > 0) {
        await supabase
          .from('content_reviews')
          .delete()
          .in('content_version_id', verIds);
      }
      await Promise.all([
        supabase.from('content_versions').delete().eq('topic_id', targetTopic.id),
        supabase.from('user_topic_progress').delete().eq('topic_id', targetTopic.id),
        supabase.from('user_bookmarks').delete().eq('topic_id', targetTopic.id),
        supabase.from('content_reports').delete().eq('topic_id', targetTopic.id),
        supabase.from('questions').delete().eq('topic_id', targetTopic.id),
      ]);

      const retryRes = await supabase
        .from('topics')
        .delete()
        .eq('id', targetTopic.id);
      delErr = retryRes.error;
    }

    if (delErr) {
      setFeedback({
        type: 'error',
        message: normalizeSupabaseError(delErr).message,
      });
      setDeletingTopic(false);
      return;
    }

    if (notesTopicId === targetTopic.id) {
      setNotesTopicId('');
      setNotesMarkdown('');
      setPreviewHistoryVersionId(null);
    }
    setConfirmDeleteTopic(null);
    setDeletingTopic(false);
    await Promise.all([refetch(), refetchQueue()]);
    setFeedback({
      type: 'success',
      message: `Topic "${targetTopic.title}" deleted from Supabase.`,
    });
  };

  const handleConfirmDeleteVersion = async () => {
    if (!confirmDeleteVersion || deletingVersion) return;
    const targetVer = confirmDeleteVersion;
    setDeletingVersion(true);
    setFeedback(null);

    await supabase
      .from('content_reviews')
      .delete()
      .eq('content_version_id', targetVer.id);

    const { error: delErr } = await supabase
      .from('content_versions')
      .delete()
      .eq('id', targetVer.id);

    if (delErr) {
      setFeedback({
        type: 'error',
        message: normalizeSupabaseError(delErr).message,
      });
      setDeletingVersion(false);
      return;
    }

    if (previewHistoryVersionId === targetVer.id) {
      setPreviewHistoryVersionId(null);
    }
    setConfirmDeleteVersion(null);
    setDeletingVersion(false);
    await Promise.all([refetchTopicHistory(), refetchQueue(), refetch()]);
    setFeedback({
      type: 'success',
      message: `Pending note v${targetVer.versionNumber} deleted.`,
    });
  };

  const handleSaveUnit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSubjectId || !unitTitle.trim()) return;
    setSaving(true);
    setFeedback(null);

    const parsedUnitNumber = Math.max(1, Number(unitNumber) || 1);

    const result = editingUnitId
      ? await supabase
          .from('units')
          .update({
            unit_number: parsedUnitNumber,
            title: unitTitle.trim(),
          })
          .eq('id', editingUnitId)
      : await supabase.from('units').insert({
          subject_id: selectedSubjectId,
          unit_number: parsedUnitNumber,
          title: unitTitle.trim(),
        });

    if (result.error) {
      const err = normalizeSupabaseError(result.error);
      setFeedback({ type: 'error', message: err.message });
    } else {
      setFeedback({
        type: 'success',
        message: editingUnitId ? 'Unit updated.' : 'Unit added to Supabase.',
      });
      setEditingUnitId(null);
      setUnitTitle('');
      setUnitNumber(String(subjectUnits.length + (editingUnitId ? 1 : 2)));
      await refetch();
      onRefreshSubjects();
    }
    setSaving(false);
  };

  const handleSaveTopic = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUnitId || !topicTitle.trim()) return;
    setSaving(true);
    setFeedback(null);

    const parsedOrder = Math.max(1, Number(topicOrderIndex) || 1);
    const parsedObjectives = topicObjectives
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);

    const payload = {
      unit_id: selectedUnitId,
      order_index: parsedOrder,
      title: topicTitle.trim(),
      learning_objectives: parsedObjectives.length > 0 ? parsedObjectives : null,
    };

    const result = editingTopicId
      ? await supabase.from('topics').update(payload).eq('id', editingTopicId)
      : await supabase.from('topics').insert(payload);

    if (result.error) {
      const err = normalizeSupabaseError(result.error);
      setFeedback({ type: 'error', message: err.message });
    } else {
      setFeedback({
        type: 'success',
        message: editingTopicId ? 'Topic updated.' : 'Topic added to Supabase.',
      });
      setEditingTopicId(null);
      setTopicTitle('');
      setTopicObjectives('');
      setTopicOrderIndex(String(unitTopics.length + (editingTopicId ? 1 : 2)));
      await refetch();
    }
    setSaving(false);
  };

  const handleSaveNoteVersion = async (
    targetStatus: 'draft' | 'under_review' | 'published'
  ) => {
    const topicBelongsToUnit = unitTopics.some((t) => t.id === notesTopicId);
    if (
      !selectedUnitId ||
      !notesTopicId ||
      !topicBelongsToUnit ||
      !notesMarkdown.trim() ||
      saving
    ) {
      return;
    }
    if (targetStatus === 'published' && !isFullAdmin) {
      return;
    }
    setSaving(true);
    setFeedback(null);

    const { data: existingRows, error: fetchErr } = await supabase
      .from('content_versions')
      .select('id, version_number, status')
      .eq('topic_id', notesTopicId)
      .order('version_number', { ascending: false })
      .limit(1);

    if (fetchErr) {
      setFeedback({
        type: 'error',
        message: normalizeSupabaseError(fetchErr).message,
      });
      setSaving(false);
      return;
    }

    const latest = existingRows?.[0] as
      | { id: string; version_number: number; status: string }
      | undefined;
    const nowIso = new Date().toISOString();
    const currentSubject = orderedSubjects.find((s) => s.id === selectedSubjectId);
    const currentTopic = unitTopics.find((t) => t.id === notesTopicId);

    const notifyPublished = async (versionNum: number) => {
      await logAuditAction({
        actorId: userId,
        action: 'publish_note',
        targetId: notesTopicId,
        details: {
          topic_id: notesTopicId,
          topic_title: currentTopic?.title ?? 'Topic',
          subject_code: currentSubject?.code ?? '',
          version_number: versionNum,
        },
      });
      await publishAppNotification({
        title: `New Notes Published · ${currentSubject?.code ?? 'BCA'}`,
        body: `${currentTopic?.title ?? 'Topic'} (v${versionNum}) is now live.`,
        subject_code: currentSubject?.code ?? null,
        material_type: 'notes',
        target_route: currentSubject?.code
          ? `/?subject=${encodeURIComponent(currentSubject.code)}`
          : '/',
      });
    };

    // If the latest version is an active draft, update it in place; otherwise
    // (published, approved, under_review, revision_required, or none), create a
    // new incremented version_number so the live published note remains untouched.
    if (latest && latest.status.toLowerCase() === 'draft') {
      const updatePayload: Record<string, unknown> = {
        body_markdown: notesMarkdown,
        status: targetStatus,
        author_id: userId,
        updated_at: nowIso,
      };
      if (targetStatus === 'published') {
        updatePayload.published_at = nowIso;
        updatePayload.reviewer_id = userId;
      }

      const { error: updateErr } = await supabase
        .from('content_versions')
        .update(updatePayload)
        .eq('id', latest.id);

      if (updateErr) {
        setFeedback({
          type: 'error',
          message: normalizeSupabaseError(updateErr).message,
        });
      } else {
        if (targetStatus === 'published') {
          await notifyPublished(latest.version_number);
        }
        setFeedback({
          type: 'success',
          message:
            targetStatus === 'published'
              ? `Version v${latest.version_number} published live and students notified.`
              : targetStatus === 'under_review'
                ? `Version v${latest.version_number} submitted for review.`
                : `Draft v${latest.version_number} saved.`,
        });
        await Promise.all([refetchTopicHistory(), refetchQueue(), refetch()]);
      }
      setSaving(false);
      return;
    }

    const nextVersion = latest ? Number(latest.version_number) + 1 : 1;
    const insertPayload: Record<string, unknown> = {
      topic_id: notesTopicId,
      version_number: nextVersion,
      body_markdown: notesMarkdown,
      status: targetStatus,
      author_id: userId,
      updated_at: nowIso,
    };
    if (targetStatus === 'published') {
      insertPayload.published_at = nowIso;
      insertPayload.reviewer_id = userId;
    }

    const { error: insertErr } = await supabase
      .from('content_versions')
      .insert(insertPayload);

    if (insertErr) {
      setFeedback({
        type: 'error',
        message: normalizeSupabaseError(insertErr).message,
      });
    } else {
      if (targetStatus === 'published') {
        await notifyPublished(nextVersion);
      }
      setFeedback({
        type: 'success',
        message:
          targetStatus === 'published'
            ? `Version v${nextVersion} published live and students notified.`
            : targetStatus === 'under_review'
              ? `New version v${nextVersion} submitted for review. Live notes remain active until approved.`
              : `Saved as new draft v${nextVersion}. Live notes remain active until approved.`,
      });
      await Promise.all([refetchTopicHistory(), refetchQueue(), refetch()]);
    }
    setSaving(false);
  };

  const handleSendCustomAlert = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!alertTitle.trim() || !alertBody.trim() || sendingAlert) return;

    setSendingAlert(true);
    setFeedback(null);

    const resolvedRoute =
      alertTargetRoute === 'subject' && alertSubjectCode
        ? `/?subject=${encodeURIComponent(alertSubjectCode)}`
        : alertTargetRoute === 'subject'
          ? '/'
          : alertTargetRoute;

    const res = await publishAppNotification({
      title: alertTitle.trim(),
      body: alertBody.trim(),
      subject_code: alertSubjectCode || null,
      material_type: alertMaterialType,
      target_route: resolvedRoute,
    });

    if (!res.ok) {
      setFeedback({
        type: 'error',
        message: res.error ?? 'Failed to publish alert to app_notifications.',
      });
    } else {
      setFeedback({
        type: 'success',
        message: 'Custom alert broadcast to students and saved in notifications feed.',
      });
      setAlertTitle('');
      setAlertBody('');
    }
    setSendingAlert(false);
  };

  const handleChangeUserRole = async (
    targetUser: UserProfile,
    nextRole: 'student' | 'reviewer' | 'admin'
  ) => {
    if (!isFullAdmin || targetUser.id === userId) return;
    const prevRole = (targetUser.role || 'student').toLowerCase();
    if (prevRole === nextRole) return;

    setUpdatingRoleId(targetUser.id);
    setFeedback(null);

    const { error: roleErr } = await supabase
      .from('user_profiles')
      .update({ role: nextRole })
      .eq('id', targetUser.id);

    if (roleErr) {
      setFeedback({
        type: 'error',
        message: normalizeSupabaseError(roleErr).message,
      });
      setUpdatingRoleId(null);
      return;
    }

    await logAuditAction({
      actorId: userId,
      action: 'role_change',
      targetId: targetUser.id,
      details: {
        target_name: targetUser.full_name,
        target_email: targetUser.email,
        from_role: prevRole,
        to_role: nextRole,
      },
    });

    await refetchProfiles();
    setUpdatingRoleId(null);
    setFeedback({
      type: 'success',
      message: `Updated ${targetUser.full_name || targetUser.email || 'user'} to ${nextRole}.`,
    });
  };

  const startEditUnit = (unit: Unit) => {
    setStructureMode('unit');
    setEditingUnitId(unit.id);
    setUnitNumber(String(unit.unit_number));
    setUnitTitle(unit.title);
    setFeedback(null);
  };

  const startEditTopic = (topic: Topic) => {
    setStructureMode('topic');
    setEditingTopicId(topic.id);
    setTopicOrderIndex(String(topic.order_index));
    setTopicTitle(topic.title);
    setTopicObjectives((topic.learning_objectives ?? []).join('\n'));
    setFeedback(null);
  };

  return (
    <div className="min-h-full bg-[#F6F8FC] dark:bg-[#0B1220]">
      {/* Sticky Top Header */}
      <header className="sticky top-0 z-10 bg-[#F6F8FC]/90 dark:bg-[#0B1220]/90 backdrop-blur-md select-none">
        <div className="max-w-xl mx-auto px-4 h-14 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            {view !== 'menu' && (
              <button
                type="button"
                onClick={() => {
                  setView('menu');
                  setFeedback(null);
                }}
                aria-label="Back to Admin menu"
                className="min-h-[44px] min-w-[44px] -ml-2 rounded-xl flex items-center justify-center text-[#0F2747] dark:text-[#F1F5F9] hover:bg-white/80 dark:hover:bg-[#17243A] active:scale-95 transition-all shrink-0"
              >
                <ArrowLeft size={21} strokeWidth={2.2} />
              </button>
            )}
            <h1 className="font-display text-lg font-bold text-[#0F2747] dark:text-[#F1F5F9] truncate">
              {view === 'menu'
                ? 'Admin Manager'
                : view === 'review_queue'
                  ? 'Content Review Queue'
                  : view === 'reports'
                    ? 'Content Reports Inbox'
                    : view === 'audit'
                      ? 'Audit History'
                      : view === 'students'
                        ? 'Registered Students'
                        : view === 'structure'
                          ? 'Units & Topics'
                          : view === 'notes'
                            ? 'Notes Editor & Versions'
                            : view === 'questions'
                              ? 'Question Bank Manager'
                              : view === 'quizzes'
                                ? 'Quiz & Test Manager'
                                : view === 'question_book'
                                  ? 'Manage Question Book'
                                  : view === 'files'
                                    ? 'File & Resource Manager'
                                    : view === 'alerts'
                                      ? 'Send Custom Alert'
                                      : 'Syllabus Overview'}
            </h1>
          </div>

          <span className="rounded-full bg-[#EBF1F9] dark:bg-[#17243A] dark:border dark:border-[#293950] text-[#0F2747] dark:text-[#73A8FF] px-3 py-1 text-[11px] font-semibold capitalize shrink-0">
            {userRole}
          </span>
        </div>
      </header>

      <div className="max-w-xl mx-auto px-4 pt-1 pb-8 space-y-4">
        {feedback && (
          <div
            role="status"
            className={`rounded-2xl p-3.5 border flex items-start gap-2.5 text-sm ${
              feedback.type === 'success'
                ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-900 text-emerald-800 dark:text-emerald-200'
                : 'bg-rose-50 dark:bg-rose-950/50 border-rose-200 dark:border-rose-900 text-rose-800 dark:text-rose-200'
            }`}
          >
            {feedback.type === 'success' ? (
              <CheckCircle2 size={18} className="shrink-0 mt-0.5" />
            ) : (
              <AlertCircle size={18} className="shrink-0 mt-0.5" />
            )}
            <span className="leading-snug">{feedback.message}</span>
          </div>
        )}

        {/* Admin Main Menu */}
        {view === 'menu' && (
          <div className="space-y-4 select-none">
            {/* Student Directory Card */}
            <section className="space-y-2">
              <h2 className="text-xs font-semibold text-slate-500 dark:text-[#A7B4C7] px-0.5">
                Student Directory
              </h2>
              <button
                type="button"
                onClick={() => {
                  refetchProfiles();
                  setView('students');
                }}
                className="w-full text-left bg-gradient-to-br from-[#0F2747] via-[#153162] to-[#1E2E6E] dark:from-[#19365F] dark:via-[#17243A] dark:to-[#111C2E] dark:border dark:border-[#293950] text-white dark:text-[#F1F5F9] rounded-3xl p-4 shadow-sm active:scale-[0.98] transition-all flex items-center justify-between gap-3.5"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="h-12 w-12 rounded-2xl bg-white/15 dark:bg-[#111C2E]/80 flex items-center justify-center shrink-0">
                    <Users size={22} className="dark:text-[#73A8FF]" />
                  </div>
                  <div className="min-w-0 space-y-0.5">
                    <h3 className="text-[15px] font-bold">
                      Registered Students Directory
                    </h3>
                    <p className="text-xs text-blue-100/90 dark:text-[#A7B4C7] tabular-nums">
                      {profilesLoading
                        ? 'Loading accounts...'
                        : `${profiles.length} Registered ${profiles.length === 1 ? 'Account' : 'Accounts'}`}
                    </p>
                  </div>
                </div>
                <span className="h-9 px-3 rounded-xl bg-white/15 dark:bg-[#111C2E]/80 dark:border dark:border-[#293950] dark:text-[#73A8FF] text-xs font-bold flex items-center justify-center shrink-0 tabular-nums">
                  {profilesLoading ? '—' : profiles.length}
                </span>
              </button>
            </section>

            {/* Review & Moderation Cards */}
            <section className="space-y-2.5">
              <h2 className="text-xs font-semibold text-slate-500 dark:text-[#A7B4C7] px-0.5">
                Review &amp; Moderation
              </h2>

              <button
                type="button"
                onClick={() => {
                  void refetchQueue();
                  setView('review_queue');
                }}
                className="w-full text-left bg-white dark:bg-[#17243A] rounded-2xl p-4 shadow-sm border border-slate-100 dark:border-[#293950] hover:dark:border-[#73A8FF]/40 active:scale-[0.98] transition-all flex items-center justify-between gap-3.5"
              >
                <div className="flex items-center gap-3.5 min-w-0 flex-1">
                  <div className="h-12 w-12 rounded-xl bg-indigo-50 dark:bg-[#111C2E] text-indigo-600 dark:text-[#73A8FF] flex items-center justify-center shrink-0">
                    <ShieldCheck size={22} />
                  </div>
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <h3 className="text-[15px] font-bold text-slate-900 dark:text-[#F1F5F9]">
                      Review Queue
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-[#A7B4C7]">
                      Approve, request revisions, or publish pending notes
                    </p>
                  </div>
                </div>
                <span
                  className={`h-7 min-w-[28px] px-2 rounded-full text-xs font-mono-code font-bold flex items-center justify-center shrink-0 tabular-nums ${
                    reviewQueueItems.length > 0
                      ? 'bg-indigo-600 text-white'
                      : 'bg-slate-100 dark:bg-[#111C2E] text-slate-500 dark:text-[#A7B4C7]'
                  }`}
                >
                  {queueLoading ? '—' : reviewQueueItems.length}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  void refetchReports();
                  setView('reports');
                }}
                className="w-full text-left bg-white dark:bg-[#17243A] rounded-2xl p-4 shadow-sm border border-slate-100 dark:border-[#293950] hover:dark:border-[#73A8FF]/40 active:scale-[0.98] transition-all flex items-center justify-between gap-3.5"
              >
                <div className="flex items-center gap-3.5 min-w-0 flex-1">
                  <div className="h-12 w-12 rounded-xl bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-300 flex items-center justify-center shrink-0">
                    <Flag size={22} />
                  </div>
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <h3 className="text-[15px] font-bold text-slate-900 dark:text-[#F1F5F9]">
                      Content Reports
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-[#A7B4C7]">
                      Resolve or dismiss student-flagged note errors
                    </p>
                  </div>
                </div>
                <span
                  className={`h-7 min-w-[28px] px-2 rounded-full text-xs font-mono-code font-bold flex items-center justify-center shrink-0 tabular-nums ${
                    openReportsCount > 0
                      ? 'bg-rose-600 text-white'
                      : 'bg-slate-100 dark:bg-[#111C2E] text-slate-500 dark:text-[#A7B4C7]'
                  }`}
                >
                  {reportsLoading ? '—' : openReportsCount}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  void refetchAudit();
                  setView('audit');
                }}
                className="w-full text-left bg-white dark:bg-[#17243A] rounded-2xl p-4 shadow-sm border border-slate-100 dark:border-[#293950] hover:dark:border-[#73A8FF]/40 active:scale-[0.98] transition-all flex items-center gap-3.5"
              >
                <div className="h-12 w-12 rounded-xl bg-slate-100 dark:bg-[#111C2E] text-[#0F2747] dark:text-[#73A8FF] flex items-center justify-center shrink-0">
                  <History size={22} />
                </div>
                <div className="min-w-0 flex-1 space-y-0.5">
                  <h3 className="text-[15px] font-bold text-slate-900 dark:text-[#F1F5F9]">
                    Audit History
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-[#A7B4C7]">
                    Log of publishes, revisions, reports &amp; role changes
                  </p>
                </div>
              </button>
            </section>

            {/* Content Manager Buttons */}
            <section className="space-y-2.5">
              <h2 className="text-xs font-semibold text-slate-500 dark:text-[#A7B4C7] px-0.5">
                Content Manager
              </h2>

              <button
                type="button"
                onClick={() => setView('structure')}
                className="w-full text-left bg-white dark:bg-[#17243A] rounded-2xl p-4 shadow-sm border border-slate-100 dark:border-[#293950] hover:dark:border-[#73A8FF]/40 active:scale-[0.98] transition-all flex items-center gap-3.5"
              >
                <div className="h-12 w-12 rounded-xl bg-blue-50 dark:bg-[#111C2E] text-blue-600 dark:text-[#73A8FF] flex items-center justify-center shrink-0">
                  <Layers size={22} />
                </div>
                <div className="min-w-0 flex-1 space-y-0.5">
                  <h3 className="text-[15px] font-bold text-slate-900 dark:text-[#F1F5F9]">
                    Add / Edit Units &amp; Topics
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-[#A7B4C7]">
                    Manage all 5 subjects, units, and topics
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setView('notes')}
                className="w-full text-left bg-white dark:bg-[#17243A] rounded-2xl p-4 shadow-sm border border-slate-100 dark:border-[#293950] hover:dark:border-[#73A8FF]/40 active:scale-[0.98] transition-all flex items-center gap-3.5"
              >
                <div className="h-12 w-12 rounded-xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-300 flex items-center justify-center shrink-0">
                  <FileEdit size={22} />
                </div>
                <div className="min-w-0 flex-1 space-y-0.5">
                  <h3 className="text-[15px] font-bold text-slate-900 dark:text-[#F1F5F9]">
                    Write &amp; Version Notes
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-[#A7B4C7]">
                    Draft Markdown revisions &amp; inspect version history
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setView('questions')}
                className="w-full text-left bg-white dark:bg-[#17243A] rounded-2xl p-4 shadow-sm border border-slate-100 dark:border-[#293950] hover:dark:border-[#73A8FF]/40 active:scale-[0.98] transition-all flex items-center gap-3.5"
              >
                <div className="h-12 w-12 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-300 flex items-center justify-center shrink-0">
                  <ClipboardList size={22} />
                </div>
                <div className="min-w-0 flex-1 space-y-0.5">
                  <h3 className="text-[15px] font-bold text-slate-900 dark:text-[#F1F5F9]">
                    Question Bank Manager
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-[#A7B4C7]">
                    Add MCQ, Numerical, Short/Long &amp; Practical questions
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setView('quizzes')}
                className="w-full text-left bg-white dark:bg-[#17243A] rounded-2xl p-4 shadow-sm border border-slate-100 dark:border-[#293950] hover:dark:border-[#73A8FF]/40 active:scale-[0.98] transition-all flex items-center gap-3.5"
              >
                <div className="h-12 w-12 rounded-xl bg-violet-50 dark:bg-violet-950/60 text-violet-600 dark:text-violet-300 flex items-center justify-center shrink-0">
                  <GraduationCap size={22} />
                </div>
                <div className="min-w-0 flex-1 space-y-0.5">
                  <h3 className="text-[15px] font-bold text-slate-900 dark:text-[#F1F5F9]">
                    Manage Quizzes &amp; Tests
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-[#A7B4C7]">
                    Unit MCQs, FWU Test Papers, Mock Tests &amp; Bulk JSON
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setView('question_book')}
                className="w-full text-left bg-white dark:bg-[#17243A] rounded-2xl p-4 shadow-sm border border-slate-100 dark:border-[#293950] hover:dark:border-[#73A8FF]/40 active:scale-[0.98] transition-all flex items-center gap-3.5"
              >
                <div className="h-12 w-12 rounded-xl bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-300 flex items-center justify-center shrink-0">
                  <BookOpenCheck size={22} />
                </div>
                <div className="min-w-0 flex-1 space-y-0.5">
                  <h3 className="text-[15px] font-bold text-slate-900 dark:text-[#F1F5F9]">
                    Manage Question Book
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-[#A7B4C7]">
                    Upload Subject &amp; Unit exam Questions and Answers
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setView('files')}
                className="w-full text-left bg-white dark:bg-[#17243A] rounded-2xl p-4 shadow-sm border border-slate-100 dark:border-[#293950] hover:dark:border-[#73A8FF]/40 active:scale-[0.98] transition-all flex items-center gap-3.5"
              >
                <div className="h-12 w-12 rounded-xl bg-teal-50 dark:bg-teal-950/60 text-teal-600 dark:text-teal-300 flex items-center justify-center shrink-0">
                  <FolderUp size={22} />
                </div>
                <div className="min-w-0 flex-1 space-y-0.5">
                  <h3 className="text-[15px] font-bold text-slate-900 dark:text-[#F1F5F9]">
                    File &amp; Resource Manager
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-[#A7B4C7]">
                    Upload PDFs/images or attach study resource links
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setView('alerts')}
                className="w-full text-left bg-white dark:bg-[#17243A] rounded-2xl p-4 shadow-sm border border-slate-100 dark:border-[#293950] hover:dark:border-[#73A8FF]/40 active:scale-[0.98] transition-all flex items-center gap-3.5"
              >
                <div className="h-12 w-12 rounded-xl bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-300 flex items-center justify-center shrink-0">
                  <BellRing size={22} />
                </div>
                <div className="min-w-0 flex-1 space-y-0.5">
                  <h3 className="text-[15px] font-bold text-slate-900 dark:text-[#F1F5F9]">
                    Send Custom Alert
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-[#A7B4C7]">
                    Broadcast push &amp; in-app announcements to all phones
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  refetch();
                  setView('overview');
                }}
                className="w-full text-left bg-white dark:bg-[#17243A] rounded-2xl p-4 shadow-sm border border-slate-100 dark:border-[#293950] hover:dark:border-[#73A8FF]/40 active:scale-[0.98] transition-all flex items-center gap-3.5"
              >
                <div className="h-12 w-12 rounded-xl bg-purple-50 dark:bg-purple-950/60 text-purple-600 dark:text-purple-300 flex items-center justify-center shrink-0">
                  <Database size={22} />
                </div>
                <div className="min-w-0 flex-1 space-y-0.5">
                  <h3 className="text-[15px] font-bold text-slate-900 dark:text-[#F1F5F9]">
                    Syllabus Overview
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-[#A7B4C7]">
                    Live counts of subjects, units, and published notes
                  </p>
                </div>
              </button>
            </section>
          </div>
        )}

        {/* Content Review Queue View */}
        {view === 'review_queue' && (
          <AdminReviewQueue
            items={reviewQueueItems}
            reviewsByVersionId={queueReviews}
            loading={queueLoading}
            errorMessage={queueError?.message ?? null}
            subjects={orderedSubjects}
            units={snapshot.units}
            topics={snapshot.topics}
            profiles={profiles}
            userId={userId}
            onRefresh={refetchQueue}
            onRefreshSyllabus={refetch}
            onOpenTopicNotes={(sId, uId, tId) => {
              setSelectedSubjectId(sId);
              setSelectedUnitId(uId);
              setNotesTopicId(tId);
              setNotesMarkdown('');
              setPreviewHistoryVersionId(null);
              setFeedback(null);
              setView('notes');
            }}
            onFeedback={setFeedback}
          />
        )}

        {/* Content Reports Inbox View */}
        {view === 'reports' && (
          <AdminReportsInbox
            reports={reports}
            loading={reportsLoading}
            errorMessage={reportsError?.message ?? null}
            subjects={orderedSubjects}
            units={snapshot.units}
            topics={snapshot.topics}
            userId={userId}
            onRefresh={refetchReports}
            onUpdateStatus={updateReportStatus}
            onOpenTopicNotes={(sId, uId, tId) => {
              setSelectedSubjectId(sId);
              setSelectedUnitId(uId);
              setNotesTopicId(tId);
              setNotesMarkdown('');
              setPreviewHistoryVersionId(null);
              setFeedback(null);
              setView('notes');
            }}
            onFeedback={setFeedback}
          />
        )}

        {/* Audit History View */}
        {view === 'audit' && (
          <AdminAuditLogs
            logs={auditLogs}
            loading={auditLoading}
            errorMessage={auditError?.message ?? null}
            profiles={profiles}
            onRefresh={refetchAudit}
          />
        )}

        {/* Registered Students Directory View */}
        {view === 'students' && (
          <div className="space-y-4">
            <div className="rounded-3xl p-5 bg-gradient-to-br from-[#0F2747] via-[#1E3A8A] to-[#312E81] dark:from-[#19365F] dark:via-[#17243A] dark:to-[#111C2E] dark:border dark:border-[#293950] text-white dark:text-[#F1F5F9] shadow-sm flex items-center justify-between gap-4 select-none">
              <div className="space-y-1">
                <p className="text-xs font-semibold text-blue-100 dark:text-[#73A8FF]">
                  Total Registered Accounts
                </p>
                <p className="font-mono-code text-3xl font-bold tabular-nums">
                  {profilesLoading ? '—' : profiles.length}
                </p>
              </div>
              <button
                type="button"
                onClick={refetchProfiles}
                aria-label="Refresh students"
                className="h-11 w-11 rounded-2xl bg-white/15 dark:bg-[#111C2E]/80 hover:bg-white/25 dark:hover:bg-[#111C2E] flex items-center justify-center active:scale-95 transition-all"
              >
                <RefreshCw size={18} />
              </button>
            </div>

            {profilesLoading ? (
              <LoadingListSkeleton count={4} />
            ) : profilesError ? (
              <div
                role="alert"
                className="bg-white dark:bg-[#17243A] border border-rose-200 dark:border-rose-900 rounded-2xl p-4 space-y-2 text-sm text-rose-700 dark:text-rose-300"
              >
                <p className="font-semibold">Could not load user_profiles</p>
                <p className="text-xs">{profilesError.message}</p>
              </div>
            ) : profiles.length === 0 ? (
              <EmptyStateCard
                title="No registered students yet"
                description="Student profiles will appear here once accounts are created."
                actionLabel="Refresh"
                onAction={refetchProfiles}
              />
            ) : (
              <div className="space-y-2.5">
                {profiles.map((student) => {
                  const displayName =
                    student.full_name?.trim() ||
                    student.email?.split('@')[0] ||
                    'BCA Student';
                  const initials = displayName
                    .split(/\s+/)
                    .slice(0, 2)
                    .map((p) => p[0]?.toUpperCase() ?? '')
                    .join('');
                  const roleLabel = student.role || 'student';

                  return (
                    <div
                      key={student.id}
                      className="bg-white dark:bg-[#17243A] rounded-2xl p-4 border border-slate-100 dark:border-[#293950] shadow-sm flex items-start gap-3.5"
                    >
                      <div className="h-11 w-11 rounded-xl bg-[#EBF1F9] dark:bg-[#111C2E] text-[#0F2747] dark:text-[#73A8FF] font-display text-sm font-bold flex items-center justify-center shrink-0">
                        {initials || 'S'}
                      </div>

                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="text-sm font-bold text-slate-900 dark:text-[#F1F5F9] truncate">
                            {displayName}
                          </h3>
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold capitalize shrink-0 ${
                              roleLabel.toLowerCase() === 'admin' ||
                              roleLabel.toLowerCase() === 'reviewer'
                                ? 'bg-purple-50 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300'
                                : 'bg-blue-50 dark:bg-[#111C2E] text-blue-700 dark:text-[#73A8FF]'
                            }`}
                          >
                            {roleLabel}
                          </span>
                        </div>

                        <p className="text-xs text-slate-500 dark:text-[#A7B4C7] truncate">
                          {student.email || 'No email listed'}
                        </p>

                        <div className="flex items-center justify-between gap-2 flex-wrap pt-0.5">
                          <p className="inline-flex items-center gap-1 text-[11px] text-slate-400 dark:text-[#A7B4C7]/80 tabular-nums">
                            <Calendar size={11} />
                            <span>Joined {formatJoinedDate(student.created_at)}</span>
                          </p>

                          {isFullAdmin && student.id !== userId && (
                            <select
                              aria-label={`Change role for ${displayName}`}
                              disabled={updatingRoleId === student.id}
                              value={roleLabel.toLowerCase()}
                              onChange={(e) =>
                                void handleChangeUserRole(
                                  student,
                                  e.target.value as
                                    | 'student'
                                    | 'reviewer'
                                    | 'admin'
                                )
                              }
                              className="h-7 px-2 rounded-lg bg-slate-50 dark:bg-[#111C2E] border border-slate-200 dark:border-[#293950] text-[11px] font-semibold text-slate-700 dark:text-[#F1F5F9] capitalize"
                            >
                              <option value="student">student</option>
                              <option value="reviewer">reviewer</option>
                              <option value="admin">admin</option>
                            </select>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Action 1: Add / Edit Units & Topics */}
        {view === 'structure' && (
          <div className="space-y-4">
            <div className="grid grid-cols-5 gap-1.5 select-none">
              {orderedSubjects.map((s) => {
                const visual = getSubjectVisual(s);
                const active = s.id === selectedSubjectId;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => {
                      setSelectedSubjectId(s.id);
                      setEditingUnitId(null);
                      setEditingTopicId(null);
                      setFeedback(null);
                    }}
                    className={`min-h-[42px] px-1 py-2 rounded-xl text-[11px] font-bold border truncate transition-all ${
                      active
                        ? 'bg-[#0F2747] dark:bg-[#19365F] text-white border-transparent dark:border-[#335688] shadow-sm'
                        : 'bg-white dark:bg-[#17243A] text-slate-700 dark:text-[#F1F5F9] border-slate-200/80 dark:border-[#293950]'
                    }`}
                  >
                    {visual.shortName}
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-2 p-1 bg-slate-200/70 dark:bg-[#111C2E] rounded-xl select-none border border-transparent dark:border-[#293950]">
              <button
                type="button"
                onClick={() => setStructureMode('unit')}
                className={`min-h-[38px] rounded-lg text-xs font-bold transition-all ${
                  structureMode === 'unit'
                    ? 'bg-white dark:bg-[#19365F] text-[#0F2747] dark:text-[#F1F5F9] shadow-sm'
                    : 'text-slate-600 dark:text-[#A7B4C7]'
                }`}
              >
                Manage Units
              </button>
              <button
                type="button"
                onClick={() => setStructureMode('topic')}
                className={`min-h-[38px] rounded-lg text-xs font-bold transition-all ${
                  structureMode === 'topic'
                    ? 'bg-white dark:bg-[#19365F] text-[#0F2747] dark:text-[#F1F5F9] shadow-sm'
                    : 'text-slate-600 dark:text-[#A7B4C7]'
                }`}
              >
                Manage Topics
              </button>
            </div>

            {structureMode === 'unit' ? (
              <>
                <form
                  onSubmit={handleSaveUnit}
                  className="bg-white dark:bg-[#17243A] rounded-2xl p-4 shadow-sm border border-slate-100 dark:border-[#293950] space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-bold text-slate-900 dark:text-[#F1F5F9]">
                      {editingUnitId ? 'Edit Unit' : 'Add New Unit'}
                    </h2>
                    {editingUnitId && (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingUnitId(null);
                          setUnitTitle('');
                        }}
                        className="text-xs font-semibold text-slate-500 dark:text-[#A7B4C7] hover:text-slate-800 dark:hover:text-[#F1F5F9]"
                      >
                        Cancel Edit
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-4 gap-2.5">
                    <div className="col-span-1 space-y-1">
                      <label className="text-[11px] font-semibold text-slate-500 dark:text-[#A7B4C7]">
                        Unit #
                      </label>
                      <input
                        type="number"
                        min={1}
                        required
                        value={unitNumber}
                        onChange={(e) => setUnitNumber(e.target.value)}
                        className="w-full h-11 px-3 rounded-xl bg-slate-50 dark:bg-[#111C2E] border border-slate-200 dark:border-[#293950] text-sm text-slate-900 dark:text-[#F1F5F9] font-mono-code"
                      />
                    </div>
                    <div className="col-span-3 space-y-1">
                      <label className="text-[11px] font-semibold text-slate-500 dark:text-[#A7B4C7]">
                        Unit Title
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. Functions & Modules"
                        value={unitTitle}
                        onChange={(e) => setUnitTitle(e.target.value)}
                        className="w-full h-11 px-3 rounded-xl bg-slate-50 dark:bg-[#111C2E] border border-slate-200 dark:border-[#293950] text-sm text-slate-900 dark:text-[#F1F5F9] placeholder:text-slate-400 dark:placeholder:text-[#A7B4C7]/60"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={saving}
                    className="w-full min-h-[46px] rounded-xl bg-[#0F2747] dark:bg-[#19365F] border border-transparent dark:border-[#335688] text-white text-sm font-semibold flex items-center justify-center gap-2 hover:bg-[#163661] dark:hover:bg-[#22477B] disabled:opacity-60 active:scale-[0.98] transition-all"
                  >
                    <Plus size={17} />
                    <span>
                      {saving
                        ? 'Saving...'
                        : editingUnitId
                          ? 'Update Unit'
                          : 'Save Unit'}
                    </span>
                  </button>
                </form>

                <div className="space-y-2">
                  {subjectUnits.map((unit) => (
                    <div
                      key={unit.id}
                      className="bg-white dark:bg-[#17243A] rounded-2xl p-3.5 border border-slate-100 dark:border-[#293950] flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0 flex items-center gap-3">
                        <span className="h-9 w-9 rounded-xl bg-[#EBF1F9] dark:bg-[#111C2E] text-[#0F2747] dark:text-[#73A8FF] font-mono-code text-xs font-bold flex items-center justify-center shrink-0">
                          {String(unit.unit_number).padStart(2, '0')}
                        </span>
                        <span className="text-sm font-semibold text-slate-900 dark:text-[#F1F5F9] truncate">
                          {unit.title}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => startEditUnit(unit)}
                        className="min-h-[36px] px-3 rounded-lg bg-slate-100 dark:bg-[#111C2E] border border-transparent dark:border-[#293950] text-xs font-semibold text-slate-700 dark:text-[#F1F5F9] shrink-0"
                      >
                        Edit
                      </button>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <>
                <form
                  onSubmit={handleSaveTopic}
                  className="bg-white dark:bg-[#17243A] rounded-2xl p-4 shadow-sm border border-slate-100 dark:border-[#293950] space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-bold text-slate-900 dark:text-[#F1F5F9]">
                      {editingTopicId ? 'Edit Topic' : 'Add New Topic'}
                    </h2>
                    {editingTopicId && (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingTopicId(null);
                          setTopicTitle('');
                          setTopicObjectives('');
                        }}
                        className="text-xs font-semibold text-slate-500 dark:text-[#A7B4C7] hover:text-slate-800 dark:hover:text-[#F1F5F9]"
                      >
                        Cancel Edit
                      </button>
                    )}
                  </div>

                  <div className="space-y-1">
                    <label className="text-[11px] font-semibold text-slate-500 dark:text-[#A7B4C7]">
                      Unit
                    </label>
                    <select
                      value={selectedUnitId}
                      onChange={(e) => {
                        setSelectedUnitId(e.target.value);
                        setEditingTopicId(null);
                      }}
                      className="w-full h-11 px-3 rounded-xl bg-slate-50 dark:bg-[#111C2E] border border-slate-200 dark:border-[#293950] text-sm text-slate-900 dark:text-[#F1F5F9]"
                    >
                      {subjectUnits.length === 0 ? (
                        <option value="">No units in subject</option>
                      ) : (
                        subjectUnits.map((u) => (
                          <option key={u.id} value={u.id}>
                            Unit {u.unit_number}: {u.title}
                          </option>
                        ))
                      )}
                    </select>
                  </div>

                  <div className="grid grid-cols-4 gap-2.5">
                    <div className="col-span-1 space-y-1">
                      <label className="text-[11px] font-semibold text-slate-500 dark:text-[#A7B4C7]">
                        Order
                      </label>
                      <input
                        type="number"
                        min={1}
                        required
                        value={topicOrderIndex}
                        onChange={(e) => setTopicOrderIndex(e.target.value)}
                        className="w-full h-11 px-3 rounded-xl bg-slate-50 dark:bg-[#111C2E] border border-slate-200 dark:border-[#293950] text-sm text-slate-900 dark:text-[#F1F5F9] font-mono-code"
                      />
                    </div>
                    <div className="col-span-3 space-y-1">
                      <label className="text-[11px] font-semibold text-slate-500 dark:text-[#A7B4C7]">
                        Topic Title
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. Lists, Tuples & Dictionaries"
                        value={topicTitle}
                        onChange={(e) => setTopicTitle(e.target.value)}
                        className="w-full h-11 px-3 rounded-xl bg-slate-50 dark:bg-[#111C2E] border border-slate-200 dark:border-[#293950] text-sm text-slate-900 dark:text-[#F1F5F9] placeholder:text-slate-400 dark:placeholder:text-[#A7B4C7]/60"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[11px] font-semibold text-slate-500 dark:text-[#A7B4C7]">
                      Learning Objectives (one per line, optional)
                    </label>
                    <textarea
                      rows={2}
                      placeholder="Understand list slicing&#10;Iterate over dictionaries"
                      value={topicObjectives}
                      onChange={(e) => setTopicObjectives(e.target.value)}
                      className="w-full p-3 rounded-xl bg-slate-50 dark:bg-[#111C2E] border border-slate-200 dark:border-[#293950] text-sm text-slate-900 dark:text-[#F1F5F9] placeholder:text-slate-400 dark:placeholder:text-[#A7B4C7]/60"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={saving || !selectedUnitId}
                    className="w-full min-h-[46px] rounded-xl bg-[#0F2747] dark:bg-[#19365F] border border-transparent dark:border-[#335688] text-white text-sm font-semibold flex items-center justify-center gap-2 hover:bg-[#163661] dark:hover:bg-[#22477B] disabled:opacity-60 active:scale-[0.98] transition-all"
                  >
                    <Plus size={17} />
                    <span>
                      {saving
                        ? 'Saving...'
                        : editingTopicId
                          ? 'Update Topic'
                          : 'Save Topic'}
                    </span>
                  </button>
                </form>

                <div className="space-y-2">
                  {unitTopics.map((topic) => (
                    <div
                      key={topic.id}
                      className="bg-white dark:bg-[#17243A] rounded-2xl p-3.5 border border-slate-100 dark:border-[#293950] flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0 flex items-center gap-3">
                        <span className="h-9 w-9 rounded-xl bg-[#EBF1F9] dark:bg-[#111C2E] text-[#0F2747] dark:text-[#73A8FF] font-mono-code text-xs font-bold flex items-center justify-center shrink-0">
                          {String(topic.order_index).padStart(2, '0')}
                        </span>
                        <span className="text-sm font-semibold text-slate-900 dark:text-[#F1F5F9] truncate">
                          {topic.title}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => startEditTopic(topic)}
                        className="min-h-[36px] px-3 rounded-lg bg-slate-100 dark:bg-[#111C2E] border border-transparent dark:border-[#293950] text-xs font-semibold text-slate-700 dark:text-[#F1F5F9] shrink-0"
                      >
                        Edit
                      </button>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        )}

        {/* Action 2: Write / Versioned Notes + Version History */}
        {view === 'notes' && (() => {
          const latestVersion = topicVersions[0];
          const livePublished = topicVersions.find(
            (v) => v.status.toLowerCase() === 'published'
          );
          const hasValidTopic = Boolean(
            selectedUnitId &&
              notesTopicId &&
              unitTopics.some((t) => t.id === notesTopicId)
          );
          const canSaveNotes = Boolean(
            hasValidTopic && notesMarkdown.trim() && !saving && !loadingNotes
          );

          return (
            <div className="space-y-4">
              <div className="bg-white dark:bg-[#17243A] rounded-2xl p-4 shadow-sm border border-slate-100 dark:border-[#293950] space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div className="space-y-1">
                    <label className="text-[11px] font-semibold text-slate-500 dark:text-[#A7B4C7]">
                      Subject
                    </label>
                    <select
                      value={selectedSubjectId}
                      onChange={(e) => handleNotesSubjectChange(e.target.value)}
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
                      value={selectedUnitId}
                      onChange={(e) => handleNotesUnitChange(e.target.value)}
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

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <label className="text-[11px] font-semibold text-slate-500 dark:text-[#A7B4C7]">
                      Topic
                    </label>
                    {selectedUnitId && (
                      <button
                        type="button"
                        onClick={() => {
                          setAddingInlineTopic((prev) => !prev);
                          setInlineTopicTitle('');
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#EBF1F9] dark:bg-[#111C2E] border border-transparent dark:border-[#293950] text-[11px] font-bold text-[#0F2747] dark:text-[#73A8FF] hover:bg-blue-100/70 dark:hover:bg-[#19365F] transition-colors"
                      >
                        <Plus size={12} />
                        <span>
                          {addingInlineTopic ? 'Close' : 'Add Topic'}
                        </span>
                      </button>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <select
                      value={notesTopicId}
                      onChange={(e) => handleNotesTopicChange(e.target.value)}
                      className="flex-1 min-w-0 h-11 px-3 rounded-xl bg-slate-50 dark:bg-[#111C2E] border border-slate-200 dark:border-[#293950] text-sm text-slate-900 dark:text-[#F1F5F9]"
                    >
                      {unitTopics.length === 0 ? (
                        <option value="">No topics in this unit</option>
                      ) : (
                        unitTopics.map((t) => (
                          <option key={t.id} value={t.id}>
                            {t.order_index}. {t.title}
                          </option>
                        ))
                      )}
                    </select>

                    {notesTopicId &&
                      unitTopics.some((t) => t.id === notesTopicId) && (
                        <button
                          type="button"
                          aria-label="Delete selected topic"
                          title="Delete selected topic"
                          onClick={() => {
                            const found = unitTopics.find(
                              (t) => t.id === notesTopicId
                            );
                            if (found) setConfirmDeleteTopic(found);
                          }}
                          className="h-11 w-11 shrink-0 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-rose-600 dark:text-rose-400 hover:bg-rose-100 dark:hover:bg-rose-950 flex items-center justify-center active:scale-95 transition-all"
                        >
                          <Trash2 size={17} />
                        </button>
                      )}
                  </div>

                  {selectedUnitId && unitTopics.length === 0 && !addingInlineTopic && (
                    <div className="rounded-xl p-2.5 bg-amber-50/80 dark:bg-[#111C2E] border border-amber-200/70 dark:border-[#293950] flex items-center justify-between gap-2">
                      <span className="text-xs text-amber-800 dark:text-[#A7B4C7]">
                        This unit has no topics yet. Add one directly here.
                      </span>
                      <button
                        type="button"
                        onClick={() => setAddingInlineTopic(true)}
                        className="px-3 py-1.5 rounded-lg bg-[#0F2747] dark:bg-[#19365F] text-white text-xs font-bold inline-flex items-center gap-1 shrink-0"
                      >
                        <Plus size={13} />
                        <span>Add Topic</span>
                      </button>
                    </div>
                  )}

                  {selectedUnitId && addingInlineTopic && (
                    <form
                      onSubmit={handleCreateInlineTopic}
                      className="rounded-xl p-3 bg-[#F6F8FC] dark:bg-[#111C2E] border border-slate-200/80 dark:border-[#293950] space-y-2"
                    >
                      <label className="block text-[11px] font-semibold text-slate-600 dark:text-[#A7B4C7]">
                        New Topic Title (Unit{' '}
                        {subjectUnits.find((u) => u.id === selectedUnitId)
                          ?.unit_number ?? ''}
                        )
                      </label>
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          required
                          autoFocus
                          value={inlineTopicTitle}
                          onChange={(e) => setInlineTopicTitle(e.target.value)}
                          placeholder="e.g. Introduction to Binary Arithmetic"
                          className="flex-1 min-w-0 h-10 px-3 rounded-xl bg-white dark:bg-[#17243A] border border-slate-200 dark:border-[#293950] text-sm text-slate-900 dark:text-[#F1F5F9] placeholder:text-slate-400 dark:placeholder:text-[#A7B4C7]/60"
                        />
                        <button
                          type="submit"
                          disabled={creatingInlineTopic || !inlineTopicTitle.trim()}
                          className="h-10 px-3.5 rounded-xl bg-[#0F2747] dark:bg-[#19365F] border border-transparent dark:border-[#335688] text-white text-xs font-bold disabled:opacity-50 shrink-0"
                        >
                          {creatingInlineTopic ? 'Adding...' : 'Create'}
                        </button>
                      </div>
                    </form>
                  )}
                </div>

                {/* Live vs Working Version Status Strip */}
                {notesTopicId && !loadingNotes && (
                  <div className="pt-2 border-t border-slate-100 dark:border-[#293950] flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-1.5 text-slate-600 dark:text-[#A7B4C7]">
                      <span className="font-semibold">Live:</span>
                      {livePublished ? (
                        <span className="font-mono-code font-bold text-emerald-700 dark:text-emerald-300">
                          v{livePublished.version_number}
                        </span>
                      ) : (
                        <span className="text-slate-400 dark:text-[#A7B4C7]">
                          Not published
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5">
                      <span className="text-slate-500 dark:text-[#A7B4C7] font-semibold">
                        Latest:
                      </span>
                      {latestVersion ? (
                        <>
                          <span className="font-mono-code font-bold text-[#0F2747] dark:text-[#73A8FF]">
                            v{latestVersion.version_number}
                          </span>
                          <ContentVersionStatusBadge
                            status={latestVersion.status}
                          />
                        </>
                      ) : (
                        <span className="text-slate-400 dark:text-[#A7B4C7]">
                          New v1
                        </span>
                      )}
                    </div>
                  </div>
                )}
              </div>

              <div className="bg-white dark:bg-[#17243A] rounded-2xl p-4 shadow-sm border border-slate-100 dark:border-[#293950] space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-slate-700 dark:text-[#F1F5F9]">
                    Markdown Content
                  </span>
                  <button
                    type="button"
                    onClick={() => setNotesPreview((prev) => !prev)}
                    className="inline-flex items-center gap-1.5 min-h-[34px] px-3 rounded-lg bg-[#EBF1F9] dark:bg-[#111C2E] border border-transparent dark:border-[#293950] text-[#0F2747] dark:text-[#73A8FF] text-xs font-semibold"
                  >
                    <Eye size={14} />
                    <span>{notesPreview ? 'Edit' : 'Preview'}</span>
                  </button>
                </div>

                {loadingNotes ? (
                  <div className="h-44 rounded-xl bg-slate-100 dark:bg-[#111C2E] animate-pulse" />
                ) : notesPreview ? (
                  <div className="p-3 rounded-xl bg-[#F6F8FC] dark:bg-[#0B1220] border border-slate-200/70 dark:border-[#293950]">
                    <MarkdownRenderer markdown={notesMarkdown} />
                  </div>
                ) : (
                  <>
                    <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5 select-none">
                      {[
                        { label: 'Heading', snippet: '\n### Section Title\n' },
                        { label: 'Bold', snippet: '**bold text**' },
                        { label: 'Bullet', snippet: '\n- Bullet point' },
                        {
                          label: 'Code',
                          snippet: '\n```python\nprint("Hello BCA")\n```\n',
                        },
                      ].map((chip) => (
                        <button
                          key={chip.label}
                          type="button"
                          onClick={() =>
                            setNotesMarkdown((prev) => prev + chip.snippet)
                          }
                          className="px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-[#111C2E] border border-transparent dark:border-[#293950] text-xs font-semibold text-slate-700 dark:text-[#F1F5F9] whitespace-nowrap shrink-0"
                        >
                          + {chip.label}
                        </button>
                      ))}
                    </div>

                    <textarea
                      rows={10}
                      required
                      value={notesMarkdown}
                      onChange={(e) => setNotesMarkdown(e.target.value)}
                      placeholder="Write Markdown study notes..."
                      className="w-full p-3 rounded-xl bg-slate-50 dark:bg-[#111C2E] border border-slate-200 dark:border-[#293950] text-sm font-mono-code text-slate-900 dark:text-[#F1F5F9] placeholder:text-slate-400 dark:placeholder:text-[#A7B4C7]/60 leading-relaxed"
                    />
                  </>
                )}

                {latestVersion &&
                  latestVersion.status.toLowerCase() === 'published' && (
                    <p className="text-[11px] text-slate-500 dark:text-[#A7B4C7]">
                      Saving edits will create{' '}
                      <span className="font-mono-code font-semibold text-slate-700 dark:text-[#F1F5F9]">
                        v{latestVersion.version_number + 1}
                      </span>{' '}
                      for review while keeping{' '}
                      <span className="font-mono-code font-semibold text-slate-700 dark:text-[#F1F5F9]">
                        v{latestVersion.version_number}
                      </span>{' '}
                      live for students until approved.
                    </p>
                  )}

                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    disabled={!canSaveNotes}
                    onClick={() => void handleSaveNoteVersion('draft')}
                    className="min-h-[46px] rounded-2xl border border-slate-200 dark:border-[#293950] bg-white dark:bg-[#111C2E] text-slate-800 dark:text-[#F1F5F9] text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 hover:bg-slate-50 dark:hover:bg-[#19365F] disabled:opacity-50 active:scale-[0.98] transition-all"
                  >
                    <Clock size={15} />
                    <span>{saving ? 'Saving...' : 'Save Draft'}</span>
                  </button>

                  <button
                    type="button"
                    disabled={!canSaveNotes}
                    onClick={() => void handleSaveNoteVersion('under_review')}
                    className="min-h-[46px] rounded-2xl bg-[#0F2747] dark:bg-[#19365F] border border-transparent dark:border-[#335688] text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 hover:bg-[#163661] dark:hover:bg-[#22477B] disabled:opacity-50 active:scale-[0.98] transition-all"
                  >
                    <Send size={15} />
                    <span>{saving ? 'Submitting...' : 'Submit for Review'}</span>
                  </button>
                </div>

                {isFullAdmin && (
                  <button
                    type="button"
                    disabled={!canSaveNotes}
                    onClick={() => void handleSaveNoteVersion('published')}
                    className="w-full min-h-[44px] rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 disabled:opacity-50 active:scale-[0.98] transition-all"
                  >
                    <CheckCircle2 size={16} />
                    <span>{saving ? 'Publishing...' : 'Publish Live & Notify Students'}</span>
                  </button>
                )}

                {topicVersions.some((v) =>
                  ['draft', 'under_review', 'revision_required', 'approved'].includes(
                    v.status.toLowerCase()
                  )
                ) && (
                  <button
                    type="button"
                    onClick={() => {
                      void refetchQueue();
                      setView('review_queue');
                    }}
                    className="w-full min-h-[38px] rounded-xl bg-indigo-50 dark:bg-[#19365F]/70 border border-indigo-200/80 dark:border-[#335688] text-xs font-semibold text-indigo-700 dark:text-[#73A8FF] flex items-center justify-center gap-1.5 hover:bg-indigo-100 dark:hover:bg-[#22477B] transition-colors"
                  >
                    <ShieldCheck size={14} />
                    <span>Inspect &amp; Approve in Review Queue</span>
                  </button>
                )}
              </div>

              {/* Version History Panel */}
              {notesTopicId && (
                <section className="bg-white dark:bg-[#17243A] rounded-2xl p-4 shadow-sm border border-slate-100 dark:border-[#293950] space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs font-bold text-[#0F2747] dark:text-[#73A8FF]">
                      <History size={15} />
                      <span>Version History ({topicVersions.length})</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => void refetchTopicHistory()}
                      className="text-xs font-semibold text-slate-500 dark:text-[#A7B4C7] hover:text-slate-800 dark:hover:text-[#F1F5F9] inline-flex items-center gap-1"
                    >
                      <RefreshCw size={12} />
                      <span>Refresh</span>
                    </button>
                  </div>

                  {loadingNotes ? (
                    <LoadingListSkeleton count={2} />
                  ) : topicVersions.length === 0 ? (
                    <p className="text-xs text-slate-500 dark:text-[#A7B4C7]">
                      No saved versions for this topic yet. Save a draft or submit for review above.
                    </p>
                  ) : (
                    <div className="space-y-2.5">
                      {topicVersions.map((ver) => {
                        const reviews = topicReviews[ver.id] ?? [];
                        const isPreviewing = previewHistoryVersionId === ver.id;
                        const authorProfile = ver.author_id
                          ? profileMap.get(ver.author_id)
                          : undefined;
                        const authorName =
                          authorProfile?.full_name?.trim() ||
                          authorProfile?.email?.split('@')[0] ||
                          'Staff';

                        return (
                          <div
                            key={ver.id}
                            className="rounded-2xl p-3 bg-[#F6F8FC] dark:bg-[#111C2E] border border-slate-200/70 dark:border-[#293950] space-y-2"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-2 min-w-0">
                                <span className="font-mono-code text-xs font-bold text-[#0F2747] dark:text-[#73A8FF]">
                                  v{ver.version_number}
                                </span>
                                <ContentVersionStatusBadge status={ver.status} />
                              </div>
                              <span className="text-[11px] text-slate-400 dark:text-[#A7B4C7] tabular-nums shrink-0">
                                {formatJoinedDate(
                                  ver.updated_at ||
                                    ver.created_at ||
                                    new Date().toISOString()
                                )}
                              </span>
                            </div>

                            <p className="text-[11px] text-slate-500 dark:text-[#A7B4C7]">
                              Author: {authorName}
                              {ver.published_at
                                ? ` · Published ${formatJoinedDate(ver.published_at)}`
                                : ''}
                            </p>

                            {/* Reviewer Comments */}
                            {(reviews.length > 0 || ver.review_notes) && (
                              <div className="space-y-1.5 pt-1">
                                {reviews.length > 0 ? (
                                  reviews.map((rev) => {
                                    const revProf = rev.reviewer_id
                                      ? profileMap.get(rev.reviewer_id)
                                      : undefined;
                                    const revName =
                                      revProf?.full_name?.trim() ||
                                      revProf?.email?.split('@')[0] ||
                                      'Reviewer';
                                    return (
                                      <div
                                        key={rev.id}
                                        className="rounded-xl p-2 bg-white dark:bg-[#17243A] border border-slate-200/60 dark:border-[#293950] text-xs space-y-0.5"
                                      >
                                        <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-700 dark:text-[#F1F5F9]">
                                          <MessageSquare size={11} />
                                          <span>
                                            {revName} ·{' '}
                                            <span className="capitalize text-[#0F2747] dark:text-[#73A8FF]">
                                              {rev.decision.replace('_', ' ')}
                                            </span>
                                          </span>
                                        </div>
                                        {rev.comment && (
                                          <p className="text-slate-600 dark:text-[#A7B4C7]">
                                            {rev.comment}
                                          </p>
                                        )}
                                      </div>
                                    );
                                  })
                                ) : (
                                  <div className="rounded-xl p-2 bg-white dark:bg-[#17243A] border border-slate-200/60 dark:border-[#293950] text-xs text-slate-600 dark:text-[#A7B4C7]">
                                    Reviewer note: {ver.review_notes}
                                  </div>
                                )}
                              </div>
                            )}

                            <div className="flex flex-wrap items-center gap-2 pt-0.5">
                              <button
                                type="button"
                                onClick={() =>
                                  setPreviewHistoryVersionId((prev) =>
                                    prev === ver.id ? null : ver.id
                                  )
                                }
                                className="min-h-[32px] px-2.5 rounded-lg bg-white dark:bg-[#17243A] border border-slate-200 dark:border-[#293950] text-[11px] font-semibold text-slate-700 dark:text-[#F1F5F9] inline-flex items-center gap-1"
                              >
                                <Eye size={12} />
                                <span>{isPreviewing ? 'Hide' : 'Preview'}</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => {
                                  setNotesMarkdown(ver.body_markdown);
                                  setNotesPreview(false);
                                  setFeedback({
                                    type: 'success',
                                    message: `Loaded v${ver.version_number} into editor.`,
                                  });
                                }}
                                className="min-h-[32px] px-2.5 rounded-lg bg-white dark:bg-[#17243A] border border-slate-200 dark:border-[#293950] text-[11px] font-semibold text-[#0F2747] dark:text-[#73A8FF] inline-flex items-center gap-1"
                              >
                                <RotateCcw size={12} />
                                <span>Load into Editor</span>
                              </button>

                              {ver.status.toLowerCase() !== 'published' && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setConfirmDeleteVersion({
                                      id: ver.id,
                                      versionNumber: ver.version_number,
                                    })
                                  }
                                  className="min-h-[32px] px-2.5 rounded-lg bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-[11px] font-semibold text-rose-700 dark:text-rose-300 hover:bg-rose-100 dark:hover:bg-rose-950 inline-flex items-center gap-1"
                                >
                                  <Trash2 size={12} />
                                  <span>Delete / Reject</span>
                                </button>
                              )}
                            </div>

                            {isPreviewing && (
                              <div className="p-3 rounded-xl bg-white dark:bg-[#0B1220] border border-slate-200/70 dark:border-[#293950] max-h-60 overflow-y-auto">
                                <MarkdownRenderer markdown={ver.body_markdown} />
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </section>
              )}
            </div>
          );
        })()}

        {/* Action 3: Syllabus Overview */}
        {view === 'overview' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500 dark:text-[#A7B4C7]">
                Live Supabase Counts
              </span>
              <button
                type="button"
                onClick={() => {
                  refetch();
                  onRefreshSubjects();
                }}
                className="inline-flex items-center gap-1.5 min-h-[34px] px-3 rounded-lg bg-white dark:bg-[#17243A] border border-slate-200 dark:border-[#293950] text-xs font-semibold text-[#0F2747] dark:text-[#73A8FF]"
              >
                <RefreshCw size={13} />
                <span>Refresh</span>
              </button>
            </div>

            {error && (
              <div className="bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900 rounded-2xl p-4 text-xs text-rose-700 dark:text-rose-300">
                {error.message}
              </div>
            )}

            <div className="grid grid-cols-3 gap-2.5">
              <div className="bg-white dark:bg-[#17243A] rounded-2xl p-4 border border-slate-100 dark:border-[#293950] shadow-sm text-center space-y-1">
                <p className="font-mono-code text-2xl font-bold text-[#0F2747] dark:text-[#73A8FF] tabular-nums">
                  {orderedSubjects.length}
                </p>
                <p className="text-[11px] font-semibold text-slate-500 dark:text-[#A7B4C7]">
                  Subjects
                </p>
              </div>
              <div className="bg-white dark:bg-[#17243A] rounded-2xl p-4 border border-slate-100 dark:border-[#293950] shadow-sm text-center space-y-1">
                <p className="font-mono-code text-2xl font-bold text-[#0F2747] dark:text-[#73A8FF] tabular-nums">
                  {loading ? '—' : snapshot.units.length}
                </p>
                <p className="text-[11px] font-semibold text-slate-500 dark:text-[#A7B4C7]">
                  Units
                </p>
              </div>
              <div className="bg-white dark:bg-[#17243A] rounded-2xl p-4 border border-slate-100 dark:border-[#293950] shadow-sm text-center space-y-1">
                <p className="font-mono-code text-2xl font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                  {loading
                    ? '—'
                    : new Set(snapshot.publishedVersions.map((v) => v.topic_id))
                        .size}
                </p>
                <p className="text-[11px] font-semibold text-slate-500 dark:text-[#A7B4C7]">
                  Published
                </p>
              </div>
            </div>

            <div className="space-y-2.5">
              {orderedSubjects.map((subject) => {
                const visual = getSubjectVisual(subject);
                const Icon = visual.icon;
                const sUnits = snapshot.units.filter(
                  (u) => u.subject_id === subject.id
                );
                const sUnitIds = new Set(sUnits.map((u) => u.id));
                const sTopics = snapshot.topics.filter((t) =>
                  sUnitIds.has(t.unit_id)
                );
                const sTopicIds = new Set(sTopics.map((t) => t.id));
                const sPublished = new Set(
                  snapshot.publishedVersions
                    .filter((v) => sTopicIds.has(v.topic_id))
                    .map((v) => v.topic_id)
                ).size;

                return (
                  <div
                    key={subject.id}
                    className="bg-white dark:bg-[#17243A] rounded-2xl p-4 border border-slate-100 dark:border-[#293950] shadow-sm flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`h-10 w-10 rounded-xl flex items-center justify-center shrink-0 ${visual.listIconBox}`}
                      >
                        <Icon size={19} />
                      </div>
                      <div className="min-w-0">
                        <h3 className="text-sm font-bold text-slate-900 dark:text-[#F1F5F9] truncate">
                          {subject.title}
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-[#A7B4C7] tabular-nums">
                          {sUnits.length} Units · {sTopics.length} Topics ·{' '}
                          {sPublished} Published
                        </p>
                      </div>
                    </div>
                    <BookOpen
                      size={16}
                      className="text-slate-400 dark:text-[#A7B4C7] shrink-0"
                    />
                  </div>
                );
              })}
            </div>
          </div>
        )}
        {/* Action 4: Question Bank Manager */}
        {view === 'questions' && (
          <AdminQuestionManager
            orderedSubjects={orderedSubjects}
            units={snapshot.units}
            topics={snapshot.topics}
            onFeedback={setFeedback}
          />
        )}

        {/* Action 4b: Quiz & Test Manager */}
        {view === 'quizzes' && (
          <AdminQuizManager
            orderedSubjects={orderedSubjects}
            units={snapshot.units}
            onFeedback={setFeedback}
          />
        )}

        {/* Action 4c: Question Book Manager */}
        {view === 'question_book' && (
          <AdminQuestionBookManager
            orderedSubjects={orderedSubjects}
            units={snapshot.units}
            onFeedback={setFeedback}
          />
        )}

        {/* Action 5: File & Resource Manager */}
        {view === 'files' && (
          <AdminFileManager
            orderedSubjects={orderedSubjects}
            units={snapshot.units}
            userId={userId}
            onFeedback={setFeedback}
          />
        )}

        {/* Action 6: Send Custom Alert */}
        {view === 'alerts' && (
          <form
            onSubmit={handleSendCustomAlert}
            className="bg-white dark:bg-[#17243A] rounded-2xl p-4 shadow-sm border border-slate-100 dark:border-[#293950] space-y-3.5"
          >
            <div className="flex items-center gap-2.5">
              <div className="h-9 w-9 rounded-xl bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-300 flex items-center justify-center shrink-0">
                <BellRing size={18} />
              </div>
              <div>
                <h2 className="text-sm font-bold text-slate-900 dark:text-[#F1F5F9]">
                  Broadcast Phone &amp; In-App Alert
                </h2>
                <p className="text-xs text-slate-500 dark:text-[#A7B4C7]">
                  Inserts into app_notifications to push subscribed Android devices immediately.
                </p>
              </div>
            </div>

            <div className="space-y-1">
              <label
                htmlFor="custom-alert-title"
                className="text-[11px] font-semibold text-slate-500 dark:text-[#A7B4C7]"
              >
                Alert Title
              </label>
              <input
                id="custom-alert-title"
                type="text"
                required
                value={alertTitle}
                onChange={(e) => setAlertTitle(e.target.value)}
                placeholder="e.g. FWU Exam Routine or New Solution Uploaded"
                className="w-full h-11 px-3 rounded-xl bg-slate-50 dark:bg-[#111C2E] border border-slate-200 dark:border-[#293950] text-sm text-slate-900 dark:text-[#F1F5F9]"
              />
            </div>

            <div className="space-y-1">
              <label
                htmlFor="custom-alert-body"
                className="text-[11px] font-semibold text-slate-500 dark:text-[#A7B4C7]"
              >
                Message Body
              </label>
              <textarea
                id="custom-alert-body"
                rows={3}
                required
                value={alertBody}
                onChange={(e) => setAlertBody(e.target.value)}
                placeholder="Write a concise update students will read on their lock screen..."
                className="w-full p-3 rounded-xl bg-slate-50 dark:bg-[#111C2E] border border-slate-200 dark:border-[#293950] text-sm text-slate-900 dark:text-[#F1F5F9]"
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div className="space-y-1">
                <label
                  htmlFor="custom-alert-subject"
                  className="text-[11px] font-semibold text-slate-500 dark:text-[#A7B4C7]"
                >
                  Subject (Optional)
                </label>
                <select
                  id="custom-alert-subject"
                  value={alertSubjectCode}
                  onChange={(e) => setAlertSubjectCode(e.target.value)}
                  className="w-full h-11 px-3 rounded-xl bg-slate-50 dark:bg-[#111C2E] border border-slate-200 dark:border-[#293950] text-sm text-slate-900 dark:text-[#F1F5F9]"
                >
                  <option value="">All Subjects / General</option>
                  {orderedSubjects.map((s) => (
                    <option key={s.id} value={s.code}>
                      {s.code} · {getSubjectVisual(s).shortName}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="custom-alert-type"
                  className="text-[11px] font-semibold text-slate-500 dark:text-[#A7B4C7]"
                >
                  Alert Category
                </label>
                <select
                  id="custom-alert-type"
                  value={alertMaterialType}
                  onChange={(e) =>
                    setAlertMaterialType(
                      e.target.value as PublishAppNotificationInput['material_type']
                    )
                  }
                  className="w-full h-11 px-3 rounded-xl bg-slate-50 dark:bg-[#111C2E] border border-slate-200 dark:border-[#293950] text-sm text-slate-900 dark:text-[#F1F5F9]"
                >
                  <option value="custom">Custom Alert</option>
                  <option value="exam_alert">Exam Notice</option>
                  <option value="notes">New Notes</option>
                  <option value="pdf">New PDF</option>
                  <option value="solution_image">Solution Image</option>
                  <option value="question_book">Question Book</option>
                  <option value="quiz">Quiz / Test</option>
                </select>
              </div>
            </div>

            <div className="space-y-1">
              <label
                htmlFor="custom-alert-route"
                className="text-[11px] font-semibold text-slate-500 dark:text-[#A7B4C7]"
              >
                Open Screen When Tapped
              </label>
              <select
                id="custom-alert-route"
                value={alertTargetRoute}
                onChange={(e) => setAlertTargetRoute(e.target.value)}
                className="w-full h-11 px-3 rounded-xl bg-slate-50 dark:bg-[#111C2E] border border-slate-200 dark:border-[#293950] text-sm text-slate-900 dark:text-[#F1F5F9]"
              >
                <option value="/">Home Dashboard</option>
                <option value="subject">Selected Subject Page</option>
                <option value="/?overlay=question-book">Question Book</option>
                <option value="/?overlay=quick-quiz">Quick Quiz</option>
                <option value="/?overlay=practice">Exam Hub</option>
                <option value="/?overlay=math-solver">Math Solver</option>
                <option value="/?overlay=python-lab">Python Lab</option>
              </select>
            </div>

            <button
              type="submit"
              disabled={sendingAlert || !alertTitle.trim() || !alertBody.trim()}
              className="w-full min-h-[46px] rounded-xl bg-[#0F2747] dark:bg-[#19365F] border border-transparent dark:border-[#335688] text-white text-sm font-semibold flex items-center justify-center gap-2 hover:bg-[#163661] dark:hover:bg-[#22477B] disabled:opacity-60 active:scale-[0.98] transition-all"
            >
              <Send size={16} />
              <span>{sendingAlert ? 'Sending Alert...' : 'Send Phone Alert Now'}</span>
            </button>
          </form>
        )}
      </div>

      {/* Delete Topic Confirmation Modal */}
      {confirmDeleteTopic && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-topic-modal-title"
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="w-full max-w-sm bg-white dark:bg-[#17243A] rounded-3xl p-5 border border-slate-200 dark:border-[#293950] shadow-xl space-y-4">
            <div className="flex items-start gap-3">
              <div className="h-10 w-10 rounded-2xl bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
                <Trash2 size={19} />
              </div>
              <div className="space-y-1 min-w-0">
                <h2
                  id="delete-topic-modal-title"
                  className="font-display text-base font-bold text-slate-900 dark:text-[#F1F5F9]"
                >
                  Delete Topic?
                </h2>
                <p className="text-xs text-slate-600 dark:text-[#A7B4C7] leading-relaxed">
                  Are you sure you want to delete{' '}
                  <span className="font-semibold text-slate-900 dark:text-[#F1F5F9]">
                    &ldquo;{confirmDeleteTopic.title}&rdquo;
                  </span>
                  ? This removes it from Supabase permanently.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                disabled={deletingTopic}
                onClick={() => setConfirmDeleteTopic(null)}
                className="min-h-[42px] rounded-xl border border-slate-200 dark:border-[#293950] bg-white dark:bg-[#111C2E] text-xs font-semibold text-slate-700 dark:text-[#F1F5F9] disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deletingTopic}
                onClick={() => void handleConfirmDeleteTopic()}
                className="min-h-[42px] rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold disabled:opacity-50"
              >
                {deletingTopic ? 'Deleting...' : 'Delete Topic'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Pending Note Version Confirmation Modal */}
      {confirmDeleteVersion && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-version-modal-title"
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="w-full max-w-sm bg-white dark:bg-[#17243A] rounded-3xl p-5 border border-slate-200 dark:border-[#293950] shadow-xl space-y-4">
            <div className="flex items-start gap-3">
              <div className="h-10 w-10 rounded-2xl bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
                <Trash2 size={19} />
              </div>
              <div className="space-y-1 min-w-0">
                <h2
                  id="delete-version-modal-title"
                  className="font-display text-base font-bold text-slate-900 dark:text-[#F1F5F9]"
                >
                  Delete Pending Note?
                </h2>
                <p className="text-xs text-slate-600 dark:text-[#A7B4C7] leading-relaxed">
                  This will permanently delete{' '}
                  <span className="font-mono-code font-semibold text-slate-900 dark:text-[#F1F5F9]">
                    v{confirmDeleteVersion.versionNumber}
                  </span>{' '}
                  from Supabase before publishing.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                disabled={deletingVersion}
                onClick={() => setConfirmDeleteVersion(null)}
                className="min-h-[42px] rounded-xl border border-slate-200 dark:border-[#293950] bg-white dark:bg-[#111C2E] text-xs font-semibold text-slate-700 dark:text-[#F1F5F9] disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deletingVersion}
                onClick={() => void handleConfirmDeleteVersion()}
                className="min-h-[42px] rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold disabled:opacity-50"
              >
                {deletingVersion ? 'Deleting...' : 'Delete / Reject'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
