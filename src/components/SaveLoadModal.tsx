import React, { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Crown,
  Download,
  FolderOpen,
  Save,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { getEncounterById } from '../data/encounters';
import {
  formatRelativeTime,
  isValidSnapshot,
  SavedGameSnapshot,
  SaveSlotKey,
} from '../engine/storage';

interface SaveLoadModalProps {
  isOpen: boolean;
  canSaveCurrent: boolean;
  slots: Record<SaveSlotKey, SavedGameSnapshot | null>;
  onClose: () => void;
  onSaveSlot: (slot: Exclude<SaveSlotKey, 'autosave'>, customLabel?: string) => void;
  onLoadSlot: (slot: SaveSlotKey) => void;
  onDeleteSlot: (slot: SaveSlotKey) => void;
  onImportSnapshot: (snapshot: SavedGameSnapshot) => void;
  onExportCurrent: () => SavedGameSnapshot | null;
}

const SLOT_META: { key: SaveSlotKey; title: string; subtitle: string; manual: boolean }[] = [
  {
    key: 'autosave',
    title: 'Auto-Save',
    subtitle: 'Updated automatically during your active match',
    manual: false,
  },
  { key: 'slot-1', title: 'Save Slot 1', subtitle: 'Manual bookmark slot', manual: true },
  { key: 'slot-2', title: 'Save Slot 2', subtitle: 'Manual bookmark slot', manual: true },
  { key: 'slot-3', title: 'Save Slot 3', subtitle: 'Manual bookmark slot', manual: true },
];

export function SaveLoadModal({
  isOpen,
  canSaveCurrent,
  slots,
  onClose,
  onSaveSlot,
  onLoadSlot,
  onDeleteSlot,
  onImportSnapshot,
  onExportCurrent,
}: SaveLoadModalProps): React.ReactElement {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [labelInput, setLabelInput] = useState('');
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (isOpen) {
      setFeedback(null);
      setLabelInput('');
      if (!dialog.open) dialog.showModal();
    } else if (dialog.open) {
      dialog.close();
    }
  }, [isOpen]);

  const handleSave = (slot: Exclude<SaveSlotKey, 'autosave'>) => {
    onSaveSlot(slot, labelInput.trim() || undefined);
    setLabelInput('');
    setFeedback({ kind: 'ok', text: `Saved current match to ${slot.replace('-', ' ').toUpperCase()}.` });
  };

  const handleExport = () => {
    const snap = onExportCurrent() ?? slots.autosave;
    if (!snap) {
      setFeedback({ kind: 'err', text: 'No active or saved match available to export.' });
      return;
    }
    const blob = new Blob([JSON.stringify(snap, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `aethergate-turn-${snap.turn}-${snap.activeEncounterId}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setFeedback({ kind: 'ok', text: 'Exported save file (.json).' });
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const parsed: unknown = JSON.parse(text);
      if (!isValidSnapshot(parsed)) {
        setFeedback({ kind: 'err', text: 'Invalid Aethergate save file.' });
        return;
      }
      onImportSnapshot(parsed);
      onClose();
    } catch {
      setFeedback({ kind: 'err', text: 'Could not read that JSON save file.' });
    }
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="save-load-title"
      className="m-auto w-[min(44rem,95dvw)] max-h-[90svh] rounded-2xl border border-amber-400/50 bg-gradient-to-b from-[#171c2b] via-[#111521] to-[#0c1018] text-slate-100 p-0 shadow-[0_30px_90px_rgba(0,0,0,0.95)]"
      onCancel={onClose}
      onClick={(e) => {
        const dialog = dialogRef.current;
        if (!dialog) return;
        const r = dialog.getBoundingClientRect();
        const outside =
          e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
        if (outside) onClose();
      }}
    >
      {isOpen && (
        <div className="flex flex-col max-h-[90svh]">
          {/* Header */}
          <div className="px-6 py-4 border-b border-slate-800 bg-[#131826] flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-amber-500/15 border border-amber-400/40 text-amber-300">
                <Save className="w-5 h-5" aria-hidden="true" />
              </div>
              <div>
                <h1 id="save-load-title" className="text-xl font-extrabold text-amber-100">
                  Save & Restore Matches
                </h1>
                <p className="text-xs text-slate-400">
                  Matches auto-save locally in your browser. Use manual slots or JSON export to bookmark key turns.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close Save and Restore dialog"
              className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>

          {/* Body */}
          <div className="p-5 overflow-y-auto space-y-4">
            {feedback && (
              <div
                role="status"
                className={`px-3.5 py-2.5 rounded-lg border text-xs font-semibold flex items-center gap-2 ${
                  feedback.kind === 'ok'
                    ? 'bg-emerald-950/50 border-emerald-500/40 text-emerald-200'
                    : 'bg-rose-950/50 border-rose-500/40 text-rose-200'
                }`}
              >
                <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                {feedback.text}
              </div>
            )}

            {canSaveCurrent && (
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  maxLength={48}
                  placeholder="Optional note for manual save (e.g. 'Before Board Wipe')..."
                  value={labelInput}
                  onChange={(e) => setLabelInput(e.target.value)}
                  className="flex-1 px-3.5 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs sm:text-sm text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
                />
              </div>
            )}

            {/* Slots List */}
            <div className="space-y-2.5">
              {SLOT_META.map((meta) => {
                const snap = slots[meta.key];
                const enc = snap ? getEncounterById(snap.activeEncounterId) : null;

                return (
                  <div
                    key={meta.key}
                    className={`p-4 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                      snap
                        ? 'border-slate-700/90 bg-slate-900/85'
                        : 'border-dashed border-slate-800 bg-slate-950/45'
                    }`}
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-sm text-amber-100">{meta.title}</span>
                        {snap?.label && (
                          <span className="text-xs px-2 py-0.5 rounded bg-amber-500/15 border border-amber-500/35 text-amber-200 font-semibold truncate max-w-56">
                            {snap.label}
                          </span>
                        )}
                        {snap?.gameMode === 'gauntlet' && (
                          <span className="text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-amber-950/80 border border-amber-500/40 text-amber-300 inline-flex items-center gap-1">
                            <Crown className="w-3 h-3" aria-hidden="true" />
                            Stage {snap.gauntletStageIdx + 1}/3
                          </span>
                        )}
                      </div>

                      {snap && enc ? (
                        <div className="text-xs text-slate-300 flex flex-wrap items-center gap-x-2.5 gap-y-1">
                          <strong className="text-slate-100">{enc.name}</strong>
                          <span className="text-slate-600">•</span>
                          <span>Turn {snap.turn}</span>
                          <span className="text-slate-600">•</span>
                          <span>
                            Boss <strong className="text-rose-300">{snap.bossHp} HP</strong> vs You{' '}
                            <strong className="text-emerald-300">{snap.playerLife} HP</strong>
                          </span>
                          <span className="text-slate-600">•</span>
                          <span className="text-slate-400 inline-flex items-center gap-1">
                            <Clock className="w-3 h-3" aria-hidden="true" />
                            {formatRelativeTime(snap.savedAt)}
                          </span>
                        </div>
                      ) : (
                        <p className="text-xs text-slate-500">{meta.subtitle} — Empty</p>
                      )}
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {meta.manual && canSaveCurrent && (
                        <button
                          type="button"
                          onClick={() => handleSave(meta.key as Exclude<SaveSlotKey, 'autosave'>)}
                          className="px-3.5 py-2 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/50 text-amber-200 font-bold text-xs flex items-center gap-1.5 cursor-pointer"
                        >
                          <Save className="w-3.5 h-3.5" aria-hidden="true" />
                          {snap ? 'Overwrite' : 'Save'}
                        </button>
                      )}

                      {snap && (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              onLoadSlot(meta.key);
                              onClose();
                            }}
                            className="px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-xs flex items-center gap-1.5 cursor-pointer"
                          >
                            <FolderOpen className="w-3.5 h-3.5" aria-hidden="true" />
                            Restore
                          </button>

                          <button
                            type="button"
                            onClick={() => onDeleteSlot(meta.key)}
                            aria-label={`Delete ${meta.title}`}
                            title={`Delete ${meta.title}`}
                            className="p-2 rounded-lg bg-slate-800 hover:bg-rose-950 border border-slate-700 hover:border-rose-500/40 text-slate-400 hover:text-rose-300 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Footer: Export / Import JSON */}
          <div className="px-6 py-3.5 border-t border-slate-800 bg-[#121723] flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleExport}
                className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-bold text-slate-200 flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
                Export JSON
              </button>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-bold text-slate-200 flex items-center gap-1.5 cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5 text-sky-400" aria-hidden="true" />
                Import JSON
              </button>

              <input
                ref={fileInputRef}
                type="file"
                accept="application/json,.json"
                onChange={handleImportFile}
                className="hidden"
              />
            </div>

            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs sm:text-sm cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </dialog>
  );
}
