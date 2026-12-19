// All art is defined here as pixel strings and drawn to canvas textures at load time.
// Sprite rows are the LEFT half (16 px, right-aligned to the center line) and get
// mirrored, unless `full: true` (rows are 32 px wide). Missing rows are padded.

const PAL = {
  K: '#1a1a2e', W: '#ffffff', Y: '#ffd23f', y: '#b8862a', B: '#5ad1ff', b: '#1e6fb8',
  L: '#c8ccd2', G: '#8a8f98', g: '#4a4f58', C: '#e08a3a', c: '#8a4a1e', R: '#e03c3c',
  r: '#8a1f1f', P: '#9b59ff', p: '#5a2a9a', N: '#8a5a30', n: '#4a2a14', T: '#d8c08a',
  t: '#9a8050', E: '#3fbf5a', e: '#1f6a30', O: '#ff9a3c', M: '#7a2a2a', V: '#34406a',
  X: '#3a2a1a', Q: '#3a2f4a',
};

const SPRITES = {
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

export const LOOK_OPTIONS = {
  skin: ['#f5d0a9', '#e0ac69', '#c68642', '#8d5524', '#5c3a21', '#9fe0a0'],
  hair: HEADWEAR.map((h) => h.name),
  hairColor: ['#2b1d0e', '#6b3e1f', '#d9a441', '#c0392b', '#ecf0f1', '#8e44ad', '#2e86de'],
  outfit: ['#2e86de', '#c0392b', '#27ae60', '#8e44ad', '#e67e22', '#34495e', '#ecf0f1'],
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

function floorTile(ctx, v) {
  const r = rng(v * 7919 + 13);
  ctx.fillStyle = '#1d4d34'; ctx.fillRect(0, 0, 32, 32);
  for (let i = 0; i < 46; i++) {
    ctx.fillStyle = r() < 0.5 ? '#18422c' : '#22583c';
    ctx.fillRect((r() * 32) | 0, (r() * 32) | 0, 1, 1);
  }
  const via = (x, y) => { ctx.fillStyle = '#d9a441'; ctx.fillRect(x - 1, y - 1, 3, 3); ctx.fillStyle = '#123322'; ctx.fillRect(x, y, 1, 1); };
  ctx.fillStyle = '#9a7430';
  if (v === 1) { const y = 8 + ((r() * 16) | 0); ctx.fillRect(0, y, 18, 1); via(19, y); }
  if (v === 2) { const x = 8 + ((r() * 16) | 0); ctx.fillRect(x, 0, 1, 14); ctx.fillRect(x, 14, 8, 1); via(x + 9, 14); }
  if (v === 3) { // small chip with pins
    ctx.fillStyle = '#c8ccd2';
    for (let i = 0; i < 4; i++) { ctx.fillRect(11 + i * 3, 10, 1, 2); ctx.fillRect(11 + i * 3, 20, 1, 2); }
    ctx.fillStyle = '#15151c'; ctx.fillRect(10, 12, 12, 8);
    ctx.fillStyle = '#3a3a48'; ctx.fillRect(11, 13, 2, 1);
  }
}

function busTile(ctx) {
  ctx.fillStyle = '#2d323c'; ctx.fillRect(0, 0, 32, 32);
  ctx.fillStyle = '#363c48';
  for (let y = 2; y < 32; y += 4) ctx.fillRect(0, y, 32, 1);
  ctx.fillStyle = '#252932';
  for (let x = 0; x < 32; x += 8) ctx.fillRect(x, 0, 1, 32);
  ctx.fillStyle = '#59606e';
  [[3, 3], [28, 3], [3, 28], [28, 28]].forEach(([x, y]) => ctx.fillRect(x, y, 1, 1));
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
  ctx.fillStyle = '#ffd23f';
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
  canvasTex(scene, 'bus', 32, 32, busTile);
  canvasTex(scene, 'eniac', 128, 96, eniacTex);
  canvasTex(scene, 'spark', 2, 2, (ctx) => { ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, 2, 2); });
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
  };
  tex.context.clearRect(0, 0, 32, 32);
  draw(tex.context, BODY, pal);
  draw(tex.context, HEADWEAR[look.hair], pal);
  tex.refresh();
}

const LOOK_KEY = 'eniac-defenders-look';
export function loadLook() {
  const look = { name: 'Volt', skin: 0, hair: 0, hairColor: 0, outfit: 0 };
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

export const txt = (scene, x, y, s, size = 10, color = '#e8f4ff', stroke = 2) =>
  scene.add.text(x, y, s, {
    fontFamily: 'monospace', fontSize: `${size}px`, fontStyle: 'bold', color,
    stroke: '#05070d', strokeThickness: stroke,
  });
