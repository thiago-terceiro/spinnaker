# Layout Primitives Reference (`@spinnaker/ui`)

Use `@spinnaker/ui` layout primitives instead of raw HTML elements or custom stylesheets.

## Primitives
- **`<Box>`**: Structural container supporting `padding`, `paddingX`, `paddingY`, `backgroundColor`, `keyline`, `radius`, `elevation`, `width`, `as` (`'div' | 'section' | 'article' | 'aside' | 'header' | 'main' | 'footer'`).
- **`<Stack>`**: Vertical flex layout (`gap`, `alignX`, `padding`, `width`, `backgroundColor`, `keyline`, `radius`).
- **`<Inline>`**: Horizontal flex layout (`gap`, `alignX`, `alignY`, `wrap`, `padding`, `width`).
- **`<Text>`**: Typographic primitive (`variant`: `'display' | 'heading' | 'subheading' | 'body' | 'caption' | 'mono'`, `color`: `'text.primary' | 'text.secondary' | 'text.muted' | 'text.accent' | 'text.success' | 'text.warning' | 'text.danger' | 'text.inverse'`, `tabular?: boolean`, `as?: 'p' | 'span' | 'h1' | 'h2' | 'h3' | 'h4' | 'label'`).
- **`<Button>`**: Accessible 44x44px-minimum action button (`variant`: `'primary' | 'secondary' | 'ghost' | 'danger'`, `size`: `'md' | 'lg'`, `aria-label`).

## Token Scales
- **Spacing**: `'space.0'` | `'space.050'` | `'space.100'` | `'space.150'` | `'space.200'` | `'space.300'` | `'space.400'` | `'space.500'` | `'space.600'` | `'space.800'` | `'space.1000'` | `'space.1200'`
- **Surfaces**: `'surface.canvas'` | `'surface.primary'` | `'surface.secondary'` | `'surface.accentSubtle'` | `'surface.successSubtle'` | `'surface.warningSubtle'` | `'surface.dangerSubtle'`
- **Keylines**: `'none'` | `'default'` (1px solid `border.keyline`) | `'strong'` | `'accent'` | `'danger'`
- **Fractional Widths**: `'auto'` | `'full'` | `'1/2'` | `'1/3'` | `'2/3'` | `'1/4'` | `'3/4'` (collapse cleanly to `100%` below `640px`).

## Canonical Example
```tsx
<Box padding="space.400" backgroundColor="surface.primary" keyline="default" radius="radius.md">
  <Stack gap="space.300">
    <Inline alignX="space-between" alignY="center" gap="space.200">
      <Text as="h2" variant="heading" color="text.primary">SEPA Settlement Batch</Text>
      <Button variant="primary" onClick={onApprove}>Approve Batch</Button>
    </Inline>
  </Stack>
</Box>
```
