import { describe, expect, it } from "vitest";
import { CatalogService, zoneToCategory } from "./CatalogService";

describe("CatalogService", () => {
  it("maps zones to categories", () => {
    expect(zoneToCategory("zone_sealed")).toBe("sealed");
    expect(zoneToCategory("zone_singles")).toBe("singles");
    expect(zoneToCategory("zone_welcome")).toBeNull();
  });

  it("normalizes invalid payloads via failed fetch fallback", async () => {
    const service = new CatalogService();
    const originalFetch = globalThis.fetch;
    globalThis.fetch = async () => {
      throw new Error("offline");
    };
    const catalog = await service.load("./catalog.json");
    globalThis.fetch = originalFetch;
    expect(catalog.products).toEqual([]);
    expect(service.getError()).toContain("offline");
  });

  it("loads a valid catalog payload", async () => {
    const service = new CatalogService();
    const originalFetch = globalThis.fetch;
    globalThis.fetch = async () =>
      new Response(
        JSON.stringify({
          version: 2,
          currency: "BRL",
          brand: "Cozy Spiral TCG",
          products: [
            {
              sku: "cs-1",
              name: "Pack",
              category: "sealed",
              price: 10,
              description: "d",
              image: "x.svg",
              stock: 2,
            },
          ],
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      );
    const catalog = await service.load();
    globalThis.fetch = originalFetch;
    expect(catalog.products).toHaveLength(1);
    expect(service.bySku("cs-1")?.name).toBe("Pack");
    expect(service.byCategory("sealed")).toHaveLength(1);
  });
});
