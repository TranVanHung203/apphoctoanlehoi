export type AreaId = 'khan-pieu' | 'am-thuc' | 'tung-con';

export type CompletedAreas = Record<AreaId, boolean>;

export type MathObjectiveId =
  | 'kp-1' // Bài 2: Các số đến 10
  | 'kp-2' // Bài 1: Nhiều hơn, ít hơn, bằng nhau
  | 'at-1' // Bài 3: Số 0
  | 'at-2' // Bài 4: So sánh và xếp thứ tự số đến 10
  | 'at-3' // Bài 6: Phép cộng đến 10
  | 'at-4' // Bài 5: Tách và gộp số
  | 'tc-1' // Bài 7: Phép trừ đến 10
  | 'tc-2'; // Bài 8: Bảng cộng và bảng trừ

export type CompletedObjectives = Record<MathObjectiveId, boolean>;

export type PanoramaPhase =
  | 'festival-intro'
  | 'area-tour'
  | 'choose-area'
  | 'return-choose'
  | 'ending';

export type GameStageId =
  | 'PANORAMA'
  | 'STAGE_1_THO_CAM'
  | 'STAGE_2_1_CHON_GIO'
  | 'STAGE_2_2_XEP_GIO'
  | 'STAGE_2_3_GOM_COM'
  | 'STAGE_2_4_CHIA_COM'
  | 'STAGE_3_1_CHUAN_BI'
  | 'STAGE_3_2_NHAT_CON';

export type RackId = 'rack-less' | 'rack-more' | 'rack-equal';

export interface RackConfig {
  id: RackId;
  hookCount: number;
  label: string;
}

export type ScarfLocation = 'pool' | 'prep' | 'rack';

export interface ScarfItem {
  id: string;
  colorIndex: number;
  location: ScarfLocation;
  rackId: RackId | null;
  hookIndex: number | null;
  poolPosition: { x: number; y: number };
  prepPosition: { x: number; y: number } | null;
}

export type ComLamBasketRole = 'initial-row' | 'table-row' | 'target-empty' | 'retired';

export interface ComLamBasket {
  id: string;
  initialCount: number;
  role: ComLamBasketRole;
  /** Left-to-right slot index: 0..4 in Beat 1, 0..3 in Beats 2–4 for table-row baskets */
  rowIndex: number;
}

export interface ComLamTube {
  id: string;
  variant: number;
  originBasketId: string;
  basketId: string | null;
  location: 'basket' | 'plate' | 'bag';
}

export type ConBallLocation =
  | 'ground-wait'
  | 'basket'
  | 'in-hand'
  | 'flying'
  | 'landed-near'
  | 'landed-far'
  | 'collected';

export interface ConBallItem {
  id: string;
  colorVariant: number;
  location: ConBallLocation;
  x: number;
  y: number;
  /** Fixed starting coordinates behind the throwing line so returned balls go cleanly back to ground */
  waitHome: { x: number; y: number };
  /** Exact landing coordinates after being thrown so balls can be returned to ground during pickup adjustments */
  landedHome?: { location: 'landed-near' | 'landed-far'; x: number; y: number };
  /** Stable slot index (0..8) inside the wide-mouth bamboo basket so balls never overlap */
  basketSlot?: number | null;
  /** True for the 1 starter ball Xương places into the basket at the start of Beat 2 */
  lockedStarterInBeat2?: boolean;
}

export interface EvaluationResult {
  isCorrect: boolean;
  feedbackText: string;
  feedbackVoiceId: string;
}
