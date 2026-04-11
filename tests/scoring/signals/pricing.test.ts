import { describe, it, expect } from "vitest";
import {
  calculatePricing,
  type PriceDataPoint,
} from "@/scoring/signals/pricing";

function makePoints(prices: number[], spanDays = 90): PriceDataPoint[] {
  const now = Date.now();
  const step = (spanDays * 24 * 60 * 60 * 1000) / Math.max(1, prices.length - 1);
  return prices.map((pricePerSqm, i) => ({
    date: new Date(now - spanDays * 24 * 60 * 60 * 1000 + i * step).toISOString(),
    pricePerSqm,
    areaSqm: 300,
  }));
}

describe("calculatePricing", () => {
  it("returns neutral 50/50 for empty history", () => {
    const result = calculatePricing({ priceHistory: [] });
    expect(result.medianScore).toBe(50);
    expect(result.avgScore).toBe(50);
    expect(result.confidence).toBe(0);
    expect(Number.isNaN(result.medianScore)).toBe(false);
  });

  it("returns neutral for a single data point", () => {
    const result = calculatePricing({
      priceHistory: makePoints([1000]),
    });
    expect(result.medianScore).toBe(50);
    expect(result.avgScore).toBe(50);
  });

  it("medianScore and avgScore stay in [0, 100] for various inputs", () => {
    const cases = [
      makePoints([1000, 1100, 1200, 1300, 1400, 1500]),
      makePoints([1500, 1400, 1300, 1200, 1100, 1000]),
      makePoints([1000, 1000, 1000, 1000, 1000]),
      makePoints([100, 10000, 50, 5000, 200]),
    ];
    for (const points of cases) {
      const r = calculatePricing({ priceHistory: points });
      expect(r.medianScore).toBeGreaterThanOrEqual(0);
      expect(r.medianScore).toBeLessThanOrEqual(100);
      expect(r.avgScore).toBeGreaterThanOrEqual(0);
      expect(r.avgScore).toBeLessThanOrEqual(100);
    }
  });

  it("rising prices produce higher score than falling prices", () => {
    const rising = calculatePricing({
      priceHistory: makePoints([1000, 1100, 1200, 1300, 1400, 1500]),
    });
    const falling = calculatePricing({
      priceHistory: makePoints([1500, 1400, 1300, 1200, 1100, 1000]),
    });
    expect(rising.medianScore).toBeGreaterThan(falling.medianScore);
    expect(rising.avgScore).toBeGreaterThan(falling.avgScore);
    expect(rising.median.changePercent).toBeGreaterThan(0);
    expect(falling.median.changePercent).toBeLessThan(0);
  });

  it("flat prices produce a score at or near 50 (neutral)", () => {
    const flat = calculatePricing({
      priceHistory: makePoints([1000, 1000, 1000, 1000, 1000, 1000]),
    });
    expect(flat.medianScore).toBe(50);
    expect(flat.avgScore).toBe(50);
    expect(flat.median.changePercent).toBe(0);
    expect(flat.avg.changePercent).toBe(0);
  });

  it("handles a zero first price without NaN", () => {
    const result = calculatePricing({
      priceHistory: makePoints([0, 100, 200, 300, 400]),
    });
    expect(Number.isFinite(result.medianScore)).toBe(true);
    expect(Number.isFinite(result.avgScore)).toBe(true);
  });

  it("confidence stays in [0, 1]", () => {
    const r = calculatePricing({
      priceHistory: makePoints([1000, 1100, 1200, 1300, 1400, 1500]),
    });
    expect(r.confidence).toBeGreaterThanOrEqual(0);
    expect(r.confidence).toBeLessThanOrEqual(1);
  });
});
