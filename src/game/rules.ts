import { FEEDBACK_MESSAGES } from './voiceData';
import type {
  AreaId,
  ComLamBasket,
  ComLamTube,
  CompletedAreas,
  CompletedObjectives,
  ConBallItem,
  EvaluationResult,
  MathObjectiveId,
  RackConfig,
  RackId,
  ScarfItem,
} from './types';

export const GAME_CONSTANTS = {
  COM_LAM_INITIAL_COUNTS: [6, 0, 2, 8, 3] as const,
  COM_LAM_SORTED_COUNTS: [2, 3, 6, 8] as const,
  COM_LAM_TOTAL_INITIAL_TUBES: 19,
  COM_LAM_MERGE_SUM: 5,
  COM_LAM_PLATE_TARGET: 1,
  COM_LAM_BAG_TARGET: 4,
  TOTAL_CON_BALLS: 9,
  STAGE_3_BEAT1_KEEP_GROUND: 5,
  STAGE_3_BEAT1_BASKET_TARGET: 4,
  STAGE_3_BEAT2_PREPLACED: 1,
  STAGE_3_BEAT2_THROW_TOTAL: 4,
  STAGE_3_BEAT2_KEEP_GROUND: 1,
};

export const ALL_OBJECTIVE_IDS: MathObjectiveId[] = [
  'kp-1',
  'kp-2',
  'at-1',
  'at-2',
  'at-3',
  'at-4',
  'tc-1',
  'tc-2',
];

export function createInitialCompletedObjectives(): CompletedObjectives {
  return {
    'kp-1': false,
    'kp-2': false,
    'at-1': false,
    'at-2': false,
    'at-3': false,
    'at-4': false,
    'tc-1': false,
    'tc-2': false,
  };
}

export function markObjectiveCompleted(
  completed: CompletedObjectives,
  objectiveId: MathObjectiveId,
): CompletedObjectives {
  if (completed[objectiveId]) return completed;
  return { ...completed, [objectiveId]: true };
}

export function countCompletedObjectives(completed: CompletedObjectives): number {
  return ALL_OBJECTIVE_IDS.reduce((sum, id) => sum + (completed[id] ? 1 : 0), 0);
}

export function createInitialCompletedAreas(): CompletedAreas {
  return {
    'khan-pieu': false,
    'am-thuc': false,
    'tung-con': false,
  };
}

export function markAreaCompleted(completed: CompletedAreas, area: AreaId): CompletedAreas {
  return { ...completed, [area]: true };
}

export function countCompletedAreas(completed: CompletedAreas): number {
  return (
    (completed['khan-pieu'] ? 1 : 0) +
    (completed['am-thuc'] ? 1 : 0) +
    (completed['tung-con'] ? 1 : 0)
  );
}

export function areAllAreasCompleted(completed: CompletedAreas): boolean {
  return completed['khan-pieu'] && completed['am-thuc'] && completed['tung-con'];
}

export function canSelectArea(completed: CompletedAreas, area: AreaId): boolean {
  return !completed[area];
}

export function getAreaReturnPrompt(completed: CompletedAreas): {
  isFinal: boolean;
  buttonLabel: 'Đi chơi tiếp' | 'Về lễ hội';
  voiceId: string;
  text: string;
} {
  if (areAllAreasCompleted(completed)) {
    return {
      isFinal: true,
      buttonLabel: 'Về lễ hội',
      voiceId: 'return-festival',
      text: 'Chúng mình về xem lại lễ hội nhé!',
    };
  }
  return {
    isFinal: false,
    buttonLabel: 'Đi chơi tiếp',
    voiceId: 'go-next-area',
    text: 'Chúng mình cùng đi khám phá tiếp nhé!',
  };
}

export function createNumberChoices(
  correctNumber: number,
  candidates?: number[],
  rng: () => number = Math.random,
): number[] {
  const base = candidates ?? [correctNumber - 1, correctNumber, correctNumber + 1];
  const copy = [...base];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

// --- Màn 1: Khăn piêu (Nhịp 1: chuẩn bị n = 4 hoặc 6 từ 8 khăn; Nhịp 2: chọn khung có n ô và treo khăn) ---

export const STAGE_1_POOL_POSITIONS: ReadonlyArray<{ x: number; y: number }> = [
  { x: 8, y: 27 },
  { x: 18.6, y: 27 },
  { x: 29.2, y: 27 },
  { x: 39.8, y: 27 },
  { x: 8, y: 72 },
  { x: 18.6, y: 72 },
  { x: 29.2, y: 72 },
  { x: 39.8, y: 72 },
];

// 8 cleanly separated 4x2 positions strictly inside the rectangular rattan basket's open floor
export const STAGE_1_PREP_SLOTS: ReadonlyArray<{ x: number; y: number }> = [
  { x: 58, y: 29 },
  { x: 68.7, y: 29 },
  { x: 79.3, y: 29 },
  { x: 90, y: 29 },
  { x: 58, y: 63 },
  { x: 68.7, y: 63 },
  { x: 79.3, y: 63 },
  { x: 90, y: 63 },
];

export const STAGE_1_BASKET_BOUNDS = {
  minX: 57.5,
  maxX: 90,
  minY: 24,
  maxY: 69,
} as const;

function clampToRattanBasketFloor(x: number, y: number): { x: number; y: number } {
  return {
    x: Math.max(STAGE_1_BASKET_BOUNDS.minX, Math.min(STAGE_1_BASKET_BOUNDS.maxX, x)),
    y: Math.max(STAGE_1_BASKET_BOUNDS.minY, Math.min(STAGE_1_BASKET_BOUNDS.maxY, y)),
  };
}

function findNonOverlappingBasketSlot(
  otherPrep: ScarfItem[],
): { x: number; y: number } | null {
  const isFree = (pos: { x: number; y: number }) =>
    !otherPrep.some(
      (s) =>
        s.prepPosition !== null &&
        Math.abs(s.prepPosition.x - pos.x) < 10.1 &&
        Math.abs(s.prepPosition.y - pos.y) < 24,
    );

  const primary = STAGE_1_PREP_SLOTS.find(isFree);
  if (primary) return primary;

  for (let y = STAGE_1_BASKET_BOUNDS.minY; y <= STAGE_1_BASKET_BOUNDS.maxY; y += 1) {
    for (let x = STAGE_1_BASKET_BOUNDS.minX; x <= STAGE_1_BASKET_BOUNDS.maxX; x += 1) {
      const candidate = { x, y };
      if (isFree(candidate)) return candidate;
    }
  }
  return null;
}

export function createRackConfigs(targetCount: 4 | 6): RackConfig[] {
  return [
    { id: 'rack-less', hookCount: targetCount - 1, label: 'Khung tre bên trái' },
    { id: 'rack-more', hookCount: targetCount + 1, label: 'Khung tre ở giữa' },
    { id: 'rack-equal', hookCount: targetCount, label: 'Khung tre bên phải' },
  ];
}

export function createInitialScarves(): ScarfItem[] {
  return STAGE_1_POOL_POSITIONS.map((pos, idx) => ({
    id: `scarf-${idx + 1}`,
    colorIndex: idx,
    location: 'pool',
    rackId: null,
    hookIndex: null,
    poolPosition: pos,
    prepPosition: null,
  }));
}

export function createInitialStage1Data(
  rng: () => number = Math.random,
  overrideCount?: 4 | 6,
): {
  targetCount: 4 | 6;
  scarves: ScarfItem[];
  rackConfigs: RackConfig[];
} {
  const targetCount: 4 | 6 = overrideCount ?? (rng() < 0.5 ? 4 : 6);
  return {
    targetCount,
    scarves: createInitialScarves(),
    rackConfigs: createRackConfigs(targetCount),
  };
}

export function moveScarfToPrep(
  scarves: ScarfItem[],
  scarfId: string,
  dropPos?: { x: number; y: number },
): ScarfItem[] {
  const target = scarves.find((s) => s.id === scarfId);
  if (!target) return scarves;

  const otherPrep = scarves.filter((s) => s.id !== scarfId && s.location === 'prep');
  let nextPos: { x: number; y: number };

  if (dropPos) {
    const clamped = clampToRattanBasketFloor(dropPos.x, dropPos.y);
    const overlapsOther = otherPrep.some(
      (s) =>
        s.prepPosition !== null &&
        Math.abs(s.prepPosition.x - clamped.x) < 10.1 &&
        Math.abs(s.prepPosition.y - clamped.y) < 24,
    );
    if (!overlapsOther) {
      nextPos = clamped;
    } else {
      const freeSlot = findNonOverlappingBasketSlot(otherPrep);
      if (!freeSlot) {
        // Repack all prep scarves onto the clean 4x2 grid so zero scarves ever overlap
        let slotIdx = 0;
        return scarves.map((s) => {
          if (s.id === scarfId) {
            return {
              ...s,
              location: 'prep',
              prepPosition: STAGE_1_PREP_SLOTS[slotIdx++ % STAGE_1_PREP_SLOTS.length],
              rackId: null,
              hookIndex: null,
            };
          }
          if (s.location === 'prep') {
            return {
              ...s,
              prepPosition: STAGE_1_PREP_SLOTS[slotIdx++ % STAGE_1_PREP_SLOTS.length],
            };
          }
          return s;
        });
      }
      nextPos = freeSlot;
    }
  } else {
    const freeSlot = findNonOverlappingBasketSlot(otherPrep);
    if (!freeSlot) {
      let slotIdx = 0;
      return scarves.map((s) => {
        if (s.id === scarfId) {
          return {
            ...s,
            location: 'prep',
            prepPosition: STAGE_1_PREP_SLOTS[slotIdx++ % STAGE_1_PREP_SLOTS.length],
            rackId: null,
            hookIndex: null,
          };
        }
        if (s.location === 'prep') {
          return {
            ...s,
            prepPosition: STAGE_1_PREP_SLOTS[slotIdx++ % STAGE_1_PREP_SLOTS.length],
          };
        }
        return s;
      });
    }
    nextPos = freeSlot;
  }

  return scarves.map((s) =>
    s.id === scarfId
      ? { ...s, location: 'prep', prepPosition: nextPos, rackId: null, hookIndex: null }
      : s,
  );
}

export function returnScarfToPool(scarves: ScarfItem[], scarfId: string): ScarfItem[] {
  return scarves.map((s) =>
    s.id === scarfId
      ? { ...s, location: 'pool', prepPosition: null, rackId: null, hookIndex: null }
      : s,
  );
}

export function evaluateStage1Prep(
  scarves: ScarfItem[],
  targetCount: 4 | 6,
): EvaluationResult {
  const prepCount = scarves.filter((s) => s.location === 'prep').length;
  if (prepCount === targetCount) {
    return {
      isCorrect: true,
      feedbackText: '',
      feedbackVoiceId: 's11-ok',
    };
  }
  if (prepCount < targetCount) {
    return {
      isCorrect: false,
      feedbackText:
        targetCount === 4
          ? FEEDBACK_MESSAGES.STAGE_1_1_TOO_FEW_4
          : FEEDBACK_MESSAGES.STAGE_1_1_TOO_FEW_6,
      feedbackVoiceId: 's11-too-few',
    };
  }
  return {
    isCorrect: false,
    feedbackText:
      targetCount === 4
        ? FEEDBACK_MESSAGES.STAGE_1_1_TOO_MANY_4
        : FEEDBACK_MESSAGES.STAGE_1_1_TOO_MANY_6,
    feedbackVoiceId: 's11-too-many',
  };
}

export function finalizeStage1PrepScarves(scarves: ScarfItem[]): ScarfItem[] {
  return scarves
    .filter((s) => s.location === 'prep')
    .map((s, idx) => ({
      ...s,
      prepPosition: s.prepPosition ?? STAGE_1_PREP_SLOTS[idx % STAGE_1_PREP_SLOTS.length],
    }));
}

export function evaluateStage1(
  selectedRackId: RackId | null,
  scarves: ScarfItem[],
  targetCount: 4 | 6 = 4,
): EvaluationResult {
  if (!selectedRackId) {
    return {
      isCorrect: false,
      feedbackText: FEEDBACK_MESSAGES.STAGE_1_2_NO_RACK,
      feedbackVoiceId: 's12-err-norack',
    };
  }

  const hookCounts: Record<RackId, number> = {
    'rack-less': targetCount - 1,
    'rack-more': targetCount + 1,
    'rack-equal': targetCount,
  };

  const unhungCount = scarves.filter((s) => s.location === 'prep').length;
  const hungOnSelected = scarves.filter(
    (s) => s.location === 'rack' && s.rackId === selectedRackId,
  ).length;
  const slotCount = hookCounts[selectedRackId];

  if (selectedRackId === 'rack-equal' && hungOnSelected === targetCount && unhungCount === 0) {
    return {
      isCorrect: true,
      feedbackText: '',
      feedbackVoiceId: 's12-ok',
    };
  }

  if (hungOnSelected < slotCount && unhungCount > 0) {
    return {
      isCorrect: false,
      feedbackText: FEEDBACK_MESSAGES.STAGE_1_2_UNFINISHED,
      feedbackVoiceId: 's12-err-unhung',
    };
  }

  if (selectedRackId === 'rack-more') {
    return {
      isCorrect: false,
      feedbackText: FEEDBACK_MESSAGES.STAGE_1_2_RACK_MORE,
      feedbackVoiceId: 's12-err-more',
    };
  }

  return {
    isCorrect: false,
    feedbackText: FEEDBACK_MESSAGES.STAGE_1_2_RACK_LESS,
    feedbackVoiceId: 's12-err-less',
  };
}

export function moveScarfToHook(
  scarves: ScarfItem[],
  scarfId: string,
  rackId: RackId,
  hookIndex: number,
): ScarfItem[] {
  const occupied = scarves.some(
    (s) => s.id !== scarfId && s.location === 'rack' && s.rackId === rackId && s.hookIndex === hookIndex,
  );
  if (occupied) return scarves;

  return scarves.map((s) =>
    s.id === scarfId ? { ...s, location: 'rack', rackId, hookIndex } : s,
  );
}

export function returnScarfToTable(scarves: ScarfItem[], scarfId: string): ScarfItem[] {
  return scarves.map((s) =>
    s.id === scarfId ? { ...s, location: 'prep', rackId: null, hookIndex: null } : s,
  );
}

export function switchRackClearScarves(scarves: ScarfItem[]): ScarfItem[] {
  return scarves.map((s) => ({
    ...s,
    location: 'prep',
    rackId: null,
    hookIndex: null,
  }));
}

// --- Màn 2: Ẩm thực dân tộc Thái — Cơm lam (4 Nhịp: số 0, xếp thứ tự, phép cộng 2+3=5, tách gộp 5 = 1+4) ---

export function createInitialComLamState(rng: () => number = Math.random): {
  baskets: ComLamBasket[];
  tubes: ComLamTube[];
} {
  const counts = [...GAME_CONSTANTS.COM_LAM_INITIAL_COUNTS];
  for (let i = counts.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [counts[i], counts[j]] = [counts[j], counts[i]];
  }

  // Ensure the 4 non-zero baskets are never already sorted strictly ascending left-to-right [2, 3, 6, 8]
  const nonZeroSlots = counts
    .map((val, idx) => ({ val, idx }))
    .filter((item) => item.val > 0);
  if (
    nonZeroSlots.length === 4 &&
    nonZeroSlots[0].val < nonZeroSlots[1].val &&
    nonZeroSlots[1].val < nonZeroSlots[2].val &&
    nonZeroSlots[2].val < nonZeroSlots[3].val
  ) {
    const iA = nonZeroSlots[0].idx;
    const iB = nonZeroSlots[1].idx;
    [counts[iA], counts[iB]] = [counts[iB], counts[iA]];
  }

  const baskets: ComLamBasket[] = counts.map((count, idx) => ({
    id: `basket-${count}`,
    initialCount: count,
    role: 'initial-row',
    rowIndex: idx,
  }));

  const tubes: ComLamTube[] = [];
  let nextTubeIdx = 1;
  for (const basket of baskets) {
    for (let k = 0; k < basket.initialCount; k++) {
      tubes.push({
        id: `tube-${nextTubeIdx}`,
        variant: (nextTubeIdx - 1) % 3,
        originBasketId: basket.id,
        basketId: basket.id,
        location: 'basket',
      });
      nextTubeIdx += 1;
    }
  }

  return { baskets, tubes };
}

export function evaluateStage2BasketZero(basketId: string, baskets: ComLamBasket[]): EvaluationResult {
  const chosen = baskets.find((b) => b.id === basketId);
  if (chosen && chosen.initialCount === 0) {
    return {
      isCorrect: true,
      feedbackText: '',
      feedbackVoiceId: 's21-ok',
    };
  }
  return {
    isCorrect: false,
    feedbackText: FEEDBACK_MESSAGES.STAGE_2_1_WRONG,
    feedbackVoiceId: 's21-err',
  };
}

export function prepareStage2RowBaskets(baskets: ComLamBasket[]): ComLamBasket[] {
  const nonZero = baskets
    .filter((b) => b.initialCount > 0)
    .sort((a, b) => a.rowIndex - b.rowIndex)
    .map((b, idx) => ({
      ...b,
      role: 'table-row' as const,
      rowIndex: idx,
    }));

  const zeroBasket = baskets.find((b) => b.initialCount === 0);
  const targetEmpty: ComLamBasket = zeroBasket
    ? {
        ...zeroBasket,
        role: 'target-empty',
        rowIndex: -1,
      }
    : {
        id: 'basket-0',
        initialCount: 0,
        role: 'target-empty',
        rowIndex: -1,
      };

  return [targetEmpty, ...nonZero];
}

export function swapRowBaskets(
  baskets: ComLamBasket[],
  draggedBasketId: string,
  targetRowIndex: 0 | 1 | 2 | 3,
): ComLamBasket[] {
  const dragged = baskets.find((b) => b.id === draggedBasketId && b.role === 'table-row');
  if (!dragged || dragged.rowIndex === targetRowIndex) return baskets;

  const occupant = baskets.find(
    (b) => b.id !== draggedBasketId && b.role === 'table-row' && b.rowIndex === targetRowIndex,
  );
  const prevRowIndex = dragged.rowIndex;

  return baskets.map((b) => {
    if (b.id === draggedBasketId) {
      return { ...b, rowIndex: targetRowIndex };
    }
    if (occupant && b.id === occupant.id) {
      return { ...b, rowIndex: prevRowIndex };
    }
    return b;
  });
}

export function evaluateStage2SortBaskets(baskets: ComLamBasket[]): EvaluationResult {
  const rowBaskets = baskets
    .filter((b) => b.role === 'table-row')
    .sort((a, b) => a.rowIndex - b.rowIndex);

  if (rowBaskets.length !== 4) {
    return {
      isCorrect: false,
      feedbackText: FEEDBACK_MESSAGES.STAGE_2_2_WRONG_ORDER,
      feedbackVoiceId: 's22-wrong-order',
    };
  }

  const isAscending =
    rowBaskets[0].initialCount < rowBaskets[1].initialCount &&
    rowBaskets[1].initialCount < rowBaskets[2].initialCount &&
    rowBaskets[2].initialCount < rowBaskets[3].initialCount;

  if (isAscending) {
    return {
      isCorrect: true,
      feedbackText: '',
      feedbackVoiceId: 's22-ok',
    };
  }

  return {
    isCorrect: false,
    feedbackText: FEEDBACK_MESSAGES.STAGE_2_2_WRONG_ORDER,
    feedbackVoiceId: 's22-wrong-order',
  };
}

export function evaluateStage2ComLamSum(selectedNumber: number): EvaluationResult {
  if (selectedNumber === GAME_CONSTANTS.COM_LAM_MERGE_SUM) {
    return {
      isCorrect: true,
      feedbackText: '',
      feedbackVoiceId: 's23-sum-ok',
    };
  }
  return {
    isCorrect: false,
    feedbackText: FEEDBACK_MESSAGES.STAGE_2_3_WRONG_SUM,
    feedbackVoiceId: 's23-sum-wrong',
  };
}

export function getBeat3SourceBasketIds(baskets: ComLamBasket[]): string[] {
  return baskets
    .filter((b) => b.role === 'table-row' && b.rowIndex >= 0 && b.rowIndex <= 1)
    .sort((a, b) => a.rowIndex - b.rowIndex)
    .map((b) => b.id);
}

export function getTargetBasketId(baskets: ComLamBasket[]): string {
  return baskets.find((b) => b.role === 'target-empty')?.id ?? 'basket-0';
}

export function moveComLamTubeInMerge(
  tubes: ComLamTube[],
  baskets: ComLamBasket[],
  tubeId: string,
  destinationBasketId: string,
): ComLamTube[] {
  const tube = tubes.find((t) => t.id === tubeId);
  if (!tube) return tubes;

  const sourceIds = getBeat3SourceBasketIds(baskets);
  const targetId = getTargetBasketId(baskets);

  // Only tubes originating from the two least-count source baskets (2 and 3) can move
  if (!sourceIds.includes(tube.originBasketId)) return tubes;

  // Destination must be either the target container basket OR the tube's own original source basket
  if (destinationBasketId !== targetId && destinationBasketId !== tube.originBasketId) {
    return tubes;
  }

  return tubes.map((t) =>
    t.id === tubeId ? { ...t, location: 'basket', basketId: destinationBasketId } : t,
  );
}

export function evaluateStage2MergeComLam(
  tubes: ComLamTube[],
  baskets: ComLamBasket[],
): EvaluationResult {
  const sourceIds = getBeat3SourceBasketIds(baskets);
  const targetId = getTargetBasketId(baskets);

  const remainingInSources = tubes.filter(
    (t) => t.location === 'basket' && t.basketId !== null && sourceIds.includes(t.basketId),
  ).length;
  const mergedInTarget = tubes.filter(
    (t) => t.location === 'basket' && t.basketId === targetId,
  ).length;

  if (remainingInSources === 0 && mergedInTarget === GAME_CONSTANTS.COM_LAM_MERGE_SUM) {
    return {
      isCorrect: true,
      feedbackText: '',
      feedbackVoiceId: 's23-merge-ok',
    };
  }

  return {
    isCorrect: false,
    feedbackText: FEEDBACK_MESSAGES.STAGE_2_3_UNFINISHED,
    feedbackVoiceId: 's23-merge-err',
  };
}

export function retireLargeBaskets(baskets: ComLamBasket[]): ComLamBasket[] {
  return baskets.map((b) => {
    if (b.role === 'table-row' && b.rowIndex >= 2) {
      return { ...b, role: 'retired' };
    }
    return b;
  });
}

export function retireEmptySourceBaskets(baskets: ComLamBasket[]): ComLamBasket[] {
  return baskets.map((b) => {
    if (b.role === 'table-row' && (b.rowIndex === 0 || b.rowIndex === 1)) {
      return { ...b, role: 'retired' };
    }
    return b;
  });
}

export function moveComLamTubeInSplit(
  tubes: ComLamTube[],
  baskets: ComLamBasket[],
  tubeId: string,
  destination: 'plate' | 'bag' | 'basket',
): ComLamTube[] {
  const targetId = getTargetBasketId(baskets);
  const tube = tubes.find((t) => t.id === tubeId);
  if (!tube) return tubes;

  // Only the 5 merged tubes (in target basket, on plate, or in bag) participate in Beat 4
  const isParticipant =
    tube.location === 'plate' ||
    tube.location === 'bag' ||
    (tube.location === 'basket' && tube.basketId === targetId);
  if (!isParticipant) return tubes;

  if (destination === 'plate') {
    return tubes.map((t) =>
      t.id === tubeId ? { ...t, location: 'plate', basketId: null } : t,
    );
  }
  if (destination === 'bag') {
    return tubes.map((t) =>
      t.id === tubeId ? { ...t, location: 'bag', basketId: null } : t,
    );
  }
  return tubes.map((t) =>
    t.id === tubeId ? { ...t, location: 'basket', basketId: targetId } : t,
  );
}

export function evaluateStage2SplitComLam(
  tubes: ComLamTube[],
  baskets: ComLamBasket[],
): EvaluationResult {
  const targetId = getTargetBasketId(baskets);
  const remainingInBasket = tubes.filter(
    (t) => t.location === 'basket' && t.basketId === targetId,
  ).length;

  if (remainingInBasket > 0) {
    return {
      isCorrect: false,
      feedbackText: FEEDBACK_MESSAGES.STAGE_2_4_REMAINING_BASKET,
      feedbackVoiceId: 's24-err-basket',
    };
  }

  const plateCount = tubes.filter((t) => t.location === 'plate').length;
  const bagCount = tubes.filter((t) => t.location === 'bag').length;

  if (
    plateCount === GAME_CONSTANTS.COM_LAM_PLATE_TARGET &&
    bagCount === GAME_CONSTANTS.COM_LAM_BAG_TARGET
  ) {
    return {
      isCorrect: true,
      feedbackText: '',
      feedbackVoiceId: 's24-ok',
    };
  }

  return {
    isCorrect: false,
    feedbackText: FEEDBACK_MESSAGES.STAGE_2_4_WRONG,
    feedbackVoiceId: 's24-err',
  };
}

// --- Màn 3: Tung còn (Nhịp 1: 9-5=4 vào giỏ & tự tung 4 quả; Nhịp 2: 1 sẵn + lấy thêm 3 = 4, tự tung 2 rồi nghỉ ngắn rồi tung 2; Kết thúc: thu nhặt đủ 9 quả) ---

export function createInitialStage3Balls(): ConBallItem[] {
  // 9 unnumbered Quả Còn resting cleanly on the sandy ground behind the throwing line (no circles, no slot boxes)
  const groundCoords = [
    { x: 14, y: 28 },
    { x: 34, y: 24 },
    { x: 54, y: 28 },
    { x: 74, y: 24 },
    { x: 90, y: 31 },
    { x: 22, y: 74 },
    { x: 44, y: 77 },
    { x: 66, y: 74 },
    { x: 86, y: 77 },
  ];

  return groundCoords.map((pos, idx) => ({
    id: `con-${idx + 1}`,
    colorVariant: idx % 4,
    location: 'ground-wait',
    x: pos.x,
    y: pos.y,
    waitHome: { x: pos.x, y: pos.y },
    basketSlot: null,
    lockedStarterInBeat2: false,
  }));
}

export const STAGE_3_NEAR_LANDING_COORDS = [
  { x: 20, y: 34 },
  { x: 52, y: 66 },
  { x: 78, y: 32 },
  { x: 82, y: 72 },
] as const;

export const STAGE_3_FAR_LANDING_COORDS = [
  { x: 24, y: 36 },
  { x: 58, y: 64 },
  { x: 78, y: 34 },
  { x: 34, y: 74 },
] as const;

export function findFreeConBasketSlot(balls: ConBallItem[]): number | null {
  const occupied = new Set(
    balls
      .filter((b) => (b.location === 'basket' || b.location === 'collected') && b.basketSlot != null)
      .map((b) => b.basketSlot as number),
  );
  for (let slot = 0; slot < GAME_CONSTANTS.TOTAL_CON_BALLS; slot++) {
    if (!occupied.has(slot)) return slot;
  }
  return null;
}

export function moveConBallToBasket(
  balls: ConBallItem[],
  ballId: string,
  mode: 'beat1-prep' | 'beat2-prep' | 'collect',
): ConBallItem[] {
  const target = balls.find((b) => b.id === ballId);
  if (!target) return balls;
  if (target.location === 'in-hand' || target.location === 'flying') return balls;
  if (target.location === 'basket' || target.location === 'collected') return balls;

  // During Beat 1 & Beat 2 prep, only unused ground balls can be placed into the throwing basket
  if ((mode === 'beat1-prep' || mode === 'beat2-prep') && target.location !== 'ground-wait') {
    return balls;
  }

  const slot = findFreeConBasketSlot(balls);
  if (slot === null) return balls;
  const destLoc = mode === 'collect' ? 'collected' : 'basket';

  return balls.map((b) =>
    b.id === ballId
      ? {
          ...b,
          location: destLoc,
          x: 50,
          y: 50,
          basketSlot: slot,
        }
      : b,
  );
}

export function returnConBallFromBasket(balls: ConBallItem[], ballId: string): ConBallItem[] {
  const target = balls.find((b) => b.id === ballId);
  if (!target) return balls;
  if (target.location !== 'basket' && target.location !== 'collected') return balls;
  if (target.lockedStarterInBeat2) return balls;

  if (target.landedHome) {
    return balls.map((b) =>
      b.id === ballId
        ? {
            ...b,
            location: target.landedHome!.location,
            x: target.landedHome!.x,
            y: target.landedHome!.y,
            basketSlot: null,
          }
        : b,
    );
  }

  return balls.map((b) =>
    b.id === ballId
      ? {
          ...b,
          location: 'ground-wait',
          x: b.waitHome.x,
          y: b.waitHome.y,
          basketSlot: null,
        }
      : b,
  );
}

export function evaluateStage3Beat1Prep(balls: ConBallItem[]): EvaluationResult {
  const basketCount = balls.filter((b) => b.location === 'basket').length;
  const groundCount = balls.filter((b) => b.location === 'ground-wait').length;

  if (
    basketCount === GAME_CONSTANTS.STAGE_3_BEAT1_BASKET_TARGET &&
    groundCount === GAME_CONSTANTS.STAGE_3_BEAT1_KEEP_GROUND
  ) {
    return {
      isCorrect: true,
      feedbackText: '',
      feedbackVoiceId: 's31-prep-ok',
    };
  }

  if (basketCount < GAME_CONSTANTS.STAGE_3_BEAT1_BASKET_TARGET) {
    return {
      isCorrect: false,
      feedbackText: FEEDBACK_MESSAGES.STAGE_3_1_TOO_FEW_BASKET,
      feedbackVoiceId: 's31-err-too-few',
    };
  }

  return {
    isCorrect: false,
    feedbackText: FEEDBACK_MESSAGES.STAGE_3_1_TOO_MANY_BASKET,
    feedbackVoiceId: 's31-err-too-many',
  };
}

export function prepareStage3Beat2Starter(balls: ConBallItem[]): {
  starterId: string | null;
  balls: ConBallItem[];
} {
  const starter = balls.find((b) => b.location === 'ground-wait');
  if (!starter) return { starterId: null, balls };

  const slot = findFreeConBasketSlot(balls) ?? 0;
  return {
    starterId: starter.id,
    balls: balls.map((b) =>
      b.id === starter.id
        ? {
            ...b,
            location: 'basket',
            x: 50,
            y: 50,
            basketSlot: slot,
            lockedStarterInBeat2: true,
          }
        : b,
    ),
  };
}

export function evaluateStage3Beat2Prep(balls: ConBallItem[]): EvaluationResult {
  const basketCount = balls.filter((b) => b.location === 'basket').length;
  const groundCount = balls.filter((b) => b.location === 'ground-wait').length;

  if (
    basketCount === GAME_CONSTANTS.STAGE_3_BEAT2_THROW_TOTAL &&
    groundCount === GAME_CONSTANTS.STAGE_3_BEAT2_KEEP_GROUND
  ) {
    return {
      isCorrect: true,
      feedbackText: '',
      feedbackVoiceId: 's32-prep-ok',
    };
  }

  return {
    isCorrect: false,
    feedbackText: FEEDBACK_MESSAGES.STAGE_3_2_WRONG_PREP,
    feedbackVoiceId: 's32-prep-err',
  };
}

export function evaluateStage3Collect(
  balls: ConBallItem[],
): EvaluationResult & { hintSide: 'far' | 'play' | null } {
  const collectedCount = balls.filter((b) => b.location === 'collected').length;
  const farLeft = balls.filter((b) => b.location === 'landed-far').length;
  const playLeft = balls.filter(
    (b) => b.location === 'landed-near' || b.location === 'ground-wait',
  ).length;

  if (collectedCount === GAME_CONSTANTS.TOTAL_CON_BALLS && farLeft === 0 && playLeft === 0) {
    return {
      isCorrect: true,
      feedbackText: '',
      feedbackVoiceId: 's3-collect-ok',
      hintSide: null,
    };
  }

  if (farLeft > 0 && playLeft === 0) {
    return {
      isCorrect: false,
      feedbackText: FEEDBACK_MESSAGES.STAGE_3_COLLECT_FAR_ONLY,
      feedbackVoiceId: 's3-collect-far',
      hintSide: 'far',
    };
  }

  if (playLeft > 0 && farLeft === 0) {
    return {
      isCorrect: false,
      feedbackText: FEEDBACK_MESSAGES.STAGE_3_COLLECT_NEAR_ONLY,
      feedbackVoiceId: 's3-collect-near',
      hintSide: 'play',
    };
  }

  return {
    isCorrect: false,
    feedbackText: FEEDBACK_MESSAGES.STAGE_3_COLLECT_REMAINING,
    feedbackVoiceId: 's3-collect-err',
    hintSide: null,
  };
}
