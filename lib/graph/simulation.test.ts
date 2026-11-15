import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildSimulationState,
  computeFitViewportTransform,
  hitTestNode,
  stepForceSimulation,
} from './simulation';
import { GraphData } from '../osint-types';

const sampleGraph: GraphData = {
  nodes: [
    { id: 't1', label: 'Alpha', type: 'target', status: 'active', priority: 'high' },
    { id: 't2', label: 'Beta', type: 'target', status: 'flagged', priority: 'critical' },
    { id: 'c1', label: 'Apex Corp', type: 'company' },
  ],
  links: [
    { source: 't1', target: 'c1', label: 'Affiliated with', type: 'affiliation' },
    { source: 't2', target: 'c1', label: 'Affiliated with', type: 'affiliation' },
  ],
};

test('buildSimulationState assigns deterministic radii, colors, and preserves existing positions', () => {
  const state1 = buildSimulationState(sampleGraph);
  assert.equal(state1.nodes.length, 3);
  assert.equal(state1.links.length, 2);

  const t1 = state1.nodeMap.get('t1');
  const t2 = state1.nodeMap.get('t2');
  const c1 = state1.nodeMap.get('c1');
  assert.ok(t1 && t2 && c1);
  assert.equal(t1.color, '#10b981');
  assert.equal(t2.color, '#ef4444');
  assert.equal(c1.color, '#f59e0b');
  assert.equal(t1.radius, 26);
  assert.equal(c1.radius, 20);

  t1.x = 123;
  t1.y = 456;
  const state2 = buildSimulationState(sampleGraph, state1.nodeMap);
  assert.equal(state2.nodeMap.get('t1')?.x, 123);
  assert.equal(state2.nodeMap.get('t1')?.y, 456);
});

test('stepForceSimulation converges to settled state and respects pinned nodes', () => {
  const state = buildSimulationState(sampleGraph);
  const pinned = new Set(['t1']);
  const pinnedStartX = state.nodeMap.get('t1')!.x;
  const pinnedStartY = state.nodeMap.get('t1')!.y;

  let settled = false;
  for (let i = 0; i < 600; i++) {
    const res = stepForceSimulation(state, { pinnedNodeIds: pinned });
    if (res.settled) {
      settled = true;
      break;
    }
  }

  assert.equal(settled, true);
  assert.equal(state.nodeMap.get('t1')?.x, pinnedStartX);
  assert.equal(state.nodeMap.get('t1')?.y, pinnedStartY);
});

test('hitTestNode picks topmost matching node within radius', () => {
  const state = buildSimulationState(sampleGraph);
  const target = state.nodes[0];
  target.x = 200;
  target.y = 300;
  state.nodes[1].x = 600;
  state.nodes[1].y = 600;
  state.nodes[2].x = 800;
  state.nodes[2].y = 800;

  assert.equal(hitTestNode(state.nodes, 205, 305)?.id, target.id);
  assert.equal(hitTestNode(state.nodes, 0, 0), null);
});

test('computeFitViewportTransform fits nodes into bounded viewport', () => {
  const state = buildSimulationState(sampleGraph);
  const vp = computeFitViewportTransform(state.nodes, 1200, 800);
  assert.ok(vp.scale >= 0.3 && vp.scale <= 1.6);
  assert.equal(Number.isFinite(vp.x), true);
  assert.equal(Number.isFinite(vp.y), true);
});
