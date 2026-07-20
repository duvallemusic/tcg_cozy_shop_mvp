import { describe, expect, it } from "vitest";
import { estimateCardValue, findPricingCard } from "./PricingService";

describe("PricingService", () => {
  it("finds cards by code and name", () => {
    expect(findPricingCard("CS-001")?.name).toBe("Lumina Fox");
    expect(findPricingCard("lumina")?.code).toBe("CS-001");
    expect(findPricingCard("unknown-xyz")).toBeUndefined();
  });

  it("estimates deterministically with condition multipliers", () => {
    const nm = estimateCardValue("CS-001", "NM", 2);
    const lp = estimateCardValue("CS-001", "LP", 2);
    expect(nm.found).toBe(true);
    expect(lp.found).toBe(true);
    if (nm.found && lp.found) {
      expect(nm.unit).toBe(42.5);
      expect(nm.total).toBe(85);
      expect(lp.unit).toBe(36.13);
      expect(lp.total).toBe(72.26);
    }
  });

  it("reports missing cards", () => {
    const miss = estimateCardValue("Nope", "NM", 1);
    expect(miss.found).toBe(false);
  });
});
