import Phaser from 'phaser';
import { txt, panel, UI, hex, KIND_COLORS, ENIAC_LIGHTS, makeTextures, makePlayerTexture, loadLook } from './art.js';
import { BASE_STATS, GUNS, UPGRADES, rollUpgrades, takeUpgrade } from './upgrades.js';

// W x H is the screen; the world (COLS x ROWS tiles) is bigger and the camera follows the player.
// ENIAC sits in the middle and bugs fly at it from every edge.
const T = 32, COLS = 40, ROWS = 26, TOP = 16, W = 640, H = 400, WW = COLS * T, WH = ROWS * T;
const ENIAC = { x: 18, y: 11, w: 4, h: 3 };
const ENIAC_C = { x: (ENIAC.x + ENIAC.w / 2) * T, y: (ENIAC.y + ENIAC.h / 2) * T };
const CELL = 80, MENU = { x: W - 3 * CELL - 4, y: H - 34, w: 3 * CELL + 4, h: 34 };
const WAVE_BTN = { x: 4, y: H - 34, w: 104, h: 34 };
const inRect = (p, r) => p.x >= r.x && p.x < r.x + r.w && p.y >= r.y && p.y < r.y + r.h;
const DASH = { speed: 520, ms: 150 }; // burst speed and length; cooldown is st.dashCd
const KIND = Object.fromEntries(Object.entries(KIND_COLORS).map(([k, c]) => [k, [k.toUpperCase(), c]]));
const UP_BY_ID = Object.fromEntries(UPGRADES.map((u) => [u.id, u]));
const TRAY = { right: W - 4, y: TOP + 4, step: 16, perRow: 12 }; // collected upgrade icons, top right
const SPAWN_POS = { x: 560, y: 480 };

const BUGS = {
  ant: { hp: 22, speed: 42, armor: 0, dmg: 3, scrap: 2, r: 7, weave: 0.9 },
  moth: { hp: 16, speed: 70, armor: 0, dmg: 4, scrap: 3, r: 9, weave: 1.1 },
  roach: { hp: 55, speed: 48, armor: 1, dmg: 6, scrap: 5, r: 9, weave: 0.6 },
  beetle: { hp: 140, speed: 24, armor: 4, dmg: 10, scrap: 9, r: 11, weave: 0.3 },
  boss: { hp: 2600, speed: 14, armor: 6, dmg: 60, scrap: 120, r: 22, weave: 0.15, scale: 2 },
};
const TOWERS = {
  tesla: { name: 'Tesla', cost: 50, range: 110, cd: 1100 },
  zapper: { name: 'Zapper', cost: 35, range: 95, cd: 260 },
  emp: { name: 'EMP', cost: 60, range: 80, cd: 1900 },
};
const TOWER_KEYS = Object.keys(TOWERS);
// weave: max heading swing (rad) while flying; keep < PI/2 so bugs always close in.
// ponytail: speeds hand-tuned for straight flight, retune if waves feel off.
// [type, count, ms between spawns]; groups run one after another.
const WAVES = [
  [['ant', 8, 700]],
  [['ant', 12, 500], ['moth', 4, 800]],
  [['roach', 6, 900], ['ant', 12, 400]],
  [['moth', 10, 500], ['beetle', 3, 1800]],
  [['ant', 20, 300], ['roach', 6, 800], ['beetle', 2, 2000]],
  [['moth', 14, 400], ['roach', 8, 700]],
  [['ant', 25, 250], ['beetle', 6, 1400]],
  [['roach', 14, 500], ['moth', 14, 400], ['beetle', 3, 1500]],
  [['ant', 30, 200], ['moth', 10, 400], ['beetle', 8, 1100]],
  [['boss', 1, 0], ['ant', 20, 350], ['beetle', 6, 1600], ['moth', 12, 500]],
];

const center = (tx, ty) => ({ x: tx * T + 16, y: ty * T + 16 });
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const inEniac = (x, y, pad = 0) =>
  x > ENIAC.x * T - pad && x < (ENIAC.x + ENIAC.w) * T + pad &&
  y > ENIAC.y * T - pad && y < (ENIAC.y + ENIAC.h) * T + pad;

export class GameScene extends Phaser.Scene {
  constructor() { super('game'); }

  create() {
    makeTextures(this);
    this.look = loadLook();
    makePlayerTexture(this, this.look);
    Object.assign(this, {
      st: BASE_STATS(), equip: new Set(), owned: new Set(), counts: {}, trayUi: [], tipUi: null, trayRect: { x: 0, y: 0, w: 0, h: 0 }, gunKey: 'arc', choosing: false, mines: [], drone: null, droneAt: 0, mineAt: 0,
      scrap: 80, eniacHp: 100, wave: 0, over: false, kills: 0, build: null,
      bugs: [], towers: [], pickups: [], queue: [], waveActive: false,
      nextWaveAt: this.time.now + 12000, lastSfx: {},
    });

    this.buildMap();
    this.buildEniac();
    this.buildPlayer();
    this.buildHud();
    this.cameras.main.startFollow(this.player, true, 0.15, 0.15);
    this.sparks = this.add.particles(0, 0, 'spark', {
      speed: { min: 30, max: 130 }, lifespan: 320, alpha: { start: 1, end: 0 },
      tint: [0xffffff, 0x3ee87a, 0x5ad1ff], emitting: false,
    }).setDepth(50);
    this.barG = this.add.graphics().setDepth(40);

    this.keys = this.input.keyboard.addKeys('W,A,S,D,UP,DOWN,LEFT,RIGHT,ONE,TWO,THREE,FOUR,ESC,SPACE,X,N');
    ['ONE', 'TWO', 'THREE', 'FOUR'].forEach((key, i) => this.keys[key].on('down', () => {
      if (this.choosing) this.pick(this.offerPicks[i]);
      else if (TOWER_KEYS[i]) this.selectBuild(TOWER_KEYS[i]);
    }));
    this.keys.ESC.on('down', () => this.selectBuild(null));
    this.keys.N.on('down', () => this.nextWave());
    this.keys.SPACE.on('down', () => this.dash());
    this.keys.X.on('down', () => this.sellAt(this.input.activePointer));
    this.input.mouse.disableContextMenu();
    this.input.on('pointerdown', (p, over) => {
      if (this.over || this.choosing || over.length) return;
      if (p.rightButtonDown()) this.selectBuild(null);
      else if (this.build) this.tryPlace(p);
    });
    this.banner('Defend ENIAC!  Press N to start wave 1');
  }

  // ---------- setup ----------
  buildMap() {
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
      const h = ((x * 73856093) ^ (y * 19349663)) >>> 0;
      this.add.image(x * T, y * T, `floor${h % 100 < 55 ? 0 : 1 + (h % 3)}`).setOrigin(0);
    }
  }

  buildEniac() {
    const ex = ENIAC.x * T, ey = ENIAC.y * T;
    this.eniac = this.add.image(ex, ey, 'eniac').setOrigin(0).setDepth(5);
    const lights = this.add.graphics().setDepth(6);
    this.time.addEvent({
      delay: 140, loop: true, callback: () => {
        lights.clear();
        const colors = this.eniacHp < this.st.eniacMax * 0.35 ? [0xff3030, 0xff3030, 0xffd23f] : [0xff4444, 0xffd23f, 0x44ff77, 0x5ad1ff];
        for (const [lx, ly] of ENIAC_LIGHTS) {
          if (Math.random() < 0.45) lights.fillStyle(Phaser.Utils.Array.GetRandom(colors)).fillRect(ex + lx, ey + ly, 2, 2);
        }
      },
    });
  }

  buildPlayer() {
    this.player = { ...SPAWN_POS, hp: 100, alive: true, inv: 0, nextShot: 0, dashUntil: 0, dashReady: 0, dx: 1, dy: 0 };
    this.pShadow = this.add.ellipse(0, 0, 16, 5, 0x000000, 0.35).setDepth(19);
    this.pSprite = this.add.image(0, 0, 'player').setDepth(20);
    this.gun = this.add.image(0, 0, 'gun').setDepth(21);
    this.nameTag = txt(this, 0, 0, this.look.name, 8, UI.green).setOrigin(0.5).setDepth(22);
  }

  buildHud() {
    const before = new Set(this.children.list);
    this.add.rectangle(0, 0, W, TOP, hex(UI.bg)).setOrigin(0).setDepth(60);
    this.add.rectangle(0, TOP - 1, W, 1, hex(UI.greenDark)).setOrigin(0).setDepth(60);
    this.hudG = this.add.graphics().setDepth(61);
    this.waveText = txt(this, 4, 3, '', 10, UI.green).setDepth(62);
    txt(this, 100, 3, 'ENIAC', 10).setDepth(62);
    txt(this, 252, 3, 'HP', 10).setDepth(62);
    this.add.image(376, 8, 'scrap').setDepth(62);
    this.scrapText = txt(this, 388, 3, '', 10, UI.green).setDepth(62);
    this.statusText = txt(this, W - 4, 3, '', 10, UI.muted).setOrigin(1, 0).setDepth(62);

    // build menu
    panel(this, MENU.x, MENU.y, MENU.w, MENU.h).setDepth(60);
    this.menuSel = panel(this, 0, MENU.y + 2, CELL, MENU.h - 4, UI.green, UI.green, 0.15).setDepth(61).setVisible(false);
    this.costTexts = {};
    TOWER_KEYS.forEach((k, i) => {
      const x = MENU.x + 2 + i * CELL;
      this.add.image(x + 15, MENU.y + 17, k).setDepth(62);
      txt(this, x + 29, MENU.y + 6, `${i + 1} ${TOWERS[k].name}`, 8).setDepth(62);
      this.costTexts[k] = txt(this, x + 29, MENU.y + 19, `${TOWERS[k].cost}`, 9, UI.green).setDepth(62);
      this.add.zone(x, MENU.y, CELL, MENU.h).setOrigin(0).setInteractive({ useHandCursor: true }).setDepth(63)
        .on('pointerdown', () => this.selectBuild(this.build === k ? null : k));
    });
    // next wave button
    const wb = WAVE_BTN;
    this.waveBtn = [
      panel(this, wb.x, wb.y, wb.w, wb.h, UI.green, UI.greenDark).setDepth(60),
      txt(this, wb.x + wb.w / 2, wb.y + 11, 'NEXT WAVE', 10, UI.text).setOrigin(0.5).setDepth(62),
      txt(this, wb.x + wb.w / 2, wb.y + 23, '[N]', 8, UI.green).setOrigin(0.5).setDepth(62),
    ];
    this.add.zone(wb.x, wb.y, wb.w, wb.h).setOrigin(0).setInteractive({ useHandCursor: true }).setDepth(63)
      .on('pointerdown', () => this.nextWave());
    this.gunText = txt(this, 4, wb.y - 12, '', 8, UI.sky).setDepth(62);
    this.children.list.forEach((c) => before.has(c) || c.setScrollFactor(0));
    this.ghost = this.add.image(0, 0, 'tesla').setAlpha(0.6).setDepth(30).setVisible(false);
    this.ghostG = this.add.graphics().setDepth(29);
  }

  // ---------- helpers ----------
  sfx(name, freq, dur = 0.08, type = 'square', vol = 0.04, slideTo = freq / 3) {
    const ctx = this.sound.context;
    const now = this.time.now;
    if (!ctx || ctx.state !== 'running' || now - (this.lastSfx[name] || 0) < 45) return;
    this.lastSfx[name] = now;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, ctx.currentTime);
    o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), ctx.currentTime + dur);
    g.gain.setValueAtTime(vol, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
    o.connect(g).connect(ctx.destination);
    o.start(); o.stop(ctx.currentTime + dur);
  }

  banner(msg, color = UI.green) {
    this.children.list.filter((c) => c.name === 'banner').forEach((c) => c.destroy());
    const t = txt(this, W / 2, 150, msg, 16, color).setOrigin(0.5).setDepth(90).setName('banner').setScrollFactor(0);
    this.tweens.add({ targets: t, alpha: 0, y: 130, delay: 1800, duration: 500, onComplete: () => t.destroy() });
  }

  floatText(x, y, msg, color = UI.green) {
    const t = txt(this, x, y, msg, 8, color).setOrigin(0.5).setDepth(55);
    this.tweens.add({ targets: t, y: y - 14, alpha: 0, duration: 600, onComplete: () => t.destroy() });
  }

  zap(x1, y1, x2, y2, color, width = 2) {
    const len = Math.hypot(x2 - x1, y2 - y1) || 1;
    const nx = -(y2 - y1) / len, ny = (x2 - x1) / len;
    const n = Math.max(3, Math.floor(len / 9));
    const pts = [];
    for (let i = 0; i <= n; i++) {
      const j = i === 0 || i === n ? 0 : Phaser.Math.Between(-5, 5);
      pts.push({ x: x1 + ((x2 - x1) * i) / n + nx * j, y: y1 + ((y2 - y1) * i) / n + ny * j });
    }
    const g = this.add.graphics().setDepth(45);
    g.lineStyle(width + 2, color, 0.45).strokePoints(pts);
    g.lineStyle(width, 0xffffff, 1).strokePoints(pts);
    this.tweens.add({ targets: g, alpha: 0, duration: 140, onComplete: () => g.destroy() });
  }

  nearestBug(pos, range, exclude) {
    let best = null, bd = range;
    for (const b of this.bugs) {
      if (b.dead || exclude?.has(b)) continue;
      const d = dist(pos, b);
      if (d <= bd) { bd = d; best = b; }
    }
    return best;
  }

  chain(x, y, first, dmg, jumps, range, falloff, color, byPlayer = false) {
    const hit = new Set();
    let cur = first;
    for (let i = 0; i <= jumps && cur; i++) {
      this.zap(x, y, cur.x, cur.y, color);
      this.sparks.explode(4, cur.x, cur.y);
      hit.add(cur);
      if (byPlayer) this.pHit(cur, dmg); else this.hitBug(cur, dmg);
      ({ x, y } = cur);
      dmg *= falloff;
      cur = this.nearestBug(cur, range, hit);
    }
  }

  // ---------- towers ----------
  selectBuild(k) {
    if (this.over) return;
    if (k && !this.st.canBuild) { this.floatText(this.player.x, this.player.y - 26, 'Lone Wolf: no towers', UI.red); return; }
    this.build = k;
    this.menuSel.setVisible(!!k);
    if (k) {
      this.menuSel.x = MENU.x + 2 + TOWER_KEYS.indexOf(k) * CELL;
      this.ghost.setTexture(k);
    }
  }

  world(p) { return p.positionToCamera(this.cameras.main); }

  overUi(ptr) { return inRect(ptr, MENU) || inRect(ptr, WAVE_BTN) || inRect(ptr, this.trayRect); }

  tileAt(p) { const w = this.world(p); return { tx: Math.floor(w.x / T), ty: Math.floor(w.y / T) }; }

  cost(k) { return Math.round(TOWERS[k].cost * this.st.towerCost); }

  canPlace(tx, ty) {
    if (tx < 0 || ty < 0 || tx >= COLS || ty >= ROWS) return false;
    if (tx >= ENIAC.x && tx < ENIAC.x + ENIAC.w && ty >= ENIAC.y && ty < ENIAC.y + ENIAC.h) return false;
    return !this.towers.some((t) => t.tx === tx && t.ty === ty);
  }

  tryPlace(p) {
    const { tx, ty } = this.tileAt(p);
    if (!this.canPlace(tx, ty)) { this.sfx('err', 120, 0.1, 'square', 0.03, 90); return; }
    const cost = this.cost(this.build);
    if (this.scrap < cost) {
      const w = this.world(p);
      this.floatText(w.x, w.y - 10, 'Need more scrap!', UI.red);
      this.sfx('err', 120, 0.1, 'square', 0.03, 90);
      return;
    }
    this.scrap -= cost;
    const c = center(tx, ty);
    const img = this.add.image(c.x, c.y, this.build).setDepth(10);
    this.tweens.add({ targets: img, scaleY: { from: 0.5, to: 1 }, duration: 150, ease: 'Back.out' });
    this.towers.push({ type: this.build, tx, ty, ...c, img, next: 0, paid: cost });
    this.sparks.explode(12, c.x, c.y);
    this.sfx('build', 300, 0.15, 'triangle', 0.06, 900);
  }

  sellAt(p) {
    if (this.over) return;
    const { tx, ty } = this.tileAt(p);
    const i = this.towers.findIndex((t) => t.tx === tx && t.ty === ty);
    if (i < 0) return;
    const [t] = this.towers.splice(i, 1);
    const refund = Math.floor(t.paid / 2);
    this.scrap += refund;
    this.floatText(t.x, t.y - 12, `+${refund}`);
    this.sparks.explode(10, t.x, t.y);
    t.img.destroy();
  }

  progress(b) { return -dist(b, ENIAC_C); }

  updateTowers(now) {
    for (const t of this.towers) {
      if (now < t.next) continue;
      const def = TOWERS[t.type];
      const range = def.range * this.st.towerRange, td = this.st.towerDmg;
      const targets = this.bugs.filter((b) => !b.dead && dist(t, b) <= range);
      if (!targets.length) continue;
      t.next = now + def.cd;
      const first = targets.reduce((a, b) => (this.progress(b) > this.progress(a) ? b : a));
      if (t.type === 'tesla') {
        this.chain(t.x, t.y - 13, first, 16 * td, 3, 80, 0.75, 0x5ad1ff);
        this.sfx('tesla', 1400, 0.18, 'sawtooth', 0.035, 200);
      } else if (t.type === 'zapper') {
        this.zap(t.x, t.y - 14, first.x, first.y, 0xffd23f, 1);
        this.hitBug(first, 6 * td);
        this.sfx('zapper', 2200, 0.05, 'square', 0.015, 1200);
      } else {
        for (const b of targets) { this.hitBug(b, 4 * td); b.slowUntil = now + 1700; }
        const g = this.add.graphics().setDepth(44);
        this.tweens.addCounter({
          from: 0, to: 1, duration: 380,
          onUpdate: (tw) => { const v = tw.getValue(); g.clear().lineStyle(2, 0x9b59ff, 1 - v).strokeCircle(t.x, t.y, range * v); },
          onComplete: () => g.destroy(),
        });
        this.sfx('emp', 180, 0.3, 'sine', 0.08, 60);
      }
    }
  }

  // ---------- bugs and waves ----------
  nextWave() { if (!this.waveActive && !this.over && !this.choosing) this.startWave(); }

  startWave() {
    this.wave++;
    this.waveActive = true;
    let t = this.time.now + 400;
    for (const [type, count, gap] of WAVES[this.wave - 1]) {
      for (let i = 0; i < count; i++) { this.queue.push({ type, at: t }); t += gap; }
      t += 1200;
    }
    if (WAVES[this.wave - 1].some(([type]) => type === 'boss')) {
      this.banner('BOSS INCOMING: THE MOTHERBUG', UI.red);
      this.cameras.main.shake(500, 0.006);
      this.sfx('boss', 90, 0.8, 'sawtooth', 0.08, 40);
    } else {
      this.banner(`WAVE ${this.wave}`);
    }
  }

  spawn(type) {
    const d = BUGS[type];
    const hp = d.hp * (1 + 0.15 * (this.wave - 1));
    // fly in from a random point just outside one of the four edges
    const side = Phaser.Math.Between(0, 3), rx = Phaser.Math.Between(0, WW), ry = Phaser.Math.Between(0, WH);
    const b = {
      type, ...d, hp, maxHp: hp, phase: Math.random() * Math.PI * 2,
      slowUntil: 0, flashUntil: 0, dead: false,
      x: [-20, WW + 20, rx, rx][side], y: [ry, ry, -20, WH + 20][side],
    };
    const s = d.scale || 1, depth = type === 'boss' ? 16 : 15;
    b.shadow = this.add.ellipse(b.x, b.y, 12 * s, 4 * s, 0x000000, 0.3).setDepth(14);
    if (type !== 'moth') b.wings = this.add.image(b.x, b.y, 'wings').setDepth(depth).setScale(s).setAlpha(0.75);
    b.img = this.add.image(b.x, b.y, type).setDepth(depth).setScale(s);
    this.tweens.add({ targets: type === 'moth' ? b.img : b.wings, scaleX: 0.6 * s, yoyo: true, repeat: -1, duration: type === 'boss' ? 160 : 70 });
    this.bugs.push(b);
  }

  hitBug(b, dmg) {
    if (b.dead) return;
    b.hp -= Math.max(1, dmg - b.armor);
    b.flashUntil = this.time.now + 70;
    if (b.hp <= 0) this.killBug(b);
  }

  killBug(b) {
    b.dead = true;
    this.kills++;
    const boss = b.type === 'boss';
    this.sparks.explode(boss ? 80 : 10, b.x, b.y);
    if (boss) { this.cameras.main.shake(600, 0.01); this.banner('THE MOTHERBUG IS DEBUGGED!'); }
    this.sfx('pop', boss ? 400 : 700, boss ? 0.5 : 0.07, 'square', 0.03, 100);
    const drops = boss ? 12 : 1;
    for (let i = 0; i < drops; i++) {
      const x = b.x + (boss ? Phaser.Math.Between(-30, 30) : 0), y = b.y + (boss ? Phaser.Math.Between(-30, 30) : 0);
      this.pickups.push({ x, y, v: Math.ceil((b.scrap * this.st.scrapMul) / drops), born: this.time.now, homing: false, img: this.add.image(x, y, 'scrap').setDepth(12) });
    }
    this.dropSprites(b);
    const p = this.player;
    if (this.st.killHeal && p.alive) p.hp = Math.min(this.st.maxHp, p.hp + this.st.killHeal);
  }

  dropSprites(b) { for (const o of [b.img, b.wings, b.shadow]) o?.destroy(); }

  hitEniac(b) {
    b.dead = true;
    this.dropSprites(b);
    this.eniacHp = Math.max(0, this.eniacHp - b.dmg);
    this.cameras.main.shake(150, 0.004);
    this.eniac.setTint(hex(UI.red));
    this.time.delayedCall(120, () => this.eniac.clearTint());
    this.sfx('eniac', 110, 0.25, 'sawtooth', 0.06, 50);
    if (this.eniacHp <= 0) this.endScreen(false);
  }

  updateBugs(now, dt) {
    while (this.queue.length && this.queue[0].at <= now) this.spawn(this.queue.shift().type);
    const p = this.player;
    for (const b of this.bugs) {
      // fly straight at ENIAC, weaving side to side
      const ang = Math.atan2(ENIAC_C.y - b.y, ENIAC_C.x - b.x) + Math.sin(now / 350 + b.phase) * b.weave;
      const step = b.speed * (now < b.slowUntil ? 0.45 : 1) * dt;
      b.x += Math.cos(ang) * step; b.y += Math.sin(ang) * step;
      if (inEniac(b.x, b.y)) { this.hitEniac(b); if (this.over) return; continue; }
      const s = b.scale || 1, bob = Math.sin(now / 180 + b.phase) * 2;
      b.img.setPosition(b.x, b.y + bob).setRotation(ang + Math.PI / 2);
      b.wings?.setPosition(b.x, b.y + bob).setRotation(ang + Math.PI / 2);
      b.shadow.setPosition(b.x, b.y + 14 * s);
      if (now < b.flashUntil) b.img.setTintFill(0xffffff);
      else if (now < b.slowUntil) b.img.setTint(0xb48cff);
      else b.img.clearTint();
      // contact damage to the player
      if (p.alive && now > p.inv && dist(p, b) < b.r + 8) {
        p.inv = now + 700;
        if (this.equip.has('shield') && now >= (p.shieldAt || 0)) {
          p.shieldAt = now + 8000;
          this.floatText(p.x, p.y - 26, 'BLOCKED', UI.sky);
          this.sfx('shield', 900, 0.15, 'sine', 0.05, 400);
          continue;
        }
        p.hp -= Math.min(b.dmg, 25) * this.st.dmgTaken;
        this.sfx('hurt', 200, 0.15, 'square', 0.05, 80);
        if (p.hp <= 0) this.killPlayer();
      }
    }
    this.bugs = this.bugs.filter((b) => !b.dead);

    if (this.waveActive && !this.queue.length && !this.bugs.length) {
      this.waveActive = false;
      const bonus = this.st.waveBonus ? 20 + this.wave * 5 : 0;
      this.scrap += bonus;
      this.pickups.forEach((pk) => (pk.homing = true));
      if (this.wave >= WAVES.length) {
        this.nextWaveAt = Infinity;
        this.time.delayedCall(1200, () => this.endScreen(true));
      } else {
        if (bonus) this.floatText(p.x, p.y - 30, `+${bonus} wave bonus`);
        this.offerUpgrades();
      }
    }
  }

  // ---------- player ----------
  killPlayer() {
    const p = this.player;
    p.alive = false;
    this.sparks.explode(30, p.x, p.y);
    this.sfx('die', 300, 0.6, 'sawtooth', 0.06, 40);
    this.time.delayedCall(3000, () => {
      if (this.over) return;
      Object.assign(p, SPAWN_POS, { hp: this.st.maxHp, alive: true, inv: this.time.now + 1500 });
      this.sparks.explode(20, p.x, p.y);
    });
  }

  dash() {
    const p = this.player, now = this.time.now;
    if (this.over || !p.alive || !this.st.canDash || now < p.dashReady) return;
    const k = this.keys;
    let vx = (k.D.isDown || k.RIGHT.isDown) - (k.A.isDown || k.LEFT.isDown);
    let vy = (k.S.isDown || k.DOWN.isDown) - (k.W.isDown || k.UP.isDown);
    if (!vx && !vy) { const aim = this.world(this.input.activePointer); vx = aim.x - p.x; vy = aim.y - p.y; }
    const len = Math.hypot(vx, vy) || 1;
    Object.assign(p, { dx: vx / len, dy: vy / len, dashUntil: now + DASH.ms, dashReady: now + this.st.dashCd, dashHit: new Set(), inv: Math.max(p.inv, now + DASH.ms + 100) });
    this.sfx('dash', 500, 0.12, 'triangle', 0.05, 1400);
  }

  updatePlayer(now, dt) {
    const p = this.player, k = this.keys, ptr = this.input.activePointer;
    [this.pSprite, this.gun, this.nameTag, this.pShadow].forEach((o) => o.setVisible(p.alive));
    if (!p.alive) return;
    let vx = (k.D.isDown || k.RIGHT.isDown) - (k.A.isDown || k.LEFT.isDown);
    let vy = (k.S.isDown || k.DOWN.isDown) - (k.W.isDown || k.UP.isDown);
    const len = Math.hypot(vx, vy), dashing = now < p.dashUntil;
    let speed = this.st.speed;
    if (dashing) {
      [vx, vy, speed] = [p.dx, p.dy, DASH.speed];
      const ghost = this.add.image(p.x, p.y, 'player').setDepth(18).setTintFill(hex(UI.green)).setAlpha(0.5);
      this.tweens.add({ targets: ghost, alpha: 0, duration: 220, onComplete: () => ghost.destroy() });
      if (this.equip.has('boots')) for (const b of this.bugs) {
        if (b.dead || p.dashHit.has(b) || dist(p, b) > b.r + 12) continue;
        p.dashHit.add(b); this.zap(p.x, p.y, b.x, b.y, 0x3ee87a); this.hitBug(b, 30);
      }
    } else if (len) { vx /= len; vy /= len; }
    if (dashing || len) {
      const nx = Phaser.Math.Clamp(p.x + vx * speed * dt, 8, WW - 8);
      const ny = Phaser.Math.Clamp(p.y + vy * speed * dt, 10, WH - 12);
      if (!inEniac(nx, p.y, 6)) p.x = nx;
      if (!inEniac(p.x, ny, 6)) p.y = ny;
    }
    const bob = len ? Math.round(Math.abs(Math.sin(now / 90)) * -2) : 0;
    const aim = this.world(ptr), a = Math.atan2(aim.y - p.y, aim.x - p.x);
    this.pSprite.setPosition(p.x, p.y + bob).setAlpha(!dashing && now < p.inv && Math.floor(now / 80) % 2 ? 0.3 : 1);
    this.pShadow.setPosition(p.x, p.y + 15);
    this.gun.setPosition(p.x, p.y + 5 + bob).setRotation(a).setFlipY(Math.abs(a) > Math.PI / 2);
    this.nameTag.setPosition(p.x, p.y - 18);

    if (ptr.leftButtonDown() && !this.build && !this.choosing && !this.overUi(ptr) && ptr.y > TOP && now >= p.nextShot) {
      p.nextShot = now + GUNS[this.gunKey].cd * this.st.gunCd;
      const tip = { x: p.x + Math.cos(a) * 15, y: p.y + 5 + Math.sin(a) * 15 };
      if (Math.random() < this.st.fizzle) {
        this.sparks.explode(3, tip.x, tip.y);
        this.sfx('fizzle', 160, 0.1, 'square', 0.03, 60);
      } else this[`fire_${this.gunKey}`](p, a, tip, aim);
    }
  }

  // ---------- guns: all player damage goes through pHit ----------
  pHit(b, base) {
    let d = base * this.st.gunDmg;
    if (Math.random() < this.st.crit) { d *= 3; this.floatText(b.x, b.y - 12, 'CRIT', '#ff9a3c'); }
    if (this.equip.has('stun')) b.slowUntil = Math.max(b.slowUntil, this.time.now + 1000);
    this.hitBug(b, d);
  }

  // best bug inside a cone around angle a (closer and more centered wins)
  aimTarget(p, a, range, cone, exclude) {
    let best = null, bs = Infinity;
    for (const b of this.bugs) {
      if (b.dead || exclude?.has(b)) continue;
      const d = dist(p, b), da = Math.abs(Phaser.Math.Angle.Wrap(Math.atan2(b.y - p.y, b.x - p.x) - a));
      if (d > range || da > cone) continue;
      const score = d * (1 + da * 2);
      if (score < bs) { bs = score; best = b; }
    }
    return best;
  }

  miss(tip, a, len, color = 0x3ee87a) { this.zap(tip.x, tip.y, tip.x + Math.cos(a) * len, tip.y + Math.sin(a) * len, color, 1); }

  ring(x, y, r, color, ms = 300) {
    const g = this.add.graphics().setDepth(44);
    this.tweens.addCounter({
      from: 0, to: 1, duration: ms,
      onUpdate: (tw) => { const v = tw.getValue(); g.clear().lineStyle(2, color, 1 - v).strokeCircle(x, y, r * v); },
      onComplete: () => g.destroy(),
    });
  }

  fire_arc(p, a, tip) {
    const best = this.aimTarget(p, a, 200 * this.st.gunRange, 0.5);
    if (best) this.chain(tip.x, tip.y, best, 10, 2, 85, 0.7, 0xaef5c8, true);
    else this.miss(tip, a, 80 * this.st.gunRange);
    this.sfx('gun', 1800, 0.09, 'sawtooth', 0.03, 300);
  }

  fire_shotgun(p, a, tip) {
    const hit = new Set();
    for (let i = -2; i <= 2; i++) {
      const ang = a + i * 0.16, t = this.aimTarget(p, ang, 140 * this.st.gunRange, 0.13, hit);
      if (t) { hit.add(t); this.zap(tip.x, tip.y, t.x, t.y, 0x3ee87a, 1); this.pHit(t, 8); }
      else this.miss(tip, ang, 60 * this.st.gunRange);
    }
    this.sfx('shotgun', 300, 0.15, 'sawtooth', 0.05, 80);
  }

  fire_rail(p, a, tip) {
    const len = 360 * this.st.gunRange, cx = Math.cos(a), cy = Math.sin(a);
    for (const b of this.bugs) {
      const rx = b.x - tip.x, ry = b.y - tip.y, along = rx * cx + ry * cy;
      if (along > 0 && along < len && Math.abs(rx * cy - ry * cx) < b.r + 6) this.pHit(b, 30);
    }
    const g = this.add.graphics().setDepth(45);
    g.lineStyle(5, 0x3ee87a, 0.5).lineBetween(tip.x, tip.y, tip.x + cx * len, tip.y + cy * len);
    g.lineStyle(1, 0xffffff, 1).lineBetween(tip.x, tip.y, tip.x + cx * len, tip.y + cy * len);
    this.tweens.add({ targets: g, alpha: 0, duration: 220, onComplete: () => g.destroy() });
    this.sfx('rail', 120, 0.3, 'sawtooth', 0.06, 900);
  }

  fire_mortar(p, a, tip, aim) {
    const d = Math.min(dist(p, aim), 230 * this.st.gunRange);
    const to = { x: p.x + Math.cos(a) * d, y: p.y + Math.sin(a) * d };
    const ball = this.add.image(tip.x, tip.y, 'spark').setScale(3).setTint(0x3ee87a).setDepth(46);
    this.tweens.add({
      targets: ball, x: to.x, y: to.y, duration: 260, onComplete: () => {
        ball.destroy();
        for (const b of this.bugs) if (dist(b, to) < 42) this.pHit(b, 22);
        this.ring(to.x, to.y, 42, 0x3ee87a, 260);
        this.sparks.explode(14, to.x, to.y);
        this.sfx('boom', 140, 0.25, 'square', 0.06, 40);
      },
    });
    this.sfx('lob', 600, 0.1, 'triangle', 0.04, 200);
  }

  fire_minigun(p, a, tip) {
    const ang = a + Phaser.Math.FloatBetween(-0.06, 0.06), t = this.aimTarget(p, ang, 190 * this.st.gunRange, 0.3);
    if (t) { this.zap(tip.x, tip.y, t.x, t.y, 0x3ee87a, 1); this.pHit(t, 4); }
    else this.miss(tip, ang, 70 * this.st.gunRange);
    this.sfx('mini', 2400, 0.03, 'square', 0.015, 1500);
  }

  fire_nova(p) {
    const r = 95 * this.st.gunRange;
    for (const b of this.bugs) if (dist(p, b) < r) { this.zap(p.x, p.y, b.x, b.y, 0xaef5c8, 1); this.pHit(b, 13); }
    this.ring(p.x, p.y, r, 0x3ee87a);
    this.sfx('nova', 700, 0.2, 'sine', 0.05, 150);
  }

  fire_seeker(p, a, tip) {
    const t = this.nearestBug(p, 260 * this.st.gunRange);
    if (t) { this.zap(tip.x, tip.y, t.x, t.y, 0xaef5c8, 2); this.pHit(t, 14); }
    else this.miss(tip, a, 50);
    this.sfx('seek', 1200, 0.08, 'triangle', 0.03, 2400);
  }

  // ---------- gear ----------
  updateGear(now) {
    const p = this.player, eq = this.equip;
    if (eq.has('drone')) {
      this.drone ??= this.add.image(0, 0, 'drone').setDepth(23);
      this.drone.setPosition(p.x + Math.cos(now / 500) * 22, p.y - 8 + Math.sin(now / 500) * 12).setVisible(p.alive);
      if (p.alive && now >= (this.droneAt || 0)) {
        const t = this.nearestBug(this.drone, 140);
        if (t) { this.droneAt = now + 650; this.zap(this.drone.x, this.drone.y, t.x, t.y, 0x3ee87a, 1); this.pHit(t, 7); }
      }
    }
    if (eq.has('mines') && p.alive && now >= (this.mineAt || 0) && this.mines.length < 8) {
      this.mineAt = now + 3000;
      this.mines.push({ x: p.x, y: p.y + 10, img: this.add.image(p.x, p.y + 10, 'mine').setDepth(11) });
    }
    for (const m of this.mines) {
      m.img.setAlpha(Math.floor(now / 300) % 2 ? 1 : 0.6);
      if (!this.bugs.some((b) => !b.dead && dist(b, m) < b.r + 8)) continue;
      m.gone = true; m.img.destroy();
      for (const b of this.bugs) if (dist(b, m) < 40) this.pHit(b, 35);
      this.ring(m.x, m.y, 40, 0x3ee87a, 260);
      this.sparks.explode(12, m.x, m.y);
      this.sfx('mine', 160, 0.2, 'square', 0.05, 50);
    }
    this.mines = this.mines.filter((m) => !m.gone);
  }

  // ---------- roguelite upgrades ----------
  offerUpgrades() {
    this.choosing = true;
    this.nextWaveAt = Infinity;
    this.selectBuild(null);
    this.children.list.filter((c) => c.name === 'banner').forEach((c) => c.destroy());
    const picks = this.offerPicks = rollUpgrades(this, this.st.choices);
    const n = picks.length, cw = n > 3 ? 148 : 176, ch = 170, gap = 8, x0 = Math.round((W - n * cw - (n - 1) * gap) / 2), y = 104;
    const ui = this.offerUi = [];
    const add = (o, depth = 82) => { ui.push(o.setScrollFactor(0).setDepth(depth)); return o; };
    add(this.add.rectangle(0, 0, W, H, hex(UI.bg), 0.75).setOrigin(0), 80);
    add(txt(this, W / 2, 66, `WAVE ${this.wave} CLEARED`, 16, UI.green).setOrigin(0.5));
    add(txt(this, W / 2, 86, 'Pick an upgrade', 10, UI.muted).setOrigin(0.5));
    picks.forEach((u, i) => {
      const x = x0 + i * (cw + gap), [label, color] = KIND[u.kind];
      const idle = add(panel(this, x, y, cw, ch), 81);
      const hot = add(panel(this, x, y, cw, ch, UI.green, UI.greenDark), 81).setVisible(false);
      add(txt(this, x + 8, y + 8, label, 8, color));
      add(this.add.image(x + cw - 20, y + 18, `up_${u.id}`).setScale(2));
      add(txt(this, x + 8, y + 24, u.name, 12, UI.green).setMaxWidth(cw - 44));
      add(txt(this, x + 8, y + 50, u.desc, 10).setMaxWidth(cw - 16).setLineSpacing(3));
      add(txt(this, x + cw / 2, y + ch - 14, `[${i + 1}]`, 10, UI.green).setOrigin(0.5));
      add(this.add.zone(x, y, cw, ch).setOrigin(0).setInteractive({ useHandCursor: true }), 83)
        .on('pointerover', () => { idle.setVisible(false); hot.setVisible(true); })
        .on('pointerout', () => { idle.setVisible(true); hot.setVisible(false); })
        .on('pointerdown', () => this.pick(u));
    });
    this.sfx('offer', 500, 0.2, 'triangle', 0.05, 1000);
  }

  // Collected upgrades as icons, right-aligned under the HUD. Stats show their stack count,
  // only the gun in hand is shown, and hovering an icon explains it.
  drawTray() {
    this.trayUi.forEach((o) => o.destroy());
    this.trayUi = [];
    const ids = [...this.owned].filter((id) => UP_BY_ID[id].kind !== 'gun' || id === this.gunKey);
    ids.forEach((id, i) => {
      const u = UP_BY_ID[id], col = i % TRAY.perRow, row = Math.floor(i / TRAY.perRow);
      const x = TRAY.right - 7 - col * TRAY.step, y = TRAY.y + 7 + row * TRAY.step;
      const icon = this.add.image(x, y, `up_${id}`).setScrollFactor(0).setDepth(62).setInteractive();
      icon.on('pointerover', () => this.showTip(u, x, y + 10)).on('pointerout', () => this.hideTip());
      this.trayUi.push(icon);
      if (this.counts[id] > 1) this.trayUi.push(txt(this, x + 8, y + 8, `${this.counts[id]}`, 8, UI.green).setOrigin(1).setScrollFactor(0).setDepth(63));
    });
    const rows = Math.ceil(ids.length / TRAY.perRow), cols = Math.min(ids.length, TRAY.perRow);
    this.trayRect = { x: TRAY.right - cols * TRAY.step, y: TRAY.y, w: cols * TRAY.step, h: rows * TRAY.step };
  }

  showTip(u, x, y) {
    this.hideTip();
    const w = 150, [label, color] = KIND[u.kind], left = Math.min(x - 7, W - 4 - w);
    const desc = txt(this, left + 6, y + 30, u.desc, 10).setMaxWidth(w - 12).setLineSpacing(3);
    const h = 36 + desc.height + 6;
    this.tipUi = [
      panel(this, left, y + 4, w, h, color),
      txt(this, left + 6, y + 9, label, 8, color),
      txt(this, left + 6, y + 19, u.name + (this.counts[u.id] > 1 ? ` x${this.counts[u.id]}` : ''), 10, UI.green),
      desc,
    ];
    this.tipUi.forEach((o, i) => o.setScrollFactor(0).setDepth(i ? 71 : 70));
  }

  hideTip() { this.tipUi?.forEach((o) => o.destroy()); this.tipUi = null; }

  pick(u) {
    if (!this.choosing || !u) return;
    this.choosing = false;
    this.offerUi.forEach((o) => o.destroy());
    takeUpgrade(this, u);
    this.drawTray();
    this.player.nextShot = this.time.now + 300; // the picking click should not fire
    this.banner(u.name, KIND[u.kind][1]);
    this.nextWaveAt = this.time.now + 15000;
    this.sfx('pick', 700, 0.2, 'triangle', 0.06, 1800);
  }

  updatePickups(now, dt) {
    const p = this.player;
    for (const pk of this.pickups) {
      const d = dist(p, pk);
      if (p.alive && (pk.homing || d < this.st.magnet)) {
        const sp = (pk.homing ? 420 : 240) * dt;
        pk.x += ((p.x - pk.x) / (d || 1)) * Math.min(sp, d);
        pk.y += ((p.y - pk.y) / (d || 1)) * Math.min(sp, d);
      }
      const age = now - pk.born;
      if (p.alive && dist(p, pk) < 12) {
        this.scrap += pk.v;
        this.floatText(pk.x, pk.y - 8, `+${pk.v}`);
        this.sfx('coin', 900, 0.06, 'triangle', 0.04, 1600);
        pk.gone = true;
      } else if (age > 20000 && !pk.homing) pk.gone = true;
      if (pk.gone) { pk.img.destroy(); continue; }
      pk.img.setPosition(pk.x, pk.y + Math.round(Math.sin(now / 150 + pk.born) * 2));
      pk.img.setAlpha(age > 15000 && !pk.homing && Math.floor(now / 120) % 2 ? 0.3 : 1);
    }
    this.pickups = this.pickups.filter((pk) => !pk.gone);
  }

  // ---------- HUD ----------
  updateHud(now) {
    const p = this.player, g = this.hudG;
    this.waveText.setText(`WAVE ${this.wave}/${WAVES.length}`);
    this.scrapText.setText(`${this.scrap}`);
    const bar = (x, w, frac, color) => {
      g.fillStyle(hex(UI.border)).fillRect(x - 1, 3, w + 2, 10);
      g.fillStyle(0x05070d).fillRect(x, 4, w, 8);
      g.fillStyle(color).fillRect(x, 4, Math.round(w * Phaser.Math.Clamp(frac, 0, 1)), 8);
    };
    g.clear();
    bar(140, 100, this.eniacHp / this.st.eniacMax, this.eniacHp > this.st.eniacMax * 0.35 ? hex(UI.green) : hex(UI.red));
    bar(270, 90, p.alive ? p.hp / this.st.maxHp : 0, hex(UI.sky));
    if (this.over) this.statusText.setText('');
    else if (!p.alive) this.statusText.setText('Rebooting...');
    else if (this.choosing) this.statusText.setText('Pick an upgrade');
    else if (this.waveActive) this.statusText.setText(`Bugs: ${this.bugs.length + this.queue.length}`);
    else this.statusText.setText(`Next wave ${Math.max(0, Math.ceil((this.nextWaveAt - now) / 1000))}s [N]`);
    for (const k of TOWER_KEYS) this.costTexts[k].setText(`${this.cost(k)}`).setTint(hex(this.scrap >= this.cost(k) ? UI.green : UI.red));
    this.gunText.setText(`GUN: ${GUNS[this.gunKey].name}`);

    this.waveBtn.forEach((o) => o.setAlpha(this.waveActive || this.over || this.choosing ? 0.35 : 1));

    // bug HP bars
    this.barG.clear();
    if (p.alive && now < p.dashReady) { // dash cooldown under the player
      const f = 1 - (p.dashReady - now) / this.st.dashCd;
      this.barG.fillStyle(0x05070d).fillRect(p.x - 9, p.y + 19, 18, 4);
      this.barG.fillStyle(hex(UI.green)).fillRect(p.x - 8, p.y + 20, Math.round(16 * f), 2);
    }
    for (const b of this.bugs) {
      if (b.hp >= b.maxHp) continue;
      const w = b.type === 'boss' ? 40 : 14, y = b.y - (b.type === 'boss' ? 34 : 13);
      this.barG.fillStyle(0x05070d).fillRect(b.x - w / 2 - 1, y - 1, w + 2, 4);
      this.barG.fillStyle(b.hp / b.maxHp > 0.5 ? 0x44ff77 : 0xffd23f).fillRect(b.x - w / 2, y, Math.ceil(w * (b.hp / b.maxHp)), 2);
    }

    // build ghost
    const ptr = this.input.activePointer;
    this.ghostG.clear();
    const showGhost = this.build && !this.over && ptr.y > TOP && !this.overUi(ptr);
    this.ghost.setVisible(!!showGhost);
    if (showGhost) {
      const { tx, ty } = this.tileAt(ptr), c = center(tx, ty);
      const ok = this.canPlace(tx, ty) && this.scrap >= this.cost(this.build), range = TOWERS[this.build].range * this.st.towerRange;
      this.ghost.setPosition(c.x, c.y).setTint(ok ? 0xffffff : hex(UI.red));
      this.ghostG.lineStyle(1, hex(ok ? UI.green : UI.red), 0.8).strokeCircle(c.x, c.y, range);
      this.ghostG.fillStyle(hex(ok ? UI.green : UI.red), 0.08).fillCircle(c.x, c.y, range);
    }
  }

  endScreen(won) {
    if (this.over) return;
    this.selectBuild(null);
    this.over = true;
    this.children.list.filter((c) => c.name === 'banner').forEach((c) => c.destroy());
    this.add.rectangle(0, 0, W, H, hex(UI.bg), 0.85).setOrigin(0).setDepth(100).setScrollFactor(0);
    txt(this, W / 2, 120, won ? 'ENIAC IS SAFE!' : 'ENIAC CRASHED', 32, won ? UI.green : UI.red).setOrigin(0.5).setDepth(101).setScrollFactor(0);
    txt(this, W / 2, 165, won
      ? `${this.look.name} debugged all ${WAVES.length} waves.`
      : `The bugs got into the vacuum tubes on wave ${this.wave}.`, 12).setOrigin(0.5).setDepth(101).setScrollFactor(0);
    txt(this, W / 2, 190, `Bugs squashed: ${this.kills}   Towers built: ${this.towers.length}`, 12, UI.muted).setOrigin(0.5).setDepth(101).setScrollFactor(0);
    txt(this, W / 2, 240, '[R] or click: play again      [C] customize', 12, UI.green).setOrigin(0.5).setDepth(101).setScrollFactor(0);
    this.sfx(won ? 'win' : 'lose', won ? 500 : 200, 0.8, 'triangle', 0.08, won ? 1500 : 50);
    this.input.keyboard.once('keydown-R', () => this.scene.restart());
    this.input.keyboard.once('keydown-C', () => this.scene.start('customize'));
    this.time.delayedCall(600, () => this.input.once('pointerdown', () => this.scene.restart()));
  }

  update(_, delta) {
    const now = this.time.now, dt = Math.min(delta, 50) / 1000;
    this.updateHud(now);
    if (this.over) return;
    if (!this.waveActive && now >= this.nextWaveAt) this.startWave();
    this.updatePlayer(now, dt);
    this.updateTowers(now);
    this.updateBugs(now, dt);
    this.updatePickups(now, dt);
    this.updateGear(now, dt);
    const p = this.player;
    if (p.alive) p.hp = Math.min(this.st.maxHp, p.hp + this.st.regen * dt);
    this.eniacHp = Math.min(this.st.eniacMax, this.eniacHp + this.st.eniacRegen * dt);
  }
}
