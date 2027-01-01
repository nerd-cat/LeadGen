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
}

const lightColors: ColorTokens = {
  background: '210 40% 96%',
  foreground: '222 47% 11%',
  card: '0 0% 100%',
  cardForeground: '222 47% 11%',
  popover: '0 0% 100%',
  popoverForeground: '222 47% 11%',
  glass: '210 45% 90%',
  primary: '221.2 83.2% 53.3%',
  primaryForeground: '210 40% 98%',
  secondary: '210 40% 92%',
  secondaryForeground: '222 47% 11%',
  muted: '210 40% 92%',
  mutedForeground: '215.4 16.3% 40%',
  accent: '210 40% 90%',
  accentForeground: '222 47% 11%',
  destructive: '0 72% 51%',
  destructiveForeground: '210 40% 98%',
  border: '214 28% 80%',
  input: '214 28% 76%',
  ring: '222 47% 20%',
  chart1: '221.2 83.2% 53.3%',
  chart2: '160.1 76.4% 36%',
  chart3: '34.9 82.8% 45%',
  chart4: '280.7 72.3% 55%',
  chart5: '215.9 82.9% 58%',
  success: '152 70% 34%',
  warning: '35 90% 40%',
  danger: '0 72% 48%',
  neutral: '215 14% 42%',
  overlay: '222 47% 11%',
  highlight: '0 0% 100%',
  ambientPrimary: '221.2 83.2% 53.3%',
  ambientSecondary: '199 89% 55%',
};

const darkColors: ColorTokens = {
  background: '224 48% 5.5%',
  foreground: '210 25% 96%',
  card: '220 26% 17%',
  cardForeground: '210 25% 96%',
  popover: '222 32% 13%',
  popoverForeground: '210 25% 96%',
  glass: '213 26% 22%',
  primary: '217.2 91.2% 62%',
  primaryForeground: '210 25% 98%',
  secondary: '215 22% 15%',
  secondaryForeground: '210 25% 96%',
  muted: '215 22% 15%',
  mutedForeground: '215 15% 62%',
  accent: '215 22% 18%',
  accentForeground: '210 25% 96%',
  destructive: '0 62% 42%',
  destructiveForeground: '210 25% 98%',
  border: '215 20% 22%',
  input: '215 20% 20%',
  ring: '217.2 91.2% 62%',
  chart1: '217.2 91.2% 62%',
  chart2: '160.1 76.4% 42%',
  chart3: '34.9 82.8% 52%',
  chart4: '280.7 72.3% 60%',
  chart5: '215.9 82.9% 64%',
  success: '152 65% 48%',
  warning: '38 92% 58%',
  danger: '0 72% 60%',
  neutral: '215 15% 58%',
  overlay: '224 60% 2%',
  highlight: '210 40% 96%',
  ambientPrimary: '217.2 91.2% 60%',
  ambientSecondary: '199 89% 55%',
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
      'hsl(var(--card) / 0.72)',
      'hsl(var(--border) / 0.95)',
      '20px',
      '0 8px 32px rgba(15, 23, 42, 0.06), 0 0 24px -8px hsl(var(--primary) / 0.14)'
    ),
    control: states(
      surface('hsl(var(--glass) / 0.65)', 'hsl(var(--border) / 0.95)', '16px', '0 1px 2px rgba(15, 23, 42, 0.04)'),
      { backgroundColor: 'hsl(var(--glass) / 0.9)' },
      { borderColor: 'hsl(var(--primary) / 0.6)', backgroundColor: 'hsl(var(--card) / 0.9)' }
    ),
    menu: surface('hsl(var(--popover) / 0.92)', 'hsl(var(--border) / 0.9)', '24px', '0 18px 48px rgba(15, 23, 42, 0.12)'),
    dialog: surface('hsl(var(--background) / 0.94)', 'hsl(var(--border) / 0.9)', '28px', '0 24px 64px rgba(15, 23, 42, 0.18)'),
    overlay: surface('hsl(var(--overlay) / 0.32)', 'transparent', '4px'),
    tabTrack: surface('hsl(var(--glass) / 0.6)', 'hsl(var(--border) / 0.8)', '16px', '0 1px 2px rgba(15, 23, 42, 0.04)'),
    tabActive: surface('hsl(var(--card) / 0.95)', 'hsl(var(--border) / 0.9)', '16px', '0 2px 8px rgba(15, 23, 42, 0.08)'),
    sliderTrack: surface('hsl(var(--glass) / 0.8)', 'hsl(var(--border) / 0.9)', '12px'),
    sliderThumb: states(
      surface('hsl(var(--card) / 0.95)', 'hsl(var(--primary) / 0.65)', '12px', '0 2px 8px rgba(15, 23, 42, 0.12)'),
      { backgroundColor: 'hsl(var(--card))' }
    ),
    stickyHeader: surface('hsl(var(--card) / 0.92)', 'transparent', '18px'),
    skeleton: surface('hsl(var(--muted) / 0.95)', 'transparent', '0px'),
    progress: surface('hsl(var(--glass) / 0.85)', 'hsl(var(--border) / 0.9)', '12px'),
    badgeSecondary: states(
      surface('hsl(var(--secondary) / 0.9)', 'hsl(var(--border) / 0.9)', '12px'),
      { backgroundColor: 'hsl(var(--secondary))' }
    ),
    avatar: surface('hsl(var(--muted) / 0.9)', 'hsl(var(--border) / 0.9)', '12px'),
    rowHover: surface('hsl(var(--muted) / 0.75)', 'transparent', '0px'),
    tableFooter: surface('hsl(var(--muted) / 0.65)', 'transparent', '0px'),
  },
  ambient: {
    from: 'hsl(210 40% 96%)',
    via: 'hsl(210 50% 92%)',
    to: 'hsl(214 60% 88%)',
    glowPrimaryAlpha: 0.12,
    glowSecondaryAlpha: 0.08,
  },
};

export const darkTheme: ThemeTokens = {
  colors: darkColors,
  surfaces: {
    card: surface(
      'hsl(var(--card) / 0.74)',
      'hsl(var(--highlight) / 0.14)',
      '20px',
      '0 10px 36px rgba(0, 0, 0, 0.34), 0 1px 0 hsl(var(--highlight) / 0.06), 0 0 24px -8px hsl(var(--primary) / 0.24)'
    ),
    control: states(
      surface('hsl(var(--glass) / 0.35)', 'hsl(var(--highlight) / 0.12)', '16px', '0 1px 2px rgba(0, 0, 0, 0.22)'),
      { backgroundColor: 'hsl(var(--glass) / 0.5)' },
      { borderColor: 'hsl(var(--primary) / 0.55)', backgroundColor: 'hsl(var(--glass) / 0.55)' }
    ),
    menu: surface('hsl(var(--popover) / 0.88)', 'hsl(var(--highlight) / 0.12)', '24px', '0 18px 48px rgba(0, 0, 0, 0.45)'),
    dialog: surface('hsl(var(--background) / 0.88)', 'hsl(var(--highlight) / 0.12)', '28px', '0 24px 64px rgba(0, 0, 0, 0.55)'),
    overlay: surface('hsl(var(--overlay) / 0.6)', 'transparent', '4px'),
    tabTrack: surface('hsl(var(--glass) / 0.18)', 'hsl(var(--highlight) / 0.08)', '16px', '0 1px 2px rgba(0, 0, 0, 0.2)'),
    tabActive: surface('hsl(var(--glass) / 0.42)', 'hsl(var(--highlight) / 0.12)', '16px', '0 2px 10px rgba(0, 0, 0, 0.3)'),
    sliderTrack: surface('hsl(var(--glass) / 0.35)', 'hsl(var(--highlight) / 0.12)', '12px'),
    sliderThumb: states(
      surface('hsl(var(--card) / 0.85)', 'hsl(var(--highlight) / 0.28)', '12px', '0 2px 8px rgba(0, 0, 0, 0.35)'),
      { backgroundColor: 'hsl(var(--card))' }
    ),
    stickyHeader: surface('hsl(var(--card) / 0.85)', 'transparent', '18px'),
    skeleton: surface('hsl(var(--muted) / 0.75)', 'transparent', '0px'),
    progress: surface('hsl(var(--glass) / 0.3)', 'hsl(var(--highlight) / 0.1)', '12px'),
    badgeSecondary: states(
      surface('hsl(var(--glass) / 0.38)', 'hsl(var(--highlight) / 0.12)', '12px'),
      { backgroundColor: 'hsl(var(--glass) / 0.55)' }
    ),
    avatar: surface('hsl(var(--glass) / 0.35)', 'hsl(var(--highlight) / 0.12)', '12px'),
    rowHover: surface('hsl(var(--muted) / 0.6)', 'transparent', '0px'),
    tableFooter: surface('hsl(var(--muted) / 0.4)', 'transparent', '0px'),
  },
  ambient: {
    from: 'hsl(224 48% 5.5%)',
    via: 'hsl(222 40% 9%)',
    to: 'hsl(224 55% 11%)',
    glowPrimaryAlpha: 0.1,
    glowSecondaryAlpha: 0.07,
  },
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
