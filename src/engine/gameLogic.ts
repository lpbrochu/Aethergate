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
  stageIndex = 0
): number {
  const stageBonus = stageIndex * 8;
  return encounter.baseHp + (powerLevel - 1) * encounter.hpPerPowerLevel + stageBonus;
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
  const rest = allIds.filter((id) => id !== startingId);
  return [startingId, ...rest.slice(0, 2)];
}

/**
 * Determines the maximum card Tier (1, 2, or 3) the Boss can currently deploy,
 * paced to match a real tabletop MTG deck's mana curve (1 land/turn).
 *
 * At Power Level 4 (Standard Tabletop):
 * - Turns 1-3: Tier 1 only (1-2 mana threats)
 * - Turns 4-6: Tier 2 unlocks (3-5 mana threats)
 * - Turns 7+:  Tier 3 unlocks (6+ mana finishers)
 */
export function getUnlockedTier(
  encounter: EncounterDefinition,
  turn: number,
  powerLevel: number,
  riftBonus: number
): 1 | 2 | 3 {
  let tier2Turn = 4;
  let tier3Turn = 7;

  if (powerLevel <= 2) {
    tier2Turn = 5;
    tier3Turn = 9;
  } else if (powerLevel <= 4) {
    tier2Turn = 4;
    tier3Turn = 7;
  } else if (powerLevel <= 6) {
    tier2Turn = 3;
    tier3Turn = 6;
  } else if (powerLevel <= 8) {
    tier2Turn = 3;
    tier3Turn = 5;
  } else {
    tier2Turn = 2;
    tier3Turn = 4;
  }

  // Eldrazi Incursion starts 1 turn slower, accelerated by Hedrons & Conduits on board
  const effectiveTurn =
    encounter.id === 'eldrazi-incursion' ? turn - 1 + riftBonus : turn;

  if (effectiveTurn >= tier3Turn) return 3;
  if (effectiveTurn >= tier2Turn) return 2;
  return 1;
}

/**
 * Limits early-turn Zombie Horde token flips so Turns 1-3 don't overwhelm
 * a normal tabletop deck before it has lands in play.
 */
export function getHordeWaveLimits(
  turn: number,
  powerLevel: number
): { maxTokens: number; allowNonTokenCapstone: boolean } {
  // High power levels (8-10) unleash full waves earlier
  const effectiveTurn = powerLevel >= 8 ? turn + 1 : powerLevel <= 2 ? Math.max(1, turn - 1) : turn;

  if (effectiveTurn <= 1) {
    // Turn 1: gentle single walker so player can establish lands
    return { maxTokens: 1, allowNonTokenCapstone: false };
  }
  if (effectiveTurn === 2) {
    // Turn 2: 1 token + 1 Tier 1 card (or 2 tokens)
    return { maxTokens: 1, allowNonTokenCapstone: true };
  }
  if (effectiveTurn === 3) {
    // Turn 3: up to 2 tokens + 1 unlocked-tier card
    return { maxTokens: 2, allowNonTokenCapstone: true };
  }
  // Turn 4+: classic Horde flip-until-non-token (scaled cap)
  const cap = powerLevel >= 7 ? 6 : powerLevel >= 4 ? 4 : 3;
  return { maxTokens: cap, allowNonTokenCapstone: true };
}

/**
 * Determines how many cards a non-Horde Boss casts on a given turn.
 */
export function getBossCastCount(
  encounter: EncounterDefinition,
  turn: number,
  powerLevel: number
): number {
  if (encounter.isHorde) return 1; // Horde uses flip-until-nontoken loop instead
  if (encounter.id === 'stormweaver-gambit') {
    // 1v1 Spellslinger plays 1 card early, then starts double-spelling midgame to trigger Prowess
    if (powerLevel >= 9 && turn >= 3) return 2;
    if (powerLevel >= 7 && turn >= 4) return 2;
    if (powerLevel >= 4 && turn >= 5) return 2;
    if (turn >= 7) return 2;
    return 1;
  }
  if (powerLevel >= 9 && turn >= 3) return 2;
  if (powerLevel >= 7 && turn >= 5) return 2;
  if (powerLevel >= 5 && turn >= 7) return 2;
  if (turn >= 9) return 2;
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
    justEntered: true,
    lordBonus: card.lordBonus,
    upkeepEffect: card.upkeepEffect,
    onSpellCast: card.onSpellCast,
  };
}

export function computeEffectiveStats(
  permanent: BattlefieldPermanent,
  allPermanents: BattlefieldPermanent[]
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

  const temp = permanent.tempBonus ?? 0;
  const power = Math.max(0, permanent.basePower + permanent.counters + lordPower + temp);
  const toughness = permanent.baseToughness + permanent.counters + lordToughness + temp;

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
  if (level <= 2) {
    return {
      title: 'Introductory / Casual Precon',
      desc: 'Relaxed pacing and lower starting Boss HP. Ideal for casual or unmodified theme decks.',
      badgeColor: 'text-emerald-300 border-emerald-500/40 bg-emerald-950/50',
    };
  }
  if (level <= 5) {
    return {
      title: 'Standard Tabletop / Upgraded',
      desc: 'Balanced threat escalation and steady waves. Great for focused 60-card or upgraded Commander decks.',
      badgeColor: 'text-amber-300 border-amber-500/40 bg-amber-950/50',
    };
  }
  if (level <= 8) {
    return {
      title: 'High Power / Tuned Synergy',
      desc: 'Faster tier unlocks, larger Boss HP pool, and multi-spell turns.',
      badgeColor: 'text-orange-300 border-orange-500/40 bg-orange-950/50',
    };
  }
  return {
    title: 'Mythic Nightmare / Ruthless',
    desc: 'Relentless double-cast pressure, surge spawns, and towering Boss HP for high-powered decks.',
    badgeColor: 'text-rose-300 border-rose-500/40 bg-rose-950/50',
  };
}
