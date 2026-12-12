import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

function hexToLuminance(hex) {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  const [R, G, B] = [r, g, b].map((c) =>
    c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)
  );
  return 0.2126 * R + 0.7152 * G + 0.0722 * B;
}

function contrastRatio(hex1, hex2) {
  const l1 = hexToLuminance(hex1);
  const l2 = hexToLuminance(hex2);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return Number(((lighter + 0.05) / (darker + 0.05)).toFixed(2));
}

console.log('=== CLOTHY AI DESIGN SYSTEM, ALIGNMENT, MOTION & WCAG AUDIT ===\n');

// 1. Verify Centralized Tokens in src/styles/tokens.css
const tokensCss = fs.readFileSync(path.join(rootDir, 'src/styles/tokens.css'), 'utf-8');
const requiredTokens = [
  ['--color-bg-primary', '#F7F4EF'],
  ['--color-surface', '#FFFFFF'],
  ['--color-surface-muted', '#F0EDE8'],
  ['--color-text-primary', '#262522'],
  ['--color-text-secondary', '#77736E'],
  ['--color-accent-primary', '#722F43'],
  ['--color-accent-hover', '#5D2536'],
  ['--color-accent-subtle', '#F1E4E8'],
  ['--color-border', '#E6E0D8'],
  ['--color-status-success', '#286746'],
  ['--color-status-warning', '#94631B'],
  ['--color-status-error', '#B42335'],
];

for (const [token, hex] of requiredTokens) {
  assert.ok(tokensCss.includes(token) && tokensCss.includes(hex), `Missing token ${token}: ${hex}`);
}
console.log('  [PASS] 01. All 12 core color tokens defined centrally in src/styles/tokens.css');

// 2. Verify WCAG 2.2 AA Contrast Ratios (>= 4.5:1 for normal text)
const pairs = [
  ['Primary Text on Warm Ivory (#262522 on #F7F4EF)', '#262522', '#F7F4EF', 4.5],
  ['Primary Text on White Surface (#262522 on #FFFFFF)', '#262522', '#FFFFFF', 4.5],
  ['Secondary Text on White Surface (#77736E on #FFFFFF)', '#77736E', '#FFFFFF', 4.5],
  ['White Label on Burgundy Accent (#FFFFFF on #722F43)', '#FFFFFF', '#722F43', 4.5],
  ['Success Status on Success Bg (#286746 on #EBF5EF)', '#286746', '#EBF5EF', 4.5],
  ['Warning Status on Warning Bg (#94631B on #FDF6EB)', '#94631B', '#FDF6EB', 4.5],
  ['Error Status on Error Bg (#B42335 on #FCEEEF)', '#B42335', '#FCEEEF', 4.5],
];

for (const [label, fg, bg, minRatio] of pairs) {
  const ratio = contrastRatio(fg, bg);
  assert.ok(ratio >= minRatio, `${label} failed WCAG AA: ${ratio}:1 < ${minRatio}:1`);
  console.log(`  [PASS] 02. WCAG Contrast ${label}: ${ratio}:1 (passes >= ${minRatio}:1)`);
}

// 3. Verify Typography & Alignment Classes in src/index.css
const indexCss = fs.readFileSync(path.join(rootDir, 'src/index.css'), 'utf-8');
for (const cls of [
  '.typo-display',
  '.typo-page-title',
  '.typo-section-heading',
  '.typo-card-heading',
  '.typo-body',
  '.typo-secondary',
  '.typo-label',
  '.typo-caption',
  '.typo-table',
  '.typo-button',
  '.typo-metric',
  '.layout-container',
  'prefers-reduced-motion: reduce',
  'tabular-nums',
]) {
  assert.ok(indexCss.includes(cls), `Missing typography/layout rule in index.css: ${cls}`);
}
console.log('  [PASS] 03. All 11 typography tokens, layout-container, tabular-nums, and prefers-reduced-motion verified');

// 4. Verify MotionPrimitives.tsx exists and implements PageTransition, StaggerReveal, IndeterminateProgressBar
const motionFile = fs.readFileSync(
  path.join(rootDir, 'src/components/animations/MotionPrimitives.tsx'),
  'utf-8'
);
assert.ok(motionFile.includes('PageTransition'));
assert.ok(motionFile.includes('StaggerReveal'));
assert.ok(motionFile.includes('IndeterminateProgressBar'));
console.log('  [PASS] 04. Purposeful motion primitives (PageTransition, StaggerReveal, IndeterminateProgressBar) verified');

console.log('\nAll Design System, Alignment, Motion & WCAG Contrast checks passed!');
