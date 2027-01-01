# LeadGen Design System

Single source of truth for **all** UI colors in both light and dark themes.

## Files

| File | Role |
| --- | --- |
| `src/design-system/tokens.ts` | Canonical typed light/dark color tokens, surface recipes, and ambient gradient settings. **The only place colors are authored.** |
| `scripts/generate-design-system.ts` | Generates the CSS block from `tokens.ts` into `globals.css`; `--check` verifies it is current. |
| `src/app/globals.css` | Contains the generated block between `/* BEGIN GENERATED DESIGN SYSTEM */` and `/* END GENERATED DESIGN SYSTEM */`. Do not hand-edit inside the markers. |
| `tailwind.config.ts` | Exposes the same CSS variables as Tailwind color utilities (`bg-primary`, `text-muted-foreground`, `text-success`, …). |

```bash
bun run design-system         # regenerate the CSS block after editing tokens.ts
bun run design-system:check   # fail if globals.css is stale (run in CI / before commits)
```

## Strict rules

1. **Never author colors in components.** No raw Tailwind palette colors (`bg-black/45`, `border-white/15`, `text-green-500`, `bg-slate-900`, …) and no ad-hoc glass alpha classes (`bg-glass/20`, `bg-card/45`, …).
2. Use a semantic `.ds-*` surface class (table below) for every panel, control, menu, overlay, tab, slider, badge, and row hover state.
3. Use semantic token utilities for text/icons/accents: `text-foreground`, `text-muted-foreground`, `text-primary`, `bg-primary`, `bg-destructive`, `text-success`, `text-warning`, `text-danger`, `text-neutral`, `ds-status-*`, `ds-pill-*`, `ds-day-*`.
4. To introduce a new color or surface, add it to **both** `lightTheme` and `darkTheme` in `src/design-system/tokens.ts`, regenerate, then use its generated class/token.
5. Dark mode is deep navy glass (not washed-out white): glass surfaces use translucent low-alpha fills over a very dark background, stronger blur, and subtle highlight edges (`highlight / 0.10–0.18`) so panels read as frosted glass without turning milky.

## Color tokens (HSL triplets)

| CSS variable | Meaning | Light | Dark |
| --- | --- | --- | --- |
| `--background` | Page/base background | `210 40% 96%` | `224 48% 5.5%` |
| `--foreground` | Primary text | `222 47% 11%` | `210 25% 96%` |
| `--card` | Card/base glass tint | `0 0% 100%` | `220 26% 17%` |
| `--card-foreground` | Text on cards | `222 47% 11%` | `210 25% 96%` |
| `--popover` | Menus, popovers, dialogs | `0 0% 100%` | `222 32% 13%` |
| `--popover-foreground` | Text on menus | `222 47% 11%` | `210 25% 96%` |
| `--glass` | Smoked-glass tint for controls, tracks, badges | `210 45% 90%` | `214 28% 28%` |
| `--primary` | Brand / interactive accent | `221.2 83.2% 53.3%` | `217.2 91.2% 64%` |
| `--primary-foreground` | Text on primary | `210 40% 98%` | `210 25% 98%` |
| `--secondary` | Secondary badges/buttons | `210 40% 92%` | `215 22% 16%` |
| `--secondary-foreground` | Text on secondary | `222 47% 11%` | `210 25% 96%` |
| `--muted` | Subtle fills, skeleton, hover | `210 40% 92%` | `215 22% 16%` |
| `--muted-foreground` | Secondary text | `215.4 16.3% 40%` | `215 15% 66%` |
| `--accent` | Hover/selected accent fill | `210 40% 90%` | `215 24% 20%` |
| `--accent-foreground` | Text on accent | `222 47% 11%` | `210 25% 96%` |
| `--destructive` | Danger actions | `0 72% 51%` | `0 62% 44%` |
| `--destructive-foreground` | Text on destructive | `210 40% 98%` | `210 25% 98%` |
| `--border` | Default borders | `214 28% 80%` | `215 20% 26%` |
| `--input` | Input borders | `214 28% 76%` | `215 20% 24%` |
| `--ring` | Focus ring | `222 47% 20%` | `217.2 91.2% 64%` |
| `--chart-1` | Primary chart series | `221.2 83.2% 53.3%` | `217.2 91.2% 64%` |
| `--chart-2` | On-time series | `160.1 76.4% 36%` | `160.1 76.4% 44%` |
| `--chart-3` | Late series | `34.9 82.8% 45%` | `34.9 82.8% 54%` |
| `--chart-4` | Series 4 | `280.7 72.3% 55%` | `280.7 72.3% 62%` |
| `--chart-5` | Series 5 | `215.9 82.9% 58%` | `215.9 82.9% 66%` |
| `--success` | On-time / success status | `152 70% 34%` | `152 65% 48%` |
| `--warning` | Late / warning status | `35 90% 40%` | `38 92% 58%` |
| `--danger` | Absent / error status | `0 72% 48%` | `0 72% 60%` |
| `--neutral` | Weekend / unknown status | `215 14% 42%` | `215 15% 60%` |
| `--overlay` | Modal scrim base | `222 47% 11%` | `224 70% 2%` |
| `--highlight` | Subtle glass edge highlight | `0 0% 100%` | `210 40% 98%` |
| `--ambient-primary` | Upper page glow | `221.2 83.2% 53.3%` | `217.2 91.2% 62%` |
| `--ambient-secondary` | Lower-right page glow | `199 89% 55%` | `190 95% 60%` |

## Surface classes

Generated in `@layer components`; each resolves `--surface-<role>-*` variables defined for both themes in `tokens.ts`.

| Class | Used by | Light (bg / border / blur) | Dark (bg / border / blur) |
| --- | --- | --- | --- |
| `.ds-card` | `Card`, stat tiles, tables, scanner, panels | `card / 0.62` · `highlight / 0.75` · `22px` | `card / 0.58` · `highlight / 0.16` · `24px` |
| `.ds-control` | Inputs, selects, textareas, outline buttons, switches, checkboxes, alerts | `glass / 0.58` · `highlight / 0.8` · `18px` | `glass / 0.28` · `highlight / 0.14` · `20px` |
| `.ds-menu` | Popovers, select/dropdown content, tooltips, toasts, chart tooltips | `popover / 0.82` · `highlight / 0.8` · `26px` | `popover / 0.72` · `highlight / 0.14` · `28px` |
| `.ds-dialog` | Dialogs, alert dialogs, sheets | `background / 0.84` · `highlight / 0.8` · `30px` | `card / 0.72` · `highlight / 0.16` · `32px` |
| `.ds-overlay` | Modal backdrops | `overlay / 0.28` · `6px` | `overlay / 0.52` · `6px` |
| `.ds-tab-track` | Tab bar track, menubar root | `glass / 0.55` · `highlight / 0.7` · `18px` | `glass / 0.16` · `highlight / 0.1` · `20px` |
| `.ds-tab-active` | Animated active-tab indicator | `card / 0.86` · `border / 0.8` · `18px` | `glass / 0.46` · `highlight / 0.18` · `20px` |
| `.ds-slider-track` | Range slider track | `glass / 0.7` · `highlight / 0.8` · `14px` | `glass / 0.28` · `highlight / 0.14` · `14px` |
| `.ds-slider-thumb` | Range slider thumb | `card / 0.92` · `primary / 0.6` · `14px` | `card / 0.9` · `highlight / 0.32` · `14px` |
| `.ds-sticky-header` | Sticky table headers | `card / 0.84` · `20px` | `card / 0.72` · `20px` |
| `.ds-skeleton` | Loading skeletons | `muted / 0.9` | `muted / 0.6` |
| `.ds-progress` | Progress track | `glass / 0.75` · `highlight / 0.8` · `14px` | `glass / 0.24` · `highlight / 0.12` · `14px` |
| `.ds-badge-secondary` | Secondary badges | `secondary / 0.82` · `highlight / 0.8` · `14px` | `glass / 0.34` · `highlight / 0.14` · `14px` |
| `.ds-avatar` | Avatar fallbacks | `muted / 0.82` · `highlight / 0.8` · `14px` | `glass / 0.34` · `highlight / 0.14` · `14px` |
| `.ds-row-hover` | Table row hover | `muted / 0.65` | `muted / 0.55` |
| `.ds-table-footer` | Table footer | `muted / 0.55` | `muted / 0.34` |

Hover and focus states are generated from `hover`/`focus` definitions on surface recipes (`.ds-control:hover`, `.ds-control:focus-visible`, `.ds-slider-thumb:hover`, `.ds-badge-secondary:hover`).

## Status, brand, and ambient helpers

- Status text: `.ds-status-on-time`, `.ds-status-late`, `.ds-status-absent`, `.ds-status-neutral` → `hsl(var(--success | --warning | --danger | --neutral))`.
- Status pill badges (10% fill / 25% border / status text): `.ds-pill-on-time`, `.ds-pill-late`, `.ds-pill-absent`, `.ds-pill-neutral`.
- Calendar day cells (15% fill / 30% border / status text): `.ds-day-on-time`, `.ds-day-late`, `.ds-day-absent`, `.ds-day-null`.
- Brand: `.ds-holographic-text` (`--primary` with soft glow), `.ds-glow` (primary halo shadow).
- Page ambience: `.ds-ambient` uses linear gradient `--ambient-from → --ambient-via → --ambient-to` plus two radial glows using `--ambient-glow-primary-alpha` (`0.12` light / `0.10` dark) and `--ambient-glow-secondary-alpha` (`0.08` light / `0.07` dark).
