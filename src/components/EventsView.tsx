import React from 'react';
import { ArrowLeft, ArrowRight, CalendarDays, MapPin, Newspaper, Users } from 'lucide-react';
import { CompanyDTO, EventDTO, Language, OpportunityDTO } from '../types/nexus';
import { TRANSLATIONS } from '../i18n/translations';
import { localizeContent, TRADE_NEWS_SIGNALS, tx } from '../i18n/persianData';

interface EventsViewProps {
  events: EventDTO[];
  companies: CompanyDTO[];
  opportunities?: OpportunityDTO[];
  onOpenOpportunity?: (oppId: string) => void;
  language: Language;
  liveFaCache?: Record<string, string>;
}

export const EventsView: React.FC<EventsViewProps> = ({
  events,
  companies,
  opportunities = [],
  onOpenOpportunity,
  language,
  liveFaCache,
}) => {
  const t = TRANSLATIONS[language];
  const loc = (text: string) => localizeContent(text, language, liveFaCache);
  const compById = new Map(companies.map((c) => [c.id, c]));
  const oppByCode = new Map(opportunities.map((o) => [o.code, o]));
  const DirArrow = language === 'fa' ? ArrowLeft : ArrowRight;

  return (
    <div className="space-y-8">
      <div className="pb-5 border-b border-slate-200 space-y-1">
        <p className="text-xs font-medium text-[#9A7426]">
          {tx(
            language,
            'Trade Missions · Global Trade News Briefings · Curated B2B Matchmaking',
            'هیئت‌های تجاری · اخبار و بولتن‌های تجارت جهانی · تطبیق تخصصی B2B'
          )}
        </p>
        <h1 className="text-2xl lg:text-3xl font-semibold text-[#0B1B34] tracking-tight">
          {t.nav.events}
        </h1>
        <p className="text-sm text-slate-600 max-w-2xl">
          {tx(
            language,
            'Track trade missions, bilateral delegations, participating member companies, and authorized global trade & regulatory news briefings across WTC Barcelona and partner World Trade Centers.',
            'هیئت‌های تجاری، نشست‌های دوجانبه، شرکت‌های عضو حاضر و جدیدترین اخبار و بولتن‌های مقرراتی تجارت جهانی را در WTC بارسلونا و مراکز شریک پیگیری کنید.'
          )}
        </p>
      </div>

      {/* Trade Missions & Bilateral Delegations */}
      <section className="space-y-4">
        <h2 className="text-base font-semibold text-[#0B1B34]">
          {tx(language, 'WTC Trade Missions & Business Events', 'هیئت‌های تجاری و رویدادهای WTC')}
        </h2>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {events.map((ev) => (
            <article
              key={ev.id}
              className="bg-white border border-slate-200 rounded-lg p-6 space-y-4 flex flex-col justify-between"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span className="font-medium text-[#9A7426]">
                    {ev.wtcCode} · {language === 'fa' ? loc(ev.eventType) : ev.eventType.replace('_', ' ')}
                  </span>
                  <span className="font-mono-tabular uppercase text-[11px]">{loc(ev.status)}</span>
                </div>
                <h3 className="text-base font-semibold text-[#0B1B34]">{loc(ev.title)}</h3>
                <p className="text-xs text-slate-600 leading-relaxed">{loc(ev.description)}</p>
              </div>

              <div className="space-y-3 pt-4 border-t border-slate-100 text-xs">
                <div className="flex flex-wrap items-center gap-4 text-slate-600">
                  <span className="inline-flex items-center gap-1.5 font-mono-tabular">
                    <CalendarDays className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                    {ev.dateStart} {language === 'fa' ? 'تا' : '→'} {ev.dateEnd}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                    {loc(ev.locationCity)}
                  </span>
                  <span className="inline-flex items-center gap-1.5 font-mono-tabular">
                    <Users className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                    {language === 'fa'
                      ? `${ev.facilitatedIntroductions} معرفی تسهیل‌شده`
                      : `${ev.facilitatedIntroductions} facilitated intros`}
                  </span>
                </div>

                <div>
                  <span className="font-semibold text-[#0B1B34] block mb-1">
                    {language === 'fa'
                      ? `شرکت‌های عضو حاضر (${ev.participatingCompanyIds.length})`
                      : `Participating Companies (${ev.participatingCompanyIds.length})`}
                  </span>
                  <p className="text-slate-600">
                    {ev.participatingCompanyIds
                      .map(
                        (id) =>
                          compById.get(id)?.tradeName ??
                          tx(language, 'Authorized Member', 'عضو مجاز')
                      )
                      .join(' · ')}
                  </p>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Global Trade & Industry News Briefings (Fully Localized in EN/ES/CA/FA) */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-[#0B1B34] flex items-center gap-2">
              <Newspaper className="w-4 h-4 text-[#9A7426]" aria-hidden="true" />
              {tx(
                language,
                'Global Trade & Regulatory News Briefings',
                'اخبار و بولتن‌های تخصصی تجارت جهانی و مقررات'
              )}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {tx(
                language,
                'Authorized public trade & regulatory intelligence briefings translated across all supported languages and linked to WTC Nexus opportunities.',
                'بولتن‌های خبری و مقرراتی مجاز تجارت بین‌الملل با ترجمه کامل فارسی و متصل به فرصت‌های تجاری WTC Nexus.'
              )}
            </p>
          </div>
          <span className="text-xs font-mono-tabular text-slate-500">
            {language === 'fa'
              ? `${TRADE_NEWS_SIGNALS.length} خبر و بولتن فعال`
              : `${TRADE_NEWS_SIGNALS.length} active briefings`}
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {TRADE_NEWS_SIGNALS.map((news) => {
            const linkedOpp = news.relatedOpportunityCode
              ? oppByCode.get(news.relatedOpportunityCode)
              : undefined;
            return (
              <article
                key={news.id}
                className="bg-white border border-slate-200 rounded-lg p-5 space-y-3 flex flex-col justify-between"
              >
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
                    <span className="font-medium text-[#9A7426]">
                      {language === 'fa' ? news.categoryFa : news.category} ·{' '}
                      {language === 'fa' ? news.corridorFa : news.corridor}
                    </span>
                    <span className="font-mono-tabular">{news.publishedAt}</span>
                  </div>
                  <h3 className="text-sm font-semibold text-[#0B1B34] leading-snug">
                    {news.title[language]}
                  </h3>
                  <p className="text-xs text-slate-600 leading-relaxed">{news.summary[language]}</p>
                  <p className="text-xs text-[#0B1B34] bg-[#FAFBFD] border border-slate-100 rounded p-2.5 leading-relaxed">
                    <strong className="font-semibold">
                      {tx(language, 'Commercial Impact:', 'اثر تجاری:')}
                    </strong>{' '}
                    {news.impactNote[language]}
                  </p>
                </div>

                <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
                  <span>{language === 'fa' ? news.sourceNameFa : news.sourceName}</span>
                  {linkedOpp && onOpenOpportunity && (
                    <button
                      type="button"
                      onClick={() => onOpenOpportunity(linkedOpp.id)}
                      className="inline-flex items-center gap-1 font-medium text-[#0B1B34] hover:text-[#9A7426]"
                    >
                      {language === 'fa'
                        ? `مشاهده فرصت ${linkedOpp.code}`
                        : `Open ${linkedOpp.code}`}
                      <DirArrow className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
};

