import type { TextColorToken, TypographyToken } from '@spinnaker/tokens';
import type { ReactNode } from 'react';
import { joinClasses } from './tokenClassNames.js';

export type TextElementTag = 'p' | 'span' | 'h1' | 'h2' | 'h3' | 'h4' | 'label' | 'strong';

export interface TextProps {
  as?: TextElementTag;
  variant?: TypographyToken;
  color?: TextColorToken;
  tabular?: boolean;
  htmlFor?: string;
  id?: string;
  children?: ReactNode;
  'data-testid'?: string;
}

export function Text({
  as: Component = 'p',
  variant = 'body',
  color = 'text.primary',
  tabular = false,
  htmlFor,
  id,
  children,
  'data-testid': testId,
}: TextProps) {
  const colorSlug = color.replaceAll('.', '-');
  const className = joinClasses(
    'sp-text',
    `sp-text-${variant}`,
    `sp-color-${colorSlug}`,
    tabular && 'sp-text-tabular',
  );

  return (
    <Component
      id={id}
      htmlFor={Component === 'label' ? htmlFor : undefined}
      data-testid={testId}
      className={className}
    >
      {children}
    </Component>
  );
}
