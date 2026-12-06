import React, { useState } from 'react';
import { Database, Shield, Upload } from 'lucide-react';
import {
  AiExecutionRecordDTO,
  AuditLogDTO,
  ConsentPolicyDTO,
  Language,
  UserRole,
  WtcLocationDTO,
} from '../types/nexus';
import { TRANSLATIONS } from '../i18n/translations';
import { localizeContent, tx } from '../i18n/persianData';

interface AdminGovernanceViewProps {
  locations: WtcLocationDTO[];
  consents: ConsentPolicyDTO[];
  auditLogs: AuditLogDTO[];
  aiRecords: AiExecutionRecordDTO[];
  activeWtcCode: string;
  activeRole: UserRole;
  onSwitchTenant: (wtcCode: string) => void;
  onSwitchRole: (role: UserRole) => void;
  onImportCompany: (payload: {
    legalName: string;
    tradeName: string;
    city: string;
    country: string;
    industry: string;
    website: string;
    coreCapabilities: string;
    requiredCapabilities: string;
    targetMarkets: string;
    summaryEn: string;
    wtcCode: string;
    isDemoData: boolean;
  }) => Promise<void>;
  onToggleConsent: (
    consentId: string,
    allowCrossWtcSharing: boolean,
    allowCommunityDirectory: boolean
  ) => Promise<void>;
  language: Language;
}

export const AdminGovernanceView: React.FC<AdminGovernanceViewProps> = ({
  locations,
  consents,
  auditLogs,
  aiRecords,
  activeWtcCode,
  activeRole,
  onSwitchTenant,
  onSwitchRole,
  onImportCompany,
  onToggleConsent,
  language,
}) => {
  const t = TRANSLATIONS[language];
  const loc = (text: string) => localizeContent(text, language);

  const [legalName, setLegalName] = useState('');
  const [city, setCity] = useState('Barcelona');
  const [country, setCountry] = useState('Spain');
  const [industry, setIndustry] = useState('Industrial IoT & Smart Energy');
  const [website, setWebsite] = useState('https://');
  const [coreCapabilities, setCoreCapabilities] = useState('');
  const [requiredCapabilities, setRequiredCapabilities] = useState('');
  const [targetMarkets, setTargetMarkets] = useState('Germany, Netherlands');
  const [summaryEn, setSummaryEn] = useState('');
  const [importing, setImporting] = useState(false);
  const [importMsg, setImportMsg] = useState<string | null>(null);
  const [importErr, setImportErr] = useState<string | null>(null);
  const [consentMsg, setConsentMsg] = useState<string | null>(null);

  const handleImportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setImporting(true);
    setImportMsg(null);
    setImportErr(null);
    try {
      await onImportCompany({
        legalName,
        tradeName: legalName,
        city,
        country,
        industry,
        website,
        coreCapabilities,
        requiredCapabilities,
        targetMarkets,
        summaryEn,
        wtcCode: activeWtcCode,
        isDemoData: false,
      });
      setImportMsg(
        language === 'fa'
          ? `شرکت «${legalName}» با موفقیت به‌عنوان رکورد واقعی و تأییدشده ثبت شد (کاملاً مجزا از داده‌های نمایشی).`
          : `Successfully imported "${legalName}" as a verified real company profile (strictly separated from Demonstration Data).`
      );
      setLegalName('');
      setCoreCapabilities('');
      setRequiredCapabilities('');
      setSummaryEn('');
      setWebsite('https://');
    } catch (err: unknown) {
      setImportErr(
        err instanceof Error
          ? err.message
          : tx(language, 'Failed to import company.', 'ثبت شرکت جدید با خطا مواجه شد.')
      );
    } finally {
      setImporting(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="pb-5 border-b border-slate-200 space-y-1">
        <p className="text-xs font-medium text-[#9A7426]">
          {tx(
            language,
            'Multi-WTC Tenant Isolation · RBAC · GDPR Consent · Auditability & AI Execution Logs',
            'تفکیک مراکز چندگانه WTC · کنترل دسترسی RBAC · رضایت GDPR · ممیزی و گزارش اجرای هوش مصنوعی'
          )}
        </p>
        <h1 className="text-2xl lg:text-3xl font-semibold text-[#0B1B34] tracking-tight">
          {t.nav.admin}
        </h1>
        <p className="text-sm text-slate-600 max-w-2xl">
          {tx(
            language,
            'Govern WTC tenant boundaries, import authorized real company data separately from demo records, manage GDPR cross-WTC consent policies, and inspect immutable audit logs.',
            'مرزهای سازمانی مراکز WTC را مدیریت کنید، اطلاعات واقعی و مجاز شرکت‌ها را مجزا از داده‌های نمایشی وارد نمایید، سیاست‌های رضایت GDPR را تنظیم کرده و گزارش‌های ممیزی را بررسی کنید.'
          )}
        </p>
      </div>

      {/* Multi-WTC Tenant & RBAC Context Switcher */}
      <section className="bg-white border border-slate-200 rounded-lg p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Shield className="w-4 h-4 text-[#9A7426]" aria-hidden="true" />
          <h2 className="text-base font-semibold text-[#0B1B34]">
            {tx(
              language,
              'Multi-WTC Tenant Isolation & Role-Based Access Control (RBAC)',
              'تفکیک مراکز چندگانه WTC و کنترل دسترسی مبتنی بر نقش (RBAC)'
            )}
          </h2>
        </div>
        <p className="text-xs text-slate-600">
          {tx(
            language,
            'Switch the active WTC tenant or demonstration persona role to verify real server-side tenant isolation (for example, switching to WTC Hamburg hides Barcelona private companies such as Sagrada Photonics, and switching to Company Member blocks executive approval mutations).',
            'مرکز فعال WTC یا نقش کاربری را تغییر دهید تا تفکیک واقعی داده‌ها در سمت سرور را مشاهده کنید (برای مثال، تغییر به WTC هامبورگ شرکت‌های خصوصی بارسلونا مانند Sagrada Photonics را پنهان می‌کند و نقش عضو شرکت مانع از ثبت تأییدهای مدیریتی می‌شود).'
          )}
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
          <div>
            <label htmlFor="admin-tenant-select" className="block text-xs font-medium text-slate-700 mb-1.5">
              {tx(language, 'Active WTC Location Tenant', 'مرکز WTC فعال')}
            </label>
            <select
              id="admin-tenant-select"
              value={activeWtcCode}
              onChange={(e) => onSwitchTenant(e.target.value)}
              className="w-full text-sm border border-slate-300 rounded-md px-3 py-2 bg-white text-[#0B1B34]"
            >
              {locations.map((locItem) => (
                <option key={locItem.id} value={locItem.code}>
                  {locItem.code} — {loc(locItem.name)} ({locItem.regulatoryFramework})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="admin-role-select" className="block text-xs font-medium text-slate-700 mb-1.5">
              {tx(language, 'Active Governance Role (Demo Persona)', 'نقش حاکمیتی فعال (پرسونای نمایشی)')}
            </label>
            <select
              id="admin-role-select"
              value={activeRole}
              onChange={(e) => onSwitchRole(e.target.value as UserRole)}
              className="w-full text-sm border border-slate-300 rounded-md px-3 py-2 bg-white text-[#0B1B34]"
            >
              <option value="wtc_director">
                {tx(
                  language,
                  'WTC Director (Full Approval & GDPR Governance)',
                  'مدیر مرکز WTC (تأیید کامل و حاکمیت GDPR)'
                )}
              </option>
              <option value="bd_manager">
                {tx(
                  language,
                  'Business Development Manager (Pipeline & Introductions)',
                  'مدیر توسعه کسب‌وکار (قیف فرصت‌ها و معرفی‌ها)'
                )}
              </option>
              <option value="analyst">
                {tx(
                  language,
                  'Trade Analyst (Discovery & Validation)',
                  'تحلیل‌گر تجاری (کشف و اعتبارسنجی)'
                )}
              </option>
              <option value="company_member">
                {tx(
                  language,
                  'Company Member (Read Community Only — Mutations Blocked)',
                  'عضو شرکت (فقط مشاهده جامعه — تغییرات مسدود)'
                )}
              </option>
              <option value="super_admin">
                {tx(
                  language,
                  'Super Admin (WTCA Network Governance)',
                  'مدیر ارشد سامانه (حاکمیت شبکه جهانی WTCA)'
                )}
              </option>
            </select>
          </div>
        </div>
      </section>

      {/* Authorized Real Company Data Import */}
      <section className="bg-white border border-slate-200 rounded-lg p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Upload className="w-4 h-4 text-[#9A7426]" aria-hidden="true" />
          <h2 className="text-base font-semibold text-[#0B1B34]">
            {tx(
              language,
              'Import Authorized Real Company Record (Non-Demo)',
              'ورود رکورد شرکت واقعی و مجاز (غیردمو)'
            )}
          </h2>
        </div>
        <p className="text-xs text-slate-600">
          {language === 'fa' ? (
            <>
              رکوردهای واردشده با برچسب رکورد واقعی (<code className="font-mono">is_demo_data = false</code>) ذخیره می‌شوند و در داشبورد اجرایی و رادار فرصت‌ها به‌طور کامل از داده‌های نمایشی تفکیک می‌گردند.
            </>
          ) : (
            <>
              Imported records are saved with <code className="font-mono">is_demo_data = false</code> and immediately separated from fictional demo data across the Executive Dashboard and Opportunity Radar.
            </>
          )}
        </p>

        {importErr && (
          <div role="alert" className="p-3 bg-red-50 border border-red-200 rounded text-xs text-red-700">
            {importErr}
          </div>
        )}
        {importMsg && (
          <div role="status" className="p-3 bg-emerald-50 border border-emerald-200 rounded text-xs text-emerald-800">
            {importMsg}
          </div>
        )}

        <form onSubmit={handleImportSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <label className="block">
            <span className="font-medium text-slate-700">
              {tx(language, 'Legal / Trade Name *', 'نام حقوقی / تجاری *')}
            </span>
            <input
              type="text"
              required
              value={legalName}
              onChange={(e) => setLegalName(e.target.value)}
              placeholder={tx(
                language,
                'e.g. Mediterranean Solar Grid S.L.',
                'مثال: Mediterranean Solar Grid S.L.'
              )}
              className="mt-1 w-full border border-slate-300 rounded px-3 py-2 text-[#0B1B34]"
            />
          </label>
          <label className="block">
            <span className="font-medium text-slate-700">
              {tx(language, 'Website (https://) *', 'وب‌سایت رسمی (https://) *')}
            </span>
            <input
              type="url"
              required
              value={website}
              onChange={(e) => setWebsite(e.target.value)}
              placeholder="https://company.example.es"
              className="mt-1 w-full border border-slate-300 rounded px-3 py-2 text-[#0B1B34]"
            />
          </label>
          <label className="block">
            <span className="font-medium text-slate-700">{tx(language, 'City *', 'شهر *')}</span>
            <input
              type="text"
              required
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="mt-1 w-full border border-slate-300 rounded px-3 py-2 text-[#0B1B34]"
            />
          </label>
          <label className="block">
            <span className="font-medium text-slate-700">{tx(language, 'Country *', 'کشور *')}</span>
            <input
              type="text"
              required
              value={country}
              onChange={(e) => setCountry(e.target.value)}
              className="mt-1 w-full border border-slate-300 rounded px-3 py-2 text-[#0B1B34]"
            />
          </label>
          <label className="block">
            <span className="font-medium text-slate-700">{tx(language, 'Industry *', 'صنعت *')}</span>
            <input
              type="text"
              required
              value={industry}
              onChange={(e) => setIndustry(e.target.value)}
              className="mt-1 w-full border border-slate-300 rounded px-3 py-2 text-[#0B1B34]"
            />
          </label>
          <label className="block">
            <span className="font-medium text-slate-700">
              {tx(
                language,
                'Target Export Markets (comma-separated)',
                'بازارهای هدف صادراتی (با ویرگول جدا کنید)'
              )}
            </span>
            <input
              type="text"
              value={targetMarkets}
              onChange={(e) => setTargetMarkets(e.target.value)}
              className="mt-1 w-full border border-slate-300 rounded px-3 py-2 text-[#0B1B34]"
            />
          </label>
          <label className="block">
            <span className="font-medium text-slate-700">
              {tx(
                language,
                'Core Capabilities (comma-separated) *',
                'توانمندی‌های کلیدی (با ویرگول جدا کنید) *'
              )}
            </span>
            <input
              type="text"
              required
              value={coreCapabilities}
              onChange={(e) => setCoreCapabilities(e.target.value)}
              placeholder={tx(
                language,
                'e.g. Industrial IoT Telemetry, Grid Analytics',
                'مثال: تله‌متری اینترنت اشیا صنعتی، تحلیل شبکه برق'
              )}
              className="mt-1 w-full border border-slate-300 rounded px-3 py-2 text-[#0B1B34]"
            />
          </label>
          <label className="block">
            <span className="font-medium text-slate-700">
              {tx(language, 'Required Partner Capabilities', 'توانمندی‌های مورد نیاز از شریک')}
            </span>
            <input
              type="text"
              value={requiredCapabilities}
              onChange={(e) => setRequiredCapabilities(e.target.value)}
              placeholder={tx(
                language,
                'e.g. DACH Industrial B2B Distribution',
                'مثال: توزیع صنعتی B2B در منطقه DACH'
              )}
              className="mt-1 w-full border border-slate-300 rounded px-3 py-2 text-[#0B1B34]"
            />
          </label>
          <label className="block md:col-span-2">
            <span className="font-medium text-slate-700">
              {tx(language, 'Executive Business Summary *', 'خلاصه اجرایی فعالیت شرکت *')}
            </span>
            <textarea
              rows={2}
              required
              value={summaryEn}
              onChange={(e) => setSummaryEn(e.target.value)}
              placeholder={tx(
                language,
                'Concise summary of products, certifications, and commercial expansion objectives...',
                'خلاصه‌ای دقیق از محصولات، گواهینامه‌ها و اهداف توسعه تجاری بین‌المللی...'
              )}
              className="mt-1 w-full border border-slate-300 rounded px-3 py-2 text-[#0B1B34]"
            />
          </label>
          <div className="md:col-span-2">
            <button
              type="submit"
              disabled={importing}
              className="px-4 py-2 text-xs font-medium bg-[#0B1B34] text-white rounded-md hover:bg-[#132A4F] disabled:opacity-50"
            >
              {importing
                ? tx(language, 'Importing...', 'در حال ثبت شرکت...')
                : t.actions.importCompany}
            </button>
          </div>
        </form>
      </section>

      {/* GDPR Consent Policies */}
      <section className="bg-white border border-slate-200 rounded-lg p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-[#0B1B34]">
              {tx(
                language,
                'GDPR Data Governance & Cross-WTC Consent Policies',
                'حاکمیت داده GDPR و سیاست‌های رضایت اشتراک بین مراکز WTC'
              )}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {tx(
                language,
                'Cross-WTC visibility requires explicit opt-in consent per company (lawful basis + retention window)',
                'نمایش اطلاعات در سایر مراکز WTC نیازمند رضایت صریح هر شرکت است (مبنای قانونی + دوره نگهداری داده)'
              )}
            </p>
          </div>
          {consentMsg && <span className="text-xs text-emerald-700 font-medium">{consentMsg}</span>}
        </div>
        <div className="overflow-x-auto max-h-72 overflow-y-auto">
          <table className="w-full text-start border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
                <th className="py-2 pe-4 text-start">{tx(language, 'Company', 'شرکت')}</th>
                <th className="py-2 pe-4 text-start">{tx(language, 'Lawful Basis', 'مبنای قانونی')}</th>
                <th className="py-2 pe-4 text-start">
                  {tx(language, 'Cross-WTC Sharing', 'اشتراک بین مراکز WTC')}
                </th>
                <th className="py-2 pe-4 text-start">
                  {tx(language, 'Authorized WTCs', 'مراکز مجاز WTC')}
                </th>
                <th className="py-2 text-end">{tx(language, 'Retention', 'دوره نگهداری')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {consents.map((c) => (
                <tr key={c.id}>
                  <td className="py-2 pe-4 font-medium text-[#0B1B34]">{c.companyName}</td>
                  <td className="py-2 pe-4 text-slate-600">{loc(c.lawfulBasis)}</td>
                  <td className="py-2 pe-4">
                    <button
                      type="button"
                      onClick={async () => {
                        setConsentMsg(null);
                        try {
                          await onToggleConsent(c.id, !c.allowCrossWtcSharing, c.allowCommunityDirectory);
                          setConsentMsg(
                            language === 'fa'
                              ? `رضایت اشتراک بین‌مرکزی برای ${c.companyName} به‌روزرسانی شد.`
                              : `Updated cross-WTC consent for ${c.companyName}.`
                          );
                        } catch (e: unknown) {
                          setConsentMsg(
                            e instanceof Error
                              ? e.message
                              : tx(
                                  language,
                                  'Consent update blocked by RBAC.',
                                  'تغییر رضایت به دلیل محدودیت نقش کاربری (RBAC) مسدود شد.'
                                )
                          );
                        }
                      }}
                      className={`text-xs font-medium underline ${
                        c.allowCrossWtcSharing ? 'text-emerald-700' : 'text-slate-500'
                      }`}
                    >
                      {c.allowCrossWtcSharing
                        ? tx(language, 'Opted-In (Revoke)', 'دارای رضایت (لغو)')
                        : tx(language, 'Restricted (Enable)', 'محدودشده (فعال‌سازی)')}
                    </button>
                  </td>
                  <td className="py-2 pe-4 text-slate-500 font-mono-tabular">
                    {c.allowedWtcCodes.length > 0
                      ? c.allowedWtcCodes.join(', ')
                      : tx(language, 'Home WTC Only', 'فقط مرکز اصلی')}
                  </td>
                  <td className="py-2 text-end font-mono-tabular text-slate-600">
                    {language === 'fa' ? `${c.retentionDays} روز` : `${c.retentionDays}d`}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Audit Logs & AI Execution Records */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-white border border-slate-200 rounded-lg p-6 space-y-3">
          <div className="flex items-center gap-2">
            <Database className="w-4 h-4 text-[#9A7426]" aria-hidden="true" />
            <h2 className="text-sm font-semibold text-[#0B1B34]">
              {language === 'fa'
                ? `گزارش ممیزی و رخدادها (${auditLogs.length})`
                : `Audit Logs (${auditLogs.length})`}
            </h2>
          </div>
          <div className="max-h-64 overflow-y-auto divide-y divide-slate-100 text-xs">
            {auditLogs.map((log) => (
              <div key={log.id} className="py-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono-tabular font-semibold text-[#0B1B34]">
                    {loc(log.action)}
                  </span>
                  <span className="font-mono-tabular text-slate-400">
                    {log.createdAt.slice(0, 16).replace('T', ' ')}
                  </span>
                </div>
                <div className="text-slate-600 mt-0.5">
                  {log.actorEmail} ({loc(log.actorRole)}) · {loc(log.resourceType)}
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="bg-white border border-slate-200 rounded-lg p-6 space-y-3">
          <h2 className="text-sm font-semibold text-[#0B1B34]">
            {language === 'fa'
              ? `سوابق اجرای هوش مصنوعی و حفاظ امنیتی (${aiRecords.length})`
              : `AI Execution & Guardrail Records (${aiRecords.length})`}
          </h2>
          <div className="max-h-64 overflow-y-auto divide-y divide-slate-100 text-xs">
            {aiRecords.length === 0 ? (
              <p className="text-slate-500 py-4">
                {tx(
                  language,
                  'Run a Complementarity Analysis or Assistant Query to inspect logged AI execution provenance.',
                  'برای مشاهده سوابق ثبت‌شده اجرای هوش مصنوعی، یک تحلیل مکمل بودن یا پرسش از دستیار اجرا کنید.'
                )}
              </p>
            ) : (
              aiRecords.map((rec) => (
                <div key={rec.id} className="py-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[#0B1B34]">{loc(rec.module)}</span>
                    <span className="font-mono-tabular text-slate-500">
                      {loc(rec.guardrailStatus)} · {rec.latencyMs}ms
                    </span>
                  </div>
                  <p className="text-slate-600 mt-0.5 truncate">{loc(rec.promptSummary)}</p>
                  <div className="text-[11px] text-slate-400">
                    {tx(language, 'Model:', 'مدل:')} {rec.modelUsed} ·{' '}
                    {language === 'fa'
                      ? `رکوردهای استنادشده: ${rec.citedRecordIds.length}`
                      : `Cited records: ${rec.citedRecordIds.length}`}
                  </div>
                </div>
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  );
};

