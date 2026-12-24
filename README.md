# Aethergate

A responsive, dark-fantasy tabletop PvE companion app for Magic: The Gathering. Built around the **Trust the Pilot** philosophy: you manage your own physical deck, mana, triggers, and playmat while Aethergate runs the automated Boss/Horde board, deck, turns, spells, and combat prompts.

**Live App (GitHub Pages):** https://lpbrochu.github.io/Aethergate/

## Features
- **8 Pre-Built Archetypes (18 distinct cards each — 144 cards total):**
  - *The Relentless Zombie Horde* (Horde Survival)
  - *The Architect's Scheme* (Archenemy Artifacts & Schemes)
  - *The Eldrazi Incursion* (Ramp / Annihilator Titans)
  - *The Stormweaver's Gambit* (1v1 Blue-Red Spellslinger — Burn, Tempo & Prowess)
  - *The Verdant Stampede* (Green Stompy — Beasts, Growing Hydras & Overrun)
  - *The Bloodthorn Court* (1v1 Vampire Aristocrats — Lifelink, Edicts & Drain)
  - *The Sunspire Crusade* (White Knights, Angels & Banishing Prison Rings)
  - *The Cinderpeak Raiders* (1v1 Goblin Tribal Aggro — Swarms, Warcries & Grenades)
- **Built-in How to Play Guide:** Accessible from both the Setup Screen and top bar during any match.
- **Power Level Scaling (1–10)** & **Single Encounter / 3-Stage Gauntlet** modes with persistent Digital Blessings.
- **Automated Boss Turn Flow:** Untap & Upkeep triggers, animated card flips/casts, modal spell prompts, Prowess/spell-cast triggers, and interactive Combat Prompts with blocking, Trample, Lifelink, and Annihilator tracking.

## Development & Build

```bash
# Install dependencies
npm install

# Run local dev server
npm run dev

# Build and run production preview locally
./build-and-run.sh
```
