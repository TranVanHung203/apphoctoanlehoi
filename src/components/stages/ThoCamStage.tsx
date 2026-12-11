import React, { useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ThoCamStallBg } from '../art/FestivalBackgrounds';
import {
  BAMBOO_FRAME_H,
  BAMBOO_FRAME_PAD_X,
  BAMBOO_FRAME_SLOT_W,
  BambooScarfFrameSvg,
  KhanPieuSvg,
  XuongCharacter,
} from '../art/CulturalItems';
import { RACK_CONFIGS } from '../../game/rules';
import type { RackId, ScarfItem } from '../../game/types';
import { usePointerDrag } from '../../hooks/usePointerDrag';
import { playSfx } from '../../utils/voice';

interface ThoCamStageProps {
  selectedRackId: RackId | null;
  scarves: ScarfItem[];
  revealedFrameCount: number;
  highlightSlots?: boolean;
  isCompleted: boolean;
  isSpeaking?: boolean;
  onSelectRack: (rackId: RackId) => void;
  onHangScarf: (scarfId: string, rackId: RackId, hookIndex: number) => void;
  onReturnScarf: (scarfId: string) => void;
  onReplayVoice: () => void;
}

export const ThoCamStage: React.FC<ThoCamStageProps> = ({
  selectedRackId,
  scarves,
  revealedFrameCount,
  highlightSlots = false,
  isCompleted,
  isSpeaking = false,
  onSelectRack,
  onHangScarf,
  onReturnScarf,
  onReplayVoice,
}) => {
  const [selectedScarfId, setSelectedScarfId] = useState<string | null>(null);
  const [hoveredSlot, setHoveredSlot] = useState<{ rackId: RackId; hookIndex: number } | null>(null);
  const slotRefs = useRef<Map<string, HTMLButtonElement>>(new Map());
  const tableRef = useRef<HTMLDivElement | null>(null);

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

  const { activeDrag, draggingId, startDrag } = usePointerDrag({
    disabled: isCompleted,
    onTapItem: (scarfId) => {
      const scarf = scarves.find((s) => s.id === scarfId);
      if (!scarf) return;
      if (scarf.location === 'rack') {
        playSfx('place');
        onReturnScarf(scarfId);
        setSelectedScarfId(null);
        return;
      }
      playSfx('pickup');
      setSelectedScarfId((prev) => (prev === scarfId ? null : scarfId));
    },
    onDragMove: (_id, x, y) => {
      const hit = findSlotAtPoint(x, y);
      if (hit && (!selectedRackId || hit.rackId === selectedRackId)) {
        setHoveredSlot(hit);
      } else {
        setHoveredSlot(null);
      }
    },
    onDropItem: (scarfId, x, y) => {
      setHoveredSlot(null);
      const hit = findSlotAtPoint(x, y);
      if (hit) {
        // Allow drop on selected frame, or auto-select if no frame chosen yet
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
      if (isInsideTable(x, y)) {
        playSfx('place');
        onReturnScarf(scarfId);
        setSelectedScarfId(null);
      }
    },
  });

  const visibleRacks = isCompleted
    ? RACK_CONFIGS.filter((r) => r.id === 'rack-4')
    : RACK_CONFIGS;

  const tableScarves = scarves.filter((s) => s.location === 'table');

  return (
    <div className="relative w-full h-full overflow-hidden">
      {/* Layer 1: Static Stall Background */}
      <div className="absolute inset-0 z-0">
        <ThoCamStallBg />
      </div>

      {/* Layer 2: Three Grounded Bamboo Display Frames (3, 5, 4 equal-width slots standing on stall ground behind table) */}
      <div className="absolute top-[24%] left-[5.5%] w-[62.5%] h-[49%] z-10 flex items-end justify-center gap-5">
        {visibleRacks.map((rack, rackIdx) => {
          const isVisible = isCompleted || rackIdx < revealedFrameCount;
          const innerW = rack.hookCount * BAMBOO_FRAME_SLOT_W;
          const totalW = innerW + BAMBOO_FRAME_PAD_X * 2;
          const totalAllW = 12 * BAMBOO_FRAME_SLOT_W + 6 * BAMBOO_FRAME_PAD_X; // 780

          if (!isVisible) {
            return (
              <div
                key={rack.id}
                style={{ width: `calc((100% - 40px) * ${totalW} / ${totalAllW})` }}
                className="h-full pointer-events-none"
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
              style={{
                width: isCompleted ? '36%' : `calc((100% - 40px) * ${totalW} / ${totalAllW})`,
                aspectRatio: `${totalW} / ${BAMBOO_FRAME_H}`,
                maxHeight: '100%',
              }}
              className={`animate-gentle-pop relative transition-opacity duration-200 ${
                isDimmed ? 'opacity-45 hover:opacity-80' : ''
              }`}
            >
              {/* Crisp precision SVG bamboo frame grounded on the table */}
              <BambooScarfFrameSvg
                slotCount={rack.hookCount}
                isSelected={isSelected}
                isCompleted={isCompleted}
                className="w-full h-full pointer-events-none"
              />

              {/* Clickable top horizontal bamboo pole button to select/switch this frame */}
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
                    top: `${(10 / BAMBOO_FRAME_H) * 100}%`,
                    height: `${(28 / BAMBOO_FRAME_H) * 100}%`,
                  }}
                  className="absolute z-10 cursor-pointer rounded-full focus-visible:outline-sky-500"
                />
              )}

              {/* Equal-width interactive slot buttons aligned precisely between vertical bamboo poles */}
              <div
                style={{
                  left: `${(BAMBOO_FRAME_PAD_X / totalW) * 100}%`,
                  width: `${(innerW / totalW) * 100}%`,
                  top: `${(18 / BAMBOO_FRAME_H) * 100}%`,
                  height: `${(162 / BAMBOO_FRAME_H) * 100}%`,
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
                      className={`relative flex flex-col items-center justify-start pt-0 px-0.5 cursor-pointer transition-colors rounded-lg ${
                        highlightSlots
                          ? 'bg-amber-300/20 ring-2 ring-amber-400/75'
                          : isHovered || canAcceptTap
                            ? 'bg-sky-200/40 ring-2 ring-sky-400'
                            : !isSelected && !isCompleted
                              ? ''
                              : 'hover:bg-amber-100/20'
                      }`}
                    >
                      {/* Draped Khăn Piêu wrapping OVER the top horizontal bamboo bar */}
                      {hungScarf && draggingId !== hungScarf.id && (
                        <div
                          onPointerDown={startDrag(hungScarf.id)}
                          className="-mt-[6%] w-[88%] max-w-[66px] cursor-grab active:cursor-grabbing touch-none drop-shadow-sm"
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

      {/* Layer 3: Foreground 3/4 Wooden Table holding unhung Khăn Piêu clearly in front of the frame legs */}
      <div
        ref={tableRef}
        data-testid="tho-cam-table"
        onClick={(e) => {
          if (e.target === e.currentTarget && selectedScarfId) setSelectedScarfId(null);
        }}
        className="absolute bottom-[1%] left-[9%] w-[58%] h-[23.5%] z-20"
      >
        {tableScarves.map((scarf) => {
          const isBeingDragged = draggingId === scarf.id;
          const isSelected = selectedScarfId === scarf.id;
          return (
            <button
              key={scarf.id}
              type="button"
              aria-label={`Khăn piêu ${scarf.colorIndex + 1} trên bàn`}
              onClick={(e) => e.stopPropagation()}
              onPointerDown={startDrag(scarf.id)}
              style={{
                left: `${scarf.tablePosition.x}%`,
                top: `${scarf.tablePosition.y}%`,
                transform: 'translate(-50%, -50%)',
                opacity: isBeingDragged ? 0.25 : 1,
              }}
              className={`absolute w-[23%] min-w-[78px] max-w-[128px] p-1 rounded-xl cursor-grab active:cursor-grabbing touch-none transition-transform ${
                isSelected ? 'ring-4 ring-sky-400 bg-sky-100/40 scale-105' : 'hover:scale-105'
              }`}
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
          pose={isCompleted ? 'celebrate' : isSpeaking ? 'guide' : 'idle'}
          celebrate={isCompleted}
          isSpeaking={isSpeaking}
          onClick={onReplayVoice}
        />
      </div>

      {/* Floating Drag Ghost Layer rendered in document.body so viewport coordinates stay exact */}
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
