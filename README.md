# ENIAC DEFENDERS

A top-down action tower defense in 32x32 pixel art. It is 1946, and literal bugs are
flying at ENIAC, the room-sized computer. You are an electro-engineer with an arc gun
and a pocket full of Tesla tech. Zap bugs, grab the scrap they drop, and build electric
towers before they reach the vacuum tubes.

- **Player weapon:** arc gun. Lightning that chains between nearby bugs.
- **Towers:** Tesla Coil (chain lightning), Zapper (fast single target, weak vs armor),
  EMP Field (area pulse that slows).
- **Bugs:** ants (swarms), moths (fast), roaches (tougher), armored beetles, and
  THE MOTHERBUG boss on wave 10.
- **Customization:** skin, hair or hat, hair color, outfit color and name. Saved in localStorage.

All art is original and drawn in code (`src/art.js`) as pixel strings rendered to
textures at load time, with integer scaling for crisp pixels. Sound effects are tiny Web Audio
synth blips. No external assets.

## Roguelite upgrades

After every cleared wave you pick 1 of 3 upgrades (click a card or press 1-3). Each run starts
fresh. Each upgrade has a pixel icon (drawn in `src/art.js`); what you collect stacks up in the top
right of the HUD, with a count on repeated stats and a tooltip on hover. There are 36 in `src/upgrades.js`:

- **12 traits:** a big bonus with a real cost, taken once (Glass Cannon, Lone Wolf, Juggernaut, Greed...).
- **12 stats:** smaller boosts that stack (max HP, speed, gun damage, fire rate, tower range, regen...).
- **6 guns:** replace the starting Arc Gun: Coil Scattergun, Rail Beam, Plasma Mortar, Ion Minigun,
  Tesla Nova, Seeker Bolts.
- **6 gear:** Helper Drone, Shield Generator, Static Boots, Repair Bot, Mine Layer, Stun Rounds.

## Run

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # production build in dist/
npm run preview  # serve the build
```

## Controls

| Input | Action |
| --- | --- |
| WASD / Arrows | Move |
| Mouse | Aim |
| Hold left click | Fire the arc gun |
| 1 / 2 / 3 or click the menu | Pick Tesla / Zapper / EMP |
| Left click (while building) | Place tower |
| Right click / Esc | Cancel building |
| X (hover a tower) | Sell for 50% |
| Space | Dash (short burst with brief invulnerability, 1.1 s cooldown) |
| N or the NEXT WAVE button | Start the next wave early |
| R / C (end screen) | Play again / back to customization |

ENIAC sits in the middle of a room bigger than the screen, and the camera follows you. Every bug
flies: they swarm in from all four edges straight at ENIAC, with no lanes, so towers can go on any
free tile. Bugs drop scrap: walk near it to collect. Clearing a wave pays a bonus. Getting bitten hurts,
and at 0 HP you reboot for 3 seconds. ENIAC at 0 HP means game over. Survive 10 waves to win.
