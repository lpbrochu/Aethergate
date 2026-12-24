# Aethergate

A responsive, dark-fantasy tabletop PvE companion app for Magic: The Gathering. Built around the **Trust the Pilot** philosophy: you manage your own physical deck, mana, triggers, and playmat while Aethergate runs the automated Boss/Horde board, deck, turns, spells, and combat prompts.

**Live App (GitHub Pages):** https://lpbrochu.github.io/Aethergate/

## Features
- **4 Pre-Built Encounters (18 distinct cards each):**
  - *The Relentless Zombie Horde* (Horde Survival)
  - *The Architect's Scheme* (Archenemy Boss)
  - *The Eldrazi Incursion* (Ramp / Annihilator Boss)
  - *The Stormweaver's Gambit* (1v1 Spellslinger — Instants, Sorceries, Burn, Tempo & Prowess)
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
