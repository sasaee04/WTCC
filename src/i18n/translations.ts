import { Language, OpportunityClassification, OpportunityStage } from '../types/nexus';

export type NavSection =
  | 'executive'
  | 'radar'
  | 'network'
  | 'companies'
  | 'assistant'
  | 'workspace'
  | 'strategic'
  | 'events'
  | 'admin';

export const TRANSLATIONS: Record<
  Language,
  {
    tagline: string;
    demoBanner: string;
    nav: Record<NavSection, string>;
    actions: {
      signIn: string;
      signOut: string;
      runScenario: string;
      analyzeComplementarity: string;
      proposeIntro: string;
      approveIntro: string;
      approveAndSend: string;
      scheduleMeeting: string;
      recordOutcome: string;
      exportGdpr: string;
      importCompany: string;
      findPath: string;
      askAssistant: string;
      refresh: string;
    };
    kpis: {
      registeredCompanies: string;
      activeCompanies: string;
      verifiedProfiles: string;
      identifiedOpportunities: string;
      awaitingValidation: string;
      approvedIntros: string;
      meetingsFacilitated: string;
      inNegotiation: string;
      confirmedOutcomes: string;
      recordedValue: string;
    };
    classifications: Record<OpportunityClassification, string>;
    stages: Record<OpportunityStage, string>;
  }
> = {
  en: {
    tagline: 'From Global Connections to Measurable Business Opportunities.',
    demoBanner: 'Demonstration Environment — Fictional Demo Data Strictly Separated from Verified Records',
    nav: {
      executive: 'Executive Overview',
      radar: 'Opportunity Radar',
      network: 'Global Network',
      companies: 'Company Intelligence',
      assistant: 'Trade Intelligence Assistant',
      workspace: 'Opportunity Workspace',
      strategic: 'Strategic Intelligence',
      events: 'Events and Connections',
      admin: 'Administration',
    },
    actions: {
      signIn: 'Sign in with Google',
      signOut: 'Sign out',
      runScenario: 'Run Barcelona → Germany Scenario',
      analyzeComplementarity: 'Run Complementarity Analysis',
      proposeIntro: 'Generate Proposed Introduction',
      approveIntro: 'Approve Introduction (Human Gate)',
      approveAndSend: 'Approve & Initiate Outreach',
      scheduleMeeting: 'Schedule Meeting',
      recordOutcome: 'Record Commercial Outcome',
      exportGdpr: 'Export GDPR JSON',
      importCompany: 'Import Authorized Company',
      findPath: 'Trace Explainable Path',
      askAssistant: 'Ask Assistant',
      refresh: 'Refresh Data',
    },
    kpis: {
      registeredCompanies: 'Registered Companies',
      activeCompanies: 'Active Participating',
      verifiedProfiles: 'Verified Profiles',
      identifiedOpportunities: 'Identified Opportunities',
      awaitingValidation: 'Awaiting Validation',
      approvedIntros: 'Approved Introductions',
      meetingsFacilitated: 'Meetings Facilitated',
      inNegotiation: 'In Negotiation',
      confirmedOutcomes: 'Confirmed Outcomes',
      recordedValue: 'Recorded Won Value',
    },
    classifications: {
      confirmed_requirement: 'Confirmed Requirement',
      evidence_supported: 'Evidence-Supported Opportunity',
      ai_hypothesis: 'AI Hypothesis (Validation Required)',
    },
    stages: {
      identified: 'Identified',
      under_review: 'Under Review',
      validated: 'Validated',
      approved_for_introduction: 'Approved for Introduction',
      introduction_initiated: 'Introduction Initiated',
      meeting_scheduled: 'Meeting Scheduled',
      negotiation: 'Negotiation',
      commercial_outcome: 'Commercial Outcome',
      closed_won: 'Closed — Won',
      closed_lost: 'Closed — Lost',
      on_hold: 'On Hold',
    },
  },
  es: {
    tagline: 'De Conexiones Globales a Oportunidades de Negocio Medibles.',
    demoBanner: 'Entorno de Demostración — Datos Ficticios Separados de Registros Verificados',
    nav: {
      executive: 'Resumen Ejecutivo',
      radar: 'Radar de Oportunidades',
      network: 'Red Global',
      companies: 'Inteligencia Empresarial',
      assistant: 'Asistente de Comercio',
      workspace: 'Espacio de Oportunidades',
      strategic: 'Inteligencia Estratégica',
      events: 'Eventos y Conexiones',
      admin: 'Administración',
    },
    actions: {
      signIn: 'Acceder con Google',
      signOut: 'Cerrar sesión',
      runScenario: 'Ejecutar Escenario Barcelona → Alemania',
      analyzeComplementarity: 'Analizar Complementariedad',
      proposeIntro: 'Generar Propuesta de Introducción',
      approveIntro: 'Aprobar Introducción (Control Humano)',
      approveAndSend: 'Aprobar e Iniciar Contacto',
      scheduleMeeting: 'Programar Reunión',
      recordOutcome: 'Registrar Resultado Comercial',
      exportGdpr: 'Exportar JSON RGPD',
      importCompany: 'Importar Empresa Autorizada',
      findPath: 'Trazar Ruta Explicable',
      askAssistant: 'Consultar Asistente',
      refresh: 'Actualizar',
    },
    kpis: {
      registeredCompanies: 'Empresas Registradas',
      activeCompanies: 'Empresas Activas',
      verifiedProfiles: 'Perfiles Verificados',
      identifiedOpportunities: 'Oportunidades Identificadas',
      awaitingValidation: 'Pendientes de Validación',
      approvedIntros: 'Introducciones Aprobadas',
      meetingsFacilitated: 'Reuniones Facilitadas',
      inNegotiation: 'En Negociación',
      confirmedOutcomes: 'Resultados Confirmados',
      recordedValue: 'Valor Comercial Registrado',
    },
    classifications: {
      confirmed_requirement: 'Requisito Confirmado',
      evidence_supported: 'Oportunidad con Evidencia',
      ai_hypothesis: 'Hipótesis IA (Requiere Validación)',
    },
    stages: {
      identified: 'Identificada',
      under_review: 'En Revisión',
      validated: 'Validada',
      approved_for_introduction: 'Aprobada para Introducción',
      introduction_initiated: 'Introducción Iniciada',
      meeting_scheduled: 'Reunión Programada',
      negotiation: 'Negociación',
      commercial_outcome: 'Resultado Comercial',
      closed_won: 'Cerrada — Ganada',
      closed_lost: 'Cerrada — Perdida',
      on_hold: 'En Pausa',
    },
  },
  ca: {
    tagline: 'De Connexions Globals a Oportunitats de Negoci Mesurables.',
    demoBanner: 'Entorn de Demostració — Dades Fictícies Separades de Registres Verificats',
    nav: {
      executive: 'Resum Executiu',
      radar: 'Radar d’Oportunitats',
      network: 'Xarxa Global',
      companies: 'Intel·ligència Empresarial',
      assistant: 'Assistent de Comerç',
      workspace: 'Espai d’Oportunitats',
      strategic: 'Intel·ligència Estratègica',
      events: 'Esdeveniments i Connexions',
      admin: 'Administració',
    },
    actions: {
      signIn: 'Accedir amb Google',
      signOut: 'Tancar sessió',
      runScenario: 'Executar Escenari Barcelona → Alemanya',
      analyzeComplementarity: 'Analitzar Complementarietat',
      proposeIntro: 'Generar Proposta d’Introducció',
      approveIntro: 'Aprovar Introducció (Control Humà)',
      approveAndSend: 'Aprovar i Iniciar Contacte',
      scheduleMeeting: 'Programar Reunió',
      recordOutcome: 'Registrar Resultat Comercial',
      exportGdpr: 'Exportar JSON RGPD',
      importCompany: 'Importar Empresa Autoritzada',
      findPath: 'Traçar Ruta Explicable',
      askAssistant: 'Consultar Assistent',
      refresh: 'Actualitzar',
    },
    kpis: {
      registeredCompanies: 'Empreses Registrades',
      activeCompanies: 'Empreses Actives',
      verifiedProfiles: 'Perfils Verificats',
      identifiedOpportunities: 'Oportunitats Identificades',
      awaitingValidation: 'Pendents de Validació',
      approvedIntros: 'Introduccions Aprovades',
      meetingsFacilitated: 'Reunions Facilitades',
      inNegotiation: 'En Negociació',
      confirmedOutcomes: 'Resultats Confirmats',
      recordedValue: 'Valor Comercial Registrat',
    },
    classifications: {
      confirmed_requirement: 'Requisit Confirmat',
      evidence_supported: 'Oportunitat amb Evidència',
      ai_hypothesis: 'Hipòtesi IA (Cal Validació)',
    },
    stages: {
      identified: 'Identificada',
      under_review: 'En Revisió',
      validated: 'Validada',
      approved_for_introduction: 'Aprovada per a Introducció',
      introduction_initiated: 'Introducció Iniciada',
      meeting_scheduled: 'Reunió Programada',
      negotiation: 'Negociació',
      commercial_outcome: 'Resultat Comercial',
      closed_won: 'Tancada — Guanyada',
      closed_lost: 'Tancada — Perduda',
      on_hold: 'En Pausa',
    },
  },
  fa: {
    tagline: 'از ارتباطات جهانی تا فرصت‌های تجاری قابل اندازه‌گیری.',
    demoBanner: 'محیط نمایشی — داده‌های نمایشی به طور کامل از سوابق واقعی تأییدشده تفکیک شده‌اند',
    nav: {
      executive: 'نمای کلی مدیریتی',
      radar: 'رادار فرصت‌های جهانی',
      network: 'شبکه روابط جهانی',
      companies: 'هوشمندی شرکت‌ها',
      assistant: 'دستیار هوشمند تجارت',
      workspace: 'میز کار اجرا و پیگیری فرصت‌ها',
      strategic: 'هوشمندی راهبردی',
      events: 'رویدادها، اخبار و ارتباطات',
      admin: 'مدیریت و حاکمیت داده',
    },
    actions: {
      signIn: 'ورود با حساب گوگل',
      signOut: 'خروج',
      runScenario: 'اجرای سناریوی بارسلونا ← آلمان',
      analyzeComplementarity: 'اجرای تحلیل هم‌افزایی',
      proposeIntro: 'تولید پیش‌نویس معرفی‌نامه تجاری',
      approveIntro: 'تأیید معرفی‌نامه (دروازه نظارت انسانی)',
      approveAndSend: 'تأیید و آغاز ارتباط تجاری',
      scheduleMeeting: 'زمان‌بندی جلسه تجاری',
      recordOutcome: 'ثبت نتیجه تجاری',
      exportGdpr: 'خروجی JSON مطابق GDPR',
      importCompany: 'ثبت شرکت واقعی مجاز',
      findPath: 'ردیابی مسیر قابل توضیح',
      askAssistant: 'پرسش از دستیار هوشمند',
      refresh: 'به‌روزرسانی داده‌ها',
    },
    kpis: {
      registeredCompanies: 'شرکت‌های ثبت‌شده',
      activeCompanies: 'شرکت‌های فعال',
      verifiedProfiles: 'پروفایل‌های تأییدشده',
      identifiedOpportunities: 'فرصت‌های شناسایی‌شده',
      awaitingValidation: 'در انتظار اعتبارسنجی',
      approvedIntros: 'معرفی‌های تأییدشده',
      meetingsFacilitated: 'جلسات تسهیل‌شده',
      inNegotiation: 'در حال مذاکره',
      confirmedOutcomes: 'نتایج تجاری قطعی',
      recordedValue: 'ارزش قراردادهای ثبت‌شده',
    },
    classifications: {
      confirmed_requirement: 'نیاز تجاری تأییدشده',
      evidence_supported: 'فرصت مبتنی بر شواهد',
      ai_hypothesis: 'فرضیه هوش مصنوعی (نیازمند بررسی)',
    },
    stages: {
      identified: 'شناسایی‌شده',
      under_review: 'در دست بررسی',
      validated: 'اعتبارسنجی‌شده',
      approved_for_introduction: 'تأییدشده برای معرفی',
      introduction_initiated: 'ارتباط آغازشده',
      meeting_scheduled: 'جلسه برنامه‌ریزی‌شده',
      negotiation: 'در حال مذاکره',
      commercial_outcome: 'نتیجه تجاری',
      closed_won: 'موفق — عقد قرارداد',
      closed_lost: 'بسته‌شده — ناموفق',
      on_hold: 'معلق / در انتظار',
    },
  },
};

export function isRtlLanguage(language: Language): boolean {
  return language === 'fa';
}

