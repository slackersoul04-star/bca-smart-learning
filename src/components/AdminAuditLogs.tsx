import {
  AlertTriangle,
  CheckCircle2,
  Flag,
  History,
  RefreshCw,
  UserCog,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import type { AuditLogEntry, UserProfile } from '../types/academic';
import { EmptyStateCard, LoadingListSkeleton } from './StatusViews';

interface AdminAuditLogsProps {
  logs: AuditLogEntry[];
  loading: boolean;
  errorMessage: string | null;
  profiles: UserProfile[];
  onRefresh: () => Promise<void>;
}

type AuditFilter =
  | 'all'
  | 'publish_note'
  | 'request_revision'
  | 'resolve_report'
  | 'role_change';

function formatAuditTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

function describeDetails(
  action: string,
  details: Record<string, unknown> | null
): string {
  if (!details) return 'Action recorded';

  switch (action) {
    case 'publish_note': {
      const code = String(details.subject_code ?? '').trim();
      const title = String(details.topic_title ?? 'Topic').trim();
      const ver = details.version_number ? `v${details.version_number}` : '';
      return `${code ? `${code} · ` : ''}${title} ${ver}`.trim();
    }
    case 'request_revision': {
      const code = String(details.subject_code ?? '').trim();
      const title = String(details.topic_title ?? 'Topic').trim();
      const ver = details.version_number ? `v${details.version_number}` : '';
      const comment = String(details.comment ?? '').trim();
      return `${code ? `${code} · ` : ''}${title} ${ver}${comment ? ` — "${comment}"` : ''}`.trim();
    }
    case 'resolve_report': {
      const title = String(details.topic_title ?? 'Topic').trim();
      const issue = String(details.issue_type ?? 'Issue').trim();
      const status = String(details.resolution_status ?? 'resolved').trim();
      return `${title} (${issue}) → ${status}`;
    }
    case 'role_change': {
      const name = String(
        details.target_name || details.target_email || 'User'
      ).trim();
      const fromRole = String(details.from_role ?? 'student').trim();
      const toRole = String(details.to_role ?? 'student').trim();
      return `${name}: ${fromRole} → ${toRole}`;
    }
    default:
      return JSON.stringify(details);
  }
}

export function AdminAuditLogs({
  logs,
  loading,
  errorMessage,
  profiles,
  onRefresh,
}: AdminAuditLogsProps) {
  const [filter, setFilter] = useState<AuditFilter>('all');

  const profileMap = useMemo(
    () => new Map(profiles.map((p) => [p.id, p])),
    [profiles]
  );

  const filteredLogs = useMemo(() => {
    if (filter === 'all') return logs;
    return logs.filter((log) => log.action === filter);
  }, [filter, logs]);

  const resolveActor = (actorId: string | null) => {
    if (!actorId) return 'Admin';
    const prof = profileMap.get(actorId);
    return prof?.full_name?.trim() || prof?.email?.split('@')[0] || 'Staff';
  };

  const getBadgeMeta = (action: string) => {
    switch (action) {
      case 'publish_note':
        return {
          label: 'Published Note',
          icon: CheckCircle2,
          cls: 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300',
        };
      case 'request_revision':
        return {
          label: 'Revision Requested',
          icon: AlertTriangle,
          cls: 'bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300',
        };
      case 'resolve_report':
        return {
          label: 'Report Handled',
          icon: Flag,
          cls: 'bg-blue-50 dark:bg-[#19365F]/80 text-blue-700 dark:text-[#73A8FF]',
        };
      case 'role_change':
        return {
          label: 'Role Changed',
          icon: UserCog,
          cls: 'bg-purple-50 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300',
        };
      default:
        return {
          label: action,
          icon: History,
          cls: 'bg-slate-100 dark:bg-[#111C2E] text-slate-700 dark:text-[#A7B4C7]',
        };
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-slate-500 dark:text-[#A7B4C7]">
          {logs.length} recent audit {logs.length === 1 ? 'entry' : 'entries'}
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
            { id: 'all', label: 'All' },
            { id: 'publish_note', label: 'Published' },
            { id: 'request_revision', label: 'Revisions' },
            { id: 'resolve_report', label: 'Reports' },
            { id: 'role_change', label: 'Roles' },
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
        <LoadingListSkeleton count={4} />
      ) : filteredLogs.length === 0 ? (
        <EmptyStateCard
          title="No audit history yet"
          description="Publishing notes, requesting revisions, resolving reports, and changing roles will appear here."
          actionLabel="Refresh"
          onAction={() => void onRefresh()}
        />
      ) : (
        <div className="space-y-2.5">
          {filteredLogs.map((log) => {
            const meta = getBadgeMeta(log.action);
            const Icon = meta.icon;

            return (
              <div
                key={log.id}
                className="bg-white dark:bg-[#17243A] rounded-2xl p-3.5 border border-slate-100 dark:border-[#293950] shadow-sm space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${meta.cls}`}
                  >
                    <Icon size={11} />
                    <span>{meta.label}</span>
                  </span>
                  <span className="text-[11px] text-slate-400 dark:text-[#A7B4C7] tabular-nums">
                    {formatAuditTime(log.created_at)}
                  </span>
                </div>

                <p className="text-xs sm:text-sm font-medium text-slate-800 dark:text-[#F1F5F9] leading-snug">
                  {describeDetails(log.action, log.details)}
                </p>

                <p className="text-[11px] text-slate-400 dark:text-[#A7B4C7]">
                  Actor: {resolveActor(log.actor_id)}
                </p>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
