import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  Crown,
  Flame,
  Heart,
  HelpCircle,
  Layers,
  LogOut,
  Minus,
  Plus,
  Save,
  Scale,
  ScrollText,
  SlidersHorizontal,
  Sparkles,
  Swords,
  Trash2,
  Undo2,
} from 'lucide-react';
import { AiChoiceModal, AiChoiceResult } from './components/AiChoiceModal';
import { BlessingIcon } from './components/BlessingIcon';
import { EventLogDrawer } from './components/EventLogDrawer';
import {
  BlessingPickerModal,
  CombatPromptModal,
  CustomNumberModal,
  OutcomeModal,
  PlayerCombatModal,
  PotentialBlockerState,
  SpellPromptModal,
} from './components/GameModals';
import { HowToPlayModal } from './components/HowToPlayModal';
import { PermanentTile } from './components/PermanentTile';
import { SaveLoadModal } from './components/SaveLoadModal';
import { SetupScreen } from './components/SetupScreen';
import { pickRandomBlessingChoices } from './data/blessings';
import { getCardArtUrl } from './data/cardArt';
import { getEncounterById } from './data/encounters';
import {
  buildEncounterDeck,
  calculateStartingBossHp,
  computeEffectiveStats,
  createPermanentFromCard,
  drawScaledCard,
  getBossCastCount,
  getGauntletOrder,
  getHordeWaveLimits,
  getUnlockedTier,
  isBossPrepTurn,
  nextId,
  shuffleDeck,
} from './engine/gameLogic';
import {
  deleteSaveSlot,
  loadAllSaveSlots,
  SavedGameSnapshot,
  saveGameToSlot,
  SaveSlotKey,
} from './engine/storage';
import {
  BattlefieldPermanent,
  BossSelfEffect,
  CombatAttackerState,
  DeckCard,
  DigitalBlessing,
  EncounterCardTemplate,
  EncounterId,
  GameMode,
  LogEntry,
  PendingSpellPrompt,
  TurnPhaseBanner,
} from './types';

interface UndoSnapshot {
  bossHp: number;
  maxBossHp: number;
  playerLife: number;
  library: DeckCard[];
  graveyard: EncounterCardTemplate[];
  exile: EncounterCardTemplate[];
  permanents: BattlefieldPermanent[];
}

function formatNow(): string {
  return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export default function App(): React.ReactElement {
  // Pre-game setup state
  const [screen, setScreen] = useState<'setup' | 'game'>('setup');
  const [selectedEncounterId, setSelectedEncounterId] = useState<EncounterId>('zombie-horde');
  const [powerLevel, setPowerLevel] = useState<number>(2);
  const [gameMode, setGameMode] = useState<GameMode>('single');
  const [startingLifePreset, setStartingLifePreset] = useState<20 | 40>(20);

  // Gauntlet progression state
  const [gauntletOrder, setGauntletOrder] = useState<EncounterId[]>(['zombie-horde']);
  const [gauntletStageIdx, setGauntletStageIdx] = useState<number>(0);
  const [activeBlessings, setActiveBlessings] = useState<DigitalBlessing[]>([]);
  const [blessingChoices, setBlessingChoices] = useState<DigitalBlessing[]>([]);
  const [isBlessingModalOpen, setIsBlessingModalOpen] = useState<boolean>(false);
  const [temporalWardUsed, setTemporalWardUsed] = useState<boolean>(false);

  // Active encounter board state
  const [activeEncounterId, setActiveEncounterId] = useState<EncounterId>('zombie-horde');
  const activeEncounter = useMemo(() => getEncounterById(activeEncounterId), [activeEncounterId]);

  const [turn, setTurn] = useState<number>(1);
  const [bossHp, setBossHp] = useState<number>(35);
  const [maxBossHp, setMaxBossHp] = useState<number>(35);
  const [bossAnim, setBossAnim] = useState<'hit' | 'heal' | null>(null);

  const [playerLife, setPlayerLife] = useState<number>(20);
  const [playerAnim, setPlayerAnim] = useState<'hit' | 'heal' | null>(null);

  const [library, setLibrary] = useState<DeckCard[]>([]);
  const [graveyard, setGraveyard] = useState<EncounterCardTemplate[]>([]);
  const [exile, setExile] = useState<EncounterCardTemplate[]>([]);
  const [permanents, setPermanents] = useState<BattlefieldPermanent[]>([]);
  const [riftBonus, setRiftBonus] = useState<number>(0);

  // Undo snapshot stack
  const [undoStack, setUndoStack] = useState<UndoSnapshot[]>([]);

  // Turn Automation & Overlays
  const [isBossTurnRunning, setIsBossTurnRunning] = useState<boolean>(false);
  const [isAwaitingCombat, setIsAwaitingCombat] = useState<boolean>(false);
  const [turnPhase, setTurnPhase] = useState<TurnPhaseBanner>(null);
  const [isAttackLunging, setIsAttackLunging] = useState<boolean>(false);
  const [yourTurnNotice, setYourTurnNotice] = useState<{ turn: number; detail: string } | null>(
    null
  );

  const [spellQueue, setSpellQueue] = useState<PendingSpellPrompt[]>([]);
  const [combatAttackers, setCombatAttackers] = useState<CombatAttackerState[]>([]);
  const [isCombatModalOpen, setIsCombatModalOpen] = useState<boolean>(false);
  const [playerCombatBlockers, setPlayerCombatBlockers] = useState<PotentialBlockerState[]>([]);
  const [isPlayerCombatOpen, setIsPlayerCombatOpen] = useState<boolean>(false);

  const [customModalMode, setCustomModalMode] = useState<'boss-hp' | 'mill' | null>(null);
  const [isLogDrawerOpen, setIsLogDrawerOpen] = useState<boolean>(false);
  const [isHowToPlayOpen, setIsHowToPlayOpen] = useState<boolean>(false);
  const [isAiChoiceOpen, setIsAiChoiceOpen] = useState<boolean>(false);
  const [isSaveLoadOpen, setIsSaveLoadOpen] = useState<boolean>(false);
  const [saveSlots, setSaveSlots] = useState<Record<SaveSlotKey, SavedGameSnapshot | null>>(() =>
    loadAllSaveSlots()
  );
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [outcome, setOutcome] = useState<'victory' | 'defeat' | null>(null);

  // Session ref to cancel async turn steps on reset/retreat
  const runSessionRef = useRef<number>(0);
  const yourTurnTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const permanentsRef = useRef<BattlefieldPermanent[]>([]);
  permanentsRef.current = permanents;

  const announceYourTurn = useCallback((nextTurn: number, detail: string) => {
    if (yourTurnTimerRef.current) {
      clearTimeout(yourTurnTimerRef.current);
    }
    setYourTurnNotice({ turn: nextTurn, detail });
    yourTurnTimerRef.current = setTimeout(() => {
      setYourTurnNotice(null);
      yourTurnTimerRef.current = null;
    }, 4500);
  }, []);

  const appendLog = useCallback(
    (category: LogEntry['category'], text: string, turnOverride?: number) => {
      setLogs((prev) => [
        {
          id: nextId('log'),
          turn: turnOverride ?? turn,
          timestamp: formatNow(),
          category,
          text,
        },
        ...prev.slice(0, 119),
      ]);
    },
    [turn]
  );

  const pushUndoSnapshot = useCallback(() => {
    setUndoStack((prev) => [
      {
        bossHp,
        maxBossHp,
        playerLife,
        library,
        graveyard,
        exile,
        permanents,
      },
      ...prev.slice(0, 9),
    ]);
  }, [bossHp, maxBossHp, playerLife, library, graveyard, exile, permanents]);

  const handleUndo = () => {
    if (undoStack.length === 0 || isBossTurnRunning) return;
    const [latest, ...rest] = undoStack;
    setBossHp(latest.bossHp);
    setMaxBossHp(latest.maxBossHp);
    setPlayerLife(latest.playerLife);
    setLibrary(latest.library);
    setGraveyard(latest.graveyard);
    setExile(latest.exile);
    setPermanents(latest.permanents);
    setUndoStack(rest);
    appendLog('system', 'Reverted last board / life adjustment.');
  };

  const triggerBossAnim = (kind: 'hit' | 'heal') => {
    setBossAnim(null);
    requestAnimationFrame(() => setBossAnim(kind));
  };

  const triggerPlayerAnim = (kind: 'hit' | 'heal') => {
    setPlayerAnim(null);
    requestAnimationFrame(() => setPlayerAnim(kind));
  };

  // Initialize an encounter stage
  const initializeStage = useCallback(
    (
      encId: EncounterId,
      stageIdx: number,
      blessingsForStage: DigitalBlessing[],
      preservePlayerLife?: number
    ) => {
      runSessionRef.current += 1;
      const enc = getEncounterById(encId);
      const startHp = calculateStartingBossHp(enc, powerLevel, stageIdx, startingLifePreset);
      const deck = buildEncounterDeck(enc, powerLevel, stageIdx);

      const hasSovereignGrace = blessingsForStage.some((b) => b.id === 'sovereign-grace');
      const computedPlayerLife =
        preservePlayerLife !== undefined
          ? preservePlayerLife
          : startingLifePreset + (hasSovereignGrace ? 5 : 0);

      setActiveEncounterId(encId);
      setTurn(1);
      setBossHp(startHp);
      setMaxBossHp(startHp);
      setPlayerLife(computedPlayerLife);
      setLibrary(deck);
      setGraveyard([]);
      setExile([]);
      setPermanents([]);
      setRiftBonus(0);
      setUndoStack([]);
      setIsBossTurnRunning(false);
      setIsAwaitingCombat(false);
      setTurnPhase(null);
      setYourTurnNotice({
        turn: 1,
        detail: 'Draw your opening hand on your playmat — you take Turn 1 first!',
      });
      setSpellQueue([]);
      setCombatAttackers([]);
      setIsCombatModalOpen(false);
      setPlayerCombatBlockers([]);
      setIsPlayerCombatOpen(false);
      setOutcome(null);
      setTemporalWardUsed(false);

      const stagePrefix =
        gameMode === 'gauntlet' ? `[Gauntlet Stage ${stageIdx + 1}/3] ` : '';

      setLogs([
        {
          id: nextId('log'),
          turn: 1,
          timestamp: formatNow(),
          category: 'system',
          text: `${stagePrefix}Entered battle against ${enc.name} (Power Level ${powerLevel}, ${startHp} HP, ${deck.length} cards). You take Turn 1 first!`,
        },
      ]);
    },
    [gameMode, powerLevel, startingLifePreset]
  );

  const handleStartFromSetup = () => {
    const order = gameMode === 'gauntlet' ? getGauntletOrder(selectedEncounterId) : [selectedEncounterId];
    setGauntletOrder(order);
    setGauntletStageIdx(0);
    setActiveBlessings([]);
    setIsBlessingModalOpen(false);
    initializeStage(order[0], 0, []);
    setScreen('game');
  };

  // Build a serializable snapshot of the active game
  const buildCurrentSnapshot = useCallback(
    (label?: string): SavedGameSnapshot => ({
      version: 1,
      savedAt: new Date().toISOString(),
      label,
      selectedEncounterId,
      activeEncounterId,
      powerLevel,
      gameMode,
      startingLifePreset,
      gauntletOrder,
      gauntletStageIdx,
      activeBlessings,
      temporalWardUsed,
      turn,
      bossHp,
      maxBossHp,
      playerLife,
      library,
      graveyard,
      exile,
      permanents,
      riftBonus,
      isAwaitingCombat,
      turnPhase,
      spellQueue,
      combatAttackers,
      isCombatModalOpen,
      logs,
    }),
    [
      selectedEncounterId,
      activeEncounterId,
      powerLevel,
      gameMode,
      startingLifePreset,
      gauntletOrder,
      gauntletStageIdx,
      activeBlessings,
      temporalWardUsed,
      turn,
      bossHp,
      maxBossHp,
      playerLife,
      library,
      graveyard,
      exile,
      permanents,
      riftBonus,
      isAwaitingCombat,
      turnPhase,
      spellQueue,
      combatAttackers,
      isCombatModalOpen,
      logs,
    ]
  );

  // Automatic localStorage Auto-Save during active matches
  useEffect(() => {
    if (screen !== 'game' || isBossTurnRunning || outcome || isBlessingModalOpen) return;
    const snap = buildCurrentSnapshot();
    saveGameToSlot('autosave', snap);
    setSaveSlots((prev) => ({ ...prev, autosave: snap }));
  }, [screen, isBossTurnRunning, outcome, isBlessingModalOpen, buildCurrentSnapshot]);

  const restoreSnapshot = useCallback((snap: SavedGameSnapshot) => {
    runSessionRef.current += 1;
    setSelectedEncounterId(snap.selectedEncounterId);
    setActiveEncounterId(snap.activeEncounterId);
    setPowerLevel(snap.powerLevel);
    setGameMode(snap.gameMode);
    setStartingLifePreset(snap.startingLifePreset);
    setGauntletOrder(snap.gauntletOrder);
    setGauntletStageIdx(snap.gauntletStageIdx);
    setActiveBlessings(snap.activeBlessings);
    setTemporalWardUsed(snap.temporalWardUsed);
    setTurn(snap.turn);
    setBossHp(snap.bossHp);
    setMaxBossHp(snap.maxBossHp);
    setPlayerLife(snap.playerLife);
    setLibrary(snap.library);
    setGraveyard(snap.graveyard);
    setExile(snap.exile);
    setPermanents(snap.permanents);
    setRiftBonus(snap.riftBonus);
    setIsAwaitingCombat(snap.isAwaitingCombat);
    setTurnPhase(snap.turnPhase);
    setSpellQueue(snap.spellQueue);
    setCombatAttackers(snap.combatAttackers);
    setIsCombatModalOpen(snap.isCombatModalOpen);
    setIsBossTurnRunning(false);
    setIsPlayerCombatOpen(false);
    setOutcome(null);
    setIsBlessingModalOpen(false);
    setUndoStack([]);
    setLogs([
      {
        id: nextId('log'),
        turn: snap.turn,
        timestamp: formatNow(),
        category: 'system',
        text: `Restored saved match (${getEncounterById(snap.activeEncounterId).name}, Turn ${snap.turn}).`,
      },
      ...snap.logs.slice(0, 118),
    ]);
    setScreen('game');
  }, []);

  const handleSaveToSlot = (slot: Exclude<SaveSlotKey, 'autosave'>, customLabel?: string) => {
    if (screen !== 'game') return;
    const snap = buildCurrentSnapshot(customLabel);
    saveGameToSlot(slot, snap);
    setSaveSlots((prev) => ({ ...prev, [slot]: snap }));
    appendLog('system', `Saved match to ${slot.replace('-', ' ').toUpperCase()}.`);
  };

  const handleLoadFromSlot = (slot: SaveSlotKey) => {
    const snap = saveSlots[slot];
    if (snap) {
      restoreSnapshot(snap);
    }
  };

  const handleDeleteSlot = (slot: SaveSlotKey) => {
    deleteSaveSlot(slot);
    setSaveSlots((prev) => ({ ...prev, [slot]: null }));
  };

  const hasAnySavedSlot = Object.values(saveSlots).some(Boolean);

  // Victory Detection Effect
  useEffect(() => {
    if (screen !== 'game' || outcome || isBlessingModalOpen) return;

    const creatureCount = permanents.filter(
      (p) => p.kind === 'creature' || p.kind === 'token-creature'
    ).length;

    const defeatedByHp = bossHp <= 0;
    const defeatedHordeByAttrition =
      activeEncounter.isHorde &&
      library.length === 0 &&
      creatureCount === 0 &&
      (turn > 1 || graveyard.length > 0 || exile.length > 0);

    if (defeatedByHp || defeatedHordeByAttrition) {
      // Cancel any remaining boss turn automation
      runSessionRef.current += 1;
      setIsBossTurnRunning(false);
      setIsAwaitingCombat(false);
      setTurnPhase(null);
      setSpellQueue([]);
      setIsCombatModalOpen(false);

      if (gameMode === 'gauntlet' && gauntletStageIdx < gauntletOrder.length - 1) {
        const choices = pickRandomBlessingChoices(
          activeBlessings.map((b) => b.id),
          3
        );
        setBlessingChoices(choices);
        setIsBlessingModalOpen(true);
      } else {
        setOutcome('victory');
      }
    }
  }, [
    screen,
    outcome,
    isBlessingModalOpen,
    bossHp,
    activeEncounter.isHorde,
    library.length,
    permanents,
    turn,
    graveyard.length,
    exile.length,
    gameMode,
    gauntletStageIdx,
    gauntletOrder.length,
    activeBlessings,
  ]);

  const handleSelectBlessing = (blessing: DigitalBlessing) => {
    const updatedBlessings = [...activeBlessings, blessing];
    const nextStageIdx = gauntletStageIdx + 1;
    const nextEncId = gauntletOrder[nextStageIdx];

    // Refresh player life to starting baseline (or higher if player gained life) + Sovereign Grace bonus
    const baseRefresh = startingLifePreset + (blessing.id === 'sovereign-grace' ? 5 : 0);
    const nextLife = Math.max(playerLife + (blessing.id === 'sovereign-grace' ? 5 : 0), baseRefresh);

    setActiveBlessings(updatedBlessings);
    setGauntletStageIdx(nextStageIdx);
    setIsBlessingModalOpen(false);
    initializeStage(nextEncId, nextStageIdx, updatedBlessings, nextLife);
  };

  /* ============================================================================
     Boss Zone Controls (HP & Mill)
     ============================================================================ */
  const adjustBossHp = (delta: number) => {
    if (delta === 0) return;
    pushUndoSnapshot();
    setBossHp((prev) => Math.max(0, prev + delta));
    if (delta > 0) {
      setMaxBossHp((prevMax) => Math.max(prevMax, bossHp + delta));
      triggerBossAnim('heal');
      appendLog('player', `Boss gained +${delta} HP (${bossHp + delta} HP).`);
    } else {
      triggerBossAnim('hit');
      appendLog('player', `Dealt ${Math.abs(delta)} damage to Boss (${Math.max(0, bossHp + delta)} HP).`);
    }
  };

  const millBossLibrary = (count: number) => {
    if (count <= 0 || library.length === 0) return;
    pushUndoSnapshot();
    const actualCount = Math.min(count, library.length);
    const milled = library.slice(0, actualCount);
    const remaining = library.slice(actualCount);
    const nonTokensMilled = milled.filter((c) => c.kind !== 'token-creature');

    setLibrary(remaining);
    if (nonTokensMilled.length > 0) {
      setGraveyard((prev) => [...nonTokensMilled, ...prev]);
    }
    triggerBossAnim('hit');

    const names = milled.slice(0, 3).map((c) => c.name).join(', ');
    const suffix = milled.length > 3 ? ` +${milled.length - 3} more` : '';
    appendLog(
      'player',
      `Milled ${actualCount} ${actualCount === 1 ? 'card' : 'cards'} from Boss Library (${names}${suffix}). ${remaining.length} left.`
    );
  };

  /* ============================================================================
     Player Life Controls
     ============================================================================ */
  const adjustPlayerLife = (delta: number) => {
    if (delta === 0) return;
    setPlayerLife((prev) => prev + delta);
    if (delta > 0) {
      triggerPlayerAnim('heal');
    } else {
      triggerPlayerAnim('hit');
    }
  };

  const toggleFormatStartingLife = (preset: 20 | 40) => {
    pushUndoSnapshot();
    setStartingLifePreset(preset);
    setPlayerLife(preset);
    appendLog('system', `Set Player Life Tracker to ${preset}.`);
  };

  /* ============================================================================
     Battlefield Permanent Instant Actions
     ============================================================================ */
  const handleToggleTap = (id: string) => {
    setPermanents((prev) =>
      prev.map((p) =>
        p.instanceId === id ? { ...p, tapped: !p.tapped, justEntered: false } : p
      )
    );
  };

  const handleAddCounter = (id: string, delta: number) => {
    pushUndoSnapshot();
    let killedByZeroToughness: BattlefieldPermanent | null = null;

    setPermanents((prev) => {
      const updated = prev.map((p) =>
        p.instanceId === id ? { ...p, counters: p.counters + delta, justEntered: false } : p
      );

      const target = updated.find((p) => p.instanceId === id);
      if (target && (target.kind === 'creature' || target.kind === 'token-creature')) {
        const eff = computeEffectiveStats(target, updated, powerLevel);
        if (eff.toughness <= 0) {
          killedByZeroToughness = target;
          return updated.filter((p) => p.instanceId !== id);
        }
      }
      return updated;
    });

    if (killedByZeroToughness) {
      const slain: BattlefieldPermanent = killedByZeroToughness;
      if (slain.kind !== 'token-creature') {
        const tmpl = activeEncounter.cards.find((c) => c.id === slain.templateId);
        if (tmpl) setGraveyard((g) => [tmpl, ...g]);
      }
      appendLog('player', `${slain.name} reached 0 toughness from -1/-1 counters and died.`);
    } else {
      const target = permanents.find((p) => p.instanceId === id);
      if (target) {
        appendLog(
          'player',
          `Put a ${delta > 0 ? '+1/+1' : '-1/-1'} counter on ${target.name}.`
        );
      }
    }
  };

  const handleAddStunCounter = (id: string, delta: number) => {
    const target = permanents.find((p) => p.instanceId === id);
    if (!target) return;
    pushUndoSnapshot();

    const currentStun = target.stunCounters ?? 0;
    const nextStun = Math.max(0, currentStun + delta);

    setPermanents((prev) =>
      prev.map((p) =>
        p.instanceId === id
          ? {
              ...p,
              stunCounters: nextStun,
              // Adding a stun counter also taps the permanent if it wasn't already tapped
              tapped: delta > 0 ? true : p.tapped,
              justEntered: false,
            }
          : p
      )
    );

    if (delta > 0) {
      appendLog(
        'player',
        `Put a Stun counter on ${target.name} (now ${nextStun} Stun${
          target.tapped ? '' : ', tapped'
        }).`
      );
    } else {
      appendLog(
        'player',
        `Removed a Stun counter from ${target.name} (${nextStun} remaining).`
      );
    }
  };

  const handleDestroyPermanent = (id: string) => {
    const target = permanents.find((p) => p.instanceId === id);
    if (!target) return;
    pushUndoSnapshot();

    setPermanents((prev) => prev.filter((p) => p.instanceId !== id));
    if (target.kind !== 'token-creature') {
      const tmpl = activeEncounter.cards.find((c) => c.id === target.templateId);
      if (tmpl) setGraveyard((prev) => [tmpl, ...prev]);
    }
    appendLog(
      'player',
      target.leavesReminder
        ? `Destroyed ${target.name}. (${target.leavesReminder})`
        : `Destroyed ${target.name}.`
    );
    if (target.leavesReminder) {
      announceYourTurn(turn, target.leavesReminder);
    }
  };

  const handleExilePermanent = (id: string) => {
    const target = permanents.find((p) => p.instanceId === id);
    if (!target) return;
    pushUndoSnapshot();

    setPermanents((prev) => prev.filter((p) => p.instanceId !== id));
    if (target.kind !== 'token-creature') {
      const tmpl = activeEncounter.cards.find((c) => c.id === target.templateId);
      if (tmpl) setExile((prev) => [tmpl, ...prev]);
    }
    appendLog(
      'player',
      target.leavesReminder
        ? `Exiled ${target.name}. (${target.leavesReminder})`
        : `Exiled ${target.name}.`
    );
    if (target.leavesReminder) {
      announceYourTurn(turn, target.leavesReminder);
    }
  };

  const handleMovePermanentToLibrary = (id: string, position: 'top' | 'bottom') => {
    const target = permanents.find((p) => p.instanceId === id);
    if (!target) return;
    pushUndoSnapshot();

    setPermanents((prev) => prev.filter((p) => p.instanceId !== id));
    if (target.kind === 'token-creature') {
      appendLog('player', `${target.name} (token) left the battlefield and ceased to exist.`);
    } else {
      const tmpl = activeEncounter.cards.find((c) => c.id === target.templateId);
      if (tmpl) {
        const deckCard: DeckCard = { ...tmpl, instanceId: nextId('card') };
        setLibrary((prev) => (position === 'top' ? [deckCard, ...prev] : [...prev, deckCard]));
      }
      appendLog(
        'player',
        target.leavesReminder
          ? `Put ${target.name} on the ${position} of the Boss's library. (${target.leavesReminder})`
          : `Put ${target.name} on the ${position} of the Boss's library.`
      );
      if (target.leavesReminder) {
        announceYourTurn(turn, target.leavesReminder);
      }
    }
  };

  const handleLogAiChoice = (res: AiChoiceResult) => {
    appendLog('boss', `AI Choice (${res.presetTitle}): ${res.decision} — ${res.reasoning}`);
  };

  const handleBouncePermanent = (id: string) => {
    const target = permanents.find((p) => p.instanceId === id);
    if (!target) return;
    pushUndoSnapshot();

    setPermanents((prev) => prev.filter((p) => p.instanceId !== id));
    if (target.kind === 'token-creature') {
      appendLog('player', `Bounced token ${target.name} (ceased to exist).`);
    } else {
      const tmpl = activeEncounter.cards.find((c) => c.id === target.templateId);
      if (tmpl) {
        setLibrary((prev) => [{ ...tmpl, instanceId: nextId('card') }, ...prev]);
      }
      appendLog(
        'player',
        target.leavesReminder
          ? `Bounced ${target.name} back to top of Boss Library. (${target.leavesReminder})`
          : `Bounced ${target.name} back to top of Boss Library.`
      );
      if (target.leavesReminder) {
        announceYourTurn(turn, target.leavesReminder);
      }
    }
  };

  const handleBoardWipe = () => {
    const creatures = permanents.filter(
      (p) => p.kind === 'creature' || p.kind === 'token-creature'
    );
    if (creatures.length === 0) return;
    pushUndoSnapshot();

    const indestructibleSurvivors: BattlefieldPermanent[] = [];
    const destroyedNonTokens: EncounterCardTemplate[] = [];
    let destroyedCount = 0;

    setPermanents((prev) =>
      prev.filter((p) => {
        const isCreature = p.kind === 'creature' || p.kind === 'token-creature';
        if (!isCreature) return true;
        const eff = computeEffectiveStats(p, prev, powerLevel);
        if (eff.keywords.includes('Indestructible')) {
          indestructibleSurvivors.push(p);
          return true;
        }
        destroyedCount += 1;
        if (p.kind === 'creature') {
          const tmpl = activeEncounter.cards.find((c) => c.id === p.templateId);
          if (tmpl) destroyedNonTokens.push(tmpl);
        }
        return false;
      })
    );

    if (destroyedNonTokens.length > 0) {
      setGraveyard((prev) => [...destroyedNonTokens, ...prev]);
    }

    if (indestructibleSurvivors.length > 0) {
      const survivorNames = indestructibleSurvivors.map((s) => s.name).join(', ');
      appendLog(
        'player',
        `Board Wipe cleared ${destroyedCount} ${
          destroyedCount === 1 ? 'creature' : 'creatures'
        }. (${survivorNames} survived due to Indestructible—tap tile to Exile or force Destroy.)`
      );
    } else {
      appendLog('player', `Board Wipe destroyed all ${destroyedCount} enemy creatures!`);
    }
  };

  /* ============================================================================
     Automated Boss Turn Engine
     ============================================================================ */
  const applyBossSelfEffect = (
    effect: BossSelfEffect,
    workingPerms: BattlefieldPermanent[],
    workingHp: { value: number }
  ): string => {
    const summaries: string[] = [];

    if (effect.untapAll) {
      for (const p of workingPerms) {
        if (p.tapped && (p.stunCounters ?? 0) > 0) {
          p.stunCounters = (p.stunCounters ?? 0) - 1;
        } else {
          p.tapped = false;
        }
      }
      summaries.push('Untapped enemy permanents (stun counters prevented untapping)');
    }

    if (effect.healBoss) {
      workingHp.value += effect.healBoss;
      summaries.push(`Boss gained +${effect.healBoss} HP`);
    }

    if (effect.buffAllCreaturesCounters) {
      let buffed = 0;
      for (const p of workingPerms) {
        if (p.kind === 'creature' || p.kind === 'token-creature') {
          p.counters += effect.buffAllCreaturesCounters;
          buffed += 1;
        }
      }
      if (buffed > 0) {
        summaries.push(`Put +1/+1 counters on ${buffed} enemy creatures`);
      }
    }

    if (effect.teamTempPump) {
      let pumped = 0;
      for (const p of workingPerms) {
        if (p.kind === 'creature' || p.kind === 'token-creature') {
          p.tempPowerOnly = (p.tempPowerOnly ?? 0) + effect.teamTempPump.power;
          if (effect.teamTempPump.grantKeyword) {
            p.tempKeyword = effect.teamTempPump.grantKeyword;
          }
          pumped += 1;
        }
      }
      if (pumped > 0) {
        const kwText = effect.teamTempPump.grantKeyword
          ? ` and ${effect.teamTempPump.grantKeyword}`
          : '';
        summaries.push(
          `Gave ${pumped} creatures +${effect.teamTempPump.power}/+0${kwText} this turn`
        );
      }
    }

    if (effect.spawnTokens) {
      const spec = effect.spawnTokens;
      for (let i = 0; i < spec.count; i++) {
        workingPerms.push({
          instanceId: nextId('perm'),
          templateId: `spawned-${spec.name.toLowerCase().replace(/\s+/g, '-')}`,
          name: spec.name,
          kind: 'token-creature',
          typeLine: spec.typeLine,
          basePower: spec.power,
          baseToughness: spec.toughness,
          keywords: [...spec.keywords],
          rulesText: spec.rulesText ?? 'Spawned token.',
          tapped: false,
          summoningSick: !spec.keywords.includes('Haste'),
          counters: 0,
          tempBonus: 0,
          justEntered: true,
        });
      }
      summaries.push(`Spawned ${spec.count}× ${spec.power}/${spec.toughness} ${spec.name}`);
    }

    if (effect.chainCast) {
      summaries.push('Cantrip chains into 1 additional card');
    }

    return summaries.join(' • ');
  };

  /**
   * Fires Prowess (+1/+1 until end of turn) and onSpellCast board triggers
   * (e.g. Cinder Pyromancer, Fiery Inscription, Stormcoil Dragon) whenever
   * the Boss casts an instant or sorcery spell.
   */
  const applyOnSpellCastTriggers = (
    workingPerms: BattlefieldPermanent[]
  ): { extraPlayerDamage: number; triggerSummaries: string[] } => {
    let prowessCount = 0;
    let extraPlayerDamage = 0;
    const triggerSummaries: string[] = [];

    for (const p of [...workingPerms]) {
      const isCreature = p.kind === 'creature' || p.kind === 'token-creature';
      if (isCreature && p.keywords.includes('Prowess')) {
        p.tempBonus = (p.tempBonus ?? 0) + 1;
        prowessCount += 1;
      }

      if (p.onSpellCast) {
        const trig = p.onSpellCast;
        if (trig.buffSelfCounter) {
          p.counters += trig.buffSelfCounter;
        }
        if (trig.extraPlayerDamage) {
          extraPlayerDamage += trig.extraPlayerDamage;
        }
        if (trig.spawnToken) {
          const sp = trig.spawnToken;
          workingPerms.push({
            instanceId: nextId('perm'),
            templateId: `spawned-${sp.name.toLowerCase().replace(/\s+/g, '-')}`,
            name: sp.name,
            kind: 'token-creature',
            typeLine: sp.typeLine,
            basePower: sp.power,
            baseToughness: sp.toughness,
            keywords: [...sp.keywords],
            rulesText: sp.rulesText ?? 'Spawned by spell trigger.',
            tapped: false,
            summoningSick: !sp.keywords.includes('Haste'),
            counters: 0,
            tempBonus: 0,
            justEntered: true,
          });
        }
        triggerSummaries.push(trig.logText);
        appendLog('boss', trig.logText);
      }
    }

    if (prowessCount > 0) {
      triggerSummaries.unshift(
        `Prowess buffed ${prowessCount} ${prowessCount === 1 ? 'creature' : 'creatures'} (+1/+1 this turn)`
      );
    }

    return { extraPlayerDamage, triggerSummaries };
  };

  const pauseBeforeCombat = useCallback(
    (sessionToken: number) => {
      if (runSessionRef.current !== sessionToken) return;
      setIsBossTurnRunning(false);
      setIsAwaitingCombat(true);
      setTurnPhase('Pre-Combat Priority');
      appendLog(
        'boss',
        'Beginning of Combat — inspect newly played cards or cast instant-speed responses, then proceed to combat.'
      );
    },
    [appendLog]
  );

  const enterCombatStep = useCallback(
    async (currentPerms: BattlefieldPermanent[], sessionToken: number) => {
      if (runSessionRef.current !== sessionToken) return;
      setIsAwaitingCombat(false);
      setIsBossTurnRunning(true);
      setTurnPhase('Combat Step');

      const attackers: CombatAttackerState[] = [];
      const updatedPerms = currentPerms.map((p) => {
        const isCreature = p.kind === 'creature' || p.kind === 'token-creature';
        if (!isCreature || p.tapped) return { ...p, justEntered: false };

        const stats = computeEffectiveStats(p, currentPerms, powerLevel);
        const canAttack = !p.summoningSick || stats.keywords.includes('Haste');
        if (!canAttack || stats.power <= 0) {
          return { ...p, justEntered: false };
        }

        attackers.push({
          instanceId: p.instanceId,
          name: p.name,
          typeLine: p.typeLine,
          artUrl: getCardArtUrl(p.templateId, activeEncounterId),
          effectivePower: stats.power,
          effectiveToughness: stats.toughness,
          keywords: stats.keywords,
          blocked: false,
          diesInCombat: false,
          trampleOverflow: 0,
        });

        const hasVigilance = stats.keywords.includes('Vigilance');
        return {
          ...p,
          tapped: hasVigilance ? false : true,
          justEntered: false,
        };
      });

      setPermanents(updatedPerms);

      if (attackers.length === 0) {
        const nextTurnNumber = turn + 1;
        appendLog('combat', `Boss Combat: No eligible attackers. Passing turn back to you (Turn ${nextTurnNumber}).`);
        await delay(550);
        if (runSessionRef.current !== sessionToken) return;
        setPermanents((prev) =>
          prev.map((p) => ({ ...p, tempBonus: 0, tempPowerOnly: 0, tempKeyword: undefined }))
        );
        setTurn(nextTurnNumber);
        setTurnPhase(null);
        setIsBossTurnRunning(false);
        announceYourTurn(
          nextTurnNumber,
          'Boss had no attackers and passed. Untap, draw, and take your turn!'
        );
        return;
      }

      setIsAttackLunging(true);
      setTimeout(() => setIsAttackLunging(false), 450);

      appendLog(
        'combat',
        `Boss declares ${attackers.length} ${attackers.length === 1 ? 'attacker' : 'attackers'}!`
      );

      await delay(340);
      if (runSessionRef.current !== sessionToken) return;
      setCombatAttackers(attackers);
      setIsCombatModalOpen(true);
    },
    [appendLog, powerLevel, activeEncounterId, turn, announceYourTurn]
  );

  const handleRunBossTurn = async () => {
    if (isBossTurnRunning || isAwaitingCombat || outcome || isBlessingModalOpen) return;

    pushUndoSnapshot();
    const sessionToken = runSessionRef.current + 1;
    runSessionRef.current = sessionToken;

    setYourTurnNotice(null);
    setIsBossTurnRunning(true);
    setIsAwaitingCombat(false);
    setTurnPhase('Untap & Upkeep');

    // Working mutable copies for deterministic sequential animation
    // Apply MTG Stun Counter rule: if a tapped permanent has a stun counter, remove 1 instead of untapping
    const stunLogMessages: string[] = [];
    const workingPerms: BattlefieldPermanent[] = permanents.map((p) => {
      const currentStun = p.stunCounters ?? 0;
      if (p.tapped && currentStun > 0) {
        const remaining = currentStun - 1;
        stunLogMessages.push(
          `${p.name} stayed tapped (removed 1 Stun counter; ${remaining} remaining).`
        );
        return {
          ...p,
          tapped: true,
          stunCounters: remaining,
          summoningSick: false,
          tempBonus: 0,
          tempPowerOnly: 0,
          tempKeyword: undefined,
          justEntered: false,
        };
      }
      return {
        ...p,
        tapped: false,
        summoningSick: false,
        tempBonus: 0,
        tempPowerOnly: 0,
        tempKeyword: undefined,
        justEntered: false,
      };
    });
    const workingHp = { value: bossHp };
    let workingLib = [...library];
    const workingGrave = [...graveyard];
    let workingRift = riftBonus;
    const queuedPrompts: PendingSpellPrompt[] = [];

    // 1. Untap & Upkeep
    setPermanents([...workingPerms]);
    appendLog('boss', `--- Boss Turn ${turn} Begins: Untap & Upkeep ---`);
    for (const msg of stunLogMessages) {
      appendLog('boss', msg);
    }

    await delay(360);
    if (runSessionRef.current !== sessionToken) return;

    // Process upkeep triggers on active permanents
    for (const perm of [...workingPerms]) {
      if (!perm.upkeepEffect) continue;
      const up = perm.upkeepEffect;
      if (up.healBoss) {
        workingHp.value += up.healBoss;
        triggerBossAnim('heal');
      }
      if (up.growSelfCounter) {
        perm.counters += up.growSelfCounter;
      }
      if (up.buffAllCreaturesCounters) {
        for (const c of workingPerms) {
          if (c.kind === 'creature' || c.kind === 'token-creature') {
            c.counters += up.buffAllCreaturesCounters;
          }
        }
      }
      if (up.spawnToken) {
        const sp = up.spawnToken;
        workingPerms.push({
          instanceId: nextId('perm'),
          templateId: `upkeep-${sp.name.toLowerCase().replace(/\s+/g, '-')}`,
          name: sp.name,
          kind: 'token-creature',
          typeLine: sp.typeLine,
          basePower: sp.power,
          baseToughness: sp.toughness,
          keywords: [...sp.keywords],
          rulesText: sp.rulesText ?? 'Spawned on Boss upkeep.',
          tapped: false,
          summoningSick: !sp.keywords.includes('Haste'),
          counters: 0,
          justEntered: true,
        });
      }
      if (up.playerPrompt) {
        queuedPrompts.push({
          id: nextId('prompt'),
          cardName: perm.name,
          category: 'Upkeep Trigger',
          rulesText: up.playerPrompt,
          artUrl: getCardArtUrl(perm.templateId, activeEncounterId),
        });
      }
      appendLog('boss', up.logText);
    }

    setBossHp(workingHp.value);
    setMaxBossHp((m) => Math.max(m, workingHp.value));
    setPermanents([...workingPerms]);

    // 2. Draw / Flip & Cast Step (skip on Limited/Casual land-drop breather turns)
    setTurnPhase('Drawing & Casting');
    await delay(320);
    if (runSessionRef.current !== sessionToken) return;

    if (isBossPrepTurn(turn, powerLevel)) {
      appendLog(
        'boss',
        turn === 1
          ? `${activeEncounter.name} played a land and held mana (Turn 1 setup at Power Level ${powerLevel}).`
          : `${activeEncounter.name} drew a land and passed its main phase (Power Level ${powerLevel} pacing).`
      );
      await delay(280);
      if (runSessionRef.current !== sessionToken) return;
    } else if (activeEncounter.isHorde) {
      // Horde Rules: Flip unlocked-tier tokens up to the turn's wave limit until naturally hitting a non-token card
      const currentMaxTier = getUnlockedTier(activeEncounter, turn, powerLevel, workingRift);
      const { maxTokens, allowNonTokenCapstone } = getHordeWaveLimits(turn, powerLevel);
      let flippedTokens = 0;

      while (workingLib.length > 0 && flippedTokens < maxTokens) {
        const nextIdx = workingLib.findIndex((c) => {
          if (c.tier > currentMaxTier) return false;
          if (!allowNonTokenCapstone && c.kind !== 'token-creature') return false;
          return true;
        });

        const chosenIdx = nextIdx >= 0 ? nextIdx : 0;
        const topCard = workingLib[chosenIdx];
        workingLib = [
          ...workingLib.slice(0, chosenIdx),
          ...workingLib.slice(chosenIdx + 1),
        ];

        if (topCard.kind === 'token-creature') {
          flippedTokens += 1;
          const tokenPerm = createPermanentFromCard(topCard);
          workingPerms.push(tokenPerm);
          setLibrary([...workingLib]);
          setPermanents([...workingPerms]);
          appendLog('boss', `Horde flipped token: ${topCard.name} (${topCard.power}/${topCard.toughness}).`);
          await delay(270);
          if (runSessionRef.current !== sessionToken) return;
        } else {
          // Naturally hit a non-token card! Resolve it and stop flipping
          if (topCard.kind === 'spell') {
            workingGrave.unshift(topCard);
            const effectSummary = topCard.bossEffect
              ? applyBossSelfEffect(topCard.bossEffect, workingPerms, workingHp)
              : undefined;

            queuedPrompts.push({
              id: nextId('prompt'),
              cardName: topCard.name,
              category: topCard.spellCategory ?? 'Horde Spell',
              rulesText: topCard.rulesText,
              bossEffectSummary: effectSummary || undefined,
              artUrl: getCardArtUrl(topCard.id, activeEncounterId),
            });
            appendLog('spell', `Horde cast non-token spell: ${topCard.name}!`);
          } else {
            const nonTokenPerm = createPermanentFromCard(topCard);
            workingPerms.push(nonTokenPerm);
            const effectSummary = topCard.bossEffect
              ? applyBossSelfEffect(topCard.bossEffect, workingPerms, workingHp)
              : undefined;

            if (topCard.etbPrompt) {
              queuedPrompts.push({
                id: nextId('prompt'),
                cardName: `${topCard.name} (Enters Battlefield)`,
                category: 'Necropolis Trigger',
                rulesText: topCard.etbPrompt,
                bossEffectSummary: effectSummary || undefined,
                artUrl: getCardArtUrl(topCard.id, activeEncounterId),
              });
            }
            appendLog('boss', `Horde deployed champion/relic: ${topCard.name}!`);
          }

          setLibrary([...workingLib]);
          setGraveyard([...workingGrave]);
          setBossHp(workingHp.value);
          setMaxBossHp((m) => Math.max(m, workingHp.value));
          setPermanents([...workingPerms]);
          await delay(320);
          if (runSessionRef.current !== sessionToken) return;
          break;
        }
      }

      // Power Level 8-10 Horde Surge bonus walker on Turn 3+ odd turns
      if (powerLevel >= 8 && turn >= 3 && turn % 2 === 1) {
        workingPerms.push({
          instanceId: nextId('perm'),
          templateId: 'zh-shambling-walker',
          name: 'Shambling Walker',
          kind: 'token-creature',
          typeLine: 'Token Creature — Zombie',
          basePower: 2,
          baseToughness: 2,
          keywords: ['Haste'],
          rulesText: 'High-Power Horde Surge reinforcement.',
          tapped: false,
          summoningSick: false,
          counters: 0,
          justEntered: true,
        });
        setPermanents([...workingPerms]);
        appendLog('boss', `Power Level ${powerLevel} Surge: An extra 2/2 Shambling Walker joined the wave!`);
      }
    } else {
      // Boss Rules (Architect's Scheme, Eldrazi Incursion, Stormweaver's Gambit): Play 1-2 escalating cards
      let castsRemaining = getBossCastCount(activeEncounter, turn, powerLevel);
      let bonusChainUsed = false;

      while (castsRemaining > 0) {
        castsRemaining -= 1;

        if (workingLib.length === 0 && workingGrave.length > 0) {
          // Reshuffle non-Horde Boss graveyard so control games stay lively
          workingLib = shuffleDeck(
            workingGrave.map((tmpl) => ({ ...tmpl, instanceId: nextId('card') }))
          );
          workingGrave.length = 0;
          setGraveyard([]);
          appendLog('system', `${activeEncounter.name} reshuffled its graveyard into its library!`);
        }

        const currentMaxTier = getUnlockedTier(activeEncounter, turn, powerLevel, workingRift);
        const { card, remainingLibrary } = drawScaledCard(workingLib, currentMaxTier);
        if (!card) break;

        workingLib = remainingLibrary;
        if (card.riftAcceleration) {
          workingRift += card.riftAcceleration;
          setRiftBonus(workingRift);
        }

        if (card.kind === 'spell') {
          workingGrave.unshift(card);
          const { extraPlayerDamage, triggerSummaries } = applyOnSpellCastTriggers(workingPerms);
          const selfSummary = card.bossEffect
            ? applyBossSelfEffect(card.bossEffect, workingPerms, workingHp)
            : '';

          if (card.bossEffect?.chainCast && !bonusChainUsed) {
            bonusChainUsed = true;
            castsRemaining += 1;
          }

          const combinedSummary = [selfSummary, ...triggerSummaries].filter(Boolean).join(' • ');
          const extraDamageNote =
            extraPlayerDamage > 0
              ? `\n\n⚡ Board Spell Triggers: Also take ${extraPlayerDamage} extra damage from active enemy permanents!`
              : '';

          queuedPrompts.push({
            id: nextId('prompt'),
            cardName: card.name,
            category: card.spellCategory ?? 'Boss Spell',
            rulesText: `${card.rulesText}${extraDamageNote}`,
            bossEffectSummary: combinedSummary || undefined,
            artUrl: getCardArtUrl(card.id, activeEncounterId),
          });
          appendLog('spell', `${activeEncounter.name} cast ${card.name}!`);
        } else {
          const perm = createPermanentFromCard(card);
          workingPerms.push(perm);
          const effectSummary = card.bossEffect
            ? applyBossSelfEffect(card.bossEffect, workingPerms, workingHp)
            : undefined;

          if (card.etbPrompt) {
            queuedPrompts.push({
              id: nextId('prompt'),
              cardName: `${card.name} (Enters Battlefield)`,
              category: 'Battlefield Trigger',
              rulesText: card.etbPrompt,
              bossEffectSummary: effectSummary || undefined,
              artUrl: getCardArtUrl(card.id, activeEncounterId),
            });
          }
          appendLog('boss', `${activeEncounter.name} deployed ${card.name} (Tier ${card.tier}).`);
        }

        setLibrary([...workingLib]);
        setGraveyard([...workingGrave]);
        setBossHp(workingHp.value);
        setMaxBossHp((m) => Math.max(m, workingHp.value));
        setPermanents([...workingPerms]);

        await delay(360);
        if (runSessionRef.current !== sessionToken) return;
      }
    }

    // 3. Resolve Non-Creature Spells / ETB Prompts, or pause for Pre-Combat Priority
    if (queuedPrompts.length > 0) {
      setTurnPhase('Resolving Spells');
      setSpellQueue(queuedPrompts);
    } else {
      pauseBeforeCombat(sessionToken);
    }
  };

  const handleProceedToCombat = () => {
    if (!isAwaitingCombat || isBossTurnRunning || outcome || isBlessingModalOpen) return;
    void enterCombatStep(permanentsRef.current, runSessionRef.current);
  };

  const handleResolveCurrentSpell = () => {
    const [current, ...remaining] = spellQueue;
    if (current) {
      appendLog('spell', `Resolved prompt: ${current.cardName}.`);
    }
    setSpellQueue(remaining);

    if (remaining.length === 0) {
      pauseBeforeCombat(runSessionRef.current);
    }
  };

  const handleCounterSpellWithWard = () => {
    const [current, ...remaining] = spellQueue;
    if (current) {
      setTemporalWardUsed(true);
      appendLog('player', `Countered "${current.cardName}" using Temporal Ward blessing!`);
    }
    setSpellQueue(remaining);

    if (remaining.length === 0) {
      pauseBeforeCombat(runSessionRef.current);
    }
  };

  /* ============================================================================
     Player Combat Step Handlers (Attacking the Boss)
     ============================================================================ */
  const handleOpenPlayerCombat = () => {
    if (isBossTurnRunning || isAwaitingCombat || outcome || isBlessingModalOpen) return;

    const untappedBlockers: PotentialBlockerState[] = permanents
      .filter((p) => (p.kind === 'creature' || p.kind === 'token-creature') && !p.tapped)
      .map((p) => {
        const stats = computeEffectiveStats(p, permanents, powerLevel);
        return {
          instanceId: p.instanceId,
          name: p.name,
          typeLine: p.typeLine,
          artUrl: getCardArtUrl(p.templateId, activeEncounterId),
          effectivePower: stats.power,
          effectiveToughness: stats.toughness,
          keywords: stats.keywords,
          blocking: false,
          diesInCombat: false,
        };
      });

    setPlayerCombatBlockers(untappedBlockers);
    setIsPlayerCombatOpen(true);
  };

  const handleTogglePlayerCombatBlocking = (instanceId: string) => {
    setPlayerCombatBlockers((prev) =>
      prev.map((b) =>
        b.instanceId === instanceId
          ? { ...b, blocking: !b.blocking, diesInCombat: !b.blocking ? b.diesInCombat : false }
          : b
      )
    );
  };

  const handleTogglePlayerCombatBlockerDies = (instanceId: string) => {
    setPlayerCombatBlockers((prev) =>
      prev.map((b) =>
        b.instanceId === instanceId ? { ...b, diesInCombat: !b.diesInCombat } : b
      )
    );
  };

  const handleConfirmPlayerCombat = (bossDamage: number, applyBossLifelink: boolean) => {
    const deadIds = new Set(
      playerCombatBlockers.filter((b) => b.blocking && b.diesInCombat).map((b) => b.instanceId)
    );
    const lifelinkGain = applyBossLifelink
      ? playerCombatBlockers.reduce(
          (sum, b) => (b.blocking && b.keywords.includes('Lifelink') ? sum + b.effectivePower : sum),
          0
        )
      : 0;

    if (bossDamage > 0 || deadIds.size > 0 || lifelinkGain > 0) {
      pushUndoSnapshot();
    }

    if (deadIds.size > 0) {
      const deadTemplates: EncounterCardTemplate[] = [];
      setPermanents((prev) =>
        prev.filter((p) => {
          if (!deadIds.has(p.instanceId)) return true;
          if (p.kind === 'creature') {
            const tmpl = activeEncounter.cards.find((c) => c.id === p.templateId);
            if (tmpl) deadTemplates.push(tmpl);
          }
          return false;
        })
      );
      if (deadTemplates.length > 0) {
        setGraveyard((prev) => [...deadTemplates, ...prev]);
      }
    }

    const netBossHpDelta = lifelinkGain - bossDamage;
    if (netBossHpDelta !== 0) {
      setBossHp((prev) => Math.max(0, prev + netBossHpDelta));
      if (netBossHpDelta > 0) {
        setMaxBossHp((m) => Math.max(m, bossHp + netBossHpDelta));
        triggerBossAnim('heal');
      } else {
        triggerBossAnim('hit');
      }
    }

    const parts: string[] = [];
    if (bossDamage > 0) parts.push(`Dealt ${bossDamage} combat damage to Boss`);
    if (deadIds.size > 0) {
      parts.push(`killed ${deadIds.size} enemy ${deadIds.size === 1 ? 'blocker' : 'blockers'}`);
    }
    if (lifelinkGain > 0) parts.push(`Boss healed +${lifelinkGain} HP from Lifelink`);
    if (parts.length > 0) {
      appendLog('combat', `Your Combat: ${parts.join(' • ')}.`);
    }

    setIsPlayerCombatOpen(false);
    setPlayerCombatBlockers([]);
  };

  /* ============================================================================
     Combat Resolution Handlers
     ============================================================================ */
  const handleToggleCombatBlocked = (instanceId: string) => {
    setCombatAttackers((prev) =>
      prev.map((a) =>
        a.instanceId === instanceId
          ? {
              ...a,
              blocked: !a.blocked,
              diesInCombat: !a.blocked ? a.diesInCombat : false,
              trampleOverflow: 0,
            }
          : a
      )
    );
  };

  const handleToggleCombatDies = (instanceId: string) => {
    setCombatAttackers((prev) =>
      prev.map((a) =>
        a.instanceId === instanceId ? { ...a, diesInCombat: !a.diesInCombat } : a
      )
    );
  };

  const handleChangeCombatTrample = (instanceId: string, delta: number) => {
    setCombatAttackers((prev) =>
      prev.map((a) =>
        a.instanceId === instanceId
          ? {
              ...a,
              trampleOverflow: Math.min(
                a.effectivePower,
                Math.max(0, a.trampleOverflow + delta)
              ),
            }
          : a
      )
    );
  };

  const handleBlockAllCombat = (blocked: boolean) => {
    setCombatAttackers((prev) =>
      prev.map((a) => ({
        ...a,
        blocked,
        diesInCombat: blocked ? a.diesInCombat : false,
        trampleOverflow: 0,
      }))
    );
  };

  const handleConfirmCombat = (applyDamageToPlayer: boolean, applyBossLifelink: boolean) => {
    const hasBulwark = activeBlessings.some((b) => b.id === 'sunforged-bulwark');

    const rawDamage = combatAttackers.reduce((sum, atk) => {
      if (!atk.blocked) return sum + atk.effectivePower;
      if (atk.keywords.includes('Trample')) return sum + atk.trampleOverflow;
      return sum;
    }, 0);

    const finalDamage = hasBulwark && rawDamage > 0 ? Math.max(0, rawDamage - 1) : rawDamage;

    const lifelinkGain = applyBossLifelink
      ? combatAttackers.reduce(
          (sum, atk) =>
            atk.keywords.includes('Lifelink') ? sum + atk.effectivePower : sum,
          0
        )
      : 0;

    // Remove attackers marked as dying in combat
    const deadIds = new Set(
      combatAttackers.filter((a) => a.blocked && a.diesInCombat).map((a) => a.instanceId)
    );

    if (deadIds.size > 0) {
      const deadTemplates: EncounterCardTemplate[] = [];
      setPermanents((prev) =>
        prev.filter((p) => {
          if (!deadIds.has(p.instanceId)) return true;
          if (p.kind === 'creature') {
            const tmpl = activeEncounter.cards.find((c) => c.id === p.templateId);
            if (tmpl) deadTemplates.push(tmpl);
          }
          return false;
        })
      );
      if (deadTemplates.length > 0) {
        setGraveyard((prev) => [...deadTemplates, ...prev]);
      }
    }

    if (applyDamageToPlayer && finalDamage > 0) {
      setPlayerLife((prev) => prev - finalDamage);
      triggerPlayerAnim('hit');
    }

    if (lifelinkGain > 0) {
      setBossHp((prev) => prev + lifelinkGain);
      setMaxBossHp((m) => Math.max(m, bossHp + lifelinkGain));
      triggerBossAnim('heal');
    }

    const parts: string[] = [];
    if (applyDamageToPlayer) {
      parts.push(`Player took ${finalDamage} combat damage`);
    } else {
      parts.push('Combat damage skipped/handled manually');
    }
    if (deadIds.size > 0) {
      parts.push(`${deadIds.size} enemy ${deadIds.size === 1 ? 'attacker' : 'attackers'} died`);
    }
    if (lifelinkGain > 0) {
      parts.push(`Boss gained +${lifelinkGain} HP from Lifelink`);
    }

    const nextTurnNumber = turn + 1;
    appendLog('combat', `${parts.join(' • ')}. Your Turn ${nextTurnNumber}!`);

    // Clear end-of-turn Prowess & Overrun/Warcry bonuses when returning to player turn
    setPermanents((prev) =>
      prev.map((p) => ({ ...p, tempBonus: 0, tempPowerOnly: 0, tempKeyword: undefined }))
    );
    setIsCombatModalOpen(false);
    setCombatAttackers([]);
    setTurn(nextTurnNumber);
    setTurnPhase(null);
    setIsBossTurnRunning(false);
    announceYourTurn(
      nextTurnNumber,
      'Boss turn complete! Untap your physical permanents, draw, and respond.'
    );
  };

  /* ============================================================================
     Derived Board Metrics
     ============================================================================ */
  const creaturesOnBoard = useMemo(
    () => permanents.filter((p) => p.kind === 'creature' || p.kind === 'token-creature'),
    [permanents]
  );

  const relicsOnBoard = useMemo(
    () => permanents.filter((p) => p.kind === 'artifact' || p.kind === 'enchantment'),
    [permanents]
  );

  const totalEnemyPower = useMemo(
    () =>
      creaturesOnBoard.reduce(
        (sum, c) => sum + computeEffectiveStats(c, permanents, powerLevel).power,
        0
      ),
    [creaturesOnBoard, permanents, powerLevel]
  );

  const eligibleAttackersCount = useMemo(
    () =>
      creaturesOnBoard.filter((c) => {
        if (c.tapped) return false;
        const stats = computeEffectiveStats(c, permanents, powerLevel);
        const canAttack = !c.summoningSick || stats.keywords.includes('Haste');
        return canAttack && stats.power > 0;
      }).length,
    [creaturesOnBoard, permanents, powerLevel]
  );

  const unlockedTier = getUnlockedTier(activeEncounter, turn, powerLevel, riftBonus);
  const canUseTemporalWard =
    activeBlessings.some((b) => b.id === 'temporal-ward') && !temporalWardUsed;

  if (screen === 'setup') {
    return (
      <>
        <SetupScreen
          selectedEncounterId={selectedEncounterId}
          onSelectEncounter={setSelectedEncounterId}
          powerLevel={powerLevel}
          onChangePowerLevel={setPowerLevel}
          gameMode={gameMode}
          onChangeGameMode={setGameMode}
          startingPlayerLife={startingLifePreset}
          onChangeStartingLife={setStartingLifePreset}
          onStartGame={handleStartFromSetup}
          onOpenHowToPlay={() => setIsHowToPlayOpen(true)}
          latestAutosave={saveSlots.autosave}
          hasAnySavedSlot={hasAnySavedSlot}
          onResumeAutosave={() => handleLoadFromSlot('autosave')}
          onOpenSaveLoad={() => setIsSaveLoadOpen(true)}
        />
        <HowToPlayModal isOpen={isHowToPlayOpen} onClose={() => setIsHowToPlayOpen(false)} />
        <SaveLoadModal
          isOpen={isSaveLoadOpen}
          canSaveCurrent={false}
          slots={saveSlots}
          onClose={() => setIsSaveLoadOpen(false)}
          onSaveSlot={handleSaveToSlot}
          onLoadSlot={handleLoadFromSlot}
          onDeleteSlot={handleDeleteSlot}
          onImportSnapshot={restoreSnapshot}
          onExportCurrent={() => saveSlots.autosave}
        />
      </>
    );
  }

  const hpPercentage = Math.min(100, Math.max(0, Math.round((bossHp / Math.max(1, maxBossHp)) * 100)));

  return (
    <div className="min-h-svh flex flex-col justify-between bg-[#090b10] text-slate-100">
      {/* ========================================================================
          ZONE 1: TOP BAR (BOSS ZONE)
         ======================================================================== */}
      <header className="border-b border-amber-500/25 bg-gradient-to-b from-[#141925] to-[#0e121b] px-3 py-3 sm:px-6 shadow-lg">
        <div className="max-w-[1600px] mx-auto flex flex-wrap items-center justify-between gap-3">
          {/* Boss Identity & Turn Info */}
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => {
                runSessionRef.current += 1;
                setScreen('setup');
              }}
              title="Exit to Encounter Setup"
              className="p-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700/80 text-slate-300 hover:text-amber-200 transition-colors cursor-pointer shrink-0"
              aria-label="Exit to Encounter Setup"
            >
              <LogOut className="w-4 h-4" aria-hidden="true" />
            </button>

            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                {gameMode === 'gauntlet' && (
                  <span className="text-[11px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-400/40 flex items-center gap-1">
                    <Crown className="w-3 h-3" aria-hidden="true" />
                    Stage {gauntletStageIdx + 1}/3
                  </span>
                )}
                <span className="text-[11px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700">
                  Power {powerLevel}
                </span>
                <span className="text-[11px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-slate-800 text-amber-200 border border-slate-700">
                  Turn {turn} • Tier {unlockedTier === 1 ? 'I' : unlockedTier === 2 ? 'II' : 'III'}
                </span>
              </div>
              <h1 className="text-lg sm:text-2xl font-extrabold text-amber-100 truncate mt-0.5">
                {activeEncounter.name}
              </h1>
            </div>
          </div>

          {/* Boss HP Readout & Big One-Hand Adjustment Buttons */}
          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            <div
              className={`px-4 py-2 rounded-xl bg-slate-950/90 border border-amber-500/35 min-w-36 relative overflow-hidden ${
                bossAnim === 'hit'
                  ? 'animate-hit-shake border-rose-500'
                  : bossAnim === 'heal'
                  ? 'animate-heal-pulse border-emerald-400'
                  : ''
              }`}
            >
              {/* Subtle HP Progress Bar */}
              <div
                className="absolute inset-y-0 left-0 bg-gradient-to-r from-rose-900/40 to-amber-700/25 transition-all duration-300 pointer-events-none"
                style={{ width: `${hpPercentage}%` }}
              />
              <div className="relative flex items-baseline justify-between gap-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-amber-300/85">
                  Boss HP
                </span>
                <span className="text-2xl sm:text-3xl font-extrabold tabular-nums text-slate-50">
                  {bossHp}
                </span>
              </div>
            </div>

            {/* Big One-Hand HP Buttons: -5, -1, +1, Custom */}
            <div className="flex items-center gap-1.5" role="group" aria-label="Boss HP controls">
              <button
                type="button"
                disabled={isBossTurnRunning}
                onClick={() => adjustBossHp(-5)}
                className="h-12 px-3.5 sm:px-4 rounded-xl bg-rose-950/85 hover:bg-rose-900 active:scale-95 border border-rose-500/45 text-rose-100 font-extrabold text-base tabular-nums transition-all cursor-pointer disabled:opacity-50"
              >
                -5
              </button>
              <button
                type="button"
                disabled={isBossTurnRunning}
                onClick={() => adjustBossHp(-1)}
                className="h-12 px-3.5 sm:px-4 rounded-xl bg-rose-950/85 hover:bg-rose-900 active:scale-95 border border-rose-500/45 text-rose-100 font-extrabold text-base tabular-nums transition-all cursor-pointer disabled:opacity-50"
              >
                -1
              </button>
              <button
                type="button"
                disabled={isBossTurnRunning}
                onClick={() => adjustBossHp(1)}
                className="h-12 px-3.5 sm:px-4 rounded-xl bg-emerald-950/80 hover:bg-emerald-900 active:scale-95 border border-emerald-500/45 text-emerald-100 font-extrabold text-base tabular-nums transition-all cursor-pointer disabled:opacity-50"
              >
                +1
              </button>
              <button
                type="button"
                disabled={isBossTurnRunning}
                onClick={() => setCustomModalMode('boss-hp')}
                className="h-12 px-3 sm:px-3.5 rounded-xl bg-slate-800/95 hover:bg-slate-700 active:scale-95 border border-slate-700 text-slate-200 font-bold text-xs sm:text-sm flex items-center gap-1.5 transition-all cursor-pointer disabled:opacity-50"
              >
                <SlidersHorizontal className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
                Custom
              </button>
            </div>
          </div>

          {/* Boss Library / Mill & Event Log Drawer Trigger */}
          <div className="flex items-center gap-2">
            <div className="flex items-center rounded-xl border border-sky-500/35 bg-slate-950/85 overflow-hidden">
              <div className="px-3 py-1.5 border-r border-slate-800">
                <div className="text-[10px] font-bold uppercase tracking-wider text-sky-300/80 flex items-center gap-1">
                  <BookOpen className="w-3 h-3" aria-hidden="true" />
                  Library
                </div>
                <div className="text-lg font-extrabold tabular-nums text-slate-100 leading-tight">
                  {library.length}
                </div>
              </div>

              <button
                type="button"
                disabled={isBossTurnRunning || library.length === 0}
                onClick={() => millBossLibrary(1)}
                title="Mill 1 card from Boss Library"
                className="h-12 px-3 bg-sky-950/70 hover:bg-sky-900 text-sky-100 font-extrabold text-xs sm:text-sm border-r border-slate-800 transition-colors cursor-pointer disabled:opacity-40"
              >
                Mill 1
              </button>
              <button
                type="button"
                disabled={isBossTurnRunning || library.length === 0}
                onClick={() => setCustomModalMode('mill')}
                title="Mill multiple cards"
                className="h-12 px-2.5 bg-sky-950/40 hover:bg-sky-900/80 text-sky-300 font-bold text-xs transition-colors cursor-pointer disabled:opacity-40"
                aria-label="Mill custom amount"
              >
                <Layers className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => setIsSaveLoadOpen(true)}
              title="Save or Restore Match"
              aria-label="Save or Restore Match"
              className="h-12 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700/90 text-slate-200 hover:text-emerald-200 font-bold text-xs sm:text-sm flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Save className="w-4 h-4 text-emerald-400" aria-hidden="true" />
              <span className="hidden xl:inline">Save</span>
            </button>

            <button
              type="button"
              onClick={() => setIsAiChoiceOpen(true)}
              title="Ask AI to make a choice (e.g. Lost in Space, Rhystic Study)"
              aria-label="AI Choice Oracle"
              className="h-12 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700/90 text-slate-200 hover:text-amber-200 font-bold text-xs sm:text-sm flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Scale className="w-4 h-4 text-sky-400" aria-hidden="true" />
              <span className="hidden md:inline">AI Choice</span>
            </button>

            <button
              type="button"
              onClick={() => setIsHowToPlayOpen(true)}
              title="How to Play guide"
              aria-label="How to Play guide"
              className="h-12 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700/90 text-slate-200 hover:text-amber-200 font-bold text-xs sm:text-sm flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <HelpCircle className="w-4 h-4 text-amber-400" aria-hidden="true" />
              <span className="hidden md:inline">Rules</span>
            </button>

            <button
              type="button"
              onClick={() => setIsLogDrawerOpen(true)}
              aria-expanded={isLogDrawerOpen}
              aria-controls="event-log-drawer"
              className="h-12 px-3.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700/90 text-slate-200 font-bold text-xs sm:text-sm flex items-center gap-2 transition-colors cursor-pointer"
            >
              <ScrollText className="w-4 h-4 text-amber-400" aria-hidden="true" />
              <span className="hidden sm:inline">Log</span>
              <span className="px-1.5 py-0.5 rounded bg-slate-800 text-[11px] text-amber-300 tabular-nums">
                {logs.length}
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* ========================================================================
          CENTER BATTLEFIELD (ENEMY PERMANENTS)
         ======================================================================== */}
      <main
        className={`flex-1 max-w-[1600px] w-full mx-auto px-3 py-4 sm:px-6 flex flex-col gap-4 ${
          isAttackLunging ? 'animate-attack-lunge' : ''
        }`}
      >
        {/* Battlefield Control & Status Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-800/80">
          <div className="flex items-center gap-3 flex-wrap">
            <h2 className="text-sm sm:text-base font-bold text-slate-200 tracking-wide uppercase flex items-center gap-2">
              <Swords className="w-4 h-4 text-amber-400" aria-hidden="true" />
              Enemy Battlefield
            </h2>
            <span className="text-xs px-2.5 py-1 rounded-md bg-slate-900 border border-slate-800 text-slate-300">
              Creatures: <strong className="text-amber-300">{creaturesOnBoard.length}</strong> • Total Power:{' '}
              <strong className="text-rose-300">{totalEnemyPower}</strong>
            </span>
            {activeEncounter.id === 'eldrazi-incursion' && (
              <span className="text-xs px-2.5 py-1 rounded-md bg-violet-950/60 border border-violet-500/35 text-violet-200">
                Rift Acceleration: <strong>+{riftBonus}</strong>
              </span>
            )}
          </div>

          {/* Live Turn Ownership / Boss Turn Phase Indicator */}
          {turnPhase ? (
            <div
              role="status"
              aria-live="polite"
              className={`inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-extrabold uppercase tracking-widest ${
                isAwaitingCombat
                  ? 'bg-rose-500/20 border border-rose-400/60 text-rose-200'
                  : 'bg-amber-500/20 border border-amber-400/50 text-amber-200 animate-pulse'
              }`}
            >
              <Flame className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
              Boss Turn: {turnPhase}
            </div>
          ) : (
            <div
              role="status"
              aria-live="polite"
              className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-emerald-500/15 border border-emerald-400/55 text-emerald-200 text-xs font-extrabold uppercase tracking-widest shadow-[0_0_16px_rgba(16,185,129,0.2)]"
            >
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" aria-hidden="true" />
              Your Turn • Turn {turn}
            </div>
          )}

          {/* Undo & Global Board Wipe */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={undoStack.length === 0 || isBossTurnRunning}
              onClick={handleUndo}
              className="px-3 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700/80 text-xs font-bold text-slate-300 flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-40"
            >
              <Undo2 className="w-3.5 h-3.5" aria-hidden="true" />
              Undo
            </button>

            <button
              type="button"
              disabled={creaturesOnBoard.length === 0 || isBossTurnRunning}
              onClick={handleBoardWipe}
              className="px-3.5 py-2 rounded-lg bg-rose-950/75 hover:bg-rose-900 border border-rose-500/45 text-xs font-extrabold text-rose-100 flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-40"
            >
              <Trash2 className="w-3.5 h-3.5 text-rose-400" aria-hidden="true" />
              Board Wipe
            </button>
          </div>
        </div>

        {/* Brief "Your Turn!" Handoff Banner when AI Turn Finishes */}
        {yourTurnNotice && !turnPhase && (
          <div
            role="status"
            aria-live="polite"
            className="p-3.5 sm:px-5 rounded-xl border border-emerald-400/60 bg-gradient-to-r from-emerald-950/60 via-[#122026] to-amber-950/35 flex items-center justify-between gap-3 shadow-[0_0_26px_rgba(16,185,129,0.22)] animate-card-flip"
          >
            <div className="flex items-center gap-3">
              <div className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping shrink-0" aria-hidden="true" />
              <div>
                <div className="text-xs sm:text-sm font-extrabold uppercase tracking-wider text-emerald-200">
                  AI Turn Over — Your Turn (Turn {yourTurnNotice.turn})
                </div>
                <p className="text-xs text-slate-200/90 mt-0.5">{yourTurnNotice.detail}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setYourTurnNotice(null)}
              className="px-3 py-1.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/40 text-emerald-100 font-bold text-xs shrink-0 cursor-pointer"
            >
              Got it
            </button>
          </div>
        )}

        {/* Pre-Combat Priority Banner (allows reading newly played cards & instant-speed responses) */}
        {isAwaitingCombat && (
          <div className="p-3.5 sm:px-5 rounded-xl border border-amber-400/55 bg-gradient-to-r from-amber-950/45 via-[#181726] to-rose-950/45 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-[0_0_24px_rgba(245,158,11,0.18)]">
            <div className="space-y-0.5">
              <div className="text-xs sm:text-sm font-extrabold uppercase tracking-wider text-amber-200 flex items-center gap-2">
                <Swords className="w-4 h-4 text-rose-400" aria-hidden="true" />
                Beginning of Combat — Inspect Board & Cast Instants
              </div>
              <p className="text-xs text-slate-300">
                Review any <span className="px-1.5 py-0.5 rounded bg-amber-400 text-slate-950 font-extrabold text-[10px]">NEW</span> permanents below. You can tap any card to Destroy, Exile, Bounce, Tap, or Stun before attackers are declared.
              </p>
            </div>
            <button
              type="button"
              onClick={handleProceedToCombat}
              className="w-full sm:w-auto shrink-0 px-5 py-2.5 rounded-xl bg-gradient-to-r from-rose-500 to-amber-500 hover:from-rose-400 hover:to-amber-400 text-slate-950 font-extrabold text-xs sm:text-sm tracking-wide shadow-[0_0_20px_rgba(244,63,94,0.35)] transition-all cursor-pointer"
            >
              {eligibleAttackersCount > 0
                ? `Proceed to Boss Combat (${eligibleAttackersCount} ${
                    eligibleAttackersCount === 1 ? 'Attacker' : 'Attackers'
                  }) →`
                : 'Finish Boss Turn (No Attackers) →'}
            </button>
          </div>
        )}

        {/* Empty Battlefield State */}
        {permanents.length === 0 ? (
          <div className="flex-1 min-h-56 rounded-2xl border border-dashed border-slate-800 bg-slate-950/35 flex flex-col items-center justify-center p-8 text-center">
            <div className="w-12 h-12 rounded-full bg-slate-900 border border-slate-800 flex items-center justify-center text-amber-400/70 mb-3">
              <Sparkles className="w-6 h-6" aria-hidden="true" />
            </div>
            <p className="text-base font-bold text-slate-300">
              The Enemy Battlefield Is Clear
            </p>
            <p className="text-xs sm:text-sm text-slate-500 max-w-md mt-1">
              Play your physical turn on your desk—deploy lands, cast spells, or attack the Boss. When ready, tap{' '}
              <strong className="text-amber-300">End My Turn / Run Boss Turn</strong> below.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Relics Strip (Artifacts & Enchantments) */}
            {relicsOnBoard.length > 0 && (
              <section aria-label="Enemy artifacts and enchantments" className="space-y-2">
                <div className="text-[11px] font-bold uppercase tracking-widest text-amber-300/80">
                  Active Boss Relics & Engines ({relicsOnBoard.length})
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
                  {relicsOnBoard.map((relic) => (
                    <PermanentTile
                      key={relic.instanceId}
                      permanent={relic}
                      allPermanents={permanents}
                      encounterId={activeEncounterId}
                      powerLevel={powerLevel}
                      disabled={isBossTurnRunning}
                      onToggleTap={handleToggleTap}
                      onAddCounter={handleAddCounter}
                      onAddStunCounter={handleAddStunCounter}
                      onDestroy={handleDestroyPermanent}
                      onExile={handleExilePermanent}
                      onBounce={handleBouncePermanent}
                    />
                  ))}
                </div>
              </section>
            )}

            {/* Creatures Grid */}
            {creaturesOnBoard.length > 0 && (
              <section aria-label="Enemy creatures" className="space-y-2">
                {relicsOnBoard.length > 0 && (
                  <div className="text-[11px] font-bold uppercase tracking-widest text-slate-400">
                    Enemy Creatures ({creaturesOnBoard.length})
                  </div>
                )}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
                  {creaturesOnBoard.map((creature) => (
                    <PermanentTile
                      key={creature.instanceId}
                      permanent={creature}
                      allPermanents={permanents}
                      encounterId={activeEncounterId}
                      powerLevel={powerLevel}
                      disabled={isBossTurnRunning}
                      onToggleTap={handleToggleTap}
                      onAddCounter={handleAddCounter}
                      onAddStunCounter={handleAddStunCounter}
                      onDestroy={handleDestroyPermanent}
                      onExile={handleExilePermanent}
                      onBounce={handleBouncePermanent}
                    />
                  ))}
                </div>
              </section>
            )}
          </div>
        )}
      </main>

      {/* ========================================================================
          ZONE 2: PLAYER UTILITY BAR (BOTTOM)
         ======================================================================== */}
      <footer className="border-t border-amber-500/25 bg-gradient-to-t from-[#131824] to-[#0e121b] px-3 py-3 sm:px-6 shadow-[0_-10px_30px_rgba(0,0,0,0.5)]">
        <div className="max-w-[1600px] mx-auto flex flex-wrap items-center justify-between gap-3">
          {/* Player Life Tracker */}
          <div className="flex flex-wrap items-center gap-2.5">
            <div
              className={`flex items-center gap-3 px-4 py-2 rounded-xl bg-slate-950/90 border border-slate-700/90 ${
                playerAnim === 'hit'
                  ? 'animate-hit-shake border-rose-500'
                  : playerAnim === 'heal'
                  ? 'animate-heal-pulse border-emerald-400'
                  : ''
              }`}
            >
              <Heart
                className={`w-5 h-5 ${
                  playerLife <= 5 ? 'text-rose-500 animate-pulse' : 'text-emerald-400'
                }`}
                aria-hidden="true"
              />
              <div>
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Your Life
                </div>
                <div
                  className={`text-2xl font-extrabold tabular-nums leading-none ${
                    playerLife <= 0 ? 'text-rose-400' : 'text-slate-100'
                  }`}
                >
                  {playerLife}
                </div>
              </div>
            </div>

            {/* Quick Life Stepper Buttons */}
            <div className="flex items-center gap-1.5" role="group" aria-label="Player life controls">
              <button
                type="button"
                onClick={() => adjustPlayerLife(-5)}
                className="h-11 px-3 rounded-xl bg-slate-900 hover:bg-rose-950 border border-slate-700/90 hover:border-rose-500/40 text-rose-200 font-bold text-sm tabular-nums cursor-pointer"
              >
                -5
              </button>
              <button
                type="button"
                onClick={() => adjustPlayerLife(-1)}
                aria-label="Decrease player life by 1"
                className="h-11 w-11 rounded-xl bg-slate-900 hover:bg-rose-950 border border-slate-700/90 hover:border-rose-500/40 text-rose-200 font-bold flex items-center justify-center cursor-pointer"
              >
                <Minus className="w-4 h-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => adjustPlayerLife(1)}
                aria-label="Increase player life by 1"
                className="h-11 w-11 rounded-xl bg-slate-900 hover:bg-emerald-950 border border-slate-700/90 hover:border-emerald-500/40 text-emerald-200 font-bold flex items-center justify-center cursor-pointer"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => adjustPlayerLife(5)}
                className="h-11 px-3 rounded-xl bg-slate-900 hover:bg-emerald-950 border border-slate-700/90 hover:border-emerald-500/40 text-emerald-200 font-bold text-sm tabular-nums cursor-pointer"
              >
                +5
              </button>
            </div>

            {/* 20 / 40 Toggle */}
            <div className="inline-flex rounded-lg p-0.5 bg-slate-950 border border-slate-800 text-[11px]">
              {([20, 40] as const).map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => toggleFormatStartingLife(preset)}
                  title={`Reset life tracker to ${preset}`}
                  className={`px-2 py-1 rounded-md font-bold cursor-pointer ${
                    startingLifePreset === preset
                      ? 'bg-slate-800 text-amber-300'
                      : 'text-slate-500 hover:text-slate-300'
                  }`}
                >
                  {preset}
                </button>
              ))}
            </div>

            {/* Non-forced 0-life Defeat button ("Trust the Pilot" for Platinum Angel effects) */}
            {playerLife <= 0 && (
              <button
                type="button"
                onClick={() => setOutcome('defeat')}
                className="px-3 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-extrabold text-xs flex items-center gap-1.5 shadow-md cursor-pointer"
              >
                <AlertCircle className="w-3.5 h-3.5" aria-hidden="true" />
                At {playerLife} Life — Accept Defeat
              </button>
            )}
          </div>

          {/* Center: Active Digital Blessings (Gauntlet) OR Live Event Ticker */}
          <div className="flex-1 min-w-60 max-w-xl">
            {activeBlessings.length > 0 ? (
              <div className="flex flex-wrap items-center gap-2">
                {activeBlessings.map((b) => {
                  const isSpentWard = b.id === 'temporal-ward' && temporalWardUsed;
                  return (
                    <div
                      key={b.id}
                      title={b.description}
                      className={`px-3 py-1.5 rounded-lg border text-xs flex items-center gap-2 ${
                        isSpentWard
                          ? 'bg-slate-900/70 border-slate-800 text-slate-500 line-through'
                          : 'bg-amber-950/40 border-amber-500/40 text-amber-100'
                      }`}
                    >
                      <BlessingIcon icon={b.icon} className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                      <div>
                        <span className="font-bold text-amber-300">{b.name}:</span>{' '}
                        <span className="text-slate-300 hidden xl:inline">{b.description}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              logs[0] && (
                <button
                  type="button"
                  onClick={() => setIsLogDrawerOpen(true)}
                  className="w-full text-left px-3.5 py-2 rounded-lg bg-slate-950/75 hover:bg-slate-900 border border-slate-800/90 text-xs text-slate-300 truncate flex items-center gap-2 cursor-pointer"
                >
                  <span className="text-[10px] font-extrabold uppercase tracking-wider px-1.5 py-0.5 rounded bg-slate-800 text-amber-300 shrink-0">
                    Latest
                  </span>
                  <span className="truncate">{logs[0].text}</span>
                </button>
              )
            )}
          </div>

          {/* Prominent Attack Boss & End My Turn / Proceed to Combat CTAs */}
          {isAwaitingCombat ? (
            <button
              type="button"
              onClick={handleProceedToCombat}
              className="w-full sm:w-auto px-6 py-3.5 rounded-xl bg-gradient-to-r from-rose-500 via-amber-500 to-amber-400 hover:from-rose-400 hover:to-amber-300 text-slate-950 font-extrabold text-sm sm:text-base tracking-wide shadow-[0_0_26px_rgba(244,63,94,0.4)] active:scale-[0.99] transition-all flex items-center justify-center gap-2.5 cursor-pointer"
            >
              <Swords className="w-5 h-5" aria-hidden="true" />
              {eligibleAttackersCount > 0
                ? `Proceed to Boss Combat (${eligibleAttackersCount})`
                : 'Finish Boss Turn (No Attackers)'}
            </button>
          ) : (
            <div className="w-full sm:w-auto flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
              <button
                type="button"
                disabled={isBossTurnRunning}
                onClick={handleOpenPlayerCombat}
                className="px-5 py-3.5 rounded-xl bg-rose-950/85 hover:bg-rose-900 disabled:opacity-40 border border-rose-500/50 text-rose-100 font-extrabold text-sm tracking-wide active:scale-[0.99] transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <Swords className="w-4 h-4 text-rose-300" aria-hidden="true" />
                Attack Boss
              </button>

              <button
                type="button"
                disabled={isBossTurnRunning}
                onClick={handleRunBossTurn}
                className="px-6 py-3.5 rounded-xl bg-gradient-to-r from-amber-500 via-amber-400 to-amber-500 hover:from-amber-400 hover:to-amber-300 disabled:from-slate-800 disabled:to-slate-800 disabled:text-slate-400 text-slate-950 font-extrabold text-sm sm:text-base tracking-wide shadow-[0_0_25px_rgba(245,158,11,0.38)] active:scale-[0.99] transition-all flex items-center justify-center gap-2.5 cursor-pointer"
              >
                <Flame className="w-5 h-5" aria-hidden="true" />
                {isBossTurnRunning
                  ? `Running Boss Turn (${turnPhase ?? '...'})`
                  : 'End My Turn / Run Boss Turn'}
              </button>
            </div>
          )}
        </div>
      </footer>

      {/* ========================================================================
          MODALS & SLIDE-OUT EVENT LOG DRAWER
         ======================================================================== */}
      <EventLogDrawer
        isOpen={isLogDrawerOpen}
        onClose={() => setIsLogDrawerOpen(false)}
        logs={logs}
        graveyardCount={graveyard.length}
        exileCount={exile.length}
        onClearLogs={() =>
          setLogs((prev) => (prev.length > 0 ? [prev[0]] : []))
        }
      />

      <SpellPromptModal
        prompt={spellQueue[0] ?? null}
        queueLength={spellQueue.length}
        canUseTemporalWard={canUseTemporalWard}
        onCounterWithWard={handleCounterSpellWithWard}
        onResolve={handleResolveCurrentSpell}
      />

      <CombatPromptModal
        isOpen={isCombatModalOpen}
        attackers={combatAttackers}
        hasBulwarkBlessing={activeBlessings.some((b) => b.id === 'sunforged-bulwark')}
        onToggleBlocked={handleToggleCombatBlocked}
        onToggleDies={handleToggleCombatDies}
        onChangeTrample={handleChangeCombatTrample}
        onBlockAll={handleBlockAllCombat}
        onConfirmCombat={handleConfirmCombat}
      />

      <PlayerCombatModal
        isOpen={isPlayerCombatOpen}
        bossName={activeEncounter.name}
        currentBossHp={bossHp}
        potentialBlockers={playerCombatBlockers}
        onToggleBlocking={handleTogglePlayerCombatBlocking}
        onToggleBlockerDies={handleTogglePlayerCombatBlockerDies}
        onClose={() => setIsPlayerCombatOpen(false)}
        onConfirmPlayerCombat={handleConfirmPlayerCombat}
      />

      <CustomNumberModal
        mode={customModalMode}
        currentBossHp={bossHp}
        currentLibraryCount={library.length}
        onClose={() => setCustomModalMode(null)}
        onApplyBossHpDelta={adjustBossHp}
        onApplyMill={millBossLibrary}
      />

      <BlessingPickerModal
        isOpen={isBlessingModalOpen}
        completedStageNumber={gauntletStageIdx + 1}
        defeatedBossName={activeEncounter.name}
        nextBossName={
          getEncounterById(
            gauntletOrder[Math.min(gauntletOrder.length - 1, gauntletStageIdx + 1)]
          ).name
        }
        choices={blessingChoices}
        onSelectBlessing={handleSelectBlessing}
      />

      <OutcomeModal
        outcome={outcome}
        bossName={activeEncounter.name}
        isGauntlet={gameMode === 'gauntlet'}
        turnCount={turn}
        playerLife={playerLife}
        powerLevel={powerLevel}
        onPlayAgain={handleStartFromSetup}
        onReturnToSetup={() => setScreen('setup')}
      />

      <HowToPlayModal isOpen={isHowToPlayOpen} onClose={() => setIsHowToPlayOpen(false)} />

      <AiChoiceModal
        isOpen={isAiChoiceOpen}
        bossName={activeEncounter.name}
        bossHp={bossHp}
        maxBossHp={maxBossHp}
        powerLevel={powerLevel}
        permanents={permanents}
        onClose={() => setIsAiChoiceOpen(false)}
        onLogChoice={handleLogAiChoice}
        onMovePermanentToLibrary={handleMovePermanentToLibrary}
      />

      <SaveLoadModal
        isOpen={isSaveLoadOpen}
        canSaveCurrent={!isBossTurnRunning && !outcome}
        slots={saveSlots}
        onClose={() => setIsSaveLoadOpen(false)}
        onSaveSlot={handleSaveToSlot}
        onLoadSlot={handleLoadFromSlot}
        onDeleteSlot={handleDeleteSlot}
        onImportSnapshot={restoreSnapshot}
        onExportCurrent={() => buildCurrentSnapshot()}
      />
    </div>
  );
}
