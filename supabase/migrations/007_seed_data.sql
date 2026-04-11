-- ============================================================
-- 007_seed_data.sql
-- Seed data: cities, districts, neighborhoods, property types,
-- asset classes (Jeddah-first)
-- ============================================================

-- ============================================================
-- Cities
-- ============================================================
INSERT INTO public.cities (id, name, name_ar, slug, country, is_primary) VALUES
    ('a1000000-0000-0000-0000-000000000001', 'Jeddah',   'جدة',           'jeddah',   'SA', true),
    ('a1000000-0000-0000-0000-000000000002', 'Riyadh',   'الرياض',        'riyadh',   'SA', false),
    ('a1000000-0000-0000-0000-000000000003', 'Dammam',   'الدمام',        'dammam',   'SA', false),
    ('a1000000-0000-0000-0000-000000000004', 'Makkah',   'مكة المكرمة',   'makkah',   'SA', false);

-- ============================================================
-- Districts (Jeddah)
-- ============================================================
INSERT INTO public.districts (id, city_id, name, name_ar, slug) VALUES
    ('b1000000-0000-0000-0000-000000000001', 'a1000000-0000-0000-0000-000000000001', 'North Jeddah',   'شمال جدة',  'north-jeddah'),
    ('b1000000-0000-0000-0000-000000000002', 'a1000000-0000-0000-0000-000000000001', 'Central Jeddah', 'وسط جدة',   'central-jeddah'),
    ('b1000000-0000-0000-0000-000000000003', 'a1000000-0000-0000-0000-000000000001', 'East Jeddah',    'شرق جدة',   'east-jeddah'),
    ('b1000000-0000-0000-0000-000000000004', 'a1000000-0000-0000-0000-000000000001', 'South Jeddah',   'جنوب جدة',  'south-jeddah');

-- Districts (Riyadh — for secondary neighborhoods)
INSERT INTO public.districts (id, city_id, name, name_ar, slug) VALUES
    ('b1000000-0000-0000-0000-000000000005', 'a1000000-0000-0000-0000-000000000002', 'North Riyadh',   'شمال الرياض', 'north-riyadh');

-- Districts (Dammam — for secondary neighborhoods)
INSERT INTO public.districts (id, city_id, name, name_ar, slug) VALUES
    ('b1000000-0000-0000-0000-000000000006', 'a1000000-0000-0000-0000-000000000003', 'Central Dammam',  'وسط الدمام',  'central-dammam');

-- ============================================================
-- Neighborhoods — 12 Jeddah + 5 secondary
-- ============================================================

-- Jeddah: North
INSERT INTO public.neighborhoods (id, district_id, city_id, name, name_ar, slug, latitude, longitude, description, description_ar) VALUES
    ('c1000000-0000-0000-0000-000000000001', 'b1000000-0000-0000-0000-000000000001', 'a1000000-0000-0000-0000-000000000001',
     'Al Shati', 'الشاطئ', 'al-shati',
     21.6500000, 39.1100000,
     'Premium waterfront district in North Jeddah with luxury towers and upscale residences.',
     'حي ساحلي راقٍ في شمال جدة يضم أبراجاً فاخرة ومساكن عالية المستوى.'),

    ('c1000000-0000-0000-0000-000000000002', 'b1000000-0000-0000-0000-000000000001', 'a1000000-0000-0000-0000-000000000001',
     'Obhur Al Shamaliyah', 'أبحر الشمالية', 'obhur-al-shamaliyah',
     21.7600000, 39.1300000,
     'Rapidly developing coastal area with new compounds and resort-style living.',
     'منطقة ساحلية سريعة التطور تضم مجمعات سكنية جديدة ونمط معيشة منتجعي.'),

    ('c1000000-0000-0000-0000-000000000003', 'b1000000-0000-0000-0000-000000000001', 'a1000000-0000-0000-0000-000000000001',
     'Al Naeem', 'النعيم', 'al-naeem',
     21.6700000, 39.1500000,
     'Growing residential hub in north Jeddah with modern infrastructure.',
     'مركز سكني متنامٍ في شمال جدة يتميز ببنية تحتية حديثة.'),

    ('c1000000-0000-0000-0000-000000000004', 'b1000000-0000-0000-0000-000000000001', 'a1000000-0000-0000-0000-000000000001',
     'Al Rabwah', 'الربوة', 'al-rabwah',
     21.6800000, 39.1700000,
     'Emerging residential district showing early growth signals.',
     'حي سكني ناشئ يُظهر إشارات نمو مبكرة.'),

    ('c1000000-0000-0000-0000-000000000005', 'b1000000-0000-0000-0000-000000000001', 'a1000000-0000-0000-0000-000000000001',
     'Al Murjan', 'المرجان', 'al-murjan',
     21.6600000, 39.1200000,
     'Established north Jeddah neighborhood with strong market activity.',
     'حي راسخ في شمال جدة يشهد نشاطاً سوقياً قوياً.');

-- Jeddah: Central
INSERT INTO public.neighborhoods (id, district_id, city_id, name, name_ar, slug, latitude, longitude, description, description_ar) VALUES
    ('c1000000-0000-0000-0000-000000000006', 'b1000000-0000-0000-0000-000000000002', 'a1000000-0000-0000-0000-000000000001',
     'Al Zahra', 'الزهراء', 'al-zahra',
     21.5800000, 39.1700000,
     'Well-established central Jeddah district with stable property values.',
     'حي عريق في وسط جدة يتميز باستقرار قيم العقارات.'),

    ('c1000000-0000-0000-0000-000000000007', 'b1000000-0000-0000-0000-000000000002', 'a1000000-0000-0000-0000-000000000001',
     'Al Rawdah', 'الروضة', 'al-rawdah',
     21.5700000, 39.1900000,
     'Central residential area with early opportunity indicators.',
     'منطقة سكنية وسطية تُظهر مؤشرات فرص مبكرة.'),

    ('c1000000-0000-0000-0000-000000000008', 'b1000000-0000-0000-0000-000000000002', 'a1000000-0000-0000-0000-000000000001',
     'Al Salamah', 'السلامة', 'al-salamah',
     21.5900000, 39.1800000,
     'Stable central neighborhood favored by families.',
     'حي وسطي مستقر يفضله العائلات.'),

    ('c1000000-0000-0000-0000-000000000009', 'b1000000-0000-0000-0000-000000000002', 'a1000000-0000-0000-0000-000000000001',
     'Al Hamra', 'الحمراء', 'al-hamra',
     21.5600000, 39.2000000,
     'Active central district with high transaction volume and price momentum.',
     'حي وسطي نشط يشهد حجم صفقات مرتفع وزخم سعري.'),

    ('c1000000-0000-0000-0000-000000000010', 'b1000000-0000-0000-0000-000000000002', 'a1000000-0000-0000-0000-000000000001',
     'Al Safa', 'الصفا', 'al-safa',
     21.5750000, 39.1850000,
     'Steady central Jeddah district with balanced market dynamics.',
     'حي مستقر في وسط جدة يتميز بديناميكيات سوقية متوازنة.');

-- Jeddah: East
INSERT INTO public.neighborhoods (id, district_id, city_id, name, name_ar, slug, latitude, longitude, description, description_ar) VALUES
    ('c1000000-0000-0000-0000-000000000011', 'b1000000-0000-0000-0000-000000000003', 'a1000000-0000-0000-0000-000000000001',
     'Al Bawadi', 'البوادي', 'al-bawadi',
     21.5500000, 39.2200000,
     'Developing east Jeddah area with emerging investment potential.',
     'منطقة متطورة في شرق جدة تتميز بإمكانات استثمارية ناشئة.');

-- Jeddah: South
INSERT INTO public.neighborhoods (id, district_id, city_id, name, name_ar, slug, latitude, longitude, description, description_ar) VALUES
    ('c1000000-0000-0000-0000-000000000012', 'b1000000-0000-0000-0000-000000000004', 'a1000000-0000-0000-0000-000000000001',
     'Al Faisaliyah', 'الفيصلية', 'al-faisaliyah-jeddah',
     21.4900000, 39.1800000,
     'South Jeddah district with lower price points and weak market activity.',
     'حي في جنوب جدة بأسعار منخفضة ونشاط سوقي ضعيف.');

-- ============================================================
-- Secondary neighborhoods: Riyadh
-- ============================================================
INSERT INTO public.neighborhoods (id, district_id, city_id, name, name_ar, slug, latitude, longitude, description, description_ar) VALUES
    ('c1000000-0000-0000-0000-000000000013', 'b1000000-0000-0000-0000-000000000005', 'a1000000-0000-0000-0000-000000000002',
     'Al Olaya', 'العليا', 'al-olaya',
     24.7000000, 46.6900000,
     'Prime commercial and residential district in central Riyadh.',
     'حي تجاري وسكني رئيسي في وسط الرياض.'),

    ('c1000000-0000-0000-0000-000000000014', 'b1000000-0000-0000-0000-000000000005', 'a1000000-0000-0000-0000-000000000002',
     'Al Narjis', 'النرجس', 'al-narjis',
     24.8200000, 46.6200000,
     'Modern suburban neighborhood in north Riyadh.',
     'حي سكني حديث في شمال الرياض.'),

    ('c1000000-0000-0000-0000-000000000015', 'b1000000-0000-0000-0000-000000000005', 'a1000000-0000-0000-0000-000000000002',
     'Hittin', 'حطين', 'hittin',
     24.7700000, 46.6100000,
     'Upscale residential neighborhood in Riyadh.',
     'حي سكني راقٍ في الرياض.');

-- ============================================================
-- Secondary neighborhoods: Dammam
-- ============================================================
INSERT INTO public.neighborhoods (id, district_id, city_id, name, name_ar, slug, latitude, longitude, description, description_ar) VALUES
    ('c1000000-0000-0000-0000-000000000016', 'b1000000-0000-0000-0000-000000000006', 'a1000000-0000-0000-0000-000000000003',
     'Al Shati Al Sharqi', 'الشاطئ الشرقي', 'al-shati-al-sharqi',
     26.4300000, 50.1100000,
     'Eastern waterfront district in Dammam.',
     'حي ساحلي شرقي في الدمام.'),

    ('c1000000-0000-0000-0000-000000000017', 'b1000000-0000-0000-0000-000000000006', 'a1000000-0000-0000-0000-000000000003',
     'Al Faisaliyah', 'الفيصلية', 'al-faisaliyah-dammam',
     26.4200000, 50.0900000,
     'Central Dammam district with mixed-use development.',
     'حي وسطي في الدمام يضم تطويراً متعدد الاستخدامات.');

-- ============================================================
-- Property Types
-- ============================================================
INSERT INTO public.property_types (id, name, name_ar, slug, category) VALUES
    ('d1000000-0000-0000-0000-000000000001', 'Apartment',         'شقة',           'apartment',          'residential'),
    ('d1000000-0000-0000-0000-000000000002', 'Villa',             'فيلا',          'villa',              'residential'),
    ('d1000000-0000-0000-0000-000000000003', 'Residential Land',  'أرض سكنية',     'residential-land',   'land'),
    ('d1000000-0000-0000-0000-000000000004', 'Commercial Land',   'أرض تجارية',    'commercial-land',    'land'),
    ('d1000000-0000-0000-0000-000000000005', 'Office',            'مكتب',          'office',             'commercial');

-- ============================================================
-- Asset Classes
-- ============================================================
INSERT INTO public.asset_classes (id, name, name_ar) VALUES
    ('e1000000-0000-0000-0000-000000000001', 'Residential',  'سكني'),
    ('e1000000-0000-0000-0000-000000000002', 'Commercial',   'تجاري'),
    ('e1000000-0000-0000-0000-000000000003', 'Land',         'أراضي'),
    ('e1000000-0000-0000-0000-000000000004', 'Mixed-Use',    'متعدد الاستخدامات'),
    ('e1000000-0000-0000-0000-000000000005', 'Industrial',   'صناعي');
