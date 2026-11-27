import React from 'react';
import { EngineId } from '../types/puzzle';

interface EngineIconProps {
  engine: EngineId;
  className?: string;
}

export const BrandLogoMark: React.FC<{ className?: string }> = ({
  className = 'w-9 h-9',
}) => (
  <svg
    viewBox="0 0 40 40"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <path
      d="M20 3L34 8.5V19.5C34 28.2 28.1 34.9 20 37.5C11.9 34.9 6 28.2 6 19.5V8.5L20 3Z"
      fill="#111F3B"
      stroke="#3B82F6"
      strokeWidth="2"
    />
    <circle cx="20" cy="18.5" r="7.5" stroke="#FBBF24" strokeWidth="2" />
    <circle cx="20" cy="18.5" r="2.6" fill="#FBBF24" />
    <path
      d="M20 8.5V11M20 26V28.5M10 18.5H12.5M27.5 18.5H30"
      stroke="#60A5FA"
      strokeWidth="2"
      strokeLinecap="round"
    />
  </svg>
);

export const EngineIcon: React.FC<EngineIconProps> = ({
  engine,
  className = 'w-6 h-6',
}) => {
  switch (engine) {
    case 'caesar':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.8" />
          <circle cx="12" cy="12" r="4.5" stroke="currentColor" strokeWidth="1.6" strokeDasharray="2 2" />
          <path d="M12 3V6M18.4 5.6L16.3 7.7M21 12H18" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
    case 'symbol':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <polygon points="7,4 11,11 3,11" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
          <rect x="13.5" y="4.5" width="6.5" height="6.5" rx="1" stroke="currentColor" strokeWidth="1.8" />
          <circle cx="7" cy="17.5" r="3.2" stroke="currentColor" strokeWidth="1.8" />
          <path d="M17 13.5L20.5 17L17 20.5L13.5 17L17 13.5Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
        </svg>
      );
    case 'number':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <rect x="3" y="4" width="18" height="16" rx="2.5" stroke="currentColor" strokeWidth="1.8" />
          <path d="M8 9H16M8 12.5H13M8 16H16" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          <circle cx="16.5" cy="12.5" r="1" fill="currentColor" />
        </svg>
      );
    case 'morse':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <circle cx="5.5" cy="8" r="2" fill="currentColor" />
          <rect x="10" y="6.5" width="10" height="3" rx="1.5" fill="currentColor" />
          <rect x="3.5" y="14.5" width="8.5" height="3" rx="1.5" fill="currentColor" />
          <circle cx="15.5" cy="16" r="2" fill="currentColor" />
          <circle cx="20.5" cy="16" r="2" fill="currentColor" />
        </svg>
      );
    case 'grid':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <rect x="3.5" y="3.5" width="17" height="17" rx="2" stroke="currentColor" strokeWidth="1.8" />
          <path d="M9.2 3.5V20.5M14.8 3.5V20.5M3.5 9.2H20.5M3.5 14.8H20.5" stroke="currentColor" strokeWidth="1.5" />
          <rect x="9.8" y="9.8" width="4.4" height="4.4" fill="currentColor" opacity="0.25" />
        </svg>
      );
    case 'hidden':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <circle cx="10.5" cy="10.5" r="6.5" stroke="currentColor" strokeWidth="1.8" />
          <path d="M15.5 15.5L20.5 20.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          <path d="M8 10.5H13M10.5 8V13" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );
  }
};
