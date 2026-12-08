import {
  ExternalLink,
  FileText,
  Image as ImageIcon,
  Link2,
  Trash2,
  Upload,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import {
  normalizeSupabaseError,
  useStudyFiles,
  validateHttpUrl,
} from '../hooks/useAcademicData';
import { getSubjectVisual } from '../lib/subjectVisuals';
import { supabase } from '../lib/supabase';
import type { StudyFile, Subject, Unit } from '../types/academic';
import { publishAppNotification } from '../utils/pushNotifications';

interface AdminFileManagerProps {
  orderedSubjects: Subject[];
  units: Unit[];
  userId: string | null;
  onFeedback: (
    feedback: { type: 'success' | 'error'; message: string } | null
  ) => void;
}

const MAX_FILE_BYTES = 15 * 1024 * 1024;
const BUCKET_NAME = 'syllabus-files';

function sanitizeFileName(name: string): string {
  return name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 80);
}

function detectFileType(file: File): 'pdf' | 'image' {
  if (
    file.type === 'application/pdf' ||
    file.name.toLowerCase().endsWith('.pdf')
  ) {
    return 'pdf';
  }
  return 'image';
}

export function AdminFileManager({
  orderedSubjects,
  units,
  userId,
  onFeedback,
}: AdminFileManagerProps) {
  const [subjectId, setSubjectId] = useState<string>(
    orderedSubjects[0]?.id ?? ''
  );
  const [unitId, setUnitId] = useState<string>('');
  const [sourceMode, setSourceMode] = useState<'upload' | 'link'>('upload');
  const [title, setTitle] = useState('');
  const [externalUrl, setExternalUrl] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const subjectUnits = units.filter((u) => u.subject_id === subjectId);
  const unitNumberMap = new Map(subjectUnits.map((u) => [u.id, u.unit_number]));

  useEffect(() => {
    if (!subjectId && orderedSubjects[0]?.id) {
      setSubjectId(orderedSubjects[0].id);
    }
  }, [orderedSubjects, subjectId]);

  useEffect(() => {
    if (unitId && !subjectUnits.some((u) => u.id === unitId)) {
      setUnitId('');
    }
  }, [subjectId, subjectUnits, unitId]);

  const { files, loading, refetch } = useStudyFiles(subjectId || null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] ?? null;
    if (!file) {
      setSelectedFile(null);
      return;
    }

    const isPdf =
      file.type === 'application/pdf' ||
      file.name.toLowerCase().endsWith('.pdf');
    const isImage = file.type.startsWith('image/');
    if (!isPdf && !isImage) {
      onFeedback({
        type: 'error',
        message: 'Only PDF or image files (PNG, JPG, WebP) are supported.',
      });
      e.target.value = '';
      setSelectedFile(null);
      return;
    }

    if (file.size > MAX_FILE_BYTES) {
      onFeedback({
        type: 'error',
        message: 'File size must be 15 MB or smaller.',
      });
      e.target.value = '';
      setSelectedFile(null);
      return;
    }

    onFeedback(null);
    setSelectedFile(file);
    if (!title.trim()) {
      setTitle(file.name.replace(/\.[^.]+$/, ''));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subjectId || !title.trim()) return;

    setSaving(true);
    onFeedback(null);

    let finalUrl = '';
    let finalType: 'pdf' | 'image' | 'link' = 'link';

    if (sourceMode === 'upload') {
      if (!selectedFile) {
        onFeedback({
          type: 'error',
          message: 'Please select a PDF or image file to upload.',
        });
        setSaving(false);
        return;
      }

      const safeName = sanitizeFileName(selectedFile.name);
      const storagePath = `${subjectId}/${Date.now()}-${safeName}`;
      const { error: uploadError } = await supabase.storage
        .from(BUCKET_NAME)
        .upload(storagePath, selectedFile, {
          upsert: false,
          contentType: selectedFile.type || undefined,
        });

      if (uploadError) {
        onFeedback({
          type: 'error',
          message: normalizeSupabaseError(uploadError).message,
        });
        setSaving(false);
        return;
      }

      const { data: publicData } = supabase.storage
        .from(BUCKET_NAME)
        .getPublicUrl(storagePath);

      finalUrl = publicData.publicUrl;
      finalType = detectFileType(selectedFile);
    } else {
      const validated = validateHttpUrl(externalUrl);
      if (!validated) {
        onFeedback({
          type: 'error',
          message: 'Please enter a valid http:// or https:// resource link.',
        });
        setSaving(false);
        return;
      }
      finalUrl = validated;
      finalType = validated.toLowerCase().endsWith('.pdf') ? 'pdf' : 'link';
    }

    const { error: insertError } = await supabase.from('study_files').insert({
      subject_id: subjectId,
      unit_id: unitId || null,
      title: title.trim(),
      file_url: finalUrl,
      file_type: finalType,
      uploaded_by: userId,
    });

    if (insertError) {
      onFeedback({
        type: 'error',
        message: normalizeSupabaseError(insertError).message,
      });
    } else {
      const subject = orderedSubjects.find((s) => s.id === subjectId);
      const unitNum = unitId ? unitNumberMap.get(unitId) : undefined;
      const typeLabel =
        finalType === 'pdf'
          ? 'PDF'
          : finalType === 'image'
            ? 'Solution Image'
            : 'Study Link';

      await publishAppNotification({
        title: `New ${typeLabel} · ${subject?.code ?? 'BCA'}`,
        body: unitNum
          ? `Unit ${unitNum}: ${title.trim()}`
          : title.trim(),
        subject_code: subject?.code ?? null,
        material_type: finalType === 'image' ? 'solution_image' : finalType,
        target_route: subject?.code
          ? `/?subject=${encodeURIComponent(subject.code)}`
          : '/',
      });

      onFeedback({
        type: 'success',
        message:
          sourceMode === 'upload'
            ? 'File uploaded and students notified.'
            : 'Resource link saved and students notified.',
      });
      setTitle('');
      setExternalUrl('');
      setSelectedFile(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
      await refetch();
    }

    setSaving(false);
  };

  const handleDelete = async (file: StudyFile) => {
    setSaving(true);
    onFeedback(null);

    const { error: deleteErr } = await supabase
      .from('study_files')
      .delete()
      .eq('id', file.id);

    if (deleteErr) {
      onFeedback({
        type: 'error',
        message: normalizeSupabaseError(deleteErr).message,
      });
      setSaving(false);
      return;
    }

    // Best-effort storage cleanup if URL points to syllabus-files bucket
    const marker = `/storage/v1/object/public/${BUCKET_NAME}/`;
    const idx = file.file_url.indexOf(marker);
    if (idx !== -1) {
      const storagePath = decodeURIComponent(
        file.file_url.slice(idx + marker.length)
      );
      if (storagePath) {
        await supabase.storage.from(BUCKET_NAME).remove([storagePath]);
      }
    }

    onFeedback({ type: 'success', message: 'Study material removed.' });
    await refetch();
    setSaving(false);
  };

  return (
    <div className="space-y-4">
      <form
        onSubmit={handleSubmit}
        className="bg-white dark:bg-[#17243A] rounded-2xl p-4 shadow-sm border border-slate-100 dark:border-[#293950] space-y-3"
      >
        <h2 className="text-sm font-bold text-slate-900 dark:text-[#F1F5F9]">
          Upload Study File or Link Resource
        </h2>

        {/* Subject + Unit */}
        <div className="grid grid-cols-2 gap-2.5">
          <div className="space-y-1">
            <label className="text-[11px] font-semibold text-slate-500 dark:text-[#A7B4C7]">
              Subject
            </label>
            <select
              value={subjectId}
              onChange={(e) => setSubjectId(e.target.value)}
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
              Unit (Optional)
            </label>
            <select
              value={unitId}
              onChange={(e) => setUnitId(e.target.value)}
              className="w-full h-11 px-3 rounded-xl bg-slate-50 dark:bg-[#111C2E] border border-slate-200 dark:border-[#293950] text-sm text-slate-900 dark:text-[#F1F5F9]"
            >
              <option value="">All Units (Subject Material)</option>
              {subjectUnits.map((u) => (
                <option key={u.id} value={u.id}>
                  Unit {u.unit_number}: {u.title}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Upload vs Link Toggle */}
        <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-slate-100 dark:bg-[#111C2E] border border-transparent dark:border-[#293950]">
          <button
            type="button"
            onClick={() => setSourceMode('upload')}
            className={`min-h-[38px] rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-all ${
              sourceMode === 'upload'
                ? 'bg-white dark:bg-[#19365F] text-[#0F2747] dark:text-[#F1F5F9] shadow-xs'
                : 'text-slate-600 dark:text-[#A7B4C7]'
            }`}
          >
            <Upload size={14} />
            <span>Upload PDF / Image</span>
          </button>

          <button
            type="button"
            onClick={() => setSourceMode('link')}
            className={`min-h-[38px] rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-all ${
              sourceMode === 'link'
                ? 'bg-white dark:bg-[#19365F] text-[#0F2747] dark:text-[#F1F5F9] shadow-xs'
                : 'text-slate-600 dark:text-[#A7B4C7]'
            }`}
          >
            <Link2 size={14} />
            <span>External Link</span>
          </button>
        </div>

        <div className="space-y-1">
          <label className="text-[11px] font-semibold text-slate-500 dark:text-[#A7B4C7]">
            Material Title
          </label>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Unit 1 Handwritten Notes PDF"
            className="w-full h-11 px-3 rounded-xl bg-slate-50 dark:bg-[#111C2E] border border-slate-200 dark:border-[#293950] text-sm text-slate-900 dark:text-[#F1F5F9] placeholder:text-slate-400 dark:placeholder:text-[#A7B4C7]/60"
          />
        </div>

        {sourceMode === 'upload' ? (
          <div className="space-y-1.5">
            <label className="text-[11px] font-semibold text-slate-500 dark:text-[#A7B4C7]">
              Select PDF or Image (Max 15 MB)
            </label>
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,application/pdf,image/png,image/jpeg,image/webp,image/gif"
              onChange={handleFileChange}
              className="w-full text-xs text-slate-600 dark:text-[#A7B4C7] file:mr-3 file:py-2 file:px-3.5 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-[#EBF1F9] dark:file:bg-[#111C2E] file:text-[#0F2747] dark:file:text-[#73A8FF]"
            />
            {selectedFile && (
              <p className="text-[11px] text-slate-500 dark:text-[#A7B4C7] tabular-nums">
                Selected: {selectedFile.name} (
                {(selectedFile.size / (1024 * 1024)).toFixed(2)} MB)
              </p>
            )}
          </div>
        ) : (
          <div className="space-y-1">
            <label className="text-[11px] font-semibold text-slate-500 dark:text-[#A7B4C7]">
              Resource URL (https://...)
            </label>
            <input
              type="url"
              required
              value={externalUrl}
              onChange={(e) => setExternalUrl(e.target.value)}
              placeholder="https://example.com/bca-notes.pdf"
              className="w-full h-11 px-3 rounded-xl bg-slate-50 dark:bg-[#111C2E] border border-slate-200 dark:border-[#293950] text-sm text-slate-900 dark:text-[#F1F5F9] placeholder:text-slate-400 dark:placeholder:text-[#A7B4C7]/60"
            />
          </div>
        )}

        <button
          type="submit"
          disabled={saving || !subjectId}
          className="w-full min-h-[46px] rounded-2xl bg-[#0F2747] dark:bg-[#19365F] border border-transparent dark:border-[#335688] text-white text-sm font-semibold flex items-center justify-center gap-2 hover:bg-[#163661] dark:hover:bg-[#22477B] disabled:opacity-60 active:scale-[0.98] transition-all"
        >
          {sourceMode === 'upload' ? <Upload size={16} /> : <Link2 size={16} />}
          <span>
            {saving
              ? 'Uploading...'
              : sourceMode === 'upload'
                ? 'Upload & Attach File'
                : 'Attach Resource Link'}
          </span>
        </button>
      </form>

      {/* Existing Study Files for Selected Subject */}
      <div className="space-y-2">
        <span className="text-xs font-semibold text-slate-500 dark:text-[#A7B4C7] px-1 tabular-nums">
          Attached Files ({files.length})
        </span>

        {loading ? (
          <div className="h-20 rounded-2xl bg-white dark:bg-[#17243A] animate-pulse" />
        ) : files.length === 0 ? (
          <div className="bg-white dark:bg-[#17243A] rounded-2xl p-4 border border-slate-100 dark:border-[#293950] text-xs text-slate-500 dark:text-[#A7B4C7] text-center">
            No study files attached to this subject yet.
          </div>
        ) : (
          files.map((file) => {
            const safeUrl = validateHttpUrl(file.file_url);
            const typeLower = (file.file_type ?? '').toLowerCase();
            const unitNum = file.unit_id
              ? unitNumberMap.get(file.unit_id)
              : null;

            return (
              <div
                key={file.id}
                className="bg-white dark:bg-[#17243A] rounded-2xl p-3.5 border border-slate-100 dark:border-[#293950] shadow-xs flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <div className="h-9 w-9 rounded-xl bg-slate-100 dark:bg-[#111C2E] text-[#0F2747] dark:text-[#73A8FF] flex items-center justify-center shrink-0">
                    {typeLower.includes('pdf') ? (
                      <FileText size={17} />
                    ) : typeLower.includes('image') ? (
                      <ImageIcon size={17} />
                    ) : (
                      <Link2 size={17} />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-slate-900 dark:text-[#F1F5F9] truncate">
                      {file.title}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-[#A7B4C7] truncate">
                      {(file.file_type || 'file').toUpperCase()}
                      {unitNum != null ? ` · Unit ${unitNum}` : ' · Subject'}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  {safeUrl && (
                    <a
                      href={safeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label="Open file"
                      className="h-9 w-9 rounded-xl bg-slate-100 dark:bg-[#111C2E] border border-transparent dark:border-[#293950] text-slate-600 dark:text-[#A7B4C7] hover:text-[#0F2747] dark:hover:text-[#73A8FF] flex items-center justify-center"
                    >
                      <ExternalLink size={15} />
                    </a>
                  )}
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => handleDelete(file)}
                    aria-label="Delete study file"
                    className="h-9 w-9 rounded-xl bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 flex items-center justify-center"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
