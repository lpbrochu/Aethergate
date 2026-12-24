import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowDownToLine,
  ArrowUpToLine,
  Coins,
  Dices,
  Flame,
  Scale,
  Sparkles,
  X,
} from 'lucide-react';
import { BattlefieldPermanent } from '../types';

export interface AiChoiceResult {
  presetTitle: string;
  decision: string;
  reasoning: string;
  accent: 'sky' | 'amber' | 'rose' | 'emerald' | 'violet';
  affectedPermanent?: {
    instanceId: string;
    name: string;
    destination: 'top' | 'bottom';
  };
}

interface AiChoiceModalProps {
  isOpen: boolean;
  bossName: string;
  bossHp: number;
  maxBossHp: number;
  powerLevel: number;
  permanents: BattlefieldPermanent[];
  onClose: () => void;
  onLogChoice: (result: AiChoiceResult) => void;
  onMovePermanentToLibrary: (instanceId: string, position: 'top' | 'bottom') => void;
}

export function AiChoiceModal({
  isOpen,
  bossName,
  bossHp,
  maxBossHp,
  powerLevel,
  permanents,
  onClose,
  onLogChoice,
  onMovePermanentToLibrary,
}: AiChoiceModalProps): React.ReactElement {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [selectedPermId, setSelectedPermId] = useState<string>('');
  const [result, setResult] = useState<AiChoiceResult | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (isOpen) {
      setResult(null);
      setSelectedPermId('');
      if (!dialog.open) dialog.showModal();
    } else if (dialog.open) {
      dialog.close();
    }
  }, [isOpen]);

  const nonTokenPermanents = permanents.filter((p) => p.kind !== 'token-creature');
  const hpRatio = bossHp / Math.max(1, maxBossHp);

  const decideTopOrBottom = () => {
    const target = permanents.find((p) => p.instanceId === selectedPermId);

    // Smart heuristic: high-power threats (4+ power) or relics are more likely to be kept on Top (75%),
    // smaller early bodies or tokens are more likely tucked to Bottom (40% Top / 60% Bottom) to dig for gas.
    let topChance = 0.6;
    if (target) {
      const isHeavy =
        target.basePower >= 4 ||
        target.kind === 'artifact' ||
        target.kind === 'enchantment' ||
        Boolean(target.lordBonus);
      topChance = isHeavy ? 0.78 : 0.42;
    }

    const choseTop = Math.random() < topChance;
    const destination: 'top' | 'bottom' = choseTop ? 'top' : 'bottom';

    const reasoning = choseTop
      ? target
        ? `${bossName} wants to redeploy ${target.name} next turn.`
        : `${bossName} keeps the card on top to replay it immediately.`
      : target
      ? `${bossName} tucks ${target.name} to the bottom to dig for a stronger threat.`
      : `${bossName} sends the card to the bottom to dig deeper into its deck.`;

    const res: AiChoiceResult = {
      presetTitle: 'Top or Bottom of Library',
      decision: choseTop ? 'Top of Library' : 'Bottom of Library',
      reasoning,
      accent: choseTop ? 'amber' : 'sky',
      affectedPermanent: target
        ? { instanceId: target.instanceId, name: target.name, destination }
        : undefined,
    };

    if (target) {
      onMovePermanentToLibrary(target.instanceId, destination);
      setSelectedPermId('');
    }
    setResult(res);
    onLogChoice(res);
  };

  const decidePayTax = () => {
    // Higher Power Levels are slightly more disciplined about paying taxes (e.g. Rhystic Study / Smothering Tithe)
    const payChance = Math.min(0.65, 0.25 + powerLevel * 0.04);
    const pays = Math.random() < payChance;

    const res: AiChoiceResult = {
      presetTitle: 'Pay Tax / Ward?',
      decision: pays ? 'Pays the Tax' : 'Declines (You Get the Trigger!)',
      reasoning: pays
        ? `${bossName} slows down to pay your tax and deny you value.`
        : `${bossName} presses its tempo and lets your tax trigger resolve!`,
      accent: pays ? 'amber' : 'emerald',
    };
    setResult(res);
    onLogChoice(res);
  };

  const decidePunisher = () => {
    // If Boss HP is healthy (>45%), more likely to absorb damage; if low HP, gives you the cards/value instead
    const takeDamageChance = hpRatio > 0.55 ? 0.72 : hpRatio > 0.3 ? 0.45 : 0.18;
    const takesDamage = Math.random() < takeDamageChance;

    const res: AiChoiceResult = {
      presetTitle: 'Take Damage vs. Give Value',
      decision: takesDamage ? 'Takes the Damage / Pays Life' : 'Gives You the Effect / Cards',
      reasoning: takesDamage
        ? `${bossName} is healthy enough (${bossHp} HP) to absorb the damage rather than fuel your hand.`
        : `${bossName} is too low on life (${bossHp} HP) to risk taking extra damage—you get the effect!`,
      accent: takesDamage ? 'rose' : 'emerald',
    };
    setResult(res);
    onLogChoice(res);
  };

  const decidePickOneOfN = (count: 2 | 3 | 4) => {
    const labels = ['Option A', 'Option B', 'Option C', 'Option D'].slice(0, count);
    const picked = labels[Math.floor(Math.random() * count)];

    const res: AiChoiceResult = {
      presetTitle: count === 2 ? 'Binary Choice (A vs B)' : `Pick 1 of ${count}`,
      decision: `Chooses ${picked}`,
      reasoning: `${bossName} committed to ${picked} (random 1-in-${count} oracle roll).`,
      accent: 'violet',
    };
    setResult(res);
    onLogChoice(res);
  };

  const getResultStyles = (accent: AiChoiceResult['accent']) => {
    switch (accent) {
      case 'amber':
        return 'border-amber-400/60 bg-amber-950/40 text-amber-100';
      case 'sky':
        return 'border-sky-400/60 bg-sky-950/40 text-sky-100';
      case 'rose':
        return 'border-rose-400/60 bg-rose-950/40 text-rose-100';
      case 'emerald':
        return 'border-emerald-400/60 bg-emerald-950/40 text-emerald-100';
      case 'violet':
        return 'border-violet-400/60 bg-violet-950/40 text-violet-100';
    }
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="ai-choice-title"
      className="m-auto w-[min(42rem,95dvw)] max-h-[90svh] rounded-2xl border border-amber-400/50 bg-gradient-to-b from-[#171c2b] via-[#111521] to-[#0c1018] text-slate-100 p-0 shadow-[0_30px_90px_rgba(0,0,0,0.95)]"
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
                <Scale className="w-5 h-5" aria-hidden="true" />
              </div>
              <div>
                <h1 id="ai-choice-title" className="text-xl font-extrabold text-amber-100">
                  AI Choice Oracle
                </h1>
                <p className="text-xs text-slate-400">
                  Let {bossName} make a decision for cards like <em>Lost in Space</em>, <em>Rhystic Study</em>, or <em>Fact or Fiction</em>.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close AI Choice Oracle"
              className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>

          {/* Body */}
          <div className="p-5 overflow-y-auto space-y-5">
            {/* Result Banner */}
            {result && (
              <div
                role="status"
                aria-live="polite"
                className={`p-4 rounded-xl border-2 space-y-1.5 animate-card-flip ${getResultStyles(
                  result.accent
                )}`}
              >
                <div className="text-[11px] font-bold uppercase tracking-widest opacity-80 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                  {result.presetTitle} — AI Decision
                </div>
                <div className="text-xl sm:text-2xl font-extrabold">{result.decision}</div>
                <p className="text-xs sm:text-sm opacity-90">{result.reasoning}</p>
                {result.affectedPermanent && (
                  <div className="pt-1 text-xs font-semibold flex items-center gap-1.5">
                    {result.affectedPermanent.destination === 'top' ? (
                      <ArrowUpToLine className="w-3.5 h-3.5" aria-hidden="true" />
                    ) : (
                      <ArrowDownToLine className="w-3.5 h-3.5" aria-hidden="true" />
                    )}
                    Moved <strong>{result.affectedPermanent.name}</strong> to the{' '}
                    <strong>{result.affectedPermanent.destination}</strong> of the Boss’s library.
                  </div>
                )}
              </div>
            )}

            {/* 1. Top or Bottom of Library (Lost in Space / Aether Gust) */}
            <section className="p-4 rounded-xl bg-slate-900/85 border border-slate-800 space-y-3">
              <div>
                <h2 className="text-sm font-bold text-amber-200 flex items-center gap-2">
                  <ArrowUpToLine className="w-4 h-4 text-sky-400" aria-hidden="true" />
                  Top or Bottom of Library (e.g. Lost in Space, Aether Gust)
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Optionally select the targeted enemy permanent to move it automatically once the AI chooses.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row gap-2.5">
                <select
                  aria-label="Optional targeted enemy permanent"
                  value={selectedPermId}
                  onChange={(e) => setSelectedPermId(e.target.value)}
                  className="flex-1 px-3 py-2.5 rounded-lg bg-slate-950 border border-slate-700 text-xs sm:text-sm text-slate-200 focus:outline-none focus:border-amber-400"
                >
                  <option value="">No board move (just ask AI Top vs Bottom)</option>
                  {nonTokenPermanents.map((p) => (
                    <option key={p.instanceId} value={p.instanceId}>
                      {p.name} ({p.kind === 'creature' ? `${p.basePower}/${p.baseToughness}` : p.kind})
                    </option>
                  ))}
                  {permanents
                    .filter((p) => p.kind === 'token-creature')
                    .map((p) => (
                      <option key={p.instanceId} value={p.instanceId}>
                        {p.name} (Token — ceases to exist)
                      </option>
                    ))}
                </select>

                <button
                  type="button"
                  autoFocus
                  onClick={decideTopOrBottom}
                  className="px-5 py-2.5 rounded-lg bg-gradient-to-r from-sky-500 to-amber-400 hover:from-sky-400 hover:to-amber-300 text-slate-950 font-extrabold text-xs sm:text-sm shrink-0 cursor-pointer"
                >
                  Ask AI: Top or Bottom
                </button>
              </div>
            </section>

            {/* 2. Other Common MTG Opponent Choices */}
            <section className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={decidePayTax}
                className="p-4 rounded-xl bg-slate-900/85 hover:bg-slate-800/90 border border-slate-800 hover:border-amber-500/40 text-left space-y-1.5 transition-colors cursor-pointer"
              >
                <div className="font-bold text-sm text-emerald-300 flex items-center gap-2">
                  <Coins className="w-4 h-4" aria-hidden="true" />
                  Pay Tax / Ward?
                </div>
                <p className="text-xs text-slate-400">
                  For <em>Rhystic Study</em>, <em>Smothering Tithe</em>, <em>Esper Sentinel</em>, or optional mana taxes.
                </p>
              </button>

              <button
                type="button"
                onClick={decidePunisher}
                className="p-4 rounded-xl bg-slate-900/85 hover:bg-slate-800/90 border border-slate-800 hover:border-rose-500/40 text-left space-y-1.5 transition-colors cursor-pointer"
              >
                <div className="font-bold text-sm text-rose-300 flex items-center gap-2">
                  <Flame className="w-4 h-4" aria-hidden="true" />
                  Take Damage vs. Give Value
                </div>
                <p className="text-xs text-slate-400">
                  HP-aware choice for <em>Risk Factor</em>, <em>Browbeat</em>, <em>Athreos</em>, or Tribute cards.
                </p>
              </button>
            </section>

            {/* 3. Generic Pick 1 of N (Fact or Fiction, Villainous Choice, Coin Flip) */}
            <section className="p-4 rounded-xl bg-slate-900/85 border border-slate-800 space-y-2.5">
              <div className="text-xs font-bold uppercase tracking-wider text-violet-300 flex items-center gap-2">
                <Dices className="w-4 h-4" aria-hidden="true" />
                General Choice / Pile Split (Fact or Fiction, Villainous Choice)
              </div>
              <div className="grid grid-cols-3 gap-2">
                {([2, 3, 4] as const).map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => decidePickOneOfN(n)}
                    className="py-2.5 rounded-lg bg-violet-950/60 hover:bg-violet-900/80 border border-violet-500/40 text-xs sm:text-sm font-bold text-violet-100 cursor-pointer"
                  >
                    {n === 2 ? 'Option A / B' : `Pick 1 of ${n}`}
                  </button>
                ))}
              </div>
            </section>
          </div>

          {/* Footer */}
          <div className="px-6 py-3.5 border-t border-slate-800 bg-[#121723] flex justify-end">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs sm:text-sm cursor-pointer"
            >
              Done
            </button>
          </div>
        </div>
      )}
    </dialog>
  );
}
