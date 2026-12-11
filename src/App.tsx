import { useCallback, useEffect, useRef, useState } from 'react';
import { GameShell } from './components/GameShell';
import { IntroStage } from './components/stages/IntroStage';
import { ThoCamStage } from './components/stages/ThoCamStage';
import { BanhGiayStage } from './components/stages/BanhGiayStage';
import { TungConStage, type FlyingBallState } from './components/stages/TungConStage';
import {
  areAllAreasCompleted,
  canSelectArea,
  countCompletedAreas,
  createInitialCompletedAreas,
  createInitialConBalls,
  createInitialDistanceCards,
  createInitialLeaves,
  createInitialPlatesCakes,
  createInitialScarves,
  createInitialTrays,
  createMetCakesFromLeaves,
  evaluateStage1,
  evaluateStage2Distribution,
  evaluateStage2Leaves,
  evaluateStage2Tray,
  evaluateStage3ConBalls,
  evaluateStage3Order,
  getAreaReturnPrompt,
  markAreaCompleted,
  moveScarfToHook,
  placeDistanceCard,
  returnScarfToTable,
  switchRackClearScarves,
} from './game/rules';
import type {
  AreaId,
  BambooTray,
  CakeItem,
  CompletedAreas,
  ConBallItem,
  DistanceCardItem,
  GameStageId,
  LeafItem,
  PanoramaPhase,
  RackId,
  ScarfItem,
  TrayId,
} from './game/types';
import { VOICE_SCRIPTS, type VoiceClip } from './game/voiceData';
import {
  playSfx,
  setAmbientMusicActive,
  setVoiceMuted,
  speakClips,
  type SpeakSequenceHandle,
} from './utils/voice';

const AREA_ZOOM_ORIGINS: Record<AreaId, string> = {
  'khan-pieu': '16% 56%',
  'banh-giay': '43% 56%',
  'tung-con': '70% 50%',
};

const AREA_ENTRY_STAGES: Record<AreaId, GameStageId> = {
  'khan-pieu': 'STAGE_1_THO_CAM',
  'banh-giay': 'STAGE_2_1_MET_TRONG',
  'tung-con': 'STAGE_3_1_SAP_XEP',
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
  const [zoomState, setZoomState] = useState<ZoomState | null>(null);
  const [readyToReturnArea, setReadyToReturnArea] = useState<AreaId | null>(null);

  const [isMuted, setIsMuted] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isAudioPlaying, setIsAudioPlaying] = useState(false);
  const [activeHighlightCue, setActiveHighlightCue] = useState<VoiceClip['highlightCue'] | null>(
    null,
  );

  // Stage 1 state (Gian hàng khăn piêu)
  const [selectedRackId, setSelectedRackId] = useState<RackId | null>(null);
  const [scarves, setScarves] = useState<ScarfItem[]>(() => createInitialScarves());
  const [stage1RevealedFrames, setStage1RevealedFrames] = useState<number>(0);
  const [stage1Phase, setStage1Phase] = useState<'intro' | 'choose' | 'hang'>('intro');
  const [stage1GuidedHang, setStage1GuidedHang] = useState<boolean>(false);
  const [stage1Completed, setStage1Completed] = useState(false);

  // Stage 2 state (Gian hàng bánh giầy)
  const [trays, setTrays] = useState<BambooTray[]>(() => createInitialTrays());
  const [trayFoundSuccess, setTrayFoundSuccess] = useState(false);
  const [leaves, setLeaves] = useState<LeafItem[]>(() => createInitialLeaves());
  const [stage2LeavesWrongCount, setStage2LeavesWrongCount] = useState<number>(0);
  const [highlightPlate, setHighlightPlate] = useState<'left' | 'right' | null>(null);
  const [plateCakes, setPlateCakes] = useState<CakeItem[]>(() => createInitialPlatesCakes());
  const [isAnimatingCakesToMet, setIsAnimatingCakesToMet] = useState(false);
  const [animatedCakeIds, setAnimatedCakeIds] = useState<string[]>([]);
  const [distributionCakes, setDistributionCakes] = useState<CakeItem[]>([]);
  const [isBoxClosed, setIsBoxClosed] = useState(false);

  // Stage 3 state (Sân tung còn)
  const [distanceCards, setDistanceCards] = useState<DistanceCardItem[]>(() =>
    createInitialDistanceCards(),
  );
  const [stage3BoardsVisible, setStage3BoardsVisible] = useState<boolean>(false);
  const [sortSuccess, setSortSuccess] = useState(false);
  const [conBalls, setConBalls] = useState<ConBallItem[]>(() => createInitialConBalls());
  const [isConInteractionLocked, setIsConInteractionLocked] = useState(false);
  const [stage3Completed, setStage3Completed] = useState(false);
  const [conPromptPhase, setConPromptPhase] = useState<'auto_throwing' | 'ready' | 'finishing'>(
    'auto_throwing',
  );
  const [flyingBall, setFlyingBall] = useState<FlyingBallState | null>(null);
  const [xuongLocation, setXuongLocation] = useState<'wait' | 'zone' | 0 | 1 | 2>('wait');
  const [xuongPoseOverride, setXuongPoseOverride] = useState<'pickup' | 'carry' | 'throw' | null>(
    null,
  );
  const [xuongIsWalking, setXuongIsWalking] = useState(false);
  const [heldBallVariant, setHeldBallVariant] = useState<number | null>(null);

  const speechHandleRef = useRef<SpeakSequenceHandle | null>(null);
  const timersRef = useRef<number[]>([]);
  const rafRef = useRef<number | null>(null);
  const zoomRafRef = useRef<number | null>(null);
  const hasMovedConBallInBeat32Ref = useRef<boolean>(false);
  const conHintTimerRef = useRef<number | null>(null);
  const throwTokenRef = useRef<number>(0);
  const stage3MarkOrderRef = useRef<(0 | 1 | 2)[]>([0, 1, 2]);

  const clearTimersAndSpeech = useCallback(() => {
    throwTokenRef.current += 1;
    speechHandleRef.current?.cancel();
    speechHandleRef.current = null;
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
    if (conHintTimerRef.current !== null) {
      window.clearTimeout(conHintTimerRef.current);
      conHintTimerRef.current = null;
    }
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    setActiveHighlightCue(null);
    setHighlightPlate(null);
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
      onClipStart?: (clip: VoiceClip) => void,
    ) => {
      speechHandleRef.current?.cancel();
      setIsSpeaking(true);
      setIsAudioPlaying(false);
      speechHandleRef.current = speakClips(clips, {
        muted: isMuted,
        onClipStart: (clip) => {
          setActiveHighlightCue(clip.highlightCue ?? null);
          onClipStart?.(clip);
        },
        onPlayingChange: (playing) => {
          setIsAudioPlaying(playing);
        },
        onComplete: () => {
          setIsSpeaking(false);
          setIsAudioPlaying(false);
          setActiveHighlightCue(null);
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

  const animateThrow = useCallback(
    (
      ball: ConBallItem,
      markIndex: number,
      passThroughHoop: boolean,
      token: number,
    ): Promise<boolean> => {
      return new Promise((resolve) => {
        if (throwTokenRef.current !== token) {
          resolve(false);
          return;
        }
        const MARK_HAND_ORIGINS = [
          { x: 28.8, y: 49.5 },
          { x: 43.3, y: 49.5 },
          { x: 59.3, y: 49.5 },
        ];
        const origin = MARK_HAND_ORIGINS[markIndex] ?? MARK_HAND_ORIGINS[0];
        playSfx('throw');
        let playedScoreChime = false;
        const start = performance.now();
        const duration = 760;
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

  const performMarkThrows = useCallback(
    async (
      ballsToThrow: ConBallItem[],
      markIndex: 0 | 1 | 2,
      passFlags: boolean[],
      token: number,
      startsAtWait: boolean,
    ): Promise<boolean> => {
      for (let i = 0; i < ballsToThrow.length; i++) {
        const ball = ballsToThrow[i];
        const toZoneMs = i === 0 && startsAtWait ? 220 : 480;

        // Step 1: Walk from waiting spot or previous mark to vùng nhận
        setXuongPoseOverride(null);
        setHeldBallVariant(null);
        setXuongLocation('zone');
        setXuongIsWalking(true);
        if (!(await waitForMs(toZoneMs, token))) return false;
        setXuongIsWalking(false);

        // Step 2: Bend down and pick 1 Quả Còn from vùng nhận into hand
        setXuongPoseOverride('pickup');
        if (!(await waitForMs(260, token))) return false;
        setConBalls((prev) =>
          prev.map((b) => (b.id === ball.id ? { ...b, location: 'thrown' } : b)),
        );
        setHeldBallVariant(ball.colorVariant);
        if (!(await waitForMs(300, token))) return false;

        // Step 3: Walk to target standing mark while visibly carrying the Quả Còn
        setXuongPoseOverride('carry');
        setXuongLocation(markIndex);
        setXuongIsWalking(true);
        const toMarkMs = markIndex === 0 ? 600 : markIndex === 1 ? 520 : 440;
        if (!(await waitForMs(toMarkMs, token))) return false;
        setXuongIsWalking(false);

        // Step 4: Stop facing pole, wind up & throw through/toward hoop
        if (!(await waitForMs(140, token))) return false;
        setXuongPoseOverride('throw');
        if (!(await waitForMs(210, token))) return false;

        setHeldBallVariant(null);
        const ok = await animateThrow(ball, markIndex, Boolean(passFlags[i]), token);
        if (!ok) return false;

        setXuongPoseOverride(null);
        if (!(await waitForMs(160, token))) return false;
      }
      return true;
    },
    [animateThrow, waitForMs],
  );

  // Sync mute state & soft ambient festival music immediately
  useEffect(() => {
    setVoiceMuted(isMuted);
    setAmbientMusicActive(!isMuted);
  }, [isMuted]);

  useEffect(() => {
    const unlock = () => {
      if (!isMuted) {
        setAmbientMusicActive(true);
      }
    };
    window.addEventListener('pointerdown', unlock, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', unlock);
      setAmbientMusicActive(false);
    };
  }, [isMuted]);

  // Sync document.body.dataset.state for shell inspection
  useEffect(() => {
    if (stage === 'PANORAMA' && panoramaPhase === 'festival-intro') {
      document.body.dataset.state = 'title';
    } else if (stage === 'PANORAMA' && panoramaPhase === 'ending') {
      document.body.dataset.state = 'gameover';
    } else {
      document.body.dataset.state = 'playing';
    }
  }, [stage, panoramaPhase]);

  // Trigger panorama intro / tour / return / ending sequences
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
      }, 540);
    } else if (panoramaPhase === 'ending') {
      scheduleTimeout(() => {
        setZoomState(null);
        playSfx('applause');
        runSpeech(VOICE_SCRIPTS.ENDING);
      }, 540);
    }

    return () => {
      clearTimersAndSpeech();
    };
  }, [stage, panoramaRunId]); // eslint-disable-line react-hooks/exhaustive-deps

  // Trigger close-up stage entry voice & scripted sequences
  useEffect(() => {
    if (stage === 'PANORAMA') return;
    clearTimersAndSpeech();

    if (stage === 'STAGE_1_THO_CAM') {
      setStage1GuidedHang(false);
      setStage1RevealedFrames(0);
      setStage1Phase('intro');
      runSpeech(VOICE_SCRIPTS.STAGE_1_INTRO, () => {
        setStage1RevealedFrames(3);
        setStage1Phase('choose');
        runSpeech(VOICE_SCRIPTS.STAGE_1_CHOOSE_FRAME);
      });
    } else if (stage === 'STAGE_2_1_MET_TRONG') {
      runSpeech(VOICE_SCRIPTS.STAGE_2_1_INTRO);
    } else if (stage === 'STAGE_2_2_LA_CHUOI') {
      setStage2LeavesWrongCount(0);
      setHighlightPlate(null);
      runSpeech(VOICE_SCRIPTS.STAGE_2_2_INTRO);
    } else if (stage === 'STAGE_2_3_CHIA_BANH') {
      runSpeech(VOICE_SCRIPTS.STAGE_2_3_INTRO);
    } else if (stage === 'STAGE_3_1_SAP_XEP') {
      setStage3BoardsVisible(false);
      runSpeech(VOICE_SCRIPTS.STAGE_3_1_INTRO, undefined, (clip) => {
        if (clip.id === 's31-2' || clip.id === 's31-3') {
          setStage3BoardsVisible(true);
        }
      });
    } else if (stage === 'STAGE_3_2_TUNG_CON') {
      const initBalls = createInitialConBalls();
      setConBalls(initBalls);
      setIsConInteractionLocked(true);
      setStage3Completed(false);
      setConPromptPhase('auto_throwing');
      setXuongLocation('wait');
      setXuongPoseOverride(null);
      setXuongIsWalking(false);
      setHeldBallVariant(null);
      hasMovedConBallInBeat32Ref.current = false;

      const token = throwTokenRef.current;
      const [firstMark = 0] = stage3MarkOrderRef.current;
      runSpeech(VOICE_SCRIPTS.STAGE_3_2_START, async () => {
        if (throwTokenRef.current !== token) return;
        const autoBalls = initBalls.filter((b) => b.location === 'xuong');
        // Xương picks each ball from vùng nhận, walks to nearest mark (2 steps), and throws twice (2nd passes through hoop)
        const ok = await performMarkThrows(autoBalls, firstMark, [false, true], token, true);
        if (!ok || throwTokenRef.current !== token) return;

        // Walk back to waiting spot beside vùng nhận
        setXuongPoseOverride(null);
        setXuongLocation('wait');
        setXuongIsWalking(true);
        if (!(await waitForMs(500, token))) return;
        setXuongIsWalking(false);

        setConPromptPhase('ready');
        setIsConInteractionLocked(false);
        runSpeech(VOICE_SCRIPTS.STAGE_3_2_ASK, () => {
          if (!hasMovedConBallInBeat32Ref.current) {
            conHintTimerRef.current = scheduleTimeout(() => {
              if (!hasMovedConBallInBeat32Ref.current) {
                runSpeech(VOICE_SCRIPTS.STAGE_3_2_PLACE_HINT);
              }
            }, 5000);
          }
        });
      });
    }

    return () => {
      clearTimersAndSpeech();
    };
  }, [stage]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleSelectArea = (area: AreaId) => {
    if (zoomState !== null) return;
    if (stage !== 'PANORAMA') return;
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
    if (zoomState !== null || !readyToReturnArea) return;
    const fromArea = readyToReturnArea;
    const allDone = areAllAreasCompleted(completedAreas);

    clearTimersAndSpeech();
    setReadyToReturnArea(null);
    setZoomState({ direction: 'out', area: fromArea, active: false });
    setPanoramaPhase(allDone ? 'ending' : 'return-choose');
    setStage('PANORAMA');
    setPanoramaRunId((id) => id + 1);

    zoomRafRef.current = requestAnimationFrame(() => {
      zoomRafRef.current = requestAnimationFrame(() => {
        setZoomState({ direction: 'out', area: fromArea, active: true });
      });
    });
  };

  const handleReplayVoice = () => {
    // Replaying voice NEVER resets stage state or placed items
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

    if (readyToReturnArea) {
      const prompt = getAreaReturnPrompt(completedAreas);
      runSpeech([{ id: prompt.voiceId, text: prompt.text }]);
      return;
    }

    if (stage === 'STAGE_1_THO_CAM') {
      if (stage1Completed) runSpeech(VOICE_SCRIPTS.STAGE_1_SUCCESS);
      else if (stage1Phase === 'intro') {
        runSpeech(VOICE_SCRIPTS.STAGE_1_INTRO, () => {
          setStage1RevealedFrames(3);
          setStage1Phase('choose');
          runSpeech(VOICE_SCRIPTS.STAGE_1_CHOOSE_FRAME);
        });
      } else if (stage1Phase === 'choose') runSpeech(VOICE_SCRIPTS.STAGE_1_CHOOSE_FRAME);
      else runSpeech(VOICE_SCRIPTS.STAGE_1_GUIDE_HANG);
    } else if (stage === 'STAGE_2_1_MET_TRONG') runSpeech(VOICE_SCRIPTS.STAGE_2_1_INTRO);
    else if (stage === 'STAGE_2_2_LA_CHUOI') runSpeech(VOICE_SCRIPTS.STAGE_2_2_INTRO);
    else if (stage === 'STAGE_2_3_CHIA_BANH') {
      runSpeech(isBoxClosed ? VOICE_SCRIPTS.STAGE_2_3_SUCCESS : VOICE_SCRIPTS.STAGE_2_3_INTRO);
    } else if (stage === 'STAGE_3_1_SAP_XEP') {
      runSpeech(VOICE_SCRIPTS.STAGE_3_1_INTRO, undefined, (clip) => {
        if (clip.id === 's31-2' || clip.id === 's31-3') {
          setStage3BoardsVisible(true);
        }
      });
    }
    else if (stage === 'STAGE_3_2_TUNG_CON') {
      if (stage3Completed) runSpeech(VOICE_SCRIPTS.STAGE_3_SUCCESS);
      else {
        runSpeech(
          conPromptPhase === 'auto_throwing'
            ? VOICE_SCRIPTS.STAGE_3_2_START
            : VOICE_SCRIPTS.STAGE_3_2_ASK,
        );
      }
    }
  };

  const handleRestart = () => {
    clearTimersAndSpeech();
    if (zoomRafRef.current !== null) {
      cancelAnimationFrame(zoomRafRef.current);
      zoomRafRef.current = null;
    }
    setCompletedAreas(createInitialCompletedAreas());
    setZoomState(null);
    setReadyToReturnArea(null);
    setSelectedRackId(null);
    setScarves(createInitialScarves());
    setStage1RevealedFrames(0);
    setStage1Phase('intro');
    setStage1GuidedHang(false);
    setStage1Completed(false);
    setTrays(createInitialTrays());
    setTrayFoundSuccess(false);
    setLeaves(createInitialLeaves());
    setStage2LeavesWrongCount(0);
    setHighlightPlate(null);
    setPlateCakes(createInitialPlatesCakes());
    setIsAnimatingCakesToMet(false);
    setAnimatedCakeIds([]);
    setDistributionCakes([]);
    setIsBoxClosed(false);
    setDistanceCards(createInitialDistanceCards());
    setStage3BoardsVisible(false);
    setSortSuccess(false);
    stage3MarkOrderRef.current = [0, 1, 2];
    setConBalls(createInitialConBalls());
    setIsConInteractionLocked(false);
    setStage3Completed(false);
    setFlyingBall(null);
    setXuongLocation('wait');
    setXuongPoseOverride(null);
    setXuongIsWalking(false);
    setHeldBallVariant(null);
    hasMovedConBallInBeat32Ref.current = false;
    setPanoramaPhase('festival-intro');
    setStage('PANORAMA');
    setPanoramaRunId((id) => id + 1);
  };

  // Helper called when any of the 3 areas finishes its final activity
  const completeAreaAndPromptReturn = (area: AreaId, confirmClips: VoiceClip[]) => {
    const nextCompleted = markAreaCompleted(completedAreas, area);
    setCompletedAreas(nextCompleted);
    const prompt = getAreaReturnPrompt(nextCompleted);

    runSpeech(confirmClips, () => {
      setReadyToReturnArea(area);
      runSpeech([{ id: prompt.voiceId, text: prompt.text }]);
    });
  };

  // --- Stage 1 Handlers ---
  const handleSelectRack = (rackId: RackId) => {
    if (stage1Completed) return;
    setStage1Phase('hang');
    if (!stage1GuidedHang) {
      setStage1GuidedHang(true);
      runSpeech(VOICE_SCRIPTS.STAGE_1_GUIDE_HANG);
    }
    if (selectedRackId !== rackId) {
      setSelectedRackId(rackId);
      setScarves((prev) => switchRackClearScarves(prev));
    }
  };

  const handleHangScarf = (scarfId: string, rackId: RackId, hookIndex: number) => {
    if (stage1Completed) return;
    setScarves((prev) => moveScarfToHook(prev, scarfId, rackId, hookIndex));
  };

  const handleReturnScarf = (scarfId: string) => {
    if (stage1Completed) return;
    setScarves((prev) => returnScarfToTable(prev, scarfId));
  };

  const handleCheckStage1 = () => {
    if (stage1Completed) return;
    const result = evaluateStage1(selectedRackId, scarves);
    if (!result.isCorrect) {
      playSfx('tryagain');
      runSpeech([{ id: result.feedbackVoiceId, text: result.feedbackText }]);
      return;
    }

    playSfx('success');
    setStage1Completed(true);
    completeAreaAndPromptReturn('khan-pieu', VOICE_SCRIPTS.STAGE_1_SUCCESS);
  };

  // --- Stage 2 Handlers ---
  const handleSelectTray = (trayId: TrayId) => {
    if (trayFoundSuccess) return;
    const result = evaluateStage2Tray(trayId);
    setTrays((prev) =>
      prev.map((t) =>
        t.id === trayId ? { ...t, isOpen: true } : { ...t, isOpen: false },
      ),
    );
    if (!result.isCorrect) {
      playSfx('tryagain');
      runSpeech([{ id: result.feedbackVoiceId, text: result.feedbackText }], () => {
        setTrays((prev) =>
          prev.map((t) => (t.id === trayId ? { ...t, isOpen: false } : t)),
        );
      });
      return;
    }

    playSfx('success');
    setTrayFoundSuccess(true);
    runSpeech(VOICE_SCRIPTS.STAGE_2_1_SUCCESS, () => {
      setStage('STAGE_2_2_LA_CHUOI');
    });
  };

  const handleMoveLeaf = (leafId: string, to: 'source' | 'met', x: number, y: number) => {
    setHighlightPlate(null);
    setLeaves((prev) => prev.map((l) => (l.id === leafId ? { ...l, location: to, x, y } : l)));
  };

  const handleCheckStage2Leaves = () => {
    const result = evaluateStage2Leaves(leaves);
    if (!result.isCorrect) {
      const nextWrongCount = stage2LeavesWrongCount + 1;
      setStage2LeavesWrongCount(nextWrongCount);
      playSfx('tryagain');
      runSpeech([{ id: result.feedbackVoiceId, text: result.feedbackText }]);
      if (nextWrongCount >= 2) {
        setHighlightPlate('left');
        scheduleTimeout(() => {
          setHighlightPlate('right');
        }, 1200);
        scheduleTimeout(() => {
          setHighlightPlate(null);
        }, 2400);
      }
      return;
    }

    setHighlightPlate(null);
    playSfx('success');
    setIsAnimatingCakesToMet(true);

    const cakes = [...plateCakes];
    cakes.forEach((cake, idx) => {
      scheduleTimeout(() => {
        playSfx('place');
        setAnimatedCakeIds((prev) => [...prev, cake.id]);
      }, (idx + 1) * 165);
    });

    const totalAnimMs = cakes.length * 165 + 300;
    scheduleTimeout(() => {
      runSpeech(VOICE_SCRIPTS.STAGE_2_2_SUCCESS, () => {
        setDistributionCakes(createMetCakesFromLeaves(leaves));
        setStage('STAGE_2_3_CHIA_BANH');
      });
    }, totalAnimMs);
  };

  const handleMoveCake = (
    cakeId: string,
    to: 'met' | 'plate-serve' | 'box',
    x: number,
    y: number,
  ) => {
    setDistributionCakes((prev) =>
      prev.map((c) => (c.id === cakeId ? { ...c, location: to, x, y } : c)),
    );
  };

  const handleCheckStage2Distribution = () => {
    if (isBoxClosed) return;
    const result = evaluateStage2Distribution(distributionCakes);
    if (!result.isCorrect) {
      playSfx('tryagain');
      runSpeech([{ id: result.feedbackVoiceId, text: result.feedbackText }]);
      return;
    }

    playSfx('success');
    setIsBoxClosed(true);
    completeAreaAndPromptReturn('banh-giay', VOICE_SCRIPTS.STAGE_2_3_SUCCESS);
  };

  // --- Stage 3 Handlers ---
  const handlePlaceDistanceCard = (cardId: string, boardIndex: number | null) => {
    setDistanceCards((prev) => placeDistanceCard(prev, cardId, boardIndex));
  };

  const handleCheckStage3Sort = () => {
    const result = evaluateStage3Order(distanceCards);
    if (!result.isCorrect) {
      playSfx('tryagain');
      runSpeech([{ id: result.feedbackVoiceId, text: result.feedbackText }]);
      return;
    }

    const sortedMarks = [...distanceCards]
      .sort((a, b) => a.value - b.value)
      .map((c) => (c.boardIndex === 1 ? 1 : c.boardIndex === 2 ? 2 : 0)) as (0 | 1 | 2)[];
    stage3MarkOrderRef.current = sortedMarks.length === 3 ? sortedMarks : [0, 1, 2];

    playSfx('success');
    setSortSuccess(true);
    scheduleTimeout(() => {
      setIsConInteractionLocked(true);
      setStage('STAGE_3_2_TUNG_CON');
    }, 1250);
  };

  const handleMoveConBall = (ballId: string, to: 'reserve' | 'xuong', x: number, y: number) => {
    if (isConInteractionLocked) return;
    hasMovedConBallInBeat32Ref.current = true;
    if (conHintTimerRef.current !== null) {
      window.clearTimeout(conHintTimerRef.current);
      conHintTimerRef.current = null;
    }
    setConBalls((prev) =>
      prev.map((b) => (b.id === ballId ? { ...b, location: to, x, y } : b)),
    );
  };

  const handleCheckStage3Con = async () => {
    if (isConInteractionLocked || stage3Completed) return;
    hasMovedConBallInBeat32Ref.current = true;
    if (conHintTimerRef.current !== null) {
      window.clearTimeout(conHintTimerRef.current);
      conHintTimerRef.current = null;
    }
    const result = evaluateStage3ConBalls(conBalls);
    if (!result.isCorrect) {
      playSfx('tryagain');
      runSpeech([{ id: result.feedbackVoiceId, text: result.feedbackText }]);
      return;
    }

    playSfx('success');
    setIsConInteractionLocked(true);
    setConPromptPhase('finishing');

    const token = throwTokenRef.current;
    const remainingBalls = conBalls.filter((b) => b.location === 'xuong');
    const mark1Balls = remainingBalls.slice(0, 2);
    const mark2Balls = remainingBalls.slice(2, 4);
    const [, secondMark = 1, thirdMark = 2] = stage3MarkOrderRef.current;

    if (mark1Balls.length > 0) {
      const ok1 = await performMarkThrows(mark1Balls, secondMark, [false, true], token, true);
      if (!ok1 || throwTokenRef.current !== token) return;
    }
    if (mark2Balls.length > 0) {
      const ok2 = await performMarkThrows(mark2Balls, thirdMark, [true, true], token, false);
      if (!ok2 || throwTokenRef.current !== token) return;
    }

    // Walk smoothly back to waiting spot near vùng nhận after completing all 6 throws
    setXuongPoseOverride(null);
    setHeldBallVariant(null);
    setXuongLocation('wait');
    setXuongIsWalking(true);
    if (!(await waitForMs(420, token))) return;
    setXuongIsWalking(false);

    setStage3Completed(true);
    completeAreaAndPromptReturn('tung-con', VOICE_SCRIPTS.STAGE_3_SUCCESS);
  };

  // Bottom-right action button configuration
  const getActionButton = () => {
    if (stage === 'PANORAMA') return undefined;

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
      if (stage1Completed) return undefined;
      return {
        label: 'Treo khăn xong',
        onClick: handleCheckStage1,
        disabled: stage1RevealedFrames < 3,
      };
    }
    if (stage === 'STAGE_2_2_LA_CHUOI') {
      return {
        label: 'Bày bánh',
        onClick: handleCheckStage2Leaves,
        disabled: isAnimatingCakesToMet,
      };
    }
    if (stage === 'STAGE_2_3_CHIA_BANH') {
      if (isBoxClosed) return undefined;
      return {
        label: 'Bày bánh xong',
        onClick: handleCheckStage2Distribution,
      };
    }
    if (stage === 'STAGE_3_1_SAP_XEP') {
      return {
        label: 'Bắt đầu chơi',
        onClick: handleCheckStage3Sort,
        disabled: sortSuccess,
      };
    }
    if (stage === 'STAGE_3_2_TUNG_CON') {
      if (stage3Completed) return undefined;
      return {
        label: 'Chơi tiếp',
        onClick: handleCheckStage3Con,
        disabled: isConInteractionLocked,
      };
    }
    return undefined;
  };

  // Highlight state for the unified panorama
  const canSelectOnPanorama =
    stage === 'PANORAMA' &&
    zoomState === null &&
    (panoramaPhase === 'choose-area' || panoramaPhase === 'return-choose');

  const panoramaHighlightedAreas: Record<AreaId, boolean> =
    panoramaPhase === 'area-tour'
      ? {
          'khan-pieu': activeHighlightCue === 'area-khan-pieu',
          'banh-giay': activeHighlightCue === 'area-banh-giay',
          'tung-con': activeHighlightCue === 'area-tung-con',
        }
      : canSelectOnPanorama
        ? {
            'khan-pieu': !completedAreas['khan-pieu'],
            'banh-giay': !completedAreas['banh-giay'],
            'tung-con': !completedAreas['tung-con'],
          }
        : {
            'khan-pieu': false,
            'banh-giay': false,
            'tung-con': false,
          };

  // Smooth CSS zoom transform on the Panorama layer without distortion
  const getPanoramaZoomStyle = (): React.CSSProperties => {
    if (!zoomState) {
      return {
        transform: 'scale(1)',
        transformOrigin: '50% 50%',
        opacity: 1,
      };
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
    // Zoom out from area back to panorama
    return {
      transform: zoomState.active ? 'scale(1)' : 'scale(2.45)',
      transformOrigin: origin,
      opacity: zoomState.active ? 1 : 0.2,
      transition: 'transform 520ms cubic-bezier(0.22, 1, 0.36, 1), opacity 300ms ease',
    };
  };

  const isMouthSpeaking = isAudioPlaying && !isMuted;

  return (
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
            highlightHoaBan={panoramaPhase === 'festival-intro' && activeHighlightCue === 'hoa-ban'}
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
            selectedRackId={selectedRackId}
            scarves={scarves}
            revealedFrameCount={stage1RevealedFrames}
            highlightSlots={activeHighlightCue === 'slots'}
            isCompleted={stage1Completed}
            isSpeaking={isMouthSpeaking}
            onSelectRack={handleSelectRack}
            onHangScarf={handleHangScarf}
            onReturnScarf={handleReturnScarf}
            onReplayVoice={handleReplayVoice}
          />
        </div>
      )}

      {(stage === 'STAGE_2_1_MET_TRONG' ||
        stage === 'STAGE_2_2_LA_CHUOI' ||
        stage === 'STAGE_2_3_CHIA_BANH') && (
        <div className="w-full h-full animate-gentle-pop">
          <BanhGiayStage
            beat={
              stage === 'STAGE_2_1_MET_TRONG'
                ? '2_1'
                : stage === 'STAGE_2_2_LA_CHUOI'
                  ? '2_2'
                  : '2_3'
            }
            trays={trays}
            trayFoundSuccess={trayFoundSuccess}
            leaves={leaves}
            plateCakes={plateCakes}
            isAnimatingCakesToMet={isAnimatingCakesToMet}
            animatedCakeIds={animatedCakeIds}
            distributionCakes={distributionCakes}
            isBoxClosed={isBoxClosed}
            highlightMet={activeHighlightCue === 'met'}
            highlightPlate={highlightPlate}
            isSpeaking={isMouthSpeaking}
            onSelectTray={handleSelectTray}
            onMoveLeaf={handleMoveLeaf}
            onMoveCake={handleMoveCake}
            onReplayVoice={handleReplayVoice}
          />
        </div>
      )}

      {(stage === 'STAGE_3_1_SAP_XEP' || stage === 'STAGE_3_2_TUNG_CON') && (
        <div className="w-full h-full animate-gentle-pop">
          <TungConStage
            beat={stage === 'STAGE_3_1_SAP_XEP' ? '3_1' : '3_2'}
            isCompleted={stage3Completed}
            cards={distanceCards}
            showBoardsAndCards={stage3BoardsVisible}
            isSortSuccess={sortSuccess}
            balls={conBalls}
            flyingBall={flyingBall}
            xuongLocation={xuongLocation}
            xuongPoseOverride={xuongPoseOverride}
            xuongIsWalking={xuongIsWalking}
            heldBallVariant={heldBallVariant}
            isInteractionLocked={isConInteractionLocked}
            highlightRing={activeHighlightCue === 'ring'}
            highlightBaseline={activeHighlightCue === 'baseline'}
            highlightConZone={activeHighlightCue === 'con-zone'}
            isSpeaking={isMouthSpeaking}
            onPlaceCard={handlePlaceDistanceCard}
            onMoveConBall={handleMoveConBall}
            onReplayVoice={handleReplayVoice}
          />
        </div>
      )}
    </GameShell>
  );
}
