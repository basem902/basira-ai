import { describe, it, expect } from "vitest";
import {
  SCORING_WEIGHTS,
  validateWeights,
  weightsAreValid,
  createCustomWeights,
  createRebalancedWeights,
  createEqualWeights,
} from "@/scoring/weights";
import type { ScoringWeights } from "@/types/scoring";

describe("SCORING_WEIGHTS", () => {
  it("sums to 1.0 within epsilon", () => {
    const sum = Object.values(SCORING_WEIGHTS).reduce((s, v) => s + v, 0);
    expect(Math.abs(sum - 1.0)).toBeLessThan(0.0001);
  });

  it("contains all 8 required categories", () => {
    const keys = Object.keys(SCORING_WEIGHTS);
    expect(keys).toHaveLength(8);
    expect(keys).toEqual(
      expect.arrayContaining([
        "momentum",
        "liquidity",
        "medianPriceMovement",
        "avgPriceMovement",
        "volatility",
        "consistency",
        "relativeValue",
        "riskIndicators",
      ])
    );
  });

  it("is frozen", () => {
    expect(Object.isFrozen(SCORING_WEIGHTS)).toBe(true);
  });
});

describe("validateWeights", () => {
  it("accepts the default weights", () => {
    const result = validateWeights(SCORING_WEIGHTS);
    expect(result.valid).toBe(true);
    expect(result.errors).toEqual([]);
    expect(Math.abs(result.sum - 1.0)).toBeLessThan(0.0001);
  });

  it("rejects weights that don't sum to 1.0", () => {
    const bad: ScoringWeights = {
      momentum: 0.5,
      liquidity: 0.5,
      medianPriceMovement: 0.5,
      avgPriceMovement: 0.5,
      volatility: 0.5,
      consistency: 0.5,
      relativeValue: 0.5,
      riskIndicators: 0.5,
    };
    const result = validateWeights(bad);
    expect(result.valid).toBe(false);
    expect(result.sum).toBeCloseTo(4.0, 4);
    expect(result.errors.length).toBeGreaterThan(0);
  });

  it("rejects negative weights", () => {
    const bad: ScoringWeights = {
      ...SCORING_WEIGHTS,
      momentum: -0.2,
      liquidity: 0.35,
    };
    const result = validateWeights(bad);
    expect(result.valid).toBe(false);
    expect(result.errors.some((e) => e.includes("momentum"))).toBe(true);
  });

  it("rejects NaN values", () => {
    const bad = { ...SCORING_WEIGHTS, momentum: Number.NaN } as ScoringWeights;
    const result = validateWeights(bad);
    expect(result.valid).toBe(false);
  });

  it("weightsAreValid matches validateWeights.valid", () => {
    expect(weightsAreValid(SCORING_WEIGHTS)).toBe(true);
    const bad = { ...SCORING_WEIGHTS, momentum: 0.5 };
    expect(weightsAreValid(bad)).toBe(false);
  });
});

describe("createCustomWeights", () => {
  it("throws when the merged weights do not sum to 1.0", () => {
    expect(() => createCustomWeights({ momentum: 0.5 })).toThrow();
  });

  it("returns merged weights when the sum is valid", () => {
    // swap 0.05 between momentum and liquidity
    const custom = createCustomWeights({ momentum: 0.25, liquidity: 0.10 });
    expect(custom.momentum).toBe(0.25);
    expect(custom.liquidity).toBe(0.10);
    const sum = Object.values(custom).reduce((s, v) => s + v, 0);
    expect(Math.abs(sum - 1.0)).toBeLessThan(0.0001);
  });
});

describe("createRebalancedWeights", () => {
  it("produces weights that sum to 1.0", () => {
    const rebalanced = createRebalancedWeights({ momentum: 0.40 });
    const sum = Object.values(rebalanced).reduce((s, v) => s + v, 0);
    expect(Math.abs(sum - 1.0)).toBeLessThan(0.0001);
    expect(rebalanced.momentum).toBe(0.40);
  });

  it("throws when pinned weights exceed 1.0", () => {
    expect(() =>
      createRebalancedWeights({ momentum: 0.6, liquidity: 0.5 })
    ).toThrow();
  });
});

describe("createEqualWeights", () => {
  it("produces 8 equal weights summing to 1.0", () => {
    const eq = createEqualWeights();
    const values = Object.values(eq);
    expect(values).toHaveLength(8);
    const sum = values.reduce((s, v) => s + v, 0);
    expect(Math.abs(sum - 1.0)).toBeLessThan(0.0001);
    for (const v of values) {
      expect(v).toBeCloseTo(0.125, 6);
    }
  });
});
