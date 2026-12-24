import React, { useEffect, useRef } from 'react';
import {
  BookOpen,
  CheckCircle2,
  Crown,
  Flame,
  Heart,
  Layers,
  Shield,
  Sparkles,
  Swords,
  X,
} from 'lucide-react';

interface HowToPlayModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function HowToPlayModal({ isOpen, onClose }: HowToPlayModalProps): React.ReactElement {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (isOpen) {
      if (!dialog.open) dialog.showModal();
    } else if (dialog.open) {
      dialog.close();
    }
  }, [isOpen]);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="how-to-play-title"
      className="m-auto w-[min(52rem,95dvw)] max-h-[90svh] rounded-2xl border border-amber-400/50 bg-gradient-to-b from-[#171c2b] via-[#111521] to-[#0c1018] text-slate-100 p-0 shadow-[0_30px_90px_rgba(0,0,0,0.95)]"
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
                <BookOpen className="w-5 h-5" aria-hidden="true" />
              </div>
              <div>
                <h1 id="how-to-play-title" className="text-xl sm:text-2xl font-extrabold text-amber-100">
                  How to Play Aethergate
                </h1>
                <p className="text-xs text-slate-400">
                  Tabletop MTG PvE Companion • “Trust the Pilot” Rules Reference
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close How to Play guide"
              className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>

          {/* Scrollable Content */}
          <div className="p-6 overflow-y-auto space-y-6 text-sm text-slate-300 leading-relaxed">
            {/* Core Philosophy */}
            <section className="p-4 rounded-xl bg-amber-950/25 border border-amber-500/35 space-y-1.5">
              <div className="flex items-center gap-2 font-bold text-amber-200 text-sm uppercase tracking-wider">
                <Shield className="w-4 h-4 text-amber-400" aria-hidden="true" />
                Core Rule: Trust the Pilot
              </div>
              <p className="text-xs sm:text-sm text-slate-200">
                Set your laptop or tablet next to your physical playmat. You shuffle, draw, tap lands, cast spells, and resolve triggers with your <strong>real physical Magic deck</strong>. Aethergate exclusively pilots the AI opponent’s side of the board—its deck, permanents, spells, and attacks.
              </p>
            </section>

            {/* Step-by-Step Turn Flow */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <section className="p-4 rounded-xl bg-slate-900/80 border border-slate-800 space-y-2.5">
                <h2 className="text-base font-bold text-emerald-300 flex items-center gap-2">
                  <Sparkles className="w-4 h-4" aria-hidden="true" />
                  1. Your Turn (You Go First!)
                </h2>
                <ul className="space-y-2 text-xs sm:text-sm text-slate-300">
                  <li>
                    <strong className="text-slate-100">Play normally on your desk:</strong> Untap, draw, play a land, cast spells, and declare attacks.
                  </li>
                  <li>
                    <strong className="text-slate-100">Attack or damage the Boss:</strong> Tap <code className="px-1.5 py-0.5 rounded bg-rose-950 text-rose-200">Attack Boss</code> on your turn to pick which untapped AI creatures block and die while entering unblocked damage, or use <code className="px-1.5 py-0.5 rounded bg-slate-800 text-rose-200">-1</code> / <code className="px-1.5 py-0.5 rounded bg-slate-800 text-rose-200">-5</code> / <code className="px-1.5 py-0.5 rounded bg-slate-800 text-sky-200">Mill 1</code> directly.
                  </li>
                  <li>
                    <strong className="text-slate-100">Remove or interact with enemies:</strong> Click or tap <em>any</em> enemy card tile to instantly <strong>Destroy</strong>, <strong>Exile</strong>, <strong>Bounce</strong> (returns non-tokens to top of Boss library), <strong>Tap/Untap</strong>, place <strong>Stun</strong> counters (prevents untapping on Boss upkeep), or add <strong>-1/-1</strong> / <strong>+1/+1</strong> counters.
                  </li>
                  <li>
                    <strong className="text-slate-100">Board Wipes & AI Choices:</strong> Tap <code className="px-1.5 py-0.5 rounded bg-rose-950 text-rose-200">Board Wipe</code> for sweepers (spares <em>Indestructible</em>), or tap <code className="px-1.5 py-0.5 rounded bg-slate-800 text-sky-200">AI Choice</code> in the top bar whenever your card gives the opponent a decision (like <em>Lost in Space</em> top/bottom, <em>Rhystic Study</em> taxes, or <em>Fact or Fiction</em>).
                  </li>
                </ul>
              </section>

              <section className="p-4 rounded-xl bg-slate-900/80 border border-slate-800 space-y-2.5">
                <h2 className="text-base font-bold text-amber-300 flex items-center gap-2">
                  <Swords className="w-4 h-4" aria-hidden="true" />
                  2. The Automated Boss Turn
                </h2>
                <p className="text-xs text-slate-400">
                  When your turn ends, press <strong className="text-amber-200">End My Turn / Run Boss Turn</strong>. Aethergate automatically steps through:
                </p>
                <ol className="list-decimal list-inside space-y-1.5 text-xs sm:text-sm text-slate-300">
                  <li>
                    <strong className="text-slate-100">Untap & Upkeep:</strong> Untaps enemy permanents and fires upkeep relics.
                  </li>
                  <li>
                    <strong className="text-slate-100">Draw & Cast:</strong> Flips Horde waves or deploys scaled Boss spells/creatures.
                  </li>
                  <li>
                    <strong className="text-slate-100">Spell Prompts:</strong> Non-creature spells open a prompt modal describing what happens to your board or life. Resolve it on your desk, then click <strong>OK, Resolved</strong>.
                  </li>
                  <li>
                    <strong className="text-slate-100">Pre-Combat Priority:</strong> The turn pauses after the Boss plays cards so you can inspect <code className="px-1 py-0.5 rounded bg-amber-400 text-slate-950 font-bold text-[10px]">NEW</code> threats and cast instant-speed removal, bounce, or Stun effects before tapping <strong>Proceed to Boss Combat</strong>.
                  </li>
                  <li>
                    <strong className="text-slate-100">Combat Prompt:</strong> Lists every attacking creature. Toggle which ones you <strong>Blocked</strong>, mark whether blocked attackers <strong>Die in Combat</strong>, adjust Trample overflow if needed, and apply total unblocked damage to your life in one tap!
                  </li>
                </ol>
              </section>
            </div>

            {/* Power Levels & Tier Curve */}
            <section className="p-4 rounded-xl bg-slate-900/80 border border-slate-800 space-y-3">
              <h2 className="text-base font-bold text-amber-100 flex items-center gap-2">
                <Flame className="w-4 h-4 text-amber-400" aria-hidden="true" />
                Power Level (1–10) & Mana-Curve Tiers
              </h2>
              <p className="text-xs sm:text-sm text-slate-300">
                Boss decks are divided into <strong>Tier I</strong> (early 1–2 mana plays), <strong>Tier II</strong> (midgame threats & engines), and <strong>Tier III</strong> (late-game finishers). The top bar shows the Boss’s active Tier so you can plan ahead.
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                <div className="p-2.5 rounded-lg bg-emerald-950/35 border border-emerald-500/30">
                  <div className="font-bold text-emerald-300">Levels 1–2</div>
                  <div className="text-slate-400 mt-0.5">Casual / Precons. Tier II on Turn 5, Tier III on Turn 9.</div>
                </div>
                <div className="p-2.5 rounded-lg bg-amber-950/35 border border-amber-500/30">
                  <div className="font-bold text-amber-300">Levels 3–4</div>
                  <div className="text-slate-400 mt-0.5">Standard 60-card / Upgraded. Tier II Turn 4, Tier III Turn 7.</div>
                </div>
                <div className="p-2.5 rounded-lg bg-orange-950/35 border border-orange-500/30">
                  <div className="font-bold text-orange-300">Levels 5–7</div>
                  <div className="text-slate-400 mt-0.5">Focused & Tuned. Faster Tier II/III unlocks and multi-casts.</div>
                </div>
                <div className="p-2.5 rounded-lg bg-rose-950/35 border border-rose-500/30">
                  <div className="font-bold text-rose-300">Levels 8–10</div>
                  <div className="text-slate-400 mt-0.5">High Power / Mythic. Aggressive surges and double-cast pressure.</div>
                </div>
              </div>
            </section>

            {/* The 8 Encounters */}
            <section className="space-y-2.5">
              <h2 className="text-base font-bold text-amber-100 flex items-center gap-2">
                <Layers className="w-4 h-4 text-amber-400" aria-hidden="true" />
                The 8 Pre-Built Archetypes
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                <div className="p-3 rounded-lg bg-emerald-950/20 border border-emerald-500/30">
                  <div className="font-bold text-emerald-300">The Relentless Zombie Horde (Horde)</div>
                  <p className="text-slate-300 mt-1">
                    Flips hasty undead tokens until a non-token spell or Zombie Lord stops the wave. Defeat by dropping HP to 0 or clearing library & board.
                  </p>
                </div>
                <div className="p-3 rounded-lg bg-amber-950/20 border border-amber-500/30">
                  <div className="font-bold text-amber-300">The Architect’s Scheme (Archenemy)</div>
                  <p className="text-slate-300 mt-1">
                    Artificer with tax artifacts, upkeep cores, darksteel constructs, and disruptive global Schemes.
                  </p>
                </div>
                <div className="p-3 rounded-lg bg-violet-950/20 border border-violet-500/30">
                  <div className="font-bold text-violet-300">The Eldrazi Incursion (Ramp Boss)</div>
                  <p className="text-slate-300 mt-1">
                    1/1 Scions and Hedron conduits accelerate Rift Tiers into colossal Annihilator Titans.
                  </p>
                </div>
                <div className="p-3 rounded-lg bg-sky-950/25 border border-sky-500/35">
                  <div className="font-bold text-sky-300">The Stormweaver’s Gambit (1v1 Spellslinger)</div>
                  <p className="text-slate-300 mt-1">
                    Blue-red instants, sorceries, burn, bounce tempo, and Prowess creatures that grow +1/+1 per spell cast.
                  </p>
                </div>
                <div className="p-3 rounded-lg bg-lime-950/20 border border-lime-500/30">
                  <div className="font-bold text-lime-300">The Verdant Stampede (Green Stompy)</div>
                  <p className="text-slate-300 mt-1">
                    Primal beasts, upkeep-growing +1/+1 Hydras, fight spells, and trampling Overrun finishers.
                  </p>
                </div>
                <div className="p-3 rounded-lg bg-rose-950/20 border border-rose-500/30">
                  <div className="font-bold text-rose-300">The Bloodthorn Court (Vampire Aristocrats)</div>
                  <p className="text-slate-300 mt-1">
                    Lifelinking Nighthawks, Vampire Lords, sacrifice edicts, and lifedrain sorceries.
                  </p>
                </div>
                <div className="p-3 rounded-lg bg-yellow-950/20 border border-yellow-400/30">
                  <div className="font-bold text-yellow-200">The Sunspire Crusade (White Angels & Prisons)</div>
                  <p className="text-slate-300 mt-1">
                    Vigilant Knights that attack and stay untapped to block, soaring Angels, and Banishing Prison rings you destroy to free your cards.
                  </p>
                </div>
                <div className="p-3 rounded-lg bg-orange-950/20 border border-orange-500/30">
                  <div className="font-bold text-orange-300">The Cinderpeak Raiders (1v1 Goblin Aggro)</div>
                  <p className="text-slate-300 mt-1">
                    Fast, low-HP glass-cannon Goblin swarms with Haste, Krenko token bursts, Warcries, and Goblin Grenades.
                  </p>
                </div>
              </div>
            </section>

            {/* Winning, Gauntlet & Tabletop Tips */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="p-3.5 rounded-lg bg-slate-900/75 border border-slate-800 space-y-1">
                <div className="font-bold text-amber-300 flex items-center gap-1.5">
                  <Crown className="w-3.5 h-3.5" aria-hidden="true" />
                  3-Stage Gauntlet & Digital Blessings
                </div>
                <p className="text-slate-300">
                  In Gauntlet mode, conquering Stage 1 or Stage 2 lets you draft 1 of 3 persistent <strong>Digital Blessings</strong> (emblems like cheaper first spells, upkeep life gain, or starting Treasure tokens) to carry into the next fight.
                </p>
              </div>

              <div className="p-3.5 rounded-lg bg-slate-900/75 border border-slate-800 space-y-1">
                <div className="font-bold text-emerald-300 flex items-center gap-1.5">
                  <Heart className="w-3.5 h-3.5" aria-hidden="true" />
                  Blocking, Instant Speed & 0 Life
                </div>
                <p className="text-slate-300">
                  Cast instant-speed removal on your turn or tap enemies before ending your turn. Use <strong>Undo</strong> for mis-taps, and if you drop to 0 life with a <em>Platinum Angel</em> effect, you can keep playing without being forced out!
                </p>
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="px-6 py-4 border-t border-slate-800 bg-[#121723] flex items-center justify-between gap-3">
            <span className="text-xs text-slate-400">
              Tip: You can reopen this guide anytime from the top bar during a match.
            </span>
            <button
              type="button"
              autoFocus
              onClick={onClose}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-amber-400 hover:from-amber-400 hover:to-amber-300 text-slate-950 font-extrabold text-sm cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
              Got It, Ready to Duel
            </button>
          </div>
        </div>
      )}
    </dialog>
  );
}
