import test from 'node:test';
import assert from 'node:assert/strict';
import {
  GAME_CONSTANTS,
  areAllAreasCompleted,
  buildAreaRecapCards,
  buildRecapVoiceClips,
  canSelectArea,
  countCompletedAreas,
  createInitialCompletedAreas,
  createInitialConBalls,
  createInitialLeaves,
  createInitialPlatesCakes,
  createInitialScarves,
  createInitialSortBalls,
  createInitialTrays,
  createMetCakesFromLeaves,
  evaluateStage1,
  evaluateStage2Distribution,
  evaluateStage2Leaves,
  evaluateStage2Tray,
  evaluateStage3ConBalls,
  evaluateStage3SortBalls,
  getAreaReturnPrompt,
  markAreaCompleted,
  moveScarfToHook,
  placeSortConBall,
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

test('Stage 3.1: generates 3 distinct random balls in 0..10 (never pre-sorted) and validates ascending order', () => {
  // Check across 40 runs (including explicit boundary RNGs) that values are distinct in 0..10 and never pre-sorted ascending
  const boundaryRngs = [() => 0, () => 0.999999];
  for (let i = 0; i < 40; i++) {
    const rng = i < boundaryRngs.length ? boundaryRngs[i] : Math.random;
    const generated = createInitialSortBalls(rng);
    assert.equal(generated.length, 3);
    const values = generated.map((b) => b.value);
    assert.equal(new Set(values).size, 3);
    for (const v of values) {
      assert.ok(v >= 0 && v <= 10 && Number.isInteger(v));
    }
    assert.equal(values[0] < values[1] && values[1] < values[2], false);
    assert.ok(generated.every((b) => b.location === 'source' && b.slotIndex === null));
  }

  let balls = createInitialSortBalls();
  const sortedAsc = [...balls].sort((a, b) => a.value - b.value);

  // Incomplete placement -> wrong
  balls = placeSortConBall(balls, sortedAsc[0].id, 0);
  assert.equal(evaluateStage3SortBalls(balls).isCorrect, false);

  // Wrong descending/mixed placement -> wrong with exact feedback
  balls = placeSortConBall(balls, sortedAsc[2].id, 1);
  balls = placeSortConBall(balls, sortedAsc[1].id, 2);
  const wrongRes = evaluateStage3SortBalls(balls);
  assert.equal(wrongRes.isCorrect, false);
  assert.equal(wrongRes.feedbackText, 'Mình muốn tung quả có số bé trước. Bạn xem lại các số nhé!');

  // Swap slot 1 and slot 2 -> ascending order -> correct!
  balls = placeSortConBall(balls, sortedAsc[1].id, 1);
  const okRes = evaluateStage3SortBalls(balls);
  assert.equal(okRes.isCorrect, true);
  assert.equal(okRes.feedbackText, 'Cảm ơn bạn! Bây giờ mình sẽ lấy từng quả còn để tung nhé!');
  assert.deepEqual(
    okRes.orderedBalls?.map((b) => b.value),
    sortedAsc.map((b) => b.value),
  );

  // Returning one to source makes it incomplete again
  balls = placeSortConBall(balls, sortedAsc[1].id, null);
  assert.equal(evaluateStage3SortBalls(balls).isCorrect, false);
});

test('Stage 3.2: 5 reserve balls, after 3 throws in Beat 1 requires exactly 3 added (leaving 2 in reserve)', () => {
  let balls = createInitialConBalls();
  assert.equal(balls.filter((b) => b.location === 'reserve').length, GAME_CONSTANTS.RESERVE_CON_COUNT);
  assert.equal(balls.filter((b) => b.location === 'xuong').length, 0);

  // Add 2 -> wrong
  balls = balls.map((b, i) => (i < 2 ? { ...b, location: 'xuong' } : b));
  const err2 = evaluateStage3ConBalls(balls);
  assert.equal(err2.isCorrect, false);
  assert.equal(
    err2.feedbackText,
    'Mình được tung sáu quả còn và đã tung ba quả rồi. Bạn xem mình được tung thêm mấy quả nữa nhé!',
  );

  // Add all 5 -> wrong (not capped at 3!)
  balls = balls.map((b) => ({ ...b, location: 'xuong' }));
  assert.equal(evaluateStage3ConBalls(balls).isCorrect, false);

  // Exactly 3 added to zone, 2 remaining in reserve -> correct!
  balls = balls.map((b, i) => (i < 3 ? { ...b, location: 'xuong' } : { ...b, location: 'reserve' }));
  assert.equal(balls.filter((b) => b.location === 'xuong').length, 3);
  assert.equal(balls.filter((b) => b.location === 'reserve').length, 2);
  const okRes = evaluateStage3ConBalls(balls);
  assert.equal(okRes.isCorrect, true);
  assert.equal(okRes.feedbackText, 'Đủ rồi! Mình chơi tiếp nhé!');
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
  assert.equal(
    VOICE_SCRIPTS.CHOOSE_AREA_NEXT[0].text,
    'Chúng mình đi đâu tiếp theo nhỉ? Bạn chọn nơi bạn muốn đến nhé!',
  );

  // 3. Stage entry greetings match spec
  assert.match(VOICE_SCRIPTS.STAGE_1_INTRO[0].text, /Đến gian hàng khăn piêu rồi!/);
  assert.match(VOICE_SCRIPTS.STAGE_2_1_INTRO[0].text, /Đến gian hàng bánh giầy rồi!/);
  assert.match(VOICE_SCRIPTS.STAGE_3_1_INTRO[0].text, /Đến sân tung còn rồi!/);

  // 4. Stage 2.2 & Stage 3 exact Math questions and task prompts
  assert.deepEqual(
    VOICE_SCRIPTS.STAGE_2_2_INTRO.map((c) => c.text),
    [
      'Bánh giầy được làm từ gạo nếp đấy! Mình muốn bày hết bánh ở hai đĩa lên mẹt này.',
      'Cả hai đĩa có tất cả bao nhiêu chiếc bánh nhỉ?',
      'Mỗi chiếc bánh cần một miếng lá chuối. Bạn kéo vừa đủ lá chuối vào mẹt để lót hết số bánh nhé!',
    ],
  );
  assert.equal(
    VOICE_SCRIPTS.STAGE_3_1_INTRO[0].text,
    'Đến sân tung còn rồi! Mình sẽ thử tung quả còn qua chiếc vòng trên cao nhé!',
  );
  assert.equal(
    VOICE_SCRIPTS.STAGE_3_1_TASK[0].text,
    'Mình có ba quả còn để chơi trước, mỗi quả có một số riêng. Bạn giúp mình xếp ba quả còn thành một hàng ở đây, từ số bé đến số lớn, để mình tung lần lượt nhé!',
  );
  assert.equal(VOICE_SCRIPTS.STAGE_3_1_TASK[0].timedCue?.cue, 'con-zone');
  assert.deepEqual(
    VOICE_SCRIPTS.STAGE_3_2_ASK.map((c) => c.text),
    [
      'Mình được tung tất cả sáu quả còn. Mình đã tung ba quả rồi. Mình được tung thêm mấy quả nữa nhỉ? Bạn lấy vừa đủ quả còn cho mình chơi tiếp nhé!',
    ],
  );
  assert.equal(VOICE_SCRIPTS.STAGE_3_2_ASK[0].timedCue?.cue, 'con-zone');
  assert.equal(
    VOICE_SCRIPTS.STAGE_3_2_PLACE_HINT[0].text,
    'Bạn kéo quả còn vào chỗ này nhé!',
  );
  assert.equal(
    VOICE_SCRIPTS.STAGE_3_SUCCESS[0].text,
    'Chơi tung còn vui quá! Cảm ơn bạn đã giúp mình chuẩn bị quả còn nhé!',
  );

  // 5. Never include outdated Stage 3 phrases or "lần" throw-count units
  const allTexts = [
    ...Object.values(VOICE_SCRIPTS).flatMap((clips) => clips.map((c) => c.text)),
    ...Object.values(FEEDBACK_MESSAGES),
  ];
  for (const text of allTexts) {
    assert.equal(text.toLowerCase().includes('mỗi lần tung cần một quả còn'), false);
    assert.equal(text.toLowerCase().includes('mỗi chỗ 2 lần'), false);
    assert.equal(/\d+\s*lần|mấy\s+lần|sáu\s+lần|ba\s+lần/i.test(text), false);
  }
});

test('Knowledge Recap: builds exact cards, round-specific data, and voice sequences for all 3 areas', () => {
  // Area 1: Khăn piêu -> 1 card preserving exact hung scarf colors
  let scarves = createInitialScarves();
  scarves = moveScarfToHook(scarves, 'scarf-3', 'rack-4', 0);
  scarves = moveScarfToHook(scarves, 'scarf-1', 'rack-4', 1);
  scarves = moveScarfToHook(scarves, 'scarf-4', 'rack-4', 2);
  scarves = moveScarfToHook(scarves, 'scarf-2', 'rack-4', 3);

  const area1Cards = buildAreaRecapCards('khan-pieu', { scarves });
  assert.equal(area1Cards.length, 1);
  assert.equal(area1Cards[0].title, 'So sánh số lượng');
  assert.equal(area1Cards[0].mathSummary, 'Số khăn bằng số ô.');
  assert.deepEqual(area1Cards[0].illustration, {
    kind: 'khan-pieu-equal',
    hungColorIndices: [2, 0, 3, 1],
  });
  assert.deepEqual(
    buildRecapVoiceClips(area1Cards).map((c) => c.text),
    [
      'Bạn vừa dùng Toán để giúp mình đấy! Cùng xem lại nhé!',
      'Có bốn chiếc khăn và bốn ô. Mỗi ô treo một chiếc khăn, nên số khăn bằng số ô. Đó là so sánh số lượng!',
    ],
  );

  // Area 2: Bánh giầy -> 3 cards (Số 0, Phép cộng, Tách và gộp số)
  const area2Cards = buildAreaRecapCards('banh-giay');
  assert.equal(area2Cards.length, 3);
  assert.deepEqual(
    area2Cards.map((c) => [c.title, c.mathSummary]),
    [
      ['Số 0', '0'],
      ['Phép cộng', '2 + 6 = 8'],
      ['Tách và gộp số', '8 gồm 5 và 3'],
    ],
  );
  assert.deepEqual(
    buildRecapVoiceClips(area2Cards, { includeOpening: false }).map((c) => c.text),
    [
      'Số không cho biết trong mẹt không có chiếc bánh nào.',
      'Hai cộng sáu bằng tám. Có tất cả tám chiếc bánh, nên mình cần tám miếng lá chuối để lót bánh.',
      'Tám chiếc bánh được tách thành năm chiếc và ba chiếc. Năm và ba gộp lại thành tám.',
    ],
  );

  // Area 3: Sân tung còn -> 2 cards using dynamic sorted numbers & 6 - 3 = 3
  const customSortBalls = [
    { id: 's1', value: 9, colorVariant: 0, location: 'thrown' as const, slotIndex: 1 as const, homeIndex: 0 as const },
    { id: 's2', value: 4, colorVariant: 1, location: 'thrown' as const, slotIndex: 0 as const, homeIndex: 1 as const },
    { id: 's3', value: 10, colorVariant: 2, location: 'thrown' as const, slotIndex: 2 as const, homeIndex: 2 as const },
  ];
  const conBalls = createInitialConBalls().map((b, i) =>
    i < 3 ? { ...b, location: 'thrown' as const } : b,
  );
  const area3Cards = buildAreaRecapCards('tung-con', { sortBalls: customSortBalls, conBalls });
  assert.equal(area3Cards.length, 2);
  assert.equal(area3Cards[0].title, 'Xếp thứ tự các số');
  assert.equal(area3Cards[0].mathSummary, '4 < 9 < 10');
  assert.equal(area3Cards[1].title, 'Phép trừ');
  assert.equal(area3Cards[1].mathSummary, '6 − 3 = 3');
  assert.deepEqual(
    buildRecapVoiceClips(area3Cards).map((c) => c.text),
    [
      'Bạn vừa dùng Toán để giúp mình đấy! Cùng xem lại nhé!',
      'Bạn đã xếp các quả còn từ số bé đến số lớn. Đó là xếp thứ tự các số!',
      'Mình được tung sáu quả, đã tung ba quả. Sáu trừ ba bằng ba, nên mình được tung thêm ba quả.',
    ],
  );
});


