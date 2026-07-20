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
      }).items
    ).toHaveLength(1);
    expect(
      validateCart({
        items: [{ sku: "a", name: "A", price: 10, qty: 0 }],
      }).items
    ).toHaveLength(0);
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
    cart.addProduct(sampleProduct({ sku: "p1" }), 2);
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

  it("persists across instances", () => {
    cart.addProduct(sampleProduct({ sku: "p1", price: 5 }), 2);
    const raw = storage.getItem(CART_STORAGE_KEY);
    expect(raw).toBeTruthy();
    const again = new CartService(storage);
    expect(again.count()).toBe(2);
    expect(again.total()).toBe(10);
  });

  it("clears cart", () => {
    cart.addProduct(sampleProduct(), 1);
    cart.clear();
    expect(cart.count()).toBe(0);
  });
});
