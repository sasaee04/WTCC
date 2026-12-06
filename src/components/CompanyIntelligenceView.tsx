import React, { useMemo, useState } from 'react';
import { Download, Search } from 'lucide-react';
import { CompanyDTO, DataVisibility, Language } from '../types/nexus';
import { TRANSLATIONS } from '../i18n/translations';
import { localizeContent, tx } from '../i18n/persianData';
import { SemanticSearchPanel, SemanticSearchPayload } from './SemanticSearchPanel';

interface CompanyIntelligenceViewProps {
  companies: CompanyDTO[];
  language: Language;
  liveFaCache?: Record<string, string>;
  onUpdateVisibility: (companyId: string, visibility: DataVisibility) => Promise<void>;
  onExportGdpr: (companyId: string, tradeName: string) => Promise<void>;
  onAnalyzeCompany: (companyId: string) => void;
  onSemanticSearch: (payload: {
    query: string;
    imageBase64?: string;
    imageMimeType?: string;
  }) => Promise<SemanticSearchPayload>;
  onOpenOpportunity?: (oppId: string) => void;
}

export const CompanyIntelligenceView: React.FC<CompanyIntelligenceViewProps> = ({
  companies,
  language,
  liveFaCache,
  onUpdateVisibility,
  onExportGdpr,
  onAnalyzeCompany,
  onSemanticSearch,
  onOpenOpportunity,
}) => {
  const t = TRANSLATIONS[language];
  const isFa = language === 'fa';
  const loc = (s: string | null | undefined) => localizeContent(s, language, liveFaCache);

  const [search, setSearch] = useState('');
  const [wtcFilter, setWtcFilter] = useState('all');
  const [selectedId, setSelectedId] = useState<string>(companies[0]?.id ?? '');
  const [savingVis, setSavingVis] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const wtcCodes = useMemo(
    () => Array.from(new Set(companies.map((c) => c.wtcCode ?? 'WTC'))).sort(),
    [companies]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return companies.filter((c) => {
      if (wtcFilter !== 'all' && c.wtcCode !== wtcFilter) return false;
      if (!q) return true;
      return (
        c.tradeName.toLowerCase().includes(q) ||
        c.industry.toLowerCase().includes(q) ||
        loc(c.industry).toLowerCase().includes(q) ||
        c.city.toLowerCase().includes(q) ||
        loc(c.city).toLowerCase().includes(q) ||
        c.country.toLowerCase().includes(q) ||
        loc(c.country).toLowerCase().includes(q) ||
        (c.profile?.coreCapabilities ?? []).some(
          (cap) => cap.toLowerCase().includes(q) || loc(cap).toLowerCase().includes(q)
        )
      );
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [companies, search, wtcFilter, language]);

  const selected =
    companies.find((c) => c.id === selectedId) ?? filtered[0] ?? companies[0] ?? null;

  const localizedSummary = selected?.profile
    ? language === 'fa'
      ? loc(selected.profile.summaryEn)
      : language === 'es'
        ? selected.profile.summaryEs
        : language === 'ca'
          ? selected.profile.summaryCa
          : selected.profile.summaryEn
    : '';

  const handleVisChange = async (vis: DataVisibility) => {
    if (!selected) return;
    setSavingVis(true);
    setFeedback(null);
    try {
      await onUpdateVisibility(selected.id, vis);
      setFeedback(
        isFa
          ? `سیاست محرمانگی به «${loc(vis)}» تغییر یافت و نسخه جدید پروفایل ثبت شد.`
          : `Updated visibility policy to "${vis}" and recorded profile version.`
      );
    } catch (e: unknown) {
      setFeedback(
        e instanceof Error
          ? e.message
          : tx(language, 'Failed to update visibility.', 'به‌روزرسانی سطح محرمانگی با خطا مواجه شد.')
      );
    } finally {
      setSavingVis(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="pb-5 border-b border-slate-200 space-y-1">
        <p className="text-xs font-medium text-[#9A7426]">
          {tx(
            language,
            'Global Opportunity Twin · Structured Multilingual Profiles & Privacy Controls',
            'همزاد دیجیتال فرصت جهانی · پروفایل‌های ساخت‌یافته چندزبانه و کنترل‌های حریم خصوصی'
          )}
        </p>
        <h1 className="text-2xl lg:text-3xl font-semibold text-[#0B1B34] tracking-tight">
          {t.nav.companies}
        </h1>
        <p className="text-sm text-slate-600 max-w-2xl">
          {tx(
            language,
            'Inspect structured company capabilities, export/import requirements, undisclosed capacity flags, data provenance, version history, and GDPR visibility controls.',
            'بررسی توانمندی‌های ساخت‌یافته شرکت‌ها، نیازهای صادراتی و وارداتی، نشانگرهای ظرفیت افشانشده، اصالت داده‌ها، تاریخچه نسخه‌ها و تنظیمات محرمانگی GDPR.'
          )}
        </p>
      </div>

      {/* Smart Semantic & Multimodal Search */}
      <SemanticSearchPanel
        language={language}
        liveFaCache={liveFaCache}
        onSearch={onSemanticSearch}
        onSelectCompany={(cid) => {
          setSelectedId(cid);
          setFeedback(null);
        }}
        onSelectOpportunity={onOpenOpportunity}
      />

      {/* Search & WTC Filter */}
      <div className="flex flex-wrap items-center gap-3 bg-white border border-slate-200 rounded-lg px-4 py-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-slate-400 absolute start-3 top-2.5" aria-hidden="true" />
          <input
            type="search"
            aria-label={tx(language, 'Search companies, industries, or capabilities', 'جستجوی شرکت، صنعت یا توانمندی')}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={tx(
              language,
              'Search companies, capabilities, target markets...',
              'جستجوی نام شرکت، صنعت، توانمندی‌ها یا بازارهای هدف...'
            )}
            className="w-full ps-9 pe-3 py-1.5 text-sm border border-slate-300 rounded-md text-[#0B1B34]"
          />
        </div>
        <select
          aria-label={tx(language, 'Filter by WTC Location', 'فیلتر بر اساس مرکز WTC')}
          value={wtcFilter}
          onChange={(e) => setWtcFilter(e.target.value)}
          className="text-xs border border-slate-300 rounded-md px-3 py-2 bg-white text-[#0B1B34]"
        >
          <option value="all">
            {isFa ? `همه مراکز مجاز WTC (${companies.length})` : `All Authorized WTCs (${companies.length})`}
          </option>
          {wtcCodes.map((code) => (
            <option key={code} value={code}>
              {code}
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Company List */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-lg divide-y divide-slate-100 max-h-[680px] overflow-y-auto">
          {filtered.length === 0 ? (
            <div className="p-6 text-xs text-slate-500 text-center">
              {tx(language, 'No authorized companies match your search filter.', 'هیچ شرکت مجازی با جستجوی شما مطابقت ندارد.')}
            </div>
          ) : (
            filtered.map((comp) => {
              const active = selected?.id === comp.id;
              return (
                <button
                  key={comp.id}
                  type="button"
                  onClick={() => {
                    setSelectedId(comp.id);
                    setFeedback(null);
                  }}
                  className={`w-full text-start p-4 transition-colors ${
                    active ? 'bg-slate-50' : 'hover:bg-slate-50/60'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs text-slate-500">
                    <span>
                      {comp.wtcCode} · {loc(comp.city)}، {loc(comp.country)}
                    </span>
                    <span className="font-mono-tabular">
                      {isFa ? `تکمیل ${comp.profileCompleteness}%` : `${comp.profileCompleteness}% complete`}
                    </span>
                  </div>
                  <div className="text-sm font-semibold text-[#0B1B34] mt-1">
                    {comp.tradeName}
                  </div>
                  <div className="text-xs text-slate-600 mt-0.5">
                    {loc(comp.industry)} · {loc(comp.verificationStatus)} ·{' '}
                    {tx(language, 'Visibility:', 'دسترسی:')} {loc(comp.dataVisibility)}
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* Global Opportunity Twin Deep Inspector */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-lg p-6 space-y-6">
          {!selected ? (
            <p className="text-sm text-slate-500">
              {tx(language, 'Select a company to inspect its Opportunity Twin.', 'یک شرکت را برای مشاهده همزاد دیجیتال فرصت انتخاب کنید.')}
            </p>
          ) : (
            <>
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-4 border-b border-slate-200">
                <div>
                  <div className="text-xs text-slate-500">
                    {selected.wtcCode} · {selected.registrationNumber} ·{' '}
                    {selected.isDemoData
                      ? tx(language, 'Demo Data', 'داده نمایشی')
                      : tx(language, 'Verified Real Record', 'رکورد واقعی تأییدشده')}
                  </div>
                  <h2 className="text-xl font-semibold text-[#0B1B34] mt-1">{selected.legalName}</h2>
                  <p className="text-xs text-slate-600 mt-0.5">
                    {loc(selected.industry)} — {loc(selected.subIndustry)} ·{' '}
                    {isFa
                      ? `${selected.employeeBand} پرسنل · تأسیس ${selected.foundedYear}`
                      : `${selected.employeeBand} employees · Founded ${selected.foundedYear}`}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onAnalyzeCompany(selected.id)}
                    className="px-3 py-1.5 text-xs font-medium bg-[#0B1B34] text-white rounded-md hover:bg-[#132A4F] whitespace-nowrap"
                  >
                    {tx(language, 'Match Partners', 'یافتن شرکای مکمل')}
                  </button>
                  <button
                    type="button"
                    onClick={() => onExportGdpr(selected.id, selected.tradeName)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-slate-300 text-[#0B1B34] rounded-md hover:bg-slate-50 whitespace-nowrap"
                  >
                    <Download className="w-3.5 h-3.5" aria-hidden="true" />
                    {t.actions.exportGdpr}
                  </button>
                </div>
              </div>

              <p className="text-sm text-slate-700 leading-relaxed">{localizedSummary}</p>

              {/* Visibility & Privacy Control */}
              <div className="flex flex-wrap items-center justify-between gap-3 py-3 border-y border-slate-100">
                <div>
                  <span className="text-xs font-semibold text-[#0B1B34] block">
                    {tx(language, 'Company Privacy & Sharing Level', 'سطح محرمانگی و اشتراک‌گذاری پروفایل')}
                  </span>
                  <span className="text-xs text-slate-500">
                    {tx(
                      language,
                      'Controls whether this profile is private, WTC-only, or visible to the authorized community',
                      'تعیین می‌کند این پروفایل خصوصی، محدود به پرسنل WTC یا قابل مشاهده برای جامعه اعضای مجاز باشد'
                    )}
                  </span>
                </div>
                <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-md">
                  {(['private', 'wtc_only', 'community'] as DataVisibility[]).map((vis) => (
                    <button
                      key={vis}
                      type="button"
                      disabled={savingVis}
                      onClick={() => handleVisChange(vis)}
                      className={`px-2.5 py-1 text-xs font-medium rounded transition-colors ${
                        selected.dataVisibility === vis
                          ? 'bg-white text-[#0B1B34] shadow-sm'
                          : 'text-slate-600 hover:text-[#0B1B34]'
                      }`}
                    >
                      {vis === 'wtc_only'
                        ? tx(language, 'WTC Personnel', 'فقط پرسنل WTC')
                        : vis === 'private'
                          ? tx(language, 'Private', 'خصوصی')
                          : tx(language, 'Community', 'جامعه اعضا')}
                    </button>
                  ))}
                </div>
              </div>

              {feedback && (
                <p className="text-xs text-[#9A7426] font-medium">{feedback}</p>
              )}

              {selected.profile && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
                  <div className="space-y-3">
                    <div>
                      <h3 className="font-semibold text-[#0B1B34] mb-1">
                        {tx(language, 'Core Capabilities', 'توانمندی‌های کلیدی')}
                      </h3>
                      <ul className="list-disc ps-4 space-y-1 text-slate-700">
                        {selected.profile.coreCapabilities.map((cap) => (
                          <li key={cap}>{loc(cap)}</li>
                        ))}
                      </ul>
                    </div>

                    <div>
                      <h3 className="font-semibold text-[#0B1B34] mb-1">
                        {tx(language, 'Products & Certifications', 'محصولات و گواهی‌نامه‌ها')}
                      </h3>
                      <div className="space-y-2">
                        {selected.profile.productsServices.map((prod) => (
                          <div key={prod.name} className="border border-slate-100 rounded p-2.5">
                            <div className="font-medium text-[#0B1B34]">{prod.name}</div>
                            <p className="text-slate-600 mt-0.5">{loc(prod.description)}</p>
                            <div className="text-[11px] text-slate-500 mt-1">
                              {tx(language, 'Certifications:', 'گواهی‌نامه‌ها:')}{' '}
                              {prod.certifications.length > 0
                                ? prod.certifications.join('، ')
                                : tx(language, 'Undisclosed', 'افشا نشده')}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div>
                      <h3 className="font-semibold text-[#0B1B34] mb-1">
                        {tx(language, 'Production / Service Capacity', 'ظرفیت تولید یا ارائه خدمات')}
                      </h3>
                      <p className={selected.profile.productionCapacity ? 'text-slate-700' : 'text-amber-800'}>
                        {selected.profile.productionCapacity
                          ? loc(selected.profile.productionCapacity)
                          : tx(language, 'Unknown / Not disclosed by company', 'نامشخص / توسط شرکت افشا نشده است')}
                      </p>
                    </div>
                  </div>

                  <div className="space-y-3">
                    <div>
                      <h3 className="font-semibold text-[#0B1B34] mb-1">
                        {tx(language, 'Required Capabilities', 'توانمندی‌های مورد نیاز از شریک')}
                      </h3>
                      <ul className="list-disc ps-4 space-y-1 text-slate-700">
                        {selected.profile.requiredCapabilities.length > 0 ? (
                          selected.profile.requiredCapabilities.map((cap) => (
                            <li key={cap}>{loc(cap)}</li>
                          ))
                        ) : (
                          <li className="text-slate-400">{tx(language, 'None stated', 'موردی ثبت نشده')}</li>
                        )}
                      </ul>
                    </div>

                    <div>
                      <h3 className="font-semibold text-[#0B1B34] mb-1">
                        {tx(language, 'Target Markets & Presence', 'بازارهای هدف و حضور جغرافیایی')}
                      </h3>
                      <p className="text-slate-700">
                        {tx(language, 'Active Presence:', 'حضور فعال:')}{' '}
                        {selected.profile.geographicPresence.map((g) => loc(g)).join('، ')}
                      </p>
                      <p className="text-slate-700 mt-1">
                        {tx(language, 'Target Expansion:', 'بازارهای هدف توسعه:')}{' '}
                        {selected.profile.targetMarkets.map((m) => loc(m)).join('، ')}
                      </p>
                    </div>

                    <div>
                      <h3 className="font-semibold text-[#0B1B34] mb-1">
                        {tx(language, 'Business Constraints', 'محدودیت‌ها و الزامات تجاری')}
                      </h3>
                      <ul className="list-disc ps-4 space-y-1 text-slate-600">
                        {selected.profile.businessConstraints.map((c) => (
                          <li key={c}>{loc(c)}</li>
                        ))}
                      </ul>
                    </div>

                    <div>
                      <h3 className="font-semibold text-[#0B1B34] mb-1">
                        {isFa
                          ? `اصالت منبع و تاریخچه نسخه‌ها (نسخه ${selected.profile.versionNumber})`
                          : `Provenance & Version History (v${selected.profile.versionNumber})`}
                      </h3>
                      <ul className="space-y-1 text-[11px] text-slate-500">
                        {selected.profile.dataSources.map((s, idx) => (
                          <li key={idx}>
                            {tx(language, 'Source:', 'منبع:')} {loc(s.sourceName)} (
                            {s.verified
                              ? tx(language, 'Verified', 'تأییدشده')
                              : tx(language, 'Unverified', 'تأییدنشده')}
                            )
                          </li>
                        ))}
                        {selected.profile.versionHistory.slice(-2).map((vh) => (
                          <li key={vh.version}>
                            v{vh.version} · {vh.updatedBy} — {loc(vh.changeNote)}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
