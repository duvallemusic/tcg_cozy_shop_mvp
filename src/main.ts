import Phaser from "phaser";
import { ShopScene } from "./ShopScene";

new Phaser.Game({
  type: Phaser.AUTO,
  parent: "game",
  backgroundColor: "#0b0f14",
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
    width: 640,
    height: 480
  },
  render: {
    pixelArt: true,
    roundPixels: true
  },
  scene: [ShopScene]
});
