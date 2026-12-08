import {
  Bell,
  BookOpen,
  CheckCheck,
  ChevronRight,
  RefreshCw,
  X,
} from 'lucide-react';
import type { AppNotification } from '../types/academic';

interface NotificationsBellDrawerProps {
  open: boolean;
  notifications: AppNotification[];
  loading: boolean;
  error: string | null;
  readIds: string[];
  unreadCount: number;
  onClose: () => void;
  onRefresh: () => void;
  onMarkRead: (id: string) => void;
  onMarkAllRead: () => void;
  onSelectNotification: (item: AppNotification) => void;
}

function formatMaterialLabel(materialType: string | null): string | null {
  if (!materialType) return null;
  switch (materialType) {
    case 'notes':
      return 'Notes';
    case 'pdf':
      return 'PDF';
    case 'solution_image':
    case 'image':
      return 'Solution Image';
    case 'link':
      return 'Study Link';
    case 'question_book':
      return 'Question Book';
    case 'quiz':
    case 'question_bank':
      return 'Quiz / Bank';
    case 'announcement':
    case 'custom':
      return 'Announcement';
    default:
      return materialType.replace(/_/g, ' ');
  }
}

function formatNotificationTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'Recent';
  const diffMs = Date.now() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `${diffDays}d ago`;
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

export function NotificationsBellDrawer({
  open,
  notifications,
  loading,
  error,
  readIds,
  unreadCount,
  onClose,
  onRefresh,
  onMarkRead,
  onMarkAllRead,
  onSelectNotification,
}: NotificationsBellDrawerProps) {
  if (!open) return null;

  const readSet = new Set(readIds);

  return (
    <div
      className="fixed inset-0 z-40 flex flex-col items-center"
      role="dialog"
      aria-modal="true"
      aria-label="Study Notifications"
    >
      {/* Backdrop */}
      <button
        type="button"
        aria-label="Close notifications"
        onClick={onClose}
        className="fixed inset-0 bg-slate-900/35 dark:bg-black/55 backdrop-blur-[1px]"
      />

      {/* Slide-down panel */}
      <div className="relative z-10 w-full max-w-xl px-3 pt-14">
        <div className="rounded-2xl bg-white dark:bg-[#17243A] border border-slate-200 dark:border-[#293950] shadow-2xl overflow-hidden animate-in slide-in-from-top-3 duration-200">
          {/* Header */}
          <div className="px-4 py-3 border-b border-slate-100 dark:border-[#293950] flex items-center justify-between gap-2 bg-[#F6F8FC] dark:bg-[#111C2E]">
            <div className="flex items-center gap-2 min-w-0">
              <Bell size={16} className="text-[#0F2747] dark:text-[#73A8FF] shrink-0" />
              <h2 className="text-sm font-bold text-slate-900 dark:text-[#F1F5F9] truncate">
                Study Updates
              </h2>
              {unreadCount > 0 && (
                <span className="text-xs font-semibold text-blue-600 dark:text-[#73A8FF] tabular-nums shrink-0">
                  · {unreadCount} new
                </span>
              )}
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={onMarkAllRead}
                  className="inline-flex items-center gap-1 min-h-[36px] px-2.5 rounded-lg text-xs font-semibold text-[#0F2747] dark:text-[#73A8FF] hover:bg-white dark:hover:bg-[#19365F] transition-colors"
                >
                  <CheckCheck size={14} />
                  <span>Mark all read</span>
                </button>
              )}

              <button
                type="button"
                onClick={onRefresh}
                disabled={loading}
                aria-label="Refresh notifications"
                className="h-9 w-9 rounded-lg flex items-center justify-center text-slate-600 dark:text-[#A7B4C7] hover:bg-white dark:hover:bg-[#19365F] disabled:opacity-50 transition-colors"
              >
                <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
              </button>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close notifications"
                className="h-9 w-9 rounded-lg flex items-center justify-center text-slate-600 dark:text-[#A7B4C7] hover:bg-white dark:hover:bg-[#19365F] transition-colors"
              >
                <X size={16} />
              </button>
            </div>
          </div>

          {/* Content */}
          <div className="max-h-[68vh] overflow-y-auto divide-y divide-slate-100 dark:divide-[#293950]">
            {error ? (
              <div className="p-5 text-center space-y-2">
                <p className="text-xs font-semibold text-rose-600 dark:text-rose-300">
                  {error}
                </p>
                <button
                  type="button"
                  onClick={onRefresh}
                  className="inline-flex items-center gap-1.5 min-h-[36px] px-3 rounded-xl bg-slate-100 dark:bg-[#111C2E] text-xs font-bold text-slate-800 dark:text-[#F1F5F9]"
                >
                  <RefreshCw size={13} />
                  <span>Retry</span>
                </button>
              </div>
            ) : loading && notifications.length === 0 ? (
              <div className="p-6 text-center text-xs font-medium text-slate-500 dark:text-[#A7B4C7]">
                Loading study updates...
              </div>
            ) : notifications.length === 0 ? (
              <div className="p-7 text-center space-y-2">
                <div className="h-10 w-10 mx-auto rounded-xl bg-slate-100 dark:bg-[#111C2E] text-slate-400 dark:text-[#A7B4C7] flex items-center justify-center">
                  <BookOpen size={18} />
                </div>
                <p className="text-sm font-bold text-slate-800 dark:text-[#F1F5F9]">
                  No study alerts yet
                </p>
                <p className="text-xs text-slate-500 dark:text-[#A7B4C7]">
                  New notes, PDFs, quizzes, and announcements will appear here automatically.
                </p>
              </div>
            ) : (
              notifications.map((item) => {
                const isUnread = !readSet.has(item.id);
                const metaParts = [
                  item.subject_code,
                  formatMaterialLabel(item.material_type),
                  formatNotificationTime(item.created_at),
                ].filter(Boolean);

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      onMarkRead(item.id);
                      onSelectNotification(item);
                    }}
                    className={`w-full text-left px-4 py-3.5 min-h-[56px] flex items-start justify-between gap-3 transition-colors ${
                      isUnread
                        ? 'bg-blue-50/70 dark:bg-[#19365F]/55 hover:bg-blue-50 dark:hover:bg-[#19365F]/75'
                        : 'hover:bg-slate-50 dark:hover:bg-[#111C2E]/70'
                    }`}
                  >
                    <div className="flex items-start gap-2.5 min-w-0 flex-1">
                      <span
                        aria-hidden="true"
                        className={`mt-1.5 h-2 w-2 rounded-full shrink-0 ${
                          isUnread
                            ? 'bg-blue-600 dark:bg-[#73A8FF]'
                            : 'bg-transparent'
                        }`}
                      />
                      <div className="min-w-0 flex-1 space-y-1">
                        <p className="text-sm font-bold text-slate-900 dark:text-[#F1F5F9] leading-snug">
                          {item.title}
                        </p>
                        <p className="text-xs text-slate-600 dark:text-[#A7B4C7] leading-relaxed line-clamp-2">
                          {item.body}
                        </p>
                        {metaParts.length > 0 && (
                          <p className="text-[11px] font-medium text-slate-500 dark:text-[#94A3B8]">
                            {metaParts.join(' · ')}
                          </p>
                        )}
                      </div>
                    </div>

                    <ChevronRight
                      size={16}
                      className="text-slate-400 dark:text-[#A7B4C7] shrink-0 mt-1"
                    />
                  </button>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
