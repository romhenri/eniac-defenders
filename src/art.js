import Phaser from 'phaser';

// All art is defined here as pixel strings and drawn to canvas textures at load time.
// Sprite rows are the LEFT half (16 px, right-aligned to the center line) and get
// mirrored, unless `full: true` (rows are 32 px wide). Missing rows are padded.

const PAL = {
  K: '#1a1a2e', W: '#ffffff', Y: '#ffd23f', y: '#b8862a', B: '#5ad1ff', b: '#1e6fb8',
  L: '#c8ccd2', G: '#8a8f98', g: '#4a4f58', C: '#e08a3a', c: '#8a4a1e', R: '#e03c3c',
  r: '#8a1f1f', P: '#9b59ff', p: '#5a2a9a', N: '#8a5a30', n: '#4a2a14', T: '#d8c08a',
  t: '#9a8050', E: '#3fbf5a', e: '#1f6a30', O: '#ff9a3c', M: '#7a2a2a', V: '#34406a',
  X: '#3a2a1a', Q: '#3a2f4a', w: '#cfe8ff',
};

const SPRITES = {
  // drawn behind ant, roach and beetle so every bug flies
  wings: { oy: 7, rows: [
    '.........KKK....', '.......KKwwwK...', '.....KKwwwwwwK..', '....KwwwwwwwwwK.',
    '...KwwwwwwwwwwK.', '...KwwwwwwwwwwwK', '....KwwwwwwwwwwK', '.....KKwwwwwwwwK',
    '.......KKKwwwwwK', '..........KKKKK.',
  ] },
  ant: { rows: [
    'K....', '.K...', '..K..', '..KKK', '.KNNN', '.KNWN', '.KNNN', 'K.KKK', '.K.KK',
    '..KNN', 'KKKNN', '..KNN', 'KKKNN', '..KKK', '...KK', '..KKK', '.KNNN', 'KNNNN',
    'KNNnN', 'KNNnN', 'KNNNN', '.KNNN', '..KKK',
  ] },
  moth: { rows: [
    '...........K....', '............K...', '.............KKK', '..KKKKK.....KtTT',
    '.KTTTTTKK...KTKT', 'KTTTTTTTTKK.KTTT', 'KTTtttTTTTTKKtTT', 'KTtKKKtTTTTTTKTt',
    'KTtKRKtTTTTTTKtT', 'KTtKKKtTTTTTTKTt', 'KTTtttTTTTTTTKtT', '.KTTTTTTTTTTTKTt',
    '..KKTTTTTTTTKKtT', '...KTTTTTTTKKKTt', '..KTTtTTTTTTTKtT', '.KTTtRtTTTTTTKTt',
    '.KTTTtTTTTTTKKtT', '..KTTTTTTTKK.KTt', '...KKKKKKK...KtT', '.............KKt',
    '..............KK',
  ] },
  roach: { rows: [
    '........K.......', '.........K......', '..........K.....', '...........K.KKK',
    '............KnnT', '...........KTTTT', '..........KTnnnT', '......KK..KTnnnn',
    '..........KNNNNK', '......KK.KNNNNNK', '........KKNNNNNK', '.........KNTNNNK',
    '.....KK..KNTNNNK', '.......KKKNNNNNK', '.........KNNNNNK', '....KK...KNNNNNK',
    '......KKKKNNNNNK', '.........KNNNNNK', '.........KNNNNNK', '..........KNNNNK',
    '..........KnNNNK', '...........KnNNK', '............KKKK', '...........K..K.',
  ] },
  beetle: { rows: [
    '.........K......', '..........K..KKK', '...........KKggg', '...........KgWgg',
    '..........KKgggg', '......K..KKKKKKK', '.......KKKeeeeee', '......K.KeEEEEEE',
    '.......KKKKKKKKK', '......KeEEEEEEeK', 'KK...KeEWWEEEEeK', '..KKKeEEWEEEEEeK',
    '.....KeEEEEEEEeK', 'KKK..KeEEEEEEEeK', '...KKKeEEEEEEEeK', '.....KeEEEEEEEeK',
    'KK..KeEEEEEEEEeK', '..KKKeEEEEEEEEeK', '.....KeEEEEEEEeK', '......KeEEEEEEeK',
    '.......KeeEEEEeK', '........KKeeeeeK', '..........KKKKKK',
  ] },
  boss: { rows: [
    '...KK...........', '..KLLK..........', '..KLgK..........', '..KLgK..........',
    '...KLgK.........', '...KLgKK........', '....KLLgK.......', '.....KLLgKKKKKKK',
    '......KKpPPPPPPP', '.....KpPRRPPPPPP', '.....KpPRRPPPPPP', '......KpPPPPPPPP',
    '....KKKKKKKKKKKK', 'KK.KpPPPPPPPPPPK', '..KpPPPWWPPPPPPK', '..KpPPPPPPPPPPPK',
    'KKKKpPPPPPPPPPKK', '...KKKKKKKKKKKKK', 'KK.KpPPPPPPPPPpK', '..KpPPWPPPPPPPpK',
    '..KpPPWPPPPPPPpK', 'KKKpPPPPPPPPPPpK', '...KpPPPPPPPPPpK', '...KpPPPPPPPPPpK',
    'KKKKpPPPPPPPPPpK', '....KpPPPPPPPPpK', '....KpPPPPPPPPpK', '.....KpPPPPPPPpK',
    '......KppPPPPPpK', '.......KKppppppK', '.........KKKKKKK',
  ] },
  tesla: { rows: [
    '...........KKKKK', '.........KKLLLWW', '........KLLLLLLL', '........KGLLLLLL',
    '........KgGGGGGG', '.........KKKKKKK', '............KCCC', '............KccC',
    '............KCCC', '............KccC', '............KCCC', '............KccC',
    '............KCCC', '............KccC', '............KCCC', '............KccC',
    '...........KKKKK', '..........KgGGLL', '.........KgGGGGG', '........KKKKKKKK',
    '........KgggggBB', '.......KgGGGGGBB', '.......KgGGGGGGG', '......KKKKKKKKKK',
    '......KggggggggY', '......KKKKKKKKKK',
  ] },
  zapper: { rows: [
    '..........K.....', '.........KYK....', '.........KYK....', '.........KLK....',
    '......KKKKKKKKKK', '......KLLLLLLLLL', '......KGGGGGGGGG', '......KKKKKKKKKK',
    '......KbBBBBBBBB', '......KbBWBBBBBB', '......KbBWBBBBYY', '......KbBBBBBYYB',
    '......KbBBBBYYYY', '......KbBBBBBBYY', '......KbBBBBBYYB', '......KbBBBBYYBB',
    '......KbBBBBBBBB', '......KbBBBBBBBB', '......KKKKKKKKKK', '.....KgGGGGGGGGG',
    '.....KgggggggggR', '.....KKKKKKKKKKK',
  ] },
  emp: { rows: [
    '............KKKK', '..........KKPPPP', '.........KPPPPWW', '.........KPPPPPW',
    '.........KpPPPPP', '..........KpPPPP', '...........KKKKK', '............KLLL',
    '....KKKKKKKKKKKK', '...KPPPPPPPPPPPP', '...KpppppppppppB', '....KKKKKKKKKKKK',
    '............KLLL', '............KLLL', '............KLLL', '........KKKKKKKK',
    '.......KgGGGGGGG', '......KgGGGPGGGG', '......KgggggggPP', '......KKKKKKKKKK',
  ] },
  scrap: { rows: ['.KK.KK', '.KYKYY', '..KYYY', 'KKYYKK', 'KYYYK.', 'KKYYKK', '..KYYY', '.KYKYY', '.KK.KK'] },
  gun: { full: true, oy: 13, rows: [
    '..............KKKKKKKK',
    '..............KCCCCCCKKKKKKKK',
    '..............KCcCcCCKLLLLLLLKK',
    '..............KCCCCCCKLLLLLLLKBK',
    '..............KKKKKKKKKKKKKKKKK',
    '...............KcCK',
    '...............KcCK',
    '...............KKKK',
  ] },
};

// Character layers (rows start at y = 0). Placeholders S/s skin, H/h hair, U/u outfit.
const BODY = { oy: 0, rows: [
  '', '', '', '',
  '..........KKKKKK', '........KKSSSSSS', '.......KSSSSSSSS', '......KSSSSSSSSS',
  '......KSSSSSSSSS', '......KSSSSSSSSS', '......KSSSKKSSSS', '......KSSSKKSSSS',
  '......KsSSSSSSSS', '......KsSSSSSSMM', '.......KsSSSSSSS', '........KKKsssss',
  '......KKUUUUUUUU', '.....KUUUUUUUUUU', '....KUUuKUUUUUYY', '....KUUuKUUUUUYB',
  '....KUUuKUUUUUYB', '....KUUuKUUUUUYY', '....KSSsKUUUUUUU', '....KSSsKnnnnnnn',
  '.....KKKKVVVVVVV', '........KVVVVVK.', '........KVVVVVK.', '........KVVVVVK.',
  '.......KXXXXXXK.', '.......KXXXXXXK.', '.......KKKKKKKK.',
] };
const HAIR_TOP = ['', '', '..........KKKKKK', '........KKHHHHHH', '.......KHHHHHHHH', '......KHHHHHHhHH'];
const HEADWEAR = [
  { name: 'Short Hair', oy: 0, rows: [...HAIR_TOP, '......KHHhHHHHHH', '......KHHHhhHHhH', '......KHH.......', '......KH........'] },
  { name: 'Long Hair', oy: 0, rows: [...HAIR_TOP, '......KHHhHHHHHH', '......KHHHhhHHhH',
    '.....KHHH.......', '.....KHH........', '.....KHH........', '.....KHH........', '.....KHH........',
    '.....KHH........', '.....KHHH.......', '......KHH.......', '......KHH.......'] },
  { name: 'Spiky Hair', oy: 0, rows: ['........K....K..', '.......KHK..KHK.', '......KHHHKKHHHK',
    '....KKHHHHHHHHHH', '.....KHHHHHHHHHH', '....KHHHHHHhHHHH', '......KHHhHHHHHH', '......KHHhHHhHHh',
    '.....KHH........', '......KH........'] },
  { name: 'Top Hat', oy: 0, rows: ['.........KKKKKKK', '.........KQQQQQQ', '.........KQQQQQQ', '.........KQQQQQQ',
    '.........KRRRRRR', '.....KKKKKKKKKKK', '.....KQQQQQQQQQQ', '......KKKKKKKKKK', '......KHH.......', '......KH........'] },
  { name: 'Goggles', oy: 0, rows: [...HAIR_TOP, '......KKKyyyyyKK', '......KKyBBWByKK', '......KKyBBBByKK', '........yyyyyy..'] },
];

// Clothes are drawn over BODY from its torso row (16). U/u = outfit color; '.' keeps the base.
const CLOTHES = [
  { name: 'Work Shirt', oy: 16, rows: [] },
  { name: 'Lab Coat', oy: 16, rows: [
    '......KKZZZZZUUU', '.....KZZZZZZKUUU', '....KZZzKZZZKUUR', '....KZZzKZZZKUUR', '....KZZzKZZZKUUR',
    '....KZZzKZZZKUUU', '....KSSsKZZZKUUU', '....KSSsKZZZKnnn', '.....KKKKZZZKVVV', '........KZZKVVK.', '........KKKKVVK.',
  ] },
  { name: 'Overalls', oy: 16, rows: [
    '......KKWWUWWWWW', '.....KWWWWUWWWWW', '....KWWLKWUUUUUU', '....KWWLKWUUUUYU', '....KWWLKWUUUUUU',
    '....KWWLKWUUUUUU', '....KSSsKUUUUUUU', '....KSSsKUUUUUUU', '.....KKKKUUUUUUU', '........KUUUUUK.',
    '........KUUUUUK.', '........KuuuuuK.',
  ] },
  { name: 'Suit', oy: 16, rows: [
    '......KKUUUUUKWW', '.....KUUUUUUUKWR', '....KUUuKUUUUKWR', '....KUUuKUUUUUKR', '....KUUuKUUUUUUK',
    '....KUUuKUUUUUUU',
  ] },
];

export const LOOK_OPTIONS = {
  clothes: CLOTHES.map((c) => c.name),
  skin: ['#f5d0a9', '#e0ac69', '#c68642', '#8d5524', '#5c3a21', '#9fe0a0'],
  hair: HEADWEAR.map((h) => h.name),
  hairColor: ['#2b1d0e', '#6b3e1f', '#d9a441', '#c0392b', '#ecf0f1', '#8e44ad', '#2e86de'],
  outfit: ['#2e86de', '#c0392b', '#27ae60', '#8e44ad', '#e67e22', '#34495e', '#ecf0f1', '#d6c29a'], // last: scientist beige
};

function shade(hex, f = 0.72) {
  const n = parseInt(hex.slice(1), 16);
  const c = (s) => Math.round(((n >> s) & 255) * f);
  return `rgb(${c(16)},${c(8)},${c(0)})`;
}

function draw(ctx, def, pal = PAL) {
  const top = def.oy ?? Math.floor((32 - def.rows.length) / 2);
  def.rows.forEach((row, y) => {
    let line;
    if (def.full) line = row.padEnd(32, '.');
    else { const half = row.padStart(16, '.'); line = half + [...half].reverse().join(''); }
    [...line].forEach((ch, x) => {
      if (!pal[ch]) return;
      ctx.fillStyle = pal[ch];
      ctx.fillRect(x, top + y, 1, 1);
    });
  });
}

function canvasTex(scene, key, w, h, paint) {
  const tex = scene.textures.createCanvas(key, w, h);
  paint(tex.context);
  tex.refresh();
}

// Deterministic tiny RNG so the procedural tiles look the same every load.
function rng(seed) { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; }

// Machine-room floor: large beveled terrazzo tiles in the game's navy palette.
// v0-v3 change fleck seed and tone; v2 adds a hairline crack, v3 a worn patch.
function floorTile(ctx, v) {
  const r = rng(v * 7919 + 13);
  const base = ['#323a4d', '#2f3749', '#343d51', '#30384a'][v];
  ctx.fillStyle = base; ctx.fillRect(0, 0, 32, 32);
  for (let i = 0; i < 70; i++) { // terrazzo flecks
    const c = r();
    ctx.fillStyle = c < 0.45 ? '#2a3141' : c < 0.85 ? '#3b4459' : c < 0.97 ? '#4a5570' : '#6a7896';
    ctx.fillRect(1 + ((r() * 30) | 0), 1 + ((r() * 30) | 0), 1, 1);
  }
  if (v === 2) { ctx.fillStyle = '#242a38'; let x = 9 + ((r() * 10) | 0); for (let y = 4; y < 24; y++) { ctx.fillRect(x, y, 1, 1); if (r() < 0.35) x += r() < 0.5 ? 1 : -1; } }
  if (v === 3) { ctx.fillStyle = 'rgba(120,140,180,0.08)'; ctx.fillRect(8, 9, 14, 11); ctx.fillRect(10, 7, 9, 15); }
  ctx.fillStyle = '#434d64'; ctx.fillRect(1, 1, 30, 1); ctx.fillRect(1, 1, 1, 30); // bevel light
  ctx.fillStyle = '#262c3a'; ctx.fillRect(1, 30, 30, 1); ctx.fillRect(30, 1, 1, 30); // bevel shadow
  ctx.fillStyle = '#161a24'; ctx.fillRect(0, 0, 32, 1); ctx.fillRect(0, 0, 1, 32); // grout
}

const FONT = {
  E: ['111', '100', '110', '100', '111'], N: ['1001', '1101', '1011', '1001', '1001'],
  I: ['111', '010', '010', '010', '111'], A: ['010', '101', '111', '101', '101'],
  C: ['011', '100', '100', '100', '011'],
};

// ENIAC: 4 x 3 tiles (128 x 96). Light positions are returned for blinking at runtime.
export const ENIAC_LIGHTS = [];
function eniacTex(ctx) {
  ctx.fillStyle = '#15151c'; ctx.fillRect(0, 0, 128, 96);
  for (let i = 0; i < 4; i++) {
    const x = i * 32;
    ctx.fillStyle = '#a8a290'; ctx.fillRect(x + 2, 12, 28, 82);
    ctx.fillStyle = '#c9c3b0'; ctx.fillRect(x + 2, 12, 28, 1);
    ctx.fillStyle = '#7d7868'; ctx.fillRect(x + 29, 12, 1, 82);
    // vacuum tubes
    for (let row = 0; row < 2; row++) for (let k = 0; k < 6; k++) {
      const tx = x + 4 + k * 4, ty = 15 + row * 9;
      ctx.fillStyle = '#4a3a2c'; ctx.fillRect(tx, ty, 3, 7);
      ctx.fillStyle = '#ff9a3c'; ctx.fillRect(tx + 1, ty + 1, 1, 4);
      ctx.fillStyle = '#ffd23f'; ctx.fillRect(tx + 1, ty + 1, 1, 1);
      ctx.fillStyle = '#2a2a2a'; ctx.fillRect(tx, ty + 6, 3, 1);
    }
    // knobs
    for (let k = 0; k < 4; k++) {
      ctx.fillStyle = '#1a1a2e'; ctx.fillRect(x + 5 + k * 6, 36, 3, 3);
      ctx.fillStyle = '#c8ccd2'; ctx.fillRect(x + 6 + k * 6, 36, 1, 1);
    }
    // light board
    ctx.fillStyle = '#26262e'; ctx.fillRect(x + 4, 44, 24, 18);
    for (let k = 0; k < 6; k++) for (let j = 0; j < 3; j++) {
      ctx.fillStyle = '#3a1a1a'; ctx.fillRect(x + 5 + k * 4, 46 + j * 5, 2, 2);
      ENIAC_LIGHTS.push([x + 5 + k * 4, 46 + j * 5]);
    }
    // patch cables
    const cols = ['#e03c3c', '#2e86de', '#ffd23f'];
    for (let c = 0; c < 3; c++) {
      ctx.fillStyle = cols[(c + i) % 3];
      for (let t = 0; t < 22; t++) ctx.fillRect(x + 5 + t, 66 + c * 3 + Math.round(Math.sin((t + c * 5 + i * 3) / 3.5) * 2), 1, 1);
    }
    // vents
    ctx.fillStyle = '#5a5648';
    for (let v = 0; v < 3; v++) ctx.fillRect(x + 6, 80 + v * 4, 20, 1);
  }
  // header with lettering
  ctx.fillStyle = '#0d0d12'; ctx.fillRect(0, 0, 128, 11);
  ctx.fillStyle = UI.green;
  let cx = 46;
  for (const ch of 'ENIAC') {
    FONT[ch].forEach((row, y) => [...row].forEach((b, x) => { if (b === '1') ctx.fillRect(cx + x * 2, 1 + y * 2 - 1, 2, 2); }));
    cx += FONT[ch][0].length * 2 + 2;
  }
}

export function makeTextures(scene) {
  if (scene.textures.exists('ant')) return;
  for (const [key, def] of Object.entries(SPRITES)) canvasTex(scene, key, 32, 32, (ctx) => draw(ctx, def));
  for (let v = 0; v < 4; v++) canvasTex(scene, `floor${v}`, 32, 32, (ctx) => floorTile(ctx, v));
  canvasTex(scene, 'eniac', 128, 96, eniacTex);
  canvasTex(scene, 'spark', 2, 2, (ctx) => { ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, 2, 2); });
  canvasTex(scene, 'drone', 12, 8, (ctx) => {
    ctx.fillStyle = '#c8ccd2'; ctx.fillRect(0, 0, 5, 1); ctx.fillRect(7, 0, 5, 1); // rotors
    ctx.fillStyle = '#4a4f58'; ctx.fillRect(2, 1, 1, 2); ctx.fillRect(9, 1, 1, 2);
    ctx.fillStyle = '#8a8f98'; ctx.fillRect(2, 3, 8, 4);
    ctx.fillStyle = '#3ee87a'; ctx.fillRect(5, 4, 2, 2);
    ctx.fillStyle = '#1a1a2e'; ctx.fillRect(2, 7, 8, 1);
  });
  canvasTex(scene, 'mine', 10, 6, (ctx) => {
    ctx.fillStyle = '#1a1a2e'; ctx.fillRect(1, 1, 8, 5); ctx.fillRect(0, 2, 10, 3);
    ctx.fillStyle = '#4a4f58'; ctx.fillRect(2, 1, 6, 1);
    ctx.fillStyle = '#3ee87a'; ctx.fillRect(4, 2, 2, 2);
  });
  makeFont(scene);
  makeIcons(scene);
}

// Palette-swap + layer the character into the 'player' canvas texture (redrawn in place).
export function makePlayerTexture(scene, look) {
  if (!scene.textures.exists('player')) scene.textures.createCanvas('player', 32, 32);
  const tex = scene.textures.get('player');
  const { skin, hairColor, outfit } = LOOK_OPTIONS;
  const pal = {
    ...PAL,
    S: skin[look.skin], s: shade(skin[look.skin]),
    H: hairColor[look.hairColor], h: shade(hairColor[look.hairColor]),
    U: outfit[look.outfit], u: shade(outfit[look.outfit]),
    Z: '#e2d2ac', z: shade('#e2d2ac'), // lab coat beige: fixed, the outfit color goes to the shirt
  };
  tex.context.clearRect(0, 0, 32, 32);
  draw(tex.context, BODY, pal);
  draw(tex.context, CLOTHES[look.clothes], pal);
  draw(tex.context, HEADWEAR[look.hair], pal);
  tex.refresh();
}

const LOOK_KEY = 'eniac-defenders-look-v3'; // bumped when the default look changes
export function loadLook() {
  const look = { name: 'Volt', clothes: LOOK_OPTIONS.clothes.indexOf('Lab Coat'), skin: 0, hair: LOOK_OPTIONS.hair.indexOf('Goggles'), hairColor: 1, outfit: LOOK_OPTIONS.outfit.indexOf('#ecf0f1') }; // brown hair, white shirt
  try {
    const saved = JSON.parse(localStorage.getItem(LOOK_KEY)) || {};
    for (const k of Object.keys(LOOK_OPTIONS)) {
      if (Number.isInteger(saved[k]) && saved[k] >= 0 && saved[k] < LOOK_OPTIONS[k].length) look[k] = saved[k];
    }
    if (typeof saved.name === 'string' && saved.name.trim()) look.name = saved.name.trim().slice(0, 12);
  } catch { /* corrupt storage: fall back to defaults */ }
  return look;
}
export const saveLook = (look) => localStorage.setItem(LOOK_KEY, JSON.stringify(look));

// ---------- upgrade icons: 10x10 pictograms on a 14x14 frame in the kind's color ----------
export const KIND_COLORS = { trait: '#ff9a3c', stat: '#3ee87a', gun: '#5ab4ff', gear: '#b48cff' };
const ICON_PAL = {
  K: '#1a1a2e', W: '#ffffff', G: '#3ee87a', g: '#1c7a45', B: '#5ab4ff', b: '#1e6fb8', Y: '#ffd23f',
  y: '#b8862a', R: '#e03c3c', r: '#8a1f1f', P: '#b48cff', L: '#c8ccd2', D: '#8a8f98', N: '#8a5a30', T: '#d8c08a',
};
const ICONS = {
  trait: {
    glass: ['.......BW.', '......BWB.', '.....BWB..', '....BWB...', '...BWR....', '..KBR.....', '.KDDK.....', 'KDDDDK....', 'KDDDDK....', '.KKKK.....'],
    pacifist: ['.......G..', '..BB..GGG.', '.BWBB.GGG.', '..BB...G..', '..DD...G..', '..DD......', '..DD......', '.DDDD.....', 'KKKKKK....'],
    lonewolf: ['.K......K.', '.KD....DK.', '.KDD..DDK.', '.KDDDDDDK.', 'KDDYDDYDDK', 'KDDDDDDDDK', '.KDDDDDDK.', '..KDLLDK..', '...KDDK...', '....KK....'],
    overclock: ['..KKKKK...', '.KWWWWWK..', 'KWWWKWWWK.', 'KWWWKWWWK.', 'KWWWKKWWK.', 'KWWWWWWYY.', '.KWWWWYY..', '..KKKYYYY.', '.....YY...', '....Y.....'],
    baron: ['...KKKK...', '...KKKK...', '...KKKK...', '...KKKK...', '...RRRR...', '.KKKKKKKK.', '..........', '...YYYY...', '..YyYYyY..', '...YYYY...'],
    juggernaut: ['...DDDD...', '..DLLLLD..', '.DLDDDDLD.', '.DLDDDDLD.', '.DKKKKKKD.', '.DKBKKBKD.', '.DLDDDDLD.', '.DLLDDLLD.', '..DD..DD..'],
    blitz: ['......YYY.', '.....YYY..', 'LL..YYY...', '...YYYYYY.', 'LL....YYY.', '.....YYY..', 'LL..YYY...', '...YYY....', '...YY.....', '..Y.......'],
    fortress: ['.D.D..D.D.', '.DDD..DDD.', '.DLD..DLD.', '.DLDDDDLD.', '.DLLLLLLD.', '.DLLKKLLD.', '.DLLKKLLD.', '.DLLKKLLD.', '.DDDDDDDD.'],
    vampire: ['....R.....', '...RR.....', '...RRR....', '..RRRRR...', '..RWRRR...', '.RRWRRRR..', '.RRRRRRR..', '.rRRRRRr..', '..rRRRr...', '...rrr....'],
    martyr: ['..YYYYY...', '.Y.....Y..', '..YYYYY...', '.RR...RR..', 'RRRR.RRRR.', 'RRRRRRRRR.', '.RRRRRRR..', '..RRRRR...', '...RRR....', '....R.....'],
    gambler: ['.KKKKKKKK.', 'KWWWWWWWWK', 'KWKWWWWKWK', 'KWWWWWWWWK', 'KWWWKKWWWK', 'KWWWKKWWWK', 'KWWWWWWWWK', 'KWKWWWWKWK', 'KWWWWWWWWK', '.KKKKKKKK.'],
    greed: ['...KKKK...', '....NN....', '...KNNK...', '..NNNNNN..', '.NNNYYNNN.', '.NNYNNNNN.', '.NNNYYNNN.', '.NNNNNYNN.', '.NNYYYNNN.', '..NNNNNN..'],
  },
  stat: {
    hp: ['..........', '.RR...RR..', 'RWRR.RRRR.', 'RWRRRRRRR.', 'RRRRRRRRR.', '.RRRRRRR..', '..RRRRR...', '...RRR....', '....R.....'],
    speed: ['..........', 'G...G.....', 'GG..GG....', '.GG..GG...', '..GG..GG..', '..GG..GG..', '.GG..GG...', 'GG..GG....', 'G...G.....'],
    dmg: ['.....YYY..', '....YYY...', '...YYY....', '..YYYYYY..', '.....YYY..', '....YYY...', '...YYY....', '..YYY.....', '..YY......', '..Y.......'],
    rate: ['..........', 'Y..Y..Y...', 'YY.YY.YY..', '.YY.YY.YY.', 'YY.YY.YY..', 'Y..Y..Y...', '..........', 'GGGGGGGG..', '.GGGGGG...'],
    magnet: ['..RRRRRR..', '.RRRRRRRR.', 'RRR....RRR', 'RR......RR', 'RR......RR', 'RR......RR', 'LL......LL', 'LL......LL'],
    salvage: ['....YY....', '.Y.YYYY.Y.', '..YYYYYY..', '.YYYKKYYY.', 'YYYK..KYYY', 'YYYK..KYYY', '.YYYKKYYY.', '..YYYYYY..', '.Y.YYYY.Y.', '....YY....'],
    tdmg: ['...BB.....', '..BWBB....', '...BB.....', '...DD..Y..', '...DD.YY..', '...DD.YYY.', '...DD..YY.', '..DDDD.Y..', '.KKKKKK...'],
    trange: ['.B......B.', 'B..BBBB..B', 'B.B....B.B', '..B.DD.B..', '....DD....', '....DD....', '....DD....', '...DDDD...', '..KKKKKK..'],
    tcost: ['......KK..', '.....KYYK.', '....KYYYK.', '...KYYKYK.', '..KYYYYK..', '.KYYYYK...', 'KYYYYK....', '.KYYK.....', '..KK......'],
    regen: ['...GGGG...', '...GWWG...', '...GWWG...', 'GGGGWWGGGG', 'GWWWWWWWWG', 'GWWWWWWWWG', 'GGGGWWGGGG', '...GWWG...', '...GWWG...', '...GGGG...'],
    armor: ['.BBBBBBBB.', 'BWWBBBBBBB', 'BWBBBBBBBB', 'BBBBBBBBBB', 'BBBBBBBBBB', '.BBBBBBBB.', '.bBBBBBBb.', '..bBBBBb..', '...bBBb...', '....bb....'],
    casing: ['KKKKKKK...', 'KTTTTTK...', 'KTRYGTK...', 'KTTTTTK...', 'KTRYGTKG..', 'KTTTTTGGG.', 'KTTTTTKG..', 'KTTTTTK...', 'KKKKKKK...'],
  },
  gun: {
    shotgun: ['.......Y..', '.....YY...', '...YY.....', 'DDDYYYYYYY', 'DDDKK.....', '.DK.YY....', '.DK...YY..', '.......Y..'],
    rail: ['..........', '..........', '..........', 'DDDDGGGGGG', 'DLLDWWWWWW', 'DDDDGGGGGG', '.DK.......', '.DK.......'],
    mortar: ['....GGG...', '...GWWGG..', '...GWGGG..', '...GGGGG..', '....GGG...', '..........', '.D......G.', '..D....G..', '...DDGG...', '.DDDDD....'],
    minigun: ['..........', 'DDDDDDDDD.', 'LLLLLLLLL.', 'DDDDDDDDD.', 'LLLLLLLLL.', 'DDDDDDDDD.', '.KKK......', '.KK.......', '.K........'],
    nova: ['....G.....', '.G..G..G..', '..GGGGG...', '..GWWWG...', 'GGGWWWGGG.', '..GWWWG...', '..GGGGG...', '.G..G..G..', '....G.....'],
    seeker: ['....R.....', '..RRRRR...', '.R..R..R..', '.R..R..R..', 'RRRRRRRRR.', '.R..R..R..', '.R..R..R..', '..RRRRR...', '....R.....'],
  },
  gear: {
    drone: ['..........', 'LLLL..LLLL', '..D....D..', '..DDDDDD..', '.DDDGGDDD.', '.DDDGGDDD.', '..KKKKKK..'],
    shield: ['...BBBB...', '..B....B..', '.B..WW..B.', 'B..WGGW..B', 'B..WGGW..B', 'B...WW...B', '.B......B.', '..B....B..', '...BBBB...'],
    boots: ['.......Y..', '.NNN..YY..', '.NNN.YYYY.', '.NNN...YY.', '.NNN..YY..', '.NNNN.Y...', '.NNNNNN...', '.NNNNNNN..', 'KKKKKKKK..'],
    repair: ['......L.L.', '......L.L.', '......LLL.', '.....LLL..', '....LLL...', '...LLL....', '..LLL.....', '.LLL......', 'LLL.......', '.L........'],
    mines: ['..........', '..........', '...KKKK...', '.KKDDDDKK.', 'KDDDGGDDDK', 'KDDDGGDDDK', '.KKKKKKKK.'],
    stun: ['....Y.....', '...YYY....', 'YYYYYYYY..', '.YYYYYY...', '..YYYY....', '.YY..YY...', '.Y....Y...', '.......P..', '..P..PPP..', '.PPP..P...'],
  },
};

function makeIcons(scene) {
  for (const [kind, set] of Object.entries(ICONS)) for (const [id, rows] of Object.entries(set)) {
    canvasTex(scene, `up_${id}`, 14, 14, (ctx) => {
      ctx.fillStyle = UI.bg; ctx.fillRect(1, 1, 12, 12);
      ctx.fillStyle = KIND_COLORS[kind];
      ctx.fillRect(2, 0, 10, 1); ctx.fillRect(2, 13, 10, 1); ctx.fillRect(0, 2, 1, 10); ctx.fillRect(13, 2, 1, 10);
      ctx.fillRect(1, 1, 1, 1); ctx.fillRect(12, 1, 1, 1); ctx.fillRect(1, 12, 1, 1); ctx.fillRect(12, 12, 1, 1);
      const top = Math.floor((10 - rows.length) / 2);
      rows.forEach((row, y) => [...row.padEnd(10, '.').slice(0, 10)].forEach((c, x) => {
        if (c === '.') return;
        ctx.fillStyle = ICON_PAL[c]; ctx.fillRect(2 + x, 2 + top + y, 1, 1);
      }));
    });
  }
}

// ---------- UI: green + dark blue identity, all pixel art ----------
export const UI = {
  green: '#3ee87a', greenDark: '#1c7a45', bg: '#081226', panel: '#0d1c38', border: '#21417a',
  text: '#dcf3e6', muted: '#7d98bd', red: '#ff5a5a', sky: '#5ab4ff',
};
export const hex = (c) => parseInt(c.slice(1), 16);

// 5x7 pixel font. Lowercase reuses the uppercase glyphs.
const GLYPHS = {
  A: '.###. #...# #...# ##### #...# #...# #...#', B: '####. #...# #...# ####. #...# #...# ####.',
  C: '.###. #...# #.... #.... #.... #...# .###.', D: '####. #...# #...# #...# #...# #...# ####.',
  E: '##### #.... #.... ####. #.... #.... #####', F: '##### #.... #.... ####. #.... #.... #....',
  G: '.###. #...# #.... #.### #...# #...# .####', H: '#...# #...# #...# ##### #...# #...# #...#',
  I: '.###. ..#.. ..#.. ..#.. ..#.. ..#.. .###.', J: '..### ...#. ...#. ...#. ...#. #..#. .##..',
  K: '#...# #..#. #.#.. ##... #.#.. #..#. #...#', L: '#.... #.... #.... #.... #.... #.... #####',
  M: '#...# ##.## #.#.# #.#.# #...# #...# #...#', N: '#...# #...# ##..# #.#.# #..## #...# #...#',
  O: '.###. #...# #...# #...# #...# #...# .###.', P: '####. #...# #...# ####. #.... #.... #....',
  Q: '.###. #...# #...# #...# #.#.# #..#. .##.#', R: '####. #...# #...# ####. #.#.. #..#. #...#',
  S: '.###. #...# #.... .###. ....# #...# .###.', T: '##### ..#.. ..#.. ..#.. ..#.. ..#.. ..#..',
  U: '#...# #...# #...# #...# #...# #...# .###.', V: '#...# #...# #...# #...# #...# .#.#. ..#..',
  W: '#...# #...# #...# #.#.# #.#.# #.#.# .#.#.', X: '#...# #...# .#.#. ..#.. .#.#. #...# #...#',
  Y: '#...# #...# .#.#. ..#.. ..#.. ..#.. ..#..', Z: '##### ....# ...#. ..#.. .#... #.... #####',
  0: '.###. #...# #..## #.#.# ##..# #...# .###.', 1: '..#.. .##.. ..#.. ..#.. ..#.. ..#.. .###.',
  2: '.###. #...# ....# ...#. ..#.. .#... #####', 3: '##### ...#. ..#.. ...#. ....# #...# .###.',
  4: '...#. ..##. .#.#. #..#. ##### ...#. ...#.', 5: '##### #.... ####. ....# ....# #...# .###.',
  6: '..##. .#... #.... ####. #...# #...# .###.', 7: '##### ....# ...#. ..#.. .#... .#... .#...',
  8: '.###. #...# #...# .###. #...# #...# .###.', 9: '.###. #...# #...# .#### ....# ...#. .##..',
  '!': '..#.. ..#.. ..#.. ..#.. ..#.. ..... ..#..', '?': '.###. #...# ....# ...#. ..#.. ..... ..#..',
  '.': '..... ..... ..... ..... ..... ..... ..#..', ',': '..... ..... ..... ..... ..... ..#.. .#...',
  ':': '..... ..#.. ..... ..... ..... ..#.. .....', ';': '..... ..#.. ..... ..... ..... ..#.. .#...',
  "'": '..#.. ..#.. ..... ..... ..... ..... .....', '"': '.#.#. .#.#. ..... ..... ..... ..... .....',
  '-': '..... ..... ..... .###. ..... ..... .....', '+': '..... ..#.. ..#.. ##### ..#.. ..#.. .....',
  '/': '....# ....# ...#. ..#.. .#... #.... #....', '(': '...#. ..#.. .#... .#... .#... ..#.. ...#.',
  ')': '.#... ..#.. ...#. ...#. ...#. ..#.. .#...', '[': '.###. .#... .#... .#... .#... .#... .###.',
  ']': '.###. ...#. ...#. ...#. ...#. ...#. .###.', '<': '...#. ..#.. .#... #.... .#... ..#.. ...#.',
  '>': '.#... ..#.. ...#. ....# ...#. ..#.. .#...', '=': '..... ..... ##### ..... ##### ..... .....',
  '%': '##..# ##..# ...#. ..#.. .#... #..## #..##', _: '..... ..... ..... ..... ..... ..... #####',
  '#': '.#.#. .#.#. ##### .#.#. ##### .#.#. .#.#.', '*': '..... #.#.# .###. ##### .###. #.#.# .....',
  '&': '.##.. #..#. #.#.. .#... #.#.# #..#. .##.#', ' ': '..... ..... ..... ..... ..... ..... .....',
};
const FONT_CHARS = Object.keys(GLYPHS).join('') + 'abcdefghijklmnopqrstuvwxyz';
const GW = 7, GH = 9; // 5x7 glyph + 1 px dark outline all round

function makeFont(scene) {
  canvasTex(scene, 'pxfont', GW * FONT_CHARS.length, GH, (ctx) => {
    [...FONT_CHARS].forEach((ch, i) => {
      const rows = GLYPHS[ch.toUpperCase()].split(' ');
      const on = (x, y) => rows[y]?.[x] === '#';
      for (let y = -1; y <= 7; y++) for (let x = -1; x <= 5; x++) {
        let edge = false;
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) edge ||= on(x + dx, y + dy);
        if (!edge && !on(x, y)) continue;
        ctx.fillStyle = on(x, y) ? '#ffffff' : '#050b18';
        ctx.fillRect(i * GW + 1 + x, 1 + y, 1, 1);
      }
    });
  });
  scene.cache.bitmapFont.add('px', Phaser.GameObjects.RetroFont.Parse(scene, {
    image: 'pxfont', width: GW, height: GH, chars: FONT_CHARS, charsPerRow: FONT_CHARS.length,
    spacing: { x: 0, y: 0 }, offset: { x: 0, y: 0 }, lineSpacing: 0,
  }));
}

// Pixel text. `size` keeps the old font-size feel and maps to an integer scale (9 px per step).
// White glyphs are tinted, so the dark outline survives any color.
export const txt = (scene, x, y, s, size = 10, color = UI.text) =>
  scene.add.bitmapText(x, y, 'px', s).setLetterSpacing(-1)
    .setScale(size <= 12 ? 1 : size <= 20 ? 2 : 4).setTint(hex(color));

// Chamfered pixel panel drawn at (x, y); move it later with setPosition.
export function panel(scene, x, y, w, h, border = UI.border, fill = UI.panel, alpha = 0.92) {
  const g = scene.add.graphics().setPosition(x, y);
  if (alpha) g.fillStyle(hex(fill), alpha).fillRect(1, 1, w - 2, h - 2);
  g.fillStyle(hex(border))
    .fillRect(2, 0, w - 4, 1).fillRect(2, h - 1, w - 4, 1).fillRect(0, 2, 1, h - 4).fillRect(w - 1, 2, 1, h - 4)
    .fillRect(1, 1, 1, 1).fillRect(w - 2, 1, 1, 1).fillRect(1, h - 2, 1, 1).fillRect(w - 2, h - 2, 1, 1);
  return g;
}
