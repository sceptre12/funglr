import { describe, it, expect } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

// Runs after `npm run build` (gate order: lint, build, test).
const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const html = readFileSync(join(root, 'index.html'), 'utf8');
const assets = [...html.matchAll(/<(?:script|link)\b[^>]*\b(?:src|href)="([^"]+)"/g)].map((m) => m[1]);

describe('index.html assets', () => {
  it('loads only local files (no http(s) URLs, no firebase)', () => {
    expect(html).not.toMatch(/https?:\/\//);
    expect(html.toLowerCase()).not.toContain('firebase');
    expect(assets).toContain('build/js/main.js');
    expect(assets).toContain('build/css/main.css');
  });

  it('every referenced script and stylesheet exists after the build', () => {
    expect(assets.length).toBeGreaterThan(2);
    const missing = assets.filter((a) => !existsSync(join(root, a)));
    expect(missing).toEqual([]);
  });

  it('loads vendor code only from node_modules/ and app code only from build/', () => {
    for (const a of assets) expect(a).toMatch(/^(node_modules|build)\//);
  });
});
