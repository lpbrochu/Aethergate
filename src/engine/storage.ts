import {
  BattlefieldPermanent,
  CombatAttackerState,
  DeckCard,
  DigitalBlessing,
  EncounterCardTemplate,
  EncounterId,
  GameMode,
  LogEntry,
  PendingSpellPrompt,
  TurnPhaseBanner,
} from '../types';

export interface SavedGameSnapshot {
  version: 1;
  savedAt: string;
  label?: string;
  selectedEncounterId: EncounterId;
  activeEncounterId: EncounterId;
  powerLevel: number;
  gameMode: GameMode;
  startingLifePreset: 20 | 40;
  gauntletOrder: EncounterId[];
  gauntletStageIdx: number;
  activeBlessings: DigitalBlessing[];
  temporalWardUsed: boolean;
  turn: number;
  bossHp: number;
  maxBossHp: number;
  playerLife: number;
  library: DeckCard[];
  graveyard: EncounterCardTemplate[];
  exile: EncounterCardTemplate[];
  permanents: BattlefieldPermanent[];
  riftBonus: number;
  isAwaitingCombat: boolean;
  turnPhase: TurnPhaseBanner;
  spellQueue: PendingSpellPrompt[];
  combatAttackers: CombatAttackerState[];
  isCombatModalOpen: boolean;
  logs: LogEntry[];
}

export type SaveSlotKey = 'autosave' | 'slot-1' | 'slot-2' | 'slot-3';

const STORAGE_PREFIX = 'aethergate_save_v1_';

function keyFor(slot: SaveSlotKey): string {
  return `${STORAGE_PREFIX}${slot}`;
}

export function isValidSnapshot(data: unknown): data is SavedGameSnapshot {
  if (!data || typeof data !== 'object') return false;
  const obj = data as Record<string, unknown>;
  return (
    obj.version === 1 &&
    typeof obj.activeEncounterId === 'string' &&
    typeof obj.turn === 'number' &&
    typeof obj.bossHp === 'number' &&
    typeof obj.playerLife === 'number' &&
    Array.isArray(obj.library) &&
    Array.isArray(obj.permanents)
  );
}

export function saveGameToSlot(slot: SaveSlotKey, snapshot: SavedGameSnapshot): boolean {
  try {
    localStorage.setItem(keyFor(slot), JSON.stringify(snapshot));
    return true;
  } catch {
    return false;
  }
}

export function loadGameFromSlot(slot: SaveSlotKey): SavedGameSnapshot | null {
  try {
    const raw = localStorage.getItem(keyFor(slot));
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    return isValidSnapshot(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export function deleteSaveSlot(slot: SaveSlotKey): void {
  try {
    localStorage.removeItem(keyFor(slot));
  } catch {
    // Ignore storage errors
  }
}

export function loadAllSaveSlots(): Record<SaveSlotKey, SavedGameSnapshot | null> {
  return {
    autosave: loadGameFromSlot('autosave'),
    'slot-1': loadGameFromSlot('slot-1'),
    'slot-2': loadGameFromSlot('slot-2'),
    'slot-3': loadGameFromSlot('slot-3'),
  };
}

export function formatRelativeTime(isoString: string): string {
  const saved = new Date(isoString).getTime();
  if (Number.isNaN(saved)) return 'Unknown time';
  const diffSec = Math.max(0, Math.floor((Date.now() - saved) / 1000));
  if (diffSec < 60) return 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  return new Date(isoString).toLocaleDateString([], { month: 'short', day: 'numeric' });
}
