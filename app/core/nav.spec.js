import { describe, it, expect } from 'vitest';
import { inject } from '@test/ng';

function codeOf(fn) {
  try {
    fn();
  } catch (e) {
    return e.code;
  }
  return 'no error';
}

describe('fgNav', () => {
  it('lists the entries of one section sorted by order', () => {
    const nav = inject().get('fgNav');
    nav.register({ id: 'spec-b', label: 'B', state: 'funglr.about', section: 'public', order: 20 });
    nav.register({ id: 'spec-a', label: 'A', state: 'funglr.home', section: 'public', order: 10 });
    nav.register({ id: 'spec-u', label: 'U', state: 'funglr.user.feed', section: 'user', order: 5 });
    const mine = (section) => nav.list(section).filter((e) => e.id.startsWith('spec-')).map((e) => e.id);
    expect(mine('public')).toEqual(['spec-a', 'spec-b']);
    expect(mine('user')).toEqual(['spec-u']);
    expect(mine('guest')).toEqual([]);
    expect(nav.list('public').find((e) => e.id === 'spec-a')).toEqual({
      id: 'spec-a',
      label: 'A',
      state: 'funglr.home',
      section: 'public',
      order: 10,
    });
  });

  it('returns copies', () => {
    const nav = inject().get('fgNav');
    nav.register({ id: 'spec-a', label: 'A', state: 'funglr.home', section: 'guest', order: 1 });
    nav.list('guest').find((e) => e.id === 'spec-a').label = 'changed';
    expect(nav.list('guest').find((e) => e.id === 'spec-a').label).toBe('A');
  });

  it('rejects a bad section or missing fields with VALIDATION and a duplicate id with CONFLICT', () => {
    const nav = inject().get('fgNav');
    expect(codeOf(() => nav.register({ id: 'spec-x', label: 'X', state: 's', section: 'admin', order: 1 }))).toBe('VALIDATION');
    expect(codeOf(() => nav.register({ id: 'spec-x', label: 'X', section: 'user', order: 1 }))).toBe('VALIDATION');
    nav.register({ id: 'spec-x', label: 'X', state: 's', section: 'user', order: 1 });
    expect(codeOf(() => nav.register({ id: 'spec-x', label: 'Y', state: 's', section: 'user', order: 2 }))).toBe('CONFLICT');
  });
});
