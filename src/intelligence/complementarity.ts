import {
  CompanyDTO,
  ComplementarityDimension,
  ComplementarityMatch,
  RelationshipDTO,
} from '../types/nexus';

export interface ComplementarityWeights {
  capabilityComplementarity: number;
  businessNeedAlignment: number;
  geographicRelevance: number;
  marketCompatibility: number;
  partnershipFeasibility: number;
  evidenceQuality: number;
  relationshipAccessibility: number;
  regulatoryFit: number;
}

export const DEFAULT_COMPLEMENTARITY_WEIGHTS: ComplementarityWeights = {
  capabilityComplementarity: 0.28,
  businessNeedAlignment: 0.22,
  geographicRelevance: 0.16,
  marketCompatibility: 0.1,
  partnershipFeasibility: 0.08,
  evidenceQuality: 0.06,
  relationshipAccessibility: 0.05,
  regulatoryFit: 0.05,
};

function tokenize(text: string): Set<string> {
  const stopWords = new Set([
    'and', 'for', 'the', 'with', 'into', 'from', 'across', 'under', 'with',
    'in', 'of', 'to', 'by', 'on', 'at', 'as', 'or', 'eu', 'b2b',
  ]);
  return new Set(
    text
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, ' ')
      .split(/\s+/)
      .filter((t) => t.length > 2 && !stopWords.has(t))
  );
}

function phraseSimilarity(a: string, b: string): number {
  const aLow = a.toLowerCase().trim();
  const bLow = b.toLowerCase().trim();
  if (!aLow || !bLow) return 0;
  if (aLow === bLow) return 1;
  if (aLow.includes(bLow) || bLow.includes(aLow)) return 0.85;
  const tokensA = tokenize(aLow);
  const tokensB = tokenize(bLow);
  if (tokensA.size === 0 || tokensB.size === 0) return 0;
  let overlap = 0;
  for (const t of tokensA) {
    if (tokensB.has(t)) overlap++;
  }
  return overlap / Math.min(tokensA.size, tokensB.size);
}

export function evaluateComplementarity(
  lead: CompanyDTO,
  candidate: CompanyDTO,
  relationships: RelationshipDTO[],
  targetMarketFilter?: string,
  weights: ComplementarityWeights = DEFAULT_COMPLEMENTARITY_WEIGHTS
): ComplementarityMatch | null {
  if (lead.id === candidate.id) return null;
  if (!lead.profile || !candidate.profile) return null;

  const leadNeeds = lead.profile.requiredCapabilities;
  const candidateCaps = candidate.profile.coreCapabilities;
  const leadCaps = lead.profile.coreCapabilities;
  const candidateNeeds = candidate.profile.requiredCapabilities;

  // 1. Capability Complementarity: Candidate capabilities matching Lead required capabilities
  const matchedCapabilities: string[] = [];
  let forwardHits = 0;
  for (const need of leadNeeds) {
    let bestSim = 0;
    let bestCap = '';
    for (const cap of candidateCaps) {
      const sim = phraseSimilarity(need, cap);
      if (sim > bestSim) {
        bestSim = sim;
        bestCap = cap;
      }
    }
    if (bestSim >= 0.45) {
      forwardHits += bestSim;
      if (bestCap && !matchedCapabilities.includes(bestCap)) {
        matchedCapabilities.push(bestCap);
      }
    }
  }
  const forwardScore = leadNeeds.length > 0 ? Math.min(100, Math.round((forwardHits / leadNeeds.length) * 100)) : 20;

  // 2. Reciprocal Business Need Alignment: Lead capabilities / products matching Candidate needs or import interests
  const addressedNeeds: string[] = [];
  const candidateDemandPool = [...candidateNeeds, ...candidate.profile.importInterests];
  const leadSupplyPool = [
    ...leadCaps,
    ...lead.profile.productsServices.map((p) => `${p.name} ${p.category}`),
  ];
  let reciprocalHits = 0;
  for (const demand of candidateDemandPool) {
    let bestSim = 0;
    for (const supply of leadSupplyPool) {
      const sim = phraseSimilarity(demand, supply);
      if (sim > bestSim) bestSim = sim;
    }
    if (bestSim >= 0.4) {
      reciprocalHits += bestSim;
      addressedNeeds.push(demand);
    }
  }
  const needScore =
    candidateDemandPool.length > 0
      ? Math.min(100, Math.round((reciprocalHits / Math.max(1, Math.min(3, candidateDemandPool.length))) * 100))
      : 30;

  // 3. Geographic Relevance
  const desiredMarkets = targetMarketFilter
    ? [targetMarketFilter]
    : lead.profile.targetMarkets;
  const candidateGeoPool = [candidate.country, ...candidate.profile.geographicPresence];
  const geoMatches = desiredMarkets.filter((m) =>
    candidateGeoPool.some((g) => g.toLowerCase().includes(m.toLowerCase()) || m.toLowerCase().includes(g.toLowerCase()))
  );
  const geoScore = desiredMarkets.length > 0
    ? Math.min(100, Math.round((geoMatches.length / Math.max(1, targetMarketFilter ? 1 : Math.min(2, desiredMarkets.length))) * 100))
    : 50;

  // 4. Market & Industry Compatibility
  const sameIndustry = lead.industry.toLowerCase() === candidate.industry.toLowerCase();
  const adjacentDistribution =
    candidate.industry.toLowerCase().includes('distribution') ||
    candidate.industry.toLowerCase().includes('logistics') ||
    candidate.industry.toLowerCase().includes('energy') ||
    candidate.industry.toLowerCase().includes('compliance');
  const marketCompatibilityScore = sameIndustry ? 92 : adjacentDistribution && matchedCapabilities.length > 0 ? 84 : 52;

  // 5. Partnership Feasibility
  const sharedPartnershipTypes = lead.profile.preferredPartnershipTypes.filter((pt) =>
    candidate.profile!.preferredPartnershipTypes.some((cpt) => phraseSimilarity(pt, cpt) >= 0.4)
  );
  const feasibilityScore = sharedPartnershipTypes.length > 0 ? 90 : 62;

  // 6. Evidence Quality (based on profile completeness & verification status)
  const verificationBonus =
    (lead.verificationStatus === 'verified' ? 15 : 0) +
    (candidate.verificationStatus === 'verified' ? 15 : 0);
  const evidenceScore = Math.min(
    100,
    Math.round((lead.profileCompleteness + candidate.profileCompleteness) / 2 * 0.7 + verificationBonus)
  );

  // 7. Relationship Accessibility (verified WTC network path vs unverified)
  const directRel = relationships.find(
    (r) =>
      (r.sourceEntityId === lead.id && r.targetEntityId === candidate.id) ||
      (r.sourceEntityId === candidate.id && r.targetEntityId === lead.id)
  );
  const sameWtc = lead.wtcLocationId === candidate.wtcLocationId;
  const relationshipScore = directRel
    ? directRel.verificationStatus === 'verified'
      ? 95
      : 72
    : sameWtc
      ? 85
      : 76; // Cross-WTC warm network access

  // 8. Regulatory & Commercial Fit
  const missingInformation: string[] = [];
  const regulatoryConstraints: string[] = [];

  if (!candidate.profile.productionCapacity) {
    missingInformation.push(`Disclosed operational/distribution capacity for ${candidate.tradeName} is currently unknown.`);
  }
  if (candidate.verificationStatus !== 'verified') {
    missingInformation.push(`${candidate.tradeName} corporate verification status is "${candidate.verificationStatus}" and requires WTC compliance check before introduction.`);
  }
  if (candidate.profileCompleteness < 75) {
    missingInformation.push(`${candidate.tradeName} profile completeness is ${candidate.profileCompleteness}%; financial and certification documents are incomplete.`);
  }

  for (const constraint of [...lead.profile.businessConstraints, ...candidate.profile.businessConstraints]) {
    regulatoryConstraints.push(constraint);
  }
  if (candidate.country === 'Germany' && lead.country === 'Spain') {
    missingInformation.push('Confirmation of VDE-AR-N 4110 pre-compliance documentation and German-language L1 SLA pricing terms.');
  }
  if (candidate.country === 'United States') {
    missingInformation.push('Confirmation of US FDA 21 CFR food-contact or export customs classification prior to commercial shipment.');
  }
  if (missingInformation.length === 0) {
    missingInformation.push('Commercial pricing margins, exclusivity territory scope, and executive sponsor availability require confirmation prior to introduction.');
  }

  const regulatoryScore =
    candidate.verificationStatus === 'verified' && lead.verificationStatus === 'verified' ? 86 : 58;

  const dimensions: ComplementarityDimension[] = [
    {
      key: 'capabilityComplementarity',
      label: 'Capability Complementarity',
      score: forwardScore,
      weight: weights.capabilityComplementarity,
      rationale:
        matchedCapabilities.length > 0
          ? `${candidate.tradeName} holds ${matchedCapabilities.length} documented capabilities directly matching ${lead.tradeName}'s stated needs: ${matchedCapabilities.join(', ')}.`
          : `No direct documented capability match found for ${lead.tradeName}'s core requirements.`,
    },
    {
      key: 'businessNeedAlignment',
      label: 'Reciprocal Business Need Alignment',
      score: needScore,
      weight: weights.businessNeedAlignment,
      rationale:
        addressedNeeds.length > 0
          ? `${candidate.tradeName} has documented import/partner needs aligned with ${lead.tradeName}'s offering (${addressedNeeds.slice(0, 2).join('; ')}).`
          : `Reciprocal commercial demand from ${candidate.tradeName} is not yet explicitly documented and requires validation.`,
    },
    {
      key: 'geographicRelevance',
      label: 'Geographic Market Relevance',
      score: geoScore,
      weight: weights.geographicRelevance,
      rationale:
        geoMatches.length > 0
          ? `${candidate.tradeName} maintains active presence in target market(s): ${geoMatches.join(', ')}.`
          : `${candidate.tradeName} operates in ${candidate.country}, outside ${lead.tradeName}'s primary target markets.`,
    },
    {
      key: 'marketCompatibility',
      label: 'Sector & Value-Chain Compatibility',
      score: marketCompatibilityScore,
      weight: weights.marketCompatibility,
      rationale: sameIndustry
        ? `Both companies operate within ${lead.industry} with complementary value-chain roles.`
        : `Cross-sector complementarity linking ${lead.industry} with ${candidate.industry}.`,
    },
    {
      key: 'partnershipFeasibility',
      label: 'Partnership Model Feasibility',
      score: feasibilityScore,
      weight: weights.partnershipFeasibility,
      rationale:
        sharedPartnershipTypes.length > 0
          ? `Mutual alignment on partnership structure: ${sharedPartnershipTypes.join(', ')}.`
          : `Preferred partnership structures differ and require alignment during introductory scoping.`,
    },
    {
      key: 'evidenceQuality',
      label: 'Evidence & Verification Quality',
      score: evidenceScore,
      weight: weights.evidenceQuality,
      rationale: `Profile verification: ${lead.tradeName} (${lead.verificationStatus}, ${lead.profileCompleteness}%) & ${candidate.tradeName} (${candidate.verificationStatus}, ${candidate.profileCompleteness}%).`,
    },
    {
      key: 'relationshipAccessibility',
      label: 'WTC Network Accessibility',
      score: relationshipScore,
      weight: weights.relationshipAccessibility,
      rationale: directRel
        ? `Existing ${directRel.verificationStatus} graph relationship (${directRel.relationshipType}) documented via ${directRel.sourceRef}.`
        : `Accessible through authorized WTCA bilateral channel (${lead.wtcCode ?? 'WTC'} ↔ ${candidate.wtcCode ?? 'WTC'}).`,
    },
    {
      key: 'regulatoryFit',
      label: 'Regulatory & Constraint Readiness',
      score: regulatoryScore,
      weight: weights.regulatoryFit,
      rationale: `${regulatoryConstraints.length} documented commercial/regulatory constraints identified for pre-introduction review.`,
    },
  ];

  const compositeIndex = Math.round(
    dimensions.reduce((acc, d) => acc + d.score * d.weight, 0)
  );

  // Build evidence items strictly from documented company profile records
  const supportingEvidence: Array<{ claim: string; sourceRef: string; verified: boolean }> = [];
  if (matchedCapabilities.length > 0) {
    supportingEvidence.push({
      claim: `${candidate.tradeName} provides ${matchedCapabilities.join(', ')} in ${candidate.profile.geographicPresence.join(', ')}.`,
      sourceRef: candidate.profile.dataSources[0]?.sourceName ?? `${candidate.wtcCode ?? 'WTC'} Verified Company Profile`,
      verified: candidate.verificationStatus === 'verified',
    });
  }
  if (addressedNeeds.length > 0) {
    supportingEvidence.push({
      claim: `${candidate.tradeName} documented active sourcing/partnering objective: ${candidate.profile.bdObjectives[0] ?? addressedNeeds[0]}.`,
      sourceRef: candidate.profile.dataSources[0]?.sourceName ?? 'WTC Member Business Requirement Intake',
      verified: candidate.verificationStatus === 'verified',
    });
  }
  supportingEvidence.push({
    claim: `${lead.tradeName} documented target market expansion into ${lead.profile.targetMarkets.join(', ')} requiring ${lead.profile.requiredCapabilities.slice(0, 2).join(', ')}.`,
    sourceRef: lead.profile.dataSources[0]?.sourceName ?? 'WTC Barcelona Opportunity Twin Record',
    verified: lead.verificationStatus === 'verified',
  });

  const proposedCollaborationType =
    sharedPartnershipTypes[0] ??
    lead.profile.preferredPartnershipTypes[0] ??
    'Distribution Partnership';

  const explanation =
    matchedCapabilities.length > 0 && geoMatches.length > 0
      ? `${candidate.tradeName} (${candidate.city}, ${candidate.country}) complements ${lead.tradeName} by supplying ${matchedCapabilities.slice(0, 2).join(' and ')} directly inside ${geoMatches.join(', ')}, while ${addressedNeeds.length > 0 ? `actively seeking ${addressedNeeds[0]}` : 'aligning on sector value-chain collaboration'}.`
      : `${candidate.tradeName} shows partial complementarity (${compositeIndex}/100 index) with ${lead.tradeName}; additional human validation is required before proposing an introduction.`;

  return {
    leadCompanyId: lead.id,
    leadCompanyName: lead.tradeName,
    candidateCompanyId: candidate.id,
    candidateCompanyName: candidate.tradeName,
    candidateCity: candidate.city,
    candidateCountry: candidate.country,
    candidateWtcCode: candidate.wtcCode ?? 'WTC',
    compositeIndex,
    isCalibratedProbability: false,
    matchedCapabilities,
    addressedNeeds,
    dimensions,
    supportingEvidence,
    missingInformation,
    regulatoryConstraints,
    explanation,
    proposedCollaborationType,
  };
}

export function rankComplementaryPartners(
  lead: CompanyDTO,
  candidates: CompanyDTO[],
  relationships: RelationshipDTO[],
  targetMarketFilter?: string,
  weights: ComplementarityWeights = DEFAULT_COMPLEMENTARITY_WEIGHTS
): ComplementarityMatch[] {
  const matches: ComplementarityMatch[] = [];
  for (const candidate of candidates) {
    const match = evaluateComplementarity(lead, candidate, relationships, targetMarketFilter, weights);
    if (match && match.compositeIndex >= 35) {
      matches.push(match);
    }
  }
  return matches.sort((a, b) => b.compositeIndex - a.compositeIndex);
}
