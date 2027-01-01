/**
 * LeadGen strict design system — canonical color tokens.
 *
 * This file is the ONLY place where light and dark theme colors are defined.
 * `scripts/generate-design-system.ts` turns these tokens into
 * `src/design-system/generated.css` (CSS custom properties + `.ds-*` surface
 * classes). Never edit `generated.css` by hand and never hardcode raw
 * background/border colors in components — add or change a token here instead.
 *
 * All colors are HSL triplets without `hsl(...)` wrapper so Tailwind's
 * `hsl(var(--token) / <alpha>)` syntax and CSS `hsl(var(--token) / <alpha>)`
 * both work.
 */

export type Hsl = string;

/** Semantic color roles shared by both themes. */
export interface ColorTokens {
  background: Hsl;
  foreground: Hsl;
  card: Hsl;
  cardForeground: Hsl;
  popover: Hsl;
  popoverForeground: Hsl;
  /** Tinted glass base used by controls, tracks, badges, and tabs. */
  glass: Hsl;
  primary: Hsl;
  primaryForeground: Hsl;
  secondary: Hsl;
  secondaryForeground: Hsl;
  muted: Hsl;
  mutedForeground: Hsl;
  accent: Hsl;
  accentForeground: Hsl;
  destructive: Hsl;
  destructiveForeground: Hsl;
  border: Hsl;
  input: Hsl;
  ring: Hsl;
  chart1: Hsl;
  chart2: Hsl;
  chart3: Hsl;
  chart4: Hsl;
  chart5: Hsl;
  /** Attendance / calendar status hues. */
  success: Hsl;
  warning: Hsl;
  danger: Hsl;
  neutral: Hsl;
  /** Modal scrim base. */
  overlay: Hsl;
  /** Light edge used for subtle glass highlights. */
  highlight: Hsl;
  /** Ambient page glow accents. */
  ambientPrimary: Hsl;
  ambientSecondary: Hsl;
}

/** Resolved CSS values for one surface recipe. */
export interface SurfaceRecipe {
  backgroundColor: string;
  borderColor: string;
  backdropBlur?: string;
  boxShadow?: string;
}

/** A surface recipe with optional hover/focus states. */
export interface SurfaceDefinition {
  base: SurfaceRecipe;
  hover?: Partial<SurfaceRecipe>;
  focus?: Partial<SurfaceRecipe>;
}

/** Every surface role used across the UI, in both themes. */
export interface ThemeTokens {
  colors: ColorTokens;
  surfaces: {
    /** Main glass cards and stat tiles. */
    card: SurfaceDefinition;
    /** Inputs, selects, textareas, outline buttons, switches, checkboxes. */
    control: SurfaceDefinition;
    /** Popovers, select/dropdown content, and chart tooltips. */
    menu: SurfaceDefinition;
    /** Dialogs, alert dialogs, and sheets. */
    dialog: SurfaceDefinition;
    /** Modal backdrop scrim. */
    overlay: SurfaceDefinition;
    /** Tab bar track and animated active-tab indicator. */
    tabTrack: SurfaceDefinition;
    tabActive: SurfaceDefinition;
    /** Range slider track and thumb. */
    sliderTrack: SurfaceDefinition;
    sliderThumb: SurfaceDefinition;
    /** Sticky table headers. */
    stickyHeader: SurfaceDefinition;
    /** Loading skeletons and progress track. */
    skeleton: SurfaceDefinition;
    progress: SurfaceDefinition;
    /** Secondary badges and avatars. */
    badgeSecondary: SurfaceDefinition;
    avatar: SurfaceDefinition;
    /** Table row hover and footer. */
    rowHover: SurfaceDefinition;
    tableFooter: SurfaceDefinition;
  };
  /** Ambient background gradient stops ( CSS values ). */
  ambient: {
    from: string;
    via: string;
    to: string;
    glowPrimaryAlpha: number;
    glowSecondaryAlpha: number;
  };
  /** Blur applied to the page behind any open popup (dialog, calendar, menu). */
  popupBackdropBlur: string;
}

const lightColors: ColorTokens = {
  background: '220 33% 97%',
  foreground: '222 47% 11%',
  card: '0 0% 100%',
  cardForeground: '222 47% 11%',
  popover: '0 0% 100%',
  popoverForeground: '222 47% 11%',
  glass: '220 30% 93%',
  primary: '221 83% 54%',
  primaryForeground: '210 40% 98%',
  secondary: '220 24% 94%',
  secondaryForeground: '222 47% 11%',
  muted: '220 24% 94%',
  mutedForeground: '220 10% 42%',
  accent: '220 24% 92%',
  accentForeground: '222 47% 11%',
  destructive: '0 72% 51%',
  destructiveForeground: '210 40% 98%',
  border: '220 18% 84%',
  input: '220 18% 80%',
  ring: '221 83% 54%',
  chart1: '221 83% 54%',
  chart2: '160 72% 36%',
  chart3: '35 88% 46%',
  chart4: '262 70% 58%',
  chart5: '200 80% 52%',
  success: '152 68% 35%',
  warning: '38 90% 42%',
  danger: '0 72% 50%',
  neutral: '220 10% 46%',
  overlay: '222 47% 11%',
  highlight: '0 0% 100%',
  ambientPrimary: '221 83% 54%',
  ambientSecondary: '225 75% 68%',
};

const darkColors: ColorTokens = {
  background: '224 42% 10%',
  foreground: '214 32% 93%',
  card: '220 34% 18%',
  cardForeground: '214 32% 93%',
  popover: '220 34% 20%',
  popoverForeground: '214 32% 93%',
  glass: '218 32% 24%',
  primary: '217 91% 62%',
  primaryForeground: '214 32% 97%',
  secondary: '218 30% 24%',
  secondaryForeground: '214 32% 93%',
  muted: '218 28% 22%',
  mutedForeground: '215 22% 68%',
  accent: '218 30% 26%',
  accentForeground: '214 32% 93%',
  destructive: '0 68% 58%',
  destructiveForeground: '214 32% 97%',
  border: '218 24% 30%',
  input: '218 24% 34%',
  ring: '217 91% 62%',
  chart1: '217 91% 62%',
  chart2: '158 64% 52%',
  chart3: '38 85% 58%',
  chart4: '213 94% 70%',
  chart5: '199 89% 60%',
  success: '158 64% 52%',
  warning: '38 85% 58%',
  danger: '0 72% 62%',
  neutral: '217 18% 52%',
  overlay: '225 45% 4%',
  highlight: '210 40% 98%',
  ambientPrimary: '217 91% 62%',
  ambientSecondary: '199 89% 60%',
};

const surface = (
  backgroundColor: string,
  borderColor: string,
  backdropBlur = '16px',
  boxShadow = 'none'
): SurfaceDefinition => ({
  base: { backgroundColor, borderColor, backdropBlur, boxShadow },
});

const states = (
  definition: SurfaceDefinition,
  hover?: Partial<SurfaceRecipe>,
  focus?: Partial<SurfaceRecipe>
): SurfaceDefinition => ({ ...definition, hover, focus });

export const lightTheme: ThemeTokens = {
  colors: lightColors,
  surfaces: {
    card: surface(
      'hsl(var(--card) / 0.62)',
      'hsl(var(--highlight) / 0.75)',
      '22px',
      '0 10px 36px rgba(15, 23, 42, 0.08), inset 0 1px 0 hsl(var(--highlight) / 0.9), 0 0 28px -10px hsl(var(--primary) / 0.18)'
    ),
    control: states(
      surface('hsl(var(--glass) / 0.58)', 'hsl(var(--highlight) / 0.8)', '18px', 'inset 0 1px 0 hsl(var(--highlight) / 0.9)'),
      { backgroundColor: 'hsl(var(--glass) / 0.8)', borderColor: 'hsl(var(--border) / 0.9)' },
      { borderColor: 'hsl(var(--primary) / 0.6)', backgroundColor: 'hsl(var(--card) / 0.9)' }
    ),
    menu: surface('hsl(var(--popover) / 0.82)', 'hsl(var(--highlight) / 0.8)', '40px', '0 20px 56px rgba(15, 23, 42, 0.14), inset 0 1px 0 hsl(var(--highlight) / 0.9)'),
    dialog: surface('hsl(var(--background) / 0.84)', 'hsl(var(--highlight) / 0.8)', '48px', '0 28px 72px rgba(15, 23, 42, 0.2), inset 0 1px 0 hsl(var(--highlight) / 0.9)'),
    overlay: surface('hsl(var(--overlay) / 0.28)', 'transparent', '10px'),
    tabTrack: surface('hsl(var(--glass) / 0.55)', 'hsl(var(--highlight) / 0.7)', '18px', 'inset 0 1px 0 hsl(var(--highlight) / 0.8)'),
    tabActive: surface('hsl(var(--card) / 0.86)', 'hsl(var(--border) / 0.8)', '18px', '0 4px 12px rgba(15, 23, 42, 0.08), inset 0 1px 0 hsl(var(--highlight) / 0.9)'),
    sliderTrack: surface('hsl(var(--glass) / 0.7)', 'hsl(var(--highlight) / 0.8)', '14px'),
    sliderThumb: states(
      surface('hsl(var(--card) / 0.92)', 'hsl(var(--primary) / 0.6)', '14px', '0 4px 10px rgba(15, 23, 42, 0.12), inset 0 1px 0 hsl(var(--highlight) / 0.9)'),
      { backgroundColor: 'hsl(var(--card))' }
    ),
    stickyHeader: surface('hsl(var(--card) / 0.84)', 'transparent', '20px'),
    skeleton: surface('hsl(var(--muted) / 0.9)', 'transparent', '0px'),
    progress: surface('hsl(var(--glass) / 0.75)', 'hsl(var(--highlight) / 0.8)', '14px'),
    badgeSecondary: states(
      surface('hsl(var(--secondary) / 0.82)', 'hsl(var(--highlight) / 0.8)', '14px'),
      { backgroundColor: 'hsl(var(--secondary) / 0.95)' }
    ),
    avatar: surface('hsl(var(--muted) / 0.82)', 'hsl(var(--highlight) / 0.8)', '14px'),
    rowHover: surface('hsl(var(--muted) / 0.65)', 'transparent', '0px'),
    tableFooter: surface('hsl(var(--muted) / 0.55)', 'transparent', '0px'),
  },
  ambient: {
    from: 'hsl(220 33% 97%)',
    via: 'hsl(220 28% 94%)',
    to: 'hsl(225 35% 91%)',
    glowPrimaryAlpha: 0.1,
    glowSecondaryAlpha: 0.06,
  },
  popupBackdropBlur: '14px',
};

export const darkTheme: ThemeTokens = {
  colors: darkColors,
  surfaces: {
    card: surface(
      'hsl(var(--card) / 0.58)',
      'hsl(var(--highlight) / 0.10)',
      '24px',
      '0 14px 44px rgba(2, 6, 16, 0.42), inset 0 1px 0 hsl(var(--highlight) / 0.10), 0 0 0 1px hsl(var(--primary) / 0.04)'
    ),
    control: states(
      surface('hsl(var(--glass) / 0.42)', 'hsl(var(--highlight) / 0.10)', '18px', 'inset 0 1px 0 hsl(var(--highlight) / 0.08)'),
      { backgroundColor: 'hsl(var(--glass) / 0.62)', borderColor: 'hsl(var(--highlight) / 0.18)' },
      { borderColor: 'hsl(var(--primary) / 0.72)', backgroundColor: 'hsl(var(--glass) / 0.68)' }
    ),
    menu: surface(
      'hsl(var(--popover) / 0.72)',
      'hsl(var(--highlight) / 0.12)',
      '40px',
      '0 24px 64px rgba(2, 6, 16, 0.55), inset 0 1px 0 hsl(var(--highlight) / 0.10)'
    ),
    dialog: surface(
      'hsl(var(--popover) / 0.74)',
      'hsl(var(--highlight) / 0.12)',
      '48px',
      '0 28px 80px rgba(2, 6, 16, 0.62), inset 0 1px 0 hsl(var(--highlight) / 0.10)'
    ),
    overlay: surface('hsl(var(--overlay) / 0.52)', 'transparent', '10px'),
    tabTrack: surface('hsl(var(--glass) / 0.38)', 'hsl(var(--highlight) / 0.10)', '18px', 'inset 0 1px 0 hsl(var(--highlight) / 0.06)'),
    tabActive: surface(
      'hsl(var(--card) / 0.72)',
      'hsl(var(--highlight) / 0.14)',
      '18px',
      '0 6px 18px rgba(2, 6, 16, 0.28), inset 0 1px 0 hsl(var(--highlight) / 0.12)'
    ),
    sliderTrack: surface('hsl(var(--glass) / 0.55)', 'hsl(var(--highlight) / 0.10)', '14px'),
    sliderThumb: states(
      surface('hsl(var(--card) / 0.88)', 'hsl(var(--primary) / 0.75)', '14px', '0 4px 14px rgba(2, 6, 16, 0.4), inset 0 1px 0 hsl(var(--highlight) / 0.14)'),
      { backgroundColor: 'hsl(var(--popover) / 0.95)' }
    ),
    stickyHeader: surface('hsl(var(--card) / 0.72)', 'hsl(var(--highlight) / 0.06)', '20px'),
    skeleton: surface('hsl(var(--muted) / 0.55)', 'transparent', '0px'),
    progress: surface('hsl(var(--glass) / 0.5)', 'hsl(var(--highlight) / 0.10)', '14px'),
    badgeSecondary: states(
      surface('hsl(var(--secondary) / 0.62)', 'hsl(var(--highlight) / 0.10)', '12px'),
      { backgroundColor: 'hsl(var(--secondary) / 0.82)' }
    ),
    avatar: surface('hsl(var(--glass) / 0.55)', 'hsl(var(--highlight) / 0.10)', '12px'),
    rowHover: surface('hsl(var(--muted) / 0.45)', 'transparent', '0px'),
    tableFooter: surface('hsl(var(--muted) / 0.35)', 'transparent', '0px'),
  },
  ambient: {
    from: 'hsl(224 42% 10%)',
    via: 'hsl(220 38% 12%)',
    to: 'hsl(228 36% 11%)',
    glowPrimaryAlpha: 0.16,
    glowSecondaryAlpha: 0.10,
  },
  popupBackdropBlur: '14px',
};

/** CSS custom property name for each ColorTokens key. */
export const colorVariableNames: Record<keyof ColorTokens, string> = {
  background: '--background',
  foreground: '--foreground',
  card: '--card',
  cardForeground: '--card-foreground',
  popover: '--popover',
  popoverForeground: '--popover-foreground',
  glass: '--glass',
  primary: '--primary',
  primaryForeground: '--primary-foreground',
  secondary: '--secondary',
  secondaryForeground: '--secondary-foreground',
  muted: '--muted',
  mutedForeground: '--muted-foreground',
  accent: '--accent',
  accentForeground: '--accent-foreground',
  destructive: '--destructive',
  destructiveForeground: '--destructive-foreground',
  border: '--border',
  input: '--input',
  ring: '--ring',
  chart1: '--chart-1',
  chart2: '--chart-2',
  chart3: '--chart-3',
  chart4: '--chart-4',
  chart5: '--chart-5',
  success: '--success',
  warning: '--warning',
  danger: '--danger',
  neutral: '--neutral',
  overlay: '--overlay',
  highlight: '--highlight',
  ambientPrimary: '--ambient-primary',
  ambientSecondary: '--ambient-secondary',
};

/** CSS class name for each surface role. */
export const surfaceClassNames: Record<keyof ThemeTokens['surfaces'], string> = {
  card: 'ds-card',
  control: 'ds-control',
  menu: 'ds-menu',
  dialog: 'ds-dialog',
  overlay: 'ds-overlay',
  tabTrack: 'ds-tab-track',
  tabActive: 'ds-tab-active',
  sliderTrack: 'ds-slider-track',
  sliderThumb: 'ds-slider-thumb',
  stickyHeader: 'ds-sticky-header',
  skeleton: 'ds-skeleton',
  progress: 'ds-progress',
  badgeSecondary: 'ds-badge-secondary',
  avatar: 'ds-avatar',
  rowHover: 'ds-row-hover',
  tableFooter: 'ds-table-footer',
};

export const themes = { light: lightTheme, dark: darkTheme } as const;
