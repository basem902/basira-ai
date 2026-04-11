/**
 * البيانات النموذجية — الاحياء التفصيلية
 * جدة: 12 حي — الرياض: 3 احياء — الدمام: 2 حي
 */

import type { Neighborhood } from '@/types/database';
import { CITY_IDS } from './cities';
import { DISTRICT_IDS } from './districts';

export const SEED_NEIGHBORHOODS: Omit<Neighborhood, 'id'>[] = [
  // =========================================================================
  // جدة — شمال جدة (6 احياء)
  // =========================================================================
  {
    district_id: DISTRICT_IDS.NORTH_JEDDAH,
    city_id: CITY_IDS.JEDDAH,
    name: 'Al Shati',
    name_ar: 'الشاطئ',
    slug: 'al-shati',
    latitude: 21.6180,
    longitude: 39.1043,
    description: 'حي ساحلي راقٍ يقع على كورنيش جدة الشمالي، يتميز بإطلالات بحرية مباشرة ومجمعات سكنية فاخرة. يُعد من أغلى أحياء جدة وأكثرها طلبًا.',
    description_ar: 'حي ساحلي راقٍ يقع على كورنيش جدة الشمالي، يتميز بإطلالات بحرية مباشرة ومجمعات سكنية فاخرة. يُعد من أغلى أحياء جدة وأكثرها طلبًا.',
  },
  {
    district_id: DISTRICT_IDS.NORTH_JEDDAH,
    city_id: CITY_IDS.JEDDAH,
    name: 'Obhur Al Shamaliyah',
    name_ar: 'أبحر الشمالية',
    slug: 'obhur-al-shamaliyah',
    latitude: 21.7625,
    longitude: 39.1280,
    description: 'منطقة ساحلية شمال جدة تشهد نموًا عمرانيًا متسارعًا مع مشاريع سكنية حديثة ومنتجعات بحرية. تتميز بأسعار تنافسية مقارنة بالشاطئ.',
    description_ar: 'منطقة ساحلية شمال جدة تشهد نموًا عمرانيًا متسارعًا مع مشاريع سكنية حديثة ومنتجعات بحرية. تتميز بأسعار تنافسية مقارنة بالشاطئ.',
  },
  {
    district_id: DISTRICT_IDS.NORTH_JEDDAH,
    city_id: CITY_IDS.JEDDAH,
    name: 'Al Naeem',
    name_ar: 'النعيم',
    slug: 'al-naeem',
    latitude: 21.5950,
    longitude: 39.1510,
    description: 'حي سكني هادئ في شمال جدة يتميز بتوفر الخدمات والمرافق العامة. يشهد ارتفاعًا في الطلب على الفلل والشقق العائلية.',
    description_ar: 'حي سكني هادئ في شمال جدة يتميز بتوفر الخدمات والمرافق العامة. يشهد ارتفاعًا في الطلب على الفلل والشقق العائلية.',
  },
  {
    district_id: DISTRICT_IDS.NORTH_JEDDAH,
    city_id: CITY_IDS.JEDDAH,
    name: 'Al Rabwa',
    name_ar: 'الربوة',
    slug: 'al-rabwa',
    latitude: 21.5830,
    longitude: 39.1680,
    description: 'حي ناشئ في شمال جدة يُمثل فرصة مبكرة للمستثمرين. البنية التحتية في تحسن مستمر مع مشاريع تطوير جديدة.',
    description_ar: 'حي ناشئ في شمال جدة يُمثل فرصة مبكرة للمستثمرين. البنية التحتية في تحسن مستمر مع مشاريع تطوير جديدة.',
  },
  {
    district_id: DISTRICT_IDS.NORTH_JEDDAH,
    city_id: CITY_IDS.JEDDAH,
    name: 'Al Murjan',
    name_ar: 'المرجان',
    slug: 'al-murjan',
    latitude: 21.6350,
    longitude: 39.1120,
    description: 'حي ساحلي صاعد شمال جدة يقع بالقرب من الكورنيش. يشهد زيادة ملحوظة في المعاملات العقارية والمشاريع السكنية الحديثة.',
    description_ar: 'حي ساحلي صاعد شمال جدة يقع بالقرب من الكورنيش. يشهد زيادة ملحوظة في المعاملات العقارية والمشاريع السكنية الحديثة.',
  },
  {
    district_id: DISTRICT_IDS.NORTH_JEDDAH,
    city_id: CITY_IDS.JEDDAH,
    name: 'Al Bawadi',
    name_ar: 'البوادي',
    slug: 'al-bawadi',
    latitude: 21.5700,
    longitude: 39.1950,
    description: 'حي متطور شرق الطريق السريع يقدم خيارات سكنية متنوعة بأسعار معقولة. يمثل فرصة مبكرة مع توسع المدينة شرقًا.',
    description_ar: 'حي متطور شرق الطريق السريع يقدم خيارات سكنية متنوعة بأسعار معقولة. يمثل فرصة مبكرة مع توسع المدينة شرقًا.',
  },

  // =========================================================================
  // جدة — وسط جدة (5 احياء)
  // =========================================================================
  {
    district_id: DISTRICT_IDS.CENTRAL_JEDDAH,
    city_id: CITY_IDS.JEDDAH,
    name: 'Al Zahra',
    name_ar: 'الزهراء',
    slug: 'al-zahra',
    latitude: 21.5430,
    longitude: 39.1620,
    description: 'حي مركزي مستقر في قلب جدة يتميز بقربه من المراكز التجارية والخدمات الحكومية. سوق عقاري ناضج بأسعار مستقرة.',
    description_ar: 'حي مركزي مستقر في قلب جدة يتميز بقربه من المراكز التجارية والخدمات الحكومية. سوق عقاري ناضج بأسعار مستقرة.',
  },
  {
    district_id: DISTRICT_IDS.CENTRAL_JEDDAH,
    city_id: CITY_IDS.JEDDAH,
    name: 'Al Rawdah',
    name_ar: 'الروضة',
    slug: 'al-rawdah',
    latitude: 21.5520,
    longitude: 39.1750,
    description: 'حي سكني في وسط جدة يُظهر مؤشرات فرصة مبكرة. أسعاره أقل من المتوسط مع بنية تحتية جيدة ما يجعله جاذبًا للمستثمرين.',
    description_ar: 'حي سكني في وسط جدة يُظهر مؤشرات فرصة مبكرة. أسعاره أقل من المتوسط مع بنية تحتية جيدة ما يجعله جاذبًا للمستثمرين.',
  },
  {
    district_id: DISTRICT_IDS.CENTRAL_JEDDAH,
    city_id: CITY_IDS.JEDDAH,
    name: 'Al Salamah',
    name_ar: 'السلامة',
    slug: 'al-salamah',
    latitude: 21.5650,
    longitude: 39.1580,
    description: 'حي سكني تجاري مستقر في وسط جدة. يتميز بتنوع الخيارات العقارية من شقق ومكاتب ومحلات تجارية.',
    description_ar: 'حي سكني تجاري مستقر في وسط جدة. يتميز بتنوع الخيارات العقارية من شقق ومكاتب ومحلات تجارية.',
  },
  {
    district_id: DISTRICT_IDS.CENTRAL_JEDDAH,
    city_id: CITY_IDS.JEDDAH,
    name: 'Al Hamra',
    name_ar: 'الحمراء',
    slug: 'al-hamra',
    latitude: 21.5380,
    longitude: 39.1480,
    description: 'حي تاريخي في وسط جدة يشهد حالة سخونة في السوق مع تقلبات سعرية ملحوظة. يتطلب حذرًا في قرارات الاستثمار.',
    description_ar: 'حي تاريخي في وسط جدة يشهد حالة سخونة في السوق مع تقلبات سعرية ملحوظة. يتطلب حذرًا في قرارات الاستثمار.',
  },
  {
    district_id: DISTRICT_IDS.CENTRAL_JEDDAH,
    city_id: CITY_IDS.JEDDAH,
    name: 'Al Safa',
    name_ar: 'الصفا',
    slug: 'al-safa',
    latitude: 21.5280,
    longitude: 39.1680,
    description: 'حي سكني مستقر في وسط جدة يُعرف بتوفر المدارس والخدمات الصحية. سوق عقاري ناضج بمعاملات منتظمة.',
    description_ar: 'حي سكني مستقر في وسط جدة يُعرف بتوفر المدارس والخدمات الصحية. سوق عقاري ناضج بمعاملات منتظمة.',
  },

  // =========================================================================
  // جدة — جنوب جدة (1 حي)
  // =========================================================================
  {
    district_id: DISTRICT_IDS.SOUTH_JEDDAH,
    city_id: CITY_IDS.JEDDAH,
    name: 'Al Faisaliyah',
    name_ar: 'الفيصلية',
    slug: 'al-faisaliyah-jeddah',
    latitude: 21.4800,
    longitude: 39.1850,
    description: 'حي في جنوب جدة يعاني من ضعف في السوق العقاري مع تراجع الطلب وانخفاض السيولة. الأسعار أقل من المتوسط بشكل ملحوظ.',
    description_ar: 'حي في جنوب جدة يعاني من ضعف في السوق العقاري مع تراجع الطلب وانخفاض السيولة. الأسعار أقل من المتوسط بشكل ملحوظ.',
  },

  // =========================================================================
  // الرياض (3 احياء)
  // =========================================================================
  {
    district_id: DISTRICT_IDS.NORTH_RIYADH,
    city_id: CITY_IDS.RIYADH,
    name: 'Al Olaya',
    name_ar: 'العليا',
    slug: 'al-olaya',
    latitude: 24.6950,
    longitude: 46.6850,
    description: 'حي الأعمال الرئيسي في الرياض ومركز الأبراج والمقرات التجارية الكبرى.',
    description_ar: 'حي الأعمال الرئيسي في الرياض ومركز الأبراج والمقرات التجارية الكبرى.',
  },
  {
    district_id: DISTRICT_IDS.NORTH_RIYADH,
    city_id: CITY_IDS.RIYADH,
    name: 'Al Narjis',
    name_ar: 'النرجس',
    slug: 'al-narjis',
    latitude: 24.8120,
    longitude: 46.6280,
    description: 'حي سكني حديث شمال الرياض يشهد نموًا عمرانيًا سريعًا.',
    description_ar: 'حي سكني حديث شمال الرياض يشهد نموًا عمرانيًا سريعًا.',
  },
  {
    district_id: DISTRICT_IDS.NORTH_RIYADH,
    city_id: CITY_IDS.RIYADH,
    name: 'Hittin',
    name_ar: 'حطين',
    slug: 'hittin',
    latitude: 24.7650,
    longitude: 46.6350,
    description: 'حي راقٍ شمال الرياض يتميز بالفلل الفاخرة والمجمعات السكنية المسورة.',
    description_ar: 'حي راقٍ شمال الرياض يتميز بالفلل الفاخرة والمجمعات السكنية المسورة.',
  },

  // =========================================================================
  // الدمام (2 حي)
  // =========================================================================
  {
    district_id: DISTRICT_IDS.NORTH_RIYADH, // placeholder — Dammam districts not seeded
    city_id: CITY_IDS.DAMMAM,
    name: 'Eastern Beach',
    name_ar: 'الشاطئ الشرقي',
    slug: 'eastern-beach',
    latitude: 26.4300,
    longitude: 50.1150,
    description: 'حي ساحلي مطل على الخليج العربي في الدمام، يتميز بالمنتجعات والمرافق الترفيهية.',
    description_ar: 'حي ساحلي مطل على الخليج العربي في الدمام، يتميز بالمنتجعات والمرافق الترفيهية.',
  },
  {
    district_id: DISTRICT_IDS.NORTH_RIYADH, // placeholder — Dammam districts not seeded
    city_id: CITY_IDS.DAMMAM,
    name: 'Al Faisaliyah',
    name_ar: 'الفيصلية',
    slug: 'al-faisaliyah-dammam',
    latitude: 26.4100,
    longitude: 50.0950,
    description: 'حي تجاري سكني مركزي في الدمام يضم مراكز تسوق رئيسية ومؤسسات حكومية.',
    description_ar: 'حي تجاري سكني مركزي في الدمام يضم مراكز تسوق رئيسية ومؤسسات حكومية.',
  },
];

/** معرفات ثابتة لاحياء جدة — للربط مع البيانات الاخرى */
export const NEIGHBORHOOD_IDS = {
  // --- جدة ---
  AL_SHATI: 'nbh-al-shati-001',
  OBHUR: 'nbh-obhur-002',
  AL_NAEEM: 'nbh-al-naeem-003',
  AL_RABWA: 'nbh-al-rabwa-004',
  AL_MURJAN: 'nbh-al-murjan-005',
  AL_BAWADI: 'nbh-al-bawadi-006',
  AL_ZAHRA: 'nbh-al-zahra-007',
  AL_RAWDAH: 'nbh-al-rawdah-008',
  AL_SALAMAH: 'nbh-al-salamah-009',
  AL_HAMRA: 'nbh-al-hamra-010',
  AL_SAFA: 'nbh-al-safa-011',
  AL_FAISALIYAH: 'nbh-al-faisaliyah-012',
  // --- الرياض ---
  AL_OLAYA: 'nbh-al-olaya-013',
  AL_NARJIS: 'nbh-al-narjis-014',
  HITTIN: 'nbh-hittin-015',
  // --- الدمام ---
  EASTERN_BEACH: 'nbh-eastern-beach-016',
  FAISALIYAH_DAMMAM: 'nbh-faisaliyah-dammam-017',
} as const;
