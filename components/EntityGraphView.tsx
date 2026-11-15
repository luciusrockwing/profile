'use client';

import React, { useRef, useState, useMemo, useCallback } from 'react';
import {
  ZoomIn,
  ZoomOut,
  RotateCcw,
  X,
  Route,
  PinOff,
  Maximize2,
  Download,
} from 'lucide-react';
import { OsintTarget, GraphNode, TargetStatus } from '@/lib/osint-types';
import {
  buildEntityGraph,
  findShortestGraphPath,
  getEgoSubgraph,
  analyzeGraphTopology,
} from '@/lib/osint-engine';
import { AstryxButton } from './astryx/Button';
import { GraphCanvas, GraphCanvasHandle } from './graph/GraphCanvas';
import { GraphControlsBar } from './graph/GraphControlsBar';
import { TopologyRadarPanel } from './graph/TopologyRadarPanel';
import { GraphInspectorDrawer } from './graph/GraphInspectorDrawer';

interface EntityGraphViewProps {
  targets: OsintTarget[];
  onSelectTarget: (target: OsintTarget) => void;
  onAddNewTarget: () => void;
  onUpdateTarget?: (target: OsintTarget) => Promise<void>;
}

export function EntityGraphView({
  targets,
  onSelectTarget,
  onAddNewTarget,
  onUpdateTarget,
}: EntityGraphViewProps) {
  const canvasHandleRef = useRef<GraphCanvasHandle | null>(null);

  // Layer & status filters
  const [includeCompanies, setIncludeCompanies] = useState(true);
  const [includeGroups, setIncludeGroups] = useState(true);
  const [includeHandles, setIncludeHandles] = useState(true);
  const [includeTags, setIncludeTags] = useState(false);
  const [statusFilter, setStatusFilter] = useState<'all' | TargetStatus>('all');
  const [isSimulating, setIsSimulating] = useState(true);

  // Search, selection & ego isolation
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [egoDepth, setEgoDepth] = useState<'full' | 1 | 2>('full');
  const [showTopologyPanel, setShowTopologyPanel] = useState(false);

  // Pathfinder & pinned nodes
  const [pathSourceId, setPathSourceId] = useState<string | null>(null);
  const [pathTargetId, setPathTargetId] = useState<string | null>(null);
  const [isPickingPathTarget, setIsPickingPathTarget] = useState(false);
  const [pinnedNodeIds, setPinnedNodeIds] = useState<string[]>([]);
  const [zoomLevel, setZoomLevel] = useState(1);

  const filteredTargets = useMemo(() => {
    if (statusFilter === 'all') return targets;
    return targets.filter((t) => t.status === statusFilter);
  }, [targets, statusFilter]);

  const baseGraph = useMemo(() => {
    return buildEntityGraph(filteredTargets, {
      includeCompanies,
      includeGroups,
      includeHandles,
      includeTags,
    });
  }, [filteredTargets, includeCompanies, includeGroups, includeHandles, includeTags]);

  const rawGraph = useMemo(() => {
    if (!selectedNodeId || egoDepth === 'full') return baseGraph;
    const ego = getEgoSubgraph(baseGraph, selectedNodeId, egoDepth);
    return ego.nodes.length > 0 ? ego : baseGraph;
  }, [baseGraph, selectedNodeId, egoDepth]);

  const topology = useMemo(() => analyzeGraphTopology(baseGraph), [baseGraph]);

  const nodeLookup = useMemo(() => {
    const map = new Map<string, GraphNode>();
    for (const n of rawGraph.nodes) {
      map.set(n.id, n);
    }
    return map;
  }, [rawGraph.nodes]);

  const targetById = useMemo(() => {
    const map = new Map<string, OsintTarget>();
    for (const t of targets) {
      map.set(t.id, t);
    }
    return map;
  }, [targets]);

  const activePath = useMemo(() => {
    if (!pathSourceId || !pathTargetId) return null;
    return findShortestGraphPath(rawGraph, pathSourceId, pathTargetId);
  }, [rawGraph, pathSourceId, pathTargetId]);

  const pathHighlightData = useMemo(() => {
    if (!activePath) return null;
    const nodeIds = new Set(activePath.nodeIds);
    const edgeKeys = new Set<string>();
    for (const l of activePath.links) {
      edgeKeys.add(`${l.source}-->${l.target}::${l.label}`);
      edgeKeys.add(`${l.target}-->${l.source}::${l.label}`);
    }
    const segments: Array<{ fromId: string; toId: string }> = [];
    for (let i = 0; i < activePath.nodeIds.length - 1; i++) {
      segments.push({ fromId: activePath.nodeIds[i], toId: activePath.nodeIds[i + 1] });
    }
    return { nodeIds, edgeKeys, segments };
  }, [activePath]);

  const connectedNodeIds = useMemo(() => {
    if (!selectedNodeId) return null;
    const set = new Set<string>([selectedNodeId]);
    for (const link of rawGraph.links) {
      if (link.source === selectedNodeId) set.add(link.target);
      if (link.target === selectedNodeId) set.add(link.source);
    }
    return set;
  }, [selectedNodeId, rawGraph.links]);

  const selectedNode = useMemo(
    () => (selectedNodeId ? nodeLookup.get(selectedNodeId) || null : null),
    [selectedNodeId, nodeLookup]
  );

  const selectedTarget = useMemo(
    () => (selectedNode?.targetId ? targetById.get(selectedNode.targetId) || null : null),
    [selectedNode, targetById]
  );

  const availableTargetsToLink = useMemo(() => {
    if (!selectedTarget) return [];
    return targets.filter((t) => t.id !== selectedTarget.id);
  }, [targets, selectedTarget]);

  const connectedLinks = useMemo(() => {
    if (!selectedNodeId) return [];
    return rawGraph.links.filter(
      (l) => l.source === selectedNodeId || l.target === selectedNodeId
    );
  }, [selectedNodeId, rawGraph.links]);

  const selectOrPickNode = useCallback(
    (nodeId: string) => {
      if (isPickingPathTarget && pathSourceId) {
        setPathTargetId(nodeId);
        setIsPickingPathTarget(false);
      }
      setSelectedNodeId(nodeId);
    },
    [isPickingPathTarget, pathSourceId]
  );

  const focusOnNode = useCallback(
    (nodeId: string) => {
      selectOrPickNode(nodeId);
      canvasHandleRef.current?.focusNode(nodeId);
    },
    [selectOrPickNode]
  );

  const togglePinNode = useCallback((nodeId: string) => {
    setPinnedNodeIds((prev) =>
      prev.includes(nodeId) ? prev.filter((id) => id !== nodeId) : [...prev, nodeId]
    );
  }, []);

  const clearSelection = useCallback(() => {
    setSelectedNodeId(null);
    setEgoDepth('full');
  }, []);

  const clearPathfinder = useCallback(() => {
    setPathSourceId(null);
    setPathTargetId(null);
    setIsPickingPathTarget(false);
  }, []);

  return (
    <div className="relative w-full h-[calc(100vh-7rem)] md:h-[calc(100vh-4rem)] bg-[#070b14] overflow-hidden select-none flex flex-col">
      <GraphControlsBar
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        nodes={baseGraph.nodes}
        onPickSearchNode={(nodeId) => {
          if (egoDepth !== 'full') setEgoDepth('full');
          focusOnNode(nodeId);
          setSearchQuery('');
        }}
        statusFilter={statusFilter}
        onStatusFilterChange={setStatusFilter}
        includeCompanies={includeCompanies}
        onToggleCompanies={() => setIncludeCompanies((v) => !v)}
        includeGroups={includeGroups}
        onToggleGroups={() => setIncludeGroups((v) => !v)}
        includeHandles={includeHandles}
        onToggleHandles={() => setIncludeHandles((v) => !v)}
        includeTags={includeTags}
        onToggleTags={() => setIncludeTags((v) => !v)}
        showTopologyPanel={showTopologyPanel}
        onToggleTopologyPanel={() => setShowTopologyPanel((v) => !v)}
        bridgeCount={topology.bridgeNodes.length}
        isSimulating={isSimulating}
        onToggleSimulating={() => setIsSimulating((v) => !v)}
      />

      {/* Pathfinder Mode Banner */}
      {(isPickingPathTarget || (pathSourceId && pathTargetId)) && (
        <div className="absolute top-18 left-1/2 -translate-x-1/2 z-20 pointer-events-auto bg-[#0a0e18]/95 backdrop-blur-md border border-cyan-500/50 rounded-lg px-3 py-2 shadow-xl flex items-center space-x-3 text-xs font-mono max-w-[92vw]">
          <Route className="w-4 h-4 text-cyan-400 shrink-0" />
          {isPickingPathTarget ? (
            <span className="text-slate-200 truncate">
              Pathfinder: Select destination node on canvas or via search (from{' '}
              <span className="text-cyan-300 font-bold">
                {nodeLookup.get(pathSourceId || '')?.label || 'Entity'}
              </span>
              )
            </span>
          ) : activePath ? (
            <span className="text-slate-200 truncate tabular-nums">
              Shortest Path:{' '}
              <span className="text-cyan-300 font-bold">
                {nodeLookup.get(pathSourceId || '')?.label}
              </span>{' '}
              →{' '}
              <span className="text-cyan-300 font-bold">
                {nodeLookup.get(pathTargetId || '')?.label}
              </span>{' '}
              · {activePath.hopCount} {activePath.hopCount === 1 ? 'hop' : 'hops'}
            </span>
          ) : (
            <span className="text-amber-300 truncate">
              No connection path found under active filters
            </span>
          )}
          <button
            type="button"
            onClick={clearPathfinder}
            className="text-slate-400 hover:text-slate-100 p-0.5 rounded hover:bg-[#121d33] shrink-0"
            aria-label="Clear pathfinder"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Bridge & Cluster Topology Radar Panel */}
      {showTopologyPanel && (
        <TopologyRadarPanel
          topology={topology}
          onFocusBridge={(nodeId) => {
            if (egoDepth !== 'full') setEgoDepth('full');
            setShowTopologyPanel(false);
            focusOnNode(nodeId);
          }}
          onClose={() => setShowTopologyPanel(false)}
        />
      )}

      {/* Interactive Canvas */}
      <div className="flex-1 w-full h-full relative">
        <GraphCanvas
          ref={canvasHandleRef}
          graph={rawGraph}
          isSimulating={isSimulating}
          selectedNodeId={selectedNodeId}
          connectedNodeIds={connectedNodeIds}
          pathHighlightData={pathHighlightData}
          pinnedNodeIds={pinnedNodeIds}
          isPickingPathTarget={isPickingPathTarget}
          onSelectNode={selectOrPickNode}
          onClearSelection={clearSelection}
          onTogglePinNode={togglePinNode}
          onZoomChange={setZoomLevel}
        />

        {rawGraph.nodes.length === 0 && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <div className="pointer-events-auto bg-[#0a0e18]/95 border border-[#121d33] rounded-xl p-6 max-w-sm text-center font-mono space-y-3">
              <p className="text-sm text-slate-200 font-bold">No matching graph entities</p>
              <p className="text-xs text-slate-400">
                Adjust status or layer filters to display recorded targets and infrastructure.
              </p>
              <div className="flex items-center justify-center gap-2 pt-1">
                <AstryxButton
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setStatusFilter('all');
                    setIncludeCompanies(true);
                    setIncludeGroups(true);
                    setIncludeHandles(true);
                  }}
                >
                  Reset Filters
                </AstryxButton>
                <AstryxButton variant="primary" size="sm" onClick={onAddNewTarget}>
                  Add Target
                </AstryxButton>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Zoom, Fit, Pin & Snapshot Controls */}
      <div className="absolute bottom-4 left-16 z-20 flex items-center space-x-1 bg-[#070b14]/90 backdrop-blur-md border border-[#121d33] rounded-lg p-1.5 shadow-lg text-xs font-mono">
        <button
          type="button"
          onClick={() => canvasHandleRef.current?.zoomBy(1.2)}
          className="p-1.5 rounded hover:bg-[#121d33] text-slate-300 hover:text-cyan-400 transition-colors"
          title="Zoom In"
          aria-label="Zoom In"
        >
          <ZoomIn className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => canvasHandleRef.current?.zoomBy(0.8)}
          className="p-1.5 rounded hover:bg-[#121d33] text-slate-300 hover:text-cyan-400 transition-colors"
          title="Zoom Out"
          aria-label="Zoom Out"
        >
          <ZoomOut className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => canvasHandleRef.current?.fitToViewport()}
          className="p-1.5 rounded hover:bg-[#121d33] text-slate-300 hover:text-cyan-400 transition-colors"
          title="Fit All Nodes"
          aria-label="Fit All Nodes"
        >
          <Maximize2 className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => canvasHandleRef.current?.resetViewport()}
          className="p-1.5 rounded hover:bg-[#121d33] text-slate-300 hover:text-cyan-400 transition-colors"
          title="Reset View"
          aria-label="Reset View"
        >
          <RotateCcw className="w-4 h-4" />
        </button>
        <span className="text-[10px] text-slate-400 px-1.5 font-mono tabular-nums">
          {Math.round(zoomLevel * 100)}%
        </span>

        <div className="h-4 w-px bg-[#16233b] mx-0.5" />

        <button
          type="button"
          onClick={() => canvasHandleRef.current?.exportPng()}
          className="px-2 py-1 rounded hover:bg-[#121d33] text-slate-300 hover:text-cyan-400 transition-colors flex items-center space-x-1 whitespace-nowrap"
          title="Download PNG Snapshot"
        >
          <Download className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">PNG</span>
        </button>

        {pinnedNodeIds.length > 0 && (
          <button
            type="button"
            onClick={() => setPinnedNodeIds([])}
            className="px-2 py-1 rounded hover:bg-[#121d33] text-cyan-300 transition-colors flex items-center space-x-1 whitespace-nowrap tabular-nums"
            title="Release all pinned nodes"
          >
            <PinOff className="w-3.5 h-3.5" />
            <span>Unpin ({pinnedNodeIds.length})</span>
          </button>
        )}
      </div>

      {/* Legend */}
      <div className="absolute bottom-4 right-4 z-20 hidden md:flex items-center space-x-3 bg-[#070b14]/90 backdrop-blur-md border border-[#121d33] rounded-lg px-3 py-1.5 text-[11px] font-mono text-slate-400 tabular-nums">
        <span className="text-slate-500">
          {rawGraph.nodes.length} nodes · {rawGraph.links.length} links
        </span>
        <span className="text-slate-600">|</span>
        <div className="flex items-center space-x-1.5">
          <span className="w-2 h-2 rounded-full bg-emerald-400" />
          <span>Target</span>
        </div>
        <div className="flex items-center space-x-1.5">
          <span className="w-2 h-2 rounded-full bg-amber-400" />
          <span>Company</span>
        </div>
        <div className="flex items-center space-x-1.5">
          <span className="w-2 h-2 rounded-full bg-purple-400" />
          <span>Group</span>
        </div>
        <div className="flex items-center space-x-1.5">
          <span className="w-2 h-2 rounded-full bg-cyan-400" />
          <span>Slot/Handle</span>
        </div>
      </div>

      {/* Side Inspector Drawer */}
      <GraphInspectorDrawer
        selectedNode={selectedNode}
        selectedTarget={selectedTarget}
        availableTargetsToLink={availableTargetsToLink}
        connectedLinks={connectedLinks}
        nodeLookup={nodeLookup}
        degree={
          selectedNode ? (topology.nodeDegrees[selectedNode.id] ?? connectedLinks.length) : 0
        }
        isPinned={selectedNodeId ? pinnedNodeIds.includes(selectedNodeId) : false}
        egoDepth={egoDepth}
        onEgoDepthChange={setEgoDepth}
        isPickingPathTarget={isPickingPathTarget}
        pathSourceId={pathSourceId}
        pathTargetId={pathTargetId}
        activePath={activePath}
        onClose={clearSelection}
        onTogglePin={togglePinNode}
        onStartPathfinding={(sourceId) => {
          setPathSourceId(sourceId);
          setPathTargetId(null);
          setIsPickingPathTarget(true);
        }}
        onClearPathfinder={clearPathfinder}
        onFocusNode={focusOnNode}
        onSelectConnectedNode={selectOrPickNode}
        onOpenDossier={onSelectTarget}
        onAddNewTarget={onAddNewTarget}
        onUpdateTarget={onUpdateTarget}
      />
    </div>
  );
}
