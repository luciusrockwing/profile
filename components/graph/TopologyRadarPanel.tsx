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
    <div className="absolute top-16 right-4 z-25 w-80 bg-[#0a0e18]/95 backdrop-blur-md border border-[#121d33] rounded-xl p-3.5 shadow-2xl font-mono">
      <div className="flex items-center justify-between pb-2.5 mb-2.5 border-b border-[#121d33]">
        <div>
          <h3 className="text-xs font-bold text-slate-100">Topology Radar</h3>
          <p className="text-[11px] text-slate-400 tabular-nums">
            {topology.clusterCount} {topology.clusterCount === 1 ? 'cluster' : 'clusters'} ·{' '}
            {topology.bridgeNodes.length} bridges · {topology.isolatedNodeIds.length} isolated
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="text-slate-400 hover:text-slate-200 p-1 rounded hover:bg-[#121d33]"
          aria-label="Close topology panel"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      {topology.bridgeNodes.length === 0 ? (
        <p className="text-xs text-slate-500 py-2">
          No shared bridge entities detected under current filters.
        </p>
      ) : (
        <div className="space-y-1.5 max-h-64 overflow-y-auto pr-0.5">
          {topology.bridgeNodes.map((bridge) => (
            <button
              key={bridge.nodeId}
              type="button"
              onClick={() => onFocusBridge(bridge.nodeId)}
              className="w-full text-left p-2 rounded-md bg-[#070b14] hover:bg-[#0e1626] border border-[#121d33] flex items-center justify-between gap-2 transition-colors"
            >
              <div className="min-w-0">
                <p className="text-xs text-slate-100 font-medium truncate">{bridge.label}</p>
                <p className="text-[10px] text-slate-400 tabular-nums">
                  {bridge.type.toUpperCase()} · {bridge.connectedTargetCount} targets ·{' '}
                  {bridge.degree} links
                </p>
              </div>
              <Crosshair className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
