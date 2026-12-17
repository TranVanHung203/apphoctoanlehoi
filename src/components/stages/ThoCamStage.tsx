import React, { useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ThoCamStallBg } from '../art/FestivalBackgrounds';
import {
  BAMBOO_FRAME_H,
  BAMBOO_FRAME_PAD_X,
  BAMBOO_FRAME_SLOT_W,
  BambooScarfFrameSvg,
  KhanPieuSvg,
  RattanScarfBasketSvg,
  XuongCharacter,
} from '../art/CulturalItems';
import type { RackConfig, RackId, ScarfItem } from '../../game/types';
import { usePointerDrag } from '../../hooks/usePointerDrag';
import { playSfx } from '../../utils/voice';

interface ThoCamStageProps {
  beat: '1_1' | '1_2';
  rackConfigs: RackConfig[];
  selectedRackId: RackId | null;
  scarves: ScarfItem[];
  isPrepLocked: boolean;
  revealedFrameCount: number;
  highlightSlots?: boolean;
  highlightBasket?: boolean;
  isCompleted: boolean;
  isSpeaking?: boolean;
  onMoveScarfToPrep: (scarfId: string, dropPos?: { x: number; y: number }) => void;
  onReturnScarfToPool: (scarfId: string) => void;
  onSelectRack: (rackId: RackId) => void;
  onHangScarf: (scarfId: string, rackId: RackId, hookIndex: number) => void;
  onReturnScarf: (scarfId: string) => void;
  onReplayVoice: () => void;
}

export const ThoCamStage: React.FC<ThoCamStageProps> = ({
  beat,
  rackConfigs,
  selectedRackId,
  scarves,
  isPrepLocked,
  revealedFrameCount,
  highlightSlots = false,
  highlightBasket = false,
  isCompleted,
  isSpeaking = false,
  onMoveScarfToPrep,
  onReturnScarfToPool,
  onSelectRack,
  onHangScarf,
  onReturnScarf,
  onReplayVoice,
}) => {
  const [selectedScarfId, setSelectedScarfId] = useState<string | null>(null);
  const [hoveredSlot, setHoveredSlot] = useState<{ rackId: RackId; hookIndex: number } | null>(null);
  const [isBasketDropHovered, setIsBasketDropHovered] = useState(false);
  const slotRefs = useRef<Map<string, HTMLButtonElement>>(new Map());
  const tableRef = useRef<HTMLDivElement | null>(null);
  const basketRef = useRef<HTMLDivElement | null>(null);

  const findSlotAtPoint = (
    clientX: number,
    clientY: number,
  ): { rackId: RackId; hookIndex: number } | null => {
    for (const [key, el] of slotRefs.current.entries()) {
      const rect = el.getBoundingClientRect();
      if (
        clientX >= rect.left - 8 &&
        clientX <= rect.right + 8 &&
        clientY >= rect.top - 14 &&
        clientY <= rect.bottom + 14
      ) {
        const [rackId, idxStr] = key.split(':');
        return { rackId: rackId as RackId, hookIndex: Number(idxStr) };
      }
    }
    return null;
  };

  const getTableRelativePercent = (
    clientX: number,
    clientY: number,
  ): { x: number; y: number; inside: boolean } => {
    if (!tableRef.current) return { x: 0, y: 0, inside: false };
    const rect = tableRef.current.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * 100;
    const y = ((clientY - rect.top) / rect.height) * 100;
    const inside =
      clientX >= rect.left - 16 &&
      clientX <= rect.right + 16 &&
      clientY >= rect.top - 24 &&
      clientY <= rect.bottom + 16;
    return { x, y, inside };
  };

  const isInsideTable = (clientX: number, clientY: number): boolean => {
    if (!tableRef.current) return false;
    const rect = tableRef.current.getBoundingClientRect();
    return (
      clientX >= rect.left &&
      clientX <= rect.right &&
      clientY >= rect.top &&
      clientY <= rect.bottom
    );
  };

  const isInsideBasket = (clientX: number, clientY: number): boolean => {
    if (!basketRef.current) return false;
    const rect = basketRef.current.getBoundingClientRect();
    return (
      clientX >= rect.left - 8 &&
      clientX <= rect.right + 8 &&
      clientY >= rect.top - 10 &&
      clientY <= rect.bottom + 8
    );
  };

  const { activeDrag, draggingId, startDrag } = usePointerDrag({
    disabled: (beat === '1_1' && isPrepLocked) || (beat === '1_2' && isCompleted),
    onTapItem: (scarfId) => {
      setIsBasketDropHovered(false);
      const scarf = scarves.find((s) => s.id === scarfId);
      if (!scarf) return;

      if (beat === '1_1') {
        if (isPrepLocked) return;
        if (scarf.location === 'pool') {
          playSfx('place');
          onMoveScarfToPrep(scarfId);
        } else if (scarf.location === 'prep') {
          playSfx('place');
          onReturnScarfToPool(scarfId);
        }
        return;
      }

      if (scarf.location === 'rack') {
        playSfx('place');
        onReturnScarf(scarfId);
        setSelectedScarfId(null);
        return;
      }
      playSfx('pickup');
      setSelectedScarfId((prev) => (prev === scarfId ? null : scarfId));
    },
    onDragMove: (id, x, y) => {
      if (beat === '1_1') {
        setHoveredSlot(null);
        setIsBasketDropHovered(!isPrepLocked && isInsideBasket(x, y));
        return;
      }
      const hit = findSlotAtPoint(x, y);
      if (hit && (!selectedRackId || hit.rackId === selectedRackId)) {
        setHoveredSlot(hit);
        setIsBasketDropHovered(false);
      } else {
        setHoveredSlot(null);
        const draggedScarf = scarves.find((s) => s.id === id);
        setIsBasketDropHovered(
          Boolean(draggedScarf && draggedScarf.location === 'rack' && isInsideBasket(x, y)),
        );
      }
    },
    onDropItem: (scarfId, x, y) => {
      setHoveredSlot(null);
      setIsBasketDropHovered(false);

      if (beat === '1_1') {
        if (isPrepLocked) return;
        const scarf = scarves.find((s) => s.id === scarfId);
        if (!scarf) return;
        const pos = getTableRelativePercent(x, y);
        const insideBasket = isInsideBasket(x, y);
        if (!pos.inside && !insideBasket) return;

        if (insideBasket || pos.x >= 46) {
          playSfx('place');
          onMoveScarfToPrep(scarfId, { x: pos.x, y: pos.y });
        } else if (scarf.location === 'prep') {
          playSfx('place');
          onReturnScarfToPool(scarfId);
        }
        return;
      }

      const hit = findSlotAtPoint(x, y);
      if (hit) {
        if (!selectedRackId) {
          onSelectRack(hit.rackId);
        } else if (hit.rackId !== selectedRackId) {
          return;
        }
        const occupied = scarves.some(
          (s) =>
            s.id !== scarfId &&
            s.location === 'rack' &&
            s.rackId === hit.rackId &&
            s.hookIndex === hit.hookIndex,
        );
        if (!occupied) {
          playSfx('place');
          onHangScarf(scarfId, hit.rackId, hit.hookIndex);
          setSelectedScarfId(null);
        }
        return;
      }
      if (isInsideBasket(x, y) || isInsideTable(x, y)) {
        playSfx('place');
        onReturnScarf(scarfId);
        setSelectedScarfId(null);
      }
    },
  });

  const visibleRacks = isCompleted
    ? rackConfigs.filter((r) => r.id === 'rack-equal')
    : rackConfigs;
  const totalAllW = rackConfigs.reduce(
    (sum, r) => sum + r.hookCount * BAMBOO_FRAME_SLOT_W + BAMBOO_FRAME_PAD_X * 2,
    0,
  );

  const tableScarves = scarves.filter((s) => s.location === 'pool' || s.location === 'prep');

  return (
    <div className="relative w-full h-full overflow-hidden">
      {/* Layer 1: Static Stall Background */}
      <div className="absolute inset-0 z-0">
        <ThoCamStallBg />
      </div>

      {/* Layer 2: Three Grounded Bamboo Display Frames (revealed only in Beat 1_2) */}
      {beat === '1_2' && revealedFrameCount > 0 && (
        <div
          style={{ containerType: 'size' }}
          className="absolute top-[24%] left-[4.5%] w-[65.5%] h-[49%] z-10 flex items-end justify-center gap-4"
        >
          {visibleRacks.map((rack, rackIdx) => {
            const isVisible = isCompleted || rackIdx < revealedFrameCount;
            const innerW = rack.hookCount * BAMBOO_FRAME_SLOT_W;
            const totalW = innerW + BAMBOO_FRAME_PAD_X * 2;
            const frameWidth = isCompleted
              ? `min(44cqw, calc(100cqh * ${totalW} / ${BAMBOO_FRAME_H}))`
              : `min(calc((100cqw - 32px) * ${totalW} / ${totalAllW}), calc(100cqh * ${totalW} / ${BAMBOO_FRAME_H}))`;

            if (!isVisible) {
              return (
                <div
                  key={rack.id}
                  style={{ width: frameWidth, aspectRatio: `${totalW} / ${BAMBOO_FRAME_H}` }}
                  className="pointer-events-none"
                  aria-hidden="true"
                />
              );
            }

            const isSelected = selectedRackId === rack.id;
            const isDimmed = !isCompleted && selectedRackId !== null && !isSelected;

            return (
              <div
                key={rack.id}
                data-testid={rack.id}
                data-hooks={rack.hookCount}
                style={{
                  width: frameWidth,
                  aspectRatio: `${totalW} / ${BAMBOO_FRAME_H}`,
                }}
                className={`animate-gentle-pop relative transition-opacity duration-200 ${
                  isDimmed ? 'opacity-45 hover:opacity-80' : ''
                }`}
              >
                <BambooScarfFrameSvg
                  slotCount={rack.hookCount}
                  isSelected={isSelected}
                  isCompleted={isCompleted}
                  className="w-full h-full pointer-events-none"
                />

                {!isCompleted && (
                  <button
                    type="button"
                    aria-label={rack.label}
                    aria-pressed={isSelected}
                    onClick={() => {
                      playSfx('pickup');
                      onSelectRack(rack.id);
                      setSelectedScarfId(null);
                    }}
                    style={{
                      left: `${((BAMBOO_FRAME_PAD_X - 10) / totalW) * 100}%`,
                      width: `${((innerW + 20) / totalW) * 100}%`,
                      top: `${(2 / BAMBOO_FRAME_H) * 100}%`,
                      height: `${(13 / BAMBOO_FRAME_H) * 100}%`,
                    }}
                    className="absolute z-30 cursor-pointer rounded-full focus-visible:outline-sky-500"
                  />
                )}

                <div
                  style={{
                    left: `${(BAMBOO_FRAME_PAD_X / totalW) * 100}%`,
                    width: `${(innerW / totalW) * 100}%`,
                    top: `${(13 / BAMBOO_FRAME_H) * 100}%`,
                    height: `${(166 / BAMBOO_FRAME_H) * 100}%`,
                    gridTemplateColumns: `repeat(${rack.hookCount}, minmax(0, 1fr))`,
                  }}
                  className="absolute z-20 grid"
                >
                  {Array.from({ length: rack.hookCount }).map((_, hookIdx) => {
                    const hungScarf = scarves.find(
                      (s) =>
                        s.location === 'rack' &&
                        s.rackId === rack.id &&
                        s.hookIndex === hookIdx,
                    );
                    const isHovered =
                      hoveredSlot?.rackId === rack.id && hoveredSlot?.hookIndex === hookIdx;
                    const canAcceptTap =
                      !isCompleted &&
                      Boolean(selectedScarfId) &&
                      !hungScarf &&
                      (isSelected || selectedRackId === null);

                    return (
                      <button
                        key={hookIdx}
                        type="button"
                        ref={(el) => {
                          const key = `${rack.id}:${hookIdx}`;
                          if (el) slotRefs.current.set(key, el);
                          else slotRefs.current.delete(key);
                        }}
                        aria-label={`${rack.label} ô ${hookIdx + 1}${hungScarf ? ' đã có khăn' : ' trống'}`}
                        onClick={() => {
                          if (isCompleted) return;
                          if (!isSelected) {
                            playSfx('pickup');
                            onSelectRack(rack.id);
                            if (!selectedScarfId) return;
                          }
                          if (hungScarf) {
                            playSfx('place');
                            onReturnScarf(hungScarf.id);
                            return;
                          }
                          if (selectedScarfId) {
                            playSfx('place');
                            onHangScarf(selectedScarfId, rack.id, hookIdx);
                            setSelectedScarfId(null);
                          }
                        }}
                        className={`relative flex flex-col items-center justify-start pt-0 px-0 cursor-pointer transition-colors rounded-lg ${
                          highlightSlots
                            ? 'bg-amber-300/20 ring-2 ring-amber-400/75'
                            : isHovered || canAcceptTap
                              ? 'bg-sky-200/40 ring-2 ring-sky-400'
                              : !isSelected && !isCompleted
                                ? ''
                                : 'hover:bg-amber-100/20'
                        }`}
                      >
                        {hungScarf && draggingId !== hungScarf.id && (
                          <div
                            onPointerDown={startDrag(hungScarf.id)}
                            className="w-[82%] cursor-grab active:cursor-grabbing touch-none drop-shadow-sm"
                          >
                            <KhanPieuSvg
                              colorIndex={hungScarf.colorIndex}
                              variant="draped"
                              className="w-full h-auto"
                            />
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Layer 3: Foreground 3/4 Wooden Table holding Khăn Piêu & Rectangular Rattan Basket */}
      <div
        ref={tableRef}
        data-testid="tho-cam-table"
        onClick={(e) => {
          if (e.target === e.currentTarget && selectedScarfId) setSelectedScarfId(null);
        }}
        className="absolute bottom-[0.5%] left-[5.5%] w-[66.5%] h-[26.5%] z-20"
      >
        {/* Wide-mouth, low-walled rectangular woven rattan basket (giỏ mây) on the right side of the table */}
        <div
          ref={basketRef}
          data-testid="tho-cam-basket"
          style={{ left: '47.5%', top: '-3%', width: '52.5%', height: '106%' }}
          className="pointer-events-none absolute z-0"
          aria-hidden="true"
        >
          <RattanScarfBasketSvg
            highlight={
              activeDrag?.hasMoved && isBasketDropHovered
                ? 'sky'
                : highlightBasket
                  ? 'amber'
                  : null
            }
            className="w-full h-full"
          />
        </div>

        {tableScarves.map((scarf) => {
          const isBeingDragged = draggingId === scarf.id;
          const isSelected = beat === '1_2' && selectedScarfId === scarf.id;
          const isDraggable =
            (beat === '1_1' && !isPrepLocked) || (beat === '1_2' && !isCompleted);
          const pos =
            scarf.location === 'prep' && scarf.prepPosition
              ? scarf.prepPosition
              : scarf.poolPosition;

          return (
            <button
              key={scarf.id}
              type="button"
              data-testid={scarf.id}
              data-location={scarf.location}
              aria-label={`Khăn piêu ${scarf.colorIndex + 1} ${scarf.location === 'prep' ? 'trong giỏ' : 'trên bàn'}`}
              onClick={(e) => {
                e.stopPropagation();
                // Keyboard activation support (detail === 0); pointer clicks are handled by usePointerDrag
                if (e.detail === 0 && isDraggable) {
                  if (beat === '1_1') {
                    playSfx('place');
                    if (scarf.location === 'pool') onMoveScarfToPrep(scarf.id);
                    else onReturnScarfToPool(scarf.id);
                  } else {
                    playSfx('pickup');
                    setSelectedScarfId((prev) => (prev === scarf.id ? null : scarf.id));
                  }
                }
              }}
              onPointerDown={isDraggable ? startDrag(scarf.id) : undefined}
              style={{
                left: `${pos.x}%`,
                top: `${pos.y}%`,
                transform: 'translate(-50%, -50%)',
                opacity: isBeingDragged ? 0.25 : 1,
              }}
              className={`absolute z-10 w-[9.8%] min-w-[52px] max-w-[90px] p-0.5 rounded-xl touch-none transition-all duration-150 ${
                isDraggable ? 'cursor-grab active:cursor-grabbing' : 'cursor-default'
              } ${isSelected ? 'ring-4 ring-sky-400 bg-sky-100/40 scale-105' : isDraggable ? 'hover:scale-105' : ''}`}
            >
              <KhanPieuSvg colorIndex={scarf.colorIndex} variant="table" className="w-full h-auto" />
            </button>
          );
        })}
      </div>

      {/* Layer 4: Xương on the right */}
      <div className="absolute bottom-[3%] right-[4%] w-[22%] max-w-[210px] h-[54%] z-20">
        <XuongCharacter
          className="w-full h-full"
          pose={
            isCompleted || (beat === '1_1' && isPrepLocked)
              ? 'celebrate'
              : isSpeaking
                ? 'guide'
                : 'idle'
          }
          celebrate={isCompleted}
          isSpeaking={isSpeaking}
          onClick={onReplayVoice}
        />
      </div>

      {/* Floating Drag Ghost Layer */}
      {activeDrag?.hasMoved &&
        createPortal(
          <div
            data-testid="drag-ghost"
            className="pointer-events-none fixed z-50 w-24 -translate-x-1/2 -translate-y-1/2 drop-shadow-xl"
            style={{ left: activeDrag.currentX, top: activeDrag.currentY }}
          >
            <KhanPieuSvg
              colorIndex={scarves.find((s) => s.id === activeDrag.id)?.colorIndex ?? 0}
              variant="table"
              className="w-full h-auto"
            />
          </div>,
          document.body,
        )}
    </div>
  );
};
