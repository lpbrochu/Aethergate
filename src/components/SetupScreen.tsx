import React from 'react';
import {
  BookOpen,
  Clock,
  Cog,
  Compass,
  Crown,
  Droplets,
  Flame,
  FolderOpen,
  Layers,
  Play,
  ShieldAlert,
  Skull,
  Sparkles,
  Sun,
  Swords,
  TreePine,
  Zap,
} from 'lucide-react';
import { getEncounterBannerUrl } from '../data/cardArt';
import { ENCOUNTERS, getEncounterById } from '../data/encounters';
import {
  buildEncounterDeck,
  calculateStartingBossHp,
  getGauntletOrder,
  getPowerLevelLabel,
} from '../engine/gameLogic';
import { formatRelativeTime, SavedGameSnapshot } from '../engine/storage';
import { EncounterId, GameMode } from '../types';

interface SetupScreenProps {
  selectedEncounterId: EncounterId;
  onSelectEncounter: (id: EncounterId) => void;
  powerLevel: number;
  onChangePowerLevel: (level: number) => void;
  gameMode: GameMode;
  onChangeGameMode: (mode: GameMode) => void;
  startingPlayerLife: 20 | 40;
  onChangeStartingLife: (life: 20 | 40) => void;
  onStartGame: () => void;
  onOpenHowToPlay: () => void;
  latestAutosave: SavedGameSnapshot | null;
  hasAnySavedSlot: boolean;
  onResumeAutosave: () => void;
  onOpenSaveLoad: () => void;
}

export function SetupScreen({
  selectedEncounterId,
  onSelectEncounter,
  powerLevel,
  onChangePowerLevel,
  gameMode,
  onChangeGameMode,
  startingPlayerLife,
  onChangeStartingLife,
  onStartGame,
  onOpenHowToPlay,
  latestAutosave,
  hasAnySavedSlot,
  onResumeAutosave,
  onOpenSaveLoad,
}: SetupScreenProps): React.ReactElement {
  const powerMeta = getPowerLevelLabel(powerLevel);
  const gauntletIds = getGauntletOrder(selectedEncounterId);

  const getEncounterIcon = (id: EncounterId) => {
    if (id === 'zombie-horde') return <Skull className="w-6 h-6 text-emerald-400" aria-hidden="true" />;
    if (id === 'architect-scheme') return <Cog className="w-6 h-6 text-amber-400" aria-hidden="true" />;
    if (id === 'stormweaver-gambit') return <Zap className="w-6 h-6 text-sky-400" aria-hidden="true" />;
    if (id === 'verdant-stampede') return <TreePine className="w-6 h-6 text-lime-400" aria-hidden="true" />;
    if (id === 'bloodthorn-court') return <Droplets className="w-6 h-6 text-rose-400" aria-hidden="true" />;
    if (id === 'sunspire-crusade') return <Sun className="w-6 h-6 text-yellow-300" aria-hidden="true" />;
    if (id === 'cinderpeak-raiders') return <Flame className="w-6 h-6 text-orange-400" aria-hidden="true" />;
    return <Compass className="w-6 h-6 text-violet-400" aria-hidden="true" />;
  };

  const getAccentClasses = (id: EncounterId, selected: boolean) => {
    switch (id) {
      case 'zombie-horde':
        return selected
          ? 'border-emerald-400/80 bg-gradient-to-b from-emerald-950/55 via-[#131922] to-[#0f131b] shadow-[0_0_28px_-6px_rgba(16,185,129,0.35)] ring-1 ring-emerald-400/50'
          : 'border-slate-800 bg-[#111620]/90 hover:border-emerald-500/40';
      case 'architect-scheme':
        return selected
          ? 'border-amber-400/80 bg-gradient-to-b from-amber-950/50 via-[#151822] to-[#0f131b] shadow-[0_0_28px_-6px_rgba(245,158,11,0.35)] ring-1 ring-amber-400/50'
          : 'border-slate-800 bg-[#111620]/90 hover:border-amber-500/40';
      case 'stormweaver-gambit':
        return selected
          ? 'border-sky-400/80 bg-gradient-to-b from-sky-950/55 via-[#121926] to-[#0f131b] shadow-[0_0_28px_-6px_rgba(56,189,248,0.38)] ring-1 ring-sky-400/50'
          : 'border-slate-800 bg-[#111620]/90 hover:border-sky-500/40';
      case 'verdant-stampede':
        return selected
          ? 'border-lime-400/80 bg-gradient-to-b from-lime-950/50 via-[#131a20] to-[#0f131b] shadow-[0_0_28px_-6px_rgba(163,230,53,0.32)] ring-1 ring-lime-400/50'
          : 'border-slate-800 bg-[#111620]/90 hover:border-lime-500/40';
      case 'bloodthorn-court':
        return selected
          ? 'border-rose-400/80 bg-gradient-to-b from-rose-950/55 via-[#191420] to-[#0f131b] shadow-[0_0_28px_-6px_rgba(251,113,133,0.35)] ring-1 ring-rose-400/50'
          : 'border-slate-800 bg-[#111620]/90 hover:border-rose-500/40';
      case 'sunspire-crusade':
        return selected
          ? 'border-yellow-300/80 bg-gradient-to-b from-yellow-950/45 via-[#181922] to-[#0f131b] shadow-[0_0_28px_-6px_rgba(253,224,71,0.32)] ring-1 ring-yellow-300/50'
          : 'border-slate-800 bg-[#111620]/90 hover:border-yellow-400/40';
      case 'cinderpeak-raiders':
        return selected
          ? 'border-orange-400/80 bg-gradient-to-b from-orange-950/55 via-[#191620] to-[#0f131b] shadow-[0_0_28px_-6px_rgba(251,146,60,0.36)] ring-1 ring-orange-400/50'
          : 'border-slate-800 bg-[#111620]/90 hover:border-orange-500/40';
      default:
        return selected
          ? 'border-violet-400/80 bg-gradient-to-b from-violet-950/55 via-[#151624] to-[#0f131b] shadow-[0_0_28px_-6px_rgba(167,139,250,0.38)] ring-1 ring-violet-400/50'
          : 'border-slate-800 bg-[#111620]/90 hover:border-violet-500/40';
    }
  };

  const getArchetypeBadgeClasses = (id: EncounterId) => {
    switch (id) {
      case 'zombie-horde':
        return 'text-emerald-200 border-emerald-500/40 bg-emerald-950/80';
      case 'architect-scheme':
        return 'text-amber-200 border-amber-500/40 bg-amber-950/80';
      case 'stormweaver-gambit':
        return 'text-sky-200 border-sky-500/40 bg-sky-950/80';
      case 'verdant-stampede':
        return 'text-lime-200 border-lime-500/40 bg-lime-950/80';
      case 'bloodthorn-court':
        return 'text-rose-200 border-rose-500/40 bg-rose-950/80';
      case 'sunspire-crusade':
        return 'text-yellow-100 border-yellow-400/40 bg-yellow-950/80';
      case 'cinderpeak-raiders':
        return 'text-orange-200 border-orange-500/40 bg-orange-950/80';
      default:
        return 'text-violet-200 border-violet-500/40 bg-violet-950/80';
    }
  };

  return (
    <div className="min-h-svh flex flex-col justify-between px-4 py-5 sm:px-8 lg:px-10 max-w-7xl mx-auto">
      {/* Header */}
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-5 border-b border-amber-500/20">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs font-semibold tracking-widest uppercase mb-2">
            <Swords className="w-3.5 h-3.5" aria-hidden="true" />
            Tabletop MTG PvE Companion
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-wider text-transparent bg-clip-text bg-gradient-to-r from-amber-200 via-amber-400 to-amber-100">
            AETHERGATE
          </h1>
          <p className="text-slate-400 text-sm sm:text-base mt-1 max-w-2xl">
            Shuffle your physical deck on your playmat. Aethergate pilots the Boss’s board, turns, spells, and combat attacks.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onOpenSaveLoad}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 hover:text-amber-200 font-bold text-xs sm:text-sm transition-colors cursor-pointer"
          >
            <FolderOpen className="w-4 h-4 text-emerald-400" aria-hidden="true" />
            {hasAnySavedSlot ? 'Saved Games' : 'Import Save'}
          </button>

          <button
            type="button"
            onClick={onOpenHowToPlay}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/45 text-amber-200 font-bold text-xs sm:text-sm transition-colors cursor-pointer"
          >
            <BookOpen className="w-4 h-4 text-amber-300" aria-hidden="true" />
            How to Play
          </button>

          <div className="flex items-center gap-2 text-xs text-slate-400 bg-slate-900/80 border border-slate-800 px-3.5 py-2.5 rounded-xl">
            <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0" aria-hidden="true" />
            <span>
              <strong className="text-slate-200">Trust the Pilot:</strong> Manage your own physical deck & triggers.
            </span>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="my-6 space-y-6">
        {/* Auto-Save Resume Banner */}
        {latestAutosave && (
          <section
            aria-label="Resume saved match"
            className="p-4 sm:px-5 rounded-xl border border-emerald-500/45 bg-gradient-to-r from-emerald-950/40 via-[#121925] to-[#111620] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-[0_0_24px_rgba(16,185,129,0.14)]"
          >
            <div className="space-y-0.5">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[11px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded bg-emerald-500/20 border border-emerald-400/40 text-emerald-300">
                  Match in Progress
                </span>
                <span className="text-xs text-slate-400 inline-flex items-center gap-1">
                  <Clock className="w-3 h-3" aria-hidden="true" />
                  Saved {formatRelativeTime(latestAutosave.savedAt)}
                </span>
              </div>
              <p className="text-sm text-slate-200">
                <strong className="text-amber-100">
                  {getEncounterById(latestAutosave.activeEncounterId).name}
                </strong>{' '}
                • Turn {latestAutosave.turn} • Boss{' '}
                <strong className="text-rose-300">{latestAutosave.bossHp} HP</strong> vs You{' '}
                <strong className="text-emerald-300">{latestAutosave.playerLife} HP</strong> (Power{' '}
                {latestAutosave.powerLevel})
              </p>
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto">
              <button
                type="button"
                onClick={onResumeAutosave}
                className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs sm:text-sm cursor-pointer"
              >
                <Play className="w-4 h-4 fill-slate-950" aria-hidden="true" />
                Resume Match
              </button>
              <button
                type="button"
                onClick={onOpenSaveLoad}
                className="px-3.5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 font-bold text-xs cursor-pointer"
              >
                All Slots
              </button>
            </div>
          </section>
        )}

        {/* Step 1: Select Encounter */}
        <section aria-labelledby="select-encounter-heading">
          <div className="flex items-center justify-between mb-3">
            <h2 id="select-encounter-heading" className="text-lg font-bold tracking-wide text-amber-100 flex items-center gap-2">
              <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-amber-500/20 border border-amber-400/40 text-amber-300 text-xs font-sans">
                1
              </span>
              {gameMode === 'gauntlet' ? 'Select Opening Gauntlet Encounter' : 'Select Your Encounter'}
            </h2>
            <span className="text-xs text-slate-400">8 Pre-Built Archetypes • 18 Distinct Cards Each</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
            {ENCOUNTERS.map((enc) => {
              const selected = enc.id === selectedEncounterId;
              const previewHp = calculateStartingBossHp(enc, powerLevel, 0, startingPlayerLife);
              const previewDeckCount = buildEncounterDeck(enc, powerLevel, 0).length;

              return (
                <button
                  key={enc.id}
                  type="button"
                  onClick={() => onSelectEncounter(enc.id)}
                  aria-pressed={selected}
                  className={`group text-left rounded-xl border overflow-hidden transition-all duration-200 flex flex-col justify-between cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${getAccentClasses(
                    enc.id,
                    selected
                  )}`}
                >
                  <div>
                    {/* Atmospheric Encounter Banner Art */}
                    <div className="relative h-36 w-full overflow-hidden border-b border-slate-800/80 bg-slate-950">
                      <img
                        src={getEncounterBannerUrl(enc.id)}
                        alt=""
                        aria-hidden="true"
                        decoding="async"
                        className="w-full h-full object-cover object-center transition-transform duration-500 group-hover:scale-105"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#111620] via-[#111620]/35 to-transparent" />
                      <div className="absolute top-3 left-3 p-2 rounded-lg bg-slate-950/80 backdrop-blur-sm border border-slate-700/80">
                        {getEncounterIcon(enc.id)}
                      </div>
                      <span
                        className={`absolute top-3 right-3 text-xs font-semibold uppercase tracking-wider px-2.5 py-1 rounded-md border backdrop-blur-sm ${getArchetypeBadgeClasses(
                          enc.id
                        )}`}
                      >
                        {enc.archetype}
                      </span>
                    </div>

                    <div className="p-5 pb-0">
                      <h3 className="text-xl font-bold text-slate-100 leading-snug">{enc.name}</h3>
                      <p className="text-xs text-slate-400 mt-2 leading-relaxed">{enc.description}</p>

                      <ul className="mt-4 space-y-1.5 text-xs text-slate-300">
                        {enc.mechanicsSummary.map((item) => (
                          <li key={item} className="flex items-start gap-2">
                            <span className="text-amber-400 mt-0.5" aria-hidden="true">
                              ✦
                            </span>
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  <div className="mt-5 mx-5 mb-4 pt-3 border-t border-slate-800/90 flex items-center justify-between text-xs">
                    <div className="flex items-center gap-3">
                      <span className="text-slate-300 font-semibold">
                        <strong className="text-amber-300 text-sm">{previewHp}</strong> Starting HP
                      </span>
                      <span className="text-slate-600">•</span>
                      <span className="text-slate-400 flex items-center gap-1">
                        <Layers className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                        {previewDeckCount} Cards
                      </span>
                    </div>
                    <span
                      className={`font-semibold ${
                        selected ? 'text-amber-300' : 'text-slate-500'
                      }`}
                    >
                      {selected ? 'Selected ●' : 'Choose'}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Step 2 & 3: Power Level + Game Mode Configuration */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Power Level Selector (1-10) */}
          <section
            aria-labelledby="power-level-heading"
            className="lg:col-span-7 rounded-xl border border-slate-800 bg-[#111620]/90 p-5 flex flex-col justify-between"
          >
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <h2 id="power-level-heading" className="text-lg font-bold tracking-wide text-amber-100 flex items-center gap-2">
                  <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-amber-500/20 border border-amber-400/40 text-amber-300 text-xs font-sans">
                    2
                  </span>
                  Encounter Power Level
                </h2>
                <span className={`text-xs font-semibold px-2.5 py-1 rounded-md border ${powerMeta.badgeColor}`}>
                  Level {powerLevel} — {powerMeta.title}
                </span>
              </div>

              <p className="text-xs text-slate-400 mb-4">{powerMeta.desc}</p>

              <div className="grid grid-cols-5 sm:grid-cols-10 gap-2" role="group" aria-label="Power level 1 to 10">
                {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((lvl) => {
                  const active = lvl === powerLevel;
                  return (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => onChangePowerLevel(lvl)}
                      aria-pressed={active}
                      className={`h-12 rounded-lg font-bold text-base transition-all cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                        active
                          ? 'bg-gradient-to-b from-amber-400 to-amber-600 text-slate-950 shadow-[0_0_18px_rgba(245,158,11,0.45)] scale-105'
                          : lvl <= powerLevel
                          ? 'bg-amber-500/15 text-amber-200 border border-amber-500/35 hover:bg-amber-500/25'
                          : 'bg-slate-900 text-slate-400 border border-slate-800 hover:border-slate-600 hover:text-slate-200'
                      }`}
                    >
                      {lvl}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
              <span className="flex items-center gap-1.5">
                <Flame className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
                Scales starting Boss HP, Tier 2/3 unlock turn speed, and multi-card surges
              </span>
              <span className="text-slate-300 font-medium">
                Guide: <strong className="text-emerald-300">1–2</strong> Limited/Draft • <strong className="text-amber-300">3–4</strong> Precon • <strong className="text-orange-300">5–7</strong> Constructed • <strong className="text-rose-300">8–10</strong> High-Power
              </span>
            </div>
          </section>

          {/* Game Mode & Player Starting Life */}
          <section
            aria-labelledby="game-mode-heading"
            className="lg:col-span-5 rounded-xl border border-slate-800 bg-[#111620]/90 p-5 flex flex-col justify-between gap-4"
          >
            <div>
              <h2 id="game-mode-heading" className="text-lg font-bold tracking-wide text-amber-100 flex items-center gap-2 mb-3">
                <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-amber-500/20 border border-amber-400/40 text-amber-300 text-xs font-sans">
                  3
                </span>
                Campaign Mode & Format Life
              </h2>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => onChangeGameMode('single')}
                  aria-pressed={gameMode === 'single'}
                  className={`p-3.5 rounded-lg border text-left transition-all cursor-pointer ${
                    gameMode === 'single'
                      ? 'border-amber-400 bg-amber-500/15 text-amber-100 shadow-[0_0_16px_rgba(245,158,11,0.2)]'
                      : 'border-slate-800 bg-slate-900/70 text-slate-400 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center gap-2 font-bold text-sm text-slate-100">
                    <Swords className="w-4 h-4 text-amber-400" aria-hidden="true" />
                    Single Encounter
                  </div>
                  <p className="text-xs text-slate-400 mt-1">
                    One standalone clash against your chosen Boss.
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => onChangeGameMode('gauntlet')}
                  aria-pressed={gameMode === 'gauntlet'}
                  className={`p-3.5 rounded-lg border text-left transition-all cursor-pointer ${
                    gameMode === 'gauntlet'
                      ? 'border-amber-400 bg-amber-500/15 text-amber-100 shadow-[0_0_16px_rgba(245,158,11,0.2)]'
                      : 'border-slate-800 bg-slate-900/70 text-slate-400 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center gap-2 font-bold text-sm text-slate-100">
                    <Crown className="w-4 h-4 text-amber-400" aria-hidden="true" />
                    3-Stage Gauntlet
                  </div>
                  <p className="text-xs text-slate-400 mt-1">
                    Battle all 3 bosses & earn persistent Digital Blessings.
                  </p>
                </button>
              </div>

              {gameMode === 'gauntlet' && (
                <div className="mt-3 px-3 py-2.5 rounded-lg bg-amber-950/30 border border-amber-500/30 text-xs text-amber-200/90 space-y-1">
                  <div className="flex items-center gap-1.5 font-semibold text-amber-300">
                    <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                    Gauntlet Path (Earn 1 of 3 Blessings per Victory):
                  </div>
                  <p className="text-slate-300">
                    {gauntletIds
                      .map((id, i) => `${i + 1}. ${ENCOUNTERS.find((e) => e.id === id)?.name.replace(/^The /, '')}`)
                      .join('  →  ')}
                  </p>
                </div>
              )}
            </div>

            <div className="pt-3 border-t border-slate-800/80 flex items-center justify-between gap-3">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Starting Player Life:
              </span>
              <div className="inline-flex rounded-lg p-1 bg-slate-950 border border-slate-800">
                {([20, 40] as const).map((lifeVal) => (
                  <button
                    key={lifeVal}
                    type="button"
                    onClick={() => onChangeStartingLife(lifeVal)}
                    aria-pressed={startingPlayerLife === lifeVal}
                    className={`px-3.5 py-1.5 rounded-md text-xs font-bold transition-colors cursor-pointer ${
                      startingPlayerLife === lifeVal
                        ? 'bg-amber-500 text-slate-950'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {lifeVal} Life {lifeVal === 40 ? '(Commander)' : '(60-Card)'}
                  </button>
                ))}
              </div>
            </div>
          </section>
        </div>
      </main>

      {/* Launch Bar */}
      <footer className="pt-4 border-t border-slate-800/80 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="text-xs text-slate-400">
          Ready on your playmat? Draw your opening 7 physical cards—<strong className="text-slate-200">you take Turn 1 first</strong>.
        </div>

        <button
          type="button"
          onClick={onStartGame}
          className="w-full sm:w-auto inline-flex items-center justify-center gap-3 px-8 py-4 rounded-xl bg-gradient-to-r from-amber-500 via-amber-400 to-amber-500 hover:from-amber-400 hover:to-amber-300 text-slate-950 font-extrabold text-base tracking-wide shadow-[0_0_28px_rgba(245,158,11,0.4)] active:scale-[0.99] transition-all cursor-pointer"
        >
          <Play className="w-5 h-5 fill-slate-950" aria-hidden="true" />
          Open the Aethergate — Begin {gameMode === 'gauntlet' ? 'Gauntlet' : 'Encounter'}
        </button>
      </footer>
    </div>
  );
}
