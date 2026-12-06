import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  FileEdit,
  ShieldCheck,
} from 'lucide-react';

interface ContentVersionStatusBadgeProps {
  status: string;
}

export function ContentVersionStatusBadge({
  status,
}: ContentVersionStatusBadgeProps) {
  const normalized = status.toLowerCase();

  switch (normalized) {
    case 'published':
      return (
        <span className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-800 whitespace-nowrap shrink-0">
          <CheckCircle2 size={11} />
          <span>Published</span>
        </span>
      );
    case 'approved':
      return (
        <span className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 border border-teal-200/80 dark:border-teal-800 whitespace-nowrap shrink-0">
          <ShieldCheck size={11} />
          <span>Approved</span>
        </span>
      );
    case 'under_review':
      return (
        <span className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold bg-blue-50 dark:bg-[#19365F] text-blue-700 dark:text-[#73A8FF] border border-blue-200/80 dark:border-[#293950] whitespace-nowrap shrink-0">
          <Clock size={11} />
          <span>Under Review</span>
        </span>
      );
    case 'revision_required':
      return (
        <span className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border border-rose-200/80 dark:border-rose-800 whitespace-nowrap shrink-0">
          <AlertTriangle size={11} />
          <span>Revision Required</span>
        </span>
      );
    default:
      return (
        <span className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-200/80 dark:border-amber-800 whitespace-nowrap shrink-0">
          <FileEdit size={11} />
          <span>Draft</span>
        </span>
      );
  }
}
