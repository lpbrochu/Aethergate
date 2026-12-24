import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Crown,
  Flame,
  Hourglass,
  Layers,
  RotateCcw,
  Shield,
  ShieldOff,
  Skull,
  Sparkles,
  Swords,
  Trophy,
} from 'lucide-react';
import { getAnnihilatorTotal } from '../engine/gameLogic';
import {
  CombatAttackerState,
  DigitalBlessing,
  Keyword,
  PendingSpellPrompt,
} from '../types';
import { BlessingIcon } from './BlessingIcon';

/** Helper hook to sync React boolean state with native <dialog>.showModal() */
function useModalDialog(isOpen: boolean) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (isOpen) {
      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [isOpen]);

  return ref;
}

/* ============================================================================
   1. Spell / Trigger Resolution Modal
   ============================================================================ */
interface SpellPromptModalProps {
  prompt: PendingSpellPrompt | null;
  queueLength: number;
  canUseTemporalWard: boolean;
  onCounterWithWard: () => void;
  onResolve: () => void;
}

export function SpellPromptModal({
  prompt,
  queueLength,
  canUseTemporalWard,
  onCounterWithWard,
  onResolve,
}: SpellPromptModalProps): React.ReactElement {
  const dialogRef = useModalDialog(Boolean(prompt));

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="spell-modal-title"
      className="m-auto w-[min(34rem,92dvw)] rounded-2xl border border-amber-400/50 bg-gradient-to-b from-[#171c2b] to-[#0f131d] text-slate-100 p-0 shadow-[0_25px_70px_rgba(0,0,0,0.9)]"
      onCancel={(e) => {
        e.preventDefault();
        if (prompt) onResolve();
      }}
    >
      {prompt && (
        <div className="overflow-hidden">
          {prompt.artUrl && (
            <div className="relative h-44 w-full overflow-hidden border-b border-slate-800 bg-slate-950">
              <img
                src={prompt.artUrl}
                alt=""
                aria-hidden="true"
                decoding="async"
                className="w-full h-full object-cover object-center"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#161b29] via-[#161b29]/30 to-black/30" />
              <div className="absolute top-3 left-4 right-4 flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-violet-950/85 backdrop-blur-sm border border-violet-400/50 text-violet-200 text-xs font-bold uppercase tracking-wider">
                  <Sparkles className="w-3.5 h-3.5 text-violet-300" aria-hidden="true" />
                  {prompt.category}
                </span>
                {queueLength > 1 && (
                  <span className="text-xs font-semibold text-amber-200 bg-amber-950/85 backdrop-blur-sm border border-amber-500/40 px-2.5 py-0.5 rounded-md">
                    {queueLength} Prompts Remaining
                  </span>
                )}
              </div>
            </div>
          )}

          <div className="p-6 space-y-5">
            {!prompt.artUrl && (
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-violet-500/15 border border-violet-400/40 text-violet-200 text-xs font-bold uppercase tracking-wider">
                  <Sparkles className="w-3.5 h-3.5 text-violet-300" aria-hidden="true" />
                  {prompt.category}
                </span>
                {queueLength > 1 && (
                  <span className="text-xs font-semibold text-amber-300 bg-amber-950/60 border border-amber-500/30 px-2.5 py-0.5 rounded-md">
                    {queueLength} Prompts Remaining
                  </span>
                )}
              </div>
            )}

            <div>
              <h1 id="spell-modal-title" className="text-2xl font-extrabold text-amber-100">
                {prompt.cardName}
              </h1>
              <div className="mt-3 p-4 rounded-xl bg-slate-950/85 border border-slate-800 text-base text-slate-100 leading-relaxed font-medium whitespace-pre-line">
                {prompt.rulesText}
              </div>
            </div>

            {prompt.bossEffectSummary && (
              <div className="px-3.5 py-2.5 rounded-lg bg-amber-950/35 border border-amber-500/30 text-xs text-amber-200 flex items-center gap-2">
                <Flame className="w-4 h-4 text-amber-400 shrink-0" aria-hidden="true" />
                <span>
                  <strong>Automated Boss Effect:</strong> {prompt.bossEffectSummary}
                </span>
              </div>
            )}

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-3 pt-2">
              {canUseTemporalWard && (
                <button
                  type="button"
                  onClick={onCounterWithWard}
                  className="inline-flex items-center justify-center gap-2 px-4 py-3.5 rounded-xl bg-sky-950/80 hover:bg-sky-900 border border-sky-400/50 text-sky-100 font-bold text-sm transition-colors cursor-pointer"
                >
                  <Hourglass className="w-4 h-4 text-sky-300" aria-hidden="true" />
                  Counter (Temporal Ward)
                </button>
              )}

              <button
                type="button"
                autoFocus
                onClick={onResolve}
                className="inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-xl bg-gradient-to-r from-amber-500 to-amber-400 hover:from-amber-400 hover:to-amber-300 text-slate-950 font-extrabold text-base shadow-[0_0_24px_rgba(245,158,11,0.35)] transition-all cursor-pointer"
              >
                <CheckCircle2 className="w-5 h-5" aria-hidden="true" />
                OK, Resolved
              </button>
            </div>
          </div>
        </div>
      )}
    </dialog>
  );
}

/* ============================================================================
   2. Combat Prompt Modal
   ============================================================================ */
interface CombatPromptModalProps {
  isOpen: boolean;
  attackers: CombatAttackerState[];
  hasBulwarkBlessing: boolean;
  onToggleBlocked: (instanceId: string) => void;
  onToggleDies: (instanceId: string) => void;
  onChangeTrample: (instanceId: string, delta: number) => void;
  onBlockAll: (blocked: boolean) => void;
  onConfirmCombat: (applyDamageToPlayer: boolean, applyBossLifelink: boolean) => void;
}

export function CombatPromptModal({
  isOpen,
  attackers,
  hasBulwarkBlessing,
  onToggleBlocked,
  onToggleDies,
  onChangeTrample,
  onBlockAll,
  onConfirmCombat,
}: CombatPromptModalProps): React.ReactElement {
  const dialogRef = useModalDialog(isOpen);
  const [applyLifelink, setApplyLifelink] = useState(true);

  useEffect(() => {
    if (isOpen) {
      setApplyLifelink(true);
    }
  }, [isOpen]);

  const annihilatorCount = getAnnihilatorTotal(attackers);

  const rawUnblockedDamage = attackers.reduce((sum, atk) => {
    if (!atk.blocked) return sum + atk.effectivePower;
    if (atk.keywords.includes('Trample')) return sum + atk.trampleOverflow;
    return sum;
  }, 0);

  const bulwarkPrevention = hasBulwarkBlessing && rawUnblockedDamage > 0 ? 1 : 0;
  const finalPlayerDamage = Math.max(0, rawUnblockedDamage - bulwarkPrevention);

  const lifelinkTotal = attackers.reduce((sum, atk) => {
    if (atk.keywords.includes('Lifelink') && atk.effectivePower > 0) {
      return sum + atk.effectivePower;
    }
    return sum;
  }, 0);

  const dyingAttackersCount = attackers.filter((a) => a.blocked && a.diesInCombat).length;

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="combat-modal-title"
      className="m-auto w-[min(48rem,95dvw)] max-h-[90svh] rounded-2xl border border-rose-500/45 bg-gradient-to-b from-[#191522] via-[#121622] to-[#0d1018] text-slate-100 p-0 shadow-[0_25px_80px_rgba(0,0,0,0.92)]"
      onCancel={(e) => e.preventDefault()}
    >
      {isOpen && (
        <div className="flex flex-col max-h-[90svh]">
          {/* Header */}
          <div className="px-6 py-4 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3 bg-rose-950/25">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-rose-500/20 border border-rose-400/40 text-rose-300">
                <Swords className="w-6 h-6" aria-hidden="true" />
              </div>
              <div>
                <h1 id="combat-modal-title" className="text-xl sm:text-2xl font-extrabold text-amber-100">
                  Boss Combat Step — {attackers.length} {attackers.length === 1 ? 'Attacker' : 'Attackers'}
                </h1>
                <p className="text-xs text-slate-400">
                  Toggle which attackers you block on your playmat, and mark any blocked attackers that die.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onBlockAll(true)}
                className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 border border-slate-700 cursor-pointer"
              >
                Block All
              </button>
              <button
                type="button"
                onClick={() => onBlockAll(false)}
                className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 border border-slate-700 cursor-pointer"
              >
                Unblock All
              </button>
            </div>
          </div>

          {/* Scrollable Body */}
          <div className="p-5 overflow-y-auto space-y-4">
            {/* Annihilator Sacrifice Prompt */}
            {annihilatorCount > 0 && (
              <div className="p-4 rounded-xl bg-fuchsia-950/60 border-2 border-fuchsia-500/60 text-fuchsia-100 flex items-start gap-3 shadow-[0_0_24px_rgba(217,70,239,0.25)]">
                <AlertTriangle className="w-6 h-6 text-fuchsia-300 shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <div className="font-extrabold text-sm uppercase tracking-wider text-fuchsia-200">
                    Annihilator {annihilatorCount} Trigger — Resolve Before Blockers!
                  </div>
                  <p className="text-xs sm:text-sm text-fuchsia-100/90 mt-0.5">
                    Sacrifice <strong>{annihilatorCount}</strong> {annihilatorCount === 1 ? 'permanent' : 'permanents'} you control on your playmat before assigning blockers.
                  </p>
                </div>
              </div>
            )}

            {/* Attacker List */}
            <div className="space-y-2.5">
              {attackers.map((atk) => {
                const hasTrample = atk.keywords.includes('Trample');
                const isIndestructible = atk.keywords.includes('Indestructible');

                return (
                  <div
                    key={atk.instanceId}
                    className={`p-3.5 rounded-xl border transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                      atk.blocked
                        ? 'border-slate-700 bg-slate-900/75'
                        : 'border-rose-500/40 bg-gradient-to-r from-rose-950/35 to-slate-900/85'
                    }`}
                  >
                    {/* Attacker Info */}
                    <div className="flex items-center gap-3">
                      {atk.artUrl && (
                        <img
                          src={atk.artUrl}
                          alt=""
                          aria-hidden="true"
                          decoding="async"
                          className="w-16 h-12 rounded-lg object-cover border border-slate-700/80 shrink-0 hidden sm:block"
                        />
                      )}
                      <div
                        className={`px-3 py-1.5 rounded-lg border font-extrabold text-lg tabular-nums shrink-0 ${
                          atk.blocked
                            ? 'bg-slate-950 border-slate-700 text-slate-300'
                            : 'bg-rose-950/90 border-rose-400/50 text-rose-200'
                        }`}
                      >
                        {atk.effectivePower}/{atk.effectiveToughness}
                      </div>
                      <div>
                        <div className="font-bold text-sm sm:text-base text-slate-100">{atk.name}</div>
                        {atk.keywords.length > 0 ? (
                          <div className="flex flex-wrap gap-1.5 mt-1">
                            {atk.keywords.map((kw) => (
                              <span
                                key={kw}
                                className="text-[11px] font-semibold px-2 py-0.5 rounded bg-slate-800 text-amber-200 border border-slate-700"
                              >
                                {kw}
                              </span>
                            ))}
                          </div>
                        ) : (
                          <span className="text-xs text-slate-500">{atk.typeLine}</span>
                        )}
                      </div>
                    </div>

                    {/* Controls */}
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onToggleBlocked(atk.instanceId)}
                        aria-pressed={atk.blocked}
                        className={`px-4 py-2.5 rounded-lg font-bold text-xs sm:text-sm flex items-center gap-1.5 transition-all cursor-pointer ${
                          atk.blocked
                            ? 'bg-sky-600 hover:bg-sky-500 text-white shadow-sm'
                            : 'bg-rose-950/90 hover:bg-rose-900 border border-rose-500/50 text-rose-200'
                        }`}
                      >
                        {atk.blocked ? (
                          <>
                            <Shield className="w-4 h-4" aria-hidden="true" />
                            Blocked
                          </>
                        ) : (
                          <>
                            <ShieldOff className="w-4 h-4" aria-hidden="true" />
                            Unblocked ({atk.effectivePower} dmg)
                          </>
                        )}
                      </button>

                      {atk.blocked && (
                        <button
                          type="button"
                          onClick={() => onToggleDies(atk.instanceId)}
                          aria-pressed={atk.diesInCombat}
                          className={`px-3.5 py-2.5 rounded-lg font-bold text-xs sm:text-sm flex items-center gap-1.5 border transition-colors cursor-pointer ${
                            atk.diesInCombat
                              ? 'bg-rose-600 hover:bg-rose-500 border-rose-400 text-white'
                              : 'bg-slate-800 hover:bg-slate-700 border-slate-700 text-slate-300'
                          }`}
                        >
                          <Skull className="w-4 h-4" aria-hidden="true" />
                          {atk.diesInCombat
                            ? isIndestructible
                              ? 'Force Destroy'
                              : 'Attacker Dies'
                            : 'Survives'}
                        </button>
                      )}

                      {atk.blocked && hasTrample && (
                        <div className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-amber-950/60 border border-amber-500/40 text-xs text-amber-200">
                          <span className="font-semibold">Trample:</span>
                          <button
                            type="button"
                            onClick={() => onChangeTrample(atk.instanceId, -1)}
                            aria-label={`Decrease trample damage for ${atk.name}`}
                            className="w-6 h-6 rounded bg-slate-900 hover:bg-slate-800 font-bold text-sm cursor-pointer"
                          >
                            -
                          </button>
                          <span className="font-extrabold w-4 text-center tabular-nums">
                            {atk.trampleOverflow}
                          </span>
                          <button
                            type="button"
                            onClick={() => onChangeTrample(atk.instanceId, 1)}
                            aria-label={`Increase trample damage for ${atk.name}`}
                            className="w-6 h-6 rounded bg-slate-900 hover:bg-slate-800 font-bold text-sm cursor-pointer"
                          >
                            +
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Summary & Action Footer */}
          <div className="px-6 py-4 border-t border-slate-800 bg-[#10141f] space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm">
              <div className="space-y-0.5">
                <div className="text-slate-300">
                  Unblocked Damage to You:{' '}
                  <strong className="text-xl font-extrabold text-rose-400 tabular-nums">
                    {finalPlayerDamage}
                  </strong>
                  {bulwarkPrevention > 0 && (
                    <span className="ml-2 text-xs text-amber-300">
                      (−1 prevented by Sunforged Bulwark)
                    </span>
                  )}
                </div>
                {dyingAttackersCount > 0 && (
                  <div className="text-xs text-slate-400">
                    {dyingAttackersCount} blocked {dyingAttackersCount === 1 ? 'attacker' : 'attackers'} marked to die in combat.
                  </div>
                )}
              </div>

              {lifelinkTotal > 0 && (
                <label className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-pink-950/40 border border-pink-500/35 text-pink-200 text-xs font-semibold cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={applyLifelink}
                    onChange={(e) => setApplyLifelink(e.target.checked)}
                    className="accent-pink-500 w-4 h-4"
                  />
                  Boss Lifelink (+{lifelinkTotal} Boss HP)
                </label>
              )}
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => onConfirmCombat(false, applyLifelink)}
                className="px-4 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs sm:text-sm border border-slate-700 transition-colors cursor-pointer"
              >
                Skip Life Change & Finish Turn (Fog / Manual)
              </button>

              <button
                type="button"
                autoFocus
                onClick={() => onConfirmCombat(true, applyLifelink)}
                className="px-6 py-3.5 rounded-xl bg-gradient-to-r from-amber-500 to-amber-400 hover:from-amber-400 hover:to-amber-300 text-slate-950 font-extrabold text-sm sm:text-base shadow-[0_0_24px_rgba(245,158,11,0.35)] transition-all cursor-pointer"
              >
                {finalPlayerDamage > 0
                  ? `Apply ${finalPlayerDamage} Damage & End Boss Turn`
                  : 'Confirm Blocks (0 Damage) & End Boss Turn'}
              </button>
            </div>
          </div>
        </div>
      )}
    </dialog>
  );
}

/* ============================================================================
   3. Custom Boss HP / Custom Mill Dialog
   ============================================================================ */
interface CustomNumberModalProps {
  mode: 'boss-hp' | 'mill' | null;
  currentBossHp: number;
  currentLibraryCount: number;
  onClose: () => void;
  onApplyBossHpDelta: (delta: number) => void;
  onApplyMill: (count: number) => void;
}

export function CustomNumberModal({
  mode,
  currentBossHp,
  currentLibraryCount,
  onClose,
  onApplyBossHpDelta,
  onApplyMill,
}: CustomNumberModalProps): React.ReactElement {
  const dialogRef = useModalDialog(Boolean(mode));
  const [amount, setAmount] = useState('5');

  useEffect(() => {
    if (mode === 'boss-hp') setAmount('5');
    if (mode === 'mill') setAmount('3');
  }, [mode]);

  const parsed = Math.max(1, parseInt(amount, 10) || 0);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="custom-number-title"
      className="m-auto w-[min(26rem,92dvw)] rounded-2xl border border-amber-500/40 bg-[#131824] text-slate-100 p-0 shadow-2xl"
      onCancel={onClose}
      onClick={(e) => {
        const dialog = dialogRef.current;
        if (!dialog) return;
        const r = dialog.getBoundingClientRect();
        const clickedOutside =
          e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
        if (clickedOutside) onClose();
      }}
    >
      {mode === 'boss-hp' && (
        <div className="p-5 space-y-4">
          <div>
            <h1 id="custom-number-title" className="text-xl font-bold text-amber-100">
              Custom Boss HP Adjustment
            </h1>
            <p className="text-xs text-slate-400 mt-0.5">
              Current Boss HP: <strong className="text-slate-100">{currentBossHp}</strong>
            </p>
          </div>

          <div className="grid grid-cols-4 gap-2">
            {[-10, -7, -3, 5].map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => {
                  onApplyBossHpDelta(preset);
                  onClose();
                }}
                className={`py-2.5 rounded-lg font-extrabold text-sm border cursor-pointer ${
                  preset < 0
                    ? 'bg-rose-950/75 hover:bg-rose-900 border-rose-500/40 text-rose-200'
                    : 'bg-emerald-950/75 hover:bg-emerald-900 border-emerald-500/40 text-emerald-200'
                }`}
              >
                {preset > 0 ? `+${preset}` : preset}
              </button>
            ))}
          </div>

          <div>
            <label htmlFor="custom-hp-input" className="block text-xs font-semibold text-slate-400 mb-1.5">
              Custom Amount:
            </label>
            <input
              id="custom-hp-input"
              type="number"
              min={1}
              max={999}
              autoFocus
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg bg-slate-950 border border-slate-700 text-lg font-bold text-slate-100 focus:outline-none focus:border-amber-400"
            />
          </div>

          <div className="grid grid-cols-3 gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="py-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-300 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                onApplyBossHpDelta(parsed);
                onClose();
              }}
              className="py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-extrabold text-white cursor-pointer"
            >
              Heal +{parsed}
            </button>
            <button
              type="button"
              onClick={() => {
                onApplyBossHpDelta(-parsed);
                onClose();
              }}
              className="py-2.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-xs font-extrabold text-white cursor-pointer"
            >
              Damage -{parsed}
            </button>
          </div>
        </div>
      )}

      {mode === 'mill' && (
        <div className="p-5 space-y-4">
          <div>
            <h1 id="custom-number-title" className="text-xl font-bold text-amber-100 flex items-center gap-2">
              <Layers className="w-5 h-5 text-sky-400" aria-hidden="true" />
              Mill Boss Library
            </h1>
            <p className="text-xs text-slate-400 mt-0.5">
              Cards Remaining in Boss Library:{' '}
              <strong className="text-slate-100">{currentLibraryCount}</strong>
            </p>
          </div>

          <div className="grid grid-cols-4 gap-2">
            {[2, 3, 5, 10].map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => {
                  onApplyMill(preset);
                  onClose();
                }}
                className="py-2.5 rounded-lg bg-sky-950/75 hover:bg-sky-900 border border-sky-500/40 font-extrabold text-sm text-sky-200 cursor-pointer"
              >
                Mill {preset}
              </button>
            ))}
          </div>

          <div>
            <label htmlFor="custom-mill-input" className="block text-xs font-semibold text-slate-400 mb-1.5">
              Custom Mill Count:
            </label>
            <input
              id="custom-mill-input"
              type="number"
              min={1}
              max={99}
              autoFocus
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg bg-slate-950 border border-slate-700 text-lg font-bold text-slate-100 focus:outline-none focus:border-sky-400"
            />
          </div>

          <div className="grid grid-cols-2 gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="py-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-300 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                onApplyMill(parsed);
                onClose();
              }}
              className="py-2.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-extrabold cursor-pointer"
            >
              Mill {parsed} {parsed === 1 ? 'Card' : 'Cards'}
            </button>
          </div>
        </div>
      )}
    </dialog>
  );
}

/* ============================================================================
   4. Gauntlet Stage Victory & Digital Blessing Picker Modal
   ============================================================================ */
interface BlessingPickerModalProps {
  isOpen: boolean;
  completedStageNumber: number;
  defeatedBossName: string;
  nextBossName: string;
  choices: DigitalBlessing[];
  onSelectBlessing: (blessing: DigitalBlessing) => void;
}

export function BlessingPickerModal({
  isOpen,
  completedStageNumber,
  defeatedBossName,
  nextBossName,
  choices,
  onSelectBlessing,
}: BlessingPickerModalProps): React.ReactElement {
  const dialogRef = useModalDialog(isOpen);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="blessing-picker-title"
      className="m-auto w-[min(52rem,95dvw)] rounded-2xl border border-amber-400/60 bg-gradient-to-b from-[#1a1826] via-[#121622] to-[#0c0f17] text-slate-100 p-0 shadow-[0_30px_90px_rgba(0,0,0,0.95)]"
      onCancel={(e) => e.preventDefault()}
    >
      {isOpen && (
        <div className="p-6 sm:p-8 space-y-6">
          <div className="text-center space-y-2">
            <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-amber-500/15 border border-amber-400/40 text-amber-300 text-xs font-bold uppercase tracking-widest">
              <Crown className="w-4 h-4" aria-hidden="true" />
              Gauntlet Stage {completedStageNumber} of 3 Conquered
            </div>
            <h1 id="blessing-picker-title" className="text-2xl sm:text-3xl font-extrabold text-amber-100">
              Choose a Persistent Digital Blessing
            </h1>
            <p className="text-sm text-slate-400 max-w-xl mx-auto">
              <strong className="text-slate-200">{defeatedBossName}</strong> has fallen! Claim 1 emblem to carry with your physical deck into Stage {completedStageNumber + 1}:{' '}
              <strong className="text-amber-300">{nextBossName}</strong>.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {choices.map((blessing, idx) => (
              <button
                key={blessing.id}
                type="button"
                autoFocus={idx === 0}
                onClick={() => onSelectBlessing(blessing)}
                className="group text-left p-5 rounded-xl border border-amber-500/35 bg-slate-900/80 hover:bg-amber-950/35 hover:border-amber-400 transition-all flex flex-col justify-between gap-4 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="p-2.5 rounded-lg bg-amber-500/15 border border-amber-400/40 text-amber-300 group-hover:scale-110 transition-transform">
                      <BlessingIcon icon={blessing.icon} className="w-5 h-5" />
                    </div>
                    <span className="text-[11px] font-bold uppercase tracking-wider text-amber-300/80">
                      {blessing.category}
                    </span>
                  </div>

                  <h2 className="text-lg font-bold text-amber-100">{blessing.name}</h2>
                  <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                    {blessing.description}
                  </p>
                </div>

                <div className="pt-3 border-t border-slate-800 text-xs font-extrabold text-amber-400 group-hover:text-amber-300 flex items-center justify-between">
                  <span>Claim Blessing & Advance</span>
                  <span aria-hidden="true">→</span>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}
    </dialog>
  );
}

/* ============================================================================
   5. Outcome Modal (Victory / Defeat)
   ============================================================================ */
interface OutcomeModalProps {
  outcome: 'victory' | 'defeat' | null;
  bossName: string;
  isGauntlet: boolean;
  turnCount: number;
  playerLife: number;
  powerLevel: number;
  onPlayAgain: () => void;
  onReturnToSetup: () => void;
}

export function OutcomeModal({
  outcome,
  bossName,
  isGauntlet,
  turnCount,
  playerLife,
  powerLevel,
  onPlayAgain,
  onReturnToSetup,
}: OutcomeModalProps): React.ReactElement {
  const dialogRef = useModalDialog(Boolean(outcome));

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="outcome-modal-title"
      className="m-auto w-[min(32rem,92dvw)] rounded-2xl border border-amber-400/50 bg-gradient-to-b from-[#171c2b] to-[#0d1018] text-slate-100 p-0 shadow-[0_25px_80px_rgba(0,0,0,0.95)]"
      onCancel={(e) => e.preventDefault()}
    >
      {outcome && (
        <div className="p-7 text-center space-y-5">
          <div
            className={`w-16 h-16 mx-auto rounded-2xl border flex items-center justify-center ${
              outcome === 'victory'
                ? 'bg-amber-500/20 border-amber-400/60 text-amber-300 shadow-[0_0_30px_rgba(245,158,11,0.35)]'
                : 'bg-rose-500/20 border-rose-500/50 text-rose-400'
            }`}
          >
            {outcome === 'victory' ? (
              <Trophy className="w-8 h-8" aria-hidden="true" />
            ) : (
              <Skull className="w-8 h-8" aria-hidden="true" />
            )}
          </div>

          <div className="space-y-1.5">
            <h1 id="outcome-modal-title" className="text-3xl font-extrabold text-amber-100">
              {outcome === 'victory'
                ? isGauntlet
                  ? 'Gauntlet Triumphant!'
                  : 'Encounter Victorious!'
                : 'The Aethergate Falls'}
            </h1>
            <p className="text-sm text-slate-400">
              {outcome === 'victory'
                ? isGauntlet
                  ? 'You conquered all three PvE Bosses across the Aethergate Gauntlet!'
                  : `You vanquished ${bossName} at Power Level ${powerLevel}.`
                : `${bossName} overwhelmed your defenses on Turn ${turnCount}.`}
            </p>
          </div>

          <div className="grid grid-cols-3 gap-2.5 p-3.5 rounded-xl bg-slate-950/80 border border-slate-800 text-xs">
            <div>
              <div className="text-slate-500 uppercase font-bold text-[10px]">Power Level</div>
              <div className="text-lg font-extrabold text-amber-300 mt-0.5">{powerLevel}</div>
            </div>
            <div>
              <div className="text-slate-500 uppercase font-bold text-[10px]">Turns</div>
              <div className="text-lg font-extrabold text-slate-100 mt-0.5">{turnCount}</div>
            </div>
            <div>
              <div className="text-slate-500 uppercase font-bold text-[10px]">Your Life</div>
              <div className="text-lg font-extrabold text-emerald-300 mt-0.5">{playerLife}</div>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 pt-2">
            <button
              type="button"
              onClick={onReturnToSetup}
              className="flex-1 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-sm border border-slate-700 transition-colors cursor-pointer"
            >
              Change Encounter
            </button>
            <button
              type="button"
              autoFocus
              onClick={onPlayAgain}
              className="flex-1 inline-flex items-center justify-center gap-2 py-3 rounded-xl bg-gradient-to-r from-amber-500 to-amber-400 hover:from-amber-400 hover:to-amber-300 text-slate-950 font-extrabold text-sm shadow-[0_0_20px_rgba(245,158,11,0.3)] transition-all cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              Rematch
            </button>
          </div>
        </div>
      )}
    </dialog>
  );
}

/* ============================================================================
   6. Player Combat Modal (Choose AI Blockers, Casualties & Boss Damage)
   ============================================================================ */
export interface PotentialBlockerState {
  instanceId: string;
  name: string;
  typeLine: string;
  artUrl?: string;
  effectivePower: number;
  effectiveToughness: number;
  keywords: Keyword[];
  blocking: boolean;
  diesInCombat: boolean;
}

interface PlayerCombatModalProps {
  isOpen: boolean;
  bossName: string;
  currentBossHp: number;
  potentialBlockers: PotentialBlockerState[];
  onToggleBlocking: (instanceId: string) => void;
  onToggleBlockerDies: (instanceId: string) => void;
  onClose: () => void;
  onConfirmPlayerCombat: (bossDamage: number, applyBossLifelink: boolean) => void;
}

export function PlayerCombatModal({
  isOpen,
  bossName,
  currentBossHp,
  potentialBlockers,
  onToggleBlocking,
  onToggleBlockerDies,
  onClose,
  onConfirmPlayerCombat,
}: PlayerCombatModalProps): React.ReactElement {
  const dialogRef = useModalDialog(isOpen);
  const [bossDamage, setBossDamage] = useState<number>(0);
  const [applyLifelink, setApplyLifelink] = useState<boolean>(true);

  useEffect(() => {
    if (isOpen) {
      setBossDamage(0);
      setApplyLifelink(true);
    }
  }, [isOpen]);

  const blockersCount = potentialBlockers.filter((b) => b.blocking).length;
  const dyingBlockersCount = potentialBlockers.filter((b) => b.blocking && b.diesInCombat).length;
  const lifelinkTotal = potentialBlockers.reduce((sum, b) => {
    if (b.blocking && b.keywords.includes('Lifelink') && b.effectivePower > 0) {
      return sum + b.effectivePower;
    }
    return sum;
  }, 0);

  const projectedBossHp = Math.max(
    0,
    currentBossHp - bossDamage + (applyLifelink ? lifelinkTotal : 0)
  );

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="player-combat-title"
      className="m-auto w-[min(46rem,95dvw)] max-h-[90svh] rounded-2xl border border-amber-400/50 bg-gradient-to-b from-[#171d2c] via-[#121622] to-[#0d1018] text-slate-100 p-0 shadow-[0_25px_80px_rgba(0,0,0,0.92)]"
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
          <div className="px-6 py-4 border-b border-slate-800 bg-amber-950/20 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-amber-500/20 border border-amber-400/40 text-amber-300">
                <Swords className="w-6 h-6" aria-hidden="true" />
              </div>
              <div>
                <h1 id="player-combat-title" className="text-xl sm:text-2xl font-extrabold text-amber-100">
                  Your Combat Step — Attack {bossName}
                </h1>
                <p className="text-xs text-slate-400">
                  Choose any untapped enemy creatures that block, mark which blockers die, and enter damage dealt to the Boss.
                </p>
              </div>
            </div>
          </div>

          {/* Scrollable Body */}
          <div className="p-5 overflow-y-auto space-y-5">
            {/* Boss Damage Input Section */}
            <section className="p-4 rounded-xl bg-slate-950/80 border border-slate-800 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-xs font-extrabold uppercase tracking-wider text-amber-300">
                    Unblocked / Trample Damage to Boss
                  </div>
                  <div className="text-xs text-slate-400 mt-0.5">
                    Boss HP: <strong className="text-slate-200">{currentBossHp}</strong> →{' '}
                    <strong className={projectedBossHp === 0 ? 'text-emerald-400' : 'text-rose-300'}>
                      {projectedBossHp} HP
                    </strong>
                    {projectedBossHp === 0 && (
                      <span className="ml-1.5 text-emerald-300 font-bold">(Lethal!)</span>
                    )}
                  </div>
                </div>

                {/* Big Stepper */}
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setBossDamage((d) => Math.max(0, d - 1))}
                    aria-label="Decrease Boss damage by 1"
                    className="w-11 h-11 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 font-extrabold text-lg text-slate-200 cursor-pointer"
                  >
                    −
                  </button>
                  <input
                    type="number"
                    min={0}
                    max={999}
                    aria-label="Damage dealt to Boss"
                    value={bossDamage}
                    onChange={(e) => setBossDamage(Math.max(0, parseInt(e.target.value, 10) || 0))}
                    className="w-20 h-11 text-center rounded-xl bg-slate-900 border border-amber-500/45 text-2xl font-extrabold tabular-nums text-rose-300 focus:outline-none focus:border-amber-400"
                  />
                  <button
                    type="button"
                    onClick={() => setBossDamage((d) => d + 1)}
                    aria-label="Increase Boss damage by 1"
                    className="w-11 h-11 rounded-xl bg-rose-950/85 hover:bg-rose-900 border border-rose-500/45 font-extrabold text-lg text-rose-100 cursor-pointer"
                  >
                    +
                  </button>
                </div>
              </div>

              {/* Quick Damage Presets */}
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-semibold text-slate-500 mr-1">Quick Add:</span>
                {[1, 2, 3, 4, 5, 8, 10].map((val) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => setBossDamage((d) => d + val)}
                    className="px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-rose-950/75 border border-slate-700/80 hover:border-rose-500/45 text-xs font-bold text-slate-200 tabular-nums cursor-pointer"
                  >
                    +{val}
                  </button>
                ))}
                {bossDamage > 0 && (
                  <button
                    type="button"
                    onClick={() => setBossDamage(0)}
                    className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-400 hover:text-slate-200 cursor-pointer ml-auto"
                  >
                    Reset to 0
                  </button>
                )}
              </div>
            </section>

            {/* Untapped Enemy Blockers Section */}
            <section className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-300">
                  Untapped Enemy Creatures Eligible to Block ({potentialBlockers.length})
                </h2>
                {blockersCount > 0 && (
                  <span className="text-xs text-sky-300 font-semibold">
                    {blockersCount} blocking • {dyingBlockersCount} marked to die
                  </span>
                )}
              </div>

              {potentialBlockers.length === 0 ? (
                <div className="p-5 rounded-xl border border-dashed border-slate-800 bg-slate-900/40 text-center text-xs sm:text-sm text-slate-400">
                  No untapped enemy creatures on the battlefield — your attackers go straight through to the Boss!
                </div>
              ) : (
                <div className="space-y-2">
                  {potentialBlockers.map((blocker) => {
                    const isIndestructible = blocker.keywords.includes('Indestructible');

                    return (
                      <div
                        key={blocker.instanceId}
                        className={`p-3 rounded-xl border transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                          blocker.blocking
                            ? 'border-sky-500/50 bg-sky-950/25'
                            : 'border-slate-800 bg-slate-900/75'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          {blocker.artUrl && (
                            <img
                              src={blocker.artUrl}
                              alt=""
                              aria-hidden="true"
                              decoding="async"
                              className="w-14 h-11 rounded-lg object-cover border border-slate-700/80 shrink-0 hidden sm:block"
                            />
                          )}
                          <div className="px-2.5 py-1 rounded-lg border border-slate-700 bg-slate-950 font-extrabold text-base tabular-nums text-amber-100 shrink-0">
                            {blocker.effectivePower}/{blocker.effectiveToughness}
                          </div>
                          <div>
                            <div className="font-bold text-sm text-slate-100">{blocker.name}</div>
                            {blocker.keywords.length > 0 ? (
                              <div className="flex flex-wrap gap-1 mt-1">
                                {blocker.keywords.map((kw) => (
                                  <span
                                    key={kw}
                                    className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-slate-800 text-amber-200 border border-slate-700"
                                  >
                                    {kw}
                                  </span>
                                ))}
                              </div>
                            ) : (
                              <span className="text-xs text-slate-500">{blocker.typeLine}</span>
                            )}
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => onToggleBlocking(blocker.instanceId)}
                            aria-pressed={blocker.blocking}
                            className={`px-3.5 py-2 rounded-lg font-bold text-xs flex items-center gap-1.5 transition-colors cursor-pointer ${
                              blocker.blocking
                                ? 'bg-sky-600 hover:bg-sky-500 text-white'
                                : 'bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300'
                            }`}
                          >
                            <Shield className="w-3.5 h-3.5" aria-hidden="true" />
                            {blocker.blocking ? 'Blocking' : 'Not Blocking'}
                          </button>

                          {blocker.blocking && (
                            <button
                              type="button"
                              onClick={() => onToggleBlockerDies(blocker.instanceId)}
                              aria-pressed={blocker.diesInCombat}
                              className={`px-3.5 py-2 rounded-lg font-bold text-xs flex items-center gap-1.5 border transition-colors cursor-pointer ${
                                blocker.diesInCombat
                                  ? 'bg-rose-600 hover:bg-rose-500 border-rose-400 text-white'
                                  : 'bg-slate-800 hover:bg-slate-700 border-slate-700 text-slate-300'
                              }`}
                            >
                              <Skull className="w-3.5 h-3.5" aria-hidden="true" />
                              {blocker.diesInCombat
                                ? isIndestructible
                                  ? 'Force Destroy'
                                  : 'Blocker Dies'
                                : 'Survives'}
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </div>

          {/* Footer */}
          <div className="px-6 py-4 border-t border-slate-800 bg-[#10141f] space-y-3">
            {lifelinkTotal > 0 && (
              <label className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-pink-950/40 border border-pink-500/35 text-pink-200 text-xs font-semibold cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={applyLifelink}
                  onChange={(e) => setApplyLifelink(e.target.checked)}
                  className="accent-pink-500 w-4 h-4"
                />
                Blocking Lifelink heals Boss (+{lifelinkTotal} Boss HP)
              </label>
            )}

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs sm:text-sm border border-slate-700 transition-colors cursor-pointer"
              >
                Cancel
              </button>

              <button
                type="button"
                autoFocus
                onClick={() => onConfirmPlayerCombat(bossDamage, applyLifelink)}
                className="px-6 py-3.5 rounded-xl bg-gradient-to-r from-amber-500 to-amber-400 hover:from-amber-400 hover:to-amber-300 text-slate-950 font-extrabold text-sm sm:text-base shadow-[0_0_24px_rgba(245,158,11,0.35)] transition-all cursor-pointer"
              >
                Resolve My Combat
                {bossDamage > 0 ? ` (−${bossDamage} Boss HP)` : ''}
                {dyingBlockersCount > 0
                  ? ` • Kill ${dyingBlockersCount}`
                  : ''}
              </button>
            </div>
          </div>
        </div>
      )}
    </dialog>
  );
}
