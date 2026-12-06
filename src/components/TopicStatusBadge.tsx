import { Award, BookOpen, CheckCircle2, Circle } from 'lucide-react';
import type { TopicMasteryStatus } from '../types/academic';

interface TopicStatusBadgeProps {
  status: TopicMasteryStatus;
  compact?: boolean;
}

const STATUS_CONFIG: Record<
  TopicMasteryStatus,
  {
    label: string;
    className: string;
    icon: typeof Circle;
  }
> = {
  not_started: {
    label: 'Not Started',
    className:
      'bg-slate-100 dark:bg-[#111C2E] text-slate-600 dark:text-[#A7B4C7] border-slate-200/80 dark:border-[#293950]',
    icon: Circle,
  },
  in_progress: {
    label: 'In Progress',
    className:
      'bg-blue-50 dark:bg-[#19365F] text-blue-700 dark:text-[#73A8FF] border-blue-200/80 dark:border-[#293950]',
    icon: BookOpen,
  },
  studied: {
    label: 'Studied',
    className:
      'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-200/80 dark:border-emerald-800',
    icon: CheckCircle2,
  },
  mastered: {
    label: 'Mastered',
    className:
      'bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border-amber-200/90 dark:border-amber-700',
    icon: Award,
  },
};

export function TopicStatusBadge({
  status,
  compact = false,
}: TopicStatusBadgeProps) {
  const cfg = STATUS_CONFIG[status];
  const Icon = cfg.icon;

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border font-semibold whitespace-nowrap shrink-0 ${
        compact ? 'px-2 py-0.5 text-[10px]' : 'px-2.5 py-0.5 text-[11px]'
      } ${cfg.className}`}
    >
      <Icon size={compact ? 11 : 12} className="shrink-0" />
      <span>{cfg.label}</span>
    </span>
  );
}
