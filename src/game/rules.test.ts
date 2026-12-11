import test from 'node:test';
import assert from 'node:assert/strict';
import {
  GAME_CONSTANTS,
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
} from './rules';
import { FEEDBACK_MESSAGES, VOICE_SCRIPTS } from './voiceData';

test('Stage 1: initializes 4 scarves and evaluates rack & hook conditions accurately', () => {
  let scarves = createInitialScarves();
  assert.equal(scarves.length, 4);

  // No rack selected
  assert.equal(evaluateStage1(null, scarves).isCorrect, false);

  // Rack 3 with only 2 scarves hung -> Case 3 (unfinished, NOT wrong frame!)
  scarves = moveScarfToHook(scarves, 'scarf-1', 'rack-3', 0);
  scarves = moveScarfToHook(scarves, 'scarf-2', 'rack-3', 1);
  const unfinishedRack3 = evaluateStage1('rack-3', scarves);
  assert.equal(unfinishedRack3.isCorrect, false);
  assert.equal(unfinishedRack3.feedbackText, 'Vẫn còn khăn trên bàn. Bạn treo tiếp nhé!');

  // Rack 3 with all 3 slots filled -> 1 unhung on table -> Case 1 (fewer slots than scarves)
  scarves = moveScarfToHook(scarves, 'scarf-3', 'rack-3', 2);
  const fullRack3 = evaluateStage1('rack-3', scarves);
  assert.equal(fullRack3.isCorrect, false);
  assert.equal(
    fullRack3.feedbackText,
    'Vẫn còn một chiếc khăn chưa được treo. Số ô ít hơn số khăn. Bạn thử chọn lại nhé!',
  );

  // Switch rack resets all 4 back to table (conservation)
  scarves = switchRackClearScarves(scarves);
  assert.equal(scarves.filter((s) => s.location === 'table').length, 4);

  // Rack 5 with 2 scarves hung -> Case 3 (unfinished)
  scarves = moveScarfToHook(scarves, 'scarf-1', 'rack-5', 0);
  scarves = moveScarfToHook(scarves, 'scarf-2', 'rack-5', 1);
  assert.equal(
    evaluateStage1('rack-5', scarves).feedbackText,
    'Vẫn còn khăn trên bàn. Bạn treo tiếp nhé!',
  );

  // Rack 5 with all 4 scarves hung -> 1 empty slot left -> Case 2 (more slots than scarves)
  scarves = moveScarfToHook(scarves, 'scarf-3', 'rack-5', 2);
  scarves = moveScarfToHook(scarves, 'scarf-4', 'rack-5', 3);
  const fullRack5 = evaluateStage1('rack-5', scarves);
  assert.equal(fullRack5.isCorrect, false);
  assert.equal(
    fullRack5.feedbackText,
    'Khăn đã treo hết nhưng vẫn còn một ô chưa có khăn. Số ô nhiều hơn số khăn. Bạn thử chọn lại nhé!',
  );

  // Rack 4 with 3 scarves -> Case 3 (unfinished)
  scarves = switchRackClearScarves(scarves);
  scarves = moveScarfToHook(scarves, 'scarf-1', 'rack-4', 0);
  scarves = moveScarfToHook(scarves, 'scarf-2', 'rack-4', 1);
  scarves = moveScarfToHook(scarves, 'scarf-3', 'rack-4', 2);
  const unfinishedRack4 = evaluateStage1('rack-4', scarves);
  assert.equal(unfinishedRack4.isCorrect, false);
  assert.equal(unfinishedRack4.feedbackText, 'Vẫn còn khăn trên bàn. Bạn treo tiếp nhé!');

  // Occupied slot cannot accept second scarf
  const beforeOccupiedAttempt = scarves;
  scarves = moveScarfToHook(scarves, 'scarf-4', 'rack-4', 2);
  assert.deepEqual(scarves, beforeOccupiedAttempt);

  // Hang 4th scarf on slot 3 -> Case 4 (correct!)
  scarves = moveScarfToHook(scarves, 'scarf-4', 'rack-4', 3);
  const okRack4 = evaluateStage1('rack-4', scarves);
  assert.equal(okRack4.isCorrect, true);
  assert.equal(
    okRack4.feedbackText,
    'Đẹp quá! Số ô bằng số khăn. Khăn nào cũng được treo lên rồi!',
  );

  // Taking one down makes it unfinished again
  scarves = returnScarfToTable(scarves, 'scarf-4');
  assert.equal(evaluateStage1('rack-4', scarves).isCorrect, false);
});

test('Stage 2.1: tray 0 is empty and correct; trays 2 and 4 are incorrect', () => {
  const trays = createInitialTrays();
  assert.deepEqual(
    trays.map((t) => t.cakeCount),
    [2, 0, 4],
  );
  assert.equal(evaluateStage2Tray('tray-2').isCorrect, false);
  assert.equal(evaluateStage2Tray('tray-4').isCorrect, false);
  assert.equal(evaluateStage2Tray('tray-0').isCorrect, true);
});

test('Stage 2.2: 10 leaves total, requires exactly 8 leaves on met', () => {
  const plates = createInitialPlatesCakes();
  assert.equal(plates.filter((c) => c.location === 'plate-left').length, 2);
  assert.equal(plates.filter((c) => c.location === 'plate-right').length, 6);

  let leaves = createInitialLeaves();
  assert.equal(leaves.length, 10);

  // Put 7 leaves -> too few
  leaves = leaves.map((l, i) => (i < 7 ? { ...l, location: 'met' } : l));
  assert.equal(evaluateStage2Leaves(leaves).isCorrect, false);

  // Put 9 leaves -> too many (not capped at 8!)
  leaves = leaves.map((l, i) => (i < 9 ? { ...l, location: 'met' } : l));
  assert.equal(evaluateStage2Leaves(leaves).isCorrect, false);

  // Return 1 leaf -> exactly 8 -> correct!
  leaves = leaves.map((l, i) => (i < 8 ? { ...l, location: 'met' } : { ...l, location: 'source' }));
  assert.equal(evaluateStage2Leaves(leaves).isCorrect, true);

  const metCakes = createMetCakesFromLeaves(leaves);
  assert.equal(metCakes.length, 8);
});

test('Stage 2.3: requires 5 cakes on serve plate, 3 in box, 0 on met', () => {
  const leaves = createInitialLeaves().map((l, i) =>
    i < 8 ? { ...l, location: 'met' as const } : l,
  );
  let cakes = createMetCakesFromLeaves(leaves);

  // All 8 still on met
  assert.equal(evaluateStage2Distribution(cakes).isCorrect, false);

  // 4 on plate, 4 in box -> wrong counts
  cakes = cakes.map((c, i) => ({
    ...c,
    location: i < 4 ? 'plate-serve' : 'box',
  }));
  assert.equal(evaluateStage2Distribution(cakes).isCorrect, false);

  // 5 on plate, 3 in box -> correct!
  cakes = cakes.map((c, i) => ({
    ...c,
    location: i < 5 ? 'plate-serve' : 'box',
  }));
  assert.equal(evaluateStage2Distribution(cakes).isCorrect, true);
});

test('Stage 3.1: sorting distance cards from near to far requires 2, 4, 7', () => {
  let cards = createInitialDistanceCards();
  assert.deepEqual(
    cards.map((c) => c.value),
    [4, 7, 2],
  );

  // Incomplete placement
  cards = placeDistanceCard(cards, 'card-2', 0);
  assert.equal(evaluateStage3Order(cards).isCorrect, false);

  // Wrong order: 2, 7, 4
  cards = placeDistanceCard(cards, 'card-7', 1);
  cards = placeDistanceCard(cards, 'card-4', 2);
  assert.equal(evaluateStage3Order(cards).isCorrect, false);

  // Swap board 1 and board 2 by moving card-4 to board 1 -> 2, 4, 7
  cards = placeDistanceCard(cards, 'card-4', 1);
  assert.equal(evaluateStage3Order(cards).isCorrect, true);
});

test('Stage 3.2: 6 reserve + 2 Xuong -> after 2 throws, requires exactly 4 added to Xuong', () => {
  let balls = createInitialConBalls();
  assert.equal(balls.filter((b) => b.location === 'reserve').length, GAME_CONSTANTS.RESERVE_CON_COUNT);
  assert.equal(balls.filter((b) => b.location === 'xuong').length, GAME_CONSTANTS.AUTO_THROWN_CON);

  // Simulate 2 auto-throws -> xuong becomes 0
  balls = balls.map((b) => (b.location === 'xuong' ? { ...b, location: 'thrown' } : b));
  assert.equal(balls.filter((b) => b.location === 'xuong').length, 0);

  // Add 3 -> wrong
  let movedCount = 0;
  balls = balls.map((b) => {
    if (b.location === 'reserve' && movedCount < 3) {
      movedCount++;
      return { ...b, location: 'xuong' };
    }
    return b;
  });
  const err3 = evaluateStage3ConBalls(balls);
  assert.equal(err3.isCorrect, false);
  assert.equal(
    err3.feedbackText,
    'Mình được tung 6 lần, đã tung 2 lần rồi. Mình còn được tung mấy lần nữa? Bạn sửa lại số quả còn đã lấy nhé!',
  );

  // Add 5 -> wrong (not capped at 4)
  movedCount = 0;
  balls = balls.map((b) => {
    if (b.location === 'thrown') return b;
    if (movedCount < 5) {
      movedCount++;
      return { ...b, location: 'xuong' };
    }
    return { ...b, location: 'reserve' };
  });
  assert.equal(evaluateStage3ConBalls(balls).isCorrect, false);

  // Exactly 4 beside Xuong, 2 remaining in reserve -> correct!
  movedCount = 0;
  balls = balls.map((b) => {
    if (b.location === 'thrown') return b;
    if (movedCount < 4) {
      movedCount++;
      return { ...b, location: 'xuong' };
    }
    return { ...b, location: 'reserve' };
  });
  assert.equal(balls.filter((b) => b.location === 'xuong').length, 4);
  assert.equal(balls.filter((b) => b.location === 'reserve').length, 2);
  assert.equal(evaluateStage3ConBalls(balls).isCorrect, true);
});

test('Panorama: tracks independent area completion in any order and triggers final return only after all 3', () => {
  let completed = createInitialCompletedAreas();
  assert.equal(countCompletedAreas(completed), 0);
  assert.equal(areAllAreasCompleted(completed), false);
  assert.equal(canSelectArea(completed, 'tung-con'), true);

  // Student picks Sân tung còn first
  completed = markAreaCompleted(completed, 'tung-con');
  assert.equal(countCompletedAreas(completed), 1);
  assert.equal(canSelectArea(completed, 'tung-con'), false);
  assert.equal(canSelectArea(completed, 'khan-pieu'), true);
  assert.equal(getAreaReturnPrompt(completed).buttonLabel, 'Đi chơi tiếp');

  // Student picks Gian hàng bánh giầy second
  completed = markAreaCompleted(completed, 'banh-giay');
  assert.equal(countCompletedAreas(completed), 2);
  assert.equal(areAllAreasCompleted(completed), false);
  assert.equal(getAreaReturnPrompt(completed).buttonLabel, 'Đi chơi tiếp');

  // Student picks Gian hàng khăn piêu last -> all 3 completed
  completed = markAreaCompleted(completed, 'khan-pieu');
  assert.equal(countCompletedAreas(completed), 3);
  assert.equal(areAllAreasCompleted(completed), true);
  const finalPrompt = getAreaReturnPrompt(completed);
  assert.equal(finalPrompt.buttonLabel, 'Về lễ hội');
  assert.equal(finalPrompt.isFinal, true);
});

test('Festival script leads from Hoa Ban to festival before invite, keeps AREA_TOUR task-free, and uses exact stage entry lines', () => {
  // 1. Hoa Ban intro leads before invite
  assert.equal(
    VOICE_SCRIPTS.FESTIVAL_INTRO[0].text,
    'Chào bạn! Bạn nhìn những bông hoa trắng kia kìa! Đó là hoa ban đấy!',
  );
  assert.equal(VOICE_SCRIPTS.FESTIVAL_INTRO[0].highlightCue, 'hoa-ban');
  assert.equal(VOICE_SCRIPTS.FESTIVAL_INTRO[1].highlightCue, 'hoa-ban');
  assert.equal(VOICE_SCRIPTS.FESTIVAL_INTRO[2].highlightCue, undefined);
  assert.match(VOICE_SCRIPTS.FESTIVAL_INTRO[2].text, /Bạn đi chơi hội cùng mình nhé!/);

  // 2. Area tour introduces activities without Math tasks
  assert.equal(VOICE_SCRIPTS.AREA_TOUR.length, 3);
  for (const clip of VOICE_SCRIPTS.AREA_TOUR) {
    assert.doesNotMatch(clip.text, /treo khăn|lá chuối|thẻ|bày bánh|6 lần/i);
  }
  assert.equal(VOICE_SCRIPTS.AREA_TOUR[0].highlightCue, 'area-khan-pieu');
  assert.equal(VOICE_SCRIPTS.AREA_TOUR[1].highlightCue, 'area-banh-giay');
  assert.equal(VOICE_SCRIPTS.AREA_TOUR[2].highlightCue, 'area-tung-con');

  // 3. Stage entry greetings match spec
  assert.match(VOICE_SCRIPTS.STAGE_1_INTRO[0].text, /Đến gian hàng khăn piêu rồi!/);
  assert.match(VOICE_SCRIPTS.STAGE_2_1_INTRO[0].text, /Đến gian hàng bánh giầy rồi!/);
  assert.match(VOICE_SCRIPTS.STAGE_3_1_INTRO[0].text, /Đến sân tung còn rồi!/);

  // 4. Stage 3.2 exact subtraction prompt without removed sentences
  assert.equal(
    VOICE_SCRIPTS.STAGE_3_2_START[0].text,
    'Mình được tung còn 6 lần. Bạn xem mình chơi nhé!',
  );
  assert.equal(
    VOICE_SCRIPTS.STAGE_3_2_ASK[0].text,
    'Mình được tung 6 lần, đã tung 2 lần rồi. Mình còn được tung mấy lần nữa nhỉ?',
  );
  assert.equal(
    VOICE_SCRIPTS.STAGE_3_2_ASK[1].text,
    'Bạn lấy thêm quả còn để mình chơi tiếp nhé!',
  );

  // 5. Never use "vừa đủ", "mỗi lần tung cần một quả còn", or "mỗi chỗ 2 lần"
  const allTexts = [
    ...Object.values(VOICE_SCRIPTS).flatMap((clips) => clips.map((c) => c.text)),
    ...Object.values(FEEDBACK_MESSAGES),
  ];
  for (const text of allTexts) {
    assert.equal(text.toLowerCase().includes('vừa đủ'), false);
    assert.equal(text.toLowerCase().includes('mỗi lần tung cần một quả còn'), false);
    assert.equal(text.toLowerCase().includes('mỗi chỗ 2 lần'), false);
  }
});

