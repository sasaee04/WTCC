import React, { useMemo, useState } from 'react';
import { ExternalLink, Globe, Search } from 'lucide-react';
import { CompanyDTO, Language, OpportunityDTO, UserRole } from '../types/nexus';
import { TRANSLATIONS } from '../i18n/translations';
import { localizeContent, tx } from '../i18n/persianData';
import { ExportDataMenu } from './ExportDataMenu';
import { exportStrategicReport } from '../utils/exportReport';

export interface GroundedResearchPayload {
  topic: string;
  synthesis: string;
  sources: Array<{ title: string; uri: string }>;
  modelUsed: string;
  latencyMs: number;
}

interface StrategicIntelligenceViewProps {
  companies: CompanyDTO[];
  opportunities: OpportunityDTO[];
  wtcCode: string;
  actorRole: UserRole;
  language: Language;
  liveFaCache?: Record<string, string>;
  onRunGroundedResearch: (topic: string) => Promise<GroundedResearchPayload>;
}

export const StrategicIntelligenceView: React.FC<StrategicIntelligenceViewProps> = ({
  companies,
  opportunities,
  wtcCode,
  actorRole,
  language,
  liveFaCache,
  onRunGroundedResearch,
}) => {
  const t = TRANSLATIONS[language];
  const isFa = language === 'fa';
  const loc = (text: string) => localizeContent(text, language, liveFaCache);
  const [scenarioFocus, setScenarioFocus] = useState<'germany_industrial' | 'benelux_maritime' | 'asean_biopharma'>(
    'germany_industrial'
  );
  const [researchTopic, setResearchTopic] = useState('');
  const [researching, setResearching] = useState(false);
  const [researchError, setResearchError] = useState<string | null>(null);
  const [researchResult, setResearchResult] = useState<GroundedResearchPayload | null>(null);

  const runResearch = async (topicOverride?: string) => {
    const q = (topicOverride ?? researchTopic).trim();
    if (q.length < 4 || researching) return;
    if (topicOverride !== undefined) setResearchTopic(topicOverride);
    setResearching(true);
    setResearchError(null);
    try {
      const res = await onRunGroundedResearch(q);
      setResearchResult(res);
    } catch (err: unknown) {
      setResearchError(
        err instanceof Error
          ? err.message
          : tx(language, 'Web-grounded research failed.', 'اجرای پژوهش متصل به وب با خطا مواجه شد.')
      );
    } finally {
      setResearching(false);
    }
  };

  const researchPresets = isFa
    ? [
        'الزامات اجرایی مکانیزم CBAM اتحادیه اروپا در سال ۲۰۲۶ برای واردات فولاد و آلومینیوم (آستانه ۵۰ تن)',
        'مقررات کنترل ۵۰ درصدی آفلاتوکسین اتحادیه اروپا برای واردات پسته به اسپانیا و گواهی‌های آزمایشگاهی لازم',
        'الزامات استاندارد VDE-AR-N 4110 آلمان برای تجهیزات تله‌متری شبکه برق و اینترنت اشیا صنعتی',
        'مقررات FuelEU Maritime و جریمه‌های کربنی کریدور دریایی بارسلونا به بندر روتردام',
      ]
    : [
        'EU CBAM 2026 definitive regime compliance thresholds (50t) for steel and aluminum importers',
        'EU 50% border aflatoxin inspection rules for pistachio imports into Spain and accredited lab certification',
        'Germany VDE-AR-N 4110 compliance requirements for grid telemetry and industrial IoT exporters',
        'FuelEU Maritime green corridor compliance rules between Port of Barcelona and Port of Rotterdam',
      ];

  // Observed Industry x Market Matrix
  const matrix = useMemo(() => {
    const industries = Array.from(new Set(opportunities.map((o) => o.industry))).sort();
    const markets = Array.from(new Set(opportunities.map((o) => o.geographicMarket))).sort();
    const cells = new Map<string, number>();
    for (const o of opportunities) {
      const k = `${o.industry}::${o.geographicMarket}`;
      cells.set(k, (cells.get(k) ?? 0) + 1);
    }
    return { industries, markets, cells };
  }, [opportunities]);

  // Observed Capability Concentration vs Unmet Capability Demand
  const capabilityAnalysis = useMemo(() => {
    const supply = new Map<string, number>();
    const demand = new Map<string, number>();
    for (const c of companies) {
      for (const cap of c.profile?.coreCapabilities ?? []) {
        supply.set(cap, (supply.get(cap) ?? 0) + 1);
      }
      for (const req of c.profile?.requiredCapabilities ?? []) {
        demand.set(req, (demand.get(req) ?? 0) + 1);
      }
    }
    const unmetNeeds = Array.from(demand.entries())
      .map(([cap, reqCount]) => ({
        capability: cap,
        demandCount: reqCount,
        localSupplyCount: supply.get(cap) ?? 0,
      }))
      .sort((a, b) => b.demandCount - a.demandCount)
      .slice(0, 8);
    return { unmetNeeds };
  }, [companies]);

  const germanyOpps = opportunities.filter((o) => o.geographicMarket === 'Germany').length;
  const hamCompanies = companies.filter((c) => c.wtcCode === 'WTC-HAM').length;
  const nlOpps = opportunities.filter((o) => o.geographicMarket === 'Netherlands').length;
  const sgOpps = opportunities.filter((o) => o.geographicMarket === 'Singapore').length;

  const scenarioMap = {
    germany_industrial: {
      title: tx(
        language,
        'Scenario A — Catalonia Industrial IoT & Hydrogen Corridor to Germany (DACH)',
        'سناریو الف — کریدور اینترنت اشیا صنعتی و هیدروژن کاتالونیا به آلمان (منطقه DACH)'
      ),
      observedFacts:
        language === 'fa'
          ? [
              `${germanyOpps} فرصت تجاری مستند و فعال در حوزه‌های اینترنت اشیا صنعتی، هیدروژن، مکمل‌های تغذیه‌ای و رباتیک بازار آلمان را هدف قرار داده‌اند.`,
              `${hamCompanies} پروفایل شریک تأییدشده آلمانی هم‌اکنون از طریق اشتراک‌گذاری با رضایت صریح WTC هامبورگ در دسترس است.`,
            ]
          : [
              `${germanyOpps} active documented opportunities target Germany across Industrial IoT, Hydrogen, Nutraceuticals, and Robotics.`,
              `${hamCompanies} verified German partner profiles are currently authorized via WTC Hamburg opt-in sharing.`,
            ],
      aiInterpretation: tx(
        language,
        'Concentrating Q1 WTC Barcelona trade-mission resources on VDE/PED pre-compliance readiness workshops with WTC Hamburg could compress distributor qualification lead times for Catalan industrial manufacturers.',
        'متمرکز کردن منابع هیئت تجاری سه‌ماهه اول WTC بارسلونا بر کارگاه‌های آمادگی پیش‌انطباق استانداردهای VDE و PED با همکاری WTC هامبورگ می‌تواند زمان ارزیابی توزیع‌کنندگان را برای تولیدکنندگان صنعتی کاتالونیا به‌طور محسوسی کاهش دهد.'
      ),
      explicitAssumptions:
        language === 'fa'
          ? [
              'فرض بر این است که توزیع‌کنندگان صنعتی آلمان حاشیه سود بالای ۳۵٪ را برای سخت‌افزار تله‌متری ساخت اتحادیه اروپا حفظ کنند.',
              'فرض بر این است که اشتراک‌گذاری دوجانبه بین WTC بارسلونا و WTC هامبورگ تحت رضایت ماده ۶(۱)(a) مقررات GDPR فعال بماند.',
              'تضمین تبدیل قطعی قرارداد با شرکت‌های برق شهری (Stadtwerke) طی ۱۲ ماه فرض نشده است زیرا چرخه‌های خرید متفاوت هستند.',
            ]
          : [
              'Assumes German industrial distributors maintain >35% margin availability for EU-manufactured telemetry hardware.',
              'Assumes bilateral WTC Barcelona–WTC Hamburg opt-in sharing remains active under GDPR Article 6(1)(a) consent.',
              'Does NOT assume guaranteed utility procurement conversion within 12 months (Stadtwerke procurement cycles vary).',
            ],
    },
    benelux_maritime: {
      title: tx(
        language,
        'Scenario B — Barcelona–Rotterdam FuelEU Maritime Green Corridor Alliance',
        'سناریو ب — ائتلاف کریدور سبز دریایی FuelEU بارسلونا–روتردام'
      ),
      observedFacts:
        language === 'fa'
          ? [
              `${nlOpps} فرصت فعال نوآوران دریایی بارسلونا را به اپراتورهای بندری روتردام متصل می‌کند.`,
              'انطباق مقرراتی FuelEU Maritime و گواهی امنیت سایبری NIS2 به‌عنوان الزامات تکرارشونده و مستند شرکا ثبت شده‌اند.',
            ]
          : [
              `${nlOpps} active opportunities link Barcelona maritime innovators with Rotterdam port operators.`,
              'FuelEU Maritime regulatory compliance and NIS2 security accreditation appear as recurring documented partner requirements.',
            ],
      aiInterpretation: tx(
        language,
        'Positioning WTC Barcelona maritime software firms alongside Rotterdam consortium leads increases eligibility for EU Green Corridor terminal modernization tenders.',
        'قرار دادن شرکت‌های نرم‌افزار دریایی WTC بارسلونا در کنار رهبران کنسرسیوم‌های روتردام، صلاحیت حضور در مناقصه‌های نوسازی پایانه‌های کریدور سبز اتحادیه اروپا را افزایش می‌دهد.'
      ),
      explicitAssumptions:
        language === 'fa'
          ? [
              'فرض بر این است که ارائه‌دهندگان نرم‌افزار دریایی کاتالونیا پیش از مناقصه‌های سه‌ماهه دوم ۲۰۲۷ ممیزی مستقل امنیت سایبری NIS2 را تکمیل کنند.',
              'فرض بر این است که شرکت Costa Brava Composites تا پیش از احراز گواهی DNV خارج از پیشنهادهای کنسرسیوم باقی بماند.',
            ]
          : [
              'Assumes Catalan maritime software vendors complete independent NIS2 cybersecurity attestation prior to Q2 2027 tenders.',
              'Assumes Costa Brava Composites remains excluded from consortium bids until DNV type approval is verified.',
            ],
    },
    asean_biopharma: {
      title: tx(
        language,
        'Scenario C — EU–ASEAN Cold-Chain Biopharma & Digital Trade Compliance Bridge',
        'سناریو ج — پل زنجیره سرد زیست‌دارویی و انطباق تجارت دیجیتال اروپا–آسه‌آن'
      ),
      observedFacts:
        language === 'fa'
          ? [
              `${sgOpps} فرصت فعال شرکت‌های علوم زیستی و فناوری تجارت بارسلونا را به اعضای WTC سنگاپور متصل می‌کند.`,
              'هر دو شرکت BioCat Diagnostics و NauticPay Compliance دارای تطابق‌های دوجانبه مستند با هاب‌های سنگاپور هستند.',
            ]
          : [
              `${sgOpps} active opportunities connect Barcelona Life Sciences and TradeTech companies with WTC Singapore members.`,
              'Both BioCat Diagnostics and NauticPay Compliance hold documented bilateral matches with Singapore hubs.',
            ],
      aiInterpretation: tx(
        language,
        'Bundling GDPR-compliant EU CBAM compliance APIs with circular GDP cold-chain logistics creates a defensible EU–ASEAN trade facilitation niche for WTC Barcelona.',
        'ترکیب APIهای انطباق CBAM اتحادیه اروپا (سازگار با GDPR) با لجستیک زنجیره سرد چرخه‌ای دارای گواهی GDP، یک مزیت تخصصی پایدار برای تسهیل تجارت اروپا–آسه‌آن توسط WTC بارسلونا ایجاد می‌کند.'
      ),
      explicitAssumptions:
        language === 'fa'
          ? [
              'فرض بر این است که بندهای انتقال فرامرزی داده PDPA سنگاپور برای APIهای تله‌متری و آلایندگی امضا شود.',
              'فرض بر این است که بسته‌بندی‌های چندبارمصرف زنجیره سرد آزمون مستقل حرارتی خطوط استوایی ۴۰+ درجه را با موفقیت پشت سر بگذارند.',
            ]
          : [
              'Assumes Singapore PDPA cross-border transfer clauses are executed for telemetry and emissions APIs.',
              'Assumes +40°C tropical lane thermal validation passes independent testing for reusable cold-chain shippers.',
            ],
    },
  };

  const activeScenario = scenarioMap[scenarioFocus];

  return (
    <div className="space-y-8">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-5 border-b border-slate-200">
        <div className="space-y-1">
          <p className="text-xs font-medium text-[#9A7426]">
            {tx(
              language,
              'Strategic Trade Intelligence · Observed Facts Strictly Separated from AI Interpretations',
              'هوشمندی راهبردی تجارت · تفکیک دقیق داده‌های مشاهده‌شده از تحلیل‌های هوش مصنوعی'
            )}
          </p>
          <h1 className="text-2xl lg:text-3xl font-semibold text-[#0B1B34] tracking-tight">
            {t.nav.strategic}
          </h1>
          <p className="text-sm text-slate-600 max-w-2xl">
            {tx(
              language,
              'Identify sector-by-market concentration, unmet member capability gaps, and assumption-explicit expansion scenarios across WTC Barcelona and partner WTCA corridors.',
              'تمرکز صنعت در برابر بازار، شکاف‌های توانمندی برآورده‌نشده اعضا و سناریوهای توسعه مبتنی بر مفروضات شفاف را در WTC بارسلونا و کریدورهای شریک WTCA تحلیل کنید.'
            )}
          </p>
        </div>
        <div className="shrink-0">
          <ExportDataMenu
            title={tx(language, 'Export Data', 'خروجی داده راهبردی')}
            actorRole={actorRole}
            language={language}
            formats={['pdf', 'xlsx', 'csv']}
            onExport={(fmt) =>
              exportStrategicReport(fmt, {
                companies,
                opportunities,
                matrix,
                unmetCapabilities: capabilityAnalysis.unmetNeeds,
                wtcCode,
                actorRole,
                language,
              })
            }
          />
        </div>
      </div>

      {/* Industry x Geographic Market Matrix */}
      <section className="bg-white border border-slate-200 rounded-lg p-6 space-y-4">
        <div>
          <h2 className="text-base font-semibold text-[#0B1B34]">
            {tx(
              language,
              'Observed Opportunity Concentration Matrix (Industry × Target Market)',
              'ماتریس تمرکز فرصت‌های مشاهده‌شده (صنعت × بازار هدف)'
            )}
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            {tx(
              language,
              'Direct count of documented opportunities (Observed Data)',
              'شمارش مستقیم فرصت‌های مستند ثبت‌شده (داده مشاهده‌شده)'
            )}
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-start border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
                <th className="py-2.5 pe-4 text-start">
                  {tx(language, 'Industry Cluster', 'خوشه صنعتی')}
                </th>
                {matrix.markets.map((m) => (
                  <th key={m} className="py-2.5 px-3 text-end">
                    {loc(m)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {matrix.industries.map((ind) => (
                <tr key={ind}>
                  <td className="py-2.5 pe-4 font-medium text-[#0B1B34]">{loc(ind)}</td>
                  {matrix.markets.map((m) => {
                    const val = matrix.cells.get(`${ind}::${m}`) ?? 0;
                    return (
                      <td
                        key={m}
                        className={`py-2.5 px-3 text-end font-mono-tabular ${
                          val > 0 ? 'font-semibold text-[#0B1B34] bg-[#B68D3A]/10' : 'text-slate-300'
                        }`}
                      >
                        {val}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Capability Demand vs Local Supply Gaps */}
      <section className="bg-white border border-slate-200 rounded-lg p-6 space-y-4">
        <div>
          <h2 className="text-base font-semibold text-[#0B1B34]">
            {tx(
              language,
              'Community Capability Demand & Partner Sourcing Gaps',
              'تقاضای توانمندی در جامعه اعضا و شکاف‌های تأمین شریک'
            )}
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            {tx(
              language,
              'Observed capabilities explicitly requested by community members compared against authorized network supply',
              'مقایسه توانمندی‌های درخواستی صریح اعضای جامعه با عرضه مجاز موجود در شبکه'
            )}
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-start border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
                <th className="py-2 pe-4 text-start">
                  {tx(language, 'Required Capability', 'توانمندی مورد نیاز')}
                </th>
                <th className="py-2 px-3 text-end">
                  {tx(language, 'Companies Requesting', 'شرکت‌های متقاضی')}
                </th>
                <th className="py-2 ps-3 text-end">
                  {tx(language, 'Authorized Suppliers', 'تأمین‌کنندگان مجاز')}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {capabilityAnalysis.unmetNeeds.map((row) => (
                <tr key={row.capability}>
                  <td className="py-2.5 pe-4 font-medium text-[#0B1B34]">{loc(row.capability)}</td>
                  <td className="py-2.5 px-3 text-end font-mono-tabular text-slate-700">
                    {row.demandCount}
                  </td>
                  <td className="py-2.5 ps-3 text-end font-mono-tabular text-[#9A7426] font-medium">
                    {row.localSupplyCount}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Assumption-Explicit Scenario Exploration */}
      <section className="bg-white border border-slate-200 rounded-lg p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-[#0B1B34]">
              {tx(language, 'Strategic Corridor Scenario Analysis', 'تحلیل سناریوی کریدورهای راهبردی')}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {tx(
                language,
                'Explicit separation between Observed Facts, Strategic Interpretation, and Underlying Assumptions',
                'جداسازی شفاف بین حقایق مشاهده‌شده، تفسیر راهبردی و مفروضات زیربنایی'
              )}
            </p>
          </div>
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-md">
            {(
              [
                ['germany_industrial', tx(language, 'BCN → Germany', 'بارسلونا ← آلمان')],
                ['benelux_maritime', tx(language, 'BCN → Rotterdam', 'بارسلونا ← روتردام')],
                ['asean_biopharma', tx(language, 'BCN → Singapore', 'بارسلونا ← سنگاپور')],
              ] as const
            ).map(([k, label]) => (
              <button
                key={k}
                type="button"
                onClick={() => setScenarioFocus(k)}
                className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                  scenarioFocus === k ? 'bg-white text-[#0B1B34] shadow-sm' : 'text-slate-600'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <h3 className="text-sm font-semibold text-[#0B1B34]">{activeScenario.title}</h3>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 text-xs">
          <div className="border border-slate-200 rounded p-4 space-y-2">
            <div className="font-semibold text-[#0B1B34]">
              {tx(language, '1. Observed Data Facts', '۱. حقایق مبتنی بر داده‌های مشاهده‌شده')}
            </div>
            <ul className="list-disc ps-4 space-y-1.5 text-slate-700">
              {activeScenario.observedFacts.map((f, i) => (
                <li key={i}>{f}</li>
              ))}
            </ul>
          </div>

          <div className="border border-slate-200 rounded p-4 space-y-2 bg-[#FAFBFD]">
            <div className="font-semibold text-[#9A7426]">
              {tx(
                language,
                '2. Strategic Interpretation (AI / Advisory)',
                '۲. تفسیر راهبردی (تحلیل هوش مصنوعی / مشاوره‌ای)'
              )}
            </div>
            <p className="text-slate-700 leading-relaxed">{activeScenario.aiInterpretation}</p>
          </div>

          <div className="border border-amber-200 rounded p-4 space-y-2 bg-amber-50/40">
            <div className="font-semibold text-amber-900">
              {tx(language, '3. Explicit Assumptions & Limits', '۳. مفروضات صریح و محدودیت‌ها')}
            </div>
            <ul className="list-disc ps-4 space-y-1.5 text-slate-700">
              {activeScenario.explicitAssumptions.map((a, i) => (
                <li key={i}>{a}</li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* Live Web-Grounded Trade & Regulatory Research (Gemini + Google Search Grounding) */}
      <section
        className="bg-white border border-slate-200 rounded-lg p-6 space-y-4"
        data-testid="grounded-research-section"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-[#0B1B34] flex items-center gap-2">
              <Globe className="w-4 h-4 text-[#9A7426]" aria-hidden="true" />
              {tx(
                language,
                'Live Web-Grounded Trade & Regulatory Research',
                'پژوهش زنده تجارت جهانی و مقررات (متصل به جست‌وجوی وب)'
              )}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {tx(
                language,
                'Synthesizes up-to-date global trade regulations, tariff regimes, and corridor compliance rules with verifiable web citations.',
                'پژوهش زنده درباره مقررات تجارت بین‌الملل، تعرفه‌ها، CBAM و استانداردهای انطباق همراه با ارجاعات مستقیم به منابع معتبر وب.'
              )}
            </p>
          </div>
          {researchResult && (
            <span className="text-[11px] font-mono-tabular text-slate-500">
              {researchResult.modelUsed} · {researchResult.latencyMs}ms
            </span>
          )}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void runResearch();
          }}
          className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5"
        >
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute start-3 top-2.5" aria-hidden="true" />
            <input
              type="text"
              aria-label={tx(language, 'Trade research topic', 'موضوع پژوهش تجارت جهانی')}
              value={researchTopic}
              onChange={(e) => setResearchTopic(e.target.value)}
              placeholder={tx(
                language,
                'Enter a regulation, trade corridor, tariff, or market-entry question...',
                'موضوع مقرراتی، کریدور تجاری، استاندارد گمرکی یا بازار هدف را وارد کنید...'
              )}
              className="w-full ps-9 pe-3 py-2 text-sm border border-slate-300 rounded-md text-[#0B1B34]"
            />
          </div>
          <button
            type="submit"
            disabled={researching || researchTopic.trim().length < 4}
            className="inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-medium bg-[#0B1B34] text-white rounded-md hover:bg-[#132A4F] disabled:opacity-50 whitespace-nowrap"
          >
            {researching
              ? tx(language, 'Researching web...', 'در حال پژوهش زنده در وب...')
              : tx(language, 'Run Grounded Research', 'اجرای پژوهش با استناد وب')}
          </button>
        </form>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs">
          {researchPresets.map((preset) => (
            <button
              key={preset}
              type="button"
              disabled={researching}
              onClick={() => void runResearch(preset)}
              className="text-start px-3 py-2 rounded border border-slate-200 hover:bg-slate-50 text-slate-700 transition-colors"
            >
              {preset}
            </button>
          ))}
        </div>

        {researchError && (
          <div role="alert" className="p-3 bg-red-50 border border-red-200 rounded text-xs text-red-700">
            {researchError}
          </div>
        )}

        {researchResult && (
          <div className="pt-4 border-t border-slate-200 space-y-4">
            <div className="text-sm text-slate-800 leading-relaxed whitespace-pre-line bg-[#FAFBFD] border border-slate-200 rounded-lg p-5">
              {researchResult.synthesis}
            </div>
            {researchResult.sources.length > 0 && (
              <div className="space-y-2">
                <h3 className="text-xs font-semibold text-[#0B1B34]">
                  {isFa
                    ? `منابع وب استنادشده (${researchResult.sources.length})`
                    : `Cited Web Sources (${researchResult.sources.length})`}
                </h3>
                <div className="flex flex-wrap gap-2">
                  {researchResult.sources.map((src) => (
                    <a
                      key={src.uri}
                      href={src.uri}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] bg-white border border-slate-200 rounded hover:border-[#B68D3A] text-[#0B1B34] transition-colors"
                    >
                      <ExternalLink className="w-3 h-3 text-[#9A7426] shrink-0" aria-hidden="true" />
                      <span className="truncate max-w-[260px]">{src.title}</span>
                    </a>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
};

