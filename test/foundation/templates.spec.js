import { describe, it, expect } from 'vitest';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');

function walk(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)],
  );
}

const files = walk(join(root, 'app')).map((f) => relative(root, f).split(sep).join('/'));

function literals() {
  const found = [];
  for (const f of files) {
    const text = readFileSync(join(root, f), 'utf8');
    if (f.endsWith('.js') && !f.endsWith('.spec.js')) {
      // templateUrl, formTemplateUrl, bodyTemplateUrl ... : 'literal'
      for (const m of text.matchAll(/\b\w*[tT]emplateUrl\s*:\s*(['"])([^'"]+)\1/g)) found.push([f, m[2]]);
    }
    if (f.endsWith('.html')) {
      // ng-include="'literal'" and <ng-include src="'literal'">
      for (const m of text.matchAll(/\b(?:ng-include|src)\s*=\s*"\s*'([^']+)'\s*"/g)) found.push([f, m[1]]);
    }
  }
  return found;
}

describe('template references', () => {
  it('finds the core template references (sanity check of the scanner)', () => {
    const refs = literals().map(([, ref]) => ref);
    expect(refs).toContain('app/posts/card/card.html');
    expect(refs).toContain('app/main/views/main.html');
  });

  it('every templateUrl / ng-include literal in app/** exists on disk', () => {
    const missing = literals().filter(([, ref]) => !existsSync(join(root, ref)));
    expect(missing).toEqual([]);
  });
});
