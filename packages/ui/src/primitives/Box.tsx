import type { ReactNode } from 'react';
import { buildLayoutClassNames, joinClasses, type LayoutTokenProps } from './tokenClassNames.js';

export type BoxElementTag = 'div' | 'section' | 'article' | 'aside' | 'header' | 'main' | 'footer';

export interface BoxProps extends LayoutTokenProps {
  as?: BoxElementTag;
  children?: ReactNode;
  id?: string;
  role?: string;
  'aria-label'?: string;
  'aria-labelledby'?: string;
  'data-testid'?: string;
  'data-spinnaker-anchor'?: string;
  'data-spinnaker-id'?: string;
  'data-spinnaker-list-key'?: string;
}

export function Box({
  as: Component = 'div',
  children,
  id,
  role,
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledBy,
  'data-testid': testId,
  'data-spinnaker-anchor': anchor,
  'data-spinnaker-id': spinnakerId,
  'data-spinnaker-list-key': listKey,
  ...tokenProps
}: BoxProps) {
  const className = joinClasses('sp-box', ...buildLayoutClassNames(tokenProps));
  return (
    <Component
      id={id}
      role={role}
      aria-label={ariaLabel}
      aria-labelledby={ariaLabelledBy}
      data-testid={testId}
      data-spinnaker-anchor={anchor}
      data-spinnaker-id={spinnakerId}
      data-spinnaker-list-key={listKey}
      className={className}
    >
      {children}
    </Component>
  );
}
