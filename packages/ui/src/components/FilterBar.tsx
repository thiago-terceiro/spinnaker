import { useId } from 'react';
import { Box } from '../primitives/Box.js';
import { Button } from '../primitives/Button.js';
import { Inline } from '../primitives/Inline.js';
import { Stack } from '../primitives/Stack.js';
import { Text } from '../primitives/Text.js';

export interface FilterOption {
  readonly value: string;
  readonly label: string;
}

export interface FilterBarProps {
  groupLabel: string;
  options: readonly FilterOption[];
  selectedValue: string;
  onSelect: (value: string) => void;
  searchLabel?: string;
  searchPlaceholder?: string;
  searchQuery?: string;
  onSearchChange?: (query: string) => void;
  resetLabel?: string;
  onReset?: () => void;
}

export function FilterBar({
  groupLabel,
  options,
  selectedValue,
  onSelect,
  searchLabel = 'Search',
  searchPlaceholder = 'Filter by merchant or ID...',
  searchQuery = '',
  onSearchChange,
  resetLabel = 'Reset',
  onReset,
}: FilterBarProps) {
  const searchInputId = useId();

  return (
    <Box
      padding="space.300"
      backgroundColor="surface.secondary"
      keyline="default"
      radius="radius.md"
    >
      <Inline alignX="between" alignY="end" gap="space.300">
        <Stack gap="space.150">
          <Text as="span" variant="caption" color="text.muted">
            {groupLabel}
          </Text>
          <Inline role="group" aria-label={groupLabel} gap="space.150">
            {options.map((opt) => (
              <button
                key={opt.value}
                type="button"
                className="sp-filter-pill"
                aria-pressed={selectedValue === opt.value}
                aria-label={`${opt.label} filter`}
                onClick={() => onSelect(opt.value)}
              >
                {opt.label}
              </button>
            ))}
          </Inline>
        </Stack>

        <Inline alignY="end" gap="space.200">
          {onSearchChange ? (
            <Stack gap="space.100">
              <Text as="label" htmlFor={searchInputId} variant="caption" color="text.muted">
                {searchLabel}
              </Text>
              <input
                id={searchInputId}
                type="search"
                className="sp-input"
                value={searchQuery}
                placeholder={searchPlaceholder}
                onChange={(event) => onSearchChange(event.target.value)}
              />
            </Stack>
          ) : null}

          {onReset ? (
            <Button variant="ghost" onClick={onReset} aria-label={`${resetLabel} filters`}>
              {resetLabel}
            </Button>
          ) : null}
        </Inline>
      </Inline>
    </Box>
  );
}
