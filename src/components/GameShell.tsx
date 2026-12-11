import React from 'react';
import { ArrowRight, Home, RotateCcw, Sparkles, Volume2, VolumeX } from 'lucide-react';

interface GameShellProps {
  completedCount: number;
  isSpeaking: boolean;
  isMuted: boolean;
  onReplayVoice: () => void;
  onToggleMute: () => void;
  onRestart: () => void;
  actionButton?: {
    label: string;
    onClick: () => void;
    disabled?: boolean;
    icon?: 'next' | 'festival';
  };
  children: React.ReactNode;
}

export const GameShell: React.FC<GameShellProps> = ({
  completedCount,
  isSpeaking,
  isMuted,
  onReplayVoice,
  onToggleMute,
  onRestart,
  actionButton,
  children,
}) => {
  const totalAreas = 3;
  const progressPct = Math.round((completedCount / totalAreas) * 100);

  return (
    <div className="w-full h-full bg-[#dff1fc] p-1 sm:p-2 md:p-3 overflow-hidden">
      <div
        className="w-full h-full flex items-center justify-center"
        style={{ containerType: 'size' }}
      >
        {/* 16:9 Horizontal Easy-Math Stage Frame */}
        <div
          className="relative aspect-video flex flex-col bg-white rounded-xl sm:rounded-2xl shadow-[0_12px_36px_rgba(14,165,233,0.18)] overflow-hidden border-[3px] border-[#0EA5E9]"
          style={{ width: 'min(100cqw, calc(100cqh * 16 / 9), 1360px)' }}
        >
        {/* Top Bar matching reference frame (Home left, Progress bar center, Voice controls right) */}
        <header className="relative z-30 h-11 sm:h-13 shrink-0 thai-header-pattern border-b-2 border-[#0EA5E9] px-3 sm:px-5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onRestart}
              aria-label="Về màn mở đầu"
              title="Về màn mở đầu"
              className="w-9 h-9 rounded-lg bg-white border-2 border-[#0EA5E9] text-[#0284C7] hover:bg-sky-50 active:translate-y-0.5 flex items-center justify-center shadow-sm cursor-pointer transition-colors"
            >
              <Home className="w-5 h-5" />
            </button>
          </div>

          {/* Center Easy Math Progress Bar */}
          <div className="flex-1 max-w-2xl flex items-center gap-3">
            <div
              className="relative flex-1 h-5 sm:h-6 rounded-full bg-slate-300/90 overflow-hidden shadow-inner"
              role="progressbar"
              aria-valuenow={completedCount}
              aria-valuemin={0}
              aria-valuemax={totalAreas}
              aria-label="Tiến độ bài học"
            >
              <div
                className="h-full rounded-full bg-[#0EA5E9] transition-all duration-500 ease-out"
                style={{ width: `${Math.max(progressPct, completedCount === 0 ? 6 : 0)}%` }}
              />
              <span className="absolute inset-0 flex items-center justify-center text-xs sm:text-sm font-extrabold text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.45)] tabular-nums">
                {completedCount}/{totalAreas}
              </span>
            </div>
          </div>

          {/* Right Voice Replay & Mute Buttons */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onReplayVoice}
              aria-label="Nghe lại lời hướng dẫn"
              title="Nghe lại"
              className={`h-9 px-3 rounded-lg border-2 font-bold text-xs sm:text-sm flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                isSpeaking
                  ? 'bg-sky-500 border-sky-600 text-white shadow-sm'
                  : 'bg-white border-[#0EA5E9] text-[#0284C7] hover:bg-sky-50'
              }`}
            >
              <Volume2 className="w-4 h-4" />
              <span className="hidden sm:inline">Nghe lại</span>
            </button>

            <button
              type="button"
              onClick={onToggleMute}
              aria-label={isMuted ? 'Bật âm thanh' : 'Tắt âm thanh'}
              title={isMuted ? 'Bật âm thanh' : 'Tắt âm thanh'}
              className="w-9 h-9 rounded-lg bg-white border-2 border-slate-300 text-slate-700 hover:bg-slate-50 flex items-center justify-center cursor-pointer transition-colors"
            >
              {isMuted ? <VolumeX className="w-4 h-4 text-rose-500" /> : <RotateCcw className="w-4 h-4 opacity-0 absolute pointer-events-none" />}
              {!isMuted && <span className="text-xs font-extrabold text-sky-700">Bật</span>}
            </button>
          </div>
        </header>

        {/* Main 16:9 Stage Canvas (Layered Background -> Interactive Objects -> Character -> Effects/HUD) */}
        <main className="relative flex-1 w-full overflow-hidden">
          {children}

          {/* Primary Action Button in Bottom Right matching reference frame */}
          {actionButton && (
            <div className="absolute bottom-3 right-3 sm:bottom-4 sm:right-4 z-30">
              <button
                type="button"
                onClick={actionButton.onClick}
                disabled={actionButton.disabled}
                className="inline-flex items-center gap-2 px-5 py-2.5 sm:px-6 sm:py-3 rounded-xl bg-[#0EA5E9] hover:bg-[#0284C7] active:translate-y-0.5 disabled:opacity-50 disabled:cursor-not-allowed text-white font-extrabold text-sm sm:text-base shadow-[0_4px_0_#0369A1] border-2 border-[#38BDF8] cursor-pointer transition-all whitespace-nowrap shrink-0"
              >
                {actionButton.icon === 'festival' && <Sparkles className="w-4 h-4 sm:w-5 sm:h-5" />}
                <span>{actionButton.label}</span>
                {actionButton.icon === 'next' && <ArrowRight className="w-4 h-4 sm:w-5 sm:h-5" />}
              </button>
            </div>
          )}
        </main>
        </div>
      </div>
    </div>
  );
};
