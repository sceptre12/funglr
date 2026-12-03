import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { inject } from '@test/ng';

// Docs are read from the clone (docs/ at the repo root), never from another checkout.
const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const readDoc = (name) => readFileSync(join(root, 'docs', name), 'utf8');

const escapeRegExp = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

describe('docs/schema.md', () => {
  it('has a heading for every FG_COLLECTIONS entry (read from the app)', () => {
    const collections = inject().get('FG_COLLECTIONS');
    expect(collections.length).toBeGreaterThan(0);
    const schema = readDoc('schema.md');
    for (const name of collections) {
      const heading = new RegExp(`^#{1,6}\\s+\`?${escapeRegExp(name)}\`?\\s*$`, 'm');
      expect(schema, `schema.md needs a heading for "${name}"`).toMatch(heading);
    }
  });
});

describe('docs/access-rules.md', () => {
  it('names the FORBIDDEN and AUTH error codes', () => {
    const rules = readDoc('access-rules.md');
    expect(rules).toMatch(/\bFORBIDDEN\b/);
    expect(rules).toMatch(/\bAUTH\b/);
  });

  it('names the enforcing method of each rule', () => {
    const rules = readDoc('access-rules.md');
    const methods = [
      'fgPosts.create',
      'fgPosts.remove',
      'fgComments.remove',
      'fgReblogs.reblog',
      'fgFollow.follow',
      'fgAuth.login',
      'fgGuard.requireUser',
    ];
    for (const method of methods) {
      expect(rules, `access-rules.md must name ${method}`).toContain(method);
    }
  });

  it('states that nothing is enforced server-side', () => {
    const rules = readDoc('access-rules.md');
    expect(rules).toMatch(/no server/i);
  });
});
