'use client';

import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';

const move = (list: number[], id: number, to: number) => {
  const next = list.filter((item) => item !== id);
  next.splice(Math.max(0, Math.min(to, next.length)), 0, id);
  return next;
};

/**
 * Reorder rows by dragging a handle (mouse, touch or pen) or with the arrow
 * keys on it. Rows mark themselves with `data-reorder-id` inside a
 * `data-reorder-list` element; while dragging, `order` follows the pointer,
 * and `onCommit` gets the final order on drop.
 */
export function useDragReorder(ids: number[], onCommit: (order: number[]) => void) {
  const [drag, setDrag] = useState<{ id: number; order: number[] } | null>(null);
  const container = useRef<HTMLElement | null>(null);
  const latest = useRef({ ids, onCommit, drag });
  useEffect(() => {
    latest.current = { ids, onCommit, drag };
  });

  // Window listeners: the dragged row moves in the DOM, which can drop pointer capture on the handle.
  const dragging = drag !== null;
  useEffect(() => {
    if (!dragging) return;
    const onMove = (event: globalThis.PointerEvent) => {
      const current = latest.current.drag;
      if (!current || !container.current) return;
      const rows = [...container.current.querySelectorAll<HTMLElement>('[data-reorder-id]')].filter((row) => Number(row.dataset.reorderId) !== current.id);
      // The dragged row goes before the first other row whose middle is below the pointer.
      const index = rows.findIndex((row) => {
        const box = row.getBoundingClientRect();
        return event.clientY < box.top + box.height / 2;
      });
      const next = move(current.order, current.id, index === -1 ? rows.length : index);
      if (next.join() !== current.order.join()) setDrag({ id: current.id, order: next });
    };
    const onUp = () => {
      const { drag: current, ids: saved, onCommit: commit } = latest.current;
      if (current && current.order.join() !== saved.join()) commit(current.order);
      setDrag(null);
    };
    const onCancel = () => setDrag(null);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onCancel);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onCancel);
    };
  }, [dragging]);

  const handleProps = (id: number) => ({
    onPointerDown: (event: PointerEvent<HTMLElement>) => {
      if (event.button !== 0) return;
      event.preventDefault();
      container.current = event.currentTarget.closest('[data-reorder-list]');
      setDrag({ id, order: ids });
    },
    onKeyDown: (event: KeyboardEvent<HTMLElement>) => {
      if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return;
      event.preventDefault();
      const to = ids.indexOf(id) + (event.key === 'ArrowUp' ? -1 : 1);
      if (to >= 0 && to < ids.length) onCommit(move(ids, id, to));
    },
  });

  return { order: drag?.order ?? ids, draggingId: drag?.id ?? null, handleProps };
}
