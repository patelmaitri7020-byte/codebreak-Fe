import React from 'react';

interface MorsePatternViewProps {
  pattern: string;
  compact?: boolean;
}

export const MorsePatternView: React.FC<MorsePatternViewProps> = ({
  pattern,
  compact = false,
}) => {
  return (
    <span className="inline-flex items-center gap-1" aria-label={pattern}>
      {pattern.split('').map((sig, idx) =>
        sig === '.' ? (
          <span
            key={idx}
            className={`inline-block rounded-full bg-navy-900 ${
              compact ? 'w-1.5 h-1.5' : 'w-2 h-2'
            }`}
          />
        ) : (
          <span
            key={idx}
            className={`inline-block rounded-sm bg-navy-900 ${
              compact ? 'w-3.5 h-1.5' : 'w-5 h-2'
            }`}
          />
        )
      )}
    </span>
  );
};
