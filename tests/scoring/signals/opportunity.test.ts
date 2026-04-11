import { describe, it, expect } from "vitest";
import {
  calculateOpportunity,
  type OpportunityInput,
} from "@/scoring/signals/opportunity";

function base(overrides: Partial<OpportunityInput> = {}): OpportunityInput {
  return {
    momentumScore: 60,
    relativeValueScore: 60,
    ...overrides,
  };
}

describe("calculateOpportunity", () => {
  it("score stays in [0, 100] for normal inputs", () => {
    const r = calculateOpportunity(base());
    expect(r.score).toBeGreaterThanOrEqual(0);
    expect(r.score).toBeLessThanOrEqual(100);
    expect(Number.isNaN(r.score)).toBe(false);
  });

  it("produces 4 factors with weights summing to 1.0", () => {
    const r = calculateOpportunity(base());
    expect(r.factors).toHaveLength(4);
    const weightSum = r.factors.reduce((s, f) => s + f.weight, 0);
    expect(Math.abs(weightSum - 1.0)).toBeLessThan(0.0001);
  });

  it("handles all-zero inputs without NaN", () => {
    const r = calculateOpportunity(
      base({ momentumScore: 0, relativeValueScore: 0 })
    );
    expect(Number.isFinite(r.score)).toBe(true);
    expect(r.score).toBeGreaterThanOrEqual(0);
    expect(r.score).toBeLessThanOrEqual(100);
  });

  it("higher relative value (cheaper) yields higher opportunity", () => {
    const cheap = calculateOpportunity(
      base({ relativeValueScore: 90, momentumScore: 60 })
    );
    const expensive = calculateOpportunity(
      base({ relativeValueScore: 10, momentumScore: 60 })
    );
    expect(cheap.score).toBeGreaterThan(expensive.score);
  });

  it("early_opportunity phase beats overheated phase (same signals)", () => {
    const early = calculateOpportunity(
      base({ momentumScore: 60, relativeValueScore: 70, marketPhase: "early_opportunity" })
    );
    const hot = calculateOpportunity(
      base({ momentumScore: 60, relativeValueScore: 70, marketPhase: "overheated" })
    );
    expect(early.score).toBeGreaterThan(hot.score);
  });

  it("price gap versus benchmark raises undervaluation bonus", () => {
    const gap = calculateOpportunity(
      base({
        avgPricePerSqm: 700,
        benchmarkPricePerSqm: 1000,
      })
    );
    const noGap = calculateOpportunity(
      base({
        avgPricePerSqm: 1000,
        benchmarkPricePerSqm: 1000,
      })
    );
    const gapFactor = gap.factors.find((f) => f.name === "undervaluation")!;
    const noGapFactor = noGap.factors.find((f) => f.name === "undervaluation")!;
    expect(gapFactor.score).toBeGreaterThan(noGapFactor.score);
  });

  it("confidence stays in [0, 1]", () => {
    const r = calculateOpportunity(
      base({
        marketPhase: "stable",
        growthRatePercent: 5,
        avgPricePerSqm: 900,
        benchmarkPricePerSqm: 1000,
        liquidityScore: 60,
        volatilityScore: 70,
      })
    );
    expect(r.confidence).toBeGreaterThanOrEqual(0);
    expect(r.confidence).toBeLessThanOrEqual(1);
  });
});
