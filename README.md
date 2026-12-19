# ENIAC DEFENDERS

A top-down action tower defense in 32x32 pixel art. It is 1946, and literal bugs are
crawling toward ENIAC, the room-sized computer. You are an electro-engineer with an arc gun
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
| Space | Start the next wave early |
| R / C (end screen) | Play again / back to customization |

Bugs drop scrap: walk near it to collect. Clearing a wave pays a bonus. Getting bitten hurts,
and at 0 HP you reboot for 3 seconds. ENIAC at 0 HP means game over. Survive 10 waves to win.
