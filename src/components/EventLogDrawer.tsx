import React, { useCallback, useEffect, useRef } from 'react';
import { ScrollText, Trash2, X } from 'lucide-react';
import { LogEntry } from '../types';

interface EventLogDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  logs: LogEntry[];
  graveyardCount: number;
  exileCount: number;
  onClearLogs?: () => void;
}

export function EventLogDrawer({
  isOpen,
  onClose,
  logs,
  graveyardCount,
  exileCount,
  onClearLogs,
}: EventLogDrawerProps): React.ReactElement {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const sheetRef = useRef<HTMLElement>(null);
  const hasEnteredRef = useRef(false);

  const slideClose = useCallback(() => {
    const scroller = scrollerRef.current;
    if (!scroller) {
      onClose();
      return;
    }
    scroller.scrollTo({ left: 0, behavior: 'auto' });
  }, [onClose]);

  // Open / close lifecycle via native <dialog> + scroll-snap
  useEffect(() => {
    const dialog = dialogRef.current;
    const scroller = scrollerRef.current;
    const sheet = sheetRef.current;
    if (!dialog || !scroller || !sheet) return;

    if (isOpen) {
      hasEnteredRef.current = false;
      if (!dialog.open) {
        dialog.showModal();
      }
      // Start at closed stop (left: 0), wait 2 rAFs, then smoothly scroll open
      scroller.scrollTo({ left: 0, behavior: 'instant' as ScrollBehavior });
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          scroller.scrollTo({ left: sheet.offsetWidth, behavior: 'auto' });
        });
      });
    } else if (dialog.open) {
      dialog.close();
    }
  }, [isOpen]);

  // IntersectionObserver to detect swipe-closed completion & fallback scroll backdrop
  useEffect(() => {
    const dialog = dialogRef.current;
    const scroller = scrollerRef.current;
    const sheet = sheetRef.current;
    if (!dialog || !scroller || !sheet) return;

    const visibleThreshold = 1 / Math.max(window.innerWidth, 320);

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries.at(-1);
        if (!entry) return;
        if (entry.intersectionRatio > 0.15) {
          hasEnteredRef.current = true;
        }
        if (hasEnteredRef.current && entry.intersectionRatio < visibleThreshold) {
          hasEnteredRef.current = false;
          if (dialog.open) {
            dialog.close();
          }
          onClose();
        }
      },
      { root: dialog, threshold: [visibleThreshold, 0.2, 1] }
    );

    observer.observe(sheet);

    let cleanupScroll: (() => void) | undefined;
    if (typeof CSS !== 'undefined' && !CSS.supports('animation-timeline: scroll()')) {
      const handleScroll = () => {
        const width = sheet.offsetWidth || 1;
        const ratio = Math.min(1, Math.max(0, scroller.scrollLeft / width));
        dialog.style.setProperty('--drawer-backdrop', String(ratio));
      };
      scroller.addEventListener('scroll', handleScroll, { passive: true });
      cleanupScroll = () => scroller.removeEventListener('scroll', handleScroll);
    }

    return () => {
      observer.disconnect();
      cleanupScroll?.();
    };
  }, [onClose]);

  const getCategoryPill = (cat: LogEntry['category']) => {
    switch (cat) {
      case 'spell':
        return 'bg-violet-950/80 text-violet-300 border-violet-500/40';
      case 'combat':
        return 'bg-rose-950/80 text-rose-300 border-rose-500/40';
      case 'boss':
        return 'bg-amber-950/80 text-amber-300 border-amber-500/40';
      case 'player':
        return 'bg-emerald-950/80 text-emerald-300 border-emerald-500/40';
      case 'system':
        return 'bg-slate-800 text-slate-300 border-slate-700';
    }
  };

  return (
    <dialog
      ref={dialogRef}
      id="event-log-drawer"
      aria-labelledby="event-log-title"
      className="LogDrawer"
      onClick={(e) => {
        if (sheetRef.current && !sheetRef.current.contains(e.target as Node)) {
          slideClose();
        }
      }}
      onCancel={(e) => {
        if (e.cancelable) {
          e.preventDefault();
          slideClose();
        } else {
          onClose();
        }
      }}
    >
      <div ref={scrollerRef} className="LogDrawer-scroller">
        <aside
          ref={sheetRef}
          className="LogDrawer-sheet bg-[#10141e] border-l border-amber-500/30 text-slate-100 shadow-2xl"
        >
          {/* Header */}
          <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between gap-3 bg-[#131824]">
            <div className="flex items-center gap-2.5">
              <ScrollText className="w-5 h-5 text-amber-400" aria-hidden="true" />
              <div>
                <h1 id="event-log-title" className="text-lg font-bold text-amber-100">
                  Chronicle & Zones
                </h1>
                <p className="text-xs text-slate-400">
                  Boss Graveyard: <strong className="text-slate-200">{graveyardCount}</strong> • Exile:{' '}
                  <strong className="text-slate-200">{exileCount}</strong>
                </p>
              </div>
            </div>

            <button
              type="button"
              autoFocus
              onClick={slideClose}
              aria-label="Close event log"
              className="p-2 rounded-lg bg-slate-800/90 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>

          {/* Log Entries */}
          <div className="p-4 overflow-y-auto space-y-2.5">
            {logs.length === 0 ? (
              <p className="text-sm text-slate-500 text-center py-10">
                No actions recorded yet. Take Turn 1 on your playmat!
              </p>
            ) : (
              logs.map((entry) => (
                <div
                  key={entry.id}
                  className="p-3 rounded-lg bg-slate-900/80 border border-slate-800/90 text-xs space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`px-2 py-0.5 rounded border text-[10px] font-bold uppercase tracking-wider ${getCategoryPill(
                        entry.category
                      )}`}
                    >
                      Turn {entry.turn} • {entry.category}
                    </span>
                    <span className="text-[11px] text-slate-500 tabular-nums">{entry.timestamp}</span>
                  </div>
                  <p className="text-slate-200 leading-relaxed">{entry.text}</p>
                </div>
              ))
            )}
          </div>

          {/* Footer */}
          <div className="px-5 py-3 border-t border-slate-800 bg-[#131824] flex items-center justify-between text-xs text-slate-400">
            <span>Swipe right or press Esc to close</span>
            {onClearLogs && logs.length > 1 && (
              <button
                type="button"
                onClick={onClearLogs}
                className="inline-flex items-center gap-1 text-slate-400 hover:text-rose-300 transition-colors cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                Clear Log
              </button>
            )}
          </div>
        </aside>
      </div>
    </dialog>
  );
}
