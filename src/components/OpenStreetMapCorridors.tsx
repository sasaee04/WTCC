import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import { GraphNode, KnowledgeGraphPayload } from '../intelligence/graph';
import { Language } from '../types/nexus';
import { localizeContent, tx } from '../i18n/persianData';

interface OpenStreetMapCorridorsProps {
  graph: KnowledgeGraphPayload;
  selectedNodeId: string | null;
  highlightedEdgeIds: Set<string>;
  onSelectNode: (nodeId: string) => void;
  language: Language;
  liveFaCache?: Record<string, string>;
}

const CITY_COORDS: Record<string, [number, number]> = {
  'WTC-BCN': [41.3711, 2.1815],
  Barcelona: [41.3851, 2.1734],
  Spain: [40.4168, -3.7038],
  'WTC-HAM': [53.5511, 9.9937],
  Hamburg: [53.5511, 9.9937],
  Munich: [48.1351, 11.582],
  Germany: [51.1657, 10.4515],
  'WTC-RTM': [51.9225, 4.4792],
  Rotterdam: [51.9225, 4.4792],
  Netherlands: [52.1326, 5.2913],
  'WTC-SGP': [1.2644, 103.822],
  Singapore: [1.3521, 103.8198],
  'WTC-MIA': [25.7743, -80.1937],
  Miami: [25.7617, -80.1918],
  'United States': [38.9072, -77.0369],
  Tehran: [35.6892, 51.389],
  Iran: [35.6892, 51.389],
  Kerman: [30.2839, 57.0834],
  France: [48.8566, 2.3522],
  Italy: [45.4642, 9.19],
  'United Kingdom': [51.5072, -0.1276],
  Belgium: [50.8503, 4.3517],
  Switzerland: [47.3769, 8.5417],
  'United Arab Emirates': [25.2048, 55.2708],
  Japan: [35.6762, 139.6503],
};

function resolveNodeCoords(node: GraphNode, index: number): [number, number] {
  const haystack = `${node.label} ${node.subtitle}`;
  for (const [key, coords] of Object.entries(CITY_COORDS)) {
    if (haystack.toLowerCase().includes(key.toLowerCase())) {
      // Slight deterministic offset for company nodes sharing a hub city so markers stay clickable
      if (node.type === 'company') {
        const angle = ((index * 137.5) % 360) * (Math.PI / 180);
        return [
          Number((coords[0] + Math.cos(angle) * 0.65).toFixed(4)),
          Number((coords[1] + Math.sin(angle) * 0.9).toFixed(4)),
        ];
      }
      return coords;
    }
  }
  // Fallback around Mediterranean/Europe corridor
  const angle = ((index * 67) % 360) * (Math.PI / 180);
  return [41.38 + Math.cos(angle) * 4.5, 2.18 + Math.sin(angle) * 8];
}

export const OpenStreetMapCorridors: React.FC<OpenStreetMapCorridorsProps> = ({
  graph,
  selectedNodeId,
  highlightedEdgeIds,
  onSelectNode,
  language,
  liveFaCache,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);
  const loc = (s: string | null | undefined) => localizeContent(s, language, liveFaCache);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [36.5, 18.0],
      zoom: 2,
      minZoom: 2,
      maxZoom: 14,
      scrollWheelZoom: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      maxZoom: 18,
    }).addTo(map);

    layerGroupRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const layerGroup = layerGroupRef.current;
    if (!map || !layerGroup) return;

    layerGroup.clearLayers();
    const coordMap = new Map<string, [number, number]>();

    graph.nodes.forEach((node, idx) => {
      coordMap.set(node.id, resolveNodeCoords(node, idx));
    });

    // Draw corridor polylines
    graph.edges.forEach((edge) => {
      const from = coordMap.get(edge.source);
      const to = coordMap.get(edge.target);
      if (!from || !to) return;

      const isHighlighted = highlightedEdgeIds.has(edge.id);
      const color = isHighlighted
        ? '#B68D3A'
        : edge.verificationStatus === 'verified'
          ? '#0B1B34'
          : edge.verificationStatus === 'inferred'
            ? '#B68D3A'
            : '#94A3B8';

      const dashArray =
        edge.verificationStatus === 'verified'
          ? undefined
          : edge.verificationStatus === 'inferred'
            ? '7, 5'
            : '2, 5';

      const line = L.polyline([from, to], {
        color,
        weight: isHighlighted ? 3.5 : edge.verificationStatus === 'verified' ? 2 : 1.5,
        opacity: isHighlighted ? 0.95 : 0.55,
        dashArray,
      });

      line.bindTooltip(
        `${loc(edge.relationshipType)} (${edge.confidence}%) · ${loc(edge.verificationStatus)}`,
        { sticky: true }
      );
      line.addTo(layerGroup);
    });

    // Draw markers for WTC Hubs, Companies, and Markets
    graph.nodes.forEach((node) => {
      const coords = coordMap.get(node.id);
      if (!coords) return;
      const isSelected = node.id === selectedNodeId;
      const isWtc = node.type === 'wtc';
      const isMarket = node.type === 'market';

      const marker = L.circleMarker(coords, {
        radius: isWtc ? 10 : isMarket ? 8 : 6.5,
        fillColor: isWtc ? '#0B1B34' : isMarket ? '#B68D3A' : '#FFFFFF',
        color: isSelected ? '#D8B465' : isWtc ? '#D8B465' : '#0B1B34',
        weight: isSelected ? 3.5 : 2,
        fillOpacity: 0.95,
      });

      const title = loc(node.label);
      const sub = node.subtitle
        .split('·')
        .map((p) => loc(p.trim()))
        .join(' · ');

      marker.bindPopup(
        `<div style="font-family:inherit;min-width:170px">
          <div style="font-size:11px;color:#9A7426;font-weight:600">${loc(node.type)}</div>
          <div style="font-size:13px;color:#0B1B34;font-weight:700;margin:2px 0">${title}</div>
          <div style="font-size:11px;color:#475569">${sub}</div>
        </div>`
      );
      marker.on('click', () => {
        onSelectNode(node.id);
      });
      marker.addTo(layerGroup);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [graph, selectedNodeId, highlightedEdgeIds, language, liveFaCache]);

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
        <span>
          {tx(
            language,
            'OpenStreetMap Global Trade Corridors · Click any WTC hub, company, or market marker to inspect evidence',
            'نقشه تعاملی کریدورهای تجارت جهانی (OpenStreetMap) · روی هر مرکز WTC، شرکت یا بازار کلیک کنید'
          )}
        </span>
        <div className="flex items-center gap-3 text-[11px]">
          <span>
            <span className="inline-block w-2.5 h-2.5 rounded-full bg-[#0B1B34] border border-[#D8B465] align-middle me-1" />
            {tx(language, 'WTC Hub', 'مرکز WTC')}
          </span>
          <span>
            <span className="inline-block w-2.5 h-2.5 rounded-full bg-white border-2 border-[#0B1B34] align-middle me-1" />
            {tx(language, 'Company', 'شرکت')}
          </span>
          <span>
            <span className="inline-block w-2.5 h-2.5 rounded-full bg-[#B68D3A] align-middle me-1" />
            {tx(language, 'Market', 'بازار هدف')}
          </span>
        </div>
      </div>

      <div
        ref={containerRef}
        data-testid="osm-corridors-map"
        dir="ltr"
        className="w-full h-[470px] rounded border border-slate-200 z-0"
      />
    </div>
  );
};
