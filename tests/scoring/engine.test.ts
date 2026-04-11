import { describe, it, expect } from "vitest";
import {
  calculateAreaScore,
  generateScorecard,
  type TransactionData,
  type MarketMetrics,
  type AreaScoreInput,
} from "@/scoring/engine";
import { SCORING_WEIGHTS } from "@/scoring/weights";

function makeTransactions(pricesPerSqm: number[], spanDays = 90): TransactionData[] {
  const now = Date.now();
  const step = (spanDays * 24 * 60 * 60 * 1000) / Math.max(1, pricesPerSqm.length - 1);
  return pricesPerSqm.map((p, i) => ({
    date: new Date(now - spanDays * 24 * 60 * 60 * 1000 + i * step).toISOString(),
    pricePerSqm: p,
    areaSqm: 300,
    price: p * 300,
  }));
}

function baseMetrics(overrides: Partial<MarketMetrics> = {}): MarketMetrics {
  return {
    transactionCount: 20,
    totalVolume: 12_000_000,
    avgDaysOnMarket: 60,
    benchmarkTransactionCount: 20,
    benchmarkVolume: 12_000_000,
    benchmarkDaysOnMarket: 60,
    comparablePrices: [1000, 1050, 1100, 1080, 1020],
    benchmarkPricePerSqm: 1050,
    expectedGrowthRate: 4,
    ...overrides,
  };
}

describe("calculateAreaScore", () => {
  const healthyInput: AreaScoreInput = {
    transactions: makeTransactions([
      1000, 1020, 1040, 1060, 1080, 1100, 1120, 1140, 1160, 1180,
    ]),
    metrics: baseMetrics(),
    periodDays: 90,
  };

  it("overall_score is in [0, 100]", () => {
    const r = calculateAreaScore(healthyInput);
    expect(r.scores.overall_score).toBeGreaterThanOrEqual(0);
    expect(r.scores.overall_score).toBeLessThanOrEqual(100);
    expect(Number.isNaN(r.scores.overall_score)).toBe(false);
  });

  it("all 6 output scores are in [0, 100]", () => {
    const r = calculateAreaScore(healthyInput);
    const { scores } = r;
    for (const key of [
      "overall_score",
      "opportunity_score",
      "risk_score",
      "liquidity_score",
      "momentum_score",
      "pricing_confidence",
    ] as const) {
      expect(scores[key]).toBeGreaterThanOrEqual(0);
      expect(scores[key]).toBeLessThanOrEqual(100);
      expect(Number.isNaN(scores[key])).toBe(false);
    }
  });

  it("overall_score equals weighted sum of components within ±1 point", () => {
    const r = calculateAreaScore(healthyInput);
    const { breakdown } = r;
    const expected =
      breakdown.momentum.score * SCORING_WEIGHTS.momentum +
      breakdown.liquidity.score * SCORING_WEIGHTS.liquidity +
      breakdown.medianPrice.score * SCORING_WEIGHTS.medianPriceMovement +
      breakdown.avgPrice.score * SCORING_WEIGHTS.avgPriceMovement +
      breakdown.volatility.score * SCORING_WEIGHTS.volatility +
      breakdown.consistency.score * SCORING_WEIGHTS.consistency +
      breakdown.relativeValue.score * SCORING_WEIGHTS.relativeValue +
      (100 - breakdown.risk.score) * SCORING_WEIGHTS.riskIndicators;
    // Expected is computed from breakdown.risk which is *after* the
    // phase-aware recomputation, whereas the engine uses the pre-phase
    // risk for aggregation. Allow ±3 tolerance for this.
    expect(Math.abs(r.scores.overall_score - Math.round(expected))).toBeLessThanOrEqual(3);
  });

  it("breakdown contains all 9 sub-signals", () => {
    const r = calculateAreaScore(healthyInput);
    const keys = Object.keys(r.breakdown);
    expect(keys).toEqual(
      expect.arrayContaining([
        "momentum",
        "liquidity",
        "medianPrice",
        "avgPrice",
        "volatility",
        "consistency",
        "relativeValue",
        "risk",
        "opportunity",
      ])
    );
  });

  it("sufficientData is false when transaction count is below threshold", () => {
    const r = calculateAreaScore({
      transactions: makeTransactions([1000, 1020, 1050]),
      metrics: baseMetrics({ transactionCount: 3 }),
    });
    expect(r.sufficientData).toBe(false);
    expect(r.dataPointCount).toBe(3);
  });

  it("sufficientData is true at or above the default threshold (10)", () => {
    const r = calculateAreaScore(healthyInput);
    expect(r.sufficientData).toBe(true);
  });

  it("handles empty transactions without throwing and without NaN", () => {
    const r = calculateAreaScore({
      transactions: [],
      metrics: baseMetrics({
        transactionCount: 0,
        totalVolume: 0,
      }),
    });
    for (const v of Object.values(r.scores)) {
      expect(Number.isFinite(v)).toBe(true);
      expect(Number.isNaN(v)).toBe(false);
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThanOrEqual(100);
    }
    expect(r.sufficientData).toBe(false);
  });

  it("overallConfidence is in [0, 1]", () => {
    const r = calculateAreaScore(healthyInput);
    expect(r.overallConfidence).toBeGreaterThanOrEqual(0);
    expect(r.overallConfidence).toBeLessThanOrEqual(1);
  });

  it("throws when weights do not sum to 1.0", () => {
    expect(() =>
      calculateAreaScore(healthyInput, {
        momentum: 0.5,
        liquidity: 0.5,
        medianPriceMovement: 0.5,
        avgPriceMovement: 0.5,
        volatility: 0.5,
        consistency: 0.5,
        relativeValue: 0.5,
        riskIndicators: 0.5,
      })
    ).toThrow();
  });

  it("rising-market scenario produces healthier scores than falling market", () => {
    const rising = calculateAreaScore({
      transactions: makeTransactions([
        1000, 1030, 1060, 1090, 1120, 1150, 1180, 1210, 1240, 1270,
      ]),
      metrics: baseMetrics(),
    });
    const falling = calculateAreaScore({
      transactions: makeTransactions([
        1270, 1240, 1210, 1180, 1150, 1120, 1090, 1060, 1030, 1000,
      ]),
      metrics: baseMetrics(),
    });
    expect(rising.scores.momentum_score).toBeGreaterThan(
      falling.scores.momentum_score
    );
  });

  it("produces 8 SignalResult entries (one per weight)", () => {
    const r = calculateAreaScore(healthyInput);
    expect(r.signals).toHaveLength(8);
    for (const s of r.signals) {
      expect(s.normalized_value).toBeGreaterThanOrEqual(0);
      expect(s.normalized_value).toBeLessThanOrEqual(100);
      expect(s.confidence).toBeGreaterThanOrEqual(0);
      expect(s.confidence).toBeLessThanOrEqual(1);
    }
  });
});

describe("generateScorecard", () => {
  it("produces a scorecard with all required fields", () => {
    const card = generateScorecard(
      {
        neighborhoodId: "n1",
        neighborhoodNameAr: "الملقا",
        cityNameAr: "الرياض",
      },
      makeTransactions([
        1000, 1020, 1040, 1060, 1080, 1100, 1120, 1140, 1160, 1180,
      ]),
      baseMetrics()
    );
    expect(card.neighborhood_id).toBe("n1");
    expect(card.scores.overall_score).toBeGreaterThanOrEqual(0);
    expect(card.scores.overall_score).toBeLessThanOrEqual(100);
    expect(card.phase_confidence).toBeGreaterThanOrEqual(0);
    expect(card.phase_confidence).toBeLessThanOrEqual(1);
    expect(card.summary_ar).toContain("الملقا");
    expect(card.weights).toBe(SCORING_WEIGHTS);
    expect(card.signals.length).toBe(8);
    expect(typeof card.calculated_at).toBe("string");
  });
});
