/** Spacing, radii, elevation and type scale. */

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 28,
  xxxl: 40,
} as const;

export const radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 22,
  pill: 999,
} as const;

export const typography = {
  display: { fontSize: 28, fontWeight: '700' as const, letterSpacing: -0.4 },
  title: { fontSize: 22, fontWeight: '700' as const, letterSpacing: -0.2 },
  heading: { fontSize: 18, fontWeight: '700' as const },
  subheading: { fontSize: 16, fontWeight: '600' as const },
  body: { fontSize: 15, fontWeight: '400' as const },
  bodyStrong: { fontSize: 15, fontWeight: '600' as const },
  label: { fontSize: 13, fontWeight: '600' as const },
  caption: { fontSize: 12, fontWeight: '400' as const },
  micro: { fontSize: 11, fontWeight: '600' as const, letterSpacing: 0.4 },
} as const;

/** Minimum tappable size, per platform accessibility guidance. */
export const MIN_TOUCH_TARGET = 44;

/**
 * Space a KeyboardAwareScrollView must keep below the focused input.
 *
 * The keyboard is only part of it: these screens also have a StickyActionBar between
 * the scroll view and the keyboard, so scrolling just clear of the keys still leaves
 * the focused field behind the Save button. This covers the bar (a 44pt button plus
 * 16pt padding top and bottom) with room to breathe.
 */
export const KEYBOARD_BOTTOM_OFFSET = MIN_TOUCH_TARGET + 32 + 28;
