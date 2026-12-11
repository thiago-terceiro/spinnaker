import type {
  ElevationToken,
  KeylineToken,
  RadiusToken,
  SpacingToken,
  SurfaceToken,
  WidthFractionToken,
} from '@spinnaker/tokens';

export interface LayoutTokenProps {
  padding?: SpacingToken;
  paddingX?: SpacingToken;
  paddingY?: SpacingToken;
  backgroundColor?: SurfaceToken;
  keyline?: KeylineToken;
  radius?: RadiusToken;
  elevation?: ElevationToken;
  width?: WidthFractionToken;
}

function tokenToClassSlug(token: string): string {
  return token.replaceAll('.', '-').replaceAll('/', '-');
}

export function buildLayoutClassNames(props: LayoutTokenProps): string[] {
  const classes: string[] = [];
  if (props.padding) classes.push(`sp-p-${tokenToClassSlug(props.padding)}`);
  if (props.paddingX) classes.push(`sp-px-${tokenToClassSlug(props.paddingX)}`);
  if (props.paddingY) classes.push(`sp-py-${tokenToClassSlug(props.paddingY)}`);
  if (props.backgroundColor) classes.push(`sp-bg-${tokenToClassSlug(props.backgroundColor)}`);
  if (props.keyline) classes.push(`sp-keyline-${props.keyline}`);
  if (props.radius) classes.push(`sp-radius-${props.radius.replace('radius.', '')}`);
  if (props.elevation) classes.push(`sp-elevation-${props.elevation.replace('elevation.', '')}`);
  if (props.width) classes.push(`sp-width-${tokenToClassSlug(props.width)}`);
  return classes;
}

export function buildGapClassName(gap?: SpacingToken): string | undefined {
  return gap ? `sp-gap-${tokenToClassSlug(gap)}` : undefined;
}

export function joinClasses(...parts: Array<string | undefined | false>): string {
  return parts.filter(Boolean).join(' ');
}
