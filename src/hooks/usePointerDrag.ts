import { useCallback, useEffect, useRef, useState } from 'react';
import type React from 'react';

export interface ActiveDrag {
  id: string;
  startX: number;
  startY: number;
  currentX: number;
  currentY: number;
  hasMoved: boolean;
}

interface UsePointerDragOptions {
  disabled?: boolean;
  onTapItem?: (id: string) => void;
  onDragMove?: (id: string, clientX: number, clientY: number) => void;
  onDropItem: (id: string, clientX: number, clientY: number) => void;
}

export function usePointerDrag({
  disabled = false,
  onTapItem,
  onDragMove,
  onDropItem,
}: UsePointerDragOptions) {
  const [activeDrag, setActiveDrag] = useState<ActiveDrag | null>(null);
  const dragRef = useRef<ActiveDrag | null>(null);
  const cleanupListenersRef = useRef<(() => void) | null>(null);

  const callbacksRef = useRef({ onTapItem, onDragMove, onDropItem });
  callbacksRef.current = { onTapItem, onDragMove, onDropItem };

  useEffect(() => {
    return () => {
      cleanupListenersRef.current?.();
      cleanupListenersRef.current = null;
    };
  }, []);

  const startDrag = useCallback(
    (id: string) => (e: React.PointerEvent) => {
      if (disabled) return;
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      e.preventDefault();
      e.stopPropagation();

      // Clean up any stale listeners
      cleanupListenersRef.current?.();

      const init: ActiveDrag = {
        id,
        startX: e.clientX,
        startY: e.clientY,
        currentX: e.clientX,
        currentY: e.clientY,
        hasMoved: false,
      };
      dragRef.current = init;
      setActiveDrag(init);

      const handleMove = (ev: PointerEvent) => {
        const prev = dragRef.current;
        if (!prev) return;
        const dx = ev.clientX - prev.startX;
        const dy = ev.clientY - prev.startY;
        const moved = prev.hasMoved || Math.hypot(dx, dy) > 8;
        const next: ActiveDrag = {
          ...prev,
          currentX: ev.clientX,
          currentY: ev.clientY,
          hasMoved: moved,
        };
        dragRef.current = next;
        setActiveDrag(next);
        if (moved) {
          callbacksRef.current.onDragMove?.(prev.id, ev.clientX, ev.clientY);
        }
      };

      const detach = () => {
        window.removeEventListener('pointermove', handleMove);
        window.removeEventListener('pointerup', handleUp);
        window.removeEventListener('pointercancel', handleUp);
        cleanupListenersRef.current = null;
      };

      const handleUp = (ev: PointerEvent) => {
        detach();
        const current = dragRef.current;
        dragRef.current = null;
        setActiveDrag(null);
        if (!current) return;

        if (!current.hasMoved) {
          callbacksRef.current.onTapItem?.(current.id);
        } else {
          callbacksRef.current.onDropItem(current.id, ev.clientX, ev.clientY);
        }
      };

      cleanupListenersRef.current = detach;
      window.addEventListener('pointermove', handleMove);
      window.addEventListener('pointerup', handleUp);
      window.addEventListener('pointercancel', handleUp);
    },
    [disabled],
  );

  return {
    activeDrag,
    draggingId: activeDrag?.hasMoved ? activeDrag.id : null,
    startDrag,
  };
}
