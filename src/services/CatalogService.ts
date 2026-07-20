import type { Catalog, Product, ProductCategory } from "../types/catalog";

const EMPTY: Catalog = {
  version: 0,
  currency: "BRL",
  brand: "Cozy Spiral TCG",
  products: [],
};

function isProduct(value: unknown): value is Product {
  if (!value || typeof value !== "object") return false;
  const p = value as Record<string, unknown>;
  return (
    typeof p.sku === "string" &&
    typeof p.name === "string" &&
    typeof p.category === "string" &&
    typeof p.price === "number" &&
    typeof p.description === "string" &&
    typeof p.image === "string" &&
    typeof p.stock === "number"
  );
}

function normalizeCatalog(raw: unknown): Catalog {
  if (!raw || typeof raw !== "object") return EMPTY;
  const data = raw as Record<string, unknown>;
  const products = Array.isArray(data.products)
    ? data.products.filter(isProduct)
    : [];
  return {
    version: typeof data.version === "number" ? data.version : 0,
    currency: "BRL",
    brand: typeof data.brand === "string" ? data.brand : "Cozy Spiral TCG",
    products,
  };
}

export class CatalogService {
  private catalog: Catalog | null = null;
  private error: string | null = null;

  async load(url = "./catalog.json"): Promise<Catalog> {
    try {
      const res = await fetch(url, { cache: "no-store" });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const json: unknown = await res.json();
      this.catalog = normalizeCatalog(json);
      this.error = null;
      return this.catalog;
    } catch (err) {
      this.error = err instanceof Error ? err.message : "Falha ao carregar catálogo";
      this.catalog = EMPTY;
      return this.catalog;
    }
  }

  getCatalog(): Catalog {
    return this.catalog ?? EMPTY;
  }

  getError(): string | null {
    return this.error;
  }

  byCategory(category: ProductCategory): Product[] {
    return this.getCatalog().products.filter((p) => p.category === category);
  }

  bySku(sku: string): Product | undefined {
    return this.getCatalog().products.find((p) => p.sku === sku);
  }

  all(): Product[] {
    return [...this.getCatalog().products];
  }
}

export const catalogService = new CatalogService();

export function zoneToCategory(zoneId: string): ProductCategory | null {
  switch (zoneId) {
    case "zone_sealed":
      return "sealed";
    case "zone_singles":
      return "singles";
    case "zone_accessories":
      return "accessories";
    case "zone_toys":
      return "toys";
    default:
      return null;
  }
}
