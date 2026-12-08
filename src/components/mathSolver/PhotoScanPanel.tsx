import { Camera, ImagePlus, Play, RotateCcw, ScanLine } from 'lucide-react';
import { useRef, useState } from 'react';
import { normalizeAndRepairMathInput } from '../../utils/universalMathReader';

interface PhotoScanPanelProps {
  onApplyAndSolve: (text: string) => void;
  onApplyToEditor: (text: string) => void;
}

async function preprocessImageForMathOcr(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      try {
        const scale = Math.min(1400 / Math.max(img.width, 1), 2.2);
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          URL.revokeObjectURL(url);
          reject(new Error('Canvas context unavailable'));
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        const imgData = ctx.getImageData(0, 0, w, h);
        const d = imgData.data;
        // High-contrast grayscale enhancement for printed equations
        for (let i = 0; i < d.length; i += 4) {
          const lum = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
          const boosted = lum < 145 ? Math.max(0, lum * 0.65) : Math.min(255, lum * 1.15);
          d[i] = boosted;
          d[i + 1] = boosted;
          d[i + 2] = boosted;
        }
        ctx.putImageData(imgData, 0, 0);
        URL.revokeObjectURL(url);
        resolve(canvas.toDataURL('image/png'));
      } catch (err) {
        URL.revokeObjectURL(url);
        reject(err);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Could not decode selected image'));
    };
    img.src = url;
  });
}

export function PhotoScanPanel({
  onApplyAndSolve,
  onApplyToEditor,
}: PhotoScanPanelProps) {
  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const galleryInputRef = useRef<HTMLInputElement | null>(null);

  const [previewUrl, setPreviewUrl] = useState<string>('');
  const [extractedText, setExtractedText] = useState<string>('');
  const [scanning, setScanning] = useState(false);
  const [progressPct, setProgressPct] = useState(0);
  const [scanMessage, setScanMessage] = useState(
    'Take a photo of a printed exam question or pick an image from your gallery. All preprocessing & OCR runs locally in your browser.'
  );

  const processPhoto = async (file: File) => {
    setScanning(true);
    setProgressPct(10);
    setScanMessage('Enhancing photo contrast for math OCR...');

    let worker: Awaited<ReturnType<typeof import('tesseract.js')['createWorker']>> | null = null;
    try {
      const enhancedDataUrl = await preprocessImageForMathOcr(file);
      setPreviewUrl(enhancedDataUrl);
      setProgressPct(30);
      setScanMessage('Running offline Tesseract.js character recognition...');

      const { createWorker } = await import('tesseract.js');
      worker = await createWorker('eng', 1, {
        logger: (m: { status?: string; progress?: number }) => {
          if (m.status === 'recognizing text' && typeof m.progress === 'number') {
            setProgressPct(Math.min(98, 35 + Math.round(m.progress * 60)));
          }
        },
      });

      const {
        data: { text },
      } = await worker.recognize(enhancedDataUrl);

      const { cleaned, repairsApplied } = normalizeAndRepairMathInput(text);
      setExtractedText(cleaned);
      setProgressPct(100);
      setScanMessage(
        cleaned
          ? `Extracted math text${repairsApplied.length ? ` (${repairsApplied.join(', ')})` : ''}. Review or edit below before solving.`
          : 'No text detected — verify lighting/crop or type the equation below using the photo preview.'
      );
    } catch {
      setScanMessage(
        'Offline OCR trained data could not initialize in this offline sandbox. Your enhanced photo is shown below so you can type or paste the expression directly.'
      );
    } finally {
      if (worker) {
        await worker.terminate().catch(() => undefined);
      }
      setScanning(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      void processPhoto(file);
    }
    e.target.value = '';
  };

  return (
    <div className="rounded-xl p-3.5 bg-[#F6F8FC] dark:bg-[#111C2E] border border-slate-200 dark:border-[#293950] space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-xs font-bold text-[#0F2747] dark:text-[#73A8FF]">
          <ScanLine size={14} />
          <span>Offline Photo-to-Solver (Tesseract.js)</span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={cameraInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            onChange={handleFileChange}
            className="hidden"
          />
          <input
            ref={galleryInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            className="hidden"
          />
          <button
            type="button"
            disabled={scanning}
            onClick={() => cameraInputRef.current?.click()}
            className="min-h-[38px] px-3 rounded-lg bg-[#0F2747] dark:bg-[#19365F] text-white dark:text-[#F1F5F9] text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            <Camera size={14} />
            <span>Capture Camera</span>
          </button>
          <button
            type="button"
            disabled={scanning}
            onClick={() => galleryInputRef.current?.click()}
            className="min-h-[38px] px-3 rounded-lg bg-white dark:bg-[#17243A] border border-slate-200 dark:border-[#293950] text-[#0F2747] dark:text-[#73A8FF] text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            <ImagePlus size={14} />
            <span>Choose Photo</span>
          </button>
        </div>
      </div>

      <p className="text-[11px] text-slate-600 dark:text-[#A7B4C7] leading-relaxed">
        {scanMessage}
      </p>

      {scanning && (
        <div className="space-y-1">
          <div className="h-2 w-full rounded-full bg-slate-200 dark:bg-[#17243A] overflow-hidden">
            <div
              className="h-full bg-[#0F2747] dark:bg-[#73A8FF] transition-all duration-200"
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <p className="text-[11px] font-mono-code tabular-nums text-slate-500 dark:text-[#A7B4C7]">
            Scanning: {progressPct}%
          </p>
        </div>
      )}

      {previewUrl && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-start">
          <div className="rounded-lg border border-slate-200 dark:border-[#293950] bg-white overflow-hidden">
            <img
              src={previewUrl}
              alt="Enhanced math question photo preview"
              className="w-full max-h-48 object-contain"
            />
          </div>

          <div className="space-y-2">
            <label
              htmlFor="ocr-extracted-textarea"
              className="text-[11px] font-bold text-slate-700 dark:text-[#F1F5F9]"
            >
              Extracted / Editable Math Text
            </label>
            <textarea
              id="ocr-extracted-textarea"
              rows={3}
              value={extractedText}
              onChange={(e) => setExtractedText(e.target.value)}
              placeholder="Extracted math expression appears here..."
              className="w-full px-3 py-2 rounded-lg bg-white dark:bg-[#17243A] border border-slate-200 dark:border-[#293950] text-xs font-mono-code text-slate-900 dark:text-[#F1F5F9] select-text"
            />
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={!extractedText.trim()}
                onClick={() => onApplyAndSolve(extractedText)}
                className="min-h-[38px] px-3 rounded-lg bg-[#0F2747] dark:bg-[#19365F] text-white text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-45 whitespace-nowrap shrink-0"
              >
                <Play size={13} fill="currentColor" />
                <span>Load &amp; Solve</span>
              </button>
              <button
                type="button"
                disabled={!extractedText.trim()}
                onClick={() => onApplyToEditor(extractedText)}
                className="min-h-[38px] px-3 rounded-lg bg-white dark:bg-[#17243A] border border-slate-200 dark:border-[#293950] text-xs font-bold text-slate-700 dark:text-[#F1F5F9] disabled:opacity-45 whitespace-nowrap shrink-0"
              >
                Copy to Editor
              </button>
              <button
                type="button"
                onClick={() => {
                  setPreviewUrl('');
                  setExtractedText('');
                  setProgressPct(0);
                }}
                className="min-h-[38px] px-2.5 rounded-lg text-xs font-bold text-slate-500 hover:text-slate-800 dark:text-[#A7B4C7] inline-flex items-center gap-1 whitespace-nowrap shrink-0"
              >
                <RotateCcw size={12} />
                <span>Reset</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
