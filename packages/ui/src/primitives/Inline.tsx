import type { SpacingToken } from '@spinnaker/tokens';
import type { ReactNode } from 'react';
import {
  buildGapClassName,
  buildLayoutClassNames,
  joinClasses,
  type LayoutTokenProps,
} from './tokenClassNames.js';

export interface InlineProps extends LayoutTokenProps {
  gap?: SpacingToken;
  alignX?: 'start' | 'center' | 'end' | 'between';
  alignY?: 'start' | 'center' | 'end' | 'stretch';
  wrap?: boolean;
  as?: 'div' | 'span' | 'header' | 'nav';
  children?: ReactNode;
  id?: string;
  role?: string;
  'aria-label'?: string;
  'data-testid'?: string;
  'data-spinnaker-anchor'?: string;
  'data-spinnaker-id'?: string;
}

export function Inline({
  as: Component = 'div',
  gap = 'space.200',
  alignX = 'start',
  alignY = 'center',
  wrap = true,
  children,
  id,
  role,
  'aria-label': ariaLabel,
  'data-testid': testId,
  'data-spinnaker-anchor': anchor,
  'data-spinnaker-id': spinnakerId,
  ...tokenProps
}: InlineProps) {
  const className = joinClasses(
    'sp-inline',
    wrap && 'sp-inline-wrap',
    `sp-align-x-${alignX}`,
    `sp-align-y-${alignY}`,
    buildGapClassName(gap),
    ...buildLayoutClassNames(tokenProps),
  );
  return (
    <Component
      id={id}
      role={role}
      aria-label={ariaLabel}
      data-testid={testId}
      data-spinnaker-anchor={anchor}
      data-spinnaker-id={spinnakerId}
      className={className}
    >
      {children}
    </Component>
  );
}
