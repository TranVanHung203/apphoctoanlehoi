import React from 'react';
import { Check } from 'lucide-react';
import { IntroPanoramaBg } from '../art/FestivalBackgrounds';
import { XuongCharacter } from '../art/CulturalItems';
import type { AreaId, CompletedAreas } from '../../game/types';

interface IntroStageProps {
  completedAreas: CompletedAreas;
  canSelectAreas: boolean;
  highlightHoaBan: boolean;
  highlightedAreas: Record<AreaId, boolean>;
  isEnding: boolean;
  isSpeaking?: boolean;
  onSelectArea: (area: AreaId) => void;
  onReplayVoice: () => void;
}

const AREA_HIT_ZONES: Array<{
  id: AreaId;
  label: string;
  doneLabel: string;
  className: string;
  badgeClass: string;
}> = [
  {
    id: 'khan-pieu',
    label: 'Gian hàng khăn piêu',
    doneLabel: 'Gian hàng khăn piêu đã hoàn thành',
    className: 'left-[3.5%] top-[41%] w-[23.5%] h-[31%]',
    badgeClass: 'top-1 right-2',
  },
  {
    id: 'am-thuc',
    label: 'Ẩm thực Thái',
    doneLabel: 'Ẩm thực Thái đã hoàn thành',
    className: 'left-[29.8%] top-[40%] w-[24%] h-[31%]',
    badgeClass: 'top-1 right-2',
  },
  {
    id: 'tung-con',
    label: 'Sân tung còn',
    doneLabel: 'Sân tung còn đã hoàn thành',
    className: 'left-[57%] top-[28.5%] w-[23%] h-[44%]',
    badgeClass: 'top-8 right-12',
  },
];

export const IntroStage: React.FC<IntroStageProps> = ({
  completedAreas,
  canSelectAreas,
  highlightHoaBan,
  highlightedAreas,
  isEnding,
  isSpeaking = false,
  onSelectArea,
  onReplayVoice,
}) => {
  return (
    <div className="relative w-full h-full overflow-hidden">
      {/* Layer 1: Unified Panorama Background */}
      <div className="absolute inset-0 z-0">
        <IntroPanoramaBg
          highlightHoaBan={highlightHoaBan}
          highlightedAreas={highlightedAreas}
          completedAreas={completedAreas}
        />
      </div>

      {/* Layer 2: Direct Interactive Area Hit Zones overlaid invisibly on the 3 festival spots */}
      <div className="pointer-events-none absolute inset-0 z-20">
        {AREA_HIT_ZONES.map((zone) => {
          const isCompleted = completedAreas[zone.id];
          const isSelectable = canSelectAreas && !isCompleted;
          return (
            <button
              key={zone.id}
              type="button"
              data-testid={`area-${zone.id}`}
              data-completed={isCompleted ? 'true' : 'false'}
              disabled={!isSelectable}
              onClick={() => {
                if (isSelectable) onSelectArea(zone.id);
              }}
              aria-label={isCompleted ? zone.doneLabel : zone.label}
              className={`pointer-events-auto absolute ${zone.className} rounded-3xl transition-transform duration-200 focus-visible:outline-sky-500 ${
                isSelectable
                  ? 'cursor-pointer hover:scale-[1.03] active:scale-[0.99]'
                  : 'cursor-default'
              }`}
            >
              {isCompleted && (
                <span
                  data-testid={`check-${zone.id}`}
                  className={`absolute ${zone.badgeClass} w-9 h-9 sm:w-11 sm:h-11 rounded-full bg-emerald-500 border-[3px] border-white text-white shadow-lg flex items-center justify-center animate-gentle-pop`}
                  aria-hidden="true"
                >
                  <Check className="w-5 h-5 sm:w-6 sm:h-6 stroke-[3.2]" />
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Layer 3: Xương in foreground right, clear of all 3 interactive areas and bottom-right action button */}
      <div className="absolute bottom-[10.5%] right-[2.5%] w-[16.5%] max-w-[190px] h-[44%] z-20">
        <XuongCharacter
          className="w-full h-full"
          pose={isEnding ? 'celebrate' : !canSelectAreas || isSpeaking ? 'welcome' : 'idle'}
          celebrate={isEnding}
          isSpeaking={isSpeaking}
          onClick={onReplayVoice}
        />
      </div>

      {/* Subtle ambient Hoa Ban petals */}
      <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden" aria-hidden="true">
        {[
          { left: '14%', top: '16%', delay: '0s' },
          { left: '78%', top: '18%', delay: '1.1s' },
          { left: '48%', top: '12%', delay: '2.2s' },
        ].map((p, idx) => (
          <div
            key={idx}
            className="absolute w-3 h-3 rounded-full bg-white/90 border border-pink-200 shadow-sm"
            style={{
              left: p.left,
              top: p.top,
              animation: `petalDrift 4.2s ease-in-out ${p.delay} infinite`,
            }}
          />
        ))}
      </div>
    </div>
  );
};
