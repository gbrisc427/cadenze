import { afterEach, describe, expect, it, vi } from 'vitest';
import { PointerReorderController, mergeVisibleOrder } from './pointer-reorder.helper';

function makeContainer(): HTMLDivElement {
  const container = document.createElement('div');
  const ids = ['a', 'b', 'c'];
  ids.forEach((id, idx) => {
    const card = document.createElement('div');
    card.setAttribute('data-reorder-id', id);
    card.getBoundingClientRect = () =>
      ({
        left: 0,
        right: 300,
        top: idx * 100,
        bottom: idx * 100 + 80,
        width: 300,
        height: 80,
        x: 0,
        y: idx * 100,
        toJSON: () => ({}),
      }) as DOMRect;
    const btn = document.createElement('button');
    card.appendChild(btn);
    container.appendChild(card);
  });
  document.body.appendChild(container);
  return container;
}

describe('PointerReorderController', () => {
  afterEach(() => {
    document.body.innerHTML = '';
    document.body.style.userSelect = '';
    document.body.style.cursor = '';
  });

  it('ignores pointerdown on interactive controls (button)', () => {
    const container = makeContainer();
    const btn = container.querySelector('button')!;
    const controller = new PointerReorderController();
    const onCommit = vi.fn();

    controller.start(
      { button: 0, target: btn, clientX: 50, clientY: 20 } as unknown as PointerEvent,
      'a',
      ['a', 'b', 'c'],
      container,
      onCommit,
    );

    window.dispatchEvent(new PointerEvent('pointermove', { clientX: 50, clientY: 240 }));
    window.dispatchEvent(new PointerEvent('pointerup'));

    expect(controller.draggingId()).toBeNull();
    expect(onCommit).not.toHaveBeenCalled();
  });

  it('does not start dragging when movement is below 6px threshold', () => {
    const container = makeContainer();
    const cardA = container.querySelector('[data-reorder-id="a"]')!;
    const controller = new PointerReorderController();
    const onCommit = vi.fn();

    controller.start(
      { button: 0, target: cardA, clientX: 50, clientY: 20 } as unknown as PointerEvent,
      'a',
      ['a', 'b', 'c'],
      container,
      onCommit,
    );

    window.dispatchEvent(new PointerEvent('pointermove', { clientX: 52, clientY: 22 }));
    expect(controller.draggingId()).toBeNull();
    window.dispatchEvent(new PointerEvent('pointerup'));
    expect(onCommit).not.toHaveBeenCalled();
  });

  it('swaps liveOrder on pointermove and commits on pointerup', () => {
    const container = makeContainer();
    const cardA = container.querySelector('[data-reorder-id="a"]')!;
    const controller = new PointerReorderController();
    const onCommit = vi.fn();

    controller.start(
      { button: 0, target: cardA, clientX: 50, clientY: 20 } as unknown as PointerEvent,
      'a',
      ['a', 'b', 'c'],
      container,
      onCommit,
    );

    // Move past threshold and over card 'c' (y: 200..280)
    window.dispatchEvent(new PointerEvent('pointermove', { clientX: 50, clientY: 240 }));
    expect(controller.draggingId()).toBe('a');
    expect(controller.liveOrder()).toEqual(['b', 'c', 'a']);

    window.dispatchEvent(new PointerEvent('pointerup'));
    expect(controller.draggingId()).toBeNull();
    expect(controller.liveOrder()).toBeNull();
    expect(onCommit).toHaveBeenCalledWith(['b', 'c', 'a']);
  });

  it('mergeVisibleOrder preserves hidden item positions', () => {
    expect(mergeVisibleOrder(['a', 'b', 'c', 'd'], ['a', 'b', 'c', 'd'], ['d', 'c', 'a'])).toEqual([
      'd',
      'b',
      'c',
      'a',
    ]);
  });
});
