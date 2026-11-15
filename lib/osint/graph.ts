import {
  BridgeNodeSummary,
  GraphData,
  GraphLink,
  GraphNode,
  GraphPathResult,
  GraphTopologySummary,
  OsintTarget,
} from '../osint-types';

export interface GraphBuildOptions {
  includeCompanies?: boolean;
  includeGroups?: boolean;
  includeHandles?: boolean;
  includeTags?: boolean;
}

/**
 * Builds nodes and links graph from targets, mapping relationships,
 * companies, syndicates, and shared social handles into an interconnected graph.
 */
export function buildEntityGraph(
  targets: OsintTarget[],
  options: GraphBuildOptions = {
    includeCompanies: true,
    includeGroups: true,
    includeHandles: true,
    includeTags: false,
  }
): GraphData {
  const nodesMap = new Map<string, GraphNode>();
  const links: GraphLink[] = [];
  const addedLinks = new Set<string>();

  const addLink = (source: string, target: string, label: string, type: GraphLink['type']) => {
    if (source === target) return;
    const key = `${source}-->${target}::${label}`;
    const reverseKey = `${target}-->${source}::${label}`;
    if (!addedLinks.has(key) && !addedLinks.has(reverseKey)) {
      addedLinks.add(key);
      links.push({ source, target, label, type });
    }
  };

  for (const t of targets) {
    const nodeId = `target_${t.id}`;
    nodesMap.set(nodeId, {
      id: nodeId,
      label: t.alias,
      type: 'target',
      targetId: t.id,
      status: t.status,
      priority: t.priority,
      avatarUrl: t.avatarUrl,
      details: `${t.category.toUpperCase()} • ${t.organization || 'Independent'}`,
    });
  }

  for (const t of targets) {
    const targetNodeId = `target_${t.id}`;

    const trimmedOrg = t.organization?.trim();
    if (trimmedOrg && options.includeGroups) {
      const orgId = `org_${trimmedOrg.toLowerCase().replace(/[^a-z0-9]/g, '_')}`;
      if (!nodesMap.has(orgId)) {
        nodesMap.set(orgId, {
          id: orgId,
          label: trimmedOrg,
          type: 'group',
          details: 'Organization / Syndicate',
        });
      }
      addLink(targetNodeId, orgId, 'Operates within', 'membership');
    }

    if (options.includeCompanies) {
      for (const comp of t.companies) {
        if (!comp.trim()) continue;
        const compId = `comp_${comp.toLowerCase().replace(/[^a-z0-9]/g, '_')}`;
        if (!nodesMap.has(compId)) {
          nodesMap.set(compId, {
            id: compId,
            label: comp,
            type: 'company',
            details: 'Corporate Entity',
          });
        }
        addLink(targetNodeId, compId, 'Affiliated with', 'affiliation');
      }
    }

    if (options.includeGroups) {
      for (const grp of t.groups) {
        if (!grp.trim()) continue;
        const grpId = `grp_${grp.toLowerCase().replace(/[^a-z0-9]/g, '_')}`;
        if (!nodesMap.has(grpId)) {
          nodesMap.set(grpId, {
            id: grpId,
            label: grp,
            type: 'group',
            details: 'Working Group / Cell',
          });
        }
        addLink(targetNodeId, grpId, 'Member of', 'membership');
      }
    }

    if (options.includeHandles) {
      for (const h of t.handles) {
        if (!h.value.trim()) continue;
        const cleanVal = h.value.trim().toLowerCase().replace(/^@/, '');
        const isEmail = h.platform === 'email';
        const handleNodeId = `hnd_${h.platform}_${cleanVal.replace(/[^a-z0-9]/g, '_')}`;

        if (!nodesMap.has(handleNodeId)) {
          let displayVal = h.value;
          if (displayVal.length > 22) {
            displayVal = `${displayVal.slice(0, 10)}...${displayVal.slice(-6)}`;
          }
          const platformLabel =
            h.platform === 'custom' ? h.customLabel || 'Account' : h.platform.toUpperCase();
          nodesMap.set(handleNodeId, {
            id: handleNodeId,
            label: `${platformLabel}: ${displayVal}`,
            type: isEmail ? 'email' : 'handle',
            details: `${h.verified} • ${h.value}`,
          });
        }
        addLink(
          targetNodeId,
          handleNodeId,
          h.verified === 'verified' ? 'Confirmed handle' : 'Associated account',
          'social'
        );
      }
    }

    if (options.includeTags) {
      for (const tag of t.tags) {
        if (!tag.trim()) continue;
        const cleanTag = tag.trim().toLowerCase();
        const tagNodeId = `tag_${cleanTag.replace(/[^a-z0-9]/g, '_')}`;
        if (!nodesMap.has(tagNodeId)) {
          nodesMap.set(tagNodeId, {
            id: tagNodeId,
            label: cleanTag.startsWith('#') ? cleanTag : `#${cleanTag}`,
            type: 'tag',
            details: 'Classification Tag',
          });
        }
        addLink(targetNodeId, tagNodeId, 'Tagged', 'tag');
      }
    }

    for (const rel of t.relationships) {
      const destNodeId = `target_${rel.targetId}`;
      if (nodesMap.has(destNodeId)) {
        const readableType = rel.relationshipType.replace(/_/g, ' ');
        addLink(targetNodeId, destNodeId, readableType, 'relationship');
      }
    }
  }

  return {
    nodes: Array.from(nodesMap.values()),
    links,
  };
}

function buildUndirectedAdjacency(
  graph: GraphData
): Map<string, Array<{ neighborId: string; link: GraphLink }>> {
  const adjacency = new Map<string, Array<{ neighborId: string; link: GraphLink }>>();
  for (const node of graph.nodes) {
    adjacency.set(node.id, []);
  }
  for (const link of graph.links) {
    if (!adjacency.has(link.source) || !adjacency.has(link.target)) continue;
    adjacency.get(link.source)!.push({ neighborId: link.target, link });
    adjacency.get(link.target)!.push({ neighborId: link.source, link });
  }
  return adjacency;
}

/**
 * Finds the unweighted shortest path between two graph nodes via BFS.
 * Returns null if either node is missing or no path exists.
 */
export function findShortestGraphPath(
  graph: GraphData,
  sourceId: string,
  targetId: string
): GraphPathResult | null {
  const adjacency = buildUndirectedAdjacency(graph);
  if (!adjacency.has(sourceId) || !adjacency.has(targetId)) {
    return null;
  }

  if (sourceId === targetId) {
    return {
      nodeIds: [sourceId],
      links: [],
      hopCount: 0,
    };
  }

  const visited = new Set<string>([sourceId]);
  const parent = new Map<string, { prevId: string; link: GraphLink }>();
  const queue: string[] = [sourceId];
  let head = 0;

  while (head < queue.length) {
    const current = queue[head++];
    if (current === targetId) break;

    const neighbors = adjacency.get(current) || [];
    for (const edge of neighbors) {
      if (visited.has(edge.neighborId)) continue;
      visited.add(edge.neighborId);
      parent.set(edge.neighborId, { prevId: current, link: edge.link });
      queue.push(edge.neighborId);
    }
  }

  if (!parent.has(targetId)) {
    return null;
  }

  const nodeIds: string[] = [];
  const links: GraphLink[] = [];
  let cursor: string | undefined = targetId;

  while (cursor) {
    nodeIds.push(cursor);
    const step = parent.get(cursor);
    if (!step) break;
    links.push(step.link);
    cursor = step.prevId;
  }

  nodeIds.reverse();
  links.reverse();

  return {
    nodeIds,
    links,
    hopCount: links.length,
  };
}

/**
 * Extracts a k-hop (1 or 2) ego neighborhood subgraph centered on a node.
 */
export function getEgoSubgraph(graph: GraphData, centerNodeId: string, depth: 1 | 2): GraphData {
  const adjacency = buildUndirectedAdjacency(graph);
  if (!adjacency.has(centerNodeId)) {
    return { nodes: [], links: [] };
  }

  const visited = new Set<string>([centerNodeId]);
  const queue: Array<{ id: string; dist: number }> = [{ id: centerNodeId, dist: 0 }];
  let head = 0;

  while (head < queue.length) {
    const { id, dist } = queue[head++];
    if (dist >= depth) continue;

    const neighbors = adjacency.get(id) || [];
    for (const edge of neighbors) {
      if (visited.has(edge.neighborId)) continue;
      visited.add(edge.neighborId);
      queue.push({ id: edge.neighborId, dist: dist + 1 });
    }
  }

  return {
    nodes: graph.nodes.filter((n) => visited.has(n.id)),
    links: graph.links.filter((l) => visited.has(l.source) && visited.has(l.target)),
  };
}

/**
 * Computes cluster count, isolated nodes, node degrees, and bridge entities
 * that connect 2 or more distinct target nodes.
 */
export function analyzeGraphTopology(graph: GraphData): GraphTopologySummary {
  const adjacency = buildUndirectedAdjacency(graph);
  const nodeMap = new Map<string, GraphNode>();
  for (const node of graph.nodes) {
    nodeMap.set(node.id, node);
  }

  const nodeDegrees: Record<string, number> = {};
  const isolatedNodeIds: string[] = [];
  const bridgeNodes: BridgeNodeSummary[] = [];

  for (const node of graph.nodes) {
    const edges = adjacency.get(node.id) || [];
    const degree = edges.length;
    nodeDegrees[node.id] = degree;
    if (degree === 0) {
      isolatedNodeIds.push(node.id);
    }

    const connectedTargetSet = new Set<string>();
    for (const edge of edges) {
      const neighbor = nodeMap.get(edge.neighborId);
      if (neighbor?.type === 'target' && neighbor.id !== node.id) {
        connectedTargetSet.add(neighbor.id);
      }
    }

    if (connectedTargetSet.size >= 2) {
      bridgeNodes.push({
        nodeId: node.id,
        label: node.label,
        type: node.type,
        connectedTargetCount: connectedTargetSet.size,
        connectedTargetIds: Array.from(connectedTargetSet),
        degree,
      });
    }
  }

  bridgeNodes.sort((a, b) => {
    if (b.connectedTargetCount !== a.connectedTargetCount) {
      return b.connectedTargetCount - a.connectedTargetCount;
    }
    if (b.degree !== a.degree) {
      return b.degree - a.degree;
    }
    return a.label.localeCompare(b.label);
  });

  const visited = new Set<string>();
  let clusterCount = 0;

  for (const node of graph.nodes) {
    if (visited.has(node.id)) continue;
    clusterCount += 1;
    const queue: string[] = [node.id];
    visited.add(node.id);
    let head = 0;
    while (head < queue.length) {
      const current = queue[head++];
      for (const edge of adjacency.get(current) || []) {
        if (!visited.has(edge.neighborId)) {
          visited.add(edge.neighborId);
          queue.push(edge.neighborId);
        }
      }
    }
  }

  return {
    clusterCount,
    isolatedNodeIds,
    bridgeNodes,
    nodeDegrees,
  };
}
