import { computeInvoiceTotals, computeLineTotalFils } from '@/lib/format';
import type {
  ActivityEvent,
  CompanySettings,
  Customer,
  DemoDatabase,
  Expense,
  ExpenseCategory,
  Invoice,
  InvoiceLineItem,
  InvoiceStatus,
  PaymentMethod,
} from '@/types/domain';

export const DEMO_TODAY = '2026-12-05';

function createRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state += 0x6d2b79f5;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function addDays(isoDate: string, days: number): string {
  const date = new Date(`${isoDate}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

function diffDays(a: string, b: string): number {
  const msA = new Date(`${a}T12:00:00Z`).getTime();
  const msB = new Date(`${b}T12:00:00Z`).getTime();
  return Math.round((msB - msA) / 86_400_000);
}

const CUSTOMER_SEED_DATA: Array<{
  nameAr: string;
  nameEn: string;
  contactAr: string;
  contactEn: string;
  cityAr: string;
  cityEn: string;
  areaAr: string;
  areaEn: string;
  slug: string;
}> = [
  {
    nameAr: 'شركة المنار للهندسة الكهروميكانيكية',
    nameEn: 'Al-Manar Electromechanical Co.',
    contactAr: 'م. عمر الشوابكة',
    contactEn: 'Eng. Omar Al-Shawabkeh',
    cityAr: 'عمّان',
    cityEn: 'Amman',
    areaAr: 'خلدا',
    areaEn: 'Khalda',
    slug: 'manar-em',
  },
  {
    nameAr: 'مجمع الشميساني الطبي التخصصي',
    nameEn: 'Shmeisani Specialty Medical Center',
    contactAr: 'د. ليلى أبو غزالة',
    contactEn: 'Dr. Laila Abu Ghazaleh',
    cityAr: 'عمّان',
    cityEn: 'Amman',
    areaAr: 'الشميساني',
    areaEn: 'Shmeisani',
    slug: 'shmeisani-med',
  },
  {
    nameAr: 'مخابز السنبلة الذهبية',
    nameEn: 'Golden Spike Bakeries LLC',
    contactAr: 'أحمد العطيات',
    contactEn: 'Ahmad Al-Atiyat',
    cityAr: 'عمّان',
    cityEn: 'Amman',
    areaAr: 'بيادر وادي السير',
    areaEn: 'Bayader Wadi Al-Seer',
    slug: 'golden-spike',
  },
  {
    nameAr: 'مؤسسة الروافد للتجارة والتوزيع',
    nameEn: 'Al-Rawafid Trade & Distribution',
    contactAr: 'خالد النسور',
    contactEn: 'Khaled Al-Nsour',
    cityAr: 'عمّان',
    cityEn: 'Amman',
    areaAr: 'المقابلين',
    areaEn: 'Al-Muqabalin',
    slug: 'rawafid-trade',
  },
  {
    nameAr: 'استوديو قوس للتصميم المعماري',
    nameEn: 'Qaws Architectural Studio',
    contactAr: 'م. سارة الخصاونة',
    contactEn: 'Arch. Sarah Al-Khasawneh',
    cityAr: 'عمّان',
    cityEn: 'Amman',
    areaAr: 'جبل عمّان',
    areaEn: 'Jabal Amman',
    slug: 'qaws-arch',
  },
  {
    nameAr: 'شركة العقبة للخدمات البحرية المساندة',
    nameEn: 'Aqaba Marine Support Services',
    contactAr: 'رامي الفايز',
    contactEn: 'Rami Al-Fayez',
    cityAr: 'العقبة',
    cityEn: 'Aqaba',
    areaAr: 'المنطقة التجارية',
    areaEn: 'Commercial Zone',
    slug: 'aqaba-marine',
  },
  {
    nameAr: 'مصنع البتراء لصناعة العبوات الورقية',
    nameEn: 'Petra Paper Packaging Factory',
    contactAr: 'زيد الطراونة',
    contactEn: 'Zaid Al-Tarawneh',
    cityAr: 'الزرقاء',
    cityEn: 'Zarqa',
    areaAr: 'المنطقة الحرة',
    areaEn: 'Free Zone',
    slug: 'petra-pack',
  },
  {
    nameAr: 'شركة الشمال لأنظمة الطاقة الشمسية',
    nameEn: 'North Solar Energy Systems',
    contactAr: 'م. حسام عبيدات',
    contactEn: 'Eng. Hussam Obeidat',
    cityAr: 'إربد',
    cityEn: 'Irbid',
    areaAr: 'شارع الجامعة',
    areaEn: 'University St.',
    slug: 'north-solar',
  },
  {
    nameAr: 'مطاعم السهل الأخضر للضيافة',
    nameEn: 'Green Plain Hospitality Group',
    contactAr: 'ندى الصرايرة',
    contactEn: 'Nada Al-Sarayrah',
    cityAr: 'عمّان',
    cityEn: 'Amman',
    areaAr: 'عبدون',
    areaEn: 'Abdoun',
    slug: 'green-plain',
  },
  {
    nameAr: 'شركة البريق للحلول الرقمية',
    nameEn: 'Al-Bareeq Digital Solutions',
    contactAr: 'فراس الحديدي',
    contactEn: 'Feras Al-Hadidi',
    cityAr: 'عمّان',
    cityEn: 'Amman',
    areaAr: 'تلاع العلي',
    areaEn: "Tla' Al-Ali",
    slug: 'bareeq-digital',
  },
  {
    nameAr: 'مركز مأدبا للفسيفساء والحرف',
    nameEn: 'Madaba Mosaic & Crafts Center',
    contactAr: 'جورج حداد',
    contactEn: 'George Haddad',
    cityAr: 'مأدبا',
    cityEn: 'Madaba',
    areaAr: 'وسط المدينة',
    areaEn: 'Downtown',
    slug: 'madaba-crafts',
  },
  {
    nameAr: 'صيدليات الشفاء المتحدة',
    nameEn: 'Al-Shifa United Pharmacies',
    contactAr: 'د. هبة المجالي',
    contactEn: 'Dr. Hiba Al-Majali',
    cityAr: 'عمّان',
    cityEn: 'Amman',
    areaAr: 'الصويفية',
    areaEn: 'Sweifieh',
    slug: 'shifa-pharma',
  },
  {
    nameAr: 'شركة المسار السريع للنقل البري',
    nameEn: 'Fast Track Overland Transport',
    contactAr: 'سالم الزعبي',
    contactEn: 'Salem Al-Zoubi',
    cityAr: 'الزرقاء',
    cityEn: 'Zarqa',
    areaAr: 'الزرقاء الجديدة',
    areaEn: 'New Zarqa',
    slug: 'fast-track',
  },
  {
    nameAr: 'مطبعة حروف عمّان الحديثة',
    nameEn: 'Amman Modern Letters Press',
    contactAr: 'مازن الدباس',
    contactEn: 'Mazen Al-Dabbas',
    cityAr: 'عمّان',
    cityEn: 'Amman',
    areaAr: 'ماركا',
    areaEn: 'Marka',
    slug: 'modern-letters',
  },
  {
    nameAr: 'شركة الواحة لتجهيزات المكاتب',
    nameEn: 'Al-Waha Office Outfitters',
    contactAr: 'دانا البشير',
    contactEn: 'Dana Al-Bashir',
    cityAr: 'عمّان',
    cityEn: 'Amman',
    areaAr: 'أم أذينة',
    areaEn: 'Um Uthaina',
    slug: 'waha-office',
  },
  {
    nameAr: 'مختبرات اليرموك للتحاليل المخبرية',
    nameEn: 'Yarmouk Diagnostic Labs',
    contactAr: 'د. بلال ملكاوي',
    contactEn: 'Dr. Bilal Malkawi',
    cityAr: 'إربد',
    cityEn: 'Irbid',
    areaAr: 'الحصن',
    areaEn: 'Al-Hosn',
    slug: 'yarmouk-labs',
  },
  {
    nameAr: 'شركة دابوق للتطوير العقاري المحدودة',
    nameEn: 'Dabouq Property Management LLC',
    contactAr: 'طلال القيسي',
    contactEn: 'Talal Al-Qaisi',
    cityAr: 'عمّان',
    cityEn: 'Amman',
    areaAr: 'دابوق',
    areaEn: 'Dabouq',
    slug: 'dabouq-prop',
  },
  {
    nameAr: 'مؤسسة السنديان للأخشاب والديكور',
    nameEn: 'Al-Sindyan Timber & Fitout',
    contactAr: 'يوسف خوري',
    contactEn: 'Yousef Khoury',
    cityAr: 'عمّان',
    cityEn: 'Amman',
    areaAr: 'القويسمة',
    areaEn: 'Al-Quwaysimah',
    slug: 'sindyan-fitout',
  },
  {
    nameAr: 'شركة جرش للزيوت والمنتجات الغذائية',
    nameEn: 'Jerash Olive & Food Co.',
    contactAr: 'منير العتوم',
    contactEn: 'Muneer Al-Atoum',
    cityAr: 'جرش',
    cityEn: 'Jerash',
    areaAr: 'المنطقة الصناعية',
    areaEn: 'Industrial Zone',
    slug: 'jerash-foods',
  },
  {
    nameAr: 'عيادة الابتسامة لطب الأسنان',
    nameEn: 'Al-Ibtisama Dental Clinic',
    contactAr: 'د. نور الحسن',
    contactEn: 'Dr. Noor Al-Hassan',
    cityAr: 'عمّان',
    cityEn: 'Amman',
    areaAr: 'الدوار الخامس',
    areaEn: '5th Circle',
    slug: 'ibtisama-dental',
  },
  {
    nameAr: 'شركة نسيم للتبريد والتكييف المركزي',
    nameEn: 'Naseem HVAC & Refrigeration',
    contactAr: 'م. معن القضاه',
    contactEn: 'Eng. Maen Al-Qudah',
    cityAr: 'عمّان',
    cityEn: 'Amman',
    areaAr: 'الجبيهة',
    areaEn: 'Al-Jubeiha',
    slug: 'naseem-hvac',
  },
  {
    nameAr: 'أكاديمية الرواد للتدريب المهني',
    nameEn: 'Al-Ruwad Vocational Academy',
    contactAr: 'ريم البطاينة',
    contactEn: 'Reem Al-Batayneh',
    cityAr: 'عمّان',
    cityEn: 'Amman',
    areaAr: 'شارع المدينة المنورة',
    areaEn: 'Madina Munawara St.',
    slug: 'ruwad-academy',
  },
  {
    nameAr: 'شركة الخليجية للتخليص الجمركي',
    nameEn: 'Gulf Corridor Customs Clearance',
    contactAr: 'عبدالله الرواشدة',
    contactEn: 'Abdullah Al-Rawashdeh',
    cityAr: 'العقبة',
    cityEn: 'Aqaba',
    areaAr: 'منطقة الميناء',
    areaEn: 'Port District',
    slug: 'gulf-customs',
  },
  {
    nameAr: 'محمصة نجد للقهوة والمكسرات',
    nameEn: 'Najd Roastery & Nuts',
    contactAr: 'سمير أبو عودة',
    contactEn: 'Samir Abu Odeh',
    cityAr: 'عمّان',
    cityEn: 'Amman',
    areaAr: 'مرج الحمام',
    areaEn: 'Marj Al-Hamam',
    slug: 'najd-roastery',
  },
  {
    nameAr: 'مؤسسة الفجر لقطع غيار المركبات',
    nameEn: 'Al-Fajr Auto Parts Co.',
    contactAr: 'كريم الهباهبة',
    contactEn: 'Kareem Al-Habahbeh',
    cityAr: 'عمّان',
    cityEn: 'Amman',
    areaAr: 'وادي الرمم',
    areaEn: 'Wadi Al-Rimam',
    slug: 'fajr-auto',
  },
  {
    nameAr: 'شركة أطياف لتنظيم المعارض',
    nameEn: 'Atyaf Events & Exhibitions',
    contactAr: 'لينا السالم',
    contactEn: 'Lina Al-Salem',
    cityAr: 'عمّان',
    cityEn: 'Amman',
    areaAr: 'العبدلي',
    areaEn: 'Al-Abdali',
    slug: 'atyaf-events',
  },
  {
    nameAr: 'مصنع البلقاء للمنظفات الصناعية',
    nameEn: 'Al-Balqa Industrial Detergents',
    contactAr: 'عدنان العواملة',
    contactEn: 'Adnan Al-Awamleh',
    cityAr: 'السلط',
    cityEn: 'Salt',
    areaAr: 'المنطقة الحرفية',
    areaEn: 'Craft Zone',
    slug: 'balqa-detergents',
  },
  {
    nameAr: 'شركة ضياء للأنظمة الأمنية والشبكات',
    nameEn: 'Diya Security & Network Systems',
    contactAr: 'م. غيث البرغوثي',
    contactEn: 'Eng. Ghaith Al-Barghouthi',
    cityAr: 'عمّان',
    cityEn: 'Amman',
    areaAr: 'الشميساني',
    areaEn: 'Shmeisani',
    slug: 'diya-security',
  },
  {
    nameAr: 'دار الكتب العلمية للنشر والتوزيع',
    nameEn: 'Scientific Books Publishing House',
    contactAr: 'وليد الكردي',
    contactEn: 'Waleed Al-Kurdi',
    cityAr: 'عمّان',
    cityEn: 'Amman',
    areaAr: 'وسط البلد',
    areaEn: 'Downtown Amman',
    slug: 'scientific-books',
  },
  {
    nameAr: 'مزارع الغور الحديثة للتعبئة',
    nameEn: 'Jordan Valley Modern Packing',
    contactAr: 'صالح العدوان',
    contactEn: 'Saleh Al-Adwan',
    cityAr: 'البلقاء',
    cityEn: 'Al-Balqa',
    areaAr: 'الشونة الجنوبية',
    areaEn: 'South Shuna',
    slug: 'valley-packing',
  },
  {
    nameAr: 'شركة قمم للاستشارات المحاسبية',
    nameEn: 'Qimam Advisory Services',
    contactAr: 'جمانة الحمود',
    contactEn: 'Jumana Al-Hmoud',
    cityAr: 'عمّان',
    cityEn: 'Amman',
    areaAr: 'الدوار السابع',
    areaEn: '7th Circle',
    slug: 'qimam-advisory',
  },
  {
    nameAr: 'فندق الواحة الصغير للسياحة',
    nameEn: 'Oasis Boutique Inn',
    contactAr: 'نايف البدور',
    contactEn: 'Nayef Al-Bdoor',
    cityAr: 'العقبة',
    cityEn: 'Aqaba',
    areaAr: 'الكورنيش',
    areaEn: 'Corniche',
    slug: 'oasis-inn',
  },
  {
    nameAr: 'مؤسسة الرؤية للبصريات',
    nameEn: 'Al-Roya Optics Center',
    contactAr: 'سمر التل',
    contactEn: 'Samar Al-Tal',
    cityAr: 'إربد',
    cityEn: 'Irbid',
    areaAr: 'وسط إربد',
    areaEn: 'Central Irbid',
    slug: 'roya-optics',
  },
  {
    nameAr: 'شركة السد للأعمال الإنشائية',
    nameEn: 'Al-Sadd Civil Contracting',
    contactAr: 'م. باسل المعشر',
    contactEn: 'Eng. Basel Al-Muasher',
    cityAr: 'عمّان',
    cityEn: 'Amman',
    areaAr: 'أم السماق',
    areaEn: 'Um Al-Summaq',
    slug: 'sadd-civil',
  },
  {
    nameAr: 'مركز نبض العلاج الطبيعي',
    nameEn: 'Haraka Physiotherapy Clinic',
    contactAr: 'د. زينة أبو رمان',
    contactEn: 'Dr. Zeina Abu Rumman',
    cityAr: 'عمّان',
    cityEn: 'Amman',
    areaAr: 'الرابية',
    areaEn: 'Al-Rabieh',
    slug: 'haraka-physio',
  },
  {
    nameAr: 'مؤسسة القلعة للتوريدات المكتبية',
    nameEn: 'Al-Qalaa Stationery & Print',
    contactAr: 'هاني الصمادي',
    contactEn: 'Hani Al-Smadi',
    cityAr: 'عمّان',
    cityEn: 'Amman',
    areaAr: 'جبل الحسين',
    areaEn: 'Jabal Al-Hussein',
    slug: 'qalaa-stationery',
  },
  {
    nameAr: 'شركة سحاب للتغليف البلاستيكي',
    nameEn: 'Sahab Polymer Packaging',
    contactAr: 'تامر الخشمان',
    contactEn: 'Tamer Al-Khushman',
    cityAr: 'عمّان',
    cityEn: 'Amman',
    areaAr: 'سحاب الصناعية',
    areaEn: 'Sahab Industrial',
    slug: 'sahab-polymer',
  },
  {
    nameAr: 'جمعية التراث للحرف اليدوية',
    nameEn: 'Heritage Artisans Cooperative',
    contactAr: 'فاطمة البقاعين',
    contactEn: 'Fatima Al-Bqaain',
    cityAr: 'مأدبا',
    cityEn: 'Madaba',
    areaAr: 'الفيصلية',
    areaEn: 'Faisaliyah',
    slug: 'heritage-coop',
  },
  {
    nameAr: 'شركة الأفق السحابي للاتصالات',
    nameEn: 'Cloud Horizon Telecom Demo',
    contactAr: 'نادر العجلوني',
    contactEn: 'Nader Al-Ajlouni',
    cityAr: 'عمّان',
    cityEn: 'Amman',
    areaAr: 'مجمع الأعمال',
    areaEn: 'Business District',
    slug: 'cloud-horizon',
  },
  {
    nameAr: 'ورشة الميزان الذهبي للصيانة الصناعية',
    nameEn: 'Precision Industrial Maintenance',
    contactAr: 'عماد الشريدة',
    contactEn: 'Imad Al-Shreideh',
    cityAr: 'الزرقاء',
    cityEn: 'Zarqa',
    areaAr: 'الهاشمية',
    areaEn: 'Al-Hashimiyya',
    slug: 'precision-maint',
  },
];

const LINE_ITEM_CATALOG: Array<{
  descriptionAr: string;
  descriptionEn: string;
  unitPriceFils: number;
  maxQty: number;
}> = [
  {
    descriptionAr: 'توريد لوحات توزيع كهربائية فرعية (24 خط)',
    descriptionEn: 'Supply of 24-way sub-distribution electrical panels',
    unitPriceFils: 245_000,
    maxQty: 5,
  },
  {
    descriptionAr: 'وحدات إضاءة LED صناعية عالية الكفاءة 150 واط',
    descriptionEn: 'High-efficiency 150W industrial LED lighting units',
    unitPriceFils: 42_500,
    maxQty: 18,
  },
  {
    descriptionAr: 'عقد صيانة وقائية ربع سنوي لأنظمة التكييف',
    descriptionEn: 'Quarterly preventive HVAC maintenance contract',
    unitPriceFils: 380_000,
    maxQty: 2,
  },
  {
    descriptionAr: 'تركيب ومعايرة شبكة ألياف ضوئية داخلية',
    descriptionEn: 'Internal fiber-optic cabling installation & calibration',
    unitPriceFils: 510_000,
    maxQty: 2,
  },
  {
    descriptionAr: 'قواطع حماية حرارية ثلاثية الطور (32 أمبير)',
    descriptionEn: 'Three-phase thermal circuit breakers (32A)',
    unitPriceFils: 28_750,
    maxQty: 20,
  },
  {
    descriptionAr: 'مجموعة حساسات حرارة ورطوبة للمستودعات',
    descriptionEn: 'Warehouse temperature & humidity sensor kit',
    unitPriceFils: 96_000,
    maxQty: 6,
  },
  {
    descriptionAr: 'استضافة وخطة دعم فني شهرية للأنظمة السحابية',
    descriptionEn: 'Monthly cloud infrastructure & technical support retainer',
    unitPriceFils: 275_000,
    maxQty: 3,
  },
  {
    descriptionAr: 'منظمات جهد إلكترونية للعيادات والمختبرات',
    descriptionEn: 'Electronic voltage stabilizers for clinics & labs',
    unitPriceFils: 165_000,
    maxQty: 4,
  },
  {
    descriptionAr: 'مستلزمات تغليف وشحن قياسية (صناديق مقواة)',
    descriptionEn: 'Standard reinforced shipping & packaging cartons (bundle)',
    unitPriceFils: 18_500,
    maxQty: 25,
  },
  {
    descriptionAr: 'خدمة فحص وتشخيص أعطال الموقع الميداني',
    descriptionEn: 'On-site field diagnostics and inspection visit',
    unitPriceFils: 85_000,
    maxQty: 3,
  },
  {
    descriptionAr: 'أجهزة قراءة باركود لاسلكية للمخازن',
    descriptionEn: 'Wireless warehouse barcode scanner units',
    unitPriceFils: 74_250,
    maxQty: 8,
  },
  {
    descriptionAr: 'تجهيز محطة عمل متكاملة وموزع طاقة محمي',
    descriptionEn: 'Workstation setup with surge-protected power unit',
    unitPriceFils: 135_000,
    maxQty: 5,
  },
];

const EXPENSE_TEMPLATES: Array<{
  category: ExpenseCategory;
  vendorAr: string;
  vendorEn: string;
  minFils: number;
  maxFils: number;
}> = [
  {
    category: 'salaries',
    vendorAr: 'كشف الرواتب والضمان الاجتماعي الشهري',
    vendorEn: 'Monthly Payroll & Social Security',
    minFils: 4_100_000,
    maxFils: 4_850_000,
  },
  {
    category: 'rent_utilities',
    vendorAr: 'برج خلدا للأعمال — إيجار المكتب والمستودع',
    vendorEn: 'Khalda Business Center — Office & Depot Rent',
    minFils: 1_250_000,
    maxFils: 1_350_000,
  },
  {
    category: 'rent_utilities',
    vendorAr: 'فواتير الكهرباء والمياه والتدفئة (تقديري)',
    vendorEn: 'Electricity, Water & Utility Charges',
    minFils: 220_000,
    maxFils: 390_000,
  },
  {
    category: 'cloud_telecom',
    vendorAr: 'الاتصالات السحابية وخطوط الإنترنت التجريبية',
    vendorEn: 'Cloud Hosting & Fiber Telecom Plan',
    minFils: 185_000,
    maxFils: 265_000,
  },
  {
    category: 'logistics_fuel',
    vendorAr: 'محطات الوقود وصيانة مركبات التوزيع',
    vendorEn: 'Fleet Fuel & Delivery Vehicle Maintenance',
    minFils: 310_000,
    maxFils: 540_000,
  },
  {
    category: 'inventory_supplies',
    vendorAr: 'مستودعات التوريد المركزية — قطع غيار ومواد خام',
    vendorEn: 'Central Wholesale Depot — Components & Stock',
    minFils: 1_850_000,
    maxFils: 3_400_000,
  },
  {
    category: 'inventory_supplies',
    vendorAr: 'شركة المدار للتخليص والشحن الداخلي',
    vendorEn: 'Al-Madar Freight & Local Clearance',
    minFils: 480_000,
    maxFils: 920_000,
  },
  {
    category: 'marketing_legal',
    vendorAr: 'مكتب التدقيق والمحاماة التجارية — أتعاب شهرية',
    vendorEn: 'Commercial Audit & Legal Retainer',
    minFils: 240_000,
    maxFils: 420_000,
  },
];

export const DEFAULT_SETTINGS: CompanySettings = {
  companyNameAr: 'شركة نبض للتوريدات التقنية ذ.م.م',
  companyNameEn: 'Nabd Technical Supplies LLC',
  taxNumber: '900148200',
  addressAr: 'شارع وصفي التل، خلدا، عمّان، الأردن',
  addressEn: 'Wasfi Al-Tal St., Khalda, Amman, Jordan',
  phone: '+962 70 000 0190',
  email: 'billing@nabd-demo.jo',
  defaultTaxRatePercent: 16,
  notifications: {
    overdueAlerts: true,
    overdueGraceDays: 7,
    paymentToasts: true,
    weeklyDigest: true,
  },
};

export function createSeedDatabase(): DemoDatabase {
  const rand = createRng(20261205);

  const customers: Customer[] = CUSTOMER_SEED_DATA.map((item, idx) => {
    const seq = idx + 1;
    const suffix = String(100 + seq).padStart(4, '0');
    const createdMonth = String((idx % 10) + 1).padStart(2, '0');
    const createdDay = String(((idx * 3) % 24) + 1).padStart(2, '0');
    return {
      id: `cust-${String(seq).padStart(3, '0')}`,
      code: `CUST-${String(seq).padStart(3, '0')}`,
      nameAr: item.nameAr,
      nameEn: item.nameEn,
      contactNameAr: item.contactAr,
      contactNameEn: item.contactEn,
      cityAr: item.cityAr,
      cityEn: item.cityEn,
      neighborhoodAr: item.areaAr,
      neighborhoodEn: item.areaEn,
      phone: `+962 70 000 ${suffix}`,
      email: `accounts@${item.slug}.example.jo`,
      taxNumber: `900${String(214500 + seq * 37)}`,
      createdAt: `2025-${createdMonth}-${createdDay}`,
    };
  });

  const paymentMethods: PaymentMethod[] = ['cliq', 'bank_transfer', 'cheque', 'cash'];
  const invoices: Invoice[] = [];
  const totalInvoices = 150;

  // Spread 150 invoices across 12 months: 2026-01 through 2026-12 (up to 2026-12-05)
  for (let i = 0; i < totalInvoices; i++) {
    const seq = i + 1;
    const monthIndex = Math.min(11, Math.floor((i / totalInvoices) * 12));
    const year = 2026;
    const month = monthIndex + 1;
    const maxDay = month === 12 ? 4 : month === 2 ? 27 : 28;
    const day = Math.max(1, Math.min(maxDay, Math.floor(rand() * maxDay) + 1));
    const issueDate = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    const termsDays = [15, 21, 30, 30, 45][Math.floor(rand() * 5)] ?? 30;
    const dueDate = addDays(issueDate, termsDays);

    const customer = customers[Math.floor(rand() * customers.length)] ?? customers[0]!;
    const lineCount = Math.floor(rand() * 3) + 1;
    const usedIndices = new Set<number>();
    const lineItems: InvoiceLineItem[] = [];

    for (let li = 0; li < lineCount; li++) {
      let itemIdx = Math.floor(rand() * LINE_ITEM_CATALOG.length);
      while (usedIndices.has(itemIdx)) {
        itemIdx = (itemIdx + 1) % LINE_ITEM_CATALOG.length;
      }
      usedIndices.add(itemIdx);
      const catalogItem = LINE_ITEM_CATALOG[itemIdx]!;
      const quantity = Math.floor(rand() * catalogItem.maxQty) + 1;
      const variance = 0.92 + rand() * 0.16;
      const unitPriceFils = Math.round((catalogItem.unitPriceFils * variance) / 250) * 250;
      lineItems.push({
        id: `li-${seq}-${li + 1}`,
        descriptionAr: catalogItem.descriptionAr,
        descriptionEn: catalogItem.descriptionEn,
        quantity,
        unitPriceFils,
        lineTotalFils: computeLineTotalFils(quantity, unitPriceFils),
      });
    }

    const taxRatePercent = rand() < 0.08 ? 0 : 16;
    const { subtotalFils, taxFils, totalFils } = computeInvoiceTotals(lineItems, taxRatePercent);

    // Determine realistic status anchored around DEMO_TODAY = 2026-12-05
    let status: InvoiceStatus;
    let paidDate: string | undefined;
    let paymentMethod: PaymentMethod | undefined;

    const daysPastDue = diffDays(dueDate, DEMO_TODAY);
    const roll = rand();

    if (daysPastDue <= 0) {
      // Recent / not yet due
      if (roll < 0.24) {
        status = 'draft';
      } else if (roll < 0.72) {
        status = 'sent';
      } else if (roll < 0.94) {
        status = 'paid';
        const payLag = Math.max(1, Math.min(18, diffDays(issueDate, DEMO_TODAY)));
        paidDate = addDays(issueDate, payLag);
        paymentMethod = paymentMethods[Math.floor(rand() * paymentMethods.length)];
      } else {
        status = 'cancelled';
      }
    } else if (daysPastDue <= 60) {
      if (roll < 0.62) {
        status = 'paid';
        const payLag = Math.min(diffDays(issueDate, DEMO_TODAY), Math.floor(rand() * 34) + 5);
        paidDate = addDays(issueDate, payLag);
        paymentMethod = paymentMethods[Math.floor(rand() * paymentMethods.length)];
      } else if (roll < 0.9) {
        status = 'overdue';
      } else if (roll < 0.95) {
        status = 'draft';
      } else {
        status = 'cancelled';
      }
    } else {
      // Older than 60 days past due
      if (roll < 0.78) {
        status = 'paid';
        const payLag = Math.floor(rand() * 38) + 4;
        paidDate = addDays(issueDate, payLag);
        paymentMethod = paymentMethods[Math.floor(rand() * paymentMethods.length)];
      } else if (roll < 0.93) {
        status = 'overdue';
      } else {
        status = 'cancelled';
      }
    }

    invoices.push({
      id: `inv-${String(seq).padStart(4, '0')}`,
      invoiceNumber: `KD-2026-${String(seq).padStart(4, '0')}`,
      customerId: customer.id,
      status,
      issueDate,
      dueDate,
      paidDate,
      paymentMethod,
      taxRatePercent,
      subtotalFils,
      taxFils,
      totalFils,
      lineItems,
      notesAr:
        taxRatePercent === 0
          ? 'فاتورة معفاة من ضريبة المبيعات حسب بند التوريد (بيانات تجريبية).'
          : 'تستحق الفاتورة خلال مدة السداد المتفق عليها. الدفع عبر CliQ أو التحويل البنكي (تجريبي).',
      notesEn:
        taxRatePercent === 0
          ? 'Zero-rated / GST-exempt supply item (demo data).'
          : 'Due within agreed terms. Payment via CliQ or bank transfer (demo mode).',
      updatedAt: `${paidDate ?? issueDate}T10:15:00Z`,
    });
  }

  // Generate 12 months of expenses
  const expenses: Expense[] = [];
  let expCounter = 1;
  for (let m = 0; m < 12; m++) {
    const month = m + 1;
    const monthPrefix = `2026-${String(month).padStart(2, '0')}`;
    for (let t = 0; t < EXPENSE_TEMPLATES.length; t++) {
      const tpl = EXPENSE_TEMPLATES[t]!;
      const day = month === 12 ? Math.min(4, (t % 4) + 1) : Math.min(28, 3 + t * 3);
      const amountFils =
        Math.round((tpl.minFils + rand() * (tpl.maxFils - tpl.minFils)) / 500) * 500;
      expenses.push({
        id: `exp-${String(expCounter).padStart(3, '0')}`,
        date: `${monthPrefix}-${String(day).padStart(2, '0')}`,
        category: tpl.category,
        vendorAr: tpl.vendorAr,
        vendorEn: tpl.vendorEn,
        amountFils,
        reference: `EXP-2026-${String(expCounter).padStart(3, '0')}`,
      });
      expCounter++;
    }
  }

  // Build recent activity events from latest invoices
  const recentInvoices = [...invoices]
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    .slice(0, 12);

  const activities: ActivityEvent[] = recentInvoices.map((inv, idx) => {
    const type: ActivityEvent['type'] =
      inv.status === 'paid'
        ? 'invoice_paid'
        : inv.status === 'cancelled'
          ? 'invoice_cancelled'
          : inv.status === 'sent' || inv.status === 'overdue'
            ? 'invoice_sent'
            : 'invoice_created';
    return {
      id: `act-${idx + 1}`,
      timestamp: inv.updatedAt,
      actorNameAr: idx % 2 === 0 ? 'طارق الحوامدة' : 'رنا الكيلاني',
      actorNameEn: idx % 2 === 0 ? 'Tariq Al-Hawamdeh' : 'Rana Al-Kilani',
      type,
      entityId: inv.id,
      entityLabel: inv.invoiceNumber,
      amountFils: inv.totalFils,
    };
  });

  return {
    version: 1,
    customers,
    invoices,
    expenses,
    activities,
    settings: DEFAULT_SETTINGS,
    nextInvoiceSeq: totalInvoices + 1,
    nextCustomerSeq: customers.length + 1,
  };
}
