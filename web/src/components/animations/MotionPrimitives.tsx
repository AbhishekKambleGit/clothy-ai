import React from 'react';

/**
 * Subtle 320ms fade-and-slide page wrapper.
 * Respects prefers-reduced-motion automatically via CSS tokens.
 */
export const PageTransition: React.FC<{
  children: React.ReactNode;
  className?: string;
}> = ({ children, className = '' }) => (
  <div className={`animate-page-enter ${className}`}>{children}</div>
);

/**
 * Staggered reveal container for recommendation cards or hero blocks.
 */
export const StaggerReveal: React.FC<{
  index?: 0 | 1 | 2 | number;
  children: React.ReactNode;
  className?: string;
}> = ({ index = 0, children, className = '' }) => {
  const delayClass =
    index === 1 ? 'stagger-1' : index === 2 ? 'stagger-2' : index >= 3 ? 'stagger-3' : '';
  return <div className={`animate-page-enter ${delayClass} ${className}`}>{children}</div>;
};

/**
 * Honest indeterminate progress bar for asynchronous AI validation & try-on states.
 * Never fabricates percentage completion numbers.
 */
export const IndeterminateProgressBar: React.FC<{ label?: string }> = ({
  label = 'Processing request...',
}) => (
  <div role="status" aria-live="polite" className="w-full space-y-1.5">
    <div className="indeterminate-track" aria-hidden="true">
      <div className="indeterminate-bar" />
    </div>
    <span className="sr-only">{label}</span>
  </div>
);
