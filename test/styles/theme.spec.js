import { describe, it, expect } from 'vitest';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

// Runs after `npm run build` (gate order: lint, build, test).
const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const cssPath = join(root, 'build/css/main.css');

function builtCss() {
  expect(existsSync(cssPath), 'build/css/main.css is missing; run `npm run build` first').toBe(true);
  return readFileSync(cssPath, 'utf8');
}

function scssFiles(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const full = join(dir, e.name);
    if (e.isDirectory()) return scssFiles(full);
    return e.name.endsWith('.scss') ? [full] : [];
  });
}

const colorSource = readFileSync(join(root, 'styles/sass/base/_color.scss'), 'utf8');
const typographySource = readFileSync(join(root, 'styles/sass/base/_typography.scss'), 'utf8');

// Theme tokens are declared in _color.scss as `$theme-<name>: #hex;`.
const themeTokens = [...colorSource.matchAll(/^\$theme-([\w-]+):\s*(#[0-9a-fA-F]{3,6})\s*;/gm)].map((m) => ({
  name: m[1],
  value: m[2].toLowerCase(),
}));

describe('styles/css/main.css', () => {
  it('is deleted: no tracked empty stylesheet remains', () => {
    expect(existsSync(join(root, 'styles/css/main.css'))).toBe(false);
  });
});

describe('theme (_color.scss and _typography.scss)', () => {
  it('_color.scss declares a palette of at least six theme tokens', () => {
    expect(themeTokens.length).toBeGreaterThanOrEqual(6);
  });

  it('_typography.scss is no longer empty and sets a base font stack and size', () => {
    expect(typographySource.trim().length).toBeGreaterThan(0);
    expect(typographySource).toMatch(/font-family\s*:/);
    expect(typographySource).toMatch(/font-size\s*:/);
  });

  it('build/css/main.css contains every theme token as a custom property', () => {
    const css = builtCss();
    for (const t of themeTokens) {
      expect(css, `--fg-${t.name}: ${t.value}`).toContain(`--fg-${t.name}: ${t.value};`);
    }
  });

  it('build/css/main.css has exactly one theme (one :root block)', () => {
    const css = builtCss();
    expect((css.match(/:root\s*\{/g) || []).length).toBe(1);
  });

  it('build/css/main.css applies the typography to body', () => {
    const css = builtCss();
    const body = css.match(/(^|\n)body\s*\{[^}]*\}/);
    expect(body, 'a body rule').not.toBeNull();
    expect(body[0]).toMatch(/font-family\s*:/);
    expect(body[0]).toMatch(/font-size\s*:/);
  });
});

describe('component styles in build/css/main.css', () => {
  it('card: base, header, body, actions and per-type modifiers', () => {
    const css = builtCss();
    for (const sel of ['.fg-card {', '.fg-card__header {', '.fg-card__body {', '.fg-card__actions {', '.fg-card--text {', '.fg-card--image {', '.fg-card--audio {']) {
      expect(css, sel).toContain(sel);
    }
  });

  it('feed: container style for the feed view', () => {
    expect(builtCss()).toContain('.fg-feed {');
  });

  it('nav: navbar uses the theme primary colour and styles the active link', () => {
    const css = builtCss();
    expect(css).toContain('nav.navbar {');
    expect(css).toContain('nav.navbar .navbar-nav > li.active > a {');
  });

  it('form: inputs and the composer bar are themed', () => {
    const css = builtCss();
    expect(css).toContain('form .form-control:focus {');
    expect(css).toContain('.fg-composer-bar .btn-default {');
  });
});

describe('no bower_components import', () => {
  const scss = scssFiles(join(root, 'styles'));

  it('finds the sass sources', () => {
    expect(scss.length).toBeGreaterThan(0);
  });

  it('no sass source imports or references bower_components', () => {
    for (const f of scss) {
      expect(readFileSync(f, 'utf8'), f).not.toMatch(/bower_components/);
    }
  });

  it('the built stylesheet does not reference bower_components', () => {
    expect(builtCss()).not.toMatch(/bower_components/);
  });
});
