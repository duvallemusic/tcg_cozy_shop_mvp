import Phaser from "phaser";
import mapJson from "../assets/map.json";
import { appEvents } from "../events/appEvents";
import { analytics } from "../services/AnalyticsService";
import type { Direction, InteractionTarget, ShopMapData } from "../types/map";
import { parseShopMap } from "./mapLogic";
import { setInteractPulse } from "../ui/InputController";
import { handleSceneUiToGame } from "./handleUiToGame";

const TILE_COLORS: Record<string, number> = {
  "#": 0x3d2c1e,
  B: 0x8b5a2b,
  T: 0xc4a574,
  S: 0x5c4033,
  A: 0xc45c26,
  D: 0x6b4423,
  C: 0xe8c547,
};

const mapData = mapJson as ShopMapData;

export class ShopScene extends Phaser.Scene {
  private parsed = parseShopMap(mapData);
  private tileSize = mapData.tileSize;

  private tx = mapData.spawn.x;
  private ty = mapData.spawn.y;

  private player!: Phaser.GameObjects.Sprite;
  private facing: Direction = "down";
  private moving = false;
  private queuedDir: Direction | null = null;

  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  private keyW!: Phaser.Input.Keyboard.Key;
  private keyA!: Phaser.Input.Keyboard.Key;
  private keyS!: Phaser.Input.Keyboard.Key;
  private keyD!: Phaser.Input.Keyboard.Key;
  private keyE!: Phaser.Input.Keyboard.Key;
  private keyEnter!: Phaser.Input.Keyboard.Key;
  private keyEsc!: Phaser.Input.Keyboard.Key;

  private uiLocked = false;
  private activeTarget: InteractionTarget | null = null;
  private npcSprites: Phaser.GameObjects.Sprite[] = [];
  private interactHint!: Phaser.GameObjects.Text;

  private unsubscribers: Array<() => void> = [];

  constructor() {
    super("ShopScene");
  }

  preload(): void {
    this.load.image("floor_frame_0", "imgs/frame_0.png");
    this.load.image("floor_frame_1", "imgs/frame_1.png");
    this.load.image("floor_frame_2", "imgs/frame_2.png");
    this.load.image("floor_frame_3", "imgs/frame_3.png");
    this.load.image("floor_tile", "imgs/floor2.png");
  }

  create(): void {
    this.cameras.main.setBackgroundColor("#1a1410");
    this.drawMapTiles();
    this.createNpcTextures();
    this.spawnNPCs();

    const px = this.tx * this.tileSize + this.tileSize / 2;
    const py = this.ty * this.tileSize + this.tileSize / 2;
    this.player = this.add.sprite(px, py, "player", 0);
    this.player.setDisplaySize(this.tileSize, this.tileSize);
    this.player.play("idle_down");

    this.interactHint = this.add
      .text(0, 0, "A", {
        fontFamily: "monospace",
        fontSize: "14px",
        color: "#fff8e7",
        backgroundColor: "#c45c26",
        padding: { x: 6, y: 2 },
      })
      .setOrigin(0.5, 1)
      .setDepth(10000)
      .setVisible(false);

    const keyboard = this.input.keyboard;
    if (!keyboard) {
      throw new Error("Keyboard plugin unavailable");
    }

    this.cursors = keyboard.createCursorKeys();
    this.keyW = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.W);
    this.keyA = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.A);
    this.keyS = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.S);
    this.keyD = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.D);
    this.keyE = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.E);
    this.keyEnter = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.ENTER);
    this.keyEsc = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.ESC);

    this.keyE.on("down", () => this.tryInteract());
    this.keyEnter.on("down", () => this.tryInteract());
    this.keyEsc.on("down", () => this.requestCancel());

    this.unsubscribers.push(
      appEvents.on("ui-to-game", (ev) => {
        handleSceneUiToGame(ev, {
          lock: () => {
            this.uiLocked = true;
          },
          unlock: () => {
            this.uiLocked = false;
            this.refreshInteraction();
          },
          move: (direction) => this.requestMove(direction),
          interact: () => this.tryInteract(),
        });
      })
    );

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.cleanup());
    this.events.once(Phaser.Scenes.Events.DESTROY, () => this.cleanup());

    this.sortDepth();
    this.refreshInteraction();
  }

  update(): void {
    if (this.uiLocked) return;

    if (this.moving) {
      const dir = this.readDir();
      if (dir) this.queuedDir = dir;
      return;
    }

    const dir = this.queuedDir ?? this.readDir();
    this.queuedDir = null;
    if (dir) this.requestMove(dir);
  }

  private cleanup(): void {
    this.unsubscribers.forEach((fn) => fn());
    this.unsubscribers = [];
    setInteractPulse(false);
  }

  private readDir(): Direction | null {
    if (this.cursors.left?.isDown || this.keyA.isDown) return "left";
    if (this.cursors.right?.isDown || this.keyD.isDown) return "right";
    if (this.cursors.up?.isDown || this.keyW.isDown) return "up";
    if (this.cursors.down?.isDown || this.keyS.isDown) return "down";
    return null;
  }

  private requestMove(dir: Direction): void {
    if (this.uiLocked || this.moving) return;

    this.facing = dir;
    this.player.play(`idle_${dir}`, true);
    this.refreshInteraction();

    const ahead = this.parsed.getFacingTile(this.tx, this.ty, dir);
    if (this.parsed.isTileBlocked(ahead.x, ahead.y)) return;
    this.moveTo(ahead.x, ahead.y);
  }

  private moveTo(nx: number, ny: number): void {
    this.moving = true;
    const dx = nx - this.tx;
    const dy = ny - this.ty;
    const dir: Direction = dx < 0 ? "left" : dx > 0 ? "right" : dy < 0 ? "up" : "down";
    this.facing = dir;
    this.player.play(`walk_${dir}`, true);

    const toX = nx * this.tileSize + this.tileSize / 2;
    const toY = ny * this.tileSize + this.tileSize / 2;

    this.tweens.add({
      targets: this.player,
      x: toX,
      y: toY,
      duration: 110,
      onComplete: () => {
        this.tx = nx;
        this.ty = ny;
        this.moving = false;
        this.player.play(`idle_${this.facing}`, true);
        this.sortDepth();
        this.refreshInteraction();
      },
    });
  }

  private refreshInteraction(): void {
    const facingTile = this.parsed.getFacingTile(this.tx, this.ty, this.facing);
    this.activeTarget = this.parsed.getInteractionAt(facingTile.x, facingTile.y);

    const visible = Boolean(this.activeTarget) && !this.uiLocked;
    this.interactHint.setVisible(visible);
    if (visible && this.player) {
      this.interactHint.setPosition(this.player.x, this.player.y - this.tileSize * 0.6);
    }
    setInteractPulse(visible);
    appEvents.emit("game-to-ui", {
      type: "interaction-changed",
      target: this.activeTarget,
    });
  }

  private tryInteract(): void {
    if (this.uiLocked) return;
    this.refreshInteraction();
    if (!this.activeTarget) return;

    analytics.track("interaction_started", {
      zoneId: this.activeTarget.zoneId,
      kind: this.activeTarget.kind,
    });

    appEvents.emit("game-to-ui", {
      type: "open-menu",
      zoneId: this.activeTarget.zoneId,
      title: this.activeTarget.title,
    });
  }

  private requestCancel(): void {
    appEvents.emit("ui-to-game", { type: "cancel" });
  }

  private spawnNPCs(): void {
    this.npcSprites = [];
    const palette = [0xe07a5f, 0x81b29a, 0xf2cc8f, 0x3d405b, 0xe9c46a, 0x264653, 0x2a9d8f, 0xe76f51];
    let i = 0;
    this.parsed.npcTiles.forEach((npc) => {
      const key = `npc_${i % 4}`;
      const sprite = this.add.sprite(
        npc.x * this.tileSize + this.tileSize / 2,
        npc.y * this.tileSize + this.tileSize / 2,
        key,
        0
      );
      sprite.setDisplaySize(this.tileSize, this.tileSize);
      sprite.setTint(palette[i % palette.length]);
      this.npcSprites.push(sprite);
      i += 1;
    });
  }

  private sortDepth(): void {
    if (this.player) this.player.setDepth(this.player.y);
    this.npcSprites.forEach((n) => n.setDepth(n.y));
  }

  private drawMapTiles(): void {
    const { tileSize, width, height } = this.parsed;
    const floorKeys = ["floor_frame_0", "floor_frame_1", "floor_frame_2", "floor_frame_3"];

    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const ch = this.parsed.getChar(x, y);
        const cx = x * tileSize + tileSize / 2;
        const cy = y * tileSize + tileSize / 2;

        if (ch !== "#") {
          const key = this.textures.exists("floor_tile")
            ? "floor_tile"
            : floorKeys[(x + y) % floorKeys.length];
          this.add.image(cx, cy, key).setDisplaySize(tileSize, tileSize).setDepth(0);
        }

        if (ch === "#" || ch === "B" || ch === "T" || ch === "S" || ch === "A" || ch === "D" || ch === "C") {
          this.drawFeatureTile(ch, cx, cy, tileSize);
        }
      }
    }
  }

  private drawFeatureTile(ch: string, cx: number, cy: number, tileSize: number): void {
    const g = this.add.graphics().setDepth(ch === "#" ? 1 : 2);
    const color = TILE_COLORS[ch] ?? 0x888888;
    const pad = ch === "#" ? 0 : 3;
    const size = tileSize - pad * 2;

    g.fillStyle(color, ch === "#" ? 1 : 0.92);
    g.fillRect(cx - size / 2, cy - size / 2, size, size);

    if (ch === "B" || ch === "T" || ch === "S") {
      g.lineStyle(1, 0x1a1410, 0.35);
      g.strokeRect(cx - size / 2, cy - size / 2, size, size);
    }
    if (ch === "A") {
      g.fillStyle(0xfff3c4, 0.9);
      g.fillRect(cx - 4, cy - size / 2 + 4, 8, 6);
    }
    if (ch === "C") {
      g.fillStyle(0xffffff, 0.85);
      g.fillCircle(cx, cy, 4);
    }
    if (ch === "D") {
      g.fillStyle(0x2a1f14, 0.55);
      g.fillRect(cx - 4, cy - size / 2, 8, size);
    }
  }

  private createNpcTextures(): void {
    this.makeCharacterTexture("player", 0x63b3ed, 0xfbd38d);
    this.makeCharacterTexture("npc_0", 0xe07a5f, 0xffe0bd);
    this.makeCharacterTexture("npc_1", 0x81b29a, 0xffe0bd);
    this.makeCharacterTexture("npc_2", 0x3d405b, 0xffe0bd);
    this.makeCharacterTexture("npc_3", 0xf2cc8f, 0xffe0bd);
    this.createCharacterAnimations("player");
  }

  private makeCharacterTexture(key: string, bodyColor: number, skinColor: number): void {
    if (this.textures.exists(key)) return;

    const frame = 32;
    const cols = 4;
    const rows = 2;
    const g = this.make.graphics({ x: 0, y: 0 });
    const dirs: Direction[] = ["down", "up", "left", "right"];

    for (let col = 0; col < cols; col++) {
      for (let row = 0; row < rows; row++) {
        const ox = col * frame;
        const oy = row * frame;
        const walking = row === 1;
        const legOffset = walking ? 2 : 0;
        const dir = dirs[col];

        g.fillStyle(0x000000, 0.2);
        g.fillEllipse(ox + 16, oy + 28, 14, 6);
        g.fillStyle(bodyColor, 1);
        g.fillRect(ox + 10, oy + 12, 12, 12);
        g.fillStyle(skinColor, 1);
        g.fillCircle(ox + 16, oy + 10, 5);
        g.fillStyle(0x1a1410, 1);
        if (dir === "down") {
          g.fillCircle(ox + 14, oy + 10, 1.2);
          g.fillCircle(ox + 18, oy + 10, 1.2);
        } else if (dir === "left") {
          g.fillCircle(ox + 13, oy + 10, 1.2);
        } else if (dir === "right") {
          g.fillCircle(ox + 19, oy + 10, 1.2);
        }
        g.fillStyle(0x2d3748, 1);
        g.fillRect(ox + 12 - legOffset, oy + 22, 4, 7);
        g.fillRect(ox + 16 + legOffset, oy + 22, 4, 7);
      }
    }

    g.generateTexture(key, cols * frame, rows * frame);
    g.destroy();

    const tex = this.textures.get(key);
    for (let i = 0; i < cols * rows; i++) {
      const col = i % cols;
      const row = Math.floor(i / cols);
      tex.add(i, 0, col * frame, row * frame, frame, frame);
    }
  }

  private createCharacterAnimations(key: string): void {
    const mk = (animKey: string, frames: number[], rate: number) => {
      if (this.anims.exists(animKey)) return;
      this.anims.create({
        key: animKey,
        frames: frames.map((frame) => ({ key, frame })),
        frameRate: rate,
        repeat: -1,
      });
    };

    mk("idle_down", [0], 4);
    mk("walk_down", [0, 4], 8);
    mk("idle_up", [1], 4);
    mk("walk_up", [1, 5], 8);
    mk("idle_left", [2], 4);
    mk("walk_left", [2, 6], 8);
    mk("idle_right", [3], 4);
    mk("walk_right", [3, 7], 8);
  }
}
