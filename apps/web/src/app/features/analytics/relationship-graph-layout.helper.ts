import type { GraphEdge, GraphNode } from '@cadenze/shared';

export interface GraphNodePosition {
  x: number;
  y: number;
}

const TYPE_ANGLE_ORDER: ReadonlyArray<GraphNode['type']> = [
  'goal',
  'habit',
  'state',
  'journal',
  'tag',
];

/**
 * Calcula un layout radial agrupado por tipo con repulsión/atracción determinista
 * en un espacio lógico `900×540` (función pura, testeable sin Angular).
 */
export function computeRelationshipGraphLayout(
  nodes: ReadonlyArray<GraphNode>,
  edges: ReadonlyArray<GraphEdge>,
): Map<string, GraphNodePosition> {
  const positions = new Map<string, GraphNodePosition>();
  const cx = 450;
  const cy = 270;

  nodes.forEach((node, idx) => {
    const sectorIndex = TYPE_ANGLE_ORDER.indexOf(node.type);
    const sectorAngle =
      ((sectorIndex >= 0 ? sectorIndex : 0) / TYPE_ANGLE_ORDER.length) * Math.PI * 2;
    const sameType = nodes.filter((n) => n.type === node.type);
    const localIdx = sameType.findIndex((n) => n.id === node.id);
    const spread = (localIdx - (sameType.length - 1) / 2) * 0.42;
    const angle = sectorAngle + spread - Math.PI / 2;
    const radius = node.type === 'goal' ? 115 : 175 + (idx % 2) * 28;
    positions.set(node.id, {
      x: cx + Math.cos(angle) * radius,
      y: cy + Math.sin(angle) * radius,
    });
  });

  for (let iter = 0; iter < 40; iter += 1) {
    for (let i = 0; i < nodes.length; i += 1) {
      for (let j = i + 1; j < nodes.length; j += 1) {
        const a = positions.get(nodes[i]!.id)!;
        const b = positions.get(nodes[j]!.id)!;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const dist = Math.max(1, Math.hypot(dx, dy));
        if (dist < 90) {
          const push = (90 - dist) * 0.08;
          const ox = (dx / dist) * push;
          const oy = (dy / dist) * push;
          a.x -= ox;
          a.y -= oy;
          b.x += ox;
          b.y += oy;
        }
      }
    }

    for (const edge of edges) {
      const a = positions.get(edge.source);
      const b = positions.get(edge.target);
      if (!a || !b) continue;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dist = Math.max(1, Math.hypot(dx, dy));
      if (dist > 130) {
        const pull = (dist - 130) * 0.02;
        const ox = (dx / dist) * pull;
        const oy = (dy / dist) * pull;
        a.x += ox;
        a.y += oy;
        b.x -= ox;
        b.y -= oy;
      }
    }

    for (const pos of positions.values()) {
      pos.x = Math.max(52, Math.min(848, pos.x));
      pos.y = Math.max(40, Math.min(490, pos.y));
    }
  }

  return positions;
}
