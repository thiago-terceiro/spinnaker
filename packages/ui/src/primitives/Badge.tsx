import type { ReactNode } from 'react';
import { joinClasses } from './tokenClassNames.js';

export type BadgeStatus = 'succeeded' | 'disputed' | 'refunded' | 'flagged' | 'neutral';

export interface BadgeProps {
  status?: BadgeStatus;
  children: ReactNode;
  'aria-label'?: string;
  'data-testid'?: string;
}

export function Badge({
  status = 'neutral',
  children,
  'aria-label': ariaLabel,
  'data-testid': testId,
}: BadgeProps) {
  const className = joinClasses('sp-badge', `sp-badge-${status}`);
  if (ariaLabel) {
    return (
      <output className={className} aria-label={ariaLabel} data-testid={testId}>
        {children}
      </output>
    );
  }
  return (
    <span className={className} data-testid={testId}>
      {children}
    </span>
  );
}
