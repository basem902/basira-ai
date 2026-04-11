/**
 * البيانات النموذجية — المدن
 * جدة هي المدينة الرئيسية
 */

import type { City } from '@/types/database';

export const SEED_CITIES: Omit<City, 'id'>[] = [
  {
    name: 'Jeddah',
    name_ar: 'جدة',
    slug: 'jeddah',
    country: 'SA',
    is_primary: true,
  },
  {
    name: 'Riyadh',
    name_ar: 'الرياض',
    slug: 'riyadh',
    country: 'SA',
    is_primary: false,
  },
  {
    name: 'Dammam',
    name_ar: 'الدمام',
    slug: 'dammam',
    country: 'SA',
    is_primary: false,
  },
  {
    name: 'Makkah',
    name_ar: 'مكة المكرمة',
    slug: 'makkah',
    country: 'SA',
    is_primary: false,
  },
];

/** معرفات ثابتة للربط مع البيانات الاخرى */
export const CITY_IDS = {
  JEDDAH: 'city-jeddah-001',
  RIYADH: 'city-riyadh-002',
  DAMMAM: 'city-dammam-003',
  MAKKAH: 'city-makkah-004',
} as const;
