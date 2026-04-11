import { describe, it, expect } from "vitest";
import { calculateVolatility } from "@/scoring/signals/volatility";

describe("calculateVolatility", () => {
  it("returns neutral 50 for empty input", () => {
    const result = calculateVolatility({ prices: [] });
    expect(result.score).toBe(50);
    expect(result.confidence).toBe(0);
    expect(Number.isNaN(result.score)).toBe(false);
  });

  it("returns neutral when fewer than MIN_DATA_POINTS", () => {
    const result = calculateVolatility({ prices: [1000, 1100] });
    expect(result.score).toBe(50);
    expect(result.confidence).toBe(0);
  });

  it("score stays in [0, 100] for various inputs", () => {
    const cases: number[][] = [
      [1000, 1000, 1000, 1000, 1000],
      [1000, 1010, 1005, 995, 1002],
      [1000, 2000, 500, 3000, 100],
      [100, 100, 100, 10000],
    ];
    for (const prices of cases) {
      const r = calculateVolatility({ prices });
      expect(r.score).toBeGreaterThanOrEqual(0);
      expect(r.score).toBeLessThanOrEqual(100);
      expect(Number.isNaN(r.score)).toBe(false);
    }
  });

  it("flat prices receive a very high stability score (>= 90)", () => {
    const r = calculateVolatility({
      prices: [1000, 1000, 1000, 1000, 1000, 1000],
    });
    expect(r.score).toBeGreaterThanOrEqual(90);
    expect(r.coefficientOfVariation).toBe(0);
  });

  it("stable prices score higher than highly volatile prices", () => {
    const stable = calculateVolatility({
      prices: [1000, 1010, 995, 1005, 998, 1002],
    });
    const volatile = calculateVolatility({
      prices: [1000, 2000, 400, 3000, 200, 1500],
    });
    expect(stable.score).toBeGreaterThan(volatile.score);
    expect(stable.coefficientOfVariation).toBeLessThan(
      volatile.coefficientOfVariation
    );
  });

  it("filters out zero and negative prices without NaN", () => {
    const r = calculateVolatility({
      prices: [1000, 1010, 0, 1005, -50, 1002, 998],
    });
    expect(Number.isFinite(r.score)).toBe(true);
    expect(Number.isFinite(r.coefficientOfVariation)).toBe(true);
  });

  it("returns neutral when all prices are zero", () => {
    const r = calculateVolatility({ prices: [0, 0, 0, 0, 0] });
    // After filtering zeros, too few remain -> neutral fallback
    expect(r.score).toBe(50);
    expect(r.confidence).toBe(0);
  });

  it("confidence stays in [0, 1]", () => {
    const r = calculateVolatility({
      prices: [1000, 1010, 995, 1005, 998, 1002, 1003, 997],
    });
    expect(r.confidence).toBeGreaterThanOrEqual(0);
    expect(r.confidence).toBeLessThanOrEqual(1);
  });
});
