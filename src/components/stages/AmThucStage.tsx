import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AmThucStallBg } from '../art/FestivalBackgrounds';
import {
  ComLamBasketSvg,
  ComLamTubeSvg,
  FoodBagSvg,
  ServePlateSvg,
  XuongCharacter,
  getComLamSlotLayout,
  getFoodBagSlotLayout,
} from '../art/CulturalItems';
import type { ComLamBasket, ComLamTube } from '../../game/types';
import { getBeat3SourceBasketIds, getTargetBasketId } from '../../game/rules';
import { usePointerDrag } from '../../hooks/usePointerDrag';
import { playSfx } from '../../utils/voice';
import { NumberChoiceBar } from './NumberChoiceBar';

export type Beat23Phase = 'ask-sum' | 'merge-tubes' | 'completed';

interface AmThucStageProps {
  beat: '2_1' | '2_2' | '2_3' | '2_4';
  baskets: ComLamBasket[];
  tubes: ComLamTube[];
  revealedWrongBasketId: string | null;
  isBeat1Locked: boolean;
  basketZeroSuccess: boolean;
  isRowSortLocked: boolean;
  beat23Phase: Beat23Phase;
  sumChoices: number[];
  isSumLocked: boolean;
  isSplitLocked: boolean;
  isBagClosed: boolean;
  beat24Completed: boolean;
  highlightSourceBaskets?: boolean;
  isSpeaking?: boolean;
  onSelectBasketZero: (basketId: string) => void;
  onSwapRowBasket: (draggedBasketId: string, targetRowIndex: 0 | 1 | 2 | 3) => void;
  onSelectSumChoice: (value: number) => void;
  onMoveTubeInMerge: (tubeId: string, destinationBasketId: string) => void;
  onMoveTubeInSplit: (tubeId: string, destination: 'plate' | 'bag' | 'basket') => void;
  onReplayVoice: () => void;
}

const PLATE_TUBE_SLOTS_SINGLE = [{ xPct: 50, yPct: 53, rot: -4 }];

const PLATE_TUBE_SLOTS_MULTI = [
  { xPct: 31, yPct: 34, rot: -5 },
  { xPct: 68, yPct: 36, rot: 4 },
  { xPct: 31, yPct: 65, rot: 6 },
  { xPct: 68, yPct: 64, rot: -4 },
  { xPct: 50, yPct: 49, rot: -1 },
];

export const AmThucStage: React.FC<AmThucStageProps> = ({
  beat,
  baskets,
  tubes,
  revealedWrongBasketId,
  isBeat1Locked,
  basketZeroSuccess,
  isRowSortLocked,
  beat23Phase,
  sumChoices,
  isSumLocked,
  isSplitLocked,
  isBagClosed,
  beat24Completed,
  highlightSourceBaskets = false,
  isSpeaking = false,
  onSelectBasketZero,
  onSwapRowBasket,
  onSelectSumChoice,
  onMoveTubeInMerge,
  onMoveTubeInSplit,
  onReplayVoice,
}) => {
  const [selectedBasketId, setSelectedBasketId] = useState<string | null>(null);
  const [selectedTubeId, setSelectedTubeId] = useState<string | null>(null);
  const [hoveredRowSlot, setHoveredRowSlot] = useState<0 | 1 | 2 | 3 | null>(null);
  const [hoverContainer, setHoverContainer] = useState<string | null>(null);

  const rowSlotRefs = useRef<(HTMLDivElement | null)[]>([]);
  const targetBasketRef = useRef<HTMLDivElement | null>(null);
  const plateRef = useRef<HTMLDivElement | null>(null);
  const bagRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setSelectedBasketId(null);
    setSelectedTubeId(null);
    setHoveredRowSlot(null);
    setHoverContainer(null);
  }, [beat]);

  const targetBasketId = getTargetBasketId(baskets);
  const beat3SourceIds = getBeat3SourceBasketIds(baskets);

  const getTubesInBasket = (basketId: string) =>
    tubes.filter((t) => t.location === 'basket' && t.basketId === basketId);

  const isPointInsideEl = (el: HTMLElement | null, clientX: number, clientY: number, pad = 14) => {
    if (!el) return false;
    const rect = el.getBoundingClientRect();
    return (
      clientX >= rect.left - pad &&
      clientX <= rect.right + pad &&
      clientY >= rect.top - pad &&
      clientY <= rect.bottom + pad
    );
  };

  const findRowSlotAtPoint = (clientX: number, clientY: number): 0 | 1 | 2 | 3 | null => {
    for (let i = 0; i < 4; i++) {
      if (isPointInsideEl(rowSlotRefs.current[i], clientX, clientY, 10)) {
        return i as 0 | 1 | 2 | 3;
      }
    }
    return null;
  };

  // Beat 2_2: Drag or tap-to-swap closed baskets across the 4 horizontal table slots
  const basketDrag = usePointerDrag({
    disabled: beat !== '2_2' || isRowSortLocked,
    onTapItem: (basketId) => {
      const tapped = baskets.find((b) => b.id === basketId && b.role === 'table-row');
      if (!tapped) return;
      if (selectedBasketId && selectedBasketId !== basketId) {
        playSfx('place');
        onSwapRowBasket(selectedBasketId, tapped.rowIndex as 0 | 1 | 2 | 3);
        setSelectedBasketId(null);
        return;
      }
      playSfx('pickup');
      setSelectedBasketId((prev) => (prev === basketId ? null : basketId));
    },
    onDragMove: (_id, x, y) => {
      setHoveredRowSlot(findRowSlotAtPoint(x, y));
    },
    onDropItem: (basketId, x, y) => {
      setHoveredRowSlot(null);
      const slot = findRowSlotAtPoint(x, y);
      if (slot !== null) {
        playSfx('place');
        onSwapRowBasket(basketId, slot);
        setSelectedBasketId(null);
      }
    },
  });

  // Beat 2_3 (merge-tubes) & Beat 2_4 (split): Drag or tap-to-place individual Cơm Lam tubes
  const isSplitFrozen = beat24Completed || isSplitLocked;
  const isTubeDragDisabled =
    (beat === '2_3' && beat23Phase !== 'merge-tubes') ||
    (beat === '2_4' && isSplitFrozen) ||
    (beat !== '2_3' && beat !== '2_4');

  const tubeDrag = usePointerDrag({
    disabled: isTubeDragDisabled,
    onTapItem: (tubeId) => {
      const tappedTube = tubes.find((t) => t.id === tubeId);
      if (!tappedTube) return;

      if (beat === '2_3' && beat23Phase === 'merge-tubes') {
        if (selectedTubeId && selectedTubeId !== tubeId) {
          const carried = tubes.find((t) => t.id === selectedTubeId);
          if (carried && tappedTube.basketId) {
            if (
              tappedTube.basketId === targetBasketId ||
              tappedTube.basketId === carried.originBasketId
            ) {
              playSfx('place');
              onMoveTubeInMerge(selectedTubeId, tappedTube.basketId);
              setSelectedTubeId(null);
              return;
            }
          }
        }
        playSfx('pickup');
        setSelectedTubeId((prev) => (prev === tubeId ? null : tubeId));
        return;
      }

      if (beat === '2_4' && !isSplitFrozen) {
        if (selectedTubeId && selectedTubeId !== tubeId) {
          const dest: 'plate' | 'bag' | 'basket' =
            tappedTube.location === 'plate'
              ? 'plate'
              : tappedTube.location === 'bag'
                ? 'bag'
                : 'basket';
          playSfx('place');
          onMoveTubeInSplit(selectedTubeId, dest);
          setSelectedTubeId(null);
          return;
        }
        playSfx('pickup');
        setSelectedTubeId((prev) => (prev === tubeId ? null : tubeId));
      }
    },
    onDragMove: (tubeId, x, y) => {
      const tube = tubes.find((t) => t.id === tubeId);
      if (!tube) return;
      if (beat === '2_3' && beat23Phase === 'merge-tubes') {
        if (isPointInsideEl(targetBasketRef.current, x, y)) {
          setHoverContainer(targetBasketId);
          return;
        }
        const origBasket = baskets.find((b) => b.id === tube.originBasketId);
        if (origBasket && isPointInsideEl(rowSlotRefs.current[origBasket.rowIndex], x, y)) {
          setHoverContainer(origBasket.id);
          return;
        }
        setHoverContainer(null);
      } else if (beat === '2_4' && !isSplitFrozen) {
        if (isPointInsideEl(plateRef.current, x, y)) {
          setHoverContainer('plate');
        } else if (isPointInsideEl(bagRef.current, x, y)) {
          setHoverContainer('bag');
        } else if (isPointInsideEl(targetBasketRef.current, x, y)) {
          setHoverContainer(targetBasketId);
        } else {
          setHoverContainer(null);
        }
      }
    },
    onDropItem: (tubeId, x, y) => {
      setHoverContainer(null);
      const tube = tubes.find((t) => t.id === tubeId);
      if (!tube) return;

      if (beat === '2_3' && beat23Phase === 'merge-tubes') {
        if (isPointInsideEl(targetBasketRef.current, x, y)) {
          playSfx('place');
          onMoveTubeInMerge(tubeId, targetBasketId);
          setSelectedTubeId(null);
          return;
        }
        const origBasket = baskets.find((b) => b.id === tube.originBasketId);
        if (origBasket && isPointInsideEl(rowSlotRefs.current[origBasket.rowIndex], x, y)) {
          playSfx('place');
          onMoveTubeInMerge(tubeId, origBasket.id);
          setSelectedTubeId(null);
        }
        return;
      }

      if (beat === '2_4' && !isSplitFrozen) {
        if (isPointInsideEl(plateRef.current, x, y)) {
          playSfx('place');
          onMoveTubeInSplit(tubeId, 'plate');
          setSelectedTubeId(null);
          return;
        }
        if (isPointInsideEl(bagRef.current, x, y)) {
          playSfx('place');
          onMoveTubeInSplit(tubeId, 'bag');
          setSelectedTubeId(null);
          return;
        }
        if (isPointInsideEl(targetBasketRef.current, x, y)) {
          playSfx('place');
          onMoveTubeInSplit(tubeId, 'basket');
          setSelectedTubeId(null);
        }
      }
    },
  });

  const handleContainerTap = (destId: string) => {
    if (!selectedTubeId) return;
    if (beat === '2_3' && beat23Phase === 'merge-tubes') {
      const carried = tubes.find((t) => t.id === selectedTubeId);
      if (!carried) return;
      if (destId === targetBasketId || destId === carried.originBasketId) {
        playSfx('place');
        onMoveTubeInMerge(selectedTubeId, destId);
        setSelectedTubeId(null);
      }
    } else if (beat === '2_4' && !isSplitFrozen) {
      if (destId === 'plate' || destId === 'bag' || destId === targetBasketId) {
        playSfx('place');
        onMoveTubeInSplit(
          selectedTubeId,
          destId === 'plate' ? 'plate' : destId === 'bag' ? 'bag' : 'basket',
        );
        setSelectedTubeId(null);
      }
    }
  };

  /** Transparent interactive hit targets aligned over the tubes rendered inside container SVGs */
  const renderInteractiveTubes = (
    containerTubes: ComLamTube[],
    layout: Array<{ xPct: number; yPct: number; rot: number }>,
    ariaLabel: string,
  ) =>
    containerTubes.map((tube, idx) => {
      const slot = layout[idx % layout.length];
      return (
        <button
          key={tube.id}
          type="button"
          data-testid={tube.id}
          aria-label={ariaLabel}
          onPointerDown={tubeDrag.startDrag(tube.id)}
          onClick={(e) => {
            if (!selectedTubeId || selectedTubeId === tube.id) {
              e.stopPropagation();
            }
          }}
          style={{
            left: `${slot.xPct}%`,
            top: `${slot.yPct}%`,
            transform: `translate(-50%, -50%) rotate(${slot.rot}deg)`,
          }}
          className="absolute w-[15%] min-w-[20px] max-w-[28px] h-[38%] z-10 p-0 rounded-lg bg-transparent border-0 cursor-grab active:cursor-grabbing touch-none focus-visible:outline-2 focus-visible:outline-sky-500"
        />
      );
    });

  // Beat 2_1: 5 identical closed bamboo baskets with front tags [6, 0, 2, 8, 3]
  const renderBeat1 = () => {
    const ordered = baskets
      .filter((b) => b.role === 'initial-row')
      .sort((a, b) => a.rowIndex - b.rowIndex);
    const gridSlots = [
      'col-span-2',
      'col-span-2',
      'col-span-2',
      'col-start-2 col-span-2',
      'col-start-4 col-span-2',
    ];

    return (
      <div className="absolute top-[50%] bottom-[2%] left-[5%] w-[68%] z-20 grid grid-cols-6 grid-rows-2 gap-x-2 gap-y-1 items-center justify-items-center">
        {ordered.map((basket, idx) => {
          const basketTubes = getTubesInBasket(basket.id);
          const isZeroChosen = basketZeroSuccess && basket.initialCount === 0;
          const isPeekingWrong = revealedWrongBasketId === basket.id;
          const isOpen = isZeroChosen || isPeekingWrong;
          return (
            <button
              key={basket.id}
              type="button"
              data-testid={basket.id}
              data-basket-open={isOpen ? 'true' : 'false'}
              disabled={basketZeroSuccess || isBeat1Locked}
              onClick={() => {
                playSfx('lid');
                onSelectBasketZero(basket.id);
              }}
              aria-label={`Giỏ tre đậy nắp có thẻ số ${basket.initialCount}`}
              className={`${gridSlots[idx] ?? 'col-span-2'} group relative flex items-center justify-center w-[84%] max-w-[172px] p-1 rounded-2xl hover:scale-[1.04] active:scale-[0.98] disabled:cursor-default transition-transform cursor-pointer focus-visible:outline-sky-500 ${
                isZeroChosen ? 'scale-105' : ''
              }`}
            >
              <ComLamBasketSvg
                tubes={basketTubes}
                numberTag={basket.initialCount}
                isOpen={isOpen}
                hideLid={false}
                highlight={isZeroChosen ? 'amber' : isPeekingWrong ? 'sky' : null}
                className="w-full h-auto"
              />
            </button>
          );
        })}
      </div>
    );
  };

  // Beat 2_2 (4 closed baskets on row) & Beat 2_3 (ONLY 2 open source baskets 2 & 3; 6 & 8 are retired/hidden)
  const renderTableRowBaskets = () => {
    if (beat === '2_1' || beat === '2_4') return null;

    const visibleSlotIndices: Array<0 | 1 | 2 | 3> =
      beat === '2_3' ? [0, 1] : [0, 1, 2, 3];

    const rowWrapperClass =
      beat === '2_3'
        ? 'absolute top-[47%] left-[12%] w-[48%] max-w-[430px] h-[25%] z-20 grid grid-cols-2 gap-6 sm:gap-10 items-center px-1'
        : 'absolute top-[50%] left-[5%] w-[67%] h-[24%] z-20 grid grid-cols-4 gap-2 sm:gap-4 items-center px-1';

    return (
      <div data-testid="com-lam-row" className={rowWrapperClass}>
        {visibleSlotIndices.map((slotIdx) => {
          const occupant = baskets.find(
            (b) => b.role === 'table-row' && b.rowIndex === slotIdx,
          );
          if (!occupant) {
            return (
              <div
                key={slotIdx}
                ref={(el) => {
                  rowSlotRefs.current[slotIdx] = el;
                }}
                data-testid={`row-slot-${slotIdx}`}
                className="h-full"
              />
            );
          }

          const basketTubes = getTubesInBasket(occupant.id);
          const isSortActive = beat === '2_2' && !isRowSortLocked;
          const isSourceInBeat3 = beat === '2_3' && beat3SourceIds.includes(occupant.id);
          const isInteractiveTubesBeat3 =
            isSourceInBeat3 && beat23Phase === 'merge-tubes';
          const isOpen = beat === '2_3';
          const isDraggedBasket = basketDrag.draggingId === occupant.id;
          const isSelectedBasket = isSortActive && selectedBasketId === occupant.id;
          const isHoveredSlot = isSortActive && hoveredRowSlot === slotIdx;

          // Live count for Beat 3 open source baskets (2->1->0, 3->2->1->0); fixed initialCount when closed in Beat 2
          const tagValue = isSourceInBeat3 ? basketTubes.length : occupant.initialCount;

          const carriedTube = selectedTubeId
            ? tubes.find((t) => t.id === selectedTubeId)
            : null;
          const canReceiveReturnTube =
            isInteractiveTubesBeat3 &&
            carriedTube?.originBasketId === occupant.id &&
            carriedTube.basketId !== occupant.id;

          let highlight: 'amber' | 'sky' | null = null;
          if (isSourceInBeat3 && highlightSourceBaskets && beat23Phase === 'ask-sum') {
            highlight = 'amber';
          } else if (
            isHoveredSlot ||
            isSelectedBasket ||
            hoverContainer === occupant.id ||
            canReceiveReturnTube
          ) {
            highlight = 'sky';
          }

          return (
            <div
              key={occupant.id}
              ref={(el) => {
                rowSlotRefs.current[slotIdx] = el;
              }}
              data-testid={`row-slot-${slotIdx}`}
              onClick={() => {
                if (canReceiveReturnTube) {
                  handleContainerTap(occupant.id);
                }
              }}
              className="relative h-full flex items-center justify-center"
            >
              <div
                data-testid={occupant.id}
                data-basket-count={tagValue}
                data-basket-open={isOpen ? 'true' : 'false'}
                onPointerDown={isSortActive ? basketDrag.startDrag(occupant.id) : undefined}
                role={isSortActive ? 'button' : undefined}
                tabIndex={isSortActive ? 0 : undefined}
                aria-label={
                  isSortActive
                    ? `Giỏ đậy nắp có thẻ số ${tagValue}`
                    : isSourceInBeat3
                      ? `Giỏ mở còn ${tagValue} ống cơm lam`
                      : `Giỏ có thẻ số ${tagValue}`
                }
                style={{ opacity: isDraggedBasket ? 0.25 : 1 }}
                className={`relative w-[94%] max-w-[162px] rounded-2xl transition-transform ${
                  isSortActive
                    ? 'cursor-grab active:cursor-grabbing touch-none hover:scale-[1.04]'
                    : canReceiveReturnTube
                      ? 'cursor-pointer'
                      : 'cursor-default'
                } ${isSelectedBasket ? 'scale-105' : ''}`}
              >
                <ComLamBasketSvg
                  tubes={basketTubes}
                  numberTag={tagValue}
                  isOpen={isOpen}
                  hideLid={beat === '2_3'}
                  highlight={highlight}
                  showInternalTubes={isOpen}
                  draggedTubeId={tubeDrag.draggingId}
                  selectedTubeId={selectedTubeId}
                  className="w-full h-auto pointer-events-none"
                />
                {isInteractiveTubesBeat3 &&
                  renderInteractiveTubes(
                    basketTubes,
                    getComLamSlotLayout(basketTubes.length),
                    'Ống cơm lam',
                  )}
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  // Front target container basket (`giỏ đựng` with NO lid and NO number tag) + Beat 4 plate & food bag
  const renderFrontTargetAndSplitContainers = () => {
    if (beat === '2_1') return null;

    const targetTubes = getTubesInBasket(targetBasketId);
    const plateTubes = tubes.filter((t) => t.location === 'plate');
    const bagTubes = tubes.filter((t) => t.location === 'bag');
    const isInteractiveTarget =
      (beat === '2_3' && beat23Phase === 'merge-tubes') ||
      (beat === '2_4' && !isSplitFrozen);

    const carriedTube = selectedTubeId ? tubes.find((t) => t.id === selectedTubeId) : null;
    const canTapTarget =
      isInteractiveTarget &&
      carriedTube !== undefined &&
      carriedTube !== null &&
      carriedTube.basketId !== targetBasketId;

    const canTapPlate =
      beat === '2_4' &&
      !isSplitFrozen &&
      carriedTube !== undefined &&
      carriedTube !== null &&
      carriedTube.location !== 'plate';

    const canTapBag =
      beat === '2_4' &&
      !isSplitFrozen &&
      !isBagClosed &&
      carriedTube !== undefined &&
      carriedTube !== null &&
      carriedTube.location !== 'bag';

    const targetPositionClass =
      beat === '2_4'
        ? 'bottom-[4%] left-[29.5%] w-[20%] max-w-[185px]'
        : 'bottom-[2%] left-[26%] w-[21%] max-w-[195px]';

    return (
      <>
        {beat === '2_4' && (
          <div
            ref={plateRef}
            data-testid="com-lam-plate"
            aria-label="Đĩa đựng cơm lam"
            onClick={() => {
              if (canTapPlate) {
                handleContainerTap('plate');
              }
            }}
            className={`absolute bottom-[4%] left-[4%] w-[24%] max-w-[225px] h-[24%] z-20 flex items-center justify-center rounded-2xl ${
              canTapPlate ? 'cursor-pointer' : ''
            }`}
          >
            <ServePlateSvg
              highlight={hoverContainer === 'plate' || canTapPlate ? 'sky' : null}
              className="w-full h-full pointer-events-none"
            />
            {plateTubes.map((tube, idx) => {
              const slots =
                plateTubes.length === 1 ? PLATE_TUBE_SLOTS_SINGLE : PLATE_TUBE_SLOTS_MULTI;
              const slot = slots[idx % slots.length];
              const isDragged = tubeDrag.draggingId === tube.id;
              const isSelected = selectedTubeId === tube.id;
              return (
                <button
                  key={tube.id}
                  type="button"
                  data-testid={tube.id}
                  disabled={isSplitFrozen}
                  aria-label="Ống cơm lam trên đĩa"
                  onPointerDown={!isSplitFrozen ? tubeDrag.startDrag(tube.id) : undefined}
                  onClick={(e) => {
                    if (!selectedTubeId || selectedTubeId === tube.id) {
                      e.stopPropagation();
                    }
                  }}
                  style={{
                    left: `${slot.xPct}%`,
                    top: `${slot.yPct}%`,
                    transform: `translate(-50%, -50%) rotate(${slot.rot}deg)`,
                    opacity: isDragged ? 0.25 : 1,
                  }}
                  className={`absolute ${
                    plateTubes.length === 1 ? 'w-[44%] max-w-[98px]' : 'w-[36%] max-w-[82px]'
                  } z-10 p-0.5 rounded-xl touch-none transition-transform ${
                    isSplitFrozen
                      ? 'cursor-default'
                      : 'cursor-grab active:cursor-grabbing hover:scale-105'
                  } ${isSelected ? 'ring-3 ring-sky-500 bg-sky-100/50 scale-105 z-20' : ''}`}
                >
                  <ComLamTubeSvg
                    variant={tube.variant}
                    orientation="lying"
                    className="w-full h-auto"
                  />
                </button>
              );
            })}
          </div>
        )}

        <div
          ref={targetBasketRef}
          data-testid="target-empty-basket"
          data-basket-open="true"
          aria-label="Giỏ đựng cơm lam"
          onClick={() => {
            if (canTapTarget) {
              handleContainerTap(targetBasketId);
            }
          }}
          className={`absolute ${targetPositionClass} aspect-[210/182] z-20 flex items-center justify-center rounded-2xl ${
            canTapTarget ? 'cursor-pointer' : ''
          }`}
        >
          <ComLamBasketSvg
            tubes={targetTubes}
            numberTag={null}
            isOpen
            hideLid={beat !== '2_2'}
            highlight={hoverContainer === targetBasketId || canTapTarget ? 'sky' : null}
            showInternalTubes
            draggedTubeId={tubeDrag.draggingId}
            selectedTubeId={selectedTubeId}
            className="w-full h-auto pointer-events-none"
          />
          {isInteractiveTarget &&
            renderInteractiveTubes(
              targetTubes,
              getComLamSlotLayout(targetTubes.length),
              'Ống cơm lam trong giỏ',
            )}
        </div>

        {beat === '2_4' && (
          <div
            ref={bagRef}
            data-testid="com-lam-bag"
            data-bag-closed={isBagClosed ? 'true' : 'false'}
            aria-label={isBagClosed ? 'Túi cơm lam đã đóng' : 'Túi đựng thức ăn đang mở'}
            onClick={() => {
              if (canTapBag) {
                handleContainerTap('bag');
              }
            }}
            className={`absolute bottom-[4%] left-[51%] w-[22%] max-w-[205px] aspect-[210/205] z-20 flex items-center justify-center rounded-2xl ${
              canTapBag ? 'cursor-pointer' : ''
            }`}
          >
            <FoodBagSvg
              tubes={bagTubes}
              isClosed={isBagClosed}
              showInternalTubes
              draggedTubeId={tubeDrag.draggingId}
              selectedTubeId={selectedTubeId}
              highlight={hoverContainer === 'bag' || canTapBag ? 'sky' : null}
              className="w-full h-auto pointer-events-none"
            />
            {isInteractiveTarget &&
              !isBagClosed &&
              renderInteractiveTubes(
                bagTubes,
                getFoodBagSlotLayout(bagTubes.length),
                'Ống cơm lam trong túi',
              )}
          </div>
        )}
      </>
    );
  };

  return (
    <div className="relative w-full h-full overflow-clip">
      {/* Layer 1: Clean Minimalist Thai Cuisine Stall Background */}
      <div className="absolute inset-0 z-0">
        <AmThucStallBg />
      </div>

      {/* Layer 2: Beat 2_3 Step 1 Sum Choice Bar */}
      {beat === '2_3' && beat23Phase === 'ask-sum' && (
        <div className="pointer-events-none absolute top-[31%] left-[9%] w-[54%] z-30 flex justify-center">
          <NumberChoiceBar
            choices={sumChoices}
            disabled={isSumLocked}
            onSelect={onSelectSumChoice}
            ariaLabelPrefix="Chọn tổng số ống cơm lam"
          />
        </div>
      )}

      {/* Interactive Table Layers */}
      {beat === '2_1' && renderBeat1()}
      {renderTableRowBaskets()}
      {renderFrontTargetAndSplitContainers()}

      {/* Layer 3: Xương on the right */}
      <div className="absolute bottom-[3%] right-[3.5%] w-[21%] max-w-[205px] h-[54%] z-20">
        <XuongCharacter
          className="w-full h-full"
          pose={
            (beat === '2_1' && basketZeroSuccess) ||
            (beat === '2_3' && beat23Phase === 'completed') ||
            beat24Completed
              ? 'celebrate'
              : isSpeaking
                ? 'guide'
                : 'idle'
          }
          celebrate={(beat === '2_1' && basketZeroSuccess) || beat24Completed}
          isSpeaking={isSpeaking}
          onClick={onReplayVoice}
        />
      </div>

      {/* Layer 4: Drag Ghosts */}
      {basketDrag.activeDrag?.hasMoved &&
        createPortal(
          <div
            data-testid="drag-ghost"
            className="pointer-events-none fixed z-50 w-36 -translate-x-1/2 -translate-y-1/2 drop-shadow-xl"
            style={{
              left: basketDrag.activeDrag.currentX,
              top: basketDrag.activeDrag.currentY,
            }}
          >
            {(() => {
              const dragged = baskets.find((b) => b.id === basketDrag.activeDrag?.id);
              const draggedTubes = dragged ? getTubesInBasket(dragged.id) : [];
              return (
                <ComLamBasketSvg
                  tubes={draggedTubes}
                  numberTag={dragged?.initialCount ?? null}
                  isOpen={false}
                  hideLid={false}
                  className="w-full h-auto"
                />
              );
            })()}
          </div>,
          document.body,
        )}

      {tubeDrag.activeDrag?.hasMoved &&
        createPortal(
          <div
            data-testid="drag-ghost"
            className="pointer-events-none fixed z-50 w-11 -translate-x-1/2 -translate-y-1/2 drop-shadow-lg"
            style={{
              left: tubeDrag.activeDrag.currentX,
              top: tubeDrag.activeDrag.currentY,
            }}
          >
            <ComLamTubeSvg
              variant={tubes.find((t) => t.id === tubeDrag.activeDrag?.id)?.variant ?? 0}
              orientation="upright"
              className="w-full h-auto"
            />
          </div>,
          document.body,
        )}
    </div>
  );
};
