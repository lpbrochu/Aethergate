import { DigitalBlessing } from '../types';

export const DIGITAL_BLESSINGS: DigitalBlessing[] = [
  {
    id: 'aether-conduit',
    name: 'Aether Conduit',
    category: 'Mana & Tempo',
    description: 'Your first spell each turn costs {1} less to cast.',
    icon: 'sparkles',
  },
  {
    id: 'sanctuary-pulse',
    name: 'Sanctuary Pulse',
    category: 'Resilience',
    description: 'At the beginning of your upkeep, you gain 2 life.',
    icon: 'heart',
  },
  {
    id: 'gilded-cache',
    name: 'Gilded Cache',
    category: 'Mana & Tempo',
    description: 'Begin the encounter with two untapped Treasure tokens on your playmat.',
    icon: 'coins',
  },
  {
    id: 'chronicle-insight',
    name: 'Chronicle of Insight',
    category: 'Tactical Edge',
    description: 'At the beginning of your draw step, scry 1 before drawing your card.',
    icon: 'eye',
  },
  {
    id: 'sunforged-bulwark',
    name: 'Sunforged Bulwark',
    category: 'Resilience',
    description: 'Prevent 1 combat damage that would be dealt to you each Boss combat step.',
    icon: 'shield',
  },
  {
    id: 'blade-of-conviction',
    name: 'Blade of Conviction',
    category: 'Tactical Edge',
    description: 'Creatures you control get +1/+0 and gain Haste during your turn.',
    icon: 'swords',
  },
  {
    id: 'cinderheart-vow',
    name: 'Cinderheart Vow',
    category: 'Tactical Edge',
    description: 'Whenever you cast a noncreature spell, deal 2 damage to the Boss or target enemy creature.',
    icon: 'flame',
  },
  {
    id: 'sovereign-grace',
    name: 'Sovereign Grace',
    category: 'Mana & Tempo',
    description: 'You may play an additional land on each of your turns. Begin with +5 starting life.',
    icon: 'crown',
  },
  {
    id: 'temporal-ward',
    name: 'Temporal Ward',
    category: 'Resilience',
    description: 'Once per encounter, you may counter an enemy noncreature spell Prompt without paying mana.',
    icon: 'hourglass',
  },
];

export function pickRandomBlessingChoices(excludeIds: string[], count = 3): DigitalBlessing[] {
  const pool = DIGITAL_BLESSINGS.filter((b) => !excludeIds.includes(b.id));
  const shuffled = [...pool].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, count);
}
