import React from 'react';

export interface LoadingSpinnerProps {
  size?: number;
  color?: string;
  showStatusRole?: boolean;
  hideSrOnly?: boolean;
  className?: string;
}

export const LoadingSpinner: React.FC<LoadingSpinnerProps> = ({
  size = 36,
  color = '#4D19EA',
  showStatusRole = true,
  hideSrOnly = false,
  className = '',
}) => {
  return (
    <div
      role={showStatusRole ? 'status' : undefined}
      aria-label={showStatusRole ? 'Loading' : undefined}
      className={`inline-flex items-center justify-center ${className}`}
    >
      <svg
        width={size}
        height={size}
        viewBox="0 0 50 50"
        className="animate-spin"
        aria-hidden="true"
      >
        <circle
          cx="25"
          cy="25"
          r="20"
          fill="none"
          stroke={color}
          strokeOpacity="0.18"
          strokeWidth="4.5"
        />
        <path
          fill="none"
          stroke={color}
          strokeWidth="4.5"
          strokeLinecap="round"
          d="M25 5 a20 20 0 0 1 20 20"
        />
      </svg>
      {!hideSrOnly && <span className="sr-only">Loading...</span>}
    </div>
  );
};

export default LoadingSpinner;
