import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { joinClasses } from './tokenClassNames.js';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
export type ButtonSize = 'md' | 'lg';

export interface ButtonProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'className' | 'style'> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  children: ReactNode;
  'data-spinnaker-anchor'?: string;
  'data-spinnaker-id'?: string;
}

export function Button({
  type = 'button',
  variant = 'primary',
  size = 'md',
  children,
  ...rest
}: ButtonProps) {
  const className = joinClasses(
    'sp-button',
    `sp-button-${variant}`,
    size === 'lg' && 'sp-button-lg',
  );

  return (
    <button type={type} className={className} {...rest}>
      {children}
    </button>
  );
}
