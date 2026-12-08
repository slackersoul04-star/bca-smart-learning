import { Eraser, PenTool, RotateCcw, ScanText } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { normalizeAndRepairMathInput } from '../../utils/universalMathReader';

interface DrawMathCanvasProps {
  onInsertToken: (token: string, cursorBack?: number) => void;
  onRecognizedText: (text: string) => void;
}

const SCRATCHPAD_CHIPS: Array<{ label: string; token: string; back?: number }> = [
  { label: 'x²', token: '^2' },
  { label: '√()', token: 'sqrt()', back: 1 },
  { label: '∫', token: 'int(, x)', back: 4 },
  { label: 'd/dx', token: 'diff(, x)', back: 4 },
  { label: '=', token: ' = ' },
  { label: '[[ ]]', token: '[[, ], [, ]]', back: 9 },
  { label: '∀', token: '∀ ' },
  { label: '∃', token: '∃ ' },
  { label: '→', token: ' -> ' },
  { label: '≤', token: ' <= ' },
  { label: '≥', token: ' >= ' },
];

export function DrawMathCanvas({
  onInsertToken,
  onRecognizedText,
}: DrawMathCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const strokesRef = useRef<ImageData[]>([]);
  const isDrawingRef = useRef(false);
  const lastPtRef = useRef<{ x: number; y: number } | null>(null);

  const [penWidth, setPenWidth] = useState<3 | 5>(4 - 1 === 3 ? 3 : 3);
  const [hasStrokes, setHasStrokes] = useState(false);
  const [ocrRunning, setOcrRunning] = useState(false);
  const [ocrStatus, setOcrStatus] = useState('');

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    // Faint notebook rule guides on scratchpad
    ctx.strokeStyle = 'rgba(59, 130, 246, 0.14)';
    ctx.lineWidth = 1;
    for (let y = 36; y < canvas.height; y += 36) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(canvas.width, y);
      ctx.stroke();
    }
  }, []);

  const getCanvasPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    canvas.setPointerCapture(e.pointerId);
    strokesRef.current.push(ctx.getImageData(0, 0, canvas.width, canvas.height));
    if (strokesRef.current.length > 20) strokesRef.current.shift();

    const pt = getCanvasPoint(e);
    isDrawingRef.current = true;
    lastPtRef.current = pt;
    setHasStrokes(true);
    setOcrStatus('');

    ctx.fillStyle = '#1E3A8A';
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, penWidth / 2, 0, Math.PI * 2);
    ctx.fill();
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx || !lastPtRef.current) return;
    const pt = getCanvasPoint(e);

    ctx.strokeStyle = '#1E3A8A';
    ctx.lineWidth = penWidth;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(lastPtRef.current.x, lastPtRef.current.y);
    ctx.lineTo(pt.x, pt.y);
    ctx.stroke();
    lastPtRef.current = pt;
  };

  const handlePointerUp = () => {
    isDrawingRef.current = false;
    lastPtRef.current = null;
  };

  const handleUndo = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    const prev = strokesRef.current.pop();
    if (!canvas || !ctx || !prev) return;
    ctx.putImageData(prev, 0, 0);
    setHasStrokes(strokesRef.current.length > 0);
  };

  const handleClear = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    strokesRef.current = [];
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = 'rgba(59, 130, 246, 0.14)';
    ctx.lineWidth = 1;
    for (let y = 36; y < canvas.height; y += 36) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(canvas.width, y);
      ctx.stroke();
    }
    setHasStrokes(false);
    setOcrStatus('');
  };

  const handleRecognizeSketch = async () => {
    const canvas = canvasRef.current;
    if (!canvas || !hasStrokes) return;
    setOcrRunning(true);
    setOcrStatus('Reading drawn equation offline...');
    let worker: Awaited<ReturnType<typeof import('tesseract.js')['createWorker']>> | null = null;
    try {
      const { createWorker } = await import('tesseract.js');
      worker = await createWorker('eng');
      const dataUrl = canvas.toDataURL('image/png');
      const {
        data: { text },
      } = await worker.recognize(dataUrl);
      const { cleaned } = normalizeAndRepairMathInput(text);
      if (cleaned) {
        onRecognizedText(cleaned);
        setOcrStatus(`Inserted: ${cleaned}`);
      } else {
        setOcrStatus('Could not read text clearly — write larger characters or use the quick math keys below.');
      }
    } catch {
      setOcrStatus(
        'Offline OCR engine data is unavailable in this sandbox. Use the quick math keys below while sketching.'
      );
    } finally {
      if (worker) {
        await worker.terminate().catch(() => undefined);
      }
      setOcrRunning(false);
    }
  };

  return (
    <div className="rounded-xl p-3 bg-[#F6F8FC] dark:bg-[#111C2E] border border-slate-200 dark:border-[#293950] space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-xs font-bold text-[#0F2747] dark:text-[#73A8FF]">
          <PenTool size={14} />
          <span>Finger-Draw Math Scratchpad</span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setPenWidth((w) => (w === 3 ? 5 : 3))}
            className="min-h-[34px] px-2.5 rounded-lg bg-white dark:bg-[#17243A] border border-slate-200 dark:border-[#293950] text-[11px] font-bold text-slate-700 dark:text-[#F1F5F9] whitespace-nowrap shrink-0"
          >
            Pen: {penWidth === 3 ? 'Fine' : 'Bold'}
          </button>
          <button
            type="button"
            onClick={handleUndo}
            disabled={!hasStrokes}
            className="min-h-[34px] px-2.5 rounded-lg bg-white dark:bg-[#17243A] border border-slate-200 dark:border-[#293950] text-[11px] font-bold text-slate-700 dark:text-[#F1F5F9] disabled:opacity-45 inline-flex items-center gap-1 whitespace-nowrap shrink-0"
          >
            <RotateCcw size={12} />
            <span>Undo</span>
          </button>
          <button
            type="button"
            onClick={handleClear}
            className="min-h-[34px] px-2.5 rounded-lg bg-white dark:bg-[#17243A] border border-slate-200 dark:border-[#293950] text-[11px] font-bold text-rose-700 dark:text-rose-300 inline-flex items-center gap-1 whitespace-nowrap shrink-0"
          >
            <Eraser size={12} />
            <span>Clear</span>
          </button>
        </div>
      </div>

      <div className="rounded-lg overflow-hidden border border-blue-200/80 dark:border-[#293950] bg-white">
        <canvas
          ref={canvasRef}
          width={760}
          height={220}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          className="w-full h-[180px] sm:h-[210px] touch-none cursor-crosshair block"
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1 overflow-x-auto no-scrollbar pb-0.5">
          {SCRATCHPAD_CHIPS.map((chip) => (
            <button
              key={chip.label}
              type="button"
              onClick={() => onInsertToken(chip.token, chip.back ?? 0)}
              className="min-h-[34px] px-2.5 rounded-lg bg-white dark:bg-[#17243A] border border-slate-200/90 dark:border-[#293950] font-mono-code text-xs font-bold text-[#0F2747] dark:text-[#73A8FF] hover:bg-blue-50 dark:hover:bg-[#19365F] whitespace-nowrap shrink-0"
            >
              {chip.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={handleRecognizeSketch}
          disabled={!hasStrokes || ocrRunning}
          className="min-h-[38px] px-3 rounded-lg bg-[#0F2747] dark:bg-[#19365F] text-white dark:text-[#F1F5F9] text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-50 whitespace-nowrap shrink-0"
        >
          <ScanText size={14} />
          <span>{ocrRunning ? 'Reading...' : 'Read Drawn Math'}</span>
        </button>
      </div>

      {ocrStatus && (
        <p className="text-[11px] font-medium text-slate-600 dark:text-[#A7B4C7]">
          {ocrStatus}
        </p>
      )}
    </div>
  );
}
