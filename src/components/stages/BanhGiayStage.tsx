import React, { useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { BanhGiayStallBg } from '../art/FestivalBackgrounds';
import {
  BambooMetSvg,
  BananaLeafSvg,
  BanhGiaySvg,
  ServePlateSvg,
  StorageBoxSvg,
  XuongCharacter,
} from '../art/CulturalItems';
import type { BambooTray, CakeItem, CakeLocation, LeafItem, TrayId } from '../../game/types';
import { usePointerDrag } from '../../hooks/usePointerDrag';
import { playSfx } from '../../utils/voice';

interface BanhGiayStageProps {
  beat: '2_1' | '2_2' | '2_3';
  trays: BambooTray[];
  trayFoundSuccess: boolean;
  leaves: LeafItem[];
  plateCakes: CakeItem[];
  isAnimatingCakesToMet: boolean;
  animatedCakeIds: string[];
  distributionCakes: CakeItem[];
  isBoxClosed: boolean;
  highlightMet?: boolean;
  highlightPlate?: 'left' | 'right' | null;
  isSpeaking?: boolean;
  onSelectTray: (trayId: TrayId) => void;
  onMoveLeaf: (leafId: string, to: 'source' | 'met', x: number, y: number) => void;
  onMoveCake: (cakeId: string, to: 'met' | 'plate-serve' | 'box', x: number, y: number) => void;
  onReplayVoice: () => void;
}

export const BanhGiayStage: React.FC<BanhGiayStageProps> = ({
  beat,
  trays,
  trayFoundSuccess,
  leaves,
  plateCakes,
  isAnimatingCakesToMet,
  animatedCakeIds,
  distributionCakes,
  isBoxClosed,
  highlightMet = false,
  highlightPlate = null,
  isSpeaking = false,
  onSelectTray,
  onMoveLeaf,
  onMoveCake,
  onReplayVoice,
}) => {
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [hoverZone, setHoverZone] = useState<'source' | 'met' | 'plate-serve' | 'box' | null>(null);

  const metZoneRef = useRef<HTMLDivElement | null>(null);
  const leafTrayRef = useRef<HTMLDivElement | null>(null);
  const servePlateRef = useRef<HTMLDivElement | null>(null);
  const boxZoneRef = useRef<HTMLDivElement | null>(null);

  const getRelativePct = (el: HTMLElement | null, clientX: number, clientY: number) => {
    if (!el) return { inside: false, x: 50, y: 50 };
    const rect = el.getBoundingClientRect();
    const inside =
      clientX >= rect.left - 12 &&
      clientX <= rect.right + 12 &&
      clientY >= rect.top - 12 &&
      clientY <= rect.bottom + 12;
    const x = Math.max(16, Math.min(84, ((clientX - rect.left) / rect.width) * 100));
    const y = Math.max(20, Math.min(80, ((clientY - rect.top) / rect.height) * 100));
    return { inside, x, y };
  };

  // Pointer drag for Beat 2_2 (Banana Leaves)
  const leafDrag = usePointerDrag({
    disabled: beat !== '2_2' || isAnimatingCakesToMet,
    onTapItem: (leafId) => {
      playSfx('pickup');
      setSelectedItemId((prev) => (prev === leafId ? null : leafId));
    },
    onDragMove: (_id, x, y) => {
      if (getRelativePct(metZoneRef.current, x, y).inside) setHoverZone('met');
      else if (getRelativePct(leafTrayRef.current, x, y).inside) setHoverZone('source');
      else setHoverZone(null);
    },
    onDropItem: (leafId, x, y) => {
      setHoverZone(null);
      const metHit = getRelativePct(metZoneRef.current, x, y);
      if (metHit.inside) {
        playSfx('place');
        onMoveLeaf(leafId, 'met', metHit.x, metHit.y);
        setSelectedItemId(null);
        return;
      }
      const srcHit = getRelativePct(leafTrayRef.current, x, y);
      if (srcHit.inside) {
        playSfx('place');
        onMoveLeaf(leafId, 'source', srcHit.x, srcHit.y);
        setSelectedItemId(null);
      }
    },
  });

  const clampBoxCoords = (x: number, y: number) => ({
    x: Math.max(26, Math.min(74, x)),
    y: Math.max(44, Math.min(64, y)),
  });

  // Pointer drag for Beat 2_3 (Distributing 8 Cakes)
  const cakeDrag = usePointerDrag({
    disabled: beat !== '2_3' || isBoxClosed,
    onTapItem: (cakeId) => {
      playSfx('pickup');
      setSelectedItemId((prev) => (prev === cakeId ? null : cakeId));
    },
    onDragMove: (_id, x, y) => {
      if (getRelativePct(servePlateRef.current, x, y).inside) setHoverZone('plate-serve');
      else if (getRelativePct(boxZoneRef.current, x, y).inside) setHoverZone('box');
      else if (getRelativePct(metZoneRef.current, x, y).inside) setHoverZone('met');
      else setHoverZone(null);
    },
    onDropItem: (cakeId, x, y) => {
      setHoverZone(null);
      const plateHit = getRelativePct(servePlateRef.current, x, y);
      if (plateHit.inside) {
        playSfx('place');
        onMoveCake(cakeId, 'plate-serve', plateHit.x, plateHit.y);
        setSelectedItemId(null);
        return;
      }
      const boxHit = getRelativePct(boxZoneRef.current, x, y);
      if (boxHit.inside) {
        const pos = clampBoxCoords(boxHit.x, boxHit.y);
        playSfx('place');
        onMoveCake(cakeId, 'box', pos.x, pos.y);
        setSelectedItemId(null);
        return;
      }
      const metHit = getRelativePct(metZoneRef.current, x, y);
      if (metHit.inside) {
        playSfx('place');
        onMoveCake(cakeId, 'met', metHit.x, metHit.y);
        setSelectedItemId(null);
      }
    },
  });

  const handleZoneTap = (target: 'source' | 'met' | 'plate-serve' | 'box', e: React.MouseEvent<HTMLDivElement>) => {
    if (!selectedItemId) return;
    if (beat === '2_2' && (target === 'met' || target === 'source')) {
      const el = target === 'met' ? metZoneRef.current : leafTrayRef.current;
      const pos = getRelativePct(el, e.clientX, e.clientY);
      playSfx('place');
      onMoveLeaf(selectedItemId, target, pos.x, pos.y);
      setSelectedItemId(null);
    } else if (beat === '2_3' && (target === 'met' || target === 'plate-serve' || target === 'box')) {
      const el =
        target === 'plate-serve'
          ? servePlateRef.current
          : target === 'box'
            ? boxZoneRef.current
            : metZoneRef.current;
      const rawPos = getRelativePct(el, e.clientX, e.clientY);
      const pos = target === 'box' ? clampBoxCoords(rawPos.x, rawPos.y) : rawPos;
      playSfx('place');
      onMoveCake(selectedItemId, target, pos.x, pos.y);
      setSelectedItemId(null);
    }
  };

  // Precomputed scatter coordinates inside the Mẹt for when tap-moving without cursor offset
  const metLeaves = leaves.filter((l) => l.location === 'met');
  const sourceLeaves = leaves.filter((l) => l.location === 'source');

  const renderBeat1 = () => {
    const visibleTrays = trayFoundSuccess ? trays.filter((t) => t.id === 'tray-0') : trays;
    return (
      <div className="absolute bottom-[10%] left-[6%] w-[64%] h-[36%] z-20 flex items-center justify-around gap-3">
        {visibleTrays.map((tray) => {
          const showLid = !tray.isOpen && !trayFoundSuccess;
          return (
            <button
              key={tray.id}
              type="button"
              data-testid={tray.id}
              disabled={trayFoundSuccess}
              onClick={() => {
                playSfx('lid');
                onSelectTray(tray.id);
              }}
              className="group relative flex flex-col items-center justify-center w-[31%] min-w-[140px] p-2 rounded-2xl hover:scale-[1.03] active:scale-[0.98] transition-transform cursor-pointer focus-visible:outline-sky-500"
              aria-label={`Mẹt có thẻ số ${tray.cakeCount}`}
            >
              <BambooMetSvg
                showLid={showLid}
                cakeCount={tray.cakeCount}
                className="w-full h-auto"
              />
              {/* Front number card — hidden once tray-0 is confirmed */}
              {!trayFoundSuccess && (
                <div className="-mt-2 px-5 py-1.5 rounded-xl bg-amber-50 border-[3px] border-amber-700 shadow-md text-amber-950 font-display text-2xl sm:text-3xl font-extrabold tabular-nums group-hover:border-sky-500">
                  {tray.cakeCount}
                </div>
              )}
            </button>
          );
        })}
      </div>
    );
  };

  const renderBeat2 = () => {
    const showPlatesAndTray = !isAnimatingCakesToMet || animatedCakeIds.length < plateCakes.length;
    const cakesOnLeftPlate = plateCakes.filter(
      (c) => c.location === 'plate-left' && !animatedCakeIds.includes(c.id),
    );
    const cakesOnRightPlate = plateCakes.filter(
      (c) => c.location === 'plate-right' && !animatedCakeIds.includes(c.id),
    );

    return (
      <div className="absolute top-[56%] bottom-[3%] left-[5%] w-[68%] z-20">
        {/* Left side: 2 clean white plates (2 cakes + 6 cakes) resting on the wooden table */}
        {showPlatesAndTray && (
          <div className="absolute left-0 top-[2%] w-[32%] h-[94%] flex flex-col justify-between gap-1">
            {/* Plate with 2 bánh giầy */}
            <div
              className="relative h-[46%] flex items-center justify-center transition-transform"
              data-testid="plate-2-cakes"
            >
              <ServePlateSvg
                highlight={highlightPlate === 'left' ? 'amber' : null}
                className="w-[82%] h-full pointer-events-none"
              />
              {cakesOnLeftPlate.map((cake) => (
                <div
                  key={cake.id}
                  style={{ left: `${cake.x}%`, top: `${cake.y}%`, transform: 'translate(-50%, -50%)' }}
                  className="absolute w-11 sm:w-13 pointer-events-none"
                >
                  <BanhGiaySvg className="w-full h-auto" />
                </div>
              ))}
            </div>

            {/* Plate with 6 bánh giầy */}
            <div
              className="relative h-[52%] flex items-center justify-center transition-transform"
              data-testid="plate-6-cakes"
            >
              <ServePlateSvg
                highlight={highlightPlate === 'right' ? 'amber' : null}
                className="w-[94%] h-full pointer-events-none"
              />
              {cakesOnRightPlate.map((cake) => (
                <div
                  key={cake.id}
                  style={{ left: `${cake.x}%`, top: `${cake.y}%`, transform: 'translate(-50%, -50%)' }}
                  className="absolute w-10 sm:w-12 pointer-events-none"
                >
                  <BanhGiaySvg className="w-full h-auto" />
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Center: Mẹt trống kept from Nhịp 1, resting on wooden table */}
        <div
          ref={metZoneRef}
          data-testid="met-zone"
          onClick={(e) => handleZoneTap('met', e)}
          className="absolute left-[33.5%] top-[10%] w-[36%] h-[82%] flex items-center justify-center transition-transform"
        >
          <BambooMetSvg
            showLid={false}
            highlight={
              highlightMet ? 'amber' : hoverZone === 'met' || selectedItemId ? 'sky' : null
            }
            className="w-full h-full pointer-events-none"
          />

          {/* Placed banana leaves (no auto-counter, no fixed 8 slots) */}
          {metLeaves.map((leaf, idx) => {
            const isDragged = leafDrag.draggingId === leaf.id;
            const isSelected = selectedItemId === leaf.id;
            const cakePlaced = animatedCakeIds[idx] !== undefined;
            return (
              <button
                key={leaf.id}
                type="button"
                aria-label={`Lá chuối trên mẹt`}
                onClick={(e) => e.stopPropagation()}
                onPointerDown={leafDrag.startDrag(leaf.id)}
                style={{
                  left: `${leaf.x}%`,
                  top: `${leaf.y}%`,
                  transform: `translate(-50%, -50%) rotate(${leaf.rotation}deg)`,
                  opacity: isDragged ? 0.25 : 1,
                }}
                className={`absolute w-14 sm:w-16 p-0.5 rounded-xl cursor-grab active:cursor-grabbing touch-none transition-transform ${
                  isSelected ? 'ring-3 ring-sky-500 scale-110' : 'hover:scale-105'
                }`}
              >
                {cakePlaced ? (
                  <BanhGiaySvg hasLeaf className="w-full h-auto animate-gentle-pop" />
                ) : (
                  <BananaLeafSvg className="w-full h-auto" />
                )}
              </button>
            );
          })}
        </div>

        {/* Right of table: 10 cut banana leaves placed directly on the wooden table surface */}
        {showPlatesAndTray && (
          <div
            ref={leafTrayRef}
            data-testid="leaf-tray"
            onClick={(e) => handleZoneTap('source', e)}
            className={`absolute right-0 top-[4%] w-[30.5%] h-[92%] rounded-2xl transition-all ${
              hoverZone === 'source'
                ? 'ring-2 ring-dashed ring-sky-300 bg-sky-200/10'
                : ''
            }`}
          >
            {sourceLeaves.map((leaf) => {
              const isDragged = leafDrag.draggingId === leaf.id;
              const isSelected = selectedItemId === leaf.id;
              return (
                <button
                  key={leaf.id}
                  type="button"
                  aria-label="Miếng lá chuối"
                  onClick={(e) => e.stopPropagation()}
                  onPointerDown={leafDrag.startDrag(leaf.id)}
                  style={{
                    left: `${leaf.x}%`,
                    top: `${leaf.y}%`,
                    transform: `translate(-50%, -50%) rotate(${leaf.rotation}deg)`,
                    opacity: isDragged ? 0.25 : 1,
                  }}
                  className={`absolute w-14 sm:w-16 p-0.5 rounded-lg cursor-grab active:cursor-grabbing touch-none transition-transform ${
                    isSelected ? 'ring-3 ring-sky-400 scale-110' : 'hover:scale-105'
                  }`}
                >
                  <BananaLeafSvg className="w-full h-auto" />
                </button>
              );
            })}
          </div>
        )}
      </div>
    );
  };

  const renderBeat3 = () => {
    const renderCakeButtons = (location: CakeLocation) =>
      distributionCakes
        .filter((c) => c.location === location)
        .map((cake) => {
          const isDragged = cakeDrag.draggingId === cake.id;
          const isSelected = selectedItemId === cake.id;
          return (
            <button
              key={cake.id}
              type="button"
              aria-label={
                location === 'met'
                  ? 'Bánh giầy trên mẹt'
                  : location === 'plate-serve'
                    ? 'Bánh giầy trên đĩa'
                    : 'Bánh giầy trong hộp'
              }
              onClick={(e) => e.stopPropagation()}
              onPointerDown={cakeDrag.startDrag(cake.id)}
              style={{
                left: `${cake.x}%`,
                top: `${cake.y}%`,
                transform: 'translate(-50%, -50%)',
                opacity: isDragged ? 0.25 : 1,
              }}
              className={`absolute w-12 sm:w-14 p-0.5 rounded-xl cursor-grab active:cursor-grabbing touch-none transition-transform ${
                isSelected ? 'ring-3 ring-sky-500 bg-sky-100/50 scale-110' : 'hover:scale-105'
              }`}
            >
              <BanhGiaySvg hasLeaf className="w-full h-auto" />
            </button>
          );
        });

    return (
      <div className="absolute top-[56%] bottom-[3%] left-[5%] w-[68%] z-20">
        {/* Left: Empty Serving White Plate */}
        <div
          ref={servePlateRef}
          data-testid="serve-plate"
          onClick={(e) => handleZoneTap('plate-serve', e)}
          className="absolute left-0 top-[14%] w-[31%] h-[74%] flex items-center justify-center transition-transform"
        >
          <ServePlateSvg
            highlight={hoverZone === 'plate-serve' || selectedItemId ? 'sky' : null}
            className="w-full h-full pointer-events-none"
          />
          {renderCakeButtons('plate-serve')}
        </div>

        {/* Center: Mẹt keeping 8 cakes */}
        <div
          ref={metZoneRef}
          data-testid="met-zone"
          onClick={(e) => handleZoneTap('met', e)}
          className="absolute left-[33%] top-[8%] w-[35%] h-[82%] flex items-center justify-center transition-transform"
        >
          <BambooMetSvg
            showLid={false}
            highlight={hoverZone === 'met' ? 'sky' : null}
            className="w-full h-full pointer-events-none"
          />
          {renderCakeButtons('met')}
        </div>

        {/* Right: Preservation Box (open -> closes on completion) */}
        <div
          ref={boxZoneRef}
          data-testid="storage-box"
          onClick={(e) => handleZoneTap('box', e)}
          className="absolute right-0 top-[6%] w-[30%] h-[86%] flex items-center justify-center transition-transform"
        >
          <StorageBoxSvg
            isClosed={isBoxClosed}
            highlight={Boolean(hoverZone === 'box' || selectedItemId)}
            className="w-full h-full pointer-events-none"
          />
          {!isBoxClosed && renderCakeButtons('box')}
        </div>
      </div>
    );
  };

  return (
    <div className="relative w-full h-full overflow-hidden">
      {/* Layer 1: Static Bánh Giầy Stall Background */}
      <div className="absolute inset-0 z-0">
        <BanhGiayStallBg />
      </div>

      {/* Layer 2: Interactive Table Zones per Beat */}
      {beat === '2_1' && renderBeat1()}
      {beat === '2_2' && renderBeat2()}
      {beat === '2_3' && renderBeat3()}

      {/* Layer 3: Xương on the right */}
      <div className="absolute bottom-[3%] right-[3.5%] w-[21%] max-w-[205px] h-[54%] z-20">
        <XuongCharacter
          className="w-full h-full"
          pose={(beat === '2_1' && trayFoundSuccess) || isBoxClosed ? 'celebrate' : isSpeaking ? 'guide' : 'idle'}
          celebrate={(beat === '2_1' && trayFoundSuccess) || isBoxClosed}
          isSpeaking={isSpeaking}
          onClick={onReplayVoice}
        />
      </div>

      {/* Layer 4: Drag Ghosts rendered in document.body so viewport coordinates stay exact */}
      {leafDrag.activeDrag?.hasMoved &&
        createPortal(
          <div
            data-testid="drag-ghost"
            className="pointer-events-none fixed z-50 w-16 -translate-x-1/2 -translate-y-1/2 drop-shadow-lg"
            style={{ left: leafDrag.activeDrag.currentX, top: leafDrag.activeDrag.currentY }}
          >
            <BananaLeafSvg className="w-full h-auto" />
          </div>,
          document.body,
        )}

      {cakeDrag.activeDrag?.hasMoved &&
        createPortal(
          <div
            data-testid="drag-ghost"
            className="pointer-events-none fixed z-50 w-14 -translate-x-1/2 -translate-y-1/2 drop-shadow-lg"
            style={{ left: cakeDrag.activeDrag.currentX, top: cakeDrag.activeDrag.currentY }}
          >
            <BanhGiaySvg hasLeaf className="w-full h-auto" />
          </div>,
          document.body,
        )}
    </div>
  );
};
