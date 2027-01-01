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
5. Dark mode is a deep cool slate-blue theme with translucent frosted "glace" surfaces (lower fill alpha + stronger backdrop blur), soft highlight edges, and ambient blue/cyan glows for depth. Menus/dialogs remain frosted (blurred) so background content does not bleed through.
6. Light mode is the white + light-blue counterpart of the dark theme: a pale ice-blue page, near-white blue-tinted cards and popovers, light-blue frosted controls/tracks, blue-tinted borders and shadows, and blue/cyan ambient glows.

## Color tokens (HSL triplets)

| CSS variable | Meaning | Light | Dark |
| --- | --- | --- | --- |
| `--background` | Page/base background | `214 48% 95%` | `224 42% 10%` |
| `--foreground` | Primary text | `222 47% 13%` | `214 32% 93%` |
| `--card` | Card/base glass tint | `210 60% 99%` | `220 34% 18%` |
| `--card-foreground` | Text on cards | `222 47% 13%` | `214 32% 93%` |
| `--popover` | Menus, popovers, dialogs | `210 55% 98%` | `220 34% 20%` |
| `--popover-foreground` | Text on menus | `222 47% 13%` | `214 32% 93%` |
| `--glass` | Smoked-glass tint for controls, tracks, badges | `212 52% 88%` | `218 32% 24%` |
| `--primary` | Brand / interactive accent | `217 91% 56%` | `217 91% 62%` |
| `--primary-foreground` | Text on primary | `210 40% 98%` | `214 32% 97%` |
| `--secondary` | Secondary badges/buttons | `212 45% 90%` | `218 30% 24%` |
| `--secondary-foreground` | Text on secondary | `222 47% 13%` | `214 32% 93%` |
| `--muted` | Subtle fills, skeleton, hover | `213 40% 91%` | `218 28% 22%` |
| `--muted-foreground` | Secondary text | `215 22% 40%` | `215 22% 68%` |
| `--accent` | Hover/selected accent fill | `212 50% 88%` | `218 30% 26%` |
| `--accent-foreground` | Text on accent | `222 47% 13%` | `214 32% 93%` |
| `--destructive` | Danger actions | `0 72% 51%` | `0 68% 58%` |
| `--destructive-foreground` | Text on destructive | `210 40% 98%` | `214 32% 97%` |
| `--border` | Default borders | `213 38% 76%` | `218 24% 30%` |
| `--input` | Input borders | `213 36% 70%` | `218 24% 34%` |
| `--ring` | Focus ring | `217 91% 56%` | `217 91% 62%` |
| `--chart-1` | Primary chart series | `217 91% 56%` | `217 91% 62%` |
| `--chart-2` | On-time series | `158 68% 34%` | `158 64% 52%` |
| `--chart-3` | Late series | `38 90% 42%` | `38 85% 58%` |
| `--chart-4` | Series 4 | `228 72% 62%` | `213 94% 70%` |
| `--chart-5` | Series 5 | `199 89% 48%` | `199 89% 60%` |
| `--success` | On-time / success status | `158 68% 34%` | `158 64% 52%` |
| `--warning` | Late / warning status | `38 90% 42%` | `38 85% 58%` |
| `--danger` | Absent / error status | `0 72% 50%` | `0 72% 62%` |
| `--neutral` | Weekend / unknown status | `215 20% 46%` | `217 18% 52%` |
| `--overlay` | Modal scrim base | `222 47% 11%` | `225 45% 4%` |
| `--highlight` | Subtle glass edge highlight | `210 60% 99%` | `210 40% 98%` |
| `--ambient-primary` | Upper page glow | `217 91% 62%` | `217 91% 62%` |
| `--ambient-secondary` | Lower-right page glow | `199 89% 60%` | `199 89% 60%` |

## Surface classes

Generated in `@layer components`; each resolves `--surface-<role>-*` variables defined for both themes in `tokens.ts`.

| Class | Used by | Light (bg / border / blur) | Dark (bg / border / blur) |
| --- | --- | --- | --- |
| `.ds-card` | `Card`, stat tiles, tables, scanner, panels | `card / 0.68` · `border / 0.65` · `24px` | `card / 0.58` · `highlight / 0.10` · `24px` |
| `.ds-control` | Inputs, selects, textareas, outline buttons, switches, checkboxes, alerts | `glass / 0.48` · `border / 0.7` · `18px` | `glass / 0.42` · `highlight / 0.10` · `18px` |
| `.ds-menu` | Popovers, select/dropdown content, tooltips, toasts, chart tooltips | `popover / 0.80` · `border / 0.8` · `40px` | `popover / 0.72` · `highlight / 0.12` · `40px` |
| `.ds-dialog` | Dialogs, alert dialogs, sheets | `popover / 0.82` · `border / 0.8` · `48px` | `popover / 0.74` · `highlight / 0.12` · `48px` |
| `.ds-overlay` | Modal backdrops | `overlay / 0.26` · `10px` | `overlay / 0.52` · `10px` |
| `.ds-tab-track` | Tab bar track, menubar root | `glass / 0.48` · `border / 0.6` · `18px` | `glass / 0.38` · `highlight / 0.10` · `18px` |
| `.ds-tab-active` | Animated active-tab indicator | `card / 0.88` · `primary / 0.28` · `18px` | `card / 0.72` · `highlight / 0.14` · `18px` |
| `.ds-slider-track` | Range slider track | `glass / 0.62` · `border / 0.7` · `14px` | `glass / 0.55` · `highlight / 0.10` · `14px` |
| `.ds-slider-thumb` | Range slider thumb | `card / 0.95` · `primary / 0.7` · `14px` | `card / 0.88` · `primary / 0.75` · `14px` |
| `.ds-sticky-header` | Sticky table headers | `card / 0.84` · `border / 0.45` · `20px` | `card / 0.72` · `highlight / 0.06` · `20px` |
| `.ds-skeleton` | Loading skeletons | `muted / 0.85` | `muted / 0.55` |
| `.ds-progress` | Progress track | `glass / 0.7` · `border / 0.6` · `14px` | `glass / 0.5` · `highlight / 0.10` · `14px` |
| `.ds-badge-secondary` | Secondary badges | `secondary / 0.82` · `border / 0.6` · `14px` | `secondary / 0.62` · `highlight / 0.10` · `12px` |
| `.ds-avatar` | Avatar fallbacks | `muted / 0.82` · `border / 0.6` · `14px` | `glass / 0.55` · `highlight / 0.10` · `12px` |
| `.ds-row-hover` | Table row hover | `muted / 0.65` | `muted / 0.45` |
| `.ds-table-footer` | Table footer | `muted / 0.55` | `muted / 0.35` |

Hover and focus states are generated from `hover`/`focus` definitions on surface recipes (`.ds-control:hover`, `.ds-control:focus-visible`, `.ds-slider-thumb:hover`, `.ds-badge-secondary:hover`).

## Status, brand, and ambient helpers

- Status text: `.ds-status-on-time`, `.ds-status-late`, `.ds-status-absent`, `.ds-status-neutral` → `hsl(var(--success | --warning | --danger | --neutral))`.
- Status pill badges (10% fill / 25% border / status text): `.ds-pill-on-time`, `.ds-pill-late`, `.ds-pill-absent`, `.ds-pill-neutral`.
- Calendar day cells (15% fill / 30% border / status text): `.ds-day-on-time`, `.ds-day-late`, `.ds-day-absent`, `.ds-day-null`.
- Brand: `.ds-holographic-text` (`--primary` with soft glow), `.ds-glow` (primary halo shadow).
- Page ambience: `.ds-ambient` uses linear gradient `--ambient-from → --ambient-via → --ambient-to` plus two radial glows using `--ambient-glow-primary-alpha` (`0.16` light / `0.16` dark) and `--ambient-glow-secondary-alpha` (`0.12` light / `0.10` dark).
