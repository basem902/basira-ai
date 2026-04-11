/**
 * البيانات النموذجية — المناطق / الاحياء الرئيسية
 * جدة: 4 مناطق — الرياض: 2 منطقتين
 */

import type { District } from '@/types/database';
import { CITY_IDS } from './cities';

export const SEED_DISTRICTS: Omit<District, 'id'>[] = [
  // --- جدة ---
  {
    city_id: CITY_IDS.JEDDAH,
    name: 'North Jeddah',
    name_ar: 'شمال جدة',
    slug: 'north-jeddah',
  },
  {
    city_id: CITY_IDS.JEDDAH,
    name: 'Central Jeddah',
    name_ar: 'وسط جدة',
    slug: 'central-jeddah',
  },
  {
    city_id: CITY_IDS.JEDDAH,
    name: 'East Jeddah',
    name_ar: 'شرق جدة',
    slug: 'east-jeddah',
  },
  {
    city_id: CITY_IDS.JEDDAH,
    name: 'South Jeddah',
    name_ar: 'جنوب جدة',
    slug: 'south-jeddah',
  },
  // --- الرياض ---
  {
    city_id: CITY_IDS.RIYADH,
    name: 'North Riyadh',
    name_ar: 'شمال الرياض',
    slug: 'north-riyadh',
  },
  {
    city_id: CITY_IDS.RIYADH,
    name: 'Central Riyadh',
    name_ar: 'وسط الرياض',
    slug: 'central-riyadh',
  },
];

/** معرفات ثابتة للربط مع الاحياء التفصيلية */
export const DISTRICT_IDS = {
  NORTH_JEDDAH: 'dist-north-jeddah-001',
  CENTRAL_JEDDAH: 'dist-central-jeddah-002',
  EAST_JEDDAH: 'dist-east-jeddah-003',
  SOUTH_JEDDAH: 'dist-south-jeddah-004',
  NORTH_RIYADH: 'dist-north-riyadh-005',
  CENTRAL_RIYADH: 'dist-central-riyadh-006',
} as const;
