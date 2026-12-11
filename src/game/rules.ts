import { FEEDBACK_MESSAGES } from './voiceData';
import type {
  AreaId,
  BambooTray,
  CakeItem,
  CompletedAreas,
  ConBallItem,
  DistanceCardItem,
  EvaluationResult,
  LeafItem,
  RackConfig,
  RackId,
  ScarfItem,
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
  CORRECT_DISTANCE_ORDER: [2, 4, 7] as const,
  TOTAL_CON_THROWS: 6,
  AUTO_THROWN_CON: 2,
  RESERVE_CON_COUNT: 6,
  REQUIRED_ADDED_CON: 4,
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

export function createInitialDistanceCards(): DistanceCardItem[] {
  return [
    { id: 'card-4', value: 4, boardIndex: null },
    { id: 'card-7', value: 7, boardIndex: null },
    { id: 'card-2', value: 2, boardIndex: null },
  ];
}

export function createInitialConBalls(): ConBallItem[] {
  // 6 in reserve on left ground, 2 beside Xuong in the oval ground zone
  const reserveCoords = [
    { x: 18, y: 30 },
    { x: 49, y: 26 },
    { x: 80, y: 30 },
    { x: 22, y: 70 },
    { x: 52, y: 72 },
    { x: 82, y: 70 },
  ];
  const xuongCoords = [
    { x: 34, y: 50 },
    { x: 66, y: 52 },
  ];

  const reserve: ConBallItem[] = reserveCoords.map((pos, idx) => ({
    id: `con-reserve-${idx + 1}`,
    colorVariant: idx % 4,
    location: 'reserve',
    x: pos.x,
    y: pos.y,
  }));

  const xuong: ConBallItem[] = xuongCoords.map((pos, idx) => ({
    id: `con-xuong-${idx + 1}`,
    colorVariant: (idx + 2) % 4,
    location: 'xuong',
    x: pos.x,
    y: pos.y,
  }));

  return [...reserve, ...xuong];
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

export function evaluateStage3Order(cards: DistanceCardItem[]): EvaluationResult {
  const board0 = cards.find((c) => c.boardIndex === 0);
  const board1 = cards.find((c) => c.boardIndex === 1);
  const board2 = cards.find((c) => c.boardIndex === 2);

  if (!board0 || !board1 || !board2) {
    return {
      isCorrect: false,
      feedbackText: FEEDBACK_MESSAGES.STAGE_3_1_WRONG,
      feedbackVoiceId: 's31-err',
    };
  }

  const [e0, e1, e2] = GAME_CONSTANTS.CORRECT_DISTANCE_ORDER;
  if (board0.value === e0 && board1.value === e1 && board2.value === e2) {
    return {
      isCorrect: true,
      feedbackText: 'Đúng rồi! Chúng mình thử tung còn từ chỗ gần cột đến chỗ xa cột nhé!',
      feedbackVoiceId: 's31-ok',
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
      feedbackText: 'Đủ quả còn rồi! Xem mình tung tiếp nhé!',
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
 * Helper to place or swap a distance card on a board (0, 1, 2) or return it to dock (null).
 */
export function placeDistanceCard(
  cards: DistanceCardItem[],
  cardId: string,
  targetBoardIndex: number | null,
): DistanceCardItem[] {
  const dragged = cards.find((c) => c.id === cardId);
  if (!dragged) return cards;

  if (targetBoardIndex === null) {
    return cards.map((c) => (c.id === cardId ? { ...c, boardIndex: null } : c));
  }

  const occupant = cards.find((c) => c.id !== cardId && c.boardIndex === targetBoardIndex);
  const previousBoardIndex = dragged.boardIndex;

  return cards.map((c) => {
    if (c.id === cardId) {
      return { ...c, boardIndex: targetBoardIndex };
    }
    if (occupant && c.id === occupant.id) {
      // Swap with dragged card's previous slot (or send back to dock if dragged came from dock)
      return { ...c, boardIndex: previousBoardIndex };
    }
    return c;
  });
}
