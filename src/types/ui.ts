import type { Product } from "./catalog";

export type MenuItem = {
  id: string;
  title: string;
  desc?: string;
  badge?: string;
  disabled?: boolean;
};

export type MenuScreen =
  | {
      kind: "list";
      title: string;
      flavor?: string;
      items: MenuItem[];
    }
  | {
      kind: "product-detail";
      title: string;
      product: Product;
      qty: number;
    }
  | {
      kind: "pricing";
      title: string;
    }
  | {
      kind: "cart";
      title: string;
      flavor?: string;
      items: MenuItem[];
    }
  | {
      kind: "message";
      title: string;
      flavor: string;
      items: MenuItem[];
    };

export type AppMode = "unset" | "game" | "catalog";
