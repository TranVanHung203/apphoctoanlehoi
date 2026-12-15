import type { GameStageId } from './types';

export type HighlightCueId =
  | 'hoa-ban'
  | 'area-khan-pieu'
  | 'area-banh-giay'
  | 'area-tung-con'
  | 'slots'
  | 'met'
  | 'ring'
  | 'baseline'
  | 'con-zone';

export interface VoiceClip {
  id: string;
  text: string;
  /** Optional visual cue synchronized with this clip */
  highlightCue?: HighlightCueId;
  /** Optional window [startRatio, endRatio] inside clip playback to trigger a transient highlight cue */
  timedCue?: {
    cue: HighlightCueId;
    startRatio: number;
    endRatio: number;
  };
}

export const STAGE_PROGRESS: Record<GameStageId, { title: string }> = {
  PANORAMA: { title: 'Lễ hội Hoa Ban' },
  STAGE_1_THO_CAM: { title: 'Gian hàng khăn piêu' },
  STAGE_2_1_MET_TRONG: { title: 'Gian hàng bánh giầy' },
  STAGE_2_2_LA_CHUOI: { title: 'Gian hàng bánh giầy' },
  STAGE_2_3_CHIA_BANH: { title: 'Gian hàng bánh giầy' },
  STAGE_3_1_SAP_XEP: { title: 'Sân tung còn' },
  STAGE_3_2_TUNG_CON: { title: 'Sân tung còn' },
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

  // Giới thiệu ba khu vực trải nghiệm trên cùng toàn cảnh (chỉ giới thiệu hoạt động, chưa giao nhiệm vụ)
  AREA_TOUR: [
    {
      id: 'tour-khan',
      text: 'Đây là gian hàng khăn piêu của dân tộc mình. Mọi người thường ghé vào xem những chiếc khăn có hoa văn đẹp.',
      highlightCue: 'area-khan-pieu',
    },
    {
      id: 'tour-banh',
      text: 'Đi hội còn có nhiều món ngon nữa đấy! Mọi người ghé gian hàng này để ăn bánh giầy.',
      highlightCue: 'area-banh-giay',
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

  // Nút quay lại toàn cảnh sau khi hoàn thành khu vực
  GO_NEXT_AREA_PROMPT: [
    {
      id: 'go-next-area',
      text: 'Chúng mình đi chơi tiếp nhé!',
    },
  ],
  RETURN_FESTIVAL_PROMPT: [
    {
      id: 'return-festival',
      text: 'Chúng mình về xem lại lễ hội nhé!',
    },
  ],

  // Màn 1 – Cùng Xương treo khăn piêu
  STAGE_1_INTRO: [
    {
      id: 's1-1',
      text: 'Đến gian hàng khăn piêu rồi! Bạn nhìn những hoa văn trên khăn kìa!',
    },
    {
      id: 's1-2',
      text: 'Bạn giúp mình treo khăn lên để mọi người nhìn rõ hoa văn nhé!',
    },
  ],
  STAGE_1_CHOOSE_FRAME: [
    {
      id: 's1-3',
      text: 'Mỗi ô treo một chiếc khăn.',
      highlightCue: 'slots',
    },
    {
      id: 's1-4',
      text: 'Bạn chọn khung có số ô bằng số khăn nhé!',
    },
  ],
  STAGE_1_GUIDE_HANG: [
    {
      id: 's1-guide',
      text: 'Bạn kéo từng chiếc khăn lên khung nhé!',
    },
  ],
  STAGE_1_SUCCESS: [
    {
      id: 's1-ok-1',
      text: 'Đẹp quá! Số ô bằng số khăn. Khăn nào cũng được treo lên rồi!',
    },
  ],

  // Màn 2 – Trải nghiệm bánh giầy
  STAGE_2_1_INTRO: [
    {
      id: 's21-1',
      text: 'Đến gian hàng bánh giầy rồi! Chúng mình cùng thử bày bánh nhé!',
    },
    {
      id: 's21-2',
      text: 'Số ghi trước mỗi mẹt cho biết trong mẹt có bao nhiêu chiếc bánh.',
    },
    {
      id: 's21-3',
      text: 'Mình cần một chiếc mẹt để bày bánh. Bạn chạm vào chiếc mẹt chưa có bánh nhé!',
    },
  ],
  STAGE_2_1_SUCCESS: [
    {
      id: 's21-ok-1',
      text: 'Đúng rồi! Trong mẹt không có chiếc bánh nào. Chúng mình dùng mẹt này để bày bánh nhé!',
    },
  ],
  STAGE_2_2_INTRO: [
    {
      id: 's22-1',
      text: 'Bánh giầy được làm từ gạo nếp đấy! Mình muốn bày hết bánh ở hai đĩa lên mẹt này.',
      highlightCue: 'met',
    },
    {
      id: 's22-2',
      text: 'Cả hai đĩa có tất cả bao nhiêu chiếc bánh nhỉ?',
    },
    {
      id: 's22-3',
      text: 'Mỗi chiếc bánh cần một miếng lá chuối. Bạn kéo vừa đủ lá chuối vào mẹt để lót hết số bánh nhé!',
    },
  ],
  STAGE_2_2_SUCCESS: [
    {
      id: 's22-ok-1',
      text: 'Mỗi chiếc bánh đều có một miếng lá chuối bên dưới rồi. Trông ngon quá!',
    },
  ],
  STAGE_2_3_INTRO: [
    {
      id: 's23-1',
      text: 'Bạn kéo 5 chiếc bánh vào đĩa để chúng mình ăn nhé!',
    },
    {
      id: 's23-2',
      text: 'Những chiếc bánh còn lại, bạn kéo vào hộp để mình đậy nắp.',
    },
  ],
  STAGE_2_3_SUCCESS: [
    {
      id: 's23-ok-1',
      text: 'Bánh đã bày xong rồi! Hộp bánh cũng được đậy nắp để bánh không bị bụi. Cảm ơn bạn nhé!',
    },
  ],

  // Màn 3 – Cùng Xương chơi tung còn
  STAGE_3_1_INTRO: [
    {
      id: 's31-1',
      text: 'Đến sân tung còn rồi! Mình sẽ thử tung quả còn qua chiếc vòng trên cao nhé!',
      highlightCue: 'ring',
    },
  ],
  STAGE_3_1_TASK: [
    {
      id: 's31-task',
      text: 'Mình có ba quả còn để chơi trước, mỗi quả có một số riêng. Bạn giúp mình xếp ba quả còn thành một hàng ở đây, từ số bé đến số lớn, để mình tung lần lượt nhé!',
      timedCue: {
        cue: 'con-zone',
        startRatio: 0.54,
        endRatio: 0.82,
      },
    },
  ],
  STAGE_3_1_THROW_START: [
    {
      id: 's31-ok-throw',
      text: 'Cảm ơn bạn! Bây giờ mình sẽ lấy từng quả còn để tung nhé!',
    },
  ],
  STAGE_3_2_ASK: [
    {
      id: 's32-ask',
      text: 'Mình được tung tất cả sáu quả còn. Mình đã tung ba quả rồi. Mình được tung thêm mấy quả nữa nhỉ? Bạn lấy vừa đủ quả còn cho mình chơi tiếp nhé!',
      timedCue: {
        cue: 'con-zone',
        startRatio: 0.66,
        endRatio: 0.98,
      },
    },
  ],
  STAGE_3_2_PLACE_HINT: [
    {
      id: 's32-hint',
      text: 'Bạn kéo quả còn vào chỗ này nhé!',
      highlightCue: 'con-zone',
    },
  ],
  STAGE_3_2_THROW_START: [
    {
      id: 's32-ok-throw',
      text: 'Đủ rồi! Mình chơi tiếp nhé!',
    },
  ],
  STAGE_3_SUCCESS: [
    {
      id: 's3-ok-1',
      text: 'Chơi tung còn vui quá! Cảm ơn bạn đã giúp mình chuẩn bị quả còn nhé!',
    },
  ],

  // Kết thúc bài vận dụng ngay tại màn toàn cảnh
  ENDING: [
    {
      id: 'end-1',
      text: 'Hôm nay chúng mình đã cùng treo khăn piêu, bày bánh giầy và chơi tung còn. Đi chơi hội cùng bạn thật vui! Hẹn gặp lại bạn nhé!',
    },
  ],

  // Phần nhắc lại kiến thức – “Cùng Xương nhớ lại”
  RECAP_OPEN: [
    {
      id: 'recap-open',
      text: 'Bạn vừa dùng Toán để giúp mình đấy! Cùng xem lại nhé!',
    },
  ],
  RECAP_KHAN_PIEU: [
    {
      id: 'recap-kp-1',
      text: 'Có bốn chiếc khăn và bốn ô. Mỗi ô treo một chiếc khăn, nên số khăn bằng số ô. Đó là so sánh số lượng!',
    },
  ],
  RECAP_BANH_GIAY: [
    {
      id: 'recap-bg-1',
      text: 'Số không cho biết trong mẹt không có chiếc bánh nào.',
    },
    {
      id: 'recap-bg-2',
      text: 'Hai cộng sáu bằng tám. Có tất cả tám chiếc bánh, nên mình cần tám miếng lá chuối để lót bánh.',
    },
    {
      id: 'recap-bg-3',
      text: 'Tám chiếc bánh được tách thành năm chiếc và ba chiếc. Năm và ba gộp lại thành tám.',
    },
  ],
  RECAP_TUNG_CON: [
    {
      id: 'recap-tc-1',
      text: 'Bạn đã xếp các quả còn từ số bé đến số lớn. Đó là xếp thứ tự các số!',
    },
    {
      id: 'recap-tc-2',
      text: 'Mình được tung sáu quả, đã tung ba quả. Sáu trừ ba bằng ba, nên mình được tung thêm ba quả.',
    },
  ],
};

export const FEEDBACK_MESSAGES = {
  STAGE_1_NO_RACK: 'Bạn chọn khung có số ô bằng số khăn nhé!',
  STAGE_1_RACK_3_UNHUNG: 'Vẫn còn một chiếc khăn chưa được treo. Số ô ít hơn số khăn. Bạn thử chọn lại nhé!',
  STAGE_1_RACK_5: 'Khăn đã treo hết nhưng vẫn còn một ô chưa có khăn. Số ô nhiều hơn số khăn. Bạn thử chọn lại nhé!',
  STAGE_1_UNFINISHED: 'Vẫn còn khăn trên bàn. Bạn treo tiếp nhé!',
  STAGE_2_1_WRONG: 'Mẹt này vẫn có bánh. Bạn thử tìm chiếc mẹt chưa có bánh nhé!',
  STAGE_2_2_WRONG: 'Bạn nhìn lại bánh ở cả hai đĩa nhé! Mỗi chiếc bánh cần một miếng lá chuối.',
  STAGE_2_3_PLATE_NOT_5: 'Bạn xem trên đĩa đã có đúng 5 chiếc bánh chưa nhé!',
  STAGE_2_3_MET_REMAINING: 'Bạn cất hết những chiếc bánh còn lại vào hộp nhé!',
  STAGE_3_1_WRONG: 'Mình muốn tung quả có số bé trước. Bạn xem lại các số nhé!',
  STAGE_3_2_WRONG: 'Mình được tung sáu quả còn và đã tung ba quả rồi. Bạn xem mình được tung thêm mấy quả nữa nhé!',
};
