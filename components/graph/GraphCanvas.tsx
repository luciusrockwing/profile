'use client';

import React, { useEffect, useImperativeHandle, useRef, forwardRef, useCallback } from 'react';
import { GraphData } from '@/lib/osint-types';
import {
  buildSimulationState,
  computeFitViewportTransform,
  hitTestNode,
  NODE_STYLE_MAP,
  SimGraphState,
  SimNode,
  stepForceSimulation,
  ViewportTransform,
} from '@/lib/graph/simulation';

export interface PathHighlightData {
  nodeIds: Set<string>;
  edgeKeys: Set<string>;
  segments: Array<{ fromId: string; toId: string }>;
}

export interface GraphCanvasHandle {
  resetViewport: () => void;
  fitToViewport: () => void;
  zoomBy: (factor: number) => void;
  focusNode: (nodeId: string) => void;
  exportPng: () => void;
}

interface GraphCanvasProps {
  graph: GraphData;
  isSimulating: boolean;
  selectedNodeId: string | null;
  connectedNodeIds: Set<string> | null;
  pathHighlightData: PathHighlightData | null;
  pinnedNodeIds: string[];
  isPickingPathTarget: boolean;
  onSelectNode: (nodeId: string) => void;
  onClearSelection: () => void;
  onTogglePinNode: (nodeId: string) => void;
  onZoomChange: (scale: number) => void;
}

export const GraphCanvas = forwardRef<GraphCanvasHandle, GraphCanvasProps>(
  function GraphCanvas(
    {
      graph,
      isSimulating,
      selectedNodeId,
      connectedNodeIds,
      pathHighlightData,
      pinnedNodeIds,
      isPickingPathTarget,
      onSelectNode,
      onClearSelection,
      onTogglePinNode,
      onZoomChange,
    },
    ref
  ) {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const containerRef = useRef<HTMLDivElement | null>(null);
    const sizeRef = useRef({ width: 1000, height: 700, dpr: 1 });
    const transformRef = useRef<ViewportTransform>({ x: 0, y: 0, scale: 1 });
    const simStateRef = useRef<SimGraphState>({
      nodes: [],
      links: [],
      nodeMap: new Map(),
    });
    const imageCacheRef = useRef<Map<string, HTMLImageElement>>(new Map());
    const animFrameRef = useRef<number | null>(null);
    const isSettledRef = useRef(false);
    const hasUserTransformedRef = useRef(false);
    const didInitialFitRef = useRef(false);
    const hoveredNodeIdRef = useRef<string | null>(null);

    const dragRef = useRef<{
      isDraggingCanvas: boolean;
      draggedNode: SimNode | null;
      startX: number;
      startY: number;
    }>({
      isDraggingCanvas: false,
      draggedNode: null,
      startX: 0,
      startY: 0,
    });
    const didDragRef = useRef(false);

    const isSimulatingRef = useRef(isSimulating);
    const selectedNodeIdRef = useRef(selectedNodeId);
    const connectedNodeIdsRef = useRef(connectedNodeIds);
    const pathHighlightRef = useRef(pathHighlightData);
    const pinnedNodeIdsRef = useRef<Set<string>>(new Set(pinnedNodeIds));
    const isPickingPathTargetRef = useRef(isPickingPathTarget);
    const onClearSelectionRef = useRef(onClearSelection);
    const onZoomChangeRef = useRef(onZoomChange);

    const drawFrame = useCallback(() => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const { width, height, dpr } = sizeRef.current;
      const { nodes, links, nodeMap } = simStateRef.current;
      const { x: tx, y: ty, scale } = transformRef.current;
      const activeSelectedId = selectedNodeIdRef.current;
      const activeHoveredId = hoveredNodeIdRef.current;
      const activeConnectedIds = connectedNodeIdsRef.current;
      const activePathData = pathHighlightRef.current;
      const pinnedSet = pinnedNodeIdsRef.current;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      ctx.save();
      ctx.translate(tx, ty);
      ctx.scale(scale, scale);

      // Subtle atmospheric grid over Midnight Weather gradient
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.03)';
      ctx.lineWidth = 1 / scale;
      const gridSize = 44;
      const startX = Math.floor(-tx / scale / gridSize) * gridSize;
      const endX = startX + width / scale + gridSize;
      const startY = Math.floor(-ty / scale / gridSize) * gridSize;
      const endY = startY + height / scale + gridSize;

      ctx.beginPath();
      for (let x = startX; x <= endX; x += gridSize) {
        ctx.moveTo(x, startY);
        ctx.lineTo(x, endY);
      }
      for (let y = startY; y <= endY; y += gridSize) {
        ctx.moveTo(startX, y);
        ctx.lineTo(endX, y);
      }
      ctx.stroke();

      // Render Links
      for (const link of links) {
        const s = link.sourceNode;
        const t = link.targetNode;
        if (!s || !t) continue;

        const edgeKey = `${link.source}-->${link.target}::${link.label}`;
        const isPathLink = activePathData ? activePathData.edgeKeys.has(edgeKey) : false;
        const isHoveredLink =
          activeHoveredId !== null && (s.id === activeHoveredId || t.id === activeHoveredId);
        const isHighlighted = activePathData
          ? isPathLink
          : !!(activeConnectedIds && activeConnectedIds.has(s.id) && activeConnectedIds.has(t.id)) ||
            isHoveredLink;
        const isDimmed = activePathData
          ? !isPathLink
          : !!(activeConnectedIds && !isHighlighted && !isHoveredLink);

        ctx.beginPath();
        ctx.moveTo(s.x, s.y);
        ctx.lineTo(t.x, t.y);

        if (isPathLink) {
          ctx.strokeStyle = '#22d3ee';
          ctx.lineWidth = 3;
        } else if (isHighlighted) {
          ctx.strokeStyle = '#38bdf8';
          ctx.lineWidth = 2.2;
        } else if (isDimmed) {
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
          ctx.lineWidth = 1;
        } else {
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
          ctx.lineWidth = 1.25;
        }
        ctx.stroke();

        const showEdgeLabel =
          isPathLink ||
          isHoveredLink ||
          (isHighlighted && activeSelectedId !== null);

        if (showEdgeLabel) {
          const midX = (s.x + t.x) / 2;
          const midY = (s.y + t.y) / 2 - 6;
          ctx.font = isPathLink ? 'bold 10px monospace' : '9px monospace';
          const textW = ctx.measureText(link.label).width;
          ctx.fillStyle = 'rgba(6, 11, 22, 0.88)';
          ctx.fillRect(midX - textW / 2 - 5, midY - 7, textW + 10, 14);
          ctx.fillStyle = isPathLink ? '#a5f3fc' : isHighlighted ? '#7dd3fc' : '#cbd5e1';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(link.label, midX, midY);
        }
      }

      // Render animated directional pulse dots along active shortest path
      if (activePathData && activePathData.segments.length > 0) {
        const tPulse = (performance.now() * 0.00085) % 1;
        for (const seg of activePathData.segments) {
          const fromNode = nodeMap.get(seg.fromId);
          const toNode = nodeMap.get(seg.toId);
          if (!fromNode || !toNode) continue;
          const px = fromNode.x + (toNode.x - fromNode.x) * tPulse;
          const py = fromNode.y + (toNode.y - fromNode.y) * tPulse;
          ctx.beginPath();
          ctx.arc(px, py, 4, 0, Math.PI * 2);
          ctx.fillStyle = '#a5f3fc';
          ctx.fill();
        }
      }

      // Render Nodes
      for (const n of nodes) {
        const isSelected = activeSelectedId === n.id;
        const isHovered = activeHoveredId === n.id;
        const isPathNode = activePathData ? activePathData.nodeIds.has(n.id) : false;
        const isConnected = activePathData
          ? isPathNode
          : !!(activeConnectedIds && activeConnectedIds.has(n.id));
        const isDimmed = activePathData
          ? !isPathNode
          : !!(activeConnectedIds && !isConnected && !isHovered);
        const isPinned = pinnedSet.has(n.id);

        ctx.save();
        ctx.translate(n.x, n.y);

        const r = n.radius;
        ctx.globalAlpha = isDimmed ? 0.24 : 1.0;

        if (isSelected || isConnected || isPathNode || isHovered) {
          ctx.beginPath();
          ctx.arc(0, 0, r + 6, 0, Math.PI * 2);
          ctx.strokeStyle = isPathNode
            ? '#22d3ee'
            : isSelected || isHovered
            ? '#38bdf8'
            : '#06b6d4';
          ctx.lineWidth = isSelected || isPathNode ? 2.5 : 1.5;
          if (!isPathNode && !isHovered) ctx.setLineDash([4, 3]);
          ctx.stroke();
          ctx.setLineDash([]);
        }

        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(9, 16, 31, 0.92)';
        ctx.fill();
        ctx.strokeStyle = isPathNode ? '#22d3ee' : n.color;
        ctx.lineWidth = isSelected || isPathNode ? 3 : 2;
        ctx.stroke();

        let avatarRendered = false;
        if (n.type === 'target' && n.avatarUrl) {
          const img = imageCacheRef.current.get(n.avatarUrl);
          if (img && img.complete && img.naturalWidth > 0) {
            ctx.save();
            ctx.beginPath();
            ctx.arc(0, 0, r - 3, 0, Math.PI * 2);
            ctx.clip();
            try {
              ctx.drawImage(img, -r + 3, -r + 3, (r - 3) * 2, (r - 3) * 2);
              avatarRendered = true;
            } catch {
              // ignore draw error
            }
            ctx.restore();
          }
        }

        if (!avatarRendered) {
          ctx.fillStyle = n.color;
          ctx.font = `bold ${r > 20 ? 11 : 9}px monospace`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          const symbol =
            n.type === 'target'
              ? n.label.slice(0, 2).toUpperCase()
              : NODE_STYLE_MAP[n.type]?.symbol || '#';
          ctx.fillText(symbol, 0, 0);
        }

        if (isPinned) {
          const px = r * 0.72;
          const py = -r * 0.72;
          ctx.save();
          ctx.translate(px, py);
          ctx.rotate(Math.PI / 4);
          ctx.fillStyle = '#06b6d4';
          ctx.strokeStyle = '#04070e';
          ctx.lineWidth = 1.5;
          ctx.fillRect(-4, -4, 8, 8);
          ctx.strokeRect(-4, -4, 8, 8);
          ctx.restore();
        }

        ctx.font = `${isSelected || isPathNode || isHovered ? '600 12px' : '500 11px'} system-ui, -apple-system, sans-serif`;
        const displayLabel =
          !isSelected && !isPathNode && !isHovered && n.label.length > 22
            ? `${n.label.slice(0, 20)}…`
            : n.label;
        const labelW = ctx.measureText(displayLabel).width;
        ctx.fillStyle = 'rgba(6, 11, 22, 0.84)';
        ctx.fillRect(-labelW / 2 - 6, r + 4, labelW + 12, n.type !== 'target' ? 27 : 16);

        ctx.fillStyle =
          isSelected || isPathNode || isHovered
            ? '#ffffff'
            : isConnected
            ? '#f8fafc'
            : isDimmed
            ? 'rgba(255, 255, 255, 0.45)'
            : 'rgba(255, 255, 255, 0.88)';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillText(displayLabel, 0, r + 6);

        if (n.type !== 'target') {
          ctx.font = '8px monospace';
          ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
          ctx.fillText(n.type.toUpperCase(), 0, r + 20);
        }

        ctx.restore();
      }

      ctx.restore();
    }, []);

    const scheduleFrame = useCallback(() => {
      if (animFrameRef.current !== null) return;

      const tick = () => {
        animFrameRef.current = null;
        let needsNextFrame = false;

        if (isSimulatingRef.current && !isSettledRef.current) {
          const res = stepForceSimulation(simStateRef.current, {
            draggedNodeId: dragRef.current.draggedNode?.id,
            pinnedNodeIds: pinnedNodeIdsRef.current,
          });
          isSettledRef.current = res.settled;
          if (!res.settled) {
            needsNextFrame = true;
          } else if (!didInitialFitRef.current && !hasUserTransformedRef.current) {
            didInitialFitRef.current = true;
            const { width, height } = sizeRef.current;
            const fitted = computeFitViewportTransform(simStateRef.current.nodes, width, height);
            transformRef.current = fitted;
            onZoomChangeRef.current(fitted.scale);
          }
        }

        if (dragRef.current.draggedNode || dragRef.current.isDraggingCanvas) {
          needsNextFrame = true;
        }

        const activePath = pathHighlightRef.current;
        if (activePath && activePath.segments.length > 0) {
          needsNextFrame = true;
        }

        drawFrame();

        if (needsNextFrame) {
          animFrameRef.current = requestAnimationFrame(tick);
        }
      };

      animFrameRef.current = requestAnimationFrame(tick);
    }, [drawFrame]);

    const wakeSimulation = useCallback(() => {
      isSettledRef.current = false;
      scheduleFrame();
    }, [scheduleFrame]);

    useEffect(() => {
      isSimulatingRef.current = isSimulating;
      if (isSimulating) {
        wakeSimulation();
      } else {
        scheduleFrame();
      }
    }, [isSimulating, wakeSimulation, scheduleFrame]);

    useEffect(() => {
      selectedNodeIdRef.current = selectedNodeId;
      scheduleFrame();
    }, [selectedNodeId, scheduleFrame]);

    useEffect(() => {
      connectedNodeIdsRef.current = connectedNodeIds;
      scheduleFrame();
    }, [connectedNodeIds, scheduleFrame]);

    useEffect(() => {
      pathHighlightRef.current = pathHighlightData;
      scheduleFrame();
    }, [pathHighlightData, scheduleFrame]);

    useEffect(() => {
      pinnedNodeIdsRef.current = new Set(pinnedNodeIds);
      scheduleFrame();
    }, [pinnedNodeIds, scheduleFrame]);

    useEffect(() => {
      isPickingPathTargetRef.current = isPickingPathTarget;
    }, [isPickingPathTarget]);

    useEffect(() => {
      onClearSelectionRef.current = onClearSelection;
    }, [onClearSelection]);

    useEffect(() => {
      onZoomChangeRef.current = onZoomChange;
    }, [onZoomChange]);

    useEffect(() => {
      for (const n of graph.nodes) {
        if (n.avatarUrl && !imageCacheRef.current.has(n.avatarUrl)) {
          const img = new Image();
          img.referrerPolicy = 'no-referrer';
          img.onload = () => scheduleFrame();
          img.src = n.avatarUrl;
          imageCacheRef.current.set(n.avatarUrl, img);
        }
      }

      simStateRef.current = buildSimulationState(graph, simStateRef.current.nodeMap);
      wakeSimulation();
    }, [graph, wakeSimulation, scheduleFrame]);

    const resetViewport = useCallback(() => {
      const { width, height } = sizeRef.current;
      const fitted = computeFitViewportTransform(simStateRef.current.nodes, width, height);
      transformRef.current = fitted;
      onZoomChangeRef.current(fitted.scale);
      scheduleFrame();
    }, [scheduleFrame]);

    const fitToViewport = useCallback(() => {
      const { width, height } = sizeRef.current;
      const next = computeFitViewportTransform(simStateRef.current.nodes, width, height);
      transformRef.current = next;
      onZoomChangeRef.current(next.scale);
      scheduleFrame();
    }, [scheduleFrame]);

    const zoomBy = useCallback(
      (factor: number) => {
        hasUserTransformedRef.current = true;
        const { width, height } = sizeRef.current;
        const { x, y, scale } = transformRef.current;
        const newScale = Math.max(0.3, Math.min(3, scale * factor));
        const centerX = width / 2;
        const centerY = height / 2;

        transformRef.current = {
          x: centerX - (centerX - x) * (newScale / scale),
          y: centerY - (centerY - y) * (newScale / scale),
          scale: newScale,
        };
        onZoomChangeRef.current(newScale);
        scheduleFrame();
      },
      [scheduleFrame]
    );

    const focusNode = useCallback(
      (nodeId: string) => {
        hasUserTransformedRef.current = true;
        const node = simStateRef.current.nodeMap.get(nodeId);
        if (!node) return;
        const { width, height } = sizeRef.current;
        transformRef.current = {
          x: width / 2 - node.x * 1.2,
          y: height / 2 - node.y * 1.2,
          scale: 1.2,
        };
        onZoomChangeRef.current(1.2);
        scheduleFrame();
      },
      [scheduleFrame]
    );

    const exportPng = useCallback(() => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const exportCanvas = document.createElement('canvas');
      exportCanvas.width = canvas.width;
      exportCanvas.height = canvas.height;
      const exportCtx = exportCanvas.getContext('2d');
      if (!exportCtx) return;

      const grad = exportCtx.createLinearGradient(0, 0, 0, exportCanvas.height);
      grad.addColorStop(0, '#0d172a');
      grad.addColorStop(0.45, '#080f1d');
      grad.addColorStop(1, '#04070e');
      exportCtx.fillStyle = grad;
      exportCtx.fillRect(0, 0, exportCanvas.width, exportCanvas.height);
      exportCtx.drawImage(canvas, 0, 0);

      const dataUrl = exportCanvas.toDataURL('image/png');
      const a = document.createElement('a');
      a.href = dataUrl;
      a.download = `specter-entity-graph-${new Date().toISOString().slice(0, 10)}.png`;
      a.click();
    }, []);

    useImperativeHandle(
      ref,
      () => ({
        resetViewport,
        fitToViewport,
        zoomBy,
        focusNode,
        exportPng,
      }),
      [resetViewport, fitToViewport, zoomBy, focusNode, exportPng]
    );

    useEffect(() => {
      const container = containerRef.current;
      const canvas = canvasRef.current;
      if (!container || !canvas) return;

      const applySize = (w: number, h: number) => {
        if (w <= 0 || h <= 0) return;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        sizeRef.current = { width: w, height: h, dpr };
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
        scheduleFrame();
      };

      const rect = container.getBoundingClientRect();
      applySize(rect.width, rect.height);
      resetViewport();

      const observer = new ResizeObserver((entries) => {
        for (const entry of entries) {
          const { width, height } = entry.contentRect;
          applySize(width, height);
        }
      });

      observer.observe(container);
      return () => {
        observer.disconnect();
        if (animFrameRef.current !== null) {
          cancelAnimationFrame(animFrameRef.current);
          animFrameRef.current = null;
        }
      };
    }, [resetViewport, scheduleFrame]);

    useEffect(() => {
      const handleMouseUp = () => {
        if (
          dragRef.current.isDraggingCanvas &&
          !didDragRef.current &&
          !isPickingPathTargetRef.current
        ) {
          onClearSelectionRef.current();
        }
        dragRef.current = {
          isDraggingCanvas: false,
          draggedNode: null,
          startX: 0,
          startY: 0,
        };
      };

      const canvas = canvasRef.current;
      const onWheel = (e: WheelEvent) => {
        e.preventDefault();
        if (!canvas) return;
        hasUserTransformedRef.current = true;
        const zoomFactor = e.deltaY < 0 ? 1.1 : 0.9;
        const rect = canvas.getBoundingClientRect();
        const mouseX = e.clientX - rect.left;
        const mouseY = e.clientY - rect.top;

        const { x, y, scale } = transformRef.current;
        const newScale = Math.max(0.3, Math.min(3, scale * zoomFactor));

        transformRef.current = {
          x: mouseX - (mouseX - x) * (newScale / scale),
          y: mouseY - (mouseY - y) * (newScale / scale),
          scale: newScale,
        };
        onZoomChangeRef.current(newScale);
        scheduleFrame();
      };

      window.addEventListener('mouseup', handleMouseUp);
      if (canvas) {
        canvas.addEventListener('wheel', onWheel, { passive: false });
      }
      return () => {
        window.removeEventListener('mouseup', handleMouseUp);
        if (canvas) {
          canvas.removeEventListener('wheel', onWheel);
        }
      };
    }, [onZoomChange, scheduleFrame]);

    const getCanvasCoords = (e: React.MouseEvent<HTMLCanvasElement>) => {
      const canvas = canvasRef.current;
      if (!canvas) return { x: 0, y: 0, rawX: 0, rawY: 0 };
      const rect = canvas.getBoundingClientRect();
      const clientX = e.clientX - rect.left;
      const clientY = e.clientY - rect.top;
      const { x: tx, y: ty, scale } = transformRef.current;
      return {
        x: (clientX - tx) / scale,
        y: (clientY - ty) / scale,
        rawX: clientX,
        rawY: clientY,
      };
    };

    const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
      const coords = getCanvasCoords(e);
      didDragRef.current = false;
      const clickedNode = hitTestNode(simStateRef.current.nodes, coords.x, coords.y);

      if (clickedNode) {
        dragRef.current = {
          isDraggingCanvas: false,
          draggedNode: clickedNode,
          startX: coords.x,
          startY: coords.y,
        };
        onSelectNode(clickedNode.id);
      } else {
        dragRef.current = {
          isDraggingCanvas: true,
          draggedNode: null,
          startX: coords.rawX,
          startY: coords.rawY,
        };
      }
    };

    const handleDoubleClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
      const coords = getCanvasCoords(e);
      const clickedNode = hitTestNode(simStateRef.current.nodes, coords.x, coords.y);
      if (clickedNode) {
        onTogglePinNode(clickedNode.id);
      }
    };

    const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
      if (dragRef.current.draggedNode) {
        didDragRef.current = true;
        const coords = getCanvasCoords(e);
        dragRef.current.draggedNode.x = coords.x;
        dragRef.current.draggedNode.y = coords.y;
        dragRef.current.draggedNode.vx = 0;
        dragRef.current.draggedNode.vy = 0;
        wakeSimulation();
      } else if (dragRef.current.isDraggingCanvas) {
        hasUserTransformedRef.current = true;
        const canvas = canvasRef.current;
        if (!canvas) return;
        const rect = canvas.getBoundingClientRect();
        const rawX = e.clientX - rect.left;
        const rawY = e.clientY - rect.top;
        const dx = rawX - dragRef.current.startX;
        const dy = rawY - dragRef.current.startY;
        if (Math.abs(dx) > 2 || Math.abs(dy) > 2) {
          didDragRef.current = true;
        }
        transformRef.current.x += dx;
        transformRef.current.y += dy;
        dragRef.current.startX = rawX;
        dragRef.current.startY = rawY;
        scheduleFrame();
      } else {
        const coords = getCanvasCoords(e);
        const hovered = hitTestNode(simStateRef.current.nodes, coords.x, coords.y);
        const nextHoverId = hovered?.id || null;
        const canvas = canvasRef.current;
        if (canvas) {
          canvas.style.cursor = nextHoverId ? 'pointer' : 'grab';
        }
        if (hoveredNodeIdRef.current !== nextHoverId) {
          hoveredNodeIdRef.current = nextHoverId;
          scheduleFrame();
        }
      }
    };

    const handleMouseLeave = () => {
      if (hoveredNodeIdRef.current !== null) {
        hoveredNodeIdRef.current = null;
        scheduleFrame();
      }
    };

    return (
      <div
        ref={containerRef}
        className="flex-1 w-full h-full relative"
      >
        <canvas
          ref={canvasRef}
          data-testid="entity-graph-canvas"
          onMouseDown={handleMouseDown}
          onDoubleClick={handleDoubleClick}
          onMouseMove={handleMouseMove}
          onMouseLeave={handleMouseLeave}
          className="w-full h-full block cursor-grab active:cursor-grabbing"
        />
      </div>
    );
  }
);
