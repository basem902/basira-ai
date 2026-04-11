import { describe, it, expect } from "vitest";
import { calculateRisk, type RiskInput } from "@/scoring/signals/risk";

function base(overrides: Partial<RiskInput> = {}): RiskInput {
  return {
    volatilityScore: 60,
    liquidityScore: 60,
    priceChangePercent: 3,
    ...overrides,
  };
}

describe("calculateRisk", () => {
  it("score stays in [0, 100] for normal inputs", () => {
    const r = calculateRisk(base());
    expect(r.score).toBeGreaterThanOrEqual(0);
    expect(r.score).toBeLessThanOrEqual(100);
    expect(Number.isNaN(r.score)).toBe(false);
  });

  it("produces 5 factors with weights that sum to 1.0", () => {
    const r = calculateRisk(base());
    expect(r.factors).toHaveLength(5);
    const weightSum = r.factors.reduce((s, f) => s + f.weight, 0);
    expect(Math.abs(weightSum - 1.0)).toBeLessThan(0.0001);
  });

  it("low stability + low liquidity yields higher risk than high stability + high liquidity", () => {
    const risky = calculateRisk(
      base({ volatilityScore: 10, liquidityScore: 10, priceChangePercent: -15 })
    );
    const safe = calculateRisk(
      base({ volatilityScore: 90, liquidityScore: 90, priceChangePercent: 3 })
    );
    expect(risky.score).toBeGreaterThan(safe.score);
  });

  it("sharp price drop raises risk relative to stable prices", () => {
    const drop = calculateRisk(base({ priceChangePercent: -20 }));
    const stable = calculateRisk(base({ priceChangePercent: 2 }));
    expect(drop.score).toBeGreaterThan(stable.score);
  });

  it("bubble-like sharp increase raises risk relative to modest increase", () => {
    const bubble = calculateRisk(base({ priceChangePercent: 35 }));
    const modest = calculateRisk(base({ priceChangePercent: 5 }));
    expect(bubble.score).toBeGreaterThan(modest.score);
  });

  it("overheated phase produces higher risk than stable phase", () => {
    const hot = calculateRisk(base({ marketPhase: "overheated" }));
    const calm = calculateRisk(base({ marketPhase: "stable" }));
    expect(hot.score).toBeGreaterThan(calm.score);
  });

  it("handles zero volatility and liquidity without NaN", () => {
    const r = calculateRisk(
      base({ volatilityScore: 0, liquidityScore: 0, priceChangePercent: 0 })
    );
    expect(Number.isFinite(r.score)).toBe(true);
    expect(r.score).toBeGreaterThanOrEqual(0);
    expect(r.score).toBeLessThanOrEqual(100);
  });

  it("confidence stays in [0, 1]", () => {
    const r = calculateRisk(
      base({
        marketPhase: "stable",
        transactionCount: 25,
        coefficientOfVariation: 0.1,
      })
    );
    expect(r.confidence).toBeGreaterThanOrEqual(0);
    expect(r.confidence).toBeLessThanOrEqual(1);
  });

  it("data quality risk is higher when transaction count is low", () => {
    const few = calculateRisk(base({ transactionCount: 2 }));
    const many = calculateRisk(base({ transactionCount: 50 }));
    const fewDataFactor = few.factors.find((f) => f.name === "dataQuality");
    const manyDataFactor = many.factors.find((f) => f.name === "dataQuality");
    expect(fewDataFactor!.score).toBeGreaterThan(manyDataFactor!.score);
  });
});
