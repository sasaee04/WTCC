import React, { useMemo, useState } from 'react';
import { GitBranch, Map as MapIcon, Share2 } from 'lucide-react';
import {
  GraphPathResult,
  Language,
  RelationshipVerificationStatus,
} from '../types/nexus';
import { GraphEdge, GraphNode, KnowledgeGraphPayload } from '../intelligence/graph';
import { TRANSLATIONS } from '../i18n/translations';
import { localizeContent, tx } from '../i18n/persianData';
import { OpenStreetMapCorridors } from './OpenStreetMapCorridors';

interface GlobalNetworkViewProps {
  graph: KnowledgeGraphPayload | null;
  language: Language;
  liveFaCache?: Record<string, string>;
  verificationFilter: RelationshipVerificationStatus | 'all';
  onFilterChange: (next: RelationshipVerificationStatus | 'all') => void;
  onTracePath: (startId: string, endId: string, verifiedOnly: boolean) => Promise<GraphPathResult>;
}

export const GlobalNetworkView: React.FC<GlobalNetworkViewProps> = ({
  graph,
  language,
  liveFaCache,
  verificationFilter,
  onFilterChange,
  onTracePath,
}) => {
  const t = TRANSLATIONS[language];
  const isFa = language === 'fa';
  const loc = (s: string | null | undefined) => localizeContent(s, language, liveFaCache);

  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'map' | 'graph'>('map');
  const [startNodeId, setStartNodeId] = useState<string>('');
  const [endNodeId, setEndNodeId] = useState<string>('');
  const [verifiedOnlyPath, setVerifiedOnlyPath] = useState<boolean>(false);
  const [pathResult, setPathResult] = useState<GraphPathResult | null>(null);
  const [tracing, setTracing] = useState(false);

  const companyNodes = useMemo(
    () => (graph?.nodes ?? []).filter((n) => n.type === 'company'),
    [graph]
  );

  // Deterministic radial layout: WTC Hubs on inner ring, companies & markets on outer ring
  const positionedNodes = useMemo(() => {
    if (!graph) return new Map<string, GraphNode & { x: number; y: number }>();
    const map = new Map<string, GraphNode & { x: number; y: number }>();
    const cx = 420;
    const cy = 250;

    const hubs = graph.nodes.filter((n) => n.type === 'wtc');
    const others = graph.nodes.filter((n) => n.type !== 'wtc');

    hubs.forEach((hub, idx) => {
      const angle = (idx / Math.max(1, hubs.length)) * Math.PI * 2 - Math.PI / 2;
      map.set(hub.id, {
        ...hub,
        x: Math.round(cx + Math.cos(angle) * 102),
        y: Math.round(cy + Math.sin(angle) * 82),
      });
    });

    others.forEach((node, idx) => {
      const angle = (idx / Math.max(1, others.length)) * Math.PI * 2 - Math.PI / 2;
      const rx = node.type === 'market' ? 345 : 300 + (idx % 2) * 34;
      const ry = node.type === 'market' ? 195 : 168 + (idx % 2) * 24;
      map.set(node.id, {
        ...node,
        x: Math.round(cx + Math.cos(angle) * rx),
        y: Math.round(cy + Math.sin(angle) * ry),
      });
    });

    return map;
  }, [graph]);

  const activeStartId =
    startNodeId ||
    companyNodes.find((n) => n.label.includes('Catalonia GridSense'))?.id ||
    companyNodes[0]?.id ||
    '';
  const activeEndId =
    endNodeId ||
    companyNodes.find((n) => n.label.includes('Elbe Automation'))?.id ||
    companyNodes[1]?.id ||
    '';

  const handleTrace = async () => {
    if (!activeStartId || !activeEndId) return;
    setTracing(true);
    try {
      const res = await onTracePath(activeStartId, activeEndId, verifiedOnlyPath);
      setPathResult(res);
    } finally {
      setTracing(false);
    }
  };

  const effectiveSelectedNodeId =
    selectedNodeId ??
    companyNodes.find((n) => n.label.includes('Catalonia GridSense'))?.id ??
    graph?.nodes[0]?.id ??
    null;

  const highlightedEdgeIds = new Set(pathResult?.edges.map((e) => e.id) ?? []);
  const selectedNode = effectiveSelectedNodeId ? positionedNodes.get(effectiveSelectedNodeId) ?? null : null;
  const connectedEdges: GraphEdge[] = useMemo(() => {
    if (!graph || !effectiveSelectedNodeId) return [];
    return graph.edges.filter((e) => e.source === effectiveSelectedNodeId || e.target === effectiveSelectedNodeId);
  }, [graph, effectiveSelectedNodeId]);

  if (!graph) {
    return (
      <div className="bg-white border border-slate-200 rounded-lg p-8 text-sm text-slate-500">
        {tx(language, 'Loading Global Relationship Graph...', 'در حال بارگذاری گراف روابط جهانی...')}
      </div>
    );
  }

  const totalEdges =
    graph.summary.verifiedEdges + graph.summary.inferredEdges + graph.summary.unverifiedEdges;

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-5 border-b border-slate-200">
        <div className="space-y-1">
          <p className="text-xs font-medium text-[#9A7426]">
            {tx(
              language,
              'Multi-Entity Relationship Graph · Verified vs. Inferred Governance',
              'گراف روابط چندموجودیتی · تفکیک روابط تأییدشده، استنباط‌شده و تأییدنشده'
            )}
          </p>
          <h1 className="text-2xl lg:text-3xl font-semibold text-[#0B1B34] tracking-tight">
            {t.nav.network}
          </h1>
          <p className="text-sm text-slate-600 max-w-2xl">
            {tx(
              language,
              'Explore authorized companies, WTC hubs, target markets, and explainable relationship paths. Short graph distance never implies a confirmed commercial relationship without verification.',
              'کاوش شرکت‌های مجاز، مراکز تجارت جهانی، بازارهای هدف و مسیرهای ارتباطی قابل توضیح. فاصله کوتاه در گراف هرگز بدون اعتبارسنجی به معنای رابطه تجاری قطعی نیست.'
            )}
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-md shrink-0">
          {(
            [
              ['all', isFa ? `همه (${totalEdges})` : `All (${totalEdges})`],
              ['verified', isFa ? `تأییدشده (${graph.summary.verifiedEdges})` : `Verified (${graph.summary.verifiedEdges})`],
              ['inferred', isFa ? `استنباط‌شده (${graph.summary.inferredEdges})` : `Inferred (${graph.summary.inferredEdges})`],
              ['unverified', isFa ? `تأییدنشده (${graph.summary.unverifiedEdges})` : `Unverified (${graph.summary.unverifiedEdges})`],
            ] as const
          ).map(([val, label]) => (
            <button
              key={val}
              type="button"
              onClick={() => onFilterChange(val)}
              className={`px-2.5 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                verificationFilter === val
                  ? 'bg-white text-[#0B1B34] shadow-sm'
                  : 'text-slate-600 hover:text-[#0B1B34]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Explainable Path Finder */}
      <section className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
          <div className="md:col-span-4">
            <label htmlFor="path-start" className="block text-xs font-medium text-slate-700 mb-1">
              {tx(language, 'Origin Entity', 'موجودیت مبدأ')}
            </label>
            <select
              id="path-start"
              value={activeStartId}
              onChange={(e) => setStartNodeId(e.target.value)}
              className="w-full text-xs border border-slate-300 rounded-md px-2.5 py-2 bg-white text-[#0B1B34]"
            >
              {graph.nodes.map((n) => (
                <option key={n.id} value={n.id}>
                  {loc(n.label)} ({loc(n.type)})
                </option>
              ))}
            </select>
          </div>
          <div className="md:col-span-4">
            <label htmlFor="path-end" className="block text-xs font-medium text-slate-700 mb-1">
              {tx(language, 'Destination Entity', 'موجودیت مقصد')}
            </label>
            <select
              id="path-end"
              value={activeEndId}
              onChange={(e) => setEndNodeId(e.target.value)}
              className="w-full text-xs border border-slate-300 rounded-md px-2.5 py-2 bg-white text-[#0B1B34]"
            >
              {graph.nodes.map((n) => (
                <option key={n.id} value={n.id}>
                  {loc(n.label)} ({loc(n.type)})
                </option>
              ))}
            </select>
          </div>
          <div className="md:col-span-2 flex items-center gap-2 pb-2">
            <input
              id="verified-only-checkbox"
              type="checkbox"
              checked={verifiedOnlyPath}
              onChange={(e) => setVerifiedOnlyPath(e.target.checked)}
              className="rounded border-slate-300"
            />
            <label htmlFor="verified-only-checkbox" className="text-xs text-slate-700">
              {tx(language, 'Verified edges only', 'فقط یال‌های تأییدشده')}
            </label>
          </div>
          <div className="md:col-span-2">
            <button
              type="button"
              onClick={handleTrace}
              disabled={tracing}
              className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium bg-[#0B1B34] text-white rounded-md hover:bg-[#132A4F] whitespace-nowrap"
            >
              <GitBranch className="w-3.5 h-3.5 text-[#D8B465] shrink-0" aria-hidden="true" />
              {tracing ? tx(language, 'Tracing...', 'در حال ردیابی...') : t.actions.findPath}
            </button>
          </div>
        </div>

        {pathResult && (
          <div className="pt-3 border-t border-slate-100 space-y-2 text-xs" data-testid="graph-path-result">
            <div className="font-medium text-[#0B1B34]">
              {pathResult.found
                ? isFa
                  ? `مسیر قابل توضیح یافت شد (${pathResult.hops} گام): ${pathResult.nodes.map((n) => loc(n.label)).join(' ← ')}`
                  : `Explainable Path Found (${pathResult.hops} hop${pathResult.hops === 1 ? '' : 's'}): ${pathResult.nodes.map((n) => n.label).join(' → ')}`
                : tx(language, 'No authorized path found.', 'هیچ مسیر مجازی یافت نشد.')}
            </div>
            <p className="text-amber-800">{loc(pathResult.strengthWarning)}</p>
            {pathResult.edges.length > 0 && (
              <ul className="space-y-1 text-slate-600">
                {pathResult.edges.map((e, i) => (
                  <li key={e.id}>
                    {isFa ? `گام ${i + 1}: ` : `Hop ${i + 1}: `}
                    <span className="font-medium text-[#0B1B34]">{loc(e.relationshipType)}</span> ·{' '}
                    {tx(language, 'Status:', 'وضعیت:')} {loc(e.verificationStatus)} ·{' '}
                    {tx(language, 'Confidence:', 'اطمینان:')} {e.confidence}% ·{' '}
                    {tx(language, 'Source:', 'منبع:')} {loc(e.sourceRef)}
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </section>

      {/* Main Graph Viewport + Entity Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 bg-white border border-slate-200 rounded-lg p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100 text-xs text-slate-600">
            <div className="flex items-center gap-1 p-0.5 bg-slate-100 rounded-md">
              <button
                type="button"
                data-testid="network-mode-map"
                onClick={() => setViewMode('map')}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded transition-colors ${
                  viewMode === 'map'
                    ? 'bg-white text-[#0B1B34] shadow-sm'
                    : 'text-slate-600 hover:text-[#0B1B34]'
                }`}
              >
                <MapIcon className="w-3.5 h-3.5 text-[#9A7426]" aria-hidden="true" />
                {tx(language, 'OpenStreetMap Corridors', 'نقشه کریدورها (OpenStreetMap)')}
              </button>
              <button
                type="button"
                data-testid="network-mode-graph"
                onClick={() => setViewMode('graph')}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded transition-colors ${
                  viewMode === 'graph'
                    ? 'bg-white text-[#0B1B34] shadow-sm'
                    : 'text-slate-600 hover:text-[#0B1B34]'
                }`}
              >
                <Share2 className="w-3.5 h-3.5 text-[#9A7426]" aria-hidden="true" />
                {tx(language, 'Knowledge Graph', 'گراف روابط')}
              </button>
            </div>
            <div className="flex flex-wrap items-center gap-3 text-[11px]">
              <span>{tx(language, '— Solid Navy: Verified', '— ممتد سرمه‌ای: تأییدشده')}</span>
              <span>{tx(language, '- - Dashed Gold: Inferred', '- - خط‌چین طلایی: استنباط‌شده')}</span>
              <span>{tx(language, '··· Dotted Gray: Unverified', '··· نقطه‌چین خاکستری: تأییدنشده')}</span>
            </div>
          </div>

          {viewMode === 'map' ? (
            <OpenStreetMapCorridors
              graph={graph}
              selectedNodeId={effectiveSelectedNodeId}
              highlightedEdgeIds={highlightedEdgeIds}
              onSelectNode={setSelectedNodeId}
              language={language}
              liveFaCache={liveFaCache}
            />
          ) : (
            <svg
              viewBox="0 0 840 500"
              className="w-full h-[470px] bg-[#FAFBFD] rounded border border-slate-100"
              role="img"
              aria-label="Global Relationship Graph Visualization"
              direction="ltr"
            >
            {/* Edges */}
            {graph.edges.map((edge) => {
              const s = positionedNodes.get(edge.source);
              const target = positionedNodes.get(edge.target);
              if (!s || !target) return null;
              const isHighlighted = highlightedEdgeIds.has(edge.id);
              const stroke = isHighlighted
                ? '#B68D3A'
                : edge.verificationStatus === 'verified'
                  ? '#1E3A5F'
                  : edge.verificationStatus === 'inferred'
                    ? '#B68D3A'
                    : '#94A3B8';
              const strokeDasharray =
                edge.verificationStatus === 'verified'
                  ? undefined
                  : edge.verificationStatus === 'inferred'
                    ? '6 4'
                    : '2 4';
              return (
                <line
                  key={edge.id}
                  x1={s.x}
                  y1={s.y}
                  x2={target.x}
                  y2={target.y}
                  stroke={stroke}
                  strokeWidth={isHighlighted ? 3 : edge.verificationStatus === 'verified' ? 1.4 : 1.1}
                  strokeOpacity={isHighlighted ? 1 : 0.45}
                  strokeDasharray={strokeDasharray}
                />
              );
            })}

            {/* Nodes */}
            {Array.from(positionedNodes.values()).map((node) => {
              const isSelected = node.id === effectiveSelectedNodeId;
              const isWtc = node.type === 'wtc';
              const isMarket = node.type === 'market';
              const fill = isWtc ? '#0B1B34' : isMarket ? '#9A7426' : '#FFFFFF';
              const stroke = isSelected ? '#B68D3A' : isWtc ? '#B68D3A' : '#0B1B34';
              const radius = isWtc ? 18 : isMarket ? 13 : 9;
              const displayLabel = loc(node.label);
              return (
                <g
                  key={node.id}
                  onClick={() => setSelectedNodeId(node.id)}
                  className="cursor-pointer"
                >
                  <circle
                    cx={node.x}
                    cy={node.y}
                    r={radius}
                    fill={fill}
                    stroke={stroke}
                    strokeWidth={isSelected ? 3 : 1.5}
                  />
                  <text
                    x={node.x}
                    y={node.y + radius + 12}
                    textAnchor="middle"
                    fontSize={isWtc ? 10 : 9}
                    fontWeight={isWtc || isSelected ? 600 : 500}
                    fill="#0B1B34"
                  >
                    {displayLabel.length > 20 ? `${displayLabel.slice(0, 18)}…` : displayLabel}
                  </text>
                </g>
              );
            })}
            </svg>
          )}
        </div>

        {/* Entity & Relationship Provenance Inspector */}
        <aside className="lg:col-span-4 bg-white border border-slate-200 rounded-lg p-5 space-y-4">
          <h2 className="text-sm font-semibold text-[#0B1B34] border-b border-slate-100 pb-2.5">
            {tx(language, 'Node & Provenance Inspector', 'بازرس گره و اصالت شواهد')}
          </h2>
          {!selectedNode ? (
            <p className="text-xs text-slate-500">
              {tx(
                language,
                'Select any WTC hub, company, or market node on the graph to inspect its verified, inferred, and unverified relationships with source citations.',
                'هر یک از گره‌های مرکز WTC، شرکت‌ها یا بازارها را روی گراف انتخاب کنید تا روابط تأییدشده، استنباط‌شده و منابع مستند آن را مشاهده نمایید.'
              )}
            </p>
          ) : (
            <div className="space-y-4">
              <div>
                <div className="text-xs text-[#9A7426] font-medium">
                  {loc(selectedNode.type)} ·{' '}
                  {selectedNode.isDemoData
                    ? tx(language, 'Demo Data', 'داده نمایشی')
                    : tx(language, 'Verified Record', 'رکورد واقعی')}
                </div>
                <h3 className="text-base font-semibold text-[#0B1B34] mt-0.5">{loc(selectedNode.label)}</h3>
                <p className="text-xs text-slate-500">
                  {selectedNode.subtitle
                    .split('·')
                    .map((p) => loc(p.trim()))
                    .join(' · ')}
                </p>
              </div>

              <div className="space-y-2.5 max-h-[340px] overflow-y-auto pe-1">
                <h4 className="text-xs font-semibold text-slate-700">
                  {isFa
                    ? `روابط متصل (${connectedEdges.length})`
                    : `Connected Relationships (${connectedEdges.length})`}
                </h4>
                {connectedEdges.map((edge) => {
                  const otherId = edge.source === selectedNode.id ? edge.target : edge.source;
                  const otherNode = positionedNodes.get(otherId);
                  return (
                    <div key={edge.id} className="border border-slate-200 rounded p-3 text-xs space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-[#0B1B34]">
                          {loc(otherNode?.label ?? otherId)}
                        </span>
                        <span className="font-mono-tabular text-slate-500">{edge.confidence}%</span>
                      </div>
                      <div className="text-slate-600">
                        {loc(edge.relationshipType)} ·{' '}
                        <span
                          className={
                            edge.verificationStatus === 'verified'
                              ? 'text-emerald-700 font-medium'
                              : edge.verificationStatus === 'inferred'
                                ? 'text-[#9A7426] font-medium'
                                : 'text-slate-500'
                          }
                        >
                          {loc(edge.verificationStatus)}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {tx(language, 'Source:', 'منبع:')} {loc(edge.sourceRef)}
                      </div>
                      {edge.notes && <p className="text-[11px] text-slate-600">{loc(edge.notes)}</p>}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
};
