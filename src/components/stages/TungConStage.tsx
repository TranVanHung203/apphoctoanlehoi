import React, { useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { TungConYardBg } from '../art/FestivalBackgrounds';
import { QuaConSvg, XuongCharacter } from '../art/CulturalItems';
import type { ConBallItem, DistanceCardItem } from '../../game/types';
import { usePointerDrag } from '../../hooks/usePointerDrag';
import { playSfx } from '../../utils/voice';

export interface FlyingBallState {
  id: string;
  colorVariant: number;
  progress: number;
  startX: number;
  startY: number;
  passThroughHoop: boolean;
}

interface TungConStageProps {
  beat: '3_1' | '3_2';
  isCompleted?: boolean;
  cards: DistanceCardItem[];
  showBoardsAndCards: boolean;
  isSortSuccess: boolean;
  balls: ConBallItem[];
  flyingBall: FlyingBallState | null;
  xuongLocation?: 'wait' | 'zone' | 0 | 1 | 2;
  xuongPoseOverride?: 'pickup' | 'carry' | 'throw' | null;
  xuongIsWalking?: boolean;
  heldBallVariant?: number | null;
  isInteractionLocked: boolean;
  highlightRing?: boolean;
  highlightBaseline?: boolean;
  highlightConZone?: boolean;
  isSpeaking?: boolean;
  onPlaceCard: (cardId: string, boardIndex: number | null) => void;
  onMoveConBall: (ballId: string, to: 'reserve' | 'xuong', x: number, y: number) => void;
  onReplayVoice: () => void;
}

const BOARD_POSITIONS = [
  { left: '29.5%', label: 'Vị trí gần nhất' },
  { left: '44%', label: 'Vị trí ở giữa' },
  { left: '60%', label: 'Vị trí xa nhất' },
];

export const TungConStage: React.FC<TungConStageProps> = ({
  beat,
  isCompleted = false,
  cards,
  showBoardsAndCards,
  isSortSuccess,
  balls,
  flyingBall,
  xuongLocation = 'wait',
  xuongPoseOverride = null,
  xuongIsWalking = false,
  heldBallVariant = null,
  isInteractionLocked,
  highlightRing = false,
  highlightBaseline = false,
  highlightConZone = false,
  isSpeaking = false,
  onPlaceCard,
  onMoveConBall,
  onReplayVoice,
}) => {
  const [selectedCardId, setSelectedCardId] = useState<string | null>(null);
  const [hoveredBoard, setHoveredBoard] = useState<number | null>(null);

  const [selectedBallId, setSelectedBallId] = useState<string | null>(null);
  const [nearXuongZone, setNearXuongZone] = useState(false);

  const boardRefs = useRef<(HTMLDivElement | null)[]>([]);
  const dockRef = useRef<HTMLDivElement | null>(null);
  const reserveZoneRef = useRef<HTMLDivElement | null>(null);
  const xuongZoneRef = useRef<HTMLDivElement | null>(null);

  const findBoardAtPoint = (x: number, y: number): number | null => {
    for (let i = 0; i < boardRefs.current.length; i++) {
      const el = boardRefs.current[i];
      if (!el) continue;
      const r = el.getBoundingClientRect();
      if (x >= r.left - 16 && x <= r.right + 16 && y >= r.top - 16 && y <= r.bottom + 16) {
        return i;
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

  // Drag for Beat 3_1 (Distance Cards)
  const cardDrag = usePointerDrag({
    disabled: beat !== '3_1' || isSortSuccess,
    onTapItem: (cardId) => {
      const card = cards.find((c) => c.id === cardId);
      if (!card) return;
      if (selectedCardId && selectedCardId !== cardId && card.boardIndex !== null) {
        playSfx('place');
        onPlaceCard(selectedCardId, card.boardIndex);
        setSelectedCardId(null);
        return;
      }
      playSfx('pickup');
      setSelectedCardId((prev) => (prev === cardId ? null : cardId));
    },
    onDragMove: (_id, x, y) => {
      setHoveredBoard(findBoardAtPoint(x, y));
    },
    onDropItem: (cardId, x, y) => {
      setHoveredBoard(null);
      const bIdx = findBoardAtPoint(x, y);
      if (bIdx !== null) {
        playSfx('place');
        onPlaceCard(cardId, bIdx);
        setSelectedCardId(null);
        return;
      }
      if (isInsideEl(dockRef.current, x, y).inside) {
        playSfx('place');
        onPlaceCard(cardId, null);
        setSelectedCardId(null);
      }
    },
  });

  // Drag for Beat 3_2 (Quả Còn)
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

  const renderCardBadge = (card: DistanceCardItem, onBoard: boolean) => {
    const isDragged = cardDrag.draggingId === card.id;
    const isSelected = selectedCardId === card.id;
    return (
      <button
        key={card.id}
        type="button"
        aria-label={`Thẻ ${card.value} bước`}
        onClick={(e) => e.stopPropagation()}
        onPointerDown={cardDrag.startDrag(card.id)}
        style={{ opacity: isDragged ? 0.25 : 1 }}
        className={`flex flex-col items-center justify-center rounded-xl border-[3px] bg-amber-100 px-3 py-1.5 sm:px-4 sm:py-2 shadow-[0_4px_0_#92400E] cursor-grab active:cursor-grabbing touch-none transition-transform ${
          onBoard ? 'w-full h-full' : 'w-20 sm:w-24'
        } ${
          isSelected
            ? 'border-sky-500 ring-4 ring-sky-300 scale-105'
            : 'border-amber-800 hover:scale-105'
        }`}
      >
        <span className="font-display text-2xl sm:text-3xl font-extrabold text-amber-950 leading-none tabular-nums">
          {card.value}
        </span>
        <span className="text-xs sm:text-sm font-bold text-amber-900 mt-0.5">bước</span>
      </button>
    );
  };

  // Exact hoop center in 1360x713 <main> aligning with TungConYardBg translate(145, 92) circle(22, 36)
  const HOOP_X = 13.04;
  const HOOP_Y = 15.43;

  // Compute parabolic arc from Xương's hand at current mark toward / through the bamboo hoop
  const renderFlyingBall = () => {
    if (!flyingBall) return null;
    const t = flyingBall.progress; // 0 -> 1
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
          <QuaConSvg variant={flyingBall.colorVariant} className="w-full h-auto" />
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

        {/* Cheerful golden sparkle burst when Quả Còn passes through the hoop */}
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

  return (
    <div className="relative w-full h-full overflow-hidden">
      {/* Layer 1: Static Tung Còn Courtyard Background */}
      <div className="absolute inset-0 z-0">
        <TungConYardBg
          showDistanceMarks={beat === '3_1' || beat === '3_2'}
          highlightRing={highlightRing}
          highlightBaseline={highlightBaseline}
        />
      </div>

      {/* Layer 2A: Beat 3_1 — Three Wooden Boards + Bottom Cards (4, 7, 2) */}
      {beat === '3_1' && showBoardsAndCards && (
        <>
          <div className="absolute inset-0 z-20 pointer-events-none">
            {BOARD_POSITIONS.map((pos, idx) => {
              const placed = cards.find((c) => c.boardIndex === idx);
              const isHovered = hoveredBoard === idx;
              return (
                <div
                  key={idx}
                  style={{ left: pos.left, top: '53%' }}
                  className="pointer-events-auto absolute -translate-x-1/2 flex flex-col items-center"
                >
                  <div
                    ref={(el) => {
                      boardRefs.current[idx] = el;
                    }}
                    data-testid={`distance-board-${idx}`}
                    className={`w-20 h-16 sm:w-24 sm:h-20 rounded-xl border-[3px] flex items-center justify-center p-1 transition-all ${
                      isHovered || (selectedCardId && !placed)
                        ? 'bg-sky-100/95 border-sky-500 ring-4 ring-sky-300 scale-105'
                        : 'bg-[#D9A76A]/92 border-[#7C4A28] hover:border-sky-400 shadow-md'
                    }`}
                  >
                    {placed ? (
                      renderCardBadge(placed, true)
                    ) : (
                      <button
                        type="button"
                        aria-label={`${pos.label}, đang trống`}
                        onClick={() => {
                          if (isSortSuccess || !selectedCardId) return;
                          playSfx('place');
                          onPlaceCard(selectedCardId, idx);
                          setSelectedCardId(null);
                        }}
                        className="w-full h-full flex items-center justify-center text-xs font-bold text-amber-950/75 cursor-pointer"
                      >
                        Đặt thẻ
                      </button>
                    )}
                  </div>
                  {/* Wooden post */}
                  <div className="w-2.5 h-8 bg-[#7C4A28] rounded-b-sm" />
                </div>
              );
            })}
          </div>

          {/* Bottom Wooden Card Dock */}
          <div
            ref={dockRef}
            data-testid="distance-dock"
            onClick={() => {
              if (selectedCardId && !isSortSuccess) {
                onPlaceCard(selectedCardId, null);
                setSelectedCardId(null);
              }
            }}
            className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 flex items-center gap-4 px-5 py-2.5 rounded-2xl bg-amber-900/20 border-2 border-amber-900/30"
          >
            {cards
              .filter((c) => c.boardIndex === null)
              .map((card) => renderCardBadge(card, false))}
            {cards.every((c) => c.boardIndex !== null) && (
              <span className="text-xs sm:text-sm font-bold text-amber-950 px-3 py-2">
                Chạm vào thẻ trên bảng để đổi hoặc trả về đây
              </span>
            )}
          </div>
        </>
      )}

      {/* Layer 2B: Beat 3_2 — Reserve Quả Còn (left ground) + Xương Quả Còn (right ground) */}
      {beat === '3_2' && (
        <div className="pointer-events-none absolute inset-0 z-[19]">
          {/* Reserve group on open left sandy ground (clear of pole, baseline & Xương's walking lane) */}
          <div
            ref={reserveZoneRef}
            data-testid="con-reserve-zone"
            onClick={(e) => {
              if (!selectedBallId || isInteractionLocked) return;
              const hit = isInsideEl(reserveZoneRef.current, e.clientX, e.clientY);
              playSfx('place');
              onMoveConBall(selectedBallId, 'reserve', hit.rx, hit.ry);
              setSelectedBallId(null);
            }}
            className="pointer-events-auto absolute bottom-[4%] left-[19.5%] w-[35%] h-[20.5%]"
          >
            {reserveBalls.map((ball) => {
              const isDragged = ballDrag.draggingId === ball.id;
              const isSelected = selectedBallId === ball.id;
              return (
                <button
                  key={ball.id}
                  type="button"
                  aria-label="Quả còn dự phòng"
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

          {/* Ground-tilted oval drop zone in front of Xương (clear of all 3 white distance marks) */}
          <div
            ref={xuongZoneRef}
            data-testid="con-xuong-zone"
            onClick={(e) => {
              if (!selectedBallId || isInteractionLocked) return;
              const hit = isInsideEl(xuongZoneRef.current, e.clientX, e.clientY);
              playSfx('place');
              onMoveConBall(selectedBallId, 'xuong', hit.rx, hit.ry);
              setSelectedBallId(null);
            }}
            className="pointer-events-auto absolute bottom-[5.5%] left-[62.5%] w-[20.5%] h-[16%]"
          >
            {/* Perspective foreshortened ground ring SVG matching sandy courtyard slope */}
            <svg
              viewBox="0 0 300 120"
              preserveAspectRatio="none"
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 w-full h-full overflow-visible"
            >
              {/* Soft ground depression shadow under front rim */}
              <ellipse cx="150" cy="65" rx="142" ry="51" fill="#C4AA70" opacity="0.28" />
              {/* Warm ground circle tilted in perspective */}
              <ellipse
                cx="150"
                cy="60"
                rx="142"
                ry="51"
                fill={
                  nearXuongZone || highlightConZone || (selectedBallId && !isInteractionLocked)
                    ? '#E0F2FE'
                    : '#FFFBEB'
                }
                fillOpacity={
                  nearXuongZone || highlightConZone || (selectedBallId && !isInteractionLocked)
                    ? '0.88'
                    : '0.72'
                }
                stroke={
                  nearXuongZone || highlightConZone || (selectedBallId && !isInteractionLocked)
                    ? '#0284C7'
                    : '#D97706'
                }
                strokeWidth="4.5"
                strokeDasharray="13 9"
              />
            </svg>
            {xuongBalls.map((ball) => {
              const isDragged = ballDrag.draggingId === ball.id;
              const isSelected = selectedBallId === ball.id;
              return (
                <button
                  key={ball.id}
                  type="button"
                  aria-label="Quả còn cạnh Xương"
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
        </div>
      )}

      {/* Layer 3: Xương standing / walking between waiting spot, pickup oval, and the 3 distance marks */}
      {(() => {
        const MARK_POSITIONS: Record<0 | 1 | 2, { left: string; bottom: string }> = {
          0: { left: '31.5%', bottom: '30%' },
          1: { left: '46%', bottom: '30%' },
          2: { left: '62%', bottom: '30%' },
        };
        const pos =
          beat !== '3_2' || xuongLocation === 'wait'
            ? { left: '87%', bottom: '20%' }
            : xuongLocation === 'zone'
              ? { left: '83.5%', bottom: '16.5%' }
              : MARK_POSITIONS[xuongLocation];

        return (
          <div
            data-testid="tung-con-xuong"
            data-xuong-location={String(beat === '3_2' ? xuongLocation : 'wait')}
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
                    : isCompleted || (beat === '3_1' && isSortSuccess)
                      ? 'celebrate'
                      : isSpeaking
                        ? 'guide'
                        : 'idle'
              }
              heldBallVariant={heldBallVariant}
              celebrate={isCompleted || (beat === '3_1' && isSortSuccess)}
              isSpeaking={isSpeaking}
              isWalking={xuongIsWalking}
              onClick={onReplayVoice}
            />
          </div>
        );
      })()}

      {/* Layer 4: Flying Quả Còn Animation + Drag Ghosts */}
      {renderFlyingBall()}

      {cardDrag.activeDrag?.hasMoved &&
        createPortal(
          <div
            data-testid="drag-ghost"
            className="pointer-events-none fixed z-50 -translate-x-1/2 -translate-y-1/2 drop-shadow-xl"
            style={{ left: cardDrag.activeDrag.currentX, top: cardDrag.activeDrag.currentY }}
          >
            {(() => {
              const c = cards.find((item) => item.id === cardDrag.activeDrag?.id);
              return c ? renderCardBadge(c, false) : null;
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
