export type AreaId = 'khan-pieu' | 'banh-giay' | 'tung-con';

export type CompletedAreas = Record<AreaId, boolean>;

export type PanoramaPhase =
  | 'festival-intro'
  | 'area-tour'
  | 'choose-area'
  | 'return-choose'
  | 'ending';

export type GameStageId =
  | 'PANORAMA'
  | 'STAGE_1_THO_CAM'
  | 'STAGE_2_1_MET_TRONG'
  | 'STAGE_2_2_LA_CHUOI'
  | 'STAGE_2_3_CHIA_BANH'
  | 'STAGE_3_1_SAP_XEP'
  | 'STAGE_3_2_TUNG_CON';

export type RackId = 'rack-3' | 'rack-5' | 'rack-4';

export interface RackConfig {
  id: RackId;
  hookCount: number;
  label: string;
}

export interface ScarfItem {
  id: string;
  colorIndex: number;
  location: 'table' | 'rack';
  rackId: RackId | null;
  hookIndex: number | null;
  tablePosition: { x: number; y: number };
}

export type TrayId = 'tray-2' | 'tray-0' | 'tray-4';

export interface BambooTray {
  id: TrayId;
  cakeCount: number;
  isOpen: boolean;
}

export interface LeafItem {
  id: string;
  location: 'source' | 'met';
  /** Normalized position within its container region (0..100%) */
  x: number;
  y: number;
  rotation: number;
}

export type CakeLocation = 'plate-left' | 'plate-right' | 'met' | 'plate-serve' | 'box';

export interface CakeItem {
  id: string;
  location: CakeLocation;
  x: number;
  y: number;
  hasLeaf: boolean;
}

export interface DistanceCardItem {
  id: string;
  value: 2 | 4 | 7;
  /** null if sitting in bottom dock, or boardIndex 0 (near), 1 (mid), 2 (far) */
  boardIndex: number | null;
}

export type ConBallLocation = 'reserve' | 'xuong' | 'thrown';

export interface ConBallItem {
  id: string;
  colorVariant: number;
  location: ConBallLocation;
  x: number;
  y: number;
}

export interface EvaluationResult {
  isCorrect: boolean;
  feedbackText: string;
  feedbackVoiceId: string;
}
