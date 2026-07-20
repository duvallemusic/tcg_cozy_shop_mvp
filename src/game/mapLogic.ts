import type {
  Direction,
  InteractionTarget,
  MapNpc,
  ParsedMap,
  ShopMapData,
} from "../types/map";

const NPC_ZONE: Record<string, { zoneId: string; title: string }> = {
  welcome_bot: { zoneId: "zone_welcome", title: "Boas-vindas" },
  sealed_bot: { zoneId: "zone_sealed", title: "Lacrados" },
  accessories_bot: { zoneId: "zone_accessories", title: "Acessórios" },
  toys_bot: { zoneId: "zone_toys", title: "Brinquedos" },
  pricing_bot: { zoneId: "zone_pricing", title: "Avaliação de Carta" },
  checkout_bot: { zoneId: "zone_checkout", title: "Caixa / Carrinho" },
  singles_rival_1: { zoneId: "zone_singles", title: "Singles" },
  singles_rival_2: { zoneId: "zone_singles", title: "Singles" },
};

const BANNER_BY_Y: Record<number, { zoneId: string; title: string }> = {
  6: { zoneId: "banner_event", title: "Quadro de Eventos" },
  7: { zoneId: "banner_event", title: "Quadro de Eventos" },
  9: { zoneId: "banner_sale", title: "Promo da Semana" },
  10: { zoneId: "banner_sale", title: "Promo da Semana" },
  12: { zoneId: "banner_new", title: "Novidades" },
  13: { zoneId: "banner_new", title: "Novidades" },
};

const DIR_DELTA: Record<Direction, { dx: number; dy: number }> = {
  left: { dx: -1, dy: 0 },
  right: { dx: 1, dy: 0 },
  up: { dx: 0, dy: -1 },
  down: { dx: 0, dy: 1 },
};

export function validateMapData(data: ShopMapData): void {
  if (data.ascii.length !== data.height) {
    throw new Error(`ascii height mismatch: expected ${data.height}, got ${data.ascii.length}`);
  }
  for (let y = 0; y < data.height; y++) {
    if (data.ascii[y].length !== data.width) {
      throw new Error(`ascii width mismatch at y=${y}: expected ${data.width}, got ${data.ascii[y].length}`);
    }
  }
}

export function getFacingTile(
  x: number,
  y: number,
  facing: Direction
): { x: number; y: number } {
  const { dx, dy } = DIR_DELTA[facing];
  return { x: x + dx, y: y + dy };
}

export function parseShopMap(data: ShopMapData): ParsedMap {
  validateMapData(data);

  const grid = data.ascii.map((row) => row.split(""));
  const npcTiles = new Map<string, MapNpc>();

  for (const npc of data.npcs) {
    const meta = NPC_ZONE[npc.id] ?? { zoneId: "zone_welcome", title: npc.label };
    npcTiles.set(`${npc.x},${npc.y}`, {
      id: npc.id,
      label: npc.label,
      x: npc.x,
      y: npc.y,
      zoneId: meta.zoneId,
    });
  }

  const getChar = (x: number, y: number): string => {
    if (x < 0 || y < 0 || x >= data.width || y >= data.height) return "#";
    return grid[y][x];
  };

  const isTileBlocked = (x: number, y: number): boolean => {
    if (x < 0 || y < 0 || x >= data.width || y >= data.height) return true;
    if (npcTiles.has(`${x},${y}`)) return true;
    const ch = grid[y][x];
    return data.collideChars.includes(ch);
  };

  const zoneForTile = (x: number, y: number): string | null => {
    const hit = data.interactZones.find(
      (z) => x >= z.x && x < z.x + z.w && y >= z.y && y < z.y + z.h
    );
    return hit?.id ?? null;
  };

  const getInteractionAt = (x: number, y: number): InteractionTarget | null => {
    if (x < 0 || y < 0 || x >= data.width || y >= data.height) return null;

    const npc = npcTiles.get(`${x},${y}`);
    if (npc) {
      const meta = NPC_ZONE[npc.id] ?? { zoneId: npc.zoneId, title: npc.label };
      return {
        id: npc.id,
        kind: "npc",
        zoneId: meta.zoneId,
        title: meta.title,
        x,
        y,
      };
    }

    const ch = getChar(x, y);

    if (ch === "A") {
      const banner = BANNER_BY_Y[y] ?? { zoneId: "banner_event", title: "Avisos" };
      return {
        id: banner.zoneId,
        kind: "banner",
        zoneId: banner.zoneId,
        title: banner.title,
        x,
        y,
      };
    }

    if (ch === "C") {
      return {
        id: "checkout_mark",
        kind: "checkout",
        zoneId: "zone_checkout",
        title: "Caixa / Carrinho",
        x,
        y,
      };
    }

    if (ch === "B" || ch === "S" || ch === "T") {
      const zoneId = zoneForTile(x, y);
      if (!zoneId) return null;
      const title =
        zoneId === "zone_sealed" ? "Lacrados" :
        zoneId === "zone_singles" ? "Singles" :
        zoneId === "zone_accessories" ? "Acessórios" :
        zoneId === "zone_toys" ? "Brinquedos" :
        zoneId === "zone_checkout" ? "Caixa / Carrinho" :
        zoneId === "zone_pricing" ? "Avaliação de Carta" :
        "Balcão";
      const kind = ch === "B" ? "counter" : ch === "S" ? "shelf" : "table";
      return { id: `${kind}_${x}_${y}`, kind, zoneId, title, x, y };
    }

    return null;
  };

  return {
    width: data.width,
    height: data.height,
    tileSize: data.tileSize,
    grid,
    npcTiles,
    spawn: { ...data.spawn },
    getChar,
    isTileBlocked,
    getFacingTile: (x, y, facing) => getFacingTile(x, y, facing),
    getInteractionAt,
  };
}
