/**
 * Injects the generated light/dark theme CSS block into `src/app/globals.css`
 * from `src/design-system/tokens.ts`.
 *
 * Usage:
 *   bun run scripts/generate-design-system.ts          # update globals.css block
 *   bun run scripts/generate-design-system.ts --check  # fail if out of date
 */

import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import {
  colorVariableNames,
  surfaceClassNames,
  themes,
  type SurfaceDefinition,
  type SurfaceRecipe,
  type ThemeTokens,
} from '../src/design-system/tokens';

const globalsPath = fileURLToPath(new URL('../src/app/globals.css', import.meta.url));
const BEGIN = '/* BEGIN GENERATED DESIGN SYSTEM */';
const END = '/* END GENERATED DESIGN SYSTEM */';
const checkOnly = process.argv.includes('--check');

function variableBlock(theme: ThemeTokens, selector: string): string {
  const lines: string[] = [`  ${selector} {`];
  const push = (line: string) => lines.push(`    ${line}`);
  for (const [key, name] of Object.entries(colorVariableNames)) {
    const value = theme.colors[key as keyof typeof theme.colors];
    push(`${name}: ${value};`);
  }
  push('--radius: 0.5rem;');
  push(`--ambient-from: ${theme.ambient.from};`);
  push(`--ambient-via: ${theme.ambient.via};`);
  push(`--ambient-to: ${theme.ambient.to};`);
  push(`--ambient-glow-primary-alpha: ${theme.ambient.glowPrimaryAlpha};`);
  push(`--ambient-glow-secondary-alpha: ${theme.ambient.glowSecondaryAlpha};`);
  push(`--popup-backdrop-blur: ${theme.popupBackdropBlur};`);

  for (const [role, definition] of Object.entries(theme.surfaces)) {
    const prefix = `--surface-${role.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`)}`;
    const emit = (recipe: SurfaceRecipe, suffix = '') => {
      push(`${prefix}-bg${suffix}: ${recipe.backgroundColor};`);
      push(`${prefix}-border${suffix}: ${recipe.borderColor};`);
      push(`${prefix}-blur${suffix}: ${recipe.backdropBlur ?? '0px'};`);
      push(`${prefix}-shadow${suffix}: ${recipe.boxShadow ?? 'none'};`);
    };
    emit(definition.base);
    if (definition.hover) {
      push(`/* hover overrides for ${role} */`);
      for (const [prop, value] of Object.entries(definition.hover)) {
        const key = prop === 'backgroundColor' ? 'bg' : prop === 'borderColor' ? 'border' : prop === 'backdropBlur' ? 'blur' : 'shadow';
        push(`${prefix}-${key}-hover: ${value};`);
      }
    }
    if (definition.focus) {
      push(`/* focus overrides for ${role} */`);
      for (const [prop, value] of Object.entries(definition.focus)) {
        const key = prop === 'backgroundColor' ? 'bg' : prop === 'borderColor' ? 'border' : prop === 'backdropBlur' ? 'blur' : 'shadow';
        push(`${prefix}-${key}-focus: ${value};`);
      }
    }
  }
  lines.push('  }');
  return lines.join('\n');
}

function surfaceClassBlock(definition: SurfaceDefinition, className: string, role: string): string {
  const prefix = `--surface-${role.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`)}`;
  const lines = [
    `  .${className} {`,
    `    background-color: var(${prefix}-bg);`,
    `    border-color: var(${prefix}-border);`,
    `    -webkit-backdrop-filter: blur(var(${prefix}-blur)) saturate(1.15);`,
    `    backdrop-filter: blur(var(${prefix}-blur)) saturate(1.15);`,
    `    box-shadow: var(${prefix}-shadow);`,
    '    transition: background-color 150ms ease, border-color 150ms ease, box-shadow 150ms ease;',
    '  }',
  ];
  if (definition.hover) {
    lines.push(`  .${className}:hover {`);
    if (definition.hover.backgroundColor) lines.push(`    background-color: var(${prefix}-bg-hover);`);
    if (definition.hover.borderColor) lines.push(`    border-color: var(${prefix}-border-hover);`);
    lines.push('  }');
  }
  if (definition.focus) {
    lines.push(`  .${className}:focus-visible {`);
    if (definition.focus.backgroundColor) lines.push(`    background-color: var(${prefix}-bg-focus);`);
    if (definition.focus.borderColor) lines.push(`    border-color: var(${prefix}-border-focus);`);
    lines.push('  }');
  }
  return lines.join('\n');
}

function generate(): string {
  const sections: string[] = [
    '@layer base {',
    variableBlock(themes.light, ':root'),
    '',
    variableBlock(themes.dark, '.dark'),
    '}',
    '',
    '@layer components {',
    '  .ds-ambient {',
    '    background:',
    '      radial-gradient(ellipse at top, hsl(var(--ambient-primary) / var(--ambient-glow-primary-alpha)), transparent 55%),',
    '      radial-gradient(ellipse at bottom right, hsl(var(--ambient-secondary) / var(--ambient-glow-secondary-alpha)), transparent 45%),',
    '      linear-gradient(to bottom right, var(--ambient-from), var(--ambient-via), var(--ambient-to));',
    '  }',
    '',
    // Blur the whole page behind any open popup (dialogs, calendars, popovers, menus)
    // without changing the popups' own translucent surfaces. Sits below Radix z-50
    // content and is click-through so outside clicks still close non-modal popups.
    '  body:has(.ds-dialog[data-state="open"], .ds-overlay[data-state="open"], .ds-menu[data-state="open"])::after {',
    '    content: "";',
    '    position: fixed;',
    '    inset: 0;',
    '    z-index: 40;',
    '    pointer-events: none;',
    '    -webkit-backdrop-filter: blur(var(--popup-backdrop-blur)) saturate(1.1);',
    '    backdrop-filter: blur(var(--popup-backdrop-blur)) saturate(1.1);',
    '  }',
    '',
    '  .ds-glow {',
    '    box-shadow: 0 0 24px -8px hsl(var(--primary) / 0.22);',
    '  }',
    '',
    '  .ds-holographic-text {',
    '    color: hsl(var(--primary));',
    '    text-shadow: 0 0 18px hsl(var(--primary) / 0.25);',
    '  }',
    '',
    '  .ds-status-on-time { color: hsl(var(--success)); }',
    '  .ds-status-late { color: hsl(var(--warning)); }',
    '  .ds-status-absent { color: hsl(var(--danger)); }',
    '  .ds-status-neutral { color: hsl(var(--neutral)); }',
    '',
    '  .ds-day-on-time {',
    '    background-color: hsl(var(--success) / 0.15);',
    '    border-color: hsl(var(--success) / 0.3);',
    '    color: hsl(var(--success));',
    '  }',
    '  .ds-day-late {',
    '    background-color: hsl(var(--warning) / 0.15);',
    '    border-color: hsl(var(--warning) / 0.3);',
    '    color: hsl(var(--warning));',
    '  }',
    '  .ds-day-absent {',
    '    background-color: hsl(var(--danger) / 0.15);',
    '    border-color: hsl(var(--danger) / 0.3);',
    '    color: hsl(var(--danger));',
    '  }',
    '  .ds-day-null {',
    '    background-color: hsl(var(--neutral) / 0.15);',
    '    border-color: hsl(var(--neutral) / 0.3);',
    '    color: hsl(var(--neutral));',
    '  }',
    '',
    '  .ds-pill-on-time {',
    '    background-color: hsl(var(--success) / 0.1);',
    '    border-color: hsl(var(--success) / 0.25);',
    '    color: hsl(var(--success));',
    '  }',
    '  .ds-pill-late {',
    '    background-color: hsl(var(--warning) / 0.1);',
    '    border-color: hsl(var(--warning) / 0.25);',
    '    color: hsl(var(--warning));',
    '  }',
    '  .ds-pill-absent {',
    '    background-color: hsl(var(--danger) / 0.1);',
    '    border-color: hsl(var(--danger) / 0.25);',
    '    color: hsl(var(--danger));',
    '  }',
    '  .ds-pill-neutral {',
    '    background-color: hsl(var(--neutral) / 0.1);',
    '    border-color: hsl(var(--neutral) / 0.25);',
    '    color: hsl(var(--neutral));',
    '  }',
    '',
  ];

  for (const [role, className] of Object.entries(surfaceClassNames)) {
    sections.push(surfaceClassBlock(themes.light.surfaces[role as keyof ThemeTokens['surfaces']], className, role));
    sections.push('');
  }
  sections.push('}');
  sections.push('');
  return sections.join('\n');
}

const generated = generate();
const currentGlobals = await readFile(globalsPath, 'utf8');
const beginIndex = currentGlobals.indexOf(BEGIN);
const endIndex = currentGlobals.indexOf(END);
if (beginIndex === -1 || endIndex === -1 || endIndex < beginIndex) {
  console.error(`Missing ${BEGIN} / ${END} markers in src/app/globals.css`);
  process.exit(1);
}
const updatedGlobals =
  currentGlobals.slice(0, beginIndex) +
  `${BEGIN}\n/* Generated from src/design-system/tokens.ts — do not edit by hand. */\n${generated}\n${END}` +
  currentGlobals.slice(endIndex + END.length);

if (checkOnly) {
  if (currentGlobals !== updatedGlobals) {
    console.error('Design system CSS block is out of date. Run `bun run design-system`.');
    process.exit(1);
  }
  console.log('Design system CSS block is up to date.');
} else {
  await writeFile(globalsPath, updatedGlobals, 'utf8');
  console.log('Generated design system CSS block in src/app/globals.css');
}
