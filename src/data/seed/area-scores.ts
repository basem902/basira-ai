/**
 * البيانات النموذجية — تقييمات المناطق
 * الدرجات الست لكل حي في جدة مع مرحلة السوق
 */

import type { AreaScore, AreaMarketPhase, MarketPhase } from '@/types/database';
import { NEIGHBORHOOD_IDS } from './neighborhoods';

/** معرف المنظمة النموذجية */
const ORG_ID = 'org-demo-001';
const CALCULATED_AT = '2025-03-01T00:00:00Z';

/** بيانات الدرجات مع المرحلة لكل حي */
interface SeedAreaScoreEntry {
  neighborhood_id: string;
  overall_score: number;
  opportunity_score: number;
  risk_score: number;
  liquidity_score: number;
  momentum_score: number;
  pricing_confidence: number;
  phase: MarketPhase;
}

const JEDDAH_SCORES: SeedAreaScoreEntry[] = [
  {
    neighborhood_id: NEIGHBORHOOD_IDS.AL_SHATI,
    overall_score: 82,
    opportunity_score: 75,
    risk_score: 28,
    liquidity_score: 85,
    momentum_score: 78,
    pricing_confidence: 88,
    phase: 'rising',
  },
  {
    neighborhood_id: NEIGHBORHOOD_IDS.AL_ZAHRA,
    overall_score: 71,
    opportunity_score: 62,
    risk_score: 35,
    liquidity_score: 72,
    momentum_score: 52,
    pricing_confidence: 80,
    phase: 'stable',
  },
  {
    neighborhood_id: NEIGHBORHOOD_IDS.OBHUR,
    overall_score: 78,
    opportunity_score: 82,
    risk_score: 30,
    liquidity_score: 70,
    momentum_score: 76,
    pricing_confidence: 74,
    phase: 'rising',
  },
  {
    neighborhood_id: NEIGHBORHOOD_IDS.AL_RAWDAH,
    overall_score: 65,
    opportunity_score: 72,
    risk_score: 40,
    liquidity_score: 55,
    momentum_score: 58,
    pricing_confidence: 62,
    phase: 'early_opportunity',
  },
  {
    neighborhood_id: NEIGHBORHOOD_IDS.AL_SALAMAH,
    overall_score: 68,
    opportunity_score: 58,
    risk_score: 38,
    liquidity_score: 68,
    momentum_score: 50,
    pricing_confidence: 76,
    phase: 'stable',
  },
  {
    neighborhood_id: NEIGHBORHOOD_IDS.AL_NAEEM,
    overall_score: 75,
    opportunity_score: 70,
    risk_score: 32,
    liquidity_score: 74,
    momentum_score: 72,
    pricing_confidence: 78,
    phase: 'rising',
  },
  {
    neighborhood_id: NEIGHBORHOOD_IDS.AL_HAMRA,
    overall_score: 59,
    opportunity_score: 45,
    risk_score: 72,
    liquidity_score: 60,
    momentum_score: 82,
    pricing_confidence: 50,
    phase: 'overheated',
  },
  {
    neighborhood_id: NEIGHBORHOOD_IDS.AL_FAISALIYAH,
    overall_score: 44,
    opportunity_score: 38,
    risk_score: 58,
    liquidity_score: 32,
    momentum_score: 25,
    pricing_confidence: 42,
    phase: 'weak',
  },
  {
    neighborhood_id: NEIGHBORHOOD_IDS.AL_RABWA,
    overall_score: 62,
    opportunity_score: 68,
    risk_score: 42,
    liquidity_score: 50,
    momentum_score: 55,
    pricing_confidence: 58,
    phase: 'early_opportunity',
  },
  {
    neighborhood_id: NEIGHBORHOOD_IDS.AL_MURJAN,
    overall_score: 73,
    opportunity_score: 68,
    risk_score: 33,
    liquidity_score: 72,
    momentum_score: 74,
    pricing_confidence: 72,
    phase: 'rising',
  },
  {
    neighborhood_id: NEIGHBORHOOD_IDS.AL_SAFA,
    overall_score: 67,
    opportunity_score: 55,
    risk_score: 36,
    liquidity_score: 66,
    momentum_score: 48,
    pricing_confidence: 75,
    phase: 'stable',
  },
  {
    neighborhood_id: NEIGHBORHOOD_IDS.AL_BAWADI,
    overall_score: 58,
    opportunity_score: 65,
    risk_score: 45,
    liquidity_score: 48,
    momentum_score: 52,
    pricing_confidence: 55,
    phase: 'early_opportunity',
  },
];

/** تقييمات الاحياء (الدرجات الست) */
export const SEED_AREA_SCORES: Omit<AreaScore, 'id'>[] = JEDDAH_SCORES.map(
  ({ phase: _phase, ...score }) => ({
    ...score,
    organization_id: ORG_ID,
    calculated_at: CALCULATED_AT,
  })
);

/** مراحل السوق لكل حي */
export const SEED_AREA_MARKET_PHASES: Omit<AreaMarketPhase, 'id'>[] = JEDDAH_SCORES.map(
  (entry) => ({
    neighborhood_id: entry.neighborhood_id,
    organization_id: ORG_ID,
    phase: entry.phase,
    started_at: '2024-10-01T00:00:00Z',
    confidence: Math.min(95, entry.overall_score + 10),
  })
);
