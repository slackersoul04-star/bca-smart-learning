import { AlertCircle, BookOpen, RefreshCw } from 'lucide-react';
import type { SupabaseQueryError } from '../types/academic';

export function LoadingListSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div className="space-y-3" aria-busy="true" aria-label="Loading content">
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="bg-white dark:bg-[#17243A] border border-slate-100 dark:border-[#293950] rounded-2xl p-4 animate-pulse"
        >
          <div className="flex items-center justify-between gap-3">
            <div className="space-y-2.5 flex-1">
              <div className="h-3.5 w-24 bg-slate-200 dark:bg-[#19365F] rounded" />
              <div className="h-4 w-3/4 bg-slate-200 dark:bg-[#19365F] rounded" />
              <div className="h-3 w-1/3 bg-slate-100 dark:bg-[#111C2E] rounded" />
            </div>
            <div className="h-8 w-8 bg-slate-100 dark:bg-[#111C2E] rounded-xl shrink-0" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function SupabaseErrorCard({
  error,
  onRetry,
  contextLabel = 'data',
}: {
  error: SupabaseQueryError;
  onRetry: () => void;
  contextLabel?: string;
}) {
  const isPermissionError =
    error.code === '42501' ||
    error.message.toLowerCase().includes('permission denied');

  return (
    <div
      role="alert"
      className="bg-white dark:bg-[#17243A] border border-rose-200 dark:border-rose-900/70 rounded-2xl p-5 space-y-3"
    >
      <div className="flex items-start gap-3">
        <div className="h-10 w-10 rounded-xl bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-400 flex items-center justify-center shrink-0">
          <AlertCircle size={20} />
        </div>
        <div className="min-w-0 flex-1 space-y-1">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-[#F1F5F9]">
            Could not load {contextLabel}
          </h3>
          <p className="text-sm text-slate-600 dark:text-[#A7B4C7] leading-relaxed">
            {error.message}
          </p>
          {isPermissionError && error.hint && (
            <p className="text-xs text-slate-500 dark:text-[#A7B4C7] bg-slate-50 dark:bg-[#111C2E] border border-slate-200/80 dark:border-[#293950] rounded-lg px-3 py-2 font-mono-code break-words mt-2">
              {error.hint}
            </p>
          )}
        </div>
      </div>

      <div className="pt-1">
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 rounded-xl bg-[#0F2747] dark:bg-[#19365F] dark:border dark:border-[#335688] text-white dark:text-[#F1F5F9] text-sm font-medium hover:bg-[#163661] dark:hover:bg-[#22477B] active:scale-[0.98] transition-all whitespace-nowrap shrink-0"
        >
          <RefreshCw size={15} />
          <span>Try Again</span>
        </button>
      </div>
    </div>
  );
}

export function EmptyStateCard({
  title,
  description,
  actionLabel,
  onAction,
}: {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <div className="bg-white dark:bg-[#17243A] border border-slate-100 dark:border-[#293950] rounded-2xl p-6 text-center space-y-3">
      <div className="h-12 w-12 rounded-2xl bg-[#EBF1F9] dark:bg-[#111C2E] dark:border dark:border-[#293950] text-[#0F2747] dark:text-[#73A8FF] flex items-center justify-center mx-auto">
        <BookOpen size={22} />
      </div>
      <div className="space-y-1 max-w-sm mx-auto">
        <h3 className="text-base font-semibold text-slate-900 dark:text-[#F1F5F9]">
          {title}
        </h3>
        <p className="text-sm text-slate-600 dark:text-[#A7B4C7] leading-relaxed">
          {description}
        </p>
      </div>
      {actionLabel && onAction && (
        <div className="pt-1">
          <button
            type="button"
            onClick={onAction}
            className="inline-flex items-center justify-center min-h-[44px] px-5 py-2 rounded-xl bg-[#0F2747] dark:bg-[#19365F] dark:border dark:border-[#335688] text-white dark:text-[#F1F5F9] text-sm font-medium hover:bg-[#163661] dark:hover:bg-[#22477B] active:scale-[0.98] transition-all whitespace-nowrap shrink-0"
          >
            {actionLabel}
          </button>
        </div>
      )}
    </div>
  );
}
