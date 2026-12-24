import React, { useId, useRef } from 'react';
import {
  ArrowUpLeft,
  Flame,
  MinusCircle,
  PlusCircle,
  RotateCw,
  Shield,
  Skull,
  Snowflake,
  Sparkles,
} from 'lucide-react';
import { getCardArtUrl } from '../data/cardArt';
import { computeEffectiveStats } from '../engine/gameLogic';
import { BattlefieldPermanent, EncounterId, Keyword } from '../types';

interface PermanentTileProps {
  permanent: BattlefieldPermanent;
  allPermanents: BattlefieldPermanent[];
  encounterId: EncounterId;
  powerLevel: number;
  disabled?: boolean;
  onToggleTap: (id: string) => void;
  onAddCounter: (id: string, delta: number) => void;
  onAddStunCounter: (id: string, delta: number) => void;
  onDestroy: (id: string) => void;
  onExile: (id: string) => void;
  onBounce: (id: string) => void;
}

function getKeywordStyle(kw: Keyword): string {
  if (kw.startsWith('Annihilator')) {
    return 'bg-fuchsia-950/85 text-fuchsia-200 border-fuchsia-500/50 font-bold';
  }
  switch (kw) {
    case 'Haste':
      return 'bg-rose-950/75 text-rose-200 border-rose-500/40';
    case 'Flying':
      return 'bg-sky-950/75 text-sky-200 border-sky-500/40';
    case 'Trample':
      return 'bg-amber-950/75 text-amber-200 border-amber-500/40';
    case 'Deathtouch':
      return 'bg-emerald-950/75 text-emerald-200 border-emerald-500/40';
    case 'Indestructible':
      return 'bg-yellow-950/80 text-yellow-200 border-yellow-400/50 font-semibold';
    case 'Lifelink':
      return 'bg-pink-950/75 text-pink-200 border-pink-500/40';
    case 'Vigilance':
      return 'bg-indigo-950/75 text-indigo-200 border-indigo-500/40';
    case 'Menace':
      return 'bg-orange-950/75 text-orange-200 border-orange-500/40';
    case 'Prowess':
      return 'bg-cyan-950/80 text-cyan-200 border-cyan-400/50 font-semibold';
    default:
      return 'bg-fuchsia-950/85 text-fuchsia-200 border-fuchsia-500/50 font-bold';
  }
}

export function PermanentTile({
  permanent,
  allPermanents,
  encounterId,
  powerLevel,
  disabled = false,
  onToggleTap,
  onAddCounter,
  onAddStunCounter,
  onDestroy,
  onExile,
  onBounce,
}: PermanentTileProps): React.ReactElement {
  const popoverId = useId();
  const popoverRef = useRef<HTMLDivElement>(null);

  const isCreature = permanent.kind === 'creature' || permanent.kind === 'token-creature';
  const stats = computeEffectiveStats(permanent, allPermanents, powerLevel);
  const artUrl = getCardArtUrl(permanent.templateId, encounterId);
  const stunCount = permanent.stunCounters ?? 0;

  const closePopoverAndRun = (fn: () => void) => {
    try {
      popoverRef.current?.hidePopover();
    } catch {
      // Ignore if already hidden
    }
    fn();
  };

  const frameBorder =
    !isCreature
      ? 'border-amber-500/45 bg-gradient-to-b from-amber-950/30 via-[#151a26] to-[#10141e]'
      : encounterId === 'zombie-horde'
      ? 'border-emerald-500/35 bg-gradient-to-b from-emerald-950/25 via-[#131923] to-[#0f131c]'
      : encounterId === 'architect-scheme'
      ? 'border-amber-500/35 bg-gradient-to-b from-amber-950/25 via-[#151924] to-[#0f131c]'
      : encounterId === 'stormweaver-gambit'
      ? 'border-sky-500/40 bg-gradient-to-b from-sky-950/30 via-[#131926] to-[#0f131c]'
      : encounterId === 'verdant-stampede'
      ? 'border-lime-500/35 bg-gradient-to-b from-lime-950/25 via-[#131a22] to-[#0f131c]'
      : encounterId === 'bloodthorn-court'
      ? 'border-rose-500/40 bg-gradient-to-b from-rose-950/30 via-[#191422] to-[#0f131c]'
      : encounterId === 'sunspire-crusade'
      ? 'border-yellow-400/40 bg-gradient-to-b from-yellow-950/25 via-[#171924] to-[#0f131c]'
      : encounterId === 'cinderpeak-raiders'
      ? 'border-orange-500/40 bg-gradient-to-b from-orange-950/30 via-[#191620] to-[#0f131c]'
      : 'border-violet-500/35 bg-gradient-to-b from-violet-950/30 via-[#151726] to-[#0f131c]';

  const powerDelta = stats.power - permanent.basePower;
  const ptColor =
    powerDelta > 0
      ? 'text-emerald-300 border-emerald-400/50 bg-emerald-950/70'
      : powerDelta < 0
      ? 'text-rose-300 border-rose-400/50 bg-rose-950/70'
      : 'text-amber-100 border-amber-400/45 bg-slate-950/90';

  return (
    <div className="relative">
      <button
        type="button"
        disabled={disabled}
        {...({ popovertarget: popoverId } as React.ButtonHTMLAttributes<HTMLButtonElement>)}
        className={`group w-full h-full text-left rounded-xl border overflow-hidden transition-all duration-200 flex flex-col justify-between cursor-pointer select-none focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 hover:brightness-110 active:scale-[0.99] ${frameBorder} ${
          permanent.justEntered ? 'animate-card-flip' : ''
        } ${
          permanent.tapped
            ? 'rotate-[1.75deg] opacity-75 border-dashed border-slate-600'
            : 'shadow-[0_6px_20px_-6px_rgba(0,0,0,0.65)]'
        } ${disabled ? 'opacity-60 pointer-events-none' : ''}`}
      >
        <div>
          {/* Card Illustration Banner */}
          <div className="relative h-28 sm:h-32 w-full overflow-hidden border-b border-slate-800/90 bg-slate-950">
            <img
              src={artUrl}
              alt=""
              aria-hidden="true"
              loading="lazy"
              decoding="async"
              className={`w-full h-full object-cover object-center transition-transform duration-300 group-hover:scale-105 ${
                permanent.tapped ? 'saturate-50 brightness-75' : ''
              }`}
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#111520] via-transparent to-black/35" />

            {/* Corner Type / Status Badges overlaid cleanly on art */}
            <div className="absolute top-2 left-2 flex items-center gap-1.5">
              {permanent.justEntered && (
                <span className="text-[10px] font-extrabold uppercase tracking-wider px-1.5 py-0.5 rounded bg-amber-400 text-slate-950 shadow-sm">
                  New
                </span>
              )}
              {permanent.kind === 'token-creature' && (
                <span className="text-[10px] font-extrabold uppercase tracking-wider px-1.5 py-0.5 rounded bg-slate-950/85 backdrop-blur-sm text-slate-200 border border-slate-700/90">
                  Token
                </span>
              )}
              {!isCreature && (
                <span className="text-[10px] font-extrabold uppercase tracking-wider px-1.5 py-0.5 rounded bg-amber-950/85 backdrop-blur-sm text-amber-200 border border-amber-500/45">
                  {permanent.kind}
                </span>
              )}
            </div>

            <div className="absolute top-2 right-2 flex flex-col items-end gap-1">
              {permanent.tapped && (
                <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-amber-950/90 backdrop-blur-sm text-amber-200 border border-amber-400/50 flex items-center gap-1">
                  <RotateCw className="w-2.5 h-2.5" aria-hidden="true" />
                  Tapped
                </span>
              )}
              {isCreature && permanent.summoningSick && !stats.keywords.includes('Haste') && (
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-slate-950/85 backdrop-blur-sm text-slate-300 border border-slate-700/90">
                  Summon Sick
                </span>
              )}
            </div>
          </div>

          {/* Card Body */}
          <div className="p-3.5 pb-2">
            <div>
              <h3 className="font-bold text-sm sm:text-base text-slate-100 leading-tight">
                {permanent.name}
              </h3>
              <p className="text-[11px] text-slate-400 mt-0.5">{permanent.typeLine}</p>
            </div>

            {/* Keyword & Counter Pills */}
            {(stats.keywords.length > 0 ||
              permanent.counters !== 0 ||
              stunCount > 0 ||
              stats.lordPowerBonus > 0 ||
              stats.tempBonus > 0 ||
              (permanent.tempPowerOnly ?? 0) > 0) && (
              <div className="flex flex-wrap gap-1.5 mt-2">
                {stats.keywords.map((kw) => (
                  <span
                    key={kw}
                    className={`text-[11px] px-2 py-0.5 rounded-md border ${getKeywordStyle(kw)}`}
                  >
                    {kw}
                  </span>
                ))}

                {stunCount > 0 && (
                  <span className="text-[11px] font-bold px-2 py-0.5 rounded-md border border-sky-400/60 bg-sky-950/90 text-sky-200 inline-flex items-center gap-1">
                    <Snowflake className="w-3 h-3 text-sky-300" aria-hidden="true" />
                    Stun ×{stunCount}
                  </span>
                )}

                {permanent.counters < 0 && (
                  <span className="text-[11px] font-bold px-2 py-0.5 rounded-md border border-rose-500/50 bg-rose-950/80 text-rose-200">
                    -1/-1 ×{Math.abs(permanent.counters)}
                  </span>
                )}

                {permanent.counters > 0 && (
                  <span className="text-[11px] font-bold px-2 py-0.5 rounded-md border border-emerald-500/50 bg-emerald-950/80 text-emerald-200">
                    +1/+1 ×{permanent.counters}
                  </span>
                )}

                {stats.tempBonus > 0 && (
                  <span className="text-[11px] font-bold px-2 py-0.5 rounded-md border border-cyan-400/50 bg-cyan-950/80 text-cyan-200">
                    +{stats.tempBonus}/+{stats.tempBonus} Prowess
                  </span>
                )}

                {(permanent.tempPowerOnly ?? 0) > 0 && (
                  <span className="text-[11px] font-bold px-2 py-0.5 rounded-md border border-orange-400/50 bg-orange-950/80 text-orange-200">
                    +{permanent.tempPowerOnly}/+0 Pump
                  </span>
                )}

                {stats.lordPowerBonus > 0 && (
                  <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md border border-amber-500/40 bg-amber-950/60 text-amber-200">
                    +{stats.lordPowerBonus}/+{stats.lordPowerBonus} Aura
                  </span>
                )}
              </div>
            )}

            {/* Rules Text */}
            <p className="text-xs text-slate-300/90 mt-2 leading-snug line-clamp-2">
              {permanent.rulesText}
            </p>
          </div>
        </div>

        {/* Footer: Quick Action Hint & Large P/T Badge */}
        <div className="flex items-end justify-between gap-2 mx-3.5 mb-3 pt-2 border-t border-slate-800/80">
          <span className="text-[11px] text-slate-500 font-medium">Tap for actions ▾</span>

          {isCreature ? (
            <div
              className={`px-3 py-1 rounded-lg border font-extrabold text-lg sm:text-xl tracking-tight tabular-nums shadow-inner flex items-center gap-1.5 ${ptColor}`}
              aria-label={`Power ${stats.power}, Toughness ${stats.toughness}`}
            >
              <Shield className="w-3.5 h-3.5 opacity-70" aria-hidden="true" />
              <span>
                {stats.power}/{stats.toughness}
              </span>
            </div>
          ) : (
            <div className="px-2.5 py-1 rounded-md bg-amber-500/10 border border-amber-500/30 text-amber-300 text-[11px] font-semibold flex items-center gap-1">
              <Sparkles className="w-3 h-3" aria-hidden="true" />
              Active Relic
            </div>
          )}
        </div>
      </button>

      {/* Instant Top-Layer Action Popover (Button Group) */}
      <div
        ref={popoverRef}
        id={popoverId}
        {...({ popover: 'auto' } as React.HTMLAttributes<HTMLDivElement>)}
        className="permanent-action-popover flex-col gap-1.5 p-2.5 rounded-xl border border-amber-400/50 bg-[#121723] text-slate-100 shadow-[0_18px_45px_rgba(0,0,0,0.85)] min-w-56 z-50"
      >
        <div className="px-2 py-1 border-b border-slate-800 flex items-center justify-between gap-2">
          <span className="text-xs font-bold text-amber-200 truncate">{permanent.name}</span>
          {isCreature && (
            <span className="text-xs font-extrabold text-slate-300 tabular-nums">
              {stats.power}/{stats.toughness}
            </span>
          )}
        </div>

        <div className="grid grid-cols-2 gap-1.5 pt-1">
          <button
            type="button"
            onClick={() => closePopoverAndRun(() => onToggleTap(permanent.instanceId))}
            className="flex items-center gap-2 px-3 py-2.5 rounded-lg bg-slate-800/90 hover:bg-slate-700 text-xs font-bold text-amber-200 transition-colors cursor-pointer"
          >
            <RotateCw className="w-4 h-4 text-amber-400 shrink-0" aria-hidden="true" />
            {permanent.tapped ? 'Untap' : 'Tap'}
          </button>

          <button
            type="button"
            onClick={() => closePopoverAndRun(() => onBounce(permanent.instanceId))}
            className="flex items-center gap-2 px-3 py-2.5 rounded-lg bg-slate-800/90 hover:bg-slate-700 text-xs font-bold text-sky-200 transition-colors cursor-pointer"
          >
            <ArrowUpLeft className="w-4 h-4 text-sky-400 shrink-0" aria-hidden="true" />
            Bounce
          </button>

          {isCreature && (
            <>
              <button
                type="button"
                onClick={() => closePopoverAndRun(() => onAddCounter(permanent.instanceId, -1))}
                className="flex items-center gap-2 px-3 py-2.5 rounded-lg bg-slate-800/90 hover:bg-rose-950/80 border border-transparent hover:border-rose-500/40 text-xs font-bold text-rose-200 transition-colors cursor-pointer"
              >
                <MinusCircle className="w-4 h-4 text-rose-400 shrink-0" aria-hidden="true" />
                -1/-1 Counter
              </button>

              <button
                type="button"
                onClick={() => closePopoverAndRun(() => onAddCounter(permanent.instanceId, 1))}
                className="flex items-center gap-2 px-3 py-2.5 rounded-lg bg-slate-800/90 hover:bg-emerald-950/80 border border-transparent hover:border-emerald-500/40 text-xs font-bold text-emerald-200 transition-colors cursor-pointer"
              >
                <PlusCircle className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
                +1/+1 Counter
              </button>
            </>
          )}

          <button
            type="button"
            onClick={() => closePopoverAndRun(() => onAddStunCounter(permanent.instanceId, 1))}
            className="flex items-center gap-2 px-3 py-2.5 rounded-lg bg-sky-950/80 hover:bg-sky-900 border border-sky-500/40 text-xs font-bold text-sky-100 transition-colors cursor-pointer"
          >
            <Snowflake className="w-4 h-4 text-sky-300 shrink-0" aria-hidden="true" />
            + Stun Counter
          </button>

          {stunCount > 0 && (
            <button
              type="button"
              onClick={() => closePopoverAndRun(() => onAddStunCounter(permanent.instanceId, -1))}
              className="flex items-center gap-2 px-3 py-2.5 rounded-lg bg-slate-800/90 hover:bg-slate-700 text-xs font-bold text-sky-200 transition-colors cursor-pointer"
            >
              <MinusCircle className="w-4 h-4 text-sky-400 shrink-0" aria-hidden="true" />
              Remove Stun
            </button>
          )}

          <button
            type="button"
            onClick={() => closePopoverAndRun(() => onDestroy(permanent.instanceId))}
            className="flex items-center gap-2 px-3 py-2.5 rounded-lg bg-rose-950/75 hover:bg-rose-900/90 border border-rose-500/40 text-xs font-bold text-rose-100 transition-colors cursor-pointer"
          >
            <Skull className="w-4 h-4 text-rose-400 shrink-0" aria-hidden="true" />
            Destroy
          </button>

          <button
            type="button"
            onClick={() => closePopoverAndRun(() => onExile(permanent.instanceId))}
            className="flex items-center gap-2 px-3 py-2.5 rounded-lg bg-violet-950/75 hover:bg-violet-900/90 border border-violet-500/40 text-xs font-bold text-violet-100 transition-colors cursor-pointer"
          >
            <Flame className="w-4 h-4 text-violet-400 shrink-0" aria-hidden="true" />
            Exile
          </button>
        </div>
      </div>
    </div>
  );
}
