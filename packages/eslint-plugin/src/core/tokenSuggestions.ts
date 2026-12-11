import {
  findNearestColorToken,
  findNearestSpacingToken,
  type SemanticColorToken,
  type SpacingToken,
} from '@spinnaker/tokens';

export interface MappedTailwindProps {
  padding?: SpacingToken;
  paddingX?: SpacingToken;
  paddingY?: SpacingToken;
  gap?: SpacingToken;
  backgroundColor?: string;
  textColor?: string;
  radius?: string;
  keyline?: string;
  isFlexRow?: boolean;
  isFlexCol?: boolean;
  unrecognizedClasses: string[];
}

const TAILWIND_SPACING_PX: Record<string, number> = {
  '0': 0,
  '0.5': 2,
  '1': 4,
  '1.5': 6,
  '2': 8,
  '3': 12,
  '4': 16,
  '5': 20,
  '6': 24,
  '8': 32,
  '10': 40,
  '12': 48,
};

const TAILWIND_BG_MAP: Record<string, string> = {
  'bg-white': 'surface.primary',
  'bg-slate-50': 'surface.canvas',
  'bg-slate-100': 'surface.secondary',
  'bg-gray-50': 'surface.canvas',
  'bg-gray-100': 'surface.secondary',
  'bg-indigo-50': 'surface.accentSubtle',
  'bg-blue-50': 'surface.accentSubtle',
  'bg-emerald-50': 'surface.successSubtle',
  'bg-amber-50': 'surface.warningSubtle',
  'bg-red-50': 'surface.dangerSubtle',
};

const TAILWIND_TEXT_MAP: Record<string, string> = {
  'text-slate-900': 'text.primary',
  'text-gray-900': 'text.primary',
  'text-slate-700': 'text.secondary',
  'text-slate-500': 'text.muted',
  'text-gray-500': 'text.muted',
  'text-indigo-600': 'text.accent',
  'text-blue-600': 'text.accent',
  'text-emerald-700': 'text.success',
  'text-red-700': 'text.danger',
  'text-white': 'text.inverse',
};

const TAILWIND_UTILITY_PREFIXES = [
  'p-',
  'px-',
  'py-',
  'pt-',
  'pb-',
  'pl-',
  'pr-',
  'm-',
  'mx-',
  'my-',
  'gap-',
  'bg-',
  'text-',
  'rounded',
  'border',
  'shadow',
  'flex',
  'grid',
  'items-',
  'justify-',
  'w-',
  'h-',
  'font-',
];

export function isTailwindUtilityClass(token: string): boolean {
  if (token === 'flex' || token === 'grid' || token === 'border' || token === 'rounded') {
    return true;
  }
  return TAILWIND_UTILITY_PREFIXES.some((prefix) => token.startsWith(prefix));
}

export function suggestColorTokenForCss(
  cssColor: string,
  roleHint: 'text' | 'surface' | 'accent' | 'border' = 'text',
): { token: SemanticColorToken; hex: string } {
  const trimmed = cssColor.trim().toLowerCase();
  if (trimmed === '#635bff' && roleHint === 'text') {
    return { token: 'text.primary', hex: '#0f172a' };
  }
  const match = findNearestColorToken(trimmed, 'modern-ledger', roleHint);
  return { token: match.token, hex: match.hex };
}

export function suggestSpacingTokenForCss(cssValue: string | number): SpacingToken {
  const px =
    typeof cssValue === 'number'
      ? cssValue
      : Number.parseFloat(cssValue.replace(/px$/i, '').trim());
  if (!Number.isFinite(px)) return 'space.200';
  return findNearestSpacingToken(px).token;
}

export function mapTailwindClassList(classString: string): MappedTailwindProps {
  const classes = classString.split(/\s+/).filter(Boolean);
  const result: MappedTailwindProps = { unrecognizedClasses: [] };

  for (const cls of classes) {
    if (cls === 'flex' || cls === 'inline-flex') {
      result.isFlexRow = true;
      continue;
    }
    if (cls === 'flex-col') {
      result.isFlexCol = true;
      result.isFlexRow = false;
      continue;
    }
    if (cls.startsWith('p-') && TAILWIND_SPACING_PX[cls.slice(2)] !== undefined) {
      result.padding = findNearestSpacingToken(TAILWIND_SPACING_PX[cls.slice(2)] ?? 8).token;
      continue;
    }
    if (cls.startsWith('px-') && TAILWIND_SPACING_PX[cls.slice(3)] !== undefined) {
      result.paddingX = findNearestSpacingToken(TAILWIND_SPACING_PX[cls.slice(3)] ?? 8).token;
      continue;
    }
    if (cls.startsWith('py-') && TAILWIND_SPACING_PX[cls.slice(3)] !== undefined) {
      result.paddingY = findNearestSpacingToken(TAILWIND_SPACING_PX[cls.slice(3)] ?? 8).token;
      continue;
    }
    if (cls.startsWith('gap-') && TAILWIND_SPACING_PX[cls.slice(4)] !== undefined) {
      result.gap = findNearestSpacingToken(TAILWIND_SPACING_PX[cls.slice(4)] ?? 8).token;
      continue;
    }
    if (TAILWIND_BG_MAP[cls]) {
      result.backgroundColor = TAILWIND_BG_MAP[cls];
      continue;
    }
    if (TAILWIND_TEXT_MAP[cls]) {
      result.textColor = TAILWIND_TEXT_MAP[cls];
      continue;
    }
    if (cls.startsWith('bg-[#') && cls.endsWith(']')) {
      result.backgroundColor = suggestColorTokenForCss(cls.slice(4, -1), 'surface').token;
      continue;
    }
    if (cls.startsWith('text-[#') && cls.endsWith(']')) {
      result.textColor = suggestColorTokenForCss(cls.slice(6, -1), 'text').token;
      continue;
    }
    if (cls === 'rounded' || cls === 'rounded-md') {
      result.radius = 'radius.md';
      continue;
    }
    if (cls === 'rounded-lg' || cls === 'rounded-xl') {
      result.radius = 'radius.lg';
      continue;
    }
    if (cls === 'border' || cls.startsWith('border-')) {
      result.keyline = 'default';
      continue;
    }
    result.unrecognizedClasses.push(cls);
  }

  return result;
}
