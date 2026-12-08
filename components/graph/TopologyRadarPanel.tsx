'use client';

import React from 'react';
import { Crosshair, X } from 'lucide-react';
import { GraphTopologySummary } from '@/lib/osint-types';

interface TopologyRadarPanelProps {
  topology: GraphTopologySummary;
  onFocusBridge: (nodeId: string) => void;
  onClose: () => void;
}

export function TopologyRadarPanel({
  topology,
  onFocusBridge,
  onClose,
}: TopologyRadarPanelProps) {
  return (
    <div className="absolute top-3 right-3 z-25 w-[calc(100%-1.5rem)] sm:w-80 bg-[#09101f]/92 backdrop-blur-2xl border border-white/12 rounded-[20px] p-4 shadow-2xl">
      <div className="flex items-center justify-between pb-3 mb-3 border-b border-white/[0.08]">
        <div>
          <h3 className="font-sans text-sm font-semibold text-white">Topology Radar</h3>
          <p className="font-mono text-[11px] text-white/60 tabular-nums mt-0.5">
            {topology.clusterCount} {topology.clusterCount === 1 ? 'cluster' : 'clusters'} ·{' '}
            {topology.bridgeNodes.length} bridges · {topology.isolatedNodeIds.length} isolated
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="text-white/70 hover:text-white p-1.5 rounded-full bg-white/[0.06] hover:bg-white/[0.12] cursor-pointer transition-colors"
          aria-label="Close topology panel"
        >
          <X className="w-4 h-4" strokeWidth={1.5} />
        </button>
      </div>

      {topology.bridgeNodes.length === 0 ? (
        <p className="text-xs font-sans text-white/65 py-2">
          No shared bridge entities detected under current filters.
        </p>
      ) : (
        <div className="space-y-1.5 max-h-64 overflow-y-auto pr-0.5">
          {topology.bridgeNodes.map((bridge) => (
            <button
              key={bridge.nodeId}
              type="button"
              onClick={() => onFocusBridge(bridge.nodeId)}
              className="w-full text-left p-2.5 rounded-xl bg-[#0d172a]/70 hover:bg-[#13213b]/85 border border-white/[0.08] flex items-center justify-between gap-2 transition-colors duration-200 cursor-pointer"
            >
              <div className="min-w-0">
                <p className="font-sans text-xs text-white font-medium truncate">
                  {bridge.label}
                </p>
                <p className="font-mono text-[10px] text-white/60 tabular-nums mt-0.5">
                  {bridge.type.toUpperCase()} · {bridge.connectedTargetCount} targets ·{' '}
                  {bridge.degree} links
                </p>
              </div>
              <Crosshair className="w-3.5 h-3.5 text-cyan-300 shrink-0" strokeWidth={1.5} />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
