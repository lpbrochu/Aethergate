import { EncounterId } from '../types';

const CARD_ART_MAP: Record<string, string> = {
  // The Relentless Zombie Horde
  'zh-shambling-walker': './art/horde-walker.jpg',
  'spawned-shambling-walker': './art/horde-walker.jpg',
  'upkeep-shambling-walker': './art/horde-walker.jpg',
  'zh-bile-shambler': './art/horde-walker.jpg',
  'zh-plague-ghoul': './art/horde-walker.jpg',
  'zh-rot-winged-gargoyle': './art/horde-flyer.jpg',
  'zh-stitched-brute': './art/horde-colossus.jpg',
  'zh-diregraf-colossus': './art/horde-colossus.jpg',
  'zh-death-baron': './art/horde-lord.jpg',
  'zh-lord-accursed': './art/horde-lord.jpg',
  'zh-vengeful-lich': './art/horde-lord.jpg',
  'zh-gray-merchant': './art/horde-lord.jpg',
  'zh-archghoul-thraben': './art/horde-lord.jpg',
  'zh-endless-ranks': './art/horde-walker.jpg',
  'zh-unholy-catacombs': './art/horde-lord.jpg',
  'zh-fleshbag-wave': './art/horde-walker.jpg',
  'zh-syphon-flesh': './art/horde-lord.jpg',
  'zh-wail-nim': './art/horde-colossus.jpg',
  'zh-army-damned': './art/horde-walker.jpg',
  'zh-plague-wind': './art/horde-colossus.jpg',

  // The Architect's Scheme
  'as-etherium-drone': './art/architect-construct.jpg',
  'as-steel-overseer': './art/architect-construct.jpg',
  'spawned-myr-servitor': './art/architect-construct.jpg',
  'upkeep-foundry-golem': './art/architect-construct.jpg',
  'as-vault-skirge': './art/architect-flyer.jpg',
  'as-sphinx-sovereign': './art/architect-flyer.jpg',
  'spawned-foundry-thopter': './art/architect-flyer.jpg',
  'as-lodestone-juggernaut': './art/architect-titan.jpg',
  'as-wurmcoil': './art/architect-titan.jpg',
  'as-myr-battlesphere': './art/architect-titan.jpg',
  'as-darksteel-colossus': './art/architect-titan.jpg',
  'as-aetherflux-core': './art/architect-relic.jpg',
  'as-smokestack': './art/architect-relic.jpg',
  'as-god-pharaoh-statue': './art/architect-relic.jpg',
  'as-dampening-grid': './art/architect-relic.jpg',
  'as-portal-phyrexia': './art/architect-relic.jpg',
  'as-scheme-puny-minds': './art/architect-relic.jpg',
  'as-scheme-surrender': './art/architect-flyer.jpg',
  'as-scheme-ignite': './art/architect-titan.jpg',
  'as-scheme-all-in-time': './art/architect-relic.jpg',
  'as-scheme-masterstroke': './art/architect-titan.jpg',

  // The Eldrazi Incursion
  'ei-scion-brood': './art/eldrazi-scion.jpg',
  'spawned-eldrazi-scion': './art/eldrazi-scion.jpg',
  'upkeep-eldrazi-scion': './art/eldrazi-scion.jpg',
  'ei-blisterpod': './art/eldrazi-scion.jpg',
  'ei-matter-reshaper': './art/eldrazi-scion.jpg',
  'ei-hedron-archive': './art/eldrazi-hedron.jpg',
  'ei-eldrazi-temple': './art/eldrazi-hedron.jpg',
  'ei-forsaken-monument': './art/eldrazi-hedron.jpg',
  'ei-thought-knot': './art/eldrazi-mid.jpg',
  'ei-reality-smasher': './art/eldrazi-mid.jpg',
  'ei-oblivion-sower': './art/eldrazi-mid.jpg',
  'ei-bane-bala-ged': './art/eldrazi-annihilator.jpg',
  'ei-artisan-kozilek': './art/eldrazi-annihilator.jpg',
  'ei-void-winnower': './art/eldrazi-annihilator.jpg',
  'ei-pathrazer': './art/eldrazi-titan.jpg',
  'ei-ulamog': './art/eldrazi-titan.jpg',
  'ei-spatial-contortion': './art/eldrazi-mid.jpg',
  'ei-titans-presence': './art/eldrazi-titan.jpg',
  'ei-gruesome-slaughter': './art/eldrazi-annihilator.jpg',
  'ei-all-is-dust': './art/eldrazi-annihilator.jpg',

  // The Stormweaver's Gambit (1v1 Spellslinger)
  'sw-emberblade-adept': './art/stormweaver-mage.jpg',
  'sw-cinder-pyromancer': './art/stormweaver-mage.jpg',
  'spawned-ember-elemental': './art/stormweaver-lightning.jpg',
  'sw-lightning-bolt': './art/stormweaver-lightning.jpg',
  'sw-shockwave-volley': './art/stormweaver-lightning.jpg',
  'sw-searing-blaze': './art/stormweaver-lightning.jpg',
  'sw-electrolyze': './art/stormweaver-lightning.jpg',
  'sw-crackle-power': './art/stormweaver-lightning.jpg',
  'sw-fiery-inscription': './art/stormweaver-lightning.jpg',
  'sw-vapor-snag': './art/stormweaver-frost.jpg',
  'sw-frostbite-snap': './art/stormweaver-frost.jpg',
  'sw-opt-impulse': './art/stormweaver-frost.jpg',
  'sw-spell-snare-ward': './art/stormweaver-frost.jpg',
  'sw-aetherize-squall': './art/stormweaver-frost.jpg',
  'sw-mind-disruption': './art/stormweaver-frost.jpg',
  'sw-cyclonic-surge': './art/stormweaver-frost.jpg',
  'sw-spellheart-chimera': './art/stormweaver-dragon.jpg',
  'sw-crackling-drake': './art/stormweaver-dragon.jpg',
  'sw-stormcoil-dragon': './art/stormweaver-dragon.jpg',
};

const ENCOUNTER_BANNER_MAP: Record<EncounterId, string> = {
  'zombie-horde': './art/horde-lord.jpg',
  'architect-scheme': './art/architect-titan.jpg',
  'eldrazi-incursion': './art/eldrazi-titan.jpg',
  'stormweaver-gambit': './art/stormweaver-mage.jpg',
};

export function getCardArtUrl(templateId: string, fallbackEncounter?: EncounterId): string {
  if (CARD_ART_MAP[templateId]) {
    return CARD_ART_MAP[templateId];
  }
  if (fallbackEncounter) {
    return ENCOUNTER_BANNER_MAP[fallbackEncounter];
  }
  return './art/architect-relic.jpg';
}

export function getEncounterBannerUrl(encounterId: EncounterId): string {
  return ENCOUNTER_BANNER_MAP[encounterId];
}
