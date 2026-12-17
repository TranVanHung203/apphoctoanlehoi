import type { GameStageId, MathObjectiveId } from './types';

export type HighlightCueId =
  | 'hoa-ban'
  | 'area-khan-pieu'
  | 'area-am-thuc'
  | 'area-tung-con'
  | 'slots'
  | 'scarf-basket'
  | 'source-baskets'
  | 'ring'
  | 'con-basket'
  | 'con-direction';

export interface TimedCueSegment {
  cue: HighlightCueId;
  startRatio: number;
  endRatio: number;
}

export interface VoiceClip {
  id: string;
  text: string;
  /** Optional visual cue synchronized with this clip */
  highlightCue?: HighlightCueId;
  /** Optional window [startRatio, endRatio] inside clip playback to trigger a transient highlight cue */
  timedCue?: TimedCueSegment;
  /** Optional sequence of windows inside clip playback to highlight different objects in sync */
  timedCues?: TimedCueSegment[];
}

export const STAGE_PROGRESS: Record<GameStageId, { title: string }> = {
  PANORAMA: { title: 'Lễ hội Hoa Ban' },
  STAGE_1_THO_CAM: { title: 'Gian hàng khăn piêu' },
  STAGE_2_1_CHON_GIO: { title: 'Gian hàng ẩm thực Thái' },
  STAGE_2_2_XEP_GIO: { title: 'Gian hàng ẩm thực Thái' },
  STAGE_2_3_GOM_COM: { title: 'Gian hàng ẩm thực Thái' },
  STAGE_2_4_CHIA_COM: { title: 'Gian hàng ẩm thực Thái' },
  STAGE_3_1_CHUAN_BI: { title: 'Sân tung còn' },
  STAGE_3_2_NHAT_CON: { title: 'Sân tung còn' },
};

export const OBJECTIVE_METADATA: Record<
  MathObjectiveId,
  { area: 'khan-pieu' | 'am-thuc' | 'tung-con'; beat: number; lessonName: string }
> = {
  'kp-1': { area: 'khan-pieu', beat: 1, lessonName: 'Các số đến 10' },
  'kp-2': { area: 'khan-pieu', beat: 2, lessonName: 'Nhiều hơn, ít hơn, bằng nhau' },
  'at-1': { area: 'am-thuc', beat: 1, lessonName: 'Số 0' },
  'at-2': { area: 'am-thuc', beat: 2, lessonName: 'So sánh và xếp thứ tự số đến 10' },
  'at-3': { area: 'am-thuc', beat: 3, lessonName: 'Phép cộng đến 10' },
  'at-4': { area: 'am-thuc', beat: 4, lessonName: 'Tách và gộp số' },
  'tc-1': { area: 'tung-con', beat: 1, lessonName: 'Phép trừ đến 10' },
  'tc-2': { area: 'tung-con', beat: 2, lessonName: 'Bảng cộng và bảng trừ' },
};

export const GOAL_RECAP_VOICES: Record<MathObjectiveId, VoiceClip> = {
  'kp-1': {
    id: 'goal-kp-1',
    text: 'Bạn vừa vận dụng kiến thức về các số đến mười để lấy đúng số khăn cần treo đấy!',
  },
  'kp-2': {
    id: 'goal-kp-2',
    text: 'Bạn vừa vận dụng kiến thức về nhiều hơn, ít hơn, bằng nhau để chọn khung có số ô bằng số khăn đấy!',
  },
  'at-1': {
    id: 'goal-at-1',
    text: 'Bạn vừa vận dụng kiến thức về số không để chọn giỏ chưa có cơm lam.',
  },
  'at-2': {
    id: 'goal-at-2',
    text: 'Bạn vừa vận dụng kiến thức về so sánh và xếp thứ tự số đến mười để xếp các phần cơm lam theo các số từ bé đến lớn.',
  },
  'at-3': {
    id: 'goal-at-3',
    text: 'Bạn vừa vận dụng kiến thức về phép cộng đến mười để tính tổng số ống cơm lam ở hai giỏ và gom chúng lại.',
  },
  'at-4': {
    id: 'goal-at-4',
    text: 'Bạn vừa vận dụng kiến thức về tách và gộp số để chia năm ống cơm lam thành hai phần: một ống và bốn ống.',
  },
  'tc-1': {
    id: 'goal-tc-1',
    text: 'Bạn vừa vận dụng kiến thức về phép trừ đến mười để chuẩn bị số quả mình cần tung đấy!',
  },
  'tc-2': {
    id: 'goal-tc-2',
    text: 'Bạn vừa vận dụng kiến thức về bảng cộng và bảng trừ để chuẩn bị những quả còn mình cần đấy!',
  },
};

export const VOICE_SCRIPTS: Record<string, VoiceClip[]> = {
  // Màn mở đầu – Giới thiệu Lễ hội Hoa Ban
  FESTIVAL_INTRO: [
    {
      id: 'fest-1',
      text: 'Chào bạn! Bạn nhìn những bông hoa trắng kia kìa! Đó là hoa ban đấy!',
      highlightCue: 'hoa-ban',
    },
    {
      id: 'fest-2',
      text: 'Mỗi mùa xuân, hoa ban lại nở trắng núi đồi quê mình. Mọi người cùng đến Lễ hội Hoa Ban để ngắm hoa, ca hát và vui chơi.',
      highlightCue: 'hoa-ban',
    },
    {
      id: 'fest-3',
      text: 'Ở lễ hội có nhiều điều thú vị lắm. Bạn đi chơi hội cùng mình nhé!',
    },
  ],

  // Giới thiệu ba khu vực trải nghiệm trên cùng toàn cảnh (không giao nhiệm vụ Toán)
  AREA_TOUR: [
    {
      id: 'tour-khan',
      text: 'Đây là gian hàng khăn piêu của dân tộc mình. Mọi người thường ghé vào xem những chiếc khăn có hoa văn đẹp.',
      highlightCue: 'area-khan-pieu',
    },
    {
      id: 'tour-am-thuc',
      text: 'Đi hội còn có nhiều món ngon nữa đấy! Mọi người ghé gian hàng này để xem và thưởng thức các món ăn truyền thống của dân tộc mình, như cơm lam.',
      highlightCue: 'area-am-thuc',
    },
    {
      id: 'tour-con',
      text: 'Còn ở sân hội kia có trò tung còn. Người chơi sẽ tung quả còn qua chiếc vòng trên cao.',
      highlightCue: 'area-tung-con',
    },
  ],

  // Học sinh chọn khu vực muốn chơi
  CHOOSE_AREA_FIRST: [
    {
      id: 'choose-first',
      text: 'Bạn muốn đến đâu trước? Chạm vào nơi bạn muốn đến nhé!',
    },
  ],
  CHOOSE_AREA_NEXT: [
    {
      id: 'choose-next',
      text: 'Chúng mình đi đâu tiếp theo nhỉ? Bạn chọn nơi bạn muốn đến nhé!',
    },
  ],

  // Lời mời chuyển tiếp sau khi hoàn thành khu vực
  GO_NEXT_AREA_PROMPT: [
    {
      id: 'go-next-area',
      text: 'Chúng mình cùng đi khám phá tiếp nhé!',
    },
  ],
  RETURN_FESTIVAL_PROMPT: [
    {
      id: 'return-festival',
      text: 'Chúng mình về xem lại lễ hội nhé!',
    },
  ],

  // Màn 1 – Cùng Xương treo khăn piêu (Nhịp 1 + Nhịp 2)
  STAGE_1_1_PREP: [
    {
      id: 's11-prep-4',
      text: 'Những chiếc khăn piêu này có hoa văn đẹp quá! Mình muốn treo bốn chiếc lên để ngắm cho rõ. Bạn chọn bốn chiếc khăn mà bạn thích rồi đặt vào giỏ này nhé!',
      timedCue: {
        cue: 'scarf-basket',
        startRatio: 0.72,
        endRatio: 0.98,
      },
    },
  ],
  STAGE_1_2_INTRO: [
    {
      id: 's12-intro',
      text: 'Khăn đã chuẩn bị xong rồi! Chúng mình tìm khung để treo hết những chiếc khăn này nhé!',
    },
  ],
  STAGE_1_2_CHOOSE_FRAME: [
    {
      id: 's12-slots',
      text: 'Mỗi ô treo một chiếc khăn.',
      highlightCue: 'slots',
    },
    {
      id: 's12-choose',
      text: 'Bạn chọn khung có số ô bằng số khăn mình đã chuẩn bị nhé!',
    },
  ],
  STAGE_1_2_GUIDE_HANG: [
    {
      id: 's12-guide',
      text: 'Bạn lấy những chiếc khăn trong giỏ treo lên khung này nhé!',
    },
  ],

  // Màn 2 – Cùng Xương khám phá ẩm thực dân tộc Thái (Cơm lam, 4 Nhịp)
  STAGE_2_1_INTRO: [
    {
      id: 's21-1',
      text: 'Đến gian hàng ẩm thực rồi! Hôm nay mình muốn thưởng thức cơm lam.',
    },
    {
      id: 's21-2',
      text: 'Số ghi trước mỗi giỏ cho biết trong giỏ có bao nhiêu ống cơm lam.',
    },
    {
      id: 's21-3',
      text: 'Mình muốn chuẩn bị một giỏ để đựng cơm lam. Bạn tìm chiếc giỏ chưa có cơm lam nhé!',
    },
  ],
  STAGE_2_2_INTRO: [
    {
      id: 's22-task',
      text: 'Các giỏ có số ống cơm lam khác nhau. Bạn nhìn các số trên giỏ rồi xếp từ bé đến lớn để mình dễ chọn hai phần ít ống nhất nhé!',
    },
  ],
  STAGE_2_3_ASK_TOTAL: [
    {
      id: 's23-lead',
      text: 'Cơm lam là cơm được nấu trong ống tre đấy! Mình muốn gom hai phần cơm lam này vào giỏ để chia phần ăn và phần mang về.',
      highlightCue: 'source-baskets',
    },
    {
      id: 's23-question',
      text: 'Giỏ này có hai ống cơm lam, giỏ kia có ba ống. Cả hai giỏ có tất cả bao nhiêu ống cơm lam? Bạn chọn số đúng nhé!',
    },
  ],
  STAGE_2_3_MERGE_TASK: [
    {
      id: 's23-merge',
      text: 'Bạn giúp mình gom hết cơm lam ở hai giỏ này vào giỏ đựng nhé!',
    },
  ],
  STAGE_2_4_INTRO: [
    {
      id: 's24-task',
      text: 'Mình muốn chia cơm lam thành hai phần. Bạn đặt một ống ra đĩa để ăn và cất bốn ống vào túi để mang về nhé!',
    },
  ],
  STAGE_2_4_CONFIRM: [
    {
      id: 's24-confirm',
      text: 'Cơm lam đã được chia xong rồi! Mình có một phần để ăn và một phần mang về.',
    },
  ],

  // Màn 3 – Cùng Xương chơi tung còn (Nhịp 1, Nhịp 2 & Thu nhặt)
  STAGE_3_1_INTRO: [
    {
      id: 's31-intro',
      text: 'Đến sân tung còn rồi! Mình sẽ tung những quả còn qua chiếc vòng trên cao. Bạn giúp mình chuẩn bị quả còn nhé!',
      highlightCue: 'ring',
    },
  ],
  STAGE_3_1_PREP: [
    {
      id: 's31-prep',
      text: 'Mình có chín quả còn. Mình muốn giữ lại năm quả để chơi sau. Bạn lấy những quả mình có thể tung trong lượt này rồi đặt vào giỏ nhé!',
      timedCue: {
        cue: 'con-basket',
        startRatio: 0.65,
        endRatio: 0.98,
      },
    },
  ],
  STAGE_3_2_PREP: [
    {
      id: 's32-prep',
      text: 'Mình muốn tung hai quả để tập, rồi tung thêm hai quả nữa. Trong giỏ đã có một quả rồi. Bạn lấy thêm những quả mình cần cho cả hai lượt nhé!',
      timedCue: {
        cue: 'con-basket',
        startRatio: 0.36,
        endRatio: 0.62,
      },
    },
  ],
  STAGE_3_COLLECT_PROMPT: [
    {
      id: 's3-collect',
      text: 'Chơi vui quá! Bạn giúp mình nhặt lại những quả còn rồi cất vào giỏ để mang về nhé!',
      timedCue: {
        cue: 'con-basket',
        startRatio: 0.55,
        endRatio: 0.92,
      },
    },
  ],
  STAGE_3_ENDING: [
    {
      id: 's3-ending',
      text: 'Cảm ơn bạn đã giúp mình chuẩn bị và thu nhặt quả còn nhé!',
    },
  ],

  // Kết thúc bài vận dụng ngay tại màn toàn cảnh
  ENDING: [
    {
      id: 'end-1',
      text: 'Hôm nay chúng mình đã cùng treo khăn piêu, tìm hiểu cơm lam và chơi tung còn. Đi chơi hội cùng bạn thật vui! Hẹn gặp lại bạn nhé!',
    },
  ],
};

export function getStage1PrepVoice(targetCount: 4 | 6): VoiceClip[] {
  const word = targetCount === 4 ? 'bốn' : 'sáu';
  return [
    {
      id: `s11-prep-${targetCount}`,
      text: `Những chiếc khăn piêu này có hoa văn đẹp quá! Mình muốn treo ${word} chiếc lên để ngắm cho rõ. Bạn chọn ${word} chiếc khăn mà bạn thích rồi đặt vào giỏ này nhé!`,
      timedCue: {
        cue: 'scarf-basket',
        startRatio: 0.72,
        endRatio: 0.98,
      },
    },
  ];
}

export const FEEDBACK_MESSAGES = {
  STAGE_1_1_TOO_FEW_4:
    'Mình muốn treo bốn chiếc khăn. Bạn đếm lại những chiếc khăn đã chọn rồi lấy thêm nhé!',
  STAGE_1_1_TOO_MANY_4:
    'Mình muốn treo bốn chiếc khăn thôi. Bạn đếm lại rồi cất bớt khăn nhé!',
  STAGE_1_1_TOO_FEW_6:
    'Mình muốn treo sáu chiếc khăn. Bạn đếm lại những chiếc khăn đã chọn rồi lấy thêm nhé!',
  STAGE_1_1_TOO_MANY_6:
    'Mình muốn treo sáu chiếc khăn thôi. Bạn đếm lại rồi cất bớt khăn nhé!',
  STAGE_1_2_NO_RACK: 'Bạn chọn khung có số ô bằng số khăn mình đã chuẩn bị nhé!',
  STAGE_1_2_RACK_LESS: 'Vẫn còn khăn chưa được treo. Số ô ít hơn số khăn. Bạn thử chọn lại nhé!',
  STAGE_1_2_RACK_MORE: 'Khăn đã treo hết nhưng vẫn còn ô chưa có khăn. Số ô nhiều hơn số khăn. Bạn thử chọn lại nhé!',
  STAGE_1_2_UNFINISHED: 'Vẫn còn khăn trong giỏ. Bạn treo tiếp nhé!',
  STAGE_2_1_WRONG: 'Giỏ này vẫn có cơm lam. Bạn thử tìm chiếc giỏ chưa có cơm lam nhé!',
  STAGE_2_2_WRONG_ORDER: 'Bạn nhìn các số trên giỏ rồi xếp lại từ bé đến lớn nhé!',
  STAGE_2_3_WRONG_SUM: 'Bạn xem lại cả hai phần cơm lam nhé!',
  STAGE_2_3_UNFINISHED: 'Bạn gom hết cơm lam ở cả hai giỏ này nhé!',
  STAGE_2_4_REMAINING_BASKET: 'Vẫn còn cơm lam trong giỏ. Bạn chia hết vào đĩa và túi nhé!',
  STAGE_2_4_WRONG: 'Bạn xem đĩa đã có một ống và túi đã có bốn ống chưa nhé!',
  STAGE_3_1_TOO_FEW_BASKET:
    'Mình muốn giữ lại năm quả thôi. Bạn xem lại những quả trên mặt đất rồi lấy thêm nhé!',
  STAGE_3_1_TOO_MANY_BASKET:
    'Mình muốn giữ lại năm quả để chơi sau. Bạn đặt bớt quả còn trở lại mặt đất nhé!',
  STAGE_3_2_WRONG_PREP:
    'Mình muốn tung hai quả rồi tung thêm hai quả nữa. Bạn xem lại số quả trong giỏ nhé!',
  STAGE_3_COLLECT_REMAINING:
    'Vẫn còn quả còn trên sân. Bạn nhặt hết rồi cất vào giỏ để mang về nhé!',
  STAGE_3_COLLECT_FAR_ONLY:
    'Vẫn còn quả còn ở bên kia cây nêu. Bạn sang bên kia nhặt thêm rồi cất vào giỏ nhé!',
  STAGE_3_COLLECT_NEAR_ONLY:
    'Vẫn còn quả còn ở bên này sân. Bạn quay lại nhặt hết vào giỏ nhé!',
};
