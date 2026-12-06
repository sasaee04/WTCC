import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Compass, Newspaper, Play, Plus } from 'lucide-react';
import {
  BusinessRequirementDTO,
  CompanyDTO,
  ComplementarityMatch,
  Language,
  OpportunityClassification,
  OpportunityDTO,
} from '../types/nexus';
import { TRANSLATIONS } from '../i18n/translations';
import { localizeContent, TRADE_NEWS_SIGNALS, tx } from '../i18n/persianData';
import { SemanticSearchPanel, SemanticSearchPayload } from './SemanticSearchPanel';

interface OpportunityRadarViewProps {
  companies: CompanyDTO[];
  opportunities: OpportunityDTO[];
  requirements: BusinessRequirementDTO[];
  language: Language;
  liveFaCache?: Record<string, string>;
  autoRunScenarioTrigger?: number;
  onRunComplementarity: (leadCompanyId: string, targetMarket: string) => Promise<{
    matches: ComplementarityMatch[];
    methodologyNote: string;
  }>;
  onCreateOpportunityFromMatch: (match: ComplementarityMatch, lead: CompanyDTO) => Promise<void>;
  onOpenOpportunity: (oppId: string) => void;
  onSemanticSearch: (payload: {
    query: string;
    imageBase64?: string;
    imageMimeType?: string;
  }) => Promise<SemanticSearchPayload>;
  onSelectCompany?: (companyId: string) => void;
}

export const OpportunityRadarView: React.FC<OpportunityRadarViewProps> = ({
  companies,
  opportunities,
  requirements,
  language,
  liveFaCache,
  autoRunScenarioTrigger = 0,
  onRunComplementarity,
  onCreateOpportunityFromMatch,
  onOpenOpportunity,
  onSemanticSearch,
  onSelectCompany,
}) => {
  const t = TRANSLATIONS[language];
  const isFa = language === 'fa';
  const loc = (s: string | null | undefined) => localizeContent(s, language, liveFaCache);

  const defaultLead =
    companies.find((c) => c.tradeName.includes('Catalonia GridSense')) ?? companies[0];

  const [selectedLeadId, setSelectedLeadId] = useState<string>(defaultLead?.id ?? '');
  const [targetMarket, setTargetMarket] = useState<string>('Germany');
  const [classificationFilter, setClassificationFilter] = useState<OpportunityClassification | 'all'>('all');
  const [matches, setMatches] = useState<ComplementarityMatch[] | null>(null);
  const [methodologyNote, setMethodologyNote] = useState<string>('');
  const [analyzing, setAnalyzing] = useState(false);
  const [creatingId, setCreatingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const selectedLead = companies.find((c) => c.id === selectedLeadId) ?? defaultLead;

  const handleAnalyze = async (leadId = selectedLead?.id ?? '', market = targetMarket) => {
    if (!leadId) return;
    setAnalyzing(true);
    setError(null);
    try {
      const res = await onRunComplementarity(leadId, market);
      setMatches(res.matches);
      setMethodologyNote(res.methodologyNote);
    } catch (e: unknown) {
      setError(
        e instanceof Error
          ? e.message
          : tx(language, 'Complementarity analysis failed.', 'اجرای تحلیل هم‌افزایی با خطا مواجه شد.')
      );
    } finally {
      setAnalyzing(false);
    }
  };

  const handleRunBarcelonaGermanyScenario = async () => {
    const bcnLead = companies.find((c) => c.tradeName.includes('Catalonia GridSense'));
    if (!bcnLead) return;
    setSelectedLeadId(bcnLead.id);
    setTargetMarket('Germany');
    await handleAnalyze(bcnLead.id, 'Germany');
  };

  const lastTriggeredRef = useRef(0);
  useEffect(() => {
    if (autoRunScenarioTrigger > 0 && autoRunScenarioTrigger !== lastTriggeredRef.current && companies.length > 0) {
      lastTriggeredRef.current = autoRunScenarioTrigger;
      void handleRunBarcelonaGermanyScenario();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoRunScenarioTrigger, companies.length]);

  const handleCreateOpp = async (match: ComplementarityMatch) => {
    if (!selectedLead) return;
    setCreatingId(match.candidateCompanyId);
    setError(null);
    try {
      await onCreateOpportunityFromMatch(match, selectedLead);
    } catch (e: unknown) {
      setError(
        e instanceof Error
          ? e.message
          : tx(language, 'Failed to create opportunity.', 'ایجاد فرصت تجاری با خطا مواجه شد.')
      );
    } finally {
      setCreatingId(null);
    }
  };

  const filteredOpps =
    classificationFilter === 'all'
      ? opportunities
      : opportunities.filter((o) => o.classification === classificationFilter);

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-6 border-b border-slate-200">
        <div className="space-y-1.5">
          <p className="text-xs font-medium text-[#9A7426]">
            {tx(
              language,
              'Opportunity Discovery & Complementarity Intelligence Engine',
              'موتور کشف فرصت‌های بین‌المللی و تحلیل هوشمند هم‌افزایی'
            )}
          </p>
          <h1 className="text-2xl lg:text-3xl font-semibold text-[#0B1B34] tracking-tight">
            {t.nav.radar}
          </h1>
          <p className="text-sm text-slate-600 max-w-2xl">
            {tx(
              language,
              'Identify complementary partners across capabilities, unmet needs, and geographic markets while separating confirmed requirements from evidence-supported opportunities and AI hypotheses.',
              'شناسایی شرکای تجاری مکمل بر اساس توانمندی‌ها، نیازهای تجاری و بازارهای جغرافیایی، با تفکیک دقیق میان نیازهای تأییدشده، فرصت‌های مبتنی بر شواهد و فرضیه‌های هوش مصنوعی.'
            )}
          </p>
        </div>
        <button
          type="button"
          onClick={handleRunBarcelonaGermanyScenario}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium bg-[#0B1B34] text-white rounded-md hover:bg-[#132A4F] transition-colors whitespace-nowrap shrink-0"
        >
          <Play className="w-3.5 h-3.5 text-[#D8B465]" aria-hidden="true" />
          {t.actions.runScenario}
        </button>
      </div>

      {/* Smart Semantic & Multimodal Search (gemini-embedding-2) */}
      <SemanticSearchPanel
        language={language}
        liveFaCache={liveFaCache}
        onSearch={onSemanticSearch}
        onSelectOpportunity={onOpenOpportunity}
        onSelectCompany={onSelectCompany}
      />

      {/* Complementarity Matching Engine Panel */}
      <section className="bg-white border border-slate-200 rounded-lg p-6 space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-[#0B1B34]">
              {tx(language, 'Complementarity Intelligence Analyzer', 'تحلیلگر هوشمند هم‌افزایی تجاری')}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {tx(
                language,
                'Evaluates capability complementarity, reciprocal demand, market access, evidence quality, and constraints — never simple similarity.',
                'ارزیابی ۸ بُعدی هم‌افزایی توانمندی‌ها، تقاضای متقابل، دسترسی به بازار، کیفیت شواهد و محدودیت‌ها — فراتر از تطبیق ساده.'
              )}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
          <div className="md:col-span-5">
            <label htmlFor="lead-company-select" className="block text-xs font-medium text-slate-700 mb-1.5">
              {tx(language, 'Lead Community Company', 'شرکت عضو متقاضی')}
            </label>
            <select
              id="lead-company-select"
              value={selectedLead?.id ?? ''}
              onChange={(e) => setSelectedLeadId(e.target.value)}
              className="w-full text-sm border border-slate-300 rounded-md px-3 py-2 bg-white text-[#0B1B34]"
            >
              {companies.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.tradeName} ({c.wtcCode} · {loc(c.industry)})
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-4">
            <label htmlFor="target-market-input" className="block text-xs font-medium text-slate-700 mb-1.5">
              {tx(language, 'Target Geographic Market', 'بازار جغرافیایی هدف')}
            </label>
            <input
              id="target-market-input"
              type="text"
              value={targetMarket}
              onChange={(e) => setTargetMarket(e.target.value)}
              placeholder={tx(language, 'e.g. Germany, Netherlands, Singapore', 'مثلاً Germany، Netherlands، Singapore')}
              className="w-full text-sm border border-slate-300 rounded-md px-3 py-2 bg-white text-[#0B1B34]"
            />
          </div>

          <div className="md:col-span-3">
            <button
              type="button"
              onClick={() => handleAnalyze()}
              disabled={analyzing || !selectedLead}
              className="w-full h-[38px] inline-flex items-center justify-center gap-2 px-4 text-xs font-medium bg-[#0B1B34] text-white rounded-md hover:bg-[#132A4F] disabled:opacity-50 transition-colors whitespace-nowrap"
            >
              <Compass className="w-3.5 h-3.5 text-[#D8B465] shrink-0" aria-hidden="true" />
              {analyzing ? tx(language, 'Analyzing...', 'در حال تحلیل...') : t.actions.analyzeComplementarity}
            </button>
          </div>
        </div>

        {selectedLead?.profile && (
          <div className="pt-4 border-t border-slate-100 grid grid-cols-1 lg:grid-cols-3 gap-4 text-xs text-slate-600">
            <div>
              <span className="font-semibold text-[#0B1B34] block mb-1">
                {tx(language, 'Documented Offering', 'محصولات و خدمات مستند')}
              </span>
              {selectedLead.profile.productsServices.map((p) => p.name).join(' · ')}
            </div>
            <div>
              <span className="font-semibold text-[#0B1B34] block mb-1">
                {tx(language, 'Required Partner Capabilities', 'توانمندی‌های مورد نیاز از شریک')}
              </span>
              {selectedLead.profile.requiredCapabilities.map((cap) => loc(cap)).join(' · ') ||
                tx(language, 'Not specified', 'مشخص نشده')}
            </div>
            <div>
              <span className="font-semibold text-[#0B1B34] block mb-1">
                {tx(language, 'Commercial Objective', 'هدف تجاری')}
              </span>
              {selectedLead.profile.bdObjectives[0]
                ? loc(selectedLead.profile.bdObjectives[0])
                : tx(language, 'Not disclosed', 'افشا نشده')}
            </div>
          </div>
        )}

        {error && (
          <div role="alert" className="p-3 bg-red-50 border border-red-200 rounded-md text-xs text-red-700">
            {error}
          </div>
        )}

        {/* Ranked Complementarity Matches */}
        {matches && (
          <div className="pt-4 border-t border-slate-200 space-y-5" data-testid="complementarity-results">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-[#0B1B34]">
                {isFa
                  ? `شرکای تجاری مکمل رتبه‌بندی‌شده (${matches.length} شرکت ارزیابی شد)`
                  : `Ranked Complementary Partners (${matches.length} evaluated)`}
              </h3>
              <p className="text-xs text-slate-500 max-w-xl">{loc(methodologyNote)}</p>
            </div>

            {matches.length === 0 ? (
              <p className="text-xs text-slate-500 py-4">
                {tx(
                  language,
                  'No authorized companies met the complementarity threshold for this target market.',
                  'هیچ شرکت مجازی به حد نصاب هم‌افزایی برای این بازار هدف نرسید.'
                )}
              </p>
            ) : (
              <div className="divide-y divide-slate-200 border border-slate-200 rounded-lg">
                {matches.slice(0, 4).map((m) => {
                  const existingOpp = opportunities.find(
                    (o) =>
                      o.leadCompanyId === m.leadCompanyId &&
                      o.counterpartyCompanyId === m.candidateCompanyId
                  );
                  return (
                    <div key={m.candidateCompanyId} className="p-5 space-y-4">
                      <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                        <div className="space-y-1">
                          <div className="text-xs text-slate-500">
                            {m.candidateWtcCode} · {loc(m.candidateCity)}، {loc(m.candidateCountry)} ·{' '}
                            {loc(m.proposedCollaborationType)}
                          </div>
                          <h4 className="text-base font-semibold text-[#0B1B34]">
                            {m.candidateCompanyName}
                          </h4>
                          <p className="text-sm text-slate-700 max-w-3xl">{loc(m.explanation)}</p>
                        </div>

                        <div className="flex items-center gap-4 shrink-0">
                          <div className="text-end">
                            <div className="text-xl font-semibold text-[#0B1B34] font-mono-tabular" dir="ltr">
                              {m.compositeIndex}
                              <span className="text-xs font-normal text-slate-500">/100</span>
                            </div>
                            <div className="text-[11px] text-slate-500">
                              {tx(language, 'Fit Index (Non-probabilistic)', 'شاخص تناسب (غیراحتمالاتی)')}
                            </div>
                          </div>

                          {existingOpp ? (
                            <button
                              type="button"
                              onClick={() => onOpenOpportunity(existingOpp.id)}
                              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-[#0B1B34] text-white rounded-md hover:bg-[#132A4F] whitespace-nowrap"
                            >
                              {isFa ? `مشاهده ${existingOpp.code}` : `Open ${existingOpp.code}`}
                              {isFa ? (
                                <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                              ) : (
                                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                              )}
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleCreateOpp(m)}
                              disabled={creatingId === m.candidateCompanyId}
                              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-white border border-[#0B1B34] text-[#0B1B34] rounded-md hover:bg-slate-50 whitespace-nowrap"
                            >
                              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                              {creatingId === m.candidateCompanyId
                                ? tx(language, 'Creating...', 'در حال ایجاد...')
                                : tx(language, 'Create Workflow', 'ایجاد پرونده اجرا')}
                            </button>
                          )}
                        </div>
                      </div>

                      {/* 8-Dimension Scoring Matrix */}
                      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 pt-2">
                        {m.dimensions.map((d) => (
                          <div key={d.key} className="border border-slate-100 bg-slate-50/70 rounded p-2.5">
                            <div className="flex items-center justify-between text-xs">
                              <span className="text-slate-600 truncate pe-2">{loc(d.label)}</span>
                              <span className="font-mono-tabular font-semibold text-[#0B1B34]">{d.score}</span>
                            </div>
                            <p className="text-[11px] text-slate-500 mt-1 line-clamp-2">{loc(d.rationale)}</p>
                          </div>
                        ))}
                      </div>

                      {/* Evidence & Missing Info */}
                      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-2 text-xs">
                        <div>
                          <span className="font-semibold text-[#0B1B34] block mb-1">
                            {tx(language, 'Supporting Evidence', 'شواهد پشتیبان')}
                          </span>
                          <ul className="space-y-1 text-slate-600 list-disc ps-4">
                            {m.supportingEvidence.map((ev, idx) => (
                              <li key={idx}>
                                {loc(ev.claim)}{' '}
                                <span className="text-slate-400">[{loc(ev.sourceRef)}]</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                        <div>
                          <span className="font-semibold text-amber-800 block mb-1">
                            {tx(
                              language,
                              'Missing Information & Constraints (Verify Before Intro)',
                              'اطلاعات ناقص و محدودیت‌ها (نیازمند بررسی پیش از معرفی)'
                            )}
                          </span>
                          <ul className="space-y-1 text-slate-600 list-disc ps-4">
                            {m.missingInformation.map((gap, idx) => (
                              <li key={idx}>{loc(gap)}</li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </section>

      {/* Radar Feed Classified by Evidence Rigor */}
      <section className="bg-white border border-slate-200 rounded-lg p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-[#0B1B34]">
              {tx(language, 'Classified Opportunity Radar Feed', 'فهرست فرصت‌های طبقه‌بندی‌شده بر اساس سطح شواهد')}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {tx(
                language,
                'Strict separation between confirmed business requirements, evidence-supported opportunities, and AI hypotheses',
                'تفکیک دقیق میان نیازهای تجاری تأییدشده، فرصت‌های مبتنی بر شواهد و فرضیه‌های هوش مصنوعی'
              )}
            </p>
          </div>
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-md">
            {(
              [
                ['all', tx(language, 'All', 'همه')],
                ['confirmed_requirement', tx(language, 'Confirmed Req.', 'نیاز تأییدشده')],
                ['evidence_supported', tx(language, 'Evidence-Supported', 'مبتنی بر شواهد')],
                ['ai_hypothesis', tx(language, 'AI Hypothesis', 'فرضیه AI')],
              ] as const
            ).map(([val, label]) => (
              <button
                key={val}
                type="button"
                onClick={() => setClassificationFilter(val)}
                className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                  classificationFilter === val
                    ? 'bg-white text-[#0B1B34] shadow-sm'
                    : 'text-slate-600 hover:text-[#0B1B34]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="divide-y divide-slate-200">
          {filteredOpps.map((opp) => (
            <div
              key={opp.id}
              className="py-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
            >
              <div className="space-y-1">
                <div className="text-xs text-slate-500">
                  <span className="font-mono-tabular text-[#0B1B34] font-medium">{opp.code}</span>
                  {' · '}
                  <span className={opp.classification === 'ai_hypothesis' ? 'text-amber-700 font-medium' : 'text-[#9A7426] font-medium'}>
                    {t.classifications[opp.classification]}
                  </span>
                  {' · '}
                  <span>{loc(opp.geographicMarket)}</span>
                  {' · '}
                  <span>
                    {opp.isDemoData
                      ? tx(language, 'Demo Data', 'داده نمایشی')
                      : tx(language, 'Verified Record', 'رکورد واقعی')}
                  </span>
                </div>
                <h3 className="text-sm font-semibold text-[#0B1B34]">{loc(opp.title)}</h3>
                <p className="text-xs text-slate-600 max-w-3xl">{loc(opp.businessNeed)}</p>
                {opp.missingInformation.length > 0 && (
                  <p className="text-xs text-amber-800">
                    {tx(language, 'Missing info:', 'اطلاعات ناقص:')} {loc(opp.missingInformation[0])}
                  </p>
                )}
              </div>
              <div className="flex items-center gap-4 shrink-0">
                <div className="text-end text-xs">
                  <div className="font-medium text-[#0B1B34]">{t.stages[opp.stage]}</div>
                  <div className="text-slate-500 font-mono-tabular">
                    {isFa
                      ? `${opp.supportingEvidence.length} منبع · اطمینان ${opp.confidenceLevel}%`
                      : `${opp.supportingEvidence.length} sources · ${opp.confidenceLevel}% conf.`}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenOpportunity(opp.id)}
                  className="px-3 py-1.5 text-xs font-medium text-[#0B1B34] border border-slate-300 rounded-md hover:bg-slate-50 whitespace-nowrap"
                >
                  {tx(language, 'Inspect Workspace', 'ورود به میز کار')}
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Global Trade & Industry News Signals (Module B Authorized News Feed — Full 4-Language Support) */}
      <section className="bg-white border border-slate-200 rounded-lg p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold text-[#0B1B34] flex items-center gap-2">
              <Newspaper className="w-4 h-4 text-[#9A7426]" aria-hidden="true" />
              {tx(
                language,
                'Global Trade & Regulatory News Feed (Module B Signals)',
                'اخبار تجارت جهانی، مقررات و سیگنال‌های بازار (ماژول رادار)'
              )}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {tx(
                language,
                'Authorized trade news signals translated into the active interface language and linked to candidate opportunities',
                'اخبار و گزارش‌های معتبر تجارت بین‌الملل ترجمه‌شده به زبان فارسی و متصل به فرصت‌های تجاری متناظر'
              )}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {TRADE_NEWS_SIGNALS.map((item) => {
            const linkedOpp = item.relatedOpportunityCode
              ? opportunities.find((o) => o.code === item.relatedOpportunityCode)
              : undefined;
            return (
              <article
                key={item.id}
                className="border border-slate-200 rounded-lg p-4 space-y-2.5 bg-[#FAFBFD] flex flex-col justify-between"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[11px] text-slate-500">
                    <span className="font-medium text-[#9A7426]">
                      {isFa ? item.categoryFa : item.category} · {isFa ? item.corridorFa : item.corridor}
                    </span>
                    <span className="font-mono-tabular">{item.publishedAt}</span>
                  </div>
                  <h3 className="text-sm font-semibold text-[#0B1B34] leading-snug">
                    {item.title[language]}
                  </h3>
                  <p className="text-xs text-slate-600 leading-relaxed">{item.summary[language]}</p>
                  <p className="text-xs text-[#0B1B34] bg-white border border-slate-200/70 rounded px-2.5 py-2">
                    <strong className="font-semibold">
                      {tx(language, 'Commercial Implication:', 'پیامد تجاری:')}
                    </strong>{' '}
                    {item.impactNote[language]}
                  </p>
                </div>
                <div className="flex items-center justify-between pt-2 border-t border-slate-200/80 text-[11px] text-slate-500 gap-2">
                  <span className="truncate">{isFa ? item.sourceNameFa : item.sourceName}</span>
                  {linkedOpp && (
                    <button
                      type="button"
                      onClick={() => onOpenOpportunity(linkedOpp.id)}
                      className="text-[#0B1B34] font-medium hover:text-[#9A7426] hover:underline whitespace-nowrap shrink-0"
                    >
                      {isFa ? `مشاهده ${linkedOpp.code}` : `Open ${linkedOpp.code}`}
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Documented Member Business Requirements */}
      <section className="bg-white border border-slate-200 rounded-lg p-6 space-y-3">
        <h2 className="text-base font-semibold text-[#0B1B34]">
          {isFa
            ? `نیازهای تجاری تأییدشده شرکت‌های عضو (${requirements.length})`
            : `Confirmed Member Business Requirements (${requirements.length})`}
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-start border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
                <th className="py-2 pe-4 text-start">{tx(language, 'Company', 'شرکت')}</th>
                <th className="py-2 pe-4 text-start">{tx(language, 'Requirement', 'نیاز تجاری ثبت‌شده')}</th>
                <th className="py-2 pe-4 text-start">{tx(language, 'Target Market', 'بازار هدف')}</th>
                <th className="py-2 pe-4 text-start">{tx(language, 'Source Reference', 'مرجع منبع')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {requirements.map((req) => (
                <tr key={req.id}>
                  <td className="py-2.5 pe-4 font-medium text-[#0B1B34] whitespace-nowrap">{req.companyName}</td>
                  <td className="py-2.5 pe-4 text-slate-700">{loc(req.title)}</td>
                  <td className="py-2.5 pe-4 text-slate-700 whitespace-nowrap">{loc(req.targetMarket)}</td>
                  <td className="py-2.5 pe-4 text-slate-500">{loc(req.sourceRef)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
