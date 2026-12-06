import { jsPDF } from 'jspdf';
import * as XLSX from 'xlsx';
import {
  CompanyDTO,
  DashboardMetricsDTO,
  Language,
  OpportunityDTO,
  UserRole,
} from '../types/nexus';

export type ExportFormat = 'pdf' | 'xlsx' | 'csv';

export interface ExecutiveReportPayload {
  metrics: DashboardMetricsDTO;
  opportunities: OpportunityDTO[];
  filters: {
    industry: string;
    market: string;
    dataScope: string;
  };
  wtcCode: string;
  actorRole: UserRole;
  language: Language;
}

export interface StrategicReportPayload {
  companies: CompanyDTO[];
  opportunities: OpportunityDTO[];
  matrix: {
    industries: string[];
    markets: string[];
    cells: Map<string, number>;
  };
  unmetCapabilities: Array<{
    capability: string;
    demandCount: number;
    localSupplyCount: number;
  }>;
  wtcCode: string;
  actorRole: UserRole;
  language: Language;
}

const AUTHORIZED_EXPORT_ROLES: UserRole[] = [
  'super_admin',
  'wtc_director',
  'bd_manager',
  'analyst',
];

export function canUserExport(role: UserRole): boolean {
  return AUTHORIZED_EXPORT_ROLES.includes(role);
}

/**
 * Pure CSV serializer with proper RFC 4180 quoting and optional UTF-8 BOM
 * so Persian/UTF-8 spreadsheets open cleanly in Microsoft Excel.
 */
export function buildCsvString(
  headers: string[],
  rows: Array<Array<string | number | boolean | null | undefined>>,
  includeUtf8Bom = true
): string {
  const escapeCell = (val: string | number | boolean | null | undefined): string => {
    if (val === null || val === undefined) return '';
    const str = String(val);
    if (/[",\n\r]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const lines = [
    headers.map(escapeCell).join(','),
    ...rows.map((row) => row.map(escapeCell).join(',')),
  ];
  return `${includeUtf8Bom ? '\uFEFF' : ''}${lines.join('\r\n')}`;
}

function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function safeAscii(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return '';
  return String(value).replace(/[^\x20-\x7E]/g, ' ').replace(/\s+/g, ' ').trim();
}

export function exportExecutiveReport(
  format: ExportFormat,
  payload: ExecutiveReportPayload
): string {
  const timestamp = new Date().toISOString().slice(0, 10);
  const { metrics, opportunities, filters, wtcCode, actorRole } = payload;
  const baseName = `WTC-Nexus-Global-Trade-Report-${wtcCode}-${timestamp}`;

  if (format === 'csv') {
    const headers = [
      'Code',
      'Title',
      'Lead Company',
      'Counterparty',
      'Industry',
      'Geographic Market',
      'Classification',
      'Stage',
      'Confidence (%)',
      'Provenance',
    ];
    const rows = opportunities.map((o) => [
      o.code,
      o.title,
      o.leadCompanyName ?? '',
      o.counterpartyCompanyName ?? 'TBD',
      o.industry,
      o.geographicMarket,
      o.classification,
      o.stage,
      o.confidenceLevel,
      o.isDemoData ? 'Demo Data' : 'Verified Record',
    ]);
    const csv = buildCsvString(headers, rows, true);
    triggerBlobDownload(new Blob([csv], { type: 'text/csv;charset=utf-8;' }), `${baseName}.csv`);
    return `${baseName}.csv`;
  }

  if (format === 'xlsx') {
    const wb = XLSX.utils.book_new();

    const kpiRows = [
      ['WTC Nexus — Global Trade Intelligence Report'],
      ['Tenant / Hub', wtcCode],
      ['Generated At (UTC)', new Date().toISOString()],
      ['Authorized Role', actorRole],
      ['Active Filters', `Industry=${filters.industry} | Market=${filters.market} | Provenance=${filters.dataScope}`],
      ['Data Provenance', `${metrics.counts.verifiedRealRecords} Verified Records / ${metrics.counts.demoRecords} Demo Records`],
      [],
      ['Executive KPI', 'Value'],
      ['Total Registered Companies', metrics.counts.totalRegisteredCompanies],
      ['Active Participating Companies', metrics.counts.activeParticipatingCompanies],
      ['Verified Company Profiles', metrics.counts.verifiedCompanyProfiles],
      ['Identified Opportunities', metrics.counts.identifiedOpportunities],
      ['Awaiting Validation', metrics.counts.opportunitiesAwaitingValidation],
      ['Approved Introductions', metrics.counts.approvedIntroductions],
      ['Meetings Facilitated', metrics.counts.meetingsFacilitated],
      ['Opportunities In Negotiation', metrics.counts.opportunitiesInNegotiation],
      ['Confirmed Commercial Outcomes', metrics.counts.confirmedCommercialOutcomes],
      ['Recorded Won Value (EUR)', metrics.commercialSummary.recordedWonValueEur],
      ['Avg Profile Completeness (%)', metrics.communityEngagement.avgProfileCompleteness],
      ['Cross-WTC Consent Rate (%)', metrics.communityEngagement.crossWtcConsentRate],
    ];
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(kpiRows), 'Executive KPIs');

    const funnelRows = [
      ['Funnel Stage', 'Cumulative Count'],
      ...metrics.conversionFunnel.map((f) => [f.label, f.count]),
    ];
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(funnelRows), 'Opportunity Funnel');

    const marketRows = [
      ['Target Market', 'Active Opportunities'],
      ...metrics.opportunitiesByMarket.map((m) => [m.market, m.count]),
    ];
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(marketRows), 'Markets');

    const industryRows = [
      ['Industry Cluster', 'Total Opportunities', 'Confirmed Requirements'],
      ...metrics.opportunitiesByIndustry.map((i) => [i.industry, i.count, i.verifiedCount]),
    ];
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(industryRows), 'Industries');

    const oppRows = [
      [
        'Code',
        'Title',
        'Lead Company',
        'Counterparty',
        'Industry',
        'Market',
        'Classification',
        'Stage',
        'Confidence (%)',
        'Provenance',
      ],
      ...opportunities.map((o) => [
        o.code,
        o.title,
        o.leadCompanyName ?? '',
        o.counterpartyCompanyName ?? 'TBD',
        o.industry,
        o.geographicMarket,
        o.classification,
        o.stage,
        o.confidenceLevel,
        o.isDemoData ? 'Demo Data' : 'Verified Record',
      ]),
    ];
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(oppRows), 'Filtered Opportunities');

    XLSX.writeFile(wb, `${baseName}.xlsx`);
    return `${baseName}.xlsx`;
  }

  // PDF Executive Report via jsPDF
  const doc = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  let y = 48;

  // Navy executive banner
  doc.setFillColor(11, 27, 52);
  doc.rect(0, 0, pageWidth, 82, 'F');
  doc.setTextColor(216, 180, 101);
  doc.setFontSize(10);
  doc.text(`WTC NEXUS · GLOBAL TRADE REPORT · ${safeAscii(wtcCode)}`, 40, 30);
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(18);
  doc.text('Executive Trade Intelligence & Opportunity Funnel', 40, 56);

  y = 108;
  doc.setTextColor(71, 85, 105);
  doc.setFontSize(9);
  doc.text(
    `Generated: ${timestamp} | Role: ${safeAscii(actorRole)} | Filters: Industry=${safeAscii(filters.industry)}, Market=${safeAscii(filters.market)}, Scope=${safeAscii(filters.dataScope)}`,
    40,
    y
  );
  y += 14;
  doc.text(
    `Data Provenance: ${metrics.counts.verifiedRealRecords} Verified Records / ${metrics.counts.demoRecords} Demo Records`,
    40,
    y
  );

  // KPI Grid Summary
  y += 26;
  doc.setTextColor(11, 27, 52);
  doc.setFontSize(12);
  doc.text('1. Executive KPI Summary', 40, y);
  y += 16;

  const kpiPairs: Array<[string, string]> = [
    ['Registered Companies', `${metrics.counts.totalRegisteredCompanies} (${metrics.counts.verifiedCompanyProfiles} verified)`],
    ['Identified Opportunities', `${metrics.counts.identifiedOpportunities} (${metrics.counts.opportunitiesAwaitingValidation} awaiting validation)`],
    ['Approved Introductions', `${metrics.counts.approvedIntroductions} (${metrics.counts.meetingsFacilitated} meetings facilitated)`],
    ['In Negotiation / Outcomes', `${metrics.counts.opportunitiesInNegotiation} active / ${metrics.counts.confirmedCommercialOutcomes} confirmed`],
    ['Recorded Won Value (EUR)', `EUR ${(metrics.commercialSummary.recordedWonValueEur / 1_000_000).toFixed(2)}M`],
    ['Profile Completeness & Consent', `${metrics.communityEngagement.avgProfileCompleteness}% completeness · ${metrics.communityEngagement.crossWtcConsentRate}% cross-WTC consent`],
  ];

  doc.setFontSize(9.5);
  for (const [label, val] of kpiPairs) {
    doc.setTextColor(71, 85, 105);
    doc.text(label, 44, y);
    doc.setTextColor(11, 27, 52);
    doc.text(val, 240, y);
    y += 15;
  }

  // Opportunity Funnel
  y += 14;
  doc.setFontSize(12);
  doc.setTextColor(11, 27, 52);
  doc.text('2. Opportunity Conversion Funnel', 40, y);
  y += 16;

  const maxCount = Math.max(1, ...metrics.conversionFunnel.map((f) => f.count));
  doc.setFontSize(9.5);
  for (const stage of metrics.conversionFunnel) {
    doc.setTextColor(15, 23, 42);
    doc.text(safeAscii(stage.label), 44, y);
    const barWidth = Math.max(6, Math.round((stage.count / maxCount) * 220));
    doc.setFillColor(182, 141, 58);
    doc.rect(200, y - 8, barWidth, 10, 'F');
    doc.text(String(stage.count), 430, y);
    y += 17;
  }

  // Filtered Opportunities Table
  y += 16;
  doc.setFontSize(12);
  doc.setTextColor(11, 27, 52);
  doc.text(`3. Filtered Opportunities (${opportunities.length})`, 40, y);
  y += 16;

  doc.setFontSize(8.5);
  for (const opp of opportunities.slice(0, 14)) {
    if (y > 760) {
      doc.addPage();
      y = 48;
    }
    doc.setTextColor(11, 27, 52);
    const headline = `${safeAscii(opp.code)} | ${safeAscii(opp.title).slice(0, 68)}`;
    doc.text(headline, 44, y);
    y += 12;
    doc.setTextColor(100, 116, 139);
    const meta = `Market: ${safeAscii(opp.geographicMarket)} | Stage: ${safeAscii(opp.stage)} | Confidence: ${opp.confidenceLevel}% | ${opp.isDemoData ? 'Demo Data' : 'Verified Record'}`;
    doc.text(meta, 44, y);
    y += 16;
  }

  doc.save(`${baseName}.pdf`);
  return `${baseName}.pdf`;
}

export function exportStrategicReport(
  format: ExportFormat,
  payload: StrategicReportPayload
): string {
  const timestamp = new Date().toISOString().slice(0, 10);
  const { matrix, unmetCapabilities, wtcCode, actorRole, companies, opportunities } = payload;
  const baseName = `WTC-Nexus-Strategic-Intelligence-${wtcCode}-${timestamp}`;

  if (format === 'csv') {
    const headers = ['Industry Cluster', ...matrix.markets];
    const rows = matrix.industries.map((ind) => [
      ind,
      ...matrix.markets.map((m) => matrix.cells.get(`${ind}::${m}`) ?? 0),
    ]);
    const csv = buildCsvString(headers, rows, true);
    triggerBlobDownload(new Blob([csv], { type: 'text/csv;charset=utf-8;' }), `${baseName}.csv`);
    return `${baseName}.csv`;
  }

  if (format === 'xlsx') {
    const wb = XLSX.utils.book_new();

    const matrixSheet = [
      ['WTC Nexus — Strategic Intelligence Matrix'],
      ['Tenant / Hub', wtcCode, 'Role', actorRole, 'Generated', new Date().toISOString()],
      [],
      ['Industry Cluster', ...matrix.markets],
      ...matrix.industries.map((ind) => [
        ind,
        ...matrix.markets.map((m) => matrix.cells.get(`${ind}::${m}`) ?? 0),
      ]),
    ];
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(matrixSheet), 'Industry x Market');

    const gapSheet = [
      ['Required Capability', 'Companies Requesting', 'Authorized Suppliers'],
      ...unmetCapabilities.map((row) => [
        row.capability,
        row.demandCount,
        row.localSupplyCount,
      ]),
    ];
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(gapSheet), 'Capability Gaps');

    const summarySheet = [
      ['Metric', 'Count'],
      ['Authorized Companies Analyzed', companies.length],
      ['Documented Opportunities Analyzed', opportunities.length],
      ['Industries Covered', matrix.industries.length],
      ['Target Markets Covered', matrix.markets.length],
    ];
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(summarySheet), 'Overview');

    XLSX.writeFile(wb, `${baseName}.xlsx`);
    return `${baseName}.xlsx`;
  }

  // PDF Strategic Intelligence Report
  const doc = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  let y = 48;

  doc.setFillColor(11, 27, 52);
  doc.rect(0, 0, pageWidth, 82, 'F');
  doc.setTextColor(216, 180, 101);
  doc.setFontSize(10);
  doc.text(`WTC NEXUS · STRATEGIC INTELLIGENCE · ${safeAscii(wtcCode)}`, 40, 30);
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(18);
  doc.text('Industry-Market Matrix & Capability Gap Analysis', 40, 56);

  y = 108;
  doc.setTextColor(71, 85, 105);
  doc.setFontSize(9);
  doc.text(
    `Generated: ${timestamp} | Role: ${safeAscii(actorRole)} | Companies: ${companies.length} | Opportunities: ${opportunities.length}`,
    40,
    y
  );

  y += 24;
  doc.setTextColor(11, 27, 52);
  doc.setFontSize(12);
  doc.text('1. Observed Industry x Market Concentration', 40, y);
  y += 16;

  doc.setFontSize(8.5);
  for (const ind of matrix.industries) {
    const activePairs = matrix.markets
      .map((m) => ({ m, count: matrix.cells.get(`${ind}::${m}`) ?? 0 }))
      .filter((x) => x.count > 0)
      .map((x) => `${safeAscii(x.m)} (${x.count})`)
      .join(', ');
    doc.setTextColor(11, 27, 52);
    doc.text(`${safeAscii(ind)}: ${activePairs || 'None'}`, 44, y);
    y += 14;
  }

  y += 18;
  doc.setFontSize(12);
  doc.setTextColor(11, 27, 52);
  doc.text('2. Community Capability Demand vs. Authorized Supply', 40, y);
  y += 16;

  doc.setFontSize(9);
  for (const row of unmetCapabilities) {
    if (y > 760) {
      doc.addPage();
      y = 48;
    }
    doc.setTextColor(11, 27, 52);
    doc.text(safeAscii(row.capability).slice(0, 56), 44, y);
    doc.setTextColor(71, 85, 105);
    doc.text(`Demand: ${row.demandCount} | Supply: ${row.localSupplyCount}`, 380, y);
    y += 15;
  }

  doc.save(`${baseName}.pdf`);
  return `${baseName}.pdf`;
}
