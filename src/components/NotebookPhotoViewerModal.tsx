import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type { TopicNotebookPhoto } from '../utils/topicPhotoStorage';

interface NotebookPhotoViewerModalProps {
  open: boolean;
  photos: TopicNotebookPhoto[];
  initialIndex: number;
  topicTitle: string;
  isCompleted: boolean;
  completing: boolean;
  onClose: () => void;
  onMarkCompleted: () => void;
}

const MIN_ZOOM = 1;
const MAX_ZOOM = 4;

function useBlobUrl(blob: Blob | null): string | null {
  const [url, setUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!blob) {
      setUrl(null);
      return;
    }
    const objectUrl = URL.createObjectURL(blob);
    setUrl(objectUrl);
    return () => {
      URL.revokeObjectURL(objectUrl);
    };
  }, [blob]);

  return url;
}

function getTouchDistance(touches: React.TouchList): number {
  if (touches.length < 2) return 0;
  const dx = touches[0].clientX - touches[1].clientX;
  const dy = touches[0].clientY - touches[1].clientY;
  return Math.hypot(dx, dy);
}

export function NotebookPhotoViewerModal({
  open,
  photos,
  initialIndex,
  topicTitle,
  isCompleted,
  completing,
  onClose,
  onMarkCompleted,
}: NotebookPhotoViewerModalProps) {
  const [currentIndex, setCurrentIndex] = useState(initialIndex);
  const [scale, setScale] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });

  const stageRef = useRef<HTMLDivElement | null>(null);
  const pinchStartDistanceRef = useRef<number | null>(null);
  const pinchStartScaleRef = useRef<number>(1);
  const panStartRef = useRef<{ x: number; y: number; ox: number; oy: number } | null>(null);
  const swipeStartRef = useRef<{ x: number; y: number; time: number } | null>(null);
  const lastTapTimeRef = useRef<number>(0);

  useEffect(() => {
    if (open) {
      const clamped = Math.max(0, Math.min(initialIndex, Math.max(0, photos.length - 1)));
      setCurrentIndex(clamped);
      setScale(1);
      setOffset({ x: 0, y: 0 });
    }
  }, [open, initialIndex, photos.length]);

  const resetZoom = useCallback(() => {
    setScale(1);
    setOffset({ x: 0, y: 0 });
  }, []);

  const goPrev = useCallback(() => {
    setCurrentIndex((prev) => {
      if (prev <= 0) return prev;
      return prev - 1;
    });
    resetZoom();
  }, [resetZoom]);

  const goNext = useCallback(() => {
    setCurrentIndex((prev) => {
      if (prev >= photos.length - 1) return prev;
      return prev + 1;
    });
    resetZoom();
  }, [photos.length, resetZoom]);

  const clampOffset = useCallback(
    (nextX: number, nextY: number, targetScale: number) => {
      if (targetScale <= 1.01) return { x: 0, y: 0 };
      const stage = stageRef.current;
      const maxX = stage ? ((targetScale - 1) * stage.clientWidth) / 2 + 40 : 400;
      const maxY = stage ? ((targetScale - 1) * stage.clientHeight) / 2 + 40 : 400;
      return {
        x: Math.max(-maxX, Math.min(maxX, nextX)),
        y: Math.max(-maxY, Math.min(maxY, nextY)),
      };
    },
    []
  );

  const adjustZoom = useCallback(
    (delta: number) => {
      setScale((prev) => {
        const next = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, Number((prev + delta).toFixed(2))));
        if (next <= 1.01) {
          setOffset({ x: 0, y: 0 });
          return 1;
        }
        setOffset((curOffset) => clampOffset(curOffset.x, curOffset.y, next));
        return next;
      });
    },
    [clampOffset]
  );

  // Lock body scroll & wire keyboard navigation when open
  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowLeft') {
        goPrev();
      } else if (e.key === 'ArrowRight') {
        goNext();
      } else if (e.key === '+' || e.key === '=') {
        adjustZoom(0.5);
      } else if (e.key === '-') {
        adjustZoom(-0.5);
      } else if (e.key === '0') {
        resetZoom();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, onClose, goPrev, goNext, adjustZoom, resetZoom]);

  const activePhoto = photos[currentIndex] ?? null;
  const activeUrl = useBlobUrl(open && activePhoto ? activePhoto.blob : null);

  if (!open || !activePhoto) return null;

  const hasPrev = currentIndex > 0;
  const hasNext = currentIndex < photos.length - 1;

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length === 2) {
      pinchStartDistanceRef.current = getTouchDistance(e.touches);
      pinchStartScaleRef.current = scale;
      panStartRef.current = null;
      swipeStartRef.current = null;
      return;
    }

    if (e.touches.length === 1) {
      const touch = e.touches[0];
      const now = Date.now();
      if (now - lastTapTimeRef.current < 280) {
        lastTapTimeRef.current = 0;
        if (scale > 1.05) {
          resetZoom();
        } else {
          setScale(2.2);
          setOffset({ x: 0, y: 0 });
        }
        return;
      }
      lastTapTimeRef.current = now;

      if (scale > 1.02) {
        panStartRef.current = {
          x: touch.clientX,
          y: touch.clientY,
          ox: offset.x,
          oy: offset.y,
        };
        swipeStartRef.current = null;
      } else {
        swipeStartRef.current = {
          x: touch.clientX,
          y: touch.clientY,
          time: now,
        };
        panStartRef.current = null;
      }
    }
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length === 2 && pinchStartDistanceRef.current) {
      const currentDist = getTouchDistance(e.touches);
      const ratio = currentDist / pinchStartDistanceRef.current;
      const nextScale = Math.max(
        MIN_ZOOM,
        Math.min(MAX_ZOOM, Number((pinchStartScaleRef.current * ratio).toFixed(2)))
      );
      setScale(nextScale);
      if (nextScale <= 1.02) {
        setOffset({ x: 0, y: 0 });
      }
      return;
    }

    if (e.touches.length === 1 && panStartRef.current && scale > 1.02) {
      const touch = e.touches[0];
      const dx = touch.clientX - panStartRef.current.x;
      const dy = touch.clientY - panStartRef.current.y;
      setOffset(clampOffset(panStartRef.current.ox + dx, panStartRef.current.oy + dy, scale));
    }
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length < 2) {
      pinchStartDistanceRef.current = null;
    }
    panStartRef.current = null;

    if (swipeStartRef.current && e.changedTouches.length === 1 && scale <= 1.02) {
      const touch = e.changedTouches[0];
      const dx = touch.clientX - swipeStartRef.current.x;
      const dy = touch.clientY - swipeStartRef.current.y;
      const elapsed = Date.now() - swipeStartRef.current.time;

      if (elapsed < 600 && Math.abs(dx) > 52 && Math.abs(dx) > Math.abs(dy) * 1.2) {
        if (dx < 0 && hasNext) {
          goNext();
        } else if (dx > 0 && hasPrev) {
          goPrev();
        }
      }
      swipeStartRef.current = null;
    }
  };

  const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if (scale <= 1.02) return;
    e.preventDefault();
    panStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      ox: offset.x,
      oy: offset.y,
    };
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!panStartRef.current || scale <= 1.02) return;
    const dx = e.clientX - panStartRef.current.x;
    const dy = e.clientY - panStartRef.current.y;
    setOffset(clampOffset(panStartRef.current.ox + dx, panStartRef.current.oy + dy, scale));
  };

  const handleMouseUp = () => {
    panStartRef.current = null;
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Notebook photo viewer, Page ${currentIndex + 1} of ${photos.length}`}
      className="fixed inset-0 z-50 bg-slate-950 text-white flex flex-col select-none"
    >
      {/* Top Viewer Toolbar */}
      <header className="shrink-0 bg-slate-950/90 backdrop-blur-md border-b border-slate-800/80 px-3 sm:px-5 py-2.5 flex items-center justify-between gap-2">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span className="font-mono-code text-xs sm:text-sm font-bold text-white tabular-nums whitespace-nowrap">
              Page {currentIndex + 1} of {photos.length}
            </span>
            {activePhoto.caption && (
              <span className="text-xs text-slate-300 truncate">
                · {activePhoto.caption}
              </span>
            )}
          </div>
          <p className="text-[11px] text-slate-400 truncate">{topicTitle}</p>
        </div>

        {/* Explicit Zoom Controls + Close */}
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => adjustZoom(-0.5)}
            disabled={scale <= MIN_ZOOM}
            aria-label="Zoom out"
            className="min-h-[44px] min-w-[44px] rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 flex items-center justify-center text-slate-200 disabled:opacity-40 active:scale-95 transition-all"
          >
            <ZoomOut size={18} />
          </button>

          <span className="font-mono-code text-xs font-semibold text-slate-300 tabular-nums px-1.5 min-w-[46px] text-center">
            {Math.round(scale * 100)}%
          </span>

          <button
            type="button"
            onClick={() => adjustZoom(0.5)}
            disabled={scale >= MAX_ZOOM}
            aria-label="Zoom in"
            className="min-h-[44px] min-w-[44px] rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 flex items-center justify-center text-slate-200 disabled:opacity-40 active:scale-95 transition-all"
          >
            <ZoomIn size={18} />
          </button>

          {scale > 1.02 && (
            <button
              type="button"
              onClick={resetZoom}
              aria-label="Reset zoom"
              className="min-h-[44px] min-w-[44px] rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 flex items-center justify-center text-slate-200 active:scale-95 transition-all"
            >
              <RotateCcw size={16} />
            </button>
          )}

          <button
            type="button"
            onClick={onClose}
            aria-label="Close photo viewer"
            className="min-h-[44px] min-w-[44px] ml-1 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 flex items-center justify-center text-white active:scale-95 transition-all"
          >
            <X size={20} />
          </button>
        </div>
      </header>

      {/* Interactive Image Stage (Pinch-to-Zoom, Double-Tap, Pan, Swipe) */}
      <div
        ref={stageRef}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        onDoubleClick={() => {
          if (scale > 1.05) resetZoom();
          else setScale(2.2);
        }}
        className={`relative flex-1 overflow-hidden flex items-center justify-center touch-none ${
          scale > 1.02 ? 'cursor-grab active:cursor-grabbing' : 'cursor-zoom-in'
        }`}
      >
        {activeUrl && (
          <img
            src={activeUrl}
            alt={
              activePhoto.caption
                ? `Page ${currentIndex + 1}: ${activePhoto.caption}`
                : `${topicTitle} notebook page ${currentIndex + 1}`
            }
            referrerPolicy="no-referrer"
            draggable={false}
            style={{
              transform: `translate3d(${offset.x}px, ${offset.y}px, 0) scale(${scale})`,
            }}
            className="max-h-full max-w-full object-contain transition-transform duration-75 ease-out will-change-transform"
          />
        )}

        {/* Desktop Side Arrow Shortcuts */}
        {hasPrev && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              goPrev();
            }}
            aria-label="Previous page"
            className="hidden sm:flex absolute left-4 top-1/2 -translate-y-1/2 h-12 w-12 rounded-full bg-slate-900/80 hover:bg-slate-800 border border-slate-700 items-center justify-center text-white shadow-lg active:scale-95 transition-all"
          >
            <ChevronLeft size={24} />
          </button>
        )}

        {hasNext && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              goNext();
            }}
            aria-label="Next page"
            className="hidden sm:flex absolute right-4 top-1/2 -translate-y-1/2 h-12 w-12 rounded-full bg-slate-900/80 hover:bg-slate-800 border border-slate-700 items-center justify-center text-white shadow-lg active:scale-95 transition-all"
          >
            <ChevronRight size={24} />
          </button>
        )}
      </div>

      {/* Bottom Ergonomic Thumb Action Bar: Prev, Mark Topic Completed, Next */}
      <footer className="shrink-0 bg-slate-950/95 backdrop-blur-md border-t border-slate-800/80 px-3 sm:px-5 py-3">
        <div className="max-w-3xl mx-auto flex items-center justify-between gap-2.5">
          <button
            type="button"
            onClick={goPrev}
            disabled={!hasPrev}
            aria-label="Previous notebook page"
            className="min-h-[44px] px-3.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-xs sm:text-sm font-semibold text-white inline-flex items-center gap-1.5 disabled:opacity-35 active:scale-95 transition-all whitespace-nowrap shrink-0"
          >
            <ChevronLeft size={18} />
            <span className="hidden xs:inline sm:inline">Prev</span>
          </button>

          <button
            type="button"
            onClick={onMarkCompleted}
            disabled={isCompleted || completing}
            className={`flex-1 max-w-xs min-h-[44px] px-4 rounded-xl text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition-all whitespace-nowrap ${
              isCompleted
                ? 'bg-emerald-600 text-white cursor-default'
                : 'bg-[#19365F] hover:bg-[#22477B] border border-[#335688] text-white active:scale-[0.98]'
            }`}
          >
            <CheckCircle2 size={17} className="shrink-0" />
            <span>
              {completing
                ? 'Saving...'
                : isCompleted
                  ? 'Topic Completed'
                  : 'Mark Topic Completed'}
            </span>
          </button>

          <button
            type="button"
            onClick={goNext}
            disabled={!hasNext}
            aria-label="Next notebook page"
            className="min-h-[44px] px-3.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-xs sm:text-sm font-semibold text-white inline-flex items-center gap-1.5 disabled:opacity-35 active:scale-95 transition-all whitespace-nowrap shrink-0"
          >
            <span className="hidden xs:inline sm:inline">Next</span>
            <ChevronRight size={18} />
          </button>
        </div>
        <p className="text-center text-[11px] text-slate-400 mt-1.5">
          Pinch or double-tap to zoom · Swipe left or right to flip pages
        </p>
      </footer>
    </div>
  );
}
