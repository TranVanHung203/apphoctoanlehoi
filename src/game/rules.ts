import { FEEDBACK_MESSAGES, VOICE_SCRIPTS, type VoiceClip } from './voiceData';
import type {
  AreaId,
  BambooTray,
  CakeItem,
  CompletedAreas,
  ConBallItem,
  EvaluationResult,
  LeafItem,
  RackConfig,
  RackId,
  RecapCardData,
  ScarfItem,
  SortConBallItem,
  TrayId,
} from './types';

export const GAME_CONSTANTS = {
  SCARF_COUNT: 4,
  RACK_HOOKS: {
    'rack-3': 3,
    'rack-5': 5,
    'rack-4': 4,
  } as Record<RackId, number>,
  CORRECT_RACK: 'rack-4' as RackId,
  LEFT_PLATE_CAKES: 2,
  RIGHT_PLATE_CAKES: 6,
  TOTAL_CAKES: 8,
  TOTAL_LEAVES: 10,
  REQUIRED_LEAVES: 8,
  SERVE_PLATE_TARGET: 5,
  BOX_TARGET: 3,
  TOTAL_CON_THROWS: 6,
  AUTO_THROWN_CON: 3,
  RESERVE_CON_COUNT: 5,
  REQUIRED_ADDED_CON: 3,
};

export const RACK_CONFIGS: RackConfig[] = [
  { id: 'rack-3', hookCount: 3, label: 'Khung tre bên trái' },
  { id: 'rack-5', hookCount: 5, label: 'Khung tre ở giữa' },
  { id: 'rack-4', hookCount: 4, label: 'Khung tre bên phải' },
];

export function createInitialCompletedAreas(): CompletedAreas {
  return {
    'khan-pieu': false,
    'banh-giay': false,
    'tung-con': false,
  };
}

export function markAreaCompleted(completed: CompletedAreas, area: AreaId): CompletedAreas {
  return { ...completed, [area]: true };
}

export function countCompletedAreas(completed: CompletedAreas): number {
  return (
    (completed['khan-pieu'] ? 1 : 0) +
    (completed['banh-giay'] ? 1 : 0) +
    (completed['tung-con'] ? 1 : 0)
  );
}

export function areAllAreasCompleted(completed: CompletedAreas): boolean {
  return completed['khan-pieu'] && completed['banh-giay'] && completed['tung-con'];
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
    text: 'Chúng mình đi chơi tiếp nhé!',
  };
}

export function createInitialScarves(): ScarfItem[] {
  const positions = [
    { x: 18, y: 24 },
    { x: 40, y: 38 },
    { x: 63, y: 24 },
    { x: 83, y: 38 },
  ];
  return positions.map((pos, idx) => ({
    id: `scarf-${idx + 1}`,
    colorIndex: idx,
    location: 'table',
    rackId: null,
    hookIndex: null,
    tablePosition: pos,
  }));
}

export function createInitialTrays(): BambooTray[] {
  return [
    { id: 'tray-2', cakeCount: 2, isOpen: false },
    { id: 'tray-0', cakeCount: 0, isOpen: false },
    { id: 'tray-4', cakeCount: 4, isOpen: false },
  ];
}

export function createInitialLeaves(): LeafItem[] {
  const positions = [
    { x: 20, y: 25, rotation: -8 },
    { x: 42, y: 22, rotation: 6 },
    { x: 64, y: 26, rotation: -5 },
    { x: 82, y: 24, rotation: 9 },
    { x: 26, y: 50, rotation: 4 },
    { x: 50, y: 48, rotation: -7 },
    { x: 74, y: 51, rotation: 5 },
    { x: 30, y: 74, rotation: -6 },
    { x: 54, y: 76, rotation: 8 },
    { x: 76, y: 73, rotation: -4 },
  ];
  return positions.map((p, idx) => ({
    id: `leaf-${idx + 1}`,
    location: 'source',
    x: p.x,
    y: p.y,
    rotation: p.rotation,
  }));
}

export function createInitialPlatesCakes(): CakeItem[] {
  const leftCoords = [
    { x: 37, y: 50 },
    { x: 63, y: 53 },
  ];
  const rightCoords = [
    { x: 33, y: 42 },
    { x: 50, y: 38 },
    { x: 67, y: 42 },
    { x: 33, y: 59 },
    { x: 50, y: 63 },
    { x: 67, y: 59 },
  ];

  const leftCakes: CakeItem[] = leftCoords.map((pos, idx) => ({
    id: `cake-${idx + 1}`,
    location: 'plate-left',
    x: pos.x,
    y: pos.y,
    hasLeaf: false,
  }));

  const rightCakes: CakeItem[] = rightCoords.map((pos, idx) => ({
    id: `cake-${idx + 3}`,
    location: 'plate-right',
    x: pos.x,
    y: pos.y,
    hasLeaf: false,
  }));

  return [...leftCakes, ...rightCakes];
}

export function createMetCakesFromLeaves(leaves: LeafItem[]): CakeItem[] {
  const metLeaves = leaves.filter((l) => l.location === 'met');
  return metLeaves.map((leaf, idx) => ({
    id: `cake-${idx + 1}`,
    location: 'met',
    x: leaf.x,
    y: leaf.y,
    hasLeaf: true,
  }));
}

export function createInitialSortBalls(rng: () => number = Math.random): SortConBallItem[] {
  const pool = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  const values = [pool[0], pool[1], pool[2]];
  // Never start already sorted from smallest to largest
  if (values[0] < values[1] && values[1] < values[2]) {
    [values[0], values[1]] = [values[1], values[0]];
  }

  return values.map((value, idx) => ({
    id: `sort-con-${idx + 1}`,
    value,
    colorVariant: idx % 4,
    location: 'source',
    slotIndex: null,
    homeIndex: idx as 0 | 1 | 2,
  }));
}

export function createInitialConBalls(): ConBallItem[] {
  // 5 unnumbered reserve quả còn neatly placed on the left sandy ground
  const reserveCoords = [
    { x: 20, y: 28 },
    { x: 52, y: 24 },
    { x: 82, y: 28 },
    { x: 34, y: 73 },
    { x: 68, y: 73 },
  ];

  return reserveCoords.map((pos, idx) => ({
    id: `con-reserve-${idx + 1}`,
    colorVariant: (idx + 3) % 4,
    location: 'reserve',
    x: pos.x,
    y: pos.y,
  }));
}

// --- Pure Evaluation Functions ---

export function evaluateStage1(
  selectedRackId: RackId | null,
  scarves: ScarfItem[],
): EvaluationResult {
  if (!selectedRackId) {
    return {
      isCorrect: false,
      feedbackText: FEEDBACK_MESSAGES.STAGE_1_NO_RACK,
      feedbackVoiceId: 's1-err-norack',
    };
  }

  const unhungCount = scarves.filter((s) => s.location === 'table').length;
  const hungOnSelected = scarves.filter(
    (s) => s.location === 'rack' && s.rackId === selectedRackId,
  ).length;
  const slotCount = GAME_CONSTANTS.RACK_HOOKS[selectedRackId];

  // Trường hợp 4 – Hoàn thành đúng
  if (
    selectedRackId === GAME_CONSTANTS.CORRECT_RACK &&
    hungOnSelected === GAME_CONSTANTS.SCARF_COUNT &&
    unhungCount === 0
  ) {
    return {
      isCorrect: true,
      feedbackText: 'Đẹp quá! Số ô bằng số khăn. Khăn nào cũng được treo lên rồi!',
      feedbackVoiceId: 's1-ok',
    };
  }

  // Trường hợp 3 – Chưa hoàn thành thao tác (khung còn ô trống và bàn còn khăn)
  if (hungOnSelected < slotCount && unhungCount > 0) {
    return {
      isCorrect: false,
      feedbackText: FEEDBACK_MESSAGES.STAGE_1_UNFINISHED,
      feedbackVoiceId: 's1-err-unhung',
    };
  }

  // Trường hợp 2 – Chọn khung có 5 ô và đã treo hết 4 khăn
  if (selectedRackId === 'rack-5') {
    return {
      isCorrect: false,
      feedbackText: FEEDBACK_MESSAGES.STAGE_1_RACK_5,
      feedbackVoiceId: 's1-err-rack5',
    };
  }

  // Trường hợp 1 – Chọn khung có 3 ô và đã treo đủ 3 ô (còn 1 khăn trên bàn)
  return {
    isCorrect: false,
    feedbackText: FEEDBACK_MESSAGES.STAGE_1_RACK_3_UNHUNG,
    feedbackVoiceId: 's1-err-rack3',
  };
}

export function evaluateStage2Tray(trayId: TrayId): EvaluationResult {
  if (trayId === 'tray-0') {
    return {
      isCorrect: true,
      feedbackText: 'Đúng rồi! Trong mẹt không có chiếc bánh nào. Chúng mình dùng mẹt này để bày bánh nhé!',
      feedbackVoiceId: 's21-ok',
    };
  }
  return {
    isCorrect: false,
    feedbackText: FEEDBACK_MESSAGES.STAGE_2_1_WRONG,
    feedbackVoiceId: 's21-err',
  };
}

export function evaluateStage2Leaves(leaves: LeafItem[]): EvaluationResult {
  const metCount = leaves.filter((l) => l.location === 'met').length;
  if (metCount === GAME_CONSTANTS.REQUIRED_LEAVES) {
    return {
      isCorrect: true,
      feedbackText: 'Mỗi chiếc bánh đều có một miếng lá chuối bên dưới rồi. Trông ngon quá!',
      feedbackVoiceId: 's22-ok',
    };
  }
  return {
    isCorrect: false,
    feedbackText: FEEDBACK_MESSAGES.STAGE_2_2_WRONG,
    feedbackVoiceId: 's22-err',
  };
}

export function evaluateStage2Distribution(cakes: CakeItem[]): EvaluationResult {
  const metCount = cakes.filter((c) => c.location === 'met').length;
  const plateCount = cakes.filter((c) => c.location === 'plate-serve').length;
  const boxCount = cakes.filter((c) => c.location === 'box').length;

  if (
    plateCount === GAME_CONSTANTS.SERVE_PLATE_TARGET &&
    boxCount === GAME_CONSTANTS.BOX_TARGET &&
    metCount === 0
  ) {
    return {
      isCorrect: true,
      feedbackText: 'Bánh đã bày xong rồi! Hộp bánh cũng được đậy nắp để bánh không bị bụi. Cảm ơn bạn nhé!',
      feedbackVoiceId: 's23-ok',
    };
  }

  if (plateCount !== GAME_CONSTANTS.SERVE_PLATE_TARGET) {
    return {
      isCorrect: false,
      feedbackText: FEEDBACK_MESSAGES.STAGE_2_3_PLATE_NOT_5,
      feedbackVoiceId: 's23-err-plate',
    };
  }

  return {
    isCorrect: false,
    feedbackText: FEEDBACK_MESSAGES.STAGE_2_3_MET_REMAINING,
    feedbackVoiceId: 's23-err-met',
  };
}

export function evaluateStage3SortBalls(
  balls: SortConBallItem[],
): EvaluationResult & { orderedBalls?: SortConBallItem[] } {
  const slot0 = balls.find((b) => b.location === 'zone' && b.slotIndex === 0);
  const slot1 = balls.find((b) => b.location === 'zone' && b.slotIndex === 1);
  const slot2 = balls.find((b) => b.location === 'zone' && b.slotIndex === 2);

  if (!slot0 || !slot1 || !slot2) {
    return {
      isCorrect: false,
      feedbackText: FEEDBACK_MESSAGES.STAGE_3_1_WRONG,
      feedbackVoiceId: 's31-err',
    };
  }

  if (slot0.value < slot1.value && slot1.value < slot2.value) {
    return {
      isCorrect: true,
      feedbackText: 'Cảm ơn bạn! Bây giờ mình sẽ lấy từng quả còn để tung nhé!',
      feedbackVoiceId: 's31-ok',
      orderedBalls: [slot0, slot1, slot2],
    };
  }

  return {
    isCorrect: false,
    feedbackText: FEEDBACK_MESSAGES.STAGE_3_1_WRONG,
    feedbackVoiceId: 's31-err',
  };
}

export function evaluateStage3ConBalls(balls: ConBallItem[]): EvaluationResult {
  const xuongCount = balls.filter((b) => b.location === 'xuong').length;
  if (xuongCount === GAME_CONSTANTS.REQUIRED_ADDED_CON) {
    return {
      isCorrect: true,
      feedbackText: 'Đủ rồi! Mình chơi tiếp nhé!',
      feedbackVoiceId: 's32-ok',
    };
  }
  return {
    isCorrect: false,
    feedbackText: FEEDBACK_MESSAGES.STAGE_3_2_WRONG,
    feedbackVoiceId: 's32-err',
  };
}

/**
 * Helper to move a scarf to a rack hook or back to the table while preserving conservation.
 */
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
    s.id === scarfId
      ? { ...s, location: 'rack', rackId, hookIndex }
      : s,
  );
}

export function returnScarfToTable(scarves: ScarfItem[], scarfId: string): ScarfItem[] {
  return scarves.map((s) =>
    s.id === scarfId ? { ...s, location: 'table', rackId: null, hookIndex: null } : s,
  );
}

export function switchRackClearScarves(scarves: ScarfItem[]): ScarfItem[] {
  return scarves.map((s) => ({
    ...s,
    location: 'table',
    rackId: null,
    hookIndex: null,
  }));
}

/**
 * Helper to place or swap a numbered Quả Còn on ground slot (0, 1, 2) or return it to bottom ground (null).
 */
export function placeSortConBall(
  balls: SortConBallItem[],
  ballId: string,
  targetSlotIndex: 0 | 1 | 2 | null,
): SortConBallItem[] {
  const dragged = balls.find((b) => b.id === ballId);
  if (!dragged || dragged.location === 'thrown') return balls;

  if (targetSlotIndex === null) {
    return balls.map((b) =>
      b.id === ballId ? { ...b, location: 'source', slotIndex: null } : b,
    );
  }

  const occupant = balls.find(
    (b) => b.id !== ballId && b.location === 'zone' && b.slotIndex === targetSlotIndex,
  );
  const previousLocation = dragged.location;
  const previousSlot = dragged.slotIndex;

  return balls.map((b) => {
    if (b.id === ballId) {
      return { ...b, location: 'zone', slotIndex: targetSlotIndex };
    }
    if (occupant && b.id === occupant.id) {
      return previousLocation === 'zone' && previousSlot !== null
        ? { ...b, location: 'zone', slotIndex: previousSlot }
        : { ...b, location: 'source', slotIndex: null };
    }
    return b;
  });
}

export interface AreaRecapRoundData {
  scarves?: ScarfItem[];
  sortBalls?: SortConBallItem[];
  conBalls?: ConBallItem[];
}

export function buildAreaRecapCards(
  area: AreaId,
  roundData: AreaRecapRoundData = {},
): RecapCardData[] {
  if (area === 'khan-pieu') {
    const scarves = roundData.scarves ?? [];
    const hungOrdered = [0, 1, 2, 3].map((slotIdx) => {
      const match = scarves.find(
        (s) => s.location === 'rack' && s.rackId === GAME_CONSTANTS.CORRECT_RACK && s.hookIndex === slotIdx,
      );
      return match?.colorIndex ?? slotIdx;
    });

    return [
      {
        id: 'recap-khan-pieu-equal',
        title: 'So sánh số lượng',
        mathSummary: 'Số khăn bằng số ô.',
        voice: VOICE_SCRIPTS.RECAP_KHAN_PIEU[0],
        illustration: {
          kind: 'khan-pieu-equal',
          hungColorIndices: hungOrdered,
        },
      },
    ];
  }

  if (area === 'banh-giay') {
    return [
      {
        id: 'recap-banh-giay-zero',
        title: 'Số 0',
        mathSummary: '0',
        voice: VOICE_SCRIPTS.RECAP_BANH_GIAY[0],
        illustration: {
          kind: 'banh-giay-zero',
        },
      },
      {
        id: 'recap-banh-giay-add',
        title: 'Phép cộng',
        mathSummary: `${GAME_CONSTANTS.LEFT_PLATE_CAKES} + ${GAME_CONSTANTS.RIGHT_PLATE_CAKES} = ${GAME_CONSTANTS.TOTAL_CAKES}`,
        voice: VOICE_SCRIPTS.RECAP_BANH_GIAY[1],
        illustration: {
          kind: 'banh-giay-add',
          leftCount: GAME_CONSTANTS.LEFT_PLATE_CAKES,
          rightCount: GAME_CONSTANTS.RIGHT_PLATE_CAKES,
          totalCount: GAME_CONSTANTS.TOTAL_CAKES,
        },
      },
      {
        id: 'recap-banh-giay-split',
        title: 'Tách và gộp số',
        mathSummary: `${GAME_CONSTANTS.TOTAL_CAKES} gồm ${GAME_CONSTANTS.SERVE_PLATE_TARGET} và ${GAME_CONSTANTS.BOX_TARGET}`,
        voice: VOICE_SCRIPTS.RECAP_BANH_GIAY[2],
        illustration: {
          kind: 'banh-giay-split',
          totalCount: GAME_CONSTANTS.TOTAL_CAKES,
          plateCount: GAME_CONSTANTS.SERVE_PLATE_TARGET,
          boxCount: GAME_CONSTANTS.BOX_TARGET,
        },
      },
    ];
  }

  const sortBalls = roundData.sortBalls ?? [];
  const orderedBalls = [...sortBalls]
    .sort((a, b) => a.value - b.value)
    .map((b) => ({ value: b.value, colorVariant: b.colorVariant }));

  const fallbackOrder = orderedBalls.length === 3
    ? orderedBalls
    : [
        { value: 2, colorVariant: 0 },
        { value: 5, colorVariant: 1 },
        { value: 8, colorVariant: 2 },
      ];

  const conBalls = roundData.conBalls ?? [];
  const addedVariants = conBalls
    .filter((b) => b.location === 'xuong' || b.location === 'thrown')
    .slice(0, GAME_CONSTANTS.REQUIRED_ADDED_CON)
    .map((b) => b.colorVariant);

  return [
    {
      id: 'recap-tung-con-order',
      title: 'Xếp thứ tự các số',
      mathSummary: `${fallbackOrder[0].value} < ${fallbackOrder[1].value} < ${fallbackOrder[2].value}`,
      voice: VOICE_SCRIPTS.RECAP_TUNG_CON[0],
      illustration: {
        kind: 'tung-con-order',
        orderedBalls: fallbackOrder,
      },
    },
    {
      id: 'recap-tung-con-subtract',
      title: 'Phép trừ',
      mathSummary: `${GAME_CONSTANTS.TOTAL_CON_THROWS} − ${GAME_CONSTANTS.AUTO_THROWN_CON} = ${GAME_CONSTANTS.REQUIRED_ADDED_CON}`,
      voice: VOICE_SCRIPTS.RECAP_TUNG_CON[1],
      illustration: {
        kind: 'tung-con-subtract',
        totalCount: GAME_CONSTANTS.TOTAL_CON_THROWS,
        thrownCount: GAME_CONSTANTS.AUTO_THROWN_CON,
        addedCount: GAME_CONSTANTS.REQUIRED_ADDED_CON,
        thrownVariants: fallbackOrder.map((b) => b.colorVariant),
        addedVariants: addedVariants.length === GAME_CONSTANTS.REQUIRED_ADDED_CON ? addedVariants : [3, 0, 1],
      },
    },
  ];
}

export function buildRecapVoiceClips(
  cards: RecapCardData[],
  options: { includeOpening?: boolean } = {},
): VoiceClip[] {
  const { includeOpening = true } = options;
  const cardClips: VoiceClip[] = cards.map((card) => ({
    id: card.voice.id,
    text: card.voice.text,
  }));
  if (!includeOpening) return cardClips;
  return [...VOICE_SCRIPTS.RECAP_OPEN, ...cardClips];
}

