import Phaser from 'phaser';
import { makeTextures, makePlayerTexture, loadLook, saveLook, LOOK_OPTIONS, txt } from './art.js';

const ROWS = [
  ['Skin', 'skin'],
  ['Hair / Hat', 'hair'],
  ['Hair color', 'hairColor'],
  ['Outfit', 'outfit'],
];

export class CustomizeScene extends Phaser.Scene {
  constructor() { super('customize'); }

  create() {
    makeTextures(this);
    this.input.keyboard.clearCaptures(); // the game scene captures WASD/SPACE; free them for typing
    this.look = loadLook();
    makePlayerTexture(this, this.look);

    for (let y = 0; y < 13; y++) for (let x = 0; x < 20; x++) {
      this.add.image(x * 32, y * 32, `floor${(x * 7 + y * 3) % 5 === 0 ? 1 + ((x + y) % 3) : 0}`).setOrigin(0).setAlpha(0.35);
    }
    txt(this, 320, 14, 'ENIAC DEFENDERS', 30, '#ffd23f', 4).setOrigin(0.5, 0).setShadow(2, 2, '#1e6fb8', 0, true, true);
    txt(this, 320, 50, 'Protect the first computer from the first bugs', 10, '#5ad1ff').setOrigin(0.5, 0);

    // Preview
    this.add.rectangle(150, 205, 180, 190, 0x0b0f1a, 0.85).setStrokeStyle(2, 0x1e6fb8);
    this.add.ellipse(150, 262, 90, 16, 0x000000, 0.4);
    this.preview = this.add.image(150, 200, 'player').setScale(4);
    this.add.image(150, 216, 'gun').setScale(4);
    this.nameLabel = txt(this, 150, 120, '', 14, '#ffd23f', 3).setOrigin(0.5);
    this.tweens.add({ targets: this.preview, y: 196, yoyo: true, repeat: -1, duration: 600, ease: 'Sine.inOut' });

    // Name input (real DOM input, so typing, paste and IME all just work)
    this.add.rectangle(450, 205, 330, 190, 0x0b0f1a, 0.85).setStrokeStyle(2, 0x1e6fb8);
    txt(this, 300, 124, 'Name', 12).setOrigin(0, 0.5);
    const input = this.add.dom(500, 124, 'input',
      'width:130px;font:bold 12px monospace;padding:2px 4px;background:#05070d;color:#ffd23f;border:1px solid #5ad1ff;outline:none');
    input.node.maxLength = 12;
    input.node.value = this.look.name;
    input.node.setAttribute('aria-label', 'Character name');
    input.node.addEventListener('input', () => this.setName(input.node.value));
    this.input.keyboard.on('keydown-ENTER', () => this.start());

    this.values = {};
    ROWS.forEach(([label, key], i) => {
      const y = 158 + i * 30;
      txt(this, 300, y, label, 12).setOrigin(0, 0.5);
      this.button(420, y, '<', () => this.change(key, -1));
      this.button(580, y, '>', () => this.change(key, 1));
      this.values[key] = key === 'hair'
        ? txt(this, 500, y, '', 11, '#ffffff').setOrigin(0.5)
        : this.add.rectangle(500, y, 40, 14, 0xffffff).setStrokeStyle(2, 0x05070d);
    });

    this.button(230, 322, '[ RANDOMIZE ]', () => this.randomize(), 14);
    this.button(420, 322, '[ START ]', () => this.start(), 20, '#ffd23f');
    txt(this, 320, 362, 'WASD / Arrows: move   Mouse: aim, hold left click: arc gun', 10, '#9fb4c8').setOrigin(0.5);
    txt(this, 320, 378, '1 2 3: pick tower, click: place   X: sell   SPACE: next wave   Enter: start', 10, '#9fb4c8').setOrigin(0.5);
    this.refresh();
  }

  button(x, y, label, onClick, size = 14, color = '#5ad1ff') {
    const b = txt(this, x, y, label, size, color, 3).setOrigin(0.5).setInteractive({ useHandCursor: true });
    b.on('pointerover', () => b.setColor('#ffffff'));
    b.on('pointerout', () => b.setColor(color));
    b.on('pointerdown', onClick);
    return b;
  }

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
      if (key === 'hair') this.values[key].setText(v);
      else this.values[key].setFillStyle(Phaser.Display.Color.HexStringToColor(v).color);
    }
    this.nameLabel.setText(this.look.name);
    saveLook(this.look);
  }

  start() {
    saveLook(this.look);
    this.scene.start('game');
  }
}
