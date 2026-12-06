import { useEffect, useState } from 'react';
import { Language, UserRole } from '../types/nexus';
import { apiRequest } from '../lib/api';

/**
 * Instant bilingual UI helper: returns Persian text when language === 'fa',
 * preserving existing English/Spanish/Catalan text otherwise.
 */
export function tx(language: Language, defaultText: string, persianText: string): string {
  return language === 'fa' ? persianText : defaultText;
}

/**
 * Curated Global Trade & Industry News Briefings (Module B authorized trade/industry signals)
 * Fully localized across EN, ES, CA, and FA (Persian).
 */
export interface TradeNewsSignal {
  id: string;
  publishedAt: string;
  corridor: string;
  corridorFa: string;
  category: string;
  categoryFa: string;
  sourceName: string;
  sourceNameFa: string;
  reliability: 'authoritative_public' | 'industry_briefing';
  title: Record<Language, string>;
  summary: Record<Language, string>;
  impactNote: Record<Language, string>;
  relatedOpportunityCode?: string;
}

export const TRADE_NEWS_SIGNALS: TradeNewsSignal[] = [
  {
    id: 'NEWS-2026-01',
    publishedAt: '2026-12-03',
    corridor: 'Spain ↔ Germany (DACH)',
    corridorFa: 'اسپانیا ↔ آلمان (منطقه DACH)',
    category: 'Smart Grid & Industrial IoT',
    categoryFa: 'شبکه هوشمند و اینترنت اشیا صنعتی',
    sourceName: 'German Energy Agency (DENA) & VDE Regulatory Bulletin (Demo Signal)',
    sourceNameFa: 'بولتن مقرراتی آژانس انرژی آلمان (DENA) و VDE (سیگنال نمایشی)',
    reliability: 'authoritative_public',
    title: {
      en: 'German Municipal Utilities Accelerate VDE-AR-N 4110 Telemetry Upgrades for 2027 Grid Resilience',
      es: 'Las eléctricas municipales alemanas aceleran las mejoras de telemetría VDE-AR-N 4110 para 2027',
      ca: 'Les elèctriques municipals alemanyes acceleren les millores de telemetria VDE-AR-N 4110 per al 2027',
      fa: 'شرکت‌های توزیع برق شهری آلمان ارتقای تله‌متری مطابق استاندارد VDE-AR-N 4110 را برای سال ۲۰۲۷ تسریع کردند',
    },
    summary: {
      en: 'Over 140 German Stadtwerke utilities have opened EU-sovereign supplier pre-qualification windows for IEC 61850 medium-voltage transformer monitoring gateways with GDPR-compliant EU data residency.',
      es: 'Más de 140 empresas municipales alemanas han abierto procesos de precalificación para pasarelas IEC 61850 fabricadas en la UE con alojamiento soberano de datos.',
      ca: 'Més de 140 empreses municipals alemanyes han obert processos de prequalificació per a passarel·les IEC 61850 fabricades a la UE amb allotjament sobirà de dades.',
      fa: 'بیش از ۱۴۰ شرکت برق شهری آلمان (Stadtwerke) فرآیند ارزیابی اولیه تأمین‌کنندگان اروپایی را برای گیت‌وی‌های پایش ترانسفورماتور فشار متوسط مبتنی بر IEC 61850 با میزبانی داده در اتحادیه اروپا (مطابق GDPR) آغاز کرده‌اند.',
    },
    impactNote: {
      en: 'Directly strengthens bilateral demand for WTC Barcelona industrial IoT exporters partnering with WTC Hamburg VDE-certified distributors.',
      es: 'Refuerza directamente la demanda bilateral para exportadores de IoT industrial de WTC Barcelona junto a distribuidores de WTC Hamburgo.',
      ca: 'Reforça directament la demanda bilateral per a exportadors d’IoT industrial de WTC Barcelona amb distribuïdors de WTC Hamburg.',
      fa: 'تقاضای دوجانبه برای صادرکنندگان اینترنت اشیا صنعتی در WTC بارسلونا با همکاری توزیع‌کنندگان دارای گواهی VDE در WTC هامبورگ را به‌طور مستقیم تقویت می‌کند.',
    },
    relatedOpportunityCode: 'OPP-BCN-001',
  },
  {
    id: 'NEWS-2026-02',
    publishedAt: '2026-12-01',
    corridor: 'Barcelona ↔ Rotterdam',
    corridorFa: 'بارسلونا ↔ روتردام',
    category: 'Maritime & Green Corridors',
    categoryFa: 'دریانوردی و کریدورهای سبز بندری',
    sourceName: 'European Maritime Safety & Port Corridor Digest (Demo Signal)',
    sourceNameFa: 'گزارش ایمنی دریایی اروپا و کریدورهای بندری (سیگنال نمایشی)',
    reliability: 'authoritative_public',
    title: {
      en: 'FuelEU Maritime Enforcement Triggers Digital Berth Emissions Tenders Across Benelux Deep-Sea Terminals',
      es: 'La normativa FuelEU Maritime impulsa licitaciones digitales de emisiones portuarias en el Benelux',
      ca: 'La normativa FuelEU Maritime impulsa licitacions digitals d’emissions portuàries al Benelux',
      fa: 'اجرای مقررات FuelEU Maritime مناقصه‌های پایش دیجیتال آلایندگی اسکله‌ها را در بنادر بنلوکس کلید زد',
    },
    summary: {
      en: 'Deep-sea container operators in Rotterdam and Antwerp are mandating automated berth scheduling and NIS2-audited FuelEU emissions telemetry ahead of Q2 2027 compliance audits.',
      es: 'Los operadores portuarios de Róterdam y Amberes exigen telemetría automatizada FuelEU auditada bajo NIS2 antes del segundo trimestre de 2027.',
      ca: 'Els operadors portuaris de Rotterdam i Anvers exigeixen telemetria automatitzada FuelEU auditada sota NIS2 abans del segon trimestre de 2027.',
      fa: 'اپراتورهای پایانه‌های کانتینری روتردام و آنتورپ پیش از ممیزی‌های سه‌ماهه دوم ۲۰۲۷، استقرار سامانه زمان‌بندی هوشمند پهلوگیری و تله‌متری آلایندگی FuelEU با انطباق امنیتی NIS2 را الزامی کرده‌اند.',
    },
    impactNote: {
      en: 'Creates immediate consortium co-bidding opportunities for Barcelona maritime digital twin vendors partnered with Rotterdam terminal leads.',
      es: 'Genera oportunidades inmediatas de consorcio para proveedores marítimos de Barcelona con operadores de Róterdam.',
      ca: 'Genera oportunitats immediates de consorci per a proveïdors marítims de Barcelona amb operadors de Rotterdam.',
      fa: 'فرصت فوری تشکیل کنسرسیوم مشترک میان شرکت‌های فناوری بندری بارسلونا و اپراتورهای پایانه روتردام ایجاد می‌کند.',
    },
    relatedOpportunityCode: 'OPP-BCN-002',
  },
  {
    id: 'NEWS-2026-03',
    publishedAt: '2026-11-29',
    corridor: 'EU ↔ ASEAN (Singapore)',
    corridorFa: 'اتحادیه اروپا ↔ آسه‌آن (سنگاپور)',
    category: 'Trade Compliance & CBAM',
    categoryFa: 'انطباق تجاری و مکانیسم CBAM',
    sourceName: 'European Commission DG Trade & ASEAN TradeTrust Wire (Demo Signal)',
    sourceNameFa: 'اداره کل تجارت کمیسیون اروپا و شبکه TradeTrust آسه‌آن (سیگنال نمایشی)',
    reliability: 'authoritative_public',
    title: {
      en: 'EU CBAM Definitive Phase Drives Surge in Automated Emissions API Adoption Among APAC Exporters',
      es: 'La fase definitiva del EU CBAM dispara la adopción de APIs de emisiones entre exportadores de APAC',
      ca: 'La fase definitiva de l’EU CBAM dispara l’adopció d’APIs d’emissions entre exportadors d’APAC',
      fa: 'مرحله قطعی مکانیسم تعدیل کربن مرزی اروپا (CBAM) تقاضای صادرکنندگان آسیا-اقیانوسیه برای APIهای گزارش‌دهی خودکار را افزایش داد',
    },
    summary: {
      en: 'Over 600 Singapore and ASEAN steel, aluminum, and industrial exporters shipping to the EU now require verified supplier-level carbon reporting integrated with TradeTrust electronic bills of lading.',
      es: 'Más de 600 exportadores de Singapur y ASEAN hacia la UE requieren ahora informes verificados de carbono integrados con eBL TradeTrust.',
      ca: 'Més de 600 exportadors de Singapur i ASEAN cap a la UE requereixen ara informes verificats de carboni integrats amb eBL TradeTrust.',
      fa: 'بیش از ۶۰۰ صادرکننده فولاد، آلومینیوم و کالاهای صنعتی در سنگاپور و آسه‌آن که به اتحادیه اروپا صادرات دارند، نیازمند گزارش‌دهی تأییدشده کربن در سطح تأمین‌کننده و یکپارچه با بارنامه الکترونیکی TradeTrust هستند.',
    },
    impactNote: {
      en: 'Validates API licensing synergy between Barcelona RegTech startups and Singapore digital trade platforms.',
      es: 'Valida la sinergia de licencias API entre startups RegTech de Barcelona y plataformas digitales de Singapur.',
      ca: 'Valida la sinergia de llicències API entre startups RegTech de Barcelona i plataformes digitals de Singapur.',
      fa: 'هم‌افزایی اعطای مجوز API میان استارتاپ‌های رگ‌تک بارسلونا و پلتفرم‌های تجارت دیجیتال سنگاپور را تأیید می‌کند.',
    },
    relatedOpportunityCode: 'OPP-BCN-006',
  },
  {
    id: 'NEWS-2026-04',
    publishedAt: '2026-11-26',
    corridor: 'EU ↔ Northern Germany',
    corridorFa: 'اتحادیه اروپا ↔ شمال آلمان',
    category: 'Clean Energy & Hydrogen',
    categoryFa: 'انرژی پاک و هیدروژن سبز',
    sourceName: 'European Hydrogen Observatory Weekly (Demo Signal)',
    sourceNameFa: 'گزارش هفتگی رصدخانه هیدروژن اروپا (سیگنال نمایشی)',
    reliability: 'industry_briefing',
    title: {
      en: 'Net-Zero Industry Act Local-Content Rules Expand Procurement for EU-Made PEM Electrolyzer Stacks',
      es: 'La Ley de Industria Cero Neto impulsa la compra de componentes europeos para electrolizadores PEM',
      ca: 'La Llei d’Indústria Zero Net impulsa la compra de components europeus per a electrolitzadors PEM',
      fa: 'قوانین ساخت داخل قانون صنعت کربن‌صفر اروپا خرید قطعات اروپایی الکترولایزرهای PEM را گسترش داد',
    },
    summary: {
      en: 'Northern German green hydrogen EPCs expanding 20MW–100MW plants are actively qualifying PED-certified European titanium bipolar plate manufacturers to meet Net-Zero Industry Act resilience thresholds.',
      es: 'Los EPC alemanes de hidrógeno verde de 20MW–100MW están homologando fabricantes europeos de placas bipolares de titanio con certificación PED.',
      ca: 'Els EPC alemanys d’hidrogen verd de 20MW–100MW estan homologant fabricants europeus de plaques bipolars de titani amb certificació PED.',
      fa: 'پیمانکاران کلیددر‌دست نیروگاه‌های ۲۰ تا ۱۰۰ مگاواتی هیدروژن سبز در شمال آلمان در حال ارزیابی سازندگان اروپایی صفحات دوقطبی تیتانیومی دارای گواهی PED برای رعایت آستانه‌های قانون صنعت کربن‌صفر هستند.',
    },
    impactNote: {
      en: 'Supports confirmed supply outcomes and follow-on capacity planning across the Barcelona–Hamburg clean energy corridor.',
      es: 'Respalda contratos confirmados y expansión de capacidad en el corredor Barcelona–Hamburgo.',
      ca: 'Dona suport a contractes confirmats i expansió de capacitat al corredor Barcelona–Hamburg.',
      fa: 'از قراردادهای تأمین قطعی‌شده و برنامه‌ریزی توسعه ظرفیت در کریدور انرژی پاک بارسلونا–هامبورگ پشتیبانی می‌کند.',
    },
    relatedOpportunityCode: 'OPP-BCN-003',
  },
  {
    id: 'NEWS-2026-05',
    publishedAt: '2026-11-24',
    corridor: 'Barcelona ↔ Singapore',
    corridorFa: 'بارسلونا ↔ سنگاپور',
    category: 'Life Sciences & Cold-Chain',
    categoryFa: 'علوم زیستی و زنجیره سرد دارویی',
    sourceName: 'ASEAN Pharma Cold-Chain Compliance Review (Demo Signal)',
    sourceNameFa: 'مرور انطباق زنجیره سرد دارویی آسه‌آن (سیگنال نمایشی)',
    reliability: 'industry_briefing',
    title: {
      en: 'ASEAN Clinical Trial Hubs Shift Toward Reusable WHO/GDP Passive Thermal Packaging Systems',
      es: 'Los centros clínicos de ASEAN adoptan embalajes térmicos reutilizables certificados WHO/GDP',
      ca: 'Els centres clínics d’ASEAN adopten embalatges tèrmics reutilitzables certificats WHO/GDP',
      fa: 'مراکز کارآزمایی بالینی آسه‌آن به سمت بسته‌بندی‌های حرارتی چندبارمصرف با گواهی WHO/GDP حرکت کردند',
    },
    summary: {
      en: 'Singapore Changi FTZ healthcare distributors are targeting a 40% reduction in single-use EPS foam waste by onboarding EU GDP-certified reusable 2–8°C shippers validated for tropical lanes.',
      es: 'Los distribuidores sanitarios de Changi FTZ en Singapur buscan reducir en un 40% los residuos de espuma de un solo uso mediante contenedores térmicos reutilizables europeos.',
      ca: 'Els distribuïdors sanitaris de Changi FTZ a Singapur busquen reduir un 40% els residus d’escuma d’un sol ús mitjançant contenidors tèrmics reutilitzables europeus.',
      fa: 'توزیع‌کنندگان دارویی منطقه آزاد چانگی سنگاپور هدف‌گذاری کرده‌اند ۴۰ درصد از جعبه‌های فوم یک‌بارمصرف را با محفظه‌های حرارتی چندبارمصرف ۲ تا ۸ درجه دارای گواهی GDP اروپا جایگزین کنند.',
    },
    impactNote: {
      en: 'Highlights thermal validation (+40°C ambient) as the key verification milestone prior to commercial scaling.',
      es: 'Destaca la validación térmica tropical (+40°C) como hito clave previo al escalado comercial.',
      ca: 'Destaca la validació tèrmica tropical (+40°C) com a fita clau prèvia a l’escalat comercial.',
      fa: 'تأییدیه حرارتی شرایط گرمسیری (+۴۰ درجه سانتی‌گراد) را به‌عنوان مهم‌ترین پیش‌شرط پیش از مقیاس‌دهی تجاری برجسته می‌کند.',
    },
    relatedOpportunityCode: 'OPP-BCN-004',
  },
  {
    id: 'NEWS-2026-06',
    publishedAt: '2026-11-20',
    corridor: 'Spain ↔ United States',
    corridorFa: 'اسپانیا ↔ ایالات متحده آمریکا',
    category: 'Sustainable Packaging',
    categoryFa: 'بسته‌بندی پایدار و زیست‌تجزیه‌پذیر',
    sourceName: 'Transatlantic Packaging & FDA Import Monitor (Demo Signal)',
    sourceNameFa: 'رصدخانه بسته‌بندی فراآتلانتیک و واردات FDA (سیگنال نمایشی)',
    reliability: 'industry_briefing',
    title: {
      en: 'US East Coast State PFAS Bans Open Export Window for European Compostable Barrier Films',
      es: 'Las prohibiciones estatales de PFAS en EE. UU. abren oportunidades para envases compostables europeos',
      ca: 'Les prohibicions estatals de PFAS als EUA obren oportunitats per a envasos compostables europeus',
      fa: 'ممنوعیت مواد PFAS در ایالت‌های ساحل شرقی آمریکا پنجره صادراتی تازه‌ای برای فیلم‌های بسته‌بندی کمپوست‌پذیر اروپا گشود',
    },
    summary: {
      en: 'Retail organic food chains across the US East Coast are sourcing PFAS-free European cellulose films through FDA-registered bonded import hubs in Miami.',
      es: 'Las cadenas ecológicas de la costa este de EE. UU. buscan películas de celulosa europeas sin PFAS a través de importadores registrados ante la FDA en Miami.',
      ca: 'Les cadenes ecològiques de la costa est dels EUA busquen pel·lícules de cel·lulosa europees sense PFAS a través d’importadors registrats davant la FDA a Miami.',
      fa: 'فروشگاه‌های زنجیره‌ای مواد غذایی ارگانیک در ساحل شرقی آمریکا در حال تأمین فیلم‌های سلولزی بدون PFAS اروپایی از طریق هاب‌های وارداتی ثبت‌شده در FDA در میامی هستند.',
    },
    impactNote: {
      en: 'Confirms strong transatlantic fit provided FDA 21 CFR food-contact migration lab equivalency is documented.',
      es: 'Confirma el encaje transatlántico siempre que se documente la equivalencia FDA 21 CFR.',
      ca: 'Confirma l’encaix transatlàntic sempre que es documenti l’equivalència FDA 21 CFR.',
      fa: 'تناسب قوی تجاری در مسیر فراآتلانتیک را تأیید می‌کند، مشروط بر مستندسازی معادل‌سازی آزمون تماس غذایی FDA 21 CFR.',
    },
    relatedOpportunityCode: 'OPP-BCN-007',
  },
];

// Comprehensive instant Persian dictionary for all structured domain values, entities, and seeded records
const EXACT_FA_MAP: Record<string, string> = {
  // Countries & Markets
  Germany: 'آلمان',
  Spain: 'اسپانیا',
  Netherlands: 'هلند',
  Singapore: 'سنگاپور',
  'United States': 'ایالات متحده آمریکا',
  Austria: 'اتریش',
  Denmark: 'دانمارک',
  Portugal: 'پرتغال',
  France: 'فرانسه',
  'Southern France': 'جنوب فرانسه',
  Italy: 'ایتالیا',
  Morocco: 'مراکش',
  Belgium: 'بلژیک',
  Switzerland: 'سوئیس',
  Malaysia: 'مالزی',
  Thailand: 'تایلند',
  Vietnam: 'ویتنام',
  Indonesia: 'اندونزی',
  Mexico: 'مکزیک',
  Brazil: 'برزیل',
  Colombia: 'کلمبیا',
  Panama: 'پاناما',
  Norway: 'نروژ',
  Nordics: 'کشورهای نوردیک',
  'Mediterranean Ports': 'بنادر مدیترانه',
  'Spain (Sourcing)': 'اسپانیا (تأمین کالا)',
  'Germany Market': 'بازار آلمان',
  'Netherlands Market': 'بازار هلند',
  'Singapore Market': 'بازار سنگاپور',
  'United States Market': 'بازار ایالات متحده',

  // Cities
  Barcelona: 'بارسلونا',
  Hamburg: 'هامبورگ',
  Rotterdam: 'روتردام',
  Miami: 'میامی',

  // Months
  Jul: 'تیر',
  Aug: 'مرداد',
  Sep: 'شهریور',
  Oct: 'مهر',
  Nov: 'آبان',
  Dec: 'آذر',

  // WTC Locations
  'World Trade Center Barcelona (Demo)': 'مرکز تجارت جهانی بارسلونا (نمایشی)',
  'World Trade Center Hamburg (Demo)': 'مرکز تجارت جهانی هامبورگ (نمایشی)',
  'World Trade Center Rotterdam (Demo)': 'مرکز تجارت جهانی روتردام (نمایشی)',
  'World Trade Center Singapore (Demo)': 'مرکز تجارت جهانی سنگاپور (نمایشی)',
  'World Trade Center Miami (Demo)': 'مرکز تجارت جهانی میامی (نمایشی)',

  // Industries
  'Industrial IoT & Smart Energy': 'اینترنت اشیا صنعتی و انرژی هوشمند',
  'Industrial Distribution & Automation': 'توزیع صنعتی و اتوماسیون',
  'Clean Energy & Smart Grid': 'انرژی پاک و شبکه هوشمند',
  'Clean Energy & Hydrogen': 'انرژی پاک و هیدروژن سبز',
  'Maritime & Port Logistics': 'دریانوردی و لجستیک بندری',
  'Life Sciences & MedTech': 'علوم زیستی و فناوری پزشکی',
  'Sustainable Materials & Packaging': 'مواد پایدار و بسته‌بندی',
  'Advanced Manufacturing & Robotics': 'تولید پیشرفته و رباتیک',
  'FinTech & Trade Compliance': 'فین‌تک و انطباق تجاری',
  'AgriFood & Nutraceuticals': 'صنایع غذایی و مکمل‌های زیست‌دارویی',

  // Sub-industries
  'Grid Telemetry & Predictive Diagnostics': 'تله‌متری شبکه برق و عیب‌یابی پیش‌بینانه',
  'Electrical Grid & Factory Telemetry Distribution': 'توزیع تجهیزات شبکه برق و تله‌متری کارخانه',
  'Substation & Port Electrification Integration': 'یکپارچه‌سازی پست برق و برقی‌سازی بنادر',
  'Berth Optimization & Emission Telemetry': 'بهینه‌سازی پهلوگیری و پایش آلایندگی',
  'Port Terminal Engineering & Green Corridors': 'مهندسی پایانه بندری و کریدورهای سبز',
  'Biopharma Cold-Chain Packaging & Sensors': 'بسته‌بندی زنجیره سرد زیست‌دارویی و حسگرها',
  'APAC Cold-Chain Healthcare Distribution': 'توزیع زنجیره سرد سلامت در آسیا-اقیانوسیه',
  'PEM Electrolyzer Balance-of-Plant': 'تجهیزات جانبی الکترولایزر PEM',
  'Industrial Electrolyzer Plant EPC': 'پیمانکاری کلیددر‌دست نیروگاه الکترولایزر صنعتی',
  'Compostable Barrier Packaging': 'بسته‌بندی زیست‌تجزیه‌پذیر با مانع نفوذ بالا',
  'AI Vision Quality Inspection': 'بازرسی کیفیت با بینایی ماشین و هوش مصنوعی',
  'Americas Specialty Packaging & Import Distribution': 'بسته‌بندی تخصصی و توزیع وارداتی در قاره آمریکا',
  'Automated Customs & CBAM Reporting': 'گمرک خودکار و گزارش‌دهی مکانیسم CBAM',
  'APAC Digital Trade Documentation': 'اسناد تجارت دیجیتال آسیا-اقیانوسیه',
  'Mediterranean Standardized Extracts': 'عصاره‌های استاندارد مدیترانه‌ای',
  'Specialty Botanical & Pharma Ingredient Distribution': 'توزیع تخصصی مواد اولیه گیاهی و دارویی',
  'Zero-Emission Intermodal Freight': 'حمل‌ونقل ترکیبی بدون آلایندگی',
  'Optical LiDAR & Precision Photonics': 'لایدار نوری و فوتونیک دقیق',
  'Lightweight Recyclable Hull Materials': 'مواد سبک و بازیافت‌پذیر بدنه شناور',
  'Hospital Cold-Chain IoT Software': 'نرم‌افزار اینترنت اشیا زنجیره سرد بیمارستانی',

  // Collaboration Types
  'Distribution Partnership': 'شراکت توزیع تجاری',
  'Technology Partnership': 'شراکت فناوری',
  'Strategic Supplier': 'تأمین‌کننده راهبردی',
  'Systems Integrator Alliance': 'ائتلاف یکپارچه‌سازان سیستم',
  'Joint Venture': 'سرمایه‌گذاری مشترک (JV)',
  'Exclusive DACH Distribution': 'توزیع انحصاری منطقه DACH',
  'Strategic Logistics Alliance': 'ائتلاف لجستیک راهبردی',
  'Consortium Partner': 'شریک کنسرسیوم',
  'Long-Term Supply Agreement': 'قرارداد تأمین بلندمدت',
  'Exclusive Import Agency': 'نمایندگی انحصاری واردات',
  'Channel Reseller': 'نماینده فروش شبکه‌ای',
  'API Integration Alliance': 'ائتلاف یکپارچه‌سازی API',
  'Co-Formulation': 'فرمولاسیون مشترک',
  'Confidential R&D Partnership': 'شراکت محرمانه تحقیق و توسعه',

  // Verification, Visibility, Guardrails, Roles, Event Types/Statuses
  verified: 'تأییدشده',
  pending_verification: 'در انتظار تأیید',
  unverified: 'تأییدنشده',
  inferred: 'استنباط‌شده',
  private: 'خصوصی (محرمانه)',
  wtc_only: 'فقط پرسنل WTC',
  community: 'جامعه اعضای مجاز',
  super_admin: 'مدیر ارشد شبکه WTCA',
  wtc_director: 'مدیر مرکز تجارت جهانی',
  bd_manager: 'مدیر توسعه کسب‌وکار',
  analyst: 'تحلیلگر تجارت بین‌الملل',
  company_member: 'شرکت عضو',
  passed: 'تأیید حفاظتی',
  blocked_prompt_injection: 'مسدودشده (تلاش نفوذ پرامپت)',
  insufficient_evidence: 'شواهد ناکافی',
  trade_mission: 'هیئت تجاری',
  conference: 'کنفرانس تخصصی',
  b2b_matchmaking: 'هم‌رسانی تجاری B2B',
  roundtable: 'میزگرد تخصصی',
  upcoming: 'در پیش رو',
  completed: 'برگزارشده',
  scheduled: 'برنامه‌ریزی‌شده',
  fresh_30d: 'به‌روز (کمتر از ۳۰ روز)',
  recent_90d: 'اخیر (کمتر از ۹۰ روز)',
  aging_180d: 'قدیمی (نیازمند به‌روزرسانی)',
  consent: 'رضایت صریح (ماده ۶ GDPR)',
  pending_review: 'در انتظار بررسی انسانی',
  approved: 'تأییدشده توسط ناظر انسانی',
  changes_requested: 'نیازمند اصلاح و تکمیل مدارک',
  company: 'شرکت',
  wtc: 'مرکز WTC',
  market: 'بازار هدف',

  // Relationship types
  bilateral_trade_corridor: 'کریدور تجاری دوجانبه',
  targets_market: 'هدف‌گذاری بازار صادراتی',
  operates_in_market: 'فعال در بازار',
  complementary_partner_candidate: 'نامزد شریک هم‌افزا',
  collaborates_with: 'همکاری تجاری فعال',
  negotiating_partnership: 'در حال مذاکره شراکت',
  introduction_initiated: 'معرفی تجاری آغازشده',
  hypothesis_match: 'تطبیق فرضیه‌ای هوش مصنوعی',
  unverified_sector_mention: 'اشاره رسانه‌ای تأییدنشده',
  corridor_logistics_fit: 'تناسب لجستیکی کریدور',
  unverified_event_contact: 'آشنایی رویدادی تأییدنشده',
  belongs_to_wtc: 'عضو مرکز تجارت جهانی',

  // Audit Actions & AI Modules
  DEMO_ENVIRONMENT_SEEDED: 'مقداردهی اولیه داده‌های نمایشی',
  COMPANY_VISIBILITY_UPDATED: 'به‌روزرسانی سطح محرمانگی شرکت',
  GDPR_DATA_EXPORT: 'خروجی داده‌های GDPR شرکت',
  COMPANY_IMPORTED: 'ثبت شرکت واقعی جدید',
  OPPORTUNITY_CREATED: 'ایجاد فرصت تجاری جدید',
  INTRODUCTION_DRAFT_PROPOSED: 'تولید پیش‌نویس معرفی‌نامه',
  HUMAN_INTRODUCTION_APPROVED: 'تأیید انسانی معرفی‌نامه تجاری',
  OPPORTUNITY_STAGE_UPDATED: 'تغییر مرحله چرخه فرصت',
  MEETING_SCHEDULED: 'زمان‌بندی جلسه تجاری',
  COMMERCIAL_OUTCOME_RECORDED: 'ثبت نتیجه تجاری قطعی',
  GDPR_CONSENT_UPDATED: 'به‌روزرسانی سیاست رضایت GDPR',
  complementarity_engine: 'موتور تحلیل هم‌افزایی',
  assistant_rag: 'دستیار هوشمند RAG',

  // Complementarity 8 Dimension Labels
  'Capability Complementarity': 'هم‌افزایی توانمندی‌ها',
  'Reciprocal Business Need Alignment': 'همسویی نیازهای تجاری متقابل',
  'Geographic Market Relevance': 'تناسب بازار جغرافیایی',
  'Sector & Value-Chain Compatibility': 'سازگاری صنعت و زنجیره ارزش',
  'Partnership Model Feasibility': 'امکان‌پذیری مدل شراکت',
  'Evidence & Verification Quality': 'کیفیت شواهد و اعتبارسنجی',
  'WTC Network Accessibility': 'دسترسی‌پذیری در شبکه WTC',
  'Regulatory & Constraint Readiness': 'آمادگی مقرراتی و محدودیت‌ها',

  // Funnel labels
  Identified: 'شناسایی‌شده',
  Validated: 'اعتبارسنجی‌شده',
  'Approved Intros': 'معرفی تأییدشده',
  'Meetings Active': 'جلسات فعال',
  Negotiation: 'در مذاکره',
  'Commercial Outcome': 'نتیجه تجاری',

  // Core Capabilities & Required Capabilities
  'Industrial IoT Hardware Manufacturing': 'تولید سخت‌افزار اینترنت اشیا صنعتی',
  'IEC 61850 Grid Telemetry': 'تله‌متری شبکه برق IEC 61850',
  'Predictive Transformer Diagnostics': 'عیب‌یابی پیش‌بینانه ترانسفورماتور',
  'EU Sovereign Industrial SaaS': 'نرم‌افزار ابری صنعتی با حاکمیت داده اروپا',
  'DACH Industrial B2B Distribution': 'توزیع صنعتی B2B در منطقه DACH (آلمان، اتریش، سوئیس)',
  'VDE & German Grid Compliance Onboarding': 'انطباق مقرراتی VDE و پذیرش در شبکه برق آلمان',
  'German Municipal Utility Account Management': 'مدیریت حساب شرکت‌های برق شهری آلمان (Stadtwerke)',
  'On-site DACH Technical Commissioning': 'راه‌اندازی فنی میدانی در منطقه DACH',
  'Maritime Shore-Power Substation Engineering': 'مهندسی پست برق ساحلی بنادر',
  'IEC 61850 Integration': 'یکپارچه‌سازی استاندارد IEC 61850',
  'Port Digital Twin Software': 'نرم‌افزار همزاد دیجیتال بندر',
  'FuelEU Maritime Emissions Telemetry': 'پایش تله‌متری آلایندگی FuelEU Maritime',
  'Maritime AIS Analytics': 'تحلیل داده‌های دریایی AIS',
  'Benelux Port Authority Access': 'دسترسی به سازمان‌های بندری بنلوکس',
  'Terminal Operations Integration': 'یکپارچه‌سازی عملیات پایانه بندری',
  'EU Green Corridor Consortium Leadership': 'راهبری کنسرسیوم کریدور سبز اتحادیه اروپا',
  'GMP Cold-Chain Packaging': 'بسته‌بندی زنجیره سرد با استاندارد GMP',
  'Biopharma Thermal Logging': 'ثبت دمایی زیست‌دارویی لحظه‌ای',
  'EU GDP Compliance': 'انطباق با استاندارد توزیع دارویی GDP اروپا',
  'APAC Biopharma Cold-Chain Hub': 'هاب زنجیره سرد زیست‌دارویی آسیا-اقیانوسیه',
  'ASEAN Healthcare Regulatory Clearance': 'اخذ مجوزهای سلامت و دارو در آسه‌آن',
  'IATA CEIV Air Freight': 'حمل‌ونقل هوایی دارویی IATA CEIV',
  'PEM Electrolyzer Component Manufacturing': 'تولید قطعات الکترولایزر PEM',
  'High-Pressure Hydrogen Skids': 'اسکیدهای کنترل فشار بالای هیدروژن',
  'Precision Titanium Stamping': 'فرم‌دهی دقیق صفحات تیتانیوم',
  'German Industrial OEM Qualification': 'اخذ تأییدیه تأمین‌کنندگان OEM صنعتی آلمان',
  'Hydrogen Valley Project Integration': 'یکپارچه‌سازی پروژه‌های دره هیدروژن',
  'TÜV Safety Certification': 'گواهی ایمنی TÜV آلمان',
  'PFAS-Free Barrier Packaging': 'بسته‌بندی با مانع نفوذ بدون مواد PFAS',
  'EU PPWR Packaging Compliance': 'انطباق با مقررات بسته‌بندی اتحادیه اروپا (PPWR)',
  'High-Volume Flexo Printing': 'چاپ فلکسو صنعتی با تیراژ بالا',
  'DACH FMCG Packaging Distribution': 'توزیع بسته‌بندی کالاهای مصرفی در منطقه DACH',
  'US FDA Food-Contact Import Brokerage': 'کارگزاری واردات تماس غذایی FDA ایالات متحده',
  'AI Optical Defect Inspection': 'بازرسی نوری عیوب با هوش مصنوعی',
  'OPC-UA Factory Automation': 'اتوماسیون کارخانه مبتنی بر OPC-UA',
  'Collaborative Robotic Cells': 'سلول‌های رباتیک همکار',
  'German Automotive Tier-1 Integrator Access': 'دسترسی به یکپارچه‌سازان رده اول خودروسازی آلمان',
  'LATAM & US East Coast Retail Distribution': 'توزیع خرده‌فروشی در ساحل شرقی آمریکا و آمریکای لاتین',
  'Bonded PortMiami Warehousing': 'انبارداری گمرکی در بندر میامی',
  'EU CBAM Regulatory Automation': 'اتوماسیون گزارش‌دهی مقررات کربن مرزی CBAM اروپا',
  'Electronic Bill of Lading Verification': 'اعتبارسنجی بارنامه الکترونیکی (eBL)',
  'Trade Sanctions Screening': 'پایش و غربالگری تحریم‌های تجاری',
  'APAC Trade Finance & Customs Network': 'شبکه تأمین مالی تجارت و گمرک آسیا-اقیانوسیه',
  'MLETR Digital Trade Documents': 'اسناد تجارت دیجیتال مطابق استاندارد MLETR',
  'ASEAN Exporter Onboarding': 'پذیرش و اتصال صادرکنندگان آسه‌آن',
  'Botanical Extraction & Standardization': 'عصاره‌گیری و استانداردسازی گیاهی',
  'EFSA Scientific Dossiers': 'پرونده‌های علمی مطابق سازمان ایمنی غذای اروپا (EFSA)',
  'Organic Traceability': 'ردیابی زنجیره تأمین ارگانیک',
  'DACH Nutraceutical Ingredient Distribution': 'توزیع مواد اولیه مکمل‌های زیست‌دارویی در DACH',
  'German QA Batch Testing': 'آزمون کنترل کیفیت آزمایشگاهی آلمان',
  'IFS Broker Logistics': 'لجستیک دارای گواهی IFS Broker',
  'Low-Carbon Intermodal Freight': 'حمل‌ونقل ترکیبی کم‌کربن ریلی-دریایی',
  'Scope 3 Freight Accounting': 'حسابداری انتشار کربن حمل‌ونقل (Scope 3)',
  'EU Customs AEO Transit': 'ترانزیت گمرکی مجاز AEO اتحادیه اروپا',
  'Industrial Export Freight Volume': 'حجم بار صادراتی صنعتی',
  'Solid-State LiDAR Engineering': 'مهندسی حسگرهای لایدار حالت جامد',
  'Optical Calibration': 'کالیبراسیون نوری دقیق',
  'EU Industrial Co-Development Partner': 'شریک توسعه مشترک صنعتی در اتحادیه اروپا',
  'Recyclable Marine Composites': 'کامپوزیت‌های دریایی بازیافت‌پذیر',
  'Lightweight Ferry Hull Engineering': 'مهندسی بدنه سبک شناورهای مسافربری برقی',
  'Shipyard Qualification & DNV Certification Support': 'تأییدیه کارخانه کشتی‌سازی و پشتیبانی گواهی DNV',
  'LATAM Hospital Clinic Distribution': 'توزیع تجهیزات در کلینیک‌ها و بیمارستان‌های آمریکای لاتین',
  'HIPAA Telemetry Software': 'نرم‌افزار تله‌متری منطبق با HIPAA',

  // Seeded Company Summaries (all 20 companies)
  'Barcelona industrial IoT manufacturer designing IEC-61850 edge telemetry gateways and transformer health sensors for medium-voltage distribution networks.':
    'تولیدکننده اینترنت اشیا صنعتی در بارسلونا، طراح گیت‌وی‌های تله‌متری لبه با استاندارد IEC-61850 و حسگرهای پایش سلامت ترانسفورماتور برای شبکه‌های توزیع فشار متوسط.',
  'Specialized technical distributor across Northern and Central Germany supplying certified electrical telemetry, automation hardware, and VDE compliance onboarding to 180+ industrial accounts.':
    'توزیع‌کننده فنی تخصصی در شمال و مرکز آلمان که تجهیزات تله‌متری برق، سخت‌افزار اتوماسیون و خدمات انطباق استاندارد VDE را به بیش از ۱۸۰ مشتری صنعتی عرضه می‌کند.',
  'German engineering integrator delivering shore-power substations and medium-voltage modernization for North Sea ports and regional utilities.':
    'یکپارچه‌ساز مهندسی آلمانی متخصص در پست‌های برق ساحلی و نوسازی شبکه‌های فشار متوسط برای بنادر دریای شمال و شرکت‌های برق منطقه‌ای.',
  'Barcelona maritime software and sensor integrator providing real-time berth scheduling and FuelEU Maritime emissions tracking.':
    'یکپارچه‌ساز نرم‌افزار و حسگر دریایی در بارسلونا، ارائه‌دهنده زمان‌بندی لحظه‌ای پهلوگیری و پایش آلایندگی FuelEU Maritime.',
  'Rotterdam port infrastructure operator and consortium lead connecting Benelux terminals with zero-emission vessel services.':
    'اپراتور زیرساخت بندری و راهبر کنسرسیوم در روتردام که پایانه‌های بنلوکس را به خدمات شناورهای بدون آلایندگی متصل می‌کند.',
  'GMP-certified developer of reusable phase-change biopharma thermal shippers with validated real-time excursion loggers.':
    'توسعه‌دهنده دارای گواهی GMP برای محفظه‌های حرارتی چندبارمصرف زیست‌دارویی با ثبت‌کننده‌های لحظه‌ای نوسان دما.',
  'Singapore-based GDP-certified healthcare logistics hub serving clinical trial distribution across 7 ASEAN markets.':
    'هاب لجستیک سلامت دارای گواهی GDP در سنگاپور که توزیع کارآزمایی‌های بالینی را در ۷ بازار منطقه آسه‌آن پوشش می‌دهد.',
  'Precision manufacturer of titanium bipolar plates and pressure control skids for green hydrogen PEM electrolyzers.':
    'تولیدکننده دقیق صفحات دوقطبی تیتانیومی و اسکیدهای کنترل فشار برای الکترولایزرهای هیدروژن سبز PEM.',
  'Hamburg hydrogen plant builder scaling 20MW–100MW electrolyzer installations for Northern German steel and maritime fuel hubs.':
    'سازنده نیروگاه‌های هیدروژن در هامبورگ که تأسیسات الکترولایزر ۲۰ تا ۱۰۰ مگاواتی را برای صنایع فولاد و سوخت دریایی شمال آلمان توسعه می‌دهد.',
  'Catalan producer of high-barrier cellulose food and cosmetics packaging engineered to meet EU PPWR recyclability mandates.':
    'تولیدکننده کاتالان بسته‌بندی‌های سلولزی با مانع نفوذ بالا برای صنایع غذایی و آرایشی، مهندسی‌شده مطابق الزامات بازیافت EU PPWR.',
  'Machine-vision robotics startup automating sub-millimeter weld and surface inspection for automotive and aerospace Tier-1 factories.':
    'استارتاپ رباتیک و بینایی ماشین که بازرسی زیرمیلی‌متری جوش و سطوح را برای کارخانه‌های رده اول خودروسازی و هوافضا خودکار می‌کند.',
  'Miami specialty distributor importing European sustainable food packaging and gourmet ingredients across US East Coast and LATAM chains.':
    'توزیع‌کننده تخصصی در میامی که بسته‌بندی‌های پایدار غذایی و مواد اولیه ممتاز اروپایی را برای فروشگاه‌های زنجیره‌ای ساحل شرقی آمریکا و آمریکای لاتین وارد می‌کند.',
  'RegTech platform automating EU Carbon Border Adjustment Mechanism (CBAM) declarations and digital bill-of-lading verification for exporters.':
    'پلتفرم رگ‌تک که اظهارنامه‌های مکانیسم تعدیل کربن مرزی اروپا (CBAM) و اعتبارسنجی دیجیتال بارنامه‌ها را برای صادرکنندگان خودکار می‌سازد.',
  'Singapore digital trade network connecting 600+ APAC exporters with TradeTrust eBL standards and EU customs pre-clearance.':
    'شبکه تجارت دیجیتال در سنگاپور که بیش از ۶۰۰ صادرکننده آسیا-اقیانوسیه را به استانداردهای بارنامه الکترونیکی TradeTrust و پیش‌ترخیص گمرکی اروپا متصل می‌کند.',
  'Producer of clinically documented olive polyphenol and rosemary extracts for European and North American nutraceutical brands.':
    'تولیدکننده عصاره‌های استاندارد پلی‌فنول زیتون و رزماری با مستندات بالینی برای برندهای مکمل دارویی اروپا و آمریکای شمالی.',
  'Hamburg specialty distributor supplying certified organic botanical extracts to 140+ DACH nutraceutical and dermocosmetic formulators.':
    'توزیع‌کننده تخصصی در هامبورگ که عصاره‌های گیاهی ارگانیک دارای گواهی را به بیش از ۱۴۰ تولیدکننده مکمل و درموکازمتیک منطقه DACH عرضه می‌کند.',
  'Intermodal rail-and-barge corridor operator linking Rotterdam with Barcelona and Hamburg for low-carbon industrial freight.':
    'اپراتور کریدور حمل‌ونقل ترکیبی ریلی و دریایی که روتردام را برای حمل بار صنعتی کم‌کربن به بارسلونا و هامبورگ متصل می‌کند.',
  'Optical sensor engineering lab developing solid-state LiDAR modules for industrial autonomy. Profile restricted to WTC Barcelona internal personnel.':
    'آزمایشگاه مهندسی حسگرهای نوری، سازنده ماژول‌های لایدار حالت جامد برای خودران‌های صنعتی. این پروفایل محدود به پرسنل داخلی WTC بارسلونا است.',
  'Composite workshop producing thermoplastic recyclable panels for coastal electric ferries. Financial capacity and export certifications still pending verification.':
    'کارگاه کامپوزیت سازنده پنل‌های ترموپلاستیک بازیافت‌پذیر برای شناورهای برقی ساحلی. ظرفیت مالی و گواهی‌های صادراتی همچنان در انتظار اعتبارسنجی است.',
  'Miami MedTech software firm seeking European CE-marked hospital diagnostic hardware and GDP thermal packaging partners for LATAM distribution.':
    'شرکت نرم‌افزاری فناوری پزشکی در میامی که به‌دنبال شرکای اروپایی در حوزه سخت‌افزار تشخیصی با نشان CE و بسته‌بندی حرارتی GDP برای توزیع در آمریکای لاتین است.',

  // Seeded Opportunity Titles (all 10)
  'Catalonia GridSense × Elbe Automation — German Grid Telemetry Distribution':
    'کاتالونیا گریدسنس × البه اتوماسیون — توزیع تله‌متری شبکه برق در آلمان',
  'MedPort Dynamics × Maasvlakte Maritime — Rotterdam FuelEU Corridor Pilot':
    'مدپورت داینامیکس × ماس‌ولاکته ماریتایم — پایلوت کریدور سبز FuelEU روتردام',
  'IberHydro Systems × Hanseatic H2 — Electrolyzer Titanium Stack Supply':
    'ایبرهیدرو سیستمز × هانزاتیک H2 — تأمین صفحات تیتانیومی الکترولایزر',
  'BioCat Diagnostics × Straits BioLogistics — APAC Reusable Cold-Chain Hub':
    'بایوکت دیاگنوستیکس × استریتس بایولجستیکس — هاب زنجیره سرد چندبارمصرف آسیا-اقیانوسیه',
  'Empordà Botanicals × Alster BioIngredients — DACH Polyphenol Distribution':
    'امپوردا بوتانیکالز × آلستر بایواینگریدینتز — توزیع عصاره پلی‌فنول در منطقه DACH',
  'NauticPay Compliance × Merlion Trade Systems — EU CBAM API Module':
    'نوتیک‌پی کامپلاینس × مرلیون ترید سیستمز — ماژول API گزارش‌دهی CBAM اروپا',
  'EcoFibra Packaging × Atlantic Gateway Corp — US PFAS-Free Food Film Import':
    'اکوفیبرا پکیجینگ × آتلانتیک گیت‌وی — صادرات فیلم بسته‌بندی بدون PFAS به آمریکا',
  'Catalonia GridSense × Nordsee Energy Systems — Port Shore-Power Diagnostics':
    'کاتالونیا گریدسنس × نوردزی انرژی سیستمز — عیب‌یابی برق ساحلی بنادر آلمان',
  'Valles Robotics × Elbe Automation — DACH Optical Weld Inspection Channel':
    'والس رباتیکس × البه اتوماسیون — کانال بازرسی نوری جوش در منطقه DACH',
  'Costa Brava Composites × Maasvlakte Maritime — Electric Ferry Composite Pilot':
    'کوستا براوا کامپوزیتس × ماس‌ولاکته ماریتایم — پایلوت کامپوزیت شناور برقی',

  // Seeded Opportunity Descriptions & Business Needs
  'Bilateral distribution and VDE compliance onboarding partnership enabling Barcelona-based Catalonia GridSense S.L. to enter the German industrial and municipal utility telemetry market via WTC Hamburg member Elbe Automation GmbH.':
    'شراکت دوجانبه توزیع و انطباق استاندارد VDE که ورود شرکت کاتالونیا گریدسنس (بارسلونا) را به بازار تله‌متری صنعتی و شرکت‌های برق شهری آلمان از طریق شرکت البه اتوماسیون (عضو WTC هامبورگ) ممکن می‌سازد.',
  'Catalonia GridSense requires a VDE-experienced German technical distributor with Stadtwerke accounts; Elbe Automation is actively sourcing EU-manufactured GDPR-compliant IEC-61850 telemetry hardware.':
    'کاتالونیا گریدسنس نیازمند توزیع‌کننده فنی آلمانی با تجربه VDE و دسترسی به شرکت‌های برق شهری است؛ در مقابل البه اتوماسیون به‌طور فعال به‌دنبال تأمین سخت‌افزار تله‌متری اروپایی IEC-61850 منطبق با GDPR است.',
  'Joint technology deployment of BerthSync AI emissions telemetry across Rotterdam deep-sea container berths operated by Maasvlakte Maritime B.V.':
    'استقرار مشترک فناوری پایش آلایندگی BerthSync AI در اسکله‌های کانتینری عمیق بندر روتردام تحت مدیریت شرکت ماس‌ولاکته ماریتایم.',
  'Maasvlakte Maritime must implement FuelEU Maritime emissions tracking by Q2 2027; MedPort Dynamics has production-deployed BerthSync software across 14 Mediterranean terminals.':
    'ماس‌ولاکته ماریتایم ملزم به استقرار پایش آلایندگی FuelEU تا سه‌ماهه دوم ۲۰۲۷ است و مدپورت داینامیکس نرم‌افزار عملیاتی BerthSync را در ۱۴ پایانه مدیترانه‌ای مستقر کرده است.',
  'Long-term Tier-1 EU component supply partnership providing PED-certified hydroformed titanium bipolar plates for Hanseatic H2 20MW electrolyzer plants.':
    'شراکت بلندمدت تأمین قطعات رده اول اروپایی جهت ارائه صفحات دوقطبی تیتانیومی با گواهی PED برای نیروگاه‌های ۲۰ مگاواتی الکترولایزر هانزاتیک H2.',
  'Hanseatic H2 needs EU Net-Zero Industry Act local-content stack components; IberHydro has 120 MW annual PED-certified capacity.':
    'هانزاتیک H2 به قطعات اروپایی منطبق با قانون صنعت کربن‌صفر نیاز دارد و ایبرهیدرو ظرفیت سالانه ۱۲۰ مگاواتی دارای گواهی PED در اختیار دارد.',
  'Strategic logistics and distribution alliance establishing CryoVault ReUse 2-8°C circular biopharma shipping hub in Singapore Changi FTZ.':
    'ائتلاف لجستیک و توزیع راهبردی برای راه‌اندازی هاب حمل‌ونقل چرخه‌ای زیست‌دارویی CryoVault ReUse (۲ تا ۸ درجه) در منطقه آزاد چانگی سنگاپور.',
  'Straits BioLogistics aims to replace 40% of single-use foam boxes with reusable GDP thermal shippers; BioCat requires an APAC WHO/GDP logistics hub.':
    'استریتس بایولجستیکس قصد دارد ۴۰ درصد جعبه‌های فوم یک‌بارمصرف را با محفظه‌های حرارتی چندبارمصرف جایگزین کند و بایوکت به هاب لجستیک دارای گواهی WHO/GDP در آسیا-اقیانوسیه نیاز دارد.',
  'Exclusive DACH ingredient distribution partnership for EFSA-documented organic Catalan olive leaf polyphenol extracts.':
    'شراکت توزیع انحصاری در منطقه DACH برای عصاره‌های ارگانیک پلی‌فنول برگ زیتون کاتالونیا با مستندات علمی EFSA.',
  'Alster BioIngredients requires a traceable Mediterranean polyphenol line before Vitafoods Europe; Empordà Botanicals holds FSSC 22000 & EU Organic certification.':
    'آلستر بایواینگریدینتز پیش از نمایشگاه Vitafoods اروپا نیازمند خط محصول ردیابی‌پذیر پلی‌فنول مدیترانه‌ای است و امپوردا بوتانیکالز دارای گواهی FSSC 22000 و ارگانیک اروپا است.',
  'Technology licensing alliance embedding NauticPay EU CBAM reporting inside Merlion Trade Systems ASEAN-to-EU export workflow.':
    'ائتلاف اعطای مجوز فناوری جهت یکپارچه‌سازی سامانه گزارش‌دهی CBAM شرکت نوتیک‌پی در جریان صادرات آسه‌آن به اروپا در پلتفرم مرلیون.',
  '600+ APAC exporters on Merlion require mandatory EU CBAM quarterly emissions declarations; NauticPay provides SOC2-certified CBAM automation APIs.':
    'بیش از ۶۰۰ صادرکننده آسیا-اقیانوسیه در پلتفرم مرلیون نیازمند اظهارنامه فصلی CBAM اروپا هستند و نوتیک‌پی APIهای خودکار CBAM با گواهی SOC2 ارائه می‌دهد.',
  'Transatlantic export distribution opportunity supplying Catalan PFAS-free compostable films to US East Coast organic retail chains via Miami.':
    'فرصت توزیع صادراتی فراآتلانتیک برای عرضه فیلم‌های کمپوست‌پذیر بدون PFAS کاتالونیا به فروشگاه‌های زنجیره‌ای ارگانیک ساحل شرقی آمریکا از طریق میامی.',
  'US state PFAS packaging bans are accelerating demand for EU-certified compostable films; Atlantic Gateway has FDA import brokerage and PortMiami warehousing.':
    'ممنوعیت‌های ایالتی PFAS در آمریکا تقاضا برای فیلم‌های کمپوست‌پذیر اروپایی را شتاب بخشیده و آتلانتیک گیت‌وی دارای کارگزاری واردات FDA و انبار در بندر میامی است.',
  'Secondary German systems-integration opportunity embedding GridPulse predictive diagnostics into North Sea shore-power substations.':
    'فرصت یکپارچه‌سازی ثانویه در آلمان جهت تعبیه سامانه عیب‌یابی پیش‌بینانه GridPulse در پست‌های برق ساحلی بنادر دریای شمال.',
  'Nordsee Energy Systems seeks modular European IoT diagnostics for 2027 port electrification tenders.':
    'نوردزی انرژی سیستمز به‌دنبال سامانه عیب‌یابی اینترنت اشیا ماژولار اروپایی برای مناقصه‌های برقی‌سازی بنادر در سال ۲۰۲۷ است.',
  'AI-generated hypothesis pairing Barcelona vision-inspection robotics with Hamburg industrial automation distribution for German Tier-1 automotive suppliers.':
    'فرضیه هوش مصنوعی برای اتصال استارتاپ رباتیک بینایی ماشین بارسلونا به توزیع‌کننده اتوماسیون صنعتی هامبورگ جهت عرضه به تأمین‌کنندگان رده اول خودروسازی آلمان.',
  'Valles Robotics needs local German commissioning technicians within 48h SLA; Elbe Automation has 28 German field engineers.':
    'والس رباتیکس نیازمند تکنسین راه‌اندازی محلی در آلمان با تعهد پاسخ ۴۸ ساعته است و البه اتوماسیون ۲۸ مهندس میدانی در آلمان دارد.',
  'Early-stage AI hypothesis linking recyclable marine composite hull panels with Benelux zero-emission port vessel operators.':
    'فرضیه اولیه هوش مصنوعی برای پیوند پنل‌های کامپوزیتی بازیافت‌پذیر بدنه شناور با اپراتورهای شناورهای بندری بدون آلایندگی در بنلوکس.',
  'Potential alignment on recyclable zero-emission coastal ferry materials, pending formal DNV marine certification.':
    'همسویی بالقوه در حوزه مواد بازیافت‌پذیر شناورهای برقی ساحلی؛ مشروط به تکمیل گواهی رسمی دریایی DNV.',

  // Seeded Events (all 4)
  'Barcelona–Hamburg Industrial Tech & Smart Grid Matchmaking Mission (Demo)':
    'هیئت هم‌رسانی فناوری صنعتی و شبکه هوشمند بارسلونا–هامبورگ (نمایشی)',
  'Curated bilateral B2B matchmaking hosted by WTC Barcelona with WTC Hamburg delegation covering smart grid telemetry, hydrogen supply chains, and DACH distribution.':
    'نشست هم‌رسانی تجاری B2B دوجانبه به میزبانی WTC بارسلونا با حضور هیئت WTC هامبورگ در حوزه‌های تله‌متری شبکه هوشمند، زنجیره تأمین هیدروژن سبز و توزیع در منطقه DACH.',
  'Mediterranean–North Sea Green Shipping Corridor Forum (Demo)':
    'انجمن کریدور کشتیرانی سبز مدیترانه–دریای شمال (نمایشی)',
  'Cross-WTC maritime innovation summit aligning FuelEU Maritime telemetry, port electrification, and zero-emission intermodal logistics.':
    'اجلاس نوآوری دریایی مشترک مراکز تجارت جهانی برای همسویی در تله‌متری FuelEU Maritime، برقی‌سازی بنادر و لجستیک ترکیبی بدون آلایندگی.',
  'EU–ASEAN Life Sciences & Digital Trade Roundtable (Demo)':
    'میزگرد علوم زیستی و تجارت دیجیتال اتحادیه اروپا–آسه‌آن (نمایشی)',
  'Bilateral roundtable bridging Barcelona biopharma cold-chain innovators and TradeTech leaders with ASEAN distributors.':
    'میزگرد دوجانبه برای پیوند نوآوران زنجیره سرد زیست‌دارویی و فناوری تجارت بارسلونا با توزیع‌کنندگان منطقه آسه‌آن.',
  'Transatlantic Sustainable Food & Packaging Showcase (Demo)':
    'نمایشگاه تخصصی بسته‌بندی پایدار و صنایع غذایی فراآتلانتیک (نمایشی)',
  'Targeted FDA import readiness and distribution matchmaking for European sustainable packaging and nutraceutical exporters.':
    'نشست هدفمند آمادگی واردات FDA و هم‌رسانی توزیع برای صادرکنندگان اروپایی بسته‌بندی پایدار و مکمل‌های زیست‌دارویی.',

  // Business Requirements
  'Authorized Technical Distributor & VDE Onboarding Partner in Germany':
    'توزیع‌کننده فنی مجاز و شریک انطباق VDE در آلمان',
  'Benelux Terminal Consortium Partner for FuelEU Maritime Telemetry':
    'شریک کنسرسیوم پایانه بندری بنلوکس برای تله‌متری FuelEU Maritime',
  'APAC GDP-Certified Biopharma Cold-Chain Hub Partner':
    'شریک هاب زنجیره سرد زیست‌دارویی با گواهی GDP در آسیا-اقیانوسیه',
  'Tier-1 Supply Qualification with Northern German Electrolyzer OEMs':
    'اخذ تأییدیه تأمین رده اول با سازندگان الکترولایزر شمال آلمان',
  'US East Coast FDA Food-Contact Import Distributor':
    'توزیع‌کننده وارداتی دارای مجوز تماس غذایی FDA در ساحل شرقی آمریکا',

  // Key Evidence, Missing Info, Risks, Next Actions for OPP-BCN-001 & others
  'Catalonia GridSense confirmed Q4 Germany market entry objective requiring DACH technical distribution and VDE-AR-N 4110 onboarding.':
    'کاتالونیا گریدسنس هدف ورود به بازار آلمان در سه‌ماهه چهارم را با نیاز به توزیع فنی در منطقه DACH و انطباق VDE-AR-N 4110 رسماً تأیید کرده است.',
  'Elbe Automation GmbH operates 3,200 sqm Hamburg logistics with 28 certified field engineers and explicitly seeks EU-made IEC-61850 telemetry hardware.':
    'البه اتوماسیون دارای ۳٬۲۰۰ مترمربع مرکز لجستیک در هامبورگ و ۲۸ مهندس میدانی دارای گواهی است و صراحتاً به‌دنبال سخت‌افزار تله‌متری اروپایی IEC-61850 می‌باشد.',
  'GridPulse Edge-M4 already holds CE, ISO 27001, and IEC 61850-3 certifications required by Elbe Automation sourcing constraints.':
    'محصول GridPulse Edge-M4 از پیش دارای گواهی‌های CE، ISO 27001 و IEC 61850-3 مورد نیاز در الزامات تأمین البه اتوماسیون است.',
  'VDE-AR-N 4110 pre-compliance gap review timeline and cost allocation.':
    'زمان‌بندی بررسی شکاف‌های پیش‌انطباق VDE-AR-N 4110 و نحوه تقسیم هزینه‌ها مشخص نیست.',
  'Target German distributor margin structure (Elbe requires >=35% or volume-tier schedule).':
    'ساختار حاشیه سود توزیع‌کننده آلمانی (البه حداقل ۳۵ درصد یا جدول پلکانی حجمی می‌خواهد) هنوز نهایی نشده است.',
  'German-language L1 technical field support escalation SLA.':
    'توافق‌نامه سطح خدمات (SLA) پشتیبانی فنی میدانی سطح اول به زبان آلمانی باید تعریف شود.',
  'Municipal utility (Stadtwerke) procurement cycles in Germany can extend 6–9 months.':
    'چرخه خرید شرکت‌های برق شهری آلمان (Stadtwerke) می‌تواند ۶ تا ۹ ماه به طول بینجامد.',
  'Exclusivity expectations across Northern vs. Southern Germany must be scoped before commercial term sheet.':
    'محدوده انحصار توزیع بین شمال و جنوب آلمان باید پیش از امضای تفاهم‌نامه تجاری شفاف شود.',
  'Generate and obtain WTC Director approval for a formal bilateral introduction between Marta Soler and Henrik Lindemann via WTC Barcelona–WTC Hamburg desk.':
    'تولید پیش‌نویس و اخذ تأیید مدیر WTC برای معرفی رسمی دوجانبه میان مارتا سولر و هنریک لیندمان از طریق میز مشترک بارسلونا–هامبورگ.',
  'Composite index (0–100) reflects weighted capability complementarity, reciprocal demand, geographic fit, and evidence quality. It is NOT a statistically calibrated probability of commercial closing.':
    'شاخص ترکیبی (۰ تا ۱۰۰) بازتاب‌دهنده وزن‌دهی هم‌افزایی توانمندی‌ها، تقاضای متقابل، تناسب جغرافیایی و کیفیت شواهد است و به هیچ عنوان به معنای احتمال آماری قطعی عقد قرارداد نیست.',

  // Dashboard & Graph notes
  'Demonstration environment figures computed strictly from fictional demo records. No fabricated real-world KPIs.':
    'ارقام این محیط نمایشی منحصراً از داده‌های نمایشی محاسبه شده‌اند و هیچ شاخص واقعی ساختگی نمایش داده نمی‌شود.',
  'WTC-BCN Authorized View': 'نمای مجاز WTC بارسلونا',
  'WTC-HAM Authorized View': 'نمای مجاز WTC هامبورگ',
  'WTC-RTM Authorized View': 'نمای مجاز WTC روتردام',
  'WTC-SGP Authorized View': 'نمای مجاز WTC سنگاپور',
  'WTC-MIA Authorized View': 'نمای مجاز WTC میامی',
  'Active bilateral trade facilitation desk between WTC Barcelona and WTC Hamburg.':
    'میز فعال تسهیل تجارت دوجانبه میان WTC بارسلونا و WTC هامبورگ.',
  'Active maritime & intermodal collaboration between Barcelona and Rotterdam WTCs.':
    'همکاری فعال دریایی و حمل‌ونقل ترکیبی میان مراکز بارسلونا و روتردام.',
  'Primary export expansion market for Q4 2026–2027.':
    'بازار اصلی توسعه صادرات برای سه‌ماهه چهارم ۲۰۲۶–۲۰۲۷.',
  '180+ active industrial & utility distribution accounts in Germany.':
    'بیش از ۱۸۰ حساب فعال توزیع صنعتی و نیروگاهی در آلمان.',
  'High capability and reciprocal demand complementarity; awaiting human-approved introduction.':
    'هم‌افزایی بسیار بالای توانمندی و تقاضای متقابل؛ در انتظار معرفی با تأیید انسانی.',
  'Previously co-delivered medium-voltage substation hardware in Hamburg.':
    'سابقه تحویل مشترک تجهیزات پست برق فشار متوسط در هامبورگ.',
  'Confirmed commercial supplier relationship initiated via WTC Nexus.':
    'رابطه تجاری قطعی تأمین‌کننده که از طریق WTC Nexus آغاز شد.',
  'Active DACH distribution agreement.': 'قرارداد فعال توزیع در منطقه DACH.',
  'Active Rotterdam 2-berth pilot negotiation.': 'مذاکره فعال برای پایلوت ۲ اسکله در روتردام.',
  'Scoping meeting scheduled via WTC Singapore desk.': 'جلسه ارزیابی از طریق میز WTC سنگاپور برنامه‌ریزی شد.',
  'CBAM API sandbox validated.': 'محیط آزمایشی API گزارش‌دهی CBAM اعتبارسنجی شد.',
  'Approved for WTC Miami liaison outreach.': 'تأییدشده برای ارتباط از طریق رابط WTC میامی.',
  'AI-inferred field-service overlap; requires human confirmation.':
    'همپوشانی خدمات میدانی استنباط‌شده توسط هوش مصنوعی؛ نیازمند تأیید انسانی.',
  'Unverified public press mention; supplier pending verification.':
    'اشاره رسانه‌ای تأییدنشده؛ تأمین‌کننده در انتظار اعتبارسنجی است.',
  'Barcelona–Rotterdam electrified rail corridor fits climate-controlled packaging freight.':
    'کریدور ریلی برقی بارسلونا–روتردام مناسب حمل بسته‌بندی‌های حساس به رطوبت است.',
  'Attended same conference track; no verified commercial relationship yet.':
    'حضور مشترک در یک پنل کنفرانس؛ هنوز رابطه تجاری تأییدشده‌ای وجود ندارد.',
};

/**
 * Translates structured domain values, seeded records, and common dynamic sentences into Persian
 * immediately when language === 'fa', with optional lookup into a Gemini live-translation cache.
 */
export function localizeContent(
  text: string | null | undefined,
  language: Language,
  liveCache?: Record<string, string>
): string {
  if (!text) return '';
  if (language !== 'fa') return text;

  const trimmed = text.trim();
  if (!trimmed) return text;

  if (EXACT_FA_MAP[trimmed]) {
    return EXACT_FA_MAP[trimmed];
  }
  if (liveCache && liveCache[trimmed]) {
    return liveCache[trimmed];
  }

  // Pattern translations for event types & common phrases
  const lower = trimmed.toLowerCase();
  if (lower === 'trade mission' || lower === 'trade_mission') return 'هیئت تجاری';
  if (lower === 'b2b matchmaking' || lower === 'b2b_matchmaking') return 'همرسانی تخصصی B2B';
  if (trimmed === 'Establish authorized B2B technical distribution in Germany by Q4') {
    return 'ایجاد شبکه توزیع فنی مجاز B2B در آلمان تا پایان سه‌ماهه چهارم';
  }

  // Pattern translations for dynamically generated engine texts
  if (trimmed.startsWith('Registered tenant profile under ')) {
    const code = trimmed.replace('Registered tenant profile under ', '').replace(/\.$/, '');
    return `پروفایل عضو ثبت‌شده تحت مرکز ${code}.`;
  }
  if (trimmed.includes('Caution: Short graph distance does not imply a strong commercial relationship.')) {
    if (trimmed.includes('inferred or unverified')) {
      return 'هشدار حاکمیتی: فاصله کوتاه در گراف هرگز به معنای رابطه تجاری قوی نیست. این مسیر شامل یال‌های استنباط‌شده یا تأییدنشده است که پیش از معرفی تجاری نیازمند بررسی انسانی هستند.';
    }
    return 'هشدار حاکمیتی: فاصله کوتاه در گراف به‌تنهایی نشان‌دهنده رابطه تجاری قوی نیست. تمامی یال‌های این مسیر تأییدشده هستند، اما بررسی همسویی تجاری و رضایت طرفین همچنان الزامی است.';
  }
  if (trimmed.startsWith('No authorized path exists between these entities')) {
    return 'هیچ مسیر مجازی میان این دو موجودیت با فیلتر فعلی یافت نشد.';
  }
  if (trimmed.endsWith(' Authorized View')) {
    const code = trimmed.replace(' Authorized View', '');
    return `نمای مجاز ${code}`;
  }
  if (trimmed.includes(' complements ') && trimmed.includes(' by supplying ')) {
    const match = trimmed.match(/^(.+?) \((.+?), (.+?)\) complements (.+?) by supplying (.+?) directly inside (.+?)(?:, while actively seeking (.+?))?\.$/);
    if (match) {
      const [, cand, city, country, lead, cap, market, seeking] = match;
      const faCity = EXACT_FA_MAP[city] ?? city;
      const faCountry = EXACT_FA_MAP[country] ?? country;
      const faMarket = EXACT_FA_MAP[market] ?? market;
      const faCap = cap
        .split(' and ')
        .map((c) => EXACT_FA_MAP[c.trim()] ?? c.trim())
        .join(' و ');
      const seekPart = seeking
        ? ` و هم‌زمان به‌طور فعال به‌دنبال «${EXACT_FA_MAP[seeking.trim()] ?? seeking.trim()}» است`
        : '';
      return `شرکت ${cand} (${faCity}، ${faCountry}) با ارائه توانمندی «${faCap}» به‌طور مستقیم در بازار ${faMarket} مکمل تجاری ${lead} است${seekPart}.`;
    }
  }

  // 8-Dimension Complementarity Rationales
  {
    const m1 = trimmed.match(/^(.+?) holds (\d+) documented capabilities directly matching (.+?)'s stated needs: (.+?)\.$/);
    if (m1) {
      const [, cand, count, lead, caps] = m1;
      const faCaps = caps.split(',').map((c) => EXACT_FA_MAP[c.trim()] ?? c.trim()).join('، ');
      return `${cand} دارای ${count} توانمندی مستند منطبق با نیازهای ${lead} است: ${faCaps}.`;
    }
    const m1b = trimmed.match(/^No direct documented capability match found for (.+?)'s core requirements\.$/);
    if (m1b) {
      return `تطابق مستقیم مستندی با نیازهای اصلی ${m1b[1]} یافت نشد.`;
    }
    const m2 = trimmed.match(/^(.+?) has documented import\/partner needs aligned with (.+?)'s offering \((.+?)\)\.$/);
    if (m2) {
      const [, cand, lead, needs] = m2;
      const faNeeds = needs.split(';').map((n) => EXACT_FA_MAP[n.trim()] ?? n.trim()).join('؛ ');
      return `${cand} دارای نیازهای وارداتی/شراکتی مستند همسو با پیشنهاد ${lead} است (${faNeeds}).`;
    }
    const m2b = trimmed.match(/^Reciprocal commercial demand from (.+?) is not yet explicitly documented and requires validation\.$/);
    if (m2b) {
      return `تقاضای تجاری متقابل از سوی ${m2b[1]} هنوز به‌صورت صریح مستند نشده و نیازمند اعتبارسنجی است.`;
    }
    const m3 = trimmed.match(/^(.+?) maintains active presence in target market\(s\): (.+?)\.$/);
    if (m3) {
      const [, cand, markets] = m3;
      const faMarkets = markets.split(',').map((m) => EXACT_FA_MAP[m.trim()] ?? m.trim()).join('، ');
      return `${cand} حضور فعال در بازار(های) هدف زیر دارد: ${faMarkets}.`;
    }
    const m3b = trimmed.match(/^(.+?) operates in (.+?), outside (.+?)'s primary target markets\.$/);
    if (m3b) {
      return `${m3b[1]} در ${EXACT_FA_MAP[m3b[2]] ?? m3b[2]} فعالیت دارد که خارج از بازارهای هدف اصلی ${m3b[3]} است.`;
    }
    const m4 = trimmed.match(/^Cross-sector complementarity linking (.+?) with (.+?)\.$/);
    if (m4) {
      const ind1 = EXACT_FA_MAP[m4[1]] ?? m4[1];
      const ind2 = EXACT_FA_MAP[m4[2]] ?? m4[2];
      return `هم‌افزایی بین‌بخشی میان «${ind1}» و «${ind2}».`;
    }
    const m4b = trimmed.match(/^Both companies operate within (.+?) with complementary value-chain roles\.$/);
    if (m4b) {
      return `هر دو شرکت در حوزه «${EXACT_FA_MAP[m4b[1]] ?? m4b[1]}» با نقش‌های مکمل در زنجیره ارزش فعالیت می‌کنند.`;
    }
    const m5 = trimmed.match(/^Mutual alignment on partnership structure: (.+?)\.$/);
    if (m5) {
      const faTypes = m5[1].split(',').map((p) => EXACT_FA_MAP[p.trim()] ?? p.trim()).join('، ');
      return `همسویی متقابل در ساختار شراکت: ${faTypes}.`;
    }
    if (trimmed.startsWith('Preferred partnership structures differ')) {
      return 'ساختارهای شراکت ترجیحی متفاوت هستند و در جلسه اولیه نیازمند هم‌سوسازی می‌باشند.';
    }
    const m6 = trimmed.match(/^Profile verification: (.+?) \((.+?), (\d+)%\) & (.+?) \((.+?), (\d+)%\)\.$/);
    if (m6) {
      const [, c1, st1, p1, c2, st2, p2] = m6;
      return `اعتبارسنجی پروفایل: ${c1} (${EXACT_FA_MAP[st1] ?? st1}، ${p1}%) و ${c2} (${EXACT_FA_MAP[st2] ?? st2}، ${p2}%).`;
    }
    const m7 = trimmed.match(/^Existing (.+?) graph relationship \((.+?)\) documented via (.+?)\.$/);
    if (m7) {
      return `رابطه موجود در گراف از نوع «${EXACT_FA_MAP[m7[2]] ?? m7[2]}» (${EXACT_FA_MAP[m7[1]] ?? m7[1]}) مستندشده از طریق ${m7[3]}.`;
    }
    const m7b = trimmed.match(/^Accessible through authorized WTCA bilateral channel \((.+?)\)\.$/);
    if (m7b) {
      return `قابل دسترسی از طریق کانال دوجانبه مجاز WTCA (${m7b[1]}).`;
    }
    const m8 = trimmed.match(/^(\d+) documented commercial\/regulatory constraints identified for pre-introduction review\.$/);
    if (m8) {
      return `${m8[1]} محدودیت تجاری/مقرراتی مستند برای بررسی پیش از معرفی شناسایی شده است.`;
    }
  }

  if (trimmed.includes('Disclosed operational/distribution capacity for ') && trimmed.includes('unknown')) {
    const m = trimmed.match(/for (.+?) is currently unknown/);
    return `ظرفیت عملیاتی یا توزیع افشاشده برای ${m?.[1] ?? 'شرکت'} در حال حاضر نامشخص است.`;
  }
  if (trimmed.includes('Confirmation of VDE-AR-N 4110 pre-compliance documentation')) {
    return 'تأیید مدارک پیش‌انطباق استاندارد VDE-AR-N 4110 و شرایط قیمت‌گذاری SLA سطح اول به زبان آلمانی الزامی است.';
  }
  if (trimmed.includes('Confirmation of US FDA 21 CFR')) {
    return 'تأیید مقررات FDA 21 CFR آمریکا برای تماس با مواد غذایی و طبقه‌بندی گمرکی صادرات پیش از ارسال الزامی است.';
  }
  if (trimmed.includes('Commercial pricing margins, exclusivity territory scope')) {
    return 'حاشیه سود تجاری، محدوده جغرافیایی انحصار و در دسترس بودن مدیران ارشد پیش از معرفی نیازمند تأیید است.';
  }
  if (trimmed.includes('Production / delivery capacity for ') && trimmed.includes('undisclosed')) {
    const m = trimmed.match(/for (.+?) is undisclosed/);
    return `ظرفیت تولید یا تحویل شرکت ${m?.[1] ?? 'مورد نظر'} افشا نشده و نامشخص است.`;
  }
  if (trimmed.includes('Profile completeness is ') && trimmed.includes('verify corporate documentation')) {
    const m = trimmed.match(/is (\d+)%/);
    return `میزان تکمیل پروفایل ${m?.[1] ?? ''}% است؛ مدارک ثبتی و گواهی‌نامه‌ها باید پیش از معرفی بررسی شوند.`;
  }
  if (trimmed.includes('Commercial terms, exclusivity boundaries, and delivery SLA')) {
    return 'شرایط تجاری، محدوده انحصار و توافق‌نامه سطح خدمات (SLA) پیش از معرفی رسمی نیازمند تأیید انسانی هستند.';
  }

  return text;
}

/**
 * Checks whether a string already has a Persian translation (either already contains Persian script
 * or exists in our static map / pattern matcher / client cache).
 */
export function needsLivePersianTranslation(
  text: string | null | undefined,
  liveCache: Record<string, string>
): boolean {
  if (!text) return false;
  const trimmed = text.trim();
  if (trimmed.length < 4) return false;
  // Already contains Persian/Arabic characters
  if (/[\u0600-\u06FF]/.test(trimmed)) return false;
  // Purely codes/numbers/URLs
  if (/^(OPP-|WTC-|REQ-|OUT-|https?:\/\/|\d+)/i.test(trimmed) && !trimmed.includes(' ')) return false;
  if (EXACT_FA_MAP[trimmed] || liveCache[trimmed]) return false;
  const localAttempt = localizeContent(trimmed, 'fa', liveCache);
  return localAttempt === trimmed;
}

const globalClientTranslationCache: Record<string, string> = {};

/**
 * React hook that automatically sends any un-translated dynamic/imported texts
 * to POST /api/v1/translate (server-side Gemini) when Persian mode is active.
 */
export function useLivePersianTranslations(
  texts: Array<string | null | undefined>,
  language: Language,
  apiCtx: { token: string | null; wtcCode: string; role: UserRole }
): Record<string, string> {
  const [cache, setCache] = useState<Record<string, string>>(() => ({ ...globalClientTranslationCache }));

  const keySig =
    language === 'fa'
      ? Array.from(
          new Set(
            texts
              .map((t) => (t ?? '').trim())
              .filter((t) => needsLivePersianTranslation(t, globalClientTranslationCache))
          )
        )
          .slice(0, 25)
          .join('|||')
      : '';

  useEffect(() => {
    if (language !== 'fa' || !keySig) return;
    let cancelled = false;
    const batch = keySig.split('|||').filter(Boolean);
    if (batch.length === 0) return;

    apiRequest<{ translations: Record<string, string> }>('/api/v1/translate', apiCtx, {
      method: 'POST',
      body: JSON.stringify({ texts: batch, targetLanguage: 'fa' }),
    })
      .then((res) => {
        if (cancelled || !res?.translations) return;
        Object.assign(globalClientTranslationCache, res.translations);
        setCache({ ...globalClientTranslationCache });
      })
      .catch(() => {
        // Silently degrade if Gemini translation temporarily unavailable
      });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [language, keySig]);

  return cache;
}
