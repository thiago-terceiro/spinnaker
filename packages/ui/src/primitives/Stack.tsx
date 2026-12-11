import type { SpacingToken } from '@spinnaker/tokens';
import type { ReactNode } from 'react';
import {
  buildGapClassName,
  buildLayoutClassNames,
  joinClasses,
  type LayoutTokenProps,
} from './tokenClassNames.js';

export interface StackProps extends LayoutTokenProps {
  gap?: SpacingToken;
  alignX?: 'start' | 'center' | 'end' | 'stretch';
  as?: 'div' | 'section' | 'article' | 'aside' | 'main';
  children?: ReactNode;
  id?: string;
  'aria-label'?: string;
  'data-testid'?: string;
  'data-spinnaker-anchor'?: string;
  'data-spinnaker-id'?: string;
}

export function Stack({
  as: Component = 'div',
  gap = 'space.300',
  alignX = 'stretch',
  children,
  id,
  'aria-label': ariaLabel,
  'data-testid': testId,
  'data-spinnaker-anchor': anchor,
  'data-spinnaker-id': spinnakerId,
  ...tokenProps
}: StackProps) {
  const className = joinClasses(
    'sp-stack',
    `sp-align-x-${alignX}`,
    buildGapClassName(gap),
    ...buildLayoutClassNames(tokenProps),
  );
  return (
    <Component
      id={id}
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
