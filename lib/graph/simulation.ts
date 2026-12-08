import { GraphData, GraphLink, GraphNode } from '../osint-types';

export interface SimNode extends GraphNode {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  color: string;
}

export interface SimLink extends GraphLink {
  sourceNode?: SimNode;
  targetNode?: SimNode;
}

export interface SimGraphState {
  nodes: SimNode[];
  links: SimLink[];
  nodeMap: Map<string, SimNode>;
}

export interface ViewportTransform {
  x: number;
  y: number;
  scale: number;
}

export const NODE_STYLE_MAP: Record<
  GraphNode['type'],
  { color: string; radius: number; symbol: string }
> = {
  target: { color: '#06b6d4', radius: 26, symbol: '' },
  company: { color: '#f59e0b', radius: 20, symbol: 'CO' },
  group: { color: '#a855f7', radius: 20, symbol: 'GR' },
  email: { color: '#10b981', radius: 16, symbol: 'EM' },
  handle: { color: '#06b6d4', radius: 16, symbol: '@' },
  tag: { color: '#94a3b8', radius: 14, symbol: '#' },
};

export function resolveNodeVisual(node: GraphNode): { radius: number; color: string } {
  if (node.type === 'target') {
    let color = '#06b6d4';
    if (node.status === 'active') color = '#10b981';
    else if (node.status === 'surveillance') color = '#f59e0b';
    else if (node.status === 'flagged') color = '#ef4444';
    return { radius: 26, color };
  }
  const style = NODE_STYLE_MAP[node.type];
  return { radius: style.radius, color: style.color };
}

export function buildSimulationState(
  graph: GraphData,
  existingMap?: Map<string, SimNode>
): SimGraphState {
  const width = 1000;
  const height = 700;
  const newNodes: SimNode[] = [];
  const newMap = new Map<string, SimNode>();

  graph.nodes.forEach((n, idx) => {
    const existing = existingMap?.get(n.id);
    const { radius, color } = resolveNodeVisual(n);
    const angle = (idx / Math.max(1, graph.nodes.length)) * Math.PI * 2;
    const dist = 160 + (idx % 3) * 80;

    const node: SimNode = {
      ...n,
      x: existing ? existing.x : width / 2 + Math.cos(angle) * dist,
      y: existing ? existing.y : height / 2 + Math.sin(angle) * dist,
      vx: existing ? existing.vx * 0.5 : (Math.random() - 0.5) * 2,
      vy: existing ? existing.vy * 0.5 : (Math.random() - 0.5) * 2,
      radius,
      color,
    };

    newNodes.push(node);
    newMap.set(n.id, node);
  });

  const newLinks: SimLink[] = graph.links.map((l) => ({
    ...l,
    sourceNode: newMap.get(l.source),
    targetNode: newMap.get(l.target),
  }));

  return {
    nodes: newNodes,
    links: newLinks,
    nodeMap: newMap,
  };
}

const REPULSION_CUTOFF_SQ = 420 * 420;
const SLEEP_VELOCITY_THRESHOLD = 0.12;

/**
 * Advances the force-directed layout by one tick.
 * Returns total kinetic motion so the canvas loop can sleep once settled.
 */
export function stepForceSimulation(
  state: SimGraphState,
  options: {
    draggedNodeId?: string | null;
    pinnedNodeIds?: Set<string>;
  } = {}
): { maxSpeed: number; settled: boolean } {
  const { nodes, links } = state;
  if (nodes.length === 0) return { maxSpeed: 0, settled: true };

  const k = 0.032;
  const rep = 4000;
  const damping = 0.78;
  const centerGravity = 0.0014;
  const centerX = 500;
  const centerY = 350;
  const desiredDist = 205;

  for (let i = 0; i < nodes.length; i++) {
    const n1 = nodes[i];
    for (let j = i + 1; j < nodes.length; j++) {
      const n2 = nodes[j];
      const dx = n2.x - n1.x;
      const dy = n2.y - n1.y;
      const distSq = dx * dx + dy * dy || 1;

      if (distSq < REPULSION_CUTOFF_SQ) {
        const dist = Math.sqrt(distSq);
        const minClearance = n1.radius + n2.radius + 68;
        const collisionBoost = dist < minClearance ? (minClearance - dist) * 0.1 : 0;
        const force = rep / distSq + collisionBoost;
        const fx = (dx / dist) * force;
        const fy = (dy / dist) * force;
        n1.vx -= fx;
        n1.vy -= fy;
        n2.vx += fx;
        n2.vy += fy;
      }
    }

    n1.vx += (centerX - n1.x) * centerGravity;
    n1.vy += (centerY - n1.y) * centerGravity;
  }

  for (const link of links) {
    const s = link.sourceNode;
    const t = link.targetNode;
    if (!s || !t) continue;

    const dx = t.x - s.x;
    const dy = t.y - s.y;
    const dist = Math.sqrt(dx * dx + dy * dy) || 1;
    const force = (dist - desiredDist) * k;
    const fx = (dx / dist) * force;
    const fy = (dy / dist) * force;

    s.vx += fx;
    s.vy += fy;
    t.vx -= fx;
    t.vy -= fy;
  }

  let maxSpeed = 0;
  for (const n of nodes) {
    if (options.draggedNodeId === n.id || options.pinnedNodeIds?.has(n.id)) {
      n.vx = 0;
      n.vy = 0;
      continue;
    }
    n.vx *= damping;
    n.vy *= damping;
    if (Math.abs(n.vx) < 0.01) n.vx = 0;
    if (Math.abs(n.vy) < 0.01) n.vy = 0;
    n.x += n.vx;
    n.y += n.vy;

    const speed = Math.abs(n.vx) + Math.abs(n.vy);
    if (speed > maxSpeed) maxSpeed = speed;
  }

  return {
    maxSpeed,
    settled: maxSpeed < SLEEP_VELOCITY_THRESHOLD,
  };
}

export function computeFitViewportTransform(
  nodes: SimNode[],
  viewportWidth: number,
  viewportHeight: number
): ViewportTransform {
  if (nodes.length === 0) {
    const scale = 0.95;
    return {
      x: viewportWidth / 2 - 500 * scale,
      y: viewportHeight / 2 - 350 * scale,
      scale,
    };
  }

  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;

  for (const n of nodes) {
    minX = Math.min(minX, n.x - n.radius - 26);
    maxX = Math.max(maxX, n.x + n.radius + 26);
    minY = Math.min(minY, n.y - n.radius - 26);
    maxY = Math.max(maxY, n.y + n.radius + 26);
  }

  const boxW = Math.max(120, maxX - minX);
  const boxH = Math.max(120, maxY - minY);
  const padding = Math.min(52, Math.max(20, Math.min(viewportWidth, viewportHeight) * 0.07));
  const scaleX = (viewportWidth - padding * 2) / boxW;
  const scaleY = (viewportHeight - padding * 2) / boxH;
  const newScale = Math.max(0.32, Math.min(1.6, Math.min(scaleX, scaleY)));
  const centerX = (minX + maxX) / 2;
  const centerY = (minY + maxY) / 2;

  return {
    x: viewportWidth / 2 - centerX * newScale,
    y: viewportHeight / 2 - centerY * newScale,
    scale: newScale,
  };
}

export function hitTestNode(nodes: SimNode[], x: number, y: number): SimNode | null {
  for (let i = nodes.length - 1; i >= 0; i--) {
    const n = nodes[i];
    const dx = x - n.x;
    const dy = y - n.y;
    if (dx * dx + dy * dy <= (n.radius + 5) * (n.radius + 5)) {
      return n;
    }
  }
  return null;
}
