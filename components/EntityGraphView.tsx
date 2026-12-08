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

  const [includeCompanies, setIncludeCompanies] = useState(true);
  const [includeGroups, setIncludeGroups] = useState(true);
  const [includeHandles, setIncludeHandles] = useState(true);
  const [includeTags, setIncludeTags] = useState(false);
  const [statusFilter, setStatusFilter] = useState<'all' | TargetStatus>('all');
  const [isSimulating, setIsSimulating] = useState(true);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [egoDepth, setEgoDepth] = useState<'full' | 1 | 2>('full');
  const [showTopologyPanel, setShowTopologyPanel] = useState(false);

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
      setShowTopologyPanel(false);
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
    <div className="relative w-full h-[calc(100vh-3.5rem)] bg-transparent overflow-hidden select-none flex flex-col">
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

      {/* Interactive Canvas Stage */}
      <div className="flex-1 w-full relative overflow-hidden">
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

        {/* Pathfinder Mode Banner */}
        {(isPickingPathTarget || (pathSourceId && pathTargetId)) && (
          <div className="absolute top-3 left-1/2 -translate-x-1/2 z-20 pointer-events-auto bg-[#09101f]/90 backdrop-blur-xl border border-cyan-400/40 rounded-2xl px-3.5 py-2 shadow-xl flex items-center gap-2.5 text-xs font-sans max-w-[92vw]">
            <Route className="w-4 h-4 text-cyan-300 shrink-0" strokeWidth={1.5} />
            {isPickingPathTarget ? (
              <span className="text-white/90 truncate">
                Select destination node on canvas or via search (from{' '}
                <span className="text-cyan-300 font-semibold">
                  {nodeLookup.get(pathSourceId || '')?.label || 'Entity'}
                </span>
                )
              </span>
            ) : activePath ? (
              <span className="text-white/90 truncate tabular-nums">
                Path:{' '}
                <span className="text-cyan-300 font-semibold">
                  {nodeLookup.get(pathSourceId || '')?.label}
                </span>{' '}
                →{' '}
                <span className="text-cyan-300 font-semibold">
                  {nodeLookup.get(pathTargetId || '')?.label}
                </span>{' '}
                <span className="font-mono text-white/65">
                  · {activePath.hopCount} {activePath.hopCount === 1 ? 'hop' : 'hops'}
                </span>
              </span>
            ) : (
              <span className="text-amber-200 truncate">
                No connection path found under active filters
              </span>
            )}
            <button
              type="button"
              onClick={clearPathfinder}
              className="text-white/70 hover:text-white p-1 rounded-full hover:bg-white/10 shrink-0 cursor-pointer"
              aria-label="Clear pathfinder"
            >
              <X className="w-3.5 h-3.5" strokeWidth={1.5} />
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

        {rawGraph.nodes.length === 0 && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none p-4">
            <div className="pointer-events-auto bg-[#09101f]/90 backdrop-blur-xl border border-white/10 rounded-[20px] p-6 max-w-sm text-center space-y-3 shadow-2xl">
              <p className="font-sans text-sm text-white font-semibold">No matching graph entities</p>
              <p className="font-sans text-xs text-white/70 leading-relaxed">
                Adjust status or layer filters to display recorded targets and infrastructure.
              </p>
              <div className="flex items-center justify-center gap-2 pt-1">
                <AstryxButton
                  variant="secondary"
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

        {/* Centered Bottom Floating Glass Pill Dock */}
        <div
          aria-label="Graph viewport controls"
          className="absolute bottom-3 sm:bottom-4 left-1/2 -translate-x-1/2 z-20 max-w-[calc(100vw-1.5rem)] overflow-x-auto no-scrollbar flex items-center gap-0.5 sm:gap-1 bg-[#09101f]/86 backdrop-blur-xl border border-white/12 rounded-full px-2 py-1 shadow-2xl text-xs"
        >
          <button
            type="button"
            onClick={() => canvasHandleRef.current?.zoomBy(1.2)}
            className="p-1.5 min-w-[32px] min-h-[32px] flex items-center justify-center rounded-full hover:bg-white/[0.12] text-white/75 hover:text-white transition-colors shrink-0 cursor-pointer"
            title="Zoom In"
            aria-label="Zoom In"
          >
            <ZoomIn className="w-4 h-4" strokeWidth={1.5} />
          </button>
          <button
            type="button"
            onClick={() => canvasHandleRef.current?.zoomBy(0.8)}
            className="p-1.5 min-w-[32px] min-h-[32px] flex items-center justify-center rounded-full hover:bg-white/[0.12] text-white/75 hover:text-white transition-colors shrink-0 cursor-pointer"
            title="Zoom Out"
            aria-label="Zoom Out"
          >
            <ZoomOut className="w-4 h-4" strokeWidth={1.5} />
          </button>
          <button
            type="button"
            onClick={() => canvasHandleRef.current?.fitToViewport()}
            className="p-1.5 min-w-[32px] min-h-[32px] flex items-center justify-center rounded-full hover:bg-white/[0.12] text-white/75 hover:text-white transition-colors shrink-0 cursor-pointer"
            title="Fit All Nodes"
            aria-label="Fit All Nodes"
          >
            <Maximize2 className="w-4 h-4" strokeWidth={1.5} />
          </button>
          <button
            type="button"
            onClick={() => canvasHandleRef.current?.resetViewport()}
            className="p-1.5 min-w-[32px] min-h-[32px] flex items-center justify-center rounded-full hover:bg-white/[0.12] text-white/75 hover:text-white transition-colors shrink-0 cursor-pointer"
            title="Reset View"
            aria-label="Reset View"
          >
            <RotateCcw className="w-4 h-4" strokeWidth={1.5} />
          </button>
          <span className="text-[11px] text-white/80 px-1.5 font-mono tabular-nums shrink-0">
            {Math.round(zoomLevel * 100)}%
          </span>

          <div className="h-4 w-px bg-white/15 mx-0.5 shrink-0" />

          <button
            type="button"
            onClick={() => canvasHandleRef.current?.exportPng()}
            className="px-2.5 min-h-[32px] rounded-full hover:bg-white/[0.12] text-white/85 hover:text-white transition-colors flex items-center gap-1.5 whitespace-nowrap font-sans font-medium shrink-0 cursor-pointer"
            title="Download PNG Snapshot"
            aria-label="Download PNG Snapshot"
          >
            <Download className="w-3.5 h-3.5 text-white/75" strokeWidth={1.5} />
            <span className="hidden sm:inline">PNG</span>
          </button>

          {pinnedNodeIds.length > 0 && (
            <button
              type="button"
              onClick={() => setPinnedNodeIds([])}
              className="px-2.5 min-h-[32px] rounded-full hover:bg-white/[0.12] text-cyan-200 transition-colors flex items-center gap-1.5 whitespace-nowrap font-sans font-medium tabular-nums shrink-0 cursor-pointer"
              title="Release all pinned nodes"
            >
              <PinOff className="w-3.5 h-3.5" strokeWidth={1.5} />
              <span>Unpin ({pinnedNodeIds.length})</span>
            </button>
          )}
        </div>

        {/* Glass Legend Chip Overlay */}
        {!selectedNode && (
          <div className="absolute bottom-4 right-4 z-20 hidden xl:flex items-center gap-3 bg-[#09101f]/82 backdrop-blur-xl border border-white/12 rounded-full px-3.5 py-2 text-xs font-sans text-white/85 shadow-xl">
            <span className="font-mono text-[11px] text-white/65 tabular-nums">
              {rawGraph.nodes.length} nodes · {rawGraph.links.length} links
            </span>
            <span className="text-white/25">|</span>
            <div className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-400" />
              <span>Target</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-amber-400" />
              <span>Company</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-purple-400" />
              <span>Group</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-cyan-400" />
              <span>Handle</span>
            </div>
          </div>
        )}

        {/* Side Inspector Sheet Drawer */}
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
    </div>
  );
}
