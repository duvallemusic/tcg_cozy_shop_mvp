export type CartItem = {
  sku: string;
  name: string;
  price: number;
  qty: number;
  maxStock: number;
  image?: string;
};

export type Cart = {
  items: CartItem[];
};

export const CART_STORAGE_KEY = "tcg_cart_v1";
export const CART_MAX_QTY = 99;
