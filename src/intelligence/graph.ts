import {
  CompanyDTO,
  GraphPathResult,
  RelationshipDTO,
  RelationshipVerificationStatus,
  WtcLocationDTO,
} from '../types/nexus';

export interface GraphNode {
  id: string;
  label: string;
  type: 'company' | 'wtc' | 'market' | 'industry' | 'opportunity' | 'event' | 'organization';
  subtitle: string;
  verificationStatus?: string;
  isDemoData: boolean;
  x?: number;
  y?: number;
}

export interface GraphEdge {
  id: string;
  source: string;
  target: string;
  relationshipType: string;
  verificationStatus: RelationshipVerificationStatus;
  confidence: number;
  sourceRef: string;
  notes: string;
  validFrom: string;
  validUntil: string | null;
}

export interface KnowledgeGraphPayload {
  nodes: GraphNode[];
  edges: GraphEdge[];
  summary: {
    verifiedEdges: number;
    inferredEdges: number;
    unverifiedEdges: number;
  };
}

export function buildKnowledgeGraph(
  locations: WtcLocationDTO[],
  companies: CompanyDTO[],
  relationships: RelationshipDTO[],
  verificationFilter?: RelationshipVerificationStatus | 'all'
): KnowledgeGraphPayload {
  const nodeMap = new Map<string, GraphNode>();

  for (const loc of locations) {
    nodeMap.set(`wtc:${loc.code}`, {
      id: `wtc:${loc.code}`,
      label: loc.code,
      type: 'wtc',
      subtitle: `${loc.city}, ${loc.country}`,
      verificationStatus: 'verified',
      isDemoData: loc.isDemoData,
    });
  }

  for (const comp of companies) {
    nodeMap.set(comp.id, {
      id: comp.id,
      label: comp.tradeName,
      type: 'company',
      subtitle: `${comp.city} · ${comp.industry}`,
      verificationStatus: comp.verificationStatus,
      isDemoData: comp.isDemoData,
    });
  }

  const edges: GraphEdge[] = [];

  // Structural verified WTC membership edges
  for (const comp of companies) {
    if (comp.wtcCode) {
      const wtcNodeId = `wtc:${comp.wtcCode}`;
      if (nodeMap.has(wtcNodeId)) {
        edges.push({
          id: `edge-wtc-${comp.id}`,
          source: comp.id,
          target: wtcNodeId,
          relationshipType: 'belongs_to_wtc',
          verificationStatus: comp.verificationStatus === 'verified' ? 'verified' : 'unverified',
          confidence: comp.verificationStatus === 'verified' ? 98 : 60,
          sourceRef: `${comp.wtcCode} Member Registry`,
          notes: `Registered tenant profile under ${comp.wtcCode}.`,
          validFrom: comp.lastVerifiedAt ?? '2026-01-01T00:00:00Z',
          validUntil: null,
        });
      }
    }
  }

  // Explicit relationships from DB
  for (const rel of relationships) {
    if (!nodeMap.has(rel.sourceEntityId)) {
      nodeMap.set(rel.sourceEntityId, {
        id: rel.sourceEntityId,
        label: rel.sourceEntityLabel,
        type: normalizeNodeType(rel.sourceEntityType),
        subtitle: rel.sourceEntityType,
        verificationStatus: rel.verificationStatus,
        isDemoData: rel.isDemoData,
      });
    }
    if (!nodeMap.has(rel.targetEntityId)) {
      nodeMap.set(rel.targetEntityId, {
        id: rel.targetEntityId,
        label: rel.targetEntityLabel,
        type: normalizeNodeType(rel.targetEntityType),
        subtitle: rel.targetEntityType,
        verificationStatus: rel.verificationStatus,
        isDemoData: rel.isDemoData,
      });
    }
    edges.push({
      id: rel.id,
      source: rel.sourceEntityId,
      target: rel.targetEntityId,
      relationshipType: rel.relationshipType,
      verificationStatus: rel.verificationStatus,
      confidence: rel.confidence,
      sourceRef: rel.sourceRef,
      notes: rel.notes,
      validFrom: rel.validFrom,
      validUntil: rel.validUntil,
    });
  }

  const filteredEdges =
    verificationFilter && verificationFilter !== 'all'
      ? edges.filter((e) => e.verificationStatus === verificationFilter)
      : edges;

  const summary = {
    verifiedEdges: edges.filter((e) => e.verificationStatus === 'verified').length,
    inferredEdges: edges.filter((e) => e.verificationStatus === 'inferred').length,
    unverifiedEdges: edges.filter((e) => e.verificationStatus === 'unverified').length,
  };

  return {
    nodes: Array.from(nodeMap.values()),
    edges: filteredEdges,
    summary,
  };
}

function normalizeNodeType(raw: string): GraphNode['type'] {
  const lower = raw.toLowerCase();
  if (lower.includes('wtc')) return 'wtc';
  if (lower.includes('market') || lower.includes('country')) return 'market';
  if (lower.includes('industry')) return 'industry';
  if (lower.includes('opportunity')) return 'opportunity';
  if (lower.includes('event')) return 'event';
  if (lower.includes('org')) return 'organization';
  return 'company';
}

export function findExplainablePath(
  graph: KnowledgeGraphPayload,
  startNodeId: string,
  endNodeId: string,
  verifiedOnly = false
): GraphPathResult {
  const noPathWarning =
    'No authorized relationship path found under the selected verification filter.';

  if (startNodeId === endNodeId) {
    const node = graph.nodes.find((n) => n.id === startNodeId);
    return {
      found: Boolean(node),
      hops: 0,
      nodes: node ? [{ id: node.id, label: node.label, type: node.type }] : [],
      edges: [],
      strengthWarning: 'Start and target entities are identical.',
    };
  }

  const nodeById = new Map(graph.nodes.map((n) => [n.id, n]));
  const adj = new Map<string, Array<{ nextId: string; edge: GraphEdge }>>();

  for (const edge of graph.edges) {
    if (verifiedOnly && edge.verificationStatus !== 'verified') continue;
    if (!adj.has(edge.source)) adj.set(edge.source, []);
    if (!adj.has(edge.target)) adj.set(edge.target, []);
    adj.get(edge.source)!.push({ nextId: edge.target, edge });
    adj.get(edge.target)!.push({ nextId: edge.source, edge });
  }

  // BFS prioritizing verified edges first
  for (const list of adj.values()) {
    list.sort((a, b) => {
      const rank = (s: RelationshipVerificationStatus) =>
        s === 'verified' ? 0 : s === 'inferred' ? 1 : 2;
      return rank(a.edge.verificationStatus) - rank(b.edge.verificationStatus);
    });
  }

  const visited = new Set<string>([startNodeId]);
  const parent = new Map<string, { prevId: string; edge: GraphEdge }>();
  const queue: string[] = [startNodeId];

  let found = false;
  while (queue.length > 0) {
    const curr = queue.shift()!;
    if (curr === endNodeId) {
      found = true;
      break;
    }
    const neighbors = adj.get(curr) ?? [];
    for (const { nextId, edge } of neighbors) {
      if (!visited.has(nextId)) {
        visited.add(nextId);
        parent.set(nextId, { prevId: curr, edge });
        queue.push(nextId);
      }
    }
  }

  if (!found) {
    return {
      found: false,
      hops: 0,
      nodes: [],
      edges: [],
      strengthWarning: noPathWarning,
    };
  }

  const pathNodes: Array<{ id: string; label: string; type: string }> = [];
  const pathEdges: GraphPathResult['edges'] = [];

  let cursor = endNodeId;
  while (cursor !== startNodeId) {
    const node = nodeById.get(cursor);
    if (node) pathNodes.unshift({ id: node.id, label: node.label, type: node.type });
    const step = parent.get(cursor)!;
    pathEdges.unshift({
      id: step.edge.id,
      relationshipType: step.edge.relationshipType,
      verificationStatus: step.edge.verificationStatus,
      confidence: step.edge.confidence,
      sourceRef: step.edge.sourceRef,
    });
    cursor = step.prevId;
  }
  const startNode = nodeById.get(startNodeId);
  if (startNode) pathNodes.unshift({ id: startNode.id, label: startNode.label, type: startNode.type });

  const hasUnverifiedOrInferred = pathEdges.some((e) => e.verificationStatus !== 'verified');
  const strengthWarning = hasUnverifiedOrInferred
    ? 'Caution: Short graph distance does not imply a strong commercial relationship. This path contains inferred or unverified edges that require human verification before making an introduction.'
    : 'All edges along this path are verified institutional or commercial links, but short graph distance still requires human commercial qualification before introduction.';

  return {
    found: true,
    hops: pathEdges.length,
    nodes: pathNodes,
    edges: pathEdges,
    strengthWarning,
  };
}
