import React from 'react';

interface NumberChoiceBarProps {
  choices: number[];
  disabled?: boolean;
  onSelect: (value: number) => void;
  ariaLabelPrefix?: string;
}

export const NumberChoiceBar: React.FC<NumberChoiceBarProps> = ({
  choices,
  disabled = false,
  onSelect,
  ariaLabelPrefix = 'Chọn số',
}) => {
  return (
    <div
      data-testid="number-choice-bar"
      className="pointer-events-auto inline-flex items-center justify-center gap-2 sm:gap-5 px-2.5 py-1.5 sm:px-4 sm:py-2.5 rounded-2xl bg-white/90 backdrop-blur-sm border-2 sm:border-[3px] border-sky-400 shadow-[0_8px_24px_rgba(14,165,233,0.22)] animate-gentle-pop"
    >
      {choices.map((value) => (
        <button
          key={value}
          type="button"
          data-testid={`choice-${value}`}
          disabled={disabled}
          onClick={() => onSelect(value)}
          aria-label={`${ariaLabelPrefix} ${value}`}
          className="min-w-[42px] sm:min-w-[74px] h-10 sm:h-16 px-2.5 sm:px-4 rounded-xl bg-amber-50 hover:bg-sky-50 active:translate-y-0.5 disabled:opacity-50 disabled:cursor-not-allowed border-2 sm:border-[3px] border-amber-500 hover:border-sky-500 text-amber-950 font-display text-lg sm:text-3xl font-extrabold tabular-nums shadow-[0_3px_0_#D97706] sm:shadow-[0_4px_0_#D97706] hover:shadow-[0_4px_0_#0284C7] cursor-pointer transition-all"
        >
          {value}
        </button>
      ))}
    </div>
  );
};
