import { describe, expect, it } from 'vitest';
import type { GraphEdge, GraphNode } from '@cadenze/shared';
import { computeRelationshipGraphLayout } from './relationship-graph-layout.helper';

describe('computeRelationshipGraphLayout', () => {
  it('places all nodes deterministically within viewport bounds', () => {
    const nodes: GraphNode[] = [
      { id: 'g1', type: 'goal', entityId: 'g1', label: 'Meta 1' },
      { id: 'h1', type: 'habit', entityId: 'h1', label: 'Hábito 1' },
      { id: 's1', type: 'state', entityId: 's1', label: 'Estado 1' },
    ];
    const edges: GraphEdge[] = [
      { id: 'e1', source: 'g1', target: 'h1', kind: 'goal_link' },
    ];

    const layoutA = computeRelationshipGraphLayout(nodes, edges);
    const layoutB = computeRelationshipGraphLayout(nodes, edges);

    expect(layoutA.size).toBe(3);
    for (const node of nodes) {
      const posA = layoutA.get(node.id)!;
      const posB = layoutB.get(node.id)!;
      expect(posA).toEqual(posB);
      expect(posA.x).toBeGreaterThanOrEqual(52);
      expect(posA.x).toBeLessThanOrEqual(848);
      expect(posA.y).toBeGreaterThanOrEqual(40);
      expect(posA.y).toBeLessThanOrEqual(490);
    }
  });
});
