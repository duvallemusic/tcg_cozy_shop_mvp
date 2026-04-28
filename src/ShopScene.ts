import Phaser from "phaser";
import mapData from "./assets/map.json";
import { parseAsciiMap } from "./parseAsciiMap";

type Dir = "up" | "down" | "left" | "right";

const TILESET_CHARS = ["#", ".", "D", "B", "T", "S", "A", "C", "N"] as const;
const CHAR_TO_TILE_INDEX: Record<string, number> = Object.fromEntries(
  TILESET_CHARS.map((ch, i) => [ch, i + 1])
);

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

  constructor() { super("ShopScene"); }

  create() {
    this.createTilesetAndMap();
    this.createPlayerSpriteAndAnimations();

    const px = this.tx * this.tileSize + this.tileSize / 2;
    const py = this.ty * this.tileSize + this.tileSize / 2;
    this.player = this.add.sprite(px, py, "player", 0);
    this.player.play("idle_down");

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
        this.updateActiveZone();
      }
    });
  }

  private updateActiveZone() {
    const zones = (mapData as any).interactZones as Array<any>;

    const hit = zones.find(z =>
      this.tx >= z.x && this.tx < z.x + z.w &&
      this.ty >= z.y && this.ty < z.y + z.h
    );

    this.activeZoneId = hit?.id ?? null;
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

  private openModal(title: string) {
    this.uiLocked = true;

    window.dispatchEvent(new CustomEvent("ui", {
      detail: { type: "open", title, zoneId: this.activeZoneId }
    }));

    const handler = (ev: any) => {
      if (ev.detail?.type === "closed") {
        this.uiLocked = false;
        window.removeEventListener("ui", handler as any);
      }
    };
    window.addEventListener("ui", handler as any);
  }

  private createTilesetAndMap() {
    const ts = this.tileSize;
    const g = this.add.graphics();

    // Desenha 9 tiles em grid 3×3 (wall, floor, door, counter, table, shelf, banner, checkout, npc)
    const tiles: Array<{ fill: number; alpha?: number; line?: number; pattern?: "brick" | "grid" }> = [
      { fill: 0x2d3748, line: 0x1a202c },           // # wall
      { fill: 0xd4a574, line: 0xc4956a, alpha: 0.3 }, // . floor (madeira)
      { fill: 0x4a5568, line: 0x2d3748 },           // D door
      { fill: 0x744210, line: 0x5c3410 },           // B counter
      { fill: 0x8b5a2b, line: 0x6b4423 },           // T table
      { fill: 0x6b4423, line: 0x4a2c0f },           // S shelf
      { fill: 0x9f7aea, line: 0x6b46c1, alpha: 0.8 }, // A banner
      { fill: 0x48bb78, line: 0x2f855a },           // C checkout
      { fill: 0xe2e8f0, line: 0xcbd5e0 },           // N npc marker
    ];

    for (let i = 0; i < 9; i++) {
      const col = i % 3;
      const row = Math.floor(i / 3);
      const x = col * ts;
      const y = row * ts;
      const t = tiles[i];
      g.fillStyle(t.fill, t.alpha ?? 1);
      g.fillRect(x, y, ts, ts);
      g.lineStyle(1, t.line ?? t.fill, 1);
      g.strokeRect(x, y, ts, ts);
    }

    if (!this.textures.exists("tileset")) {
      g.generateTexture("tileset", 3 * ts, 3 * ts);
    }
    g.destroy();

    const width = (mapData as any).width as number;
    const height = (mapData as any).height as number;
    const data: number[][] = [];
    for (let y = 0; y < height; y++) {
      const row: number[] = [];
      for (let x = 0; x < width; x++) {
        const ch = this.parsed.getChar(x, y);
        row.push(CHAR_TO_TILE_INDEX[ch] ?? 1);
      }
      data.push(row);
    }

    const map = this.make.tilemap({ data, tileWidth: ts, tileHeight: ts });
    map.addTilesetImage("tileset", "tileset", ts, ts);
    map.createLayer(0, "tileset", 0, 0);
  }

  private createPlayerSpriteAndAnimations() {
    const ts = this.tileSize;
    const g = this.add.graphics();
    const w = 128;
    const h = 64;
    // 4 colunas × 2 linhas: down_idle, down_walk, up_idle, up_walk | left_idle, left_walk, right_idle, right_walk
    const dirs: Dir[] = ["down", "up", "left", "right"];
    for (let row = 0; row < 2; row++) {
      for (let col = 0; col < 4; col++) {
        const frame = row * 4 + col;
        const dir = dirs[col];
        const ox = col * 32;
        const oy = row * 32;
        g.fillStyle(0x63b3ed, 1);
        g.fillCircle(ox + 16, oy + 14, 6);
        g.fillStyle(0xfbd38d, 1);
        g.fillCircle(ox + 16, oy + 8, 5);
        const legOffset = frame % 2 === 1 ? 2 : 0;
        g.fillStyle(0x2d3748, 1);
        g.fillRect(ox + 12 - legOffset, oy + 20, 4, 8);
        g.fillRect(ox + 16 + legOffset, oy + 20, 4, 8);
      }
    }
    if (!this.textures.exists("player")) {
      g.generateTexture("player", w, h);
      const tex = this.textures.get("player");
      for (let i = 0; i < 8; i++) {
        const col = i % 4;
        const row = Math.floor(i / 4);
        tex.add(i, 0, col * 32, row * 32, 32, 32);
      }
    }
    g.destroy();

    this.anims.create({
      key: "idle_down",
      frames: this.anims.generateFrameNumbers("player", { start: 0, end: 0 }),
      frameRate: 4,
      repeat: -1
    });
    this.anims.create({
      key: "walk_down",
      frames: this.anims.generateFrameNumbers("player", { start: 0, end: 1 }),
      frameRate: 8,
      repeat: -1
    });
    this.anims.create({
      key: "idle_up",
      frames: this.anims.generateFrameNumbers("player", { start: 2, end: 2 }),
      frameRate: 4,
      repeat: -1
    });
    this.anims.create({
      key: "walk_up",
      frames: this.anims.generateFrameNumbers("player", { start: 2, end: 3 }),
      frameRate: 8,
      repeat: -1
    });
    this.anims.create({
      key: "idle_left",
      frames: this.anims.generateFrameNumbers("player", { start: 4, end: 4 }),
      frameRate: 4,
      repeat: -1
    });
    this.anims.create({
      key: "walk_left",
      frames: this.anims.generateFrameNumbers("player", { start: 4, end: 5 }),
      frameRate: 8,
      repeat: -1
    });
    this.anims.create({
      key: "idle_right",
      frames: this.anims.generateFrameNumbers("player", { start: 6, end: 6 }),
      frameRate: 4,
      repeat: -1
    });
    this.anims.create({
      key: "walk_right",
      frames: this.anims.generateFrameNumbers("player", { start: 6, end: 7 }),
      frameRate: 8,
      repeat: -1
    });
  }
}
