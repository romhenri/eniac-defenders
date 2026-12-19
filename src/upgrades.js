import Phaser from 'phaser';

// Roguelite upgrades: after every cleared wave the player picks 1 of 3 (4 with Greed).
// Traits, guns and gear can be taken once; stats stack. Every run starts from BASE_STATS.
export const BASE_STATS = () => ({
  maxHp: 100, speed: 130, regen: 0, dmgTaken: 1, killHeal: 0,
  gunDmg: 1, gunCd: 1, gunRange: 1, crit: 0, fizzle: 0,
  towerDmg: 1, towerRange: 1, towerCost: 1, canBuild: true,
  magnet: 70, scrapMul: 1, waveBonus: true,
  eniacMax: 100, eniacRegen: 0, dashCd: 1100, canDash: true, choices: 3,
});

// cd in ms; the scene implements each gun as fire_<key>().
export const GUNS = {
  arc: { name: 'Arc Gun', cd: 280, desc: 'Lightning that chains between nearby bugs.' },
  shotgun: { name: 'Coil Scattergun', cd: 650, desc: 'Fires 5 sparks in a wide cone. Brutal up close.' },
  rail: { name: 'Rail Beam', cd: 950, desc: 'A long beam that pierces every bug in a line.' },
  mortar: { name: 'Plasma Mortar', cd: 800, desc: 'Lobs plasma at the cursor that explodes in an area.' },
  minigun: { name: 'Ion Minigun', cd: 85, desc: 'Very fast, weak bolts. Bad against armor.' },
  nova: { name: 'Tesla Nova', cd: 700, desc: 'Shocks every bug around you. No aiming needed.' },
  seeker: { name: 'Seeker Bolts', cd: 360, desc: 'Bolts lock on to the nearest bug in range.' },
};

const maxHp = (s, v, heal = 0) => {
  s.st.maxHp = Math.max(20, Math.round(v));
  s.player.hp = Math.min(s.st.maxHp, s.player.hp + heal);
};
const eniacMax = (s, v, heal = 0) => {
  s.st.eniacMax = Math.max(25, Math.round(v));
  s.eniacHp = Math.min(s.st.eniacMax, s.eniacHp + heal);
};
const up = (kind, id, name, desc, apply) => ({ kind, id, name, desc, apply });

export const UPGRADES = [
  // ---- traits: big bonus, real cost ----
  up('trait', 'glass', 'Glass Cannon', 'Gun damage x2. Max HP halved.', (s) => { s.st.gunDmg *= 2; maxHp(s, s.st.maxHp / 2); }),
  up('trait', 'pacifist', 'Pacifist Engineer', 'Towers deal +80% damage. Your gun deals 50% less.', (s) => { s.st.towerDmg *= 1.8; s.st.gunDmg *= 0.5; }),
  up('trait', 'lonewolf', 'Lone Wolf', 'Gun damage +60%, fire rate +30%. You can no longer build towers.', (s) => { s.st.gunDmg *= 1.6; s.st.gunCd /= 1.3; s.st.canBuild = false; s.selectBuild(null); }),
  up('trait', 'overclock', 'Overclocked', 'Fire rate x1.8. Move speed -25%.', (s) => { s.st.gunCd /= 1.8; s.st.speed *= 0.75; }),
  up('trait', 'baron', 'Scrap Baron', 'Bugs drop double scrap. No more wave clear bonus.', (s) => { s.st.scrapMul *= 2; s.st.waveBonus = false; }),
  up('trait', 'juggernaut', 'Juggernaut', '+100 max HP and take 30% less damage. Speed -35% and no dash.', (s) => { maxHp(s, s.st.maxHp + 100, 100); s.st.dmgTaken *= 0.7; s.st.speed *= 0.65; s.st.canDash = false; }),
  up('trait', 'blitz', 'Blitz', 'Move speed +40%, dash recharges twice as fast. Max HP -40.', (s) => { s.st.speed *= 1.4; s.st.dashCd *= 0.5; maxHp(s, s.st.maxHp - 40); }),
  up('trait', 'fortress', 'Fortress', 'Towers get +40% range and +30% damage. Your gun range is halved.', (s) => { s.st.towerRange *= 1.4; s.st.towerDmg *= 1.3; s.st.gunRange *= 0.5; }),
  up('trait', 'vampire', 'Vampiric Coils', 'Every kill heals you 3 HP. Max HP -30.', (s) => { s.st.killHeal += 3; maxHp(s, s.st.maxHp - 30); }),
  up('trait', 'martyr', 'Martyr', 'ENIAC repairs 1 HP every 2 s. You take double damage.', (s) => { s.st.eniacRegen += 0.5; s.st.dmgTaken *= 2; }),
  up('trait', 'gambler', 'Gambler', '25% chance to crit for 3x damage. 15% of your shots fizzle.', (s) => { s.st.crit += 0.25; s.st.fizzle += 0.15; }),
  up('trait', 'greed', 'Greed', 'See 4 upgrades after each wave. ENIAC max HP -25.', (s) => { s.st.choices = 4; eniacMax(s, s.st.eniacMax - 25); }),

  // ---- stats: stack freely ----
  up('stat', 'hp', 'Rubber Soles', '+25 max HP and heal 25.', (s) => maxHp(s, s.st.maxHp + 25, 25)),
  up('stat', 'speed', 'Quick Feet', '+15% move speed.', (s) => { s.st.speed *= 1.15; }),
  up('stat', 'dmg', 'High Voltage', '+20% gun damage.', (s) => { s.st.gunDmg *= 1.2; }),
  up('stat', 'rate', 'Rapid Discharge', '+15% fire rate.', (s) => { s.st.gunCd /= 1.15; }),
  up('stat', 'magnet', 'Scrap Sense', '+60% scrap pickup radius.', (s) => { s.st.magnet *= 1.6; }),
  up('stat', 'salvage', 'Salvager', '+25% scrap from bugs.', (s) => { s.st.scrapMul *= 1.25; }),
  up('stat', 'tdmg', 'Coil Tuning', 'Towers deal +20% damage.', (s) => { s.st.towerDmg *= 1.2; }),
  up('stat', 'trange', 'Long Leads', 'Towers get +15% range.', (s) => { s.st.towerRange *= 1.15; }),
  up('stat', 'tcost', 'Bulk Order', 'Towers cost 15% less.', (s) => { s.st.towerCost *= 0.85; }),
  up('stat', 'regen', 'Nano Weave', 'Regenerate 1 HP per second.', (s) => { s.st.regen += 1; }),
  up('stat', 'armor', 'Insulation', 'Take 20% less damage.', (s) => { s.st.dmgTaken *= 0.8; }),
  up('stat', 'casing', 'Reinforced Casing', 'ENIAC +25 max HP and repairs 25.', (s) => eniacMax(s, s.st.eniacMax + 25, 25)),

  // ---- guns (replace your current gun) ----
  ...Object.entries(GUNS).filter(([k]) => k !== 'arc')
    .map(([k, g]) => up('gun', k, g.name, g.desc, (s) => { s.gunKey = k; })),

  // ---- gear ----
  up('gear', 'drone', 'Helper Drone', 'A drone orbits you and zaps nearby bugs.', (s) => s.equip.add('drone')),
  up('gear', 'shield', 'Shield Generator', 'Blocks one hit, recharges every 8 s.', (s) => s.equip.add('shield')),
  up('gear', 'boots', 'Static Boots', 'Dashing through bugs shocks them for 30 damage.', (s) => s.equip.add('boots')),
  up('gear', 'repair', 'Repair Bot', 'ENIAC repairs 1 HP every 3 s.', (s) => { s.equip.add('repair'); s.st.eniacRegen += 1 / 3; }),
  up('gear', 'mines', 'Mine Layer', 'Drops a shock mine at your feet every 3 s.', (s) => s.equip.add('mines')),
  up('gear', 'stun', 'Stun Rounds', 'Your shots slow the bugs they hit.', (s) => s.equip.add('stun')),
];

export function rollUpgrades(s, n) {
  const pool = UPGRADES.filter((u) => u.kind === 'stat' || (u.kind === 'gun' ? s.gunKey !== u.id : !s.owned.has(u.id)));
  return Phaser.Utils.Array.Shuffle(pool).slice(0, n);
}

export function takeUpgrade(s, u) {
  s.owned.add(u.id);
  s.counts[u.id] = (s.counts[u.id] || 0) + 1;
  u.apply(s);
}
