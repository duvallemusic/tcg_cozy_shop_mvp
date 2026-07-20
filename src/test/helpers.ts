import type { Cart, CartItem } from "../types/cart";
import type { Product } from "../types/catalog";

export function createMemoryStorage(initial: Record<string, string> = {}): Storage {
  const data = new Map<string, string>(Object.entries(initial));
  return {
    get length() {
      return data.size;
    },
    clear() {
      data.clear();
    },
    getItem(key: string) {
      return data.has(key) ? data.get(key)! : null;
    },
    setItem(key: string, value: string) {
      data.set(key, String(value));
    },
    removeItem(key: string) {
      data.delete(key);
    },
    key(index: number) {
      return [...data.keys()][index] ?? null;
    },
  };
}

export function sampleProduct(overrides: Partial<Product> = {}): Product {
  return {
    sku: "cs-test",
    name: "Test Pack",
    category: "sealed",
    price: 10,
    description: "desc",
    image: "imgs/products/booster.svg",
    stock: 20,
    ...overrides,
  };
}

export function sampleCart(items: CartItem[]): Cart {
  return { items };
}
