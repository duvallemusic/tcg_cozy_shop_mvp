import { CART_MAX_QTY, CART_STORAGE_KEY, type Cart, type CartItem } from "../types/cart";
import type { Product } from "../types/catalog";
import { appEvents } from "../events/appEvents";

function createFallbackStorage(): Storage {
  const data = new Map<string, string>();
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

function getDefaultStorage(): Storage {
  try {
    const storage = globalThis.localStorage;
    if (storage && typeof storage.getItem === "function") {
      return storage;
    }
  } catch {
    // unavailable in this runtime
  }
  return createFallbackStorage();
}

function isCartItem(value: unknown): value is CartItem & { maxStock?: number } {
  if (!value || typeof value !== "object") return false;
  const item = value as Record<string, unknown>;
  return (
    typeof item.sku === "string" &&
    typeof item.name === "string" &&
    typeof item.price === "number" &&
    Number.isFinite(item.price) &&
    typeof item.qty === "number" &&
    Number.isFinite(item.qty)
  );
}

function resolveMaxStock(entry: Record<string, unknown>): number {
  if (typeof entry.maxStock === "number" && Number.isFinite(entry.maxStock)) {
    return Math.max(0, Math.min(CART_MAX_QTY, Math.floor(entry.maxStock)));
  }
  return CART_MAX_QTY;
}

export type AddProductResult = {
  cart: Cart;
  addedQty: number;
};

export function validateCart(raw: unknown): Cart {
  if (!raw || typeof raw !== "object") return { items: [] };
  const maybe = raw as { items?: unknown };
  if (!Array.isArray(maybe.items)) return { items: [] };

  const items: CartItem[] = [];
  for (const entry of maybe.items) {
    if (!isCartItem(entry)) continue;
    const record = entry as unknown as Record<string, unknown>;
    const maxStock = resolveMaxStock(record);
    const qty = Math.max(0, Math.min(CART_MAX_QTY, maxStock, Math.floor(entry.qty)));
    if (qty <= 0) continue;
    items.push({
      sku: entry.sku,
      name: entry.name,
      price: Math.max(0, entry.price),
      qty,
      maxStock,
      image: typeof entry.image === "string" ? entry.image : undefined,
    });
  }
  return { items };
}

export function cartCount(cart: Cart): number {
  return cart.items.reduce((acc, item) => acc + item.qty, 0);
}

export function cartTotal(cart: Cart): number {
  return cart.items.reduce((acc, item) => acc + item.price * item.qty, 0);
}

export function itemSubtotal(item: CartItem): number {
  return item.price * item.qty;
}

export class CartService {
  private cart: Cart;
  private storage: Storage;

  constructor(storage?: Storage) {
    this.storage = storage ?? getDefaultStorage();
    this.cart = this.read();
  }

  getCart(): Cart {
    return { items: this.cart.items.map((item) => ({ ...item })) };
  }

  private read(): Cart {
    try {
      const raw = this.storage.getItem(CART_STORAGE_KEY);
      if (!raw) return { items: [] };
      return validateCart(JSON.parse(raw) as unknown);
    } catch {
      return { items: [] };
    }
  }

  private persist(): void {
    this.storage.setItem(CART_STORAGE_KEY, JSON.stringify(this.cart));
    const count = cartCount(this.cart);
    const total = cartTotal(this.cart);
    appEvents.emit("cart-changed", { count, total });
    appEvents.emit("game-to-ui", { type: "cart-updated", count, total });
  }

  addProduct(product: Product, qty = 1): AddProductResult {
    const maxStock = Math.max(0, Math.floor(product.stock));
    if (maxStock <= 0) {
      return { cart: this.getCart(), addedQty: 0 };
    }

    const requested = Math.max(1, Math.floor(qty));
    const existing = this.cart.items.find((item) => item.sku === product.sku);
    const before = existing?.qty ?? 0;
    const nextQty = Math.min(CART_MAX_QTY, maxStock, before + requested);

    if (existing) {
      existing.qty = nextQty;
      existing.maxStock = maxStock;
      existing.name = product.name;
      existing.price = product.price;
      existing.image = product.image;
    } else if (nextQty > 0) {
      this.cart.items.push({
        sku: product.sku,
        name: product.name,
        price: product.price,
        qty: nextQty,
        maxStock,
        image: product.image,
      });
    }

    this.cart.items = this.cart.items.filter((item) => item.qty > 0);
    this.persist();
    return { cart: this.getCart(), addedQty: Math.max(0, nextQty - before) };
  }

  setQty(sku: string, qty: number): Cart {
    const item = this.cart.items.find((entry) => entry.sku === sku);
    if (!item) return this.getCart();
    const next = Math.max(0, Math.min(CART_MAX_QTY, item.maxStock, Math.floor(qty)));
    if (next <= 0) {
      this.cart.items = this.cart.items.filter((entry) => entry.sku !== sku);
    } else {
      item.qty = next;
    }
    this.persist();
    return this.getCart();
  }

  increment(sku: string, by = 1): Cart {
    const item = this.cart.items.find((entry) => entry.sku === sku);
    if (!item) return this.getCart();
    return this.setQty(sku, item.qty + by);
  }

  decrement(sku: string, by = 1): Cart {
    const item = this.cart.items.find((entry) => entry.sku === sku);
    if (!item) return this.getCart();
    return this.setQty(sku, item.qty - by);
  }

  remove(sku: string): Cart {
    this.cart.items = this.cart.items.filter((entry) => entry.sku !== sku);
    this.persist();
    return this.getCart();
  }

  clear(): Cart {
    this.cart = { items: [] };
    this.persist();
    return this.getCart();
  }

  count(): number {
    return cartCount(this.cart);
  }

  total(): number {
    return cartTotal(this.cart);
  }
}

export const cartService = new CartService();
