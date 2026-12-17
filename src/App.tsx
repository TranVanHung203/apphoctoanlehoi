import { useCallback, useEffect, useRef, useState } from 'react';
import { GameShell } from './components/GameShell';
import { IntroStage } from './components/stages/IntroStage';
import { ThoCamStage } from './components/stages/ThoCamStage';
import {
  AmThucStage,
  type Beat23Phase,
} from './components/stages/AmThucStage';
import {
  TungConStage,
  type FlyingBallState,
  type Stage3SubPhase,
  type XuongTarget,
} from './components/stages/TungConStage';
import {
  STAGE_3_FAR_LANDING_COORDS,
  STAGE_3_NEAR_LANDING_COORDS,
  areAllAreasCompleted,
  canSelectArea,
  countCompletedAreas,
  createInitialComLamState,
  createInitialCompletedAreas,
  createInitialCompletedObjectives,
  createInitialStage1Data,
  createInitialStage3Balls,
  createNumberChoices,
  evaluateStage1,
  evaluateStage1Prep,
  evaluateStage2BasketZero,
  evaluateStage2ComLamSum,
  evaluateStage2MergeComLam,
  evaluateStage2SortBaskets,
  evaluateStage2SplitComLam,
  evaluateStage3Beat1Prep,
  evaluateStage3Beat2Prep,
  evaluateStage3Collect,
  finalizeStage1PrepScarves,
  findFreeConBasketSlot,
  getAreaReturnPrompt,
  markAreaCompleted,
  markObjectiveCompleted,
  moveComLamTubeInMerge,
  moveComLamTubeInSplit,
  moveConBallToBasket,
  moveScarfToHook,
  moveScarfToPrep,
  prepareStage2RowBaskets,
  retireEmptySourceBaskets,
  retireLargeBaskets,
  returnConBallFromBasket,
  returnScarfToPool,
  returnScarfToTable,
  swapRowBaskets,
  switchRackClearScarves,
} from './game/rules';
import type {
  AreaId,
  ComLamBasket,
  ComLamTube,
  CompletedAreas,
  CompletedObjectives,
  ConBallItem,
  GameStageId,
  MathObjectiveId,
  PanoramaPhase,
  RackConfig,
  RackId,
  ScarfItem,
} from './game/types';
import {
  GOAL_RECAP_VOICES,
  VOICE_SCRIPTS,
  getStage1PrepVoice,
  type HighlightCueId,
  type VoiceClip,
} from './game/voiceData';
import {
  playSfx,
  setAmbientMusicActive,
  setVoiceMuted,
  speakClips,
  type SpeakSequenceHandle,
} from './utils/voice';

const AREA_ZOOM_ORIGINS: Record<AreaId, string> = {
  'khan-pieu': '16% 56%',
  'am-thuc': '43% 56%',
  'tung-con': '70% 50%',
};

const AREA_ENTRY_STAGES: Record<AreaId, GameStageId> = {
  'khan-pieu': 'STAGE_1_THO_CAM',
  'am-thuc': 'STAGE_2_1_CHON_GIO',
  'tung-con': 'STAGE_3_1_CHUAN_BI',
};

interface ZoomState {
  direction: 'in' | 'out';
  area: AreaId;
  active: boolean;
}

export default function App() {
  const initialAutostart =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('autostart') === '1';

  const [stage, setStage] = useState<GameStageId>('PANORAMA');
  const [panoramaPhase, setPanoramaPhase] = useState<PanoramaPhase>(
    initialAutostart ? 'choose-area' : 'festival-intro',
  );
  const [panoramaRunId, setPanoramaRunId] = useState(0);
  const [completedAreas, setCompletedAreas] = useState<CompletedAreas>(() =>
    createInitialCompletedAreas(),
  );
  const [completedObjectives, setCompletedObjectives] = useState<CompletedObjectives>(() =>
    createInitialCompletedObjectives(),
  );
  const [zoomState, setZoomState] = useState<ZoomState | null>(null);
  const [readyToReturnArea, setReadyToReturnArea] = useState<AreaId | null>(null);
  const [activeGoalRecapId, setActiveGoalRecapId] = useState<MathObjectiveId | null>(null);

  const [isMuted, setIsMuted] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isAudioPlaying, setIsAudioPlaying] = useState(false);
  const [activeHighlightCue, setActiveHighlightCue] = useState<HighlightCueId | null>(null);
  const [timedHighlightCue, setTimedHighlightCue] = useState<HighlightCueId | null>(null);

  // Stage 1 state (Gian hàng khăn piêu — Nhịp 1 & Nhịp 2)
  const initialStage1Ref = useRef<ReturnType<typeof createInitialStage1Data> | null>(null);
  if (!initialStage1Ref.current) {
    initialStage1Ref.current = createInitialStage1Data();
  }
  const [stage1TargetCount, setStage1TargetCount] = useState<4 | 6>(
    () => initialStage1Ref.current!.targetCount,
  );
  const [stage1RackConfigs, setStage1RackConfigs] = useState<RackConfig[]>(
    () => initialStage1Ref.current!.rackConfigs,
  );
  const [stage1Beat, setStage1Beat] = useState<'1_1' | '1_2'>('1_1');
  const [stage1PrepLocked, setStage1PrepLocked] = useState(false);
  const [selectedRackId, setSelectedRackId] = useState<RackId | null>(null);
  const [scarves, setScarves] = useState<ScarfItem[]>(() => initialStage1Ref.current!.scarves);
  const [stage1RevealedFrames, setStage1RevealedFrames] = useState<number>(0);
  const [stage1GuidedHang, setStage1GuidedHang] = useState(false);
  const [stage1Completed, setStage1Completed] = useState(false);

  // Stage 2 state (Gian hàng ẩm thực Thái — Cơm lam, 4 Nhịp)
  const initialStage2Ref = useRef<ReturnType<typeof createInitialComLamState> | null>(null);
  if (!initialStage2Ref.current) {
    initialStage2Ref.current = createInitialComLamState();
  }
  const [comLamBaskets, setComLamBaskets] = useState<ComLamBasket[]>(
    () => initialStage2Ref.current!.baskets,
  );
  const [comLamTubes, setComLamTubes] = useState<ComLamTube[]>(
    () => initialStage2Ref.current!.tubes,
  );
  const [revealedWrongBasketId, setRevealedWrongBasketId] = useState<string | null>(null);
  const [isBeat1Locked, setIsBeat1Locked] = useState(false);
  const [basketZeroSuccess, setBasketZeroSuccess] = useState(false);
  const [isRowSortLocked, setIsRowSortLocked] = useState(false);
  const [beat23Phase, setBeat23Phase] = useState<Beat23Phase>('ask-sum');
  const [sumChoices, setSumChoices] = useState<number[]>(() => createNumberChoices(5, [4, 5, 6]));
  const [isSumLocked, setIsSumLocked] = useState(false);
  const [isSplitLocked, setIsSplitLocked] = useState(false);
  const [isBagClosed, setIsBagClosed] = useState(false);
  const [beat24Completed, setBeat24Completed] = useState(false);

  // Stage 3 state (Sân tung còn — Nhịp 1, Nhịp 2 & Thu nhặt)
  const [stage3Balls, setStage3Balls] = useState<ConBallItem[]>(() => createInitialStage3Balls());
  const stage3BallsRef = useRef<ConBallItem[]>(stage3Balls);
  stage3BallsRef.current = stage3Balls;
  const [stage3SubPhase, setStage3SubPhase] = useState<Stage3SubPhase>('beat1-prep');
  const [cameraPan, setCameraPan] = useState<'play' | 'far'>('play');
  const [basketOpen, setBasketOpen] = useState(true);
  const [lidProgress, setLidProgress] = useState(1);
  const lidProgressRef = useRef(1);
  const [stage3CameraHint, setStage3CameraHint] = useState<'far' | 'play' | null>(null);
  const [isConInteractionLocked, setIsConInteractionLocked] = useState(false);
  const [flyingBall, setFlyingBall] = useState<FlyingBallState | null>(null);
  const [xuongTarget, setXuongTarget] = useState<XuongTarget>('wait');
  const [xuongPoseOverride, setXuongPoseOverride] = useState<'pickup' | 'carry' | 'throw' | null>(null);
  const [xuongIsWalking, setXuongIsWalking] = useState(false);
  const [heldBallVariant, setHeldBallVariant] = useState<number | null>(null);

  const speechHandleRef = useRef<SpeakSequenceHandle | null>(null);
  const timersRef = useRef<number[]>([]);
  const rafRef = useRef<number | null>(null);
  const lidRafRef = useRef<number | null>(null);
  const zoomRafRef = useRef<number | null>(null);
  const throwTokenRef = useRef<number>(0);
  const goalRecapAfterRef = useRef<(() => void) | null>(null);

  const clearTimersAndSpeech = useCallback(() => {
    throwTokenRef.current += 1;
    speechHandleRef.current?.cancel();
    speechHandleRef.current = null;
    goalRecapAfterRef.current = null;
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (lidRafRef.current !== null) {
      cancelAnimationFrame(lidRafRef.current);
      lidRafRef.current = null;
    }
    setActiveHighlightCue(null);
    setTimedHighlightCue(null);
    setActiveGoalRecapId(null);
    setRevealedWrongBasketId(null);
    setIsBeat1Locked(false);
    setStage3CameraHint(null);
    setXuongIsWalking(false);
    setIsSpeaking(false);
    setIsAudioPlaying(false);
  }, []);

  useEffect(() => {
    return () => {
      if (zoomRafRef.current !== null) {
        cancelAnimationFrame(zoomRafRef.current);
      }
    };
  }, []);

  const scheduleTimeout = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(fn, ms);
    timersRef.current.push(id);
    return id;
  }, []);

  const runSpeech = useCallback(
    (
      clips: VoiceClip[],
      onDone?: () => void,
      onClipStart?: (clip: VoiceClip, index: number) => void,
    ) => {
      speechHandleRef.current?.cancel();
      setTimedHighlightCue(null);
      setIsSpeaking(true);
      setIsAudioPlaying(false);
      speechHandleRef.current = speakClips(clips, {
        muted: isMuted,
        onClipStart: (clip, index) => {
          setActiveHighlightCue(clip.highlightCue ?? null);
          setTimedHighlightCue(null);
          onClipStart?.(clip, index);
        },
        onTimedCueChange: (cue) => {
          setTimedHighlightCue(cue ?? null);
        },
        onPlayingChange: (playing) => {
          setIsAudioPlaying(playing);
        },
        onComplete: () => {
          setIsSpeaking(false);
          setIsAudioPlaying(false);
          setActiveHighlightCue(null);
          setTimedHighlightCue(null);
          onDone?.();
        },
      });
    },
    [isMuted],
  );

  const waitForMs = useCallback((ms: number, token: number): Promise<boolean> => {
    return new Promise((resolve) => {
      const id = window.setTimeout(() => {
        resolve(throwTokenRef.current === token);
      }, ms);
      timersRef.current.push(id);
    });
  }, []);

  const recordObjectiveAndPlayRecap = useCallback(
    (objectiveId: MathObjectiveId, onAfterRecap: () => void) => {
      setCompletedObjectives((prev) => markObjectiveCompleted(prev, objectiveId));
      setActiveGoalRecapId(objectiveId);
      const finish = () => {
        goalRecapAfterRef.current = null;
        setActiveGoalRecapId(null);
        onAfterRecap();
      };
      goalRecapAfterRef.current = finish;
      runSpeech([GOAL_RECAP_VOICES[objectiveId]], finish);
    },
    [runSpeech],
  );

  const completeAreaAndPromptReturn = useCallback(
    (area: AreaId) => {
      const nextCompleted = markAreaCompleted(completedAreas, area);
      setCompletedAreas(nextCompleted);
      const nextPrompt = getAreaReturnPrompt(nextCompleted);
      setReadyToReturnArea(area);
      runSpeech([{ id: nextPrompt.voiceId, text: nextPrompt.text }]);
    },
    [completedAreas, runSpeech],
  );

  const animateThrow = useCallback(
    (
      ball: {
        id: string;
        colorVariant: number;
        landingTarget: 'near' | 'far';
        landingWorldX: number;
        landingWorldY: number;
      },
      passThroughHoop: boolean,
      token: number,
    ): Promise<boolean> => {
      return new Promise((resolve) => {
        if (throwTokenRef.current !== token) {
          resolve(false);
          return;
        }
        // Throwing wrist origin in 1840x720 world when Xương stands at left: 58.6%, bottom: 30%
        const origin = { x: 56.2, y: 44.0 };
        playSfx('throw');
        let playedScoreChime = false;
        const start = performance.now();
        const duration = 740;
        const tick = (now: number) => {
          if (throwTokenRef.current !== token) {
            setFlyingBall(null);
            resolve(false);
            return;
          }
          const progress = Math.min(1, (now - start) / duration);
          if (passThroughHoop && !playedScoreChime && progress >= 0.62) {
            playedScoreChime = true;
            playSfx('pickup');
          }
          setFlyingBall({
            id: ball.id,
            colorVariant: ball.colorVariant,
            progress,
            startX: origin.x,
            startY: origin.y,
            passThroughHoop,
            landingTarget: ball.landingTarget,
            landingWorldX: ball.landingWorldX,
            landingWorldY: ball.landingWorldY,
          });
          if (progress < 1) {
            rafRef.current = requestAnimationFrame(tick);
          } else {
            setFlyingBall(null);
            resolve(true);
          }
        };
        rafRef.current = requestAnimationFrame(tick);
      });
    },
    [],
  );

  const performConThrows = useCallback(
    async (
      items: Array<{
        id: string;
        colorVariant: number;
        landingTarget: 'near' | 'far';
        landingCoord: { x: number; y: number };
        passThroughHoop: boolean;
      }>,
      token: number,
      onPickBall: (id: string) => void,
      onFlyBall: (id: string) => void,
      onLandBall: (id: string, target: 'near' | 'far', coord: { x: number; y: number }) => void,
    ): Promise<boolean> => {
      for (let i = 0; i < items.length; i++) {
        const item = items[i];
        const toBasketMs = i === 0 ? 280 : 420;

        setXuongPoseOverride(null);
        setHeldBallVariant(null);
        setXuongTarget('basket');
        setXuongIsWalking(true);
        if (!(await waitForMs(toBasketMs, token))) return false;
        setXuongIsWalking(false);

        setXuongPoseOverride('pickup');
        if (!(await waitForMs(220, token))) return false;
        playSfx('pickup');
        onPickBall(item.id);
        setHeldBallVariant(item.colorVariant);
        if (!(await waitForMs(240, token))) return false;

        setXuongPoseOverride('carry');
        setXuongTarget('mark');
        setXuongIsWalking(true);
        if (!(await waitForMs(500, token))) return false;
        setXuongIsWalking(false);

        if (!(await waitForMs(110, token))) return false;
        setXuongPoseOverride('throw');
        if (!(await waitForMs(180, token))) return false;

        setHeldBallVariant(null);
        onFlyBall(item.id);

        // Compute landing point inside 1840x720 world percentages
        const landingWorldX =
          item.landingTarget === 'far'
            ? 8.2 + (item.landingCoord.x / 100) * 21
            : 40.2 + (item.landingCoord.x / 100) * 14.2;
        const landingWorldY =
          item.landingTarget === 'far'
            ? 58 + (item.landingCoord.y / 100) * 26
            : 57 + (item.landingCoord.y / 100) * 25;

        const ok = await animateThrow(
          {
            id: item.id,
            colorVariant: item.colorVariant,
            landingTarget: item.landingTarget,
            landingWorldX,
            landingWorldY,
          },
          item.passThroughHoop,
          token,
        );
        if (!ok) return false;

        onLandBall(item.id, item.landingTarget, item.landingCoord);
        setXuongPoseOverride(null);
        if (!(await waitForMs(140, token))) return false;
      }
      return true;
    },
    [animateThrow, waitForMs],
  );

  const setSyncedLidProgress = useCallback((val: number) => {
    lidProgressRef.current = val;
    setLidProgress(val);
  }, []);

  const animateStage3Lid = useCallback(
    async (
      open: boolean,
      token: number,
      opts: { walkBackToWait?: boolean } = {},
    ): Promise<boolean> => {
      if (throwTokenRef.current !== token) return false;
      const targetProgress = open ? 1 : 0;
      const startProgress = lidProgressRef.current;

      setXuongPoseOverride(null);
      setXuongTarget('basket');
      setXuongIsWalking(true);
      if (!(await waitForMs(300, token))) return false;
      setXuongIsWalking(false);

      setXuongPoseOverride('pickup');
      playSfx('lid');

      const ok = await new Promise<boolean>((resolve) => {
        const start = performance.now();
        const duration = 380;
        const tick = (now: number) => {
          if (throwTokenRef.current !== token) {
            resolve(false);
            return;
          }
          const t = Math.min(1, (now - start) / duration);
          const nextVal = startProgress + (targetProgress - startProgress) * t;
          setSyncedLidProgress(nextVal);
          if (t < 1) {
            lidRafRef.current = requestAnimationFrame(tick);
          } else {
            lidRafRef.current = null;
            setSyncedLidProgress(targetProgress);
            resolve(true);
          }
        };
        lidRafRef.current = requestAnimationFrame(tick);
      });

      if (!ok || throwTokenRef.current !== token) return false;
      setBasketOpen(open);
      setXuongPoseOverride(null);

      if (opts.walkBackToWait !== false) {
        setXuongTarget('wait');
        setXuongIsWalking(true);
        if (!(await waitForMs(300, token))) return false;
        setXuongIsWalking(false);
      }

      return true;
    },
    [setSyncedLidProgress, waitForMs],
  );

  // Sync mute state & ambient sound
  useEffect(() => {
    setVoiceMuted(isMuted);
    setAmbientMusicActive(!isMuted);
  }, [isMuted]);

  useEffect(() => {
    const unlock = () => {
      if (!isMuted) setAmbientMusicActive(true);
    };
    window.addEventListener('pointerdown', unlock, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', unlock);
      setAmbientMusicActive(false);
    };
  }, [isMuted]);

  useEffect(() => {
    if (stage === 'PANORAMA' && panoramaPhase === 'festival-intro') {
      document.body.dataset.state = 'title';
    } else if (stage === 'PANORAMA' && panoramaPhase === 'ending') {
      document.body.dataset.state = 'gameover';
    } else {
      document.body.dataset.state = 'playing';
    }
  }, [stage, panoramaPhase]);

  // Panorama sequences
  useEffect(() => {
    if (stage !== 'PANORAMA') return;
    clearTimersAndSpeech();

    if (panoramaPhase === 'festival-intro') {
      runSpeech(VOICE_SCRIPTS.FESTIVAL_INTRO, () => {
        setPanoramaPhase('area-tour');
        runSpeech(VOICE_SCRIPTS.AREA_TOUR, () => {
          setPanoramaPhase('choose-area');
          runSpeech(VOICE_SCRIPTS.CHOOSE_AREA_FIRST);
        });
      });
    } else if (panoramaPhase === 'choose-area') {
      runSpeech(VOICE_SCRIPTS.CHOOSE_AREA_FIRST);
    } else if (panoramaPhase === 'return-choose') {
      scheduleTimeout(() => {
        setZoomState(null);
        runSpeech(VOICE_SCRIPTS.CHOOSE_AREA_NEXT);
      }, 620);
    } else if (panoramaPhase === 'ending') {
      scheduleTimeout(() => {
        setZoomState(null);
        playSfx('applause');
        runSpeech(VOICE_SCRIPTS.ENDING);
      }, 620);
    }

    return () => {
      clearTimersAndSpeech();
    };
  }, [stage, panoramaRunId]); // eslint-disable-line react-hooks/exhaustive-deps

  // Stage entry sequences
  useEffect(() => {
    if (stage === 'PANORAMA') return;
    clearTimersAndSpeech();

    if (stage === 'STAGE_1_THO_CAM') {
      const data = createInitialStage1Data();
      setStage1TargetCount(data.targetCount);
      setStage1RackConfigs(data.rackConfigs);
      setScarves(data.scarves);
      setSelectedRackId(null);
      setStage1Beat('1_1');
      setStage1PrepLocked(false);
      setStage1RevealedFrames(0);
      setStage1GuidedHang(false);
      setStage1Completed(false);

      runSpeech(getStage1PrepVoice(data.targetCount));
    } else if (stage === 'STAGE_2_1_CHON_GIO') {
      const init = createInitialComLamState();
      setComLamBaskets(init.baskets);
      setComLamTubes(init.tubes);
      setRevealedWrongBasketId(null);
      setIsBeat1Locked(false);
      setBasketZeroSuccess(false);
      setIsRowSortLocked(false);
      setBeat23Phase('ask-sum');
      setSumChoices(createNumberChoices(5, [4, 5, 6]));
      setIsSumLocked(false);
      setIsSplitLocked(false);
      setIsBagClosed(false);
      setBeat24Completed(false);
      runSpeech(VOICE_SCRIPTS.STAGE_2_1_INTRO);
    } else if (stage === 'STAGE_2_2_XEP_GIO') {
      setIsRowSortLocked(false);
      runSpeech(VOICE_SCRIPTS.STAGE_2_2_INTRO);
    } else if (stage === 'STAGE_2_3_GOM_COM') {
      setBeat23Phase('ask-sum');
      setSumChoices(createNumberChoices(5, [4, 5, 6]));
      setIsSumLocked(false);
      runSpeech(VOICE_SCRIPTS.STAGE_2_3_ASK_TOTAL);
    } else if (stage === 'STAGE_2_4_CHIA_COM') {
      setIsSplitLocked(false);
      setIsBagClosed(false);
      setBeat24Completed(false);
      runSpeech(VOICE_SCRIPTS.STAGE_2_4_INTRO);
    } else if (stage === 'STAGE_3_1_CHUAN_BI') {
      const initBalls = createInitialStage3Balls();
      setStage3Balls(initBalls);
      setStage3SubPhase('beat1-prep');
      setCameraPan('play');
      setBasketOpen(true);
      setSyncedLidProgress(1);
      setStage3CameraHint(null);
      setIsConInteractionLocked(false);
      setFlyingBall(null);
      setXuongTarget('wait');
      setXuongPoseOverride(null);
      setXuongIsWalking(false);
      setHeldBallVariant(null);

      runSpeech([
        ...VOICE_SCRIPTS.STAGE_3_1_INTRO,
        ...VOICE_SCRIPTS.STAGE_3_1_PREP,
      ]);
    }

    return () => {
      clearTimersAndSpeech();
    };
  }, [stage]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleSkipIntroToChooseArea = () => {
    if (stage !== 'PANORAMA' || zoomState !== null) return;
    if (panoramaPhase !== 'festival-intro' && panoramaPhase !== 'area-tour') return;
    clearTimersAndSpeech();
    setPanoramaPhase('choose-area');
    runSpeech(VOICE_SCRIPTS.CHOOSE_AREA_FIRST);
  };

  const handleSelectArea = (area: AreaId) => {
    if (zoomState !== null || stage !== 'PANORAMA') return;
    if (panoramaPhase !== 'choose-area' && panoramaPhase !== 'return-choose') return;
    if (!canSelectArea(completedAreas, area)) return;

    clearTimersAndSpeech();
    setReadyToReturnArea(null);
    setZoomState({ direction: 'in', area, active: false });

    zoomRafRef.current = requestAnimationFrame(() => {
      zoomRafRef.current = requestAnimationFrame(() => {
        setZoomState({ direction: 'in', area, active: true });
      });
    });

    scheduleTimeout(() => {
      setZoomState(null);
      setStage(AREA_ENTRY_STAGES[area]);
    }, 540);
  };

  const handleReturnToPanorama = () => {
    const returnArea = readyToReturnArea;
    if (zoomState !== null || !returnArea) return;
    const allDone = areAllAreasCompleted(completedAreas);

    clearTimersAndSpeech();
    setReadyToReturnArea(null);
    setZoomState({ direction: 'out', area: returnArea, active: false });
    setPanoramaPhase(allDone ? 'ending' : 'return-choose');
    setStage('PANORAMA');
    setPanoramaRunId((id) => id + 1);

    zoomRafRef.current = requestAnimationFrame(() => {
      zoomRafRef.current = requestAnimationFrame(() => {
        setZoomState({ direction: 'out', area: returnArea, active: true });
      });
    });
  };

  const handleReplayVoice = () => {
    // Replaying voice NEVER alters state, resets placed items, or restarts throws
    if (stage === 'PANORAMA') {
      if (panoramaPhase === 'festival-intro') {
        runSpeech(VOICE_SCRIPTS.FESTIVAL_INTRO, () => {
          setPanoramaPhase('area-tour');
          runSpeech(VOICE_SCRIPTS.AREA_TOUR, () => {
            setPanoramaPhase('choose-area');
            runSpeech(VOICE_SCRIPTS.CHOOSE_AREA_FIRST);
          });
        });
      } else if (panoramaPhase === 'area-tour') {
        runSpeech(VOICE_SCRIPTS.AREA_TOUR, () => {
          setPanoramaPhase('choose-area');
          runSpeech(VOICE_SCRIPTS.CHOOSE_AREA_FIRST);
        });
      } else if (panoramaPhase === 'choose-area') {
        runSpeech(VOICE_SCRIPTS.CHOOSE_AREA_FIRST);
      } else if (panoramaPhase === 'return-choose') {
        runSpeech(VOICE_SCRIPTS.CHOOSE_AREA_NEXT);
      } else if (panoramaPhase === 'ending') {
        runSpeech(VOICE_SCRIPTS.ENDING);
      }
      return;
    }

    if (activeGoalRecapId !== null) {
      const pending = goalRecapAfterRef.current;
      runSpeech([GOAL_RECAP_VOICES[activeGoalRecapId]], () => {
        pending?.();
      });
      return;
    }

    if (readyToReturnArea) {
      const prompt = getAreaReturnPrompt(completedAreas);
      runSpeech([{ id: prompt.voiceId, text: prompt.text }]);
      return;
    }

    if (stage === 'STAGE_1_THO_CAM') {
      if (stage1Beat === '1_1') {
        runSpeech(getStage1PrepVoice(stage1TargetCount));
      } else if (!selectedRackId) {
        runSpeech([
          ...VOICE_SCRIPTS.STAGE_1_2_INTRO,
          ...VOICE_SCRIPTS.STAGE_1_2_CHOOSE_FRAME,
        ]);
      } else {
        runSpeech(VOICE_SCRIPTS.STAGE_1_2_GUIDE_HANG);
      }
    } else if (stage === 'STAGE_2_1_CHON_GIO') {
      setRevealedWrongBasketId(null);
      setIsBeat1Locked(false);
      runSpeech(VOICE_SCRIPTS.STAGE_2_1_INTRO);
    } else if (stage === 'STAGE_2_2_XEP_GIO') {
      runSpeech(VOICE_SCRIPTS.STAGE_2_2_INTRO);
    } else if (stage === 'STAGE_2_3_GOM_COM') {
      if (beat23Phase === 'ask-sum') runSpeech(VOICE_SCRIPTS.STAGE_2_3_ASK_TOTAL);
      else if (beat23Phase === 'merge-tubes') runSpeech(VOICE_SCRIPTS.STAGE_2_3_MERGE_TASK);
    } else if (stage === 'STAGE_2_4_CHIA_COM') {
      runSpeech(beat24Completed ? VOICE_SCRIPTS.STAGE_2_4_CONFIRM : VOICE_SCRIPTS.STAGE_2_4_INTRO);
    } else if (stage === 'STAGE_3_1_CHUAN_BI') {
      if (
        isConInteractionLocked ||
        stage3SubPhase === 'beat1-throw' ||
        stage3SubPhase === 'beat2-auto-prep' ||
        stage3SubPhase === 'beat2-throw' ||
        stage3SubPhase === 'closing-basket'
      ) {
        return;
      }
      if (stage3SubPhase === 'beat1-prep') runSpeech(VOICE_SCRIPTS.STAGE_3_1_PREP);
      else if (stage3SubPhase === 'beat2-prep') runSpeech(VOICE_SCRIPTS.STAGE_3_2_PREP);
      else if (stage3SubPhase === 'collect') runSpeech(VOICE_SCRIPTS.STAGE_3_COLLECT_PROMPT);
      else if (stage3SubPhase === 'completed') runSpeech(VOICE_SCRIPTS.STAGE_3_ENDING);
    }
  };

  const handleRestart = () => {
    clearTimersAndSpeech();
    if (zoomRafRef.current !== null) {
      cancelAnimationFrame(zoomRafRef.current);
      zoomRafRef.current = null;
    }
    setCompletedAreas(createInitialCompletedAreas());
    setCompletedObjectives(createInitialCompletedObjectives());
    setZoomState(null);
    setReadyToReturnArea(null);
    const s1 = createInitialStage1Data();
    setStage1TargetCount(s1.targetCount);
    setStage1RackConfigs(s1.rackConfigs);
    setScarves(s1.scarves);
    setStage1Beat('1_1');
    setStage1PrepLocked(false);
    setSelectedRackId(null);
    setStage1RevealedFrames(0);
    setStage1GuidedHang(false);
    setStage1Completed(false);
    const initStage2 = createInitialComLamState();
    setComLamBaskets(initStage2.baskets);
    setComLamTubes(initStage2.tubes);
    setRevealedWrongBasketId(null);
    setIsBeat1Locked(false);
    setBasketZeroSuccess(false);
    setIsRowSortLocked(false);
    setBeat23Phase('ask-sum');
    setSumChoices(createNumberChoices(5, [4, 5, 6]));
    setIsSumLocked(false);
    setIsSplitLocked(false);
    setIsBagClosed(false);
    setBeat24Completed(false);
    setStage3Balls(createInitialStage3Balls());
    setStage3SubPhase('beat1-prep');
    setCameraPan('play');
    setBasketOpen(true);
    setSyncedLidProgress(1);
    setStage3CameraHint(null);
    setIsConInteractionLocked(false);
    setFlyingBall(null);
    setXuongTarget('wait');
    setXuongPoseOverride(null);
    setXuongIsWalking(false);
    setHeldBallVariant(null);
    setPanoramaPhase('festival-intro');
    setStage('PANORAMA');
    setPanoramaRunId((id) => id + 1);
  };

  // --- Stage 1 Handlers ---
  const handleMoveScarfToPrep = (scarfId: string, dropPos?: { x: number; y: number }) => {
    if (stage1Beat !== '1_1' || stage1PrepLocked) return;
    setScarves((prev) => moveScarfToPrep(prev, scarfId, dropPos));
  };

  const handleReturnScarfToPool = (scarfId: string) => {
    if (stage1Beat !== '1_1' || stage1PrepLocked) return;
    setScarves((prev) => returnScarfToPool(prev, scarfId));
  };

  const handleCheckStage1Prep = () => {
    if (stage1Beat !== '1_1' || stage1PrepLocked) return;
    const res = evaluateStage1Prep(scarves, stage1TargetCount);
    if (!res.isCorrect) {
      playSfx('tryagain');
      runSpeech([{ id: res.feedbackVoiceId, text: res.feedbackText }]);
      return;
    }

    playSfx('success');
    setStage1PrepLocked(true);

    recordObjectiveAndPlayRecap('kp-1', () => {
      setScarves((prev) => finalizeStage1PrepScarves(prev));
      setStage1Beat('1_2');
      setStage1RevealedFrames(3);
      runSpeech([
        ...VOICE_SCRIPTS.STAGE_1_2_INTRO,
        ...VOICE_SCRIPTS.STAGE_1_2_CHOOSE_FRAME,
      ]);
    });
  };

  const handleSelectRack = (rackId: RackId) => {
    if (stage1Beat !== '1_2' || stage1Completed) return;
    if (!stage1GuidedHang) {
      setStage1GuidedHang(true);
      runSpeech(VOICE_SCRIPTS.STAGE_1_2_GUIDE_HANG);
    }
    if (selectedRackId !== rackId) {
      setSelectedRackId(rackId);
      setScarves((prev) => switchRackClearScarves(prev));
    }
  };

  const handleHangScarf = (scarfId: string, rackId: RackId, hookIndex: number) => {
    if (stage1Beat !== '1_2' || stage1Completed) return;
    setScarves((prev) => moveScarfToHook(prev, scarfId, rackId, hookIndex));
  };

  const handleReturnScarf = (scarfId: string) => {
    if (stage1Beat !== '1_2' || stage1Completed) return;
    setScarves((prev) => returnScarfToTable(prev, scarfId));
  };

  const handleCheckStage1 = () => {
    if (stage1Beat !== '1_2' || stage1Completed) return;
    const result = evaluateStage1(selectedRackId, scarves, stage1TargetCount);
    if (!result.isCorrect) {
      playSfx('tryagain');
      runSpeech([{ id: result.feedbackVoiceId, text: result.feedbackText }]);
      return;
    }

    playSfx('success');
    setStage1Completed(true);
    recordObjectiveAndPlayRecap('kp-2', () => {
      completeAreaAndPromptReturn('khan-pieu');
    });
  };

  // --- Stage 2 Handlers (Cơm lam, 4 Nhịp) ---
  const handleSelectBasketZero = (basketId: string) => {
    if (basketZeroSuccess || isBeat1Locked) return;
    const result = evaluateStage2BasketZero(basketId, comLamBaskets);
    if (!result.isCorrect) {
      setIsBeat1Locked(true);
      setRevealedWrongBasketId(basketId);
      playSfx('tryagain');
      runSpeech([{ id: result.feedbackVoiceId, text: result.feedbackText }], () => {
        setRevealedWrongBasketId(null);
        setIsBeat1Locked(false);
      });
      return;
    }

    playSfx('success');
    setBasketZeroSuccess(true);
    recordObjectiveAndPlayRecap('at-1', () => {
      setComLamBaskets((prev) => prepareStage2RowBaskets(prev));
      setStage('STAGE_2_2_XEP_GIO');
    });
  };

  const handleSwapRowBasket = (draggedBasketId: string, targetRowIndex: 0 | 1 | 2 | 3) => {
    if (isRowSortLocked) return;
    setComLamBaskets((prev) => swapRowBaskets(prev, draggedBasketId, targetRowIndex));
  };

  const handleCheckStage2RowSort = () => {
    if (isRowSortLocked) return;
    const result = evaluateStage2SortBaskets(comLamBaskets);
    if (!result.isCorrect) {
      playSfx('tryagain');
      runSpeech([{ id: result.feedbackVoiceId, text: result.feedbackText }]);
      return;
    }

    playSfx('success');
    setIsRowSortLocked(true);
    recordObjectiveAndPlayRecap('at-2', () => {
      setComLamBaskets((prev) => retireLargeBaskets(prev));
      setStage('STAGE_2_3_GOM_COM');
    });
  };

  const handleSelectSumChoice = (val: number) => {
    if (beat23Phase !== 'ask-sum' || isSumLocked) return;
    const result = evaluateStage2ComLamSum(val);
    if (!result.isCorrect) {
      playSfx('tryagain');
      runSpeech([{ id: result.feedbackVoiceId, text: result.feedbackText }]);
      return;
    }

    playSfx('success');
    setIsSumLocked(true);
    setBeat23Phase('merge-tubes');
    scheduleTimeout(() => {
      runSpeech(VOICE_SCRIPTS.STAGE_2_3_MERGE_TASK);
    }, 180);
  };

  const handleMoveTubeInMerge = (tubeId: string, destinationBasketId: string) => {
    if (beat23Phase !== 'merge-tubes') return;
    setComLamTubes((prev) =>
      moveComLamTubeInMerge(prev, comLamBaskets, tubeId, destinationBasketId),
    );
  };

  const handleCheckStage2Merge = () => {
    if (beat23Phase !== 'merge-tubes') return;
    const result = evaluateStage2MergeComLam(comLamTubes, comLamBaskets);
    if (!result.isCorrect) {
      playSfx('tryagain');
      runSpeech([{ id: result.feedbackVoiceId, text: result.feedbackText }]);
      return;
    }

    playSfx('success');
    setBeat23Phase('completed');

    recordObjectiveAndPlayRecap('at-3', () => {
      setComLamBaskets((prev) => retireEmptySourceBaskets(prev));
      setStage('STAGE_2_4_CHIA_COM');
    });
  };

  const handleMoveTubeInSplit = (tubeId: string, destination: 'plate' | 'bag' | 'basket') => {
    if (beat24Completed || isSplitLocked) return;
    setComLamTubes((prev) =>
      moveComLamTubeInSplit(prev, comLamBaskets, tubeId, destination),
    );
  };

  const handleCheckStage2Split = () => {
    if (beat24Completed || isSplitLocked) return;
    const result = evaluateStage2SplitComLam(comLamTubes, comLamBaskets);
    if (!result.isCorrect) {
      playSfx('tryagain');
      runSpeech([{ id: result.feedbackVoiceId, text: result.feedbackText }]);
      return;
    }

    playSfx('success');
    setIsSplitLocked(true);
    recordObjectiveAndPlayRecap('at-4', () => {
      setIsBagClosed(true);
      playSfx('lid');
      setBeat24Completed(true);
      runSpeech(VOICE_SCRIPTS.STAGE_2_4_CONFIRM, () => {
        completeAreaAndPromptReturn('am-thuc');
      });
    });
  };

  // --- Stage 3 Handlers (Sân tung còn — Nhịp 1, Nhịp 2 & Thu nhặt) ---
  const handleMoveStage3Ball = (
    ballId: string,
    to: 'ground-wait' | 'landed-near' | 'landed-far' | 'basket',
  ) => {
    if (isConInteractionLocked) return;
    if (
      stage3SubPhase !== 'beat1-prep' &&
      stage3SubPhase !== 'beat2-prep' &&
      stage3SubPhase !== 'collect'
    ) {
      return;
    }

    setStage3CameraHint(null);
    setStage3Balls((prev) => {
      if (to === 'basket') {
        const mode =
          stage3SubPhase === 'collect'
            ? 'collect'
            : stage3SubPhase === 'beat2-prep'
              ? 'beat2-prep'
              : 'beat1-prep';
        return moveConBallToBasket(prev, ballId, mode);
      }
      return returnConBallFromBasket(prev, ballId);
    });
  };

  const makeThrowStateHandlers = () => ({
    onPickBall: (pickedId: string) => {
      setStage3Balls((prev) =>
        prev.map((b) =>
          b.id === pickedId
            ? { ...b, location: 'in-hand', basketSlot: null, lockedStarterInBeat2: false }
            : b,
        ),
      );
    },
    onFlyBall: (flyingId: string) => {
      setStage3Balls((prev) =>
        prev.map((b) =>
          b.id === flyingId ? { ...b, location: 'flying', basketSlot: null } : b,
        ),
      );
    },
    onLandBall: (landedId: string, target: 'near' | 'far', coord: { x: number; y: number }) => {
      const landingLoc = target === 'far' ? 'landed-far' : 'landed-near';
      setStage3Balls((prev) =>
        prev.map((b) =>
          b.id === landedId
            ? {
                ...b,
                location: landingLoc,
                x: coord.x,
                y: coord.y,
                basketSlot: null,
                lockedStarterInBeat2: false,
                landedHome: { location: landingLoc, x: coord.x, y: coord.y },
              }
            : b,
        ),
      );
    },
  });

  const handleCheckStage3Beat1Prep = () => {
    if (stage3SubPhase !== 'beat1-prep' || isConInteractionLocked) return;
    const res = evaluateStage3Beat1Prep(stage3Balls);
    if (!res.isCorrect) {
      playSfx('tryagain');
      runSpeech([{ id: res.feedbackVoiceId, text: res.feedbackText }]);
      return;
    }

    playSfx('success');
    setIsConInteractionLocked(true);
    setStage3SubPhase('beat1-recap');

    const token = throwTokenRef.current;
    recordObjectiveAndPlayRecap('tc-1', async () => {
      if (throwTokenRef.current !== token) return;
      setStage3SubPhase('beat1-throw');

      const basketBalls = stage3BallsRef.current
        .filter((b) => b.location === 'basket')
        .sort((a, b) => (a.basketSlot ?? 0) - (b.basketSlot ?? 0));

      let nearIdx = 0;
      let farIdx = 0;
      const throwItems = basketBalls.map((b, idx) => {
        const isFar = idx === 1 || idx === 3;
        const coord = isFar
          ? STAGE_3_FAR_LANDING_COORDS[farIdx++]
          : STAGE_3_NEAR_LANDING_COORDS[nearIdx++];
        return {
          id: b.id,
          colorVariant: b.colorVariant,
          landingTarget: (isFar ? 'far' : 'near') as 'near' | 'far',
          landingCoord: coord,
          passThroughHoop: isFar,
        };
      });

      const handlers = makeThrowStateHandlers();
      const threwOk = await performConThrows(
        throwItems,
        token,
        handlers.onPickBall,
        handlers.onFlyBall,
        handlers.onLandBall,
      );
      if (!threwOk || throwTokenRef.current !== token) return;

      // Transition seamlessly to Beat 2: Xương picks 1 unused ball from the ground and places it into the basket
      setStage3SubPhase('beat2-auto-prep');
      const starterBall = stage3BallsRef.current.find((b) => b.location === 'ground-wait');
      if (starterBall) {
        setXuongPoseOverride(null);
        setXuongTarget({ zoneX: starterBall.x });
        setXuongIsWalking(true);
        if (!(await waitForMs(420, token))) return;
        setXuongIsWalking(false);

        setXuongPoseOverride('pickup');
        if (!(await waitForMs(220, token))) return;
        playSfx('pickup');
        setStage3Balls((prev) =>
          prev.map((b) =>
            b.id === starterBall.id ? { ...b, location: 'in-hand', basketSlot: null } : b,
          ),
        );
        setHeldBallVariant(starterBall.colorVariant);
        if (!(await waitForMs(220, token))) return;

        setXuongPoseOverride('carry');
        setXuongTarget('basket');
        setXuongIsWalking(true);
        if (!(await waitForMs(460, token))) return;
        setXuongIsWalking(false);

        setXuongPoseOverride('pickup');
        if (!(await waitForMs(180, token))) return;
        setHeldBallVariant(null);
        playSfx('place');
        setStage3Balls((prev) => {
          const slot = findFreeConBasketSlot(prev) ?? 0;
          return prev.map((b) =>
            b.id === starterBall.id
              ? {
                  ...b,
                  location: 'basket',
                  x: 50,
                  y: 50,
                  basketSlot: slot,
                  lockedStarterInBeat2: true,
                }
              : b,
          );
        });
        if (!(await waitForMs(220, token))) return;
      }

      setXuongPoseOverride(null);
      setXuongTarget('wait');
      setXuongIsWalking(true);
      if (!(await waitForMs(340, token))) return;
      setXuongIsWalking(false);

      setIsConInteractionLocked(false);
      setStage3SubPhase('beat2-prep');
      runSpeech(VOICE_SCRIPTS.STAGE_3_2_PREP);
    });
  };

  const handleCheckStage3Beat2Prep = () => {
    if (stage3SubPhase !== 'beat2-prep' || isConInteractionLocked) return;
    const res = evaluateStage3Beat2Prep(stage3Balls);
    if (!res.isCorrect) {
      playSfx('tryagain');
      runSpeech([{ id: res.feedbackVoiceId, text: res.feedbackText }]);
      return;
    }

    playSfx('success');
    setIsConInteractionLocked(true);
    setStage3SubPhase('beat2-recap');

    const token = throwTokenRef.current;
    recordObjectiveAndPlayRecap('tc-2', async () => {
      if (throwTokenRef.current !== token) return;
      setStage3SubPhase('beat2-throw');

      const basketBalls = stage3BallsRef.current
        .filter((b) => b.location === 'basket')
        .sort((a, b) => (a.basketSlot ?? 0) - (b.basketSlot ?? 0));

      const firstBatch = basketBalls.slice(0, 2).map((b, idx) => {
        const isFar = idx === 1;
        const coord = isFar
          ? STAGE_3_FAR_LANDING_COORDS[2]
          : STAGE_3_NEAR_LANDING_COORDS[2];
        return {
          id: b.id,
          colorVariant: b.colorVariant,
          landingTarget: (isFar ? 'far' : 'near') as 'near' | 'far',
          landingCoord: coord,
          passThroughHoop: isFar,
        };
      });

      const secondBatch = basketBalls.slice(2, 4).map((b, idx) => {
        const isFar = idx === 1;
        const coord = isFar
          ? STAGE_3_FAR_LANDING_COORDS[3]
          : STAGE_3_NEAR_LANDING_COORDS[3];
        return {
          id: b.id,
          colorVariant: b.colorVariant,
          landingTarget: (isFar ? 'far' : 'near') as 'near' | 'far',
          landingCoord: coord,
          passThroughHoop: isFar,
        };
      });

      const handlers = makeThrowStateHandlers();
      const firstOk = await performConThrows(
        firstBatch,
        token,
        handlers.onPickBall,
        handlers.onFlyBall,
        handlers.onLandBall,
      );
      if (!firstOk || throwTokenRef.current !== token) return;

      // Clear pause between the first 2 practice throws and the next 2 throws
      setXuongPoseOverride(null);
      if (!(await waitForMs(850, token))) return;

      const secondOk = await performConThrows(
        secondBatch,
        token,
        handlers.onPickBall,
        handlers.onFlyBall,
        handlers.onLandBall,
      );
      if (!secondOk || throwTokenRef.current !== token) return;

      setXuongPoseOverride(null);
      setHeldBallVariant(null);
      setXuongTarget('wait');
      setXuongIsWalking(true);
      if (!(await waitForMs(400, token))) return;
      setXuongIsWalking(false);

      setIsConInteractionLocked(false);
      setStage3SubPhase('collect');
      runSpeech(VOICE_SCRIPTS.STAGE_3_COLLECT_PROMPT);
    });
  };

  const handlePanStage3Camera = (pan: 'play' | 'far') => {
    if (stage3SubPhase !== 'collect' || isConInteractionLocked) return;
    setCameraPan(pan);
    setStage3CameraHint(null);
  };

  const handleCheckStage3Collect = async () => {
    if (stage3SubPhase !== 'collect' || isConInteractionLocked) return;
    const res = evaluateStage3Collect(stage3Balls);
    if (!res.isCorrect) {
      playSfx('tryagain');
      setStage3CameraHint(res.hintSide);
      runSpeech([{ id: res.feedbackVoiceId, text: res.feedbackText }]);
      return;
    }

    playSfx('success');
    setStage3CameraHint(null);
    const token = throwTokenRef.current;
    setIsConInteractionLocked(true);
    setStage3SubPhase('closing-basket');

    if (cameraPan === 'far') {
      setCameraPan('play');
      if (!(await waitForMs(680, token))) return;
    }

    const closedOk = await animateStage3Lid(false, token);
    if (!closedOk || throwTokenRef.current !== token) return;

    setStage3SubPhase('completed');
    runSpeech(VOICE_SCRIPTS.STAGE_3_ENDING, () => {
      completeAreaAndPromptReturn('tung-con');
    });
  };

  // Bottom-right action button
  const getActionButton = () => {
    if (activeGoalRecapId !== null) return undefined;

    if (stage === 'PANORAMA') {
      if (
        zoomState === null &&
        (panoramaPhase === 'festival-intro' || panoramaPhase === 'area-tour')
      ) {
        return {
          label: 'Tiếp theo',
          onClick: handleSkipIntroToChooseArea,
          icon: 'next' as const,
        };
      }
      return undefined;
    }

    if (readyToReturnArea) {
      const prompt = getAreaReturnPrompt(completedAreas);
      return {
        label: prompt.buttonLabel,
        onClick: handleReturnToPanorama,
        disabled: zoomState !== null,
        icon: prompt.isFinal ? ('festival' as const) : ('next' as const),
      };
    }

    if (stage === 'STAGE_1_THO_CAM') {
      if (stage1Beat === '1_1') {
        if (stage1PrepLocked) return undefined;
        return {
          label: 'Chuẩn bị xong',
          onClick: handleCheckStage1Prep,
        };
      }
      if (stage1Completed) return undefined;
      return {
        label: 'Treo khăn xong',
        onClick: handleCheckStage1,
        disabled: stage1RevealedFrames < 3,
      };
    }
    if (stage === 'STAGE_2_2_XEP_GIO') {
      if (isRowSortLocked) return undefined;
      return {
        label: 'Xếp xong',
        onClick: handleCheckStage2RowSort,
      };
    }
    if (stage === 'STAGE_2_3_GOM_COM') {
      if (beat23Phase !== 'merge-tubes') return undefined;
      return {
        label: 'Gom xong',
        onClick: handleCheckStage2Merge,
      };
    }
    if (stage === 'STAGE_2_4_CHIA_COM') {
      if (beat24Completed || isSplitLocked) return undefined;
      return {
        label: 'Chia xong',
        onClick: handleCheckStage2Split,
      };
    }
    if (stage === 'STAGE_3_1_CHUAN_BI') {
      if (stage3SubPhase === 'beat1-prep') {
        return {
          label: 'Chuẩn bị xong',
          onClick: handleCheckStage3Beat1Prep,
          disabled: isConInteractionLocked,
        };
      }
      if (stage3SubPhase === 'beat2-prep') {
        return {
          label: 'Chuẩn bị xong',
          onClick: handleCheckStage3Beat2Prep,
          disabled: isConInteractionLocked,
        };
      }
      if (stage3SubPhase === 'collect') {
        return {
          label: 'Nhặt xong',
          onClick: handleCheckStage3Collect,
          disabled: isConInteractionLocked,
        };
      }
    }
    return undefined;
  };

  // Panorama highlight & zoom styles
  const canSelectOnPanorama =
    stage === 'PANORAMA' &&
    zoomState === null &&
    (panoramaPhase === 'choose-area' || panoramaPhase === 'return-choose');

  const panoramaHighlightedAreas: Record<AreaId, boolean> =
    panoramaPhase === 'area-tour'
      ? {
          'khan-pieu': activeHighlightCue === 'area-khan-pieu',
          'am-thuc': activeHighlightCue === 'area-am-thuc',
          'tung-con': activeHighlightCue === 'area-tung-con',
        }
      : canSelectOnPanorama
        ? {
            'khan-pieu': !completedAreas['khan-pieu'],
            'am-thuc': !completedAreas['am-thuc'],
            'tung-con': !completedAreas['tung-con'],
          }
        : {
            'khan-pieu': false,
            'am-thuc': false,
            'tung-con': false,
          };

  const getPanoramaZoomStyle = (): React.CSSProperties => {
    if (!zoomState) {
      return { transform: 'scale(1)', transformOrigin: '50% 50%', opacity: 1 };
    }
    const origin = AREA_ZOOM_ORIGINS[zoomState.area];
    if (zoomState.direction === 'in') {
      return {
        transform: zoomState.active ? 'scale(2.45)' : 'scale(1)',
        transformOrigin: origin,
        opacity: zoomState.active ? 0.15 : 1,
        transition: 'transform 520ms cubic-bezier(0.22, 1, 0.36, 1), opacity 340ms ease 180ms',
      };
    }
    return {
      transform: zoomState.active ? 'scale(1)' : 'scale(2.45)',
      transformOrigin: origin,
      opacity: zoomState.active ? 1 : 0.2,
      transition: 'transform 520ms cubic-bezier(0.22, 1, 0.36, 1), opacity 300ms ease',
    };
  };

  const isMouthSpeaking = isAudioPlaying && !isMuted;
  const effectiveHighlightCue = timedHighlightCue ?? activeHighlightCue;
  const completedObjCount = Object.values(completedObjectives).filter(Boolean).length;

  return (
    <div
      className="w-full h-full"
      data-objectives-completed={completedObjCount}
      data-stage1-target={stage1TargetCount}
    >
      <GameShell
        completedCount={countCompletedAreas(completedAreas)}
        isSpeaking={isSpeaking}
        isMuted={isMuted}
        onReplayVoice={handleReplayVoice}
        onToggleMute={() => setIsMuted((m) => !m)}
        onRestart={handleRestart}
        actionButton={getActionButton()}
      >
        {stage === 'PANORAMA' && (
          <div className="w-full h-full" style={getPanoramaZoomStyle()}>
            <IntroStage
              completedAreas={completedAreas}
              canSelectAreas={canSelectOnPanorama}
              highlightHoaBan={panoramaPhase === 'festival-intro' && effectiveHighlightCue === 'hoa-ban'}
              highlightedAreas={panoramaHighlightedAreas}
              isEnding={panoramaPhase === 'ending'}
              isSpeaking={isMouthSpeaking}
              onSelectArea={handleSelectArea}
              onReplayVoice={handleReplayVoice}
            />
          </div>
        )}

        {stage === 'STAGE_1_THO_CAM' && (
          <div className="w-full h-full animate-gentle-pop">
            <ThoCamStage
              beat={stage1Beat}
              rackConfigs={stage1RackConfigs}
              selectedRackId={selectedRackId}
              scarves={scarves}
              isPrepLocked={stage1PrepLocked}
              revealedFrameCount={stage1RevealedFrames}
              highlightSlots={effectiveHighlightCue === 'slots'}
              highlightBasket={effectiveHighlightCue === 'scarf-basket'}
              isCompleted={stage1Completed}
              isSpeaking={isMouthSpeaking}
              onMoveScarfToPrep={handleMoveScarfToPrep}
              onReturnScarfToPool={handleReturnScarfToPool}
              onSelectRack={handleSelectRack}
              onHangScarf={handleHangScarf}
              onReturnScarf={handleReturnScarf}
              onReplayVoice={handleReplayVoice}
            />
          </div>
        )}

        {(stage === 'STAGE_2_1_CHON_GIO' ||
          stage === 'STAGE_2_2_XEP_GIO' ||
          stage === 'STAGE_2_3_GOM_COM' ||
          stage === 'STAGE_2_4_CHIA_COM') && (
          <div className="w-full h-full animate-gentle-pop">
            <AmThucStage
              beat={
                stage === 'STAGE_2_1_CHON_GIO'
                  ? '2_1'
                  : stage === 'STAGE_2_2_XEP_GIO'
                    ? '2_2'
                    : stage === 'STAGE_2_3_GOM_COM'
                      ? '2_3'
                      : '2_4'
              }
              baskets={comLamBaskets}
              tubes={comLamTubes}
              revealedWrongBasketId={revealedWrongBasketId}
              isBeat1Locked={isBeat1Locked}
              basketZeroSuccess={basketZeroSuccess}
              isRowSortLocked={isRowSortLocked}
              beat23Phase={beat23Phase}
              sumChoices={sumChoices}
              isSumLocked={isSumLocked}
              isSplitLocked={isSplitLocked}
              isBagClosed={isBagClosed}
              beat24Completed={beat24Completed}
              highlightSourceBaskets={effectiveHighlightCue === 'source-baskets'}
              isSpeaking={isMouthSpeaking}
              onSelectBasketZero={handleSelectBasketZero}
              onSwapRowBasket={handleSwapRowBasket}
              onSelectSumChoice={handleSelectSumChoice}
              onMoveTubeInMerge={handleMoveTubeInMerge}
              onMoveTubeInSplit={handleMoveTubeInSplit}
              onReplayVoice={handleReplayVoice}
            />
          </div>
        )}

        {stage === 'STAGE_3_1_CHUAN_BI' && (
          <div className="w-full h-full animate-gentle-pop">
            <TungConStage
              subPhase={stage3SubPhase}
              cameraPan={cameraPan}
              balls={stage3Balls}
              basketOpen={basketOpen}
              lidProgress={lidProgress}
              flyingBall={flyingBall}
              xuongTarget={xuongTarget}
              xuongPoseOverride={xuongPoseOverride}
              xuongIsWalking={xuongIsWalking}
              heldBallVariant={heldBallVariant}
              isInteractionLocked={isConInteractionLocked}
              highlightRing={effectiveHighlightCue === 'ring'}
              highlightBasket={effectiveHighlightCue === 'con-basket'}
              highlightCameraTarget={stage3CameraHint}
              isSpeaking={isMouthSpeaking}
              onMoveBall={handleMoveStage3Ball}
              onPanCamera={handlePanStage3Camera}
              onReplayVoice={handleReplayVoice}
            />
          </div>
        )}
      </GameShell>
    </div>
  );
}
