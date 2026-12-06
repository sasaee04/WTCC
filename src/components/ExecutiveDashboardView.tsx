import React from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowLeft, ArrowRight, RefreshCw } from 'lucide-react';
import { DashboardMetricsDTO, Language, OpportunityDTO, UserRole } from '../types/nexus';
import { TRANSLATIONS } from '../i18n/translations';
import { localizeContent, TRADE_NEWS_SIGNALS, tx } from '../i18n/persianData';
import { ExportDataMenu } from './ExportDataMenu';
import { exportExecutiveReport } from '../utils/exportReport';

interface ExecutiveDashboardViewProps {
  metrics: DashboardMetricsDTO | null;
  industries: string[];
  markets: string[];
  recentOpportunities: OpportunityDTO[];
  industryFilter: string;
  marketFilter: string;
  dataScope: string;
  wtcCode: string;
  actorRole: UserRole;
  onFilterChange: (next: { industry?: string; market?: string; dataScope?: string }) => void;
  onRefresh: () => void;
  onLaunchScenario: () => void;
  onOpenOpportunity: (oppId: string) => void;
  language: Language;
  liveFaCache?: Record<string, string>;
  loading: boolean;
}

export const ExecutiveDashboardView: React.FC<ExecutiveDashboardViewProps> = ({
  metrics,
  industries,
  markets,
  recentOpportunities,
  industryFilter,
  marketFilter,
  dataScope,
  wtcCode,
  actorRole,
  onFilterChange,
  onRefresh,
  onLaunchScenario,
  onOpenOpportunity,
  language,
  liveFaCache,
  loading,
}) => {
  const t = TRANSLATIONS[language];
  const isFa = language === 'fa';
  const loc = (s: string | null | undefined) => localizeContent(s, language, liveFaCache);

  if (!metrics) {
    return (
      <div className="space-y-6">
        <div className="h-8 w-64 bg-slate-200 rounded animate-pulse" />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-28 bg-white border border-slate-200 rounded-lg animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  const primaryKpis = [
    {
      label: t.kpis.registeredCompanies,
      value: metrics.counts.totalRegisteredCompanies,
      sub: isFa
        ? `${metrics.counts.activeParticipatingCompanies} فعال · ${metrics.counts.verifiedCompanyProfiles} تأییدشده`
        : `${metrics.counts.activeParticipatingCompanies} active · ${metrics.counts.verifiedCompanyProfiles} verified`,
    },
    {
      label: t.kpis.identifiedOpportunities,
      value: metrics.counts.identifiedOpportunities,
      sub: isFa
        ? `${metrics.counts.opportunitiesAwaitingValidation} در انتظار اعتبارسنجی`
        : `${metrics.counts.opportunitiesAwaitingValidation} awaiting validation`,
    },
    {
      label: t.kpis.approvedIntros,
      value: metrics.counts.approvedIntroductions,
      sub: isFa
        ? `${metrics.counts.meetingsFacilitated} جلسه تسهیل‌شده`
        : `${metrics.counts.meetingsFacilitated} meetings facilitated`,
    },
    {
      label: t.kpis.inNegotiation,
      value: metrics.counts.opportunitiesInNegotiation,
      sub: isFa
        ? `${metrics.counts.confirmedCommercialOutcomes} نتیجه قطعی`
        : `${metrics.counts.confirmedCommercialOutcomes} confirmed outcomes`,
    },
    {
      label: t.kpis.recordedValue,
      value: `€${(metrics.commercialSummary.recordedWonValueEur / 1_000_000).toFixed(2)}M`,
      sub: metrics.isDemoEnvironment
        ? tx(language, 'Demo data · Recorded outcomes', 'داده نمایشی · نتایج ثبت‌شده')
        : tx(language, 'Verified & demo recorded outcomes', 'نتایج واقعی و نمایشی ثبت‌شده'),
    },
  ];

  const localizedFunnel = metrics.conversionFunnel.map((item) => ({
    ...item,
    label: loc(item.label),
  }));

  const localizedMarkets = metrics.opportunitiesByMarket.map((item) => ({
    ...item,
    market: loc(item.market),
  }));

  const localizedTrends = metrics.trendsOverTime.map((item) => ({
    ...item,
    month: loc(item.month),
  }));

  return (
    <div className="space-y-8">
      {/* Executive Header Strip + Flagship Scenario Launch */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-6 border-b border-slate-200">
        <div className="space-y-1.5">
          <p className="text-xs font-medium text-[#9A7426]">
            {loc(metrics.scopeLabel)} ·{' '}
            {metrics.isDemoEnvironment
              ? tx(language, 'Demonstration Dataset Active', 'مجموعه‌داده نمایشی فعال است')
              : isFa
                ? `${metrics.counts.verifiedRealRecords} رکورد واقعی تأییدشده / ${metrics.counts.demoRecords} رکورد نمایشی`
                : `${metrics.counts.verifiedRealRecords} Verified Records / ${metrics.counts.demoRecords} Demo Records`}
          </p>
          <h1 className="text-2xl lg:text-3xl font-semibold text-[#0B1B34] tracking-tight">
            {t.nav.executive}
          </h1>
          <p className="text-sm text-slate-600 max-w-2xl">
            {loc(metrics.commercialSummary.note)}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <ExportDataMenu
            title={tx(language, 'Global Trade Report', 'گزارش تجارت جهانی (خروجی)')}
            actorRole={actorRole}
            language={language}
            formats={['pdf', 'xlsx', 'csv']}
            onExport={(fmt) =>
              exportExecutiveReport(fmt, {
                metrics,
                opportunities: recentOpportunities,
                filters: {
                  industry: industryFilter,
                  market: marketFilter,
                  dataScope,
                },
                wtcCode,
                actorRole,
                language,
              })
            }
          />
          <button
            type="button"
            onClick={onRefresh}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-[#0B1B34] bg-white border border-slate-300 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
            {t.actions.refresh}
          </button>
          <button
            type="button"
            onClick={onLaunchScenario}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-[#0B1B34] rounded-md hover:bg-[#132A4F] transition-colors whitespace-nowrap"
          >
            {t.actions.runScenario}
            {isFa ? (
              <ArrowLeft className="w-3.5 h-3.5 text-[#D8B465]" aria-hidden="true" />
            ) : (
              <ArrowRight className="w-3.5 h-3.5 text-[#D8B465]" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-wrap xl:flex-nowrap items-center gap-3 bg-white border border-slate-200 rounded-lg px-4 py-2.5">
        <div className="flex items-center gap-1.5">
          <label htmlFor="dash-industry" className="text-xs font-medium text-slate-600 whitespace-nowrap">
            {tx(language, 'Industry', 'صنعت')}
          </label>
          <select
            id="dash-industry"
            value={industryFilter}
            onChange={(e) => onFilterChange({ industry: e.target.value })}
            className="text-xs border border-slate-300 rounded-md px-2 py-1.5 bg-white text-[#0B1B34] max-w-[180px]"
          >
            <option value="all">{tx(language, 'All Industries', 'همه صنایع')}</option>
            {industries.map((ind) => (
              <option key={ind} value={ind}>
                {loc(ind)}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-1.5">
          <label htmlFor="dash-market" className="text-xs font-medium text-slate-600 whitespace-nowrap">
            {tx(language, 'Market', 'بازار هدف')}
          </label>
          <select
            id="dash-market"
            value={marketFilter}
            onChange={(e) => onFilterChange({ market: e.target.value })}
            className="text-xs border border-slate-300 rounded-md px-2 py-1.5 bg-white text-[#0B1B34]"
          >
            <option value="all">{tx(language, 'All Markets', 'همه بازارها')}</option>
            {markets.map((m) => (
              <option key={m} value={m}>
                {loc(m)}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-1.5">
          <label htmlFor="dash-scope" className="text-xs font-medium text-slate-600 whitespace-nowrap">
            {tx(language, 'Provenance', 'منبع داده')}
          </label>
          <select
            id="dash-scope"
            value={dataScope}
            onChange={(e) => onFilterChange({ dataScope: e.target.value })}
            className="text-xs border border-slate-300 rounded-md px-2 py-1.5 bg-white text-[#0B1B34]"
          >
            <option value="all">{tx(language, 'All Records', 'همه رکوردها')}</option>
            <option value="demo_only">{tx(language, 'Demo Only', 'فقط داده‌های نمایشی')}</option>
            <option value="real_only">{tx(language, 'Verified Only', 'فقط داده‌های واقعی')}</option>
          </select>
        </div>

        <div className="xl:ms-auto text-xs text-slate-500 font-mono-tabular whitespace-nowrap">
          {isFa
            ? `تکمیل پروفایل: ${metrics.communityEngagement.avgProfileCompleteness}% · رضایت بین‌مرکزی: ${metrics.communityEngagement.crossWtcConsentRate}%`
            : `Completeness: ${metrics.communityEngagement.avgProfileCompleteness}% · Cross-WTC Consent: ${metrics.communityEngagement.crossWtcConsentRate}%`}
        </div>
      </div>

      {/* Primary KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4" data-testid="kpi-grid">
        {primaryKpis.map((kpi) => (
          <div
            key={kpi.label}
            className="bg-white border border-slate-200 rounded-lg p-5 flex flex-col justify-between"
          >
            <span className="text-xs font-medium text-slate-500">{kpi.label}</span>
            <div className="mt-3 text-2xl font-semibold text-[#0B1B34] font-mono-tabular" dir="ltr">
              {kpi.value}
            </div>
            <p className="mt-2 text-xs text-slate-500">{kpi.sub}</p>
          </div>
        ))}
      </div>

      {/* Charts Row 1: Conversion Funnel & Opportunities by Geographic Market */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-7 bg-white border border-slate-200 rounded-lg p-6">
          <div className="flex items-baseline justify-between mb-5">
            <div>
              <h2 className="text-base font-semibold text-[#0B1B34]">
                {tx(language, 'Opportunity Conversion Funnel', 'قیف تبدیل فرصت‌های تجاری')}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {tx(
                  language,
                  'Cumulative progression from discovery to recorded commercial outcomes',
                  'پیشرفت تجمعی از مرحله کشف فرصت تا ثبت نتیجه تجاری قطعی'
                )}
              </p>
            </div>
            <span className="text-xs text-slate-500">
              {metrics.isDemoEnvironment
                ? tx(language, 'Demo Dataset', 'داده نمایشی')
                : tx(language, 'Live & Demo', 'زنده و نمایشی')}
            </span>
          </div>
          <div className="h-64" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={localizedFunnel} layout="vertical" margin={{ left: 20, right: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" horizontal={false} />
                <XAxis type="number" allowDecimals={false} tick={{ fontSize: 12, fill: '#475569' }} />
                <YAxis
                  type="category"
                  dataKey="label"
                  width={126}
                  tick={{ fontSize: 12, fill: '#0B1B34' }}
                />
                <Tooltip
                  contentStyle={{
                    borderRadius: 6,
                    borderColor: '#CBD5E1',
                    fontSize: 12,
                  }}
                />
                <Bar
                  dataKey="count"
                  name={tx(language, 'Opportunities', 'تعداد فرصت‌ها')}
                  fill="#0B1B34"
                  radius={[0, 4, 4, 0]}
                  barSize={22}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="lg:col-span-5 bg-white border border-slate-200 rounded-lg p-6">
          <div className="flex items-baseline justify-between mb-5">
            <div>
              <h2 className="text-base font-semibold text-[#0B1B34]">
                {tx(language, 'Opportunities by Geographic Market', 'فرصت‌ها بر اساس بازار جغرافیایی')}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {tx(
                  language,
                  'Cross-border export and strategic partner corridors',
                  'کریدورهای صادراتی فرامرزی و شرکای راهبردی'
                )}
              </p>
            </div>
            <span className="text-xs text-slate-500 font-mono-tabular">
              {isFa
                ? `${metrics.opportunitiesByMarket.length} بازار`
                : `${metrics.opportunitiesByMarket.length} markets`}
            </span>
          </div>
          <div className="h-64" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={localizedMarkets} margin={{ top: 8, right: 12, left: -12, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="market" tick={{ fontSize: 11, fill: '#0B1B34' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#475569' }} />
                <Tooltip contentStyle={{ borderRadius: 6, borderColor: '#CBD5E1', fontSize: 12 }} />
                <Bar
                  dataKey="count"
                  name={tx(language, 'Active Opportunities', 'فرصت‌های فعال')}
                  fill="#B68D3A"
                  radius={[4, 4, 0, 0]}
                  barSize={32}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* Charts Row 2: Industry Breakdown & Trends Over Time */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-6 bg-white border border-slate-200 rounded-lg p-6">
          <div className="mb-4">
            <h2 className="text-base font-semibold text-[#0B1B34]">
              {tx(language, 'Opportunities by Industry', 'فرصت‌ها بر اساس صنعت')}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {tx(
                language,
                'Total opportunities compared with confirmed member business requirements',
                'مقایسه مجموع فرصت‌ها با نیازهای تجاری تأییدشده شرکت‌های عضو'
              )}
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-start border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-medium text-slate-500">
                  <th className="py-2.5 pe-4 text-start">{tx(language, 'Industry Cluster', 'خوشه صنعتی')}</th>
                  <th className="py-2.5 px-3 text-end">{tx(language, 'Total', 'مجموع')}</th>
                  <th className="py-2.5 ps-3 text-end">{tx(language, 'Confirmed Req.', 'نیاز تأییدشده')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {metrics.opportunitiesByIndustry.length === 0 ? (
                  <tr>
                    <td colSpan={3} className="py-6 text-center text-xs text-slate-500">
                      {tx(language, 'No opportunities match the active filters.', 'فرصتی با فیلترهای فعال یافت نشد.')}
                    </td>
                  </tr>
                ) : (
                  metrics.opportunitiesByIndustry.map((row) => (
                    <tr key={row.industry} className="hover:bg-slate-50/70">
                      <td className="py-2.5 pe-4 font-medium text-[#0B1B34]">{loc(row.industry)}</td>
                      <td className="py-2.5 px-3 text-end font-mono-tabular text-slate-700">
                        {row.count}
                      </td>
                      <td className="py-2.5 ps-3 text-end font-mono-tabular text-[#9A7426] font-medium">
                        {row.verifiedCount}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>

        <section className="lg:col-span-6 bg-white border border-slate-200 rounded-lg p-6">
          <div className="flex items-baseline justify-between mb-4">
            <div>
              <h2 className="text-base font-semibold text-[#0B1B34]">
                {tx(language, 'Pipeline Velocity Trend', 'روند پیشرفت خط لوله فرصت‌ها')}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {tx(
                  language,
                  'Illustrative 6-month demo progression synced with current Dec live counts',
                  'روند ۶ ماهه نمایشی همگام‌شده با شمارش زنده ماه جاری'
                )}
              </p>
            </div>
            <span className="text-xs text-[#9A7426]">{tx(language, 'Demo Series', 'سری نمایشی')}</span>
          </div>
          <div className="h-56" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={localizedTrends} margin={{ top: 8, right: 16, left: -12, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#475569' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#475569' }} />
                <Tooltip contentStyle={{ borderRadius: 6, borderColor: '#CBD5E1', fontSize: 12 }} />
                <Line
                  type="monotone"
                  dataKey="identified"
                  name={tx(language, 'Identified', 'شناسایی‌شده')}
                  stroke="#0B1B34"
                  strokeWidth={2}
                  dot={{ r: 3 }}
                />
                <Line
                  type="monotone"
                  dataKey="validated"
                  name={tx(language, 'Validated', 'اعتبارسنجی‌شده')}
                  stroke="#B68D3A"
                  strokeWidth={2}
                  dot={{ r: 3 }}
                />
                <Line
                  type="monotone"
                  dataKey="won"
                  name={tx(language, 'Closed Won', 'موفق — عقد قرارداد')}
                  stroke="#16A34A"
                  strokeWidth={2}
                  dot={{ r: 3 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* Latest Global Trade & Regulatory News Briefings (4-language localized including Persian) */}
      <section className="bg-white border border-slate-200 rounded-lg p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-[#0B1B34]">
              {tx(language, 'Global Trade & Industry News Briefings', 'اخبار و سیگنال‌های تجارت جهانی و صنایع هدف')}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {tx(
                language,
                'Curated regulatory and market briefings linked to WTC Barcelona cross-border corridors',
                'خبرها و تحلیل‌های مقرراتی مرتبط با کریدورهای تجاری بین‌المللی WTC بارسلونا (ترجمه‌شده به زبان انتخابی)'
              )}
            </p>
          </div>
          <span className="text-xs text-[#9A7426]">
            {tx(language, 'Authorized Trade Signals', 'سیگنال‌های تجاری مجاز')}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {TRADE_NEWS_SIGNALS.slice(0, 3).map((news) => (
            <article
              key={news.id}
              className="border border-slate-200 rounded-lg p-4 flex flex-col justify-between gap-3 bg-[#FAFBFD]"
            >
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[11px] text-slate-500">
                  <span className="font-medium text-[#9A7426]">
                    {isFa ? news.categoryFa : news.category}
                  </span>
                  <span className="font-mono-tabular">{news.publishedAt}</span>
                </div>
                <h3 className="text-sm font-semibold text-[#0B1B34] leading-snug">
                  {news.title[language]}
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {news.summary[language]}
                </p>
              </div>
              <div className="pt-2.5 border-t border-slate-200/80 text-[11px] text-slate-500">
                <div className="text-[#0B1B34] font-medium mb-1">
                  {isFa ? news.corridorFa : news.corridor}
                </div>
                <div>{isFa ? news.sourceNameFa : news.sourceName}</div>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Priority Execution Queue */}
      <section className="bg-white border border-slate-200 rounded-lg p-6">
        <div className="flex items-baseline justify-between mb-4">
          <div>
            <h2 className="text-base font-semibold text-[#0B1B34]">
              {tx(language, 'Active Opportunity Execution Queue', 'صف اجرای فرصت‌های تجاری فعال')}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {tx(
                language,
                'Click any opportunity to inspect supporting evidence, human approval gates, and commercial outcomes',
                'برای بررسی شواهد پشتیبان، دروازه تأیید انسانی و ثبت نتایج تجاری، روی هر فرصت کلیک کنید'
              )}
            </p>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-start border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-xs font-medium text-slate-500">
                <th className="py-2.5 pe-4 text-start">{tx(language, 'Code', 'کد')}</th>
                <th className="py-2.5 pe-4 text-start">{tx(language, 'Opportunity', 'فرصت تجاری')}</th>
                <th className="py-2.5 pe-4 text-start">{tx(language, 'Market', 'بازار هدف')}</th>
                <th className="py-2.5 pe-4 text-start">{tx(language, 'Classification', 'طبقه‌بندی شواهد')}</th>
                <th className="py-2.5 pe-4 text-start">{tx(language, 'Stage', 'مرحله اجرا')}</th>
                <th className="py-2.5 text-end">{tx(language, 'Confidence', 'سطح اطمینان')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {recentOpportunities.map((opp) => (
                <tr key={opp.id} className="hover:bg-slate-50 transition-colors">
                  <td className="py-3 pe-4 font-mono-tabular text-xs text-slate-600 whitespace-nowrap">
                    {opp.code}
                  </td>
                  <td className="py-3 pe-4">
                    <button
                      type="button"
                      onClick={() => onOpenOpportunity(opp.id)}
                      className="text-start font-medium text-[#0B1B34] hover:text-[#9A7426] hover:underline"
                    >
                      {loc(opp.title)}
                    </button>
                    <div className="text-xs text-slate-500 mt-0.5">
                      {opp.leadCompanyName} ·{' '}
                      {opp.counterpartyCompanyName ?? tx(language, 'Partner TBD', 'شریک در حال تعیین')} ·{' '}
                      {opp.isDemoData
                        ? tx(language, 'Demo Data', 'داده نمایشی')
                        : tx(language, 'Verified Record', 'رکورد واقعی تأییدشده')}
                    </div>
                  </td>
                  <td className="py-3 pe-4 text-xs text-slate-700 whitespace-nowrap">
                    {loc(opp.geographicMarket)}
                  </td>
                  <td className="py-3 pe-4 text-xs text-slate-700 whitespace-nowrap">
                    {t.classifications[opp.classification]}
                  </td>
                  <td className="py-3 pe-4 text-xs font-medium text-[#0B1B34] whitespace-nowrap">
                    {t.stages[opp.stage]}
                  </td>
                  <td className="py-3 text-end font-mono-tabular text-xs text-slate-700">
                    {opp.confidenceLevel}%
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
