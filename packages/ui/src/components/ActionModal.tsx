import { type ReactNode, useEffect, useId, useRef } from 'react';
import { Button } from '../primitives/Button.js';
import { Inline } from '../primitives/Inline.js';
import { Stack } from '../primitives/Stack.js';
import { Text } from '../primitives/Text.js';

export interface ActionModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  closeLabel?: string;
  children?: ReactNode;
  primaryAction?: {
    label: string;
    onClick: () => void;
    variant?: 'primary' | 'danger';
  };
  secondaryAction?: {
    label: string;
    onClick: () => void;
  };
}

function getFocusableElements(container: HTMLElement): HTMLElement[] {
  const selector = [
    'a[href]',
    'button:not([disabled])',
    'input:not([disabled])',
    'select:not([disabled])',
    'textarea:not([disabled])',
    '[tabindex]:not([tabindex="-1"])',
  ].join(', ');
  return Array.from(container.querySelectorAll<HTMLElement>(selector));
}

export function ActionModal({
  open,
  onClose,
  title,
  description,
  closeLabel = 'Close',
  children,
  primaryAction,
  secondaryAction,
}: ActionModalProps) {
  const titleId = useId();
  const descriptionId = useId();
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!open) return;

    previousFocusRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;

    const dialog = dialogRef.current;
    if (dialog) {
      const focusable = getFocusableElements(dialog);
      focusable[0]?.focus();
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
        return;
      }

      if (event.key === 'Tab' && dialog) {
        const focusable = getFocusableElements(dialog);
        if (focusable.length === 0) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (!first || !last) return;

        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      previousFocusRef.current?.focus();
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="sp-modal-backdrop" role="presentation">
      <div
        ref={dialogRef}
        className="sp-modal-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description ? descriptionId : undefined}
      >
        <Stack gap="space.400">
          <Inline alignX="between" alignY="center" gap="space.300">
            <Text as="h2" id={titleId} variant="heading" color="text.primary">
              {title}
            </Text>
            <Button variant="ghost" onClick={onClose} aria-label={`${closeLabel} ${title}`}>
              {closeLabel}
            </Button>
          </Inline>

          {description ? (
            <Text as="p" id={descriptionId} variant="body" color="text.secondary">
              {description}
            </Text>
          ) : null}

          {children}

          {primaryAction || secondaryAction ? (
            <Inline alignX="end" gap="space.200">
              {secondaryAction ? (
                <Button variant="secondary" onClick={secondaryAction.onClick}>
                  {secondaryAction.label}
                </Button>
              ) : null}
              {primaryAction ? (
                <Button
                  variant={primaryAction.variant ?? 'primary'}
                  onClick={primaryAction.onClick}
                >
                  {primaryAction.label}
                </Button>
              ) : null}
            </Inline>
          ) : null}
        </Stack>
      </div>
    </div>
  );
}
