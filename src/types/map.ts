export type Direction = "up" | "down" | "left" | "right";

export type MapNpc = {
  id: string;
  label: string;
  x: number;
  y: number;
  zoneId: string;
};

export type InteractZone = {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  links?: string[];
};

export type ShopMapData = {
  id: string;
  width: number;
  height: number;
  tileSize: number;
  legend: Record<string, string>;
  collideChars: string[];
  ascii: string[];
  door: { x: number; y: number };
  npcs: Array<{ id: string; label: string; x: number; y: number }>;
  interactZones: InteractZone[];
  spawn: { x: number; y: number };
};

export type InteractionKind = "npc" | "banner" | "checkout" | "counter" | "shelf" | "table";

export type InteractionTarget = {
  id: string;
  kind: InteractionKind;
  zoneId: string;
  title: string;
  x: number;
  y: number;
};

export type ParsedMap = {
  width: number;
  height: number;
  tileSize: number;
  grid: string[][];
  npcTiles: Map<string, MapNpc>;
  spawn: { x: number; y: number };
  getChar: (x: number, y: number) => string;
  isTileBlocked: (x: number, y: number) => boolean;
  getFacingTile: (x: number, y: number, facing: Direction) => { x: number; y: number };
  getInteractionAt: (x: number, y: number) => InteractionTarget | null;
};
