export type PricingCard = {
  code: string;
  name: string;
  collection: string;
  basePrice: number;
  rarity: string;
};

export type CardCondition = "NM" | "LP" | "MP" | "HP";

export const CONDITION_MULTIPLIER: Record<CardCondition, number> = {
  NM: 1,
  LP: 0.85,
  MP: 0.65,
  HP: 0.45,
};

/** Banco fictício de cartas — marca inventada Cozy Spiral TCG. */
export const PRICING_CARDS: PricingCard[] = [
  { code: "CS-001", name: "Lumina Fox", collection: "Dawn Spiral", basePrice: 42.5, rarity: "Rare" },
  { code: "CS-014", name: "Moss Guardian", collection: "Dawn Spiral", basePrice: 18.9, rarity: "Uncommon" },
  { code: "CS-027", name: "Tide Courier", collection: "Harbor Lights", basePrice: 65.0, rarity: "Ultra" },
  { code: "CS-033", name: "Ember Finch", collection: "Harbor Lights", basePrice: 12.5, rarity: "Common" },
  { code: "CS-041", name: "Cloud Weaver", collection: "Sky Market", basePrice: 89.9, rarity: "Secret" },
  { code: "CS-055", name: "Parcel Owl", collection: "Sky Market", basePrice: 27.0, rarity: "Rare" },
  { code: "CS-062", name: "Lantern Beetle", collection: "Night Bazaar", basePrice: 9.9, rarity: "Common" },
  { code: "CS-078", name: "Velvet Drake", collection: "Night Bazaar", basePrice: 120.0, rarity: "Ultra" },
];

export type PricingResult =
  | {
      found: true;
      card: PricingCard;
      condition: CardCondition;
      qty: number;
      unit: number;
      total: number;
      multiplier: number;
    }
  | {
      found: false;
      query: string;
    };

export function normalizeCondition(raw: string): CardCondition {
  const value = raw.trim().toUpperCase();
  if (value === "NM" || value === "LP" || value === "MP" || value === "HP") return value;
  return "NM";
}

export function findPricingCard(query: string): PricingCard | undefined {
  const q = query.trim().toLowerCase();
  if (!q) return undefined;
  return PRICING_CARDS.find(
    (card) =>
      card.code.toLowerCase() === q ||
      card.name.toLowerCase() === q ||
      card.name.toLowerCase().includes(q) ||
      card.code.toLowerCase().includes(q)
  );
}

export function estimateCardValue(
  query: string,
  conditionRaw: string,
  qtyRaw: string | number
): PricingResult {
  const card = findPricingCard(query);
  if (!card) {
    return { found: false, query: query.trim() || "(vazio)" };
  }
  const condition = normalizeCondition(conditionRaw);
  const qty = Math.max(1, Math.min(99, Math.floor(Number(qtyRaw) || 1)));
  const multiplier = CONDITION_MULTIPLIER[condition];
  const unit = Math.round(card.basePrice * multiplier * 100) / 100;
  const total = Math.round(unit * qty * 100) / 100;
  return { found: true, card, condition, qty, unit, total, multiplier };
}
