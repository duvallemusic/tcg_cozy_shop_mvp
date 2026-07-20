export type ProductCategory = "sealed" | "singles" | "accessories" | "toys";

export type CardCondition = "NM" | "LP" | "MP" | "HP";

export type Product = {
  sku: string;
  name: string;
  category: ProductCategory;
  price: number;
  description: string;
  image: string;
  stock: number;
  collection?: string;
  rarity?: string;
  condition?: CardCondition;
  tags?: string[];
};

export type Catalog = {
  version: number;
  currency: "BRL";
  brand: string;
  products: Product[];
};
