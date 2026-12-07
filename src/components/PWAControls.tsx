import { Download, Share, Smartphone, WifiOff, X } from 'lucide-react';
import { useState } from 'react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'header' | 'row';
}

export function PWAInstallButton({
  variant = 'header',
}: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled || (!isInstallable && !isIOS)) {
    return null;
  }

  const handleClick = () => {
    if (isInstallable) {
      void install();
    } else if (isIOS) {
      setShowIOSGuide(true);
    }
  };

  return (
    <>
      {variant === 'header' ? (
        <button
          type="button"
          onClick={handleClick}
          aria-label="Install app"
          title="Install BCA Smart Learning"
          className="h-9 px-3 rounded-xl bg-[#0F2747] dark:bg-[#19365F] border border-transparent dark:border-[#335688] text-white dark:text-[#F1F5F9] text-xs font-bold inline-flex items-center gap-1.5 shadow-xs hover:bg-[#163661] dark:hover:bg-[#22477B] active:scale-95 transition-all whitespace-nowrap shrink-0"
        >
          <Download size={14} strokeWidth={2.2} />
          <span>Install</span>
        </button>
      ) : (
        <button
          type="button"
          onClick={handleClick}
          className="w-full p-4 flex items-center justify-between gap-3 text-left hover:bg-slate-50 dark:hover:bg-[#111C2E] active:scale-[0.99] transition-all"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="h-9 w-9 rounded-xl bg-blue-50 dark:bg-[#111C2E] text-[#0F2747] dark:text-[#73A8FF] flex items-center justify-center shrink-0">
              <Smartphone size={18} />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-bold text-slate-900 dark:text-[#F1F5F9]">
                {isInstallable
                  ? 'Install BCA Smart App'
                  : 'Add to iPhone Home Screen'}
              </p>
              <p className="text-xs text-slate-500 dark:text-[#A7B4C7] truncate">
                Full-screen app experience with offline access
              </p>
            </div>
          </div>
          <span className="min-h-[32px] px-3 rounded-xl bg-[#0F2747] dark:bg-[#19365F] dark:border dark:border-[#335688] text-white dark:text-[#F1F5F9] text-xs font-bold inline-flex items-center gap-1.5 shrink-0">
            <Download size={13} />
            <span>Install</span>
          </span>
        </button>
      )}

      {showIOSGuide && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="ios-install-title"
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4 bg-[#0B1220]/70 backdrop-blur-sm"
          onClick={() => setShowIOSGuide(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-3xl bg-white dark:bg-[#17243A] border border-slate-200 dark:border-[#293950] shadow-2xl p-5 space-y-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-xl bg-[#EBF1F9] dark:bg-[#19365F] text-[#0F2747] dark:text-[#73A8FF] flex items-center justify-center shrink-0">
                  <Smartphone size={20} />
                </div>
                <div>
                  <h2
                    id="ios-install-title"
                    className="font-display text-base font-bold text-slate-900 dark:text-[#F1F5F9]"
                  >
                    Install on iPhone / iPad
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-[#A7B4C7]">
                    Add BCA Smart to your home screen
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                aria-label="Close dialog"
                className="h-9 w-9 rounded-xl flex items-center justify-center text-slate-400 dark:text-[#A7B4C7] hover:bg-slate-100 dark:hover:bg-[#111C2E]"
              >
                <X size={18} />
              </button>
            </div>

            <ol className="space-y-2.5 text-xs sm:text-sm text-slate-700 dark:text-[#F1F5F9] leading-relaxed bg-[#F6F8FC] dark:bg-[#111C2E] rounded-2xl p-3.5 border border-slate-100 dark:border-[#293950]">
              <li className="flex items-start gap-2">
                <span className="font-mono-code font-bold text-[#0F2747] dark:text-[#73A8FF]">
                  1.
                </span>
                <span>
                  Tap the{' '}
                  <strong className="inline-flex items-center gap-1">
                    Share <Share size={13} className="inline" />
                  </strong>{' '}
                  button in the Safari toolbar.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <span className="font-mono-code font-bold text-[#0F2747] dark:text-[#73A8FF]">
                  2.
                </span>
                <span>
                  Scroll down and tap <strong>Add to Home Screen</strong>.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <span className="font-mono-code font-bold text-[#0F2747] dark:text-[#73A8FF]">
                  3.
                </span>
                <span>
                  Tap <strong>Add</strong> in the top right corner.
                </span>
              </li>
            </ol>

            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="w-full min-h-[44px] rounded-2xl bg-[#0F2747] dark:bg-[#19365F] dark:border dark:border-[#335688] text-white dark:text-[#F1F5F9] text-xs font-bold hover:bg-[#163661] dark:hover:bg-[#22477B]"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </>
  );
}

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-20 left-1/2 -translate-x-1/2 z-40 max-w-[calc(100vw-2rem)] px-3.5 py-2 rounded-full bg-amber-600 dark:bg-amber-700 text-white text-xs font-semibold shadow-lg flex items-center gap-2 whitespace-nowrap pointer-events-none"
    >
      <WifiOff size={14} className="shrink-0" />
      <span>Offline Mode — Cached notes available</span>
    </div>
  );
}
