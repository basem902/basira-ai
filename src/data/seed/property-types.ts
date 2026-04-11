/**
 * البيانات النموذجية — انواع العقارات
 */

import type { PropertyType } from '@/types/database';

export const SEED_PROPERTY_TYPES: Omit<PropertyType, 'id'>[] = [
  {
    name: 'Apartment',
    name_ar: 'شقة',
    slug: 'apartment',
    category: 'residential',
  },
  {
    name: 'Villa',
    name_ar: 'فيلا',
    slug: 'villa',
    category: 'residential',
  },
  {
    name: 'Residential Land',
    name_ar: 'أرض سكنية',
    slug: 'residential-land',
    category: 'land',
  },
  {
    name: 'Commercial Land',
    name_ar: 'أرض تجارية',
    slug: 'commercial-land',
    category: 'land',
  },
  {
    name: 'Office',
    name_ar: 'مكتب',
    slug: 'office',
    category: 'commercial',
  },
];

/** معرفات ثابتة للربط مع المعاملات */
export const PROPERTY_TYPE_IDS = {
  APARTMENT: 'pt-apartment-001',
  VILLA: 'pt-villa-002',
  RESIDENTIAL_LAND: 'pt-residential-land-003',
  COMMERCIAL_LAND: 'pt-commercial-land-004',
  OFFICE: 'pt-office-005',
} as const;
