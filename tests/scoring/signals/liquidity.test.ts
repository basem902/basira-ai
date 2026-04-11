import { describe, it, expect } from "vitest";
import {
  calculateLiquidity,
  type LiquidityInput,
} from "@/scoring/signals/liquidity";

function baseInput(overrides: Partial<LiquidityInput> = {}): LiquidityInput {
  return {
    transactionCount: 20,
    totalVolume: 10_000_000,
    avgDaysOnMarket: 60,
    benchmarkTransactionCount: 20,
    benchmarkVolume: 10_000_000,
    benchmarkDaysOnMarket: 60,
    periodDays: 90,
    ...overrides,
  };
}

describe("calculateLiquidity", () => {
  it("score stays in [0, 100] for normal input", () => {
    const result = calculateLiquidity(baseInput());
    expect(result.score).toBeGreaterThanOrEqual(0);
    expect(result.score).toBeLessThanOrEqual(100);
  });

  it("returns score 0 when periodDays <= 0 (invalid input)", () => {
    const result = calculateLiquidity(baseInput({ periodDays: 0 }));
    expect(result.score).toBe(0);
    expect(result.confidence).toBe(0);
    expect(Number.isNaN(result.score)).toBe(false);
  });

  it("handles zero transactions without NaN", () => {
    const result = calculateLiquidity(
      baseInput({ transactionCount: 0, totalVolume: 0 })
    );
    expect(Number.isNaN(result.score)).toBe(false);
    expect(result.score).toBeGreaterThanOrEqual(0);
    expect(result.score).toBeLessThanOrEqual(100);
  });

  it("handles zero benchmark (no divide by zero)", () => {
    const result = calculateLiquidity(
      baseInput({
        benchmarkTransactionCount: 0,
        benchmarkVolume: 0,
        benchmarkDaysOnMarket: 0,
      })
    );
    expect(Number.isFinite(result.score)).toBe(true);
    expect(result.score).toBeGreaterThanOrEqual(0);
    expect(result.score).toBeLessThanOrEqual(100);
  });

  it("higher transaction count beats a much lower one (same benchmark)", () => {
    const high = calculateLiquidity(
      baseInput({ transactionCount: 60, totalVolume: 30_000_000, avgDaysOnMarket: 20 })
    );
    const low = calculateLiquidity(
      baseInput({ transactionCount: 3, totalVolume: 1_000_000, avgDaysOnMarket: 200 })
    );
    expect(high.score).toBeGreaterThan(low.score);
  });

  it("faster turnover (lower avgDaysOnMarket) beats slow turnover", () => {
    const fast = calculateLiquidity(baseInput({ avgDaysOnMarket: 15 }));
    const slow = calculateLiquidity(baseInput({ avgDaysOnMarket: 200 }));
    expect(fast.score).toBeGreaterThan(slow.score);
  });

  it("transactionFrequency is computed as tx per month", () => {
    const result = calculateLiquidity(
      baseInput({ transactionCount: 30, periodDays: 90 })
    );
    // 30 tx / 3 months = 10
    expect(result.transactionFrequency).toBeCloseTo(10, 2);
  });

  it("confidence stays in [0, 1]", () => {
    const result = calculateLiquidity(baseInput());
    expect(result.confidence).toBeGreaterThanOrEqual(0);
    expect(result.confidence).toBeLessThanOrEqual(1);
  });
});
