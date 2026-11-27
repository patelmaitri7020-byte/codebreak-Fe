import React from 'react';
import { PdfSymbolShape } from '../engines/symbols';

interface SymbolSvgProps {
  symbolId: string;
  className?: string;
}

export const SymbolSvg: React.FC<SymbolSvgProps> = ({
  symbolId,
  className = 'w-5 h-5',
}) => {
  const shape = symbolId as PdfSymbolShape;

  const renderShape = () => {
    switch (shape) {
      case 'solid-circle':
        return <circle cx="12" cy="12" r="7" fill="currentColor" />;
      case 'hollow-circle':
        return <circle cx="12" cy="12" r="7" stroke="currentColor" strokeWidth="2.2" fill="none" />;
      case 'bullseye':
        return (
          <>
            <circle cx="12" cy="12" r="7.5" stroke="currentColor" strokeWidth="2" fill="none" />
            <circle cx="12" cy="12" r="3.4" fill="currentColor" />
          </>
        );
      case 'solid-up-tri':
        return <polygon points="12,4 20,19 4,19" fill="currentColor" />;
      case 'hollow-up-tri':
        return <polygon points="12,4.5 19.5,18.5 4.5,18.5" stroke="currentColor" strokeWidth="2" fill="none" strokeLinejoin="round" />;
      case 'solid-down-tri':
        return <polygon points="4,5 20,5 12,20" fill="currentColor" />;
      case 'hollow-down-tri':
        return <polygon points="4.5,5.5 19.5,5.5 12,19.5" stroke="currentColor" strokeWidth="2" fill="none" strokeLinejoin="round" />;
      case 'solid-square':
        return <rect x="5" y="5" width="14" height="14" fill="currentColor" />;
      case 'hollow-square':
        return <rect x="5.5" y="5.5" width="13" height="13" stroke="currentColor" strokeWidth="2" fill="none" />;
      case 'solid-diamond':
        return <polygon points="12,3.5 20.5,12 12,20.5 3.5,12" fill="currentColor" />;
      case 'hollow-diamond':
        return <polygon points="12,4 20,12 12,20 4,12" stroke="currentColor" strokeWidth="2" fill="none" strokeLinejoin="round" />;
      case 'solid-star':
        return (
          <polygon
            points="12,3 14.8,8.7 21,9.6 16.5,14 17.6,20.2 12,17.2 6.4,20.2 7.5,14 3,9.6 9.2,8.7"
            fill="currentColor"
          />
        );
      case 'hollow-star':
        return (
          <polygon
            points="12,3.5 14.6,8.8 20.4,9.6 16.2,13.7 17.2,19.5 12,16.7 6.8,19.5 7.8,13.7 3.6,9.6 9.4,8.8"
            stroke="currentColor"
            strokeWidth="1.8"
            fill="none"
            strokeLinejoin="round"
          />
        );
      case 'plus':
        return (
          <path
            d="M12 4.5V19.5M4.5 12H19.5"
            stroke="currentColor"
            strokeWidth="2.8"
            strokeLinecap="round"
          />
        );
      case 'cross-x':
        return (
          <path
            d="M5.5 5.5L18.5 18.5M18.5 5.5L5.5 18.5"
            stroke="currentColor"
            strokeWidth="2.6"
            strokeLinecap="round"
          />
        );
      case 'hexagon':
        return (
          <polygon
            points="12,4 19,8 19,16 12,20 5,16 5,8"
            stroke="currentColor"
            strokeWidth="2"
            fill="none"
            strokeLinejoin="round"
          />
        );
      case 'pentagon':
        return (
          <polygon
            points="5,5 19,5 19,13 12,20 5,13"
            stroke="currentColor"
            strokeWidth="2"
            fill="none"
            strokeLinejoin="round"
          />
        );
      case 'arrow-right':
        return (
          <path
            d="M4.5 12H18.5M13.5 7L19 12L13.5 17"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        );
      case 'arrow-left':
        return (
          <path
            d="M19.5 12H5.5M10.5 7L5 12L10.5 17"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        );
      case 'arrow-up':
        return (
          <path
            d="M12 19.5V5.5M7 10.5L12 5L17 10.5"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        );
      case 'arrow-down':
        return (
          <path
            d="M12 4.5V18.5M7 13.5L12 19L17 13.5"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        );
      case 'lightning':
        return (
          <polygon
            points="13.5,3.5 6.5,13 11.5,13 10.5,20.5 17.5,11 12.5,11"
            fill="currentColor"
          />
        );
      case 'crescent':
        return (
          <path
            d="M15.5 4.8A7.6 7.6 0 1 0 19.2 16.5A6.2 6.2 0 1 1 15.5 4.8Z"
            fill="currentColor"
          />
        );
      case 'asterisk':
        return (
          <path
            d="M12 4V20M4 12H20M6.3 6.3L17.7 17.7M17.7 6.3L6.3 17.7"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          />
        );
      case 'flag':
        return (
          <>
            <path d="M6.5 4V20" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
            <polygon points="7,4.5 19,8.5 7,12.5" fill="currentColor" />
          </>
        );
      case 'hourglass':
      default:
        return (
          <polygon
            points="5.5,4.5 18.5,4.5 5.5,19.5 18.5,19.5"
            stroke="currentColor"
            strokeWidth="2"
            fill="none"
            strokeLinejoin="round"
          />
        );
    }
  };

  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      {renderShape()}
    </svg>
  );
};
