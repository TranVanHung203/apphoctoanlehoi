import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ALL_OBJECTIVE_IDS,
  GAME_CONSTANTS,
  STAGE_1_BASKET_BOUNDS,
  STAGE_1_POOL_POSITIONS,
  STAGE_1_PREP_SLOTS,
  areAllAreasCompleted,
  canSelectArea,
  countCompletedAreas,
  countCompletedObjectives,
  createInitialComLamState,
  createInitialCompletedAreas,
  createInitialCompletedObjectives,
  createInitialStage1Data,
  createInitialStage3Balls,
  createNumberChoices,
  createRackConfigs,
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
  getAreaReturnPrompt,
  getBeat3SourceBasketIds,
  getTargetBasketId,
  markAreaCompleted,
  markObjectiveCompleted,
  moveComLamTubeInMerge,
  moveComLamTubeInSplit,
  moveConBallToBasket,
  moveScarfToHook,
  moveScarfToPrep,
  prepareStage2RowBaskets,
  prepareStage3Beat2Starter,
  retireEmptySourceBaskets,
  retireLargeBaskets,
  returnConBallFromBasket,
  returnScarfToPool,
  returnScarfToTable,
  swapRowBaskets,
  switchRackClearScarves,
} from './rules';
import {
  FEEDBACK_MESSAGES,
  GOAL_RECAP_VOICES,
  OBJECTIVE_METADATA,
  VOICE_SCRIPTS,
  getStage1PrepVoice,
} from './voiceData';

test('Objectives: tracks 8 unique Math objectives without duplicates across replays', () => {
  assert.equal(ALL_OBJECTIVE_IDS.length, 8);
  let completed = createInitialCompletedObjectives();
  assert.equal(countCompletedObjectives(completed), 0);

  completed = markObjectiveCompleted(completed, 'kp-1');
  completed = markObjectiveCompleted(completed, 'kp-1');
  assert.equal(countCompletedObjectives(completed), 1);

  for (const id of ALL_OBJECTIVE_IDS) {
    completed = markObjectiveCompleted(completed, id);
    assert.ok(OBJECTIVE_METADATA[id].lessonName.length > 0);
    assert.ok(GOAL_RECAP_VOICES[id].text.length > 10);
  }
  assert.equal(countCompletedObjectives(completed), 8);

  assert.match(GOAL_RECAP_VOICES['kp-1'].text, /các số đến mười/i);
  assert.match(GOAL_RECAP_VOICES['kp-2'].text, /nhiều hơn, ít hơn, bằng nhau/i);
  assert.match(GOAL_RECAP_VOICES['at-1'].text, /số không/i);
  assert.match(GOAL_RECAP_VOICES['at-2'].text, /so sánh và xếp thứ tự số đến mười/i);
  assert.match(GOAL_RECAP_VOICES['at-3'].text, /phép cộng đến mười/i);
  assert.match(GOAL_RECAP_VOICES['at-4'].text, /tách và gộp số/i);
  assert.match(GOAL_RECAP_VOICES['tc-1'].text, /phép trừ đến mười/i);
  assert.match(GOAL_RECAP_VOICES['tc-2'].text, /bảng cộng và bảng trừ/i);
});

test('Stage 1: Beat 1_1 prepares n = 4 or 6 from 8 distinct scarves (reversible, no cap) and preserves exact scarves into Beat 1_2', () => {
  for (const n of [4, 6] as const) {
    const data = createInitialStage1Data(Math.random, n);
    assert.equal(data.targetCount, n);
    assert.equal(data.scarves.length, 8);
    assert.equal(new Set(data.scarves.map((s) => s.colorIndex)).size, 8);
    assert.ok(data.scarves.every((s) => s.location === 'pool'));
    assert.deepEqual(
      data.rackConfigs.map((r) => [r.id, r.hookCount]),
      [
        ['rack-less', n - 1],
        ['rack-more', n + 1],
        ['rack-equal', n],
      ],
    );

    // Beat 1_1: too few scarves & non-overlapping mixed drag/tap placement inside basket
    let scarves = data.scarves;
    assert.equal(evaluateStage1Prep(scarves, n).isCorrect, false);
    scarves = moveScarfToPrep(scarves, 'scarf-2', { x: 58, y: 29 });
    scarves = moveScarfToPrep(scarves, 'scarf-3'); // tap after drag near slot 0 must avoid overlap
    const p2 = scarves.find((s) => s.id === 'scarf-2')!.prepPosition!;
    const p3 = scarves.find((s) => s.id === 'scarf-3')!.prepPosition!;
    assert.ok(
      Math.abs(p2.x - p3.x) >= 10.1 || Math.abs(p2.y - p3.y) >= 24,
      `Expected non-overlapping prep positions, got ${JSON.stringify([p2, p3])}`,
    );
    for (let i = 2; i < n - 1; i++) {
      scarves = moveScarfToPrep(scarves, `scarf-${i + 2}`);
    }
    const tooFew = evaluateStage1Prep(scarves, n);
    assert.equal(tooFew.isCorrect, false);
    assert.equal(
      tooFew.feedbackText,
      n === 4 ? FEEDBACK_MESSAGES.STAGE_1_1_TOO_FEW_4 : FEEDBACK_MESSAGES.STAGE_1_1_TOO_FEW_6,
    );

    // Beat 1_1: allows exceeding n (no cap at 4/6) and gives too-many feedback
    scarves = moveScarfToPrep(scarves, `scarf-${n + 1}`, { x: 88, y: 70 });
    scarves = moveScarfToPrep(scarves, `scarf-${n + 2}`, { x: 74, y: 70 });
    assert.equal(scarves.filter((s) => s.location === 'prep').length, n + 1);
    const tooMany = evaluateStage1Prep(scarves, n);
    assert.equal(tooMany.isCorrect, false);
    assert.equal(
      tooMany.feedbackText,
      n === 4 ? FEEDBACK_MESSAGES.STAGE_1_1_TOO_MANY_4 : FEEDBACK_MESSAGES.STAGE_1_1_TOO_MANY_6,
    );

    // Returning 1 scarf leaves exact n scarves -> passes
    scarves = returnScarfToPool(scarves, `scarf-${n + 2}`);
    assert.equal(evaluateStage1Prep(scarves, n).isCorrect, true);

    // Finalizing removes unselected 8-n scarves and preserves chosen scarf IDs, colorIndex, and positions
    const prepBeforeFinalize = scarves
      .filter((s) => s.location === 'prep')
      .map((s) => ({ id: s.id, colorIndex: s.colorIndex, prepPosition: s.prepPosition }));
    scarves = finalizeStage1PrepScarves(scarves);
    assert.equal(scarves.length, n);
    assert.deepEqual(
      scarves.map((s) => ({ id: s.id, colorIndex: s.colorIndex, prepPosition: s.prepPosition })),
      prepBeforeFinalize,
    );

    // Beat 1_2: rack checks on the preserved scarves
    assert.equal(evaluateStage1(null, scarves, n).isCorrect, false);

    // rack-less: partial -> unfinished, full -> fewer slots than scarves
    scarves = moveScarfToHook(scarves, scarves[0].id, 'rack-less', 0);
    assert.equal(
      evaluateStage1('rack-less', scarves, n).feedbackText,
      FEEDBACK_MESSAGES.STAGE_1_2_UNFINISHED,
    );
    for (let i = 1; i < n - 1; i++) {
      scarves = moveScarfToHook(scarves, scarves[i].id, 'rack-less', i);
    }
    const lessRes = evaluateStage1('rack-less', scarves, n);
    assert.equal(lessRes.isCorrect, false);
    assert.equal(lessRes.feedbackText, FEEDBACK_MESSAGES.STAGE_1_2_RACK_LESS);

    // Switch clears scarves back to prep positions
    scarves = switchRackClearScarves(scarves);
    assert.equal(scarves.filter((s) => s.location === 'prep').length, n);

    // rack-more: all n scarves hung -> more slots than scarves
    for (let i = 0; i < n; i++) {
      scarves = moveScarfToHook(scarves, scarves[i].id, 'rack-more', i);
    }
    const moreRes = evaluateStage1('rack-more', scarves, n);
    assert.equal(moreRes.isCorrect, false);
    assert.equal(moreRes.feedbackText, FEEDBACK_MESSAGES.STAGE_1_2_RACK_MORE);

    // rack-equal: occupied slot blocks duplicate drop, hanging all n succeeds
    scarves = switchRackClearScarves(scarves);
    for (let i = 0; i < n - 1; i++) {
      scarves = moveScarfToHook(scarves, scarves[i].id, 'rack-equal', i);
    }
    assert.equal(
      evaluateStage1('rack-equal', scarves, n).feedbackText,
      FEEDBACK_MESSAGES.STAGE_1_2_UNFINISHED,
    );
    const snapshotBeforeOccupied = scarves;
    scarves = moveScarfToHook(scarves, scarves[n - 1].id, 'rack-equal', n - 2);
    assert.deepEqual(scarves, snapshotBeforeOccupied);

    scarves = moveScarfToHook(scarves, scarves[n - 1].id, 'rack-equal', n - 1);
    assert.equal(evaluateStage1('rack-equal', scarves, n).isCorrect, true);

    // Returning one scarf makes it incomplete again while keeping prepPosition intact
    scarves = returnScarfToTable(scarves, scarves[n - 1].id);
    assert.equal(evaluateStage1('rack-equal', scarves, n).isCorrect, false);
    assert.equal(scarves[n - 1].location, 'prep');
    assert.ok(scarves[n - 1].prepPosition !== null);
  }

  assert.deepEqual(
    createRackConfigs(6).map((c) => c.hookCount),
    [5, 7, 6],
  );

  // Random selection yields both 4 and 6
  assert.equal(createInitialStage1Data(() => 0.1).targetCount, 4);
  assert.equal(createInitialStage1Data(() => 0.9).targetCount, 6);

  // Pool (left table) & Rattan basket (right side) are clearly separated and all 8 scarves fit inside basket without overlap
  for (const poolPos of STAGE_1_POOL_POSITIONS) {
    assert.ok(poolPos.x <= 40, `Pool scarf ${JSON.stringify(poolPos)} should stay on left half`);
  }
  assert.equal(STAGE_1_PREP_SLOTS.length, 8);
  for (let i = 0; i < STAGE_1_PREP_SLOTS.length; i++) {
    const a = STAGE_1_PREP_SLOTS[i];
    assert.ok(
      a.x >= STAGE_1_BASKET_BOUNDS.minX &&
        a.x <= STAGE_1_BASKET_BOUNDS.maxX &&
        a.y >= STAGE_1_BASKET_BOUNDS.minY &&
        a.y <= STAGE_1_BASKET_BOUNDS.maxY,
      `Basket slot ${i} outside rectangular interior: ${JSON.stringify(a)}`,
    );
    for (let j = i + 1; j < STAGE_1_PREP_SLOTS.length; j++) {
      const b = STAGE_1_PREP_SLOTS[j];
      assert.ok(
        Math.abs(a.x - b.x) >= 10.1 || Math.abs(a.y - b.y) >= 24,
        `Basket slots ${i} & ${j} overlap: ${JSON.stringify([a, b])}`,
      );
    }
  }

  // Placing all 8 scarves (even after an out-of-bounds or awkward center drag drop) stays inside basket without overlap
  let all8 = createInitialStage1Data(Math.random, 4).scarves;
  all8 = moveScarfToPrep(all8, 'scarf-1', { x: 99, y: 5 });
  all8 = moveScarfToPrep(all8, 'scarf-2', { x: 73, y: 47 });
  for (let i = 3; i <= 8; i++) {
    all8 = moveScarfToPrep(all8, `scarf-${i}`);
  }
  assert.equal(all8.filter((s) => s.location === 'prep').length, 8);
  for (let i = 0; i < all8.length; i++) {
    const pa = all8[i].prepPosition!;
    assert.ok(
      pa.x >= STAGE_1_BASKET_BOUNDS.minX &&
        pa.x <= STAGE_1_BASKET_BOUNDS.maxX &&
        pa.y >= STAGE_1_BASKET_BOUNDS.minY &&
        pa.y <= STAGE_1_BASKET_BOUNDS.maxY,
      `Clamped prep position outside rectangular basket: ${JSON.stringify(pa)}`,
    );
    for (let j = i + 1; j < all8.length; j++) {
      const pb = all8[j].prepPosition!;
      assert.ok(
        Math.abs(pa.x - pb.x) >= 10.1 || Math.abs(pa.y - pb.y) >= 24,
        `Placed basket scarves ${i} & ${j} overlap: ${JSON.stringify([pa, pb])}`,
      );
    }
  }
});

test('Stage 2.1 & 2.2 (Cơm lam): generates 5 baskets [6,0,2,8,3] shuffled (never pre-sorted ascending), 19 tubes, and validates row sort', () => {
  const boundaryRngs = [() => 0, () => 0.999999];
  for (let run = 0; run < 40; run++) {
    const rng = run < boundaryRngs.length ? boundaryRngs[run] : Math.random;
    const { baskets, tubes } = createInitialComLamState(rng);

    assert.equal(baskets.length, 5);
    assert.equal(tubes.length, GAME_CONSTANTS.COM_LAM_TOTAL_INITIAL_TUBES);
    assert.equal(new Set(tubes.map((t) => t.id)).size, 19);
    assert.ok(baskets.every((b) => b.role === 'initial-row'));

    const counts = baskets.map((b) => b.initialCount);
    assert.deepEqual([...counts].sort((a, b) => a - b), [0, 2, 3, 6, 8]);

    // Check tube counts per basket match initialCount
    for (const b of baskets) {
      const assigned = tubes.filter(
        (t) => t.location === 'basket' && t.basketId === b.id && t.originBasketId === b.id,
      );
      assert.equal(assigned.length, b.initialCount);
    }

    // Non-zero baskets must not start strictly ascending
    const nonZero = counts.filter((c) => c > 0);
    assert.equal(nonZero.length, 4);
    assert.equal(
      nonZero[0] < nonZero[1] && nonZero[1] < nonZero[2] && nonZero[2] < nonZero[3],
      false,
    );
  }

  const init = createInitialComLamState();
  const nonZeroBasket = init.baskets.find((b) => b.initialCount > 0)!;
  assert.equal(evaluateStage2BasketZero(nonZeroBasket.id, init.baskets).isCorrect, false);
  assert.equal(evaluateStage2BasketZero('basket-0', init.baskets).isCorrect, true);

  // Beat 2.2 preparation: empty basket becomes target-empty, remaining 4 preserve left-to-right order in table-row
  let rowBaskets = prepareStage2RowBaskets(init.baskets);
  const targetEmpty = rowBaskets.find((b) => b.initialCount === 0)!;
  assert.equal(targetEmpty.id, 'basket-0');
  assert.equal(targetEmpty.role, 'target-empty');

  const movable = rowBaskets.filter((b) => b.role === 'table-row');
  assert.equal(movable.length, 4);
  assert.equal(evaluateStage2SortBaskets(rowBaskets).isCorrect, false);

  // Swap baskets to ascending [2, 3, 6, 8]
  rowBaskets = swapRowBaskets(rowBaskets, 'basket-2', 0);
  rowBaskets = swapRowBaskets(rowBaskets, 'basket-3', 1);
  rowBaskets = swapRowBaskets(rowBaskets, 'basket-6', 2);
  rowBaskets = swapRowBaskets(rowBaskets, 'basket-8', 3);
  assert.equal(evaluateStage2SortBaskets(rowBaskets).isCorrect, true);

  // Swapping 6 and 8 breaks ascending order
  const swappedWrong = swapRowBaskets(rowBaskets, 'basket-8', 2);
  const wrongRes = evaluateStage2SortBaskets(swappedWrong);
  assert.equal(wrongRes.isCorrect, false);
  assert.equal(wrongRes.feedbackText, FEEDBACK_MESSAGES.STAGE_2_2_WRONG_ORDER);
});

test('Stage 2.3 & 2.4 (Cơm lam): retires 6 & 8 before Beat 3, validates sum 5 & 2+3=5 merge, and checks 0 basket / 1 plate / 4 bag split', () => {
  const choices = createNumberChoices(5, [4, 5, 6]);
  assert.deepEqual([...choices].sort((a, b) => a - b), [4, 5, 6]);

  assert.equal(evaluateStage2ComLamSum(4).isCorrect, false);
  assert.equal(evaluateStage2ComLamSum(6).isCorrect, false);
  assert.equal(evaluateStage2ComLamSum(5).isCorrect, true);

  const init = createInitialComLamState();
  let baskets = prepareStage2RowBaskets(init.baskets);
  baskets = swapRowBaskets(baskets, 'basket-2', 0);
  baskets = swapRowBaskets(baskets, 'basket-3', 1);
  baskets = swapRowBaskets(baskets, 'basket-6', 2);
  baskets = swapRowBaskets(baskets, 'basket-8', 3);

  // Beat 2 -> Beat 3 transition: hide baskets 6 & 8 while keeping all 19 tubes & IDs intact
  baskets = retireLargeBaskets(baskets);
  assert.equal(baskets.find((b) => b.id === 'basket-6')?.role, 'retired');
  assert.equal(baskets.find((b) => b.id === 'basket-8')?.role, 'retired');
  assert.equal(baskets.find((b) => b.id === 'basket-2')?.role, 'table-row');
  assert.equal(baskets.find((b) => b.id === 'basket-3')?.role, 'table-row');

  let tubes = init.tubes;
  const sourceIds = getBeat3SourceBasketIds(baskets);
  assert.deepEqual(sourceIds, ['basket-2', 'basket-3']);
  const targetId = getTargetBasketId(baskets);
  assert.equal(targetId, 'basket-0');

  // Moving a tube from retired basket-6 or basket-8 is blocked
  const tubeIn6 = tubes.find((t) => t.basketId === 'basket-6')!;
  assert.deepEqual(moveComLamTubeInMerge(tubes, baskets, tubeIn6.id, targetId), tubes);

  // Moving a tube from basket-2 into basket-3 (wrong source basket) is blocked
  const tubeIn2 = tubes.find((t) => t.basketId === 'basket-2')!;
  assert.deepEqual(moveComLamTubeInMerge(tubes, baskets, tubeIn2.id, 'basket-3'), tubes);

  // Move 4 of 5 source tubes -> incomplete
  const sourceTubes = tubes.filter((t) => sourceIds.includes(t.originBasketId));
  assert.equal(sourceTubes.length, 5);
  for (let i = 0; i < 4; i++) {
    tubes = moveComLamTubeInMerge(tubes, baskets, sourceTubes[i].id, targetId);
  }
  assert.equal(evaluateStage2MergeComLam(tubes, baskets).isCorrect, false);

  // Move last tube -> complete (5 in target, 0 in sources, all 19 tube IDs preserved)
  tubes = moveComLamTubeInMerge(tubes, baskets, sourceTubes[4].id, targetId);
  assert.equal(new Set(tubes.map((t) => t.id)).size, 19);
  assert.equal(evaluateStage2MergeComLam(tubes, baskets).isCorrect, true);

  // Moving one back to its origin basket makes merge incomplete again
  tubes = moveComLamTubeInMerge(tubes, baskets, sourceTubes[0].id, sourceTubes[0].originBasketId);
  assert.equal(evaluateStage2MergeComLam(tubes, baskets).isCorrect, false);
  tubes = moveComLamTubeInMerge(tubes, baskets, sourceTubes[0].id, targetId);
  assert.equal(evaluateStage2MergeComLam(tubes, baskets).isCorrect, true);

  // Beat 2.4: retire emptied source baskets (2 & 3)
  baskets = retireEmptySourceBaskets(baskets);
  assert.equal(baskets.find((b) => b.id === 'basket-2')?.role, 'retired');
  assert.equal(baskets.find((b) => b.id === 'basket-3')?.role, 'retired');
  assert.equal(baskets.filter((b) => b.role === 'table-row').length, 0);

  // Cannot move retired basket-6 tubes into Beat 4 split
  assert.deepEqual(moveComLamTubeInSplit(tubes, baskets, tubeIn6.id, 'plate'), tubes);

  // 0 on plate, 0 in bag, 5 remaining in basket -> remaining-in-basket feedback
  const emptyRes = evaluateStage2SplitComLam(tubes, baskets);
  assert.equal(emptyRes.isCorrect, false);
  assert.equal(emptyRes.feedbackText, FEEDBACK_MESSAGES.STAGE_2_4_REMAINING_BASKET);

  // 1 on plate, 3 in bag, 1 still remaining in basket -> remaining-in-basket feedback
  tubes = moveComLamTubeInSplit(tubes, baskets, sourceTubes[0].id, 'plate');
  tubes = moveComLamTubeInSplit(tubes, baskets, sourceTubes[1].id, 'bag');
  tubes = moveComLamTubeInSplit(tubes, baskets, sourceTubes[2].id, 'bag');
  tubes = moveComLamTubeInSplit(tubes, baskets, sourceTubes[3].id, 'bag');
  const partialLeftRes = evaluateStage2SplitComLam(tubes, baskets);
  assert.equal(partialLeftRes.isCorrect, false);
  assert.equal(partialLeftRes.feedbackText, FEEDBACK_MESSAGES.STAGE_2_4_REMAINING_BASKET);

  // 2 on plate, 3 in bag, 0 in basket -> wrong split count feedback
  tubes = moveComLamTubeInSplit(tubes, baskets, sourceTubes[4].id, 'plate');
  const wrongSplitRes = evaluateStage2SplitComLam(tubes, baskets);
  assert.equal(wrongSplitRes.isCorrect, false);
  assert.equal(wrongSplitRes.feedbackText, FEEDBACK_MESSAGES.STAGE_2_4_WRONG);

  // Move 1 from plate to bag -> 1 on plate, 4 in bag, 0 in basket -> succeeds
  tubes = moveComLamTubeInSplit(tubes, baskets, sourceTubes[4].id, 'bag');
  assert.equal(evaluateStage2SplitComLam(tubes, baskets).isCorrect, true);
  assert.equal(new Set(tubes.map((t) => t.id)).size, 19);

  // Moving 1 back from bag to basket fails with remaining-in-basket, moving back to bag succeeds
  tubes = moveComLamTubeInSplit(tubes, baskets, sourceTubes[1].id, 'basket');
  assert.equal(
    evaluateStage2SplitComLam(tubes, baskets).feedbackText,
    FEEDBACK_MESSAGES.STAGE_2_4_REMAINING_BASKET,
  );
  tubes = moveComLamTubeInSplit(tubes, baskets, sourceTubes[1].id, 'bag');
  assert.equal(evaluateStage2SplitComLam(tubes, baskets).isCorrect, true);
});

test('Stage 3: 9 unnumbered balls conservation across Beat 1 (9-5=4 into basket & throw 4), Beat 2 (1 starter + 3 = 4), and final 9-ball collection', () => {
  let balls = createInitialStage3Balls();
  assert.equal(balls.length, 9);
  assert.ok(balls.every((b) => b.location === 'ground-wait'));

  // Beat 1: reversible moves with no cap; <4 gives too-few feedback, >4 gives too-many feedback
  for (let i = 1; i <= 3; i++) {
    balls = moveConBallToBasket(balls, `con-${i}`, 'beat1-prep');
  }
  const tooFewBeat1 = evaluateStage3Beat1Prep(balls);
  assert.equal(tooFewBeat1.isCorrect, false);
  assert.equal(tooFewBeat1.feedbackText, FEEDBACK_MESSAGES.STAGE_3_1_TOO_FEW_BASKET);

  balls = moveConBallToBasket(balls, 'con-4', 'beat1-prep');
  balls = moveConBallToBasket(balls, 'con-5', 'beat1-prep');
  assert.equal(balls.filter((b) => b.location === 'basket').length, 5);
  const tooManyBeat1 = evaluateStage3Beat1Prep(balls);
  assert.equal(tooManyBeat1.isCorrect, false);
  assert.equal(tooManyBeat1.feedbackText, FEEDBACK_MESSAGES.STAGE_3_1_TOO_MANY_BASKET);

  // Returning con-5 leaves 4 in basket and 5 on ground -> valid Beat 1
  balls = returnConBallFromBasket(balls, 'con-5');
  assert.equal(balls.filter((b) => b.location === 'basket').length, 4);
  assert.equal(balls.filter((b) => b.location === 'ground-wait').length, 5);
  assert.equal(evaluateStage3Beat1Prep(balls).isCorrect, true);

  // Simulate Xương throwing the 4 basket balls (2 near, 2 far)
  let nearCount = 0;
  let farCount = 0;
  balls = balls.map((b) => {
    if (b.location !== 'basket') return b;
    const isFar = nearCount === farCount + 1;
    const loc = isFar ? ('landed-far' as const) : ('landed-near' as const);
    if (isFar) farCount += 1;
    else nearCount += 1;
    return {
      ...b,
      location: loc,
      basketSlot: null,
      landedHome: { location: loc, x: 50, y: 50 },
    };
  });
  assert.equal(balls.filter((b) => b.location === 'basket').length, 0);
  assert.equal(balls.filter((b) => b.location === 'ground-wait').length, 5);
  assert.equal(balls.filter((b) => b.location === 'landed-near').length, 2);
  assert.equal(balls.filter((b) => b.location === 'landed-far').length, 2);

  // Beat 2 auto-prep: Xương places 1 unused ground ball into basket (locked starter)
  const beat2Prep = prepareStage3Beat2Starter(balls);
  assert.ok(beat2Prep.starterId !== null);
  balls = beat2Prep.balls;
  assert.equal(balls.filter((b) => b.location === 'basket').length, 1);
  assert.equal(balls.filter((b) => b.location === 'ground-wait').length, 4);

  // Student cannot remove Xương's locked starter ball from the basket
  const afterAttemptRemoveStarter = returnConBallFromBasket(balls, beat2Prep.starterId!);
  assert.equal(
    afterAttemptRemoveStarter.find((b) => b.id === beat2Prep.starterId!)?.location,
    'basket',
  );

  // Student cannot put already-landed balls into basket during Beat 2 prep
  const landedBall = balls.find((b) => b.location === 'landed-near')!;
  assert.deepEqual(moveConBallToBasket(balls, landedBall.id, 'beat2-prep'), balls);

  // Student adds 2 (total 3 != 4) -> wrong Beat 2 feedback
  const groundIds = balls.filter((b) => b.location === 'ground-wait').map((b) => b.id);
  balls = moveConBallToBasket(balls, groundIds[0], 'beat2-prep');
  balls = moveConBallToBasket(balls, groundIds[1], 'beat2-prep');
  const wrongBeat2 = evaluateStage3Beat2Prep(balls);
  assert.equal(wrongBeat2.isCorrect, false);
  assert.equal(wrongBeat2.feedbackText, FEEDBACK_MESSAGES.STAGE_3_2_WRONG_PREP);

  // Student adds 1 more (total 4, 1 left on ground), can also return & re-add
  balls = moveConBallToBasket(balls, groundIds[2], 'beat2-prep');
  balls = moveConBallToBasket(balls, groundIds[3], 'beat2-prep'); // 5 in basket (no cap)
  assert.equal(evaluateStage3Beat2Prep(balls).isCorrect, false);
  balls = returnConBallFromBasket(balls, groundIds[3]); // back to 4 in basket, 1 on ground
  assert.equal(evaluateStage3Beat2Prep(balls).isCorrect, true);

  // Simulate Xương throwing Beat 2's 4 balls (2 near, 2 far) -> 4 near + 4 far + 1 unused ground
  let b2Idx = 0;
  balls = balls.map((b) => {
    if (b.location !== 'basket') return b;
    const loc = b2Idx % 2 === 0 ? ('landed-near' as const) : ('landed-far' as const);
    b2Idx += 1;
    return {
      ...b,
      location: loc,
      basketSlot: null,
      lockedStarterInBeat2: false,
      landedHome: { location: loc, x: 50, y: 50 },
    };
  });
  assert.equal(balls.filter((b) => b.location === 'landed-near').length, 4);
  assert.equal(balls.filter((b) => b.location === 'landed-far').length, 4);
  assert.equal(balls.filter((b) => b.location === 'ground-wait').length, 1);

  // Collect phase: collect near + unused ground first -> prompts to pan far
  for (const b of balls) {
    if (b.location === 'landed-near' || b.location === 'ground-wait') {
      balls = moveConBallToBasket(balls, b.id, 'collect');
    }
  }
  const farOnlyRes = evaluateStage3Collect(balls);
  assert.equal(farOnlyRes.isCorrect, false);
  assert.equal(farOnlyRes.hintSide, 'far');
  assert.equal(farOnlyRes.feedbackText, FEEDBACK_MESSAGES.STAGE_3_COLLECT_FAR_ONLY);

  // Collect all 4 far balls -> all 9 collected in distinct basket slots 0..8
  for (const b of balls) {
    if (b.location === 'landed-far') {
      balls = moveConBallToBasket(balls, b.id, 'collect');
    }
  }
  assert.equal(balls.filter((b) => b.location === 'collected').length, 9);
  assert.equal(
    new Set(balls.map((b) => b.basketSlot)).size,
    9,
    'All 9 collected balls must occupy distinct basket slots without overlap',
  );
  assert.equal(evaluateStage3Collect(balls).isCorrect, true);

  // Returning one near ball while far is done hints play side
  const oneNear = balls.find((b) => b.landedHome?.location === 'landed-near')!;
  balls = returnConBallFromBasket(balls, oneNear.id);
  const nearOnlyRes = evaluateStage3Collect(balls);
  assert.equal(nearOnlyRes.isCorrect, false);
  assert.equal(nearOnlyRes.hintSide, 'play');
  assert.equal(new Set(balls.map((b) => b.id)).size, 9);
});

test('Panorama: tracks independent area completion in any order and triggers final return only after all 3', () => {
  let completed = createInitialCompletedAreas();
  assert.equal(countCompletedAreas(completed), 0);
  assert.equal(areAllAreasCompleted(completed), false);
  assert.equal(canSelectArea(completed, 'tung-con'), true);

  completed = markAreaCompleted(completed, 'tung-con');
  assert.equal(countCompletedAreas(completed), 1);
  assert.equal(canSelectArea(completed, 'tung-con'), false);
  assert.equal(getAreaReturnPrompt(completed).buttonLabel, 'Đi chơi tiếp');

  completed = markAreaCompleted(completed, 'am-thuc');
  assert.equal(countCompletedAreas(completed), 2);
  assert.equal(getAreaReturnPrompt(completed).buttonLabel, 'Đi chơi tiếp');

  completed = markAreaCompleted(completed, 'khan-pieu');
  assert.equal(countCompletedAreas(completed), 3);
  assert.equal(areAllAreasCompleted(completed), true);
  const finalPrompt = getAreaReturnPrompt(completed);
  assert.equal(finalPrompt.buttonLabel, 'Về lễ hội');
  assert.equal(finalPrompt.isFinal, true);
});

test('Voice scripts match official Cơm lam script and strictly exclude deprecated/forbidden phrases', () => {
  assert.equal(
    VOICE_SCRIPTS.FESTIVAL_INTRO[0].text,
    'Chào bạn! Bạn nhìn những bông hoa trắng kia kìa! Đó là hoa ban đấy!',
  );
  assert.equal(VOICE_SCRIPTS.AREA_TOUR.length, 3);
  assert.match(VOICE_SCRIPTS.AREA_TOUR[1].text, /cơm lam/);
  assert.equal(
    VOICE_SCRIPTS.STAGE_1_1_PREP[0].text,
    'Những chiếc khăn piêu này có hoa văn đẹp quá! Mình muốn treo bốn chiếc lên để ngắm cho rõ. Bạn chọn bốn chiếc khăn mà bạn thích rồi đặt vào giỏ này nhé!',
  );
  assert.equal(VOICE_SCRIPTS.STAGE_1_1_PREP[0].timedCue?.cue, 'scarf-basket');
  assert.equal(
    getStage1PrepVoice(4)[0].text,
    'Những chiếc khăn piêu này có hoa văn đẹp quá! Mình muốn treo bốn chiếc lên để ngắm cho rõ. Bạn chọn bốn chiếc khăn mà bạn thích rồi đặt vào giỏ này nhé!',
  );
  assert.equal(
    getStage1PrepVoice(6)[0].text,
    'Những chiếc khăn piêu này có hoa văn đẹp quá! Mình muốn treo sáu chiếc lên để ngắm cho rõ. Bạn chọn sáu chiếc khăn mà bạn thích rồi đặt vào giỏ này nhé!',
  );
  assert.equal(getStage1PrepVoice(6)[0].timedCue?.cue, 'scarf-basket');
  assert.equal(
    VOICE_SCRIPTS.STAGE_1_2_GUIDE_HANG[0].text,
    'Bạn lấy những chiếc khăn trong giỏ treo lên khung này nhé!',
  );
  assert.equal(
    GOAL_RECAP_VOICES['kp-1'].text,
    'Bạn vừa vận dụng kiến thức về các số đến mười để lấy đúng số khăn cần treo đấy!',
  );
  assert.equal(
    VOICE_SCRIPTS.STAGE_2_1_INTRO[0].text,
    'Đến gian hàng ẩm thực rồi! Hôm nay mình muốn thưởng thức cơm lam.',
  );
  assert.match(VOICE_SCRIPTS.STAGE_2_2_INTRO[0].text, /từ bé đến lớn/);
  assert.equal(VOICE_SCRIPTS.STAGE_2_2_INTRO[0].text.includes('từ trái sang phải'), false);
  assert.match(VOICE_SCRIPTS.STAGE_2_3_ASK_TOTAL[1].text, /Giỏ này có hai ống cơm lam, giỏ kia có ba ống/);
  assert.match(VOICE_SCRIPTS.STAGE_2_4_INTRO[0].text, /cất bốn ống vào túi để mang về nhé!/);
  assert.equal(
    VOICE_SCRIPTS.STAGE_3_1_INTRO[0].text,
    'Đến sân tung còn rồi! Mình sẽ tung những quả còn qua chiếc vòng trên cao. Bạn giúp mình chuẩn bị quả còn nhé!',
  );
  assert.equal(
    VOICE_SCRIPTS.STAGE_3_1_PREP[0].text,
    'Mình có chín quả còn. Mình muốn giữ lại năm quả để chơi sau. Bạn lấy những quả mình có thể tung trong lượt này rồi đặt vào giỏ nhé!',
  );
  assert.equal(
    VOICE_SCRIPTS.STAGE_3_2_PREP[0].text,
    'Mình muốn tung hai quả để tập, rồi tung thêm hai quả nữa. Trong giỏ đã có một quả rồi. Bạn lấy thêm những quả mình cần cho cả hai lượt nhé!',
  );
  assert.equal(
    VOICE_SCRIPTS.STAGE_3_COLLECT_PROMPT[0].text,
    'Chơi vui quá! Bạn giúp mình nhặt lại những quả còn rồi cất vào giỏ để mang về nhé!',
  );
  assert.equal(
    VOICE_SCRIPTS.STAGE_3_ENDING[0].text,
    'Cảm ơn bạn đã giúp mình chuẩn bị và thu nhặt quả còn nhé!',
  );
  assert.match(VOICE_SCRIPTS.ENDING[0].text, /tìm hiểu cơm lam/);

  const allTexts = [
    ...Object.values(VOICE_SCRIPTS).flatMap((clips) => clips.map((c) => c.text)),
    ...Object.values(GOAL_RECAP_VOICES).map((c) => c.text),
    ...Object.values(FEEDBACK_MESSAGES),
  ];

  for (const text of allTexts) {
    assert.equal(
      text.toLowerCase().includes('vừa đủ'),
      false,
      `Forbidden phrase "vừa đủ" found in: ${text}`,
    );
    assert.equal(
      text.toLowerCase().includes('mỗi lần tung cần một quả còn'),
      false,
      `Outdated Stage 3 phrase found in: ${text}`,
    );
    assert.equal(
      /\d+\s*lần|mấy\s+lần|sáu\s+lần|ba\s+lần/i.test(text),
      false,
      `Forbidden "lần" unit found in: ${text}`,
    );
    assert.equal(
      text.toLowerCase().includes('tính nhẩm'),
      false,
      `Forbidden mental-math prompt "tính nhẩm" found in: ${text}`,
    );
    for (const legacy of ['bánh giầy', 'lá chuối', 'mẹt', 'lồng bàn']) {
      assert.equal(
        text.toLowerCase().includes(legacy),
        false,
        `Legacy Bánh giầy phrase "${legacy}" found in: ${text}`,
      );
    }
  }
});
