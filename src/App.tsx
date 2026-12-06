import React, { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import {
  BarChart3,
  BookOpen,
  Building2,
  CalendarDays,
  Compass,
  Download,
  FolderKanban,
  Globe2,
  LayoutDashboard,
  LogIn,
  LogOut,
  Menu,
  MessageSquareText,
  Settings2,
  X,
} from 'lucide-react';
import { auth, googleAuthProvider } from './lib/firebase';
import { apiRequest } from './lib/api';
import { isRtlLanguage, NavSection, TRANSLATIONS } from './i18n/translations';
import { localizeContent, tx, useLivePersianTranslations } from './i18n/persianData';
import {
  AiExecutionRecordDTO,
  AuditLogDTO,
  BusinessRequirementDTO,
  CompanyDTO,
  ComplementarityMatch,
  ConsentPolicyDTO,
  DashboardMetricsDTO,
  DataVisibility,
  EventDTO,
  GraphPathResult,
  Language,
  OpportunityDTO,
  OpportunityStage,
  RelationshipVerificationStatus,
  UserRole,
  WtcLocationDTO,
} from './types/nexus';
import { KnowledgeGraphPayload } from './intelligence/graph';
import { ExecutiveDashboardView } from './components/ExecutiveDashboardView';
import { OpportunityRadarView } from './components/OpportunityRadarView';
import { GlobalNetworkView } from './components/GlobalNetworkView';
import { CompanyIntelligenceView } from './components/CompanyIntelligenceView';
import { AssistantView, DocumentAnalysisResult } from './components/AssistantView';
import { OpportunityWorkspaceView } from './components/OpportunityWorkspaceView';
import { GroundedResearchPayload, StrategicIntelligenceView } from './components/StrategicIntelligenceView';
import { EventsView } from './components/EventsView';
import { AdminGovernanceView } from './components/AdminGovernanceView';
import { SemanticSearchPayload } from './components/SemanticSearchPanel';

const NAV_ITEMS: Array<{ key: NavSection; icon: React.ComponentType<{ className?: string }> }> = [
  { key: 'executive', icon: LayoutDashboard },
  { key: 'radar', icon: Compass },
  { key: 'network', icon: Globe2 },
  { key: 'companies', icon: Building2 },
  { key: 'assistant', icon: MessageSquareText },
  { key: 'workspace', icon: FolderKanban },
  { key: 'strategic', icon: BarChart3 },
  { key: 'events', icon: CalendarDays },
  { key: 'admin', icon: Settings2 },
];

export default function App() {
  const [activeNav, setActiveNav] = useState<NavSection>('executive');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [language, setLanguage] = useState<Language>('en');

  // Firebase Auth state (token held strictly in memory, never localStorage)
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [idToken, setIdToken] = useState<string | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);

  // Tenant & Demo Governance Context
  const [wtcCode, setWtcCode] = useState<string>('WTC-BCN');
  const [demoRole, setDemoRole] = useState<UserRole>('wtc_director');

  // Data States
  const [loading, setLoading] = useState(true);
  const [locations, setLocations] = useState<WtcLocationDTO[]>([]);
  const [metrics, setMetrics] = useState<DashboardMetricsDTO | null>(null);
  const [industries, setIndustries] = useState<string[]>([]);
  const [markets, setMarkets] = useState<string[]>([]);
  const [recentOpps, setRecentOpps] = useState<OpportunityDTO[]>([]);
  const [industryFilter, setIndustryFilter] = useState('all');
  const [marketFilter, setMarketFilter] = useState('all');
  const [dataScope, setDataScope] = useState('all');

  const [companies, setCompanies] = useState<CompanyDTO[]>([]);
  const [opportunities, setOpportunities] = useState<OpportunityDTO[]>([]);
  const [requirements, setRequirements] = useState<BusinessRequirementDTO[]>([]);
  const [selectedOppId, setSelectedOppId] = useState<string | null>(null);
  const [autoScenarioTrigger, setAutoScenarioTrigger] = useState<number>(0);

  const [graph, setGraph] = useState<KnowledgeGraphPayload | null>(null);
  const [graphFilter, setGraphFilter] = useState<RelationshipVerificationStatus | 'all'>('all');

  const [events, setEvents] = useState<EventDTO[]>([]);
  const [consents, setConsents] = useState<ConsentPolicyDTO[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogDTO[]>([]);
  const [aiRecords, setAiRecords] = useState<AiExecutionRecordDTO[]>([]);

  const t = TRANSLATIONS[language];
  const isRtl = isRtlLanguage(language);

  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dir = isRtl ? 'rtl' : 'ltr';
  }, [language, isRtl]);

  useEffect(() => {
    if (!auth) return;
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (user) {
        try {
          const token = await user.getIdToken();
          setIdToken(token);
        } catch {
          setIdToken(null);
        }
      } else {
        setIdToken(null);
      }
    });
    return () => unsub();
  }, []);

  const apiCtx = { token: idToken, wtcCode, role: demoRole };

  // Auto-translate any dynamic/newly imported English records via Gemini when Persian is active
  const dynamicTextsToTranslate = [
    ...companies.flatMap((c) => [
      c.profile?.summaryEn,
      c.profile?.productionCapacity,
      ...(c.profile?.bdObjectives ?? []),
      ...(c.profile?.businessConstraints ?? []),
    ]),
    ...opportunities.flatMap((o) => [
      o.title,
      o.description,
      o.businessNeed,
      o.recommendedNextAction,
      ...o.missingInformation,
      ...o.potentialRisks,
      ...o.supportingEvidence.map((e) => e.claim),
      o.recordedOutcome?.summary,
      o.recordedOutcome?.lessonsLearned,
    ]),
    ...events.flatMap((ev) => [ev.title, ev.description]),
  ];
  const liveFaCache = useLivePersianTranslations(dynamicTextsToTranslate, language, apiCtx);

  const loadAllWorkspaceData = useCallback(
    async (overrideFilters?: { industry?: string; market?: string; dataScope?: string; graphVer?: RelationshipVerificationStatus | 'all' }) => {
      setLoading(true);
      const ind = overrideFilters?.industry ?? industryFilter;
      const mkt = overrideFilters?.market ?? marketFilter;
      const scope = overrideFilters?.dataScope ?? dataScope;
      const gVer = overrideFilters?.graphVer ?? graphFilter;

      try {
        const [meRes, dashRes, radarRes, graphRes, eventsRes, govRes] = await Promise.all([
          apiRequest<{ locations: WtcLocationDTO[] }>('/api/v1/me', apiCtx),
          apiRequest<{
            metrics: DashboardMetricsDTO;
            industries: string[];
            markets: string[];
            recentOpportunities: OpportunityDTO[];
          }>(
            `/api/v1/dashboard?industry=${encodeURIComponent(ind)}&market=${encodeURIComponent(mkt)}&dataScope=${encodeURIComponent(scope)}`,
            apiCtx
          ),
          apiRequest<{
            opportunities: OpportunityDTO[];
            requirements: BusinessRequirementDTO[];
            companies: CompanyDTO[];
          }>('/api/v1/radar', apiCtx),
          apiRequest<{ graph: KnowledgeGraphPayload }>(
            `/api/v1/graph?verification=${encodeURIComponent(gVer)}`,
            apiCtx
          ),
          apiRequest<{ events: EventDTO[] }>('/api/v1/events', apiCtx),
          apiRequest<{
            consents: ConsentPolicyDTO[];
            auditLogs: AuditLogDTO[];
            aiExecutionRecords: AiExecutionRecordDTO[];
          }>('/api/v1/governance', apiCtx),
        ]);

        setLocations(meRes.locations);
        setMetrics(dashRes.metrics);
        setIndustries(dashRes.industries);
        setMarkets(dashRes.markets);
        setRecentOpps(dashRes.recentOpportunities);
        setCompanies(radarRes.companies);
        setOpportunities(radarRes.opportunities);
        setRequirements(radarRes.requirements);
        setGraph(graphRes.graph);
        setEvents(eventsRes.events);
        setConsents(govRes.consents);
        setAuditLogs(govRes.auditLogs);
        setAiRecords(govRes.aiExecutionRecords);

        setSelectedOppId((prev) => {
          if (prev && radarRes.opportunities.some((o) => o.id === prev)) return prev;
          const flagship = radarRes.opportunities.find((o) => o.code === 'OPP-BCN-001');
          return flagship?.id ?? radarRes.opportunities[0]?.id ?? null;
        });
      } catch (err) {
        console.error('Failed to load WTC Nexus data:', err);
      } finally {
        setLoading(false);
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [idToken, wtcCode, demoRole, industryFilter, marketFilter, dataScope, graphFilter]
  );

  useEffect(() => {
    loadAllWorkspaceData();
  }, [loadAllWorkspaceData]);

  const handleGoogleSignIn = async () => {
    setAuthError(null);
    if (!auth || !googleAuthProvider) {
      setAuthError(
        language === 'fa'
          ? 'احراز هویت Google در این محیط پیکربندی نشده است؛ از نقش‌های فضای کاری استفاده کنید.'
          : 'Google Sign-In is not configured in this workspace environment; use workspace role controls.'
      );
      return;
    }
    try {
      const cred = await signInWithPopup(auth, googleAuthProvider);
      const token = await cred.user.getIdToken();
      setIdToken(token);
    } catch (e: unknown) {
      setAuthError(e instanceof Error ? e.message : 'Google sign-in canceled or unavailable.');
    }
  };

  const handleSignOut = async () => {
    if (auth) {
      await signOut(auth);
    }
    setIdToken(null);
  };

  const handleExportGdpr = async (companyId: string, tradeName: string) => {
    const data = await apiRequest<Record<string, unknown>>(
      `/api/v1/companies/${companyId}/export`,
      apiCtx
    );
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `wtc-nexus-gdpr-export-${tradeName.toLowerCase().replace(/\s+/g, '-')}.json`;
    a.click();
    URL.revokeObjectURL(url);
    await loadAllWorkspaceData();
  };

  const openOpportunityWorkspace = (oppId: string) => {
    setSelectedOppId(oppId);
    setActiveNav('workspace');
  };

  const handleSemanticSearch = async (payload: {
    query: string;
    imageBase64?: string;
    imageMimeType?: string;
  }): Promise<SemanticSearchPayload> => {
    const res = await apiRequest<SemanticSearchPayload>('/api/v1/search/semantic', apiCtx, {
      method: 'POST',
      body: JSON.stringify({ ...payload, language }),
    });
    return res;
  };

  const handleAnalyzeDocument = async (payload: {
    fileName: string;
    mimeType: string;
    base64Data: string;
    question?: string;
  }): Promise<DocumentAnalysisResult> => {
    const res = await apiRequest<DocumentAnalysisResult>('/api/v1/documents/analyze', apiCtx, {
      method: 'POST',
      body: JSON.stringify({ ...payload, language }),
    });
    await loadAllWorkspaceData();
    return res;
  };

  const handleGroundedResearch = async (topic: string): Promise<GroundedResearchPayload> => {
    const res = await apiRequest<GroundedResearchPayload>('/api/v1/research/grounded', apiCtx, {
      method: 'POST',
      body: JSON.stringify({ topic, language }),
    });
    await loadAllWorkspaceData();
    return res;
  };

  return (
    <div className="min-h-screen flex bg-[#F6F8FB] text-[#0B1B34]">
      {/* Mobile Sidebar Backdrop */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 bg-[#071226]/50 z-30 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Executive Deep Navy Sidebar */}
      <aside
        className={`fixed lg:sticky top-0 start-0 z-40 h-screen w-[252px] shrink-0 bg-[#0B1B34] text-white flex flex-col justify-between transition-transform duration-200 ${
          mobileMenuOpen
            ? 'translate-x-0'
            : isRtl
              ? 'translate-x-full lg:translate-x-0'
              : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="flex flex-col min-h-0">
          {/* Brand Emblem */}
          <div className="px-5 py-5 border-b border-white/10 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <svg
                width="30"
                height="30"
                viewBox="0 0 32 32"
                fill="none"
                aria-hidden="true"
                className="shrink-0"
              >
                <rect x="1.5" y="1.5" width="29" height="29" rx="5" stroke="#C69C43" strokeWidth="1.5" />
                <circle cx="16" cy="16" r="7.5" stroke="#FFFFFF" strokeWidth="1.3" />
                <path d="M8.5 16H23.5M16 8.5V23.5" stroke="#C69C43" strokeWidth="1.3" />
                <circle cx="16" cy="16" r="2.2" fill="#C69C43" />
              </svg>
              <div>
                <div className="font-display font-semibold text-sm tracking-wide text-white">
                  WTC NEXUS
                </div>
                <div className="text-[11px] text-slate-300/80">
                  {wtcCode} · {tx(language, 'Trade Intelligence', 'هوشمندی تجارت جهانی')}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              className="lg:hidden text-slate-300 hover:text-white p-1"
              aria-label={tx(language, 'Close navigation', 'بستن منو')}
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* 9-Module Navigation */}
          <nav className="p-3 space-y-0.5 overflow-y-auto" aria-label="Primary Navigation">
            {NAV_ITEMS.map(({ key, icon: Icon }) => {
              const active = activeNav === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => {
                    setActiveNav(key);
                    setMobileMenuOpen(false);
                  }}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-md text-xs font-medium transition-colors text-start ${
                    active
                      ? 'bg-white/12 text-white'
                      : 'text-slate-300 hover:bg-white/6 hover:text-white'
                  }`}
                >
                  <Icon
                    className={`w-4 h-4 shrink-0 ${active ? 'text-[#D8B465]' : 'text-slate-400'}`}
                    aria-hidden="true"
                  />
                  <span className="truncate">{t.nav[key]}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Footer Identity, User Manual & Governance Context */}
        <div className="p-4 border-t border-white/10 space-y-2.5 text-[11px]">
          <div className="flex items-center gap-1.5">
            <a
              href="/WTC-Nexus-User-Guide.html"
              target="_blank"
              rel="noopener noreferrer"
              data-testid="user-guide-open-link"
              className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-2.5 rounded bg-[#C69C43]/20 hover:bg-[#C69C43]/30 border border-[#C69C43]/50 text-[#F0CF7A] font-medium transition-colors"
            >
              <BookOpen className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span className="truncate">
                {tx(language, 'User Guide (HTML)', 'راهنمای کامل سامانه (HTML)')}
              </span>
            </a>
            <a
              href="/WTC-Nexus-User-Guide.html"
              download="WTC-Nexus-User-Guide-FA.html"
              title={tx(language, 'Download Standalone HTML Manual', 'دانلود فایل مستقل HTML راهنما')}
              aria-label={tx(language, 'Download Standalone HTML Manual', 'دانلود فایل مستقل HTML راهنما')}
              className="p-2 rounded bg-white/10 hover:bg-white/20 text-[#F0CF7A] transition-colors shrink-0"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
            </a>
          </div>
          <div className="text-slate-300 leading-snug">{t.tagline}</div>
          <div className="text-slate-400 font-mono-tabular">
            {tx(language, 'Tenant:', 'مرکز:')} {wtcCode} · {tx(language, 'Role:', 'نقش:')}{' '}
            {localizeContent(demoRole, language)}
          </div>
          {firebaseUser ? (
            <div className="flex items-center justify-between pt-1">
              <span className="text-slate-200 truncate pr-2">{firebaseUser.email}</span>
              <button
                type="button"
                onClick={handleSignOut}
                className="inline-flex items-center gap-1 text-[#D8B465] hover:underline shrink-0"
              >
                <LogOut className="w-3 h-3" aria-hidden="true" />
                {t.actions.signOut}
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={handleGoogleSignIn}
              className="w-full inline-flex items-center justify-center gap-2 py-2 px-3 rounded bg-white/10 hover:bg-white/15 text-white font-medium transition-colors"
            >
              <LogIn className="w-3.5 h-3.5 text-[#D8B465]" aria-hidden="true" />
              {t.actions.signIn}
            </button>
          )}
          {authError && <p className="text-amber-300 text-[10px]">{authError}</p>}
        </div>
      </aside>

      {/* Main Content Shell */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar Contract: Breadcrumb on Left, Language + Context on Right */}
        <header className="sticky top-0 z-20 bg-white border-b border-slate-200 px-4 lg:px-8 h-14 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-1.5 text-slate-600 hover:text-[#0B1B34]"
              aria-label="Open navigation menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="text-xs text-slate-500 truncate">
              <span>WTC Nexus</span>
              <span className="mx-1.5 text-slate-300">/</span>
              <span>{wtcCode}</span>
              <span className="mx-1.5 text-slate-300">/</span>
              <span className="font-semibold text-[#0B1B34]">{t.nav[activeNav]}</span>
            </div>
          </div>

          <div className="flex items-center gap-4 shrink-0">
            {/* Language Switcher EN / ES / CA / FA (4 Languages) */}
            <div
              className="flex items-center gap-0.5 bg-slate-100 p-0.5 rounded-md"
              role="group"
              aria-label="Interface language"
            >
              {(
                [
                  { code: 'en', label: 'EN' },
                  { code: 'es', label: 'ES' },
                  { code: 'ca', label: 'CA' },
                  { code: 'fa', label: 'فارسی' },
                ] as const
              ).map(({ code, label }) => (
                <button
                  key={code}
                  type="button"
                  aria-label={code === 'fa' ? 'fa فارسی' : code}
                  onClick={() => setLanguage(code)}
                  className={`px-2 py-1 text-[11px] font-semibold rounded transition-colors ${
                    language === code
                      ? 'bg-white text-[#0B1B34] shadow-sm'
                      : 'text-slate-500 hover:text-[#0B1B34]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setActiveNav('admin')}
              className="text-xs font-medium text-slate-600 hover:text-[#0B1B34] whitespace-nowrap hidden sm:inline"
            >
              {firebaseUser
                ? firebaseUser.displayName || firebaseUser.email
                : `${localizeContent(demoRole, language)} (${tx(language, 'Demo', 'نمایشی')})`}
            </button>
          </div>
        </header>

        {/* Honest Demo vs Real Data Transparency Ribbon */}
        <div className="bg-[#0B1B34]/5 border-b border-slate-200 px-4 lg:px-8 py-2 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-700">
          <span>
            <strong className="font-semibold text-[#0B1B34]">
              {tx(language, 'Governance Notice:', 'اعلان حاکمیتی:')}
            </strong>{' '}
            {t.demoBanner}
          </span>
          <span className="font-mono-tabular text-[11px] text-slate-600">
            {metrics
              ? language === 'fa'
                ? `منبع داده: ${metrics.counts.verifiedRealRecords} رکورد واقعی تأییدشده · ${metrics.counts.demoRecords} رکورد نمایشی`
                : `Data Provenance: ${metrics.counts.verifiedRealRecords} Verified · ${metrics.counts.demoRecords} Demo Records`
              : tx(language, 'Loading provenance...', 'در حال بارگذاری منبع داده...')}
          </span>
        </div>

        {/* Main Viewport */}
        <main className="flex-1 p-4 lg:p-8 max-w-[1440px] w-full mx-auto">
          {activeNav === 'executive' && (
            <ExecutiveDashboardView
              metrics={metrics}
              industries={industries}
              markets={markets}
              recentOpportunities={recentOpps}
              industryFilter={industryFilter}
              marketFilter={marketFilter}
              dataScope={dataScope}
              wtcCode={wtcCode}
              actorRole={demoRole}
              onFilterChange={(next) => {
                const nextInd = next.industry ?? industryFilter;
                const nextMkt = next.market ?? marketFilter;
                const nextScope = next.dataScope ?? dataScope;
                setIndustryFilter(nextInd);
                setMarketFilter(nextMkt);
                setDataScope(nextScope);
                loadAllWorkspaceData({ industry: nextInd, market: nextMkt, dataScope: nextScope });
              }}
              onRefresh={() => loadAllWorkspaceData()}
              onLaunchScenario={() => {
                setAutoScenarioTrigger((c) => c + 1);
                setActiveNav('radar');
              }}
              onOpenOpportunity={openOpportunityWorkspace}
              language={language}
              liveFaCache={liveFaCache}
              loading={loading}
            />
          )}

          {activeNav === 'radar' && (
            <OpportunityRadarView
              companies={companies}
              opportunities={opportunities}
              requirements={requirements}
              language={language}
              liveFaCache={liveFaCache}
              autoRunScenarioTrigger={autoScenarioTrigger}
              onRunComplementarity={async (leadCompanyId, targetMarket) => {
                const res = await apiRequest<{
                  matches: ComplementarityMatch[];
                  methodologyNote: string;
                }>('/api/v1/complementarity/analyze', apiCtx, {
                  method: 'POST',
                  body: JSON.stringify({ leadCompanyId, targetMarket }),
                });
                await loadAllWorkspaceData();
                return res;
              }}
              onCreateOpportunityFromMatch={async (match, lead) => {
                const res = await apiRequest<{ opportunity: OpportunityDTO }>(
                  '/api/v1/opportunities',
                  apiCtx,
                  {
                    method: 'POST',
                    body: JSON.stringify({
                      leadCompanyId: lead.id,
                      counterpartyCompanyId: match.candidateCompanyId,
                      title: `${lead.tradeName} × ${match.candidateCompanyName} — ${match.candidateCountry} ${match.proposedCollaborationType}`,
                      description: match.explanation,
                      businessNeed: match.explanation,
                      collaborationType: match.proposedCollaborationType,
                      geographicMarket: match.candidateCountry,
                      classification:
                        match.compositeIndex >= 80 ? 'evidence_supported' : 'ai_hypothesis',
                      confidenceLevel: match.compositeIndex,
                      supportingEvidence: match.supportingEvidence.map((ev, i) => ({
                        id: `ev-${Date.now()}-${i}`,
                        claim: ev.claim,
                        sourceRef: ev.sourceRef,
                        sourceType: 'company_submission',
                        verified: ev.verified,
                        capturedAt: new Date().toISOString(),
                      })),
                      missingInformation: match.missingInformation,
                      potentialRisks: match.regulatoryConstraints,
                    }),
                  }
                );
                await loadAllWorkspaceData();
                if (res.opportunity) {
                  openOpportunityWorkspace(res.opportunity.id);
                }
              }}
              onOpenOpportunity={openOpportunityWorkspace}
              onSemanticSearch={handleSemanticSearch}
              onSelectCompany={() => setActiveNav('companies')}
            />
          )}

          {activeNav === 'network' && (
            <GlobalNetworkView
              graph={graph}
              language={language}
              liveFaCache={liveFaCache}
              verificationFilter={graphFilter}
              onFilterChange={(next) => {
                setGraphFilter(next);
                loadAllWorkspaceData({ graphVer: next });
              }}
              onTracePath={async (startNodeId, endNodeId, verifiedOnly) => {
                const res = await apiRequest<{ path: GraphPathResult }>(
                  '/api/v1/graph/path',
                  apiCtx,
                  {
                    method: 'POST',
                    body: JSON.stringify({ startNodeId, endNodeId, verifiedOnly }),
                  }
                );
                return res.path;
              }}
            />
          )}

          {activeNav === 'companies' && (
            <CompanyIntelligenceView
              companies={companies}
              language={language}
              liveFaCache={liveFaCache}
              onUpdateVisibility={async (companyId, dataVisibility: DataVisibility) => {
                await apiRequest(`/api/v1/companies/${companyId}/visibility`, apiCtx, {
                  method: 'PATCH',
                  body: JSON.stringify({ dataVisibility }),
                });
                await loadAllWorkspaceData();
              }}
              onExportGdpr={handleExportGdpr}
              onAnalyzeCompany={() => setActiveNav('radar')}
              onSemanticSearch={handleSemanticSearch}
              onOpenOpportunity={openOpportunityWorkspace}
            />
          )}

          {activeNav === 'assistant' && (
            <AssistantView
              language={language}
              wtcCode={wtcCode}
              actorRole={demoRole}
              onQueryAssistant={async (question) => {
                const res = await apiRequest<{
                  answer: string;
                  citations: Array<{
                    recordId: string;
                    recordType: 'company' | 'opportunity' | 'relationship';
                    title: string;
                    sourceRef: string;
                  }>;
                  missingInformation: string[];
                  guardrailStatus: string;
                  modelUsed: string;
                  latencyMs: number;
                }>('/api/v1/assistant/query', apiCtx, {
                  method: 'POST',
                  body: JSON.stringify({ question, language }),
                });
                await loadAllWorkspaceData();
                return res;
              }}
              onAnalyzeDocument={handleAnalyzeDocument}
            />
          )}

          {activeNav === 'workspace' && (
            <OpportunityWorkspaceView
              opportunities={opportunities}
              selectedOpportunityId={selectedOppId}
              onSelectOpportunity={setSelectedOppId}
              language={language}
              liveFaCache={liveFaCache}
              onProposeIntroduction={async (oppId) => {
                await apiRequest(`/api/v1/opportunities/${oppId}/propose-introduction`, apiCtx, {
                  method: 'POST',
                });
                await loadAllWorkspaceData();
              }}
              onApproveIntroduction={async (oppId, initiateOutreach) => {
                await apiRequest(`/api/v1/opportunities/${oppId}/approve-introduction`, apiCtx, {
                  method: 'POST',
                  body: JSON.stringify({ initiateOutreach }),
                });
                await loadAllWorkspaceData();
              }}
              onTransitionStage={async (oppId, stage: OpportunityStage, note?: string) => {
                await apiRequest(`/api/v1/opportunities/${oppId}/stage`, apiCtx, {
                  method: 'PATCH',
                  body: JSON.stringify({ stage, note }),
                });
                await loadAllWorkspaceData();
              }}
              onScheduleMeeting={async (oppId, payload) => {
                await apiRequest(`/api/v1/opportunities/${oppId}/meetings`, apiCtx, {
                  method: 'POST',
                  body: JSON.stringify(payload),
                });
                await loadAllWorkspaceData();
              }}
              onRecordOutcome={async (oppId, payload) => {
                await apiRequest(`/api/v1/opportunities/${oppId}/outcome`, apiCtx, {
                  method: 'POST',
                  body: JSON.stringify(payload),
                });
                await loadAllWorkspaceData();
              }}
            />
          )}

          {activeNav === 'strategic' && (
            <StrategicIntelligenceView
              companies={companies}
              opportunities={opportunities}
              wtcCode={wtcCode}
              actorRole={demoRole}
              language={language}
              liveFaCache={liveFaCache}
              onRunGroundedResearch={handleGroundedResearch}
            />
          )}

          {activeNav === 'events' && (
            <EventsView
              events={events}
              companies={companies}
              opportunities={opportunities}
              onOpenOpportunity={openOpportunityWorkspace}
              language={language}
              liveFaCache={liveFaCache}
            />
          )}

          {activeNav === 'admin' && (
            <AdminGovernanceView
              locations={locations}
              consents={consents}
              auditLogs={auditLogs}
              aiRecords={aiRecords}
              activeWtcCode={wtcCode}
              activeRole={demoRole}
              onSwitchTenant={(next) => setWtcCode(next)}
              onSwitchRole={(next) => setDemoRole(next)}
              onImportCompany={async (payload) => {
                await apiRequest('/api/v1/companies/import', apiCtx, {
                  method: 'POST',
                  body: JSON.stringify(payload),
                });
                await loadAllWorkspaceData();
              }}
              onToggleConsent={async (consentId, allowCrossWtcSharing, allowCommunityDirectory) => {
                await apiRequest(`/api/v1/governance/consents/${consentId}`, apiCtx, {
                  method: 'PATCH',
                  body: JSON.stringify({ allowCrossWtcSharing, allowCommunityDirectory }),
                });
                await loadAllWorkspaceData();
              }}
              language={language}
            />
          )}
        </main>
      </div>
    </div>
  );
}
