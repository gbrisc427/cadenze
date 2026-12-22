import { Component, computed, inject, input, signal } from '@angular/core';
import type {
  GraphEdge,
  GraphNode,
  GraphNodeType,
  RelationshipGraphResult,
} from '@cadenze/shared';
import { I18nService } from '../../core/i18n/i18n.service';

interface NodePosition {
  x: number;
  y: number;
}

// Strict brand-only node palette
const NODE_COLORS: Record<GraphNodeType, string> = {
  habit: '#EEE3E1',
  state: '#1B435C',
  goal: '#78A6C2',
  journal: 'rgba(238,227,225,0.52)',
  tag: '#262325',
};

const TYPE_ANGLE_ORDER: GraphNodeType[] = ['goal', 'habit', 'state', 'journal', 'tag'];

@Component({
  selector: 'app-relationship-graph',
  standalone: true,
  host: { class: 'flex min-h-0 flex-1 flex-col overflow-hidden' },
  template: `
    <div class="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-[var(--bg-sidebar)]/85 px-4 py-2 backdrop-blur-md">
      <div class="flex flex-wrap items-center gap-1.5">
        <span class="mr-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
          {{ i18n.t().analytics.graphFilters }}
        </span>
        @for (t of allTypes; track t) {
          <button
            type="button"
            (click)="toggleType(t)"
            [class.opacity-40]="!enabledTypes().has(t)"
            class="flex cursor-pointer items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-2.5 py-0.5 text-[11px] text-[var(--text-primary)] transition-opacity hover:border-[var(--border-strong)]"
          >
            <span class="h-2 w-2 rounded-full" [style.background]="colorFor(t)"></span>
            <span>{{ typeLabel(t) }}</span>
          </button>
        }
      </div>

      <div class="flex items-center gap-2">
        <label class="flex cursor-pointer items-center gap-1.5 text-[11px] text-[var(--text-muted)]">
          <input
            type="checkbox"
            [checked]="hideIsolated()"
            (change)="hideIsolated.set($any($event.target).checked)"
            class="accent-[var(--accent-color)]"
          />
          <span>{{ i18n.t().analytics.hideIsolated }}</span>
        </label>
        <button
          type="button"
          (click)="zoomOut()"
          [title]="i18n.t().ui.graphZoomOut"
          class="cursor-pointer rounded border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-2 py-0.5 font-mono text-[11px] text-[var(--text-muted)] hover:text-[var(--text-primary)]"
        >
          −
        </button>
        <span class="font-mono text-[10px] text-[var(--text-muted)]">{{ Math.round(zoom() * 100) }}%</span>
        <button
          type="button"
          (click)="zoomIn()"
          [title]="i18n.t().ui.graphZoomIn"
          class="cursor-pointer rounded border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-2 py-0.5 font-mono text-[11px] text-[var(--text-muted)] hover:text-[var(--text-primary)]"
        >
          +
        </button>
        <button
          type="button"
          (click)="resetLayout()"
          class="cursor-pointer rounded border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-2 py-0.5 text-[11px] text-[var(--text-muted)] hover:text-[var(--text-primary)]"
        >
          {{ i18n.t().analytics.resetLayout }}
        </button>
      </div>
    </div>

    <div class="flex min-h-0 flex-1 overflow-hidden">
      @if (visibleNodes().length === 0) {
        <div class="flex flex-1 items-center justify-center p-8 text-sm text-[var(--text-muted)]">
          {{ i18n.t().analytics.graphEmpty }}
        </div>
      } @else {
        <div class="dot-grid-bg relative flex-1 overflow-hidden">
          <svg
            viewBox="0 0 900 540"
            class="h-full w-full select-none transition-transform duration-150"
            [style.transform]="'scale(' + zoom() + ')'"
            (pointermove)="onPointerMove($event)"
            (pointerup)="onPointerUp()"
            (pointerleave)="onPointerUp()"
            (click)="selectedNodeId.set(null)"
            role="img"
            aria-label="Relationship graph"
          >
            <!-- Aristas curvas Bezier solidas (solo marca) -->
            @for (edge of visibleEdges(); track edge.id) {
              @if (edgePath(edge); as pathD) {
                <path
                  [attr.d]="pathD"
                  fill="none"
                  [attr.stroke]="edgeStroke(edge)"
                  [attr.stroke-width]="isEdgeHighlighted(edge) ? 3 : 1.75"
                  [class.edge-flow]="isEdgeHighlighted(edge)"
                  [attr.stroke-dasharray]="!isEdgeHighlighted(edge) && edge.kind === 'tag' ? '5 4' : null"
                  [attr.opacity]="edgeOpacity(edge)"
                  class="transition-opacity duration-[220ms]"
                />
              }
            }

            <!-- Nodos solidos contundentes -->
            @for (node of visibleNodes(); track node.id) {
              @if (positionOf(node.id); as pos) {
                <g
                  [attr.transform]="'translate(' + pos.x + ',' + pos.y + ')'"
                  [attr.opacity]="nodeOpacity(node.id)"
                  class="cursor-grab transition-opacity duration-[220ms] active:cursor-grabbing"
                  (pointerdown)="onNodePointerDown($event, node.id)"
                  (click)="onNodeClick($event, node.id)"
                >
                  <circle
                    [attr.r]="nodeRadius(node.type)"
                    [attr.fill]="colorFor(node.type)"
                    [attr.stroke]="selectedNodeId() === node.id ? '#EEE3E1' : node.type === 'state' || node.type === 'tag' ? '#78A6C2' : '#131112'"
                    [attr.stroke-width]="selectedNodeId() === node.id ? 3 : 2"
                  />
                  <text
                    [attr.y]="nodeRadius(node.type) + 15"
                    text-anchor="middle"
                    fill="#EEE3E1"
                    font-size="11"
                    font-weight="600"
                    font-family="Sora, sans-serif"
                  >
                    {{ shortLabel(node.label) }}
                  </text>
                </g>
              }
            }
          </svg>

          <!-- Leyenda discreta -->
          <div class="pointer-events-none absolute bottom-3 left-3 flex gap-3 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-sidebar)]/85 px-2.5 py-1 text-[10px] text-[var(--text-muted)] backdrop-blur-sm">
            <span>━ {{ i18n.t().analytics.edgeGoalLink }} / {{ i18n.t().analytics.edgeReference }}</span>
            <span>┄ {{ i18n.t().analytics.edgeTag }}</span>
          </div>
        </div>

        @if (selectedNode(); as node) {
          <aside class="w-64 shrink-0 overflow-y-auto border-l border-[var(--border-subtle)] bg-[var(--bg-sidebar)] p-4">
            <div class="flex items-center justify-between">
              <span class="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                {{ i18n.t().analytics.selectedNode }}
              </span>
              <button
                type="button"
                (click)="selectedNodeId.set(null)"
                class="cursor-pointer rounded p-0.5 text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              >
                ✕
              </button>
            </div>

            <div class="mt-2 flex items-center gap-2">
              <span class="h-2.5 w-2.5 rounded-full" [style.background]="colorFor(node.type)"></span>
              <span class="text-[11px] font-medium text-[var(--text-muted)]">
                {{ typeLabel(node.type) }}
              </span>
            </div>
            <h4 class="mt-1 break-words text-sm font-semibold text-[var(--text-primary)]">
              {{ node.label }}
            </h4>
            @if (node.subtitle) {
              <p class="mt-0.5 font-mono text-[11px] text-[var(--text-muted)]">
                {{ node.subtitle }}
              </p>
            }

            <div class="mt-4 border-t border-[var(--border-subtle)] pt-3">
              <p class="mb-2 text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                {{ i18n.t().analytics.connections }} ({{ neighborNodes().length }})
              </p>
              <ul class="space-y-1.5">
                @for (nb of neighborNodes(); track nb.id) {
                  <li>
                    <button
                      type="button"
                      (click)="selectedNodeId.set(nb.id)"
                      class="flex w-full cursor-pointer items-center gap-2 rounded px-2 py-1 text-left text-xs text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]"
                    >
                      <span class="h-2 w-2 shrink-0 rounded-full" [style.background]="colorFor(nb.type)"></span>
                      <span class="truncate">{{ nb.label }}</span>
                    </button>
                  </li>
                }
              </ul>
            </div>
          </aside>
        }
      }
    </div>
  `,
})
export class RelationshipGraphComponent {
  readonly i18n = inject(I18nService);
  readonly graph = input<RelationshipGraphResult>({ nodes: [], edges: [] });

  readonly allTypes: GraphNodeType[] = ['goal', 'habit', 'state', 'journal', 'tag'];
  readonly enabledTypes = signal<Set<GraphNodeType>>(new Set(this.allTypes));
  readonly hideIsolated = signal(false);
  readonly selectedNodeId = signal<string | null>(null);
  readonly zoom = signal(1);
  protected readonly Math = Math;
  private readonly customPositions = signal<Map<string, NodePosition>>(new Map());
  private draggingNodeId: string | null = null;

  zoomIn(): void {
    this.zoom.update((z) => Math.min(1.5, Math.round((z + 0.15) * 100) / 100));
  }

  zoomOut(): void {
    this.zoom.update((z) => Math.max(0.7, Math.round((z - 0.15) * 100) / 100));
  }

  readonly visibleEdges = computed(() => {
    const enabled = this.enabledTypes();
    const nodeTypeById = new Map(this.graph().nodes.map((n) => [n.id, n.type]));
    return this.graph().edges.filter((edge) => {
      const s = nodeTypeById.get(edge.source);
      const t = nodeTypeById.get(edge.target);
      return s !== undefined && t !== undefined && enabled.has(s) && enabled.has(t);
    });
  });

  readonly visibleNodes = computed(() => {
    const enabled = this.enabledTypes();
    const edges = this.visibleEdges();
    const connected = new Set<string>();
    for (const edge of edges) {
      connected.add(edge.source);
      connected.add(edge.target);
    }
    return this.graph().nodes.filter((node) => {
      if (!enabled.has(node.type)) return false;
      if (this.hideIsolated() && !connected.has(node.id)) return false;
      return true;
    });
  });

  private readonly autoLayout = computed(() => {
    const nodes = this.visibleNodes();
    const edges = this.visibleEdges();
    const positions = new Map<string, NodePosition>();
    const cx = 450;
    const cy = 270;

    // Distribucion radial agrupada por tipo + repulsión ligera determinista.
    nodes.forEach((node, idx) => {
      const sectorIndex = TYPE_ANGLE_ORDER.indexOf(node.type);
      const sectorAngle = ((sectorIndex >= 0 ? sectorIndex : 0) / TYPE_ANGLE_ORDER.length) * Math.PI * 2;
      const sameType = nodes.filter((n) => n.type === node.type);
      const localIdx = sameType.findIndex((n) => n.id === node.id);
      const spread = (localIdx - (sameType.length - 1) / 2) * 0.42;
      const angle = sectorAngle + spread - Math.PI / 2;
      const radius = node.type === 'goal' ? 115 : 175 + ((idx % 2) * 28);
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
  });

  readonly selectedNode = computed(() => {
    const id = this.selectedNodeId();
    return id ? (this.visibleNodes().find((n) => n.id === id) ?? null) : null;
  });

  private readonly neighborIdSet = computed(() => {
    const id = this.selectedNodeId();
    const set = new Set<string>();
    if (!id) return set;
    for (const edge of this.visibleEdges()) {
      if (edge.source === id) set.add(edge.target);
      if (edge.target === id) set.add(edge.source);
    }
    return set;
  });

  readonly neighborNodes = computed(() => {
    const ids = this.neighborIdSet();
    return this.visibleNodes().filter((n) => ids.has(n.id));
  });

  positionOf(id: string): NodePosition | undefined {
    return this.customPositions().get(id) ?? this.autoLayout().get(id);
  }

  edgePath(edge: GraphEdge): string | null {
    const a = this.positionOf(edge.source);
    const b = this.positionOf(edge.target);
    if (!a || !b) return null;
    const mx = (a.x + b.x) / 2;
    const my = (a.y + b.y) / 2;
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len = Math.max(1, Math.hypot(dx, dy));
    const curveOffset = Math.min(28, len * 0.14);
    const cx = mx - (dy / len) * curveOffset;
    const cy = my + (dx / len) * curveOffset;
    return `M ${a.x.toFixed(1)} ${a.y.toFixed(1)} Q ${cx.toFixed(1)} ${cy.toFixed(1)} ${b.x.toFixed(1)} ${b.y.toFixed(1)}`;
  }

  colorFor(type: GraphNodeType): string {
    return NODE_COLORS[type];
  }

  nodeRadius(type: GraphNodeType): number {
    return type === 'goal' ? 16 : type === 'tag' ? 10 : 13;
  }

  shortLabel(label: string): string {
    return label.length > 18 ? `${label.slice(0, 17)}…` : label;
  }

  typeLabel(type: GraphNodeType): string {
    const t = this.i18n.t().analytics;
    switch (type) {
      case 'habit':
        return t.nodeHabit;
      case 'state':
        return t.nodeState;
      case 'goal':
        return t.nodeGoal;
      case 'journal':
        return t.nodeJournal;
      case 'tag':
        return t.nodeTag;
    }
  }

  toggleType(type: GraphNodeType): void {
    this.enabledTypes.update((current) => {
      const next = new Set(current);
      if (next.has(type)) {
        next.delete(type);
      } else {
        next.add(type);
      }
      return next;
    });
  }

  resetLayout(): void {
    this.customPositions.set(new Map());
    this.selectedNodeId.set(null);
  }

  isEdgeHighlighted(edge: GraphEdge): boolean {
    const sel = this.selectedNodeId();
    return sel !== null && (edge.source === sel || edge.target === sel);
  }

  edgeStroke(edge: GraphEdge): string {
    if (this.isEdgeHighlighted(edge)) return 'var(--accent-color)';
    if (edge.kind === 'goal_link') return 'var(--accent-color)';
    if (edge.kind === 'tag') return 'rgba(238,227,225,0.42)';
    return 'rgba(238,227,225,0.52)';
  }

  edgeOpacity(edge: GraphEdge): number {
    const sel = this.selectedNodeId();
    if (!sel) return 0.55;
    return this.isEdgeHighlighted(edge) ? 0.95 : 0.12;
  }

  nodeOpacity(id: string): number {
    const sel = this.selectedNodeId();
    if (!sel) return 1;
    if (id === sel || this.neighborIdSet().has(id)) return 1;
    return 0.2;
  }

  onNodeClick(event: MouseEvent, id: string): void {
    event.stopPropagation();
    this.selectedNodeId.set(this.selectedNodeId() === id ? null : id);
  }

  onNodePointerDown(event: PointerEvent, id: string): void {
    event.stopPropagation();
    this.draggingNodeId = id;
  }

  onPointerMove(event: PointerEvent): void {
    if (!this.draggingNodeId) return;
    const svg = event.currentTarget as SVGSVGElement;
    const rect = svg.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const x = Math.max(40, Math.min(860, ((event.clientX - rect.left) / rect.width) * 900));
    const y = Math.max(30, Math.min(510, ((event.clientY - rect.top) / rect.height) * 540));

    this.customPositions.update((prev) => {
      const next = new Map(prev);
      next.set(this.draggingNodeId!, { x, y });
      return next;
    });
  }

  onPointerUp(): void {
    this.draggingNodeId = null;
  }
}
