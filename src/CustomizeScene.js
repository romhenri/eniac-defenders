import Phaser from 'phaser';
import { makeTextures, makePlayerTexture, loadLook, saveLook, LOOK_OPTIONS, txt, panel, UI, hex } from './art.js';

const TEXT_KEYS = ['hair', 'clothes']; // shown as names; the rest are color swatches
const ROWS = [
  ['Skin', 'skin'],
  ['Hair / Hat', 'hair'],
  ['Clothes', 'clothes'],
  ['Hair color', 'hairColor'],
  ['Outfit', 'outfit'],
];

export class CustomizeScene extends Phaser.Scene {
  constructor() { super('customize'); }

  create() {
    makeTextures(this);
    this.input.keyboard.clearCaptures(); // the game scene captures WASD/SPACE/N; free them for typing
    this.look = loadLook();
    makePlayerTexture(this, this.look);

    for (let y = 0; y < 13; y++) for (let x = 0; x < 20; x++) {
      this.add.image(x * 32, y * 32, `floor${(x * 7 + y * 3) % 4}`).setOrigin(0).setAlpha(0.45);
    }
    txt(this, 320, 12, 'ENIAC DEFENDERS', 30, UI.green).setOrigin(0.5, 0).setDropShadow(0, 1, hex(UI.greenDark), 1);
    txt(this, 320, 54, 'Protect the first computer from the first bugs', 10, UI.muted).setOrigin(0.5, 0);

    // Preview
    panel(this, 60, 110, 180, 190);
    this.add.ellipse(150, 262, 90, 16, 0x000000, 0.4);
    this.preview = this.add.image(150, 200, 'player').setScale(4);
    this.previewGun = this.add.image(150, 216, 'gun').setScale(4);
    this.nameLabel = txt(this, 150, 124, '', 14, UI.green).setOrigin(0.5);
    this.tweens.add({ targets: [this.preview, this.previewGun], y: '-=4', yoyo: true, repeat: -1, duration: 600, ease: 'Sine.inOut' });

    // Name field: typed straight into the canvas so it stays pixel art
    panel(this, 285, 110, 330, 190);
    txt(this, 300, 124, 'Name', 12).setOrigin(0, 0.5);
    panel(this, 430, 115, 140, 18, UI.green, UI.bg, 1);
    this.nameField = txt(this, 436, 120, '', 10, UI.green);
    this.typed = this.look.name;
    this.time.addEvent({ delay: 400, loop: true, callback: () => { this.cursorOn = !this.cursorOn; this.drawName(); } });
    // raw DOM keydown: Phaser's queued keyboard events repeat keys typed within one frame
    const onKey = (e) => {
      if (e.key === 'Enter') return this.start();
      if (e.key === 'Backspace') this.typed = this.typed.slice(0, -1);
      else if (e.key.length === 1 && /[A-Za-z0-9 \-_.!?]/.test(e.key) && this.typed.length < 12) this.typed += e.key;
      else return;
      this.setName(this.typed);
    };
    addEventListener('keydown', onKey);
    this.events.once('shutdown', () => removeEventListener('keydown', onKey));

    this.values = {};
    ROWS.forEach(([label, key], i) => {
      const y = 154 + i * 28;
      txt(this, 300, y, label, 12).setOrigin(0, 0.5);
      this.button(420, y, '<', () => this.change(key, -1));
      this.button(580, y, '>', () => this.change(key, 1));
      this.values[key] = TEXT_KEYS.includes(key)
        ? txt(this, 500, y, '', 11).setOrigin(0.5)
        : this.add.rectangle(500, y, 40, 14, 0xffffff).setStrokeStyle(2, hex(UI.border));
    });

    this.button(200, 326, 'RANDOMIZE', () => this.randomize(), 14);
    this.button(440, 326, 'START', () => this.start(), 20, UI.green);
    txt(this, 320, 362, 'WASD / Arrows: move   Mouse: aim, hold left click: arc gun', 10, UI.muted).setOrigin(0.5);
    txt(this, 320, 378, 'SPACE: dash   1 2 3: tower, click: place   X: sell   N: next wave   Enter: start', 10, UI.muted).setOrigin(0.5);
    this.refresh();
  }

  // Pixel button: text on a chamfered panel; border and text go green on hover.
  button(x, y, label, onClick, size = 14, color = UI.text) {
    const t = txt(this, x, y, label, size, color).setOrigin(0.5).setDepth(2);
    const w = Math.ceil(t.width) + 14, h = Math.ceil(t.height) + 8, bx = Math.round(x - w / 2), by = Math.round(y - h / 2);
    const idle = panel(this, bx, by, w, h), hot = panel(this, bx, by, w, h, UI.green, UI.greenDark).setVisible(false);
    this.add.zone(bx, by, w, h).setOrigin(0).setInteractive({ useHandCursor: true })
      .on('pointerover', () => { idle.setVisible(false); hot.setVisible(true); t.setTint(hex(UI.text)); })
      .on('pointerout', () => { idle.setVisible(true); hot.setVisible(false); t.setTint(hex(color)); })
      .on('pointerdown', onClick);
    return t;
  }

  drawName() { this.nameField.setText(this.typed + (this.cursorOn ? '_' : '')); }

  change(key, dir) {
    const n = LOOK_OPTIONS[key].length;
    this.look[key] = (this.look[key] + dir + n) % n;
    this.refresh();
  }

  randomize() {
    for (const key of Object.keys(LOOK_OPTIONS)) this.look[key] = Phaser.Math.Between(0, LOOK_OPTIONS[key].length - 1);
    this.refresh();
  }

  setName(value) {
    this.look.name = value.trim().slice(0, 12) || 'Volt';
    this.refresh();
  }

  refresh() {
    makePlayerTexture(this, this.look);
    for (const [, key] of ROWS) {
      const v = LOOK_OPTIONS[key][this.look[key]];
      if (TEXT_KEYS.includes(key)) this.values[key].setText(v);
      else this.values[key].setFillStyle(Phaser.Display.Color.HexStringToColor(v).color);
    }
    this.nameLabel.setText(this.look.name);
    this.drawName();
    saveLook(this.look);
  }

  start() {
    saveLook(this.look);
    this.scene.start('game');
  }
}
