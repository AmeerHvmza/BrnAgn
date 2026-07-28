/**
 * "Knight" design system: monochrome UI chrome (near-black stone to
 * off-white gold), sharp right-angle bordered panels, and Marcellus SC
 * (display) + Crimson Pro (body) typography. Color is deliberately reserved
 * for the character artwork and the one exception (danger/missed), so the
 * UI itself reads as tonal contrast, not hue -- per the provided mockups.
 *
 * Token KEYS are kept stable from the pre-reskin design system so every
 * existing screen/component automatically inherits the new look without a
 * repo-wide rename; only the underlying values (and font families) changed.
 */

export const colors = {
  background: '#0C0D0E',
  surface: '#171819',
  surfaceRaised: '#1F2022',
  border: '#F2EFE9',

  accent: '#F2EFE9', // "gold" in the mockup -- an off-white, not a literal gold hue
  accentMuted: '#5A5B5C',

  textPrimary: '#DFDCD3', // "parchment"
  textSecondary: '#8B8D90',
  textOnAccent: '#0C0D0E',

  success: '#C7C4BB', // "mystic" -- warm light grey, used for positive/active highlights
  danger: '#8A2C36', // the one deliberate color exception, for missed/danger states

  dayUpcoming: '#3A424A',
  dayComplete: '#F2EFE9',
  dayMissed: '#8A2C36',
  dayActiveBorder: '#F2EFE9',
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
} as const;

/** Sharp right-angle frames throughout -- radii are 0 except `pill` for genuinely circular elements (avatar frame, dots). */
export const radii = {
  sm: 0,
  md: 0,
  lg: 0,
  pill: 999,
} as const;

/**
 * 4-size type scale. `display`/`heading` use Marcellus SC (loaded via
 * @expo-google-fonts/marcellus-sc in app/_layout.tsx); `body`/`caption` use
 * Crimson Pro (@expo-google-fonts/crimson-pro). Falls back to the system
 * serif if fonts haven't finished loading yet, so nothing ever renders blank.
 */
export const typography = {
  display: {
    fontSize: 26,
    lineHeight: 32,
    fontWeight: '400' as const,
    fontFamily: 'MarcellusSC_400Regular',
    letterSpacing: 1.5,
  },
  heading: {
    fontSize: 17,
    lineHeight: 23,
    fontWeight: '400' as const,
    fontFamily: 'MarcellusSC_400Regular',
    letterSpacing: 1,
  },
  body: {
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '500' as const,
    fontFamily: 'CrimsonPro_500Medium',
  },
  caption: {
    fontSize: 12,
    lineHeight: 17,
    fontWeight: '600' as const,
    fontFamily: 'CrimsonPro_600SemiBold',
    letterSpacing: 0.5,
  },
};

/**
 * Category "color" is now a single accent (monochrome UI philosophy) rather
 * than six distinct hues -- kept as a per-category map for call-site
 * compatibility, but every entry now resolves to the same gold accent.
 */
export const categoryColors: Record<string, string> = {
  sleep: colors.accent,
  water: colors.accent,
  exercise: colors.accent,
  screen_time: colors.accent,
  mind: colors.accent,
  shower: colors.accent,
};
