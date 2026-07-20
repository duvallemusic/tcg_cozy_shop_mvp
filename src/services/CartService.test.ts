import { beforeEach, describe, expect, it } from "vitest";
import {
  CartService,
  cartCount,
  cartTotal,
  validateCart,
} from "../services/CartService";
import { CART_STORAGE_KEY } from "../types/cart";
import { createMemoryStorage, sampleProduct } from "../test/helpers";

describe("CartService", () => {
  let storage: Storage;
  let cart: CartService;

  beforeEach(() => {
    storage = createMemoryStorage();
    cart = new CartService(storage);
  });

  it("validates corrupt saved cart", () => {
    expect(validateCart(null).items).toEqual([]);
    expect(validateCart({ items: [{ sku: 1 }] }).items).toEqual([]);
    expect(
      validateCart({
        items: [{ sku: "a", name: "A", price: 10, qty: 2 }],
      }).items[0]?.maxStock
    ).toBe(99);
    expect(
      validateCart({
        items: [{ sku: "a", name: "A", price: 10, qty: 0 }],
      }).items
    ).toHaveLength(0);
    expect(
      validateCart({
        items: [{ sku: "a", name: "A", price: 10, qty: 9, maxStock: 3 }],
      }).items[0]?.qty
    ).toBe(3);
  });

  it("adds products and totals", () => {
    cart.addProduct(sampleProduct({ sku: "p1", price: 10 }), 2);
    cart.addProduct(sampleProduct({ sku: "p1", price: 10 }), 1);
    expect(cart.count()).toBe(3);
    expect(cart.total()).toBe(30);
    expect(cartCount(cart.getCart())).toBe(3);
    expect(cartTotal(cart.getCart())).toBe(30);
  });

  it("increments, decrements and removes", () => {
    cart.addProduct(sampleProduct({ sku: "p1", stock: 20 }), 2);
    cart.increment("p1");
    expect(cart.getCart().items[0].qty).toBe(3);
    cart.decrement("p1");
    expect(cart.getCart().items[0].qty).toBe(2);
    cart.decrement("p1");
    cart.decrement("p1");
    expect(cart.getCart().items).toHaveLength(0);
    cart.addProduct(sampleProduct({ sku: "p2" }), 1);
    cart.remove("p2");
    expect(cart.getCart().items).toHaveLength(0);
  });

  it("does not exceed stock via increment", () => {
    const result = cart.addProduct(sampleProduct({ sku: "p1", stock: 3 }), 3);
    expect(result.addedQty).toBe(3);
    cart.increment("p1");
    cart.increment("p1");
    expect(cart.getCart().items[0].qty).toBe(3);
    expect(cart.getCart().items[0].maxStock).toBe(3);
  });

  it("rejects zero-stock products", () => {
    const result = cart.addProduct(sampleProduct({ sku: "gone", stock: 0 }), 1);
    expect(result.addedQty).toBe(0);
    expect(cart.count()).toBe(0);
  });

  it("persists across instances", () => {
    cart.addProduct(sampleProduct({ sku: "p1", price: 5 }), 2);
    const raw = storage.getItem(CART_STORAGE_KEY);
    expect(raw).toBeTruthy();
    const again = new CartService(storage);
    expect(again.count()).toBe(2);
    expect(again.total()).toBe(10);
    expect(again.getCart().items[0].maxStock).toBe(20);
  });

  it("clears cart", () => {
    cart.addProduct(sampleProduct(), 1);
    cart.clear();
    expect(cart.count()).toBe(0);
  });
});
