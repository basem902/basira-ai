import { describe, it, expect } from "vitest";
import {
  inferMarketPhase,
  type PhaseInferenceInput,
} from "@/scoring/phases";

// IMPORTANT: volatilityScore in PhaseInferenceInput is the STABILITY score
// (higher = more stable). The phase engine internally converts that to
// `instability = 100 - volatilityScore` when comparing against thresholds.

function makeInput(overrides: Partial<PhaseInferenceInput> = {}): PhaseInferenceInput {
  return {
    momentumScore: 50,
    overallScore: 50,
    volatilityScore: 70, // stable by default (instability = 30)
    liquidityScore: 50,
    relativeValueScore: 50,
    ...overrides,
  };
}

describe("inferMarketPhase", () => {
  it("classifies low-instability + mid momentum as 'stable'", () => {
    // stable requires: momentum 40-60, instability < 40
    // volatilityScore 80 => instability 20
    const r = inferMarketPhase(
      makeInput({ momentumScore: 50, volatilityScore: 80 })
    );
    expect(r.phase).toBe("stable");
    expect(r.confidence).toBeGreaterThanOrEqual(0);
    expect(r.confidence).toBeLessThanOrEqual(1);
  });

  it("classifies high instability + very high momentum as 'overheated'", () => {
    // overheated: momentum > 80, instability > 70
    // volatilityScore 10 => instability 90
    // Use overallScore 55 so 'rising' (overall >= 60) does NOT exactMatch
    // and overheated wins the priority tiebreak.
    const r = inferMarketPhase(
      makeInput({ momentumScore: 95, volatilityScore: 10, overallScore: 55 })
    );
    expect(r.phase).toBe("overheated");
  });

  it("classifies low momentum + low liquidity as 'weak'", () => {
    const r = inferMarketPhase(
      makeInput({
        momentumScore: 20,
        liquidityScore: 25,
        overallScore: 25,
        volatilityScore: 50,
      })
    );
    expect(r.phase).toBe("weak");
  });

  it("classifies high momentum + high overall as 'rising'", () => {
    // rising: momentum > 70, overall > 60
    // use instability ~50 (so NOT overheated)
    const r = inferMarketPhase(
      makeInput({
        momentumScore: 75,
        overallScore: 70,
        volatilityScore: 50,
        liquidityScore: 60,
      })
    );
    expect(r.phase).toBe("rising");
  });

  it("classifies mid momentum + low overall + high rel-value as 'early_opportunity'", () => {
    // early_opportunity: momentum 50-70, overall < 50, rel_value > 60
    const r = inferMarketPhase(
      makeInput({
        momentumScore: 60,
        overallScore: 40,
        relativeValueScore: 75,
        volatilityScore: 60,
        liquidityScore: 50,
      })
    );
    expect(r.phase).toBe("early_opportunity");
  });

  it("confidence lies in [0, 1]", () => {
    const r = inferMarketPhase(makeInput());
    expect(r.confidence).toBeGreaterThanOrEqual(0);
    expect(r.confidence).toBeLessThanOrEqual(1);
  });

  it("returns alternative candidates for inspection", () => {
    const r = inferMarketPhase(
      makeInput({ momentumScore: 50, volatilityScore: 80 })
    );
    expect(Array.isArray(r.alternatives)).toBe(true);
    // 5 phases total - 1 chosen = 4 alternatives
    expect(r.alternatives.length).toBe(4);
    for (const a of r.alternatives) {
      expect(a.matchScore).toBeGreaterThanOrEqual(0);
      expect(a.matchScore).toBeLessThanOrEqual(1);
    }
  });

  it("instability conversion is correct: volatilityScore 100 => no overheating", () => {
    // Very high stability (100) => instability 0, cannot be overheated
    const r = inferMarketPhase(
      makeInput({ momentumScore: 95, volatilityScore: 100, overallScore: 80 })
    );
    expect(r.phase).not.toBe("overheated");
  });
});
