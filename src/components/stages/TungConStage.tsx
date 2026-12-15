import React, { useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { TungConYardBg } from '../art/FestivalBackgrounds';
import { QuaConSvg, XuongCharacter } from '../art/CulturalItems';
import type { ConBallItem, SortConBallItem } from '../../game/types';
import { usePointerDrag } from '../../hooks/usePointerDrag';
import { playSfx } from '../../utils/voice';

export interface FlyingBallState {
  id: string;
  colorVariant: number;
  numberBadge?: number;
  progress: number;
  startX: number;
  startY: number;
  passThroughHoop: boolean;
}

export type XuongTarget = 'wait' | 'mark' | { zoneX: number };

interface TungConStageProps {
  beat: '3_1' | '3_2';
  isCompleted?: boolean;
  sortBalls: SortConBallItem[];
  isSortSuccess: boolean;
  balls: ConBallItem[];
  flyingBall: FlyingBallState | null;
  xuongTarget?: XuongTarget;
  xuongPoseOverride?: 'pickup' | 'carry' | 'throw' | null;
  xuongIsWalking?: boolean;
  heldBallVariant?: number | null;
  heldBallNumber?: number | null;
  isInteractionLocked: boolean;
  highlightRing?: boolean;
  highlightConZone?: boolean;
  isSpeaking?: boolean;
  onPlaceSortBall: (ballId: string, slotIndex: 0 | 1 | 2 | null) => void;
  onMoveConBall: (ballId: string, to: 'reserve' | 'xuong', x: number, y: number) => void;
  onReplayVoice: () => void;
}

const SLOT_POSITIONS = [
  { left: '20%', label: 'Vị trí 1 bên trái' },
  { left: '50%', label: 'Vị trí 2 ở giữa' },
  { left: '80%', label: 'Vị trí 3 bên phải' },
] as const;

export const TungConStage: React.FC<TungConStageProps> = ({
  beat,
  isCompleted = false,
  sortBalls,
  isSortSuccess,
  balls,
  flyingBall,
  xuongTarget = 'wait',
  xuongPoseOverride = null,
  xuongIsWalking = false,
  heldBallVariant = null,
  heldBallNumber = null,
  isInteractionLocked,
  highlightRing = false,
  highlightConZone = false,
  isSpeaking = false,
  onPlaceSortBall,
  onMoveConBall,
  onReplayVoice,
}) => {
  const [selectedSortId, setSelectedSortId] = useState<string | null>(null);
  const [hoveredSlot, setHoveredSlot] = useState<0 | 1 | 2 | null>(null);

  const [selectedBallId, setSelectedBallId] = useState<string | null>(null);
  const [nearXuongZone, setNearXuongZone] = useState(false);

  const slotRefs = useRef<(HTMLDivElement | null)[]>([]);
  const sortSourceRef = useRef<HTMLDivElement | null>(null);
  const reserveZoneRef = useRef<HTMLDivElement | null>(null);
  const xuongZoneRef = useRef<HTMLDivElement | null>(null);

  const findSlotAtPoint = (x: number, y: number): 0 | 1 | 2 | null => {
    for (let i = 0; i < slotRefs.current.length; i++) {
      const el = slotRefs.current[i];
      if (!el) continue;
      const r = el.getBoundingClientRect();
      if (x >= r.left - 18 && x <= r.right + 18 && y >= r.top - 18 && y <= r.bottom + 18) {
        return i as 0 | 1 | 2;
      }
    }
    return null;
  };

  const isInsideEl = (el: HTMLElement | null, x: number, y: number) => {
    if (!el) return { inside: false, rx: 50, ry: 50 };
    const r = el.getBoundingClientRect();
    const inside = x >= r.left - 14 && x <= r.right + 14 && y >= r.top - 14 && y <= r.bottom + 14;
    const rx = Math.max(16, Math.min(84, ((x - r.left) / r.width) * 100));
    const ry = Math.max(22, Math.min(78, ((y - r.top) / r.height) * 100));
    return { inside, rx, ry };
  };

  // Drag & Tap for Beat 3_1 (3 numbered Quả Còn)
  const sortDrag = usePointerDrag({
    disabled: beat !== '3_1' || isSortSuccess || isInteractionLocked,
    onTapItem: (ballId) => {
      const tapped = sortBalls.find((b) => b.id === ballId);
      if (!tapped || tapped.location === 'thrown') return;
      if (selectedSortId && selectedSortId !== ballId && tapped.location === 'zone' && tapped.slotIndex !== null) {
        playSfx('place');
        onPlaceSortBall(selectedSortId, tapped.slotIndex);
        setSelectedSortId(null);
        return;
      }
      playSfx('pickup');
      setSelectedSortId((prev) => (prev === ballId ? null : ballId));
    },
    onDragMove: (_id, x, y) => {
      setHoveredSlot(findSlotAtPoint(x, y));
    },
    onDropItem: (ballId, x, y) => {
      setHoveredSlot(null);
      const sIdx = findSlotAtPoint(x, y);
      if (sIdx !== null) {
        playSfx('place');
        onPlaceSortBall(ballId, sIdx);
        setSelectedSortId(null);
        return;
      }
      if (isInsideEl(sortSourceRef.current, x, y).inside) {
        playSfx('place');
        onPlaceSortBall(ballId, null);
        setSelectedSortId(null);
      }
    },
  });

  // Drag & Tap for Beat 3_2 (5 unnumbered reserve Quả Còn)
  const ballDrag = usePointerDrag({
    disabled: beat !== '3_2' || isInteractionLocked,
    onTapItem: (ballId) => {
      const tappedBall = balls.find((b) => b.id === ballId);
      if (selectedBallId && selectedBallId !== ballId && tappedBall && tappedBall.location !== 'thrown') {
        const selectedBall = balls.find((b) => b.id === selectedBallId);
        if (selectedBall && selectedBall.location !== tappedBall.location) {
          playSfx('place');
          const nextX = tappedBall.x > 64 ? tappedBall.x - 16 : tappedBall.x + 16;
          const nextY = Math.max(28, Math.min(72, tappedBall.y));
          onMoveConBall(selectedBallId, tappedBall.location, nextX, nextY);
          setSelectedBallId(null);
          return;
        }
      }
      playSfx('pickup');
      setSelectedBallId((prev) => (prev === ballId ? null : ballId));
    },
    onDragMove: (_id, x, y) => {
      const hit = isInsideEl(xuongZoneRef.current, x, y);
      setNearXuongZone(hit.inside);
    },
    onDropItem: (ballId, x, y) => {
      setNearXuongZone(false);
      const xuongHit = isInsideEl(xuongZoneRef.current, x, y);
      if (xuongHit.inside) {
        playSfx('place');
        onMoveConBall(ballId, 'xuong', xuongHit.rx, xuongHit.ry);
        setSelectedBallId(null);
        return;
      }
      const resHit = isInsideEl(reserveZoneRef.current, x, y);
      if (resHit.inside) {
        playSfx('place');
        onMoveConBall(ballId, 'reserve', resHit.rx, resHit.ry);
        setSelectedBallId(null);
      }
    },
  });

  // Exact hoop center in 1360x713 <main> aligning with TungConYardBg translate(145, 92) circle(22, 36)
  const HOOP_X = 13.04;
  const HOOP_Y = 15.43;

  const renderFlyingBall = () => {
    if (!flyingBall) return null;
    const t = flyingBall.progress;
    let x: number;
    let y: number;

    if (flyingBall.passThroughHoop) {
      if (t <= 0.62) {
        const u = t / 0.62;
        const p0 = { x: flyingBall.startX, y: flyingBall.startY };
        const p1 = {
          x: (flyingBall.startX + HOOP_X) * 0.5,
          y: Math.min(flyingBall.startY, HOOP_Y) - 13,
        };
        const p2 = { x: HOOP_X, y: HOOP_Y };
        x = (1 - u) * (1 - u) * p0.x + 2 * (1 - u) * u * p1.x + u * u * p2.x;
        y = (1 - u) * (1 - u) * p0.y + 2 * (1 - u) * u * p1.y + u * u * p2.y;
      } else {
        const v = (t - 0.62) / 0.38;
        const p0 = { x: HOOP_X, y: HOOP_Y };
        const p1 = { x: 8.0, y: 19.5 };
        const p2 = { x: 4.6, y: 63 };
        x = (1 - v) * (1 - v) * p0.x + 2 * (1 - v) * v * p1.x + v * v * p2.x;
        y = (1 - v) * (1 - v) * p0.y + 2 * (1 - v) * v * p1.y + v * v * p2.y;
      }
    } else {
      const p0 = { x: flyingBall.startX, y: flyingBall.startY };
      const p1 = { x: (flyingBall.startX + 12) * 0.5, y: 12 };
      const p2 = { x: 8.5, y: 64 };
      x = (1 - t) * (1 - t) * p0.x + 2 * (1 - t) * t * p1.x + t * t * p2.x;
      y = (1 - t) * (1 - t) * p0.y + 2 * (1 - t) * t * p1.y + t * t * p2.y;
    }

    const scale = 1 - t * 0.22;
    const rot = t * 520;
    const isBehindFrontRim = flyingBall.passThroughHoop && t >= 0.55 && t <= 0.72;
    const showHoopSparkle = flyingBall.passThroughHoop && t >= 0.58 && t <= 0.9;

    return (
      <>
        <div
          data-testid="flying-con-ball"
          data-pass-hoop={flyingBall.passThroughHoop ? 'true' : 'false'}
          className="pointer-events-none absolute z-30 w-12 sm:w-14"
          style={{
            left: `${x}%`,
            top: `${y}%`,
            transform: `translate(-50%, -50%) scale(${scale}) rotate(${rot}deg)`,
          }}
        >
          <QuaConSvg
            variant={flyingBall.colorVariant}
            numberBadge={flyingBall.numberBadge}
            className="w-full h-auto"
          />
        </div>

        {/* Front half of bamboo hoop drawn over ball as it passes cleanly THROUGH the ring */}
        {isBehindFrontRim && (
          <svg
            viewBox="0 0 90 90"
            style={{ left: `${HOOP_X}%`, top: `${HOOP_Y}%`, transform: 'translate(-50%, -50%)' }}
            className="pointer-events-none absolute z-[35] w-[6.6%] aspect-square"
            aria-hidden="true"
          >
            <path d="M45 11 A34 34 0 0 0 45 79" fill="none" stroke="#DC2626" strokeWidth="9" strokeLinecap="round" />
            <path d="M45 18 A27 27 0 0 0 45 72" fill="none" stroke="#FACC15" strokeWidth="4" strokeLinecap="round" />
          </svg>
        )}

        {showHoopSparkle && (
          <div
            style={{ left: `${HOOP_X}%`, top: `${HOOP_Y}%`, transform: 'translate(-50%, -50%)' }}
            className="pointer-events-none absolute z-[36] w-[9%] aspect-square"
            aria-hidden="true"
          >
            <div className="w-full h-full rounded-full border-4 border-amber-300/90 bg-amber-200/20 shadow-[0_0_24px_rgba(250,204,21,0.85)] animate-gentle-pop" />
          </div>
        )}
      </>
    );
  };

  const reserveBalls = balls.filter((b) => b.location === 'reserve');
  const xuongBalls = balls.filter((b) => b.location === 'xuong');
  const sourceSortBalls = sortBalls.filter((b) => b.location === 'source');

  const isZoneHighlighted =
    highlightConZone ||
    nearXuongZone ||
    (beat === '3_2' && Boolean(selectedBallId) && !isInteractionLocked);

  return (
    <div className="relative w-full h-full overflow-hidden">
      {/* Layer 1: Static Tung Còn Courtyard Background (same background across both beats) */}
      <div className="absolute inset-0 z-0">
        <TungConYardBg showThrowingLine highlightRing={highlightRing} />
      </div>

      {/* Layer 2A: Left 5 unnumbered reserve Quả Còn (non-interactive in Beat 3_1, interactive in Beat 3_2) */}
      <div
        ref={reserveZoneRef}
        data-testid="con-reserve-zone"
        onClick={(e) => {
          if (beat !== '3_2' || !selectedBallId || isInteractionLocked) return;
          const hit = isInsideEl(reserveZoneRef.current, e.clientX, e.clientY);
          playSfx('place');
          onMoveConBall(selectedBallId, 'reserve', hit.rx, hit.ry);
          setSelectedBallId(null);
        }}
        className={`absolute bottom-[4.5%] left-[19%] w-[26.5%] h-[21%] z-[18] ${
          beat === '3_2' && !isInteractionLocked ? 'pointer-events-auto' : 'pointer-events-none'
        }`}
      >
        {reserveBalls.map((ball) => {
          const isDragged = ballDrag.draggingId === ball.id;
          const isSelected = selectedBallId === ball.id;
          if (beat === '3_1') {
            return (
              <div
                key={ball.id}
                aria-label="Quả còn dự phòng"
                style={{
                  left: `${ball.x}%`,
                  top: `${ball.y}%`,
                  transform: 'translate(-50%, -50%)',
                }}
                className="pointer-events-none absolute w-11 sm:w-12 p-0.5"
              >
                <QuaConSvg variant={ball.colorVariant} className="w-full h-auto drop-shadow" />
              </div>
            );
          }

          return (
            <button
              key={ball.id}
              type="button"
              aria-label="Quả còn dự phòng"
              disabled={isInteractionLocked}
              onClick={(e) => e.stopPropagation()}
              onPointerDown={ballDrag.startDrag(ball.id)}
              style={{
                left: `${ball.x}%`,
                top: `${ball.y}%`,
                transform: 'translate(-50%, -50%)',
                opacity: isDragged ? 0.25 : 1,
              }}
              className={`absolute w-11 sm:w-12 p-0.5 rounded-xl cursor-grab active:cursor-grabbing touch-none transition-transform ${
                isSelected ? 'ring-3 ring-sky-500 bg-sky-100/50 scale-110' : 'hover:scale-110'
              }`}
            >
              <QuaConSvg variant={ball.colorVariant} className="w-full h-auto drop-shadow" />
            </button>
          );
        })}
      </div>

      {/* Layer 2B: Dashed sandy ground placement zone in front of Xương (keeps sandy dirt color — no mat/tray) */}
      <div
        ref={xuongZoneRef}
        data-testid="con-xuong-zone"
        onClick={(e) => {
          if (beat !== '3_2' || !selectedBallId || isInteractionLocked) return;
          const hit = isInsideEl(xuongZoneRef.current, e.clientX, e.clientY);
          playSfx('place');
          onMoveConBall(selectedBallId, 'xuong', hit.rx, hit.ry);
          setSelectedBallId(null);
        }}
        className={`absolute bottom-[16%] left-[48%] w-[30%] h-[20%] z-[19] rounded-[28px] border-[3.5px] border-dashed transition-colors pointer-events-auto ${
          isZoneHighlighted
            ? 'border-sky-600 bg-sky-200/30 ring-4 ring-sky-300/60'
            : 'border-amber-800/75 bg-[#EFE0B7]/15'
        }`}
      >
        {/* Beat 3_1: 3 horizontal positions directly on the sandy ground */}
        {beat === '3_1' &&
          SLOT_POSITIONS.map((pos, idx) => {
            const slotIdx = idx as 0 | 1 | 2;
            const placed = sortBalls.find(
              (b) => b.location === 'zone' && b.slotIndex === slotIdx,
            );
            const isHovered = hoveredSlot === slotIdx;
            return (
              <div
                key={slotIdx}
                ref={(el) => {
                  slotRefs.current[slotIdx] = el;
                }}
                data-testid={`con-sort-slot-${slotIdx}`}
                style={{ left: pos.left, top: '50%', transform: 'translate(-50%, -50%)' }}
                className={`absolute w-16 h-16 sm:w-20 sm:h-20 rounded-full border-2 border-dashed flex items-center justify-center transition-all ${
                  isHovered || (selectedSortId && !placed && !isInteractionLocked)
                    ? 'border-sky-600 bg-sky-100/45 ring-3 ring-sky-300 scale-105'
                    : 'border-amber-800/55 bg-[#EFE0B7]/20'
                }`}
              >
                {placed ? (
                  <button
                    type="button"
                    aria-label={`Quả còn số ${placed.value} tại ${pos.label}`}
                    disabled={isSortSuccess || isInteractionLocked}
                    onClick={(e) => e.stopPropagation()}
                    onPointerDown={sortDrag.startDrag(placed.id)}
                    style={{ opacity: sortDrag.draggingId === placed.id ? 0.25 : 1 }}
                    className={`w-14 sm:w-16 p-0.5 rounded-xl cursor-grab active:cursor-grabbing touch-none transition-transform ${
                      selectedSortId === placed.id
                        ? 'ring-3 ring-sky-500 bg-sky-100/50 scale-110'
                        : 'hover:scale-105'
                    }`}
                  >
                    <QuaConSvg
                      variant={placed.colorVariant}
                      numberBadge={placed.value}
                      className="w-full h-auto drop-shadow"
                    />
                  </button>
                ) : (
                  <button
                    type="button"
                    aria-label={`${pos.label}, đang trống`}
                    disabled={isSortSuccess || isInteractionLocked}
                    onClick={() => {
                      if (isSortSuccess || isInteractionLocked || !selectedSortId) return;
                      playSfx('place');
                      onPlaceSortBall(selectedSortId, slotIdx);
                      setSelectedSortId(null);
                    }}
                    className="w-full h-full rounded-full cursor-pointer"
                  />
                )}
              </div>
            );
          })}

        {/* Beat 3_2: Internal 3 positions hidden; free-placement of added reserve Quả Còn */}
        {beat === '3_2' &&
          xuongBalls.map((ball) => {
            const isDragged = ballDrag.draggingId === ball.id;
            const isSelected = selectedBallId === ball.id;
            return (
              <button
                key={ball.id}
                type="button"
                aria-label="Quả còn đã chọn để tung"
                disabled={isInteractionLocked}
                onClick={(e) => e.stopPropagation()}
                onPointerDown={ballDrag.startDrag(ball.id)}
                style={{
                  left: `${ball.x}%`,
                  top: `${ball.y}%`,
                  transform: 'translate(-50%, -50%)',
                  opacity: isDragged ? 0.25 : 1,
                }}
                className={`absolute z-10 w-11 sm:w-12 p-0.5 rounded-xl cursor-grab active:cursor-grabbing touch-none transition-transform ${
                  isSelected ? 'ring-3 ring-sky-500 bg-sky-100/50 scale-110' : 'hover:scale-110'
                }`}
              >
                <QuaConSvg variant={ball.colorVariant} className="w-full h-auto drop-shadow" />
              </button>
            );
          })}
      </div>

      {/* Layer 2C: Beat 3_1 bottom ground area holding the 3 numbered Quả Còn before sorting */}
      {beat === '3_1' && !isSortSuccess && (
        <div
          ref={sortSourceRef}
          data-testid="con-sort-source"
          onClick={() => {
            if (selectedSortId && !isSortSuccess && !isInteractionLocked) {
              playSfx('place');
              onPlaceSortBall(selectedSortId, null);
              setSelectedSortId(null);
            }
          }}
          className="absolute bottom-[2.5%] left-[48%] w-[30%] h-[12.5%] z-[19]"
        >
          {sourceSortBalls.map((ball) => {
            const isDragged = sortDrag.draggingId === ball.id;
            const isSelected = selectedSortId === ball.id;
            const leftPct = SLOT_POSITIONS[ball.homeIndex]?.left ?? '50%';
            return (
              <button
                key={ball.id}
                type="button"
                aria-label={`Quả còn số ${ball.value}`}
                disabled={isInteractionLocked}
                onClick={(e) => e.stopPropagation()}
                onPointerDown={sortDrag.startDrag(ball.id)}
                style={{
                  left: leftPct,
                  top: '50%',
                  transform: 'translate(-50%, -50%)',
                  opacity: isDragged ? 0.25 : 1,
                }}
                className={`absolute w-14 sm:w-16 p-0.5 rounded-xl cursor-grab active:cursor-grabbing touch-none transition-transform ${
                  isSelected ? 'ring-3 ring-sky-500 bg-sky-100/50 scale-110' : 'hover:scale-110'
                }`}
              >
                <QuaConSvg
                  variant={ball.colorVariant}
                  numberBadge={ball.value}
                  className="w-full h-auto drop-shadow"
                />
              </button>
            );
          })}
        </div>
      )}

      {/* Layer 3: Xương standing / walking between waiting spot, pickup spot, and single throwing line */}
      {(() => {
        const pos =
          xuongTarget === 'wait'
            ? { left: '86%', bottom: '18%' }
            : xuongTarget === 'mark'
              ? { left: '34.5%', bottom: '32%' }
              : {
                  left: `${Math.max(52, Math.min(82, 48 + (xuongTarget.zoneX / 100) * 30 + 4.2))}%`,
                  bottom: '21%',
                };

        return (
          <div
            data-testid="tung-con-xuong"
            data-xuong-target={
              typeof xuongTarget === 'string' ? xuongTarget : `zone-${Math.round(xuongTarget.zoneX)}`
            }
            style={{ left: pos.left, bottom: pos.bottom, transform: 'translateX(-50%)' }}
            className="absolute w-[15%] max-w-[155px] h-[40%] z-20 transition-[left,bottom] duration-[460ms] ease-in-out"
          >
            <XuongCharacter
              className="w-full h-full"
              pose={
                xuongPoseOverride
                  ? xuongPoseOverride
                  : flyingBall
                    ? 'throw'
                    : isCompleted
                      ? 'celebrate'
                      : isSpeaking
                        ? 'guide'
                        : 'idle'
              }
              heldBallVariant={heldBallVariant}
              heldBallNumber={heldBallNumber}
              celebrate={isCompleted}
              isSpeaking={isSpeaking}
              isWalking={xuongIsWalking}
              onClick={isInteractionLocked ? undefined : onReplayVoice}
            />
          </div>
        );
      })()}

      {/* Layer 4: Flying Quả Còn Animation + Drag Ghosts */}
      {renderFlyingBall()}

      {sortDrag.activeDrag?.hasMoved &&
        createPortal(
          <div
            data-testid="drag-ghost"
            className="pointer-events-none fixed z-50 w-16 -translate-x-1/2 -translate-y-1/2 drop-shadow-xl"
            style={{ left: sortDrag.activeDrag.currentX, top: sortDrag.activeDrag.currentY }}
          >
            {(() => {
              const b = sortBalls.find((item) => item.id === sortDrag.activeDrag?.id);
              return b ? (
                <QuaConSvg
                  variant={b.colorVariant}
                  numberBadge={b.value}
                  className="w-full h-auto"
                />
              ) : null;
            })()}
          </div>,
          document.body,
        )}

      {ballDrag.activeDrag?.hasMoved &&
        createPortal(
          <div
            data-testid="drag-ghost"
            className="pointer-events-none fixed z-50 w-14 -translate-x-1/2 -translate-y-1/2 drop-shadow-xl"
            style={{ left: ballDrag.activeDrag.currentX, top: ballDrag.activeDrag.currentY }}
          >
            <QuaConSvg
              variant={balls.find((b) => b.id === ballDrag.activeDrag?.id)?.colorVariant ?? 0}
              className="w-full h-auto"
            />
          </div>,
          document.body,
        )}
    </div>
  );
};
