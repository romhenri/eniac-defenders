import Phaser from 'phaser';
import { CustomizeScene } from './CustomizeScene.js';
import { GameScene } from './GameScene.js';

const W = 640, H = 400;
// Integer scaling only, so 32x32 pixels stay perfectly crisp.
const zoom = () => Math.max(1, Math.floor(Math.min(innerWidth / W, innerHeight / H)));

const game = new Phaser.Game({
  type: Phaser.AUTO,
  width: W,
  height: H,
  parent: 'game',
  pixelArt: true,
  backgroundColor: '#081226',
  scale: { mode: Phaser.Scale.NONE, zoom: zoom(), autoCenter: Phaser.Scale.CENTER_BOTH },
  scene: [CustomizeScene, GameScene],
});

addEventListener('resize', () => game.scale.setZoom(zoom()));

if (import.meta.env.DEV) window.game = game; // console/test access in dev only
