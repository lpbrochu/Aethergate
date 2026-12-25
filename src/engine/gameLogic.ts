import {
  BattlefieldPermanent,
  CombatAttackerState,
  DeckCard,
  EncounterCardTemplate,
  EncounterDefinition,
  EncounterId,
  Keyword,
} from '../types';
import { ENCOUNTERS } from '../data/encounters';

let uidCounter = 1;
export function nextId(prefix = 'id'): string {
  uidCounter += 1;
  return `${prefix}-${Date.now().toString(36)}-${uidCounter}`;
}

export function calculateStartingBossHp(
  encounter: EncounterDefinition,
  powerLevel: number,
  stageIndex = 0,
  startingPlayerLife: 20 | 40 = 20
): number {
  const stageBonus = stageIndex * 4;
  const baseTotal = encounter.baseHp + (powerLevel - 1) * encounter.hpPerPowerLevel + stageBonus;
  return startingPlayerLife === 40 ? baseTotal * 2 : baseTotal;
}

export function buildEncounterDeck(
  encounter: EncounterDefinition,
  powerLevel: number,
  stageIndex = 0
): DeckCard[] {
  const cards: DeckCard[] = [];
  const effectivePower = Math.min(10, powerLevel + stageIndex);

  for (const template of encounter.cards) {
    let copies = template.copies;

    // Scale Horde token density and high-tier threats with Power Level
    if (encounter.isHorde && template.kind === 'token-creature') {
      if (effectivePower >= 8 && template.id === 'zh-shambling-walker') {
        copies += 4;
      } else if (effectivePower >= 5 && template.id === 'zh-shambling-walker') {
        copies += 2;
      }
      if (effectivePower >= 7 && template.tier === 2) {
        copies += 1;
      }
    } else if (!encounter.isHorde) {
      if (effectivePower >= 8 && template.tier === 3 && copies === 1) {
        copies += 1;
      } else if (effectivePower <= 2 && template.tier === 3 && copies > 1) {
        copies -= 1;
      }
    }

    for (let i = 0; i < copies; i++) {
      cards.push({
        ...template,
        instanceId: nextId('card'),
      });
    }
  }

  return shuffleDeck(cards);
}

export function shuffleDeck<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function getGauntletOrder(startingId: EncounterId): EncounterId[] {
  const allIds: EncounterId[] = ENCOUNTERS.map((e) => e.id);
  const startIdx = Math.max(0, allIds.indexOf(startingId));
  // Pick 2 distinct subsequent encounters spread across the roster for variety
  const second = allIds[(startIdx + 2) % allIds.length];
  const third = allIds[(startIdx + 5) % allIds.length];
  return [startingId, second, third];
}

/**
 * Returns true if the Boss takes a "Land Drop / Prep" breather turn instead of
 * casting a card, giving Limited/Draft and casual decks fair breathing room.
 */
export function isBossPrepTurn(turn: number, powerLevel: number): boolean {
  // Levels 1-4: Turn 1 is always a land-drop setup turn (just like a real MTG opponent)
  if (turn === 1 && powerLevel <= 4) return true;
  // Level 1 (Limited / Draft): occasional land-draw breather every 3rd turn
  if (powerLevel === 1 && turn > 1 && (turn - 1) % 3 === 0) return true;
  // Level 2 (Casual / Sealed): breather on Turns 5 and 9
  if (powerLevel === 2 && (turn === 5 || turn === 9)) return true;
  return false;
}

/**
 * Determines the maximum card Tier (1, 2, or 3) the Boss can currently deploy,
 * paced smoothly from Limited/Draft (PL 1-2) up to High Power (PL 9-10).
 */
export function getUnlockedTier(
  encounter: EncounterDefinition,
  turn: number,
  powerLevel: number,
  riftBonus: number
): 1 | 2 | 3 {
  let tier2Turn = 5;
  let tier3Turn = 8;

  if (powerLevel <= 2) {
    tier2Turn = 6;
    tier3Turn = 10;
  } else if (powerLevel <= 4) {
    tier2Turn = 5;
    tier3Turn = 8;
  } else if (powerLevel <= 6) {
    tier2Turn = 4;
    tier3Turn = 7;
  } else if (powerLevel <= 8) {
    tier2Turn = 3;
    tier3Turn = 6;
  } else {
    tier2Turn = 2;
    tier3Turn = 5;
  }

  // Eldrazi Incursion starts 1 turn slower, accelerated by Hedrons & Conduits on board
  const effectiveTurn =
    encounter.id === 'eldrazi-incursion' ? turn - 1 + riftBonus : turn;

  if (effectiveTurn >= tier3Turn) return 3;
  if (effectiveTurn >= tier2Turn) return 2;
  return 1;
}

/**
 * Limits Zombie Horde token flips so Limited & casual decks aren't overrun early.
 */
export function getHordeWaveLimits(
  turn: number,
  powerLevel: number
): { maxTokens: number; allowNonTokenCapstone: boolean } {
  if (powerLevel <= 2) {
    // Limited / Draft pacing: 1 card early, max 2 mid/late
    if (turn <= 4) return { maxTokens: 1, allowNonTokenCapstone: turn >= 3 };
    return { maxTokens: 2, allowNonTokenCapstone: true };
  }

  if (powerLevel <= 4) {
    // Casual / Precon pacing
    if (turn <= 3) return { maxTokens: 1, allowNonTokenCapstone: turn >= 3 };
    if (turn <= 5) return { maxTokens: 2, allowNonTokenCapstone: true };
    return { maxTokens: 3, allowNonTokenCapstone: true };
  }

  if (powerLevel <= 7) {
    if (turn <= 2) return { maxTokens: 1, allowNonTokenCapstone: true };
    if (turn <= 4) return { maxTokens: 2, allowNonTokenCapstone: true };
    return { maxTokens: 4, allowNonTokenCapstone: true };
  }

  // High Power 8-10
  if (turn === 1) return { maxTokens: 1, allowNonTokenCapstone: true };
  if (turn <= 3) return { maxTokens: 3, allowNonTokenCapstone: true };
  return { maxTokens: 5, allowNonTokenCapstone: true };
}

/**
 * Determines how many cards a non-Horde Boss casts on a given turn.
 */
export function getBossCastCount(
  encounter: EncounterDefinition,
  turn: number,
  powerLevel: number
): number {
  if (encounter.isHorde) return 1;
  if (powerLevel <= 2) return 1; // Never double-casts on Limited/Casual levels
  if (encounter.id === 'stormweaver-gambit') {
    if (powerLevel >= 9 && turn >= 4) return 2;
    if (powerLevel >= 7 && turn >= 5) return 2;
    if (powerLevel >= 5 && turn >= 7) return 2;
    if (turn >= 9) return 2;
    return 1;
  }
  if (powerLevel >= 9 && turn >= 4) return 2;
  if (powerLevel >= 7 && turn >= 6) return 2;
  if (powerLevel >= 5 && turn >= 8) return 2;
  if (turn >= 10) return 2;
  return 1;
}

/**
 * Draws the next card from the library that fits within maxTier (falling back to top card if none match).
 */
export function drawScaledCard(
  library: DeckCard[],
  maxTier: 1 | 2 | 3
): { card: DeckCard | null; remainingLibrary: DeckCard[] } {
  if (library.length === 0) {
    return { card: null, remainingLibrary: [] };
  }
  const idx = library.findIndex((c) => c.tier <= maxTier);
  const chosenIdx = idx >= 0 ? idx : 0;
  const card = library[chosenIdx];
  const remainingLibrary = [...library.slice(0, chosenIdx), ...library.slice(chosenIdx + 1)];
  return { card, remainingLibrary };
}

export function createPermanentFromCard(card: EncounterCardTemplate): BattlefieldPermanent {
  if (card.kind === 'spell') {
    throw new Error('Cannot create permanent from spell card');
  }
  const keywords = card.keywords ? [...card.keywords] : [];
  const hasHaste = keywords.includes('Haste');
  const isCreature = card.kind === 'creature' || card.kind === 'token-creature';

  return {
    instanceId: nextId('perm'),
    templateId: card.id,
    name: card.name,
    kind: card.kind,
    typeLine: card.typeLine,
    basePower: card.power ?? 0,
    baseToughness: card.toughness ?? 0,
    keywords,
    rulesText: card.rulesText,
    tapped: false,
    summoningSick: isCreature && !hasHaste,
    counters: 0,
    stunCounters: 0,
    tempBonus: 0,
    tempPowerOnly: 0,
    justEntered: true,
    leavesReminder: card.leavesReminder,
    lordBonus: card.lordBonus,
    upkeepEffect: card.upkeepEffect,
    onSpellCast: card.onSpellCast,
  };
}

export function computeEffectiveStats(
  permanent: BattlefieldPermanent,
  allPermanents: BattlefieldPermanent[],
  powerLevel = 4
): { power: number; toughness: number; keywords: Keyword[]; lordPowerBonus: number; tempBonus: number } {
  const isCreature = permanent.kind === 'creature' || permanent.kind === 'token-creature';
  if (!isCreature) {
    return { power: 0, toughness: 0, keywords: permanent.keywords, lordPowerBonus: 0, tempBonus: 0 };
  }

  let lordPower = 0;
  let lordToughness = 0;
  const keywordSet = new Set<Keyword>(permanent.keywords);

  for (const other of allPermanents) {
    if (other.instanceId !== permanent.instanceId && other.lordBonus) {
      lordPower += other.lordBonus.power;
      lordToughness += other.lordBonus.toughness;
      if (other.lordBonus.grantKeyword) {
        keywordSet.add(other.lordBonus.grantKeyword);
      }
    }
  }

  if (permanent.tempKeyword) {
    keywordSet.add(permanent.tempKeyword);
  }

  // Limited / Draft difficulty scaling: PL 1 softens base stats by -1/-1 (min 1/1), PL 2 by -1/-0 (min 1 power)
  const scaledBasePower =
    powerLevel <= 2 ? Math.max(1, permanent.basePower - 1) : permanent.basePower;
  const scaledBaseToughness =
    powerLevel === 1 ? Math.max(1, permanent.baseToughness - 1) : permanent.baseToughness;

  const temp = permanent.tempBonus ?? 0;
  const tempPow = permanent.tempPowerOnly ?? 0;
  const power = Math.max(0, scaledBasePower + permanent.counters + lordPower + temp + tempPow);
  const toughness = scaledBaseToughness + permanent.counters + lordToughness + temp;

  return {
    power,
    toughness,
    keywords: Array.from(keywordSet),
    lordPowerBonus: lordPower,
    tempBonus: temp,
  };
}

export function getAnnihilatorTotal(attackers: CombatAttackerState[]): number {
  let total = 0;
  for (const atk of attackers) {
    for (const kw of atk.keywords) {
      if (kw === 'Annihilator 1') total += 1;
      if (kw === 'Annihilator 2') total += 2;
      if (kw === 'Annihilator 3') total += 3;
    }
  }
  return total;
}

export function getPowerLevelLabel(level: number): {
  title: string;
  desc: string;
  badgeColor: string;
} {
  if (level === 1) {
    return {
      title: 'Limited / Draft / Starter',
      desc: 'Lowest Boss HP, enemy creatures get -1/-1 (min 1/1), Turn 1 prep & periodic land-draw breathers.',
      badgeColor: 'text-emerald-300 border-emerald-500/40 bg-emerald-950/50',
    };
  }
  if (level === 2) {
    return {
      title: 'Sealed / Casual Precon',
      desc: 'Enemy creatures get -1/-0 (min 1 power), Turn 1 prep, slow Tier unlocks, and no double-casting.',
      badgeColor: 'text-emerald-300 border-emerald-500/40 bg-emerald-950/50',
    };
  }
  if (level <= 4) {
    return {
      title: 'Kitchen Table / Precon',
      desc: 'Full creature stats with Turn 1 prep, steady 1-card turns, and Tier II/III unlocking on Turns 5 & 8.',
      badgeColor: 'text-amber-300 border-amber-500/40 bg-amber-950/50',
    };
  }
  if (level <= 6) {
    return {
      title: 'Standard / Upgraded Deck',
      desc: 'Active Turn 1, faster Tier II/III pacing, and late-game double-casts for tuned 60-card or Commander decks.',
      badgeColor: 'text-orange-300 border-orange-500/40 bg-orange-950/50',
    };
  }
  if (level <= 8) {
    return {
      title: 'High Power / Focused',
      desc: 'Aggressive curve, larger Boss HP pool, and midgame multi-spell turns.',
      badgeColor: 'text-orange-300 border-orange-500/40 bg-orange-950/50',
    };
  }
  return {
    title: 'Mythic Nightmare / Ruthless',
    desc: 'Relentless double-cast pressure, surge spawns, and towering Boss HP for high-powered decks.',
    badgeColor: 'text-rose-300 border-rose-500/40 bg-rose-950/50',
  };
}
