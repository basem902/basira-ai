import { describe, it, expect } from "vitest";
import { calculateMomentum, type PricePoint } from "@/scoring/signals/momentum";

function makePoints(prices: number[], startDaysAgo = 90): PricePoint[] {
  const now = Date.now();
  const interval = (startDaysAgo * 24 * 60 * 60 * 1000) / Math.max(1, prices.length - 1);
  return prices.map((price, i) => ({
    date: new Date(now - (startDaysAgo * 24 * 60 * 60 * 1000) + i * interval).toISOString(),
    price,
  }));
}

describe("calculateMomentum", () => {
  it("returns a neutral score of 50 when given empty history", () => {
    const result = calculateMomentum({ priceHistory: [] });
    expect(result.score).toBe(50);
    expect(result.confidence).toBe(0);
    expect(Number.isNaN(result.score)).toBe(false);
  });

  it("returns a neutral score on a single data point", () => {
    const result = calculateMomentum({
      priceHistory: [{ date: new Date().toISOString(), price: 1000 }],
    });
    expect(result.score).toBe(50);
    expect(result.confidence).toBe(0);
  });

  it("returns a neutral score with only two data points (below MIN_DATA_POINTS)", () => {
    const result = calculateMomentum({
      priceHistory: makePoints([1000, 1100], 60),
    });
    expect(result.score).toBe(50);
    expect(result.confidence).toBe(0);
  });

  it("score is always in [0, 100]", () => {
    const cases = [
      makePoints([1000, 1100, 1200, 1300, 1400, 1500]),
      makePoints([1500, 1400, 1300, 1200, 1100, 1000]),
      makePoints([1000, 1000, 1000, 1000, 1000]),
      makePoints([1000, 2000, 500, 3000, 100]),
    ];
    for (const points of cases) {
      const result = calculateMomentum({ priceHistory: points });
      expect(result.score).toBeGreaterThanOrEqual(0);
      expect(result.score).toBeLessThanOrEqual(100);
      expect(Number.isNaN(result.score)).toBe(false);
    }
  });

  it("rising prices score higher than flat prices", () => {
    const rising = calculateMomentum({
      priceHistory: makePoints([1000, 1050, 1100, 1150, 1200, 1250]),
    });
    const flat = calculateMomentum({
      priceHistory: makePoints([1000, 1000, 1000, 1000, 1000, 1000]),
    });
    expect(rising.score).toBeGreaterThan(flat.score);
    expect(rising.rateOfChange).toBeGreaterThan(0);
  });

  it("rising prices score higher than falling prices", () => {
    const rising = calculateMomentum({
      priceHistory: makePoints([1000, 1100, 1200, 1300, 1400, 1500]),
    });
    const falling = calculateMomentum({
      priceHistory: makePoints([1500, 1400, 1300, 1200, 1100, 1000]),
    });
    expect(rising.score).toBeGreaterThan(falling.score);
    expect(rising.rateOfChange).toBeGreaterThan(0);
    expect(falling.rateOfChange).toBeLessThan(0);
  });

  it("handles zero first price without dividing by zero", () => {
    const result = calculateMomentum({
      priceHistory: makePoints([0, 100, 200, 300, 400]),
    });
    expect(Number.isFinite(result.score)).toBe(true);
    expect(Number.isNaN(result.score)).toBe(false);
    expect(result.score).toBeGreaterThanOrEqual(0);
    expect(result.score).toBeLessThanOrEqual(100);
  });

  it("confidence lies in [0, 1]", () => {
    const result = calculateMomentum({
      priceHistory: makePoints([1000, 1050, 1100, 1150, 1200]),
    });
    expect(result.confidence).toBeGreaterThanOrEqual(0);
    expect(result.confidence).toBeLessThanOrEqual(1);
  });

  it("accepts unsorted history and produces a stable result", () => {
    const sorted = makePoints([1000, 1100, 1200, 1300, 1400]);
    const shuffled = [sorted[2], sorted[0], sorted[4], sorted[1], sorted[3]];
    const a = calculateMomentum({ priceHistory: sorted });
    const b = calculateMomentum({ priceHistory: shuffled });
    expect(a.score).toBe(b.score);
    expect(a.rateOfChange).toBe(b.rateOfChange);
  });
});
