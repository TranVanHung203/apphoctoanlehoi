import React, { useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { TungConYardBg } from '../art/FestivalBackgrounds';
import {
  CON_BASKET_SLOTS,
  QuaConSvg,
  TungConBasketBackSvg,
  TungConBasketFrontSvg,
  XuongCharacter,
} from '../art/CulturalItems';
import type { ConBallItem } from '../../game/types';
import { usePointerDrag } from '../../hooks/usePointerDrag';
import { playSfx } from '../../utils/voice';

export interface FlyingBallState {
  id: string;
  colorVariant: number;
  progress: number;
  startX: number;
  startY: number;
  passThroughHoop: boolean;
  landingTarget: 'near' | 'far';
  landingWorldX: number;
  landingWorldY: number;
}

export type XuongTarget = 'wait' | 'mark' | 'basket' | { zoneX: number };

export type Stage3SubPhase =
  | 'beat1-prep'
  | 'beat1-recap'
  | 'beat1-throw'
  | 'beat2-auto-prep'
  | 'beat2-prep'
  | 'beat2-recap'
  | 'beat2-throw'
  | 'collect'
  | 'closing-basket'
  | 'completed';

interface TungConStageProps {
  subPhase: Stage3SubPhase;
  cameraPan: 'play' | 'far';
  balls: ConBallItem[];
  basketOpen: boolean;
  lidProgress: number;
  flyingBall: FlyingBallState | null;
  xuongTarget?: XuongTarget;
  xuongPoseOverride?: 'pickup' | 'carry' | 'throw' | null;
  xuongIsWalking?: boolean;
  heldBallVariant?: number | null;
  isInteractionLocked: boolean;
  highlightRing?: boolean;
  highlightBasket?: boolean;
  highlightCameraTarget?: 'far' | 'play' | null;
  isSpeaking?: boolean;
  onMoveBall: (
    ballId: string,
    to: 'ground-wait' | 'landed-near' | 'landed-far' | 'basket',
  ) => void;
  onPanCamera: (pan: 'play' | 'far') => void;
  onReplayVoice: () => void;
}

export const TungConStage: React.FC<TungConStageProps> = ({
  subPhase,
  cameraPan,
  balls,
  basketOpen,
  lidProgress,
  flyingBall,
  xuongTarget = 'wait',
  xuongPoseOverride = null,
  xuongIsWalking = false,
  heldBallVariant = null,
  isInteractionLocked,
  highlightRing = false,
  highlightBasket = false,
  highlightCameraTarget = null,
  isSpeaking = false,
  onMoveBall,
  onPanCamera,
  onReplayVoice,
}) => {
  const [selectedBallId, setSelectedBallId] = useState<string | null>(null);
  const [hoverTarget, setHoverTarget] = useState<
    'basket' | 'ground-wait' | 'landed-near' | 'landed-far' | null
  >(null);

  const worldRef = useRef<HTMLDivElement | null>(null);
  const groundZoneRef = useRef<HTMLDivElement | null>(null);
  const nearZoneRef = useRef<HTMLDivElement | null>(null);
  const farZoneRef = useRef<HTMLDivElement | null>(null);
  const basketZoneRef = useRef<HTMLDivElement | null>(null);

  const isPrepPhase = subPhase === 'beat1-prep' || subPhase === 'beat2-prep';
  const isCollectPhase = subPhase === 'collect';
  const isDraggingEnabled = !isInteractionLocked && (isPrepPhase || isCollectPhase);

  const isInsideEl = (el: HTMLElement | null, x: number, y: number, pad = 20) => {
    if (!el) return false;
    const r = el.getBoundingClientRect();
    return x >= r.left - pad && x <= r.right + pad && y >= r.top - pad && y <= r.bottom + pad;
  };

  const getReturnTargetForBall = (
    ball: ConBallItem,
  ): 'ground-wait' | 'landed-near' | 'landed-far' | null => {
    if (isPrepPhase) {
      return ball.lockedStarterInBeat2 ? null : 'ground-wait';
    }
    if (isCollectPhase) {
      if (ball.landedHome?.location === 'landed-far') return 'landed-far';
      if (ball.landedHome?.location === 'landed-near') return 'landed-near';
      return 'ground-wait';
    }
    return null;
  };

  const isReturnAllowedInCurrentView = (
    ball: ConBallItem,
    dest: 'ground-wait' | 'landed-near' | 'landed-far',
  ) => {
    if (isPrepPhase) return dest === 'ground-wait' && !ball.lockedStarterInBeat2;
    if (isCollectPhase) {
      if (dest === 'landed-far') return cameraPan === 'far';
      return cameraPan === 'play';
    }
    return false;
  };

  const ballDrag = usePointerDrag({
    disabled: !isDraggingEnabled,
    onTapItem: (ballId) => {
      if (!isDraggingEnabled) return;
      const tapped = balls.find((b) => b.id === ballId);
      if (!tapped) return;

      if (tapped.location === 'basket' || tapped.location === 'collected') {
        const returnDest = getReturnTargetForBall(tapped);
        if (returnDest && isReturnAllowedInCurrentView(tapped, returnDest)) {
          playSfx('place');
          onMoveBall(ballId, returnDest);
          setSelectedBallId(null);
        }
        return;
      }

      playSfx('pickup');
      setSelectedBallId((prev) => (prev === ballId ? null : ballId));
    },
    onDragMove: (ballId, x, y) => {
      const dragged = balls.find((b) => b.id === ballId);
      if (!dragged) return;

      if (isInsideEl(basketZoneRef.current, x, y, 22)) {
        if (dragged.location !== 'basket' && dragged.location !== 'collected') {
          setHoverTarget('basket');
          return;
        }
      }

      if (isPrepPhase && !dragged.lockedStarterInBeat2 && isInsideEl(groundZoneRef.current, x, y, 26)) {
        setHoverTarget('ground-wait');
        return;
      }

      if (isCollectPhase) {
        if (
          dragged.landedHome?.location === 'landed-far' &&
          cameraPan === 'far' &&
          isInsideEl(farZoneRef.current, x, y, 24)
        ) {
          setHoverTarget('landed-far');
          return;
        }
        if (
          dragged.landedHome?.location === 'landed-near' &&
          cameraPan === 'play' &&
          isInsideEl(nearZoneRef.current, x, y, 24)
        ) {
          setHoverTarget('landed-near');
          return;
        }
        if (
          !dragged.landedHome &&
          cameraPan === 'play' &&
          isInsideEl(groundZoneRef.current, x, y, 24)
        ) {
          setHoverTarget('ground-wait');
          return;
        }
      }

      setHoverTarget(null);
    },
    onDropItem: (ballId, x, y) => {
      setHoverTarget(null);
      const dragged = balls.find((b) => b.id === ballId);
      if (!dragged) return;

      // Drop into basket
      if (isInsideEl(basketZoneRef.current, x, y, 22)) {
        if (dragged.location !== 'basket' && dragged.location !== 'collected') {
          playSfx('place');
          onMoveBall(ballId, 'basket');
          setSelectedBallId(null);
        }
        return;
      }

      // Drop back out from basket onto field/ground
      if (dragged.location === 'basket' || dragged.location === 'collected') {
        const returnDest = getReturnTargetForBall(dragged);
        if (!returnDest || !isReturnAllowedInCurrentView(dragged, returnDest)) return;

        const droppedOnField =
          isInsideEl(groundZoneRef.current, x, y, 28) ||
          isInsideEl(nearZoneRef.current, x, y, 28) ||
          isInsideEl(farZoneRef.current, x, y, 28) ||
          (isInsideEl(worldRef.current, x, y, 0) && !isInsideEl(basketZoneRef.current, x, y, 16));

        if (droppedOnField) {
          playSfx('place');
          onMoveBall(ballId, returnDest);
          setSelectedBallId(null);
        }
      }
    },
  });

  // Bamboo hoop center in 1840x720 world coordinates: (725, 128) -> (39.40%, 15.45%)
  const HOOP_WORLD_X = 39.4;
  const HOOP_WORLD_Y = 15.45;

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
          x: (flyingBall.startX + HOOP_WORLD_X) * 0.5,
          y: Math.min(flyingBall.startY, HOOP_WORLD_Y) - 13,
        };
        const p2 = { x: HOOP_WORLD_X, y: HOOP_WORLD_Y };
        x = (1 - u) * (1 - u) * p0.x + 2 * (1 - u) * u * p1.x + u * u * p2.x;
        y = (1 - u) * (1 - u) * p0.y + 2 * (1 - u) * u * p1.y + u * u * p2.y;
      } else {
        const v = (t - 0.62) / 0.38;
        const p0 = { x: HOOP_WORLD_X, y: HOOP_WORLD_Y };
        const p1 = {
          x: (HOOP_WORLD_X + flyingBall.landingWorldX) * 0.5,
          y: 22,
        };
        const p2 = { x: flyingBall.landingWorldX, y: flyingBall.landingWorldY };
        x = (1 - v) * (1 - v) * p0.x + 2 * (1 - v) * v * p1.x + v * v * p2.x;
        y = (1 - v) * (1 - v) * p0.y + 2 * (1 - v) * v * p1.y + v * v * p2.y;
      }
    } else {
      const p0 = { x: flyingBall.startX, y: flyingBall.startY };
      const p1 = { x: (flyingBall.startX + flyingBall.landingWorldX) * 0.5, y: 13 };
      const p2 = { x: flyingBall.landingWorldX, y: flyingBall.landingWorldY };
      x = (1 - t) * (1 - t) * p0.x + 2 * (1 - t) * t * p1.x + t * t * p2.x;
      y = (1 - t) * (1 - t) * p0.y + 2 * (1 - t) * t * p1.y + t * t * p2.y;
    }

    const scale = 1 - t * 0.2;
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

        {isBehindFrontRim && (
          <svg
            viewBox="0 0 90 90"
            style={{
              left: `${HOOP_WORLD_X}%`,
              top: `${HOOP_WORLD_Y}%`,
              transform: 'translate(-50%, -50%)',
            }}
            className="pointer-events-none absolute z-[35] w-[4.6%] aspect-square"
            aria-hidden="true"
          >
            <path d="M45 11 A34 34 0 0 0 45 79" fill="none" stroke="#DC2626" strokeWidth="9" strokeLinecap="round" />
            <path d="M45 18 A27 27 0 0 0 45 72" fill="none" stroke="#FACC15" strokeWidth="4" strokeLinecap="round" />
          </svg>
        )}

        {showHoopSparkle && (
          <div
            style={{
              left: `${HOOP_WORLD_X}%`,
              top: `${HOOP_WORLD_Y}%`,
              transform: 'translate(-50%, -50%)',
            }}
            className="pointer-events-none absolute z-[36] w-[6.4%] aspect-square"
            aria-hidden="true"
          >
            <div className="w-full h-full rounded-full border-4 border-amber-300/90 bg-amber-200/20 shadow-[0_0_24px_rgba(250,204,21,0.85)] animate-gentle-pop" />
          </div>
        )}
      </>
    );
  };

  const groundBalls = balls.filter((b) => b.location === 'ground-wait');
  const nearBalls = balls.filter((b) => b.location === 'landed-near');
  const farBalls = balls.filter((b) => b.location === 'landed-far');
  const basketBalls = balls
    .filter((b) => b.location === 'basket' || b.location === 'collected')
    .sort((a, b) => (a.basketSlot ?? 0) - (b.basketSlot ?? 0));
  const showBallsInsideBasket = basketOpen || lidProgress > 0.15;

  const isCompleted = subPhase === 'completed';

  const xuongPos =
    cameraPan === 'far'
      ? xuongTarget === 'basket'
        ? { left: '55.5%', bottom: '18%' }
        : { left: '61.5%', bottom: '18%' }
      : xuongTarget === 'wait'
        ? { left: '93.6%', bottom: '18%' }
        : xuongTarget === 'basket'
          ? { left: '89%', bottom: '18%' }
          : xuongTarget === 'mark'
            ? { left: '58.6%', bottom: '29%' }
            : {
                left: `${Math.max(58, Math.min(82, 56.8 + (xuongTarget.zoneX / 100) * 18.2 + 2))}%`,
                bottom: '21%',
              };

  return (
    <div
      ref={worldRef}
      className="relative w-full h-full overflow-clip"
      data-stage3-phase={subPhase}
      data-basket-count={basketBalls.length}
      data-ground-count={groundBalls.length}
      data-near-count={nearBalls.length}
      data-far-count={farBalls.length}
    >
      {/* Unified 1840x720 panning courtyard world */}
      <div
        data-testid="tung-con-camera"
        data-camera-pan={cameraPan}
        style={{
          width: '143.75%',
          transform: cameraPan === 'far' ? 'translateX(0%)' : 'translateX(-30.4348%)',
        }}
        className="relative h-full transition-transform duration-700 ease-in-out"
      >
        {/* Layer 1: Wide Tung Còn Courtyard Background */}
        <div className="absolute inset-0 z-0">
          <TungConYardBg showThrowingLine highlightRing={highlightRing} />
        </div>

        {/* Layer 2A: Far-side landing area (left of pole, visible when cameraPan='far') */}
        <div
          ref={farZoneRef}
          data-testid="con-far-zone"
          onClick={() => {
            if (isCollectPhase && cameraPan === 'far' && selectedBallId && !isInteractionLocked) {
              const selected = balls.find((b) => b.id === selectedBallId);
              if (selected?.landedHome?.location === 'landed-far') {
                playSfx('place');
                onMoveBall(selectedBallId, 'landed-far');
                setSelectedBallId(null);
              }
            }
          }}
          className={`absolute left-[8.2%] top-[58%] w-[21%] h-[26%] z-[18] rounded-2xl transition-colors ${
            hoverTarget === 'landed-far' ? 'bg-amber-200/20' : ''
          }`}
        >
          {farBalls.map((ball) => {
            const canPickFar = isCollectPhase && !isInteractionLocked && cameraPan === 'far';
            const isDragged = ballDrag.draggingId === ball.id;
            const isSelected = selectedBallId === ball.id;
            return (
              <button
                key={ball.id}
                type="button"
                data-testid={`ball-${ball.id}`}
                aria-label="Quả còn ở bên kia cây nêu"
                disabled={!canPickFar}
                onClick={(e) => e.stopPropagation()}
                onPointerDown={canPickFar ? ballDrag.startDrag(ball.id) : undefined}
                style={{
                  left: `${ball.x}%`,
                  top: `${ball.y}%`,
                  transform: 'translate(-50%, -50%)',
                  opacity: isDragged ? 0.25 : 1,
                }}
                className={`absolute w-12 sm:w-14 p-0.5 rounded-xl touch-none transition-transform ${
                  canPickFar ? 'cursor-grab active:cursor-grabbing hover:scale-110' : 'cursor-default'
                } ${isSelected ? 'ring-3 ring-sky-500 bg-sky-100/50 scale-110' : ''}`}
              >
                <QuaConSvg variant={ball.colorVariant} grounded className="w-full h-auto" />
              </button>
            );
          })}
        </div>

        {/* Layer 2B: Near-side landing area (between pole and throwing line) */}
        <div
          ref={nearZoneRef}
          data-testid="con-near-zone"
          onClick={() => {
            if (isCollectPhase && cameraPan === 'play' && selectedBallId && !isInteractionLocked) {
              const selected = balls.find((b) => b.id === selectedBallId);
              if (selected?.landedHome?.location === 'landed-near') {
                playSfx('place');
                onMoveBall(selectedBallId, 'landed-near');
                setSelectedBallId(null);
              }
            }
          }}
          className={`absolute left-[40.2%] top-[57%] w-[14.2%] h-[25%] z-[18] rounded-2xl transition-colors ${
            hoverTarget === 'landed-near' ? 'bg-amber-200/20' : ''
          }`}
        >
          {nearBalls.map((ball) => {
            const canPickNear = isCollectPhase && !isInteractionLocked && cameraPan === 'play';
            const isDragged = ballDrag.draggingId === ball.id;
            const isSelected = selectedBallId === ball.id;
            return (
              <button
                key={ball.id}
                type="button"
                data-testid={`ball-${ball.id}`}
                aria-label="Quả còn ở gần vạch tung"
                disabled={!canPickNear}
                onClick={(e) => e.stopPropagation()}
                onPointerDown={canPickNear ? ballDrag.startDrag(ball.id) : undefined}
                style={{
                  left: `${ball.x}%`,
                  top: `${ball.y}%`,
                  transform: 'translate(-50%, -50%)',
                  opacity: isDragged ? 0.25 : 1,
                }}
                className={`absolute w-11 sm:w-12 p-0.5 rounded-xl touch-none transition-transform ${
                  canPickNear ? 'cursor-grab active:cursor-grabbing hover:scale-110' : 'cursor-default'
                } ${isSelected ? 'ring-3 ring-sky-500 bg-sky-100/50 scale-110' : ''}`}
              >
                <QuaConSvg variant={ball.colorVariant} grounded className="w-full h-auto" />
              </button>
            );
          })}
        </div>

        {/* Layer 2C: Sandy ground waiting area behind throwing line (NO border, NO circles, NO preset slots) */}
        <div
          ref={groundZoneRef}
          data-testid="con-ground-zone"
          onClick={() => {
            if ((isPrepPhase || (isCollectPhase && cameraPan === 'play')) && selectedBallId && !isInteractionLocked) {
              const selected = balls.find((b) => b.id === selectedBallId);
              if (selected && !selected.landedHome && !selected.lockedStarterInBeat2) {
                playSfx('place');
                onMoveBall(selectedBallId, 'ground-wait');
                setSelectedBallId(null);
              }
            }
          }}
          className={`absolute left-[56.8%] top-[59%] w-[18.2%] h-[27%] z-[19] rounded-2xl transition-colors ${
            hoverTarget === 'ground-wait' ? 'bg-amber-200/20' : ''
          }`}
        >
          {groundBalls.map((ball) => {
            const isDragged = ballDrag.draggingId === ball.id;
            const isSelected = selectedBallId === ball.id;
            const canDragAway =
              !isInteractionLocked && (isPrepPhase || (isCollectPhase && cameraPan === 'play'));

            return (
              <button
                key={ball.id}
                type="button"
                data-testid={`ball-${ball.id}`}
                aria-label="Quả còn trên sân"
                disabled={!canDragAway}
                onClick={(e) => e.stopPropagation()}
                onPointerDown={canDragAway ? ballDrag.startDrag(ball.id) : undefined}
                style={{
                  left: `${ball.x}%`,
                  top: `${ball.y}%`,
                  transform: 'translate(-50%, -50%)',
                  opacity: isDragged ? 0.25 : 1,
                }}
                className={`absolute w-11 sm:w-12 p-0.5 rounded-xl touch-none transition-transform ${
                  canDragAway ? 'cursor-grab active:cursor-grabbing hover:scale-110' : 'cursor-default'
                } ${isSelected ? 'ring-3 ring-sky-500 bg-sky-100/50 scale-110' : ''}`}
              >
                <QuaConSvg variant={ball.colorVariant} grounded className="w-full h-auto" />
              </button>
            );
          })}
        </div>

        {/* Layer 2D: Wide-mouth Bamboo Basket (holds up to all 9 balls without overlap) */}
        <div
          ref={basketZoneRef}
          data-testid="con-basket"
          data-open={basketOpen ? 'true' : 'false'}
          data-count={basketBalls.length}
          onClick={() => {
            if (!isDraggingEnabled) return;
            if (selectedBallId) {
              playSfx('place');
              onMoveBall(selectedBallId, 'basket');
              setSelectedBallId(null);
            }
          }}
          style={{
            left: cameraPan === 'far' ? '40.5%' : '73.8%',
          }}
          className={`absolute top-[58%] w-[14.2%] h-[28%] z-[20] transition-[left] duration-700 flex items-center justify-center ${
            isDraggingEnabled ? 'cursor-pointer' : ''
          }`}
        >
          {/* Back layer of basket */}
          <TungConBasketBackSvg
            highlight={
              highlightBasket
                ? 'amber'
                : hoverTarget === 'basket' || (Boolean(selectedBallId) && isDraggingEnabled)
                  ? 'sky'
                  : null
            }
            className="w-full h-full pointer-events-none"
          />

          {/* Individual interactive balls seated inside the wide-mouth basket */}
          {showBallsInsideBasket &&
            basketBalls.map((ball, idx) => {
              const slot = CON_BASKET_SLOTS[ball.basketSlot ?? idx] ?? CON_BASKET_SLOTS[0];
              const returnDest = getReturnTargetForBall(ball);
              const canDragOut =
                isDraggingEnabled &&
                !ball.lockedStarterInBeat2 &&
                returnDest !== null &&
                isReturnAllowedInCurrentView(ball, returnDest);
              const isDragged = ballDrag.draggingId === ball.id;

              return (
                <button
                  key={ball.id}
                  type="button"
                  data-testid={`ball-${ball.id}`}
                  aria-label={
                    ball.lockedStarterInBeat2
                      ? 'Quả còn Xương đã đặt sẵn trong giỏ'
                      : 'Quả còn trong giỏ, kéo để đặt lại ra sân'
                  }
                  disabled={!canDragOut}
                  onClick={(e) => e.stopPropagation()}
                  onPointerDown={canDragOut ? ballDrag.startDrag(ball.id) : undefined}
                  style={{
                    left: `${slot.xPct}%`,
                    top: `${slot.yPct}%`,
                    transform: 'translate(-50%, -50%)',
                    opacity: isDragged ? 0.22 : 1,
                  }}
                  className={`absolute z-10 w-[16.8%] min-w-[24px] p-0.5 rounded-lg touch-none transition-transform ${
                    canDragOut ? 'cursor-grab active:cursor-grabbing hover:scale-110' : 'cursor-default'
                  }`}
                >
                  <QuaConSvg variant={ball.colorVariant} className="w-full h-auto" />
                </button>
              );
            })}

          {/* Front woven belly + braided front rim + animated lid (above ball lower bases) */}
          <TungConBasketFrontSvg
            isOpen={basketOpen}
            lidProgress={lidProgress}
            className="absolute inset-0 z-20 w-full h-full pointer-events-none"
          />
        </div>

        {/* Layer 2E: Xương Character inside the panning world */}
        <div
          data-testid="tung-con-xuong"
          data-xuong-target={
            typeof xuongTarget === 'string' ? xuongTarget : `zone-${Math.round(xuongTarget.zoneX)}`
          }
          style={{ left: xuongPos.left, bottom: xuongPos.bottom, transform: 'translateX(-50%)' }}
          className="absolute w-[10.8%] max-w-[160px] h-[40%] z-20 transition-[left,bottom] duration-[460ms] ease-in-out"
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
            celebrate={isCompleted}
            isSpeaking={isSpeaking}
            isWalking={xuongIsWalking}
            onClick={isInteractionLocked ? undefined : onReplayVoice}
          />
        </div>

        {/* Layer 3: Flying Quả Còn Animation inside panning world */}
        {renderFlyingBall()}
      </div>

      {/* Layer 4: Camera pan buttons during final collection (lets student find far-side or play-side balls) */}
      {isCollectPhase && !isInteractionLocked && cameraPan === 'play' && (
        <div className="absolute left-5 bottom-5 z-30 animate-gentle-pop">
          <button
            type="button"
            data-testid="pan-far-button"
            onClick={() => onPanCamera('far')}
            className={`inline-flex items-center gap-2 px-4 py-3 rounded-2xl font-extrabold text-sm sm:text-base shadow-[0_4px_0_#0369A1] border-[3px] cursor-pointer transition-all whitespace-nowrap shrink-0 ${
              highlightCameraTarget === 'far'
                ? 'bg-amber-400 border-amber-600 text-amber-950 ring-4 ring-amber-200 scale-105 shadow-[0_4px_0_#B45309]'
                : 'bg-[#0EA5E9] hover:bg-[#0284C7] border-[#38BDF8] text-white'
            }`}
          >
            <ArrowLeft className="w-5 h-5 stroke-[2.8]" />
            <span>Sang bên kia</span>
          </button>
        </div>
      )}

      {isCollectPhase && !isInteractionLocked && cameraPan === 'far' && (
        <div className="absolute right-5 top-[24%] z-30 animate-gentle-pop">
          <button
            type="button"
            data-testid="pan-play-button"
            onClick={() => onPanCamera('play')}
            className={`inline-flex items-center gap-2 px-4 py-3 rounded-2xl font-extrabold text-sm sm:text-base shadow-[0_4px_0_#0369A1] border-[3px] cursor-pointer transition-all whitespace-nowrap shrink-0 ${
              highlightCameraTarget === 'play'
                ? 'bg-amber-400 border-amber-600 text-amber-950 ring-4 ring-amber-200 scale-105 shadow-[0_4px_0_#B45309]'
                : 'bg-[#0EA5E9] hover:bg-[#0284C7] border-[#38BDF8] text-white'
            }`}
          >
            <span>Quay lại</span>
            <ArrowRight className="w-5 h-5 stroke-[2.8]" />
          </button>
        </div>
      )}

      {/* Drag Ghost */}
      {ballDrag.activeDrag?.hasMoved &&
        createPortal(
          <div
            data-testid="drag-ghost"
            className="pointer-events-none fixed z-50 w-14 -translate-x-1/2 -translate-y-1/2 drop-shadow-lg"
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
