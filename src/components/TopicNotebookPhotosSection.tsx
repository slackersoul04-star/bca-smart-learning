import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Camera,
  Check,
  GripVertical,
  ImagePlus,
  Pencil,
  Trash2,
  ZoomIn,
} from 'lucide-react';
import {
  addTopicPhotos,
  deleteTopicPhoto,
  formatPhotoBytes,
  getTopicPhotos,
  reorderTopicPhotos,
  type TopicNotebookPhoto,
  updateTopicPhotoCaption,
} from '../utils/topicPhotoStorage';
import { NotebookPhotoViewerModal } from './NotebookPhotoViewerModal';

interface TopicNotebookPhotosSectionProps {
  topicId: string;
  subjectCode: string;
  unitNumber: number;
  topicTitle: string;
  isCompleted: boolean;
  completing: boolean;
  onMarkCompleted: () => void;
}

interface PhotoThumbnailProps {
  blob: Blob;
  alt: string;
  onClick: () => void;
  pageNumber: number;
}

function PhotoThumbnail({ blob, alt, onClick, pageNumber }: PhotoThumbnailProps) {
  const [objectUrl, setObjectUrl] = useState<string | null>(null);

  useEffect(() => {
    const url = URL.createObjectURL(blob);
    setObjectUrl(url);
    return () => {
      URL.revokeObjectURL(url);
    };
  }, [blob]);

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={`Open Page ${pageNumber} in full-screen viewer`}
      className="group relative block w-full aspect-[3/4] bg-slate-100 dark:bg-[#111C2E] overflow-hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F2747] dark:focus-visible:ring-[#73A8FF]"
    >
      {objectUrl ? (
        <img
          src={objectUrl}
          alt={alt}
          referrerPolicy="no-referrer"
          loading="lazy"
          className="h-full w-full object-cover group-hover:scale-[1.02] transition-transform duration-200"
        />
      ) : (
        <div className="h-full w-full animate-pulse bg-slate-200 dark:bg-[#19365F]/40" />
      )}

      {/* Subtle Bottom Scrim for Page Label & Zoom Hint */}
      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/75 via-slate-950/30 to-transparent px-2.5 pt-6 pb-2 flex items-center justify-between text-white">
        <span className="font-mono-code text-xs font-bold tabular-nums">
          Page {pageNumber}
        </span>
        <span className="h-7 w-7 rounded-lg bg-slate-950/60 flex items-center justify-center opacity-90 group-hover:opacity-100">
          <ZoomIn size={14} />
        </span>
      </div>
    </button>
  );
}

export function TopicNotebookPhotosSection({
  topicId,
  subjectCode,
  unitNumber,
  topicTitle,
  isCompleted,
  completing,
  onMarkCompleted,
}: TopicNotebookPhotosSectionProps) {
  const [photos, setPhotos] = useState<TopicNotebookPhoto[]>([]);
  const [loadingPhotos, setLoadingPhotos] = useState(true);
  const [storageError, setStorageError] = useState<string | null>(null);
  const [uploadProgress, setUploadProgress] = useState<{
    done: number;
    total: number;
  } | null>(null);

  const [viewerIndex, setViewerIndex] = useState<number | null>(null);
  const [editingCaptionId, setEditingCaptionId] = useState<string | null>(null);
  const [captionDraft, setCaptionDraft] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [draggedId, setDraggedId] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const loadPhotos = useCallback(async () => {
    setLoadingPhotos(true);
    setStorageError(null);
    try {
      const loaded = await getTopicPhotos(topicId);
      setPhotos(loaded);
    } catch (err) {
      setStorageError(
        err instanceof Error ? err.message : 'Unable to load offline notebook photos.'
      );
    } finally {
      setLoadingPhotos(false);
    }
  }, [topicId]);

  useEffect(() => {
    setViewerIndex(null);
    setEditingCaptionId(null);
    setConfirmDeleteId(null);
    void loadPhotos();
  }, [loadPhotos]);

  const totalStorageBytes = useMemo(
    () => photos.reduce((sum, item) => sum + (item.sizeBytes || 0), 0),
    [photos]
  );

  const handleTriggerUpload = () => {
    fileInputRef.current?.click();
  };

  const handleFilesSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = e.target.files;
    if (!selectedFiles || selectedFiles.length === 0) return;

    const filesCopy = Array.from(selectedFiles);
    e.target.value = '';

    setStorageError(null);
    setUploadProgress({ done: 0, total: filesCopy.length });

    try {
      const result = await addTopicPhotos({
        topicId,
        subjectCode,
        unitNumber,
        files: filesCopy,
        onProgress: (done, total) => {
          setUploadProgress({ done, total });
        },
      });

      if (result.added.length > 0) {
        const refreshed = await getTopicPhotos(topicId);
        setPhotos(refreshed);
      }

      if (result.failedFiles.length > 0) {
        setStorageError(
          `Skipped ${result.failedFiles.length} unsupported or unreadable file${
            result.failedFiles.length > 1 ? 's' : ''
          }.`
        );
      }
    } catch (err) {
      setStorageError(
        err instanceof Error ? err.message : 'Failed to save selected photos offline.'
      );
    } finally {
      setUploadProgress(null);
    }
  };

  const handleMovePhoto = async (index: number, direction: -1 | 1) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= photos.length) return;

    const reordered = [...photos];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(targetIndex, 0, moved);

    setPhotos(reordered);
    try {
      const saved = await reorderTopicPhotos(
        topicId,
        reordered.map((item) => item.id)
      );
      setPhotos(saved);
    } catch (err) {
      setStorageError(
        err instanceof Error ? err.message : 'Failed to save new page order.'
      );
      void loadPhotos();
    }
  };

  const handleDropOnPhoto = async (targetId: string) => {
    if (!draggedId || draggedId === targetId) {
      setDraggedId(null);
      return;
    }

    const fromIndex = photos.findIndex((p) => p.id === draggedId);
    const toIndex = photos.findIndex((p) => p.id === targetId);
    setDraggedId(null);

    if (fromIndex === -1 || toIndex === -1) return;

    const reordered = [...photos];
    const [moved] = reordered.splice(fromIndex, 1);
    reordered.splice(toIndex, 0, moved);

    setPhotos(reordered);
    try {
      const saved = await reorderTopicPhotos(
        topicId,
        reordered.map((item) => item.id)
      );
      setPhotos(saved);
    } catch (err) {
      setStorageError(
        err instanceof Error ? err.message : 'Failed to save reordered pages.'
      );
      void loadPhotos();
    }
  };

  const handleStartEditCaption = (photo: TopicNotebookPhoto) => {
    setEditingCaptionId(photo.id);
    setCaptionDraft(photo.caption || '');
    setConfirmDeleteId(null);
  };

  const handleSaveCaption = async (photoId: string) => {
    const cleaned = captionDraft.trim();
    setEditingCaptionId(null);

    setPhotos((prev) =>
      prev.map((item) => (item.id === photoId ? { ...item, caption: cleaned } : item))
    );

    try {
      await updateTopicPhotoCaption(photoId, cleaned);
    } catch (err) {
      setStorageError(
        err instanceof Error ? err.message : 'Failed to save caption.'
      );
      void loadPhotos();
    }
  };

  const handleDeletePhoto = async (photoId: string) => {
    setConfirmDeleteId(null);
    const remaining = photos.filter((item) => item.id !== photoId);
    setPhotos(remaining);

    try {
      await deleteTopicPhoto(photoId);
      if (remaining.length > 0) {
        const reordered = await reorderTopicPhotos(
          topicId,
          remaining.map((item) => item.id)
        );
        setPhotos(reordered);
      }
    } catch (err) {
      setStorageError(
        err instanceof Error ? err.message : 'Failed to remove photo.'
      );
      void loadPhotos();
    }
  };

  const isUploading = uploadProgress !== null;
  const progressPercent = uploadProgress
    ? Math.round((uploadProgress.done / Math.max(1, uploadProgress.total)) * 100)
    : 0;

  return (
    <section
      aria-label="My Notebook Photos"
      className="rounded-3xl p-4 sm:p-5 bg-white dark:bg-[#17243A] border border-slate-100 dark:border-[#293950] shadow-sm space-y-4"
    >
      {/* Hidden Multi-Photo Gallery Picker */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        multiple
        onChange={handleFilesSelected}
        className="hidden"
        aria-label="Select notebook photos from gallery"
      />

      {/* Section Header + Primary Gallery Upload Action */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-3 border-b border-slate-100 dark:border-[#293950]">
        <div className="space-y-0.5 min-w-0">
          <h3 className="font-display text-base sm:text-lg font-bold text-slate-900 dark:text-[#F1F5F9]">
            My Notebook Photos
          </h3>
          <p className="text-xs text-slate-500 dark:text-[#A7B4C7] tabular-nums">
            {photos.length === 0
              ? 'Offline gallery storage ready · Compressed locally for sharp equations & code'
              : `${photos.length} ${photos.length === 1 ? 'page' : 'pages'} · ${formatPhotoBytes(
                  totalStorageBytes
                )} saved offline`}
          </p>
        </div>

        <button
          type="button"
          onClick={handleTriggerUpload}
          disabled={isUploading}
          className="min-h-[44px] px-4 py-2.5 rounded-2xl bg-[#0F2747] dark:bg-[#19365F] dark:border dark:border-[#335688] text-white dark:text-[#F1F5F9] hover:bg-[#163661] dark:hover:bg-[#22477B] text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 shadow-sm active:scale-[0.98] transition-all disabled:opacity-60 whitespace-nowrap shrink-0"
        >
          <ImagePlus size={17} className="shrink-0" />
          <span>
            {isUploading ? 'Saving Photos...' : 'Upload Photos from Gallery'}
          </span>
        </button>
      </div>

      {/* Compression & Save Progress Indicator */}
      {uploadProgress && (
        <div className="rounded-2xl p-3.5 bg-[#F6F8FC] dark:bg-[#111C2E] border border-slate-200/80 dark:border-[#293950] space-y-2">
          <div className="flex items-center justify-between gap-2 text-xs font-semibold text-[#0F2747] dark:text-[#73A8FF]">
            <span>Optimizing &amp; saving to offline storage...</span>
            <span className="font-mono-code tabular-nums">
              {uploadProgress.done}/{uploadProgress.total} ({progressPercent}%)
            </span>
          </div>
          <div className="h-2 w-full rounded-full bg-slate-200 dark:bg-[#1E2F4A] overflow-hidden">
            <div
              className="h-full bg-[#0F2747] dark:bg-[#73A8FF] transition-all duration-150"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>
      )}

      {/* Storage / File Warning Notice */}
      {storageError && (
        <div
          role="alert"
          className="rounded-2xl px-3.5 py-2.5 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-xs font-medium text-rose-700 dark:text-rose-200 flex items-center justify-between gap-2"
        >
          <span>{storageError}</span>
          <button
            type="button"
            onClick={() => setStorageError(null)}
            className="font-bold underline underline-offset-2 shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Loading State */}
      {loadingPhotos ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="aspect-[3/4] rounded-2xl bg-slate-100 dark:bg-[#111C2E] animate-pulse"
            />
          ))}
        </div>
      ) : photos.length === 0 ? (
        /* Clean Empty State */
        <div className="rounded-2xl border border-dashed border-slate-300 dark:border-[#335688] bg-[#F6F8FC]/70 dark:bg-[#111C2E]/70 px-5 py-8 text-center space-y-3">
          <div className="mx-auto h-12 w-12 rounded-2xl bg-white dark:bg-[#17243A] border border-slate-200/80 dark:border-[#293950] flex items-center justify-center text-[#0F2747] dark:text-[#73A8FF] shadow-xs">
            <Camera size={22} />
          </div>
          <div className="space-y-1 max-w-sm mx-auto">
            <p className="text-sm font-bold text-slate-900 dark:text-[#F1F5F9]">
              No notebook photos added yet
            </p>
            <p className="text-xs text-slate-500 dark:text-[#A7B4C7] leading-relaxed">
              Select multiple notebook, class board, or solved copy photos from your phone
              gallery. Everything is compressed and stored offline in your browser.
            </p>
          </div>
          <button
            type="button"
            onClick={handleTriggerUpload}
            className="min-h-[44px] px-4 py-2.5 rounded-2xl bg-white dark:bg-[#17243A] border border-slate-200 dark:border-[#293950] text-xs font-semibold text-[#0F2747] dark:text-[#73A8FF] hover:bg-slate-50 dark:hover:bg-[#19365F] inline-flex items-center gap-2 shadow-xs active:scale-95 transition-all"
          >
            <ImagePlus size={16} />
            <span>Choose Photos from Gallery</span>
          </button>
        </div>
      ) : (
        /* Thumbnail Grid */
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {photos.map((photo, index) => {
            const isEditing = editingCaptionId === photo.id;
            const isConfirmingDelete = confirmDeleteId === photo.id;

            return (
              <article
                key={photo.id}
                draggable
                onDragStart={() => setDraggedId(photo.id)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => void handleDropOnPhoto(photo.id)}
                onDragEnd={() => setDraggedId(null)}
                className={`rounded-2xl overflow-hidden border bg-[#F6F8FC] dark:bg-[#111C2E] transition-all flex flex-col ${
                  draggedId === photo.id
                    ? 'opacity-60 border-[#0F2747] dark:border-[#73A8FF]'
                    : 'border-slate-200/80 dark:border-[#293950]'
                }`}
              >
                <PhotoThumbnail
                  blob={photo.blob}
                  pageNumber={index + 1}
                  alt={
                    photo.caption
                      ? `Page ${index + 1}: ${photo.caption}`
                      : `${topicTitle} notebook page ${index + 1}`
                  }
                  onClick={() => setViewerIndex(index)}
                />

                {/* Caption & Page Controls */}
                <div className="p-2.5 space-y-2 flex-1 flex flex-col justify-between">
                  {isEditing ? (
                    <div className="flex items-center gap-1">
                      <input
                        type="text"
                        value={captionDraft}
                        onChange={(e) => setCaptionDraft(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            void handleSaveCaption(photo.id);
                          } else if (e.key === 'Escape') {
                            setEditingCaptionId(null);
                          }
                        }}
                        maxLength={80}
                        placeholder="Short caption..."
                        autoFocus
                        aria-label={`Caption for Page ${index + 1}`}
                        className="flex-1 min-w-0 h-8 px-2 rounded-lg bg-white dark:bg-[#17243A] border border-slate-300 dark:border-[#335688] text-xs text-slate-900 dark:text-[#F1F5F9] focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => void handleSaveCaption(photo.id)}
                        aria-label="Save caption"
                        className="h-8 w-8 rounded-lg bg-[#0F2747] dark:bg-[#19365F] text-white flex items-center justify-center shrink-0"
                      >
                        <Check size={14} />
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleStartEditCaption(photo)}
                      className="w-full text-left flex items-start gap-1.5 text-xs text-slate-600 dark:text-[#A7B4C7] hover:text-slate-900 dark:hover:text-[#F1F5F9] min-h-[28px]"
                    >
                      <Pencil size={12} className="mt-0.5 shrink-0 opacity-70" />
                      <span className="line-clamp-2 break-words">
                        {photo.caption ? photo.caption : 'Add caption...'}
                      </span>
                    </button>
                  )}

                  {/* Reorder + Delete Row */}
                  {isConfirmingDelete ? (
                    <div className="flex items-center justify-between gap-1 pt-1 border-t border-slate-200/70 dark:border-[#293950]">
                      <button
                        type="button"
                        onClick={() => void handleDeletePhoto(photo.id)}
                        className="flex-1 min-h-[36px] px-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-bold whitespace-nowrap"
                      >
                        Delete
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="flex-1 min-h-[36px] px-2 rounded-xl bg-white dark:bg-[#17243A] border border-slate-200 dark:border-[#293950] text-slate-700 dark:text-[#F1F5F9] text-[11px] font-semibold whitespace-nowrap"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between gap-1 pt-1 border-t border-slate-200/70 dark:border-[#293950]">
                      <div className="flex items-center gap-0.5">
                        <span
                          aria-hidden="true"
                          title="Drag to reorder"
                          className="hidden sm:inline-flex h-8 w-6 items-center justify-center text-slate-400 dark:text-[#A7B4C7] cursor-grab"
                        >
                          <GripVertical size={13} />
                        </span>
                        <button
                          type="button"
                          onClick={() => void handleMovePhoto(index, -1)}
                          disabled={index === 0}
                          aria-label={`Move Page ${index + 1} earlier`}
                          title="Move earlier"
                          className="h-9 w-9 rounded-xl bg-white dark:bg-[#17243A] border border-slate-200/80 dark:border-[#293950] flex items-center justify-center text-slate-700 dark:text-[#F1F5F9] hover:bg-slate-50 dark:hover:bg-[#19365F] disabled:opacity-35 active:scale-95 transition-all"
                        >
                          <ArrowUp size={14} />
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleMovePhoto(index, 1)}
                          disabled={index === photos.length - 1}
                          aria-label={`Move Page ${index + 1} later`}
                          title="Move later"
                          className="h-9 w-9 rounded-xl bg-white dark:bg-[#17243A] border border-slate-200/80 dark:border-[#293950] flex items-center justify-center text-slate-700 dark:text-[#F1F5F9] hover:bg-slate-50 dark:hover:bg-[#19365F] disabled:opacity-35 active:scale-95 transition-all"
                        >
                          <ArrowDown size={14} />
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(photo.id)}
                        aria-label={`Delete Page ${index + 1}`}
                        title="Delete photo"
                        className="h-9 w-9 rounded-xl bg-white dark:bg-[#17243A] border border-slate-200/80 dark:border-[#293950] flex items-center justify-center text-slate-500 dark:text-[#A7B4C7] hover:text-rose-600 dark:hover:text-rose-400 hover:border-rose-200 dark:hover:border-rose-800 active:scale-95 transition-all"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Full-Screen Lightbox Viewer */}
      <NotebookPhotoViewerModal
        open={viewerIndex !== null}
        photos={photos}
        initialIndex={viewerIndex ?? 0}
        topicTitle={topicTitle}
        isCompleted={isCompleted}
        completing={completing}
        onClose={() => setViewerIndex(null)}
        onMarkCompleted={onMarkCompleted}
      />
    </section>
  );
}
