/**
 * البيانات النموذجية — المعاملات العقارية
 * 30+ صفقة واقعية لاحياء جدة
 *
 * نطاقات الاسعار (ريال/م٢):
 * - أرض سكنية: 2,000 – 8,000
 * - شقق: 4,000 – 12,000
 * - فلل: 3,000 – 7,000
 * - أرض تجارية: 3,000 – 12,000
 * - مكاتب: 5,000 – 15,000
 */

import type { MarketTransaction } from '@/types/database';
import { NEIGHBORHOOD_IDS } from './neighborhoods';
import { PROPERTY_TYPE_IDS } from './property-types';

/** معرف المنظمة النموذجية */
const ORG_ID = 'org-demo-001';

export const SEED_MARKET_TRANSACTIONS: Omit<MarketTransaction, 'id' | 'created_at'>[] = [
  // =========================================================================
  // الشاطئ — أغلى حي (ساحلي راقٍ)
  // =========================================================================
  {
    neighborhood_id: NEIGHBORHOOD_IDS.AL_SHATI,
    property_type_id: PROPERTY_TYPE_IDS.RESIDENTIAL_LAND,
    organization_id: ORG_ID,
    transaction_date: '2025-01-15',
    price: 4_800_000,
    area_sqm: 650,
    price_per_sqm: 7_385,
    source: 'rega',
    import_id: null,
  },
  {
    neighborhood_id: NEIGHBORHOOD_IDS.AL_SHATI,
    property_type_id: PROPERTY_TYPE_IDS.APARTMENT,
    organization_id: ORG_ID,
    transaction_date: '2025-02-03',
    price: 1_680_000,
    area_sqm: 155,
    price_per_sqm: 10_839,
    source: 'rega',
    import_id: null,
  },
  {
    neighborhood_id: NEIGHBORHOOD_IDS.AL_SHATI,
    property_type_id: PROPERTY_TYPE_IDS.VILLA,
    organization_id: ORG_ID,
    transaction_date: '2024-11-20',
    price: 4_200_000,
    area_sqm: 650,
    price_per_sqm: 6_462,
    source: 'rega',
    import_id: null,
  },
  {
    neighborhood_id: NEIGHBORHOOD_IDS.AL_SHATI,
    property_type_id: PROPERTY_TYPE_IDS.APARTMENT,
    organization_id: ORG_ID,
    transaction_date: '2024-09-12',
    price: 2_040_000,
    area_sqm: 185,
    price_per_sqm: 11_027,
    source: 'rega',
    import_id: null,
  },

  // =========================================================================
  // الزهراء — وسط مستقر
  // =========================================================================
  {
    neighborhood_id: NEIGHBORHOOD_IDS.AL_ZAHRA,
    property_type_id: PROPERTY_TYPE_IDS.APARTMENT,
    organization_id: ORG_ID,
    transaction_date: '2025-01-22',
    price: 920_000,
    area_sqm: 140,
    price_per_sqm: 6_571,
    source: 'rega',
    import_id: null,
  },
  {
    neighborhood_id: NEIGHBORHOOD_IDS.AL_ZAHRA,
    property_type_id: PROPERTY_TYPE_IDS.RESIDENTIAL_LAND,
    organization_id: ORG_ID,
    transaction_date: '2024-12-05',
    price: 2_100_000,
    area_sqm: 500,
    price_per_sqm: 4_200,
    source: 'rega',
    import_id: null,
  },
  {
    neighborhood_id: NEIGHBORHOOD_IDS.AL_ZAHRA,
    property_type_id: PROPERTY_TYPE_IDS.VILLA,
    organization_id: ORG_ID,
    transaction_date: '2024-08-18',
    price: 2_800_000,
    area_sqm: 550,
    price_per_sqm: 5_091,
    source: 'rega',
    import_id: null,
  },

  // =========================================================================
  // ابحر الشمالية — صاعد
  // =========================================================================
  {
    neighborhood_id: NEIGHBORHOOD_IDS.OBHUR,
    property_type_id: PROPERTY_TYPE_IDS.RESIDENTIAL_LAND,
    organization_id: ORG_ID,
    transaction_date: '2025-02-10',
    price: 3_600_000,
    area_sqm: 600,
    price_per_sqm: 6_000,
    source: 'rega',
    import_id: null,
  },
  {
    neighborhood_id: NEIGHBORHOOD_IDS.OBHUR,
    property_type_id: PROPERTY_TYPE_IDS.VILLA,
    organization_id: ORG_ID,
    transaction_date: '2025-01-08',
    price: 3_500_000,
    area_sqm: 580,
    price_per_sqm: 6_034,
    source: 'rega',
    import_id: null,
  },
  {
    neighborhood_id: NEIGHBORHOOD_IDS.OBHUR,
    property_type_id: PROPERTY_TYPE_IDS.APARTMENT,
    organization_id: ORG_ID,
    transaction_date: '2024-10-25',
    price: 1_120_000,
    area_sqm: 145,
    price_per_sqm: 7_724,
    source: 'rega',
    import_id: null,
  },
  {
    neighborhood_id: NEIGHBORHOOD_IDS.OBHUR,
    property_type_id: PROPERTY_TYPE_IDS.RESIDENTIAL_LAND,
    organization_id: ORG_ID,
    transaction_date: '2024-07-14',
    price: 2_800_000,
    area_sqm: 520,
    price_per_sqm: 5_385,
    source: 'manual',
    import_id: null,
  },

  // =========================================================================
  // الروضة — فرصة مبكرة
  // =========================================================================
  {
    neighborhood_id: NEIGHBORHOOD_IDS.AL_RAWDAH,
    property_type_id: PROPERTY_TYPE_IDS.APARTMENT,
    organization_id: ORG_ID,
    transaction_date: '2025-01-28',
    price: 680_000,
    area_sqm: 130,
    price_per_sqm: 5_231,
    source: 'rega',
    import_id: null,
  },
  {
    neighborhood_id: NEIGHBORHOOD_IDS.AL_RAWDAH,
    property_type_id: PROPERTY_TYPE_IDS.RESIDENTIAL_LAND,
    organization_id: ORG_ID,
    transaction_date: '2024-11-10',
    price: 1_400_000,
    area_sqm: 450,
    price_per_sqm: 3_111,
    source: 'rega',
    import_id: null,
  },
  {
    neighborhood_id: NEIGHBORHOOD_IDS.AL_RAWDAH,
    property_type_id: PROPERTY_TYPE_IDS.VILLA,
    organization_id: ORG_ID,
    transaction_date: '2024-06-22',
    price: 1_950_000,
    area_sqm: 480,
    price_per_sqm: 4_063,
    source: 'rega',
    import_id: null,
  },

  // =========================================================================
  // السلامة — مستقر
  // =========================================================================
  {
    neighborhood_id: NEIGHBORHOOD_IDS.AL_SALAMAH,
    property_type_id: PROPERTY_TYPE_IDS.APARTMENT,
    organization_id: ORG_ID,
    transaction_date: '2025-02-15',
    price: 780_000,
    area_sqm: 135,
    price_per_sqm: 5_778,
    source: 'rega',
    import_id: null,
  },
  {
    neighborhood_id: NEIGHBORHOOD_IDS.AL_SALAMAH,
    property_type_id: PROPERTY_TYPE_IDS.OFFICE,
    organization_id: ORG_ID,
    transaction_date: '2024-12-20',
    price: 1_200_000,
    area_sqm: 160,
    price_per_sqm: 7_500,
    source: 'rega',
    import_id: null,
  },
  {
    neighborhood_id: NEIGHBORHOOD_IDS.AL_SALAMAH,
    property_type_id: PROPERTY_TYPE_IDS.RESIDENTIAL_LAND,
    organization_id: ORG_ID,
    transaction_date: '2024-10-08',
    price: 1_750_000,
    area_sqm: 420,
    price_per_sqm: 4_167,
    source: 'manual',
    import_id: null,
  },

  // =========================================================================
  // النعيم — صاعد
  // =========================================================================
  {
    neighborhood_id: NEIGHBORHOOD_IDS.AL_NAEEM,
    property_type_id: PROPERTY_TYPE_IDS.VILLA,
    organization_id: ORG_ID,
    transaction_date: '2025-01-18',
    price: 2_900_000,
    area_sqm: 520,
    price_per_sqm: 5_577,
    source: 'rega',
    import_id: null,
  },
  {
    neighborhood_id: NEIGHBORHOOD_IDS.AL_NAEEM,
    property_type_id: PROPERTY_TYPE_IDS.APARTMENT,
    organization_id: ORG_ID,
    transaction_date: '2024-12-12',
    price: 850_000,
    area_sqm: 125,
    price_per_sqm: 6_800,
    source: 'rega',
    import_id: null,
  },
  {
    neighborhood_id: NEIGHBORHOOD_IDS.AL_NAEEM,
    property_type_id: PROPERTY_TYPE_IDS.RESIDENTIAL_LAND,
    organization_id: ORG_ID,
    transaction_date: '2024-09-30',
    price: 2_450_000,
    area_sqm: 480,
    price_per_sqm: 5_104,
    source: 'rega',
    import_id: null,
  },

  // =========================================================================
  // الحمراء — محموم
  // =========================================================================
  {
    neighborhood_id: NEIGHBORHOOD_IDS.AL_HAMRA,
    property_type_id: PROPERTY_TYPE_IDS.APARTMENT,
    organization_id: ORG_ID,
    transaction_date: '2025-02-01',
    price: 1_050_000,
    area_sqm: 150,
    price_per_sqm: 7_000,
    source: 'rega',
    import_id: null,
  },
  {
    neighborhood_id: NEIGHBORHOOD_IDS.AL_HAMRA,
    property_type_id: PROPERTY_TYPE_IDS.COMMERCIAL_LAND,
    organization_id: ORG_ID,
    transaction_date: '2024-11-15',
    price: 5_400_000,
    area_sqm: 800,
    price_per_sqm: 6_750,
    source: 'rega',
    import_id: null,
  },

  // =========================================================================
  // الفيصلية — ضعيف (جنوب جدة — ارخص)
  // =========================================================================
  {
    neighborhood_id: NEIGHBORHOOD_IDS.AL_FAISALIYAH,
    property_type_id: PROPERTY_TYPE_IDS.RESIDENTIAL_LAND,
    organization_id: ORG_ID,
    transaction_date: '2024-12-28',
    price: 900_000,
    area_sqm: 400,
    price_per_sqm: 2_250,
    source: 'rega',
    import_id: null,
  },
  {
    neighborhood_id: NEIGHBORHOOD_IDS.AL_FAISALIYAH,
    property_type_id: PROPERTY_TYPE_IDS.APARTMENT,
    organization_id: ORG_ID,
    transaction_date: '2024-08-05',
    price: 520_000,
    area_sqm: 120,
    price_per_sqm: 4_333,
    source: 'manual',
    import_id: null,
  },
  {
    neighborhood_id: NEIGHBORHOOD_IDS.AL_FAISALIYAH,
    property_type_id: PROPERTY_TYPE_IDS.VILLA,
    organization_id: ORG_ID,
    transaction_date: '2024-06-10',
    price: 1_200_000,
    area_sqm: 400,
    price_per_sqm: 3_000,
    source: 'rega',
    import_id: null,
  },

  // =========================================================================
  // الربوة — فرصة مبكرة
  // =========================================================================
  {
    neighborhood_id: NEIGHBORHOOD_IDS.AL_RABWA,
    property_type_id: PROPERTY_TYPE_IDS.RESIDENTIAL_LAND,
    organization_id: ORG_ID,
    transaction_date: '2025-01-05',
    price: 1_680_000,
    area_sqm: 450,
    price_per_sqm: 3_733,
    source: 'rega',
    import_id: null,
  },
  {
    neighborhood_id: NEIGHBORHOOD_IDS.AL_RABWA,
    property_type_id: PROPERTY_TYPE_IDS.APARTMENT,
    organization_id: ORG_ID,
    transaction_date: '2024-10-20',
    price: 620_000,
    area_sqm: 120,
    price_per_sqm: 5_167,
    source: 'rega',
    import_id: null,
  },

  // =========================================================================
  // المرجان — صاعد
  // =========================================================================
  {
    neighborhood_id: NEIGHBORHOOD_IDS.AL_MURJAN,
    property_type_id: PROPERTY_TYPE_IDS.APARTMENT,
    organization_id: ORG_ID,
    transaction_date: '2025-02-18',
    price: 1_150_000,
    area_sqm: 150,
    price_per_sqm: 7_667,
    source: 'rega',
    import_id: null,
  },
  {
    neighborhood_id: NEIGHBORHOOD_IDS.AL_MURJAN,
    property_type_id: PROPERTY_TYPE_IDS.RESIDENTIAL_LAND,
    organization_id: ORG_ID,
    transaction_date: '2024-11-28',
    price: 3_200_000,
    area_sqm: 550,
    price_per_sqm: 5_818,
    source: 'rega',
    import_id: null,
  },
  {
    neighborhood_id: NEIGHBORHOOD_IDS.AL_MURJAN,
    property_type_id: PROPERTY_TYPE_IDS.VILLA,
    organization_id: ORG_ID,
    transaction_date: '2024-07-22',
    price: 3_100_000,
    area_sqm: 560,
    price_per_sqm: 5_536,
    source: 'rega',
    import_id: null,
  },

  // =========================================================================
  // الصفا — مستقر
  // =========================================================================
  {
    neighborhood_id: NEIGHBORHOOD_IDS.AL_SAFA,
    property_type_id: PROPERTY_TYPE_IDS.APARTMENT,
    organization_id: ORG_ID,
    transaction_date: '2025-01-30',
    price: 740_000,
    area_sqm: 128,
    price_per_sqm: 5_781,
    source: 'rega',
    import_id: null,
  },
  {
    neighborhood_id: NEIGHBORHOOD_IDS.AL_SAFA,
    property_type_id: PROPERTY_TYPE_IDS.RESIDENTIAL_LAND,
    organization_id: ORG_ID,
    transaction_date: '2024-09-18',
    price: 1_900_000,
    area_sqm: 480,
    price_per_sqm: 3_958,
    source: 'rega',
    import_id: null,
  },

  // =========================================================================
  // البوادي — فرصة مبكرة
  // =========================================================================
  {
    neighborhood_id: NEIGHBORHOOD_IDS.AL_BAWADI,
    property_type_id: PROPERTY_TYPE_IDS.RESIDENTIAL_LAND,
    organization_id: ORG_ID,
    transaction_date: '2025-02-08',
    price: 1_200_000,
    area_sqm: 500,
    price_per_sqm: 2_400,
    source: 'rega',
    import_id: null,
  },
  {
    neighborhood_id: NEIGHBORHOOD_IDS.AL_BAWADI,
    property_type_id: PROPERTY_TYPE_IDS.APARTMENT,
    organization_id: ORG_ID,
    transaction_date: '2024-12-15',
    price: 580_000,
    area_sqm: 118,
    price_per_sqm: 4_915,
    source: 'rega',
    import_id: null,
  },
  {
    neighborhood_id: NEIGHBORHOOD_IDS.AL_BAWADI,
    property_type_id: PROPERTY_TYPE_IDS.VILLA,
    organization_id: ORG_ID,
    transaction_date: '2024-08-28',
    price: 1_600_000,
    area_sqm: 420,
    price_per_sqm: 3_810,
    source: 'manual',
    import_id: null,
  },
];
