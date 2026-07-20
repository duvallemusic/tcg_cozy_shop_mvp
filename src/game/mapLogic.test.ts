import { describe, expect, it } from "vitest";
import mapJson from "../assets/map.json";
import {
  getFacingTile,
  parseShopMap,
  validateMapData,
} from "../game/mapLogic";
import type { ShopMapData } from "../types/map";

const mapData = mapJson as ShopMapData;

describe("mapLogic", () => {
  it("validates map dimensions", () => {
    expect(() => validateMapData(mapData)).not.toThrow();
    expect(() =>
      validateMapData({ ...mapData, ascii: mapData.ascii.slice(0, 3) })
    ).toThrow(/height mismatch/);
  });

  it("blocks out-of-bounds tiles", () => {
    const parsed = parseShopMap(mapData);
    expect(parsed.isTileBlocked(-1, 0)).toBe(true);
    expect(parsed.isTileBlocked(0, -1)).toBe(true);
    expect(parsed.isTileBlocked(mapData.width, 0)).toBe(true);
    expect(parsed.isTileBlocked(0, mapData.height)).toBe(true);
  });

  it("blocks walls and NPCs", () => {
    const parsed = parseShopMap(mapData);
    expect(parsed.isTileBlocked(0, 0)).toBe(true); // wall
    const npc = mapData.npcs[0];
    expect(parsed.isTileBlocked(npc.x, npc.y)).toBe(true);
  });

  it("computes facing tile", () => {
    expect(getFacingTile(5, 5, "up")).toEqual({ x: 5, y: 4 });
    expect(getFacingTile(5, 5, "down")).toEqual({ x: 5, y: 6 });
    expect(getFacingTile(5, 5, "left")).toEqual({ x: 4, y: 5 });
    expect(getFacingTile(5, 5, "right")).toEqual({ x: 6, y: 5 });
  });

  it("finds interaction on NPC tile", () => {
    const parsed = parseShopMap(mapData);
    const welcome = mapData.npcs.find((n) => n.id === "welcome_bot");
    expect(welcome).toBeTruthy();
    const target = parsed.getInteractionAt(welcome!.x, welcome!.y);
    expect(target?.zoneId).toBe("zone_welcome");
    expect(target?.kind).toBe("npc");
  });

  it("finds banner interaction", () => {
    const parsed = parseShopMap(mapData);
    // A at x=18,y=6
    const target = parsed.getInteractionAt(18, 6);
    expect(target?.kind).toBe("banner");
    expect(target?.zoneId).toBe("banner_event");
  });
});
