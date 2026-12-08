export type CategoryId =
  | 'plumbing'
  | 'electrical'
  | 'hvac'
  | 'contracting'
  | 'tiling'
  | 'painting'
  | 'aluminum'
  | 'brokerage'
  | 'engineering'
  | 'legal'
  | 'moving'
  | 'insulation';

export type PlanId = 'monthly_craft' | 'office_pro' | 'annual_gold';
export type ProviderStatus = 'pending' | 'approved' | 'rejected' | 'suspended';
export type RequestUrgency = 'urgent' | 'this_week' | 'scheduled';
export type RequestStatus = 'open' | 'in_progress' | 'completed' | 'cancelled';
export type PropertyType = 'apartment' | 'villa' | 'land' | 'commercial' | 'farm';
export type ListingType = 'sale' | 'rent';
export type ImageKey = 'abdoun_villa' | 'interior_craft' | 'amman_hero' | 'engineering' | 'plumbing';

export interface ServiceCategory {
  id: CategoryId;
  label: string;
  shortTitle: string;
  description: string;
  typicalServices: string;
  imageUrl?: string;
}

export const GENERATED_IMAGES: Record<ImageKey, string> = {
  amman_hero: '/src/assets/images/hero_amman_architecture_1796720788455.jpg',
  plumbing: '/src/assets/images/service_plumbing_craft_1796720789831.jpg',
  interior_craft: '/src/assets/images/service_interior_craft_1796720789202.jpg',
  engineering: '/src/assets/images/service_engineering_blueprint_1796720789108.jpg',
  abdoun_villa: '/src/assets/images/property_abdoun_villa_1796720788911.jpg',
};

export const VALIDATION_LIMITS = {
  DISPLAY_NAME_MIN: 2,
  DISPLAY_NAME_MAX: 80,
  AREAS_MAX: 140,
  AREA_MAX: 80,
  BIO_MIN: 10,
  BIO_MAX: 600,
  EMAIL_MAX: 120,
  PHONE_MIN: 7,
  PHONE_MAX: 24,
  VOUCHER_MAX: 64,
  TITLE_MIN: 4,
  TITLE_MAX: 120,
  DESC_MIN: 10,
  DESC_MAX: 800,
  RECEIPT_DATA_URL_MAX: 450000,
  EMAIL_REGEX: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
};

export const SERVICE_CATEGORIES: ServiceCategory[] = [
  {
    id: 'plumbing',
    label: 'السباكة والمواسير (مواسرجي)',
    shortTitle: 'مواسرجي وسباكة',
    description: 'تأسيس وتمديد شبكات المياه والصرف، كشف التسربات الحراري، وتركيب السخانات الشمسية والمضخات.',
    typicalServices: 'تأسيس شقق · كشف تسربات · صيانة بويلرات ومضخات',
    imageUrl: GENERATED_IMAGES.plumbing,
  },
  {
    id: 'electrical',
    label: 'الكهرباء والإنارة الذكية',
    shortTitle: 'كهربائي منازل',
    description: 'تأسيس خطوط الكهرباء، لوحات القواطع، أنظمة الطاقة الشمسية، وأنظمة المنازل الذكية وكاميرات المراقبة.',
    typicalServices: 'تأسيس فلل · طاقة شمسية · صيانة أعطال فورية',
  },
  {
    id: 'hvac',
    label: 'التكييف والتدفئة المركزية',
    shortTitle: 'تكييف وتدفئة',
    description: 'تركيب وصيانة وحدات التكييف، التدفئة تحت البلاط، البويلرات الأوروبية، وأنظمة الدكت المركزي.',
    typicalServices: 'تدفئة تحت البلاط · صيانة بويلرات · وحدات إنفرتر',
  },
  {
    id: 'contracting',
    label: 'المقاولات والإنشاءات العامة',
    shortTitle: 'مقاولات وبناء',
    description: 'بناء عظم وتشطيب تسليم مفتاح، توسعة وترميم المباني القائمة، وأعمال الحفر والأساسات.',
    typicalServices: 'بناء عظم · تشطيب كامل · ترميم شامل',
  },
  {
    id: 'tiling',
    label: 'البلاط والرخام والحجر',
    shortTitle: 'بلاط ورخام وحجر',
    description: 'تبليط البورسلان والسيراميك، تركيب الرخام الإيطالي والتركي، وجلي وتلميع الأرضيات وتلبيس حجر الواجهات.',
    typicalServices: 'بورسلان كبير · رخام وجرانيت · حجر معان وعجلون',
  },
  {
    id: 'painting',
    label: 'الدهان والديكور والجبس بورد',
    shortTitle: 'دهان وديكور',
    description: 'الدهانات الحديثة، الأسقف المستعارة والجبس بورد، بديل الخشب والرخام، وتنفيذ الواجهات المعمارية.',
    typicalServices: 'دهان أملشن وزيتي · أسقف جبس · ديكورات عصرية',
    imageUrl: GENERATED_IMAGES.interior_craft,
  },
  {
    id: 'aluminum',
    label: 'الألمنيوم والنجارة والحدادة',
    shortTitle: 'ألمنيوم ونجارة',
    description: 'شبابيك دبل جلاس عازلة للصوت، مطابخ ألمنيوم وخشب، أبواب أمان وأباجورات كهربائية ومظلات.',
    typicalServices: 'دبل جلاس · مطابخ تفصيل · أبواب أمان',
  },
  {
    id: 'brokerage',
    label: 'الوساطة والتسويق العقاري',
    shortTitle: 'وسيط عقاري',
    description: 'بيع وشراء وتأجير الشقق والفلل والأراضي، إدارة الأملاك، والتقييم العقاري المعتمد في كافة المحافظات.',
    typicalServices: 'شقق وفلل · أراضي استثمارية · إدارة أملاك',
    imageUrl: GENERATED_IMAGES.abdoun_villa,
  },
  {
    id: 'engineering',
    label: 'المكاتب الهندسية والمساحة',
    shortTitle: 'مكتب هندسي',
    description: 'التصميم المعماري والإنشائي، استخراج رخص الأبنية وأذونات الأشغال، وإفراز الأراضي والمساحة الطبوغرافية.',
    typicalServices: 'تصميم ورخص · إشراف هندسي · مساح مرخص',
    imageUrl: GENERATED_IMAGES.engineering,
  },
  {
    id: 'legal',
    label: 'الاستشارات القانونية ونقل الملكية',
    shortTitle: 'استشارات قانونية',
    description: 'صياغة عقود البيع والإيجار، متابعة معاملات دائرة الأراضي والمساحة، وحل النزاعات العقارية والرهن.',
    typicalServices: 'عقود عقارية · تنازل ونقل ملكية · توثيق قانوني',
  },
  {
    id: 'insulation',
    label: 'العزل المائي والحراري',
    shortTitle: 'عزل أسطح ورطوبة',
    description: 'عزل الأسطح بالبولي يوريثان والرولات البيتومينية، معالجة الرطوبة والأملاح، وعزل برك السباحة.',
    typicalServices: 'عزل فوم ورولات · معالجة نشع · كفالة مكتوبة',
  },
  {
    id: 'moving',
    label: 'نقل الأثاث والتنظيف والصيانة',
    shortTitle: 'نقل أثاث وتنظيف',
    description: 'فك وتركيب ونقل الأثاث بشاحنات مغلقة، تنظيف الفلل والشقق ما بعد البناء، ومكافحة الحشرات.',
    typicalServices: 'نقل عفش شامل · تنظيف بعد البناء · تعقيم',
  },
];

export const JORDAN_GOVERNORATES = [
  'عمّان',
  'إربد',
  'الزرقاء',
  'العقبة',
  'البلقاء',
  'مادبا',
  'جرش',
  'عجلون',
  'المفرق',
  'الكرك',
  'الطفيلة',
  'معان',
];

export interface SubscriptionPlan {
  id: PlanId;
  name: string;
  priceJod: number;
  durationLabel: string;
  audience: string;
  benefits: string[];
}

export const SUBSCRIPTION_PLANS: SubscriptionPlan[] = [
  {
    id: 'monthly_craft',
    name: 'باقة الحرفي المعتمدة',
    priceJod: 15,
    durationLabel: 'شهرياً',
    audience: 'للحرفيين والفنيين المستقلين (مواسرجي، كهربائي، دهان...)',
    benefits: [
      'استقبال كافة طلبات المواطنين في تخصصك ومحافظتك',
      'ظهور مباشر في دليل الحرفيين المعتمدين في الأردن',
      'إرسال عروض الأسعار والتواصل المباشر مع العملاء',
    ],
  },
  {
    id: 'office_pro',
    name: 'باقة المكاتب والشركات',
    priceJod: 35,
    durationLabel: 'شهرياً',
    audience: 'لمكاتب العقار، المقاولات، والمكاتب الهندسية',
    benefits: [
      'إدراج عقارات ومشاريع غير محدودة في المعرض العقاري',
      'أولوية عرض طلبات العمل الكبرى في جميع المحافظات',
      'شارة التوثيق المؤسسي المعتمد بعد تدقيق الإدارة',
    ],
  },
  {
    id: 'annual_gold',
    name: 'العضوية السنوية الشاملة',
    priceJod: 120,
    durationLabel: 'سنوياً (توفير 40%)',
    audience: 'للمحترفين والشركات الباحثة عن حضور دائم طوال العام',
    benefits: [
      'تغطية كاملة لـ 12 شهراً دون تجديد شهري',
      'إشعارات فورية لطلبات العمل في كافة محافظات المملكة',
      'دعم أولوية في نشر العقارات والمناقصات الهندسية',
    ],
  },
];

export const BANK_CHANNELS = [
  {
    id: 'CliQ',
    label: 'تحويل فوري عبر كليك (CliQ)',
    details: 'الاسم المستعار: DIYAR.JO · البنك العربي',
  },
  {
    id: 'ArabBank',
    label: 'البنك العربي (Arab Bank)',
    details: 'IBAN: JO94ARAB1010000000012345678900',
  },
  {
    id: 'HousingBank',
    label: 'بنك الإسكان للتجارة والتمويل',
    details: 'IBAN: JO51HBHO0100000000098765432100',
  },
  {
    id: 'ZainCash',
    label: 'محفظة زين كاش (Zain Cash)',
    details: 'رقم المحفظة المعتمدة: 0790001122',
  },
];

export function getCategoryLabel(categoryId: CategoryId): string {
  return SERVICE_CATEGORIES.find((c) => c.id === categoryId)?.label ?? categoryId;
}

export function getPlanById(planId: PlanId): SubscriptionPlan {
  return SUBSCRIPTION_PLANS.find((p) => p.id === planId) ?? SUBSCRIPTION_PLANS[0];
}

export async function compressImageToDataUrl(file: File): Promise<{ dataUrl: string; mimeType: 'image/jpeg' | 'image/webp' }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('تعذر قراءة ملف الصورة.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('الملف المختار ليس صورة صالحة.'));
      img.onload = () => {
        const maxDim = 1100;
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          const ratio = Math.min(maxDim / width, maxDim / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('تعذر معالجة الصورة في المتصفح.'));
          return;
        }
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);

        let quality = 0.78;
        let dataUrl = canvas.toDataURL('image/jpeg', quality);
        while (dataUrl.length > VALIDATION_LIMITS.RECEIPT_DATA_URL_MAX && quality > 0.35) {
          quality -= 0.12;
          dataUrl = canvas.toDataURL('image/jpeg', quality);
        }
        if (dataUrl.length > VALIDATION_LIMITS.RECEIPT_DATA_URL_MAX) {
          reject(new Error('حجم صورة الإيصال كبير جداً. يرجى اختيار صورة أوضح بحجم أصغر.'));
          return;
        }
        resolve({ dataUrl, mimeType: 'image/jpeg' });
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}
