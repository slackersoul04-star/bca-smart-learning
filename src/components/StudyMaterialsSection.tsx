import {
  Download,
  ExternalLink,
  FileText,
  FolderOpen,
  Image as ImageIcon,
} from 'lucide-react';
import { validateHttpUrl } from '../hooks/useAcademicData';
import type { StudyFile, SupabaseQueryError, Unit } from '../types/academic';

interface StudyMaterialsSectionProps {
  title?: string;
  files: StudyFile[];
  loading: boolean;
  error: SupabaseQueryError | null;
  units?: Unit[];
}

function getFileTypeMeta(file: StudyFile): {
  label: string;
  kind: 'pdf' | 'image' | 'link';
  iconClass: string;
} {
  const typeLower = (file.file_type ?? '').toLowerCase();
  const urlLower = file.file_url.toLowerCase();

  if (typeLower.includes('pdf') || urlLower.endsWith('.pdf')) {
    return {
      label: 'PDF',
      kind: 'pdf',
      iconClass:
        'bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-300',
    };
  }
  if (
    typeLower.includes('image') ||
    /\.(png|jpe?g|webp|gif)(\?|$)/i.test(urlLower)
  ) {
    return {
      label: 'Image',
      kind: 'image',
      iconClass:
        'bg-teal-50 dark:bg-teal-950/60 text-teal-600 dark:text-teal-300',
    };
  }
  return {
    label: 'Link',
    kind: 'link',
    iconClass:
      'bg-blue-50 dark:bg-[#111C2E] text-blue-600 dark:text-[#73A8FF]',
  };
}

export function StudyMaterialsSection({
  title = 'Study Materials',
  files,
  loading,
  error,
  units = [],
}: StudyMaterialsSectionProps) {
  if (loading) {
    return null;
  }

  if (error) {
    return (
      <section className="bg-white dark:bg-[#17243A] rounded-2xl p-4 border border-rose-200 dark:border-rose-900 text-xs text-rose-700 dark:text-rose-300">
        Unable to load study materials: {error.message}
      </section>
    );
  }

  const safeFiles = files.filter((f) => Boolean(validateHttpUrl(f.file_url)));
  if (safeFiles.length === 0) {
    return null;
  }

  const unitNumberMap = new Map(units.map((u) => [u.id, u.unit_number]));

  return (
    <section aria-label={title} className="space-y-2.5 pt-1">
      <div className="flex items-center justify-between px-0.5">
        <div className="flex items-center gap-2 text-xs font-bold text-[#0F2747] dark:text-[#F1F5F9]">
          <FolderOpen size={15} className="dark:text-[#73A8FF]" />
          <h2>{title}</h2>
        </div>
        <span className="text-xs text-slate-500 dark:text-[#A7B4C7] tabular-nums">
          {safeFiles.length} {safeFiles.length === 1 ? 'file' : 'files'}
        </span>
      </div>

      <div className="space-y-2.5">
        {safeFiles.map((file) => {
          const safeUrl = validateHttpUrl(file.file_url);
          if (!safeUrl) return null;

          const meta = getFileTypeMeta(file);
          const unitNum = file.unit_id ? unitNumberMap.get(file.unit_id) : null;
          const isDownloadableFile = meta.kind === 'pdf' || meta.kind === 'image';

          return (
            <a
              key={file.id}
              href={safeUrl}
              target="_blank"
              rel="noopener noreferrer"
              download={isDownloadableFile ? file.title : undefined}
              className="w-full bg-white dark:bg-[#17243A] rounded-2xl p-3.5 shadow-sm border border-slate-100 dark:border-[#293950] hover:border-slate-200 dark:hover:border-[#3A5A8C] active:scale-[0.98] transition-all flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3 min-w-0 flex-1">
                <div
                  className={`h-10 w-10 rounded-xl flex items-center justify-center shrink-0 ${meta.iconClass}`}
                >
                  {meta.kind === 'pdf' ? (
                    <FileText size={19} />
                  ) : meta.kind === 'image' ? (
                    <ImageIcon size={19} />
                  ) : (
                    <ExternalLink size={18} />
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-slate-900 dark:text-[#F1F5F9] truncate">
                    {file.title}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-[#A7B4C7] truncate">
                    {meta.label}
                    {unitNum != null ? ` · Unit ${unitNum}` : ''}
                  </p>
                </div>
              </div>

              <span className="min-h-[36px] px-3 rounded-xl bg-[#EBF1F9] dark:bg-[#111C2E] dark:border dark:border-[#293950] text-[#0F2747] dark:text-[#73A8FF] text-xs font-semibold inline-flex items-center gap-1.5 shrink-0">
                {isDownloadableFile ? (
                  <>
                    <Download size={14} />
                    <span>Open</span>
                  </>
                ) : (
                  <>
                    <ExternalLink size={14} />
                    <span>Open</span>
                  </>
                )}
              </span>
            </a>
          );
        })}
      </div>
    </section>
  );
}
