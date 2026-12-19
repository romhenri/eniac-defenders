import Phaser from 'phaser';
import { txt, ENIAC_LIGHTS, makeTextures, makePlayerTexture, loadLook } from './art.js';

const T = 32, COLS = 20, ROWS = 12, TOP = 16, W = 640, H = 400;
const PATHS = [
  [[-1, 1], [4, 1], [4, 8], [9, 8], [9, 2], [13, 2], [13, 5], [16, 5]],
  [[-1, 10], [11, 10], [11, 5], [16, 5]],
];
const ENIAC = { x: 16, y: 4, w: 4, h: 3 };
const MENU = { x: 448, y: H - 32, w: 192, h: 32 };
const SPAWN_POS = { x: 470, y: 260 };

const BUGS = {
  ant: { hp: 22, speed: 62, armor: 0, dmg: 3, scrap: 2, r: 7, wobble: 0.15 },
  moth: { hp: 16, speed: 105, armor: 0, dmg: 4, scrap: 3, r: 9, wobble: 0 },
  roach: { hp: 55, speed: 72, armor: 1, dmg: 6, scrap: 5, r: 9, wobble: 0.1 },
  beetle: { hp: 140, speed: 36, armor: 4, dmg: 10, scrap: 9, r: 11, wobble: 0 },
  boss: { hp: 2600, speed: 20, armor: 6, dmg: 60, scrap: 120, r: 22, wobble: 0, scale: 2 },
};
const TOWERS = {
  tesla: { name: 'Tesla', cost: 50, range: 110, cd: 1100 },
  zapper: { name: 'Zapper', cost: 35, range: 95, cd: 260 },
  emp: { name: 'EMP', cost: 60, range: 80, cd: 1900 },
};
const TOWER_KEYS = Object.keys(TOWERS);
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

const center = (tx, ty) => ({ x: tx * T + 16, y: TOP + ty * T + 16 });
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const inEniac = (x, y, pad = 0) =>
  x > ENIAC.x * T - pad && x < (ENIAC.x + ENIAC.w) * T + pad &&
  y > TOP + ENIAC.y * T - pad && y < TOP + (ENIAC.y + ENIAC.h) * T + pad;

export class GameScene extends Phaser.Scene {
  constructor() { super('game'); }

  create() {
    makeTextures(this);
    this.look = loadLook();
    makePlayerTexture(this, this.look);
    Object.assign(this, {
      scrap: 80, eniacHp: 100, wave: 0, over: false, kills: 0, build: null,
      bugs: [], towers: [], pickups: [], queue: [], waveActive: false,
      nextWaveAt: this.time.now + 12000, lastSfx: {},
    });

    this.buildMap();
    this.buildEniac();
    this.buildPlayer();
    this.buildHud();
    this.sparks = this.add.particles(0, 0, 'spark', {
      speed: { min: 30, max: 130 }, lifespan: 320, alpha: { start: 1, end: 0 },
      tint: [0xffffff, 0x5ad1ff, 0xffd23f], emitting: false,
    }).setDepth(50);
    this.barG = this.add.graphics().setDepth(40);

    this.keys = this.input.keyboard.addKeys('W,A,S,D,UP,DOWN,LEFT,RIGHT,ONE,TWO,THREE,ESC,SPACE,X');
    TOWER_KEYS.forEach((k, i) => this.keys[['ONE', 'TWO', 'THREE'][i]].on('down', () => this.selectBuild(k)));
    this.keys.ESC.on('down', () => this.selectBuild(null));
    this.keys.SPACE.on('down', () => { if (!this.waveActive && !this.over) this.startWave(); });
    this.keys.X.on('down', () => this.sellAt(this.input.activePointer));
    this.input.mouse.disableContextMenu();
    this.input.on('pointerdown', (p, over) => {
      if (this.over || over.length) return;
      if (p.rightButtonDown()) this.selectBuild(null);
      else if (this.build) this.tryPlace(p);
    });
    this.banner('Defend ENIAC!  Press SPACE to start wave 1');
  }

  // ---------- setup ----------
  buildMap() {
    this.pathSet = new Set();
    for (const path of PATHS) for (let i = 0; i < path.length - 1; i++) {
      let [x, y] = path[i];
      const [x2, y2] = path[i + 1];
      for (;;) {
        if (x >= 0) this.pathSet.add(`${x},${y}`);
        if (x === x2 && y === y2) break;
        x += Math.sign(x2 - x); y += Math.sign(y2 - y);
      }
    }
    const isPath = (x, y) => this.pathSet.has(`${x},${y}`);
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
      const h = ((x * 73856093) ^ (y * 19349663)) >>> 0;
      const v = h % 100 < 64 ? 0 : 1 + (h % 3);
      this.add.image(x * T, TOP + y * T, isPath(x, y) ? 'bus' : `floor${v}`).setOrigin(0);
    }
    // glowing wire edges along the bug path
    const g = this.add.graphics();
    for (const key of this.pathSet) {
      const [x, y] = key.split(',').map(Number);
      const px = x * T, py = TOP + y * T;
      const edge = (cond, rects) => cond && rects.forEach(([c, rx, ry, rw, rh]) => g.fillStyle(c).fillRect(rx, ry, rw, rh));
      edge(!isPath(x, y - 1), [[0x5ad1ff, px, py, T, 1], [0x1e6fb8, px, py + 1, T, 1]]);
      edge(!isPath(x, y + 1), [[0x5ad1ff, px, py + T - 1, T, 1], [0x1e6fb8, px, py + T - 2, T, 1]]);
      edge(x > 0 && !isPath(x - 1, y), [[0x5ad1ff, px, py, 1, T], [0x1e6fb8, px + 1, py, 1, T]]);
      edge(x < COLS - 1 && !isPath(x + 1, y), [[0x5ad1ff, px + T - 1, py, 1, T], [0x1e6fb8, px + T - 2, py, 1, T]]);
    }
  }

  buildEniac() {
    const ex = ENIAC.x * T, ey = TOP + ENIAC.y * T;
    this.eniac = this.add.image(ex, ey, 'eniac').setOrigin(0).setDepth(5);
    const lights = this.add.graphics().setDepth(6);
    this.time.addEvent({
      delay: 140, loop: true, callback: () => {
        lights.clear();
        const colors = this.eniacHp < 35 ? [0xff3030, 0xff3030, 0xffd23f] : [0xff4444, 0xffd23f, 0x44ff77, 0x5ad1ff];
        for (const [lx, ly] of ENIAC_LIGHTS) {
          if (Math.random() < 0.45) lights.fillStyle(Phaser.Utils.Array.GetRandom(colors)).fillRect(ex + lx, ey + ly, 2, 2);
        }
      },
    });
  }

  buildPlayer() {
    this.player = { ...SPAWN_POS, hp: 100, alive: true, inv: 0, nextShot: 0 };
    this.pShadow = this.add.ellipse(0, 0, 16, 5, 0x000000, 0.35).setDepth(19);
    this.pSprite = this.add.image(0, 0, 'player').setDepth(20);
    this.gun = this.add.image(0, 0, 'gun').setDepth(21);
    this.nameTag = txt(this, 0, 0, this.look.name, 8, '#ffd23f').setOrigin(0.5).setDepth(22);
  }

  buildHud() {
    this.add.rectangle(0, 0, W, TOP, 0x0b0f1a).setOrigin(0).setDepth(60);
    this.hudG = this.add.graphics().setDepth(61);
    this.waveText = txt(this, 4, 2, '', 10, '#ffd23f').setDepth(62);
    txt(this, 100, 2, 'ENIAC', 10, '#e8f4ff').setDepth(62);
    txt(this, 252, 2, 'HP', 10, '#e8f4ff').setDepth(62);
    this.add.image(376, 8, 'scrap').setDepth(62);
    this.scrapText = txt(this, 388, 2, '', 10, '#ffd23f').setDepth(62);
    this.statusText = txt(this, W - 4, 2, '', 10, '#5ad1ff').setOrigin(1, 0).setDepth(62);

    // build menu
    this.add.rectangle(MENU.x, MENU.y, MENU.w, MENU.h, 0x0b0f1a, 0.88).setOrigin(0).setStrokeStyle(1, 0x1e6fb8).setDepth(60);
    this.menuSel = this.add.rectangle(0, MENU.y + 1, 62, 30).setOrigin(0).setStrokeStyle(1, 0xffd23f).setDepth(61).setVisible(false);
    this.costTexts = {};
    TOWER_KEYS.forEach((k, i) => {
      const x = MENU.x + 2 + i * 63;
      this.add.image(x + 15, MENU.y + 16, k).setDepth(62);
      txt(this, x + 30, MENU.y + 3, `${i + 1} ${TOWERS[k].name}`, 8).setDepth(62);
      this.costTexts[k] = txt(this, x + 30, MENU.y + 16, `${TOWERS[k].cost}`, 9, '#ffd23f').setDepth(62);
      this.add.zone(x, MENU.y, 62, 32).setOrigin(0).setInteractive({ useHandCursor: true }).setDepth(63)
        .on('pointerdown', () => this.selectBuild(this.build === k ? null : k));
    });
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

  banner(msg, color = '#ffd23f') {
    const t = txt(this, W / 2, 150, msg, 16, color, 4).setOrigin(0.5).setDepth(90).setName('banner');
    this.tweens.add({ targets: t, alpha: 0, y: 130, delay: 1800, duration: 500, onComplete: () => t.destroy() });
  }

  floatText(x, y, msg, color = '#ffd23f') {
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

  chain(x, y, first, dmg, jumps, range, falloff, color) {
    const hit = new Set();
    let cur = first;
    for (let i = 0; i <= jumps && cur; i++) {
      this.zap(x, y, cur.x, cur.y, color);
      this.sparks.explode(4, cur.x, cur.y);
      hit.add(cur);
      this.hitBug(cur, dmg);
      ({ x, y } = cur);
      dmg *= falloff;
      cur = this.nearestBug(cur, range, hit);
    }
  }

  // ---------- towers ----------
  selectBuild(k) {
    if (this.over) return;
    this.build = k;
    this.menuSel.setVisible(!!k);
    if (k) {
      this.menuSel.x = MENU.x + 2 + TOWER_KEYS.indexOf(k) * 63;
      this.ghost.setTexture(k);
    }
  }

  tileAt(p) { return { tx: Math.floor(p.x / T), ty: Math.floor((p.y - TOP) / T) }; }

  canPlace(tx, ty) {
    if (tx < 0 || ty < 0 || tx >= COLS || ty >= ROWS) return false;
    if (this.pathSet.has(`${tx},${ty}`)) return false;
    if (tx >= ENIAC.x && tx < ENIAC.x + ENIAC.w && ty >= ENIAC.y && ty < ENIAC.y + ENIAC.h) return false;
    if (ty === ROWS - 1 && (tx + 1) * T > MENU.x) return false;
    return !this.towers.some((t) => t.tx === tx && t.ty === ty);
  }

  tryPlace(p) {
    const { tx, ty } = this.tileAt(p);
    const def = TOWERS[this.build];
    if (!this.canPlace(tx, ty)) { this.sfx('err', 120, 0.1, 'square', 0.03, 90); return; }
    if (this.scrap < def.cost) {
      this.floatText(p.x, p.y - 10, 'Need more scrap!', '#ff6060');
      this.sfx('err', 120, 0.1, 'square', 0.03, 90);
      return;
    }
    this.scrap -= def.cost;
    const c = center(tx, ty);
    const img = this.add.image(c.x, c.y, this.build).setDepth(10);
    this.tweens.add({ targets: img, scaleY: { from: 0.5, to: 1 }, duration: 150, ease: 'Back.out' });
    this.towers.push({ type: this.build, tx, ty, ...c, img, next: 0 });
    this.sparks.explode(12, c.x, c.y);
    this.sfx('build', 300, 0.15, 'triangle', 0.06, 900);
  }

  sellAt(p) {
    if (this.over) return;
    const { tx, ty } = this.tileAt(p);
    const i = this.towers.findIndex((t) => t.tx === tx && t.ty === ty);
    if (i < 0) return;
    const [t] = this.towers.splice(i, 1);
    const refund = Math.floor(TOWERS[t.type].cost / 2);
    this.scrap += refund;
    this.floatText(t.x, t.y - 12, `+${refund}`);
    this.sparks.explode(10, t.x, t.y);
    t.img.destroy();
  }

  progress(b) { return b.wp * 10000 - dist(b, b.path[b.wp] || b); }

  updateTowers(now) {
    for (const t of this.towers) {
      if (now < t.next) continue;
      const def = TOWERS[t.type];
      const targets = this.bugs.filter((b) => !b.dead && dist(t, b) <= def.range);
      if (!targets.length) continue;
      t.next = now + def.cd;
      const first = targets.reduce((a, b) => (this.progress(b) > this.progress(a) ? b : a));
      if (t.type === 'tesla') {
        this.chain(t.x, t.y - 13, first, 16, 3, 80, 0.75, 0x5ad1ff);
        this.sfx('tesla', 1400, 0.18, 'sawtooth', 0.035, 200);
      } else if (t.type === 'zapper') {
        this.zap(t.x, t.y - 14, first.x, first.y, 0xffd23f, 1);
        this.hitBug(first, 6);
        this.sfx('zapper', 2200, 0.05, 'square', 0.015, 1200);
      } else {
        for (const b of targets) { this.hitBug(b, 4); b.slowUntil = now + 1700; }
        const g = this.add.graphics().setDepth(44);
        this.tweens.addCounter({
          from: 0, to: 1, duration: 380,
          onUpdate: (tw) => { const v = tw.getValue(); g.clear().lineStyle(2, 0x9b59ff, 1 - v).strokeCircle(t.x, t.y, def.range * v); },
          onComplete: () => g.destroy(),
        });
        this.sfx('emp', 180, 0.3, 'sine', 0.08, 60);
      }
    }
  }

  // ---------- bugs and waves ----------
  startWave() {
    this.wave++;
    this.waveActive = true;
    let t = this.time.now + 400;
    for (const [type, count, gap] of WAVES[this.wave - 1]) {
      for (let i = 0; i < count; i++) { this.queue.push({ type, at: t }); t += gap; }
      t += 1200;
    }
    if (WAVES[this.wave - 1].some(([type]) => type === 'boss')) {
      this.banner('BOSS INCOMING: THE MOTHERBUG', '#ff6060');
      this.cameras.main.shake(500, 0.006);
      this.sfx('boss', 90, 0.8, 'sawtooth', 0.08, 40);
    } else {
      this.banner(`WAVE ${this.wave}`);
    }
  }

  spawn(type) {
    const d = BUGS[type];
    const path = PATHS[Phaser.Math.Between(0, PATHS.length - 1)].map(([x, y]) => center(x, y));
    const hp = d.hp * (1 + 0.15 * (this.wave - 1));
    const b = {
      type, ...d, hp, maxHp: hp, path, wp: 1, off: type === 'boss' ? 0 : Phaser.Math.Between(-6, 6),
      slowUntil: 0, flashUntil: 0, dead: false, x: path[0].x, y: path[0].y,
    };
    b.img = this.add.image(b.x, b.y, type).setDepth(type === 'boss' ? 16 : 15).setScale(d.scale || 1);
    if (type === 'moth') this.tweens.add({ targets: b.img, scaleX: 0.6, yoyo: true, repeat: -1, duration: 110 });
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
      this.pickups.push({ x, y, v: Math.ceil(b.scrap / drops), born: this.time.now, homing: false, img: this.add.image(x, y, 'scrap').setDepth(12) });
    }
    b.img.destroy();
  }

  hitEniac(b) {
    b.dead = true;
    b.img.destroy();
    this.eniacHp = Math.max(0, this.eniacHp - b.dmg);
    this.cameras.main.shake(150, 0.004);
    this.eniac.setTint(0xff6060);
    this.time.delayedCall(120, () => this.eniac.clearTint());
    this.sfx('eniac', 110, 0.25, 'sawtooth', 0.06, 50);
    if (this.eniacHp <= 0) this.endScreen(false);
  }

  updateBugs(now, dt) {
    while (this.queue.length && this.queue[0].at <= now) this.spawn(this.queue.shift().type);
    const p = this.player;
    for (const b of this.bugs) {
      const tgt = b.path[b.wp];
      const tx = tgt.x + b.off, ty = tgt.y + b.off;
      const dx = tx - b.x, dy = ty - b.y, d = Math.hypot(dx, dy);
      const step = b.speed * (now < b.slowUntil ? 0.45 : 1) * dt;
      if (d <= step) {
        b.x = tx; b.y = ty;
        if (++b.wp >= b.path.length) { this.hitEniac(b); if (this.over) return; continue; }
      } else {
        b.x += (dx / d) * step; b.y += (dy / d) * step;
        b.img.rotation = Math.atan2(dy, dx) + Math.PI / 2 + Math.sin(now / 60 + b.off) * b.wobble;
      }
      b.img.setPosition(b.x, b.y);
      if (now < b.flashUntil) b.img.setTintFill(0xffffff);
      else if (now < b.slowUntil) b.img.setTint(0xb48cff);
      else b.img.clearTint();
      // contact damage to the player
      if (p.alive && now > p.inv && dist(p, b) < b.r + 8) {
        p.hp -= Math.min(b.dmg, 25);
        p.inv = now + 700;
        this.sfx('hurt', 200, 0.15, 'square', 0.05, 80);
        if (p.hp <= 0) this.killPlayer();
      }
    }
    this.bugs = this.bugs.filter((b) => !b.dead);

    if (this.waveActive && !this.queue.length && !this.bugs.length) {
      this.waveActive = false;
      const bonus = 20 + this.wave * 5;
      this.scrap += bonus;
      this.pickups.forEach((pk) => (pk.homing = true));
      if (this.wave >= WAVES.length) {
        this.nextWaveAt = Infinity;
        this.time.delayedCall(1200, () => this.endScreen(true));
      } else {
        this.banner(`Wave ${this.wave} cleared! +${bonus} scrap`, '#5ad1ff');
        this.nextWaveAt = now + 15000;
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
      Object.assign(p, SPAWN_POS, { hp: 100, alive: true, inv: this.time.now + 1500 });
      this.sparks.explode(20, p.x, p.y);
    });
  }

  updatePlayer(now, dt) {
    const p = this.player, k = this.keys, ptr = this.input.activePointer;
    [this.pSprite, this.gun, this.nameTag, this.pShadow].forEach((o) => o.setVisible(p.alive));
    if (!p.alive) return;
    let vx = (k.D.isDown || k.RIGHT.isDown) - (k.A.isDown || k.LEFT.isDown);
    let vy = (k.S.isDown || k.DOWN.isDown) - (k.W.isDown || k.UP.isDown);
    const len = Math.hypot(vx, vy);
    if (len) {
      vx /= len; vy /= len;
      const nx = Phaser.Math.Clamp(p.x + vx * 130 * dt, 8, W - 8);
      const ny = Phaser.Math.Clamp(p.y + vy * 130 * dt, TOP + 10, H - 12);
      if (!inEniac(nx, p.y, 6)) p.x = nx;
      if (!inEniac(p.x, ny, 6)) p.y = ny;
    }
    const bob = len ? Math.round(Math.abs(Math.sin(now / 90)) * -2) : 0;
    const a = Math.atan2(ptr.worldY - p.y, ptr.worldX - p.x);
    this.pSprite.setPosition(p.x, p.y + bob).setAlpha(now < p.inv && Math.floor(now / 80) % 2 ? 0.3 : 1);
    this.pShadow.setPosition(p.x, p.y + 15);
    this.gun.setPosition(p.x, p.y + 5 + bob).setRotation(a).setFlipY(Math.abs(a) > Math.PI / 2);
    this.nameTag.setPosition(p.x, p.y - 18);

    const inMenu = ptr.x >= MENU.x && ptr.y >= MENU.y;
    if (ptr.leftButtonDown() && !this.build && !inMenu && ptr.y > TOP && now >= p.nextShot) {
      p.nextShot = now + 280;
      const tip = { x: p.x + Math.cos(a) * 15, y: p.y + 5 + Math.sin(a) * 15 };
      let best = null, bs = Infinity;
      for (const b of this.bugs) {
        const d = dist(p, b);
        const da = Math.abs(Phaser.Math.Angle.Wrap(Math.atan2(b.y - p.y, b.x - p.x) - a));
        if (d > 200 || da > 0.5) continue;
        const score = d * (1 + da * 2);
        if (score < bs) { bs = score; best = b; }
      }
      if (best) this.chain(tip.x, tip.y, best, 10, 2, 85, 0.7, 0xaee8ff);
      else this.zap(tip.x, tip.y, tip.x + Math.cos(a) * 80, tip.y + Math.sin(a) * 80, 0x5ad1ff, 1);
      this.sfx('gun', 1800, 0.09, 'sawtooth', 0.03, 300);
    }
  }

  updatePickups(now, dt) {
    const p = this.player;
    for (const pk of this.pickups) {
      const d = dist(p, pk);
      if (p.alive && (pk.homing || d < 70)) {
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
      g.fillStyle(0x05070d).fillRect(x - 1, 3, w + 2, 10);
      g.fillStyle(0x3a1a1a).fillRect(x, 4, w, 8);
      g.fillStyle(color).fillRect(x, 4, Math.round(w * Phaser.Math.Clamp(frac, 0, 1)), 8);
    };
    g.clear();
    bar(140, 100, this.eniacHp / 100, this.eniacHp > 35 ? 0x44ff77 : 0xff4444);
    bar(270, 90, p.alive ? p.hp / 100 : 0, 0x5ad1ff);
    if (this.over) this.statusText.setText('');
    else if (!p.alive) this.statusText.setText('Rebooting...');
    else if (this.waveActive) this.statusText.setText(`Bugs: ${this.bugs.length + this.queue.length}`);
    else this.statusText.setText(`Next wave ${Math.max(0, Math.ceil((this.nextWaveAt - now) / 1000))}s [SPACE]`);
    for (const k of TOWER_KEYS) this.costTexts[k].setColor(this.scrap >= TOWERS[k].cost ? '#ffd23f' : '#ff6060');

    // bug HP bars
    this.barG.clear();
    for (const b of this.bugs) {
      if (b.hp >= b.maxHp) continue;
      const w = b.type === 'boss' ? 40 : 14, y = b.y - (b.type === 'boss' ? 34 : 13);
      this.barG.fillStyle(0x05070d).fillRect(b.x - w / 2 - 1, y - 1, w + 2, 4);
      this.barG.fillStyle(b.hp / b.maxHp > 0.5 ? 0x44ff77 : 0xffd23f).fillRect(b.x - w / 2, y, Math.ceil(w * (b.hp / b.maxHp)), 2);
    }

    // build ghost
    const ptr = this.input.activePointer;
    this.ghostG.clear();
    const showGhost = this.build && !this.over && ptr.y > TOP && !(ptr.x >= MENU.x && ptr.y >= MENU.y);
    this.ghost.setVisible(!!showGhost);
    if (showGhost) {
      const { tx, ty } = this.tileAt(ptr), c = center(tx, ty);
      const ok = this.canPlace(tx, ty) && this.scrap >= TOWERS[this.build].cost;
      this.ghost.setPosition(c.x, c.y).setTint(ok ? 0xffffff : 0xff6060);
      this.ghostG.lineStyle(1, ok ? 0x5ad1ff : 0xff6060, 0.8).strokeCircle(c.x, c.y, TOWERS[this.build].range);
      this.ghostG.fillStyle(ok ? 0x5ad1ff : 0xff6060, 0.08).fillCircle(c.x, c.y, TOWERS[this.build].range);
    }
  }

  endScreen(won) {
    if (this.over) return;
    this.selectBuild(null);
    this.over = true;
    this.children.list.filter((c) => c.name === 'banner').forEach((c) => c.destroy());
    this.add.rectangle(0, 0, W, H, 0x05070d, 0.78).setOrigin(0).setDepth(100);
    txt(this, W / 2, 120, won ? 'ENIAC IS SAFE!' : 'ENIAC CRASHED', 32, won ? '#ffd23f' : '#ff6060', 5).setOrigin(0.5).setDepth(101);
    txt(this, W / 2, 165, won
      ? `${this.look.name} debugged all ${WAVES.length} waves.`
      : `The bugs got into the vacuum tubes on wave ${this.wave}.`, 12).setOrigin(0.5).setDepth(101);
    txt(this, W / 2, 190, `Bugs squashed: ${this.kills}   Towers built: ${this.towers.length}`, 12, '#5ad1ff').setOrigin(0.5).setDepth(101);
    txt(this, W / 2, 240, '[R] or click: play again      [C] customize', 12, '#e8f4ff').setOrigin(0.5).setDepth(101);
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
  }
}
