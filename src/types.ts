export type EncounterId = 'zombie-horde' | 'architect-scheme' | 'eldrazi-incursion';

export type GameMode = 'single' | 'gauntlet';

export type Keyword =
  | 'Haste'
  | 'Flying'
  | 'Trample'
  | 'Deathtouch'
  | 'Menace'
  | 'Vigilance'
  | 'Lifelink'
  | 'Indestructible'
  | 'Annihilator 1'
  | 'Annihilator 2'
  | 'Annihilator 3';

export type CardKind = 'token-creature' | 'creature' | 'artifact' | 'enchantment' | 'spell';

export interface BossSelfEffect {
  healBoss?: number;
  spawnTokens?: {
    name: string;
    typeLine: string;
    power: number;
    toughness: number;
    keywords: Keyword[];
    rulesText?: string;
    count: number;
  };
  buffAllCreaturesCounters?: number; // +1/+1 counters
  untapAll?: boolean;
}

export interface EncounterCardTemplate {
  id: string;
  name: string;
  kind: CardKind;
  typeLine: string;
  tier: 1 | 2 | 3;
  copies: number;
  power?: number;
  toughness?: number;
  keywords?: Keyword[];
  /** Static aura bonus granted to other friendly creatures while on board */
  lordBonus?: {
    power: number;
    toughness: number;
    grantKeyword?: Keyword;
  };
  /** Concise permanent text or spell prompt shown to the player */
  rulesText: string;
  /** Optional modal prompt when a permanent enters the battlefield */
  etbPrompt?: string;
  /** Optional ramp acceleration for Eldrazi Rift Tier unlocking */
  riftAcceleration?: number;
  /** Atmospheric flavor or category badge for spell prompts */
  spellCategory?: string;
  /** Optional automated boss-side effect when cast/ETB */
  bossEffect?: BossSelfEffect;
  /** Optional upkeep trigger while permanent stays on battlefield */
  upkeepEffect?: {
    logText: string;
    healBoss?: number;
    playerPrompt?: string;
    spawnToken?: {
      name: string;
      typeLine: string;
      power: number;
      toughness: number;
      keywords: Keyword[];
      rulesText?: string;
    };
  };
}

export interface DeckCard extends EncounterCardTemplate {
  instanceId: string;
}

export interface BattlefieldPermanent {
  instanceId: string;
  templateId: string;
  name: string;
  kind: 'token-creature' | 'creature' | 'artifact' | 'enchantment';
  typeLine: string;
  basePower: number;
  baseToughness: number;
  keywords: Keyword[];
  rulesText: string;
  tapped: boolean;
  summoningSick: boolean;
  /** Net counters: negative for -1/-1 counters, positive for +1/+1 counters */
  counters: number;
  justEntered?: boolean;
  lordBonus?: {
    power: number;
    toughness: number;
    grantKeyword?: Keyword;
  };
  upkeepEffect?: EncounterCardTemplate['upkeepEffect'];
}

export interface EncounterDefinition {
  id: EncounterId;
  name: string;
  subtitle: string;
  archetype: string;
  tagline: string;
  description: string;
  mechanicsSummary: string[];
  accentColor: 'emerald' | 'amber' | 'violet';
  baseHp: number;
  hpPerPowerLevel: number;
  isHorde: boolean;
  cards: EncounterCardTemplate[];
}

export interface DigitalBlessing {
  id: string;
  name: string;
  category: 'Mana & Tempo' | 'Resilience' | 'Tactical Edge';
  description: string;
  icon: 'sparkles' | 'shield' | 'coins' | 'flame' | 'heart' | 'swords' | 'eye' | 'crown' | 'hourglass';
}

export interface LogEntry {
  id: string;
  turn: number;
  timestamp: string;
  category: 'boss' | 'spell' | 'combat' | 'player' | 'system';
  text: string;
}

export interface PendingSpellPrompt {
  id: string;
  cardName: string;
  category: string;
  rulesText: string;
  bossEffectSummary?: string;
  artUrl?: string;
}

export interface CombatAttackerState {
  instanceId: string;
  name: string;
  typeLine: string;
  artUrl?: string;
  effectivePower: number;
  effectiveToughness: number;
  keywords: Keyword[];
  blocked: boolean;
  diesInCombat: boolean;
  trampleOverflow: number;
}

export type TurnPhaseBanner =
  | null
  | 'Untap & Upkeep'
  | 'Drawing & Casting'
  | 'Resolving Spells'
  | 'Combat Step';
