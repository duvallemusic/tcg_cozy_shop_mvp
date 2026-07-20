import Phaser from "phaser";
import mapData from "./assets/map.json";
import { parseAsciiMap } from "./parseAsciiMap";

type Dir = "up" | "down" | "left" | "right";

const TILE_COLORS: Record<string, number> = {
  "#": 0x3d2c1e,
  B: 0x8b5a2b,
  T: 0xc4a574,
  S: 0x5c4033,
  A: 0xc45c26,
  D: 0x6b4423,
  C: 0xe8c547,
};

export class ShopScene extends Phaser.Scene {
  private parsed = parseAsciiMap(mapData as any);
  private tileSize = (mapData as any).tileSize as number;

  private tx = (mapData as any).spawn.x as number;
  private ty = (mapData as any).spawn.y as number;

  private player!: Phaser.GameObjects.Sprite;
  private facing: Dir = "down";
  private moving = false;
  private queuedDir: Dir | null = null;

  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  private keys!: Record<string, Phaser.Input.Keyboard.Key>;

  private uiLocked = false;
  private activeZoneId: string | null = null;
  private npcSprites: Phaser.GameObjects.Sprite[] = [];
  private interactHint!: Phaser.GameObjects.Text;

  constructor() {
    super("ShopScene");
  }

  preload() {
    // Assets em public/imgs (servidos pelo Vite)
    this.load.image("floor_frame_0", "imgs/frame_0.png");
    this.load.image("floor_frame_1", "imgs/frame_1.png");
    this.load.image("floor_frame_2", "imgs/frame_2.png");
    this.load.image("floor_frame_3", "imgs/frame_3.png");
    this.load.image("floor_tile", "imgs/floor2.png");
  }

  create() {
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

    this.cursors = this.input.keyboard!.createCursorKeys();
    this.keys = this.input.keyboard!.addKeys("W,A,S,D,E,ENTER,ESC") as any;

    this.keys.E.on("down", () => this.onA());
    this.keys.ENTER.on("down", () => this.onA());
    this.keys.ESC.on("down", () => this.onB());

    window.addEventListener("pad", (ev: any) => {
      const d = ev.detail;
      if (d?.type === "move") this.requestMove(d.dir as Dir);
      if (d?.type === "A") this.onA();
      if (d?.type === "B") this.onB();
    });

    this.sortDepth();
    this.updateActiveZone();
  }

  update() {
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

  private readDir(): Dir | null {
    if (this.cursors.left.isDown || this.keys.A.isDown) return "left";
    if (this.cursors.right.isDown || this.keys.D.isDown) return "right";
    if (this.cursors.up.isDown || this.keys.W.isDown) return "up";
    if (this.cursors.down.isDown || this.keys.S.isDown) return "down";
    return null;
  }

  private requestMove(dir: Dir) {
    if (this.uiLocked || this.moving) return;

    this.facing = dir;
    this.player.play(`idle_${dir}`, true);

    const [dx, dy] =
      dir === "left" ? [-1, 0] :
      dir === "right" ? [1, 0] :
      dir === "up" ? [0, -1] :
      [0, 1];

    const nx = this.tx + dx;
    const ny = this.ty + dy;

    if (this.parsed.isBlocked(nx, ny)) return;
    this.moveTo(nx, ny);
  }

  private moveTo(nx: number, ny: number) {
    this.moving = true;
    const dx = nx - this.tx;
    const dy = ny - this.ty;
    const dir: Dir = dx < 0 ? "left" : dx > 0 ? "right" : dy < 0 ? "up" : "down";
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
        this.updateActiveZone();
      },
    });
  }

  private updateActiveZone() {
    const zones = (mapData as any).interactZones as Array<any>;

    const hit = zones.find(
      (z) =>
        this.tx >= z.x &&
        this.tx < z.x + z.w &&
        this.ty >= z.y &&
        this.ty < z.y + z.h
    );

    this.activeZoneId = hit?.id ?? null;

    if (this.activeZoneId && this.player) {
      this.interactHint.setVisible(true);
      this.interactHint.setPosition(this.player.x, this.player.y - this.tileSize * 0.6);
    } else {
      this.interactHint.setVisible(false);
    }
  }

  private onA() {
    if (this.uiLocked) return;
    if (!this.activeZoneId) return;

    const title =
      this.activeZoneId === "zone_checkout" ? "Caixa / Carrinho" :
      this.activeZoneId === "zone_sealed" ? "Lacrados" :
      this.activeZoneId === "zone_singles" ? "Singles" :
      this.activeZoneId === "zone_accessories" ? "Acessórios" :
      this.activeZoneId === "zone_toys" ? "Brinquedos" :
      this.activeZoneId === "zone_pricing" ? "Avaliação de Carta" :
      this.activeZoneId === "zone_welcome" ? "Boas-vindas" :
      this.activeZoneId.startsWith("banner_") ? "Avisos" :
      "Menu";

    this.openModal(title);
  }

  private onB() {
    window.dispatchEvent(new CustomEvent("ui", { detail: { type: "close" } }));
  }

  private spawnNPCs() {
    this.npcSprites = [];
    const npcs = ((mapData as any).npcs || []) as Array<{
      id: string;
      label: string;
      x: number;
      y: number;
    }>;

    const palette = [0xe07a5f, 0x81b29a, 0xf2cc8f, 0x3d405b, 0xe9c46a, 0x264653, 0x2a9d8f, 0xe76f51];

    npcs.forEach((npc, i) => {
      const key = `npc_${i % 4}`;
      const sprite = this.add.sprite(
        npc.x * this.tileSize + this.tileSize / 2,
        npc.y * this.tileSize + this.tileSize / 2,
        key,
        0
      );
      sprite.setDisplaySize(this.tileSize, this.tileSize);
      sprite.setTint(palette[i % palette.length]);
      sprite.setData("id", npc.id);
      this.npcSprites.push(sprite);
    });
  }

  private sortDepth() {
    if (this.player) {
      this.player.setDepth(this.player.y);
    }

    this.npcSprites.forEach((n) => {
      n.setDepth(n.y);
    });
  }

  private openModal(title: string) {
    this.uiLocked = true;
    this.interactHint.setVisible(false);

    window.dispatchEvent(
      new CustomEvent("ui", {
        detail: { type: "open", title, zoneId: this.activeZoneId },
      })
    );

    const handler = (ev: any) => {
      if (ev.detail?.type === "closed") {
        this.uiLocked = false;
        this.updateActiveZone();
        window.removeEventListener("ui", handler as any);
      }
    };
    window.addEventListener("ui", handler as any);
  }

  private drawMapTiles() {
    const tileSize = this.tileSize;
    const width = (mapData as any).width as number;
    const height = (mapData as any).height as number;
    const floorKeys = ["floor_frame_0", "floor_frame_1", "floor_frame_2", "floor_frame_3"];

    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const ch = this.parsed.getChar(x, y);
        const cx = x * tileSize + tileSize / 2;
        const cy = y * tileSize + tileSize / 2;

        // Chão em todos os tiles caminháveis / base
        if (ch !== "#") {
          const floorKey = floorKeys[(x + y) % floorKeys.length];
          const key = this.textures.exists("floor_tile") ? "floor_tile" : floorKey;
          this.add
            .image(cx, cy, key)
            .setDisplaySize(tileSize, tileSize)
            .setDepth(0);
        }

        // Overlay para paredes e móveis
        if (ch === "#" || ch === "B" || ch === "T" || ch === "S" || ch === "A" || ch === "D" || ch === "C") {
          this.drawFeatureTile(ch, cx, cy, tileSize);
        }
      }
    }
  }

  private drawFeatureTile(ch: string, cx: number, cy: number, tileSize: number) {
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

  private createNpcTextures() {
    this.makeCharacterTexture("player", 0x63b3ed, 0xfbd38d);
    this.makeCharacterTexture("npc_0", 0xe07a5f, 0xffe0bd);
    this.makeCharacterTexture("npc_1", 0x81b29a, 0xffe0bd);
    this.makeCharacterTexture("npc_2", 0x3d405b, 0xffe0bd);
    this.makeCharacterTexture("npc_3", 0xf2cc8f, 0xffe0bd);
    this.createCharacterAnimations("player");
  }

  /** Gera spritesheet 4×2: idle/walk por direção (down, up, left, right). */
  private makeCharacterTexture(key: string, bodyColor: number, skinColor: number) {
    if (this.textures.exists(key)) return;

    const frame = 32;
    const cols = 4;
    const rows = 2;
    const g = this.make.graphics({ x: 0, y: 0, add: false });

    const dirs: Dir[] = ["down", "up", "left", "right"];

    for (let col = 0; col < cols; col++) {
      for (let row = 0; row < rows; row++) {
        const ox = col * frame;
        const oy = row * frame;
        const walking = row === 1;
        const legOffset = walking ? 2 : 0;
        const dir = dirs[col];

        // sombra
        g.fillStyle(0x000000, 0.2);
        g.fillEllipse(ox + 16, oy + 28, 14, 6);

        // corpo
        g.fillStyle(bodyColor, 1);
        g.fillRect(ox + 10, oy + 12, 12, 12);

        // cabeça
        g.fillStyle(skinColor, 1);
        g.fillCircle(ox + 16, oy + 10, 5);

        // olhos simples por direção
        g.fillStyle(0x1a1410, 1);
        if (dir === "down") {
          g.fillCircle(ox + 14, oy + 10, 1.2);
          g.fillCircle(ox + 18, oy + 10, 1.2);
        } else if (dir === "left") {
          g.fillCircle(ox + 13, oy + 10, 1.2);
        } else if (dir === "right") {
          g.fillCircle(ox + 19, oy + 10, 1.2);
        }

        // pernas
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
      // layout: col = direção, row = idle(0)/walk(1)
      // frames: 0 down idle, 1 up idle, 2 left idle, 3 right idle,
      //         4 down walk, 5 up walk, 6 left walk, 7 right walk
      tex.add(i, 0, col * frame, row * frame, frame, frame);
    }
  }

  private createCharacterAnimations(key: string) {
    const mk = (animKey: string, frames: number[], rate: number) => {
      if (this.anims.exists(animKey)) return;
      this.anims.create({
        key: animKey,
        frames: frames.map((f) => ({ key, frame: f })),
        frameRate: rate,
        repeat: -1,
      });
    };

    // idle = row0, walk = row0+row1 da mesma coluna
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
