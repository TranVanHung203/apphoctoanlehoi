import React from 'react';
import { ArrowRight, RotateCcw, Sparkles } from 'lucide-react';
import type { RecapCardData, RecapIllustrationSpec } from '../game/types';
import {
  BAMBOO_FRAME_H,
  BAMBOO_FRAME_PAD_X,
  BAMBOO_FRAME_SLOT_W,
  BambooMetSvg,
  BambooScarfFrameSvg,
  BanhGiaySvg,
  KhanPieuSvg,
  QuaConSvg,
  ServePlateSvg,
  StorageBoxSvg,
} from './art/CulturalItems';

interface KnowledgeRecapBoardProps {
  cards: RecapCardData[];
  revealedCount: number;
  activeCardIndex: number | null;
  isVoiceDone: boolean;
  isSpeaking: boolean;
  continueLabel: 'Đi chơi tiếp' | 'Về lễ hội';
  isFinalArea: boolean;
  onReplay: () => void;
  onContinue: () => void;
}

const MINI_2_COORDS = [
  { x: 38, y: 50 },
  { x: 62, y: 52 },
];

const MINI_6_COORDS = [
  { x: 32, y: 40 },
  { x: 50, y: 36 },
  { x: 68, y: 40 },
  { x: 32, y: 58 },
  { x: 50, y: 62 },
  { x: 68, y: 58 },
];

const MINI_5_COORDS = [
  { x: 34, y: 42 },
  { x: 66, y: 42 },
  { x: 50, y: 51 },
  { x: 36, y: 60 },
  { x: 64, y: 60 },
];

const MINI_8_MET_COORDS = [
  { x: 30, y: 49 },
  { x: 43, y: 45 },
  { x: 57, y: 45 },
  { x: 70, y: 49 },
  { x: 32, y: 62 },
  { x: 44, y: 65 },
  { x: 56, y: 65 },
  { x: 68, y: 62 },
];

const MINI_3_BOX_COORDS = [
  { x: 34, y: 51 },
  { x: 50, y: 53 },
  { x: 66, y: 51 },
];

const RecapIllustration: React.FC<{ spec: RecapIllustrationSpec; singleCard: boolean }> = ({
  spec,
  singleCard,
}) => {
  if (spec.kind === 'khan-pieu-equal') {
    const slotCount = 4;
    const innerW = slotCount * BAMBOO_FRAME_SLOT_W;
    const totalW = innerW + BAMBOO_FRAME_PAD_X * 2;
    return (
      <div className="w-full h-full flex items-center justify-center gap-4 px-2">
        <div
          className="relative h-full max-h-[215px]"
          style={{ aspectRatio: `${totalW} / ${BAMBOO_FRAME_H}` }}
        >
          <BambooScarfFrameSvg slotCount={slotCount} isCompleted className="w-full h-full" />
          <div
            style={{
              left: `${(BAMBOO_FRAME_PAD_X / totalW) * 100}%`,
              width: `${(innerW / totalW) * 100}%`,
              top: `${(18 / BAMBOO_FRAME_H) * 100}%`,
              height: `${(162 / BAMBOO_FRAME_H) * 100}%`,
              gridTemplateColumns: 'repeat(4, minmax(0, 1fr))',
            }}
            className="absolute grid"
          >
            {spec.hungColorIndices.slice(0, 4).map((colorIdx, slotIdx) => (
              <div key={slotIdx} className="flex flex-col items-center justify-start px-0.5">
                <div className="-mt-[6%] w-[88%]">
                  <KhanPieuSvg colorIndex={colorIdx} variant="draped" className="w-full h-auto" />
                </div>
              </div>
            ))}
          </div>
        </div>
        {singleCard && (
          <div className="flex flex-col items-center justify-center gap-1.5 px-4 py-3 rounded-2xl bg-amber-100/80 border-2 border-amber-300 text-amber-950 shadow-sm">
            <span className="font-display text-3xl sm:text-4xl font-extrabold tabular-nums">4 = 4</span>
            <span className="text-xs sm:text-sm font-bold text-amber-800">4 khăn · 4 ô</span>
          </div>
        )}
      </div>
    );
  }

  if (spec.kind === 'banh-giay-zero') {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center gap-1">
        <div className="relative w-[132px] sm:w-[148px]">
          <BambooMetSvg showLid={false} cakeCount={0} className="w-full h-auto" />
        </div>
        <span className="text-xs sm:text-sm font-bold text-amber-900 bg-amber-100/90 border border-amber-300 px-3 py-0.5 rounded-lg">
          Mẹt không có bánh
        </span>
      </div>
    );
  }

  if (spec.kind === 'banh-giay-add') {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center gap-2 px-1">
        <div className="w-full flex items-center justify-center gap-1.5">
          <div className="relative w-[92px] h-[60px] shrink-0">
            <ServePlateSvg className="w-full h-full" />
            {MINI_2_COORDS.map((p, idx) => (
              <div
                key={idx}
                style={{ left: `${p.x}%`, top: `${p.y}%`, transform: 'translate(-50%, -50%)' }}
                className="absolute w-6"
              >
                <BanhGiaySvg className="w-full h-auto" />
              </div>
            ))}
          </div>
          <span className="font-display text-2xl font-extrabold text-amber-900">+</span>
          <div className="relative w-[108px] h-[70px] shrink-0">
            <ServePlateSvg className="w-full h-full" />
            {MINI_6_COORDS.map((p, idx) => (
              <div
                key={idx}
                style={{ left: `${p.x}%`, top: `${p.y}%`, transform: 'translate(-50%, -50%)' }}
                className="absolute w-5.5"
              >
                <BanhGiaySvg className="w-full h-auto" />
              </div>
            ))}
          </div>
        </div>
        <div className="flex items-center justify-center gap-2">
          <span className="font-display text-xl font-extrabold text-amber-900">=</span>
          <div className="relative w-[144px] h-[92px] shrink-0">
            <BambooMetSvg showLid={false} cakeCount={0} className="w-full h-full" />
            {MINI_8_MET_COORDS.map((p, idx) => (
              <div
                key={idx}
                style={{ left: `${p.x}%`, top: `${p.y}%`, transform: 'translate(-50%, -50%)' }}
                className="absolute w-5.5"
              >
                <BanhGiaySvg hasLeaf className="w-full h-auto" />
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (spec.kind === 'banh-giay-split') {
    return (
      <div className="w-full h-full flex items-center justify-center gap-2 px-1">
        <div className="flex flex-col items-center gap-1">
          <div className="relative w-[98px] h-[64px]">
            <ServePlateSvg className="w-full h-full" />
            {MINI_5_COORDS.map((p, idx) => (
              <div
                key={idx}
                style={{ left: `${p.x}%`, top: `${p.y}%`, transform: 'translate(-50%, -50%)' }}
                className="absolute w-6"
              >
                <BanhGiaySvg hasLeaf className="w-full h-auto" />
              </div>
            ))}
          </div>
          <span className="text-xs font-extrabold text-sky-900 bg-sky-100 border border-sky-300 px-2.5 py-0.5 rounded-md tabular-nums">
            Đĩa: {spec.plateCount}
          </span>
        </div>

        <span className="font-display text-base font-extrabold text-amber-800">&amp;</span>

        <div className="flex flex-col items-center gap-1">
          <div className="relative w-[98px] h-[78px]">
            <StorageBoxSvg isClosed={false} className="w-full h-full" />
            {MINI_3_BOX_COORDS.map((p, idx) => (
              <div
                key={idx}
                style={{ left: `${p.x}%`, top: `${p.y}%`, transform: 'translate(-50%, -50%)' }}
                className="absolute w-5"
              >
                <BanhGiaySvg hasLeaf className="w-full h-auto" />
              </div>
            ))}
          </div>
          <span className="text-xs font-extrabold text-amber-900 bg-amber-100 border border-amber-300 px-2.5 py-0.5 rounded-md tabular-nums">
            Hộp: {spec.boxCount}
          </span>
        </div>
      </div>
    );
  }

  if (spec.kind === 'tung-con-order') {
    return (
      <div className="w-full h-full flex items-center justify-center px-2">
        <div className="flex items-center justify-center gap-1.5 sm:gap-2 px-4 py-3 rounded-2xl border-2 border-dashed border-amber-700/60 bg-[#F7E8C4]/75 shadow-inner">
          {spec.orderedBalls.map((ball, idx) => (
            <React.Fragment key={idx}>
              <div className="w-14 sm:w-16">
                <QuaConSvg
                  variant={ball.colorVariant}
                  numberBadge={ball.value}
                  className="w-full h-auto drop-shadow"
                />
              </div>
              {idx < spec.orderedBalls.length - 1 && (
                <span className="font-display text-2xl sm:text-3xl font-extrabold text-amber-900">
                  &lt;
                </span>
              )}
            </React.Fragment>
          ))}
        </div>
      </div>
    );
  }

  // tung-con-subtract: explicit 6 − 3 = 3 using actual round quả còn
  const allSixVariants = [...spec.thrownVariants, ...spec.addedVariants].slice(0, 6);
  return (
    <div className="w-full h-full flex items-center justify-center gap-1.5 sm:gap-2 px-1">
      {/* Total 6 */}
      <div className="flex flex-col items-center gap-1 px-2 py-1.5 rounded-xl bg-amber-100/75 border border-amber-300">
        <div className="grid grid-cols-3 gap-0.5">
          {allSixVariants.map((variant, idx) => (
            <div key={idx} className="w-6 sm:w-7">
              <QuaConSvg variant={variant} className="w-full h-auto" />
            </div>
          ))}
        </div>
        <span className="text-[11px] font-extrabold text-amber-950 tabular-nums">
          Tất cả {spec.totalCount}
        </span>
      </div>

      <span className="font-display text-2xl font-extrabold text-rose-700">−</span>

      {/* Already thrown 3 */}
      <div className="flex flex-col items-center gap-1 px-2 py-1.5 rounded-xl bg-slate-100/85 border border-dashed border-slate-400">
        <div className="flex items-center gap-0.5 opacity-60">
          {spec.thrownVariants.map((variant, idx) => (
            <div key={idx} className="w-6 sm:w-7">
              <QuaConSvg variant={variant} className="w-full h-auto" />
            </div>
          ))}
        </div>
        <span className="text-[11px] font-extrabold text-slate-700 tabular-nums">
          Đã tung {spec.thrownCount}
        </span>
      </div>

      <span className="font-display text-2xl font-extrabold text-amber-900">=</span>

      {/* Added 3 */}
      <div className="flex flex-col items-center gap-1 px-2 py-1.5 rounded-xl bg-sky-50 border-2 border-sky-300">
        <div className="flex items-center gap-0.5">
          {spec.addedVariants.map((variant, idx) => (
            <div key={idx} className="w-6 sm:w-7">
              <QuaConSvg variant={variant} className="w-full h-auto" />
            </div>
          ))}
        </div>
        <span className="text-[11px] font-extrabold text-sky-900 tabular-nums">
          Tung thêm {spec.addedCount}
        </span>
      </div>
    </div>
  );
};

export const KnowledgeRecapBoard: React.FC<KnowledgeRecapBoardProps> = ({
  cards,
  revealedCount,
  activeCardIndex,
  isVoiceDone,
  isSpeaking,
  continueLabel,
  isFinalArea,
  onReplay,
  onContinue,
}) => {
  const cardCount = cards.length;
  const boardPositionClass =
    cardCount === 1
      ? 'left-[10%] w-[58%]'
      : cardCount === 2
        ? 'left-[4.5%] w-[68%]'
        : 'left-[2.5%] w-[72.5%]';

  const gridColsClass =
    cardCount === 1
      ? 'grid-cols-1 max-w-[460px] mx-auto w-full'
      : cardCount === 2
        ? 'grid-cols-2 w-full'
        : 'grid-cols-3 w-full';

  return (
    <div
      data-testid="knowledge-recap-overlay"
      className="pointer-events-none absolute inset-0 z-25"
    >
      {/* Subtle left-weighted scrim keeping Xương on the right bright and clickable */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'linear-gradient(90deg, rgba(15, 23, 42, 0.22) 0%, rgba(15, 23, 42, 0.16) 72%, rgba(15, 23, 42, 0.02) 100%)',
        }}
      />

      {/* Warm Bamboo-Cream Recap Board positioned beside Xương */}
      <section
        data-testid="knowledge-recap-board"
        aria-label="Cùng Xương nhớ lại"
        className={`pointer-events-auto absolute top-[7.5%] bottom-[7.5%] ${boardPositionClass} flex flex-col rounded-3xl bg-[#FFFDF5]/96 border-[3.5px] border-[#D97706] shadow-[0_18px_40px_rgba(69,26,3,0.28)] overflow-hidden animate-gentle-pop`}
      >
        {/* Header Banner */}
        <div className="shrink-0 px-5 py-2.5 sm:py-3 bg-gradient-to-r from-[#FEF3C7] via-[#FDE68A] to-[#FEF3C7] border-b-2 border-[#F59E0B] flex items-center justify-center gap-2.5">
          <Sparkles className="w-5 h-5 text-amber-600 shrink-0" />
          <h2 className="font-display text-lg sm:text-2xl font-extrabold text-amber-950 tracking-tight">
            Cùng Xương nhớ lại
          </h2>
          <Sparkles className="w-5 h-5 text-amber-600 shrink-0" />
        </div>

        {/* Sequential Knowledge Cards */}
        <div className="flex-1 min-h-0 p-3 sm:p-4 flex items-stretch justify-center">
          <div className={`grid ${gridColsClass} gap-3 h-full`}>
            {cards.map((card, idx) => {
              const isRevealed = idx < revealedCount;
              const isActive = activeCardIndex === idx;

              return (
                <article
                  key={card.id}
                  data-testid={`recap-card-${idx}`}
                  data-revealed={isRevealed ? 'true' : 'false'}
                  data-active={isActive ? 'true' : 'false'}
                  className={`flex flex-col rounded-2xl border-2 p-2.5 sm:p-3 transition-all duration-300 ${
                    isRevealed
                      ? 'opacity-100 translate-y-0 scale-100'
                      : 'opacity-0 translate-y-3 scale-[0.97] pointer-events-none'
                  } ${
                    isActive
                      ? 'bg-[#FFFBEB] border-amber-500 ring-4 ring-amber-300/80 shadow-md'
                      : 'bg-white border-sky-200/90 shadow-sm'
                  }`}
                >
                  {/* Card Knowledge Title */}
                  <div className="shrink-0 text-center pb-1.5 border-b border-amber-100">
                    <h3 className="font-display text-base sm:text-lg font-extrabold text-sky-900 leading-tight">
                      {card.title}
                    </h3>
                  </div>

                  {/* Round-Specific Object Illustration */}
                  <div className="flex-1 min-h-0 flex items-center justify-center py-1.5">
                    <RecapIllustration spec={card.illustration} singleCard={cardCount === 1} />
                  </div>

                  {/* Large Clear Math Content */}
                  <div className="shrink-0 pt-1.5 text-center">
                    <div
                      className={`inline-block px-3.5 py-1.5 rounded-xl font-display font-extrabold tabular-nums ${
                        cardCount === 1
                          ? 'text-xl sm:text-2xl bg-sky-50 text-sky-950 border border-sky-200'
                          : 'text-xl sm:text-2xl bg-amber-50 text-amber-950 border border-amber-200'
                      }`}
                    >
                      {card.mathSummary}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>

        {/* Footer Buttons: Shown once all recap voices finish */}
        <div className="shrink-0 px-4 py-2.5 sm:py-3 bg-amber-50/75 border-t border-amber-200/80 flex items-center justify-between gap-3 min-h-[58px]">
          {isVoiceDone ? (
            <>
              <button
                type="button"
                data-testid="recap-replay-button"
                onClick={onReplay}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl border-2 font-extrabold text-sm sm:text-base cursor-pointer transition-all whitespace-nowrap shrink-0 ${
                  isSpeaking
                    ? 'bg-amber-500 border-amber-600 text-white shadow-sm'
                    : 'bg-white border-[#0EA5E9] text-[#0284C7] hover:bg-sky-50 active:translate-y-0.5'
                }`}
              >
                <RotateCcw className="w-4 h-4" />
                <span>Nghe lại</span>
              </button>

              <button
                type="button"
                data-testid="recap-continue-button"
                onClick={onContinue}
                className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-[#0EA5E9] hover:bg-[#0284C7] active:translate-y-0.5 text-white font-extrabold text-sm sm:text-base shadow-[0_4px_0_#0369A1] border-2 border-[#38BDF8] cursor-pointer transition-all whitespace-nowrap shrink-0"
              >
                {isFinalArea && <Sparkles className="w-4 h-4 sm:w-5 sm:h-5" />}
                <span>{continueLabel}</span>
                {!isFinalArea && <ArrowRight className="w-4 h-4 sm:w-5 sm:h-5" />}
              </button>
            </>
          ) : (
            <div className="w-full text-center text-sm font-bold text-amber-800/85">
              Xương đang nhắc lại kiến thức cùng bạn...
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
